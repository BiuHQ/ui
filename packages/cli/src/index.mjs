#!/usr/bin/env node
import { execFileSync, execSync } from 'node:child_process';
import { constants, existsSync, readFileSync } from 'node:fs';
import { lstat, mkdir, readFile, realpath, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import semver from 'semver';

const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const DEFAULT_REGISTRY = "https://ui.biu.dev/r/0.1.0";
const PRO_REGISTRY = 'https://ui.biu.dev/api/r/pro';
const PRO_NAMESPACE = '@biudev-pro/';
const FETCH_TIMEOUT_MS = 10_000;
const NO_FOLLOW = constants.O_NOFOLLOW ?? 0;
const commandOptions = new Map([
  ['init', ['--dir', '--registry', '--overwrite']],
  ['add', ['--dir', '--registry', '--overwrite', '-y', '--install', '-i']],
  ['diff', ['--dir', '--registry']],
  ['list', ['--registry']],
]);

function printHelp() {
  console.log(`biu (alias: biuui) — install self-contained React 19 UI components

Usage:
  biu init [--dir <path>] [--registry <url>] [--overwrite]
  biu add <component...> [--dir <path>] [--registry <url>] [--overwrite | -y] [--install]
  biu diff [component...] [--dir <path>] [--registry <url>]
  biu list [--registry <url>]
  biu --version | -v

Set BIU_LICENSE_KEY to add or diff a licensed item as @biudev-pro/<component>.
`);
}

function parseFlags(command, args) {
  const allowed = commandOptions.get(command);
  if (!allowed) throw new Error(`Unknown command: ${command}`);
  const positionals = [];
  const flags = {};
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (!arg.startsWith('-')) {
      positionals.push(arg);
    } else if (!allowed.includes(arg) && !['--help', '-h', '--version', '-v'].includes(arg)) {
      throw new Error(`Unknown option for ${command}: ${arg}`);
    } else if (arg === '--dir' || arg === '--registry') {
      const next = args[i + 1];
      if (!next || next.startsWith('-')) throw new Error(`Missing value for ${arg}`);
      flags[arg.slice(2)] = next;
      i++;
    } else {
      if ((arg === '--overwrite' || arg === '-y') && /^(?:true|false)$/i.test(args[i + 1] ?? '')) {
        throw new Error(`${arg} does not take a value`);
      }
      const key = arg === '-i' ? 'install' : arg === '-v' ? 'version' : arg === '-h' ? 'help' : arg.replace(/^-+/, '');
      flags[key] = true;
    }
  }
  if ((command === 'init' || command === 'list') && positionals.length) {
    throw new Error(`Unexpected argument for ${command}: ${positionals[0]}`);
  }
  return { positionals, flags };
}

function validateRegistryUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`Invalid registry URL: ${url}`);
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`Invalid registry URL: ${url}`);
  }
  return url.replace(/\/$/, '');
}

function validateComponentName(name) {
  if (!/^[a-z0-9-]+$/.test(name)) {
    throw new Error(`Invalid component name: ${name}`);
  }
  return name;
}

function parseItemName(id) {
  return {
    name: validateComponentName(id.replace(/^@biudev(?:-pro)?\//, '')),
    tier: id.startsWith(PRO_NAMESPACE) ? 'pro' : 'free',
  };
}

function resolveInstallDirectory(cwd, relDir) {
  const targetDir = resolve(cwd, relDir);
  return realpath(targetDir).catch(error => {
    if (error.code !== 'ENOENT') throw error;
    return targetDir;
  });
}

async function resolveRegistryTarget(targetDir, target) {
  if (typeof target !== 'string') throw new Error('Registry file target must be a path');
  const rel = target.replace(/^@ui\/biu\//, '');
  const parts = rel.split('/');
  const windowsDevice = /^(?:con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/i;
  if (parts.some(part => !part || /[\\:*?"<>|\x00-\x1f]|[ .]$/.test(part) || windowsDevice.test(part))) {
    throw new Error(`Invalid registry file target: ${JSON.stringify(target)}`);
  }
  const dest = join(targetDir, ...parts);
  // The caller can choose a linked install directory. Registry targets cannot follow links below it.
  let current = targetDir;
  for (const part of parts) {
    current = join(current, part);
    const entry = await lstat(current).catch(error => {
      if (error.code !== 'ENOENT') throw error;
    });
    if (!entry) break;
    if (entry.isSymbolicLink()) throw new Error(`Registry file target crosses a symbolic link: ${rel}`);
    if (current === dest ? !entry.isFile() : !entry.isDirectory()) {
      throw new Error(`Registry file target conflicts with an existing path: ${rel}`);
    }
  }
  return { rel, dest };
}

function satisfiesMinVersion(declared, required) {
  const requiredMinimum = semver.minVersion(required);
  if (!requiredMinimum) return false;

  // An impossible branch should not hide the minimum of the remaining range.
  const declaredMinimums = declared.split('||').map(range => semver.minVersion(range)).filter(Boolean);
  return declaredMinimums.length > 0 && declaredMinimums.every(minimum => semver.gte(minimum, requiredMinimum));
}

function detectPackageManager(cwd = process.cwd()) {
  for (let dir = cwd; ; dir = dirname(dir)) {
    if (existsSync(join(dir, 'package.json'))) {
      const { packageManager } = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
      const manager = /^(pnpm|bun|yarn|npm)@/.exec(packageManager ?? '')?.[1];
      if (manager) return manager;
    }
    if (existsSync(join(dir, 'pnpm-lock.yaml')) || existsSync(join(dir, 'pnpm-workspace.yaml'))) return 'pnpm';
    if (existsSync(join(dir, 'bun.lock')) || existsSync(join(dir, 'bun.lockb'))) return 'bun';
    if (existsSync(join(dir, 'yarn.lock'))) return 'yarn';
    if (existsSync(join(dir, 'package-lock.json')) || existsSync(join(dir, 'npm-shrinkwrap.json'))) return 'npm';
    if (dirname(dir) === dir || existsSync(join(dir, '.git'))) break;
  }
  return 'npm';
}

function installCommand(pm, deps) {
  const list = [...deps].join(' ');
  if (pm === 'pnpm') return `pnpm add ${list}`;
  if (pm === 'bun') return `bun add ${list}`;
  if (pm === 'yarn') return `yarn add ${list}`;
  return `npm install ${list}`;
}

function detectFramework(cwd = process.cwd()) {
  const isNext = ['next.config.ts', 'next.config.mjs', 'next.config.js'].some((f) => existsSync(join(cwd, f)));
  const isVite = ['vite.config.ts', 'vite.config.mjs', 'vite.config.js'].some((f) => existsSync(join(cwd, f)));
  const hasSrc = existsSync(join(cwd, 'src'));
  const components = hasSrc ? 'src/components' : 'components';
  const registryDir = `${components}/ui/biu`;
  const legacyDir = `${components}/biu`;
  const defaultDir = !existsSync(join(cwd, registryDir)) && existsSync(join(cwd, legacyDir)) ? legacyDir : registryDir;
  return { isNext, isVite, defaultDir };
}

async function hasDependency(depSpec, cwd = process.cwd()) {
  const pkgPath = join(cwd, 'package.json');
  if (!existsSync(pkgPath)) return false;
  const atIndex = depSpec.startsWith('@') ? depSpec.indexOf('@', 1) : depSpec.indexOf('@');
  const pkgName = atIndex > 0 ? depSpec.slice(0, atIndex) : depSpec;
  const requiredVersion = atIndex > 0 ? depSpec.slice(atIndex + 1) : '';
  try {
    const pkg = JSON.parse(await readFile(pkgPath, 'utf8'));
    const declared = pkg.dependencies?.[pkgName] ?? pkg.devDependencies?.[pkgName] ?? pkg.peerDependencies?.[pkgName];
    if (!declared) return false;
    return requiredVersion ? satisfiesMinVersion(declared, requiredVersion) : Boolean(declared);
  } catch {
    return false;
  }
}

async function loadConfig(cwd = process.cwd()) {
  const { defaultDir } = detectFramework(cwd);
  const defaults = { componentsDir: defaultDir, registry: DEFAULT_REGISTRY };
  const configPath = join(cwd, 'biuui.json');
  if (!existsSync(configPath)) return defaults;
  const raw = JSON.parse(await readFile(configPath, 'utf8'));
  return { ...defaults, ...raw };
}

async function fetchJson(url, options) {
  const signal = AbortSignal.timeout(FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, { ...options, signal });
    if (options?.headers && res.status === 401) {
      throw new Error('BIU UI Pro authorization was rejected. Check BIU_LICENSE_KEY.');
    }
    if (!res.ok) throw new Error(`Failed to fetch ${url}: HTTP ${res.status}`);
    return await res.json();
  } catch (error) {
    if (signal.aborted) throw new Error(`Registry request timed out after ${FETCH_TIMEOUT_MS / 1000}s: ${url}`);
    throw error;
  }
}

function fetchRegistryItem({ name, tier }, registryUrl) {
  if (tier === 'free') return fetchJson(`${registryUrl}/${name}.json`);

  const license = process.env.BIU_LICENSE_KEY?.trim();
  if (!license || !/^[!-~]+$/.test(license)) {
    throw new Error('Set BIU_LICENSE_KEY to a valid BIU UI Pro key before installing or diffing licensed items.');
  }
  return fetchJson(`${PRO_REGISTRY}/${name}.json`, {
    headers: { Authorization: `Bearer ${license}` },
    redirect: 'error',
  });
}

async function cmdInit(flags) {
  const cwd = process.cwd();
  const configPath = join(cwd, 'biuui.json');
  if (existsSync(configPath) && !flags.overwrite) {
    throw new Error('biuui.json already exists. Pass --overwrite to replace it.');
  }
  const { isNext, isVite, defaultDir } = detectFramework(cwd);
  const registry = validateRegistryUrl(flags.registry ?? DEFAULT_REGISTRY);
  const config = {
    componentsDir: flags.dir ?? defaultDir,
    registry,
  };
  await writeFile(configPath, JSON.stringify(config, null, 2) + '\n');
  const framework = isNext ? 'Next.js' : isVite ? 'Vite' : 'React';
  console.log(`Initialized biuui.json (${framework}, componentsDir: ${config.componentsDir})`);
  if (isNext) {
    console.log('Tip: For SSR theme/appearance, set data-biu-theme or data-appearance on <html>.');
  }
}

async function resolveItemWithDeps({ name, tier }, registryUrl, visited) {
  const id = `${tier}:${name}`;
  if (visited.has(id)) return [];
  visited.add(id);
  const item = await fetchRegistryItem({ name, tier }, registryUrl);
  const collected = [];
  for (const dependency of item.registryDependencies ?? []) {
    const dependencyName = dependency.split('/').pop()?.replace(/\.json$/, '');
    if (!dependencyName) continue;
    const dependencyTier = dependency.startsWith(PRO_NAMESPACE) ? 'pro' : 'free';
    if (tier === 'free' && dependencyTier === 'pro') {
      throw new Error(`A public registry item cannot depend on a Pro item: ${name}`);
    }
    const nameForRegistry = dependencyTier === 'pro' ? validateComponentName(dependencyName) : dependencyName;
    collected.push(...(await resolveItemWithDeps({ name: nameForRegistry, tier: dependencyTier }, registryUrl, visited)));
  }
  collected.push(item);
  return collected;
}

async function cmdAdd(names, flags) {
  if (!names.length) throw new Error('Specify at least one component name, e.g. biuui add button');
  const requestedItems = names.map(parseItemName);
  const cwd = process.cwd();
  const config = await loadConfig(cwd);
  const relDir = flags.dir ?? config.componentsDir;
  const targetDir = await resolveInstallDirectory(cwd, relDir);
  const registryUrl = validateRegistryUrl(flags.registry ?? config.registry);
  const overwrite = Boolean(flags.overwrite || flags.y === true);

  const visited = new Set();
  const items = [];
  for (const item of requestedItems) {
    items.push(...(await resolveItemWithDeps(item, registryUrl, visited)));
  }

  const npmDeps = new Set();
  const filesByDest = new Map();
  for (const item of items) {
    for (const dep of item.dependencies ?? []) {
      if (!(await hasDependency(dep, cwd))) npmDeps.add(dep);
    }
    for (const file of item.files ?? []) {
      const { rel, dest } = await resolveRegistryTarget(targetDir, file.target);
      if (typeof file.content !== 'string') throw new Error('Missing Registry source for ' + rel);
      const existing = filesByDest.get(dest);
      if (existing) {
        if (existing.content !== file.content) {
          throw new Error(`Conflicting Registry content for target ${rel}`);
        }
        continue;
      }
      filesByDest.set(dest, { rel, dest, content: file.content });
    }
  }
  const files = [...filesByDest.values()];
  const pm = npmDeps.size ? detectPackageManager(cwd) : null;
  if (pm && flags.install) {
    const depsList = [...npmDeps];
    const args = [pm === 'npm' ? 'install' : 'add', '--', ...depsList];
    console.log('\nInstalling dependencies with ' + pm + ': ' + depsList.join(' '));
    const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => name.toUpperCase() !== 'BIU_LICENSE_KEY'));
    const options = { cwd, stdio: 'inherit', env };
    if (process.platform === 'win32') {
      // npm and pnpm commonly ship as cmd shims on Windows. Quote validated npm specs literally.
      if (depsList.some(dep => !/^[a-z0-9@._/+^~*:=<> |\-]+$/i.test(dep))) {
        throw new Error('Cannot safely pass a Registry dependency to the Windows package manager.');
      }
      execSync(`${pm} ${args.map(arg => `"${arg}"`).join(' ')}`, { ...options, shell: 'cmd.exe' });
    } else {
      execFileSync(pm, args, options);
    }
  }

  const writeFlag = constants.O_WRONLY | constants.O_CREAT | NO_FOLLOW |
    (overwrite ? constants.O_TRUNC : constants.O_EXCL);
  for (const { rel, dest, content } of files) {
    if (existsSync(dest) && !overwrite) {
      console.log(`skip ${rel} (already exists, pass --overwrite to replace)`);
      continue;
    }
    await mkdir(dirname(dest), { recursive: true });
    await writeFile(dest, content, { flag: writeFlag });
    console.log(`write ${join(relDir, rel)}`);
  }

  if (pm && !flags.install) {
    console.log('\nRequired npm dependencies:\n  ' + installCommand(pm, npmDeps));
  }
}

async function installedDiffItems(registryUrl, targetDir) {
  const index = await fetchJson(`${registryUrl}/registry.json`);
  const items = (index.items ?? []).sort((a, b) =>
    (a.files?.length ?? Number.MAX_SAFE_INTEGER) - (b.files?.length ?? Number.MAX_SAFE_INTEGER));
  const candidates = [];
  const localTargets = new Map();
  const covered = new Set();

  for (const item of items) {
    if (!Array.isArray(item.files) || !item.files.every(file => typeof file.target === 'string')) {
      // Older registries can require fetching the item to discover its targets.
      candidates.push(item.name);
      continue;
    }
    const installed = [];
    for (const { target } of item.files) {
      if (!localTargets.has(target)) {
        const { rel, dest } = await resolveRegistryTarget(targetDir, target);
        localTargets.set(target, existsSync(dest) ? rel : null);
      }
      const rel = localTargets.get(target);
      if (rel && !covered.has(rel)) installed.push(rel);
    }
    if (installed.length) {
      // Prefer smaller items when multiple registry items package the same path.
      candidates.push(item.name);
      installed.forEach(rel => covered.add(rel));
    }
  }
  return candidates;
}

async function cmdDiff(names, flags) {
  const requestedItems = names.map(parseItemName);
  const cwd = process.cwd();
  const config = await loadConfig(cwd);
  const relDir = flags.dir ?? config.componentsDir;
  const targetDir = await resolveInstallDirectory(cwd, relDir);
  const registryUrl = validateRegistryUrl(flags.registry ?? config.registry);

  const targetItems = names.length ? requestedItems
    : (await installedDiffItems(registryUrl, targetDir)).map(name => ({ name, tier: 'free' }));
  const compared = names.length ? null : new Set();

  let hasDifferences = false;
  for (const targetItem of targetItems) {
    const item = await fetchRegistryItem(targetItem, registryUrl);
    for (const file of item.files ?? []) {
      const { rel, dest } = await resolveRegistryTarget(targetDir, file.target);
      if (!existsSync(dest)) {
        if (names.length) {
          console.log(`missing ${join(relDir, rel)}`);
          hasDifferences = true;
        }
        continue;
      }
      if (compared?.has(rel)) continue;
      compared?.add(rel);
      const local = await readFile(dest, { encoding: 'utf8', flag: constants.O_RDONLY | NO_FOLLOW });
      if (local === file.content) {
        console.log(`unchanged ${join(relDir, rel)}`);
      } else {
        hasDifferences = true;
        const localLines = local.split('\n').length;
        const remoteLines = file.content.split('\n').length;
        console.log(`modified ${join(relDir, rel)} (local ${localLines} lines vs registry ${remoteLines} lines)`);
      }
    }
  }
  if (hasDifferences) process.exitCode = 1;
}

async function cmdList(flags) {
  const config = await loadConfig();
  const registryUrl = validateRegistryUrl(flags.registry ?? config.registry);
  const index = await fetchJson(`${registryUrl}/registry.json`);
  for (const item of index.items ?? []) {
    const deps = item.dependencies?.length ? ` (${item.dependencies.join(', ')})` : '';
    console.log(`- ${item.name}${deps}`);
  }
}

try {
  const [command, ...rest] = process.argv.slice(2);
  if (!command || command === '--help' || command === '-h') {
    if (rest.length) throw new Error(`Unexpected argument: ${rest[0]}`);
    printHelp();
  } else if (command === '--version' || command === '-v') {
    if (rest.length) throw new Error(`Unexpected argument: ${rest[0]}`);
    console.log(version);
  } else {
    const { positionals, flags } = parseFlags(command, rest);
    if (flags.help) printHelp();
    else if (flags.version) {
      console.log(version);
    } else if (command === 'init') await cmdInit(flags);
    else if (command === 'add') await cmdAdd(positionals, flags);
    else if (command === 'diff') await cmdDiff(positionals, flags);
    else if (command === 'list') await cmdList(flags);
  }
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
}
