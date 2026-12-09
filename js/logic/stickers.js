// Pure Sticker logic: which Sticker to award, and what the Sticker Book shows.
// No DOM, storage, Date or Math.random() calls (rng is injected).

const count = (owned, id) => {
  const n = Object.prototype.hasOwnProperty.call(owned, id) ? owned[id] : 0;
  return n > 0 ? n : 0;
};

/** Pick a Sticker id: uniformly among unowned, or any from `set` once all are owned. Null for an empty set. */
export function award(owned, set, rng = Math.random) {
  if (!Array.isArray(set) || set.length === 0) return null;
  const have = owned && typeof owned === 'object' ? owned : {};
  const unowned = set.filter((id) => count(have, id) === 0);
  const pool = unowned.length > 0 ? unowned : set;
  return pool[Math.floor(rng() * pool.length)];
}

/** Book slots in content order: `[{ id, art, count }]`, count 0 when unowned. Ids not in content are not shown. */
export function bookSlots(owned, stickers) {
  const have = owned && typeof owned === 'object' ? owned : {};
  return stickers.map((s) => ({ id: s.id, art: s.art, count: count(have, s.id) }));
}
