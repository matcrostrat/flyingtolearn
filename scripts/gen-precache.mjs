// Writes precache.json: every file the game ships, so the service worker can cache all of it.
// Run after adding, removing or regenerating any shipped file: npm run precache
// (test/release.test.js fails if precache.json drifts from what is on disk.)
import { readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = new URL('../', import.meta.url);
const DIRS = ['js', 'css', 'audio', 'img'];
const FILES = ['index.html', 'manifest.webmanifest'];

/** Mirrors the deploy's rsync excludes: dotfiles (.DS_Store, .env*) and *.md are never published. */
export function isPublished(name) {
  return !name.startsWith('.') && !name.endsWith('.md');
}

function walk(rel) {
  const out = [];
  for (const e of readdirSync(new URL(rel + '/', ROOT), { withFileTypes: true })) {
    if (!isPublished(e.name)) continue;
    const p = rel + '/' + e.name;
    if (e.isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}

export function shippedFiles() {
  return [...FILES, ...DIRS.flatMap(walk)].sort();
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const list = shippedFiles();
  writeFileSync(new URL('precache.json', ROOT), JSON.stringify(list, null, 2) + '\n');
  console.info(`precache.json: ${list.length} files`);
}
