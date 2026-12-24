// Pure Session timer: counts visible play time from Play, says when the limit is reached, decides
// when to land, and shapes the lock helpers. Guarantees: no clock, no DOM, no storage. The caller passes visible seconds; the Session lives
// in memory only, is never saved, and starts fresh at each Play (D6).
import { TIMER_OPTIONS } from './save.js';

/**
 * @typedef {Object} Session
 * @property {number} limitMin   0 (Off) or one of TIMER_OPTIONS, fixed when the Session starts
 * @property {number} elapsedSec visible play time so far
 * @property {boolean} timeUp    true once elapsedSec reaches the limit; never goes back to false
 * @property {boolean} [landed]  true once the landing has started (at most once per Session)
 */

/** @typedef {{landed: boolean, at: string|null}} Lock  same shape as SaveData.lock */

/** Longest single frame counted, so the frame after a wake or tab return can't add minutes. */
export const MAX_TICK_SEC = 0.25;

const isPositive = (n) => typeof n === 'number' && Number.isFinite(n) && n > 0;

/** Seconds of visible play in a raw frame delta: 0 while hidden or for a bad delta, else capped. */
export function visibleDt(rawSec, hidden) {
  if (hidden || !isPositive(rawSec)) return 0;
  return Math.min(rawSec, MAX_TICK_SEC);
}

/** A new Session with the saved limit. Anything not in TIMER_OPTIONS means Off, never a surprise landing. */
export function newSession(timerMin) {
  return { limitMin: TIMER_OPTIONS.includes(timerMin) ? timerMin : 0, elapsedSec: 0, timeUp: false };
}

/** Add visible seconds. Returns a new Session (the input is untouched); bad deltas return it unchanged. */
export function tick(session, dtVisible) {
  if (!isPositive(dtVisible)) return session;
  const elapsedSec = session.elapsedSec + dtVisible;
  const timeUp = session.timeUp || (session.limitMin > 0 && elapsedSec >= session.limitMin * 60);
  return { ...session, elapsedSec, timeUp };
}

/** True only when the timer has expired and this Session hasn't landed yet. */
export function shouldLand(session) {
  return !!session && typeof session === 'object' && session.timeUp === true && !session.landed;
}

/** What follows a completed Mission: land if time is up, else back to the picker. */
export function onMissionComplete(session) {
  return shouldLand(session) ? 'land' : 'picker';
}

/** Latch that the landing has started, so it happens at most once. Returns a new Session. */
export function markLanded(session) {
  return { ...session, landed: true };
}

const isPlainObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);

/** True only for a saved lock with landed === true. */
export function isLocked(lock) {
  return !!lock && typeof lock === 'object' && lock.landed === true;
}

/** The lock after landing. The caller supplies the ISO time. Unknown fields are kept; input untouched. */
export function landedLock(lock, atIso) {
  return { ...(isPlainObj(lock) ? lock : {}), landed: true, at: typeof atIso === 'string' ? atIso : null };
}

/** The lock after a Grown-up passes the Gate. Unknown fields are kept; input untouched. */
export function clearedLock(lock) {
  return { ...(isPlainObj(lock) ? lock : {}), landed: false, at: null };
}
