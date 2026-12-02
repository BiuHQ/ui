import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export const ossManifestName = '.biu-oss-export.json';

// Installation and the UI build run after export, so their outputs are checked separately.
const releasePaths = new Set([
  ossManifestName, '.git', 'pnpm-lock.yaml', 'node_modules', 'packages/ui/node_modules',
  'packages/cli/node_modules', 'packages/mcp/node_modules', 'packages/ui/dist',
]);

export function ossFileDigests(root) {
  const files = Object.create(null);

  function scan(directory, prefix = '') {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = prefix + entry.name;
      if (releasePaths.has(path)) continue;
      const absolute = join(directory, entry.name);
      if (entry.isDirectory()) {
        scan(absolute, path + '/');
      } else if (entry.isFile()) {
        files[path] = createHash('sha256').update(readFileSync(absolute)).digest('hex');
      } else {
        throw new Error(`Expected a regular file in the OSS export: ${path}`);
      }
    }
  }

  scan(root);
  return files;
}

export function ossUiComponentModules(freeItems) {
  return freeItems
    .filter(item => item.type === 'registry:ui')
    .flatMap(item => item.files.map(file => file.path))
    .filter(path => path.startsWith('components/'))
    .map(path => path.replace(/^components\//, '').replace(/\.tsx?$/, ''))
    .sort();
}
