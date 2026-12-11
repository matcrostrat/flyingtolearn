// Pure saved-data logic (schema v1). No browser APIs, no clock, no randomness.

/**
 * @typedef {Object} SaveData
 * @property {number} v
 * @property {Record<string, number>} stickers
 * @property {Array<import('./round.js').SkillRecord|unknown>} skills
 * @property {{timerMin: number}} settings
 * @property {string|null} copilotName
 * @property {{landed: boolean, at: string|null}} lock
 * @property {string} profile
 */

export const CURRENT_VERSION = 1;
export const DEFAULT_PROFILE = 'pilot1';
export const TIMER_OPTIONS = [0, 10, 15, 20, 30];

/** Forward migrations keyed by the version they migrate FROM. v1 is the first version. */
export const MIGRATIONS = {};

/** @returns {SaveData} a fresh default save (new object every call). */
export function defaultSave() {
  return {
    v: CURRENT_VERSION,
    stickers: {},
    skills: [],
    settings: { timerMin: 0 },
    copilotName: null,
    lock: { landed: false, at: null },
    profile: DEFAULT_PROFILE,
  };
}

function isPlainObject(x) {
  return x !== null && typeof x === 'object' && !Array.isArray(x);
}

const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const clone = (x) => JSON.parse(JSON.stringify(x));

/**
 * @param {string|null|undefined} raw
 * @param {number} [currentVersion] injectable for tests
 * @returns {{ok: true, data: object} | {ok: false, reason: 'missing'|'corrupt'|'newer'}}
 */
export function parseSave(raw, currentVersion = CURRENT_VERSION) {
  if (raw === null || raw === undefined) return { ok: false, reason: 'missing' };
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return { ok: false, reason: 'corrupt' };
  }
  if (!isPlainObject(data)) return { ok: false, reason: 'corrupt' };
  if (!Number.isInteger(data.v) || data.v < 1) return { ok: false, reason: 'corrupt' };
  if (data.v > currentVersion) return { ok: false, reason: 'newer' };
  return { ok: true, data };
}

/**
 * Fill defaults for every known field; keep unknown fields. Idempotent, non-mutating.
 * @param {object} data
 * @param {number} [version] the version to stamp; injectable so tests can exercise migrations
 * @returns {SaveData}
 */
export function normalize(data, version = CURRENT_VERSION) {
  const src = isPlainObject(data) ? data : {};
  // fromEntries defines own properties, so an id like "__proto__" survives.
  const stickers = isPlainObject(src.stickers)
    ? Object.fromEntries(Object.entries(src.stickers).filter(([, n]) => Number.isInteger(n) && n >= 0))
    : {};
  const settingsIn = isPlainObject(src.settings) ? src.settings : {};
  const lockIn = isPlainObject(src.lock) ? src.lock : {};
  return {
    ...clone(src),
    v: version,
    stickers,
    skills: Array.isArray(src.skills) ? clone(src.skills) : [],
    settings: {
      ...clone(settingsIn),
      timerMin: TIMER_OPTIONS.includes(settingsIn.timerMin) ? settingsIn.timerMin : 0,
    },
    copilotName: typeof src.copilotName === 'string' ? src.copilotName : null,
    lock: {
      ...clone(lockIn),
      landed: typeof lockIn.landed === 'boolean' ? lockIn.landed : false,
      at: typeof lockIn.at === 'string' ? lockIn.at : null,
    },
    profile: typeof src.profile === 'string' ? src.profile : DEFAULT_PROFILE,
  };
}

/**
 * True when normalize() would drop or replace a value that IS present in `data` (a lossy repair),
 * as opposed to only filling in missing fields. The store backs up the raw string before such a write.
 * @param {object} data
 */
export function normalizeLosesData(data) {
  if (!isPlainObject(data)) return true;
  const out = normalize(data);
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  for (const k of ['stickers', 'skills', 'copilotName', 'profile']) {
    if (has(data, k) && !same(data[k], out[k])) return true;
  }
  for (const [k, subs] of [['settings', ['timerMin']], ['lock', ['landed', 'at']]]) {
    if (!has(data, k)) continue;
    if (!isPlainObject(data[k])) return true;
    for (const sub of subs) if (has(data[k], sub) && !same(data[k][sub], out[k][sub])) return true;
  }
  return false;
}

/**
 * Apply migrations[n] for n = from … target-1, in order. Each is pure and sets v: n+1.
 * Steps get a private copy; a step returning a non-object or the wrong v throws.
 * @param {object} data
 * @param {number} from
 * @param {Record<number, (d: object) => object>} [migrations]
 * @param {number} [target]
 */
export function migrate(data, from, migrations = MIGRATIONS, target = CURRENT_VERSION) {
  let out = clone(data);
  for (let n = from; n < target; n++) {
    const step = migrations[n];
    if (typeof step !== 'function') throw new Error(`no migration from v${n}`);
    const next = step(out);
    if (!isPlainObject(next) || next.v !== n + 1) throw new Error(`migration from v${n} returned an invalid save`);
    out = next;
  }
  return out;
}
