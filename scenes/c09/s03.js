/**
 * scenes/c09/s03.js — c09s03 "Bạch Đằng năm 938" (three.js pilot, mode '3d').
 *
 * Role:      intro: night estuary in mist, one lantern boat; b1 a relief map (parchment edges): the
 *            "khoảng 1.000 năm" ribbon fills, six ship tokens hop along the coast to the Bạch Đằng
 *            mouth, then dusk on the hilltop where Ngô Quyền's silhouette watches the river; b2 a river
 *            cross-section diorama: the tide falls and rises (gauge, "nước lên / nước rút", scale
 *            figures), Ngô Quyền points at the water, ends at low tide; b3 low tide in grey-green mist:
 *            a team drives wooden stakes with iron-capped tips into the riverbed (mallet strikes on wood
 *            only), then the tide comes in and hides every tip; b4 high tide: light boats row out,
 *            pretend to lose and row away; the big Nam Hán ships (no crew drawn) follow over the hidden
 *            stakes (a short underwater shot), the tide falls and the ships settle on the stakes, tilt
 *            and crack (wood only); b5 dawn: boats and ochre pennants advance from both banks, drums are
 *            struck, the remaining Nam Hán boats row home into the fog; a dip to Cổ Loa in 939 (ring
 *            walls, palace roof, pennant); b6 engine recap montage (beat.recap = { title: 'Tóm tắt' }).
 * Inputs:    3D scene contract (js/core/three3d.js header); narration content/narration/c09.json;
 *            helpers ./_lib.js — the ONE tide function L.wy(b, t) drives water height, ship heights
 *            (held by the stakes when the keel would go below the tips), mud wetness, fog and the gauge.
 * Outputs:   default export scene module.
 * Invariants: render3d/render pure functions of (b, t); render3d resets everything it animates for every
 *            beat and never creates/disposes objects; figures and rowers step at 12 fps; instance counts
 *            follow T.quality; labels at y <= ~820. Child safety (iteration-4 war rules + storyboard §4.2):
 *            nobody holds a weapon (oars, poles, mallets, drumsticks, pennants only), no crew on the big
 *            ships, nobody in the water, no fire on ships, no flashes on people, red kept small (pennants
 *            are ochre/yellow), the impact sounds are wood only.
 * People:    A+B upgrade (user decision 2026-10-16, helpers in ./_lib_b.js): Ngô Quyền = B rounded hero with cape
 *            (hilltop at dusk, still back-lit so he reads as a calm silhouette; b2 he points at the water); the two log
 *            carriers and the mallet striker of b3 = B (shoulder-pole walk, two-hand overhead mallet, 3 stepped frames);
 *            the light-boat rowers of b4/b5 = A (glTF SitDown + stroke) 2 per boat; the nearest bank drummer = B (drum on
 *            a stand), the far ones = A; the far Nam Hán boats and the big ships carry NO visible crew; an A boatman sits at
 *            the stern of the intro lantern boat and 4 A people cheer around the Cổ Loa pennant. The scale outlines of b2
 *            (child 1,2 m, door 2 m) stay diagram outlines, not people. Tide mechanics, palettes and the brightness fixes
 *            are unchanged.
 * Failure:   without WebGL the engine shows its friendly 2D frame; render() tolerates g.three = null.
 */
import * as L from './_lib.js';
import * as K from '../../js/fx3d/index.js';
import * as B from './_lib_b.js';

const { TAU, clamp, lerp, seg, sseg, win, step, wy, SHIP_DRAFT, TIDE_HIGH, TIDE_LOW } = L;

const DUR = [20, 19, 17, 20, 22, 22];
const CUE1 = [0.3, 7.3, 13.9];
const CUE2 = [0.3, 4.2, 5.6, 10.1, 11.4];
const CUE3 = [0.3, 5.8, 7.4, 10.3];
const CUE4 = [0.3, 6.3, 11.4, 17.8];
const CUE5 = [0.3, 1.3, 8.0, 12.7, 16.5];

const MAP = [0, 0, 600];       // relief map tile (b1)
const XS = [0, 0, -600];       // cross-section diorama (b2)
const COLOA = [600, 0, 0];     // Cổ Loa (b5 end)
const HILL = [-30, 0, -34];    // Ngô Quyền's hilltop on the north bank
const BED = -1.6;              // riverbed (mud) in the channel
const CH = 12;                 // channel half width (m)
const LEAN = 0.22, LEAN_S = Math.sin(LEAN), LEAN_C = Math.cos(LEAN);   // stakes lean toward the sea

// ---------------------------------------------------------------------------------------
// landscape (pure)
// ---------------------------------------------------------------------------------------

function hf(x, z) {
  const az = Math.abs(z);
  let y = BED - (x > 40 ? 1.6 * L.smooth((x - 40) / 60) : 0);
  if (az > CH) y = lerp(y, 2.8 + 0.8 * L.vnoise(x / 14, z / 14), L.smooth((az - CH) / 10));
  // Ngô Quyền's hill
  y += 13 * Math.exp(-(((x - HILL[0]) ** 2) + ((z - HILL[2]) ** 2)) / 140);
  // karst-like hills toward the sea
  for (const [hx, hz, h, r] of [[70, -46, 22, 9], [92, -38, 28, 8], [118, -52, 24, 10], [84, 44, 26, 9], [110, 40, 30, 8], [140, 58, 22, 10], [60, 60, 18, 8]]) {
    y += h * Math.exp(-(((x - hx) ** 2) + ((z - hz) ** 2)) / (r * r));
  }
  return y;
}
function groundCol(x, z, y) {
  if (y < -0.4) return [0.24, 0.21, 0.17];          // mud
  if (y < 1.5) return [0.29, 0.27, 0.19];           // wet bank
  if (y > 10) return [0.33, 0.36, 0.3];             // karst rock
  return [0.18 + 0.05 * L.vnoise(x / 6, z / 6), 0.26, 0.15];
}

/** Stake positions: 4 staggered rows across the channel. */
function stakeList(q) {
  const out = [];
  const sp = q < 0.75 ? 2.6 : 1.3;
  [-9, -3, 3, 9].forEach((x, r) => {
    for (let z = -CH + 1 + (r % 2) * sp * 0.5; z <= CH - 1; z += sp) out.push([x + (r % 2 ? 0.4 : 0), z]);
  });
  return out;
}

// big ships: final x/z over the stake field (the last one stops behind the others)
const SHIPS = [[-7, -5.5], [-1.5, 4.5], [4.5, -2], [8.5, 6.5], [17, 5]];
const shipStartX = (i) => 72 + i * 9;
const shipX = (i, b, t) => (b < 3 ? shipStartX(i) + 30 : b === 3 ? lerp(shipStartX(i), SHIPS[i][0], sseg(t, 2.2, 10.6)) : SHIPS[i][0]);
const overField = (x, z) => x > -10.5 && x < 10.5 && Math.abs(z) < CH;
/** Ship waterline height: floats at wy, held by the stakes over the field. Pure. */
function shipY(i, b, t) {
  const w = wy(b, t);
  const x = shipX(i, b, t);
  return overField(x, SHIPS[i][1]) ? Math.max(w, SHIP_DRAFT + 0.05) : w;
}
/** How firmly ship i sits on the stakes (0..1), stepped in 3 frames. */
function stuck(i, b, t) {
  if (b < 3) return 0;
  const x = shipX(i, b, t);
  if (!overField(x, SHIPS[i][1])) return 0;
  const k = clamp((SHIP_DRAFT + 0.05 - wy(b, t)) / 1.2, 0, 1);
  return Math.floor(k * 3) / 3;
}

// light boats (Ngô Quyền)
const BOATS_Z = [-8, -4.5, -1, 2.5, 6, 9.5, 0.8];
function boatPose(i, b, t, n) {
  const z = BOATS_Z[i % BOATS_Z.length];
  if (b === 3) {
    const out = lerp(-14, 24 - i * 1.5, sseg(t, 0, 3.0));
    const turn = Math.floor(clamp((t - 3.0) / 0.6, 0, 1) * 3) / 3;   // 3 stepped frames
    const back = lerp(24 - i * 1.5, -46 - i * 2, sseg(t, 3.6, 10));
    return { x: t < 3.6 ? out : back, z, rot: turn * Math.PI, vis: true, row: t < 10.4 };
  }
  if (b >= 4) {
    // advance from both banks toward a line upstream of the stuck ships
    const side = i % 2 ? 1 : -1;
    const k = step(sseg(t, 1.3, 7.6), 6);
    return { x: -16 - (i % 4) * 2.4, z: side * lerp(12.5, 8 - (i % 3) * 1.5, k), rot: side > 0 ? Math.PI / 2 : -Math.PI / 2, vis: true, row: t > 1.3 && t < 7.6, bank: true };
  }
  return { x: -60, z, rot: 0, vis: false, row: false };
}

// ---------------------------------------------------------------------------------------
// canvas art
// ---------------------------------------------------------------------------------------

function sailTex(c, w, h) {
  c.fillStyle = '#9a8a6a'; c.fillRect(0, 0, w, h);
  c.strokeStyle = '#3a2e20'; c.lineWidth = 6;
  for (let y = h * 0.12; y < h; y += h / 7) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y + 6); c.stroke(); }
  c.strokeRect(3, 3, w - 6, h - 6);
}
const pennantTex = K.pennantTex;   // ochre cloth painter (kit)
function mapTex(c, w, h) {
  // parchment base
  c.fillStyle = '#d8c398'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(110,80,40,${0.03 + (i % 4) * 0.012})`; c.fillRect((i * 151) % w, (i * 89) % h, 3, 2); }
  // sea (gulf) bottom-right
  c.fillStyle = '#4a7a8c';
  c.beginPath();
  c.moveTo(w, h * 0.16); c.lineTo(w * 0.86, h * 0.24); c.quadraticCurveTo(w * 0.72, h * 0.3, w * 0.62, h * 0.36);
  c.quadraticCurveTo(w * 0.52, h * 0.42, w * 0.5, h * 0.5);   // Bạch Đằng mouth near (0.5, 0.5)
  c.quadraticCurveTo(w * 0.44, h * 0.62, w * 0.4, h * 0.74); c.quadraticCurveTo(w * 0.36, h * 0.86, w * 0.42, h);
  c.lineTo(w, h); c.closePath(); c.fill();
  // island
  c.beginPath(); c.ellipse(w * 0.8, h * 0.82, w * 0.06, h * 0.07, 0.3, 0, TAU); c.fillStyle = '#7a9a5a'; c.fill();
  // land tint + rivers
  const land = c.createRadialGradient(w * 0.25, h * 0.4, 20, w * 0.25, h * 0.4, w * 0.6);
  land.addColorStop(0, 'rgba(110,150,80,0.55)'); land.addColorStop(1, 'rgba(110,150,80,0)');
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = land; c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = 'source-over';
  c.strokeStyle = '#5a8aa0'; c.lineWidth = 5;
  c.beginPath(); c.moveTo(w * 0.05, h * 0.18); c.quadraticCurveTo(w * 0.25, h * 0.4, w * 0.44, h * 0.62); c.stroke();          // Red River (stylised)
  c.lineWidth = 4; c.beginPath(); c.moveTo(w * 0.3, h * 0.3); c.quadraticCurveTo(w * 0.42, h * 0.42, w * 0.5, h * 0.5); c.stroke(); // Bạch Đằng
  // parchment edges
  const e = c.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, w * 0.62);
  e.addColorStop(0, 'rgba(60,35,10,0)'); e.addColorStop(1, 'rgba(60,35,10,0.6)');
  c.fillStyle = e; c.fillRect(0, 0, w, h);
  c.strokeStyle = 'rgba(80,50,20,0.7)'; c.lineWidth = 10; c.strokeRect(5, 5, w - 10, h - 10);
}
const mapPt = (u, v) => [MAP[0] + (u - 0.5) * 40, 0.55, MAP[2] + (v - 0.5) * 28];
const TOKEN_PATH = [[0.97, 0.18], [0.86, 0.27], [0.74, 0.31], [0.63, 0.38], [0.54, 0.47]];

function drumOnStand(c, w, h, hit) {
  c.fillStyle = '#16110c';
  c.beginPath(); c.ellipse(w * 0.62, h * 0.55, w * 0.2, h * 0.12, 0, 0, TAU); c.fill();
  c.fillRect(w * 0.42, h * 0.55, w * 0.4, h * 0.2);
  c.lineWidth = 6; c.strokeStyle = '#16110c';
  c.beginPath(); c.moveTo(w * 0.46, h * 0.75); c.lineTo(w * 0.4, h); c.moveTo(w * 0.78, h * 0.75); c.lineTo(w * 0.84, h); c.stroke();
  L.drawPerson(c, w * 0.22, h - 2, h * 0.82, { aL: 0.4, aR: hit ? 1.6 : 2.6, eR: hit ? 0.2 : -0.4, hold: 'stick', holdAng: hit ? 1.9 : 0.6, lL: 0.12, lR: -0.12 }, '#16110c');
}

// ---------------------------------------------------------------------------------------
// builders
// ---------------------------------------------------------------------------------------

function buildEstuary(T, S) {
  const { THREE, scene } = T;
  const q = T.quality;
  const g = new THREE.Group();
  const ter = L.terrain(T, { w: 420, d: 300, nx: q < 0.75 ? 72 : 120, nz: q < 0.75 ? 56 : 90, hf, col: groundCol, roughness: 0.9 });
  S.groundMat = ter.material;
  g.add(ter);
  // water: THE tide plane
  S.water = K.waterPlane(T, { w: 600, d: 400 });   // kit tide plane (c09s03 recipe)
  S.waterMat = S.water.material;
  S.rip = S.water.userData.rip;
  g.add(S.water);
  // reeds / mangroves along both banks
  const r = T.rng('c09s03-reeds');
  const nr = Math.round(150 * (q < 0.75 ? 0.5 : 1));
  const reed = new THREE.InstancedMesh(new THREE.ConeGeometry(0.5, 1, 4), new THREE.MeshStandardMaterial({ color: '#33462a', roughness: 1, flatShading: true }), nr);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < nr; i++) {
    const side = i % 2 ? 1 : -1;
    let x = -120 + r() * 170;
    const z = side * (CH + 2.5 + r() * 5);
    if (side < 0 && x > -50 && x < -6) x -= 50;     // keep the north-bank camera spots clear
    const h = 0.9 + r() * 1.4, rad = 0.5 + r() * 0.6;
    m4.compose(new THREE.Vector3(x, hf(x, z) + h / 2 - 0.2, z), new THREE.Quaternion(), new THREE.Vector3(rad, h, rad));
    reed.setMatrixAt(i, m4);
  }
  g.add(reed);
  // stakes: wood + iron tips (instanced; count grows in b3)
  const list = stakeList(q);
  S.stakeList = list;
  const { wood, tip } = K.stakes(T, list.length);
  S.stakeWood = wood; S.stakeTip = tip;
  g.add(wood, tip);
  // stars (intro / night)
  S.stars = K.starfield(T, { n: 260, seed: 'c09s03-stars' });
  scene.add(S.stars);
  scene.add(g);
  S.estuary = g;
}

function buildShips(T, S) {
  const { THREE, scene } = T;
  const hullM = new THREE.MeshStandardMaterial({ color: '#5a4434', emissive: '#1c140e', roughness: 0.95, flatShading: true });
  const deckM = new THREE.MeshStandardMaterial({ color: '#6a543c', emissive: '#1a120a', roughness: 1, flatShading: true });
  const sailM = new THREE.MeshStandardMaterial({ map: T.canvasTexture(128, 192, (c) => sailTex(c, 128, 192)), side: THREE.DoubleSide, roughness: 1 });
  const half = (sgn) => { // half hull, keel at -SHIP_DRAFT
    const Lh = 9, D = SHIP_DRAFT, B = 2.6;
    const s = new THREE.Shape();
    if (sgn > 0) { s.moveTo(0, -D); s.quadraticCurveTo(Lh * 0.36, -D, Lh / 2, 0.9); s.lineTo(Lh * 0.3, 0.35); s.lineTo(0, 0.35); }
    else { s.moveTo(0, -D); s.lineTo(0, 0.35); s.lineTo(-Lh * 0.32, 0.35); s.lineTo(-Lh / 2, 1.2); s.quadraticCurveTo(-Lh * 0.36, -D, 0, -D); }
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: B, bevelEnabled: false, curveSegments: 5 });
    geo.translate(0, 0, -B / 2);
    return geo;
  };
  const hF = half(1), hB = half(-1);
  S.ships = SHIPS.map((_, i) => {
    const g = new THREE.Group();
    const pivot = new THREE.Group();   // tilt pivot (stepped)
    const front = new THREE.Mesh(hF, hullM), back = new THREE.Mesh(hB, hullM);
    front.castShadow = back.castShadow = true;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.2, 2.0), deckM);
    cabin.position.set(-2.8, 0.95, 0);
    back.add(cabin);
    const masts = [];
    for (const [mx, h] of [[1.2, 6.2], [-1.0, 5.2]]) {
      const mg = new THREE.Group();
      mg.position.set(mx, 0.35, 0);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, h, 5), deckM);
      mast.position.y = h / 2;
      const sail = new THREE.Mesh(new THREE.PlaneGeometry(2.6, h * 0.62), sailM);
      sail.position.set(0.2, h * 0.58, 0);
      sail.rotation.y = Math.PI / 2 - 0.25;
      mg.add(mast, sail);
      (mx > 0 ? front : back).add(mg);
      masts.push(mg);
    }
    const lantern = T.glow('#ffb860', 3.4, 0.9);
    lantern.position.set(-4.3, 1.9, 0);
    back.add(lantern);
    pivot.add(front, back);
    g.add(pivot);
    g.userData = { pivot, front, back, masts, lantern };
    scene.add(g);
    return g;
  });
  // splinters (wood bits popping out when the hulls crack)
  const n = 40;
  S.splinters = new THREE.InstancedMesh(new THREE.BoxGeometry(0.4, 0.07, 0.07), hullM, n);
  const r = T.rng('c09s03-splinters');
  S.splSeed = Array.from({ length: n }, () => [r(), r(), r()]);
  scene.add(S.splinters);
}

function buildBoats(T, S) {
  const { THREE, scene } = T;
  const q = T.quality;
  const nb = q < 0.75 ? 3 : 5;
  const hull = L.hullGeo(T, 4.2, 0.9, 0.35, 0.25);
  const wood = new THREE.MeshStandardMaterial({ color: '#7a5c38', emissive: '#1a1208', roughness: 1, flatShading: true });
  const oarM = new THREE.MeshStandardMaterial({ color: '#8a6a40', roughness: 1 });
  const pT = T.canvasTexture(64, 40, (c) => pennantTex(c, 64, 40));
  const pM = new THREE.MeshStandardMaterial({ map: pT, side: THREE.DoubleSide, roughness: 1 });
  // three stepped cloth frames (pennant wave)
  S.penGeo = K.pennantGeos(T, 1.2, 0.6);
  S.boats = [];
  for (let i = 0; i < nb; i++) {
    const g = new THREE.Group();
    const h = new THREE.Mesh(hull, wood); h.castShadow = true;
    g.add(h);
    // two A rowers seated on thwarts, facing the bow (+x), each pulling an oar on its own side
    const rowers = [-0.55, 0.65].map((x, k) => {
      const r = B.aPerson(T, 'worker', { i: i * 2 + k, height: 1.55, cloth: ['#6a4a2e', '#2e3a5a', '#d8cba8', '#5a4a30'][(i + k) % 4], cloth2: '#8a6a3c' });
      r.position.set(x, 0, k ? 0.1 : -0.1); r.rotation.y = Math.PI / 2; g.add(r); return r;
    });
    const oars = [-1, 1].map((sd, k) => {
      const o = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 2.2), oarM);
      o.position.set(rowers[k].position.x, 0.2, sd * 0.85); g.add(o); return o;
    });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 4), wood);
    pole.position.set(1.7, 1.1, 0);
    const pen = new THREE.Mesh(S.penGeo[0], pM);
    pen.position.set(1.7, 1.9, 0);
    g.add(pole, pen);
    g.userData = { rowers, oars, pen };
    scene.add(g);
    S.boats.push(g);
  }
  // lantern boat (intro + b3 end) with an A boatman sitting at the stern
  S.lanternBoat = new THREE.Group();
  S.lanternBoat.add(new THREE.Mesh(hull, wood));
  const lg = T.glow('#ffc070', 2.4, 0.9); lg.position.set(1.2, 1.2, 0);
  S.lanternBoat.add(lg);
  const lp = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 4), wood); lp.position.set(1.2, 0.6, 0);
  S.lanternBoat.add(lp);
  S.lanternLight = new THREE.PointLight('#ffb060', 0, 18, 1.5); S.lanternLight.position.set(1.2, 1.4, 0);
  S.lanternBoat.add(S.lanternLight);
  S.boatman = B.aPerson(T, 'worker', { i: 3, height: 1.55, cloth: '#5a4a30', cloth2: '#3a3a30' }); S.boatman.position.set(-1.3, 0, 0); S.boatman.rotation.y = Math.PI / 2; S.lanternBoat.add(S.boatman);
  scene.add(S.lanternBoat);
  // far Nam Hán boats rowing home (b5): a dark hull and a raised gunwale, NO visible crew
  S.farBoats = [0, 1, 2, 3].map((i) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(hull, new THREE.MeshStandardMaterial({ color: '#3a3a3a', roughness: 1, flatShading: true })));
    const rail = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.45, 0.9), new THREE.MeshStandardMaterial({ color: '#2e2e2e', roughness: 1, flatShading: true }));
    rail.position.set(0, 0.22, 0); g.add(rail);
    g.userData.oars = [-1, 1].map((sd) => { const o = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 2.0), oarM); o.position.set(0.3, 0.2, sd * 0.95); g.add(o); return o; });
    g.userData.i = i;
    scene.add(g);
    return g;
  });
  // bank drums on a stand: the nearest drummer is B, the two far ones are A (the drums are struck, never people)
  const DR = [[-16, -12], [-10, 17], [-30, 18]];
  S.drums = DR.map(([x, z], i) => {
    const grp = new THREE.Group(); grp.position.set(x, hf(x, z), z);
    const drum = B.drumStand(T, 0.6); drum.rotation.y = i === 2 ? -Math.PI / 2 : (z > 0 ? Math.PI : 0); grp.add(drum);
    let man;
    const mx = i === 2 ? -0.95 : 0, mz = i === 2 ? 0 : (z > 0 ? -0.95 : 0.95);
    const my = hf(x + mx, z + mz) - hf(x, z) + 0.02;      // the drummer stands on the bank slope, not in it
    if (i === 2) {
      man = B.bPerson(T, 'drummer', { outline: false }); K.attach(man, 'handL', B.stickProp(T)); K.attach(man, 'handR', B.stickProp(T));
      man.position.set(mx, my, mz); man.rotation.y = Math.PI / 2;
    } else {
      man = B.aPerson(T, 'worker', { i: i + 5, height: 1.65, cloth: '#3a4a6a', cloth2: '#6a4a2e' });
      K.attach(man, 'handL', B.stickProp(T)); K.attach(man, 'handR', B.stickProp(T));
      man.position.set(mx, my, mz); man.rotation.y = z > 0 ? 0 : Math.PI;
    }
    grp.add(man); grp.userData = { man, kind: i === 2 ? 'B' : 'A', drum };
    scene.add(grp); return grp;
  });
  // bank pennants (planted on both banks)
  S.bankFlags = [[-20, -16], [-14, -17], [-26, 16], [-18, 17], [-8, -16.5], [-6, 16.5]].map(([x, z]) => {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.2, 4), wood); pole.position.y = 1.6;
    const pen = new THREE.Mesh(S.penGeo[0], pM); pen.position.y = 2.8;
    g.add(pole, pen);
    g.position.set(x, hf(x, z), z);
    g.userData.pen = pen;
    scene.add(g);
    return g;
  });
}

function buildPeople(T, S) {
  const { THREE, scene } = T;
  const ff = (pose, o) => L.silTex(T, 128, 256, pose, o);
  // Ngô Quyền: rounded hero (B) with a cloak; no authentic likeness exists (chip "hình minh họa")
  S.ngo = B.bPerson(T, 'ngo');
  scene.add(S.ngo);
  // stake team (b3): two B log carriers (shoulder walk) + a B striker with a wooden mallet (3 stepped frames)
  S.carriers = [0, 1].map((i) => { const c = B.bPerson(T, 'carrier', { outline: false, skin: B.SKIN[i + 1], height: 1.64 - 0.03 * i, top: ['#6a4a2e', '#3a4a6a'][i] }); scene.add(c); return c; });
  S.mallet = B.bPerson(T, 'carrier', { outline: false, skin: B.SKIN[3], height: 1.7, top: '#5a4a30', wrap: '#8a6a3c' });
  K.attach(S.mallet, 'handR', B.malletProp(T));
  scene.add(S.mallet);
  S.log = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.6, 6), new THREE.MeshStandardMaterial({ color: '#5a3e24', roughness: 1, flatShading: true }));
  S.log.rotation.z = Math.PI / 2;
  scene.add(S.log);
  S.puff = L.texSprite(T, L.puffTex(T, 'c09s03-mud', '120,100,80'), 1, 1, { opacity: 0 });
  scene.add(S.puff);
  // scale figures for the cross-section (child 1,2 m, door 2 m) stay diagram OUTLINES (not people)
  S.kidRef = L.figureSprite(T, [ff((c, w, h) => L.drawPerson(c, w / 2, h - 4, h * 0.9, { kid: true, aL: 0.3, aR: -0.3 }, 'rgba(0,0,0,0)', '#ffe2a8'))], 1.2);
  S.doorRef = L.figureSprite(T, [T.canvasTexture(128, 256, (c) => { c.strokeStyle = '#ffe2a8'; c.lineWidth = 8; c.strokeRect(20, 6, 88, 246); c.beginPath(); c.arc(90, 140, 5, 0, TAU); c.stroke(); })], 2.0);
  scene.add(S.kidRef, S.doorRef);
}

function buildMap(T, S) {
  const { THREE, scene } = T;
  const g = new THREE.Group();
  g.position.set(MAP[0], MAP[1], MAP[2]);
  const tex = T.canvasTexture(1024, 720, (c) => mapTex(c, 1024, 720));
  const top = new THREE.MeshStandardMaterial({ map: tex, roughness: 1 });
  const side = new THREE.MeshStandardMaterial({ color: '#6a4a2a', roughness: 1 });
  const tile = new THREE.Mesh(new THREE.BoxGeometry(40, 1, 28), [side, side, top, side, side, side]);
  tile.receiveShadow = true;
  g.add(tile);
  // a few relief bumps (mountains of the north)
  const mm = new THREE.MeshStandardMaterial({ color: '#7a8a5a', roughness: 1, flatShading: true });
  const r = T.rng('c09s03-mapmtn');
  for (let i = 0; i < 16; i++) {
    const u = 0.05 + r() * 0.45, v = 0.05 + r() * 0.3;
    const m = new THREE.Mesh(new THREE.ConeGeometry(0.8 + r() * 1.2, 0.8 + r() * 1.6, 5), mm);
    m.position.set((u - 0.5) * 40, 0.5 + 0.5, (v - 0.5) * 28);
    m.castShadow = true;
    g.add(m);
  }
  scene.add(g);
  S.map = g;
  // ship tokens
  const tokM = new THREE.MeshStandardMaterial({ color: '#3a2a1a', roughness: 1, flatShading: true });
  const sailM = new THREE.MeshStandardMaterial({ color: '#e8dcc0', roughness: 1, side: THREE.DoubleSide });
  const hull = L.hullGeo(T, 1.2, 0.4, 0.2, 0.1);
  S.tokens = [0, 1, 2, 3, 4, 5].map(() => {
    const t = new THREE.Group();
    t.add(new THREE.Mesh(hull, tokM));
    const s = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.7), sailM); s.position.set(0, 0.45, 0); s.rotation.y = Math.PI / 2;
    t.add(s);
    t.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    scene.add(t);
    return t;
  });
}

function buildSection(T, S) {
  const { THREE, scene } = T;
  const g = new THREE.Group();
  g.position.set(XS[0], XS[1], XS[2]);
  // profile in (z, y), extruded along x
  const sh = new THREE.Shape();
  sh.moveTo(-26, -4);
  sh.lineTo(-26, 3.0); sh.lineTo(-17, 3.0); sh.quadraticCurveTo(-13, 2.6, -11, BED);
  sh.lineTo(11, BED); sh.quadraticCurveTo(13, 2.6, 17, 3.0); sh.lineTo(26, 3.0); sh.lineTo(26, -4);
  sh.closePath();
  // profile drawn in (x = across the river, y); extruded 10 m backwards so the cut face is at z = 0
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 10, bevelEnabled: false, curveSegments: 6 });
  const mud = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#5a4430', roughness: 1, flatShading: true }));
  mud.position.set(0, 0, -10);
  g.add(mud);
  // mud layers on the cut face (thin strips just in front of it)
  for (const [y0, col] of [[-3.2, '#3e2e20'], [-2.3, '#4a3626']]) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(52, 0.5), new THREE.MeshStandardMaterial({ color: col, roughness: 1 }));
    strip.position.set(0, y0, 0.01);
    g.add(strip);
  }
  // grass strips on bank tops
  for (const sx of [-1, 1]) {
    const gr = new THREE.Mesh(new THREE.BoxGeometry(9, 0.25, 10), new THREE.MeshStandardMaterial({ color: '#3a5a2a', roughness: 1, flatShading: true }));
    gr.position.set(sx * 21.5, 3.1, -5);
    g.add(gr);
  }
  // water slab (scaled from bed to wy); its front face sits just behind the cut face, so the mud
  // slopes hide the parts of the box that reach into the banks
  S.slab = new THREE.Mesh(new THREE.BoxGeometry(34, 1, 9.9), new THREE.MeshStandardMaterial({ color: '#3a6a88', transparent: true, opacity: 0.72, roughness: 0.15, metalness: 0.1 }));
  g.add(S.slab);
  scene.add(g);
  S.section = g;
}

function buildCoLoa(T, S) {
  const { THREE, scene } = T;
  const g = new THREE.Group();
  g.position.set(COLOA[0], COLOA[1], COLOA[2]);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(90, 32), new THREE.MeshStandardMaterial({ color: '#4a5a32', roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  g.add(ground);
  const wallM = new THREE.MeshStandardMaterial({ color: '#6a5a3a', roughness: 1, flatShading: true });
  for (const [r, h, rx] of [[36, 2.0, 1.12], [23, 2.4, 1.06], [12, 2.6, 1.0]]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.9, 4, 44), wallM);
    ring.rotation.x = Math.PI / 2; ring.scale.set(rx, 1, h / 0.9); ring.position.y = 0.2;
    ring.receiveShadow = true; ring.castShadow = true;
    g.add(ring);
  }
  const rh = T.rng('c09s03-coloa');
  const hm = new THREE.MeshStandardMaterial({ color: '#3e5232', roughness: 1, flatShading: true });
  for (let i = 0; i < 12; i++) {
    const a = rh() * TAU, d = 62 + rh() * 24;
    const m = new THREE.Mesh(new THREE.ConeGeometry(8 + rh() * 10, 6 + rh() * 10, 6), hm);
    m.position.set(Math.cos(a) * d, 2, Math.sin(a) * d);
    g.add(m);
  }
  const trees = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#4a6a32', roughness: 1, flatShading: true }), 40);
  const tm = new THREE.Matrix4();
  for (let i = 0; i < 40; i++) {
    const a = rh() * TAU, d = 16 + rh() * 40;
    if (Math.abs(d - 23) < 2 || Math.abs(d - 36) < 2.5) continue;
    tm.compose(new THREE.Vector3(Math.cos(a) * d, 1.2, Math.sin(a) * d), new THREE.Quaternion(), new THREE.Vector3(1.4, 1.8, 1.4));
    trees.setMatrixAt(i, tm);
  }
  trees.castShadow = true;
  g.add(trees);
  const hill = new THREE.Mesh(new THREE.SphereGeometry(7, 12, 6, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#4f6436', roughness: 1, flatShading: true }));
  hill.scale.set(1, 0.45, 1);
  g.add(hill);
  const palace = new THREE.Group();
  palace.position.set(0, 3.0, 0);
  const walls = new THREE.Mesh(new THREE.BoxGeometry(6, 2, 3.6), new THREE.MeshStandardMaterial({ color: '#7a3a24', roughness: 1, flatShading: true }));
  walls.position.y = 1;
  const roof = new THREE.Mesh(L.saddleRoof(T, 6.4, 5, 2.0, 0.8), new THREE.MeshStandardMaterial({ color: '#4a3a30', roughness: 0.9, flatShading: true }));
  roof.position.y = 2;
  palace.add(walls, roof);
  palace.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  g.add(palace);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 6, 5), new THREE.MeshStandardMaterial({ color: '#3a2a1a' }));
  pole.position.set(5, 5, 2);
  g.add(pole);
  S.coFlag = new THREE.Mesh(S.penGeo[0], new THREE.MeshStandardMaterial({ map: T.canvasTexture(64, 40, (c) => pennantTex(c, 64, 40)), side: THREE.DoubleSide }));
  S.coFlag.scale.set(2, 2, 2);
  g.add(S.coFlag);
  // 4 A people cheer around the pennant (optional, storyboard 10.2)
  S.coPeople = [[3.2, 3.6], [6.8, 3.6], [3.6, 0.3], [7.2, 0.5]].map(([x, z], i) => { const a = B.aPerson(T, i % 2 ? 'female' : 'casual', { i: i + 1, height: 1.6 }); a.position.set(x, 3.0, z); a.rotation.y = -0.6 + i * 0.5; g.add(a); return a; });
  scene.add(g);
  S.coloa = g;
}

// ---------------------------------------------------------------------------------------
// per-beat state (pure)
// ---------------------------------------------------------------------------------------

const PAL = {
  night: { top: '#0a1230', mid: '#3a5488', bot: '#141c30', fog: '#3a5078', key: '#b8c8f0', water: '#3c6490' },
  dusk: { top: '#141a34', mid: '#c46a4a', bot: '#1a1418', fog: '#5a4450', key: '#ff9a5a', water: '#7a6070' },
  diorama: { top: '#1a2440', mid: '#4a5a78', bot: '#121620', fog: '#2a3450', key: '#ffe0b0', water: '#3a6a88' },
  mist: { top: '#5a6a66', mid: '#9aa89a', bot: '#4a5450', fog: '#8a9890', key: '#e8e8d0', water: '#4a6060' },
  dawnGrey: { top: '#26304a', mid: '#7a88a0', bot: '#262c3a', fog: '#6a7890', key: '#d8d8f0', water: '#3c5878' },
  dawn: { top: '#2a3a6a', mid: '#f2a07a', bot: '#3a2a30', fog: '#c89a8a', key: '#ffc890', water: '#5a6a8a' },
  morning: { top: '#4a6a9a', mid: '#f0d8a8', bot: '#4a5a3a', fog: '#c8c8b0', key: '#ffe0a8', water: '#4a6a7a' },
  under: { top: '#14504a', mid: '#2a8070', bot: '#0c2a26', fog: '#2e8a78', key: '#b0f0d0', water: '#3a9a82' },
};

/** Which set a frame shows. */
function setOf(b, t) {
  if (b === 0) return t < 13.6 ? 'map' : 'estuary';
  if (b === 1) return 'section';
  if (b === 4) return t < 13.2 ? 'estuary' : 'coloa';
  return 'estuary';
}

function camFor(b, t) {
  if (b < 0) return { p: [60, 9, 34], l: [-10, 1, -2], f: 42 };
  if (b === 0) {
    if (t < 13.6) {
      return L.camAt([
        { t: 0, p: [MAP[0] + 2, 36, MAP[2] + 34], l: [MAP[0], 0, MAP[2] + 1], f: 42 },
        { t: 7, p: [MAP[0] + 4, 33, MAP[2] + 30], l: [MAP[0] + 1, 0, MAP[2] + 0.5], f: 42 },
        { t: 11.5, p: [MAP[0] + 4, 22, MAP[2] + 18], l: [MAP[0] + 1, 0, MAP[2] - 0.5], f: 40 },
        { t: 13.6, p: [MAP[0] + 1, 6, MAP[2] + 3], l: [MAP[0], 0, MAP[2]], f: 40 },
      ], t);
    }
    const hy = hf(HILL[0], HILL[2]);
    return L.camAt([
      { t: 13.6, p: [HILL[0] - 6, hy + 4.2, HILL[2] - 6], l: [HILL[0] + 30, 0, HILL[2] + 34], f: 44 },
      { t: 20, p: [HILL[0] - 4.5, hy + 3.4, HILL[2] - 4.0], l: [HILL[0] + 30, 1, HILL[2] + 34], f: 44 },
    ], t);
  }
  if (b === 1) return { p: [XS[0] + 2 + 2 * seg(t, 0, 19), 5.5, XS[2] + 36 - 3 * seg(t, 0, 19)], l: [XS[0], 0.4, XS[2]], f: 40 };
  if (b === 2) {
    return L.camAt([
      { t: 0, p: [-14, -0.3, -9], l: [0, -0.8, 2], f: 42 },
      { t: 7.5, p: [-22, 4, -18], l: [0, -0.8, 0], f: 42 },
      { t: 17, p: [-28, 7, -24], l: [0, 0, 2], f: 42 },
    ], t);
  }
  if (b === 3) {
    if (t >= 6.4 && t < 9.6) { // underwater: hulls glide just above the hidden tips
      return { p: [-16 + 3 * seg(t, 6.4, 9.6), -0.75, -9], l: [8, 0.3, 4], f: 52 };
    }
    return L.camAt([
      { t: 0, p: [2, 4.5, -17], l: [22, 0.8, 1], f: 44 },
      { t: 3.4, p: [0, 4.0, -17], l: [18, 0.8, 1], f: 44 },
      { t: 6.4, p: [-24, 3, -15], l: [8, 0.5, 2], f: 46 },
      { t: 9.6, p: [-26, 6, -24], l: [4, 0, 2], f: 44 },
      { t: 20, p: [-22, 7.5, -26], l: [4, 0, 1], f: 42 },
    ], t);
  }
  if (b === 4) {
    if (t < 13.2) {
      return L.camAt([
        // upstream of the action, over the channel, looking down-river at the rising sun. The old
        // north-bank spot (-40,10,-30) sat on Ngô Quyền's hill flank (a dark slab in 40 % of the frame);
        // here the hill (-30,-34) is >55 deg off the view axis, i.e. out of frame.
        { t: 0, p: [-47, 7.5, 5], l: [-5, 0.8, 0], f: 44 },
        { t: 12, p: [-45, 9, 8], l: [-2, 1, 0], f: 44 },
      ], t);
    }
    const c = COLOA;
    const a = 0.5 + 0.25 * seg(t, 13.2, 22);
    return { p: [c[0] + Math.sin(a) * 62, 30 - 5 * seg(t, 13.2, 22), c[2] + Math.cos(a) * 62], l: [c[0], 2, c[2]], f: 40 };
  }
  return { p: [-22, 7.5, -26], l: [4, 0, 1], f: 42 };
}

function paletteFor(b, t, under) {
  if (under) return { pal: PAL.under, dens: 0.02 };
  if (b < 0) return { pal: PAL.night, dens: 0.009 };
  if (b === 0) return t < 13.6 ? { pal: PAL.diorama, dens: 0.004 } : { pal: PAL.dusk, dens: 0.013 };
  if (b === 1) return { pal: PAL.diorama, dens: 0.004 };
  if (b === 2) return { pal: PAL.mist, dens: lerp(0.026, 0.036, sseg(t, 8, 14)) };
  if (b === 3) return { pal: PAL.night, dens: 0.008, mixTo: PAL.dawnGrey, k: sseg(t, 9.6, 16) };
  if (t < 13.2) return { pal: PAL.dawnGrey, dens: lerp(0.012, 0.006, sseg(t, 0, 6)), mixTo: PAL.dawn, k: sseg(t, 0, 5) };
  return { pal: PAL.morning, dens: 0.004 };
}

export default {
  id: 'c09s03',
  mode: '3d',
  images: {},
  ambient: { name: 'water', vol: 0.15 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Bấm để thấy đoàn thuyền lớn', hotspot: { x: 1300, y: 470 },
      sfx: [{ at: 0.3, name: 'wind', opts: { vol: 0.2, dur: 3 } }, { at: 2.5, name: 'chime', opts: { vol: 0.3 } }, ...[7.6, 8.6, 9.6].map((at) => ({ at, name: 'whoosh', opts: { vol: 0.2 } })),
        { at: 11.0, name: 'water', opts: { vol: 0.2, dur: 3 } }, { at: 14.4, name: 'thud', opts: { size: 'big', pitch: 0.7, vol: 0.3 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Xem nước sông lên xuống', hotspot: { x: 1180, y: 560 },
      sfx: [{ at: 0.5, name: 'water', opts: { vol: 0.25, dur: 6 } }, { at: 1.4, name: 'whoosh', opts: { vol: 0.2 } }, { at: 4.8, name: 'whoosh', opts: { vol: 0.2, pitch: 1.2 } }, { at: 10.1, name: 'chime', opts: { vol: 0.3 } }, { at: 12.0, name: 'splash', opts: { vol: 0.2 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Xem cắm cọc dưới lòng sông', hotspot: { x: 960, y: 640 },
      sfx: [...[3.0, 3.8, 4.6, 5.4, 6.2].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.35 } })), { at: 9.0, name: 'water', opts: { vol: 0.25, dur: 6 } }, { at: 12.0, name: 'splash', opts: { vol: 0.2 } }, { at: 14.0, name: 'hum', opts: { vol: 0.12 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Xem nước rút, thuyền mắc cọc', hotspot: { x: 900, y: 560 },
      sfx: [{ at: 0.3, name: 'water', opts: { vol: 0.2, dur: 4 } }, { at: 3.0, name: 'whoosh', opts: { vol: 0.3 } }, { at: 5.0, name: 'whoosh', opts: { vol: 0.3, pitch: 0.7 } }, { at: 6.6, name: 'hum', opts: { vol: 0.2 } },
        { at: 11.4, name: 'water', opts: { vol: 0.25, dur: 5 } }, { at: 13.8, name: 'thud', opts: { size: 'big', vol: 0.4 } }, { at: 15.6, name: 'impact', opts: { vol: 0.35 } }, { at: 16.6, name: 'impact', opts: { vol: 0.3 } }, { at: 17.0, name: 'rumble', opts: { vol: 0.2, dur: 1.5 } }] },
    { id: 'b5', duration: DUR[4], hint: 'Xem cờ tiến, mặt trời lên', hotspot: { x: 1250, y: 250 },
      sfx: [...[1.3, 1.9, 2.5, 3.1].map((at) => ({ at, name: 'thud', opts: { size: 'big', pitch: 0.8, vol: 0.4 } })), { at: 5.0, name: 'chirp', opts: { vol: 0.3 } }, { at: 6.0, name: 'whoosh', opts: { vol: 0.25 } },
        { at: 8.2, name: 'water', opts: { vol: 0.2, dur: 3 } }, { at: 13.6, name: 'chime', opts: { vol: 0.35 } }, { at: 16.6, name: 'sparkle', opts: { vol: 0.3 } }] },
    { id: 'b6', duration: DUR[5], hint: 'Xem lại cả chương nhỏ', hotspot: { x: 960, y: 480 }, recap: { title: 'Tóm tắt', at: { 0: 9, 2: 8.5 } },
      sfx: [...[1.0, 4.6, 8.0].map((at) => ({ at, name: 'chime', opts: { vol: 0.3 } })), { at: 4.8, name: 'water', opts: { vol: 0.15, dur: 2 } }, { at: 15.8, name: 'whoosh', opts: { vol: 0.25 } }, { at: 21.0, name: 'chirp', opts: { vol: 0.2 } }] },
  ],

  init3d(T, S) {
    const { THREE, scene } = T;
    const hi = T.quality >= 1;
    scene.fog = new THREE.FogExp2('#0e1828', 0.02);
    S.sky = L.skyDome(T);
    scene.add(S.sky);
    S.hemi = new THREE.HemisphereLight('#8aa0c8', '#2a2018', 0.6);
    scene.add(S.hemi);
    S.key = new THREE.DirectionalLight('#ffd8a0', 1.6);
    S.key.castShadow = hi;
    if (hi) {
      S.key.shadow.mapSize.set(1024, 1024);
      Object.assign(S.key.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 220 });
      S.key.shadow.bias = -0.0008;
    }
    scene.add(S.key, S.key.target);
    // moonlight: cool rim light from behind-above the ships so hulls, sails and stakes read at night
    S.moon = new THREE.DirectionalLight('#aac4ff', 0);
    S.moon.position.set(-40, 50, 60);
    scene.add(S.moon);
    S.sun = T.glow('#ffb070', 110, 0);
    scene.add(S.sun);
    buildEstuary(T, S);
    buildShips(T, S);
    buildBoats(T, S);
    buildPeople(T, S);
    buildMap(T, S);
    buildSection(T, S);
    buildCoLoa(T, S);
    S.m4 = new THREE.Matrix4(); S.q4 = new THREE.Quaternion(); S.v3 = new THREE.Vector3(); S.s3 = new THREE.Vector3(); S.e = new THREE.Euler();
    S.lean = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -LEAN);   // stakes lean toward the sea
  },

  render3d(T, b, t, S) {
    const { scene } = T;
    const time = T.time;
    const set = setOf(b, t);
    const w = wy(b, t);
    const st = step(t, 12);
    const pose = camFor(b, t);
    L.setCam(T, pose, time, b === 1 ? 0.1 : 0.3);
    const cp = T.camera.position;
    const under = set === 'estuary' && cp.y < w - 0.05;

    // ---- visibility reset
    S.estuary.visible = set === 'estuary';
    S.map.visible = set === 'map';
    S.tokens.forEach((k) => { k.visible = false; });
    S.section.visible = set === 'section';
    S.coloa.visible = set === 'coloa';
    S.ships.forEach((s) => { s.visible = set === 'estuary'; });
    S.boats.forEach((s) => { s.visible = false; });
    S.farBoats.forEach((s) => { s.visible = false; });
    S.drums.forEach((s) => { s.visible = false; });
    S.boatman.visible = false;
    S.bankFlags.forEach((s) => { s.visible = set === 'estuary' && b === 4; });
    S.lanternBoat.visible = false;
    S.lanternLight.intensity = 0;
    S.ngo.visible = false;
    S.carriers.forEach((s) => { s.visible = false; });
    S.mallet.visible = false;
    S.log.visible = false;
    S.puff.visible = false;
    S.kidRef.visible = S.doorRef.visible = false;
    S.splinters.visible = false;
    S.stars.visible = b < 0;
    S.sun.visible = false;

    // ---- palette, fog, light
    const P = paletteFor(b, t, under);
    const pal = P.mixTo ? L.mixPal(T, P.pal, P.mixTo, P.k) : P.pal;
    const sunDir = b === 4 ? [1, lerp(-0.02, 0.12, sseg(t, 0, 8)), 0.15] : b === 0 && set === 'estuary' ? [1, 0.04, 0.6] : b < 0 ? [-0.85, 0.16, -0.5] : [1, 0.3, 0.3];
    const sunAmt = b === 4 && set === 'estuary' ? sseg(t, 0, 4) : b === 0 && set === 'estuary' ? 0.9 : b < 0 ? 0.5 : 0;
    L.setSky(T, S.sky, pal.top, pal.mid, pal.bot, sunAmt ? { color: pal.key, dir: sunDir, amt: sunAmt } : null);
    S.sky.position.copy(cp);
    scene.fog.color.set(pal.fog);
    scene.fog.density = P.dens;
    S.key.color.set(pal.key);
    const night = b < 0 || (b === 3 && t < 9.6);
    S.key.intensity = set === 'map' ? 2.2 : set === 'section' ? 2.8 : set === 'coloa' ? 2.6 : night ? 0.9 : under ? 0.6 : 1.8;
    S.hemi.intensity = set === 'coloa' ? 0.9 : set === 'section' ? 1.0 : under ? 1.3 : night ? 1.1 : 1.0;
    S.moon.intensity = set !== 'estuary' ? 0 : under ? 1.4 : night ? 1.6 : b === 2 ? 1.0 : b === 4 ? 0.8 : 0.9;
    T.renderer.toneMappingExposure = set === 'estuary' && (night || under) ? 1.55 : set === 'estuary' && b === 2 ? 1.25 : 1.1;
    const anchor = set === 'map' ? MAP : set === 'section' ? XS : set === 'coloa' ? COLOA : [0, 0, 0];
    S.key.target.position.set(anchor[0], 0, anchor[2]);
    S.key.position.set(anchor[0] + 40 * sunDir[0] + 10, 30 + 30 * Math.max(0, sunDir[1]), anchor[2] + 25);
    S.key.target.updateMatrixWorld();
    if (sunAmt > 0) {
      S.sun.visible = true;
      S.sun.position.set(cp.x + sunDir[0] * 700, cp.y + sunDir[1] * 700, cp.z + sunDir[2] * 700);
      S.sun.material.opacity = 0.8 * sunAmt;
    }
    S.stars.material.opacity = 0.5;

    // ---- water + mud
    S.water.position.y = w;
    S.waterMat.color.set(pal.water);
    S.waterMat.opacity = under ? 0.6 : 0.84;
    S.rip.offset.set((time * 0.006) % 1, (time * 0.004) % 1);
    S.groundMat.roughness = lerp(0.95, 0.55, clamp((TIDE_HIGH - w) / (TIDE_HIGH - TIDE_LOW), 0, 1));

    // ---- stakes (count grows in b3; all present afterwards)
    const list = S.stakeList;
    const N = list.length;
    let shown = b < 2 ? 0 : b === 2 ? Math.min(N, Math.floor(step(seg(t, 1.0, 8.0), 6) * N)) : N;
    const m4 = S.m4, q4 = S.q4, v3 = S.v3, s3 = S.s3;
    const lean = S.lean;
    for (let i = 0; i < N; i++) {
      const [x, z] = list[i];
      const len = 0 - BED;
      v3.set(x + 0.18, BED + len / 2 - 0.12, z); s3.set(1, len, 1);
      m4.compose(v3, lean, s3); S.stakeWood.setMatrixAt(i, m4);
      // the iron cap sits ON the leaning post top (same lean, centre = top + 0.10 along the post axis);
      // review m5 of iteration 5: it used to float ~0.3 m beside the top and read as a hook
      v3.set(x + 0.18 + LEAN_S * (len / 2 + 0.1), BED + len / 2 - 0.12 + LEAN_C * (len / 2 + 0.1), z); s3.set(1, 1, 1);
      m4.compose(v3, lean, s3); S.stakeTip.setMatrixAt(i, m4);
    }
    // the stake being driven (b3): no cap yet, sinks with each mallet strike
    let driving = null;
    if (b === 2 && shown < N && t > 1 && t < 8) {
      driving = list[shown];
      const strikes = Math.floor(st * 1.25) % 3;
      const len = 0 - BED;
      v3.set(driving[0] + 0.18, BED + len / 2 - 0.12 + 0.45 - strikes * 0.15, driving[1]); s3.set(1, len, 1);
      m4.compose(v3, lean, s3); S.stakeWood.setMatrixAt(N, m4);
    } else { m4.makeScale(0.0001, 0.0001, 0.0001); S.stakeWood.setMatrixAt(N, m4); }
    S.stakeWood.count = shown + 1;
    S.stakeTip.count = shown;
    S.stakeWood.instanceMatrix.needsUpdate = true;
    S.stakeTip.instanceMatrix.needsUpdate = true;

    // ---- estuary content per beat
    if (set === 'estuary') {
      // big ships: floating far at sea before b4
      S.ships.forEach((g, i) => {
        const x = shipX(i, b, t), z = SHIPS[i][1];
        const y = shipY(i, b, t);
        const k = stuck(i, b, t);
        g.position.set(x, y, z);
        g.rotation.set(0, Math.PI, 0);                    // bows point upstream (-x)
        const sgn = i % 2 ? 1 : -1;
        const { pivot, front, back, masts, lantern } = g.userData;
        pivot.rotation.set(sgn * k * 0.22, 0, k * 0.08);
        const crack = b < 3 ? 0 : Math.floor(clamp((b === 3 ? t - 15.4 : 2) / 1.2, 0, 1) * 3) / 3 * (k > 0 ? 1 : 0);
        front.position.set(0.12 * crack, 0, 0); front.rotation.set(0, 0, -0.07 * crack);
        back.position.set(-0.12 * crack, 0, 0); back.rotation.set(0, 0, 0.06 * crack);
        const leanM = b < 3 ? 0 : Math.floor(clamp((b === 3 ? t - 16.8 : 2) / 0.9, 0, 1) * 3) / 3 * (k > 0 ? 1 : 0);
        masts[0].rotation.set(sgn * 0.25 * leanM, 0, -0.18 * leanM);
        masts[1].rotation.set(0, 0, 0);
        lantern.material.opacity = b <= 3 && b !== 2 ? 1 : 0.5;
        g.visible = b >= 0 && b !== 2 && (b !== 0 || t >= 13.6);
      });
      // splinters pop out of cracked hulls (stepped)
      const crackT = b === 3 ? t - 15.4 : b > 3 ? 4 : -1;
      if (crackT > 0) {
        S.splinters.visible = true;
        const fr = Math.min(3, Math.floor(crackT / 0.3));
        S.splSeed.forEach(([a, c2, d], j) => {
          const si = j % 4;
          const sx = SHIPS[si][0], sz = SHIPS[si][1];
          const out = fr / 3;
          v3.set(sx + (a - 0.5) * 1.5, shipY(si, b, t) - 0.2 + out * (0.4 + c2) - (fr >= 3 ? out * 0.6 : 0), sz + (c2 - 0.5) * 2 * (1 + out));
          S.e.set(a * 6, d * 6, c2 * 6); q4.setFromEuler(S.e); s3.set(1, 1, 1);
          m4.compose(v3, q4, s3); S.splinters.setMatrixAt(j, m4);
        });
        S.splinters.instanceMatrix.needsUpdate = true;
      }
      // light boats
      const nb = S.boats.length;
      S.boats.forEach((g, i) => {
        const bp = boatPose(i, b, t, nb);
        g.visible = bp.vis;
        if (!bp.vis) return;
        g.position.set(bp.x, Math.max(w, BED + 0.3) + 0.05 + 0.04 * Math.sin(time * 1.3 + i), bp.z);
        g.rotation.set(0, bp.rot, 0.03 * Math.sin(time * 1.1 + i));
        g.userData.rowers.forEach((r, k) => {
          const drop = B.poseA(r, 'row', st, { speed: bp.row ? 0.75 : 0, phase: k * 0.5 + i * 0.17, seatDrop: 0.26 * (1.55 / 1.62) });
          r.position.y = -drop;
          const sw = bp.row ? Math.sin((st * 0.75 + k * 0.5 + i * 0.17) * TAU) : 0;
          g.userData.oars[k].rotation.set(0.1 * sw, 0.38 * sw * (k ? 1 : -1), 0);
        });
        g.userData.pen.geometry = S.penGeo[Math.floor(st * 4 + i) % 3];
      });
      // lantern boat (intro, end of b3)
      if (b < 0 || (b === 2 && t > 12)) {
        S.lanternBoat.visible = true;
        const u = b < 0 ? t : t - 12;
        S.lanternBoat.position.set(b < 0 ? 4 - u * 0.4 : -6 + u * 0.3, w + 0.05, b < 0 ? 3 : -4);
        S.lanternBoat.rotation.set(0, 0.3, 0.03 * Math.sin(time * 1.2));
        S.lanternLight.intensity = 6;
        S.boatman.visible = true;
        S.boatman.position.y = -B.poseA(S.boatman, 'sit', time, {});
      }
      // Ngô Quyền on the hilltop (end of b1): B hero, still back-lit at dusk (a calm silhouette watching the river)
      if (b === 0) {
        S.ngo.visible = true;
        S.ngo.position.set(HILL[0], hf(HILL[0], HILL[2]) - 0.05, HILL[2]);
        S.ngo.rotation.set(0, Math.PI / 4, 0);
        B.poseB(S.ngo, 'stand', st, { phase: 0.2 });
      }
      // stake team (b3, low tide): the striker hits only the TOP of the stake being driven; the carriers use the bank lane
      if (b === 2 && driving) {
        const [dx, dz] = driving;
        const my = hf(dx - 0.9, dz - 0.6);
        S.mallet.visible = true;
        S.mallet.position.set(dx - 0.9, my, dz - 0.6);
        S.mallet.rotation.set(0, Math.atan2(0.9, 0.6), 0);
        const fr = Math.floor(st * 3.75) % 3;
        B.poseB(S.mallet, 'mallet', st, { frame: fr });
        // carriers walk along the bank lane with the log on their shoulders (never near a tip)
        const fx = -21 + 1.2 * clamp(t - 1.2, 0, 7), lz = -12.4;
        S.carriers.forEach((c, k) => {
          const x = fx - 2.4 * k;
          c.visible = true;
          c.position.set(x, hf(x, lz), lz);
          c.rotation.set(0, Math.PI / 2, 0);
          B.poseB(c, 'pole', time, { speed: 0.8, phase: k * 0.5, side: 1 });
        });
        S.log.visible = true;
        S.log.position.set(fx - 1.2, hf(fx - 1.2, lz) + 1.5, lz - 0.28);
        const strike = fr === 2;
        S.puff.visible = strike;
        S.puff.position.set(dx, BED + 0.2, dz);
        S.puff.scale.set(1.2, 0.6, 1);
        S.puff.material.opacity = 0.6;
      }
      // b5: drums struck on the banks, far Nam Hán boats rowing home (no crew drawn)
      if (b === 4) {
        S.drums.forEach((d, i) => {
          d.visible = true;
          const U = d.userData;
          const beat = t > 1.2 && t < 3.6;
          if (U.kind === 'B') B.poseB(U.man, beat ? 'drum' : 'stand', st, { speed: 1.9, phase: i * 0.3 });
          else B.poseA(U.man, 'stand', time, { phase: i * 0.4, bones: beat ? { 'UpperArm.R': [0.7 * Math.sin(st * 12 + i), 0, 0], 'UpperArm.L': [0.7 * Math.sin(st * 12 + i + 2), 0, 0] } : undefined });
        });
        S.bankFlags.forEach((f, i) => { f.userData.pen.geometry = S.penGeo[Math.floor(st * 4 + i) % 3]; });
        S.farBoats.forEach((g, i) => {
          const u = sseg(t, 7.8, 13);
          g.visible = u < 0.98;
          g.position.set(30 + i * 4 + u * 90, w + 0.05, -8 + i * 5);
          g.rotation.set(0, Math.PI * (1 - Math.floor(clamp((t - 7.8) / 0.6, 0, 1) * 3) / 3), 0);
          g.userData.oars.forEach((o, k) => { const sw = Math.sin(st * 4 + i + k * 3); o.rotation.set(0.1 * sw, 0.3 * sw * (k ? 1 : -1), 0); });
        });
      }
    }

    // ---- relief map (b1)
    if (set === 'map') {
      S.tokens.forEach((k, i) => {
        k.visible = true;
        const hop = clamp(Math.floor((t - 7.6 - i * 0.12) * 3) / 3 / 3.4, 0, 1);    // stepped hops
        const pos = hop * (TOKEN_PATH.length - 1);
        const j = Math.min(TOKEN_PATH.length - 2, Math.floor(pos)), f = pos - j;
        const u = lerp(TOKEN_PATH[j][0], TOKEN_PATH[j + 1][0], f) + (i % 3) * 0.018;
        const v = lerp(TOKEN_PATH[j][1], TOKEN_PATH[j + 1][1], f) + Math.floor(i / 3) * 0.028;
        const [x, , z] = mapPt(u, v);
        k.position.set(x, 0.55 + (t > 7.6 && t < 11.2 && Math.floor(t * 3) % 2 ? 0.25 : 0), z);
        const d = TOKEN_PATH[j + 1], c = TOKEN_PATH[j];
        k.rotation.set(0, Math.atan2(-(d[1] - c[1]), d[0] - c[0]) + Math.PI, 0);
      });
    }

    // ---- cross-section (b2)
    if (set === 'section') {
      const h = w - BED;
      S.slab.scale.set(1, Math.max(0.01, h), 1);
      S.slab.position.set(0, BED + h / 2, -5.0);
      S.ngo.visible = true;
      S.ngo.position.set(XS[0] - 19.5, 3.2, XS[2] - 2);
      S.ngo.rotation.set(0, Math.PI / 2, 0);
      if (t > 2 && t < 15) B.poseB(S.ngo, 'point', st, { dir: 0 }); else B.poseB(S.ngo, 'stand', st, {});
      S.kidRef.visible = S.doorRef.visible = true;
      S.kidRef.position.set(XS[0] + 14.5, 3.2, XS[2] - 1);
      S.doorRef.position.set(XS[0] + 17, 3.2, XS[2] - 1);
    }

    // ---- Cổ Loa (end of b5)
    if (set === 'coloa') {
      S.coFlag.geometry = S.penGeo[Math.floor(st * 4) % 3];
      S.coFlag.position.set(5, 6.4 + 1.2 * sseg(t, 14, 16), 2);
      S.coPeople.forEach((a, i) => { B.poseA(a, t > 14.6 ? 'cheer' : 'stand', time, { phase: i * 0.4 }); });
    }
  },

  render(g, b, t, S) {
    const T3 = g.three;
    if (b < 0) {
      g.text.era('Năm 938', g.p(t, 0.2, 1.4), { sub: 'Bạch Đằng · khoảng 1.100 năm trước' });
      L.motes(g, 'c09s03-intro', '#bcd0ff', 30, 0.3);
      return;
    }
    if (b === 0) {
      const set = setOf(b, t);
      g.text.era('Năm 938', g.p(t, 0.2, 1.2) * (1 - g.p(t, 6, 7)));
      if (set === 'map') {
        // time ribbon: about 1,000 years
        const a = g.p(t, 0.4, 1.2) * (1 - g.p(t, 12.6, 13.4));
        const fill = g.p(t, 0.8, 6.5, 'inOutSine');
        const ctx = g.ctx;
        ctx.save(); ctx.globalAlpha = a;
        ctx.fillStyle = 'rgba(8,12,24,0.66)'; ctx.fillRect(560, 712, 800, 30);
        const gr = ctx.createLinearGradient(560, 0, 1360, 0); gr.addColorStop(0, '#8a6a3a'); gr.addColorStop(1, '#ffcf7a');
        ctx.fillStyle = gr; ctx.fillRect(560, 712, 800 * fill, 30);
        ctx.strokeStyle = 'rgba(255,214,140,0.8)'; ctx.lineWidth = 2; ctx.strokeRect(560, 712, 800, 30);
        ctx.restore();
        L.chip(g, 'khoảng 1.000 năm phương Bắc cai trị', 960, 790, { size: 30, alpha: a, border: '#ffcf7a' });
        L.pin(g, 'phương Bắc', { x: MAP[0] - 8, y: 1.5, z: MAP[2] - 11 }, 40, { alpha: a, size: 30, border: '#c8b090' });
        L.pin(g, 'Nam Hán', { x: mapPt(0.86, 0.18)[0], y: 1, z: mapPt(0.86, 0.18)[2] }, 60, { alpha: win(t, CUE1[1], 13.3), size: 32, border: '#e8b060' });
        const mouth = mapPt(0.5, 0.5);
        L.pin(g, 'cửa sông Bạch Đằng', { x: mouth[0], y: 0.6, z: mouth[2] }, 110, { alpha: win(t, CUE1[1] + 1.5, 13.3), size: 32, border: '#7ac8ff' });
        const cl = mapPt(0.36, 0.5);
        L.pin(g, 'Cổ Loa', { x: cl[0], y: 0.6, z: cl[2] }, 60, { alpha: win(t, 2.5, 13.3), size: 28, border: '#ffd27a', dx: -60 });
        L.dip(g, win(t, 13.0, 14.3, 0.6));
      } else {
        L.pin(g, 'Ngô Quyền · hình minh họa', { x: HILL[0], y: hf(HILL[0], HILL[2]) + 2.0, z: HILL[2] }, 80, { alpha: g.p(t, 14.4, 15.2), size: 32, border: '#ffd27a' });
        L.dip(g, win(t, 13.0, 14.3, 0.6));
      }
      return;
    }
    if (b === 1) {
      // tide gauge (vertical ruler) tracking wy
      const w = wy(b, t);
      if (T3) {
        const pH = T3.project({ x: XS[0] + 9, y: TIDE_HIGH, z: XS[2] });
        const pL = T3.project({ x: XS[0] + 9, y: TIDE_LOW, z: XS[2] });
        const pW = T3.project({ x: XS[0] + 9, y: w, z: XS[2] });
        const x = 1650, ctx = g.ctx;
        ctx.save();
        ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(x, pH.y - 20); ctx.lineTo(x, pL.y + 20); ctx.stroke();
        for (let k = 0; k <= 6; k++) { const y = lerp(pH.y, pL.y, k / 6); ctx.beginPath(); ctx.moveTo(x - (k % 3 ? 10 : 18), y); ctx.lineTo(x, y); ctx.stroke(); }
        ctx.setLineDash([10, 8]); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(160,210,255,0.7)';
        ctx.beginPath(); ctx.moveTo(pW.x, pW.y); ctx.lineTo(x, pW.y); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = '#7ac8ff'; ctx.beginPath(); ctx.moveTo(x + 6, pW.y); ctx.lineTo(x + 30, pW.y - 14); ctx.lineTo(x + 30, pW.y + 14); ctx.closePath(); ctx.fill();
        ctx.restore();
        L.chip(g, 'khoảng 3 m', x + 40, (pH.y + pL.y) / 2, { size: 28, align: 'left', alpha: g.p(t, CUE2[3], CUE2[3] + 0.6), border: '#ffd27a' });
        const falling = (t > 1 && t < 4.5) || (t > 9.5 && t < 13.5);
        const rising = t >= 4.5 && t < 8;
        L.chip(g, 'nước rút', x - 30, pL.y + 60, { size: 30, align: 'right', alpha: falling || t >= 13.5 ? 1 : 0.6, border: '#7ac8ff' });
        L.chip(g, 'nước lên', x - 30, pH.y - 56, { size: 30, align: 'right', alpha: rising ? 1 : 0.6, border: '#7ac8ff' });
        L.pin(g, 'em bé 1,2 m', { x: XS[0] + 14.5, y: 4.5, z: XS[2] - 1 }, 60, { dx: -70, size: 24, alpha: g.p(t, 1, 1.6), border: 'rgba(255,226,168,0.6)' });
        L.pin(g, 'cửa 2 m', { x: XS[0] + 17, y: 5.3, z: XS[2] - 1 }, 70, { dx: 30, size: 24, alpha: g.p(t, 1.4, 2), border: 'rgba(255,226,168,0.6)' });
        L.pin(g, 'Ngô Quyền', { x: XS[0] - 19.5, y: 5.2, z: XS[2] - 2 }, 60, { size: 30, alpha: g.p(t, 2, 2.6), border: '#ffd27a' });
      }
      L.chip(g, 'thủy triều', 960, 150, { size: 40, icon: '🌊', alpha: g.p(t, CUE2[1], CUE2[1] + 0.6), border: '#7ac8ff' });
      return;
    }
    if (b === 2) {
      L.chip(g, 'cọc gỗ, đầu bịt sắt nhọn', 960, 150, { size: 34, alpha: win(t, CUE3[1], 11.5), border: '#c8a070' });
      L.chip(g, 'lúc nước rút', 330, 790, { size: 28, icon: '🌊', alpha: win(t, 0.6, 8.6), border: '#7ac8ff' });
      L.chip(g, 'nước dâng lên', 330, 790, { size: 28, icon: '🌊', alpha: win(t, 9.0, 40), border: '#7ac8ff' });
      L.chip(g, 'Cọc đã ẩn dưới nước', 960, 150, { size: 38, icon: '🤫', alpha: g.p(t, 13.8, 14.5), border: '#ffd27a' });
      return;
    }
    if (b === 3) {
      L.dip(g, Math.max(win(t, 6.0, 6.8, 0.4), win(t, 9.2, 10.0, 0.4)) * 0.6, '#0a2a26');
      L.chip(g, 'giả vờ thua chạy', 960, 150, { size: 36, alpha: win(t, 3.4, 6.2), border: '#ffd27a' });
      L.chip(g, 'cọc ẩn ngay dưới thuyền', 960, 150, { size: 34, alpha: win(t, 6.8, 10.2), border: '#7ac8ff' });
      L.chip(g, 'nước rút', 1640, 300, { size: 32, icon: '⬇️', alpha: win(t, CUE4[2], 40), border: '#7ac8ff' });
      if (t > CUE4[2]) {
        // small tide gauge at the right
        const w = wy(b, t), ctx = g.ctx;
        const yOf = (v) => lerp(560, 380, (v - TIDE_LOW) / (TIDE_HIGH - TIDE_LOW));
        ctx.save(); ctx.globalAlpha = g.p(t, CUE4[2], CUE4[2] + 0.6);
        ctx.fillStyle = 'rgba(8,12,24,0.6)'; ctx.fillRect(1620, 360, 40, 220);
        ctx.fillStyle = '#4a8ac0'; ctx.fillRect(1626, yOf(w), 28, 574 - yOf(w));
        ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 2; ctx.strokeRect(1620, 360, 40, 220);
        ctx.restore();
      }
      L.chip(g, 'mắc cọc, kẹt lại', 960, 150, { size: 38, alpha: g.p(t, 14.2, 14.8), border: '#ffd27a' });
      return;
    }
    if (b === 4) {
      if (t < 13.2) {
        L.chip(g, 'cờ và thuyền tiến ra', 960, 150, { size: 34, alpha: win(t, 1.6, 7.6), border: '#ffd27a' });
        L.chip(g, 'thuyền Nam Hán rút về biển', 960, 150, { size: 34, alpha: win(t, 8.2, 12.4), border: '#c8c8d0' });
      }
      L.dip(g, win(t, 12.4, 13.9, 0.7));
      L.chip(g, 'Năm 939: Ngô Quyền xưng vương', 960, 150, { size: 38, icon: '👑', alpha: g.p(t, 13.8, 14.5), border: '#ffd27a' });
      L.chip(g, 'đóng đô ở Cổ Loa', 960, 240, { size: 32, alpha: g.p(t, 14.6, 15.2), border: '#ffd27a' });
      L.chip(g, 'khép lại khoảng 1.000 năm Bắc thuộc', 960, 790, { size: 30, alpha: g.p(t, CUE5[4], CUE5[4] + 0.6), border: '#c8b090' });
    }
  },
};
