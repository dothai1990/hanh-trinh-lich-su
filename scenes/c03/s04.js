/**
 * scenes/c03/s04.js — c03s04 "Sinh vật đa bào" (khoảng 600 đến 540 triệu năm trước).
 *
 * Role:      b1 lonely cells drift, flock into a colony and share jobs (feeders vs shape-keepers),
 *            b2 the Ediacaran sea floor: Dickinsonia (image), Charnia and Spriggina (drawn in code),
 *            b3 close-up of Dickinsonia: no eyes, no legs, no mouth; it rests on a soft microbial mat and
 *               soaks up food from the water; a slow life,
 *            b4 how we know: the real Dickinsonia fossil photo, how a body becomes a rock imprint,
 *               ">1 m = a school desk", then silhouettes of the busy Cambrian sea (teaser).
 * Inputs:    scene contract (spec 3.1); images dick (c03/dickinsonia), fossil (c03/dickinsonia_fossil),
 *            tril / anom / opab (silhouette teaser). Beat times follow the narration sentence starts.
 * Outputs:   default export scene module.
 * Invariants: pure and deterministic; seeded tables in init; idle loops (drift, sway) at any t.
 * Failure:   missing image -> engine placeholder.
 */
import * as L from './_lib.js';

const { W, H, TAU } = L;
const DUR = [18, 21, 16.5, 21];
const CCX = 900, CCY = 500;                       // colony centre
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const stepT = (t, fps = 12) => Math.floor(t * fps) / fps;

// ------------------------------------------------------------------------------------------
// b1: cells -> colony
// ------------------------------------------------------------------------------------------

function makeColony(g) {
  const r = g.rng('s04-colony');
  const cells = [];
  const nA = 18, nB = 10;
  for (let i = 0; i < nA; i++) {
    const a = (i / nA) * TAU;
    cells.push({ ring: 'A', ca: a, cr: 205, r: 40, hx: 120 + r() * 1680, hy: 190 + r() * 700, ph: r() * TAU, ph2: r() * TAU });
  }
  for (let i = 0; i < nB; i++) {
    const a = (i / nB) * TAU + 0.3;
    cells.push({ ring: 'B', ca: a, cr: 100, r: 36, hx: 120 + r() * 1680, hy: 190 + r() * 700, ph: r() * TAU, ph2: r() * TAU });
  }
  return cells;
}

function colonyPos(c, T, k, float) {
  const ang = c.ca + T * 0.12;
  const cx = CCX + float.x + Math.cos(ang) * c.cr, cy = CCY + float.y + Math.sin(ang) * c.cr * 0.96;
  const dx = c.hx + 46 * Math.sin(T * 0.3 + c.ph) + 18 * Math.sin(T * 0.9 + c.ph2);
  const dy = c.hy + 34 * Math.cos(T * 0.27 + c.ph2) + 14 * Math.cos(T * 1.1 + c.ph);
  return { x: L.lerpN(dx, cx, k), y: L.lerpN(dy, cy, k) };
}

function microBg(g, T) {
  const ctx = g.ctx;
  const bg = ctx.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, 1100);
  bg.addColorStop(0, '#0b4a58'); bg.addColorStop(0.6, '#062f3c'); bg.addColorStop(1, '#021821');
  ctx.fillStyle = bg;
  ctx.fillRect(-300, -300, W + 600, H + 600);
  L.haze(g, T, { count: 14, color: '#2aa0a8', alpha: 0.08, size: [120, 320], seed: 's04hz' });
  L.snow(g, T, { count: 40, color: '#9fe8e0', alpha: 0.3, seed: 's04mote', size: 1.8 });
}

function colony(g, S, t, T) {
  const ctx = g.ctx;
  const gather = g.p(t, 4.4, 9.0, 'inOutCubic');
  const zoom = 1 + 0.4 * g.p(t, 9.9, 12.4, 'inOutCubic');
  const float = { x: 40 * Math.sin(T * 0.45) * g.p(t, 13.5, 15, 'linear'), y: 18 * Math.cos(T * 0.37) * g.p(t, 13.5, 15, 'linear') };
  const job = g.p(t, 9.3, 10.4);
  ctx.save();
  ctx.translate(CCX, CCY); ctx.scale(zoom, zoom); ctx.translate(-CCX, -CCY);
  // draw inner (B) first, then outer (A)
  const order = [...S.colony].sort((a, b2) => (a.ring === b2.ring ? 0 : a.ring === 'B' ? -1 : 1));
  order.forEach((c, i) => {
    const p = colonyPos(c, T, gather, float);
    const wob = 1 + 0.03 * Math.sin(T * 1.5 + c.ph);
    const rr = c.r * wob * (0.8 + 0.2 * gather);
    if (job < 1) L.cell(g, p.x, p.y, rr, { t: T, seed: i + 3, hue: 'teal', alpha: 1 - job, glow: 0.6, dots: 3 });
    if (job > 0) L.cell(g, p.x, p.y, rr, { t: T, seed: i + 3, hue: c.ring === 'A' ? 'green' : 'blue', alpha: job, glow: 0.7, dots: 3 });
  });
  // food drifting into the outer (green) cells
  if (job > 0.5) {
    const n = L.Q(g, 22, 8);
    const r = L.rngOf('s04food');
    for (let i = 0; i < n; i++) {
      const a = r() * TAU, per = 3 + r() * 1.5, off = r() * per;
      const k = (((T + off) % per) / per);
      const rad = L.lerpN(430, 250, k);
      const x = CCX + Math.cos(a + k * 0.6) * rad, y = CCY + Math.sin(a + k * 0.6) * rad * 0.96;
      ctx.save();
      ctx.globalAlpha = job * Math.min(1, k * 4) * (1 - 0.7 * k);
      ctx.drawImage(L.softBlob('#ffc04a'), x - 14, y - 14, 28, 28);
      ctx.fillStyle = '#ffd36a';
      ctx.beginPath(); ctx.arc(x, y, 4, 0, TAU); ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
  return { zoom, float };
}

// ------------------------------------------------------------------------------------------
// Ediacaran creatures drawn in code
// ------------------------------------------------------------------------------------------

/** Charnia: a frond (leaf-like) standing on the sea floor. */
function charnia(g, x, y, h, T, ph, o = {}) {
  const { alpha = 1, glow = 0, haze = 0 } = o;
  if (alpha <= 0) return;
  const ctx = g.ctx;
  const Ts = stepT(T, 14);
  const N = 15;
  const sway = (s) => Math.sin(Ts * 0.55 + ph) * 11 * s * s * (h / 300);
  const axis = (s) => ({ x: x + sway(s) + Math.sin(s * 2.6 + ph) * 9 * (h / 300), y: y - 28 - s * (h - 28) });
  const half = (s) => (h * 0.2) * Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + s * 0.94)), 0.8) * (0.75 + 0.25 * s);
  ctx.save();
  ctx.globalAlpha *= alpha;
  if (glow > 0) g.fx.glow(x, y - h * 0.55, h * 0.8, '#ffc58a', 0.35 * glow);
  // holdfast + stem
  ctx.fillStyle = haze ? '#8a7a64' : '#7a5f48';
  ctx.beginPath(); ctx.ellipse(x, y - 4, h * 0.11, h * 0.035, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#8b6a4c'; ctx.lineWidth = Math.max(3, h * 0.02); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.lineTo(axis(0).x, axis(0).y); ctx.stroke();
  // leaf silhouette through the tips of both sides
  const left = [], right = [];
  for (let i = 0; i <= N; i++) {
    const s = i / N, a = axis(s), hw = half(s);
    left.push([a.x - hw, a.y - hw * 0.18]);
    right.push([a.x + hw, a.y - hw * 0.18]);
  }
  const top = axis(1);
  const gr = ctx.createLinearGradient(x - h * 0.2, 0, x + h * 0.2, 0);
  gr.addColorStop(0, haze ? '#b89a86' : '#d49a74'); gr.addColorStop(0.5, haze ? '#d6bca4' : '#f0c394'); gr.addColorStop(1, haze ? '#b89a86' : '#c98862');
  ctx.fillStyle = gr;
  ctx.strokeStyle = 'rgba(110,60,40,0.7)'; ctx.lineWidth = 3; ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(axis(0).x, axis(0).y);
  left.forEach(([px, py]) => ctx.lineTo(px, py));
  ctx.lineTo(top.x, top.y - h * 0.03);
  for (let i = N; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1]);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // branchlets (ribs)
  ctx.strokeStyle = 'rgba(120,70,45,0.55)'; ctx.lineWidth = Math.max(2, h * 0.01);
  for (let i = 1; i < N; i++) {
    const a = axis(i / N);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y); ctx.lineTo(left[i][0], left[i][1]);
    ctx.moveTo(a.x, a.y); ctx.lineTo(right[i][0], right[i][1]);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(100,55,35,0.8)'; ctx.lineWidth = Math.max(3, h * 0.014);
  ctx.beginPath(); ctx.moveTo(axis(0).x, axis(0).y); for (let i = 1; i <= N; i++) { const a = axis(i / N); ctx.lineTo(a.x, a.y); } ctx.stroke();
  ctx.restore();
}

/** Spriggina: a segmented, worm-like body with a horseshoe head, crawling left -> right. */
function spriggina(g, x, y, len, T, ph, o = {}) {
  const { alpha = 1, glow = 0, face = 1, haze = 0 } = o;
  if (alpha <= 0) return;
  const ctx = g.ctx;
  const Ts = stepT(T, 12);
  const n = 16, seg = len / n;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.scale(face, 1);
  if (glow > 0) g.fx.glow(0, -10, len * 0.6, '#ffd08a', 0.3 * glow);
  const path = [];
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    path.push({ x: (u - 0.5) * len, y: -16 - 10 * Math.sin(u * 3 + Ts * 0.8 + ph) * (0.4 + u * 0.6) });
  }
  // shadow
  ctx.fillStyle = 'rgba(20,24,16,0.28)';
  ctx.beginPath(); ctx.ellipse(0, 6, len * 0.52, 12, 0, 0, TAU); ctx.fill();
  for (let i = n - 1; i >= 0; i--) {
    const u = i / (n - 1), p = path[i];
    const w = 16 + 40 * Math.pow(1 - u, 0.9) * (u < 0.1 ? 0.7 + u * 3 : 1);
    const col = i % 2 ? (haze ? '#c9a888' : '#e0a768') : (haze ? '#b8977a' : '#c98b4e');
    ctx.fillStyle = col;
    ctx.strokeStyle = 'rgba(110,60,30,0.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, seg * 0.62, w * 0.5, 0, 0, TAU); ctx.fill(); ctx.stroke();
  }
  // horseshoe head shield
  const hp = path[n - 1];
  ctx.fillStyle = haze ? '#d3b090' : '#eab978';
  ctx.strokeStyle = 'rgba(110,60,30,0.8)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(hp.x + seg * 0.9, hp.y, seg * 1.2, 24, 0, -Math.PI * 0.5, Math.PI * 0.5, false); ctx.lineTo(hp.x, hp.y + 24); ctx.lineTo(hp.x, hp.y - 24); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

function floorLayer(g) {
  return L.bake(g, 's04-floor', 700, 380, (c) => {
    const r = L.rngOf('s04floor');
    L.ridge(c, 's4far', { base: 800, amp: 50, color: '#3b8e8a', fade: '#277079', freq: 0.5, bottom: 1100 });
    const fg = c.createLinearGradient(0, 760, 0, 1080);
    fg.addColorStop(0, '#93906a'); fg.addColorStop(1, '#5c5a3c');
    c.fillStyle = fg;
    c.beginPath(); c.moveTo(-150, 1100);
    for (let x = -150; x <= W + 150; x += 30) c.lineTo(x, 770 + 14 * Math.sin(x * 0.005 + 1) + 8 * Math.sin(x * 0.019));
    c.lineTo(W + 150, 1100); c.closePath(); c.fill();
    // microbial mat: wrinkled concentric strokes + darker patches
    for (let i = 0; i < 70; i++) {
      const x = r() * W, y = 800 + r() * 260, rx = 40 + r() * 140, ry = 8 + r() * 26;
      c.strokeStyle = r() < 0.5 ? 'rgba(60,70,40,0.28)' : 'rgba(210,200,150,0.2)';
      c.lineWidth = 2 + r() * 3;
      for (let k = 0; k < 3; k++) { c.beginPath(); c.ellipse(x, y, rx * (1 - k * 0.28), ry * (1 - k * 0.28), 0, 0, TAU); c.stroke(); }
    }
    for (let i = 0; i < 30; i++) { c.fillStyle = 'rgba(50,70,40,0.16)'; c.beginPath(); c.ellipse(r() * W, 790 + r() * 280, 60 + r() * 120, 14 + r() * 24, 0, 0, TAU); c.fill(); }
  });
}

function ediacaranSea(g, T) {
  const ctx = g.ctx;
  L.waterGrad(g, [[0, '#53b0ab'], [0.4, '#2a808a'], [1, '#124350']]);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35;
  ctx.drawImage(L.softBlob('#d8ffee'), 300, -300, 1300, 560); ctx.restore();
  L.shafts(g, T, { count: 8, alpha: 0.13, x0: 150, x1: 1800, color: '#e9ffee', len: 1050 });
  const cam = L.pan(T, { ax: 10, ay: 3 });
  L.put(g, floorLayer(g), cam, 1);
  L.haze(g, T, { count: 8, color: '#3a9a98', alpha: 0.1, size: [200, 420], seed: 's04sea', y0: 300, y1: 800 });
}

function doormat(g, x, y, s, a) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#8a5a34'; ctx.strokeStyle = '#4a2c18'; ctx.lineWidth = 4;
  ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(-80, -42, 160, 84, 18); else ctx.rect(-80, -42, 160, 84); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#c99a62'; ctx.lineWidth = 3;
  for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 20, -30); ctx.lineTo(i * 20, 30); ctx.stroke(); }
  ctx.restore();
}

function leafIcon(g, x, y, s, a) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#4fa850'; ctx.strokeStyle = '#1f5a28'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, 60); ctx.quadraticCurveTo(-60, 0, 0, -70); ctx.quadraticCurveTo(60, 0, 0, 60); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#1f5a28'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 60); ctx.lineTo(0, -60);
  for (let i = -3; i <= 3; i++) { ctx.moveTo(0, i * 16); ctx.lineTo(-26 + Math.abs(i) * 4, i * 16 - 14); ctx.moveTo(0, i * 16); ctx.lineTo(26 - Math.abs(i) * 4, i * 16 - 14); }
  ctx.stroke(); ctx.restore();
}

// ------------------------------------------------------------------------------------------
// b4 helpers
// ------------------------------------------------------------------------------------------

function deskIcon(g, x, y, s, a) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#b07a42'; ctx.strokeStyle = '#4a2c14'; ctx.lineWidth = 5;
  ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(-330, -20, 660, 40, 8); else ctx.rect(-330, -20, 660, 40); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#8a5a2a';
  ctx.fillRect(-300, 20, 22, 190); ctx.fillRect(278, 20, 22, 190);
  ctx.fillRect(-300, 20, 600, 14);
  ctx.restore();
}

// ------------------------------------------------------------------------------------------

export default {
  id: 'c03s04',
  images: { dick: 'c03/dickinsonia', fossil: 'c03/dickinsonia_fossil', tril: 'c03/trilobite', anom: 'c03/anomalocaris', opab: 'c03/opabinia' },
  ambient: { name: 'water', vol: 0.2 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Bấm vào những tế bào lẻ loi!', hotspot: { x: 600, y: 480 },
      sfx: [{ at: 0.3, name: 'water', opts: { dur: 17, vol: 0.2 } }, { at: 4.6, name: 'whoosh', opts: { vol: 0.35, pitch: 1.2 } }, { at: 8.7, name: 'pop', opts: { vol: 0.35, pitch: 0.8 } }, { at: 9.9, name: 'chime', opts: { vol: 0.35 } }, { at: 13.6, name: 'sparkle', opts: { vol: 0.5 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Bấm xuống đáy biển cổ!', hotspot: { x: 960, y: 700 },
      sfx: [{ at: 0.3, name: 'water', opts: { dur: 20, vol: 0.3 } }, { at: 5.9, name: 'chime', opts: { vol: 0.3, pitch: 0.8 } }, { at: 9.8, name: 'pop', opts: { vol: 0.3, pitch: 0.7 } }, { at: 15.0, name: 'pop', opts: { vol: 0.3, pitch: 0.9 } }, { at: 18.0, name: 'pop', opts: { vol: 0.3, pitch: 1.1 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Bấm vào Dickinsonia!', hotspot: { x: 760, y: 640 },
      sfx: [{ at: 0.3, name: 'water', opts: { dur: 16, vol: 0.25 } }, { at: 1.6, name: 'pop', opts: { vol: 0.25, pitch: 0.7 } }, { at: 3.7, name: 'pop', opts: { vol: 0.25, pitch: 0.8 } }, { at: 5.7, name: 'pop', opts: { vol: 0.25, pitch: 0.9 } }, { at: 11.9, name: 'sparkle', opts: { vol: 0.3 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Bấm vào hòn đá lạ!', hotspot: { x: 520, y: 520 },
      sfx: [{ at: 0.3, name: 'chime', opts: { vol: 0.3, pitch: 0.7 } }, { at: 2.6, name: 'whoosh', opts: { vol: 0.35 } }, { at: 6.9, name: 'rumble', opts: { dur: 2.5, vol: 0.25 } }, { at: 10.9, name: 'sparkle', opts: { vol: 0.4 } }, { at: 12.5, name: 'chime', opts: { vol: 0.35, pitch: 1.2 } }, { at: 17.5, name: 'whoosh', opts: { vol: 0.5, pitch: 0.6 } }, { at: 18.2, name: 'rumble', opts: { dur: 3, vol: 0.3 } }] },
  ],

  init(S, g) {
    S.colony = makeColony(g);
    const r = g.rng('s04-food3');
    S.food = [];
    for (let i = 0; i < 36; i++) S.food.push({ sx: (r() - 0.5) * 1000, sy: 120 + r() * 300, tx: (r() - 0.5) * 560, ph: r() * 3, per: 2.6 + r() * 1.4 });
  },

  render(g, b, t, S) {
    const ctx = g.ctx;
    const T = g.time;

    // ================= intro + b1 =================
    if (b <= 0) {
      microBg(g, T);
      const info = colony(g, S, b < 0 ? 0 : t, T);
      void info;
      if (b < 0) {
        g.text.era('Sinh vật đa bào', g.p(t, 0.3, 1.4), { sub: 'khoảng 600 đến 540 triệu năm trước' });
        return;
      }
      g.text.era('Sinh vật đa bào', g.p(t, 0.3, 1.3) * (1 - g.p(t, 3.5, 4.4)), { sub: 'từ một tế bào đến nhiều tế bào' });
      const lc = S.colony[3], lx = lc.hx + 46 * Math.sin(T * 0.3 + lc.ph), ly = lc.hy + 34 * Math.cos(T * 0.27 + lc.ph2);
      L.pointer(g, 'Một tế bào lẻ loi', Math.min(1500, Math.max(300, lx)), Math.max(150, ly - 110), lx, ly - 34, { alpha: g.p(t, 1.0, 2.0) * (1 - g.p(t, 4.2, 4.8)), border: '#8ff3ea', size: 30 });
      L.chip(g, 'Sống chung với nhau', 960, 96, { icon: '🤝', alpha: g.p(t, 4.6, 5.6) * (1 - g.p(t, 9.0, 9.6)), border: '#ffe08a', size: 34 });
      L.chip(g, 'Chia việc cho nhau', 960, 96, { alpha: g.p(t, 9.0, 10.0) * (1 - g.p(t, 13.0, 13.6)), border: '#9dffc0', size: 34 });
      const z = 1 + 0.4 * g.p(t, 9.9, 12.4);
      const ang = -0.9;
      L.pointer(g, 'Tế bào lo ăn', 330, 360, CCX + Math.cos(ang) * 205 * z, CCY + Math.sin(ang) * 205 * 0.96 * z, { alpha: g.p(t, 10.2, 11.2) * (1 - g.p(t, 13.0, 13.6)), border: '#9dffc0', size: 32 });
      L.pointer(g, 'Tế bào giữ hình dạng', 1560, 760, CCX + Math.cos(2.6) * 100 * z + 40, CCY + Math.sin(2.6) * 100 * z, { alpha: g.p(t, 11.6, 12.6) * (1 - g.p(t, 13.0, 13.6)), border: '#8fb8ff', size: 32 });
      L.chip(g, 'Sinh vật nhiều tế bào đầu tiên!', 960, 96, { icon: '🎉', alpha: g.p(t, 13.6, 14.6), border: '#ffe08a', size: 38 });
      if (t > 13.6) {
        for (let i = 0; i < 6; i++) { const a = T * 0.8 + i * 1.05; L.star4(g, CCX + Math.cos(a) * 320, CCY + Math.sin(a) * 300, 16 + 6 * Math.sin(T * 3 + i), 0.6 * g.p(t, 13.6, 14.6), a, '#fff2b8'); }
      }
      return;
    }

    // ================= b2 / b3: sea floor =================
    if (b === 1 || b === 2) {
      ediacaranSea(g, T);
      if (b === 1) {
        const appear = g.p(t, 5.6, 7.6);
        const fD = g.p(t, 9.7, 10.6) * (1 - g.p(t, 14.4, 15.0));
        const fC = g.p(t, 14.9, 15.7) * (1 - g.p(t, 17.6, 18.2));
        const fS = g.p(t, 17.9, 18.7);
        const dim = (f) => 1 - 0.28 * Math.max(fD, fC, fS) * (1 - f);
        // back row (hazier)
        L.animal(g, 'dick', { x: 1180, y: 742, length: 220, facing: 'right', t: stepT(T, 10), alpha: appear * 0.8, haze: 1, breathe: 0.01, shadow: false });
        L.animal(g, 'dick', { x: 930, y: 722, length: 150, facing: 'left', t: stepT(T, 10) + 1, alpha: appear * 0.8, haze: 1, breathe: 0.01 });
        charnia(g, 1050, 760, 210, T, 2.1, { alpha: appear * 0.8, haze: 1 });
        charnia(g, 1740, 770, 190, T, 4.4, { alpha: appear * 0.8, haze: 1 });
        // fronds (mid)
        [[1230, 800, 300, 0.4], [1450, 790, 240, 1.7], [1640, 835, 330, 3.2]].forEach(([x, y, hh, ph], i) => charnia(g, x, y, hh, T, ph, { alpha: appear * dim(fC), glow: fC }));
        // Dickinsonia
        L.floorShadow(g, 540, 812, 520, 0.35 * appear);
        L.animal(g, 'dick', { x: 540, y: 810, length: 520, facing: 'right', t: stepT(T, 10), alpha: appear * dim(fD), breathe: 0.012, shadow: false });
        if (fD > 0) g.fx.glow(540, 700, 380, '#ffe08a', 0.2 * fD);
        // Spriggina crawling
        const sx = 1450 + 24 * Math.sin(T * 0.3), sFace = 1;
        spriggina(g, sx, 905, 430, T, 1.0, { alpha: appear * dim(fS), glow: fS, face: sFace });
        // labels
        g.text.era('Đáy biển Ê-đi-a-ca-ra', g.p(t, 0.3, 1.3) * (1 - g.p(t, 5.0, 5.8)), { sub: 'hơn 540 triệu năm trước' });
        L.chip(g, 'Những sinh vật mềm mại, lạ lẫm!', 960, 200, { icon: '👀', alpha: g.p(t, 5.8, 6.8) * (1 - g.p(t, 9.4, 10.0)), border: '#ffe08a', size: 34 });
        L.pointer(g, 'Dickinsonia · dẹt, hình bầu dục', 560, 330, 540, 640, { alpha: fD, border: '#ffe08a', size: 32 });
        doormat(g, 330, 450, 0.8, g.p(t, 11.2, 12.2) * (1 - g.p(t, 14.2, 14.8)));
        L.chip(g, 'giống tấm thảm chùi chân', 560, 470, { alpha: g.p(t, 11.2, 12.2) * (1 - g.p(t, 14.2, 14.8)), border: '#c99a62', size: 26 });
        L.pointer(g, 'Charnia · giống chiếc lá dương xỉ', 1330, 330, 1450, 600, { alpha: fC, border: '#ffc58a', size: 32 });
        leafIcon(g, 1120, 440, 0.8, g.p(t, 15.6, 16.6) * (1 - g.p(t, 17.4, 18.0)));
        L.pointer(g, 'Spriggina · thân dài chia đốt', 1380, 760, sx + 40, 880, { alpha: fS, border: '#ffd08a', size: 30 });
        return;
      }

      // ---- b3: close-up of Dickinsonia ----
      const cam = Math.min(1, g.p(t, 7.0, 8.4, 'inOutCubic'));
      ctx.save();
      ctx.translate(0, -30 * cam);
      L.floorShadow(g, 740, 842, 960, 0.4);
      const dk = L.animal(g, 'dick', { x: 740, y: 840, length: 960, facing: 'right', t: stepT(T, 10), breathe: 0.01, shadow: false });
      void dk;
      // food drifting in
      const fp = g.p(t, 11.8, 12.8);
      if (fp > 0) {
        S.food.slice(0, L.Q(g, 36, 12)).forEach((f, i) => {
          const k = ((((T + f.ph) % f.per) / f.per));
          const x = L.lerpN(740 + f.sx, 740 + f.tx, k * k), y = L.lerpN(f.sy + 240, 560, Math.pow(k, 1.2));
          ctx.save(); ctx.globalAlpha = fp * Math.min(1, k * 5) * (1 - Math.pow(k, 3));
          ctx.drawImage(L.softBlob('#ffc04a'), x - 12, y - 12, 24, 24);
          ctx.fillStyle = '#ffe08a'; ctx.beginPath(); ctx.arc(x, y, 3.2, 0, TAU); ctx.fill(); ctx.restore();
        });
      }
      ctx.restore();
      // mat highlight
      const mat = g.p(t, 7.6, 8.6) * (1 - g.p(t, 11.4, 12.0));
      if (mat > 0) {
        ctx.save(); ctx.globalAlpha = 0.5 * mat * (0.7 + 0.3 * Math.sin(T * 3));
        ctx.strokeStyle = '#b6ff9a'; ctx.lineWidth = 8;
        ctx.beginPath(); ctx.moveTo(120, 866); for (let x = 120; x <= 1400; x += 40) ctx.lineTo(x, 866 + 6 * Math.sin(x * 0.03 + T)); ctx.stroke(); ctx.restore();
      }
      g.text.era('Dickinsonia', g.p(t, 0.3, 1.3) * (1 - g.p(t, 6.4, 7.2)), { sub: 'một sinh vật rất lạ' });
      // the three "no"s
      const nos = [[1.6, 'Không mắt', (g_, x, y, s) => L.eyeIcon(g_, x, y, s * 1.5, { slash: true })], [3.7, 'Không chân', (g_, x, y, s) => { L.legIcon(g_, x, y, s, {}); const c2 = g_.ctx; c2.save(); c2.strokeStyle = '#ff6a5a'; c2.lineWidth = 8; c2.lineCap = 'round'; c2.beginPath(); c2.moveTo(x - s * 1.1, y + s * 1.0); c2.lineTo(x + s * 1.1, y - s * 1.0); c2.stroke(); c2.restore(); }], [5.7, 'Không miệng', (g_, x, y, s) => { const c2 = g_.ctx; c2.save(); c2.strokeStyle = '#e8506a'; c2.lineWidth = s * 0.28; c2.lineCap = 'round'; c2.beginPath(); c2.arc(x, y - s * 0.5, s * 0.9, 0.25 * Math.PI, 0.75 * Math.PI); c2.stroke(); c2.strokeStyle = '#ff6a5a'; c2.lineWidth = 8; c2.beginPath(); c2.moveTo(x - s * 1.1, y + s * 1.0); c2.lineTo(x + s * 1.1, y - s * 1.0); c2.stroke(); c2.restore(); }]];
      nos.forEach(([t0, txt, ic], i) => L.badge(g, 1600, 280 + i * 190, txt, ic, g.p(t, t0, t0 + 0.8) * (1 - g.p(t, 8.0, 8.8) * 0.0), { r: 92, border: '#ff9a8a', size: 24 }));
      L.pointer(g, 'Màng vi khuẩn mềm', 1000, 800, 900, 872, { alpha: g.p(t, 7.6, 8.6) * (1 - g.p(t, 11.4, 12.0)), border: '#b6ff9a', size: 30 });
      L.chip(g, 'Nằm yên trên đáy biển', 560, 200, { alpha: g.p(t, 8.4, 9.4) * (1 - g.p(t, 11.4, 12.0)), border: '#ffe08a', size: 32 });
      L.chip(g, 'Có lẽ hút thức ăn từ nước', 960, 200, { icon: '💧', alpha: g.p(t, 12.0, 13.0) * (1 - g.p(t, 14.0, 14.6)), border: '#ffc04a', size: 34 });
      L.chip(g, 'Một cuộc sống chậm rãi', 960, 200, { icon: '🐌', alpha: g.p(t, 14.2, 15.2), border: '#9fe0ff', size: 34 });
      if (t > 14.4) {
        for (let i = 0; i < 3; i++) {
          const k = (((T * 0.25 + i / 3) % 1));
          g.text.label('z', 1000 + i * 40 + k * 60, 520 - k * 160, { size: 36 + i * 12, color: '#bfe6ff', alpha: g.p(t, 14.4, 15.4) * Math.sin(Math.PI * k) });
        }
      }
      return;
    }

    // ================= b4: fossils =================
    {
      L.waterGrad(g, [[0, '#17323a'], [0.6, '#0b1b22'], [1, '#04090c']]);
      L.haze(g, T, { count: 8, color: '#2a6a74', alpha: 0.08, size: [200, 420], seed: 's04b4' });
      const q = g.p(t, 0.3, 1.2) * (1 - g.p(t, 2.6, 3.4));
      if (q > 0) { L.question(g, 960, 520, 260 * q + 40, q, T); }
      L.chip(g, 'Làm sao chúng ta biết được?', 960, 200, { alpha: g.p(t, 0.5, 1.5) * (1 - g.p(t, 2.4, 3.0)), border: '#ffe08a', size: 38 });
      // fossil photo card
      const fc = g.p(t, 2.5, 3.7, 'outCubic');
      const iw = 1800, ih = 2400;
      const z = 1 + 0.06 * g.p(t, 3.5, 20, 'linear');
      const cw = 1560 / z, ch = 1290 / z;
      L.photoCard(g, g.img('fossil'), L.lerpN(250, 520, fc), 500, 620, 513, { rot: -0.015, alpha: fc, crop: [100 + (1560 - cw) / 2, 290 + (1290 - ch) / 2, cw, ch] });
      L.chip(g, 'Hóa thạch Dickinsonia (ảnh thật)', 520, 810, { alpha: g.p(t, 3.4, 4.4), border: '#ffe08a', size: 26 });
      void iw; void ih;
      L.chip(g, 'Nhờ những hình in trong đá!', 960, 150, { icon: '🪨', alpha: g.p(t, 2.6, 3.6) * (1 - g.p(t, 4.6, 5.2)), border: '#ffe08a', size: 36 });

      // right panel: how an imprint forms (4.8 .. 11.9) / desk (12.3 ..)
      const PX = 1330, PY = 500, PW = 720, PH = 520;
      const panelIn = g.p(t, 4.6, 5.6, 'outCubic') * (1 - g.p(t, 17.0, 17.8));
      if (panelIn > 0) {
        ctx.save();
        ctx.globalAlpha = panelIn;
        ctx.fillStyle = 'rgba(6,16,24,0.78)';
        ctx.strokeStyle = 'rgba(159,224,255,0.6)'; ctx.lineWidth = 3;
        ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(PX - PW / 2, PY - PH / 2, PW, PH, 26); else ctx.rect(PX - PW / 2, PY - PH / 2, PW, PH);
        ctx.fill(); ctx.stroke();
        ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(PX - PW / 2 + 6, PY - PH / 2 + 6, PW - 12, PH - 12, 22); else ctx.rect(PX - PW / 2, PY - PH / 2, PW, PH);
        ctx.clip();
        const sw = g.p(t, 12.0, 12.8);
        if (sw < 1) {
          ctx.globalAlpha = panelIn * (1 - sw);
          // sea water + sand floor
          const wg = ctx.createLinearGradient(0, PY - PH / 2, 0, PY + PH / 2);
          wg.addColorStop(0, '#2a8a96'); wg.addColorStop(1, '#0f4a58');
          ctx.fillStyle = wg; ctx.fillRect(PX - PW / 2, PY - PH / 2, PW, PH);
          const floorY = PY + PH / 2 - 100;
          // sediment layers rising over the creature
          const layers = ['#b9a678', '#8c8c74', '#c9b27c', '#7b7a66', '#a99a6a', '#8a8470'];
          const covered = g.p(t, 6.4, 9.2, 'linear');
          ctx.fillStyle = '#b9a678'; ctx.fillRect(PX - PW / 2, floorY, PW, 120);
          const creatureA = 1 - g.p(t, 9.2, 10.2);
          L.animal(g, 'dick', { x: PX, y: floorY + 4, length: 430, facing: 'right', t: stepT(T, 8), alpha: creatureA, breathe: 0.01, shadow: false });
          const nL = Math.floor(covered * layers.length + 0.001);
          for (let i = 0; i < layers.length; i++) {
            const k = clamp01(covered * layers.length - i);
            if (k <= 0) continue;
            const hgt = 46 * k;
            ctx.fillStyle = layers[i];
            ctx.fillRect(PX - PW / 2, floorY - (i + 1) * 40 + (46 - hgt) * 0 + 40 - hgt, PW, hgt + 1);
          }
          void nL;
          // falling sediment grains
          if (t > 6.2 && t < 9.4) {
            const rg = L.rngOf('s04sed');
            for (let i = 0; i < L.Q(g, 50, 14); i++) { const x = PX - 330 + rg() * 660, y = ((rg() * 400 + T * 120) % 400) + PY - PH / 2 + 20; ctx.fillStyle = 'rgba(230,215,170,0.8)'; ctx.fillRect(x, y, 3, 3); }
          }
          // the imprint left in the rock
          const imp = g.p(t, 9.2, 10.4);
          if (imp > 0) {
            ctx.save(); ctx.globalAlpha = imp * panelIn * (1 - sw);
            const iy = floorY - 118;
            ctx.strokeStyle = 'rgba(30,26,20,0.75)'; ctx.lineWidth = 4;
            ctx.beginPath(); ctx.ellipse(PX, iy, 200, 66, 0, 0, TAU); ctx.stroke();
            ctx.lineWidth = 2.4;
            for (let k = -9; k <= 9; k++) { ctx.beginPath(); ctx.moveTo(PX + k * 20, iy - 62 * Math.sqrt(1 - (k / 10) ** 2)); ctx.lineTo(PX + k * 20, iy + 62 * Math.sqrt(1 - (k / 10) ** 2)); ctx.stroke(); }
            ctx.restore();
          }
        }
        if (sw > 0) {
          ctx.globalAlpha = panelIn * sw;
          ctx.fillStyle = '#f2e7d0'; ctx.fillRect(PX - PW / 2, PY - PH / 2, PW, PH);
          // wall + desk + the creature laid beside it for size
          ctx.fillStyle = '#e8dcc0'; ctx.fillRect(PX - PW / 2, PY + 80, PW, PH);
          deskIcon(g, PX, PY + 40, 0.95, 1);
          L.animal(g, 'dick', { x: PX, y: PY + 24, length: 500, facing: 'right', t: stepT(T, 8), alpha: g.p(t, 12.6, 13.6), breathe: 0, shadow: false });
          L.dimension(g, PX - 255, PY + 150, PX + 255, PY + 150, 'hơn 1 mét', g.p(t, 13.6, 14.6));
        }
        ctx.restore();
      }
      L.chip(g, 'Thân mềm để lại dấu trên đá', 1330, 190, { alpha: g.p(t, 5.2, 6.2) * (1 - g.p(t, 10.6, 11.2)), border: '#9fe0ff', size: 30 });
      L.chip(g, 'Hàng trăm triệu năm…', 1330, 790, { icon: '⏳', alpha: g.p(t, 8.2, 9.2) * (1 - g.p(t, 10.8, 11.4)), border: '#ffe08a', size: 30 });
      L.chip(g, 'Dấu in trong đá', 1330, 790, { alpha: g.p(t, 10.2, 11.2) * (1 - g.p(t, 11.9, 12.3)), border: '#ffe08a', size: 30 });
      const wow = g.p(t, 10.9, 11.3) * (1 - g.p(t, 12.0, 12.4));
      if (wow > 0) { L.star4(g, 1330, 500, 90 * wow + 20, wow, T * 1.4, '#fff2b8'); L.chip(g, 'Em có biết không?', 960, 150, { icon: '⭐', alpha: wow, border: '#ffe08a', size: 38 }); }
      L.chip(g, 'Cỡ một chiếc bàn học!', 1330, 790, { icon: '🪑', alpha: g.p(t, 13.8, 14.8) * (1 - g.p(t, 17.0, 17.6)), border: '#ffe08a', size: 32 });
      g.text.era('Hóa thạch', g.p(t, 4.8, 5.8) * (1 - g.p(t, 10.8, 11.6)), { sub: 'dấu in của sinh vật mềm' });

      // teaser: the busy sea of the Cambrian (silhouettes)
      const tz = g.p(t, 17.4, 18.8);
      if (tz > 0) {
        L.wash(g, '#02080c', 0.65 * tz);
        const sil = (key, x0, y, len, v, ph, fl) => {
          const x = x0 - v * (t - 17.4);
          L.animal(g, key, { x, y: y + 18 * Math.sin(T * 0.8 + ph), length: len, facing: 'left', t: stepT(T, 10) + ph, silhouette: 0.92, silhouetteColor: '#040a10', alpha: tz, tail: fl ? { amp: 0.1, hz: 1.3 } : undefined, shadow: false });
          g.fx.glow(x - len * 0.4, y - 8, 90, '#ffb347', 0.16 * tz);
        };
        sil('anom', 2500, 420, 620, 140, 0.0, true);
        sil('opab', 2200, 640, 520, 110, 1.2, true);
        sil('tril', 1800, 860, 300, 60, 2.4, false);
        L.chip(g, 'Đáy biển sắp náo nhiệt hơn nhiều!', 960, 200, { icon: '⚡', alpha: g.p(t, 18.0, 19.0), border: '#ffb347', size: 40 });
      }
    }
  },
};
