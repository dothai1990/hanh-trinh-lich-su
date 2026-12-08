/**
 * scenes/c05/_explore_wp2.js — helpers private to the chapter-5 explore scenes of work package WP2
 *                              (c05s01x1 Herrerasaurus, c05s01x2 Coelophysis, c05s01x3 Pangea puzzle).
 *
 * Role:      what the three explores share and `_lib.js` does not have: the pale "Valley of the Moon"
 *            badlands (Ischigualasto), a goat-herder and goats, a small code-drawn theropod silhouette
 *            (Eoraptor), a protruding fossil bone, a clock, a theropod skeleton builder (Herrerasaurus
 *            and Coelophysis bone tables in image-normalised coordinates, drawn bone by bone, solid or
 *            as hollow "x-ray" tubes), a measuring ruler and the explore era plate.
 * Inputs:    the render API `g` (spec §3.2); chapter helpers are imported READ-ONLY from ./_lib.js
 *            (re-exported as `L`). All coordinates are logical 1920x1080 px, times in seconds.
 * Outputs:   draw on g.ctx; table builders return plain data. No state is kept.
 * Invariants: pure and deterministic (seeded rng only, no clock, no DOM); every draw saves + restores
 *            the ctx state it changes; static scenery is baked once through g.layer (L.bake).
 * Failure:   alpha <= 0 or size <= 0 draws nothing; unknown keys fall back to defaults.
 */
import * as L from './_lib.js';
import { rng } from '../../js/core/rng.js';

export { L };
export const TAU = Math.PI * 2;
export const W = 1920, H = 1080;
export const FONT = L.FONT;

/** Fade window: 0 -> 1 between a0..a1, 1 -> 0 between b0..b1 (b0 omitted = never fades out). */
export const win = (g, t, a0, a1, b0 = 1e9, b1 = 1e9 + 1) => g.p(t, a0, a1) * (1 - g.p(t, b0, b1));
export const clamp01 = (x) => Math.max(0, Math.min(1, x));
/** Explore era plate "Khám phá · <topic>". */
export const plate = (g, topic, sub, a) => g.text.era('Khám phá · ' + topic, a, { sub });

// ---------------------------------------------------------------------------------------
// Ischigualasto badlands ("Thung lũng Mặt Trăng")
// ---------------------------------------------------------------------------------------
export const ISH = { top: '#26355a', mid: '#8a90b0', low: '#e6d2c0', haze: '#dcc5b8', sun: '#f4f0e8', far: '#9b8a98' };

/** A rock "mushroom" (hoodoo): wide base, narrow banded neck, irregular balanced cap. */
function mushroom(c, x, baseY, h, w, seed) {
  const r = rng(seed + x);
  const capH = h * 0.24;
  const neckY = baseY - h + capH * 0.9;
  const prof = (u) => w * (0.17 + 0.36 * Math.pow(1 - u, 2.6) + 0.04 * Math.sin(u * 11 + r() * 0.4));   // half width, u 0 (ground) .. 1 (neck top)
  const L = [], R = [];
  for (let i = 0; i <= 14; i++) { const u = i / 14; const y = baseY - (baseY - neckY) * u; L.push([x - prof(u) * (0.92 + 0.16 * r()), y]); R.push([x + prof(u) * (0.92 + 0.16 * r()), y]); }
  c.save();
  c.beginPath();
  L.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py)));
  [...R].reverse().forEach(([px, py]) => c.lineTo(px, py));
  c.closePath();
  c.clip();
  const bands = ['#c4b3ac', '#b0705f', '#cdbfb8', '#9a6153', '#bfa9a2', '#a96d5d'];
  let y = baseY;
  for (let i = 0; y > neckY - 4; i++) {
    const bh = 10 + r() * 26;
    c.fillStyle = bands[i % bands.length];
    c.fillRect(x - w, y - bh, w * 2, bh + 1);
    y -= bh;
  }
  const sh = c.createLinearGradient(x - w * 0.4, 0, x + w * 0.4, 0);
  sh.addColorStop(0, 'rgba(255,240,230,0.12)'); sh.addColorStop(0.55, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(30,12,28,0.5)');
  c.fillStyle = sh; c.fillRect(x - w, neckY, w * 2, baseY - neckY);
  const fog = c.createLinearGradient(0, neckY, 0, baseY);
  fog.addColorStop(0, 'rgba(230,205,195,0)'); fog.addColorStop(1, 'rgba(230,205,195,0.45)');
  c.fillStyle = fog; c.fillRect(x - w, neckY, w * 2, baseY - neckY);
  c.restore();
  // cap: lumpy flat-bottomed boulder
  const cy = baseY - h + capH * 0.5;
  c.beginPath();
  c.moveTo(x - w * 0.5, cy + capH * 0.35);
  c.quadraticCurveTo(x - w * 0.62, cy - capH * 0.1, x - w * 0.3, cy - capH * 0.42);
  c.quadraticCurveTo(x - w * 0.05, cy - capH * (0.62 + 0.1 * r()), x + w * 0.2, cy - capH * 0.4);
  c.quadraticCurveTo(x + w * 0.6, cy - capH * 0.2, x + w * 0.52, cy + capH * 0.35);
  c.quadraticCurveTo(x, cy + capH * 0.6, x - w * 0.5, cy + capH * 0.35);
  c.closePath();
  const gr = c.createLinearGradient(0, cy - capH * 0.6, 0, cy + capH * 0.6);
  gr.addColorStop(0, '#d9ccc8'); gr.addColorStop(0.6, '#a58f90'); gr.addColorStop(1, '#6f5b62');
  c.fillStyle = gr; c.fill();
  c.fillStyle = 'rgba(40,20,34,0.3)';
  c.beginPath(); c.ellipse(x + w * 0.2, cy + capH * 0.38, w * 0.38, capH * 0.2, 0, 0, Math.PI); c.fill();
}

/**
 * Pale, red-and-grey badlands. Returns draw steps like L.envTriassic: {pal, sky(), far(), mid(), ground(), near()}.
 * cam = L.pan(...) parallax offset.
 */
export function badlands(g, cam, T, o = {}) {
  const pal = o.pal || ISH;
  const far = L.bake(g, 'ish-far', 360, 480, (c) => {
    L.ridge(c, 'ish-hills', { base: 700, amp: 150, color: '#8d8a9e', fade: '#d4bcb8', freq: 0.4, jag: 6 });
    L.mesa(c, 380, 740, 420, 190, { seed: 'ish-m1', colors: ['#a06a62', '#c89a88', '#7e4e4a'], haze: '#e4cdc0' });
    L.mesa(c, 1180, 742, 600, 230, { seed: 'ish-m2', colors: ['#a97a6c', '#d2ab98', '#86584e'], haze: '#e4cdc0' });
    L.mesa(c, 1760, 740, 340, 140, { seed: 'ish-m3', colors: ['#a06a62', '#c89a88', '#7e4e4a'], haze: '#e4cdc0' });
    L.ridge(c, 'ish-dune', { base: 770, amp: 44, color: '#c99a88', fade: '#dcbaa8', freq: 0.8 });
  });
  const mid = L.bake(g, 'ish-mid', 540, 400, (c) => {
    const r = rng('ish-mid');
    [[230, 230, 150], [640, 190, 130], [1130, 270, 170], [1600, 210, 140], [1840, 160, 110]].forEach(([x, h, w], i) => mushroom(c, x + r() * 30, 800 + r() * 10, h, w, 'mu' + i));
    for (let i = 0; i < 11; i++) L.rock(c, 90 + i * 180 + r() * 100, 812 + r() * 16, 50 + r() * 80, 24 + r() * 36, i % 2 ? '#a07868' : '#8f6a60', 'ir' + i);
  });
  const ground = L.bake(g, 'ish-ground', 700, 460, (c) => {
    L.groundBase(c, { y0: 790, top: '#c79a86', bottom: '#8a5a4e', seed: 'ish-g', count: 1000, speck: ['rgba(70,40,40,.35)', 'rgba(240,220,210,.35)', 'rgba(120,70,60,.4)'], patches: [{ color: '#d9b8a8', alpha: 0.3, n: 14 }, { color: '#7a4a42', alpha: 0.28, n: 12 }] });
    const r = rng('ish-crack');
    c.strokeStyle = 'rgba(70,35,35,0.34)'; c.lineWidth = 2.2;
    for (let i = 0; i < 50; i++) {
      const x = r() * W, y = 900 + r() * 190, k = (y - 790) / 300;
      c.beginPath(); c.moveTo(x, y);
      let px = x, py = y;
      for (let j = 0; j < 3; j++) { px += (r() - 0.5) * 70 * k; py += (r() - 0.3) * 22 * k; c.lineTo(px, py); }
      c.stroke();
    }
    L.rock(c, 220, 1010, 160, 70, '#9a6e60', 'ig1');
    L.rock(c, 1650, 1030, 200, 90, '#8a6054', 'ig2');
  });
  return {
    pal,
    sky() {
      L.drawSky(g, pal, { horizon: 770 });
      L.sun(g, 1500, 250, 64, pal, 1);
      L.clouds(g, T, { y0: 120, y1: 330, count: 4, color: '#f0e6f0', alpha: 0.22, speed: 3, seed: 'ish-c' });
    },
    far() { L.put(g, far, cam, 0.25); L.mist(g, T, { y: 745, h: 90, color: pal.haze, alpha: 0.45, count: 6, seed: 'ish-m' }); },
    mid() { L.put(g, mid, cam, 0.6); },
    ground() { L.put(g, ground, cam, 1); },
    near() {
      const ctx = g.ctx;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 4; i++) L.blob(ctx, 300 + i * 480 + 60 * Math.sin(T * 0.3 + i), 800 + 18 * Math.sin(T * 0.9 + i * 2), 380, 36, '#f0dcd0', 0.06);
      ctx.restore();
    },
  };
}

// ---------------------------------------------------------------------------------------
// herder, goats, small theropod, bone, clock, ruler
// ---------------------------------------------------------------------------------------

/** Goat-herder silhouette (wide hat, staff). y = ground, h = height px, ph = walk phase (cycles). */
export function herder(g, x, y, h, ph, walking = true, o = {}) {
  const { color = '#1a1310', rim = 'rgba(255,220,180,0.7)', facing = 1, alpha = 1 } = o;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.scale(facing * h / 100, h / 100);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const sw = walking ? Math.sin(ph * TAU) : 0;
  const draw = (col, grow) => {
    ctx.strokeStyle = col; ctx.fillStyle = col;
    ctx.lineWidth = 7 + grow;
    ctx.beginPath(); ctx.moveTo(-3, -44); ctx.lineTo(-3 + sw * 11, -3); ctx.moveTo(3, -44); ctx.lineTo(3 - sw * 11, -3); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-10, -72); ctx.quadraticCurveTo(-12, -58, -10, -42); ctx.lineTo(10, -42); ctx.quadraticCurveTo(12, -58, 10, -72); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 5 + grow;
    ctx.beginPath(); ctx.moveTo(-9, -70); ctx.lineTo(-13 - sw * 3, -50); ctx.moveTo(9, -70); ctx.lineTo(20, -52); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -81, 8 + grow * 0.4, 9 + grow * 0.4, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -88, 17 + grow * 0.5, 3.4 + grow * 0.3, 0, 0, TAU); ctx.fill();     // hat brim
    ctx.beginPath(); ctx.ellipse(0, -91, 8 + grow * 0.3, 5 + grow * 0.3, 0, Math.PI, TAU); ctx.fill();
    ctx.lineWidth = 3 + grow * 0.5;
    ctx.beginPath(); ctx.moveTo(20, -52); ctx.lineTo(26, 0); ctx.stroke();                                // staff
  };
  draw(rim, 2.4);
  draw(color, 0);
  ctx.restore();
}

/** Goat silhouette, len px long, y = ground, ph walk phase (cycles). */
export function goat(g, x, y, len, ph, o = {}) {
  const { color = '#2a201b', facing = 1, alpha = 1, head = 0 } = o;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.scale(facing * len / 100, len / 100);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.fillStyle = color; ctx.strokeStyle = color;
  const sw = Math.sin(ph * TAU);
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(-26, -28); ctx.lineTo(-26 + sw * 9, -2);
  ctx.moveTo(-16, -28); ctx.lineTo(-16 - sw * 9, -2);
  ctx.moveTo(20, -28); ctx.lineTo(20 - sw * 9, -2);
  ctx.moveTo(30, -28); ctx.lineTo(30 + sw * 9, -2);
  ctx.stroke();
  ctx.beginPath(); ctx.ellipse(2, -40, 38, 17, 0, 0, TAU); ctx.fill();
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(32, -46); ctx.lineTo(46, -62 + head * 14); ctx.stroke();                     // neck
  ctx.beginPath(); ctx.ellipse(52, -64 + head * 14, 11, 7.5, 0.25, 0, TAU); ctx.fill();                   // head
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(48, -70 + head * 14); ctx.quadraticCurveTo(44, -86 + head * 14, 36, -88 + head * 14); ctx.stroke();   // horn
  ctx.beginPath(); ctx.moveTo(-34, -48); ctx.lineTo(-42, -56); ctx.stroke();                              // tail
  ctx.restore();
}

/** Small bipedal theropod silhouette (Eoraptor), len px long, y = ground. */
export function smallTheropod(g, x, y, len, ph, o = {}) {
  const { color = '#5a4636', belly = '#a58e72', facing = 1, alpha = 1, rim = 'rgba(255,225,190,0.55)' } = o;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.scale(facing * len / 100, len / 100);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const sw = Math.sin(ph * TAU);
  const body = (col, grow) => {
    ctx.fillStyle = col; ctx.strokeStyle = col;
    ctx.lineWidth = 6 + grow;
    ctx.beginPath();                                                      // legs
    ctx.moveTo(4, -24); ctx.lineTo(8 + sw * 9, -12); ctx.lineTo(4 + sw * 14, -1);
    ctx.moveTo(-2, -24); ctx.lineTo(-6 - sw * 9, -12); ctx.lineTo(-2 - sw * 14, -1);
    ctx.stroke();
    ctx.beginPath(); ctx.ellipse(2, -32, 17 + grow, 9 + grow, -0.18, 0, TAU); ctx.fill();       // body
    ctx.lineWidth = 5 + grow;
    ctx.beginPath(); ctx.moveTo(-12, -33); ctx.quadraticCurveTo(-36, -34, -62, -26); ctx.stroke(); // tail
    ctx.beginPath(); ctx.moveTo(14, -38); ctx.quadraticCurveTo(24, -50, 26, -58); ctx.stroke();    // neck
    ctx.beginPath(); ctx.ellipse(33, -60, 10 + grow * 0.5, 5.2 + grow * 0.5, 0.2, 0, TAU); ctx.fill();   // head
    ctx.lineWidth = 3 + grow * 0.5;
    ctx.beginPath(); ctx.moveTo(14, -30); ctx.lineTo(24, -26); ctx.stroke();                           // small arm
  };
  body(rim, 2.2);
  body(color, 0);
  ctx.fillStyle = belly;
  ctx.globalAlpha *= 0.5;
  ctx.beginPath(); ctx.ellipse(4, -28, 12, 4, -0.18, 0, TAU); ctx.fill();
  ctx.restore();
}

/** Bone protruding from rock: a limb bone with a knobbed end, pointing up-right. */
export function limbBone(g, x, y, len, rot, a = 1) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(x, y); ctx.rotate(rot);
  ctx.fillStyle = '#efe4c8'; ctx.strokeStyle = '#a89870'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(0, -9, len, 18, 9); ctx.fill(); ctx.stroke();
  for (const dy of [-10, 10]) { ctx.beginPath(); ctx.arc(len, dy, 11, 0, TAU); ctx.fill(); ctx.stroke(); }
  ctx.restore();
}

/** Round clock face with a sweeping minute hand; ph = hand turns (cycles). */
export function clock(g, x, y, r, ph, a = 1) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = '#f6efe0'; ctx.strokeStyle = '#6a4a2a'; ctx.lineWidth = r * 0.12;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = r * 0.06; ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) { const a0 = (i / 12) * TAU; ctx.beginPath(); ctx.moveTo(x + Math.cos(a0) * r * 0.78, y + Math.sin(a0) * r * 0.78); ctx.lineTo(x + Math.cos(a0) * r * 0.9, y + Math.sin(a0) * r * 0.9); ctx.stroke(); }
  ctx.lineWidth = r * 0.09;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ph * TAU - 1.57) * r * 0.7, y + Math.sin(ph * TAU - 1.57) * r * 0.7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ph * TAU / 12 - 1.57) * r * 0.45, y + Math.sin(ph * TAU / 12 - 1.57) * r * 0.45); ctx.stroke();
  ctx.restore();
}

/** Horizontal ruler/tape with metre ticks. x0 = metre 0, ppm px per metre, n metres. */
export function tape(g, x0, y, ppm, n, a = 1, o = {}) {
  if (a <= 0) return;
  const { color = '#ffe2a8', label = 'm', every = 1, size = 28 } = o;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(10,10,18,0.55)';
  ctx.beginPath(); ctx.roundRect(x0 - 24, y - 4, n * ppm + 48, 54, 12); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x0, y + 6); ctx.lineTo(x0 + n * ppm, y + 6); ctx.stroke();
  ctx.fillStyle = color; ctx.font = `700 ${size}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  for (let i = 0; i <= n; i += every) {
    const x = x0 + i * ppm;
    ctx.beginPath(); ctx.moveTo(x, y + 6); ctx.lineTo(x, y + 26); ctx.stroke();
    ctx.fillText(i === n ? `${i} ${label}` : String(i), x, y + 26);
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------------------
// skeletons (image-normalised coordinates: x 0..1 of image width, y 0..1 of image height)
// ---------------------------------------------------------------------------------------
const ribs = (xs, ys, down, dx) => xs.map((x, i) => ({ k: 'rib', w: 5, pts: [[x, ys[i]], [x - 0.012, ys[i] + down * 0.5], [x - dx, ys[i] + down]] }));

export const HERRERA_SKEL = {
  bones: [
    { k: 'bone', w: 9, pts: [[0.58, 0.45], [0.55, 0.68], [0.56, 0.94], [0.62, 0.975]] },
    { k: 'bone', w: 9, pts: [[0.64, 0.42], [0.65, 0.62], [0.7, 0.92], [0.77, 0.975]] },
    { k: 'bone', w: 8, pts: [[0.55, 0.34], [0.6, 0.45], [0.68, 0.41]] },
    { k: 'spine', w: 7, pts: [[0.0, 0.38], [0.08, 0.3], [0.18, 0.235], [0.3, 0.2], [0.42, 0.19], [0.52, 0.16]] },
    { k: 'spine', w: 7, pts: [[0.52, 0.16], [0.6, 0.13], [0.7, 0.135], [0.8, 0.16], [0.87, 0.115]] },
    ...ribs([0.58, 0.61, 0.64, 0.67, 0.7, 0.73, 0.76], [0.14, 0.132, 0.13, 0.134, 0.138, 0.148, 0.158], 0.26, 0.04),
    { k: 'bone', w: 6, pts: [[0.76, 0.33], [0.785, 0.5], [0.765, 0.63], [0.785, 0.72]] },
    { k: 'skull', w: 6, pts: [[0.88, 0.07], [0.97, 0.04], [1.0, 0.11], [0.96, 0.19], [0.89, 0.17]], eye: [0.935, 0.1] },
  ],
};

export const COELO_SKEL = {
  bones: [
    { k: 'bone', w: 7, pts: [[0.6, 0.55], [0.57, 0.78], [0.56, 0.94], [0.62, 0.98]] },
    { k: 'bone', w: 7, pts: [[0.66, 0.55], [0.64, 0.78], [0.68, 0.94], [0.74, 0.985]] },
    { k: 'bone', w: 6, pts: [[0.56, 0.43], [0.62, 0.55], [0.7, 0.48]] },
    { k: 'spine', w: 5.5, pts: [[0.0, 0.42], [0.1, 0.36], [0.2, 0.355], [0.3, 0.375], [0.45, 0.37], [0.55, 0.34]] },
    { k: 'spine', w: 5.5, pts: [[0.55, 0.34], [0.65, 0.305], [0.78, 0.31], [0.86, 0.29], [0.9, 0.2], [0.915, 0.1]] },
    ...ribs([0.62, 0.65, 0.68, 0.71, 0.74, 0.77, 0.8], [0.31, 0.306, 0.305, 0.307, 0.309, 0.311, 0.3], 0.2, 0.03),
    { k: 'bone', w: 5, pts: [[0.79, 0.5], [0.8, 0.64], [0.775, 0.72], [0.78, 0.78]] },
    { k: 'skull', w: 5, pts: [[0.9, 0.04], [0.96, 0.04], [1.0, 0.12], [0.95, 0.17], [0.9, 0.12]], eye: [0.945, 0.08] },
  ],
};

/**
 * Draw a skeleton bone by bone. def = HERRERA_SKEL | COELO_SKEL; box = {x, y, w, h} of the image box
 * in screen px; p 0..1 = how much is built (bones appear in table order, the current one grows);
 * o: {color, edge, hollow (x-ray tubes), glow, alpha, wScale, minW (px floor for bone width), ctx (draw here instead of g.ctx)}.
 */
export function skeleton(g, def, box, p, o = {}) {
  const { color = '#f3e9ce', edge = '#8c7a54', hollow = false, glow = null, alpha = 1, wScale = 1 } = o;
  if (alpha <= 0 || p <= 0) return;
  const ctx = o.ctx || g.ctx;                       // o.ctx lets callers bake skeletons into a layer
  const n = def.bones.length;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const px = (q) => [box.x + q[0] * box.w, box.y + q[1] * box.h];
  def.bones.forEach((b, i) => {
    const f = clamp01(p * n - i);
    if (f <= 0) return;
    const pts = b.pts.map(px);
    if (b.k === 'skull') {
      ctx.globalAlpha = alpha * f;
      ctx.beginPath(); pts.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath();
      if (hollow) { ctx.fillStyle = 'rgba(20,40,80,0.55)'; ctx.fill(); ctx.strokeStyle = glow || color; ctx.lineWidth = b.w * wScale; ctx.stroke(); }
      else { ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = edge; ctx.lineWidth = 3; ctx.stroke(); }
      const [ex, ey] = px(b.eye);
      ctx.fillStyle = hollow ? (glow || '#fff') : '#2a2218'; ctx.beginPath(); ctx.arc(ex, ey, Math.max(3, box.w * 0.011), 0, TAU); ctx.fill();
      ctx.globalAlpha = alpha;
      return;
    }
    // partial polyline by length
    const segs = []; let tot = 0;
    for (let k = 1; k < pts.length; k++) { const d = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); segs.push(d); tot += d; }
    let want = tot * f;
    const draw = [pts[0]];
    for (let k = 0; k < segs.length && want > 0; k++) {
      const u = Math.min(1, want / segs[k]);
      draw.push([pts[k][0] + (pts[k + 1][0] - pts[k][0]) * u, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * u]);
      want -= segs[k];
    }
    const wd = Math.max(o.minW ?? 0, b.w * wScale * (box.w / 760));
    const stroke = (col, w) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); draw.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); };
    if (hollow) { stroke(glow || '#bfe8ff', wd * 1.7); stroke('rgba(8,18,44,0.95)', wd * 0.8); }
    else { stroke(edge, wd + 3); stroke(color, wd); }
    if (b.k === 'spine' && !hollow) {                               // vertebrae ticks
      ctx.strokeStyle = edge; ctx.lineWidth = 2;
      let acc = 0;
      for (let k = 1; k < draw.length; k++) {
        const dx = draw[k][0] - draw[k - 1][0], dy = draw[k][1] - draw[k - 1][1], d = Math.hypot(dx, dy) || 1;
        for (let s = 0; s < d; s += 16) { const x = draw[k - 1][0] + dx * s / d, y = draw[k - 1][1] + dy * s / d; ctx.beginPath(); ctx.moveTo(x - dy / d * wd * 0.6, y + dx / d * wd * 0.6); ctx.lineTo(x + dy / d * wd * 0.6, y - dx / d * wd * 0.6); ctx.stroke(); }
        acc += d;
      }
      void acc;
    }
    if (b.k === 'bone') {                                            // joint knobs at the ends
      ctx.fillStyle = hollow ? (glow || '#bfe8ff') : color; ctx.strokeStyle = edge; ctx.lineWidth = 2;
      for (const [x, y] of [draw[0], draw[draw.length - 1]]) { ctx.beginPath(); ctx.arc(x, y, wd * 0.85, 0, TAU); ctx.fill(); if (!hollow) ctx.stroke(); }
    }
  });
  ctx.restore();
}

/** Image box (left, top, w, h) of a creature drawn by L.animal at ground point (x, y) with `length`. */
export function imageBox(meta, x, y, length) {
  const h = length * meta.h / meta.w;
  return { x: x - length / 2, y: y - meta.ground * h, w: length, h };
}
