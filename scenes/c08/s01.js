/**
 * scenes/c08/s01.js — c08s01 "Nông nghiệp" (three.js, mode '3d', chapter 8, people rule "A+B").
 *
 * Role:      intro: a hilltop in pre-dawn blue, the last snow melting; b1 the ice goes, the hills green
 *            up and the sky warms while a family walks in from the oak woodland, two people gather wild
 *            wheat and one reaps with a flint sickle (real photo card of a Neolithic sickle, small map of
 *            the Fertile Crescent); b2 seeds are sown along a plot, sprouts, a green then golden field
 *            (time-lapse, sun arcs three times), a woman grinds grain at a saddle quern and flat bread
 *            bakes on a hot stone (real photo cards: einkorn ear, saddle quern); b3 wild goats (real
 *            cut-outs) on the rocks become farm animals inside a stone pen (domestic goat cut-outs,
 *            rounded sheep, a calm ox, a dog and a child leading two goats on a slack rope); b4 a
 *            terraced honeycomb town of flat roofs without doors (roof walkers, sitters on a bench,
 *            a potter, a person climbing down a ladder through a roof hatch) and the far tower of Jericho
 *            (real photos: Çatalhöyük reconstruction, Jericho tower); b5 a turning globe with warm
 *            glows where people began to farm, a dip, and a misty rice paddy at dawn with two rounded
 *            planters, a child with a basket and stilt huts (real photo: Hemudu rice bowl); b6 engine
 *            recap montage.
 * People:    A = CC0 glTF characters (walk, carry, pick-up, sit, victory, jump, idle) for crowds and stock
 *            motions; B = rounded people for the era actions the clips lack (sickle reaping, sowing,
 *            digging stick, grinding, potting, ladder climbing, rice planting, fodder carrying). No flat or
 *            boxy figures. Everyone stands or sits on a surface (hf per set, roof heights, bench).
 * Inputs:    3D scene contract (js/core/three3d.js header); kit js/fx3d (K); chapter helpers ./_lib_a.js;
 *            content/narration/c08.json (6 beats). CUE = sentence starts in seconds (char-weighted, from
 *            the mp3 durations). Images: flint_sickle, einkorn_wheat, saddle_quern, catalhoyuk_reconstruction,
 *            jericho_tower, hemudu_rice_bowl (2D cards), wild_goat + domestic_goat (3D cut-outs).
 * Outputs:   default export scene module.
 * Invariants: render3d and render are pure functions of (b, t); render3d resets every property it
 *            animates (visibility, transforms, instance counts, light, fog) each frame and never creates or
 *            disposes objects; crafts step at 12 fps (K.step), camera/light/people are smooth; labels at
 *            y <= ~850. Child safety: no weapon of any kind, sickles stay in the stalks, no hunting or
 *            slaughter, animals calm, nobody falls (the ladder climber is on the ladder), fire only on a
 *            hearth with nobody's hands in it.
 * Failure:   without WebGL the engine shows its friendly 2D frame; render() tolerates g.three = null;
 *            a missing glTF model falls back to the rounded person (kit behaviour).
 */
import * as C from './_lib_a.js';

const { K, TAU, clamp, lerp, seg, sseg, smooth, win, step } = C;

const DUR = [20, 19, 20, 23, 17, 24];
const CUE = [[0.3, 2.9, 9.6, 13.4], [0.3, 5.7, 10.6, 13.7], [0.3, 2.9, 9.6, 15.3], [0.3, 5.6, 11.2, 12.5, 18.7], [0.3, 1.7, 7.5, 13.2]];

// set anchors (one visible per beat; far apart so fog and visibility hide the rest)
const HILL = [0, 0, 0], GOAT = [500, 0, 0], TOWN = [0, 0, 500], GLOBE = [-500, 0, 0], PADDY = [0, 0, -500];
const add = (A, x, y, z) => [A[0] + x, A[1] + y, A[2] + z];
const W = (A, x, y, z) => ({ x: A[0] + x, y, z: A[2] + z });

// ---------------------------------------------------------------------------------------
// land (pure height / colour functions in each set's LOCAL coordinates)
// ---------------------------------------------------------------------------------------
const STREAM_Z = -6;
const hHF = K.hillsHF([[-34, -48, 10, 20], [34, -60, 13, 24], [-78, -30, 8, 18], [84, -26, 7, 16], [0, -96, 16, 30], [14, 26, 1.4, 12]], { base: 0.4, noise: 7, floor: 0.25, river: { z: () => STREAM_Z, half: 5, bed: -0.55 } });
function hCol(x, z, y) {
  const n = 0.07 * (K.vnoise(x / 5, z / 5) - 0.5);
  if (Math.abs(z - STREAM_Z) < 5.5) return [0.4 + n, 0.38 + n, 0.27];
  if (y > 6) return [0.46 + n, 0.42 + n, 0.34];
  const k = K.vnoise(x / 14, z / 14);
  return [0.36 + 0.1 * k + n, 0.46 + 0.05 * k + n, 0.2 + 0.5 * n];
}
function hWinter(x, z, y) {
  const n = 0.06 * (K.vnoise(x / 3, z / 3) - 0.5);
  if (y > 5.5 + 2.5 * K.vnoise(x / 9, z / 9)) return [0.93, 0.95, 0.98];
  return [0.56 + n, 0.54 + n, 0.5 + n];
}

// goat valley: a rocky slope rising to the north (-z)
function gHF(x, z) {
  let y = 0.3 + 0.35 * K.vnoise(x / 6, z / 6);
  y += Math.max(0, (-z - 4) * 0.2) * (0.8 + 0.5 * K.vnoise(x / 10, z / 10));
  y += 0.5 * Math.max(0, K.vnoise(x / 3, z / 3) - 0.6) * Math.min(1, Math.max(0, (-z - 4) / 6));
  return y;
}
function gCol(x, z, y) {
  const n = 0.07 * (K.vnoise(x / 4, z / 4) - 0.5);
  const rock = clamp((-z - 6) / 10, 0, 1) * (0.5 + 0.6 * K.vnoise(x / 7, z / 7));
  return [lerp(0.4, 0.5, rock) + n, lerp(0.46, 0.46, rock) + n, lerp(0.22, 0.4, rock) + n];
}

// honeycomb town: terraces rising to the back; each row has ONE height
const TOWN_COLS = 10, TOWN_ROWS = 6, CELL = 3.4;
const townX = (i) => (i - 4.5) * CELL;
const townZ = (j) => (j - 3) * CELL;
const rowTop = (j) => 2.6 + 0.62 * (TOWN_ROWS - 1 - j);
const tHF = (x, z) => {
  const dm = Math.hypot(x + 46, z + 44);
  return 0.25 * K.vnoise(x / 8, z / 8) + 2.4 * Math.exp(-(dm * dm) / 140);       // far mound under the Jericho tower
};
const tCol = (x, z) => { const n = 0.06 * (K.vnoise(x / 4, z / 4) - 0.5); return [0.6 + n, 0.55 + n, 0.4 + n]; };
const TOWER = [-46, -44];
const PERCH = [[-6, -14], [3, -17.5], [-13, -11], [10, -12.5]].map(([x, z]) => ({ x, z, y: gHF(x, z) + 0.9 }));

// rice paddy set
const PAD = { cols: 8, rows: 6, dx: 5.4, dz: 3.8 };
const padX = (i) => (i - (PAD.cols - 1) / 2) * PAD.dx;
const padZ = (j) => -2 - j * PAD.dz;   // rows run away from the camera

// ---------------------------------------------------------------------------------------
// palettes
// ---------------------------------------------------------------------------------------
const pal = (name, o = {}) => ({ ...K.preset(name), ...o });
const PAL = {
  pre: pal('ice-age', { top: '#22346a', mid: '#7a8cb8', bot: '#3a4258', fog: '#8a98b8', key: '#c8d8ff', keyI: 1.3, hemiI: 0.95, density: 0.007, sunAmt: 0.35, sunDir: [0.5, 0.05, -1], exposure: 1.05 }),
  spring: pal('golden', { top: '#2e4a86', mid: '#f4c888', fog: '#d0b898', density: 0.0055, keyI: 2.6, hemiI: 1.45, sunDir: [0.7, 0.34, 0.62], exposure: 1.0 }),
  day: pal('day', { density: 0.006, sunDir: [0.55, 0.45, 0.65], keyI: 2.5, hemiI: 1.05 }),
  late: pal('golden', { top: '#34406e', mid: '#ee9a60', fog: '#d09a78', density: 0.0065, keyI: 2.5, hemiI: 0.9, sunDir: [0.85, 0.16, 0.5], exposure: 1.05 }),
  town: pal('golden', { top: '#4a5a8a', mid: '#f2bc84', fog: '#d4b48e', density: 0.0034, keyI: 2.8, hemiI: 1.3, sunDir: [0.9, 0.2, 0.4], exposure: 1.05 }),
  space: pal('space', { exposure: 1.2, hemiI: 0.7, keyI: 3.0, stars: 1, sunDir: [0.6, 0.3, 0.8] }),
  dawn: pal('mist', { top: '#4a5a78', mid: '#e0b898', bot: '#4a5450', fog: '#b8b4a4', key: '#ffd8a8', keyI: 2.4, hemiI: 1.5, density: 0.011, sunDir: [0.7, 0.1, -1], sunAmt: 0.7, exposure: 1.15 }),
};

// ---------------------------------------------------------------------------------------
// camera (pure) — local poses + the set anchor
// ---------------------------------------------------------------------------------------
const cam = (A, keys) => (t) => {
  const k = K.camAt(keys.map((q) => ({ t: q.t, p: add(A, ...q.p), l: add(A, ...q.l), f: q.f ?? 44 })), t);
  return k;
};
const CAM = {
  intro: cam(HILL, [{ t: 0, p: [22, 17, 42], l: [30, 8, -50], f: 44 }, { t: 4, p: [21, 16.5, 41], l: [30, 8, -50], f: 44 }]),
  b1: cam(HILL, [{ t: 0, p: [22, 17, 42], l: [30, 8, -50], f: 44 }, { t: 5, p: [12, 7, 34], l: [-2, 2.2, 10], f: 44 }, { t: 10, p: [5, 3.4, 23], l: [0, 1.3, 11], f: 44 }, { t: 14, p: [2.5, 3.0, 21], l: [5.5, 1.1, 11.5], f: 44 }, { t: 20, p: [3, 3.0, 20.5], l: [7.5, 1.1, 11.5], f: 44 }]),
  b2: cam(HILL, [{ t: 0, p: [6, 4.2, 18.5], l: [-2, 0.7, 6.5], f: 44 }, { t: 10.5, p: [3.5, 3.0, 17], l: [-3.5, 0.7, 6.5], f: 44 }, { t: 12, p: [-7.0, 1.9, 14.4], l: [-9.2, 0.5, 9.5], f: 42 }, { t: 15.8, p: [-7.2, 1.8, 14.2], l: [-9.0, 0.5, 9.5], f: 42 }, { t: 19, p: [4, 3.8, 20], l: [-1, 0.9, 6], f: 44 }]),
  b3: cam(GOAT, [{ t: 0, p: [-3, 4.6, -1], l: [-4, 3.3, -15], f: 42 }, { t: 3.2, p: [-3, 4.6, -1], l: [-4, 3.3, -15], f: 42 }, { t: 6.2, p: [2, 3.8, 18], l: [3, 1.0, 7], f: 46 }, { t: 9.6, p: [1, 3.6, 21], l: [1.5, 1.0, 9], f: 46 }, { t: 15, p: [0.5, 3.0, 21], l: [1, 0.9, 11], f: 46 }, { t: 20, p: [1, 2.8, 20.5], l: [1.5, 0.9, 11], f: 46 }]),
  b4: cam(TOWN, [{ t: 0, p: [-34, 24, 62], l: [-8, 3, 2], f: 44 }, { t: 5.6, p: [-20, 12, 40], l: [-34, 5, -26], f: 44 }, { t: 11.2, p: [-8, 5.0, 25], l: [-2, 3.4, 6], f: 44 }, { t: 17.5, p: [3.5, 4.6, 20], l: [2.5, 3.3, 6.8], f: 41 }, { t: 18.9, p: [5.0, 4.4, 16], l: [8.0, 3.3, 6.6], f: 40 }, { t: 23, p: [6.4, 4.3, 14.5], l: [8.2, 3.3, 6.6], f: 38 }]),
  gl: (t) => ({ p: add(GLOBE, 0, 1.2, 21), l: add(GLOBE, 0, 0, 0), f: 36 - 0 * t }),
  b5p: cam(PADDY, [{ t: 0, p: [7, 3.0, 9.5], l: [-2.5, 0.4, -3], f: 44 }, { t: 7.2, p: [4.5, 2.5, 8.0], l: [-2.5, 0.4, -3], f: 42 }]),
};
function camFor(b, t) {
  if (b < 0) return CAM.intro(t);
  if (b === 0) return CAM.b1(t);
  if (b === 1) return CAM.b2(t);
  if (b === 2) return CAM.b3(t);
  if (b === 3) return CAM.b4(t);
  if (b === 4) return t < CUT5 ? CAM.gl(t) : CAM.b5p(t - CUT5);
  return CAM.gl(0);
}
const CUT5 = 10.2;   // b5: globe -> paddy cut (dip around it)
const setOf = (b, t) => (b <= 0 ? 'hill' : b === 1 ? 'hill' : b === 2 ? 'goat' : b === 3 ? 'town' : b === 4 ? (t < CUT5 ? 'globe' : 'paddy') : 'hill');

// ---------------------------------------------------------------------------------------
// builders
// ---------------------------------------------------------------------------------------
function hut(T, x, z, hf, r = 1.7, color = '#8a6a3a') {
  const { THREE } = T;
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.05, 0.5, 12), K.mat(T, '#8c8878'));
  ring.position.y = 0.25; ring.castShadow = true;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(r * 1.0, 12, 8, 0, TAU, 0, Math.PI / 2), K.mat(T, color, { side: THREE.DoubleSide }));
  dome.position.y = 0.45; dome.scale.y = 0.95; dome.castShadow = true;
  const door = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.9), K.mat(T, '#1a120a'));
  door.position.set(0, 0.62, r * 0.98); door.rotation.x = -0.12;
  g.add(ring, dome, door);
  g.position.set(x, hf(x, z), z);
  g.rotation.y = 0.2 * Math.sin(x);
  return g;
}

function buildHills(T, S) {
  const { THREE } = T;
  const G = new THREE.Group();
  const q = T.quality < 0.75;
  const nx = q ? 72 : 110, nz = q ? 60 : 92;
  const land = K.terrain(T, { w: 240, d: 200, nx, nz, hf: hHF, col: hCol, x: 0, z: -30 });
  G.add(land);
  const win_ = K.terrain(T, { w: 240, d: 200, nx, nz, hf: (x, z) => hHF(x, z) + 0.05, col: hWinter, x: 0, z: -30 });
  win_.material.transparent = true; win_.material.depthWrite = false; win_.renderOrder = 1;
  win_.material.polygonOffset = true; win_.material.polygonOffsetFactor = -1;
  win_.receiveShadow = true;
  G.add(win_);
  S.winter = win_;
  S.stream = K.waterPlane(T, { w: 260, d: 24, color: '#5a8a98', repeat: [30, 3] });
  S.stream.position.set(0, 0, STREAM_Z);
  G.add(S.stream);
  // snow patches on the hilltop (flattened blobs that shrink away)
  const sg = new THREE.SphereGeometry(1, 10, 6);
  S.snow = new THREE.InstancedMesh(sg, K.mat(T, '#f2f6ff', { flat: false }), 16);
  S.snowPts = [];
  const rs = T.rng('c08s01-snow');
  for (let i = 0; i < 16; i++) {
    const a = rs() * TAU, d = 1 + rs() * 9;
    const x = 34 + Math.cos(a) * d * 1.5, z = -60 + Math.sin(a) * d * 1.1;
    S.snowPts.push([x, hHF(x, z) + 0.05, z, 1.4 + rs() * 2.4]);
  }
  S.snow.frustumCulled = false;
  G.add(S.snow);
  S.drips = [0, 1, 2, 3, 4].map((i) => { const s = T.glow('#cfe8ff', 1.1, 0); G.add(s); return s; });
  // oak woodland + far trees
  G.add(K.forest(T, { seed: 'c08s01-oaks', n: 46, area: [-72, -4, -24, 34], hf: hHF, kinds: ['round'], h: [4.5, 7.5], color: '#4f6a30', avoid: (x, z) => Math.abs(z - STREAM_Z) < 6 || (x > -26 && z > 4) }));
  G.add(K.forest(T, { seed: 'c08s01-far', n: 26, area: [-90, -48, 90, -14], hf: hHF, kinds: ['round', 'conifer'], h: [4, 8], color: '#58703a', avoid: (x, z) => Math.abs(z - STREAM_Z) < 7 }));
  // huts
  S.huts = [[-17, 6.5], [-12.5, 17.8], [-22, 14]].map(([x, z], i) => { const h = hut(T, x, z, hHF, 1.55 + 0.15 * i); G.add(h); return h; });
  // wild wheat: stalks + ears (two InstancedMeshes), area x 3..23, z 2..18
  const nW = q ? 800 : 1300;
  const stalkG = new THREE.CylinderGeometry(0.006, 0.01, 1, 4); stalkG.translate(0, 0.5, 0);
  const earG = new THREE.CapsuleGeometry(0.013, 0.09, 3, 5); earG.translate(0, 0.05, 0);
  T.track(stalkG); T.track(earG);
  S.stalkM = new THREE.MeshStandardMaterial({ color: '#8a9a50', roughness: 1 });
  S.earM = new THREE.MeshStandardMaterial({ color: '#8a9a50', roughness: 1 });
  T.track(S.stalkM); T.track(S.earM);
  S.wStalks = new THREE.InstancedMesh(stalkG, S.stalkM, nW);
  S.wEars = new THREE.InstancedMesh(earG, S.earM, nW);
  S.wheatPts = [];
  const rw = T.rng('c08s01-wheat');
  const m4 = new THREE.Matrix4(), v3 = new THREE.Vector3(), q4 = new THREE.Quaternion(), s3 = new THREE.Vector3(), e4 = new THREE.Euler();
  for (let i = 0; i < nW; i++) {
    const x = lerp(2, 23, rw()), z = lerp(1, 18.5, rw());
    const h = 0.5 + rw() * 0.3;
    const y = hHF(x, z);
    S.wheatPts.push([x, y, z, h]);
    e4.set((rw() - 0.5) * 0.25, rw() * TAU, (rw() - 0.5) * 0.25); q4.setFromEuler(e4);
    v3.set(x, y - 0.02, z); s3.set(1, h, 1); m4.compose(v3, q4, s3); S.wStalks.setMatrixAt(i, m4);
    v3.set(x, y + h - 0.02, z); s3.set(1, 1, 1); m4.compose(v3, q4, s3); S.wEars.setMatrixAt(i, m4);
  }
  S.wStalks.castShadow = false;
  G.add(S.wStalks, S.wEars);
  // tilled plot (b2): brown earth + furrow rows of crop stalks that grow (instanced, matrices per frame)
  const plot = C.patch(T, 11, 7.4, '#6a4a2c');
  plot.position.set(-2, hHF(-2, 6.4) + 0.06, 6.4);
  G.add(plot);
  S.plot = plot;
  S.cropPts = [];
  for (let r = 0; r < 8; r++) for (let k = 0; k < 24; k++) S.cropPts.push([-6.9 + 0.43 * k + 0.1 * (r % 2), 3.9 + 0.62 * r]);
  S.cropStalk = new THREE.InstancedMesh(stalkG, S.stalkM, S.cropPts.length);
  S.cropEar = new THREE.InstancedMesh(earG, S.earM, S.cropPts.length);
  S.cropStalk.frustumCulled = S.cropEar.frustumCulled = false;
  G.add(S.cropStalk, S.cropEar);
  // seeds (thrown) + ears (into the basket)
  S.seeds = new THREE.InstancedMesh(T.track(new THREE.SphereGeometry(0.05, 6, 5)), K.mat(T, '#caa05a', { flat: false }), 16);
  S.seeds.frustumCulled = false; G.add(S.seeds);
  S.earFly = new THREE.InstancedMesh(earG, K.mat(T, '#d8b860', { flat: false }), 8);
  S.earFly.frustumCulled = false; G.add(S.earFly);
  // saddle quern + rubbing stone + flour; hearth stone + fire + bread
  S.quern = new THREE.Group();
  const qs = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.14, 0.42), K.mat(T, '#8a8478', { flat: false }));
  qs.position.y = 0.07; qs.rotation.z = 0.05; qs.castShadow = true;
  S.rub = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.2), K.mat(T, '#6a665c', { flat: false }));
  S.rub.position.y = 0.17;
  S.flour = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.2, 10), K.mat(T, '#f0e6cc', { flat: false }));
  S.flour.position.set(0.0, 0.1, 0.34);
  S.quern.add(qs, S.rub, S.flour);
  S.quern.position.set(-9.2, hHF(-9.2, 9.5) + 0.02, 9.55);
  G.add(S.quern);
  S.hearth = new THREE.Group();
  const hs = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.12, 12), K.mat(T, '#6a6258', { flat: false }));
  hs.position.y = 0.06;
  S.bread = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.03, 12), K.mat(T, '#d8b070', { flat: false }));
  S.bread.position.set(0.12, 0.14, 0.05);
  S.bread2 = S.bread.clone(); S.bread2.position.set(-0.17, 0.14, -0.1); S.bread2.scale.setScalar(0.85);
  S.fire = [0, 1, 2].map((i) => { const s = T.glow(i ? '#ffb050' : '#ff8a30', 0.9, 0.8); s.position.set((i - 1) * 0.28, 0.2 + 0.05 * i, -0.45); return s; });
  S.hearth.add(hs, S.bread, S.bread2, ...S.fire);
  S.hearth.position.set(-7.6, hHF(-7.6, 9.2) + 0.02, 9.1);
  G.add(S.hearth);
  S.fireLight = new THREE.PointLight('#ff9a4a', 0, 7, 2);
  S.fireLight.position.set(-7.6, hHF(-7.6, 9.2) + 0.8, 8.6);
  G.add(S.fireLight);
  // a clay-coloured basket for the reaper
  S.basket = C.basketProp(T, 0.3, '#d8b860');
  S.basket.position.set(10.6, hHF(10.6, 14.4), 14.4);
  G.add(S.basket);
  return G;
}

function buildGoat(T, S) {
  const { THREE } = T;
  const G = new THREE.Group();
  const q = T.quality < 0.75;
  G.add(K.terrain(T, { w: 200, d: 170, nx: q ? 64 : 100, nz: q ? 56 : 88, hf: gHF, col: gCol, x: 0, z: -30 }));
  // rocks on the slope
  const rr = T.rng('c08s01-rocks');
  S.rocks = [];
  for (let i = 0; i < 22; i++) {
    const x = lerp(-34, 34, rr()), z = lerp(-32, -6, rr());
    const r = K.rock(T, { r: 0.8 + rr() * 1.8, seed: 'g' + i, color: rr() < 0.5 ? '#7a7468' : '#8a8274' });
    r.position.set(x, gHF(x, z) + 0.2, z); r.rotation.y = rr() * TAU; r.castShadow = true;
    G.add(r); S.rocks.push(r);
  }
  // wild goat perches (flat-topped rocks)
  PERCH.forEach(({ x, z }, i) => {
    const r = K.rock(T, { r: 1.5, seed: 'perch' + i, color: '#827c6e' });
    r.scale.set(1.1, 0.7, 1.0); r.position.set(x, gHF(x, z) + 0.3, z); r.castShadow = true; G.add(r);
  });
  G.add(K.forest(T, { seed: 'c08s01-gtrees', n: 22, area: [-60, -2, 60, 30], hf: gHF, kinds: ['round'], h: [4, 6.5], color: '#58703a', avoid: (x, z) => Math.hypot(x - 6, z - 8) < 9 || Math.hypot(x + 9, z - 3) < 8 || (z > -2 && Math.abs(x) < 20) }));
  S.gHuts = [[-7.5, 3.8], [-2.8, 0.8], [12.5, 2.6]].map(([x, z]) => { const h = hut(T, x, z, gHF, 1.7); G.add(h); return h; });
  // stone pen: a ring of stones (instanced), opening towards +z
  const nS = 40;
  S.penPts = [];
  for (let i = 0; i < nS; i++) {
    const a = -Math.PI / 2 + 0.55 + (i / (nS - 1)) * (TAU - 1.1);      // gap around +z (a = pi/2... mapped below)
    S.penPts.push([6 + Math.cos(a + Math.PI) * 3.6, 8 + Math.sin(a + Math.PI) * 3.4, a]);
  }
  S.pen = new THREE.InstancedMesh(new THREE.BoxGeometry(0.75, 0.6, 0.55), K.mat(T, '#8c8678', { flat: true }), nS);
  S.pen.castShadow = true; S.pen.frustumCulled = false;
  G.add(S.pen);
  // fodder heap near the pen
  const heap = new THREE.Mesh(new THREE.ConeGeometry(0.9, 0.9, 8), K.mat(T, '#c8b060', { flat: false }));
  heap.position.set(11.5, gHF(11.5, 9) + 0.45, 9); G.add(heap);
  // animals: cut-outs (real) + rounded
  S.wild = [0, 1, 2, 3].map((i) => { const c = K.cutout(T, S, 'wild', { height: 0.95, shadow: false, segs: 8 }); G.add(c); return c; });
  S.dgoat = [0, 1].map(() => { const c = K.cutout(T, S, 'goat', { height: 0.8, shadow: true, segs: 8 }); G.add(c); return c; });
  S.sheep = [0, 1, 2].map((i) => { const a = C.animal(T, 'sheep', { scale: 0.9 + 0.08 * i }); G.add(a); a.userData.blob = C.blob(T, G, 0.6); return a; });
  S.rgoat = [0, 1].map((i) => { const a = C.animal(T, 'goat', { color: i ? '#cbbba0' : '#7a5a3a' }); G.add(a); a.userData.blob = C.blob(T, G, 0.5); return a; });
  S.lead = [0, 1].map((i) => { const a = C.animal(T, 'goat', { color: i ? '#d8cdb8' : '#9a7a52', scale: 0.95 }); G.add(a); a.userData.blob = C.blob(T, G, 0.5); return a; });
  S.ox = C.animal(T, 'ox', { scale: 0.85 }); G.add(S.ox); S.ox.userData.blob = C.blob(T, G, 0.9);
  S.dog = C.animal(T, 'dog'); G.add(S.dog); S.dog.userData.blob = C.blob(T, G, 0.4);
  // ropes (thin cylinders stretched each frame)
  S.ropes = [0, 1].map(() => { const m = new THREE.Mesh(T.track(new THREE.CylinderGeometry(0.014, 0.014, 1, 5)), K.mat(T, '#b89a64', { flat: false })); G.add(m); return m; });
  // people (A and B)
  S.gKid = C.personA(T, 'kid', 'hide', 0, { height: 1.12 }); G.add(S.gKid);
  S.gTalk = [C.personA(T, 'worker', 'hide', 1), C.personA(T, 'casual', 'hide', 2)]; G.add(...S.gTalk);
  S.gFodder = C.personB(T, 'hide', 3, { bare: true }); G.add(S.gFodder);
  S.fodder = C.basketProp(T, 0.26, '#c8b060'); K.attach(S.gFodder, 'head', S.fodder); S.fodder.position.y = 0.0;
  S.gPeople = [S.gKid, ...S.gTalk, S.gFodder];
  S.gBlobs = S.gPeople.map(() => C.blob(T, G, 0.38));
  return G;
}

function buildTown(T, S) {
  const { THREE } = T;
  const G = new THREE.Group();
  const q = T.quality < 0.75;
  G.add(K.terrain(T, { w: 560, d: 480, nx: q ? 70 : 100, nz: q ? 60 : 88, hf: tHF, col: tCol, x: 0, z: -60 }));
  const n = TOWN_COLS * TOWN_ROWS;
  const boxG = new THREE.BoxGeometry(1, 1, 1);
  boxG.translate(0, 0.5, 0);
  T.track(boxG);
  S.houses = new THREE.InstancedMesh(boxG, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, flatShading: true }), n);
  T.track(S.houses.material);
  const rt = T.rng('c08s01-town');
  const cols = ['#dcc392', '#d0b482', '#e4cc9c', '#d6ba88', '#cbae7c'];
  const m4 = new THREE.Matrix4(), v3 = new THREE.Vector3(), q4 = new THREE.Quaternion(), s3 = new THREE.Vector3(), c = new THREE.Color();
  for (let j = 0; j < TOWN_ROWS; j++) for (let i = 0; i < TOWN_COLS; i++) {
    const k = j * TOWN_COLS + i;
    v3.set(townX(i), 0, townZ(j)); s3.set(CELL - 0.04, rowTop(j) - 0.02 * ((i + j) % 3), CELL - 0.04);
    m4.compose(v3, q4.identity(), s3); S.houses.setMatrixAt(k, m4);
    c.set(cols[Math.floor(rt() * cols.length)]); S.houses.setColorAt(k, c);
  }
  S.houses.castShadow = true; S.houses.receiveShadow = true; S.houses.frustumCulled = false;
  G.add(S.houses);
  // roof hatches (dark squares) on rows 3-5, a few cells; ladders poke out of two of them
  S.hatchPts = [];
  for (let j = 2; j < TOWN_ROWS; j++) for (let i = 0; i < TOWN_COLS; i++) if ((i * 3 + j * 5) % 4 === 0) S.hatchPts.push([townX(i) + 0.55, rowTop(j) + 0.012, townZ(j) - 0.45, j]);
  S.hatch = [];
  const hm = K.mat(T, '#120c06', { flat: false });
  const hg = T.track(new THREE.PlaneGeometry(0.95, 0.95));
  for (const [x, y, z] of S.hatchPts) { const h = new THREE.Mesh(hg, hm); h.rotation.x = -Math.PI / 2; h.position.set(x, y, z); G.add(h); }
  // the hatch used by the climber (row 5, cell 6)
  S.HATCH = [townX(6) + 0.55, rowTop(5), townZ(5) - 0.2];
  const hh = new THREE.Mesh(hg, hm); hh.rotation.x = -Math.PI / 2; hh.position.set(S.HATCH[0], S.HATCH[1] + 0.012, S.HATCH[2]); G.add(hh);
  const wood = K.mat(T, '#7a5232', { flat: false });
  const rail = T.track(new THREE.CylinderGeometry(0.04, 0.04, 1.5, 6));
  for (const dz of [-0.28, 0.28]) { const r = new THREE.Mesh(rail, wood); r.position.set(S.HATCH[0] + 0.28, S.HATCH[1] + 0.55, S.HATCH[2] + dz); r.rotation.z = 0.28; G.add(r); }
  for (let k = 0; k < 3; k++) { const rg = new THREE.Mesh(T.track(new THREE.CylinderGeometry(0.03, 0.03, 0.56, 5)), wood); rg.rotation.x = Math.PI / 2; rg.position.set(S.HATCH[0] + 0.28 + 0.085 * (k - 1) * 0 - 0.02 * k, S.HATCH[1] + 0.2 + 0.35 * k, S.HATCH[2]); G.add(rg); }
  // benches on the front roof (row 5) and a low parapet
  S.benches = [[townX(2) + 0.2, 7.9], [townX(2) + 1.3, 7.9]].map(([x, z]) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.46, 0.5), K.mat(T, '#a8885a', { flat: false }));
    b.position.set(x, rowTop(5) + 0.23, z); b.castShadow = true; G.add(b); return b;
  });
  const par = new THREE.Mesh(new THREE.BoxGeometry(CELL * 3.6, 0.3, 0.22), K.mat(T, '#b09468', { flat: false }));
  par.position.set(townX(7) - 0.9, rowTop(5) + 0.15, townZ(5) + 1.55); G.add(par);
  // Jericho-style stone tower on the far mound
  const tw = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3.4, 8.5, 14), K.mat(T, '#a8a090', { flat: false }));
  tw.position.set(TOWER[0], tHF(TOWER[0], TOWER[1]) + 4.2, TOWER[1]); tw.castShadow = true; G.add(tw);
  const tt = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.5, 0.5, 14), K.mat(T, '#b8b0a0', { flat: false }));
  tt.position.set(TOWER[0], tHF(TOWER[0], TOWER[1]) + 8.7, TOWER[1]); G.add(tt);
  const dr = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.4), K.mat(T, '#1a120a'));
  dr.position.set(TOWER[0] + 0.4, tHF(TOWER[0], TOWER[1]) + 1.6, TOWER[1] + 3.1); dr.rotation.y = 0.12; G.add(dr);
  // smoke over two houses
  S.smoke = [0, 1, 2, 3].map(() => { const s = K.texSprite(T, K.puffTex(T, 'c08s01-smoke', '210,200,190'), 2, 2, { opacity: 0 }); G.add(s); return s; });
  // people
  S.rw = [  // roof walkers (A): [model, era index, row, x0, dir, t0, carry?]
    ['worker', 0, 5, -13, 1, 0.5, 0], ['casual', 1, 5, 14, -1, 0.5, 1], ['robe', 2, 4, -14, 1, 0.5, 0], ['casual', 3, 4, 6, 1, 0.5, 0], ['worker', 4, 5, -6, 1, 0.5, 1], ['robe', 5, 4, 14, -1, 0.5, 0], ['worker', 6, 5, 12, -1, 0.5, 0],
  ].map(([m, i, row, x0, dir, t0, carry]) => { const p = C.personA(T, m, 'hide', i); G.add(p); const bsk = carry ? C.jarProp(T, 0.4, '#b0683a') : null; if (bsk) G.add(bsk); return { p, m, row, x0, dir, t0, carry: !!carry, jar: bsk, blob: C.blob(T, G, 0.38) }; });
  S.sitters = [0, 1].map((i) => { const p = C.personA(T, i ? 'kid' : 'casual', 'hide', 7 + i, i ? { height: 1.12 } : {}); G.add(p); return { p, blob: C.blob(T, G, 0.38) }; });
  S.climber = C.personB(T, 'hide', 2, { bare: true }); G.add(S.climber);
  S.potter = C.personB(T, 'hide', 1, { bare: true }); G.add(S.potter);
  S.pot = new THREE.Mesh(T.track(new THREE.CylinderGeometry(0.2, 0.15, 0.3, 12)), K.mat(T, '#b0683a', { flat: false })); G.add(S.pot);
  S.potStand = new THREE.Mesh(T.track(new THREE.CylinderGeometry(0.28, 0.32, 0.08, 12)), K.mat(T, '#9a8a70', { flat: false })); G.add(S.potStand);
  return G;
}

function buildGlobeSet(T, S) {
  const { THREE } = T;
  const G = new THREE.Group();
  S.globe = C.globe(T, 5);
  G.add(S.globe);
  // farming hearths: [id, lon, lat, size, colour]
  S.hearths = [
    { id: 'wa', lon: 40, lat: 35, s: 2.4 }, { id: 'nc', lon: 112, lat: 38, s: 2.0 }, { id: 'mx', lon: -100, lat: 19, s: 2.0 },
    { id: 'ng', lon: 144, lat: -6, s: 2.0 }, { id: 'an', lon: -75, lat: -12, s: 2.0 }, { id: 'yz', lon: 118, lat: 30, s: 3.2 },
  ];
  for (const h of S.hearths) {
    const g = T.glow(h.id === 'yz' ? '#ffe9a0' : '#ffc060', 1, 0);
    const p = C.ll(h.lon, h.lat, 5.06);
    g.position.set(p.x, p.y, p.z);
    S.globe.userData.sphere.add(g);
    h.glow = g;
  }
  S.gStars = null;
  return G;
}

function buildPaddy(T, S) {
  const { THREE } = T;
  const G = new THREE.Group();
  const q = T.quality < 0.75;
  const hf = (x, z) => 0.12 * K.vnoise(x / 6, z / 6);
  G.add(K.terrain(T, { w: 240, d: 200, nx: q ? 56 : 80, nz: q ? 48 : 70, hf, col: (x, z) => { const n = 0.05 * (K.vnoise(x / 4, z / 4) - 0.5); return [0.5 + n, 0.46 + n, 0.3 + n]; }, x: 0, z: -40 }));
  const n = PAD.cols * PAD.rows;
  const bg = new THREE.BoxGeometry(PAD.dx - 0.7, 0.12, PAD.dz - 0.55); T.track(bg);
  S.fields = new THREE.InstancedMesh(bg, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35, metalness: 0.1 }), n);
  T.track(S.fields.material);
  const m4 = new THREE.Matrix4(), c = new THREE.Color();
  for (let j = 0; j < PAD.rows; j++) for (let i = 0; i < PAD.cols; i++) {
    const k = j * PAD.cols + i;
    m4.makeTranslation(padX(i), 0.08, padZ(j)); S.fields.setMatrixAt(k, m4);
    c.set((i + j) % 3 ? '#7a9c88' : '#8aa890'); S.fields.setColorAt(k, c);
  }
  S.fields.receiveShadow = true; S.fields.frustumCulled = false;
  G.add(S.fields);
  // seedling tufts that appear row by row
  S.tuftPts = [];
  for (let j = 0; j < PAD.rows; j++) for (let i = 0; i < PAD.cols; i++) for (let a = 0; a < 5; a++) for (let b = 0; b < 3; b++) {
    S.tuftPts.push([padX(i) - (PAD.dx - 1.2) / 2 + a * ((PAD.dx - 1.2) / 4), padZ(j) - (PAD.dz - 1) / 2 + b * ((PAD.dz - 1) / 2), j * PAD.cols + i]);
  }
  const tg = new THREE.ConeGeometry(0.07, 0.4, 4); tg.translate(0, 0.2, 0); T.track(tg);
  S.tufts = new THREE.InstancedMesh(tg, K.mat(T, '#5a9a3a', { flat: false }), S.tuftPts.length);
  S.tufts.frustumCulled = false; G.add(S.tufts);
  // stilt huts behind the fields
  [[-14, -30], [-4, -33], [8, -31], [17, -29]].forEach(([x, z], i) => {
    const h = K.house(T, { w: 3.4, d: 2.6, h: 1.5, roof: 'saddle', stilts: 1.1, wall: '#a88a5a', roofColor: '#8a7a40' });
    h.position.set(x, 0, z); h.rotation.y = 0.2 * Math.sin(i); G.add(h);
  });
  G.add(K.forest(T, { seed: 'c08s01-paddy-trees', n: 24, area: [-60, -80, 60, -34], hf, kinds: ['palm', 'round'], h: [5, 8], color: '#4f7a36', avoid: () => false }));
  // low mist puffs
  S.mist = [0, 1, 2, 3, 4, 5].map((i) => { const s = K.texSprite(T, K.puffTex(T, 'c08s01-mist' + i, '230,230,220'), 18, 5, { opacity: 0.35 }); s.position.set(lerp(-26, 26, i / 5), 1.3, lerp(-6, -24, (i % 3) / 2)); G.add(s); return s; });
  // people: two B planters, an A child with a basket on the dyke
  S.planters = [0, 1].map((i) => { const p = C.personB(T, 'hide', 3 + i, { bare: true }); G.add(p); return p; });
  S.padKid = C.personA(T, 'kid', 'hide', 1, { height: 1.12 }); G.add(S.padKid);
  S.padBasket = C.basketProp(T, 0.2, '#d8b860'); G.add(S.padBasket);
  S.padBlobs = [C.blob(T, G, 0.4), C.blob(T, G, 0.4), C.blob(T, G, 0.3)];
  // a bundle of seedlings in each planter's hand is a small green prop
  S.bundles = [0, 1].map(() => { const b = new THREE.Mesh(T.track(new THREE.ConeGeometry(0.08, 0.35, 6)), K.mat(T, '#5a9a3a', { flat: false })); b.position.set(0, -0.12, 0.05); b.rotation.x = Math.PI; return b; });
  S.planters.forEach((p, i) => K.attach(p, 'handL', S.bundles[i]));
  return G;
}

// ---------------------------------------------------------------------------------------
// people on the hills (b1, b2) — all pure in (b, t)
// ---------------------------------------------------------------------------------------
function buildHillPeople(T, S, G) {
  const { THREE } = T;
  S.fam = [
    { m: 'casual', i: 0, z: 12.0, x0: -16, carry: true }, { m: 'worker', i: 1, z: 12.9, x0: -14.5, carry: true },
    { m: 'robe', i: 2, z: 11.3, x0: -13, }, { m: 'worker', i: 3, z: 12.4, x0: -11.5 }, { m: 'kid', i: 0, z: 12.1, x0: -14, kid: true },
  ].map((d) => {
    const p = C.personA(T, d.m, 'hide', d.i, d.kid ? { height: 1.12 } : {});
    G.add(p);
    const bsk = d.carry ? C.basketProp(T, 0.22, '#d8b860') : null; if (bsk) G.add(bsk);
    return { ...d, p, bsk, blob: C.blob(T, G, 0.38) };
  });
  // gatherers (A, PickUp loop) + the sower, the digger, the quern woman, the reaper (B) + the child (A)
  S.gath = [[6.6, 9.2, 0.0], [9.2, 11.0, 0.45]].map(([x, z, ph], i) => { const p = C.personA(T, i ? 'casual' : 'worker', 'hide', 5 + i); G.add(p); return { p, x, z, ph, blob: C.blob(T, G, 0.38) }; });
  S.reaper = C.personB(T, 'hide', 2, { bare: true }); G.add(S.reaper);
  S.sickle = C.sickleProp(T); C.hold(S.reaper, 'handR', S.sickle, { pos: [0, 0, 0] });
  S.sower = C.personB(T, 'hide', 0, { bare: true }); G.add(S.sower);
  S.digger = C.personB(T, 'hide', 1, { bare: true }); G.add(S.digger);
  S.stick = C.stickProp(T, 0.9); C.hold(S.digger, 'handR', S.stick, {});
  S.quernW = C.personB(T, 'hide', 3, { bare: true }); G.add(S.quernW);
  S.kid = C.personA(T, 'kid', 'hide', 2, { height: 1.12 }); G.add(S.kid);
  S.hBlobs = [C.blob(T, G, 0.4), C.blob(T, G, 0.4), C.blob(T, G, 0.4), C.blob(T, G, 0.4), C.blob(T, G, 0.3)];
}

// ---------------------------------------------------------------------------------------
// per-frame helpers
// ---------------------------------------------------------------------------------------
const walkX = (t, a, t0, v, b) => a + Math.sign(b - a) * clamp((t - t0) * v, 0, Math.abs(b - a));
const isWalking = (t, a, t0, v, b) => t > t0 && (t - t0) * v < Math.abs(b - a);

/** Colour of the wild wheat: green -> gold (b1). */
function wheatK(b, t) { return b < 0 ? 0 : b === 0 ? sseg(t, 1, 12) : 1; }
/** Melt 0..1 (snow gone). */
const melt = (b, t) => (b < 0 ? sseg(t, 0, 5) * 0.25 : b === 0 ? lerp(0.25, 1, sseg(t, 0, 8)) : 1);
/** b2 crop growth 0..1 and ripeness 0..1 (time-lapse). */
const grow = (b, t) => (b < 1 ? 0 : b === 1 ? sseg(t, 5.4, 9.0) : 1);
const ripe = (b, t) => (b < 1 ? 0 : b === 1 ? sseg(t, 9.0, 13.0) : 1);
/** Seeds: 12 seeds thrown from t = 1.8, one every 0.45 s. */
const SEED_T0 = 1.8, SEED_DT = 0.45;
/** Sower's x along the plot edge (b2). */
const sowerX = (t) => walkX(t, -6.6, 1.5, 0.72, 1.4);

function setHill(T, b, t, S) {
  const { THREE } = T;
  const st = step(t, 12);
  const m4 = S.m4, v3 = S.v3, q4 = S.q4, s3 = S.s3;
  // ---- snow, drips, winter overlay, wheat colour, stream
  const mk = melt(b, t);
  S.winter.material.opacity = 1 - sseg(mk, 0.1, 0.95);
  S.winter.visible = S.winter.material.opacity > 0.01;
  S.snowPts.forEach(([x, y, z, r], i) => {
    const k = clamp(1 - (mk - 0.05 * (i % 5) * 0.4) * 1.15, 0, 1);
    const sc = r * k;
    v3.set(x, y, z); s3.set(sc, Math.max(0.0001, sc * 0.18), sc); m4.compose(v3, q4.identity(), s3);
    S.snow.setMatrixAt(i, m4);
  });
  S.snow.instanceMatrix.needsUpdate = true;
  S.drips.forEach((g, i) => {
    const sp = S.snowPts[i * 3];
    g.position.set(sp[0] + 0.6 * i, sp[1] + 0.6 + ((st * 1.3 + i * 0.37) % 1) * -0.5, sp[2] + 1.2);
    g.material.opacity = b <= 0 && mk < 0.8 ? 0.8 * (0.5 + 0.5 * Math.sin(T.time * 5 + i * 2)) : 0;
  });
  const wk = wheatK(b, t);
  K.mixInto(T, S.stalkM.color, '#7c9448', '#c8aa58', wk);
  K.mixInto(T, S.earM.color, '#8aa050', '#e0bc62', wk);
  K.setWater(S.stream, -0.12, T.time, { flow: [0.012, 0.0] });
  S.stream.material.opacity = 0.8;
  // ---- plot, crops, seeds, quern, hearth (b >= 1)
  const showPlot = b >= 1;
  S.plot.visible = showPlot;
  S.quern.visible = showPlot; S.hearth.visible = showPlot;
  const gr = grow(b, t), rp = ripe(b, t);
  const nCrop = S.cropPts.length;
  S.cropStalk.count = S.cropEar.count = showPlot && gr > 0.02 ? nCrop : 0;
  if (showPlot && gr > 0.02) {
    for (let i = 0; i < nCrop; i++) {
      const [x, z] = S.cropPts[i];
      const delay = 0.2 * ((i * 7) % 10) / 10;
      const h = 0.06 + 0.7 * smooth(clamp(gr * 1.2 - delay, 0, 1));
      const y = S.hf(x, z) + 0.06;
      v3.set(x, y, z); s3.set(2.6, h, 2.6); m4.compose(v3, q4.identity(), s3); S.cropStalk.setMatrixAt(i, m4);
      v3.set(x, y + h, z); s3.set(rp > 0.1 ? 1.8 : 0.001, rp > 0.1 ? 1.4 : 0.001, rp > 0.1 ? 1.8 : 0.001); m4.compose(v3, q4.identity(), s3); S.cropEar.setMatrixAt(i, m4);
    }
    S.cropStalk.instanceMatrix.needsUpdate = true; S.cropEar.instanceMatrix.needsUpdate = true;
  }
  const seedsOn = b === 1;
  S.seeds.count = seedsOn ? 12 : 0;
  if (seedsOn) {
    for (let k = 0; k < 12; k++) {
      const t0 = SEED_T0 + k * SEED_DT;
      const sx = sowerX(t0) + 0.35, sz = 9.0;
      const tx = sx + 1.0 + 0.4 * ((k * 5) % 3), tz = 4.4 + 0.95 * ((k * 3) % 5);
      const u = clamp((st - t0) / 0.55, 0, 1);
      if (st < t0) { v3.set(0, -50, 0); } else v3.set(lerp(sx, tx, u), lerp(1.15, S.hf(tx, tz) + 0.08, u) + 0.9 * Math.sin(Math.PI * u), lerp(sz, tz, u));
      s3.set(1, 1, 1); m4.compose(v3, q4.identity(), s3); S.seeds.setMatrixAt(k, m4);
    }
    S.seeds.instanceMatrix.needsUpdate = true;
  }
  // quern: rubbing stone, flour grows (stepped), bread appears
  const qa = Math.sin(st * TAU * 1.3);
  S.rub.position.x = 0.14 * qa;
  const flourK = b === 1 ? clamp((st - 11.6) / 3.6, 0, 1) : b > 1 ? 1 : 0;
  S.flour.scale.set(0.3 + 0.9 * flourK, 0.3 + 0.9 * flourK, 0.3 + 0.9 * flourK);
  const breadOn = b === 1 && st > 13.2 || b > 1;
  S.bread.visible = S.bread2.visible = !!breadOn;
  const fireOn = b === 1 && t > 11.5 && t < 19;
  S.fire.forEach((g, i) => { g.visible = fireOn; g.material.opacity = fireOn ? 0.6 + 0.3 * Math.sin(T.time * 9 + i * 2.1) : 0; g.scale.setScalar(0.8 + 0.25 * Math.sin(T.time * 7 + i)); });
  S.fireLight.intensity = fireOn ? 1.2 + 0.4 * Math.sin(T.time * 11) : 0;
  // ---- people
  const hide = (o) => { o.visible = false; };
  const f = S.fam;
  f.forEach((d, i) => {
    const on = b === 0 && t > 1.5;
    const vis = b === 0;
    d.p.visible = vis; d.blob.visible = vis; if (d.bsk) d.bsk.visible = vis;
    if (!vis) return;
    const x1 = d.x0 + 19 + (d.kid ? 1 : 0) * 1 + (i === 2 ? 1 : 0);
    const walking = isWalking(t, d.x0, 1.0, 1.25, x1);
    const x = walkX(t, d.x0, 1.0, 1.25, x1);
    const sink = 0;
    d.p.position.set(x, S.hf(x, d.z) + sink, d.z); d.p.rotation.y = Math.PI / 2;
    let name = walking ? (d.carry ? 'carry' : 'walk') : 'stand';
    const o = { speed: 0.95, phase: i * 0.31 };
    if (d.kid && walking) { const jf = (t > 3.3 && t < 4.1) || (t > 6.0 && t < 6.8); name = jf ? 'jump' : 'walk'; if (jf) { o.phase = -(t > 5 ? 6.0 : 3.3); o.speed = 1; } }
    if (!walking && d.i === 2) name = 'pick';
    C.pose(d.p, name, t, o);
    if (d.bsk) { d.bsk.position.set(x + 0.34, S.hf(x, d.z) + 0.95, d.z); d.bsk.rotation.set(0, 0, 0); }
    d.blob.position.set(x, S.hf(x, d.z) + 0.03, d.z);
    void on;
  });
  S.gath.forEach((d, i) => {
    const vis = b === 0 && t > 8.5;
    d.p.visible = vis; d.blob.visible = vis;
    if (!vis) return;
    d.p.position.set(d.x, S.hf(d.x, d.z), d.z); d.p.rotation.y = -0.9 + 0.4 * i;
    C.pose(d.p, 'pick', t, { speed: 0.5, phase: d.ph });
    d.blob.position.set(d.x, S.hf(d.x, d.z) + 0.03, d.z);
  });
  // reaper (B) bends at the wheat edge from t = 7
  const reapOn = b === 0 && t > 6.5;
  S.reaper.visible = reapOn; S.basket.visible = b === 0;
  if (reapOn) {
    S.reaper.position.set(9.4, S.hf(9.4, 14.2), 14.2); S.reaper.rotation.set(0, Math.PI / 2 - 0.15, 0);
    C.pose(S.reaper, 'reap', st, { speed: 0.55, phase: 0.1 });
  }
  S.earFly.count = b === 0 ? 8 : 0;
  if (b === 0) {
    for (let k = 0; k < 8; k++) {
      const t0 = 8.4 + k * 1.2;
      const u = clamp((st - t0) / 0.7, 0, 1);
      const a = [10.5, 0.55, 13.85], z = [10.62, 0.55, 14.4];
      if (st < t0 || u >= 1) v3.set(0, -50, 0); else v3.set(lerp(a[0], z[0], u), lerp(0.75, 0.52, u) + 0.35 * Math.sin(Math.PI * u), lerp(a[2], z[2], u));
      s3.set(1, 1, 1); m4.compose(v3, q4.identity(), s3); S.earFly.setMatrixAt(k, m4);
    }
    S.earFly.instanceMatrix.needsUpdate = true;
  }
  // sower, digger, quern woman, child (b2)
  const b2 = b === 1;
  S.sower.visible = b2; S.digger.visible = b2; S.quernW.visible = b2; S.kid.visible = b2;
  S.hBlobs.forEach((x) => { x.visible = b2; });
  if (b2) {
    const sx = sowerX(t);
    S.sower.position.set(sx, S.hf(sx, 9.0), 9.0); S.sower.rotation.set(0, Math.PI / 2, 0);
    if (isWalking(t, -6.6, 1.5, 0.72, 1.4)) C.pose(S.sower, 'sow', st, { speed: 0.9, phase: 0 }); else C.pose(S.sower, 'stand', t, {});
    S.digger.position.set(-3.5, S.hf(-3.5, 2.9), 2.9); S.digger.rotation.set(0, 0.5, 0);
    C.pose(S.digger, 'hoe', t, { speed: 0.5, phase: 0.1 });
    S.quernW.position.set(-9.2, S.hf(-9.2, 9.1), 9.1); S.quernW.rotation.set(0, 0.05, 0);
    C.pose(S.quernW, 'grind', st, { speed: 0.65, phase: 0.2 });
    S.kid.position.set(4.6, S.hf(4.6, 10.2), 10.2); S.kid.rotation.set(0, -0.6, 0);
    C.pose(S.kid, t > 8.6 && t < 12 ? 'wave' : 'stand', t, { speed: 0.9 });
    S.hBlobs[0].position.set(sx, S.hf(sx, 9) + 0.03, 9.0);
    S.hBlobs[1].position.set(-3.5, S.hf(-3.5, 2.9) + 0.03, 2.9);
    S.hBlobs[2].position.set(-9.2, S.hf(-9.2, 9.1) + 0.03, 9.1);
    S.hBlobs[3].position.set(4.6, S.hf(4.6, 10.2) + 0.03, 10.2);
  }
  // reset the beat-0-only blobs' sharing: blobs of fam live in d.blob
}

function setGoat(T, b, t, S) {
  const st = step(t, 12);
  const m4 = S.m4, v3 = S.v3, q4 = S.q4, s3 = S.s3;
  const stage = t < 3.2 ? 0 : t < 5.8 ? 1 : 2;
  // wild goats on the perches (stage 0), coming down (stage 1)
  S.wild.forEach((c, i) => {
    const [x, y, z, dn] = wildPos(i, t);
    c.visible = stage < 2;
    c.position.set(x, y, z);
    C.K.poseCutout(c, { t, facing: i % 2 ? 'right' : 'left', walk: dn > 0 && dn < 1 ? { hz: 1.6, amp: 0.03 } : null, bob: { amp: 0.01, hz: 0.4 }, light: 0.95 });
  });
  // pen: stones appear from 4.4 (stepped), then animals inside
  const nPen = stage === 2 ? S.penPts.length : clamp(Math.floor((t - 3.8) * 6), 0, S.penPts.length);
  S.pen.count = t > 3.8 ? (b === 2 ? nPen : 0) : 0;
  if (S.pen.count) {
    for (let i = 0; i < S.penPts.length; i++) {
      const [x, z, a] = S.penPts[i];
      v3.set(x, gHF(x, z) + 0.28, z); q4.setFromEuler(S.e4.set(0, -a + Math.PI / 2, 0)); s3.set(1, 1 + 0.15 * ((i * 5) % 3) / 2, 1); m4.compose(v3, q4, s3);
      S.pen.setMatrixAt(i, m4);
    }
    S.pen.instanceMatrix.needsUpdate = true;
  }
  const inPen = stage === 2;
  const wander = (i, r) => [6 + r * Math.cos(T.time * 0.12 + i * 2.1), 8.2 + r * 0.9 * Math.sin(T.time * 0.1 + i * 1.7)];
  S.dgoat.forEach((c, i) => {
    c.visible = inPen;
    const [x, z] = [5.0 + 2.0 * i, 7.4 + 1.0 * i];
    c.position.set(x, gHF(x, z) + 0.02, z);
    C.K.poseCutout(c, { t, facing: i ? 'left' : 'right', bob: { amp: 0.012, hz: 0.5 }, light: 1 });
  });
  S.sheep.forEach((a, i) => {
    const [x, z] = [[4.6, 9.4], [7.2, 6.9], [8.0, 9.0]][i];
    const wx = x + 0.25 * Math.sin(T.time * 0.2 + i), wz = z + 0.2 * Math.cos(T.time * 0.17 + i);
    a.visible = inPen; a.userData.blob.visible = inPen;
    a.position.set(wx, gHF(wx, wz), wz); a.rotation.y = i * 1.7 + 0.4 * Math.sin(T.time * 0.3 + i);
    C.poseAnimal(a, t, { walk: 0, headDown: 0.8 + 0.2 * Math.sin(t * 0.7 + i), phase: i });
    a.userData.blob.position.set(wx, gHF(wx, wz) + 0.03, wz);
  });
  S.rgoat.forEach((a, i) => {
    const [x, z] = [[6.2, 7.6], [4.9, 6.9]][i];
    a.visible = inPen; a.userData.blob.visible = inPen;
    a.position.set(x, gHF(x, z), z); a.rotation.y = 2.6 + i * 1.2;
    C.poseAnimal(a, t, { walk: 0, headDown: 0.6, phase: i * 2 });
    a.userData.blob.position.set(x, gHF(x, z) + 0.03, z);
  });
  // child leads two goats (stage 2, from 14.5); the dog trots (from 15.3)
  const lead = t > 13.2;
  const kx = lead ? walkX(t, -6.0, 13.2, 0.85, 6.0) : -6.0, kz = 13.5;
  S.gKid.visible = lead; S.gBlobs[0].visible = lead;
  S.gKid.position.set(kx, gHF(kx, kz), kz); S.gKid.rotation.set(0, Math.PI / 2, 0);
  C.pose(S.gKid, isWalking(t, -6.0, 13.2, 0.85, 6.0) ? 'walk' : 'stand', t, { speed: 0.8 });
  S.gBlobs[0].position.set(kx, gHF(kx, kz) + 0.03, kz);
  S.lead.forEach((a, i) => {
    const gx = kx - 1.5 - 1.1 * i, gz = kz + 0.35 * (i ? 1 : -1);
    a.visible = lead; a.userData.blob.visible = lead;
    a.position.set(gx, gHF(gx, gz), gz); a.rotation.y = Math.PI / 2;
    C.poseAnimal(a, t, { walk: isWalking(t, -6.0, 13.2, 0.85, 6.0) ? 1 : 0, phase: i * 1.7, headDown: 0 });
    a.userData.blob.position.set(gx, gHF(gx, gz) + 0.03, gz);
    const hand = [kx - 0.1, gHF(kx, kz) + 0.55, kz + 0.05], neck = [gx + a.userData.L * 0.5, gHF(gx, gz) + a.userData.H * 0.78, gz];
    C.link(S.ropes[i], hand, neck); S.ropes[i].visible = lead;
  });
  const dx = lead ? kx + 1.2 + 0.9 * Math.sin(t * 1.1) : 0;
  S.dog.visible = t > 15; S.dog.userData.blob.visible = t > 15;
  S.dog.position.set(dx - 0.5, gHF(dx, 14.7), 14.7); S.dog.rotation.y = Math.PI / 2 * (Math.cos(t * 1.1) > 0 ? 1 : -1);
  C.poseAnimal(S.dog, t, { walk: 1.6, phase: 0 });
  S.dog.userData.blob.position.set(dx - 0.5, gHF(dx, 14.7) + 0.03, 14.7);
  // ox walks in (S3), calm
  const oxOn = t > 9.6 && t < 16.4;
  const ox = walkX(t, -5.5, 9.8, 0.75, 1.8);
  S.ox.visible = oxOn; S.ox.userData.blob.visible = oxOn;
  S.ox.position.set(ox, gHF(ox, 11.2), 11.2); S.ox.rotation.y = Math.PI / 2;
  C.poseAnimal(S.ox, t, { walk: isWalking(t, -5.5, 9.8, 0.75, 1.8) ? 0.8 : 0, headDown: isWalking(t, -5.5, 9.8, 0.75, 1.8) ? 0 : 0.8 });
  S.ox.userData.blob.position.set(ox, gHF(ox, 11.2) + 0.03, 11.2);
  // talkers at the pen (A) + fodder carrier (B)
  S.gTalk.forEach((p, i) => {
    const on = stage === 2;
    p.visible = on; S.gBlobs[1 + i].visible = on;
    const x = 11.8 + 1.0 * i, z = 5.0 + 0.6 * i;
    p.position.set(x, gHF(x, z), z); p.rotation.y = i ? -2.2 : 2.2;
    C.pose(p, 'stand', t, { phase: i * 0.4 });
    S.gBlobs[1 + i].position.set(x, gHF(x, z) + 0.03, z);
  });
  const fon = stage === 2 && t < 16;
  S.gFodder.visible = fon; S.gBlobs[3].visible = fon;
  const fx = walkX(t, 15.5, 6.8, 0.8, 8.2), fz = walkX(t, 13.6, 6.8, 0.5, 10.6);
  const fw = isWalking(t, 15.5, 6.8, 0.8, 8.2);
  S.gFodder.position.set(fx, gHF(fx, fz), fz); S.gFodder.rotation.y = faceXZ(8.2 - fx, 10.6 - fz);
  C.poseB(S.gFodder, fw ? 'carry' : 'stand', t, { speed: 0.8 });
  S.gBlobs[3].position.set(fx, gHF(fx, fz) + 0.03, fz);
  S.fodder.visible = fon;
}
const faceXZ = C.faceXZ;
/** Wild goat i: on its perch, then walking down towards the huts (3.2 - 5.8 s). Returns [x, y, z, descent]. */
function wildPos(i, t) {
  const pr = PERCH[i];
  const dn = sseg(t, 3.2, 5.8);
  const x = lerp(pr.x, i < 2 ? -3 + i * 3 : 2 + i, dn), z = lerp(pr.z, i < 2 ? 1.5 : 0.8, dn);
  return [x, lerp(pr.y, gHF(x, z), dn), z, dn];
}

// ---------------------------------------------------------------------------------------
// town people
// ---------------------------------------------------------------------------------------
function setTown(T, b, t, S) {
  const st = step(t, 12);
  S.rw.forEach((d, k) => {
    const y = rowTop(d.row), z = townZ(d.row);
    const v = 1.0 + 0.1 * (k % 3), x1 = d.x0 + d.dir * 22;
    const x = walkX(t, d.x0, d.t0, v, x1);
    const walking = isWalking(t, d.x0, d.t0, v, x1);
    d.p.position.set(x, y, z + (k % 2 ? 0.35 : -0.35)); d.p.rotation.y = d.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    C.pose(d.p, walking ? (d.carry ? 'carry' : 'walk') : 'stand', t, { speed: 0.9, phase: k * 0.27 });
    d.blob.position.set(x, y + 0.03, z + (k % 2 ? 0.35 : -0.35));
    if (d.jar) { d.jar.position.set(x + d.dir * 0.3, y + 0.8, z + (k % 2 ? 0.35 : -0.35)); d.jar.visible = d.carry; }
  });
  S.sitters.forEach((d, i) => {
    const bn = S.benches[i];
    d.p.position.set(bn.position.x, rowTop(5), bn.position.z - 0.12); d.p.rotation.y = 0.15 * (i ? -1 : 1);
    C.pose(d.p, 'sit', t, {});
    d.blob.position.set(bn.position.x, rowTop(5) + 0.03, bn.position.z + 0.2);
  });
  // climber: on the roof at the hatch, then down the ladder (stepped: 3 frames per rung), hidden by the roof below it
  const dsc = clamp((t - 18.9) / 3.3, 0, 1);
  const steps = Math.floor(dsc * 9) / 9;           // stepped
  const hx = S.HATCH[0], hz = S.HATCH[2];
  const arrive = t > 17.2;
  S.climber.visible = arrive;
  const cy = S.HATCH[1] - 1.55 * steps;
  const wx = walkX(t, hx + 3.2, 17.2, 1.1, hx + 0.25);
  const walkingIn = isWalking(t, hx + 3.2, 17.2, 1.1, hx + 0.25);
  S.climber.position.set(wx - 0.06 * steps, cy, hz); S.climber.rotation.set(0, -Math.PI / 2, 0);
  C.poseB(S.climber, t > 18.8 ? 'climb' : walkingIn ? 'walk' : 'stand', st, { speed: t > 18.8 ? 1.4 : 0.9 });
  // potter on the roof (row 5, x ~ -8.5), pot grows stepped
  const px = townX(1) - 0.2, pz = townZ(5) - 0.3;
  S.potter.position.set(px, rowTop(5), pz); S.potter.rotation.y = 0.4;
  C.poseB(S.potter, 'pot', st, { seat: 0.28, speed: 0.5 });
  S.potStand.position.set(px + 0.5, rowTop(5) + 0.04, pz + 0.45);
  const pk = clamp((t - 3) / 14, 0, 1);
  S.pot.position.set(px + 0.5, rowTop(5) + 0.2 + 0.17 * Math.floor(pk * 4) / 4, pz + 0.45);
  S.pot.scale.set(1, 0.4 + 0.9 * Math.floor(pk * 4) / 4, 1);
  // smoke
  S.smoke.forEach((s, i) => {
    const u = ((T.time * 0.2 + i / 4) % 1);
    const hx_ = townX(2 + i * 2), hz_ = townZ(4 - (i % 2));
    s.position.set(hx_ + u * 1.5, rowTop(4 - (i % 2)) + 0.6 + u * 5, hz_ - u);
    s.scale.set(1.2 + u * 3, 1.2 + u * 3, 1); s.material.opacity = 0.45 * Math.sin(u * Math.PI);
  });
}

// ---------------------------------------------------------------------------------------
// globe + paddy
// ---------------------------------------------------------------------------------------
const rotLon = (lon) => -(lon + 90) * Math.PI / 180;
function globeLon(t) {
  const keys = [[0, 55], [2.4, 76], [3.6, 76], [5.2, -98], [6.0, -98], [7.6, 118], [10.4, 118]];
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const [t0, a] = keys[i], [t1, bb] = keys[i + 1];
  let d = bb - a; if (d > 180) d -= 360; if (d < -180) d += 360;
  return a + d * sseg(t, t0, t1);
}
// glow windows [on time]; the yangtze one is the big one
const HEARTH_T = { wa: 0.6, nc: 3.0, mx: 5.3, ng: 6.5, an: 6.9, yz: 8.0 };

function setGlobe(T, b, t, S) {
  S.globe.userData.sphere.rotation.y = rotLon(globeLon(t));
  S.globe.userData.halo.material.opacity = 0.3;
  for (const h of S.hearths) {
    const k = clamp((t - HEARTH_T[h.id]) / 0.8, 0, 1);
    const pulse = 0.82 + 0.18 * Math.sin(T.time * 3 + h.lon);
    h.glow.material.opacity = k * pulse;
    h.glow.scale.setScalar(h.s * (0.4 + 0.6 * smooth(k)) * (h.id === 'yz' && t > 8.0 ? 1.1 : 1));
  }
}
function padPeople(T, b, t, S) {
  const tt = t - CUT5;
  const pk = [[-5.0, -2.0], [0.2, -2.6]];
  S.planters.forEach((p, i) => {
    const [x, z] = pk[i];
    p.position.set(x, 0.1, z); p.rotation.y = 0.4 + i * 0.9;
    C.poseB(p, 'plant', step(t, 12), { speed: 0.5, phase: i * 0.4 });
    S.padBlobs[i].position.set(x, 0.12, z);
  });
  const kx = walkX(tt, -14, 0.5, 1.05, 7);
  S.padKid.position.set(kx, 0.1, 0.4); S.padKid.rotation.y = Math.PI / 2;
  C.pose(S.padKid, isWalking(tt, -14, 0.5, 1.05, 7) ? 'carry' : 'stand', t, { speed: 0.9 });
  S.padBasket.position.set(kx + 0.3, 0.1 + 0.78, 0.4);
  S.padBlobs[2].position.set(kx, 0.12, 0.4);
  // seedling tufts appear in stepped rows (planters' rows first)
  const nT = S.tuftPts.length;
  const cnt = clamp(Math.floor((step(tt, 3) - 0.8) * 22), 0, nT);
  S.tufts.count = cnt;
  if (cnt > 0) {
    const m4 = S.m4;
    for (let i = 0; i < cnt; i++) {
      const [x, z] = S.tuftPts[i];
      m4.makeTranslation(x, 0.12, z); S.tufts.setMatrixAt(i, m4);
    }
    S.tufts.instanceMatrix.needsUpdate = true;
  }
  S.mist.forEach((s, i) => { s.position.x = lerp(-26, 26, i / 5) + 2 * Math.sin(T.time * 0.1 + i); s.material.opacity = 0.32; });
}

// ---------------------------------------------------------------------------------------
// the scene
// ---------------------------------------------------------------------------------------
export default {
  id: 'c08s01',
  mode: '3d',
  images: {
    sickle: 'c08/flint_sickle', einkorn: 'c08/einkorn_wheat', quern: 'c08/saddle_quern', wild: 'c08/wild_goat', goat: 'c08/domestic_goat',
    catal: 'c08/catalhoyuk_reconstruction', jericho: 'c08/jericho_tower', bowl: 'c08/hemudu_rice_bowl',
  },
  ambient: { name: 'wind', vol: 0.12 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Xem băng tan, đồi cỏ xanh', hotspot: { x: 960, y: 520 },
      sfx: [{ at: 0.3, name: 'wind', opts: { vol: 0.12, dur: 3 } }, { at: 3.0, name: 'water', opts: { vol: 0.1, dur: 2 } }, { at: 6.0, name: 'chirp', opts: { vol: 0.25 } }, { at: 13.8, name: 'sparkle', opts: { vol: 0.2 } },
        ...[12.4, 13.0, 13.6].map((at) => ({ at, name: 'pop', opts: { vol: 0.2, pitch: 1.3 } }))] },
    { id: 'b2', duration: DUR[1], hint: 'Bấm để thấy gieo hạt lúa mì', hotspot: { x: 760, y: 600 },
      sfx: [{ at: 0.3, name: 'wind', opts: { vol: 0.1, dur: 2 } }, ...[2.0, 2.7, 3.4, 4.1].map((at) => ({ at, name: 'pop', opts: { vol: 0.15, pitch: 1.5 } })), { at: 7.0, name: 'sparkle', opts: { vol: 0.2 } }, { at: 9.0, name: 'chirp', opts: { vol: 0.2 } },
        ...[12.0, 12.8, 13.6, 14.4].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.15, pitch: 1.3 } })), { at: 15.0, name: 'fire', opts: { vol: 0.1, dur: 3 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Xem dê rừng thành dê nhà', hotspot: { x: 1300, y: 420 },
      sfx: [{ at: 0.5, name: 'chirp', opts: { vol: 0.2 } }, ...[2.0, 2.7, 3.4].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.12, pitch: 1.5 } })), { at: 7.0, name: 'chime', opts: { vol: 0.25 } }, { at: 10.5, name: 'pop', opts: { vol: 0.2 } }, { at: 14.0, name: 'hum', opts: { vol: 0.1, dur: 2 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Xem ngôi làng có cửa trên mái', hotspot: { x: 1450, y: 380 },
      sfx: [{ at: 0.3, name: 'wind', opts: { vol: 0.1, dur: 2 } }, { at: 2.0, name: 'whoosh', opts: { vol: 0.2 } }, { at: 7.0, name: 'thud', opts: { size: 'small', vol: 0.12 } }, { at: 7.5, name: 'thud', opts: { size: 'small', vol: 0.12 } }, { at: 8.0, name: 'thud', opts: { size: 'small', vol: 0.12 } },
        { at: 11.0, name: 'chime', opts: { vol: 0.3 } }, { at: 15.0, name: 'sparkle', opts: { vol: 0.2 } }, { at: 17.0, name: 'chirp', opts: { vol: 0.15 } },
        { at: 19.6, name: 'thud', opts: { size: 'small', vol: 0.12 } }, { at: 20.6, name: 'thud', opts: { size: 'small', vol: 0.12 } }, { at: 21.6, name: 'thud', opts: { size: 'small', vol: 0.12 } }] },
    { id: 'b5', duration: DUR[4], hint: 'Xem cây lúa ở châu Á', hotspot: { x: 960, y: 300 },
      sfx: [{ at: 0.5, name: 'hum', opts: { vol: 0.1, dur: 3 } }, ...[0.8, 3.2, 5.5, 6.7, 7.1, 8.2].map((at) => ({ at, name: 'sparkle', opts: { vol: 0.18 } })), { at: 10.0, name: 'whoosh', opts: { vol: 0.2 } }, { at: 11.0, name: 'water', opts: { vol: 0.12, dur: 3 } }, { at: 14.0, name: 'chirp', opts: { vol: 0.2 } }] },
    { id: 'b6', duration: DUR[5], hint: 'Xem lại cả chương nhỏ', hotspot: { x: 960, y: 420 }, recap: { title: 'Tóm tắt', at: { 0: 13, 1: 9, 2: 12, 3: 21, 4: 15 } },
      sfx: [...[1.0, 4.4, 8.0, 11.0, 14.0].map((at) => ({ at, name: 'chime', opts: { vol: 0.3 } })), { at: 20.0, name: 'whoosh', opts: { vol: 0.2 } }] },
  ],

  init(S, g) { K.bindImages(S, g); },

  init3d(T, S) {
    const { THREE, scene } = T;
    S.A = K.atmosphere(T, { preset: 'golden', shadowBox: 34 });
    S.m4 = new THREE.Matrix4(); S.v3 = new THREE.Vector3(); S.q4 = new THREE.Quaternion(); S.s3 = new THREE.Vector3(); S.e4 = new THREE.Euler();
    S.hf = hHF;
    S.tmp = new THREE.Vector3();
    S.hill = buildHills(T, S); S.hill.position.set(...HILL); scene.add(S.hill);
    buildHillPeople(T, S, S.hill);
    S.goat = buildGoat(T, S); S.goat.position.set(...GOAT); scene.add(S.goat);
    S.town = buildTown(T, S); S.town.position.set(...TOWN); scene.add(S.town);
    S.globeSet = buildGlobeSet(T, S); S.globeSet.position.set(...GLOBE); scene.add(S.globeSet);
    S.paddy = buildPaddy(T, S); S.paddy.position.set(...PADDY); scene.add(S.paddy);
  },

  render3d(T, b, t, S) {
    const set = setOf(b, t);
    S.hill.visible = set === 'hill'; S.goat.visible = set === 'goat'; S.town.visible = set === 'town';
    S.globeSet.visible = set === 'globe'; S.paddy.visible = set === 'paddy';
    S.A.stars && (S.A.stars.visible = set === 'globe');
    K.setCam(T, camFor(b, t), T.time, set === 'globe' ? 0 : 0.12);
    // ---- palette
    let P, anchor = HILL, keyDist = 60;
    if (set === 'hill') {
      anchor = add(HILL, 6, 0, 8);
      if (b < 0) P = PAL.pre;
      else if (b === 0) P = K.mixAtmo(T, K.mixAtmo(T, PAL.pre, PAL.spring, sseg(t, 0.5, 8)), PAL.day, sseg(t, 12, 20) * 0.5);
      else {
        P = PAL.spring;
        if (b === 1) {
          const u = clamp((t - 5.4) / 7.4, 0, 1);
          const ang = u * TAU * 3 / 3;            // three sun arcs over the growth time-lapse
          const arc = Math.abs(Math.sin(u * Math.PI * 3));
          P = { ...PAL.spring, sunDir: [0.9 * Math.cos(u * TAU * 1.5), 0.14 + 0.55 * arc, 0.5 + 0.2 * Math.sin(ang)], keyI: lerp(1.6, 2.7, arc) };
          if (t > 12) P = K.mixAtmo(T, P, PAL.late, sseg(t, 12, 15));
        }
      }
    } else if (set === 'goat') { P = K.mixAtmo(T, PAL.day, PAL.spring, 0.5); anchor = add(GOAT, 4, 0, 6); }
    else if (set === 'town') { P = PAL.town; anchor = add(TOWN, 0, 0, 4); keyDist = 70; }
    else if (set === 'globe') { P = PAL.space; anchor = GLOBE; keyDist = 40; }
    else { P = PAL.dawn; anchor = add(PADDY, 0, 0, 0); }
    K.applyAtmosphere(T, S.A, P, { anchor, keyDist });
    // ---- set contents
    if (set === 'hill') setHill(T, b, t, S);
    else {
      // beat-0-only objects must be hidden when another set shows them (their groups are hidden already)
    }
    if (set === 'goat') setGoat(T, b, t, S);
    if (set === 'town') setTown(T, b, t, S);
    if (set === 'globe') setGlobe(T, b, t, S);
    if (set === 'paddy') padPeople(T, b, t, S);
  },

  render(g, b, t, S) {
    const T3 = g.three;
    const set = setOf(b, t);
    if (b < 0) {
      g.text.era('Khoảng 12.000 năm trước', g.p(t, 0.2, 1.4), { sub: 'Nông nghiệp' });
      L_motes(g, 'c08s01-intro', '#cfe0ff', 36, 0.3);
      return;
    }
    if (b === 0) {
      g.text.era('Khoảng 12.000 năm trước', g.p(t, 0.2, 1.4) * (1 - g.p(t, 4.5, 5.8)));
      K.chip(g, 'băng tan', 960, 140, { size: 34, icon: '❄️', alpha: win(t, 0.8, 4.8), border: '#9ac8ff' });
      // small map inset of the Fertile Crescent
      const a = win(t, CUE[0][2], CUE[0][3] + 0.8, 0.6);
      if (a > 0) crescent(g, 330, 330, a);
      K.chip(g, 'vùng Lưỡi liềm Màu mỡ (Tây Á)', 330, 520, { size: 30, alpha: a, border: '#ffd27a' });
      K.photoCard(g, 'sickle', 1500, 340, 520, { rot: 0.025, caption: 'liềm đá lửa (bảo tàng)', alpha: win(t, CUE[0][3] + 0.4, 19.4, 0.7) });
      if (T3) {
        K.pin(g, 'lúa mì dại', W(HILL, 14.5, 1.0, 5), 140, { alpha: win(t, 6.5, 11.5), size: 30, border: '#e8c860' });
        K.pin(g, 'liềm đá', W(HILL, 9.4, 0.5, 14.2), 120, { alpha: win(t, CUE[0][3] + 0.2, 19.4), size: 30, border: '#c8a070' });
      }
      return;
    }
    if (b === 1) {
      if (T3) {
        K.pin(g, 'gieo hạt', W(HILL, sowerX(t) + 0.8, 1.2, 9), 120, { alpha: win(t, 2.2, 8), size: 32, border: '#e8c860' });
        K.pin(g, 'nảy mầm', W(HILL, -1, 0.3, 6.4), 100, { alpha: win(t, 6.2, 9.4), size: 32, border: '#8ad060' });
        K.pin(g, 'cối đá mài hạt', W(HILL, -9.2, 0.35, 9.8), 110, { alpha: win(t, CUE[1][2] + 0.8, 17.5), size: 30, border: '#c8a070' });
        K.pin(g, 'bánh mỏng', W(HILL, -7.5, 0.3, 9.1), 80, { alpha: win(t, 14.2, 19), size: 30, dx: 150, border: '#e8c880' });
      }
      K.chip(g, 'vài mùa sau…', 960, 150, { size: 34, icon: '⏳', alpha: win(t, 5.6, 12.6), border: '#ffd27a' });
      K.photoCard(g, 'einkorn', 1500, 340, 480, { rot: -0.025, caption: 'lúa mì một hạt (einkorn)', alpha: win(t, 6.0, 11.6, 0.7) });
      K.photoCard(g, 'quern', 1500, 340, 480, { rot: 0.02, caption: 'cối đá mài hạt', alpha: win(t, 11.8, 18.6, 0.7) });
      return;
    }
    if (b === 2) {
      const stage = t < 3.2 ? 0 : t < 5.8 ? 1 : 2;
      if (stage < 2 && T3) { const w0 = wildPos(0, t); K.pin(g, 'dê rừng', W(GOAT, w0[0], w0[1] + 0.9, w0[2]), 110, { alpha: win(t, 0.8, 5.0), size: 32, border: '#c8a070' }); }
      K.chip(g, 'nhiều, nhiều năm…', 960, 150, { size: 36, icon: '⏳', alpha: win(t, 3.4, 6.6), border: '#ffd27a' });
      if (T3 && stage === 2) {
        K.pin(g, 'chuồng đá', W(GOAT, 2.6, 0.6, 8.4), 110, { alpha: win(t, 6.4, 12.0), size: 32, border: '#b0a890', dx: -90 });
        K.pin(g, 'cừu', W(GOAT, 7.2, 0.8, 6.9), 90, { alpha: win(t, 7.0, 11.0), size: 30, border: '#e8e0c8', dx: 90 });
        K.pin(g, 'bò nuôi', W(GOAT, walkX(t, -5.5, 9.8, 0.75, 1.8), 1.4, 11.2), 150, { alpha: win(t, 11.0, 16.0), size: 32, border: '#c89a68' });
        K.pin(g, 'chó', W(GOAT, C.clamp(walkX(t, -6, 13.2, 0.85, 6) + 0.9 * Math.sin(t * 1.1) + 1.2, -20, 20) - 0.5, 0.6, 14.7), 100, { alpha: win(t, 15.8, 19.6), size: 30, border: '#d8b070' });
      }
      K.chip(g, 'nhớ bò rừng trong tranh hang động không?', 960, 780, { size: 32, icon: '🎨', alpha: win(t, CUE[2][2] + 0.4, 15.0, 0.6), border: '#e0b070' });
      return;
    }
    if (b === 3) {
      if (T3) {
        K.pin(g, 'tháp đá Giê-ri-cô · khoảng 10.000 năm', W(TOWN, TOWER[0], 9.8, TOWER[1]), 120, { alpha: win(t, CUE[3][1] + 0.4, 11.4), size: 30, border: '#d8d0b0' });
        K.pin(g, 'nhà sát vách, không có cửa', W(TOWN, 2, 2.0, 8.6), 100, { alpha: win(t, CUE[3][3] + 0.3, 18.0), size: 32, border: '#ffd27a' });
        K.pin(g, 'cửa trên mái', W(TOWN, S.HATCH ? S.HATCH[0] : 5, 3.4, S.HATCH ? S.HATCH[2] : 6.4), 130, { alpha: win(t, CUE[3][4], 23, 0.5), size: 32, border: '#ffd27a' });
        K.pin(g, 'thang', W(TOWN, S.HATCH ? S.HATCH[0] + 0.3 : 5, 3.3, S.HATCH ? S.HATCH[2] : 6.4), 80, { alpha: win(t, CUE[3][4] + 1.2, 23, 0.5), size: 28, border: '#c8a070', dx: 130 });
      }
      K.photoCard(g, 'jericho', 1500, 340, 500, { rot: 0.02, caption: 'tháp đá Giê-ri-cô (ngày nay)', alpha: win(t, CUE[3][1] + 0.4, 11.6, 0.7) });
      K.photoCard(g, 'catal', 1500, 340, 500, { rot: -0.02, caption: 'nhà dựng lại theo Cha-tan Hơ-yúc (Thổ Nhĩ Kỳ)', alpha: win(t, 12.8, 18.6, 0.7) });
      g.text.factCard('Em có biết không?', ['Nhà sát vách nhau, không có cửa.', 'Người ta trèo thang qua mái!'], g.p(t, CUE[3][2], CUE[3][2] + 0.8) * (1 - g.p(t, 17.8, 18.5)), { x: 200, y: 200, w: 640, icon: '✨' });
      return;
    }
    if (b === 4) {
      const gl = t < CUT5;
      if (gl && T3) {
        const lab = { wa: ['lúa mì, lúa mạch', '#ffd27a'], nc: ['kê', '#e8c860'], mx: ['ngô', '#e8c860'], ng: ['khoai môn, chuối', '#e8c860'], an: ['khoai tây', '#e8c860'], yz: ['lúa gạo', '#fff0b0'] };
        for (const h of S.hearths) {
          const gp = h.glow.getWorldPosition(S.tmp);
          if (gp.z - GLOBE[2] < 1.2) continue;
          K.pin(g, lab[h.id][0], gp, h.id === 'yz' ? 120 : 90, { alpha: win(t, HEARTH_T[h.id] + 0.3, h.id === 'yz' ? 10.0 : HEARTH_T[h.id] + 3.2, 0.5), size: h.id === 'yz' ? 38 : 30, border: lab[h.id][1], dx: h.id === 'ng' ? -60 : 0 });
        }
        K.chip(g, 'nhiều nơi cùng biết trồng trọt', 960, 790, { size: 36, icon: '🌍', alpha: win(t, 0.6, 9.6, 0.7), border: '#ffd27a' });
      }
      K.dip(g, t < CUT5 ? g.p(t, CUT5 - 0.9, CUT5 - 0.05) : 1 - g.p(t, CUT5 + 0.05, CUT5 + 1.0));
      if (!gl && T3) {
        K.pin(g, 'ruộng lúa', W(PADDY, -6, 0.4, -9), 160, { alpha: win(t, CUT5 + 0.6, 17, 0.8), size: 34, border: '#9ad06a' });
        K.pin(g, 'sông Dương Tử (Trung Quốc)', W(PADDY, 0, 0.4, -22), 200, { alpha: win(t, CUT5 + 0.8, CUE[4][3] + 0.5, 0.8), size: 28, border: '#ffd27a' });
      }
      K.photoCard(g, 'bowl', 1500, 340, 500, { rot: 0.02, caption: 'bát gốm có hạt lúa · Hà Mỗ Độ (Trung Quốc)', alpha: win(t, CUT5 + 1.2, 16.6, 0.7) });
    }
  },
};

// ---------------------------------------------------------------------------------------
// 2D helpers (overlay)
// ---------------------------------------------------------------------------------------
function L_motes(g, seed, color, n, a) { K.motes(g, seed, color, n, a); }

/** Small stylised map of the Fertile Crescent (a warm arc over the Levant, Mesopotamia and Iran's foothills). */
function crescent(g, cx, cy, a) {
  const c = g.ctx;
  c.save();
  c.globalAlpha = a;
  c.fillStyle = 'rgba(8,12,24,0.82)'; c.strokeStyle = '#ffd27a'; c.lineWidth = 2.5;
  const w = 300, h = 200;
  c.beginPath(); c.roundRect(cx - w / 2, cy - h / 2, w, h, 16); c.fill(); c.stroke();
  // land blob (West Asia): very rough outline
  c.fillStyle = '#6a6a4a';
  c.beginPath();
  [[-120, 40], [-110, -10], [-80, -40], [-30, -60], [30, -70], [90, -50], [130, -10], [120, 40], [80, 70], [20, 80], [-40, 70], [-90, 80]].forEach(([x, y], i) => (i ? c.lineTo(cx + x, cy + y) : c.moveTo(cx + x, cy + y)));
  c.closePath(); c.fill();
  // seas
  c.fillStyle = '#2a5478';
  c.beginPath(); c.ellipse(cx - 100, cy + 55, 38, 26, 0.3, 0, TAU); c.fill();
  c.beginPath(); c.ellipse(cx + 95, cy + 58, 30, 20, -0.4, 0, TAU); c.fill();
  // the crescent: Nile delta -> Levant -> up -> down the two rivers
  c.strokeStyle = '#ffcf6a'; c.lineWidth = 12; c.lineCap = 'round';
  c.shadowColor = '#ffb040'; c.shadowBlur = 16;
  c.beginPath(); c.moveTo(cx - 96, cy + 22); c.quadraticCurveTo(cx - 92, cy - 38, cx - 32, cy - 44); c.quadraticCurveTo(cx + 40, cy - 52, cx + 74, cy - 8); c.quadraticCurveTo(cx + 92, cy + 22, cx + 84, cy + 46); c.stroke();
  c.restore();
}
