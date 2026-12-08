/**
 * scenes/c10/s05.js — c10s05 "Điện" (khoảng 270 đến 150 năm trước), three.js (mode '3d').
 *
 * Role:      b1 a violet storm at night over hills (3D clouds, soft far-away lightning bolts), then a close-up: a red
 *            balloon rubbed on hair, the hair (3D strands) stands up and a tiny spark jumps; b2 "người ta kể rằng"
 *            Franklin's kite (hedged) with a big red do-not-try card, then a house with a lightning rod: a bolt hits the
 *            rod and a glowing path leads it safely into the ground; b3 Volta's pile built disc by disc (kẽm, vải tẩm nước
 *            muối, đồng; 18 pops), wires, a twitching needle, current as flowing lights, the real engraving card, modern
 *            batteries line up (V = vôn); b4 inventors, a bulb that flickers and fails twice before it glows steadily (the
 *            real Edison bulb photo card), a street that lights up window by window, candidate filaments (tre, chỉ...);
 *            b5 two rooms with a telephone (real cut-out photo), a voice zig-zags along the wire, wires spread over a city,
 *            a night globe full of lights; b6 "Tóm tắt" = the engine recap montage (js/core/recap.js, flying teaser lives there).
 * Inputs:    3D scene contract (js/core/three3d.js header); kit js/fx3d (K) + ./_lib.js (L); images pile (volta_pile),
 *            bulb (edison_bulb), phone (bell_telephone) bound in init via K.bindImages; CUE* = sentence start times from
 *            the narration mp3 lengths (content/narration/c10.json); DUR = beat lengths.
 * Outputs:   default export scene module.
 * Invariants: render3d/render pure functions of (b, t); render3d resets every property it animates and creates/disposes
 *            nothing; lightning flashes are soft (flash light + sky lift small, overlay alpha <= 0.12) and never faster
 *            than ~1 per second (photosensitivity); the do-not-try warning is always shown with Franklin; labels
 *            y <= ~850; sets far apart (STORM, CHILD, LAB, ROOM, STREET, PHONE, CITY, NGL), hidden unless in use.
 * Failure:   without WebGL the engine shows its friendly 2D frame; render() tolerates g.three = null.
 */
import * as K from '../../js/fx3d/index.js';
import * as L from './_lib.js';
import * as P from './_lib_a.js';

const { lerp, seg, sseg, win, step, clamp, TAU } = K;

const DUR = [17, 22, 22, 24, 20.5, 21];
const CUE1 = [0.3, 4.1, 9.8, 14.5];
const CUE2 = [0.3, 8.3, 10.0, 14.8];
const CUE3 = [0.3, 7.2, 9.7, 13.9, 19.7];
const CUE4 = [0.3, 6.1, 8.6, 15.9, 17.4];
const CUE5 = [0.3, 8.1, 11.4, 14.6];

const STORM = [0, 0, 0], CHILD = [300, 0, 0], LAB = [-300, 0, 0], ROOM = [0, 0, 300], STREET = [0, 0, -300], PHONE = [600, 0, 0], CITY = [-600, 0, 0], NGL = [0, 0, 600];
const at = (o, p) => ({ x: o[0] + p[0], y: o[1] + p[1], z: o[2] + p[2] });
const add3 = (o, k) => ({ p: [k.p[0] + o[0], k.p[1] + o[1], k.p[2] + o[2]], l: [k.l[0] + o[0], k.l[1] + o[1], k.l[2] + o[2]], f: k.f });

const bx = (T, w, h, d, m, x, y, z, parent) => {
  const mesh = new T.THREE.Mesh(new T.THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true;
  if (parent) parent.add(mesh);
  return mesh;
};
const cy = (T, rt, rb, h, sg, m, x, y, z, parent) => {
  const mesh = new T.THREE.Mesh(new T.THREE.CylinderGeometry(rt, rb, h, sg), m);
  mesh.position.set(x, y, z); mesh.castShadow = true;
  if (parent) parent.add(mesh);
  return mesh;
};

// ---------------------------------------------------------------------------------------
// landscape + lightning (pure)
// ---------------------------------------------------------------------------------------
const hfS = K.hillsHF([[-50, -30, 6, 26], [30, -50, 9, 30], [80, -20, 5, 22], [-10, -80, 12, 34]], { base: 0.6, noise: 12 });
const colS = K.groundRamp({ low: '#46647a', high: '#4a7a4a', hLow: 0.3, hHigh: 7 });
const HOUSE = [62, 6];                      // storm set: the house with a rod
const FRANK = [0, 4];                       // Franklin's shelter

// flash windows (never more than ~1 per second): [bolt index, start, end]
const FLASH_B1 = [[0, 0.9, 1.25], [1, 2.4, 2.75], [2, 3.8, 4.15], [0, 5.6, 5.9], [1, 8.0, 8.3]];
const FLASH_B2 = [[3, 2.6, 2.9], [4, 6.0, 6.3], [3, 11.4, 11.7]];
const STRIKE = [16.5, 16.9];
function flashAt(list, t) {
  for (const [i, a, b] of list) if (t >= a && t < b) return { i, k: Math.sin(Math.PI * (t - a) / (b - a)) };
  return null;
}

// ---------------------------------------------------------------------------------------
// builders
// ---------------------------------------------------------------------------------------
function boltCurve(T, rr, x0, y0, z0, x1, y1, z1, jag = 4, n = 14) {
  const { THREE } = T;
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const j = Math.sin(Math.PI * u) * jag;
    pts.push(new THREE.Vector3(lerp(x0, x1, u) + (i && i < n ? (rr() - 0.5) * 2 * j : 0), lerp(y0, y1, u), lerp(z0, z1, u) + (i && i < n ? (rr() - 0.5) * 1.2 * j : 0)));
  }
  return pts;
}
function makeBolt(T, G, rr, a, b, rad = 0.3) {
  const { THREE } = T;
  const main = boltCurve(T, rr, ...a, ...b);
  const path = new THREE.CurvePath();
  for (let i = 0; i < main.length - 1; i++) path.add(new THREE.LineCurve3(main[i], main[i + 1]));
  const grp = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: '#efe8ff', fog: false, transparent: true, opacity: 0.95 });
  grp.add(new THREE.Mesh(new THREE.TubeGeometry(path, 40, rad, 4, false), mat));
  for (let k = 0; k < 2; k++) {
    const s = main[4 + k * 4];
    const br = boltCurve(T, rr, s.x, s.y, s.z, s.x + (rr() - 0.5) * 22, s.y - 12 - rr() * 8, s.z, 2.4, 7);
    const p2 = new THREE.CurvePath(); for (let i = 0; i < br.length - 1; i++) p2.add(new THREE.LineCurve3(br[i], br[i + 1]));
    grp.add(new THREE.Mesh(new THREE.TubeGeometry(p2, 18, rad * 0.5, 4, false), mat));
  }
  const glow = T.glow('#cfc0ff', 36, 0.0); glow.position.set(b[0], b[1] + 4, b[2]); grp.add(glow);
  grp.userData = { mat, glow };
  grp.visible = false;
  G.add(grp);
  return grp;
}

function buildStorm(T, S, env) {
  const { THREE } = T;
  const G = new THREE.Group();
  G.position.set(STORM[0], 0, STORM[2]);
  G.add(K.terrain(T, { w: 280, d: 220, nx: T.quality < 0.75 ? 56 : 84, nz: T.quality < 0.75 ? 44 : 66, hf: hfS, col: colS, x: 20, z: -20 }));
  G.add(K.forest(T, { seed: 'c10s05-forest', n: Math.round(70 * (T.quality < 0.75 ? 0.6 : 1)), area: [-110, -90, 110, 12], hf: hfS, kinds: ['conifer', 'round'], h: [4, 8], color: '#2a4a3a', avoid: (x, z) => (Math.abs(x - FRANK[0]) < 16 && Math.abs(z - FRANK[1]) < 14) || (Math.abs(x - HOUSE[0]) < 8 && Math.abs(z - HOUSE[1]) < 8) || (x > -40 && x < 40 && z > 0) }));
  // clouds
  const rc = T.rng('c10s05-clouds');
  S.clouds = Array.from({ length: 22 }, (_, i) => {
    const s = K.texSprite(T, K.puffTex(T, 'c10s05-cloud', '120,100,170'), 46, 22, { opacity: 0.75, fog: false });
    s.position.set(-110 + rc() * 240, 34 + rc() * 12, -70 + rc() * 110); s.userData.base = [s.position.x, s.position.y];
    G.add(s); return s;
  });
  // bolts: three over the hills (b1), two far (b2), one strikes the lightning rod (b2)
  const rr = T.rng('c10s05-bolts');
  S.bolts = [
    makeBolt(T, G, rr, [-30, 36, -50], [-24, hfS(-24, -50) + 0.5, -50]),
    makeBolt(T, G, rr, [14, 36, -60], [8, hfS(8, -60) + 0.5, -60]),
    makeBolt(T, G, rr, [44, 36, -46], [50, hfS(50, -46) + 0.5, -46]),
    makeBolt(T, G, rr, [-60, 38, -70], [-66, hfS(-66, -70) + 0.5, -70]),
    makeBolt(T, G, rr, [90, 38, -60], [86, hfS(86, -60) + 0.5, -60]),
  ];
  const hy = hfS(HOUSE[0], HOUSE[1]);
  S.strikeBolt = makeBolt(T, G, rr, [HOUSE[0] - 3, 38, HOUSE[1] - 6], [HOUSE[0], hy + 9.0, HOUSE[1] + 0.2], 0.12);
  // a few houses with lit windows
  const hs = [[-40, 6], [-28, 16], [22, 14], [36, 6], [-52, 12]];
  S.winLights = [];
  hs.forEach(([x, z], i) => { const h = K.house(T, { roof: 'gable', wall: '#8a82a8', roofColor: '#4a3e5a' }); h.position.set(x, hfS(x, z), z); h.rotation.y = i * 0.5; G.add(h); const w = T.glow('#ffc070', 2.2, 0.8); w.position.set(x, hfS(x, z) + 1.0, z + 1.4); G.add(w); S.winLights.push(w); });
  // Franklin's shelter + kite
  const fy = hfS(FRANK[0], FRANK[1]);
  const woodD = K.mat(T, '#5a3e26');
  for (const [dx, dz] of [[-1.3, -1.0], [1.3, -1.0], [-1.3, 1.0], [1.3, 1.0]]) bx(T, 0.14, 2.6, 0.14, woodD, FRANK[0] + dx, fy + 1.3, FRANK[1] + dz, G);
  bx(T, 3.4, 0.16, 2.6, K.mat(T, '#6a4a30'), FRANK[0], fy + 2.7, FRANK[1], G);
  // Franklin (B): 18th-century coat, grey hair, one arm up to the kite (no portrait likeness)
  S.franklin = P.B(T, { height: 2.3, skin: P.SKIN[4], top: '#7a6a9a', robe: '#7a6a9a', belt: '#c8a870', hair: '#d0c8bc' });
  S.franklin.position.set(FRANK[0] - 0.2, fy, FRANK[1] + 0.3); S.franklin.rotation.y = 1.15; G.add(S.franklin);
  S.kite = new THREE.Group();
  const kt = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.4), new THREE.MeshStandardMaterial({ color: '#d85a3a', side: THREE.DoubleSide, roughness: 0.9, emissive: '#3a1008' }));
  kt.rotation.z = Math.PI / 4; kt.scale.set(1, 1, 1); S.kite.add(kt);
  for (let i = 0; i < 4; i++) { const bw = bx(T, 0.5, 0.18, 0.04, K.mat(T, i % 2 ? '#f0d890' : '#d85a3a'), -0.2 * i, -2.2 - i * 0.7, 0, S.kite); bw.rotation.z = 0.5 * (i % 2 ? 1 : -1); }
  G.add(S.kite);
  S.string = cy(T, 0.02, 0.02, 1, 4, K.mat(T, '#e8d8b0'), 0, 0, 0, G);
  S.key = bx(T, 0.18, 0.3, 0.06, K.mat(T, '#e0b040', { metal: 0.7, rough: 0.3 }), 0, 0, 0, G);
  S.keySpark = T.glow('#cfe0ff', 1.6, 0); G.add(S.keySpark);
  // the house with a lightning rod
  S.house = K.house(T, { roof: 'gable', w: 5.4, d: 4, h: 3.0, wall: '#9a8a88', roofColor: '#5a4a52' });
  S.house.position.set(HOUSE[0], hy, HOUSE[1]); G.add(S.house);
  const rod = cy(T, 0.05, 0.08, 3.2, 6, K.mat(T, '#c8c8d0', { metal: 0.8, rough: 0.3 }), HOUSE[0], hy + 7.0, HOUSE[1], G); void rod;
  for (const a of [0, 2.1, 4.2]) { const sp = cy(T, 0.0, 0.04, 0.5, 5, K.mat(T, '#e8e8f0', { metal: 0.8, rough: 0.3 }), HOUSE[0] + Math.cos(a) * 0.18, hy + 8.7, HOUSE[1] + Math.sin(a) * 0.18, G); sp.rotation.set(Math.sin(a) * 0.3, 0, Math.cos(a) * 0.3); }
  S.winHouse = T.glow('#ffc070', 2.6, 0.8); S.winHouse.position.set(HOUSE[0], hy + 1.4, HOUSE[1] + 2.2); G.add(S.winHouse);
  S.path = L.route(T, [[HOUSE[0], hy + 8.8, HOUSE[1]], [HOUSE[0] + 0.0, hy + 5.6, HOUSE[1] + 0.0], [HOUSE[0] + 2.9, hy + 4.2, HOUSE[1] + 2.2], [HOUSE[0] + 3.0, hy + 1.0, HOUSE[1] + 2.4], [HOUSE[0] + 3.0, hy - 0.3, HOUSE[1] + 2.4], [HOUSE[0] + 4.2, hy - 0.5, HOUSE[1] + 2.9]], { color: '#ffe6a0', glow: '#fff0b0', radius: 0.09, segs: 90, headSize: 1.8, fog: false });
  G.add(S.path, S.path.userData.head);
  S.ground = T.glow('#ffe6a0', 4.6, 0); S.ground.position.set(HOUSE[0] + 4.2, hy - 0.2, HOUSE[1] + 2.9); G.add(S.ground);
  S.rodLabelAnchor = new THREE.Object3D(); S.rodLabelAnchor.position.set(HOUSE[0], hy + 9.0, HOUSE[1]); G.add(S.rodLabelAnchor);
  S.flashLight = new THREE.PointLight('#c8b8ff', 0, 240, 1.2); S.flashLight.position.set(0, 40, -40); G.add(S.flashLight);
  S.stormLamp = new THREE.PointLight('#9a8aff', 14, 80, 1.5); S.stormLamp.position.set(10, 22, 30); G.add(S.stormLamp);
  S.hy = hy; S.fy = fy;
  S.v1 = new THREE.Vector3(); S.v2 = new THREE.Vector3(); S.up = new THREE.Vector3(0, 1, 0);
  S.m4 = new THREE.Matrix4(); S.q4 = new THREE.Quaternion(); S.s3 = new THREE.Vector3(1, 1, 1);
  return G;
}

// hair strands: base points on the upper head hemisphere
function buildChild(T, S) {
  const { THREE } = T;
  const G = new THREE.Group();
  G.position.set(CHILD[0], 0, CHILD[2]);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.MeshStandardMaterial({ color: '#7a5a78', roughness: 1 })); wall.position.set(0, 10, 10); wall.rotation.y = Math.PI; G.add(wall);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.MeshStandardMaterial({ color: '#5a4458', roughness: 1 })); floor.rotation.x = -Math.PI / 2; G.add(floor);
  const skin = K.mat(T, '#d8b08a', { flat: false });
  const head = new THREE.Mesh(new THREE.SphereGeometry(2.0, 24, 18), skin); head.position.set(0, 4.6, 0); head.castShadow = true; G.add(head);
  const neck = cy(T, 0.7, 0.8, 1.4, 12, skin, 0, 2.5, 0, G); void neck;
  bx(T, 5.4, 2.2, 2.6, K.mat(T, '#3a6aa8', { flat: false }), 0, 0.9, 0, G);
  const N = T.quality < 0.75 ? 90 : 160;
  S.hairBase = [];
  const rr = T.rng('c10s05-hair');
  for (let i = 0; i < N; i++) {
    const a = rr() * TAU, b = Math.acos(1 - rr() * 0.92);   // polar angle from the top (0..~70 deg)
    const nx = Math.sin(b) * Math.cos(a), ny = Math.cos(b), nz = Math.sin(b) * Math.sin(a);
    // lying direction: along the surface, downward (tangent pointing away from the top)
    let tx = Math.cos(b) * Math.cos(a), ty = -Math.sin(b), tz = Math.cos(b) * Math.sin(a);
    const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
    S.hairBase.push([nx, ny, nz, tx, ty, tz, 0.9 + rr() * 0.5, rr()]);
  }
  S.hair = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.03, 0.02, 1, 4), new THREE.MeshStandardMaterial({ color: '#4a2e1c', roughness: 0.8 }), N);
  S.hair.frustumCulled = false;
  G.add(S.hair);
  S.balloon = new THREE.Group();
  const bal = new THREE.Mesh(new THREE.SphereGeometry(1.5, 20, 16), new THREE.MeshStandardMaterial({ color: '#e0383a', roughness: 0.3, metalness: 0.1, emissive: '#3a0808' })); bal.scale.set(1, 1.15, 1); S.balloon.add(bal);
  const knot = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.32, 8), K.mat(T, '#b02a2c')); knot.position.y = -1.75; knot.rotation.x = Math.PI; S.balloon.add(knot);
  const strg = bx(T, 0.02, 2.0, 0.02, K.mat(T, '#e8d8b0'), 0, -2.8, 0, S.balloon); void strg;
  G.add(S.balloon);
  S.sparkC = T.glow('#e8f0ff', 2.8, 0); G.add(S.sparkC);
  S.sparkRays = Array.from({ length: 3 }, () => { const s = bx(T, 0.06, 0.8, 0.06, new THREE.MeshBasicMaterial({ color: '#f4f8ff' }), 0, 0, 0, G); s.castShadow = false; return s; });
  S.cLamp = new THREE.PointLight('#ffd0a0', 30, 40, 1.4); S.cLamp.position.set(-3, 9, -12); G.add(S.cLamp);
  return G;
}

function buildLab(T, S, env) {
  const { THREE } = T;
  const G = new THREE.Group();
  G.position.set(LAB[0], 0, LAB[2]);
  const wtex = T.canvasTexture(256, 256, (c) => { c.fillStyle = '#4a2e1a'; c.fillRect(0, 0, 256, 256); c.strokeStyle = 'rgba(30,16,6,0.3)'; for (let i = 0; i < 30; i++) { c.beginPath(); c.moveTo(0, i * 8.5); c.lineTo(256, i * 8.5 + 3); c.stroke(); } });
  wtex.wrapS = wtex.wrapT = THREE.RepeatWrapping; wtex.repeat.set(8, 5);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(80, 50), new THREE.MeshStandardMaterial({ map: wtex, roughness: 0.9 })); top.rotation.x = -Math.PI / 2; top.receiveShadow = true; G.add(top);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(80, 24), new THREE.MeshStandardMaterial({ color: '#2a2030', roughness: 1 })); back.position.set(0, 12, -10); G.add(back);
  bx(T, 4.2, 0.5, 4.2, K.mat(T, '#7a5530'), -8, 0.25, 0, G);
  const zinc = new THREE.MeshStandardMaterial({ color: '#c8ccd4', metalness: 0.85, roughness: 0.35, envMap: env });
  const copper = new THREE.MeshStandardMaterial({ color: '#c8783a', metalness: 0.85, roughness: 0.3, envMap: env });
  const cloth = new THREE.MeshStandardMaterial({ color: '#dce8f0', roughness: 0.95, emissive: '#1a2a3a' });
  S.discs = [];
  let y = 0.5;
  for (let i = 0; i < 18; i++) {
    const kind = i % 3, th = kind === 1 ? 0.2 : 0.14;
    const d = cy(T, 1.5, 1.5, th, 28, kind === 0 ? zinc : kind === 1 ? cloth : copper, -8, y + th / 2, 0, G);
    S.discs.push(d); y += th;
  }
  S.pileTop = y;
  // the galvanometer + wires
  bx(T, 3.2, 0.4, 3.2, K.mat(T, '#5a3e26'), 2.4, 0.2, 1.0, G);
  const dial = cy(T, 1.3, 1.3, 0.3, 24, K.mat(T, '#e8e0cc'), 2.4, 0.55, 1.0, G); void dial;
  S.gal = new THREE.Group(); S.gal.position.set(2.4, 0.78, 1.0);
  bx(T, 0.1, 0.06, 2.0, new THREE.MeshStandardMaterial({ color: '#d8322a', emissive: '#4a0c08' }), 0, 0, 0, S.gal); G.add(S.gal);
  S.wire1 = L.route(T, [[-8, S.pileTop + 0.1, 0], [-6, S.pileTop + 1.6, 0.4], [-1, S.pileTop + 1.4, 1.2], [2.4, 1.0, 1.0]], { color: '#e8a050', glow: '#ffd890', radius: 0.07, segs: 60, headSize: 1.4, fog: true });
  S.wire2 = L.route(T, [[-8, 0.5, 0], [-6.4, 0.5, 2.4], [-1, 0.45, 2.6], [2.4, 0.9, 1.0]], { color: '#e8a050', glow: '#ffd890', radius: 0.07, segs: 60, headSize: 1.4, fog: true });
  G.add(S.wire1, S.wire1.userData.head, S.wire2, S.wire2.userData.head);
  S.flow = Array.from({ length: 12 }, () => { const s = T.glow('#ffe08a', 0.9, 0.9); G.add(s); return s; });
  S.galGlow = T.glow('#ffe08a', 4.0, 0); S.galGlow.position.set(2.4, 1.0, 1.0); G.add(S.galGlow);
  S.pileCard = K.photoCard3d(T, S, 'pile', { width: 2.6, caption: 'ảnh thật · bản khắc', anchor: 'bottom' });
  S.pileCard.position.set(-12.4, 0, 2.2); G.add(S.pileCard);
  // modern batteries
  S.batts = new THREE.Group();
  const aa = (x, col) => { const g = new THREE.Group(); const b = cy(T, 0.5, 0.5, 2.0, 18, new THREE.MeshStandardMaterial({ color: col, metalness: 0.5, roughness: 0.4 }), 0, 1.0, 0, g); void b; const cap = cy(T, 0.22, 0.22, 0.2, 10, zinc, 0, 2.1, 0, g); void cap; const band = cy(T, 0.52, 0.52, 0.4, 18, K.mat(T, '#f0e8d0'), 0, 1.0, 0, g); void band; g.position.set(x, 0, 0); return g; };
  S.aa = [aa(0, '#3a6aa8'), aa(1.4, '#d8a030'), aa(2.8, '#3a8a5a')]; S.aa.forEach((g) => S.batts.add(g));
  S.phoneB = new THREE.Group();
  bx(T, 2.0, 3.2, 0.3, new THREE.MeshStandardMaterial({ color: '#2a2e3a', metalness: 0.6, roughness: 0.4 }), 0, 1.7, 0, S.phoneB);
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.0), new THREE.MeshBasicMaterial({ color: '#7ad0ff' })); pl.position.set(0, 1.9, 0.16); S.phoneB.add(pl);
  S.phoneB.position.set(6.4, 0.0, 0); S.batts.add(S.phoneB);
  S.tablet = new THREE.Group();
  bx(T, 4.6, 3.2, 0.25, new THREE.MeshStandardMaterial({ color: '#1c1c22', metalness: 0.6, roughness: 0.4 }), 0, 1.7, 0, S.tablet);
  const sc = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.8), new THREE.MeshBasicMaterial({ color: '#9ad8ff' })); sc.position.set(0, 1.7, 0.14); S.tablet.add(sc);
  S.tablet.position.set(11.2, 0, 0); S.batts.add(S.tablet);
  S.batts.position.set(4.6, 0.2, 5.0); G.add(S.batts);
  S.lLamp = new THREE.PointLight('#ffd0a0', 30, 50, 1.4); S.lLamp.position.set(0, 10, 12); G.add(S.lLamp);
  return G;
}

function bulbModel(T, env) {
  const { THREE } = T;
  const g = new THREE.Group();
  const glass = new THREE.Mesh(new THREE.SphereGeometry(1.5, 24, 18), new THREE.MeshStandardMaterial({ color: '#fff4d8', transparent: true, opacity: 0.35, roughness: 0.1, emissive: '#ffd070', emissiveIntensity: 0 }));
  glass.position.y = 2.2; g.add(glass);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.0, 1.2, 16), new THREE.MeshStandardMaterial({ color: '#d8d8e0', metalness: 0.85, roughness: 0.3, envMap: env })); neck.position.y = 0.6; g.add(neck);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.4, 0.8, 16), new THREE.MeshStandardMaterial({ color: '#6a4a30', roughness: 0.7 })); base.position.y = -0.4; g.add(base);
  const fil = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.035, 6, 14, Math.PI * 1.4), new THREE.MeshStandardMaterial({ color: '#ffe0a0', emissive: '#ff9a30', emissiveIntensity: 0 })); fil.position.y = 2.3; g.add(fil);
  const glow = T.glow('#ffd070', 12, 0.0); glow.position.y = 2.2; g.add(glow);
  g.userData = { glass, fil, glow };
  return g;
}

function buildRoom(T, S, env) {
  const { THREE } = T;
  const G = new THREE.Group();
  G.position.set(ROOM[0], 0, ROOM[2]);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(70, 40), new THREE.MeshStandardMaterial({ color: '#8a7a74', roughness: 0.95 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; G.add(floor);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(70, 24), new THREE.MeshStandardMaterial({ color: '#6a5a82', roughness: 1 })); wall.position.set(0, 12, -9); G.add(wall);
  bx(T, 9, 0.4, 4, K.mat(T, '#6a4a30'), 0, 3.0, 0, G);
  for (const x of [-4, 4]) bx(T, 0.4, 3, 3.4, K.mat(T, '#5a3e26'), x, 1.5, 0, G);
  S.bulb = bulbModel(T, env); S.bulb.position.set(0, 3.2, 0); G.add(S.bulb);
  S.bulbLight = new THREE.PointLight('#ffd890', 0, 60, 1.3); S.bulbLight.position.set(0, 6.4, 3); G.add(S.bulbLight);
  // the inventors (B, long frock coats), turned towards the bulb on the bench (seen from the side / behind)
  const COAT = [['#5a5a7a', '#d0c8bc'], ['#6a4a3a', '#3a2616'], ['#3a5a6a', '#2a1a10'], ['#5a4a5a', '#14100c']];
  S.inv = ['Davy', 'Swan', 'Edison', '… và nhiều người khác'].map((n, i) => {
    const c = P.B(T, { height: 2.6, skin: P.SKIN[(i * 2 + 4) % 6], top: COAT[i][0], robe: COAT[i][0], belt: '#1a1618', hair: COAT[i][1] });
    const x = -8.4 + i * 2.8, z = 3.4 + (i % 2) * 0.8;
    P.put(c, null, x, 0, z, Math.atan2(-x * 0.8, -z - 1.0));
    G.add(c); return c;
  });
  S.invBlobs = S.inv.map((c) => { const bl = P.blobFor(T, G, 0.8, 0.4); bl.position.set(c.position.x, 0.02, c.position.z); return bl; });
  S.edCard = K.photoCard3d(T, S, 'bulb', { width: 3.4, caption: 'ảnh thật · bóng đèn Edison 1879', anchor: 'bottom' });
  S.edCard.position.set(8.0, 0, 1.6); G.add(S.edCard);
  // filament candidates (bamboo, thread, paper strip)
  S.bamboo = new THREE.Group();
  for (let i = 0; i < 4; i++) { const seg2 = cy(T, 0.22, 0.24, 1.2, 10, K.mat(T, '#7aa84a'), 0, 0.6 + i * 1.25, 0, S.bamboo); const node = cy(T, 0.28, 0.28, 0.1, 10, K.mat(T, '#4a6a2a'), 0, 1.2 + i * 1.25, 0, S.bamboo); void seg2; void node; }
  S.bamboo.position.set(-8, 3.2, -1.5); S.bamboo.scale.setScalar(0.7); G.add(S.bamboo);
  S.spool = cy(T, 0.7, 0.7, 1.1, 14, K.mat(T, '#e8d8b0'), -5.2, 3.8, 0.5, G);
  S.strip = bx(T, 0.2, 2.0, 0.04, K.mat(T, '#1c1c20'), -3.0, 4.2, 0.5, G);
  S.roomGlowFill = new THREE.PointLight('#8a7ab0', 8, 60, 1.4); S.roomGlowFill.position.set(0, 10, 14); G.add(S.roomGlowFill);
  return G;
}

function buildStreet(T, S) {
  const { THREE } = T;
  const G = new THREE.Group();
  G.position.set(STREET[0], 0, STREET[2]);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 60), new THREE.MeshStandardMaterial({ color: '#3a3a42', roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; G.add(floor);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(200, 8), new THREE.MeshStandardMaterial({ color: '#5a5650', roughness: 1 })); road.rotation.x = -Math.PI / 2; road.position.y = 0.02; G.add(road);
  // a far backdrop closes the end of the street (distant roofs and lit windows)
  const bdTex = T.canvasTexture(1024, 256, (c) => {
    const gr = c.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#2c3874'); gr.addColorStop(1, '#4a5a94'); c.fillStyle = gr; c.fillRect(0, 0, 1024, 256);
    const r = T.rng('c10s05-backdrop');
    for (let i = 0; i < 26; i++) { const x = r() * 1000, w = 30 + r() * 60, h = 40 + r() * 90; c.fillStyle = `rgb(${50 + Math.floor(r() * 24)},${56 + Math.floor(r() * 24)},${96 + Math.floor(r() * 30)})`; c.fillRect(x, 256 - h, w, h); c.beginPath(); c.moveTo(x - 4, 256 - h); c.lineTo(x + w / 2, 256 - h - 22); c.lineTo(x + w + 4, 256 - h); c.fill(); for (let k = 0; k < 6; k++) if (r() < 0.7) { c.fillStyle = '#ffd890'; c.fillRect(x + 6 + (k % 3) * (w / 3.4), 256 - h + 10 + Math.floor(k / 3) * 22, 6, 9); } }
  });
  const bd = new THREE.Mesh(new THREE.PlaneGeometry(220, 55), new THREE.MeshBasicMaterial({ map: bdTex, fog: false })); bd.position.set(80, 20, 0); bd.rotation.y = -Math.PI / 2; G.add(bd);
  const wallM = [K.mat(T, '#7a5a48'), K.mat(T, '#6a5a6a'), K.mat(T, '#5a6a68'), K.mat(T, '#7a6a48')];
  const winG = new THREE.PlaneGeometry(0.9, 1.3);
  S.windows = new THREE.InstancedMesh(winG, new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide }), 128);
  const m4 = new THREE.Matrix4(); let wi = 0;
  S.winPos = [];
  for (const side of [-1, 1]) for (let i = 0; i < 9; i++) {
    const x = -48 + i * 11.5, z = side * 11, w = 9, d = 7, h = 7 + (i % 3) * 1.6;
    const b = bx(T, w, h, d, wallM[(i + (side > 0 ? 1 : 0)) % 4], x, h / 2, z + side * 2, G); void b;
    const rf = new THREE.Mesh(new THREE.ConeGeometry(w * 0.78, 2.6, 4), K.mat(T, '#3a2a30')); rf.rotation.y = Math.PI / 4; rf.position.set(x, h + 1.3, z + side * 2); G.add(rf);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) {
      m4.makeTranslation(x - 2.6 + c * 2.6, 2.2 + r * 2.8, z - side * 1.55 + side * 2 + (side > 0 ? 0 : 0));
      if (side > 0) m4.makeTranslation(x - 2.6 + c * 2.6, 2.2 + r * 2.8, z + side * 2 - 3.52); else m4.makeTranslation(x - 2.6 + c * 2.6, 2.2 + r * 2.8, z + side * 2 + 3.52);
      S.windows.setMatrixAt(wi, m4); S.winPos.push([i, side, r * 3 + c, x - 2.6 + c * 2.6]); wi++;
    }
  }
  S.windows.count = wi; G.add(S.windows);
  S.winOrder = S.winPos.map((p, i) => [i, p[3] + (p[1] > 0 ? 3 : 0) + (p[2] % 3) * 0.5 + 60]).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
  S.winRank = new Array(wi); S.winOrder.forEach((idx, rank) => { S.winRank[idx] = rank; });
  S.col0 = new THREE.Color('#10121a'); S.col1 = new THREE.Color('#ffd27a'); S.colT = new THREE.Color();
  S.lampsS = [];
  for (let i = 0; i < 12; i++) {
    const x = -50 + i * 9.2, z = (i % 2 ? 4.6 : -4.6);
    cy(T, 0.1, 0.12, 4.4, 6, K.mat(T, '#2a2a30'), x, 2.2, z, G);
    const l = T.glow('#ffc070', 4.4, 0.0); l.position.set(x, 4.6, z); G.add(l); S.lampsS.push(l);
  }
  S.sLight = new THREE.PointLight('#8a7ab0', 10, 120, 1.4); S.sLight.position.set(0, 14, 8); G.add(S.sLight);
  return G;
}

function buildPhone(T, S, env) {
  const { THREE } = T;
  const G = new THREE.Group();
  G.position.set(PHONE[0], 0, PHONE[2]);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(70, 30), new THREE.MeshStandardMaterial({ color: '#4a3a2c', roughness: 0.95 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; G.add(floor);
  const wallL = new THREE.Mesh(new THREE.PlaneGeometry(22, 12), new THREE.MeshStandardMaterial({ color: '#4a3a52', roughness: 1 })); wallL.position.set(-11.5, 6, -7); G.add(wallL);
  const wallR = new THREE.Mesh(new THREE.PlaneGeometry(22, 12), new THREE.MeshStandardMaterial({ color: '#3a4a5a', roughness: 1 })); wallR.position.set(11.5, 6, -7); G.add(wallR);
  bx(T, 0.5, 12, 8, K.mat(T, '#8a7a9a'), 0, 6, -3.0, G);
  for (const x of [-12, 12]) { bx(T, 6, 0.3, 3, K.mat(T, '#7a5530'), x, 2.6, -1, G); for (const dx of [-2.6, 2.6]) bx(T, 0.25, 2.6, 2.6, K.mat(T, '#5a3e26'), x + dx, 1.3, -1, G); }
  S.ph1 = K.cutout(T, S, 'phone', { length: 3.2, shadow: 0.5, lit: false }); S.ph1.position.set(-12, 2.75, -0.6); G.add(S.ph1);
  S.ph2 = K.cutout(T, S, 'phone', { length: 3.2, shadow: 0.5, lit: false }); S.ph2.position.set(12, 2.75, -0.6); G.add(S.ph2);
  // Bell and Watson (B, 4.3 m so the desks (2.6 m) reach the waist, review M8): 1870s dark coats; each stands by his own telephone and holds a hand to the ear (no portrait likeness)
  S.bell = P.B(T, { height: 4.3, skin: P.SKIN[4], top: '#5a6aa0', robe: '#5a6aa0', belt: '#d8c8a0', hair: '#2a1a10' });
  S.bell.position.set(-8.6, 0, 1.2); S.bell.rotation.y = -Math.PI / 2 + 0.25; G.add(S.bell);
  S.watson = P.B(T, { height: 4.3, skin: P.SKIN[2], top: '#9a7a52', robe: '#9a7a52', belt: '#e8dcc0', hair: '#3a2616' });
  S.watson.position.set(8.6, 0, 1.2); S.watson.rotation.y = Math.PI / 2 - 0.25; G.add(S.watson);
  S.pw = L.route(T, [[-10.8, 3.3, -0.6], [-8, 7.2, -3], [-3, 8.6, -4], [0, 8.6, -4], [3, 8.4, -4], [8, 7.0, -3], [10.8, 3.3, -0.6]], { color: '#c8a070', glow: '#ffe08a', radius: 0.07, segs: 100, headSize: 1.4, fog: true });
  G.add(S.pw, S.pw.userData.head);
  S.pulses = Array.from({ length: 6 }, () => { const s = T.glow('#ffe08a', 1.2, 0.9); G.add(s); return s; });
  S.rings = Array.from({ length: 3 }, () => { const r = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.6, 24), new THREE.MeshBasicMaterial({ color: '#ffe8a8', transparent: true, opacity: 0.6, side: THREE.DoubleSide })); G.add(r); return r; });
  S.pLamp = new THREE.PointLight('#ffd0a0', 30, 60, 1.4); S.pLamp.position.set(0, 10, 12); G.add(S.pLamp);
  return G;
}

function buildCity(T, S) {
  const { THREE } = T;
  const G = new THREE.Group();
  G.position.set(CITY[0], 0, CITY[2]);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(240, 160), new THREE.MeshStandardMaterial({ color: '#2e3038', roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; G.add(floor);
  const rc = T.rng('c10s05-city');
  const wallM = [K.mat(T, '#7a5a48'), K.mat(T, '#6a5a6a'), K.mat(T, '#5a6a68'), K.mat(T, '#7a6a48')];
  const winG = new THREE.PlaneGeometry(0.9, 1.2);
  S.cWindows = new THREE.InstancedMesh(winG, new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide }), 200);
  const m4 = new THREE.Matrix4(); let wi = 0;
  S.cWinX = [];
  for (let gx = -4; gx <= 4; gx++) for (let gz = -3; gz <= 1; gz++) {
    if (Math.abs(gx) % 2 === 0 && gz === -1) continue;
    const x = gx * 12 + (rc() - 0.5) * 3, z = gz * 12 + (rc() - 0.5) * 3, h = 6 + rc() * 9;
    bx(T, 7 + rc() * 2, h, 6, wallM[Math.floor(rc() * 4)], x, h / 2, z, G);
    const rf = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.4, 4), K.mat(T, '#3a2a30')); rf.rotation.y = Math.PI / 4; rf.position.set(x, h + 1.2, z); G.add(rf);
    for (let c = 0; c < 2; c++) for (let r = 0; r < Math.min(3, Math.floor(h / 3.2)); r++) { if (wi >= 200) break; m4.makeTranslation(x - 1.6 + c * 3.2, 2.0 + r * 3.0, z + 3.02); S.cWindows.setMatrixAt(wi, m4); S.cWinX.push(x); wi++; }
  }
  S.cWindows.count = wi; G.add(S.cWindows);
  // poles + wires (draw themselves)
  S.poles = [];
  for (let i = 0; i < 9; i++) { const p = cy(T, 0.14, 0.2, 8, 6, K.mat(T, '#4a3a2a'), -48 + i * 12, 4, 7, G); bx(T, 2.6, 0.16, 0.16, K.mat(T, '#4a3a2a'), -48 + i * 12, 7.6, 7, G); S.poles.push(p); }
  S.wires = [0, 1, 2].map((k) => {
    const pts = [];
    for (let i = 0; i <= 8; i++) { const x = -48 + i * 12; pts.push([x, 7.5 - (i % 1 === 0 ? 0 : 0), 7 + (k - 1) * 0.9]); if (i < 8) pts.push([x + 6, 6.5, 7 + (k - 1) * 0.9]); }
    const R = L.route(T, pts.map((p, i) => [p[0], p[1] + (k - 1) * 0.0, p[2]]), { color: '#e8d8b0', glow: '#ffe08a', radius: 0.12, segs: 130, headSize: 2.2, fog: true });
    G.add(R, R.userData.head); return R;
  });
  S.cityLamps = Array.from({ length: 14 }, (_, i) => { const l = T.glow('#ffc070', 4.4, 0.0); l.position.set(-50 + i * 7.6, 4.2, 7.8); G.add(l); return l; });
  S.cLight = new THREE.PointLight('#8a7ab0', 12, 140, 1.4); S.cLight.position.set(0, 20, 30); G.add(S.cLight);
  S.cm4 = m4; S.ccol0 = new THREE.Color('#10121a'); S.ccol1 = new THREE.Color('#ffd27a'); S.cct = new THREE.Color();
  return G;
}

function buildNightGlobe(T, S) {
  const { THREE } = T;
  const G = new THREE.Group();
  G.position.set(NGL[0], 0, NGL[2]);
  const R = 6;
  const tw = T.quality < 0.75 ? 1024 : 2048;
  const base = T.canvasTexture(tw, tw / 2, (c) => L.paintWorld(c, tw, tw / 2, { ocean: ['#1a3466', '#0c1c40'], land: '#2e5c48', ink: '#16301e', grid: 0.08 }));
  const lights = T.canvasTexture(tw, tw / 2, (c) => {
    c.fillStyle = '#000000'; c.fillRect(0, 0, tw, tw / 2);
    const mp = (lo, la) => [((lo + 180) / 360) * tw, ((90 - la) / 180) * (tw / 2)];
    c.globalCompositeOperation = 'lighter';
    const rr = T.rng('c10s05-lights');
    const dots = [...L.CITY_LIGHTS];
    for (let i = 0; i < 520; i++) { const d = L.CITY_LIGHTS[Math.floor(rr() * L.CITY_LIGHTS.length)]; dots.push([d[0] + (rr() - 0.5) * 22, d[1] + (rr() - 0.5) * 14, 0.35 + rr() * 0.5]); }
    for (const [lo, la, s] of dots) { const [x, y] = mp(lo, la); const rd = (tw / 170) * s; const g2 = c.createRadialGradient(x, y, 0, x, y, rd); g2.addColorStop(0, 'rgba(255,224,150,1)'); g2.addColorStop(1, 'rgba(255,160,50,0)'); c.fillStyle = g2; c.fillRect(x - rd, y - rd, rd * 2, rd * 2); }
  });
  S.nGlobe = new THREE.Mesh(new THREE.SphereGeometry(R, 64, 40), new THREE.MeshStandardMaterial({ map: base, roughness: 0.9, emissive: '#ffffff', emissiveMap: lights, emissiveIntensity: 1.0 }));
  G.add(S.nGlobe);
  S.nGlow = T.glow('#7fa0ff', R * 3.0, 0.3); G.add(S.nGlow);
  S.nLight = new THREE.PointLight('#8aa0ff', 10, 80, 1.4); S.nLight.position.set(10, 8, 14); G.add(S.nLight);
  return G;
}

// ---------------------------------------------------------------------------------------
// camera + palettes
// ---------------------------------------------------------------------------------------
const PAL = {};
function camFor(b, t) {
  if (b < 0) return K.camAt([{ t: 0, p: [-10, 6, 34], l: [4, 14, -50], f: 50 }, { t: 12, p: [-6, 6.4, 30], l: [6, 14, -50], f: 50 }], t);
  if (b === 0) {
    if (t < CUE1[2]) return K.camAt([{ t: 0, p: [-10, 6, 34], l: [0, 16, -50], f: 52 }, { t: 5, p: [-2, 6.4, 30], l: [-8, 14, -50], f: 52 }, { t: 9.8, p: [6, 7, 28], l: [14, 14, -50], f: 52 }], t);
    return add3(CHILD, K.camAt([{ t: 9.8, p: [-9, 7, -12], l: [0, 4.8, 0], f: 42 }, { t: 14, p: [-7, 6.6, -11], l: [0.5, 5.2, 0], f: 42 }, { t: DUR[0], p: [-6, 6.8, -11.5], l: [0.8, 5.6, 0], f: 42 }], t));
  }
  if (b === 1) {
    if (t < CUE2[3]) return K.camAt([{ t: 0, p: [-18, 5.5, 26], l: [4, 8, -2], f: 54 }, { t: 6, p: [-14, 5, 24], l: [4, 8.5, -2], f: 54 }, { t: 14.4, p: [-12, 5, 24], l: [4, 8, -2], f: 54 }], t);
    return K.camAt([{ t: CUE2[3], p: [22, 8, 24], l: [48, 6, 0], f: 50 }, { t: 16.2, p: [48, 9, 26], l: [HOUSE[0], 6.6, HOUSE[1]], f: 46 }, { t: DUR[1], p: [52, 8, 24], l: [HOUSE[0] + 2, 5, HOUSE[1]], f: 46 }], t);
  }
  if (b === 2) {
    return add3(LAB, K.camAt([
      { t: 0, p: [-14, 5, 12], l: [-8, 2.4, 0], f: 42 }, { t: 6.4, p: [-13, 6, 13], l: [-8, 3.2, 0], f: 42 }, { t: 8.0, p: [-5, 5, 14], l: [-3, 2.2, 1], f: 44 }, { t: 13.0, p: [-1, 5, 14], l: [-3, 2.2, 1], f: 44 },
      { t: 14.6, p: [6, 4.4, 17], l: [8, 1.8, 4.5], f: 42 }, { t: DUR[2], p: [7, 4.4, 17], l: [9, 1.8, 4.5], f: 42 },
    ], t));
  }
  if (b === 3) {
    if (t < 11.0 || t >= 15.6) return add3(ROOM, K.camAt([{ t: 0, p: [-4, 3.2, 15], l: [-3, 3.0, 0], f: 46 }, { t: 8.6, p: [-1, 3.4, 14], l: [0, 3.6, 0], f: 44 }, { t: 11, p: [1, 3.4, 14], l: [0, 3.6, 0], f: 44 }, { t: 15.6, p: [-2, 3.4, 14], l: [-4, 3.4, 0], f: 46 }, { t: DUR[3], p: [-3, 3.6, 14], l: [-5, 3.4, 0], f: 46 }], t));
    return add3(STREET, K.camAt([{ t: 11, p: [-52, 4.6, 0.5], l: [-20, 3.4, 0], f: 48 }, { t: 15.6, p: [8, 4.6, 0.5], l: [40, 3.4, 0], f: 48 }], t));
  }
  if (b === 4) {
    if (t < 11.4) return add3(PHONE, K.camAt([{ t: 0, p: [-14, 6, 22], l: [-12, 3.4, 0], f: 46 }, { t: 8.1, p: [-2, 6, 24], l: [0, 4.4, 0], f: 50 }, { t: 11.4, p: [4, 6, 24], l: [4, 4.4, 0], f: 50 }], t));
    if (t < 14.6) return add3(CITY, K.camAt([{ t: 11.4, p: [-52, 24, 48], l: [-6, 3, -6], f: 46 }, { t: 14.6, p: [40, 26, 50], l: [4, 3, -6], f: 46 }], t));
    return add3(NGL, K.camAt([{ t: 14.6, p: [-6, 6, 22], l: [0, 0, 0], f: 40 }, { t: DUR[4], p: [10, 7, 20], l: [0, 0, 0], f: 42 }], t));
  }
  return { p: [0, 1, 1], l: [0, 0, 0], f: 40 };
}

const setOf = (b, t) => {
  if (b < 0) return 'storm';
  if (b === 0) return t < CUE1[2] ? 'storm' : 'child';
  if (b === 1) return 'storm';
  if (b === 2) return 'lab';
  if (b === 3) return t >= 11.0 && t < 15.6 ? 'street' : 'room';
  if (b === 4) return t < 11.4 ? 'phone' : t < 14.6 ? 'city' : 'ngl';
  return 'storm';
};

function palFor(T, b, t) {
  const s = setOf(b, t);
  if (s === 'storm') return PAL.storm;
  if (s === 'child') return PAL.room;
  if (s === 'lab') return PAL.lab;
  if (s === 'room') return b === 3 && t >= CUE4[2] ? K.mixAtmo(T, PAL.dark, PAL.lit, K.sseg(t, 8.4, 9.4)) : PAL.dark;
  if (s === 'street') return PAL.night;
  if (s === 'phone') return PAL.lab;
  if (s === 'city') return PAL.night;
  return PAL.space;
}

export default {
  id: 'c10s05',
  mode: '3d',
  images: { pile: 'c10/volta_pile', bulb: 'c10/edison_bulb', phone: 'c10/bell_telephone' },
  ambient: { name: 'wind', vol: 0.2 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Xem tia chớp xẹt ngang trời', hotspot: { x: 1180, y: 330 },
      sfx: [{ at: 0.5, name: 'rumble', opts: { dur: 2, vol: 0.4 } }, { at: 1.0, name: 'boom', opts: { vol: 0.3 } }, { at: 2.5, name: 'boom', opts: { vol: 0.28, pitch: 1.1 } }, { at: 3.9, name: 'boom', opts: { vol: 0.32, pitch: 0.9 } }, { at: 6.5, name: 'sparkle', opts: { vol: 0.35 } }, { at: 8.3, name: 'sparkle', opts: { vol: 0.35 } }, { at: 10.7, name: 'sparkle', opts: { vol: 0.35 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Xem ông Franklin thả diều trong giông', hotspot: { x: 1500, y: 650 },
      sfx: [{ at: 0.3, name: 'wind', opts: { dur: 5, vol: 0.3 } }, { at: 2.4, name: 'rumble', opts: { dur: 2, vol: 0.3 } }, { at: 4.3, name: 'boom', opts: { vol: 0.25 } }, { at: 8.4, name: 'chime', opts: { vol: 0.35, pitch: 0.8 } }, { at: 15.6, name: 'boom', opts: { vol: 0.3 } }, { at: 16.2, name: 'sparkle', opts: { vol: 0.4 } }, { at: 18.0, name: 'chime', opts: { vol: 0.35 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Xem chồng đĩa làm ra chiếc pin', hotspot: { x: 1500, y: 300 },
      sfx: [0.8, 1.1, 1.4, 1.8, 2.1, 2.4, 2.8, 3.1, 3.4, 3.8, 4.1, 4.4, 4.8, 5.1, 5.4, 5.8, 6.1, 6.4].map((at) => ({ at, name: 'pop', opts: { vol: 0.28, pitch: 1 + at * 0.04 } }))
        .concat([{ at: 7.4, name: 'sparkle', opts: { vol: 0.4 } }, { at: 9.8, name: 'hum', opts: { dur: 3, vol: 0.25 } }, { at: 14.0, name: 'chime', opts: { vol: 0.35 } }, { at: 19.8, name: 'chime', opts: { vol: 0.3, pitch: 1.3 } }]) },
    { id: 'b4', duration: DUR[3], hint: 'Xem bóng đèn sáng giữa đêm', hotspot: { x: 400, y: 500 },
      sfx: [{ at: 6.3, name: 'pop', opts: { vol: 0.3 } }, { at: 7.4, name: 'pop', opts: { vol: 0.3 } }, { at: 8.7, name: 'chime', opts: { vol: 0.45 } }, { at: 11.0, name: 'sparkle', opts: { vol: 0.35 } }, { at: 14.0, name: 'sparkle', opts: { vol: 0.3 } }, { at: 16.2, name: 'pop', opts: { vol: 0.3 } }] },
    { id: 'b5', duration: DUR[4], hint: 'Xem tiếng nói chạy theo dây', hotspot: { x: 1000, y: 350 },
      sfx: [{ at: 0.8, name: 'chime', opts: { vol: 0.35, pitch: 1.5 } }, { at: 2.5, name: 'hum', opts: { dur: 2, vol: 0.2 } }, { at: 8.3, name: 'chime', opts: { vol: 0.3 } }, { at: 11.6, name: 'sparkle', opts: { vol: 0.4 } }, { at: 15.0, name: 'sparkle', opts: { vol: 0.3 } }, { at: 18.2, name: 'chime', opts: { vol: 0.3, pitch: 1.2 } }] },
    { id: 'b6', duration: DUR[5], hint: 'Xem lại cả chương nhỏ', hotspot: { x: 300, y: 500 }, recap: { title: 'Tóm tắt' }, sfx: L.recapSfx(5, DUR[5]) },
  ],

  init3d(T, S) {
    const { scene } = T;
    S.A = K.atmosphere(T, { preset: 'night', shadowBox: 40, stars: true, starSeed: 'c10s05-stars' });
    PAL.storm = { ...K.preset('night'), top: '#1c1042', mid: '#5a4490', bot: '#1c1634', fog: '#3a2e66', density: 0.005, key: '#c8c0ff', keyI: 2.2, hemiSky: '#b0a0f0', hemiGround: '#3a3058', hemiI: 1.5, sunDir: [-0.45, 0.55, 0.7], sunAmt: 0, stars: 0.0, exposure: 1.6 };
    PAL.room = { ...K.preset('museum'), top: '#2a1c24', mid: '#4a3040', bot: '#1c1218', fog: '#2a1c24', density: 0.003, key: '#ffd4a0', keyI: 2.6, hemiSky: '#d8c0b0', hemiGround: '#5a4038', hemiI: 1.0, sunDir: [0.2, 1, 0.8], sunAmt: 0, exposure: 1.3 };
    PAL.lab = { ...PAL.room, top: '#241c2c', mid: '#46324a', bot: '#1a1220', fog: '#241c2c', keyI: 2.7, hemiI: 1.05 };
    PAL.dark = { ...PAL.room, top: '#2a2444', mid: '#4a3e66', bot: '#1c1630', fog: '#2a2240', key: '#c0b0f0', keyI: 2.2, hemiSky: '#a898e0', hemiGround: '#4a4058', hemiI: 1.5, exposure: 1.6 };
    PAL.lit = { ...PAL.room, top: '#241c24', mid: '#4a3238', bot: '#1a1218', fog: '#241a20', keyI: 2.2, hemiI: 1.1, exposure: 1.3 };
    PAL.night = { ...K.preset('night'), top: '#1a2452', mid: '#44558e', bot: '#34407a', fog: '#46548a', density: 0.005, key: '#c8d0ff', keyI: 2.2, hemiSky: '#9ab0f0', hemiGround: '#40405c', hemiI: 1.6, stars: 0.5, exposure: 1.7 };
    PAL.space = { ...K.preset('space'), keyI: 1.8, hemiI: 1.3, hemiSky: '#8aa0d8', hemiGround: '#30385a', stars: 1, exposure: 1.35, sunDir: [0.6, 0.4, 0.8], sunAmt: 0 };
    const env = K.warmEnv(T, '#6a7aa0', '#ffd8a0', '#3a2a1c');
    S.env = env;
    S.storm = buildStorm(T, S, env); scene.add(S.storm);
    S.child = buildChild(T, S); scene.add(S.child);
    S.lab = buildLab(T, S, env); scene.add(S.lab);
    S.room = buildRoom(T, S, env); scene.add(S.room);
    S.street = buildStreet(T, S); scene.add(S.street);
    S.phone = buildPhone(T, S, env); scene.add(S.phone);
    S.city = buildCity(T, S); scene.add(S.city);
    S.ngl = buildNightGlobe(T, S); scene.add(S.ngl);
  },

  init(S, g) {
    K.bindImages(S, g);
  },

  render3d(T, b, t, S) {
    const time = T.time;
    const set = setOf(b, t);
    S.storm.visible = set === 'storm'; S.child.visible = set === 'child'; S.lab.visible = set === 'lab'; S.room.visible = set === 'room'; S.street.visible = set === 'street'; S.phone.visible = set === 'phone'; S.city.visible = set === 'city'; S.ngl.visible = set === 'ngl';
    K.setCam(T, camFor(b, t), time, set === 'storm' ? 0.2 : 0.1);
    const anchor = set === 'storm' ? STORM : set === 'child' ? CHILD : set === 'lab' ? LAB : set === 'room' ? ROOM : set === 'street' ? STREET : set === 'phone' ? PHONE : set === 'city' ? CITY : NGL;
    K.applyAtmosphere(T, S.A, palFor(T, b, t), { anchor });
    const st12 = step(time, 12);

    // ======================= STORM (b1 first part, intro, b2)
    if (set === 'storm') {
      const fl = b === 0 ? flashAt(FLASH_B1, t) : b === 1 ? flashAt(FLASH_B2, t) : null;
      S.bolts.forEach((bo, i) => { bo.visible = !!fl && fl.i === i; if (bo.visible) { bo.userData.mat.opacity = 0.35 + 0.6 * fl.k; bo.userData.glow.material.opacity = 0.5 * fl.k; } });
      const stk = b === 1 && t >= STRIKE[0] && t < STRIKE[1];
      const sk = stk ? Math.sin(Math.PI * (t - STRIKE[0]) / (STRIKE[1] - STRIKE[0])) : 0;
      S.strikeBolt.visible = stk; S.strikeBolt.userData.mat.opacity = 0.4 + 0.55 * sk; S.strikeBolt.userData.glow.material.opacity = 0.5 * sk;
      const f = fl ? fl.k : 0;
      S.flashLight.intensity = 90 * (f * 0.6 + sk * 0.7);
      S.flashLight.position.set(fl ? [-30, 14, 44, -60, 90][fl.i] : 0, 40, -46);
      S.clouds.forEach((c, i) => { c.position.x = c.userData.base[0] + 3 * Math.sin(time * 0.05 + i); c.material.opacity = 0.7 + 0.08 * Math.sin(time * 0.3 + i) + 0.2 * (f + sk); });
      S.winLights.forEach((w, i) => { w.material.opacity = 0.7 + 0.08 * Math.sin(time * 4 + i * 2); });
      // Franklin's kite (b2) and the string + key
      const kb = b === 1;
      S.franklin.visible = kb && t < CUE2[3]; P.poseB(S.franklin, 'pointUp', step(time, 12), { reach: 0.7 + 0.1 * Math.sin(time * 0.9), look: 0.8 });
      const kx = FRANK[0] + 14 + 2.2 * Math.sin(time * 0.7), ky = 18 + 1.2 * Math.sin(time * 0.9), kz = -8 + 1.4 * Math.sin(time * 0.5);
      S.kite.position.set(kx, ky, kz); S.kite.rotation.set(0.3 * Math.sin(time * 0.8), 0.4, 0.15 * Math.sin(time * 1.1) + 0.2);
      S.kite.visible = kb && t < CUE2[3];
      S.v1.set(FRANK[0] + 0.6, S.fy + 1.5, FRANK[1] + 0.3); S.v2.set(kx, ky - 1.6, kz);
      S.string.position.copy(S.v1).add(S.v2).multiplyScalar(0.5); S.string.scale.set(1, S.v1.distanceTo(S.v2), 1);
      S.v2.sub(S.v1); const len = S.v2.length(); S.v2.normalize(); S.string.quaternion.setFromUnitVectors(S.up, S.v2);
      S.string.visible = S.kite.visible;
      S.key.position.set(FRANK[0] + 0.6 + S.v2.x * 0.14 * len * 0.3, S.fy + 1.5 + S.v2.y * 0.14 * len * 0.3, FRANK[1] + 0.3 + S.v2.z * 0.14 * len * 0.3);
      S.key.visible = S.kite.visible;
      const sp = kb && t > 2.4 ? (Math.sin(st12 * 3.1) > 0.55 ? 1 : 0) : 0;
      S.keySpark.position.copy(S.key.position); S.keySpark.material.opacity = 0.9 * sp; S.keySpark.visible = sp > 0 && S.kite.visible;
      // lightning rod: glowing path after the strike
      const pk = kb ? K.sseg(t, STRIKE[0] + 0.2, STRIKE[0] + 2.0) : 0;
      L.setRoute(S.path, pk, { head: pk < 0.999 });
      S.ground.visible = kb && pk > 0.9; S.ground.material.opacity = 0.8 * K.win(t, STRIKE[0] + 1.8, DUR[1], 0.6);
      S.winHouse.material.opacity = 0.75 + 0.1 * Math.sin(time * 5);
    }

    // ======================= CHILD (b1 second half): balloon + hair
    if (set === 'child') {
      const e = t - CUE1[2];
      // balloon: rubs the hair 0.6..2.8 (back and forth), pulled away at 3.0; the hair rises 3.0..4.6
      const rub = e > 0.4 && e < 3.0 ? Math.sin(st12 * 2.6) * 0.5 : 0;
      const away = K.sseg(e, 3.0, 4.0);
      const bx2 = lerp(lerp(7.0, 1.0 + rub, K.sseg(e, 0.0, 0.8)), 6.0, away), by2 = lerp(lerp(6.2, 5.8 + 0.2 * Math.sin(st12 * 3), K.sseg(e, 0.0, 0.8)), 8.2, away);
      S.balloon.position.set(bx2, by2, -0.5);
      S.balloon.rotation.z = 0.1 * Math.sin(time * 1.2);
      const lift = K.sseg(e, 3.0, 4.8);
      const flutter = lift * 0.05;
      for (let i = 0; i < S.hairBase.length; i++) {
        const h = S.hairBase[i];
        const k = clamp(lift * (0.6 + 0.6 * h[7]), 0, 1);
        const dx = lerp(h[3], h[0], k) + flutter * Math.sin(st12 * 2 + i), dy = lerp(h[4], h[1], k), dz = lerp(h[5], h[2], k);
        const dl = Math.hypot(dx, dy, dz) || 1;
        S.v1.set(dx / dl, dy / dl, dz / dl);
        const len2 = h[6] * (0.75 + 0.55 * k);
        S.q4.setFromUnitVectors(S.up, S.v1);
        S.v2.set(h[0] * 2.0, 4.6 + h[1] * 2.0 + 0.0, h[2] * 2.0).addScaledVector(S.v1, len2 / 2);
        S.s3.set(1, len2, 1);
        S.m4.compose(S.v2, S.q4, S.s3);
        S.hair.setMatrixAt(i, S.m4);
      }
      S.hair.instanceMatrix.needsUpdate = true;
      const spark = e > 3.0 && e < 3.9 ? Math.sin(Math.PI * (e - 3.0) / 0.9) : 0;
      S.sparkC.position.set(1.7, 6.6, -0.8); S.sparkC.material.opacity = 0.95 * spark; S.sparkC.visible = spark > 0.01;
      S.sparkRays.forEach((r, i) => { r.position.set(1.7 + 0.2 * Math.sin(i * 2.1 + st12), 6.6 + 0.15 * i, -0.8); r.rotation.z = i * 1.1 + st12 * 2; r.visible = spark > 0.01 && Math.sin(st12 * 6 + i) > 0; });
    }

    // ======================= LAB (b3): Volta's pile
    if (set === 'lab') {
      S.discs.forEach((d, i) => { const k = L.popS(t, 0.8 + i * 0.31, 0.3); d.visible = k > 0.001; d.scale.set(Math.max(0.001, k), 1, Math.max(0.001, k)); });
      const wk = K.sseg(t, 7.0, 8.2);
      L.setRoute(S.wire1, wk, { head: false }); L.setRoute(S.wire2, wk, { head: false });
      const touch = t >= 7.4 ? Math.exp(-(t - 7.4) * 1.4) * Math.cos((t - 7.4) * 9) : 0;
      S.gal.rotation.y = 0.0 + 0.9 * touch + (t > 9.7 ? 0.22 : 0.0) * K.sseg(t, 9.7, 10.4);
      S.galGlow.material.opacity = 0.7 * K.win(t, 7.4, 13.9, 0.6); S.galGlow.visible = S.galGlow.material.opacity > 0.01;
      S.flow.forEach((s, i) => {
        const on = t >= CUE3[2];
        const u = ((time * 0.22 + i / S.flow.length) % 1);
        const p = u < 0.5 ? L.routePoint(S.wire1, u * 2) : L.routePoint(S.wire2, 1 - (u - 0.5) * 2);
        s.visible = on; s.position.set(p.x, p.y, p.z); s.material.opacity = on ? 0.85 : 0;
      });
      const pc = L.popS(t, CUE3[1] + 0.2, 0.7);
      S.pileCard.visible = pc > 0.001; S.pileCard.scale.setScalar(Math.max(0.001, pc)); S.pileCard.rotation.set(0, 0.5, 0);
      [...S.aa, S.phoneB, S.tablet].forEach((o, i) => { const k = L.popS(t, CUE3[3] + 0.3 + i * 0.7 + (i > 2 ? 0.2 : 0), 0.6); o.visible = k > 0.001; o.scale.setScalar(Math.max(0.001, k)); });
    }

    // ======================= ROOM (b4): the bulb
    if (set === 'room') {
      const U = S.bulb.userData;
      const att = (a, c) => (t >= a && t < c ? Math.sin(Math.PI * (t - a) / (c - a)) : 0);
      const steady = K.sseg(t, CUE4[2], CUE4[2] + 0.5);
      const glow = Math.max(att(6.2, 6.6) * 0.8, att(7.3, 7.7) * 0.9, steady);
      U.glass.material.emissiveIntensity = 1.6 * glow; U.fil.material.emissiveIntensity = 3 * glow;
      U.glow.material.opacity = 0.9 * glow; U.glow.visible = glow > 0.01;
      S.bulbLight.intensity = 36 * glow;
      S.inv.forEach((c, i) => {
        const k = b === 3 ? L.popS(t, 0.5 + i * 0.7, 0.5) : 0;
        c.visible = k > 0.001; c.scale.setScalar(Math.max(0.001, k)); S.invBlobs[i].visible = c.visible; S.invBlobs[i].scale.setScalar(Math.max(0.001, k));
        P.poseB(c, i === Math.floor(clamp((t - 0.5) / 1.4, 0, 3)) ? 'wave' : 'stand', step(time, 12), { phase: i * 0.31 });
      });
      const ek = L.popS(t, 9.2, 0.8) * (1 - K.sseg(t, 11.0, 11.4));
      S.edCard.visible = ek > 0.001 && t < 11.1; S.edCard.scale.setScalar(Math.max(0.001, ek)); S.edCard.rotation.set(0, -0.45, 0);
      const kb2 = L.popS(t, 17.8, 0.6), sp2 = L.popS(t, 18.8, 0.6), st2 = L.popS(t, 19.8, 0.6);
      S.bamboo.visible = kb2 > 0.001 && t >= 15.6; S.bamboo.scale.setScalar(0.7 * Math.max(0.001, kb2));
      S.spool.visible = sp2 > 0.001 && t >= 15.6; S.spool.scale.setScalar(Math.max(0.001, sp2));
      S.strip.visible = st2 > 0.001 && t >= 15.6; S.strip.scale.setScalar(Math.max(0.001, st2));
      S.edCard.visible = S.edCard.visible && t >= 9.2;
    }

    // ======================= STREET (b4): window by window
    if (set === 'street') {
      const e = t - 11.0;
      const n = S.winRank.length;
      const on = clamp(e / 4.2, 0, 1) * n;
      for (let i = 0; i < n; i++) {
        const k = clamp(on - S.winRank[i], 0, 1);
        S.colT.copy(S.col0).lerp(S.col1, k);
        S.windows.setColorAt(i, S.colT);
      }
      if (S.windows.instanceColor) S.windows.instanceColor.needsUpdate = true;
      S.lampsS.forEach((l, i) => { const k = clamp((e - 0.4 - i * 0.28) / 0.6, 0, 1); l.material.opacity = 0.9 * k; l.visible = k > 0.01; });
    }

    // ======================= PHONE (b5 first part)
    if (set === 'phone') {
      const e = t;
      K.poseCutout(S.ph1, { t: time, facing: 'right', breathe: 0, light: 1.05 });
      K.poseCutout(S.ph2, { t: time, facing: 'left', breathe: 0, light: 1.05 });
      P.poseB(S.bell, e >= 7.4 && e < 11.4 ? 'speak' : 'stand', step(time, 12), { talk: 1 });
      P.poseB(S.watson, e >= 9.0 ? 'speak' : 'stand', step(time, 12), { talk: 0.6, left: true });
      L.setRoute(S.pw, K.sseg(e, 0.6, 2.4), { head: false });
      S.pulses.forEach((s, i) => {
        const on = e >= CUE5[2] - 3.0 && e < CUE5[2] + 0.6;
        const u = clamp(seg(e, 8.2 + i * 0.35, 11.4) + 0, 0, 1);
        const p = L.routePoint(S.pw, u);
        s.visible = on && u > 0.01 && u < 0.99; s.position.set(p.x, p.y + 0.28 * Math.sin(u * 40 + i), p.z); s.material.opacity = 0.9 * Math.sin(Math.PI * u);
      });
      S.rings.forEach((r, i) => { const k = ((e * 0.8 + i / 3) % 1); r.visible = e >= 7.4 && e < 11.4; r.position.set(-9.6 + 0.8 * k, 3.4, 0.8); r.rotation.y = Math.PI / 2; const sc = 0.6 + k * 2.6; r.scale.set(sc, sc, sc); r.material.opacity = 0.6 * (1 - k); });
    }

    // ======================= CITY (b5 middle): wires spread
    if (set === 'city') {
      const e = t - CUE5[2];
      S.wires.forEach((R, i) => { L.setRoute(R, K.sseg(e, 0.3 + i * 0.4, 2.6 + i * 0.4), { head: false }); });
      const n = S.cWinX.length;
      for (let i = 0; i < n; i++) { const k = clamp((e * 0.45 + 0.1) - (S.cWinX[i] + 55) / 130, 0, 1); S.cct.copy(S.ccol0).lerp(S.ccol1, clamp(k * 3, 0, 1)); S.cWindows.setColorAt(i, S.cct); }
      if (S.cWindows.instanceColor) S.cWindows.instanceColor.needsUpdate = true;
      S.cityLamps.forEach((l, i) => { const k = clamp((e - i * 0.2) / 0.6, 0, 1); l.material.opacity = 0.9 * k; l.visible = k > 0.01; });
    }

    // ======================= NIGHT GLOBE (b5 end)
    if (set === 'ngl') {
      S.nGlobe.rotation.y = (t - 14.6) * 0.14;
      S.nGlow.material.opacity = 0.32 + 0.05 * Math.sin(time * 1.5);
    }
  },

  render(g, b, t, S) {
    const T3 = g.three;
    const flashB = (list, tt) => { const f = flashAt(list, tt); return f ? 0.12 * f.k : 0; };
    if (b < 0) {
      g.text.era('Điện', g.p(t, 0.3, 1.5), { sub: 'khoảng 270 năm trước' });
      K.motes(g, 'c10s05-intro', '#cfc0ff', 24, 0.25);
      return;
    }
    if (b === 0) {
      if (t < CUE1[2]) {
        g.text.era('Trong đêm giông', g.p(t, 0.3, 1.2) * (1 - g.p(t, 3.2, 4)), { sub: 'tia chớp xẹt ngang bầu trời' });
        K.chip(g, 'nóng hơn cả bề mặt Mặt Trời!', 960, 760, { size: 38, icon: '⚡', alpha: win(t, CUE1[1] + 0.4, CUE1[2] - 0.4, 0.5), border: '#cfc0ff' });
        K.chip(g, 'tia lửa điện khổng lồ', 960, 170, { size: 36, icon: '⚡', alpha: win(t, CUE1[1], CUE1[2] - 0.4, 0.5), border: '#cfc0ff' });
        const fa = flashB(FLASH_B1, t);
        if (fa > 0) { g.ctx.save(); g.ctx.globalAlpha = fa; g.ctx.fillStyle = '#d8ccff'; g.ctx.fillRect(0, 0, 1920, 1080); g.ctx.restore(); }
        g.fx.particles({ seed: 'c10s05-rain', count: Math.round(70 * g.quality), t: g.time, origin: { x: 960, y: -20 }, originSpread: 1100, angle: Math.PI / 2 + 0.15, spread: 0.05, speed: [520, 760], life: [1.2, 1.8], size: [1, 1.6], colors: ['#b8b0e8'], loop: true, shape: 'rect', fade: 'inout', alpha: 0.28 });
        K.dip(g, g.p(t, 9.4, 9.8));
      } else {
        const e = t - CUE1[2];
        K.dip(g, 1 - g.p(t, CUE1[2], CUE1[2] + 0.5));
        K.chip(g, 'cọ bóng bay vào tóc', 960, 170, { size: 36, icon: '🎈', alpha: win(t, CUE1[2] + 0.3, 13.6, 0.5), border: '#ff8a8a' });
        K.chip(g, 'tóc dựng lên, kêu tí tách', 960, 760, { size: 36, icon: '✨', alpha: win(t, CUE1[2] + 3.4, CUE1[3] - 0.2, 0.5), border: '#cfe0ff' });
        K.chip(g, 'cũng là điện, chỉ là rất bé', 960, 760, { size: 38, icon: '⚡', alpha: g.p(t, CUE1[3], CUE1[3] + 0.9), border: '#ffd27a' });
        K.pin(g, 'tia lửa bé xíu', at(CHILD, [1.7, 6.8, -0.8]), 90, { alpha: win(e, 3.2, 5.0, 0.4), size: 28, border: '#cfe0ff' });
        K.motes(g, 'c10s05-child', '#ffe2b0', 22, 0.22);
      }
      return;
    }
    if (b === 1) {
      const fa = flashB(FLASH_B2, t) + (t >= STRIKE[0] && t < STRIKE[1] ? 0.1 * Math.sin(Math.PI * (t - STRIKE[0]) / (STRIKE[1] - STRIKE[0])) : 0);
      if (fa > 0) { g.ctx.save(); g.ctx.globalAlpha = fa; g.ctx.fillStyle = '#d8ccff'; g.ctx.fillRect(0, 0, 1920, 1080); g.ctx.restore(); }
      g.fx.particles({ seed: 'c10s05-rain2', count: Math.round(60 * g.quality), t: g.time, origin: { x: 960, y: -20 }, originSpread: 1100, angle: Math.PI / 2 + 0.15, spread: 0.05, speed: [520, 760], life: [1.2, 1.8], size: [1, 1.6], colors: ['#b8b0e8'], loop: true, shape: 'rect', fade: 'inout', alpha: 0.25 });
      if (t < CUE2[3]) {
        g.text.era('Năm 1752', g.p(t, 0.3, 1.2) * (1 - g.p(t, 4, 4.8)), { sub: 'người ta kể rằng…' });
        K.chip(g, 'Người ta kể rằng, ông Franklin thả diều trong giông', 960, 170, { size: 34, icon: '📜', alpha: win(t, 0.6, 8.0, 0.5), border: '#ffd27a' });
        K.pin(g, 'ông Franklin', S.franklin, 100, { alpha: win(t, 1.4, 8.0, 0.5), size: 30, border: '#b0c8ff' });
        K.pin(g, 'chiếc chìa khóa', S.key, 100, { alpha: win(t, 3.2, 8.0, 0.5), size: 28, border: '#ffe08a', dx: 100 });
        // the do-not-try card (always with Franklin, from the first mention of danger)
        const w = g.p(t, CUE2[1], CUE2[1] + 0.7);
        if (w > 0) {
          const ctx = g.ctx;
          ctx.save();
          ctx.globalAlpha = w; ctx.translate(1450, 520); ctx.scale(0.8 + 0.2 * w, 0.8 + 0.2 * w);
          ctx.fillStyle = 'rgba(40,6,10,0.92)'; ctx.strokeStyle = '#ff4a4a'; ctx.lineWidth = 8;
          ctx.beginPath(); ctx.roundRect(-300, -250, 600, 500, 30); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#ff6a6a'; ctx.lineWidth = 18; ctx.strokeStyle = '#ff4a4a';
          ctx.beginPath(); ctx.arc(0, -70, 120, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-85, -155); ctx.lineTo(85, 15); ctx.stroke();
          ctx.fillStyle = '#e8e0ff'; ctx.beginPath(); ctx.moveTo(-40, -110); ctx.lineTo(0, -150); ctx.lineTo(40, -110); ctx.lineTo(0, -60); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#7a6aa8'; ctx.beginPath(); ctx.arc(-20, -120, 28, 0, TAU); ctx.arc(24, -126, 24, 0, TAU); ctx.fill();
          ctx.font = '800 50px "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff';
          ctx.fillText('Em đừng bao giờ thử!', 0, 120);
          ctx.font = '600 30px "Segoe UI", system-ui, sans-serif'; ctx.fillStyle = '#ffc0c0';
          ctx.fillText('diều + mây giông = nguy hiểm', 0, 175);
          ctx.restore();
        }
        K.chip(g, 'Việc ấy rất nguy hiểm!', 960, 760, { size: 40, icon: '⚠️', alpha: win(t, CUE2[1], CUE2[2] - 0.2, 0.4), border: '#ff6a6a' });
        K.chip(g, 'Đừng thả diều khi trời giông hay gần dây điện', 960, 760, { size: 32, icon: '⚠️', alpha: win(t, CUE2[2], CUE2[3] - 0.2, 0.4), border: '#ff6a6a' });
      } else {
        const e = t - CUE2[3];
        K.dip(g, g.p(t, CUE2[3] - 0.3, CUE2[3]) * (1 - g.p(t, CUE2[3] + 0.2, CUE2[3] + 0.7)));
        K.chip(g, 'cột thu lôi', 960, 170, { size: 40, icon: '🏠', alpha: win(e, 0.6, 7.2, 0.5), border: '#ffd27a' });
        K.pin(g, 'cột thu lôi', S.rodLabelAnchor, 90, { alpha: win(e, 0.8, 5.8, 0.5), size: 32, border: '#cfe0ff' });
        K.chip(g, 'sét chạy xuống đất, nhà an toàn', 960, 770, { size: 36, icon: '✅', alpha: win(e, 2.4, 7.2, 0.5), border: '#b8e08a' });
        K.motes(g, 'c10s05-house', '#cfc0ff', 22, 0.22);
      }
      return;
    }
    if (b === 2) {
      g.text.era('Năm 1800', g.p(t, 0.3, 1.2) * (1 - g.p(t, 4, 4.8)), { sub: 'ông Volta và chiếc pin đầu tiên' });
      const lab = ['kẽm', 'vải tẩm nước muối', 'đồng'];
      if (t < 7.2) lab.forEach((n, i) => K.pin(g, n, at(LAB, [-8, 0.8 + i * 0.5 + Math.min(2.8, Math.max(0, (t - 0.8) / 5.6) * 2.8), 0]), 120 + i * 70, { alpha: win(t, 1.2 + i * 1.6, 7.0, 0.4), size: 28, border: ['#c8ccd4', '#dce8f0', '#e8a060'][i], dx: [-250, -300, -250][i] }));
      K.chip(g, 'chiếc pin đầu tiên', 960, 170, { size: 42, icon: '🔋', alpha: win(t, CUE3[1], CUE3[3] - 0.4, 0.5), border: '#ffd27a' });
      K.chip(g, 'điện chảy đều, như nước trong ống', 960, 760, { size: 36, icon: '💧', alpha: win(t, CUE3[2] + 0.3, CUE3[3] - 0.3, 0.5), border: '#8fd8ff' });
      K.pin(g, 'kim nhích: có điện!', S.gal, 90, { alpha: win(t, 7.6, 10.0, 0.4), size: 28, border: '#ffe08a', dx: 80 });
      K.pin(g, 'ảnh thật: chồng pin của Volta', S.pileCard, 150, { alpha: win(t, CUE3[1] + 0.8, 13.0, 0.5), size: 26, border: '#b0c8ff', dx: -50 });
      K.chip(g, 'pin trong điều khiển và máy tính bảng là con cháu của nó', 960, 170, { size: 30, alpha: win(t, CUE3[3], CUE3[4] - 0.2, 0.5), border: '#ffb347' });
      K.chip(g, 'V = vôn, tên ông Volta', 960, 770, { size: 44, icon: '⚡', alpha: g.p(t, CUE3[4], CUE3[4] + 0.9), border: '#ffd27a' });
      K.motes(g, 'c10s05-lab', '#ffd9a0', 22, 0.25);
      return;
    }
    if (b === 3) {
      if (t < 11.0 || t >= 15.6) {
        if (t < 11.0) {
          g.text.era('Nhiều nhà phát minh', g.p(t, 0.3, 1.2) * (1 - g.p(t, 4, 4.8)), { sub: 'cùng tìm ánh sáng từ điện' });
          ['Davy', 'Swan', 'Edison', '… và nhiều người khác'].forEach((n, i) => K.pin(g, n, S.inv[i], 200 + (i % 2) * 40, { alpha: win(t, 1.0 + i * 0.7, 5.8, 0.4), size: 28, border: '#ffd27a' }));
          K.chip(g, 'bóng đèn chớp lên rồi tắt…', 960, 170, { size: 36, icon: '💡', alpha: win(t, CUE4[1], CUE4[2] - 0.3, 0.4), border: '#ffb347' });
          K.chip(g, 'năm 1879: sáng lâu!', 960, 170, { size: 42, icon: '✨', alpha: win(t, CUE4[2] + 0.2, 11.0, 0.5), border: '#ffd27a' });
          K.pin(g, 'ảnh thật: bóng đèn Edison', S.edCard, 260, { alpha: win(t, 9.8, 11.0, 0.5), size: 28, border: '#b0c8ff', dx: 60 });
          K.dip(g, g.p(t, 10.6, 11.0));
        } else {
          K.dip(g, 1 - g.p(t, 15.6, 16.2));
          g.text.factCard('Em có biết không?', ['Đội của Edison đã thử hàng nghìn thứ, kể cả sợi tre!'], g.p(t, CUE4[3], CUE4[3] + 0.9) * (1 - g.p(t, 23.2, 23.9)), { x: 1100, y: 190, w: 700, icon: '★' });
          K.pin(g, 'sợi tre', S.bamboo, 80, { alpha: win(t, 18.2, 23.4, 0.5), size: 30, border: '#9ad06a' });
          K.pin(g, 'chỉ', S.spool, 80, { alpha: win(t, 19.0, 23.4, 0.5), size: 30, border: '#e8d8b0' });
          K.pin(g, 'dải giấy cháy', S.strip, 80, { alpha: win(t, 20.0, 23.4, 0.5), size: 30, border: '#b0b0c0' });
        }
      } else {
        K.dip(g, 1 - g.p(t, 11.0, 11.6));
        K.chip(g, 'đêm bừng sáng!', 960, 170, { size: 46, icon: '🌃', alpha: win(t, 12.8, 15.4, 0.5), border: '#ffd27a' });
        K.chip(g, 'từng ô cửa sổ sáng lên', 960, 770, { size: 36, alpha: win(t, 12.0, 15.2, 0.5), border: '#ffb347' });
        K.dip(g, g.p(t, 15.2, 15.6));
      }
      K.motes(g, 'c10s05-bulb', '#ffe2b0', 20, 0.22);
      return;
    }
    if (b === 4) {
      if (t < CUE5[2]) {
        g.text.era('Năm 1876', g.p(t, 0.3, 1.2) * (1 - g.p(t, 4, 4.8)), { sub: 'điện thoại và câu nói đầu tiên' });
        K.pin(g, 'ông Bell', S.bell, 310, { alpha: win(t, 1.0, 11.0, 0.5), size: 30, border: '#ffd27a' });
        K.pin(g, 'ông Watson ở phòng bên', S.watson, 310, { alpha: win(t, 1.8, 11.0, 0.5), size: 30, border: '#b0c8ff' });
        K.pin(g, 'ảnh thật: điện thoại đầu tiên', S.ph1, 150, { alpha: win(t, 2.6, 8.0, 0.5), size: 26, border: '#b0c8ff', dx: 80 });
        K.chip(g, 'tiếng nói → sóng điện → dây', 960, 760, { size: 38, icon: '🔊', alpha: win(t, CUE5[1] + 0.6, CUE5[2] + 0.4, 0.5), border: '#ffe08a' });
        K.dip(g, g.p(t, CUE5[2] - 0.2, CUE5[2] + 0.2));
      } else if (t < CUE5[3]) {
        K.dip(g, 1 - g.p(t, CUE5[2], CUE5[2] + 0.5));
        K.chip(g, 'dây điện lan khắp thành phố', 960, 170, { size: 38, icon: '🏙️', alpha: win(t, CUE5[2] + 0.4, CUE5[3] - 0.2, 0.5), border: '#ffd27a' });
        K.dip(g, g.p(t, CUE5[3] - 0.3, CUE5[3]));
      } else {
        K.dip(g, 1 - g.p(t, CUE5[3], CUE5[3] + 0.6));
        K.chip(g, 'đêm đến, Trái Đất lấp lánh ánh đèn', 960, 770, { size: 40, icon: '🌍', alpha: g.p(t, CUE5[3] + 0.8, CUE5[3] + 1.8), border: '#ffd27a' });
      }
      K.motes(g, 'c10s05-phone', '#ffe2b0', 20, 0.22);
    }
    void T3;
  },
};
