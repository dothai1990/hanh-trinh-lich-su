/**
 * scenes/c10/s01.js — c10s01 "Con đường tơ lụa" (khoảng 2.000 đến 600 năm trước).
 *
 * Role:      b1 a parchment map of Asia + Europe: city icons pop up, dotted routes draw themselves and
 *            branch into a web (three land routes + a sea route), "hơn 6.000 km", the name appears;
 *            b2 a camel caravan crosses golden dunes at dusk, the lead camel stops and the camera
 *            pushes in on its humps: "?" flips into a fat drop (humps store fat, not water);
 *            b3 silk in stop-motion (leaf, silkworm bites, cocoon, one long thread, loom, silk onto a
 *            camel) then a two-way parade of goods (west: lụa, giấy, đồ sứ; east: thủy tinh, ngựa, len);
 *            b4 ideas float along the routes like fireflies, a bundle is handed from trader to trader,
 *            Marco Polo walks east (1271 → 1295 counter, portrait), the Catalan Atlas picture (it closes its own idea),
 *            b5 "Tóm tắt" = the engine recap montage (js/core/recap.js) + the "Tiếp theo" plate (the castle teaser lives there).
 * Inputs:    scene contract (spec §3.1); images camel, silkworm, polo, atlas (assets/img/c10); helpers ./_lib.js.
 *            CUE_* = sentence start times derived from the narration mp3 lengths (content/narration/c10.json).
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic render(g,b,t,S); idle loops keep moving for t beyond the duration;
 *            labels stay at y <= ~850 (subtitle band); thinned with g.quality; baked layers via g.layer.
 * Failure:   missing image -> engine placeholder; all other art is code-drawn.
 */
import * as L from './_lib.js';

const DUR = [21, 19, 22, 18.5];
const CUE1 = [0.3, 5.0, 11.8, 16.9];
const CUE2 = [0.3, 2.6, 8.1, 11.7, 13.0];
const CUE3 = [0.3, 2.0, 3.0, 9.8, 16.3];
const CUE4 = [0.3, 7.8, 12.9];
const TAU = Math.PI * 2;
const SERIF = '"Palatino Linotype", "Book Antiqua", Georgia, serif';

// ---------------------------------------------------------------------------------------
// the parchment map (baked once) and its routes
// ---------------------------------------------------------------------------------------
const MR = { x: 120, y: 150, w: 1680, h: 690 };
const MV = { lon0: -14, lon1: 130, lat0: 4, lat1: 62 };
const mp = L.flatMapper(MR, MV);
const SEA = '#aebfae';
const RT_DEF = {
  north: [[108, 34], [100, 37], [92, 40.5], [82, 42], [72, 40], [62, 38.5], [52, 37], [43, 36.5], [36, 35]],
  south: [[108, 34], [102, 31], [94, 34.5], [86, 37], [76, 36], [66, 33], [56, 30], [48, 31], [40, 33], [35.5, 33.5]],
  steppe: [[108, 34], [104, 41], [95, 45], [80, 46], [65, 46], [52, 45], [42, 43], [30, 41]],
  sea: [[110, 21], [105, 10], [98, 4.5], [88, 6], [76, 9], [62, 14], [50, 13], [43, 16.5], [38, 22], [35, 29], [34.5, 33]],
};
const routes = {};
for (const [k, v] of Object.entries(RT_DEF)) routes[k] = L.route('s1-' + k, v.map(([lo, la]) => mp(lo, la)), 10);

const CITY = [
  { lon: 108, lat: 34, kind: 'pagoda', at: 0.6 },
  { lon: 98, lat: 38, kind: 'walls', at: 1.2 },
  { lon: 70, lat: 40, kind: 'dome', at: 1.9 },
  { lon: 52, lat: 36, kind: 'dome', at: 2.6 },
  { lon: 36, lat: 35.5, kind: 'dome', at: 3.2 },
  { lon: 12, lat: 42, kind: 'walls', at: 3.8 },
  { lon: 26, lat: 40.5, kind: 'dome', at: 4.3 },
];

function cityIcon(g, x, y, s, kind, a) {
  if (a <= 0) return;
  const c = g.ctx;
  c.save();
  c.globalAlpha *= Math.min(1, a * 1.4);
  c.translate(x, y + (1 - a) * 18);
  c.scale(s * a, s * a);
  c.lineJoin = 'round';
  c.strokeStyle = '#4a2a10'; c.lineWidth = 2.2;
  if (kind === 'pagoda') {
    c.fillStyle = '#b0402a';
    for (let i = 0; i < 3; i++) {
      const w = 26 - i * 5, yy = -i * 15;
      c.beginPath(); c.moveTo(-w, yy); c.lineTo(-w * 0.7, yy - 8); c.lineTo(w * 0.7, yy - 8); c.lineTo(w, yy); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#e6c88a'; c.fillRect(-w * 0.55, yy, w * 1.1, 7); c.strokeRect(-w * 0.55, yy, w * 1.1, 7); c.fillStyle = '#b0402a';
    }
    c.beginPath(); c.moveTo(0, -40); c.lineTo(0, -52); c.stroke();
  } else if (kind === 'dome') {
    c.fillStyle = '#e8d6a8';
    c.fillRect(-20, -12, 40, 14); c.strokeRect(-20, -12, 40, 14);
    c.fillStyle = '#3f7e9a'; c.beginPath(); c.arc(0, -12, 15, Math.PI, TAU); c.fill(); c.stroke();
    c.fillStyle = '#e8d6a8'; c.fillRect(22, -34, 7, 36); c.strokeRect(22, -34, 7, 36);
    c.fillStyle = '#3f7e9a'; c.beginPath(); c.moveTo(21, -34); c.lineTo(25.5, -46); c.lineTo(30, -34); c.closePath(); c.fill(); c.stroke();
  } else {
    c.fillStyle = '#d8c08a';
    c.fillRect(-24, -16, 48, 18); c.strokeRect(-24, -16, 48, 18);
    for (const dx of [-24, -6, 12]) { c.fillRect(dx, -22, 10, 7); c.strokeRect(dx, -22, 10, 7); }
    c.fillStyle = '#7a3b1f'; c.beginPath(); c.arc(0, 2, 7, Math.PI, TAU); c.fill();
  }
  c.restore();
}

function mapLayer(g) {
  return g.layer('s1-map', 1920, 1080, (c) => {
    L.parchment(c, 0, 0, 1920, 1080, { seed: 's1-map', base: '#efdcab', edge: '#a8773f', stains: 22 });
    c.fillStyle = SEA; c.fillRect(MR.x, MR.y, MR.w, MR.h);
    const r = g.rng('s1-waves');
    c.strokeStyle = 'rgba(40,90,100,0.28)'; c.lineWidth = 2; c.lineCap = 'round';
    for (let i = 0; i < 90; i++) {
      const x = MR.x + 20 + r() * (MR.w - 40), y = MR.y + 20 + r() * (MR.h - 40);
      c.beginPath(); c.moveTo(x - 14, y); c.quadraticCurveTo(x - 7, y - 6, x, y); c.quadraticCurveTo(x + 7, y + 6, x + 14, y); c.stroke();
    }
    L.drawLand(c, mp, { fill: '#ecdcaa', ink: '#5c3a18', lw: 3 });
    // Mediterranean sea (hand-shaped water over the coarse coast)
    const med = [[-6, 36], [-2, 37.2], [3, 39.2], [8, 40.4], [11, 38.6], [14, 38.4], [18, 39.4], [24, 36.2], [30, 35.2], [35.5, 36], [36, 32.4], [30, 31.4], [20, 32.4], [11, 34.2], [8, 37], [0, 35.6]];
    c.beginPath(); med.forEach(([lo, la], i) => { const [x, y] = mp(lo, la); if (i === 0) c.moveTo(x, y); else c.lineTo(x, y); }); c.closePath();
    c.fillStyle = SEA; c.fill(); c.strokeStyle = '#5c3a18'; c.lineWidth = 3; c.stroke();
    // mountains and dunes
    const mount = (x, y, s) => {
      c.fillStyle = '#9c8a78'; c.beginPath(); c.moveTo(x - 24 * s, y); c.lineTo(x, y - 40 * s); c.lineTo(x + 26 * s, y); c.closePath(); c.fill();
      c.fillStyle = 'rgba(70,52,40,0.45)'; c.beginPath(); c.moveTo(x, y - 40 * s); c.lineTo(x + 26 * s, y); c.lineTo(x + 4 * s, y); c.closePath(); c.fill();
      c.fillStyle = '#fbf7ee'; c.beginPath(); c.moveTo(x, y - 40 * s); c.lineTo(x - 8 * s, y - 24 * s); c.lineTo(x - 2 * s, y - 28 * s); c.lineTo(x + 3 * s, y - 22 * s); c.lineTo(x + 8 * s, y - 26 * s); c.closePath(); c.fill();
      c.strokeStyle = '#4a2a10'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(x - 24 * s, y); c.lineTo(x, y - 40 * s); c.lineTo(x + 26 * s, y); c.stroke();
    };
    const rm = g.rng('s1-mounts');
    const mounts = [[64, 33, 14, 8], [68, 38, 16, 8], [76, 43, 12, 5], [84, 31, 20, 4], [92, 45, 10, 4], [100, 30, 12, 4], [58, 40, 10, 5]];
    for (const [lo, la, n, spread] of mounts) {
      for (let i = 0; i < Math.min(n, 8); i++) {
        const [x, y] = mp(lo + (rm() - 0.5) * spread * 1.4, la + (rm() - 0.5) * spread * 0.55);
        mount(x, y, 0.55 + rm() * 0.5);
      }
    }
    const dune = (x, y, s) => {
      c.strokeStyle = '#a2702e'; c.lineWidth = 2.2;
      for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x - 24 * s, y + i * 8 * s); c.quadraticCurveTo(x - 8 * s, y - 12 * s + i * 8 * s, x + 4 * s, y + i * 8 * s); c.quadraticCurveTo(x + 14 * s, y - 5 * s + i * 8 * s, x + 26 * s, y + i * 8 * s); c.stroke(); }
    };
    for (let i = 0; i < 9; i++) { const [x, y] = mp(78 + rm() * 14, 37.5 + rm() * 3.4); dune(x, y, 0.8 + rm() * 0.5); }
    for (let i = 0; i < 6; i++) { const [x, y] = mp(46 + rm() * 14, 28 + rm() * 4); dune(x, y, 0.7 + rm() * 0.4); }
    // little sea beasts and a compass rose for the old-map feel
    const [wx, wy] = mp(-4, 12);
    c.strokeStyle = '#2f5560'; c.lineWidth = 3; c.fillStyle = 'rgba(70,120,130,0.35)';
    c.beginPath(); c.moveTo(wx - 50, wy); c.quadraticCurveTo(wx - 20, wy - 46, wx + 10, wy - 10); c.quadraticCurveTo(wx + 40, wy + 20, wx + 70, wy - 6); c.stroke();
    const [kx, ky] = mp(120, 12);
    c.save(); c.translate(kx, ky); c.strokeStyle = '#5c3a18'; c.fillStyle = 'rgba(180,60,40,0.7)'; c.lineWidth = 2.4;
    for (let i = 0; i < 4; i++) { c.save(); c.rotate(i * Math.PI / 2); c.beginPath(); c.moveTo(0, -62); c.lineTo(9, -9); c.lineTo(-9, -9); c.closePath(); c.fill(); c.stroke(); c.restore(); }
    c.beginPath(); c.arc(0, 0, 30, 0, TAU); c.stroke(); c.restore();
    c.font = `italic 700 30px ${SERIF}`; c.fillStyle = 'rgba(92,58,24,0.8)'; c.textAlign = 'center';
    const [dx, dy] = mp(85, 39.2); c.fillText('Sa mạc', dx, dy + 52);
    const [px, py] = mp(66, 35.5); c.fillText('Núi cao', px, py + 50);
    const [ix, iy] = mp(70, 11); c.fillText('Biển', ix, iy);
  });
}

function mapView(g, t, o = {}) {
  const ctx = g.ctx;
  const T = g.time;
  const k = o.zoom ?? 1;
  const cam = L.pan(T, { ax: 14, ay: 6 });
  ctx.save();
  ctx.translate(960 + cam.x + (o.dx || 0), 540 + cam.y + (o.dy || 0));
  ctx.scale(k, k);
  ctx.translate(-960, -540);
  ctx.drawImage(mapLayer(g), 0, 0);
  o.draw?.();
  ctx.restore();
}

// ---------------------------------------------------------------------------------------
// the dune landscape (b2 and the intro)
// ---------------------------------------------------------------------------------------
const DUSK = { top: '#2b2a5e', mid: '#c4604f', low: '#f8b878', haze: '#f0a26a' };

function duskBg(g, T) {
  const ctx = g.ctx;
  const cam = L.pan(T, { ax: 26, ay: 4 });
  const gr = ctx.createLinearGradient(0, 0, 0, 760);
  gr.addColorStop(0, DUSK.top); gr.addColorStop(0.55, DUSK.mid); gr.addColorStop(1, DUSK.low);
  ctx.fillStyle = gr; ctx.fillRect(-300, -300, 2520, 1100);
  g.fx.starfield({ seed: 's1-stars', count: 90, t: T, drift: { x: -2, y: 0 }, twinkle: 0.6, depth: 0.2 });
  g.fx.glow(1520, 600, 560, '#ff9a5a', 0.55);
  g.fx.glow(1520, 600, 150, '#ffe0a8', 0.9);
  ctx.save(); ctx.fillStyle = '#fff0c8'; ctx.beginPath(); ctx.arc(1520, 600, 44, 0, TAU); ctx.fill(); ctx.restore();
  L.clouds(g, T, { y0: 120, y1: 380, count: 6, color: '#ffbf9a', alpha: 0.32, speed: 4, size: 1.2, seed: 's1-cl' });
  L.put(g, L.bake(g, 's1-far', 300, 620, (c) => {
    L.peaks(c, 's1-peaks', { base: 720, amp: 250, n: 6, color: '#7a5073', snow: '#ffd9c0', shade: '#523555' });
    L.ridge(c, 's1-r1', { base: 740, amp: 50, color: '#a06a72', fade: '#d9906a', freq: 0.5 });
  }), cam, 0.25);
  L.put(g, L.bake(g, 's1-dune1', 560, 520, (c) => { L.dunes(c, 's1-d1', { base: 700, amp: 80, light: '#f2b478', shade: '#a65a4a', wl: 700 }); }), cam, 0.5);
  L.put(g, L.bake(g, 's1-dune2', 640, 440, (c) => { L.dunes(c, 's1-d2', { base: 790, amp: 70, light: '#eba064', shade: '#8e4a40', wl: 520 }); }), cam, 0.8);
  return cam;
}

function duskFront(g, T) {
  const cam = L.pan(T, { ax: 26, ay: 4 });
  L.put(g, L.bake(g, 's1-dune3', 840, 240, (c) => { L.dunes(c, 's1-d3', { base: 960, amp: 50, light: '#8a4a3e', shade: '#4a2434', wl: 640 }); }), cam, 1.3);
  L.mist(g, T, { y: 760, h: 140, color: '#ffb890', alpha: 0.2, count: 5, seed: 's1-mist' });
  L.motes(g, T, { count: 60, color: '#ffd9a0', alpha: 0.4, wind: 40, y0: 400, y1: 860, seed: 's1-motes' });
}

const CAMEL_LEN = 330;
const CAMELS = [0, 1, 2, 3, 4].map((i) => ({ i, xEnd: 1500 - i * 300, y: 820 + (i % 2) * 8 }));

function camelAt(g, i, t, T, zoomHump) {
  const cm = CAMELS[i];
  const stride = CAMEL_LEN * 0.6;
  const run = L.runPath(g, t, { x0: cm.xEnd - 700 - i * 40, x1: cm.xEnd, t0: 0.2, t1: 11.0, ease: 'outQuad', stride, fps: 10 });
  const wt = run.moving ? run.cycles : T * 0.3 + i;
  L.shadow(g, run.x - 60, cm.y + 2, CAMEL_LEN * 1.15, 0.5);
  g.creature('camel', { x: run.x, y: cm.y, length: CAMEL_LEN, facing: 'right', t: wt, walk: run.moving ? { hz: 1, amp: 7 } : null, breathe: 0.01, tint: i % 2 ? '#e8c8b0' : null });
  // pack on the back: two cloth bundles + straps
  const bx = run.x - CAMEL_LEN * 0.03, by = cm.y - CAMEL_LEN * 0.66 - (run.moving ? Math.abs(Math.sin(wt * Math.PI)) * 3.5 : 0);
  const ctx = g.ctx;
  ctx.save();
  ctx.translate(bx, by);
  const cols = [['#b33a52', '#f2c1cc'], ['#2f6e8a', '#bfe3ef'], ['#c98a2a', '#fbe3a8'], ['#6a4a8a', '#d8c4ee'], ['#a0422a', '#f0c0a0']][i];
  ctx.fillStyle = cols[0]; ctx.strokeStyle = 'rgba(30,14,6,0.75)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(-46, -8, 92, 50, 12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = cols[1]; ctx.fillRect(-36, 6, 72, 6); ctx.fillRect(-36, 22, 72, 5);
  ctx.strokeStyle = 'rgba(30,14,6,0.7)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-14, -8); ctx.lineTo(-14, 42); ctx.moveTo(18, -8); ctx.lineTo(18, 42); ctx.stroke();
  ctx.restore();
  // bell
  const nx = run.x + CAMEL_LEN * 0.33, ny = cm.y - CAMEL_LEN * 0.33;
  ctx.save(); ctx.fillStyle = '#ffd56a'; ctx.beginPath(); ctx.arc(nx, ny + Math.sin(T * 5 + i) * 2, 6, 0, TAU); ctx.fill(); ctx.restore();
  void zoomHump;
  return { x: run.x, y: cm.y, moving: run.moving, steps: run.steps };
}

function caravanTraders(g, t, T) {
  const walkers = [[0, 150, '#2a1a22'], [2, 160, '#1c1620'], [4, 150, '#241818']];
  for (const [i, dx, col] of walkers) {
    const cm = CAMELS[i];
    const run = L.runPath(g, t, { x0: cm.xEnd - 700 - i * 40 + dx, x1: cm.xEnd + dx, t0: 0.2, t1: 11.0, ease: 'outQuad', stride: 95, fps: 10 });
    const y = cm.y + 38;
    L.shadow(g, run.x, y + 2, 90, 0.4);
    L.person(g, run.x, y, 168, { color: col, walk: run.moving ? run.cycles : undefined, hat: 'wrap', robe: true, carry: i === 2 ? 'sack' : 'staff', t: T + i, dir: 1, rim: 'rgba(255,190,120,0.8)' });
  }
}

// ---------------------------------------------------------------------------------------
// props for b3 (silk)
// ---------------------------------------------------------------------------------------
function leafPath(c) {
  c.beginPath();
  c.moveTo(0, 170);
  c.bezierCurveTo(-210, 130, -260, -70, -30, -175);
  c.quadraticCurveTo(0, -195, 12, -205);
  c.bezierCurveTo(70, -150, 240, -40, 195, 105);
  c.bezierCurveTo(150, 170, 60, 160, 0, 170);
  c.closePath();
}

const BITES = [[190, 40, 34], [172, -30, 30], [120, -92, 28], [-150, 30, 30], [-170, -22, 28], [60, 150, 30], [-70, 140, 28], [150, 110, 26], [-120, -100, 30], [20, -176, 28]];

function trayAndLeaf(g, x, y, s, bites, T) {
  const c = g.ctx;
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  // wicker tray
  c.fillStyle = '#c4944f'; c.strokeStyle = '#6a4318'; c.lineWidth = 6;
  c.beginPath(); c.ellipse(0, 24, 330, 235, 0, 0, TAU); c.fill(); c.stroke();
  c.strokeStyle = 'rgba(100,64,22,0.5)'; c.lineWidth = 3;
  for (let i = 1; i < 6; i++) { c.beginPath(); c.ellipse(0, 24, 330 - i * 40, 235 - i * 29, 0, 0, TAU); c.stroke(); }
  c.fillStyle = '#b98543'; c.beginPath(); c.ellipse(0, 24, 240, 170, 0, 0, TAU); c.fill();
  // leaf
  const gr = c.createLinearGradient(-200, -180, 200, 180);
  gr.addColorStop(0, '#79b34a'); gr.addColorStop(1, '#3f8a34');
  c.save();
  leafPath(c); c.fillStyle = gr; c.fill(); c.strokeStyle = '#2a5f28'; c.lineWidth = 4; c.stroke();
  c.clip();
  c.strokeStyle = 'rgba(210,240,160,0.7)'; c.lineWidth = 4; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, 170); c.quadraticCurveTo(10, 0, 8, -190); c.stroke();
  c.lineWidth = 2.6;
  for (let i = 0; i < 6; i++) {
    const yy = 120 - i * 52;
    c.beginPath(); c.moveTo(4, yy); c.quadraticCurveTo(-60, yy - 22, -150 + i * 18, yy - 52); c.moveTo(6, yy); c.quadraticCurveTo(70, yy - 22, 160 - i * 16, yy - 52); c.stroke();
  }
  // bites: tray-coloured discs
  c.fillStyle = '#b98543';
  for (let i = 0; i < Math.min(bites, BITES.length); i++) { const [bx, by, br] = BITES[i]; c.beginPath(); c.arc(bx, by, br, 0, TAU); c.fill(); }
  c.restore();
  void T;
  c.restore();
}

function silkworm(g, x, y, len, T, o = {}) {
  const { alpha = 1, curl = 0, dir = 1, crawl = 1 } = o;
  if (alpha <= 0) return;
  const c = g.ctx;
  c.save();
  c.globalAlpha *= alpha;
  c.translate(x, y);
  c.scale(dir, 1);
  const n = 9, step = len / n;
  const pts = [];
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    const ang = curl * u * 4.2;
    pts.push([-len / 2 + i * step * (1 - curl * 0.5) + Math.cos(ang) * curl * 18, Math.sin(T * 5 - i * 0.9) * 3.4 * crawl + Math.sin(ang) * curl * 28]);
  }
  for (let i = 0; i < n; i++) {
    const rad = (17 - (i === n - 1 ? 3 : 0) - Math.abs(i - 4) * 0.5) * (len / 190);
    c.fillStyle = i % 2 ? '#efe9d6' : '#f7f2e2'; c.strokeStyle = 'rgba(110,100,70,0.7)'; c.lineWidth = 2.4;
    c.beginPath(); c.ellipse(pts[i][0], pts[i][1], rad * 0.95, rad, 0, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = 'rgba(70,60,40,0.65)'; c.beginPath(); c.arc(pts[i][0], pts[i][1] + rad * 0.45, 2.3, 0, TAU); c.fill();
  }
  const [hx, hy] = pts[n - 1];
  const kk = len / 190;
  c.fillStyle = '#c9b88a'; c.beginPath(); c.arc(hx + 9 * kk, hy - 2 * kk, 12 * kk, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = '#2a2018'; c.beginPath(); c.arc(hx + 13 * kk, hy - 5 * kk, 2.6 * kk, 0, TAU); c.fill();
  c.restore();
}

function cocoon(g, x, y, k, T) {
  if (k <= 0) return;
  const c = g.ctx;
  c.save();
  c.translate(x, y);
  c.rotate(-0.25);
  const rx = 30 * k + 6, ry = 42 * k + 9;
  g.fx.glow(0, 0, 120 * k, '#fff6d8', 0.4);
  c.fillStyle = '#fffaf0'; c.strokeStyle = 'rgba(160,140,100,0.8)'; c.lineWidth = 2.5;
  c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, TAU); c.fill(); c.stroke();
  c.strokeStyle = 'rgba(190,170,130,0.7)'; c.lineWidth = 1.6;
  for (let i = 0; i < 8; i++) { c.beginPath(); c.ellipse(0, 0, rx * (0.4 + i * 0.07), ry, i * 0.4 + T * 0.1, 0.4, 3.3); c.stroke(); }
  c.restore();
}

function loom(g, x, y, rows, shuttleP, T) {
  const c = g.ctx;
  c.save();
  c.translate(x, y);
  c.lineCap = 'round';
  c.fillStyle = '#6a4220'; c.strokeStyle = '#2e1a0a'; c.lineWidth = 3;
  c.fillRect(-300, -250, 26, 440); c.strokeRect(-300, -250, 26, 440);
  c.fillRect(274, -250, 26, 440); c.strokeRect(274, -250, 26, 440);
  c.fillRect(-310, -270, 620, 30); c.strokeRect(-310, -270, 620, 30);
  c.fillRect(-310, 140, 620, 34); c.strokeRect(-310, 140, 620, 34);
  // warp threads
  c.strokeStyle = 'rgba(255,245,220,0.8)'; c.lineWidth = 2.2;
  const ys = 140 - rows * 6;
  for (let i = 0; i < 26; i++) { const xx = -262 + i * 21; c.beginPath(); c.moveTo(xx, -240); c.lineTo(xx, ys); c.stroke(); }
  // cloth
  if (rows > 0) {
    const gr = c.createLinearGradient(-262, 0, 262, 0);
    gr.addColorStop(0, '#c2395c'); gr.addColorStop(0.3, '#ffcfdc'); gr.addColorStop(0.55, '#e4527a'); gr.addColorStop(0.8, '#ffc0d0'); gr.addColorStop(1, '#b02e50');
    c.fillStyle = gr; c.fillRect(-262, ys, 535, 140 - ys);
    c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 1.6;
    for (let k = 0; k < rows; k++) { c.beginPath(); c.moveTo(-262, 140 - k * 6); c.lineTo(273, 140 - k * 6); c.stroke(); }
  }
  // shuttle
  const sx = L.W * 0 + (-250 + 520 * shuttleP), sy = ys - 6;
  c.fillStyle = '#d9a64a'; c.strokeStyle = '#4a2c0c'; c.lineWidth = 2.5;
  c.beginPath(); c.moveTo(sx - 34, sy); c.quadraticCurveTo(sx, sy - 16, sx + 34, sy); c.quadraticCurveTo(sx, sy + 16, sx - 34, sy); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = 'rgba(255,240,200,0.9)'; c.lineWidth = 3; c.beginPath(); c.moveTo(-262, sy); c.lineTo(sx - 30, sy); c.stroke();
  void T;
  c.restore();
}

function silkRoll(g, x, y, len, rot, a) {
  if (a <= 0) return;
  const c = g.ctx;
  c.save(); c.translate(x, y); c.rotate(rot); c.globalAlpha *= a;
  const gr = c.createLinearGradient(0, -22, 0, 22);
  gr.addColorStop(0, '#ffd4e0'); gr.addColorStop(0.5, '#e4527a'); gr.addColorStop(1, '#9e2a4a');
  c.fillStyle = gr; c.strokeStyle = 'rgba(50,10,24,0.8)'; c.lineWidth = 3;
  c.beginPath(); c.roundRect(-len / 2, -22, len, 44, 14); c.fill(); c.stroke();
  c.fillStyle = '#f7a9bf'; c.beginPath(); c.ellipse(len / 2 - 4, 0, 10, 22, 0, 0, TAU); c.fill(); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-len / 2 + 14, -10); c.lineTo(len / 2 - 16, -10); c.stroke();
  c.restore();
}

function goodsRun(g, name, x, y, s, T, a, bounce = false) {
  const by = bounce ? -Math.abs(Math.sin(T * 3 + x * 0.01)) * 14 : Math.sin(T * 2 + x * 0.02) * 4;
  L.icon(g, name, x, y + by, s, { alpha: a, glow: '#ffe0a0' });
}

// ---------------------------------------------------------------------------------------
// scene
// ---------------------------------------------------------------------------------------
export default {
  id: 'c10s01',
  images: { camel: 'c10/bactrian_camel', silkworm: 'c10/silkworm', polo: 'c10/marco_polo', atlas: 'c10/catalan_atlas' },
  ambient: { name: 'wind', vol: 0.25 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: 21, hint: 'Xem con đường nối các thành phố', hotspot: { x: 900, y: 330 },
      sfx: [{ at: 5.2, name: 'whoosh', opts: { vol: 0.4 } }, { at: 7.2, name: 'whoosh', opts: { vol: 0.3, pitch: 1.2 } }, { at: 11.9, name: 'chime', opts: { vol: 0.35 } }, { at: 17.0, name: 'sparkle', opts: { vol: 0.3 } }] },
    { id: 'b2', duration: 19, hint: 'Xem đoàn lạc đà qua sa mạc', hotspot: { x: 560, y: 780 },
      sfx: [1.0, 2.2, 3.4, 4.6, 5.8].map((at) => ({ at, name: 'chime', opts: { vol: 0.22, pitch: 1.7 } }))
        .concat([0.6, 1.4, 2.2, 3.0, 3.8, 4.6, 5.4, 6.2, 7.0, 7.8, 8.6, 9.4].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.18 } })))
        .concat([{ at: 11.8, name: 'chime', opts: { vol: 0.3 } }, { at: 13.2, name: 'pop', opts: { vol: 0.5 } }]) },
    { id: 'b3', duration: 22, hint: 'Xem tằm nhả tơ thành lụa', hotspot: { x: 1650, y: 250 },
      sfx: [{ at: 2.0, name: 'pop', opts: { vol: 0.4 } }, { at: 3.5, name: 'pop', opts: { vol: 0.25 } }, { at: 4.4, name: 'pop', opts: { vol: 0.25 } }, { at: 5.2, name: 'pop', opts: { vol: 0.25 } },
        { at: 6.0, name: 'pop', opts: { vol: 0.35 } }, { at: 8.1, name: 'sparkle', opts: { vol: 0.35 } }, { at: 9.9, name: 'whoosh', opts: { vol: 0.3 } }, { at: 12.4, name: 'pop', opts: { vol: 0.35 } },
        { at: 16.2, name: 'whoosh', opts: { vol: 0.35 } }, { at: 20.0, name: 'chime', opts: { vol: 0.3 } }] },
    { id: 'b4', duration: 18.5, hint: 'Xem Marco Polo đi về phía đông', hotspot: { x: 960, y: 130 },
      sfx: [{ at: 1.0, name: 'sparkle', opts: { vol: 0.3 } }, { at: 3.5, name: 'pop', opts: { vol: 0.3 } }, { at: 4.8, name: 'pop', opts: { vol: 0.3 } }, { at: 6.1, name: 'pop', opts: { vol: 0.3 } },
        { at: 13.1, name: 'chime', opts: { vol: 0.35 } }] },
    { id: 'b5', duration: 22, hint: 'Xem lại cả chương nhỏ', hotspot: { x: 240, y: 520 }, recap: { title: 'Tóm tắt' }, sfx: L.recapSfx(4, 22) },
  ],

  render(g, b, t) {
    const ctx = g.ctx;
    const T = g.time;

    // ---------------- intro: golden dusk, a far caravan ----------------
    if (b < 0) {
      duskBg(g, T);
      for (let i = 0; i < 4; i++) {
        const x = ((T * 22 + i * 120) % 1000) + 700;
        g.creature('camel', { x, y: 744, length: 150, facing: 'right', t: T * 0.7 + i * 0.3, silhouette: 0.85, silhouetteColor: '#5a2c44', walk: { hz: 0.9, amp: 3 }, alpha: 0.9 });
      }
      duskFront(g, T);
      g.text.era('Con đường tơ lụa', g.p(t, 0.3, 1.5), { sub: 'khoảng 2.000 năm trước' });
      return;
    }

    // ---------------- b1: parchment map ----------------
    if (b === 0) {
      const dz = 1 + 0.035 * g.p(t, 0, DUR[0], 'linear');
      mapView(g, t, {
        zoom: dz,
        draw: () => {
          // city icons pop
          for (const c of CITY) cityIcon(g, ...mp(c.lon, c.lat).map((v, i) => v + (i ? -8 : 0)), 1, c.kind, L.pop(g, t, c.at, 0.5));
          // routes
          const r = [['north', 5.0, 8.8], ['south', 6.4, 10.4], ['steppe', 7.6, 11.4], ['sea', 9.0, 13.2]];
          for (const [k, t0, t1] of r) {
            const sea = k === 'sea';
            const p = g.p(t, t0, t1, 'inOutSine');
            const head = L.strokeRoute(g, routes[k], p, { color: sea ? '#1b4f7a' : '#8a1f12', width: 5.5, glow: sea ? '#6fd0ff' : '#ff9a4a', flow: 18, t: T, dash: [2, 12], glowWidth: 18 });
            if (p > 0 && p < 1) g.fx.glow(head.x, head.y, 38, sea ? '#8fe0ff' : '#ffc27a', 0.8);
          }
          // glowing end dots
          const pulse = 0.7 + 0.3 * Math.sin(T * 3);
          const pe = g.p(t, 4.6, 5.6), pw = g.p(t, 4.8, 5.8);
          const [ex, ey] = mp(108, 34), [wx, wy] = mp(36, 35);
          g.fx.glow(ex, ey, 70 * pulse, '#ffcf6a', 0.8 * pe);
          g.fx.glow(wx, wy, 70 * pulse, '#8fd8ff', 0.8 * pw);
        },
      });
      // labels
      g.text.label('Trung Quốc', 1560, 320, { size: 46, color: '#7a1f10', alpha: g.p(t, 4.9, 5.9), box: false, shadow: false });
      g.text.label('biển Địa Trung Hải', 470, 395, { size: 40, color: '#1d4a6a', alpha: g.p(t, 5.2, 6.2), shadow: false });
      L.chip(g, 'hơn 6.000 km', 1000, 720, { size: 40, icon: '↔', alpha: g.p(t, CUE1[2], CUE1[2] + 0.9), border: '#ffb347' });
      const nm = g.p(t, CUE1[3], CUE1[3] + 1.4);
      if (nm > 0) {
        g.fx.glow(960, 200, 420, '#ffcf8a', 0.3 * nm);
        g.text.label('Con đường tơ lụa', 960, 210 - 12 * (1 - nm), { size: 88, color: '#fff0c6', alpha: nm });
        g.text.label('tên gọi mới có khoảng 150 năm nay', 960, 284, { size: 32, color: '#ffe0a8', alpha: g.p(t, CUE1[3] + 1.2, CUE1[3] + 2.2) });
      }
      g.text.era('Khoảng 2.000 năm trước', g.p(t, 0.2, 1) * (1 - g.p(t, 4.2, 5)), { sub: 'những thành phố đã mọc lên' });
      return;
    }

    // ---------------- b2: the caravan ----------------
    if (b === 1) {
      const zoom = g.p(t, CUE2[3], CUE2[3] + 1.8, 'inOutCubic');
      const cx = L.W / 2 + (1500 - L.W / 2) * zoom, cy = L.H / 2 + (640 - L.H / 2) * zoom;
      g.camera({ x: cx, y: cy, zoom: 1 + 0.85 * zoom }, () => {
        duskBg(g, T);
        for (let i = CAMELS.length - 1; i >= 0; i--) camelAt(g, i, t, T);
        caravanTraders(g, t, T);
        duskFront(g, T);
        // hump close-up: the "?" flips into a fat drop
        const lead = L.runPath(g, 11, { x0: CAMELS[0].xEnd - 700, x1: CAMELS[0].xEnd, t0: 0.2, t1: 11.0, ease: 'outQuad', stride: 198, fps: 10 });
        const hx = lead.x + 34, hy = CAMELS[0].y - CAMEL_LEN * 0.8;
        const q = g.p(t, CUE2[3] + 0.4, CUE2[3] + 1.2, 'outBack');
        const flip = g.p(t, CUE2[4], CUE2[4] + 0.6);
        if (q > 0) {
          const sx = Math.abs(Math.cos(flip * Math.PI));
          ctx.save();
          ctx.translate(hx, hy - 62 - 6 * Math.sin(T * 3));
          ctx.scale(Math.max(0.05, sx) * q, q);
          if (flip < 0.5) {
            ctx.fillStyle = '#fff3d0'; ctx.strokeStyle = '#8a4a10'; ctx.lineWidth = 4;
            ctx.beginPath(); ctx.arc(0, 0, 34, 0, TAU); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#8a4a10'; ctx.font = `800 52px ${L.FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', 0, 3);
          } else {
            ctx.fillStyle = '#ffe9a0'; ctx.strokeStyle = '#b7861c'; ctx.lineWidth = 4;
            ctx.beginPath(); ctx.moveTo(0, -42); ctx.bezierCurveTo(30, -6, 34, 6, 28, 18); ctx.bezierCurveTo(20, 40, -20, 40, -28, 18); ctx.bezierCurveTo(-34, 6, -30, -6, 0, -42); ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.ellipse(-10, 10, 5, 10, 0.4, 0, TAU); ctx.fill();
          }
          ctx.restore();
          if (flip > 0.5) g.fx.glow(hx, hy - 62, 120, '#ffe08a', 0.45 * g.p(t, CUE2[4] + 0.3, CUE2[4] + 1));
        }
      });
      L.chip(g, 'đi nhiều ngày, uống rất ít nước', 640, 250, { size: 36, icon: '💧', alpha: g.p(t, CUE2[2], CUE2[2] + 0.8) * (1 - zoom), border: '#8fd8ff' });
      g.text.label('bướu chứa mỡ để dành làm năng lượng', 960, 120, { size: 42, color: '#fff0c6', alpha: g.p(t, CUE2[4] + 1.2, CUE2[4] + 2.2), box: true });
      g.text.era('Hoàng hôn trên sa mạc', g.p(t, 0.3, 1.3) * (1 - g.p(t, 5, 6)), { sub: 'lạc đà hai bướu chở hàng đi xa' });
      return;
    }

    // ---------------- b3: silk ----------------
    if (b === 2) {
      const T3 = g.stepped(t, 12);
      const scene1 = () => {
        // warm workshop backdrop
        const gr = ctx.createLinearGradient(0, 0, 0, 1080);
        gr.addColorStop(0, '#2b1c2e'); gr.addColorStop(0.6, '#4a2e22'); gr.addColorStop(1, '#2a180e');
        ctx.fillStyle = gr; ctx.fillRect(0, 0, 1920, 1080);
        g.fx.glow(900, 420, 760, '#ffb866', 0.3);
        L.motes(g, T, { count: 50, color: '#ffd9a0', alpha: 0.4, y0: 160, y1: 800, seed: 's1b3-motes' });
        // question + silk bolt
        const qa = g.p(t, 0.4, 1.2) * (1 - g.p(t, CUE3[1], CUE3[1] + 0.6));
        if (qa > 0) {
          silkRoll(g, 960, 520, 360, -0.1, qa);
          g.text.label('?', 960, 330 + Math.sin(T * 3) * 8, { size: 140, color: '#ffe9a8', alpha: qa });
        }
        const tp = L.pop(g, t, CUE3[1], 0.5);
        const bites = g.p(t, 3.2, 6.2, 'linear') * (BITES.length);
        if (tp > 0 && t < 8.4) {
          const fadeOut = 1 - g.p(t, 7.9, 8.4);
          ctx.save(); ctx.globalAlpha *= fadeOut;
          trayAndLeaf(g, 700, 540, 1.1 * tp, Math.floor(bites * 1.0), T);
          // the worm: crawls over the leaf (stepped), curls and disappears into the cocoon
          const stage = t < 5.6 ? 0 : t < 6.4 ? 1 : t < 7.0 ? 2 : 3;
          const wx = 640 + 40 * Math.sin(T3 * 0.9) + Math.min(1, bites / 10) * 90, wy = 540 + 20 * Math.sin(T3 * 1.7);
          if (t < 7.2) silkworm(g, wx, wy, 250, T3, { alpha: (1 - stage / 3) * tp, curl: stage * 0.28, crawl: t < 5.6 ? 1 : 0.3 });
          if (t > 5.6) cocoon(g, wx + 20, wy, [0.35, 0.6, 0.85, 1][stage] + 0.02 * Math.sin(T * 4), T);
          ctx.restore();
        }
        // the real silkworm photo
        L.frame(g, 'silkworm', 1500, 390, 460, g.p(t, CUE3[1] + 0.4, CUE3[1] + 1.2), { caption: 'con tằm thật ăn lá dâu', tilt: 0.03, maxH: 330 });
        L.chip(g, 'lá dâu', 450, 790, { size: 30, icon: '🍃', alpha: g.p(t, 3.2, 4), border: '#9fe08a' });
        // the thread
        const th = g.p(t, 8.0, 9.8, 'inOutSine');
        if (th > 0) {
          const rt = L.route('s1-thread', [[760, 520], [900, 420], [1050, 560], [1190, 430], [1330, 600], [1470, 470], [1640, 560]], 12);
          const head = L.strokeRoute(g, rt, th, { color: '#fff4d6', width: 4, dash: null, glow: '#ffe6a0', glowWidth: 14, t: T });
          g.fx.glow(head.x, head.y, 40, '#fff0c0', 0.8);
          g.text.label('một sợi tơ dài hàng trăm mét', 1200, 740, { size: 40, color: '#ffeab8', alpha: g.p(t, 8.6, 9.6), box: true });
        }
        if (t > 8.0) cocoon(g, 760, 520, 0.9 * (1 - 0.0), T);
      };
      const scene2 = () => {
        const gr = ctx.createLinearGradient(0, 0, 0, 1080);
        gr.addColorStop(0, '#1e1a2e'); gr.addColorStop(1, '#3a2418');
        ctx.fillStyle = gr; ctx.fillRect(0, 0, 1920, 1080);
        g.fx.glow(760, 420, 700, '#ffb866', 0.28);
        const tt = t - CUE3[3];
        const rows = Math.min(30, Math.floor(Math.max(0, tt - 0.5) * 6.5));
        const shuttleP = 0.5 + 0.5 * Math.sin(T3 * 3.4);
        loom(g, 760, 500, rows, shuttleP, T);
        L.person(g, 1180, 760, 300, { color: '#1c1218', pose: 'hold', hat: 'cap', robe: true, t: T, dir: -1, alpha: g.p(t, CUE3[3] + 0.4, CUE3[3] + 1.2) * (1 - g.p(t, CUE3[3] + 3.2, CUE3[3] + 4.0)) });
        g.text.label('khung dệt', 760, 215, { size: 32, color: '#ffe2a8', alpha: g.p(t, CUE3[3] + 0.3, CUE3[3] + 1.2), box: true });
        // silk onto a camel
        const cp = g.p(t, CUE3[3] + 3.2, CUE3[3] + 4.2);
        if (cp > 0) {
          const cx2 = 1500;
          L.shadow(g, cx2, 760, 420, 0.5 * cp);
          g.creature('camel', { x: cx2, y: 760, length: 380, facing: 'left', t: T * 0.35, alpha: cp, breathe: 0.012 });
          const drop = L.pop(g, t, CUE3[3] + 4.4, 0.6);
          silkRoll(g, cx2 - 10, 760 - 380 * 0.5 - (1 - drop) * 140, 150, 0.1, drop);
          silkRoll(g, cx2 + 20, 760 - 380 * 0.46 - (1 - drop) * 180, 130, -0.2, drop);
          g.text.label('lụa óng ánh lên đường', 1500, 270, { size: 36, color: '#ffe2a8', alpha: g.p(t, CUE3[3] + 4.6, CUE3[3] + 5.6), box: true });
        }
      };
      const scene3 = () => {
        ctx.save();
        ctx.fillStyle = '#17202b'; ctx.fillRect(0, 0, 1920, 1080);
        ctx.restore();
        ctx.drawImage(g.layer('s1-strip', 1920, 1080, (c) => L.parchment(c, 100, 200, 1720, 640, { seed: 's1-strip', base: '#efdcab', edge: '#b88a4a', stains: 10 })), 0, 0);
        const tt = t - CUE3[4];
        // west-bound lane (moves left), east-bound lane (moves right)
        L.chip(g, '← sang phía tây', 1500, 262, { size: 32, border: '#ff9a7a', alpha: g.p(tt, 0.3, 1.1) });
        L.chip(g, 'sang phía đông →', 420, 775, { size: 32, border: '#8fd8ff', alpha: g.p(tt, 0.3, 1.1) });
        ctx.save();
        ctx.strokeStyle = 'rgba(120,70,30,0.45)'; ctx.lineWidth = 8; ctx.setLineDash([2, 22]); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(180, 400); ctx.lineTo(1740, 400); ctx.moveTo(180, 600); ctx.lineTo(1740, 600); ctx.stroke(); ctx.restore();
        const west = [['silk', 'lụa'], ['paper', 'giấy'], ['porcelain', 'đồ sứ']];
        const east = [['glass', 'thủy tinh'], ['horse', 'ngựa'], ['wool', 'len']];
        west.forEach(([n, lab], i) => {
          const x = 1700 - ((tt * 120 + i * 480) % 1560);
          const a = g.p(tt, 0.6 + i * 0.5, 1.4 + i * 0.5);
          goodsRun(g, n, x, 400, 100, T, a);
          g.text.label(lab, x, 475, { size: 34, color: '#4a2a10', alpha: a, shadow: false });
        });
        east.forEach(([n, lab], i) => {
          const x = 220 + ((tt * 120 + i * 480) % 1560);
          const a = g.p(tt, 1.2 + i * 0.5, 2.0 + i * 0.5);
          goodsRun(g, n, x, 600, 100, T, a);
          g.text.label(lab, x, 675, { size: 34, color: '#4a2a10', alpha: a, shadow: false });
        });
        const sp = g.p(tt, 3.6, 4.4);
        if (sp > 0) {
          for (let i = 0; i < 3; i++) goodsRun(g, i === 1 ? 'cinnamon' : 'pepper', 700 + i * 260, 745, 78, T + i, sp, true);
          g.text.label('hồ tiêu, quế…', 960, 815, { size: 34, color: '#7a1f10', alpha: sp, shadow: false });
        }
      };
      // backdrop switching with wipes
      scene1();
      L.wipe(g, g.p(t, CUE3[3] - 0.5, CUE3[3] + 0.3, 'linear'), scene2, { rim: '#ffd9a0' });
      L.wipe(g, g.p(t, CUE3[4] - 0.4, CUE3[4] + 0.5, 'linear'), scene3, { rim: '#ffd9a0' });
      g.fx.vignette(0.2);
      return;
    }

    // ---------------- b4: ideas travel, Marco Polo ----------------
    mapView(g, t, {
      zoom: 1.0,
      draw: () => {
        for (const c of CITY) cityIcon(g, ...mp(c.lon, c.lat).map((v, i) => v + (i ? -8 : 0)), 1, c.kind, 1);
        for (const k of ['north', 'south', 'steppe', 'sea']) L.strokeRoute(g, routes[k], 1, { color: k === 'sea' ? '#1b4f7a' : '#8a1f12', width: 4.5, glow: k === 'sea' ? '#6fd0ff' : '#ff9a4a', flow: 14, t: T, dash: [2, 12], alpha: 0.7 });
        // fireflies: ideas drifting along the routes both ways
        const names = ['paper', 'compass', 'book', 'notes', 'lantern', 'paper', 'compass', 'book'];
        const ia = g.p(t, 0.3, 1.5);
        names.forEach((nm, i) => {
          const rt = routes[['north', 'south', 'steppe', 'north', 'south', 'steppe', 'north', 'south'][i]];
          const dir = i % 2 ? 1 : -1;
          const u = (((T * 0.035 * dir + i * 0.13) % 1) + 1) % 1;
          const pt = L.routeAt(rt, u);
          L.icon(g, nm, pt.x, pt.y - 26 + Math.sin(T * 2 + i) * 6, 52, { alpha: ia * 0.95, glow: '#ffe6a0', t: T });
        });
        // relay: a bundle handed from trader to trader
        const rl = g.p(t, 1.0, 7.0, 'linear');
        const stops = [0.06, 0.33, 0.6, 0.88].map((u) => L.routeAt(routes.north, u));
        stops.forEach((s, i) => {
          const a = L.pop(g, t, 1.0 + i * 0.4, 0.5);
          L.person(g, s.x, s.y + 4, 74 * a, { color: '#2a1620', hat: 'wrap', robe: true, pose: 'hold', dir: i % 2 ? -1 : 1, t: T + i, rim: 'rgba(255,200,130,0.9)' });
        });
        const segN = Math.min(2.999, rl * 3);
        const si = Math.floor(segN), su = segN - si;
        const A = stops[si], B = stops[si + 1];
        if (rl > 0 && rl < 1) {
          const bx = g.lerp(A.x, B.x, su), by = g.lerp(A.y, B.y, su) - 40 - 40 * Math.sin(su * Math.PI);
          ctx.save(); ctx.fillStyle = '#d9a64a'; ctx.strokeStyle = '#4a2c0c'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.roundRect(bx - 12, by - 10, 24, 20, 4); ctx.fill(); ctx.stroke(); ctx.restore();
          g.fx.glow(bx, by, 40, '#ffe6a0', 0.6);
        }
        // Marco Polo: from Italy east along the southern road
        const mpP = g.p(t, CUE4[1] + 0.2, CUE4[2] + 3.5, 'inOutSine');
        if (t > CUE4[1] - 0.3) {
          const rt = routes.south;
          const pt = L.routeAt(rt, 1 - mpP);
          const a = g.p(t, CUE4[1] - 0.3, CUE4[1] + 0.4);
          const walk = mpP > 0 && mpP < 1 ? (T * 1.1) : undefined;
          g.fx.glow(pt.x, pt.y - 30, 70, '#fff0c0', 0.5 * a);
          L.person(g, pt.x, pt.y + 6, 92 * a, { color: '#2a1414', hat: 'cap', robe: false, walk, pose: 'hold', carry: 'bundle', dir: -1, tunic: '#8a2a2a', rim: 'rgba(255,220,150,0.95)', t: T });
        }
      },
    });
    // year counter, portrait, atlas (no teaser: b5 "Tóm tắt" ends with the engine's "Tiếp theo" plate)
    const yr = Math.round(g.lerp(1271, 1295, g.p(t, CUE4[1] + 0.4, CUE4[1] + 5.2, 'inOutSine')));
    const ya = g.p(t, CUE4[1], CUE4[1] + 0.8);
    L.chip(g, `${yr}`, 1560, 235, { size: 46, icon: '📅', alpha: ya, border: '#ffb347' });
    L.chip(g, 'gần 24 năm trên đường', 1560, 300, { size: 30, alpha: g.p(t, CUE4[1] + 5, CUE4[1] + 6), border: '#ffe2a8', color: '#ffe2a8' });
    L.frame(g, 'polo', 1640, 540, 200, g.p(t, CUE4[1] + 0.5, CUE4[1] + 1.4), { caption: 'Marco Polo', tilt: -0.05, maxH: 260 });
    L.frame(g, 'atlas', 800, 625, 600, g.p(t, CUE4[2], CUE4[2] + 1.0), { caption: 'Bản đồ vẽ tay khoảng 650 năm trước', tilt: 0.025, maxH: 300 });
    g.text.era('Ý tưởng cũng lên đường', g.p(t, 0.3, 1.2) * (1 - g.p(t, 6.5, 7.5)), { sub: 'giấy · la bàn · sách · chuyện kể' });
  },
};
