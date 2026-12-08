/**
 * scenes/c03/s05.js — c03s05 "Bùng nổ kỷ Cambri" (khoảng 538 triệu năm trước).
 *
 * Role:      b1 a timeline bar (4,6 tỷ năm) with a tiny Cambrian sliver, then new animals pop onto a reef,
 *               badges for eyes / hard shells / legs, banner "vụ bùng nổ Cambri",
 *            b2 trilobites scuttle over the sea floor (dorsal photo-art), crystal-eye magnifier, armour sweep,
 *            b3 Anomalocaris glides in, ruler (~0,5 m), arms + side flaps, prey scuttle into a rock crack (chase only),
 *            b4 Hallucigenia (spikes, stop-motion flip upside-down joke) then Opabinia (5 eyes counted, nozzle),
 *            b5 Pikaia with a glowing backbone rod, family reveal (fish, T. rex, child), shore teaser -> chapter 4.
 * Inputs:    scene contract (spec 3.1); images tril, anom, hall, opab, pika (c03) and trex (c05/tyrannosaurus,
 *            silhouette in the family reveal). Times follow the narration sentence starts.
 * Outputs:   default export scene module.
 * Invariants: pure and deterministic (seeded tables in init, stepped-time motion, closed-form paths); every
 *            frame at any t keeps idling; per-frame counts thinned with L.Q.
 * Failure:   missing image -> engine placeholder.
 */
import * as L from './_lib.js';

const { W, H, TAU } = L;
const DUR = [19, 16, 21, 19, 22];
const FLOOR = 840;
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const stepT = (t, fps = 12) => Math.floor(t * fps) / fps;

// ------------------------------------------------------------------------------------------
// Cambrian sea
// ------------------------------------------------------------------------------------------

function floorLayer(g) {
  return L.bake(g, 's05-floor', 660, 420, (c) => {
    const r = L.rngOf('s05floor');
    L.ridge(c, 's5far', { base: 790, amp: 60, color: '#2f8a92', fade: '#206a7c', freq: 0.5, bottom: 1100 });
    // reef sponges (cups)
    const cups = ['#e8a0a8', '#f0c090', '#a8d0c0', '#c8a0e0'];
    for (let i = 0; i < 16; i++) {
      const x = 80 + r() * 1760, y = 800 + r() * 40, h = 40 + r() * 60, w = 30 + r() * 30;
      c.fillStyle = cups[i % 4];
      c.strokeStyle = 'rgba(60,40,50,0.4)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(x - w * 0.4, y); c.lineTo(x - w, y - h); c.lineTo(x + w, y - h); c.lineTo(x + w * 0.4, y); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = 'rgba(70,30,50,0.5)'; c.beginPath(); c.ellipse(x, y - h, w, w * 0.28, 0, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.4)';
      for (let k = 0; k < 6; k++) { c.beginPath(); c.arc(x - w * 0.5 + r() * w, y - h * (0.2 + 0.6 * r()), 2.2, 0, TAU); c.fill(); }
    }
    const sand = c.createLinearGradient(0, FLOOR - 40, 0, 1080);
    sand.addColorStop(0, '#d9cc98'); sand.addColorStop(1, '#8e8258');
    c.fillStyle = sand;
    c.beginPath(); c.moveTo(-150, 1100);
    for (let x = -150; x <= W + 150; x += 30) c.lineTo(x, FLOOR + 8 + 12 * Math.sin(x * 0.005 + 2) + 6 * Math.sin(x * 0.02));
    c.lineTo(W + 150, 1100); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(110,90,50,0.22)'; c.lineWidth = 3;
    for (let i = 0; i < 30; i++) { const x = r() * W, y = FLOOR + 30 + r() * 180, l = 60 + r() * 130; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y - 8, x + l, y); c.stroke(); }
    // algae tufts
    for (let i = 0; i < 22; i++) {
      const x = r() * W, y = FLOOR + 20 + r() * 80;
      c.strokeStyle = i % 2 ? '#5aa860' : '#78c070'; c.lineWidth = 4; c.lineCap = 'round';
      for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(x + k * 7, y); c.quadraticCurveTo(x + k * 12, y - 24, x + k * 16 + 4, y - 40 - 8 * r()); c.stroke(); }
    }
    // the rock heap with a crack (left)
    L.rock(c, 150, FLOOR + 40, 360, 190, '#7a7568', 'crackrock');
    L.rock(c, 330, FLOOR + 50, 200, 120, '#6a6558', 'crackrock2');
    c.fillStyle = '#080a10';
    c.beginPath(); c.moveTo(150, FLOOR + 8); c.lineTo(168, FLOOR - 70); c.lineTo(190, FLOOR + 8); c.closePath(); c.fill();
    for (let i = 0; i < 12; i++) L.rock(c, r() * W, 1070 + r() * 20, 80 + r() * 140, 30 + r() * 50, '#8a846a', 's5p' + i);
  });
}

function cambrianSea(g, T, o = {}) {
  const ctx = g.ctx;
  const { dark = 0 } = o;
  L.waterGrad(g, [[0, g.mix('#58bcc4', '#1f5a6a', dark)], [0.45, g.mix('#2a84a0', '#143a4c', dark)], [1, g.mix('#0f4560', '#081c28', dark)]]);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.4 * (1 - dark);
  ctx.drawImage(L.softBlob('#e8ffff'), 300, -300, 1300, 560); ctx.restore();
  L.shafts(g, T, { count: 9, alpha: 0.16 * (1 - dark * 0.6), x0: 150, x1: 1800, color: '#e9ffff', len: 1050 });
  const cam = L.pan(T, { ax: 10, ay: 3 });
  L.put(g, floorLayer(g), cam, 1);
  L.haze(g, T, { count: 8, color: '#3aa0a8', alpha: 0.09, size: [200, 400], seed: 's05sea', y0: 300, y1: 800 });
  return cam;
}

function seaFront(g, T, n = 60) {
  L.bubbles(g, T, { count: L.Q(g, n), seed: 's05bub', alpha: 0.35 });
  L.snow(g, T, { count: 40, color: '#e0ffff', alpha: 0.3, seed: 's05snow', size: 2 });
}

function fishPic(g, x, y, len, dir, T, a = 1) {
  if (a <= 0) return;
  const ctx = g.ctx;
  const wag = Math.sin(T * 6) * 0.16;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.translate(x, y); ctx.scale(dir, 1);
  const s = len / 100;
  ctx.scale(s, s);
  const gr = ctx.createLinearGradient(0, -30, 0, 30);
  gr.addColorStop(0, '#ffb84a'); gr.addColorStop(0.55, '#ff7a3a'); gr.addColorStop(1, '#ffe2a0');
  ctx.fillStyle = gr; ctx.strokeStyle = '#7a3a1a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-52, 0); ctx.quadraticCurveTo(-12, -42, 40, -4); ctx.quadraticCurveTo(-12, 42, -52, 0); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-48, 0); ctx.lineTo(-86, -30 + wag * 60); ctx.lineTo(-86, 30 + wag * 60); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-8, -32); ctx.quadraticCurveTo(0, -56, 18, -26); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(24, -6, 7, 0, TAU); ctx.fill();
  ctx.fillStyle = '#10151c'; ctx.beginPath(); ctx.arc(25, -6, 3.6, 0, TAU); ctx.fill();
  ctx.restore();
}

// ------------------------------------------------------------------------------------------
// b1: timeline
// ------------------------------------------------------------------------------------------

const TL = { x0: 260, x1: 1660, y: 205 };
const CAMB_X = TL.x1 - (538 / 4600) * (TL.x1 - TL.x0);

function timeline(g, T, a, t) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha *= a;
  const gr = ctx.createLinearGradient(TL.x0, 0, TL.x1, 0);
  gr.addColorStop(0, '#ff7a3a'); gr.addColorStop(0.25, '#8a5a4a'); gr.addColorStop(0.7, '#3a6a9a'); gr.addColorStop(1, '#4fd0e0');
  ctx.fillStyle = 'rgba(6,12,24,0.7)';
  ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(TL.x0 - 30, TL.y - 52, TL.x1 - TL.x0 + 60, 104, 24); else ctx.rect(TL.x0 - 30, TL.y - 52, TL.x1 - TL.x0 + 60, 104); ctx.fill();
  ctx.fillStyle = gr;
  ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(TL.x0, TL.y - 12, TL.x1 - TL.x0, 24, 12); else ctx.rect(TL.x0, TL.y - 12, TL.x1 - TL.x0, 24); ctx.fill();
  ctx.font = `700 24px ${L.FONT}`; ctx.fillStyle = '#ffd59a'; ctx.textBaseline = 'middle';
  ctx.textAlign = 'left'; ctx.fillText('Trái Đất ra đời', TL.x0, TL.y - 36);
  ctx.textAlign = 'right'; ctx.fillText('Hôm nay', TL.x1, TL.y - 36);
  // the Cambrian sliver
  const pulse = 0.6 + 0.4 * Math.sin(T * 4);
  g.fx.glow(CAMB_X, TL.y, 60 + 30 * pulse, '#ffe08a', 0.7);
  ctx.fillStyle = '#fffbe0'; ctx.fillRect(CAMB_X - 3, TL.y - 20, 6, 40);
  ctx.restore();
  void t;
}

// ------------------------------------------------------------------------------------------
// icons and helpers
// ------------------------------------------------------------------------------------------

/** Pop-in progress -> scale/alpha with overshoot; draws ring + sparkle at (x,y). */
function pop(g, t, t0, x, y, ringR = 140) {
  const k = t - t0;
  if (k < 0 || k > 0.9) return;
  g.fx.shockwave(x, y, g.p(k, 0, 0.9, 'linear'), ringR, '#fff2b8', 14);
  L.star4(g, x, y, 60 * (1 - k / 0.9) + 8, 1 - k / 0.9, k * 4, '#fff8d0');
}
const popScale = (g, t, t0) => 0.55 + 0.45 * g.ease.outBack(g.p(t, t0, t0 + 0.7, 'linear'));

function crystalEye(g, cx, cy, R, T) {
  const ctx = g.ctx;
  const bgG = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.3, R * 0.1, cx, cy, R);
  bgG.addColorStop(0, '#cfeee8'); bgG.addColorStop(0.7, '#3a8a90'); bgG.addColorStop(1, '#0e2c38');
  ctx.fillStyle = bgG; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
  const hex = 30;
  for (let q = -9; q <= 9; q++) {
    for (let rr = -9; rr <= 9; rr++) {
      const x = cx + hex * 1.74 * (q + rr / 2), y = cy + hex * 1.5 * rr;
      const d = Math.hypot(x - cx, y - cy);
      if (d > R + 20) continue;
      const bulge = 1 - 0.35 * (d / R) ** 2;
      const tw = 0.4 + 0.35 * Math.sin(T * 2 + q * 1.3 + rr * 0.9);
      ctx.beginPath();
      for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + (k * TAU) / 6; const px = x + Math.cos(a) * hex * 0.98 * bulge, py = y + Math.sin(a) * hex * 0.98 * bulge; if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
      ctx.closePath();
      const lg = ctx.createLinearGradient(x - hex, y - hex, x + hex, y + hex);
      lg.addColorStop(0, `rgba(230,255,250,${0.55 + tw * 0.3})`); lg.addColorStop(1, `rgba(60,150,170,${0.4 + tw * 0.2})`);
      ctx.fillStyle = lg; ctx.fill();
      ctx.strokeStyle = 'rgba(10,50,70,0.65)'; ctx.lineWidth = 2; ctx.stroke();
    }
  }
}

// ------------------------------------------------------------------------------------------

export default {
  id: 'c03s05',
  images: { tril: 'c03/trilobite', anom: 'c03/anomalocaris', hall: 'c03/hallucigenia', opab: 'c03/opabinia', pika: 'c03/pikaia', trex: 'c05/tyrannosaurus' },
  ambient: { name: 'water', vol: 0.22 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Bấm vào đáy biển cổ!', hotspot: { x: 960, y: 700 },
      sfx: [{ at: 0.3, name: 'water', opts: { dur: 18, vol: 0.25 } }, { at: 4.8, name: 'whoosh', opts: { vol: 0.35, pitch: 1.5 } }, ...[5.0, 5.8, 6.6, 7.4, 8.2, 9.0, 9.8, 10.6].map((at, i) => ({ at, name: 'pop', opts: { vol: 0.35, pitch: 0.9 + i * 0.08 } })), { at: 12.4, name: 'sparkle', opts: { vol: 0.4 } }, { at: 15.4, name: 'chime', opts: { vol: 0.5 } }, { at: 15.4, name: 'impact', opts: { vol: 0.2, pitch: 0.7 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Bấm vào bọ ba thùy!', hotspot: { x: 1000, y: 650 },
      sfx: [{ at: 0.3, name: 'water', opts: { dur: 15, vol: 0.3 } }, ...[0.8, 1.6, 2.4, 3.2, 4.0].map((at) => ({ at, name: 'pop', opts: { vol: 0.12, pitch: 2.2 } })), { at: 5.9, name: 'sparkle', opts: { vol: 0.5 } }, { at: 11.0, name: 'chime', opts: { vol: 0.35, pitch: 0.9 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Cẩn thận! Bấm để xem!', hotspot: { x: 1500, y: 380 },
      sfx: [{ at: 0.3, name: 'rumble', opts: { dur: 2, vol: 0.3 } }, { at: 1.6, name: 'whoosh', opts: { vol: 0.5, pitch: 0.6 } }, { at: 3.0, name: 'water', opts: { dur: 16, vol: 0.3 } }, { at: 8.8, name: 'whoosh', opts: { vol: 0.3, pitch: 0.9 } }, { at: 16.8, name: 'whoosh', opts: { vol: 0.6, pitch: 0.7 } }, { at: 17.4, name: 'splash', opts: { vol: 0.35 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Bấm vào con vật kỳ quặc!', hotspot: { x: 800, y: 700 },
      sfx: [{ at: 0.4, name: 'chirp', opts: { vol: 0.3, pitch: 0.6 } }, { at: 3.3, name: 'pop', opts: { vol: 0.35 } }, { at: 6.4, name: 'sparkle', opts: { vol: 0.4 } }, { at: 7.9, name: 'whoosh', opts: { vol: 0.5, pitch: 1.4 } }, { at: 12.4, name: 'whoosh', opts: { vol: 0.5, pitch: 1.2 } }, { at: 13.0, name: 'whoosh', opts: { vol: 0.35, pitch: 0.8 } }, ...[14.0, 14.7, 15.4, 16.1, 16.8].map((at, i) => ({ at, name: 'pop', opts: { vol: 0.3, pitch: 1 + i * 0.12 } }))] },
    { id: 'b5', duration: DUR[4], hint: 'Bấm vào sinh vật bé nhỏ!', hotspot: { x: 620, y: 520 },
      sfx: [{ at: 0.3, name: 'chime', opts: { vol: 0.3, pitch: 0.8 } }, { at: 6.0, name: 'sparkle', opts: { vol: 0.5 } }, { at: 13.9, name: 'chime', opts: { vol: 0.4 } }, { at: 15.5, name: 'chime', opts: { vol: 0.4, pitch: 1.2 } }, { at: 17.0, name: 'chime', opts: { vol: 0.45, pitch: 1.5 } }, { at: 18.3, name: 'whoosh', opts: { vol: 0.4, pitch: 0.7 } }, { at: 19.0, name: 'wind', opts: { dur: 3, vol: 0.25 } }] },
  ],

  init(S, g) {
    const r = g.rng('s05-init');
    S.trilos = [];
    for (let i = 0; i < 4; i++) S.trilos.push({ x0: 300 + i * 360 + r() * 80, y: 770 + (i % 2) * 70 + r() * 20, len: 220 + r() * 90, v: 22 + r() * 18, rot: (r() - 0.5) * 0.9, face: i % 2 ? 'left' : 'right', ph: r() * 5 });
  },

  render(g, b, t, S) {
    const ctx = g.ctx;
    const T = g.time;

    // ================= intro + b1: the explosion =================
    if (b <= 0) {
      cambrianSea(g, T);
      // quiet sea floor with only sponges/algae (nothing yet)
      const tlA = b < 0 ? 0 : g.p(t, 0.5, 1.5) * 1;
      const items = [
        // [t0, key, x, y, len, face, kind]
        [5.0, 'tril', 420, 800, 300, 'right'], [5.8, 'tril', 980, 835, 340, 'left'], [6.6, 'opab', 1180, 610, 600, 'left'],
        [7.4, 'hall', 760, 805, 440, 'left'], [8.2, 'tril', 1560, 815, 300, 'left'], [9.0, 'anom', 1650, 480, 480, 'left'],
        [9.8, 'tril', 250, 770, 240, 'right'], [10.6, 'hall', 1760, 815, 300, 'right'],
      ];
      if (b === 0) {
        items.forEach(([t0, key, x, y, len, face], i) => {
          if (t < t0) return;
          const sc = popScale(g, t, t0);
          const swim = key === 'opab' || key === 'anom';
          const yy = y + (swim ? 20 * Math.sin(T * 0.7 + i) : 0);
          L.animal(g, key, { x: x + (swim ? 14 * Math.sin(T * 0.5 + i) : 0), y: yy, length: len * sc, facing: face, t: stepT(T, 10) + i, alpha: g.p(t, t0, t0 + 0.4), tail: swim ? { amp: 0.08, hz: 1.3 } : undefined, breathe: 0.012, shadow: false });
          if (!swim) L.floorShadow(g, x, y + (key === 'hall' ? 4 : len * 0.2), len * 0.8 * sc, 0.25);
          pop(g, t, t0, x, yy - (swim ? 0 : len * 0.12));
        });
      }
      seaFront(g, T, 40);
      timeline(g, T, b < 0 ? 0 : g.p(t, 0.3, 1.3) * (1 - g.p(t, 13.0, 14.0)), t);
      if (b < 0) {
        g.text.era('Bùng nổ kỷ Cambri', g.p(t, 0.3, 1.4), { sub: 'khoảng 538 triệu năm trước' });
        return;
      }
      g.text.era('Bùng nổ kỷ Cambri', g.p(t, 0.3, 1.3) * (1 - g.p(t, 4.0, 4.8)), { sub: 'khoảng 538 triệu năm trước' });
      L.pointer(g, '538 triệu năm trước', CAMB_X, 330, CAMB_X, TL.y + 22, { alpha: g.p(t, 1.2, 2.2) * (1 - g.p(t, 12.6, 13.4)), border: '#ffe08a', size: 28 });
      L.chip(g, 'Kỷ Cambri bắt đầu!', 960, 120, { alpha: g.p(t, 0.5, 1.5) * (1 - g.p(t, 4.2, 4.8)), border: '#ffe08a', size: 34 });
      L.chip(g, 'Rất ngắn so với tuổi Trái Đất!', 960, 330, { icon: '⏱️', alpha: g.p(t, 4.8, 5.8) * (1 - g.p(t, 12.2, 13.0)), border: '#9dffc0', size: 32 });
      L.chip(g, 'Rất nhiều loài vật mới xuất hiện!', 960, 120, { icon: '✨', alpha: g.p(t, 5.2, 6.2) * (1 - g.p(t, 12.2, 13.0)), border: '#ffe08a', size: 34 });
      const bdg = (t0, txt, icon, x) => L.badge(g, x, 330, txt, icon, g.p(t, t0, t0 + 0.7) * (1 - g.p(t, 15.2, 15.9)), { r: 84, border: '#9fe0ff', size: 28 });
      bdg(12.3, 'Mắt', (g_, x, y, s) => L.eyeIcon(g_, x, y, s * 1.6, {}), 620);
      bdg(13.1, 'Vỏ cứng', (g_, x, y, s) => L.shellIcon(g_, x, y, s * 1.2, {}), 960);
      bdg(13.9, 'Chân', (g_, x, y, s) => L.legIcon(g_, x, y, s * 1.1, {}), 1300);
      const ban = g.p(t, 15.3, 16.3, 'outBack');
      if (ban > 0) {
        g.fx.flash(0.25 * (1 - g.p(t, 15.3, 15.8)), '#ffffff');
        g.fx.shockwave(960, 560, g.p(t, 15.3, 17.0, 'linear'), 900, '#ffe08a', 30);
        ctx.save();
        ctx.globalAlpha = Math.min(1, ban) * (1 - g.p(t, 18.0, 19.0));
        ctx.translate(960, 520); ctx.scale(0.8 + 0.2 * ban, 0.8 + 0.2 * ban);
        ctx.fillStyle = 'rgba(8,14,30,0.78)'; ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 5;
        ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(-440, -70, 880, 140, 40); else ctx.rect(-440, -70, 880, 140); ctx.fill(); ctx.stroke();
        ctx.font = `800 70px ${L.FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff2b8';
        ctx.shadowColor = 'rgba(255,200,80,0.8)'; ctx.shadowBlur = 24;
        ctx.fillText('BÙNG NỔ CAMBRI!', 0, 4);
        ctx.restore();
        for (let i = 0; i < 8; i++) { const a = T * 0.9 + (i * TAU) / 8; L.star4(g, 960 + Math.cos(a) * 520, 520 + Math.sin(a) * 120, 20 + 8 * Math.sin(T * 3 + i), 0.7 * ban * (1 - g.p(t, 18.0, 19.0)), a, '#fff2b8'); }
      }
      return;
    }

    // ================= b2: trilobites =================
    if (b === 1) {
      cambrianSea(g, T);
      // small ones crawling in different directions
      S.trilos.forEach((q, i) => {
        const tt = stepT(t + q.ph, 8);
        const dir = q.face === 'left' ? -1 : 1;
        const x = q.x0 + dir * q.v * tt + 6 * Math.sin(tt * 7 + i), y = q.y + 4 * Math.sin(tt * 5 + i * 2);
        ctx.save(); ctx.translate(x, y); ctx.rotate(q.rot + 0.03 * Math.sin(tt * 6 + i));
        L.animal(g, 'tril', { x: 0, y: 0, length: q.len, facing: q.face === 'left' ? 'left' : 'right', t: tt, breathe: 0.02, shadow: false });
        ctx.restore();
        L.floorShadow(g, x, y + q.len * 0.25, q.len * 0.9, 0.25);
      });
      // hero
      const ht = stepT(t, 8);
      const hx = 1030 - 36 * ht * 0.4 + 5 * Math.sin(ht * 7), hy = 640 + 4 * Math.sin(ht * 5), HL = 660;
      L.floorShadow(g, hx, hy + 210, HL * 0.9, 0.3);
      L.animal(g, 'tril', { x: hx, y: hy, length: HL, facing: 'left', t: ht, breathe: 0.01, shadow: false });
      const head = { x: hx - HL * 0.28, y: hy - HL * 0.1 };
      // crystal-eye magnifier
      const mk = g.p(t, 5.9, 7.2, 'outCubic') * (1 - g.p(t, 10.4, 11.0));
      if (mk > 0) {
        const lx = 1580, ly = 380, R = 190 * mk;
        ctx.save(); ctx.globalAlpha = Math.min(1, mk * 1.5);
        ctx.strokeStyle = 'rgba(159,255,238,0.6)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(head.x, head.y); ctx.lineTo(lx - R * 0.7, ly + R * 0.5); ctx.stroke();
        ctx.restore();
        L.microscope(g, lx, ly, R, () => crystalEye(g, lx, ly, R, T), { rim: '#bfffee', dark: 0.35 });
        L.chip(g, 'Mắt làm bằng tinh thể', lx, ly + R + 50, { icon: '💎', alpha: g.p(t, 6.4, 7.4) * (1 - g.p(t, 10.4, 11.0)), border: '#bfffee', size: 28 });
      }
      // armour sweep
      const sw = g.p(t, 10.9, 11.6);
      if (sw > 0) {
        for (let i = 0; i < 7; i++) {
          const u = ((((t - 10.9) * 0.28) + i / 7) % 1);
          const gx = hx - HL * 0.3 + u * HL * 0.7, gy = hy + 10 * Math.sin(u * 3);
          g.fx.glow(gx, gy, 130, '#fff2b8', 0.65 * sw * Math.sin(Math.PI * u));
        }
        L.dimension(g, hx - HL * 0.28, hy + 250, hx + HL * 0.42, hy + 250, 'nhiều đốt', sw, '#ffe2a8');
        L.chip(g, 'Vỏ cứng như bộ áo giáp', 960, 330, { icon: '🛡️', alpha: g.p(t, 11.2, 12.2), border: '#ffe08a', size: 36 });
      }
      seaFront(g, T, 30);
      g.text.era('Trilobite', g.p(t, 0.3, 1.3) * (1 - g.p(t, 5.0, 5.8)), { sub: 'bọ ba thùy' });
      L.pointer(g, 'Trilobite · bọ ba thùy', 700, 230, hx - HL * 0.1, hy - HL * 0.18, { alpha: g.p(t, 0.8, 1.8) * (1 - g.p(t, 5.2, 5.8)), border: '#9dffc0', size: 32 });
      L.chip(g, 'Bò lổm ngổm trên đáy biển', 700, 320, { alpha: g.p(t, 2.0, 3.0) * (1 - g.p(t, 5.2, 5.8)), border: '#9fe0ff', size: 28 });
      return;
    }

    // ================= b3: Anomalocaris =================
    if (b === 2) {
      const dark = 0.35 * g.p(t, 0.3, 1.5) * (1 - g.p(t, 17.8, 19.5));
      cambrianSea(g, T, { dark });
      const AL = 700;
      // path of the hunter
      const enter = g.p(t, 1.6, 8.0, 'outCubic');
      const near = g.p(t, 8.6, 14.0, 'inOutSine');
      const lunge = g.p(t, 16.4, 17.3, 'inCubic');
      const back = g.p(t, 17.6, 19.8, 'outCubic');
      let ax = L.lerpN(2400, 1320, enter); ax = L.lerpN(ax, 1000, near); ax = L.lerpN(ax, 560, lunge); ax = L.lerpN(ax, 1150, back);
      let ay = L.lerpN(300, 400, enter); ay = L.lerpN(ay, 560, near); ay = L.lerpN(ay, 690, lunge); ay = L.lerpN(ay, 430, back);
      ay += 18 * Math.sin(T * 0.8);
      const ty = 0.18 * lunge * (1 - back) - 0.05;
      // prey: three small trilobites grazing, then dashing to the crack
      const flee = g.p(t, 15.0, 18.4, 'inQuad');
      const alive = 1 - g.p(t, 18.0, 18.6);
      const prey = [[780, 836, 0], [900, 860, 1], [1010, 826, 2]];
      prey.forEach(([px, py, k]) => {
        const tt = stepT(t, 10);
        const x = px - flee * (px - 170) * (0.9 + 0.1 * k) + 4 * Math.sin(tt * 8 + k);
        const y = py + (flee > 0 ? -(py - FLOOR + 12) * flee * 0.9 : 0) + 3 * Math.sin(tt * 6 + k * 2);
        if (alive <= 0) return;
        L.animal(g, 'tril', { x, y, length: 150, facing: 'left', t: tt + k, alpha: alive, breathe: 0.02, shadow: false });
        L.floorShadow(g, x, y + 36, 130, 0.22 * alive);
      });
      // menace shadow before it appears
      const sh = g.p(t, 0.3, 1.8) * (1 - g.p(t, 1.8, 3.2));
      if (sh > 0) {
        ctx.save(); ctx.globalAlpha = 0.35 * sh; ctx.fillStyle = '#050a10';
        ctx.beginPath(); ctx.ellipse(1500 + (1 - sh) * 200, 520, 520, 120, -0.1, 0, TAU); ctx.fill(); ctx.restore();
      }
      const pa = L.animal(g, 'anom', { x: ax, y: ay, length: AL, facing: 'left', t: stepT(T, 12), tail: { amp: 0.12, hz: 1.4 }, tilt: ty, breathe: 0.01, shadow: false });
      g.fx.glow(pa.x - pa.w * 0.42, pa.y - pa.h * 0.08, 90, '#ffe080', 0.12);
      // wake bubbles behind the swimmer
      L.bubbles(g, T, { count: 0, burst: { x: pa.x + pa.w * 0.3, y: pa.y, t: (T * 0.7) % 3, count: 24, seed: 'wake' } });
      // foreground rock lip over the crack so the prey really vanish
      ctx.save();
      ctx.fillStyle = '#6e695c';
      ctx.beginPath(); ctx.moveTo(40, FLOOR + 20); ctx.quadraticCurveTo(90, FLOOR - 70, 150, FLOOR - 76); ctx.lineTo(210, FLOOR - 72); ctx.quadraticCurveTo(300, FLOOR - 60, 330, FLOOR + 20); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#050810'; ctx.beginPath(); ctx.moveTo(140, FLOOR + 14); ctx.lineTo(166, FLOOR - 56); ctx.lineTo(196, FLOOR + 14); ctx.closePath(); ctx.fill();
      ctx.restore();
      seaFront(g, T, 30);
      // lunge ring
      if (t > 17.3 && t < 18.4) g.fx.shockwave(560, 700, g.p(t, 17.3, 18.4, 'linear'), 280, '#d8f6ff', 22);
      // labels
      const warn = g.p(t, 0.3, 0.9) * (1 - g.p(t, 2.2, 3.0));
      if (warn > 0) {
        L.wash(g, '#401010', 0.18 * warn * (0.6 + 0.4 * Math.sin(T * 9)));
        L.chip(g, 'Cẩn thận!', 960, 330, { icon: '⚠️', alpha: warn, border: '#ff7a5a', size: 52 });
      }
      g.text.era('Anomalocaris', g.p(t, 1.8, 2.8) * (1 - g.p(t, 6.0, 6.8)), { sub: 'thợ săn khổng lồ của thời ấy' });
      const rk = g.p(t, 6.4, 7.4) * (1 - g.p(t, 12.0, 12.8));
      if (rk > 0) {
        L.dimension(g, pa.x - pa.w / 2, pa.y + pa.h * 0.62, pa.x + pa.w / 2, pa.y + pa.h * 0.62, 'khoảng nửa mét', rk);
      }
      L.pointer(g, 'Hai cánh tay trước có gai', 560, 300, pa.x - pa.w * 0.44, pa.y + pa.h * 0.32, { alpha: g.p(t, 8.8, 9.8) * (1 - g.p(t, 12.6, 13.4)), border: '#ff9a7a', size: 30 });
      L.pointer(g, 'Vây hai bên để bơi', 1500, 330, pa.x + pa.w * 0.06, pa.y + pa.h * 0.18, { alpha: g.p(t, 11.0, 12.0) * (1 - g.p(t, 14.4, 15.0)), border: '#ffb347', size: 30 });
      L.chip(g, 'Con mồi lẩn trốn vào khe đá', 1360, 150, { icon: '💨', alpha: g.p(t, 15.8, 16.8), border: '#9fe0ff', size: 32 });
      return;
    }

    // ================= b4: weird ones =================
    if (b === 3) {
      cambrianSea(g, T);
      // Hallucigenia
      const HL = 640;
      const flip1 = g.p(t, 7.9, 9.5, 'inOutCubic'), flip2 = g.p(t, 12.4, 13.8, 'inOutCubic');
      const rot = Math.PI * (flip1 - flip2);
      const rotS = stepT(rot / Math.PI, 8) * Math.PI;                 // stop-motion flip
      const small = g.p(t, 13.0, 14.2, 'inOutCubic');
      const hx = L.lerpN(760, 440, small), hy0 = L.lerpN(790, 800, small), hs = L.lerpN(1, 0.62, small);
      const sil = 1 - g.p(t, 0.5, 3.2);
      const cyc = hy0 - HL * hs * 0.16;
      ctx.save();
      ctx.translate(hx, cyc); ctx.rotate(rotS); ctx.translate(-hx, -cyc);
      L.floorShadow(g, hx, hy0 + 4, HL * 0.7 * hs, 0.28 * (1 - (flip1 - flip2)));
      const hp = L.animal(g, 'hall', { x: hx, y: hy0, length: HL * hs, facing: 'left', t: stepT(T, 10), alpha: g.p(t, 0.3, 1.0), silhouette: sil, silhouetteColor: '#050a12', tail: { amp: 0.05, hz: 1.2 }, breathe: 0.012, shadow: false });
      ctx.restore();
      const hTop = hy0 - HL * hs * 0.9 * 0.5 * 0 ;
      void hTop;
      // spikes call-out
      const spk = g.p(t, 3.2, 4.2) * (1 - g.p(t, 7.4, 8.0));
      if (spk > 0) {
        for (const dx of [-0.22, 0, 0.22]) {
          const tx = hx + dx * HL, ty2 = hy0 - hp.h * 0.88;
          ctx.save(); ctx.globalAlpha = spk * (0.6 + 0.4 * Math.sin(T * 5 + dx * 9));
          ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(tx, ty2 - 70); ctx.lineTo(tx, ty2 - 24); ctx.stroke();
          ctx.fillStyle = '#ffe08a'; ctx.beginPath(); ctx.moveTo(tx, ty2 - 8); ctx.lineTo(tx - 14, ty2 - 36); ctx.lineTo(tx + 14, ty2 - 36); ctx.closePath(); ctx.fill();
          ctx.restore();
        }
        L.chip(g, 'Gai nhọn trên lưng', hx, hy0 - hp.h - 130, { alpha: spk, border: '#ffe08a', size: 32 });
      }
      // the upside-down joke
      const joke = g.p(t, 9.4, 10.2) * (1 - g.p(t, 12.2, 12.8));
      if (joke > 0) {
        L.chip(g, 'Vẽ ngược! Gai thành "chân"?', hx, 300, { icon: '🙃', alpha: joke, border: '#ff9a7a', size: 34 });
        for (const dx of [-0.2, 0, 0.2]) L.question(g, hx + dx * HL, hy0 - hp.h * 0.5 + hp.h * 0.55 + 20, 54, joke * 0.9, T + dx * 7, '#ff9a7a');
        ctx.save(); ctx.globalAlpha = joke; ctx.strokeStyle = '#ff6a5a'; ctx.lineWidth = 9; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(hx + 250, 276); ctx.lineTo(hx + 300, 326); ctx.moveTo(hx + 300, 276); ctx.lineTo(hx + 250, 326); ctx.stroke(); ctx.restore();
      }
      const wow = g.p(t, 6.3, 6.7) * (1 - g.p(t, 7.4, 7.8));
      if (wow > 0) { L.star4(g, hx, 420, 90 * wow + 20, wow, T * 1.4, '#fff2b8'); L.chip(g, 'Em có biết không?', 960, 200, { icon: '⭐', alpha: wow, border: '#ffe08a', size: 38 }); }
      L.chip(g, 'Có những con còn kỳ quặc hơn nữa!', 960, 200, { icon: '🤪', alpha: g.p(t, 0.4, 1.4) * (1 - g.p(t, 3.0, 3.6)), border: '#ffe08a', size: 34 });
      L.chip(g, 'Hallucigenia', 960, 150, { alpha: g.p(t, 3.2, 4.0) * (1 - g.p(t, 5.8, 6.4)), border: '#ffe08a', size: 40 });
      // Opabinia
      const opIn = g.p(t, 13.0, 16.0, 'outCubic');
      if (opIn > 0) {
        const ox = L.lerpN(2350, 1330, opIn) + 10 * Math.sin(T * 0.5), oy = 560 + 20 * Math.sin(T * 0.7), OL = 780;
        const op = L.animal(g, 'opab', { x: ox, y: oy, length: OL, facing: 'left', t: stepT(T, 10), tail: { amp: 0.1, hz: 1.2 }, breathe: 0.012, shadow: false });
        const eyeAt = [14.0, 14.7, 15.4, 16.1, 16.8];
        eyeAt.forEach((t0, i) => {
          const k = g.p(t, t0, t0 + 0.4);
          L.eyeIcon(g, 1090 + i * 100, 300, 34, { alpha: 0.28 + 0.72 * k, iris: '#7a5a2a' });
          if (k > 0 && k < 1) L.star4(g, 1090 + i * 100, 300, 40 * (1 - k) + 6, 1 - k, 0, '#fff8d0');
        });
        L.chip(g, '5 con mắt!', 1290, 230, { icon: '👁️', alpha: g.p(t, 13.8, 14.6), border: '#ffe08a', size: 32 });
        L.chip(g, 'Opabinia', 1290, 150, { alpha: g.p(t, 13.2, 14.0) * (1 - g.p(t, 17.6, 18.4)), border: '#9dffc0', size: 36 });
        L.pointer(g, 'Chiếc vòi dài trước đầu', 1050, 860, op.x - op.w * 0.45, op.y + op.h * 0.32, { alpha: g.p(t, 17.0, 18.0), border: '#ffb347', size: 30 });
      }
      seaFront(g, T, 30);
      g.text.era('Những con kỳ quặc', g.p(t, 0.3, 1.3) * (1 - g.p(t, 3.0, 3.8)), { sub: 'Hallucigenia và Opabinia' });
      return;
    }

    // ================= b5: Pikaia + teaser =================
    {
      L.waterGrad(g, [[0, '#2c86a2'], [0.5, '#165a78'], [1, '#08283c']]);
      L.shafts(g, T, { count: 7, alpha: 0.1, x0: 200, x1: 1700, color: '#cfffff', len: 1000 });
      L.haze(g, T, { count: 8, color: '#3a9ab0', alpha: 0.08, size: [200, 420], seed: 's05b5', y0: 200, y1: 900 });
      // shore appears at the very end
      const shore = g.p(t, 18.2, 20.0, 'inOutCubic');
      if (shore > 0) {
        ctx.save(); ctx.globalAlpha = shore;
        const sg = ctx.createLinearGradient(0, 640, 0, 1080);
        sg.addColorStop(0, '#d9c890'); sg.addColorStop(1, '#8e7e52');
        ctx.fillStyle = sg;
        ctx.beginPath(); ctx.moveTo(900, 1100); ctx.quadraticCurveTo(1060, 900, 1300, 800); ctx.quadraticCurveTo(1600, 690, 1960, 680); ctx.lineTo(1960, 1100); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(900 + 30 * Math.sin(T), 1100); ctx.quadraticCurveTo(1060, 900, 1300, 800); ctx.quadraticCurveTo(1600, 690, 1960, 680); ctx.stroke();
        ctx.restore();
      }
      // Pikaia
      const famK = g.p(t, 9.2, 10.4, 'inOutCubic');
      const ps = L.lerpN(560, 400, famK);
      const px = L.lerpN(640, 400, famK) + 14 * Math.sin(T * 0.6), py = L.lerpN(520, 520, famK) + 12 * Math.sin(T * 0.9);
      const prot = -0.18 + 0.07 * Math.sin(T * 0.8);
      const xray = g.p(t, 5.9, 7.2) * (1 - 0.0);
      ctx.save();
      ctx.translate(px, py); ctx.rotate(prot);
      g.fx.glow(0, 0, ps * 0.8, '#7fd0ff', 0.12);
      ctx.restore();
      const pk = L.animal(g, 'pika', { x: px, y: py, height: ps, facing: 'left', t: stepT(T, 10), breathe: 0.012, alpha: 1 - 0.45 * xray, shadow: false, tilt: 0 });
      // glowing spine rod in image coordinates (scaled with the picture)
      if (xray > 0) {
        const sc = pk.scale, iw = 1002, ih = 1006;
        const pts = [[70, 372], [250, 214], [500, 112], [745, 168], [875, 322], [915, 505], [850, 690], [680, 806], [430, 872], [185, 928]];
        ctx.save();
        ctx.translate(px, py);
        ctx.scale(sc, sc);
        ctx.translate(-iw / 2, -ih / 2);
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        const grow = g.p(t, 6.0, 8.0, 'linear');
        ctx.strokeStyle = 'rgba(120,230,255,0.28)'; ctx.lineWidth = 46;
        // smooth curve through the points (midpoint quadratics); frac = how much of it is drawn
        const mids = [];
        for (let i = 0; i < pts.length - 1; i++) mids.push([(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2]);
        const drawRod = (frac) => {
          const nSeg = pts.length - 2;                       // number of quadratic pieces
          const upto = frac * nSeg;
          ctx.beginPath();
          ctx.moveTo(pts[0][0], pts[0][1]);
          ctx.lineTo(mids[0][0], mids[0][1]);
          for (let i = 1; i <= nSeg; i++) {
            const k = Math.min(1, Math.max(0, upto - (i - 1)));
            if (k <= 0) break;
            const x0 = mids[i - 1][0], y0 = mids[i - 1][1], cx2 = pts[i][0], cy2 = pts[i][1], x1 = mids[i][0], y1 = mids[i][1];
            // sample the quadratic up to parameter k
            const n = 8;
            for (let j = 1; j <= n; j++) {
              const u = (k * j) / n, v = 1 - u;
              ctx.lineTo(v * v * x0 + 2 * v * u * cx2 + u * u * x1, v * v * y0 + 2 * v * u * cy2 + u * u * y1);
            }
          }
          ctx.stroke();
        };
        drawRod(grow);
        ctx.strokeStyle = 'rgba(220,255,255,0.95)'; ctx.lineWidth = 16;
        drawRod(grow);
        ctx.restore();
      }
      // family reveal
      const fish = g.p(t, 13.8, 14.8, 'outBack'), rex = g.p(t, 15.4, 16.4, 'outBack'), kid = g.p(t, 16.9, 17.9, 'outBack');
      const fade = 1 - g.p(t, 18.4, 19.2);   // fully gone: no ghost chips under the teaser (review m9)
      const link = (x1, y1, x2, y2, k) => {
        if (k <= 0) return;
        ctx.save(); ctx.globalAlpha = Math.min(1, k) * fade; ctx.strokeStyle = 'rgba(255,240,170,0.7)'; ctx.lineWidth = 6; ctx.setLineDash([4, 14]); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo((x1 + x2) / 2, Math.min(y1, y2) - 120, x2, y2); ctx.stroke(); ctx.restore();
      };
      link(px + 150, py - 60, 1080, 470, fish);
      link(px + 150, py - 20, 1380, 640, rex);
      link(px + 150, py - 80, 1690, 560, kid);
      ctx.save(); ctx.globalAlpha = fade;
      fishPic(g, 1080, 470 + 10 * Math.sin(T * 1.1), 220 * fish, 1, T, fish);
      if (rex > 0) { ctx.save(); ctx.globalAlpha = Math.min(1, rex) * fade; L.animal(g, 'trex', { x: 1400, y: 760, length: 400 * Math.min(1, rex), facing: 'left', t: stepT(T, 10), silhouette: 0.0, tint: '#7a8a94', breathe: 0.008, shadow: false }); ctx.restore(); }
      if (kid > 0) { ctx.save(); ctx.globalAlpha = Math.min(1, kid); L.child(g, 1710, 760, 250 * Math.min(1, kid), { t: T, wave: true }); ctx.restore(); }
      ctx.restore();
      L.chip(g, 'cá', 1080, 590, { alpha: fish * fade, border: '#ffb347', size: 30 });
      L.chip(g, 'khủng long', 1400, 800, { alpha: rex * fade, border: '#ffb347', size: 30 });
      L.chip(g, 'chúng ta!', 1710, 800, { icon: '💛', alpha: kid * fade, border: '#ffe08a', size: 32 });
      // teaser: land ahead
      if (shore > 0) {
        fishPic(g, 1000 + 30 * Math.sin(T * 0.6), 700 + 8 * Math.sin(T), 190, 1, T, shore * 0.95);
        L.question(g, 1560, 520, 190 * shore, shore, T);
        L.chip(g, 'Bò lên đất liền thế nào nhỉ?', 1480, 290, { icon: '🏝️', alpha: g.p(t, 18.6, 19.6), border: '#ffe08a', size: 38 });
        ctx.save(); ctx.globalAlpha = shore * (0.6 + 0.4 * Math.sin(T * 4)); ctx.fillStyle = '#ffe08a'; ctx.font = `800 80px ${L.FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('➜', 1190 + 20 * Math.sin(T * 3), 700); ctx.restore();
      }
      seaFront(g, T, 24);
      g.text.era('Pikaia', g.p(t, 0.3, 1.3) * (1 - g.p(t, 5.0, 5.8)), { sub: 'bé nhỏ, mảnh như dải ruy băng' });
      L.chip(g, 'Mảnh như dải ruy băng', 960, 200, { icon: '🎀', alpha: g.p(t, 0.8, 1.8) * (1 - g.p(t, 5.4, 6.0)), border: '#9fe0ff', size: 34 });
      L.chip(g, 'Sợi cứng như thanh que dọc lưng', 1260, 260, { alpha: g.p(t, 6.2, 7.2) * (1 - g.p(t, 9.0, 9.8)), border: '#9fffff', size: 32 });
      L.chip(g, 'Họ hàng xa xưa của loài có xương sống', 1180, 190, { icon: '🦴', alpha: g.p(t, 9.6, 10.6) * (1 - g.p(t, 17.6, 18.2)), border: '#ffe08a', size: 32 });
    }
  },
};
