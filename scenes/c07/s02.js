/**
 * scenes/c07/s02.js — c07s02 "Công cụ đá" (three.js, mode '3d', iteration 6).
 *
 * Role:      intro: morning mist over a turquoise lake shore (Turkana look), pebbles glinting;
 *            b1 close-up on a flat work rock: faceless hands strike a hammerstone on a cobble three
 *            times (stop-motion), a flake flies off at each strike and lands, the broken edge glints;
 *            then the REAL photo of a pebble chopper (overlay card) and a safety chip; b2 the camera
 *            pulls back: a small group (habilis type) cuts reeds, scrapes bark off a digging stick,
 *            cracks nuts on an anvil stone while a young one copies; the REAL Homo habilis museum
 *            reconstruction as a small card; b3 a line of tall Homo erectus silhouettes walks far
 *            across the savanna toward the shore (camera tracking), the REAL Turkana Boy
 *            reconstruction card and a projected 1,6 m height bar; b4 close-up: the hands shape a
 *            hand axe — ten strikes on both faces, flakes come off, the rough blank becomes a
 *            symmetric teardrop, the camera orbits 90°; the REAL hand-axe photo card; b5 golden
 *            sunset: an older and a younger erectus sit at the rock, the young one's first try breaks
 *            wrong, the second works, the elder nods; finished hand axes glint in a row; b6 engine
 *            recap montage.
 *            People (2026-10-26 A+B pass, AGENTS rule 43): 3D people from ./_people.js (B rounded hominins and sapiens, A glTF
 *            walkers at mid distance); no silhouette sprites on the 3D stage (the 2D overlay pictograms keep C.drawBody).
 * Inputs:    3D scene contract (js/core/three3d.js header); kit js/fx3d/ (K); chapter helpers
 *            ./_lib.js (C); narration content/narration/c07.json; images c07/oldowan_chopper,
 *            c07/homo_habilis, c07/turkana_boy, c07/hand_axe (overlay cards).
 * Outputs:   default export scene module.
 * Invariants: render3d/render pure functions of (b, t); render3d resets everything it animates and
 *            never creates/disposes objects; strikes and figures step at 12 fps; labels at y <= ~820.
 *            Child safety (storyboard §4): tools cut plants, wood and nuts only (no meat, no animal),
 *            nothing is raised toward anyone, a safety chip says sharp stones are only to look at.
 *            Facts: oldest known stone tools ~3,3 triệu năm (maker unknown), Homo habilis hedged,
 *            Homo erectus not "the first to stand upright".
 * Failure:   without WebGL the engine shows its friendly 2D frame; render() tolerates g.three = null.
 */
import * as K from '../../js/fx3d/index.js';
import * as C from './_lib.js';
import * as Pe from './_people.js';

const { TAU, clamp, lerp, seg, sseg, win, step } = K;

const DUR = [21, 21, 21, 23, 21, 23];
const WR = [0, 0, 3];            // the work rock (top centre at y = TOP)

// ---------------------------------------------------------------------------------------
// land (pure)
// ---------------------------------------------------------------------------------------

function hf(x, z) {
  const n = 0.25 * K.vnoise(x / 7, z / 7);
  if (z < -2) return -0.35 - 0.08 * (-z - 2) + n * 0.4;
  const beach = 0.07 * (z + 2);
  const plateau = 0.9 + 0.6 * K.vnoise(x / 20, z / 20);
  return Math.min(beach, plateau) + n + 0.6 * K.smooth((x - 50) / 30);
}
function groundCol(x, z, y) {
  if (z < -1.5) return [0.36, 0.34, 0.28];
  if (z < 5) { const n = K.vnoise(x / 3, z / 3); return [lerp(0.55, 0.47, n), lerp(0.5, 0.43, n), lerp(0.42, 0.36, n)]; }
  const n = K.vnoise(x / 9, z / 9);
  return [lerp(0.66, 0.52, n), lerp(0.56, 0.48, n), lerp(0.34, 0.28, n)];
}
const TOP = hf(WR[0], WR[2]) + 0.48;
const off = (A, x, y, z) => [A[0] + x, A[1] + y, A[2] + z];

// ---------------------------------------------------------------------------------------
// knapping (pure): b1 three strikes on a cobble, b4 ten strikes on a hand-axe blank
// ---------------------------------------------------------------------------------------

const CORE = [WR[0] - 0.08, TOP + 0.07, WR[2] + 0.02];
const AXE = [WR[0] - 0.02, TOP + 0.02, WR[2] + 0.02];
const S1 = [3.6, 5.6, 7.6];
const S4 = [1.6, 2.4, 3.2, 4.0, 4.8, 5.6, 6.4, 7.2, 8.0, 8.8];
const S5 = [4.0, 5.6, 7.3, 9.4, 10.6];        // b5 young one's strikes (7.3 = wrong break)

/** Hammer height 0..1 (1 = raised) for strike times S: stepped 3 frames down onto each strike. */
function hammerK(S, t) {
  const ts = step(t, 12);
  for (const s of S) {
    if (ts >= s - 0.45 && ts < s) return Math.floor((1 - (ts - (s - 0.45)) / 0.45) * 3) / 3;
    if (ts >= s && ts < s + 0.25) return 0;
  }
  return 1;
}
const strikes = (S, t) => S.filter((s) => step(t, 12) >= s).length;
/** Flake flight: 0 attached, 0..1 flying, 1 landed. */
const flakeK = (s, t) => (t < s ? 0 : seg(t, s, s + 0.5));

// b1 flakes: start on the cobble's right face, land to the right on the rock
const F1 = [[[0.08, 0.05, 0.05], [0.42, -0.04, 0.22]], [[0.07, 0.1, -0.03], [0.5, -0.04, -0.12]], [[0.09, 0.0, 0.1], [0.34, -0.04, 0.32]]];
// b4 flakes: alternate faces (z +-), around the outline of the blank
const F4 = S4.map((s, i) => {
  const a = -0.9 + (i % 5) * 0.45, face = i % 2 ? -1 : 1;
  const st = [Math.sin(a) * 0.07, 0.12 + Math.cos(a) * 0.11, face * 0.045];
  const land = [0.25 + (i % 5) * 0.08, -0.005, (i < 5 ? 0.18 : -0.16) + (i % 2) * 0.05];
  return [st, land];
});

// ---------------------------------------------------------------------------------------
// figures (pure)
// ---------------------------------------------------------------------------------------

const GROUP = [ // b2 habilis vignettes, left to right
  { x: -7.5, z: 0.3, kind: 'cut' }, { x: -3.6, z: 1.6, kind: 'scrape' }, { x: 1.6, z: 2.3, kind: 'crack' }, { x: 3.1, z: 2.9, kind: 'kid' },
];
const WALKERS = [0, 1, 2, 3, 4];
function walkerPos(i, t) {
  const ts = step(t, 12);
  const k = seg(ts, 0, 16.5);
  const x = lerp(58 + i * 3.2, 6 + i * 2.4, k), z = lerp(14 + (i % 2) * 1.4, 6 + (i % 2) * 1.2, k);
  return { x, z, y: hf(x, z), moving: ts < 16.5 };
}
const lead = (t) => walkerPos(0, t);

// ---------------------------------------------------------------------------------------
// camera + palette
// ---------------------------------------------------------------------------------------

const CLOSE = { p: off(WR, 0.05, TOP + 0.62, 1.25), l: off(WR, 0.05, TOP + 0.08, 0), f: 40 };
function camFor(b, t) {
  if (b < 0) return { p: [-15, 1.3, 6.5], l: [4, 0.2, -3], f: 44 };
  if (b === 0) return K.mixPose({ p: off(WR, -0.2, TOP + 0.75, 1.5), l: off(WR, 0, TOP + 0.05, 0), f: 40 }, CLOSE, sseg(t, 0, 6));
  if (b === 1) return K.mixPose(CLOSE, { p: [-2.4, 2.2, 10.8], l: [-2.4, 0.8, 1.0], f: 48 }, sseg(t, 0, 3.4));
  if (b === 2) {
    const L = lead(t);
    const track = { p: [L.x + 3.5, L.y + 2.6, L.z + 9.5], l: [L.x - 2.5, L.y + 1.1, L.z - 1], f: 44 };
    const wide = { p: [70, 9, 30], l: [52, 1.5, 10], f: 46 };
    return K.mixPose(wide, track, sseg(t, 0, 4));
  }
  if (b === 3) {
    const a = lerp(-0.25, 0.75, sseg(t, 9.8, 12.8)) - 0.75 * sseg(t, 13.5, 16);
    const r = 1.0;
    return { p: [AXE[0] + Math.sin(a) * r, TOP + 0.42, AXE[2] + Math.cos(a) * r], l: [AXE[0], TOP + 0.12, AXE[2]], f: 38 };
  }
  if (b === 4) return K.mixPose({ p: off(WR, 0.6, TOP + 1.3, 5.4), l: off(WR, 0, TOP + 0.1, 0), f: 42 }, { p: off(WR, 3.5, TOP + 2.6, 8.5), l: off(WR, -1.5, TOP + 0.3, -4), f: 44 }, sseg(t, 12.6, 17.5));
  return { p: [0, 5, 10], l: [0, 0, 0], f: 45 };
}

const PAL = {
  mist: C.pal('mist', { top: '#5a7488', mid: '#c8c4b4', bot: '#6a7270', fog: '#aab4b0', density: 0.02, exposure: 1.2, key: '#ffe0b8', keyI: 1.6, sunDir: [0.9, 0.08, -0.4], sunAmt: 0.5 }),
  morning: C.pal('day', { density: 0.0045, exposure: 1.05, sunDir: [0.7, 0.45, -0.5], sunAmt: 0.6, fog: '#c0c8c4' }),
  hot: C.pal('day', { density: 0.004, exposure: 1.05, mid: '#f0dcb0', fog: '#d8c8a8', sunDir: [0.3, 0.7, -0.6], sunAmt: 0.5 }),
  sunset: C.pal('golden', { density: 0.004, exposure: 1.2, sunDir: [0.15, 0.07, -1], sunAmt: 1, keyI: 2.2, hemiI: 1.0 }),
};
function palFor(T, b, t) {
  if (b < 0) return PAL.mist;
  if (b === 0) return K.mixAtmo(T, PAL.mist, PAL.morning, sseg(t, 0, 4));
  if (b === 1) return PAL.morning;
  if (b === 2) return PAL.hot;
  if (b === 3) return PAL.morning;
  return PAL.sunset;
}

// ---------------------------------------------------------------------------------------
// builders
// ---------------------------------------------------------------------------------------

function teardropGeo(T, r) {
  const { THREE } = T;
  const g = new THREE.SphereGeometry(r, 10, 8);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / r;
    const k = y > 0 ? 1 - 0.6 * y : 1 + 0.15 * y;
    p.setXYZ(i, p.getX(i) * 0.56 * k, p.getY(i) * 1.0, p.getZ(i) * 0.28 * k);
  }
  g.translate(0, r, 0);
  g.computeVertexNormals();
  return g;
}

function roughGeo(T, r, seed) {
  const { THREE } = T;
  const g = new THREE.IcosahedronGeometry(r, 1);
  const p = g.attributes.position;
  const rr = T.rng(seed);
  const memo = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    if (!memo.has(key)) memo.set(key, 0.85 + rr() * 0.3);
    const j = memo.get(key);
    p.setXYZ(i, p.getX(i) * 0.75 * j, p.getY(i) * 1.1 * j, p.getZ(i) * 0.5 * j);
  }
  g.translate(0, r * 1.05, 0);
  g.computeVertexNormals();
  return g;
}

function build(T, S) {
  const { THREE } = T;
  const lo = T.quality < 0.75;
  const g = new THREE.Group();
  g.add(K.terrain(T, { w: 420, d: 420, nx: lo ? 64 : 96, nz: lo ? 64 : 96, hf, col: groundCol }));
  S.surf = K.terrainSurface({ w: 420, d: 420, nx: lo ? 64 : 96, nz: lo ? 64 : 96, hf });      // the mesh height (people sit on it; hf alone sank them, review M9)
  S.lake = K.waterPlane(T, { w: 700, d: 400, color: '#3c9aa0', emissive: '#0c2a2c', opacity: 0.86, repeat: [50, 30] });
  S.lake.position.set(0, -0.05, -200);
  g.add(S.lake);
  g.add(C.ranges(T, { seed: 'c07s02-mtn', n: 9, x0: -200, dx: 50, z: -190, depth: 40, h: [14, 30], r: [24, 40], color: '#6a5a58' }));
  g.add(C.cobbles(T, { seed: 'c07s02-cobble', n: 420, area: [-26, -2.2, 26, 5.5], hf, size: [0.06, 0.3] }));
  g.add(C.acacias(T, { seed: 'c07s02-acacia', n: lo ? 30 : 55, area: [-60, 12, 140, 120], hf, avoid: (x, z) => (x > -4 && x < 75 && z > 0 && z < 26) }));
  g.add(C.grass(T, { seed: 'c07s02-grass', n: 700, area: [-30, 7, 90, 60], hf, color: '#a89448', avoid: (x, z) => x > -2 && x < 70 && z > 2 && z < 20 && Math.abs(z - lerp(14, 6, (70 - x) / 64)) < 2.5 }));
  // reeds at the waterline
  const reedN = lo ? 60 : 120;
  const reeds = new THREE.InstancedMesh(new THREE.ConeGeometry(0.03, 1.4, 3).translate(0, 0.7, 0), K.mat(T, '#5a7a36'), reedN);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  const rr = T.rng('c07s02-reeds');
  for (let i = 0; i < reedN; i++) {
    const x = -12 + rr() * 7, z = -1.6 + rr() * 1.8;
    e.set((rr() - 0.5) * 0.3, 0, (rr() - 0.5) * 0.3); q.setFromEuler(e); v.set(x, hf(x, z) - 0.1, z); sc.set(1, 0.7 + rr() * 0.6, 1);
    m4.compose(v, q, sc); reeds.setMatrixAt(i, m4);
  }
  g.add(reeds);
  // work rock + small anvil stone
  const rock = K.rock(T, { r: 0.75, seed: 'c07s02-work', color: '#8a7c6a' });
  rock.scale.set(1.15, 0.62, 0.95);
  rock.position.set(WR[0], hf(WR[0], WR[2]) + 0.0, WR[2]);
  rock.castShadow = rock.receiveShadow = true;
  g.add(rock);
  const flat = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.7, 0.08, 9), K.mat(T, '#9a8c78'));
  flat.position.set(WR[0], TOP - 0.03, WR[2]);
  flat.receiveShadow = true;
  g.add(flat);
  const anvil = K.rock(T, { r: 0.3, seed: 'c07s02-anvil', color: '#7a7064' });
  anvil.scale.set(1.2, 0.5, 1); anvil.position.set(2.35, hf(2.35, 2.3) + 0.05, 2.3);
  g.add(anvil);
  // knapping rig: cobble core, hammerstone, b1 flakes; hand-axe blank (rough + teardrop) + b4 flakes
  const stoneM = K.mat(T, '#b8a888', { rough: 0.7 });
  const flakeM = K.mat(T, '#d8ccb0', { rough: 0.5, emissive: '#2a2418' });
  S.core = new THREE.Mesh(roughGeo(T, 0.085, 'c07s02-core'), stoneM);
  S.core.position.set(CORE[0], CORE[1] - 0.07, CORE[2]);
  S.core.castShadow = true;
  S.hammer = new THREE.Mesh(new THREE.IcosahedronGeometry(0.05, 1), K.mat(T, '#8a827a', { rough: 0.8 }));
  S.hammer.scale.set(1.2, 0.95, 1);
  const flakeGeo = new THREE.DodecahedronGeometry(0.035, 0);
  flakeGeo.scale(1.1, 0.35, 0.9);
  S.f1 = F1.map(() => new THREE.Mesh(flakeGeo, flakeM));
  S.rough = new THREE.Mesh(roughGeo(T, 0.13, 'c07s02-blank'), stoneM);
  S.rough.position.set(AXE[0], AXE[1], AXE[2]);
  S.tear = new THREE.Mesh(teardropGeo(T, 0.12), K.mat(T, '#c8b48e', { rough: 0.55 }));
  S.tear.position.set(AXE[0], AXE[1], AXE[2]);
  S.f4 = F4.map(() => new THREE.Mesh(flakeGeo, flakeM));
  g.add(S.core, S.hammer, S.rough, S.tear, ...S.f1, ...S.f4);
  S.glint = T.glow('#fff4d0', 0.35, 1);
  g.add(S.glint);
  // finished hand axes in a row (b5)
  S.axes = new THREE.InstancedMesh(teardropGeo(T, 0.1), K.mat(T, '#d0bc94', { rough: 0.45, metal: 0.05 }), 4);
  for (let i = 0; i < 4; i++) { e.set(-Math.PI / 2 + 0.1, 0.3 * i, 0); q.setFromEuler(e); v.set(WR[0] - 0.42 + i * 0.26, TOP + 0.03, WR[2] - 0.3); sc.set(1, 1, 1); m4.compose(v, q, sc); S.axes.setMatrixAt(i, m4); }
  g.add(S.axes);
  S.axeGlints = [0, 1, 2, 3].map((i) => { const s = T.glow('#ffe0a0', 0.4, 0.8); s.position.set(WR[0] - 0.42 + i * 0.26, TOP + 0.08, WR[2] - 0.3); g.add(s); return s; });
  // hands
  S.handL = C.handSprite(T, C.handTex(T, 'grip', { color: '#6a4630', rim: '#f0c890' }), 0.22);
  S.handR = C.handSprite(T, C.handTex(T, 'grip', { color: '#6a4630', rim: '#f0c890' }), 0.22);
  g.add(S.handL, S.handR);
  // figures
  const st = (ph) => ({ p: 'knap', ph, hold: 'stone', holdL: 'stone' });
  const kinds = {
    cut: [{ p: 'cut', ph: 0.2, hold: 'stone' }, { p: 'cut', ph: 0.7, hold: 'stone' }],
    scrape: [{ p: 'scrape', ph: 0.2, hold: 'stone' }, { p: 'scrape', ph: 0.7, hold: 'stone' }],
    crack: [st(0.2), st(0.7)], kid: [st(0.2), st(0.7)],
  };
  S.group = GROUP.map((G, i) => { const s = Pe.person(T, 'habilis', kinds[G.kind], G.kind === 'kid' ? 1.0 : 1.3, { kid: G.kind === 'kid', i }); g.add(s); return s; });
  S.walkers = WALKERS.map((i) => {
    const s = Pe.person(T, 'erectus', i % 2 ? [{ p: 'staff', ph: 0.25, hold: 'staff' }, { p: 'staff', ph: 0.75, hold: 'staff' }] : [{ p: 'walk', ph: 0.25 }, { p: 'walk', ph: 0.75 }], 1.78 - (i === 3 ? 0.2 : 0), { i, outline: i < 2 });
    g.add(s);
    const b = K.shadowBlob(T, 0.4); g.add(b); s.userData.blob = b;
    return s;
  });
  S.elder = Pe.person(T, 'erectus', [st(0.2), st(0.7), { p: 'nod', ph: 0.2 }, { p: 'nod', ph: 0.7 }], 1.75);
  S.young = Pe.person(T, 'erectus', [st(0.2), st(0.7), 'sit'], 1.15, { kid: true, i: 1 });
  g.add(S.elder, S.young);
  S.wrong = new THREE.Mesh(flakeGeo, flakeM);
  g.add(S.wrong);
  S.shimmer = [0, 1, 2, 3, 4].map((i) => { const s = T.glow('#fff0c8', 6, 0.12); s.position.set(20 + i * 9, 1.4, 9 + (i % 2) * 3); g.add(s); return s; });
  T.scene.add(g);
  S.land = g;
}

// ---------------------------------------------------------------------------------------
// per-frame helpers (pure, allocation-free)
// ---------------------------------------------------------------------------------------

function placeFlake(M, base, st, land, k, spin) {
  M.visible = true;
  const y = lerp(st[1], land[1], k) + 0.18 * Math.sin(Math.PI * k);
  M.position.set(base[0] + lerp(st[0], land[0], k), base[1] + y, base[2] + lerp(st[2], land[2], k));
  M.rotation.set(spin * k * 5, spin * k * 3, k > 0.99 ? 0 : spin * k * 4);
}

function placeHands(S, center, hk, side = 1) {
  // left hand holds the work piece, right hand carries the hammerstone along a short arc
  S.handL.visible = S.handR.visible = S.hammer.visible = true;
  S.handL.position.set(center[0] - 0.12 * side, center[1] - 0.01, center[2] + 0.08);
  S.handL.material.rotation = 0.55 * side;
  const hx = center[0] + side * lerp(0.1, 0.22, hk), hy = center[1] + lerp(0.09, 0.32, hk), hz = center[2] + 0.03;
  S.hammer.position.set(hx, hy, hz + 0.05);
  S.hammer.rotation.set(0, 0, hk * 0.6);
  S.handR.position.set(hx + 0.035 * side, hy - 0.045, hz + 0.03);
  S.handR.material.rotation = -0.5 * side;
}

const placeSprite = Pe.place;

// ---------------------------------------------------------------------------------------
// module
// ---------------------------------------------------------------------------------------

export default {
  id: 'c07s02',
  mode: '3d',
  images: { chopper: 'c07/oldowan_chopper', habilis: 'c07/homo_habilis', turkana: 'c07/turkana_boy', axe: 'c07/hand_axe' },
  ambient: { name: 'water', vol: 0.12 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Xem hòn đá thành dao sắc', hotspot: { x: 900, y: 640 },
      sfx: [{ at: 0.3, name: 'water', opts: { dur: 2, vol: 0.1 } }, ...S1.flatMap((at) => [{ at, name: 'thud', opts: { size: 'small', pitch: 1.4, vol: 0.3 } }, { at: at + 0.05, name: 'impact', opts: { vol: 0.18 } }]),
        { at: 8.6, name: 'sparkle', opts: { vol: 0.2 } }, { at: 10.2, name: 'chime', opts: { vol: 0.3 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Xem người khéo léo dùng dao đá', hotspot: { x: 1100, y: 560 },
      sfx: [{ at: 0.3, name: 'water', opts: { dur: 2, vol: 0.1 } }, { at: 3.0, name: 'whoosh', opts: { vol: 0.15 } }, ...[7.0, 7.5, 8.0].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.2 } })),
        { at: 8.4, name: 'pop', opts: { vol: 0.2 } }, { at: 12.0, name: 'chirp', opts: { vol: 0.2 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Xem người cao lớn đi xa', hotspot: { x: 1550, y: 520 },
      sfx: [{ at: 0.5, name: 'wind', opts: { dur: 3, vol: 0.15 } }, ...[2.0, 2.6, 3.2, 3.8, 4.4, 5.0].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.12 } })),
        { at: 5.4, name: 'chime', opts: { vol: 0.3 } }, { at: 12.0, name: 'whoosh', opts: { vol: 0.15 } }, { at: 15.6, name: 'chirp', opts: { vol: 0.2 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Bấm để thấy làm rìu tay', hotspot: { x: 960, y: 600 },
      sfx: [...S4.flatMap((at) => [{ at, name: 'thud', opts: { size: 'small', pitch: 1.4, vol: 0.25 } }, { at: at + 0.05, name: 'impact', opts: { vol: 0.15 } }]),
        { at: 10.0, name: 'whoosh', opts: { vol: 0.15 } }, { at: 12.2, name: 'chime', opts: { vol: 0.3 } }, { at: 15.8, name: 'sparkle', opts: { vol: 0.25 } }] },
    { id: 'b5', duration: DUR[4], hint: 'Xem người lớn dạy em nhỏ', hotspot: { x: 760, y: 560 },
      sfx: [{ at: 0.5, name: 'water', opts: { dur: 3, vol: 0.1 } }, ...[4.0, 5.6].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.2 } })),
        { at: 7.3, name: 'pop', opts: { vol: 0.2 } }, { at: 9.4, name: 'thud', opts: { size: 'small', vol: 0.2 } }, { at: 10.7, name: 'chime', opts: { vol: 0.3 } }, { at: 14.0, name: 'chirp', opts: { vol: 0.2 } }] },
    { id: 'b6', duration: DUR[5], hint: 'Xem lại cả chương nhỏ', hotspot: { x: 960, y: 420 }, recap: { title: 'Tóm tắt' },
      sfx: [...[1.0, 4.8, 8.0, 11.8, 14.0].map((at) => ({ at, name: 'chime', opts: { vol: 0.3 } })), { at: 17.8, name: 'whoosh', opts: { vol: 0.2 } }, { at: 21.4, name: 'thud', opts: { size: 'small', pitch: 1.4, vol: 0.2 } }] },
  ],

  init3d(T, S) {
    S.A = K.atmosphere(T, { preset: 'day', shadowBox: 30, stars: false });
    build(T, S);
  },

  init(S, g) {
    K.bindImages(S, g);
  },

  render3d(T, b, t, S) {
    const time = T.time;
    const ts = step(t, 12);
    // ---- visibility reset
    S.core.visible = false;
    S.hammer.visible = false;
    S.handL.visible = S.handR.visible = false;
    S.f1.forEach((m) => { m.visible = false; });
    S.f4.forEach((m) => { m.visible = false; });
    S.rough.visible = S.tear.visible = false;
    S.glint.visible = false;
    S.axes.visible = false;
    S.axeGlints.forEach((s) => { s.visible = false; });
    S.group.forEach((s) => { s.visible = false; });
    S.walkers.forEach((s) => { s.visible = false; s.userData.blob.visible = false; });
    S.elder.visible = S.young.visible = S.wrong.visible = false;
    S.shimmer.forEach((s) => { s.visible = b === 2; s.material.opacity = 0.1 + 0.05 * Math.sin(time * 2 + s.position.x); });
    // ---- camera + atmosphere
    K.setCam(T, camFor(b, t), time, b === 0 || b === 3 ? 0.012 : b === 2 ? 0.1 : 0.05);
    K.applyAtmosphere(T, S.A, palFor(T, b, t), { anchor: b === 2 ? [30, 0, 10] : WR });
    K.setWater(S.lake, -0.05, time);
    // ---- b1 (and b2 start): cobble, three strikes
    if (b === 0 || (b === 1 && t < 3.4) || b < 0) {
      S.core.visible = true;
      const live = b === 0;
      const tt = live ? t : 30;
      F1.forEach(([st, land], i) => { if (b >= 0) placeFlake(S.f1[i], CORE, st, land, flakeK(S1[i], tt), i % 2 ? -1 : 1); });
      if (live) {
        placeHands(S, CORE, hammerK(S1, t), 1);
        const n = strikes(S1, t);
        const since = n ? ts - S1[n - 1] : 9;
        const sweep = win(t, 8.4, 9.6, 0.4);
        S.glint.visible = (n > 0 && since < 0.6) || sweep > 0;
        S.glint.position.set(CORE[0] + 0.08 + 0.05 * sseg(t, 8.4, 9.6), CORE[1] + 0.05, CORE[2] + 0.06);
        const gs = 0.3 + 0.25 * Math.max(sweep, n > 0 && since < 0.6 ? 1 - since / 0.6 : 0);
        S.glint.scale.set(gs, gs, 1);
      }
    }
    // ---- b2: habilis group
    if (b === 1) {
      GROUP.forEach((G, i) => {
        const speed = G.kind === 'crack' ? 2.5 : G.kind === 'kid' ? (t > 17.4 ? 2.5 : 0.6) : 1.6;
        // the two seated knappers (crack, kid) sit +0.07 m above the terrain MESH so knees and feet show (review M9)
        placeSprite(S.group[i], G.x, S.surf(G.x, G.z) + (G.kind === 'crack' || G.kind === 'kid' ? 0.07 : 0.01), G.z, Math.floor(ts * speed + i), G.kind === 'cut' || G.kind === 'kid' ? -1 : 1);
      });
    }
    // ---- b3: erectus walkers
    if (b === 2) {
      WALKERS.forEach((i) => {
        const P = walkerPos(i, t);
        const s = S.walkers[i];
        placeSprite(s, P.x, P.y, P.z, P.moving ? Math.floor(ts * 4 + i) % 2 : 0, { yaw: Pe.yawOf(-(52 + 0.8 * i), -(8 + 0.2 * (i % 2))) });
        s.userData.blob.visible = true;
        s.userData.blob.position.set(P.x, P.y + 0.03, P.z);
      });
    }
    // ---- b4: hand axe shaping
    if (b === 3) {
      const n = strikes(S4, t);
      S.rough.visible = n < 7;
      S.tear.visible = n >= 5;
      const k = n / 10;
      S.rough.scale.set(lerp(1, 0.86, k), lerp(1, 0.9, k), lerp(1, 0.8, k));
      const ks = lerp(1.06, 1, seg(n, 5, 10));
      S.tear.scale.set(ks, ks, ks);
      S.rough.rotation.set(0, 0, 0);
      S.tear.rotation.set(0, 0, 0);
      F4.forEach(([st, land], i) => placeFlake(S.f4[i], AXE, st, land, flakeK(S4[i], t), i % 2 ? -1 : 1));
      if (t < 9.6) placeHands(S, [AXE[0], AXE[1] + 0.08, AXE[2]], hammerK(S4, t), 1);
      const since = n ? ts - S4[n - 1] : 9;
      S.glint.visible = (n > 0 && since < 0.5) || win(t, 12.6, 14.2, 0.5) > 0;
      S.glint.position.set(AXE[0] + 0.05, AXE[1] + 0.2, AXE[2] + 0.06);
      S.glint.scale.set(0.35, 0.35, 1);
    }
    // ---- b5: teaching
    if (b === 4) {
      S.axes.visible = true;
      S.axeGlints.forEach((s, i) => { s.visible = true; s.material.opacity = 0.35 + 0.35 * Math.max(0, Math.sin(time * 1.6 + i * 1.3)) * sseg(t, 12, 16); });
      const eK = ts > 10.6 && ts < 12.6 ? 2 + (Math.floor(ts * 3) % 2) : Math.floor(ts * 1.2) % 2;
      placeSprite(S.elder, WR[0] - 1.05, hf(WR[0] - 1.05, WR[2] + 0.5), WR[2] + 0.5, eK, Pe.toward(WR[0] - 1.05, WR[2] + 0.5, WR[0], WR[2], 0.7));
      const yk = S5.some((s) => ts >= s - 0.4 && ts < s) ? 0 : ts > 12.6 ? 2 : 1;
      placeSprite(S.young, WR[0] + 1.0, hf(WR[0] + 1.0, WR[2] + 0.6), WR[2] + 0.6, yk, Pe.toward(WR[0] + 1.0, WR[2] + 0.6, WR[0], WR[2], 0.7));
      const wk = flakeK(7.3, t);
      if (t >= 7.3) placeFlake(S.wrong, [WR[0] + 0.3, TOP + 0.05, WR[2] + 0.2], [0, 0.05, 0], [0.5, -0.3, 0.5], wk, 1);
    }
  },

  render(g, b, t, S) {
    const T3 = g.three;
    if (b < 0) {
      g.text.era('Khoảng 3,3 đến 1 triệu năm trước', g.p(t, 0.2, 1.4), { sub: 'bờ hồ ở Đông Phi' });
      K.motes(g, 'c07s02-intro', '#e8f0e8', 30, 0.3);
      return;
    }
    if (b === 0) {
      g.text.era('Khoảng 3,3 đến 1 triệu năm trước', g.p(t, 0.2, 1.2) * (1 - g.p(t, 4, 5)));
      K.chip(g, 'đá gõ vào đá', 960, 150, { size: 34, alpha: win(t, 3.4, 7.6), border: '#ffd27a' });
      K.chip(g, 'cạnh đá sắc như dao', 960, 150, { size: 34, alpha: win(t, 7.8, 40), border: '#ffd27a' });
      K.photoCard(g, 'chopper', 1480, 400, 560, { rot: 0.02, alpha: g.p(t, 9.6, 10.4), caption: 'ảnh thật · công cụ đá ghè, kiểu cổ nhất' });
      K.chip(g, 'cổ nhất ta biết: khoảng 3,3 triệu năm · Kenya', 1480, 620, { size: 26, alpha: g.p(t, 10.4, 11.0), border: '#c8b090' });
      K.chip(g, 'chưa ai biết chắc ai làm ra', 1480, 690, { size: 26, alpha: g.p(t, 14.4, 15.0), border: '#c8b090' });
      K.chip(g, 'đá sắc — chỉ xem, không tự làm', 420, 760, { size: 28, icon: '⚠️', alpha: g.p(t, 17.2, 17.8), border: '#ff9a7a' });
      return;
    }
    if (b === 1) {
      K.chip(g, 'khoảng 2,6 triệu năm trước: dùng đá nhiều hơn', 960, 150, { size: 30, alpha: win(t, 0.8, 5.0), border: '#ffd27a' });
      K.chip(g, 'Homo habilis = người khéo léo', 960, 150, { size: 34, alpha: win(t, 5.2, 40), border: '#ffd27a' });
      K.photoCard(g, 'habilis', 250, 380, 290, { rot: 0.03, alpha: win(t, 5.6, 11.4, 0.6), caption: 'mô hình phục dựng' });
      if (!T3) return;
      const at = (G) => ({ x: G.x, y: hf(G.x, G.z) + (G.kind === 'cut' || G.kind === 'scrape' ? 1.25 : G.kind === 'kid' ? 0.6 : 0.85), z: G.z });
      K.pin(g, 'cắt cỏ', at(GROUP[0]), 70, { alpha: win(t, 11.8, 40), size: 28, border: '#9ad06a' });
      K.pin(g, 'cạo vỏ cây', at(GROUP[1]), 110, { alpha: win(t, 12.6, 40), size: 28, border: '#c8a070' });
      K.pin(g, 'đập hạt cứng', at(GROUP[2]), 70, { alpha: win(t, 13.4, 40), size: 28, border: '#c8a070' });
      K.pin(g, 'em nhỏ làm theo', at(GROUP[3]), 130, { alpha: win(t, 17.6, 40), size: 28, border: '#ffd27a', dx: 60 });
      return;
    }
    if (b === 2) {
      K.chip(g, 'Homo erectus: cao lớn, chân dài, đi xa', 960, 150, { size: 32, alpha: win(t, 0.8, 5.0), border: '#ffd27a' });
      K.photoCard(g, 'turkana', 400, 380, 400, { rot: -0.03, alpha: g.p(t, 5.2, 6.0), caption: 'mô hình phục dựng' });
      K.chip(g, 'cậu bé Turkana · khoảng 1,5 triệu năm trước', 960, 150, { size: 30, alpha: win(t, 5.4, 15.4), border: '#ffd27a' });
      K.chip(g, 'hồ Turkana, Kenya', 400, 640, { size: 26, alpha: g.p(t, 6.0, 6.6), border: '#7ac8ff' });
      K.chip(g, 'dấu vết ở tận châu Á', 960, 150, { size: 32, alpha: g.p(t, 15.6, 16.2), border: '#ffd27a' });
      if (T3) {
        const L = lead(t);
        const pf = T3.project({ x: L.x, y: L.y, z: L.z }), ph = T3.project({ x: L.x, y: L.y + 1.62, z: L.z });
        const a = win(t, 13.2, 40);
        if (pf.visible && a > 0) {
          const ctx = g.ctx, x = pf.x + 70;
          ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(x, pf.y); ctx.lineTo(x, ph.y); ctx.moveTo(x - 12, pf.y); ctx.lineTo(x + 12, pf.y); ctx.moveTo(x - 12, ph.y); ctx.lineTo(x + 12, ph.y); ctx.stroke();
          ctx.restore();
          K.chip(g, 'khoảng 1,6 m', clamp(x + 100, 200, 1700), clamp((pf.y + ph.y) / 2, 200, 800), { size: 28, alpha: a, border: '#ffd27a' });
        }
      }
      return;
    }
    if (b === 3) {
      K.chip(g, 'rìu tay', 960, 150, { size: 38, alpha: win(t, 0.6, 3.8), border: '#ffd27a' });
      K.chip(g, 'đẽo cả hai mặt, thành hình giọt nước', 960, 150, { size: 32, alpha: win(t, 4.0, 8.4), border: '#ffd27a' });
      K.chip(g, 'cắt · chặt cành · đào · cạo', 960, 150, { size: 32, alpha: win(t, 8.6, 12.0), border: '#c8b090' });
      K.chip(g, 'cần kế hoạch và kiên nhẫn', 960, 150, { size: 32, alpha: win(t, 12.2, 17.0), border: '#c8b090' });
      K.photoCard(g, 'axe', 1460, 380, 520, { rot: 0.02, alpha: g.p(t, 12.4, 13.2), caption: 'ảnh thật · rìu tay (bảo tàng)' });
      K.chip(g, 'cùng một kiểu suốt hơn 1 triệu năm!', 960, 150, { size: 34, alpha: g.p(t, 17.2, 17.9), border: '#ffd27a' });
      return;
    }
    if (b === 4) {
      K.chip(g, 'học bằng cách xem và làm theo', 960, 150, { size: 34, alpha: win(t, 3.0, 7.2), border: '#ffd27a' });
      K.chip(g, 'vỡ sai chỗ? thử lại!', 960, 150, { size: 34, alpha: win(t, 7.4, 10.6), border: '#c8b090' });
      K.chip(g, 'thành công!', 960, 150, { size: 36, icon: '👍', alpha: win(t, 10.8, 13.8), border: '#9ad06a' });
      K.chip(g, 'bí quyết truyền từ cha mẹ sang con cháu', 960, 150, { size: 32, alpha: g.p(t, 14.0, 14.7), border: '#ffd27a' });
    }
  },
};
