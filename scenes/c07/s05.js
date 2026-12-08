/**
 * scenes/c07/s05.js — c07s05 "Rời châu Phi" (three.js, mode '3d', iteration 6).
 *
 * Role:      intro: a globe in the dark (ice-age coastlines: Sundaland, Sahul and Beringia are dry
 *            land, ice sheets in the north), Africa lit warm; b1 the camera closes in on East Africa,
 *            a warm "quê hương chung" glow pulses, a route grows into Arabia (plus a dimmer second way
 *            by Sinai), tokens hop along; a ground cut: a sapiens family walks a dry plain with baskets
 *            and walking sticks; b2 the route follows the coasts of South Asia to Southeast Asia, the
 *            dashed outline of today's coast fades in to show the lower sea, the "Việt Nam ngày nay"
 *            dot lights; a ground cut at low tide: people gather shellfish; b3 night: rafts with
 *            paddlers and a family cross a calm sea between dark islands under stars toward a tiny
 *            beach fire; then on the globe the route hops to Sahul; b4 routes grow into Europe and
 *            north-east over Siberia to the Beringia land bridge; a ground cut on a snowy plain: fur-clad
 *            walkers going east, two calm far mammoths (the REAL c06 woolly-mammoth museum-model
 *            cut-out); then the route runs down the Americas; b5 the globe turns with every route lit,
 *            ~800 small lights bloom on every continent except Antarctica, the sea rises back to
 *            today's coastline (shelf shell fades in), and a ring of varied faceless silhouettes holds
 *            hands in front (overlay); b6 engine recap montage.
 *            People (2026-10-26 A+B pass, AGENTS rule 43): 3D people from ./_people.js (B rounded hominins and sapiens, A glTF
 *            walkers at mid distance); no silhouette sprites on the 3D stage (the 2D overlay pictograms keep C.drawBody).
 * Inputs:    3D scene contract (js/core/three3d.js header); kit js/fx3d/ (K); chapter helpers ./_lib.js
 *            (C); narration content/narration/c07.json; image c06/woolly_mammoth (cut-out, rule D:
 *            the only real image that fits; the globe, routes and vignettes have none).
 * Outputs:   default export scene module.
 * Invariants: render3d/render pure functions of (b, t); route growth, sea level, light count and the
 *            camera are pure functions of (b, t); render3d never creates/disposes objects; figures and
 *            tokens step at 12 fps; labels at y <= ~820 and only on the globe side facing the camera.
 *            Facts (storyboard §3): dates hedged (60.000–70.000, ~50.000 or earlier, ~45.000, at least
 *            ~15.000), Việt Nam hedged without site names, all people one species — no races, no
 *            ranking, no flags. Child safety: calm sea, nobody in the water, mammoths far and calm.
 * Failure:   without WebGL the engine shows its friendly 2D frame; render() tolerates g.three = null.
 */
import * as K from '../../js/fx3d/index.js';
import * as C from './_lib.js';
import * as Pe from './_people.js';

const { TAU, clamp, lerp, seg, sseg, win, step } = K;

const DUR = [20, 21, 21, 22, 21, 23];
const R = 10;                     // globe radius (globe at the origin)
const PLAIN = [0, 0, 700];        // b1 ground cut
const COAST = [700, 0, 700];      // b2 ground cut
const SEA = [-700, 0, 700];       // b3 night crossing
const SNOW = [700, 0, -700];      // b4 Beringia plain

// ---------------------------------------------------------------------------------------
// geography (lon, lat degrees; ice-age land ~ 20.000 years ago, simplified)
// ---------------------------------------------------------------------------------------

const LAND = [
  // Africa
  [[-17, 21], [-17, 14], [-12, 7], [-8, 4], [0, 5], [9, 4], [9, -1], [12, -6], [13, -12], [12, -18], [15, -27], [18, -34], [20, -35], [26, -34], [33, -27], [35, -21], [40, -15], [40, -10], [39, -4], [42, 0], [48, 4], [51, 11], [43, 12], [38, 18], [35, 24], [33, 31], [25, 32], [20, 31], [11, 34], [10, 37], [2, 37], [-6, 36], [-10, 30], [-14, 26]],
  // Eurasia (Britain joined, dry Persian Gulf, Sundaland, Yellow Sea dry), ends at the date line (Beringia)
  [[-9, 43], [-9, 37], [-6, 36.2], [0, 38], [3, 42], [9, 44], [12, 42], [16, 38], [18, 40], [13, 45], [19, 42], [24, 37], [27, 37], [36, 36], [35, 32], [34, 29], [35, 28], [39, 21], [43, 13], [45, 13], [52, 16], [58, 20], [59, 23], [57, 25], [62, 25], [67, 24], [70, 21], [73, 16], [75, 10], [77, 8], [80, 6], [82, 8], [80, 15], [86, 20], [89, 22], [92, 21], [94, 17], [97, 16], [98, 10], [97, 6], [95, 5], [100, -2], [104, -6], [106, -8.5], [114, -9], [117, -8], [117, -4], [119, 1], [119, 7], [113, 9], [109, 12], [109, 16], [107, 19], [111, 20], [117, 23], [120, 26], [122, 30], [124, 34], [127, 37], [129, 35], [130, 40], [135, 44], [140, 48], [141, 52], [138, 55], [143, 59], [152, 59], [160, 61], [163, 60], [170, 60], [180, 62], [180, 72], [150, 75], [130, 73], [110, 77], [100, 79], [80, 74], [70, 72], [60, 70], [45, 68], [40, 66], [30, 70], [20, 70], [12, 66], [5, 62], [5, 58], [-2, 58.5], [-7, 58], [-9, 54], [-7, 50], [-2, 48.5], [-5, 48], [-1, 46], [-2, 44]],
  // North America incl. Alaska + Beringia from the date line
  [[-180, 72], [-180, 60], [-170, 58], [-165, 55], [-155, 57], [-150, 60], [-140, 59], [-133, 55], [-125, 49], [-124, 42], [-120, 34], [-115, 30], [-110, 23], [-105, 20], [-97, 16], [-92, 15], [-86, 12], [-83, 9], [-78, 8], [-77, 9], [-82, 10], [-84, 15], [-88, 16], [-87, 21], [-90, 21], [-97, 22], [-97, 27], [-90, 29], [-84, 30], [-82, 25], [-80, 27], [-81, 31], [-76, 35], [-70, 41], [-66, 44], [-60, 46], [-55, 50], [-60, 55], [-64, 60], [-78, 62], [-80, 70], [-90, 73], [-110, 75], [-125, 72], [-140, 70], [-156, 71], [-168, 69]],
  [[-50, 60], [-42, 60], [-20, 70], [-18, 80], [-35, 83], [-60, 82], [-70, 77], [-55, 68]],
  [[-77, 9], [-72, 12], [-62, 11], [-52, 5], [-50, 0], [-44, -2], [-35, -6], [-37, -12], [-39, -17], [-41, -22], [-48, -26], [-53, -34], [-57, -38], [-65, -42], [-66, -47], [-68, -52], [-73, -53], [-74, -48], [-73, -40], [-71, -30], [-70, -18], [-76, -14], [-81, -5], [-80, 0], [-78, 3]],
  // Sahul (Australia + New Guinea + Tasmania)
  [[114, -22], [115, -34], [118, -35], [123, -34], [130, -32], [135, -35], [138, -36], [141, -39], [146, -43], [149, -38], [151, -33], [153, -28], [153, -25], [146, -19], [145, -15], [143, -11], [143, -9], [147, -8], [150, -10.5], [151, -6], [145, -3], [138, -1], [131, -1], [133, -4], [137, -7], [137, -11], [130, -11], [126, -14], [122, -17]],
  [[130, 31], [131, 34], [136, 35], [140, 36], [141, 40], [142, 45], [140, 43], [139, 38], [135, 34], [130, 33]],
  [[120, -5], [123, 1], [125, 1], [121, -2], [122, -5]],
  [[116, -8.2], [123, -8.2], [123, -9], [116, -9]],
  [[124, -10], [127, -8], [127, -9], [124, -10.6]],
  [[120, 18], [122, 18], [126, 8], [124, 6], [121, 12]],
  [[44, -25], [47, -25], [50, -15], [49, -12], [44, -17]],
  [[172, -41], [175, -36], [178, -38], [171, -46], [167, -46]],
];
const SEAS = [[[28, 41], [41, 41], [41, 46], [34, 46], [28, 44]], [[47, 37], [54, 37], [53, 46], [47, 46]]];   // Black Sea, Caspian
const ICE = [
  [[-140, 60], [-100, 52], [-75, 44], [-60, 50], [-62, 62], [-80, 72], [-120, 74], [-140, 68]],
  [[-5, 56], [10, 54], [25, 55], [35, 62], [40, 68], [20, 71], [5, 64]],
];
// today's sea over the shelves (shown when the sea rises, b5) and today's islands cut back out of it
const SHELF = [
  [[96, 5], [100, 13], [103, 13], [105, 9], [109, 11], [110, 6], [116, 7], [119, 6], [118, -3], [117, -8.6], [106, -8.6], [104, -6], [99, 0]],
  [[105.5, 21.5], [108.5, 21.5], [110, 19], [107.5, 17.5], [106, 19]],
  [[118, 38], [122, 40.5], [126, 38], [127, 34], [125, 28], [121, 26], [120, 29], [122, 31], [120, 35]],
  [[48, 30], [51, 27], [56, 26.5], [56.5, 24.5], [52, 24], [50, 26]],
  [[130, -9], [137, -7.5], [141, -9], [142, -11], [141, -17], [136, -15], [135, -12], [131, -11]],
  [[144, -39], [148.5, -39.5], [148.5, -40.5], [144, -40.5]],
  [[-180, 58], [-165, 58], [-163, 68], [-180, 68]], [[173, 58], [180, 58], [180, 68], [176, 66]],
  [[2, 51], [5, 53.5], [8.5, 54], [8, 57.5], [5, 58.8], [0, 58.8], [-2, 56], [0, 53.5]], [[-5.5, 49], [1.5, 50.4], [1.6, 51.2], [-5.5, 50.6]],
  [[78.5, 8], [80.5, 10], [81, 8.5], [80, 6.5]],
];
const TODAY = [
  [[95, 5.5], [98, 4], [104, -2], [106, -6], [104, -5.8], [101, -3], [96, 2]],
  [[105, -6], [114, -7], [114.4, -8.5], [106, -7.5]],
  [[109, 2], [111, -3], [116, -4], [118.5, 1], [119, 5], [117, 7], [115, 5], [110, 2.5]],
  [[98.5, 8], [100.5, 6.5], [103.5, 1.4], [104.2, 1.6], [103, 5.5], [102, 6.3], [100.3, 7.5], [99.2, 10], [98.5, 9.5]],
  [[131, -1], [138, -1.5], [145, -4], [150.5, -10.5], [143, -9], [138, -8], [137, -5]],
  [[144.6, -40.7], [148.3, -40.9], [148, -43.2], [146, -43.6]],
  [[-5.5, 50], [1.5, 51], [1.7, 53], [0, 54], [-1.5, 57], [-3, 58.6], [-6, 58.4], [-5, 55], [-3, 54], [-4.5, 53], [-5, 51.6]],
  [[-10, 52], [-6, 52.2], [-6, 55], [-8, 55.3], [-10, 54]],
  [[79.8, 8], [81.8, 7], [81.2, 9.8], [80, 9.6]],
  [[108.6, 18.2], [111, 18.5], [110.5, 20], [109, 19.8]],
  [[120.2, 22.5], [121.8, 24.6], [121.6, 25.3], [120.1, 23.4]],
];

// routes (waypoints), with the beat/time window in which each grows
const ROUTES = [
  { pts: [[37, 6], [40, 11], [43, 13], [48, 16], [55, 20], [58, 23]], b: 0, t0: 2.2, t1: 7.6 },                                         // out of Africa via Arabia
  { pts: [[36, 8], [35, 18], [33.5, 28], [35, 32], [40, 34]], b: 0, t0: 3.2, t1: 8.0, dim: true },                                    // or via Sinai
  { pts: [[58, 23], [63, 25], [68, 23], [72, 19], [76, 10], [80, 9], [86, 20], [92, 21], [97, 16], [99, 8], [103, 3], [106, 9], [107, 15]], b: 1, t0: 1.0, t1: 8.5 },
  { pts: [[103, 3], [106, -4], [112, -7], [117, -8.6], [122, -9.2], [127, -9.6], [131, -12], [135, -20]], b: 2, t0: 13.0, t1: 18.0 },
  { pts: [[40, 34], [36, 37.5], [30, 40], [25, 43], [18, 46], [10, 48], [2, 47]], b: 3, t0: 0.6, t1: 4.2 },
  { pts: [[58, 23], [56, 32], [62, 39], [76, 45], [95, 50], [115, 56], [135, 62], [158, 66], [180, 66], [-170, 65], [-160, 64]], b: 3, t0: 4.4, t1: 9.4 },
  { pts: [[-160, 64], [-150, 61], [-136, 57], [-125, 48], [-118, 34], [-105, 22], [-90, 15], [-80, 8], [-76, 0], [-72, -15], [-70, -35], [-71, -50]], b: 3, t0: 15.0, t1: 20.5 },
];
const routeK = (i, b, t) => (b < ROUTES[i].b ? 0 : b > ROUTES[i].b ? 1 : sseg(t, ROUTES[i].t0, ROUTES[i].t1));
const seaRise = (b, t) => (b === 4 ? sseg(t, 9.8, 13.2) : 0);
const todayCoast = (b, t) => (b === 1 ? sseg(t, 5.0, 7.0) * (1 - sseg(t, 12.4, 13)) + (t > 18 ? sseg(t, 18.2, 19) : 0) : b === 3 ? win(t, 8.6, 15, 0.6) : 0);
const lightsK = (b, t) => (b === 4 ? (t < 5 ? step(seg(t, 1, 5), 4) * 0.25 : lerp(0.25, 1, sseg(t, 5, 9))) : 0);

/** World point (globe at the origin) of lon/lat (deg) at radius r — matches SphereGeometry UVs. */
function ll(lon, lat, r = R, out = null) {
  const phi = ((lon + 180) / 360) * TAU, th = ((90 - lat) / 180) * Math.PI;
  const x = -Math.cos(phi) * Math.sin(th) * r, y = Math.cos(th) * r, z = Math.sin(phi) * Math.sin(th) * r;
  if (out) { out.x = x; out.y = y; out.z = z; return out; }
  return { x, y, z };
}
const llA = (lon, lat, r = R) => { const v = ll(lon, lat, r); return [v.x, v.y, v.z]; };

// ---------------------------------------------------------------------------------------
// camera (pure): globe views are {lon, lat, dist}; ground cuts are ordinary poses
// ---------------------------------------------------------------------------------------

const G = (lon, lat, dist, f = 40) => ({ p: llA(lon, lat, dist), l: [0, 0, 0], f });
function lonMix(a, b, k) { let d = b - a; if (d > 180) d -= 360; if (d < -180) d += 360; return a + d * k; }
function gview(keys, t) {
  let i = 0;
  while (i < keys.length - 1 && t > keys[i + 1].t) i++;
  const A = keys[i], B = keys[Math.min(i + 1, keys.length - 1)];
  const k = B === A ? 0 : sseg(t, A.t, B.t);
  return G(lonMix(A.lon, B.lon, k), lerp(A.lat, B.lat, k), lerp(A.d, B.d, k));
}
const CUTS = { 0: [8.4, 12.6], 1: [12.8, 17.8], 2: [0, 12.6], 3: [9.8, 15.0] };   // b3: the family stays on the rafts while "cả gia đình ngồi trên bè" is said (review m21)
const inCut = (b, t) => !!CUTS[b] && t >= CUTS[b][0] && t < CUTS[b][1];
const off = (A, x, y, z) => [A[0] + x, A[1] + y, A[2] + z];

function camFor(b, t) {
  if (b < 0) return G(lerp(10, 22, seg(t, 0, 30)), 8, 34);
  if (b === 0) {
    if (inCut(b, t)) return K.dolly({ from: { p: off(PLAIN, -6, 1.8, 7), l: off(PLAIN, 0, 1.1, 0), f: 44 }, to: { p: off(PLAIN, -3, 1.7, 6), l: off(PLAIN, 2, 1.1, 0), f: 44 }, t0: 8.4, t1: 12.6 })(t);
    return gview([{ t: 0, lon: 22, lat: 8, d: 34 }, { t: 3.5, lon: 40, lat: 12, d: 25 }, { t: 8.4, lon: 44, lat: 16, d: 24 }, { t: 12.6, lon: 48, lat: 20, d: 26 }, { t: 20, lon: 52, lat: 22, d: 26 }], t);
  }
  if (b === 1) {
    if (inCut(b, t)) return K.dolly({ from: { p: off(COAST, -4, 2.0, 7), l: off(COAST, 1, 0.6, 0), f: 44 }, to: { p: off(COAST, -2.5, 1.8, 6), l: off(COAST, 1.5, 0.6, 0), f: 44 }, t0: 12.8, t1: 17.8 })(t);
    return gview([{ t: 0, lon: 55, lat: 20, d: 26 }, { t: 8.5, lon: 98, lat: 8, d: 23 }, { t: 12.8, lon: 105, lat: 6, d: 21 }, { t: 17.8, lon: 105, lat: 6, d: 21 }, { t: 21, lon: 108, lat: 4, d: 22 }], t);
  }
  if (b === 2) {
    if (inCut(b, t)) return K.dolly({ from: { p: off(SEA, -8, 2.4, 9), l: off(SEA, 2, 0.8, -2), f: 46 }, to: { p: off(SEA, -4, 2.0, 7), l: off(SEA, 6, 1.0, -3), f: 46 }, t0: 0, t1: 12.6 })(t);
    return gview([{ t: 12.6, lon: 112, lat: -2, d: 24 }, { t: 17.5, lon: 126, lat: -12, d: 24 }, { t: 21, lon: 128, lat: -14, d: 25 }], t);
  }
  if (b === 3) {
    if (inCut(b, t)) return K.dolly({ from: { p: off(SNOW, -9, 2.4, 10), l: off(SNOW, 2, 1.4, -4), f: 46 }, to: { p: off(SNOW, -5, 2.2, 9), l: off(SNOW, 5, 1.4, -4), f: 46 }, t0: 9.8, t1: 15 })(t);
    return gview([{ t: 0, lon: 25, lat: 42, d: 27 }, { t: 4.4, lon: 40, lat: 45, d: 28 }, { t: 9.4, lon: 175, lat: 60, d: 26 }, { t: 9.8, lon: 180, lat: 60, d: 25 }, { t: 15, lon: -150, lat: 50, d: 30 }, { t: 20.5, lon: -95, lat: 15, d: 33 }, { t: 22, lon: -92, lat: 12, d: 33 }], t);
  }
  if (b === 4) return gview([{ t: 0, lon: -60, lat: 15, d: 34 }, { t: 9, lon: 30, lat: 15, d: 34 }, { t: 15, lon: 75, lat: 12, d: 36 }, { t: 21, lon: 85, lat: 10, d: 36 }], t);
  return G(30, 10, 34);
}
const setOf = (b, t) => (!inCut(b, t) ? 'globe' : b === 0 ? 'plain' : b === 1 ? 'coast' : b === 2 ? 'sea' : 'snow');
/** Is lon/lat on the camera side of the globe? Pure (uses the pure camera pose). */
function facing(pose, lon, lat) {
  const v = ll(lon, lat, 1);
  const p = pose.p, n = Math.hypot(p[0], p[1], p[2]) || 1;
  return (v.x * p[0] + v.y * p[1] + v.z * p[2]) / n > 0.25;
}

const PAL = {
  space: C.pal('space', { exposure: 1.15, hemiI: 0.55, keyI: 2.8, stars: 1 }),
  dry: C.pal('golden', { density: 0.006, exposure: 1.15, sunDir: [0.8, 0.2, -0.6] }),
  coast: C.pal('day', { density: 0.006, exposure: 1.05, mid: '#e8d8c0', fog: '#b8c8c8', sunDir: [0.4, 0.4, -1], sunAmt: 0.5 }),
  nightSea: C.pal('night', { density: 0.006, exposure: 1.65, hemiI: 1.3, keyI: 1.2, stars: 1 }),
  snow: C.pal('ice-age', { density: 0.012, exposure: 1.0, hemiI: 1.1 }),
};

// ---------------------------------------------------------------------------------------
// builders
// ---------------------------------------------------------------------------------------

const X = (lon, W) => ((lon + 180) / 360) * W;
const Y = (lat, H) => ((90 - lat) / 180) * H;
function polyPath(c, poly, W, H) { c.beginPath(); poly.forEach(([lo, la], i) => (i ? c.lineTo(X(lo, W), Y(la, H)) : c.moveTo(X(lo, W), Y(la, H)))); c.closePath(); }
function inPoly(lon, lat, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function buildGlobe(T, S) {
  const { THREE } = T;
  const lo = T.quality < 0.75;
  const W = lo ? 1024 : 2048, H = W / 2;
  const g = new THREE.Group();
  const land = T.canvasTexture(W, H, (c) => {
    const gr = c.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#1e3a58'); gr.addColorStop(0.5, '#2a5478'); gr.addColorStop(1, '#1e3a58');
    c.fillStyle = gr; c.fillRect(0, 0, W, H);
    const r = T.rng('c07s05-sea');
    for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(150,200,230,${0.03 + r() * 0.04})`; c.fillRect(r() * W, r() * H, 2 + r() * 8, 1); }
    c.lineJoin = 'round';
    for (const p of LAND) { polyPath(c, p, W, H); c.fillStyle = '#c9a874'; c.fill(); c.strokeStyle = '#e8d2a0'; c.lineWidth = W / 900; c.stroke(); }
    for (let i = 0; i < 700; i++) { const lon = r() * 360 - 180, lat = r() * 140 - 70; if (LAND.some((p) => inPoly(lon, lat, p))) { c.fillStyle = `rgba(${r() < 0.5 ? '110,90,50' : '230,210,160'},0.25)`; c.beginPath(); c.arc(X(lon, W), Y(lat, H), W / 300 + r() * W / 200, 0, TAU); c.fill(); } }
    for (const p of SEAS) { const xs = p.map((q) => X(q[0], W)), ys = p.map((q) => Y(q[1], H)); const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); c.beginPath(); c.ellipse((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, 0, 0, TAU); c.fillStyle = '#2a5478'; c.fill(); }
    for (const p of ICE) { polyPath(c, p, W, H); c.fillStyle = 'rgba(240,246,252,0.82)'; c.fill(); }
    c.fillStyle = 'rgba(240,246,252,0.9)'; c.fillRect(0, Y(-66, H), W, H - Y(-66, H)); c.fillRect(0, 0, W, Y(82, H));
  });
  const segs = lo ? 40 : 64;
  S.globe = new THREE.Mesh(new THREE.SphereGeometry(R, segs, segs / 2), new THREE.MeshStandardMaterial({ map: land, roughness: 0.95, metalness: 0 }));
  g.add(S.globe);
  const shelf = T.canvasTexture(W, H, (c) => {
    c.clearRect(0, 0, W, H);
    c.fillStyle = '#2a5478';
    for (const p of SHELF) { polyPath(c, p, W, H); c.fill(); }
    c.globalCompositeOperation = 'destination-out';
    for (const p of TODAY) { polyPath(c, p, W, H); c.fill(); }
  });
  S.shelf = new THREE.Mesh(new THREE.SphereGeometry(R * 1.002, segs, segs / 2), new THREE.MeshStandardMaterial({ map: shelf, transparent: true, opacity: 0, roughness: 0.95, depthWrite: false }));
  g.add(S.shelf);
  const dash = T.canvasTexture(W, H, (c) => {
    c.clearRect(0, 0, W, H);
    c.strokeStyle = 'rgba(200,240,255,0.95)'; c.lineWidth = W / 700; c.setLineDash([W / 260, W / 360]);
    for (const p of TODAY) { polyPath(c, p, W, H); c.stroke(); }
    c.beginPath(); c.moveTo(X(-169, W), Y(66.5, H)); c.lineTo(X(-168, W), Y(64, H)); c.stroke();
  });
  S.dash = new THREE.Mesh(new THREE.SphereGeometry(R * 1.004, segs, segs / 2), new THREE.MeshBasicMaterial({ map: dash, transparent: true, opacity: 0, depthWrite: false }));
  g.add(S.dash);
  S.halo = T.glow('#7ab0ff', R * 2.9, 0.4);
  g.add(S.halo);
  // routes
  S.routes = ROUTES.map((Rt) => {
    const pts = [];
    for (let i = 0; i < Rt.pts.length - 1; i++) {
      const a = ll(Rt.pts[i][0], Rt.pts[i][1], 1), b = ll(Rt.pts[i + 1][0], Rt.pts[i + 1][1], 1);
      for (let k = 0; k < 8; k++) {
        const f = k / 8;
        const v = new THREE.Vector3(lerp(a.x, b.x, f), lerp(a.y, b.y, f), lerp(a.z, b.z, f)).normalize().multiplyScalar(R * 1.012);
        pts.push(v);
      }
    }
    const e = ll(Rt.pts[Rt.pts.length - 1][0], Rt.pts[Rt.pts.length - 1][1], R * 1.012);
    pts.push(new THREE.Vector3(e.x, e.y, e.z));
    const curve = new THREE.CatmullRomCurve3(pts);
    const n = pts.length * 4;
    const geo = new THREE.TubeGeometry(curve, n, Rt.dim ? 0.07 : 0.12, 5, false);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: Rt.dim ? '#d07838' : '#ff6a1a', transparent: true, opacity: Rt.dim ? 0.75 : 1 }));
    m.userData = { curve, n };
    g.add(m);
    const head = T.glow('#fff0b0', 1.4, 1);
    g.add(head);
    m.userData.head = head;
    m.userData.tokens = [0, 1, 2].map(() => { const s = T.glow('#ffe0a0', 0.5, 0.95); g.add(s); return s; });
    return m;
  });
  S.home = T.glow('#ffb060', 4, 0.8);
  S.home.position.copy(ll(36, 5, R * 1.02));
  S.vn = T.glow('#ffe080', 1.6, 1);
  S.vn.position.copy(ll(106, 16, R * 1.02));
  S.beringia = T.glow('#cfe8ff', 3, 0.6);
  S.beringia.position.copy(ll(-178, 63, R * 1.02));
  g.add(S.home, S.vn, S.beringia);
  // lights on land (b5)
  const n = lo ? 400 : 800;
  const lp = new Float32Array(n * 3);
  const rr = T.rng('c07s05-lights');
  let k = 0;
  const landOnly = LAND.slice(0, 6);
  for (let i = 0; i < n * 30 && k < n; i++) {
    const lon = rr() * 360 - 180, lat = rr() * 140 - 58;
    if (!landOnly.some((p) => inPoly(lon, lat, p))) continue;
    if (ICE.some((p) => inPoly(lon, lat, p)) || lat > 72) continue;
    const v = ll(lon, lat, R * 1.01);
    lp[k * 3] = v.x; lp[k * 3 + 1] = v.y; lp[k * 3 + 2] = v.z;
    k++;
  }
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.BufferAttribute(lp, 3));
  const dot = T.canvasTexture(32, 32, (c) => { const gr = c.createRadialGradient(16, 16, 0, 16, 16, 15); gr.addColorStop(0, 'rgba(255,240,190,1)'); gr.addColorStop(0.4, 'rgba(255,190,90,0.7)'); gr.addColorStop(1, 'rgba(255,150,60,0)'); c.fillStyle = gr; c.fillRect(0, 0, 32, 32); });
  S.lights = new THREE.Points(lg, new THREE.PointsMaterial({ map: dot, size: 0.55, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  S.lightsN = k;
  g.add(S.lights);
  T.scene.add(g);
  S.globeSet = g;
}

function buildPlain(T, S) {
  const { THREE } = T;
  const g = new THREE.Group();
  g.position.set(PLAIN[0], PLAIN[1], PLAIN[2]);
  const hf = (x, z) => 0.8 * K.vnoise(x / 14, z / 14) - 0.3 + 3 * K.smooth((-z - 20) / 30);
  g.add(K.terrain(T, { w: 300, d: 300, nx: 50, nz: 50, hf, col: (x, z) => { const n = K.vnoise(x / 7, z / 7); return [lerp(0.72, 0.6, n), lerp(0.58, 0.5, n), lerp(0.38, 0.32, n)]; } }));
  g.add(C.acacias(T, { seed: 'c07s05-plain-acacia', n: 22, area: [-80, -100, 80, -10], hf }));
  g.add(C.grass(T, { seed: 'c07s05-plain-grass', n: 300, area: [-20, -10, 20, 8], hf, color: '#b8a050' }));
  S.walkers = [
    Pe.person(T, 'sapiens', [{ p: 'staff', ph: 0.25, hold: 'staff' }, { p: 'staff', ph: 0.75, hold: 'staff' }], 1.72, { i: 0 }),
    Pe.person(T, 'sapiens', [{ p: 'basket', ph: 0.25, head: 'basket' }, { p: 'basket', ph: 0.75, head: 'basket' }], 1.66, { i: 1 }),
    Pe.person(T, 'sapiens', [{ p: 'walk', ph: 0.25 }, { p: 'walk', ph: 0.75 }], 1.15, { kid: true, i: 2 }),
    Pe.person(T, 'sapiens', [{ p: 'babyWalk', ph: 0.25, baby: true }, { p: 'babyWalk', ph: 0.75, baby: true }], 1.68, { i: 3 }),
  ];
  S.walkers.forEach((s) => g.add(s));
  S.plainHF = hf;
  T.scene.add(g);
  S.plain = g;
}

function buildCoast(T, S) {
  const { THREE } = T;
  const g = new THREE.Group();
  g.position.set(COAST[0], COAST[1], COAST[2]);
  const hf = (x, z) => 0.06 * (z + 4) + 0.2 * K.vnoise(x / 5, z / 5) + 4 * K.smooth((z - 18) / 20);
  g.add(K.terrain(T, { w: 300, d: 300, nx: 50, nz: 50, hf, col: (x, z, y) => (y < 0.25 ? [0.56, 0.52, 0.44] : [0.82, 0.74, 0.58]) }));
  S.coastWater = K.waterPlane(T, { w: 400, d: 200, color: '#3a8a98', emissive: '#0c2428', repeat: [30, 15] });
  S.coastWater.position.set(0, 0, -103);
  g.add(S.coastWater);
  g.add(C.acacias(T, { seed: 'c07s05-coast-trees', n: 16, area: [-80, 20, 80, 90], hf, canopy: '#3a5a2a' }));
  g.add(C.cobbles(T, { seed: 'c07s05-shells', n: 140, area: [-10, -3, 10, 2], hf, color: '#e8dcc8', size: [0.05, 0.12] }));
  S.gatherers = [
    Pe.person(T, 'sapiens', [{ p: 'gather', ph: 0.2, holdL: 'basket' }, { p: 'gather', ph: 0.7, holdL: 'basket' }], 1.7, { i: 0 }),
    Pe.person(T, 'sapiens', [{ p: 'gather', ph: 0.7, holdL: 'basket' }, { p: 'gather', ph: 0.2, holdL: 'basket' }], 1.66, { i: 1 }),
    Pe.person(T, 'sapiens', [{ p: 'childStone', ph: 0.2, hold: 'stone' }, { p: 'childStone', ph: 0.7, hold: 'stone' }], 1.15, { kid: true, i: 2 }),
  ];
  S.gatherers.forEach((s) => g.add(s));
  S.coastHF = hf;
  T.scene.add(g);
  S.coast = g;
}

const PADDLE = [{ p: 'paddle', ph: 0.2, holdL: 'paddle', want: [0, 0, -0.5] }, { p: 'paddle', ph: 0.7, holdL: 'paddle', want: [0, 0, -0.5] }];
const PADDLE_B = [PADDLE[1], PADDLE[0]];
function buildSea(T, S) {
  const { THREE } = T;
  const g = new THREE.Group();
  g.position.set(SEA[0], SEA[1], SEA[2]);
  S.waves = K.waveSurface(T, { w: 260, d: 160, nx: 40, nz: 24, color: '#1e4a5a', opacity: 0.95 });
  g.add(S.waves);
  const isl = K.mat(T, '#1a1e24');
  [[60, -60, 30, 9], [-60, -80, 26, 7], [24, -18, 9, 2.6]].forEach(([x, z, r, h]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 8, 0, TAU, 0, Math.PI / 2), isl);
    m.scale.y = h / r; m.position.set(x, -0.3, z); g.add(m);
  });
  S.islandFire = C.campfire(T, { seed: 'c07s05-isfire', ring: 0.4, stones: 5, embers: 30 });
  S.islandFire.position.set(18, 0.4, -14);
  S.islandFire.scale.setScalar(1.6);
  g.add(S.islandFire);
  const mkRaft = (riders) => {
    const r = new THREE.Group();
    const wood = K.mat(T, '#5a4028');
    for (let i = 0; i < 5; i++) { const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 3.2, 6), wood); lg.rotation.z = Math.PI / 2; lg.position.set(0, 0, -0.56 + i * 0.28); r.add(lg); }
    // riders are children of the SEA group (not of the tilting raft) and are placed on the logs every frame in render3d:
    // sprite anchors inside a moving, rotated Group drifted away from the raft (review M3)
    r.userData.riders = riders.map(([poses, size, x, z, kid], j) => { const s = Pe.person(T, 'sapiens', poses, size, { kid: !!kid, i: j, outline: false }); s.userData.seat = [x, z]; s.userData.kid = !!kid; s.userData.size = size; g.add(s); return s; });
    g.add(r);
    return r;
  };
  S.rafts = [
    mkRaft([[PADDLE, 1.6, -1.1, 0.42], [['sitLog', 'sitLog'], 1.55, 0.1, -0.12], [['sitLog', 'sitLogWarm'], 1.1, 0.75, 0.12, true], [PADDLE_B, 1.6, 1.25, 0.4]]),
    mkRaft([[PADDLE, 1.6, -0.9, 0.4], [PADDLE_B, 1.6, 0.9, 0.38]]),
  ];
  T.scene.add(g);
  S.sea = g;
}

function buildSnow(T, S) {
  const { THREE } = T;
  const g = new THREE.Group();
  g.position.set(SNOW[0], SNOW[1], SNOW[2]);
  const hf = (x, z) => 0.6 * K.vnoise(x / 12, z / 12) + 8 * K.smooth((-z - 30) / 40);
  g.add(K.terrain(T, { w: 320, d: 320, nx: 50, nz: 50, hf, col: (x, z) => { const n = K.vnoise(x / 5, z / 5); return [lerp(0.95, 0.86, n), lerp(0.96, 0.88, n), lerp(0.99, 0.94, n)]; } }));
  g.add(C.ranges(T, { seed: 'c07s05-snow-mtn', n: 7, x0: -180, dx: 55, z: -150, depth: 30, h: [26, 46], r: [30, 44], color: '#7a8496', snow: '#f4f8fb' }));
  S.mammoths = [0, 1].map(() => { const m = K.cutout(T, S, 'mammoth', { height: 3.3, shadow: true }); g.add(m); return m; });
  S.trekkers = [0, 1, 2, 3, 4].map((i) => { const s = Pe.person(T, 'sapiens', i === 3 ? [{ p: 'walk', ph: 0.25 }, { p: 'walk', ph: 0.75 }] : [{ p: 'staff', ph: 0.25, hold: 'staff' }, { p: 'staff', ph: 0.75, hold: 'staff' }], i === 3 ? 1.2 : 1.72, { kid: i === 3, i, outline: false }); g.add(s); return s; });
  S.snowHF = hf;
  T.scene.add(g);
  S.snow = g;
}

// ---------------------------------------------------------------------------------------
// per-frame helpers (pure)
// ---------------------------------------------------------------------------------------

const placeSprite = Pe.place;

function setRoutes(S, b, t) {
  S.routes.forEach((m, i) => {
    const k = routeK(i, b, t);
    const u = m.userData;
    const segs = Math.floor(k * u.n);
    m.visible = segs > 0;
    m.geometry.setDrawRange(0, segs * 5 * 6);
    const growing = k > 0 && k < 1;
    u.head.visible = growing;
    if (growing) u.curve.getPointAt(k, u.head.position);
    u.tokens.forEach((s, j) => {
      const tk = Math.max(0, k - 0.04 - j * 0.05);
      s.visible = growing && tk > 0;
      if (s.visible) u.curve.getPointAt(Math.floor(tk * 24) / 24, s.position);
    });
  });
}

// ---------------------------------------------------------------------------------------
// overlay (2D)
// ---------------------------------------------------------------------------------------

const RING = [
  { h: 150, hair: 'long' }, { h: 105, hair: 'curly', kid: true }, { h: 160, hair: 'short' }, { h: 140, hair: 'bun' },
  { h: 96, hair: 'short', kid: true }, { h: 155, hair: 'curly' }, { h: 136, hair: 'long' }, { h: 110, hair: 'bun', kid: true }, { h: 158, hair: 'short' },
];
function familyRing(g, a) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = clamp(a, 0, 1);
  const SP = 104, x0 = 960 - (RING.length - 1) * SP / 2, y = 800;
  ctx.strokeStyle = '#ffd9a0'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (let i = 0; i < RING.length - 1; i++) {      // joined hands
    const A = RING[i], B = RING[i + 1];
    ctx.beginPath(); ctx.moveTo(x0 + i * SP + A.h * 0.28, y - A.h * 0.42); ctx.lineTo(x0 + (i + 1) * SP - B.h * 0.28, y - B.h * 0.42); ctx.stroke();
  }
  RING.forEach((P, i) => {
    const x = x0 + i * SP;
    const pose = { ...C.BODY.stand, aL: -0.95, aR: 0.95, eL: 0.1, eR: -0.1, hair: P.hair, kid: P.kid, noTunic: true };
    C.drawBody(ctx, x, y, P.h, pose, 'sapiens', '#1c140e', '#ffd9a0');
  });
  ctx.restore();
}

// ---------------------------------------------------------------------------------------
// module
// ---------------------------------------------------------------------------------------

export default {
  id: 'c07s05',
  mode: '3d',
  images: { mammoth: 'c06/woolly_mammoth' },
  ambient: { name: 'wind', vol: 0.1 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Xem người xưa rời châu Phi', hotspot: { x: 960, y: 560 },
      sfx: [{ at: 0.3, name: 'wind', opts: { dur: 3, vol: 0.12 } }, { at: 2.0, name: 'sparkle', opts: { vol: 0.2 } }, { at: 3.0, name: 'whoosh', opts: { vol: 0.15 } }, ...[5.0, 5.6, 6.2, 6.8].map((at) => ({ at, name: 'pop', opts: { vol: 0.15 } })),
        ...[9.0, 9.6, 10.2, 10.8].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.1 } }))] },
    { id: 'b2', duration: DUR[1], hint: 'Xem đường đi dọc bờ biển', hotspot: { x: 1250, y: 520 },
      sfx: [{ at: 0.5, name: 'water', opts: { dur: 4, vol: 0.15 } }, { at: 2.0, name: 'whoosh', opts: { vol: 0.15 } }, { at: 11.0, name: 'chime', opts: { vol: 0.3 } }, { at: 14.0, name: 'splash', opts: { size: 'small', vol: 0.15 } },
        { at: 16.0, name: 'chirp', opts: { vol: 0.2 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Bấm để thấy bè vượt biển', hotspot: { x: 1350, y: 640 },
      sfx: [{ at: 0.5, name: 'water', opts: { dur: 11, vol: 0.15 } }, ...[2.0, 3.0, 4.0, 5.0, 7.0, 9.0].map((at) => ({ at, name: 'splash', opts: { size: 'small', vol: 0.12 } })), { at: 7.6, name: 'chime', opts: { vol: 0.3 } },
        { at: 12.4, name: 'whoosh', opts: { vol: 0.15 } }, { at: 15.2, name: 'sparkle', opts: { vol: 0.25 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Xem cầu đất băng sang châu Mỹ', hotspot: { x: 1100, y: 300 },
      sfx: [{ at: 1.0, name: 'whoosh', opts: { vol: 0.15 } }, { at: 9.8, name: 'wind', opts: { dur: 5, vol: 0.2 } }, ...[10.4, 11.0, 11.6, 12.2, 12.8].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.1 } })),
        { at: 8.8, name: 'chime', opts: { vol: 0.3 } }, { at: 15.2, name: 'whoosh', opts: { vol: 0.15 } }, { at: 19.0, name: 'sparkle', opts: { vol: 0.2 } }] },
    { id: 'b5', duration: DUR[4], hint: 'Xem cả Trái Đất sáng lên', hotspot: { x: 960, y: 520 },
      sfx: [{ at: 0.5, name: 'hum', opts: { vol: 0.12, dur: 5 } }, ...[3.0, 5.0, 7.0, 9.0].map((at) => ({ at, name: 'sparkle', opts: { vol: 0.2 } })), { at: 10.0, name: 'water', opts: { dur: 3, vol: 0.1 } },
        { at: 14.4, name: 'chime', opts: { pitch: 1.2, vol: 0.3 } }] },
    { id: 'b6', duration: DUR[5], hint: 'Xem lại cả chương nhỏ', hotspot: { x: 960, y: 420 }, recap: { title: 'Tóm tắt' },
      sfx: [...[1.0, 5.0, 8.6, 11.4, 13.0].map((at) => ({ at, name: 'chime', opts: { vol: 0.3 } })), { at: 15.0, name: 'whoosh', opts: { vol: 0.2 } }, { at: 21.8, name: 'sparkle', opts: { vol: 0.2 } }] },
  ],

  init3d(T, S) {
    S.A = K.atmosphere(T, { preset: 'space', shadows: false, stars: { n: 500, opacity: 0.9 }, starSeed: 'c07s05-stars' });
    buildGlobe(T, S);
    buildPlain(T, S);
    buildCoast(T, S);
    buildSea(T, S);
    buildSnow(T, S);
  },

  init(S, g) {
    K.bindImages(S, g);
  },

  render3d(T, b, t, S) {
    const time = T.time;
    const ts = step(t, 12);
    const set = setOf(b, t);
    S.globeSet.visible = set === 'globe';
    S.plain.visible = set === 'plain';
    S.coast.visible = set === 'coast';
    S.sea.visible = set === 'sea';
    S.snow.visible = set === 'snow';
    const pose = camFor(b, t);
    K.setCam(T, pose, time, set === 'globe' ? 0 : 0.08);
    const P = set === 'globe' ? PAL.space : set === 'plain' ? PAL.dry : set === 'coast' ? PAL.coast : set === 'sea' ? PAL.nightSea : PAL.snow;
    const anchor = set === 'plain' ? PLAIN : set === 'coast' ? COAST : set === 'sea' ? SEA : set === 'snow' ? SNOW : [0, 0, 0];
    K.applyAtmosphere(T, S.A, P, { anchor });
    if (set === 'globe') {
      // key light from the camera side (a little above-left), so the face we look at is lit
      const cp = T.camera.position;
      S.A.key.position.set(cp.x * 3 - cp.z * 0.8, cp.y * 3 + 20, cp.z * 3 + cp.x * 0.8);
      S.A.key.target.position.set(0, 0, 0);
      S.A.key.target.updateMatrixWorld();
      setRoutes(S, b, t);
      S.shelf.material.opacity = seaRise(b, t);
      S.shelf.visible = seaRise(b, t) > 0.01;
      const tc = todayCoast(b, t);
      S.dash.visible = tc > 0.01;
      S.dash.material.opacity = tc;
      S.home.visible = b <= 1 || b === 4;
      S.home.material.opacity = b === 0 ? 0.55 + 0.35 * Math.sin(t * 3) * sseg(t, 1.6, 2.6) + 0.1 : 0.55;
      const hs = b === 0 ? lerp(3, 5, sseg(t, 1.6, 3)) : 4;
      S.home.scale.set(hs, hs, 1);
      S.vn.visible = (b === 1 && t >= 10.8) || b > 1;
      S.vn.material.opacity = 0.75 + 0.25 * Math.sin(time * 3);
      S.beringia.visible = b === 3 && t >= 8.6;
      S.beringia.material.opacity = 0.5 + 0.3 * Math.sin(time * 2.5);
      const lk = lightsK(b, t);
      S.lights.visible = lk > 0;
      S.lights.geometry.setDrawRange(0, Math.floor(S.lightsN * lk));
      S.halo.material.opacity = 0.35;
    }
    if (set === 'plain') {
      const hf = S.plainHF;
      S.walkers.forEach((s, i) => {
        const x = lerp(-4 - i * 1.6, 4 - i * 1.6, seg(ts, 8.4, 12.6)), z = (i % 2) * 0.9 - 0.4;
        placeSprite(s, x, hf(x, z), z, Math.floor(ts * 4 + i) % 2, 1);
      });
    }
    if (set === 'coast') {
      K.setWater(S.coastWater, 0.02, time);
      const hf = S.coastHF;
      [[-1.5, -1.2], [1.6, -0.6], [0.2, 0.6]].forEach(([x, z], i) => placeSprite(S.gatherers[i], x, hf(x, z), z, Math.floor(ts * (i === 2 ? 1.2 : 2) + i) % 2, i ? -1 : 1));
    }
    if (set === 'sea') {
      K.setWaves(S.waves, time, { amp: 0.12, len: 10, speed: 0.6 });
      C.setFire(S.islandFire, time, 0.6, { lightI: 6 });
      S.rafts.forEach((r, i) => {
        r.position.set(lerp(-4 + i * 3, 4 + i * 3, seg(t, 0, 12.6)), 0.08 + 0.06 * Math.sin(time * 1.3 + i), -i * 3.2);
        r.rotation.set(0.03 * Math.sin(time * 1.1 + i), 0.15, 0.04 * Math.sin(time * 0.9 + i));
        r.userData.riders.forEach((s, j) => {
          // seated people (3D): the person's base y is the top of the logs (log top = raft y + 0.14); the raft yaw turns the seat offsets
          const [sx, sz] = s.userData.seat;
          const ry = r.rotation.y, cy = Math.cos(ry), sy = Math.sin(ry);
          placeSprite(s, r.position.x + sx * cy + sz * sy, r.position.y + 0.14, r.position.z - sx * sy + sz * cy, Math.floor(ts * 3 + j) % 2, { yaw: Math.PI / 2 + ry });
        });
      });
    }
    if (set === 'snow') {
      const hf = S.snowHF;
      S.trekkers.forEach((s, i) => {
        const x = lerp(-5 - i * 2.2, 3 - i * 2.2, seg(ts, 9.8, 15)), z = (i % 2) * 0.8;
        placeSprite(s, x, hf(x, z), z, Math.floor(ts * 4 + i) % 2, 1);
      });
      S.mammoths.forEach((m, i) => {
        const x = 16 + i * 9 + lerp(0, 1.5, seg(t, 9.8, 15)), z = -22 - i * 6;
        m.position.set(x, hf(x, z), z);
        K.poseCutout(m, { t, facing: 'left', walk: { hz: 0.8, amp: 0.01 }, light: 0.95 });
      });
    }
  },

  render(g, b, t, S) {
    const T3 = g.three;
    const pose = camFor(b, t);
    const set = setOf(b, t);
    const label = (txt, lon, lat, dy, o = {}) => { if (set === 'globe' && facing(pose, lon, lat)) K.pin(g, txt, ll(lon, lat, R * 1.02), dy, o); };
    if (b < 0) {
      g.text.era('Khoảng 70.000 đến 15.000 năm trước', g.p(t, 0.2, 1.4), { sub: 'Trái Đất thời băng hà' });
      label('châu Phi', 20, 5, 90, { size: 30, alpha: g.p(t, 1, 1.6), border: '#ffb060' });
      return;
    }
    if (!T3 && set === 'globe') return;
    if (b === 0) {
      g.text.era('Khoảng 70.000 đến 15.000 năm trước', g.p(t, 0.2, 1.2) * (1 - g.p(t, 3, 4)));
      if (set === 'globe') {
        label('quê hương chung', 36, 5, 120, { size: 30, alpha: win(t, 1.8, 8.4), border: '#ffb060' });
        K.chip(g, 'khoảng 60.000–70.000 năm trước', 960, 150, { size: 32, alpha: win(t, 0.6, 8.2), border: '#ffd27a' });
        K.chip(g, 'châu Phi → châu Á', 960, 230, { size: 30, alpha: win(t, 3.0, 8.2), border: '#ffd27a' });
        K.chip(g, 'có lẽ đường này, hoặc đường này', 1450, 790, { size: 26, alpha: win(t, 5.0, 8.2), border: '#e8b878' });
        K.chip(g, 'họ hàng Homo erectus đã đi từ rất lâu trước đó', 960, 150, { size: 28, alpha: g.p(t, 15.3, 16.0), border: '#c8b090' });
      } else {
        K.chip(g, 'theo thức ăn và nguồn nước', 960, 150, { size: 32, alpha: win(t, 9.0, 12.4), border: '#ffd27a' });
      }
      K.dip(g, Math.max(win(t, 8.0, 8.8, 0.4), win(t, 12.2, 13.0, 0.4)));
      return;
    }
    if (b === 1) {
      if (set === 'globe') {
        K.chip(g, 'đi dọc bờ biển', 960, 150, { size: 32, alpha: win(t, 0.6, 5.0), border: '#7ac8ff' });
        K.chip(g, 'biển thấp hơn, nhiều nơi là đất liền', 960, 150, { size: 30, alpha: win(t, 5.2, 12.4), border: '#7ac8ff' });
        K.chip(g, '- - - bờ biển ngày nay', 300, 790, { size: 24, alpha: Math.max(win(t, 5.4, 12.4), win(t, 18.2, 40)), border: '#c8f0ff' });
        label('Đông Nam Á', 112, 2, 150, { size: 28, alpha: win(t, 6.0, 12.4), border: '#ffd27a' });
        label('Việt Nam ngày nay', 106, 16, 90, { size: 30, alpha: win(t, 11.0, 12.6), border: '#ffe080' });
        if (t > 17.8) label('Việt Nam ngày nay', 106, 16, 90, { size: 30, alpha: g.p(t, 18, 18.6), border: '#ffe080' });
        K.chip(g, 'dấu vết người xưa trong nhiều hang động', 960, 150, { size: 30, alpha: g.p(t, 18.0, 18.6), border: '#ffd27a' });
      } else {
        K.chip(g, 'nhặt sò ốc lúc nước ròng', 960, 150, { size: 32, alpha: win(t, 13.2, 17.4), border: '#7ac8ff' });
      }
      K.dip(g, Math.max(win(t, 12.4, 13.2, 0.4), win(t, 17.4, 18.2, 0.4)));
      return;
    }
    if (b === 2) {
      if (set === 'sea') {
        K.chip(g, 'vượt biển bằng bè hoặc thuyền', 960, 150, { size: 32, alpha: win(t, 4.8, 12.0), border: '#7ac8ff' });
        K.chip(g, 'biển lặng, sao sáng', 960, 230, { size: 28, alpha: win(t, 7.4, 12.0), border: '#c8d8ff' });
      } else {
        label('châu Úc', 134, -24, 80, { size: 32, alpha: g.p(t, 14.4, 15.0), border: '#ffd27a' });
        K.chip(g, 'châu Úc · khoảng 50.000 năm trước, hoặc sớm hơn', 960, 150, { size: 30, alpha: g.p(t, 15.4, 16.1), border: '#ffd27a' });
        K.chip(g, 'không có đường đất đi suốt — phải vượt biển', 960, 790, { size: 26, alpha: win(t, 13.6, 40), border: '#7ac8ff' });
      }
      K.dip(g, Math.max(1 - g.p(t, 0, 0.6), win(t, 12.2, 13.0, 0.4)));
      return;
    }
    if (b === 3) {
      if (set === 'globe') {
        label('châu Âu · khoảng 45.000 năm trước', 10, 50, 90, { size: 28, alpha: win(t, 2.0, 7.0), border: '#ffd27a' });
        K.chip(g, 'đi về phía đông bắc, vào vùng rất lạnh', 960, 150, { size: 30, alpha: win(t, 4.6, 9.4), border: '#a8c8ff' });
        label('cầu đất Bering', -178, 63, 100, { size: 30, alpha: win(t, 8.6, 9.8), border: '#cfe8ff' });
        if (t > 15) label('cầu đất Bering', -170, 64, 80, { size: 26, alpha: g.p(t, 15.2, 15.8), border: '#cfe8ff' });
        K.chip(g, 'châu Mỹ · ít nhất khoảng 15.000 năm trước, có thể sớm hơn', 960, 150, { size: 28, alpha: g.p(t, 15.4, 16.1), border: '#ffd27a' });
      } else {
        K.chip(g, 'đi bộ qua dải đất nối châu Á và châu Mỹ', 960, 150, { size: 30, alpha: win(t, 10.2, 14.6), border: '#cfe8ff' });
      }
      K.dip(g, Math.max(win(t, 9.4, 10.2, 0.4), win(t, 14.6, 15.4, 0.4)));
      return;
    }
    if (b === 4) {
      K.chip(g, 'tới gần như mọi vùng đất', 960, 150, { size: 32, alpha: win(t, 1.0, 7.4), border: '#ffd27a' });
      K.chip(g, 'biển dâng về bờ ngày nay', 960, 150, { size: 30, alpha: win(t, 9.8, 13.4), border: '#7ac8ff' });
      K.chip(g, 'tất cả chúng ta: một loài, Homo sapiens', 960, 150, { size: 34, alpha: g.p(t, 13.6, 14.4), border: '#ffd27a' });
      familyRing(g, g.p(t, 14.2, 15.4));
    }
  },
};
