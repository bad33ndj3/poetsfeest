// Beslist uit landmarks + tijd of er een poetsbeweging is. Geen DOM, geen camera.
// Het zegt niets over tanden of schoon zijn: alleen "hand beweegt heen en weer bij de mond".

export const LIMITS = {
  window: 1.5,        // s waarover we de beweging bekijken
  minSpan: 0.9,       // s data nodig voor een oordeel
  maxGap: 0.5,        // s: langer gat wist de geschiedenis
  near: 2.2,          // dichtstbijzijnde handpunt tot mond, in oogafstanden
  swing: 0.12,        // kleinste heen-of-terug die telt, in oogafstanden
  reversals: 3,       // omkeringen binnen het venster
  jump: 1.2,          // sprong in oogafstanden: andere hand of meetfout
  hold: 0.6,          // s dat "poetsen" blijft staan na de laatste treffer
  smooth: 0.4,        // s demping van oogafstand en hoofdkanteling (meetruis)
  remember: 4,        // s dat we onthouden dat een hand bij de mond was
  maxFrameGap: 0.16,  // s mediaan: trager is te traag om te tellen
};

const PALM = [0, 5, 9, 13, 17];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const mean = (ps) => ({
  x: ps.reduce((s, p) => s + p.x, 0) / ps.length,
  y: ps.reduce((s, p) => s + p.y, 0) / ps.length,
});

// Telt omkeringen langs de hoofdas, met hysterese zodat ruis niet meetelt.
export function oscillation(points, swing = LIMITS.swing) {
  const c = mean(points);
  let xx = 0, xy = 0, yy = 0;
  for (const p of points) {
    xx += (p.x - c.x) ** 2; xy += (p.x - c.x) * (p.y - c.y); yy += (p.y - c.y) ** 2;
  }
  const angle = 0.5 * Math.atan2(2 * xy, xx - yy);
  const s = points.map((p) => (p.x - c.x) * Math.cos(angle) + (p.y - c.y) * Math.sin(angle));
  let dir = 0, extreme = s[0], reversals = 0;
  for (const v of s) {
    if (dir === 0) {
      if (Math.abs(v - extreme) >= swing) { dir = Math.sign(v - extreme); extreme = v; }
    } else if ((v - extreme) * dir > 0) extreme = v;
    else if ((extreme - v) * dir >= swing) { dir = -dir; extreme = v; reversals++; }
  }
  return { reversals, amplitude: Math.max(...s) - Math.min(...s) };
}

export function createDetector(limits = LIMITS) {
  let samples = [], times = [], lastNear = -Infinity, lastHit = -Infinity, axis = null;

  // frame: { t (s), face: {eyeL, eyeR, mouth} | null, hands: [[21 × {x,y}]] } in pixels
  return function update({ t, face, hands }) {
    times = [...times, t].slice(-15);
    const gaps = times.slice(1).map((v, i) => v - times[i]).sort((a, b) => a - b);
    const frameGap = gaps.length ? gaps[gaps.length >> 1] : 0;
    samples = samples.filter((s) => t - s.t <= limits.window);
    if (samples.length && t - samples.at(-1).t > limits.maxGap) samples = [];

    const debug = { fps: frameGap ? 1 / frameGap : 0, distance: null, amplitude: 0, reversals: 0 };
    const out = (state, reason) => ({ state, reason, debug });

    // Even kwijt is normaal (hand voor de mond): niet meteen omslaan.
    const lost = (reason) => {
      if (t - lastHit <= limits.hold) return out('brushing', 'heen-en-weer bij de mond');
      if (t - lastNear < limits.remember) return out('uncertain', `${reason}, hand was net bij de mond`);
      return out('unseen', reason);
    };

    if (!face) return lost('geen gezicht in beeld');
    const dx = face.eyeR.x - face.eyeL.x, dy = face.eyeR.y - face.eyeL.y;
    if (!dx && !dy) return lost('geen gezicht in beeld');
    // Gedempte oogas: ruis op de ogen zou anders als handbeweging tellen.
    const a = axis && t - axis.t <= limits.maxGap ? Math.min(1, (t - axis.t) / limits.smooth) : 1;
    axis = { t, x: axis ? axis.x + a * (dx - axis.x) : dx, y: axis ? axis.y + a * (dy - axis.y) : dy };
    const scale = Math.hypot(axis.x, axis.y);
    if (!hands.length) return lost('geen hand in beeld');

    // Lokale assen van het gezicht: schuiven, kantelen en afstand vallen zo weg.
    const eyes = mean([face.eyeL, face.eyeR]);
    const ux = axis.x / scale, uy = axis.y / scale;
    const local = (p) => ({
      x: ((p.x - eyes.x) * ux + (p.y - eyes.y) * uy) / scale,
      y: (-(p.x - eyes.x) * uy + (p.y - eyes.y) * ux) / scale,
    });
    const near = hands
      .map((h) => ({ palm: mean(PALM.map((i) => h[i])), d: Math.min(...h.map((p) => dist(p, face.mouth))) / scale }))
      .sort((a, b) => a.d - b.d)[0];
    debug.distance = near.d;

    if (near.d > limits.near) {
      samples = []; lastHit = -Infinity; lastNear = -Infinity;
      return out('idle', 'hand niet bij de mond');
    }
    lastNear = t;

    const abs = near.palm; // pixels; pas over het hele venster geschaald, anders telt schaalruis mee
    if (samples.length && dist(abs, samples.at(-1).abs) / scale > limits.jump) samples = [];
    samples.push({ t, abs, rel: local(near.palm) });

    if (frameGap > limits.maxFrameGap) return out('uncertain', 'beeld te traag om te tellen');
    if (t - samples[0].t < limits.minSpan) return out('uncertain', 'even kijken…');

    // Beide moeten heen en weer: t.o.v. het gezicht (anders beweegt alles samen)
    // én de hand zelf (anders is het alleen hoofdschudden).
    const rel = oscillation(samples.map((s) => s.rel), limits.swing);
    const own = oscillation(samples.map((s) => s.abs), limits.swing * scale);
    debug.amplitude = rel.amplitude;
    debug.reversals = Math.min(rel.reversals, own.reversals);
    if (debug.reversals >= limits.reversals) lastHit = t;

    if (t - lastHit <= limits.hold) return out('brushing', 'heen-en-weer bij de mond');
    return out('idle', 'hand bij de mond, geen poetsbeweging');
  };
}
