// Footer diagnostics for the Grown-up Area (D10): release id, install status, storage persistence.
// Browser probes live here; the pure helpers are unit-tested. readDiagnostics never throws.

/** Pick the active (and any waiting) release from CacheStorage names, for this channel only. */
export function releaseFromCaches(names, channel) {
  const prefix = `ftl-${channel}-`;
  const mine = (names || []).filter((n) => typeof n === 'string' && n.startsWith(prefix)).map((n) => n.slice(prefix.length));
  if (mine.length === 0) return { release: 'dev', pending: null };
  // keys() is in creation order: first is current, last is a waiting update.
  return { release: mine[0], pending: mine.length > 1 ? mine[mine.length - 1] : null };
}

export function isStandaloneFrom({ navStandalone, displayModeStandalone }) {
  return navStandalone === true || displayModeStandalone === true;
}

/** persisted: true | false | null (API missing). */
export function storageLabel({ readOnly, persisted }) {
  if (readOnly) return 'read-only';
  if (persisted === true) return 'persisted';
  if (persisted === false) return 'not persisted';
  return 'unknown';
}

const logError = (e) => console.error('[ftl]', 'diagnostics', e);

export async function readDiagnostics(channel) {
  let names = [];
  try {
    if (globalThis.caches?.keys) names = await globalThis.caches.keys();
  } catch (e) {
    logError(e);
  }
  const { release, pending } = releaseFromCaches(names, channel);

  let persisted = null;
  try {
    const p = globalThis.navigator?.storage?.persisted?.();
    if (p) persisted = !!(await p);
  } catch (e) {
    logError(e);
  }

  let navStandalone = false;
  let displayModeStandalone = false;
  try {
    navStandalone = globalThis.navigator?.standalone === true;
  } catch (e) {
    logError(e);
  }
  try {
    displayModeStandalone = !!globalThis.matchMedia?.('(display-mode: standalone)')?.matches;
  } catch (e) {
    logError(e);
  }
  return { release, pending, standalone: isStandaloneFrom({ navStandalone, displayModeStandalone }), persisted };
}
