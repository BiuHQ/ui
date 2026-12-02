import { randomUUID } from 'node:crypto';
import { constants, readFileSync, watch } from 'node:fs';
import { lstat, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const packageRoot = new URL('../packages/ui/', import.meta.url);
export const registryVersion = JSON.parse(readFileSync(new URL('package.json', packageRoot), 'utf8')).version;
export const registryPath = `/r/${registryVersion}`;
const defaultOut = fileURLToPath(new URL(`../apps/web/public${registryPath}`, import.meta.url));
const defaultProOut = fileURLToPath(new URL(`../apps/web/.registry-pro/${registryVersion}`, import.meta.url));
const registrySchema = 'https://ui.shadcn.com/schema/registry.json';
const itemSchema = 'https://ui.shadcn.com/schema/registry-item.json';
const validTiers = new Set(['free', 'pro', 'all']);

function itemMetadata({ files, ...item }) {
  return { ...item, files: files.map(({ content, ...file }) => file) };
}

export function validateRegistryTiers(catalog) {
  for (const { name, tier } of catalog.items) {
    if (tier !== 'free' && tier !== 'pro') {
      throw new Error(`Invalid tier "${tier}" on registry item "${name}". Expected "free" or "pro".`);
    }
  }
}

export async function registryDocuments(base = process.env.BIU_REGISTRY_BASE || '', { tier = 'all' } = {}) {
  if (!validTiers.has(tier)) {
    throw new Error(`Invalid registry tier "${tier}". Expected "free", "pro", or "all".`);
  }
  base = base.replace(/\/$/, '');
  const bundleDependencies = !base && tier !== 'pro';
  const catalog = JSON.parse(await readFile(new URL('registry.json', packageRoot), 'utf8'));
  validateRegistryTiers(catalog);
  const entries = new Map(catalog.items.map(entry => [entry.name, entry]));
  const targetOwners = new Map();

  // Enforce strict Open Core boundary and unique file targets across items.
  for (const entry of catalog.items) {
    for (const file of entry.files ?? []) {
      if (!file.target) continue;
      const existing = targetOwners.get(file.target);
      if (existing) {
        throw new Error(`Registry target collision for "${file.target}" between "${existing}" and "${entry.name}"`);
      }
      targetOwners.set(file.target, entry.name);
    }
    for (const depName of entry.registryDependencies ?? []) {
      const dep = entries.get(depName);
      if (!dep) {
        throw new Error(`Registry item "${entry.name}" depends on missing item "${depName}"`);
      }
      if (entry.tier === 'free' && dep.tier === 'pro') {
        throw new Error(`Free registry item "${entry.name}" cannot depend on Pro item "${depName}"`);
      }
    }
  }

  const selectedEntries = catalog.items.filter(entry => tier === 'all' || entry.tier === tier);

  function dependencies(entry, visited = new Set()) {
    if (visited.has(entry.name)) return [];
    visited.add(entry.name);
    return [...(entry.registryDependencies ?? []).flatMap(name => dependencies(entries.get(name), visited)), entry];
  }

  const neededEntries = new Set();
  for (const entry of selectedEntries) {
    for (const part of bundleDependencies ? dependencies(entry) : [entry]) {
      neededEntries.add(part);
    }
  }

  const sourcePaths = new Set([...neededEntries].flatMap(entry => entry.files.map(file => file.path)));
  const files = new Map(await Promise.all([...sourcePaths].map(async path => [
    path, await readFile(new URL(`src/${path}`, packageRoot), 'utf8'),
  ])));

  const items = selectedEntries.map(entry => {
    // URL installs require absolute dependency URLs. Bundle local dependencies when
    // the web server's eventual origin is unknown at build time.
    const included = bundleDependencies ? dependencies(entry) : [entry];
    const itemFiles = new Map();
    for (const part of included) {
      for (const file of part.files) {
        itemFiles.set(file.target, { path: `packages/ui/src/${file.path}`, type: part.type, target: file.target, content: files.get(file.path) });
      }
    }
    return {
      name: entry.name,
      type: entry.type,
      ...(included.some(part => part.baseUi) ? { dependencies: [catalog.baseUiDependency] } : {}),
      ...(!bundleDependencies && entry.registryDependencies?.length
        ? { registryDependencies: entry.registryDependencies.map(dep => {
            if (tier === 'pro' && entries.get(dep).tier === 'pro') return '@biudev-pro/' + dep;
            return base ? base + '/' + dep + '.json' : '@biudev/' + dep;
          }) }
        : {}),
      files: [...itemFiles.values()],
    };
  });

  return {
    items: items.map(item => ({ $schema: itemSchema, ...item })),
    index: {
      $schema: registrySchema,
      name: tier === 'pro' ? `${catalog.name}-pro` : catalog.name,
      homepage: tier === 'pro' ? '/api/r/pro' : base || registryPath,
      items: items.map(itemMetadata),
    },
  };
}

async function writeDocument(file, document) {
  const temporary = `${file}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporary, JSON.stringify(document, null, 2) + '\n');
    await rename(temporary, file);
  } finally {
    await rm(temporary, { force: true });
  }
}

async function readOutputDocument(file) {
  try {
    if (!(await lstat(file)).isFile()) return null;
    return JSON.parse(await readFile(file, { encoding: 'utf8', flag: constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) }));
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ELOOP' || error instanceof SyntaxError) return null;
    throw error;
  }
}

async function removeRetiredItems(out, previousIndex, index) {
  if (previousIndex?.$schema !== registrySchema || previousIndex.name !== index.name || !Array.isArray(previousIndex.items)) return;
  const currentNames = new Set(index.items.map(item => item.name));
  for (const previous of previousIndex.items) {
    const name = previous?.name;
    if (typeof name !== 'string' || !/^[a-z0-9-]+$/.test(name) || name === 'registry' || currentNames.has(name)) continue;
    const path = join(out, `${name}.json`);
    const { $schema, ...item } = await readOutputDocument(path) ?? {};
    // The previous index can identify generated items; leave files replaced with unrelated data alone.
    if ($schema !== itemSchema || !Array.isArray(item.files) || !item.files.every(file => typeof file?.content === 'string')) continue;
    if (isDeepStrictEqual(itemMetadata(item), previous)) await rm(path, { force: true });
  }
}

async function writeRegistryTier({ base, out, tier }) {
  const { items, index } = await registryDocuments(base, { tier });
  await mkdir(out, { recursive: true });
  const indexPath = join(out, 'registry.json');
  const previousIndex = await readOutputDocument(indexPath);
  await Promise.all(items.map(item => writeDocument(join(out, `${item.name}.json`), item)));
  await removeRetiredItems(out, previousIndex, index);
  await writeDocument(indexPath, index);
}

export async function buildRegistry({ base, out = defaultOut, tier, proOut } = {}) {
  if (tier) {
    await writeRegistryTier({ base, out, tier });
    return;
  }
  // Safe by default: public registry output only includes Free items.
  await writeRegistryTier({ base, out, tier: 'free' });
  const targetProOut = proOut ?? (resolve(out) === resolve(defaultOut) ? defaultProOut : undefined);
  if (targetProOut) {
    await writeRegistryTier({ base, out: targetProOut, tier: 'pro' });
  }
}

export async function watchRegistry(options) {
  let timer;
  let pending = Promise.resolve();
  const watcher = watch(packageRoot, { recursive: true }, (_, filename) => {
    if (filename && filename !== 'registry.json' && !/^src[/\\]/.test(filename)) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      pending = pending.then(() => buildRegistry(options)).catch(error => console.error('Registry rebuild failed:', error));
    }, 75);
  });
  const close = () => {
    clearTimeout(timer);
    watcher.close();
  };
  try {
    pending = buildRegistry(options);
    await pending;
    return close;
  } catch (error) {
    close();
    throw error;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  function option(name) {
    const i = args.indexOf(name);
    if (i === -1) return undefined;
    if (!args[i + 1] || args[i + 1].startsWith('--')) throw new Error(`Missing ${name}`);
    return args[i + 1];
  }
  const options = {
    base: option('--base-url'),
    out: option('--out-dir'),
    proOut: option('--pro-out-dir'),
    tier: option('--tier'),
  };
  if (args.includes('--watch')) await watchRegistry(options);
  else await buildRegistry(options);
}
