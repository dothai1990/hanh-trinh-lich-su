/**
 * scenes/c11/s01.js — c11s01 "Máy bay" (Kitty Hawk 1903, khoảng 120 năm trước).
 *
 * Role:      b1 people dream of flying: birds, Leonardo's flapping-wing sketch, the 1783 hot-air balloon
 *            with a sheep, a duck and a rooster; b2 the Wright brothers' workshop (bicycles, a glider on the
 *            dunes, a homemade wind tunnel, the little engine, the two brothers); b3 17/12/1903 at Kitty Hawk:
 *            the code-drawn Flyer runs on its rail, lifts off, a counter ticks 1..12 s, the real photo fades
 *            in; b4 the 37 m flight line against a big passenger jet's 60 m wingspan; b5 planes cross the
 *            Atlantic (1919), Hà Nội -> Thành phố Hồ Chí Minh in about 2 hours vs a month on foot
 *            (it ends on its own idea); b6 "Tóm tắt" = the engine recap montage (js/core/recap.js) + the
 *            "Tiếp theo" plate (the "nations did not always understand each other" teaser lives there).
 * Inputs:    scene contract (spec §3.1); images leo (c11/leonardo_sketch), mont (c11/montgolfier),
 *            wright (c11/wright_flyer); helpers ./_lib.js. CUE_* = sentence starts of the narration
 *            (content/narration/c11.json, c11s01; start of sentence i ~ 0.3 + mp3 length x chars-before /
 *            chars-total). The jumbo jet is drawn in code (no photo was sourced).
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic render(g,b,t,S); `t` may exceed duration (idle loops keep moving through
 *            g.time); keys labels at y <= ~850 (subtitle band below); particles/loops thinned by g.quality.
 * Failure:   a missing image just leaves its card empty (L.photoCard try/catch); nothing else depends on it.
 */
import * as L from './_lib.js';
import { rng } from '../../js/core/rng.js';

const TAU = Math.PI * 2;
const DUR = [23, 21, 24, 18, 14.3, 23.8];
const CUE1 = [0.3, 6.0, 13.6, 20.9];
const CUE2 = [0.3, 3.8, 9.0, 14.4, 17.5];
const CUE3 = [0.3, 9.1, 12.4, 15.2, 20.9];
const CUE4 = [0.3, 3.3, 10.0, 11.2];
const CUE5 = [0.3, 6.4];                               // 2 sentences (the old 3rd/4th, the routes and the question, now live in the recap)

const SAND = ['#e9d7ad', '#cdb98a', '#a8946a'];

// ---------------------------------------------------------------------------------------
// shared pieces
// ---------------------------------------------------------------------------------------

function daySky(g, T, warm = 0.0) {
  L.sky(g, 'c11s01:sky-day', [[0, '#2f6fb3'], [0.55, '#8fc4e6'], [0.85, '#f3e6c0'], [1, '#f6e2b8']]);
  g.fx.glow(260, 640, 640, '#ffe3a8', 0.3 + warm * 0.2);
  L.clouds(g, T, { y0: 80, y1: 430, count: 7, alpha: 0.5, speed: 7, seed: 's01-clouds' });
}

/** Soaring bird: size px, phase driven by stepped time. */
function soar(g, x, y, size, T, i, col = '#1a2230') {
  const ph = g.stepped(T, 9) * TAU * 0.9 + i * 1.3;
  L.bird(g.ctx, x, y + Math.sin(T * 0.5 + i) * 6, size, ph, col);
}

// ---------------------------------------------------------------------------------------
// intro + b1 : the dream
// ---------------------------------------------------------------------------------------

function hill(g) {
  // far blue hills (hazy), the green hill with a few round trees, and a darker foreground
  const far = g.layer('c11s01:hill-far', 1920, 360, (c) => {
    c.fillStyle = '#6f93ae'; c.beginPath(); c.moveTo(0, 360);
    for (let x = 0; x <= 1920; x += 40) c.lineTo(x, 120 + Math.sin(x / 330 + 1) * 46 + Math.sin(x / 120) * 10);
    c.lineTo(1920, 360); c.closePath(); c.fill();
    c.fillStyle = '#5a7fa0'; c.beginPath(); c.moveTo(0, 360);
    for (let x = 0; x <= 1920; x += 40) c.lineTo(x, 200 + Math.sin(x / 250 + 3) * 38 + Math.sin(x / 90) * 8);
    c.lineTo(1920, 360); c.closePath(); c.fill();
  });
  g.ctx.drawImage(far, 0, 470);
  g.fx.glow(900, 760, 700, '#dff0f6', 0.12);
  const cv = g.layer('c11s01:hill', 1920, 420, (c) => {
    const gr = c.createLinearGradient(0, 0, 0, 420);
    gr.addColorStop(0, '#4d7342'); gr.addColorStop(1, '#22331f');
    c.fillStyle = gr;
    c.beginPath();
    c.moveTo(0, 150);
    c.bezierCurveTo(300, 40, 520, 40, 820, 150);
    c.bezierCurveTo(1100, 230, 1500, 160, 1920, 250);
    c.lineTo(1920, 420); c.lineTo(0, 420); c.closePath(); c.fill();
    [[1010, 196, 0.9], [1120, 206, 0.7], [1500, 200, 1.1], [1640, 222, 0.8], [760, 142, 0.6]].forEach(([tx, ty, k]) => {
      c.fillStyle = '#2f4a2c'; c.fillRect(tx - 4 * k, ty - 30 * k, 8 * k, 30 * k);
      c.fillStyle = '#3d6334'; [[0, -48, 26], [-18, -36, 20], [18, -36, 20]].forEach(([dx, dy, r]) => { c.beginPath(); c.arc(tx + dx * k, ty + dy * k, r * k, 0, Math.PI * 2); c.fill(); });
    });
    c.fillStyle = 'rgba(0,0,0,0.18)';
    c.beginPath(); c.moveTo(0, 260); c.bezierCurveTo(500, 190, 1100, 330, 1920, 300); c.lineTo(1920, 420); c.lineTo(0, 420); c.closePath(); c.fill();
  });
  g.ctx.drawImage(cv, 0, 660);
}

function balloon(g, x, y, s, T, pops = [0, 0, 0]) {
  const ctx = g.ctx;
  const rw = s * 0.4, rh = s * 0.5;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(T * 0.8) * 0.035);
  // basket + ropes
  const by = rh + s * 0.2, bw = s * 0.26, bh = s * 0.11;
  ctx.strokeStyle = 'rgba(70,50,30,0.9)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  [-0.9, -0.45, 0.45, 0.9].forEach((k) => { ctx.moveTo(rw * 0.3 * k, rh * 0.92); ctx.lineTo(bw * 0.5 * k, by); });
  ctx.stroke();
  // critters peeking over the rim (drawn before the basket front)
  const peek = (k, px, kind) => {
    if (k <= 0) return;
    const e = g.ease.outBack(k);
    const hy = by - 2 - 30 * e;
    ctx.save();
    ctx.translate(px, hy);
    ctx.scale(1.4, 1.4);
    if (kind === 0) {                                       // sheep
      ctx.fillStyle = '#f4f1ea';
      [[-14, -6], [0, -13], [14, -6], [-9, 4], [9, 4]].forEach(([cx, cy]) => { ctx.beginPath(); ctx.arc(cx, cy, 11, 0, TAU); ctx.fill(); });
      ctx.fillStyle = '#3a3634'; ctx.beginPath(); ctx.ellipse(0, 6, 11, 13, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillRect(-5, 4, 3, 3); ctx.fillRect(3, 4, 3, 3);
    } else if (kind === 1) {                                // duck
      ctx.fillStyle = '#f0c93a'; ctx.beginPath(); ctx.arc(0, 0, 17, 0, TAU); ctx.fill();
      ctx.fillStyle = '#e8883a'; ctx.beginPath(); ctx.ellipse(15, 5, 12, 5, 0.1, 0, TAU); ctx.fill();
      ctx.fillStyle = '#222'; ctx.fillRect(4, -6, 4, 4);
    } else {                                                // rooster
      ctx.fillStyle = '#b8643a'; ctx.beginPath(); ctx.arc(0, 0, 17, 0, TAU); ctx.fill();
      ctx.fillStyle = '#d8423a'; [[-6, -19], [0, -23], [6, -19]].forEach(([cx, cy]) => { ctx.beginPath(); ctx.arc(cx, cy, 6, 0, TAU); ctx.fill(); });
      ctx.fillStyle = '#f0b030'; ctx.beginPath(); ctx.moveTo(14, -2); ctx.lineTo(26, 3); ctx.lineTo(14, 7); ctx.fill();
      ctx.fillStyle = '#222'; ctx.fillRect(3, -7, 4, 4);
    }
    ctx.restore();
  };
  peek(pops[0], -bw * 0.3, 0); peek(pops[1], 0, 1); peek(pops[2], bw * 0.3, 2);
  const wg = ctx.createLinearGradient(0, by, 0, by + bh);
  wg.addColorStop(0, '#a87a44'); wg.addColorStop(1, '#6b4a26');
  ctx.fillStyle = wg;
  L.rr(ctx, -bw / 2, by, bw, bh, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(40,26,12,0.5)'; ctx.lineWidth = 2;
  for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-bw / 2 + (bw / 6) * i, by + 4); ctx.lineTo(-bw / 2 + (bw / 6) * i, by + bh - 3); ctx.stroke(); }
  // envelope
  ctx.beginPath();
  ctx.moveTo(-rw * 0.3, rh * 0.92);
  ctx.bezierCurveTo(-rw * 1.25, rh * 0.45, -rw * 1.25, -rh * 1.05, 0, -rh);
  ctx.bezierCurveTo(rw * 1.25, -rh * 1.05, rw * 1.25, rh * 0.45, rw * 0.3, rh * 0.92);
  ctx.closePath();
  const eg = ctx.createLinearGradient(-rw, 0, rw, 0);
  eg.addColorStop(0, '#223f78'); eg.addColorStop(0.45, '#3a66b0'); eg.addColorStop(1, '#1f3568');
  ctx.fillStyle = eg;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#e4b84a';
  [[-0.62, 0.07], [-0.2, 0.05], [0.42, 0.09]].forEach(([f, hh]) => ctx.fillRect(-rw * 1.4, rh * f - rh * hh / 2, rw * 2.8, rh * hh));
  ctx.fillStyle = 'rgba(230,190,90,0.9)';
  for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * rw * 0.32 - 12, rh * -0.62); ctx.lineTo(i * rw * 0.32, rh * -0.74); ctx.lineTo(i * rw * 0.32 + 12, rh * -0.62); ctx.fill(); }
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.beginPath(); ctx.ellipse(-rw * 0.45, -rh * 0.25, rw * 0.22, rh * 0.5, 0.3, 0, TAU); ctx.fill();
  ctx.restore();
  ctx.restore();
}

function intro(g, t) {
  const T = g.time + t;
  daySky(g, T);
  // far V of birds + one big soaring bird
  for (let i = 0; i < 7; i++) soar(g, 300 + ((T * 22 + i * 40) % 2400) - 200 + Math.abs(i - 3) * 60, 220 + (i - 3) * 22 + Math.abs(i - 3) * 20, 20, T, i);
  soar(g, 1380, 300, 62, T * 0.8, 9);
  hill(g);
  const kid = g.stepped(T, 4) % 1 < 0.5;
  L.person(g, 330, 800, 170, { color: '#171b25', rim: 'rgba(255,224,170,0.8)', arms: kid ? 'up' : 'down', kid: true, dir: 1 });
  g.text.era('Năm 1903', g.p(t, 0.3, 1.5), { sub: 'khoảng 120 năm trước' });
}

function b1(g, t) {
  const T = g.time;
  daySky(g, T, 0.5);
  const s0 = L.win(t, 0, 6.8, 0.6);
  // birds (they fly off when the balloon rises)
  const birdA = 1 - g.p(t, CUE1[2], CUE1[2] + 2.0);
  if (birdA > 0) {
    g.ctx.save(); g.ctx.globalAlpha = birdA;
    for (let i = 0; i < 7; i++) soar(g, 400 + ((T * 24 + i * 46) % 2300) - 200 + Math.abs(i - 3) * 62, 200 + (i - 3) * 22 + Math.abs(i - 3) * 22, 20, T, i);
    soar(g, 1380 + 500 * g.p(t, CUE1[2], CUE1[2] + 2.0), 300 + Math.sin(T * 0.4) * 10, 62, T * 0.8, 9);
    g.ctx.restore();
  }
  hill(g);
  const flap = g.stepped(T, 4) % 1 < 0.5;
  const kidArms = t < CUE1[1] ? (flap ? 'up' : 'down') : 'wave';
  L.person(g, 330, 800, 170, { color: '#171b25', rim: 'rgba(255,224,170,0.8)', arms: kidArms, kid: true, t: T });
  L.chip(g, 'Con người mơ được bay như chim', 760, 790, { size: 34, alpha: g.p(t, 0.8, 1.8) * (1 - g.p(t, 5.4, 6.2)), border: '#ffe2a8' });

  // sentence 2: Leonardo
  const kIn = g.p(t, CUE1[1] + 0.2, CUE1[1] + 1.4, 'outCubic');
  const kOut = g.p(t, CUE1[2] - 1.0, CUE1[2] - 0.1, 'inCubic');
  if (kIn > 0 && kOut < 1) {
    const slide = (1 - kIn) * -700 + kOut * -900;
    L.photoCard(g, 'leo', 560 + slide, 360, 700, { rot: -0.035 + 0.02 * kOut, caption: 'Leonardo da Vinci vẽ, khoảng 500 năm trước', alpha: 1 - kOut * 0.4 });
    L.chip(g, 'chưa bay được', 560 + slide, 690, { alpha: kIn * (1 - kOut), border: '#ffb347', size: 36 });
  }

  // sentence 3: the balloon (1783)
  const rise = g.p(t, CUE1[2] + 0.3, CUE1[2] + 6.4, 'inOutSine');
  const land = g.p(t, CUE1[3] + 0.4, CUE1[3] + 4.2, 'inOutSine');
  if (t > CUE1[2] - 0.2) {
    const bx = 1250 + 160 * rise - 40 * land;
    const by = 780 - 380 * rise + 90 * land;
    const pops = [0, 1, 2].map((i) => L.seg(t, CUE1[2] + 2.8 + i * 0.7, CUE1[2] + 3.4 + i * 0.7));
    g.fx.glow(bx, by, 520, '#ffe6b0', 0.18 * rise);
    balloon(g, bx, by, 360, T, pops);
    L.chip(g, 'con cừu', bx - 215, by + 285, { size: 30, alpha: pops[0] * 0.95, border: '#f4f1ea' });
    L.chip(g, 'con vịt', bx + 195, by + 250, { size: 30, alpha: pops[1] * 0.95, border: '#f0c93a' });
    L.chip(g, 'con gà trống', bx + 225, by + 312, { size: 30, alpha: pops[2] * 0.95, border: '#e8883a' });
    const cIn = g.p(t, CUE1[2] + 1.2, CUE1[2] + 2.4, 'outCubic');
    L.photoCard(g, 'mont', 430, 420, 420, { crop: [0.04, 0.2, 0.92, 0.58], rot: 0.03, caption: 'tranh khắc năm 1786', alpha: cIn });
    L.chip(g, 'Năm 1783', 430, 215, { alpha: cIn, size: 36, border: '#ffe2a8' });
    g.fx.particles({ seed: 'b1-sp', count: 40, t: t - (CUE1[3] + 3.8), origin: { x: bx, y: by + 420 }, originSpread: 140, speed: [10, 40], life: [1.4, 2.4], size: [2, 4], colors: ['#fff6d0', '#ffe2a8'], shape: 'glow', fade: 'inout', alpha: 0.8 });
  }
  void s0;
}

// ---------------------------------------------------------------------------------------
// b2 : the workshop of the Wright brothers
// ---------------------------------------------------------------------------------------

function wheel(ctx, x, y, r, ang, col = '#1a1410') {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = col; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let i = 0; i < 14; i++) { const a = ang + (i / 14) * TAU; ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  ctx.stroke();
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, 9, 0, TAU); ctx.fill();
  ctx.restore();
}

function vShop(g, T, tl) {
  const ctx = g.ctx;
  const wall = ctx.createLinearGradient(0, 0, 0, 1080);
  wall.addColorStop(0, '#3e2c1c'); wall.addColorStop(1, '#241810');
  ctx.fillStyle = wall; ctx.fillRect(0, 0, 1920, 1080);
  g.fx.glow(260, 330, 520, '#ffd9a0', 0.28);
  ctx.fillStyle = 'rgba(255,225,170,0.12)'; L.rr(ctx, 120, 150, 280, 360, 8); ctx.fill();         // window light
  ctx.strokeStyle = 'rgba(20,12,8,0.7)'; ctx.lineWidth = 6; ctx.strokeRect(120, 150, 280, 360);
  ctx.beginPath(); ctx.moveTo(260, 150); ctx.lineTo(260, 510); ctx.moveTo(120, 330); ctx.lineTo(400, 330); ctx.stroke();
  ctx.fillStyle = '#2a1c12'; ctx.fillRect(0, 780, 1920, 300);                                       // floor
  ctx.fillStyle = '#4a3322'; ctx.fillRect(0, 770, 1920, 14);
  // hanging wheels and a shelf
  ctx.fillStyle = '#3a291b'; ctx.fillRect(600, 250, 1100, 12);
  [660, 820, 1700].forEach((x, i) => wheel(ctx, x, 330 + (i % 2) * 14, 70, 0.4 + i, '#17110c'));
  [1000, 1180].forEach((x, i) => { ctx.strokeStyle = '#17110c'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x, 262); ctx.lineTo(x, 300); ctx.stroke(); wheel(ctx, x, 360, 62, 1 + i, '#17110c'); });
  // the bicycle on a stand
  const spin = g.stepped(T, 10) * 4;
  wheel(ctx, 640, 700, 100, spin, '#0f0b08'); wheel(ctx, 1000, 700, 100, spin, '#0f0b08');
  ctx.strokeStyle = '#7a8a9a'; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(640, 700); ctx.lineTo(760, 560); ctx.lineTo(900, 560); ctx.lineTo(1000, 700); ctx.moveTo(760, 560); ctx.lineTo(820, 700); ctx.lineTo(640, 700); ctx.moveTo(820, 700); ctx.lineTo(900, 560); ctx.moveTo(900, 560); ctx.lineTo(930, 500); ctx.lineTo(990, 490); ctx.stroke();
  ctx.fillStyle = '#12100e'; ctx.fillRect(738, 538, 54, 14);
  // brothers fixing it
  const bob = Math.sin(T * 5) * 3;
  L.person(g, 1250, 800, 330, { color: '#0d0b0c', rim: 'rgba(255,200,130,0.7)', arms: 'hold', dir: -1, cap: true });
  L.person(g, 1480, 800, 300, { color: '#0d0b0c', rim: 'rgba(255,200,130,0.7)', arms: 'hold', dir: -1, hat: '#0d0b0c' });
  g.fx.glow(1090 + bob, 610, 70, '#ffe2a8', 0.5 * (0.5 + 0.5 * Math.sin(T * 9)));         // a spark of the tool
  L.chip(g, 'tiệm xe đạp', 960, 200, { size: 40, border: '#ffb347' });
}

function glider(ctx, x, y, s, tilt) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(tilt); ctx.scale(s, s);
  ctx.strokeStyle = '#3a2e22'; ctx.lineWidth = 3;
  for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(i * 36, -22); ctx.lineTo(i * 36, 30); ctx.stroke(); }
  ctx.fillStyle = '#f2ecd8';
  [[-30, 'u'], [14, 'l']].forEach(([yy]) => { ctx.beginPath(); ctx.moveTo(-170, yy + 6); ctx.quadraticCurveTo(0, yy - 18, 170, yy + 6); ctx.lineTo(170, yy + 26); ctx.quadraticCurveTo(0, yy + 4, -170, yy + 26); ctx.closePath(); ctx.fill(); ctx.stroke(); });
  ctx.restore();
}

function vDunes(g, T, tl) {
  const ctx = g.ctx;
  L.sky(g, 'c11s01:sky-dune', [[0, '#5b94c8'], [0.6, '#bcdcec'], [1, '#f2e6c4']]);
  L.clouds(g, T, { y0: 90, y1: 300, count: 4, alpha: 0.42, seed: 's01-dune' });
  for (let i = 0; i < 4; i++) soar(g, 380 + i * 260 + Math.sin(T * 0.3 + i) * 40, 200 + (i % 2) * 70, 38 - i * 4, T, i + 2);
  const dunes = g.layer('c11s01:dunes', 1920, 520, (c) => {
    [[0, 210, '#d9c293'], [1, 260, '#c7ae7c'], [2, 320, '#b09667']].forEach(([k, base, col]) => {
      c.fillStyle = col; c.beginPath(); c.moveTo(0, 520);
      for (let x = 0; x <= 1920; x += 60) c.lineTo(x, base + Math.sin(x / (210 + k * 70) + k * 2) * 46 + Math.sin(x / 90 + k) * 12);
      c.lineTo(1920, 520); c.closePath(); c.fill();
    });
  });
  ctx.drawImage(dunes, 0, 560);
  // glider hops (stop-motion), a brother holds the rope, the other runs beside it
  const hop = Math.max(0, Math.sin(g.stepped(tl, 5) * 2.6)) * 80;
  const gx = 960 + Math.sin(tl * 0.7) * 40;
  glider(ctx, gx, 560 - hop, 1.5, -0.08 + Math.sin(T * 2) * 0.03);
  ctx.strokeStyle = 'rgba(40,30,20,0.7)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(gx, 580 - hop); ctx.lineTo(gx - 60, 820); ctx.stroke();
  const run = g.stepped(T, 8);
  L.person(g, gx - 60, 840, 250, { color: '#1b1612', rim: 'rgba(255,230,180,0.7)', walk: true, t: run * 1.4, arms: 'up', cap: true, dir: 1 });
  L.person(g, gx - 400, 850, 230, { color: '#1b1612', rim: 'rgba(255,230,180,0.7)', arms: 'wave', t: T, hat: '#1b1612' });
  L.chip(g, 'ngắm chim bay', 560, 250, { size: 36, alpha: g.p(tl, 0.5, 1.4), border: '#9fd8ff' });
  L.chip(g, 'diều lượn trên đồi cát', 1280, 330, { size: 36, alpha: g.p(tl, 2.2, 3.2), border: '#ffe2a8' });
}

function airfoil(ctx, x, y, w, camber, col = '#f2ecd8') {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(-w / 2, 0);
  ctx.bezierCurveTo(-w * 0.3, -w * (0.06 + camber), w * 0.2, -w * (0.07 + camber), w / 2, 0);
  ctx.bezierCurveTo(w * 0.2, w * 0.015, -w * 0.3, w * 0.03, -w / 2, 0);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function vTunnel(g, T, tl) {
  const ctx = g.ctx;
  const wall = ctx.createLinearGradient(0, 0, 0, 1080);
  wall.addColorStop(0, '#2c3a40'); wall.addColorStop(1, '#161d21');
  ctx.fillStyle = wall; ctx.fillRect(0, 0, 1920, 1080);
  g.fx.glow(1500, 200, 600, '#cfe8ff', 0.16);
  ctx.fillStyle = '#4a3a2a'; ctx.fillRect(0, 700, 1920, 380);
  // the wooden box
  const bx = 780, by = 330, bw = 1020, bh = 300;
  const wood = ctx.createLinearGradient(0, by, 0, by + bh);
  wood.addColorStop(0, '#a47b4a'); wood.addColorStop(1, '#6e4f2c');
  ctx.fillStyle = wood; L.rr(ctx, bx, by, bw, bh, 14); ctx.fill();
  ctx.fillStyle = '#0f1a22'; L.rr(ctx, bx + 190, by + 40, bw - 380, bh - 80, 8); ctx.fill();   // glass window
  ctx.save();
  L.rr(ctx, bx + 190, by + 40, bw - 380, bh - 80, 8); ctx.clip();
  // wind streaks drift from left to right (stepped)
  const st = g.stepped(T, 14);
  ctx.strokeStyle = 'rgba(190,225,255,0.55)'; ctx.lineWidth = 3;
  for (let i = 0; i < 14; i++) {
    const y = by + 70 + ((i * 37) % 160);
    const x0 = bx + 190 + (((st * 520 + i * 91) % (bw - 380)));
    ctx.beginPath(); ctx.moveTo(x0, y + Math.sin(st * 3 + i) * 3); ctx.lineTo(x0 + 70, y + Math.sin(st * 3 + i) * 3 - (i % 2) * 6); ctx.stroke();
  }
  const cur = Math.min(17, Math.floor(L.seg(tl, 0.4, 4.9) * 18));
  airfoil(ctx, bx + bw / 2, by + bh / 2 + 6, 170, 0.02 + (cur % 6) * 0.015);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 3; L.rr(ctx, bx + 190, by + 40, bw - 380, bh - 80, 8); ctx.stroke();
  // fan at the left end
  const fa = g.stepped(T, 16) * 9;
  ctx.save(); ctx.translate(bx - 10, by + bh / 2); ctx.fillStyle = '#232a2e'; ctx.beginPath(); ctx.arc(0, 0, 130, 0, TAU); ctx.fill();
  ctx.fillStyle = '#6f7a82';
  for (let i = 0; i < 4; i++) { ctx.save(); ctx.rotate(fa + i * Math.PI / 2); ctx.beginPath(); ctx.ellipse(60, 0, 62, 20, 0.2, 0, TAU); ctx.fill(); ctx.restore(); }
  ctx.restore();
  // the grid of tried wing shapes
  const gx0 = 150, gy0 = 140;
  for (let i = 0; i < 18; i++) {
    const a = L.seg(tl, 0.2 + i * 0.26, 0.5 + i * 0.26);
    if (a <= 0) continue;
    const cx = gx0 + (i % 6) * 100, cy = gy0 + Math.floor(i / 6) * 100;
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(8,12,18,0.55)'; L.rr(ctx, cx - 46, cy - 36, 92, 72, 10); ctx.fill();
    airfoil(ctx, cx, cy + 4, 70, 0.02 + (i % 6) * 0.015);
    ctx.fillStyle = '#9fe08a'; ctx.font = '700 22px "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('✓', cx + 30, cy - 18);
    ctx.restore();
  }
  L.chip(g, 'hàng trăm hình cánh', 350, 480, { size: 36, alpha: g.p(tl, 1.0, 2.0), border: '#9fd8ff' });
  L.chip(g, 'hầm gió tự làm bằng hộp gỗ', 1290, 700, { size: 34, alpha: g.p(tl, 0.8, 1.8), border: '#ffe2a8' });
}

function vEngine(g, T, tl) {
  const ctx = g.ctx;
  const wall = ctx.createLinearGradient(0, 0, 0, 1080);
  wall.addColorStop(0, '#2a2420'); wall.addColorStop(1, '#14100e');
  ctx.fillStyle = wall; ctx.fillRect(0, 0, 1920, 1080);
  g.fx.glow(960, 420, 700, '#ffc98a', 0.16);
  ctx.fillStyle = '#3a2a1c'; ctx.fillRect(0, 760, 1920, 320);
  ctx.fillStyle = '#5c432b'; ctx.fillRect(300, 730, 1320, 34);
  // block + 4 cylinders with pistons (stepped)
  const ph = g.stepped(T, 12) * TAU * 0.8;
  const ex = 700, ey = 560;
  const metal = ctx.createLinearGradient(0, ey - 60, 0, ey + 140);
  metal.addColorStop(0, '#8a96a0'); metal.addColorStop(1, '#4b545c');
  ctx.fillStyle = metal; L.rr(ctx, ex, ey, 520, 150, 12); ctx.fill();
  for (let i = 0; i < 4; i++) {
    const cx = ex + 70 + i * 120;
    ctx.fillStyle = '#6d7882'; L.rr(ctx, cx - 36, ey - 110, 72, 120, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 3;
    for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.moveTo(cx - 36, ey - 100 + k * 20); ctx.lineTo(cx + 36, ey - 100 + k * 20); ctx.stroke(); }
    const pp = Math.sin(ph + i * 1.6) * 24;
    ctx.fillStyle = '#c8d0d8'; ctx.fillRect(cx - 12, ey - 40 + pp, 24, 34);
    ctx.fillStyle = '#9aa3ab'; ctx.fillRect(cx - 5, ey - 6 + pp, 10, 44);
    // bolts pop in one by one
    const a = L.seg(tl, 0.4 + i * 0.5, 0.8 + i * 0.5);
    if (a > 0) { ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#dfe6ec'; ctx.beginPath(); ctx.arc(cx - 52, ey + 118, 8 * g.ease.outBack(a), 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(cx + 52, ey + 118, 8 * g.ease.outBack(a), 0, TAU); ctx.fill(); ctx.restore(); }
  }
  // chain to the propeller
  ctx.strokeStyle = '#2a2f33'; ctx.lineWidth = 7; ctx.setLineDash([12, 9]);
  ctx.beginPath(); ctx.moveTo(ex + 520, ey + 40); ctx.lineTo(1400, ey - 10); ctx.stroke(); ctx.setLineDash([]);
  ctx.save(); ctx.translate(1440, ey - 10);
  const pa = g.stepped(T, 20) * 12;
  ctx.fillStyle = 'rgba(190,150,100,0.9)';
  for (let i = 0; i < 2; i++) { ctx.save(); ctx.rotate(pa + i * Math.PI); ctx.beginPath(); ctx.ellipse(0, -120, 22, 120, 0, 0, TAU); ctx.fill(); ctx.restore(); }
  ctx.fillStyle = '#2a2f33'; ctx.beginPath(); ctx.arc(0, 0, 16, 0, TAU); ctx.fill(); ctx.restore();
  ctx.fillStyle = metal; ctx.beginPath(); ctx.arc(ex - 40, ey + 75, 46, 0, TAU); ctx.fill();
  L.chip(g, 'động cơ nhỏ và nhẹ, tự lắp', 960, 250, { size: 40, border: '#ffb347', alpha: g.p(tl, 0.2, 1.0) });
}

function vBrothers(g, T, tl) {
  const ctx = g.ctx;
  const wall = ctx.createLinearGradient(0, 0, 0, 1080);
  wall.addColorStop(0, '#1d3556'); wall.addColorStop(1, '#0f2038');
  ctx.fillStyle = wall; ctx.fillRect(0, 0, 1920, 1080);
  // the blueprint of the Flyer on the wall
  ctx.strokeStyle = 'rgba(190,220,255,0.35)'; ctx.lineWidth = 2;
  for (let x = 0; x < 1920; x += 60) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 1080); ctx.stroke(); }
  for (let y = 0; y < 1080; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1920, y); ctx.stroke(); }
  ctx.save(); ctx.globalAlpha = 0.55; ctx.strokeStyle = '#d6ebff'; ctx.lineWidth = 3;
  ctx.strokeRect(520, 110, 880, 56); ctx.strokeRect(520, 250, 880, 56);
  for (let i = 0; i <= 8; i++) { ctx.beginPath(); ctx.moveTo(520 + i * 110, 166); ctx.lineTo(520 + i * 110, 250); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(520, 166); ctx.lineTo(1400, 250); ctx.moveTo(1400, 166); ctx.lineTo(520, 250); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#17120e'; ctx.fillRect(0, 830, 1920, 250);
  g.fx.glow(960, 640, 700, '#ffd9a0', 0.14);
  L.person(g, 800, 840, 380, { color: '#0b0c10', rim: 'rgba(255,214,150,0.85)', arms: 'down', cap: true, t: T });
  L.person(g, 1100, 840, 350, { color: '#0b0c10', rim: 'rgba(255,214,150,0.85)', arms: 'down', hat: '#0b0c10', t: T + 1 });
  L.chip(g, 'Wilbur · anh', 800, 395, { size: 42, alpha: g.p(tl, 0.4, 1.2), border: '#ffe2a8' });
  L.chip(g, 'Orville · em', 1100, 440, { size: 42, alpha: g.p(tl, 1.0, 1.8), border: '#ffe2a8' });
}

function b2(g, t) {
  const T = g.time;
  const vs = [vShop, vDunes, vTunnel, vEngine, vBrothers];
  vs.forEach((fn, i) => {
    const t0 = i === 0 ? -1 : CUE2[i];
    const t1 = i + 1 < vs.length ? CUE2[i + 1] : 99;
    const fin = i === 0 ? 1 : g.p(t, t0, t0 + 0.7, 'inOutSine');
    const fout = i + 1 < vs.length ? 1 - g.p(t, t1, t1 + 0.7, 'inOutSine') : 1;
    const a = fin * (fout < 1 && t >= t1 ? fout : 1);
    if (t < t0 || a <= 0) return;
    // later vignettes always sit above earlier ones, earlier ones fade away only after the new one is in
    const prevHold = i + 1 < vs.length && t >= t1 + 0.7;
    if (prevHold) return;
    g.ctx.save();
    g.ctx.globalAlpha = i + 1 < vs.length && t >= t1 ? 1 : a;
    fn(g, T, t - Math.max(t0, 0));
    g.ctx.restore();
  });
}

// ---------------------------------------------------------------------------------------
// b3 : Kitty Hawk, 17 December 1903
// ---------------------------------------------------------------------------------------

/** The Wright Flyer, 3/4 front view like the famous photo. (x,y) = skids on the rail, k = scale. */
function flyer(g, x, y, k, T, o = {}) {
  const ctx = g.ctx;
  const { spin = true, alpha = 1, bank = 0 } = o;
  const Wd = 560 * k;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.rotate(bank);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // skids
  ctx.strokeStyle = '#3a2c1c'; ctx.lineWidth = 5 * k;
  ctx.beginPath(); ctx.moveTo(-190 * k, 0); ctx.lineTo(190 * k, 0); ctx.moveTo(-120 * k, 0); ctx.lineTo(-120 * k, -30 * k); ctx.moveTo(120 * k, 0); ctx.lineTo(120 * k, -30 * k); ctx.stroke();
  const wing = (yy, th) => {
    const gr = ctx.createLinearGradient(0, yy, 0, yy + th);
    gr.addColorStop(0, '#fbf6e8'); gr.addColorStop(1, '#c9c2ad');
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.moveTo(-Wd / 2, yy + 4 * k); ctx.quadraticCurveTo(0, yy - 14 * k, Wd / 2, yy - 2 * k);
    ctx.lineTo(Wd / 2, yy - 2 * k + th); ctx.quadraticCurveTo(0, yy - 6 * k + th, -Wd / 2, yy + 4 * k + th);
    ctx.closePath(); ctx.fill();
  };
  const yl = -70 * k, yu = -150 * k, th = 14 * k;
  // wires and struts
  ctx.strokeStyle = 'rgba(40,30,22,0.8)'; ctx.lineWidth = 2.4 * k;
  for (let i = -5; i <= 5; i++) { const sx = i * (Wd / 11); ctx.beginPath(); ctx.moveTo(sx, yl); ctx.lineTo(sx, yu + th); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(40,30,22,0.45)'; ctx.lineWidth = 1.2 * k;
  for (let i = -5; i < 5; i++) { const sx = i * (Wd / 11); ctx.beginPath(); ctx.moveTo(sx, yl); ctx.lineTo(sx + Wd / 11, yu + th); ctx.moveTo(sx + Wd / 11, yl); ctx.lineTo(sx, yu + th); ctx.stroke(); }
  wing(yl, th);
  // engine + pilot lying on the lower wing, chains to the two rear props
  ctx.fillStyle = '#1a1612';
  ctx.beginPath(); ctx.ellipse(-6 * k, yl - 6 * k, 56 * k, 12 * k, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-40 * k, yl - 16 * k, 13 * k, 10 * k, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#4a4036'; ctx.fillRect(14 * k, yl - 34 * k, 22 * k, 26 * k);
  ctx.strokeStyle = '#3a342c'; ctx.lineWidth = 3 * k;
  ctx.beginPath(); ctx.moveTo(24 * k, yl - 30 * k); ctx.lineTo(-110 * k, yu + 20 * k); ctx.moveTo(24 * k, yl - 30 * k); ctx.lineTo(120 * k, yu + 20 * k); ctx.stroke();
  wing(yu, th);
  // front elevator (small biplane in front)
  ctx.fillStyle = '#f0e9d4';
  ctx.beginPath(); ctx.ellipse(-8 * k, yl + 34 * k, 78 * k, 8 * k, 0.02, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-8 * k, yl + 8 * k, 78 * k, 7 * k, 0.02, 0, TAU); ctx.fill();
  // two pusher propellers (blurred discs)
  const pa = g.stepped(T, 24) * 17;
  [-112, 112].forEach((px, i) => {
    ctx.save();
    ctx.translate(px * k, yl - 62 * k);
    if (spin) {
      ctx.globalAlpha *= 0.55;
      const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, 36 * k);
      gr.addColorStop(0, 'rgba(210,190,150,0.5)'); gr.addColorStop(1, 'rgba(210,190,150,0.05)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(0, 0, 13 * k, 37 * k, 0, 0, TAU); ctx.fill();
      ctx.globalAlpha *= 1.8;
      ctx.strokeStyle = 'rgba(70,52,36,0.8)'; ctx.lineWidth = 4 * k;
      ctx.beginPath(); ctx.moveTo(0, -36 * k * Math.cos(pa + i)); ctx.lineTo(0, 36 * k * Math.cos(pa + i)); ctx.stroke();
    } else {
      ctx.strokeStyle = '#5b4630'; ctx.lineWidth = 5 * k;
      ctx.beginPath(); ctx.moveTo(0, -34 * k); ctx.lineTo(0, 34 * k); ctx.stroke();
    }
    ctx.restore();
  });
  ctx.restore();
}

function beach(g, T, cold = 1) {
  const ctx = g.ctx;
  L.sky(g, 'c11s01:sky-hawk', [[0, '#6d8fb0'], [0.6, '#b7c9d6'], [0.78, '#e4dccb'], [1, '#e4dccb']]);
  L.clouds(g, T, { y0: 90, y1: 420, count: 6, alpha: 0.42, speed: 16, seed: 's01-hawk', color: '#f4f6f8' });
  const land = g.layer('c11s01:hawk-land', 1920, 460, (c) => {
    c.fillStyle = '#5f7f93'; c.fillRect(0, 0, 1920, 40);                                   // sea strip
    c.fillStyle = 'rgba(255,255,255,0.35)'; for (let i = 0; i < 40; i++) c.fillRect((i * 97) % 1900, 10 + (i % 4) * 8, 40 + (i % 5) * 14, 2);
    const gr = c.createLinearGradient(0, 40, 0, 460);
    gr.addColorStop(0, '#dccfae'); gr.addColorStop(1, '#bba97e');
    c.fillStyle = gr;
    c.beginPath(); c.moveTo(0, 90);
    for (let x = 0; x <= 1920; x += 60) c.lineTo(x, 70 + Math.sin(x / 260) * 22 + Math.sin(x / 90) * 7);
    c.lineTo(1920, 460); c.lineTo(0, 460); c.closePath(); c.fill();
    c.fillStyle = 'rgba(120,100,64,0.18)';
    for (let i = 0; i < 90; i++) c.fillRect((i * 211) % 1900, 130 + (i * 53) % 320, 30 + (i % 7) * 12, 3);
  });
  ctx.drawImage(land, 0, 640);
  // blown sand
  g.fx.particles({ seed: 'hawk-sand', count: 70, t: T, origin: { x: 1000, y: 760 }, originSpread: 900, speed: [160, 320], angle: [-0.12, 0.12], life: [1.5, 3], size: [1, 2.4], colors: ['#f0e2bc', '#d8c89c'], loop: true, shape: 'dot', alpha: 0.55, blend: 'source-over' });
}

function b3(g, t) {
  const T = g.time;
  beach(g, T);
  const ctx = g.ctx;
  const GY = 770, K = 1.5, CLIMB = 150;
  // wooden rail
  ctx.fillStyle = '#7a5d3a'; ctx.fillRect(-20, GY + 4, 980, 8);
  ctx.fillStyle = '#4e3a22'; for (let i = 0; i < 16; i++) ctx.fillRect(10 + i * 62, GY + 12, 7, 12);
  // flight path: sits, runs along the rail (5.2 s -> lift-off), flies 12 s, lands
  const t0 = CUE3[1];
  const fly = L.seg(t, t0, t0 + 12);
  const run = g.p(t, 5.2, t0, 'inQuad');
  let x = 450 + 220 * run, y = GY, bank = 0;
  if (t >= t0) {
    x = 670 + 760 * g.ease.inOutQuad(fly);
    const climb = Math.sin(Math.min(1, fly) * Math.PI);
    y = GY - CLIMB * Math.pow(climb, 0.7) - (fly < 1 ? 8 * Math.sin(T * 1.3) : 0);
    bank = fly < 1 ? Math.sin(T * 1.7) * 0.012 - 0.03 * (1 - climb) : 0;
  }
  const hgt = Math.max(0, (GY - y) / CLIMB);
  L.shadow(g, x, GY + 14, 880 * (1 - 0.12 * hgt), 0.38 - 0.18 * hgt);
  // the running brother beside the rail, the observer on the right (people are about 1.8 m = 110 px here)
  if (t < t0 + 1.2) {
    const rp = g.p(t, 6.2, t0 + 0.5, 'inQuad');
    L.person(g, 330 + 420 * rp, GY + 50, 118, { color: '#14110e', rim: 'rgba(255,240,210,0.5)', walk: t > 6.2 && t < t0 + 0.6, t: g.stepped(T, 10) * 1.6, arms: 'up', cap: true });
  }
  L.person(g, 1790, GY + 62, 118, { color: '#14110e', rim: 'rgba(255,240,210,0.5)', arms: 'down', cap: true, dir: -1, t: T });
  flyer(g, x, y, K, T, { spin: t > 4.4 });
  // props whip up sand just before lift-off
  g.fx.particles({ seed: 'hawk-run', count: 36, t: t - 6.5, origin: { x: x - 220, y: GY + 6 }, originSpread: 40, speed: [60, 190], angle: [Math.PI * 1.05, Math.PI * 1.6], life: [0.8, 1.6], size: [2, 4], colors: ['#eadcb8', '#d6c79a'], shape: 'dot', blend: 'source-over', alpha: 0.7 * (t < t0 ? 1 : 0.4) });
  g.text.era('Kitty Hawk', g.p(t, 0.3, 1.4) * (1 - g.p(t, 5.2, 6.2)), { sub: '17 tháng 12 năm 1903 · lạnh và nhiều gió' });
  // the counter 1..12 s
  const c = Math.max(1, Math.min(12, Math.floor(t - t0) + 1));
  if (t >= t0) {
    L.chip(g, `${c} giây`, 960, 170, { size: 72, alpha: g.p(t, t0, t0 + 0.4), border: '#ffe2a8', color: '#fff6dc' });
    L.chip(g, 'ông Orville lái', 960, 262, { size: 36, alpha: g.p(t, CUE3[2], CUE3[2] + 1), border: '#9fd8ff' });
    g.fx.glow(x, y - 120, 300, '#fff2cc', 0.1);
  }
  // the real photo
  const pIn = g.p(t, CUE3[3], CUE3[3] + 1.3, 'outCubic');
  if (pIn > 0) L.photoCard(g, 'wright', 1650 + (1 - pIn) * 520, 300, 480, { rot: 0.02, caption: 'Bức ảnh thật, năm 1903', alpha: pIn });
  L.chip(g, 'Wilbur bay gần 1 phút', 560, 380, { size: 38, alpha: g.p(t, CUE3[4], CUE3[4] + 1.0), border: '#ffe2a8' });
}

// ---------------------------------------------------------------------------------------
// b4 : 37 m versus a wingspan of 60 m
// ---------------------------------------------------------------------------------------

/** Passenger jet seen from the FRONT (so the whole wingspan is visible). (cx, cy) = fuselage centre. */
function jetFront(g, cx, cy, ppm, a = 1) {
  const ctx = g.ctx;
  const span = 60 * ppm, half = span / 2;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.lineJoin = 'round';
  // tail fin and stabiliser behind the fuselage
  ctx.fillStyle = '#b9c4cf';
  ctx.beginPath(); ctx.moveTo(cx - 7, cy - 30); ctx.lineTo(cx - 5, cy - 19 * ppm); ctx.lineTo(cx + 5, cy - 19 * ppm); ctx.lineTo(cx + 7, cy - 30); ctx.closePath(); ctx.fill();
  ctx.fillRect(cx - 11 * ppm, cy - 8 * ppm, 22 * ppm, 7);
  // wings with a gentle dihedral
  const wg = ctx.createLinearGradient(0, cy, 0, cy + 28);
  wg.addColorStop(0, '#f2f5f8'); wg.addColorStop(1, '#aeb9c4');
  ctx.fillStyle = wg;
  ctx.beginPath();
  ctx.moveTo(cx - 40, cy + 22); ctx.lineTo(cx - half, cy - 22); ctx.lineTo(cx - half + 8, cy - 14); ctx.lineTo(cx - 40, cy + 44);
  ctx.lineTo(cx + 40, cy + 44); ctx.lineTo(cx + half - 8, cy - 14); ctx.lineTo(cx + half, cy - 22); ctx.lineTo(cx + 40, cy + 22);
  ctx.closePath(); ctx.fill();
  // four engines
  [-9.2, -17.6, 9.2, 17.6].forEach((m) => {
    const ex = cx + m * ppm, ey = cy + 40 - Math.abs(m) * 0.9;
    const eg = ctx.createRadialGradient(ex - 6, ey - 6, 2, ex, ey, 30);
    eg.addColorStop(0, '#f6f8fa'); eg.addColorStop(1, '#8e99a4');
    ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(ex, ey + 14, 26, 0, TAU); ctx.fill();
    ctx.fillStyle = '#2a3036'; ctx.beginPath(); ctx.arc(ex, ey + 14, 15, 0, TAU); ctx.fill();
  });
  // fuselage
  const fg = ctx.createRadialGradient(cx - 14, cy - 18, 10, cx, cy, 64);
  ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 18;
  fg.addColorStop(0, '#ffffff'); fg.addColorStop(1, '#a9b4bf');
  ctx.fillStyle = fg; ctx.beginPath(); ctx.ellipse(cx, cy + 6, 6 * ppm, 6.4 * ppm, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#1c2a38';
  ctx.beginPath(); ctx.moveTo(cx - 40, cy - 8); ctx.lineTo(cx - 14, cy - 22); ctx.lineTo(cx + 14, cy - 22); ctx.lineTo(cx + 40, cy - 8); ctx.lineTo(cx + 24, cy + 2); ctx.lineTo(cx - 24, cy + 2); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function b4(g, t) {
  const T = g.time;
  beach(g, T + 40);
  const ctx = g.ctx;
  const PPM = 20, GY = 690;
  const cxm = 960;
  const x0 = cxm - 370, x1 = cxm + 370;
  const KF = 0.3 * (12.3 / 5.6);                    // Flyer wingspan 12,3 m at 20 px/m
  // the first flight: a line along the sand with a tiny Flyer at its start and its ghost at its end
  const kLine = g.p(t, 0.5, 2.8, 'inOutCubic');
  flyer(g, x0, GY + 4, KF, T, { spin: false });
  const fx = x0 + (x1 - x0) * kLine;
  L.dimension(g, x0, GY + 40, fx, GY + 40, '', kLine);
  if (kLine > 0.02) {
    g.fx.glow(fx, GY + 40, 40, '#ffe2a8', 0.5);
    if (kLine < 1) flyer(g, fx, GY - 40, KF, T, { spin: true, alpha: 0.9 });
  }
  if (kLine >= 1) flyer(g, x1, GY + 4, KF, T, { spin: false, alpha: 0.5 });
  L.chip(g, 'khoảng 37 m', cxm, GY + 100, { size: 40, alpha: g.p(t, 2.0, 3.0), border: '#ffe2a8', color: '#fff2cc' });
  // the child (1,2 m = 24 px) for scale
  L.child(g, x1 + 70, GY + 14, 30, { color: '#171b25', t: T });
  L.chip(g, 'em', x1 + 70, GY + 56, { size: 26, alpha: g.p(t, CUE4[1], CUE4[1] + 1), border: '#9fd8ff' });
  // the jet drops in
  const kj = g.p(t, CUE4[1] + 0.1, CUE4[1] + 2.2, 'outCubic');
  if (kj > 0) {
    const cy = 400 - 420 * (1 - kj);
    jetFront(g, cxm, cy, PPM, Math.min(1, kj * 2));
    const half = 30 * PPM;
    const gk = g.p(t, CUE4[1] + 2.0, CUE4[1] + 3.4);
    ctx.save();
    ctx.setLineDash([10, 10]); ctx.lineWidth = 3;
    [cxm - half, cxm + half].forEach((gx) => { ctx.strokeStyle = `rgba(255,226,168,${0.75 * gk})`; ctx.beginPath(); ctx.moveTo(gx, cy - 20); ctx.lineTo(gx, GY + 50); ctx.stroke(); });
    [x0, x1].forEach((gx) => { ctx.strokeStyle = `rgba(159,216,255,${0.7 * gk})`; ctx.beginPath(); ctx.moveTo(gx, cy + 140); ctx.lineTo(gx, GY + 50); ctx.stroke(); });
    ctx.restore();
    L.dimension(g, cxm - half, cy - 170, cxm + half, cy - 170, 'sải cánh khoảng 60 m', gk, '#bfe4ff', { size: 38, dy: -34 });
    L.chip(g, 'máy bay chở khách lớn', cxm, cy + 172, { size: 34, alpha: gk, border: '#ffe2a8' });
  }
  // the wow
  const w = g.p(t, CUE4[2], CUE4[2] + 1.0);
  if (w > 0) {
    L.chip(g, 'Ngắn hơn cả sải cánh!', cxm, 96, { size: 52, alpha: w, border: '#ffb347', color: '#fff6dc' });
    g.fx.particles({ seed: 'b4-wow', count: 70, t: t - CUE4[3], origin: { x: cxm, y: 96 }, originSpread: 330, speed: [20, 80], life: [1.4, 2.6], size: [2, 4], colors: ['#fff6d0', '#ffe2a8', '#9fd8ff'], shape: 'glow', fade: 'inout', alpha: 0.8 * w });
  }
}

// ---------------------------------------------------------------------------------------
// b5 : planes cross oceans and connect the world
// ---------------------------------------------------------------------------------------

const LANDS = [
  [[170, 260], [420, 230], [560, 300], [520, 400], [430, 450], [390, 520], [300, 480], [230, 380]],          // North America
  [[420, 540], [520, 540], [560, 640], [500, 780], [450, 720], [410, 620]],                                  // South America
  [[880, 260], [1020, 230], [1090, 290], [1040, 350], [930, 360], [870, 320]],                               // Europe
  [[900, 400], [1040, 380], [1110, 470], [1070, 620], [990, 700], [930, 600], [880, 480]],                   // Africa
  [[1100, 250], [1400, 230], [1700, 300], [1740, 400], [1600, 470], [1480, 520], [1380, 440], [1260, 420], [1150, 360]],   // Asia
  [[1520, 620], [1680, 600], [1720, 700], [1600, 740], [1500, 700]],                                         // Australia
];
const CITIES = [[330, 330, 'a'], [870, 300, 'b'], [560, 350, 'c'], [1000, 320, 'd'], [1000, 520, 'e'], [1300, 330, 'f'], [1500, 480, 'g'], [1640, 330, 'h'], [470, 620, 'i'], [1600, 680, 'j'], [950, 640, 'k'], [250, 400, 'l']];
const VN = [[0.55, 0], [0.78, 0.04], [0.7, 0.12], [0.55, 0.15], [0.42, 0.2], [0.5, 0.3], [0.62, 0.36], [0.5, 0.44], [0.42, 0.52], [0.52, 0.6], [0.5, 0.7], [0.42, 0.8], [0.32, 0.92], [0.18, 0.98], [0.16, 0.88], [0.26, 0.78], [0.28, 0.68], [0.22, 0.56], [0.14, 0.46], [0.1, 0.36], [0.2, 0.3], [0.12, 0.22], [0.22, 0.12], [0.4, 0.05]];

function worldMap(g, cool = 0) {
  const cv = g.layer('c11s01:world', 1920, 1080, (c) => {
    const sea = c.createLinearGradient(0, 0, 0, 1080);
    sea.addColorStop(0, '#103a5e'); sea.addColorStop(1, '#0a2640');
    c.fillStyle = sea; c.fillRect(0, 0, 1920, 1080);
    c.strokeStyle = 'rgba(160,200,235,0.1)'; c.lineWidth = 2;
    for (let x = 0; x < 1920; x += 120) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 1080); c.stroke(); }
    for (let y = 0; y < 1080; y += 120) { c.beginPath(); c.moveTo(0, y); c.lineTo(1920, y); c.stroke(); }
    LANDS.forEach((poly) => {
      c.beginPath();                                    // rugged coast: each edge split in 5 with a seeded wobble
      const n = poly.length, rj = rng('s01-coast' + n + poly[0][0]);
      for (let i = 0; i < n; i++) {
        const q = poly[i], r2 = poly[(i + 1) % n];
        for (let k = 0; k < 5; k++) {
          const u = k / 5, nx = -(r2[1] - q[1]), ny = r2[0] - q[0], nl = Math.hypot(nx, ny) || 1;
          const j = k === 0 ? 0 : (rj() - 0.5) * 26;
          const x = q[0] + (r2[0] - q[0]) * u + (nx / nl) * j, y = q[1] + (r2[1] - q[1]) * u + (ny / nl) * j;
          if (i === 0 && k === 0) c.moveTo(x, y); else c.lineTo(x, y);
        }
      }
      c.closePath();
      c.fillStyle = '#d2bf90'; c.fill();
      c.strokeStyle = 'rgba(255,240,200,0.5)'; c.lineWidth = 3; c.lineJoin = 'round'; c.stroke();
    });
  });
  g.ctx.drawImage(cv, 0, 0);
  if (cool > 0) L.wash(g, '#2c3646', 0.5 * cool);
}

function planeIcon(ctx, x, y, s, ang, col = '#fff6dc') {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s, s);
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.ellipse(0, 0, 22, 5.5, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(-14, -26); ctx.lineTo(-6, -26); ctx.lineTo(8, 0); ctx.lineTo(-6, 26); ctx.lineTo(-14, 26); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(-26, -10); ctx.lineTo(-22, -10); ctx.lineTo(-14, 0); ctx.lineTo(-22, 10); ctx.lineTo(-26, 10); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function arcPt(a, b, u, lift = 0.22) {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 - Math.hypot(b[0] - a[0], b[1] - a[1]) * lift;
  const x = (1 - u) * (1 - u) * a[0] + 2 * (1 - u) * u * mx + u * u * b[0];
  const y = (1 - u) * (1 - u) * a[1] + 2 * (1 - u) * u * my + u * u * b[1];
  const dx = 2 * (1 - u) * (mx - a[0]) + 2 * u * (b[0] - mx), dy = 2 * (1 - u) * (my - a[1]) + 2 * u * (b[1] - my);
  return { x, y, ang: Math.atan2(dy, dx) };
}

function route(g, a, b, u, col = 'rgba(255,226,168,0.75)', lift = 0.22, plane = true) {
  if (u <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.setLineDash([4, 10]); ctx.lineCap = 'round';
  ctx.beginPath();
  const n = 28;
  for (let i = 0; i <= n * u; i++) { const p = arcPt(a, b, i / n, lift); if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); }
  ctx.stroke();
  ctx.restore();
  if (plane && u < 1) { const p = arcPt(a, b, u, lift); planeIcon(ctx, p.x, p.y, 0.9, p.ang); }
}

function b5(g, t) {
  const T = g.time;
  const ctx = g.ctx;
  worldMap(g, 0);
  // A: the Atlantic, 1919
  const kA = g.p(t, 0.8, 5.6, 'inOutSine');
  const A = [330, 330], B = [870, 300];
  const aFade = 1 - g.p(t, CUE5[1] + 0.2, CUE5[1] + 1.0) * 0.8;
  ctx.save(); ctx.globalAlpha = aFade;
  route(g, A, B, kA, 'rgba(255,226,168,0.85)', 0.16);
  g.fx.glow(A[0], A[1], 28, '#ffe2a8', 0.9); g.fx.glow(B[0], B[1], 28, '#ffe2a8', 0.9 * g.p(t, 5.0, 5.6));
  ctx.restore();
  L.chip(g, 'Đại Tây Dương', 610, 470, { size: 34, alpha: g.p(t, 0.6, 1.6) * aFade, border: '#9fd8ff' });
  L.chip(g, '1919', 610, 200, { size: 56, alpha: g.p(t, 3.2, 4.2) * aFade, border: '#ffb347', color: '#fff6dc' });
  // B: Hà Nội - TP. Hồ Chí Minh
  const kB = g.p(t, CUE5[1], CUE5[1] + 1.0, 'outCubic');
  if (kB > 0) {
    const cx = 1400, top = 150, hgt = 640, wd = 360;
    const px = (u) => cx - wd / 2 + u[0] * wd, py = (u) => top + u[1] * hgt;
    ctx.save();
    ctx.globalAlpha = kB;
    L.rr(ctx, cx - 300, top - 40, 600, hgt + 80, 26);
    ctx.fillStyle = 'rgba(6,16,30,0.82)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,226,168,0.6)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); VN.forEach((u, i) => (i ? ctx.lineTo(px(u), py(u)) : ctx.moveTo(px(u), py(u)))); ctx.closePath();
    ctx.fillStyle = '#d2bf90'; ctx.fill(); ctx.strokeStyle = 'rgba(255,240,200,0.6)'; ctx.lineWidth = 3; ctx.stroke();
    const hn = [px([0.45, 0.07]), py([0.45, 0.07])], hcm = [px([0.3, 0.9]), py([0.3, 0.9])];
    const fly = g.p(t, CUE5[1] + 2.0, CUE5[1] + 3.4, 'inOutSine');
    ctx.strokeStyle = 'rgba(255,240,210,0.7)'; ctx.setLineDash([6, 10]); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(hn[0], hn[1]); ctx.lineTo(hn[0] + (hcm[0] - hn[0]) * fly, hn[1] + (hcm[1] - hn[1]) * fly); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#ffe2a8'; [hn, hcm].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 10, 0, TAU); ctx.fill(); });
    ctx.restore();
    g.fx.glow(hn[0], hn[1], 60, '#ffe2a8', 0.5 * kB);
    if (fly > 0 && fly < 1) planeIcon(ctx, hn[0] + (hcm[0] - hn[0]) * fly, hn[1] + (hcm[1] - hn[1]) * fly, 0.9, Math.atan2(hcm[1] - hn[1], hcm[0] - hn[0]), '#fff6dc');
    else if (fly >= 1) planeIcon(ctx, hcm[0] - 4, hcm[1] - 4, 0.9, Math.PI / 2 + 0.4, '#fff6dc');
    L.chip(g, 'Hà Nội', hn[0] + 130, hn[1] + 6, { size: 30, alpha: kB, border: '#ffe2a8' });
    L.chip(g, 'Thành phố Hồ Chí Minh', hcm[0] + 192, hcm[1] + 6, { size: 26, alpha: kB, border: '#ffe2a8' });
    // walking: the little walker covers a tiny part of the way while the plane has arrived
    const wk = g.p(t, CUE5[1] + 3.4, CUE5[1] + 5.4, 'outQuad') * 0.07;
    const wxp = hn[0] + (hcm[0] - hn[0]) * wk, wyp = hn[1] + (hcm[1] - hn[1]) * wk;
    L.person(g, wxp + 18, wyp + 18, 70, { color: '#0e1118', rim: 'rgba(255,226,168,0.9)', walk: true, t: g.stepped(T, 8) * 1.2, kid: false, alpha: g.p(t, CUE5[1] + 3.2, CUE5[1] + 4.0) });
    L.chip(g, 'bay khoảng 2 giờ', 1520, 410, { size: 36, alpha: kB * g.p(t, CUE5[1] + 2.4, CUE5[1] + 3.4), border: '#ffb347', color: '#fff6dc' });
    L.chip(g, 'đi bộ hơn một tháng', 1520, 520, { size: 36, alpha: kB * g.p(t, CUE5[1] + 4.2, CUE5[1] + 5.2), border: '#9fd8ff', color: '#e6f4ff' });
  }
}

// ---------------------------------------------------------------------------------------

export default {
  id: 'c11s01',
  images: { leo: 'c11/leonardo_sketch', mont: 'c11/montgolfier', wright: 'c11/wright_flyer' },
  ambient: { name: 'wind', vol: 0.22 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Xem khinh khí cầu chở cừu bay', hotspot: { x: 1100, y: 300 },
      sfx: [{ at: 0.5, name: 'chirp', opts: { vol: 0.3 } }, { at: CUE1[1] + 0.3, name: 'sparkle', opts: { vol: 0.25 } }, { at: CUE1[2] + 0.4, name: 'whoosh', opts: { vol: 0.3 } },
        { at: CUE1[2] + 2.8, name: 'pop', opts: { vol: 0.35, pitch: 1.2 } }, { at: CUE1[2] + 3.5, name: 'pop', opts: { vol: 0.35, pitch: 1.0 } }, { at: CUE1[2] + 4.2, name: 'pop', opts: { vol: 0.35, pitch: 0.85 } },
        { at: CUE1[3] + 0.6, name: 'chime', opts: { vol: 0.3 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Xem hai anh em nhà Wright', hotspot: { x: 700, y: 760 },
      sfx: [{ at: 1.0, name: 'pop', opts: { vol: 0.35 } }, { at: CUE2[1] + 0.2, name: 'wind', opts: { vol: 0.3, dur: 4 } }, { at: CUE2[2] + 0.2, name: 'hum', opts: { vol: 0.22, dur: 4, pitch: 0.7 } },
        ...[0, 1, 2, 3].map((i) => ({ at: CUE2[3] + 0.5 + i * 0.5, name: 'pop', opts: { vol: 0.3, pitch: 1 + i * 0.1 } })), { at: CUE2[4] + 0.3, name: 'chime', opts: { vol: 0.3 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Xem chiếc Flyer rời mặt đất', hotspot: { x: 1500, y: 500 },
      sfx: [{ at: 4.6, name: 'hum', opts: { vol: 0.35, dur: 8, pitch: 0.9 } }, { at: CUE3[1], name: 'whoosh', opts: { vol: 0.4 } }, { at: CUE3[3] + 0.3, name: 'chime', opts: { vol: 0.35 } },
        { at: CUE3[1] + 12, name: 'thud', opts: { size: 'small', vol: 0.35 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Xem chuyến bay đầu dài bao nhiêu', hotspot: { x: 500, y: 800 },
      sfx: [{ at: CUE4[1] + 0.2, name: 'whoosh', opts: { vol: 0.35 } }, { at: CUE4[1] + 2.3, name: 'chime', opts: { vol: 0.25 } }, { at: CUE4[3] + 0.3, name: 'sparkle', opts: { vol: 0.4 } }] },
    { id: 'b5', duration: DUR[4], hint: 'Xem máy bay vượt Đại Tây Dương', hotspot: { x: 1650, y: 300 },
      sfx: [{ at: 1.0, name: 'whoosh', opts: { vol: 0.3 } }, { at: CUE5[1] + 2.0, name: 'whoosh', opts: { vol: 0.25, pitch: 1.3 } }, { at: CUE5[1] + 4.4, name: 'chime', opts: { vol: 0.25, pitch: 0.8 } }] },
    { id: 'b6', duration: DUR[5], hint: 'Xem lại cả chương nhỏ', hotspot: { x: 300, y: 780 }, recap: { title: 'Tóm tắt' }, sfx: L.recapSfx(5, DUR[5]) },
  ],

  render(g, b, t) {
    if (b < 0) { intro(g, t); return; }
    [b1, b2, b3, b4, b5][Math.min(b, 4)](g, t);
  },
};
