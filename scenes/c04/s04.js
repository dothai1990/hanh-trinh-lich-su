/**
 * scenes/c04/s04.js — c04s04 "Đại tuyệt chủng kỷ Permi" (252 triệu năm trước).
 *
 * Role:      b1 Permian desert + Dimetrodon (sail, NOT a dinosaur, family-tree card);
 *            b2 Siberian Traps: the ground cracks, lava fountains and rivers, ash, years ticking;
 *            b3 smoke and heat (thermometer), dive into a sea that turns murky, coral bleaches;
 *            b4 100 sea-life icons, 90 fade away ("9 trong 10"), bar compare with the dinosaurs'
 *            extinction; b5 empty land at dawn, Lystrosaurus herd survives (pig size compare, tusks),
 *            a distant early dinosaur silhouette links to chapter 5.
 * Inputs:    scene contract (spec §3.1); images dime, lyst (c04), trex, eor (c05 files, image only).
 *            CUE_* = sentence starts derived from the narration length.
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic render(g,b,t,S); particle budget per frame <= ~700; every beat
 *            keeps idling (lava glow, ash, shimmer) after its animation is done.
 * Failure:   missing image -> engine placeholder; alpha 0 draws nothing.
 */
import * as L from './_lib.js';

const DUR = [12, 12, 12, 12, 12];
const CUE1 = [0.3, 2.1, 5.2, 9.3, 14.1];
const CUE2 = [0.3, 4.2, 10.7, 15.3];
const CUE3 = [0.3, 4.2, 8.2];
const CUE4 = [0.3, 4.4, 8.4, 9.7];
const CUE5 = [0.3, 2.7, 10.6, 14.8];
const TAU = Math.PI * 2;

// ---------------------------------------------------------------------------------------
// shared drawing
// ---------------------------------------------------------------------------------------

/** Permian desert (b1, b5 uses its own dawn variant). */
function desert(g, T, o = {}) {
  const pal = o.pal || L.SKY.permian;
  const cam = L.pan(T, { ax: 24, ay: 4 });
  L.drawSky(g, pal, { horizon: 700 });
  L.sun(g, 1520, o.sunY ?? 330, 70, pal, 1);
  g.fx.glow(1520, o.sunY ?? 330, 900, pal.sun, 0.22);
  const far = L.bake(g, 's4-d-far', 380, 520, (c) => {
    L.ridge(c, 's4-hills', { base: 700, amp: 130, color: '#c9887a', fade: '#e6bd9a', freq: 0.35, jag: 4 });
    L.mesa(c, 300, 735, 420, 190, { seed: 'pm1' });
    L.mesa(c, 1150, 738, 540, 225, { seed: 'pm2' });
    L.mesa(c, 1700, 735, 320, 140, { seed: 'pm3' });
    L.ridge(c, 's4-dune-far', { base: 760, amp: 40, color: '#dcab74', fade: '#ebc794', freq: 0.7 });
  });
  L.put(g, far, cam, 0.25);
  L.mist(g, T, { y: 760, h: 90, color: pal.haze, alpha: 0.4, count: 6, seed: 's4-mist' });
  const ground = L.bake(g, 's4-d-ground', 700, 380, (c) => {
    const r = g.rng('s4-ground');
    L.groundBase(c, { y0: 780, top: '#d6a468', bottom: '#9a6a3a', seed: 's4g', count: 900, speck: ['rgba(90,50,20,.35)', 'rgba(255,230,170,.35)'], patches: [{ color: '#efc88a', alpha: 0.3, n: 14 }, { color: '#8a5530', alpha: 0.25, n: 10 }] });
    c.strokeStyle = 'rgba(80,40,20,0.35)'; c.lineWidth = 2.4;          // dry mud cracks
    for (let i = 0; i < 70; i++) {
      const x = r() * 1920, y = 850 + r() * 220, k = (y - 780) / 300;
      c.beginPath(); c.moveTo(x, y);
      let px = x, py = y;
      for (let j = 0; j < 3; j++) { px += (r() - 0.5) * 80 * k; py += (r() - 0.3) * 26 * k; c.lineTo(px, py); }
      c.stroke();
    }
    for (let i = 0; i < 10; i++) L.rock(c, 80 + i * 200 + r() * 80, 800 + r() * 20, 50 + r() * 90, 26 + r() * 36, i % 2 ? '#9a7658' : '#8a6a50', 'pr' + i);
    for (let i = 0; i < 14; i++) L.horsetail(c, 40 + i * 140 + r() * 80, 810 + r() * 40, 50 + r() * 70, { color: i % 2 ? '#a8a060' : '#8a9050', sway: (r() - 0.5) * 0.4 });
    for (let i = 0; i < 8; i++) L.fern(c, 80 + i * 240 + r() * 90, 830 + r() * 60, 60 + r() * 40, { color: '#8a8a48', light: '#a8a458', fronds: 6, seed: 'pf' + i });
  });
  L.put(g, ground, cam, 1);
  return cam;
}

/** Heat shimmer lines hovering over the ground. */
function shimmer(g, T, a = 0.12) {
  const c = g.ctx;
  c.save();
  c.strokeStyle = `rgba(255,240,210,${a})`;
  c.lineWidth = 3;
  for (let i = 0; i < 9; i++) {
    const y = 720 + i * 22, ph = i * 1.3;
    c.beginPath();
    for (let x = -20; x <= 1960; x += 40) c.lineTo(x, y + 6 * Math.sin(x * 0.012 + T * 1.8 + ph));
    c.stroke();
  }
  c.restore();
}

/** Red "no" sign: circle + slash, progress/alpha a. */
function noSign(g, x, y, r, a) {
  if (a <= 0) return;
  const c = g.ctx;
  c.save();
  c.globalAlpha *= a;
  c.strokeStyle = '#ff4a3a';
  c.lineWidth = r * 0.16;
  c.lineCap = 'round';
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
  c.beginPath(); c.moveTo(x - r * 0.7, y + r * 0.7); c.lineTo(x + r * 0.7, y - r * 0.7); c.stroke();
  c.restore();
}

/** Small family-tree diagram card (b1, 14.1+). */
function familyTree(g, x, y, w, h, k) {
  if (k <= 0) return;
  L.card(g, x, y, w, h, { fill: 'rgba(30,16,10,0.72)', border: '#ffd27a', alpha: k });
  const c = g.ctx;
  c.save();
  c.globalAlpha *= k;
  c.strokeStyle = '#ffe2a8'; c.lineWidth = 12; c.lineCap = 'round';
  const rx = x + w / 2, ry = y + h - 40;
  const lx = x + w * 0.27, lyy = y + h * 0.5, qx = x + w * 0.73;
  c.beginPath(); c.moveTo(rx, ry); c.quadraticCurveTo(rx, ry - 60, lx, lyy + 30); c.stroke();
  c.beginPath(); c.moveTo(rx, ry); c.quadraticCurveTo(rx, ry - 60, qx, lyy + 30); c.stroke();
  c.fillStyle = '#ffd27a'; c.beginPath(); c.arc(rx, ry, 11, 0, TAU); c.fill();
  c.fillStyle = '#9fe08a'; c.beginPath(); c.arc(lx, lyy + 30, 11, 0, TAU); c.fill();
  c.fillStyle = '#ff9a8a'; c.beginPath(); c.arc(qx, lyy + 30, 11, 0, TAU); c.fill();
  c.restore();
  g.text.label('nhánh họ hàng của thú', x + w * 0.27, y + 44, { size: 32, color: '#d8ffc8', alpha: k });
  g.text.label('Dimetrodon → loài thú', x + w * 0.27, y + 88, { size: 32, color: '#ffffff', alpha: k });
  g.text.label('nhánh khủng long', x + w * 0.73, y + 44, { size: 32, color: '#ffd0c8', alpha: k });
  g.text.label('khủng long → chim', x + w * 0.73, y + 88, { size: 32, color: '#ffffff', alpha: k });
}

// ---------------------------------------------------------------------------------------
// b2: lava
// ---------------------------------------------------------------------------------------

/** Deterministic jagged fissure polyline along the ground. */
function fissure(g) {
  const r = g.rng('s4-fissure');
  const pts = [];
  for (let i = 0; i <= 48; i++) pts.push([-60 + i * 42.5, 790 + 24 * Math.sin(i * 0.5) + (r() - 0.5) * 34]);
  return pts;
}

function drawFissure(g, pts, k, T, o = {}) {
  if (k <= 0) return;
  const c = g.ctx;
  const n = Math.max(2, Math.floor(pts.length * k));
  const flick = 0.85 + 0.15 * Math.sin(T * 7);
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.lineCap = 'round'; c.lineJoin = 'round';
  [[34, 'rgba(255,70,20,0.22)'], [18, 'rgba(255,130,40,0.45)'], [8, 'rgba(255,220,140,0.9)']].forEach(([w, col]) => {
    c.strokeStyle = col;
    c.lineWidth = w * (o.wide ?? 1) * flick * (0.4 + 0.6 * k);
    c.beginPath();
    for (let i = 0; i < n; i++) (i ? c.lineTo(pts[i][0], pts[i][1]) : c.moveTo(pts[i][0], pts[i][1]));
    c.stroke();
  });
  c.restore();
}

/** Lava river: a glowing curved band from the fissure down to the viewer, with moving highlights. */
function lavaRiver(g, x0, T, k, seed) {
  if (k <= 0) return;
  const c = g.ctx;
  const r = g.rng('river' + seed);
  const sway = (r() - 0.5) * 300;
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.lineCap = 'round';
  const path = () => { c.beginPath(); c.moveTo(x0, 800); c.bezierCurveTo(x0 + sway, 860, x0 - sway * 0.5, 960, x0 + sway * 0.8, 1120); };
  c.setLineDash([]);
  c.strokeStyle = `rgba(255,70,20,${0.35 * k})`; c.lineWidth = 80 * k; path(); c.stroke();
  c.strokeStyle = `rgba(255,140,50,${0.6 * k})`; c.lineWidth = 46 * k; path(); c.stroke();
  c.strokeStyle = `rgba(255,230,160,${0.7 * k})`; c.lineWidth = 16 * k;
  c.setLineDash([30, 130]); c.lineDashOffset = -T * 90; path(); c.stroke();
  c.restore();
}

// ---------------------------------------------------------------------------------------
// b3: sea turning sick
// ---------------------------------------------------------------------------------------

const CORAL_VIVID = ['#e0728a', '#e8a35a', '#9a78d0', '#d8c050', '#e0705a'];
const CORAL_PALE = ['#e4dccc', '#d8d0c0', '#eee6d6', '#cfc8b8', '#e8e0d0'];

function reefLayer(g, key, cols) {
  return L.bake(g, key, 700, 400, (c) => {
    const r = g.rng('s4-reef');
    L.ridge(c, key + 'a', { base: 960, amp: 50, color: '#2f6e82', fade: '#245a6a', freq: 0.8, bottom: 1130 });
    for (let i = 0; i < 12; i++) L.branchCoral(c, 80 + i * 150 + r() * 70, 990 + r() * 40, 90 + r() * 90, cols[i % 5], r);
    for (let i = 0; i < 8; i++) L.brainCoral(c, r() * 1920, 1030 + r() * 40, 45 + r() * 40, cols[(i + 2) % 5]);
    for (let i = 0; i < 8; i++) L.crinoid(c, r() * 1920, 1030 + r() * 40, 90 + r() * 80, cols[(i + 1) % 5], 'rc' + i);
    for (let i = 0; i < 6; i++) L.sponge(c, r() * 1920, 1050 + r() * 30, 60 + r() * 50, cols[(i + 3) % 5]);
  });
}

// ---------------------------------------------------------------------------------------
// b4: icon grid
// ---------------------------------------------------------------------------------------

function icon(c, kind, x, y, s, color) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.fillStyle = color;
  c.strokeStyle = color;
  c.lineWidth = 3.2;
  c.lineCap = 'round';
  if (kind === 0) {                              // fish
    c.beginPath(); c.ellipse(0, 0, 16, 9, 0, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(-12, 0); c.lineTo(-24, -9); c.lineTo(-24, 9); c.closePath(); c.fill();
    c.fillStyle = 'rgba(0,0,0,0.5)'; c.beginPath(); c.arc(8, -2, 2, 0, TAU); c.fill();
  } else if (kind === 1) {                       // trilobite
    c.beginPath(); c.ellipse(0, 0, 10, 17, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.35)';
    for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(-10, i * 5); c.lineTo(10, i * 5); c.stroke(); }
  } else if (kind === 2) {                       // spiral shell
    c.beginPath(); c.arc(0, 0, 15, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.4)'; c.beginPath();
    for (let a = 0; a < 12; a += 0.3) c.lineTo(Math.cos(a) * (1 + a), Math.sin(a) * (1 + a));
    c.stroke();
  } else if (kind === 3) {                       // coral
    c.beginPath(); c.moveTo(0, 16); c.lineTo(0, -2); c.moveTo(0, 6); c.lineTo(-10, -8); c.moveTo(0, 2); c.lineTo(10, -12); c.moveTo(0, -2); c.lineTo(0, -16); c.stroke();
    c.lineWidth = 5; c.stroke();
  } else {                                       // starfish
    c.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 7 : 17; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    c.closePath(); c.fill();
  }
  c.restore();
}

// ---------------------------------------------------------------------------------------
// b5: pig + dawn land
// ---------------------------------------------------------------------------------------

function pig(g, x, y, len, a = 1) {
  if (a <= 0) return;
  const c = g.ctx;
  const s = len / 400;
  c.save();
  c.globalAlpha *= a;
  c.translate(x, y);
  c.scale(s, s);
  c.fillStyle = '#f0a8a8'; c.strokeStyle = '#8a4a4a'; c.lineWidth = 5; c.lineJoin = 'round';
  for (const lx of [-120, -80, 90, 130]) { c.fillRect(lx - 14, -70, 28, 70); c.strokeRect(lx - 14, -70, 28, 70); }
  c.beginPath(); c.ellipse(0, -120, 190, 100, 0, 0, TAU); c.fill(); c.stroke();                  // body
  c.beginPath(); c.ellipse(185, -125, 70, 62, 0, 0, TAU); c.fill(); c.stroke();                  // head
  c.fillStyle = '#e88a8a'; c.beginPath(); c.ellipse(240, -112, 30, 24, 0, 0, TAU); c.fill(); c.stroke();   // snout
  c.fillStyle = '#6a2a2a'; c.beginPath(); c.arc(232, -112, 4, 0, TAU); c.arc(248, -112, 4, 0, TAU); c.fill();
  c.fillStyle = '#111'; c.beginPath(); c.arc(200, -150, 6, 0, TAU); c.fill();
  c.fillStyle = '#e88a8a'; c.beginPath(); c.moveTo(160, -175); c.lineTo(190, -215); c.lineTo(210, -170); c.closePath(); c.fill(); c.stroke();   // ear
  c.strokeStyle = '#d88888'; c.lineWidth = 7; c.beginPath(); c.moveTo(-185, -130); c.quadraticCurveTo(-225, -160, -200, -190); c.quadraticCurveTo(-180, -205, -195, -170); c.stroke();   // tail
  c.restore();
}

function dawnLand(g, T, o = {}) {
  const pal = L.SKY.dawn;
  const cam = L.pan(T, { ax: 20, ay: 3 });
  const rise = o.rise ?? 0.5;
  L.drawSky(g, pal, { horizon: 700 });
  L.sun(g, 1500, 640 - 330 * rise, 54, pal, 1);
  g.fx.glow(1500, 640 - 330 * rise, 900, '#ffd9a0', 0.14 + 0.1 * rise);
  const far = L.bake(g, 's4-dawn-far', 380, 500, (c) => {
    L.ridge(c, 's4-dh1', { base: 690, amp: 130, color: '#8a6a7a', fade: '#d0a090', freq: 0.4, jag: 4 });
    L.ridge(c, 's4-dh2', { base: 750, amp: 80, color: '#7a6a5a', fade: '#b08a6a', freq: 0.8 });
  });
  L.put(g, far, cam, 0.25);
  L.mist(g, T, { y: 740, h: 100, color: '#f2c8a0', alpha: 0.4, count: 6, seed: 's4-dawn-m' });
  const ground = L.bake(g, 's4-dawn-ground', 700, 380, (c) => {
    const r = g.rng('s4-dg');
    L.groundBase(c, { y0: 780, top: '#8a7458', bottom: '#4a3a2a', seed: 's4dg', count: 900, speck: ['rgba(40,30,20,.4)', 'rgba(220,200,160,.3)'], patches: [{ color: '#a08a68', alpha: 0.3, n: 12 }] });
    for (let i = 0; i < 12; i++) L.rock(c, 60 + i * 160 + r() * 70, 800 + r() * 20, 50 + r() * 80, 26 + r() * 34, '#6a5848', 'dr' + i);
    for (let i = 0; i < 30; i++) {          // dead stumps
      const x = r() * 1920, y = 820 + r() * 240;
      c.strokeStyle = 'rgba(40,30,20,0.6)'; c.lineWidth = 4; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 14, y - 20 - r() * 28); c.stroke();
    }
  });
  L.put(g, ground, cam, 1);
  return cam;
}

// ---------------------------------------------------------------------------------------
// scene
// ---------------------------------------------------------------------------------------

export default {
  id: 'c04s04',
  images: { dime: 'c04/dimetrodon', lyst: 'c04/lystrosaurus', trex: 'c05/tyrannosaurus', eor: 'c05/eoraptor' },
  ambient: { name: 'wind', vol: 0.16 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Bấm vào chiếc buồm!', hotspot: { x: 900, y: 520 },
      sfx: [{ at: 0.4, name: 'chime', opts: { vol: 0.3 } }, { at: 5.4, name: 'pop', opts: { vol: 0.45 } }, { at: 9.5, name: 'pop', opts: { vol: 0.5, pitch: 0.8 } }, { at: 14.3, name: 'chime', opts: { vol: 0.45 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Bấm vào dòng dung nham!', hotspot: { x: 960, y: 800 },
      sfx: [{ at: 0.5, name: 'rumble', opts: { vol: 0.5, dur: 4 } }, { at: 2.5, name: 'impact', opts: { vol: 0.5 } }, { at: 4.3, name: 'boom', opts: { vol: 0.6 } }, { at: 4.6, name: 'fire', opts: { vol: 0.45 } }, { at: 10.8, name: 'rumble', opts: { vol: 0.4, dur: 5 } }, { at: 15.4, name: 'boom', opts: { vol: 0.4, pitch: 0.7 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Bấm vào chiếc nhiệt kế!', hotspot: { x: 260, y: 600 },
      sfx: [{ at: 0.5, name: 'rumble', opts: { vol: 0.3, dur: 3 } }, { at: 4.3, name: 'splash', opts: { vol: 0.5 } }, { at: 4.5, name: 'water', opts: { vol: 0.35 } }, { at: 8.4, name: 'pop', opts: { vol: 0.4, pitch: 0.7 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Bấm vào những chấm sáng còn lại!', hotspot: { x: 960, y: 520 },
      sfx: [{ at: 0.5, name: 'chime', opts: { vol: 0.4 } }, { at: 4.5, name: 'sparkle', opts: { vol: 0.4 } }, { at: 6.0, name: 'sparkle', opts: { vol: 0.35, pitch: 0.8 } }, { at: 8.5, name: 'chime', opts: { vol: 0.5, pitch: 0.8 } }, { at: 9.8, name: 'pop', opts: { vol: 0.45 } }] },
    { id: 'b5', duration: DUR[4], hint: 'Bấm vào chú Lystrosaurus!', hotspot: { x: 800, y: 760 },
      sfx: [{ at: 0.5, name: 'wind', opts: { vol: 0.2 } }, { at: 2.9, name: 'chirp', opts: { vol: 0.3 } }, { at: 5.0, name: 'pop', opts: { vol: 0.4 } }, { at: 10.8, name: 'sparkle', opts: { vol: 0.45 } }, { at: 15.0, name: 'chime', opts: { vol: 0.55 } }, { at: 15.2, name: 'roar', opts: { vol: 0.25, size: 'small' } }] },
  ],

  init(S, g) {
    S.fiss = fissure(g);
    const r = g.rng('s4-icons');
    // 100 icons: kind, colour, random order of fading (the 10 last in the order survive)
    const cols = ['#4fc3f7', '#ffb74d', '#ba68c8', '#81c784', '#f06292'];
    S.icons = [];
    for (let i = 0; i < 100; i++) S.icons.push({ kind: Math.floor(r() * 5), col: cols[Math.floor(r() * 5)], key: r(), ph: r() * 6 });
    const order = S.icons.map((_, i) => i).sort((a, b) => S.icons[a].key - S.icons[b].key);
    S.rank = new Array(100);
    order.forEach((idx, rk) => { S.rank[idx] = rk; });
    S.fish = L.makeShoal('s4-fish', 10, 0, 0, 160);
  },

  render(g, b, t, S) {
    const T = g.time;
    const ctx = g.ctx;

    // ============================================================== intro + b1: Permian desert, Dimetrodon
    if (b <= 0) {
      desert(g, T);
      shimmer(g, T, b === 0 ? 0.04 + 0.12 * g.p(t, CUE1[1], CUE1[1] + 2) : 0.06);
      const walk = b === 0 ? g.p(t, 0, 9, 'outQuad') : 0.3;
      const dx = g.lerp(380, 880, walk);
      const walking = b === 0 && t < 9;
      // sail glows against the low sun
      const pose = L.animal(g, 'dime', {
        x: dx, y: 900, length: 800, facing: 'right', t: g.stepped(T, 12),
        walk: walking ? { hz: 0.9, amp: 5 } : null, tail: { amp: 0.04, hz: 0.7 }, head: { lift: 0.03 * Math.sin(T * 0.9) }, breathe: 0.012, shadowScale: 0.8,
      });
      g.fx.glow(pose.x - 30, pose.y - pose.h * 0.7, 380, '#ff8a3a', 0.18);
      const m = g.meta('dime');
      if (b === 0) {
        L.chip(g, 'Bây giờ là kỷ Permi', 960, 200, { alpha: g.p(t, 0.3, 1.1) * (1 - g.p(t, CUE1[1] + 1.4, CUE1[1] + 2.2)), border: '#ffb347', size: 42 });
        L.chip(g, 'khô hơn · đất liền rộng lớn', 960, 200, { alpha: g.p(t, CUE1[1] + 1.8, CUE1[1] + 2.6) * (1 - g.p(t, CUE1[2] - 0.2, CUE1[2] + 0.4)), border: '#ffd27a', size: 38 });
        const sail = L.anchor(pose, m, 0.62, 0.08, false);
        g.text.label('chiếc buồm trên lưng', 700, 290, { size: 38, color: '#fff0c8', alpha: g.p(t, CUE1[2], CUE1[2] + 0.8) * (1 - g.p(t, CUE1[3] - 0.2, CUE1[3] + 0.4)), box: true, line: sail });
        g.text.era('Dimetrodon', g.p(t, CUE1[2] - 0.2, CUE1[2] + 0.8) * (1 - g.p(t, CUE1[3], CUE1[3] + 1)), { sub: 'đọc là Đi-mê-trô-đôn' });
        // 9.3 "not a dinosaur": a T-rex silhouette crossed out
        const na = g.p(t, CUE1[3], CUE1[3] + 0.9);
        if (na > 0) {
          L.animal(g, 'trex', { x: 1560, y: 520, length: 240, facing: 'left', t: g.stepped(T, 12), silhouette: 0.95, silhouetteColor: '#2a1812', alpha: na * (1 - g.p(t, CUE1[4] - 0.2, CUE1[4] + 0.6)), shadow: false });
          noSign(g, 1560, 440, 170, na * (1 - g.p(t, CUE1[4] - 0.2, CUE1[4] + 0.6)));
          L.chip(g, 'KHÔNG phải khủng long!', 960, 200, { alpha: na * (1 - g.p(t, CUE1[4] - 0.2, CUE1[4] + 0.5)), border: '#ff6a5a', size: 44 });
        }
        // 14.1 family tree
        familyTree(g, 1100, 90, 760, 340, g.p(t, CUE1[4], CUE1[4] + 1.0));
        L.chip(g, 'sống trước khủng long rất lâu', 640, 200, { alpha: g.p(t, CUE1[4] + 1.4, CUE1[4] + 2.2), border: '#9fe08a', size: 36 });
      } else {
        g.text.era('Đại tuyệt chủng kỷ Permi', g.p(t, 0.3, 1.5), { sub: 'kỷ Permi · khoảng 299 đến 252 triệu năm trước' });
      }
      L.motes(g, T, { count: 40, color: '#ffe0a8', alpha: 0.3, wind: 22, seed: 's4-dust', size: 2, y0: 300, y1: 900 });
      return;
    }

    // ============================================================== b2: Siberian Traps
    if (b === 1) {
      const sh = g.shake(t, 1.0, 3.0, 9, 'traps-a');
      const sh2 = g.shake(t, CUE2[1], 2.5, 18, 'traps-b');
      const kx = sh.x + sh2.x, ky = sh.y + sh2.y;
      const darken = g.p(t, 0, 5);
      g.camera({ x: 960 - kx, y: 540 - ky }, () => {
        const pal = { ...L.SKY.permian, top: g.mix(L.SKY.permian.top, L.SKY.fire.top, darken), mid: g.mix(L.SKY.permian.mid, L.SKY.fire.mid, darken), low: g.mix(L.SKY.permian.low, L.SKY.fire.low, darken), haze: g.mix(L.SKY.permian.haze, L.SKY.fire.haze, darken), sun: L.SKY.permian.sun };
        L.drawSky(g, pal, { horizon: 740 });
        const ridges = L.bake(g, 's4-b2-ridge', 400, 480, (c) => {
          L.ridge(c, 's4-b2-r1', { base: 720, amp: 140, color: '#2a1414', fade: '#3a1a14', freq: 0.4, jag: 5 });
          L.volcano(c, 520, 800, 820, 270, { color: '#2a1614', light: '#4a2a22', crater: '#ff8a3a' });
          L.volcano(c, 1400, 800, 780, 240, { color: '#2a1614', light: '#4a2a22', crater: '#ff8a3a' });
          L.ridge(c, 's4-b2-r2', { base: 790, amp: 70, color: '#1e0e0e', fade: '#2a1210', freq: 0.8 });
        });
        L.put(g, ridges, null, 1);
        // glowing sky from below
        g.fx.glow(960, 780, 1300, '#ff5a1a', 0.18 + 0.3 * g.p(t, CUE2[1], CUE2[1] + 3));
        const ground = L.bake(g, 's4-b2-ground', 740, 380, (c) => {
          L.groundBase(c, { y0: 790, top: '#2c1a18', bottom: '#0c0606', seed: 's4b2', count: 700, speck: ['rgba(255,120,60,.12)', 'rgba(0,0,0,.4)'], patches: [{ color: '#3a2220', alpha: 0.3, n: 10 }] });
          const rg = g.rng('s4-b2-rock');
          for (let i = 0; i < 14; i++) L.rock(c, rg() * 1920, 820 + rg() * 220, 60 + rg() * 110, 30 + rg() * 50, '#2a1c1a', 'b2r' + i);
        });
        L.put(g, ground, null, 1);
        // the ground cracks open (0.3 -> 3.8)
        const crack = g.p(t, CUE2[0], CUE2[0] + 3.5, 'inOutSine');
        const wide = 1 + 0.9 * g.p(t, CUE2[1], CUE2[1] + 4);
        drawFissure(g, S.fiss, crack, T, { wide });
        // lava rivers (after 4.2)
        const rv = g.p(t, CUE2[1] + 0.4, CUE2[1] + 3);
        [380, 900, 1420, 1760].forEach((x, i) => lavaRiver(g, x, T + i, rv * (0.7 + 0.3 * ((i + 1) % 2)), i));
        // fountains
        const fk = g.p(t, CUE2[1], CUE2[1] + 1.8, 'outCubic');
        if (fk > 0) {
          [[520, 548], [960, 800], [1400, 562]].forEach(([x, y], i) => {
            g.fx.glow(x, y - 40, 340 * fk, '#ff7a2a', 0.55);
            g.fx.glow(x, y - 160 * fk, 200 * fk, '#ffd27a', 0.35);
            g.fx.particles({ seed: 'fount' + i, count: 170, t: T, origin: { x, y }, originSpread: 26, speed: [340 * fk, 900 * fk], angle: [-Math.PI * 0.62, -Math.PI * 0.38], life: [1.6, 2.8], size: [5, 15], colors: ['#ffe29a', '#ffa03a', '#ff5a1a'], gravity: 700, loop: true, emitOver: 2, shape: 'glow', fade: 'out' });
          });
        }
        // smoke columns
        const smk = g.p(t, CUE2[1], CUE2[1] + 4);
        if (smk > 0) {
          const r = g.rng('s4-smoke');
          for (let i = 0; i < 26; i++) {
            const x = 300 + r() * 1300, sp = 30 + r() * 40, ph = r();
            const age = ((T * 0.12 + ph) % 1);
            L.blob(ctx, x + (age * 120 - 60) * (r() - 0.5), 780 - age * 700, 90 + age * 150, 70 + age * 120, '#1a0e0c', 0.55 * smk * (1 - age * 0.6));
            void sp;
          }
        }
        L.mist(g, T, { y: 800, h: 160, color: '#ff7a3a', alpha: 0.12 * fk, count: 4, seed: 's4-b2-heat', speed: 7 });
      });
      g.fx.fall({ seed: 's4-ash', count: 110, t: T, kind: 'ash', alpha: 0.7 * g.p(t, CUE2[1], CUE2[1] + 3), wind: 40 });
      g.fx.fall({ seed: 's4-ember', count: 70, t: T, kind: 'ember', alpha: 0.8 * g.p(t, CUE2[1], CUE2[1] + 3) });
      // labels
      L.chip(g, 'Siberia', 960, 200, { icon: '📍', alpha: g.p(t, 0.5, 1.3) * (1 - g.p(t, CUE2[1] - 0.2, CUE2[1] + 0.4)), border: '#ff9a6a', size: 44 });
      L.chip(g, 'núi lửa khổng lồ · dòng đá nóng chảy', 960, 200, { alpha: g.p(t, CUE2[1] + 0.4, CUE2[1] + 1.2) * (1 - g.p(t, CUE2[2] - 0.2, CUE2[2] + 0.4)), border: '#ff9a6a', size: 38 });
      if (t > CUE2[2]) {
        const yrs = Math.min(9, Math.floor((t - CUE2[2]) / 1.0) + 1);
        L.chip(g, `⏳ ${yrs * 100}.000 năm…`, 960, 200, { alpha: g.p(t, CUE2[2], CUE2[2] + 0.6) * (1 - g.p(t, CUE2[3] - 0.2, CUE2[3] + 0.4)), border: '#ffb347', size: 46 });
      }
      L.wash(g, '#ff2a10', 0.22 * g.p(t, CUE2[3], CUE2[3] + 1.5));
      g.fx.flash(0.22 * (1 - g.p(t, CUE2[3], CUE2[3] + 0.6)) * (t >= CUE2[3] ? 1 : 0), '#ff8a4a');
      L.chip(g, 'Trời đất đỏ rực', 960, 200, { alpha: g.p(t, CUE2[3] + 0.4, CUE2[3] + 1.2), border: '#ff6a4a', size: 46 });
      g.text.era('Núi lửa Siberia', g.p(t, 0, 1) * (1 - g.p(t, CUE2[1], CUE2[1] + 1)), { sub: 'mặt đất nứt toác' });
      return;
    }

    // ============================================================== b3: heat, sick sea
    if (b === 2) {
      const dive = g.p(t, CUE3[1], CUE3[1] + 1.4, 'inOutCubic');
      const sick = g.p(t, CUE3[1] + 0.6, CUE3[2] + 3.5, 'inOutSine');
      const heat = g.p(t, CUE3[0], CUE3[1] - 0.2, 'inOutSine');
      g.camera({ x: 960, y: 540 + 1080 * dive }, () => {
        // ---- above: smoky sky, sea, thermometer
        const pal = { ...L.SKY.permian };
        pal.top = g.mix('#33527c', '#2a1c20', heat); pal.mid = g.mix('#e0986a', '#9a4a2a', heat); pal.low = g.mix('#f9d9a2', '#e88a4a', heat); pal.haze = g.mix('#f1c18c', '#c4602a', heat);
        L.drawSky(g, pal, { horizon: 640 });
        g.fx.glow(1500, 300, 800, '#ffb06a', 0.2 + 0.25 * heat);
        const seaTop = ctx.createLinearGradient(0, 640, 0, 1080);
        seaTop.addColorStop(0, g.mix('#5aa8c8', '#8a8a50', heat)); seaTop.addColorStop(1, g.mix('#0d4676', '#3a3a1c', heat));
        ctx.fillStyle = seaTop;
        ctx.fillRect(-300, 640, L.W + 600, 600);
        const rg = g.rng('s4-b3-waves');
        ctx.strokeStyle = 'rgba(255,240,220,0.22)'; ctx.lineWidth = 2;
        for (let i = 0; i < 30; i++) {
          const y = 660 + Math.pow(rg(), 1.5) * 400, len = 80 + (y - 640) * 0.5, x = (((rg() * 2200) + T * (6 + (y - 640) * 0.03)) % 2200) - 150;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + len / 2, y - 6, x + len, y); ctx.stroke();
        }
        // smoke blanket spreading from volcanoes at the left
        const smk = g.p(t, 0.1, 3.8);
        const rs = g.rng('s4-b3-smoke');
        for (let i = 0; i < 34; i++) {
          const x0 = rs() * 2200 - 150, y0 = 80 + rs() * 420, rad = 160 + rs() * 220;
          const dx = (T * 6 * (0.5 + rs())) % 80;
          L.blob(ctx, x0 + dx, y0 + 30 * Math.sin(T * 0.2 + i), rad, rad * 0.45, i % 3 ? '#2a1c1c' : '#4a2c22', 0.55 * smk);
        }
        L.mist(g, T, { y: 640, h: 80, color: '#ffb070', alpha: 0.25 * heat, count: 5, seed: 's4-b3-heat', speed: 6 });
        // thermometer
        const tx = 250, ty0 = 330, ty1 = 780;
        const ta = g.p(t, 0.2, 1.0) * (1 - dive);
        if (ta > 0) {
          ctx.save();
          ctx.globalAlpha = ta;
          L.rr(ctx, tx - 34, ty0 - 20, 68, ty1 - ty0 + 100, 34);
          ctx.fillStyle = 'rgba(255,255,255,0.88)'; ctx.fill();
          ctx.strokeStyle = '#3a2a22'; ctx.lineWidth = 6; ctx.stroke();
          const lvl = g.lerp(0.2, 0.95, heat);
          ctx.fillStyle = '#e8402a';
          ctx.fillRect(tx - 14, ty1 - (ty1 - ty0) * lvl, 28, (ty1 - ty0) * lvl + 20);
          ctx.beginPath(); ctx.arc(tx, ty1 + 52, 40, 0, TAU); ctx.fill(); ctx.strokeStyle = '#3a2a22'; ctx.stroke();
          ctx.restore();
        }
        // ---- below (world y + 1080): sick sea
        ctx.save();
        ctx.beginPath(); ctx.rect(-400, 1080, L.W + 800, 1300); ctx.clip();
        ctx.translate(0, 1080);
        const sickTop = g.mix('#34b4da', '#9a9a42', sick), sickMid = g.mix('#1279a8', '#6a6a30', sick), sickBot = g.mix('#06304f', '#2a2a14', sick);
        L.underwater(g, T, { top: sickTop, mid: sickMid, bottom: sickBot });
        L.shafts(g, T, { count: 7, alpha: 0.12 * (1 - 0.6 * sick), color: g.mix('#bff4ff', '#e8e49a', sick) });
        const rb = reefLayer(g, 's4-reef-v', CORAL_VIVID), rp = reefLayer(g, 's4-reef-p', CORAL_PALE);
        const bleach = g.p(t, CUE3[2], CUE3[2] + 3.5, 'inOutSine');
        L.put(g, rb, null, 1, 1 - bleach);
        L.put(g, rp, null, 1, bleach);
        L.mist(g, T, { y: 760, h: 240, color: g.mix('#7fd0e8', '#a8a850', sick), alpha: 0.12 + 0.22 * sick, count: 5, seed: 's4-b3-murk' });
        // fish getting slower and paler, drifting down
        const fishCols = [g.mix('#ffd27a', '#8a8a6a', sick), g.mix('#ffb347', '#7a7a60', sick), g.mix('#fff1c0', '#9a9a80', sick)];
        L.drawShoal(g, { ...S.fish, cx: 1000 + 30 * Math.sin(T * 0.15), cy: 360 + 120 * sick }, T * (1 - 0.7 * sick), -1, { x: 0, y: 0 }, { dir: 1, colors: fishCols });
        L.bubbles(g, T, { count: Math.round(26 * (1 - sick)), seed: 'b3-bub', alpha: 0.5 * (1 - sick) });
        ctx.restore();
      });
      // labels (screen space)
      L.chip(g, 'khói và khí làm Trái Đất nóng lên', 960, 200, { alpha: g.p(t, 0.5, 1.3) * (1 - g.p(t, CUE3[1] - 0.2, CUE3[1] + 0.3)), border: '#ff9a6a', size: 40 });
      g.text.label('nóng lên!', 250, 250, { size: 48, color: '#ffb8a0', alpha: g.p(t, 1.5, 2.3) * (1 - dive), box: true });
      L.chip(g, 'biển nóng dần', 960, 200, { alpha: g.p(t, CUE3[1] + 1.2, CUE3[1] + 2.0) * (1 - g.p(t, CUE3[1] + 3.6, CUE3[1] + 4.2)), border: '#ffd27a', size: 40 });
      L.chip(g, 'nước biển chua và thiếu oxy', 960, 200, { alpha: g.p(t, CUE3[1] + 3.8, CUE3[1] + 4.6) * (1 - g.p(t, CUE3[2] - 0.2, CUE3[2] + 0.4)), border: '#d8e060', size: 38 });
      L.chip(g, 'san hô nhạt màu, sinh vật yếu dần', 960, 200, { alpha: g.p(t, CUE3[2], CUE3[2] + 0.8), border: '#e8e0d0', size: 38 });
      g.text.era('Trái Đất nóng lên', g.p(t, 0, 1) * (1 - g.p(t, CUE3[1], CUE3[1] + 1)), { sub: 'khí từ núi lửa' });
      return;
    }

    // ============================================================== b4: 9 out of 10 vanish
    if (b === 3) {
      const bg = ctx.createRadialGradient(960, 500, 100, 960, 540, 1200);
      bg.addColorStop(0, '#0e3350'); bg.addColorStop(1, '#030a14');
      ctx.fillStyle = bg;
      ctx.fillRect(-300, -300, L.W + 600, L.H + 600);
      L.shafts(g, T, { count: 6, alpha: 0.07, x0: 300, x1: 1700 });
      L.bubbles(g, T, { count: 14, seed: 'b4-bub', alpha: 0.3 });
      // 10 x 10 grid
      const GX0 = 230, GY0 = 250, DX = 88, DY = 58;
      const fadeT0 = CUE4[1], fadeT1 = CUE4[1] + 3.8;
      for (let i = 0; i < 100; i++) {
        const ic = S.icons[i];
        const col = i % 10, row = Math.floor(i / 10);
        const appear = g.p(g.stepped(t, 10), 0.3 + (i / 100) * 1.8, 0.7 + (i / 100) * 1.8, 'outBack');
        if (appear <= 0) continue;
        const rk = S.rank[i];                        // 0..99: ranks >= 90 survive
        let alive = 1, shrink = 1;
        if (rk < 90) {
          const at = fadeT0 + (rk / 90) * (fadeT1 - fadeT0);
          const k = g.p(g.stepped(t, 10), at, at + 0.5);
          alive = 1 - k; shrink = 1 - 0.5 * k;
        }
        const x = GX0 + col * DX + 20 * (row % 2) * 0 + (row % 2) * 18, y = GY0 + row * DY;
        const bob = 3 * Math.sin(T * 1.5 + ic.ph);
        const survivor = rk >= 90;
        ctx.save();
        ctx.globalAlpha = alive * Math.min(1, appear);
        if (survivor && t > fadeT1) g.fx.glow(x, y + bob, 40, '#ffe9a0', 0.4 * (0.6 + 0.4 * Math.sin(T * 2 + ic.ph)));
        icon(ctx, ic.kind, x, y + bob, 1.4 * shrink * appear, ic.col);
        ctx.restore();
      }
      // counters
      const gone = Math.round(90 * g.p(t, fadeT0, fadeT1, 'linear'));
      const ca = g.p(t, fadeT0 - 0.3, fadeT0 + 0.5);
      g.text.label(`${gone}`, 1500, 300, { size: 130, color: '#ff9a8a', alpha: ca });
      g.text.label('loài biến mất', 1500, 372, { size: 36, color: '#ffd0c8', alpha: ca });
      g.text.label('trong 100 loài sống dưới biển', 1500, 416, { size: 30, color: '#cfe8ff', alpha: ca });
      L.chip(g, 'Cuộc đại tuyệt chủng tồi tệ nhất mà người ta biết', 960, 200, { alpha: g.p(t, 0.3, 1.2) * (1 - g.p(t, CUE4[1] + 0.5, CUE4[1] + 1.2)), border: '#ff6a5a', size: 38 });
      L.chip(g, 'khoảng 9 trong 10 loài biển', 960, 200, { alpha: g.p(t, CUE4[1] + 1.0, CUE4[1] + 1.8) * (1 - g.p(t, CUE4[2] - 0.2, CUE4[2] + 0.4)), border: '#ff9a8a', size: 42 });
      // 8.4 fact card + bars
      const fa = g.p(t, CUE4[2], CUE4[2] + 0.9, 'linear');
      if (fa > 0) {
        const cx = 1090, cy = 520, cw = 780, ch = 300;
        L.card(g, cx, cy, cw, ch, { fill: 'rgba(8,24,40,0.85)', border: '#ffb347', alpha: fa });
        g.text.label('Em có biết không?', cx + 190, cy + 40, { size: 36, color: '#ffb347', alpha: fa });
        const bar = (label, k, y, col, a0) => {
          const pa = g.p(t, a0, a0 + 1.4, 'outCubic');
          ctx.save();
          ctx.globalAlpha = fa;
          ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(cx + 260, y, 420, 44);
          ctx.fillStyle = col; ctx.fillRect(cx + 260, y, 420 * k * pa, 44);
          ctx.restore();
          g.text.label(label, cx + 250, y + 24, { size: 27, color: '#fff', alpha: fa, align: 'right' });
          g.text.label(`${Math.round(k * 100 * pa)} %`, cx + 260 + 420 * k * pa + 44, y + 24, { size: 28, color: col, alpha: fa });
        };
        bar('Permi (loài biển)', 0.9, cy + 100, '#ff7a6a', CUE4[2] + 0.4);
        bar('Khủng long (mọi loài)', 0.75, cy + 190, '#ffd27a', CUE4[3]);
      }
      g.text.era('Đại tuyệt chủng', g.p(t, 0, 1) * (1 - g.p(t, 6, 7)), { sub: 'tồi tệ nhất mà người ta biết' });
      return;
    }

    // ============================================================== b5: survivors, Lystrosaurus
    {
      const rise = g.p(t, 0.3, 14, 'inOutSine');
      const cam = dawnLand(g, T, { rise });
      const ts = g.stepped(T, 12);
      void cam;
      // a few green sprouts coming back (fern fronds growing)
      const sg = g.p(t, 1.0, 9, 'outCubic');
      ctx.save();
      const rr = g.rng('s4-sprout');
      for (let i = 0; i < 14; i++) {
        const x = 120 + i * 130 + rr() * 60, y = 830 + rr() * 200;
        const k = Math.min(1, sg * (0.5 + rr()));
        L.fern(ctx, x, y, 60 * k + 4, { color: '#5aa048', light: '#86c05a', fronds: 6, seed: 'spr' + i, sway: 0.1 * Math.sin(T * 0.8 + i) });
      }
      ctx.restore();
      // herd of Lystrosaurus (loops across the land); hero in the foreground
      const herd = [
        { len: 250, y: 800, x0: 300, sp: 14, hz: 1.4, a: 0.9, tint: '#c8b8b0' },
        { len: 300, y: 830, x0: 1100, sp: 14, hz: 1.3, a: 0.95, tint: null },
      ];
      herd.forEach((h, i) => {
        const x = ((h.x0 + T * h.sp) % 2400) - 200;
        L.animal(g, 'lyst', { x, y: h.y, length: h.len, facing: 'right', t: ts + i * 3, walk: { hz: h.hz, amp: 4 }, tail: { amp: 0.04, hz: 0.7 }, tint: h.tint || undefined, alpha: g.p(t, 0.6, 1.8) * h.a, shadowScale: 0.8 });
      });
      const hx = g.lerp(-300, 760, g.p(t, 0.3, 4.0, 'outCubic')) + 18 * Math.sin(T * 0.12);
      const graze = t > CUE5[2] - 3 ? Math.max(0, Math.sin(g.stepped(t, 6) * 2.6)) : 0;
      const pose = L.animal(g, 'lyst', { x: hx, y: 950, length: 560, facing: 'right', t: ts, walk: t < 4 ? { hz: 1.2, amp: 5 } : null, tail: { amp: 0.04, hz: 0.8 }, tilt: 0.1 * graze, breathe: 0.012, shadowScale: 0.8 });
      const m = g.meta('lyst');
      // 2.7 pig-size compare (pig appears beside), tusks, plant-eater
      L.chip(g, 'Nhưng sự sống vẫn tìm ra đường', 960, 200, { alpha: g.p(t, 0.3, 1.1) * (1 - g.p(t, CUE5[1] - 0.2, CUE5[1] + 0.4)), border: '#9fe08a', size: 42 });
      const pa = g.p(t, CUE5[1] + 0.6, CUE5[1] + 1.6) * (1 - g.p(t, CUE5[1] + 6.2, CUE5[1] + 7.0));
      pig(g, 1500, 960, 520, pa);
      g.text.label('Lystrosaurus ≈ con lợn', 1280, 620, { size: 36, color: '#ffe2a8', alpha: pa, box: true });
      L.chip(g, 'to cỡ con lợn', 960, 200, { alpha: pa * (1 - g.p(t, CUE5[1] + 4.2, CUE5[1] + 4.8)), border: '#f0a8a8', size: 38 });
      const tusk = L.anchor(pose, m, 0.08, 0.52, true);
      g.text.label('hai chiếc ngà', 330, 300, { size: 38, color: '#fff0c8', alpha: g.p(t, CUE5[1] + 3.6, CUE5[1] + 4.4) * (1 - g.p(t, CUE5[2] - 1, CUE5[2] - 0.2)), box: true, line: tusk });
      L.chip(g, 'chỉ ăn thực vật', 960, 200, { alpha: g.p(t, CUE5[1] + 5.0, CUE5[1] + 5.8) * (1 - g.p(t, CUE5[1] + 7.4, CUE5[1] + 8.0)), border: '#9fe08a', size: 38 });
      L.chip(g, 'sống sót và lan ra khắp nơi', 960, 200, { alpha: g.p(t, CUE5[1] + 7.6, CUE5[1] + 8.4) * (1 - g.p(t, CUE5[2] - 0.2, CUE5[2] + 0.4)), border: '#ffd27a', size: 38 });
      // 10.6 empty world = opportunity: dotted arrows spreading out
      const sp = g.p(t, CUE5[2], CUE5[2] + 1.6);
      if (sp > 0) {
        ctx.save();
        ctx.setLineDash([20, 16]); ctx.lineDashOffset = -T * 30;
        ctx.strokeStyle = `rgba(255,226,168,${0.7 * sp})`; ctx.lineWidth = 7; ctx.lineCap = 'round';
        [[-1, 0.0], [1, 0.0]].forEach(([d]) => { ctx.beginPath(); ctx.moveTo(pose.x, 640); ctx.quadraticCurveTo(pose.x + d * 400, 520, pose.x + d * 800 * sp, 600); ctx.stroke(); });
        ctx.restore();
        L.chip(g, 'thế giới trống trải = cơ hội', 960, 200, { alpha: sp * (1 - g.p(t, CUE5[3] - 0.2, CUE5[3] + 0.4)), border: '#ffd27a', size: 40 });
      }
      // 14.8 first dinosaurs are coming
      const da = g.p(t, CUE5[3], CUE5[3] + 1.6);
      if (da > 0) {
        g.fx.glow(1500, 700, 360, '#ffd9a0', 0.35 * da);
        L.animal(g, 'eor', { x: 1560 + 20 * (1 - da), y: 780, length: 330, facing: 'left', t: ts, silhouette: 0.92, silhouetteColor: '#2a1822', alpha: da, tail: { amp: 0.04, hz: 0.7 }, shadow: false });
        L.chip(g, 'Chẳng bao lâu: những con khủng long đầu tiên!', 960, 200, { alpha: da, border: '#ffb347', size: 38 });
        L.chip(g, 'Chương 5 · Thời khủng long →', 1480, 560, { alpha: g.p(t, CUE5[3] + 1.4, CUE5[3] + 2.2), border: '#9fe0ff', size: 34 });
      }
      g.text.era('Kẻ sống sót', g.p(t, 0, 1) * (1 - g.p(t, 6, 7)), { sub: 'Lystrosaurus · đọc là Lít-xtrô-sau-rớt' });
      L.motes(g, T, { count: 40, color: '#ffe0b0', alpha: 0.3, wind: 12, seed: 's4-dawn-motes', size: 2, y0: 300, y1: 900 });
    }
  },
};
