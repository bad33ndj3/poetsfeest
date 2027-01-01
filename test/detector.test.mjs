import test from 'node:test';
import assert from 'node:assert/strict';
import { createDetector } from '../public/detector.mjs';
import { SCENARIOS, noisy } from '../public/sim.mjs';

function run(frameAt, { fps = 30, seconds = 5, drop = () => false } = {}) {
  const update = createDetector();
  const states = [];
  for (let i = 0; i < seconds * fps; i++) {
    const t = i / fps;
    const frame = noisy(frameAt(t), i);
    states.push({ t, ...update({ t, ...frame, hands: drop(i) ? [] : frame.hands }) });
  }
  return states;
}
const share = (states, state, from = 2) => {
  const late = states.filter((s) => s.t >= from);
  return late.filter((s) => s.state === state).length / late.length;
};

for (const [name, s] of Object.entries(SCENARIOS)) {
  for (const fps of [30, 15, 10]) {
    test(`${name} @ ${fps}fps → ${s.expect}`, () => {
      const states = run(s.frame, { fps });
      const from = name === 'occluded' ? 3.7 : 2;
      const until = name === 'occluded' ? states.filter((x) => x.t < 6.5) : states;
      assert.ok(share(until, s.expect, from) > 0.9, `aandeel ${share(until, s.expect, from)}`);
      if (s.expect !== 'brushing' && name !== 'occluded') assert.equal(share(states, 'brushing', 0), 0);
    });
  }
}

test('losse gemiste handframes houden poetsen vast of onzeker, nooit "niet"', () => {
  const states = run(SCENARIOS.brushing.frame, { drop: (i) => i % 7 === 0 });
  assert.equal(share(states, 'brushing'), 1);
});

test('losse gemiste gezichtsframes laten de status niet flikkeren', () => {
  const states = run((t) => {
    const f = SCENARIOS.brushing.frame(t);
    return Math.round(t * 30) % 7 === 0 ? { ...f, face: null } : f;
  });
  assert.equal(share(states, 'brushing'), 1);
});

test('gezicht 2 s kwijt na poetsen geeft onzeker', () => {
  const states = run((t) => (t < 3 ? SCENARIOS.brushing : SCENARIOS.noFace).frame(t));
  assert.equal(share(states.filter((s) => s.t < 5), 'uncertain', 3.7), 1);
});

test('te traag beeld geeft onzeker', () => {
  assert.ok(share(run(SCENARIOS.brushing.frame, { fps: 4 }), 'uncertain') > 0.9);
});

test('stoppen met poetsen zet de indicator binnen 2,5 s uit', () => {
  const states = run((t) => (t < 3 ? SCENARIOS.brushing : SCENARIOS.still).frame(t), { seconds: 7 });
  assert.equal(share(states, 'brushing', 5.5), 0);
});
