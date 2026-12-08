/**
 * scenes/c07/s01.js — c07s01 "Lucy đứng thẳng" (three.js, mode '3d', iteration 6).
 *
 * Role:      intro: pre-dawn haze over the East-African Rift (escarpment wall, lake glint, acacia
 *            savanna, far volcano), camera high and drifting; b1 the "family bush" — glowing tubes
 *            grow out of the haze above the land (trunk = tổ tiên chung, two top tips: tinh tinh ngày
 *            nay with the REAL chimpanzee photo card, and chúng ta with a faceless family silhouette;
 *            side twigs light up and fade = relatives that are gone); b2 the camera swoops into the
 *            badland gully at sunset where two scientist silhouettes uncover small bones one by one,
 *            then a dip to the museum vitrine with the REAL cast photo of Lucy's skeleton (3D framed
 *            card behind glass, rim-lit, slow dolly up); b3 the REAL museum reconstruction of Lucy as
 *            an overlay card + height ruler (Lucy 1,1 m · một em nhỏ · cửa 2 m), a Lucy silhouette
 *            walks upright across the grass (12 fps), an x-ray inset of hip + knee, then she climbs a
 *            big acacia at dusk; b4 Laetoli: the volcano puffs, ash falls and rain darkens it, two
 *            walkers leave footprints (instanced decals), layers cover them, scientists brush them
 *            open, then the REAL trackway photo (bản sao) card; b5 a day of Lucy's family (fruit,
 *            digging stick, cracking a seed between two stones, mother with baby, calm antelope and an
 *            ostrich), at sunset they climb the tree; b6 engine recap montage.
 *            People (2026-10-26 A+B pass, AGENTS rule 43): 3D people from ./_people.js (B rounded hominins and sapiens, A glTF
 *            walkers at mid distance); no silhouette sprites on the 3D stage (the 2D overlay pictograms keep C.drawBody).
 * Inputs:    3D scene contract (js/core/three3d.js header); kit js/fx3d/ (K); chapter helpers
 *            ./_lib.js (C: silhouettes, acacias, grass, animals); narration content/narration/c07.json;
 *            images c07/lucy_cast, c07/lucy_reconstruction, c07/laetoli_footprints, c07/chimpanzee
 *            (bound in init via K.bindImages).
 * Outputs:   default export scene module.
 * Invariants: render3d/render pure functions of (b, t) (T.time only for ripple/smoke/ash drift);
 *            render3d resets every property it animates and never creates/disposes objects;
 *            figures step at 12 fps; instance counts follow T.quality; labels at y <= ~820.
 *            Facts (storyboard §3): a bush not a ladder, chimpanzees are cousins (never at the root),
 *            Lucy a distant relative ~3,2 triệu năm, the cast is a cast, Laetoli ~3,6 triệu năm,
 *            the trackway photo is a replica. Child safety: the volcano is far, nobody near lava.
 * Failure:   without WebGL the engine shows its friendly 2D frame; render() tolerates g.three = null.
 */
import * as K from '../../js/fx3d/index.js';
import * as C from './_lib.js';
import * as Pe from './_people.js';

const { TAU, clamp, lerp, seg, sseg, win, step } = K;

const DUR = [21, 24, 21, 26, 21, 23];
const VIT = [800, 0, 0];       // museum vitrine set (b2 second half)
const LAE = [0, 0, 900];       // Laetoli ash plain (b4)
const GUL = [42, 0, 22];       // badland gully (b2)
const LAKE = [-40, 0, -95];
const TREE = [-20, 0, 12];     // the big acacia Lucy climbs (b3, b5)
const FRUIT = [-12, 0, 25];    // small fruit tree (b5)
const VOLC = [150, 0, -330];
const DIG = [-800, 0, 0];      // fossil dig site in the badlands (b2 first half)
const BUSH = [0, 7, -36];      // family bush origin (b1)
const BUSH_S = 1.3;
const W0 = [7, 0, 9];          // where Lucy stands at the start of b3

// ---------------------------------------------------------------------------------------
// land (pure)
// ---------------------------------------------------------------------------------------

function hf(x, z) {
  let y = 0.7 * K.vnoise(x / 18, z / 18) + 0.25 * K.vnoise(x / 5, z / 5) - 0.3;
  const wall = K.smooth((-x - 82) / 16);
  y += wall * (36 + 8 * K.vnoise(x / 9, z / 11));
  const gx = x - GUL[0], gz = z - GUL[2];
  const gm = Math.exp(-(gx * gx + gz * gz) / 420);
  y += gm * (2.4 - 3.2 * Math.abs(Math.sin(gx * 0.42 + 1.6 * K.vnoise(x / 6, z / 6))));
  const lx = x - LAKE[0], lz = z - LAKE[2];
  y -= 2.6 * Math.exp(-(lx * lx / 1400 + lz * lz / 400));
  return y;
}
function groundCol(x, z, y) {
  const gx = x - GUL[0], gz = z - GUL[2];
  const gm = Math.exp(-(gx * gx + gz * gz) / 420);
  if (gm > 0.25) { const band = 0.06 * Math.sin(y * 4); return [0.66 + band, 0.47 + band, 0.33]; }
  if (y > 5) return [0.46 + 0.05 * K.vnoise(x / 4, z / 4), 0.38, 0.3];
  if (y < -1.2) return [0.36, 0.33, 0.25];
  const n = K.vnoise(x / 9, z / 9);
  return [lerp(0.62, 0.48, n), lerp(0.52, 0.46, n), lerp(0.3, 0.24, n)];
}
const avoidTrees = (x, z) => (x > -34 && x < 18 && z > 4 && z < 46) || Math.hypot(x - GUL[0], z - GUL[2]) < 22
  || Math.hypot(x - LAKE[0], z - LAKE[2]) < 34 || x < -78 || (Math.abs(x) < 26 && z > -60 && z < 60);

// ---------------------------------------------------------------------------------------
// family bush (b1): branch paths in bush-local units (x right, y up)
// ---------------------------------------------------------------------------------------

const BRANCHES = [
  { pts: [[0, -3], [0.4, 2], [0, 6]], r: 0.55, t0: 1.0, t1: 4.0, kind: 'trunk' },
  { pts: [[0, 6], [-5, 11], [-9, 18], [-11.5, 26]], r: 0.38, t0: 5.0, t1: 9.5, kind: 'chimp' },
  { pts: [[0, 6], [4.5, 11], [7.5, 18], [9.5, 25], [11, 29]], r: 0.38, t0: 5.0, t1: 10.5, kind: 'us' },
  { pts: [[4.5, 11], [10, 13.5], [14, 17]], r: 0.22, t0: 7.0, t1: 8.2, kind: 'gone' },
  { pts: [[7.5, 18], [3.5, 21], [1.5, 24.5]], r: 0.22, t0: 7.5, t1: 8.7, kind: 'gone' },
  { pts: [[7.5, 18], [13, 20.5], [17, 22.5]], r: 0.22, t0: 8.0, t1: 9.2, kind: 'gone' },
  { pts: [[9.5, 25], [14, 26.5], [17.5, 28.5]], r: 0.2, t0: 8.5, t1: 9.7, kind: 'gone' },
  { pts: [[2.5, 8.5], [6, 8.2], [9, 9]], r: 0.2, t0: 9.0, t1: 10.2, kind: 'gone' },
  { pts: [[-5, 11], [-10, 12.5], [-13, 14]], r: 0.2, t0: 9.5, t1: 10.7, kind: 'gone' },
];
const bushGrow = (i, b, t) => (b < 0 ? 0 : b > 0 ? 1 : sseg(t, BRANCHES[i].t0, BRANCHES[i].t1));
const bushAlpha = (b, t) => (b < 0 ? 0 : b === 0 ? 1 : b === 1 ? 1 - sseg(t, 0.6, 2.4) : 0);
const bushTip = (i) => { const p = BRANCHES[i].pts[BRANCHES[i].pts.length - 1]; return { x: BUSH[0] + p[0] * BUSH_S, y: BUSH[1] + p[1] * BUSH_S, z: BUSH[2] }; };

// ---------------------------------------------------------------------------------------
// b3 Lucy walk / climb, b5 family (pure)
// ---------------------------------------------------------------------------------------

const W_STAND = 'stand';
const W_A = { p: 'walk', ph: 0.25 }, W_B = { p: 'walk', ph: 0.75 };
const CL_A = { p: 'climb', ph: 0.25 }, CL_B = { p: 'climb', ph: 0.75 };
const BRANCH_Y = 4.6;
// sleeping limbs of the big acacia (tree-local x, y of the axis; the people sit ON them)
const LIMB_R = { x0: 0.15, y0: 4.42, x1: 2.8, y1: 4.66, z: 0, r: 0.13 };
const LIMB_L = { x0: -0.15, y0: 4.4, x1: -2.6, y1: 4.62, z: 0, r: 0.13 };
/** Top surface (world y) of the limb at world x. */
function limbTop(wx) {
  const dx = wx - TREE[0];
  const L = dx >= 0 ? LIMB_R : LIMB_L;
  return hf(TREE[0], TREE[2]) - 0.1 + lerp(L.y0, L.y1, clamp((dx - L.x0) / (L.x1 - L.x0), 0, 1)) + L.r * 0.95;
}
const CLIMB_AT = [0.36, 0.34];   // climber's offset from the trunk axis (faces the trunk)
function lucyPos(t) {
  const ts = step(t, 12);
  if (ts < 4.2) return { x: W0[0], y: hf(W0[0], W0[2]), z: W0[2], f: 'stand' };
  if (ts < 12.6) {
    const k = seg(ts, 4.2, 12.6);
    const x = lerp(W0[0], TREE[0] + 0.9, k), z = lerp(W0[2], TREE[2] + 0.4, k);
    return { x, y: hf(x, z), z, f: 'walk' };
  }
  const c = Math.floor(clamp((ts - 12.8) / 0.9, 0, 3));          // 3 stepped climb frames, then sit
  if (ts < 12.8 + 2.7) return { x: TREE[0] + CLIMB_AT[0], y: hf(TREE[0], TREE[2]) + 0.4 + c * 1.35, z: TREE[2] + CLIMB_AT[1], f: 'climb', c };
  return { x: TREE[0] + 1.5, y: limbTop(TREE[0] + 1.5), z: TREE[2] + 0.06, f: 'sit' };
}
const FAM = [
  { p: [FRUIT[0] + 0.9, FRUIT[2] + 0.6], seat: [2.3, 0, 0.06], kind: 'reach' },
  { p: [-16.0, 22.0], seat: [-1.9, 0, 0.06], kind: 'dig' },
  { p: [-19.0, 20.0], seat: [0.85, 0, 0.06], kind: 'crack' },
  { p: [-14.0, 27.5], seat: [-0.75, 0, 0.06], kind: 'mother' },
];
function famPos(i, t) {
  const F = FAM[i];
  const ts = step(t, 12);
  const t0 = 14.4 + i * 0.7;
  let x = F.p[0], z = F.p[1];
  if (F.kind === 'mother') x = lerp(F.p[0], F.p[0] + 2.2, seg(ts, 9.6, 13.6));
  const gy = hf(x, z);
  if (ts < t0) return { x, y: gy, z, mode: 'ground' };
  const base = [TREE[0] + CLIMB_AT[0] * 1.2 * Math.sign(F.seat[0]), TREE[2] + CLIMB_AT[1]];
  if (ts < t0 + 1.4) { const k = seg(ts, t0, t0 + 1.4); const bx = lerp(x, base[0], k), bz = lerp(z, base[1], k); return { x: bx, y: hf(bx, bz), z: bz, mode: 'walk' }; }
  if (ts < t0 + 3.0) { const c = Math.floor(seg(ts, t0 + 1.4, t0 + 3.0) * 3); return { x: base[0], y: hf(TREE[0], TREE[2]) + 0.4 + c * 1.35, z: base[1], mode: 'climb' }; }
  return { x: TREE[0] + F.seat[0], y: limbTop(TREE[0] + F.seat[0]), z: TREE[2] + F.seat[2], mode: 'sit' };
}

// ---------------------------------------------------------------------------------------
// b4 Laetoli (pure)
// ---------------------------------------------------------------------------------------

const WALK_A = { z: -0.45, x0: -10, x1: 10, stepLen: 0.48 };
const WALK_B = { z: 0.55, x0: -10.6, x1: 9.4, stepLen: 0.4 };
const walkerX = (W, t) => lerp(W.x0, W.x1, seg(step(t, 12), 6.0, 11.8));
const printsOf = (W, t) => (t < 6 ? 0 : Math.floor((walkerX(W, t) - W.x0) / W.stepLen));
const ashAmt = (t) => sseg(t, 1.8, 4) * (1 - sseg(t, 7.5, 9.5));
const rainAmt = (t) => win(t, 4.4, 7.0, 0.5);
const coverK = (t) => Math.floor(sseg(t, 12.2, 14.2) * 3 + 1e-6) / 3;
const layerFade = (i, t) => 1 - sseg(t, 15.0 + i * 0.6, 16.4 + i * 0.6);

// ---------------------------------------------------------------------------------------
// camera + palette
// ---------------------------------------------------------------------------------------

const off = (A, x, y, z) => [A[0] + x, A[1] + y, A[2] + z];

function camFor(b, t) {
  if (b < 0) return { p: [lerp(-40, -10, sseg(t, 0, 30)), 60, 140], l: [-30, 8, -40], f: 46 };
  if (b === 0) return K.dolly({ from: { p: [0, 15, 58], l: [0, 22, -34], f: 46 }, to: { p: [0, 15, 52], l: [0, 21, -34], f: 46 }, t0: 0, t1: DUR[0] })(t);
  if (b === 1) {
    if (t < 8.8) {
      return K.camAt([
        { t: 0, p: off(DIG, 7, 16, 26), l: off(DIG, 0, 0.5, 0), f: 44 },
        { t: 3.0, p: off(DIG, -2.6, 2.9, 6.2), l: off(DIG, 0.3, 0.5, 0.4), f: 42 },
        { t: 8.8, p: off(DIG, -1.9, 2.2, 4.6), l: off(DIG, 0.5, 0.2, 0.6), f: 40 },
      ], t);
    }
    return K.dolly({ from: { p: off(VIT, 0.9, 1.3, 5.2), l: off(VIT, 0, 1.4, 0), f: 40 }, to: { p: off(VIT, 0.4, 2.6, 4.2), l: off(VIT, 0, 2.3, 0), f: 40 }, t0: 9.2, t1: DUR[1] })(t);
  }
  if (b === 2) {
    const L = lucyPos(t);
    const a = { p: [W0[0], hf(W0[0], W0[2]) + 1.0, W0[2] + 3.6], l: [W0[0], hf(W0[0], W0[2]) + 0.8, W0[2]], f: 42 };
    const lx = Math.max(L.x, TREE[0] + 2.5);
    const tk = { p: [lx + 0.8, hf(lx, L.z) + 1.4, L.z + 4.6], l: [lx - 0.5, hf(lx, L.z) + 0.75, L.z], f: 42 };
    const e = { p: off(TREE, 3, 4.4, 15), l: off(TREE, 3, 4.6, 0), f: 44 };
    if (t < 4.2) return a;
    if (t < 12.6) return K.mixPose(a, tk, sseg(t, 4.2, 6.0));
    return K.mixPose(tk, e, sseg(t, 12.6, 15.2));
  }
  if (b === 3) {
    return K.camAt([
      { t: 0, p: off(LAE, -6, 4.8, 21), l: off(LAE, 10, 6, -40), f: 46 },
      { t: 5.6, p: off(LAE, -4, 4.0, 15), l: off(LAE, 4, 3, -20), f: 46 },
      { t: 7.0, p: off(LAE, -1, 3.2, 10.5), l: off(LAE, 0, 0.7, 0), f: 44 },
      { t: 11.8, p: off(LAE, 1.5, 3.0, 9.5), l: off(LAE, 1, 0.6, 0), f: 44 },
      { t: 13.6, p: off(LAE, 1.2, 4.2, 10.5), l: off(LAE, 6, 4, -30), f: 46 },
      { t: 15.2, p: off(LAE, 0.6, 3.3, 4.6), l: off(LAE, 0, 0, -0.2), f: 42 },
      { t: 26, p: off(LAE, -0.6, 3.0, 4.2), l: off(LAE, -0.6, 0, -0.2), f: 42 },
    ], t);
  }
  if (b === 4) {
    const a = K.dolly({ from: { p: [-23, hf(-23, 32) + 2.3, 32], l: [-14.5, 1.3, 21.5], f: 46 }, to: { p: [-22, hf(-22, 31) + 2.2, 31], l: [-14.5, 1.3, 21.5], f: 44 }, t0: 0, t1: 14 })(t);
    const e = { p: [-17.0, hf(-17.0, 23) + 1.5, 23], l: [TREE[0] - 0.4, 5.0, TREE[2]], f: 48 };
    return K.mixPose(a, e, sseg(t, 15.0, 19.0));
  }
  return { p: [0, 20, 40], l: [0, 0, 0], f: 45 };
}

const PAL = {
  predawn: C.pal('dawn', { density: 0.0035, exposure: 1.35, hemiI: 0.9, sunDir: [1, 0.0, -0.4], sunAmt: 0.6 }),
  golden: C.pal('golden', { density: 0.0032, exposure: 1.15, sunDir: [0.9, 0.16, -0.6] }),
  sunset: C.pal('dusk', { density: 0.004, exposure: 1.35, keyI: 2.0, hemiI: 1.0, sunDir: [1, 0.08, -0.3], sunAmt: 1 }),
  museum: C.pal('museum', { density: 0.01, hemiI: 0.7, keyI: 1.2, exposure: 1.3 }),
  dusk: C.pal('dusk', { density: 0.0035, exposure: 1.35, keyI: 1.6, hemiI: 1.0, sunDir: [-0.2, 0.06, -1], sunAmt: 1 }),
  ashy: C.pal('mist', { top: '#4e6078', mid: '#aab2ba', bot: '#5e6266', fog: '#9aa4ae', density: 0.009, key: '#eef2f8', keyI: 1.7, hemiI: 1.1, exposure: 1.15 }),
  morning: C.pal('day', { density: 0.004, exposure: 1.05, sunDir: [0.4, 0.4, -1], sunAmt: 0.6 }),
};
function palFor(T, b, t) {
  if (b < 0) return PAL.predawn;
  if (b === 0) return PAL.golden;
  if (b === 1) return t < 8.8 ? PAL.sunset : PAL.museum;
  if (b === 2) return K.mixAtmo(T, PAL.golden, PAL.dusk, sseg(t, 12.6, 16));
  if (b === 3) return K.mixAtmo(T, PAL.ashy, PAL.morning, sseg(t, 11.8, 14.2));
  return K.mixAtmo(T, PAL.golden, PAL.dusk, sseg(t, 13.5, 17.5));
}
const setOf = (b, t) => (b === 1 ? (t >= 8.8 ? 'vit' : 'dig') : b === 3 ? 'lae' : 'rift');

// ---------------------------------------------------------------------------------------
// builders (init3d only)
// ---------------------------------------------------------------------------------------

function buildRift(T, S) {
  const { THREE } = T;
  const g = new THREE.Group();
  const lo = T.quality < 0.75;
  g.add(K.terrain(T, { w: 600, d: 600, nx: lo ? 70 : 104, nz: lo ? 70 : 104, hf, col: groundCol }));
  S.lake = K.waterPlane(T, { w: 150, d: 70, color: '#5a88a0', emissive: '#1a2c38', repeat: [10, 5] });
  S.lake.position.set(LAKE[0], -1.1, LAKE[2]);
  g.add(S.lake);
  g.add(C.acacias(T, { seed: 'c07s01-acacia', n: lo ? 40 : 70, area: [-78, -170, 160, 120], hf, avoid: avoidTrees }));
  g.add(C.grass(T, { seed: 'c07s01-grass', n: 900, area: [-60, -30, 60, 70], hf, avoid: (x, z) => Math.hypot(x - GUL[0], z - GUL[2]) < 16 }));
  S.tree = C.bigAcacia(T, { h: 7, limbs: [LIMB_R, LIMB_L] });
  S.tree.position.set(TREE[0], hf(TREE[0], TREE[2]) - 0.1, TREE[2]);
  g.add(S.tree);
  const ft = C.bigAcacia(T, { h: 4.4, canopy: '#56632e' });
  ft.position.set(FRUIT[0], hf(FRUIT[0], FRUIT[2]) - 0.1, FRUIT[2]);
  g.add(ft);
  const fr = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 6, 4), K.mat(T, '#e0902a', { emissive: '#4a2006' }), 12);
  const m4 = new THREE.Matrix4();
  const rr = T.rng('c07s01-fruit');
  for (let i = 0; i < 12; i++) { const a = rr() * TAU, d = 0.6 + rr() * 1.5; m4.makeTranslation(FRUIT[0] + Math.cos(a) * d, 3.2 + rr() * 0.4, FRUIT[2] + Math.sin(a) * d); fr.setMatrixAt(i, m4); }
  g.add(fr);
  // far volcano (Sadiman look)
  const vol = C.volcano(T, { r: 70, h: 46, color: '#4e4648' });
  vol.position.set(VOLC[0], -3, VOLC[2]);
  g.add(vol);
  S.vSmoke = [0, 1, 2].map((i) => { const s = K.texSprite(T, K.puffTex(T, 'c07s01-vsmoke' + i, '200,196,190'), 40, 30, { opacity: 0.5 }); g.add(s); return s; });
  // b3 Lucy, b5 family + animals
  S.lucy = Pe.person(T, 'lucy', [W_STAND, W_A, W_B, CL_A, CL_B, 'branchSit'], 1.1);
  g.add(S.lucy);
  S.lucyBlob = K.shadowBlob(T, 0.35);
  g.add(S.lucyBlob);
  const fp = {
    reach: [{ p: 'reach', ph: 0.2 }, { p: 'reach', ph: 0.7 }],
    dig: [{ p: 'dig', ph: 0.2, hold: 'dig' }, { p: 'dig', ph: 0.7, hold: 'dig' }],
    crack: [{ p: 'knap', ph: 0.2, hold: 'stone', holdL: 'stone' }, { p: 'knap', ph: 0.7, hold: 'stone', holdL: 'stone' }],
    mother: [{ p: 'babyWalk', ph: 0.25, baby: true }, { p: 'babyWalk', ph: 0.75, baby: true }],
  };
  S.fam = FAM.map((F, i) => {
    const baby = F.kind === 'mother';
    const tail = baby ? [{ ...W_A, p: 'babyWalk', baby: true }, { ...W_B, p: 'babyWalk', baby: true }, { ...CL_A, baby: true }, { ...CL_B, baby: true }, { p: 'branchSit', baby: true }] : [W_A, W_B, CL_A, CL_B, 'branchSit'];
    const s = Pe.person(T, 'lucy', [...fp[F.kind], ...tail], i === 3 ? 1.1 : 1.02);
    g.add(s);
    return s;
  });
  S.antelopes = [0, 1, 2].map(() => { const s = C.animalSprite(T, 'antelope', 1.3); g.add(s); return s; });
  S.ostrich = C.animalSprite(T, 'ostrich', 2.1);
  g.add(S.ostrich);
  // family bush
  const bush = new THREE.Group();
  bush.position.set(BUSH[0], BUSH[1], BUSH[2]);
  bush.scale.setScalar(BUSH_S);
  S.branches = BRANCHES.map((B, i) => {
    const curve = new THREE.CatmullRomCurve3(B.pts.map(([x, y], k) => new THREE.Vector3(x, y, Math.sin(i * 1.7 + k) * 0.8)));
    const tub = new THREE.TubeGeometry(curve, 40, B.r * 1.25, 6, false);
    const col = B.kind === 'gone' ? '#d8b078' : B.kind === 'trunk' ? '#ffd27a' : '#ffe2a0';
    const mesh = new THREE.Mesh(tub, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 1, fog: false, depthWrite: false }));
    mesh.userData.count = tub.index.count;
    mesh.userData.curve = curve;
    mesh.renderOrder = 3;
    bush.add(mesh);
    const head = T.glow(B.kind === 'gone' ? '#ffd8a0' : '#fff0c0', B.kind === 'gone' ? 2.2 : 3.4, 1);
    head.renderOrder = 4;
    bush.add(head);
    mesh.userData.head = head;
    return mesh;
  });
  S.bushHalo = T.glow('#ffcf8a', 46, 0.25);
  S.bushHalo.position.set(0, 14, -2);
  bush.add(S.bushHalo);
  S.bush = bush;
  g.add(bush);
  S.v3 = new THREE.Vector3();
  T.scene.add(g);
  S.rift = g;
}

function digHF(x, z) {
  const r = Math.hypot(x, z);
  const ridge = 2.2 * Math.abs(Math.sin(x * 0.32 + 1.4 * K.vnoise(x / 5, z / 5))) * K.smooth((r - 5) / 6);
  return 0.35 * K.vnoise(x / 2.5, z / 2.5) + ridge + 0.04 * z;
}
function digCol(x, z, y) {
  const band = 0.07 * Math.sin(y * 5.5);
  const n = 0.05 * K.vnoise(x / 1.5, z / 1.5);
  return [0.74 + band + n, 0.52 + band * 0.8 + n, 0.38 + band * 0.4];
}

function buildDig(T, S) {
  const { THREE } = T;
  const g = new THREE.Group();
  g.position.set(DIG[0], DIG[1], DIG[2]);
  const lo = T.quality < 0.75;
  g.add(K.terrain(T, { w: 140, d: 140, nx: lo ? 60 : 90, nz: lo ? 60 : 90, hf: digHF, col: digCol }));
  g.add(C.acacias(T, { seed: 'c07s01-dig-acacia', n: 18, area: [-60, -60, 60, -12], hf: digHF }));
  [[-3.5, -1.5, 0.6], [3.2, -2.4, 0.8], [2.4, 1.8, 0.35]].forEach(([x, z, r], i) => { const k = K.rock(T, { r, seed: 'c07s01-digrock' + i, color: '#8a6a58' }); k.position.set(x, digHF(x, z), z); g.add(k); });
  S.sci = [Pe.person(T, 'modern', [{ p: 'kneelBrush', ph: 0.1, hold: 'brush' }, { p: 'kneelBrush', ph: 0.4, hold: 'brush' }, { p: 'kneelBrush', ph: 0.7, hold: 'brush' }], 1.72), Pe.person(T, 'modern', [{ p: 'book', hold: 'book' }, 'stand'], 1.72, { i: 1 })];
  S.sci.forEach((sp) => g.add(sp));
  const bones = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.06, 0.34, 2, 6), K.mat(T, '#f4e8c8', { emissive: '#5a4a30' }), 8);
  const rb = T.rng('c07s01-bones');
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1);
  S.bonePts = [];
  for (let i = 0; i < 8; i++) {
    const x = 0.2 + (i % 4) * 0.42 + (rb() - 0.5) * 0.2, z = 0.2 + Math.floor(i / 4) * 0.55 + (rb() - 0.5) * 0.2;
    e.set(Math.PI / 2, rb() * TAU, 0); q.setFromEuler(e);
    v.set(x, digHF(x, z) + 0.06, z); sc.setScalar(0.8 + rb() * 0.6);
    m4.compose(v, q, sc); bones.setMatrixAt(i, m4);
    S.bonePts.push([x, digHF(x, z) + 0.12, z]);
  }
  S.bones = bones;
  g.add(bones);
  S.boneGlint = T.glow('#fff2c0', 1.0, 0.9);
  g.add(S.boneGlint);
  T.scene.add(g);
  S.dig = g;
}

function buildVitrine(T, S) {
  const { THREE } = T;
  const g = new THREE.Group();
  g.position.set(VIT[0], VIT[1], VIT[2]);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), K.mat(T, '#2a2c34', { rough: 0.6 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 16), K.mat(T, '#262a36'));
  wall.position.set(0, 8, -5);
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.9, 1.3), K.mat(T, '#3a3c44', { rough: 0.5 }));
  plinth.position.y = 0.45;
  const glass = new THREE.Mesh(new THREE.BoxGeometry(2.0, 3.4, 1.1), new THREE.MeshStandardMaterial({ color: '#c8e0f0', transparent: true, opacity: 0.1, roughness: 0.05, metalness: 0, depthWrite: false }));
  glass.position.y = 0.9 + 1.7;
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(glass.geometry), new THREE.LineBasicMaterial({ color: '#a8c0d8', transparent: true, opacity: 0.6 }));
  edges.position.copy(glass.position);
  S.cast = K.photoCard3d(T, S, 'cast', { width: 1.45, caption: 'bản đúc · ảnh thật', anchor: 'bottom' });
  S.cast.position.set(0, 0.95, 0);
  const halo = T.glow('#a8c8ff', 5, 0.35);
  halo.position.set(0, 2.4, -0.6);
  const spot = new THREE.SpotLight('#dce8ff', 120, 24, 0.55, 0.6, 1.4);
  spot.position.set(0.5, 7, 3);
  spot.target.position.set(0, 1.5, 0);
  const rim = new THREE.PointLight('#ffd8a0', 8, 10, 1.5);
  rim.position.set(-2.4, 3, 1.5);
  g.add(floor, wall, plinth, glass, edges, S.cast, halo, spot, spot.target, rim);
  T.scene.add(g);
  S.vit = g;
}

function buildLaetoli(T, S) {
  const { THREE } = T;
  const g = new THREE.Group();
  g.position.set(LAE[0], LAE[1], LAE[2]);
  S.ashGround = new THREE.Mesh(new THREE.PlaneGeometry(320, 320), new THREE.MeshStandardMaterial({ color: '#7a6a54', roughness: 1 }));
  S.ashGround.rotation.x = -Math.PI / 2; S.ashGround.receiveShadow = true;
  g.add(S.ashGround);
  const vol = C.volcano(T, { r: 40, h: 26, color: '#6e6664' });
  vol.position.set(30, -2, -75);
  g.add(vol);
  g.add(C.ranges(T, { seed: 'c07s01-lae-mtn', n: 6, x0: -120, dx: 40, z: -110, depth: 30, h: [10, 22], r: [20, 30], color: '#5a5660' }));
  S.puffs = [0, 1, 2, 3, 4].map((i) => { const s = K.texSprite(T, K.puffTex(T, 'c07s01-puff' + i, '170,166,164'), 18, 14, { opacity: 0.7 }); g.add(s); return s; });
  // footprints (decals) for two walkers + a bird track
  const fpGeo = new THREE.PlaneGeometry(1, 1);
  fpGeo.rotateX(-Math.PI / 2);
  const fpTex = T.canvasTexture(128, 64, (c) => {   // a human-like print: heel, arch, ball, big toe in line
    c.fillStyle = 'rgba(70,62,52,0.85)';
    c.beginPath(); c.ellipse(26, 34, 18, 13, 0, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(58, 30, 22, 11, -0.08, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(86, 30, 16, 15, 0, 0, TAU); c.fill();
    [[108, 22, 7], [111, 34, 5], [108, 43, 4.4], [103, 50, 4], [97, 55, 3.6]].forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); });
  });
  const fpMat = new THREE.MeshStandardMaterial({ map: fpTex, transparent: true, depthWrite: false, roughness: 1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  const mk = (W, n, size) => {
    const I = new THREE.InstancedMesh(fpGeo, fpMat, n);
    for (let i = 0; i < n; i++) {
      v.set(W.x0 + (i + 0.5) * W.stepLen, 0.012, W.z + (i % 2 ? 0.11 : -0.11)); sc.set(size * 0.38, 1, size * 0.18 * (i % 2 ? -1 : 1));
      m4.compose(v, q, sc); I.setMatrixAt(i, m4);
    }
    I.count = 0;
    g.add(I);
    return I;
  };
  S.printsA = mk(WALK_A, 44, 1.15);
  S.printsB = mk(WALK_B, 52, 0.95);
  S.birdPrints = new THREE.InstancedMesh(new THREE.CircleGeometry(0.035, 3).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#5a544a', roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }), 24);
  for (let i = 0; i < 24; i++) { v.set(-5 + i * 0.32, 0.013, 3 - i * 0.16 + (i % 2) * 0.06); sc.set(1, 1, 1); m4.compose(v, q, sc); S.birdPrints.setMatrixAt(i, m4); }
  S.birdPrints.count = 0;
  g.add(S.birdPrints);
  // time-lapse layers
  S.layers = ['#a89880', '#8e7c64', '#b6a68c'].map((c, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(26, 6), new THREE.MeshStandardMaterial({ color: c, roughness: 1, transparent: true, opacity: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 - i }));
    m.rotation.x = -Math.PI / 2; m.position.set(0, 0.02 + i * 0.012, 0.1);
    g.add(m);
    return m;
  });
  // walkers + scientists
  S.walkers = [Pe.person(T, 'lucy', [W_A, W_B], 1.12), Pe.person(T, 'lucy', [W_B, W_A], 0.98, { kid: false })];
  S.walkers.forEach((s) => g.add(s));
  S.bird = C.animalSprite(T, 'ostrich', 0.9);
  g.add(S.bird);
  S.brushers = [Pe.person(T, 'modern', [{ p: 'kneelBrush', ph: 0.1, hold: 'brush' }, { p: 'kneelBrush', ph: 0.6, hold: 'brush' }], 1.7), Pe.person(T, 'modern', [{ p: 'kneelBrush', ph: 0.6, hold: 'brush' }, { p: 'kneelBrush', ph: 0.1, hold: 'brush' }], 1.7, { i: 2 })];
  S.brushers.forEach((s) => g.add(s));
  // ash (points) + rain (line segments)
  const lo = T.quality < 0.75;
  const nA = lo ? 260 : 520;
  const rA = T.rng('c07s01-ash');
  S.ashBase = new Float32Array(nA * 4);
  for (let i = 0; i < nA; i++) { S.ashBase[i * 4] = (rA() - 0.5) * 40; S.ashBase[i * 4 + 1] = (rA() - 0.5) * 30 - 4; S.ashBase[i * 4 + 2] = rA(); S.ashBase[i * 4 + 3] = 0.5 + rA() * 0.7; }
  const ag = new THREE.BufferGeometry();
  ag.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nA * 3), 3));
  S.ash = new THREE.Points(ag, new THREE.PointsMaterial({ color: '#e8e4dc', size: 3.2, sizeAttenuation: false, transparent: true, opacity: 0.85, depthWrite: false }));
  S.ash.frustumCulled = false; S.nAsh = nA;
  g.add(S.ash);
  const nR = lo ? 120 : 240;
  const rR = T.rng('c07s01-rain');
  S.rainBase = new Float32Array(nR * 3);
  for (let i = 0; i < nR; i++) { S.rainBase[i * 3] = (rR() - 0.5) * 30; S.rainBase[i * 3 + 1] = (rR() - 0.5) * 20 - 2; S.rainBase[i * 3 + 2] = rR(); }
  const rg = new THREE.BufferGeometry();
  rg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nR * 6), 3));
  S.rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: '#c8d4e4', transparent: true, opacity: 0.5 }));
  S.rain.frustumCulled = false; S.nRain = nR;
  g.add(S.rain);
  T.scene.add(g);
  S.lae = g;
}

// ---------------------------------------------------------------------------------------
// per-frame helpers (pure, allocation-free)
// ---------------------------------------------------------------------------------------

const placeSprite = Pe.place;

function setBush(S, b, t) {
  const a = bushAlpha(b, t);
  S.bush.visible = a > 0.01;
  if (!S.bush.visible) return;
  const ts = step(t, 12);
  S.bushHalo.material.opacity = 0.22 * a;
  S.branches.forEach((m, i) => {
    const B = BRANCHES[i];
    const k = bushGrow(i, b, t);
    const segs = Math.floor(k * 40);
    m.geometry.setDrawRange(0, segs * 6 * 6);
    m.visible = segs > 0;
    // gone twigs: tips dim after they finish (stepped)
    const fade = B.kind === 'gone' && b === 0 ? step(sseg(ts, B.t1 + 1.2, B.t1 + 3.2), 4) : B.kind === 'gone' ? 1 : 0;
    m.material.opacity = a * (B.kind === 'gone' ? lerp(1, 0.45, fade) : 1);
    const head = m.userData.head;
    head.visible = segs > 0;
    m.userData.curve.getPointAt(clamp(k, 0, 1), head.position);
    const live = B.kind === 'chimp' || B.kind === 'us';
    const pulse = 0.85 + 0.15 * Math.sin(t * 3 + i);
    head.material.opacity = a * (B.kind === 'gone' ? lerp(1, 0.18, fade) : live ? pulse : k < 1 ? 1 : 0.5);
    const sz = (B.kind === 'gone' ? 2.2 : live ? 4.2 : 3) * (B.kind === 'gone' ? lerp(1, 0.6, fade) : 1);
    head.scale.set(sz, sz, 1);
  });
}

function setAsh(S, time, amt) {
  const arr = S.ash.geometry.attributes.position.array, B = S.ashBase;
  for (let i = 0; i < S.nAsh; i++) {
    const k = (time * 0.09 * B[i * 4 + 3] + B[i * 4 + 2]) % 1;
    arr[i * 3] = B[i * 4] + 0.6 * Math.sin(time * 0.5 + i);
    arr[i * 3 + 1] = 14 * (1 - k);
    arr[i * 3 + 2] = B[i * 4 + 1];
  }
  S.ash.geometry.attributes.position.needsUpdate = true;
  S.ash.geometry.setDrawRange(0, Math.floor(S.nAsh * clamp(amt, 0, 1)));
  S.ash.visible = amt > 0.01;
}

function setRain(S, ts, amt) {
  const arr = S.rain.geometry.attributes.position.array, B = S.rainBase;
  for (let i = 0; i < S.nRain; i++) {
    const k = (ts * 1.6 + B[i * 3 + 2]) % 1;
    const y = 12 * (1 - k);
    arr[i * 6] = B[i * 3]; arr[i * 6 + 1] = y; arr[i * 6 + 2] = B[i * 3 + 1];
    arr[i * 6 + 3] = B[i * 3] - 0.08; arr[i * 6 + 4] = y - 0.7; arr[i * 6 + 5] = B[i * 3 + 1];
  }
  S.rain.geometry.attributes.position.needsUpdate = true;
  S.rain.material.opacity = 0.5 * amt;
  S.rain.visible = amt > 0.01;
}

function groundColour(T, S, t) {
  const c = S.ashGround.material.color;
  if (t < 4) K.mixInto(T, c, '#7a6a54', '#bdb8ae', sseg(t, 1.8, 4));
  else if (t < 12) K.mixInto(T, c, '#bdb8ae', '#8a8680', sseg(t, 4.6, 6.6));
  else K.mixInto(T, c, '#8a8680', '#cfc8b8', sseg(t, 12, 14));
}

// ---------------------------------------------------------------------------------------
// overlay pieces (2D)
// ---------------------------------------------------------------------------------------

function family2d(g, x, y, s, a) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = clamp(a, 0, 1);
  C.drawBody(ctx, x - 26 * s, y, 132 * s, { ...C.BODY.stand, aR: 0.55, eR: 0.1 }, 'sapiens', '#1c140e', '#ffe0a0');
  C.drawBody(ctx, x + 28 * s, y, 92 * s, { ...C.BODY.stand, aL: -0.7, kid: true }, 'sapiens', '#1c140e', '#ffe0a0');
  ctx.restore();
}

function ruler(g, a) {
  if (a <= 0) return;
  const ctx = g.ctx;
  const x0 = 1290, x1 = 1790, yG = 790, pxm = 205;
  ctx.save();
  ctx.globalAlpha = clamp(a, 0, 1);
  ctx.fillStyle = 'rgba(10,14,26,0.82)';
  ctx.strokeStyle = 'rgba(255,214,140,0.7)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x0, yG - 2.25 * pxm - 30, x1 - x0, 2.25 * pxm + 50, 16); ctx.fill(); ctx.stroke();
  // metre scale
  ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x0 + 40, yG); ctx.lineTo(x0 + 40, yG - 2 * pxm); ctx.stroke();
  ctx.font = `600 22px ${K.FONT}`; ctx.fillStyle = '#ffe2a8'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  for (const m of [0, 1, 2]) { ctx.beginPath(); ctx.moveTo(x0 + 28, yG - m * pxm); ctx.lineTo(x0 + 52, yG - m * pxm); ctx.stroke(); if (m) ctx.fillText(m + ' m', x0 + 56, yG - m * pxm); }
  ctx.beginPath(); ctx.moveTo(x0 + 20, yG); ctx.lineTo(x1 - 20, yG); ctx.stroke();
  // Lucy (warm), a young child (outline), a door 2 m
  C.drawBody(ctx, x0 + 170, yG, 1.1 * pxm, C.BODY.stand, 'lucy', '#3a2a1c', '#ffcf8a');
  C.drawBody(ctx, x0 + 290, yG, 1.12 * pxm, { ...C.BODY.stand, kid: true }, 'sapiens', 'rgb(16,20,32)', '#9ec8ff');
  ctx.strokeStyle = '#c8b090'; ctx.lineWidth = 4;
  ctx.strokeRect(x0 + 360, yG - 2 * pxm, 0.85 * pxm, 2 * pxm);
  ctx.restore();
  K.chip(g, 'Lucy ≈ 1,1 m', x0 + 170, yG - 1.1 * pxm - 34, { size: 24, border: '#ffcf8a' });
  K.chip(g, 'một em nhỏ', x0 + 300, yG - 1.12 * pxm - 80, { size: 22, border: '#9ec8ff' });
  K.chip(g, 'cửa 2 m', x0 + 360 + 0.42 * pxm, yG - 2 * pxm - 2, { size: 22, border: '#c8b090' });
}

function xray(g, a, t) {
  if (a <= 0) return;
  const ctx = g.ctx;
  const x = 250, y = 430, w = 330, h = 360;
  ctx.save();
  ctx.globalAlpha = clamp(a, 0, 1);
  ctx.fillStyle = 'rgba(8,22,40,0.88)'; ctx.strokeStyle = '#7ac8ff'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#cfe8ff'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  const cx = x + w / 2;
  // pelvis (bowl), femurs angled inward, knees, shins straight down
  ctx.beginPath(); ctx.moveTo(cx - 70, y + 70); ctx.quadraticCurveTo(cx, y + 150, cx + 70, y + 70); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - 70, y + 70); ctx.lineTo(cx - 52, y + 112); ctx.moveTo(cx + 70, y + 70); ctx.lineTo(cx + 52, y + 112); ctx.stroke();
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(cx + s * 52, y + 112); ctx.lineTo(cx + s * 22, y + 230); ctx.lineTo(cx + s * 24, y + 330); ctx.stroke();
  }
  const pulse = 0.55 + 0.45 * Math.sin(t * 4);
  for (const [px, py] of [[cx - 52, y + 112], [cx + 52, y + 112], [cx - 22, y + 230], [cx + 22, y + 230]]) {
    const gr = ctx.createRadialGradient(px, py, 2, px, py, 30);
    gr.addColorStop(0, `rgba(255,214,120,${0.9 * pulse})`); gr.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(px, py, 30, 0, TAU); ctx.fill();
  }
  ctx.restore();
  K.chip(g, 'hông', x + w - 40, y + 112, { size: 24, alpha: a, border: '#ffd27a' });
  K.chip(g, 'đầu gối', x + w - 40, y + 230, { size: 24, alpha: a, border: '#ffd27a' });
}

function notes(g, x, y, t, a) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.font = `700 46px ${K.FONT}`; ctx.fillStyle = '#ffe2a8'; ctx.textAlign = 'center';
  for (let i = 0; i < 3; i++) {
    const k = ((step(t, 8) * 0.5 + i / 3) % 1);
    ctx.globalAlpha = clamp(a, 0, 1) * Math.sin(k * Math.PI);
    ctx.fillText(i % 2 ? '♫' : '♪', x + i * 60 - 60, y - k * 80);
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------------------
// module
// ---------------------------------------------------------------------------------------

export default {
  id: 'c07s01',
  mode: '3d',
  images: { cast: 'c07/lucy_cast', recon: 'c07/lucy_reconstruction', prints: 'c07/laetoli_footprints', chimp: 'c07/chimpanzee' },
  ambient: { name: 'wind', vol: 0.15 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Xem cây gia đình loài người', hotspot: { x: 960, y: 380 },
      sfx: [{ at: 0.3, name: 'wind', opts: { dur: 3, vol: 0.15 } }, { at: 2.0, name: 'sparkle', opts: { vol: 0.25 } }, { at: 12.0, name: 'chime', opts: { vol: 0.3 } },
        { at: 13.6, name: 'chime', opts: { pitch: 1.3, vol: 0.3 } }, ...[7.6, 8.4, 9.2, 10.0].map((at) => ({ at, name: 'pop', opts: { vol: 0.2 } }))] },
    { id: 'b2', duration: DUR[1], hint: 'Bấm để thấy bộ xương Lucy', hotspot: { x: 1250, y: 600 },
      sfx: [{ at: 0.2, name: 'wind', opts: { dur: 2, vol: 0.12 } }, ...[3.4, 4.2, 5.0, 5.8].map((at, i) => ({ at, name: 'pop', opts: { vol: 0.25, pitch: 1.2 + i * 0.1 } })),
        { at: 8.4, name: 'whoosh', opts: { vol: 0.15 } }, { at: 9.4, name: 'chime', opts: { vol: 0.3 } }, { at: 11.8, name: 'chime', opts: { pitch: 1.5, vol: 0.2 } }, { at: 13.0, name: 'hum', opts: { vol: 0.15, dur: 3 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Xem Lucy bước đi bằng hai chân', hotspot: { x: 960, y: 600 },
      sfx: [{ at: 0.5, name: 'chirp', opts: { vol: 0.25 } }, ...[5.0, 5.8, 6.6, 7.4, 8.2, 9.0].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.15 } })),
        { at: 7.6, name: 'chime', opts: { vol: 0.3 } }, { at: 13.0, name: 'whoosh', opts: { vol: 0.15 } }, { at: 16.0, name: 'chirp', opts: { vol: 0.2 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Xem núi lửa phun tro bụi', hotspot: { x: 1500, y: 300 },
      sfx: [{ at: 0.5, name: 'rumble', opts: { vol: 0.2, dur: 2 } }, { at: 2.5, name: 'wind', opts: { dur: 3, vol: 0.15 } }, { at: 4.6, name: 'water', opts: { dur: 2, vol: 0.12 } },
        ...[6.4, 7.1, 7.8, 8.5, 9.2, 9.9, 10.6, 11.3].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.12, pitch: 1.4 } })),
        { at: 12.4, name: 'whoosh', opts: { vol: 0.15 } }, { at: 17.2, name: 'chime', opts: { vol: 0.3 } }, { at: 19.0, name: 'sparkle', opts: { vol: 0.25 } }] },
    { id: 'b5', duration: DUR[4], hint: 'Xem một ngày của gia đình Lucy', hotspot: { x: 960, y: 560 },
      sfx: [{ at: 0.5, name: 'chirp', opts: { vol: 0.25 } }, { at: 4.2, name: 'pop', opts: { vol: 0.2 } }, ...[7.0, 7.5, 8.0].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.15 } })),
        { at: 12.0, name: 'wind', opts: { dur: 3, vol: 0.12 } }, { at: 16.0, name: 'chirp', opts: { vol: 0.2 } }] },
    { id: 'b6', duration: DUR[5], hint: 'Xem lại cả chương nhỏ', hotspot: { x: 960, y: 420 }, recap: { title: 'Tóm tắt' },
      sfx: [...[1.0, 4.4, 6.2, 10.4, 13.0].map((at) => ({ at, name: 'chime', opts: { vol: 0.3 } })), { at: 16.4, name: 'whoosh', opts: { vol: 0.2 } }] },
  ],

  init3d(T, S) {
    S.A = K.atmosphere(T, { preset: 'golden', shadowBox: 40, stars: true, starSeed: 'c07s01-stars' });
    buildRift(T, S);
    buildDig(T, S);
    buildVitrine(T, S);
    buildLaetoli(T, S);
  },

  init(S, g) {
    K.bindImages(S, g);
  },

  render3d(T, b, t, S) {
    const time = T.time;
    const set = setOf(b, t);
    const ts = step(t, 12);
    // ---- visibility reset
    S.rift.visible = set === 'rift';
    S.vit.visible = set === 'vit';
    S.dig.visible = set === 'dig';
    S.lae.visible = set === 'lae';
    S.sci.forEach((s) => { s.visible = false; });
    S.bones.visible = false;
    S.boneGlint.visible = false;
    S.lucy.visible = false;
    S.lucyBlob.visible = false;
    S.fam.forEach((s) => { s.visible = false; });
    S.antelopes.forEach((s) => { s.visible = false; });
    S.ostrich.visible = false;
    // ---- camera + atmosphere
    K.setCam(T, camFor(b, t), time, set === 'vit' ? 0.04 : b === 2 || b === 4 ? 0.06 : 0.2);
    const anchor = set === 'vit' ? VIT : set === 'lae' ? LAE : set === 'dig' ? DIG : b >= 2 ? TREE : [0, 0, 0];
    K.applyAtmosphere(T, S.A, palFor(T, b, t), { anchor });
    // ---- rift
    K.setWater(S.lake, -1.1, time);
    S.vSmoke.forEach((s, i) => {
      const k = (time * 0.025 + i / 3) % 1;
      s.position.set(VOLC[0] + 6 * k, 50 + 40 * k, VOLC[2]);
      s.scale.set(30 + 40 * k, 24 + 30 * k, 1);
      s.material.opacity = 0.45 * Math.sin(k * Math.PI);
    });
    setBush(S, b, t);
    if (set === 'dig') {
      const n = Math.floor(clamp((ts - 3.2) / 0.7, 0, 8));
      S.bones.visible = true;
      S.bones.count = n;
      if (n > 0) {
        const p = S.bonePts[n - 1];
        S.boneGlint.visible = true;
        S.boneGlint.position.set(p[0], p[1] + 0.05, p[2]);
        const g0 = 1 - seg(ts, 3.2 + (n - 1) * 0.7, 3.2 + n * 0.7);
        S.boneGlint.material.opacity = 0.35 + 0.6 * g0;
      }
      placeSprite(S.sci[0], 1.9, digHF(1.9, 0.9), 0.9, Math.floor(ts * 3), Pe.toward(1.9, 0.9, 0.9, 0.5, 0.3));
      placeSprite(S.sci[1], -1.0, digHF(-1.0, -0.4), -0.4, ts > 5 ? 0 : 1, Pe.toward(-1.0, -0.4, 0.5, 0.4, 0.3));
    }
    if (b === 2) {
      const L = lucyPos(t);
      const fr = L.f === 'stand' ? 0 : L.f === 'walk' ? 1 + (Math.floor(ts * 4) % 2) : L.f === 'climb' ? 3 + (L.c % 2) : 5;
      placeSprite(S.lucy, L.x, L.y, L.z, fr, L.f === 'climb' ? Pe.toward(L.x, L.z, TREE[0], TREE[2]) : L.f === 'sit' ? { yaw: 0.3 } : -1);
      S.lucyBlob.visible = L.f === 'stand' || L.f === 'walk';
      S.lucyBlob.position.set(L.x, L.y + 0.03, L.z);
    }
    if (b === 4) {
      FAM.forEach((F, i) => {
        const P = famPos(i, t);
        const s = S.fam[i];
        let fr;
        if (P.mode === 'ground') fr = F.kind === 'mother' ? Math.floor(ts * 3) % 2 : Math.floor(ts * (F.kind === 'crack' ? 2.5 : 1.5) + i) % 2;
        else if (P.mode === 'walk') fr = 2 + (Math.floor(ts * 4) % 2);
        else if (P.mode === 'climb') fr = 4 + (Math.floor(ts * 4) % 2);
        else fr = 6;
        const dir = P.mode === 'sit' ? { yaw: 0.3 } : P.mode === 'climb' ? Pe.toward(P.x, P.z, TREE[0], TREE[2]) : P.mode === 'walk' ? Pe.toward(P.x, P.z, TREE[0] + CLIMB_AT[0], TREE[2] + CLIMB_AT[1]) : F.kind === 'crack' ? -1 : 1;
        placeSprite(s, P.x, P.y, P.z, fr, dir);
      });
      [[-2, 2], [3, -3], [6, 4]].forEach(([x, z], i) => {
        const ax = x + 0.4 * Math.sin(time * 0.1 + i);
        placeSprite(S.antelopes[i], ax, hf(ax, z), z, Math.floor(time * 0.8 + i) % 2, i % 2 ? 1 : -1);
      });
      placeSprite(S.ostrich, 10, hf(10, -4), -4, Math.floor(time * 1.2) % 2, -1);
    }
    // ---- Laetoli
    if (set === 'lae') {
      groundColour(T, S, t);
      S.puffs.forEach((s, i) => {
        const k = (time * 0.05 + i / 5) % 1;
        const amt = 0.35 + 0.65 * sseg(t, 0.2, 2) * (1 - 0.6 * sseg(t, 10, 13));
        s.position.set(30 + 4 * k, 26 + 22 * k, -75);
        s.scale.set(16 + 22 * k, 12 + 16 * k, 1);
        s.material.opacity = 0.75 * amt * Math.sin(k * Math.PI);
      });
      setAsh(S, time, ashAmt(t));
      setRain(S, ts, rainAmt(t));
      S.printsA.count = printsOf(WALK_A, t);
      S.printsB.count = printsOf(WALK_B, t);
      S.birdPrints.count = Math.floor(clamp((ts - 8.6) / 0.12, 0, 24));
      const walking = t >= 5.6 && t < 12.6;
      [WALK_A, WALK_B].forEach((W, i) => {
        const s = S.walkers[i];
        s.visible = walking;
        if (walking) placeSprite(s, walkerX(W, t), 0, W.z, Math.floor(ts * 4 + i) % 2, 1);
      });
      S.bird.visible = t > 8.4 && t < 12.6;
      if (S.bird.visible) placeSprite(S.bird, lerp(-5, 3, seg(ts, 8.6, 11.5)), 0, lerp(3, -1, seg(ts, 8.6, 11.5)) - 0.3, Math.floor(ts * 6) % 2, 1);
      const cov = coverK(t);
      S.layers.forEach((m, i) => {
        const on = cov > i / 3 + 0.01;
        const a = on ? layerFade(i, t) : 0;
        m.visible = a > 0.01;
        m.material.opacity = a;
      });
      const brush = t > 14.4 && t < 19.5;
      S.brushers.forEach((s, i) => {
        s.visible = brush;
        if (brush) placeSprite(s, i ? 2.6 : -2.2, 0, i ? -1.4 : -1.2, Math.floor(ts * 3 + i) % 2, i ? -1 : 1);
      });
    }
  },

  render(g, b, t, S) {
    const T3 = g.three;
    if (b < 0) {
      g.text.era('Khoảng 7 đến 3 triệu năm trước', g.p(t, 0.2, 1.4), { sub: 'Đông Phi · thung lũng tách giãn' });
      K.motes(g, 'c07s01-intro', '#ffd8b0', 30, 0.3);
      return;
    }
    if (b === 0) {
      g.text.era('Khoảng 7 đến 3 triệu năm trước', g.p(t, 0.2, 1.2) * (1 - g.p(t, 5, 6)));
      if (!T3) return;
      const root = { x: BUSH[0], y: BUSH[1] + 6 * BUSH_S, z: BUSH[2] };
      K.pin(g, 'tổ tiên chung · khoảng 6–7 triệu năm trước', root, -150, { alpha: win(t, 4.8, 40), size: 28, border: '#ffd27a', maxY: 830 });
      const pc = T3.project(bushTip(1));
      if (pc.visible) {
        const a = g.p(t, 11.6, 12.4);
        K.photoCard(g, 'chimp', clamp(pc.x - 40, 200, 1700), clamp(pc.y - 150, 230, 640), 200, { rot: -0.04, alpha: a, caption: 'ảnh thật' });
        K.chip(g, 'tinh tinh ngày nay', clamp(pc.x - 40, 200, 1700), clamp(pc.y - 150, 230, 640) + 190, { size: 28, alpha: a, border: '#9ad06a' });
      }
      const pu = T3.project(bushTip(2));
      if (pu.visible) {
        const a = g.p(t, 13.4, 14.2);
        family2d(g, pu.x + 10, pu.y - 14, 1, a);
        K.chip(g, 'chúng ta', clamp(pu.x + 170, 200, 1760), clamp(pu.y - 90, 70, 800), { size: 32, alpha: a, border: '#ffd27a' });
      }
      K.chip(g, 'nhiều họ hàng đã biến mất', 1500, 690, { size: 28, alpha: win(t, 9.6, 40), border: '#d8b078' });
      K.chip(g, 'anh em họ, không phải ông bà', 480, 700, { size: 32, alpha: g.p(t, 16.0, 16.8), border: '#9ad06a' });
      return;
    }
    if (b === 1) {
      if (t < 8.8) {
        K.chip(g, 'Ê-ti-ô-pi-a, năm 1974', 960, 150, { size: 34, alpha: win(t, 1.6, 8.2), border: '#ffd27a' });
        K.pin(g, 'mảnh xương', { x: DIG[0] + 0.8, y: digHF(0.8, 0.5) + 0.2, z: DIG[2] + 0.5 }, 150, { alpha: win(t, 4.4, 8.2), size: 28, border: '#efe2c2' });
      } else {
        K.chip(g, 'Lucy · khoảng 3,2 triệu năm trước', 960, 150, { size: 36, alpha: g.p(t, 9.6, 10.3), border: '#ffd27a' });
        K.chip(g, 'bản đúc bộ xương (bản gốc ở Ê-ti-ô-pi-a)', 470, 700, { size: 26, alpha: g.p(t, 12.6, 13.2), border: '#a8c8ff' });
        K.chip(g, 'khoảng 40% bộ xương', 470, 770, { size: 26, alpha: g.p(t, 14.2, 14.8), border: '#a8c8ff' });
        notes(g, 1480, 470, t, win(t, 11.8, 17.4));
        K.chip(g, 'bài hát “Lucy”', 1480, 520, { size: 28, alpha: win(t, 11.8, 17.4), border: '#ffe2a8' });
        K.chip(g, 'Dinkinesh = “em thật tuyệt vời”', 1450, 620, { size: 30, alpha: g.p(t, 17.8, 18.5), border: '#ffd27a' });
      }
      K.dip(g, Math.max(win(t, 8.2, 9.3, 0.5), 1 - g.p(t, 0, 0.8)));
      return;
    }
    if (b === 2) {
      K.photoCard(g, 'recon', 330, 360, 400, { rot: -0.03, alpha: win(t, 0.4, 7.2, 0.6), caption: 'mô hình phục dựng (bảo tàng)' });
      ruler(g, win(t, 0.8, 7.2, 0.6));
      K.chip(g, 'đi bằng hai chân', 960, 150, { size: 36, alpha: win(t, 4.4, 7.4), border: '#ffd27a' });
      xray(g, win(t, 7.6, 12.6, 0.5), t);
      K.chip(g, 'hông và đầu gối cho thấy Lucy đi bằng hai chân', 960, 150, { size: 30, alpha: win(t, 7.8, 12.6), border: '#7ac8ff' });
      K.chip(g, 'có lẽ Lucy ngủ trên cây cho an toàn', 960, 150, { size: 32, alpha: win(t, 13.0, 16.0), border: '#c8a070' });
      K.chip(g, 'đi thẳng người: đôi tay rảnh để mang đồ', 960, 150, { size: 32, alpha: g.p(t, 16.2, 16.9), border: '#ffd27a' });
      return;
    }
    if (b === 3) {
      K.chip(g, 'Laetoli, Tanzania', 300, 150, { size: 32, alpha: g.p(t, 0.6, 1.3), border: '#ffd27a' });
      K.chip(g, 'tro núi lửa', 960, 150, { size: 32, alpha: win(t, 1.8, 4.4), border: '#c8c8d0' });
      K.chip(g, 'mưa nhẹ làm tro mềm', 960, 150, { size: 32, alpha: win(t, 4.6, 7.0), border: '#a8c8ff' });
      K.chip(g, 'dấu chân trong tro', 960, 150, { size: 32, alpha: win(t, 8.0, 12.2), border: '#ffd27a' });
      K.chip(g, 'tro khô cứng như xi măng', 960, 150, { size: 32, alpha: win(t, 12.4, 14.6), border: '#c8b090' });
      K.chip(g, 'năm 1978: tìm thấy', 960, 150, { size: 32, alpha: win(t, 14.8, 17.0), border: '#ffd27a' });
      const a = g.p(t, 16.8, 17.6);
      K.photoCard(g, 'prints', 1440, 380, 560, { rot: 0.02, alpha: a, caption: 'ảnh thật · bản sao dấu chân Laetoli' });
      K.chip(g, 'khoảng 3,6 triệu năm trước', 1440, 620, { size: 32, alpha: g.p(t, 20.4, 21.0), border: '#ffd27a' });
      K.chip(g, 'cổ hơn Lucy!', 1440, 700, { size: 30, alpha: g.p(t, 21.2, 21.8), border: '#9ad06a' });
      return;
    }
    if (b === 4) {
      if (!T3) return;
      K.pin(g, 'hái quả', { x: FRUIT[0] + 0.9, y: 2.2, z: FRUIT[2] + 0.6 }, 90, { alpha: win(t, 4.0, 14.2), size: 28, border: '#e0902a' });
      K.pin(g, 'đào củ', { x: -15.5, y: hf(-15.5, 20) + 1.2, z: 20 }, 100, { alpha: win(t, 5.4, 14.2), size: 28, border: '#c8a070' });
      K.pin(g, 'đập hạt', { x: -18.5, y: hf(-18.5, 18.5) + 0.9, z: 18.5 }, 130, { alpha: win(t, 6.8, 14.2), size: 28, border: '#c8a070' });
      K.chip(g, 'ở gần nhau cho an toàn', 960, 150, { size: 32, alpha: win(t, 10.0, 14.6), border: '#ffd27a' });
      K.chip(g, 'một đêm yên bình trên cây', 960, 150, { size: 32, alpha: g.p(t, 16.4, 17.2), border: '#ffb070' });
    }
  },
};
