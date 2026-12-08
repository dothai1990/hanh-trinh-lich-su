/**
 * scenes/c08/s04.js — c08s04 "Hy Lạp – La Mã" (three.js, mode '3d', people rule A+B of 2026-10-16).
 *
 * Role:      intro: morning mist over the stadium of Olympia; b1 Olympia: five glTF runners (A) race down a
 *            sand track between grassy banks (A + instanced rounded crowds cheer), a rounded judge (B)
 *            offers an olive wreath that lands on the winner's head in 3 stepped frames; REAL stadium card;
 *            b2 an open-air theatre cut into a hill (stepped Lathe tiers, a seated crowd that fills row by
 *            row, a stage building): rounded actors (B) with friendly masks, a rounded pipe player (B),
 *            a sound ring runs from the stage to the top row; REAL Epidaurus card; b3 the Acropolis
 *            building site: a Doric temple that grows drum by drum (instanced columns), a wooden crane lifts
 *            a column drum while three rounded workers haul the rope backwards, a rounded mason chisels, glTF
 *            carriers walk baskets up the path, a time-lapse completes the marble temple; REAL Parthenon
 *            card; b4 a Roman road grows layer by layer (rubble, gravel, sand, slabs) with a rounded
 *            tamper, hoe and slab-layer, a glTF marching column (nothing in the hands, sacks and shields
 *            slung on the backs, always walking AWAY) and a trader with a rounded donkey cart, then a
 *            three-tier arcade aqueduct (instanced arches, water scrolling in the channel) with two rounded
 *            workers hoisting a block; REAL Via Appia + Pont du Gard cards; b5 the Colosseum: fly-in,
 *            elliptical facade of 4 instanced arcades, a seated sea of spectators seen from the top rim,
 *            numbered entrances with walking glTF people, three rounded sailors who pull the awning (36
 *            cloth panels slide out), sunset; REAL Colosseum card; b6 engine recap montage.
 * Inputs:    3D scene contract (js/core/three3d.js header); kit js/fx3d (K); helpers ./_lib_b.js (L);
 *            narration content/narration/c08.json (mp3 durations in assets/audio/narration/manifest.json);
 *            images c08/olympia_stadium, olive_wreath, epidaurus_theatre, parthenon, via_appia,
 *            pont_du_gard, colosseum; glTF people assets/models/quaternius-uac (parsed at module load).
 * Outputs:   default export scene module.
 * Invariants: render3d/render are pure in (b, t); render3d resets every property it animates and never
 *            creates or disposes objects; stop-motion pieces use step(); labels at y <= ~820. Child safety
 *            (storyboard section 4): no weapon in any hand, nothing under or downhill of a lifted block,
 *            soldiers only walk away from the camera with empty hands, the arena floor is a plain sand disc
 *            with nothing on it, no gladiators or animals, no nudity (every figure wears cloth).
 * Failure:   without WebGL the engine shows its friendly 2D frame; render() tolerates g.three = null; a
 *            missing glTF model falls back to the rounded person of the same palette.
 */
import * as K from '../../js/fx3d/index.js';
import * as L from './_lib_b.js';

const { TAU, clamp, lerp, seg, sseg, win, step } = K;
const PI = Math.PI;

const M = await K.preloadCharacters(L.MODEL_URLS);

const DUR = [23, 19, 20, 22, 23, 23];
const OLY = [0, 0, 0], THE = [900, 0, 0], ACR = [-900, 0, 0], RD = [0, 0, 900], AQ = [900, 0, 900], COL = [0, 0, -900];
const ANCH = { oly: OLY, the: THE, acr: ACR, road: RD, aq: AQ, col: COL };
const W = (A, x, y, z) => ({ x: A[0] + x, y: A[1] + y, z: A[2] + z });
const sm = K.smooth;
const frac = (x) => x - Math.floor(x);
const bump = (t, c, w) => clamp(1 - Math.abs(t - c) / w, 0, 1);

const TUNIC = ['#f0ead8', '#c89a4a', '#5a8a8a', '#e4d8bc', '#d8c8a0', '#b88a5a'];
const CROWD = ['#e8e0c8', '#d8c8a0', '#c8a070', '#b0583a', '#5a8a8a', '#8a6a48', '#f0ead8'];

// ---------------------------------------------------------------------------------------
// land (pure, set-local coordinates)
// ---------------------------------------------------------------------------------------

// Olympia: straight track along +x, grassy banks on both sides, earth banks closing both ends
const XS = 1.7, XF = 42, XEND = 52;
function hfO(x, z) {
  const az = Math.abs(z);
  let y = 0.18 * K.vnoise(x / 8, z / 8) - 0.09;
  const bank = Math.min(Math.max(az - 5.6, 0) * 0.5, 4.4);
  const ends = clamp((x - XEND) * 0.35, 0, 4.4) + clamp((-6 - x) * 0.35, 0, 4.4);
  if (az < 5.2 && x > -4 && x < XEND) return 0;
  y += Math.max(bank, ends) + Math.max(az - 17, 0) * 0.1 + 12 * sseg(az, 50, 140) * (0.5 + K.vnoise(x / 45, z / 45));
  return y;
}
function colO(x, z, y) {
  const az = Math.abs(z), n = 0.07 * (K.vnoise(x / 3, z / 3) - 0.5);
  if (az < 5.2 && x > -4 && x < XEND) return [0.83 + n, 0.72 + n, 0.52];
  if (y > 9) return [0.62 + n, 0.6 + n, 0.4];
  return [0.46 + n, 0.58 + n, 0.28 + n * 0.5];
}

// theatre: orchestra circle R = 9.5 at the origin, N tiers on the -z side, hill behind
const NR = 22, R0 = 9.6, DR = 0.78, DH = 0.4, RN = R0 + DR * NR;
const tierH = (i) => DH * (i + 1);
const tierR = (i) => R0 + DR * i;
function stairH(r) { const i = Math.floor((r - R0) / DR); return i < 0 ? 0 : tierH(Math.min(i, NR - 1)); }
function hfT(x, z) {
  const r = Math.hypot(x, z);
  const flat = 0.25 * K.vnoise(x / 9, z / 9) + 14 * sseg(z, 45, 150) * (0.6 + K.vnoise(x / 40, z / 40));
  if (z < 0 && r > 9.4 && r < RN + 0.3) return stairH(r) - 0.6;
  const hill = tierH(NR - 1) - 0.5 + (r - RN) * 0.34 + 3 * K.vnoise(x / 12, z / 12);
  const w = clamp(-z / 8, 0, 1);
  if (r > RN) return lerp(flat, hill, w);
  return flat * (1 - w) + (stairH(r) - 0.6) * w;
}
function colT(x, z, y) {
  const n = 0.07 * (K.vnoise(x / 4, z / 4) - 0.5), r = Math.hypot(x, z);
  if (z < 0 && r < RN + 0.4) return [0.66, 0.6, 0.46];
  if (y > 3) return [0.56 + n, 0.58 + n, 0.34];
  return [0.76 + n, 0.68 + n, 0.5];
}

// Acropolis: a rocky plateau (0 m) rising 9 m above the plain; the temple stands in the middle
function hfA(x, z) {
  const d = Math.hypot(x / 34, z / 24);
  const n = 0.5 * (K.vnoise(x / 7, z / 7) - 0.5);
  if (d < 1) return n * 0.3;
  return -9 * sseg(d, 1.0, 1.4) - 2.5 * sseg(d, 1.4, 3.2) + n + 26 * sseg(d, 3.4, 7.5) * (0.35 + K.vnoise(x / 40, z / 40));
}
function colA(x, z, y) {
  const d = Math.hypot(x / 34, z / 24), n = 0.06 * (K.vnoise(x / 3, z / 3) - 0.5);
  if (d < 1.05) return [0.78 + n, 0.72 + n, 0.6];
  if (d < 1.9) return [0.62 + n, 0.56 + n, 0.46];
  if (y > 8) return [0.6 + n, 0.58 + n, 0.36];
  return [0.52 + n, 0.58 + n, 0.3];
}

// plain flat ground with gentle noise (roads, colosseum plaza)
const hfG = (x, z) => -0.12 + 0.12 * (K.vnoise(x / 11, z / 11) - 0.5) + 6 * sseg(Math.hypot(x - 20, z), 90, 170) * (0.5 + K.vnoise(x / 30, z / 30));
function colG(x, z) { const n = 0.07 * (K.vnoise(x / 5, z / 5) - 0.5); return [0.5 + n, 0.58 + n, 0.3 + n * 0.4]; }

// aqueduct valley (channel runs along x at the top, river along z in the middle)
const AQ_Y = 6.2 + 5.2 + 2.3;           // top of the arcade = channel floor
function hfQ(x, z) {
  const k = sm(Math.abs(x) / 24);
  return -0.3 + AQ_Y * 0.95 * k * k + 0.3 * K.vnoise(x / 6, z / 6) + 6 * sseg(Math.abs(z), 40, 120);
}
function colQ(x, z, y) { const n = 0.06 * (K.vnoise(x / 4, z / 4) - 0.5); return y > 6 ? [0.55 + n, 0.55 + n, 0.34] : [0.5 + n, 0.58 + n, 0.3]; }

// ---------------------------------------------------------------------------------------
// timing + motion (pure)
// ---------------------------------------------------------------------------------------

// b1 runners
const RUN_T0 = 10.0;
const RUNNERS = [{ z: -2.5, v: 5.95, stop: 2.4 }, { z: -1.25, v: 6.1, stop: 1.6 }, { z: 0, v: 6.45, stop: 3.2 }, { z: 1.25, v: 6.0, stop: 2.0 }, { z: 2.5, v: 5.8, stop: 1.3 }];
const WINNER = 2;
function runnerState(i, t) {
  const R = RUNNERS[i];
  const tr = Math.max(0, t - RUN_T0);
  let x = XS + R.v * tr, vel = tr > 0 ? R.v : 0;
  if (x > XF) { const over = x - XF; x = XF + R.stop * (1 - Math.exp(-over / R.stop)); vel = R.v * Math.exp(-over / R.stop); }
  let clip = vel > 3.4 ? 'run' : vel > 0.35 ? 'walk' : 'idle';
  if (i === WINNER && t > 19.7) clip = 'cheer';
  return { x, z: R.z, clip, vel };
}
const leadX = (t) => runnerState(WINNER, t).x;
const wreathK = (t) => Math.floor(clamp((t - 18.1) / 1.0, 0, 1) * 3 + 1e-6) / 3 + (t >= 19.1 ? 0 : 0);

// b3 crane lifts
const KC = 4;                                      // the south-row column the crane serves
function bld(t) {                                  // building progress of the temple
  if (t < 8.4) return 0.5;
  if (t < 10.9) return lerp(0.5, 1, Math.floor(seg(t, 8.4, 10.9) * 10) / 10);
  if (t < 15.1) return 1;
  return 0.5;
}
function lift1(t) { return t < 15.1 ? seg(t, 1.5, 5.6) : seg(t, 16.0, 19.3); }
const liftOn = (t) => (t < 15.1 ? t > 1.2 && t < 6.2 : t > 15.8 && t < 19.9);

// b4 road
const LAYER_T = [0.8, 2.3, 3.6, 4.9], LAYER_H = [0.48, 0.30, 0.18, 0.20];
const layerK = (i, t) => Math.floor(clamp((t - LAYER_T[i]) / 0.7, 0, 1) * 4) / 4;
function roadTop(t) { let y = -0.1; for (let i = 0; i < 4; i++) y += LAYER_H[i] * layerK(i, t); return y; }
const CUT_AQ = 8.9;

// b5 colosseum
const AX = 44, AZ = 36;
const colPt = (th, k = 1) => [AX * k * Math.cos(th), AZ * k * Math.sin(th)];

// ---------------------------------------------------------------------------------------
// camera + palette
// ---------------------------------------------------------------------------------------

function camFor(b, t) {
  if (b < 0) return { p: [-3.8, 1.5, 1.8], l: [22, 1.3, -0.5], f: 50 };
  if (b === 0) {
    return K.camAt([
      { t: 0, p: [-3.8, 1.5, 1.8], l: [22, 1.3, -0.5], f: 50 },
      { t: 7.0, p: [1.0, 1.6, 4.0], l: [24, 1.3, 0], f: 48 },
      { t: 9.8, p: [-1.0, 1.55, 4.3], l: [8, 1.3, 0], f: 48 },
      { t: 12.4, p: [11, 1.6, 4.6], l: [20, 1.3, 0], f: 48 },
      { t: 15.4, p: [32.5, 1.6, 4.8], l: [40.5, 1.35, 0], f: 48 },
      { t: 17.6, p: [42.6, 1.6, 6.3], l: [45.4, 1.4, 0], f: 44 },
      { t: 20.0, p: [45.4, 1.7, 6.4], l: [45.9, 1.45, 0], f: 40 },
      { t: 23, p: [38, 4.0, 8.8], l: [45, 1.7, 0], f: 46 },
    ], t);
  }
  if (b === 1) {
    return K.camAt([
      { t: 0, p: [0, 10.6, -26.4], l: [0, 2.0, 4], f: 56 },
      { t: 2.8, p: [0, 10.2, -25.2], l: [0, 2.0, 4], f: 56 },
      { t: 8.2, p: [-3.4, 2.5, -9.6], l: [0.5, 1.7, 3.2], f: 46 },
      { t: 9.4, p: [-2.6, 1.85, -1.4], l: [0.2, 1.65, 3.8], f: 40 },
      { t: 11.0, p: [-2.2, 1.85, -1.0], l: [0.2, 1.65, 3.8], f: 38 },
      { t: 12.4, p: [3.5, 3.4, -5.5], l: [0, 2.4, 3.0], f: 46 },
      { t: 14.6, p: [15, 6.0, 7.0], l: [-1.5, 3.4, -5.5], f: 50 },
      { t: 19, p: [14, 6.8, 8.5], l: [-1.0, 3.8, -5.5], f: 50 },
    ], t);
  }
  if (b === 2) {
    if (t < 15.1) return K.rigAt([
      { t0: 0, rig: K.orbit({ c: [0, 3, 2], r: 42, h: 12, a0: -0.55, a1: 0.45, t0: 0, t1: 8.4, f: 44 }) },
      { t0: 8.4, rig: K.orbit({ c: [0, 3, 2], r: 44, h: 11, a0: 0.45, a1: 0.7, t0: 8.4, t1: 15.1, f: 44 }) },
    ], t);
    return K.camAt([{ t: 15.1, p: [3.2, 3.6, 13.4], l: [-9, 3.4, 11], f: 50 }, { t: 20, p: [2.4, 3.8, 12.6], l: [-9, 4.0, 10.4], f: 48 }], t);
  }
  if (b === 3) {
    if (t < CUT_AQ) {
      return K.camAt([
        { t: 0, p: [-7.0, 2.3, 6.2], l: [3.6, 0.9, 0.2], f: 48 },
        { t: 5.4, p: [-7.4, 2.5, 6.6], l: [3.6, 0.9, 0.2], f: 48 },
        { t: 7.0, p: [-14, 5.2, 9.5], l: [14, 0.6, -0.5], f: 50 },
        { t: 8.9, p: [-14.5, 5.4, 9.8], l: [14, 0.6, -0.5], f: 50 },
      ], t);
    }
    return K.camAt([
      { t: 8.9, p: [-30, 6.0, -26], l: [0, 7.5, 0], f: 50 },
      { t: 11.6, p: [-16, 8.5, -22], l: [0, 8.8, 0], f: 50 },
      { t: 13.0, p: [-30, 19.5, -9], l: [10, 14.4, 0], f: 46 },
      { t: 14.4, p: [-27, 19.0, -9], l: [10, 14.2, 0], f: 46 },
      { t: 15.6, p: [-1, 11.6, -27], l: [9.5, 11.2, -6], f: 44 },
      { t: 17.6, p: [0.5, 11.4, -26], l: [9.5, 11.5, -6], f: 44 },
      { t: 19.4, p: [-33, 7.0, -30], l: [0, 8.5, 0], f: 52 },
      { t: 22, p: [-34, 7.2, -31], l: [0, 8.5, 0], f: 52 },
    ], t);
  }
  if (b === 4) {
    if (t < 4.0) return K.dolly({ from: { p: [-230, 70, 330], l: [0, 8, 0], f: 44 }, to: { p: [-86, 38, 83.6], l: [0, 9, 0], f: 44 }, t0: 0, t1: 4.0 })(t);
    if (t < 8.5) return K.orbit({ c: [0, 0, 0], r: 120, h: 38, a0: -0.8, a1: 0.2, t0: 4, t1: 8.5, look: [0, 9, 0], f: 44 })(t);
    if (t < 13.1) return K.camAt([{ t: 8.5, p: [-6, 14.6, 30.5], l: [8, 5.5, -10], f: 56 }, { t: 13.1, p: [-3, 14.8, 30.8], l: [8, 6.2, -9], f: 56 }], t);
    return K.camAt([
      { t: 13.1, p: [32, 2.6, 66], l: [8, 3.8, 38], f: 50 },
      { t: 15.0, p: [30, 3.4, 66], l: [4, 6.0, 38], f: 50 },
      { t: 17.5, p: [46, 23, 78], l: [-6, 18, 34], f: 52 },
      { t: 20.5, p: [-62, 30, 92], l: [0, 12, 0], f: 46 },
      { t: 23, p: [-40, 26, 110], l: [0, 12, 0], f: 44 },
    ], t);
  }
  return { p: [0, 5, 10], l: [0, 0, 0], f: 45 };
}

const PAL = {
  mist: L.pal('mist', { density: 0.02, fog: '#a8b0a0', exposure: 1.25, sunDir: [0.55, 0.28, 0.75], sunAmt: 0.5 }),
  morn: L.pal('day', { density: 0.0042, fog: '#c8ccbc', exposure: 1.05, sunDir: [0.55, 0.34, 0.75], key: '#ffe6bc', keyI: 2.9, hemiI: 1.15, sunAmt: 0.7 }),
  late: L.pal('golden', { density: 0.0042, fog: '#d8b890', exposure: 1.12, sunDir: [-0.55, 0.38, -0.75], keyI: 3.0, hemiI: 1.15 }),
  day: L.pal('day', { density: 0.0036, fog: '#c4ccc4', exposure: 1.02, sunDir: [0.5, 0.5, 0.65], keyI: 3.0, hemiI: 1.2, sunAmt: 0.6 }),
  aq: L.pal('golden', { density: 0.004, fog: '#d8b890', exposure: 1.1, sunDir: [-0.5, 0.32, -0.8], keyI: 3.2, hemiI: 1.2 }),
  gold: L.pal('golden', { density: 0.004, fog: '#d8b890', exposure: 1.1, sunDir: [0.6, 0.3, 0.7], keyI: 3.1, hemiI: 1.15 }),
  sunset: L.pal('golden', { density: 0.0045, fog: '#d8a878', exposure: 1.12, sunDir: [-0.45, 0.2, 0.8], keyI: 3.0, hemiI: 1.05 }),
};
function palFor(T, b, t) {
  if (b < 0) return PAL.mist;
  if (b === 0) return K.mixAtmo(T, PAL.mist, PAL.morn, sseg(t, 0, 7));
  if (b === 1) return PAL.late;
  if (b === 2) return PAL.day;
  if (b === 3) return t < CUT_AQ ? PAL.day : K.mixAtmo(T, PAL.day, PAL.aq, sseg(t, 9, 11));
  if (b === 4) return K.mixAtmo(T, K.mixAtmo(T, PAL.day, PAL.gold, sseg(t, 8, 12)), PAL.sunset, sseg(t, 17, 22));
  return PAL.day;
}
function setOf(b, t) {
  if (b <= 0) return 'oly';
  if (b === 1) return 'the';
  if (b === 2) return 'acr';
  if (b === 3) return t < CUT_AQ ? 'road' : 'aq';
  if (b === 4) return 'col';
  return 'oly';
}
function anchorFor(set, b, t) {
  const A = ANCH[set];
  if (set === 'oly') return [A[0] + clamp(leadX(Math.max(t, 0)) - 4, 8, 42), 0, 0];
  if (set === 'col') return [A[0], 0, A[2]];
  if (set === 'road') return [A[0] + 6, 0, A[2]];
  return A;
}

// ---------------------------------------------------------------------------------------
// builders
// ---------------------------------------------------------------------------------------

const box = (T, w, h, d, mat, x = 0, y = 0, z = 0) => {
  const g = new T.THREE.BoxGeometry(w, h, d); T.track(g);
  const m = new T.THREE.Mesh(g, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  return m;
};

/** Doric temple whose columns grow drum by drum. userData: {cols, NC, pos[], cella, ent, roofs[], peds[], dummy, set(drumsOf, ent, roof)}. */
function doric(T, o = {}) {
  const { THREE } = T;
  const len = o.len ?? 36, wid = o.wid ?? 16, nx = o.nx ?? 17, nz = o.nz ?? 8, colH = o.colH ?? 5.5, colR = o.colR ?? 0.5;
  const g = new THREE.Group();
  const marble = K.mat(T, o.color || '#eee8da'), marble2 = K.mat(T, '#ddd4c0');
  for (let i = 0; i < 3; i++) g.add(box(T, len + 3.8 - 0.9 * i, 0.3, wid + 3.8 - 0.9 * i, i % 2 ? marble : marble2, 0, 0.15 + 0.3 * i, 0));
  const y0 = 0.9;
  const pos = [];
  for (let i = 0; i < nx; i++) pos.push([-len / 2 + i * len / (nx - 1), -wid / 2]);
  for (let i = 0; i < nx; i++) pos.push([-len / 2 + i * len / (nx - 1), wid / 2]);
  for (let j = 1; j < nz - 1; j++) { const z = -wid / 2 + j * wid / (nz - 1); pos.push([-len / 2, z], [len / 2, z]); }
  // south row first so the crane column (index KC) sits on the camera side
  const south = pos.slice(nx, 2 * nx), north = pos.slice(0, nx), ends = pos.slice(2 * nx);
  const order = [...south, ...north, ...ends];
  const cg = new THREE.CylinderGeometry(colR * 0.78, colR, 1, 14, 1); T.track(cg);
  const cols = new THREE.InstancedMesh(cg, marble, order.length);
  cols.castShadow = true; cols.receiveShadow = true; cols.frustumCulled = false;
  g.add(cols);
  const cella = box(T, len - 9, colH, wid - 6.5, marble2, 0, y0 + colH / 2, 0);
  g.add(cella);
  const entGeo = new THREE.BoxGeometry(1, 1, 1); T.track(entGeo);
  const ent = new THREE.InstancedMesh(entGeo, marble2, 4);
  ent.castShadow = true; ent.frustumCulled = false;
  g.add(ent);
  const yE = y0 + colH;
  const roofs = [];
  for (const s of [-1, 1]) {
    const r = box(T, len + 2.0, 0.3, wid / 2 + 1.6, marble, 0, 0, 0);
    roofs.push({ m: r, s });
    g.add(r);
  }
  const ped = new THREE.Shape(); ped.moveTo(-wid / 2 - 0.3, 0); ped.lineTo(wid / 2 + 0.3, 0); ped.lineTo(0, 1.9); ped.lineTo(-wid / 2 - 0.3, 0);
  const pg = new THREE.ExtrudeGeometry(ped, { depth: 0.6, bevelEnabled: false }); T.track(pg);
  const peds = [];
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(pg, marble); m.rotation.y = PI / 2; m.castShadow = true;
    m.position.set(s * (len / 2 + 0.2) - (s > 0 ? 0 : 0.6), 0, 0);
    peds.push(m); g.add(m);
  }
  g.userData = { cols, NC: order.length, pos: order, cella, ent, roofs, peds, dummy: new THREE.Object3D(), y0, colH, len, wid, yE, nx };
  g.userData.set = (drumsOf, entP, roofP) => doricSet(g, drumsOf, entP, roofP);
  return g;
}
function doricSet(g, drumsOf, entP, roofP) {
  const U = g.userData, d = U.dummy;
  let sum = 0;
  for (let i = 0; i < U.NC; i++) {
    const n = clamp(drumsOf(i), 0, 5);
    sum += n;
    const hh = Math.max(1e-4, n * U.colH / 5);
    d.position.set(U.pos[i][0], U.y0 + hh / 2, U.pos[i][1]);
    d.rotation.set(0, 0, 0); d.scale.set(n === 0 ? 1e-4 : 1, hh, n === 0 ? 1e-4 : 1);
    d.updateMatrix(); U.cols.setMatrixAt(i, d.matrix);
  }
  U.cols.instanceMatrix.needsUpdate = true;
  const avg = sum / U.NC / 5;
  U.cella.scale.y = Math.max(1e-4, Math.min(avg, 1) * 0.98);
  U.cella.position.y = U.y0 + U.colH * U.cella.scale.y / 2;
  const eh = 1.1 * Math.max(entP, 1e-4);
  const beams = [[0, U.yE + eh / 2, -U.wid / 2, U.len + 1.6, eh, 1.0], [0, U.yE + eh / 2, U.wid / 2, U.len + 1.6, eh, 1.0], [-U.len / 2, U.yE + eh / 2, 0, 1.0, eh, U.wid], [U.len / 2, U.yE + eh / 2, 0, 1.0, eh, U.wid]];
  beams.forEach((B, i) => { d.position.set(B[0], B[1], B[2]); d.rotation.set(0, 0, 0); if (entP < 0.01) d.scale.set(1e-4, 1e-4, 1e-4); else d.scale.set(B[3], B[4], B[5]); d.updateMatrix(); U.ent.setMatrixAt(i, d.matrix); });
  U.ent.instanceMatrix.needsUpdate = true;
  const ang = Math.atan2(1.8, U.wid / 2);
  U.roofs.forEach((R) => {
    R.m.visible = roofP > 0.01;
    R.m.position.set(0, U.yE + 1.1 + 0.9 + 9 * (1 - roofP), R.s * (U.wid / 4 + 0.2));
    R.m.rotation.set(R.s * ang, 0, 0);
  });
  U.peds.forEach((p) => { p.visible = roofP > 0.5; p.position.y = U.yE + 1.1 + 6 * (1 - roofP); });
}

/** Wooden crane: A-frame + jib along +x. userData.tip = [x, y, z] of the pulley (local). */
function crane(T, o = {}) {
  const { THREE } = T;
  const h = o.h ?? 7.5, jib = o.jib ?? 4.0, k = o.k ?? 1;
  const g = new THREE.Group();
  const wood = K.mat(T, '#7a5232', { flat: false }), dark = K.mat(T, '#5a3a22', { flat: false });
  const pole = (a, b, r, m) => {
    const geo = new THREE.CylinderGeometry(r, r * 1.15, 1, 6); T.track(geo);
    const me = new THREE.Mesh(geo, m); me.castShadow = true;
    const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    me.scale.y = v.length();
    me.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    me.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize());
    return me;
  };
  for (const z of [-1.1 * k, 1.1 * k]) g.add(pole([-0.6 * k, 0, z * 1.4], [0, h, z * 0.12], 0.12 * k, wood));
  g.add(pole([0, h, 0], [jib, h - 0.2, 0], 0.1 * k, wood));
  g.add(pole([0, h, 0], [-2.8 * k, 0, 0], 0.07 * k, dark));
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.28 * k, 0.28 * k, 0.12, 12), dark); T.track(wheel.geometry);
  wheel.rotation.x = PI / 2; wheel.position.set(jib, h - 0.45, 0); g.add(wheel);
  g.userData = { tip: [jib, h - 0.55, 0], h };
  return g;
}

function buildOlympia(T, S) {
  const { THREE } = T;
  const lo = T.quality < 0.75;
  const g = new THREE.Group();
  g.add(K.terrain(T, { w: 320, d: 280, nx: lo ? 80 : 120, nz: lo ? 70 : 104, hf: hfO, col: colO, x: 25, z: 0 }));
  // track: sand plane with lane lines and the two stone lines
  const tex = T.canvasTexture(1024, 256, (c) => {
    c.fillStyle = '#d4b886'; c.fillRect(0, 0, 1024, 256);
    const r = T.rng('c08s04-track');
    for (let i = 0; i < 1400; i++) { c.fillStyle = r() < 0.5 ? 'rgba(170,130,80,0.25)' : 'rgba(240,215,170,0.3)'; c.fillRect(r() * 1024, r() * 256, 3 + r() * 6, 2); }
    c.strokeStyle = 'rgba(245,238,220,0.8)'; c.lineWidth = 3;
    for (let i = 0; i <= 5; i++) { const y = 20 + i * (216 / 5); c.beginPath(); c.moveTo(0, y); c.lineTo(1024, y); c.stroke(); }
    c.fillStyle = '#efe8d4';
    c.fillRect(0, 14, 20, 228); c.fillRect(1004, 14, 20, 228);
    c.fillStyle = 'rgba(60,40,20,0.5)'; c.fillRect(20, 14, 3, 228); c.fillRect(1001, 14, 3, 228);
  });
  const track = new THREE.Mesh(new THREE.PlaneGeometry(XF - XS + 2.4, 6.4), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 })); T.track(track.geometry);
  track.rotation.x = -PI / 2; track.position.set((XF + XS) / 2 + 0.1, 0.03, 0); track.receiveShadow = true;
  g.add(track);
  g.add(K.forest(T, { seed: 'c08s04-olive1', n: 60, area: [-30, -78, 90, -19], hf: hfO, kinds: ['round'], h: [3, 5], color: '#6e8452', trunk: '#5a4a32' }));
  g.add(K.forest(T, { seed: 'c08s04-olive2', n: 40, area: [-30, 19, 90, 70], hf: hfO, kinds: ['round'], h: [3, 5], color: '#6e8452', trunk: '#5a4a32' }));
  const tem = doric(T, { len: 26, wid: 12, nx: 11, nz: 6, colH: 5.0, colR: 0.45 });
  tem.position.set(74, hfO(74, -44) + 0.1, -44); tem.rotation.y = -0.2; tem.scale.setScalar(1.0);
  tem.userData.set(() => 5, 1, 1);
  g.add(tem);
  S.olyTemple = tem;
  // people: five runners (A), spectators (A), judge (B)
  S.runners = RUNNERS.map((R, i) => {
    const c = L.aPerson(T, M, i % 2 ? 'worker' : 'man', { top: '#f4efe0', bottom: i % 3 ? '#f4efe0' : '#e8dcc0', belt: '#c8902a', skin: L.SKIN[i % 5], hair: L.HAIR[i % 4], height: 1.7 - 0.02 * (i % 3) });
    g.add(c); return c;
  });
  S.spect = [];
  const kinds = ['man', 'robe', 'worker', 'woman', 'kid', 'man', 'robe', 'woman', 'worker', 'man'];
  kinds.forEach((kd, i) => {
    const c = L.aPerson(T, M, kd, { top: TUNIC[i % 6], bottom: TUNIC[(i + 2) % 6], belt: '#8a6a40', skin: L.SKIN[(i + 1) % 5], hair: L.HAIR[i % 4] });
    const x = 6 + i * 4.0 + (i % 2) * 1.2, z = -(7.6 + (i % 3) * 1.1);
    c.userData.home = { x, z, ry: 0 };
    g.add(c); S.spect.push(c);
  });
  S.judge = L.bPerson(T, { height: 1.7, skin: L.SKIN[2], robe: '#e8dfc8', top: '#e8dfc8', belt: '#c8902a', hair: '#3a2616' });
  g.add(S.judge);
  S.wreath = L.wreath(T); S.wreath.scale.setScalar(1.7);
  g.add(S.wreath);
  // near the finish camera (x 38-46) pegs stay 15+ m away; the near spectators are A people (review M3)
  S.crowdO = L.crowd(T, {
    seed: 'c08s04-crowdO', n: 150, colors: CROWD,
    place: (i, r) => { const side = r() < 0.6 ? -1 : 1; const x = lerp(-2, 56, r()), za = x > 26 ? lerp(15, 20, r()) : lerp(side < 0 ? 7.2 : 11, 16, r()); const z = side * za; return [x, hfO(x, z), z, side < 0 ? 0 : PI]; },
  });
  g.add(S.crowdO);
  T.scene.add(g);
  S.sets.oly = g;
}

function buildTheatre(T, S) {
  const { THREE } = T;
  const lo = T.quality < 0.75;
  const g = new THREE.Group();
  g.position.set(THE[0], THE[1], THE[2]);
  g.add(K.terrain(T, { w: 240, d: 240, nx: lo ? 100 : 150, nz: lo ? 100 : 150, hf: hfT, col: colT, z: 20 }));
  // stepped bowl: Lathe of the stair profile, half revolution on the -z side
  const prof = [[R0, 0]];
  for (let i = 0; i < NR; i++) { prof.push([tierR(i), tierH(i)]); prof.push([tierR(i + 1), tierH(i)]); }
  prof.push([RN + 0.4, tierH(NR - 1)], [RN + 0.4, -1.2]);
  const lg = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), lo ? 64 : 112, PI / 2 + 0.05, PI - 0.1); T.track(lg);
  const bowl = new THREE.Mesh(lg, K.mat(T, '#d9cfb8', { side: THREE.DoubleSide }));
  bowl.receiveShadow = true; bowl.castShadow = true;
  g.add(bowl);
  // orchestra floor + altar
  const fl = new THREE.Mesh(new THREE.CircleGeometry(9.5, 40), K.mat(T, '#d4bc90')); T.track(fl.geometry);
  fl.rotation.x = -PI / 2; fl.position.y = 0.03; fl.receiveShadow = true; g.add(fl);
  const ring = new THREE.Mesh(new THREE.RingGeometry(9.0, 9.5, 48), K.mat(T, '#b8a47c')); T.track(ring.geometry);
  ring.rotation.x = -PI / 2; ring.position.y = 0.05; g.add(ring);
  const altar = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.8, 0.9, 10), K.mat(T, '#cfc4a8')); T.track(altar.geometry);
  altar.position.set(0, 0.45, 0); altar.castShadow = true; g.add(altar);
  // stage building + side walls + small colonnade
  const st = K.mat(T, '#cdbf9c'), dk = K.mat(T, '#3a2c20');
  g.add(box(T, 30, 6.0, 3.2, st, 0, 3.0, 15.5));
  for (const x of [-8, 0, 8]) g.add(box(T, 2.2, 3.4, 0.3, dk, x, 1.7, 13.8));
  g.add(box(T, 32, 0.5, 3.8, K.mat(T, '#b8a47c'), 0, 6.25, 15.5));
  for (const sx of [-1, 1]) g.add(box(T, 1.6, 3.6, 13, st, sx * 12.4, 1.8, 7.8));
  const pg = new THREE.CylinderGeometry(0.26, 0.3, 3.2, 10); T.track(pg);
  const pil = new THREE.InstancedMesh(pg, K.mat(T, '#e0d6bc'), 9);
  const dm = new THREE.Object3D();
  for (let i = 0; i < 9; i++) { dm.position.set(-9 + i * 2.25, 1.6, 12.4); dm.updateMatrix(); pil.setMatrixAt(i, dm.matrix); }
  pil.castShadow = true; g.add(pil);
  g.add(box(T, 21, 0.4, 0.8, st, 0, 3.35, 12.4));
  g.add(K.forest(T, { seed: 'c08s04-theatre-trees', n: 70, area: [-90, -60, 90, 120], hf: hfT, kinds: ['round', 'conifer'], h: [3, 6], color: '#6a7c48', avoid: (x, z) => (z < 0 && Math.hypot(x, z) < RN + 3) || (Math.abs(x) < 30 && z > -2 && z < 22) }));
  // audience: instanced seated crowd, rows 4..21, ordered by row so the fill grows from the front
  const pts = [];
  const rr = T.rng('c08s04-seats');
  for (let i = 3; i < NR; i++) {
    const r = tierR(i) + 0.42, n = Math.floor(2 * 1.45 * r / 0.95);
    for (let j = 0; j < n; j++) {
      if (rr() < 0.18) continue;
      const a = -1.45 + 2.9 * (j + 0.5) / n;
      const x = r * Math.sin(a), z = -r * Math.cos(a);
      pts.push([x, tierH(i), z, L.heading(-x, -z)]);
    }
  }
  S.crowdT = L.crowd(T, { seed: 'c08s04-crowdT', n: Math.min(pts.length, 900), seated: true, colors: CROWD, place: (i, r, n) => pts[Math.floor(i * pts.length / n)] });
  g.add(S.crowdT);
  // front seated A (rows 5..9), actors + pipe player (B)
  S.auds = [];
  const aSeats = [[5, -0.55], [5, 0.62], [6, -0.2], [6, 0.9], [7, -0.9], [7, 0.35], [8, 0.0], [9, -0.62], [9, 0.78]];
  aSeats.forEach(([row, a], i) => {
    const kinds2 = ['man', 'robe', 'woman', 'worker', 'kid'];
    const c = L.aPerson(T, M, kinds2[i % 5], { top: TUNIC[i % 6], bottom: TUNIC[(i + 3) % 6], skin: L.SKIN[i % 5], hair: L.HAIR[i % 4] });
    const r = tierR(row) - 0.2;
    c.userData.seat = { x: r * Math.sin(a), y: tierH(row) - 0.46, z: -r * Math.cos(a), a };
    g.add(c); S.auds.push(c);
  });
  const robes = ['#c8902a', '#5a8a8a', '#b0583a'];
  S.actors = robes.map((rb, i) => {
    const c = L.bPerson(T, { height: 1.75, skin: L.SKIN[(i + 1) % 5], robe: rb, top: rb, belt: '#f0ead8', hair: L.HAIR[i % 4], outline: true });
    const mk = L.mask(T, i === 1 ? 'sad' : 'happy', 0.5);
    K.attach(c, 'head', mk); mk.position.set(0, 0.02, 0.21);
    g.add(c); return c;
  });
  S.pipeBlock = box(T, 1.0, 0.45, 0.8, K.mat(T, '#cfc4a8'), 6.0, 0.22, 1.4);
  g.add(S.pipeBlock);
  S.piper = L.bPerson(T, { height: 1.62, skin: L.SKIN[3], robe: '#e4d8bc', top: '#e4d8bc', belt: '#8a6a40', hair: '#2a1a10' });
  const pp = L.pipes(T); K.attach(S.piper, 'head', pp);
  g.add(S.piper);
  T.scene.add(g);
  S.sets.the = g;
}

function buildAcropolis(T, S) {
  const { THREE } = T;
  const lo = T.quality < 0.75;
  const g = new THREE.Group();
  g.position.set(ACR[0], ACR[1], ACR[2]);
  g.add(K.terrain(T, { w: 360, d: 320, nx: lo ? 90 : 130, nz: lo ? 80 : 116, hf: hfA, col: colA }));
  // city of low flat-roofed houses on the plain (instanced boxes)
  const hg = new THREE.BoxGeometry(1, 1, 1); T.track(hg);
  const nh = lo ? 50 : 90;
  const city = new THREE.InstancedMesh(hg, K.mat(T, '#d8c8a0'), nh);
  const rr = T.rng('c08s04-city'), dm = new THREE.Object3D(), cc = new THREE.Color();
  for (let i = 0; i < nh; i++) {
    let x, z, tries = 0;
    do { x = lerp(-130, 130, rr()); z = lerp(-60, 120, rr()); tries++; } while ((Math.hypot(x / 34, z / 24) < 2.05 || z > 100 - 0) && tries < 40);
    const s = 3 + rr() * 3;
    dm.position.set(x, hfA(x, z) + s * 0.3, z); dm.scale.set(s, s * 0.7, s * (0.8 + rr() * 0.6)); dm.rotation.y = rr() * 0.6; dm.updateMatrix();
    city.setMatrixAt(i, dm.matrix); city.setColorAt(i, cc.set(['#d8c8a0', '#c8b088', '#e0d4b4', '#b89c70'][i % 4]));
  }
  g.add(city);
  g.add(K.forest(T, { seed: 'c08s04-acr-olives', n: 50, area: [-120, -40, 120, 110], hf: hfA, kinds: ['round'], h: [3, 5], color: '#6e8452', avoid: (x, z) => Math.hypot(x / 34, z / 24) < 1.9 }));
  // the temple
  S.parth = doric(T, {});
  S.parth.position.set(0, 0, 0);
  g.add(S.parth);
  // crane at the south side, ropes
  S.crane = crane(T, { h: 7.8, jib: 4.0 });
  S.crane.position.set(-9, hfA(-9, 12), 12); S.crane.rotation.y = PI / 2;
  g.add(S.crane);
  const marble = K.mat(T, '#f2ecde');
  S.drum = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.62, 1.1, 14), marble); T.track(S.drum.geometry);
  S.drum.castShadow = true; g.add(S.drum);
  S.ropeV = L.rope(T); S.ropeM = L.rope(T); S.ropeG = L.rope(T);
  g.add(S.ropeV, S.ropeM, S.ropeG);
  // blocks and a drum lying about
  [[-4, 14, 0.3], [-2.6, 14.6, -0.4], [6, 15, 0.2], [10, 14, 0.7]].forEach(([x, z, r]) => { const b = box(T, 1.4, 0.9, 1.0, marble, x, hfA(x, z) + 0.45, z); b.rotation.y = r; g.add(b); });
  const dl = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.62, 1.1, 14), marble); T.track(dl.geometry);
  dl.rotation.z = PI / 2; dl.position.set(-5.8, hfA(-5.8, 13) + 0.62, 13.2); dl.castShadow = true; g.add(dl);
  // people: haulers + mason (B), carriers + planners (A)
  S.haul = [0, 1, 2].map((i) => { const c = L.bPerson(T, { height: 1.68, skin: L.SKIN[i + 1], kilt: ['#e8dcc0', '#d8c8a0', '#e8dcc0'][i], top: i === 1 ? '#c89a4a' : null, wrap: i === 2 ? '#e8dcc0' : null, hair: L.HAIR[i] }); g.add(c); return c; });
  S.mason = L.bPerson(T, { height: 1.68, skin: L.SKIN[0], kilt: '#d8c8a0', wrap: '#e8dcc0', band: '#8a6a40' });
  const mal = L.mallet(T); K.attach(S.mason, 'handR', mal);
  g.add(S.mason);
  S.carriers = [];
  for (let i = 0; i < 4; i++) {
    const c = L.aPerson(T, M, i % 2 ? 'worker' : 'man', { top: TUNIC[(i + 3) % 6], bottom: TUNIC[(i + 4) % 6], skin: L.SKIN[i % 5] });
    const blk = i % 2 ? L.basket(T) : box(T, 0.32, 0.26, 0.26, marble, 0, 0.13, 0);
    blk.position.y = 0.2; K.attach(c, 'head', blk);
    const k = c.userData.kind === 'gltf' ? 1 / c.userData.model.scale.x : 1;
    blk.position.set(0, 0.2 * k, 0);
    c.userData.k = k;
    g.add(c); S.carriers.push(c);
  }
  S.planners = [0, 1].map((i) => { const c = L.aPerson(T, M, i ? 'robe' : 'worker', { top: i ? '#e8dcc0' : '#d8c8a0', bottom: '#d8c8a0', skin: L.SKIN[i + 2] }); g.add(c); return c; });
  T.scene.add(g);
  S.sets.acr = g;
}

/** Layer texture painters for the road. */
function layerTex(T, kind, rep) {
  const { THREE } = T;
  const tex = T.canvasTexture(256, 256, (c) => {
    const r = T.rng('c08s04-layer-' + kind);
    if (kind === 'rubble') {
      c.fillStyle = '#6e685c'; c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 90; i++) { const v = 120 + Math.floor(r() * 70); c.fillStyle = `rgb(${v},${v - 6},${v - 18})`; c.beginPath(); c.ellipse(r() * 256, r() * 256, 12 + r() * 16, 9 + r() * 12, r() * 3, 0, TAU); c.fill(); }
    } else if (kind === 'gravel') {
      c.fillStyle = '#a89c84'; c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 900; i++) { c.fillStyle = r() < 0.5 ? '#8a7e68' : '#cdbfa0'; c.beginPath(); c.arc(r() * 256, r() * 256, 1.5 + r() * 3.5, 0, TAU); c.fill(); }
    } else if (kind === 'sand') {
      c.fillStyle = '#d6c294'; c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 700; i++) { c.fillStyle = r() < 0.5 ? '#c0aa78' : '#eadcb0'; c.fillRect(r() * 256, r() * 256, 2, 2); }
    } else {
      c.fillStyle = '#6a665c'; c.fillRect(0, 0, 256, 256);
      for (let row = 0; row < 4; row++) {
        let x = -(r() * 60);
        while (x < 256) { const w = 60 + r() * 60, v = 150 + Math.floor(r() * 36); c.fillStyle = `rgb(${v},${v - 6},${v - 18})`; c.fillRect(x + 3, row * 64 + 3, w - 6, 58); x += w; }
      }
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rep[0], rep[1]);
  return tex;
}

function buildRoad(T, S) {
  const { THREE } = T;
  const lo = T.quality < 0.75;
  const g = new THREE.Group();
  g.position.set(RD[0], RD[1], RD[2]);
  g.add(K.terrain(T, { w: 360, d: 300, nx: lo ? 80 : 120, nz: lo ? 70 : 100, hf: hfG, col: colG, x: 60, z: 0 }));
  g.add(K.forest(T, { seed: 'c08s04-road-pines', n: 80, area: [-40, -80, 150, 80], hf: hfG, kinds: ['conifer', 'round'], h: [4, 8], color: '#4a6a3a', avoid: (x, z) => Math.abs(z) < 9 }));
  const LEN = 220;
  const names = ['rubble', 'gravel', 'sand', 'slab'], widths = [5.8, 5.5, 5.3, 5.0];
  let base = -0.1;
  S.layers = names.map((nm, i) => {
    const h = LAYER_H[i];
    const geo = new THREE.BoxGeometry(LEN, h, widths[i]); T.track(geo); geo.translate(LEN / 2, h / 2, 0);
    const top = new THREE.MeshStandardMaterial({ map: layerTex(T, nm, [LEN / 5, 1]), roughness: 1, flatShading: true });
    const side = K.mat(T, ['#6e685c', '#a89c84', '#d6c294', '#8a867a'][i]);
    T.track(top);
    const m = new THREE.Mesh(geo, [side, side, top, side, side, side]);
    m.position.y = base; m.receiveShadow = true; m.castShadow = true;
    g.add(m);
    const sg = new THREE.PlaneGeometry(widths[i], h); T.track(sg); sg.translate(0, h / 2, 0);
    const sec = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ map: layerTex(T, nm, [2, 1]), roughness: 1 })); T.track(sec.material);
    sec.rotation.y = -PI / 2; sec.position.set(-0.02, base, 0);
    g.add(sec);
    const L1 = { m, sec, base, h };
    base += h;
    return L1;
  });
  S.kerbs = [-1, 1].map((s) => { const k = box(T, LEN, 0.36, 0.3, K.mat(T, '#7a766a'), LEN / 2, 0.8, s * 2.78); g.add(k); return k; });
  const mile = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 1.5, 8), K.mat(T, '#b8b09c')); T.track(mile.geometry);
  mile.position.set(16, 0.75, 3.7); mile.castShadow = true; g.add(mile);
  // builders (B)
  S.tamper = L.bPerson(T, { height: 1.7, skin: L.SKIN[0], kilt: '#b0583a', top: '#b0583a', hair: '#2a1a10' });
  S.rammer = L.rammer(T); S.tamper.add(S.rammer);
  S.hoer = L.bPerson(T, { height: 1.7, skin: L.SKIN[3], kilt: '#b0583a', top: '#b0583a', hair: '#3a2616' });
  const hoe = new THREE.Group();
  const hh = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.72, 8), K.mat(T, '#8a5e34', { flat: false })); T.track(hh.geometry); hh.position.y = -0.2; hoe.add(hh);
  const hb = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.04, 0.3), K.mat(T, '#6a5a48', { flat: false })); T.track(hb.geometry); hb.position.set(0, -0.56, 0.12); hb.rotation.x = -0.45; hoe.add(hb);
  K.attach(S.hoer, 'handR', hoe);
  S.layer = L.bPerson(T, { height: 1.7, skin: L.SKIN[1], kilt: '#b0583a', top: '#b0583a', hair: '#2a1a10' });
  S.slab = box(T, 0.9, 0.12, 0.6, K.mat(T, '#9a9488'), 0, 0, 0);
  g.add(S.tamper, S.hoer, S.layer, S.slab);
  // marching column (A): helmet, sack and slung shield, empty hands; trader + donkey cart
  S.march = [];
  for (let i = 0; i < 8; i++) {
    const c = L.aPerson(T, M, 'worker', { top: '#a8442e', bottom: '#7a4a30', vest: '#8a3a28', hat: '#a8822e', skin: L.SKIN[i % 5] });
    const k = c.userData.kind === 'gltf' ? 1 / c.userData.model.scale.x : 1;
    const shield = box(T, 0.5, 0.78, 0.07, K.mat(T, '#9a3a28', { flat: false }), 0, 0, 0);
    const sack = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), K.mat(T, '#c8b48a', { flat: false })); T.track(sack.geometry);
    K.attach(c, 'back', shield); shield.position.set(0, 0.0, -0.2 * k); shield.rotation.set(0, 0, 0);
    K.attach(c, 'back', sack); sack.position.set(0.12 * k, 0.12 * k, -0.34 * k); sack.scale.multiplyScalar(0.9);
    g.add(c); S.march.push(c);
  }
  S.trader = L.aPerson(T, M, 'man', { top: '#c8a070', bottom: '#8a6a48', skin: L.SKIN[2] });
  S.donkey = L.animal(T, 'donkey', { size: 0.8 });
  S.cart = L.cart(T);
  g.add(S.trader, S.donkey, S.cart);
  T.scene.add(g);
  S.sets.road = g;
}

function buildAqueduct(T, S) {
  const { THREE } = T;
  const lo = T.quality < 0.75;
  const g = new THREE.Group();
  g.position.set(AQ[0], AQ[1], AQ[2]);
  g.add(K.terrain(T, { w: 260, d: 260, nx: lo ? 90 : 130, nz: lo ? 90 : 130, hf: hfQ, col: colQ }));
  S.river = K.waterPlane(T, { w: 8, d: 260, color: '#4a7a88', repeat: [1, 30] });
  S.river.position.set(0, -0.1, 0); g.add(S.river);
  const stone = K.mat(T, '#e6d8ae'), stone2 = K.mat(T, '#dccc9e');
  const tiers = [
    { n: 4, w: 6.2, h: 6.2, aw: 4.6, ah: 4.8, depth: 4.6, y: 0, m: stone },
    { n: 7, w: 6.3, h: 5.2, aw: 4.8, ah: 4.2, depth: 3.8, y: 6.2, m: stone2 },
    { n: 33, w: 1.45, h: 2.3, aw: 0.9, ah: 1.7, depth: 2.2, y: 11.4, m: stone },
  ];
  const dm = new THREE.Object3D();
  tiers.forEach((tr, ti) => {
    const geo = L.archBay(T, { w: tr.w, h: tr.h, aw: tr.aw, ah: tr.ah, depth: tr.depth });
    const im = new THREE.InstancedMesh(geo, tr.m, tr.n);
    for (let i = 0; i < tr.n; i++) { dm.position.set((i - (tr.n - 1) / 2) * tr.w, tr.y, 0); dm.updateMatrix(); im.setMatrixAt(i, dm.matrix); }
    im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false;
    g.add(im);
  });
  S.chanBase = box(T, 50, 0.5, 2.4, stone, 0, AQ_Y - 0.25, 0);
  g.add(S.chanBase);
  for (const s of [-1, 1]) g.add(box(T, 50, 0.7, 0.35, stone2, 0, AQ_Y + 0.35, s * 1.05));
  S.chan = K.waterPlane(T, { w: 50, d: 1.8, color: '#6aa0b0', repeat: [14, 1] });
  S.chan.position.set(0, AQ_Y + 0.12, 0); g.add(S.chan);
  g.add(K.forest(T, { seed: 'c08s04-aq-trees', n: 40, area: [-110, -90, 110, 90], hf: hfQ, kinds: ['round', 'conifer'], h: [4, 8], color: '#5a7a3e', avoid: (x, z) => Math.abs(x) < 20 && Math.abs(z) < 12 }));
  // mini derrick on the middle ledge and the hoisted block; two haulers (B)
  S.derr = crane(T, { h: 3.4, jib: 1.4, k: 0.55 });
  S.derr.position.set(9.5, 11.4, -8.3); S.derr.rotation.y = PI / 2;     // jib points to -z (the camera side)
  g.add(S.derr);
  const wd = K.mat(T, '#7a5232', { flat: false });
  g.add(box(T, 4, 0.3, 8, wd, 9.5, 11.25, -5.9));
  for (const [px, pz] of [[7.7, -2.4], [11.3, -2.4], [7.7, -9.0], [11.3, -9.0]]) {
    const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 11.2, 6), wd); T.track(pl.geometry);
    pl.position.set(px, 5.6, pz); pl.castShadow = true; g.add(pl);
  }
  S.aqBlock = box(T, 1.0, 0.7, 0.8, K.mat(T, '#e0d4b4'), 0, 0, 0); g.add(S.aqBlock);
  S.aqRopeV = L.rope(T); S.aqRopeG = L.rope(T); g.add(S.aqRopeV, S.aqRopeG);
  S.aqHaul = [0, 1].map((i) => { const c = L.bPerson(T, { height: 1.68, skin: L.SKIN[i + 1], kilt: '#b0583a', top: '#b0583a', hair: L.HAIR[i] }); g.add(c); return c; });
  T.scene.add(g);
  S.sets.aq = g;
}

function buildColosseum(T, S) {
  const { THREE } = T;
  const lo = T.quality < 0.75;
  const g = new THREE.Group();
  g.position.set(COL[0], COL[1], COL[2]);
  g.add(K.terrain(T, { w: 420, d: 400, nx: lo ? 90 : 130, nz: lo ? 90 : 124, hf: hfG, col: colG }));
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(78, 56), K.mat(T, '#bba98a')); T.track(plaza.geometry);
  plaza.rotation.x = -PI / 2; plaza.position.y = 0.05; plaza.scale.set(1.15, 1, 1); plaza.receiveShadow = true; g.add(plaza);
  // facade: 4 instanced arcades around the ellipse
  const nb = lo ? 60 : 84;
  const dm = new THREE.Object3D();
  const storeys = [[0, 6.2, 3.9, 2.0, 5.0], [6.2, 6.0, 3.9, 2.0, 5.0], [12.2, 5.8, 3.7, 1.9, 4.8], [18.0, 5.0, 3.9, 0.9, 1.6]];
  const fm = [K.mat(T, '#d8c698'), K.mat(T, '#d2c092'), K.mat(T, '#ccba8c'), K.mat(T, '#c4b384')];
  storeys.forEach(([y0, h, w, aw, ah], si) => {
    const geo = L.archBay(T, { w: w, h, aw, ah, depth: 1.6 });
    const im = new THREE.InstancedMesh(geo, fm[si], nb);
    for (let i = 0; i < nb; i++) {
      const th = TAU * i / nb;
      const [px, pz] = colPt(th, 1);
      const nx = Math.cos(th) / AX, nz = Math.sin(th) / AZ;
      dm.position.set(px, y0, pz); dm.rotation.set(0, Math.atan2(nx, nz), 0); dm.scale.set(1, 1, 1); dm.updateMatrix();
      im.setMatrixAt(i, dm.matrix);
    }
    im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false;
    g.add(im);
  });
  const back = new THREE.Mesh(new THREE.CylinderGeometry(35.7, 35.7, 22.5, 72, 1, true), new THREE.MeshBasicMaterial({ color: '#8a7656', side: THREE.BackSide })); T.track(back.geometry); T.track(back.material);
  back.scale.set(AX / AZ, 1, 1); back.position.y = 11.25; g.add(back);
  // seating bowl (lathe, scaled to the ellipse), arena disc
  const prof = [[15, 0]];
  const NRW = 14;
  for (let i = 0; i < NRW; i++) { prof.push([15 + 1.2 * i, 0.9 * (i + 1)], [15 + 1.2 * (i + 1), 0.9 * (i + 1)]); }
  prof.push([34.6, 12.6], [35, 21], [36, 21], [36.2, 0]);
  const bg = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 72); T.track(bg);
  const bowl = new THREE.Mesh(bg, K.mat(T, '#cfc0a0', { side: THREE.DoubleSide }));
  bowl.scale.set(AX / AZ, 1, 1); bowl.receiveShadow = true; g.add(bowl);
  const arena = new THREE.Mesh(new THREE.CircleGeometry(15.4, 40), K.mat(T, '#d6c48e')); T.track(arena.geometry);
  arena.rotation.x = -PI / 2; arena.position.y = 0.06; arena.scale.set(AX / AZ, 1, 1); g.add(arena);
  // awning: masts + 36 trapezoid cloth panels sliding inward
  const nm = 36;
  const mg = new THREE.CylinderGeometry(0.14, 0.18, 4.5, 6); T.track(mg);
  const masts = new THREE.InstancedMesh(mg, K.mat(T, '#6a4a2a'), nm);
  for (let i = 0; i < nm; i++) { const th = TAU * (i + 0.5) / nm; const [px, pz] = colPt(th, 0.97); dm.position.set(px, 23.3 + 2.2, pz); dm.rotation.set(0, 0, 0); dm.scale.set(1, 1, 1); dm.updateMatrix(); masts.setMatrixAt(i, dm.matrix); }
  g.add(masts);
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, -0.5, 0, 0, 0.5, 1, -0.3, 0.3, 0, 0, -0.5, 1, -0.3, 0.3, 1, -0.3, -0.3]), 3));
  pg.computeVertexNormals(); T.track(pg);
  S.awn = new THREE.InstancedMesh(pg, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, side: THREE.DoubleSide, flatShading: true }), nm);
  const cc = new THREE.Color();
  for (let i = 0; i < nm; i++) S.awn.setColorAt(i, cc.set(i % 3 === 0 ? '#c8704a' : '#eadfc4'));
  S.awn.frustumCulled = false; T.track(S.awn.material);
  g.add(S.awn);
  S.awnD = dm;
  // trees around + crowd on the bowl
  g.add(K.forest(T, { seed: 'c08s04-col-pines', n: 50, area: [-170, -150, 170, 150], hf: hfG, kinds: ['round', 'conifer'], h: [5, 9], color: '#4a6a3a', avoid: (x, z) => Math.hypot(x / 1.2, z) < 84 }));
  const seats = [];
  const rr = T.rng('c08s04-colcrowd');
  for (let i = 2; i < NRW; i++) {
    const r = 15 + 1.2 * i + 0.55, n = Math.floor(TAU * r * 0.95 / 1.15);
    for (let j = 0; j < n; j++) {
      if (rr() < 0.15) continue;
      const th = TAU * (j + rr() * 0.5) / n;
      const x = r * Math.cos(th) * AX / AZ, z = r * Math.sin(th);
      seats.push([x, 0.9 * (i + 1), z, L.heading(-x, -z)]);
    }
  }
  S.crowdC = L.crowd(T, { seed: 'c08s04-crowdC', n: Math.min(seats.length, 1100), seated: true, colors: CROWD, place: (i, r, n) => seats[Math.floor(i * seats.length / n)] });
  g.add(S.crowdC);
  // front seated A on the rim rows (rim camera, south side), walkers on the plaza (A), sailors (B)
  S.rimA = [];
  [[-5.5, 12], [-3.2, 12], [-0.6, 12], [2.4, 12], [5.0, 12], [-8.0, 13]].forEach(([x, row], i) => {
    const c = L.aPerson(T, M, ['man', 'woman', 'robe', 'kid', 'worker', 'man'][i], { top: ['#b0583a', '#e8dcc0', '#c89a4a', '#5a8a8a', '#d8c8a0', '#8a6a48'][i], bottom: '#e0d4b4', skin: L.SKIN[i % 5] });
    c.userData.seat = { x, y: 0.9 * (row + 1) - 0.46, z: 15 + 1.2 * row - 0.15 };
    g.add(c); S.rimA.push(c);
  });
  S.walkers = [];
  for (let i = 0; i < 8; i++) {
    const c = L.aPerson(T, M, ['man', 'woman', 'worker', 'kid', 'robe', 'man', 'woman', 'worker'][i], { top: ['#e8dcc0', '#c89a4a', '#b0583a', '#5a8a8a', '#d8c8a0', '#8a6a48', '#e4d8bc', '#c8a070'][i], bottom: '#e0d4b4', skin: L.SKIN[i % 5], height: i === 3 ? 1.1 : undefined });
    g.add(c); S.walkers.push(c);
  }
  S.sailors = [0, 1, 2].map((i) => { const c = L.bPerson(T, { height: 1.7, skin: L.SKIN[i + 1], kilt: '#f0ead8', top: '#4a6a8a', wrap: '#f0ead8', band: '#4a6a8a', hair: L.HAIR[i], outline: false }); g.add(c); return c; });
  S.sRopes = [0, 1, 2].map(() => { const r = L.rope(T, { r: 0.025 }); g.add(r); return r; });
  T.scene.add(g);
  S.sets.col = g;
}

// ---------------------------------------------------------------------------------------
// per-frame poses (pure)
// ---------------------------------------------------------------------------------------

function hideAll(list) { list.forEach((o) => { o.visible = false; }); }

function poseOly(S, b, t) {
  const tt = b < 0 ? 0 : t;
  S.runners.forEach((C, i) => {
    const st = runnerState(i, tt);
    C.position.set(st.x, hfO(st.x, st.z), st.z);
    C.rotation.y = PI / 2;
    L.poseA(C, st.clip, tt, { phase: i * 0.31 });
  });
  const ld = leadX(tt), cheerOn = tt > RUN_T0 - 0.5;
  const cheerAt = (x) => (!cheerOn ? 0 : tt > 17.2 ? 1 : clamp(1.2 - Math.abs(ld - x) / 8, 0, 1));
  S.spect.forEach((C, i) => {
    const H = C.userData.home;
    C.position.set(H.x, hfO(H.x, H.z), H.z); C.rotation.y = 0;
    L.poseA(C, cheerAt(H.x) > 0.45 ? 'cheer' : 'idle', tt, { phase: i * 0.41 });
  });
  L.setCrowd(S.crowdO, tt, { cheer: (i, B) => (cheerAt(B.x) > 0.45 ? cheerAt(B.x) : 0), vis: 1 });
  // judge
  const offer = tt > 16.6 && tt < 19.6;
  S.judge.position.set(46.9, hfO(46.9, 0), 0); S.judge.rotation.y = -PI / 2;
  L.poseB(S.judge, offer ? 'offer' : 'stand', tt, {});
  // wreath: in the judge's hand, then 3 stepped frames to the winner's head
  const kk = tt >= 19.4 ? 1 : Math.floor(clamp((tt - 17.9) / 1.5, 0, 1) * 3) / 3;
  const hx = 46.45, hy = 1.28, hz = 0.2, ex = 45.2, ey = 1.64, ez = 0;
  S.wreath.visible = b >= 0 && tt > 12;
  S.wreath.position.set(lerp(hx, ex, kk), lerp(hy, ey, kk) + 0.22 * Math.sin(kk * PI), lerp(hz, ez, kk));
  S.wreath.rotation.set(0, 0, 0);
}

const ACT_SPOTS = [[-2.8, 3.6], [0.4, 5.0], [3.2, 3.4]];
function actorXZ(i, t) {
  const [x, z] = ACT_SPOTS[i];
  return t > 7.0 ? [x + 0.5 * Math.sin(t * 0.5 + i * 2), z + 0.3 * Math.cos(t * 0.4 + i)] : [x, z];
}
function poseTheatre(S, b, t) {
  const tt = b < 0 ? 0 : t;
  const fill = sseg(tt, 2.6, 8.0);
  const ap = tt > 13.6 ? 1 : 0;
  L.setCrowd(S.crowdT, tt, { vis: fill, bob: 0.01, cheer: (i, B) => (ap ? 0.6 + 0.4 * Math.sin(B.ph + tt * 3) : 0) });
  S.auds.forEach((C, i) => {
    const s = C.userData.seat;
    const show = fill > (i + 1) / (S.auds.length + 1) * 0.9 + 0.05;
    C.visible = show;
    C.position.set(s.x, s.y, s.z); C.rotation.y = L.heading(-s.x, -s.z);
    L.poseA(C, ap && i % 2 === 0 ? 'cheer' : 'sit', tt, { phase: i * 0.37 });
  });
  S.actors.forEach((C, i) => {
    const [x, z] = actorXZ(i, tt);
    C.visible = true;
    C.position.set(x, 0.03, z);
    C.rotation.y = PI + 0.25 * Math.sin(tt * 0.35 + i * 1.7) + (i - 1) * 0.2;
    L.poseB(C, 'act', tt, { speed: 0.42 + i * 0.07, phase: i * 0.31 });
  });
  S.piper.position.set(6.0, 0.03, 1.4); S.piper.rotation.y = PI + 0.5;
  L.poseB(S.piper, 'pipe', tt, { seat: 0.45 });
}

function poseAcropolis(S, b, t) {
  const tt = b < 0 ? 0 : t;
  const P = bld(tt);
  S.parth.userData.set((i) => {
    let n = Math.floor(5 * P * 1.35 - 1.7 * (i / S.parth.userData.NC));
    if (i === KC && tt < 8.4) n = 3 + (tt >= 5.9 ? 1 : 0);
    if (i === KC && tt >= 15.1) n = 3 + (tt >= 19.6 ? 1 : 0);
    return n;
  }, sseg(P, 0.78, 0.92), sseg(P, 0.92, 1.0));
  const U = S.parth.userData;
  const c = S.crane;
  const cb = c.position, tipL = c.userData.tip;
  const tip = [cb.x - 0 * tipL[0], cb.y + tipL[1], cb.z - tipL[0]];    // jib points to -z
  const k = lift1(tt), on = liftOn(tt);
  const colTop = U.y0 + 3 * U.colH / 5;
  const z = lerp(10.6, 8.0, sseg(k, 0.45, 1)), y = lerp(0.62, colTop + 0.55, sseg(k, 0, 1));
  const hooked = tt > (tt < 15.1 ? 1.2 : 15.8);
  const hung = tt > (tt < 15.1 ? 6.2 : 19.9);
  S.drum.visible = !hung;
  S.drum.position.set(-9, hooked ? y : 0.62, hooked ? z : 10.6);
  L.setRope(S.ropeV, tip, [-9, S.drum.position.y + 0.55, S.drum.position.z]); S.ropeV.visible = hooked && !hung;
  const baseTop = [cb.x, cb.y + 1.1, cb.z];
  const pz = 14.6 + 4 * sseg(k, 0, 1);
  L.setRope(S.ropeM, tip, baseTop); S.ropeM.visible = on;
  L.setRope(S.ropeG, baseTop, [-9, 1.08, pz - 0.5]); S.ropeG.visible = on;
  S.haul.forEach((C, i) => {
    const px = -9 + (i - 1) * 0.0, pzi = pz + i * 1.25;
    C.visible = true;
    C.position.set(px + (i - 1) * 0.55, hfA(px, pzi), pzi); C.rotation.y = PI;
    if (on && k < 1) L.poseB(C, 'haul', tt, { speed: -0.8, phase: i * 0.2 }); else L.poseB(C, 'stand', tt, { phase: i });
  });
  // mason
  S.mason.position.set(-5.2, hfA(-5.2, 14.4), 14.4); S.mason.rotation.y = 0.5;
  L.poseB(S.mason, 'chisel', tt, { strike: 0.5 + 0.5 * Math.sin(tt * 9) });
  // carriers walk up the path (-34 .. -10, from the plain), planners stand
  const close = tt >= 15.1;
  S.carriers.forEach((C, i) => {
    C.visible = !close || i < 1;
    const u = frac(tt * 0.045 + i * 0.27);
    const x = lerp(-62, -16, u), zz = lerp(46, 20, u) + i * 0.8;
    C.position.set(x, hfA(x, zz), zz); C.rotation.y = L.heading(46, -26);
    L.poseA(C, 'walk', tt, { phase: i * 0.3 });
  });
  S.planners.forEach((C, i) => {
    C.visible = !close;
    C.position.set(8 + i * 1.2, hfA(8 + i * 1.2, 15), 15); C.rotation.y = PI + 0.4 - i * 0.7;
    L.poseA(C, 'idle', tt, { phase: i * 0.5 });
  });
  S.haul.forEach((C) => { C.visible = true; });
  S.parth.visible = true;
}

function poseRoad(S, b, t) {
  const tt = b < 0 ? 0 : t;
  S.layers.forEach((Ly, i) => {
    const k = layerK(i, tt);
    Ly.m.scale.y = Math.max(1e-4, k); Ly.m.visible = k > 0;
    Ly.sec.scale.y = Math.max(1e-4, k); Ly.sec.visible = k > 0;
  });
  const top = roadTop(tt);
  S.kerbs.forEach((kb) => { kb.visible = tt > LAYER_T[2]; kb.position.y = top - 0.15; });
  // tamper (gravel stage), hoe worker (beside the road), slab layer
  const cyc = frac(tt * 1.1);
  const lift = cyc < 0.6 ? Math.sin(cyc / 0.6 * PI / 2) : Math.max(0, 1 - (cyc - 0.6) / 0.12);
  S.tamper.position.set(4.6, top, -1.2); S.tamper.rotation.y = -0.4;
  const rb = 0.55 * lift;
  L.poseB(S.tamper, 'tamp', tt, { h: rb + 0.95, drop: 1 - lift });
  S.rammer.position.set(0, rb, 0.3);
  S.hoer.position.set(3.4, 0.0, 3.6); S.hoer.rotation.y = 0.35;
  L.poseB(S.hoer, 'hoe', tt, { speed: 0.55, phase: 0.2 });
  const layNow = tt > 4.4 && tt < 5.4;
  S.layer.position.set(5.6, top, 1.2); S.layer.rotation.y = -0.9;
  L.poseB(S.layer, layNow ? 'lay' : 'stand', tt, {});
  const placed = tt > 5.2;
  S.slab.visible = tt > 4.2;
  S.slab.position.set(lerp(5.2, 5.9, placed ? 1 : 0), placed ? top + 0.06 : top + 0.7, lerp(0.7, 0.6, placed ? 1 : 0));
  // march column + trader, only on the finished road
  const full = tt > 5.6;
  S.march.forEach((C, i) => {
    C.visible = full;
    const row = Math.floor(i / 2), file = i % 2;
    const x = 12 + 1.6 * Math.max(0, tt - 5.6) - row * 2.4, z = file ? -0.8 : -1.9;
    C.position.set(x, roadTop(tt), z); C.rotation.y = PI / 2;
    L.poseA(C, 'walk', tt, { phase: i * 0.13, speed: 0.95 });
  });
  const tx = 36 - 1.1 * Math.max(0, tt - 5.6);
  S.trader.visible = S.donkey.visible = S.cart.visible = full;
  S.donkey.position.set(tx - 1.1, top, 2.0); S.donkey.rotation.y = -PI / 2;
  L.poseAnimal(S.donkey, tt, { gait: 'walk', speed: 0.8 });
  S.cart.position.set(tx + 1.6, top, 2.0); S.cart.rotation.y = -PI / 2;
  S.cart.userData.wheels.forEach((w) => { w.rotation.x = (tx * 1.9) % TAU; });
  S.trader.position.set(tx - 0.2, top, 0.9); S.trader.rotation.y = -PI / 2;
  L.poseA(S.trader, 'walk', tt, { phase: 0.4, speed: 0.9 });
  // builders go away when the column marches by
  S.tamper.visible = S.hoer.visible = S.layer.visible = true;
}

function poseAqueduct(S, b, t, time) {
  const tt = b < 0 ? 0 : t;
  K.setWater(S.river, -0.1, time, { flow: [0, 0.02] });
  K.setWater(S.chan, AQ_Y + 0.12, time, { flow: [0.05, 0] });
  const k = sseg(tt, 9.6, 16.0);
  const hx = 9.5, bz = -(8.3 + 0.77);
  const blkY = lerp(0.9, 11.4 + 0.5, k);
  S.aqBlock.position.set(hx, blkY, bz);
  const d = S.derr, tipW = [d.position.x, d.position.y + d.userData.tip[1], d.position.z - d.userData.tip[0]];
  L.setRope(S.aqRopeV, tipW, [hx, blkY + 0.35, bz]);
  const gz = -(6.6 - 3.0 * k);
  L.setRope(S.aqRopeG, tipW, [hx, 12.5, gz - 0.4]);
  S.aqHaul.forEach((C, i) => {
    C.position.set(hx - 0.5 + i * 1.0, 11.4, gz + i * 1.2); C.rotation.y = PI;
    if (k > 0 && k < 1) L.poseB(C, 'haul', tt, { speed: -0.8, phase: i * 0.2 }); else L.poseB(C, 'stand', tt, { phase: i });
  });
}

function poseCol(S, b, t) {
  const tt = b < 0 ? 0 : t;
  // awning: panels slide inward one after another (8 fps stepped), 15.2 .. 18.0
  const ts = step(tt, 8);
  const nm = 36, dm = S.awnD;
  for (let i = 0; i < nm; i++) {
    const th = TAU * (i + 0.5) / nm;
    const [px, pz] = colPt(th, 0.97);
    const p = sseg(ts, 15.2 + i * 0.06, 16.4 + i * 0.06);
    const len = 20 * Math.max(p, 1e-4);
    dm.position.set(px, 23.4, pz);
    dm.rotation.set(0, Math.atan2(AZ * Math.sin(th), -AX * Math.cos(th)), 0);
    dm.scale.set(len, 1, 3.7);
    dm.updateMatrix(); S.awn.setMatrixAt(i, dm.matrix);
  }
  S.awn.instanceMatrix.needsUpdate = true;
  L.setCrowd(S.crowdC, tt, { vis: 1, bob: 0.01 });
  const rim = tt >= 8.5 && tt < 13.1;
  S.rimA.forEach((C, i) => {
    C.visible = rim;
    const s = C.userData.seat;
    C.position.set(s.x, s.y, s.z); C.rotation.y = PI;
    L.poseA(C, 'sit', tt, { phase: i * 0.4 });
  });
  const plz = tt >= 13.1;
  S.walkers.forEach((C, i) => {
    C.visible = plz;
    const lane = -26 + i * 6.5 + (i % 2) * 2;
    const th = PI / 2 - 0.35 + (i - 3.5) * 0.14;
    const [ex, ez] = colPt(th, 1.12);
    const u = clamp((tt - 13.1 - i * 0.18) / 3.4, 0, 1);
    const sx = ex + 9 * (1 - u) * Math.cos(th + 0.4), sz = ez + 15 * (1 - u) + 1.4;
    C.position.set(sx, 0.05, sz); C.rotation.y = L.heading(ex - sx, ez - sz + 0.001);
    L.poseA(C, u < 0.97 ? (i === 3 ? 'run' : 'walk') : 'idle', tt, { phase: i * 0.27 });
    if (i === 3 && u < 0.97) C.position.x -= 0.0;
  });
  S.sailors.forEach((C, i) => {
    C.visible = plz;
    const th = PI / 2 + 0.28 + i * 0.1;
    const [ex, ez] = colPt(th, 1.2);
    const back = 2.2 * sseg(tt, 14.6, 17.8);
    C.position.set(ex + i * 0.9, 0.05, ez + 2.0 + back); C.rotation.y = PI;
    if (tt > 14.6 && tt < 18.0) L.poseB(C, 'haul', tt, { speed: -0.6, phase: i * 0.25 }); else L.poseB(C, 'stand', tt, { phase: i });
    const top = colPt(TAU * (30 + i * 2 + 0.5) / 36, 0.97);
    const hand = [C.position.x, 1.15, C.position.z - 0.45];
    L.setRope(S.sRopes[i], hand, [top[0], 25.3, top[1]]);
    S.sRopes[i].visible = plz;
  });
}

// ---------------------------------------------------------------------------------------
// module
// ---------------------------------------------------------------------------------------

export default {
  id: 'c08s04',
  mode: '3d',
  images: {
    olympia: 'c08/olympia_stadium', wreath: 'c08/olive_wreath', theatre: 'c08/epidaurus_theatre', parthenon: 'c08/parthenon',
    appia: 'c08/via_appia', gard: 'c08/pont_du_gard', colosseum: 'c08/colosseum',
  },
  ambient: { name: 'wind', vol: 0.1 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Xem các vận động viên chạy', hotspot: { x: 960, y: 560 },
      sfx: [{ at: 0.3, name: 'wind', opts: { dur: 2, vol: 0.1 } }, ...[10.4, 10.9, 11.4, 11.9, 12.4, 12.9, 13.4, 13.9].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.1, pitch: 1.6 } })),
        { at: 11.0, name: 'whoosh', opts: { vol: 0.12 } }, { at: 16.3, name: 'chime', opts: { vol: 0.3 } }, { at: 19.0, name: 'sparkle', opts: { vol: 0.25 } }, { at: 21.5, name: 'chirp', opts: { vol: 0.15 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Xem nhà hát ngoài trời', hotspot: { x: 1400, y: 360 },
      sfx: [{ at: 0.3, name: 'wind', opts: { dur: 2, vol: 0.08 } }, { at: 2.6, name: 'whoosh', opts: { vol: 0.12 } }, { at: 6.0, name: 'chime', opts: { vol: 0.2 } }, { at: 6.6, name: 'chime', opts: { vol: 0.2, pitch: 1.25 } },
        ...[13.7, 13.9, 14.1, 14.3, 14.5].map((at) => ({ at, name: 'pop', opts: { vol: 0.12 } })), { at: 13.2, name: 'sparkle', opts: { vol: 0.2 } }, { at: 11.8, name: 'chime', opts: { vol: 0.28 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Bấm để thấy dựng đền Parthenon', hotspot: { x: 960, y: 380 },
      sfx: [{ at: 0.3, name: 'wind', opts: { dur: 2, vol: 0.08 } }, { at: 1.6, name: 'hum', opts: { vol: 0.12, dur: 3 } }, { at: 5.9, name: 'impact', opts: { vol: 0.15 } },
        ...[3.0, 3.6, 4.2, 4.8].map((at) => ({ at, name: 'pop', opts: { vol: 0.1, pitch: 1.3 } })), { at: 9.4, name: 'sparkle', opts: { vol: 0.2 } }, { at: 11.6, name: 'chime', opts: { vol: 0.28 } }, { at: 16.2, name: 'hum', opts: { vol: 0.12, dur: 3 } }, { at: 19.6, name: 'impact', opts: { vol: 0.15 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Xem con đường La Mã', hotspot: { x: 1500, y: 620 },
      sfx: [{ at: 0.3, name: 'wind', opts: { dur: 2, vol: 0.08 } }, ...[2.4, 2.9, 3.4, 3.9, 4.4].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.15 } })), { at: 5.3, name: 'impact', opts: { vol: 0.12 } },
        ...[6.4, 6.9, 7.4, 7.9, 8.4].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.1, pitch: 1.2 } })), { at: 9.0, name: 'whoosh', opts: { vol: 0.12 } }, { at: 10.0, name: 'water', opts: { dur: 3, vol: 0.12 } }, { at: 14.6, name: 'chime', opts: { vol: 0.3 } }] },
    { id: 'b5', duration: DUR[4], hint: 'Xem công trình Colosseum khổng lồ', hotspot: { x: 960, y: 420 },
      sfx: [{ at: 0.5, name: 'whoosh', opts: { vol: 0.12 } }, { at: 3.0, name: 'wind', opts: { dur: 2, vol: 0.1 } }, { at: 6.0, name: 'chirp', opts: { vol: 0.15 } }, { at: 9.0, name: 'hum', opts: { vol: 0.12, dur: 2 } },
        { at: 11.5, name: 'sparkle', opts: { vol: 0.2 } }, { at: 15.2, name: 'sparkle', opts: { vol: 0.2 } }, { at: 17.8, name: 'chime', opts: { vol: 0.28 } }] },
    { id: 'b6', duration: DUR[5], hint: 'Xem lại cả chương nhỏ', hotspot: { x: 960, y: 420 }, recap: { title: 'Tóm tắt', at: { 0: 19.6, 1: 14.4, 2: 11.6, 3: 6.0, 4: 20.0 } },
      sfx: [...[1.0, 6.2, 10.4, 12.4, 16.0].map((at) => ({ at, name: 'chime', opts: { vol: 0.3 } })), { at: 20.0, name: 'whoosh', opts: { vol: 0.15 } }] },
  ],

  init3d(T, S) {
    S.T3 = T;
    S.A = K.atmosphere(T, { preset: 'day', shadowBox: 58 });
    S.sets = {};
    buildOlympia(T, S);
    buildTheatre(T, S);
    buildAcropolis(T, S);
    buildRoad(T, S);
    buildAqueduct(T, S);
    buildColosseum(T, S);
  },

  init(S, g) {
    K.bindImages(S, g);
  },

  render3d(T, b, t, S) {
    const set = setOf(b, t);
    for (const k of Object.keys(S.sets)) S.sets[k].visible = k === set && b < 5;
    const P = camFor(b, t), Q = ANCH[set];
    K.setCam(T, { p: [P.p[0] + Q[0], P.p[1] + Q[1], P.p[2] + Q[2]], l: [P.l[0] + Q[0], P.l[1] + Q[1], P.l[2] + Q[2]], f: P.f }, T.time, set === 'col' ? 0.2 : 0.06);
    K.applyAtmosphere(T, S.A, palFor(T, b, t), { anchor: anchorFor(set, b, t), keyDist: 70 });
    if (b >= 5) return;
    if (set === 'oly') poseOly(S, b, t);
    else if (set === 'the') poseTheatre(S, b, t);
    else if (set === 'acr') poseAcropolis(S, b, t);
    else if (set === 'road') poseRoad(S, b, t);
    else if (set === 'aq') poseAqueduct(S, b, t, T.time);
    else poseCol(S, b, t);
  },

  render(g, b, t, S) {
    const T3 = g.three;
    const era = 'Khoảng 2.800 đến 1.900 năm trước';
    if (b < 0) { g.text.era(era, g.p(t, 0.2, 1.4), { sub: 'Hy Lạp và La Mã' }); K.motes(g, 'c08s04-intro', '#fff0d0', 24, 0.3); return; }
    if (b === 0) {
      g.text.era(era, g.p(t, 0.2, 1.2) * (1 - g.p(t, 3.5, 4.5)));
      K.chip(g, 'Ô-lim-pi-a, Hy Lạp', 960, 150, { size: 34, alpha: win(t, 0.6, 5.6), border: '#ffd27a', icon: '📍' });
      K.chip(g, 'cứ 4 năm một lần', 960, 215, { size: 30, alpha: win(t, 2.6, 5.6), border: '#ffd27a' });
      K.chip(g, 'khoảng 2.800 năm trước', 960, 150, { size: 34, alpha: win(t, 6.4, 10.4), border: '#ffd27a' });
      K.photoCard(g, 'olympia', 1470, 400, 520, { rot: 0.02, alpha: win(t, 7.0, 10.6), caption: 'sân chạy Ô-lim-pi-a ngày nay' });
      K.chip(g, 'giải thưởng: vòng lá ô-liu', 960, 150, { size: 34, alpha: win(t, 16.6, 20.6), border: '#9ad06a' });
      K.photoCard(g, 'wreath', 1620, 420, 230, { rot: -0.05, alpha: win(t, 18.0, 23.5), caption: 'vòng lá ô-liu' });
      K.chip(g, 'Thế vận hội Ô-lim-píc ngày nay mang tên từ đây', 900, 150, { size: 30, alpha: win(t, 20.6, 40), border: '#ffd27a' });
      return;
    }
    if (b === 1) {
      g.text.era(era, g.p(t, 0.2, 1.0) * (1 - g.p(t, 2.0, 3.0)));
      K.chip(g, 'nhà hát ngoài trời, dựng ngay trên sườn đồi', 960, 150, { size: 32, alpha: win(t, 3.0, 8.0), border: '#ffd27a' });
      if (T3) {
        const a0 = actorXZ(0, t), a1 = actorXZ(1, t);
        K.pin(g, 'mặt nạ vui', W(THE, a0[0], 2.15, a0[1]), 70, { alpha: win(t, 8.8, 11.2), size: 28, border: '#ffd27a' });
        K.pin(g, 'mặt nạ buồn', W(THE, a1[0], 2.15, a1[1]), 70, { alpha: win(t, 9.2, 11.2), size: 28, border: '#a8c8ff' });
        K.pin(g, 'sân khấu', W(THE, 0, 3.4, 9), 60, { alpha: win(t, 13.6, 19), size: 28, border: '#ffd27a' });
        K.pin(g, 'hàng trên cùng', W(THE, 0, 9.4, -25), 60, { alpha: win(t, 13.6, 19), size: 28, border: '#ffd27a' });
        const a = T3.project(W(THE, 0, 3.4, 9)), z = T3.project(W(THE, 0, 9.4, -25));
        if (a.visible && z.visible && t > 13.4) {
          const ctx = g.ctx;
          ctx.save();
          ctx.strokeStyle = '#ffe4a8'; ctx.lineWidth = 6; ctx.lineCap = 'round';
          for (let i = 0; i < 3; i++) {
            const u = frac((t - 13.6) * 0.45 + i / 3);
            const x = lerp(a.x, z.x, u), y = lerp(a.y, z.y, u);
            ctx.globalAlpha = 0.85 * (1 - u) * win(t, 13.6, 19);
            ctx.beginPath(); ctx.arc(x, y, 14 + 40 * u, -2.4, -0.7); ctx.stroke();
          }
          ctx.restore();
        }
      }
      K.chip(g, 'đứng ở trên cùng vẫn nghe rõ', 960, 215, { size: 30, alpha: win(t, 14.2, 19), border: '#ffe4a8' });
      K.photoCard(g, 'theatre', 1480, 430, 500, { rot: 0.02, alpha: win(t, 11.6, 19.2), caption: 'nhà hát Ê-pi-đau-rốt ngày nay' });
      return;
    }
    if (b === 2) {
      g.text.era(era, g.p(t, 0.2, 1.0) * (1 - g.p(t, 2.0, 3.0)));
      K.chip(g, 'khoảng 2.450 năm trước', 960, 150, { size: 34, alpha: win(t, 0.8, 7.4), border: '#ffd27a' });
      K.chip(g, 'đá cẩm thạch trắng', 960, 150, { size: 34, alpha: win(t, 8.8, 11.0), border: '#f0ead8' });
      K.chip(g, 'người xưa tin: nữ thần A-tê-na che chở thành phố', 900, 150, { size: 30, alpha: win(t, 11.2, 15.0), border: '#ffd27a' });
      K.photoCard(g, 'parthenon', 1590, 420, 300, { rot: 0.03, alpha: win(t, 11.4, 15.0), caption: 'đền Parthenon ngày nay, A-ten' });
      K.chip(g, 'dây thừng và cần cẩu gỗ', 960, 150, { size: 34, alpha: win(t, 15.8, 20.5), border: '#c8a070' });
      K.dip(g, bump(t, 15.1, 0.6));
      return;
    }
    if (b === 3) {
      if (t < CUT_AQ) {
        g.text.era(era, g.p(t, 0.2, 1.0) * (1 - g.p(t, 2.0, 3.0)));
        if (T3) {
          const ys = [0.24, 0.63, 0.87, 1.05], txt = ['đá to', 'sỏi', 'cát', 'đá lát'], cols = ['#c8b8a0', '#d8c8a0', '#e8d8a8', '#b8b0a0'];
          txt.forEach((s, i) => K.pin(g, s, W(RD, -0.1, ys[i] - 0.0, i % 2 ? 2.6 : -2.6), 60 + (i % 2) * 45, { alpha: win(t, LAYER_T[i] + 0.5, LAYER_T[i] + 1.9), size: 30, border: cols[i], dx: i % 2 ? 60 : -60 }));
        }
        K.chip(g, 'nước mưa chảy ra hai bên', 960, 215, { size: 30, alpha: win(t, 5.2, 8.6), border: '#9ac8ff' });
        K.chip(g, 'lính La Mã đi trên đường', 960, 150, { size: 32, alpha: win(t, 6.4, 8.9), border: '#ffd27a' });
      } else {
        K.chip(g, 'cầu dẫn nước: dốc rất thoai thoải', 960, 150, { size: 32, alpha: win(t, 9.6, 12.8), border: '#9ac8ff' });
        K.chip(g, 'đưa nước sạch về thành phố', 960, 215, { size: 30, alpha: win(t, 10.8, 12.8), border: '#9ac8ff' });
        K.photoCard(g, 'appia', 1590, 430, 330, { rot: 0.03, alpha: win(t, 14.6, 22), caption: 'đường Áp-pi-a ngày nay' });
        K.photoCard(g, 'gard', 400, 330, 560, { rot: -0.02, alpha: win(t, 17.4, 22.5), caption: 'cầu dẫn nước Pông đuy Ga (Pháp)' });
        K.chip(g, 'đường Áp-pi-a: hơn 2.300 năm tuổi', 960, 150, { size: 34, alpha: win(t, 14.6, 22.4), border: '#ffd27a', icon: '✨' });
      }
      K.dip(g, bump(t, CUT_AQ, 0.5));
      return;
    }
    if (b === 4) {
      g.text.era(era, g.p(t, 0.2, 1.0) * (1 - g.p(t, 2.0, 3.0)));
      K.chip(g, 'khoảng 1.950 năm trước · Rô-ma', 960, 150, { size: 34, alpha: win(t, 0.8, 8.0), border: '#ffd27a' });
      K.chip(g, 'khoảng 50.000 chỗ ngồi', 960, 150, { size: 34, alpha: win(t, 9.0, 13.0), border: '#ffd27a' });
      if (T3 && t > 13.1 && t < 17.6) {
        [-0.34, -0.12, 0.1].forEach((d, i) => {
          const [x, z] = colPt(PI / 2 + d, 1.0);
          K.pin(g, ['XXVIII', 'XXIX', 'XXX'][i], W(COL, x, 3.0, z + 0.9), 60, { alpha: win(t, 13.6 + i * 0.3, 17.4), size: 28, border: '#ffd27a' });
        });
      }
      K.chip(g, 'lối vào có đánh số, như tấm vé ngày nay', 960, 150, { size: 32, alpha: win(t, 13.4, 17.0), border: '#ffd27a' });
      K.chip(g, 'mái che nắng bằng vải', 960, 215, { size: 30, alpha: win(t, 16.0, 18.0), border: '#eadfc4' });
      K.photoCard(g, 'colosseum', 1500, 400, 520, { rot: 0.02, alpha: win(t, 18.0, 23.5), caption: 'Colosseum ngày nay, Rô-ma' });
      K.chip(g, 'bê tông La Mã và vòm cuốn', 960, 150, { size: 32, alpha: win(t, 18.4, 23.5), border: '#ffd27a' });
      K.dip(g, Math.max(bump(t, 8.5, 0.5), bump(t, 13.1, 0.5)));
    }
  },
};
