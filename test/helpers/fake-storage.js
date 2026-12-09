// Map-backed localStorage stand-in with a call log and failure switches.
export function fakeStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  const s = {
    map,
    log: [],
    failSet: false,
    failGet: false,
    getItem(k) {
      s.log.push(['get', k]);
      if (s.failGet) throw new Error('get blocked');
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      s.log.push(['set', k, v]);
      if (s.failSet) throw new Error('QuotaExceededError');
      map.set(k, String(v));
    },
    removeItem(k) {
      s.log.push(['remove', k]);
      map.delete(k);
    },
    writes() {
      return s.log.filter((e) => e[0] !== 'get');
    },
  };
  return s;
}
