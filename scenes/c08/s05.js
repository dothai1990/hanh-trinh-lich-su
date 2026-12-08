/**
 * scenes/c08/s05.js — c08s05 "Vạn Lý Trường Thành" (three.js, mode '3d', people rule A+B of 2026-10-16).
 *
 * Role:      intro: a long dark ridge in morning mist, one tower catches the sun; b1 a flyover of a brick
 *            wall on its ridge, then a relief map of the north (parchment frame, mountains, river, coast)
 *            where three wall lines light up one after another (many small early walls, the Qin line, the
 *            Ming line; tubes revealed by draw range); b2 a rammed-earth building site: three rounded workers
 *            (B) tamp earth between plank frames with wooden rammers (each in his own spot, rammers go
 *            straight down into the earth), one rounded worker carries baskets on a yoke, glTF workers (A)
 *            carry baskets up a ramp and tip them, the frame slides on to join the old wall (stepped) and
 *            the earth layers rise; REAL Han rammed-earth wall card; b3 watchtowers: a rounded keeper (B)
 *            lights a beacon with a short torch at arm's length, smoke rises (instanced puffs), the next
 *            towers light in a relay, day turns to dusk and the smoke to fire, a rounded rider (B) gallops on
 *            a rounded horse along the road, a glTF trader (A) and two REAL camel cut-outs pass a gate; REAL
 *            beacon-tower card; b4 the camera rises from a tower (a glTF child looks up), 2D ruler bars, a
 *            cut to a procedurally painted Earth in low orbit with a magnifier ring that finds nothing, a
 *            cut to the Moon's horizon with a tiny Earth, then orbit again; b5 today: a restored stair wall
 *            in autumn, glTF visitors in the models' own colours climb the steps, rest and wave; REAL Mutianyu
 *            card; b6 engine recap montage.
 * Inputs:    3D scene contract (js/core/three3d.js header); kit js/fx3d (K); helpers ./_lib_b.js (L);
 *            narration content/narration/c08.json; images c08/han_wall_ruins, beacon_tower, great_wall and
 *            the chapter-10 camel cut-out c10/bactrian_camel (read-only reuse); glTF people parsed at load.
 * Outputs:   default export scene module.
 * Invariants: render3d/render are pure in (b, t); render3d resets everything it animates and never creates
 *            or disposes objects; stop-motion pieces use step(); labels at y <= ~820. Child safety (storyboard
 *            section 4): nobody holds a weapon (rammers, yoke, short torch only), no raiders, armies, arrows
 *            or battles, the torch flame only touches the beacon stack at arm's length, rammers stay
 *            at least 3 m apart and always point straight down, no death or hardship numbers, no forward
 *            reference to later chapters; the Moon/orbit shots show only space.
 * Failure:   without WebGL the engine shows its friendly 2D frame; render() tolerates g.three = null; a
 *            missing glTF model falls back to the rounded person of the same palette; a missing camel
 *            image leaves the camels invisible (K.cutout is empty until bound).
 */
import * as K from '../../js/fx3d/index.js';
import * as L from './_lib_b.js';

const { TAU, clamp, lerp, seg, sseg, win, step } = K;
const PI = Math.PI;

const M = await K.preloadCharacters(L.MODEL_URLS);

const DUR = [18, 22, 22, 22, 23, 23];
const WALL = [0, 0, 0], MAP = [900, 0, 0], SITE = [-900, 0, 0], ORB = [0, 0, 900], TOD = [0, 0, -900], MOON = [900, 0, 900];
const ANCH = { wall: WALL, map: MAP, site: SITE, orb: ORB, tod: TOD, moon: MOON };
const W = (A, x, y, z) => ({ x: A[0] + x, y: A[1] + y, z: A[2] + z });
const frac = (x) => x - Math.floor(x);
const bump = (t, c, w) => clamp(1 - Math.abs(t - c) / w, 0, 1);
const sm = K.smooth;

const MING = ['#4a5a6a', '#5a6a7a', '#3e4e5e', '#566676'];       // Ming blue-grey coats
const QIN = ['#2e2a2a', '#4a3a2a', '#3a302a'];                     // Qin dark robes

// ---------------------------------------------------------------------------------------
// land (pure, set-local)
// ---------------------------------------------------------------------------------------

// ridge wall (b1 flyover, b3 beacons, b4 start): wall path z = zc(x) along +x, ground = ridge height
const zc = (x) => 14 * Math.sin(x / 42) + 6 * Math.sin(x / 17 + 1);
const GATE_X = 40;
const ridgeH = (x) => 24 + 7 * Math.sin(x / 31 + 0.5) + 5 * K.vnoise(x / 20, 3) - 12 * Math.exp(-(((x - GATE_X) / 12) ** 2));
function hfW(x, z) {
  const d = z - zc(x);
  const r = ridgeH(x) * Math.exp(-((d / 20) ** 2));
  const far = 45 * sseg(Math.abs(d), 55, 230) * (0.45 + K.vnoise(x / 55, z / 55));
  return r + far + 1.2 * (K.vnoise(x / 7, z / 7) - 0.5);
}
const groundW = (x) => hfW(x, zc(x));
function colW(x, z, y) {
  const n = 0.07 * (K.vnoise(x / 4, z / 4) - 0.5);
  if (y > 22) return [0.58 + n, 0.52 + n, 0.42 + n];
  if (y > 12) return [0.55 + n, 0.55 + n, 0.32];
  return [0.5 + n, 0.55 + n, 0.28];
}
const WALL_H = 5.4, WALL_W = 4.4, BURY = 1.2;
const wallTop = (x) => groundW(x) + WALL_H - BURY;
const TOWER_X = [-50, -14, 22, 58, 94, 130, 166, 202, 238];
const BEACON_X = [22, 94, 166, 238];
const BEACON_H = 11, TOWER_H = 8;
const beaconTop = (i) => groundW(BEACON_X[i]) + BEACON_H - BURY;
const BEACON_ON = [5.3, 11.9, 13.5, 15.1];

// map tile
const MAP_W = 84, MAP_D = 58;
const coastX = (z) => 28 + 4 * Math.sin(z / 6);
const riverZ = (x) => 10 + 4 * Math.sin(x / 9);
function hfM(x, z) {
  const north = 3.4 * sseg(-z, 2, 22) * (0.55 + K.vnoise(x / 6, z / 6));
  const hills = 1.2 * K.vnoise(x / 9, z / 9);
  return (x > coastX(z) ? -0.2 : north + hills);
}
function colM(x, z, y) {
  const n = 0.05 * (K.vnoise(x / 3, z / 3) - 0.5);
  if (x > coastX(z)) return [0.3, 0.5, 0.64];
  if (Math.abs(z - riverZ(x)) < 0.8) return [0.28, 0.5, 0.7];
  if (y > 2.2) return [0.62 + n, 0.5 + n, 0.36];
  if (z < 0) return [0.7 + n, 0.6 + n, 0.38];
  return [0.52 + n, 0.62 + n, 0.34];
}
const QIN_Z = (x) => -12 + 2.4 * Math.sin(x / 7);
const MING_Z = (x) => -6.5 + 3 * Math.sin(x / 9 + 1);
const EARLY = [[-36, -14, -28, -17], [-24, -18, -16, -15], [-10, -13, -2, -12], [2, -17, 9, -15], [14, -12, 21, -13], [-32, -6, -25, -4], [8, -5, 14, -7]];

// rammed-earth site: a flat loess plateau
function hfS(x, z) {
  const az = Math.abs(z);
  return 0.25 * (K.vnoise(x / 8, z / 8) - 0.5) + 16 * sseg(az, 34, 90) * (0.5 + K.vnoise(x / 30, z / 30)) + 10 * sseg(Math.abs(x), 90, 160) * K.vnoise(x / 40, 5);
}
function colS(x, z, y) { const n = 0.07 * (K.vnoise(x / 4, z / 4) - 0.5); return y > 4 ? [0.74 + n, 0.58 + n, 0.34] : [0.82 + n, 0.68 + n, 0.42]; }
const EARTH_H = 2.2, FRAME_LEN = 12;
const frameX = (t) => 12 * Math.floor(sseg(t, 7.9, 10.5) * 6 + 1e-6) / 6;           // the frame slides on, stepped
const earthH = (t) => EARTH_H + 0.3 * Math.floor(sseg(t, 10.8, 15.2) * 3 + 1e-6) / 3;

// today: restored stair wall climbing a ridge
const T_X0 = -12, T_DS = 0.9, T_RISE = 0.22;
const tzc = (x) => 4 * Math.sin(x / 18);
const tIdx = (i) => (i < 40 ? i : i < 47 ? 40 : i - 7);          // a flat landing of 7 treads
const tTop = (i) => T_RISE * (tIdx(i) + 1);
function tY(x) {                                                   // pure walking height at x
  const u = (x - T_X0) / T_DS + 0.5;
  const i = Math.floor(u), f = u - i;
  const a = tTop(Math.max(i, 0)), b = tTop(Math.max(i + 1, 0));
  return lerp(a, b, sm(clamp((f - 0.6) / 0.4, 0, 1)));
}
function hfT(x, z) {
  const d = z - tzc(x);
  const g = tY(clamp(x, T_X0, 62)) - 0.4;
  return g - 24 * (1 - Math.exp(-((d / 15) ** 2))) + 55 * sseg(Math.abs(d), 70, 230) * (0.4 + K.vnoise(x / 60, z / 60)) + 1.5 * (K.vnoise(x / 6, z / 6) - 0.5);
}
function colT(x, z, y) {
  const n = K.vnoise(x / 38, z / 38), m = 0.02 * (K.vnoise(x / 3, z / 3) - 0.5);
  const G = [0.38, 0.5, 0.2], Y = [0.8, 0.64, 0.2], O = [0.84, 0.42, 0.14];
  const k = K.smooth(clamp((n - 0.25) / 0.5, 0, 1));
  const a = k < 0.5 ? G : Y, b = k < 0.5 ? Y : O, u = k < 0.5 ? k * 2 : (k - 0.5) * 2;
  return [lerp(a[0], b[0], u) + m, lerp(a[1], b[1], u) + m, lerp(a[2], b[2], u)];
}

// ---------------------------------------------------------------------------------------
// camera + palette
// ---------------------------------------------------------------------------------------

const cp = (x, dy, dz) => [x, groundW(x) + dy, zc(x) + dz];
function camFor(b, t) {
  if (b < 0) return { p: [-40, groundW(-40) + 20, zc(-40) - 42], l: [20, groundW(20) + 4, zc(20)], f: 48 };
  if (b === 0) {
    if (t < 4.2) {
      const p = K.flyover({ pts: [[-36, groundW(-36) + 14, zc(-36) - 16], [-6, groundW(-6) + 13, zc(-6) - 15], [24, groundW(24) + 13, zc(24) - 15], [52, groundW(52) + 15, zc(52) - 17]], t0: 0, t1: 4.2, ahead: 0.18, f: 52 })(t);
      return p;
    }
    return K.camAt([{ t: 4.2, p: [0, 52, 32], l: [0, 0, -3], f: 42 }, { t: 18, p: [6, 48, 34], l: [0, 0, -3], f: 42 }], t);
  }
  if (b === 1) {
    return K.camAt([
      { t: 0, p: [-10, 9.5, 31], l: [0, 1.6, 0], f: 44 },
      { t: 7.9, p: [-4, 8.0, 26], l: [0, 1.8, 0], f: 44 },
      { t: 10.5, p: [14, 8.0, 27], l: [12, 1.9, 0], f: 46 },
      { t: 11.4, p: [8.0, 5.4, 11.5], l: [11, 3.4, 0], f: 44 },
      { t: 15.6, p: [7.0, 5.0, 10.0], l: [11.5, 3.5, 0], f: 44 },
      { t: 17.7, p: [-2, 9.5, 31], l: [8, 1.6, 0], f: 46 },
      { t: 22, p: [-8, 10, 33], l: [10, 1.6, 0], f: 48 },
    ], t);
  }
  if (b === 2) {
    return K.camAt([
      { t: 0, p: cp(2, 14, -22), l: cp(24, 6, 0), f: 50 },
      { t: 2.8, p: cp(4, 13, -20), l: cp(24, 7, 0), f: 50 },
      { t: 4.0, p: [13, beaconTop(0) + 3.5, zc(22) - 12], l: [22, beaconTop(0) + 1.2, zc(22)], f: 44 },
      { t: 6.0, p: [17.6, beaconTop(0) + 2.0, zc(22) - 8.0], l: [21.4, beaconTop(0) + 1.3, zc(22)], f: 42 },
      { t: 9.2, p: [17.8, beaconTop(0) + 2.4, zc(22) - 8.0], l: [23, beaconTop(0) + 4, zc(22)], f: 44 },
      { t: 11.6, p: [46, groundW(46) + 22, zc(46) - 26], l: [94, groundW(94) + 6, zc(94)], f: 46 },
      { t: 17.1, p: [64, groundW(64) + 18, zc(64) - 20], l: [150, groundW(150) + 8, zc(150)], f: 48 },
      { t: 17.6, p: [30, groundW(40) + 3.6, zc(40) - 14], l: [40, groundW(40) + 1.4, zc(40) - 4], f: 46 },
      { t: 22, p: [31, groundW(40) + 3.6, zc(40) - 14], l: [40, groundW(40) + 1.6, zc(40) - 1], f: 46 },
    ], t);
  }
  if (b === 3) {
    if (t < 7.0) {
      const u = sseg(t, 2.2, 7.0), bt = beaconTop(0), zt = zc(22);
      const h = lerp(bt + 2.6, 430, u * u * (3 - 2 * u) * 0.5 + u * u * 0.5);
      return { p: [lerp(17.4, 6, u), h + (1 - u) * 0.0, zt - lerp(7.0, 39, u)], l: [lerp(22.6, 60, u), lerp(bt + 0.9, groundW(60), u), lerp(zt + 0.4, zc(60), u)], f: 50 };
    }
    if (t < 11.3 || t >= 16.3) return { p: [0, 0, ORB_C[2] + orbDist(t)], l: ORB_C.slice(), f: 50 };
    return { p: [0, 2.2, 0], l: [-100, 34, -400], f: 50 };
  }
  if (b === 4) {
    // chase 8 m behind the family, then a high side shot well clear of the gate tower (x 11..17, review M2: the old chase camera
    // ran into its blank wall), then in behind the family again beyond the tower
    const chase = (x) => ({ p: [x - 8, tY(x) + 3.8, tzc(x) + 3.5], l: [x + 3, tY(x) + 1.4, tzc(x)], f: 50 });
    const c0 = chase(-6 + 30 * (4.4 - 1) / 13), c1 = chase(-6 + 30 * (7.5 - 1) / 13);
    const endv = { p: [22.6, tY(26) + 3.3, tzc(26) - 3.8], l: [26.4, tY(26) + 1.8, tzc(26) + 7], f: 52 };
    const dive = K.mixPose({ p: [-60, 62, 48], l: [10, 8, 0], f: 52 }, c0, sseg(t, 0, 4.4));
    if (t < 4.4) return dive;
    return K.camAt([
      { t: 4.4, ...c0 }, { t: 7.5, ...c1 },
      { t: 10.5, p: [3, tY(14) + 10, tzc(14) + 17], l: [16, tY(14) + 3.2, tzc(14)], f: 50 },
      { t: 14.0, p: [22, tY(26) + 6, tzc(26) + 10], l: [26, tY(26) + 1.5, tzc(26)], f: 50 },
      { t: 17.4, ...endv },
    ], t);
  }
  return { p: [0, 5, 10], l: [0, 0, 0], f: 45 };
}

const PAL = {
  mist: L.pal('mist', { density: 0.018, fog: '#a8b0a8', exposure: 1.2, sunDir: [0.5, 0.2, -0.8], sunAmt: 0.55, keyI: 2.0 }),
  gold: L.pal('golden', { density: 0.0045, fog: '#d8b890', exposure: 1.1, sunDir: [0.4, 0.22, -0.85], keyI: 3.1, hemiI: 1.15 }),
  dusk: L.pal('dusk', { density: 0.006, fog: '#7a6a78', exposure: 1.6, sunDir: [0.4, 0.07, -0.85], keyI: 2.2, hemiI: 1.45 }),
  day: L.pal('day', { density: 0.0042, fog: '#c4ccc4', exposure: 1.02, sunDir: [0.5, 0.5, 0.65], keyI: 3.0, hemiI: 1.2 }),
  space: L.pal('space', { keyI: 3.4, hemiI: 0.55, sunDir: [0.4, 0.8, 0.5] }),
  cloud: L.pal('day', { density: 0.011, fog: '#dde3ec', exposure: 1.1, top: '#8fb0dc', mid: '#dde6f2', bot: '#dde3ec', sunDir: [0.4, 0.22, -0.85], keyI: 3.0, hemiI: 1.3 }),
  autumn: L.pal('day', { density: 0.0034, fog: '#e4d4b0', exposure: 1.08, top: '#5a8ad0', mid: '#f4e0b8', bot: '#c8b890', sunDir: [-0.5, 0.45, 0.7], key: '#fff0cc', keyI: 3.1, hemiI: 1.25, sunAmt: 0.5 }),
};
function palFor(T, b, t) {
  if (b < 0) return PAL.mist;
  if (b === 0) return t < 4.2 ? K.mixAtmo(T, PAL.mist, PAL.gold, sseg(t, 0, 4)) : PAL.day;
  if (b === 1) return PAL.day;
  if (b === 2) return t < 9.2 ? PAL.gold : K.mixAtmo(T, PAL.gold, PAL.dusk, sseg(t, 9.2, 12.5));
  if (b === 3) return t < 7.0 ? K.mixAtmo(T, PAL.gold, PAL.cloud, sseg(t, 2.6, 6.2)) : PAL.space;
  if (b === 4) return PAL.autumn;
  return PAL.day;
}
function setOf(b, t) {
  if (b < 0) return 'wall';
  if (b === 0) return t < 4.2 ? 'wall' : 'map';
  if (b === 1) return 'site';
  if (b === 2) return 'wall';
  if (b === 3) return t < 7.0 ? 'wall' : (t < 11.3 || t >= 16.3) ? 'orb' : 'moon';
  if (b === 4) return 'tod';
  return 'wall';
}

// ---------------------------------------------------------------------------------------
// builders
// ---------------------------------------------------------------------------------------

const box = (T, w, h, d, mat, x = 0, y = 0, z = 0) => {
  const g = new T.THREE.BoxGeometry(w, h, d); T.track(g);
  const m = new T.THREE.Mesh(g, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  return m;
};

/** Ribbon wall along a path: instanced body + merlons + towers. P(x) -> [x, groundY, z]. */
function ribbon(T, o) {
  const { THREE } = T;
  const g = new THREE.Group();
  const { x0, x1, ds = 2.4, h = WALL_H, w = WALL_W, towers = [], towerH = () => TOWER_H, gateX = null } = o;
  const segs = [];
  for (let x = x0; x < x1; x += ds) {
    if (gateX !== null && Math.abs(x + ds / 2 - gateX) < 3.8) continue;
    segs.push(x);
  }
  const bodyGeo = new THREE.BoxGeometry(1, 1, 1); T.track(bodyGeo);
  const body = new THREE.InstancedMesh(bodyGeo, K.mat(T, o.color || '#a39e8e'), segs.length);
  const nm = segs.length * 2 + towers.length * 12;
  const mg = new THREE.BoxGeometry(1, 1, 1); T.track(mg);
  const merl = new THREE.InstancedMesh(mg, K.mat(T, o.top || '#b9b3a1'), nm);
  const tw = new THREE.InstancedMesh(bodyGeo, K.mat(T, o.tcolor || '#9a9484'), Math.max(1, towers.length));
  const d = new THREE.Object3D();
  const q = new THREE.Quaternion(), ax = new THREE.Vector3(1, 0, 0), dir = new THREE.Vector3(), off = new THREE.Vector3();
  let mi = 0;
  segs.forEach((x, i) => {
    const a = o.P(x), b = o.P(x + ds);
    dir.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = dir.length();
    dir.normalize();
    q.setFromUnitVectors(ax, dir);
    const cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, cz = (a[2] + b[2]) / 2;
    d.position.set(cx, cy + h / 2 - BURY, cz); d.quaternion.copy(q); d.scale.set(len * 1.04, h, w); d.updateMatrix();
    body.setMatrixAt(i, d.matrix);
    for (const sd of [-1, 1]) {
      off.set(0, h / 2 + 0.45, sd * (w / 2 - 0.3)).applyQuaternion(q);
      d.position.set(cx + off.x, cy - BURY + h / 2 + off.y, cz + off.z); d.scale.set(1.0, 0.9, 0.55); d.updateMatrix();
      merl.setMatrixAt(mi++, d.matrix);
    }
  });
  towers.forEach((x, i) => {
    const a = o.P(x), th = towerH(x, i), ang = Math.atan2(o.P(x + 1)[2] - o.P(x - 1)[2], 2);
    d.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -ang);
    d.position.set(a[0], a[1] + th / 2 - BURY, a[2]); d.scale.set(6.4, th, 6.4); d.updateMatrix();
    tw.setMatrixAt(i, d.matrix);
    for (let k = 0; k < 12; k++) {
      const u = k / 12 * TAU, ex = Math.cos(u) * 3.0, ez = Math.sin(u) * 3.0;
      const sq = Math.max(Math.abs(ex), Math.abs(ez)) / 3.0;
      d.quaternion.identity();
      d.position.set(a[0] + ex / sq * 0.98, a[1] + th - BURY + 0.4, a[2] + ez / sq * 0.98); d.scale.set(0.75, 0.8, 0.75); d.updateMatrix();
      merl.setMatrixAt(mi++, d.matrix);
    }
  });
  for (; mi < nm; mi++) { d.scale.set(1e-4, 1e-4, 1e-4); d.updateMatrix(); merl.setMatrixAt(mi, d.matrix); }
  body.castShadow = merl.castShadow = tw.castShadow = true;
  body.receiveShadow = tw.receiveShadow = true;
  body.frustumCulled = merl.frustumCulled = tw.frustumCulled = false;
  g.add(body, merl, tw);
  return g;
}

function buildWall(T, S) {
  const { THREE } = T;
  const lo = T.quality < 0.75;
  const g = new THREE.Group();
  g.position.set(WALL[0], WALL[1], WALL[2]);
  g.add(K.terrain(T, { w: 380, d: 320, nx: lo ? 100 : 150, nz: lo ? 90 : 128, hf: hfW, col: colW, x: 90, z: 0 }));
  g.add(ribbon(T, { P: (x) => [x, groundW(x), zc(x)], x0: -90, x1: 270, ds: 2.4, towers: TOWER_X, towerH: (x, i) => (BEACON_X.includes(x) ? BEACON_H : TOWER_H), gateX: GATE_X }));
  // gate in the wall (arch opening across the wall)
  const gate = new THREE.Mesh(L.archBay(T, { w: 6.8, h: 8.0, aw: 3.4, ah: 5.2, depth: WALL_W + 0.2 }), K.mat(T, '#9a9484'));
  const gy = groundW(GATE_X);
  gate.position.set(GATE_X, gy - 0.4, zc(GATE_X)); gate.castShadow = true;
  g.add(gate);
  S.gate = { x: GATE_X, y: gy - 0.4, z: zc(GATE_X) };
  g.add(K.forest(T, { seed: 'c08s05-wall-trees', n: 90, area: [-80, -140, 260, 140], hf: hfW, kinds: ['round', 'conifer'], h: [4, 9], color: '#5a7a3a', avoid: (x, z) => Math.abs(z - zc(x)) < 9 }));
  // beacon stacks + glow + smoke
  S.stacks = BEACON_X.map((x, i) => {
    const m = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.5, 8), K.mat(T, '#7a5a34', { flat: true, emissive: '#2a1204' })); T.track(m.geometry);
    m.position.set(x, beaconTop(i) + 0.85, zc(x)); m.castShadow = true;
    g.add(m);
    return m;
  });
  S.fireGlow = BEACON_X.map((x, i) => { const gl = T.glow('#ff9a40', 9, 0); gl.position.set(x, beaconTop(i) + 2.2, zc(x)); g.add(gl); return gl; });
  S.smoke = L.smoke(T, T.quality < 0.75 ? 48 : 80, '#7a746c');
  g.add(S.smoke);
  // clouds for the rise (sprites)
  const puff = K.puffTex(T, 'c08s05-cloud', '255,255,255');
  S.clouds = [];
  const rc = T.rng('c08s05-clouds');
  for (let i = 0; i < 10; i++) {
    const c = K.texSprite(T, puff, 120, 70, { opacity: 0.8 });
    c.position.set(lerp(-60, 120, rc()), lerp(70, 240, rc()), zc(0) + lerp(-90, 40, rc()));
    g.add(c); S.clouds.push(c);
  }
  // people: keeper (B), guards (A), far walkers (A), child (A), rider (B) on a horse, trader (A), camels
  S.keeper = L.bPerson(T, { height: 1.7, skin: L.SKIN[0], kilt: '#3e4e5e', top: '#4a5a6a', robe: '#4a5a6a', wrap: null, hair: '#2a1a10', belt: '#8a6a40' });
  S.torch = L.torch(T); K.attach(S.keeper, 'handR', S.torch);
  g.add(S.keeper);
  S.guards = [0, 1].map((i) => { const c = L.aPerson(T, M, i ? 'worker' : 'man', { top: MING[i], bottom: MING[i + 1], vest: MING[i + 2], skin: L.SKIN[i + 1] }); g.add(c); return c; });
  S.far = [0, 1, 2].map((i) => { const c = L.aPerson(T, M, 'man', { top: MING[i], bottom: MING[i + 1], skin: L.SKIN[i] }); g.add(c); return c; });
  S.kid = L.aPerson(T, M, 'kid', { top: '#c8a060', bottom: '#5a6a7a', skin: L.SKIN[2], height: 1.15 });
  g.add(S.kid);
  S.horse = L.animal(T, 'horse', { size: 1.0 });
  S.rider = L.bPerson(T, { height: 1.7, skin: L.SKIN[1], kilt: '#3e4e5e', top: '#4a5a6a', robe: null, hair: '#2a1a10' });
  S.horse.add(S.rider);
  g.add(S.horse);
  S.trader = L.aPerson(T, M, 'worker', { top: '#8a6a48', bottom: '#5a4a3a', vest: '#c8a060', skin: L.SKIN[3] });
  g.add(S.trader);
  S.camel = [0, 1].map((i) => { const c = K.cutout(T, S, 'camel', { length: 2.7, shadow: 1.0 }); g.add(c); return c; });
  T.scene.add(g);
  S.sets.wall = g;
}

function buildMap(T, S) {
  const { THREE } = T;
  const lo = T.quality < 0.75;
  const g = new THREE.Group();
  g.position.set(MAP[0], MAP[1], MAP[2]);
  const frame = box(T, MAP_W + 6, 0.8, MAP_D + 6, K.mat(T, '#d8c8a0'), 0, -0.85, 0); g.add(frame);
  g.add(box(T, MAP_W + 1.6, 0.9, MAP_D + 1.6, K.mat(T, '#b8a478'), 0, -0.8, 0));
  g.add(K.terrain(T, { w: MAP_W, d: MAP_D, nx: lo ? 140 : 220, nz: lo ? 98 : 152, hf: hfM, col: colM }));
  const mkTube = (fz, x0, x1, r, color) => {
    const pts = [];
    for (let i = 0; i <= 40; i++) { const x = lerp(x0, x1, i / 40), z = fz(x); pts.push(new THREE.Vector3(x, Math.max(hfM(x, z), 0) + 0.45, z)); }
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, r, 5, false); T.track(geo);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color })); T.track(m.material);
    m.userData.count = geo.index.count;
    return m;
  };
  S.qin = mkTube(QIN_Z, -36, 26, 0.42, '#ffcf5a');
  S.ming = mkTube(MING_Z, -34, 27, 0.42, '#ff7a4a');
  g.add(S.qin, S.ming);
  S.early = EARLY.map(([ax, az, bx, bz]) => {
    const pts = [new THREE.Vector3(ax, hfM(ax, az) + 0.4, az), new THREE.Vector3((ax + bx) / 2, hfM((ax + bx) / 2, (az + bz) / 2) + 0.4, (az + bz) / 2 + 0.6), new THREE.Vector3(bx, hfM(bx, bz) + 0.4, bz)];
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.3, 5, false); T.track(geo);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#f4e8b8' })); T.track(m.material);
    g.add(m);
    return m;
  });
  T.scene.add(g);
  S.sets.map = g;
}

function stripeTex(T) {
  return T.canvasTexture(256, 256, (c) => {
    const r = T.rng('c08s05-stripes');
    for (let i = 0; i < 16; i++) {
      c.fillStyle = i % 2 ? '#b98f58' : '#a47a46';
      c.fillRect(0, i * 16, 256, 16);
      c.fillStyle = 'rgba(80,50,20,0.25)'; c.fillRect(0, i * 16, 256, 2);
    }
    for (let i = 0; i < 400; i++) { c.fillStyle = r() < 0.5 ? 'rgba(220,190,140,0.3)' : 'rgba(90,60,30,0.3)'; c.fillRect(r() * 256, r() * 256, 3, 2); }
  });
}

function buildSite(T, S) {
  const { THREE } = T;
  const lo = T.quality < 0.75;
  const g = new THREE.Group();
  g.position.set(SITE[0], SITE[1], SITE[2]);
  g.add(K.terrain(T, { w: 380, d: 300, nx: lo ? 90 : 130, nz: lo ? 70 : 100, hf: hfS, col: colS }));
  const tex = stripeTex(T);
  const THREEt = THREE;
  tex.wrapS = tex.wrapT = THREEt.RepeatWrapping; tex.repeat.set(10, 1);
  const earthMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 1, flatShading: true }); T.track(earthMat);
  const topMat = K.mat(T, '#b88e58');
  // finished wall (left of the frame): right end follows the frame
  const wg = new THREE.BoxGeometry(1, 1, 1); T.track(wg);
  S.old = new THREE.Mesh(wg, [earthMat, earthMat, topMat, earthMat, earthMat, earthMat]);
  S.old.castShadow = S.old.receiveShadow = true;
  g.add(S.old);
  // plank frame (two long planks, end boards, stakes) + earth block
  const wood = K.mat(T, '#8a6238', { flat: false }), wood2 = K.mat(T, '#7a5230', { flat: false });
  S.planks = [-1, 1].map((s) => { const p = box(T, FRAME_LEN, 1.1, 0.2, wood, 0, 0, s * 1.8); g.add(p); return p; });
  S.endb = [-1, 1].map((s) => { const p = box(T, 0.2, 1.1, 3.8, wood2, s * FRAME_LEN / 2, 0, 0); g.add(p); return p; });
  S.stakes = [];
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const p = box(T, 0.22, 3.0, 0.22, wood2, 0, 0, 0); p.userData = { s, i }; g.add(p); S.stakes.push(p); }
  S.fill = new THREE.Mesh(wg, K.mat(T, '#b88e58')); S.fill.receiveShadow = true; g.add(S.fill);
  // ramp following the frame + plank stack + basket piles
  const rampG = new THREE.BoxGeometry(3.2, 0.4, 13.4); T.track(rampG);
  S.ramp = new THREE.Mesh(rampG, K.mat(T, '#c8a468')); S.ramp.castShadow = S.ramp.receiveShadow = true; g.add(S.ramp);
  S.rammers = [0, 1, 2].map((i) => {
    const c = L.bPerson(T, { height: 1.7, skin: L.SKIN[i], kilt: ['#3a302a', '#4a3a2a', '#2e2a2a'][i], top: ['#3a302a', '#4a3a2a', '#2e2a2a'][i], hair: L.HAIR[i], outline: true });
    const r = L.rammer(T); c.add(r); c.userData.ram = r;
    g.add(c); return c;
  });
  S.pole = L.bPerson(T, { height: 1.68, skin: L.SKIN[3], kilt: '#4a3a2a', top: '#4a3a2a', hair: '#2a1a10', wrap: '#5a4a3a' });
  const yk = L.yoke(T); K.attach(S.pole, 'back', yk); yk.position.set(0, 0.47, 0);
  g.add(S.pole);
  S.carry = [];
  for (let i = 0; i < 4; i++) {
    const c = L.aPerson(T, M, i % 2 ? 'worker' : 'man', { top: QIN[i % 3], bottom: QIN[(i + 1) % 3], vest: QIN[(i + 2) % 3], skin: L.SKIN[i % 5] });
    const bk = L.basket(T); K.attach(c, 'head', bk);
    const k = c.userData.kind === 'gltf' ? 1 / c.userData.model.scale.x : 1;
    bk.position.set(0, 0.2 * k, 0);
    g.add(c); S.carry.push(c);
  }
  S.tip = [0, 1].map((i) => { const c = L.aPerson(T, M, i ? 'man' : 'worker', { top: QIN[i], bottom: QIN[i + 1], vest: QIN[2], skin: L.SKIN[i + 2] }); g.add(c); return c; });
  g.add(K.forest(T, { seed: 'c08s05-site-trees', n: 30, area: [-120, -120, 120, 120], hf: hfS, kinds: ['round'], h: [3, 6], color: '#8a8a48', avoid: (x, z) => Math.abs(z) < 28 }));
  T.scene.add(g);
  S.sets.site = g;
}

/** Painted Earth: equirectangular canvas (ocean, big noise continents, an Asian mass, ice caps, soft clouds). */
function earthTex(T) {
  return T.canvasTexture(1024, 512, (c) => {
    const img = c.createImageData(1024, 512);
    const D = img.data;
    for (let y = 0; y < 512; y++) {
      const lat = 90 - y / 512 * 180;
      for (let x = 0; x < 1024; x++) {
        const lon = x / 1024 * 360 - 180;
        let land = K.vnoise(lon / 28 + 20, lat / 24 + 11) * 0.7 + K.vnoise(lon / 9, lat / 9) * 0.22 + K.vnoise(lon / 3, lat / 3) * 0.08;
        land += 0.5 * Math.exp(-(((lon - 100) / 50) ** 2 + ((lat - 42) / 24) ** 2)) - 0.08;
        let r, g, b;
        if (land > 0.56) {
          const dry = Math.exp(-(((lon - 100) / 26) ** 2 + ((lat - 40) / 9) ** 2));
          const v = K.vnoise(lon / 5, lat / 5);
          r = 70 + 100 * dry + 30 * v; g = 128 + 14 * dry - 24 * v; b = 56 + 20 * dry;
        } else { const v = K.vnoise(lon / 8, lat / 8); r = 18 + 12 * v; g = 70 + 36 * v; b = 150 + 40 * v; }
        if (Math.abs(lat) > 74) { r = g = b = 238; }
        const cl = K.vnoise(lon / 14 + 5, lat / 8 + 2) * 0.75 + K.vnoise(lon / 5, lat / 4) * 0.25;
        if (cl > 0.6) { const k = Math.min(1, (cl - 0.6) * 3) * 0.7; r = lerp(r, 248, k); g = lerp(g, 250, k); b = lerp(b, 252, k); }
        const i = (y * 1024 + x) * 4;
        D[i] = r; D[i + 1] = g; D[i + 2] = b; D[i + 3] = 255;
      }
    }
    c.putImageData(img, 0, 0);
  });
}
/** Tileable grey regolith with a few craters (repeat it a lot). */
function moonTex(T) {
  return T.canvasTexture(512, 512, (c) => {
    const img = c.createImageData(512, 512), D = img.data;
    for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
      const v = 128 + 26 * K.vnoise(x / 40, y / 40) + 20 * K.vnoise(x / 9, y / 9) + 10 * K.vnoise(x / 3, y / 3);
      const i = (y * 512 + x) * 4; D[i] = v; D[i + 1] = v - 2; D[i + 2] = v - 7; D[i + 3] = 255;
    }
    c.putImageData(img, 0, 0);
    const r = T.rng('c08s05-craters');
    for (let i = 0; i < 26; i++) {
      const x = r() * 512, y = r() * 512, rad = 8 + r() * r() * 46;
      c.fillStyle = 'rgba(60,58,54,0.25)'; c.beginPath(); c.arc(x, y, rad, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(190,188,182,0.5)'; c.lineWidth = 3; c.beginPath(); c.arc(x - rad * 0.08, y - rad * 0.08, rad, 0.6, 3.6); c.stroke();
    }
  });
}

const ORB_C = [0, -175, -1820], ORB_R = 700;
const orbDist = (t) => (t < 11.3 ? lerp(2310, 2100, seg(t, 7.0, 11.3)) : lerp(2100, 1855, seg(t, 16.3, 21)));
function buildOrbit(T, S) {
  const { THREE } = T;
  const g = new THREE.Group();
  g.position.set(ORB[0], ORB[1], ORB[2]);
  const R = ORB_R, C = ORB_C;
  const geo = new THREE.SphereGeometry(R, 96, 64); T.track(geo);
  const earth = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: earthTex(T), roughness: 0.9, metalness: 0 })); T.track(earth.material);
  earth.position.set(C[0], C[1], C[2]);
  // the middle of the visible disc shows lon 105, lat 42 (the Asian mass)
  const dc = new THREE.Vector3(0, 175, 2100).normalize();
  const dirOf = (lonD, latD) => {
    const phi = ((lonD + 180) / 360) * TAU, th = (90 - latD) / 180 * PI;
    return new THREE.Vector3(-Math.cos(phi) * Math.sin(th), Math.cos(th), Math.sin(phi) * Math.sin(th));
  };
  earth.quaternion.setFromUnitVectors(dirOf(105, 42), dc);
  g.add(earth);
  const shell = new THREE.Mesh(new THREE.SphereGeometry(R * 1.025, 64, 48), new THREE.MeshBasicMaterial({ color: '#6ab0ff', side: THREE.BackSide, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  T.track(shell.geometry); T.track(shell.material);
  shell.position.set(C[0], C[1], C[2]);
  g.add(shell);
  // points of an arc across "northern China" (orbit-local), for the magnifier ring
  S.orbPts = [];
  for (let i = 0; i <= 10; i++) {
    const v = dirOf(97 + i * 1.6, 41 + 1.5 * Math.sin(i * 0.7)).applyQuaternion(earth.quaternion).multiplyScalar(R);
    S.orbPts.push([C[0] + v.x, C[1] + v.y, C[2] + v.z]);
  }
  T.scene.add(g);
  S.sets.orb = g;
  const m = new THREE.Group();
  m.position.set(MOON[0], MOON[1], MOON[2]);
  const mg = new THREE.SphereGeometry(2000, 128, 64); T.track(mg);
  const mt = moonTex(T); mt.wrapS = mt.wrapT = THREE.RepeatWrapping; mt.repeat.set(360, 180);
  const moon = new THREE.Mesh(mg, new THREE.MeshStandardMaterial({ map: mt, roughness: 1, metalness: 0 })); T.track(moon.material);
  moon.position.set(0, -2000, 0);
  m.add(moon);
  const eg = new THREE.SphereGeometry(70, 48, 32); T.track(eg);
  const e2 = new THREE.Mesh(eg, new THREE.MeshStandardMaterial({ map: earth.material.map, roughness: 0.9, metalness: 0 }));
  e2.position.set(-420, 330, -1500);
  e2.rotation.y = 2.2;
  m.add(e2);
  const g2 = T.glow('#7ab8ff', 190, 0.35); g2.position.copy(e2.position); m.add(g2);
  S.earthSmall = e2;
  T.scene.add(m);
  S.sets.moon = m;
}

function buildToday(T, S) {
  const { THREE } = T;
  const lo = T.quality < 0.75;
  const g = new THREE.Group();
  g.position.set(TOD[0], TOD[1], TOD[2]);
  g.add(K.terrain(T, { w: 380, d: 340, nx: lo ? 100 : 150, nz: lo ? 90 : 130, hf: hfT, col: colT, x: 40, z: 0 }));
  for (const [col, sd] of [['#d8742e', 'o'], ['#b8402a', 'r'], ['#5a8a3a', 'g']]) {
    g.add(K.forest(T, { seed: 'c08s05-tod-' + sd, n: 36, area: [-60, -90, 150, 90], hf: hfT, kinds: ['round'], h: [4, 8], color: col, avoid: (x, z) => Math.abs(z - tzc(x)) < 6 }));
  }
  // stair wall: treads + two parapet walls + merlons, 2 towers with arches
  const NT = 86;
  const tg = new THREE.BoxGeometry(1, 1, 1); T.track(tg);
  const stone = K.mat(T, '#b4ae9c'), stone2 = K.mat(T, '#9a9484');
  const treads = new THREE.InstancedMesh(tg, stone, NT), side = new THREE.InstancedMesh(tg, stone2, NT * 2), mer = new THREE.InstancedMesh(tg, stone, Math.floor(NT / 2) * 2 + 24);
  const d = new THREE.Object3D();
  let mi = 0;
  for (let i = 0; i < NT; i++) {
    const x = T_X0 + i * T_DS, zz = tzc(x), yaw = -Math.atan2(tzc(x + 1) - tzc(x - 1), 2);
    const top = tTop(i);
    d.rotation.set(0, yaw, 0);
    d.position.set(x, top - 0.35, zz); d.scale.set(T_DS * 1.02, 0.7, 3.4); d.updateMatrix(); treads.setMatrixAt(i, d.matrix);
    for (const s of [-1, 1]) {
      d.position.set(x, top + 0.5, zz + s * 1.95); d.scale.set(T_DS * 1.02, 1.6, 0.5); d.updateMatrix(); side.setMatrixAt(i * 2 + (s > 0 ? 1 : 0), d.matrix);
      if (i % 2 === 0 && mi < Math.floor(NT / 2) * 2) { d.position.set(x, top + 1.5, zz + s * 1.95); d.scale.set(0.7, 0.5, 0.5); d.updateMatrix(); mer.setMatrixAt(mi++, d.matrix); }
    }
  }
  const towerAt = [14, 44];
  S.towersT = towerAt.map((x) => {
    const i = Math.round((x - T_X0) / T_DS);
    const m = new THREE.Mesh(L.archBay(T, { w: 6.0, h: 7.4, aw: 2.6, ah: 3.8, depth: 5.6 }), stone2);
    m.rotation.y = PI / 2; m.position.set(x, tTop(i) - 0.7, tzc(x)); m.castShadow = true;
    g.add(m);
    for (let k = 0; k < 12; k++) {
      const u = k / 12 * TAU, ex = Math.cos(u) * 3.0, ez = Math.sin(u) * 3.0, sq = Math.max(Math.abs(ex), Math.abs(ez)) / 2.9;
      d.rotation.set(0, 0, 0); d.position.set(x + ex / sq, tTop(i) - 0.7 + 7.4 + 0.4, tzc(x) + ez / sq); d.scale.set(0.9, 0.8, 0.9); d.updateMatrix(); if (mi < mer.count) mer.setMatrixAt(mi++, d.matrix);
    }
    return { x, top: tTop(i) - 0.7 + 7.4 };
  });
  for (; mi < mer.count; mi++) { d.scale.set(1e-4, 1e-4, 1e-4); d.updateMatrix(); mer.setMatrixAt(mi, d.matrix); }
  treads.castShadow = side.castShadow = mer.castShadow = true;
  treads.receiveShadow = side.receiveShadow = true;
  treads.frustumCulled = side.frustumCulled = mer.frustumCulled = false;
  g.add(treads, side, mer);
  // bench on the landing
  const bx = T_X0 + 43 * T_DS, by = tTop(43);
  g.add(box(T, 2.6, 0.12, 0.6, K.mat(T, '#8a6238', { flat: false }), bx, by + 0.45, tzc(bx) + 1.2));
  for (const s of [-1, 1]) g.add(box(T, 0.12, 0.4, 0.5, K.mat(T, '#6a4a2a', { flat: false }), bx + s * 1.1, by + 0.2, tzc(bx) + 1.2));
  S.bench = { x: bx, y: by, z: tzc(bx) + 1.2 };
  // visitors in the models' own colours (A)
  S.dad = L.aPerson(T, M, 'man', { original: true });
  S.mom = L.aPerson(T, M, 'woman', { original: true });
  S.child = L.aPerson(T, M, 'kid', { original: true, height: 1.1 });
  S.sit = [L.aPerson(T, M, 'worker', { original: true, hat: undefined }), L.aPerson(T, M, 'woman', { original: true })];
  S.waver = L.aPerson(T, M, 'man', { original: true });
  g.add(S.dad, S.mom, S.child, ...S.sit, S.waver);
  // near visitors are A people (user rule A+B, review M3); the peg crowd starts beyond tower 2, 20+ m from any camera
  S.vis = [
    L.aPerson(T, M, 'woman', { top: '#e84a3a', bottom: '#3a4658', skin: L.SKIN[2] }),
    L.aPerson(T, M, 'man', { top: '#2a7ad8', bottom: '#4a4a52', skin: L.SKIN[1] }),
    L.aPerson(T, M, 'kid', { top: '#f0c020', bottom: '#3a4658', skin: L.SKIN[2] }),
    L.aPerson(T, M, 'worker', { top: '#2aa868', vest: '#2aa868', bottom: '#4a4a52', skin: L.SKIN[3] }),
  ];
  g.add(...S.vis);
  S.crowdT = L.crowd(T, {
    seed: 'c08s05-crowd', n: 70, colors: ['#e84a3a', '#2a7ad8', '#f0c020', '#2aa868', '#e8e8e8', '#d8581a', '#8a3ad8'], skins: L.SKIN,
    place: (i, r) => { const x = lerp(47, 63, r()), z = tzc(x) + (r() - 0.5) * 2.2; return [x, tY(x), z, PI / 2]; },
  });
  g.add(S.crowdT);
  T.scene.add(g);
  S.sets.tod = g;
}

// ---------------------------------------------------------------------------------------
// per-frame poses (pure)
// ---------------------------------------------------------------------------------------

const wallPos = (x) => [x, wallTop(x), zc(x)];
function headingAlong(x, sgn = 1) { return L.heading(sgn, sgn * (zc(x + 1) - zc(x - 1)) / 2); }

function poseWall(S, b, t, T) {
  const tt = b < 0 ? 0 : t;
  S.smoke.visible = b === 2 || b === 3;
  // keeper + beacons (b3), guards, far walkers
  S.keeper.visible = S.horse.visible = S.trader.visible = false;
  S.camel.forEach((c) => { c.visible = false; });
  S.guards.forEach((c) => { c.visible = false; });
  S.far.forEach((c) => { c.visible = false; });
  S.kid.visible = false;
  S.stacks.forEach((m, i) => { m.visible = b === 2; });
  S.fireGlow.forEach((gl) => { gl.visible = false; });
  S.smoke.visible = b === 2;
  if (b <= 0) {
    S.far.forEach((c, i) => { const x = -20 + i * 34 + 1.2 * tt; c.visible = true; const p = wallPos(x); c.position.set(p[0], p[1], p[2] + 0.6 * (i % 2 ? 1 : -1)); c.rotation.y = headingAlong(x); L.poseA(c, 'walk', tt, { phase: i * 0.3 }); });
  }
  S.clouds.forEach((c) => { c.visible = b === 3; });
  if (b === 2) {
    const nf = sseg(tt, 9.2, 12.5);
    const list = [];
    BEACON_X.forEach((x, i) => {
      const a = sseg(tt, BEACON_ON[i], BEACON_ON[i] + 1.4);
      list.push({ x, y: beaconTop(i) + 1.8, z: zc(x), a, k: i * 0.21 });
      S.fireGlow[i].visible = a > 0.02;
      S.fireGlow[i].scale.set(9 * a * (0.5 + 0.8 * nf), 9 * a * (0.5 + 0.8 * nf), 1);
      S.fireGlow[i].material.opacity = a * (0.25 + 0.7 * nf);
    });
    L.setSmoke(S.smoke, T.camera, tt, list, { rise: 26, size: 3.4, speed: 0.24 });
    K.mixInto(T, S.smoke.material.color, '#6a645c', '#ff9a50', nf);
    // keeper at the first beacon tower
    const bt = beaconTop(0), bx = BEACON_X[0], bz = zc(bx);
    const lit = tt > 5.2;
    S.keeper.visible = true;
    const back = lit ? 0.9 * sseg(tt, 5.8, 7.4) : 0;
    S.keeper.position.set(bx - 1.9 - back, bt, bz); S.keeper.rotation.y = PI / 2;
    L.poseB(S.keeper, tt > 4.4 && tt < 6.2 ? 'torch' : 'stand', tt, {});
    S.torch.userData.flame.visible = tt > 4.4 && tt < 6.8;
    // guards walk the wall top
    S.guards.forEach((c, i) => {
      c.visible = tt < 9.4;
      const x = lerp(-34, -6, seg(tt, 0, 12)) - i * 5;
      const p = wallPos(x); c.position.set(p[0], p[1], p[2] + 0.3 * (i ? 1 : -1)); c.rotation.y = headingAlong(x);
      L.poseA(c, 'walk', tt, { phase: i * 0.4 });
    });
    // rider on the road below the wall (11.6 .. 17.1), caravan through the gate (17.1 ..)
    const rx = lerp(30, 120, seg(tt, 11.4, 16.8)), rz = zc(rx) - 20;
    S.horse.visible = tt > 11.3 && tt < 17.0;
    S.horse.position.set(rx, hfW(rx, rz), rz);
    S.horse.rotation.y = L.heading(1, (zc(rx + 1) - zc(rx - 1)) / 2);
    L.poseAnimal(S.horse, tt, { gait: 'gallop', speed: 2.2 });
    L.poseB(S.rider, 'ride', tt, { seat: S.horse.userData.saddleY, speed: 2.2 });
    S.rider.position.set(0, 0, 0);
    // caravan: perpendicular to the wall at the gate, moving away from the wall to the north side
    const gz = S.gate, wdx = 1, wdz = (zc(GATE_X + 1) - zc(GATE_X - 1)) / 2;
    const nlen = Math.hypot(wdx, wdz), nx = -wdz / nlen, nz = wdx / nlen;       // normal to the wall (towards +z side)
    const u = seg(tt, 17.0, 22);
    const walk = (s) => [gz.x + nx * s, gz.z + nz * s];
    const traderS = lerp(-20, 10, u), camel0 = traderS - 5.0, camel1 = traderS - 8.6;
    const showCar = tt >= 16.8;
    S.trader.visible = showCar;
    let [px, pz] = walk(traderS);
    S.trader.position.set(px, Math.max(hfW(px, pz), Math.abs(traderS) < 4 ? gz.y : -1e9), pz);
    S.trader.rotation.y = L.heading(nx, nz);
    L.poseA(S.trader, 'walk', tt, { phase: 0.2, speed: 0.9 });
    [camel0, camel1].forEach((s, i) => {
      const c = S.camel[i];
      c.visible = showCar;
      [px, pz] = walk(s);
      c.position.set(px, Math.max(hfW(px, pz), Math.abs(s) < 4 ? gz.y : -1e9), pz);
      c.rotation.y = Math.atan2(-nz, nx);
      K.poseCutout(c, { t: tt, facing: 'right', walk: { hz: 1.1, amp: 0.025 }, bob: { amp: 0.01, hz: 0.5 }, light: 1 });
    });
  }
  if (b === 3) {
    const k = sseg(tt, 0, 7);
    S.kid.visible = tt < 7.0;
    const tp = beaconTop(0);
    S.kid.position.set(14, wallTop(14) + 0.0, zc(14)); S.kid.rotation.y = 0.3;
    L.poseA(S.kid, tt < 2.6 ? 'idle' : 'cheer', tt, { phase: 0.3 });
    S.kid.position.set(22.4, tp, zc(22) + 0.4); S.kid.rotation.y = -2.4;
    S.clouds.forEach((c, i) => { c.scale.set(120 + 8 * i, 70 + 4 * i, 1); });
  }
}

function poseMap(S, b, t) {
  const tt = t;
  const dq = (m, k) => { m.visible = k > 0.001; m.geometry.setDrawRange(0, Math.floor(m.userData.count * clamp(k, 0, 1) / 3) * 3); };
  S.early.forEach((m, i) => { m.visible = tt > 5.0 + i * 0.22; });
  dq(S.qin, seg(tt, 7.0, 8.7));
  dq(S.ming, seg(tt, 9.2, 10.8));
}

function poseSite(S, b, t) {
  const tt = b < 0 ? 0 : t;
  const fx = frameX(tt), eh = earthH(tt);
  const lenOld = 70 + fx;
  S.old.scale.set(lenOld, EARTH_H, 3.6); S.old.position.set(fx - FRAME_LEN / 2 - lenOld / 2, EARTH_H / 2, 0);
  S.fill.scale.set(FRAME_LEN - 0.2, eh, 3.4); S.fill.position.set(fx, eh / 2, 0);
  S.planks.forEach((p, i) => { p.position.set(fx, eh - 0.45, (i ? 1 : -1) * 1.8); });
  S.endb.forEach((p, i) => { p.position.set(fx + (i ? 1 : -1) * FRAME_LEN / 2, eh - 0.4, 0); });
  S.stakes.forEach((p) => { p.position.set(fx - FRAME_LEN / 2 + 1 + p.userData.i * 2.5, 1.2, p.userData.s * 2.0); });
  // ramp: from the ground at z = 15 up to the frame side (z = 1.9)
  const rz = 8.5, ang = Math.atan2(EARTH_H, 13.0);
  S.ramp.position.set(fx + 4.8, EARTH_H / 2 - 0.1, rz); S.ramp.rotation.set(-ang, 0, 0);
  const rampY = (z) => clamp(EARTH_H * (15 - z) / 13.0, 0, EARTH_H) - 0.05;
  // three rammers, each in his own spot (3.6 m apart), all facing +x, rammers straight down
  S.rammers.forEach((c, i) => {
    const x = fx - 3.6 + i * 3.6;
    c.position.set(x, eh, 0); c.rotation.y = PI / 2;
    const cyc = frac(tt * 0.95 + i * 0.33);
    const lift = cyc < 0.6 ? Math.sin(cyc / 0.6 * PI / 2) : Math.max(0, 1 - (cyc - 0.6) / 0.12);
    const rb = 0.5 * lift;
    L.poseB(c, tt < 1.0 ? 'stand' : 'tamp', tt, { h: rb + 0.95, drop: 1 - lift });
    c.userData.ram.position.set(0, rb, 0.3);
    c.userData.ram.visible = tt >= 1.0;
  });
  // yoke carrier + basket carriers climb the ramp, tippers at its top
  const pu = frac(tt * 0.07);
  const pz = lerp(15.5, 2.8, pu);
  S.pole.position.set(fx + 6.2, rampY(pz), pz); S.pole.rotation.y = PI;
  L.poseB(S.pole, 'pole', tt, { speed: 0.8 });
  S.carry.forEach((c, i) => {
    const u = frac(tt * 0.08 + i * 0.25);
    const z = lerp(17, 3.0, u);
    c.position.set(fx + 4.0 + (i % 2) * 1.6, rampY(z), z); c.rotation.y = PI;
    L.poseA(c, 'walk', tt, { phase: i * 0.3, speed: 0.9 });
  });
  S.tip.forEach((c, i) => {
    c.position.set(fx + 4.0 + i * 1.6, EARTH_H - 0.05, 2.5); c.rotation.y = PI;
    L.poseA(c, 'pick', tt, { phase: i * 0.5, speed: 0.55 });
  });
}

function poseOrbit(S, b, t) {
  S.earthSmall.visible = true;
}

function stairPose(c, x, dz, clip, t, o = {}) {
  const z = tzc(x) + dz;
  c.position.set(x, tY(x), z);
  c.rotation.y = o.ry ?? PI / 2;
  L.poseA(c, clip, t, o);
}
function poseToday(S, b, t) {
  const tt = b < 0 ? 0 : t;
  // family climbs from x = -6; the child runs ahead and waits
  const fx = lerp(-6, 24, seg(tt, 1.0, 14.0));
  const cx = Math.min(fx + 3.0 + 2.4 * Math.sin(tt * 0.35), 33);
  const stopped = tt > 15.5;
  stairPose(S.dad, stopped ? 26 : fx, -0.5, stopped ? 'idle' : 'walk', tt, { phase: 0, ry: stopped ? 0.15 : PI / 2 });
  stairPose(S.mom, stopped ? 25 : fx - 1.1, 0.7, stopped ? 'idle' : 'walk', tt, { phase: 0.4, ry: stopped ? -0.1 : PI / 2 });
  const run = !stopped && tt > 4 && tt < 7.5;
  stairPose(S.child, stopped ? 27.5 : (tt < 4 ? fx + 1.6 : tt < 7.5 ? fx + 1.6 + 2.6 * seg(tt, 4, 7.5) : fx + 4.2), 0.2, stopped ? 'jump' : run ? 'run' : tt < 7.5 ? 'walk' : (tt < 9.5 ? 'idle' : 'walk'), tt, { phase: 0.2, ry: stopped ? 0.0 : PI / 2 });
  S.sit.forEach((c, i) => { c.position.set(S.bench.x - 0.5 + i * 1.0, S.bench.y + 0.45 - 0.46, S.bench.z); c.rotation.y = 0.0; L.poseA(c, 'sit', tt, { phase: i * 0.5 }); });
  const wt = S.towersT[1];
  S.waver.position.set(wt.x, wt.top, tzc(wt.x)); S.waver.rotation.y = -0.2;
  L.poseA(S.waver, 'cheer', tt, { phase: 0.3 });
  // other visitors: one pair climbs behind the family, one man comes down on the other lane, one stops to cheer
  const [v1, v2, v3, v4] = S.vis;
  stairPose(v1, 29 + 22 * seg(tt, 0, 23), 0.9, 'walk', tt, { phase: 0.1, ry: PI / 2, speed: 0.8 });
  stairPose(v3, 29 + 22 * seg(tt, 0, 23) + 1.3, 1.0, tt > 15.5 ? 'jump' : 'walk', tt, { phase: 0.6, ry: PI / 2, speed: 0.9 });
  stairPose(v2, 52 - 22 * seg(tt, 0, 23), -1.0, 'walk', tt, { phase: 0.3, ry: -PI / 2, speed: 0.8 });
  stairPose(v4, 36.5, 1.2, 'cheer', tt, { phase: 0.2, ry: -0.6 });
  L.setCrowd(S.crowdT, tt, { vis: 1, bob: 0.02 });
}

// ---------------------------------------------------------------------------------------
// module
// ---------------------------------------------------------------------------------------

export default {
  id: 'c08s05',
  mode: '3d',
  images: { camel: 'c10/bactrian_camel', hanwall: 'c08/han_wall_ruins', beacon: 'c08/beacon_tower', wall: 'c08/great_wall' },
  ambient: { name: 'wind', vol: 0.15 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Bấm để bay dọc bức tường', hotspot: { x: 1300, y: 420 },
      sfx: [{ at: 0.3, name: 'wind', opts: { dur: 3, vol: 0.15 } }, { at: 2.0, name: 'whoosh', opts: { vol: 0.12 } }, { at: 7.0, name: 'chime', opts: { vol: 0.25 } }, { at: 9.5, name: 'chime', opts: { vol: 0.25, pitch: 1.15 } },
        { at: 12.0, name: 'chime', opts: { vol: 0.25, pitch: 1.3 } }, { at: 14.0, name: 'hum', opts: { vol: 0.1, dur: 2 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Xem người xưa nện đất đắp tường', hotspot: { x: 700, y: 560 },
      sfx: [{ at: 0.3, name: 'wind', opts: { dur: 2, vol: 0.12 } }, ...[2.0, 3.0, 4.0, 5.0, 6.0, 7.0, 11.2, 12.2, 13.2, 14.2].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.18, pitch: 0.9 } })),
        { at: 9.0, name: 'pop', opts: { vol: 0.12 } }, { at: 9.5, name: 'pop', opts: { vol: 0.12 } }, { at: 8.0, name: 'whoosh', opts: { vol: 0.12 } }, { at: 18.0, name: 'chime', opts: { vol: 0.25 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Xem khói báo tin trên tháp', hotspot: { x: 1450, y: 320 },
      sfx: [{ at: 0.3, name: 'wind', opts: { dur: 2, vol: 0.12 } }, { at: 4.0, name: 'fire', opts: { dur: 2, vol: 0.12 } }, ...[5.5, 7.0, 8.5, 10.0].map((at) => ({ at, name: 'whoosh', opts: { vol: 0.1 } })),
        ...[12.0, 12.4, 12.8, 13.2, 13.6, 14.0].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.12, pitch: 1.4 } })), { at: 15.0, name: 'chime', opts: { vol: 0.28 } }, { at: 17.0, name: 'chirp', opts: { vol: 0.12 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Bấm để bay lên thật cao', hotspot: { x: 960, y: 300 },
      sfx: [{ at: 1.0, name: 'whoosh', opts: { dur: 2, vol: 0.12 } }, { at: 2.5, name: 'wind', opts: { dur: 2, vol: 0.1 } }, { at: 5.0, name: 'hum', opts: { vol: 0.12, dur: 4 } }, { at: 9.0, name: 'chime', opts: { vol: 0.28 } },
        { at: 12.0, name: 'sparkle', opts: { vol: 0.15 } }, { at: 15.0, name: 'hum', opts: { vol: 0.1, dur: 2 } }] },
    { id: 'b5', duration: DUR[4], hint: 'Xem bức tường ngày nay', hotspot: { x: 960, y: 520 },
      sfx: [{ at: 0.5, name: 'whoosh', opts: { vol: 0.12 } }, { at: 3.0, name: 'chirp', opts: { vol: 0.2 } }, ...[4.0, 4.6, 5.2, 5.8, 6.4, 7.0].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.1, pitch: 1.5 } })),
        { at: 10.0, name: 'chime', opts: { vol: 0.28 } }, { at: 13.0, name: 'sparkle', opts: { vol: 0.15 } }, { at: 15.0, name: 'wind', opts: { dur: 3, vol: 0.1 } }] },
    { id: 'b6', duration: DUR[5], hint: 'Xem lại cả chương nhỏ', hotspot: { x: 960, y: 420 }, recap: { title: 'Tóm tắt', at: { 0: 13, 1: 12, 2: 11, 3: 14, 4: 8.2 } },
      sfx: [...[1.0, 5.6, 8.2, 12.0, 16.2].map((at) => ({ at, name: 'chime', opts: { vol: 0.3 } })), { at: 20.6, name: 'whoosh', opts: { vol: 0.15 } }, { at: 21.8, name: 'thud', opts: { vol: 0.25, pitch: 0.7 } }] },
  ],

  init3d(T, S) {
    S.A = K.atmosphere(T, { preset: 'golden', shadowBox: 34, stars: true, starSeed: 'c08s05-stars' });
    S.sets = {};
    buildWall(T, S);
    buildMap(T, S);
    buildSite(T, S);
    buildOrbit(T, S);
    buildToday(T, S);
  },

  init(S, g) {
    K.bindImages(S, g);
  },

  render3d(T, b, t, S) {
    const set = setOf(b, t);
    for (const k of Object.keys(S.sets)) S.sets[k].visible = k === set && b < 5;
    const P = camFor(b, t), Q = ANCH[set];
    K.setCam(T, { p: [P.p[0] + Q[0], P.p[1] + Q[1], P.p[2] + Q[2]], l: [P.l[0] + Q[0], P.l[1] + Q[1], P.l[2] + Q[2]], f: P.f }, T.time, set === 'orb' || set === 'moon' ? 0.0 : 0.06);
    K.applyAtmosphere(T, S.A, palFor(T, b, t), { anchor: [Q[0], Q[1], Q[2]], keyDist: 70 });
    if (b >= 5) return;
    if (set === 'wall') poseWall(S, b, t, T);
    else if (set === 'map') poseMap(S, b, t);
    else if (set === 'site') poseSite(S, b, t);
    else if (set === 'tod') poseToday(S, b, t);
    else poseOrbit(S, b, t);
  },

  render(g, b, t, S) {
    const T3 = g.three;
    const era = 'Từ khoảng 2.700 năm trước đến 400 năm trước';
    if (b < 0) { g.text.era(era, g.p(t, 0.2, 1.4), { sub: 'Vạn Lý Trường Thành' }); K.motes(g, 'c08s05-intro', '#fff0d0', 24, 0.3); return; }
    if (b === 0) {
      g.text.era(era, g.p(t, 0.2, 1.2) * (1 - g.p(t, 2.5, 3.5)));
      if (t >= 4.2) {
        if (T3) {
          K.pin(g, 'nhiều nước thời xưa · khoảng 2.700 năm trước', W(MAP, -18, 1.2, -15), 80, { alpha: win(t, 5.4, 10.4), size: 26, border: '#f4e8b8' });
          K.pin(g, 'nhà Tần · khoảng 2.200 năm trước', W(MAP, 6, 1.2, QIN_Z(6)), 70, { alpha: win(t, 8.0, 12.8), size: 26, border: '#ffcf5a' });
          K.pin(g, 'nhà Minh · khoảng 600 đến 400 năm trước', W(MAP, 14, 1.2, MING_Z(14)), 90, { alpha: win(t, 10.0, 16.0), size: 26, border: '#ff7a4a' });
          K.pin(g, 'phía bắc', W(MAP, 0, 0.5, -28), 40, { alpha: win(t, 11.0, 14.0), size: 28, border: '#ffd27a' });
        }
        K.chip(g, 'Vạn Lý Trường Thành = bức tường dài vạn dặm (rất, rất dài)', 960, 150, { size: 30, alpha: win(t, 13.8, 40), border: '#ffd27a' });
      } else {
        K.chip(g, 'tường gạch trên sườn núi', 960, 150, { size: 32, alpha: win(t, 0.8, 4.0), border: '#c8b090' });
      }
      K.dip(g, bump(t, 4.2, 0.6));
      return;
    }
    if (b === 1) {
      g.text.era(era, g.p(t, 0.2, 1.0) * (1 - g.p(t, 2.0, 3.0)));
      K.chip(g, 'năm 221 trước Công nguyên · Tần Thủy Hoàng thống nhất đất nước', 960, 150, { size: 30, alpha: win(t, 0.6, 7.6), border: '#ffd27a' });
      K.chip(g, 'nối dài các đoạn tường cũ', 960, 150, { size: 32, alpha: win(t, 8.0, 10.4), border: '#c8b090' });
      if (T3) K.pin(g, 'lớp đất nện', W(SITE, frameX(t) - 8.5, 1.2, 1.8), 80, { alpha: win(t, 11.0, 16.0), size: 28, border: '#d8b070' });
      K.chip(g, 'nện đất từng lớp giữa hai tấm ván gỗ', 960, 215, { size: 28, alpha: win(t, 10.8, 15.6), border: '#d8b070' });
      K.photoCard(g, 'hanwall', 1480, 420, 500, { rot: 0.02, alpha: win(t, 15.8, 22.5), caption: 'tường đất cổ nhà Hán, vùng sa mạc' });
      K.chip(g, 'việc nặng nhọc, ở xa nhà', 960, 150, { size: 32, alpha: win(t, 15.8, 17.9), border: '#c8b090' });
      ['chữ viết chung', 'tiền chung', 'cách đo chung'].forEach((s, i) => K.chip(g, s, 430 + i * 480, 150, { size: 30, alpha: win(t, 18.0 + i * 0.9, 22.5), border: '#ffd27a' }));
      return;
    }
    if (b === 2) {
      g.text.era(era, g.p(t, 0.2, 1.0) * (1 - g.p(t, 2.0, 3.0)));
      K.chip(g, 'tháp canh dọc bức tường', 960, 150, { size: 32, alpha: win(t, 0.6, 2.8), border: '#c8b090' });
      if (T3) {
        BEACON_X.forEach((x, i) => K.pin(g, i === 0 ? 'thắp lửa báo tin' : 'tháp kế tiếp', W(WALL, x, beaconTop(i) + 3, zc(x)), 70, { alpha: win(t, BEACON_ON[i] + 0.4, BEACON_ON[i] + 3.2), size: 26, border: '#ffb060' }));
      }
      K.chip(g, 'ban ngày: khói', 640, 150, { size: 32, alpha: win(t, 9.2, 11.6), border: '#c8c8c8' });
      K.chip(g, 'ban đêm: lửa', 1280, 150, { size: 32, alpha: win(t, 10.2, 12.4), border: '#ff9a50' });
      K.chip(g, 'tin truyền từ tháp này sang tháp khác', 960, 150, { size: 30, alpha: win(t, 12.6, 16.8), border: '#ffd27a' });
      K.photoCard(g, 'beacon', 1600, 420, 300, { rot: 0.03, alpha: win(t, 14.6, 17.2), caption: 'tháp canh trên Trường Thành' });
      K.chip(g, 'cổng trong tường cho thương nhân và lạc đà đi qua', 960, 150, { size: 28, alpha: win(t, 17.8, 22.5), border: '#c8b090' });
      K.dip(g, bump(t, 17.3, 0.5));
      return;
    }
    if (b === 3) {
      g.text.era(era, g.p(t, 0.2, 1.0) * (1 - g.p(t, 2.0, 3.0)));
      // ruler bars (km)
      const ra = win(t, 0.8, 7.0, 0.6);
      if (ra > 0.01) {
        const ctx = g.ctx;
        ctx.save(); ctx.globalAlpha = ra;
        const x0 = 380, w1 = 330 * seg(t, 1.0, 2.6), w2 = 750 * seg(t, 3.4, 5.4);
        ctx.fillStyle = '#ff7a4a'; ctx.fillRect(x0, 180, w1, 16);
        ctx.fillStyle = '#ffcf5a'; ctx.fillRect(x0, 250, w2, 16);
        ctx.fillStyle = '#fff'; ctx.font = '600 28px Segoe UI, sans-serif'; ctx.textAlign = 'left';
        if (w1 > 4) ctx.fillText('đoạn nhà Minh: khoảng 8.800 km', x0, 168);
        if (w2 > 4) ctx.fillText('cộng tất cả các đoạn: hơn 20.000 km (theo một cuộc đo đạc)', x0, 238);
        ctx.restore();
      }
      const orb = (t >= 7.0 && t < 11.3) || t >= 16.3;
      if (orb && T3 && S.orbPts) {
        const u = t < 11.3 ? seg(t, 7.8, 11.0) : seg(t, 16.8, 20.2);
        const f = u * (S.orbPts.length - 1), i = Math.min(S.orbPts.length - 2, Math.floor(f)), k = f - i;
        const pa = S.orbPts[i], pb = S.orbPts[i + 1];
        const q = T3.project({ x: ORB[0] + lerp(pa[0], pb[0], k), y: ORB[1] + lerp(pa[1], pb[1], k), z: ORB[2] + lerp(pa[2], pb[2], k) });
        if (q.visible) {
          const ctx = g.ctx, a = (t < 11.3 ? win(t, 7.6, 11.3, 0.4) : win(t, 16.4, 21.0, 0.5));
          ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = '#ffe28a'; ctx.lineWidth = 6;
          ctx.beginPath(); ctx.arc(q.x, q.y, 62, 0, TAU); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(q.x + 44, q.y + 44); ctx.lineTo(q.x + 96, q.y + 96); ctx.stroke();
          ctx.restore();
        }
      }
      K.chip(g, 'tường chỉ rộng vài mét', 960, 150, { size: 34, alpha: win(t, 7.4, 10.8), border: '#ffd27a' });
      K.chip(g, 'từ Mặt Trăng: không thể thấy', 960, 150, { size: 34, alpha: win(t, 11.6, 16.0), border: '#a8c8ff' });
      K.chip(g, 'rất khó thấy, vì cùng màu với đất đá', 960, 150, { size: 32, alpha: win(t, 16.8, 22.0), border: '#ffd27a' });
      K.dip(g, Math.max(bump(t, 7.0, 0.5), bump(t, 11.3, 0.5), bump(t, 16.3, 0.5)));
      return;
    }
    if (b === 4) {
      g.text.era(era, g.p(t, 0.2, 1.0) * (1 - g.p(t, 2.0, 3.0)));
      K.chip(g, 'hàng triệu người đến mỗi năm', 960, 150, { size: 34, alpha: win(t, 0.6, 5.0), border: '#ffd27a' });
      K.chip(g, 'nhiều đoạn đã được sửa lại', 960, 150, { size: 32, alpha: win(t, 5.8, 9.8), border: '#c8b090' });
      K.photoCard(g, 'wall', 1480, 420, 520, { rot: 0.02, alpha: win(t, 10.0, 17.0), caption: 'Mộ Điền Dụ, gần Bắc Kinh' });
      K.chip(g, 'Di sản thế giới (U-nét-xcô, năm 1987)', 960, 150, { size: 32, alpha: win(t, 10.6, 17.4), border: '#9ad06a' });
    }
  },
};
