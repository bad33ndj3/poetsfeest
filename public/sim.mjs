// Verzonnen landmarktrajecten (pixels, 640×480). Gedeeld door de tests en de simulatiemodus.
// Dit is geen camerabewijs: de ruis en bewegingen zijn onze eigen aannames.

const wave = (t, hz, amp) => amp * Math.sin(2 * Math.PI * hz * t);

function face(x, y) {
  return { eyeL: { x: x - 40, y }, eyeR: { x: x + 40, y }, mouth: { x, y: y + 75 } };
}
// 21 punten als een ruwe vuist rond de handpalm.
function hand(x, y) {
  return Array.from({ length: 21 }, (_, i) => ({ x: x + ((i % 5) - 2) * 12, y: y + (Math.floor(i / 5) - 2) * 12 }));
}
const at = (dx = 0, dy = 0, hx = 0, hy = 0) => ({ face: face(320 + dx, 180 + dy), hands: [hand(390 + hx, 290 + hy)] });

export const SCENARIOS = {
  brushing: { label: 'Poetsen, hoofd stil', expect: 'brushing', frame: (t) => at(0, 0, wave(t, 2.5, 18)) },
  brushingHead: { label: 'Poetsen terwijl hoofd beweegt', expect: 'brushing', frame: (t) => { const x = wave(t, 0.4, 50); return at(x, 0, x + wave(t, 2.5, 18)); } },
  upDown: { label: 'Poetsen op en neer', expect: 'brushing', frame: (t) => at(0, 0, 0, wave(t, 2, 16)) },
  still: { label: 'Hand stil bij mond', expect: 'idle', frame: () => at() },
  headWithHand: { label: 'Hoofd en hand samen heen en weer', expect: 'idle', frame: (t) => { const x = wave(t, 1.5, 40); return at(x, 0, x); } },
  headShake: { label: 'Nee schudden, hand stil', expect: 'idle', frame: (t) => at(wave(t, 2, 20)) },
  farWave: { label: 'Zwaaien ver van de mond', expect: 'idle', frame: (t) => at(0, 0, 190 + wave(t, 2.5, 30), -60) },
  slowMove: { label: 'Langzaam vegen of eten', expect: 'idle', frame: (t) => at(0, 0, wave(t, 0.35, 30)) },
  noHand: { label: 'Geen hand', expect: 'unseen', frame: () => ({ ...at(), hands: [] }) },
  noFace: { label: 'Geen gezicht', expect: 'unseen', frame: (t) => ({ ...at(0, 0, wave(t, 2.5, 18)), face: null }) },
  occluded: { label: 'Poetsen, daarna hand uit zicht', expect: 'uncertain', frame: (t) => (t < 3 ? at(0, 0, wave(t, 2.5, 18)) : { ...at(), hands: [] }) },
};

// Kleine meetruis, voorspelbaar zodat tests herhaalbaar zijn.
export function noisy(frame, seed, px = 1.5) {
  let s = seed * 9301 + 49297;
  const n = () => (((s = (s * 9301 + 49297) % 233280) / 233280) - 0.5) * 2 * px;
  const j = (p) => ({ x: p.x + n(), y: p.y + n() });
  return {
    face: frame.face && { eyeL: j(frame.face.eyeL), eyeR: j(frame.face.eyeR), mouth: j(frame.face.mouth) },
    hands: frame.hands.map((h) => h.map(j)),
  };
}
