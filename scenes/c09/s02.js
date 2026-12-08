/**
 * scenes/c09/s02.js — c09s02 "Hai Bà Trưng" (three.js, mode '3d', iteration 7, people rule "A+B").
 *
 * Role:      the uprising of the year 40 told in six beats (storyboard docs/superpowers/specs/2026-10-16-c09-rest-storyboard.md §1):
 *            intro: morning mist over the river bend of Mê Linh; b1 a relief map (Âu Lạc / Cổ Loa, a pale
 *            grey-blue wash for "phương Bắc") then a dip into the village: villagers carrying baskets to a
 *            storehouse, the two sisters on a stilt-house veranda; b2 spring gathering at Hát Môn (earth
 *            platform, bronze drum on a stand, banners rising one by one, people arriving on foot and by two boats);
 *            b3 the procession along the dyke (elephant cut-outs from the real photo, two rounded 3D elephants with
 *            howdahs carrying the sisters, women with banners alongside, followers); b4 the governor's compound
 *            empty (banners lowered, carts leaving into the haze), the map with pennant tokens popping up, then
 *            banners on the village houses; b5 Trưng Trắc climbs the steps of the biggest house, people cheer, the
 *            drum is beaten, then the real photo of Đền Hát Môn and the wow fact; b6 engine recap montage.
 * People:    A (glTF, ./_lib_a.js `A`) = villagers, crowd, boat punters, generals, followers, cheering people; B
 *            (rounded, `hero`/`B`) = Trưng Trắc and Trưng Nhị (generic faces, chip "hình minh họa"), the drummer.
 *            At most 3 B per camera frame. The other side (Hán) is never drawn as people: only the empty
 *            compound, grey-blue banners and carts far away.
 * Images:    c09/elephant (cut-out herd, b3), c09/hat_mon_temple (card, b5).
 * Inputs:    3D scene contract (js/core/three3d.js header); narration content/narration/c09.json (6 beats);
 *            kit ../../js/fx3d/index.js; ./_lib_a.js. CUE* = sentence starts (s) estimated from the mp3 durations.
 * Outputs:   default export scene module.
 * Invariants: render3d/render are pure functions of (b, t); render3d resets everything it animates each frame, never
 *            creates or disposes objects; people and animals step at 12 fps (stop motion); instance and crowd counts
 *            follow T.quality; labels at y <= ~820 (subtitle band clear). Child safety: nobody holds a weapon (poles,
 *            baskets, banners, drumsticks only), no fighting is shown, no "65 thành", nothing about the year 43.
 * Failure:   without WebGL the engine shows its friendly 2D frame; render() tolerates g.three = null; a missing glTF
 *            model falls back to the rounded person.
 */
import * as K from '../../js/fx3d/index.js';
import * as P from './_lib_a.js';

const { TAU, clamp, lerp, seg, sseg, win, step } = K;

const DUR = [21, 19, 17, 16, 22, 24];
const CUE1 = [0.3, 3.7, 7.9, 11.5, 17.6];
const CUE2 = [0.3, 6.6, 10.7, 15.2];
const CUE3 = [0.3, 4.6, 8.6, 14.2];
const CUE4 = [0.3, 4.5, 8.7, 12.8];
const CUE5 = [0.3, 5.5, 10.0, 14.5, 16.0];

const MAP = [600, 0, 0];            // relief-map tile (b1 part 1, b4 part 3)
const COMP = [88, 0, -36];          // the governor's compound (b4 part 1)
const PL = [28, 22];                // gathering platform at Hát Môn (b2)
const H1 = [-14, 0];                // house of the sisters (b1 veranda)
const H2 = [0, -6];                 // the biggest house (b5 steps)
const STORE = [-4, 9];              // storehouse (b1)

// ---------------------------------------------------------------------------------------
// land (pure)
// ---------------------------------------------------------------------------------------
const rz = (x) => 36 + 7 * Math.sin(x / 24);       // sông Hát centre line
const HILLS = [[-60, -80, 22, 28], [0, -95, 26, 34], [60, -90, 24, 30], [120, -85, 20, 26], [-110, -50, 16, 24], [150, -40, 14, 22]];
const hf = K.hillsHF(HILLS, { base: 0.2, noise: 9, floor: 0.5, river: { z: rz, half: 9, bed: -1.3 } });
const col = K.groundRamp({ low: '#8a8a3c', high: '#3a5a2a', wet: '#6a4a32', riverZ: rz, wetHalf: 6, hLow: 0.4, hHigh: 4 });

const HOUSES = [[-34, -8, 0.2, 1], [-26, -14, -0.1, 1], [-22, 6, 0.15, 0.9], [-8, -12, 0.1, 1], [8, -4, -0.2, 1], [14, -14, 0.3, 0.95], [-40, 4, 0, 0.9], [26, -6, 0.1, 1]];
const PADDY = { x0: -56, z0: 15.5, cols: 15, rows: 3, dx: 4.6, dz: 3.6 };

// ---------------------------------------------------------------------------------------
// canvas art
// ---------------------------------------------------------------------------------------
function mapTex(c, w, h) {
  c.fillStyle = '#d8c398'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(110,80,40,${0.03 + (i % 4) * 0.012})`; c.fillRect((i * 151) % w, (i * 89) % h, 3, 2); }
  // sea (Gulf of Tonkin) bottom-right
  c.fillStyle = '#4a7a8c';
  c.beginPath();
  c.moveTo(w, h * 0.34); c.quadraticCurveTo(w * 0.86, h * 0.44, w * 0.76, h * 0.6); c.quadraticCurveTo(w * 0.68, h * 0.72, w * 0.6, h * 0.8);
  c.quadraticCurveTo(w * 0.56, h * 0.9, w * 0.58, h); c.lineTo(w, h); c.closePath(); c.fill();
  // green delta tint + highland tint
  const land = c.createRadialGradient(w * 0.5, h * 0.62, 10, w * 0.5, h * 0.62, w * 0.32);
  land.addColorStop(0, 'rgba(120,170,80,0.65)'); land.addColorStop(1, 'rgba(120,170,80,0)');
  c.fillStyle = land; c.fillRect(0, 0, w, h);
  const hi = c.createLinearGradient(0, 0, 0, h * 0.5);
  hi.addColorStop(0, 'rgba(120,100,70,0.45)'); hi.addColorStop(1, 'rgba(120,100,70,0)');
  c.fillStyle = hi; c.fillRect(0, 0, w, h * 0.5);
  // Red River and its branches (stylised)
  c.strokeStyle = '#5a8aa0'; c.lineWidth = 6; c.lineCap = 'round';
  c.beginPath(); c.moveTo(w * 0.02, h * 0.12); c.quadraticCurveTo(w * 0.28, h * 0.42, w * 0.46, h * 0.56); c.quadraticCurveTo(w * 0.52, h * 0.64, w * 0.58, h * 0.74); c.stroke();
  c.lineWidth = 4;
  c.beginPath(); c.moveTo(w * 0.46, h * 0.56); c.quadraticCurveTo(w * 0.52, h * 0.58, w * 0.62, h * 0.66); c.stroke();
  c.beginPath(); c.moveTo(w * 0.5, h * 0.6); c.quadraticCurveTo(w * 0.5, h * 0.68, w * 0.54, h * 0.8); c.stroke();
  // parchment edge
  const e = c.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, w * 0.62);
  e.addColorStop(0, 'rgba(60,35,10,0)'); e.addColorStop(1, 'rgba(60,35,10,0.6)');
  c.fillStyle = e; c.fillRect(0, 0, w, h);
  c.strokeStyle = 'rgba(80,50,20,0.7)'; c.lineWidth = 10; c.strokeRect(5, 5, w - 10, h - 10);
}
const mapPt = (u, v) => [MAP[0] + (u - 0.5) * 40, 0.6, MAP[2] + (v - 0.5) * 28];
const ML = [0.46, 0.55], CL = [0.53, 0.54];                    // Mê Linh, Cổ Loa on the tile
const TOKENS = [[0.4, 0.5], [0.46, 0.46], [0.54, 0.62], [0.6, 0.67], [0.5, 0.72], [0.36, 0.6], [0.63, 0.58], [0.43, 0.66]];

// ---------------------------------------------------------------------------------------
// builders
// ---------------------------------------------------------------------------------------
function buildWorld(T, S) {
  const { THREE, scene } = T;
  const lo = T.quality < 0.75;
  const g = new THREE.Group();
  scene.add(g);
  S.world = g;
  g.add(K.terrain(T, { w: 330, d: 300, nx: lo ? 64 : 96, nz: lo ? 58 : 88, hf, col, x: 40, z: -20 }));
  S.river = K.waterPlane(T, { w: 420, d: 90, color: '#b07850', emissive: '#2c180c', opacity: 0.94, repeat: [40, 8] });
  S.river.position.set(40, 0, 50);
  g.add(S.river);
  // paddies (instanced, seedling green)
  const n = PADDY.cols * PADDY.rows;
  const pad = new THREE.InstancedMesh(new THREE.BoxGeometry(PADDY.dx - 0.5, 0.12, PADDY.dz - 0.45), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3, metalness: 0.1 }), n);
  const m4 = new THREE.Matrix4(), cc = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const cx = i % PADDY.cols, r = Math.floor(i / PADDY.cols);
    const x = PADDY.x0 + cx * PADDY.dx, z = PADDY.z0 + r * PADDY.dz;
    m4.compose(new THREE.Vector3(x, hf(x, z) + 0.06, z), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1));
    pad.setMatrixAt(i, m4);
    cc.set((cx * 7 + r * 3) % 4 ? '#6e9a44' : '#82a84e'); pad.setColorAt(i, cc);
  }
  pad.receiveShadow = true;
  g.add(pad);
  // village (instanced) + bamboo + trees
  g.add(P.stiltVillage(T, HOUSES, hf));
  g.add(K.forest(T, { seed: 'c09s02-bamboo', n: lo ? 22 : 40, area: [-60, -30, 60, 4], hf, kinds: ['round'], h: [2.6, 4.4], color: '#4f7a36', avoid: (x, z) => HOUSES.some(([hx, hz]) => Math.hypot(hx - x, hz - z) < 5) || Math.hypot(x - H1[0], z - H1[1]) < 8 || Math.hypot(x - H2[0], z - H2[1]) < 8 }));
  g.add(K.forest(T, { seed: 'c09s02-far', n: lo ? 20 : 40, area: [-60, -70, 140, -40], hf, kinds: ['round'], h: [4, 8], color: '#3f6a30' }));
  // banyan beside the gathering ground
  const by = new THREE.Group();
  const bark = K.mat(T, '#4a3a28', { flat: false }), leaf = K.mat(T, '#2f5a2c');
  const trunk = new THREE.Mesh(T.track(new THREE.CylinderGeometry(0.9, 1.4, 6, 8)), bark); trunk.position.y = 3; trunk.castShadow = true; by.add(trunk);
  const ico = T.track(new THREE.IcosahedronGeometry(1, 1));
  [[0, 7.5, 0, 4.2, 2.6], [-3.4, 6.6, 1.2, 3.0, 2.0], [3.4, 6.8, -1.0, 3.2, 2.1], [0.6, 8.8, 1.6, 2.8, 1.8], [-1.6, 6.2, -2.8, 2.8, 1.8]].forEach(([x, y, z, rx, ry]) => {
    const l = new THREE.Mesh(ico, leaf); l.position.set(x, y, z); l.scale.set(rx, ry, rx * 0.9); l.castShadow = true; by.add(l);
  });
  for (let i = 0; i < 5; i++) {
    const rt = new THREE.Mesh(T.track(new THREE.CylinderGeometry(0.05, 0.08, 5, 4)), bark);
    rt.position.set(-3 + i * 1.5, 4.8, 1.8 + (i % 2) * 0.4); by.add(rt);
  }
  by.position.set(47, hf(47, 17), 17);
  g.add(by);
  S.banyan = by;
  // peach trees in bloom (spring), pink crowns
  [[10, 4], [46, 2]].forEach(([x, z]) => { const t = K.tree(T, { kind: 'round', h: 3.2, color: '#e8a0b8', trunk: '#4a3624' }); t.position.set(x, hf(x, z), z); g.add(t); });
  // heroes' house (veranda faces +z) and the storehouse (grey tiles)
  const h1 = P.stiltHouse(T, { w: 4.8, d: 3.0, h: 1.4, stilts: 1.5 });
  h1.position.set(H1[0], hf(H1[0], H1[1]), H1[1]);
  g.add(h1);
  S.h1 = h1;
  const st = K.house(T, { w: 3.2, d: 2.4, h: 1.5, roof: 'hip', wall: '#8a6a44', roofColor: '#6a6a72', door: false });
  st.position.set(STORE[0], hf(STORE[0], STORE[1]), STORE[1]);
  g.add(st);
  S.store = st;
  // the biggest house (b5): stilts 1.6, steps on the +z side
  const h2 = P.stiltHouse(T, { w: 6.4, d: 3.6, h: 1.7, stilts: 1.6, veranda: true, wall: '#b8965f', roof: '#a08a58' });
  h2.position.set(H2[0], hf(H2[0], H2[1]), H2[1]);
  g.add(h2);
  S.h2 = h2;
  const stepM = K.mat(T, '#6a4a2a', { flat: false });
  S.steps = [];
  for (let k = 0; k < 5; k++) {
    const sb = new THREE.Mesh(T.track(new THREE.BoxGeometry(1.7, 0.16, 0.52)), stepM);
    sb.position.set(H2[0], hf(H2[0], H2[1]) + 1.62 - 0.33 * (k + 1) + 0.0, H2[1] + 1.8 + 1.2 + 0.52 * k + 0.2);
    sb.castShadow = true; g.add(sb); S.steps.push(sb);
  }
  // gathering platform, bronze drum on a stand, 4 banners
  const gy = hf(PL[0], PL[1]);
  const plat = new THREE.Mesh(T.track(new THREE.CylinderGeometry(3.4, 4.0, 0.62, 14)), K.mat(T, '#7a5c3c', { flat: false }));
  plat.position.set(PL[0], gy + 0.31, PL[1]); plat.receiveShadow = plat.castShadow = true; g.add(plat);
  S.platTop = gy + 0.62;
  S.drum = P.drumOnStand(T, { r: 0.5, standH: 0.42 });
  S.drum.position.set(PL[0] + 2.2, S.platTop, PL[1] + 0.5);
  g.add(S.drum);
  S.drumStrike = T.glow('#ffe2a0', 2.4, 0); S.drumStrike.position.set(PL[0] + 2.2, S.platTop + S.drum.userData.topY + 0.1, PL[1] + 0.5); g.add(S.drumStrike);
  S.banners = [[-2.9, -2.9], [3.2, -3.0], [-3.0, 2.6], [3.4, 2.4]].map(([dx, dz]) => {
    const b = P.banner(T, { h: 3.4 });
    b.position.set(PL[0] + dx, S.platTop, PL[1] + dz);
    g.add(b); return b;
  });
  // village banners (b4 end): on the roofs of three houses
  S.roofBanners = [[HOUSES[2][0], HOUSES[2][1]], [HOUSES[3][0], HOUSES[3][1]], [HOUSES[4][0], HOUSES[4][1]], [H1[0] + 1.2, H1[1]]].map(([x, z], i) => {
    const b = P.banner(T, { h: 2.4 });
    b.position.set(x, hf(x, z) + (i === 3 ? 3.4 : 5.0), z);
    g.add(b); return b;
  });
  // procession banner poles are carried by the A people (see buildPeople)
  // governor's compound: walls, hall, gate, 4 grey-blue banners, 3 carts
  const cg = new THREE.Group();
  cg.position.set(COMP[0], hf(COMP[0], COMP[2]), COMP[2]);
  const wall = K.mat(T, '#9a9aa0');
  for (const [x, z, w, d] of [[0, -6, 16, 0.4], [-8, 0, 0.4, 12.4], [8, 0, 0.4, 12.4], [-5.5, 6, 5, 0.4], [5.5, 6, 5, 0.4]]) {
    const m = new THREE.Mesh(T.track(new THREE.BoxGeometry(w, 1.1, d)), wall); m.position.set(x, 0.55, z); m.castShadow = m.receiveShadow = true; cg.add(m);
  }
  const court = new THREE.Mesh(T.track(new THREE.BoxGeometry(15.4, 0.05, 11.6)), K.mat(T, '#b4a888', { flat: false })); court.position.set(0, 0.03, 0); court.receiveShadow = true; cg.add(court);
  // the gate is a roof on four posts, so the way into the courtyard stays open
  const gate = K.house(T, { w: 4.2, d: 1.8, h: 0.5, stilts: 2.4, roof: 'hip', wall: '#8a8a90', roofColor: '#5a5a66', door: false });
  gate.position.set(0, 0, 6);
  const hall = K.house(T, { w: 6.4, d: 3.4, h: 2.2, roof: 'hip', wall: '#8a7a66', roofColor: '#4a4a56', door: false });
  hall.position.set(0, 0, -3);
  cg.add(gate, hall);
  S.compBanners = [[-6.5, 3], [6.5, 3], [-6.5, -4.5], [6.5, -4.5]].map(([x, z]) => {
    const b = P.banner(T, { h: 3.0, grey: true });
    b.position.set(x, 0, z); cg.add(b); return b;
  });
  g.add(cg);
  S.comp = cg;
  S.carts = [0, 1, 2].map(() => {
    const c = new THREE.Group();
    const bx = new THREE.Mesh(T.track(new THREE.BoxGeometry(2.0, 0.7, 1.2)), K.mat(T, '#6a5a44', { flat: false })); bx.position.y = 0.75; c.add(bx);
    const cover = new THREE.Mesh(T.track(new THREE.BoxGeometry(1.8, 0.6, 1.1)), K.mat(T, '#8a8a90')); cover.position.y = 1.4; c.add(cover);
    for (const z of [-0.65, 0.65]) { const w = new THREE.Mesh(T.track(new THREE.CylinderGeometry(0.45, 0.45, 0.1, 10)), K.mat(T, '#3a2a1a')); w.rotation.x = Math.PI / 2; w.position.set(0, 0.45, z); c.add(w); }
    const bn = P.banner(T, { h: 2.4, grey: true }); bn.position.set(-0.9, 0.9, 0); c.add(bn);
    c.userData.banner = bn;
    g.add(c); return c;
  });
  // smoke (intro + b1)
  const pt = K.puffTex(T, 'c09s02-smoke', '200,196,190');
  S.smoke = [0, 1, 2, 3].map(() => { const s = K.texSprite(T, pt, 2, 2, { opacity: 0 }); scene.add(s); return s; });
}

function buildMap(T, S) {
  const { THREE, scene } = T;
  const g = new THREE.Group();
  g.position.set(MAP[0], MAP[1], MAP[2]);
  const top = new THREE.MeshStandardMaterial({ map: T.canvasTexture(1024, 720, (c) => mapTex(c, 1024, 720)), roughness: 1 });
  const side = new THREE.MeshStandardMaterial({ color: '#6a4a2a', roughness: 1 });
  const tile = new THREE.Mesh(new THREE.BoxGeometry(40, 1, 28), [side, side, top, side, side, side]);
  tile.receiveShadow = true;
  g.add(tile);
  const mm = new THREE.MeshStandardMaterial({ color: '#7a8a5a', roughness: 1, flatShading: true });
  const r = T.rng('c09s02-mapmtn');
  for (let i = 0; i < 18; i++) {
    const u = 0.03 + r() * 0.5, v = 0.03 + r() * 0.3;
    const m = new THREE.Mesh(new THREE.ConeGeometry(0.8 + r() * 1.2, 0.8 + r() * 1.6, 5), mm);
    m.position.set((u - 0.5) * 40, 1.0, (v - 0.5) * 28); m.castShadow = true; g.add(m);
  }
  // pale grey-blue wash over the north ("phương Bắc"): origin at the north edge, scaled southwards in 4 steps
  const wg = new THREE.PlaneGeometry(38, 13);
  wg.rotateX(-Math.PI / 2); wg.translate(0, 0, 6.5);
  const washTex = T.canvasTexture(8, 128, (c) => { const gr = c.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(130,150,175,0.85)'); gr.addColorStop(0.75, 'rgba(130,150,175,0.55)'); gr.addColorStop(1, 'rgba(130,150,175,0)'); c.fillStyle = gr; c.fillRect(0, 0, 8, 128); });
  S.wash = new THREE.Mesh(wg, new THREE.MeshBasicMaterial({ map: washTex, transparent: true, depthWrite: false, fog: false }));
  S.wash.position.set(0, 1.2, -13.6); S.wash.renderOrder = 3;
  g.add(S.wash);
  // Mê Linh and Cổ Loa dots
  const dotM = new THREE.MeshBasicMaterial({ color: '#ffd27a', fog: false });
  S.dots = [ML, CL].map(([u, v]) => {
    const d = new THREE.Mesh(T.track(new THREE.SphereGeometry(0.35, 12, 8)), dotM);
    const p = mapPt(u, v); d.position.set(p[0] - MAP[0], 1.1, p[2] - MAP[2]);
    const gl = T.glow('#ffd27a', 4, 0); gl.position.copy(d.position); gl.position.y = 1.4;
    g.add(d, gl); d.userData.glow = gl; return d;
  });
  // pennant tokens (b4)
  S.tokens = TOKENS.map(([u, v]) => {
    const b = P.banner(T, { h: 2.2, w: 1.0, h2: 0.5 });
    const p = mapPt(u, v); b.position.set(p[0] - MAP[0], 1.0, p[2] - MAP[2]);
    g.add(b); return b;
  });
  scene.add(g);
  S.map = g;
}

function buildPeople(T, S) {
  const { THREE, scene } = T;
  const g = new THREE.Group();
  scene.add(g);
  S.ppl = g;
  const POOL = [['woman', 0], ['woman', 1], ['woman', 2], ['man', 0], ['man', 1], ['worker', 0], ['worker', 1], ['woman', 3], ['man', 2], ['worker', 2], ['woman', 0], ['man', 1]];
  S.pool = POOL.map(([m, i], k) => P.A(T, m, i + (k > 5 ? 1 : 0), { skin: P.SKIN[k % 4] }));
  S.poolBlobs = S.pool.map(() => P.blobFor(T, g, 0.4));
  S.pool.forEach((c) => g.add(c));
  // B: the two sisters (generic faces: brown robe + ochre robe, black head cloth, gold band) and the drummer
  S.tt = P.hero(T, { robe: '#8a5a2a', top: '#8a5a2a', belt: P.COL.ochre, skin: P.SKIN[2], height: 1.58 });
  S.tn = P.hero(T, { robe: '#d8a030', top: '#d8a030', belt: '#7a5a3a', skin: P.SKIN[0], height: 1.54 });
  S.dr = P.B(T, { height: 1.64, skin: P.SKIN[3], top: P.COL.brown2, kilt: P.COL.linen2, wrap: P.COL.indigo, band: P.COL.ochre });
  K.attach(S.dr, 'handR', P.stick(T, 0.4));
  K.attach(S.dr, 'handL', P.stick(T, 0.4));
  S.bb = [S.tt, S.tn, S.dr].map(() => P.blobFor(T, g, 0.42));
  g.add(S.tt, S.tn, S.dr);
  // baskets for the b1 carriers (held in front of the chest) and the pennant poles of the b3 followers
  S.basket = [0, 1, 2].map((i) => { const b = P.basket(T, { r: 0.24, h: 0.2, fill: i === 1 ? '#e8dcc0' : '#6a4a2a' }); g.add(b); return b; });
  // pennant poles for the A people of the procession: children of their carriers (visible only in b3), held in front of the chest
  S.carryBanner = [0, 1, 3, 4, 5, 6].map((owner) => { const b = P.banner(T, { h: 2.4 }); b.visible = false; b.position.set(0, 0.9, 0.38); S.pool[owner].add(b); return b; });
  // boats (b2): hull + stern pole for the standing punter
  S.boats = [0, 1].map(() => {
    const bt = P.boat3d(T, { length: 4.8, beam: 1.1 });
    const pole = new THREE.Mesh(T.track(new THREE.CylinderGeometry(0.03, 0.035, 3.0, 5)), K.mat(T, '#7a5230', { flat: false }));
    pole.position.set(-1.6, 0.9, 0.75); pole.rotation.z = 0.18; bt.add(pole);
    g.add(bt); return bt;
  });
  // elephants (b3): 2 rounded 3D with howdahs, 3 cut-outs from the real photo
  S.el = [0, 1].map(() => { const e = P.elephant3d(T, { scale: 0.9 }); g.add(e); return e; });
  S.elBlobs = S.el.map(() => { const b = K.shadowBlob(T, 2.4, 0.35); b.scale.set(1.8, 1, 1); g.add(b); return b; });
  S.cut = [0, 1, 2].map(() => { const c = K.cutout(T, S, 'elephant', { length: 4.2, shadow: 1.2 }); g.add(c); return c; });
}

// ---------------------------------------------------------------------------------------
// pure helpers
// ---------------------------------------------------------------------------------------
/** Walk from a to b starting at t0 with speed v (m/s): {x, z, moving, ry}. */
function walk(a, b, t, t0, v) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const k = clamp((t - t0) * v / d, 0, 1);
  return { x: lerp(a[0], b[0], k), z: lerp(a[1], b[1], k), moving: k > 0 && k < 1, ry: Math.atan2(b[0] - a[0], b[1] - a[1]) };
}
const gy = (x, z) => hf(x, z);

/** x of the front sister's elephant in b3 (procession moves +x). */
const procX = (t) => -2 + 1.1 * t;
const PROC_Z = 12.6;

// where the crowd of b2 stands (north of the platform, between the camera and it), relative to the platform
const GOALS = [[-5.5, -6], [-1.5, -7.5], [3, -6.8], [7, -5.5], [-8.5, -3.5], [-3.5, -4.8], [5.5, -4.6], [9.5, -3.2]].map(([dx, dz]) => [PL[0] + dx, PL[1] + dz]);

function camFor(b, t) {
  if (b < 0) return { p: [-30, 5.5, 38], l: [-12, 2.5, 0], f: 42 };
  if (b === 0) {
    if (t < 7.6) {
      return K.camAt([
        { t: 0, p: [MAP[0] + 2, 34, MAP[2] + 30], l: [MAP[0], 0, MAP[2] + 1], f: 42 },
        { t: 3.7, p: [MAP[0] + 1, 30, MAP[2] + 26], l: [MAP[0], 0, MAP[2] + 1], f: 42 },
        { t: 7.6, p: [MAP[0] - 2, 22, MAP[2] + 12], l: [MAP[0] - 1, 0, MAP[2] + 2], f: 40 },
      ], t);
    }
    return K.camAt([
      { t: 7.6, p: [-34, 9, 34], l: [-14, 1.8, 4], f: 44 },
      { t: 11.0, p: [-26, 3.8, 21], l: [-14, 2.0, 3], f: 44 },
      { t: 15.0, p: [-22, 3.4, 19], l: [-14, 2.1, 2.4], f: 40 },
      { t: 21, p: [-21, 3.3, 18], l: [-14, 2.1, 2.4], f: 38 },
    ], t);
  }
  if (b === 1) return K.orbit({ c: [PL[0], 0, PL[1]], r: 15, h: 3.4, a0: 2.7, a1: 3.75, t0: 0, t1: 19, look: [PL[0] + 0.4, 2.0, PL[1]], f: 42 })(t);
  if (b === 2) {
    const X = (u) => procX(u);
    return K.camAt([
      { t: 0, p: [X(0) - 5.5, 2.5, 21], l: [X(0) - 1.0, 2.7, PROC_Z], f: 42 },
      { t: 4.4, p: [X(4.4) + 2.0, 2.8, 24.5], l: [X(4.4) + 2.0, 2.6, PROC_Z], f: 44 },
      { t: 9.0, p: [X(9) + 2.5, 3.4, 30], l: [X(9) + 2.5, 2.2, PROC_Z], f: 44 },
      { t: 13.5, p: [X(13.5) - 5, 2.9, 25.5], l: [X(13.5) - 9, 2.2, 14.6], f: 44 },
      { t: 17, p: [X(17) - 5, 7.5, 35], l: [X(17) - 4, 1.5, 12], f: 44 },
    ], t);
  }
  if (b === 3) {
    if (t < 8.7) {
      return K.camAt([
        { t: 0, p: [COMP[0] - 20, 7.5, COMP[2] + 32], l: [COMP[0] + 8, 1.5, COMP[2] + 8], f: 44 },
        { t: 4.4, p: [COMP[0] - 7, 5.8, COMP[2] + 25], l: [COMP[0] + 2, 1.6, COMP[2] + 3], f: 44 },
        { t: 8.7, p: [COMP[0] + 0.3, 3.1, COMP[2] + 15], l: [COMP[0], 1.5, COMP[2] - 2], f: 44 },
      ], t);
    }
    if (t < 12.7) return K.camAt([{ t: 8.7, p: [MAP[0] + 1, 30, MAP[2] + 26], l: [MAP[0], 0, MAP[2] + 1], f: 42 }, { t: 12.7, p: [MAP[0], 26, MAP[2] + 21], l: [MAP[0], 0, MAP[2] + 1], f: 42 }], t);
    return K.camAt([{ t: 12.7, p: [-12, 3.6, 22], l: [-9, 2.8, 6], f: 44 }, { t: 16, p: [-10, 3.8, 23], l: [-9, 2.8, 6], f: 44 }], t);
  }
  if (b === 4) {
    return K.camAt([
      { t: 0, p: [4.5, 3.6, 15.5], l: [0.5, 2.4, -3.2], f: 42 },
      { t: 9, p: [3.0, 3.4, 14.5], l: [0.5, 2.4, -3.2], f: 40 },
      { t: 22, p: [2.0, 3.4, 14.0], l: [0.4, 2.4, -3.2], f: 40 },
    ], t);
  }
  return { p: [0, 6, 14], l: [0, 1, 0], f: 45 };
}

const PAL = {
  mist: { ...K.preset('mist'), density: 0.017, keyI: 1.5, sunDir: [-0.4, 0.3, 0.8], sunAmt: 0, exposure: 1.25, top: '#7a8a8a', mid: '#c8c4a8' },
  morningN: { ...K.preset('day'), top: '#4a6a9a', mid: '#f0d8a8', fog: '#c8c8a8', density: 0.0075, key: '#ffe0a8', keyI: 2.5, sunDir: [0.35, 0.5, -0.65], sunAmt: 0, hemiI: 1.05, exposure: 1.1 },
  morning: { ...K.preset('day'), top: '#4a6a9a', mid: '#f0d8a8', fog: '#c8c8a8', density: 0.0075, key: '#ffe0a8', keyI: 2.5, sunDir: [-0.5, 0.45, 0.7], sunAmt: 0, hemiI: 1.05, exposure: 1.1 },
  noon: { ...K.preset('day'), density: 0.007, keyI: 2.7, sunDir: [-0.3, 0.7, 0.6], sunAmt: 0, exposure: 1.05, fog: '#c4c8c0' },
  golden: { ...K.preset('golden'), density: 0.0065, sunDir: [-0.6, 0.28, 0.75], sunAmt: 0, keyI: 2.5, exposure: 1.1 },
  map: { ...K.preset('day'), top: '#d8c8a0', mid: '#e8d8b0', bot: '#6a5a44', fog: '#d8c8a0', density: 0.002, key: '#fff0d0', keyI: 2.4, sunDir: [-0.2, 0.9, 0.5], sunAmt: 0, hemiI: 1.1, exposure: 1.1 },
};
const setOf = (b, t) => (b === 0 && t < 7.6 ? 'map' : b === 3 && t >= 8.7 && t < 12.7 ? 'map' : 'world');

export default {
  id: 'c09s02',
  mode: '3d',
  images: { elephant: 'c09/elephant', temple: 'c09/hat_mon_temple' },
  ambient: { name: 'wind', vol: 0.12 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Bấm để về làng Mê Linh', hotspot: { x: 900, y: 520 },
      sfx: [{ at: 0.3, name: 'wind', opts: { vol: 0.15, dur: 4 } }, { at: 1.5, name: 'chime', opts: { vol: 0.3 } }, { at: 7.0, name: 'whoosh', opts: { vol: 0.2 } }, { at: 9.0, name: 'chirp', opts: { vol: 0.25 } },
        { at: 11.0, name: 'thud', opts: { size: 'small', vol: 0.2 } }, { at: 11.6, name: 'thud', opts: { size: 'small', vol: 0.2 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Xem dân làng tụ họp', hotspot: { x: 1250, y: 560 },
      sfx: [{ at: 0.5, name: 'water', opts: { vol: 0.15, dur: 2 } }, ...[6.0, 6.8, 7.6].map((at) => ({ at, name: 'thud', opts: { size: 'big', pitch: 0.7, vol: 0.4 } })), { at: 7.7, name: 'hum', opts: { vol: 0.2 } },
        ...[9.0, 9.8, 10.6, 11.4].map((at) => ({ at, name: 'whoosh', opts: { vol: 0.15 } })), { at: 14.0, name: 'chime', opts: { vol: 0.3 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Xem Hai Bà cưỡi voi', hotspot: { x: 1100, y: 480 },
      sfx: [...[1.0, 1.8, 2.6, 3.4, 4.2, 5.0].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.25 } })), { at: 6.0, name: 'roar', opts: { size: 'small', vol: 0.15, pitch: 1.3 } }, { at: 9.0, name: 'whoosh', opts: { vol: 0.15 } }, { at: 13.0, name: 'chirp', opts: { vol: 0.25 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Xem cờ bay khắp nơi', hotspot: { x: 1400, y: 420 },
      sfx: [{ at: 1.5, name: 'whoosh', opts: { vol: 0.2, pitch: 0.8 } }, { at: 4.0, name: 'wind', opts: { vol: 0.15, dur: 3 } }, ...[9.0, 9.4, 9.8, 10.2, 10.6, 11.0, 11.4, 11.8].map((at, i) => ({ at, name: 'pop', opts: { vol: 0.22, pitch: 1.0 + i * 0.07 } })), { at: 13.0, name: 'chime', opts: { vol: 0.3 } }] },
    { id: 'b5', duration: DUR[4], hint: 'Xem Trưng Vương ở Mê Linh', hotspot: { x: 960, y: 520 },
      sfx: [...[2.0, 2.7, 3.4].map((at) => ({ at, name: 'thud', opts: { size: 'big', pitch: 0.75, vol: 0.35 } })), { at: 3.5, name: 'hum', opts: { vol: 0.15 } }, { at: 6.0, name: 'chirp', opts: { vol: 0.25 } }, { at: 10.0, name: 'chime', opts: { vol: 0.3 } }, { at: 14.5, name: 'chime', opts: { vol: 0.3 } }, { at: 17.0, name: 'sparkle', opts: { vol: 0.2 } }] },
    { id: 'b6', duration: DUR[5], hint: 'Xem lại cả chương nhỏ', hotspot: { x: 960, y: 420 }, recap: { title: 'Tóm tắt', at: { 0: 13, 1: 12, 2: 10, 3: 11, 4: 6 } },
      sfx: [...[1.0, 4.3, 7.4, 9.4, 14.5].map((at) => ({ at, name: 'chime', opts: { vol: 0.25 } })), { at: 20.7, name: 'whoosh', opts: { vol: 0.2 } }, { at: 22.8, name: 'thud', opts: { size: 'big', pitch: 0.7, vol: 0.3 } }] },
  ],

  init(S, g) { K.bindImages(S, g); },

  init3d(T, S) {
    const { THREE, scene } = T;
    S.A = K.atmosphere(T, { preset: 'day', shadowBox: 34 });
    buildWorld(T, S);
    buildMap(T, S);
    buildPeople(T, S);
    S.cut.forEach((c) => { c.visible = false; });
  },

  render3d(T, b, t, S) {
    const time = T.time;
    const set = setOf(b, t);
    const st = step(t, 12);
    // ---- camera + atmosphere
    K.setCam(T, camFor(b, t), time, b === 1 ? 0.12 : 0.2);
    let pal;
    if (b < 0) pal = PAL.mist;
    else if (b === 0) pal = t < 7.6 ? PAL.map : K.mixAtmo(T, PAL.mist, PAL.morning, sseg(t, 7.6, 12));
    else if (b === 1) pal = PAL.morningN;                 // the camera looks south at the platform: light from behind it (north)
    else if (b === 2) pal = PAL.morning;
    else if (b === 3) pal = set === 'map' ? PAL.map : t < 8.7 ? PAL.noon : PAL.morning;
    else pal = PAL.golden;
    const anchor = set === 'map' ? MAP : b === 1 ? [PL[0], 0, PL[1]] : b === 2 ? [procX(t), 0, PROC_Z] : b === 3 ? [COMP[0], 0, COMP[2]] : b === 4 ? [0, 0, -3] : [-14, 0, 4];
    if (b === 3 && set === 'world' && t >= 12.7) anchor[0] = -10, anchor[2] = 8;
    K.applyAtmosphere(T, S.A, pal, { anchor, keyDist: 46 });
    S.world.visible = set === 'world';
    S.store.visible = b !== 4;                              // keeps the b5 frame clear of the storehouse roof
    S.map.visible = set === 'map';
    S.ppl.visible = set === 'world';
    S.pool.forEach((c, i) => { c.visible = false; S.poolBlobs[i].visible = false; });
    S.bb.forEach((x) => { x.visible = false; });
    [S.tt, S.tn, S.dr].forEach((c) => { c.visible = false; });
    S.basket.forEach((x) => { x.visible = false; });
    S.boats.forEach((x) => { x.visible = false; });
    S.el.forEach((x, i) => { x.visible = false; S.elBlobs[i].visible = false; });
    S.cut.forEach((x) => { x.visible = false; });
    S.carryBanner.forEach((x) => { x.visible = false; });
    S.smoke.forEach((s) => { s.visible = false; });
    S.steps.forEach((s) => { s.visible = b === 4; });
    S.drum.visible = S.drumStrike.visible = b === 1 || b === 4;
    S.drumStrike.material.opacity = 0;
    S.banners.forEach((x) => { x.visible = b === 1; });
    S.roofBanners.forEach((x) => { x.visible = b === 3 && t >= 12.7; });
    S.carts.forEach((x) => { x.visible = b === 3 && t < 8.7; });
    S.comp.visible = b === 3 && t < 8.7;
    K.setWater(S.river, 0.0, time, { flow: [0.01, 0.0] });
    const pool = S.pool, blobs = S.poolBlobs;
    const place = (i, x, z, ry, pose, o = {}) => {
      const c = pool[i], y = gy(x, z) + (o.dy || 0);
      c.visible = blobs[i].visible = true;
      P.put(c, blobs[i], x, y, z, ry);
      P.poseB(c, pose, st, o);
    };
    const placeB = (c, bi, x, y, z, ry, pose, o = {}) => {
      c.visible = S.bb[bi].visible = true;
      P.put(c, S.bb[bi], x, y, z, ry);
      P.poseB(c, pose, st, o);
    };

    // ---- smoke from one house (intro, b1)
    if (b <= 0 && set === 'world') {
      S.smoke.forEach((s, i) => {
        const u = ((time * 0.22 + i / S.smoke.length) % 1);
        s.visible = true;
        s.position.set(HOUSES[2][0] + u * 2.4, gy(HOUSES[2][0], HOUSES[2][1]) + 4.8 + u * 8, HOUSES[2][1] - u);
        s.scale.set(1.5 + u * 4, 1.5 + u * 4, 1);
        s.material.opacity = 0.5 * Math.sin(u * Math.PI);
      });
    }

    // ---------------- b1: map, then the village
    if (b === 0 && set === 'map') {
      // wash grows in 4 stepped moves after "phương Bắc sang cai trị" (3.7 s)
      const wk = Math.floor(clamp((t - 3.9) / 1.0, 0, 1) * 4) / 4 + (t > 3.9 ? 0.0 : 0);
      S.wash.scale.set(1, 1, Math.max(0.02, t < 3.9 ? 0.02 : wk + 0.0));
      S.wash.material.opacity = t < 3.9 ? 0 : 1;
      S.dots[0].userData.glow.material.opacity = 0.7 * win(t, 4.8, 99);
      S.dots[1].userData.glow.material.opacity = 0.7 * win(t, 0.8, 99);
      S.dots.forEach((d) => { d.visible = true; });
      S.tokens.forEach((x) => { x.visible = false; });
    }
    if (b === 0 && set === 'world') {
      // three A carriers walk baskets to the storehouse (stop at 11.0, baskets set down), two women idle by a house
      [0, 1, 2].forEach((i) => {
        const w = walk([-11.5 - 1.5 * i, 9.6 + 0.3 * i], [-5.5 - 1.5 * i, 9.6 + 0.3 * i], t, 4.0, 0.85);
        place(i, w.x, w.z, Math.PI / 2, w.moving ? 'carry' : 'stand', { speed: 0.85, phase: i * 0.3 });
        S.basket[i].visible = true;
        const bk = S.basket[i];
        if (w.moving) bk.position.set(w.x + 0.36, gy(w.x, w.z) + 0.86, w.z); else bk.position.set(w.x + 0.9, gy(w.x, w.z) + 0.02, w.z + 0.3);
      });
      place(7, H1[0] - 5.8, H1[1] + 3.2, 0.5, 'stand', { phase: 0.3 });
      place(10, H1[0] + 6.2, H1[1] + 3.8, -0.6, 'stand', { phase: 0.8 });
      // B: the two sisters on the veranda, looking toward the road, with a slight head turn
      const vy = gy(H1[0], H1[1]) + 1.5 + 0.07, vz = H1[1] + 1.5 + 0.6 + 0.1;
      placeB(S.tt, 0, H1[0] - 0.8, vy, vz, 0.1, 'stand', { phase: 0.1 });
      placeB(S.tn, 1, H1[0] + 0.8, vy, vz, -0.1, 'stand', { phase: 0.6 });
    }

    // ---------------- b2: Hát Môn gathering
    if (b === 1) {
      const gyP = S.platTop;
      // 8 A arrive on foot from the west (12-16 m away), then stand and watch the platform; thinned on low quality
      GOALS.forEach(([gx, gz], i) => {
        if (i >= 4 && T.quality < 0.75) return;
        const a = [gx - 12 - (i % 3) * 1.6, gz + (i % 2 ? 2.4 : -1.4)];
        const w = walk(a, [gx, gz], t, 0.2 + 0.4 * i, 1.15);
        const face = Math.atan2(PL[0] - gx, PL[1] - gz);
        place(i, w.x, w.z, w.moving ? w.ry : face, w.moving ? 'walk' : 'stand', { speed: 0.95, phase: i * 0.37 });
      });
      // two boats arrive from the west along the river, one standing punter each (+ one seated passenger)
      S.boats.forEach((bt, i) => {
        const a = [-6 - 9 * i, 39.6 - 1.4 * i], z1 = [20 - 5 * i, 38.6 - 1.0 * i];
        const w = walk(a, z1, t, 0.0, 1.5);
        bt.visible = true;
        bt.position.set(w.x, 0.12 + 0.03 * Math.sin(time * 1.3 + i), w.z);
        bt.rotation.y = -Math.atan2(z1[1] - a[1], z1[0] - a[0]);
        const cx = bt.position.x, cz = bt.position.z, ca = Math.cos(bt.rotation.y), sa = Math.sin(bt.rotation.y);
        const local = (lx, lz) => [cx + lx * ca + lz * sa, cz - lx * sa + lz * ca];
        const [px, pz] = local(-1.6, 0.0);
        place(8 + i, px, pz, bt.rotation.y + Math.PI / 2, 'stand', { dy: 0.2 + 0.0, phase: i * 0.5 });
        pool[8 + i].position.y = bt.position.y + 0.12;
        blobs[8 + i].visible = false;
        if (i === 0) {
          const [qx, qz] = local(0.9, 0.0);
          place(10, qx, qz, bt.rotation.y + Math.PI / 2, 'sit', { seat: 0.28 });
          pool[10].position.y = bt.position.y + 0.1;
          blobs[10].visible = false;
        }
      });
      // B: Trưng Trắc steps up and raises one hand (t 3-5), Trưng Nhị stands beside her; B drummer strikes the drum
      const wv = seg(t, 2.6, 4.2);
      const face = -0.95;
      placeB(S.tt, 0, PL[0] - 0.6, gyP, PL[1] - 0.5, face, wv > 0.5 ? 'wave' : 'stand', { phase: 0.2 });
      placeB(S.tn, 1, PL[0] + 0.5, gyP, PL[1] + 1.7, face, 'stand', { phase: 0.7 });
      const hit = t > 5.7 && t < 8.6;
      placeB(S.dr, 2, PL[0] + 1.4, gyP, PL[1] + 0.5, Math.PI / 2, hit ? 'drum' : 'stand', { speed: 1.25 });
      S.drumStrike.material.opacity = hit ? 0.5 * (0.5 + 0.5 * Math.sin(st * 1.25 * TAU * 2)) : 0;
      // banners rise one by one at 9.0 / 9.8 / 10.6 / 11.4 (4 stepped moves each)
      S.banners.forEach((bn, i) => {
        const k = Math.floor(clamp((t - (CUE2[2] - 1.7 + 0.8 * i)) / 0.7, 0, 1) * 4) / 4;
        bn.userData.cloth.position.y = lerp(0.5, bn.userData.h - 0.3, k);
        P.setBanner(bn, t, i);
      });
    }

    // ---------------- b3: the procession
    if (b === 2) {
      const px = procX(st);
      S.el.forEach((e, i) => {
        const ex = px - 7.8 * i, ez = PROC_Z;
        e.visible = S.elBlobs[i].visible = true;
        e.position.set(ex, gy(ex, ez), ez);
        P.poseElephant(e, st, 1, true);
        S.elBlobs[i].position.set(ex, gy(ex, ez) + 0.02, ez);
        // the sister sits in the howdah (floor top = 3.05 * 0.9 + 0.06 * 0.9 above the feet), legs hidden inside the animal
        const sis = i ? S.tn : S.tt, fy = gy(ex, ez) + (3.05 + 0.06) * 0.9 + 0.12;
        placeB(sis, i, ex - 0.1 * 0.9, fy - 0.3, ez, Math.PI / 2, 'sit', { seat: 0.3 });
        sis.rotation.set(0, Math.PI / 2, 0);
      });
      // cut-out herd ahead (side view), only 2 on low quality
      [11, 17, 23].forEach((o, i) => {
        if (T.quality < 0.75 && i > 1) return;
        const c = S.cut[i], x = px + o, z = PROC_Z - 2.0 - i * 0.4;
        c.visible = true;
        c.position.set(x, gy(x, z), z);
        K.poseCutout(c, { t: st + i * 0.37, facing: 'right', walk: { hz: 0.55, amp: 0.025 }, tail: { amp: 0.05 } });
      });
      // two A women walk beside the sisters carrying banners; four A followers behind with pennants
      [0, 1].forEach((i) => {
        const x = px - 3.2 - 7.8 * i, z = PROC_Z + 2.4;
        place(i, x, z, Math.PI / 2, 'carry', { speed: 0.55, phase: i * 0.4 });
        const bn = S.carryBanner[i]; bn.visible = true; P.setBanner(bn, t, i);
      });
      const nf = T.quality < 0.75 ? 2 : 4;
      for (let i = 0; i < nf; i++) {
        const x = px - 18 - 2.7 * i, z = PROC_Z + (i % 2 ? 1.7 : -0.5);
        place(3 + i, x, z, Math.PI / 2, 'carry', { speed: 0.55, phase: 0.2 + i * 0.3 });
        const bn = S.carryBanner[2 + i]; bn.visible = true; P.setBanner(bn, t, i + 1);
      }
    }

    // ---------------- b4: compound, map tokens, banners in the village
    if (b === 3) {
      if (set === 'world' && t < 8.7) {
        S.carts.forEach((c, i) => {
          // path rel. to the compound: gate (0,6) -> (0,11) -> (14,14) -> (30,9) -> (44,-5) -> (56,-30) -> (66,-62)
          const path = [[0, 8], [0, 13], [14, 16], [30, 12], [44, -2], [56, -28], [66, -60]];
          const s0 = 6 - 5.5 * i + 2.6 * st;                       // metres along the path
          let acc = s0, px = path[0][0], pz = path[0][1], ang = 0;
          for (let k = 0; k < path.length - 1; k++) {
            const L = Math.hypot(path[k + 1][0] - path[k][0], path[k + 1][1] - path[k][1]);
            if (acc <= L || k === path.length - 2) { const u = clamp(acc / L, 0, 1); px = lerp(path[k][0], path[k + 1][0], u); pz = lerp(path[k][1], path[k + 1][1], u); ang = Math.atan2(path[k + 1][0] - path[k][0], path[k + 1][1] - path[k][1]); break; }
            acc -= L;
          }
          const wx = COMP[0] + px, wz = COMP[2] + pz;
          c.position.set(wx, gy(wx, wz), wz);
          c.rotation.y = ang - Math.PI / 2;
          P.setBanner(c.userData.banner, t, i);
          c.visible = s0 > 0;
        });
        // banners come down in 4 stepped moves between 5.0 and 8.0
        S.compBanners.forEach((bn, i) => {
          const k = Math.floor(clamp((t - (5.0 + 0.55 * i)) / 0.6, 0, 1) * 4) / 4;
          bn.userData.cloth.position.y = lerp(bn.userData.h - 0.3, 0.5, k);
          P.setBanner(bn, t, i);
        });
      }
      if (set === 'map') {
        S.wash.scale.set(1, 1, 1); S.wash.material.opacity = 1;
        S.dots.forEach((d) => { d.visible = true; d.userData.glow.material.opacity = 0.5; });
        S.tokens.forEach((tk, i) => {
          const t0 = 9.0 + 0.4 * i - 0.2, k = t - t0;
          const s = k < 0 ? 0 : k < 0.12 ? 0.5 : k < 0.28 ? 1.25 : 1;
          tk.visible = k >= 0;
          tk.scale.setScalar(Math.max(0.001, s * 1.0));
          P.setBanner(tk, t, i);
          tk.userData.cloth.position.y = tk.userData.h - 0.3;
        });
      }
      if (set === 'world' && t >= 12.7) {
        S.roofBanners.forEach((bn, i) => { bn.userData.cloth.position.y = bn.userData.h - 0.3; P.setBanner(bn, t, i); });
        // six A cheer on the road, hands up (glTF Victory)
        for (let i = 0; i < 6; i++) {
          const x = -16 + i * 2.0, z = 9.2 + (i % 2) * 1.2;
          place(i, x, z, 0.25 - i * 0.1, 'wave', { phase: i * 0.19, speed: 0.9 });
        }
      }
    }

    // ---------------- b5: Trưng Vương
    if (b === 4) {
      // Trưng Trắc: walks up the five steps (1.0 .. 4.2 s) facing away, turns at the top (4.2 .. 5.2), then stands (hand raised a little)
      const u = seg(t, 1.0, 4.2);
      const z0 = H2[1] + 1.8 + 1.2 + 0.52 * 4 + 0.9, z1 = H2[1] + 1.8 + 0.7;
      const zz = lerp(z0, z1, u);
      const stepTop = (z) => (z <= -2.86 ? 1.67 : z >= -0.26 ? 0.0 : 1.70 - 0.33 * (Math.floor((z + 2.86) / 0.52) + 1));
      const yy = gy(H2[0], H2[1]) + stepTop(zz);
      const turned = sseg(t, 4.2, 5.2);
      placeB(S.tt, 0, H2[0], yy, zz, Math.PI * (1 - turned), u > 0 && u < 1 ? 'walk' : turned > 0.5 ? 'wave' : 'stand', { speed: 0.9, phase: 0.1 });
      // six A cheer below (Victory), faces to her
      for (let i = 0; i < 6; i++) {
        const x = -4.0 + i * 1.4, z = H2[1] + 8.0 + (i % 2) * 1.2;
        place(i, x, z, Math.PI + 0.1 * (i - 2.5), t < 2.2 ? 'stand' : 'wave', { phase: i * 0.21, speed: 0.9 });
      }
      // B drummer to the right of the house beats the drum on its stand
      S.drum.position.set(H2[0] + 5.8, gy(H2[0] + 5.8, H2[1] + 3.6), H2[1] + 3.6);
      placeB(S.dr, 2, H2[0] + 4.9, gy(H2[0] + 4.9, H2[1] + 3.6), H2[1] + 3.6, Math.PI / 2, t > 1.6 && t < 5.2 ? 'drum' : 'stand', { speed: 1.25 });
      S.drumStrike.position.set(H2[0] + 5.8, S.drum.position.y + S.drum.userData.topY + 0.1, H2[1] + 3.6);
      S.drumStrike.material.opacity = t > 1.6 && t < 5.2 ? 0.45 * (0.5 + 0.5 * Math.sin(st * 1.25 * TAU * 2)) : 0;
    }
    if (b !== 4) { S.drum.position.set(PL[0] + 2.2, S.platTop, PL[1] + 0.5); S.drumStrike.position.set(PL[0] + 2.2, S.platTop + S.drum.userData.topY + 0.1, PL[1] + 0.5); }
  },

  render(g, b, t, S) {
    if (!S.tt) return;
    // small "hình minh họa" caption under a hero (no authentic likeness exists), drawn where the hero is on screen
    const tag = (obj, text, a, dx = 0) => {
      const q = K.pinXY(g, { x: obj.position.x, y: obj.position.y, z: obj.position.z });
      if (q && q.visible) K.chip(g, text, q.x + dx, Math.min(q.y + 36, 820), { size: 24, alpha: a, border: 'rgba(255,255,255,0.5)', color: '#e6e0d4' });
    };                                   // 3D did not initialise (no WebGL): the engine draws its own frame
    if (b < 0) {
      g.text.era('Năm 40 · gần 2.000 năm trước', g.p(t, 0.2, 1.4), { sub: 'Hai Bà Trưng' });
      g.fx.glow(960, 560, 260 + 30 * g.wave(g.time, 0.2), '#ffcf8a', 0.18);
      K.motes(g, 'c09s02-intro', '#ffe2b0', 36, 0.35);
      return;
    }
    if (b === 0) {
      g.text.era('Năm 40 · gần 2.000 năm trước', g.p(t, 0.2, 1.4) * (1 - g.p(t, 6, 7.2)));
      if (t < 7.6) {
        K.chip(g, 'Văn Lang → Âu Lạc', 960, 150, { icon: '🗺️', size: 38, alpha: g.p(t, 0.3, 0.9) * (1 - g.p(t, 3.4, 3.9)) });
        K.pin(g, 'Cổ Loa', { x: mapPt(...CL)[0], y: 1.5, z: mapPt(...CL)[2] }, 90, { alpha: win(t, 0.9, 7.4), size: 32, dx: 120 });
        K.pin(g, 'phương Bắc (nhà Hán)', { x: MAP[0], y: 1.8, z: MAP[2] - 9 }, 70, { alpha: win(t, CUE1[1] + 0.6, 7.4), size: 34, border: '#9ab0c8' });
        K.pin(g, 'Mê Linh', { x: mapPt(...ML)[0], y: 1.5, z: mapPt(...ML)[2] }, 90, { alpha: win(t, 5.0, 7.4), size: 34, border: '#ffd27a', dx: -120 });
      } else {
        const a = clamp(1 - Math.abs(t - 7.6) / 0.5, 0, 1);
        K.dip(g, a * 0.92);
        K.pin(g, 'Mê Linh', { x: H1[0] + 5, y: 5.2, z: H1[1] }, 90, { alpha: win(t, 8.2, 13.5), size: 34, border: '#ffd27a' });
        K.pin(g, 'Trưng Trắc', { x: S.tt.position.x, y: S.tt.position.y + 1.8, z: S.tt.position.z }, 70, { dx: -90, alpha: win(t, CUE1[3] + 1.2, 19.5), size: 30, border: '#ffd27a' });
        K.pin(g, 'Trưng Nhị', { x: S.tn.position.x, y: S.tn.position.y + 1.8, z: S.tn.position.z }, 70, { dx: 90, alpha: win(t, CUE1[3] + 1.8, 19.5), size: 30, border: '#ffd27a' });
        tag(S.tn, 'hình minh họa', win(t, 11.6, 20.5), -80);
        K.motes(g, 'c09s02-v1', '#fff2c8', 30, 0.3);
      }
      return;
    }
    if (b === 1) {
      K.pin(g, 'Hát Môn', { x: PL[0], y: 4.2, z: PL[1] }, 80, { alpha: win(t, 0.4, 5.0), size: 34, border: '#ffd27a' });
      K.pin(g, 'trống đồng', { x: PL[0] + 2.2, y: S.platTop + 1.6, z: PL[1] + 0.5 }, 90, { alpha: win(t, 5.4, 10.5), size: 32, border: '#e8b060' });
      K.pin(g, 'cờ', { x: S.banners[1].position.x, y: S.banners[1].position.y + 3.4, z: S.banners[1].position.z }, 60, { alpha: win(t, 9.2, 15), size: 32, border: '#ffd27a' });
      tag(S.tn, 'hình minh họa', win(t, 2.6, 8), 0);
      K.motes(g, 'c09s02-v2', '#ffd9d0', 34, 0.35);
      return;
    }
    if (b === 2) {
      K.chip(g, 'Truyền thuyết kể', 960, 120, { icon: '📜', size: 38, color: '#2a1a06', bg: 'rgba(255,206,110,0.94)', border: '#fff0c0', alpha: g.p(t, 0.3, 0.9) * (1 - g.p(t, 13.5, 14.2)) });
      K.pin(g, 'voi', { x: S.cut[0].position.x, y: 3.6, z: S.cut[0].position.z }, 60, { alpha: win(t, 0.8, 9.2), size: 32, border: '#c8c0b0' });
      K.pin(g, 'nữ tướng', { x: S.pool[0].position.x, y: S.pool[0].position.y + 1.7, z: S.pool[0].position.z }, 70, { alpha: win(t, CUE3[2] + 0.5, 15.5), size: 32, border: '#9ad0e8' });
      tag(S.tn, 'hình minh họa', win(t, 0.4, 5), 0);
      K.motes(g, 'c09s02-v3', '#fff2c8', 30, 0.3);
      return;
    }
    if (b === 3) {
      const set = setOf(b, t);
      if (set === 'map') {
        K.pin(g, 'Mê Linh', { x: mapPt(...ML)[0], y: 1.5, z: mapPt(...ML)[2] }, 90, { alpha: win(t, 9.0, 12.4), size: 32, border: '#ffd27a' });
        K.chip(g, 'cờ bay nhiều nơi', 960, 150, { icon: '🚩', size: 38, alpha: g.p(t, 9.0, 9.6) * (1 - g.p(t, 12.0, 12.6)), border: '#ffd27a' });
      } else if (t < 8.7) {
        K.pin(g, 'nơi ở của thái thú', { x: COMP[0], y: 3.2, z: COMP[2] }, 90, { alpha: win(t, 0.8, 8.2), size: 32, border: '#9ab0c8' });
      } else {
        K.chip(g, 'đất nước lại tự do', 960, 150, { icon: '🌾', size: 38, alpha: g.p(t, 12.9, 13.5), border: '#ffd27a' });
      }
      const a = Math.max(clamp(1 - Math.abs(t - 8.7) / 0.5, 0, 1), clamp(1 - Math.abs(t - 12.7) / 0.5, 0, 1));
      K.dip(g, a * 0.92);
      return;
    }
    if (b === 4) {
      K.chip(g, 'Năm 40: Trưng Trắc lên làm vua, đóng đô ở Mê Linh', 960, 150, { size: 34, icon: '👑', alpha: g.p(t, CUE5[1], CUE5[1] + 0.7) * (1 - g.p(t, 9.4, 10.0)) });
      if (t >= 4.6 && t < 10) K.pin(g, 'Trưng Vương', { x: S.tt.position.x, y: S.tt.position.y + 1.9, z: S.tt.position.z }, 70, { alpha: win(t, 4.6, 9.6), size: 32, border: '#ffd27a' });
      tag(S.tt, 'hình minh họa', win(t, 4.6, 9.8), 0);
      // into today: the real photo of Đền Hát Môn (rule D) + a street-name sign (drawn)
      const ph = g.p(t, CUE5[2], CUE5[2] + 1.5);
      K.photoCard(g, 'temple', 1440, 400, 600, { rot: -0.02, caption: 'ảnh thật · đền Hát Môn ngày nay', alpha: ph });
      K.chip(g, 'đường Hai Bà Trưng', 1440, 640, { size: 36, bg: '#1f4a8a', border: '#ffffff', color: '#ffffff', alpha: g.p(t, CUE5[4], CUE5[4] + 0.7) });
      g.text.factCard('Em có biết không?', ['Ở rất nhiều thành phố Việt Nam', 'đều có đường mang tên Hai Bà Trưng!'], g.p(t, CUE5[3], CUE5[3] + 0.8), { x: 150, y: 190, w: 640, icon: '✨' });
      K.motes(g, 'c09s02-v5', '#ffe2b0', 30, 0.3);
    }
  },
};
