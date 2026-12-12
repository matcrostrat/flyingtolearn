// The only module that touches localStorage. Never throws at the Pilot.
import {
  CURRENT_VERSION,
  MIGRATIONS,
  defaultSave,
  parseSave,
  normalize,
  normalizeLosesData,
  migrate,
} from '../logic/save.js';
import { getChannel, saveKey, backupKey, repairKey } from './channel.js';

const clone = (x) => JSON.parse(JSON.stringify(x));

function deepFreeze(o) {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const k of Object.keys(o)) deepFreeze(o[k]);
  }
  return o;
}

const logError = (...a) => console.error('[ftl]', ...a);

export function createStore(opts = {}) {
  const channel = opts.channel ?? getChannel();
  const migrations = opts.migrations ?? MIGRATIONS;
  const currentVersion = opts.currentVersion ?? CURRENT_VERSION;
  const onError = opts.onError ?? logError;
  const key = saveKey(channel);
  // The localStorage getter itself can throw (Safari with site data blocked, sandboxed iframes).
  // A null storage makes load() fail its first read, which is the read-only path.
  let storage = null;
  if ('storage' in opts) storage = opts.storage;
  else {
    try {
      storage = globalThis.localStorage;
    } catch (e) {
      onError('localStorage unavailable', e);
    }
  }

  let data = defaultSave();
  let readOnly = false;
  let reason = null;
  let snapshot = null;
  let writeFailed = false; // the last write attempt failed: memory and disk may have drifted
  let pendingRepairRaw = null; // raw save that the next write would lossily repair; backed up first

  const goReadOnly = (why) => {
    readOnly = true;
    reason = why;
  };

  function load() {
    data = defaultSave();
    readOnly = false;
    reason = null;
    snapshot = null;
    writeFailed = false;
    pendingRepairRaw = null;
    try {
      let raw = storage.getItem(key);
      if (channel === 'next' && raw === null) {
        const liveRaw = storage.getItem(saveKey('live')); // read only, never written
        if (liveRaw !== null) {
          try {
            storage.setItem(key, liveRaw);
          } catch (e) {
            onError('preview copy failed', e);
          }
          raw = liveRaw;
        }
      }
      const res = parseSave(raw, currentVersion);
      if (!res.ok) {
        if (res.reason !== 'missing') goReadOnly(res.reason);
        return;
      }
      if (res.data.v < currentVersion) {
        const bKey = backupKey(channel, res.data.v);
        try {
          if (storage.getItem(bKey) === null) storage.setItem(bKey, raw);
          data = normalize(migrate(res.data, res.data.v, migrations, currentVersion), currentVersion);
          storage.setItem(key, JSON.stringify(data));
        } catch (e) {
          onError('migration failed, read-only', e);
          data = normalize(res.data, currentVersion);
          goReadOnly('migration-failed');
        }
        return;
      }
      data = normalize(res.data, currentVersion);
      if (normalizeLosesData(res.data)) pendingRepairRaw = raw;
    } catch (e) {
      onError('load failed, read-only', e);
      data = defaultSave();
      goReadOnly('unreadable');
    }
  }

  function get() {
    if (!snapshot) snapshot = deepFreeze(clone(data));
    return snapshot;
  }

  function update(fn) {
    let next;
    try {
      const draft = clone(data);
      fn(draft);
      next = normalize(draft, currentVersion);
    } catch (e) {
      onError('update failed', e);
      return;
    }
    data = next;
    snapshot = null;
    if (readOnly) return;
    if (pendingRepairRaw !== null) {
      // Keep the pre-repair original before overwriting it. If that fails, skip this write and retry next time.
      try {
        const rKey = repairKey(channel);
        if (storage.getItem(rKey) === null) storage.setItem(rKey, pendingRepairRaw);
        pendingRepairRaw = null;
      } catch (e) {
        onError('repair backup failed, write skipped', e);
        writeFailed = true;
        return;
      }
    }
    try {
      storage.setItem(key, JSON.stringify(data));
      writeFailed = false;
    } catch (e) {
      onError('save write failed', e);
      writeFailed = true;
    }
  }

  /** Re-read after another tab wrote. If that save can't be used here (newer version, corrupt),
   *  keep what we already have in memory and stop writing, rather than resetting to an empty save. */
  function reload() {
    const prev = data;
    load();
    if (readOnly) {
      data = prev;
      snapshot = null;
    }
  }

  const isReadOnly = () => readOnly;
  const status = () => ({ readOnly, reason, channel, writeFailed });

  return { load, reload, get, update, isReadOnly, status };
}

let shared = null;
export function getStore() {
  if (!shared) {
    shared = createStore();
    shared.load();
    // Another tab on the same channel wrote: reload so our next update starts from its data.
    try {
      const ownKey = saveKey(shared.status().channel);
      if (typeof globalThis.addEventListener === 'function') {
        globalThis.addEventListener('storage', (e) => {
          if (e.key !== ownKey) return;
          if (e.storageArea && e.storageArea !== globalThis.localStorage) return;
          shared.reload();
        });
      }
    } catch (e) {
      logError('storage listener failed', e);
    }
  }
  return shared;
}

let persistAsked = false;
export function requestPersist() {
  if (persistAsked) return undefined;
  persistAsked = true;
  try {
    const p = globalThis.navigator?.storage?.persist?.();
    if (!p) return undefined;
    return Promise.resolve(p).then(
      (r) => console.info('[ftl]', 'storage persisted:', r),
      () => {},
    );
  } catch {
    return undefined;
  }
}

/** Test-only: reset the once-flag. */
export function _resetPersistForTests() {
  persistAsked = false;
}
