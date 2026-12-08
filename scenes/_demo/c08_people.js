/**
 * scenes/_demo/c08_people.js — people-style comparison SAMPLE for chapter 8 (route #/s/_democ08, not
 * listed on home; not the real chapter).
 *
 * Role:      one 3D set, Egypt by the Nile at golden hour (far pyramids, river, palms, mud-brick
 *            houses) with the SAME three roles built three ways, side by side on the same ground:
 *              A (x = -13)  CC0 rigged glTF characters (Quaternius "Ultimate Animated Character Pack",
 *                           assets/models/quaternius-uac/) recoloured to linen kilts / head cloths,
 *                           animated by their own clips set from t (js/fx3d/characters.js)
 *              B (x =   0)  rounded procedural people (makeRoundPerson: capsules, spheres, lathe kilts,
 *                           soft outline, eyes) with joint poses from t
 *              C (x = +13)  the current style: drawn silhouette billboards (K.personSprite, 4 fps)
 *            Roles: a farmer with a hoe, four workers pulling a stone on a sled over rollers, a child
 *            running. Beats: b1 wide view of the three groups, b2 close-up A, b3 close-up B, b4 close-up
 *            C, b5 slow pan along all three at people height.
 * Inputs:    3D scene contract (js/core/three3d.js); kit js/fx3d/index.js. The glTF models are parsed
 *            at module top level (top-level await of K.preloadCharacters) because init3d is
 *            synchronous; a missing model falls back to the rounded person (and says so in a chip).
 * Outputs:   default export scene module, id '_democ08' (inline beat texts, no narration JSON/mp3).
 * Invariants: render3d/render pure in (b, t): every pose/position set from t each frame; glTF clips via
 *            action.time + mixer.update(0); no new objects per frame; labels at y <= ~820.
 * Failure:   no WebGL -> engine fallback frame; a model that fails to load -> rounded fallback person.
 */
import * as K from '../../js/fx3d/index.js';

const { lerp, sseg, win } = K;

const M = await K.preloadCharacters({
  robe: 'assets/models/quaternius-uac/Kimono_Male.glb',
  worker: 'assets/models/quaternius-uac/Worker_Male.glb',
  casual: 'assets/models/quaternius-uac/Casual_Male.glb',
  kid: 'assets/models/quaternius-uac/Casual2_Female.glb',
});

const GX = { A: -12, B: 0, C: 12 };
const DUR = [9, 10, 10, 9, 12];
const RIVER_Z = -15;
const LINEN = '#eee4cc', LINEN2 = '#e2d4b0', SKIN = '#b5774a', SKIN2 = '#9a6038', BAND = '#c8902a';

// ---- land (pure)
const riverZ = (x) => RIVER_Z + 1.2 * Math.sin(x / 18);
function hf(x, z) {
  let y = 0;
  const d = z - riverZ(x);
  if (Math.abs(d) < 6) y = lerp(-1.3, 0, K.smooth(Math.abs(d) / 6));
  if (z < RIVER_Z - 8) y += Math.min(3.5, (RIVER_Z - 8 - z) * 0.05) * (0.6 + 0.8 * K.vnoise(x / 22, z / 22));
  if (z > -6) y += 0.05 * (K.vnoise(x / 3, z / 3) - 0.5);
  return y;
}
function col(x, z, y) {
  const d = Math.abs(z - riverZ(x));
  const n = 0.06 * (K.vnoise(x / 4, z / 4) - 0.5);
  if (d < 4.2) return [0.36 + n, 0.29 + n, 0.2];                              // wet bank
  if (z > RIVER_Z + 4 && z < -4 && Math.abs(x) < 60) return [0.42 + n, 0.46 + n, 0.2];   // green field strip
  if (z < RIVER_Z - 6) return [0.82 + n, 0.66 + n, 0.42];                     // desert
  return [0.74 + n, 0.6 + n, 0.4];                                            // packed earth
}

// ---- motion (pure)
const sledX = (gx, t) => gx - 2.4 + 0.11 * Math.min(t, 30);
const ROPE_LEN = 6.2;
const WORKERS = [[2.4, -0.42], [4.1, -0.42], [2.9, 0.42], [4.6, 0.42]];   // along the rope (x from sled front), side z
const kidAt = (gx, t) => { const a = t * 1.7; return { x: gx + 2.2 + 1.1 * Math.sin(a), z: 3.3 + 1.1 * Math.cos(a), ry: a + Math.PI / 2 }; };

function camFor(b, t) {
  if (b < 0) return { p: [0, 3.4, 26], l: [0, 1.6, -2], f: 44 };
  if (b === 0) return K.dolly({ from: { p: [-1.2, 3.4, 27.5], l: [0.3, 1.3, -1], f: 46 }, to: { p: [1.0, 3.1, 26.5], l: [0.3, 1.25, -1], f: 46 }, t0: 0, t1: DUR[0] })(t);
  const close = (gx) => K.dolly({ from: { p: [gx - 0.4, 2.3, 9.8], l: [gx + 0.1, 1.0, 1.0], f: 46 }, to: { p: [gx + 0.6, 2.0, 8.8], l: [gx + 0.3, 0.95, 1.0], f: 46 }, t0: 0, t1: 10 })(t);
  if (b === 1) return close(GX.A);
  if (b === 2) return close(GX.B);
  if (b === 3) return close(GX.C);
  const x = lerp(-17, 17, sseg(t, 0.5, DUR[4] - 0.5));
  return { p: [x, 2.3, 12.5], l: [x, 1.0, 0], f: 46 };
}

const PAL = K.preset('golden');
PAL.density = 0.0042;
PAL.sunDir = [0.8, 0.24, 0.55];   // low sun from the front-right: warm light on faces, long shadows behind
PAL.keyI = 2.6;
PAL.hemiI = 1.0;

// ---------------------------------------------------------------------------------------
// builders (init3d only)
// ---------------------------------------------------------------------------------------
function hoe(T) {
  const { THREE } = T;
  const g = new THREE.Group();
  const wood = K.mat(T, '#8a5e34', { flat: false }), blade = K.mat(T, '#6a5a48', { flat: false });
  // handle continues the forearm (hand-local -y), grip near its top end; blade at the far end,
  // turned forward (+z) like an Egyptian hoe
  const h = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 1.2, 8), wood);
  h.position.y = -0.4; h.castShadow = true;
  const bl = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.035, 0.36), blade);
  bl.position.set(0, -0.98, 0.16); bl.rotation.x = -0.35; bl.castShadow = true;
  g.add(h, bl);
  return g;
}

function sled(T) {
  const { THREE } = T;
  const g = new THREE.Group();
  const wood = K.mat(T, '#7a5232', { flat: false }), stone = K.mat(T, '#d8c08e');
  const rollers = [];
  for (const x of [-1.1, 0, 1.1]) {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.5, 12), wood);
    r.rotation.x = Math.PI / 2; r.position.set(x, 0.12, 0); r.castShadow = true;
    g.add(r); rollers.push(r);
  }
  for (const z of [-0.45, 0.45]) {
    const run = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.14, 0.16), wood);
    run.position.set(0, 0.31, z); run.castShadow = true; g.add(run);
  }
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 1.1), wood); deck.position.y = 0.42; g.add(deck);
  const blk = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.05, 1.05), stone); blk.position.y = 0.98; blk.castShadow = true; g.add(blk);
  // ropes from the front of the sled forward (+x)
  const rope = K.mat(T, '#b89a64', { flat: false });
  for (const z of [-0.42, 0.42]) {
    const len = ROPE_LEN, a = Math.atan2(0.5, len);
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, len, 6), rope);
    r.rotation.z = Math.PI / 2 - a; r.position.set(1.5 + len / 2, 0.55 + 0.25, z);
    g.add(r);
  }
  g.userData.rollers = rollers;
  return g;
}

function palm(T, h) { return K.tree(T, { kind: 'palm', h, color: '#4e7a32', trunk: '#7a5a3a' }); }

function pyramid(T, size, color = '#e0b878') {
  const { THREE } = T;
  const m = new THREE.Mesh(new THREE.ConeGeometry(size * 0.72, size * 0.64, 4, 1), K.mat(T, color));
  m.rotation.y = Math.PI / 4; m.position.y = size * 0.32;
  const g = new THREE.Group(); g.add(m); return g;
}

/** One group of the three roles. kind: 'A' (glTF), 'B' (rounded), 'C' (sprites). */
function buildGroup(T, S, kind) {
  const { THREE } = T;
  const gx = GX[kind];
  const G = new THREE.Group();
  const U = { kind, gx, workers: [], blobs: [] };
  const blob = (r) => { const b = K.shadowBlob(T, r, 0.38); G.add(b); U.blobs.push(b); return b; };
  U.sled = sled(T); G.add(U.sled);
  if (kind === 'A') {
    U.farmer = K.gltfCharacter(T, M.robe, { height: 1.72, colors: { Clothes: LINEN, Band: BAND, Skin: SKIN }, fallback: { kilt: LINEN, top: LINEN2, skin: SKIN } });
    const wcol = [
      [M.casual, { Shirt: LINEN, Pants: LINEN2, Belt: BAND, Skin: SKIN, Hair: '#1e140c' }],
      [M.worker, { Shirt: LINEN, Vest: '#a07a4a', Pants: LINEN2, Skin: SKIN2 }],
      [M.worker, { Shirt: LINEN2, Vest: '#8a5a3a', Pants: LINEN, Skin: SKIN }],
      [M.casual, { Shirt: LINEN2, Pants: LINEN, Belt: '#3a6a8a', Skin: SKIN2, Hair: '#2a1a10' }],
    ];
    U.workers = wcol.map(([e, c], i) => K.gltfCharacter(T, e, { height: 1.7 - 0.04 * (i % 2), colors: c, hide: ['Hat'], fallback: { kilt: LINEN, skin: SKIN } }));
    U.kid = K.gltfCharacter(T, M.kid, { height: 1.12, colors: { Shirt: LINEN, Pants: SKIN, Belt: BAND, Skin: SKIN, Hair: '#1e140c' }, fallback: { kid: true, height: 1.12, kilt: LINEN, skin: SKIN } });
    U.missing = [M.robe, M.casual, M.worker, M.kid].some((e) => !e);
  } else if (kind === 'B') {
    U.farmer = K.makeRoundPerson(T, { height: 1.72, skin: SKIN, kilt: LINEN, wrap: LINEN2, band: BAND, belt: BAND });
    const looks = [
      { skin: SKIN, kilt: LINEN, wrap: LINEN2, band: BAND },
      { skin: SKIN2, kilt: LINEN2, hair: '#1e140c' },
      { skin: SKIN, kilt: LINEN, wrap: '#d8c8a0', band: '#3a6a8a' },
      { skin: SKIN2, kilt: LINEN, hair: '#2a1a10', belt: BAND },
    ];
    U.workers = looks.map((o, i) => K.makeRoundPerson(T, { height: 1.7 - 0.04 * (i % 2), ...o }));
    U.kid = K.makeRoundPerson(T, { height: 1.12, kid: true, skin: SKIN, kilt: LINEN, hair: '#2a1a10' });
  } else {
    const rim = '#ffd9a0';
    U.farmer = K.personSprite(T, [{ ...K.POSES.bendB, hold: 'pole', holdAng: 2.2 }, { ...K.POSES.bendA, hold: 'pole', holdAng: 1.4 }], 1.72, { rim });
    const pullA = { bend: 0.45, aL: 1.4, aR: 1.3, eL: 0.2, eR: 0.2, lL: 0.45, lR: -0.35, kR: 0.3 };
    const pullB = { bend: 0.45, aL: 1.3, aR: 1.4, eL: 0.2, eR: 0.2, lL: -0.35, lR: 0.45, kL: 0.3 };
    U.workers = [0, 1, 2, 3].map(() => K.personSprite(T, [pullA, pullB], 1.7, { rim }));
    U.kid = K.personSprite(T, [{ ...K.POSES.walkA, kid: true, lL: 0.7, lR: -0.6, aL: 0.8, aR: -0.7 }, { ...K.POSES.walkB, kid: true, lL: -0.6, lR: 0.7, aL: -0.7, aR: 0.8 }], 1.12, { rim });
  }
  if (kind !== 'C') K.attach(U.farmer, 'handR', hoe(T));
  G.add(U.farmer, U.kid, ...U.workers);
  U.fBlob = blob(0.45); U.kBlob = blob(0.32);
  U.wBlobs = U.workers.map(() => blob(0.42));
  G.userData = U;
  return G;
}

// ---------------------------------------------------------------------------------------
// per-frame (pure)
// ---------------------------------------------------------------------------------------
function poseGroup(G, t) {
  const U = G.userData, gx = U.gx;
  const sx = sledX(gx, t);
  U.sled.position.set(sx, hf(sx, 0), 0);
  U.sled.userData.rollers.forEach((r, i) => { r.rotation.set(Math.PI / 2, (0.11 * Math.min(t, 30)) / 0.12 + i, 0); });
  // workers along the two ropes, facing +x, leaning into the pull
  U.workers.forEach((w, i) => {
    const [ax, z] = WORKERS[i];
    const x = sx + 1.5 + ax, side = z < 0 ? -0.2 : 0.2;
    w.position.set(x, hf(x, z + side), z + side);
    if (U.kind === 'C') { K.setFrame(w, K.frameAt(t + i * 0.13, 4, 2)); }
    else {
      w.rotation.set(0, Math.PI / 2, 0);
      K.poseCharacter(w, 'pull', t, { speed: U.kind === 'A' ? 0.7 : 0.55, phase: i * 0.37, lean: U.kind === 'A' ? 0.22 : 0.12 });
    }
    U.wBlobs[i].position.set(x, hf(x, z + side) + 0.02, z + side);
  });
  // farmer hoeing the field edge, turned three-quarters to the camera
  const fx = gx - 3.7, fz = 2.0;
  U.farmer.position.set(fx, hf(fx, fz), fz);
  if (U.kind === 'C') K.setFrame(U.farmer, K.frameAt(t, 2, 2));
  else { U.farmer.rotation.set(0, 0.7, 0); K.poseCharacter(U.farmer, 'hoe', t, { speed: 0.55, phase: 0.2 }); }
  U.fBlob.position.set(fx, hf(fx, fz) + 0.02, fz);
  // child running in a circle
  const k = kidAt(gx, t);
  U.kid.position.set(k.x, hf(k.x, k.z), k.z);
  if (U.kind === 'C') { K.setFrame(U.kid, K.frameAt(t, 6, 2)); K.faceDir(U.kid, Math.cos(t * 1.7) >= 0 ? 1 : -1); }
  else { U.kid.rotation.set(0, k.ry, 0); K.poseCharacter(U.kid, 'run', t, { speed: U.kind === 'A' ? 1.0 : 1.5 }); }
  U.kBlob.position.set(k.x, hf(k.x, k.z) + 0.02, k.z);
}

export default {
  id: '_democ08',
  mode: '3d',
  title: 'Mẫu nhân vật chương 8',
  era: 'Cảnh thử nghiệm',
  ambient: { name: 'wind', vol: 0.12 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Xem ba kiểu người bên sông Nin', hotspot: { x: 960, y: 520 },
      text: 'Bên sông Nin lúc hoàng hôn: cùng một cảnh, ba cách dựng người. A là nhân vật 3D có sẵn, B là người bo tròn dựng bằng code, C là kiểu hiện tại.' },
    { id: 'b2', duration: DUR[1], hint: 'Xem gần nhóm A', hotspot: { x: 960, y: 560 },
      text: 'Nhóm A: nhân vật 3D miễn phí, có xương và chuyển động sẵn, được đổi màu áo vải lanh.' },
    { id: 'b3', duration: DUR[2], hint: 'Xem gần nhóm B', hotspot: { x: 960, y: 560 },
      text: 'Nhóm B: người bo tròn dựng bằng code, có mắt, viền mềm, tay chân cử động theo từng khớp.' },
    { id: 'b4', duration: DUR[3], hint: 'Xem gần nhóm C', hotspot: { x: 960, y: 560 },
      text: 'Nhóm C: kiểu hiện tại, hình bóng vẽ phẳng đổi hai khung hình.' },
    { id: 'b5', duration: DUR[4], hint: 'Đi dọc cả ba nhóm', hotspot: { x: 960, y: 560 },
      text: 'Cùng đi dọc bờ sông, nhìn lại cả ba nhóm từ tầm mắt người.' },
  ],

  init3d(T, S) {
    const { THREE, scene } = T;
    S.A = K.atmosphere(T, { preset: 'golden', shadowBox: 30 });
    const q = T.quality < 0.75;
    scene.add(K.terrain(T, { w: 260, d: 240, nx: q ? 70 : 110, nz: q ? 60 : 96, hf, col, z: -40 }));
    S.river = K.waterPlane(T, { w: 400, d: 12, color: '#4a7a88', repeat: [40, 2] });
    S.river.position.z = RIVER_Z;
    scene.add(S.river);
    // pyramids far beyond the river, mud-brick houses and palms between the groups and the river
    [[-60, -150, 46], [-12, -175, 60], [34, -160, 38], [66, -140, 20]].forEach(([x, z, s]) => { const p = pyramid(T, s); p.position.set(x, hf(x, z) - 0.5, z); scene.add(p); });
    [[-24, -7, 0.1], [-19.5, -8.5, -0.2], [7, -7.5, 0.15], [20, -7, -0.1], [26, -8.5, 0.2]].forEach(([x, z, r], i) => {
      const h = K.house(T, { roof: 'flat', w: 3.2 + (i % 2), d: 2.6, h: 2.0 + 0.3 * (i % 3), wall: i % 2 ? '#b08a5a' : '#a47c50', roofColor: '#8a6a44' });
      h.position.set(x, hf(x, z), z); h.rotation.y = r; scene.add(h);
    });
    [[-28, -3, 7], [-6.5, -9, 8], [-4.5, -10.5, 6.5], [6.5, -3.5, 7.5], [17, -10, 7], [30, -4, 8], [-33, -11, 9], [37, -11, 8.5]].forEach(([x, z, h]) => { const p = palm(T, h); p.position.set(x, hf(x, z), z); scene.add(p); });
    // the three groups
    S.groups = ['A', 'B', 'C'].map((k) => { const G = buildGroup(T, S, k); scene.add(G); return G; });
  },

  render3d(T, b, t, S) {
    K.setCam(T, camFor(b, t), T.time, 0.06);
    K.applyAtmosphere(T, S.A, PAL, { anchor: [0, 0, 0], keyDist: 60 });
    K.setWater(S.river, -0.35, T.time, { flow: [0.01, 0.0] });
    S.groups.forEach((G) => poseGroup(G, t));
  },

  render(g, b, t, S) {
    if (b < 0) { g.text.era('Mẫu nhân vật · chương 8', g.p(t, 0.2, 1.4), { sub: 'Ai Cập bên sông Nin' }); return; }
    g.text.era(['Ba kiểu người', 'A · gần', 'B · gần', 'C · gần', 'Đi dọc ba nhóm'][b] || '', g.p(t, 0, 1));
    const L = [['A · Nhân vật 3D CC0', 'A', '#ffd27a'], ['B · Người bo tròn (code)', 'B', '#9ad06a'], ['C · Kiểu hiện tại', 'C', '#9ac8ff']];
    const a = b === 0 ? win(t, 0.6, 99) : win(t, 0.4, 99);
    L.forEach(([text, k, border], i) => {
      if (b >= 1 && b <= 3 && i !== b - 1) return;
      K.pin(g, text, { x: GX[k] + 0.2, y: 2.4, z: 0.4 }, b === 0 ? 70 : 150, { alpha: a, size: b === 0 ? 30 : 36, border });
    });
    if (S.groups && S.groups[0].userData.missing && (b === 0 || b === 1)) K.chip(g, 'thiếu file mô hình → dùng người bo tròn', 960, 210, { size: 26, border: '#ff8a7a', alpha: a });
  },
};
