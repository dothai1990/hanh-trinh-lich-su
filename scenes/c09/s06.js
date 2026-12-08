/**
 * scenes/c09/s06.js — c09s06 "Đống Đa – Tết Kỷ Dậu" (năm 1789, gần 240 năm trước), three.js (mode '3d').
 *
 * Role:      intro: dawn over a calm river with a hill and yellow banners as dark shapes; b1 Phú Xuân at dawn: on
 *            the hill-top altar Quang Trung (B, "hình minh họa") raises both hands while 6 officials (A) bow and
 *            cheer, banners go up, a small 2D map inset marks Phú Xuân and Thăng Long ("quân Thanh"); b2 a flyover
 *            of the long road north (coast, passes, far columns of A runners), then ONE close side-on shot of the
 *            hammock teams: two carry a pole, the third LIES IN the hammock, they swap turns (3 B + 1 B rider +
 *            2 A carriers), then elephants (real cut-out, side view) walking a ridge toward the pass of Tam Điệp at
 *            dusk; b3 the Tam Điệp camp by lantern light: 8 A soldiers sit at low tables with square leaf cakes and
 *            peach branches, 2 A carry trays, Quang Trung (B) raises a cup and points north, then the soldiers stand
 *            and walk off into the night; b4 Thăng Long on the 5th day of Tết in spring: folded grey-blue tents
 *            outside the walls (no people closer than ~60 m, a tiny far column leaves north), Tây Sơn columns with
 *            ochre pennants (8 A) enter the gate, townspeople (6 A) cheer with peach branches, a drummer (B) beats a
 *            drum, peach trees burst into blossom, optional peach photo card; b5 a messenger (B, riding a rounded
 *            horse) carries a peach branch along the golden coast, Ngọc Hân (B) receives it at the Phú Xuân gate,
 *            cross-fade to today's festival: lanterns, the real photo of a Tây Sơn drum and the festival chip;
 *            b6 engine recap montage (beat.recap = { title: 'Tóm tắt' }).
 * People:    A (glTF, ./_lib_b.js): 6 officials, 8+2 camp soldiers, 8 marchers, 6 townspeople, 2 hammock carriers,
 *            far runners; B (rounded): Quang Trung (b1, b3), 3-person hammock team + 1 rider (b2), drummer (b4),
 *            messenger + Ngọc Hân (b5). At most 4 B in one frame (b2 hammock shot), nothing else heavy drawn there.
 * Real images (rule D): c09/elephant (cut-out, b2), c09/peach_blossom (card, b4), c09/tay_son_drum (card, b5).
 * Inputs:    3D scene contract (js/core/three3d.js); kit js/fx3d (K); ./_lib_b.js (B); CUE* = sentence starts from the
 *            narration mp3 lengths (content/narration/c09.json + manifest); DUR = beat lengths.
 * Outputs:   default export scene module.
 * Invariants: render3d/render are pure functions of (b, t); render3d resets everything it animates and creates /
 *            disposes nothing; riders sit ON the saddle, the hammock rider lies IN the hammock, everyone stands on the
 *            terrain; labels y <= ~850. Child safety (storyboard 8.4): no weapons (the hammock poles, cups, branches,
 *            drumsticks, pennants only), no battle (Ngọc Hồi / Đống Đa never shown), the Qing side only as folded tents
 *            and a far tiny column, no smoke, no fire weapons.
 * Failure:   without WebGL the engine shows its friendly 2D frame; render() tolerates g.three = null.
 */
import * as K from '../../js/fx3d/index.js';
import * as B from './_lib_b.js';

const { TAU, clamp, lerp, seg, sseg, win, step } = K;

const DUR = [19, 20, 19, 24, 19, 24];
const CUE1 = [0.3, 6.4, 11.5, 15.1];
const CUE2 = [0.3, 3.9, 7.8, 15.4, 17.3];
const CUE3 = [0.3, 5.6, 10.4, 15.7];
const CUE4 = [0.3, 5.7, 8.7, 14.0, 15.4];
const CUE5 = [0.3, 6.2, 8.7, 15.3];

const PX = [0, 0, 0], ROAD = [700, 0, 0], HAM = [1400, 0, 0], CAMP = [2100, 0, 0], TL = [2800, 0, 0], RIDE = [3500, 0, 0], FEST = [4200, 0, 0];
const at3 = (o, p) => ({ x: o[0] + p[0], y: o[1] + p[1], z: o[2] + p[2] });
const place = (C, x, y, z, ry = 0) => { C.position.set(x, y, z); C.rotation.set(0, ry, 0); };
const GOLD = '#c8a040';

// ---------------------------------------------------------------------------------------
// shared small builders
// ---------------------------------------------------------------------------------------
const ground = (T, g, o) => { const m = K.terrain(T, { w: o.w, d: o.d, nx: T.quality < 0.75 ? Math.round(o.nx * 0.6) : o.nx, nz: T.quality < 0.75 ? Math.round(o.nz * 0.6) : o.nz, hf: o.hf, col: o.col, x: o.x ?? 0, z: o.z ?? 0 }); g.add(m); return m; };
const shadow = (T, g, r = 0.45) => { const b = K.shadowBlob(T, r, 0.38); g.add(b); return b; };
const penMat = (T) => new T.THREE.MeshStandardMaterial({ map: T.canvasTexture(64, 40, (c) => K.pennantTex(c, 64, 40)), side: T.THREE.DoubleSide, roughness: 1 });

// ---------------------------------------------------------------------------------------
// PX: Phú Xuân hill (intro, b1)
// ---------------------------------------------------------------------------------------
const pxH = (x, z) => {
  const r = Math.hypot(x, z + 6);
  let y = 0.3 + 0.3 * K.vnoise(x / 9, z / 9);
  y += 6.8 * K.smooth(clamp(1 - (r - 7.5) / 13, 0, 1));
  if (z > 27) y = lerp(y, -1.2, K.smooth((z - 27) / 6));
  return y;
};
const pxCol = (x, z, y) => (y < 0.1 ? [0.36, 0.34, 0.24] : y > 6.5 ? [0.46, 0.42, 0.3] : [0.2 + 0.05 * K.vnoise(x / 5, z / 5), 0.32, 0.17]);
const TOP = pxH(0, -6);
const ALTAR = [0, -7.2], QT = [0, -4.2];
const OFF = [[-5.2, 0.2], [-3.7, 0.2], [-2.2, 0.2], [2.2, 0.2], [3.7, 0.2], [5.2, 0.2]];

function buildPX(T, S) {
  const { THREE, scene } = T;
  const g = new THREE.Group(); g.position.set(PX[0], 0, PX[2]);
  ground(T, g, { w: 260, d: 200, nx: 110, nz: 90, hf: pxH, col: pxCol, z: 20 });
  S.pxWater = K.waterPlane(T, { w: 400, d: 200, color: '#5a8aa0', opacity: 0.9, repeat: [40, 20] }); S.pxWater.position.set(0, -0.35, 120); g.add(S.pxWater);
  g.add(K.forest(T, { seed: 'c09s06-px', n: 70, area: [-70, -30, 70, 24], hf: pxH, kinds: ['round', 'palm'], h: [3, 6], color: '#3f6a30', avoid: (x, z) => Math.hypot(x, z + 6) < 14 || z > 24 }));
  // stone platform + altar + steps
  const stone = K.mat(T, '#8a8a80'), dark = K.mat(T, '#5a4a38');
  const plat = new THREE.Mesh(new THREE.BoxGeometry(13, 0.6, 9), stone); plat.position.set(0, TOP + 0.1, -6); plat.receiveShadow = true; g.add(plat);
  const st1 = new THREE.Mesh(new THREE.BoxGeometry(6, 0.3, 1.6), stone); st1.position.set(0, TOP - 0.1, 0.3); g.add(st1);
  const alt = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.0, 1.2), K.mat(T, '#9a9a90')); alt.position.set(ALTAR[0], TOP + 0.9, ALTAR[1]); alt.castShadow = true; g.add(alt);
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.9), K.mat(T, '#c8a030', { flat: false, side: THREE.DoubleSide })); cloth.position.set(0, TOP + 1.0, ALTAR[1] + 0.62); g.add(cloth);
  for (const x of [-0.9, 0.9]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.35, 6), K.mat(T, '#d8c890')); c.position.set(x, TOP + 1.55, ALTAR[1]); g.add(c); }
  // wooden palace gate below the hill
  const gate = K.house(T, { roof: 'saddle', w: 6, d: 2.6, h: 3.2, wall: '#7a5a38', roofColor: '#4a3a30', door: false });
  gate.position.set(-16, pxH(-16, 14), 14); g.add(gate);
  // banners
  S.pxPen = K.pennantGeos(T, 1.6, 0.8);
  const pm = penMat(T);
  S.pxBanners = [[-6.2, -2.2], [6.2, -2.2], [-6.2, -9.2], [6.2, -9.2], [-3.2, -9.6], [3.2, -9.6]].map(([x, z]) => {
    const f = B.pennantFlag(T, S.pxPen, pm.map, 4.4); f.position.set(x, TOP + 0.4, z); g.add(f); return f;
  });
  // people
  S.qt = B.bPerson(T, 'quangtrung'); g.add(S.qt);
  S.offs = OFF.map((_, i) => { const o = B.aPerson(T, 'elder', { i, height: 1.6 - 0.025 * (i % 3), cloth: ['#8a6a44', '#6a4a2e', '#7a5a38'][i % 3], band: '#c8a040' }); g.add(o); return o; });
  scene.add(g); S.px = g;
}

// ---------------------------------------------------------------------------------------
// ROAD: the long road north (b2 flyover + elephants) and HAM: the hammock close shot
// ---------------------------------------------------------------------------------------
const roadZ = (x) => 5 * Math.sin(x / 38);
const roadH = (x, z) => {
  let y = 0.3 * K.vnoise(x / 8, z / 8);
  if (z > 26) y = lerp(y, -2.2, K.smooth((z - 26) / 8));
  y += 5.5 * Math.exp(-(((z + 11) / 7) ** 2)) * K.smooth((x - 96) / 12) * (1 - K.smooth((x - 150) / 12));   // the ridge of the elephants
  y += 14 * Math.exp(-(((x - 166) ** 2) / 260 + ((z - 20) ** 2) / 90));                                          // pass: mountains left and right
  y += 16 * Math.exp(-(((x - 166) ** 2) / 260 + ((z + 24) ** 2) / 90));
  return y;
};
const roadCol = (x, z, y) => {
  if (Math.abs(z - roadZ(x)) < 1.6) return [0.5, 0.4, 0.26];
  if (y < 0.0) return [0.5, 0.44, 0.3];
  if (y > 8) return [0.34, 0.38, 0.28];
  return [0.22 + 0.05 * K.vnoise(x / 6, z / 6), 0.36, 0.18];
};
const RUN_N = 8;
const runX = (i, t) => 6 + 17 * i + 3.2 * t;

function buildRoad(T, S) {
  const { THREE, scene } = T;
  const g = new THREE.Group(); g.position.set(ROAD[0], 0, ROAD[2]);
  ground(T, g, { w: 320, d: 130, nx: 150, nz: 60, hf: roadH, col: roadCol, x: 100, z: 0 });
  S.roadWater = K.waterPlane(T, { w: 420, d: 120, color: '#4a7a8c', opacity: 0.9, repeat: [40, 12] }); S.roadWater.position.set(100, -1.1, 78); g.add(S.roadWater);
  g.add(K.mountains(T, { seed: 'c09s06-rm', n: 14, x0: -40, dx: 24, z: -52, depth: 30, h: [16, 34], r: [10, 20], color: '#4a5c4a' }));
  g.add(K.forest(T, { seed: 'c09s06-rf', n: 90, area: [-50, -40, 260, 22], hf: roadH, kinds: ['round', 'palm'], h: [3, 6], color: '#3f6a30', avoid: (x, z) => Math.abs(z - roadZ(x)) < 4 || (x > 110 && x < 190 && z > -14 && z < 26) }));
  // the pass of Tam Điệp: two stone towers and a lintel
  const pass = new THREE.Group(); pass.position.set(166, roadH(166, roadZ(166)) - 0.2, roadZ(166));
  const sm = K.mat(T, '#8a8a84'), rm = K.mat(T, '#4a3a30', { side: THREE.DoubleSide });
  for (const z of [-3.8, 3.8]) {
    const tw = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.1, 6.4, 6), sm); tw.position.set(0, 3.2, z); tw.castShadow = true; pass.add(tw);
    const r = new THREE.Mesh(K.saddleRoof(T, 4.2, 4.2, 1.5, 0.6), rm); r.position.set(0, 6.4, z); pass.add(r);
  }
  const lint = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.1, 5.4), sm); lint.position.set(0, 5.4, 0); pass.add(lint);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(2.0, 3.2, 26), sm); wall.position.set(0, 1.6, 0); wall.scale.set(1, 1, 1); pass.add(wall);
  const opening = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.4, 4.0), K.mat(T, '#14100c')); opening.position.set(0, 1.7, 0); pass.add(opening);
  g.add(pass); S.pass = pass;
  // far columns of A runners (Run_Carry) + elephants (real cut-out, side view)
  S.runners = Array.from({ length: RUN_N }, (_, i) => { const r = B.aPerson(T, i % 2 ? 'worker' : 'casual', { i, height: 1.62, cloth: ['#6a4a2e', '#2e3a5a', '#8a6a3c', '#5a4a30'][i % 4] }); g.add(r); return r; });
  S.elephants = [0, 1, 2].map(() => { const e = K.cutout(T, S, 'elephant', { length: 5.0, shadow: 0.9, maxPx: 768 }); g.add(e); return e; });
  scene.add(g); S.road = g;
}

function buildHam(T, S) {
  const { THREE, scene } = T;
  const g = new THREE.Group(); g.position.set(HAM[0], 0, HAM[2]);
  const gm = new THREE.Mesh(new THREE.PlaneGeometry(400, 160), new THREE.MeshStandardMaterial({ color: '#58703a', roughness: 1 })); gm.rotation.x = -Math.PI / 2; gm.receiveShadow = true; g.add(gm);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(400, 4.6), new THREE.MeshStandardMaterial({ color: '#8a6a44', roughness: 1 })); road.rotation.x = -Math.PI / 2; road.position.y = 0.02; g.add(road);
  g.add(K.mountains(T, { seed: 'c09s06-hm', n: 12, x0: -60, dx: 26, z: -34, depth: 20, h: [14, 30], r: [10, 18], color: '#4a5c4a' }));
  g.add(K.forest(T, { seed: 'c09s06-hf', n: 40, area: [-60, -30, 60, -8], kinds: ['round', 'palm'], h: [3, 6], color: '#3f6a30' }));
  S.hamTrees = K.forest(T, { seed: 'c09s06-hf2', n: 40, area: [-60, 7, 60, 26], kinds: ['round', 'palm'], h: [3, 6], color: '#3f6a30' }); g.add(S.hamTrees);
  const mk = (kind, o) => B.bPerson(T, kind, { outline: false, ...o });
  // team 1 (front, near the camera): 3 B + hammock prop; team 2 (behind): 2 A + 1 B rider
  S.team1 = [0, 1, 2].map((i) => { const p = mk('carrier', { skin: B.SKIN[i + 1], top: ['#2e3a5a', '#6a4a2e', '#3a4a3a'][i], wrap: ['#a89870', '#6a5a3c', '#8a7a50'][i] }); g.add(p); return p; });
  S.ham1 = B.hammockProp(T); g.add(S.ham1);
  S.team2c = [0, 1].map((i) => { const a = B.aPerson(T, 'worker', { i: i + 4, height: 1.62, cloth: ['#6a4a2e', '#2e3a5a'][i] }); g.add(a); return a; });
  S.team2r = mk('carrier', { skin: B.SKIN[0], top: '#5a4a30', wrap: '#a89870' }); g.add(S.team2r);
  S.ham2 = B.hammockProp(T); g.add(S.ham2);
  S.hamFar = Array.from({ length: 4 }, (_, i) => { const a = B.aPerson(T, 'casual', { i: i + 2, height: 1.6 }); g.add(a); return a; });
  S.puffs = [0, 1, 2].map(() => { const s = K.texSprite(T, K.puffTex(T, 'c09s06-swap', '220,210,190'), 1.4, 1.4, { opacity: 0 }); g.add(s); return s; });
  // lying orientation: head toward +x, face up, local +x -> world +z
  const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0));
  S.lieQ = new THREE.Quaternion().setFromRotationMatrix(m);
  scene.add(g); S.ham = g;
}

// ---------------------------------------------------------------------------------------
// CAMP: Tam Điệp by lantern light (b3)
// ---------------------------------------------------------------------------------------
const campH = (x, z) => 0.15 * (K.vnoise(x / 6, z / 6) - 0.5) + 3.5 * K.smooth((Math.abs(z) - 22) / 20) + 4.0 * K.smooth((x - 26) / 20);
const SEATS = [[-3.0, -5.0, 0], [3.0, -5.0, 0], [-3.0, -2.8, Math.PI], [3.0, -2.8, Math.PI], [-3.0, 2.2, 0], [3.0, 2.2, 0], [-3.0, 4.4, Math.PI], [3.0, 4.4, Math.PI]];

function buildCamp(T, S) {
  const { THREE, scene } = T;
  const g = new THREE.Group(); g.position.set(CAMP[0], 0, CAMP[2]);
  ground(T, g, { w: 150, d: 110, nx: 90, nz: 66, hf: campH, col: (x, z, y) => [0.24 + 0.04 * K.vnoise(x / 4, z / 4), 0.3, 0.17], x: 10 });
  g.add(K.forest(T, { seed: 'c09s06-cf', n: 50, area: [-50, -46, 60, -26], hf: campH, kinds: ['conifer', 'round'], h: [4, 8], color: '#2a4a30' }));
  // tents in an arc behind the tables (one InstancedMesh)
  const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), vv = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
  const TENTS = [[-14, -12], [-8, -14], [0, -15], [8, -14], [14, -12], [-14, 12], [-6, 14], [6, 14], [14, 12]];
  const tg = new THREE.ConeGeometry(3.6 * 0.72, 2.6, 4); tg.rotateY(Math.PI / 4); tg.translate(0, 1.3, 0);
  const tI = new THREE.InstancedMesh(tg, K.mat(T, '#a89878'), TENTS.length); tI.castShadow = true;
  TENTS.forEach(([x, z], i) => { qq.setFromAxisAngle(up, (x * 0.13) % 1); vv.set(x, campH(x, z), z); m4.compose(vv, qq, sc); tI.setMatrixAt(i, m4); });
  g.add(tI);
  // tables with square leaf cakes + peach jars (instanced)
  const wood = K.mat(T, '#6a4a2a'), cake = K.mat(T, '#3e6a3a', { flat: false }), jar = K.mat(T, '#a8a090', { flat: false }), pink = K.mat(T, '#f4a0b8', { flat: false, emissive: '#3a1020' });
  const TZ = [-3.9, 3.3];
  TZ.forEach((z) => { const tb = new THREE.Mesh(new THREE.BoxGeometry(11, 0.12, 1.3), wood); tb.position.set(0, 0.42, z); tb.receiveShadow = true; g.add(tb); });
  const legI = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 0.42, 1.1), wood, 4);
  const cakeI = new THREE.InstancedMesh(new THREE.BoxGeometry(0.32, 0.2, 0.32), cake, 10);
  const jarI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.11, 0.3, 8), jar, 4);
  const blI = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 7, 5), pink, 24);
  const brI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.012, 0.016, 0.8, 4), K.mat(T, '#4a3020'), 4);
  let li = 0, ci = 0, ji = 0, bi = 0, ri = 0;
  const put = (I, idx, x, y, z, ry = 0) => { qq.setFromAxisAngle(up, ry); vv.set(x, y, z); m4.compose(vv, qq, sc); I.setMatrixAt(idx, m4); };
  TZ.forEach((z) => {
    for (const x of [-5, 5]) put(legI, li++, x, 0.21, z);
    for (let i = 0; i < 5; i++) put(cakeI, ci++, -4 + i * 2, 0.58, z + (i % 2 ? 0.2 : -0.2), 0.3 * i);
    for (const x of [-2.4, 2.4]) {
      put(jarI, ji++, x, 0.63, z); put(brI, ri++, x, 0.95, z);
      for (let k = 0; k < 6; k++) put(blI, bi++, x + 0.22 * Math.sin(k * 2.1), 1.0 + 0.1 * ((k * 5) % 3) + 0.03 * k, z + 0.18 * Math.cos(k * 2.1));
    }
  });
  g.add(legI, cakeI, jarI, blI, brI);
  // lanterns on poles: poles + lantern bodies instanced, glow sprites + two real point lights
  S.lampP = [[-8, -8], [8, -8], [-11.5, 0], [11.5, 0], [-3.5, -0.3], [3.5, -0.3], [0, -0.3]];
  // review m18: not street lights. A short bamboo pole with a crossbar and a red paper lantern HANGING from its end
  // (elongated, ribbed look from the stretch), warm orange glow.
  const poleI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.04, 0.05, 2.4, 5), K.mat(T, '#5a4226'), S.lampP.length);
  const barI = new THREE.InstancedMesh(new THREE.BoxGeometry(0.7, 0.05, 0.05), K.mat(T, '#5a4226'), S.lampP.length);
  const lanI = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 10, 8), new THREE.MeshStandardMaterial({ color: '#e8602a', emissive: '#e8602a', emissiveIntensity: 0.9, roughness: 0.6 }), S.lampP.length);
  S.lamps = S.lampP.map(([x, z], i) => {
    put(poleI, i, x, 1.2, z); put(barI, i, x + 0.3, 2.38, z);
    sc.set(1, 1.55, 1); put(lanI, i, x + 0.55, 2.0, z); sc.set(1, 1, 1);
    const gl = T.glow('#ff8a40', 2.6, 0.7); gl.position.set(x + 0.55, 2.0, z); g.add(gl); return gl;
  });
  g.add(barI);
  g.add(poleI, lanI);
  S.campL1 = new THREE.PointLight('#ffb060', 0, 34, 1.4); S.campL1.position.set(-4, 3.4, 0); g.add(S.campL1);
  S.campL2 = new THREE.PointLight('#ffb060', 0, 34, 1.4); S.campL2.position.set(5.5, 3.0, 1.5); g.add(S.campL2);
  // people: 8 seated A, 2 tray carriers A, Quang Trung B
  S.seat = SEATS.map((_, i) => { const a = B.aPerson(T, i % 3 === 1 ? 'worker' : 'casual', { i: i + 1, height: 1.6 - 0.02 * (i % 3), cloth: ['#6a4a2e', '#2e3a5a', '#5a4a30', '#3a4a3a'][i % 4] }); g.add(a); return a; });
  S.trays = [0, 1].map((i) => { const a = B.aPerson(T, 'female', { i: i + 2, height: 1.55 }); const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.05, 12), K.mat(T, '#b08a50')); tray.position.set(0, 1.02, 0.34); a.add(tray); const cb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.22), cake); cb.position.set(0, 1.1, 0.34); a.add(cb); g.add(a); return a; });
  S.qt3 = B.bPerson(T, 'quangtrung'); const cup = B.cupProp(T); K.attach(S.qt3, 'handR', cup); S.cup = cup; g.add(S.qt3);
  S.stars3 = K.starfield(T, { n: 260, seed: 'c09s06-stars' }); scene.add(S.stars3);
  scene.add(g); S.camp = g;
}

// ---------------------------------------------------------------------------------------
// TL: Thăng Long in spring (b4)
// ---------------------------------------------------------------------------------------
const tlH = (x, z) => 0.12 * (K.vnoise(x / 6, z / 6) - 0.5);
const TL_TREES = [[-8, -8], [-3, -9], [2, -7.8], [7, -8.6], [-9, 9], [9, 9.5]];

function buildTL(T, S) {
  const { THREE, scene } = T;
  const g = new THREE.Group(); g.position.set(TL[0], 0, TL[2]);
  const gm = new THREE.Mesh(new THREE.PlaneGeometry(300, 220), new THREE.MeshStandardMaterial({ color: '#6a8a48', roughness: 1 })); gm.rotation.x = -Math.PI / 2; gm.receiveShadow = true; g.add(gm);
  const street = new THREE.Mesh(new THREE.PlaneGeometry(120, 7), new THREE.MeshStandardMaterial({ color: '#a88a64', roughness: 1 })); street.rotation.x = -Math.PI / 2; street.position.set(0, 0.03, 0); g.add(street);
  const wallM = K.mat(T, '#b4a284'), roofM = K.mat(T, '#5a4638', { side: THREE.DoubleSide });
  // city wall with a gate (street runs along x, the gate stands across it at x = 12)
  const w1 = new THREE.Mesh(new THREE.BoxGeometry(2.4, 5.2, 28), wallM); w1.position.set(14, 2.6, -17); w1.castShadow = true; g.add(w1);
  const w2 = new THREE.Mesh(new THREE.BoxGeometry(2.4, 5.2, 28), wallM); w2.position.set(14, 2.6, 17); w2.castShadow = true; g.add(w2);
  for (const z of [-4.2, 4.2]) { const tw = new THREE.Mesh(new THREE.BoxGeometry(4.6, 6.4, 4.2), wallM); tw.position.set(14, 3.2, z); tw.castShadow = true; g.add(tw); }
  const lint = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.2, 5), wallM); lint.position.set(14, 5.6, 0); g.add(lint);
  const rf = new THREE.Mesh(K.saddleRoof(T, 6.4, 13, 2.2, 0.9), roofM); rf.rotation.y = Math.PI / 2; rf.position.set(14, 6.7, 0); rf.castShadow = true; g.add(rf);
  // peach trees (trunk + ONE instanced blossom cloud each, bursting in stepped frames)
  const tm = K.mat(T, '#4a3020'), bm = K.mat(T, '#f4a8bc', { flat: false, emissive: '#3a1020' });
  const BL = 14;
  S.peach = TL_TREES.map(([x, z]) => {
    const t = new THREE.Group(); t.position.set(x, 0, z);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.17, 2.0, 6), tm); tr.position.y = 1.0; t.add(tr);
    const rr = T.rng('c09s06-peach' + x);
    const base = Array.from({ length: BL }, () => [(rr() - 0.5) * 2.4, 2.0 + rr() * 1.6, (rr() - 0.5) * 2.4, 0.3 + 0.22 * rr()]);
    const I = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), bm, BL); I.castShadow = true; I.frustumCulled = false; t.add(I);
    t.userData = { I, base }; g.add(t); return t;
  });
  // the Qing camp outside the walls: folded flat tents (one InstancedMesh) and the standing tents they were (one InstancedMesh, scaled away)
  const fm = K.mat(T, '#6a7280');
  const FOLD = Array.from({ length: 10 }, (_, i) => [52 + (i % 5) * 6.5, -22 + Math.floor(i / 5) * 8 - (i % 5) * 1.0, 0.2 * i]);
  S.fold = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 0.35, 2.0), fm, FOLD.length);
  { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(1.6, 1.6, 1.6), up = new THREE.Vector3(0, 1, 0);
    FOLD.forEach(([x, z, r], i) => { q.setFromAxisAngle(up, r); v.set(x, 0.28, z); m.compose(v, q, sc); S.fold.setMatrixAt(i, m); }); }
  g.add(S.fold);
  const sg = new THREE.ConeGeometry(4.2 * 0.72, 3.0, 4); sg.rotateY(Math.PI / 4); sg.translate(0, 1.5, 0);
  S.standI = new THREE.InstancedMesh(sg, K.mat(T, '#7a8290'), FOLD.length); S.standI.castShadow = true; S.standI.frustumCulled = false; S.FOLD = FOLD; g.add(S.standI);
  S.farCol = Array.from({ length: 5 }, (_, i) => { const a = B.aPerson(T, 'casual', { i, height: 1.6, cloth: '#6a7280', pants: '#4a5058' }); g.add(a); return a; });
  // marchers (8 A) with ochre pennants on 3, townspeople (6 A) with peach branches, drummer (B) + drum
  S.pg = K.pennantGeos(T, 1.0, 0.5);
  const pm = penMat(T);
  S.march = Array.from({ length: 8 }, (_, i) => {
    const a = B.aPerson(T, i % 3 === 1 ? 'worker' : 'casual', { i: i + 1, height: 1.62, cloth: ['#7a5a30', '#8a6a3c', '#6a4a2e', '#a8883c'][i % 4] });
    if (i % 3 === 0) { const f = B.pennantFlag(T, S.pg, pm.map, 2.6); f.position.set(0.36, 0, 0.12); a.add(f); a.userData.flag = f; }   // pole stays vertical beside the walker (never tilts toward anyone, rule 42)
    g.add(a); return a;
  });
  S.town = Array.from({ length: 6 }, (_, i) => {
    const a = B.aPerson(T, i % 2 ? 'female' : 'casual', { i: i + 3, height: i % 2 ? 1.55 : 1.62, cloth: ['#c86a8c', '#e8e0cc', '#6a8aa8', '#d8a838', '#8a6a44', '#a8c8a0'][i] });
    K.attach(a, 'handR', B.peachProp(T, 3, true)); g.add(a); return a;
  });
  S.drummer = B.bPerson(T, 'drummer'); const dsL = B.stickProp(T), dsR = B.stickProp(T); K.attach(S.drummer, 'handL', dsL); K.attach(S.drummer, 'handR', dsR); g.add(S.drummer);
  S.drum = B.drumStand(T, 0.6); g.add(S.drum);
  scene.add(g); S.tl = g;
}

// ---------------------------------------------------------------------------------------
// RIDE: the coast road to Phú Xuân (b5), FEST: today
// ---------------------------------------------------------------------------------------
const rdH = (x, z) => 0.25 * (K.vnoise(x / 7, z / 7) - 0.5) + (z > 7 ? -2.4 * K.smooth((z - 7) / 6) : 0) + (z < -8 ? 5 * K.smooth((-z - 8) / 20) : 0);
const GATE_X = 92;

function buildRide(T, S) {
  const { THREE, scene } = T;
  const g = new THREE.Group(); g.position.set(RIDE[0], 0, RIDE[2]);
  ground(T, g, { w: 260, d: 120, nx: 120, nz: 50, hf: rdH, col: (x, z, y) => (Math.abs(z) < 1.8 ? [0.52, 0.42, 0.28] : y < -0.3 ? [0.62, 0.55, 0.38] : [0.3 + 0.05 * K.vnoise(x / 5, z / 5), 0.42, 0.2]), x: 50, z: 0 });
  S.rdWater = K.waterPlane(T, { w: 320, d: 80, color: '#6a96a6', opacity: 0.9, repeat: [30, 8] }); S.rdWater.position.set(50, -1.2, 40); g.add(S.rdWater);
  g.add(K.forest(T, { seed: 'c09s06-rd', n: 60, area: [-40, -34, 130, -8], hf: rdH, kinds: ['palm', 'round'], h: [4, 7], color: '#3f6a30' }));
  // relay posts along the road
  const pm = K.mat(T, '#5a3a22');
  S.posts = Array.from({ length: 7 }, (_, i) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.6, 6), pm); p.position.set(10 + i * 16, 1.3, -2.6); g.add(p); const l = B.lanternProp(T); l.position.set(10 + i * 16, 2.7, -2.6); g.add(l); return p; });
  // Phú Xuân gate: two posts, a roof, steps
  const gt = new THREE.Group(); gt.position.set(GATE_X, 0, 0);
  for (const z of [-3.2, 3.2]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 5, 8), K.mat(T, '#6a3a24', { flat: false })); c.position.set(0, 2.5, z); c.castShadow = true; gt.add(c); }
  const rf = new THREE.Mesh(K.saddleRoof(T, 3.6, 9, 1.8, 0.8), K.mat(T, '#4a3a30', { side: THREE.DoubleSide })); rf.rotation.y = Math.PI / 2; rf.position.y = 5.0; gt.add(rf);
  const stp = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.3, 9), K.mat(T, '#8a8a80')); stp.position.set(1.8, 0.15, 0); gt.add(stp);
  g.add(gt);
  S.horse = B.horseR(T); g.add(S.horse);
  S.rider = B.bPerson(T, 'rider'); S.horse.add(S.rider);
  S.branchM = B.peachProp(T, 4, true); K.attach(S.rider, 'handL', S.branchM);
  S.ngo = B.bPerson(T, 'ngohan'); g.add(S.ngo);
  S.branchN = B.peachProp(T, 4, true); K.attach(S.ngo, 'handR', S.branchN);
  S.horseShadow = K.shadowBlob(T, 1.6, 0.4); g.add(S.horseShadow);
  scene.add(g); S.ride = g;
}

function buildFest(T, S) {
  const { THREE, scene } = T;
  const g = new THREE.Group(); g.position.set(FEST[0], 0, FEST[2]);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(120, 80), new THREE.MeshStandardMaterial({ color: '#3a3024', roughness: 0.8 })); fl.rotation.x = -Math.PI / 2; g.add(fl);
  S.fl = [];
  const r = T.rng('c09s06-fest');
  for (let i = 0; i < 26; i++) { const x = -26 + 2.1 * i + r() * 0.8, y = 3.0 + r() * 3.4, z = -2 - r() * 26; const lb = B.lanternProp(T, i % 3 ? '#ffb860' : '#ffd890'); lb.position.set(x, y, z); lb.scale.setScalar(1.6); g.add(lb); const gl = T.glow('#ffb860', 4.2, 0.8); gl.position.copy(lb.position); g.add(gl); S.fl.push([lb, gl, y]); }
  S.fdrum = B.drumStand(T, 0.85); S.fdrum.position.set(7.2, 0, 3.5); S.fdrum.rotation.y = -Math.PI / 2; g.add(S.fdrum);
  S.fdr = B.bPerson(T, 'drummer', { top: '#c8a040' }); K.attach(S.fdr, 'handL', B.stickProp(T)); K.attach(S.fdr, 'handR', B.stickProp(T)); g.add(S.fdr);
  S.festLight = new THREE.PointLight('#ffb878', 0, 30, 1.4); S.festLight.position.set(4, 3.2, 6); g.add(S.festLight);
  scene.add(g); S.fest = g;
}

// ---------------------------------------------------------------------------------------
// palettes + cameras (pure)
// ---------------------------------------------------------------------------------------
const PAL = {};
function palFor(T, b, t) {
  if (b < 0) return PAL.dawn;
  if (b === 0) return PAL.gold;
  if (b === 1) return t < 15.3 ? PAL.cool : K.mixAtmo(T, PAL.cool, PAL.dusk, sseg(t, 15.5, 19.5));
  if (b === 2) return PAL.night;
  if (b === 3) return PAL.spring;
  return t < 8.6 ? PAL.golden : PAL.fest;
}
function setOf(b, t) {
  if (b < 0 || b === 0) return 'px';
  if (b === 1) return t < 7.7 ? 'road' : t < 15.25 ? 'ham' : 'road';
  if (b === 2) return 'camp';
  if (b === 3) return 'tl';
  return t < 8.6 ? 'ride' : 'fest';
}

// the hammock teams walk along +x at 1.5 m/s in the ham set (camera tracks them)
const HT = (t) => -10 + 1.5 * Math.max(0, t - 7.8);
function camFor(b, t) {
  if (b < 0) return { p: [14, 6.5, 24], l: [0, 8, -6], f: 42 };
  if (b === 0) {
    return K.camAt([
      { t: 0, p: [10, TOP + 3.0, 9.5], l: [0, TOP + 1.2, -5], f: 42 },
      { t: 8, p: [7, TOP + 2.5, 7.5], l: [0, TOP + 1.8, -5], f: 40 },
      { t: 15, p: [5.5, TOP + 2.2, 6.5], l: [0.5, TOP + 1.9, -4.5], f: 40 },
      { t: 19, p: [4.5, TOP + 2.0, 6.0], l: [1.2, TOP + 1.7, -4], f: 38 },
    ], t);
  }
  const R = ROAD, H = HAM;
  if (b === 1) {
    if (t < 7.7) return K.flyover({ pts: [[R[0] - 12, 15, R[2] + 14], [R[0] + 30, 12, R[2] + 12], [R[0] + 70, 11, R[2] + 8], [R[0] + 110, 10, R[2] + 9]], t0: 0, t1: 7.7, ahead: 0.12, f: 46 })(t);
    if (t < 15.25) { const x = HT(t); return { p: [H[0] + x - 0.5, 1.7, H[2] + 7.2], l: [H[0] + x + 1.8, 1.3, H[2]], f: 44 }; }
    return K.camAt([
      { t: 15.3, p: [R[0] + 98, 4.6, R[2] + 13], l: [R[0] + 120, 2.6, R[2] - 8], f: 44 },
      { t: 17.6, p: [R[0] + 126, 6.0, R[2] + 14], l: [R[0] + 148, 3.8, R[2] - 3], f: 44 },
      { t: 20, p: [R[0] + 130, 9.5, R[2] + 22], l: [R[0] + 166, 5.0, R[2] + roadZ(166)], f: 44 },
    ], t);
  }
  const C = CAMP;
  if (b === 2) {
    return K.camAt([
      { t: 0, p: [C[0] + 17, 3.4, C[2] + 13], l: [C[0] - 1, 1.2, C[2] - 0.5], f: 46 },
      { t: 5.2, p: [C[0] + 11, 2.4, C[2] + 11], l: [C[0] + 5, 1.4, C[2] - 0.4], f: 44 },
      { t: 6.4, p: [C[0] + 10.5, 2.3, C[2] + 10.5], l: [C[0] + 5.5, 1.4, C[2] - 0.4], f: 42 },
      { t: 10.4, p: [C[0] + 3, 2.2, C[2] + 8], l: [C[0] - 1, 1.0, C[2] - 0.8], f: 44 },
      { t: 15.4, p: [C[0] - 7, 2.4, C[2] + 8.5], l: [C[0] + 1, 1.1, C[2]], f: 46 },
      { t: 19, p: [C[0] - 14, 4.2, C[2] + 13], l: [C[0] + 6, 1.4, C[2] - 4], f: 46 },
    ], t);
  }
  const L = TL;
  if (b === 3) {
    // cuts (hidden by the dips at 5.9 and 9.1): street -> outside the walls (the folded camp) -> street again
    return K.camAt([
      { t: 0, p: [L[0] - 4, 3.2, L[2] + 14], l: [L[0] + 9, 2.2, L[2] - 0.5], f: 46 },
      { t: 5.8, p: [L[0] - 1, 3.4, L[2] + 13.5], l: [L[0] + 10, 2.4, L[2] - 0.5], f: 46 },
      { t: 5.95, p: [L[0] + 28, 4.0, L[2] + 9], l: [L[0] + 72, 1.0, L[2] - 26], f: 42 },
      { t: 9.0, p: [L[0] + 31, 4.2, L[2] + 8], l: [L[0] + 76, 1.0, L[2] - 28], f: 40 },
      { t: 9.15, p: [L[0] - 5, 3.4, L[2] + 13.5], l: [L[0] + 7, 2.4, L[2] - 1], f: 46 },
      { t: 23, p: [L[0] - 2, 3.6, L[2] + 14], l: [L[0] + 8, 2.6, L[2] - 1], f: 46 },
    ], t);
  }
  if (t < 8.6) {
    const R5 = RIDE;
    const hx = horseX(t);
    const follow = { p: [R5[0] + hx - 3.5, 1.9, R5[2] + 8.5], l: [R5[0] + hx + 1.5, 1.7, R5[2]], f: 46 };
    if (t < 6.4) return follow;
    const gate = { p: [R5[0] + GATE_X - 9.5, 2.3, R5[2] + 8.5], l: [R5[0] + GATE_X - 3.6, 1.7, R5[2] - 0.2], f: 44 };
    return K.mixPose(follow, gate, sseg(t, 6.4, 7.6));
  }
  const Fx = FEST;
  return K.camAt([
    { t: 8.6, p: [Fx[0] - 3, 2.4, Fx[2] + 13], l: [Fx[0] + 3, 2.8, Fx[2] - 6], f: 46 },
    { t: 19, p: [Fx[0] - 0.5, 2.6, Fx[2] + 11.5], l: [Fx[0] + 4, 2.9, Fx[2] - 6], f: 46 },
  ], t);
}
// the messenger gallops at 11 m/s and slows to a stop in front of the Phú Xuân gate (x = GATE_X - 3)
const horseX = (t) => (t < 6.4 ? 8 + 11 * t : GATE_X - 6 - 7.6 * (1 - B.outQuad(seg(t, 6.4, 7.4))));
const horseV = (t) => (t < 6.4 ? 1 : 1 - sseg(t, 6.4, 7.4));

// ---------------------------------------------------------------------------------------
// per-frame helpers
// ---------------------------------------------------------------------------------------
function poseQT1(S, b, t) {
  const st = step(t, 12), q = S.qt;
  place(q, QT[0], TOP + 0.4, QT[1], 0);
  if (b !== 0 || t < CUE1[1] + 0.4) { B.poseB(q, 'stand', st, {}); return; }
  if (t < CUE1[3] + 0.2) { B.poseBBlend(q, 'stand', 'raise', sseg(t, CUE1[1] + 0.4, CUE1[1] + 1.3), st, {}, { speed: 0.7 }); return; }
  const k = sseg(t, CUE1[3] + 0.2, CUE1[3] + 1.0);
  B.poseBBlend(q, 'raise', 'point', k, st, { speed: 0.7 }, { dir: 0 });
  q.rotation.y = lerp(0, Math.PI * 0.5, k);
}

// ---------------------------------------------------------------------------------------
export default {
  id: 'c09s06',
  mode: '3d',
  images: { elephant: 'c09/elephant', peach: 'c09/peach_blossom', drum: 'c09/tay_son_drum' },
  ambient: { name: 'wind', vol: 0.12 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Bấm để thấy vua Quang Trung', hotspot: { x: 960, y: 440 },
      sfx: [{ at: 0.3, name: 'wind', opts: { vol: 0.15, dur: 4 } }, { at: 2.0, name: 'chirp', opts: { vol: 0.2 } }, ...[6.0, 6.6, 7.2].map((at) => ({ at, name: 'thud', opts: { size: 'big', pitch: 0.75, vol: 0.4 } })), { at: 8.0, name: 'whoosh', opts: { vol: 0.2 } }, { at: 12.0, name: 'chime', opts: { vol: 0.3 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Xem đoàn quân đi thật nhanh', hotspot: { x: 1350, y: 480 },
      sfx: [{ at: 0.5, name: 'wind', opts: { vol: 0.18, dur: 4 } }, ...[3.0, 3.7, 4.4, 5.1, 5.8, 6.5, 8.6, 9.4, 10.2, 11.0].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.2 } })), { at: 7.7, name: 'whoosh', opts: { vol: 0.2 } }, { at: 10.0, name: 'whoosh', opts: { vol: 0.2 } }, { at: 14.0, name: 'whoosh', opts: { vol: 0.2 } }, ...[15.2, 15.8, 16.4].map((at) => ({ at, name: 'thud', opts: { size: 'small', pitch: 0.6, vol: 0.3 } })), { at: 18.0, name: 'chirp', opts: { vol: 0.2 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Xem quân Tây Sơn ăn Tết sớm', hotspot: { x: 1000, y: 560 },
      sfx: [{ at: 0.5, name: 'fire', opts: { vol: 0.12, dur: 6 } }, { at: 4.0, name: 'chime', opts: { vol: 0.25 } }, ...[6.0, 6.5, 7.0].map((at) => ({ at, name: 'pop', opts: { vol: 0.2 } })), { at: 12.0, name: 'thud', opts: { size: 'big', pitch: 0.8, vol: 0.3 } }, { at: 16.0, name: 'whoosh', opts: { vol: 0.2 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Xem hoa đào Thăng Long nở', hotspot: { x: 960, y: 420 },
      sfx: [{ at: 0.5, name: 'chirp', opts: { vol: 0.2 } }, { at: 2.0, name: 'whoosh', opts: { vol: 0.2, pitch: 0.8 } }, ...[9.0, 9.8, 10.6, 11.4].map((at) => ({ at, name: 'thud', opts: { size: 'big', pitch: 0.8, vol: 0.3 } })), { at: 9.2, name: 'hum', opts: { vol: 0.12 } }, ...[10.0, 11.0, 12.0].map((at) => ({ at, name: 'sparkle', opts: { vol: 0.2 } })), { at: 14.4, name: 'chime', opts: { vol: 0.3 } }] },
    { id: 'b5', duration: DUR[4], hint: 'Xem cành đào về Phú Xuân', hotspot: { x: 680, y: 510 },
      sfx: [...[1.0, 1.6, 2.2, 2.8, 3.4, 4.0, 4.6, 5.2].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.25 } })), { at: 3.0, name: 'wind', opts: { vol: 0.15, dur: 3 } }, { at: 7.4, name: 'chime', opts: { vol: 0.3 } }, { at: 10.0, name: 'chime', opts: { vol: 0.3 } }, { at: 14.0, name: 'chime', opts: { vol: 0.3, pitch: 1.2 } }, { at: 16.0, name: 'thud', opts: { size: 'big', pitch: 0.7, vol: 0.35 } }, { at: 16.2, name: 'hum', opts: { vol: 0.12 } }] },
    { id: 'b6', duration: DUR[5], hint: 'Xem lại cả chương nhỏ', hotspot: { x: 960, y: 420 }, recap: { title: 'Tóm tắt', at: { 0: 12, 1: 10, 2: 11, 3: 14, 4: 15 } },
      sfx: [...B.recapSfx(5, DUR[5]), { at: 22.0, name: 'chirp', opts: { vol: 0.2 } }] },
  ],

  init3d(T, S) {
    const { THREE } = T;
    S.A = K.atmosphere(T, { preset: 'dawn', shadowBox: 34 });
    const mk = (name, base, p) => { PAL[name] = { ...K.preset(base), ...p }; };
    mk('dawn', 'dawn', { top: '#2a3050', mid: '#e8a070', bot: '#2a2420', fog: '#a08a80', density: 0.011, key: '#ffb078', keyI: 1.5, hemiI: 0.9, sunDir: [-0.5, 0.12, -1], sunAmt: 0.9, exposure: 1.3 });
    mk('gold', 'golden', { top: '#3a4a7a', mid: '#f4b878', bot: '#4a3a2a', fog: '#d8b088', density: 0.0045, key: '#ffd090', keyI: 3.2, hemiSky: '#c8d0e0', hemiGround: '#6a5a40', hemiI: 1.5, sunDir: [-0.55, 0.3, 0.65], sunAmt: 0.4, sunGlow: 0.4, exposure: 1.15 });
    mk('cool', 'day', { top: '#5a82b4', mid: '#e8dcc0', bot: '#6a7a54', fog: '#c0c8c0', density: 0.0035, key: '#fff0d0', keyI: 2.7, hemiI: 1.1, sunDir: [0.4, 0.55, 0.7], sunAmt: 0.2, exposure: 1.1 });
    mk('cool2', 'day', { top: '#5a82b4', mid: '#e8dcc0', bot: '#6a7a54', fog: '#c0c8c0', density: 0.004, key: '#fff0d0', keyI: 2.6, hemiI: 1.15, sunDir: [0.4, 0.5, 0.7], sunAmt: 0.2, exposure: 1.1 });
    mk('dusk', 'dusk', { top: '#2a2c54', mid: '#e0885a', bot: '#2a2024', fog: '#7a5a60', density: 0.006, key: '#ffa068', keyI: 1.9, hemiI: 0.85, sunDir: [-1, 0.1, 0.2], sunAmt: 0.9, exposure: 1.2 });
    mk('night', 'night', { top: '#0a1230', mid: '#2a3a68', bot: '#10141e', fog: '#1c2848', density: 0.006, key: '#a8b8e8', keyI: 0.8, hemiSky: '#6a7ab0', hemiGround: '#3a2a20', hemiI: 1.3, stars: 0.6, exposure: 1.6 });
    mk('spring', 'day', { top: '#6a9ad0', mid: '#f8e8d0', bot: '#7a9a60', fog: '#d8e0d0', density: 0.0035, key: '#fff4dc', keyI: 3.0, hemiI: 1.35, sunDir: [-0.45, 0.62, 0.6], sunAmt: 0.0, exposure: 1.1 });
    mk('golden', 'golden', { top: '#2a3a6a', mid: '#f2a868', bot: '#3a2a20', fog: '#d09870', density: 0.0045, key: '#ffc078', keyI: 3.2, hemiSky: '#c8c8e0', hemiGround: '#6a5a40', hemiI: 1.45, sunDir: [-0.5, 0.32, 0.75], sunAmt: 0.0, exposure: 1.2 });
    mk('fest', 'night', { top: '#080a18', mid: '#1c2040', bot: '#0c0c12', fog: '#14182c', density: 0.008, key: '#ffd8a0', keyI: 0.7, hemiSky: '#8a7ab0', hemiGround: '#2a1a10', hemiI: 0.8, stars: 0.5, exposure: 1.4 });
    S.lowQ = T.quality < 0.75;
    buildPX(T, S); buildRoad(T, S); buildHam(T, S); buildCamp(T, S); buildTL(T, S); buildRide(T, S); buildFest(T, S);
    S.v1 = new THREE.Vector3(); S.s3 = new THREE.Vector3(); S.m4 = new THREE.Matrix4(); S.q4 = new THREE.Quaternion(); S.up = new THREE.Vector3(0, 1, 0);
  },

  init(S, g) { K.bindImages(S, g); },

  render3d(T, b, t, S) {
    const time = T.time, st = step(t, 12);
    const set = setOf(b, t);
    S.festLight.intensity = set === 'fest' ? 16 + 2 * Math.sin(time * 5) : 0;
    S.px.visible = set === 'px'; S.road.visible = set === 'road'; S.ham.visible = set === 'ham'; S.camp.visible = set === 'camp';
    S.tl.visible = set === 'tl'; S.ride.visible = set === 'ride'; S.fest.visible = set === 'fest';
    S.stars3.visible = set === 'camp'; S.campL1.intensity = set === 'camp' ? 12 + 1.5 * Math.sin(time * 7) : 0; S.campL2.intensity = set === 'camp' ? 14 + 1.5 * Math.sin(time * 6.1 + 1) : 0;
    const cam = camFor(b, t);
    K.setCam(T, cam, time, set === 'ham' ? 0.05 : 0.1);
    const anchor = { px: PX, road: [ROAD[0] + 120, 0, ROAD[2]], ham: [HAM[0] + HT(t), 0, HAM[2]], camp: CAMP, tl: TL, ride: [RIDE[0] + horseX(Math.min(t, 8)), 0, RIDE[2]], fest: FEST }[set];
    const P = palFor(T, b, t);
    K.applyAtmosphere(T, S.A, P, { anchor, keyDist: 55 });

    // ======================= PX (intro, b1)
    if (set === 'px') {
      K.setWater(S.pxWater, -0.35, time);
      poseQT1(S, b, t);
      S.qt.visible = b === 0;
      S.offs.forEach((o, i) => {
        place(o, OFF[i][0], TOP + 0.4, -3.1 + OFF[i][1], Math.PI);
        const bow = b === 0 ? sseg(t, CUE1[1] + 0.7, CUE1[1] + 1.5) * (1 - sseg(t, CUE1[2] - 0.2, CUE1[2] + 0.4)) : 0;
        if (b === 0 && t >= CUE1[2] + 0.2) B.poseA(o, 'cheer', time, { speed: 1, phase: i * 0.3 });
        else B.poseA(o, bow > 0.02 ? 'bow' : 'stand', time, { phase: i * 0.7, lean: 0.35 * bow });
        o.visible = b === 0 && i < (S.lowQ ? 4 : 6);
      });
      S.pxBanners.forEach((f, i) => {
        const raise = b === 0 ? sseg(t, 8.0, 8.9) : b > 0 ? 1 : 0;
        f.userData.pen.position.y = lerp(2.1, 4.1, raise);
        f.userData.pen.geometry = S.pxPen[Math.floor(st * 4 + i) % 3];
      });
    }

    // ======================= ROAD (b2 flyover + elephants)
    if (set === 'road') {
      K.setWater(S.roadWater, -1.1, time);
      const tt = b === 1 ? (t < 7.7 ? t : 8 + (t - 15.3)) : 0;
      S.runners.forEach((r, i) => {
        const x = runX(i, tt) - 12 * (b === 1 && t >= 15.3 ? 1 : 0);
        const z = roadZ(x) + (i % 2 ? 1.1 : -1.1);
        place(r, x, roadH(x, z), z, Math.PI / 2 - 0.1 * Math.cos(x / 38));
        B.poseA(r, 'runCarry', time, { speed: 1.2, phase: i * 0.37 });
        r.visible = x < 164 && !(b === 1 && t >= 15.3 && x < 100) && Math.abs(ROAD[0] + x - T.camera.position.x) > 12;
      });
      S.elephants.forEach((e, i) => {
        const x = 114 + 5.6 * i + 1.0 * (b === 1 ? (t < 7.7 ? t : 8 + (t - 15.3)) : 0), z = -9 + (i % 2) * 2.0;
        e.position.set(x, roadH(x, z) + 0.02, z);
        K.poseCutout(e, { t: time, facing: 'right', walk: { hz: 0.9, amp: 0.02 }, breathe: 0.01, light: 1.0 });
        e.visible = b === 1;
      });
    }

    // ======================= HAM (b2 close shot)
    if (set === 'ham') {
      const x0 = HT(t);
      const swap = t >= 11.8;
      // team 1 walks along +x on the road, the pole on the shoulders of the rear and front carrier (camera side), the third lies IN the hammock
      const rear = swap ? 2 : 0, rider = swap ? 0 : 2;
      const sh = 0.25;     // pole z = their camera-side shoulder
      const carrier = (p, x, ph) => { place(p, x, 0, 0, Math.PI / 2); B.poseB(p, 'pole', time, { speed: 0.85, phase: ph, side: -1 }); };
      carrier(S.team1[1], x0 + 1.15, 0.0);
      carrier(S.team1[rear], x0 - 1.15, 0.5);
      S.ham1.position.set(x0, 1.36, sh); S.ham1.rotation.set(0, Math.PI / 2, 0);
      const ry = S.team1[rider];
      B.poseB(ry, 'lie', time, {});
      ry.quaternion.copy(S.lieQ);
      ry.position.set(x0 - 0.8, 0.8 + 0.012 * Math.sin(time * 6.5), sh);
      // team 2 (behind, farther from the camera): 2 A carriers + 1 B rider lying in a hammock
      const x2 = x0 - 6.0, z2 = -5.5;
      S.team2c.forEach((a, i) => { place(a, x2 + (i ? 1.15 : -1.15), 0, z2, Math.PI / 2); B.poseA(a, 'walk', time, { speed: 0.85, phase: i * 0.5 }); a.visible = !S.lowQ; });
      S.ham2.position.set(x2, 1.32, z2 + 0.2); S.ham2.rotation.set(0, Math.PI / 2, 0); S.ham2.visible = !S.lowQ;
      B.poseB(S.team2r, 'lie', time, {}); S.team2r.quaternion.copy(S.lieQ); S.team2r.position.set(x2 - 0.8, 0.82, z2 + 0.2); S.team2r.visible = !S.lowQ;
      // far runners on the field behind (A, Run_Carry)
      S.hamFar.forEach((a, i) => { const x = x0 - 22 + i * 10 + 3.0 * (t - 7.8); place(a, x, 0, -13 - (i % 2) * 3, Math.PI / 2); B.poseA(a, 'runCarry', time, { speed: 1.2, phase: i * 0.4 }); a.visible = !S.lowQ || i < 2; });
      // the swap: three soft puffs at the old rider spot (stepped)
      S.puffs.forEach((s2, i) => { const k = seg(t, 11.8 + i * 0.08, 12.5 + i * 0.08); s2.visible = k > 0 && k < 1; s2.position.set(x0 - 0.2 + (i - 1) * 0.6, 1.2 + k * 0.8, sh + 0.3); const z = 0.8 + k * 1.2; s2.scale.set(z, z, 1); s2.material.opacity = 0.5 * (1 - k); });
      S.team1.forEach((p) => { p.visible = true; });
    }

    // ======================= CAMP (b3)
    if (set === 'camp') {
      S.lamps.forEach((l, i) => { l.material.opacity = 0.75 + 0.1 * Math.sin(time * 6 + i * 1.7); });
      // seated soldiers (A) eat; at the end they rise and walk off north (toward -x) into the night
      S.seat.forEach((a, i) => {
        const [x, z, ry] = SEATS[i];
        const rise = 15.9 + 0.12 * (i % 4) + 0.08 * (i >> 2);
        const drop = B.poseA(a, b === 2 ? 'sitUp' : 'sit', time, { at: rise, after: 'Walk', afterSpeed: 0.85, phase: i * 0.2 });
        const wk = Math.max(0, t - (rise + 1.3));
        const px = x - 1.3 * wk;
        place(a, px, campH(px, z) - drop + 0.02, z, wk > 0 ? -Math.PI / 2 : ry);
      });
      // tray carriers walk along the tables
      S.trays.forEach((a, i) => { const u = (time * 0.09 + i * 0.5) % 1, x = i ? lerp(9, -9, u) : lerp(-9, 9, u), z = i ? 7.2 : -8.6; place(a, x, campH(x, z), z, i ? -Math.PI / 2 : Math.PI / 2); B.poseA(a, 'carry', time, { speed: 0.8, phase: i * 0.5 }); });
      // Quang Trung at the east end of the tables, facing west: toast, then points north (to the left)
      const q = S.qt3;
      place(q, 7.2, 0, -0.3, -Math.PI / 2);
      if (t < 6.0) B.poseB(q, 'stand', st, {});
      else if (t < 8.6) B.poseBBlend(q, 'stand', 'toast', sseg(t, 6.0, 6.8), st, {}, { speed: 0.6 });
      else B.poseBBlend(q, 'toast', 'point', sseg(t, 8.6, 9.4), st, { speed: 0.6 }, { dir: 0 });
      S.cup.visible = t >= 5.8 && t < 9.0;
    }

    // ======================= TL (b4)
    if (set === 'tl') {
      const bloom = (k) => sseg(t, 8.8 + 0.5 * k, 9.9 + 0.5 * k);
      S.peach.forEach((p, i) => {
        const k = Math.floor(bloom(i) * 4) / 4, { I, base } = p.userData;
        base.forEach(([x, y, z, r], j) => { const f = k > (j / 14) * 0.95 ? k : 0; S.v1.set(x, y, z); S.s3.set(Math.max(0.0001, r * f), Math.max(0.0001, r * f), Math.max(0.0001, r * f)); S.m4.compose(S.v1, S.q4, S.s3); I.setMatrixAt(j, S.m4); });
        I.instanceMatrix.needsUpdate = true;
      });
      // the Qing camp outside the walls: tents stand at first, are folded (stepped) by ~2.4 s
      S.FOLD.forEach(([x, z, r], i) => { const k = sseg(t, 1.2 + 0.18 * i, 2.2 + 0.18 * i), f = Math.max(0.0001, 1 - k); S.q4.setFromAxisAngle(S.up, r); S.v1.set(x, 0, z); S.s3.set(f, f, f); S.m4.compose(S.v1, S.q4, S.s3); S.standI.setMatrixAt(i, S.m4); });
      S.standI.instanceMatrix.needsUpdate = true;
      // far column (>= 90 m from the camera): tiny, walking north into the haze
      S.farCol.forEach((a, i) => { place(a, 100 + 4 * i, 0, -50 - 3 * i - 1.6 * Math.max(0, t - 5.0), Math.PI); B.poseA(a, 'walk', time, { speed: 0.8, phase: i * 0.3 }); a.visible = t > 5.0 && t < 13 && !(S.lowQ && i > 2); });
      // marchers come through the gate (x = 14) along the street toward the camera, walking -x
      S.march.forEach((a, i) => {
        const x = 32 - 2.1 * i - 2.2 * Math.max(0, t - 0.3);
        place(a, x, 0, (i % 2 ? 1.1 : -1.1) + 0.2, -Math.PI / 2);
        B.poseA(a, 'walk', time, { speed: 0.95, phase: i * 0.27 });
        a.visible = i < (S.lowQ ? 5 : 8) && x < 21 && x > -26 && t < 8.7 + 4 * i;
        if (a.userData.flag) a.userData.flag.userData.pen.geometry = S.pg[Math.floor(st * 4 + i) % 3];
      });
      // townspeople line the street and cheer once the blossoms burst
      S.town.forEach((a, i) => {
        const x = -3 + 3.4 * i, z = i % 2 ? 3.9 : -3.9;
        place(a, x, 0, z, i % 2 ? Math.PI : 0);
        B.poseA(a, t < 8.7 ? 'stand' : 'cheer', time, { speed: 1, phase: i * 0.37 });
        a.visible = i < (S.lowQ ? 4 : 6);
      });
      // the drummer (B) beats a drum on a stand: skin facing him
      S.drum.position.set(5.5, 0, -3.9); S.drum.rotation.set(0, Math.PI, 0);
      place(S.drummer, 5.5, 0, -5.0, 0);
      B.poseB(S.drummer, t >= 8.7 ? 'drum' : 'stand', st, { speed: 1.9 });
    }

    // ======================= RIDE (b5 ride + gate)
    if (set === 'ride') {
      K.setWater(S.rdWater, -1.2, time);
      const hx = horseX(t), vel = horseV(t);
      const bounce = B.poseHorseR(S.horse, hx * 0.62, vel, time);
      S.horse.position.set(hx, bounce, 0.7); S.horse.rotation.set(0, 0, 0);
      B.poseB(S.rider, 'ride', st, { lean: 0.22 + 0.1 * vel });
      place(S.rider, 0.12, S.horse.userData.saddleY + 0.02, 0, Math.PI / 2);
      S.horseShadow.position.set(hx, 0.03, 0.7); S.horseShadow.scale.set(1.5, 1, 1);
      S.branchM.visible = t < 7.5;
      // Ngọc Hân waits beside the gate steps, then holds out both hands for the branch
      const rc = sseg(t, 6.6, 7.5);
      place(S.ngo, GATE_X - 2.4, 0.3, 0.5, -Math.PI / 2);
      B.poseB(S.ngo, 'stand', st, {});
      const J = S.ngo.userData.J;
      J.arms[0].sh.rotation.set(-1.15 * rc, 0, -0.12); J.arms[1].sh.rotation.set(-1.15 * rc, 0, 0.12); J.arms[0].el.rotation.set(-0.6 * rc, 0, 0); J.arms[1].el.rotation.set(-0.6 * rc, 0, 0);
      J.head.rotation.x = 0.12 * rc;
      S.branchN.visible = t >= 7.5;
    }
    if (set === 'fest') {
      S.fl.forEach(([lb, gl, y], i) => { const sway = 0.1 * Math.sin(time * 0.9 + i); lb.position.y = y + sway; gl.position.y = y + sway; gl.material.opacity = 0.7 + 0.12 * Math.sin(time * 5 + i * 1.3); });
      place(S.fdr, 5.6, 0, 3.5, Math.PI / 2);
      B.poseB(S.fdr, t >= 14.5 ? 'drum' : 'stand', st, { speed: 1.9 });
    }
  },

  render(g, b, t, S) {
    const ctx = g.ctx;
    if (b < 0) {
      g.text.era('Năm 1789', g.p(t, 0.2, 1.4), { sub: 'gần 240 năm trước' });
      K.motes(g, 'c09s06-intro', '#ffd8a0', 30, 0.3);
      return;
    }
    if (b === 0) {
      g.text.era('Cuối năm 1788', g.p(t, 0.2, 1.2) * (1 - g.p(t, 4.5, 5.5)), { sub: 'Phú Xuân' });
      if (S.qt) K.pin(g, 'vua Quang Trung · hình minh họa', S.qt, 190, { alpha: win(t, 6.8, 14.4, 0.8), size: 28, border: '#ffd27a' });
      // map inset: Phú Xuân (south), Thăng Long (north), "quân Thanh" over Thăng Long
      const a = win(t, 0.8, 5.8, 0.8) + win(t, 13.8, 18.4, 0.8) * 0;
      if (a > 0.01) {
        ctx.save(); ctx.globalAlpha = a;
        ctx.translate(1440, 210);
        ctx.fillStyle = 'rgba(216,195,152,0.95)'; ctx.fillRect(0, 0, 330, 500);
        ctx.strokeStyle = 'rgba(80,50,20,0.8)'; ctx.lineWidth = 5; ctx.strokeRect(0, 0, 330, 500);
        ctx.fillStyle = '#98b070'; ctx.beginPath(); ctx.moveTo(60, 40); ctx.quadraticCurveTo(170, 20, 230, 70); ctx.quadraticCurveTo(250, 150, 190, 210); ctx.quadraticCurveTo(160, 300, 210, 380); ctx.quadraticCurveTo(250, 450, 180, 480); ctx.quadraticCurveTo(130, 400, 130, 330); ctx.quadraticCurveTo(120, 220, 110, 150); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#7a8a98'; ctx.beginPath(); ctx.arc(150, 80, 40, 0, TAU); ctx.fill();
        ctx.fillStyle = '#c8a030'; ctx.beginPath(); ctx.arc(190, 380, 14, 0, TAU); ctx.fill();
        ctx.fillStyle = '#2a2018'; ctx.font = `700 28px ${K.FONT}`; ctx.textAlign = 'center';
        ctx.fillText('Thăng Long', 165, 140); ctx.fillText('Phú Xuân', 215, 430);
        ctx.fillStyle = '#4a5460'; ctx.font = `700 26px ${K.FONT}`; ctx.fillText('quân Thanh', 150, 86);
        ctx.restore();
      }
      return;
    }
    if (b === 1) {
      if (t < 7.7) {
        g.text.era('Từ Phú Xuân ra Thăng Long', g.p(t, 0.2, 1.0) * (1 - g.p(t, 4, 5)));
        K.chip(g, 'Phú Xuân → Thăng Long', 960, 205, { size: 36, alpha: win(t, 0.6, 7.0, 0.7), border: '#ffd27a' });
      }
      K.dip(g, Math.max(win(t, 7.2, 7.7, 0.5), win(t, 15.0, 15.4, 0.5)));
      if (t >= 7.8 && t < 15.2) {
        K.chip(g, 'hai người khiêng, một người nghỉ', 960, 205, { size: 36, alpha: win(t, 8.6, 14.6, 0.7), border: '#ffd27a' });
        K.chip(g, 'đổi phiên', 960, 270, { size: 32, alpha: win(t, 11.5, 14.4, 0.5), border: '#c8c8d0', icon: '🔄' });
        if (S.team1) K.pin(g, 'người nghỉ trong võng', { x: HAM[0] + HT(t) - 0.3, y: 1.1, z: HAM[2] }, 190, { alpha: win(t, 9.2, 11.6, 0.5), size: 26, border: '#c8c8d0' });
      }
      if (t >= 15.3) {
        K.chip(g, 'có cả voi', 960, 205, { size: 36, alpha: win(t, 15.8, 17.6, 0.6), border: '#ffd27a' });
        const f = g.p(t, 17.3, 18.0);
        if (f > 0.01) {
          ctx.save(); ctx.globalAlpha = f;
          ctx.fillStyle = 'rgba(8,12,24,0.66)'; ctx.fillRect(560, 712, 800, 30);
          const gr = ctx.createLinearGradient(560, 0, 1360, 0); gr.addColorStop(0, '#8a6a3a'); gr.addColorStop(1, '#ffcf7a');
          ctx.fillStyle = gr; ctx.fillRect(560, 712, 800 * g.p(t, 17.3, 19.5, 'inOutSine'), 30);
          ctx.strokeStyle = 'rgba(255,214,140,0.8)'; ctx.lineWidth = 2; ctx.strokeRect(560, 712, 800, 30);
          ctx.restore();
          K.chip(g, 'hàng trăm ki-lô-mét', 960, 770, { size: 30, alpha: f, border: '#ffcf7a' });
        }
      }
      return;
    }
    if (b === 2) {
      g.text.era('Tam Điệp', g.p(t, 0.2, 1.0) * (1 - g.p(t, 4, 5)), { sub: 'ngày cuối năm' });
      K.chip(g, '30 Tết: ăn Tết trước', 960, 205, { size: 38, alpha: win(t, 1.0, 5.4, 0.6), border: '#ffd27a', icon: '🏮' });
      K.chip(g, 'hẹn mùng 7 vào Thăng Long', 960, 205, { size: 36, alpha: win(t, 6.8, 10.6, 0.6), border: '#ffd27a', icon: '🎋' });
      if (S.qt3) K.pin(g, 'vua Quang Trung', S.qt3, 150, { alpha: win(t, 5.8, 10.0, 0.6), size: 26, border: '#ffd27a' });
      K.chip(g, 'đoàn quân lại lên đường', 960, 205, { size: 34, alpha: win(t, 16.0, 19.0, 0.5), border: '#c8c8d0' });
      return;
    }
    if (b === 3) {
      g.text.era('Mùng 5 Tết Kỷ Dậu', g.p(t, 0.2, 1.0) * (1 - g.p(t, 4, 5)), { sub: 'năm 1789' });
      if (t >= 5.7 && t < 9.0) K.chip(g, 'doanh trại đã gấp lại, quân Thanh rút về', 960, 205, { size: 32, alpha: win(t, 6.5, 8.2, 0.4), border: '#c8c8d0' });
      K.dip(g, Math.max(win(t, 5.6, 5.9, 0.3), win(t, 8.8, 9.1, 0.3)));
      const pc = win(t, 11.0, 17.8, 0.8);
      K.photoCard(g, 'peach', 1560, 360, 340, { alpha: pc, rot: 0.03, caption: 'ảnh thật · hoa đào' });
      K.chip(g, 'Em có biết không?', 960, 150, { size: 36, alpha: win(t, CUE4[3], CUE4[4] + 0.2, 0.4), border: '#ffd27a', icon: '💡' });
      // calendar tiles: the promise (mùng 7) and the arrival (mùng 5)
      const ca = win(t, CUE4[4] + 0.4, 22.8, 0.7);
      if (ca > 0.01) {
        ctx.save(); ctx.globalAlpha = ca;
        const tile = (x, label, sub, col) => { ctx.fillStyle = 'rgba(250,240,220,0.95)'; ctx.fillRect(x, 640, 180, 150); ctx.fillStyle = col; ctx.fillRect(x, 640, 180, 44); ctx.fillStyle = '#fff'; ctx.font = `700 26px ${K.FONT}`; ctx.textAlign = 'center'; ctx.fillText(sub, x + 90, 672); ctx.fillStyle = '#2a2018'; ctx.font = `900 76px ${K.FONT}`; ctx.fillText(label, x + 90, 764); };
        tile(630, '7', 'hẹn', '#b8962e'); tile(1110, '5', 'đã tới!', '#4a8a46');
        ctx.fillStyle = '#ffd27a'; ctx.font = `700 34px ${K.FONT}`; ctx.fillText('sớm hơn 2 ngày', 960, 722);
        ctx.restore();
      }
      return;
    }
    if (b === 4) {
      if (t < 8.6) {
        g.text.era('Chuyện kể rằng', g.p(t, 0.2, 1.0) * (1 - g.p(t, 3, 4)));
        K.chip(g, 'cành đào về Phú Xuân', 960, 205, { size: 36, alpha: win(t, 1.2, 7.6, 0.6), border: '#f4a0b8', icon: '🌸' });
        if (S.ngo) K.pin(g, 'bà Ngọc Hân · hình minh họa', S.ngo, 190, { alpha: win(t, 7.2, 8.0, 0.4), size: 26, border: '#f4a0b8' });
      }
      K.dip(g, win(t, 8.1, 8.7, 0.6));
      if (t >= 8.7) {
        K.photoCard(g, 'drum', 620, 430, 480, { alpha: g.p(t, 9.0, 9.8), rot: -0.02, caption: 'ảnh thật · trống thời Tây Sơn' });
        K.chip(g, 'Lễ hội Gò Đống Đa: mùng 5 Tết mỗi năm', 960, 790, { size: 34, alpha: g.p(t, 10.0, 10.8), border: '#ffd27a', icon: '🏮' });
      }
    }
  },
};
