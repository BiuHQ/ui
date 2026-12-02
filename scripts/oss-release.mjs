import { execFileSync } from 'node:child_process';
import { lstatSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { validateRegistryTiers } from './build-registry.mjs';
import { ossFileDigests, ossManifestName, ossUiComponentModules } from './oss-manifest.mjs';

const folders = ['packages/ui', 'packages/cli', 'packages/mcp'];
const [command = 'version', targetTag] = process.argv.slice(2);
const readJson = path => JSON.parse(readFileSync(path, 'utf8'));

function verifyExport() {
  if (!lstatSync(ossManifestName, { throwIfNoEntry: false })?.isFile()) {
    throw new Error(`Run pack or publish from an OSS export containing ${ossManifestName}.`);
  }
  const manifest = readJson(ossManifestName);
  if (!manifest?.files || readJson('package.json').name !== 'biu-ui-oss') {
    throw new Error('A verified OSS export is required. Regenerate the workspace with export:oss.');
  }
  const actualFiles = ossFileDigests(process.cwd());
  for (const path of new Set([...Object.keys(manifest.files), ...Object.keys(actualFiles)])) {
    if (manifest.files[path] !== actualFiles[path]) {
      throw new Error(`File does not match the OSS export manifest: ${path}`);
    }
  }

  const catalog = readJson('packages/ui/registry.json');
  validateRegistryTiers(catalog);
  if (catalog.items.some(item => item.tier !== 'free')) {
    throw new Error('The OSS release catalog must contain only Free items.');
  }
  return catalog.items;
}

function packPackage(pkg, temporaryRoot, freeItems) {
  const { directory, name, version } = pkg;
  const destination = join(temporaryRoot, basename(directory));
  mkdirSync(destination);
  const [pack, ...extra] = JSON.parse(execFileSync('npm', [
    'pack', '--json', '--ignore-scripts', '--dry-run=false', '--workspaces=false', '--pack-destination', destination,
  ], { cwd: directory, encoding: 'utf8' }));
  if (extra.length || pack?.name !== name || pack.version !== version || typeof pack.filename !== 'string' || basename(pack.filename) !== pack.filename) {
    throw new Error(`Unexpected package metadata from npm pack for ${name}@${version}`);
  }

  const expected = new Set(['package.json', 'LICENSE', 'README.md']);
  const isUi = directory === 'packages/ui';
  if (isUi) {
    expected.add('DESIGN.md').add('AGENTS.md');
    const entries = [
      'index', 'theme', 'appearance', 'registry',
      ...ossUiComponentModules(freeItems).map(name => `components/${name}`),
    ];
    for (const entry of entries) expected.add(`dist/${entry}.js`).add(`dist/${entry}.d.ts`);
  } else {
    expected.add('src/index.mjs');
  }

  for (const { path } of pack.files) {
    if (expected.delete(path) || (isUi && /^dist\/chunk-[A-Z0-9]{8}\.js$/.test(path))) continue;
    throw new Error(`Unexpected file in ${name}@${version}: ${path}`);
  }
  if (expected.size) throw new Error(`Missing files in ${name}@${version}: ${[...expected].join(', ')}`);

  const archive = join(destination, pack.filename);
  if (!lstatSync(archive).isFile()) throw new Error(`No npm archive generated for ${name}@${version}`);
  console.log(`Verified ${name}@${version} (${pack.files.length} packed files)`);
  return { ...pkg, archive };
}

try {
  const packages = folders.map(directory => ({ ...readJson(join(directory, 'package.json')), directory }));
  const version = packages[0].version;
  if (packages.some(pkg => pkg.version !== version)) {
    throw new Error('UI, CLI, and MCP package versions must agree');
  }
  if (targetTag && targetTag !== 'v' + version) {
    throw new Error('Release tag ' + targetTag + ' does not match package version ' + version);
  }

  if (command === 'version') {
    console.log(version);
  } else if (command === 'pack' || command === 'publish') {
    if (command === 'publish' && !targetTag) throw new Error('Publishing requires an explicit release tag');
    const freeItems = verifyExport();
    const destination = mkdtempSync(join(tmpdir(), 'biu-oss-release-'));
    try {
      const archives = packages.map(pkg => packPackage(pkg, destination, freeItems));
      if (command === 'publish') {
        for (const { directory, name, archive } of archives) {
          const spec = name + '@' + version;
          let published;
          try {
            published = execFileSync('npm', ['view', spec, 'version', '--json'], { encoding: 'utf8' }).trim();
          } catch (error) {
            if (!/\bE404\b/.test(error.stderr ?? '')) throw error;
          }
          if (published) {
            if (JSON.parse(published) !== version) throw new Error('Unexpected Registry metadata for ' + spec);
            console.log('Already published: ' + spec);
            continue;
          }
          execFileSync('npm', ['publish', archive, '--access', 'public', '--ignore-scripts'], { cwd: directory, stdio: 'inherit' });
        }
      }
    } finally {
      rmSync(destination, { recursive: true, force: true });
    }
  } else {
    throw new Error('Expected version, pack, or publish');
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
