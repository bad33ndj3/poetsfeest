// Eigen liedje, ter plekke gemaakt met Web Audio. Geen geluidsbestanden.
export const BEAT = 0.5; // s, 120 bpm
const STEP = BEAT / 2;

// Per maat: 8 halve tellen melodie (MIDI-noot, 0 = rust) en de bastoon.
const C = 48, F = 41, G = 43, A = 45;
const BARS = [
  [[72, 0, 76, 0, 79, 79, 76, 0], C], [[74, 0, 79, 0, 74, 72, 71, 0], G],
  [[72, 0, 76, 0, 81, 0, 76, 0], A], [[77, 76, 74, 72, 74, 0, 0, 0], F],
  [[72, 0, 76, 0, 79, 79, 76, 0], C], [[74, 74, 79, 0, 83, 0, 79, 0], G],
  [[81, 0, 79, 77, 76, 0, 74, 0], F], [[72, 0, 79, 0, 72, 0, 0, 0], C],
  [[77, 77, 81, 0, 77, 0, 72, 0], F], [[76, 76, 79, 0, 76, 0, 72, 0], C],
  [[77, 77, 81, 0, 84, 0, 81, 0], F], [[79, 0, 74, 0, 79, 0, 0, 0], G],
  [[76, 0, 81, 0, 76, 0, 72, 0], A], [[77, 0, 81, 0, 77, 0, 74, 0], F],
  [[74, 0, 79, 0, 83, 81, 79, 0], G], [[84, 0, 79, 76, 72, 0, 0, 0], C],
];
const STYLES = {
  dino: { lead: 'square', level: 0.1, octave: -12, bass: 'triangle' },
  prinses: { lead: 'triangle', level: 0.25, octave: 0, bass: 'sine' },
};
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

function tone(ctx, out, type, midi, at, length, level) {
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = type; osc.frequency.value = hz(midi);
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(level, at + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, at + length);
  osc.connect(gain).connect(out);
  osc.start(at); osc.stop(at + length);
}

function playStep(ctx, out, style, index, at) {
  const s = STYLES[style];
  const [notes, root] = BARS[Math.floor(index / 8) % BARS.length];
  const i = index % 8;
  if (notes[i]) tone(ctx, out, s.lead, notes[i] + s.octave, at, STEP * 1.8, s.level);
  if (i % 2 === 0) tone(ctx, out, s.bass, i % 4 ? root + 7 : root, at, BEAT * 0.8, 0.28);
  if (i % 2 === 1) tone(ctx, out, 'square', 108, at, 0.04, 0.02); // tikje
}

export function createMusic(ctx, style, volume = 1.5) {
  const out = ctx.createGain();
  out.gain.value = 0;
  out.connect(ctx.destination);
  let next = 0, on = false;

  return {
    // Elke beeldverversing aanroepen. Plant noten vlak vooruit vanaf de liedjepositie.
    tick(position, playing) {
      if (playing !== on) {
        on = playing;
        out.gain.setTargetAtTime(on ? volume : 0, ctx.currentTime, 0.03);
        next = Math.ceil(position / STEP - 1e-6); // hervatten waar we waren
      }
      while (on && next * STEP < position + 0.15) {
        playStep(ctx, out, style, next, ctx.currentTime + Math.max(0, next * STEP - position));
        next++;
      }
    },
    // Tonen voor een nieuwe stap: 1, 2 of 3 belletjes, laag = onder, hoog = boven.
    cue({ index, surface }) {
      const bell = ctx.createGain();
      bell.connect(ctx.destination);
      for (let i = 0; i <= surface; i++) tone(ctx, bell, 'sine', index < 3 ? 72 : 84, ctx.currentTime + 0.05 + i * 0.3, 0.28, 0.35);
      if (on) { // liedje even zachter
        out.gain.setTargetAtTime(volume * 0.4, ctx.currentTime, 0.05);
        out.gain.setTargetAtTime(volume, ctx.currentTime + 1.5, 0.2);
      }
    },
    fanfare() {
      out.gain.setTargetAtTime(1.5, ctx.currentTime, 0.01);
      [72, 76, 79, 84, 79, 84].forEach((m, i) => tone(ctx, out, 'triangle', m, ctx.currentTime + 0.1 + i * 0.16, i === 5 ? 1 : 0.22, 0.3));
    },
  };
}
