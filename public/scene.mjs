// Alle dansbewegingen volgen de positie van het liedje.
import { BEAT } from './music.mjs';

export const W = 400, H = 500;
const heads = new Image();
heads.src = './speelgoed.png';
// Uitsnede, breedte op het toneel en hoogte van de tanden vanaf het midden.
const toys = {
  dino: { left: 0, width: 864, size: 224, teeth: 55, skin: ['#caf6ae','#86cc80','#34785a'], sky: ['#89dce9','#fffbd6','#65c5ae'] },
  prinses: { left: 981, width: 1002, size: 254, teeth: 59, skin: ['#fff0d6','#ffbe94','#b45a42'], sky: ['#c7affb','#ffe4df','#ce95db'] },
};
const pink = ['#fff1f7','#ff87ba','#b32b74'];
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

function backdrop(g, sky, position) {
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, sky[0]); bg.addColorStop(.77, sky[1]); bg.addColorStop(1, sky[2]);
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.fillStyle = '#ffffff88';
  for (let i = 0; i < 17; i++) {
    g.beginPath(); g.arc(i * 83 % W, i * 137 % 400, 2 + i % 5, 0, 7); g.fill();
  }
  g.font = 'bold 34px system-ui'; g.fillStyle = '#44386b88';
  for (let i = 0; i < 5; i++) {
    const y = 410 - ((position * 45 + i * 73) % 310);
    g.fillText(i % 2 ? '♪' : '♫', [30, 340, 50, 350, 20][i] + Math.sin(position * 2 + i) * 10, y);
  }
  ball(g, ['#ffffff','#fff9ec','#f5d6be'], 200, 453, 184, 37);
}

function toothbrush(g, skin, x, y, playing, position) {
  limb(g, skin, 49, 114, x + 65, y + 23, 16);
  g.save(); g.translate(x, y); g.rotate(.32);
  g.shadowColor = '#56294055'; g.shadowBlur = 4; g.shadowOffsetY = 3;
  limb(g, blue, 4, 6, 95, 6, 8);
  g.shadowColor = 'transparent';
  for (let i = -12; i <= 12; i += 4) ball(g, ['white','white','#9ad9ef'], i, -3, 2.6, 8);
  ball(g, blue, 0, 6, 19, 5);
  ball(g, skin, 69, 5, 19, 18);
  ball(g, skin, 58, 0, 8, 10, .45);
  g.restore();
  if (playing) for (let i = 0; i < 7; i++) {
    const a = position * 5 + i * 1.3;
    ball(g, ['white','#ffffffed','#b3f4ff99'], x + Math.cos(a) * 23, y + Math.sin(a * 1.4) * 13, 3 + i % 4);
  }
}

export function drawScene(g, { style, position, playing, tilt, headX, brush, visible }) {
  const toy = toys[style], dino = style === 'dino';
  const { skin, size } = toy;
  const phase = position / BEAT * Math.PI;
  const sway = Math.sin(phase / 2), hop = Math.abs(Math.sin(phase));
  const angle = tilt + sway * .09 + (visible ? 0 : .18);
  const x = 200 + headX + sway * 20;
  backdrop(g, toy.sky, position);
  if (!heads.naturalWidth) return;

  g.save();
  ball(g, ['#61405755','#61405733','#61405700'], x, 455, 106 - hop * 15, 16);
  g.translate(x, 227 - hop * 16);
  if (dino) {
    limb(g, skin, -40, 166, -124, 132 - sway * 30, 23);
    ball(g, gold, -102, 130 - sway * 22, 10, 14, -.5);
  }
  for (const side of [-1, 1]) {
    const lift = Math.max(0, side * sway) * 29;
    limb(g, skin, side * 33, 161, side * 49, 210 - lift, dino ? 23 : 14);
    ball(g, dino ? skin : pink, side * 51, 211 - lift, 31, 19, side * -.15);
    if (dino) for (const toe of [-1, 0, 1]) ball(g, gold, side * 53 + toe * 13, 218 - lift, 6, 6);
  }
  limb(g, skin, -45, 114, -118, 100 - sway * 46, 17);
  ball(g, skin, -120, 100 - sway * 46, 20);
  if (dino) {
    ball(g, skin, 0, 130, 73, 71);
    ball(g, ['#fffad2','#ffe18e','#d79143'], 0, 146, 49, 48);
  } else {
    for (const side of [-1, 1]) ball(g, pink, side * 55, 112, 23);
    ball(g, pink, 0, 111, 49, 44);
    ball(g, pink, -sway * 7, 166, 91, 40);
    ball(g, pink, -sway * 4, 151, 77, 36);
    ball(g, gold, 0, 125, 44, 8);
    for (const side of [-1, 1]) ball(g, pink, side * 14, 126, 16, 11, -side * .4);
    ball(g, gold, 0, 126, 9);
  }
  g.save(); g.rotate(angle);
  g.shadowColor = '#521a2944'; g.shadowBlur = 9; g.shadowOffsetY = 7;
  const height = size * heads.naturalHeight / toy.width;
  g.drawImage(heads, toy.left, 0, toy.width, heads.naturalHeight, -size / 2, -height / 2, size, height);
  g.restore();
  if (!visible) {
    g.fillStyle = '#51406e'; g.font = 'bold 48px system-ui'; g.fillText('?', headX > 0 ? -158 : 125, -36);
  }
  toothbrush(g, skin, brush.x - Math.sin(angle) * toy.teeth, brush.y + Math.cos(angle) * toy.teeth, playing, position);
  g.restore();
}
const INK = '#2b2140';

function shape(g, fill, draw) {
  g.beginPath(); draw(); g.fillStyle = fill; g.fill();
  g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
}

function star(g, x, y, r, fill) {
  shape(g, fill, () => {
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2, d = i % 2 ? r * 0.45 : r;
      g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
    }
    g.closePath();
  });
}

// Vier sterren, één per kwart van het liedje.
export function drawProgress(g, fraction) {
  for (let i = 0; i < 4; i++) star(g, 110 + i * 60, 40, 24, fraction >= (i + 1) / 4 ? '#ffd23f' : '#ffffffaa');
  shape(g, '#ffffffaa', () => g.roundRect(60, 76, 280, 14, 7));
  if (fraction > 0) shape(g, '#ff7a59', () => g.roundRect(60, 76, Math.max(14, 280 * fraction), 14, 7));
}

export function drawConfetti(g, t) {
  const colors = ['#ff5fa2', '#ffd23f', '#3aa0ff', '#5bc46a'];
  for (let i = 0; i < 60; i++) {
    g.fillStyle = colors[i % 4];
    g.fillRect((i * 67) % W + Math.sin(t * 3 + i) * 12, ((t * (60 + (i % 7) * 20) + i * 37) % (H + 20)) - 20, 9, 14);
  }
}
