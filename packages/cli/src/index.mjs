#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { constants, existsSync } from 'node:fs';
import { lstat, mkdir, readFile, realpath, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import semver from 'semver';

const DEFAULT_REGISTRY = 'https://ui.biu.dev/r/0.1.0';
const NO_FOLLOW = constants.O_NOFOLLOW ?? 0;

function printHelp() {
  console.log(`biuui — install self-contained React 19 UI components

Usage:
  biuui init [--dir <path>] [--registry <url>] [--overwrite]
  biuui add <component...> [--dir <path>] [--registry <url>] [--overwrite | -y] [--install]
  biuui diff [component...] [--dir <path>] [--registry <url>]
  biuui list [--registry <url>]
  biuui --version | -v
`);
}

function parseFlags(args) {
  const positionals = [];
  const flags = {};
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--overwrite' || arg === '-y' || arg === '--install' || arg === '-i' || arg === '--version' || arg === '-v' || arg === '--help' || arg === '-h') {
      const key = arg === '-i' ? 'install' : arg === '-v' ? 'version' : arg === '-h' ? 'help' : arg.replace(/^-+/, '');
      flags[key] = true;
    } else if (arg === '--dir' || arg === '--registry') {
      const next = args[i + 1];
      if (!next || next.startsWith('-')) {
        throw new Error(`Missing value for ${arg}`);
      }
      flags[arg.slice(2)] = next;
      i++;
    } else if (arg.startsWith('--')) {
      const next = args[i + 1];
      if (!next || next.startsWith('-')) {
        throw new Error(`Missing value for ${arg}`);
      }
      flags[arg.slice(2)] = next;
      i++;
    } else {
      positionals.push(arg);
    }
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
  if (existsSync(join(cwd, 'pnpm-lock.yaml'))) return 'pnpm';
  if (existsSync(join(cwd, 'bun.lock')) || existsSync(join(cwd, 'bun.lockb'))) return 'bun';
  if (existsSync(join(cwd, 'yarn.lock'))) return 'yarn';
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

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch ${url}: HTTP ${res.status}`);
  return res.json();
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

async function resolveItemWithDeps(name, registryUrl, visited = new Set()) {
  if (visited.has(name)) return [];
  visited.add(name);
  const item = await fetchJson(`${registryUrl}/${name}.json`);
  const collected = [];
  for (const depUrl of item.registryDependencies ?? []) {
    const depName = depUrl.split('/').pop()?.replace(/\.json$/, '');
    if (depName) collected.push(...(await resolveItemWithDeps(depName, registryUrl, visited)));
  }
  collected.push(item);
  return collected;
}

async function cmdAdd(names, flags) {
  if (!names.length) throw new Error('Specify at least one component name, e.g. biuui add button');
  for (const name of names) validateComponentName(name);
  const cwd = process.cwd();
  const config = await loadConfig(cwd);
  const relDir = flags.dir ?? config.componentsDir;
  const targetDir = await resolveInstallDirectory(cwd, relDir);
  const registryUrl = validateRegistryUrl(flags.registry ?? config.registry);
  const overwrite = Boolean(flags.overwrite || flags.y === true);

  const visited = new Set();
  const items = [];
  for (const name of names) {
    items.push(...(await resolveItemWithDeps(name, registryUrl, visited)));
  }

  const npmDeps = new Set();
  const files = [];
  for (const item of items) {
    for (const dep of item.dependencies ?? []) {
      if (!(await hasDependency(dep, cwd))) npmDeps.add(dep);
    }
    for (const file of item.files ?? []) {
      const { rel, dest } = await resolveRegistryTarget(targetDir, file.target);
      files.push({ rel, dest, content: file.content });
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

  if (npmDeps.size) {
    const pm = detectPackageManager(cwd);
    const depsList = [...npmDeps];
    if (flags.install) {
      const args = pm === 'npm' ? ['install', ...depsList] : ['add', ...depsList];
      console.log(`\nInstalling dependencies with ${pm}: ${depsList.join(' ')}`);
      execFileSync(pm, args, { cwd, stdio: 'inherit' });
    } else {
      console.log(`\nRequired npm dependencies:\n  ${installCommand(pm, depsList)}`);
    }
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
  for (const name of names) validateComponentName(name);
  const cwd = process.cwd();
  const config = await loadConfig(cwd);
  const relDir = flags.dir ?? config.componentsDir;
  const targetDir = await resolveInstallDirectory(cwd, relDir);
  const registryUrl = validateRegistryUrl(flags.registry ?? config.registry);

  const targetNames = names.length ? names : await installedDiffItems(registryUrl, targetDir);
  const compared = names.length ? null : new Set();

  let hasDifferences = false;
  for (const name of targetNames) {
    const item = await fetchJson(`${registryUrl}/${name}.json`);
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
    printHelp();
  } else if (command === '--version' || command === '-v') {
    const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
    console.log(pkg.version);
  } else {
    const { positionals, flags } = parseFlags(rest);
    if (flags.help) printHelp();
    else if (flags.version) {
      const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
      console.log(pkg.version);
    } else if (command === 'init') await cmdInit(flags);
    else if (command === 'add') await cmdAdd(positionals, flags);
    else if (command === 'diff') await cmdDiff(positionals, flags);
    else if (command === 'list') await cmdList(flags);
    else {
      console.error(`Unknown command: ${command}`);
      printHelp();
      process.exitCode = 1;
    }
  }
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
}
