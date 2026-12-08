/**
 * scenes/c05/s06x2.js — c05s06x2 "Ai đã sống sót?" (explore of c05s06, iteration 3).
 *
 * Role:      b1 a parade of survivors across a cold dawn landscape (crocodile, turtle, frog, small lizard, snake, a small
 *               ground bird silhouette; a shark in a water window), the big dinosaurs only faint grey shapes in the mist;
 *            b2 four "why" icons light up (small, burrow, fresh water, seeds/bugs) and a size scale: almost nothing bigger
 *               than a dog survived on land;
 *            b3 time-lapse (day and night flicker): the small mammal's family grows into cat, horse and elephant sized
 *               shapes, birds fan out across the sky, the crocodile stays almost the same.
 * Inputs:    scene contract (spec §3.1); images mammal (c05/small_mammal), trex, trike; the small ground bird is a code-drawn silhouette (X.critter 'groundbird', never the farm chicken);
 *            narration content/explore/c05.json (c05s06x2-b1..b3; mp3 20.1 / 20.5 / 21.2 s).
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic; silhouettes are code-drawn (croc, turtle, frog, lizard, snake, shark, dog, cat, horse,
 *            elephant); child-safe: the big dinosaurs only appear as faint shapes in the mist, nothing dies on screen.
 * Failure:   missing image -> engine placeholder.
 */
import * as L from './_lib.js';
import * as X from './_explore_wp4.js';

const DUR = [11, 11, 11];
const P = L.SKY;
const AFTER = L.mixPal(P.cold, P.dawn, 0.55);

function veilEnv(g, cam, T, pal, veil, sunAt = { x: 520, y: 330, k: 1 }) {
  const env = L.envCretaceous(g, cam, T, { pal });
  L.drawSky(g, pal, { horizon: 800 });                       // (env.sky() would add its own fixed sun)
  if (sunAt) L.sun(g, sunAt.x, sunAt.y, 60, pal, sunAt.k);
  L.clouds(g, T, { y0: 80, y1: 330, count: 6, color: '#ffe0b8', alpha: 0.3, speed: 4, seed: 'cre-c' });
  env.far(); env.ground(); env.mid();
  if (veil > 0) {                                                        // ash/cold veil over the baked trees
    const ctx = g.ctx;
    ctx.save(); ctx.globalAlpha = veil;
    const vg = ctx.createLinearGradient(0, 300, 0, 1080);
    vg.addColorStop(0, 'rgba(58,66,76,0)'); vg.addColorStop(0.25, 'rgba(70,78,88,1)'); vg.addColorStop(1, 'rgba(60,66,60,0.8)');
    ctx.fillStyle = vg; ctx.fillRect(-50, 300, L.W + 100, 790);
    ctx.restore();
  }
  return env;
}

// ------------------------------------------------------------------ b2 icons
function medallion(g, x, y, col, a, pop, drawFn) {
  if (a <= 0) return;
  const c = g.ctx;
  c.save(); c.globalAlpha *= Math.min(1, a);
  c.translate(x, y); c.scale(0.6 + 0.4 * pop, 0.6 + 0.4 * pop); c.translate(-x, -y);
  g.fx.glow(x, y, 240, col, 0.28 * a);
  c.fillStyle = 'rgba(8,12,24,0.78)'; c.strokeStyle = col; c.lineWidth = 6;
  c.beginPath(); c.arc(x, y, 148, 0, Math.PI * 2); c.fill(); c.stroke();
  c.save(); c.beginPath(); c.arc(x, y, 141, 0, Math.PI * 2); c.clip();
  c.translate(x, y); c.scale(1.25, 1.25); c.translate(-x, -y);
  drawFn(c, x, y);
  c.restore();
  c.restore();
}

// ------------------------------------------------------------------ scene
export default {
  id: 'c05s06x2',
  images: { mammal: 'c05/small_mammal', trex: 'c05/tyrannosaurus', trike: 'c05/triceratops' },
  ambient: { name: 'wind', vol: 0.14 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Bấm để xem tiếp', hotspot: { x: 960, y: 800 },
      sfx: [{ at: 2.8, name: 'thud', opts: { size: 'small', vol: 0.3 } }, { at: 6.9, name: 'chirp', opts: { vol: 0.25, pitch: 0.7 } }, { at: 9.4, name: 'chirp', opts: { vol: 0.3, pitch: 1.5 } }, { at: 12.9, name: 'chirp', opts: { vol: 0.3, pitch: 1.2 } }, { at: 13.8, name: 'water', opts: { dur: 3, vol: 0.4 } }, { at: 15.9, name: 'wind', opts: { dur: 4, vol: 0.3 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Bấm để xem tiếp', hotspot: { x: 960, y: 700 },
      sfx: [{ at: 3.6, name: 'pop', opts: { vol: 0.4 } }, { at: 5.8, name: 'pop', opts: { vol: 0.4, pitch: 1.2 } }, { at: 8.3, name: 'pop', opts: { vol: 0.4, pitch: 1.4 } }, { at: 10.6, name: 'pop', opts: { vol: 0.4, pitch: 1.6 } }, { at: 14.9, name: 'chime', opts: { vol: 0.4 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Bấm để xem tiếp', hotspot: { x: 1480, y: 700 },
      sfx: [{ at: 0.4, name: 'whoosh', opts: { vol: 0.3, pitch: 0.7 } }, { at: 3.6, name: 'pop', opts: { vol: 0.35 } }, { at: 5.8, name: 'pop', opts: { vol: 0.35, pitch: 0.8 } }, { at: 8.0, name: 'pop', opts: { vol: 0.4, pitch: 0.6 } }, { at: 9.6, name: 'chirp', opts: { vol: 0.35 } }, { at: 11.6, name: 'chime', opts: { vol: 0.3 } }, { at: 18.7, name: 'chime', opts: { vol: 0.45, pitch: 1.2 } }] },
  ],

  render(g, b, t) {
    const T = g.time;
    const ctx = g.ctx;
    const bb = Math.max(b, 0), tt = b < 0 ? 0 : t;
    const ts = g.stepped(tt, 10);

    // ==================================================== b1: the parade
    if (bb === 0) {
      const cam = L.pan(T, { ax: 14, ay: 3 });
      const env = veilEnv(g, cam, T, AFTER, 0.5);
      L.wash(g, '#101820', 0.12);
      // grey giants in the mist (faint)
      const gk = g.p(tt, 15.7, 17.2);
      if (gk > 0) {
        L.animal(g, 'trex', { x: 1230, y: 800, ppm: 44, facing: 'left', silhouette: 0.95, silhouetteColor: '#8a909c', alpha: 0.38 * gk, shadow: false, tail: { amp: 0.02, hz: 0.4 } });
        L.animal(g, 'trike', { x: 430, y: 812, ppm: 56, facing: 'right', silhouette: 0.95, silhouetteColor: '#8a909c', alpha: 0.38 * gk, shadow: false });
        L.mist(g, T, { y: 790, h: 120, color: '#aab4be', alpha: 0.35 * gk, count: 6, seed: 'x6b-mist' });
      }
      const cast = [
        { id: 'croc', slot: 300, y: 915, len: 430, name: 'cá sấu', t0: 2.6, nm: 6.8 },
        { id: 'turtle', slot: 650, y: 895, len: 240, name: 'rùa', t0: 3.8, nm: 8.0 },
        { id: 'frog', slot: 900, y: 915, len: 150, name: 'ếch', t0: 5.0, nm: 9.2 },
        { id: 'lizard', slot: 1170, y: 905, len: 250, name: 'thằn lằn nhỏ', t0: 6.2, nm: 10.4 },
        { id: 'snake', slot: 1480, y: 920, len: 330, name: 'rắn', t0: 7.4, nm: 11.6 },
        { id: 'bird', slot: 1760, y: 895, len: 210, name: 'chim nhỏ', t0: 8.6, nm: 12.8 },
      ];
      cast.forEach((a, i) => {
        const k = g.p(tt, a.t0, a.t0 + 4.0, 'inOutSine');
        const x = g.lerp(-260, a.slot, k);
        const moving = k > 0 && k < 0.995;
        const ph = ts * 7 + i * 1.3;
        if (tt < a.t0 - 0.01 && b >= 0) return;
        L.shadow(g, x, a.y + 4, a.len * 0.7, 0.3);
        X.critter(g, a.id === 'bird' ? 'groundbird' : a.id, x, a.y, a.len, { facing: 1, ph: moving ? ph : (a.id === 'frog' ? 0 : ph * 0.05), rim: 'rgba(255,224,170,0.95)', rimW: 3.4, color: a.id === 'snake' || a.id === 'lizard' ? '#2a3a22' : a.id === 'croc' ? '#26341f' : a.id === 'turtle' ? '#3a3a20' : a.id === 'bird' ? '#3a2e24' : '#2a4020' });
        const nk = g.p(tt, a.nm, a.nm + 0.6);
        g.text.label(a.name, a.slot, 790, { size: 34, color: '#fff3dc', alpha: nk, box: true });
      });
      // shark in a water window
      const wk = g.p(tt, 13.6, 14.6, 'outCubic');
      if (wk > 0) {
        ctx.save(); ctx.globalAlpha = wk;
        const wx = 1440, wy = 150, ww = 400, wh = 250;
        ctx.save(); ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(wx, wy, ww, wh, 24); else ctx.rect(wx, wy, ww, wh); ctx.clip();
        const wg = ctx.createLinearGradient(0, wy, 0, wy + wh); wg.addColorStop(0, '#7ad0e0'); wg.addColorStop(1, '#0f4a6a');
        ctx.fillStyle = wg; ctx.fillRect(wx, wy, ww, wh);
        ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 3;
        for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(wx + 20 + i * 70, wy + 30 + (i % 3) * 40 + 4 * Math.sin(T + i)); ctx.lineTo(wx + 60 + i * 70, wy + 30 + (i % 3) * 40 + 4 * Math.sin(T + i)); ctx.stroke(); }
        const sx = wx + 80 + ((tt * 40) % 260);
        X.critter(g, 'shark', sx, wy + 140, 150, { facing: 1, ph: ts * 5, color: '#16303c', rim: 'rgba(200,240,255,0.5)' });
        ctx.restore();
        ctx.strokeStyle = '#9fe0ff'; ctx.lineWidth = 5; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(wx, wy, ww, wh, 24); else ctx.rect(wx, wy, ww, wh); ctx.stroke();
        ctx.restore();
        g.text.label('cá mập', wx + ww / 2, wy + wh + 36, { size: 32, color: '#cfe6ff', alpha: wk, box: true });
      }
      L.chip(g, 'Sau thảm họa, ai còn sống?', 960, 190, { alpha: g.p(tt, 0.6, 1.4) * (1 - g.p(tt, 6.0, 6.8)), border: '#ffb347', size: 36 });
      L.chip(g, 'Đoàn diễu hành của những kẻ sống sót', 960, 190, { icon: '🎺', alpha: g.p(tt, 6.8, 7.6) * (1 - g.p(tt, 13.2, 14.0)), border: '#9fe08a', size: 34 });
      L.chip(g, 'Khủng long khổng lồ chỉ còn là bóng mờ trong sương', 960, 190, { alpha: g.p(tt, 15.9, 16.8), border: '#aab4be', size: 32 });
      if (b < 0) g.text.era('Ai đã sống sót?', 1, { sub: 'khám phá thêm · sau cú va chạm' });
      else g.text.era('Những kẻ sống sót', g.p(tt, 0.3, 1.3) * (1 - g.p(tt, 5.0, 6.0)), { sub: 'một buổi bình minh lạnh' });
      L.motes(g, T, { count: 30, color: '#dfe6ee', alpha: 0.3, wind: 10, seed: 'x6b-m', size: 2 });
      env.near(T);
      return;
    }

    // ==================================================== b2: why they survived
    if (bb === 1) {
      const cam = L.pan(T, { ax: 10, ay: 2 });
      const env = veilEnv(g, cam, T, AFTER, 0.4);
      L.wash(g, '#0a1020', 0.5);
      const shrink = g.p(tt, 13.2, 14.4, 'inOutCubic');
      ctx.save();
      const sc = g.lerp(1, 0.5, shrink), oy = g.lerp(0, -230, shrink);
      ctx.translate(960, 560 + oy); ctx.scale(sc, sc); ctx.translate(-960, -560);
      const icons = [
        { x: 340, at: 3.5, col: '#ffd27a', txt: 'Nhỏ nên ăn ít', draw: (c, x, y) => {
          L.animal(g, 'trex', { x: x - 20, y: y + 54, length: 230, facing: 'right', silhouette: 0.9, silhouetteColor: '#6a7080', alpha: 0.5, shadow: false, breathe: 0 });
          L.animal(g, 'mammal', { x: x + 40, y: y + 66, length: 90, facing: 'right', t: ts, shadow: false, tail: { amp: 0.04, hz: 0.7 } });
        } },
        { x: 740, at: 5.7, col: '#d9a070', txt: 'Trốn trong hang', draw: (c, x, y) => {
          const sg = c.createLinearGradient(0, y - 100, 0, y + 100); sg.addColorStop(0, '#6a8a4a'); sg.addColorStop(0.3, '#6a5238'); sg.addColorStop(1, '#2a1a12'); c.fillStyle = sg; c.fillRect(x - 120, y - 120, 240, 240);
          L.burrow(g, x, y + 20, 170);
          const peek = 0.5 + 0.5 * Math.sin(T * 1.2);
          c.save(); c.beginPath(); c.rect(x - 120, y - 120, 240, 150); c.clip();
          L.animal(g, 'mammal', { x: x + 10, y: y + 60 - 50 * peek, length: 110, facing: 'left', t: ts, shadow: false });
          c.restore();
        } },
        { x: 1140, at: 8.2, col: '#7fd0f0', txt: 'Sống ở nước ngọt', draw: (c, x, y) => {
          const wg = c.createLinearGradient(0, y - 100, 0, y + 100); wg.addColorStop(0, '#bfeaf8'); wg.addColorStop(1, '#2a7aa0'); c.fillStyle = wg; c.fillRect(x - 120, y - 120, 240, 240);
          c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 3; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(x - 90 + i * 36, y - 20 + i * 10); c.lineTo(x - 50 + i * 36, y - 20 + i * 10); c.stroke(); }
          c.strokeStyle = '#3f7a3a'; c.lineWidth = 6; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(x - 90 + i * 20, y + 110); c.quadraticCurveTo(x - 84 + i * 20, y + 40, x - 96 + i * 20 + 6 * Math.sin(T + i), y - 10); c.stroke(); }
          X.critter(g, 'turtle', x + 10, y + 52 + 4 * Math.sin(T * 1.4), 140, { facing: 1, ph: T * 2, color: '#2a3a20' });
        } },
        { x: 1540, at: 10.5, col: '#9fe08a', txt: 'Ăn hạt, sâu, đồ vụn', draw: (c, x, y) => {
          c.fillStyle = '#7a5a3a'; c.fillRect(x - 120, y - 120, 240, 240);
          c.fillStyle = '#9a7a52'; for (let i = 0; i < 14; i++) c.fillRect(x - 110 + (i * 53) % 220, y - 100 + (i * 37) % 200, 6, 4);
          c.fillStyle = '#4a2a14'; [[-50, 10, 0.5], [10, -30, -0.4], [50, 30, 0.9]].forEach(([dx, dy, rot]) => { c.save(); c.translate(x + dx, y + dy); c.rotate(rot); c.beginPath(); c.ellipse(0, 0, 18, 9, 0, 0, Math.PI * 2); c.fill(); c.restore(); });
          c.strokeStyle = '#e8a0a0'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 60, y + 60); c.quadraticCurveTo(x - 30, y + 30 + 8 * Math.sin(T * 3), x, y + 62); c.quadraticCurveTo(x + 20, y + 80, x + 50, y + 54); c.stroke();
          c.fillStyle = '#6aa84a'; c.beginPath(); c.ellipse(x + 40, y - 50, 40, 16, -0.5, 0, Math.PI * 2); c.fill();
        } },
      ];
      icons.forEach((ic) => {
        const k = g.p(tt, ic.at, ic.at + 0.7, 'outBack');
        medallion(g, ic.x, 560, ic.col, k, Math.min(1, k), ic.draw);
        g.text.label(ic.txt, ic.x, 770, { size: 38, color: ic.col, alpha: g.p(tt, ic.at + 0.2, ic.at + 0.9), box: true });
      });
      ctx.restore();
      // the size limit
      const sk = g.p(tt, 14.8, 15.8, 'outCubic');
      if (sk > 0) {
        const gy = 900, lim = 960;
        ctx.save(); ctx.globalAlpha = sk;
        ctx.fillStyle = 'rgba(8,12,24,0.55)'; ctx.fillRect(0, 560, 1920, 520);
        ctx.restore();
        L.shadow(g, 520, gy + 4, 260, 0.4 * sk);
        X.quad(g, 520, gy, 260, { kind: 'dog', facing: 1, ph: T * 1.6, walk: 0.08, alpha: sk });
        X.critter(g, 'groundbird', 280, gy, 150, { facing: 1, ph: 0, alpha: sk, rim: 'rgba(255,224,170,0.95)', rimW: 3.4, color: '#3a2e24' });
        L.animal(g, 'mammal', { x: 760, y: gy, length: 90, facing: 'left', t: ts, alpha: sk, shadow: false });
        ctx.save(); ctx.globalAlpha = sk; ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 5; ctx.setLineDash([16, 10]);
        ctx.beginPath(); ctx.moveTo(lim, 640); ctx.lineTo(lim, gy + 20); ctx.stroke(); ctx.restore();
        g.text.label('to cỡ con chó', 520, 700, { size: 36, color: '#9fe08a', alpha: sk, box: true });
        g.text.label('to hơn thế → hầu như không sống sót', 1440, 700, { size: 34, color: '#aab4be', alpha: sk, box: true });
        L.animal(g, 'trike', { x: 1280, y: gy, ppm: 60, facing: 'left', silhouette: 0.9, silhouetteColor: '#7a808c', alpha: 0.4 * sk, shadow: false });
        L.animal(g, 'trex', { x: 1640, y: gy - 20, ppm: 40, facing: 'left', silhouette: 0.9, silhouetteColor: '#7a808c', alpha: 0.3 * sk, shadow: false });
        L.chip(g, 'Hầu như không con vật nào to hơn con chó sống sót trên cạn', 960, 190, { icon: '🐕', alpha: g.p(tt, 15.4, 16.2), border: '#ffb347', size: 32 });
      }
      L.chip(g, 'Vì sao những con vật này sống sót?', 960, 190, { alpha: g.p(tt, 0.6, 1.4) * (1 - g.p(tt, 3.2, 3.8)), border: '#ffb347', size: 36 });
      if (b < 0) g.text.era('Ai đã sống sót?', 1, { sub: 'khám phá thêm · vì sao họ sống sót?' });
      else g.text.era('Bốn bí quyết sống sót', g.p(tt, 0.3, 1.3) * (1 - g.p(tt, 3.0, 3.8)), { sub: 'nhỏ, kín, gần nước, dễ ăn' });
      env.near(T);
      return;
    }

    // ==================================================== b3: time-lapse
    {
      const day = 0.5 + 0.5 * Math.sin(tt * 1.15 - 1.2);
      const cam = L.pan(T, { ax: 16, ay: 3 });
      const frac = (tt * 0.28) % 1;                                               // sun races across the sky
      const env = veilEnv(g, cam, T, L.mixPal(P.cold, P.cretaceous, day), 0.25 * (1 - g.p(tt, 6, 12)), { x: g.lerp(200, 1720, frac), y: 700 - 480 * Math.sin(Math.PI * frac), k: 0.4 + 0.6 * day });
      L.wash(g, '#0a1030', 0.4 * (1 - day));
      const gy = 890;
      const fadeM = 1 - 0.88 * g.p(tt, 11.4, 12.4);
      const shapes = [
        { at: 0.4, x: 330, lab: 'thú nhỏ', draw: (k, st) => L.animal(g, 'mammal', { x: 330, y: gy, length: 150 * k, facing: 'right', t: st, shadow: true, tail: { amp: 0.04, hz: 0.8 } }) },
        { at: 3.6, x: 700, lab: 'to bằng mèo', draw: (k, st) => X.quad(g, 700, gy, 240 * k, { kind: 'cat', facing: 1, ph: T * 2, walk: 0.1, color: '#2a1e1a' }) },
        { at: 5.8, x: 1110, lab: 'to bằng ngựa', draw: (k, st) => X.quad(g, 1110, gy, 400 * k, { kind: 'horse', facing: 1, ph: T * 1.6, walk: 0.1, color: '#2a1e1a' }) },
        { at: 8.0, x: 1560, lab: 'to bằng voi', draw: (k, st) => X.quad(g, 1560, gy, 460 * k, { kind: 'elephant', facing: 1, ph: T * 1.2, walk: 0.1, color: '#2a2220' }) },
      ];
      shapes.forEach((s, i) => {
        const k = g.p(tt, s.at, s.at + 0.8, 'outBack');
        if (k <= 0) return;
        ctx.save(); ctx.globalAlpha = Math.min(1, k) * fadeM;
        L.shadow(g, s.x, gy + 4, 120 + i * 90, 0.35);
        s.draw(Math.max(0.1, 0.55 + 0.45 * k), ts);
        ctx.restore();
        g.text.label(s.lab, s.x, gy - 280 - i * 40, { size: 32, color: '#fff3dc', alpha: Math.min(1, k) * fadeM, box: true });
      });
      // growth arrow
      const ak = g.p(tt, 3.0, 4.0) * fadeM;
      if (ak > 0) {
        ctx.save(); ctx.globalAlpha = ak; ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.setLineDash([18, 12]); ctx.lineDashOffset = -T * 30;
        ctx.beginPath(); ctx.moveTo(380, 960); ctx.lineTo(1540, 960); ctx.stroke(); ctx.setLineDash([]);
        ctx.beginPath(); ctx.moveTo(1510, 936); ctx.lineTo(1546, 960); ctx.lineTo(1510, 984); ctx.stroke(); ctx.restore();
      }
      // birds fan out
      const bk = g.p(tt, 9.5, 11.5);
      if (bk > 0) {
        const r = g.rng('x6c-birds');
        for (let i = 0; i < 14; i++) {
          const sp = 60 + r() * 60, y0 = 160 + r() * 260, x0 = r() * 2000;
          const x = ((x0 + tt * sp) % 2300) - 200, y = y0 + 20 * Math.sin(tt * 0.9 + i) - 30 * bk * (i % 3);
          L.bird(ctx, x, y, 12 + (i % 3) * 4, T * (1.8 + (i % 3) * 0.3) + i, '#2a1a28');
        }
      }
      // the crocodile hardly changed
      const ck = g.p(tt, 11.4, 12.6, 'outCubic');
      if (ck > 0) {
        ctx.save(); ctx.globalAlpha = ck;
        ctx.fillStyle = 'rgba(8,12,24,0.55)'; ctx.fillRect(0, 440, 1920, 540);
        L.shadow(g, 560, 880, 420, 0.4); X.critter(g, 'croc', 560, 880, 460, { facing: 1, ph: T * 0.4, color: '#1a2418' });
        L.shadow(g, 1360, 880, 420, 0.4); X.critter(g, 'croc', 1360, 880, 460, { facing: 1, ph: T * 0.4 + 1, color: '#1a2418' });
        g.text.label('66 triệu năm trước', 560, 760, { size: 36, color: '#ffe2a8', box: true });
        g.text.label('ngày nay', 1360, 760, { size: 36, color: '#9fe08a', box: true });
        g.text.label('=', 960, 840, { size: 90, color: '#fff3dc' });
        ctx.restore();
        L.chip(g, 'Cá sấu: họ hàng còn sống gần nhất của chim và khủng long', 960, 190, { icon: '🐊', alpha: g.p(tt, 13.4, 14.4), border: '#9fe08a', size: 32 });
      }
      L.chip(g, 'Chương 6 · Thời của loài thú!', 960, 270, { icon: '★', alpha: g.p(tt, 18.6, 19.6), border: '#ffe08a', size: 38 });
      if (b < 0) g.text.era('Ai đã sống sót?', 1, { sub: 'khám phá thêm · thời gian trôi nhanh' });
      else g.text.era('Thời gian trôi thật nhanh', g.p(tt, 0.3, 1.3) * (1 - g.p(tt, 3.2, 4.0)), { sub: 'ngày và đêm nhấp nháy' });
      env.near(T);
    }
  },
};
