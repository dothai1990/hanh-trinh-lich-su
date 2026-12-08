/**
 * scenes/c10/s01.js — c10s01 "Con đường tơ lụa" (khoảng 2.000 đến 600 năm trước), three.js (mode '3d').
 *
 * Role:      b1 a lamp-lit table with an aged parchment map of Asia + Europe: little 3D cities pop up, glowing
 *            routes draw themselves and branch into a web (three land roads + a sea road), "hơn 6.000 km",
 *            the name appears; b2 a Bactrian-camel caravan (real photo cut-outs, traders as CC0 glTF people (A+B)) crosses
 *            golden dunes at dusk, the lead camel stops and the camera pushes in on its humps: "?" flips into a
 *            fat drop (humps store fat, not water); b3 a silk workshop: mulberry leaf, a silkworm (3D) bites, spins a
 *            cocoon, one long thread, a loom, a bolt of silk arcs onto a camel (+ the real silkworm photo card), then
 *            back on the map table a two-way parade of goods; b4 ideas drift along the routes like fireflies, a bundle
 *            is handed from trader to trader, Marco Polo (real mosaic portrait) walks east (1271 -> 1295), the real
 *            Catalan Atlas card; b5 "Tóm tắt" = the engine recap montage (js/core/recap.js, castle teaser lives there).
 * Inputs:    3D scene contract (js/core/three3d.js header); kit js/fx3d (K) + ./_lib.js (L); images camel, silkworm,
 *            polo, atlas (assets/img/c10, bound in init via K.bindImages); CUE* = sentence start times from the narration
 *            mp3 lengths (content/narration/c10.json); DUR = beat lengths (mp3 length rounded up).
 * Outputs:   default export scene module.
 * Invariants: render3d/render are pure functions of (b, t); render3d resets every property it animates and never creates
 *            or disposes objects; stop-motion at 12 fps; counts follow T.quality; labels y <= ~850. Sets live far apart
 *            (DESERT, TABLE, SILK) and are hidden unless in use; fog/palette per set.
 * Failure:   without WebGL the engine shows its friendly 2D frame; render() tolerates g.three = null; a missing image keeps
 *            its object invisible.
 */
import * as K from '../../js/fx3d/index.js';
import * as L from './_lib.js';
import * as P from './_lib_a.js';

const { lerp, seg, sseg, win, step, clamp, TAU } = K;

const DUR = [21, 19, 22, 20, 22];
const CUE1 = [0.3, 5.0, 11.8, 16.9];
const CUE2 = [0.3, 2.6, 8.1, 11.7, 13.0];
const CUE3 = [0.3, 2.0, 3.0, 9.8, 16.3];
const CUE4 = [0.3, 7.8, 12.9];

const DESERT = [0, 0, 0];
const TB = [400, 0, 0];      // map table
const SK = [-400, 0, 0];     // silk workshop
const at = (o, p) => ({ x: o[0] + p[0], y: o[1] + p[1], z: o[2] + p[2] });

// ---------------------------------------------------------------------------------------
// desert (pure height field) + caravan
// ---------------------------------------------------------------------------------------
function hfD(x, z) {
  const flat = K.smooth((Math.abs(z) - 4) / 12);
  const d = 2.2 * Math.sin(x * 0.05 + 0.9 * Math.sin(z * 0.035)) + 1.4 * Math.sin(z * 0.07 + x * 0.025 + 1.3) + 3.2 * K.vnoise(x / 26, z / 26) - 1.6;
  return 0.35 + d * (0.3 + 0.7 * flat);
}
const colD = K.groundRamp({ low: '#b98a50', high: '#ecc57e', hLow: -0.5, hHigh: 3.4 });
const CAM_X0 = -15, CAM_X1 = 4, CAM_GAP = 7.0;
const leadU = (t) => L.outQuad(seg(t, 0.2, 11.0));
const leadX = (t) => lerp(CAM_X0, CAM_X1, leadU(t));
const leadV = (t) => { const k = seg(t, 0.2, 11.0); return k >= 1 || k <= 0 ? 0 : ((CAM_X1 - CAM_X0) * 2 * (1 - k)) / 10.8; };

// ---------------------------------------------------------------------------------------
// the parchment map on the table (lon/lat -> table metres)
// ---------------------------------------------------------------------------------------
const MAP_W = 28.8, MAP_H = 11.6, SHEET_W = 30.6, SHEET_H = 13.4;
const mx = (lon) => (lon - 58) * 0.2;
const mz = (lat) => (33 - lat) * 0.2;
const RT_DEF = {
  north: [[108, 34], [100, 37], [92, 40.5], [82, 42], [72, 40], [62, 38.5], [52, 37], [43, 36.5], [36, 35]],
  south: [[108, 34], [102, 31], [94, 34.5], [86, 37], [76, 36], [66, 33], [56, 30], [48, 31], [40, 33], [35.5, 33.5]],
  steppe: [[108, 34], [104, 41], [95, 45], [80, 46], [65, 46], [52, 45], [42, 43], [30, 41]],
  sea: [[110, 21], [105, 10], [98, 4.5], [88, 6], [76, 9], [62, 14], [50, 13], [43, 16.5], [38, 22], [35, 29], [34.5, 33]],
};
const RT_STYLE = { north: ['#e0482a', '#ff9a4a', 5.0, 8.8], south: ['#e0482a', '#ff9a4a', 6.4, 10.4], steppe: ['#e0482a', '#ff9a4a', 7.6, 11.4], sea: ['#2a7ad8', '#6fd0ff', 9.0, 13.2] };
const CITY = [
  { lon: 108, lat: 34, kind: 'pagoda', at: 0.6 }, { lon: 98, lat: 38, kind: 'walls', at: 1.2 }, { lon: 70, lat: 40, kind: 'dome', at: 1.9 },
  { lon: 52, lat: 36, kind: 'dome', at: 2.6 }, { lon: 36, lat: 35.5, kind: 'dome', at: 3.2 }, { lon: 12, lat: 42, kind: 'walls', at: 3.8 }, { lon: 26, lat: 40.5, kind: 'dome', at: 4.3 },
];
const MOUNTS = [[64, 33, 14, 8], [68, 38, 16, 8], [76, 43, 12, 5], [84, 31, 20, 4], [92, 45, 10, 4], [100, 30, 12, 4], [58, 40, 10, 5]];
const RELAY = [[108, 34], [98, 38], [70, 40], [36, 35.5]];

const mp2 = (lon, lat) => [((((lon + 14) / 144) * MAP_W + 0.9) / SHEET_W) * 2048, ((((62 - lat) / 58) * MAP_H + 0.9) / SHEET_H) * 897];

function paintMap(c, T) {
  const W = 2048, H = 897, r = T.rng('c10s01-map');
  L.paintParchment(c, W, H, r, { base: '#efdcab', edge: '#a8773f', stains: 22 });
  const x0 = (0.9 / SHEET_W) * W, y0 = (0.9 / SHEET_H) * H, x1 = W - x0, y1 = H - y0;
  c.fillStyle = '#aebfae'; c.fillRect(x0, y0, x1 - x0, y1 - y0);
  c.strokeStyle = 'rgba(40,90,100,0.28)'; c.lineWidth = 2; c.lineCap = 'round';
  for (let i = 0; i < 90; i++) {
    const x = x0 + 20 + r() * (x1 - x0 - 40), y = y0 + 20 + r() * (y1 - y0 - 40);
    c.beginPath(); c.moveTo(x - 14, y); c.quadraticCurveTo(x - 7, y - 6, x, y); c.quadraticCurveTo(x + 7, y + 6, x + 14, y); c.stroke();
  }
  c.save(); c.beginPath(); c.rect(x0, y0, x1 - x0, y1 - y0); c.clip();
  L.paintLand(c, mp2, { fill: '#ecdcaa', ink: '#5c3a18', lw: 3.4 });
  const med = [[-6, 36], [-2, 37.2], [3, 39.2], [8, 40.4], [11, 38.6], [14, 38.4], [18, 39.4], [24, 36.2], [30, 35.2], [35.5, 36], [36, 32.4], [30, 31.4], [20, 32.4], [11, 34.2], [8, 37], [0, 35.6]];
  c.beginPath(); med.forEach(([lo, la], i) => { const [x, y] = mp2(lo, la); if (i === 0) c.moveTo(x, y); else c.lineTo(x, y); }); c.closePath();
  c.fillStyle = '#aebfae'; c.fill(); c.strokeStyle = '#5c3a18'; c.lineWidth = 3.4; c.stroke();
  const dune = (x, y, s) => {
    c.strokeStyle = '#a2702e'; c.lineWidth = 2.6;
    for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x - 24 * s, y + i * 8 * s); c.quadraticCurveTo(x - 8 * s, y - 12 * s + i * 8 * s, x + 4 * s, y + i * 8 * s); c.quadraticCurveTo(x + 14 * s, y - 5 * s + i * 8 * s, x + 26 * s, y + i * 8 * s); c.stroke(); }
  };
  const rm = T.rng('c10s01-dunes');
  for (let i = 0; i < 9; i++) { const [x, y] = mp2(78 + rm() * 14, 37.5 + rm() * 3.4); dune(x, y, 1.1 + rm() * 0.5); }
  for (let i = 0; i < 6; i++) { const [x, y] = mp2(46 + rm() * 14, 28 + rm() * 4); dune(x, y, 1 + rm() * 0.4); }
  c.font = 'italic 700 40px "Palatino Linotype", Georgia, serif'; c.fillStyle = 'rgba(92,58,24,0.8)'; c.textAlign = 'center';
  const [dx, dy] = mp2(85, 39.2); c.fillText('Sa mạc', dx, dy + 70);
  const [px, py] = mp2(66, 28.6); c.fillText('Núi cao', px, py);   // below the 3D mountain clusters (they hid it, review iter4 m15)
  const [ix, iy] = mp2(70, 11); c.fillText('Biển', ix, iy);
  const [wx, wy] = mp2(-4, 12);
  c.strokeStyle = '#2f5560'; c.lineWidth = 4; c.beginPath(); c.moveTo(wx - 60, wy); c.quadraticCurveTo(wx - 24, wy - 56, wx + 12, wy - 12); c.quadraticCurveTo(wx + 48, wy + 24, wx + 84, wy - 8); c.stroke();
  c.restore();
}

function cityModel(T, kind) {
  const { THREE } = T;
  const g = new THREE.Group();
  const sand = K.mat(T, '#e6c88a'), red = K.mat(T, '#b0402a'), blue = K.mat(T, '#3f7e9a'), stone = K.mat(T, '#d8c08a');
  if (kind === 'pagoda') {
    for (let i = 0; i < 3; i++) {
      const w = 1.0 - i * 0.2;
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.32, w), sand); b.position.y = 0.16 + i * 0.5;
      const r = new THREE.Mesh(new THREE.ConeGeometry(w * 0.95, 0.3, 4), red); r.rotation.y = Math.PI / 4; r.position.y = 0.46 + i * 0.5;
      g.add(b, r);
    }
  } else if (kind === 'dome') {
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.5, 0.8), sand); b.position.y = 0.25;
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 6, 0, TAU, 0, Math.PI / 2), blue); d.position.y = 0.5;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.1, 6), sand); m.position.set(0.62, 0.55, 0);
    const mt = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 6), blue); mt.position.set(0.62, 1.25, 0);
    g.add(b, d, m, mt);
  } else {
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.6, 0.8), stone); b.position.y = 0.3; g.add(b);
    for (const dx of [-0.45, -0.15, 0.15, 0.45]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.2), stone); m.position.set(dx, 0.68, 0.32); g.add(m); }
    const a = new THREE.Mesh(new THREE.CircleGeometry(0.2, 8, 0, Math.PI), K.mat(T, '#7a3b1f')); a.position.set(0, 0.04, 0.41); g.add(a);
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

function leafTex(T) {
  return T.canvasTexture(512, 400, (c) => {
    const gr = c.createRadialGradient(256, 200, 20, 256, 200, 260);
    gr.addColorStop(0, '#6fae48'); gr.addColorStop(1, '#3f7a30');
    c.fillStyle = gr; c.beginPath(); c.ellipse(256, 200, 250, 190, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(210,240,160,0.7)'; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(10, 200); c.lineTo(500, 200); c.stroke();
    c.lineWidth = 3;
    for (let i = 0; i < 6; i++) { const x = 70 + i * 70; c.beginPath(); c.moveTo(x, 200); c.lineTo(x + 50, 60 + i * 8); c.moveTo(x, 200); c.lineTo(x + 50, 340 - i * 8); c.stroke(); }
  });
}

// ---------------------------------------------------------------------------------------
// camera + palettes
// ---------------------------------------------------------------------------------------
const PAL = {};
function camFor(b, t) {
  if (b < 0) return K.camAt([{ t: 0, p: [10, 3.2, 17], l: [-8, 1.9, 0], f: 42 }, { t: 12, p: [7, 3.0, 16], l: [-10, 1.9, 0], f: 42 }], t);
  if (b === 0) {
    const k = K.camAt([{ t: 0, p: [10, 17, 13], l: [8, 0, -1], f: 40 }, { t: 5, p: [0, 22, 14.5], l: [0, 0, -0.6], f: 42 }, { t: DUR[0], p: [-1, 21, 14], l: [0, 0, -0.6], f: 41 }], t);
    return { p: [k.p[0] + TB[0], k.p[1], k.p[2]], l: [k.l[0] + TB[0], k.l[1], k.l[2]], f: k.f };
  }
  if (b === 1) {
    return K.camAt([
      { t: 0, p: [-8, 3.4, 24], l: [-14, 1.7, 0], f: 42 }, { t: 7, p: [-1, 2.8, 19], l: [-6, 1.7, 0], f: 40 },
      { t: 11.7, p: [0, 2.8, 18], l: [-3, 1.7, 0], f: 40 }, { t: 14.2, p: [8.6, 2.2, 8.8], l: [4.4, 2.0, 0], f: 36 }, { t: DUR[1], p: [8.9, 2.2, 8.6], l: [4.4, 2.0, 0], f: 36 },
    ], t);
  }
  if (b === 2) {
    if (t < CUE3[4]) {
      const k = K.camAt([{ t: 0, p: [-0.6, 4.2, 11], l: [-0.4, 0.9, 0], f: 40 }, { t: 8, p: [-1.4, 4.6, 11.5], l: [-1.2, 0.9, 0], f: 40 }, { t: 15, p: [1.8, 4.6, 12], l: [2.0, 1.0, 0], f: 42 }], t);
      return { p: [k.p[0] + SK[0], k.p[1], k.p[2]], l: [k.l[0] + SK[0], k.l[1], k.l[2]], f: k.f };
    }
    const k = K.camAt([{ t: CUE3[4], p: [-6, 20, 15], l: [-2, 0, -0.6], f: 42 }, { t: DUR[2], p: [4, 19, 14], l: [1, 0, -0.6], f: 42 }], t);
    return { p: [k.p[0] + TB[0], k.p[1], k.p[2]], l: [k.l[0] + TB[0], k.l[1], k.l[2]], f: k.f };
  }
  const k = K.camAt([{ t: 0, p: [-2, 19, 14], l: [-3, 0, -0.5], f: 42 }, { t: 7.8, p: [-8, 15, 11], l: [-6, 0, -1], f: 40 }, { t: 17, p: [8, 14, 11], l: [6, 0, -1], f: 40 }, { t: DUR[3], p: [6, 15, 12], l: [4, 0, -1], f: 41 }], t);
  return { p: [k.p[0] + TB[0], k.p[1], k.p[2]], l: [k.l[0] + TB[0], k.l[1], k.l[2]], f: k.f };
}

function palFor(b, t) {
  if (b < 0 || b === 1) return PAL.dusk;
  if (b === 2 && t < CUE3[4]) return PAL.shop;
  return PAL.lamp;
}

export default {
  id: 'c10s01',
  mode: '3d',
  images: { camel: 'c10/bactrian_camel', silkworm: 'c10/silkworm', polo: 'c10/marco_polo', atlas: 'c10/catalan_atlas' },
  ambient: { name: 'wind', vol: 0.25 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Xem con đường nối các thành phố', hotspot: { x: 900, y: 330 },
      sfx: [{ at: 5.2, name: 'whoosh', opts: { vol: 0.4 } }, { at: 7.2, name: 'whoosh', opts: { vol: 0.3, pitch: 1.2 } }, { at: 11.9, name: 'chime', opts: { vol: 0.35 } }, { at: 17.0, name: 'sparkle', opts: { vol: 0.3 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Xem đoàn lạc đà qua sa mạc', hotspot: { x: 560, y: 780 },
      sfx: [1.0, 2.2, 3.4, 4.6, 5.8].map((at) => ({ at, name: 'chime', opts: { vol: 0.22, pitch: 1.7 } }))
        .concat([0.6, 1.4, 2.2, 3.0, 3.8, 4.6, 5.4, 6.2, 7.0, 7.8, 8.6, 9.4].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.18 } })))
        .concat([{ at: 11.8, name: 'chime', opts: { vol: 0.3 } }, { at: 13.2, name: 'pop', opts: { vol: 0.5 } }]) },
    { id: 'b3', duration: DUR[2], hint: 'Xem tằm nhả tơ thành lụa', hotspot: { x: 1650, y: 250 },
      sfx: [{ at: 2.0, name: 'pop', opts: { vol: 0.4 } }, { at: 3.5, name: 'pop', opts: { vol: 0.25 } }, { at: 4.4, name: 'pop', opts: { vol: 0.25 } }, { at: 5.2, name: 'pop', opts: { vol: 0.25 } },
        { at: 6.0, name: 'pop', opts: { vol: 0.35 } }, { at: 8.1, name: 'sparkle', opts: { vol: 0.35 } }, { at: 9.9, name: 'whoosh', opts: { vol: 0.3 } }, { at: 12.4, name: 'pop', opts: { vol: 0.35 } },
        { at: 16.2, name: 'whoosh', opts: { vol: 0.35 } }, { at: 20.0, name: 'chime', opts: { vol: 0.3 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Xem Marco Polo đi về phía đông', hotspot: { x: 960, y: 130 },
      sfx: [{ at: 1.0, name: 'sparkle', opts: { vol: 0.3 } }, { at: 3.5, name: 'pop', opts: { vol: 0.3 } }, { at: 4.8, name: 'pop', opts: { vol: 0.3 } }, { at: 6.1, name: 'pop', opts: { vol: 0.3 } },
        { at: 13.1, name: 'chime', opts: { vol: 0.35 } }] },
    { id: 'b5', duration: DUR[4], hint: 'Xem lại cả chương nhỏ', hotspot: { x: 240, y: 520 }, recap: { title: 'Tóm tắt' }, sfx: L.recapSfx(4, DUR[4]) },
  ],

  init3d(T, S) {
    const { THREE, scene } = T;
    const hi = T.quality >= 1;
    S.A = K.atmosphere(T, { preset: 'golden', shadowBox: 34, stars: false });
    PAL.dusk = { ...K.preset('golden'), fog: '#d0a078', density: 0.0045, keyI: 2.6, hemiI: 0.95, exposure: 1.1 };
    PAL.lamp = { ...K.preset('museum'), top: '#2a1c10', mid: '#4a3018', bot: '#1c120a', fog: '#2a1c10', density: 0.003, key: '#ffd49a', keyI: 2.7, hemiSky: '#d8c0a0', hemiGround: '#5a4028', hemiI: 0.95, sunDir: [0.25, 1, 0.45], sunAmt: 0, exposure: 1.25 };
    PAL.shop = { ...PAL.lamp, top: '#2b1c2e', mid: '#5a3a30', bot: '#2a180e', fog: '#33221a', key: '#ffd9a0', keyI: 2.5, hemiI: 1.0 };

    // ---------------- desert set
    const D = new THREE.Group();
    D.add(K.terrain(T, { w: 320, d: 260, nx: hi ? 100 : 64, nz: hi ? 80 : 52, hf: hfD, col: colD, x: 0, z: -80 }));
    D.add(K.mountains(T, { seed: 'c10s01-mtn', n: 18, x0: -190, dx: 22, z: -150, depth: 40, h: [14, 30], r: [26, 44], color: '#7a5e62', snow: '#f6efe0' }));
    S.camels = [0, 1, 2, 3, 4].map((i) => {
      const c = K.cutout(T, S, 'camel', { length: 3.3, shadow: 0.8, maxPx: 768 });
      const pan = [-0.5, 0.5].map((zz) => {
        const col = zz < 0 ? '#b8442e' : '#d8a458';
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.66, 0.4), K.mat(T, col, { emissive: col, flat: true }));
        m.material.emissiveIntensity = 0.35;
        m.position.set(0.1, 1.42, zz * 0.95); m.castShadow = true; c.add(m); return m;
      });
      c.userData.pan = pan;
      D.add(c); return c;
    });
    // traders: CC0 glTF characters (A) in dyed robes, walking beside the camels (stride follows the ground covered)
    S.traders = [0, 1, 2, 3, 4].map((i) => {
      const c = P.A(T, 'trader', i === 2 ? 'man' : 'robe', i, { height: 1.72 - 0.04 * (i % 3) });
      D.add(c); return c;
    });
    S.traderBlobs = S.traders.map(() => P.blobFor(T, D, 0.5, 0.4));
    S.hump = new THREE.Group(); D.add(S.hump);
    scene.add(D); S.desert = D;

    // ---------------- map table set
    const Tb = new THREE.Group();
    Tb.position.set(TB[0], 0, TB[2]);
    const wood = T.canvasTexture(512, 512, (c) => {
      const r = T.rng('c10s01-wood');
      c.fillStyle = '#4a2e1a'; c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 60; i++) { c.strokeStyle = `rgba(${r() < 0.5 ? '30,16,6' : '110,70,38'},${0.18 + r() * 0.2})`; c.lineWidth = 1 + r() * 3; c.beginPath(); const y = r() * 512; c.moveTo(0, y); c.bezierCurveTo(170, y + (r() - 0.5) * 20, 340, y + (r() - 0.5) * 20, 512, y + (r() - 0.5) * 10); c.stroke(); }
    });
    wood.wrapS = wood.wrapT = THREE.RepeatWrapping; wood.repeat.set(6, 4);
    const top = new THREE.Mesh(new THREE.PlaneGeometry(80, 50), new THREE.MeshStandardMaterial({ map: wood, roughness: 0.9 }));
    top.rotation.x = -Math.PI / 2; top.receiveShadow = true; Tb.add(top);
    S.sheet = new THREE.Mesh(new THREE.PlaneGeometry(SHEET_W, SHEET_H), new THREE.MeshStandardMaterial({ map: T.canvasTexture(2048, 897, (c) => paintMap(c, T)), roughness: 0.95 }));
    S.sheet.rotation.x = -Math.PI / 2; S.sheet.position.y = 0.03; S.sheet.receiveShadow = true; Tb.add(S.sheet);
    S.routes = {};
    for (const [k, pts] of Object.entries(RT_DEF)) {
      const st = RT_STYLE[k];
      const R = L.route(T, pts.map(([lo, la]) => [mx(lo), 0.14, mz(la)]), { color: st[0], glow: st[1], radius: k === 'sea' ? 0.075 : 0.07, segs: 150, headSize: 1.5 });
      Tb.add(R, R.userData.head); S.routes[k] = R;
    }
    S.cities = CITY.map((c) => { const m = cityModel(T, c.kind); m.position.set(mx(c.lon), 0.04, mz(c.lat) - 0.2); Tb.add(m); return m; });
    // 3D mountain clusters
    const rmt = T.rng('c10s01-mt3d');
    const mpos = [];
    for (const [lo, la, n, spread] of MOUNTS) for (let i = 0; i < Math.min(n, 8); i++) mpos.push([mx(lo + (rmt() - 0.5) * spread * 1.4), mz(la + (rmt() - 0.5) * spread * 0.55), 0.5 + rmt() * 0.5]);
    const mtn = new THREE.InstancedMesh(new THREE.ConeGeometry(0.5, 1, 5), K.mat(T, '#8a7a6a'), mpos.length);
    const cap = new THREE.InstancedMesh(new THREE.ConeGeometry(0.2, 0.34, 5), K.mat(T, '#f4efe6'), mpos.length);
    const m4 = new THREE.Matrix4(), sc = new THREE.Vector3(), q = new THREE.Quaternion(), ps = new THREE.Vector3();
    mpos.forEach(([x, z, s], i) => {
      sc.set(s * 1.1, s * 1.2, s * 1.1); ps.set(x, 0.04 + 0.6 * s, z); m4.compose(ps, q, sc); mtn.setMatrixAt(i, m4);
      sc.set(s * 1.1, s * 1.2, s * 1.1); ps.set(x, 0.04 + 1.2 * s * 0.84, z); m4.compose(ps, q, sc); cap.setMatrixAt(i, m4);
    });
    mtn.castShadow = true; Tb.add(mtn, cap);
    // lamps
    S.candles = [[-13, 6.4], [13, 6.4]].map(([x, z]) => {
      const cg = new THREE.Group();
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.9, 8), K.mat(T, '#efe2c0')); cyl.position.y = 0.45;
      const gl = T.glow('#ffb860', 2.6, 0.9); gl.position.y = 1.05;
      const fl = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 5), new THREE.MeshBasicMaterial({ color: '#ffd890' })); fl.position.y = 1.0;
      cg.add(cyl, gl, fl); cg.position.set(x, 0, z); Tb.add(cg); return cg;
    });
    // goods + ideas + relay actors
    S.goods = ['silk', 'paper', 'porcelain', 'glass', 'horse', 'wool'].map((n) => { const s = L.iconSprite(T, n, 1.0); Tb.add(s); return s; });
    S.ideas = ['paper', 'compass', 'book', 'notes', 'lantern', 'compass', 'book', 'paper'].map((n) => { const s = L.iconSprite(T, n, 0.7); Tb.add(s); return s; });
    // relay of traders passing the bundle on (A, small on the big map table)
    S.relay = RELAY.map((p, i) => {
      const c = P.A(T, 'trader', i % 2 ? 'robe' : 'man', i + 1, { height: 1.5 });
      c.position.set(mx(p[0]), 0.04, mz(p[1]) + 0.55); Tb.add(c); return c;
    });
    S.bundle = new THREE.Group();
    const bx = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.26, 0.26), K.mat(T, '#b07a40'));
    const bg = T.glow('#ffd27a', 1.2, 0.85);
    S.bundle.add(bx, bg); Tb.add(S.bundle);
    // Marco Polo: a rounded (B) Venetian traveller in a red robe, cloth cap and gold belt (no portrait likeness)
    S.marco = P.B(T, { height: 1.7, skin: P.SKIN[4], robe: '#8a2e32', top: '#8a2e32', wrap: '#2a2a3a', band: '#d8a838', belt: '#e0b040' });
    Tb.add(S.marco);
    S.poloBB = K.photoBillboard(T, S, 'polo', { height: 3.0, transparent: true });
    S.poloBB.position.set(mx(8), 0.04, mz(51));
    Tb.add(S.poloBB);
    S.atlasCard = K.photoCard3d(T, S, 'atlas', { width: 5.6, caption: 'ảnh thật · Bản đồ Catalan', anchor: 'bottom' });
    S.atlasCard.position.set(8.5, 0.04, 5.4);
    Tb.add(S.atlasCard);
    scene.add(Tb); S.table = Tb;

    // ---------------- silk workshop set
    const W = new THREE.Group();
    W.position.set(SK[0], 0, SK[2]);
    const bench = new THREE.Mesh(new THREE.PlaneGeometry(40, 24), new THREE.MeshStandardMaterial({ map: wood, roughness: 0.9 }));
    bench.rotation.x = -Math.PI / 2; bench.receiveShadow = true; W.add(bench);
    const drape = new THREE.Mesh(new THREE.PlaneGeometry(40, 14), new THREE.MeshStandardMaterial({ color: '#4a2a34', roughness: 1 }));
    drape.position.set(0, 7, -9); W.add(drape);
    S.leaf = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.8), new THREE.MeshStandardMaterial({ map: leafTex(T), roughness: 0.9, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide }));
    S.leaf.rotation.x = -Math.PI / 2; S.leaf.position.set(-3.2, 0.06, 1.5); S.leaf.receiveShadow = true; W.add(S.leaf);
    S.bites = Array.from({ length: 10 }, (_, i) => {
      const m = new THREE.Mesh(new THREE.CircleGeometry(0.2, 10), K.mat(T, '#4a2e1a', { flat: false }));
      m.rotation.x = -Math.PI / 2; m.position.set(-4.6 + i * 0.16, 0.075, 1.5 - 1.2 + (i % 2) * 0.1 + Math.sin(i) * 0.06); W.add(m); return m;
    });
    S.worm = Array.from({ length: 8 }, (_, i) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(i === 0 ? 0.3 : 0.27 - i * 0.008, 10, 8), K.mat(T, i === 0 ? '#e0d4b0' : '#f1e8cc', { flat: false })); m.castShadow = true; W.add(m); return m;
    });
    S.wormEye = [-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), K.mat(T, '#1a1208')); W.add(m); return m; });
    S.twig = new THREE.Group();
    const tw = K.mat(T, '#6a4a2a');
    const t1 = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.7, 6), tw); t1.position.set(0, 0.85, 0);
    const t2 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.1, 6), tw); t2.position.set(0.4, 1.4, 0); t2.rotation.z = -0.8;
    const t3 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.0, 6), tw); t3.position.set(-0.35, 1.45, 0); t3.rotation.z = 0.7;
    S.twig.add(t1, t2, t3); S.twig.position.set(0.3, 0, 0.8); W.add(S.twig);
    const cocTex = T.canvasTexture(256, 256, (c) => {
      c.fillStyle = '#f4efe2'; c.fillRect(0, 0, 256, 256);
      const r = T.rng('c10s01-cocoon');
      c.strokeStyle = 'rgba(190,175,140,0.55)'; c.lineWidth = 2;
      for (let i = 0; i < 90; i++) { const y = r() * 256; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(80, y + 24 * (r() - 0.5), 170, y - 24 * r(), 256, y + 14 * (r() - 0.5)); c.stroke(); }
    });
    S.cocoon = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), new THREE.MeshStandardMaterial({ map: cocTex, roughness: 0.7, emissive: '#2a2418' }));
    S.cocoon.scale.set(0.8, 1.15, 0.8); W.add(S.cocoon);
    S.cocGlow = T.glow('#fff0c8', 3.0, 0.0); W.add(S.cocGlow);
    S.thread = L.route(T, [[0.3, 1.5, 0.8], [1.0, 2.2, 1.2], [1.8, 1.4, 1.5], [2.5, 2.0, 1.2], [3.0, 1.6, 0.6]], { color: '#fff4d0', glow: '#fff0b0', radius: 0.03, segs: 90, headSize: 1.0 });
    W.add(S.thread, S.thread.userData.head);
    // loom
    S.loom = new THREE.Group();
    const lw = K.mat(T, '#7a5230');
    for (const x of [-1.5, 1.5]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.0, 0.2), lw); p.position.set(x, 1.5, 0); p.castShadow = true; S.loom.add(p); }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.2, 0.3), lw); beam.position.y = 3.0; S.loom.add(beam);
    const beam2 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.2, 0.3), lw); beam2.position.y = 0.5; S.loom.add(beam2);
    const warp = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 2.5), new THREE.MeshBasicMaterial({ map: T.canvasTexture(128, 128, (c) => { c.clearRect(0, 0, 128, 128); c.strokeStyle = 'rgba(240,220,190,0.8)'; c.lineWidth = 2; for (let i = 0; i < 24; i++) { c.beginPath(); c.moveTo(i * 5.5 + 4, 0); c.lineTo(i * 5.5 + 4, 128); c.stroke(); } }), transparent: true, side: THREE.DoubleSide }));
    warp.position.y = 1.75; S.loom.add(warp);
    const silkTex = T.canvasTexture(256, 128, (c) => {
      const g2 = c.createLinearGradient(0, 0, 256, 0); g2.addColorStop(0, '#c8365a'); g2.addColorStop(0.5, '#ee7a96'); g2.addColorStop(1, '#c8365a');
      c.fillStyle = g2; c.fillRect(0, 0, 256, 128);
      c.strokeStyle = 'rgba(255,235,200,0.35)'; c.lineWidth = 2; for (let i = 0; i < 20; i++) { c.beginPath(); c.moveTo(0, i * 6.4); c.lineTo(256, i * 6.4); c.stroke(); }
    });
    S.cloth = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 2.4), new THREE.MeshStandardMaterial({ map: silkTex, roughness: 0.35, side: THREE.DoubleSide, emissive: '#3a1020' }));
    S.loom.add(S.cloth);
    S.loom.position.set(3.4, 0, 0.2); W.add(S.loom);
    S.bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 1.8, 14), new THREE.MeshStandardMaterial({ map: silkTex, roughness: 0.3, emissive: '#3a1020' }));
    S.bolt.rotation.z = Math.PI / 2; S.bolt.castShadow = true; W.add(S.bolt);
    S.boltGlow = T.glow('#ffd0e0', 3.2, 0.7); W.add(S.boltGlow);
    S.camelS = K.cutout(T, S, 'camel', { length: 3.3, shadow: 0.8, maxPx: 768 });
    S.camelS.position.set(7.2, 0, 1.4); W.add(S.camelS);
    S.card = K.photoCard3d(T, S, 'silkworm', { width: 3.4, caption: 'ảnh thật · con tằm', anchor: 'bottom' });
    S.card.position.set(-6.4, 0.04, -0.8); W.add(S.card);
    S.shopLamp = new THREE.PointLight('#ffb870', 18, 24, 1.6); S.shopLamp.position.set(0, 6.5, 4); W.add(S.shopLamp);
    scene.add(W); S.silk = W;
    S.v3 = new THREE.Vector3();
  },

  init(S, g) {
    K.bindImages(S, g);
  },

  render3d(T, b, t, S) {
    const time = T.time;
    const inShop = b === 2 && t < CUE3[4];
    const inTable = b === 0 || (b === 2 && t >= CUE3[4]) || b === 3;
    S.desert.visible = b < 0 || b === 1;
    S.table.visible = inTable;
    S.silk.visible = inShop;
    K.setCam(T, camFor(b, t), time, b === 1 ? 0.12 : 0.18);
    const anchor = inTable ? TB : inShop ? SK : DESERT;
    K.applyAtmosphere(T, S.A, palFor(b, t), { anchor });

    // ---------------- desert: caravan
    if (b < 0 || b === 1) {
      const u = b === 1 ? t : 0;
      const x0 = b < 0 ? -34 + Math.min(t, 40) * 0.9 : leadX(u);
      const vel = b < 0 ? 0.9 : leadV(u);
      const hump = b === 1 ? sseg(t, CUE2[3], CUE2[3] + 1.8) : 0;
      S.camels.forEach((c, i) => {
        const x = x0 - CAM_GAP * i - (b < 0 ? 18 * (i % 2) : 0);
        c.position.set(x, hfD(x, 0), 0);
        K.poseCutout(c, { t: time + i * 0.31, facing: 'right', walk: vel > 0.05 ? { hz: 0.95, amp: 0.03 } : null, bob: { amp: 0.004, hz: 0.5 }, tint: '#ffe2b8', light: 0.95 });
        c.userData.pan.forEach((m, k) => { m.rotation.z = 0.05 * Math.sin(step(time, 12) * 2.2 + i + k); });
      });
      S.traders.forEach((c, i) => {
        const x = x0 - CAM_GAP * i - 1.9 + (i % 2) * 1.2 - (b < 0 ? 18 * (i % 2) : 0), z = 1.9 + (i % 2) * 0.6;
        const y = hfD(x, z);
        P.put(c, S.traderBlobs[i], x, y, z, Math.PI / 2);
        if (vel > 0.05) P.poseB(c, 'walk', 0, { phase: step(x / 1.25, 12) + i * 0.17 });
        else P.poseB(c, 'stand', step(time, 12), { phase: i * 0.37 });
        c.visible = true;
      });
      S.hump.position.set(CAM_X1 - 0.45, hfD(CAM_X1, 0) + 2.45, 0);
      void hump;
    }

    // ---------------- table set
    if (inTable) {
      const tt = b === 2 ? t - CUE3[4] : t;
      S.cities.forEach((m, i) => {
        const s = b === 0 ? L.popS(t, CITY[i].at, 0.5) : 1;
        m.scale.setScalar(Math.max(0.001, s)); m.visible = s > 0.001;
      });
      for (const [k, R] of Object.entries(S.routes)) {
        const st = RT_STYLE[k];
        if (b === 0) L.setRoute(R, K.sseg(t, st[2], st[3]));
        else { L.setRoute(R, 1, { head: false }); }
      }
      S.candles.forEach((cg, i) => { cg.children[1].material.opacity = 0.8 + 0.12 * Math.sin(time * 7 + i * 2); });
      // goods parade (b3 end) — resets: hidden elsewhere
      S.goods.forEach((s, i) => {
        const west = i < 3;
        const j = west ? i : i - 3;
        const k = b === 2 ? seg(tt, 0.3 + j * 0.45, 0.3 + j * 0.45 + 4.2) : 0;
        const R = west ? S.routes.north : S.routes.south;
        const p = L.routePoint(R, west ? k : 1 - k);
        s.position.set(p.x, 0.75 + 0.1 * Math.sin(time * 3 + i), p.z + (west ? -0.15 : 0.15));
        s.visible = b === 2 && k > 0.001 && k < 0.999;
        s.material.opacity = Math.min(1, k * 6, (1 - k) * 6);
      });
      // ideas (b4)
      S.ideas.forEach((s, i) => {
        const names = ['north', 'south', 'steppe', 'north', 'south', 'steppe', 'north', 'south'];
        const R = S.routes[names[i]];
        const k = b === 3 ? ((time * 0.045 + i * 0.13) % 1) : 0;
        const e = i % 2 ? 1 - k : k;
        const p = L.routePoint(R, e);
        s.position.set(p.x, 0.9 + 0.18 * Math.sin(time * 2 + i * 1.3), p.z - 0.2);
        const a = b === 3 ? clamp(sseg(t, 0.4 + i * 0.25, 1.4 + i * 0.25), 0, 1) * Math.min(1, k * 8, (1 - k) * 8) : 0;
        s.visible = a > 0.01; s.material.opacity = a;
      });
      // relay + bundle
      S.relay.forEach((c, i) => {
        c.visible = b === 3;
        const act = i === Math.floor(clamp((t - 1.2) / 1.6, 0, 2.99));
        P.poseB(c, act ? 'wave' : 'stand', step(time, 12), { phase: i * 0.4 });
        c.rotation.y = i % 2 ? -0.5 : 0.5;
      });
      {
        const h = clamp((t - 1.2) / 1.6, 0, 3), hi = Math.min(2, Math.floor(h)), hk = K.smooth(h - hi);
        const A0 = RELAY[hi], A1 = RELAY[Math.min(3, hi + 1)];
        const bxp = lerp(mx(A0[0]), mx(A1[0]), hk), bzp = lerp(mz(A0[1]), mz(A1[1]), hk) + 0.45;
        S.bundle.position.set(bxp, 0.95 + 0.4 * Math.sin(hk * Math.PI), bzp);
        S.bundle.visible = b === 3 && t > 1.0 && t < 7.8;
      }
      // Marco Polo walks east along the north road
      {
        const k = b === 3 ? seg(t, CUE4[1], 17.0) : 0;
        const lon = lerp(12, 108, k), lat = lerp(42, 34, k) + 3.2 * Math.sin(k * Math.PI);
        S.marco.position.set(mx(lon), 0.04, mz(lat) + 0.6);
        S.marco.visible = b === 3 && t >= CUE4[1] - 0.5;
        S.marco.rotation.y = Math.PI / 2 - 0.2;
        P.poseB(S.marco, 'walk', 0, { phase: step(k * 36, 12) });
        const e = b === 3 ? seg(t, CUE4[1] - 0.5, CUE4[1] + 0.4) : 0;
        S.marco.scale.setScalar(Math.max(0.01, e));
      }
      S.poloBB.visible = b === 3 && t >= CUE4[1] - 1;
      K.setPhotoAlpha(S.poloBB, b === 3 ? seg(t, CUE4[1] - 1, CUE4[1]) : 0);
      L.faceCam(S.poloBB, T.camera, TB);
      const ak = b === 3 ? L.popS(t, CUE4[2], 0.7) : 0;
      S.atlasCard.visible = ak > 0.001;
      S.atlasCard.scale.setScalar(Math.max(0.001, ak));
      S.atlasCard.rotation.set(0, -0.35, 0);
    }

    // ---------------- silk workshop
    if (inShop) {
      const e = t;
      // silk bolt: question mark stage (0.3-2.0), then it flies onto the camel (12.4-14.6)
      const qa = K.sseg(e, 0.2, 0.9) * (1 - K.sseg(e, CUE3[1], CUE3[1] + 0.6));
      const fly = L.inOut(seg(e, 12.4, 14.6));
      const boltOn = e >= 12.2;
      S.bolt.visible = qa > 0.01 || boltOn;
      S.boltGlow.visible = S.bolt.visible;
      if (!boltOn) {
        S.bolt.position.set(-0.4, 1.0 + 0.1 * Math.sin(time * 2), 1.8); S.bolt.rotation.set(0, 0.25, Math.PI / 2); S.bolt.scale.setScalar(Math.max(0.01, qa * 1.3));
        S.boltGlow.position.copy(S.bolt.position); S.boltGlow.material.opacity = 0.5 * qa;
      } else {
        const sx = 3.4, sy = 1.6, sz = 0.6, ex = 7.2 - 0.1, ey = 1.55, ez = 1.4;
        S.bolt.position.set(lerp(sx, ex, fly), lerp(sy, ey, fly) + 1.4 * Math.sin(fly * Math.PI), lerp(sz, ez, fly));
        S.bolt.rotation.set(0, 0, Math.PI / 2 + fly * 0.2); S.bolt.scale.setScalar(lerp(0.9, 0.7, fly));
        S.boltGlow.position.copy(S.bolt.position); S.boltGlow.material.opacity = 0.7 * (1 - 0.6 * fly);
      }
      // leaf, worm, bites
      const leafK = L.popS(e, CUE3[1], 0.5);
      S.leaf.scale.setScalar(Math.max(0.001, leafK)); S.leaf.visible = leafK > 0.001;
      const bitesN = Math.floor(clamp((e - 3.2) / 3.0, 0, 1) * 10);
      S.bites.forEach((m, i) => { m.visible = leafK > 0.5 && i < bitesN; });
      const wormOn = e >= CUE3[1] && e < 7.0;
      const stage = e < 5.6 ? 0 : e < 6.4 ? 1 : 2;
      const crawlX = -4.5 + clamp((e - 3.0) / 3.0, 0, 1) * 2.3 + 0.3 * Math.sin(step(time, 12) * 0.9);
      S.worm.forEach((m, i) => {
        const curl = stage * 0.5;
        const px = crawlX + i * 0.46 * (1 - curl * 0.55);
        const hop = 0.14 * Math.max(0, Math.sin(step(time, 12) * 3.2 - i * 0.7));
        m.position.set(px, 0.24 + hop + (stage > 0 ? 0.35 * curl * Math.sin(i * 0.9) : 0), 1.5 + 0.2 * Math.sin(i * 0.6));
        m.visible = wormOn;
        m.scale.setScalar(stage === 2 ? 1 - seg(e, 6.4, 7.0) * 0.9 : Math.max(0.01, L.popS(e, CUE3[1], 0.5)));
      });
      S.wormEye.forEach((m, i) => { m.position.set(S.worm[0].position.x - 0.22, S.worm[0].position.y + 0.1, S.worm[0].position.z + (i ? 0.12 : -0.12)); m.visible = wormOn; });
      S.twig.visible = e >= 5.0;
      const cocK = L.popS(e, 5.6, 1.4) * (1 - 0.1 * seg(e, 7.2, 8.0));
      S.cocoon.visible = e >= 5.6;
      S.cocoon.position.set(0.3, 1.55, 0.8);
      S.cocoon.scale.set(0.8 * Math.max(0.01, cocK), 1.15 * Math.max(0.01, cocK), 0.8 * Math.max(0.01, cocK));
      S.cocoon.rotation.y = e > 6.2 && e < 8.2 ? step(time, 12) * 6 : 0.4;
      S.cocGlow.position.set(0.3, 1.55, 0.8);
      S.cocGlow.material.opacity = 0.55 * K.win(e, 7.4, 9.2, 0.5);
      S.cocGlow.visible = S.cocGlow.material.opacity > 0.01;
      L.setRoute(S.thread, K.sseg(e, 8.0, 9.8), { head: e < 10.4 });
      // loom: warp threads + cloth grows
      const loomK = L.popS(e, 8.8, 0.8);
      S.loom.scale.setScalar(Math.max(0.001, loomK)); S.loom.visible = loomK > 0.001;
      const wk = K.sseg(e, 9.8, 12.3);
      S.cloth.scale.set(1, Math.max(0.01, wk * 0.95), 1);
      S.cloth.position.set(0, 3.0 - 1.2 * Math.max(0.01, wk * 0.95), 0.03);
      S.cloth.visible = wk > 0.01;
      // camel + card
      const camK = L.popS(e, 11.6, 0.7);
      S.camelS.visible = camK > 0.001;
      S.camelS.scale.setScalar(Math.max(0.001, camK));
      K.poseCutout(S.camelS, { t: time, facing: 'left', bob: { amp: 0.005, hz: 0.5 }, tint: '#ffe2b8', light: 0.95 });
      const cardK = L.popS(e, CUE3[1] + 0.4, 0.6);
      S.card.visible = cardK > 0.001;
      S.card.scale.setScalar(Math.max(0.001, cardK));
      S.card.rotation.set(0, 0.45, 0);
    }
  },

  render(g, b, t, S) {
    const T3 = g.three;
    if (b < 0) {
      g.text.era('Con đường tơ lụa', g.p(t, 0.3, 1.5), { sub: 'khoảng 2.000 năm trước' });
      K.motes(g, 'c10s01-intro', '#ffe2b0', 34, 0.3);
      return;
    }
    if (b === 0) {
      const mpin = (lon, lat) => at(TB, [mx(lon), 0.5, mz(lat)]);
      K.pin(g, 'Trung Quốc', mpin(108, 34), 130, { alpha: g.p(t, 4.9, 5.9) * (1 - g.p(t, 15.2, 16)), size: 36, border: '#ffcf6a' });
      K.pin(g, 'biển Địa Trung Hải', mpin(20, 35.5), 120, { alpha: g.p(t, 5.2, 6.2) * (1 - g.p(t, 15.2, 16)), size: 34, border: '#8fd8ff' });
      K.chip(g, 'hơn 6.000 km', 960, 740, { size: 40, icon: '↔', alpha: g.p(t, CUE1[2], CUE1[2] + 0.9), border: '#ffb347' });
      const nm = g.p(t, CUE1[3], CUE1[3] + 1.4);
      if (nm > 0) {
        g.fx.glow(960, 190, 420, '#ffcf8a', 0.3 * nm);
        g.text.label('Con đường tơ lụa', 960, 200 - 12 * (1 - nm), { size: 88, color: '#fff0c6', alpha: nm });
        g.text.label('tên gọi mới có khoảng 150 năm nay', 960, 274, { size: 32, color: '#ffe0a8', alpha: g.p(t, CUE1[3] + 1.2, CUE1[3] + 2.2) });
      }
      g.text.era('Khoảng 2.000 năm trước', g.p(t, 0.2, 1) * (1 - g.p(t, 4.2, 5)), { sub: 'những thành phố đã mọc lên' });
      return;
    }
    if (b === 1) {
      g.text.era('Hoàng hôn trên sa mạc', g.p(t, 0.3, 1.3) * (1 - g.p(t, 5, 6)), { sub: 'lạc đà hai bướu chở hàng đi xa' });
      K.chip(g, 'đi nhiều ngày, uống rất ít nước', 640, 250, { size: 36, icon: '💧', alpha: g.p(t, CUE2[2], CUE2[2] + 0.8) * (1 - g.p(t, CUE2[3] + 0.4, CUE2[3] + 1.4)), border: '#8fd8ff' });
      const hp = T3 ? K.pinXY(g, S.hump.position) : null;
      const q = g.p(t, CUE2[3] + 0.5, CUE2[3] + 1.3, 'outBack');
      if (hp && hp.visible && q > 0) {
        const flip = g.p(t, CUE2[4], CUE2[4] + 0.6);
        const ctx = g.ctx;
        const hx = hp.x, hy = hp.y - 70 - 6 * Math.sin(g.time * 3);
        ctx.save();
        ctx.translate(hx, hy);
        ctx.scale(Math.max(0.05, Math.abs(Math.cos(flip * Math.PI))) * q * 1.5, q * 1.5);
        if (flip < 0.5) {
          ctx.fillStyle = '#fff3d0'; ctx.strokeStyle = '#8a4a10'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.arc(0, 0, 34, 0, TAU); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#8a4a10'; ctx.font = '800 52px "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', 0, 3);
        } else {
          ctx.fillStyle = '#ffe9a0'; ctx.strokeStyle = '#b7861c'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(0, -42); ctx.bezierCurveTo(30, -6, 34, 6, 28, 18); ctx.bezierCurveTo(20, 40, -20, 40, -28, 18); ctx.bezierCurveTo(-34, 6, -30, -6, 0, -42); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.ellipse(-10, 10, 5, 10, 0.4, 0, TAU); ctx.fill();
        }
        ctx.restore();
        if (flip > 0.5) g.fx.glow(hx, hy, 150, '#ffe08a', 0.4 * g.p(t, CUE2[4] + 0.3, CUE2[4] + 1));
      }
      g.text.label('bướu chứa mỡ để dành làm năng lượng', 960, 120, { size: 42, color: '#fff0c6', alpha: g.p(t, CUE2[4] + 1.2, CUE2[4] + 2.2), box: true });
      g.text.factCard('Em có biết không?', ['Bướu lạc đà chứa mỡ, không phải nước!'], g.p(t, CUE2[3] + 0.2, CUE2[3] + 1.0) * (1 - g.p(t, 17.6, 18.4)), { x: 100, y: 200, w: 600, icon: '✨' });
      K.motes(g, 'c10s01-dust', '#ffd9a0', 36, 0.3);
      return;
    }
    if (b === 2) {
      if (t < CUE3[4]) {
        const qa = g.p(t, 0.4, 1.2) * (1 - g.p(t, CUE3[1], CUE3[1] + 0.6));
        if (qa > 0) g.text.label('?', 960, 330 + Math.sin(g.time * 3) * 8, { size: 150, color: '#ffe9a8', alpha: qa });
        K.pin(g, 'lá dâu', at(SK, [-3.2, 0.3, 1.5]), 150, { alpha: win(t, 3.2, 9.0), size: 30, icon: '🍃', border: '#9fe08a' });
        K.pin(g, 'kén tằm', at(SK, [0.3, 2.1, 0.8]), 80, { alpha: win(t, 6.2, 9.8), size: 30, border: '#fff0c8' });
        K.pin(g, 'một sợi tơ dài hàng trăm mét', at(SK, [1.8, 1.7, 1.5]), 160, { alpha: win(t, 8.6, 12.2), size: 28, border: '#fff0b0' });
        K.pin(g, 'khung dệt', at(SK, [3.4, 3.2, 0.2]), 60, { alpha: win(t, 10.0, 14.0), size: 30, border: '#c8a070' });
        K.pin(g, 'lụa óng ánh', at(SK, [7.0, 2.4, 1.4]), 70, { alpha: win(t, 13.8, 16.0), size: 30, border: '#ffd0e0' });
        K.motes(g, 'c10s01-silk', '#ffd9a0', 40, 0.4);
        K.dip(g, g.p(t, 15.7, 16.3));
      } else {
        const k = t - CUE3[4];
        K.dip(g, 1 - g.p(t, CUE3[4], CUE3[4] + 0.5));
        K.chip(g, '→ lụa, giấy, đồ sứ đi sang tây', 700, 250, { size: 34, alpha: g.p(k, 0.4, 1.2), border: '#ffd27a', align: 'center' });
        K.chip(g, '← thủy tinh, ngựa, len đi sang đông', 1300, 760, { size: 34, alpha: g.p(k, 1.2, 2.0), border: '#8fd8ff' });
      }
      g.text.era('Lụa óng ánh', g.p(t, 0.3, 1.2) * (1 - g.p(t, 3.2, 4.2)), { sub: 'từ lá dâu thành tấm vải' });
      return;
    }
    if (b === 3) {
      K.chip(g, 'ý tưởng cũng lên đường', 960, 160, { size: 36, icon: '✨', alpha: g.p(t, 0.5, 1.3) * (1 - g.p(t, 7.0, 7.8)), border: '#ffe08a' });
      K.chip(g, 'chuyền tay từng thương nhân', 960, 230, { size: 32, alpha: g.p(t, 2.2, 3.0) * (1 - g.p(t, 7.0, 7.8)), border: '#ffb347' });
      K.pin(g, 'Marco Polo', S.marco, 170, { alpha: g.p(t, CUE4[1], CUE4[1] + 0.8), size: 32, border: '#ffb0a0' });
      const yr = Math.round(lerp(1271, 1295, g.p(t, CUE4[1], 17.0, 'linear')));
      K.chip(g, `${yr} · gần 24 năm`, 960, 760, { size: 40, icon: '🗓️', alpha: g.p(t, CUE4[1] + 0.4, CUE4[1] + 1.2), border: '#ffd27a' });
      K.pin(g, 'ảnh bản đồ vẽ tay khoảng 650 năm trước', S.atlasCard, 330, { alpha: g.p(t, CUE4[2] + 0.5, CUE4[2] + 1.4), size: 28, border: '#b0c8ff', dx: -100 });
      g.text.era('Ý tưởng cũng lên đường', g.p(t, 0.2, 1) * (1 - g.p(t, 4, 5)), { sub: 'giấy, la bàn và chuyện kể' });
    }
  },
};
