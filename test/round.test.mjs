import test from 'node:test';
import assert from 'node:assert/strict';
import { nextPhase, stepAt, createInviter } from '../public/round.mjs';

test('na het liedje komt eerst de ouder, feest pas na "Klaar"', () => {
  assert.equal(nextPhase('kind', 'done'), 'ouder');
  assert.equal(nextPhase('ouder', 'timeout'), 'ouder');
  assert.equal(nextPhase('ouder', 'start'), 'ouder');
  assert.equal(nextPhase('ouder', 'ready'), 'klaar');
  assert.equal(nextPhase('klaar', 'timeout'), 'rust');
});

test('stoppen kan verder gaan of naar de ouder', () => {
  assert.equal(nextPhase('kind', 'stop'), 'gestopt');
  assert.equal(nextPhase('gestopt', 'start'), 'kind');
  assert.equal(nextPhase('gestopt', 'parent'), 'ouder');
});

test('zes stappen, eerst onder', () => {
  for (const [length, position, index] of [[120, 0, 0], [120, 19.9, 0], [120, 20, 1], [120, 59.9, 2], [120, 60, 3], [120, 119.9, 5], [120, 120, 5], [20, 3.3, 0], [20, 3.4, 1], [20, 10, 3]]) {
    assert.equal(stepAt(position, length).index, index, `${position}/${length}`);
  }
  assert.deepEqual(stepAt(70, 120), { index: 3, jaw: 'Boven', surface: 0 });
});

const invites = (waiting, until = 140) => {
  const update = createInviter(), at = [];
  for (let t = 0; t <= until; t++) if (update(waiting(t), t)) at.push(t);
  return at;
};

test('wachten geeft één uitnodiging na 7 s', () => {
  assert.deepEqual(invites(() => true), [7]);
  assert.deepEqual(invites((t) => t < 6), []);
});

test('tussen twee uitnodigingen zit minstens 20 s', () => {
  assert.deepEqual(invites((t) => t !== 9, 60), [7, 27]);
});
