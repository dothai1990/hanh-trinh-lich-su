/**
 * scenes/c06/s01.js — c06s01 "Sau thảm họa" (khoảng 66 đến 50 triệu năm trước), three.js (mode '3d').
 *
 * Role:      intro + b1 the grey ash dawn after the asteroid: burnt snags, falling ash, four burrow mounds; ferns
 *            uncurl row by row, the light turns green-gold and the small survivor (cut-out) and three more peek
 *            out of their mounds (a real photo card of the K-Pg boundary layer opens the beat); b2 a size ladder
 *            on the greening plain (the survivor cut-out, then generic low-poly "cỡ mèo / cỡ chó / cỡ bò" that are
 *            sizes, not species) with a time arrow; b3 warm Eocene forest: big trees with branches, early primates
 *            (cut-out) walk and leap between them, a globe chip "rừng xanh gần cực", sun shafts, a bat leaves a
 *            hollow at dusk; b4 Eohippus (cut-out) steps out of the ferns, nibbles, a toe strip 4 → 3 → 1 and a
 *            4-toe magnifier, a generic fox for size + the "Em có biết không?" card; b5 Gastornis (cut-out) beside
 *            a door and a rounded 3D child (B person), nuts on the ground (it eats seeds, never hunts); b6 "Tóm tắt" = the
 *            engine recap montage (js/core/recap.js) with the "Tiếp theo" plate (the shore teaser lives there).
 * Inputs:    3D scene contract (js/core/three3d.js header); narration content/narration/c06.json (6 beats);
 *            kit js/fx3d/ + ./_lib.js. Images: small_mammal (c05), early_primate, eohippus, gastornis (c06),
 *            kpg (c05/kpg_boundary photo card), earth (c01). CUE* = sentence starts (s), char-weighted from the mp3
 *            lengths (assets/audio/narration/manifest.json). Durations = mp3 length rounded up (+ ~1 s).
 * Outputs:   default export scene module, id 'c06s01'.
 * Invariants: render3d and render are pure functions of (b, t) (T.time / g.time derive from them); render3d resets
 *            every property it animates each frame and never creates or disposes objects; stop-motion at 12 fps;
 *            labels at y <= ~850; Gastornis eats seeds and fruit, nothing is hunted; the size ladder animals are
 *            generic low-poly shapes, never ancient species.
 * Failure:   without WebGL the engine shows its friendly 2D frame; render() tolerates g.three = null.
 */
import * as K from '../../js/fx3d/index.js';
import * as L from './_lib.js';
import * as PE from './_people.js';

const { TAU, lerp, clamp, seg, sseg, win, step } = K;

const DUR = [22, 22.5, 21.5, 23, 20, 21.5];
const CUE = [
  [0.3, 1.7, 7.2, 10.2, 15.1],
  [0.3, 5.6, 9.7, 13.6, 17.8],
  [0.3, 3.5, 7.5, 13.0, 17.1],
  [0.3, 3.5, 9.8, 15.3, 16.7],
  [0.3, 2.8, 8.6, 14.9],
];
const FOREST = [400, 0, 0];

// ---------------------------------------------------------------------------------------
// palettes (K.mixAtmo blends them)
// ---------------------------------------------------------------------------------------
const ASH = { top: '#3a3a4a', mid: '#7a6458', bot: '#2a2622', fog: '#6a5a52', density: 0.014, key: '#d8b8a0', keyI: 1.5, hemiSky: '#a8a8b8', hemiGround: '#5a4c44', hemiI: 1.5, sunDir: [-0.55, -0.02, -1], sunAmt: 0.55, sunGlow: 0.7, stars: 0, exposure: 1.4 };
const GREEN = { top: '#4a86b8', mid: '#f2d6a0', bot: '#6a7a50', fog: '#d8c8a0', density: 0.008, key: '#ffd8a0', keyI: 2.3, hemiSky: '#a8c4e0', hemiGround: '#5a5a38', hemiI: 1.1, sunDir: [-0.55, 0.22, -1], sunAmt: 0.95, sunGlow: 0.9, stars: 0, exposure: 1.1 };
const GREEN_B1 = { ...GREEN, sunDir: [-0.45, 0.6, 0.65], sunAmt: 0, keyI: 2.4, hemiI: 1.25, density: 0.006 };
const EOCENE = { top: '#3c7a96', mid: '#d6e0a4', bot: '#4a6a3a', fog: '#a8c490', density: 0.014, key: '#fff0c0', keyI: 2.4, hemiSky: '#b0d0c8', hemiGround: '#5a6a3a', hemiI: 1.15, sunDir: [0.4, 0.6, 0.75], sunAmt: 0, sunGlow: 0.5, stars: 0, exposure: 1.1 };
const EOC_DUSK = { top: '#2a4a7a', mid: '#e89a6a', bot: '#4a4a3a', fog: '#b08a70', density: 0.014, key: '#ffb070', keyI: 1.9, hemiSky: '#a0a0c8', hemiGround: '#5a4a38', hemiI: 1.0, sunDir: [0.9, 0.18, 0.6], sunAmt: 0, sunGlow: 0.9, stars: 0, exposure: 1.2 };
const GROUND_ASH = '#8a7a70', GROUND_GREEN = '#9cbc62';

// ---------------------------------------------------------------------------------------
// land (pure functions shared by builders, per-frame setters and labels)
// ---------------------------------------------------------------------------------------
const hfP = K.hillsHF([[-34, -40, 4, 20], [34, -44, 5, 22], [0, -70, 8, 26]], { base: 0.35, noise: 7 });
const hfF = K.hillsHF([[-26, -32, 4, 18], [28, -28, 5, 16]], { base: 0.4, noise: 8 });
const colNeutral = (x, z) => { const v = K.vnoise(x / 4, z / 4); return [0.8 + 0.16 * v, 0.76 + 0.14 * v, 0.7 + 0.1 * v]; };

// plain set (b < 0 .. b1)
const MOUNDS = [{ x: 1.8, z: -3.0, r: 1.0 }, { x: -2.3, z: -3.6, r: 0.95 }, { x: 5.0, z: -3.4, r: 0.9 }, { x: 7.2, z: -6.0, r: 0.85 }];
const SURVIVOR = { x: 0.7, z: -1.4, len: 1.15 };
const PEEK = [{ m: 1, t0: 11.3, face: 'right' }, { m: 2, t0: 12.7, face: 'left' }, { m: 3, t0: 14.1, face: 'left' }];
const LADDER = [
  { kind: 'mouse', x: -7.6, t0: 1.4, label: 'to cỡ con chuột', chip: 'ngay sau thảm họa', h: 0.28 },
  { kind: 'cat', x: -2.4, t0: 9.7, label: 'to cỡ con mèo', chip: 'vài trăm nghìn năm', h: 0.95, L: 1.0 },
  { kind: 'dog', x: 2.9, t0: 13.6, label: 'to cỡ con chó lớn', chip: 'chưa đến 1 triệu năm', h: 1.5, L: 1.6 },
  { kind: 'cow', x: 8.8, t0: 17.8, label: 'to cỡ con bò', chip: 'khoảng 10 triệu năm', h: 2.6, L: 2.7 },
];
const LAD_Z = -2.4;

// forest set (b2..b4), local coordinates
const TREES = [
  { x: -3.4, z: -4.2, h: 8, br: [[[0.1, 3.4, 0], [-3.3, 4.4, 0.2]], [[0.1, 5.2, 0], [3.0, 6.0, 0.3]]] },
  { x: 2.4, z: -4.0, h: 8.4, br: [[[0.1, 3.8, 0], [-3.0, 4.7, 0.2]], [[0.1, 5.6, 0], [3.1, 6.5, 0.2]]] },
  { x: 7.6, z: -4.6, h: 8, br: [[[0.1, 4.2, 0], [-3.2, 5.0, 0]], [[0.1, 5.8, 0], [2.4, 6.4, 0.3]]] },
];
const HOLLOW = [2.4 + 0.15, 2.4, -3.38];   // dark hollow on the middle trunk (b3)
// primate waypoints (set-local, x/y/z of the feet on a branch); `leap` = arc height of the jump into this point
const wp = (t, x, y, z, leap = 0) => ({ t, p: [x, y, z], leap });
const PRIMATES = [
  [wp(0, -1.5, 5.82, -3.9), wp(7.6, -1.5, 5.82, -3.9), wp(8.7, -0.8, 5.98, -3.9), wp(9.7, 0.7, 4.72, -3.8, 1.1), wp(11.6, 1.7, 4.45, -3.8), wp(16.2, 1.7, 4.45, -3.8), wp(17.4, 2.3, 4.4, -3.8)],
  [wp(0, 4.8, 6.35, -4.1), wp(8.5, 4.8, 6.35, -4.1), wp(11.5, 7.7, 5.1, -4.3, 0.9), wp(15, 7.7, 5.1, -4.3), wp(18, 6.6, 5.0, -4.3)],
  [wp(0, -5.6, 4.35, -4.0), wp(5, -5.6, 4.35, -4.0), wp(6.5, -4.6, 4.2, -4.0), wp(14, -4.6, 4.2, -4.0), wp(15.5, -3.8, 4.1, -4.0)],
];
/** Position + moving flag + heading of a waypoint path at time t (pure). */
function pathAt(wps, t) {
  let i = 0;
  while (i < wps.length - 1 && t > wps[i + 1].t) i++;
  const a = wps[i], z = wps[Math.min(i + 1, wps.length - 1)];
  const k = a === z ? 0 : sseg(t, a.t, z.t);
  const p = [lerp(a.p[0], z.p[0], k), lerp(a.p[1], z.p[1], k) + (z.leap || 0) * Math.sin(Math.PI * k), lerp(a.p[2], z.p[2], k)];
  return { p, moving: a !== z && k > 0 && k < 1, dir: Math.sign(z.p[0] - a.p[0]) || 0, leaping: (z.leap || 0) > 0 && k > 0 && k < 1 };
}

const EOH = { x0: 6.2, x1: 1.0, z: 0.0, len: 1.5 };
const GAS = { x0: -8.0, x1: -0.6, z: 0.0, len: 2.2 };
const DOOR = { x: 2.1, z: -0.4 };
const NUTS = [{ x: 0.3, z: 0.5, tEat: 10.7 }, { x: 0.65, z: 0.2, tEat: 12.0 }, { x: 0.95, z: 0.55, tEat: 13.3 }];

/** Eohippus x along its walk (stop-motion steps). */
const eohX = (t) => lerp(EOH.x0, EOH.x1, sseg(step(t, 12), 0.3, 6.8));
const gasX = (t) => lerp(GAS.x0, GAS.x1, sseg(step(t, 12), 0.3, 7.5));

function setOf(b) { return b <= 1 ? 'plain' : 'forest'; }

function camFor(b, t) {
  if (b < 0) return { p: [0.5, 1.5, 9.5], l: [2.0, 0.7, -3], f: 44 };
  if (b === 0) return K.camAt([{ t: 0, p: [0.5, 1.5, 9.5], l: [2.0, 0.7, -3], f: 44 }, { t: 22, p: [1.8, 1.15, 6.9], l: [2.2, 0.65, -3], f: 40 }], t);
  if (b === 1) return K.camAt([{ t: 0, p: [-2.0, 2.6, 15.5], l: [0.5, 1.1, -2], f: 42 }, { t: 22, p: [2.6, 2.5, 14.8], l: [1.0, 1.1, -2], f: 42 }], t);
  const F = FOREST;
  if (b === 2) return K.camAt([{ t: 0, p: [F[0] + 3.2, 4.8, 8.0], l: [F[0] + 2.6, 4.6, -4], f: 46 }, { t: 21.5, p: [F[0] + 2.6, 4.3, 6.8], l: [F[0] + 2.4, 4.7, -4], f: 46 }], t);
  if (b === 3) return K.camAt([{ t: 0, p: [F[0] + 3.2, 1.15, 7.2], l: [F[0] + 2.6, 0.6, 0], f: 42 }, { t: 23, p: [F[0] + 0.9, 1.0, 6.4], l: [F[0] + 0.6, 0.6, 0], f: 42 }], t);
  return K.camAt([{ t: 0, p: [F[0] + 0.0, 1.5, 10], l: [F[0] + 0.4, 1.0, 0], f: 42 }, { t: 20, p: [F[0] + 0.6, 1.4, 9.0], l: [F[0] + 0.5, 1.0, 0], f: 42 }], t);
}

function palFor(T, b, t) {
  if (b < 0) return ASH;
  if (b === 0) return K.mixAtmo(T, ASH, GREEN, sseg(t, 1.2, 14));
  if (b === 1) return GREEN_B1;
  if (b === 2) return K.mixAtmo(T, EOCENE, EOC_DUSK, sseg(t, 13.5, 20));
  if (b === 3) return EOCENE;
  return K.mixAtmo(T, EOCENE, { ...EOCENE, key: '#ffe0a8', keyI: 2.1, sunDir: [-0.6, 0.4, 0.7] }, sseg(t, 0, 8));
}

/** Green-ness of the plain (0 grey .. 1 green). */
const greenK = (b, t) => (b < 0 ? 0 : b === 0 ? sseg(t, 1.2, 14) : 1);

/** Pop-in scale 0..1.12..1 (stop-motion 12 fps) starting at t0. */
function pop(t, t0) {
  const k = seg(step(t, 12), t0, t0 + 0.5);
  if (k <= 0) return 0;
  return k < 0.6 ? lerp(0, 1.14, k / 0.6) : lerp(1.14, 1, (k - 0.6) / 0.4);
}

export default {
  id: 'c06s01',
  mode: '3d',
  images: {
    mammal: 'c05/small_mammal', primate: 'c06/early_primate', eohippus: 'c06/eohippus', gastornis: 'c06/gastornis',
    kpg: 'c05/kpg_boundary', earth: 'c01/earth',
  },
  ambient: { name: 'wind', vol: 0.2 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Xem mặt đất xanh lên', hotspot: { x: 800, y: 660 },
      sfx: [{ at: 0.9, name: 'chirp', opts: { vol: 0.25 } }, { at: 7.9, name: 'sparkle', opts: { vol: 0.4 } }, { at: 11.4, name: 'chirp', opts: { vol: 0.35, pitch: 1.8 } }, { at: 12.8, name: 'chirp', opts: { vol: 0.35, pitch: 2.0 } }, { at: 14.2, name: 'chirp', opts: { vol: 0.35, pitch: 1.7 } }, { at: 15.8, name: 'chime', opts: { vol: 0.3 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Xem thú nhỏ lớn dần lên', hotspot: { x: 960, y: 560 },
      sfx: [{ at: 1.5, name: 'pop', opts: { vol: 0.4, pitch: 1.4 } }, { at: 9.8, name: 'pop', opts: { vol: 0.4, pitch: 1.1 } }, { at: 13.7, name: 'pop', opts: { vol: 0.4, pitch: 0.9 } }, { at: 18.1, name: 'pop', opts: { vol: 0.45, pitch: 0.7 } }, { at: 19.6, name: 'chime', opts: { vol: 0.3 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Xem thú nhảy trong rừng ấm', hotspot: { x: 1000, y: 500 },
      sfx: [{ at: 0.6, name: 'chirp', opts: { vol: 0.3 } }, { at: 3.6, name: 'sparkle', opts: { vol: 0.3 } }, { at: 9.3, name: 'chirp', opts: { vol: 0.3, pitch: 1.5 } }, { at: 14.0, name: 'chime', opts: { vol: 0.25 } }, { at: 17.7, name: 'whoosh', opts: { vol: 0.3, pitch: 1.6 } }, { at: 20.0, name: 'chirp', opts: { vol: 0.25, pitch: 2 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Xem ngựa tí hon bước ra', hotspot: { x: 1150, y: 790 },
      sfx: [0.9, 1.5, 2.1, 2.7, 3.3].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.3 } }))
        .concat([{ at: 10.4, name: 'pop', opts: { vol: 0.35 } }, { at: 12.2, name: 'pop', opts: { vol: 0.35, pitch: 1.2 } }, { at: 14.0, name: 'pop', opts: { vol: 0.35, pitch: 1.5 } }, { at: 15.8, name: 'chime', opts: { vol: 0.3 } }, { at: 19.7, name: 'pop', opts: { vol: 0.35 } }, { at: 20.2, name: 'pop', opts: { vol: 0.35, pitch: 1.1 } }, { at: 20.7, name: 'pop', opts: { vol: 0.35, pitch: 1.2 } }, { at: 21.2, name: 'pop', opts: { vol: 0.35, pitch: 1.4 } }, { at: 21.6, name: 'sparkle', opts: { vol: 0.35 } }]) },
    { id: 'b5', duration: DUR[4], hint: 'Xem chim khổng lồ bước tới', hotspot: { x: 900, y: 520 },
      sfx: [{ at: 0.9, name: 'thud', opts: { size: 'big', vol: 0.5 } }, { at: 1.8, name: 'thud', opts: { size: 'big', vol: 0.5 } }, { at: 2.6, name: 'thud', opts: { size: 'big', vol: 0.45 } }, { at: 10.7, name: 'pop', opts: { vol: 0.3, pitch: 0.8 } }, { at: 12.0, name: 'pop', opts: { vol: 0.3, pitch: 0.8 } }, { at: 13.3, name: 'pop', opts: { vol: 0.5, pitch: 0.6 } }] },
    { id: 'b6', duration: DUR[5], hint: 'Xem lại cả chương nhỏ', hotspot: { x: 960, y: 420 }, recap: { title: 'Tóm tắt' }, sfx: L.recapSfx(5, DUR[5]) },
  ],

  init3d(T, S) {
    const { THREE, scene } = T;
    S.A = K.atmosphere(T, { preset: 'golden', shadows: false });
    S.c1 = new THREE.Color();

    // ---------------- plain set (after the impact) ----------------
    const P = new THREE.Group();
    const nP = T.quality < 0.75 ? 44 : 64;
    S.plain = K.terrain(T, { w: 150, d: 150, nx: nP, nz: nP, hf: hfP, col: colNeutral });
    P.add(S.plain);
    P.add(L.snags(T, { seed: 'c06s01-snags', n: 28, area: [-45, -55, 45, -9], hf: hfP, h: [3, 9], avoid: (x, z) => Math.abs(x - 2) < 5 && z > -12 }));
    // two patches: behind the mounds, and at the far edges (the middle stays clear for the burrows and the ladder)
    S.fernsG = [
      L.growPatch(T, K.ferns(T, { seed: 'c06s01-ferns', n: 46, area: [-14, -11, 16, -6.6], hf: hfP, size: [0.6, 1.15], color: '#78bc5c' })),
      L.growPatch(T, K.ferns(T, { seed: 'c06s01-ferns-e', n: 26, area: [-15, -6, -10.5, 1.5], hf: hfP, size: [0.6, 1.1], color: '#78bc5c' })),
      L.growPatch(T, K.ferns(T, { seed: 'c06s01-ferns-f', n: 26, area: [12.5, -6, 17, 1.5], hf: hfP, size: [0.6, 1.1], color: '#78bc5c' })),
    ];
    S.fernsG.forEach((G) => P.add(G.im));
    S.mounds = MOUNDS.map((m) => {
      const mound = new THREE.Mesh(new THREE.SphereGeometry(m.r, 12, 7, 0, TAU, 0, Math.PI / 2), K.mat(T, '#8a6c54'));
      mound.scale.set(1.2, 0.38, 1);
      mound.position.set(m.x, hfP(m.x, m.z) - 0.02, m.z);
      P.add(mound);
      return mound;
    });
    S.ash = L.particleField(T, { n: 520, area: [44, 14, 40], size: 0.16, color: '#d8d0c8', seed: 'c06s01-ash', opacity: 0.8 });
    P.add(S.ash);
    // cut-outs on the plain: the survivor + 3 peekers + the ladder mouse
    S.survivor = K.cutout(T, S, 'mammal', { length: SURVIVOR.len, shadow: true });
    P.add(S.survivor);
    S.peek = PEEK.map(() => { const c = K.cutout(T, S, 'mammal', { length: 1.0 }); P.add(c); return c; });
    S.ladMouse = K.cutout(T, S, 'mammal', { length: 1.25, shadow: true });
    P.add(S.ladMouse);
    S.ladder = LADDER.slice(1).map((a) => {
      const q = L.quadruped(T, a.kind, a.L);
      P.add(q); return q;
    });
    S.blobs = LADDER.slice(1).map((a) => { const bl = K.shadowBlob(T, a.L * 0.7, 0.4); P.add(bl); return bl; });
    scene.add(P);
    S.P = P;

    // ---------------- forest set ----------------
    const F = new THREE.Group();
    F.position.set(FOREST[0], 0, FOREST[2]);
    const nF = T.quality < 0.75 ? 40 : 60;
    S.floor = K.terrain(T, { w: 130, d: 130, nx: nF, nz: nF, hf: hfF, col: (x, z) => { const v = K.vnoise(x / 3.5, z / 3.5); return [0.3 + 0.1 * v, 0.46 + 0.1 * v, 0.2 + 0.05 * v]; } });
    F.add(S.floor);
    F.add(K.forest(T, { seed: 'c06s01-forest', n: 100, area: [-55, -62, 55, -9], hf: hfF, kinds: ['palm'], h: [7, 12], color: '#5a9a48', avoid: (x, z) => z > -24 && x > -22 && x < 22 }));
    F.add(K.forest(T, { seed: 'c06s01-forest2', n: 36, area: [-50, -60, 50, -22], hf: hfF, kinds: ['round'], h: [5, 8], color: '#4f8a3c', avoid: (x, z) => z > -30 && x > -26 && x < 26 }));
    F.add(K.ferns(T, { seed: 'c06s01-ferns2', n: 80, area: [-14, -9, 16, 5], hf: hfF, size: [0.7, 1.2], color: '#7cc65c' }));
    S.trees = TREES.map((tr, i) => {
      const g = L.branchTree(T, { h: tr.h, branches: tr.br, seed: 'c06s01-tree' + i, sideLeaves: false, leaf: '#5a9a48', leaf2: '#78b858', trunk: '#7a5c40' });
      g.position.set(tr.x, hfF(tr.x, tr.z), tr.z);
      F.add(g); return g;
    });
    S.hollow = new THREE.Mesh(new THREE.CircleGeometry(0.4, 10), K.mat(T, '#120c08'));
    S.hollow.scale.set(0.8, 1.1, 1);
    S.hollow.position.set(HOLLOW[0], HOLLOW[1], HOLLOW[2]);
    F.add(S.hollow);
    S.shafts = L.sunShafts(T, { n: 8, color: '#fff0c0', seed: 'c06s01-shafts' });
    F.add(S.shafts);
    S.prim = PRIMATES.map(() => { const c = K.cutout(T, S, 'primate', { length: 1.9, shadow: false }); F.add(c); return c; });
    S.bat = L.batSprite(T, 1.3);
    F.add(S.bat);
    S.eoh = K.cutout(T, S, 'eohippus', { length: EOH.len, shadow: true });
    S.fox = L.quadruped(T, 'fox', 1.0);
    S.foxBlob = K.shadowBlob(T, 0.9, 0.4);
    S.gas = K.cutout(T, S, 'gastornis', { length: GAS.len, shadow: true });
    F.add(S.eoh, S.fox, S.foxBlob, S.gas);
    S.door = new THREE.Group();
    const wood = K.mat(T, '#7a5a3a');
    const dTop = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 0.14), wood); dTop.position.y = 2.0;
    const dL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.0, 0.14), wood); dL.position.set(-0.5, 1.0, 0);
    const dR = dL.clone(); dR.position.x = 0.5;
    const dIn = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.95), K.mat(T, '#8a6a46', { side: THREE.DoubleSide })); dIn.position.set(0, 0.98, -0.03);
    S.door.add(dTop, dL, dR, dIn);
    S.door.position.set(DOOR.x, hfF(DOOR.x, DOOR.z), DOOR.z);
    S.child = PE.plainB(T, { kid: true, height: 1.1 });      // B: rounded child (A+B rule), a size reference next to the door
    S.child.rotation.y = -0.25;
    S.child.position.set(DOOR.x + 1.2, hfF(DOOR.x + 1.2, DOOR.z + 0.5), DOOR.z + 0.5);
    S.childBlob = K.shadowBlob(T, 0.35, 0.4);
    F.add(S.door, S.child, S.childBlob);
    S.nuts = NUTS.map((n) => {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.1, 0), K.mat(T, '#6a4a2a'));
      m.position.set(n.x, hfF(n.x, n.z) + 0.08, n.z);
      F.add(m); return m;
    });
    scene.add(F);
    S.F = F;
  },

  init(S, g) {
    K.bindImages(S, g);
  },

  render3d(T, b, t, S) {
    const time = T.time;
    const set = setOf(b);
    S.P.visible = set === 'plain';
    S.F.visible = set === 'forest';
    const tt = b === 0 ? t : b < 0 ? 0 : 99;

    // ---- camera + atmosphere
    K.setCam(T, camFor(b, t), time, b === 3 ? 0.06 : 0.12);
    const pal = palFor(T, b, t);
    K.applyAtmosphere(T, S.A, pal, { anchor: set === 'forest' ? FOREST : [0, 0, 0] });

    if (set === 'plain') {
      const gk = greenK(b, t);
      K.mixInto(T, S.plain.material.color, GROUND_ASH, GROUND_GREEN, gk);
      // ash falls until the sky clears
      L.setParticles(S.ash, time, { speed: 0.9, drift: [0.7, 0.3], dir: -1, centre: [0, 0, -8], amount: (1 - gk) * 0.95, opacity: 0.8 });
      // ferns: tiny sprouts, then uncurl row by row (7.2 .. 11.4 s), fully grown afterwards
      S.fernsG.forEach((G) => L.setGrow(G, (i, it) => {
        if (b < 0) return 0.08;
        if (b >= 1) return 1;
        const st = 7.2 + ((it.x + 14) / 31) * 1.6 + (i % 5) * 0.28;
        return lerp(0.08, 1, sseg(step(t, 8), st, st + 2.4));
      }));
      S.mounds.forEach((m) => { m.visible = b <= 0; });
      // survivor (stands at the mound, facing the dawn) + the peekers
      const sx = SURVIVOR.x, sz = SURVIVOR.z;
      const inB0 = b <= 0;
      S.survivor.visible = inB0;
      S.survivor.position.set(sx, hfP(sx, sz) - 0.02, sz);
      K.poseCutout(S.survivor, { t: tt, facing: 'left', head: { lift: 0.12 * (0.5 + 0.5 * Math.sin(tt * 3.2)) }, tail: { amp: 0.06, hz: 0.8 }, breathe: 0.03, light: 1.1 });
      PEEK.forEach((pk, i) => {
        const c = S.peek[i], m = MOUNDS[pk.m];
        const k = b < 0 ? 0 : seg(tt, pk.t0, pk.t0 + 1.8);
        c.visible = inB0 && k > 0;
        const ease = 1 - (1 - k) * (1 - k) * (1 - k);
        c.position.set(m.x, hfP(m.x, m.z) + lerp(-0.45, 0.16, ease), m.z - 0.05);
        K.poseCutout(c, { t: tt + i, facing: pk.face, head: { lift: 0.1 * (0.5 + 0.5 * Math.sin(tt * 3 + i)) }, tail: { amp: 0.05, hz: 1 }, breathe: 0.03, light: 1.1 });
      });
      // size ladder (b1): the cut-out mouse + generic animals pop in on the cues
      LADDER.forEach((a, i) => {
        const k = b === 1 ? pop(t, a.t0) : 0;
        if (i === 0) {
          S.ladMouse.visible = b === 1 && k > 0;
          S.ladMouse.position.set(a.x, hfP(a.x, LAD_Z) - 0.02, LAD_Z);
          S.ladMouse.scale.setScalar(Math.max(0.001, k));
          K.poseCutout(S.ladMouse, { t, facing: 'right', head: { lift: 0.1 }, tail: { amp: 0.06, hz: 0.8 }, breathe: 0.03 });
        } else {
          const q = S.ladder[i - 1];
          q.visible = b === 1 && k > 0;
          q.position.set(a.x, hfP(a.x, LAD_Z), LAD_Z);
          q.scale.setScalar(Math.max(0.001, k));
          q.rotation.y = 0.18 + 0.03 * Math.sin(step(t, 6) * 1.7 + i);
          const bl = S.blobs[i - 1];
          bl.visible = q.visible;
          bl.position.set(a.x, hfP(a.x, LAD_Z) + 0.03, LAD_Z);
          bl.scale.setScalar(Math.max(0.001, k));
        }
      });
      return;
    }

    // ---------------- forest ----------------
    L.setShafts(S.shafts, time, b === 2 ? 0.2 * (1 - sseg(t, 14, 19)) : b === 3 ? 0.16 : 0.18);
    S.shafts.position.set(0, 0, -2);
    // b2: primates + bat
    S.prim.forEach((c, i) => {
      c.visible = b === 2;
      if (b !== 2) return;
      const a = pathAt(PRIMATES[i], t);
      c.position.set(a.p[0], a.p[1], a.p[2]);
      K.poseCutout(c, {
        t: t + i * 0.7, facing: a.dir > 0 ? 'right' : a.dir < 0 ? 'left' : (i === 1 ? 'right' : 'left'),
        walk: a.moving ? { hz: a.leaping ? 0.6 : 2.2, amp: a.leaping ? 0.0 : 0.04 } : null, tail: { amp: 0.07, hz: 1 }, breathe: 0.03,
        head: { lift: 0.14 * Math.sin(t * 0.9 + i) ** 2 },
      });
    });
    const bu = seg(t, CUE[2][4], CUE[2][4] + 4.3);
    S.bat.visible = b === 2 && bu > 0 && bu < 1;
    if (S.bat.visible) {
      S.bat.position.set(HOLLOW[0] + 0.2 - 8.5 * bu, HOLLOW[1] + 0.6 + 3.2 * Math.sin(bu * 2.6) + 4.5 * bu, HOLLOW[2] + 1.0 + 1.5 * bu);
      K.setFrame(S.bat, K.frameAt(t, 9, 2));
      const s = lerp(0.7, 1.5, bu);
      S.bat.scale.set(1.3 * s, 1.3 * s, 1);
    }
    // b3: Eohippus, fox
    const ex = eohX(t);
    S.eoh.visible = b === 3;
    S.eoh.position.set(ex, hfF(ex, EOH.z) - 0.02, EOH.z);
    const eating = b === 3 && t > 3.5;
    const walking = b === 3 && t < 6.8;
    K.poseCutout(S.eoh, {
      t, facing: 'left', walk: walking ? { hz: 2.3, amp: 0.03 } : null, tail: { amp: 0.08, hz: 1.2 },
      head: { lift: eating ? -0.42 * (0.5 + 0.5 * Math.sin(t * 2.4)) : 0.05 }, breathe: 0.025,
    });
    const fk = b === 3 ? pop(t, CUE[3][3] + 0.4) : 0;
    S.fox.visible = b === 3 && fk > 0;
    S.fox.position.set(-1.4, hfF(-1.4, 1.3), 1.3);
    S.fox.rotation.y = 0.15 + 0.5 * 0;
    S.fox.scale.setScalar(Math.max(0.001, fk));
    S.foxBlob.visible = S.fox.visible;
    S.foxBlob.position.set(-1.4, hfF(-1.4, 1.3) + 0.03, 1.3);
    S.foxBlob.scale.setScalar(Math.max(0.001, fk));
    // b4: Gastornis, door, child, nuts
    const gx = gasX(t);
    S.gas.visible = b === 4;
    S.gas.position.set(gx, hfF(gx, GAS.z) - 0.02, GAS.z);
    const gWalk = b === 4 && t < 7.5;
    let peck = 0;
    if (b === 4) for (const n of NUTS) { const d = t - (n.tEat - 0.5); if (d > 0 && d < 1.0) peck = Math.max(peck, Math.sin(Math.PI * d)); }
    K.poseCutout(S.gas, { t, facing: 'right', walk: gWalk ? { hz: 1.3, amp: 0.025 } : null, tail: { amp: 0.04, hz: 0.7 }, head: { lift: -0.75 * peck + 0.06 * Math.sin(t * 1.1) }, breathe: 0.01 });
    const dk = b === 4 ? pop(t, CUE[4][1]) : 0;
    S.door.visible = b === 4 && dk > 0;
    S.door.scale.setScalar(Math.max(0.001, dk));
    S.child.visible = b === 4 && dk > 0;
    S.child.scale.setScalar(Math.max(0.001, dk));
    if (S.child.visible) PE.pose(S.child, 'stand', time, { phase: 0.2 });
    S.childBlob.visible = S.child.visible;
    S.childBlob.position.set(S.child.position.x, S.child.position.y + 0.03, S.child.position.z);
    S.nuts.forEach((m, i) => { m.visible = b === 4 && t < NUTS[i].tEat; });
    // the hollow is only an element of b3
    S.hollow.visible = b === 2;
    S.trees.forEach((tr) => { tr.visible = b === 2; });
  },

  render(g, b, t, S) {
    if (b < 0) {
      g.text.era('Chương 6 · Thú có vú lên ngôi', g.p(t, 0.3, 1.3), { sub: 'sau thảm họa, cả thế giới đang chờ' });
      K.motes(g, 'c06s01-intro', '#d8d0c8', 36, 0.3);
      return;
    }
    if (b === 0) {
      g.text.era('66 triệu năm trước', g.p(t, 1.5, 2.5) * (1 - g.p(t, 7.2, 8.2)), { sub: 'sau thảm họa, mặt đất xám xịt' });
      // rule D: the real rock layer that records the disaster (c05/kpg_boundary)
      K.photoCard(g, 'kpg', 1560, 360, 430, { rot: 0.03, caption: 'ảnh thật: lớp đất ghi lại thảm họa', alpha: win(t, 1.0, 7.0, 0.8) });
      const s = S.survivor;
      K.chip(g, 'bé như con chuột', 700, 560, { alpha: win(t, CUE[0][3] + 0.8, 20.5, 0.8), border: '#ffd9a0', size: 30 });
      K.chip(g, 'Cây dương xỉ mọc lại trước tiên', 1300, 270, { alpha: win(t, CUE[0][2] + 1.0, 13.5, 0.8), border: '#9fe08a', size: 32, icon: '🌿' });
      void s;
      return;
    }
    if (b === 1) {
      g.text.era('Thú nhỏ lớn lên', g.p(t, 0.2, 1.2) * (1 - g.p(t, 6, 7)), { sub: 'khi khủng long lớn không còn nữa' });
      // time arrow (y 800) with the four stages
      const ctx = g.ctx;
      ctx.save();
      ctx.globalAlpha = g.p(t, 1.0, 2.0);
      ctx.strokeStyle = 'rgba(255,217,160,0.8)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(150, 810); ctx.lineTo(1770, 810); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(1770, 810); ctx.lineTo(1742, 794); ctx.lineTo(1742, 826); ctx.closePath(); ctx.fillStyle = 'rgba(255,217,160,0.9)'; ctx.fill();
      ctx.restore();
      LADDER.forEach((a, i) => {
        const hgt = a.kind === 'mouse' ? 0.5 : a.h;
        const p = K.pinXY(g, { x: a.x, y: hgt, z: LAD_Z });
        const al = win(t, a.t0 + 0.4, 30, 0.7);
        if (p && p.visible) {
          K.chip(g, a.chip, clamp(p.x, 240, 1680), 810, { size: 26, alpha: al, border: '#ffd9a0' });
          K.pin(g, a.label, { x: a.x, y: hgt, z: LAD_Z }, 130 + (i % 2) * 70, { alpha: al, size: 30, border: i === 3 ? '#9ad06a' : '#ffd27a', maxY: 700 });
        }
      });
      K.chip(g, 'hình minh họa cỡ lớn, không phải loài cụ thể', 1500, 140, { size: 22, alpha: g.p(t, 2, 3) * 0.8, border: 'rgba(255,255,255,0.4)', color: '#e6e0d4' });
      return;
    }
    const fx = FOREST[0];
    if (b === 2) {
      g.text.era('Trái Đất ấm áp', g.p(t, 0.3, 1.3) * (1 - g.p(t, 6, 7)), { sub: 'rừng rậm, hơi nước bốc lên' });
      // globe chip: forests grew even near the poles
      const ga = win(t, CUE[2][1] + 0.2, CUE[2][2] - 0.3, 0.6);
      if (ga > 0.01) {
        const c = g.ctx, gx = 1630, gy = 330, r = 96;
        c.save(); c.globalAlpha = ga;
        c.beginPath(); c.arc(gx, gy, r, 0, TAU); c.closePath();
        c.fillStyle = 'rgba(8,12,24,0.8)'; c.fill();
        c.save(); c.clip();
        try { c.drawImage(g.img('earth'), gx - r, gy - r, r * 2, r * 2); } catch (_) { /* image missing */ }
        c.restore();
        c.lineWidth = 12; c.strokeStyle = '#6cc060'; c.lineCap = 'round';
        c.beginPath(); c.arc(gx, gy, r - 4, -Math.PI * 0.72, -Math.PI * 0.28); c.stroke();
        c.beginPath(); c.arc(gx, gy, r - 4, Math.PI * 0.28, Math.PI * 0.72); c.stroke();
        c.lineWidth = 4; c.strokeStyle = '#ffd9a0'; c.beginPath(); c.arc(gx, gy, r, 0, TAU); c.stroke();
        c.restore();
        K.chip(g, 'rừng xanh mọc cả gần cực', gx, gy + r + 50, { size: 28, alpha: ga, border: '#6cc060', icon: '🌳' });
      }
      PRIMATES.forEach((w, i) => {
        const a = pathAt(w, t);
        if (i === 0) K.pin(g, 'linh trưởng nhỏ', { x: fx + a.p[0], y: a.p[1] + 0.9, z: a.p[2] }, 120, { alpha: win(t, CUE[2][2] + 0.2, 13.6, 0.7), size: 30, border: '#ffd27a', maxY: 760 });
      });
      K.chip(g, 'họ hàng rất xa của khỉ và của chúng ta', 960, 790, { size: 30, alpha: win(t, CUE[2][3] + 0.2, CUE[2][4] - 0.2, 0.7), border: '#ffd9a0' });
      const hp = K.pinXY(g, { x: fx + HOLLOW[0], y: HOLLOW[1] + 0.3, z: HOLLOW[2] });
      if (hp && hp.visible) K.chip(g, 'dơi bay ra khỏi hốc cây', clamp(hp.x, 300, 1620), 760, { size: 30, alpha: win(t, CUE[2][4] + 0.2, 20.8, 0.7), border: '#c8a0ff', icon: '🦇' });
      K.motes(g, 'c06s01-forest', '#fff2c8', 36, 0.35);
      return;
    }
    if (b === 3) {
      g.text.era('Ngựa đầu tiên', g.p(t, 0.3, 1.3) * (1 - g.p(t, 5.5, 6.5)), { sub: 'Eohippus, bé tí xíu' });
      const ex = eohX(t);
      K.pin(g, 'Eohippus · ngựa bình minh', { x: fx + ex, y: 0.95, z: EOH.z }, 150, { alpha: win(t, CUE[3][1] + 0.1, CUE[3][2] + 1, 0.7), size: 30, border: '#ffd27a', maxY: 700 });
      // toe strip: 4 toes -> 3 toes -> 1 hoof ("chân ngựa dần chỉ còn một móng")
      const tk = seg(t, CUE[3][2] + 0.4, CUE[3][2] + 4.2);
      if (tk > 0) {
        L.plate(g, 1230, 150, 560, 170, g.p(t, CUE[3][2], CUE[3][2] + 0.8) * (1 - g.p(t, 14.6, 15.2)));
        L.toeStrip(g, 1340, 232, g.p(t, CUE[3][2], CUE[3][2] + 0.8) * (1 - g.p(t, 14.6, 15.2)), tk);
      }
      // wow (15.3): 4-toe magnifier + fact card + a fox for size
      const wa = g.p(t, CUE[3][4], CUE[3][4] + 0.8);
      if (wa > 0) {
        const fp = K.pinXY(g, { x: fx + EOH.x1 + 0.1, y: 0.05, z: EOH.z + 0.2 });
        if (fp && fp.visible) {
          const mx = clamp(fp.x - 330, 220, 1500), my = 300, c = g.ctx;
          c.save(); c.globalAlpha = wa;
          c.strokeStyle = 'rgba(255,226,168,0.8)'; c.lineWidth = 3; c.beginPath(); c.moveTo(mx + 80, my + 70); c.lineTo(fp.x, fp.y - 8); c.stroke();
          c.beginPath(); c.arc(mx, my, 100, 0, TAU); c.fillStyle = 'rgba(8,12,24,0.85)'; c.fill(); c.lineWidth = 5; c.strokeStyle = '#ffd9a0'; c.stroke();
          c.restore();
          L.toeStrip(g, mx - 6, my - 10, wa, 0.34);
          K.chip(g, '4 ngón', mx, my + 135, { size: 28, alpha: wa, border: '#ffd9a0' });
        }
        g.text.factCard('Em có biết không?', ['Con ngựa đầu tiên chỉ to cỡ con cáo.', 'Chân trước có tới 4 ngón!'], wa, { x: 1100, y: 420, w: 700, icon: '✨' });
        K.pin(g, 'con cáo', { x: fx - 1.2, y: 0.85, z: 0.2 }, 120, { alpha: g.p(t, CUE[3][4] + 0.6, CUE[3][4] + 1.4), size: 28, border: '#e08a4a', maxY: 700 });
      }
      return;
    }
    if (b === 4) {
      g.text.era('Chim khổng lồ', g.p(t, 0.3, 1.3) * (1 - g.p(t, 7, 8)), { sub: 'Gastornis' });
      const gx = gasX(t);
      K.pin(g, 'Gastornis', { x: fx + gx + 0.3, y: 2.3, z: GAS.z }, 70, { alpha: win(t, 1.0, 7.5, 0.7), size: 34, border: '#ffd27a', maxY: 640 });
      K.pin(g, 'cao khoảng 2 mét', { x: fx + DOOR.x, y: 2.1, z: DOOR.z }, 90, { alpha: win(t, CUE[4][1] + 0.6, 8.4, 0.7), size: 30, border: '#9ad06a', icon: '🚪', maxY: 700 });
      K.chip(g, 'không biết bay', 600, 470, { size: 30, alpha: win(t, CUE[4][1] + 2.0, 8.4, 0.7), border: '#c8a0ff' });
      K.chip(g, 'ăn hạt và quả (nhiều nhà khoa học cho rằng)', 960, 790, { size: 30, alpha: win(t, CUE[4][2] + 0.4, 18.6, 0.8), border: '#9ad06a', icon: '🌰' });
      K.motes(g, 'c06s01-gas', '#fff2c8', 30, 0.3);
    }
  },
};
