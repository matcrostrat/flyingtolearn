import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GATE_WORDS, newGate, checkGate, swapDigits } from '../js/logic/gate.js';
import { seeded } from './helpers/seeded.js';

test('spelling of eleven to nineteen', () => {
  assert.deepEqual(
    Object.values(GATE_WORDS),
    ['eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'],
  );
});

test('swapDigits', () => {
  assert.equal(swapDigits(17), 71);
  assert.equal(swapDigits(11), 11);
});

test('property: every gate is well formed', () => {
  const rng = seeded(7);
  for (let i = 0; i < 1000; i++) {
    const g = newGate(rng);
    assert.ok(Number.isInteger(g.numeral) && g.numeral >= 11 && g.numeral <= 19);
    assert.equal(g.word, GATE_WORDS[g.numeral]);
    assert.equal(g.choices.length, 4);
    assert.equal(new Set(g.choices).size, 4);
    for (const c of g.choices) assert.ok(Number.isInteger(c) && c >= 10 && c <= 99);
    assert.ok(g.choices.includes(g.numeral));
    const swap = swapDigits(g.numeral);
    if (swap !== g.numeral) assert.ok(g.choices.includes(swap));
    for (const c of g.choices) assert.equal(checkGate(g, c), c === g.numeral);
    assert.equal(checkGate(g, String(g.numeral)), true);
  }
});

test('all numbers reachable; answer position varies', () => {
  const rng = seeded(3);
  const nums = new Set();
  const positions = new Set();
  for (let i = 0; i < 500; i++) {
    const g = newGate(rng);
    nums.add(g.numeral);
    positions.add(g.choices.indexOf(g.numeral));
  }
  assert.equal(nums.size, 9);
  assert.equal(positions.size, 4);
});

test('eleven still has four distinct choices', () => {
  const rng = seeded(1);
  let seen = 0;
  for (let i = 0; i < 2000 && seen < 20; i++) {
    const g = newGate(rng);
    if (g.numeral !== 11) continue;
    seen++;
    assert.equal(new Set(g.choices).size, 4);
  }
  assert.ok(seen > 0);
});

test('deterministic for a seed', () => {
  assert.deepEqual(newGate(seeded(99)), newGate(seeded(99)));
});
