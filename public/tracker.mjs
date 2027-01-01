// Enige eigenaar van camera en modellen. Levert per camerabeeld een frame voor detector.mjs.
import { FilesetResolver, FaceLandmarker, HandLandmarker } from './vendor/vision_bundle.mjs';

let face, hand;

export async function loadModels() {
  const files = await FilesetResolver.forVisionTasks(new URL('./vendor/wasm', import.meta.url).href.replace(/\/$/, ''));
  const make = async (delegate) => {
    const opts = (model) => ({ baseOptions: { modelAssetPath: `models/${model}.task`, delegate }, runningMode: 'VIDEO' });
    face = await FaceLandmarker.createFromOptions(files, { ...opts('face_landmarker'), numFaces: 1 });
    hand = await HandLandmarker.createFromOptions(files, { ...opts('hand_landmarker'), numHands: 2 });
    // Eén leeg beeld door beide modellen: bewijst dat ze hier echt draaien.
    const blank = Object.assign(document.createElement('canvas'), { width: 640, height: 480 });
    blank.getContext('2d').fillRect(0, 0, 640, 480);
    face.detectForVideo(blank, performance.now());
    hand.detectForVideo(blank, performance.now());
    return delegate;
  };
  try { return await make('GPU'); } catch { return make('CPU'); }
}

export function createCamera(video) {
  let stream = null, loop = 0, session = 0, lastVideoTime = -1;

  function stop() {
    session++; // een nog lopende start mag hierna geen camera meer aanzetten
    cancelAnimationFrame(loop);
    stream?.getTracks().forEach((track) => track.stop());
    stream = null; video.srcObject = null;
  }

  // Alleen aanroepen vanuit een klik. onFrame(frame, t in s, {width, height})
  async function start(onFrame) {
    stop();
    const mine = session;
    lastVideoTime = -1;
    if (!navigator.mediaDevices) throw new Error('geen veilige verbinding: gebruik https of localhost');
    const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } } });
    if (mine !== session) { s.getTracks().forEach((track) => track.stop()); return; }
    stream = s; video.srcObject = s;
    await video.play();
    if (mine !== session) return;

    const tick = () => {
      loop = requestAnimationFrame(tick);
      if (video.readyState < 2 || video.currentTime === lastVideoTime) return;
      lastVideoTime = video.currentTime;
      const { videoWidth: width, videoHeight: height } = video;
      const now = performance.now();
      const px = (p) => ({ x: p.x * width, y: p.y * height });
      const f = face.detectForVideo(video, now).faceLandmarks[0];
      const hands = hand.detectForVideo(video, now).landmarks.map((l) => l.map(px));
      // 33 en 263 = buitenste ooghoeken, 13 = bovenlip
      onFrame({ face: f ? { eyeL: px(f[33]), eyeR: px(f[263]), mouth: px(f[13]) } : null, hands }, now / 1000, { width, height });
    };
    tick();
  }

  return { start, stop };
}
