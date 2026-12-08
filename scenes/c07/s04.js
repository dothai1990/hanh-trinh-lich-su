/**
 * scenes/c07/s04.js — c07s04 "Homo sapiens và tranh hang động" (three.js, mode '3d', iteration 6).
 *
 * Role:      intro: dawn mist over dry North-African hills, a rocky outcrop catches the first light;
 *            b1 sunrise: a group of sapiens silhouettes walks onto the outcrop (stop-motion), one points
 *            at the horizon; the REAL Jebel Irhoud museum reconstruction card + the REAL skull-cast
 *            inset; b2 a snowy ice-age valley (conifers, river, light snowfall) with a rock shelter
 *            and a fire: stockier Neanderthal silhouettes scrape a hide on a frame (no animal), carry
 *            firewood and look after a child; the REAL Neanderthal (Gibraltar) reconstruction card;
 *            b3 a lamp-lit cave tunnel (bumpy umber walls, flickering torch light carried along): a
 *            sapiens grinds red ochre, puts a hand on the wall and blows paint — a hand stencil
 *            appears in 4 stepped frames, then more hands; the REAL Cueva de las Manos photo card;
 *            b4 the torch light travels along wall panels where the REAL Chauvet, Lascaux and
 *            Lascaux-deer replica photos are composited into the rock (light moves, the paintings never
 *            do); chips with the caves and dates, a replica note, the Indonesia wow chip; b5 evening
 *            at the shelter with sapiens: sewing with a bone needle, a bone flute, two children
 *            dancing by the fire, a reindeer herd far away with two walkers far behind it carrying
 *            walking sticks only; REAL bone-needle and bone-flute cards; b6 engine recap montage.
 *            People (2026-10-26 A+B pass, AGENTS rule 43): 3D people from ./_people.js (B rounded hominins and sapiens, A glTF
 *            walkers at mid distance); no silhouette sprites on the 3D stage (the 2D overlay pictograms keep C.drawBody).
 * Inputs:    3D scene contract (js/core/three3d.js header); kit js/fx3d/ (K); chapter helpers
 *            ./_lib.js (C: silhouettes, campfire, cavePanel compositor, stencil textures, animals);
 *            narration content/narration/c07.json; images c07/jebel_irhoud, c07/jebel_irhoud_skull,
 *            c07/neanderthal, c07/hand_stencils, c07/chauvet_horses, c07/lascaux_painting,
 *            c07/lascaux_megaloceros, c07/bone_needle, c07/bone_flute (bound in init).
 * Outputs:   default export scene module.
 * Invariants: render3d/render pure functions of (b, t); render3d resets every property it animates and
 *            never creates/disposes objects; figures step at 12 fps; labels at y <= ~820. Child safety
 *            (storyboard §4): no spears, no chase, no animal hurt, the hide hangs on a frame (no
 *            animal body), no Lascaux "shaft scene", Neanderthals "dần biến mất" (never defeated).
 *            Facts: Chauvet ~36.000 năm, Lascaux ~17.000 năm (replica photos, labelled), Cueva de las
 *            Manos card carries no date.
 * Failure:   without WebGL the engine shows its friendly 2D frame; render() tolerates g.three = null.
 */
import * as K from '../../js/fx3d/index.js';
import * as C from './_lib.js';
import * as Pe from './_people.js';

const { TAU, clamp, lerp, seg, sseg, win, step } = K;

const DUR = [17, 22, 21, 21, 20, 23];
const ICE = [700, 0, 0];      // ice-age valley + rock shelter (b2, b5)
const TUN = [-700, 0, 0];     // cave tunnel (b3, b4)
const off = (A, x, y, z) => [A[0] + x, A[1] + y, A[2] + z];

// ---------------------------------------------------------------------------------------
// land (pure)
// ---------------------------------------------------------------------------------------

function hfA(x, z) {
  let y = 2.2 * K.vnoise(x / 22, z / 22) + 0.5 * K.vnoise(x / 6, z / 6) - 1;
  y += 9 * Math.exp(-((x + 40) ** 2 + (z + 70) ** 2) / 1600) + 12 * Math.exp(-((x - 70) ** 2 + (z + 90) ** 2) / 2200);
  y += 2.6 * Math.exp(-(x * x + z * z) / 26);
  return y;
}
function colA(x, z, y) { const n = K.vnoise(x / 6, z / 6); return y > 3 ? [0.62, 0.5, 0.38] : [lerp(0.66, 0.54, n), lerp(0.52, 0.44, n), lerp(0.36, 0.3, n)]; }
function hfI(x, z) {
  let y = 0.6 * K.vnoise(x / 10, z / 10);
  y += 16 * K.smooth((-z - 5) / 8) * (0.7 + 0.5 * K.vnoise(x / 14, 1));
  y += 10 * K.smooth((z - 70) / 30);
  if (Math.abs(x) < 5 && z > -5 && z < 3) y = Math.min(y, 0.1 * K.vnoise(x, z));
  return y - 1.2 * Math.exp(-((z - 28) ** 2) / 30);
}
function colI(x, z, y) { const n = K.vnoise(x / 4, z / 4); return y > 4 && n < 0.45 ? [0.5, 0.5, 0.54] : [lerp(0.93, 0.84, n), lerp(0.95, 0.87, n), lerp(0.98, 0.92, n)]; }

// ---------------------------------------------------------------------------------------
// figures / timing (pure)
// ---------------------------------------------------------------------------------------

const GROUP = [{ x0: -11, x1: -0.6, z: 0.4 }, { x0: -12.5, x1: 0.8, z: -0.6 }, { x0: -13.5, x1: -1.8, z: -1.2 }, { x0: -12, x1: 1.6, z: 0.9, kid: true }];
function groupPos(i, t) {
  const G = GROUP[i];
  const ts = step(t, 12);
  const k = seg(ts, 0.6 + i * 0.4, 7.0 + i * 0.3);
  const x = lerp(G.x0, G.x1, k);
  return { x, z: G.z, y: hfA(x, G.z), moving: k > 0 && k < 1 };
}
// b3: torch bearer walks in (0..3.8), grinds ochre (3.8..8.6), hand + spray (8.7..11.6), lifts hand
const SPRAY = (t) => Math.floor(clamp((t - 8.9) / 0.65, 0, 4)) / 4;     // 4 stepped frames
const MORE = (t) => Math.floor(clamp((t - 13.0) / 1.2, 0, 3));          // more hands appear
const WALLX = 2.45;           // painted wall plane (tunnel-local x)
const PANELS = [{ key: 'chauvet', z: -15, w: 3.4 }, { key: 'lascaux', z: -21.5, w: 4.2 }, { key: 'deer', z: -27.5, w: 3.0 }];
const torchZ = (t) => lerp(-11, -27.8, sseg(t, 0.4, 18.5));   // b4 torch travel (tunnel-local z)

// ---------------------------------------------------------------------------------------
// camera + palette
// ---------------------------------------------------------------------------------------

function camFor(b, t) {
  if (b < 0) return { p: [-14, 3.6, 13], l: [2, 2.6, -3], f: 46 };
  if (b === 0) return K.dolly({ from: { p: [-14, 3.4, 12], l: [1, 2.8, -3], f: 46 }, to: { p: [-7.5, 3.3, 6.0], l: [0.5, 3.1, -1], f: 44 }, t0: 0, t1: DUR[0] })(t);
  if (b === 1) return K.dolly({ from: { p: off(ICE, 3.5, 2.6, 11), l: off(ICE, 0.4, 1.2, 0), f: 46 }, to: { p: off(ICE, 2.6, 2.1, 8), l: off(ICE, 0.2, 1.1, 0), f: 44 }, t0: 0, t1: DUR[1] })(t);
  if (b === 2) {
    return K.camAt([
      { t: 0, p: off(TUN, 0, 1.7, 8), l: off(TUN, 0.4, 1.5, -2), f: 50 },
      { t: 3.8, p: off(TUN, -0.6, 1.6, -1.6), l: off(TUN, 2.2, 1.3, -5.6), f: 48 },
      { t: 8.6, p: off(TUN, -0.7, 1.7, -2.6), l: off(TUN, WALLX, 1.7, -6.0), f: 46 },
      { t: 21, p: off(TUN, -0.9, 1.7, -2.4), l: off(TUN, WALLX, 1.8, -6.6), f: 46 },
    ], t);
  }
  if (b === 3) {
    const z = torchZ(t);
    return { p: off(TUN, -1.1, 1.75, z + 3.4), l: off(TUN, WALLX, 1.8, z - 0.9), f: 48 };
  }
  // b5: the camera stands in the open mouth of the shelter (z < 0 is INSIDE the half dome whose ceiling is ~2.4-3.5 m high; the old
  // pose at y 2.4 sat ON the ceiling = a dark slab, review M2). Keep y <= 1.6 and well away from the hill behind (z < -5).
  if (b === 4) return K.dolly({ from: { p: off(ICE, -1.5, 1.45, -3.7), l: off(ICE, 0.6, 1.0, 8), f: 56 }, to: { p: off(ICE, -1.2, 1.5, -3.3), l: off(ICE, 2.6, 1.1, 10), f: 54 }, t0: 0, t1: DUR[4] })(t);
  return { p: [0, 5, 10], l: [0, 0, 0], f: 45 };
}

const PAL = {
  mist: C.pal('dawn', { density: 0.014, exposure: 1.35, fog: '#b89a8a', mid: '#d8a088', sunDir: [1, 0.02, -0.25], sunAmt: 0.7, hemiI: 0.9 }),
  sunrise: C.pal('dawn', { density: 0.006, exposure: 1.3, mid: '#e8a080', key: '#ffb880', keyI: 2.0, sunDir: [1, 0.08, -0.25], sunAmt: 1, hemiI: 1.0 }),
  ice: C.pal('ice-age', { density: 0.012, exposure: 1.0, sunDir: [0.5, 0.25, -1], hemiI: 1.1 }),
  cave: { ...K.preset('night'), top: '#1a120c', mid: '#2a1c12', bot: '#120c08', fog: '#1a120a', density: 0.05, key: '#ffb070', keyI: 0.15, hemiSky: '#9a7a5a', hemiGround: '#2a1a10', hemiI: 0.6, stars: 0, exposure: 1.45 },
  evening: C.pal('dusk', { top: '#1a2444', mid: '#8a7aa0', bot: '#2a2a38', fog: '#6a7088', density: 0.01, exposure: 1.35, key: '#ffb890', keyI: 1.2, hemiSky: '#b0c0e0', hemiGround: '#5a5a68', hemiI: 1.1, sunDir: [0.6, 0.04, 1], sunAmt: 0.6 }),
};
function palFor(T, b, t) {
  if (b < 0) return PAL.mist;
  if (b === 0) return K.mixAtmo(T, PAL.mist, PAL.sunrise, sseg(t, 0, 5));
  if (b === 1) return PAL.ice;
  if (b === 2 || b === 3) return PAL.cave;
  return PAL.evening;
}
const setOf = (b) => (b <= 0 ? 'mor' : b === 1 || b === 4 ? 'ice' : 'tun');

// ---------------------------------------------------------------------------------------
// builders
// ---------------------------------------------------------------------------------------

function buildMorocco(T, S) {
  const { THREE } = T;
  const lo = T.quality < 0.75;
  const g = new THREE.Group();
  g.add(K.terrain(T, { w: 400, d: 400, nx: lo ? 56 : 84, nz: lo ? 56 : 84, hf: hfA, col: colA }));
  g.add(K.forest(T, { seed: 'c07s04-scrub', n: lo ? 40 : 70, area: [-90, -90, 90, 40], hf: hfA, kinds: ['round'], h: [0.7, 1.6], color: '#5a5a32', avoid: (x, z) => Math.hypot(x, z) < 9 || (x < -4 && x > -20 && Math.abs(z) < 5) }));
  [[0.6, -3.4, 1.8], [-3.6, -2.6, 1.3], [4.2, -0.4, 1.1], [-3.0, 2.2, 0.9], [5.4, -3.2, 1.4]].forEach(([x, z, r], i) => {
    const k = K.rock(T, { r, seed: 'c07s04-out' + i, color: '#a08068' }); k.position.set(x, hfA(x, z) - 0.2, z); k.scale.y = 0.75; k.castShadow = true; g.add(k);
  });
  S.group = GROUP.map((G, i) => {
    const hd = G.kid ? undefined : 'staff';
    const s = Pe.person(T, 'sapA', [{ p: 'staff', f: 0.12, hold: hd }, { p: 'staff', f: 0.62, hold: hd }, 'stand', { p: 'stand', f: 0.3 }], G.kid ? 1.15 : 1.72, { kid: !!G.kid, i });
    g.add(s);
    return s;
  });
  T.scene.add(g);
  S.mor = g;
}

function buildIce(T, S) {
  const { THREE } = T;
  const lo = T.quality < 0.75;
  const g = new THREE.Group();
  g.position.set(ICE[0], ICE[1], ICE[2]);
  g.add(K.terrain(T, { w: 400, d: 400, nx: lo ? 56 : 84, nz: lo ? 56 : 84, hf: hfI, col: colI }));
  S.river = K.waterPlane(T, { w: 400, d: 10, color: '#5a7a90', emissive: '#14202a', repeat: [30, 1] });
  S.river.position.set(0, -0.75, 28);
  g.add(S.river);
  g.add(K.forest(T, { seed: 'c07s04-pines', n: lo ? 40 : 70, area: [-120, 10, 120, 140], hf: hfI, kinds: ['conifer'], h: [4, 9], color: '#2e4a3a', avoid: (x, z) => Math.abs(z - 28) < 7 || (x > 4 && x < 46 && z > 36 && z < 66) || (Math.abs(x) < 10 && z < 14) }));
  g.add(C.ranges(T, { seed: 'c07s04-ice-mtn', n: 7, x0: -200, dx: 60, z: 170, depth: 30, h: [30, 50], r: [30, 44], color: '#6a7488', snow: '#f4f8fb' }));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(6, 18, 10, Math.PI, Math.PI, 0, Math.PI / 2), K.mat(T, '#7a7a80', { side: THREE.DoubleSide }));
  dome.scale.set(1.25, 0.62, 1.0); dome.position.set(0, -0.2, 0.4); dome.receiveShadow = true;
  const p = dome.geometry.attributes.position;
  const rr = T.rng('c07s04-dome');
  for (let i = 0; i < p.count; i++) { const k = 0.9 + rr() * 0.2; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
  dome.geometry.computeVertexNormals();
  g.add(dome);
  S.fire = C.campfire(T, { seed: 'c07s04-fire', embers: 80 });
  S.fire.position.set(0, 0, -0.6);
  g.add(S.fire);
  // hide frame (no animal): two posts, a bar, a hide
  const wood = K.mat(T, '#5a4028');
  for (const x of [1.6, 3.2]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.7, 5), wood); post.position.set(x, 0.85, 1.2); g.add(post); }
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.8, 5), wood); bar.rotation.z = Math.PI / 2; bar.position.set(2.4, 1.6, 1.2); g.add(bar);
  const hide = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.1, 4, 4), K.mat(T, '#9a7650', { side: THREE.DoubleSide }));
  hide.position.set(2.4, 1.0, 1.22); g.add(hide);
  // Neanderthals (b2)
  S.nean = [
    Pe.person(T, 'neander', [{ p: 'scrape', ph: 0.2, hold: 'stone' }, { p: 'scrape', ph: 0.7, hold: 'stone' }], 1.62, { i: 0 }),
    Pe.person(T, 'neander', [{ p: 'staff', ph: 0.25, hold: 'staff' }, { p: 'staff', ph: 0.75, hold: 'staff' }], 1.6, { i: 1 }),
    Pe.person(T, 'neander', [{ p: 'sit' }, { p: 'warm', ph: 0.3 }], 1.58, { i: 2 }),
    Pe.person(T, 'neander', [{ p: 'wave', ph: 0.1 }, { p: 'wave', ph: 0.4 }], 1.1, { kid: true, i: 3 }),
  ];
  // sapiens (b5): sewing, flute, two dancing children
  S.sap = [
    Pe.person(T, 'sapiens', [{ p: 'sew', ph: 0.2, hold: 'needle' }, { p: 'sew', ph: 0.7, hold: 'needle' }], 1.7, { i: 0, robe: '#7a5c3c' }),
    Pe.person(T, 'sapiens', [{ p: 'flute', ph: 0.2, hold: 'flute' }, { p: 'flute', ph: 0.7, hold: 'flute' }], 1.72, { i: 1, robe: '#8a6a48' }),
    Pe.person(T, 'sapiens', [{ p: 'dance', ph: 0.25 }, { p: 'dance', ph: 0.75 }], 1.15, { kid: true, i: 2 }),
    Pe.person(T, 'sapiens', [{ p: 'dance', ph: 0.75 }, { p: 'dance', ph: 0.25 }], 1.1, { kid: true, i: 3 }),
  ];
  S.nean.forEach((s) => g.add(s));
  S.sap.forEach((s) => g.add(s));
  S.herd = [0, 1, 2, 3, 4, 5].map(() => { const s = C.animalSprite(T, 'reindeer', 1.5, { rim: '#c8d4e8' }); g.add(s); return s; });
  S.followers = [0, 1].map(() => { const s = Pe.person(T, 'sapA', [{ p: 'staff', f: 0.12, hold: 'staff' }, { p: 'staff', f: 0.62, hold: 'staff' }], 1.7, { i: 1 }); g.add(s); return s; });
  // snowfall
  const n = lo ? 200 : 400;
  const rs = T.rng('c07s04-snow');
  S.snowBase = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { S.snowBase[i * 3] = (rs() - 0.5) * 30; S.snowBase[i * 3 + 1] = (rs() - 0.5) * 30 + 6; S.snowBase[i * 3 + 2] = rs(); }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  S.snow = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#ffffff', size: 3, sizeAttenuation: false, transparent: true, opacity: 0.85, depthWrite: false }));
  S.snow.frustumCulled = false; S.nSnow = n;
  g.add(S.snow);
  T.scene.add(g);
  S.ice = g;
}

function buildTunnel(T, S) {
  const { THREE } = T;
  const g = new THREE.Group();
  g.position.set(TUN[0], TUN[1], TUN[2]);
  const geo = new THREE.CylinderGeometry(3, 3, 64, 20, 24, true);
  geo.rotateX(Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 0.86 + 0.28 * K.vnoise(x * 0.7 + z * 0.3, y * 0.7 + z * 0.21);
    let nx = x * k, ny = y * k;
    if (nx > 2.3 && Math.abs(ny) < 1.3) nx = 2.5 + 0.06 * K.vnoise(z, y);        // smoother painted wall on the right
    p.setXYZ(i, nx, Math.max(ny, -1.75 + 0.1 * K.vnoise(x, z)), z);
  }
  geo.computeVertexNormals();
  const tun = new THREE.Mesh(geo, K.mat(T, '#7a5a40', { side: THREE.BackSide }));
  tun.position.set(0, 1.75, -22);
  g.add(tun);
  // painted panels (REAL photos composited into rock) on the right wall
  S.panels = PANELS.map((P) => { const c = C.cavePanel(T, S, P.key, { width: P.w, bend: 0.25 }); c.position.set(WALLX - 0.02, 1.85, P.z); c.rotation.y = -Math.PI / 2; g.add(c); return c; });
  // hand-stencil wall: one big red stencil (stepped spray) + more hands (red and black)
  const mkPlane = (tex, w, x, y, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w), new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.position.set(x, y, z); m.rotation.y = -Math.PI / 2;
    g.add(m);
    return m;
  };
  S.spray = mkPlane(C.stencilTex(T, '178,58,32', 'c07s04-st0'), 0.8, WALLX - 0.03, 1.75, -6.2);
  S.moreHands = [[1.35, -5.4, '178,58,32'], [2.15, -6.9, '30,20,16'], [1.4, -7.1, '160,70,30']].map(([y, z, col], i) => mkPlane(C.stencilTex(T, col, 'c07s04-st' + (i + 1)), 0.62, WALLX - 0.03, y, z));
  S.handOnWall = C.handSprite(T, C.handTex(T, 'flat', { color: '#2a1a10', rim: '#c89060' }), 0.5);
  g.add(S.handOnWall);
  S.ochre = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.06, 8), K.mat(T, '#7a6a5a'));
  S.ochre.position.set(1.2, 0.03, -4.6);
  S.pigment = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 5, 0, TAU, 0, Math.PI / 2), K.mat(T, '#b03a20', { emissive: '#3a0a04' }));
  S.pigment.position.set(1.2, 0.06, -4.6);
  g.add(S.ochre, S.pigment);
  S.painter = Pe.person(T, 'sapiens', [{ p: 'torch', ph: 0.25, hold: 'torch' }, { p: 'torch', ph: 0.75, hold: 'torch' }, { p: 'grind', ph: 0.2, hold: 'stone' }, { p: 'grind', ph: 0.7, hold: 'stone' }, 'wall', { p: 'spray', hold: 'reed' }, 'stand'], 1.7, { i: 0 });
  g.add(S.painter);
  S.tip = new THREE.Vector3();
  S.lamp = new THREE.PointLight('#ffa860', 20, 18, 1.3);
  S.lamp.castShadow = false;
  g.add(S.lamp);
  S.lampGlow = T.glow('#ffb060', 0.9, 0.95);
  g.add(S.lampGlow);
  T.scene.add(g);
  S.tun = g;
}

// ---------------------------------------------------------------------------------------
// per-frame helpers (pure)
// ---------------------------------------------------------------------------------------

const placeSprite = Pe.place;

function setSnow(S, time, amt) {
  const arr = S.snow.geometry.attributes.position.array, B = S.snowBase;
  for (let i = 0; i < S.nSnow; i++) {
    const k = (time * 0.06 + B[i * 3 + 2]) % 1;
    arr[i * 3] = B[i * 3] + 0.5 * Math.sin(time * 0.7 + i);
    arr[i * 3 + 1] = 10 * (1 - k);
    arr[i * 3 + 2] = B[i * 3 + 1];
  }
  S.snow.geometry.attributes.position.needsUpdate = true;
  S.snow.geometry.setDrawRange(0, Math.floor(S.nSnow * amt));
  S.snow.visible = amt > 0.01;
}

// ---------------------------------------------------------------------------------------
// module
// ---------------------------------------------------------------------------------------

export default {
  id: 'c07s04',
  mode: '3d',
  images: {
    jebel: 'c07/jebel_irhoud', skull: 'c07/jebel_irhoud_skull', nean: 'c07/neanderthal', hands: 'c07/hand_stencils',
    chauvet: 'c07/chauvet_horses', lascaux: 'c07/lascaux_painting', deer: 'c07/lascaux_megaloceros', needle: 'c07/bone_needle', flute: 'c07/bone_flute',
  },
  ambient: { name: 'wind', vol: 0.12 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Xem những người giống chúng ta', hotspot: { x: 960, y: 520 },
      sfx: [{ at: 0.3, name: 'wind', opts: { dur: 3, vol: 0.12 } }, { at: 1.5, name: 'chirp', opts: { vol: 0.25 } }, ...[3.0, 3.5, 4.0, 4.5].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.12 } })),
        { at: 8.2, name: 'chime', opts: { vol: 0.3 } }, { at: 10.6, name: 'sparkle', opts: { vol: 0.2 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Xem họ hàng ở xứ lạnh', hotspot: { x: 1250, y: 400 },
      sfx: [{ at: 0.3, name: 'wind', opts: { dur: 4, vol: 0.18 } }, { at: 3.0, name: 'fire', opts: { dur: 3, vol: 0.15 } }, ...[6.0, 6.5, 7.0].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.12 } })),
        { at: 7.4, name: 'chime', opts: { vol: 0.3 } }, { at: 14.0, name: 'hum', opts: { vol: 0.1 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Bấm để vào trong hang', hotspot: { x: 900, y: 480 },
      sfx: [{ at: 0.3, name: 'hum', opts: { vol: 0.12, dur: 6 } }, { at: 1.0, name: 'fire', opts: { dur: 2, vol: 0.1 } }, ...[4.4, 5.2, 6.0].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.15 } })),
        ...[9.0, 9.8].map((at) => ({ at, name: 'whoosh', opts: { vol: 0.2 } })), { at: 11.6, name: 'sparkle', opts: { vol: 0.2 } }, { at: 13.2, name: 'chime', opts: { vol: 0.3 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Xem tranh ngựa, bò trong hang', hotspot: { x: 1350, y: 450 },
      sfx: [{ at: 0.3, name: 'hum', opts: { vol: 0.1, dur: 6 } }, { at: 1.0, name: 'fire', opts: { dur: 3, vol: 0.1 } }, { at: 3.0, name: 'chime', opts: { vol: 0.3 } }, { at: 8.0, name: 'chime', opts: { pitch: 1.2, vol: 0.3 } },
        { at: 12.6, name: 'sparkle', opts: { vol: 0.25 } }, { at: 17.0, name: 'hum', opts: { vol: 0.1 } }] },
    { id: 'b5', duration: DUR[4], hint: 'Xem người xưa may áo, thổi sáo', hotspot: { x: 960, y: 560 },
      sfx: [{ at: 0.3, name: 'fire', opts: { dur: 4, vol: 0.12 } }, ...[3.0, 3.6, 4.2].map((at) => ({ at, name: 'pop', opts: { vol: 0.15 } })), ...[6.0, 6.5, 7.0, 7.5].map((at, i) => ({ at, name: 'chime', opts: { pitch: 1.5 + (i % 2) * 0.2, vol: 0.22 } })),
        { at: 12.0, name: 'chirp', opts: { vol: 0.15 } }, { at: 14.0, name: 'wind', opts: { dur: 3, vol: 0.1 } }] },
    { id: 'b6', duration: DUR[5], hint: 'Xem lại cả chương nhỏ', hotspot: { x: 960, y: 420 }, recap: { title: 'Tóm tắt' },
      sfx: [...[1.0, 6.2, 10.4, 12.4, 14.0].map((at) => ({ at, name: 'chime', opts: { vol: 0.3 } })), { at: 10.6, name: 'hum', opts: { vol: 0.1 } }, { at: 18.0, name: 'whoosh', opts: { vol: 0.2 } }] },
  ],

  init3d(T, S) {
    S.A = K.atmosphere(T, { preset: 'dawn', shadowBox: 30, stars: true, starSeed: 'c07s04-stars' });
    buildMorocco(T, S);
    buildIce(T, S);
    buildTunnel(T, S);
  },

  init(S, g) {
    K.bindImages(S, g);
  },

  render3d(T, b, t, S) {
    const time = T.time;
    const ts = step(t, 12);
    const set = setOf(b);
    S.mor.visible = set === 'mor';
    S.ice.visible = set === 'ice';
    S.tun.visible = set === 'tun';
    S.group.forEach((s) => { s.visible = false; });
    S.nean.forEach((s) => { s.visible = false; });
    S.sap.forEach((s) => { s.visible = false; });
    S.herd.forEach((s) => { s.visible = false; });
    S.followers.forEach((s) => { s.visible = false; });
    S.handOnWall.visible = false;
    S.painter.visible = false;
    // ---- camera + atmosphere
    K.setCam(T, camFor(b, t), time, set === 'tun' ? 0.03 : 0.1);
    K.applyAtmosphere(T, S.A, palFor(T, b, t), { anchor: set === 'ice' ? ICE : set === 'tun' ? TUN : [0, 0, 0] });
    // ---- Morocco
    if (set === 'mor') {
      GROUP.forEach((G, i) => {
        const P = groupPos(i, b < 0 ? 0 : t);
        const fr = P.moving ? Math.floor(ts * 4 + i) % 2 : i === 1 && t > 6 ? 3 : 2;
        placeSprite(S.group[i], P.x, P.y, P.z, fr, 1);
        S.group[i].visible = b === 0;
      });
    }
    // ---- ice valley (b2 Neanderthals, b5 sapiens)
    if (set === 'ice') {
      K.setWater(S.river, -0.75, time);
      C.setFire(S.fire, time, b === 1 ? 0.8 : 1.0, { lightI: b === 4 ? 18 : 10 });
      setSnow(S, time, b === 1 ? 1 : 0.25);
      if (b === 1) {
        placeSprite(S.nean[0], 1.6, hfI(1.6, 1.55), 1.55, Math.floor(ts * 2) % 2, { yaw: 1.2 });
        const wx = lerp(7, 1.0, seg(ts, 1.0, 9.0));
        placeSprite(S.nean[1], wx, hfI(wx, 2.6), 2.6, Math.floor(ts * 4) % 2, { yaw: -1.35 });
        placeSprite(S.nean[2], -1.7, hfI(-1.7, -0.5), -0.5, Math.floor(ts * 0.8) % 2, Pe.toward(-1.7, -0.5, 0, -0.6, 0.5));
        placeSprite(S.nean[3], -0.8, hfI(-0.8, 0.2), 0.2, Math.floor(ts * 1.2) % 2, Pe.toward(-0.8, 0.2, 0.6, 1.4, 0));
      } else {
        placeSprite(S.sap[0], -1.6, hfI(-1.6, 0.2), 0.2, Math.floor(ts * 3) % 2, Pe.toward(-1.6, 0.2, 0, -0.6, 0.4));
        placeSprite(S.sap[1], 1.7, hfI(1.7, -0.3), -0.3, Math.floor(ts * 2) % 2, Pe.toward(1.7, -0.3, 0, -0.6, 0.4));
        placeSprite(S.sap[2], -3.1, hfI(-3.1, 1.2), 1.2, Math.floor(ts * 4) % 2, { yaw: 2.6 });      // both dancing children stand well to the side of the flames: from the camera (looking +z, +x is screen-left) the fire is at x 0 (review M7: a child stood in the flame)
        placeSprite(S.sap[3], -1.0, hfI(-1.0, 2.8), 2.8, Math.floor(ts * 4 + 1) % 2, { yaw: 3.4 });
        const hk = seg(t, 0, 22);
        S.herd.forEach((s, i) => {
          const x = lerp(-6, 30, hk) + i * 2.6 - (i % 2) * 1.2, z = 50 + (i % 3) * 2.2;
          placeSprite(s, x, hfI(x, z), z, Math.floor(ts * 3 + i) % 2, 1);
        });
        S.followers.forEach((s, i) => {
          const x = lerp(-6, 30, hk) - 14 - i * 2.2, z = 52 + i * 1.5;
          placeSprite(s, x, hfI(x, z), z, Math.floor(ts * 3 + i) % 2, 1);
        });
      }
    }
    // ---- tunnel (b3 stencils, b4 paintings)
    if (set === 'tun') {
      const fl = C.flicker(time);
      if (b === 2) {
        // painter: walk in with the torch, grind ochre, hand on the wall, spray, step back
        let px = 0.4, pz = lerp(5, -3.6, seg(ts, 0, 3.8)), fr = Math.floor(ts * 4) % 2, dir = -1;
        if (ts >= 3.8 && ts < 8.6) { px = 0.75; pz = -4.6; fr = 2 + (Math.floor(ts * 3) % 2); dir = 1; }
        else if (ts >= 8.6) { px = 1.8; pz = -6.3; fr = ts < 11.6 ? (ts < 8.9 ? 4 : 5) : 6; dir = 1; }
        placeSprite(S.painter, px, 0, pz, fr, ts < 3.8 ? { yaw: 3.0 } : { yaw: 1.35 });
        const tp = ts < 3.8 ? Pe.tipOf(S.painter, 'torch', S.tip) : null;
        const lx = tp ? tp.x - TUN[0] : 0.2, lz = tp ? tp.z - TUN[2] : -4.0, ly = tp ? tp.y : 0.5;
        S.lamp.position.set(lx, ly + (tp ? 0.1 : 0), lz);
        S.lamp.intensity = 20 * fl;
        S.lampGlow.position.set(lx, ly + (tp ? 0.1 : -0.08), lz);
        S.lampGlow.scale.set(0.9 * fl, 0.9 * fl, 1);
        S.pigment.visible = S.ochre.visible = ts >= 3.8;
        const sp = SPRAY(t);
        S.spray.visible = sp > 0;
        S.spray.material.opacity = sp;
        S.handOnWall.visible = ts >= 8.6 && ts < 11.6;
        S.handOnWall.position.set(WALLX - 0.12, 1.78, -6.2);
        const m = MORE(t);
        S.moreHands.forEach((h, i) => { h.visible = i < m; h.material.opacity = 0.95; });
        S.panels.forEach((P) => { P.visible = true; });
      } else {
        const z = torchZ(t);
        S.spray.visible = true; S.spray.material.opacity = 1;
        S.moreHands.forEach((h) => { h.visible = true; });
        S.pigment.visible = S.ochre.visible = true;
        placeSprite(S.painter, 0.9, 0, z - 1.2, 0, -1);
        S.painter.visible = false;
        S.lamp.position.set(1.0, 1.9, z - 0.6);
        S.lamp.intensity = 24 * fl;
        S.lampGlow.position.set(1.0, 1.9, z - 0.6);
        S.lampGlow.scale.set(0.9 * fl, 0.9 * fl, 1);
        S.panels.forEach((P) => { P.visible = true; });
      }
    }
  },

  render(g, b, t, S) {
    const T3 = g.three;
    if (b < 0) {
      g.text.era('Khoảng 300.000 đến 12.000 năm trước', g.p(t, 0.2, 1.4), { sub: 'châu Phi lúc bình minh' });
      K.motes(g, 'c07s04-intro', '#ffd8c0', 28, 0.3);
      return;
    }
    if (b === 0) {
      g.text.era('Khoảng 300.000 đến 12.000 năm trước', g.p(t, 0.2, 1.2) * (1 - g.p(t, 3.5, 4.5)));
      K.chip(g, 'khoảng 300.000 năm trước, ở châu Phi', 960, 150, { size: 32, alpha: win(t, 1.0, 7.4), border: '#ffd27a' });
      K.chip(g, 'Homo sapiens = người tinh khôn', 960, 150, { size: 36, alpha: g.p(t, 8.2, 8.9), border: '#ffd27a' });
      K.photoCard(g, 'jebel', 1450, 380, 440, { rot: 0.02, alpha: g.p(t, 8.0, 8.8), caption: 'mô hình phục dựng' });
      K.photoCard(g, 'skull', 1700, 620, 190, { rot: -0.05, alpha: g.p(t, 10.4, 11.1), caption: 'hộp sọ' });
      K.chip(g, 'Ma-rốc', 1450, 640, { size: 28, icon: '📍', alpha: g.p(t, 10.4, 11.1), border: '#ffd27a' });
      return;
    }
    if (b === 1) {
      K.chip(g, 'người Nê-an-đéc-tan — họ hàng gần', 960, 150, { size: 34, alpha: g.p(t, 0.6, 1.3), border: '#a8c8ff' });
      K.photoCard(g, 'nean', 1450, 400, 460, { rot: 0.02, alpha: win(t, 7.0, 40), caption: 'mô hình phục dựng' });
      K.chip(g, 'sống ở châu Âu và châu Á lạnh giá', 1450, 620, { size: 26, alpha: win(t, 7.6, 11.2), border: '#a8c8ff' });
      K.chip(g, 'khoảng 40.000 năm trước: dần biến mất', 1450, 620, { size: 26, alpha: win(t, 11.6, 17.4), border: '#c8b090' });
      K.chip(g, 'nhiều người ngày nay mang chút gen của họ', 1450, 620, { size: 24, alpha: g.p(t, 17.8, 18.5), border: '#ffd27a' });
      return;
    }
    if (b === 2) {
      K.chip(g, 'đèn đá, sâu trong hang', 960, 150, { size: 32, alpha: win(t, 0.6, 3.8), border: '#ffb060' });
      K.chip(g, 'màu đỏ từ đất son', 760, 150, { size: 30, alpha: win(t, 4.0, 8.6), border: '#d0603a' });
      K.chip(g, 'màu đen từ than củi', 1160, 150, { size: 30, alpha: win(t, 4.6, 8.6), border: '#8a8a8a' });
      K.chip(g, 'áp tay, thổi màu xung quanh', 960, 150, { size: 32, alpha: win(t, 8.8, 13.0), border: '#d0603a' });
      K.photoCard(g, 'hands', 1420, 400, 600, { rot: 0.02, alpha: g.p(t, 13.2, 14.0), caption: 'ảnh thật · bàn tay trên vách hang ở Argentina' });
      K.chip(g, '“tôi đã ở đây”', 960, 150, { size: 34, alpha: g.p(t, 13.2, 13.9), border: '#ffd27a' });
      return;
    }
    if (b === 3) {
      if (T3) {
        const at = (i) => ({ x: TUN[0] + WALLX, y: 2.9, z: PANELS[i].z });
        K.pin(g, 'hang Chauvet (Pháp) · khoảng 36.000 năm', at(0), 60, { alpha: win(t, 2.8, 9.4), size: 28, border: '#ffd27a' });
        K.pin(g, 'hang Lascaux (Pháp) · khoảng 17.000 năm', at(1), 60, { alpha: win(t, 7.6, 13.0), size: 28, border: '#ffd27a' });
        K.pin(g, 'hươu lớn · Lascaux', at(2), 60, { alpha: win(t, 13.4, 40), size: 28, border: '#ffd27a' });
      }
      K.chip(g, 'ngựa · bò rừng · hươu', 960, 150, { size: 32, alpha: win(t, 0.4, 2.6), border: '#ffb060' });
      K.chip(g, 'ảnh bản sao', 230, 790, { size: 24, alpha: g.p(t, 3.0, 3.6), border: '#c8b090' });
      K.chip(g, 'Hang thật đã đóng cửa để giữ tranh — người ta tham quan bản sao', 960, 790, { size: 24, alpha: win(t, 7.4, 12.2), border: '#c8b090' });
      K.chip(g, 'In-đô-nê-xi-a, gần Việt Nam · hơn 45.000 năm', 960, 150, { size: 32, icon: '📍', alpha: g.p(t, 13.6, 14.3), border: '#ffd27a' });
      return;
    }
    if (b === 4) {
      K.photoCard(g, 'needle', 400, 330, 360, { rot: -0.03, alpha: win(t, 2.9, 8.6, 0.6), caption: 'ảnh thật · kim khâu bằng xương' });
      K.photoCard(g, 'flute', 1520, 330, 380, { rot: 0.03, alpha: win(t, 4.6, 8.6, 0.6), caption: 'ảnh thật · sáo xương' });
      if (T3) K.pin(g, 'đàn tuần lộc ở xa', { x: ICE[0] + lerp(-6, 30, seg(t, 0, 22)) + 6, y: 2.2, z: 51 }, 70, { alpha: win(t, 8.8, 12.6), size: 26, border: '#a8c8ff' });
      K.chip(g, 'hái cây, cùng nhau đi tìm đồ ăn', 960, 150, { size: 30, alpha: win(t, 8.8, 12.6), border: '#c8b090' });
      K.chip(g, 'nhảy múa quanh lửa', 960, 150, { size: 32, alpha: win(t, 12.8, 16.0), border: '#ffb060' });
      K.chip(g, 'thông minh và sáng tạo như chúng ta', 960, 150, { size: 32, alpha: g.p(t, 16.1, 16.8), border: '#ffd27a' });
    }
  },
};
