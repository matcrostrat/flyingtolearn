import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { shippedFiles, isPublished } from '../scripts/gen-precache.mjs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('precache.json lists exactly the shipped files', () => {
  const listed = JSON.parse(read('precache.json'));
  const shipped = shippedFiles();
  const missing = shipped.filter((f) => !listed.includes(f));
  const extra = listed.filter((f) => !shipped.includes(f));
  assert.deepEqual(missing, [], 'shipped but not in precache.json (run npm run precache)');
  assert.deepEqual(extra, [], 'in precache.json but not shipped (run npm run precache)');
});

test('precache.json is sorted, unique and relative', () => {
  const listed = JSON.parse(read('precache.json'));
  assert.deepEqual(listed, [...new Set(listed)].sort());
  for (const p of listed) assert.ok(!p.startsWith('/') && !p.startsWith('./'), p);
  assert.ok(!listed.includes('sw.js') && !listed.includes('precache.json'));
});

test('sw.js RELEASE matches the top CHANGELOG entry', () => {
  const sw = read('sw.js');
  const rel = /const RELEASE = '(r\d+)';/.exec(sw);
  assert.ok(rel, "sw.js needs: const RELEASE = 'r<N>';");
  const head = /^## (r\d+):/m.exec(read('CHANGELOG.md'));
  assert.ok(head, 'CHANGELOG.md needs a "## r<N>:" heading');
  assert.equal(rel[1], head[1]);
});

test('sw.js carries the literal BUILD placeholder CI replaces', () => {
  assert.ok(read('sw.js').includes("const BUILD = '__BUILD__';"));
});

test('index.html has the CSP, manifest and apple-touch-icon', () => {
  const html = read('index.html');
  const csp =
    "default-src 'self'; img-src 'self' data:; media-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'";
  assert.ok(html.includes(`<meta http-equiv="Content-Security-Policy" content="${csp}" />`), 'CSP meta missing or changed');
  assert.ok(html.includes('<link rel="manifest" href="manifest.webmanifest" />'));
  assert.ok(html.includes('<link rel="apple-touch-icon" href="img/icons/icon-180.png" />'));
  assert.ok(html.indexOf('Content-Security-Policy') < html.indexOf('<link'), 'CSP must come before any resource');
});

test('manifest.webmanifest is installable and its icons exist', () => {
  const m = JSON.parse(read('manifest.webmanifest'));
  assert.equal(m.display, 'standalone');
  assert.equal(m.start_url, './');
  assert.ok(m.icons.length >= 2);
  for (const i of m.icons) assert.ok(existsSync(new URL('../' + i.src, import.meta.url)), i.src);
});

test('precache skips what the deploy never publishes (dotfiles, *.md)', () => {
  for (const n of ['.DS_Store', '.env.local', 'README.md', 'notes.md']) assert.equal(isPublished(n), false, n);
  for (const n of ['main.js', 'x.mp3', 'manifest.json', 'style.css']) assert.equal(isPublished(n), true, n);
  for (const p of JSON.parse(read('precache.json'))) assert.ok(isPublished(p.split('/').pop()), p);
});

test('a tree whose page registers a service worker ships sw.js (CI enforces the same on deploy)', () => {
  if (existsSync(new URL('../js/platform/sw-register.js', import.meta.url))) {
    assert.ok(existsSync(new URL('../sw.js', import.meta.url)), 'sw.js missing: use scripts/sw-kill-switch.js instead of deleting it');
  }
});
