// Grown-up Gate view: builds the instruction and the four numerals from a gate snapshot.
// DOM only: no game rules, no storage, no audio. Nothing here is spoken.

/** @param {{ textEl: HTMLElement, choicesEl: HTMLElement }} el
 *  @param {{ word: string, choices: number[] }} gate
 *  @param {{ onPick: (n: number) => void }} opts */
export function renderGate({ textEl, choicesEl }, gate, { onPick }) {
  textEl.textContent = `Tap the number ${gate.word}`;
  choicesEl.textContent = '';
  for (const n of gate.choices) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'gate-choice';
    b.dataset.n = String(n);
    b.setAttribute('aria-label', String(n));
    b.textContent = String(n);
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      onPick(Number(b.dataset.n));
    });
    choicesEl.appendChild(b);
  }
}
