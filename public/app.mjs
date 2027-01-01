import { loadModels, createCamera } from './tracker.mjs';
import { createDetector } from './detector.mjs';
import { SCENARIOS, noisy } from './sim.mjs';

const $ = (id) => document.getElementById(id);
const video = $('video'), canvas = $('overlay'), ctx = canvas.getContext('2d');
const LABELS = { off: 'Camera uit', brushing: 'Poetsbeweging ✓', idle: 'Geen poetsbeweging', uncertain: 'Niet zeker', unseen: 'Niet zichtbaar' };

const camera = createCamera(video);
let delegate, detect = createDetector();
let loop = 0, session = 0, simStart = 0, frames = 0;

function show(state, reason) {
  $('status').dataset.state = state;
  $('status').textContent = LABELS[state];
  $('reason').textContent = reason;
}

function draw(frame) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const dot = (p, r, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill(); };
  if (frame.face) {
    dot(frame.face.eyeL, 5, '#4fc3ff'); dot(frame.face.eyeR, 5, '#4fc3ff'); dot(frame.face.mouth, 8, '#ff5fa2');
  }
  for (const h of frame.hands) for (const p of h) dot(p, 4, '#7dff9b');
}

function step(t, frame, source) {
  draw(frame);
  const { state, reason, debug } = detect({ t, ...frame });
  show(state, reason);
  if (frames++ % 5) return;
  $('debug').textContent = [
    `bron: ${source}`,
    `gezicht: ${frame.face ? 'ja' : 'nee'} · handen: ${frame.hands.length}`,
    `hand–mond: ${debug.distance === null ? '–' : debug.distance.toFixed(2)} oogafstanden`,
    `uitslag: ${debug.amplitude.toFixed(2)} · omkeringen in 1,5 s: ${debug.reversals}`,
    `beelden/s: ${debug.fps.toFixed(0)}`,
  ].join('\n');
}

function onCameraFrame(frame, t, { width, height }) {
  if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; $('stage').style.aspectRatio = `${width} / ${height}`; }
  step(t, frame, `camera ${width}×${height} (${delegate})`);
}

function tickSim() {
  loop = requestAnimationFrame(tickSim);
  const t = (performance.now() - simStart) / 1000;
  const scenario = SCENARIOS[$('sim').value];
  step(t, noisy(scenario.frame(t % 8), frames), `SIMULATIE: ${scenario.label} (verwacht: ${LABELS[scenario.expect]})`);
}

function stop() {
  session++;
  cancelAnimationFrame(loop);
  camera.stop();
  $('sim').value = '';
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  $('start').disabled = !delegate; $('stop').disabled = true;
  show('off', 'Een ouder blijft erbij en poetst na.');
}

function reset() { stop(); detect = createDetector(); frames = 0; }

// De enige plek die de camera opent.
$('start').addEventListener('click', async () => {
  reset();
  const mine = session;
  $('start').disabled = true; $('stop').disabled = false;
  try {
    await camera.start(onCameraFrame);
  } catch (error) {
    if (mine !== session) return;
    stop();
    show('off', `Camera starten mislukt: ${error.message}`);
  }
});
$('stop').addEventListener('click', stop);
$('sim').addEventListener('change', () => {
  const chosen = $('sim').value;
  reset();
  if (!chosen) return;
  $('sim').value = chosen;
  $('stop').disabled = false;
  canvas.width = 640; canvas.height = 480; $('stage').style.aspectRatio = '4 / 3';
  simStart = performance.now();
  tickSim();
});
addEventListener('pagehide', stop);
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });

for (const [key, s] of Object.entries(SCENARIOS)) $('sim').add(new Option(s.label, key));
loadModels().then((d) => {
  delegate = d;
  $('start').disabled = false;
  $('debug').textContent = `Modellen geladen (${delegate}). Camera staat uit.`;
}).catch((error) => { $('debug').textContent = `Modellen laden mislukt: ${error.message}`; });
