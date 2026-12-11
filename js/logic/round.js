// Round results -> Skill Records. Pure and DOM-free.
// The outcome codes ('f' | 'r' | 'g') are the saved-data contract (D4). No clock or randomness calls here:
// time comes in as a Date parameter.

/** @typedef {[string, string, 'f'|'r'|'g']} SkillRecord */

/** Outcome codes: first try, after a retry, Guided Answer. */
export const OUTCOMES = ['f', 'r', 'g'];

/** Outcome code from the number of Misses before the Round ended. */
export function outcomeFromMisses(misses) {
  return misses >= 2 ? 'g' : misses >= 1 ? 'r' : 'f';
}

/** Stream-Mission tally: Misses reset only on a catch (not at the reminder); outcome is non-null on a catch. */
export function streamTouch(misses, matched) {
  if (matched) return { misses: 0, outcome: outcomeFromMisses(misses) };
  return { misses: misses + 1, outcome: null };
}

/** Local calendar day 'YYYY-MM-DD' (never the UTC day). */
export function localDay(date) {
  const m = date.getMonth() + 1;
  const d = date.getDate();
  return date.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (d < 10 ? '0' : '') + d;
}

/** The D4 tuple [day, skillId, outcome], or null if date/skillId/outcome are not valid. */
export function skillRecord(date, skillId, outcome) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return null;
  if (typeof skillId !== 'string' || skillId === '' || !OUTCOMES.includes(outcome)) return null;
  return [localDay(date), skillId, outcome];
}
