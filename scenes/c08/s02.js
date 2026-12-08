/**
 * scenes/c08/s02.js — c08s02 "Chữ viết Lưỡng Hà" (three.js, mode '3d', chapter 8, people rule "A+B").
 *
 * Role:      intro: high above a dusty plain, two silver rivers glint; b1 the camera descends between the
 *            Tigris and the Euphrates (labels), canals bring water to green fields, two rounded farmers
 *            dig a canal bank, a line of glTF people carries baskets and jars through the west gate of a
 *            walled mud-brick city with a stepped temple platform (real photo card of the restored
 *            ziggurat of Ur); b2 inside a storehouse: sacks are carried in, five sheep arrive, the
 *            storekeeper drops clay tokens into a bowl, then presses a barley ear and round dents into a
 *            clay pad (real photo card: early number tablet); b3 a close-up of a reed stylus pressing
 *            wedges into wet clay (the barley picture turns into wedges), pull back to the lamp-lit school
 *            (teacher, four seated pupils, one stands up with a tablet; real photo card: school
 *            exercise tablet); b4 a potter's wheel, then a street where two donkeys pull a cart on solid
 *            three-plank wheels (real photo card: Ljubljana wheel); b5 shelves of clay tablets light up row
 *            by row in an evening archive, an old scribe reads, a child brings a tablet; a dip to a
 *            museum vitrine, and a clock face with 60 marks (wow-fact); b6 engine recap montage.
 * People:    A = glTF characters (walk, carry, pick-up, sit, stand-up, run, victory, idle) for crowds and
 *            stock motions; B = rounded people for era actions (hoe, sit + write, read, potter, reins,
 *            old scribe). Nobody is flat or boxy; everyone stands / sits ON a surface (floors, stool,
 *            bench, cart board). Far streets use an instanced rounded crowd.
 * Inputs:    3D scene contract (js/core/three3d.js header); kit js/fx3d (K); helpers ./_lib_a.js;
 *            content/narration/c08.json. CUE = sentence starts (s, char-weighted from the mp3 durations).
 *            Images: ziggurat_ur, proto_cuneiform, school_tablet, ljubljana_wheel (2D cards).
 * Outputs:   default export scene module.
 * Invariants: render3d / render pure in (b, t); render3d resets every property it animates and never
 *            creates/disposes objects; crafts step at 12 fps; labels at y <= ~850. Child safety: no weapons,
 *            no sacrifice, no slaves, no war side of the Standard of Ur; animals calm; nobody under a
 *            moving cart; fire only as lamp glows.
 * Failure:   without WebGL the engine shows its friendly 2D frame; render() tolerates g.three = null.
 */
import * as C from './_lib_a.js';

const { K, TAU, clamp, lerp, seg, sseg, smooth, win, step } = C;

const DUR = [20, 18, 20, 22, 22, 22];
const CUE = [[0.3, 6.3, 12.2], [0.3, 4.1, 6.3, 11.4], [0.3, 4.7, 10.5, 16.3], [0.3, 4.4, 8.9, 15.0], [0.3, 2.3, 9.3, 10.7, 14.1]];

const PLAIN = [0, 0, 0], STORE = [500, 0, 0], SCHOOL = [0, 0, 500], YARD = [-500, 0, 0], STREET = [-500, 0, 300], ARCH = [0, 0, -500], MUSEUM = [500, 0, -500];
const add = (A, x, y, z) => [A[0] + x, A[1] + y, A[2] + z];
const W = (A, x, y, z) => ({ x: A[0] + x, y, z: A[2] + z });
const CUT3 = 7.2, CUT4 = 8.8, CUT5 = 7.0;      // set cuts inside b3, b4, b5 (dips around them)
const walkX = (t, a, t0, v, b) => a + Math.sign(b - a) * clamp((t - t0) * v, 0, Math.abs(b - a));
const isWalking = (t, a, t0, v, b) => t > t0 && (t - t0) * v < Math.abs(b - a);

// ---------------------------------------------------------------------------------------
// the plain between the rivers
// ---------------------------------------------------------------------------------------
const riverE = (z) => -62 + 10 * Math.sin(z / 25);
const riverT = (z) => 62 + 8 * Math.sin(z / 30 + 1);
const CANAL_Z = 14;
const CITY = { x0: -14, x1: 14, z0: -24, z1: 4, gateZ: -10 };
function pHF(x, z) {
  let y = 0.2 * K.vnoise(x / 9, z / 9);
  const dc = Math.hypot(x / 20, (z + 10) / 18);
  y += 1.3 * (1 - K.smooth(dc * 0.75)) ;
  for (const rx of [riverE(z), riverT(z)]) { const d = Math.abs(x - rx); if (d < 9) y = lerp(-0.6, y, K.smooth(d / 9)); }
  if (Math.abs(z - CANAL_Z) < 2.4) y = Math.min(y, -0.2 + 0.2 * Math.abs(z - CANAL_Z) / 2.4);
  return y;
}
function pCol(x, z, y) {
  const n = 0.06 * (K.vnoise(x / 5, z / 5) - 0.5);
  const d = Math.min(Math.abs(x - riverE(z)), Math.abs(x - riverT(z)));
  if (Math.abs(z - CANAL_Z) < 3.4) return [0.4 + n, 0.36 + n, 0.22];
  if (d < 16 && Math.abs(x) > 22) return [0.36 + n, 0.5 + n, 0.22];
  if (Math.abs(x) > 105) return [0.78 + n, 0.66 + n, 0.46];
  return [0.7 + n, 0.58 + n, 0.38];
}

// ---------------------------------------------------------------------------------------
// palettes and cameras
// ---------------------------------------------------------------------------------------
const pal = (name, o = {}) => ({ ...K.preset(name), ...o });
const PAL = {
  haze: pal('dawn', { top: '#3a4a7a', mid: '#e8c498', fog: '#c8b498', density: 0.0075, keyI: 1.7, hemiI: 1.15, sunDir: [-0.55, 0.32, 0.7], sunAmt: 0.5, exposure: 1.05 }),
  day: pal('day', { mid: '#f0d8b0', fog: '#d0bea0', density: 0.0055, keyI: 2.6, hemiI: 1.3, sunDir: [-0.5, 0.5, 0.7], sunAmt: 0.4 }),
  room: pal('day', { top: '#3a4a6a', mid: '#e8c8a0', fog: '#b0987a', density: 0.012, keyI: 2.3, hemiI: 1.25, sunDir: [0.35, 0.55, 0.7], sunAmt: 0 }),
  lamp: pal('dusk', { fog: '#4a3828', density: 0.012, key: '#ffcf90', keyI: 2.0, hemiI: 1.7, sunDir: [0.3, 0.6, 0.7], sunAmt: 0, exposure: 1.35 }),
  gold: pal('golden', { density: 0.006, keyI: 2.6, hemiI: 1.3, sunDir: [0.75, 0.3, 0.6] }),
  dusk: pal('dusk', { density: 0.008, keyI: 2.2, hemiI: 1.9, sunDir: [0.4, 0.5, 0.75], sunAmt: 0, exposure: 1.35 }),
  museum: pal('museum', { exposure: 1.45, hemiI: 1.1, keyI: 3.0, key: '#cfe0ff', sunDir: [0.4, 0.7, 0.6] }),
};
const cam = (A, keys) => (t) => K.camAt(keys.map((q) => ({ t: q.t, p: add(A, ...q.p), l: add(A, ...q.l), f: q.f ?? 44 })), t);
const CAM = {
  b1: cam(PLAIN, [{ t: 0, p: [0, 95, 70], l: [0, 0, -20], f: 46 }, { t: 6.3, p: [-45, 32, 62], l: [-55, 0, 10], f: 44 }, { t: 12.2, p: [-30, 5.5, 28], l: [-32, 1.5, 10], f: 44 }, { t: 17, p: [-38, 7.5, 21], l: [-8, 5.5, -10], f: 44 }, { t: 21, p: [-36, 7.0, 20], l: [-7, 5.5, -10], f: 44 }]),
  store: cam(STORE, [{ t: 0, p: [1.5, 3.2, 9.8], l: [-1, 0.9, 0], f: 44 }, { t: 6, p: [1.0, 3.0, 9.0], l: [-1, 0.9, 0.3], f: 44 }, { t: 8, p: [-0.4, 1.55, 4.1], l: [-1.0, 0.55, 1.1], f: 38 }, { t: 16.4, p: [-0.5, 1.5, 4.0], l: [-1.0, 0.55, 1.1], f: 38 }, { t: 18, p: [1.5, 3.1, 9.4], l: [-1, 0.9, 0], f: 44 }]),
  rig: cam(SCHOOL, [{ t: 0, p: [30.35, 1.3, 1.25], l: [30.0, 0.9, 0], f: 36 }, { t: 7, p: [30.1, 1.45, 1.55], l: [30.0, 0.9, 0], f: 36 }]),
  school: cam(SCHOOL, [{ t: CUT3, p: [-1, 3.0, 11.6], l: [0, 1.2, 0], f: 42 }, { t: 10.5, p: [0, 2.7, 10.2], l: [0, 1.2, 0], f: 42 }, { t: 20, p: [1.2, 2.4, 8.8], l: [0.2, 1.1, 0], f: 42 }]),
  yard: cam(YARD, [{ t: 0, p: [1.0, 1.55, 3.9], l: [0.1, 0.75, -0.2], f: 40 }, { t: CUT4 - 0.5, p: [-0.4, 1.5, 3.5], l: [0.1, 0.75, -0.2], f: 40 }]),
  arch: cam(ARCH, [{ t: 0, p: [-4.6, 1.7, 6.2], l: [-4.2, 1.5, -2], f: 44 }, { t: CUT5, p: [1.0, 1.9, 6.4], l: [0.4, 1.5, -2], f: 44 }]),
  mus: (t) => { const a = lerp(-0.6, 0.5, sseg(t, CUT5, 22)); return { p: [MUSEUM[0] + Math.sin(a) * 4.6, 1.55, MUSEUM[2] + Math.cos(a) * 4.6], l: [MUSEUM[0], 0.95, MUSEUM[2]], f: 40 }; },
};
const cartX = (t) => -6 + 0.9 * Math.max(0, t - CUT4 - 0.2);
function streetCam(t) { const cx = cartX(t); return { p: [STREET[0] + cx + 4.4, 1.9, STREET[2] + 6.8], l: [STREET[0] + cx + 1.2, 0.95, STREET[2]], f: 44 }; }
function camFor(b, t) {
  if (b < 0) return CAM.b1(t);
  if (b === 0) return CAM.b1(t);
  if (b === 1) return CAM.store(t);
  if (b === 2) return t < CUT3 ? CAM.rig(t) : CAM.school(t);
  if (b === 3) return t < CUT4 ? CAM.yard(t) : streetCam(t);
  if (b === 4) return t < CUT5 ? CAM.arch(t) : CAM.mus(t);
  return CAM.b1(0);
}
const setOf = (b, t) => (b <= 0 ? 'plain' : b === 1 ? 'store' : b === 2 ? (t < CUT3 ? 'rig' : 'school') : b === 3 ? (t < CUT4 ? 'yard' : 'street') : b === 4 ? (t < CUT5 ? 'arch' : 'museum') : 'plain');

// ---------------------------------------------------------------------------------------
// builders
// ---------------------------------------------------------------------------------------
const brick = (T, c = '#b08858') => K.mat(T, c, { flat: false });
function box(T, G, w, h, d, x, y, z, color, o = {}) {
  const m = new T.THREE.Mesh(new T.THREE.BoxGeometry(w, h, d), o.mat || brick(T, color));
  m.position.set(x, y + h / 2, z);
  m.castShadow = o.shadow !== false; m.receiveShadow = true;
  G.add(m);
  return m;
}
/** Three-walled mud-brick room, open towards +z; door gap in the right wall at z 0..2. */
function room(T, G, w, d, h, o = {}) {
  const { THREE } = T;
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(w + 14, d + 12), new THREE.MeshStandardMaterial({ color: o.floor || '#a88a5c', roughness: 1 }));
  fl.rotation.x = -Math.PI / 2; fl.position.set(1, 0, 1); fl.receiveShadow = true; G.add(fl); T.track(fl.material);
  box(T, G, w, h, 0.4, 0, 0, -d / 2, o.wall || '#b8966a');
  box(T, G, 0.4, h, d, -w / 2, 0, 0, o.wall || '#b8966a');
  if (o.door) { box(T, G, 0.4, h, d / 2 - 1.2, w / 2, 0, -d / 4 - 0.6, o.wall || '#b8966a'); box(T, G, 0.4, h, d / 2 - 1.2 + 0.6, w / 2, 0, d / 4 + 0.9, o.wall || '#b8966a'); box(T, G, 0.4, 0.8, 2.4, w / 2, h - 0.8, 0.6, o.wall || '#b8966a'); }
  else box(T, G, 0.4, h, d, w / 2, 0, 0, o.wall || '#b8966a');
}

function buildPlain(T, S) {
  const { THREE } = T;
  const G = new THREE.Group();
  const q = T.quality < 0.75;
  G.add(K.terrain(T, { w: 320, d: 300, nx: q ? 64 : 110, nz: q ? 60 : 100, hf: pHF, col: pCol, x: 0, z: -10 }));
  const zs = []; for (let z = -150; z <= 130; z += 10) zs.push(z);
  S.rivE = C.ribbon(T, zs.map((z) => [riverE(z), z]), 13, { y: 0.0, color: '#9ab8c4', repeat: 0.12 });
  S.rivT = C.ribbon(T, zs.map((z) => [riverT(z), z]), 13, { y: 0.0, color: '#9ab8c4', repeat: 0.12 });
  const canalPts = []; for (let x = riverE(CANAL_Z); x <= riverT(CANAL_Z); x += 8) canalPts.push([x, CANAL_Z]);
  S.canal = C.ribbon(T, canalPts, 3.2, { y: -0.08, color: '#7aa0a8', repeat: 0.3 });
  S.canal2 = C.ribbon(T, [[riverE(30), 30], [-30, 30], [-20, 30]].concat([]), 2.4, { y: -0.04, color: '#7aa0a8', repeat: 0.3 });
  S.canal3 = C.ribbon(T, [[riverT(34), 34], [30, 34], [18, 34]], 2.4, { y: -0.04, color: '#7aa0a8', repeat: 0.3 });
  G.add(S.rivE, S.rivT, S.canal, S.canal2, S.canal3);
  // dusty road to the west gate
  const road = C.ribbon(T, [[-52, CITY.gateZ], [-34, CITY.gateZ + 0.5], [-14, CITY.gateZ]], 3.4, { y: 0.14, color: '#c8ae7c', ripple: false, rough: 1, metal: 0 });
  G.add(road);
  // fields (green patches) beside the canals
  const fields = [[-36, 22, 22, 8], [-36, 38, 26, 8], [36, 22, 20, 8], [36, 41, 24, 8], [-44, 4, 14, 8], [42, 4, 14, 8]];
  fields.forEach(([x, z, w, d], i) => { const p = C.patch(T, w, d, i % 2 ? '#7ea044' : '#6a9a3c'); p.position.set(x, pHF(x, z) + 0.05, z); G.add(p); });
  G.add(K.forest(T, { seed: 'c08s02-palms', n: 34, area: [-60, 16, 60, 48], hf: pHF, kinds: ['palm'], h: [4, 6.5], color: '#4f7a36', avoid: (x, z) => Math.abs(z - CANAL_Z) < 4 || Math.abs(z - 30) < 3 || Math.abs(z - 34) < 3 || (Math.abs(x) < 20 && z < 6) }));
  G.add(K.forest(T, { seed: 'c08s02-palms2', n: 18, area: [-84, -60, 84, 4], hf: pHF, kinds: ['palm'], h: [4, 6], color: '#4f7a36', avoid: (x, z) => (Math.abs(x) < 30 && z > -30) || Math.abs(x - riverE(z)) < 8 || Math.abs(x - riverT(z)) < 8 }));
  // the city
  const cg = new THREE.Group(); G.add(cg);
  const wallM = brick(T, '#b89868');
  const wall = (w, d, x, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 3.4, d), wallM); m.position.set(x, pHF(x, z) + 1.7, z); m.castShadow = m.receiveShadow = true; cg.add(m); };
  wall(28, 1.2, 0, CITY.z0); wall(28, 1.2, 0, CITY.z1); wall(1.2, 12, CITY.x1, (CITY.z0 + CITY.z1) / 2 + 0);
  wall(1.2, 12.0, CITY.x0, CITY.z0 + 6); wall(1.2, 12.0, CITY.x0, CITY.z1 - 6);
  [[CITY.x0, CITY.z0], [CITY.x1, CITY.z0], [CITY.x0, CITY.z1], [CITY.x1, CITY.z1]].forEach(([x, z]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(3, 4.6, 3), wallM); m.position.set(x, pHF(x, z) + 2.3, z); m.castShadow = true; cg.add(m); });
  // houses (instanced)
  const hp = [];
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    const x = -11.5 + i * 3.4 + 0.2 * Math.sin(j), z = -22 + j * 3.2;
    if (x > -7.5 && x < 11.5 && z > -22.5 && z < -8.2) continue;       // temple block
    if (Math.abs(z - CITY.gateZ) < 2.0 && x < 2) continue;              // main street
    hp.push([x, z, 2.2 + 0.8 * K.vnoise(x, z)]);
  }
  const hg = new THREE.BoxGeometry(2.9, 1, 2.8); hg.translate(0, 0.5, 0); T.track(hg);
  S.cityHouses = new THREE.InstancedMesh(hg, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, flatShading: true }), hp.length);
  T.track(S.cityHouses.material);
  const m4 = new THREE.Matrix4(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), q4 = new THREE.Quaternion(), col = new THREE.Color();
  const bricks = ['#b89868', '#a98a5e', '#c4a678', '#b08e60'];
  hp.forEach(([x, z, h], i) => { v3.set(x, pHF(x, z), z); s3.set(1, h, 1); m4.compose(v3, q4.identity(), s3); S.cityHouses.setMatrixAt(i, m4); col.set(bricks[i % 4]); S.cityHouses.setColorAt(i, col); });
  S.cityHouses.castShadow = true; S.cityHouses.frustumCulled = false;
  cg.add(S.cityHouses);
  // stepped temple platform ("ziggurat" look, hedged in the narration) with a blue-tiled shrine
  const tg = new THREE.Group(); tg.position.set(2, pHF(2, -16), -16); cg.add(tg);
  S.tiers = [[15, 3.4, 0], [10.5, 3.2, 3.4], [6.6, 3.0, 6.6]].map(([s, h, y]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(s, h, s * 0.92), brick(T, '#c0a070')); m.position.y = y + h / 2; m.castShadow = m.receiveShadow = true; tg.add(m); return m; });
  const shrine = new THREE.Mesh(new THREE.BoxGeometry(4, 2.6, 3.6), brick(T, '#d0b280')); shrine.position.y = 9.6 + 1.3; shrine.castShadow = true; tg.add(shrine);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.5, 4.0), K.mat(T, '#3a6aa0', { flat: false })); cap.position.y = 12.2 + 0.25; tg.add(cap);
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.3, 8.7), brick(T, '#d8c08a')); ramp.position.set(0, 1.7, 10.9); ramp.rotation.x = 0.4; ramp.castShadow = true; tg.add(ramp);
  S.templeTop = [2, pHF(2, -16) + 12.8, -16];
  // far crowd in the streets and on the ramp (instanced rounded people)
  S.crowd = C.crowd(T, 16, { colors: ['#e8dcc0', '#8a6038', '#d8c8a0', '#a07848'], skin: '#a8714a' });
  G.add(S.crowd);
  // people: B farmers at the canal bank, A procession to the west gate
  S.farmers = [0, 1].map((i) => { const p = C.personB(T, 'wool', 1 + i, { bare: true }); G.add(p); const h = C.hoeProp(T, 1.1); C.hold(p, 'handR', h, {}); return { p, blob: C.blob(T, G, 0.4) }; });
  const models = ['worker', 'casual', 'robe', 'worker', 'casual', 'kid', 'worker', 'casual'];
  S.proc = models.map((m, i) => {
    const p = C.personA(T, m, 'wool', i, m === 'kid' ? { height: 1.12 } : {});
    G.add(p);
    const carry = i % 3 !== 1;
    const item = carry ? (i % 2 ? C.jarProp(T, 0.36, '#b0683a') : C.basketProp(T, 0.2, '#d8c070')) : null;
    if (item) G.add(item);
    return { p, carry, item, blob: C.blob(T, G, 0.36) };
  });
  S.hoes = [];
  return G;
}

function buildStore(T, S) {
  const { THREE } = T;
  const G = new THREE.Group();
  room(T, G, 10, 8, 3.2, { door: true, floor: '#a8885a', wall: '#d4b88c' });
  // yard outside the door (x > 5): fence of posts + sheep pen floor
  for (let i = 0; i < 7; i++) box(T, G, 0.16, 0.9, 0.16, 8 + 1.2 * i, 0, 3.4, '#6a4a2c');
  box(T, G, 8.4, 0.12, 0.1, 11.5, 0.6, 3.4, '#7a5a38');
  // sacks (stack at the back-left)
  S.sackSpots = [[-3.6, -3.0], [-2.8, -3.2], [-3.2, -2.3], [-2.2, -2.4], [-1.4, -3.3], [-4.0, -1.8]];
  S.sacks = S.sackSpots.map(([x, z]) => { const s = C.sackProp(T, 0.42); s.position.set(x, 0, z); s.rotation.y = x; G.add(s); return s; });
  // low table, stool, bowl of tokens, clay pad with marks
  const tbl = new THREE.Group();
  tbl.add(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.9), brick(T, '#8a6a44')));
  tbl.children[0].position.y = 0.5;
  for (const [x, z] of [[-0.6, -0.35], [0.6, -0.35], [-0.6, 0.35], [0.6, 0.35]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.1), brick(T, '#6a4a2c')); l.position.set(x, 0.25, z); tbl.add(l); }
  tbl.position.set(-1.0, 0, 1.2); tbl.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  G.add(tbl);
  const bowl = new THREE.Mesh(T.track(new THREE.CylinderGeometry(0.17, 0.11, 0.1, 14)), brick(T, '#7a5a3a')); bowl.position.set(-1.45, 0.59, 1.35); G.add(bowl);
  const stool = new THREE.Mesh(T.track(new THREE.CylinderGeometry(0.24, 0.26, 0.35, 10)), brick(T, '#8a6a44')); stool.position.set(-2.35, 0.175, 1.2); stool.castShadow = true; G.add(stool);
  S.tokens = new THREE.InstancedMesh(T.track(new THREE.SphereGeometry(0.035, 6, 5)), K.mat(T, '#c8885a', { flat: false }), 8);
  S.tokens.frustumCulled = false; G.add(S.tokens);
  S.pad = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.44), new THREE.MeshStandardMaterial({ color: '#b88a5a', roughness: 1 }));
  T.track(S.pad.material);
  S.pad.position.set(-0.5, 0.56, 1.3); S.pad.rotation.y = 0.1; S.pad.castShadow = true; G.add(S.pad);
  // marks: barley ear (stalk + 6 grains) + 5 round dents, as small dark meshes on the pad (toggled by time)
  const dark = K.mat(T, '#4a2e18', { flat: false });
  S.marks = [];
  const stalk = new THREE.Mesh(T.track(new THREE.BoxGeometry(0.012, 0.012, 0.28)), dark); stalk.position.set(-0.7, 0.6, 1.3); S.marks.push(stalk);
  for (let k = 0; k < 6; k++) { const gr = new THREE.Mesh(T.track(new THREE.SphereGeometry(0.02, 6, 5)), dark); gr.scale.set(0.8, 0.5, 1.4); gr.position.set(-0.7 + (k % 2 ? 0.032 : -0.032), 0.6, 1.3 - 0.11 + Math.floor(k / 2) * 0.06); S.marks.push(gr); }
  for (let k = 0; k < 5; k++) { const dn = new THREE.Mesh(T.track(new THREE.CylinderGeometry(0.026, 0.026, 0.012, 10)), dark); dn.position.set(-0.45 + 0.06 * k, 0.6, 1.24 + 0.05 * (k % 2)); S.marks.push(dn); }
  S.marks.forEach((m) => G.add(m));
  // people
  S.keeper = C.personB(T, 'wool', 0, { bare: false, top: '#e8dcc0' }); G.add(S.keeper);
  S.stylus = C.stylusProp(T, 0.24); C.hold(S.keeper, 'handR', S.stylus, { rot: [0.6, 0, 0] });
  S.herder = C.personA(T, 'worker', 'wool', 2); G.add(S.herder);
  S.carriers = [0, 1].map((i) => { const p = C.personA(T, i ? 'casual' : 'worker', 'wool', 3 + i); G.add(p); const sk = C.sackProp(T, 0.42); G.add(sk); return { p, sk }; });
  S.sheep = [0, 1, 2, 3, 4].map((i) => { const a = C.animal(T, 'sheep', { scale: 0.85 + 0.05 * (i % 3) }); G.add(a); a.userData.blob = C.blob(T, G, 0.55); return a; });
  S.sBlobs = [C.blob(T, G, 0.4), C.blob(T, G, 0.4), C.blob(T, G, 0.4), C.blob(T, G, 0.4)];
  return G;
}

function buildRig(T, S) {
  const { THREE } = T;
  const G = new THREE.Group();
  G.position.set(30, 0, 0);
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), K.mat(T, '#3a2c20', { flat: false })); bg.position.set(0, 2.2, -2.5); G.add(bg);
  const table = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 1.6), brick(T, '#4a3626')); table.position.y = 0.8; table.receiveShadow = true; G.add(table);
  const tab = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.06, 0.5), new THREE.MeshStandardMaterial({ color: '#c8905e', roughness: 1 }));
  T.track(tab.material); tab.position.y = 0.88; tab.castShadow = true; tab.receiveShadow = true; G.add(tab);
  S.rigLight = new THREE.PointLight('#ffb870', 0, 6, 2); S.rigLight.position.set(0.7, 1.9, 1.0); G.add(S.rigLight);
  // dents of the barley picture (10) and wedges of the writing (3 clusters x 6)
  const dm = K.mat(T, '#5a3820', { flat: false });
  S.dents = new THREE.InstancedMesh(T.track(new THREE.SphereGeometry(0.018, 6, 5)), dm, 11);
  S.dents.frustumCulled = false; G.add(S.dents);
  S.dentPts = [[0, -0.14], [0, -0.08], [0, -0.02], [0, 0.04], [0, 0.10], [-0.04, -0.11], [0.04, -0.11], [-0.04, -0.04], [0.04, -0.04], [-0.04, 0.03], [0.04, 0.03]];
  const wg = T.track(new THREE.CylinderGeometry(0.014, 0.002, 0.07, 3)); wg.rotateZ(Math.PI / 2);
  S.wedges = new THREE.InstancedMesh(wg, K.mat(T, '#5a3820', { flat: false }), 18);
  S.wedges.frustumCulled = false; G.add(S.wedges);
  S.wedgePts = [];
  for (let c = 0; c < 3; c++) for (let k = 0; k < 6; k++) S.wedgePts.push([-0.22 + c * 0.2 + (k % 3) * 0.045 - 0.04, -0.12 + Math.floor(k / 3) * 0.1 + (k % 3) * 0.01, [0, 0.5, -0.5][k % 3] + c * 0.15]);
  // reed stylus + rounded hand/forearm
  S.rigStylus = new THREE.Group();
  const reed = new THREE.Mesh(T.track(new THREE.CylinderGeometry(0.012, 0.008, 0.34, 6)), K.mat(T, '#b0a058'));
  reed.position.y = 0.17; S.rigStylus.add(reed);
  const tip = new THREE.Mesh(T.track(new THREE.ConeGeometry(0.014, 0.05, 3)), K.mat(T, '#8a7a40')); tip.position.y = -0.0; tip.rotation.x = Math.PI; S.rigStylus.add(tip);
  const hand = new THREE.Mesh(T.track(new THREE.SphereGeometry(0.05, 12, 10)), K.mat(T, '#a8714a', { flat: false })); hand.position.y = 0.3; S.rigStylus.add(hand);
  const arm = new THREE.Mesh(T.track(new THREE.CapsuleGeometry(0.04, 0.45, 4, 10)), K.mat(T, '#a8714a', { flat: false })); arm.position.set(0, 0.62, 0.1); arm.rotation.x = 0.35; S.rigStylus.add(arm);
  G.add(S.rigStylus);
  return G;
}

function buildSchool(T, S) {
  const { THREE } = T;
  const G = new THREE.Group();
  room(T, G, 12, 8, 3.4, { door: false, floor: '#a8885a', wall: '#d0b084' });
  // benches (2 rows) and the wet-clay tub
  S.benchPts = [[-2.8, 1.2], [0.6, 1.2], [3.4, 1.2]];
  S.benches = S.benchPts.map(([x, z]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.46, 0.55), brick(T, '#8a6a44')); b.position.set(x, 0.23, z - 0.52); b.castShadow = b.receiveShadow = true; G.add(b); return b; });
  const tub = new THREE.Mesh(T.track(new THREE.CylinderGeometry(0.6, 0.5, 0.5, 14)), brick(T, '#7a5a3a')); tub.position.set(5.0, 0.25, -2.4); tub.castShadow = true; G.add(tub);
  const clay = new THREE.Mesh(T.track(new THREE.CylinderGeometry(0.52, 0.52, 0.04, 14)), K.mat(T, '#8a5a38', { flat: false })); clay.position.set(5.0, 0.5, -2.4); G.add(clay);
  // lamp (point light + glow), drying rack with tablets outside
  // review m5: an oil lamp on a clay stand against the back wall (it was a glow on a cord, which read as an electric bulb)
  S.lampLight = new THREE.PointLight('#ffb870', 0, 14, 1.6); S.lampLight.position.set(-0.9, 1.7, -2.8); G.add(S.lampLight);
  const stand = new THREE.Mesh(T.track(new THREE.CylinderGeometry(0.14, 0.22, 1.1, 10)), brick(T, '#8a6038')); stand.position.set(-0.9, 0.55, -3.3); stand.castShadow = true; G.add(stand);
  const bowl = new THREE.Mesh(T.track(new THREE.SphereGeometry(0.2, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)), brick(T, '#7a5030')); bowl.rotation.x = Math.PI; bowl.scale.set(1.3, 0.6, 1); bowl.position.set(-0.9, 1.2, -3.3); G.add(bowl);
  const flame = new THREE.Mesh(T.track(new THREE.ConeGeometry(0.05, 0.16, 8)), new THREE.MeshBasicMaterial({ color: '#ffd890' })); flame.position.set(-0.9, 1.32, -3.3); G.add(flame);
  S.lampGlow = T.glow('#ffc070', 0.9, 0); S.lampGlow.position.set(-0.9, 1.34, -3.3); G.add(S.lampGlow);
  const rack = new THREE.Group(); rack.position.set(3.4, 0, -2.9);
  const rk = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.08, 1.0), brick(T, '#7a5a3a')); rk.position.y = 0.55; rack.add(rk);
  for (const [x, z] of [[-0.9, -0.4], [0.9, -0.4], [-0.9, 0.4], [0.9, 0.4]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.55, 0.08), brick(T, '#6a4a2c')); l.position.set(x, 0.27, z); rack.add(l); }
  S.rackTabs = []; for (let k = 0; k < 6; k++) { const tb = C.tabletProp(T, 0.28, '#c09a68'); tb.position.set(-0.7 + 0.28 * k, 0.6, (k % 2) * 0.3 - 0.15); rack.add(tb); S.rackTabs.push(tb); }
  G.add(rack);
  // people: B teacher, A pupils
  S.teacher = C.personB(T, 'wool', 1, { bare: false, top: '#8a6038', robe: '#8a6038' }); G.add(S.teacher);
  S.tTablet = C.tabletProp(T, 0.26, '#c09a68'); S.teacher.userData.J && K.attach(S.teacher, 'handL', S.tTablet);
  S.pupils = [['kid', 0], ['kid', 1], ['casual', 2], ['worker', 3]].map(([m, i], k) => { const p = C.personA(T, m, 'wool', i + 2, m === 'kid' ? { height: 1.12 } : { height: 1.45 }); G.add(p); const tb = C.tabletProp(T, 0.24, '#c09a68'); G.add(tb); return { p, tb, blob: C.blob(T, G, 0.34) }; });
  S.tBlob = C.blob(T, G, 0.4);
  return G;
}

function buildYard(T, S) {
  const { THREE } = T;
  const G = new THREE.Group();
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), new THREE.MeshStandardMaterial({ color: '#b89868', roughness: 1 }));
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; G.add(fl); T.track(fl.material);
  box(T, G, 12, 3, 0.4, 0, 0, -2.2, '#b8966a');
  [[-4, -1.6], [-3.3, -1.5], [3.5, -1.5], [4.4, -1.4]].forEach(([x, z], i) => { const p = C.jarProp(T, 0.5 + 0.1 * (i % 2), '#b0683a'); p.position.set(x, 0, z); G.add(p); });
  // potter's wheel: a low turntable
  S.wheelBase = new THREE.Mesh(T.track(new THREE.CylinderGeometry(0.16, 0.2, 0.3, 10)), brick(T, '#7a5a3a')); S.wheelBase.position.set(0.1, 0.15, 0.4); S.wheelBase.castShadow = true; G.add(S.wheelBase);
  S.wheelTop = new THREE.Mesh(T.track(new THREE.CylinderGeometry(0.4, 0.4, 0.06, 20)), K.mat(T, '#9a7a50', { flat: false })); S.wheelTop.position.set(0.1, 0.33, 0.4); S.wheelTop.castShadow = true; G.add(S.wheelTop);
  const spoke = new THREE.Mesh(T.track(new THREE.BoxGeometry(0.7, 0.01, 0.04)), K.mat(T, '#5a3a20')); spoke.position.y = 0.035; S.wheelTop.add(spoke);
  S.potClay = new THREE.Mesh(T.track(new THREE.CylinderGeometry(0.17, 0.2, 1, 16)), K.mat(T, '#b0683a', { flat: false })); S.potClay.castShadow = true; G.add(S.potClay);
  S.potter = C.personB(T, 'wool', 2, { bare: true }); G.add(S.potter);
  S.stool = new THREE.Mesh(T.track(new THREE.CylinderGeometry(0.2, 0.22, 0.3, 10)), brick(T, '#8a6a44')); S.stool.position.set(0.1, 0.15, -0.8); S.stool.castShadow = true; G.add(S.stool);
  return G;
}

function cartWheel(T, r) {
  const { THREE } = T;
  const g = new THREE.Group();
  const wood = K.mat(T, '#7a5232', { flat: false }), band = K.mat(T, '#4a3220', { flat: false });
  const disc = new THREE.Mesh(T.track(new THREE.CylinderGeometry(r, r, 0.1, 18)), wood); disc.rotation.x = Math.PI / 2; disc.castShadow = true; g.add(disc);
  // three planks (visible seams) + a hub
  for (const dz of [-r * 0.33, r * 0.33]) { const s = new THREE.Mesh(T.track(new THREE.BoxGeometry(r * 1.9, r * 1.62, 0.012)), band); s.position.set(0, 0, 0.056); s.scale.set(0.014 / 0.012 * 0.1, 1, 1); s.position.x = dz; g.add(s); }
  const hub = new THREE.Mesh(T.track(new THREE.CylinderGeometry(r * 0.18, r * 0.18, 0.16, 10)), band); hub.rotation.x = Math.PI / 2; g.add(hub);
  return g;
}

function buildStreet(T, S) {
  const { THREE } = T;
  const G = new THREE.Group();
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(90, 16), new THREE.MeshStandardMaterial({ color: '#c2a474', roughness: 1 }));
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; G.add(fl); T.track(fl.material);
  for (let i = 0; i < 9; i++) { box(T, G, 8, 2.6 + 0.5 * (i % 3), 0.4, -36 + i * 9, 0, -4.2, ['#b8966a', '#a98a5e'][i % 2]); box(T, G, 8.4, 2.4 + 0.4 * (i % 2), 0.4, -34 + i * 9, 0, 8.4, ['#a98a5e', '#b8966a'][i % 2]); }
  // cart: bed, board, two solid wheels, yoke pole
  S.cart = new THREE.Group();
  const bed = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 1.3), brick(T, '#8a6a44')); bed.position.y = 0.78; bed.castShadow = true; S.cart.add(bed);
  for (const dz of [-0.66, 0.66]) { const side = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.3, 0.06), brick(T, '#7a5a38')); side.position.set(0, 0.97, dz); S.cart.add(side); }
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.3, 1.3), brick(T, '#7a5a38')); back.position.set(-1.2, 0.97, 0); S.cart.add(back);
  const load = [0, 1, 2].map((i) => { const s = C.sackProp(T, 0.38); s.position.set(-0.75 + 0.5 * i, 0.82, -0.35 + 0.35 * (i % 2)); S.cart.add(s); return s; });
  const pole = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 0.1), brick(T, '#6a4a2c')); pole.position.set(2.2, 0.74, 0); S.cart.add(pole);
  const yoke = new THREE.Mesh(T.track(new THREE.CylinderGeometry(0.05, 0.05, 1.3, 6)), brick(T, '#5a3a20')); yoke.rotation.x = Math.PI / 2; yoke.position.set(3.35, 1.0, 0); S.cart.add(yoke);
  S.wheels = [-0.78, 0.78].map((dz) => { const w = cartWheel(T, 0.4); w.position.set(0, 0.4, dz); S.cart.add(w); return w; });
  S.carter = C.personB(T, 'wool', 3, { bare: false, top: '#e8dcc0' }); G.add(S.carter);
  G.add(S.cart);
  S.donkeys = [0, 1].map((i) => { const a = C.animal(T, 'donkey', { scale: 0.95 }); G.add(a); a.userData.blob = C.blob(T, G, 0.7); return a; });
  S.walkers = ['worker', 'casual', 'robe'].map((m, i) => { const p = C.personA(T, m, 'wool', 4 + i); G.add(p); return { p, blob: C.blob(T, G, 0.36) }; });
  S.runner = C.personA(T, 'kid', 'wool', 1, { height: 1.12 }); G.add(S.runner); S.rBlob = C.blob(T, G, 0.3);
  S.cBlob = C.blob(T, G, 0.5);
  return G;
}

function buildArchive(T, S) {
  const { THREE } = T;
  const G = new THREE.Group();
  room(T, G, 12, 8, 3.6, { door: false, floor: '#a8885a', wall: '#d2b088' });
  // window with a glowing sunset and the temple silhouette
  const winG = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.2), new THREE.MeshBasicMaterial({ color: '#ff9a58', fog: false })); winG.position.set(0.0, 2.0, -3.78); G.add(winG); T.track(winG.material);
  const zig = new THREE.Group(); zig.position.set(0, 0.9, -3.76);
  [[2.2, 0.3, 0], [1.5, 0.3, 0.3], [0.9, 0.3, 0.6]].forEach(([w, h, y]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: '#4a2a22', fog: false })); m.position.y = y + h / 2; zig.add(m); T.track(m.material); });
  G.add(zig);
  // shelves with baskets of tablets: 4 rows x 12 (instanced); rows light one after another
  const nRow = 4, nCol = 12;
  const tg = new THREE.BoxGeometry(0.4, 0.1, 0.3); T.track(tg);
  S.tabs = new THREE.InstancedMesh(tg, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#000000' }), nRow * nCol);
  T.track(S.tabs.material);
  S.shelfPts = [];
  for (let r = 0; r < nRow; r++) {
    const sh = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.08, 0.7), brick(T, '#6a4a2c')); sh.position.set(-3.0, 0.45 + r * 0.65, -3.4); G.add(sh);
    for (let c = 0; c < nCol; c++) S.shelfPts.push([-5.9 + c * 0.51 + 0.03 * (r % 2), 0.52 + r * 0.65, -3.4 + 0.04 * ((c + r) % 3 - 1), r]);
  }
  const m4 = new THREE.Matrix4();
  S.shelfPts.forEach(([x, y, z], i) => { m4.makeTranslation(x, y + 0.035, z); S.tabs.setMatrixAt(i, m4); });
  S.tabs.instanceMatrix.needsUpdate = true;
  G.add(S.tabs);
  for (const x of [-5.9, 0.1]) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.9, 0.7), brick(T, '#5a3a20')); post.position.set(x, 1.45, -3.4); G.add(post); }
  S.archLamp = new THREE.PointLight('#ffb870', 0, 10, 1.8); S.archLamp.position.set(2.4, 1.8, 0.4); G.add(S.archLamp);
  S.archGlow = T.glow('#ffc070', 1.3, 0); S.archGlow.position.set(2.4, 1.1, 0.4); G.add(S.archGlow);
  const desk = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.8), brick(T, '#7a5a38')); desk.position.set(3.0, 0.78, -0.8); desk.castShadow = true; G.add(desk);
  for (const [x, z] of [[2.4, -1.1], [3.6, -1.1], [2.4, -0.5], [3.6, -0.5]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.78, 0.08), brick(T, '#5a3a20')); l.position.set(x, 0.39, z); G.add(l); }
  const lampBase = new THREE.Mesh(T.track(new THREE.CylinderGeometry(0.06, 0.09, 0.1, 8)), brick(T, '#c09a68')); lampBase.position.set(3.4, 0.87, -0.9); G.add(lampBase);
  S.stool = new THREE.Mesh(T.track(new THREE.CylinderGeometry(0.24, 0.26, 0.4, 10)), brick(T, '#8a6a44')); S.stool.position.set(3.0, 0.2, 0.0); S.stool.castShadow = true; G.add(S.stool);
  S.scribe = C.personB(T, 'wool', 0, { bare: false, top: '#d8c8a0', robe: '#8a6038', wrap: null }); G.add(S.scribe);
  S.sTablet = C.tabletProp(T, 0.26, '#c09a68'); K.attach(S.scribe, 'handL', S.sTablet);
  S.kidA = C.personA(T, 'kid', 'wool', 3, { height: 1.12 }); G.add(S.kidA);
  S.kTablet = C.tabletProp(T, 0.26, '#c09a68'); G.add(S.kTablet);
  S.aBlobs = [C.blob(T, G, 0.4), C.blob(T, G, 0.3)];
  return G;
}

function buildMuseum(T, S) {
  const { THREE } = T;
  const G = new THREE.Group();
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ color: '#15161c', roughness: 0.6 })); fl.rotation.x = -Math.PI / 2; G.add(fl); T.track(fl.material);
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 1.6), new THREE.MeshStandardMaterial({ color: '#2a2c36', roughness: 0.7 })); plinth.position.y = 0.45; plinth.castShadow = plinth.receiveShadow = true; G.add(plinth); T.track(plinth.material);
  const top = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.04, 1.5), new THREE.MeshStandardMaterial({ color: '#3a3c48', roughness: 0.5 })); top.position.y = 0.92; G.add(top); T.track(top.material);
  const tabs = [[-0.8, -0.3, 0.2], [-0.2, 0.2, -0.1], [0.5, -0.2, 0.15], [0.9, 0.25, -0.3], [0.1, -0.45, 0.05]];
  tabs.forEach(([x, z, r], i) => { const tb = C.tabletProp(T, 0.42 + 0.06 * (i % 2), i % 2 ? '#c8a070' : '#b88a5a'); tb.position.set(x, 0.96, z); tb.rotation.y = r; tb.scale.set(1.4, 1.4, 1.4); G.add(tb); });
  const glass = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.9, 1.45), new THREE.MeshStandardMaterial({ color: '#9ac0e0', transparent: true, opacity: 0.1, roughness: 0.1, depthWrite: false }));
  glass.position.y = 1.38; G.add(glass); T.track(glass.material);
  S.musLight = new THREE.PointLight('#a8c8ff', 0, 9, 1.6); S.musLight.position.set(1.5, 2.6, 1.8); G.add(S.musLight);
  S.musGlow = T.glow('#a8c8ff', 3.0, 0); S.musGlow.position.set(0, 1.4, -0.5); G.add(S.musGlow);
  return G;
}

// ---------------------------------------------------------------------------------------
// per-frame
// ---------------------------------------------------------------------------------------
const procX = (i, t) => walkX(t, -30 - 2.4 * i, 2.0 + 0.2 * i, 1.25, -8 + 0.0 * i);
function setPlain(T, b, t, S) {
  const st = step(t, 12);
  C.flowRibbon(S.rivE, T.time, 0.03); C.flowRibbon(S.rivT, T.time, 0.03);
  C.flowRibbon(S.canal, T.time, 0.05); C.flowRibbon(S.canal2, T.time, 0.05); C.flowRibbon(S.canal3, T.time, 0.05);
  const show = b === 0;
  S.farmers.forEach((f, i) => {
    f.p.visible = show && t > 4; f.blob.visible = f.p.visible;
    const x = -35 + 4.6 * i, z = 12.2;
    f.p.position.set(x, pHF(x, z), z); f.p.rotation.y = 0.2 * (i ? -1 : 1);
    C.poseB(f.p, 'hoe', st, { speed: 0.5, phase: 0.3 * i });
    f.blob.position.set(x, pHF(x, z) + 0.03, z);
  });
  S.proc.forEach((d, i) => {
    d.p.visible = show && t > 1.5; d.blob.visible = d.p.visible; if (d.item) d.item.visible = d.p.visible;
    const z = CITY.gateZ + 0.6 * ((i % 3) - 1) * 0.8;
    const x = procX(i, t), walking = isWalking(t, -30 - 2.4 * i, 2.0 + 0.2 * i, 1.25, -8);
    d.p.position.set(x, pHF(x, z), z); d.p.rotation.y = Math.PI / 2;
    C.pose(d.p, walking ? (d.carry ? 'carry' : 'walk') : 'stand', t, { speed: 0.95, phase: i * 0.3 });
    d.blob.position.set(x, pHF(x, z) + 0.03, z);
    if (d.item) d.item.position.set(x + 0.32, pHF(x, z) + (i % 2 ? 0.7 : 0.82), z);
  });
  // far crowd: streets and the temple ramp
  C.setCrowd(S.crowd, (i) => {
    if (!show || t < 3) return null;
    if (i < 8) { const x = -12 + i * 1.5 + 0.5 * Math.sin(t * 0.4 + i), z = CITY.gateZ + (i % 2 ? 0.9 : -0.9); return [x, pHF(x, z), z, 0.95, i]; }
    const u = (i - 8) / 8, up = (u + t * 0.02) % 1;
    return [2 + 0.5 * (i % 2 ? 1 : -1), pHF(2, -16) + lerp(0.2, 3.55, up), lerp(-1.4, -8.8, up), 0.95, Math.PI];
  }, t);
  S.canal.visible = true;
}

const STORE_SACK_T = [2.6, 3.4];   // arrival times of the two carried sacks
function setStore(T, b, t, S) {
  const st = step(t, 12);
  const m4 = S.m4, v3 = S.v3, s3 = S.s3;
  // 4 sacks already stacked, 2 more arrive; hide the last two until carried in
  S.sacks.forEach((s, i) => { s.visible = i < 4 || t > STORE_SACK_T[i - 4] + 1.5; });
  // carriers: door (x 6, z 1) -> stack, put down, leave
  S.carriers.forEach((d, i) => {
    const t0 = 0.6 + 0.9 * i, tx = S.sackSpots[4 + i][0] + 1.2, tz = S.sackSpots[4 + i][1] + 1.2;
    const arr = t0 + 4.0;
    const k = clamp((t - t0) / 4.0, 0, 1);
    const back = clamp((t - arr - 1.4) / 3.0, 0, 1);
    const x = lerp(6.2, tx, k) + (6.2 - tx) * back * 0.0, z = lerp(1.0 + i * 0.4, tz, k);
    const x2 = lerp(x, 6.2, back), z2 = lerp(z, 1.0 + i * 0.4, back);
    d.p.position.set(x2, 0, z2);
    const dx = (back > 0 ? 6.2 - tx : tx - 6.2), dz = (back > 0 ? 1.0 - tz : tz - 1.0);
    d.p.rotation.y = Math.atan2(dx, dz);
    const walking = (k > 0 && k < 1) || (back > 0 && back < 1);
    const placing = k >= 1 && back <= 0 && t < arr + 1.4;
    C.pose(d.p, placing ? 'pick' : walking ? (back > 0 ? 'walk' : 'carry') : 'stand', t, { speed: placing ? 0.35 : 0.95, phase: placing ? -arr : i * 0.3 });
    d.sk.visible = k < 1 && t > t0 && back <= 0;
    const fx = Math.sin(d.p.rotation.y), fz = Math.cos(d.p.rotation.y);
    d.sk.position.set(x2 + fx * 0.36, 0.4, z2 + fz * 0.36);
    d.sk.rotation.y = d.p.rotation.y;
    S.sBlobs[i].position.set(x2, 0.03, z2);
  });
  // herder leads 5 sheep in through the yard fence
  const hx = walkX(t, 15.5, 0.6, 1.0, 8.3);
  S.herder.position.set(hx, 0, 5.8); S.herder.rotation.y = -Math.PI / 2;
  C.pose(S.herder, isWalking(t, 15.5, 0.6, 1.0, 8.3) ? 'walk' : 'stand', t, { speed: 0.9 });
  S.sBlobs[2].position.set(hx, 0.03, 5.8);
  S.sheep.forEach((a, i) => {
    const sx = walkX(t, 16.6 + 1.1 * i, 0.6, 1.0, 9.0 + 0.9 * i);
    const sz = 5.2 + 0.5 * (i % 2);
    a.position.set(sx, 0, sz); a.rotation.y = -Math.PI / 2;
    C.poseAnimal(a, t, { walk: isWalking(t, 16.6 + 1.1 * i, 0.6, 1.0, 9.0 + 0.9 * i) ? 1 : 0, phase: i, headDown: isWalking(t, 16.6 + 1.1 * i, 0.6, 1.0, 9.0 + 0.9 * i) ? 0 : 0.7 });
    a.userData.blob.position.set(sx, 0.03, sz);
  });
  // storekeeper: seated, drops tokens (6.0 - 8.4) then presses marks (11.4 - 16)
  const kp = [-2.4, 0, 1.2];
  S.keeper.position.set(kp[0], 0, kp[2]); S.keeper.rotation.y = Math.PI / 2 - 0.2;
  const phase = t < 6.0 ? 'idle' : t < 11.4 ? 'tokens' : 'write';
  if (phase === 'write') C.poseB(S.keeper, 'write', st, { seat: 0.36, speed: 0.45 });
  else if (phase === 'tokens') C.poseB(S.keeper, 'write', st, { seat: 0.36, speed: 0.2, phase: 0.5 });
  else C.poseB(S.keeper, 'read', st, { seat: 0.36, speed: 0.2 });
  S.sBlobs[3].position.set(kp[0], 0.03, kp[2]);
  // tokens: eight small clay tokens dropped one by one into the bowl (pure heap positions)
  const nTok = clamp(Math.floor((t - 6.2) / 0.45), 0, 8);
  S.tokens.count = t > 6.2 ? Math.max(1, nTok) : 0;
  for (let i = 0; i < 8; i++) {
    const u = clamp((st - (6.2 + 0.45 * i)) / 0.3, 0, 1);
    v3.set(-1.45 + 0.05 * ((i % 3) - 1), lerp(0.9, 0.62 + 0.012 * i, u), 1.35 + 0.05 * (Math.floor(i / 3) - 1));
    s3.set(1, 1, 1); m4.compose(v3, S.q4.identity(), s3); S.tokens.setMatrixAt(i, m4);
  }
  S.tokens.instanceMatrix.needsUpdate = true;
  // marks on the pad (stepped): barley ear 11.6 - 13.2, dents 13.4 - 15.0
  S.marks.forEach((m, i) => { const ts = i < 7 ? 11.6 + 0.25 * i : 13.4 + 0.3 * (i - 7); m.visible = t > ts; });
  S.stylus.visible = true;
}

function setRig(T, b, t, S) {
  const st = step(t, 12);
  const m4 = S.m4, v3 = S.v3;
  S.rigLight.intensity = 6.5;
  // stylus press rhythm: down every 0.75 s (stepped), moving across the clay; marks appear on each press
  const press = (k) => 1.4 + 0.5 * k;           // times of the 18 wedge presses (1.4 ... 9.9) compressed below
  const nW = clamp(Math.floor((t - 1.5) / 0.28), 0, 18);
  const pic = t < 4.4 ? 1 : t < 5.2 ? 0.66 : t < 6.0 ? 0.33 : 0;   // barley picture morphs in 3 steps
  const nD = Math.round(11 * pic);
  S.dents.count = nD;
  for (let i = 0; i < 11; i++) { v3.set(-0.22 + S.dentPts[i][0] - 0.1, 0.915, S.dentPts[i][1]); m4.makeTranslation(v3.x, v3.y, v3.z); S.dents.setMatrixAt(i, m4); }
  S.dents.instanceMatrix.needsUpdate = true;
  S.wedges.count = t > 4.4 ? Math.min(18, Math.floor((t - 4.4) / 0.14)) : 0;
  for (let i = 0; i < 18; i++) {
    const [x, z, r] = S.wedgePts[i];
    S.q4.setFromEuler(S.e4.set(0, r, 0)); v3.set(x + 0.1, 0.915, z); m4.compose(v3, S.q4, S.s3.set(1, 1, 1)); S.wedges.setMatrixAt(i, m4);
  }
  S.wedges.instanceMatrix.needsUpdate = true;
  // the stylus: hovers, pressing down at the rhythm, moving along the clay
  const rhythm = (Math.floor(t * 3) % 2);
  const u = (st * 3) % 1;
  const px = lerp(-0.34, 0.26, clamp((t - 1.0) / 6.0, 0, 1)) + 0.1 * Math.sin(Math.floor(t * 3) * 1.7);
  const pz = -0.1 + 0.12 * Math.sin(Math.floor(t * 3) * 2.3);
  const hov = u < 0.3 ? 0.11 * (1 - u / 0.3) : u < 0.55 ? 0 : 0.11 * ((u - 0.55) / 0.45);
  S.rigStylus.position.set(px + 0.1, 0.915 + hov + 0.0 * (rhythm ? 1 : 0), pz);
  S.rigStylus.rotation.set(0.1, 0, -0.78);
  void press; void nW;
}

function setSchool(T, b, t, S) {
  const st = step(t, 12);
  S.lampLight.intensity = 2.4 + 0.15 * Math.sin(T.time * 7);
  S.lampGlow.material.opacity = 0.85;
  S.teacher.position.set(-3.9, 0, 2.6); S.teacher.rotation.y = 0.6;
  C.poseB(S.teacher, t > CUE[2][2] ? (t > 13.6 && t < 16 ? 'nod' : 'read') : 'read', st, { speed: 0.3 });
  S.tBlob.position.set(-3.9, 0.03, 2.6);
  S.pupils.forEach((d, k) => {
    const bx = [-3.6, -2.6, 0.4, 1.4][k], bz = 1.0;
    const stand = k === 3 && t > 12.2;
    const sitting = !stand;
    d.p.position.set(bx, 0, stand ? bz + 0.8 : bz); d.p.rotation.y = 0.1 * (k % 2 ? -1 : 1);
    if (stand) { const du = t - 12.2; C.pose(d.p, du < 1.4 ? 'up' : 'stand', t, { speed: 1, phase: du < 1.4 ? -12.2 : 0 }); }
    else C.pose(d.p, 'sit', t, {});
    d.tb.position.set(bx + 0.05, sitting ? 0.6 : 1.05, (stand ? bz + 0.8 : bz) + 0.0); d.tb.rotation.set(sitting ? 0.2 : -0.2, 0, 0);
    d.tb.visible = !stand || t > 13.4;
    d.blob.position.set(bx, 0.03, bz + 0.3 + (stand ? 0.8 : 0));
  });
  S.rackTabs.forEach((m, i) => { m.visible = true; });
}

const wheelSpin = (t) => (step(t, 12) * TAU * 0.8);
function setYard(T, b, t, S) {
  const st = step(t, 12);
  S.wheelTop.rotation.y = wheelSpin(t);
  S.potter.position.set(0.1, 0, -0.75); S.potter.rotation.y = 0;
  C.poseB(S.potter, 'pot', st, { seat: 0.3, speed: 0.4 });
  const pk = Math.floor(clamp((t - 0.5) / 6.5, 0, 1) * 5) / 5;      // pot grows in 5 steps
  const h = 0.12 + 0.42 * pk;
  S.potClay.scale.set(1 - 0.1 * pk, h, 1 - 0.1 * pk);
  S.potClay.position.set(0.1, 0.36 + h / 2, 0.4);
}
function setStreet(T, b, t, S) {
  const st = step(t, 12);
  const cx = cartX(t);
  const moving = t > CUT4 + 0.2;
  S.cart.position.set(cx, 0, 0);
  S.wheels.forEach((w) => { w.rotation.z = -cx / 0.4; });
  S.carter.position.set(cx - 0.2, 0.9, 0.1); S.carter.rotation.y = Math.PI / 2;
  C.poseB(S.carter, 'reins', st, { seat: 0.34, speed: 0.3 });
  S.cBlob.visible = false;
  S.donkeys.forEach((a, i) => {
    const x = cx + 3.6, z = i ? 0.5 : -0.5;
    a.position.set(x, 0, z); a.rotation.y = Math.PI / 2;
    C.poseAnimal(a, t, { walk: moving ? 0.9 : 0, phase: i * 1.3, headDown: 0 });
    a.userData.blob.position.set(x, 0.03, z);
  });
  S.walkers.forEach((d, i) => {
    const x = cx - 2.4 - 1.4 * i, z = 1.9 + 0.3 * i;
    d.p.position.set(x, 0, z); d.p.rotation.y = Math.PI / 2;
    C.pose(d.p, moving ? 'walk' : 'stand', t, { speed: 0.9, phase: i * 0.31 });
    d.blob.position.set(x, 0.03, z);
  });
  // the child runs ahead alongside (stepped), then waves
  const rt = t - CUT4;
  const rx = cx + 1.0 + clamp(rt * 0.3, 0, 3.4) * (rt < 9 ? 1 : 1) + 0.0, rz = 2.4;
  const wave = t > 15.4;
  S.runner.position.set(rx, 0, rz); S.runner.rotation.y = wave ? 0.5 : Math.PI / 2;
  C.pose(S.runner, wave ? 'wave' : (moving ? 'run' : 'stand'), t, { speed: 0.85 });
  S.rBlob.position.set(rx, 0.03, rz);
}
const ROWS_T = [2.0, 2.8, 3.6, 4.4];     // when archive rows light up
function setArchive(T, b, t, S) {
  const st = step(t, 12);
  const m4 = S.m4, c = S.c1;
  S.archLamp.intensity = 2.0 + 0.12 * Math.sin(T.time * 6);
  S.archGlow.material.opacity = 0.8;
  S.shelfPts.forEach(([, , , r], i) => {
    const on = t > ROWS_T[r];
    S.tabs.setColorAt(i, c.set(on ? '#fff0c8' : '#a88a60'));
  });
  S.tabs.instanceColor.needsUpdate = true;
  S.tabs.material.emissive.set('#5a3a10'); S.tabs.material.emissiveIntensity = 0.0;
  S.scribe.position.set(3.0, 0, 0.1); S.scribe.rotation.y = -0.3;
  C.poseB(S.scribe, 'read', st, { seat: 0.4, speed: 0.25 });
  // child: picks a tablet from the basket (1.0 - 2.6) then carries it to the old scribe (2.6 - 6.4)
  const k1 = clamp((t - 2.7) / 3.6, 0, 1);
  const kx = lerp(-1.0, 2.0, k1), kz = lerp(-2.4, 0.6, k1);
  S.kidA.position.set(kx, 0, kz); S.kidA.rotation.y = Math.atan2(2.0 + 1.0, 0.6 + 2.4);
  const walking = t > 2.7 && k1 < 1;
  C.pose(S.kidA, t < 2.7 ? 'pick' : walking ? 'carry' : 'stand', t, { speed: t < 2.7 ? 0.35 : 0.9, phase: t < 2.7 ? 0.2 : 0 });
  const fx = Math.sin(S.kidA.rotation.y), fz = Math.cos(S.kidA.rotation.y);
  S.kTablet.position.set(kx + fx * 0.3, 0.55, kz + fz * 0.3); S.kTablet.rotation.set(0.3, S.kidA.rotation.y, 0); S.kTablet.visible = t > 1.2;
  S.aBlobs[0].position.set(3.0, 0.03, 0.1); S.aBlobs[1].position.set(kx, 0.03, kz);
}
function setMuseum(T, b, t, S) {
  S.musLight.intensity = 7.0; S.musGlow.material.opacity = 0.5;
}

// ---------------------------------------------------------------------------------------
// scene
// ---------------------------------------------------------------------------------------
export default {
  id: 'c08s02',
  mode: '3d',
  images: { zig: 'c08/ziggurat_ur', cune: 'c08/proto_cuneiform', school: 'c08/school_tablet', wheel: 'c08/ljubljana_wheel' },
  ambient: { name: 'water', vol: 0.1 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Bấm để bay tới hai dòng sông', hotspot: { x: 960, y: 560 },
      sfx: [{ at: 0.5, name: 'water', opts: { vol: 0.12, dur: 3 } }, { at: 2.0, name: 'whoosh', opts: { vol: 0.2 } }, ...[6.0, 6.5, 7.0].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.12 } })), { at: 9.0, name: 'chirp', opts: { vol: 0.2 } }, { at: 13.0, name: 'chime', opts: { vol: 0.25 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Xem người xưa đếm bằng đất sét', hotspot: { x: 1100, y: 560 },
      sfx: [{ at: 0.3, name: 'chirp', opts: { vol: 0.15 } }, { at: 3.0, name: 'thud', opts: { size: 'small', vol: 0.12 } }, { at: 4.0, name: 'thud', opts: { size: 'small', vol: 0.12 } },
        ...[6.2, 6.65, 7.1, 7.55, 8.0].map((at) => ({ at, name: 'pop', opts: { vol: 0.15, pitch: 1.4 } })), ...[11.8, 12.3, 12.8, 13.3].map((at) => ({ at, name: 'pop', opts: { vol: 0.12, pitch: 1.1 } })), { at: 12.0, name: 'chime', opts: { vol: 0.25 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Xem cây bút sậy viết chữ', hotspot: { x: 960, y: 520 },
      sfx: [{ at: 0.3, name: 'hum', opts: { vol: 0.1, dur: 3 } }, ...[1.5, 2.2, 2.9, 3.6, 4.3, 5.0].map((at, i) => ({ at, name: 'pop', opts: { vol: 0.12, pitch: 1.2 + 0.06 * i } })), { at: 7.0, name: 'whoosh', opts: { vol: 0.15 } }, { at: 10.0, name: 'chirp', opts: { vol: 0.12 } }, { at: 14.0, name: 'chime', opts: { vol: 0.25 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Bấm để thấy bánh xe lăn', hotspot: { x: 1500, y: 620 },
      sfx: [{ at: 0.5, name: 'hum', opts: { vol: 0.12, dur: 2 } }, { at: 5.0, name: 'whoosh', opts: { vol: 0.15 } }, { at: 9.0, name: 'rumble', opts: { vol: 0.12, dur: 2 } }, ...[10.0, 10.5, 11.0, 11.5].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.12, pitch: 1.4 } })), { at: 15.4, name: 'chime', opts: { vol: 0.25 } }, { at: 17.0, name: 'chirp', opts: { vol: 0.15 } }] },
    { id: 'b5', duration: DUR[4], hint: 'Xem thư viện bằng đất sét', hotspot: { x: 900, y: 400 },
      sfx: [{ at: 0.3, name: 'hum', opts: { vol: 0.1, dur: 3 } }, ...[2.0, 2.8, 3.6, 4.4].map((at) => ({ at, name: 'sparkle', opts: { vol: 0.15 } })), { at: 7.0, name: 'whoosh', opts: { vol: 0.15 } }, { at: 9.4, name: 'chime', opts: { vol: 0.3 } }, ...[14.2, 15.2, 16.2, 17.2].map((at) => ({ at, name: 'pop', opts: { vol: 0.12 } })), { at: 19.0, name: 'chime', opts: { vol: 0.2, pitch: 1.3 } }] },
    { id: 'b6', duration: DUR[5], hint: 'Xem lại cả chương nhỏ', hotspot: { x: 960, y: 420 }, recap: { title: 'Tóm tắt', at: { 0: 14, 1: 14, 2: 5, 3: 12, 4: 3 } },
      sfx: [...[1.0, 6.0, 9.0, 12.0, 17.0].map((at) => ({ at, name: 'chime', opts: { vol: 0.3 } })), { at: 20.0, name: 'whoosh', opts: { vol: 0.2 } }] },
  ],

  init(S, g) { K.bindImages(S, g); },

  init3d(T, S) {
    const { THREE, scene } = T;
    S.A = K.atmosphere(T, { preset: 'day', shadowBox: 30 });
    S.m4 = new THREE.Matrix4(); S.v3 = new THREE.Vector3(); S.q4 = new THREE.Quaternion(); S.s3 = new THREE.Vector3(); S.e4 = new THREE.Euler(); S.c1 = new THREE.Color();
    const sets = { plain: [buildPlain, PLAIN], store: [buildStore, STORE], rig: [buildRig, SCHOOL.map((v, i) => v + [0, 0, 0][i])], school: [buildSchool, SCHOOL], yard: [buildYard, YARD], street: [buildStreet, STREET], arch: [buildArchive, ARCH], museum: [buildMuseum, MUSEUM] };
    S.sets = {};
    for (const [k, [fn, pos]] of Object.entries(sets)) {
      const G = fn(T, S);
      G.position.set(pos[0] + G.position.x, pos[1], pos[2] + G.position.z);
      scene.add(G); S.sets[k] = G;
    }
  },

  render3d(T, b, t, S) {
    const set = setOf(b, t);
    for (const [k, G] of Object.entries(S.sets)) G.visible = k === set;
    const showLamp = false; void showLamp;
    // the rig sits at SCHOOL + (30, 0, 0): its camera keys are written in absolute coordinates of that group
    K.setCam(T, camFor(b, t), T.time, set === 'rig' || set === 'store' ? 0.03 : 0.1);
    let P, anchor = PLAIN, keyDist = 60;
    if (set === 'plain') { P = b < 0 ? PAL.haze : K.mixAtmo(T, PAL.haze, PAL.day, sseg(t, 0, 8)); anchor = add(PLAIN, -20, 0, 6); keyDist = 70; }
    else if (set === 'store') { P = PAL.room; anchor = add(STORE, 0, 0, 1); keyDist = 40; }
    else if (set === 'rig') { P = PAL.lamp; anchor = add(SCHOOL, 30, 0, 0); keyDist = 20; }
    else if (set === 'school') { P = PAL.lamp; anchor = add(SCHOOL, 0, 0, 1); keyDist = 36; }
    else if (set === 'yard') { P = PAL.gold; anchor = add(YARD, 0, 0, 1); keyDist = 30; }
    else if (set === 'street') { P = PAL.day; anchor = add(STREET, cartX(t), 0, 0); keyDist = 40; }
    else if (set === 'arch') { P = PAL.dusk; anchor = add(ARCH, 0, 0, 0); keyDist = 36; }
    else { P = PAL.museum; anchor = MUSEUM; keyDist = 30; }
    K.applyAtmosphere(T, S.A, P, { anchor, keyDist });
    if (set === 'plain') setPlain(T, b, t, S);
    else if (set === 'store') setStore(T, b, t, S);
    else if (set === 'rig') setRig(T, b, t, S);
    else if (set === 'school') setSchool(T, b, t, S);
    else if (set === 'yard') setYard(T, b, t, S);
    else if (set === 'street') setStreet(T, b, t, S);
    else if (set === 'arch') setArchive(T, b, t, S);
    else setMuseum(T, b, t, S);
  },

  render(g, b, t, S) {
    const T3 = g.three;
    if (b < 0) {
      g.text.era('Khoảng 6.000 năm trước', g.p(t, 0.2, 1.4), { sub: 'Chữ viết Lưỡng Hà' });
      K.motes(g, 'c08s02-intro', '#ffe2b0', 36, 0.3);
      return;
    }
    if (b === 0) {
      g.text.era('Khoảng 6.000 năm trước', g.p(t, 0.2, 1.4) * (1 - g.p(t, 4.5, 5.8)));
      if (T3) {
        K.pin(g, 'sông Ti-gơ-rơ', W(PLAIN, riverT(-10), 1, -10), 130, { alpha: win(t, 0.8, 6.0, 0.6), size: 34, border: '#9ad0ff' });
        K.pin(g, 'sông Ơ-phơ-rát', W(PLAIN, riverE(-10), 1, -10), 130, { alpha: win(t, 1.2, 6.0, 0.6), size: 34, border: '#9ad0ff' });
        K.pin(g, 'kênh dẫn nước', W(PLAIN, -32, 0, CANAL_Z), 110, { alpha: win(t, CUE[0][1] + 0.6, 12.0, 0.6), size: 32, border: '#8ad0e0' });
        K.pin(g, 'đào kênh', W(PLAIN, -33, 1.6, 12.2), 120, { alpha: win(t, CUE[0][1] + 1.6, 12.4, 0.6), size: 30, dx: 120, border: '#c8a070' });
        K.pin(g, 'U-rúc', W(PLAIN, 0, 6, -4), 120, { alpha: win(t, CUE[0][2] + 0.4, 21, 0.6), size: 36, border: '#ffd27a', dx: -170 });
        K.pin(g, 'đền trên nền cao', W(PLAIN, S.templeTop[0], S.templeTop[1], S.templeTop[2]), 70, { alpha: win(t, CUE[0][2] + 2.2, 21, 0.6), size: 30, border: '#ffd27a' });
      }
      K.chip(g, 'Lưỡng Hà = vùng đất giữa hai dòng sông', 960, 150, { size: 38, icon: '🌊', alpha: win(t, 0.6, 6.4, 0.6), border: '#ffd27a' });
      K.chip(g, 'nay thuộc I-rắc', 960, 215, { size: 28, alpha: win(t, 1.6, 6.4, 0.6), border: 'rgba(255,255,255,0.5)' });
      K.photoCard(g, 'zig', 1580, 340, 460, { rot: 0.02, caption: 'đền tháp ở Ua (đã được tu sửa)', alpha: win(t, 13.6, 20.4, 0.7) });
      return;
    }
    if (b === 1) {
      if (T3) {
        K.pin(g, 'kho lúa mạch', W(STORE, -3, 1.2, -2.6), 100, { alpha: win(t, 0.6, 5.0, 0.6), size: 30, border: '#e8c860' });
        K.pin(g, 'cừu', W(STORE, 11, 0.8, 5.3), 90, { alpha: win(t, 1.0, 6.0, 0.6), size: 30, border: '#e8e0c8' });
        K.pin(g, 'thẻ đếm bằng đất sét', W(STORE, -1.45, 0.7, 1.35), 110, { alpha: win(t, 6.4, 11.2, 0.6), size: 30, border: '#c8885a' });
        K.pin(g, 'hình bông lúa = lúa mạch', W(STORE, -0.7, 0.62, 1.3), 150, { alpha: win(t, 12.0, 17.4, 0.6), size: 28, border: '#e8c860', dx: -80 });
        K.pin(g, 'dấu tròn = số lượng', W(STORE, -0.3, 0.62, 1.25), 90, { alpha: win(t, 13.6, 17.4, 0.6), size: 28, border: '#c8a070', dx: 150 });
      }
      K.photoCard(g, 'cune', 1500, 340, 500, { rot: 0.02, caption: 'tấm đất sét ghi số, U-rúc · khoảng 5.000 năm', alpha: win(t, 12.4, 17.6, 0.7) });
      return;
    }
    if (b === 2) {
      const rig = t < CUT3;
      if (rig) {
        K.chip(g, 'hình vẽ → nét hình nêm', 960, 150, { size: 36, icon: '✍️', alpha: win(t, 3.6, 7.0, 0.5), border: '#ffd27a' });
        K.chip(g, 'cây sậy vót nhọn', 520, 780, { size: 30, alpha: win(t, 0.6, 4.4, 0.5), border: '#b0a058' });
        K.chip(g, 'đất sét ướt', 1400, 780, { size: 30, alpha: win(t, 0.8, 4.4, 0.5), border: '#a8754a' });
        if (T3) K.pin(g, 'nét hình nêm', W([SCHOOL[0] + 30, 0, SCHOOL[2]], 0.0, 0.92, 0.0), 140, { alpha: win(t, 4.6, 7.0, 0.4), size: 30, border: '#ffd27a' });
      } else {
        if (T3) {
          K.pin(g, 'thầy giáo', W(SCHOOL, -3.9, 1.9, 2.6), 90, { alpha: win(t, CUT3 + 0.8, 14, 0.6), size: 30, border: '#ffd27a' });
          K.pin(g, 'học trò', W(SCHOOL, -1.6, 1.15, 1.0), 120, { alpha: win(t, CUE[2][2] + 0.4, 17, 0.6), size: 30, border: '#c8d8ff' });
          K.pin(g, 'phơi khô dưới nắng', W(SCHOOL, 3.4, 0.8, -2.9), 120, { alpha: win(t, CUE[2][3], 20, 0.6), size: 28, border: '#ffcf8a' });
        }
        K.chip(g, 'trường chép chữ', 960, 150, { size: 34, icon: '🏫', alpha: win(t, CUT3 + 0.8, 14.0, 0.6), border: '#ffd27a' });
        K.photoCard(g, 'school', 1500, 340, 500, { rot: -0.02, caption: 'bài tập của học trò trên đất sét (bảo tàng)', alpha: win(t, 13.8, 20, 0.7) });
      }
      K.dip(g, t < CUT3 ? g.p(t, CUT3 - 0.8, CUT3 - 0.05) : 1 - g.p(t, CUT3 + 0.05, CUT3 + 0.8));
      return;
    }
    if (b === 3) {
      if (t < CUT4) K.chip(g, 'bánh xe làm gốm', 960, 150, { size: 36, icon: '🏺', alpha: win(t, 0.8, CUT4 - 0.4, 0.5), border: '#ffd27a' });
      else {
        K.chip(g, 'bánh xe kéo hàng', 960, 150, { size: 36, icon: '🛞', alpha: win(t, CUT4 + 1.0, 21, 0.6), border: '#ffd27a' });
        if (T3) K.pin(g, 'bánh gỗ nguyên tấm', W(STREET, cartX(t), 0.5, 0.9), 120, { alpha: win(t, CUT4 + 1.4, 15, 0.6), size: 28, border: '#c8a070' });
      }
      K.photoCard(g, 'wheel', 1500, 340, 500, { rot: 0.02, caption: 'bánh xe gỗ cổ nhất · Xlô-ven-ni-a · khoảng 5.000 năm', alpha: win(t, CUE[3][3] + 0.2, 21.4, 0.7) });
      K.dip(g, t < CUT4 ? g.p(t, CUT4 - 0.8, CUT4 - 0.05) : 1 - g.p(t, CUT4 + 0.05, CUT4 + 0.8));
      return;
    }
    if (b === 4) {
      if (t < CUT5) K.chip(g, 'hàng trăm nghìn tấm đất sét', 960, 150, { size: 36, icon: '📚', alpha: win(t, CUE[4][1], CUT5 - 0.2, 0.6), border: '#ffd27a' });
      else {
        g.text.factCard('Em có biết không?', ['Người Lưỡng Hà thích đếm theo nhóm 60.', '1 giờ = 60 phút, 1 phút = 60 giây'], g.p(t, CUE[4][2], CUE[4][2] + 0.8) * (1 - g.p(t, 21.0, 21.8)), { x: 140, y: 190, w: 700, icon: '✨' });
        clock(g, 1450, 420, 175, t);
      }
      K.dip(g, t < CUT5 ? g.p(t, CUT5 - 0.8, CUT5 - 0.05) : 1 - g.p(t, CUT5 + 0.05, CUT5 + 0.8));
    }
  },
};

/** Clock face with 60 marks; the hand goes round once between 14.1 s and 20 s (smooth). */
function clock(g, cx, cy, r, t) {
  const c = g.ctx;
  const a = win(t, CUE[4][3] + 0.3, 21.6, 0.6);
  if (a <= 0) return;
  c.save();
  c.globalAlpha = a;
  c.fillStyle = 'rgba(8,12,24,0.85)'; c.strokeStyle = '#ffd27a'; c.lineWidth = 4;
  c.beginPath(); c.arc(cx, cy, r + 20, 0, TAU); c.fill(); c.stroke();
  const shown = Math.round(60 * clamp((t - CUE[4][3]) / 3.0, 0, 1));
  for (let i = 0; i < 60; i++) {
    const an = (i / 60) * TAU - Math.PI / 2;
    const major = i % 5 === 0;
    c.strokeStyle = i < shown ? (major ? '#ffd27a' : '#c8b890') : 'rgba(255,255,255,0.12)';
    c.lineWidth = major ? 5 : 2.5;
    c.beginPath(); c.moveTo(cx + Math.cos(an) * (r - (major ? 22 : 12)), cy + Math.sin(an) * (r - (major ? 22 : 12))); c.lineTo(cx + Math.cos(an) * r, cy + Math.sin(an) * r); c.stroke();
  }
  const k = K.sseg(t, 14.1, 20.0);
  const an = k * TAU - Math.PI / 2;
  c.strokeStyle = '#ff9a58'; c.lineWidth = 7; c.lineCap = 'round';
  c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(an) * (r - 30), cy + Math.sin(an) * (r - 30)); c.stroke();
  c.fillStyle = '#ffd27a'; c.beginPath(); c.arc(cx, cy, 9, 0, TAU); c.fill();
  c.fillStyle = '#fff'; c.font = '700 34px "Segoe UI", system-ui, sans-serif'; c.textAlign = 'center';
  c.fillText('60 vạch', cx, cy + r + 62);
  c.restore();
}
