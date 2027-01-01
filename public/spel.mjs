import { loadModels, createCamera } from './tracker.mjs';
import { createDetector } from './detector.mjs';
import { createSongClock, SONG_SECONDS } from './song.mjs';
import { createMusic } from './music.mjs';
import { drawScene, drawCards, drawConfetti } from './scene.mjs';
import { nextPhase, stepAt, createInviter, SURFACES, PARTY_SECONDS } from './round.mjs';
import { speak, hush } from './voice.mjs';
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
let cameraOn = false, cameraTry = 0; // camera aan zonder mode = ouder kijkt of je goed in beeld bent
let phase = 'rust'; // zie round.mjs
let round = 0, detect, clock, music, soft, audio, wakeLock, song, seen, holding = false, doneAt = null, softStart = 0, cued = -1, invite;

function newSong() { clock = createSongClock(length); song = { playing: false, position: 0, done: false }; doneAt = null; cued = -1; invite = createInviter(); }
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

const who = () => (theme === 'dino' ? 'Dino' : 'De prinses');
function message(state) {
  if (song.playing) return `${who()} poetst mee. 🎵`;
  if (state === 'unseen') return 'Zet de telefoon op ooghoogte.';
  return song.position ? 'Klein heen en weer is genoeg. 🪥' : `${who()} wacht op de eerste poets.`;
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
    const step = stepAt(song.position, length);
    if (step.index > cued && !song.done) cue(step);
    // Wachten telt pas na het eerste camerabeeld: anders praat het spel door de cameravraag heen.
    if (invite(!song.playing && !song.done && (mode === 'demo' || seen !== null), t)) {
      speak(song.position ? `${who()} wacht op jou.` : 'Poets maar mee.');
      music?.cue({ index: 3, surface: 0 });
    }
    if (song.done) parentTurn();
  }
  follow(t);
  const party = phase === 'klaar' && doneAt !== null ? t - doneAt : null;
  soft?.tick(performance.now() / 1000 - softStart, true);
  const goodbye = phase === 'rust' && doneAt !== null;
  const step = stepAt(song.position, length);
  drawScene(g, {
    style: theme, position: song.position + (party ?? 0), phase, step, fraction: song.position / length,
    farewell: goodbye ? t - doneAt - PARTY_SECONDS : null,
    tilt: pose.tilt, headX: pose.headX, brush: goodbye || phase === 'ouder' || phase === 'klaar' ? null : pose,
    visible: mode !== 'camera' || state !== 'unseen',
  });
  if (phase === 'kind' || phase === 'gestopt') drawCards(g, step, SURFACES, song.position / length);
  if (party !== null) {
    drawConfetti(g, party);
    if (party > PARTY_SECONDS) rest();
  }
}

// Sein voor een nieuwe stap: tonen en één woord.
function cue(step) {
  cued = step.index;
  music?.cue(step);
  const words = step.surface === 0 ? `${step.jaw}. ${SURFACES[step.surface]}.` : `${SURFACES[step.surface]}.`;
  setTimeout(() => { if (mode) speak(words); }, 1000);
}

// Alleen de knoppen die bij deze fase horen.
function buttons() {
  const parent = phase === 'ouder';
  $('menu').hidden = !(phase === 'rust' || phase === 'gestopt' || phase === 'klaar');
  $('stop').hidden = phase !== 'kind';
  $('ready').hidden = !parent;
  $('parent').hidden = phase !== 'gestopt';
}

function openAudio() {
  audio?.close(); soft = null;
  if (navigator.audioSession) navigator.audioSession.type = 'playback';
  audio = new AudioContext(); audio.resume();
}

function parentTurn() {
  music?.tick(song.position, false); music = null;
  mode = null; round++; seen = null;
  stopCamera();
  phase = nextPhase(phase, phase === 'gestopt' ? 'parent' : 'done');
  softStart = performance.now() / 1000;
  soft = audio && createMusic(audio, theme, 0.3);
  speak('Nu papa of mama.');
  say('Jouw beurt: onder, dan boven. Binnen, buiten, bovenop.');
  buttons();
}

function party() {
  if (phase !== 'ouder') return;
  phase = nextPhase(phase, 'ready');
  soft = null;
  openAudio();
  createMusic(audio, theme).fanfare();
  doneAt = performance.now() / 1000;
  say('Uitspugen. Borstel in de beker. 🌟');
  $('start').textContent = 'Nog een keer';
  buttons();
}

function rest() {
  phase = nextPhase(phase, 'timeout');
  audio?.close(); audio = null;
  wakeLock?.release().catch(() => {}); wakeLock = null;
  say('Tot straks! 👋');
  buttons();
}

function preview(on) {
  $('video').classList.toggle('preview', on);
  $('stage').hidden = on;
  $('cam').textContent = on ? 'Camera uit' : 'Camera aan';
}

function stopCamera() { camera.stop(); cameraOn = false; cameraTry++; preview(false); }

// Alleen vanuit een klik: hier verschijnt de cameravraag.
async function openCamera() {
  cameraOn = true;
  const mine = ++cameraTry;
  try {
    await camera.start((frame, t, size) => {
      if (mode === 'camera') observe(detect({ t, ...frame }).state, frame, size);
      else if (!mode) say(frame.face ? 'Ik zie je! Tik op Start ✓' : 'Ik zie je niet 👀');
    });
  } catch (error) {
    if (mine !== cameraTry) return;
    if (phase === 'kind') end(); else stopCamera();
    say(`Camera lukt niet: ${error.message}`);
  }
}

// Ouder tikt "Stoppen", of het scherm gaat weg tijdens de beurt van het kind.
function end() {
  mode = null; holding = false; seen = null; round++;
  stopCamera(); hush();
  phase = nextPhase(phase, 'stop');
  $('start').textContent = song.position ? 'Verder poetsen' : 'Start';
  audio?.close(); audio = null; music = null; soft = null;
  wakeLock?.release().catch(() => {}); wakeLock = null;
  buttons();
}

async function play(chosen) {
  if (phase === 'klaar' || song.done) newSong();
  phase = nextPhase(phase, 'start'); doneAt = null;
  // Geluid moet direct in de klik beginnen, anders blijft iOS stil.
  openAudio();
  music = createMusic(audio, theme);
  const step = stepAt(song.position, length);
  cued = step.index;
  speak(`${step.jaw}. ${SURFACES[step.surface]}.`); // eerste zin in de klik zelf
  music.cue(step);
  detect = createDetector(); seen = null;
  const mine = ++round;
  mode = chosen;
  buttons();
  navigator.wakeLock?.request('screen').then((lock) => { if (mine === round) wakeLock = lock; else lock.release(); }).catch(() => {});
  if (chosen !== 'camera') return stopCamera();
  preview(false);
  if (!cameraOn) await openCamera();
}

$('start').addEventListener('click', () => play('camera'));
$('cam').addEventListener('click', () => {
  if (cameraOn) { stopCamera(); say('Camera uit'); return; }
  preview(true);
  say('Sta de camera toe');
  openCamera();
});
$('demo').addEventListener('click', () => { play('demo'); $('stage').scrollIntoView(); });
$('stop').addEventListener('click', () => { end(); say('Even pauze'); });
$('parent').addEventListener('click', () => { openAudio(); parentTurn(); });
$('ready').addEventListener('click', party);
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
// Scherm weg: camera en geluid uit. De beurt van de ouder blijft staan tot iemand tikt.
function leave() {
  hush();
  if (phase === 'kind') { end(); say('Even pauze'); return; }
  stopCamera();
  audio?.suspend();
}
addEventListener('pagehide', leave);
document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); });

requestAnimationFrame(render);
loadModels().then(() => {
  $('cam').disabled = false;
  $('start').disabled = false;
  $('start').textContent = 'Start';
}).catch((error) => { say(`Laden mislukt: ${error.message}`); });
