/**
 * scenes/c08/s03.js — c08s03 "Kim tự tháp Ai Cập" (three.js, mode '3d', chapter 8, people rule "A+B").
 *
 * Role:      intro: dawn over a calm, low Nile; b1 time-lapse of the yearly flood (the river rises over the
 *            basins, the village mounds stay dry, the water falls and leaves dark silt, then green crops
 *            sprout): a glTF family watches from a mound, two carry water jars, a rounded farmer ploughs
 *            behind two rounded oxen and another sows (real photo card: the Nile today); b2 golden hour
 *            at the Giza building site: courses of a pyramid rise in stepped time-lapse, four rounded
 *            people pull a sled with a block while one pours water on the sand ahead, glTF workers climb
 *            a ramp with baskets or rest in the shade, a barge with two rowers glides on a canal, then the
 *            finished white-cased pyramid shines (wow-fact, real photo card: Giza today); b3 the workers'
 *            town at evening: baker at a quern and oven, ten glTF diners at a long table, a team walks
 *            home waving, a healer wraps a linen strip round a forearm; b4 a real photo of a carved temple
 *            wall (tracking shot) with hieroglyph picture strip, then a scribe court (cross-legged scribe,
 *            papyrus maker, pupils) and a name cartouche drawn around the glyph column; b5 a museum vitrine:
 *            the Rosetta Stone as a real framed photo card, its three bands lighting one by one, a name
 *            matched between bands, a scholar seen from behind; b6 engine recap montage.
 * People:    A = glTF characters (stock clips) for crowds, diners, watchers, carriers; B = rounded people for
 *            era actions (plough, sow, pull a sled, pour, row, grind, heal, write cross-legged, lay papyrus,
 *            read). No flat or boxy figures; everyone stands / sits on a surface (hf per set, ramp surface,
 *            benches, deck, floor).
 * Inputs:    3D scene contract (js/core/three3d.js header); kit js/fx3d (K); helpers ./_lib_a.js;
 *            content/narration/c08.json. CUE = sentence starts (s). Images: nile_today, giza_pyramids (2D
 *            cards), hieroglyphs (wall photo texture), rosetta_stone (3D framed card).
 * Outputs:   default export scene module.
 * Invariants: render3d / render pure in (b, t); render3d resets every property it animates and never creates
 *            or disposes objects; crafts step at 12 fps; labels at y <= ~850. Child safety: no weapon,
 *            nobody behind or under a moving sled or block, no overseer with a stick, no wound (the healer
 *            wraps a clean linen strip), no mummies or burials, no soldiers, no war reliefs.
 * Failure:   without WebGL the engine shows its friendly 2D frame; render() tolerates g.three = null.
 */
import * as C from './_lib_a.js';

const { K, TAU, clamp, lerp, seg, sseg, smooth, win, step } = C;

const DUR = [21, 24, 20, 24, 25, 22];
const CUE = [[0.3, 4.8, 12.0, 16.7], [0.3, 7.7, 12.6, 14.0, 17.2], [0.3, 5.2, 9.5, 14.7], [0.3, 5.0, 9.7, 13.2, 19.1], [0.3, 4.5, 8.2, 14.0, 22.2]];

const NILE = [0, 0, 0], GIZA = [600, 0, 0], TOWN = [0, 0, 600], TEMPLE = [-600, 0, 0], COURT = [-600, 0, 300], MUSE = [0, 0, -600];
const add = (A, x, y, z) => [A[0] + x, A[1] + y, A[2] + z];
const W = (A, x, y, z) => ({ x: A[0] + x, y, z: A[2] + z });
const walkX = (t, a, t0, v, b) => a + Math.sign(b - a) * clamp((t - t0) * v, 0, Math.abs(b - a));
const isWalking = (t, a, t0, v, b) => t > t0 && (t - t0) * v < Math.abs(b - a);
const faceXZ = C.faceXZ;
const CUT4 = 18.6;            // b4: scribe court -> back to the wall (cartouche)

// ---------------------------------------------------------------------------------------
// the Nile valley (flood time-lapse) — pure height / colour / water level
// ---------------------------------------------------------------------------------------
const rz = (x) => 6 * Math.sin(x / 40);
const MOUNDS = [[-18, 16, 1.5], [24, -18, 1.3], [-44, -22, 1.4]];
function nHF(x, z) {
  const d = z - rz(x), ad = Math.abs(d);
  let y = ad < 6.5 ? lerp(-1.4, 0.0, smooth(ad / 6.5)) : 0.12 + 0.1 * K.vnoise(x / 6, z / 6);
  for (const [mx, mz, mh] of MOUNDS) y += mh * Math.exp(-((x - mx) ** 2 + (z - mz) ** 2) / 60);
  if (d < -24) y += smooth((-d - 24) / 14) * (2.0 + 2.2 * K.vnoise(x / 14, z / 14));
  else if (d > 48) y += smooth((d - 48) / 16) * (1.5 + 1.5 * K.vnoise(x / 14, z / 14));
  return y;
}
function nCol(x, z, y) {
  const ad = Math.abs(z - rz(x));
  const n = 0.06 * (K.vnoise(x / 4, z / 4) - 0.5);
  if (ad < 7) return [0.42 + n, 0.36 + n, 0.24];
  if (ad > 27) return [0.86 + n, 0.72 + n, 0.46];
  if (y > 0.7) return [0.7 + n, 0.58 + n, 0.38];
  return [0.52 + n, 0.54 + n, 0.3];
}
function nSilt(x, z, y) {
  const ad = Math.abs(z - rz(x));
  if (ad > 6.5 && ad < 27 && y < 0.7) return [0.36, 0.26, 0.16];
  return nCol(x, z, y);
}
/** Nile level (m): low, rises over the basins, falls and leaves silt. Pure. */
function nileY(b, t) {
  if (b < 0) return -0.5;
  if (b > 0) return -0.45;
  return K.levelAt([{ t: 0, y: -0.5 }, { t: 4.8, y: -0.5 }, { t: 8.4, y: 0.5 }, { t: 9.8, y: 0.5 }, { t: 12.6, y: -0.45 }, { t: 30, y: -0.45 }], t);
}
const siltK = (b, t) => (b < 0 ? 0 : b === 0 ? sseg(t, 10.4, 13.4) : 1);
const growK = (b, t) => (b === 0 ? sseg(t, 15.5, 21) : 0);
const PLOW = { z: 11.6, x0: -4, x1: 8, t0: 13.0, v: 0.62 };
const plowX = (t) => walkX(t, PLOW.x0, PLOW.t0, PLOW.v, PLOW.x1);

// ---------------------------------------------------------------------------------------
// Giza building site
// ---------------------------------------------------------------------------------------
const PYR = { x: 0, z: -46, base: 44, n: 16, ch: 1.55 };
const GY = 3.0;                                   // plateau height
function gHF(x, z) {
  let y = GY + 0.18 * K.vnoise(x / 8, z / 8);
  if (z > 20) y = lerp(y, 0.1, smooth((z - 20) / 14));
  if (z < -90) y += smooth((-z - 90) / 30) * 4;
  if (Math.abs(x) > 90) y += smooth((Math.abs(x) - 90) / 40) * 3;
  return y;
}
const gCol = (x, z, y) => { const n = 0.05 * (K.vnoise(x / 5, z / 5) - 0.5); return y < 1 ? [0.5 + n, 0.46 + n, 0.3] : [0.88 + n, 0.78 + n, 0.55]; };
const courses = (b, t) => Math.min(PYR.n, 4 + Math.floor(Math.max(0, t) / 0.55));
const finished = (t) => seg(t, 12.2, 14.2);
const SLED = { z: -4, x0: -30, v: 0.52 };
const sledX = (t) => SLED.x0 + SLED.v * Math.min(t, 24);
const ROPE_LEN = 6.2;
const PULLERS = [[2.4, -0.42], [4.1, -0.42], [2.9, 0.42], [4.6, 0.42]];
const RAMP = { x0: 14.5, x1: 56, z: -34, y1: 10 };
const rampY = (x) => GY + clamp((RAMP.x1 - x) / (RAMP.x1 - RAMP.x0), 0, 1) * RAMP.y1;
const bargeX = (t) => -52 + 1.9 * Math.min(t, 12);

// ---------------------------------------------------------------------------------------
// palettes and cameras
// ---------------------------------------------------------------------------------------
const pal = (name, o = {}) => ({ ...K.preset(name), ...o });
const PAL = {
  dawn: pal('dawn', { top: '#3a4a7a', mid: '#f0b080', fog: '#c8a888', density: 0.0065, keyI: 1.7, hemiI: 1.2, sunDir: [0.6, 0.18, 0.7], sunAmt: 0.5, exposure: 1.05 }),
  day: pal('day', { mid: '#f0d8a8', fog: '#d8bf98', density: 0.005, keyI: 2.6, hemiI: 1.3, sunDir: [0.55, 0.5, 0.65], sunAmt: 0.4 }),
  gold: pal('golden', { top: '#34406e', mid: '#f4b070', fog: '#d8a880', density: 0.0045, keyI: 2.8, hemiI: 1.25, sunDir: [0.8, 0.22, 0.6], exposure: 1.05 }),
  eve: pal('dusk', { top: '#3a4478', mid: '#f0a878', fog: '#a88a72', density: 0.006, key: '#ffc890', keyI: 2.4, hemiI: 1.5, sunDir: [0.85, 0.2, 0.5], sunAmt: 0.5, exposure: 1.2 }),
  bright: pal('day', { mid: '#f4dcb0', fog: '#e0c8a0', density: 0.004, keyI: 2.8, hemiI: 1.35, sunDir: [-0.3, 0.55, 0.75], sunAmt: 0.3 }),
  museum: pal('museum', { exposure: 1.45, hemiI: 1.1, keyI: 3.2, key: '#d8e4ff', sunDir: [0.3, 0.55, 0.8] }),
};
const cam = (A, keys) => (t) => K.camAt(keys.map((q) => ({ t: q.t, p: add(A, ...q.p), l: add(A, ...q.l), f: q.f ?? 44 })), t);
const CAM = {
  intro: cam(NILE, [{ t: 0, p: [-40, 3.4, 27], l: [-6, 0.2, 6], f: 46 }, { t: 4, p: [-39, 3.5, 27], l: [-6, 0.2, 6], f: 46 }]),
  nile: cam(NILE, [{ t: 0, p: [-40, 3.4, 27], l: [-6, 0.2, 6], f: 46 }, { t: 4.6, p: [-32, 3.8, 29], l: [-12, 0.5, 8], f: 46 }, { t: 8.2, p: [-12, 4.6, 33], l: [-18, 1.4, 14], f: 44 }, { t: 12.6, p: [-12, 4.6, 33], l: [-16, 1.2, 14], f: 44 }, { t: 14.0, p: [-5, 2.9, 20.5], l: [-1, 0.4, 11.6], f: 46 }, { t: 21, p: [-2, 2.8, 20], l: [2, 0.4, 11.6], f: 46 }]),
  giza: cam(GIZA, [{ t: 0, p: [-42, 11, 44], l: [-8, 8, -36], f: 44 }, { t: 7.2, p: [-34, 9, 30], l: [-14, 6, -20], f: 44 }, { t: 9.0, p: [-22, 5.2, 13], l: [-18, 3.9, -5], f: 44 }, { t: 14.0, p: [-24, 5.0, 11], l: [-17, 4.0, -5], f: 44 }, { t: 15.6, p: [-42, 12, 40], l: [-4, 11, -40], f: 44 }, { t: 24, p: [-46, 14, 44], l: [-4, 11, -40], f: 44 }]),
  town: cam(TOWN, [{ t: 0, p: [-13, 4.4, 17], l: [0, 1.0, 0], f: 44 }, { t: 9, p: [-4, 2.9, 9.5], l: [0, 1.0, -0.5], f: 44 }, { t: 14.7, p: [4.5, 2.6, 10], l: [2, 1.0, 1], f: 44 }, { t: 20, p: [6, 2.4, 9], l: [3, 1.0, 0], f: 44 }]),
  wall: cam(TEMPLE, [{ t: 0, p: [-3.5, 2.4, 6.2], l: [-2.0, 3.0, -6], f: 44 }, { t: 7.2, p: [3.5, 2.6, 6.2], l: [2.0, 3.2, -6], f: 44 }]),
  wall2: cam(TEMPLE, [{ t: CUT4, p: [0, 3.8, 5.2], l: [2.2, 5.3, -6], f: 44 }, { t: 25, p: [1.2, 3.9, 4.6], l: [2.2, 5.6, -6], f: 44 }]),
  court: cam(COURT, [{ t: 7.2, p: [-3.6, 2.6, 8.4], l: [0, 0.8, 0], f: 44 }, { t: 18.6, p: [2.8, 2.4, 7.6], l: [0.4, 0.8, 0], f: 44 }]),
  muse: (t) => { const a = lerp(-0.6, 0.45, sseg(t, 0, 24)); return { p: [MUSE[0] + 0.9 + Math.sin(a) * 6.4, 2.1, MUSE[2] + Math.cos(a) * 6.4], l: [MUSE[0] + 0.7, 2.0, MUSE[2]], f: 40 }; },
};
const CUT_W = 7.2;           // b4: wall -> court
function camFor(b, t) {
  if (b < 0) return CAM.intro(t);
  if (b === 0) return CAM.nile(t);
  if (b === 1) return CAM.giza(t);
  if (b === 2) return CAM.town(t);
  if (b === 3) return t < CUT_W ? CAM.wall(t) : t < CUT4 ? CAM.court(t) : CAM.wall2(t);
  if (b === 4) return CAM.muse(t);
  return CAM.nile(0);
}
const setOf = (b, t) => (b <= 0 ? 'nile' : b === 1 ? 'giza' : b === 2 ? 'town' : b === 3 ? (t < CUT_W || t >= CUT4 ? 'temple' : 'court') : b === 4 ? 'muse' : 'nile');

// ---------------------------------------------------------------------------------------
// builders
// ---------------------------------------------------------------------------------------
const brick = (T, c) => K.mat(T, c, { flat: false });
function mudHouse(T, x, z, hf, w, d, h, rot = 0) {
  const g = K.house(T, { roof: 'flat', w, d, h, wall: '#b08a5a', roofColor: '#9a7a4c', door: true });
  g.position.set(x, hf(x, z), z); g.rotation.y = rot;
  return g;
}
function plough(T) {
  const { THREE } = T;
  const g = new THREE.Group();
  const wood = brick(T, '#7a5232');
  const beam = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.07, 0.07), wood); beam.position.set(1.4, 0.55, 0); g.add(beam);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.1), wood); body.position.set(-0.3, 0.35, 0); body.rotation.z = -0.3; g.add(body);
  const share = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.14), brick(T, '#5a5248')); share.position.set(-0.02, 0.06, 0); share.rotation.z = -0.3; g.add(share);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.05, 0.05), wood); handle.position.set(-0.6, 0.8, 0); handle.rotation.z = 0.7; g.add(handle);
  const yoke = new THREE.Mesh(T.track(new THREE.CylinderGeometry(0.04, 0.04, 1.5, 6)), wood); yoke.rotation.x = Math.PI / 2; yoke.position.set(3.1, 1.05, 0); g.add(yoke);
  g.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  return g;
}

function buildNile(T, S) {
  const { THREE } = T;
  const G = new THREE.Group();
  const q = T.quality < 0.75;
  const nx = q ? 72 : 110, nz = q ? 52 : 80;
  G.add(K.terrain(T, { w: 320, d: 200, nx, nz, hf: nHF, col: nCol, x: 0, z: -10 }));
  const silt = K.terrain(T, { w: 320, d: 200, nx, nz, hf: (x, z) => nHF(x, z) + 0.04, col: nSilt, x: 0, z: -10 });
  silt.material.transparent = true; silt.material.depthWrite = false; silt.renderOrder = 1; silt.material.polygonOffset = true; silt.material.polygonOffsetFactor = -1;
  G.add(silt); S.silt = silt;
  S.nile = K.waterPlane(T, { w: 340, d: 220, color: '#6a7e72', repeat: [50, 30] });
  S.nile.position.z = -10;
  G.add(S.nile);
  // far hills and a pyramid silhouette far away
  G.add(K.mountains(T, { seed: 'c08s03-hills', n: 10, x0: -120, dx: 26, z: -100, depth: 20, h: [5, 12], r: [14, 24], color: '#c8a870' }));
  // palms + village houses on the mounds
  [[-25, 8], [-13, 7], [-8, 9], [-21, 6], [26, -14], [20, -22], [-48, -18], [-40, -26], [8, 6], [14, 5]].forEach(([x, z], i) => { const p = K.tree(T, { kind: 'palm', h: 4.6 + (i % 3) * 0.6, color: '#4e7a32', trunk: '#7a5a3a' }); p.position.set(x, nHF(x, z), z); G.add(p); });
  [[-21, 13.5, 3.4, 2.6, 2.0, 0.1], [-14.5, 12.6, 3.0, 2.4, 1.9, -0.2], [-18.5, 19.5, 3.6, 2.6, 2.1, 0.0], [-13.5, 18.2, 2.8, 2.4, 1.8, 0.3], [24, -16, 3.2, 2.6, 2.0, 0.1], [-44, -21, 3.2, 2.6, 2.0, 0.2]].forEach(([x, z, w, d, h, r]) => G.add(mudHouse(T, x, z, nHF, w, d, h, r)));
  // crops (stalks that grow after the silt appears)
  const nC = q ? 380 : 700;
  const stalkG = T.track(new THREE.CylinderGeometry(0.006, 0.01, 1, 4)); stalkG.translate(0, 0.5, 0);
  S.cropM = new THREE.MeshStandardMaterial({ color: '#5f9a3a', roughness: 1 }); T.track(S.cropM);
  S.crops = new THREE.InstancedMesh(stalkG, S.cropM, nC);
  S.cropPts = [];
  const rc = T.rng('c08s03-crops');
  for (let i = 0; i < nC; i++) {
    const x = lerp(-8, 22, rc()), z = lerp(7.5, 24, rc());
    S.cropPts.push([x, z, 0.35 + 0.35 * rc()]);
  }
  S.crops.frustumCulled = false; G.add(S.crops);
  // people: A family on the mound + jar carriers, B plough team
  S.fam = [['casual', 0], ['worker', 1], ['kid', 2]].map(([m, i]) => { const p = C.personA(T, m, 'linen', i, m === 'kid' ? { height: 1.12 } : {}); G.add(p); return { p, blob: C.blob(T, G, 0.38) }; });
  S.jars = [0, 1].map((i) => { const p = C.personA(T, i ? 'casual' : 'worker', 'linen', 3 + i); G.add(p); const j = C.jarProp(T, 0.4, '#b0683a'); G.add(j); return { p, j, blob: C.blob(T, G, 0.38) }; });
  S.farmer = C.personB(T, 'linen', 0, { outline: true }); G.add(S.farmer);
  S.sower = C.personB(T, 'linen', 1, { outline: true }); G.add(S.sower);
  S.seedBag = C.sackProp(T, 0.18);
  S.oxen = [0, 1].map((i) => { const a = C.animal(T, 'ox', { scale: 0.9, color: i ? '#8a5a38' : '#5a3e28' }); G.add(a); a.userData.blob = C.blob(T, G, 0.9); return a; });
  S.plough = plough(T); G.add(S.plough);
  S.seeds = new THREE.InstancedMesh(T.track(new THREE.SphereGeometry(0.04, 6, 5)), K.mat(T, '#caa05a', { flat: false }), 12);
  S.seeds.frustumCulled = false; G.add(S.seeds);
  S.fBlobs = [C.blob(T, G, 0.4), C.blob(T, G, 0.4)];
  return G;
}

function buildGiza(T, S) {
  const { THREE } = T;
  const G = new THREE.Group();
  const q = T.quality < 0.75;
  G.add(K.terrain(T, { w: 300, d: 240, nx: q ? 64 : 100, nz: q ? 52 : 84, hf: gHF, col: gCol, x: 0, z: -40 }));
  // pyramid: stepped courses (instanced boxes) + finished casing cone that fades in
  const cg = T.track(new THREE.BoxGeometry(1, 1, 1)); cg.translate(0, 0.5, 0);
  S.stepM = new THREE.MeshStandardMaterial({ color: '#d2b47c', roughness: 1, flatShading: true }); T.track(S.stepM);
  S.steps = new THREE.InstancedMesh(cg, S.stepM, PYR.n);
  S.steps.castShadow = true; S.steps.receiveShadow = true; S.steps.frustumCulled = false;
  G.add(S.steps);
  const apex = PYR.n * PYR.ch;
  S.capM = new THREE.MeshStandardMaterial({ color: '#f4ead0', roughness: 0.8, flatShading: true, transparent: true, opacity: 0 }); T.track(S.capM);
  S.cone = new THREE.Mesh(T.track(new THREE.ConeGeometry(PYR.base * 0.5 * 1.414 * 0.985, apex, 4, 1)), S.capM);
  S.cone.rotation.y = Math.PI / 4; S.cone.position.set(PYR.x, GY + apex / 2, PYR.z); S.cone.castShadow = true;
  G.add(S.cone);
  S.apexGlow = T.glow('#fff0c0', 7, 0); S.apexGlow.position.set(PYR.x, GY + apex + 1, PYR.z); G.add(S.apexGlow);
  // two far pyramids (finished) and the Sphinx is NOT drawn
  [[-70, -90, 34], [60, -100, 26]].forEach(([x, z, s]) => { const m = new THREE.Mesh(new THREE.ConeGeometry(s * 0.72, s * 0.64, 4, 1), K.mat(T, '#e8d4a4')); m.rotation.y = Math.PI / 4; m.position.set(x, gHF(x, z) + s * 0.32, z); G.add(m); });
  // mud-brick ramp on the east side + quarry blocks in the foreground
  const rsh = new THREE.Shape(); rsh.moveTo(0, 0); rsh.lineTo(RAMP.x1 - RAMP.x0, 0); rsh.lineTo(0, RAMP.y1); rsh.closePath();
  const rgeo = T.track(new THREE.ExtrudeGeometry(rsh, { depth: 5.2, bevelEnabled: false }));
  rgeo.translate(0, 0, -2.6);
  const ramp = new THREE.Mesh(rgeo, brick(T, '#b8946a'));
  ramp.position.set(RAMP.x0, GY, RAMP.z);
  ramp.castShadow = ramp.receiveShadow = true; G.add(ramp);
  const rs = T.rng('c08s03-blocks');
  for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.4 + rs() * 0.6, 1.0, 1.2 + rs() * 0.5), K.mat(T, '#d8c08a', { flat: true })); b.position.set(-44 + rs() * 8, GY + 0.5, -14 + rs() * 12); b.rotation.y = rs() * 3; b.castShadow = true; G.add(b); }
  // canal + harbour
  const cpts = []; for (let x = -90; x <= 90; x += 10) cpts.push([x, 31]);
  S.canal = C.ribbon(T, cpts, 7, { y: 0.15, color: '#6a8c92', repeat: 0.2 });
  G.add(S.canal);
  S.barge = K.boat(T, { length: 7.2, beam: 1.7, depth: 0.5, color: '#7a5c38' });
  G.add(S.barge);
  const bblk = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.1, 1.1), K.mat(T, '#d8c08a')); bblk.position.set(1.2, 0.55, 0); S.barge.add(bblk);
  S.rowers = [0, 1].map((i) => { const p = C.personB(T, 'linen', 2 + i, { outline: false }); G.add(p); return p; });
  // sled with a block + ropes
  S.sled = new THREE.Group();
  const wood = brick(T, '#7a5232');
  for (const z of [-0.45, 0.45]) { const run = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.14, 0.16), wood); run.position.set(0, 0.2, z); run.castShadow = true; S.sled.add(run); }
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 1.1), wood); deck.position.y = 0.3; S.sled.add(deck);
  const blk = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.05, 1.05), K.mat(T, '#e0c890')); blk.position.y = 0.87; blk.castShadow = true; S.sled.add(blk);
  const rope = brick(T, '#b89a64');
  for (const z of [-0.42, 0.42]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, ROPE_LEN, 6), rope); r.rotation.z = Math.PI / 2 - Math.atan2(0.4, ROPE_LEN); r.position.set(1.5 + ROPE_LEN / 2, 0.55, z); S.sled.add(r); }
  G.add(S.sled);
  S.wet = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#8a7048', roughness: 1, transparent: true, opacity: 0.85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  T.track(S.wet.material);
  S.wet.rotation.x = -Math.PI / 2; G.add(S.wet);
  // people
  S.pullers = PULLERS.map((_, i) => { const p = C.personB(T, 'linen', i, { outline: false }); G.add(p); return p; });
  S.pourer = C.personB(T, 'linen', 4); G.add(S.pourer);
  S.jarG = new THREE.Group(); S.jarG.rotation.order = 'YXZ'; const jj = C.jarProp(T, 0.38, '#b0683a'); jj.position.y = -0.2; S.jarG.add(jj); G.add(S.jarG);
  S.ramp = [];
  for (let i = 0; i < 8; i++) {
    const p = C.personA(T, ['worker', 'casual', 'robe', 'worker'][i % 4], 'linen', 5 + i);
    G.add(p);
    const up = i < 5;
    const bsk = up ? C.basketProp(T, 0.2, '#d8c070') : null; if (bsk) G.add(bsk);
    S.ramp.push({ p, up, bsk, x0: up ? 54 - 3.8 * i : 18 + 3.8 * (i - 5), z: RAMP.z + (i % 2 ? 0.8 : -0.8) });
  }
  S.rest = [['casual', 0], ['worker', 1], ['kid', 2]].map(([m, i]) => { const p = C.personA(T, m, 'linen', 12 + i, m === 'kid' ? { height: 1.12 } : {}); G.add(p); return p; });
  // shade awning for the resting workers
  const aw = new THREE.Group(); aw.position.set(-8, GY, 14);
  const cloth = new THREE.Mesh(new THREE.BoxGeometry(5, 0.06, 3.4), K.mat(T, '#e8dcc0', { flat: false })); cloth.position.y = 2.4; aw.add(cloth);
  for (const [x, z] of [[-2.3, -1.5], [2.3, -1.5], [-2.3, 1.5], [2.3, 1.5]]) { const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 5), brick(T, '#6a4a2c')); pl.position.set(x, 1.2, z); aw.add(pl); }
  G.add(aw);
  S.gBlobs = [...Array(16)].map(() => C.blob(T, G, 0.38));
  S.crowd = C.crowd(T, 14, { colors: ['#e8dcc0', '#d8c8a0', '#c8b890'], skin: '#a8683c' });
  G.add(S.crowd);
  return G;
}

function buildTown(T, S) {
  const { THREE } = T;
  const G = new THREE.Group();
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(120, 90), new THREE.MeshStandardMaterial({ color: '#c8aa72', roughness: 1 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; G.add(fl); T.track(fl.material);
  // long houses (flat roofs) behind
  for (let i = 0; i < 4; i++) { const h = K.house(T, { roof: 'flat', w: 9, d: 3.4, h: 2.4, wall: ['#cfa878', '#c29c6e'][i % 2], roofColor: '#b89868', door: true }); h.position.set(-14 + i * 10.5, 0, -9); G.add(h); }
  for (let i = 0; i < 3; i++) { const h = K.house(T, { roof: 'flat', w: 7, d: 3.0, h: 2.2, wall: '#b08a5a', roofColor: '#9a7a4c', door: true }); h.position.set(-20 - i * 8, 0, 2 + i * 6); h.rotation.y = 1.5; G.add(h); }
  // bakery: three domed ovens (fire glows only inside the mouths)
  S.ovens = [0, 1, 2].map((i) => {
    const o = new THREE.Group(); o.position.set(-8.6 + i * 2.2, 0, -3.6);
    const dome = new THREE.Mesh(T.track(new THREE.SphereGeometry(0.9, 14, 10, 0, TAU, 0, Math.PI / 2)), brick(T, '#a47c50')); dome.castShadow = true; o.add(dome);
    const mouth = new THREE.Mesh(T.track(new THREE.PlaneGeometry(0.5, 0.45)), K.mat(T, '#1a0e06')); mouth.position.set(0, 0.28, 0.86); mouth.rotation.x = -0.15; o.add(mouth);
    const glow = T.glow('#ff8a30', 0.9, 0); glow.position.set(0, 0.28, 0.7); o.add(glow);
    G.add(o); return { o, glow };
  });
  // quern + bread moulds
  const qs = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.14, 0.42), K.mat(T, '#8a8478', { flat: false })); qs.position.set(-9.4, 0.07, -0.6); G.add(qs);
  S.rub = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.2), K.mat(T, '#6a665c', { flat: false })); S.rub.position.set(-9.4, 0.17, -0.6); G.add(S.rub);
  S.moulds = [0, 1, 2, 3].map((i) => { const m = new THREE.Mesh(T.track(new THREE.ConeGeometry(0.1, 0.16, 8)), K.mat(T, '#b0683a', { flat: false })); G.add(m); return m; });
  // the long table with benches and bread
  const tbl = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.1, 1.3), brick(T, '#8a6a44')); tbl.position.set(2.4, 0.78, 0); tbl.castShadow = true; G.add(tbl);
  for (const x of [-1.2, 2.4, 6.0]) for (const z of [-0.5, 0.5]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.78, 0.12), brick(T, '#6a4a2c')); l.position.set(x, 0.39, z); G.add(l); }
  for (const z of [-1.2, 1.2]) { const b = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.12, 0.45), brick(T, '#7a5a38')); b.position.set(2.4, 0.42, z); b.castShadow = true; G.add(b); for (const x of [-1.2, 2.4, 6.0]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.4, 0.1), brick(T, '#6a4a2c')); l.position.set(x, 0.2, z); G.add(l); } }
  const pd = T.track(new THREE.CylinderGeometry(0.17, 0.15, 0.03, 12));
  S.plates = new THREE.InstancedMesh(pd, K.mat(T, '#d8b070', { flat: false }), 10);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < 10; i++) { m4.makeTranslation(-0.6 + (i % 5) * 1.5, 0.85, (i < 5 ? -0.35 : 0.35)); S.plates.setMatrixAt(i, m4); }
  G.add(S.plates);
  // diners (A), baker + healer + patient (B), walking-home team (A)
  S.diners = [...Array(10)].map((_, i) => { const p = C.personA(T, ['worker', 'casual', 'worker', 'casual', 'robe'][i % 5], 'linen', i); G.add(p); return { p, blob: C.blob(T, G, 0.34) }; });
  S.baker = C.personB(T, 'linen', 1, { outline: true }); G.add(S.baker);
  S.healer = C.personB(T, 'linen', 2, { outline: true }); G.add(S.healer);
  S.patient = C.personB(T, 'linen', 3, { outline: true }); G.add(S.patient);
  S.linen = new THREE.Mesh(T.track(new THREE.CylinderGeometry(0.05, 0.05, 0.16, 10)), K.mat(T, '#f6f0e0', { flat: false })); G.add(S.linen);
  S.team = [0, 1, 2, 3].map((i) => { const p = C.personA(T, ['worker', 'casual', 'worker', 'casual'][i], 'linen', 12 + i); G.add(p); return { p, blob: C.blob(T, G, 0.34) }; });
  S.tBlobs = [C.blob(T, G, 0.4), C.blob(T, G, 0.4), C.blob(T, G, 0.4)];
  return G;
}

function buildTemple(T, S) {
  const { THREE } = T;
  const G = new THREE.Group();
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.MeshStandardMaterial({ color: '#d4bc8a', roughness: 1 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; G.add(fl); T.track(fl.material);
  // the real wall photo, large and lit, with a stone plinth under it
  const back = new THREE.Mesh(new THREE.BoxGeometry(70, 16, 0.6), K.mat(T, '#b89a68', { flat: false })); back.position.set(0, 8, -6.6); G.add(back);
  for (const sx of [-1, 1]) { const sw = new THREE.Mesh(new THREE.BoxGeometry(0.6, 16, 14), K.mat(T, '#b89a68', { flat: false })); sw.position.set(sx * 12, 8, -0.5); G.add(sw); }
  S.wall = K.photoBillboard(T, S, 'wall', { width: 16, anchor: 'bottom', lit: true, transparent: false });
  S.wall.position.set(0, 0, -6.2);
  G.add(S.wall);
  const base = new THREE.Mesh(new THREE.BoxGeometry(16.4, 0.5, 1.2), K.mat(T, '#c8aa78', { flat: false })); base.position.set(0, 0.25, -5.8); G.add(base);
  // name cartouche ring around the glyph column (3 stepped opacity states)
  S.cart = new THREE.Mesh(T.track(new THREE.TorusGeometry(1, 0.045, 8, 56)), new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0, fog: false })); T.track(S.cart.material);
  S.cart.scale.set(1.05, 2.5, 1); S.cart.position.set(2.17, 6.6, -6.1); G.add(S.cart);
  S.cartGlow = T.glow('#ffd27a', 5, 0); S.cartGlow.position.set(2.17, 6.6, -6.0); G.add(S.cartGlow);
  return G;
}

function buildCourt(T, S) {
  const { THREE } = T;
  const G = new THREE.Group();
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), new THREE.MeshStandardMaterial({ color: '#d0b47e', roughness: 1 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; G.add(fl); T.track(fl.material);
  const wl = new THREE.Mesh(new THREE.BoxGeometry(14, 4, 0.5), brick(T, '#c4a672')); wl.position.set(0, 2, -4); G.add(wl);
  // pond + papyrus plants (instanced stems and umbels)
  const pond = C.ribbon(T, [[-9, -2.6], [-3, -2.8], [4, -2.6], [9, -2.8]], 3.0, { y: 0.03, color: '#86b4b0', emissive: '#16322c', repeat: 0.3 });
  G.add(pond); S.pond = pond;
  const stemG = T.track(new THREE.CylinderGeometry(0.02, 0.03, 1, 5)); stemG.translate(0, 0.5, 0);
  const topG = T.track(new THREE.SphereGeometry(0.16, 8, 6));
  S.pap = new THREE.InstancedMesh(stemG, K.mat(T, '#6a9a3c', { flat: false }), 16);
  S.papTop = new THREE.InstancedMesh(topG, K.mat(T, '#7aaa4a', { flat: false }), 16);
  const m4 = new THREE.Matrix4(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), q4 = new THREE.Quaternion();
  const rp = T.rng('c08s03-pap');
  for (let i = 0; i < 16; i++) {
    const x = -8 + rp() * 16, z = -1.4 - rp() * 1.0, h = 1.6 + rp() * 0.9;
    v3.set(x, 0, z); s3.set(1, h, 1); m4.compose(v3, q4.identity(), s3); S.pap.setMatrixAt(i, m4);
    v3.set(x, h, z); s3.set(1, 0.7, 1); m4.compose(v3, q4.identity(), s3); S.papTop.setMatrixAt(i, m4);
  }
  S.pap.frustumCulled = S.papTop.frustumCulled = false;
  G.add(S.pap, S.papTop);
  // a mat with papyrus strips laid crosswise (appear stepped), the scribe's sheet
  const mat_ = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.02, 1.1), K.mat(T, '#b09060', { flat: false })); mat_.position.set(2.4, 0.01, 1.4); G.add(mat_);
  S.strips = [];
  for (let i = 0; i < 7; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(i < 4 ? 1.3 : 0.12, 0.012, i < 4 ? 0.12 : 0.9), K.mat(T, '#e0d098', { flat: false })); s.position.set(i < 4 ? 2.4 : 1.9 + 0.3 * (i - 4), 0.03 + 0.003 * i, i < 4 ? 1.1 + 0.18 * i : 1.4); G.add(s); S.strips.push(s); }
  S.sheet = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.012, 0.32), K.mat(T, '#ece0b0', { flat: false }));
  S.scribe = C.personB(T, 'linen', 0, { outline: true, wrap: '#e2d4b0' }); G.add(S.scribe);
  S.brush = C.stylusProp(T, 0.2, '#a89a58'); C.hold(S.scribe, 'handR', S.brush, { rot: [0.5, 0, 0] });
  S.maker = C.personB(T, 'linen', 1, { outline: true }); G.add(S.maker);
  S.pupils = [['kid', 0], ['kid', 1]].map(([m, i]) => { const p = C.personA(T, m, 'linen', 4 + i, { height: 1.12 }); G.add(p); const st = new THREE.Mesh(T.track(new THREE.CylinderGeometry(0.2, 0.22, 0.3, 10)), brick(T, '#8a6a44')); st.castShadow = true; G.add(st); return { p, st, blob: C.blob(T, G, 0.3) }; });
  S.pupilB = C.personA(T, 'casual', 'linen', 6, { height: 1.4 }); G.add(S.pupilB);
  S.cBlobs = [C.blob(T, G, 0.4), C.blob(T, G, 0.4), C.blob(T, G, 0.3)];
  return G;
}

function buildMuseum(T, S) {
  const { THREE } = T;
  const G = new THREE.Group();
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ color: '#2a2c38', roughness: 0.6 })); fl.rotation.x = -Math.PI / 2; G.add(fl); T.track(fl.material);
  const pl = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.9, 1.9), new THREE.MeshStandardMaterial({ color: '#5a5c6e', roughness: 0.7 })); pl.position.y = 0.45; pl.castShadow = pl.receiveShadow = true; G.add(pl); T.track(pl.material);
  S.rosetta = K.photoCard3d(T, S, 'rosetta', { width: 1.8, pad: 0.04, anchor: 'bottom', lit: true, border: '#2a2a30' });
  S.rosetta.position.set(0, 0.9, 0);
  G.add(S.rosetta);
  // band overlays (glowing quads) as children of the card; positioned each frame from its bound height
  S.bands = ['#ffd27a', '#c8e0ff', '#ffb0a0'].map((c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false, fog: false })); T.track(m.material); S.rosetta.add(m); return m; });
  S.hiGlow = T.glow('#ffd27a', 0.7, 0); S.rosetta.add(S.hiGlow);
  S.grGlow = T.glow('#ffb0a0', 0.7, 0); S.rosetta.add(S.grGlow);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(2.7, 2.6, 1.8), new THREE.MeshStandardMaterial({ color: '#9ac0e0', transparent: true, opacity: 0.07, roughness: 0.1, depthWrite: false })); glass.position.y = 2.2; G.add(glass); T.track(glass.material);
  S.musLight = new THREE.PointLight('#a8c8ff', 0, 10, 1.6); S.musLight.position.set(1.6, 3.2, 2.4); G.add(S.musLight);
  S.rim = new THREE.PointLight('#8ab0ff', 0, 8, 1.8); S.rim.position.set(-1.8, 2.4, -2.0); G.add(S.rim);
  // desk + lamp + scholar (seen from behind)
  const desk = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.8), brick(T, '#6a4a2c')); desk.position.set(2.6, 0.78, 0.9); desk.castShadow = true; G.add(desk);
  for (const [x, z] of [[2.0, 0.6], [3.2, 0.6], [2.0, 1.2], [3.2, 1.2]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.78, 0.07), brick(T, '#4a3220')); l.position.set(x, 0.39, z); G.add(l); }
  S.stool = new THREE.Mesh(T.track(new THREE.CylinderGeometry(0.22, 0.24, 0.45, 10)), brick(T, '#4a3a2c')); S.stool.position.set(2.6, 0.225, 1.8); G.add(S.stool);
  S.scholar = C.personB(T, 'linen', 2, { bare: false, top: '#5a6a8a', kilt: '#5a6a8a', robe: '#5a6a8a', wrap: null }); G.add(S.scholar);
  S.deskLamp = T.glow('#ffc070', 1.2, 0.7); S.deskLamp.position.set(3.0, 1.05, 0.9); G.add(S.deskLamp);
  return G;
}

// ---------------------------------------------------------------------------------------
// per-frame
// ---------------------------------------------------------------------------------------
function setNile(T, b, t, S) {
  const st = step(t, 12);
  const m4 = S.m4, v3 = S.v3, s3 = S.s3;
  K.setWater(S.nile, nileY(b, t), T.time, { flow: [0.01, 0.0] });
  S.silt.material.opacity = siltK(b, t); S.silt.visible = siltK(b, t) > 0.01;
  // crops sprout (b = 0 only, after the silt)
  const gk = growK(b, t);
  S.crops.count = gk > 0.01 ? S.cropPts.length : 0;
  if (gk > 0.01) {
    S.cropPts.forEach(([x, z, h], i) => {
      const k = smooth(clamp(gk * 1.3 - 0.3 * ((i * 7) % 10) / 10, 0, 1));
      v3.set(x, nHF(x, z), z); s3.set(2.4, Math.max(0.001, h * k), 2.4); m4.compose(v3, S.q4.identity(), s3); S.crops.setMatrixAt(i, m4);
    });
    S.crops.instanceMatrix.needsUpdate = true;
  }
  // family on the mound watches; the child points then waves
  const fp = [[-19.6, 18.2, 0.3], [-17.6, 18.4, -0.2], [-18.6, 19.4, 0.1]];
  S.fam.forEach((d, i) => {
    const [x, z, ry] = fp[i];
    d.p.visible = b >= 0; d.blob.visible = b >= 0;
    d.p.position.set(x, nHF(x, z), z); d.p.rotation.y = ry;
    const flood = t > 4.4 && t < 12.5;
    C.pose(d.p, i === 2 ? (t > 7 && t < 11 ? 'wave' : 'stand') : 'stand', t, { speed: 0.9, phase: i * 0.4 });
    d.blob.position.set(x, nHF(x, z) + 0.03, z);
    void flood;
  });
  S.jars.forEach((d, i) => {
    const x0 = -24 - 1.4 * i, z = 19.4 - 0.7 * i;
    const x = walkX(t, x0, 2.0, 1.1, x0 + 9), walking = isWalking(t, x0, 2.0, 1.1, x0 + 9);
    d.p.position.set(x, nHF(x, z), z); d.p.rotation.y = Math.PI / 2;
    C.pose(d.p, walking ? 'carry' : 'stand', t, { speed: 0.95, phase: i * 0.5 });
    d.j.position.set(x + 0.3, nHF(x, z) + 0.78, z); d.blob.position.set(x, nHF(x, z) + 0.03, z);
    d.p.visible = d.j.visible = d.blob.visible = b >= 0;
  });
  // plough team after the silt
  const px = plowX(t), moving = isWalking(t, PLOW.x0, PLOW.t0, PLOW.v, PLOW.x1);
  const on = b === 0 && t > 12.6;
  S.oxen.forEach((a, i) => {
    const x = px + 3.3, z = PLOW.z + (i ? 0.8 : -0.8);
    a.visible = on; a.userData.blob.visible = on;
    a.position.set(x, nHF(x, z), z); a.rotation.y = Math.PI / 2;
    C.poseAnimal(a, t, { walk: moving ? 0.75 : 0, phase: i * 1.2 });
    a.userData.blob.position.set(x, nHF(x, z) + 0.03, z);
  });
  S.plough.visible = on; S.plough.position.set(px, nHF(px, PLOW.z), PLOW.z);
  S.farmer.visible = on; S.sower.visible = on; S.fBlobs.forEach((x) => { x.visible = on; });
  if (on) {
    const fx = px - 0.9;
    S.farmer.position.set(fx, nHF(fx, PLOW.z), PLOW.z); S.farmer.rotation.y = Math.PI / 2;
    C.poseB(S.farmer, moving ? 'plough' : 'stand', t, { speed: 0.5 });
    const sx = px - 6.5, sz = PLOW.z + 1.0;
    S.sower.position.set(sx, nHF(sx, sz), sz); S.sower.rotation.y = Math.PI / 2;
    C.poseB(S.sower, moving ? 'sow' : 'stand', st, { speed: 0.8 });
    S.fBlobs[0].position.set(fx, nHF(fx, PLOW.z) + 0.03, PLOW.z); S.fBlobs[1].position.set(sx, nHF(sx, sz) + 0.03, sz);
  }
  S.seeds.count = on && moving ? 12 : 0;
  if (on && moving) {
    for (let k = 0; k < 12; k++) {
      const t0 = 14 + 0.6 * k; const u = clamp((st - (t0 % 8 + 6)) / 0.5, 0, 1);
      const sxk = px - 6.5 + 0.6, tx = sxk + 1.2 + 0.3 * (k % 3), tz = PLOW.z + 0.2 + 0.5 * (k % 3);
      const base = (st * 2 + k * 0.7) % 1;
      v3.set(lerp(sxk, tx, base), lerp(1.1, nHF(tx, tz) + 0.08, base) + 0.7 * Math.sin(Math.PI * base), lerp(PLOW.z + 1.0, tz, base));
      s3.set(1, 1, 1); m4.compose(v3, S.q4.identity(), s3); S.seeds.setMatrixAt(k, m4);
      void u;
    }
    S.seeds.instanceMatrix.needsUpdate = true;
  }
}

function setGiza(T, b, t, S) {
  const st = step(t, 12);
  const m4 = S.m4, v3 = S.v3, s3 = S.s3;
  C.flowRibbon(S.canal, T.time, 0.04);
  // pyramid courses
  const nc = courses(b, t), fin = finished(t);
  S.steps.count = nc;
  for (let i = 0; i < PYR.n; i++) {
    const s = PYR.base * (1 - i / (PYR.n + 1));
    v3.set(PYR.x, GY + i * PYR.ch, PYR.z); s3.set(s, PYR.ch, s * 0.92); m4.compose(v3, S.q4.identity(), s3); S.steps.setMatrixAt(i, m4);
  }
  S.steps.instanceMatrix.needsUpdate = true;
  S.stepM.opacity = 1 - sseg(fin, 0.1, 0.9); S.stepM.transparent = S.stepM.opacity < 0.999; S.stepM.visible = S.stepM.opacity > 0.01;
  S.capM.opacity = sseg(fin, 0.1, 0.9); S.cone.visible = S.capM.opacity > 0.01;
  S.apexGlow.material.opacity = 0.9 * win(t, 12.4, 17, 0.8);
  // sled + pullers + water
  const sx = sledX(t), moving = t < 24;
  S.sled.position.set(sx, gHF(sx, SLED.z), SLED.z);
  S.pullers.forEach((p, i) => {
    const [ax, z] = PULLERS[i];
    const x = sx + 1.5 + ax, zz = SLED.z + z + (z < 0 ? -0.2 : 0.2);
    p.position.set(x, gHF(x, zz), zz); p.rotation.set(0, Math.PI / 2, 0);
    C.poseB(p, 'pull', t, { speed: 0.5, phase: i * 0.37, lean: 0.12 });
  });
  const pourOn = t > 7.0;
  S.pourer.visible = pourOn;
  const wx = sx + 11.5;
  S.pourer.position.set(wx, gHF(wx, SLED.z + 1.2), SLED.z + 1.2); S.pourer.rotation.y = Math.PI / 2 + 0.2;
  const pourK = win(t, 8.0, 12.0, 0.6);
  C.poseB(S.pourer, 'pour', t, { pour: 0 });
  S.jarG.visible = pourOn;
  { const ry = S.pourer.rotation.y, py = gHF(wx, SLED.z + 1.2);
    S.jarG.position.set(wx + Math.sin(ry) * 0.5, py + 1.05, SLED.z + 1.2 + Math.cos(ry) * 0.5); S.jarG.rotation.set(1.2 * clamp(pourK * 1.6, 0, 1), ry, 0); }
  const wetLen = clamp((wx - (sx + 5.6)) + 0.2, 0.1, 9);
  S.wet.visible = pourOn; S.wet.scale.set(wetLen, 1.6, 1); S.wet.position.set(sx + 5.6 + wetLen / 2, gHF(sx + 8, SLED.z) + 0.06, SLED.z);
  // ramp workers: up (carrying baskets) and down
  S.ramp.forEach((d, i) => {
    const dir = d.up ? -1 : 1;
    const x1 = d.x0 + dir * 0.9 * 24, x = clamp(d.x0 + dir * 0.9 * Math.min(t, 24), RAMP.x0 + 1, RAMP.x1 - 1);
    const walking = Math.abs(x - d.x0) < 0.9 * 24 - 0.01 && t < 24;
    const y = rampY(x) + 0.0;
    d.p.position.set(x, y, d.z); d.p.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    d.p.rotation.z = 0;
    C.pose(d.p, walking ? (d.up ? 'carry' : 'walk') : 'stand', t, { speed: 0.9, phase: i * 0.33 });
    if (d.bsk) { d.bsk.position.set(x + dir * 0.32, y + 0.95, d.z); }
    void x1;
  });
  // resting workers in the shade
  const rp = [[-9.4, 15.4, 0.5], [-7.4, 15.2, -0.4], [-8.2, 13.5, 0.0]];
  S.rest.forEach((p, i) => { const [x, z, ry] = rp[i]; p.position.set(x, gHF(x, z), z); p.rotation.y = ry; C.pose(p, i === 1 ? 'sit' : 'stand', t, { speed: 0.9, phase: i * 0.4 }); });
  // barge on the canal (two rowers seated on the deck, placed per frame)
  const bx = bargeX(t);
  S.barge.position.set(bx, 0.45, 31); S.barge.rotation.y = 0; S.barge.visible = b === 1 && t < 12.5;
  S.rowers.forEach((r, i) => { r.visible = S.barge.visible; r.position.set(bx - 1.4 + 1.9 * i, 0.5, 31); r.rotation.y = Math.PI / 2; C.poseB(r, 'row', st, { seat: 0.12, speed: 0.5, phase: i * 0.5 }); });
  // far crowd on the pyramid courses
  C.setCrowd(S.crowd, (i) => {
    if (fin > 0.3) return null;
    const c = Math.min(nc, PYR.n) - 1;
    const sz = PYR.base * (1 - c / (PYR.n + 1)) * 0.4;
    const a = (i / 14) * TAU + 0.1 * t * (i % 2 ? 1 : -1);
    return [PYR.x + Math.cos(a) * sz * 0.8, GY + (c + 1) * PYR.ch, PYR.z + Math.sin(a) * sz * 0.7, 0.9, a];
  }, t);
  S.gBlobs.forEach((x) => { x.visible = false; });
}

function setTownS(T, b, t, S) {
  const st = step(t, 12);
  S.ovens.forEach((o, i) => { o.glow.material.opacity = 0.6 + 0.3 * Math.sin(T.time * 8 + i * 2); o.glow.scale.setScalar(0.8 + 0.2 * Math.sin(T.time * 6 + i)); });
  // diners: 5 on each bench, seated; benches at z = +-1.2, seat 0.48
  S.diners.forEach((d, i) => {
    const side = i < 5 ? -1 : 1, k = i % 5;
    const x = -0.4 + k * 1.5, z = side * 1.18;
    d.p.position.set(x, 0, z); d.p.rotation.y = side < 0 ? 0 : Math.PI;
    C.pose(d.p, 'sit', t, {});
    d.blob.position.set(x, 0.03, z);
  });
  // baker kneels at the quern, slides moulds into an oven (hands stay outside the mouth)
  S.baker.position.set(-9.4, 0, -1.3); S.baker.rotation.y = Math.PI;
  C.poseB(S.baker, 'grind', st, { speed: 0.6 });
  S.rub.position.x = -9.4 + 0.12 * Math.sin(st * TAU * 0.6);
  S.moulds.forEach((m, i) => { const k = clamp((t - (1.0 + 2.2 * i)) / 1.6, 0, 1); m.position.set(lerp(-9.2 + 0.2 * i, -8.6 + 2.2 * (i % 3), k), lerp(0.12, 0.45, Math.sin(k * Math.PI * 0.5)), lerp(-1.0, -2.5, k)); m.visible = k < 0.98; });
  // the team walks home and waves (A), the healer wraps a linen strip round a patient's forearm (B)
  S.team.forEach((d, i) => {
    const x0 = 14 + 1.3 * i, z = 7.2 + 0.5 * (i % 2);
    const xe = 0.4 + 1.3 * i, x = walkX(t, x0, 9.6 + 0.3 * i, 1.1, xe), walking = isWalking(t, x0, 9.6 + 0.3 * i, 1.1, xe);
    d.p.position.set(x, 0, z); d.p.rotation.y = walking ? -Math.PI / 2 : -2.2;
    C.pose(d.p, walking ? 'walk' : (t > 14.7 ? 'wave' : 'stand'), t, { speed: 0.9, phase: i * 0.3 });
    d.blob.position.set(x, 0.03, z);
  });
  S.patient.position.set(4.9, 0.0, 4.2); S.patient.rotation.y = -Math.PI / 2 - 0.5;
  C.poseB(S.patient, 'sit', t, { seat: 0.42 });
  S.patient.userData.J.arms[1].sh.rotation.set(-0.9, 0, 0.35); S.patient.userData.J.arms[1].el.rotation.set(-0.5, 0, 0);
  S.healer.position.set(4.1, 0, 5.2); S.healer.rotation.y = -Math.PI / 2 - 0.9;
  C.poseB(S.healer, 'heal', st, { speed: 0.6 });
  S.linen.position.set(4.55, 0.62, 4.45); S.linen.rotation.set(Math.PI / 2, 0, -0.9); S.linen.visible = t > CUE[2][3] + 0.3;
  S.tBlobs[0].position.set(-9.4, 0.03, -1.3); S.tBlobs[1].position.set(4.9, 0.03, 4.2); S.tBlobs[2].position.set(4.1, 0.03, 5.2);
}

function setTemple(T, b, t, S) {
  S.cart.material.opacity = t >= CUT4 ? 0.9 * Math.min(1, Math.floor((t - CUT4) / 0.7 + 1) / 3) : 0;
  S.cartGlow.material.opacity = t >= CUT4 + 1.5 ? 0.35 : 0;
}

function setCourt(T, b, t, S) {
  const st = step(t, 12);
  C.flowRibbon(S.pond, T.time, 0.03);
  S.scribe.position.set(-1.2, 0, 0.8); S.scribe.rotation.y = 0.3;
  C.poseB(S.scribe, 'cross', st, { seat: 0.05, write: true, speed: 0.4 });
  S.maker.position.set(2.4, 0, 2.3); S.maker.rotation.y = Math.PI;
  C.poseB(S.maker, 'lay', st, { speed: 0.5 });
  S.strips.forEach((s, i) => { s.visible = t > 9.0 + 1.0 * i; });
  S.pupils.forEach((d, i) => { const x = -3.9 + 1.0 * i, z = 2.6; d.p.position.set(x, 0, z); d.p.rotation.y = 0.6; C.pose(d.p, 'sit', t, {}); d.st.position.set(x - Math.sin(0.6) * 0.3, 0.15, z - Math.cos(0.6) * 0.3); d.blob.position.set(x, 0.03, z); });
  S.pupilB.position.set(-2.8, 0, -0.9); S.pupilB.rotation.y = Math.PI - 0.55;   // mid distance, seen 3/4 from behind (review M4: the glTF face filled a sixth of the frame)
  C.pose(S.pupilB, t > 8.6 && t < 12 ? 'pick' : 'stand', t, { speed: 0.4, phase: -8.6 });
  S.cBlobs[0].position.set(-1.2, 0.03, 0.8); S.cBlobs[1].position.set(2.4, 0.03, 2.3); S.cBlobs[2].position.set(-2.8, 0.03, -0.9);
}

const BAND_F = [[0.04, 0.3], [0.31, 0.57], [0.58, 0.94]];
function setMuseum(T, b, t, S) {
  const st = step(t, 12);
  S.musLight.intensity = 9.0; S.rim.intensity = 4.5;
  const U = S.rosetta.userData;
  const Wc = U.w, Hc = U.h;
  const inner = Wc / 1.08, padm = 0.04 * inner, innerH = Hc - 2 * padm;
  const on = [seg(t, CUE[4][2] - 0.3, CUE[4][2] + 0.4), seg(t, CUE[4][2] + 1.4, CUE[4][2] + 2.1), seg(t, CUE[4][2] + 2.5, CUE[4][2] + 3.2)];
  const off = 1 - sseg(t, 13.4, 14.0);
  S.bands.forEach((m, i) => {
    const [f0, f1] = BAND_F[i];
    m.position.set(0, Hc - padm - ((f0 + f1) / 2) * innerH, U.mesh ? 0.04 * Wc * 0.5 + 0.012 : 0.03);
    m.scale.set(inner * 0.94, (f1 - f0) * innerH, 1);
    m.material.opacity = (0.16 + 0.1 * Math.sin(T.time * 4 + i)) * on[i] * off;
  });
  // matching glow: cartouche (top band) and the Greek name (bottom band)
  const mt = sseg(t, 14.0, 15.0) * (1 - sseg(t, 21.0, 21.8));
  const mk = (1 + 0.12 * Math.sin(T.time * 5)) * mt;
  S.hiGlow.position.set(-0.45 * inner * 0.5, Hc - padm - 0.1 * innerH, 0.1); S.hiGlow.material.opacity = 0.9 * mt; S.hiGlow.scale.setScalar(0.7 * mk);
  S.grGlow.position.set(-0.15 * inner * 0.5, Hc - padm - 0.78 * innerH, 0.1); S.grGlow.material.opacity = 0.9 * mt; S.grGlow.scale.setScalar(0.7 * mk);
  // the scholar, seen from behind (reads, then writes)
  S.scholar.position.set(2.6, 0, 1.8); S.scholar.rotation.y = Math.PI + 0.25;
  C.poseB(S.scholar, t < 14 ? 'read' : 'write', st, { seat: 0.45, speed: 0.3 });
}

// ---------------------------------------------------------------------------------------
// scene
// ---------------------------------------------------------------------------------------
export default {
  id: 'c08s03',
  mode: '3d',
  images: { nileToday: 'c08/nile_today', giza: 'c08/giza_pyramids', wall: 'c08/hieroglyphs', rosetta: 'c08/rosetta_stone' },
  ambient: { name: 'wind', vol: 0.12 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Xem sông Nin dâng nước', hotspot: { x: 960, y: 600 },
      sfx: [{ at: 0.5, name: 'water', opts: { vol: 0.15, dur: 4 } }, { at: 4.8, name: 'rumble', opts: { vol: 0.12, dur: 2 } }, { at: 7.0, name: 'chirp', opts: { vol: 0.2 } }, ...[13.4, 14.2, 15.0].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.12 } })), { at: 16.0, name: 'sparkle', opts: { vol: 0.15 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Bấm để thấy kéo khối đá', hotspot: { x: 1450, y: 380 },
      sfx: [{ at: 0.3, name: 'wind', opts: { vol: 0.1, dur: 2 } }, ...[2.0, 3.4, 4.8].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.15, pitch: 0.9 } })), { at: 8.4, name: 'water', opts: { vol: 0.1, dur: 2 } }, ...[3.0, 5.0, 7.0].map((at) => ({ at, name: 'impact', opts: { vol: 0.12 } })), { at: 12.4, name: 'sparkle', opts: { vol: 0.25 } }, { at: 13.0, name: 'chime', opts: { vol: 0.3 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Xem làng của những người thợ', hotspot: { x: 560, y: 560 },
      sfx: [{ at: 0.5, name: 'fire', opts: { vol: 0.1, dur: 3 } }, ...[2.5, 3.0, 3.5].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.12, pitch: 1.3 } })), { at: 7.0, name: 'chirp', opts: { vol: 0.15 } }, { at: 14.8, name: 'chime', opts: { vol: 0.25 } }, { at: 17.0, name: 'hum', opts: { vol: 0.1, dur: 3 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Xem chữ hình chim, hình mắt', hotspot: { x: 1250, y: 360 },
      sfx: [{ at: 0.3, name: 'hum', opts: { vol: 0.1, dur: 2 } }, ...[5.2, 6.4, 7.6, 8.8].map((at, i) => ({ at, name: 'chime', opts: { vol: 0.2, pitch: 1 + 0.13 * i } })), { at: 7.5, name: 'whoosh', opts: { vol: 0.15 } }, ...[10.0, 10.5, 11.0].map((at) => ({ at, name: 'pop', opts: { vol: 0.12 } })), { at: 19.4, name: 'sparkle', opts: { vol: 0.2 } }] },
    { id: 'b5', duration: DUR[4], hint: 'Bấm để thấy phiến đá Rosetta', hotspot: { x: 960, y: 520 },
      sfx: [{ at: 0.5, name: 'hum', opts: { vol: 0.12, dur: 4 } }, ...[8.2, 9.4, 10.6].map((at, i) => ({ at, name: 'chime', opts: { vol: 0.25, pitch: 1 + 0.15 * i } })), { at: 14.6, name: 'sparkle', opts: { vol: 0.25 } }, { at: 18.0, name: 'chime', opts: { vol: 0.3, pitch: 1.4 } }, { at: 22.4, name: 'hum', opts: { vol: 0.1, dur: 2 } }] },
    { id: 'b6', duration: DUR[5], hint: 'Xem lại cả chương nhỏ', hotspot: { x: 960, y: 420 }, recap: { title: 'Tóm tắt', at: { 0: 14, 1: 16, 2: 9, 3: 12, 4: 10 } },
      sfx: [...[1.0, 7.0, 11.0, 15.0, 20.0].map((at) => ({ at, name: 'chime', opts: { vol: 0.3 } })), { at: 20.5, name: 'whoosh', opts: { vol: 0.2 } }] },
  ],

  init(S, g) { K.bindImages(S, g); },

  init3d(T, S) {
    const { THREE, scene } = T;
    S.A = K.atmosphere(T, { preset: 'day', shadowBox: 34 });
    S.m4 = new THREE.Matrix4(); S.v3 = new THREE.Vector3(); S.q4 = new THREE.Quaternion(); S.s3 = new THREE.Vector3(); S.e4 = new THREE.Euler();
    const defs = { nile: [buildNile, NILE], giza: [buildGiza, GIZA], town: [buildTown, TOWN], temple: [buildTemple, TEMPLE], court: [buildCourt, COURT], muse: [buildMuseum, MUSE] };
    S.sets = {};
    for (const [k, [fn, pos]] of Object.entries(defs)) { const G = fn(T, S); G.position.set(...pos); scene.add(G); S.sets[k] = G; }
  },

  render3d(T, b, t, S) {
    const set = setOf(b, t);
    for (const [k, G] of Object.entries(S.sets)) G.visible = (k === 'muse' ? set === 'muse' : k === set);
    K.setCam(T, camFor(b, t), T.time, set === 'muse' ? 0.02 : 0.1);
    let P, anchor = NILE, keyDist = 60;
    if (set === 'nile') { P = b < 0 ? PAL.dawn : K.mixAtmo(T, PAL.dawn, PAL.day, sseg(t, 0, 9)); anchor = add(NILE, -14, 0, 14); keyDist = 60; }
    else if (set === 'giza') { P = PAL.gold; anchor = add(GIZA, -14, 0, -10); keyDist = 70; }
    else if (set === 'town') { P = PAL.eve; anchor = add(TOWN, 0, 0, 0); keyDist = 50; }
    else if (set === 'temple') { P = PAL.bright; anchor = add(TEMPLE, 0, 0, 0); keyDist = 40; }
    else if (set === 'court') { P = PAL.bright; anchor = add(COURT, 0, 0, 1); keyDist = 36; }
    else { P = PAL.museum; anchor = MUSE; keyDist = 30; }
    K.applyAtmosphere(T, S.A, P, { anchor, keyDist });
    if (set === 'nile') setNile(T, b, t, S);
    else if (set === 'giza') setGiza(T, b, t, S);
    else if (set === 'town') setTownS(T, b, t, S);
    else if (set === 'temple') setTemple(T, b, t, S);
    else if (set === 'court') setCourt(T, b, t, S);
    else setMuseum(T, b, t, S);
  },

  render(g, b, t, S) {
    const T3 = g.three;
    if (b < 0) {
      g.text.era('Khoảng 4.500 năm trước', g.p(t, 0.2, 1.4), { sub: 'Kim tự tháp Ai Cập' });
      K.motes(g, 'c08s03-intro', '#ffe2b0', 36, 0.3);
      return;
    }
    if (b === 0) {
      g.text.era('Khoảng 4.500 năm trước', g.p(t, 0.2, 1.4) * (1 - g.p(t, 4.5, 5.8)));
      if (T3) K.pin(g, 'sông Nin', W(NILE, -10, 0.2, rz(-10) + 1), 130, { alpha: win(t, 0.6, 5.2, 0.6), size: 36, icon: '🌊', border: '#9ad0ff' });
      K.chip(g, 'lũ hằng năm', 960, 150, { size: 38, icon: '🌊', alpha: win(t, 5.0, 10.4, 0.6), border: '#9ad0ff' });
      if (T3) K.pin(g, 'làng trên gò đất khô', W(NILE, -18, 3.4, 16), 120, { alpha: win(t, 7.0, 11.6, 0.6), size: 30, border: '#e8c880' });
      K.chip(g, 'đất đen màu mỡ', 960, 150, { size: 38, icon: '🟫', alpha: win(t, 11.0, 16.2, 0.6), border: '#c8a070' });
      K.chip(g, 'Kê-mét = đất đen', 960, 215, { size: 32, alpha: win(t, CUE[0][2] + 0.4, CUE[0][3] + 0.4, 0.6), border: '#ffd27a' });
      if (T3) K.pin(g, 'cày ruộng', W(NILE, plowX(t) + 1, 1.8, PLOW.z), 130, { alpha: win(t, 13.6, 20.6, 0.6), size: 32, border: '#9ad06a' });
      K.photoCard(g, 'nileToday', 1500, 340, 480, { rot: 0.02, caption: 'sông Nin ngày nay', alpha: win(t, CUE[0][3] + 0.2, 20.8, 0.7) });
      return;
    }
    if (b === 1) {
      if (T3) {
        K.pin(g, 'xe trượt chở đá', W(GIZA, sledX(t), 1.8, SLED.z), 120, { alpha: win(t, 8.6, 14.0, 0.6), size: 30, border: '#e8c880' });
        K.pin(g, 'đổ nước lên cát', W(GIZA, sledX(t) + 11.5, 1.9 + GY, SLED.z + 1.2), 110, { alpha: win(t, 8.0, 12.6, 0.6), size: 30, border: '#9ad0ff' });
        K.pin(g, 'dốc đắp đất', W(GIZA, 40, rampY(40) + 1.4, RAMP.z), 130, { alpha: win(t, 1.0, 6.0, 0.6), size: 30, border: '#c8a070' });
        K.pin(g, 'thuyền chở đá', W(GIZA, bargeX(t), 1.8, 31), 110, { alpha: win(t, 1.0, 7.5, 0.6), size: 30, border: '#9ad0ff' });
        K.pin(g, 'khoảng 146 m', W(GIZA, PYR.x, GY + PYR.n * PYR.ch + 2.2, PYR.z), 130, { alpha: win(t, CUE[1][3], 23, 0.6), size: 36, icon: '📏', border: '#ffd27a' });
      }
      K.chip(g, 'hơn 2 triệu khối đá', 960, 150, { size: 36, icon: '🧱', alpha: win(t, 1.0, 7.4, 0.6), border: '#ffd27a' });
      g.text.factCard('Em có biết không?', ['Cao khoảng 146 m.', 'Gần 4.000 năm, chưa công trình nào cao hơn!'], g.p(t, CUE[1][2], CUE[1][2] + 0.8) * (1 - g.p(t, 23.0, 23.8)), { x: 1130, y: 200, w: 700, icon: '✨' });
      K.photoCard(g, 'giza', 330, 380, 480, { rot: -0.02, caption: 'kim tự tháp Gi-da ngày nay (lớp đá trắng bên ngoài đã mất)', alpha: win(t, 15.8, 23.4, 0.7) });
      return;
    }
    if (b === 2) {
      if (T3) {
        K.pin(g, 'lò nướng bánh', W(TOWN, -6.4, 1.4, -3.4), 90, { alpha: win(t, 0.8, 6.0, 0.6), size: 30, border: '#ff9a58' });
        K.pin(g, 'bánh mì, rau, cá', W(TOWN, 2.4, 1.0, 0), 130, { alpha: win(t, CUE[2][2], 14.4, 0.6), size: 32, border: '#e8c880' });
        K.pin(g, 'người chăm sóc người ốm', W(TOWN, 4.5, 1.3, 4.7), 100, { alpha: win(t, CUE[2][3] + 0.6, 19.8, 0.6), size: 28, border: '#c8e0ff' });
      }
      K.chip(g, 'Những người bạn của vua Khufu', 960, 150, { size: 38, icon: '🚩', alpha: win(t, CUE[2][3] - 0.4, 19.8, 0.6), border: '#ffd27a' });
      K.chip(g, 'tên một đội thợ, theo chữ khắc', 960, 215, { size: 28, alpha: win(t, CUE[2][3] + 0.2, 19.8, 0.6), border: 'rgba(255,255,255,0.5)' });
      K.chip(g, 'thợ khéo tay và nông dân', 960, 150, { size: 34, icon: '🛠️', alpha: win(t, CUE[2][1] + 0.6, CUE[2][3] - 0.6, 0.6), border: '#9ad06a' });
      return;
    }
    if (b === 3) {
      if (t < CUT_W) {
        glyphStrip(g, t);
        K.chip(g, 'chữ tượng hình trên đền (ảnh thật)', 960, 150, { size: 32, icon: '🏛️', alpha: win(t, 0.5, CUE[3][2], 0.6), border: '#ffd27a' });
        K.chip(g, 'mỗi hình là một chữ', 960, 215, { size: 28, alpha: win(t, 0.6, 5.0, 0.6), border: 'rgba(255,255,255,0.5)' });
      } else if (t < CUT4) {
        if (T3) {
          K.pin(g, 'người thợ chép', W(COURT, -1.2, 1.3, 0.8), 110, { alpha: win(t, CUE[3][3] + 0.2, 18.4, 0.6), size: 30, border: '#ffd27a' });
          K.pin(g, 'làm giấy pa-pi-rút', W(COURT, 2.4, 0.5, 1.7), 100, { alpha: win(t, 9.2, 18.4, 0.6), size: 30, border: '#e0d098' });
          K.pin(g, 'cây cói mọc ven sông', W(COURT, -4, 2.2, -1.8), 100, { alpha: win(t, 10.4, 15.4, 0.6), size: 28, border: '#9ad06a' });
        }
        K.chip(g, 'giấy pa-pi-rút làm từ cây cói', 960, 150, { size: 34, icon: '🌿', alpha: win(t, CUE[3][3] - 0.4, CUT4 - 0.3, 0.6), border: '#9ad06a' });
      } else {
        K.chip(g, 'tên vua được viết trong khung tròn dài', 960, 150, { size: 34, icon: '👑', alpha: win(t, CUT4 + 0.6, 25, 0.6), border: '#ffd27a' });
        K.chip(g, 'khung vẽ minh họa trên ảnh thật', 960, 215, { size: 26, alpha: win(t, CUT4 + 1.0, 25, 0.6), border: 'rgba(255,255,255,0.5)' });
        if (T3) K.pin(g, 'khung tên vua', W(TEMPLE, 2.17 - 1.1, 6.6, -6.1), 90, { alpha: win(t, CUT4 + 1.4, 25, 0.6), size: 28, border: '#ffd27a', dx: -150 });
      }
      K.dip(g, t < CUT_W ? g.p(t, CUT_W - 0.8, CUT_W - 0.05) : t < CUT4 ? 1 - g.p(t, CUT_W + 0.05, CUT_W + 0.8) : 0);
      K.dip(g, t >= CUT4 - 0.8 && t < CUT4 ? g.p(t, CUT4 - 0.8, CUT4 - 0.05) : (t >= CUT4 ? 1 - g.p(t, CUT4 + 0.05, CUT4 + 0.8) : 0));
      return;
    }
    if (b === 4) {
      const hi = win(t, CUE[4][2] + 0.1, 13.8, 0.6);
      if (T3 && S.rosetta) {
        const lab = [['chữ tượng hình', '#ffd27a', 0.02], ['chữ bình dân Ai Cập', '#c8e0ff', 0.45], ['chữ Hy Lạp cổ', '#ffb0a0', 0.82]];
        const U = S.rosetta.userData; const Wc = U.w, Hc = U.h;
        lab.forEach(([txt, col, f], i) => {
          const a = hi * (i === 0 ? 1 : i === 1 ? seg(t, CUE[4][2] + 1.2, CUE[4][2] + 1.6) : seg(t, CUE[4][2] + 2.3, CUE[4][2] + 2.7));
          K.pin(g, txt, { x: MUSE[0] + 0.55 * Wc, y: 0.9 + Hc * (1 - (BAND_F[i][0] + BAND_F[i][1]) / 2), z: MUSE[2] + 0.1 }, 40, { alpha: a, size: 30, border: col, dx: 160 });
        });
      }
      const mt = win(t, 14.0, 21.4, 0.7);
      if (mt > 0 && T3 && S.rosetta) {
        const U = S.rosetta.userData; const Wc = U.w, Hc = U.h, inner = Wc / 1.08, padm = 0.04 * inner, innerH = Hc - 2 * padm;
        const p1 = T3.project({ x: MUSE[0] - 0.225 * inner, y: 0.9 + Hc - padm - 0.1 * innerH, z: MUSE[2] + 0.1 });
        const p2 = T3.project({ x: MUSE[0] - 0.075 * inner, y: 0.9 + Hc - padm - 0.78 * innerH, z: MUSE[2] + 0.1 });
        if (p1.visible && p2.visible) {
          const c = g.ctx; c.save(); c.globalAlpha = mt * sseg(t, 15.0, 16.2); c.strokeStyle = '#ffe0a0'; c.lineWidth = 4; c.setLineDash([14, 8]); c.lineDashOffset = -t * 20;
          c.beginPath(); c.moveTo(p1.x, p1.y); c.lineTo(p2.x, p2.y); c.stroke(); c.restore();
          K.chip(g, 'cùng một tên!', (p1.x + p2.x) / 2 + 190, (p1.y + p2.y) / 2, { size: 34, icon: '🔗', alpha: mt * sseg(t, 15.6, 16.4), border: '#ffe0a0' });
        }
      }
      K.chip(g, 'năm 1822: đọc được chữ tượng hình', 960, 150, { size: 36, icon: '🔑', alpha: win(t, CUE[4][3] + 3.4, 24.6, 0.6), border: '#ffd27a' });
      K.chip(g, 'nay ở viện bảo tàng ở Luân Đôn', 960, 215, { size: 28, alpha: win(t, CUE[4][4], 24.8, 0.6), border: 'rgba(255,255,255,0.5)' });
    }
  },
};

/** Four hieroglyph-style pictograms (bird, eye, water, person) lit one by one while the narration names them. */
function glyphStrip(g, t) {
  const c = g.ctx;
  const items = [['chim', CUE[3][1] + 0.0], ['mắt', CUE[3][1] + 1.0], ['nước', CUE[3][1] + 2.0], ['người', CUE[3][1] + 3.0]];
  items.forEach(([name, t0], i) => {
    const a = win(t, t0, CUE[3][2] + 0.4, 0.5);
    if (a <= 0) return;
    const x = 1500, y = 260 + i * 130;
    c.save(); c.globalAlpha = a;
    c.fillStyle = 'rgba(214,190,140,0.95)'; c.strokeStyle = '#3a2a14'; c.lineWidth = 4;
    c.beginPath(); c.roundRect(x - 90, y - 54, 180, 108, 14); c.fill(); c.stroke();
    c.strokeStyle = '#2a1a08'; c.fillStyle = '#2a1a08'; c.lineWidth = 6; c.lineCap = 'round';
    if (name === 'mắt') { c.beginPath(); c.ellipse(x, y - 6, 44, 20, 0, 0, TAU); c.stroke(); c.beginPath(); c.arc(x, y - 6, 9, 0, TAU); c.fill(); c.beginPath(); c.moveTo(x - 14, y + 16); c.lineTo(x - 22, y + 38); c.stroke(); }
    else if (name === 'nước') { for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(x - 46, y - 22 + k * 22); for (let m = 0; m < 6; m++) c.lineTo(x - 46 + (m + 1) * 15, y - 22 + k * 22 + (m % 2 ? 9 : -9)); c.stroke(); } }
    else if (name === 'chim') { c.beginPath(); c.ellipse(x - 6, y - 4, 30, 18, -0.2, 0, TAU); c.fill(); c.beginPath(); c.arc(x + 26, y - 20, 11, 0, TAU); c.fill(); c.beginPath(); c.moveTo(x - 6, y + 12); c.lineTo(x - 10, y + 36); c.moveTo(x + 6, y + 12); c.lineTo(x + 8, y + 36); c.stroke(); }
    else { c.beginPath(); c.arc(x, y - 30, 12, 0, TAU); c.fill(); c.beginPath(); c.moveTo(x, y - 18); c.lineTo(x, y + 10); c.moveTo(x - 24, y - 6); c.lineTo(x + 24, y - 6); c.moveTo(x, y + 10); c.lineTo(x - 14, y + 38); c.moveTo(x, y + 10); c.lineTo(x + 14, y + 38); c.stroke(); }
    c.fillStyle = '#fff'; c.font = '700 30px "Segoe UI", system-ui, sans-serif'; c.textAlign = 'left'; c.strokeStyle = 'rgba(0,0,0,0.6)'; c.lineWidth = 5; c.strokeText(name, x + 106, y + 10); c.fillText(name, x + 106, y + 10);
    c.restore();
  });
}
