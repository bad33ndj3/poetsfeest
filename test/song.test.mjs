import test from 'node:test';
import assert from 'node:assert/strict';
import { createSongClock } from '../public/song.mjs';
import { createDetector } from '../public/detector.mjs';
import { SCENARIOS, noisy } from '../public/sim.mjs';

function play(frameAt, { seconds, length = 120, fps = 30 }) {
  const detect = createDetector(), clock = createSongClock(length), out = [];
  for (let i = 0; i < seconds * fps; i++) {
    const t = i / fps;
    out.push({ t, ...clock(detect({ t, ...noisy(frameAt(t), i) }).state, t) });
  }
  return out;
}
const phases = (...list) => (t) => SCENARIOS[list.findLast(([from]) => t >= from)[1]].frame(t);

test('poetsen laat het liedje lopen', () => {
  assert.ok(play(SCENARIOS.brushing.frame, { seconds: 10 }).at(-1).position > 8.5);
});

for (const name of ['still', 'headShake', 'farWave', 'noHand', 'noFace']) {
  test(`${name} laat het liedje niet starten`, () => {
    assert.equal(play(SCENARIOS[name].frame, { seconds: 8 }).at(-1).position, 0);
  });
}

test('stoppen pauzeert, opnieuw poetsen gaat verder waar het was', () => {
  const out = play(phases([0, 'brushing'], [5, 'still'], [12, 'brushing']), { seconds: 18 });
  const at = (t) => out.find((s) => s.t >= t);
  assert.equal(at(8).playing, false);
  assert.equal(at(8).position, at(12).position);
  assert.ok(at(17).position > at(12).position + 3);
});

test('hand uit zicht: even doorspelen, dan pauze', () => {
  const out = play(phases([0, 'brushing'], [5, 'noHand']), { seconds: 12 });
  const stopped = out.find((s) => s.t > 5 && !s.playing).t;
  assert.ok(stopped > 6 && stopped < 8, `gestopt op ${stopped}`);
});

test('gemiste beelden laten het liedje niet haperen', () => {
  const out = play((t) => (Math.round(t * 30) % 7 === 0 ? { ...SCENARIOS.brushing.frame(t), hands: [] } : SCENARIOS.brushing.frame(t)), { seconds: 10 });
  assert.ok(out.filter((s) => s.t > 2).every((s) => s.playing));
});

test('na de volle lengte is het klaar en stopt het', () => {
  const end = play(SCENARIOS.brushing.frame, { seconds: 10, length: 5 }).at(-1);
  assert.deepEqual([end.done, end.playing, end.position], [true, false, 5]);
});
