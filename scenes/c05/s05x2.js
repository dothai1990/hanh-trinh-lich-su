/**
 * scenes/c05/s05x2.js — c05s05x2 "Hòn đá giữ chú chim cổ" (explore of c05s05, iteration 3).
 *
 * Role:      b1 (reveal 'dust') a limestone slab with the spread-wing Berlin Archaeopteryx fossil under the dust,
 *               feather imprints glow one by one, close-up circles on wing and tail;
 *            b2 back in time: a shallow lagoon (Solnhofen), Archaeopteryx glides, falls into the water, sinks,
 *               fine mud settles in four stepped layers, an X-ray view of the skeleton, 1859 -> 1861 timeline;
 *            b3 size line-up (Archaeopteryx / crow / hen / child), "about a dozen skeletons" counter, the cow story.
 * Inputs:    scene contract (spec §3.1); images fossil (c05/archaeopteryx_fossil photo), archae, hen (c05/chicken);
 *            narration content/explore/c05.json (c05s05x2-b1..b3; mp3 16.2 / 23.6 / 17.1 s).
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic; the frame at t = 0 of b1 already shows the slab (the engine's dust cover lies on top);
 *            the 1861 / Darwin / cow statements are phrased as in the narration ("người ta kể", "khoảng").
 * Failure:   missing image -> engine placeholder.
 */
import * as L from './_lib.js';
import * as X from './_explore_wp4.js';

const DUR = [11, 11, 10];
const MORNING = { ...L.SKY.cretaceous, top: '#3a69a6', mid: '#efc58c', low: '#fde9ba', haze: '#f6dcae', sun: '#fff4d2' };
const LAGOON = { top: '#4f86b8', mid: '#f2c58e', low: '#fdebc4', haze: '#f6dcae', sun: '#fff4d2', far: '#c8a58e' };
const WL = 560;            // waterline (b2)
const FLOOR = 880;         // mud floor (b2)

// ------------------------------------------------------------------ b1
const PH = 780, PW = Math.round(PH * 1776 / 2400), PX = 960 - PW / 2, PY = 120;
/** photo-relative point -> screen (with the slow zoom z about the photo centre). */
const pp = (u, v, z) => ({ x: 960 + (PX + u * PW - 960) * z, y: (PY + PH / 2) + (PY + v * PH - (PY + PH / 2)) * z });

function museum(g, T) {
  const ctx = g.ctx;
  const bg = ctx.createLinearGradient(0, 0, 0, 1080);
  bg.addColorStop(0, '#1a2336'); bg.addColorStop(1, '#0a0e18');
  ctx.fillStyle = bg; ctx.fillRect(-100, -100, 2120, 1280);
  g.fx.glow(960, 480, 760, '#ffe2a8', 0.2);
  g.fx.glow(260, 200, 420, '#4a6aa8', 0.16);
  g.fx.glow(1700, 880, 460, '#a86a3a', 0.14);
  L.motes(g, T, { count: 60, color: '#ffe8c0', alpha: 0.3, wind: 8, seed: 'x2-m', size: 2.4 });
}

// ------------------------------------------------------------------ b2
/** Schematic bone drawing of the bird, centred at (cx,cy), facing right. */
function skeleton(g, cx, cy, s, a, T) {
  if (a <= 0) return;
  const c = g.ctx;
  c.save(); c.globalAlpha *= a; c.translate(cx, cy); c.scale(s, s); c.lineCap = 'round'; c.lineJoin = 'round';
  g.fx.glow(0, -20 * s, 200 * s, '#fff0c0', 0.35 * (0.8 + 0.2 * Math.sin(T * 2.2)));
  c.strokeStyle = '#fff4d8'; c.fillStyle = '#fff4d8';
  c.lineWidth = 5;
  c.beginPath(); c.moveTo(-110, 8); c.quadraticCurveTo(-30, -6, 60, -14); c.stroke();                 // spine
  c.lineWidth = 3;
  for (let i = 0; i < 7; i++) { c.beginPath(); c.moveTo(-34 + i * 11, -8 - i * 0.6); c.quadraticCurveTo(-30 + i * 11, 14, -22 + i * 11, 22); c.stroke(); }   // ribs
  c.lineWidth = 4;
  c.beginPath(); c.moveTo(60, -14); c.quadraticCurveTo(84, -34, 102, -30); c.stroke();                // neck
  c.beginPath(); c.ellipse(112, -30, 12, 8, 0.1, 0, Math.PI * 2); c.fill();                           // skull
  c.beginPath(); c.moveTo(122, -31); c.lineTo(134, -28); c.lineTo(122, -26); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(20, -14); c.lineTo(-10, -62); c.lineTo(-52, -86); c.stroke();               // wing bones up
  c.beginPath(); c.moveTo(28, -14); c.lineTo(52, -68); c.lineTo(96, -88); c.stroke();
  c.lineWidth = 2;
  for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(-52 + i * 4, -86 + i * 1.5); c.lineTo(-96 + i * 7, -120 + i * 8); c.stroke(); }
  for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(96 - i * 4, -88 + i * 2); c.lineTo(138 - i * 6, -118 + i * 9); c.stroke(); }
  c.lineWidth = 4;
  c.beginPath(); c.moveTo(-6, 4); c.lineTo(-18, 34); c.lineTo(-4, 52); c.stroke();                    // legs
  c.beginPath(); c.moveTo(6, 2); c.lineTo(14, 32); c.lineTo(30, 50); c.stroke();
  c.lineWidth = 2;
  for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(-110, 8); c.lineTo(-190, 4 + i * 14); c.stroke(); }   // long bony tail with feathers
  c.restore();
}

function timeline(g, k, T) {
  if (k <= 0) return;
  const c = g.ctx;
  const x0 = 1160, x1 = 1700, y = 330;
  c.save(); c.globalAlpha *= k;
  c.fillStyle = 'rgba(8,12,24,0.7)'; c.strokeStyle = 'rgba(255,226,168,0.6)'; c.lineWidth = 3;
  c.beginPath(); if (c.roundRect) c.roundRect(x0 - 110, y - 120, x1 - x0 + 250, 270, 26); else c.rect(x0 - 110, y - 120, x1 - x0 + 250, 270); c.fill(); c.stroke();
  c.strokeStyle = '#ffe2a8'; c.lineWidth = 6; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke();
  [[x0, '1859', '#9fe0ff', 'Darwin viết sách'], [x1, '1861', '#ffd27a', 'tìm thấy lông vũ']].forEach(([x, yr, col, sub]) => {
    c.fillStyle = col; c.beginPath(); c.arc(x, y, 14, 0, Math.PI * 2); c.fill();
    g.text.label(yr, x, y + 48, { size: 40, color: col });
    g.text.label(sub, x, y + 96, { size: 26, color: '#fff3dc' });
  });
  // book (Darwin) and feather (the find)
  c.fillStyle = '#3a7ac8'; c.strokeStyle = '#d8ecff'; c.lineWidth = 3;
  c.beginPath(); c.rect(x0 - 28, y - 78, 56, 42); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(x0, y - 78); c.lineTo(x0, y - 36); c.stroke();
  L.feather(g, x1, y - 56, 66, 0.9 + 0.1 * Math.sin(T * 2), '#f4ead2', 1);
  g.text.label('2 năm', (x0 + x1) / 2, y - 28, { size: 36, color: '#ffe2a8', box: true });
  c.restore();
}

// ------------------------------------------------------------------ scene
export default {
  id: 'c05s05x2',
  images: { fossil: 'c05/archaeopteryx_fossil', archae: 'c05/archaeopteryx', hen: 'c05/chicken' },
  ambient: { name: 'wind', vol: 0.08 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Bấm để xem tiếp', hotspot: { x: 960, y: 520 },
      reveal: { cover: 'dust', need: 0.6, hint: 'Phủi bụi đá nào!' },
      sfx: [{ at: 0.3, name: 'sparkle', opts: { vol: 0.5 } }, { at: 8.2, name: 'chime', opts: { vol: 0.45 } }, { at: 9.5, name: 'chime', opts: { vol: 0.45, pitch: 1.2 } }, { at: 10.8, name: 'chime', opts: { vol: 0.5, pitch: 1.5 } }, { at: 12.2, name: 'sparkle', opts: { vol: 0.4 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Bấm để xem tiếp', hotspot: { x: 1180, y: 860 },
      sfx: [{ at: 0.4, name: 'water', opts: { dur: 5, vol: 0.18 } }, { at: 0.6, name: 'chirp', opts: { vol: 0.35 } }, { at: 7.0, name: 'splash', opts: { vol: 0.5 } }, { at: 8.8, name: 'water', opts: { dur: 4, vol: 0.2 } }, { at: 9.6, name: 'pop', opts: { vol: 0.3, pitch: 0.7 } }, { at: 10.5, name: 'pop', opts: { vol: 0.3, pitch: 0.7 } }, { at: 11.4, name: 'pop', opts: { vol: 0.3, pitch: 0.7 } }, { at: 12.5, name: 'chime', opts: { vol: 0.5 } }, { at: 18.8, name: 'chirp', opts: { vol: 0.3 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Bấm để xem tiếp', hotspot: { x: 1000, y: 780 },
      sfx: [{ at: 0.6, name: 'chirp', opts: { vol: 0.35 } }, { at: 3.5, name: 'chirp', opts: { vol: 0.35, pitch: 0.8 } }, { at: 5.2, name: 'pop', opts: { vol: 0.4 } }, { at: 8.6, name: 'chime', opts: { vol: 0.35 } }, { at: 13.0, name: 'whoosh', opts: { vol: 0.3 } }, { at: 15.0, name: 'pop', opts: { vol: 0.4 } }] },
  ],

  render(g, b, t) {
    const T = g.time;
    const ctx = g.ctx;
    const bb = Math.max(b, 0), tt = b < 0 ? 0 : t;
    const ts = g.stepped(tt, 12);

    // ==================================================== b1: the slab under the dust
    if (bb === 0) {
      museum(g, T);
      const z = 1 + 0.05 * g.p(tt, 0, 18, 'linear');
      const fossil = g.img('fossil');
      ctx.save();
      ctx.translate(960, PY + PH / 2); ctx.scale(z, z); ctx.translate(-960, -(PY + PH / 2));
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.ellipse(960, PY + PH + 30, PW * 0.62, 26, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4a4234'; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(PX - 18, PY - 14, PW + 36, PH + 36, 16); else ctx.rect(PX - 18, PY - 14, PW + 36, PH + 36); ctx.fill();   // slab thickness
      X.photo(g, fossil, PX, PY, PW, PH, { r: 8, border: '#8a7c62', bw: 6 });
      ctx.restore();
      // feather imprints glow one by one (additive, elliptical)
      const glows = [{ u: 0.26, v: 0.2, rx: 150, ry: 80, rot: -0.6, at: 8.2 }, { u: 0.8, v: 0.5, rx: 120, ry: 70, rot: 0.3, at: 9.5 }, { u: 0.3, v: 0.8, rx: 130, ry: 60, rot: 1.0, at: 10.8 }];
      glows.forEach((gl) => {
        const k = g.p(tt, gl.at, gl.at + 1.1);
        const q = pp(gl.u, gl.v, z);
        X.glowEll(g, q.x, q.y, gl.rx * z, gl.ry * z, gl.rot, '#ffe08a', 0.75 * k * (0.75 + 0.25 * Math.sin(T * 2.4 + gl.at)));
      });
      // close-up circles
      const wk = g.p(tt, 8.6, 9.6) * (b < 0 ? 0 : 1);
      const w0 = pp(0.8, 0.45, z), t0 = pp(0.3, 0.84, z);
      const img = fossil;
      if (wk > 0) {
        ctx.save(); ctx.globalAlpha = wk * 0.8; ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 3; ctx.setLineDash([12, 8]);
        ctx.beginPath(); ctx.moveTo(w0.x, w0.y); ctx.lineTo(1480, 560); ctx.stroke(); ctx.restore();
        X.photo(g, img, 1330, 380, 400, 400, { sx: 1085, sy: 612, sw: 600, sh: 600, circle: true, alpha: wk, border: '#ffe2a8' });
        g.text.label('lông cánh', 1530, 830, { size: 34, color: '#ffe2a8', alpha: wk, box: true });
      }
      const tk = g.p(tt, 10.6, 11.6) * (b < 0 ? 0 : 1);
      if (tk > 0) {
        ctx.save(); ctx.globalAlpha = tk * 0.8; ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 3; ctx.setLineDash([12, 8]);
        ctx.beginPath(); ctx.moveTo(t0.x, t0.y); ctx.lineTo(430, 640); ctx.stroke(); ctx.restore();
        X.photo(g, img, 190, 440, 400, 400, { sx: 268, sy: 1620, sw: 600, sh: 600, circle: true, alpha: tk, border: '#ffe2a8' });
        g.text.label('lông đuôi', 390, 890, { size: 34, color: '#ffe2a8', alpha: tk, box: true });
      }
      L.chip(g, 'Phiến đá vôi', 330, 250, { icon: '🪨', alpha: g.p(tt, 2.8, 3.6) * (1 - g.p(tt, 8.0, 8.8)), border: '#ffb347', size: 34 });
      L.chip(g, 'vùng Solnhofen, nước Đức', 330, 320, { alpha: g.p(tt, 3.2, 4.0) * (1 - g.p(tt, 8.0, 8.8)), border: '#ffb347', size: 28 });
      L.chip(g, 'Archaeopteryx', 330, 250, { alpha: g.p(tt, 12.0, 12.8), border: '#ffd27a', size: 38 });
      L.chip(g, 'khoảng 150 triệu năm trước', 330, 320, { alpha: g.p(tt, 12.4, 13.2), border: '#ffd27a', size: 28 });
      L.chip(g, 'Một trong những loài giống', 1590, 250, { icon: '🪶', alpha: g.p(tt, 13.2, 14.0), border: '#9fe08a', size: 28 });
      L.chip(g, 'chim cổ nhất ta biết', 1590, 310, { alpha: g.p(tt, 13.5, 14.3), border: '#9fe08a', size: 28 });
      if (b < 0) g.text.era('Hòn đá giữ chú chim cổ', 1, { sub: 'khám phá thêm · hóa thạch Archaeopteryx' });
      else g.text.era('Bộ xương dang cánh', g.p(tt, 0.3, 1.3) * (1 - g.p(tt, 6, 7)), { sub: 'nằm yên trong đá hàng trăm triệu năm' });
      return;
    }

    // ==================================================== b2: how it became a fossil
    if (bb === 1) {
      const cam = L.pan(T, { ax: 10, ay: 2 });
      L.drawSky(g, LAGOON, { horizon: WL });
      L.sun(g, 1420, 300, 56, LAGOON, 1);
      L.clouds(g, T, { y0: 90, y1: 330, count: 5, color: '#fff0d8', alpha: 0.35, speed: 5, seed: 'x2-c' });
      const isl = L.bake(g, 'x2-isl', 380, 260, (c) => {
        L.ridge(c, 'x2-i1', { base: 560, amp: 90, color: '#b9b2a0', fade: '#d8c9a8', freq: 0.6, bottom: 640 });
        const r = g.rng('x2-trees');
        for (let i = 0; i < 9; i++) L.cycad(c, 120 + i * 210 + r() * 90, 548 + r() * 10, 70 + r() * 50, { seed: 'x2c' + i });
        L.ridge(c, 'x2-i2', { base: 592, amp: 40, color: '#a9a290', fade: '#cdbf9e', freq: 1.4, bottom: 640 });
      });
      L.put(g, isl, cam, 0.15);
      // water: shallow turquoise, lighter near the surface, mud floor below
      const wg = ctx.createLinearGradient(0, WL, 0, 1080);
      wg.addColorStop(0, '#79cfd0'); wg.addColorStop(0.5, '#2f9aa6'); wg.addColorStop(1, '#14586a');
      ctx.fillStyle = wg; ctx.fillRect(-100, WL, 2120, 560);
      const rr = g.rng('x2-glint');
      ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (let i = 0; i < 26; i++) { const x = rr() * 1920, y = WL + 12 + rr() * 90, w = 30 + rr() * 80, ph = Math.sin(T * 0.8 + i) * 12; ctx.beginPath(); ctx.moveTo(x + ph, y); ctx.lineTo(x + w + ph, y); ctx.stroke(); }
      ctx.restore();
      // pale limestone islets in the lagoon (baked once)
      const islets = g.layer('x2-islets', 1920, 160, (c) => {
        [[300, 70, 190], [1120, 80, 150], [1680, 66, 170]].forEach(([x, y, w], i) => {
          const gr = c.createLinearGradient(0, y - 40, 0, y + 30); gr.addColorStop(0, '#e6dcc0'); gr.addColorStop(1, '#b8a888');
          c.fillStyle = gr; c.beginPath(); c.ellipse(x, y, w, 22, 0, Math.PI, 0); c.fill();
          const r = g.rng('x2-is' + i);
          for (let k = 0; k < 3; k++) L.cycad(c, x - w * 0.5 + k * w * 0.5 + r() * 20, y - 6, 36 + r() * 16, { seed: 'x2is' + i + k });
        });
      });
      ctx.drawImage(islets, 0, WL - 74 + 4 * Math.sin(T * 0.7));
      // mud floor
      const floorY = (x) => FLOOR + 14 * Math.sin(x * 0.006) + 6 * Math.sin(x * 0.019);
      ctx.fillStyle = '#7a6a4e'; ctx.beginPath(); ctx.moveTo(-100, 1100); ctx.lineTo(-100, floorY(-100));
      for (let x = -100; x <= 2020; x += 40) ctx.lineTo(x, floorY(x));
      ctx.lineTo(2020, 1100); ctx.closePath(); ctx.fill();
      ctx.save(); ctx.globalAlpha = 0.2; ctx.fillStyle = '#2f9aa6'; ctx.fillRect(-100, WL, 2120, 560); ctx.restore();

      // the bird
      const gl = g.p(tt, 0.4, 7.0, 'inOutSine');
      const sink = g.p(tt, 7.0, 8.7, 'outQuad');
      const bx = g.lerp(-140, 1180, gl), by = tt < 7 ? 320 + 240 * gl * gl : g.lerp(WL, FLOOR - 8, sink);
      const under = tt >= 7.0;
      const ba = 1 - 0.0 * sink;
      L.animal(g, 'archae', { x: bx, y: by, length: 360, facing: 'right', t: g.stepped(tt, 14), alpha: ba, shadow: false, breathe: 0,
        flap: tt < 7 ? { p: tt * 2.0 } : sink < 1 ? { p: tt * 0.8 } : null, tilt: under ? 0.35 * (1 - sink) : -0.15 * (1 - gl), tint: under ? '#a6c8c8' : null });
      // splash
      if (tt >= 7.0 && tt < 8.2) {
        const k = tt - 7.0;
        g.fx.particles({ seed: 'x2-splash', count: 40, t: k, origin: { x: 1180, y: WL }, originSpread: 30, speed: [120, 420], angle: [-Math.PI * 0.9, -Math.PI * 0.1], life: [0.5, 1.1], size: [2, 6], colors: ['#ffffff', '#bfeaf0'], gravity: 900, shape: 'glow', blend: 'lighter', alpha: 0.8 });
        ctx.save(); ctx.strokeStyle = `rgba(255,255,255,${0.6 * (1 - k / 1.2)})`; ctx.lineWidth = 4;
        for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.ellipse(1180, WL + 4, (k - i * 0.25) * 170, (k - i * 0.25) * 22, 0, 0, Math.PI * 2); if (k - i * 0.25 > 0) ctx.stroke(); }
        ctx.restore();
      }
      // fine mud settles in four stepped layers (cream, grey, tan, cream)
      const cols = ['#e6d4a0', '#9a9078', '#c9a468', '#efe2bc'];
      const rise = [0, 1, 2, 3].map((i) => g.stepped(g.p(tt, 8.7 + i * 0.95, 9.6 + i * 0.95, 'linear'), 8));
      const xray = g.p(tt, 12.4, 13.6);
      for (let i = 0; i < 4; i++) {
        if (rise[i] <= 0) continue;
        const top = (x) => floorY(x) - 58 * (i + 1) * rise[i] + 5 * Math.sin(x * 0.013 + i * 2);
        ctx.save();
        ctx.globalAlpha = 0.97 - 0.55 * xray;
        ctx.fillStyle = cols[i];
        ctx.beginPath(); ctx.moveTo(-100, 1100); ctx.lineTo(-100, top(-100));
        for (let x = -100; x <= 2020; x += 40) ctx.lineTo(x, top(x));
        ctx.lineTo(2020, 1100); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(70,52,30,0.55)'; ctx.lineWidth = 4; ctx.beginPath(); for (let x = -100; x <= 2020; x += 40) (x === -100 ? ctx.moveTo(x, top(x)) : ctx.lineTo(x, top(x))); ctx.stroke();
        ctx.restore();
      }
      // falling silt specks while it settles
      if (tt > 8.7 && tt < 13) g.fx.fall({ seed: 'x2-silt', count: 90, t: T, kind: 'dust', alpha: 0.5, wind: 6 });
      ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 4; ctx.beginPath();
      for (let x = -100; x <= 2020; x += 30) { const y = WL + 3 * Math.sin(x * 0.02 + T * 1.6); x === -100 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
      ctx.stroke(); ctx.restore();
      // X-ray skeleton
      skeleton(g, 1230, FLOOR - 120, 1.25, xray, T);
      L.chip(g, 'Đầm nước nông gần Solnhofen · ~150 triệu năm trước', 960, 190, { alpha: g.p(tt, 0.8, 1.6) * (1 - g.p(tt, 7.6, 8.4)), border: '#ffb347', size: 32 });
      L.chip(g, 'Bùn mịn phủ lên, lớp chồng lớp', 960, 190, { icon: '🟫', alpha: g.p(tt, 9.0, 9.8) * (1 - g.p(tt, 12.0, 12.8)), border: '#d8caa6', size: 34 });
      L.chip(g, '1861: tìm thấy một chiếc lông, rồi cả bộ xương', 960, 190, { icon: '🪶', alpha: g.p(tt, 12.8, 13.6) * (1 - g.p(tt, 18.0, 18.8)), border: '#ffe08a', size: 34 });
      timeline(g, g.p(tt, 18.8, 19.8), T);
      if (b < 0) g.text.era('Hòn đá giữ chú chim cổ', 1, { sub: 'khám phá thêm · bùn hóa thành đá' });
      else g.text.era('Từ chú chim thành hóa thạch', g.p(tt, 0.3, 1.3) * (1 - g.p(tt, 5, 6)), { sub: 'câu chuyện của bùn và thời gian' });
      L.motes(g, T, { count: 24, color: '#fff2c8', alpha: 0.25, wind: 8, seed: 'x2-m2', size: 2 });
      return;
    }

    // ==================================================== b3: how big, how rare
    {
      const cam = L.pan(T, { ax: 14, ay: 3 });
      const env = L.envCretaceous(g, cam, T, { pal: MORNING });
      env.sky(); env.far(); env.ground(); env.mid();
      L.wash(g, '#0a1020', 0.2);
      const ppm = 520, gy = 900;
      const dim = 1 - g.p(tt, 12.4, 13.2);
      const items = [
        { id: 'archae', x: 430, at: 0.4, lab: 'Archaeopteryx ≈ 50 cm', sub: 'cỡ con quạ' },
        { id: 'crow', x: 770, at: 1.2, lab: 'con quạ', sub: '' },
        { id: 'hen', x: 1130, at: 3.4, lab: 'con gà ≈ 65 cm', sub: '' },
        { id: 'child', x: 1560, at: 5.0, lab: 'bạn nhỏ ≈ 1,2 m', sub: '' },
      ];
      // metre ruler on the left
      const rk = g.p(tt, 0.2, 1.0) * dim;
      if (rk > 0) {
        ctx.save(); ctx.globalAlpha = rk; ctx.strokeStyle = '#ffe2a8'; ctx.fillStyle = '#ffe2a8'; ctx.lineWidth = 4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(150, gy); ctx.lineTo(150, gy - 1.2 * ppm); ctx.stroke();
        for (let i = 0; i <= 12; i++) { ctx.beginPath(); ctx.moveTo(150, gy - i * 0.1 * ppm); ctx.lineTo(150 + (i % 5 === 0 ? 34 : 18), gy - i * 0.1 * ppm); ctx.stroke(); }
        ctx.restore();
        g.text.label('1 m', 100, gy - ppm, { size: 28, color: '#ffe2a8', alpha: rk });
        g.text.label('50 cm', 88, gy - 0.5 * ppm, { size: 24, color: '#ffe2a8', alpha: rk });
      }
      items.forEach((it) => {
        const k = g.p(tt, it.at, it.at + 0.7, 'outBack') * dim;
        if (k <= 0) return;
        const st = g.stepped(T, 10);
        ctx.save(); ctx.globalAlpha = Math.min(1, k);
        L.shadow(g, it.x, gy + 4, it.id === 'child' ? 130 : 300, 0.4);
        let top = gy;
        if (it.id === 'archae') { L.animal(g, 'archae', { x: it.x, y: gy, ppm, facing: 'right', t: st, tail: { amp: 0.03, hz: 0.5 }, head: { lift: 0.04 * Math.sin(T) }, shadow: false }); top = gy - 140; }
        else if (it.id === 'crow') { X.critter(g, 'crow', it.x, gy, 290, { facing: 1, rim: null }); top = gy - 215; }
        else if (it.id === 'hen') { L.animal(g, 'hen', { x: it.x, y: gy, ppm, facing: 'right', t: st, tail: { amp: 0.03, hz: 0.7 }, breathe: 0.015, shadow: false }); top = gy - 290; }
        else { L.child(g, it.x, gy, 1.2 * ppm, { t: T, wave: tt > 6.2 }); top = gy - 1.2 * ppm; }
        ctx.restore();
        g.text.label(it.lab, it.x, top - 40, { size: 32, color: it.id === 'child' ? '#ffe2a8' : '#fff3dc', alpha: k, box: true });
      });
      // "about a dozen skeletons in the whole world"
      const dz = 12;
      for (let i = 0; i < dz; i++) {
        const k = g.p(tt, 8.4 + i * 0.32, 8.9 + i * 0.32, 'outBack');
        if (k <= 0) continue;
        const x = 480 + i * 82, y = 270;
        ctx.save(); ctx.globalAlpha = Math.min(1, k) * (1 - g.p(tt, 12.4, 13.0)); ctx.translate(x, y); ctx.scale(0.5 + 0.5 * k, 0.5 + 0.5 * k); ctx.translate(-x, -y);
        X.photo(g, g.img('fossil'), x - 31, y - 42, 62, 84, { r: 6, border: '#f2e6c8', bw: 3 });
        ctx.restore();
      }
      L.chip(g, 'Cả thế giới chỉ có khoảng một chục bộ xương', 960, 190, { icon: '🦴', alpha: g.p(tt, 9.0, 10.0) * (1 - g.p(tt, 12.4, 13.0)), border: '#ffb347', size: 34 });
      // the cow story
      const ck = g.p(tt, 13.0, 14.0);
      if (ck > 0) {
        ctx.save(); ctx.globalAlpha = ck;
        X.quad(g, 520, 880, 440, { kind: 'cow', facing: 1, ph: T * 1.2, walk: 0.15 });
        g.fx.glow(1280, 640, 300, '#ffe2a8', 0.3);
        X.photo(g, g.img('fossil'), 1160, 470, 240, 324, { r: 10, border: '#f2e6c8', bw: 6, tilt: -0.05 });
        // swap arrows
        const sw = 0.5 + 0.5 * Math.sin(T * 2.2);
        ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(800, 600); ctx.quadraticCurveTo(960, 520, 1110, 600 + 4 * sw); ctx.moveTo(1090, 575); ctx.lineTo(1112, 602); ctx.lineTo(1080, 612); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(1110, 700); ctx.quadraticCurveTo(960, 780, 800, 700 - 4 * sw); ctx.moveTo(822, 726); ctx.lineTo(798, 698); ctx.lineTo(832, 688); ctx.stroke();
        ctx.restore();
        L.chip(g, 'Người ta kể: có bộ đã được đổi lấy một con bò!', 960, 190, { icon: '🐄', alpha: g.p(tt, 14.0, 15.0), border: '#ffb347', size: 34 });
      }
      if (b < 0) g.text.era('Hòn đá giữ chú chim cổ', 1, { sub: 'khám phá thêm · to cỡ nào, hiếm cỡ nào?' });
      else g.text.era('To cỡ nào? Hiếm cỡ nào?', g.p(tt, 0.3, 1.3) * (1 - g.p(tt, 5.0, 6.0)), { sub: 'Archaeopteryx và bạn nhỏ' });
      L.motes(g, T, { count: 30, color: '#fff2c8', alpha: 0.3, wind: 10, seed: 'x2-m3', size: 2 });
      env.near(T);
    }
  },
};
