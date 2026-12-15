// Pure Session timer: counts visible play time from Play and says when the limit is reached.
// Guarantees: no clock, no DOM, no storage. The caller passes visible seconds; the Session lives
// in memory only, is never saved, and starts fresh at each Play (D6).
import { TIMER_OPTIONS } from './save.js';

/**
 * @typedef {Object} Session
 * @property {number} limitMin   0 (Off) or one of TIMER_OPTIONS, fixed when the Session starts
 * @property {number} elapsedSec visible play time so far
 * @property {boolean} timeUp    true once elapsedSec reaches the limit; never goes back to false
 */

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
