// Alle dansbewegingen volgen de positie van het liedje.
import { BEAT } from './music.mjs';

export const W = 400, H = 500;
const heads = new Image();
heads.src = './speelgoed.png';
const bodies = new Image();
bodies.src = './lijfjes.png';
// Uitsnede, breedte op het toneel en hoogte van de tanden vanaf het midden.
const toys = {
  dino: { left: 0, width: 864, size: 224, teeth: 54, lower: 80, toothWidth: 11, skin: ['#cfebbb','#8cc487','#34785a'], sky: ['#89dce9','#fffbd6','#65c5ae'] },
  prinses: { left: 981, width: 1002, size: 254, teeth: 60, lower: 79, toothWidth: 8, skin: ['#fff0d6','#ffbe94','#b45a42'], sky: ['#c7affb','#ffe4df','#ce95db'] },
};

const gold = ['#fff9c1','#ffcd46','#d97516'];
const blue = ['#ccffff','#43cafa','#1263b5'];

function ball(g, colors, x, y, w, h = w, angle = 0) {
  g.save();
  g.translate(x, y); g.rotate(angle); g.scale(w, h);
  const light = g.createRadialGradient(-.38, -.52, 0, -.18, -.25, 1.26);
  light.addColorStop(0, colors[0]); light.addColorStop(.52, colors[1]); light.addColorStop(1, colors[2]);
  g.fillStyle = light; g.beginPath(); g.arc(0, 0, 1, 0, 2 * Math.PI); g.fill();
  g.restore();
}

function limb(g, colors, x, y, endX, endY, radius) {
  const dx = endX - x, dy = endY - y;
  ball(g, colors, x + dx / 2, y + dy / 2, Math.hypot(dx, dy) / 2 + radius * .7, radius, Math.atan2(dy, dx));
}

function backdrop(g, sky) {
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, sky[0]); bg.addColorStop(.77, sky[1]); bg.addColorStop(1, sky[2]);
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.fillStyle = '#ffffff88';
  for (let i = 0; i < 17; i++) {
    g.beginPath(); g.arc(i * 83 % W, i * 137 % 400, 2 + i % 5, 0, 7); g.fill();
  }
  ball(g, ['#ffffff','#fff9ec','#f5d6be'], 200, 453, 184, 37);
}

const ink = '#332844';
function box(g, fill, x, y, w, h, r, stroke, weight = 2) {
  g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill();
  if (stroke) { g.lineWidth = weight; g.strokeStyle = stroke; g.stroke(); }
}

// Dezelfde borstel op de kaart en in de mond. Spiegel verticaal voor boven.
function brushHead(g, surface, direction) {
  g.save();
  g.scale(1, direction);
  if (surface === 1) {
    box(g, '#1083ac', -14, -6, 28, 12, 6, '#084d79');
    box(g, '#72e4f3', -11, -4, 22, 4, 2);
  } else {
    for (let x = -11; x <= 9; x += 5) box(g, '#e5ffff', x, -3, 5, 10, 2, '#46adbf', 1);
    box(g, '#23c6e5', -14, -8, 28, 7, 4, '#084d79');
  }
  g.restore();
}

function teeth(g, y, direction, width) {
  for (let i = -1.5; i <= 1.5; i++) {
    const x = i * width;
    box(g, '#fffcf2', x - width / 2, y - 5 - direction * Math.abs(i), width, 10, 4, '#d6b69e', .8);
  }
}

function drawHead(g, toy) {
  const height = toy.size * heads.naturalHeight / toy.width;
  g.drawImage(heads, toy.left, 0, toy.width, heads.naturalHeight, -toy.size / 2, -height / 2, toy.size, height);
}

function brushing(g, toy, step, brush, angle) {
  const dir = step.jaw === 'Onder' ? 1 : -1;
  const surface = step.surface;
  const x = brush.x * .37 + (surface === 2 ? -13 : 0);
  const y = (dir > 0 ? toy.lower : toy.teeth) - dir * [9, 0, 12][surface] + brush.y * .06;
  const grip = [ .51, .28, .08 ][surface] - angle;
  const handX = x + 83 * Math.cos(grip), handY = y + 83 * Math.sin(grip);
  const armX = handX * Math.cos(angle) - handY * Math.sin(angle);
  const armY = handX * Math.sin(angle) + handY * Math.cos(angle);
  limb(g, toy.skin, 52, 124, armX, armY, 13);
  g.rotate(angle);
  const lower = () => teeth(g, toy.lower, 1, toy.toothWidth);
  if (surface !== 0 || dir < 0) lower();
  g.save(); g.translate(x, y); g.rotate(grip);
  limb(g, blue, 5, 0, 110, 0, 6);
  limb(g, blue, 57, 0, 110, 0, 9);
  brushHead(g, surface, dir);
  ball(g, toy.skin, 83, 0, 17, 16);
  ball(g, toy.skin, 72, -6, 8, 10, .45);
  g.restore();
  if (surface === 0) {
    if (dir > 0) lower();
    else {
      // De bovenste tanden zitten al in het hoofd. Teken ze voor de borstel.
      g.beginPath(); g.rect(-32, toy.teeth - 12, 64, 17); g.clip();
      drawHead(g, toy);
    }
  }
}

function surprise(g, fraction) {
  const seconds = fraction * 120;
  if (seconds >= 40 && seconds < 56) {
    const p = (seconds - 40) / 16;
    g.save(); g.globalAlpha = Math.min(1, p * 8, (1 - p) * 6);
    for (const [x, y, r] of [[48, 350, 25], [76, 400, 13], [345, 324, 21], [362, 362, 10]]) {
      const cx = x + Math.sin(p * 5 + r) * 9, cy = y - p * 207;
      ball(g, ['#ffffffbf','#b9efff44','#ebaaff99'], cx, cy, r);
      g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke();
      ball(g, ['white','white','#fff9'], cx - r * .42, cy - r * .51, r * .22, r * .12, -.6);
    }
    g.restore();
  }
  if (seconds >= 80 && seconds < 98) {
    const p = (seconds - 80) / 18;
    const flight = Math.max(0, 1 - p * 4, 4 * p - 3);
    g.save(); g.translate(67 - flight * 106, 432 - flight * 205);
    for (const x of [-9, 8]) ball(g, gold, x, 25, 8, 4);
    ball(g, gold, -24, 2, 15, 6, .6);
    ball(g, gold, 0, 0, 28, 27);
    ball(g, ['#fff9cf','#ffab36','#d56324'], -14, 6, 16, 10, flight ? Math.sin(p * 44) : .45);
    ball(g, ['#ffcc63','#fa8129','#b53e0f'], 28, -3, 9, 5);
    ball(g, ['#fff','#302133','#1d1020'], 12, -10, 4.5);
    g.restore();
  }
}

export function drawScene(g, { style, position, phase, step, fraction, farewell, tilt, headX, brush, visible }) {
  const toy = toys[style], dino = style === 'dino';
  const big = phase === 'klaar', parent = phase === 'ouder';
  const beat = position / BEAT * Math.PI;
  const sway = Math.sin(beat / 2) * (big ? 1 : brush ? .25 : 0);
  const hop = big ? Math.abs(Math.sin(beat)) : 0;
  const angle = tilt + sway * .09 + (visible ? 0 : .18);
  backdrop(g, toy.sky);
  if (!heads.naturalWidth || !bodies.naturalWidth) return;

  g.save();
  g.translate(200 + headX, 454);
  ball(g, ['#61405777','#61405744','#61405700'], 0, 0, 110 - hop * 22, 17);
  g.translate(sway * (big ? 28 : 0), -hop * 42);
  g.rotate(sway * .09);
  g.translate(0, -227);
  if (dino) g.drawImage(bodies, 0, 88, 410, 332, -115, 70, 196, 159);
  const wave = farewell === null ? 0 : Math.sin(Math.min(2, farewell) * Math.PI * 2);
  for (const side of [-1, 1]) {
    if (brush && side === 1) continue;
    const waving = farewell !== null && side === -1;
    const x = side * (waving ? 112 + wave * 13 : parent ? 92 : 108);
    const y = waving ? 50 + wave * 6 : parent ? 159 : 118 + side * sway * 65;
    limb(g, toy.skin, side * 51, 117, x, y, 14);
    ball(g, toy.skin, x, y, 17, 18);
    ball(g, toy.skin, x - side * 12, y - 7, 7, 9, side * .45);
  }
  if (!dino) g.drawImage(bodies, 450, 30, 410, 395, -86, 69, 172, 161);
  g.save(); g.rotate(angle);
  g.shadowColor = '#521a2955'; g.shadowBlur = 9; g.shadowOffsetY = 7;
  drawHead(g, toy);
  g.restore();
  if (!visible) {
    g.fillStyle = ink; g.font = 'bold 48px system-ui'; g.fillText('?', headX > 0 ? -158 : 125, -36);
  }
  if (brush) brushing(g, toy, step, brush, angle);
  else if (parent) teeth(g, toy.lower, 1, toy.toothWidth);
  g.restore();
  if (phase === 'kind' || phase === 'gestopt') surprise(g, fraction);
  if (farewell !== null) {
    g.fillStyle = 'rgba(32,23,67,' + Math.min(.54, farewell * .18) + ')';
    g.fillRect(0, 0, W, H);
  }
}

export function drawCards(g, { jaw, surface }, labels, fraction) {
  g.save(); g.textAlign = 'center';
  const dir = jaw === 'Onder' ? 1 : -1;
  for (let i = 0; i < 3; i++) {
    const x = 76 + i * 124, now = i === surface;
    box(g, now ? '#ffda65' : i < surface ? '#ceefd9' : '#fffaf3', x - 57, 9, 114, 81, 16, now ? ink : '#ffffff99', now ? 3 : 1);
    g.save(); g.translate(x, 35);
    box(g, '#e57973', -33, -21, 66, 42, 19);
    box(g, '#783446', -29, -17, 58, 34, 15);
    teeth(g, -dir * 11, -dir, 11);
    const row = () => teeth(g, dir * 12, dir, 11);
    if (i !== 0) row();
    g.save(); g.translate(i === 2 ? -15 : 0, dir * [5, 12, 0][i]);
    g.rotate(dir * [ -.35, .08, 0 ][i]);
    box(g, '#23c6e5', 0, -3, 44, 6, 3, '#084d79', 1.5);
    brushHead(g, i, dir);
    g.restore();
    if (i === 0) row();
    g.restore();
    g.fillStyle = ink; g.font = 'bold 15px system-ui'; g.fillText(labels[i], x, 72);
    for (let d = 0; d <= i; d++) { g.beginPath(); g.arc(x + (d - i / 2) * 11, 82, 3, 0, 7); g.fill(); }
  }
  g.fillStyle = ink; g.font = 'bold 16px system-ui'; g.fillText(jaw, 50, 110);
  box(g, '#ffffffaa', 89, 99, 288, 10, 5, ink);
  if (fraction > 0) box(g, '#f07652', 89, 99, Math.max(10, 288 * fraction), 10, 5, ink);
  g.restore();
}

export function drawConfetti(g, t) {
  const colors = ['#ff5fa2', '#ffd23f', '#3aa0ff', '#5bc46a'];
  for (let i = 0; i < 60; i++) {
    g.fillStyle = colors[i % 4];
    g.fillRect((i * 67) % W + Math.sin(t * 3 + i) * 12, ((t * (60 + (i % 7) * 20) + i * 37) % (H + 20)) - 20, 9, 14);
  }
}
