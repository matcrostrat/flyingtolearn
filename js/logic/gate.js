// Grown-up Gate (D7): a UX lock, not security. The Pilot can't read a spelled-out teen number,
// so he can't tell which numeral to tap. Pure: no DOM, rng is injected. Nothing is stored.

export const GATE_WORDS = {
  11: 'eleven',
  12: 'twelve',
  13: 'thirteen',
  14: 'fourteen',
  15: 'fifteen',
  16: 'sixteen',
  17: 'seventeen',
  18: 'eighteen',
  19: 'nineteen',
};

const TEENS = Object.keys(GATE_WORDS).map(Number);

/** 17 -> 71. 11 swaps to itself. */
export function swapDigits(n) {
  return Number(String(n).split('').reverse().join(''));
}

function shuffle(arr, rng) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** @returns {{ numeral: number, word: string, choices: number[] }} */
export function newGate(rng = Math.random) {
  const numeral = TEENS[Math.floor(rng() * TEENS.length)];
  const picked = [numeral];
  const swap = swapDigits(numeral);
  if (swap !== numeral) picked.push(swap);
  // Plausible two-digit distractors: the other teens and their swaps.
  const pool = [];
  for (const t of TEENS) {
    for (const c of [t, swapDigits(t)]) {
      if (c !== numeral && c !== swap && !pool.includes(c)) pool.push(c);
    }
  }
  for (const c of shuffle(pool, rng)) {
    if (picked.length >= 4) break;
    picked.push(c);
  }
  return { numeral, word: GATE_WORDS[numeral], choices: shuffle(picked, rng) };
}

/** True only for the correct numeral (a data- attribute string is fine). */
export function checkGate(gate, choice) {
  return Number(choice) === gate.numeral;
}
