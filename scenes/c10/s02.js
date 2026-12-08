/**
 * scenes/c10/s02.js — c10s02 "Lâu đài và hiệp sĩ" (châu Âu, khoảng 1.000 đến 500 năm trước), three.js (mode '3d').
 *
 * Role:      b1 a honey-stone castle on a hill at golden hour (moat, towers with plain pennants, gatehouse): dusk
 *            falls, the drawbridge is up, then it lowers in three clanks and the portcullis rises; labels hào nước /
 *            cầu kéo / tháp canh / tường thành; the real castle photo card ("ảnh thật") stands beside it; b2 a cut-away
 *            "doll's house" (hall with fireplace, kitchen with a big pot and cook, smithy, well, stable with two
 *            horses, a child with a basket, a dog, the funny wall toilet over the moat); b3 a squire dresses a
 *            knight piece by piece (rounded B knight, one pop per piece), the real Met armour (cut-out) replaces it, a
 *            balance scale (armour ≈ a young child), the knight runs and climbs onto his horse by himself, fact card
 *            (squires start at about 7); b4 a tournament FESTIVAL: striped tents, pennants, a crowd of CC0 glTF people (A) and a far crowd standing on a raised bank
 *            behind a barrier, a quintain that spins, a herald, a knight gallops and catches a ring on his lance on
 *            a separate lane (the lance only ever points at the ring or the board, never at a person), confetti;
 *            b5 a trebuchet on an EMPTY field throws a stone at the stone wall (no people anywhere in the siege part),
 *            dust, a few loose blocks tumble, the wall holds; then the same castle at sunset with tourists and a
 *            waving child; b6 "Tóm tắt" = the engine recap montage (js/core/recap.js, ships teaser lives there).
 * Inputs:    3D scene contract (js/core/three3d.js header); kit js/fx3d (K) + ./_lib.js (L) + ./_lib_a.js (P, people); images photo
 *            (castle_photo), armour (bound in init via K.bindImages); CUE* = sentence start times from the
 *            narration mp3 lengths (content/narration/c10.json); DUR = beat lengths.
 * Outputs:   default export scene module.
 * Invariants: render3d/render pure functions of (b, t); render3d resets every property it animates and creates/disposes
 *            nothing; child-safety (iteration-4 storyboard §7.1): no fighters, no lance aimed at a person (the crowd is
 *            behind a barrier at the far side, lances point along a separate lane at a ring or a board), no
 *            knight-against-knight, ZERO people in the siege part (b5 before 15.8), the stone only hits the empty wall;
 *            labels y <= ~850; sets far apart (HILL, INSIDE, HALL, FIELD) and hidden unless in use.
 * Failure:   without WebGL the engine shows its friendly 2D frame; render() tolerates g.three = null.
 */
import * as K from '../../js/fx3d/index.js';
import * as L from './_lib.js';
import * as P from './_lib_a.js';

const { lerp, seg, sseg, win, step, clamp, TAU } = K;

const DUR = [20, 23, 22, 23, 21, 23.5];
const CUE1 = [0.3, 6.1, 10.2, 12.8, 16.0];
const CUE2 = [0.3, 4.0, 10.0, 14.9, 17.4];
const CUE3 = [0.3, 4.7, 8.1, 14.2, 15.6];
const CUE4 = [0.3, 2.1, 7.0, 8.7, 16.0, 17.7, 20.4];
const CUE5 = [0.3, 4.9, 7.7, 13.4, 15.8];

const HILL = [0, 0, 0], INS = [400, 0, 0], HALL = [-400, 0, 0], FLD = [0, 0, 400];
const at = (o, p) => ({ x: o[0] + p[0], y: o[1] + p[1], z: o[2] + p[2] });
const H0 = 3.4;          // castle ground height
const WH = 5.6;          // curtain wall height above H0

// ---------------------------------------------------------------------------------------
// the hill (pure height field)
// ---------------------------------------------------------------------------------------
function hfH(x, z) {
  const r = Math.hypot(x, z), cheb = Math.max(Math.abs(x), Math.abs(z));
  const base = 0.35 + 0.55 * K.vnoise(x / 13, z / 13);
  let y = lerp(base, H0, K.smooth(1 - (r - 13) / 16));
  const gv = K.smooth(1.25 - Math.abs(cheb - 12) / 1.6);
  if (r < 34) y = lerp(y, H0 - 1.7, gv);
  return y;
}
const colH = K.groundRamp({ low: '#6a8a3a', high: '#8aa04a', hLow: 0.4, hHigh: 3.6 });
const MOAT_Y = H0 - 1.0;

// bridge: 3 clanks (down) — k = 1 raised .. 0 lowered
function bridgeK(t) {
  const a = (t0) => K.sseg(t, t0, t0 + 0.14);
  return 1 - (a(13.2) * 0.34 + a(13.9) * 0.33 + a(14.7) * 0.33);
}
const lift = (t) => L.inOut(seg(t, 14.4, 16.4));   // portcullis 0..1

// ---------------------------------------------------------------------------------------
// trebuchet (pure functions of time; local frame: +x forward, +y up; group rotated so +x -> world -z)
// ---------------------------------------------------------------------------------------
const TB_P = [-6, 0, 27];
const TB_PIV = 4.6, TB_LONG = 6.0, TB_SHORT = 1.6;
const T_REL = 9.5, T_HIT = 11.1;
const IMPACT = [-5.0, H0 + 3.0, 8.62];
function phi(t) { return t < 8.0 ? 3.64 : lerp(3.64, 0.55, K.sseg(t, 8.0, 9.6)) - 0.35 * seg(t, 9.6, 10.6) * (1 - seg(t, 10.6, 12)); }
function slingOff(p) { return [2.0 * Math.cos(p + 1.3), 2.0 * Math.sin(p + 1.3)]; }
function tipLocal(p) { return [TB_LONG * Math.cos(p), TB_PIV + TB_LONG * Math.sin(p)]; }
function toWorld(lx, ly) { return [TB_P[0], TB_P[1] + ly, TB_P[2] - lx]; }
function stoneAt(t, gy) {
  if (t < T_REL) {
    const p = phi(t), tp = tipLocal(p), so = slingOff(p);
    const w = toWorld(tp[0] + so[0], tp[1] + so[1]);
    return [w[0], Math.max(gy + 0.5, w[1]), w[2]];
  }
  const p = phi(T_REL), tp = tipLocal(p), so = slingOff(p);
  const r0 = toWorld(tp[0] + so[0], tp[1] + so[1]);
  const u = clamp((t - T_REL) / (T_HIT - T_REL), 0, 1);
  return [lerp(r0[0], IMPACT[0], u), lerp(r0[1], IMPACT[1], u) + 7 * 4 * u * (1 - u), lerp(r0[2], IMPACT[2], u)];
}
const RING_X = 12.7, RING_Y = 2.3, RING_RX = RING_X - 4.59 + 0.1;
const BLOCKS = [[-1.4, 1.2, 1.0, 0.55], [0.9, 1.6, 1.6, 0.5], [-0.4, 2.0, 0.6, 0.45], [1.6, 0.8, 2.2, 0.4], [-2.0, 1.4, 1.9, 0.42]];

// ---------------------------------------------------------------------------------------
// small builders
// ---------------------------------------------------------------------------------------
const bx = (T, w, h, d, m, x, y, z, parent) => {
  const mesh = new T.THREE.Mesh(new T.THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true;
  if (parent) parent.add(mesh);
  return mesh;
};
const cy = (T, rt, rb, h, seg2, m, x, y, z, parent) => {
  const mesh = new T.THREE.Mesh(new T.THREE.CylinderGeometry(rt, rb, h, seg2), m);
  mesh.position.set(x, y, z); mesh.castShadow = true;
  if (parent) parent.add(mesh);
  return mesh;
};

function metalMat(T, env, color = '#c8ccd4', rough = 0.34) {
  return new T.THREE.MeshStandardMaterial({ color, metalness: 0.85, roughness: rough, envMap: env, flatShading: false });
}

function stripeTex(T, a, b2) {
  return T.canvasTexture(128, 64, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? b2 : a; c.fillRect(i * 16, 0, 16, 64); } });
}

// ---------------------------------------------------------------------------------------
// the castle on the hill
// ---------------------------------------------------------------------------------------
function buildHill(T, S) {
  const { THREE } = T;
  const hi = T.quality >= 1;
  const G = new THREE.Group();
  const outer = K.terrain(T, { w: 260, d: 240, nx: hi ? 70 : 44, nz: hi ? 64 : 40, hf: (x, z) => hfH(x, z) - 0.35, col: colH, x: 0, z: 30 });
  G.add(outer);
  G.add(K.terrain(T, { w: 84, d: 84, nx: hi ? 112 : 72, nz: hi ? 112 : 72, hf: hfH, col: colH, x: 0, z: 14 }));
  S.moats = [[27.6, 3.6, 0, -12], [27.6, 3.6, 0, 12], [3.6, 20.4, -12, 0], [3.6, 20.4, 12, 0]].map(([w, d, x, z]) => {
    const m = K.waterPlane(T, { w, d, color: '#3a7a98', repeat: [Math.max(2, w / 3), Math.max(2, d / 3)], opacity: 0.92 });
    m.position.set(x, MOAT_Y, z); G.add(m); return m;
  });
  G.add(K.forest(T, { seed: 'c10s02-forest', n: Math.round(70 * (T.quality < 0.75 ? 0.6 : 1)), area: [-90, -30, 90, 80], hf: hfH, kinds: ['round', 'conifer'], h: [3.5, 7], avoid: (x, z) => Math.hypot(x, z) < 26 || (Math.abs(x) < 12 && z > 14 && z < 46) || (x > -16 && x < 4 && z > 20 && z < 34) }));
  G.add(K.mountains(T, { seed: 'c10s02-mtn', n: 10, x0: -130, dx: 28, z: -90, depth: 20, h: [18, 32], r: [22, 36], color: '#6a7a8a', snow: null }));
  const stone = K.mat(T, '#c8a878'), stone2 = K.mat(T, '#bfa070'), roof = K.mat(T, '#8a4a34'), dark = K.mat(T, '#1a1208', { flat: false });
  const wall = (w, d, x, z) => bx(T, w, WH, d, stone, x, H0 + WH / 2, z, G);
  wall(17.2, 1.2, 0, -8); wall(1.2, 17.2, -8, 0); wall(1.2, 17.2, 8, 0);
  wall(7.3, 1.2, -4.95, 8); wall(7.3, 1.2, 4.95, 8);
  bx(T, 2.6, WH - 3.2, 1.2, stone, 0, H0 + 3.2 + (WH - 3.2) / 2, 8, G);
  // merlons
  const mer = new THREE.InstancedMesh(new THREE.BoxGeometry(0.75, 0.85, 1.3), stone, 4 * 12);
  const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), qy = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2), s1 = new THREE.Vector3(1, 1, 1), p3 = new THREE.Vector3();
  let k = 0;
  for (let side = 0; side < 4; side++) for (let i = 0; i < 12; i++) {
    const u = -7.4 + i * (14.8 / 11);
    if (side === 3 && Math.abs(u) < 1.6) { p3.set(0, -50, 0); } else if (side === 0) p3.set(u, H0 + WH + 0.42, -8); else if (side === 1) p3.set(-8, H0 + WH + 0.42, u); else if (side === 2) p3.set(8, H0 + WH + 0.42, u); else p3.set(u, H0 + WH + 0.42, 8);
    m4.compose(p3, side === 1 || side === 2 ? qy : q0, s1); mer.setMatrixAt(k++, m4);
  }
  mer.castShadow = true; G.add(mer);
  // towers
  S.pennants = [];
  S.pgeos = K.pennantGeos(T, 1.3, 0.62);
  const pcols = ['#c0463a', '#3a6aa8', '#e0a63a', '#c0463a', '#3a6aa8'];
  const pTex = T.canvasTexture(64, 40, (c) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, 64, 40); c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(0, 16, 64, 8); });
  const tower = (x, z, r, h, rr) => {
    cy(T, r, r * 1.08, h, 12, stone2, x, H0 + h / 2, z, G);
    const c = new THREE.Mesh(new THREE.ConeGeometry(rr, rr * 1.5, 12), roof); c.position.set(x, H0 + h + rr * 0.75, z); c.castShadow = true; G.add(c);
    return H0 + h + rr * 1.5;
  };
  [[-8, -8], [8, -8], [-8, 8], [8, 8]].forEach(([x, z], i) => {
    const top = tower(x, z, 2.1, 8.4, 2.7);
    const pole = cy(T, 0.05, 0.05, 2.2, 5, K.mat(T, '#4a3a2a'), x, top + 1.0, z, G);
    const pm = new THREE.Mesh(S.pgeos[0], new THREE.MeshStandardMaterial({ map: pTex, color: pcols[i], side: THREE.DoubleSide, roughness: 0.9 }));
    pm.position.set(x + 0.05, top + 1.7, z); G.add(pm); S.pennants.push(pm); void pole;
  });
  tower(-3.5, 8.4, 1.5, 7.2, 1.9); tower(3.5, 8.4, 1.5, 7.2, 1.9);
  bx(T, 5.2, 10, 5.2, stone, 0, H0 + 5, 0, G);
  const kr = new THREE.Mesh(new THREE.ConeGeometry(4.3, 3.6, 4), roof); kr.rotation.y = Math.PI / 4; kr.position.set(0, H0 + 11.8, 0); kr.castShadow = true; G.add(kr);
  const kp = cy(T, 0.05, 0.05, 2.4, 5, K.mat(T, '#4a3a2a'), 0, H0 + 14.4, 0, G); void kp;
  const kpm = new THREE.Mesh(S.pgeos[0], new THREE.MeshStandardMaterial({ map: pTex, color: '#e0a63a', side: THREE.DoubleSide, roughness: 0.9 }));
  kpm.position.set(0.05, H0 + 15.0, 0); G.add(kpm); S.pennants.push(kpm);
  // narrow windows
  const win = new THREE.InstancedMesh(new THREE.BoxGeometry(0.34, 0.9, 0.1), dark, 14);
  let wi = 0;
  const wins = [[-2.62, H0 + 6, 0, 1], [2.62, H0 + 6, 0, 1], [-1, H0 + 7.4, 2.62, 0], [1, H0 + 7.4, 2.62, 0], [0, H0 + 4.4, 2.62, 0]];
  for (const [x, y, z, side] of wins) { m4.compose(p3.set(x, y, z), side ? qy : q0, s1); win.setMatrixAt(wi++, m4); }
  for (const [x, z] of [[-8, 10.2], [8, 10.2], [-10.2, -8], [10.2, 8]]) { m4.compose(p3.set(x * 0.98, H0 + 5.4, z * 0.98), q0, s1); win.setMatrixAt(wi++, m4); }
  win.count = wi; G.add(win);
  // gate: dark interior + lantern, portcullis, drawbridge, chains
  const inner = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.2), new THREE.MeshBasicMaterial({ color: '#2a1a0c' }));
  inner.position.set(0, H0 + 1.6, 7.7); G.add(inner);
  S.lantern = T.glow('#ffb860', 3.4, 0.9); S.lantern.position.set(0, H0 + 2.2, 8.4); G.add(S.lantern);
  S.port = new THREE.Group();
  const ironM = K.mat(T, '#2a2622', { metal: 0.4, rough: 0.6 });
  for (let i = 0; i < 6; i++) bx(T, 0.1, 3.2, 0.12, ironM, -1.1 + i * 0.44, 1.6, 0, S.port);
  for (const yy of [0.5, 1.4, 2.3, 3.1]) bx(T, 2.5, 0.1, 0.12, ironM, 0, yy, 0.01, S.port);
  S.port.position.set(0, H0, 8.72); G.add(S.port);
  S.bridge = new THREE.Group();
  bx(T, 2.6, 0.24, 5.5, K.mat(T, '#7a5530'), 0, 0, 2.75, S.bridge);
  for (let i = 0; i < 5; i++) bx(T, 2.62, 0.05, 0.1, K.mat(T, '#4a3220'), 0, 0.14, 0.7 + i * 1.0, S.bridge);
  S.bridge.position.set(0, H0 + 0.1, 8.62); G.add(S.bridge);
  S.chains = [-1.2, 1.2].map(() => { const c = cy(T, 0.05, 0.05, 1, 5, ironM, 0, 0, 0, G); c.castShadow = false; return c; });
  // loose blocks (siege: they tumble from the wall face)
  S.blocks = BLOCKS.map((b) => bx(T, b[3] * 1.4, b[3], b[3], stone, 0, 0, 0, G));
  // trebuchet (empty field: no people)
  const wood = K.mat(T, '#7a5a38'), woodD = K.mat(T, '#5a3e26');
  S.treb = new THREE.Group();
  const frame = new THREE.Group(); S.treb.add(frame);
  for (const z of [-1.5, 1.5]) {
    const a = bx(T, 0.35, 5.6, 0.35, wood, -1.2, 2.5, z, frame); a.rotation.z = -0.38;
    const b2 = bx(T, 0.35, 5.6, 0.35, wood, 1.2, 2.5, z, frame); b2.rotation.z = 0.38;
  }
  bx(T, 3.4, 0.3, 0.3, woodD, 0, 0.3, 1.5, frame); bx(T, 3.4, 0.3, 0.3, woodD, 0, 0.3, -1.5, frame); bx(T, 0.3, 0.3, 3.2, woodD, 0, 0.3, 0, frame);
  bx(T, 0.3, 0.3, 3.6, woodD, 0, TB_PIV, 0, frame);
  S.arm = new THREE.Group(); S.arm.position.set(0, TB_PIV, 0);
  bx(T, TB_LONG + TB_SHORT, 0.32, 0.32, wood, (TB_LONG - TB_SHORT) / 2, 0, 0, S.arm);
  S.treb.add(S.arm);
  S.cw = bx(T, 1.5, 1.7, 1.2, K.mat(T, '#6a6a72'), 0, 0, 0, S.treb);
  S.sling = bx(T, 2.0, 0.07, 0.07, K.mat(T, '#4a3a2a'), 0, 0, 0, S.treb);
  S.treb.position.set(TB_P[0], hfH(TB_P[0], TB_P[2]), TB_P[2]); S.treb.rotation.y = Math.PI / 2;
  G.add(S.treb);
  S.stone = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 0), K.mat(T, '#8a8478')); S.stone.castShadow = true; G.add(S.stone);
  S.dust = [0, 1, 2, 3, 4, 5].map(() => { const s = K.texSprite(T, K.puffTex(T, 'c10s02-dust', '214,196,170'), 2.5, 2.5, { opacity: 0.5 }); G.add(s); return s; });
  // sunset visitors (only after 15.8): CC0 glTF people (A) in today's clothes, seen from the side / behind at 15+ m
  S.tourists = Array.from({ length: 8 }, (_, i) => {
    const kid = i === 7;
    const c = kid ? P.A(T, 'visitor', 'woman', 1, { height: 1.1, kid: true }) : P.A(T, 'visitor', i % 3 === 1 ? 'woman' : 'man', i, { height: 1.62 + 0.03 * (i % 3) });
    G.add(c); return c;
  });
  S.touristBlobs = S.tourists.map(() => P.blobFor(T, G, 0.45, 0.4));
  S.lamps = [[-3.4, H0 + 3.0, 10.1], [3.4, H0 + 3.0, 10.1], [0, H0 + 4.4, 9.4]].map(([x, y, z]) => { const l = T.glow('#ffb860', 2.4, 0.9); l.position.set(x, y, z); G.add(l); return l; });
  S.photo = K.photoCard3d(T, S, 'photo', { width: 7.4, caption: 'ảnh thật · lâu đài còn đến hôm nay', anchor: 'bottom' });
  S.photo.position.set(-7, hfH(-7, 22), 22); G.add(S.photo);
  S.v1 = new THREE.Vector3(); S.v2 = new THREE.Vector3(); S.up = new THREE.Vector3(0, 1, 0);
  return G;
}

// ---------------------------------------------------------------------------------------
// the cut-away castle interior ("doll's house")
// ---------------------------------------------------------------------------------------
function buildInside(T, S) {
  const { THREE } = T;
  const G = new THREE.Group();
  G.position.set(INS[0], 0, INS[2]);
  const stone = K.mat(T, '#b89a6c'), stoneD = K.mat(T, '#9a7e54'), wood = K.mat(T, '#7a5530'), woodD = K.mat(T, '#5a3e26'), floorM = K.mat(T, '#a8905e');
  bx(T, 30, 0.5, 13, floorM, 0, -0.25, 0, G);
  bx(T, 30, 9.5, 1, K.mat(T, '#c8a878'), 0, 4.5, -6.5, G);
  bx(T, 1.2, 8.5, 13, stoneD, -14.8, 4.0, 0, G);
  bx(T, 1.2, 7.4, 13, stoneD, 13.2, 3.4, 0, G);
  for (const x of [-6, 0, 6]) bx(T, 0.3, 3.4, 12, stoneD, x, 1.7, 0, G);
  // rock under the floor + water of the moat beyond the right wall
  bx(T, 30, 5, 13, K.mat(T, '#6a5a44'), 0, -3, 0, G);
  S.insMoat = K.waterPlane(T, { w: 60, d: 60, color: '#3a6a88', repeat: [10, 10], opacity: 0.92 });
  S.insMoat.position.set(28, 0, 0); G.add(S.insMoat);
  // floor patches: rug (hall), tiles (kitchen), dark earth (smithy), straw (stable)
  [[-10, 8, '#8a3a30'], [-3, 6, '#9a968a'], [3, 6, '#5a4a3a'], [9, 6, '#c8a850']].forEach(([x, w, c]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.5, 11.4), new THREE.MeshStandardMaterial({ color: c, roughness: 1 })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.02, 0); m.receiveShadow = true; G.add(m); });
  // windows (warm glow) on the back wall
  const winG = new THREE.PlaneGeometry(0.8, 1.7), winM = new THREE.MeshBasicMaterial({ color: '#ffcf80' });
  for (const x of [-11, -3, 3, 9]) { const w = new THREE.Mesh(winG, winM); w.position.set(x, 5.4, -5.95); G.add(w); }
  // hall
  bx(T, 5.2, 0.16, 1.5, wood, -9.6, 1.15, -1.6, G);
  for (const [x, z] of [[-11.6, -2.1], [-7.6, -2.1], [-11.6, -1.1], [-7.6, -1.1]]) bx(T, 0.18, 1.1, 0.18, woodD, x, 0.55, z, G);
  bx(T, 5.0, 0.12, 0.45, woodD, -9.6, 0.62, -0.5, G); bx(T, 5.0, 0.12, 0.45, woodD, -9.6, 0.62, -2.7, G);
  for (let i = 0; i < 5; i++) cy(T, 0.2, 0.2, 0.05, 10, K.mat(T, '#e8e0d0'), -11.2 + i * 1.1, 1.26, -1.6, G);
  const fp = bx(T, 3.0, 2.8, 1.0, stoneD, -10.4, 1.4, -5.6, G);
  bx(T, 1.8, 1.7, 0.1, K.mat(T, '#1a1008', { flat: false }), -10.4, 1.0, -5.06, G); void fp;
  S.fire1 = T.glow('#ff8a3a', 3.0, 0.85); S.fire1.position.set(-10.4, 0.8, -4.9); G.add(S.fire1);
  const banner = bx(T, 1.2, 2.6, 0.06, K.mat(T, '#a83a30'), -7.0, 5.6, -5.95, G); void banner;
  // kitchen
  S.pot = cy(T, 0.95, 0.7, 0.9, 10, K.mat(T, '#2a2a2e', { metal: 0.5, rough: 0.5 }), -3.0, 1.05, -4.2, G);
  for (const a of [0, 2.1, 4.2]) bx(T, 0.1, 1.0, 0.1, woodD, -3.0 + Math.cos(a) * 0.9, 0.5, -4.2 + Math.sin(a) * 0.9, G);
  S.fire2 = T.glow('#ff8a3a', 2.6, 0.8); S.fire2.position.set(-3.0, 0.35, -4.2); G.add(S.fire2);
  bx(T, 2.6, 0.14, 1.2, wood, -1.6, 1.0, -2.0, G); for (const x of [-2.7, -0.5]) bx(T, 0.16, 1.0, 0.16, woodD, x, 0.5, -2.0, G);
  for (const [x, c] of [[-2.2, '#c0502a'], [-1.7, '#6a9a3a'], [-1.2, '#d8b040']]) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), K.mat(T, c)); s.position.set(x, 1.2, -2.0); G.add(s); }
  S.steam = [0, 1, 2].map(() => { const s = K.texSprite(T, K.puffTex(T, 'c10s02-steam', '235,235,235'), 1.4, 1.4, { opacity: 0.4 }); G.add(s); return s; });
  // the cook (B): white apron + cap, stirs the big pot with a ladle
  S.cook = P.B(T, { height: 1.7, skin: P.SKIN[0], top: '#d8c8a8', kilt: '#e8e0d0', wrap: '#e8e0d0', belt: '#8a6a40' });
  K.attach(S.cook, 'handR', P.ladle(T));
  S.cook.position.set(-3.9, 0, -3.2); S.cook.rotation.y = P.heading(0.9, -1.0); G.add(S.cook);
  // smithy
  cy(T, 0.5, 0.6, 0.8, 8, woodD, 2.6, 0.4, -3.4, G);
  bx(T, 1.1, 0.35, 0.5, K.mat(T, '#3a3a42', { metal: 0.5, rough: 0.5 }), 2.6, 0.95, -3.4, G);
  bx(T, 1.6, 1.3, 1.0, stoneD, 4.8, 0.65, -5.4, G);
  S.fire3 = T.glow('#ff7a2a', 2.8, 0.85); S.fire3.position.set(4.8, 1.5, -4.8); G.add(S.fire3);
  // the blacksmith (B): bare arms, leather apron, hammer; the sparks fly when the hammer lands
  S.smith = P.B(T, { height: 1.75, skin: P.SKIN[3], kilt: '#4a3a2a', belt: '#2a1c14', hair: '#1a120c' });
  K.attach(S.smith, 'handR', P.hammer(T));
  S.smith.position.set(1.5, 0, -3.1); S.smith.rotation.y = P.heading(1.1, -0.3); G.add(S.smith);
  S.spark = T.glow('#ffd890', 1.3, 0); S.spark.position.set(2.6, 1.2, -3.2); G.add(S.spark);
  // well
  cy(T, 0.85, 0.9, 0.9, 12, K.mat(T, '#9a8a70'), 4.4, 0.45, 1.4, G);
  for (const x of [3.6, 5.2]) bx(T, 0.14, 2.3, 0.14, woodD, x, 1.6, 1.4, G);
  const wr = new THREE.Mesh(new THREE.ConeGeometry(1.4, 0.8, 4), K.mat(T, '#8a4a34')); wr.rotation.y = Math.PI / 4; wr.position.set(4.4, 3.2, 1.4); G.add(wr);
  S.bucket = cy(T, 0.18, 0.14, 0.26, 8, woodD, 4.4, 1.5, 1.4, G);
  S.rope = bx(T, 0.03, 1, 0.03, K.mat(T, '#c8b890'), 4.4, 2, 1.4, G);
  // stable
  for (const x of [6.6, 9.4, 12.2]) bx(T, 0.12, 2.0, 5.0, woodD, x, 1.0, -3.3, G);
  bx(T, 6.2, 0.08, 0.1, woodD, 9.4, 1.7, -0.9, G); bx(T, 6.2, 0.08, 0.1, woodD, 9.4, 0.9, -0.9, G);
  bx(T, 1.6, 0.5, 0.9, K.mat(T, '#c8a850'), 8.0, 0.25, -5.0, G); bx(T, 1.6, 0.5, 0.9, K.mat(T, '#c8a850'), 11.0, 0.25, -5.0, G);
  S.h1 = L.horse(T, { color: '#6a4630', scale: 1.0, blanket: '#a83a30' }); S.h1.position.set(7.8, 0, -3.0); G.add(S.h1);
  S.h2 = L.horse(T, { color: '#8a8478', mane: '#3a3430', scale: 1.0 }); S.h2.position.set(10.8, 0, -3.0); S.h2.rotation.y = Math.PI; G.add(S.h2);
  // dog
  S.dog = new THREE.Group();
  bx(T, 0.8, 0.34, 0.3, K.mat(T, '#b08a5a'), 0, 0.4, 0, S.dog);
  bx(T, 0.3, 0.28, 0.26, K.mat(T, '#b08a5a'), 0.5, 0.52, 0, S.dog);
  for (const [x, z] of [[0.28, 0.1], [0.28, -0.1], [-0.28, 0.1], [-0.28, -0.1]]) bx(T, 0.08, 0.28, 0.08, K.mat(T, '#9a7648'), x, 0.14, z, S.dog);
  S.dogTail = bx(T, 0.3, 0.07, 0.07, K.mat(T, '#9a7648'), 0, 0, 0, new THREE.Group()); const dt = new THREE.Group(); dt.position.set(-0.42, 0.5, 0); S.dogTail.position.set(-0.15, 0, 0); dt.add(S.dogTail); S.dog.add(dt); S.dogTailG = dt;
  S.dog.position.set(-4.4, 0, 1.2); G.add(S.dog);
  // child with a basket
  // child with a basket on the head (B kid), walks the whole yard
  S.child = P.B(T, { height: 1.15, kid: true, skin: P.SKIN[4], top: '#c09a40', kilt: '#8a4a3a', hair: '#3a2616' });
  { const bk = P.basket(T, 0.2, 0.17); bk.position.y = 0.14; S.child.userData.J.head.add(bk); }
  G.add(S.child);
  // the wall toilet over the moat (comic): a small box on the outer wall, a chute, a splash
  bx(T, 3.4, 1.4, 1.9, stoneD, 15.3, 4.9, 0, G);
  bx(T, 0.6, 5.6, 0.7, K.mat(T, '#3a2e22'), 16.2, 1.9, 0, G);
  S.plop = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), K.mat(T, '#6a5a44', { flat: false })); G.add(S.plop);
  S.splash = [0, 1, 2].map(() => { const r = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.65, 20), new THREE.MeshBasicMaterial({ color: '#dff4ff', transparent: true, opacity: 0.8, side: THREE.DoubleSide })); r.rotation.x = -Math.PI / 2; G.add(r); return r; });
  S.lampsIn = [[-9.6, 2.2, -1.6], [-3.4, 2.0, -3.0], [3.0, 2.4, -3.0], [9.4, 2.6, -2.0]].map(([x, y, z]) => { const l = T.glow('#ffc070', 3.2, 0.55); l.position.set(x, y, z); G.add(l); return l; });
  S.insLight = new THREE.PointLight('#ffb870', 22, 40, 1.4); S.insLight.position.set(0, 7, 6); G.add(S.insLight);
  // the ~70 static boxes / cylinders of the yard share ~25 materials: one mesh per material (draw calls, review M5)
  K.mergeStatic(T, G, { keep: [S.insMoat, S.bucket, S.rope, S.plop, ...S.splash] });
  return G;
}

// ---------------------------------------------------------------------------------------
// the dressing yard: the knight is a rounded person (P.knight) whose armour pieces pop on one by one
// ---------------------------------------------------------------------------------------
function buildHall(T, S, env) {
  const { THREE } = T;
  const G = new THREE.Group();
  G.position.set(HALL[0], 0, HALL[2]);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(16, 36), new THREE.MeshStandardMaterial({ color: '#7e7a70', roughness: 1, flatShading: true }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; G.add(floor);
  const stone = K.mat(T, '#b4b0a4');
  bx(T, 34, 12, 1, stone, 0, 6, -8, G);
  for (let i = 0; i < 6; i++) bx(T, 1.2, 12.2, 1.2, K.mat(T, '#9a968c'), -15 + i * 6, 6, -7.5, G);
  [[-9, '#a83a30'], [-3, '#3a5a9a'], [3, '#e0a63a'], [9, '#3a8a5a']].forEach(([x, c]) => bx(T, 1.6, 4.2, 0.08, K.mat(T, c, { side: THREE.DoubleSide }), x, 6.4, -7.4, G));
  S.hallBlock = cy(T, 0.9, 1.1, 0.45, 12, K.mat(T, '#9a8a70'), 0, 0.22, 0, G);
  S.knight = P.knight(T, { env }); S.knight.position.set(0, 0.45, 0); G.add(S.knight);
  // the squire (A): a young page in a plain tunic hands the pieces over
  S.page = P.A(T, 'folk', 'woman', 2, { height: 1.4, kid: true, colors: { Pants: '#6a4a32' } });
  S.page.position.set(-1.8, 0, 0.5); S.page.rotation.y = P.heading(1.2, 0.0); G.add(S.page);
  S.pageBlob = P.blobFor(T, G, 0.4, 0.4); S.pageBlob.position.set(-1.8, 0.02, 0.5);
  S.flyPieces = [0, 1, 2, 3, 4].map(() => { const s = T.glow('#ffe8b0', 1.4, 0); G.add(s); return s; });
  S.armour = K.cutout(T, S, 'armour', { height: 2.15, shadow: 0.5 });
  S.armour.position.set(0, 0.45, 0.2); G.add(S.armour);
  S.armourGlow = T.glow('#fff0c8', 5.0, 0); S.armourGlow.position.set(0, 1.5, 0.5); G.add(S.armourGlow);
  // balance scale on the left
  S.scale = new THREE.Group();
  const ironM = K.mat(T, '#3a3430', { metal: 0.4, rough: 0.6 });
  bx(T, 0.18, 3.6, 0.18, ironM, 0, 1.8, 0, S.scale);
  bx(T, 0.9, 0.2, 0.9, ironM, 0, 0.1, 0, S.scale);
  S.beam = new THREE.Group(); S.beam.position.set(0, 3.6, 0);
  bx(T, 5.2, 0.14, 0.14, ironM, 0, 0, 0, S.beam);
  for (const x of [-2.5, 2.5]) {
    const pan = new THREE.Group(); pan.position.set(x, -1.3, 0);
    cy(T, 0.95, 0.75, 0.16, 14, K.mat(T, '#c8a050', { metal: 0.5, rough: 0.5 }), 0, 0, 0, pan);
    bx(T, 0.03, 1.3, 0.03, ironM, -0.5, 0.65, 0, pan); bx(T, 0.03, 1.3, 0.03, ironM, 0.5, 0.65, 0, pan);
    S.beam.add(pan); (x < 0 ? (S.panL = pan) : (S.panR = pan));
  }
  S.armBox = bx(T, 0.8, 0.9, 0.5, metalMat(T, env, '#c0c6d0', 0.35), 0, 0.5, 0, S.panL);
  S.kidOnScale = P.A(T, 'folk', 'woman', 1, { height: 1.1, kid: true });
  S.kidOnScale.position.set(0, 0.1, 0); S.panR.add(S.kidOnScale);
  S.scale.add(S.beam); S.scale.position.set(-4.8, 0, -1); G.add(S.scale);
  S.horse3 = L.horse(T, { color: '#5a3a28', scale: 1.15, blanket: '#3a5a9a' }); S.horse3.position.set(4.4, 0, 0.2); G.add(S.horse3);
  S.torches = [[-12, 3.2, -7], [12, 3.2, -7], [-4.5, 3.4, -7], [4.5, 3.4, -7]].map(([x, y, z]) => { const l = T.glow('#ffb060', 2.6, 0.8); l.position.set(x, y, z + 0.4); G.add(l); return l; });
  S.hallLight = new THREE.PointLight('#ffd09a', 30, 50, 1.3); S.hallLight.position.set(0, 7, 8); G.add(S.hallLight);
  return G;
}

// ---------------------------------------------------------------------------------------
// the tournament field
// ---------------------------------------------------------------------------------------
function buildField(T, S, env) {
  const { THREE } = T;
  const G = new THREE.Group();
  G.position.set(FLD[0], 0, FLD[2]);
  const hf = (x, z) => 0.3 * K.vnoise(x / 9, z / 9);
  G.add(K.terrain(T, { w: 200, d: 150, nx: T.quality < 0.75 ? 40 : 64, nz: T.quality < 0.75 ? 32 : 48, hf, col: K.groundRamp({ low: '#6f9a48', high: '#86a850', hLow: 0, hHigh: 0.4 }), x: 0, z: -30 }));
  G.add(K.mountains(T, { seed: 'c10s02-fld', n: 9, x0: -120, dx: 30, z: -85, depth: 14, h: [16, 30], r: [24, 36], color: '#7a8a9a', snow: null }));
  const lane = (z, w) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(100, w), new THREE.MeshStandardMaterial({ color: '#c8ad76', roughness: 1 })); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.04, z); m.receiveShadow = true; G.add(m); };
  lane(-1, 3.2); lane(2.5, 3.2);
  const woodD = K.mat(T, '#5a3e26'), wood = K.mat(T, '#8a6238');
  // the 52 fence posts are ONE instanced mesh (review m17: draw calls); the 4 rails stay plain boxes
  const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 1.3, 0.2), woodD, 52);
  posts.castShadow = true; posts.receiveShadow = true;
  const pm4 = new THREE.Matrix4();
  let pn = 0;
  for (const z of [-3.2, 4.4]) { for (let i = 0; i < 26; i++) { pm4.makeTranslation(-32 + i * 2.5, 0.65, z); posts.setMatrixAt(pn++, pm4); } bx(T, 65, 0.14, 0.14, wood, 0, 1.0, z, G); bx(T, 65, 0.14, 0.14, wood, 0, 0.5, z, G); }
  posts.instanceMatrix.needsUpdate = true;
  G.add(posts);
  // stands: a grassy BANK far behind the far barrier. The crowd stands on terraces whose feet are higher (y >= 4.2) than
  // the lance line (<= ~2.5) from every camera of b4, so on screen the lance never crosses, rises into or points at a person
  // (child-safety rule "no weapons aimed at people", iteration-6 review B1).
  const earth = K.mat(T, '#7e9c4e');
  const ROWS = [[-12.6, 4.2], [-14.8, 5.3], [-17.0, 6.4]];
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(34, 0.3, 7.4), earth);
  ramp.position.set(0, 2.1, -8.5); ramp.rotation.x = Math.atan(4.2 / 5.9); ramp.receiveShadow = true; G.add(ramp);
  ROWS.forEach(([z, y]) => bx(T, 34, y, 2.2, earth, 0, y / 2, z, G));
  // the crowd: a few CC0 glTF people (A) in front on every terrace (feet ON the bank top) + an instanced far crowd of rounded
  // people between them (the bank is 25+ m from every camera of b4). Nobody stands lower than y = 4.2 and nobody is on the lanes.
  const A_X = [[-14.4, -9.6, -4.8, 0.0, 4.8, 9.6, 14.4], [-12.0, -6.0, 0.0, 6.0, 12.0], [-15.6, -9.0, -3.0, 3.0, 9.0, 15.6]];
  S.crowdA = [];
  ROWS.forEach(([z, y], r) => {
    A_X[r].forEach((x, k) => {
      const i = r * 7 + k;
      const model = i % 3 === 1 ? 'woman' : 'man';
      const c = P.A(T, 'folk', model, i, { height: model === 'woman' ? 1.56 : 1.68 });
      c.position.set(x, y, z); c.rotation.y = 0.12 * ((i % 3) - 1);
      c.userData.ph = i * 0.31;
      G.add(c); S.crowdA.push(c);
    });
  });
  S.crowdFar = P.crowd(T, {
    seed: 'c10s02-crowd', n: 66, colors: ['#8a3a30', '#3a5a8a', '#c09a40', '#4a7a3a', '#6a3a6a', '#2a2a30', '#b0703a', '#e0d4b8'],
    place: (i, r, n) => {
      const row = i % 3, [z, y] = ROWS[row];
      let x = -16 + ((Math.floor(i / 3) + 0.5 + (r() - 0.5) * 0.5) / (n / 3)) * 32;
      if (A_X[row].some((ax) => Math.abs(ax - x) < 0.95)) x += 1.0;     // keep clear of the glTF people in front
      return [x, y, z + (r() - 0.5) * 0.8, 0.12 * (r() - 0.5)];
    },
  });
  G.add(S.crowdFar);
  // tents + banners
  S.tentPennants = [];
  S.pgeos2 = K.pennantGeos(T, 1.4, 0.7);
  const tents = [[-27, -12, '#c0463a', '#f2ead8'], [-21, -22, '#3a6aa8', '#f2ead8'], [2, -27, '#e0a63a', '#f2ead8'], [23, -22, '#3a8a5a', '#f2ead8'], [29, -12, '#8a3a6a', '#f2ead8']];
  tents.forEach(([x, z, a, b2], i) => {
    const tex = stripeTex(T, a, b2); tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(2, 1);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(3.6, 3.4, 16), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 })); cone.position.set(x, 4.4 + 0.3, z); cone.castShadow = true; G.add(cone);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 3.0, 16), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 })); body.position.set(x, 1.5, z); body.castShadow = true; G.add(body);
    const pole = cy(T, 0.05, 0.05, 1.8, 5, woodD, x, 6.9, z, G); void pole;
    const pm = new THREE.Mesh(S.pgeos2[0], new THREE.MeshStandardMaterial({ color: ['#c0463a', '#e0a63a', '#3a6aa8'][i % 3], side: THREE.DoubleSide, roughness: 0.9 })); pm.position.set(x + 0.05, 7.3, z); G.add(pm); S.tentPennants.push(pm);
  });
  for (let i = 0; i < 8; i++) {
    const x = -26 + i * 7.4;
    cy(T, 0.05, 0.05, 3.2, 5, woodD, x, 1.6, -3.2, G);
    const pm = new THREE.Mesh(S.pgeos2[0], new THREE.MeshStandardMaterial({ color: ['#e0a63a', '#c0463a', '#3a6aa8', '#3a8a5a'][i % 4], side: THREE.DoubleSide, roughness: 0.9 })); pm.position.set(x + 0.05, 3.0, -3.2); pm.scale.setScalar(0.7); G.add(pm); S.tentPennants.push(pm);
  }
  // quintain (lane 1, z = -1): spinning arm with a plain board and a sandbag
  S.quint = new THREE.Group();
  cy(T, 0.14, 0.18, 2.6, 8, woodD, 0, 1.3, 0, S.quint);
  S.qArm = new THREE.Group(); S.qArm.position.set(0, 2.5, 0);
  bx(T, 0.12, 0.12, 2.2, wood, 0, 0, 0, S.qArm);
  bx(T, 0.1, 0.9, 0.75, K.mat(T, '#c0463a'), 0, -0.1, 1.0, S.qArm);
  const sb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), K.mat(T, '#b8a070')); sb.position.set(0, -0.3, -1.0); S.qArm.add(sb);
  S.quint.add(S.qArm); S.quint.position.set(-8, 0, -1.65); G.add(S.quint);
  // ring post (lane 2, z = 2.5)
  S.ringPost = new THREE.Group();
  cy(T, 0.14, 0.18, 3.1, 8, woodD, 0, 1.55, 0, S.ringPost);
  bx(T, 1.4, 0.12, 0.12, wood, -0.7, 2.95, 0, S.ringPost);
  bx(T, 0.02, 0.55, 0.02, K.mat(T, '#c8b890'), -1.3, 2.62, 0, S.ringPost);
  S.ringPost.position.set(14, 0, 2.5); G.add(S.ringPost);
  S.ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.045, 8, 18), new THREE.MeshStandardMaterial({ color: '#f0c860', metalness: 0.7, roughness: 0.3, emissive: '#6a4a10', envMap: env })); S.ring.rotation.y = Math.PI / 2; S.ring.castShadow = true; G.add(S.ring);
  S.ringGlow = T.glow('#ffe08a', 1.8, 0.0); G.add(S.ringGlow);
  // rider (full armour, plain blue tabard) on a horse; the lance only points along the lane
  S.rHorse = L.horse(T, { color: '#5a3a28', scale: 1.15, blanket: '#3a5a9a' });
  // the rider: a rounded armoured knight (B) astride the horse, right hand forward at the lance grip
  S.rKnight = P.knight(T, { env });
  P.popKnight(S.rKnight, 1);
  K.mergeRound(T, S.rKnight);      // all five pieces are on for the whole ride: ~75 meshes -> ~25 draw calls (review M4)
  S.rKnight.position.set(0.02, 1.375, 0.0); S.rKnight.rotation.y = Math.PI / 2; S.rKnight.scale.setScalar(1 / 1.15);
  S.rHorse.add(S.rKnight);
  S.lance = new THREE.Group();
  // lance: 4.3 m long (the butt end is 0.5 m longer than before so the rider's right hand reaches the grip); the tip stays where it was
  cy(T, 0.03, 0.04, 4.3, 6, wood, 0, 0, 0, S.lance).rotation.z = Math.PI / 2;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.2, 6), metalMat(T, env, '#d0d4dc')); tip.rotation.z = -Math.PI / 2; tip.position.set(2.2, 0, 0); S.lance.add(tip);
  const lp = new THREE.Mesh(S.pgeos2[0], new THREE.MeshStandardMaterial({ color: '#c0463a', side: THREE.DoubleSide, roughness: 0.9 })); lp.position.set(1.25, 0.0, 0); lp.scale.setScalar(0.5); S.lance.add(lp); S.lancePen = lp;
  S.rHorse.add(S.lance);
  S.lance.position.set(2.083, 1.6 + 0.35, 0.3); S.lance.scale.setScalar(1 / 1.15);
  G.add(S.rHorse);
  S.dustF = [0, 1, 2].map(() => { const s = K.texSprite(T, K.puffTex(T, 'c10s02-hoof', '214,196,160'), 1.8, 1.8, { opacity: 0.4 }); G.add(s); return s; });
  // herald with a trumpet: on the FAR side of the lanes (never between the camera and the rider), on a podium at the foot of
  // the bank; shown only while the rider is far away on the other side of him (see render3d)
  S.herald = P.B(T, { height: 1.75, skin: P.SKIN[2], top: '#a83a30', robe: '#a83a30', wrap: '#e0a63a', band: '#e0a63a', belt: '#e0b040' });
  S.herald.position.set(-4, 0.4, -5.4); S.herald.rotation.y = 0.9; G.add(S.herald);
  S.podium = bx(T, 1.4, 0.4, 1.4, woodD, -4, 0.2, -5.4, G);
  S.trumpet = P.trumpet(T);
  K.attach(S.herald, 'handR', S.trumpet);
  S.fieldLight = new THREE.PointLight('#ffe0b0', 12, 60, 1.4); S.fieldLight.position.set(0, 12, 14); G.add(S.fieldLight);
  return G;
}

// ---------------------------------------------------------------------------------------
// camera + palettes
// ---------------------------------------------------------------------------------------
const PAL = {};
const off = (o, k) => ({ p: [k.p[0] + o[0], k.p[1] + o[1], k.p[2] + o[2]], l: [k.l[0] + o[0], k.l[1] + o[1], k.l[2] + o[2]], f: k.f });

function camFor(b, t) {
  if (b < 0) return K.camAt([{ t: 0, p: [-20, 7, 38], l: [0, 6, 8], f: 42 }, { t: 12, p: [-12, 6.5, 36], l: [0, 6, 8], f: 42 }], t);
  if (b === 0) {
    return K.camAt([
      { t: 0, p: [-20, 7, 42], l: [0, 6, 8], f: 42 }, { t: 12, p: [-6, 6.6, 36], l: [0, 5.2, 9], f: 40 },
      { t: 13.2, p: [3, 5.6, 31], l: [0, 4.4, 9], f: 40 }, { t: 16.0, p: [5, 5.8, 32], l: [0, 4.4, 9], f: 40 }, { t: 17.6, p: [9, 6.4, 37], l: [-2, 4.6, 10], f: 42 }, { t: DUR[0], p: [12, 7, 40], l: [-3, 4.6, 10], f: 42 },
    ], t);
  }
  if (b === 1) {
    return off(INS, K.camAt([
      { t: 0, p: [0, 9, 33], l: [0, 3, 0], f: 44 }, { t: 4, p: [-8, 6.6, 20], l: [-9, 2.2, -2], f: 42 }, { t: 7.8, p: [-2.4, 6.4, 19], l: [-3, 1.8, -3], f: 42 },
      // closer on the cook, the smith and the child (review m9: the figures were tiny), then on to the well and stables
      { t: 9.8, p: [-0.6, 4.4, 14], l: [0, 1.6, -3.2], f: 42 }, { t: 12.6, p: [0.6, 3.9, 12.4], l: [0.5, 1.5, -2.2], f: 42 }, { t: 13.8, p: [8.4, 6.4, 19], l: [8.8, 1.8, -2], f: 42 }, { t: 14.9, p: [12, 7, 25], l: [13, 3.5, 0], f: 42 },
      { t: 17.4, p: [26, 5, 16], l: [15.6, 2.0, 0], f: 42 }, { t: DUR[1], p: [26, 4, 16], l: [16, 0.6, 0], f: 42 },
    ], t));
  }
  if (b === 2) {
    return off(HALL, K.camAt([
      { t: 0, p: [-1.5, 2.9, 8.6], l: [0, 1.4, 0], f: 40 }, { t: 5.0, p: [-1.0, 2.8, 8.4], l: [0, 1.4, 0], f: 40 }, { t: 6.0, p: [-4.8, 3.0, 9.4], l: [-3.2, 1.8, -0.5], f: 44 },
      { t: 8.0, p: [-2.4, 3.0, 9.4], l: [-1.4, 1.6, 0], f: 44 }, { t: 11.2, p: [2.2, 3.0, 9.0], l: [2.2, 1.6, 0], f: 42 }, { t: 14.0, p: [4.4, 3.1, 8.6], l: [4.2, 1.8, 0], f: 38 }, { t: DUR[2], p: [4.0, 3.1, 8.6], l: [4.2, 1.9, 0], f: 38 },
    ], t));
  }
  if (b === 3) {
    const rxT = lerp(-46, RING_RX, seg(t, 8.7, 15.9));
    const trk = { p: [rxT + 9, 3.2, 12.5], l: [rxT + 4, 1.9, 2.5], f: 42 };
    const wT = K.sseg(t, 8.4, 9.6) * (1 - K.sseg(t, 15.2, 16.2));
    return off(FLD, K.mixPose(K.camAt([
      { t: 0, p: [-6, 5.5, 24], l: [0, 2.5, -4], f: 44 }, { t: 2.6, p: [-18, 4.0, 14], l: [-10, 1.8, -1], f: 42 }, { t: 5.6, p: [-16, 3.8, 13], l: [-8, 1.8, -1], f: 40 }, { t: 7.0, p: [0, 5.2, 20], l: [-1, 2.2, 5], f: 42 },
      { t: 8.7, p: [-20, 2.8, 12], l: [-26, 1.9, 2.5], f: 40 }, { t: 15.6, p: [12, 3.0, 11], l: [11, 2.0, 2.5], f: 36 }, { t: 18, p: [13, 3.2, 11], l: [12.4, 2.1, 2.5], f: 34 }, { t: DUR[3], p: [6, 6, 24], l: [0, 2.5, -2], f: 44 },
    ], t), trk, wT));
  }
  return K.camAt([
    { t: 0, p: [4, 6.4, 36], l: [-2, 5, 8], f: 42 }, { t: 4.9, p: [16, 8, 46], l: [-4, 4, 22], f: 44 }, { t: 8.3, p: [18, 8, 44], l: [-4, 5, 18], f: 44 }, { t: 10.8, p: [14, 7.4, 33], l: [-4, 5.6, 12], f: 42 },
    { t: 13.4, p: [8, 6.6, 31], l: [-4, 5, 8], f: 40 }, { t: 15.8, p: [5, 4.8, 31], l: [0, 4.5, 11], f: 38 }, { t: DUR[4], p: [14, 5.6, 36], l: [1, 4, 11], f: 42 },
  ], t);
}

function palFor(T, b, t) {
  if (b === 0) {
    const night = K.sseg(t, 10.2, 11.6) * (1 - K.sseg(t, 12.8, 13.8));
    return K.mixAtmo(T, PAL.golden, PAL.dusk, night * 0.85);
  }
  if (b === 1) return PAL.room;
  if (b === 2) return PAL.yard;
  if (b === 3) return PAL.fair;
  if (b === 4) return K.mixAtmo(T, PAL.fair, PAL.dusk, K.sseg(t, 15.0, 17.5));
  return PAL.golden;
}

function setOfBeat(b) { return b === 1 ? 'in' : b === 2 ? 'hall' : b === 3 ? 'fld' : 'hill'; }

export default {
  id: 'c10s02',
  mode: '3d',
  images: { photo: 'c10/castle_photo', armour: 'c10/armour' },
  ambient: { name: 'wind', vol: 0.2 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Xem cầu hạ xuống, cổng nâng lên', hotspot: { x: 960, y: 780 },
      sfx: [{ at: 13.2, name: 'thud', opts: { size: 'small', vol: 0.35 } }, { at: 13.9, name: 'thud', opts: { size: 'small', vol: 0.3 } }, { at: 14.7, name: 'thud', opts: { size: 'big', vol: 0.4 } }, { at: 16.4, name: 'chime', opts: { vol: 0.35 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Cùng xem bên trong lâu đài', hotspot: { x: 800, y: 450 },
      sfx: [{ at: 0.5, name: 'fire', opts: { dur: 5, vol: 0.3 } }, { at: 10.3, name: 'chirp', opts: { vol: 0.25 } }, { at: 19.6, name: 'pop', opts: { vol: 0.5 } }, { at: 20.0, name: 'splash', opts: { vol: 0.5 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Xem hiệp sĩ mặc áo giáp', hotspot: { x: 1780, y: 420 },
      sfx: [0.9, 1.7, 2.5, 3.3, 4.1].map((at) => ({ at, name: 'pop', opts: { vol: 0.45 } }))
        .concat([{ at: 5.0, name: 'chime', opts: { vol: 0.35 } }, { at: 7.0, name: 'chime', opts: { vol: 0.3, pitch: 1.3 } }, { at: 11.7, name: 'whoosh', opts: { vol: 0.3 } }, { at: 12.4, name: 'thud', opts: { size: 'big', vol: 0.4 } }, { at: 14.4, name: 'sparkle', opts: { vol: 0.35 } }]) },
    { id: 'b4', duration: DUR[3], hint: 'Xem ngày hội thi cưỡi ngựa', hotspot: { x: 1000, y: 460 },
      sfx: [{ at: 0.5, name: 'chime', opts: { vol: 0.35 } }, { at: 7.1, name: 'chime', opts: { vol: 0.45, pitch: 1.4 } }]
        .concat([2.8, 3.2, 3.6, 4.0, 4.4, 4.8, 5.2].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.22 } })))
        .concat([9.6, 10.1, 10.6, 11.1, 11.6, 12.1, 12.6, 13.1, 13.6, 14.1, 14.6, 15.1, 15.6].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.2 } })))
        .concat([{ at: 16.1, name: 'chime', opts: { vol: 0.4, pitch: 1.6 } }, { at: 16.6, name: 'sparkle', opts: { vol: 0.35 } }, { at: 17.8, name: 'sparkle', opts: { vol: 0.3 } }]) },
    { id: 'b5', duration: DUR[4], hint: 'Xem máy ném đá khổng lồ', hotspot: { x: 1300, y: 300 },
      sfx: [{ at: 8.3, name: 'whoosh', opts: { vol: 0.5 } }, { at: 11.1, name: 'impact', opts: { vol: 0.5 } }, { at: 11.3, name: 'rumble', opts: { dur: 1.5, vol: 0.3 } }, { at: 16.2, name: 'wind', opts: { dur: 3, vol: 0.25 } }, { at: 17.0, name: 'chirp', opts: { vol: 0.3 } }] },
    { id: 'b6', duration: DUR[5], hint: 'Xem lại cả chương nhỏ', hotspot: { x: 250, y: 400 }, recap: { title: 'Tóm tắt' }, sfx: L.recapSfx(5, DUR[5]) },
  ],

  init3d(T, S) {
    const { scene } = T;
    S.A = K.atmosphere(T, { preset: 'golden', shadowBox: 34, stars: false });
    PAL.golden = { ...K.preset('golden'), top: '#4a6a9a', mid: '#f2c080', bot: '#4a3a2c', fog: '#d8b890', density: 0.0042, keyI: 2.6, hemiI: 1.15, sunDir: [0.55, 0.34, 0.8], sunAmt: 0.5, exposure: 1.12 };
    PAL.dusk = { ...K.preset('dusk'), top: '#1a2444', mid: '#d4764a', bot: '#2a1e20', fog: '#7a5a54', density: 0.007, keyI: 1.8, hemiI: 0.8, sunDir: [-0.6, 0.16, 0.75], exposure: 1.25 };
    PAL.room = { ...K.preset('museum'), top: '#241a12', mid: '#4a3420', bot: '#1c140c', fog: '#2a1e14', density: 0.0025, key: '#ffd49a', keyI: 2.2, hemiSky: '#d8c0a0', hemiGround: '#6a5030', hemiI: 1.0, sunDir: [0.3, 1, 0.8], sunAmt: 0, exposure: 1.28 };
    PAL.yard = { ...K.preset('day'), top: '#5a86bc', mid: '#e8dcc0', bot: '#6a6a60', fog: '#d0c8b4', density: 0.004, key: '#fff4e0', keyI: 3.0, hemiSky: '#b8cce8', hemiGround: '#7a7468', hemiI: 1.25, sunDir: [0.35, 0.7, 0.7], sunAmt: 0.0, exposure: 1.0 };
    PAL.fair = { ...K.preset('day'), top: '#4a7ab0', mid: '#f0dcb0', bot: '#6a7a4a', fog: '#d8c8a0', density: 0.005, key: '#fff0d0', keyI: 2.7, hemiI: 1.1, sunDir: [0.6, 0.6, -0.5], sunAmt: 0.5, exposure: 1.05 };
    const env = K.warmEnv(T, '#6a7aa0', '#ffd8a0', '#3a2a1c');
    S.env = env;
    S.hill = buildHill(T, S); scene.add(S.hill);
    S.inside = buildInside(T, S); scene.add(S.inside);
    S.hall = buildHall(T, S, env); scene.add(S.hall);
    S.field = buildField(T, S, env); scene.add(S.field);
  },

  init(S, g) {
    K.bindImages(S, g);
  },

  render3d(T, b, t, S) {
    const time = T.time;
    const set = setOfBeat(b);
    S.hill.visible = set === 'hill'; S.inside.visible = set === 'in'; S.hall.visible = set === 'hall'; S.field.visible = set === 'fld';
    K.setCam(T, camFor(b, t), time, b === 3 ? 0.1 : 0.16);
    const anchor = set === 'in' ? INS : set === 'hall' ? HALL : set === 'fld' ? FLD : HILL;
    K.applyAtmosphere(T, S.A, palFor(T, b, t), { anchor });
    const st12 = step(time, 12);

    // ======================= HILL (b1, b5, intro)
    if (set === 'hill') {
      const e = b === 0 ? t : b < 0 ? 0 : 99;
      const bk = b === 0 ? bridgeK(e) : b < 0 ? 1 : 0;
      S.moats.forEach((m) => K.setWater(m, MOAT_Y, time));
      S.port.position.y = H0 + (b === 0 ? lift(e) * 2.3 : b < 0 ? 0 : 2.3);
      S.bridge.rotation.set(-bk * Math.PI / 2, 0, 0);
      S.chains.forEach((c, i) => {
        const sx = i ? 1.2 : -1.2;
        const ay = H0 + 0.1 - 5.4 * Math.sin(-bk * Math.PI / 2), az = 8.62 + 5.4 * Math.cos(-bk * Math.PI / 2);
        S.v1.set(sx, ay, az); S.v2.set(sx, H0 + 5.4, 8.95);
        c.position.copy(S.v1).add(S.v2).multiplyScalar(0.5);
        const len = S.v1.distanceTo(S.v2);
        c.scale.set(1, len, 1);
        S.v2.sub(S.v1).normalize();
        c.quaternion.setFromUnitVectors(S.up, S.v2);
      });
      S.pennants.forEach((p, i) => { p.geometry = S.pgeos[K.frameAt(time, 6, 3, i)]; });
      S.lantern.material.opacity = 0.75 + 0.15 * Math.sin(time * 7);
      // trebuchet + stone + blocks (b5 only)
      const sb = b === 4;
      const tb = sb ? L.popS(t, CUE5[1], 0.9) * (1 - K.sseg(t, 14.4, 15.4)) : 0;
      S.treb.visible = sb && tb > 0.001;
      S.treb.scale.setScalar(Math.max(0.001, tb));
      if (sb) {
        const p = phi(t), tp = tipLocal(p);
        S.arm.rotation.set(0, 0, p);
        const cwx = -TB_SHORT * Math.cos(p), cwy = -TB_SHORT * Math.sin(p);
        S.cw.position.set(cwx, TB_PIV + cwy - 1.0, 0);
        const so = slingOff(p);
        S.sling.position.set(tp[0] + so[0] * 0.5, tp[1] + so[1] * 0.5, 0);
        S.sling.rotation.set(0, 0, Math.atan2(so[1], so[0]));
        S.sling.scale.set(1, 1, 1); S.sling.visible = t < T_REL;
      }
      const sp = sb ? stoneAt(t, hfH(TB_P[0], TB_P[2])) : [0, -50, 0];
      S.stone.position.set(sp[0], sp[1], sp[2]);
      S.stone.visible = sb && tb > 0.5 && t < T_HIT + 0.05;
      S.stone.rotation.set(time * 3, time * 2, 0);
      const ft = sb ? t - T_HIT : -1;
      S.blocks.forEach((m, i) => {
        const B = BLOCKS[i];
        const tau = Math.max(0, ft);
        const gx = IMPACT[0] + B[0] + B[0] * 1.1 * tau, gz = IMPACT[2] + 0.6 + B[2] * 1.4 * tau;
        const gy0 = IMPACT[1] + (i - 2) * 0.3 + B[1] * 0.4;
        const gnd = hfH(gx, gz) + B[3] * 0.4;
        const yy = Math.max(gnd, gy0 + 2.2 * tau - 4.9 * tau * tau);
        m.position.set(gx, yy, gz);
        m.rotation.set(tau * 3.2 * (i % 2 ? 1 : -1), tau * 2.1, tau * 1.6);
        m.visible = ft > 0 && yy > -10;
      });
      S.dust.forEach((s, i) => {
        const k = sb ? seg(ft, 0.05 + i * 0.12, 2.6 + i * 0.12) : 0;
        s.position.set(IMPACT[0] + (i - 2.5) * 0.7, IMPACT[1] + 0.2 + k * 3.2, IMPACT[2] + 1.0 + (i % 2) * 0.6);
        const sc = 2.2 + k * 5.5; s.scale.set(sc, sc, 1);
        s.material.opacity = 0.55 * Math.sin(Math.min(1, k) * Math.PI) * (ft > 0 ? 1 : 0);
        s.visible = sb && ft > 0 && k < 1;
      });
      // sunset visitors + lamps
      const vis = sb ? seg(t, CUE5[4], CUE5[4] + 1.4) : 0;
      S.tourists.forEach((c, i) => {
        // they stand and watch the sunset on the castle (their backs to the camera): slow sway, the child waves
        const x = lerp(-6 + i * 1.7, -5.4 + i * 1.7, seg(st12, CUE5[4], DUR[4])) + (i === 7 ? 3 : 0);
        const z = i === 7 ? 27.5 : 18 + (i % 3) * 2.2;
        const y = hfH(x, z);
        P.put(c, S.touristBlobs[i], x, y, z, Math.PI + 0.25 * (((i * 5) % 7) / 3 - 1));
        const on = vis > 0.01;
        c.visible = on; S.touristBlobs[i].visible = on;
        const k = Math.max(0.001, L.popS(t, CUE5[4] + 0.3 + i * 0.12, 0.5));
        c.scale.setScalar(k); S.touristBlobs[i].scale.setScalar(k);
        P.poseB(c, i === 7 ? 'wave' : 'stand', step(time, 12), { phase: i * 0.43 });
      });
      S.lamps.forEach((l, i) => { const a = b === 4 ? K.sseg(t, 15.4, 17.5) : b === 0 ? K.sseg(t, 10.4, 11.6) * (1 - K.sseg(t, 12.8, 13.8)) : 0; l.material.opacity = 0.9 * a * (0.9 + 0.1 * Math.sin(time * 6 + i)); l.visible = a > 0.01; });
      const pk = b === 0 ? L.popS(t, CUE1[4], 0.7) : 0;
      S.photo.visible = pk > 0.001;
      S.photo.scale.setScalar(Math.max(0.001, pk));
      S.photo.rotation.set(0, 0.25, 0);
    }

    // ======================= INSIDE (b2)
    if (set === 'in') {
      K.setWater(S.insMoat, -2.6, time);
      S.fire1.material.opacity = 0.8 + 0.12 * Math.sin(time * 9); S.fire2.material.opacity = 0.75 + 0.12 * Math.sin(time * 8 + 1); S.fire3.material.opacity = 0.78 + 0.14 * Math.sin(time * 10 + 2);
      S.lampsIn.forEach((l, i) => { l.material.opacity = 0.5 + 0.08 * Math.sin(time * 6 + i); });
      P.poseB(S.cook, 'stir', step(time, 12), { speed: 0.7 });
      S.steam.forEach((s, i) => { const k = (time * 0.5 + i / 3) % 1; s.position.set(-3.0 + 0.2 * Math.sin(k * 6 + i), 1.6 + k * 2.2, -4.2); const z = 1.0 + k * 1.2; s.scale.set(z, z, 1); s.material.opacity = 0.4 * Math.sin(k * Math.PI); });
      P.poseB(S.smith, 'hammer', step(time, 12), { speed: 1.4 });
      const hitC = (time * 1.4) % 1;
      const hit = hitC >= 0.62 && hitC < 0.8 ? 1 : 0;      // the sparks fly while the hammer lands
      S.spark.material.opacity = hit === 1 ? 0.8 : 0;
      S.spark.visible = hit === 1;
      const bk = 1.5 + 0.5 * Math.sin(time * 0.9);
      S.bucket.position.y = bk; S.rope.position.y = (bk + 3.0) / 2; S.rope.scale.y = 3.0 - bk;
      S.h2.visible = T.quality >= 0.75; S.dog.visible = T.quality >= 0.75;      // low quality: one horse, no dog (draw calls, review M5)
      L.poseHorse(S.h1, time * 1.2, 0, time); L.poseHorse(S.h2, time * 1.1 + 2, 0, time);
      S.h1.userData.head.rotation.z = -0.08 - 0.22 * Math.max(0, Math.sin(time * 0.8)); S.h2.userData.head.rotation.z = -0.08 - 0.2 * Math.max(0, Math.sin(time * 0.7 + 1.4));
      S.dogTailG.rotation.z = 0.5 * Math.sin(st12 * 2.4);
      const cx = lerp(11.5, -12.5, seg(t, 3.0, 20));
      S.child.position.set(cx, 0, 2.6);
      S.child.rotation.y = -Math.PI / 2;
      P.poseB(S.child, 'carry', 0, { phase: step((11.5 - cx) / 0.95, 12) });
      // the plop (comic): a blob drops down the chute into the moat
      const pk = seg(t, 19.0, 19.9);
      S.plop.visible = t >= 18.6 && t < 20.1;
      S.plop.position.set(16.2, lerp(4.2, -2.4, pk * pk), 0);
      S.plop.scale.setScalar(0.6 + 0.6 * K.sseg(t, 18.6, 19.0));
      S.splash.forEach((r, i) => { const k = seg(t, 19.9 + i * 0.18, 21.4 + i * 0.18); r.visible = k > 0 && k < 1; r.position.set(16.2, -2.55, 0.7); const sc = 0.6 + k * 4; r.scale.set(sc, sc, 1); r.material.opacity = 0.8 * (1 - k); });
    }

    // ======================= HALL (b3)
    if (set === 'hall') {
      const PT = [0.6, 1.3, 2.0, 2.7, 3.4];
      const done = t >= 5.0;
      const real = t >= 4.8 && t < 8.0;   // the real armour pops while the figure is still there: no empty pedestal
      // pieces pop onto the knight (b3 0..5), later they all stay
      P.popKnight(S.knight, (i) => (t >= PT[i] ? L.popS(t, PT[i], 0.5) : 0));
      const dress = t < 5.0;
      // knight: stands on the block (dressing), hidden while the real armour shows, then turns, runs to the horse and
      // hops on (feet ON the block, then the floor, then the horse's back: the rider's hips sit on the saddle cloth)
      const runK = L.inOut(seg(t, 8.4, 11.2)), hopK = seg(t, 11.4, 12.6);
      const rx0 = lerp(0, 2.9, runK);
      const gy = 0.45 * (1 - K.sseg(rx0, 1.0, 1.5));
      const hk = K.sseg(hopK, 0, 1);
      const mounted = hopK >= 1;
      S.knight.position.set(lerp(rx0, 4.65, hk), lerp(gy, 1.574, hk) + 0.7 * Math.sin(hopK * Math.PI), lerp(0.1, 0.2, hk));
      S.knight.visible = dress || t >= 8.0;
      S.knight.rotation.y = lerp(0, Math.PI / 2, K.sseg(t, 8.0, 8.7));
      if (mounted) P.poseB(S.knight, 'ride', step(time, 12), { grip: 0 });
      else if (hopK > 0) P.poseB(S.knight, 'hop', 0, { k: hopK });
      else if (t >= 8.4 && t < 11.2) P.poseB(S.knight, 'run', 0, { phase: step(rx0 / 1.4, 12) });
      else P.poseB(S.knight, 'stand', step(time, 12));
      // squire (A): picks the pieces up and hands them over, then waits
      P.poseB(S.page, dress && t < 4.6 ? 'hoe' : 'stand', step(time, 12), { speed: 0.6 });
      S.page.visible = true;
      S.flyPieces.forEach((s, i) => { const k = seg(t, PT[i] - 0.5, PT[i]); s.visible = k > 0 && k < 1; s.position.set(lerp(-1.8, 0, k), 1.2 + 0.5 * Math.sin(k * Math.PI), 0.5); s.material.opacity = 0.9 * Math.sin(k * Math.PI); });
      // real armour (cut-out) replaces the figure while the scale is shown
      const ak = real ? L.popS(t, 4.8, 0.7) * (1 - K.sseg(t, 7.6, 8.0)) : 0;
      S.armour.visible = ak > 0.001;
      S.armour.scale.setScalar(Math.max(0.001, ak));
      K.poseCutout(S.armour, { t: time, facing: 'right', breathe: 0, light: 1.05 });
      S.armourGlow.visible = real; S.armourGlow.material.opacity = 0.6 * K.win(t, 4.9, 7.0, 0.5);
      // balance scale: wobbles then settles level
      const sc = L.popS(t, 5.3, 0.7);
      S.scale.visible = sc > 0.001; S.scale.scale.setScalar(0.8 * Math.max(0.001, sc));
      const wob = (1 - K.sseg(t, 6.2, 7.4)) * 0.32 * Math.cos((t - 5.4) * 5.2);
      S.beam.rotation.z = wob;
      S.panL.rotation.z = -wob; S.panR.rotation.z = -wob;
      P.poseB(S.kidOnScale, t > 7.4 ? 'wave' : 'stand', step(time, 12), { phase: 0.3 });
      // horse
      const hrun = t >= 8.4 && t < 11.2 ? 0 : 0;
      L.poseHorse(S.horse3, 0, hrun, time);
      S.horse3.userData.head.rotation.z = -0.1 - 0.2 * Math.max(0, Math.sin(time * 0.7));
      S.torches.forEach((l, i) => { l.material.opacity = 0.75 + 0.1 * Math.sin(time * 8 + i * 2); });
      void done;
    }

    // ======================= FIELD (b4)
    if (set === 'fld') {
      // crowd claps: swap the texture (2 stop-motion frames)
      // crowd: the glTF people cheer in turns, the far crowd bobs (all of them stand ON the raised bank)
      // low quality: every other glTF person (6 draw calls each; review M4), the instanced far crowd fills the gaps
      S.crowdA.forEach((c, i) => { c.visible = T.quality >= 0.75 || i % 2 === 0; if (c.visible) P.poseB(c, i % 3 === 2 ? 'stand' : 'wave', step(time, 12), { phase: c.userData.ph, speed: 0.8 }); });
      P.setCrowd(S.crowdFar, time, { cheer: (i, B2) => 0.5 + 0.5 * Math.sin(time * 3.2 + B2.ph) > 0.55 ? 1 : 0 });
      S.tentPennants.forEach((p, i) => { p.geometry = S.pgeos2[K.frameAt(time, 6, 3, i)]; });
      // rider: ride 1 -> quintain (lane z=-1, hit at 4.9, rides on out of frame) ; ride 2 -> ring (lane z=2.5, caught at 15.9)
      let rx = -60, rz = -1, vel = 0;
      if (t >= 2.4 && t < 8.4) { rx = lerp(-38, 22, seg(t, 2.4, 8.4)); vel = 10; }
      else if (t >= 8.7) {
        const k = seg(t, 8.7, 15.9);
        rx = lerp(-46, RING_RX, k); vel = 7.5; rz = 2.5;
        if (t >= 15.9) { const s2 = seg(t, 15.9, 18.0); rx = RING_RX + 2.7 * (1 - (1 - s2) ** 2); vel = 7.5 * (1 - s2); }
      }
      const ph = rx * 1.15;
      const bounce = L.poseHorse(S.rHorse, vel > 0.3 ? ph * 1.0 : 0, vel > 0.3 ? 1 : 0, time);
      S.rHorse.position.set(rx, bounce, rz);
      S.rHorse.visible = rx > -58;
      const lanceUp = 0; // the lance stays level and parallel to the lane: never raised towards the stands (review B1)
      S.lance.rotation.set(0, 0, lanceUp);
      S.lancePen.geometry = S.pgeos2[K.frameAt(time, 6, 3, 1)];
      S.dustF.forEach((s, i) => {
        const k = (time * 2.2 + i / 3) % 1;
        s.visible = vel > 0.5 && S.rHorse.visible; s.position.set(rx - 1.8 - k * 3, 0.5 + k * 1.2, rz); const z = 1.2 + k * 1.8; s.scale.set(z, z, 1); s.material.opacity = 0.45 * Math.sin(k * Math.PI);
      });
      // quintain: hit at 5.0 -> spins and slows
      const qh = t - 4.9;
      S.qArm.rotation.y = qh > 0 ? 7 * (1 - Math.exp(-qh * 0.9)) / 0.9 * 0.9 : 0;
      // ring: on the post until caught at 15.9, then rides the lance tip
      const tipX = rx + 4.59;
      const caught = t >= 15.9;
      if (!caught) S.ring.position.set(RING_X, RING_Y, 2.5); else S.ring.position.set(tipX - 0.45, RING_Y + lanceUp * 4.0, rz);
      S.ring.rotation.set(0, Math.PI / 2, 0);
      S.ringGlow.position.copy(S.ring.position);
      S.ringGlow.material.opacity = caught ? 0.8 * K.win(t, 15.9, 22, 0.4) : 0.35 + 0.1 * Math.sin(time * 5);
      // herald + trumpet
      const heraldOn = t >= 6.4 && t < 9.4; // rider 1 is already past him, rider 2 still far to the left
      S.herald.visible = heraldOn; S.podium.visible = heraldOn;
      P.poseB(S.herald, t >= 6.6 && t < 8.6 ? 'trumpet' : 'stand', step(time, 12));
      S.trumpet.visible = t >= 6.4 && t < 8.8;
      P.poseB(S.rKnight, 'ride', step(time, 12), { grip: 1 });
    }
  },

  render(g, b, t, S) {
    const T3 = g.three;
    if (b < 0) {
      g.text.era('Lâu đài và hiệp sĩ', g.p(t, 0.3, 1.5), { sub: 'châu Âu, khoảng 1.000 năm trước' });
      K.motes(g, 'c10s02-intro', '#ffe2b0', 30, 0.3);
      return;
    }
    if (b === 0) {
      g.text.era('Châu Âu, khoảng 1.000 năm trước', g.p(t, 0.3, 1.3) * (1 - g.p(t, 5.2, 6)), { sub: 'các lãnh chúa xây lâu đài đá' });
      K.pin(g, 'tháp canh', at(HILL, [8, H0 + 9, 8]), 100, { alpha: win(t, 2.4, 6.0), size: 32, border: '#ffd27a', dx: 120 });
      K.pin(g, 'tường thành', at(HILL, [-4.5, H0 + 5.8, 8.6]), 110, { alpha: win(t, CUE1[1] + 0.2, 12.4), size: 32 });
      K.pin(g, 'hào nước', at(HILL, [-12, MOAT_Y + 0.1, 3]), 90, { alpha: win(t, CUE1[1] + 2.0, 12.6), size: 32, border: '#8fd8ff', dx: -80 });
      K.pin(g, 'cầu kéo', at(HILL, [0, H0 + 0.5, 11.5]), 110, { alpha: win(t, CUE1[2] + 0.2, 17.2), size: 34, border: '#c8a070' });
      K.chip(g, 'ban đêm: kéo cầu lên', 960, 760, { size: 34, icon: '🌙', alpha: win(t, CUE1[2] + 0.1, CUE1[3] - 0.2, 0.5), border: '#b0c8ff' });
      K.pin(g, 'cổng nâng lên', at(HILL, [1.0, H0 + 2.0, 8.7]), 190, { alpha: win(t, 14.8, 18.0), size: 34, border: '#ffd27a', dx: 230 });
      K.pin(g, 'lâu đài thật vẫn còn đến hôm nay', S.photo, 270, { alpha: g.p(t, CUE1[4] + 0.8, CUE1[4] + 1.6), size: 30, border: '#b0c8ff', dx: 60 });
      K.motes(g, 'c10s02-hill', '#ffe2b0', 30, 0.3);
      return;
    }
    if (b === 1) {
      g.text.era('Bên trong lâu đài', g.p(t, 0.3, 1.2) * (1 - g.p(t, 3.2, 4)), { sub: 'một ngôi làng nhỏ' });
      K.pin(g, 'phòng ăn · lò sưởi', at(INS, [-10, 3.2, -1.6]), 120, { alpha: win(t, 4.2, 8.0), size: 30 });
      K.pin(g, 'nhà bếp · nồi to', at(INS, [-3, 2.4, -4.2]), 110, { alpha: win(t, 5.8, 10.2), size: 30, border: '#ff9a4a' });
      K.pin(g, 'chuồng ngựa', at(INS, [9.2, 3.0, -3]), 90, { alpha: win(t, 7.0, 14.6), size: 30, border: '#c8a070' });
      K.pin(g, 'cái giếng', at(INS, [4.4, 3.8, 1.4]), 60, { alpha: win(t, 8.0, 14.6), size: 30, border: '#8fd8ff' });
      K.pin(g, 'bác đầu bếp', S.cook, 130, { alpha: win(t, 10.2, 13.0), size: 28 });
      K.pin(g, 'bác thợ rèn', S.smith, 130, { alpha: win(t, 10.8, 13.0), size: 28, border: '#ffb070', dx: 60 });
      K.pin(g, 'em bé xách giỏ', S.child, 100, { alpha: win(t, 11.6, 13.0), size: 28, dx: -70 });
      K.pin(g, 'nhà vệ sinh', at(INS, [15.3, 5.8, 0]), 70, { alpha: win(t, CUE2[3] + 0.4, 21.6), size: 32, icon: '🚽' });
      const pl = g.p(t, 19.9, 20.3) * (1 - g.p(t, 22.0, 22.8));
      if (pl > 0 && T3) { const q = K.pinXY(g, at(INS, [16.2, -1.6, 0])); if (q && q.visible) g.text.label('tõm!', q.x, Math.min(820, q.y - 40 - 20 * (1 - pl)), { size: 54, color: '#dff4ff', alpha: pl, box: false }); }
      K.motes(g, 'c10s02-in', '#ffd9a0', 26, 0.25);
      return;
    }
    if (b === 2) {
      g.text.era('Áo giáp của hiệp sĩ', g.p(t, 0.3, 1.2) * (1 - g.p(t, 3.2, 4)), { sub: 'mặc từng mảnh một' });
      const names = ['áo lót dày', 'áo giáp xích', 'giáp ngực', 'giáp tay và chân', 'mũ sắt'];
      const PT = [0.6, 1.3, 2.0, 2.7, 3.4];
      names.forEach((n, i) => K.pin(g, n, at(HALL, [0.2, [1.4, 1.0, 1.55, 0.7, 2.2][i], 0.2]), [130, 100, 140, 110, 150][i], { alpha: win(t, PT[i] + 0.2, PT[i] + 1.4, 0.3), size: 30, dx: [-300, -330, 320, -330, 300][i], border: '#ffd27a' }));
      K.pin(g, 'áo giáp thật · bảo tàng', S.armour, 120, { alpha: win(t, 5.4, 7.6), size: 28, border: '#b0c8ff', dx: 140 });
      K.pin(g, '≈ 20 kg', at(HALL, [-4.8, 3.2, -1]), 60, { alpha: win(t, 5.8, 9.0), size: 38, border: '#ffcf6a' });
      K.chip(g, 'nặng gần bằng một em nhỏ!', 960, 770, { size: 36, icon: '⚖️', alpha: win(t, 7.2, 12.0, 0.5), border: '#ffd27a' });
      K.chip(g, 'sức nặng chia đều khắp người', 960, 770, { size: 34, alpha: win(t, 12.0, 14.0, 0.5), border: '#ffb347' });
      g.text.factCard('Em có biết không?', ['Cậu bé muốn làm hiệp sĩ thường bắt đầu học từ khoảng 7 tuổi.'], g.p(t, CUE3[3], CUE3[3] + 0.9) * (1 - g.p(t, 21.2, 21.8)), { x: 1160, y: 190, w: 660, icon: '★' });
      K.motes(g, 'c10s02-hall', '#ffd9a0', 30, 0.3);
      return;
    }
    if (b === 3) {
      g.text.era('Ngày hội thi tài', g.p(t, 0.3, 1.2) * (1 - g.p(t, 4.2, 5)), { sub: 'cưỡi ngựa như gió' });
      K.pin(g, 'lều sọc', at(FLD, [-27, 7.4, -12]), 60, { alpha: win(t, CUE4[1], 6.6), size: 32, icon: '🎪' });
      K.pin(g, 'cờ phấp phới', at(FLD, [-26 + 7.4 * 3, 3.6, -3.2]), 70, { alpha: win(t, CUE4[1] + 0.6, 6.6), size: 30, border: '#ffd27a' });
      K.pin(g, 'khán giả reo hò', at(FLD, [0, 7.6, -14.5]), 80, { alpha: win(t, CUE4[1] + 1.2, 6.8), size: 30, border: '#ffb347' });
      K.pin(g, 'cột xoay', at(FLD, [-8, 3.2, -1]), 70, { alpha: win(t, 3.4, 6.4), size: 30 });
      K.pin(g, 'tiếng kèn', S.trumpet, 90, { alpha: win(t, 6.6, 7.9), size: 32, icon: '🎺', border: '#ffd27a' });
      K.pin(g, 'chiếc vòng nhỏ', at(FLD, [12.6, 3.0, 2.5]), 100, { alpha: win(t, CUE4[3] + 0.6, 15.9), size: 32, border: '#ffe08a' });
      K.pin(g, 'lấy được vòng rồi!', S.ring, 120, { alpha: win(t, 16.1, 20.0), size: 38, border: '#ffe08a', dx: -120 });
      K.chip(g, 'trò thi tài cưỡi ngựa', 960, 770, { size: 36, icon: '🏇', alpha: win(t, CUE4[6], DUR[3], 0.6), border: '#ffd27a' });
      const cf = g.p(t, CUE4[5], CUE4[5] + 0.5) * (1 - g.p(t, 22, 23));
      if (cf > 0) {
        g.fx.particles({ seed: 'c10s02-confetti', count: Math.round(140 * g.quality), t: g.time, origin: { x: 960, y: -20 }, originSpread: 1000, angle: Math.PI / 2, spread: 0.4, speed: [90, 220], life: [4, 6], size: [4, 9], colors: ['#ffd27a', '#ff7a6a', '#8fd8ff', '#b8e08a', '#ffb0e0'], loop: true, shape: 'rect', fade: 'out', alpha: cf });
      }
      K.motes(g, 'c10s02-fld', '#fff2c8', 24, 0.25);
      return;
    }
    if (b === 4) {
      g.text.era('Tường phải thật dày', g.p(t, 0.3, 1.2) * (1 - g.p(t, 3.2, 4)), { sub: 'vì đôi khi lâu đài bị tấn công' });
      K.chip(g, 'máy ném đá khổng lồ', 960, 160, { size: 36, icon: '⚙️', alpha: win(t, CUE5[1] + 0.4, CUE5[2] + 3.0, 0.5), border: '#ffd27a' });
      K.pin(g, 'đối trọng', S.cw, 90, { alpha: win(t, 6.2, 9.4, 0.5), size: 32, border: '#b0c8ff', dx: -100 });
      K.pin(g, 'cánh tay ném', at(TB_P, [0, 6.4, -0.3]), 60, { alpha: win(t, 6.6, 9.4, 0.5), size: 32, border: '#ffcf7a', dx: 120 });
      K.chip(g, 'tường vẫn vững', 960, 780, { size: 38, icon: '🧱', alpha: win(t, CUE5[3], CUE5[4] - 0.2, 0.5), border: '#b8e08a' });
      K.chip(g, 'ngày nay: nơi bình yên cho cả gia đình', 960, 770, { size: 34, icon: '🌇', alpha: g.p(t, CUE5[4] + 0.4, CUE5[4] + 1.3), border: '#ffd27a' });
      K.pin(g, 'khách tham quan', S.tourists[2], 100, { alpha: g.p(t, CUE5[4] + 1.0, CUE5[4] + 1.8), size: 28 });
      if (t > 11.0 && t < 12.4) g.fx.glow(960, 450, 300, '#ffe2b0', 0.1 * Math.sin(Math.PI * seg(t, 11.0, 12.4)));
      K.motes(g, 'c10s02-siege', '#ffe2b0', 24, 0.25);
    }
  },
};
