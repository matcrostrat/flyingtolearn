// Grown-up Area view: settings placeholder plus a diagnostics footer, built from a plain snapshot.
// Never imports the save or the store. Grown-up text may be read; nothing here is spoken.
import { storageLabel } from '../platform/diagnostics.js';

export const NOT_INSTALLED = 'Not installed – progress may be lost. Add to Home Screen.';

function row(dl, label, value) {
  const dt = document.createElement('dt');
  dt.textContent = label;
  const dd = document.createElement('dd');
  dd.textContent = value;
  dl.append(dt, dd);
}

function note(parent, text) {
  const p = document.createElement('p');
  p.className = 'grownup-note';
  p.textContent = text;
  parent.appendChild(p);
}

/** @param {HTMLElement} el the footer element
 *  @param {object} view { channel, readOnly, readOnlyReason, writeFailed, storeFailed, stickerKinds,
 *    stickerTotal, stickerSetSize, skillRecords, diag } (diag null while loading) */
export function renderGrownup(el, view) {
  el.textContent = '';
  if (view.storeFailed) {
    note(el, "Saved data failed to start here. The game plays normally but is not saving.");
  } else if (view.readOnly) {
    note(
      el,
      `Saved data couldn't be used here (reason: ${view.readOnlyReason ?? 'unknown'}). The game plays normally but is not saving. Nothing has been deleted.`,
    );
  } else if (view.writeFailed) {
    note(el, 'The last save failed (storage full or blocked). Progress since then may not be kept.');
  }
  const dl = document.createElement('dl');
  const d = view.diag;
  const release = d ? d.release + (d.pending ? ` (update waiting: ${d.pending})` : '') : '…';
  row(dl, 'Release', release);
  row(dl, 'Channel', view.channel);
  const readOnly = view.readOnly || view.storeFailed;
  row(dl, 'Storage', d ? storageLabel({ readOnly, persisted: d.persisted }) : readOnly ? 'read-only' : '…');
  row(dl, 'Installed', d ? (d.standalone ? 'yes' : NOT_INSTALLED) : '…');
  row(dl, 'Stickers', `${view.stickerKinds} of ${view.stickerSetSize} kinds (${view.stickerTotal} in all)`);
  row(dl, 'Skill Records', String(view.skillRecords));
  el.appendChild(dl);
}
