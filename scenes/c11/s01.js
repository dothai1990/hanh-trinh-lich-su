/**
 * scenes/c11/s01.js — c11s01 "Máy bay" (Kitty Hawk 1903, khoảng 120 năm trước), three.js (mode '3d').
 *
 * Role:      intro + b1 the dream of flying on a golden hill: birds soar, a child (B, rounded person) flaps her
 *            arms, Leonardo's real sketch floats beside her, the 1783 balloon (real print, billboard) rises
 *            with a sheep, a duck and a rooster and comes back down; b2 the Wright brothers' workshop (two
 *            bicycles, a window, a lamp), a dune with birds and a glider, a home-made wind tunnel with
 *            streamlines, a small engine, the two brothers; b3 17/12/1903 at Kitty Hawk: cold dawn beach,
 *            the Flyer (built in code) on its wooden rail, propellers spin, it runs, lifts off and flies 12 s
 *            (real photo card fades in), the counter ticks 1..12, Wilbur's long flight as a dotted line;
 *            b4 the 37 m flight line on the sand against a big airliner's 60 m wingspan (code-built, no
 *            brand); b5 a lit globe: the 1919 Atlantic crossing, then Hà Nội -> TP. Hồ Chí Minh by plane
 *            (2 h) against a tiny walker (more than a month); b6 engine recap montage (beat.recap).
 * Inputs:    3D scene contract (js/core/three3d.js header); kit js/fx3d (via ./_lib.js); narration
 *            content/narration/c11.json (c11s01, 6 beats). CUE* = sentence starts (s) estimated from the mp3
 *            durations. Real images: c11/leonardo_sketch (3D card), c11/montgolfier (billboard),
 *            c11/wright_flyer (overlay card). Everything else (hill, beach, Flyer, glider, airliner,
 *            workshop, wind tunnel, globe) is drawn in three.js.
 * Outputs:   default export scene module.
 * Invariants: render3d and render are pure functions of (b, t) (T.time / g.time derive from them);
 *            render3d resets every property it animates in every frame and never creates or disposes
 *            objects; people (A+B, ./_lib_a.js) step at 12 fps; counts follow T.quality; labels at y <= ~850.
 *            Four sets far apart (hill, shop, beach, globe), only one visible per frame.
 * Failure:   without WebGL the engine shows its friendly 2D frame; render() tolerates g.three = null.
 */
import * as L from './_lib.js';
import * as PE from './_lib_a.js';

const { K, TAU, clamp, lerp, seg, sseg, smooth, win, step, vnoise } = L;

// NOTE: keep in step with the literal `duration:` values of the beats below (tools/shots.py reads those).
const DUR = [23, 21, 24, 18, 14.3, 23.8];
const CUE1 = [0.3, 6.0, 13.6, 20.9];
const CUE2 = [0.3, 3.8, 9.0, 14.4, 17.5];
const CUE3 = [0.3, 9.1, 12.4, 15.2, 20.9];
const CUE4 = [0.3, 3.3, 10.0, 11.2];
const CUE5 = [0.3, 6.4];

const HILL_O = [0, 0, 0], SHOP_O = [-400, 0, 0], BEACH_O = [400, 0, 0], GLOBE_O = [0, 0, 600];
const at = (o, x, y, z) => [o[0] + x, o[1] + y, o[2] + z];

// ---------------------------------------------------------------------------------------
// land (pure)
// ---------------------------------------------------------------------------------------

const HILLTOP = [10, -8];
const hfH = K.hillsHF([[10, -8, 8, 15], [-34, -34, 11, 20], [46, -30, 13, 18], [-64, -8, 6, 14], [64, 12, 5, 14]], { floor: 0, base: 0.35, noise: 7 });
const colH = K.groundRamp({ low: '#7e9c48', high: '#4a7a34', hLow: 0.4, hHigh: 7 });
const BALLOON0 = [-14, -6];

const GY = 0.25;     // beach ground height on the flat strip
const LZ = 17;       // depth (z) of the 37 m flight line in b4
const DUNE = [-22, -36];
function hfB(x, z) {
  const flat = 1 - smooth((Math.abs(z - 6) - 24) / 14);
  let y = GY + (1 - flat) * (0.5 * vnoise(x / 6, z / 6) + 4.5 * vnoise(x / 38 + 3, z / 30 + 1) * smooth((-z - 8) / 30));
  y += 10 * Math.exp(-(((x - DUNE[0]) ** 2) + ((z - DUNE[1]) ** 2)) / 320);
  y -= 4.5 * smooth((z - 50) / 16);
  return y;
}
const colB = K.groundRamp({ low: '#d9bf86', high: '#ecd9a4', hLow: 0, hHigh: 8 });

// ---------------------------------------------------------------------------------------
// timelines (pure)
// ---------------------------------------------------------------------------------------

const RAIL = [-16, -2];
const FLIGHT_X1 = 35;       // 37 m after the end of the rail
const T_RUN = 4.4, T_LIFT = CUE3[1], T_LAND = 21.1;

/** The Flyer of b3: {x, y (above the skid rest), pitch, run (0..1 prop speed), flying}. */
function flyerAt(b, t) {
  if (b !== 2) return { x: 0, y: 0, pitch: 0, run: 0, flying: false };
  let x, y = 0, pitch = 0, run = 0;
  if (t < T_RUN) { x = RAIL[0]; run = seg(t, 3.0, T_RUN) * 0.6; }
  else if (t < T_LIFT) { const u = seg(t, T_RUN, T_LIFT); x = lerp(RAIL[0], RAIL[1], u * u); run = 1; }
  else if (t < T_LAND) {
    const u = seg(t, T_LIFT, T_LAND);
    x = lerp(RAIL[1], FLIGHT_X1, u);
    y = 2.5 * sseg(t, T_LIFT, T_LIFT + 2.2) * (1 - sseg(t, T_LAND - 1.5, T_LAND)) + 0.4 * Math.sin((t - T_LIFT) * 1.3) * seg(t, T_LIFT + 2, T_LAND - 2);
    pitch = 0.07 * Math.sin((t - T_LIFT) * 1.3 + 0.5) * seg(t, T_LIFT + 2, T_LAND - 2) + 0.12 * sseg(t, T_LIFT, T_LIFT + 1.2) * (1 - sseg(t, T_LIFT + 1.2, T_LIFT + 2.8));
    run = 1;
  } else { x = FLIGHT_X1; run = 1 - sseg(t, T_LAND, T_LAND + 2.5); }
  return { x, y, pitch, run, flying: t >= T_LIFT && t < T_LAND };
}

/** The balloon of b1 (local hill coordinates). */
function balloonAt(t) {
  const rise = sseg(t, CUE1[2] + 0.2, CUE1[2] + 5.2), down = sseg(t, 20.5, 22.9);
  const h = 11 * rise * (1 - down);
  return { x: BALLOON0[0] + 5 * rise * (1 - down) + 1.5 * Math.sin(t * 0.5) * rise, y: hfH(BALLOON0[0], BALLOON0[1]) + h, z: BALLOON0[1] };
}

// the glider of b2 (beach, local): from the dune top down the slope
function gliderAt(t) {
  const u = seg(t, 5.9, 9.0);
  const p0 = [DUNE[0] + 2, 10.6, DUNE[1] + 4], p1 = [8, 1.3, -4];
  return { p: [lerp(p0[0], p1[0], u), lerp(p0[1], p1[1], u) + 0.5 * Math.sin(u * 5), lerp(p0[2], p1[2], u)], yaw: Math.atan2(-(p1[2] - p0[2]), p1[0] - p0[0]) };
}

// ---------------------------------------------------------------------------------------
// canvas art
// ---------------------------------------------------------------------------------------

function fabricTex(c, w, h) {
  c.fillStyle = '#efe6cc'; c.fillRect(0, 0, w, h);
  c.strokeStyle = 'rgba(120,96,56,0.55)'; c.lineWidth = 2;
  for (let y = 10; y < h; y += 24) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
  c.strokeStyle = 'rgba(120,96,56,0.7)'; c.lineWidth = 4; c.strokeRect(1, 1, w - 2, h - 2);
}
function plankTex(c, w, h) {
  c.fillStyle = '#7a5a36'; c.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 32) {
    c.fillStyle = `rgba(${40 + (x * 7) % 30},28,14,0.35)`; c.fillRect(x, 0, 3, h);
    for (let y = (x * 3) % 90; y < h; y += 110) { c.fillStyle = 'rgba(30,20,10,0.25)'; c.fillRect(x + 3, y, 29, 2); }
  }
}
function animalTex(c, w, h, kind) {
  const u = w / 100;
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.fillStyle = '#1a1a1a'; c.strokeStyle = '#1a1a1a';
  if (kind === 'sheep') {
    c.fillStyle = '#f2efe6';
    for (const [x, y, r] of [[34, 52, 19], [52, 46, 21], [68, 54, 17], [46, 62, 17], [60, 64, 15], [30, 66, 12]]) { c.beginPath(); c.arc(x * u, y * u, r * u, 0, TAU); c.fill(); }
    c.fillStyle = '#2a2622'; c.beginPath(); c.ellipse(80 * u, 56 * u, 9 * u, 11 * u, 0.2, 0, TAU); c.fill();
    c.lineWidth = 5 * u; c.strokeStyle = '#2a2622';
    for (const x of [38, 46, 62, 70]) { c.beginPath(); c.moveTo(x * u, 74 * u); c.lineTo(x * u, 92 * u); c.stroke(); }
  } else if (kind === 'duck') {
    c.fillStyle = '#f0cc3a';
    c.beginPath(); c.ellipse(46 * u, 62 * u, 27 * u, 19 * u, 0, 0, TAU); c.fill();
    c.beginPath(); c.arc(70 * u, 38 * u, 13 * u, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(18 * u, 56 * u); c.lineTo(8 * u, 44 * u); c.lineTo(26 * u, 52 * u); c.fill();
    c.fillStyle = '#e8883a'; c.beginPath(); c.moveTo(80 * u, 38 * u); c.lineTo(94 * u, 42 * u); c.lineTo(80 * u, 46 * u); c.fill();
    c.fillStyle = '#1a1a1a'; c.beginPath(); c.arc(73 * u, 35 * u, 2.5 * u, 0, TAU); c.fill();
    c.strokeStyle = '#e8883a'; c.lineWidth = 4 * u;
    for (const x of [40, 52]) { c.beginPath(); c.moveTo(x * u, 78 * u); c.lineTo(x * u, 92 * u); c.stroke(); }
  } else {
    c.fillStyle = '#c8683a';
    c.beginPath(); c.ellipse(44 * u, 62 * u, 24 * u, 19 * u, -0.3, 0, TAU); c.fill();
    c.beginPath(); c.arc(66 * u, 36 * u, 11 * u, 0, TAU); c.fill();
    c.fillStyle = '#d8402a'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc((61 + i * 5) * u, 24 * u, 5 * u, 0, TAU); c.fill(); }
    c.fillStyle = '#f0b02a'; c.beginPath(); c.moveTo(75 * u, 36 * u); c.lineTo(88 * u, 40 * u); c.lineTo(75 * u, 43 * u); c.fill();
    c.fillStyle = '#2a4a6a'; c.beginPath(); c.moveTo(22 * u, 52 * u); c.quadraticCurveTo(4 * u, 28 * u, 14 * u, 16 * u); c.quadraticCurveTo(20 * u, 34 * u, 30 * u, 46 * u); c.fill();
    c.strokeStyle = '#e8883a'; c.lineWidth = 4 * u;
    for (const x of [38, 50]) { c.beginPath(); c.moveTo(x * u, 78 * u); c.lineTo(x * u, 92 * u); c.stroke(); }
  }
}

// ---------------------------------------------------------------------------------------
// small builders
// ---------------------------------------------------------------------------------------

function rod(T, m, a, b, r = 0.02) {
  const { THREE } = T;
  const va = new THREE.Vector3(a[0], a[1], a[2]), vb = new THREE.Vector3(b[0], b[1], b[2]);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, va.distanceTo(vb), 5), m);
  mesh.position.copy(va).add(vb).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
  return mesh;
}

/** The 1903 Flyer (biplane, pusher propellers, front elevator, rudder, lying pilot) or a plain glider. Nose = +x. */
function buildFlyer(T, { glider = false } = {}) {
  const { THREE } = T;
  const g = new THREE.Group();
  const fab = T.canvasTexture(64, 512, (c) => fabricTex(c, 64, 512));
  const wingMat = new THREE.MeshStandardMaterial({ map: fab, color: '#ffffff', roughness: 0.9, emissive: '#2a2216', side: THREE.DoubleSide });
  const wood = K.mat(T, '#a07a48');
  const dark = K.mat(T, '#2c2c34');
  const wg = new THREE.BoxGeometry(1.9, 0.07, 12.3);
  const up = new THREE.Mesh(wg, wingMat), lo = new THREE.Mesh(wg, wingMat);
  up.position.y = 1.8; lo.position.y = 0.35;
  g.add(up, lo);
  const sg = new THREE.CylinderGeometry(0.035, 0.035, 1.45, 5);
  const struts = new THREE.InstancedMesh(sg, wood, 16);
  const m4 = new THREE.Matrix4();
  let k = 0;
  for (const x of [-0.75, 0.75]) for (const z of [-5.6, -4, -2.4, -0.8, 0.8, 2.4, 4, 5.6]) { m4.makeTranslation(x, 1.075, z); struts.setMatrixAt(k++, m4); }
  g.add(struts);
  // front elevator (two stacked surfaces) and rear rudder
  const eg = new THREE.BoxGeometry(0.75, 0.05, 5);
  for (const y of [0.45, 1.15]) { const e = new THREE.Mesh(eg, wingMat); e.position.set(3.4, y, 0); g.add(e); }
  for (const z of [-2.2, 2.2]) g.add(rod(T, wood, [3.4, 0.45, z], [3.4, 1.15, z], 0.025));
  if (!glider) {
    for (const z of [-0.45, 0.45]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.5, 0.05), wingMat); r.position.set(-3.5, 1.0, z); g.add(r); }
    for (const z of [-0.7, 0.7]) g.add(rod(T, wood, [-3.5, 0.4, z], [0.8, 0.4, z], 0.03));
  } else {
    const t2 = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.05, 3.2), wingMat); t2.position.set(-3.2, 0.9, 0); g.add(t2);
    for (const z of [-0.7, 0.7]) g.add(rod(T, wood, [-3.2, 0.9, z], [0.8, 0.4, z], 0.03));
  }
  // skids
  for (const z of [-0.55, 0.55]) { const s = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.07, 0.1), wood); s.position.set(0.6, -0.12, z); g.add(s); g.add(rod(T, wood, [0.2, -0.1, z], [0.2, 0.35, z], 0.03)); g.add(rod(T, wood, [1.6, -0.1, z], [1.6, 0.35, z], 0.03)); }
  // pilot lying on the lower wing (faceless capsule) and the engine
  const pilot = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 1.1, 4, 8), K.mat(T, '#3a3430'));
  pilot.rotation.z = Math.PI / 2; pilot.position.set(0.5, 0.52, -0.2); g.add(pilot);
  const blades = [], discs = [];
  if (!glider) {
    const eng = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.35, 0.4), dark); eng.position.set(-0.3, 0.55, 0.55); g.add(eng);
    for (const z of [-2.2, 2.2]) {
      const bl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.6, 0.2), K.mat(T, '#8a6a3a'));
      bl.position.set(-1.4, 1.05, z); g.add(bl); blades.push(bl);
      const ds = new THREE.Mesh(new THREE.CircleGeometry(1.3, 24), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
      ds.rotation.y = Math.PI / 2; ds.position.set(-1.4, 1.05, z); g.add(ds); discs.push(ds);
    }
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  g.userData = { blades, discs };
  return g;
}

/** A big airliner (generic, no livery): nose = +z, wingspan 60 m, length 70 m. */
function buildJet(T) {
  const { THREE } = T;
  const g = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: '#eceae4', roughness: 0.55, metalness: 0.1, emissive: '#1c1c1c' });
  const grey = K.mat(T, '#9aa0aa', { flat: false, rough: 0.5 });
  const blue = K.mat(T, '#2f5f9f', { flat: false, rough: 0.6 });
  const fus = new THREE.Mesh(new THREE.CapsuleGeometry(3.1, 58, 6, 18), white);
  fus.rotation.x = Math.PI / 2; fus.position.set(0, 3.6, 0); g.add(fus);
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(3.14, 3.14, 52, 18, 1, true), blue);
  stripe.rotation.x = Math.PI / 2; stripe.scale.set(1, 1, 0.08); stripe.position.set(0, 3.6, 0); g.add(stripe);
  const cockpit = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.4, 3), K.mat(T, '#1c2a3c', { flat: false }));
  cockpit.position.set(0, 4.7, 27); g.add(cockpit);
  const wingShape = (rootC, tipC, span, sweep) => {
    const s = new THREE.Shape();
    s.moveTo(0, 0); s.lineTo(span, sweep); s.lineTo(span, sweep + tipC); s.lineTo(0, rootC); s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    return geo;
  };
  const wg = wingShape(11, 3.5, 30, 13), tg = wingShape(5, 2, 11, 5);
  for (const sx of [1, -1]) {
    const w = new THREE.Mesh(wg, grey); w.scale.x = sx; w.position.set(0, 2.2, 8); w.castShadow = true; g.add(w);
    const t2 = new THREE.Mesh(tg, grey); t2.scale.x = sx; t2.position.set(0, 3.8, -28); g.add(t2);
    for (const x of [10, 20]) {
      const e = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.0, 4.2, 12), K.mat(T, '#c8ccd2', { flat: false, rough: 0.4, metal: 0.3 }));
      e.rotation.x = Math.PI / 2; e.position.set(sx * x, 1.3, 8 - x * 0.45 + 2); g.add(e);
    }
  }
  const fin = new THREE.Shape(); fin.moveTo(0, 0); fin.lineTo(-9, 0); fin.lineTo(-4.5, 11); fin.lineTo(-1.5, 11); fin.closePath();
  const fg = new THREE.ExtrudeGeometry(fin, { depth: 0.5, bevelEnabled: false });
  const fm = new THREE.Mesh(fg, blue); fm.rotation.y = -Math.PI / 2; fm.position.set(-0.25, 6.2, -24); g.add(fm);
  // landing gear (struts + wheels)
  for (const [x, z] of [[0, 21], [-4.5, 2], [4.5, 2]]) {
    g.add(rod(T, grey, [x, 0.9, z], [x, 3.4, z], 0.22));
    const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.9, 12), K.mat(T, '#22242a'));
    wh.rotation.z = Math.PI / 2; wh.position.set(x, 0.9, z); g.add(wh);
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

function buildBiplane(T) {
  const { THREE } = T;
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: '#f0e8d0', roughness: 0.8, emissive: '#3a3020' });
  const inner = new THREE.Group();
  for (const y of [0.05, -0.05]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.025, 1.5), m); w.position.y = y; inner.add(w); }
  const f = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.04, 1.2, 6), K.mat(T, '#6a5a44')); f.rotation.z = Math.PI / 2; f.position.x = 0.1; inner.add(f);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.02, 0.6), m); tail.position.x = -0.6; inner.add(tail);
  inner.rotation.y = -Math.PI / 2;
  g.add(inner);
  return g;
}

function buildBike(T) {
  const { THREE } = T;
  const g = new THREE.Group();
  const steel = K.mat(T, '#2c3a48', { flat: false, rough: 0.5, metal: 0.4 });
  const tyre = K.mat(T, '#1c1c20', { flat: false });
  const wheels = [];
  for (const x of [-0.55, 0.55]) {
    const w = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.022, 6, 28), tyre);
    w.position.set(x, 0.36, 0); g.add(w); wheels.push(w);
    for (let i = 0; i < 3; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.006, 0.006), steel); sp.position.set(x, 0.36, 0); sp.rotation.z = (i * Math.PI) / 3; g.add(sp); }
  }
  const bb = [0, 0.33], rh = [-0.55, 0.36], fh = [0.55, 0.36], st = [-0.14, 0.82], ht = [0.4, 0.84];
  for (const [a, b] of [[rh, bb], [bb, st], [st, rh], [st, ht], [bb, ht], [ht, fh]]) g.add(rod(T, steel, [a[0], a[1], 0], [b[0], b[1], 0], 0.018));
  g.add(rod(T, steel, [0.4, 0.88, -0.28], [0.4, 0.88, 0.28], 0.016));
  const sd = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.1), tyre); sd.position.set(-0.17, 0.87, 0); g.add(sd);
  g.userData.wheels = wheels;
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// ---------------------------------------------------------------------------------------
// set builders
// ---------------------------------------------------------------------------------------

function buildHill(T, S) {
  const { THREE } = T;
  const q = T.quality;
  const g = new THREE.Group();
  g.position.set(HILL_O[0], HILL_O[1], HILL_O[2]);
  g.add(K.terrain(T, { w: 230, d: 170, nx: q < 0.75 ? 56 : 84, nz: q < 0.75 ? 44 : 64, hf: hfH, col: colH, z: -25 }));
  g.add(K.forest(T, { seed: 'c11s01-forest', n: 40, area: [-80, -70, 80, 6], hf: hfH, kinds: ['round', 'round', 'conifer'], h: [3, 6.5], color: '#3f7a3a',
    avoid: (x, z) => Math.hypot(x - HILLTOP[0], z - HILLTOP[1]) < 10 || Math.hypot(x - BALLOON0[0], z - BALLOON0[1]) < 10 || (z > -14 && Math.abs(x) < 30) }));
  // birds
  S.birdFrames = [1, 0.3, -0.7, 0.3].map((p) => K.silTex(T, 128, 64, (c, w, h) => L.drawBird(c, w, h, p, '#1c2230')));
  S.birds = Array.from({ length: 7 }, () => { const s = K.figureSprite(T, S.birdFrames, 2.6, 2, { fog: true }); g.add(s); return s; });
  // the child watching (arms up, flapping), Leonardo's sketch, the balloon print, three animals
  // the child watching (B: rounded child, arms flapping like wings), Leonardo's sketch, the balloon print, three animals
  S.kid = PE.personB(T, 'old', 1, { kid: true, height: 2.1, top: '#d8884a', bot: '#4a4a62', skin: '#e2b890', hair: '#2a1a10' });
  PE.place(S.kid, HILLTOP[0], hfH(HILLTOP[0], HILLTOP[1]), HILLTOP[1], -0.8);
  PE.groundBlob(T, S.kid, 0.9, 0.3);
  g.add(S.kid);
  S.leo = K.photoCard3d(T, S, 'leo', { width: 5.2, caption: 'bản vẽ thật', anchor: 'center' });
  g.add(S.leo);
  S.mont = K.photoBillboard(T, S, 'mont', { height: 14, anchor: 'bottom', transparent: true });
  g.add(S.mont);
  S.animals = ['sheep', 'duck', 'rooster'].map((kind) => {
    const s = K.figureSprite(T, [T.canvasTexture(128, 128, (c) => animalTex(c, 128, 128, kind))], 3.0, 1, { fog: true });
    g.add(s); return s;
  });
  S.hill = g;
}

function buildShop(T, S) {
  const { THREE } = T;
  const g = new THREE.Group();
  g.position.set(SHOP_O[0], SHOP_O[1], SHOP_O[2]);
  const floorTex = T.canvasTexture(256, 256, (c) => plankTex(c, 256, 256));
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(4, 3);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 12), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
  const wallM = new THREE.MeshStandardMaterial({ color: '#8a6a48', roughness: 1 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(16, 5.5), wallM); back.position.set(0, 2.75, -5); g.add(back);
  for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(12, 5.5), wallM); w.position.set(sx * 8, 2.75, 0); w.rotation.y = -sx * Math.PI / 2; g.add(w); }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(16, 12), new THREE.MeshStandardMaterial({ color: '#4a3a2a', roughness: 1 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.y = 5.5; g.add(ceil);
  // window with daylight
  const frame = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.6, 0.12), K.mat(T, '#4a3a28')); frame.position.set(-4.6, 3.0, -4.93); g.add(frame);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 2.2), new THREE.MeshBasicMaterial({ color: '#cfe6ff', fog: false })); sky.position.set(-4.6, 3.0, -4.86); g.add(sky);
  const dl = T.glow('#cfe6ff', 6, 0.35); dl.position.set(-4.6, 3.0, -4.4); g.add(dl);
  // bench along the back wall + shelf
  const bench = new THREE.Mesh(new THREE.BoxGeometry(11, 0.12, 1.3), K.mat(T, '#8a6a3c')); bench.position.set(0.5, 1.05, -4.1); g.add(bench);
  for (const x of [-4.6, 5.6]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.05, 1.1), K.mat(T, '#5a4428')); l.position.set(x, 0.52, -4.1); g.add(l); }
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(5, 0.1, 0.6), K.mat(T, '#6a4e2e')); shelf.position.set(4.2, 3.3, -4.65); g.add(shelf);
  for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.5 + 0.1 * (i % 3), 0.4), K.mat(T, ['#9a4a3a', '#3a5a7a', '#8a8a4a'][i % 3])); b.position.set(2.2 + i * 0.8, 3.6 + 0.05 * (i % 3), -4.65); g.add(b); }
  // bicycles (two standing, one hanging on the wall)
  S.bikes = [[-4.6, 0, -1.2, 0.35], [-2.6, 0, -2.4, -0.25]].map(([x, y, z, r]) => { const b = buildBike(T); b.position.set(x, y, z); b.rotation.y = r; g.add(b); return b; });
  const wallBike = buildBike(T); wallBike.position.set(6.4, 2.0, -3.2); wallBike.rotation.y = Math.PI / 2; wallBike.scale.setScalar(0.9); g.add(wallBike);
  // lamp (shade + glow + one warm point light)
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.45, 10, 1, true), K.mat(T, '#3a5a3a', { side: THREE.DoubleSide })); shade.position.set(0, 4.3, -1.2); g.add(shade);
  g.add(rod(T, K.mat(T, '#2a2a2a'), [0, 5.5, -1.2], [0, 4.5, -1.2], 0.02));
  S.lampGlow = T.glow('#ffcf8a', 5, 0.8); S.lampGlow.position.set(0, 4.0, -1.2); g.add(S.lampGlow);
  S.lamp = new THREE.PointLight('#ffcf8a', 0, 18, 1.4); S.lamp.position.set(SHOP_O[0], 4.0, SHOP_O[2] - 1.2); T.scene.add(S.lamp);   // root-level: constant light count (no shader recompiles between sets)
  // wind tunnel on the bench: wooden box with a glass front, a fan, streamlines, three wing shapes
  const tun = new THREE.Group(); tun.position.set(1.4, 1.11, -4.1); g.add(tun);
  const wm = K.mat(T, '#9a7444');
  for (const [w, h, d, x, y, z] of [[3.6, 0.05, 0.6, 0, 0, 0], [3.6, 0.05, 0.6, 0, 0.6, 0], [3.6, 0.6, 0.05, 0, 0.3, -0.3]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wm); m.position.set(x, y, z); tun.add(m); }
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.6), new THREE.MeshBasicMaterial({ color: '#bfe4ff', transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide })); glass.position.set(0, 0.3, 0.3); tun.add(glass);
  const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.05, 12), K.mat(T, '#3a3a40')); fan.rotation.z = Math.PI / 2; fan.position.set(-1.9, 0.3, 0); tun.add(fan);
  S.fanBlades = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.5, 0.06), K.mat(T, '#c8c8d0')); S.fanBlades.position.set(-1.95, 0.3, 0); tun.add(S.fanBlades);
  S.streaks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.34, 0.012, 0.012), new THREE.MeshBasicMaterial({ color: '#dff4ff', transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }), 26);
  tun.add(S.streaks);
  const foil = (kind) => {
    const s = new THREE.Shape();
    if (kind === 0) { s.moveTo(-0.3, -0.01); s.lineTo(0.3, -0.01); s.lineTo(0.3, 0.01); s.lineTo(-0.3, 0.01); }
    else if (kind === 1) { s.moveTo(-0.3, 0); s.quadraticCurveTo(0, 0.2, 0.3, 0); s.quadraticCurveTo(0, 0.09, -0.3, 0); }
    else { s.moveTo(-0.3, 0); s.quadraticCurveTo(-0.05, 0.22, 0.3, 0.02); s.quadraticCurveTo(0, -0.14, -0.3, 0); }
    s.closePath();
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: false }), K.mat(T, '#d8c8a0'));
    m.position.set(0, 0.3, -0.11); m.visible = false; tun.add(m); return m;
  };
  S.foils = [foil(0), foil(1), foil(2)];
  S.tun = tun;
  // the small engine on the left of the bench: block, cylinders, flywheel
  const eng = new THREE.Group(); eng.position.set(-2.6, 1.11, -4.0); g.add(eng);
  const blk = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.34, 0.45), K.mat(T, '#2c2c34', { flat: false, rough: 0.5, metal: 0.4 })); blk.position.y = 0.17; eng.add(blk);
  for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.22, 8), K.mat(T, '#5a5a64', { flat: false, metal: 0.4 })); c.position.set(-0.28 + i * 0.19, 0.45, 0); eng.add(c); }
  S.fly = new THREE.Group(); S.fly.position.set(0.55, 0.3, 0);
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 16), K.mat(T, '#44444c', { flat: false, metal: 0.4 })); wheel.rotation.x = Math.PI / 2; S.fly.add(wheel);
  for (let i = 0; i < 3; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.07), K.mat(T, '#c0b090')); sp.rotation.z = (i * Math.PI) / 3; S.fly.add(sp); }
  eng.add(S.fly);
  S.engine = eng;
  // the two brothers
  // the two brothers (B: rounded men in 1903 work clothes, flat caps)
  S.wilbur = PE.personB(T, 'old', 0, { height: 1.8, top: '#d8ccb4', bot: '#3a342c', skin: '#e0b894', hair: '#4a3220', cap: 'cap', capColor: '#3a3430' });
  S.orville = PE.personB(T, 'old', 2, { height: 1.72, top: '#8f94a2', bot: '#2e2a26', skin: '#d4a77c', hair: '#2a1a10', cap: 'cap', capColor: '#4a4038' });
  PE.place(S.wilbur, -1.2, 0, -2.6, 0.3); PE.place(S.orville, 1.2, 0, -2.7, -0.3);
  g.add(S.wilbur, S.orville);
  S.shop = g;
}

function buildBeach(T, S) {
  const { THREE } = T;
  const q = T.quality;
  const g = new THREE.Group();
  g.position.set(BEACH_O[0], BEACH_O[1], BEACH_O[2]);
  g.add(L.smoothTerrain(K.terrain(T, { w: 300, d: 190, nx: q < 0.75 ? 70 : 110, nz: q < 0.75 ? 44 : 70, hf: hfB, col: colB, x: 20, z: -10 })));
  S.sea = K.waveSurface(T, { w: 320, d: 90, nx: 36, nz: 8, color: '#4a7a8c', opacity: 0.92 });
  S.sea.position.set(20, -0.35, 72);
  g.add(S.sea);
  // wooden rail + ties
  const rail = new THREE.Mesh(new THREE.BoxGeometry(RAIL[1] - RAIL[0] + 6, 0.07, 0.2), K.mat(T, '#8a6a3c')); rail.position.set((RAIL[0] + RAIL[1]) / 2 - 1, GY + 0.04, 0); g.add(rail);
  const tieN = 18;
  const ties = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.05, 1.1), K.mat(T, '#6a4e2e'), tieN);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < tieN; i++) { m4.makeTranslation(RAIL[0] - 3 + i * 1.28, GY + 0.025, 0); ties.setMatrixAt(i, m4); }
  g.add(ties);
  S.rail = new THREE.Group(); S.rail.add(rail, ties); g.add(S.rail);
  const shack = new THREE.Group();
  const sw = new THREE.Mesh(new THREE.BoxGeometry(7, 3, 5), K.mat(T, '#9a7a52')); sw.position.y = 1.5; sw.castShadow = true;
  const sr = new THREE.Mesh(L.K.saddleRoof(T, 8, 6, 1.4, 0.0), K.mat(T, '#5a4636', { side: THREE.DoubleSide })); sr.position.y = 3;
  shack.add(sw, sr); shack.position.set(-34, GY, -10); shack.rotation.y = 0.2; g.add(shack);
  const nG = q < 0.75 ? 40 : 90, gr = new THREE.InstancedMesh(new THREE.ConeGeometry(0.22, 0.9, 4), K.mat(T, '#8a9a58'), nG), gm = new THREE.Matrix4();
  for (let i = 0; i < nG; i++) { const x = -60 + L.hash(i, 1) * 130, z = -34 + L.hash(i, 2) * 30; gm.compose(new THREE.Vector3(x, hfB(x, z) + 0.35, z), new THREE.Quaternion(), new THREE.Vector3(1, 0.7 + L.hash(i, 3), 1)); gr.setMatrixAt(i, gm); }
  g.add(gr);
  S.flyer = buildFlyer(T);
  S.flyer.position.set(RAIL[0], GY + 0.3, 0); g.add(S.flyer);
  S.trolley = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.1, 0.8), K.mat(T, '#5a4428')); g.add(S.trolley);
  S.glider = buildFlyer(T, { glider: true }); S.glider.scale.setScalar(0.8); g.add(S.glider);
  S.jet = buildJet(T);
  S.jet.visible = false; g.add(S.jet);
  // flight line markers (posts + ribbon), bar of the 60 m span, ghost line of Wilbur's flight
  S.posts = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3, 6), K.mat(T, '#ffe2a8', { rough: 0.6 })); g.add(m); const gl = T.glow('#ffe2a8', 2.4, 0.9); gl.position.y = 1.6; m.add(gl); return m; });
  S.ribbon = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }));
  S.ribbon.rotation.x = -Math.PI / 2; g.add(S.ribbon);
  S.over = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#9fd8ff', transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; g.add(m); return m; });
  S.ghost = L.glowLine(T, [[FLIGHT_X1, GY + 1.5, 0], [FLIGHT_X1 + 40, GY + 2.5, -6], [FLIGHT_X1 + 100, GY + 4, -18], [FLIGHT_X1 + 160, GY + 4, -28], [FLIGHT_X1 + 235, GY + 3, -22]], '#ffd27a', 0.9);
  g.add(S.ghost);
  S.kidB = PE.personB(T, 'now', 1, { kid: true, height: 1.5, top: '#6a8ab8', bot: '#3a4660', skin: '#e2b890', outline: false });   // b4: "em", watching the 37 m line (B)
  g.add(S.kidB);
  // b3: Wilbur and two helpers watch the Flyer from beside the rail (A people, 1903 coats; they face the Flyer)
  S.crew = [
    PE.personB(T, 'old', 1, { height: 1.78, top: '#4a4036', bot: '#2e2a26', skin: '#e0b894', hair: '#4a3220', cap: 'cap', capColor: '#3a3430' }),
    PE.personB(T, 'old', 3, { height: 1.72, top: '#3a3a44', bot: '#383438', skin: '#d4a77c', hair: '#2a1a10', cap: 'cap', capColor: '#4a4038' }),
    PE.personB(T, 'old', 4, { height: 1.7, top: '#5a4a3a', bot: '#322e2a', skin: '#c48f66', hair: '#1e140c', cap: 'brim', capColor: '#3a3430' }),
  ];
  S.crew.forEach((C) => { PE.groundBlob(T, C, 0.5, 0.35); g.add(C); });
  S.beach = g;
}

function buildGlobeSet(T, S) {
  const { THREE } = T;
  const g = new THREE.Group();
  S.globe = L.globe(T, { r: 12, map: { ocean: ['#2a6aa0', '#16467a'], land: ['#6a9a4a', '#a09858'] }, atmosphere: '#8cc4ff', haze: 0.4 });
  S.globe.position.set(GLOBE_O[0], GLOBE_O[1], GLOBE_O[2]);
  g.add(S.globe);
  const C = GLOBE_O;
  S.arcAtl = L.arcPoints([47.5, -53.5], [53.5, -9.5], 12, 0.22, 36, C);
  S.arcVn = L.arcPoints([21.03, 105.85], [10.78, 106.7], 12, 0.12, 24, C);
  S.lineAtl = L.glowLine(T, S.arcAtl, '#ffd27a', 0.95);
  S.lineVn = L.glowLine(T, S.arcVn, '#ffb347', 0.95);
  S.lineWalk = L.glowLine(T, S.arcVn.map((p) => { const d = [p[0] - C[0], p[1] - C[1], p[2] - C[2]]; const l = Math.hypot(...d); return [C[0] + d[0] / l * 12.05, C[1] + d[1] / l * 12.05, C[2] + d[2] / l * 12.05]; }), '#9fd8ff', 0.9);
  g.add(S.lineAtl, S.lineVn, S.lineWalk);
  S.planeA = buildBiplane(T); S.planeA.scale.setScalar(2.2);
  S.planeB = buildJet(T); S.planeB.scale.setScalar(0.02);
  S.planeB.traverse((o) => { o.castShadow = false; });
  const holderA = new THREE.Group(); holderA.add(S.planeA); S.holderA = holderA;
  const holderB = new THREE.Group();
  holderB.add(S.planeB); S.holderB = holderB;   // jet nose +z -> the holder's +z faces the target
  g.add(holderA, holderB);
  const dot = (c) => { const s = T.glow(c, 0.9, 0.95); g.add(s); return s; };
  S.dotHN = dot('#ffe2a8'); S.dotHCM = dot('#ffe2a8');
  S.dotHN.position.set(...L.latlon(21.03, 105.85, 12.05, C)); S.dotHCM.position.set(...L.latlon(10.78, 106.7, 12.05, C));
  // the tiny walker on the globe surface (B, upright along the surface normal, walks along the Hà Nội -> TP. Hồ Chí Minh line)
  S.walkerHolder = new THREE.Group();
  S.walker = PE.personB(T, 'now', 3, { height: 0.9, top: '#ffd89a', bot: '#2e3440', skin: '#e2b890', outline: false });
  S.walkerHolder.add(S.walker);
  g.add(S.walkerHolder);
  S.globeSet = g;
}

// ---------------------------------------------------------------------------------------
// atmosphere palettes
// ---------------------------------------------------------------------------------------

const PAL = {
  golden: { ...K.preset('golden'), lightDir: [-0.45, 0.5, 0.8], hemiI: 1.0 },
  day: { ...K.preset('day'), keyI: 2.4, hemiI: 1.1, lightDir: [-0.3, 0.9, 0.5] },
  shop: { ...K.preset('museum'), top: '#3a2a1c', mid: '#4a3624', bot: '#22180e', fog: '#2e2216', density: 0.002, key: '#ffd8a0', keyI: 0.9, hemiSky: '#e8c898', hemiGround: '#6a4a2a', hemiI: 1.5, exposure: 1.25, sunAmt: 0, stars: 0 },
  cold: { ...K.preset('dawn'), top: '#5a7aa8', mid: '#f2c8a0', bot: '#8a7a6c', fog: '#d8c0a8', density: 0.0042, key: '#ffdcae', keyI: 2.7, hemiSky: '#b4c6e4', hemiGround: '#9a8460', hemiI: 1.05, sunDir: [-0.85, 0.14, -0.45], sunAmt: 0.9, sunGlow: 0.9, exposure: 1.1, lightDir: [-0.5, 0.45, 0.8] },
  space: { ...K.preset('space'), hemiSky: '#8aa4d8', hemiGround: '#1a2030', hemiI: 0.9, keyI: 3.0, top: '#06091a', mid: '#0f1838', bot: '#050712', exposure: 1.3 },
};

function setOf(b, t) {
  if (b < 0 || b === 0) return 'hill';
  if (b === 1) return t < CUE2[1] || t >= CUE2[2] ? 'shop' : 'beach';
  if (b === 2 || b === 3) return 'beach';
  return 'globe';
}

// ---------------------------------------------------------------------------------------
// camera
// ---------------------------------------------------------------------------------------

const LEO = [2.0, 11.4, -8.0];
function camFor(b, t, S) {
  if (b < 0) return K.dolly({ from: { p: at(HILL_O, -26, 7, 22), l: at(HILL_O, 8, 7.5, -8), f: 44 }, to: { p: at(HILL_O, -18, 6.6, 18), l: at(HILL_O, 9, 8.2, -8), f: 42 }, t0: 0, t1: 4 })(t);
  if (b === 0) {
    return K.camAt([
      { t: 0, p: at(HILL_O, -18, 6.6, 18), l: at(HILL_O, 9, 8.2, -8), f: 42 },
      { t: CUE1[1] - 0.5, p: at(HILL_O, -14, 7.2, 17), l: at(HILL_O, 8, 9, -8), f: 40 },
      { t: CUE1[1] + 1.5, p: at(HILL_O, -6, 9.5, 12), l: at(HILL_O, 6, 10.2, -8), f: 40 },
      { t: CUE1[2] - 0.4, p: at(HILL_O, -7, 9.4, 12), l: at(HILL_O, 6, 10.2, -8), f: 40 },
      { t: CUE1[2] + 1.6, p: at(HILL_O, -30, 7.5, 24), l: at(HILL_O, -12, 6, -6), f: 46 },
      { t: CUE1[2] + 6.0, p: at(HILL_O, -30, 10, 26), l: at(HILL_O, -10, 11, -6), f: 46 },
      { t: DUR[0], p: at(HILL_O, -28, 8.5, 24), l: at(HILL_O, -9, 6, -6), f: 46 },
    ], t);
  }
  if (b === 1) {
    if (t < CUE2[1]) return K.dolly({ from: { p: at(SHOP_O, 3.2, 2.4, 6.6), l: at(SHOP_O, -2.5, 1.2, -2), f: 46 }, to: { p: at(SHOP_O, 0.4, 1.9, 5.0), l: at(SHOP_O, -3, 1.0, -2), f: 44 }, t0: 0, t1: CUE2[1] })(t);
    if (t < CUE2[2]) return K.camAt([
      { t: CUE2[1], p: at(BEACH_O, 16, 4.2, 16), l: at(BEACH_O, -8, 6, -16), f: 44 },
      { t: CUE2[2], p: at(BEACH_O, 12, 3.4, 12), l: at(BEACH_O, -4, 3.2, -12), f: 44 },
    ], t);
    if (t < CUE2[3]) return K.dolly({ from: { p: at(SHOP_O, 3.4, 2.5, -0.6), l: at(SHOP_O, 0.8, 1.35, -4.1), f: 44 }, to: { p: at(SHOP_O, 1.2, 1.9, -1.9), l: at(SHOP_O, 0.8, 1.35, -4.1), f: 38 }, t0: CUE2[2], t1: CUE2[3] })(t);
    if (t < CUE2[4]) return K.dolly({ from: { p: at(SHOP_O, -0.2, 2.2, -1.2), l: at(SHOP_O, -2.2, 1.3, -4.0), f: 42 }, to: { p: at(SHOP_O, -1.4, 1.8, -2.0), l: at(SHOP_O, -2.4, 1.3, -4.0), f: 36 }, t0: CUE2[3], t1: CUE2[4] })(t);
    return K.dolly({ from: { p: at(SHOP_O, 0.4, 1.7, 3.2), l: at(SHOP_O, 0, 1.0, -3), f: 44 }, to: { p: at(SHOP_O, 0.6, 1.9, 5.2), l: at(SHOP_O, 0, 1.2, -3), f: 46 }, t0: CUE2[4], t1: DUR[1] })(t);
  }
  if (b === 2) {
    const F = flyerAt(b, t);
    if (t < T_RUN + 0.2) return K.dolly({ from: { p: at(BEACH_O, -3, 2.4, 17), l: at(BEACH_O, -9, 1.9, 0), f: 46 }, to: { p: at(BEACH_O, -9, 1.9, 13), l: at(BEACH_O, -11, 1.6, 0), f: 44 }, t0: 0, t1: T_RUN })(t);
    const cx = Math.min(F.x, FLIGHT_X1) - 9, lx = Math.min(F.x, FLIGHT_X1) + 3;
    const ease = sseg(t, T_RUN, T_RUN + 1.6);
    const a = { p: at(BEACH_O, -9, 1.9, 13), l: at(BEACH_O, -11, 1.6, 0) };
    const bb = { p: at(BEACH_O, cx, 2.6 + 0.4 * F.y, 15), l: at(BEACH_O, lx, 1.8 + 0.5 * F.y, 0) };
    return { p: a.p.map((v, i) => lerp(v, bb.p[i], ease)), l: a.l.map((v, i) => lerp(v, bb.l[i], ease)), f: 42 };
  }
  if (b === 3) {
    return K.camAt([
      { t: 0, p: at(BEACH_O, 6, 7, 44), l: at(BEACH_O, 8, 1.5, 14), f: 46 },
      { t: CUE4[1], p: at(BEACH_O, 8, 8, 46), l: at(BEACH_O, 10, 1.5, 14), f: 46 },
      { t: CUE4[1] + 4.5, p: at(BEACH_O, 12.5, 66, 56), l: at(BEACH_O, 12.5, 2, 10), f: 50 },
      { t: DUR[3], p: at(BEACH_O, 12.5, 70, 58), l: at(BEACH_O, 12.5, 2, 10), f: 50 },
    ], t);
  }
  // b5 (index 4): orbit the globe: Atlantic, then Việt Nam
  const k = sseg(t, 5.6, 8.4);
  const lat = lerp(38, 17, k), lon = lerp(-32, 107, k), dist = lerp(46, 28, k);
  const p = L.latlon(lat, lon, dist, GLOBE_O);
  return { p, l: GLOBE_O.slice(), f: 42 };
}

// ---------------------------------------------------------------------------------------
// scene
// ---------------------------------------------------------------------------------------

export default {
  id: 'c11s01',
  mode: '3d',
  images: { leo: 'c11/leonardo_sketch', mont: 'c11/montgolfier', wright: 'c11/wright_flyer' },
  ambient: { name: 'wind', vol: 0.22 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: 23, hint: 'Xem khinh khí cầu chở cừu bay', hotspot: { x: 1100, y: 300 },
      sfx: [{ at: 0.5, name: 'chirp', opts: { vol: 0.3 } }, { at: CUE1[1] + 0.3, name: 'sparkle', opts: { vol: 0.25 } }, { at: CUE1[2] + 0.4, name: 'whoosh', opts: { vol: 0.3 } },
        { at: CUE1[2] + 2.8, name: 'pop', opts: { vol: 0.35, pitch: 1.2 } }, { at: CUE1[2] + 3.5, name: 'pop', opts: { vol: 0.35, pitch: 1.0 } }, { at: CUE1[2] + 4.2, name: 'pop', opts: { vol: 0.35, pitch: 0.85 } },
        { at: CUE1[3] + 0.6, name: 'chime', opts: { vol: 0.3 } }] },
    { id: 'b2', duration: 21, hint: 'Xem hai anh em nhà Wright', hotspot: { x: 700, y: 760 },
      sfx: [{ at: 1.0, name: 'pop', opts: { vol: 0.35 } }, { at: CUE2[1] + 0.2, name: 'wind', opts: { vol: 0.3, dur: 4 } }, { at: CUE2[2] + 0.2, name: 'hum', opts: { vol: 0.22, dur: 4, pitch: 0.7 } },
        ...[0, 1, 2, 3].map((i) => ({ at: CUE2[3] + 0.5 + i * 0.5, name: 'pop', opts: { vol: 0.3, pitch: 1 + i * 0.1 } })), { at: CUE2[4] + 0.3, name: 'chime', opts: { vol: 0.3 } }] },
    { id: 'b3', duration: 24, hint: 'Xem chiếc Flyer rời mặt đất', hotspot: { x: 1500, y: 500 },
      sfx: [{ at: 4.6, name: 'hum', opts: { vol: 0.35, dur: 8, pitch: 0.9 } }, { at: CUE3[1], name: 'whoosh', opts: { vol: 0.4 } }, { at: CUE3[3] + 0.3, name: 'chime', opts: { vol: 0.35 } },
        { at: CUE3[1] + 12, name: 'thud', opts: { size: 'small', vol: 0.35 } }] },
    { id: 'b4', duration: 18, hint: 'Xem chuyến bay đầu dài bao nhiêu', hotspot: { x: 500, y: 800 },
      sfx: [{ at: CUE4[1] + 0.2, name: 'whoosh', opts: { vol: 0.35 } }, { at: CUE4[1] + 2.3, name: 'chime', opts: { vol: 0.25 } }, { at: CUE4[3] + 0.3, name: 'sparkle', opts: { vol: 0.4 } }] },
    { id: 'b5', duration: 14.3, hint: 'Xem máy bay vượt Đại Tây Dương', hotspot: { x: 1650, y: 300 },
      sfx: [{ at: 1.0, name: 'whoosh', opts: { vol: 0.3 } }, { at: CUE5[1] + 2.0, name: 'whoosh', opts: { vol: 0.25, pitch: 1.3 } }, { at: CUE5[1] + 4.4, name: 'chime', opts: { vol: 0.25, pitch: 0.8 } }] },
    { id: 'b6', duration: 23.8, hint: 'Xem lại cả chương nhỏ', hotspot: { x: 300, y: 780 }, recap: { title: 'Tóm tắt' }, sfx: L.recapSfx(5, DUR[5]) },
  ],

  init3d(T, S) {
    S.A = K.atmosphere(T, { preset: 'golden', shadowBox: 45, shadowFar: 260, stars: true, starSeed: 'c11s01-stars' });
    buildHill(T, S);
    buildShop(T, S);
    buildBeach(T, S);
    buildGlobeSet(T, S);
    T.scene.add(S.hill, S.shop, S.beach, S.globeSet);
    S.q = new T.THREE.Quaternion(); S.m4 = new T.THREE.Matrix4(); S.v3 = new T.THREE.Vector3(); S.s3 = new T.THREE.Vector3(); S.up = new T.THREE.Vector3();
  },

  init(S, g) {
    K.bindImages(S, g);
  },

  render3d(T, b, t, S) {
    const time = T.time;
    const set = setOf(b, t);
    const { THREE } = T;
    S.hill.visible = set === 'hill';
    S.shop.visible = set === 'shop';
    S.beach.visible = set === 'beach';
    S.globeSet.visible = set === 'globe';
    S.lamp.intensity = 0;

    const pose = camFor(b, t, S);
    K.setCam(T, pose, time, set === 'shop' ? 0.04 : 0.12);

    // ---- atmosphere
    let P = PAL.golden, anchor = HILL_O;
    if (set === 'shop') { P = PAL.shop; anchor = at(SHOP_O, 0, 0, 0); S.lamp.intensity = 28; }
    else if (set === 'beach') {
      anchor = at(BEACH_O, b === 2 ? Math.min(flyerAt(b, t).x, FLIGHT_X1) : b === 3 ? 12 : 0, 0, 0);
      P = b === 2 ? PAL.cold : b === 3 ? PAL.day : K.mixAtmo(T, PAL.cold, PAL.day, 0.5);
    } else if (set === 'globe') {
      P = { ...PAL.space };
      const cp = T.camera.position;
      const d = [cp.x - GLOBE_O[0], cp.y - GLOBE_O[1], cp.z - GLOBE_O[2]];
      const l = Math.hypot(...d) || 1;
      P.sunDir = [d[0] / l + 0.55, d[1] / l + 0.5, d[2] / l - 0.15];
      anchor = GLOBE_O;
    } else if (b === 0) P = K.mixAtmo(T, PAL.golden, PAL.day, 0.35 * sseg(t, 12, 16));
    L.rig(T, S.A, P, { anchor, keyDist: set === 'globe' ? 80 : 60 });

    // ---- hill (intro + b1)
    if (set === 'hill') {
      S.birds.forEach((s, i) => {
        const dir = i % 2 ? 1 : -1, sp = 2.4 + 0.25 * i;
        const x = ((time * sp * dir + i * 31) % 140 + 140) % 140 - 70;
        s.position.set(x, 14 + (i % 3) * 3 + 1.4 * Math.sin(time * 0.5 + i), -26 - (i % 3) * 7);
        K.faceDir(s, dir > 0 ? 1 : -1);
        K.setFrame(s, K.frameAt(time, 5, 4, i));
      });
      const flap = b < 0 || (b === 0 && (t < CUE1[1] - 0.4 || t > CUE1[2] + 0.5));
      PE.poseB(S.kid, flap ? 'flap' : 'stand', step(time, 12), { speed: 1.5 });
      S.kid.visible = true;
      // Leonardo's sketch floats beside the child while the sentence about him runs
      const leoA = b === 0 ? win(t, CUE1[1] + 0.2, CUE1[2] - 0.2, 0.8) : 0;
      S.leo.visible = leoA > 0.01;
      S.leo.position.set(LEO[0], LEO[1] + 0.25 * Math.sin(time * 0.7), LEO[2]);
      K.faceCamera(S.leo, T.camera);
      K.setPhotoAlpha(S.leo, leoA);
      // balloon + animals
      const showB = b === 0 && t >= CUE1[2] - 0.4;
      S.mont.visible = showB;
      const bl = balloonAt(b === 0 ? t : 0);
      S.mont.position.set(bl.x, bl.y, bl.z);
      K.faceCamera(S.mont, T.camera);
      S.animals.forEach((a, i) => {
        const tp = CUE1[2] + 2.8 + i * 0.7;
        const u = seg(t, tp, tp + 0.5);
        a.visible = showB && b === 0 && u > 0;
        const hop = Math.abs(Math.sin(step(t, 12) * 6 + i * 2)) * 0.25;
        a.position.set(bl.x + (i - 1) * 2.4, bl.y + 0.4 + hop, bl.z + 0.8);
        a.scale.set(3.0 * u, 3.0 * u, 1);
      });
    }

    // ---- workshop
    if (set === 'shop') {
      const st = step(t, 12);
      S.bikes.forEach((bk, i) => bk.userData.wheels.forEach((w) => { w.rotation.z = (t < CUE2[1] ? st * 1.8 * (i ? -1 : 1) : 0); }));
      const inTun = t >= CUE2[2] && t < CUE2[3];
      S.tun.visible = true;
      const m4 = S.m4;
      const run = inTun || t >= CUE2[3] ? 1 : 0.2;
      for (let i = 0; i < 26; i++) {
        const row = i % 6, col = Math.floor(i / 6);
        const z = -0.2 + (row % 3) * 0.2, y = 0.1 + Math.floor(row / 3) * 0.2 + col * 0.0;
        const x = -1.75 + (((time * 2.1 * run + i * 0.77) % 3.5) + 3.5) % 3.5;
        const bump = 0.07 * Math.exp(-(x * x) / 0.18) * (y > 0.3 ? 1 : -1) * (inTun ? 1 : 0);
        m4.makeTranslation(x, y + 0.12 + bump, z); S.streaks.setMatrixAt(i, m4);
      }
      S.streaks.instanceMatrix.needsUpdate = true;
      S.streaks.visible = inTun;
      S.fanBlades.rotation.x = inTun ? st * 17 : 0;
      const fi = inTun ? Math.floor(seg(t, CUE2[2], CUE2[3]) * 6) % 3 : 1;
      S.foils.forEach((f, i) => { f.visible = i === fi; });
      S.fly.rotation.z = t >= CUE2[3] ? -st * 7 : 0;
      S.engine.visible = true;
      S.lampGlow.material.opacity = 0.7 + 0.1 * Math.sin(time * 1.3);
      const bro = t >= CUE2[4];
      S.wilbur.visible = S.orville.visible = bro;
      if (bro) { PE.poseB(S.wilbur, 'show', step(t, 12), { speed: 0.5 }); PE.poseB(S.orville, 'point', step(t, 12), { speed: 0.5, amount: 0.8 }); }
    }

    // ---- beach
    if (set === 'beach') {
      K.setWaves(S.sea, time, { amp: 0.25, len: 12, speed: 0.7 });
      const F = flyerAt(b === 2 ? b : -9, t);
      const fb = b === 2;
      S.rail.visible = fb;
      S.rail.position.set(0, 0, 0);
      // Flyer (b3) — parked at the start in b4 elsewhere
      S.flyer.visible = b === 2 || b === 3;
      if (b === 2) {
        S.flyer.position.set(F.x, GY + 0.3 + F.y, 0);
        S.flyer.rotation.set(0, 0, F.pitch);
        S.flyer.userData.blades.forEach((bl) => { bl.rotation.x = F.run > 0 ? step(time, 24) * 31 * F.run : 0; });
        S.flyer.userData.discs.forEach((d) => { d.material.opacity = 0.16 * F.run; });
        S.trolley.visible = !F.flying && t < T_LAND;
        S.trolley.position.set(F.x - 0.4, GY + 0.13, 0);
      } else if (b === 3) {
        S.flyer.position.set(-9, GY + 0.3, LZ);
        S.flyer.rotation.set(0, 0, 0);
        S.flyer.userData.blades.forEach((bl) => { bl.rotation.x = 0; });
        S.flyer.userData.discs.forEach((d) => { d.material.opacity = 0; });
        S.trolley.visible = false;
      } else S.trolley.visible = false;
      // glider on the dune (b2 middle)
      const gl = gliderAt(t);
      S.glider.visible = b === 1;
      S.glider.position.set(gl.p[0], gl.p[1], gl.p[2]);
      S.glider.rotation.set(0, gl.yaw, -0.08);
      // jet + the lines of b4
      const jt = b === 3 ? sseg(t, CUE4[1] + 0.2, CUE4[1] + 5.5) : 0;
      S.jet.visible = b === 3 && jt > 0.001;
      S.jet.position.set(12.5, lerp(45, GY, jt), 8);
      S.jet.rotation.set(0, 0, 0);
      const x0 = -6, x1 = 31;
      const lineK = b === 3 ? sseg(t, 0.8, 3.2) : 0;
      S.ribbon.visible = b === 3;
      S.ribbon.scale.set((x1 - x0) * lineK + 0.001, 1.2, 1);
      S.ribbon.position.set(x0 + ((x1 - x0) * lineK) / 2, GY + 0.06, LZ);
      S.posts.forEach((p, i) => { p.visible = b === 3; p.position.set(i ? x1 : x0, GY + 1.5, LZ); });
      const spanK = b === 3 ? sseg(t, CUE4[1] + 5, CUE4[2] + 1) : 0;
      S.over.forEach((m, i) => {
        m.visible = b === 3 && spanK > 0.01;
        const len = 11.5 * spanK;
        m.scale.set(len + 0.001, 1.2, 1);
        m.position.set(i ? x1 + len / 2 : x0 - len / 2, GY + 0.07, LZ);
      });
      S.ghost.visible = b === 2 && t > CUE3[4];
      S.ghost.geometry.setDrawRange(0, Math.max(2, Math.floor(seg(t, CUE3[4], CUE3[4] + 2.8) * 5)));
      S.kidB.visible = b === 3;
      PE.place(S.kidB, x0 - 1.6, GY, LZ + 2, 2.2);
      if (b === 3) PE.poseB(S.kidB, 'wave2', step(time, 12), { speed: 0.6 });
      // b3: the three watchers beside the rail
      S.crew.forEach((C, i) => {
        C.visible = b === 2;
        if (!C.visible) return;
        const px = [-11.5, -9.9, -13.2][i], pz = [-4.4, -5.2, -5.6][i];
        const fx = Math.min(flyerAt(b, t).x, FLIGHT_X1);
        PE.place(C, px, hfB(px, pz), pz, PE.faceXZ(fx - px, 0 - pz));
        PE.poseB(C, t > T_LIFT + 0.6 && t < T_LAND ? (i === 1 ? 'stand' : 'wave') : 'stand', step(t, 12), { speed: 0.8, phase: i * 0.37 });
      });
    }

    // ---- globe (b5)
    if (set === 'globe') {
      S.globe.userData.halo.material.opacity = 0.35;
      const C = GLOBE_O;
      const aU = seg(t, 1.0, 5.4), vU = seg(t, CUE5[1] + 1.6, CUE5[1] + 3.4);
      const nA = S.arcAtl.length, nV = S.arcVn.length;
      S.lineAtl.geometry.setDrawRange(0, Math.max(2, Math.floor(aU * nA)));
      S.lineVn.geometry.setDrawRange(0, Math.max(2, Math.floor(vU * nV)));
      S.lineAtl.visible = t > 1.0;
      S.lineVn.visible = t > CUE5[1] + 1.6;
      const place = (holder, pts, u, scale) => {
        const p = L.alongPts(pts, u), p2 = L.alongPts(pts, Math.min(1, u + 0.03));
        holder.position.set(p[0], p[1], p[2]);
        S.up.set(p[0] - C[0], p[1] - C[1], p[2] - C[2]).normalize();
        holder.up.copy(S.up);
        holder.lookAt(p2[0], p2[1], p2[2]);
        void scale;
      };
      S.holderA.visible = t > 0.6 && t < CUE5[1] + 1.2;
      place(S.holderA, S.arcAtl, clamp(aU, 0.001, 0.97));
      S.holderB.visible = t > CUE5[1] + 1.5;
      place(S.holderB, S.arcVn, clamp(vU, 0.001, 0.97));
      S.planeB.rotation.set(0, 0, 0);
      // walker: starts when the plane leaves, creeps along the surface
      S.walkerHolder.visible = t > CUE5[1] + 1.6;
      const wu = 0.004 + 0.045 * seg(t, CUE5[1] + 1.6, DUR[4]);
      const onSurf = (u) => { const q = L.alongPts(S.arcVn, u); const l = Math.hypot(q[0] - C[0], q[1] - C[1], q[2] - C[2]); return [C[0] + (q[0] - C[0]) / l * 12.0, C[1] + (q[1] - C[1]) / l * 12.0, C[2] + (q[2] - C[2]) / l * 12.0]; };
      const wp = onSurf(wu), wn = onSurf(Math.min(1, wu + 0.02));
      S.walkerHolder.position.set(wp[0], wp[1], wp[2]);
      S.walkerHolder.up.set(wp[0] - C[0], wp[1] - C[1], wp[2] - C[2]).normalize();
      S.walkerHolder.lookAt(wn[0], wn[1], wn[2]);
      PE.poseB(S.walker, 'walk', step(t, 12), { speed: 1.2 });
      S.dotHN.visible = S.dotHCM.visible = t > CUE5[1] + 0.8;
      S.dotHN.material.opacity = S.dotHCM.material.opacity = 0.75 + 0.2 * Math.sin(time * 3);
    }
    void THREE;
  },

  render(g, b, t, S) {
    const T3 = g.three;
    if (b < 0) {
      g.text.era('Năm 1903', g.p(t, 0.3, 1.5), { sub: 'khoảng 120 năm trước' });
      K.motes(g, 'c11s01-intro', '#fff1c8', 30, 0.35);
      return;
    }
    if (b === 0) {
      K.chip(g, 'Con người mơ được bay như chim', 960, 150, { size: 34, alpha: win(t, 0.8, 5.6), border: '#ffe2a8' });
      K.chip(g, 'Leonardo da Vinci · khoảng 500 năm trước', 960, 150, { size: 34, alpha: win(t, CUE1[1] + 0.4, CUE1[2] - 0.6), border: '#ffe2a8' });
      if (T3) K.pin(g, 'chưa bay được', S.kid.userData.tag, 50, { alpha: win(t, CUE1[1] + 2.6, CUE1[2] - 0.8), size: 34, border: '#ffb347' });
      K.chip(g, 'Năm 1783', 960, 150, { size: 38, alpha: win(t, CUE1[2] + 0.6, 21), border: '#ffe2a8' });
      ['con cừu', 'con vịt', 'con gà trống'].forEach((s, i) => {
        const a = g.p(t, CUE1[2] + 3.4 + i * 0.7, CUE1[2] + 4.2 + i * 0.7) * 0.95;
        if (T3 && a > 0) K.pin(g, s, S.animals[i], 60 + (i === 1 ? 70 : 0), { alpha: a, size: 28, dx: (i - 1) * 120, border: ['#f4f1ea', '#f0c93a', '#e8883a'][i] });
      });
      K.motes(g, 'c11s01-b1', '#fff1c8', 24, 0.3);
      return;
    }
    if (b === 1) {
      const shop = t < CUE2[1] || t >= CUE2[2];
      if (t < CUE2[1]) K.chip(g, 'tiệm xe đạp', 960, 150, { size: 40, alpha: win(t, 0.3, CUE2[1] - 0.2), border: '#ffb347' });
      K.chip(g, 'ngắm chim bay', 960, 150, { size: 36, alpha: win(t, CUE2[1] + 0.4, 6.4), border: '#9fd8ff' });
      K.chip(g, 'diều lượn trên đồi cát', 960, 150, { size: 36, alpha: win(t, 6.4, CUE2[2] - 0.2), border: '#ffe2a8' });
      K.chip(g, 'hầm gió tự làm bằng hộp gỗ', 960, 150, { size: 34, alpha: win(t, CUE2[2] + 0.5, 12.4), border: '#ffe2a8' });
      K.chip(g, 'hàng trăm hình cánh', 960, 150, { size: 34, alpha: win(t, 12.4, CUE2[3] - 0.2), border: '#9fd8ff' });
      K.chip(g, 'động cơ nhỏ và nhẹ, tự lắp', 960, 150, { size: 40, alpha: win(t, CUE2[3] + 0.4, CUE2[4] - 0.2), border: '#ffb347' });
      if (T3 && t >= CUE2[4]) {
        K.pin(g, 'Wilbur · anh', S.wilbur.userData.tag, 70, { size: 40, alpha: g.p(t, CUE2[4] + 0.2, CUE2[4] + 1.0), dx: -30 });
        K.pin(g, 'Orville · em', S.orville.userData.tag, 70, { size: 40, alpha: g.p(t, CUE2[4] + 1.0, CUE2[4] + 1.8), dx: 30 });
      }
      // dark dips on the two cuts
      K.dip(g, Math.max(win(t, CUE2[1] - 0.3, CUE2[1] + 0.3, 0.3), win(t, CUE2[2] - 0.3, CUE2[2] + 0.3, 0.3)) * 0.8);
      void shop;
      return;
    }
    if (b === 2) {
      g.text.era('Kitty Hawk', g.p(t, 0.3, 1.4) * (1 - g.p(t, 5.2, 6.2)), { sub: '17 tháng 12 năm 1903 · lạnh và nhiều gió' });
      if (t >= T_LIFT && t < T_LAND + 0.5) {
        const c = clamp(Math.floor(t - T_LIFT) + 1, 1, 12);
        K.chip(g, `${c} giây`, 960, 170, { size: 72, alpha: g.p(t, T_LIFT, T_LIFT + 0.4) * (1 - g.p(t, T_LAND + 0.2, T_LAND + 0.8)), border: '#ffe2a8', color: '#fff6dc' });
      }
      K.chip(g, 'ông Orville lái', 960, 262, { size: 36, alpha: win(t, CUE3[2], CUE3[4] - 0.6), border: '#9fd8ff' });
      K.photoCard(g, 'wright', 1500, 470, 560, { rot: 0.04, alpha: win(t, CUE3[3], CUE3[4] + 0.6, 1.0), caption: 'ảnh thật' });
      K.chip(g, 'Wilbur bay gần 1 phút', 960, 262, { size: 38, alpha: g.p(t, CUE3[4], CUE3[4] + 1.0), border: '#ffe2a8' });
      K.motes(g, 'c11s01-wind', '#f4e8cc', 80, 0.4);
      return;
    }
    if (b === 3) {
      if (T3) {
        const x0 = -6, x1 = 31;
        const lineK = sseg(t, 0.8, 3.2);
        const p = (x, z) => ({ x: BEACH_O[0] + x, y: GY + 0.3, z });
        L.dim3(g, p(x0, LZ), p(x1, LZ), 'khoảng 37 m', { alpha: 1, grow: lineK, size: 40, dy: 60, color: '#ffe2a8' });
        const spanK = sseg(t, CUE4[1] + 5, CUE4[2] + 1);
        if (spanK > 0) L.dim3(g, p(x0 - 11.5, LZ + 7), p(x1 + 11.5, LZ + 7), 'sải cánh khoảng 60 m', { alpha: 1, grow: spanK, size: 38, dy: -56, color: '#bfe4ff', border: '#bfe4ff' });
        K.pin(g, 'em', S.kidB.userData.tag, 30, { size: 26, alpha: win(t, CUE4[1], CUE4[3], 0.8), border: '#9fd8ff' });
        if (S.jet.visible) K.pin(g, 'máy bay chở khách lớn', { x: BEACH_O[0] + 12.5, y: 8, z: 30 }, 20, { size: 34, alpha: win(t, CUE4[1] + 5.4, DUR[3], 0.8), dx: 0 });
      }
      const w = g.p(t, CUE4[3], CUE4[3] + 1.0);
      K.chip(g, 'Ngắn hơn cả sải cánh!', 960, 96, { size: 52, alpha: w, border: '#ffb347', color: '#fff6dc' });
      if (w > 0) g.fx.particles({ seed: 'c11s01-wow', count: Math.round(70 * g.quality), t: t - CUE4[3], origin: { x: 960, y: 96 }, originSpread: 330, speed: [20, 80], life: [1.4, 2.6], size: [2, 4], colors: ['#fff6d0', '#ffe2a8', '#9fd8ff'], shape: 'glow', fade: 'inout', alpha: 0.8 * w });
      return;
    }
    if (b === 4) {
      if (T3) {
        const C = GLOBE_O;
        const aF = 1 - g.p(t, CUE5[1] + 0.2, CUE5[1] + 1.0) * 0.9;
        const atl = L.latlon(36, -31, 12.2, C);
        K.pin(g, 'Đại Tây Dương', { x: atl[0], y: atl[1], z: atl[2] }, 70, { size: 34, alpha: g.p(t, 0.6, 1.6) * aF, border: '#9fd8ff' });
        K.chip(g, '1919', 960, 150, { size: 56, alpha: g.p(t, 3.2, 4.2) * aF, border: '#ffb347', color: '#fff6dc' });
        const vk = g.p(t, CUE5[1] + 0.8, CUE5[1] + 1.6);
        const hn = L.latlon(21.03, 105.85, 12.1, C), hc = L.latlon(10.78, 106.7, 12.1, C);
        K.pin(g, 'Hà Nội', { x: hn[0], y: hn[1], z: hn[2] }, 56, { size: 30, alpha: vk, dx: -110, border: '#ffe2a8' });
        K.pin(g, 'Thành phố Hồ Chí Minh', { x: hc[0], y: hc[1], z: hc[2] }, 50, { size: 26, alpha: vk, dx: -150, border: '#ffe2a8' });
        K.chip(g, 'bay khoảng 2 giờ', 1450, 330, { size: 36, alpha: g.p(t, CUE5[1] + 2.4, CUE5[1] + 3.4), border: '#ffb347', color: '#fff6dc' });
        K.chip(g, 'đi bộ hơn một tháng', 1450, 430, { size: 36, alpha: g.p(t, CUE5[1] + 4.2, CUE5[1] + 5.2), border: '#9fd8ff', color: '#e6f4ff' });
      }
      return;
    }
  },
};
