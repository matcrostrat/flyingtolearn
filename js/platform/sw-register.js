// Registers the service worker and applies a waiting update ONLY while the game is still on the
// start screen (before Play), so an update never interrupts a Session (FR-17).
// Never registers on localhost. Nothing here throws at the Pilot.

/** @param {string} hostname */
export function isLocalHost(hostname) {
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1' || hostname === '[::1]';
}

/** An update is applied only if one is waiting, this page was already controlled, and the game allows it. */
export function shouldApplyUpdate({ hasWaiting, hadController, canApply }) {
  return !!(hasWaiting && hadController && canApply);
}

/** @param {{ canApplyUpdate: () => boolean }} opts */
export function registerServiceWorker({ canApplyUpdate }) {
  try {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    if (isLocalHost(location.hostname)) return;

    const sw = navigator.serviceWorker;
    const hadController = !!sw.controller; // first-ever install has none: never reload then
    let reloading = false;

    const tryApply = (reg) => {
      try {
        if (reloading) return;
        if (!shouldApplyUpdate({ hasWaiting: !!reg.waiting, hadController, canApply: !!canApplyUpdate() })) return;
        reloading = true;
        sw.addEventListener('controllerchange', () => location.reload(), { once: true });
        reg.waiting.postMessage('SKIP_WAITING');
      } catch (e) {
        console.error('[ftl]', 'sw apply failed', e);
      }
    };

    const start = () => {
      sw.register('sw.js', { scope: './', updateViaCache: 'none' })
        .then((reg) => {
          tryApply(reg);
          reg.addEventListener('updatefound', () => {
            const w = reg.installing;
            if (!w) return;
            w.addEventListener('statechange', () => {
              if (w.state === 'installed') tryApply(reg);
            });
          });
        })
        .catch((e) => console.error('[ftl]', 'sw register failed', e));
    };

    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start, { once: true });
  } catch (e) {
    console.error('[ftl]', 'sw register failed', e);
  }
}
