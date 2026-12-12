import { test } from 'node:test';
import assert from 'node:assert/strict';
import { releaseFromCaches, isStandaloneFrom, storageLabel } from '../js/platform/diagnostics.js';

test('releaseFromCaches: strips prefix, filters by channel', () => {
  assert.deepEqual(releaseFromCaches(['ftl-live-r2-abc1234'], 'live'), { release: 'r2-abc1234', pending: null });
  assert.deepEqual(releaseFromCaches(['ftl-live-r2-abc1234', 'ftl-next-r3-zzz'], 'next'), { release: 'r3-zzz', pending: null });
});
test('releaseFromCaches: dev when none for this channel', () => {
  assert.deepEqual(releaseFromCaches([], 'live'), { release: 'dev', pending: null });
  assert.deepEqual(releaseFromCaches(['ftl-next-r1-a'], 'live'), { release: 'dev', pending: null });
  assert.deepEqual(releaseFromCaches(undefined, 'live'), { release: 'dev', pending: null });
});
test('releaseFromCaches: two caches means an update is waiting', () => {
  assert.deepEqual(releaseFromCaches(['ftl-live-r1-a', 'other', 'ftl-live-r2-b'], 'live'), { release: 'r1-a', pending: 'r2-b' });
});
test('isStandaloneFrom', () => {
  assert.equal(isStandaloneFrom({ navStandalone: true, displayModeStandalone: false }), true);
  assert.equal(isStandaloneFrom({ navStandalone: false, displayModeStandalone: true }), true);
  assert.equal(isStandaloneFrom({ navStandalone: undefined, displayModeStandalone: false }), false);
});
test('storageLabel', () => {
  assert.equal(storageLabel({ readOnly: true, persisted: true }), 'read-only');
  assert.equal(storageLabel({ readOnly: false, persisted: true }), 'persisted');
  assert.equal(storageLabel({ readOnly: false, persisted: false }), 'not persisted');
  assert.equal(storageLabel({ readOnly: false, persisted: null }), 'unknown');
});
