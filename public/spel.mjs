import { loadModels, createCamera } from './tracker.mjs';
import { createDetector } from './detector.mjs';
import { createSongClock, SONG_SECONDS } from './song.mjs';
import { createMusic } from './music.mjs';
import { drawScene, drawProgress, drawConfetti } from './scene.mjs';
import { SCENARIOS, noisy } from './sim.mjs';

// ?sec=20 voor een kort proefrondje, ?sim=brushing om zonder camera een testtraject te spelen.
const params = new URLSearchParams(location.search);
const length = Number(params.get('sec')) || SONG_SECONDS;
const scenario = SCENARIOS[params.get('sim')];

const $ = (id) => document.getElementById(id);
const g = $('stage').getContext('2d');
const camera = createCamera($('video'));

let theme = params.get('theme') === 'prinses' ? 'prinses' : 'dino';
let mode = null; // 'camera' | 'demo' | null (menu of klaar)
let round = 0, detect, clock, music, audio, wakeLock, song, seen, holding = false, doneAt = null;

function newSong() { clock = createSongClock(length); song = { playing: false, position: 0, done: false }; doneAt = null; }
newSong();

// state = uitslag van de detector; frame alleen om de avatar te laten meebewegen.
function observe(state, frame, size) { seen = { state, frame, size, at: performance.now() / 1000 }; }

const pose = { tilt: 0, headX: 0, x: 0, y: 0 };
function follow(t) {
  // Ook de nagebootste borstel staat meteen stil bij een pauze.
  if (mode === 'demo') {
    pose.x = Math.sin(song.position * 14) * 22;
    pose.y = pose.tilt = pose.headX = 0;
    return;
  }
  const face = seen?.frame?.face, hand = seen?.frame?.hands[0];
  let tilt = 0, headX = 0, x = 0, y = 0;
  if (face) {
    const eyes = Math.hypot(face.eyeR.x - face.eyeL.x, face.eyeR.y - face.eyeL.y) || 1;
    // Gespiegeld: het kind ziet zichzelf als in een spiegel.
    tilt = -Math.atan((face.eyeR.y - face.eyeL.y) / (face.eyeR.x - face.eyeL.x || 1));
    headX = Math.max(-50, Math.min(50, (0.5 - face.mouth.x / seen.size.width) * 140));
    if (hand) {
      x = Math.max(-45, Math.min(45, ((face.mouth.x - hand[9].x) / eyes + 0.8) * 40));
      y = Math.max(-25, Math.min(25, ((hand[9].y - face.mouth.y) / eyes - 0.5) * 30));
    }
  } else if (song.playing) x = Math.sin(t * 14) * 22;
  pose.tilt += (Math.max(-0.4, Math.min(0.4, tilt)) - pose.tilt) * 0.3;
  pose.headX += (headX - pose.headX) * 0.2;
  pose.x += (x - pose.x) * 0.5;
  pose.y += (y - pose.y) * 0.5;
}

function message(state) {
  if (song.playing) return 'Goed zo! 🎵';
  if (state === 'unseen') return 'Ik zie je niet 👀';
  return song.position ? 'Poets maar verder! 🪥' : 'Poetsen maar! 🪥';
}
const say = (text) => { if ($('message').textContent !== text) $('message').textContent = text; };

function render(ms) {
  requestAnimationFrame(render);
  const t = ms / 1000;
  let state = 'idle';
  if (mode === 'demo') {
    if (scenario) observe(detect({ t, ...noisy(scenario.frame(t % 8), Math.round(t * 60)) }).state, null);
    else observe(holding ? 'brushing' : 'idle', null);
  }
  if (mode) {
    // Een camera die hapert mag niet eindeloos "poetsen" blijven melden.
    state = seen && performance.now() / 1000 - seen.at < 1 ? seen.state : 'unseen';
    song = clock(state, t);
    music?.tick(song.position, song.playing);
    say(message(state));
    if (song.done) finish(t);
  }
  follow(t);
  drawScene(g, { style: theme, position: song.position + (doneAt === null ? 0 : t - doneAt), playing: song.playing, tilt: pose.tilt, headX: pose.headX, brush: pose, visible: mode !== 'camera' || state !== 'unseen' });
  drawProgress(g, song.position / length);
  if (doneAt !== null) drawConfetti(g, t - doneAt);
}

function showMenu(startText) {
  mode = null; holding = false; seen = null; round++;
  camera.stop();
  wakeLock?.release().catch(() => {}); wakeLock = null;
  $('menu').hidden = false; $('stop').hidden = true;
  $('start').textContent = startText;
}

function end() {
  showMenu(song.done ? 'Nog een keer!' : song.position ? 'Verder poetsen' : 'Start');
  audio?.close(); audio = null; music = null;
}

function finish(t) {
  doneAt = t;
  song = { ...song, playing: false };
  music?.fanfare();
  showMenu('Nog een keer!'); // geluid blijft open voor de fanfare
  say('Knap! Nu poetst papa of mama na 🌟');
}

async function play(chosen) {
  if (song.done) newSong();
  // Geluid moet direct in de klik beginnen, anders blijft iOS stil.
  audio?.close();
  if (navigator.audioSession) navigator.audioSession.type = 'playback';
  audio = new AudioContext(); audio.resume();
  music = createMusic(audio, theme);
  detect = createDetector(); seen = null;
  const mine = ++round;
  mode = chosen;
  $('menu').hidden = true; $('stop').hidden = false;
  navigator.wakeLock?.request('screen').then((lock) => { if (mine === round) wakeLock = lock; else lock.release(); }).catch(() => {});
  if (chosen !== 'camera') return;
  try {
    await camera.start((frame, t, size) => observe(detect({ t, ...frame }).state, frame, size));
  } catch (error) {
    if (mine !== round) return;
    end();
    say(`Camera lukt niet: ${error.message}`);
  }
}

$('start').addEventListener('click', () => play('camera'));
$('demo').addEventListener('click', () => { play('demo'); $('stage').scrollIntoView(); });
$('stop').addEventListener('click', () => { end(); say('Even pauze'); });
// iOS kan het geluid pauzeren zodra de camera start: een tik op het toneel zet het weer aan.
$('stage').addEventListener('pointerdown', () => audio?.resume());
for (const button of document.querySelectorAll('.theme')) {
  const mark = () => document.querySelectorAll('.theme').forEach((b) => b.setAttribute('aria-pressed', b.dataset.theme === theme));
  button.addEventListener('click', () => { theme = button.dataset.theme; mark(); });
  mark();
}
// Zonder camera: scherm vasthouden = poetsen.
$('stage').addEventListener('pointerdown', () => { holding = true; });
for (const type of ['pointerup', 'pointercancel', 'pointerleave']) $('stage').addEventListener(type, () => { holding = false; });
addEventListener('pagehide', () => end());
document.addEventListener('visibilitychange', () => { if (document.hidden && mode) { end(); say('Even pauze'); } });

requestAnimationFrame(render);
loadModels().then(() => {
  $('start').disabled = false;
  $('start').textContent = 'Start';
}).catch((error) => { say(`Laden mislukt: ${error.message}`); });
