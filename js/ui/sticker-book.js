// Sticker Book view: builds the grid from a slots snapshot. No storage access here.

/** Render slots into gridEl. Owned: emoji disc (+ xN badge for duplicates); unowned: a soft blank outline. */
export function renderStickerBook(gridEl, slots, opts = {}) {
  const highlight = opts.highlight;
  gridEl.textContent = '';
  for (const slot of slots) {
    const cell = document.createElement('div');
    cell.className = 'book-cell';
    if (slot.count > 0) {
      cell.classList.add('owned');
      if (highlight && highlight.has(slot.id)) cell.classList.add('new');
      cell.setAttribute('aria-label', slot.id);
      cell.textContent = slot.art;
      if (slot.count >= 2) {
        const badge = document.createElement('span');
        badge.className = 'book-badge';
        badge.textContent = `×${slot.count}`;
        cell.appendChild(badge);
      }
    } else {
      cell.classList.add('empty');
      cell.setAttribute('aria-label', 'empty');
    }
    gridEl.appendChild(cell);
  }
}
