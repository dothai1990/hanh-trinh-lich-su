/**
 * scenes/c05/s06x1.js — c05s06x1 "Thám tử tìm hố thiên thạch" (explore of c05s06, iteration 3).
 *
 * Role:      b1 (reveal 'ash') a road-cut cliff in Gubbio (Italy) with pale rock layers and one thin dark clay line, a
 *               photo of the boundary layer, a father and son with a magnifier (1980), iridium: rare on Earth, plenty in asteroids;
 *            b2 a spinning globe with a glowing dot for every place the same thin layer was found (all continents),
 *               a zoom into the clay: tiny glass beads and cracked "shocked" crystals;
 *            b3 a map of Mexico: the Yucatán peninsula, a gravity-map ring about 180 km wide (half land, half sea, buried),
 *               a drilling platform and a long rock core (2016).
 * Inputs:    scene contract (spec §3.1); image kpg (c05/kpg_boundary photo); narration content/explore/c05.json
 *            (c05s06x1-b1..b3; mp3 21.2 / 20.1 / 21.4 s).
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic; frame at t = 0 of b1 already shows the cliff and the dark line (the ash cover hides them);
 *            continents / Mexico are rough stylised outlines (not survey data); child-safe.
 * Failure:   missing image -> engine placeholder.
 */
import * as L from './_lib.js';
import * as X from './_explore_wp4.js';

const DUR = [11, 11, 11];
const D2R = Math.PI / 180;
const ITALY = { top: '#4a7ab0', mid: '#f4c890', low: '#fde8c0', haze: '#f2d4a8', sun: '#fff3d0', far: '#a8a28a' };

// ------------------------------------------------------------------ b1: the cliff
const LINE_Y = 560;
function cliff(g, T) {
  const ctx = g.ctx;
  L.drawSky(g, ITALY, { horizon: 300 });
  L.sun(g, 1560, 150, 46, ITALY, 0.9);
  const hills = L.bake(g, 'x6-hills', 120, 260, (c) => {
    L.ridge(c, 'x6-h1', { base: 330, amp: 80, color: '#9aa88a', fade: '#c8c29a', freq: 0.6, bottom: 400 });
    const r = g.rng('x6-cyp');
    for (let i = 0; i < 12; i++) {                                         // cypress trees
      const x = 80 + i * 160 + r() * 80, h = 70 + r() * 40, y = 300 + r() * 10;
      c.fillStyle = '#3f5a38'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - h * 0.16, y - h * 0.5, x, y - h); c.quadraticCurveTo(x + h * 0.16, y - h * 0.5, x, y); c.fill();
    }
  });
  L.put(g, hills, null, 0);
  const face = g.layer('x6-face', 1920, 700, (c) => {
    const r = g.rng('x6-strata');
    c.fillStyle = '#e4d2b4'; c.fillRect(0, 0, 1920, 700);
    let y = 0, i = 0;
    const cols = ['#e8d8c0', '#dcc4a8', '#c9aa90', '#f0e4d0', '#d6bd9e'];
    while (y < 700) {
      const th = 26 + r() * 54;
      c.fillStyle = cols[i % cols.length];
      c.beginPath(); c.moveTo(0, y);
      for (let x = 0; x <= 1920; x += 60) c.lineTo(x, y + 5 * Math.sin(x * 0.006 + i) + (r() - 0.5) * 3);
      c.lineTo(1920, y + th + 6); c.lineTo(0, y + th + 6); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(110,84,60,0.28)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(0, y); for (let x = 0; x <= 1920; x += 60) c.lineTo(x, y + 5 * Math.sin(x * 0.006 + i) + (r() - 0.5) * 3); c.stroke();
      y += th; i++;
    }
    for (let k = 0; k < 900; k++) { c.fillStyle = r() < 0.5 ? 'rgba(90,64,44,0.18)' : 'rgba(255,248,230,0.2)'; c.fillRect(r() * 1920, r() * 700, 1 + r() * 4, 1 + r() * 2); }
    for (let k = 0; k < 14; k++) {                                         // vertical cracks
      const x = r() * 1920, y0 = r() * 600; c.strokeStyle = 'rgba(70,50,36,0.35)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(x, y0); c.lineTo(x + (r() - 0.5) * 30, y0 + 60 + r() * 80); c.lineTo(x + (r() - 0.5) * 40, y0 + 140 + r() * 80); c.stroke();
    }
    // the thin dark clay line
    c.strokeStyle = '#2a211c'; c.lineWidth = 15; c.lineCap = 'round';
    c.beginPath(); for (let x = -20; x <= 1940; x += 40) { const yy = LINE_Y - 230 + 6 * Math.sin(x * 0.007) + 3 * Math.sin(x * 0.021); x === -20 ? c.moveTo(x, yy) : c.lineTo(x, yy); } c.stroke();
    c.strokeStyle = 'rgba(70,56,48,0.6)'; c.lineWidth = 30;
    c.beginPath(); for (let x = -20; x <= 1940; x += 40) { const yy = LINE_Y - 230 + 6 * Math.sin(x * 0.007) + 3 * Math.sin(x * 0.021); x === -20 ? c.moveTo(x, yy) : c.lineTo(x, yy); } c.stroke();
  });
  ctx.drawImage(face, 0, 230);
  const sh = ctx.createLinearGradient(0, 230, 1920, 880);                                  // light from the upper right
  sh.addColorStop(0, 'rgba(60,40,30,0.28)'); sh.addColorStop(0.5, 'rgba(60,40,30,0)'); sh.addColorStop(1, 'rgba(255,240,210,0.14)');
  ctx.fillStyle = sh; ctx.fillRect(0, 230, 1920, 650);
  const og = ctx.createLinearGradient(0, 780, 0, 880); og.addColorStop(0, 'rgba(30,20,14,0)'); og.addColorStop(1, 'rgba(30,20,14,0.35)');
  ctx.fillStyle = og; ctx.fillRect(0, 780, 1920, 100);
  // grass on top of the cliff, road at the bottom
  const rsb = g.rng('x6-shrub');
  for (let i = 0; i < 40; i++) { const sx = rsb() * 1920, sr = 18 + rsb() * 30; ctx.fillStyle = i % 2 ? '#4f6f36' : '#5f8040'; ctx.beginPath(); ctx.ellipse(sx, 232, sr * 1.3, sr, 0, Math.PI, 0); ctx.fill(); }
  ctx.fillStyle = '#6f8f46'; ctx.beginPath(); ctx.moveTo(0, 236); for (let x = 0; x <= 1920; x += 40) ctx.lineTo(x, 226 + 8 * Math.sin(x * 0.02)); ctx.lineTo(1920, 250); ctx.lineTo(0, 250); ctx.closePath(); ctx.fill();
  const rg = ctx.createLinearGradient(0, 880, 0, 1080);
  rg.addColorStop(0, '#6a6460'); rg.addColorStop(1, '#3e3a38');
  ctx.fillStyle = rg; ctx.fillRect(0, 880, 1920, 200);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(0, 880, 1920, 14);
  ctx.fillStyle = '#e8dcc0'; for (let x = 40; x < 1920; x += 220) ctx.fillRect(x, 990, 120, 10);
  void T;
}

// ------------------------------------------------------------------ b2: the globe
const LAND = {
  na: [[-168, 66], [-140, 70], [-100, 72], [-80, 68], [-62, 60], [-55, 50], [-70, 43], [-76, 35], [-81, 25], [-97, 26], [-97, 18], [-88, 14], [-80, 8], [-92, 16], [-105, 22], [-115, 30], [-124, 40], [-125, 49], [-140, 60]],
  gl: [[-55, 60], [-40, 65], [-22, 70], [-20, 82], [-60, 82], [-72, 76]],
  sa: [[-80, 10], [-62, 11], [-50, 0], [-35, -6], [-40, -22], [-48, -27], [-58, -38], [-66, -46], [-70, -55], [-74, -45], [-71, -30], [-70, -18], [-81, -6]],
  eu: [[-10, 36], [-9, 44], [-2, 48], [5, 52], [10, 56], [20, 60], [30, 70], [40, 66], [40, 50], [28, 42], [20, 38], [12, 38], [3, 40]],
  af: [[-17, 21], [-10, 35], [10, 37], [32, 31], [43, 12], [51, 12], [40, -5], [40, -16], [33, -27], [20, -35], [14, -22], [9, -1], [8, 4], [-8, 5], [-17, 14]],
  as: [[40, 66], [60, 72], [100, 78], [140, 72], [170, 66], [160, 52], [142, 45], [130, 35], [122, 30], [120, 22], [108, 10], [100, 2], [98, 12], [90, 22], [80, 10], [73, 20], [60, 25], [48, 28], [36, 35], [28, 42], [40, 50]],
  au: [[114, -22], [124, -14], [136, -12], [146, -18], [153, -28], [146, -39], [135, -35], [115, -34]],
  an: Array.from({ length: 19 }, (_, i) => [-180 + i * 20, -72]).concat([[180, -90], [-180, -90]]),
};
const SPOTS = [[12.6, 43.4], [12.4, 55.3], [-2.3, 43.3], [8.7, 36.2], [-104.4, 37], [-96.4, 30.6], [-67, -40], [172.8, -42.6], [143, 43], [74, 19], [-56.6, -64.3], [-9.6, 30]];

function project(lon, lat, lon0, tilt, R) {
  const la = lat * D2R, lo = (lon - lon0) * D2R;
  const x = R * Math.cos(la) * Math.sin(lo);
  const y = -R * (Math.cos(tilt) * Math.sin(la) - Math.sin(tilt) * Math.cos(la) * Math.cos(lo));
  const cosc = Math.sin(tilt) * Math.sin(la) + Math.cos(tilt) * Math.cos(la) * Math.cos(lo);
  return { x, y, vis: cosc > 0 };
}
function globe(g, cx, cy, R, lon0, T, tt) {
  const c = g.ctx, tilt = 20 * D2R;
  g.fx.glow(cx, cy, R * 1.5, '#4aa0ff', 0.28);
  c.save(); c.translate(cx, cy);
  c.beginPath(); c.arc(0, 0, R, 0, Math.PI * 2); c.clip();
  const og = c.createRadialGradient(-R * 0.3, -R * 0.3, R * 0.1, 0, 0, R);
  og.addColorStop(0, '#2f8fd0'); og.addColorStop(1, '#0c3a6a');
  c.fillStyle = og; c.fillRect(-R, -R, R * 2, R * 2);
  Object.values(LAND).forEach((poly, k) => {
    c.beginPath();
    poly.forEach(([lo, la], i) => {
      let p = project(lo, la, lon0, tilt, R);
      if (!p.vis) { const m = Math.hypot(p.x, p.y) || 1; p = { x: (p.x / m) * R * 1.05, y: (p.y / m) * R * 1.05 }; }
      i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y);
    });
    c.closePath();
    c.fillStyle = k === 7 ? '#eaf4ff' : '#5f9a4e'; c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = 3; c.stroke();
  });
  c.strokeStyle = 'rgba(255,255,255,0.1)'; c.lineWidth = 1.5;                       // graticule
  for (let lo = -180; lo < 180; lo += 30) { c.beginPath(); let first = true; for (let la = -80; la <= 80; la += 5) { const p = project(lo, la, lon0, tilt, R); if (!p.vis) { first = true; continue; } first ? c.moveTo(p.x, p.y) : c.lineTo(p.x, p.y); first = false; } c.stroke(); }
  const sh = c.createRadialGradient(-R * 0.4, -R * 0.4, R * 0.3, 0, 0, R * 1.05);     // night side shading
  sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(0.7, 'rgba(0,10,30,0.15)'); sh.addColorStop(1, 'rgba(0,10,30,0.7)');
  c.fillStyle = sh; c.fillRect(-R, -R, R * 2, R * 2);
  // glowing dots
  SPOTS.forEach(([lo, la], i) => {
    const k = g.p(tt, 2.0 + i * 0.55, 2.5 + i * 0.55, 'outBack');
    if (k <= 0) return;
    const p = project(lo, la, lon0, tilt, R);
    if (!p.vis) return;
    const pulse = 1 + 0.25 * Math.sin(T * 4 + i);
    g.fx.glow(p.x, p.y, 48 * k * pulse, '#ffd27a', 0.95);
    c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(p.x, p.y, 10 * k, 0, Math.PI * 2); c.fill();
  });
  c.restore();
  c.strokeStyle = 'rgba(160,210,255,0.55)'; c.lineWidth = 5; c.beginPath(); c.arc(cx, cy, R + 2, 0, Math.PI * 2); c.stroke();
}

function clayLens(g, cx, cy, R, a, T) {
  if (a <= 0) return;
  const c = g.ctx;
  c.save(); c.globalAlpha *= a;
  c.save(); c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.clip();
  const gr = c.createRadialGradient(cx - 40, cy - 60, 20, cx, cy, R);
  gr.addColorStop(0, '#b89a78'); gr.addColorStop(1, '#6a523c');
  c.fillStyle = gr; c.fillRect(cx - R, cy - R, R * 2, R * 2);
  const r = g.rng('x6-clay');
  for (let i = 0; i < 160; i++) { c.fillStyle = r() < 0.5 ? 'rgba(60,40,26,0.3)' : 'rgba(230,205,170,0.3)'; c.beginPath(); c.arc(cx + (r() - 0.5) * R * 2, cy + (r() - 0.5) * R * 2, 2 + r() * 5, 0, Math.PI * 2); c.fill(); }
  // glass beads (spherules)
  for (let i = 0; i < 16; i++) {
    const bx = cx + (r() - 0.5) * R * 1.4, by = cy - R * 0.1 + (r() - 0.5) * R * 1.2, br = 16 + r() * 22;
    const pop = g.p(T, 0, 0.001);                                 // (static shapes; animation is the sheen below)
    void pop;
    const sg = c.createRadialGradient(bx - br * 0.3, by - br * 0.3, 2, bx, by, br);
    sg.addColorStop(0, '#fff6d8'); sg.addColorStop(0.5, i % 2 ? '#ffb347' : '#7fe0d0'); sg.addColorStop(1, i % 2 ? '#a84a14' : '#1a6a68');
    c.fillStyle = sg; c.beginPath(); c.arc(bx, by, br, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.ellipse(bx - br * 0.35, by - br * 0.4, br * 0.22, br * 0.12, -0.6, 0, Math.PI * 2); c.fill();
  }
  // shocked quartz: hexagonal crystals with parallel cracks
  for (let i = 0; i < 4; i++) {
    const qx = cx + (i - 1.5) * R * 0.46, qy = cy + R * 0.42 + 22 * Math.sin(i * 2), qr = 38;
    c.save(); c.translate(qx, qy); c.rotate(i * 0.5);
    c.fillStyle = 'rgba(235,245,255,0.85)'; c.strokeStyle = '#7a8ca8'; c.lineWidth = 3;
    c.beginPath(); for (let k = 0; k < 6; k++) { const an = k * Math.PI / 3; k ? c.lineTo(Math.cos(an) * qr, Math.sin(an) * qr) : c.moveTo(Math.cos(an) * qr, Math.sin(an) * qr); } c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = '#3a4a68'; c.lineWidth = 2;
    for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(-qr * 0.8, k * 12); c.lineTo(qr * 0.8, k * 12 + 8); c.stroke(); }
    c.restore();
  }
  const sheen = c.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
  sheen.addColorStop(0, 'rgba(255,255,255,0.12)'); sheen.addColorStop(0.5, 'rgba(255,255,255,0)'); sheen.addColorStop(1, 'rgba(0,0,0,0.4)');
  c.fillStyle = sheen; c.fillRect(cx - R, cy - R, R * 2, R * 2);
  c.restore();
  c.lineWidth = 16; c.strokeStyle = '#a9792f'; c.beginPath(); c.arc(cx, cy, R + 8, 0, Math.PI * 2); c.stroke();
  c.restore();
}

// ------------------------------------------------------------------ b3: the map
// one land polygon: US Gulf coast, Mexico (Gulf side), Yucatan peninsula, Central America; everything west / south of the coast is land
const LAND_PTS = [[-50, -50], [1620, -50], [1620, 250], [1600, 330], [1590, 430], [1570, 520], [1540, 540], [1500, 470], [1480, 380], [1460, 300], [1400, 262], [1250, 250], [1120, 285], [1060, 300], [1000, 290], [900, 300], [760, 330], [620, 350], [560, 430], [540, 500], [570, 580], [620, 650], [700, 700], [780, 730], [850, 760], [900, 700], [930, 620], [960, 560], [1010, 520], [1100, 500], [1200, 510], [1290, 530], [1350, 580], [1370, 660], [1360, 740], [1380, 800], [1440, 850], [1520, 900], [1600, 960], [1700, 1000], [1800, 1090], [-50, 1090]];
const POLY = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
const CHX = { x: 1100, y: 505, r: 115 };

function mapBase(g, T) {
  const c = g.ctx;
  const sea = c.createLinearGradient(0, 0, 0, 1080);
  sea.addColorStop(0, '#2a7aa8'); sea.addColorStop(1, '#0f3a5e');
  c.fillStyle = sea; c.fillRect(-100, -100, 2120, 1280);
  const rs = g.rng('x6-waves');
  c.save(); c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = 3; c.lineCap = 'round';
  for (let i = 0; i < 40; i++) { const x = rs() * 1920, y = 150 + rs() * 880, w = 40 + rs() * 90, ph = Math.sin(T * 0.6 + i) * 10; c.beginPath(); c.moveTo(x + ph, y); c.quadraticCurveTo(x + w / 2 + ph, y - 8, x + w + ph, y); c.stroke(); }
  c.restore();
  c.save();
  c.strokeStyle = 'rgba(150,230,240,0.3)'; c.lineWidth = 44; c.lineJoin = 'round'; POLY(c, LAND_PTS); c.stroke();      // shallow-water halo
  const lg = c.createLinearGradient(0, 200, 0, 1000);
  lg.addColorStop(0, '#8a9a58'); lg.addColorStop(0.5, '#6f8a4a'); lg.addColorStop(1, '#8a7a48');
  c.fillStyle = lg; POLY(c, LAND_PTS); c.fill();
  c.strokeStyle = '#e8f4e0'; c.lineWidth = 5; c.stroke();
  c.restore();
  c.save(); c.translate(1500, 650); c.rotate(0.25);                                                                  // Cuba
  c.strokeStyle = 'rgba(150,230,240,0.3)'; c.lineWidth = 30; c.beginPath(); c.ellipse(0, 0, 170, 26, 0, 0, Math.PI * 2); c.stroke();
  c.fillStyle = '#7a9a52'; c.beginPath(); c.ellipse(0, 0, 170, 26, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#e8f4e0'; c.lineWidth = 4; c.stroke();
  c.restore();
  // forests / mountains hint
  const rm = g.rng('x6-mtn');
  c.save(); c.fillStyle = 'rgba(40,70,30,0.35)';
  for (let i = 0; i < 120; i++) { const x = rm() * 1900; const y = 300 + rm() * 780; if (!inPoly(LAND_PTS, x, y)) continue; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 14, y); c.lineTo(x + 7, y - 20); c.closePath(); c.fill(); }
  c.restore();
}
function inPoly(pts, x, y) {
  let ins = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) ins = !ins;
  }
  return ins;
}

function rig(g, x, y, s, a, T) {
  const c = g.ctx;
  if (a <= 0) return;
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.scale(s, s);
  c.strokeStyle = '#2a2a30'; c.lineWidth = 6; c.lineCap = 'round';
  [-46, -16, 16, 46].forEach((lx) => { c.beginPath(); c.moveTo(lx, 0); c.lineTo(lx * 1.15, 80); c.stroke(); });
  c.fillStyle = '#e8503a'; c.fillRect(-60, -22, 120, 24);
  c.fillStyle = '#f2d24a'; c.fillRect(-60, -30, 120, 8);
  c.fillStyle = '#c8c8d0'; c.fillRect(-28, -62, 56, 34);
  c.strokeStyle = '#2a2a30'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(-20, -62); c.lineTo(0, -128); c.lineTo(20, -62); c.moveTo(-14, -90); c.lineTo(14, -90); c.moveTo(-8, -110); c.lineTo(8, -110); c.stroke();
  c.fillStyle = '#ff3a3a'; c.globalAlpha *= 0.6 + 0.4 * Math.sin(T * 4); c.beginPath(); c.arc(0, -134, 5, 0, Math.PI * 2); c.fill();
  c.restore();
}

// ------------------------------------------------------------------ scene
export default {
  id: 'c05s06x1',
  images: { kpg: 'c05/kpg_boundary' },
  ambient: { name: 'wind', vol: 0.08 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Bấm để xem tiếp', hotspot: { x: 960, y: 540 },
      reveal: { cover: 'ash', need: 0.6, hint: 'Phủi lớp tro đi nào!' },
      sfx: [{ at: 0.3, name: 'sparkle', opts: { vol: 0.5 } }, { at: 2.7, name: 'chime', opts: { vol: 0.45, pitch: 1.2 } }, { at: 9.6, name: 'pop', opts: { vol: 0.35 } }, { at: 16.8, name: 'chime', opts: { vol: 0.45 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Bấm để xem tiếp', hotspot: { x: 700, y: 560 },
      sfx: [{ at: 2.1, name: 'pop', opts: { vol: 0.3 } }, { at: 3.2, name: 'pop', opts: { vol: 0.3, pitch: 1.2 } }, { at: 4.3, name: 'pop', opts: { vol: 0.3, pitch: 1.4 } }, { at: 5.4, name: 'pop', opts: { vol: 0.3, pitch: 1.1 } }, { at: 6.5, name: 'pop', opts: { vol: 0.3, pitch: 1.3 } }, { at: 7.6, name: 'pop', opts: { vol: 0.3, pitch: 1.5 } }, { at: 10.2, name: 'whoosh', opts: { vol: 0.3 } }, { at: 16.6, name: 'chime', opts: { vol: 0.4 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Bấm để xem tiếp', hotspot: { x: 1050, y: 540 },
      sfx: [{ at: 2.4, name: 'chime', opts: { vol: 0.3 } }, { at: 6.4, name: 'rumble', opts: { dur: 3, vol: 0.3 } }, { at: 15.0, name: 'water', opts: { dur: 3, vol: 0.2 } }, { at: 15.6, name: 'thud', opts: { size: 'small', vol: 0.5 } }] },
  ],

  render(g, b, t) {
    const T = g.time;
    const ctx = g.ctx;
    const bb = Math.max(b, 0), tt = b < 0 ? 0 : t;
    const ts = g.stepped(tt, 10);

    // ==================================================== b1: the thin dark line
    if (bb === 0) {
      cliff(g, T);
      const glow = g.p(tt, 2.5, 3.5);
      X.glowEll(g, 960, LINE_Y + 10, 1100, 36, 0, '#ffb070', 0.55 * glow * (0.75 + 0.25 * Math.sin(T * 2.2)));
      g.text.label('trên: sau đó', 1080, LINE_Y - 100, { size: 36, color: '#fff3dc', alpha: glow, box: true, line: { x: 1080, y: LINE_Y - 10 } });
      g.text.label('dưới: thời khủng long 🦖', 1000, LINE_Y + 150, { size: 36, color: '#ffe2a8', alpha: glow, box: true, line: { x: 1080, y: LINE_Y + 18 } });
      const pk = g.p(tt, 3.2, 4.2, 'outCubic') * (1 - g.p(tt, 16.4, 17.2));
      X.photo(g, g.img('kpg'), 1280, 250, 440, 317, { alpha: pk, r: 14, tilt: 0.04, border: '#f2e6c8', bw: 10 });
      g.text.label('ảnh thật: lớp đất sét ở Mỹ', 1500, 640, { size: 30, color: '#fff3dc', alpha: pk, box: true });
      // father + son with a magnifier
      const wk = g.p(tt, 9.3, 11.5, 'outCubic');
      if (wk > 0) {
        const fx = g.lerp(-60, 560, wk), sx = g.lerp(-200, 740, wk);
        const walking = wk < 0.995;
        X.person(g, fx, 910 + (walking ? -4 * Math.abs(Math.sin(ts * 9)) : 0), 330, { facing: 1, tool: 'lens', theta: -0.55, t: ts });
        X.person(g, sx, 910 + (walking ? -3 * Math.abs(Math.sin(ts * 9 + 1)) : 0), 215, { facing: 1, tool: null, theta: -0.75, t: ts + 1 });
      }
      L.chip(g, 'Vách đá ở Gubbio, nước Ý', 960, 190, { alpha: g.p(tt, 2.6, 3.4) * (1 - g.p(tt, 9.0, 9.8)), border: '#ffb347', size: 34 });
      L.chip(g, 'Năm 1980 · hai cha con nhà Alvarez', 960, 190, { icon: '🔎', alpha: g.p(tt, 9.6, 10.4) * (1 - g.p(tt, 15.0, 15.8)), border: '#9fe08a', size: 34 });
      L.chip(g, 'Lớp đất sét mỏng đầy iridi!', 960, 190, { alpha: g.p(tt, 12.0, 12.8) * (1 - g.p(tt, 16.0, 16.6)), border: '#ffe08a', size: 34 });
      // iridium: rare on Earth, plenty in asteroids
      const ik = g.p(tt, 16.7, 17.7, 'outCubic');
      if (ik > 0) {
        ctx.save(); ctx.globalAlpha = ik;
        ctx.fillStyle = 'rgba(10,14,28,0.84)'; ctx.strokeStyle = 'rgba(255,226,168,0.7)'; ctx.lineWidth = 4;
        ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(1060, 250, 760, 440, 28); else ctx.rect(1060, 250, 760, 440); ctx.fill(); ctx.stroke();
        // periodic-table tile
        const tg = ctx.createLinearGradient(1100, 290, 1260, 460); tg.addColorStop(0, '#dfe8f4'); tg.addColorStop(1, '#8aa0c0');
        ctx.fillStyle = tg; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(1100, 290, 170, 190, 14); else ctx.rect(1100, 290, 170, 190); ctx.fill();
        g.text.label('77', 1126, 318, { size: 28, color: '#223', shadow: false, align: 'left' });
        g.text.label('Ir', 1185, 396, { size: 84, color: '#14203a', shadow: false });
        g.text.label('Iridi', 1185, 450, { size: 32, color: '#14203a', shadow: false });
        // dots: few on Earth, many in asteroids
        g.text.label('Trái Đất: rất ít', 1480, 320, { size: 32, color: '#9fe0ff' });
        g.text.label('thiên thạch: rất nhiều', 1570, 520, { size: 32, color: '#ffb070' });
        const r = g.rng('x6-ir');
        for (let i = 0; i < 4; i++) { const k = g.p(tt, 17.4 + i * 0.15, 17.9 + i * 0.15); ctx.fillStyle = `rgba(159,224,255,${k})`; ctx.beginPath(); ctx.arc(1380 + i * 46, 370, 9, 0, Math.PI * 2); ctx.fill(); }
        for (let i = 0; i < 32; i++) { const k = g.p(tt, 17.8 + i * 0.05, 18.3 + i * 0.05); ctx.fillStyle = `rgba(255,176,112,${k})`; ctx.beginPath(); ctx.arc(1330 + (i % 8) * 42 + r() * 8, 570 + Math.floor(i / 8) * 28, 9, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();
        ctx.save(); ctx.globalAlpha = ik; const rgr = ctx.createRadialGradient(1735, 560, 4, 1745, 570, 34); rgr.addColorStop(0, '#c8b8a8'); rgr.addColorStop(1, '#5a4a3e'); ctx.fillStyle = rgr; ctx.beginPath(); ctx.arc(1745, 570, 32, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
      if (b < 0) g.text.era('Thám tử tìm hố thiên thạch', 1, { sub: 'khám phá thêm · lằn đất sét bí ẩn' });
      else g.text.era('Một lằn đất sét mỏng', g.p(tt, 0.3, 1.3) * (1 - g.p(tt, 2.4, 3.2)), { sub: 'kể chuyện của 66 triệu năm trước' });
      return;
    }

    // ==================================================== b2: everywhere on Earth
    if (bb === 1) {
      const bg = ctx.createLinearGradient(0, 0, 0, 1080);
      bg.addColorStop(0, '#05081a'); bg.addColorStop(1, '#0c1a34');
      ctx.fillStyle = bg; ctx.fillRect(-100, -100, 2120, 1280);
      g.fx.starfield({ seed: 'x6-stars', count: 500, t: T, drift: { x: -4, y: 0 }, twinkle: 0.6 });
      const sh = g.p(tt, 10.0, 11.4, 'inOutCubic');
      const gx = g.lerp(700, 500, sh), gy = g.lerp(560, 560, sh), gR = g.lerp(330, 270, sh);
      globe(g, gx, gy, gR, 20 + tt * 18, T, tt);
      L.chip(g, 'Cùng một lớp đất sét mỏng — ở khắp các châu lục!', 960, 190, { alpha: g.p(tt, 0.6, 1.4) * (1 - g.p(tt, 9.6, 10.2)), border: '#ffb347', size: 34 });
      g.text.label('mỗi chấm sáng = một nơi đã tìm thấy', gx, gy + gR + 60, { size: 34, color: '#ffe2a8', alpha: g.p(tt, 5.7, 6.5) * (1 - g.p(tt, 9.8, 10.4)), box: true });
      const lk = g.p(tt, 10.6, 11.6, 'outCubic');
      if (lk > 0) {
        const lcx = 1380, lcy = 560, R = 270;
        ctx.save(); ctx.strokeStyle = 'rgba(255,226,168,0.7)'; ctx.lineWidth = 3; ctx.setLineDash([12, 8]); ctx.globalAlpha = lk;
        ctx.beginPath(); ctx.moveTo(gx + gR * 0.8, gy - gR * 0.3); ctx.lineTo(lcx - R * 0.9, lcy - R * 0.4); ctx.stroke(); ctx.restore();
        clayLens(g, lcx, lcy, R, lk, T);
        g.text.label('hạt thủy tinh tí hon', lcx, lcy - R - 46, { size: 32, color: '#ffe2a8', alpha: g.p(tt, 11.6, 12.4), box: true });
        g.text.label('tinh thể nứt vỡ', lcx, lcy + R + 50, { size: 32, color: '#cfe6ff', alpha: g.p(tt, 13.0, 13.8), box: true });
      }
      L.chip(g, 'Chỉ có sau những vụ va chạm khổng lồ!', 960, 190, { icon: '💥', alpha: g.p(tt, 16.6, 17.4), border: '#ff9a6a', size: 36 });
      if (tt > 16.6) L.asteroid(g, g.lerp(1500, 1000, g.p(tt, 16.8, 19.0)), g.lerp(260, 420, g.p(tt, 16.8, 19.0)), 16, { x: 1, y: -0.6 }, T, g.p(tt, 16.8, 17.4));
      if (b < 0) g.text.era('Thám tử tìm hố thiên thạch', 1, { sub: 'khám phá thêm · dấu vết khắp Trái Đất' });
      else g.text.era('Dấu vết khắp Trái Đất', g.p(tt, 0.3, 1.3) * (1 - g.p(tt, 4.5, 5.5)), { sub: 'những chấm sáng trên quả địa cầu' });
      return;
    }

    // ==================================================== b3: where did it fall?
    {
      mapBase(g, T);
      // pulse on the Yucatán tip, detective magnifier
      const pz = g.p(tt, 2.3, 3.0);
      if (pz > 0) { ctx.save(); ctx.strokeStyle = `rgba(255,226,168,${0.8 * pz * (0.6 + 0.4 * Math.sin(T * 4))})`; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(CHX.x, CHX.y, 30 + 10 * Math.sin(T * 4), 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
      g.text.label('Mexico', 420, 720, { size: 56, color: '#fff3dc', alpha: g.p(tt, 2.3, 3.1) });
      g.text.label('bán đảo Yucatán', 1010, 840, { size: 36, color: '#ffe2a8', alpha: g.p(tt, 3.0, 3.8), box: true, line: { x: 1090, y: 620 } });
      g.text.label('Vịnh Mexico', 770, 560, { size: 44, color: '#cfe6ff', alpha: g.p(tt, 2.3, 3.1) * 0.85 });
      // the gravity-map ring (rainbow rings, additive), half land / half sea
      const rk = g.p(tt, 6.2, 8.0, 'outCubic');
      if (rk > 0) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = rk * (0.85 + 0.1 * Math.sin(T * 2));
        const rg = ctx.createRadialGradient(CHX.x, CHX.y, 10, CHX.x, CHX.y, CHX.r);
        rg.addColorStop(0, 'rgba(255,60,60,0.55)'); rg.addColorStop(0.35, 'rgba(255,200,60,0.45)'); rg.addColorStop(0.62, 'rgba(60,220,120,0.4)'); rg.addColorStop(0.85, 'rgba(60,140,255,0.4)'); rg.addColorStop(1, 'rgba(60,140,255,0)');
        ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(CHX.x, CHX.y, CHX.r, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        ctx.save(); ctx.globalAlpha = rk; ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 5; ctx.setLineDash([16, 10]); ctx.lineDashOffset = -T * 20;
        ctx.beginPath(); ctx.arc(CHX.x, CHX.y, CHX.r, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        L.dimension(g, CHX.x - CHX.r, CHX.y + 6, CHX.x + CHX.r, CHX.y + 6, '≈ 180 km', g.p(tt, 7.4, 8.4));
      }
      g.text.label('một nửa ở dưới biển', CHX.x + 190, CHX.y - CHX.r - 24, { size: 34, color: '#cfe6ff', alpha: g.p(tt, 9.0, 9.8), box: true });
      g.text.label('một nửa trên đất liền', CHX.x - 200, CHX.y + CHX.r + 36, { size: 34, color: '#fff3dc', alpha: g.p(tt, 9.8, 10.6), box: true });
      // cross-section: the crater is buried
      const ck = g.p(tt, 11.0, 12.0, 'outCubic') * (1 - g.p(tt, 14.6, 15.2));
      if (ck > 0) {
        ctx.save(); ctx.globalAlpha = ck;
        const x0 = 1300, y0 = 720, w = 500, h = 200;
        ctx.fillStyle = 'rgba(8,12,24,0.88)'; ctx.strokeStyle = 'rgba(255,226,168,0.7)'; ctx.lineWidth = 4; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x0 - 20, y0 - 60, w + 40, h + 80, 26); else ctx.rect(x0 - 20, y0 - 60, w + 40, h + 80); ctx.fill(); ctx.stroke();
        const layers = ['#b8a070', '#9a8460', '#7a6a4e', '#5a4c3a'];
        layers.forEach((col, i) => { ctx.fillStyle = col; ctx.fillRect(x0, y0 + i * 30, w, 30); });
        ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 6; ctx.setLineDash([14, 8]);
        ctx.beginPath(); ctx.moveTo(x0, y0 + 70); ctx.quadraticCurveTo(x0 + w / 2, y0 + 270, x0 + w, y0 + 70); ctx.stroke(); ctx.setLineDash([]);
        g.text.label('hố vẫn nằm sâu dưới lòng đất', x0 + w / 2, y0 - 20, { size: 30, color: '#ffe2a8' });
        ctx.restore();
      }
      // drilling platform + rock core (2016)
      const dk = g.p(tt, 15.0, 15.8, 'outCubic');
      rig(g, 850, 385, 1.0, dk, T);
      if (dk > 0) {
        const kk = g.p(tt, 15.8, 17.6, 'outCubic');
        ctx.save(); ctx.globalAlpha = kk; ctx.translate(1180, 180); ctx.rotate(-0.12);
        const cols = ['#c9b48a', '#9a8460', '#6a5a46', '#b8a070', '#8a7a5a', '#d8c8a0'];
        cols.forEach((col, i) => { ctx.fillStyle = col; ctx.fillRect(-300 + i * 100 * kk, -22, 100 * kk, 44); });
        ctx.strokeStyle = '#2a2a30'; ctx.lineWidth = 4; ctx.strokeRect(-300, -22, 600 * kk, 44);
        ctx.restore();
        L.chip(g, '2016: khoan lấy một lõi đá dài', 1180, 110, { icon: '⛏️', alpha: g.p(tt, 16.2, 17.0), border: '#ffb347', size: 32 });
      }
      L.chip(g, 'Vậy thiên thạch rơi ở đâu?', 960, 190, { icon: '🕵️', alpha: g.p(tt, 0.5, 1.3) * (1 - g.p(tt, 5.8, 6.4)), border: '#ffb347', size: 38 });
      const mg = g.p(tt, 2.2, 5.8, 'inOutSine');
      if (tt < 6.5) {                                           // detective magnifier sliding to the peninsula
        const mx = g.lerp(520, 1060, mg), my = g.lerp(330, 500, mg) + 6 * Math.sin(T * 3);
        ctx.save(); ctx.globalAlpha = g.p(tt, 1.6, 2.2) * (1 - g.p(tt, 6.0, 6.5));
        ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(mx, my, 52, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = 'rgba(200,230,255,0.18)'; ctx.fill();
        ctx.strokeStyle = '#8a5a14'; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(mx + 38, my + 38); ctx.lineTo(mx + 96, my + 96); ctx.stroke();
        ctx.restore();
      }
      if (b < 0) g.text.era('Thám tử tìm hố thiên thạch', 1, { sub: 'khám phá thêm · hố ở đâu?' });
      else g.text.era('Hố thiên thạch ở đâu?', g.p(tt, 0.3, 1.3) * (1 - g.p(tt, 4.5, 5.5)), { sub: 'các thám tử nhìn bản đồ' });
    }
  },
};
