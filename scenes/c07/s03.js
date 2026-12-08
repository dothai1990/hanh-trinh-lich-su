/**
 * scenes/c07/s03.js — c07s03 "Chinh phục lửa" (three.js, mode '3d', iteration 6).
 *
 * Role:      intro: dark savanna under stars, a faint storm glow on the horizon, camera low in the
 *            grass; b1 the storm comes closer, ONE soft lightning flash (sky brightens 0,3 s, fades
 *            1 s, a thin bolt) touches a dead tree far away, a grass-fire line glows on the far plain,
 *            antelope trot away calmly; at dawn a Homo erectus silhouette watches a smouldering branch
 *            from a safe distance, picks it up by its unburnt end (stepped) and carries it away; b2 in
 *            a rock shelter at night the branch lights a small fire in a stone ring, sticks are added
 *            (stepped), the fire grows, the walls turn warm (flickering PointLight), slow push-in;
 *            b3 four vignettes at the same hearth with icon chips lighting in turn — ấm (shivering ->
 *            warm, frost at the mouth melts), sáng (the dark shrinks, two eye glints at the edge blink
 *            and move away, no body), nấu chín (roots on hot stones turn golden), quây quần (everyone
 *            close, a storyteller, a hand-shadow deer on the wall); b4 close-up: flat hands spin a
 *            drill stick on a board (12 fps), smoke wisps, an ember tipped into dry grass, blown into
 *            a small flame; then two stones strike sparks; a safety chip stays the whole beat; b5 the
 *            camera rises out of the shelter over a night plain where many small fires appear like
 *            stars on the ground; b6 engine recap montage.
 *            People (2026-10-26 A+B pass, AGENTS rule 43): 3D people from ./_people.js (B rounded hominins and sapiens, A glTF
 *            walkers at mid distance); no silhouette sprites on the 3D stage (the 2D overlay pictograms keep C.drawBody).
 * Inputs:    3D scene contract (js/core/three3d.js header); kit js/fx3d/ (K); chapter helpers
 *            ./_lib.js (C: silhouettes, campfire + setFire, hands, acacias, grass, animals);
 *            narration content/narration/c07.json. No photo exists for these moments (the
 *            storyboard's optional Wonderwerk photo was not sourced), so the scene is image-free.
 * Outputs:   default export scene module.
 * Invariants: render3d/render pure functions of (b, t); flicker = sum of two sines of time; render3d
 *            resets every property it animates and never creates/disposes objects; figures step at
 *            12 fps; labels at y <= ~820. Child safety (storyboard §4): one soft flash only (no
 *            strobe), no animal burning, nobody near the grass fire, glints only for wild animals,
 *            roots (no meat) on the fire, no step-by-step fire-making instructions, the safety chip
 *            "chỉ người lớn mới được nhóm lửa" visible all through b4.
 * Failure:   without WebGL the engine shows its friendly 2D frame; render() tolerates g.three = null.
 */
import * as K from '../../js/fx3d/index.js';
import * as C from './_lib.js';
import * as Pe from './_people.js';

const { TAU, clamp, lerp, seg, sseg, win, step } = K;

const DUR = [19, 20, 22, 23, 20, 23];
const CAVE = [0, 0, 700];        // rock shelter set (b2-b5); hearth at CAVE + HEARTH
const HEARTH = [0, 0, -1.2];
const DRILL = [1.9, 0, 0.5];     // fire-drill spot beside the hearth (cave-local)
const DEAD = [34, 0, -95];       // dead tree hit by the lightning (savanna)
const BRANCH = [3.2, 0, 2.0];    // smouldering branch at dawn (savanna)
const off = (A, x, y, z) => [A[0] + x, A[1] + y, A[2] + z];

// ---------------------------------------------------------------------------------------
// land (pure)
// ---------------------------------------------------------------------------------------

function hfS(x, z) { return 0.6 * K.vnoise(x / 16, z / 16) + 0.2 * K.vnoise(x / 4, z / 4) - 0.3; }
function colS(x, z) { const n = K.vnoise(x / 8, z / 8); return [lerp(0.6, 0.48, n), lerp(0.5, 0.44, n), lerp(0.3, 0.24, n)]; }
/** Cave set ground (local): plain in front (+z), cliff rising behind the shelter (-z). */
function hfC(x, z) {
  let y = 0.5 * K.vnoise(x / 14, z / 14) + 0.15 * K.vnoise(x / 3, z / 3);
  y += 14 * K.smooth((-z - 4) / 6) * (0.8 + 0.4 * K.vnoise(x / 10, z / 10));
  y += 10 * Math.exp(-((x - 40) ** 2 + (z - 70) ** 2) / 700) + 14 * Math.exp(-((x + 60) ** 2 + (z - 110) ** 2) / 900);
  if (Math.abs(x) < 6 && z > -6 && z < 10) y = Math.min(y, 0.15 * K.vnoise(x, z));   // flat floor of the shelter + the approach (z up to 10: a 0.5 m lip at z 3 hid everybody sitting behind it, c07 A+B pass)
  return y;
}
function colC(x, z, y) {
  if (y > 3) return [0.48 + 0.05 * K.vnoise(x / 3, y / 3), 0.4, 0.33];
  const n = K.vnoise(x / 7, z / 7);
  return [lerp(0.56, 0.46, n), lerp(0.47, 0.41, n), lerp(0.32, 0.27, n)];
}

// ---------------------------------------------------------------------------------------
// fire state (pure)
// ---------------------------------------------------------------------------------------

/** Size of the hearth fire for beat b at time t (0 = none). */
function fireSize(b, t) {
  if (b === 1) {
    const ts = step(t, 12);
    if (ts < 2.2) return 0;
    const sticks = [3.2, 5.2, 7.2].filter((s) => ts >= s).length;
    return 0.35 + sticks * 0.2 + 0.05 * sseg(t, 8, 12);
  }
  if (b === 2) return t >= 6 && t < 8.6 ? lerp(1.0, 1.35, sseg(t, 6, 6.6)) : 1.0;
  if (b === 3) return 0.7;
  if (b >= 4) return 1.0;
  return 0;
}
const flash = (t) => (t < 3 ? 0 : t < 3.3 ? seg(t, 3, 3.3) : 1 - seg(t, 3.3, 4.3));
const grassFire = (t) => sseg(t, 3.6, 8.5);
const dawnK = (t) => sseg(t, 8.6, 12.0);
function branchCarrier(t) {
  const ts = step(t, 12);
  if (ts < 13.4) return { x: BRANCH[0] - 2.4, z: BRANCH[2] - 0.6, mode: 'watch' };
  if (ts < 14.4) return { x: lerp(BRANCH[0] - 2.4, BRANCH[0] - 0.5, seg(ts, 13.4, 14.4)), z: BRANCH[2] - 0.3, mode: 'step' };
  if (ts < 15.0) return { x: BRANCH[0] - 0.5, z: BRANCH[2] - 0.2, mode: 'lift' };
  const k = seg(ts, 15.0, 19);
  return { x: lerp(BRANCH[0] - 0.5, BRANCH[0] - 3.4, k), z: lerp(BRANCH[2] - 0.2, BRANCH[2] + 1.2, k), mode: k < 1 ? 'carry' : 'hold' };
}
// b4 fire drill: spin until 6.0, ember 6.0, blow 7.0-8.0, flame from 8.0; stones 10.6-12.4
const SPARKS = [10.8, 11.5, 12.2];
const drillFlame = (t) => (t < 8 ? 0 : 0.07 + 0.05 * sseg(t, 8, 9.5));

// ---------------------------------------------------------------------------------------
// camera + palette
// ---------------------------------------------------------------------------------------

function camFor(b, t) {
  if (b < 0) return { p: [0, 1.5, 14], l: [10, 5, -80], f: 46 };
  if (b === 0) {
    const a = { p: [0, 1.6, 14], l: [14, 6, -80], f: 46 };
    const d = { p: [BRANCH[0] - 1.0, 1.7, BRANCH[2] + 6.2], l: [BRANCH[0] - lerp(1.6, 2.8, sseg(t, 15, 19)), 1.0, BRANCH[2]], f: 42 };
    return K.mixPose(a, d, sseg(t, 9.2, 12.2));
  }
  if (b === 1) return K.dolly({ from: { p: off(CAVE, 0.3, 2.1, 7.2), l: off(CAVE, 0, 1.0, -1.2), f: 46 }, to: { p: off(CAVE, 0.2, 1.7, 4.4), l: off(CAVE, 0, 0.9, -1.6), f: 44 }, t0: 0, t1: DUR[1] })(t);
  if (b === 2) return K.orbit({ c: off(CAVE, 0, 0.9, -1.2), r: 4.6, h: CAVE[1] + 1.8, a0: -0.45, a1: 0.35, t0: 0, t1: DUR[2], look: off(CAVE, 0, 0.8, -1.4), f: 46 })(t);
  if (b === 3) {
    const D = off(CAVE, DRILL[0], 0, DRILL[2]);
    if (t < 10.2) return { p: [D[0] + 0.15, 0.75, D[2] + 1.05], l: [D[0], 0.18, D[2]], f: 40 };
    return { p: [D[0] + 0.3, 0.6, D[2] + 1.0], l: [D[0] + 0.22, 0.17, D[2]], f: 40 };
  }
  if (b === 4) {
    return K.camAt([
      { t: 0, p: off(CAVE, 0, 1.8, 2.0), l: off(CAVE, 0, 2.0, 30), f: 46 },
      { t: 3, p: off(CAVE, 0, 2.6, 8.5), l: off(CAVE, 0, 2.2, 40), f: 48 },
      { t: 8, p: off(CAVE, 0, 13, 12), l: off(CAVE, 0, 2, 80), f: 50 },
      { t: 20, p: off(CAVE, 0, 17, 11), l: off(CAVE, 0, 3, 90), f: 50 },
    ], t);
  }
  return { p: [0, 5, 10], l: [0, 0, 0], f: 45 };
}

const PAL = {
  night: C.pal('night', { density: 0.006, exposure: 1.6, hemiI: 1.15, keyI: 0.9, stars: 0.75 }),
  storm: C.pal('night', { top: '#141a30', mid: '#3a4060', bot: '#121620', fog: '#283048', density: 0.006, exposure: 1.6, hemiI: 1.1, stars: 0.3 }),
  flash: C.pal('night', { top: '#8a96c8', mid: '#c8d0f0', bot: '#5a6488', fog: '#6a7498', density: 0.006, exposure: 1.6, hemiI: 2.2, keyI: 2.4, stars: 0 }),
  dawn: C.pal('dawn', { density: 0.006, exposure: 1.25, sunDir: [1, 0.05, -0.5], sunAmt: 0.8, hemiI: 0.9 }),
  cave: C.pal('night', { top: '#0c1430', mid: '#28385e', bot: '#0e1222', fog: '#1a2236', density: 0.012, exposure: 1.45, hemiI: 0.55, keyI: 0.5, stars: 0.6 }),
  plain: C.pal('night', { density: 0.004, exposure: 1.6, hemiI: 1.0, keyI: 0.7, stars: 1 }),
};
function palFor(T, b, t) {
  if (b < 0) return PAL.storm;
  if (b === 0) {
    if (t < 8.6) { const f = flash(t); return f > 0 ? K.mixAtmo(T, PAL.storm, PAL.flash, f) : PAL.storm; }
    return K.mixAtmo(T, PAL.storm, PAL.dawn, dawnK(t));
  }
  if (b === 4) return K.mixAtmo(T, PAL.cave, PAL.plain, sseg(t, 2, 6));
  return PAL.cave;
}
const setOf = (b) => (b <= 0 ? 'sav' : 'cave');

// ---------------------------------------------------------------------------------------
// builders (init3d only)
// ---------------------------------------------------------------------------------------

function glowTex(T) {
  return T.canvasTexture(64, 64, (c) => {
    const gr = c.createRadialGradient(32, 32, 1, 32, 32, 31);
    gr.addColorStop(0, 'rgba(255,240,200,1)'); gr.addColorStop(0.25, 'rgba(255,170,70,0.85)'); gr.addColorStop(1, 'rgba(255,90,20,0)');
    c.fillStyle = gr; c.fillRect(0, 0, 64, 64);
  });
}

function buildSavanna(T, S) {
  const { THREE } = T;
  const lo = T.quality < 0.75;
  const g = new THREE.Group();
  g.add(K.terrain(T, { w: 500, d: 500, nx: lo ? 50 : 76, nz: lo ? 50 : 76, hf: hfS, col: colS }));
  g.add(C.grass(T, { seed: 'c07s03-grass', n: 900, area: [-30, -40, 30, 16], hf: hfS, color: '#b09a50', size: [0.4, 0.8] }));
  g.add(C.acacias(T, { seed: 'c07s03-acacia', n: lo ? 25 : 45, area: [-150, -200, 150, -20], hf: hfS }));
  // storm clouds (soft puffs) + bolt + dead tree
  S.clouds = [0, 1, 2, 3, 4].map((i) => { const s = K.texSprite(T, K.puffTex(T, 'c07s03-cloud' + i, '90,96,120'), 90, 40, { opacity: 0.8 }); g.add(s); return s; });
  const dead = C.bigAcacia(T, { h: 7, canopy: '#2a221a', trunk: '#2a1e16' });
  dead.position.set(DEAD[0], hfS(DEAD[0], DEAD[2]), DEAD[2]);
  g.add(dead);
  const pts = [];
  const rb = T.rng('c07s03-bolt');
  for (let i = 0; i <= 8; i++) pts.push(new THREE.Vector3(DEAD[0] + (rb() - 0.5) * 6 * (i % 8 ? 1 : 0), 7 + (1 - i / 8) * 60, DEAD[2] + (rb() - 0.5) * 4 * (i % 8 ? 1 : 0)));
  S.bolt = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.1), 24, 0.35, 4), new THREE.MeshBasicMaterial({ color: '#eef2ff', transparent: true, fog: false }));
  g.add(S.bolt);
  S.boltGlow = T.glow('#c8d4ff', 40, 0);
  S.boltGlow.position.set(DEAD[0], 20, DEAD[2]);
  g.add(S.boltGlow);
  // grass-fire line (glow points) far away, with a little smoke
  const n = lo ? 40 : 70;
  const fpos = new Float32Array(n * 3);
  const rf = T.rng('c07s03-gfire');
  S.gfBase = [];
  for (let i = 0; i < n; i++) { const x = DEAD[0] - 40 + (i / n) * 90 + (rf() - 0.5) * 3, z = DEAD[2] + 6 + (rf() - 0.5) * 8; S.gfBase.push(x); fpos[i * 3] = x; fpos[i * 3 + 1] = hfS(x, z) + 0.8; fpos[i * 3 + 2] = z; }
  const fg = new THREE.BufferGeometry();
  fg.setAttribute('position', new THREE.BufferAttribute(fpos, 3));
  S.gfire = new THREE.Points(fg, new THREE.PointsMaterial({ map: glowTex(T), size: 6, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: '#ffb060', fog: false }));
  S.gfN = n;
  g.add(S.gfire);
  S.gsmoke = K.texSprite(T, K.puffTex(T, 'c07s03-gsmoke', '120,110,104'), 80, 26, { opacity: 0.5 });
  S.gsmoke.position.set(DEAD[0] + 5, 14, DEAD[2] + 4);
  g.add(S.gsmoke);
  S.antelopes = [0, 1, 2, 3].map(() => { const s = C.animalSprite(T, 'antelope', 1.4); g.add(s); return s; });
  // smouldering branch + carrier
  S.branch = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 1.4, 5), K.mat(T, '#2a1a10'));
  S.branch.rotation.z = Math.PI / 2 - 0.08;
  S.branch.position.set(BRANCH[0], hfS(BRANCH[0], BRANCH[2]) + 0.06, BRANCH[2]);
  g.add(S.branch);
  S.ember = T.glow('#ff8a30', 0.9, 0.9);
  g.add(S.ember);
  S.emberLight = new THREE.PointLight('#ff9a40', 2, 8, 1.6);
  g.add(S.emberLight);
  S.bsmoke = K.texSprite(T, K.puffTex(T, 'c07s03-bsmoke', '170,160,150'), 1.2, 1.6, { opacity: 0.4 });
  g.add(S.bsmoke);
  S.carrier = Pe.person(T, 'erectus', ['stand', { p: 'walk', ph: 0.25 }, { p: 'stoop', reach: 1.7 }, { p: 'carryBranch', ph: 0.25, hold: 'branch' }, { p: 'carryBranch', ph: 0.75, hold: 'branch' }, { p: 'hold', hold: 'branch' }], 1.75);
  S.tip = new THREE.Vector3();
  g.add(S.carrier);
  S.carriedFlame = T.glow('#ffa040', 1.0, 1);
  g.add(S.carriedFlame);
  T.scene.add(g);
  S.sav = g;
}

function buildCave(T, S) {
  const { THREE } = T;
  const lo = T.quality < 0.75;
  const g = new THREE.Group();
  g.position.set(CAVE[0], CAVE[1], CAVE[2]);
  g.add(K.terrain(T, { w: 400, d: 400, nx: lo ? 60 : 90, nz: lo ? 60 : 90, hf: hfC, col: colC }));
  // overhang: a half dome open toward +z, plus a back wall
  const dome = new THREE.Mesh(new THREE.SphereGeometry(6.5, 18, 10, Math.PI, Math.PI, 0, Math.PI / 2), K.mat(T, '#7a6450', { side: THREE.DoubleSide }));
  dome.scale.set(1.25, 0.62, 1.0);
  dome.position.set(0, -0.2, 0.6);
  const p = dome.geometry.attributes.position;
  const rr = T.rng('c07s03-dome');
  for (let i = 0; i < p.count; i++) { const k = 0.9 + rr() * 0.2; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
  dome.geometry.computeVertexNormals();
  dome.receiveShadow = true;
  g.add(dome);
  [[-5.5, -2, 1.6], [5.8, -1, 1.4], [-7, 1.5, 1.1], [6.6, 2.2, 1.0]].forEach(([x, z, r], i) => { const k = K.rock(T, { r, seed: 'c07s03-crock' + i, color: '#6e5a48' }); k.position.set(x, hfC(x, z) + r * 0.3, z); g.add(k); });
  g.add(C.acacias(T, { seed: 'c07s03-cave-acacia', n: lo ? 20 : 36, area: [-120, 14, 120, 200], hf: hfC }));
  g.add(C.grass(T, { seed: 'c07s03-cave-grass', n: 400, area: [-14, 3, 14, 20], hf: hfC, color: '#a89448' }));
  // hearth fire
  S.fire = C.campfire(T, { seed: 'c07s03-fire', embers: 110 });
  S.fire.position.set(HEARTH[0], hfC(HEARTH[0], HEARTH[2]), HEARTH[2]);
  g.add(S.fire);
  // people around the fire
  const sh0 = { p: 'shiver', ph: 0.2 }, sh1 = { p: 'shiver', ph: 0.7 }, wm = { p: 'warm' };
  S.sitters = [
    Pe.person(T, 'erectus', [sh0, sh1, wm, 'reachFire', { p: 'feed', hold: 'twig' }], 1.72, { i: 0 }),
    Pe.person(T, 'erectus', [sh1, sh0, wm, { p: 'eat', ph: 0.2, hold: 'root' }, { p: 'eat', ph: 0.7, hold: 'root' }], 1.65, { i: 1 }),
    Pe.person(T, 'erectus', [sh0, sh1, wm, { p: 'tell', ph: 0.2 }, { p: 'tell', ph: 0.7 }], 1.75, { i: 2 }),
    Pe.person(T, 'erectus', [sh0, sh1, wm, wm, wm], 1.15, { kid: true, i: 3 }),
  ];
  S.sitters.forEach((s) => g.add(s));
  // frost at the mouth, animal-eye glints, roots on hot stones, hand-shadow deer on the back wall
  S.frost = [0, 1, 2, 3, 4, 5].map((i) => { const s = T.glow('#cfe4ff', 1.6, 0.5); s.position.set(-4 + i * 1.6, 0.4 + (i % 2) * 0.6, 3.6); g.add(s); return s; });
  S.eyes = [0, 1, 2, 3].map(() => { const s = T.glow('#ffe08a', 0.22, 1); g.add(s); return s; });
  S.roots = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.05, 0.22, 2, 6), new THREE.MeshStandardMaterial({ color: '#8a5a3a', roughness: 0.8 }), 3);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < 3; i++) { e.set(Math.PI / 2, 0.4 * i, 0); q.setFromEuler(e); v.set(HEARTH[0] + 0.9 + i * 0.18, 0.2, HEARTH[2] + 0.55 - i * 0.12); m4.compose(v, q, sc); S.roots.setMatrixAt(i, m4); }
  g.add(S.roots);
  S.deer = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.4), new THREE.MeshBasicMaterial({ map: T.canvasTexture(256, 200, (c) => {
    c.fillStyle = 'rgba(0,0,0,0)'; c.fillRect(0, 0, 256, 200);
    c.fillStyle = 'rgba(20,10,4,1)';
    c.beginPath(); c.ellipse(120, 120, 60, 26, 0, 0, TAU); c.fill();
    c.lineWidth = 12; c.strokeStyle = 'rgba(20,10,4,1)'; c.lineCap = 'round';
    for (const x of [80, 96, 150, 166]) { c.beginPath(); c.moveTo(x, 130); c.lineTo(x + (x % 3) * 2, 192); c.stroke(); }
    c.beginPath(); c.moveTo(170, 110); c.lineTo(196, 62); c.stroke();
    c.beginPath(); c.ellipse(206, 58, 20, 11, 0.3, 0, TAU); c.fill();
    c.lineWidth = 6; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(200, 46); c.lineTo(200 + s * 16, 10); c.lineTo(200 + s * 26, 18); c.stroke(); }
  }), transparent: true, opacity: 0.5, depthWrite: false }));
  S.deer.position.set(-1.6, 2.0, -4.6);
  S.deer.rotation.y = 0.15;
  g.add(S.deer);
  // fire drill rig
  const D = DRILL;
  S.board = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.12), K.mat(T, '#8a6a44'));
  S.board.position.set(D[0], 0.03, D[2]);
  S.drill = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 6), K.mat(T, '#a8865a'));
  S.drill.position.set(D[0], 0.3, D[2]);
  S.tinder = new THREE.Mesh(new THREE.IcosahedronGeometry(0.07, 1), K.mat(T, '#c8b060'));
  S.tinder.scale.set(1.3, 0.6, 1);
  S.handA = C.handSprite(T, C.handTex(T, 'flat'), 0.24);
  S.handB = C.handSprite(T, C.handTex(T, 'flat'), 0.24);
  S.wisps = [0, 1, 2].map((i) => { const s = K.texSprite(T, K.puffTex(T, 'c07s03-wisp' + i, '210,206,200'), 0.18, 0.26, { opacity: 0.5 }); g.add(s); return s; });
  S.drillEmber = T.glow('#ff8a30', 0.12, 1);
  S.stones = [0, 1].map((i) => { const k = new THREE.Mesh(new THREE.IcosahedronGeometry(0.045, 0), K.mat(T, i ? '#c8c0b0' : '#5a5650', { rough: 0.6 })); g.add(k); return k; });
  S.sparks = [0, 1, 2, 3, 4, 5].map(() => { const s = T.glow('#fff0a0', 0.07, 1); g.add(s); return s; });
  S.miniFire = C.campfire(T, { seed: 'c07s03-mini', ring: 0.001, stones: 1, embers: 20, light: false });
  S.miniFire.position.set(D[0] - 0.02, 0.06, D[2] + 0.02);
  S.miniFire.children[0].visible = false;
  S.miniFire.children[1].visible = S.miniFire.children[2].visible = false;
  S.drillLight = new THREE.PointLight('#ffb060', 0, 4, 1.5);
  S.drillLight.position.set(D[0], 0.3, D[2] + 0.2);
  g.add(S.board, S.drill, S.tinder, S.handA, S.handB, S.drillEmber, S.miniFire, S.drillLight);
  // many fires on the night plain (one Points draw call) + a few seated silhouettes
  const n = lo ? 50 : 90;
  const fp = new Float32Array(n * 3);
  const rf = T.rng('c07s03-plainfires');
  const order = [];
  for (let i = 0; i < n; i++) {
    const a = (rf() - 0.5) * 2.2, d = 18 + Math.pow(rf(), 0.8) * 240;
    const x = Math.sin(a) * d, z = 8 + Math.cos(a) * d;
    fp[i * 3] = x; fp[i * 3 + 1] = hfC(x, z) + 0.6; fp[i * 3 + 2] = z;
    order.push(d);
  }
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(fp, 3));
  S.plainFires = new THREE.Points(pg, new THREE.PointsMaterial({ map: glowTex(T), size: 7, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: '#ffb060', fog: false }));
  S.plainN = n;
  g.add(S.plainFires);
  T.scene.add(g);
  S.cave = g;
}

// ---------------------------------------------------------------------------------------
// per-frame helpers (pure)
// ---------------------------------------------------------------------------------------

const placeSprite = Pe.place;
const SEATS = [[-1.4, -1.6, 1], [1.5, -1.5, -1], [-0.9, -0.1, 1], [1.0, -0.2, -1]];

// ---------------------------------------------------------------------------------------
// module
// ---------------------------------------------------------------------------------------

export default {
  id: 'c07s03',
  mode: '3d',
  images: {},
  ambient: { name: 'wind', vol: 0.12 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Xem tia sét đánh xuống', hotspot: { x: 1400, y: 320 },
      sfx: [{ at: 0.3, name: 'wind', opts: { dur: 3, vol: 0.15 } }, { at: 3.2, name: 'rumble', opts: { vol: 0.2, dur: 2 } }, { at: 5.0, name: 'fire', opts: { dur: 4, vol: 0.15 } },
        { at: 11.0, name: 'chirp', opts: { vol: 0.2 } }, { at: 14.6, name: 'whoosh', opts: { vol: 0.15 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Xem lửa trong hang đá', hotspot: { x: 900, y: 560 },
      sfx: [{ at: 0.5, name: 'fire', opts: { dur: 6, vol: 0.2 } }, ...[3.2, 5.2, 7.2].map((at) => ({ at, name: 'pop', opts: { vol: 0.2 } })), { at: 10.0, name: 'hum', opts: { vol: 0.12, dur: 3 } },
        { at: 13.0, name: 'fire', opts: { dur: 4, vol: 0.2 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Xem lửa giúp người xưa thế nào', hotspot: { x: 960, y: 520 },
      sfx: [{ at: 0.3, name: 'fire', opts: { dur: 4, vol: 0.15 } }, ...[2.4, 6.0, 8.6, 16.0].map((at) => ({ at, name: 'chime', opts: { vol: 0.25 } })), { at: 6.5, name: 'sparkle', opts: { vol: 0.15 } },
        { at: 16.5, name: 'hum', opts: { vol: 0.12 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Bấm để thấy tự nhóm lửa', hotspot: { x: 700, y: 600 },
      sfx: [...[1.0, 2.0, 3.0, 4.0].map((at) => ({ at, name: 'whoosh', opts: { vol: 0.12, pitch: 1.3 } })), { at: 6.0, name: 'sparkle', opts: { vol: 0.2 } }, { at: 8.0, name: 'fire', opts: { dur: 3, vol: 0.2 } },
        ...SPARKS.map((at) => ({ at, name: 'impact', opts: { vol: 0.15, pitch: 1.5 } })), { at: 16.8, name: 'chime', opts: { vol: 0.3 } }] },
    { id: 'b5', duration: DUR[4], hint: 'Xem lửa sáng khắp nơi', hotspot: { x: 960, y: 300 },
      sfx: [{ at: 0.5, name: 'fire', opts: { dur: 3, vol: 0.12 } }, ...[3.0, 6.0, 9.0].map((at) => ({ at, name: 'sparkle', opts: { vol: 0.2 } })), { at: 11.0, name: 'hum', opts: { vol: 0.12, dur: 4 } },
        { at: 15.0, name: 'chirp', opts: { vol: 0.12, pitch: 0.8 } }] },
    { id: 'b6', duration: DUR[5], hint: 'Xem lại cả chương nhỏ', hotspot: { x: 960, y: 420 }, recap: { title: 'Tóm tắt' },
      sfx: [...[1.0, 4.2, 7.8, 12.0, 14.0].map((at) => ({ at, name: 'chime', opts: { vol: 0.3 } })), { at: 4.4, name: 'fire', opts: { dur: 2, vol: 0.1 } }, { at: 16.6, name: 'whoosh', opts: { vol: 0.2 } }] },
  ],

  init3d(T, S) {
    S.A = K.atmosphere(T, { preset: 'night', shadowBox: 30, stars: { n: 420, opacity: 0.8 }, starSeed: 'c07s03-stars' });
    buildSavanna(T, S);
    buildCave(T, S);
  },

  render3d(T, b, t, S) {
    const time = T.time;
    const ts = step(t, 12);
    const set = setOf(b);
    S.sav.visible = set === 'sav';
    S.cave.visible = set === 'cave';
    // ---- reset
    S.bolt.visible = false;
    S.boltGlow.material.opacity = 0;
    S.gfire.visible = false;
    S.gsmoke.visible = false;
    S.antelopes.forEach((s) => { s.visible = false; });
    S.carrier.visible = false;
    S.carriedFlame.visible = false;
    S.ember.visible = false;
    S.emberLight.intensity = 0;
    S.bsmoke.visible = false;
    S.branch.visible = false;
    S.sitters.forEach((s) => { s.visible = false; });
    S.frost.forEach((s) => { s.visible = false; });
    S.eyes.forEach((s) => { s.visible = false; });
    S.roots.visible = false;
    S.deer.visible = false;
    S.board.visible = S.drill.visible = S.tinder.visible = false;
    S.handA.visible = S.handB.visible = false;
    S.wisps.forEach((s) => { s.visible = false; });
    S.drillEmber.visible = false;
    S.stones.forEach((s) => { s.visible = false; });
    S.sparks.forEach((s) => { s.visible = false; });
    S.drillLight.intensity = 0;
    S.plainFires.visible = false;
    C.setFire(S.miniFire, time, 0);
    // ---- camera + atmosphere
    K.setCam(T, camFor(b, t), time, b === 3 ? 0.01 : b === 0 ? 0.12 : 0.06);
    K.applyAtmosphere(T, S.A, palFor(T, b, t), { anchor: set === 'cave' ? CAVE : [0, 0, 0] });
    // ---- savanna (intro, b1)
    if (set === 'sav') {
      const near = b < 0 ? 0 : sseg(t, 0, 3);
      S.clouds.forEach((s, i) => {
        s.position.set(-60 + i * 40 + 3 * Math.sin(time * 0.05 + i), 34 + (i % 2) * 8, lerp(-260, -150, near) - (i % 3) * 20);
        s.material.opacity = (b === 0 ? lerp(0.85, 0.3, dawnK(t)) : 0.85);
      });
      if (b === 0) {
        const f = flash(t);
        S.bolt.visible = t >= 3.0 && t < 3.45;
        S.boltGlow.material.opacity = 0.8 * f;
        const gf = grassFire(t) * (1 - 0.7 * dawnK(t));
        S.gfire.visible = gf > 0.01;
        S.gfire.geometry.setDrawRange(0, Math.floor(S.gfN * clamp(grassFire(t) * 1.05, 0, 1)));
        S.gfire.material.opacity = 0.9 * (0.75 + 0.25 * Math.sin(time * 9));
        S.gfire.material.size = 6 * (0.85 + 0.15 * Math.sin(time * 7));
        S.gsmoke.visible = gf > 0.05;
        S.gsmoke.material.opacity = 0.45 * gf;
        S.antelopes.forEach((s, i) => {
          const k = seg(ts, 5.0 + i * 0.3, 10.5);
          const x = lerp(-6 + i * 5, -40 + i * 6, k), z = -30 - i * 6;
          placeSprite(s, x, hfS(x, z), z, k > 0 && k < 1 ? Math.floor(ts * 6 + i) % 2 : 0, -1);
        });
        // dawn: smouldering branch, carrier
        if (t >= 8.6) {
          const P = branchCarrier(t);
          const lifted = P.mode === 'lift' && ts >= 14.7;
          const carried = P.mode === 'carry' || P.mode === 'hold' || lifted;
          S.branch.visible = !carried;
          S.ember.visible = true;
          const fr = P.mode === 'watch' ? 0 : P.mode === 'step' ? 1 : P.mode === 'lift' ? (lifted ? 5 : 2) : P.mode === 'hold' ? 5 : 3 + (Math.floor(ts * 4) % 2);
          const cy = hfS(P.x, P.z);
          placeSprite(S.carrier, P.x, cy, P.z, fr, P.mode === 'carry' || P.mode === 'hold' ? { yaw: -1.35 } : { yaw: 1.2 });
          let ex = BRANCH[0] + 0.62, ey = hfS(BRANCH[0], BRANCH[2]) + 0.1, ez = BRANCH[2];
          if (carried) {
            const tp = Pe.tipOf(S.carrier, 'branch', S.tip);
            if (tp) { ex = tp.x; ey = tp.y; ez = tp.z; } else { ex = P.x; ey = cy + 1.5; ez = P.z; }
          }
          S.ember.position.set(ex, ey, ez);
          const fl = C.flicker(time);
          S.ember.scale.set(0.9 * fl, 0.9 * fl, 1);
          S.emberLight.position.set(ex, ey + 0.3, ez + 0.3);
          S.emberLight.intensity = 3 * fl;
          S.bsmoke.visible = true;
          const sk = (time * 0.4) % 1;
          S.bsmoke.position.set(ex + 0.1 * sk, ey + 0.4 + sk * 1.2, ez);
          S.bsmoke.material.opacity = 0.35 * Math.sin(sk * Math.PI);
          S.carriedFlame.visible = carried;
          S.carriedFlame.position.set(ex, ey + 0.08, ez);
          S.carriedFlame.scale.set(1.3 * fl, 1.6 * fl, 1);
        }
      }
      return;
    }
    // ---- cave set
    const fs = fireSize(b, t);
    C.setFire(S.fire, time, fs, { lightI: b === 4 ? 14 : 18 });
    if (b === 1 || b === 2) {
      S.sitters.forEach((s, i) => {
        const [x, z, dir] = SEATS[i];
        let fr = 2;
        if (b === 1) fr = i === 0 && [3.2, 5.2, 7.2].some((k) => ts >= k - 0.6 && ts < k) ? 4 : 2;
        if (b === 2) {
          if (t < 3.6) fr = Math.floor(ts * 6 + i) % 2;
          else if (i === 1 && t >= 8.6 && t < 16) fr = Math.floor(ts * 1.5) % 2 ? 3 : 2;
          else if (i === 2 && t >= 16) fr = 3 + (Math.floor(ts * 2) % 2);
          else fr = 2;
        }
        placeSprite(s, x, hfC(x, z), z, fr, Pe.toward(x, z, HEARTH[0], HEARTH[2], 0.6));
      });
    }
    if (b === 2) {
      S.frost.forEach((s, i) => { s.visible = t < 5.2; s.material.opacity = 0.55 * (1 - sseg(t, 2.6 + i * 0.2, 4.6 + i * 0.2)); });
      const ek = seg(ts, 6.2, 8.4);
      S.eyes.forEach((s, i) => {
        const pair = Math.floor(i / 2), side = i % 2 ? 0.12 : -0.12;
        const blink = Math.floor(ts * 3 + pair) % 5 === 0;
        s.visible = t >= 6.2 && t < 8.6 && !blink;
        s.position.set((pair ? 3.8 : -3.4) + side + (pair ? 1 : -1) * ek * 3, 0.55, 5.2 + ek * 6);
        s.material.opacity = 1 - ek;
      });
      S.roots.visible = t >= 8.4;
      K.mixInto(T, S.roots.material.color, '#8a5a3a', '#d89a48', sseg(t, 9, 12));
      S.deer.visible = t >= 16;
      S.deer.material.opacity = 0.55 * sseg(t, 16, 17) * C.flicker(time, 1);
    }
    if (b === 3) {
      const D = DRILL;
      S.board.visible = S.tinder.visible = true;
      const spin = t < 6.0;
      S.drill.visible = t < 6.4;
      S.drill.rotation.set(0, spin ? ts * 30 : 0, 0);
      // the flat hands rub up and down the stick (stop-motion)
      const ph = Math.floor(ts * 12) % 4;
      if (spin) {
        S.handA.visible = S.handB.visible = true;
        const y = 0.3 + (ph < 2 ? 0.05 : -0.03);
        S.handA.position.set(D[0] - 0.08 - (ph % 2) * 0.015, y, D[2] + 0.02);
        S.handB.position.set(D[0] + 0.08 + (ph % 2) * 0.015, y, D[2] + 0.02);
        S.handA.material.rotation = -0.35; S.handB.material.rotation = 0.35;
        S.wisps.forEach((s, i) => {
          const k = (time * 0.6 + i / 3) % 1;
          s.visible = t > 2.0;
          s.position.set(D[0] + 0.02 + 0.05 * Math.sin(time + i), 0.07 + k * 0.4, D[2]);
          s.material.opacity = 0.5 * Math.sin(k * Math.PI) * sseg(t, 2, 3.5);
        });
      }
      S.handA.material.rotation = spin ? -0.35 : 0;
      S.handB.material.rotation = spin ? 0.35 : 0;
      // ember -> tinder, lifted and blown (2 frames), flame
      const lift = t >= 6.6 && t < 10.4 ? 1 : 0;
      const tx = D[0] - 0.02, ty = 0.08 + lift * 0.12, tz = D[2] + 0.06;
      S.tinder.position.set(tx, ty, tz);
      S.drillEmber.visible = t >= 5.2;
      S.drillEmber.position.set(t < 6.4 ? D[0] : tx, t < 6.4 ? 0.07 : ty + 0.02, t < 6.4 ? D[2] + 0.05 : tz);
      const ep = t < 8 && t >= 7 ? (Math.floor(ts * 4) % 2 ? 0.22 : 0.14) : 0.14;
      S.drillEmber.scale.set(ep, ep, 1);
      if (lift) {
        S.handA.visible = S.handB.visible = true;
        S.handA.position.set(tx - 0.1, ty - 0.02, tz + 0.04);
        S.handB.position.set(tx + 0.1, ty - 0.02, tz + 0.04);
      }
      const mf = drillFlame(t) * (t < 10.4 ? 1 : 1);
      S.miniFire.position.set(tx, ty - 0.02, tz);
      C.setFire(S.miniFire, time, mf);
      S.drillLight.intensity = mf > 0 ? 3 * C.flicker(time) : t >= 5.2 ? 0.6 : 0;
      S.drillLight.position.set(tx, ty + 0.2, tz + 0.2);
      // stones striking sparks into the tinder
      if (t >= 10.4) {
        const sx = D[0] + 0.45, sz = D[2] + 0.02;
        const n = SPARKS.filter((s) => ts >= s).length;
        const hit = SPARKS.some((s) => ts >= s - 0.08 && ts < s + 0.12);
        S.stones.forEach((k, i) => { k.visible = true; k.position.set(sx + (i ? 1 : -1) * (hit ? 0.04 : 0.12), 0.2 + (i ? 0.02 : 0), sz); });
        S.sparks.forEach((s, i) => {
          const last = n ? SPARKS[n - 1] : -9;
          const k = seg(t, last, last + 0.45);
          s.visible = n > 0 && k < 1;
          s.position.set(sx - 0.02 - k * (0.1 + i * 0.05), 0.2 + 0.12 * Math.sin(k * Math.PI) * (1 + i * 0.3) - k * 0.1, sz + (i - 2.5) * 0.02 * k);
        });
      }
    }
    if (b === 4) {
      const k = ts < 3 ? 0 : clamp((ts - 3) / 8, 0, 1);
      const cnt = Math.floor(S.plainN * (k < 0.5 ? step(k, 4) : k));
      S.plainFires.visible = cnt > 0;
      S.plainFires.geometry.setDrawRange(0, cnt);
      S.plainFires.material.size = 7 * (0.9 + 0.1 * Math.sin(time * 5));
      S.sitters.forEach((s, i) => placeSprite(s, SEATS[i][0], hfC(SEATS[i][0], SEATS[i][1]), SEATS[i][1], 2, Pe.toward(SEATS[i][0], SEATS[i][1], HEARTH[0], HEARTH[2], 0.6)));
    }
  },

  render(g, b, t, S) {
    if (b < 0) {
      g.text.era('Khoảng 1 triệu năm trước', g.p(t, 0.2, 1.4), { sub: 'đêm trên đồng cỏ' });
      K.motes(g, 'c07s03-intro', '#bcd0ff', 24, 0.25);
      return;
    }
    if (b === 0) {
      g.text.era('Khoảng 1 triệu năm trước', g.p(t, 0.2, 1.2) * (1 - g.p(t, 3, 4)));
      K.chip(g, 'lửa có lẽ đến từ sét đánh cháy cỏ khô', 960, 150, { size: 32, alpha: win(t, 4.2, 8.6), border: '#ffb060' });
      K.chip(g, 'thú rừng chạy xa', 960, 230, { size: 28, alpha: win(t, 5.4, 8.6), border: '#c8b090' });
      K.chip(g, 'đứng xa, nhìn thật kỹ', 960, 150, { size: 32, alpha: win(t, 9.6, 13.4), border: '#ffd27a' });
      K.chip(g, 'cầm đầu chưa cháy, mang lửa về', 960, 150, { size: 32, alpha: g.p(t, 13.6, 14.3), border: '#ffd27a' });
      return;
    }
    if (b === 1) {
      K.chip(g, 'khoảng 1 triệu năm trước', 960, 150, { size: 34, alpha: g.p(t, 0.6, 1.3), border: '#ffd27a' });
      K.chip(g, 'tro của lửa cổ trong một hang ở Nam Phi', 960, 230, { size: 28, alpha: g.p(t, 1.4, 2.1), border: '#c8b090' });
      K.chip(g, 'phải có người trông lửa cả đêm', 960, 790, { size: 30, alpha: g.p(t, 11.8, 12.5), border: '#ffb060' });
      return;
    }
    if (b === 2) {
      const items = [['ấm', '🔥', 2.4, 6.0], ['sáng', '💡', 6.0, 8.6], ['nấu chín', '🍠', 8.6, 16.0], ['quây quần', '🤝', 16.0, 99]];
      items.forEach(([txt, icon, a0, a1], i) => {
        const on = t >= a0 && t < a1;
        K.chip(g, txt, 450 + i * 340, 150, { size: on ? 36 : 30, icon, alpha: t < a0 ? 0.25 * g.p(t, 0.3, 1) : on ? 1 : 0.55, border: on ? '#ffd27a' : '#8a7a60' });
      });
      K.chip(g, 'thú dữ không dám lại gần', 960, 790, { size: 28, alpha: win(t, 6.2, 8.6), border: '#c8b090' });
      K.chip(g, 'củ nướng chín mềm, dễ ăn', 960, 790, { size: 28, alpha: win(t, 9.0, 15.8), border: '#c8b090' });
      return;
    }
    if (b === 3) {
      K.chip(g, 'Lửa rất nguy hiểm — chỉ người lớn mới được nhóm lửa', 960, 790, { size: 28, icon: '⚠️', alpha: g.p(t, 0.2, 0.8), border: '#ff9a7a' });
      K.chip(g, 'có lẽ xoay que gỗ thật nhanh', 960, 150, { size: 32, alpha: win(t, 1.0, 7.2), border: '#ffd27a' });
      K.chip(g, 'than hồng vào mồi cỏ khô', 960, 150, { size: 32, alpha: win(t, 7.4, 10.2), border: '#ffb060' });
      K.chip(g, 'hoặc đập một số loại đá cho tia lửa', 960, 150, { size: 32, alpha: win(t, 10.4, 16.4), border: '#ffd27a' });
      K.chip(g, 'chỉ con người biết tự nhóm lửa!', 960, 150, { size: 36, alpha: g.p(t, 16.8, 17.5), border: '#ffd27a' });
      return;
    }
    if (b === 4) {
      K.chip(g, 'khoảng 400.000 năm trước, nhiều nơi đã có bếp lửa', 960, 150, { size: 30, alpha: g.p(t, 3.4, 4.1), border: '#ffb060' });
      K.chip(g, 'như sao trên mặt đất', 960, 230, { size: 30, alpha: g.p(t, 10.8, 11.5), border: '#ffd27a' });
    }
  },
};
