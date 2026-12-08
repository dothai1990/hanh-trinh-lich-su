/**
 * scenes/c09/s05.js — c09s05 "Ba lần thắng Nguyên Mông" (thế kỷ 13, khoảng 750 năm trước), three.js (mode '3d').
 *
 * Role:      intro: dawn mist over the curved roof of a Trần hall; b1 a parchment relief map of Asia: an amber
 *            wash spreads in four steps (the Mongol empire), three rider icons trot across it and stop at the
 *            border of Đại Việt as the year chips 1258 / 1285 / 1288 pop; a tiny Trần hall rises on Đại Việt;
 *            b2 the Diên Hồng hall by lantern light: the Thượng hoàng (B) asks a question, the elders sit on
 *            mats (2 B + 8 A, backs to the camera), then ALL stand, raise open hands and the gold word "Đánh!"
 *            appears while the camera swings round to face them; b3 Trần Hưng Đạo (B, "hình minh họa") reads a
 *            map scroll, stands and points to the hills, cut to the village: two B carriers with shoulder poles
 *            and a line of 8 A villagers carry rice up the hill path, a rounded buffalo is led along, the granary
 *            doors close and the smoke stops ("vườn không nhà trống"); b4 a painted relief diorama of the Bạch Đằng
 *            mouth seen from above: stake dots, a tide band, grey ship tokens glide in over the stakes, the ochre
 *            tokens lead them in and turn back, the tide shrinks and the grey tokens stop and tilt, then turn north
 *            and fade (tokens only: no cracks, no people, no fire); b5 a present-day dig by the river (4 A
 *            archaeologists kneel and dig, two carry buckets, stake tips come out of the mud), cut to a dark museum
 *            plinth with the REAL stake photo (c09/bach_dang_stakes) + a 2D scale bar, then the Kiếp Bạc temple
 *            photo; b6 engine recap montage (beat.recap = { title: 'Tóm tắt' }).
 * People:    A (glTF crowd, scenes/c09/_lib_b.js): 8 elders (SitDown held -> StandUp -> Victory), 8 villagers
 *            (Walk_Carry), 4 archaeologists (PickUp held + sway, Walk). B (rounded): Thượng hoàng, 2 front elders,
 *            Trần Hưng Đạo (read -> stand -> point), 2 pole carriers. Never more than 3 B in one frame.
 * Real images (rule D): c09/bach_dang_stakes (hero card, b5), c09/kiep_bac_temple (b5 end). Everything else has
 *            no usable photo and is built in three.js.
 * Inputs:    3D scene contract (js/core/three3d.js); kit js/fx3d (K); ./_lib_b.js (B); CUE* = sentence starts from
 *            the narration mp3 lengths (content/narration/c09.json + manifest); DUR = beat lengths.
 * Outputs:   default export scene module.
 * Invariants: render3d/render are pure functions of (b, t); render3d resets everything it animates and never
 *            creates/disposes objects; people stand on surfaces (feet at the terrain/floor height); labels y <= ~850.
 *            Child safety (storyboard 8.3): no weapons anywhere, the other side is only map riders and ship
 *            tokens (no faces), no fire, no cracks, never "chìm / đắm / đâm".
 * Failure:   without WebGL the engine shows its friendly 2D frame; render() tolerates g.three = null.
 */
import * as K from '../../js/fx3d/index.js';
import * as B from './_lib_b.js';

const { TAU, clamp, lerp, seg, sseg, win, step } = K;

const DUR = [23, 21, 18, 22, 22, 23];
const CUE1 = [0.3, 9.7, 12.3, 19.1];
const CUE2 = [0.3, 7.9, 11.8, 14.4, 17.7];
const CUE3 = [0.3, 3.5, 9.1, 12.5];
const CUE4 = [0.3, 4.6, 10.1, 15.3, 18.4];
const CUE5 = [0.3, 6.6, 9.2, 10.7, 15.5];

const MAP = [0, 0, 0], HALL = [700, 0, 0], VIL = [-700, 0, 0], DIO = [0, 0, 700], DIG = [0, 0, -700], MUS = [700, 0, 700];
const at = (o, p) => ({ x: o[0] + p[0], y: o[1] + p[1], z: o[2] + p[2] });

// ---------------------------------------------------------------------------------------
// map of Asia (b1)
// ---------------------------------------------------------------------------------------
const MAPW = 38, MAPD = 24;
const mapPt = (u, v) => [MAP[0] + (u - 0.5) * MAPW, 0.56, MAP[2] + (v - 0.5) * MAPD];
const DV = mapPt(0.78, 0.66);                      // Đại Việt
const RIDER_FROM = [[0.12, 0.2], [0.1, 0.34], [0.16, 0.47]];
const RIDER_TO = [[0.7, 0.5], [0.74, 0.48], [0.78, 0.5]];
const RIDER_AT = [13.0, 15.4, 17.7];

/** Stylised land of Asia on the 1024x660 canvas (a simple blob, not a geography lesson). */
function landPath(c, w, h) {
  const P = [[0, 0.1], [0.3, 0.02], [0.62, 0.04], [0.86, 0.12], [0.92, 0.3], [0.86, 0.46], [0.84, 0.62], [0.88, 0.72], [0.8, 0.8], [0.72, 0.74], [0.68, 0.6], [0.6, 0.52], [0.5, 0.62], [0.42, 0.74], [0.3, 0.6], [0.18, 0.62], [0.1, 0.72], [0, 0.7]];
  const n = P.length, mid = (a, b) => [(a[0] + b[0]) / 2 * w, (a[1] + b[1]) / 2 * h];
  c.beginPath();
  const m0 = mid(P[n - 1], P[0]);
  c.moveTo(m0[0], m0[1]);
  for (let i = 0; i < n; i++) { const m = mid(P[i], P[(i + 1) % n]); c.quadraticCurveTo(P[i][0] * w, P[i][1] * h, m[0], m[1]); }
  c.closePath();
}
function mapTex(c, w, h, rng) {
  B.paintParchment(c, w, h, rng);
  c.fillStyle = '#5a8aa0'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(255,255,255,0.05)'; c.fillRect(rng() * w, rng() * h, 60 + rng() * 80, 3); }
  landPath(c, w, h); c.fillStyle = '#b4be96'; c.fill();
  c.save(); landPath(c, w, h); c.clip();
  for (let i = 0; i < 120; i++) { c.fillStyle = `rgba(90,110,60,${0.05 + 0.04 * rng()})`; c.beginPath(); c.arc(rng() * w, rng() * h, 20 + rng() * 40, 0, TAU); c.fill(); }
  c.restore();
  landPath(c, w, h); c.strokeStyle = 'rgba(70,50,20,0.7)'; c.lineWidth = 4; c.stroke();
  // Đại Việt: slim green country on the south-east coast
  c.save(); landPath(c, w, h); c.clip();
  c.fillStyle = 'rgba(88,150,64,0.9)';
  c.beginPath(); c.moveTo(0.74 * w, 0.5 * h); c.quadraticCurveTo(0.8 * w, 0.46 * h, 0.85 * w, 0.52 * h); c.quadraticCurveTo(0.87 * w, 0.62 * h, 0.88 * w, 0.72 * h); c.quadraticCurveTo(0.84 * w, 0.84 * h, 0.78 * w, 0.8 * h); c.quadraticCurveTo(0.72 * w, 0.66 * h, 0.74 * w, 0.5 * h); c.closePath(); c.fill();
  c.restore();
  B.paintEdge(c, w, h);
}
function washTex(c, w, h, k) {      // amber wash, stage k = 1..4: how far the empire reaches (clipped to the land)
  c.save(); landPath(c, w, h); c.clip();
  const r = w * (0.2 + 0.17 * k);
  const gr = c.createRadialGradient(w * 0.08, h * 0.3, 10, w * 0.08, h * 0.3, r);
  gr.addColorStop(0, 'rgba(244,150,40,0.72)'); gr.addColorStop(0.82, 'rgba(244,150,40,0.66)'); gr.addColorStop(1, 'rgba(244,150,40,0)');
  c.fillStyle = gr; c.fillRect(0, 0, w, h);
  c.restore();
}
function riderTex(c, w, h) {
  c.clearRect(0, 0, w, h);
  c.lineJoin = 'round'; c.lineCap = 'round';
  const shapes = () => {
    c.beginPath(); c.ellipse(60, 74, 31, 14, 0, 0, TAU);                                   // horse body
    c.moveTo(84, 66); c.lineTo(98, 38); c.lineTo(110, 46); c.lineTo(94, 76);               // neck
    c.moveTo(98, 40); c.ellipse(108, 46, 13, 7, 0.7, 0, TAU);                              // head
    c.moveTo(30, 68); c.quadraticCurveTo(14, 70, 16, 92);                                  // tail
    c.moveTo(62, 62); c.lineTo(62, 38);                                                    // rider body
    c.moveTo(69, 28); c.arc(62, 28, 7, 0, TAU);                                            // rider head
  };
  const legs = () => { for (const x of [40, 50, 72, 82]) { c.moveTo(x, 84); c.lineTo(x - 2, 112); } };
  c.strokeStyle = '#f2e6c0'; c.lineWidth = 12; c.beginPath(); shapes(); legs(); c.stroke();
  c.fillStyle = '#2a1a10'; c.strokeStyle = '#2a1a10'; c.lineWidth = 7; c.beginPath(); shapes(); c.fill(); c.stroke(); c.beginPath(); legs(); c.stroke();
}

function buildMap(T, S) {
  const { THREE, scene } = T;
  const g = new THREE.Group(); g.position.set(MAP[0], 0, MAP[2]);
  const r = T.rng('c09s05-map');
  const top = new THREE.MeshStandardMaterial({ map: T.canvasTexture(1024, 660, (c) => mapTex(c, 1024, 660, r)), roughness: 1 });
  const side = K.mat(T, '#6a4a2a');
  const tile = new THREE.Mesh(new THREE.BoxGeometry(MAPW, 1, MAPD), [side, side, top, side, side, side]);
  tile.position.y = 0; tile.receiveShadow = true; g.add(tile);
  S.washes = [1, 2, 3, 4].map((k) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(MAPW, MAPD), new THREE.MeshBasicMaterial({ map: T.canvasTexture(1024, 660, (c) => washTex(c, 1024, 660, k)), transparent: true, opacity: 0, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.51 + k * 0.004; g.add(m); return m;
  });
  // relief bumps (mountains of the north and the west)
  const mm = K.mat(T, '#8a9a6a');
  const rm = T.rng('c09s05-mtn');
  for (let i = 0; i < 18; i++) {
    const u = 0.1 + rm() * 0.55, v = 0.1 + rm() * 0.4;
    const m = new THREE.Mesh(new THREE.ConeGeometry(0.35 + rm() * 0.5, 0.3 + rm() * 0.7, 5), mm);
    m.position.set((u - 0.5) * MAPW, 0.75, (v - 0.5) * MAPD); m.castShadow = true; g.add(m);
  }
  // rider icons (2D-looking sprites, stepped)
  const rt = T.canvasTexture(128, 128, (c) => riderTex(c, 128, 128));
  S.riders = [0, 1, 2].map(() => { const s = K.texSprite(T, rt, 2.4, 2.4, { fog: false }); s.center.set(0.5, 0.1); g.add(s); return s; });
  // Đại Việt glow + the tiny Trần hall that rises at the end
  S.dvGlow = T.glow('#b8ff90', 7, 0.4); S.dvGlow.position.set(DV[0] - MAP[0], 1.2, DV[2] - MAP[2]); g.add(S.dvGlow);
  const hall = new THREE.Group();
  const hb = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.2, 2.2), K.mat(T, '#8a6a40')); hb.position.y = 0.1;
  hall.add(hb);
  for (const [x, z] of [[-1.25, -0.8], [1.25, -0.8], [-1.25, 0.8], [1.25, 0.8]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.9, 6), K.mat(T, '#5a3a24')); p.position.set(x, 0.65, z); hall.add(p); }
  const hr = new THREE.Mesh(K.saddleRoof(T, 3.9, 3.0, 1.0, 0.5), new THREE.MeshStandardMaterial({ color: '#7a4a38', roughness: 0.9, flatShading: true, side: THREE.DoubleSide })); hr.position.y = 1.1; hall.add(hr);
  const rg = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.12, 0.2), K.mat(T, '#d8b050')); rg.position.y = 1.1 + 0.8; hall.add(rg);
  hall.position.set(DV[0] - MAP[0], 0.55, DV[2] - MAP[2]); hall.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  g.add(hall); S.miniHall = hall;
  scene.add(g); S.map = g;
}

// ---------------------------------------------------------------------------------------
// the Diên Hồng hall (intro, b2)
// ---------------------------------------------------------------------------------------
const HW = 30, HD = 22, FLOOR = 0.5;           // hall footprint and floor height
const DAIS = [0, FLOOR + 0.45, -8.5];
const SEATY = FLOOR + 0.04;                    // mat top
const ELD_B = [[-2.2, -4.3], [2.2, -4.3]];     // front elders (B)
const ELD_A = [[-4.8, -2.4], [-1.6, -2.4], [1.6, -2.4], [4.8, -2.4], [-4.8, -0.2], [-1.6, -0.2], [1.6, -0.2], [4.8, -0.2]];

function buildHall(T, S) {
  const { THREE, scene } = T;
  const g = new THREE.Group(); g.position.set(HALL[0], 0, HALL[2]);
  const wood = K.mat(T, '#6a4a30'), dark = K.mat(T, '#3a2618'), col = K.mat(T, '#5a3a24', { flat: false });
  // ground around
  const ground = new THREE.Mesh(new THREE.CircleGeometry(120, 32), K.mat(T, '#5a5a3a')); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; g.add(ground);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(HW, FLOOR, HD), wood); floor.position.y = FLOOR / 2; floor.receiveShadow = true; g.add(floor);
  // steps in front
  const st = new THREE.Mesh(new THREE.BoxGeometry(8, 0.25, 2), wood); st.position.set(0, 0.125, HD / 2 + 1); g.add(st);
  // columns (instanced)
  const cols = [];
  for (const x of [-13, -6.5, 6.5, 13]) for (const z of [-9.5, 0, 9.5]) cols.push([x, z]);
  const colM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.42, 0.5, 5.2, 10), col, cols.length);
  const m4 = new THREE.Matrix4();
  cols.forEach(([x, z], i) => { m4.makeTranslation(x, FLOOR + 2.6, z); colM.setMatrixAt(i, m4); });
  colM.castShadow = true; g.add(colM);
  // ceiling slab + curved roof (hip) + eaves
  const ceil = new THREE.Mesh(new THREE.BoxGeometry(HW - 0.5, 0.3, HD - 0.5), dark); ceil.position.y = FLOOR + 5.35; g.add(ceil);
  const roofM = new THREE.MeshStandardMaterial({ color: '#3e3028', roughness: 0.95, flatShading: true, side: THREE.DoubleSide });
  const roof = new THREE.Mesh(K.saddleRoof(T, HW + 5, HD + 4.5, 5.6, 1.6), roofM); roof.position.y = FLOOR + 5.4; roof.castShadow = true; g.add(roof);
  const eave = new THREE.Mesh(new THREE.BoxGeometry(HW + 3, 0.3, HD + 3), roofM); eave.position.y = FLOOR + 5.35; g.add(eave);
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(HW * 0.62, 0.35, 0.6), K.mat(T, '#9a7a34')); ridge.position.y = FLOOR + 5.4 + 5.6 * 0.78; g.add(ridge);
  // back wall with a hanging yellow cloth + dais + throne seat
  const bw = new THREE.Mesh(new THREE.BoxGeometry(HW, 5.2, 0.4), dark); bw.position.set(0, FLOOR + 2.6, -HD / 2 + 0.2); g.add(bw);
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(9, 4), K.mat(T, '#c8a030', { side: THREE.DoubleSide, flat: false })); cloth.position.set(0, FLOOR + 3.0, -HD / 2 + 0.5); g.add(cloth);
  const dais = new THREE.Mesh(new THREE.BoxGeometry(7, 0.45, 4.2), K.mat(T, '#7a5a38')); dais.position.set(DAIS[0], FLOOR + 0.225, DAIS[2]); g.add(dais);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.45, 1.2), K.mat(T, '#9a2a18', { flat: false })); seat.position.set(0, DAIS[1] + 0.225, DAIS[2]); g.add(seat);
  // straw mats in rows
  const mats = [];
  for (const z of [-4.3, -2.4, -0.2, 2.0]) for (let x = -6; x <= 6; x += 2.0) mats.push([x, z]);
  const matI = new THREE.InstancedMesh(new THREE.BoxGeometry(1.7, 0.04, 1.5), K.mat(T, '#b89a60'), mats.length);   // one draw call for all straw mats
  mats.forEach(([x, z], i) => { m4.makeTranslation(x, FLOOR + 0.02, z); matI.setMatrixAt(i, m4); });
  matI.receiveShadow = true; g.add(matI);
  // lanterns (emissive, instanced) + glow sprites
  S.lampPos = [[-9, 3.6, -3], [9, 3.6, -3], [-9, 3.6, 4], [9, 3.6, 4], [-4, 3.6, -8], [4, 3.6, -8]];
  S.lampGlow = S.lampPos.map((p) => { const lg = T.glow('#ffb860', 4.2, 0.85); lg.position.set(p[0], p[1], p[2]); g.add(lg); return lg; });
  const lm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshStandardMaterial({ color: '#ffb860', emissive: '#ff9a40', emissiveIntensity: 1.3, roughness: 0.6 }), S.lampPos.length);
  S.lampPos.forEach((p, i) => { m4.makeScale(1, 1.3, 1); m4.setPosition(p[0], p[1], p[2]); lm.setMatrixAt(i, m4); });
  g.add(lm);
  S.hallLight = new THREE.PointLight('#ffb060', 0, 40, 1.4); S.hallLight.position.set(0, 4.2, 0); g.add(S.hallLight);
  // people: Thượng hoàng + 2 front elders (B), 8 elders (A)
  S.thuong = B.bPerson(T, 'thuong', { robe: '#e6cf74' });
  S.thuong.position.set(DAIS[0], DAIS[1], DAIS[2]); g.add(S.thuong);
  S.eldB = ELD_B.map((p, i) => { const e = B.bPerson(T, i ? 'elderw' : 'elder', { outline: false }); e.position.set(p[0], SEATY, p[1]); e.rotation.y = Math.PI; g.add(e); return e; });
  const looks = [['#e8e0cc', '#7a5a34'], ['#8a6a44', '#3a2a1a'], ['#e8e0cc', '#7a5a34'], ['#6a5a40', '#3a2a1a']];
  S.eldA = ELD_A.map((p, i) => {
    const e = B.aPerson(T, 'elder', { i, height: 1.6 - 0.03 * (i % 3), cloth: looks[i % 4][0], band: looks[i % 4][1] });
    e.position.set(p[0], SEATY, p[1]); e.rotation.y = Math.PI; g.add(e); return e;
  });
  scene.add(g); S.hall = g;
}

// ---------------------------------------------------------------------------------------
// village + study (b3)
// ---------------------------------------------------------------------------------------
const pathZ = (x) => 5 + 4.5 * Math.sin(x * 0.07) - 0.06 * Math.max(0, x - 10);
const vilH = (x, z) => {
  let y = 0.2 * (K.vnoise(x / 8, z / 8) - 0.5);
  y += 13 * K.smooth((x - 12) / 48) * (0.75 + 0.5 * K.vnoise(x / 14, z / 14));
  y += 4.5 * K.smooth((-z - 6) / 22) * K.smooth((x + 20) / 30);
  return y;
};
function vilCol(x, z, y) {
  const d = Math.abs(z - pathZ(x));
  if (d < 1.6 && x > -10) return [0.5, 0.4, 0.26];
  const n = 0.05 * (K.vnoise(x / 3, z / 3) - 0.5);
  if (y > 8) return [0.34 + n, 0.46 + n, 0.22];
  return [0.34 + n, 0.5 + n, 0.22];
}
const VP = (u) => { const x = lerp(14, 58, u); return [x, pathZ(x)]; };          // villagers' path by progress

function buildVillage(T, S) {
  const { THREE, scene } = T;
  const g = new THREE.Group(); g.position.set(VIL[0], 0, VIL[2]);
  const q = T.quality < 0.75;
  g.add(K.terrain(T, { w: 150, d: 100, nx: q ? 70 : 110, nz: q ? 46 : 70, hf: vilH, col: vilCol, x: 20, z: 0 }));
  g.add(K.forest(T, { seed: 'c09s05-vf', n: 70, area: [-30, -34, 70, -8], hf: vilH, kinds: ['round', 'palm'], h: [3, 5.5], color: '#4a7a36', avoid: (x, z) => Math.abs(z - pathZ(x)) < 3 }));
  // houses (thatch) around the village + the granary on stilts
  S.houses = [[8, -3, 0.1], [16, 0, -0.2], [30, 1.5, 0.15], [40, -1, -0.1], [50, -6, 0.2], [2, 14, 0.2]];
  S.houses.forEach(([x, z, r]) => {
    const h = K.house(T, { roof: 'thatch', w: 3.6, d: 2.8, h: 2.1, wall: '#9a7a50', roofColor: '#b0924e', door: true });
    h.position.set(x, vilH(x, z), z); h.rotation.y = r; g.add(h);
  });
  const gr = K.house(T, { roof: 'thatch', w: 3.4, d: 3.0, h: 2.0, stilts: 1.3, wall: '#8a6a40', roofColor: '#b09a58', door: false });
  gr.position.set(23, vilH(23, 2), 2); g.add(gr); S.granary = gr;
  const dm = K.mat(T, '#4a3220');
  S.doors = [-1, 1].map((sx) => { const d = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.5, 0.08), dm); d.position.set(sx * 0.6, 1.3 + 0.75, 1.52); gr.add(d); d.userData.sx = sx; return d; });
  const dark = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.5), K.mat(T, '#120a06')); dark.position.set(0, 2.05, 1.505); gr.add(dark);
  // smoke over three houses
  const pt = K.puffTex(T, 'c09s05-smoke', '200,200,200');
  S.smoke = [0, 1, 2].map((i) => { const s = K.texSprite(T, pt, 2, 2, { opacity: 0 }); g.add(s); return s; });
  // study platform: low table, lantern, scroll
  const plat = new THREE.Mesh(new THREE.BoxGeometry(6, 0.5, 4.2), K.mat(T, '#7a5a38')); plat.position.set(-13, vilH(-13, 8) + 0.25, 8); g.add(plat);
  S.platY = vilH(-13, 8) + 0.5;
  const tb = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.8), K.mat(T, '#5a3a22')); tb.position.set(-11.4, S.platY + 0.4, 8); g.add(tb);
  for (const [dx, dz] of [[-0.6, -0.3], [0.6, -0.3], [-0.6, 0.3], [0.6, 0.3]]) { const lg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.4, 0.1), K.mat(T, '#5a3a22')); lg.position.set(-11.4 + dx, S.platY + 0.2, 8 + dz); g.add(lg); }
  const mapc = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.6), new THREE.MeshStandardMaterial({ map: T.canvasTexture(256, 128, (c) => { c.fillStyle = '#d8c398'; c.fillRect(0, 0, 256, 128); c.strokeStyle = '#6a8aa0'; c.lineWidth = 5; c.beginPath(); c.moveTo(20, 100); c.quadraticCurveTo(110, 30, 236, 60); c.stroke(); c.strokeStyle = 'rgba(70,40,10,0.6)'; c.lineWidth = 4; c.strokeRect(2, 2, 252, 124); }), roughness: 1 }));
  mapc.rotation.x = -Math.PI / 2; mapc.position.set(-11.4, S.platY + 0.47, 8); g.add(mapc);
  const lamp = B.lanternProp(T); lamp.position.set(-10.7, S.platY + 0.6, 7.7); g.add(lamp);
  S.lampV = T.glow('#ffb860', 2.4, 0.7); S.lampV.position.copy(lamp.position); g.add(S.lampV);
  // people: Trần Hưng Đạo (B), 2 pole carriers (B), 8 villagers (A), the buffalo + its leader
  S.hung = B.bPerson(T, 'hungdao'); g.add(S.hung);
  const sc = B.scrollProp(T); sc.position.set(0, S.hung.userData.J.P.torso * S.hung.userData.J.s * 0.55, S.hung.userData.J.P.torR * 1.4 * S.hung.userData.J.s); S.hung.userData.J.waist.add(sc); S.scroll = sc;
  S.carr = [0, 1].map((i) => {
    const c = B.bPerson(T, 'carrier', { outline: false, skin: B.SKIN[i + 1], height: 1.6 - 0.04 * i });
    const J = c.userData.J, pole = B.poleProp(T); pole.position.set(-(J.P.torR * 1.25 * J.s + 0.08), (J.P.torso + 0.02) * J.s, 0); J.waist.add(pole);
    g.add(c); return c;
  });
  S.vill = Array.from({ length: 8 }, (_, i) => {
    const kind = i % 3 === 1 ? 'worker' : i % 2 ? 'female' : 'casual';
    const v = B.aPerson(T, kind, { i, height: 1.58 - 0.03 * (i % 3), cloth: ['#6a4a2e', '#2e3a5a', '#d8cba8', '#5a4a30'][i % 4], cloth2: '#8a6a3c' });
    const sack = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), K.mat(T, '#e8dcb0', { flat: false })); sack.scale.set(1.1, 0.8, 0.9); sack.position.set(0, 1.0, 0.3); v.add(sack);
    g.add(v); return v;
  });
  S.buff = B.buffaloR(T); g.add(S.buff);
  S.leader = B.aPerson(T, 'casual', { i: 3, height: 1.55 }); g.add(S.leader);
  scene.add(g); S.vil = g;
}

// ---------------------------------------------------------------------------------------
// painted diorama of the Bạch Đằng mouth (b4): tokens only
// ---------------------------------------------------------------------------------------
const DW = 40, DD = 26;
const dioPt = (u, v) => [DIO[0] + (u - 0.5) * DW, 0.56, DIO[2] + (v - 0.5) * DD];
const MOUTH = [[0.6, 0.3], [0.67, 0.52], [0.58, 0.72]];

function dioTex(c, w, h, rng) {
  B.paintParchment(c, w, h, rng);
  c.fillStyle = '#6a9ab2';
  c.beginPath(); c.moveTo(0.52 * w, 0); c.lineTo(w, 0); c.lineTo(w, h); c.lineTo(0.5 * w, h); c.quadraticCurveTo(0.58 * w, 0.85 * h, 0.54 * w, 0.62 * h); c.quadraticCurveTo(0.6 * w, 0.4 * h, 0.52 * w, 0); c.closePath(); c.fill();
  c.save(); c.beginPath(); c.moveTo(0, 0); c.lineTo(0.52 * w, 0); c.quadraticCurveTo(0.6 * w, 0.4 * h, 0.54 * w, 0.62 * h); c.quadraticCurveTo(0.58 * w, 0.85 * h, 0.5 * w, h); c.lineTo(0, h); c.closePath(); c.clip();
  for (let i = 0; i < 110; i++) { c.fillStyle = `rgba(100,140,70,${0.05 + 0.05 * rng()})`; c.beginPath(); c.arc(rng() * w * 0.55, rng() * h, 20 + rng() * 40, 0, TAU); c.fill(); }
  c.restore();
  c.save(); c.beginPath(); c.moveTo(0, 0); c.lineTo(0.52 * w, 0); c.quadraticCurveTo(0.6 * w, 0.4 * h, 0.54 * w, 0.62 * h); c.quadraticCurveTo(0.58 * w, 0.85 * h, 0.5 * w, h); c.lineTo(0, h); c.closePath(); c.clip();
  for (let i = 0; i < 140; i++) { const x = rng() * w * 0.5, y = rng() * h; c.fillStyle = `rgba(70,110,50,${0.35 + 0.3 * rng()})`; c.beginPath(); c.moveTo(x, y - 14); c.lineTo(x + 10, y + 8); c.lineTo(x - 10, y + 8); c.closePath(); c.fill(); }
  c.restore();
  c.strokeStyle = '#5a8aa0'; c.lineWidth = 9;       // rivers
  MOUTH.forEach(([u, v], i) => { c.beginPath(); c.moveTo(0.08 * w, (0.1 + 0.3 * i) * h); c.quadraticCurveTo(0.3 * w, (0.3 + 0.2 * i) * h, u * w, v * h); c.stroke(); });
  c.strokeStyle = 'rgba(70,50,20,0.65)'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(0.52 * w, 0); c.quadraticCurveTo(0.6 * w, 0.4 * h, 0.54 * w, 0.62 * h); c.quadraticCurveTo(0.58 * w, 0.85 * h, 0.5 * w, h); c.stroke();
  B.paintEdge(c, w, h);
}
function tideTex(c, w, h) {
  const gr = c.createRadialGradient(w / 2, h / 2, 6, w / 2, h / 2, w / 2);
  gr.addColorStop(0, 'rgba(110,190,255,0.75)'); gr.addColorStop(0.8, 'rgba(110,190,255,0.6)'); gr.addColorStop(1, 'rgba(110,190,255,0)');
  c.fillStyle = gr; c.fillRect(0, 0, w, h);
  c.strokeStyle = 'rgba(230,245,255,0.8)'; c.lineWidth = 5; c.beginPath(); c.arc(w / 2, h / 2, w * 0.4, 0, TAU); c.stroke();
}

function buildDio(T, S) {
  const { THREE, scene } = T;
  const g = new THREE.Group(); g.position.set(DIO[0], 0, DIO[2]);
  const r = T.rng('c09s05-dio');
  const top = new THREE.MeshStandardMaterial({ map: T.canvasTexture(1024, 666, (c) => dioTex(c, 1024, 666, r)), roughness: 1 });
  const side = K.mat(T, '#6a4a2a');
  const tile = new THREE.Mesh(new THREE.BoxGeometry(DW, 1, DD), [side, side, top, side, side, side]); tile.receiveShadow = true; g.add(tile);
  // tide bands (one soft blue disc per mouth, scaled by the tide)
  const tt = T.canvasTexture(256, 256, (c) => tideTex(c, 256, 256));
  S.tides = MOUTH.map(([u, v]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tt, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; const p = dioPt(u, v); m.position.set(p[0] - DIO[0], 0.53, p[2] - DIO[2]); g.add(m); return m; });
  // stake dots: tiny dark cones in three clusters
  const per = T.quality < 0.75 ? 16 : 30;
  S.dots = new THREE.InstancedMesh(new THREE.ConeGeometry(0.1, 0.34, 5), K.mat(T, '#2a1c12'), per * 3);
  S.dotPos = [];
  const rd = T.rng('c09s05-dots');
  MOUTH.forEach(([u, v], mi) => { for (let i = 0; i < per; i++) { const p = dioPt(u, v); const a = rd() * TAU, d = Math.sqrt(rd()) * 1.9; S.dotPos.push([p[0] - DIO[0] + Math.cos(a) * d * 1.3, p[2] - DIO[2] + Math.sin(a) * d * 0.9, mi, rd()]); } });
  S.dots.frustumCulled = false;   // matrices change every frame (scale-in): keep the first-frame bounds from culling it
  g.add(S.dots);
  // ship tokens: 6 grey + 3 ochre
  const hull = K.hullGeo(T, 1.5, 0.5, 0.2, 0.1);
  const mk = (hullColor, sailColor) => { const t = new THREE.Group(); t.scale.setScalar(1.7); const hm = new THREE.Mesh(hull, K.mat(T, hullColor)); t.add(hm); const s = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.8), K.mat(T, sailColor, { side: THREE.DoubleSide })); s.position.set(0, 0.55, 0); s.rotation.y = Math.PI / 2; t.add(s); t.traverse((o) => { if (o.isMesh) o.castShadow = true; }); g.add(t); return t; };
  S.grey = Array.from({ length: 6 }, () => mk('#6a7078', '#b8bcc4'));
  S.ochre = Array.from({ length: 3 }, () => mk('#6a4a2a', '#d8a838'));
  S.greyMat = S.grey.map((t) => t.children.map((m) => m.material));
  // pennant tokens that line the banks at the end (ochre)
  const pg = K.pennantGeos(T, 0.7, 0.35); S.dpGeos = pg;
  const pm = new THREE.MeshStandardMaterial({ map: T.canvasTexture(64, 40, (c) => K.pennantTex(c, 64, 40)), side: THREE.DoubleSide, roughness: 1 });
  S.dpen = Array.from({ length: 8 }, (_, i) => { const f = new THREE.Group(); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.0, 4), K.mat(T, '#3a2a1a')); p.position.y = 0.5; const pen = new THREE.Mesh(pg[0], pm); pen.position.set(0.35, 0.85, 0); f.add(p, pen); f.userData.pen = pen; const u = 0.52 + 0.025 * (i % 2), v = 0.08 + i * 0.115; const q = dioPt(u - 0.01, v); f.position.set(q[0] - DIO[0], 0.55, q[2] - DIO[2]); g.add(f); return f; });
  scene.add(g); S.dio = g;
}

// ---------------------------------------------------------------------------------------
// the dig (b5, present day) and the museum plinth
// ---------------------------------------------------------------------------------------
const STAKES_AT = [[-1.6, 0.6], [0.4, 1.4], [2.0, -0.4], [-0.6, -1.6], [1.6, 2.6], [-2.6, -0.2]];
function mudTex(c, w, h, rng) {
  c.fillStyle = '#5a4a38'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 700; i++) { const v = 70 + Math.floor(rng() * 40); c.fillStyle = `rgba(${v},${v - 14},${v - 30},0.35)`; c.beginPath(); c.arc(rng() * w, rng() * h, 2 + rng() * 9, 0, TAU); c.fill(); }
}

function buildDig(T, S) {
  const { THREE, scene } = T;
  const g = new THREE.Group(); g.position.set(DIG[0], 0, DIG[2]);
  const r = T.rng('c09s05-mud');
  const mt = T.canvasTexture(256, 256, (c) => mudTex(c, 256, 256, r)); mt.wrapS = mt.wrapT = THREE.RepeatWrapping; mt.repeat.set(10, 10);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(140, 100), new THREE.MeshStandardMaterial({ map: mt, roughness: 0.55 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; g.add(ground);
  // far bank + river
  const bank = new THREE.Mesh(new THREE.PlaneGeometry(220, 120), new THREE.MeshStandardMaterial({ color: '#6a7a4a', roughness: 1 })); bank.rotation.x = -Math.PI / 2; bank.position.set(0, -0.02, -78); g.add(bank);
  S.digWater = K.waterPlane(T, { w: 220, d: 26, color: '#6a8a96', opacity: 0.9, repeat: [24, 3] }); S.digWater.position.set(0, -0.12, -22); g.add(S.digWater);
  g.add(K.forest(T, { seed: 'c09s05-dig', n: 30, area: [-70, -90, 70, -50], hf: () => 0, kinds: ['round', 'palm'], h: [4, 7], color: '#4a7a36' }));
  // peg + string grid
  const wood = K.mat(T, '#9a7a4a'), cord = K.mat(T, '#e8d8a8');
  const pegs = [[-4, -3], [4, -3], [4, 4], [-4, 4]];
  pegs.forEach(([x, z]) => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.1), wood); p.position.set(x, 0.25, z); g.add(p); });
  [[0, -3, 8, 0], [0, 4, 8, 0], [-4, 0.5, 7, Math.PI / 2], [4, 0.5, 7, Math.PI / 2], [0, 0.5, 8, 0]].forEach(([x, z, L, ry], i) => { const s = new THREE.Mesh(new THREE.BoxGeometry(L, 0.02, 0.02), cord); s.position.set(x, 0.4 - (i === 4 ? 0.05 : 0), z); s.rotation.y = ry; g.add(s); });
  // tarp + buckets + stake tips
  const tarp = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.08, 3), K.mat(T, '#3a6a8a')); tarp.position.set(7.5, 0.05, 2); tarp.rotation.y = 0.2; g.add(tarp);
  for (const [x, z] of [[6.4, 3.2], [8.4, 0.8], [9.0, 3.0]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.42, 10), K.mat(T, '#e0a028')); b.position.set(x, 0.21 + 0.1, z); g.add(b); }
  const sm = K.mat(T, '#4a3a28', { flat: false });
  S.stakeTips = STAKES_AT.map(([x, z], i) => { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 1.4, 8), sm); s.position.set(x, -0.5, z); s.rotation.set(0.06 * (i % 3 - 1), 0, 0.1 * ((i + 1) % 3 - 1)); s.castShadow = true; g.add(s); return s; });
  // archaeologists (A, modern clothes, hard hat shown) + a few B-free props
  const look = [{ cloth: '#cfcfc6', cloth2: '#e08a2a', pants: '#3a4a5a' }, { cloth: '#2a6a9a', cloth2: '#d8d8d0', pants: '#4a4a4a' }, { cloth: '#d8d0c0', cloth2: '#3a6a4a', pants: '#3a3a4a' }, { cloth: '#8a8a90', cloth2: '#e0c040', pants: '#2e3a4a' }];
  S.arch = look.map((l, i) => B.aPerson(T, 'worker', { i, height: 1.66 - 0.03 * (i % 2), hat: ['#e8c030', '#e8e8e8', '#e08a2a', '#e8c030'][i], ...l }));
  S.arch.forEach((a, i) => { g.add(a); if (i < 2) { const tw = B.trowelProp(T); K.attach(a, 'handR', tw); } else { const bk = B.bucketProp(T, i === 2 ? '#3a6a9a' : '#e0a028'); K.attach(a, 'handR', bk); } });
  scene.add(g); S.dig = g;
}

function buildMuseum(T, S) {
  const { THREE, scene } = T;
  const g = new THREE.Group(); g.position.set(MUS[0], 0, MUS[2]);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: '#15171c', roughness: 0.4, metalness: 0.2 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 14), new THREE.MeshStandardMaterial({ color: '#23252c', roughness: 1 })); wall.position.set(0, 7, -9); g.add(wall);
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.0, 1.8), new THREE.MeshStandardMaterial({ color: '#0e0f13', roughness: 0.6 })); plinth.position.set(-3.5, 0.5, 0); g.add(plinth);
  const sm = K.mat(T, '#4a3a28', { flat: false });
  [[-4.6, 1.5, 0.05], [-3.5, 1.9, 0], [-2.4, 1.6, -0.06]].forEach(([x, hh, lean]) => {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, hh, 8), sm); s.position.set(x, 1.0 + hh / 2, 0); s.rotation.z = lean; s.castShadow = true; g.add(s);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.34, 8), sm); tip.position.set(x - Math.sin(lean) * hh / 2, 1.0 + hh + 0.15, 0); g.add(tip);
  });
  S.museumLamp = T.glow('#ffe2b0', 9, 0.35); S.museumLamp.position.set(-3.5, 3.5, 3); g.add(S.museumLamp);
  S.museumLight = new THREE.PointLight('#ffd8a0', 0, 26, 1.5); S.museumLight.position.set(-3.5, 3.4, 3.2); g.add(S.museumLight);
  scene.add(g); S.mus = g;
}

// ---------------------------------------------------------------------------------------
// palettes + cameras (pure)
// ---------------------------------------------------------------------------------------
const PAL = {};
function palFor(b, t) {
  if (b < 0) return PAL.dawn;
  if (b === 0) return PAL.map;
  if (b === 1) return PAL.hall;
  if (b === 2) return PAL.vill;
  if (b === 3) return PAL.dio;
  if (b === 4) return t < 9 ? PAL.dig : PAL.mus;
  return PAL.map;
}
function setOf(b, t) {
  if (b < 0 || b === 1) return 'hall';
  if (b === 0) return 'map';
  if (b === 2) return 'vil';
  if (b === 3) return 'dio';
  return t < 9.2 ? 'dig' : 'mus';
}

function camFor(b, t) {
  if (b < 0) return { p: [HALL[0] + 3, 3.4, HALL[2] + 44], l: [HALL[0], 7.2, HALL[2]], f: 40 };
  if (b === 0) {
    return K.camAt([
      { t: 0, p: [MAP[0] + 1, 33, MAP[2] + 15], l: [MAP[0], 0, MAP[2] + 0.5], f: 44 },
      { t: 9, p: [MAP[0] + 4, 29, MAP[2] + 13], l: [MAP[0] + 2, 0, MAP[2] + 1], f: 42 },
      { t: 17.5, p: [DV[0] + 2.5, 19, DV[2] + 10], l: [DV[0] - 1, 0, DV[2] - 2], f: 40 },
      { t: 23, p: [DV[0] + 0.5, 13, DV[2] + 8], l: [DV[0], 0.6, DV[2]], f: 40 },
    ], t);
  }
  const H = HALL;
  if (b === 1) {
    return K.camAt([
      { t: 0, p: [H[0] + 3.0, 2.5, H[2] + 9.5], l: [H[0], 1.6, H[2] - 6.5], f: 44 },
      { t: 11.5, p: [H[0] + 1.5, 2.3, H[2] + 5.2], l: [H[0], 1.5, H[2] - 7.2], f: 44 },
      { t: 14.5, p: [H[0] + 9.7, 3.0, H[2] + 0.5], l: [H[0], 1.4, H[2] - 4], f: 44 },
      { t: 17.4, p: [H[0] + 8.5, 3.0, H[2] - 7.0], l: [H[0] - 0.3, 1.5, H[2] - 0.5], f: 48 },
      { t: 23, p: [H[0] + 9.5, 3.4, H[2] - 8.8], l: [H[0], 1.6, H[2] + 0.2], f: 50 },
    ], t);
  }
  const V = VIL;
  if (b === 2) {
    if (t < 3.5) return K.dolly({ from: { p: [V[0] - 12.5, 1.8, V[2] + 14.5], l: [V[0] - 13.1, 1.5, V[2] + 8], f: 40 }, to: { p: [V[0] - 11.0, 1.9, V[2] + 14], l: [V[0] - 12.6, 1.5, V[2] + 8], f: 40 }, t0: 0, t1: 3.5 })(t);
    return K.camAt([
      { t: 3.5, p: [V[0] + 5, 1.9, V[2] + 15.5], l: [V[0] + 22, 3.2, V[2] + 6], f: 46 },
      { t: 18, p: [V[0] + 11, 2.2, V[2] + 15], l: [V[0] + 30, 4.5, V[2] + 5], f: 46 },
    ], t);
  }
  const D = DIO;
  if (b === 3) {
    return K.camAt([
      { t: 0, p: [D[0] + 1, 36, D[2] + 17], l: [D[0] + 2, 0, D[2]], f: 44 },
      { t: 9, p: [D[0] + 5, 31, D[2] + 15], l: [D[0] + 5, 0, D[2] + 1], f: 42 },
      { t: 22, p: [D[0] + 7, 28, D[2] + 14], l: [D[0] + 6, 0, D[2] + 1], f: 42 },
    ], t);
  }
  if (t < 9.2) {
    return K.dolly({ from: { p: [DIG[0] - 7.5, 2.3, DIG[2] + 8.5], l: [DIG[0] + 0.5, 0.6, DIG[2]], f: 44 }, to: { p: [DIG[0] - 5.5, 2.6, DIG[2] + 7.5], l: [DIG[0] + 1.0, 0.7, DIG[2] + 0.5], f: 44 }, t0: 0, t1: 9 })(t);
  }
  const M2 = MUS;
  return K.camAt([
    { t: 9.2, p: [M2[0] - 6, 0.9, M2[2] + 8], l: [M2[0] - 3.5, 1.5, M2[2]], f: 44 },
    { t: 22, p: [M2[0] - 3.5, 1.8, M2[2] + 6.2], l: [M2[0] - 3.5, 1.9, M2[2]], f: 44 },
  ], t);
}

// ---------------------------------------------------------------------------------------
// per-frame helpers (pure)
// ---------------------------------------------------------------------------------------
const place = (C, x, y, z, ry = 0) => { C.position.set(x, y, z); C.rotation.set(0, ry, 0); };

function poseHall(S, b, t) {
  const st = step(t, 12);
  // Thượng hoàng speaks (B, seated on the throne block)
  B.poseB(S.thuong, 'talk', b === 1 ? st : 0, { seat: 0.45, phase: 0.2, speed: b === 1 && t > CUE2[2] && t < CUE2[3] + 0.5 ? 0.9 : 0.35 });
  S.thuong.userData.pile.visible = false;
  // elders: sit, then all rise together at the answer and raise open hands
  const rise = 16.2;
  S.eldB.forEach((e, i) => {
    const t0 = rise + 0.12 * i;
    if (b !== 1 || t < t0) B.poseB(e, 'sitFloor', st, { seat: 0.1, phase: i * 0.4 });
    else if (t < t0 + 1.2) B.poseBBlend(e, 'sitFloor', 'stand', sseg(t, t0, t0 + 1.2), st, { seat: 0.1 }, {});
    else B.poseBBlend(e, 'stand', 'raise', sseg(t, t0 + 1.3, t0 + 2.0), st, {}, { speed: 0.7, phase: i * 0.3 });
  });
  const nA = S.eldA.length;
  S.eldA.forEach((e, i) => {
    e.visible = i < (S.lowQ ? 4 : nA);
    const drop = B.poseA(e, b === 1 ? 'sitUp' : 'sit', t, { at: rise + 0.1 * (i % 4) + 0.06 * (i >> 2), cheerAfter: true });
    e.position.y = SEATY - drop;
  });
}

// ---------------------------------------------------------------------------------------
export default {
  id: 'c09s05',
  mode: '3d',
  images: { stakes: 'c09/bach_dang_stakes', temple: 'c09/kiep_bac_temple' },
  ambient: { name: 'wind', vol: 0.12 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Xem đế chế Mông Cổ rộng lớn', hotspot: { x: 960, y: 300 },
      sfx: [{ at: 0.3, name: 'wind', opts: { vol: 0.15, dur: 3 } }, { at: 2.0, name: 'chime', opts: { vol: 0.3 } }, ...[4.0, 5.0, 6.0, 7.0].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.18 } })), ...RIDER_AT.map((at) => ({ at, name: 'pop', opts: { vol: 0.3 } })), { at: 19.6, name: 'chime', opts: { vol: 0.25, pitch: 1.2 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Xem các cụ họp ở Diên Hồng', hotspot: { x: 960, y: 520 },
      sfx: [{ at: 0.5, name: 'hum', opts: { vol: 0.12 } }, { at: 1.0, name: 'fire', opts: { vol: 0.08, dur: 4 } }, { at: 17.0, name: 'thud', opts: { size: 'big', pitch: 0.7, vol: 0.5 } }, { at: 17.2, name: 'hum', opts: { vol: 0.14 } }, { at: 19.0, name: 'chime', opts: { vol: 0.3 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Xem dân làng cất giấu lúa gạo', hotspot: { x: 1000, y: 620 },
      sfx: [{ at: 0.5, name: 'chirp', opts: { vol: 0.2 } }, ...[6.0, 6.7, 7.4, 8.1].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.18 } })), { at: 13.4, name: 'whoosh', opts: { vol: 0.2 } }, { at: 15.0, name: 'wind', opts: { vol: 0.12, dur: 3 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Xem sông Bạch Đằng năm 1288', hotspot: { x: 1160, y: 330 },
      sfx: [{ at: 0.5, name: 'water', opts: { vol: 0.2, dur: 4 } }, { at: 2.0, name: 'chime', opts: { vol: 0.25 } }, { at: 6.0, name: 'whoosh', opts: { vol: 0.15 } }, { at: 7.0, name: 'whoosh', opts: { vol: 0.15 } }, { at: 11.0, name: 'water', opts: { vol: 0.2, dur: 4 } }, ...[13.2, 13.7, 14.2].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.25 } })), { at: 19.0, name: 'chirp', opts: { vol: 0.2 } }] },
    { id: 'b5', duration: DUR[4], hint: 'Xem cọc gỗ thật dưới bùn', hotspot: { x: 1000, y: 510 },
      sfx: [{ at: 0.5, name: 'chirp', opts: { vol: 0.2 } }, ...[2.0, 2.8, 3.6, 4.4].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.12 } })), { at: 5.5, name: 'splash', opts: { vol: 0.12 } }, { at: 9.6, name: 'chime', opts: { vol: 0.3 } }, { at: 12.3, name: 'chime', opts: { vol: 0.3, pitch: 1.2 } }, { at: 17.0, name: 'sparkle', opts: { vol: 0.2 } }] },
    { id: 'b6', duration: DUR[5], hint: 'Xem lại cả chương nhỏ', hotspot: { x: 960, y: 420 }, recap: { title: 'Tóm tắt', at: { 0: 20.5, 1: 20, 2: 12, 3: 16, 4: 13 } },
      sfx: [...B.recapSfx(5, DUR[5]), { at: 21.2, name: 'thud', opts: { size: 'big', pitch: 0.7, vol: 0.3 } }] },
  ],

  init3d(T, S) {
    const { THREE } = T;
    S.A = K.atmosphere(T, { preset: 'dawn', shadowBox: 34 });
    const mk = (name, o) => { PAL[name] = { ...K.preset(o.base), ...o.p }; };
    mk('dawn', { base: 'mist', p: { top: '#6a7a8a', mid: '#f0c898', bot: '#4a4a40', fog: '#d0bca0', density: 0.012, key: '#ffd8a0', keyI: 1.7, hemiSky: '#c8d0d8', hemiGround: '#5a4a38', sunDir: [-0.55, 0.17, -1], sunAmt: 0.9, sunGlow: 1, hemiI: 1.15, exposure: 1.3 } });
    mk('map', { base: 'museum', p: { top: '#2a2418', mid: '#4a3a20', bot: '#1a1610', fog: '#3a2e1c', density: 0.0015, key: '#ffe0b0', keyI: 2.8, hemiSky: '#e0c8a0', hemiGround: '#7a6040', hemiI: 1.2, sunDir: [0.3, 1, 0.6], sunAmt: 0, exposure: 1.3 } });
    mk('hall', { base: 'museum', p: { top: '#241a12', mid: '#4a3420', bot: '#1c140c', fog: '#2a1e14', density: 0.0035, key: '#ffd49a', keyI: 1.2, hemiSky: '#d8c0a0', hemiGround: '#6a5030', hemiI: 1.15, sunDir: [0.3, 1, 0.8], sunAmt: 0, exposure: 1.45 } });
    mk('vill', { base: 'day', p: { top: '#5a86b0', mid: '#f0e4c0', bot: '#6a7a50', fog: '#cad4b4', density: 0.0045, key: '#fff0d0', keyI: 2.6, hemiI: 1.05, sunDir: [0.55, 0.5, 0.7], sunAmt: 0.3, exposure: 1.1 } });
    mk('dio', { base: 'dawn', p: { top: '#3a4868', mid: '#e8a8a8', bot: '#3a3238', fog: '#b0a0b0', density: 0.003, key: '#ffd0b0', keyI: 2.6, hemiSky: '#c8c0d8', hemiGround: '#6a5a50', hemiI: 1.15, sunDir: [0.4, 1, 0.5], sunAmt: 0, exposure: 1.25 } });
    mk('dig', { base: 'day', p: { top: '#8a9aa8', mid: '#d8dcd8', bot: '#7a8a6a', fog: '#c4ccd0', density: 0.008, key: '#f0f0e8', keyI: 1.9, hemiSky: '#d0dcea', hemiGround: '#6a6048', hemiI: 1.4, sunDir: [0.3, 0.8, 0.5], sunAmt: 0, exposure: 1.1 } });
    mk('mus', { base: 'museum', p: { keyI: 2.4, hemiI: 0.45, density: 0.006, sunDir: [0.4, 0.8, 1], key: '#ffe2b8', exposure: 1.3 } });
    S.lowQ = T.quality < 0.75;
    buildMap(T, S); buildHall(T, S); buildVillage(T, S); buildDio(T, S); buildDig(T, S); buildMuseum(T, S);
    S.v1 = new THREE.Vector3(); S.m4 = new THREE.Matrix4(); S.q4 = new THREE.Quaternion(); S.s3 = new THREE.Vector3();
  },

  init(S, g) { K.bindImages(S, g); },

  render3d(T, b, t, S) {
    const time = T.time, st = step(t, 12);
    const set = setOf(b, t);
    S.museumLight.intensity = set === 'mus' ? 22 : 0;
    S.map.visible = set === 'map'; S.hall.visible = set === 'hall'; S.vil.visible = set === 'vil';
    S.dio.visible = set === 'dio'; S.dig.visible = set === 'dig'; S.mus.visible = set === 'mus';
    const cam = camFor(b, t);
    K.setCam(T, cam, time, b === 1 && t > 14 ? 0.06 : b === 3 ? 0.04 : 0.1);
    const anchor = { map: MAP, hall: HALL, vil: VIL, dio: DIO, dig: DIG, mus: MUS }[set];
    const P = palFor(b, t);
    K.applyAtmosphere(T, S.A, P, { anchor: set === 'vil' ? [VIL[0] + 20, 0, VIL[2]] : anchor, keyDist: set === 'map' ? 40 : 55 });
    if (set === 'vil' && b === 2) {
      // keep the dawn-to-day light but never plunge into dusk
    }

    // ======================= MAP (b1)
    if (set === 'map') {
      S.washes.forEach((m, i) => { m.material.opacity = B.outQuad(seg(t, 1.0 + i * 2.5, 2.2 + i * 2.5)) * 0.95; });
      S.riders.forEach((s, i) => {
        const arr = RIDER_AT[i], t0 = arr - 8.5;
        const k = clamp((st - t0) / (arr - t0), 0, 1), kk = Math.floor(k * 34) / 34;
        const a = RIDER_FROM[i], c = RIDER_TO[i];
        const p = mapPt(lerp(a[0], c[0], kk), lerp(a[1], c[1], kk));
        const hop = k < 1 && k > 0 && Math.floor(time * 6 + i) % 2 ? 0.28 : 0;
        s.visible = t > t0;
        s.position.set(p[0] - MAP[0], 1.0 + hop, p[2] - MAP[2]);
        s.material.opacity = t > t0 ? 1 : 0;
      });
      S.dvGlow.material.opacity = 0.18 + 0.08 * Math.sin(time * 2.5) + 0.14 * win(t, 9.7, 40, 1.0);
      const pk = B.popS(t, CUE1[3] + 0.3, 0.9);
      S.miniHall.visible = pk > 0.001; S.miniHall.scale.setScalar(0.4 * Math.max(0.001, pk));
    }

    // ======================= HALL (intro, b2)
    if (set === 'hall') {
      S.hallLight.intensity = 5 + 0.7 * Math.sin(time * 7.3) + 0.5 * Math.sin(time * 11.9);
      S.lampGlow.forEach((l, i) => { l.material.opacity = 0.75 + 0.1 * Math.sin(time * 6 + i * 1.7); });
      poseHall(S, b, t);
      S.thuong.visible = b === 1; S.eldB.forEach((e) => { e.visible = b === 1; }); S.eldA.forEach((e) => { e.visible = b === 1 && e.visible; });
    }

    // ======================= VILLAGE + STUDY (b3)
    if (set === 'vil') {
      const V0 = VIL;
      // Hưng Đạo: reads sitting (0..1.5), stands (1.5..2.6), points to the hills (2.6..)
      const y0 = S.platY;
      place(S.hung, -13 + 0.0, y0, 8, Math.PI / 2);
      const hd = S.hung;
      const sitting = t < 1.5;
      if (sitting) B.poseB(hd, 'sitFloor', st, { seat: 0.1, read: true });
      else if (t < 2.6) B.poseBBlend(hd, 'sitFloor', 'stand', sseg(t, 1.5, 2.6), st, { seat: 0.1, read: true }, {});
      else B.poseBBlend(hd, 'stand', 'point', sseg(t, 2.6, 3.2), st, {}, { dir: 0 });
      hd.userData.J.waist.children.forEach((c) => { if (c === S.scroll) c.visible = t < 2.4; });
      hd.visible = t < 4.2;
      S.lampV.material.opacity = 0.6 + 0.1 * Math.sin(time * 8);
      const cut = t >= 3.5;
      // villagers on the path: 2 B pole carriers + 8 A + buffalo
      const walk = Math.max(0, t - 3.5);
      S.carr.forEach((c, i) => {
        const u = 0.0 + 0.016 * walk + i * 0.085;
        const [x, z] = VP(clamp(u, 0, 1));
        const [x2, z2] = VP(clamp(u + 0.01, 0, 1));
        place(c, x, vilH(x, z), z + 1.3 - 0.2 * i, Math.atan2(x2 - x, z2 - z));
        B.poseB(c, 'pole', time, { speed: 0.85, phase: i * 0.4, side: -1 });
        c.visible = cut;
      });
      S.vill.forEach((v, i) => {
        const u = 0.2 + i * 0.07 + 0.012 * walk;
        const [x, z] = VP(clamp(u, 0, 1));
        const [x2, z2] = VP(clamp(u + 0.01, 0, 1));
        place(v, x, vilH(x, z), z + (i % 2 ? 0.7 : -0.7), Math.atan2(x2 - x, z2 - z));
        B.poseA(v, 'carry', time, { speed: 0.8, phase: i * 0.31 });
        v.visible = cut && i < (S.lowQ ? 5 : 8);
      });
      {
        const u = 0.1 + 0.014 * walk;
        const [x, z] = VP(clamp(u, 0, 1)), [x2, z2] = VP(clamp(u + 0.01, 0, 1));
        const ry = Math.atan2(x2 - x, z2 - z);
        place(S.leader, x + 2.2, vilH(x + 2.2, z + 1.0), z + 1.0, ry);
        B.poseA(S.leader, 'walk', time, { speed: 0.8 });
        S.leader.visible = cut;
        const bh = B.poseBuffaloR(S.buff, time * 3.4, 1, time);
        place(S.buff, x, vilH(x, z) + bh, z, ry - Math.PI / 2);
        S.buff.visible = cut;
      }
      // granary doors close (3 stepped frames) at CUE3[3]-ish and the smoke stops
      const dk = Math.floor(sseg(t, 13.4, 14.4) * 3) / 3;
      S.doors.forEach((d) => { d.position.x = d.userData.sx * lerp(1.0, 0.43, dk); });
      const smokeOn = 1 - sseg(t, 13.0, 14.6);
      S.smoke.forEach((s, i) => {
        const hh = S.houses[[0, 1, 2][i]];
        const k = (time * 0.35 + i / 3) % 1;
        s.position.set(hh[0] + 0.2, vilH(hh[0], hh[1]) + 2.6 + k * 3.2, hh[1]);
        const z = 1.2 + k * 2.0; s.scale.set(z, z, 1);
        s.material.opacity = 0.45 * Math.sin(k * Math.PI) * smokeOn;
        s.visible = smokeOn > 0.01;
      });
    }

    // ======================= DIORAMA (b4)
    if (set === 'dio') {
      const n = S.dotPos.length;
      const reveal = sseg(t, 4.8, 7.0);
      S.dots.count = n;
      S.dotPos.forEach(([x, z, mi, rr], i) => {
        const sc = 1.6 * clamp(reveal * 1.6 - rr * 0.6, 0, 1);
        S.m4.makeScale(Math.max(0.001, sc), Math.max(0.001, sc), Math.max(0.001, sc)); S.m4.setPosition(x, 0.7, z); S.dots.setMatrixAt(i, S.m4);
      });
      S.dots.instanceMatrix.needsUpdate = true;
      // tide: full at first, shrinks 10.5 -> 13.5
      const tide = lerp(1, 0.32, sseg(t, 10.4, 13.6));
      S.tides.forEach((m, i) => { const s = 5.2 * tide + 0.15 * Math.sin(time * 1.3 + i); m.scale.set(s * 1.25, s, 1); m.material.opacity = 0.9; });
      // tokens (12 fps stepped)
      const wob = [0, 1, -1][Math.floor(st * 4) % 3];
      S.grey.forEach((tok, i) => {
        const mi = i % 3, lane = (i / 3) | 0;
        const m = MOUTH[mi];
        const a = [0.99, m[1] + 0.12 + 0.07 * lane], e = [m[0] + 0.035 + 0.045 * lane, m[1] + (lane ? 0.04 : -0.04)];
        const go = seg(st, 5.0 + 0.25 * i, 9.2 + 0.25 * i);
        let u = lerp(a[0], e[0], go), v = lerp(a[1], e[1], go);
        let alpha = 1, tilt = 0;
        const stuckK = seg(st, 13.0, 14.6);
        if (stuckK > 0) tilt = 0.12 * wob * clamp(stuckK * 2, 0, 1) * (i % 2 ? 1 : -1);
        const leave = seg(st, 15.4 + 0.15 * i, 19.4);
        if (leave > 0) { v = lerp(v, v - 0.5, leave); u = lerp(u, u + 0.03, leave); alpha = 1 - sseg(leave, 0.4, 1.0); }
        const p = dioPt(u, v);
        tok.position.set(p[0] - DIO[0], 0.78 + 0.05 * Math.sin(time * 2 + i), p[2] - DIO[2]);
        tok.rotation.set(tilt * 0.5, leave > 0 ? Math.PI * 0.5 : Math.PI, tilt);
        tok.visible = st > 5.0 && alpha > 0.02;
        tok.scale.setScalar(1.7 * (alpha < 1 ? Math.max(0.01, alpha) : 1));
      });
      S.ochre.forEach((tok, i) => {
        const m = MOUTH[i];
        const lead = seg(st, 4.8, 8.4);
        const turn = Math.floor(clamp((st - 8.6) / 0.6, 0, 1) * 3) / 3;
        const back = seg(st, 9.2, 12.2);
        let u = lerp(0.99, m[0] + 0.1, lead), v = lerp(m[1] + 0.05, m[1], lead);
        u = lerp(u, 0.99, back); v = lerp(v, m[1] + 0.12, back);
        const p = dioPt(u, v);
        tok.position.set(p[0] - DIO[0], 0.78 + 0.05 * Math.sin(time * 2.3 + i), p[2] - DIO[2]);
        tok.rotation.set(0, Math.PI * (1 - turn), 0);
        tok.visible = st > 4.8 && back < 0.995;
      });
      S.dpen.forEach((f, i) => { const k = B.popS(t, 16.6 + 0.18 * i, 0.5); f.visible = k > 0.001; f.scale.setScalar(1.7 * Math.max(0.001, k)); f.userData.pen.geometry = S.dpGeos[Math.floor(st * 4 + i) % 3]; });
    }

    // ======================= DIG (b5, 0 .. 9.2)
    if (set === 'dig') {
      K.setWater(S.digWater, -0.12, time);
      const rise = sseg(t, 0.8, 7.5), stepRise = Math.floor(rise * 6) / 6;
      S.stakeTips.forEach((s, i) => { s.position.y = lerp(-0.55, 0.45, clamp(stepRise * 1.3 - i * 0.04, 0, 1)); });
      // 2 diggers kneel at stakes, 2 carriers walk a short loop between the pit and the tarp
      const dg = [[-2.2, 1.6, 0.4], [1.0, 2.5, -0.3]];
      S.arch.forEach((a, i) => {
        if (i < 2) {
          place(a, dg[i][0], 0, dg[i][1], Math.PI * 0.85 + dg[i][2]);
          B.poseA(a, 'dig', time, { phase: i * 1.7 });
        } else {
          const k = ((time * 0.11 + i * 0.5) % 1), out = k < 0.5;
          const ph = out ? k * 2 : (1 - k) * 2;
          const x = lerp(3.0, 6.2, ph), z = lerp(0.6, 3.0, ph) + (i - 2) * 0.6;
          place(a, x, 0, z, out ? Math.atan2(3.2, 2.4) : Math.atan2(-3.2, -2.4));
          B.poseA(a, 'walk', time, { speed: 0.7, phase: i * 0.4 });
        }
      });
    }
    if (set === 'mus') {
      S.museumLamp.material.opacity = 0.3 + 0.05 * Math.sin(time * 2);
    }
  },

  render(g, b, t, S) {
    const T3 = g.three;
    const ctx = g.ctx;
    if (b < 0) {
      g.text.era('Thế kỷ 13', g.p(t, 0.2, 1.4), { sub: 'khoảng 750 năm trước' });
      K.motes(g, 'c09s05-intro', '#ffe2b0', 30, 0.3);
      return;
    }
    if (b === 0) {
      g.text.era('Khoảng 750 năm trước', g.p(t, 0.2, 1.2) * (1 - g.p(t, 5, 6)));
      K.pin(g, 'Mông Cổ (nhà Nguyên)', { x: MAP[0] - 14, y: 1.2, z: MAP[2] - 7 }, 70, { alpha: win(t, 0.8, 12.0, 0.8), size: 32, border: '#f0b050' });
      K.pin(g, 'Đại Việt', { x: DV[0], y: 1.0, z: DV[2] }, 90, { alpha: win(t, 11.0, 40, 0.8), size: 34, border: '#9ad06a' });
      RIDER_AT.forEach((a, i) => { K.chip(g, ['năm 1258', 'năm 1285', 'năm 1288'][i], 960 + (i - 1) * 300, 212, { size: 34, alpha: g.p(t, a, a + 0.5), border: '#ffd27a' }); });
      K.pin(g, 'nhà Trần', { x: DV[0], y: 1.6, z: DV[2] }, 110, { alpha: g.p(t, CUE1[3] + 0.8, CUE1[3] + 1.4), size: 32, border: '#ffd27a', dx: 170 });
      return;
    }
    if (b === 1) {
      g.text.era('Cuối năm 1284', g.p(t, 0.2, 1.2) * (1 - g.p(t, 4.5, 5.5)), { sub: 'điện Diên Hồng' });
      if (S.thuong) K.pin(g, 'Thượng hoàng · hình minh họa', S.thuong, 150, { alpha: win(t, 1.0, 7.4, 0.8), size: 28, border: '#ffd27a' });
      K.chip(g, 'hòa hay đánh?', 960, 210, { size: 44, alpha: win(t, CUE2[2] + 0.2, CUE2[3] + 1.4, 0.6), border: '#ffd27a', icon: '❓' });
      // the gold word
      const k = B.popS(t, 17.0, 0.55);
      if (k > 0.001) {
        ctx.save();
        ctx.translate(960, 330); ctx.scale(k, k);
        ctx.font = `900 190px ${K.FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.shadowColor = 'rgba(255,190,70,0.95)'; ctx.shadowBlur = 46;
        ctx.lineWidth = 9; ctx.strokeStyle = '#5a3a10'; ctx.strokeText('Đánh!', 0, 0);
        ctx.fillStyle = '#ffd27a'; ctx.fillText('Đánh!', 0, 0);
        ctx.restore();
      }
      return;
    }
    if (b === 2) {
      if (t < 3.5) {
        g.text.era('Trần Hưng Đạo', g.p(t, 0.2, 1.0) * (1 - g.p(t, 2.6, 3.3)));
        if (S.hung) K.pin(g, 'hình minh họa', S.hung, 70, { alpha: win(t, 0.6, 3.2, 0.5), size: 26, border: '#c8c8d0' });
      }
      K.dip(g, win(t, 3.0, 3.5, 0.5));
      K.chip(g, 'vườn không nhà trống', 960, 210, { size: 40, alpha: win(t, CUE3[2] + 0.4, 17.4, 0.7), border: '#ffd27a', icon: '🏚️' });
      return;
    }
    if (b === 3) {
      // callback card: only a small stake icon and the words, never a render of c09s03
      const a = win(t, 0.4, 4.6, 0.7);
      if (a > 0.01) {
        ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#8a6a40';
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(250 + i * 26, 232); ctx.lineTo(262 + i * 26, 200 - i * 3); ctx.lineTo(274 + i * 26, 232); ctx.closePath(); ctx.fill(); }
        ctx.restore();
        K.chip(g, 'giống kế của Ngô Quyền năm 938', 570, 215, { size: 30, align: 'left', alpha: a, border: '#ffd27a' });
      }
      const pin = (txt, u, v, a0, a1, color) => { const p = dioPt(u, v); K.pin(g, txt, { x: p[0], y: 0.7, z: p[2] }, 80, { alpha: win(t, a0, a1, 0.7), size: 30, border: color }); };
      pin('cọc gỗ dưới sông', 0.66, 0.5, CUE4[1] + 1.2, CUE4[2] + 2, '#c8a070');
      K.chip(g, 'nước triều lên', 1500, 300, { size: 32, alpha: win(t, CUE4[1] + 2.5, 10.4, 0.6), border: '#7ac8ff', icon: '🌊' });
      K.chip(g, 'nước rút', 1500, 300, { size: 32, alpha: win(t, 10.6, 15.4, 0.6), border: '#7ac8ff', icon: '⬇️' });
      K.chip(g, 'thuyền mắc cọc, kẹt lại', 960, 790, { size: 32, alpha: win(t, 13.4, 15.8, 0.6), border: '#ffd27a' });
      K.chip(g, 'lần thứ ba Đại Việt thắng', 960, 790, { size: 36, alpha: g.p(t, CUE4[4] + 0.2, CUE4[4] + 0.8), border: '#ffd27a', icon: '3️⃣' });
      return;
    }
    if (b === 4) {
      if (t < 9.2) {
        g.text.era('Ngày nay', g.p(t, 0.2, 1.0) * (1 - g.p(t, 4, 5)));
        if (S.arch) K.pin(g, 'các nhà khảo cổ', S.arch[0], 190, { size: 30, alpha: win(t, 1.0, 8.6, 0.6), border: '#e8c030' });
        K.chip(g, 'bãi cọc bên sông Bạch Đằng', 960, 200, { size: 34, alpha: win(t, 2.2, 8.6, 0.6), border: '#c8a070' });
        K.dip(g, win(t, 8.4, 9.4, 0.5));
        return;
      }
      K.dip(g, win(t, 8.4, 9.4, 0.5));
      const a1 = g.p(t, 9.4, 10.2), a2 = 1 - g.p(t, 15.0, 15.8);
      K.photoCard(g, 'stakes', 1380, 410, 520, { alpha: a1 * a2, rot: 0.02, caption: 'ảnh thật · cọc nhọn Bạch Đằng 1288' });
      // scale bar: a person (1.7 m) next to a stake (2+ m)
      const sb = win(t, CUE5[3] + 0.4, 15.2, 0.6);
      if (sb > 0.01) {
        const sc = 135, y0 = 760, x0 = 520;
        ctx.save(); ctx.globalAlpha = sb;
        ctx.fillStyle = '#7a5a34'; ctx.fillRect(x0 + 120, y0 - 2.2 * sc, 30, 2.2 * sc); ctx.beginPath(); ctx.moveTo(x0 + 120, y0 - 2.2 * sc); ctx.lineTo(x0 + 135, y0 - 2.2 * sc - 40); ctx.lineTo(x0 + 150, y0 - 2.2 * sc); ctx.fill();
        K.drawPerson(ctx, x0 + 40, y0, 1.7 * sc, { kid: false, aL: 0.15, aR: -0.15 }, 'rgba(0,0,0,0)', '#ffe2a8');
        ctx.strokeStyle = 'rgba(255,226,168,0.8)'; ctx.lineWidth = 2; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.moveTo(x0 - 20, y0 - 1.7 * sc); ctx.lineTo(x0 + 190, y0 - 1.7 * sc); ctx.stroke(); ctx.setLineDash([]);
        ctx.restore();
        K.chip(g, 'người lớn khoảng 1,7 m', x0 + 40, y0 + 36, { size: 26, alpha: sb, border: 'rgba(255,226,168,0.7)' });
        K.chip(g, 'cọc dài hơn 2 m', x0 + 210, y0 - 2.2 * sc - 70, { size: 28, alpha: sb, border: '#c8a070', align: 'left' });
      }
      const a3 = g.p(t, CUE5[4], CUE5[4] + 0.8);
      K.photoCard(g, 'temple', 1360, 420, 600, { alpha: a3, rot: -0.02, caption: 'ảnh thật · đền Kiếp Bạc' });
      K.chip(g, 'Đền Kiếp Bạc thờ Trần Hưng Đạo', 960, 790, { size: 32, alpha: a3, border: '#ffd27a' });
      K.chip(g, 'Em có biết không?', 960, 150, { size: 36, alpha: win(t, CUE5[2], CUE5[3] + 0.4, 0.5), border: '#ffd27a', icon: '💡' });
    }
  },
};
