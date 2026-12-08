/**
 * scenes/c05/s05x3.js — c05s05x3 "Oviraptor bị oan" (explore of c05s05, iteration 3).
 *
 * Role:      b1 1923 Gobi desert: an expedition car and camels arrive, diggers find a skeleton on a clutch of eggs,
 *               a stamp "OVIRAPTOR = KẺ TRỘM TRỨNG" (named in 1924) thumps down;
 *            b2 decades later: an egg of the same kind is X-rayed (a curled baby inside), then the fossil of a relative
 *               (Citipati, photo) sitting on its nest with arms spread like a hen; the stamp cracks and falls off;
 *            b3 a checklist of bird clues with ticks (wishbone, hollow bones, toothless beak, sleeping with the head
 *               tucked: Mei long and a hen copy the same pose).
 * Inputs:    scene contract (spec §3.1); images ovi (c05/oviraptor), nest (c05/citipati_nest photo), hen (c05/chicken);
 *            narration content/explore/c05.json (c05s05x3-b1..b3; mp3 18.6 / 22.2 / 18.6 s).
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic; child-safe (a skeleton is shown as a clue, never as an injury); the Mei long is
 *            code-drawn (no licensed image needed); the 1923 / 1924 / "mấy chục năm sau" statements follow the narration.
 * Failure:   missing image -> engine placeholder.
 */
import * as L from './_lib.js';
import * as X from './_explore_wp4.js';

const DUR = [11, 11, 11];
const DESERT = { top: '#3b6aa8', mid: '#f0b078', low: '#fbe0b0', haze: '#f2c890', sun: '#fff0c8', far: '#c88a6a' };
const MORNING = { ...L.SKY.cretaceous, top: '#3a69a6', mid: '#efc58c', low: '#fde9ba', haze: '#f6dcae', sun: '#fff4d2' };
const STAMP_TXT = 'OVIRAPTOR = KẺ TRỘM TRỨNG';

// ------------------------------------------------------------------ b1 props
function gobi(g, T, cam) {
  L.drawSky(g, DESERT, { horizon: 760 });
  L.sun(g, 1500, 280, 56, DESERT, 1);
  L.clouds(g, T, { y0: 90, y1: 280, count: 4, color: '#fff0d8', alpha: 0.3, speed: 4, seed: 'x3-c' });
  const far = L.bake(g, 'x3-far', 400, 420, (c) => {
    L.ridge(c, 'x3-r1', { base: 700, amp: 60, color: '#c89a82', fade: '#e6bd96', freq: 0.5 });
    [[260, 560, 380], [820, 590, 300], [1420, 540, 440], [1820, 600, 260]].forEach(([x, h, w], i) => L.mesa(c, x, 740, w, h * 0.42, { colors: ['#c0623c', '#d9835a', '#a24a2e'], seed: 'x3m' + i }));
  });
  L.put(g, far, cam, 0.2);
  L.mist(g, T, { y: 760, h: 80, color: DESERT.haze, alpha: 0.3, count: 5, seed: 'x3-mi' });
  const dunes = L.bake(g, 'x3-dunes', 700, 400, (c) => {
    L.groundBase(c, { y0: 770, top: '#e0b878', bottom: '#b68a54', seed: 'x3-g', count: 900, speck: ['rgba(255,236,190,.4)', 'rgba(120,80,40,.35)'], patches: [{ color: '#f0cc8c', alpha: 0.3, n: 12 }, { color: '#a27442', alpha: 0.28, n: 10 }] });
    c.fillStyle = 'rgba(160,110,62,0.4)';
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-160, 800 + i * 40); for (let x = -160; x <= 2080; x += 40) c.lineTo(x, 790 + i * 40 + 18 * Math.sin(x * 0.006 + i * 2)); c.lineTo(2080, 900 + i * 40); c.lineTo(-160, 900 + i * 40); c.closePath(); c.fill(); }
    const r = g.rng('x3-stones');
    for (let i = 0; i < 18; i++) L.rock(c, r() * 1920, 850 + r() * 200, 30 + r() * 60, 14 + r() * 28, '#9a6a48', 'x3s' + i);
  });
  L.put(g, dunes, cam, 1);
}

/** 1920s open touring car, facing right; len px, y = ground. */
function car(g, x, y, len, ph) {
  const c = g.ctx, s = len / 120;
  c.save(); c.translate(x, y); c.scale(s, s); c.lineJoin = 'round';
  const bob = Math.sin(ph * 2) * 1.2;
  c.translate(0, bob);
  c.fillStyle = '#5a6a3a'; c.strokeStyle = '#1f2614'; c.lineWidth = 2.5;
  c.beginPath(); c.moveTo(0, -18); c.lineTo(0, -44); c.lineTo(48, -44); c.lineTo(56, -62); c.lineTo(72, -62); c.lineTo(76, -44); c.lineTo(112, -44); c.lineTo(120, -30); c.lineTo(120, -18); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#c9b48a'; c.fillRect(56, -60, 14, 14);                                  // windscreen
  c.fillStyle = '#14100e';                                                               // driver + passenger silhouettes
  c.beginPath(); c.arc(30, -56, 7, 0, Math.PI * 2); c.arc(18, -56, 7, 0, Math.PI * 2); c.fill();
  c.fillRect(14, -50, 24, 8);
  c.fillStyle = '#8a7a58'; c.fillRect(2, -64, 4, 20); c.fillRect(0, -66, 38, 4);          // canvas luggage rail
  [[24], [96]].forEach(([wx], i) => {
    c.save(); c.translate(wx, -13); c.rotate(ph * (i ? 1 : 1) * 3);
    c.fillStyle = '#16120e'; c.beginPath(); c.arc(0, 0, 15, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#d6c9a0'; c.lineWidth = 1.6; for (let k = 0; k < 6; k++) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(k * 1.047) * 12, Math.sin(k * 1.047) * 12); c.stroke(); }
    c.restore();
  });
  c.restore();
}

// ------------------------------------------------------------------ b2 props
/** Egg-shaped X-ray window with a curled baby; `scan` 0..1 sweeps the beam left -> right. */
function xrayEgg(g, cx, cy, w, h, scan, T) {
  const c = g.ctx;
  c.save(); c.translate(cx, cy);
  const path = () => { c.beginPath(); c.moveTo(0, -h / 2); c.bezierCurveTo(w * 0.62, -h * 0.4, w * 0.58, h * 0.5, 0, h / 2); c.bezierCurveTo(-w * 0.58, h * 0.5, -w * 0.62, -h * 0.4, 0, -h / 2); c.closePath(); };
  c.save(); path(); c.clip();
  const gr = c.createLinearGradient(0, -h / 2, 0, h / 2);
  gr.addColorStop(0, '#0e2a3a'); gr.addColorStop(1, '#06141e');
  c.fillStyle = gr; c.fillRect(-w, -h, w * 2, h * 2);
  const edge = -w / 2 + w * 1.0 * scan;
  c.save(); c.beginPath(); c.rect(-w, -h, edge + w, h * 2); c.clip();                  // revealed part
  c.strokeStyle = '#bfffe8'; c.fillStyle = '#bfffe8'; c.lineCap = 'round'; c.lineJoin = 'round';
  c.globalAlpha = 0.85;
  c.lineWidth = 36; c.beginPath(); c.arc(8, 24, 80, Math.PI * 0.15, Math.PI * 1.5); c.stroke();                  // curled back
  c.lineWidth = 2.5; for (let i = 0; i < 7; i++) { const an = Math.PI * (0.25 + i * 0.17); c.beginPath(); c.moveTo(8 + Math.cos(an) * 64, 24 + Math.sin(an) * 64); c.lineTo(8 + Math.cos(an) * 30, 24 + Math.sin(an) * 30); c.stroke(); }   // ribs
  c.lineWidth = 18; c.beginPath(); c.moveTo(80, 70); c.quadraticCurveTo(40, 138, -50, 100); c.stroke();                   // tail wrapped round
  c.beginPath(); c.ellipse(-30, -62, 40, 32, -0.2, 0, Math.PI * 2); c.fill();                                           // head
  c.beginPath(); c.moveTo(-60, -66); c.lineTo(-96, -58); c.lineTo(-62, -44); c.closePath(); c.fill();                    // snout
  c.fillStyle = '#06141e'; c.beginPath(); c.arc(-34, -70, 7, 0, Math.PI * 2); c.fill();                                  // eye
  c.strokeStyle = '#bfffe8'; c.lineWidth = 9; c.beginPath(); c.moveTo(-6, -36); c.quadraticCurveTo(14, -6, -12, 14); c.stroke();    // little arm
  c.globalAlpha = 0.25;
  c.lineWidth = 2; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(-w / 2, -h / 2 + i * h / 8); c.lineTo(w / 2, -h / 2 + i * h / 8); c.stroke(); }
  c.restore();
  if (scan > 0 && scan < 1) {                                                           // beam edge
    const bg = c.createLinearGradient(edge - 50, 0, edge + 6, 0);
    bg.addColorStop(0, 'rgba(120,255,200,0)'); bg.addColorStop(1, 'rgba(180,255,230,0.9)');
    c.fillStyle = bg; c.fillRect(edge - 50, -h, 56, h * 2);
  }
  c.restore();
  c.strokeStyle = '#7fe0ff'; c.lineWidth = 7; path(); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 3; c.beginPath(); c.arc(-w * 0.12, -h * 0.1, h * 0.36, Math.PI * 1.1, Math.PI * 1.45); c.stroke();
  c.restore();
  g.fx.glow(cx, cy, w * 0.9, '#5fe0c0', 0.22 + 0.04 * Math.sin(T * 2));
}

/** The stamp splits down the middle and both halves fall away. k 0..1 */
function crackedStamp(g, x, y, k, o) {
  const c = g.ctx;
  [[-1, x - 900, x], [1, x, x + 900]].forEach(([side, a, bx]) => {
    c.save();
    c.beginPath(); c.rect(a, y - 300, bx - a, 600); c.clip();
    c.translate(x, y); c.translate(side * 40 * k, 560 * k * k); c.rotate(side * 0.5 * k); c.translate(-x, -y);
    c.globalAlpha *= 1 - 0.0 * k;
    X.stamp(g, STAMP_TXT, x, y, 1, o);
    c.restore();
  });
}

// ------------------------------------------------------------------ b3 props
function wishbone(g, x, y, s) {
  const c = g.ctx; c.save(); c.translate(x, y); c.scale(s, s); c.lineCap = 'round';
  c.strokeStyle = '#f3e8cc'; c.lineWidth = 11; c.beginPath(); c.moveTo(-30, -32); c.quadraticCurveTo(-26, 24, 0, 36); c.quadraticCurveTo(26, 24, 30, -32); c.stroke();
  c.fillStyle = '#f3e8cc'; [[-30, -32], [30, -32]].forEach(([bx, by]) => { c.beginPath(); c.arc(bx, by, 9, 0, Math.PI * 2); c.fill(); });
  c.restore();
}
function hollowBone(g, x, y, s) {
  const c = g.ctx; c.save(); c.translate(x, y); c.scale(s, s); c.lineCap = 'round';
  c.strokeStyle = '#f3e8cc'; c.fillStyle = '#f3e8cc'; c.lineWidth = 16; c.beginPath(); c.moveTo(-36, 20); c.lineTo(36, -20); c.stroke();
  [[-36, 20], [36, -20]].forEach(([bx, by]) => { c.beginPath(); c.arc(bx - 4, by - 8, 11, 0, Math.PI * 2); c.arc(bx + 6, by + 8, 11, 0, Math.PI * 2); c.fill(); });
  c.strokeStyle = '#f3e8cc'; c.lineWidth = 6; c.beginPath(); c.arc(30, 36, 14, 0, Math.PI * 2); c.stroke();     // cross-section: a ring, empty inside
  c.restore();
}
function beak(g, x, y, s) {
  const c = g.ctx; c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = '#f3e8cc'; c.beginPath(); c.moveTo(-34, -18); c.quadraticCurveTo(0, -30, 40, 0); c.quadraticCurveTo(0, 6, -34, 14); c.closePath(); c.fill();
  c.fillStyle = '#e0a040'; c.beginPath(); c.moveTo(-6, -24); c.quadraticCurveTo(20, -20, 40, 0); c.quadraticCurveTo(14, 2, -6, 2); c.closePath(); c.fill();
  c.strokeStyle = '#e0483a'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-40, 26); c.lineTo(46, -34); c.stroke();     // "no teeth" strike
  c.restore();
}

// ------------------------------------------------------------------ scene
export default {
  id: 'c05s05x3',
  images: { ovi: 'c05/oviraptor', nest: 'c05/citipati_nest', hen: 'c05/chicken' },
  ambient: { name: 'wind', vol: 0.1 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Bấm để xem tiếp', hotspot: { x: 1300, y: 800 },
      sfx: [{ at: 0.3, name: 'wind', opts: { dur: 6, vol: 0.3 } }, { at: 0.5, name: 'hum', opts: { dur: 6, vol: 0.18 } }, { at: 7.8, name: 'sparkle', opts: { vol: 0.4 } }, { at: 10.8, name: 'thud', opts: { vol: 0.8 } }, { at: 14.6, name: 'chime', opts: { vol: 0.3, pitch: 0.6 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Bấm để xem tiếp', hotspot: { x: 1180, y: 520 },
      sfx: [{ at: 0.5, name: 'hum', opts: { dur: 6, vol: 0.3, pitch: 1.4 } }, { at: 6.6, name: 'chime', opts: { vol: 0.45 } }, { at: 8.6, name: 'whoosh', opts: { vol: 0.3 } }, { at: 13.6, name: 'pop', opts: { vol: 0.4 } }, { at: 18.0, name: 'thud', opts: { size: 'small', vol: 0.5 } }, { at: 18.8, name: 'chime', opts: { vol: 0.5, pitch: 1.3 } }, { at: 19.4, name: 'chirp', opts: { vol: 0.4 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Bấm để xem tiếp', hotspot: { x: 1400, y: 700 },
      sfx: [{ at: 4.8, name: 'pop', opts: { vol: 0.4 } }, { at: 6.6, name: 'pop', opts: { vol: 0.4, pitch: 1.2 } }, { at: 8.4, name: 'pop', opts: { vol: 0.4, pitch: 1.4 } }, { at: 9.8, name: 'chirp', opts: { vol: 0.3, pitch: 0.7 } }, { at: 12.0, name: 'pop', opts: { vol: 0.4, pitch: 1.1 } }, { at: 16.0, name: 'chirp', opts: { vol: 0.4 } }] },
  ],

  render(g, b, t) {
    const T = g.time;
    const ctx = g.ctx;
    const bb = Math.max(b, 0), tt = b < 0 ? 0 : t;
    const ts = g.stepped(tt, 10);

    // ==================================================== b1: Gobi, 1923
    if (bb === 0) {
      const cam = L.pan(T, { ax: 12, ay: 3 });
      gobi(g, T, cam);
      // caravan: car in front, two camels behind (walk cycle in 10-fps steps)
      const run = g.p(tt, 0.4, 7.0, 'outQuad');
      const cx0 = g.lerp(-900, 300, run);
      const moving = run > 0 && run < 0.995;
      const ph = ts * 6.0;
      [[270, 0.0], [490, 1.7]].forEach(([dx, off], i) => {
        const x = cx0 + dx;
        L.shadow(g, x, 905, 240, 0.35);
        X.quad(g, x, 902, 250, { kind: 'camel', facing: 1, ph: ph + off, walk: moving ? 0.9 : 0.05, color: '#1a1410' });
      });
      L.shadow(g, cx0, 912, 330, 0.4);
      car(g, cx0, 910, 300, moving ? ts * 4 : 0);
      if (moving) for (let k = 0; k < 6; k++) L.puff(g, cx0 - 90 - k * 55, 900, ((tt * 1.1 + k * 0.25) % 1.6), 50 + k * 8, '#d9bd8c');
      // dig site
      const dig = g.p(tt, 7.1, 8.0);
      const pitX = 1330, pitY = 905;
      if (dig > 0) {
        ctx.save(); ctx.globalAlpha = dig;
        ctx.fillStyle = '#6a4a2c'; ctx.beginPath(); ctx.ellipse(pitX, pitY + 10, 270, 46, 0, 0, Math.PI * 2); ctx.fill();            // sand rim
        ctx.fillStyle = '#2a1a10'; ctx.beginPath(); ctx.ellipse(pitX, pitY + 6, 240, 34, 0, 0, Math.PI * 2); ctx.fill();            // the pit
        ctx.save(); ctx.beginPath(); ctx.ellipse(pitX, pitY + 6, 240, 34, 0, 0, Math.PI * 2); ctx.clip();
        ctx.fillStyle = '#4a3220'; ctx.fillRect(pitX - 260, pitY + 6, 520, 60);
        ctx.restore();
        ctx.restore();
        const find = g.p(tt, 8.3, 9.6, 'outCubic');
        if (find > 0) {                                                                                    // bones rise out of the pit
          g.fx.glow(pitX, pitY - 50, 380, '#ffe2a8', 0.35 * find);
          ctx.save(); ctx.beginPath(); ctx.rect(pitX - 420, 400, 840, pitY - 400 + 30 - 0); ctx.clip();
          L.animal(g, 'ovi', { x: pitX, y: pitY + 70 - 70 * find, length: 440, facing: 'right', silhouette: 0.92, silhouetteColor: '#efe3c6', shadow: false, breathe: 0, alpha: find, tilt: 0.0 });
          ctx.restore();
          [[-150, 0], [-70, 6], [20, 0], [110, 8], [190, 0]].forEach(([dx, dy], i) => X.egg(g, pitX + dx, pitY - 6 + dy, 56, 74, { alpha: find, rot: (i - 2) * 0.18 }));
        }
        // diggers with little brushes
        X.person(g, 1000, 915, 300, { facing: 1, hat: true, tool: 'lens', theta: 0.95, t: ts / 6, alpha: dig });
        X.person(g, 1730, 915, 270, { facing: -1, hat: true, tool: null, theta: 0.9, t: ts / 6 + 2, alpha: dig });
        if (tt > 8.0 && tt < 12) g.fx.particles({ seed: 'x3-dust', count: 40, t: tt - 8, origin: { x: pitX, y: pitY - 10 }, originSpread: 160, speed: [30, 110], angle: [-Math.PI * 0.85, -Math.PI * 0.15], life: [1.5, 3], size: [6, 16], colors: ['#e0c090', '#c9a070'], alpha: 0.4, blend: 'source-over', loop: true, emitOver: 4 });
      }
      // the stamp
      const sk = g.p(tt, 10.8, 11.1, 'linear');
      X.stamp(g, STAMP_TXT, 960, 340, sk, { size: 54, sub: 'đặt tên năm 1924' });
      L.chip(g, 'Sa mạc Gobi, Mông Cổ · năm 1923', 960, 190, { alpha: g.p(tt, 0.6, 1.4) * (1 - g.p(tt, 7.0, 7.8)), border: '#ffb347', size: 34 });
      L.chip(g, 'Một bộ xương nằm trên ổ trứng khủng long', 960, 190, { icon: '🥚', alpha: g.p(tt, 7.6, 8.4) * (1 - g.p(tt, 10.4, 11.0)), border: '#ffe08a', size: 34 });
      L.chip(g, 'Có đúng nó là kẻ trộm không?', 960, 560, { icon: '❓', alpha: g.p(tt, 14.4, 15.4), border: '#ff9a6a', size: 36 });
      if (b < 0) g.text.era('Oviraptor bị oan', 1, { sub: 'khám phá thêm · vụ án ở sa mạc Gobi' });
      else g.text.era('Đoàn thám hiểm vào Gobi', g.p(tt, 0.3, 1.3) * (1 - g.p(tt, 6.0, 7.0)), { sub: 'bằng xe và lạc đà' });
      L.motes(g, T, { count: 40, color: '#fff2c8', alpha: 0.3, wind: 14, seed: 'x3-m1', size: 2 });
      return;
    }

    // ==================================================== b2: the clues
    if (bb === 1) {
      const bg = ctx.createLinearGradient(0, 0, 0, 1080);
      bg.addColorStop(0, '#13202c'); bg.addColorStop(1, '#0a0f16');
      ctx.fillStyle = bg; ctx.fillRect(-100, -100, 2120, 1280);
      g.fx.glow(960, 540, 800, '#2a5a6a', 0.2);
      L.motes(g, T, { count: 40, color: '#bcd0ff', alpha: 0.22, wind: 6, seed: 'x3-m2', size: 2 });
      const scan = g.p(tt, 1.0, 6.4, 'inOutSine');
      const toLeft = g.p(tt, 8.4, 9.4, 'inOutCubic');
      const ex = g.lerp(960, 250, toLeft), ey = g.lerp(540, 330, toLeft), es = g.lerp(1, 0.42, toLeft);
      ctx.save(); ctx.translate(ex, ey); ctx.scale(es, es); ctx.translate(-ex, -ey);
      xrayEgg(g, ex, ey, 360, 470, scan, T);
      ctx.restore();
      g.text.label('quả trứng cùng loại', ex, ey + 280 * es + 20, { size: 34 * (0.7 + 0.3 * es), color: '#cfe6ff', alpha: g.p(tt, 0.6, 1.4), box: true });
      L.chip(g, 'Nhìn vào bên trong trứng', 960, 190, { icon: '🔍', alpha: g.p(tt, 1.0, 1.8) * (1 - g.p(tt, 6.0, 6.6)), border: '#7fe0ff', size: 34 });
      L.chip(g, 'Bên trong: một khủng long con cuộn tròn!', 960, 190, { icon: '🥚', alpha: g.p(tt, 6.6, 7.4) * (1 - g.p(tt, 8.4, 9.0)), border: '#9fe08a', size: 34 });
      // the relative on its nest (photo) + a hen for comparison
      const pk = g.p(tt, 8.4, 9.6, 'outCubic');
      if (pk > 0) {
        const pw = 1000, ph = 667, px = 700, py = 250 + 14 * (1 - pk);
        X.photo(g, g.img('nest'), px, py, pw, ph, { alpha: pk, r: 22, border: '#f2e6c8', bw: 8 });
        L.chip(g, 'Hóa thạch Citipati · họ hàng của Oviraptor', 1200, 190, { alpha: g.p(tt, 8.8, 9.6) * (1 - g.p(tt, 14.2, 14.8)), border: '#ffb347', size: 30 });
        const ak = g.p(tt, 13.4, 14.4);
        if (ak > 0) {
          [[0.2, 0.42, 0.14, 0.2, 0.3], [0.8, 0.45, 0.14, 0.3, -0.3]].forEach(([u, v, rx, ry, rot]) => X.glowEll(g, px + u * pw, py + v * ph, rx * pw, ry * ph, rot, '#ffe08a', 0.5 * ak * (0.8 + 0.2 * Math.sin(T * 2.4))));
          g.text.label('tay dang rộng che trứng', px + pw / 2, py + ph - 46, { size: 36, color: '#ffe2a8', alpha: ak, box: true });
        }
        const hk = g.p(tt, 13.8, 14.8);
        if (hk > 0) {
          L.shadow(g, 340, 890, 300, 0.4 * hk);
          L.animal(g, 'hen', { x: 340, y: 890, length: 360, facing: 'right', t: ts / 10 * 0 + g.stepped(T, 10), alpha: hk, tail: { amp: 0.03, hz: 0.7 }, breathe: 0.015, shadow: false });
          g.text.label('gà ngày nay', 340, 640, { size: 36, color: '#fff3dc', alpha: hk, box: true });
        }
        // stamp that cracks and falls
        const sk = g.p(tt, 14.4, 15.0);
        const fall = g.p(tt, 18.0, 19.2, 'linear');
        if (fall <= 0) X.stamp(g, STAMP_TXT, 1200, 175, sk, { size: 30, sub: '' });
        else crackedStamp(g, 1200, 175, fall, { size: 30 });
        L.chip(g, 'Không phải kẻ trộm — mà là bố mẹ đang ấp trứng!', 1200, 190, { icon: '💚', alpha: g.p(tt, 18.8, 19.8), border: '#9fe08a', size: 36 });
      }
      if (b < 0) g.text.era('Oviraptor bị oan', 1, { sub: 'khám phá thêm · những manh mối mới' });
      else g.text.era('Mấy chục năm sau…', g.p(tt, 0.3, 1.3) * (1 - g.p(tt, 5.0, 6.0)), { sub: 'những manh mối mới' });
      return;
    }

    // ==================================================== b3: bird clues
    {
      const cam = L.pan(T, { ax: 14, ay: 3 });
      const env = L.envCretaceous(g, cam, T, { pal: MORNING });
      env.sky(); env.far(); env.ground(); env.mid();
      L.wash(g, '#0a1020', 0.5);
      // board
      const bk = g.p(tt, 0.3, 1.2, 'outCubic');
      ctx.save(); ctx.globalAlpha = bk;
      ctx.fillStyle = 'rgba(14,20,36,0.82)'; ctx.strokeStyle = 'rgba(255,226,168,0.7)'; ctx.lineWidth = 4;
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(110, 230, 970, 690, 30); else ctx.rect(110, 230, 970, 690); ctx.fill(); ctx.stroke();
      ctx.restore();
      g.text.label('Khủng long giống chim ở chỗ nào?', 595, 280, { size: 40, color: '#ffe2a8', alpha: bk });
      const rows = [
        { y: 380, at: 4.2, txt: 'xương chạc ba (như trong món gà)', icon: (a) => { ctx.save(); ctx.globalAlpha *= a; wishbone(g, 215, 380, 1.1); ctx.restore(); } },
        { y: 520, at: 6.2, txt: 'xương rỗng, rất nhẹ', icon: (a) => { ctx.save(); ctx.globalAlpha *= a; hollowBone(g, 215, 520, 1.1); ctx.restore(); } },
        { y: 660, at: 8.0, txt: 'mỏ không có răng', icon: (a) => { ctx.save(); ctx.globalAlpha *= a; beak(g, 215, 660, 1.2); ctx.restore(); } },
        { y: 800, at: 9.6, txt: 'ngủ rúc đầu dưới cánh', icon: (a) => { g.text.label('💤', 215, 800, { size: 80, alpha: a }); } },
      ];
      rows.forEach((r, i) => {
        const k = g.p(tt, r.at, r.at + 0.8, 'outBack');
        if (k <= 0) return;
        const st = Math.min(1, k);
        ctx.save(); ctx.globalAlpha = st;
        ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(140, r.y - 52, 910, 104, 20); else ctx.rect(140, r.y - 52, 910, 104); ctx.fill();
        ctx.restore();
        r.icon(st);
        g.text.label(r.txt, 320, r.y, { size: 38, color: '#fff3dc', alpha: st, align: 'left' });
        tick(g, 990, r.y, 56, g.p(tt, r.at + 0.7, r.at + 1.3), i === 3 ? '#9fe0ff' : '#8fe08a');
      });
      // sleeping pair
      const sk = g.p(tt, 9.6, 10.6, 'outCubic');
      ctx.save(); ctx.globalAlpha = sk;
      ctx.fillStyle = 'rgba(12,18,44,0.78)'; ctx.strokeStyle = 'rgba(159,224,255,0.7)'; ctx.lineWidth = 4;
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(1130, 400, 700, 520, 30); else ctx.rect(1130, 400, 700, 520); ctx.fill(); ctx.stroke();
      ctx.save(); ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(1130, 400, 700, 520, 30); else ctx.rect(1130, 400, 700, 520); ctx.clip();
      g.fx.glow(1700, 470, 140, '#ffe9b0', 0.5);
      ctx.fillStyle = '#ffe9b0'; ctx.beginPath(); ctx.arc(1700, 470, 36, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0c122c'; ctx.beginPath(); ctx.arc(1716, 462, 32, 0, Math.PI * 2); ctx.fill();
      const rs = g.rng('x3-stars'); ctx.fillStyle = '#fff'; for (let i = 0; i < 18; i++) { ctx.globalAlpha = sk * (0.4 + 0.5 * Math.abs(Math.sin(T * 1.2 + i))); ctx.fillRect(1150 + rs() * 660, 420 + rs() * 240, 3, 3); }
      ctx.globalAlpha = sk;
      ctx.fillStyle = '#2a3a2a'; ctx.fillRect(1130, 830, 700, 100);
      ctx.restore();
      ctx.restore();
      if (sk > 0) {
        X.sleeper(g, 1360, 830, 330, { kind: 'meilong', color: '#6a5a7a', alpha: sk, t: T });
        X.sleeper(g, 1640, 830, 250, { kind: 'hen', color: '#7a5a4a', alpha: sk, t: T + 1, facing: -1 });
        for (let i = 0; i < 3; i++) {
          const zt = (T * 0.5 + i / 3) % 1;
          g.text.label('z', 1390 + i * 14 + zt * 40, 640 - zt * 150, { size: 38 + i * 8, color: '#bfe0ff', alpha: sk * (1 - zt) });
          g.text.label('z', 1610 - i * 10 - zt * 30, 660 - zt * 140, { size: 34 + i * 6, color: '#bfe0ff', alpha: sk * (1 - zt) });
        }
        g.text.label('Mei long = "rồng ngủ say"', 1360, 460, { size: 32, color: '#ffe2a8', alpha: sk * g.p(tt, 11.2, 12.0), box: true });
        g.text.label('gà ngủ cũng vậy', 1640, 520, { size: 32, color: '#fff3dc', alpha: sk * g.p(tt, 13.0, 13.8), box: true });
        L.chip(g, 'Nhiều loài chim ngày nay cũng ngủ như vậy!', 960, 190, { icon: '🐓', alpha: g.p(tt, 15.7, 16.7), border: '#9fe0ff', size: 34 });
      }
      // Oviraptor sticker
      const ok = g.p(tt, 1.0, 2.0) * (1 - 0.0);
      L.animal(g, 'ovi', { x: 1560, y: 340, length: 260, facing: 'right', t: g.stepped(T, 10), alpha: ok, tail: { amp: 0.03, hz: 0.6 }, head: { lift: 0.04 * Math.sin(T) }, shadow: false });
      g.text.label('Oviraptor', 1560, 372, { size: 28, color: '#fff3dc', alpha: ok });
      if (b < 0) g.text.era('Oviraptor bị oan', 1, { sub: 'khám phá thêm · giống chim ở chỗ nào?' });
      else g.text.era('Những dấu hiệu giống chim', g.p(tt, 0.3, 1.3) * (1 - g.p(tt, 3.6, 4.4)), { sub: 'tìm đủ bốn manh mối nhé' });
      env.near(T);
    }
  },
};

function tick(g, x, y, size, p, color) { X.tick(g, x, y, size, p, color); }
