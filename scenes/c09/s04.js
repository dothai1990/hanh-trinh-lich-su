/**
 * scenes/c09/s04.js — c09s04 "Sông Như Nguyệt" (three.js, mode '3d', iteration 7, people rule "A+B").
 *
 * Role:      the 1077 river line told in six beats (storyboard docs/superpowers/specs/2026-10-16-c09-rest-storyboard.md §2):
 *            intro: a dark river and one lantern at a small temple; b1 dawn over Thăng Long (market street, a hall on
 *            steps, a lotus pagoda, the legend dragon-shaped cloud rising from the river, then the real Linh Xứng stele
 *            photo); b2 the south bank turns into a line: an earth rampart grows in four steps, bamboo fence posts appear
 *            row by row, people carry earth up the slope, grey-blue tents pop up on the far bank (nobody drawn there);
 *            b3 days and nights pass three times, rafts stay tied on the north bank, guards stand on the platforms with
 *            small ochre pennants and one sits by a fire; b4 a moonlit night: the camera glides to the little temple of
 *            the river gods, the first two lines of Nam quốc sơn hà appear in gold (Hán text + Vietnamese + meaning);
 *            b5 pale dawn: the tents fold, a column of carts walks away north into the fog, a messenger boat crosses and
 *            returns, a fisherman and birds on the calm sông Cầu; b6 engine recap montage.
 * People:    A (glTF, ./_lib_a.js `A`) = townsfolk, monks, earth workers, platform guards, the fisherman; B (rounded) = Lý
 *            Thường Kiệt (generic face, chip "hình minh họa"), two shoulder-pole carriers (b2), the seated guard by the fire
 *            (b3, b4), the messenger rower (b5). The other side is never drawn as people: tents, banners and carts only.
 * Images:    c09/linh_xung_stele (b1 card), c09/song_cau (b5 card).
 * Inputs:    3D scene contract (js/core/three3d.js header); narration content/narration/c09.json (6 beats); kit
 *            ../../js/fx3d/index.js; ./_lib_a.js. CUE* = sentence starts (s) estimated from the mp3 durations.
 * Outputs:   default export scene module.
 * Invariants: render3d/render are pure functions of (b, t); render3d resets everything it animates each frame, never creates
 *            or disposes objects; people step at 12 fps; counts follow T.quality; labels at y <= ~820. Child safety: nobody
 *            holds a weapon, fence tops are blunt, nobody is drawn on the north bank, the far column is carts only, only the
 *            FIRST TWO lines of the poem appear (lines 3-4 contain "giặc"), no crossing, no night raid, no fighting.
 * Failure:   without WebGL the engine shows its friendly 2D frame; render() tolerates g.three = null; a missing glTF model
 *            falls back to the rounded person.
 */
import * as K from '../../js/fx3d/index.js';
import * as P from './_lib_a.js';

const { TAU, clamp, lerp, seg, sseg, win, step } = K;

const DUR = [21, 19, 19, 24, 22, 23];
const CUE1 = [0.3, 7.3, 11.1, 13.6];
const CUE2 = [0.3, 3.7, 10.9, 14.8];
const CUE3 = [0.3, 4.0, 9.3, 11.9];
const CUE4 = [0.3, 5.2, 10.3, 13.8, 16.3, 17.9];
const CUE5 = [0.3, 1.6, 7.7, 13.6, 15.2];

const CITY = [0, 0, 320];            // Thăng Long (b1)
const RAMP_Z = 24;                   // rampart crest line (south bank)
const FENCE_Z = 20.4;                // bamboo fence in front of the rampart
const TEMPLE = [16, 16.2];           // temple of the river gods
const PLAT_X = [-30, -10, 12, 34];   // watch platforms on the crest
const POEM = ['南國山河南帝居', '截然定分在天書'];

// ---------------------------------------------------------------------------------------
// land (pure)
// ---------------------------------------------------------------------------------------
const rz = (x) => 2 * Math.sin(x / 40);
const HILLS = [[-80, -110, 26, 30], [0, -122, 32, 36], [90, -110, 28, 32], [-90, 96, 18, 28], [40, 112, 22, 30], [150, -40, 16, 26], [-150, 30, 14, 26]];
const hf = K.hillsHF(HILLS, { base: 0.2, noise: 9, floor: 0.6, river: { z: rz, half: 15, bed: -1.3 } });
const col = K.groundRamp({ low: '#98a058', high: '#4a6a38', wet: '#7a5a3c', riverZ: rz, wetHalf: 11, hLow: 0.4, hHigh: 4 });
/** Crest height of the rampart at the bank (the rampart grows in 4 stepped moves in b2). */
const CREST = 2.4;
const rampK = (b, t) => (b < 1 ? 0 : b === 1 ? Math.floor(clamp((t - 4.4) / 6.0, 0, 1) * 4) / 4 : 1);
/** Slope height from the earth pile (z = 17.5, ground) up to the crest (z = 23): used by the carriers. */
const slopeY = (z, k) => {
  const g0 = hf(0, z);
  if (z <= 20.8) return g0;
  if (z >= 22.8) return hf(0, 22.8) + CREST * k;
  return g0 + CREST * k * ((z - 20.8) / 2.0);
};
/** Phase of the day in b3 (0 dawn, .25 noon, .5 dusk, .75 night): three full days between 0 and 10 s, noon at 10 s. */
const dayF = (t) => (0.22 + Math.min(t, 10) / 3.3) % 1;
/** Ping-pong along a street of length L: [position, direction] (direction +1 = outward). */
const pp = (u, L) => { const m = ((u % (2 * L)) + 2 * L) % (2 * L); return m < L ? [m, 1] : [2 * L - m, -1]; };

// ---------------------------------------------------------------------------------------
// builders
// ---------------------------------------------------------------------------------------
function tentPos(T) {
  const r = T.rng('c09s04-tents');
  const out = [];
  for (let i = 0; i < 24; i++) out.push([-52 + (i % 8) * 14.5 + (r() - 0.5) * 5, -20 - Math.floor(i / 8) * 8 - r() * 3, r() * 3]);
  return out;
}

function buildRiver(T, S) {
  const { THREE, scene } = T;
  const lo = T.quality < 0.75;
  const g = new THREE.Group();
  scene.add(g);
  S.world = g;
  g.add(K.terrain(T, { w: 360, d: 300, nx: lo ? 60 : 92, nz: lo ? 52 : 80, hf, col, x: 20, z: 0 }));
  S.river = K.waterPlane(T, { w: 420, d: 120, color: '#7aa6bc', emissive: '#16304a', opacity: 0.88, repeat: [40, 12] })   // c09s03 water recipe: blue-grey, glints; the sông Cầu silt is only the wet bank tint (review M5);
  g.add(S.river);
  g.add(K.forest(T, { seed: 'c09s04-far', n: lo ? 30 : 60, area: [-90, 40, 110, 80], hf, kinds: ['round'], h: [4, 8], color: '#3f6a30' }));
  g.add(K.forest(T, { seed: 'c09s04-farN', n: lo ? 30 : 60, area: [-90, -90, 110, -50], hf, kinds: ['round'], h: [4, 8], color: '#3f6a30' }));
  // earth rampart: trapezoid profile extruded along x, scaled in y in 4 steps (b2)
  const sh = new THREE.Shape();
  sh.moveTo(-3.4, 0); sh.lineTo(-1.3, CREST); sh.lineTo(1.3, CREST); sh.lineTo(3.4, 0); sh.closePath();
  const L = 130;
  const rg = new THREE.ExtrudeGeometry(sh, { depth: L, bevelEnabled: false });
  rg.rotateY(-Math.PI / 2); rg.translate(L / 2, 0, 0);
  S.ramp = new THREE.Mesh(T.track(rg), K.mat(T, '#8a6a44', { flat: true }));
  S.ramp.position.set(20, hf(0, RAMP_Z) - 0.05, RAMP_Z);
  S.ramp.castShadow = S.ramp.receiveShadow = true;
  g.add(S.ramp);
  // bamboo fence: posts (blunt tops) + two rails, counts grow row by row
  const sp = lo ? 2.4 : 1.2, n = Math.floor(120 / sp);
  S.nFence = n; S.fenceSp = sp;
  S.posts = new THREE.InstancedMesh(T.track(new THREE.CylinderGeometry(0.1, 0.12, 1.7, 6)), K.mat(T, '#b0a05c', { flat: false }), n);
  S.rails = new THREE.InstancedMesh(T.track(new THREE.BoxGeometry(sp, 0.07, 0.07)), K.mat(T, '#a09050', { flat: false }), n * 2);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < n; i++) {
    const x = -40 + i * sp, z = FENCE_Z + 0.3 * Math.sin(i * 0.7), y = hf(x, z);
    // gaps where the carriers climb the slope (x = -8.5, -5.5, 5, 7)
    const gap = [-8.5, -5.5, 5.0, 7.0].some((gx) => Math.abs(x - gx) < 1.0);
    m4.makeTranslation(x, gap ? -50 : y + 0.8, z); S.posts.setMatrixAt(i, m4);
    m4.makeTranslation(x + sp / 2, gap ? -50 : y + 0.55, z); S.rails.setMatrixAt(i * 2, m4);
    m4.makeTranslation(x + sp / 2, gap ? -50 : y + 1.15, z); S.rails.setMatrixAt(i * 2 + 1, m4);
  }
  S.posts.castShadow = true;
  g.add(S.posts, S.rails);
  // watch platforms on the crest: a deck on four posts + a low rail on the river side
  S.decks = PLAT_X.map((x) => {
    const d = new THREE.Group();
    const wood = K.mat(T, '#6a4a2a', { flat: false });
    const dk = new THREE.Mesh(T.track(new THREE.BoxGeometry(2.8, 0.18, 2.4)), wood); dk.position.y = 0.1; dk.castShadow = dk.receiveShadow = true; d.add(dk);
    const rl = new THREE.Mesh(T.track(new THREE.BoxGeometry(2.8, 0.1, 0.08)), wood); rl.position.set(0, 0.75, -1.15); d.add(rl);
    for (const sx of [-1.3, 1.3]) { const pt = new THREE.Mesh(T.track(new THREE.CylinderGeometry(0.05, 0.05, 0.8, 5)), wood); pt.position.set(sx, 0.45, -1.15); d.add(pt); }
    d.position.set(x, hf(x, RAMP_Z) - 0.05 + CREST, RAMP_Z);
    g.add(d); return d;
  });
  S.platBanners = PLAT_X.map((x) => { const bn = P.banner(T, { h: 2.4 }); g.add(bn); return bn; });
  // temple of the river gods + two lanterns
  const tm = K.house(T, { w: 3.2, d: 2.4, h: 1.7, roof: 'saddle', wall: '#7a5a3a', roofColor: '#7a6a44', stilts: 0.3 });
  tm.position.set(TEMPLE[0], hf(TEMPLE[0], TEMPLE[1]), TEMPLE[1]); tm.rotation.y = Math.PI;
  g.add(tm);
  S.lanterns = [-1.3, 1.3].map((dx) => {
    const l = new THREE.Mesh(T.track(new THREE.SphereGeometry(0.16, 8, 6)), new THREE.MeshBasicMaterial({ color: '#ffb860', fog: false }));
    l.position.set(TEMPLE[0] + dx, hf(TEMPLE[0], TEMPLE[1]) + 1.4, TEMPLE[1] - 1.5);
    const gl = T.glow('#ffb860', 3.2, 0); gl.position.copy(l.position); g.add(l, gl);
    const post = new THREE.Mesh(T.track(new THREE.CylinderGeometry(0.04, 0.04, 1.4, 5)), K.mat(T, '#4a3220', { flat: false })); post.position.set(l.position.x, hf(TEMPLE[0], TEMPLE[1]) + 0.7, l.position.z); g.add(post);
    l.userData.glow = gl; return l;
  });
  S.templeLight = new THREE.PointLight('#ffb060', 0, 26, 1.5);
  S.templeLight.position.set(TEMPLE[0], hf(TEMPLE[0], TEMPLE[1]) + 2.2, TEMPLE[1] - 2.2);
  g.add(S.templeLight);
  // small fire on the crest (b3, b4) beside the seated guard
  S.fire = T.glow('#ff8a2a', 2.6, 0); S.fire.position.set(23.2, hf(23.2, RAMP_Z) - 0.05 + CREST + 0.45, RAMP_Z);
  S.fireLight = new THREE.PointLight('#ff8a3a', 0, 14, 1.6); S.fireLight.position.copy(S.fire.position); S.fireLight.position.y += 0.4;
  const logs = new THREE.Mesh(T.track(new THREE.CylinderGeometry(0.28, 0.34, 0.2, 7)), K.mat(T, '#2a1a10', { flat: false })); logs.position.set(23.2, S.fire.position.y - 0.35, RAMP_Z);
  g.add(S.fire, S.fireLight, logs);
  // the earth pile the carriers dig from
  const pile = new THREE.Mesh(T.track(new THREE.ConeGeometry(1.6, 0.9, 8)), K.mat(T, '#8a6a44', { flat: false })); pile.position.set(0, hf(0, 16.4) + 0.35, 16.4); pile.scale.set(2.4, 1, 0.9); g.add(pile); S.pile = pile;
  // north bank: tents (instanced cones), tied rafts (instanced), banners
  S.tentList = tentPos(T);
  S.tents = new THREE.InstancedMesh(T.track(new THREE.ConeGeometry(2.3, 2.6, 5)), K.mat(T, '#8a96a6'), S.tentList.length);
  S.tents.castShadow = true;
  g.add(S.tents);
  S.rafts = new THREE.InstancedMesh(T.track(new THREE.BoxGeometry(3.2, 0.2, 1.6)), K.mat(T, '#6a5a3a', { flat: false }), 5);
  [[-30, -14.5], [-12, -14.8], [6, -14.2], [24, -14.8], [42, -14.4]].forEach(([x, z], i) => { m4.makeTranslation(x, 0.05, z + rz(x)); S.rafts.setMatrixAt(i, m4); });
  g.add(S.rafts);
  S.northBanners = [[-40, -19], [-12, -20], [16, -19], [44, -21]].map(([x, z]) => { const bn = P.banner(T, { h: 3.6, grey: true }); bn.position.set(x, hf(x, z), z); g.add(bn); return bn; });
  // column of carts for b5 (far north, grey banners)
  S.carts = [0, 1, 2, 3, 4, 5].map(() => {
    const c = new THREE.Group();
    const bx = new THREE.Mesh(T.track(new THREE.BoxGeometry(2.0, 0.7, 1.2)), K.mat(T, '#6a5a44', { flat: false })); bx.position.y = 0.75; c.add(bx);
    const cv = new THREE.Mesh(T.track(new THREE.BoxGeometry(1.8, 0.6, 1.1)), K.mat(T, '#8a8a90')); cv.position.y = 1.4; c.add(cv);
    for (const z of [-0.65, 0.65]) { const w = new THREE.Mesh(T.track(new THREE.CylinderGeometry(0.45, 0.45, 0.1, 10)), K.mat(T, '#3a2a1a')); w.rotation.x = Math.PI / 2; w.position.set(0, 0.45, z); c.add(w); }
    const bn = P.banner(T, { h: 2.4, grey: true }); bn.position.set(-0.9, 0.9, 0); c.add(bn); c.userData.banner = bn;
    g.add(c); return c;
  });
  // moon and mist
  S.moon = T.glow('#e8f0ff', 22, 0); scene.add(S.moon);
  const pt = K.puffTex(T, 'c09s04-mist', '210,216,226');
  S.mist = [0, 1, 2, 3, 4, 5].map((i) => { const s = K.texSprite(T, pt, 40, 10, { opacity: 0 }); s.position.set(-40 + i * 24, 1.2, 6 + (i % 2) * 6); g.add(s); return s; });
}

function buildCity(T, S) {
  const { THREE, scene } = T;
  const g = new THREE.Group();
  g.position.set(CITY[0], 0, CITY[2]);
  const ground = new THREE.Mesh(T.track(new THREE.CircleGeometry(70, 24)), K.mat(T, '#9a8a58', { flat: false }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  const water = K.waterPlane(T, { w: 200, d: 40, color: '#7aa6bc', emissive: '#16304a', opacity: 0.88, repeat: [30, 6] });
  water.position.set(0, 0.05, -34);
  g.add(ground, water);
  S.cityWater = water;
  // the hall on a stepped platform (back), curled roof; pagoda on one pillar (right); wall behind
  const base = new THREE.Mesh(T.track(new THREE.BoxGeometry(18, 1.2, 10)), K.mat(T, '#9a9084')); base.position.set(0, 0.6, -14); base.receiveShadow = true; g.add(base);
  for (let k = 0; k < 4; k++) { const st = new THREE.Mesh(T.track(new THREE.BoxGeometry(5, 0.3, 0.55)), K.mat(T, '#aaa094')); st.position.set(0, 1.05 - 0.3 * k, -8.6 + 0.55 * k + 0.3); g.add(st); }
  const hall = K.house(T, { w: 12, d: 6, h: 3.6, roof: 'saddle', wall: '#8a3a2a', roofColor: '#7a6a44', door: false });
  hall.position.set(0, 1.2, -14); g.add(hall);
  for (const px of [-5, -3, -1, 1, 3, 5]) { const pc = new THREE.Mesh(T.track(new THREE.CylinderGeometry(0.22, 0.26, 3.4, 8)), K.mat(T, '#5a2a1a', { flat: false })); pc.position.set(px, 2.9, -10.8); pc.castShadow = true; g.add(pc); }
  S.hall = hall;
  const pil = new THREE.Mesh(T.track(new THREE.CylinderGeometry(0.5, 0.7, 7, 8)), K.mat(T, '#9a9084')); pil.position.set(17, 3.5, -10); pil.castShadow = true; g.add(pil);
  for (let i = 0; i < 6; i++) { const pe = new THREE.Mesh(T.track(new THREE.ConeGeometry(2.8 - i * 0.3, 0.8, 8)), K.mat(T, i % 2 ? '#8a7a54' : '#7a6a44', { side: THREE.DoubleSide })); pe.position.set(17, 7 + i * 0.5, -10); pe.rotation.x = Math.PI; g.add(pe); }
  const wl = new THREE.Mesh(T.track(new THREE.BoxGeometry(80, 3, 0.8)), K.mat(T, '#9a9084')); wl.position.set(0, 1.5, -22); g.add(wl);
  // market street: stalls with coloured awnings (instanced boxes), two rows
  const stalls = new THREE.InstancedMesh(T.track(new THREE.BoxGeometry(1.8, 0.9, 1.2)), K.mat(T, '#7a5a34'), 12);
  const awn = new THREE.InstancedMesh(T.track(new THREE.BoxGeometry(2.2, 0.08, 1.6)), K.mat(T, '#ffffff'), 12);
  const m4 = new THREE.Matrix4(), c = new THREE.Color();
  const AW = ['#c8902a', '#2e3f66', '#a8472a', '#5a7a3a'];
  for (let i = 0; i < 12; i++) {
    const side = i % 2 ? 1 : -1, row = Math.floor(i / 2);
    const x = side * 7.2, z = -3 + row * 3.0;
    m4.makeTranslation(x, 0.45, z); stalls.setMatrixAt(i, m4);
    m4.makeTranslation(x - side * 0.1, 1.35, z + 0.1); awn.setMatrixAt(i, m4);
    c.set(AW[i % 4]); awn.setColorAt(i, c);
  }
  stalls.castShadow = awn.castShadow = true;
  g.add(stalls, awn);
  // trees on both sides
  g.add(K.forest(T, { seed: 'c09s04-city', n: 26, area: [-50, -24, 50, 12], hf: () => 0, kinds: ['round'], h: [3, 6], color: '#4f7a36', avoid: (x, z) => Math.abs(x) < 9 }));
  // dragon cloud: 26 puffs along a rising curve (legend; appears in b1)
  const pt = K.puffTex(T, 'c09s04-cloud', '246,236,214');
  S.dragon = [];
  for (let i = 0; i < 40; i++) {
    const s = K.texSprite(T, pt, 9, 5, { opacity: 0, fog: false, color: '#ffe0a0' });
    g.add(s); S.dragon.push(s);
  }
  scene.add(g);
  S.city = g;
}

function buildPeople(T, S) {
  const { THREE, scene } = T;
  const g = new THREE.Group();
  scene.add(g);
  S.ppl = g;
  const POOL = [['woman', 0], ['man', 0], ['worker', 0], ['woman', 1], ['man', 1], ['worker', 1], ['robe', 0], ['robe', 1], ['worker', 2], ['man', 2], ['worker', 0], ['woman', 2]];
  S.pool = POOL.map(([m, i], k) => P.A(T, m, i, { skin: P.SKIN[k % 4], colors: m === 'robe' ? { Clothes: k % 2 ? '#c8902a' : '#d8a030', Band: '#5e3a1a' } : {} }));
  S.poolBlobs = S.pool.map(() => P.blobFor(T, g, 0.4));
  S.pool.forEach((c) => g.add(c));
  S.ltk = P.hero(T, { robe: '#6a4a30', top: '#6a4a30', wrap: '#16110c', band: P.COL.gold, belt: P.COL.ochre, skin: P.SKIN[1], height: 1.64 });
  S.b2 = P.B(T, { height: 1.6, skin: P.SKIN[3], top: P.COL.brown2, kilt: P.COL.linen2, wrap: P.COL.indigo, band: P.COL.ochre });
  S.b3 = P.B(T, { height: 1.62, skin: P.SKIN[0], top: P.COL.indigo, kilt: P.COL.linen, hair: '#14100c' });
  S.bb = [S.ltk, S.b2, S.b3].map(() => P.blobFor(T, g, 0.42));
  g.add(S.ltk, S.b2, S.b3);
  S.pole2 = P.shoulderPole(T, S.b2, { len: 1.5, fill: '#6a4a2a' });
  S.pole3 = P.shoulderPole(T, S.b3, { len: 1.5, fill: '#6a4a2a' });
  // baskets of the A carriers (in front of the chest) and the earth heap on the slope
  S.basket = [0, 1].map(() => { const b = P.basket(T, { r: 0.23, h: 0.2, fill: '#6a4a2a' }); g.add(b); return b; });
  // boats (b5): messenger boat (B rower, ochre pennant) and the fisherman's small boat
  S.mBoat = P.boat3d(T, { length: 4.6, beam: 1.0 });
  const pn = P.banner(T, { h: 1.9 }); pn.position.set(1.5, 0.2, 0); S.mBoat.add(pn); S.mBoat.userData.pn = pn;
  g.add(S.mBoat);
  S.fBoat = P.boat3d(T, { length: 3.4, beam: 0.9, color: '#6a5a40' });
  g.add(S.fBoat);
  // birds (b5): two sprite frames, three birds
  const up = T.canvasTexture(96, 48, (c) => bird(c, 96, 48, true)), dn = T.canvasTexture(96, 48, (c) => bird(c, 96, 48, false));
  S.birds = [0, 1, 2].map(() => { const s = K.figureSprite(T, [up, dn], 1.0, 2); s.center.set(0.5, 0.5); g.add(s); return s; });
  S.smoke = [];
}
function bird(c, w, h, upw) {
  c.strokeStyle = '#f4f1ea'; c.lineWidth = 5; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(w * 0.08, upw ? h * 0.2 : h * 0.75); c.quadraticCurveTo(w * 0.3, upw ? h * 0.5 : h * 0.45, w * 0.5, h * 0.55); c.quadraticCurveTo(w * 0.7, upw ? h * 0.5 : h * 0.45, w * 0.92, upw ? h * 0.2 : h * 0.75); c.stroke();
}

// ---------------------------------------------------------------------------------------
// pure helpers
// ---------------------------------------------------------------------------------------
function camFor(b, t) {
  if (b < 0) return { p: [TEMPLE[0] - 16, 4.5, TEMPLE[1] - 22], l: [TEMPLE[0], 1.8, TEMPLE[1]], f: 42 };
  if (b === 0) {
    const c = CITY;
    return K.camAt([
      { t: 0, p: [c[0] - 22, 7.5, c[2] + 34], l: [c[0], 3.5, c[2] - 10], f: 44 },
      { t: 8, p: [c[0] - 8, 5.6, c[2] + 28], l: [c[0], 4.4, c[2] - 12], f: 44 },
      { t: 13.4, p: [c[0] + 1.5, 3.8, c[2] + 20], l: [c[0], 3.2, c[2] - 10], f: 40 },
      { t: 21, p: [c[0] + 2.5, 3.6, c[2] + 18.5], l: [c[0], 3.2, c[2] - 10], f: 38 },
    ], t);
  }
  if (b === 1) {
    return K.camAt([
      { t: 0, p: [-8, 7.5, 36], l: [0, 1.5, -30], f: 44 },
      { t: 3.6, p: [-8, 7.5, 36], l: [0, 1.5, -30], f: 44 },
      { t: 5.2, p: [-12, 3.2, 10.0], l: [-3, 2.2, 21.5], f: 44 },
      { t: 10.6, p: [-8, 3.2, 10.0], l: [1, 2.2, 21.5], f: 44 },
      { t: 12.5, p: [-34, 9.5, 11], l: [8, 1.6, 22], f: 46 },
      { t: 19, p: [-33, 10, 12], l: [10, 1.6, 22], f: 46 },
    ], t);
  }
  if (b === 2) {
    return K.camAt([
      { t: 0, p: [-34, 10, 14], l: [4, 1.5, 4], f: 46 },
      { t: 11, p: [-30, 12, 18], l: [6, 1.5, 4], f: 46 },
      { t: 12.8, p: [-4, 6.4, 12], l: [14, 4.0, 24], f: 42 },
      { t: 19, p: [-2, 5.6, 11], l: [16, 4.0, 24], f: 40 },
    ], t);
  }
  if (b === 3) {
    return K.camAt([
      { t: 0, p: [-14, 5.5, 4], l: [6, 2.5, 22], f: 44 },
      { t: 9, p: [2, 4.4, 5], l: [11, 3.2, 21], f: 42 },
      { t: 24, p: [6, 3.8, 8], l: [13, 3.4, 21], f: 40 },
    ], t);
  }
  if (b === 4) {
    return K.camAt([
      { t: 0, p: [6, 4.6, 13.5], l: [12, 1.8, -30], f: 44 },
      { t: 7.0, p: [8, 4.2, 13], l: [12, 1.6, -34], f: 44 },
      { t: 9.0, p: [-4, 3.0, 19], l: [6, 1.4, 5], f: 44 },
      { t: 13.6, p: [-4.5, 3.0, 19], l: [6, 1.4, 4], f: 44 },
      { t: 15.0, p: [-16, 3.4, 14], l: [6, 0.8, 0], f: 42 },
      { t: 23, p: [-15, 3.4, 14.5], l: [6, 0.8, 0], f: 40 },
    ], t);
  }
  return { p: [0, 6, 14], l: [0, 1, 0], f: 45 };
}

const PAL = {
  dawn: { ...K.preset('dawn'), top: '#4a5a7a', mid: '#f0c880', fog: '#d8b890', density: 0.007, key: '#ffd090', keyI: 2.3, hemiI: 1.0, sunDir: [-0.5, 0.35, 0.8], sunAmt: 0.0, exposure: 1.15 },
  day: { ...K.preset('day'), density: 0.006, keyI: 2.6, sunDir: [0.3, 0.8, 0.5], sunAmt: 0, fog: '#c4c8c0', exposure: 1.05 },
  dusk: { ...K.preset('dusk'), density: 0.011, keyI: 1.6, sunDir: [0.8, 0.12, 0.5], sunAmt: 0, exposure: 1.2 },
  night: { ...K.preset('night'), density: 0.012, keyI: 1.0, hemiI: 1.1, sunDir: [-0.4, 0.55, 0.7], sunAmt: 0, exposure: 1.5, stars: 0.55 },
  mist: { ...K.preset('mist'), density: 0.016, keyI: 1.8, sunDir: [-0.3, 0.6, 0.7], sunAmt: 0, exposure: 1.25 },
  dayS: { ...K.preset('day'), density: 0.006, keyI: 2.6, sunDir: [-0.4, 0.6, 0.7], sunAmt: 0, fog: '#c4c8c0', exposure: 1.05 },
  dayN: { ...K.preset('day'), density: 0.006, keyI: 2.4, hemiI: 1.35, sunDir: [0.45, 0.6, -0.5], sunAmt: 0, fog: '#c4c8c0', exposure: 1.05 },
  dayC: { ...K.preset('day'), density: 0.006, keyI: 2.4, hemiI: 1.6, sunDir: [0.3, 0.8, -0.2], sunAmt: 0, fog: '#c4c8c0', exposure: 1.05 },
  morning: { ...K.preset('day'), top: '#6a86a8', mid: '#f0d8a8', fog: '#d0d0b8', density: 0.0075, keyI: 2.4, sunDir: [-0.3, 0.7, 0.6], sunAmt: 0, exposure: 1.1 },
};
/** Palette of the day cycle at phase f (0 dawn, .25 noon, .5 dusk, .75 night). */
function cyclePal(T, f) {
  const el = Math.sin(f * TAU);
  const d = K.smooth(el * 2.2 + 0.5);
  let p = K.mixAtmo(T, PAL.night, PAL.dayC, d);
  p = K.mixAtmo(T, p, PAL.dusk, clamp(1 - Math.abs(el) * 3, 0, 1) * 0.75);
  p.sunDir = el > 0 ? [Math.cos(f * TAU), 0.15 + el * 0.9, -0.1] : [-Math.cos(f * TAU), 0.25 - el * 0.6, 0.3];
  p.density = lerp(0.007, 0.014, 1 - d);
  return p;
}

export default {
  id: 'c09s04',
  mode: '3d',
  images: { stele: 'c09/linh_xung_stele', songcau: 'c09/song_cau' },
  ambient: { name: 'water', vol: 0.12 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Bấm để thấy kinh thành Thăng Long', hotspot: { x: 960, y: 440 },
      sfx: [{ at: 0.3, name: 'wind', opts: { vol: 0.12, dur: 3 } }, { at: 7.2, name: 'sparkle', opts: { vol: 0.25 } }, { at: 6.0, name: 'chirp', opts: { vol: 0.25 } }, { at: 13.0, name: 'chime', opts: { vol: 0.3 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Xem đắp lũy bên sông', hotspot: { x: 960, y: 560 },
      sfx: [...[5.0, 5.7, 6.4, 7.1, 7.8, 8.5].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.25 } })), { at: 9.0, name: 'water', opts: { vol: 0.15, dur: 3 } }, ...[10.0, 10.7, 11.4, 12.1].map((at) => ({ at, name: 'pop', opts: { vol: 0.2 } })), { at: 15.0, name: 'chime', opts: { vol: 0.3 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Xem hai bờ sông Như Nguyệt', hotspot: { x: 960, y: 520 },
      sfx: [{ at: 0.5, name: 'wind', opts: { vol: 0.12, dur: 4 } }, { at: 3.0, name: 'chirp', opts: { vol: 0.25 } }, { at: 6.0, name: 'hum', opts: { vol: 0.1 } }, { at: 9.0, name: 'chirp', opts: { vol: 0.25 } }, { at: 12.0, name: 'hum', opts: { vol: 0.1 } }, { at: 15.0, name: 'water', opts: { vol: 0.12, dur: 2 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Bấm để nghe bài thơ trong đêm', hotspot: { x: 1250, y: 520 },
      sfx: [{ at: 0.5, name: 'hum', opts: { vol: 0.15, dur: 4 } }, { at: 2.0, name: 'water', opts: { vol: 0.1, dur: 3 } }, { at: 5.0, name: 'chime', opts: { vol: 0.3, pitch: 0.8 } }, { at: 8.0, name: 'chime', opts: { vol: 0.3 } }, { at: 11.0, name: 'sparkle', opts: { vol: 0.2 } }, { at: 14.0, name: 'chime', opts: { vol: 0.3 } }] },
    { id: 'b5', duration: DUR[4], hint: 'Xem trời sáng bên sông', hotspot: { x: 960, y: 380 },
      sfx: [{ at: 0.5, name: 'wind', opts: { vol: 0.12 } }, ...[3.0, 3.6, 4.2].map((at) => ({ at, name: 'whoosh', opts: { vol: 0.2, pitch: 0.8 } })), { at: 8.0, name: 'water', opts: { vol: 0.15, dur: 3 } }, { at: 12.0, name: 'chirp', opts: { vol: 0.25 } }, { at: 16.0, name: 'sparkle', opts: { vol: 0.2 } }] },
    { id: 'b6', duration: DUR[5], hint: 'Xem lại cả chương nhỏ', hotspot: { x: 960, y: 420 }, recap: { title: 'Tóm tắt', at: { 0: 13.5, 1: 13, 2: 15, 3: 10, 4: 11.5 } },
      sfx: [...[1.0, 4.4, 10.2, 11.7].map((at) => ({ at, name: 'chime', opts: { vol: 0.25 } })), { at: 20.2, name: 'whoosh', opts: { vol: 0.2 } }, { at: 22.2, name: 'water', opts: { vol: 0.12, dur: 1.5 } }] },
  ],

  init(S, g) { K.bindImages(S, g); },

  init3d(T, S) {
    S.A = K.atmosphere(T, { preset: 'day', shadowBox: 40, stars: true });
    S.m4 = new T.THREE.Matrix4();
    buildRiver(T, S);
    buildCity(T, S);
    buildPeople(T, S);
  },

  render3d(T, b, t, S) {
    const time = T.time, st = step(t, 12);
    const cityOn = b === 0;
    // ---- camera + atmosphere
    K.setCam(T, camFor(b, t), time, b === 3 ? 0.08 : 0.2);
    let pal, anchor = [0, 0, 12], keyDist = 46;
    if (b < 0) pal = PAL.night;
    else if (b === 0) { pal = K.mixAtmo(T, PAL.mist, PAL.dawn, sseg(t, 0, 4)); anchor = [CITY[0], 0, CITY[2] - 8]; }
    else if (b === 1) pal = K.mixAtmo(T, K.mixAtmo(T, PAL.mist, PAL.dayS, sseg(t, 0, 4)), PAL.dayN, sseg(t, 3.6, 5.2));
    else if (b === 2) pal = t < 10 ? cyclePal(T, dayF(t)) : K.mixAtmo(T, cyclePal(T, dayF(10)), PAL.dusk, sseg(t, 10, 12.5));
    else if (b === 3) pal = PAL.night;
    else pal = K.mixAtmo(T, PAL.mist, PAL.morning, sseg(t, 0.5, 12));
    // moon: visible at night / the night phases of b3
    const el3 = b === 2 && t < 10 ? Math.sin(dayF(t) * TAU) : 1;
    const dusk3 = b === 2 ? sseg(t, 10, 13) : 0;                     // the evening that follows the three days
    const moonA = b < 0 || b === 3 ? 0.9 : b === 2 && t < 10 ? clamp(-el3 * 2.5, 0, 1) * 0.9 : 0;
    K.applyAtmosphere(T, S.A, pal, { anchor, keyDist });
    const cp = T.camera.position;
    const md = b === 2 ? [-Math.cos(dayF(t) * TAU), 0.25 - el3 * 0.6, 0.6] : [-0.4, 0.55, 0.7];
    const mlen = Math.hypot(md[0], md[1], md[2]);
    S.moon.position.set(cp.x + (md[0] / mlen) * 650, cp.y + (md[1] / mlen) * 650, cp.z + (md[2] / mlen) * 650);
    S.moon.material.opacity = moonA;
    S.moon.visible = moonA > 0.01;
    S.world.visible = !cityOn;
    S.city.visible = cityOn;
    S.ppl.visible = true;
    S.river.position.set(20, 0.0, 0);
    const wcol = (b < 0 || b === 3) ? '#2a4660' : '#7aa6bc';   // night water is darker
    K.setWater(S.river, 0.0, time, { color: wcol, flow: [0.008, 0.0] });
    K.setWater(S.cityWater, 0.05, time, { color: wcol, flow: [0.008, 0.0] });
    // reset
    S.pool.forEach((c, i) => { c.visible = false; S.poolBlobs[i].visible = false; });
    [S.ltk, S.b2, S.b3].forEach((c, i) => { c.visible = false; S.bb[i].visible = false; });
    S.pole2.visible = S.pole3.visible = false;
    S.basket.forEach((x) => { x.visible = false; });
    S.mBoat.visible = S.fBoat.visible = false;
    S.birds.forEach((x) => { x.visible = false; });
    S.dragon.forEach((x) => { x.visible = false; x.material.opacity = 0; });
    S.mist.forEach((x) => { x.visible = false; });
    S.carts.forEach((x) => { x.visible = false; });
    S.lanterns.forEach((l) => { l.userData.glow.material.opacity = 0; });
    S.templeLight.intensity = 0; S.fireLight.intensity = 0; S.fire.material.opacity = 0;
    const lanternOn = b < 0 ? 0.9 : b === 2 ? (t < 10 ? clamp(-el3 * 3, 0, 1) : 0.8 * dusk3) : b === 3 ? 1 : 0;
    S.lanterns.forEach((l, i) => { l.userData.glow.material.opacity = 0.7 * lanternOn; l.visible = true; });
    S.templeLight.intensity = 14 * lanternOn * (0.85 + 0.15 * Math.sin(time * 7.3) + 0.08 * Math.sin(time * 12.9));
    const place = (i, x, y, z, ry, pose, o = {}) => {
      const c = S.pool[i];
      c.visible = S.poolBlobs[i].visible = true;
      P.put(c, S.poolBlobs[i], x, y, z, ry);
      P.poseB(c, pose, st, o);
    };
    const placeB = (c, bi, x, y, z, ry, pose, o = {}) => {
      c.visible = S.bb[bi].visible = true;
      P.put(c, S.bb[bi], x, y, z, ry);
      P.poseB(c, pose, st, o);
    };
    const kr = rampK(b, t);
    // ---- the line (rampart, fence, platforms, tents): river set only
    S.ramp.scale.set(1, Math.max(0.02, kr), 1);
    const fenceK = b < 1 ? 0 : b === 1 ? Math.floor(clamp((t - 5.6) / 5.0, 0, 1) * 8) / 8 : 1;
    S.posts.count = Math.floor(S.nFence * fenceK);
    S.rails.count = S.posts.count * 2;
    S.decks.forEach((d, i) => { d.visible = b >= 2; });
    S.platBanners.forEach((bn, i) => {
      bn.visible = b >= 2;
      const dx = PLAT_X[i] + 1.4;
      bn.position.set(dx, hf(dx, RAMP_Z) - 0.05 + CREST + 0.2, RAMP_Z + 0.2);
      bn.userData.cloth.position.y = bn.userData.h - 0.3;
      P.setBanner(bn, t, i);
    });
    S.pile.visible = b === 1;
    S.fire.visible = b >= 2 && b <= 3;
    // tents on the north bank: pop up in b2 (0.6 .. 3.4 s), stay in b3 and b4, fold in b5 (3.0 .. 6.0 s)
    const m4 = S.m4;
    S.tentList.forEach(([x, z, ph], i) => {
      let k;
      if (b < 1) k = 0;
      else if (b === 1) k = Math.min(3, Math.floor(clamp((t - (0.6 + 2.8 * (i / S.tentList.length))) / 0.45, 0, 1) * 3)) / 3;
      else if (b <= 3) k = 1;
      else if (b === 4) k = 1 - Math.min(3, Math.floor(clamp((t - (3.0 + 3.0 * (i / S.tentList.length))) / 0.5, 0, 1) * 3)) / 3;
      else k = 0;
      const y = hf(x, z);
      m4.makeScale(1, Math.max(0.001, k), 1); m4.setPosition(x, y + 1.3 * k, z);
      S.tents.setMatrixAt(i, m4);
    });
    S.tents.instanceMatrix.needsUpdate = true;
    S.northBanners.forEach((bn, i) => {
      bn.visible = b >= 1 && b <= 4;
      const down = b === 4 ? clamp((t - 4.0 - i * 0.5) / 0.6, 0, 1) : 0;
      bn.userData.cloth.position.y = lerp(bn.userData.h - 0.3, 0.5, Math.floor(down * 4) / 4);
      P.setBanner(bn, t, i);
    });
    S.rafts.visible = b >= 2 && b <= 3;

    // ---------------- b1: Thăng Long
    if (b === 0) {
      const gx = CITY[0], gz = CITY[2];
      // dragon cloud: 26 puffs along a curve from the river up into the sky, curling (6.5 .. 12.5 s)
      const dk = sseg(t, 6.4, 12.4);
      S.dragon.forEach((s, i) => {
        const u = i / 39, uu = u * dk;
        const x = lerp(-24, 24, uu) + 4 * Math.sin(uu * 8 + time * 0.3), y = lerp(8, 20, uu) + 2.5 * Math.sin(uu * 11 + 1.0), z = lerp(-20, -30, uu) + 3 * Math.cos(uu * 6);
        s.visible = dk > 0.01;
        s.position.set(x, y, z);
        const sc = (1 - 0.4 * u) * (i === 39 ? 1.7 : 1);
        s.scale.set(9 * sc, 5 * sc, 1);
        s.material.opacity = 1.0 * clamp(dk * 3 - u * 2.0, 0, 1) * win(t, 6.4, 20, 1.0);
      });
      // A: 6 townsfolk on the market street (walking / carrying), 2 monks in ochre robes; B: Lý Thường Kiệt on the steps
      const walkers = [[0, -1, 'walk'], [1, 1, 'carry'], [2, -1, 'walk'], [3, 1, 'carry'], [4, -1, 'walk'], [5, 1, 'carry']];
      walkers.forEach(([i, side, pose], k) => {
        const [s, dir] = pp(0.45 * st + k * 1.9, 8);            // along the street near the hall, turning at both ends
        place(i, gx + side * (1.8 + 0.5 * (k % 3)), 0, gz + 2 - s, dir > 0 ? Math.PI : 0, pose, { speed: 0.9, phase: k * 0.3 });
      });
      place(6, gx - 3.4, 0, gz + 2, 0.6, 'stand', { phase: 0.2 });
      place(7, gx + 3.6, 0, gz + 0.5, -0.5, 'walk', { speed: 0.5 });
      placeB(S.ltk, 0, gx + 0.8, 1.2 + 0.0, gz - 9.8, 0.0, 'stand', { phase: 0.3 });
    }

    // ---------------- b2: building the line
    if (b === 1) {
      // B carriers walk from the pile up the slope to the crest and back, baskets on shoulder poles
      [[S.b2, S.pole2, 1, -5.5, 0.0], [S.b3, S.pole3, 2, 5.0, 0.5]].forEach(([c, pl, bi, x, ph]) => {
        c.visible = S.bb[bi].visible = true; pl.visible = true;
        const u = ((t * 0.14 + ph) % 1 + 1) % 1;
        let z, ry, pose;
        if (u < 0.42) { z = lerp(15.6, 23.0, u / 0.42); ry = 0; pose = 'carryPole'; }
        else if (u < 0.52) { z = 23.0; ry = 0; pose = 'stand'; }
        else if (u < 0.94) { z = lerp(23.0, 15.6, (u - 0.52) / 0.42); ry = Math.PI; pose = 'carryPole'; }
        else { z = 15.6; ry = Math.PI; pose = 'stand'; }
        P.put(c, S.bb[bi], x, slopeY(z, Math.max(kr, 0.25)), z, ry);
        P.poseB(c, pose, st, { speed: 0.9, phase: ph });
        pl.userData.baskets.forEach((bk, k) => { bk.visible = true; bk.position.y = -0.62 + (u > 0.42 && u < 0.94 && pose !== 'stand' ? 0.12 : 0); });
      });
      // A workers: two bend and lift at the pile (PickUp clip), two carry baskets up the slope
      place(0, -1.6, hf(-1.6, 14.3), 14.3, 0.5, 'hoe', { speed: 0.45, phase: 0.1 });
      place(1, 1.5, hf(1.5, 14.5), 14.5, -0.5, 'hoe', { speed: 0.45, phase: 0.55 });
      [[2, 7.0, 0.3], [3, -8.5, 0.7]].forEach(([i, x, ph], k) => {
        const u = ((t * 0.13 + ph) % 1 + 1) % 1;
        let z, ry, pose;
        if (u < 0.45) { z = lerp(15.2, 23.0, u / 0.45); ry = 0; pose = 'carry'; }
        else if (u < 0.55) { z = 23.0; ry = 0; pose = 'stand'; }
        else { z = lerp(23.0, 15.2, (u - 0.55) / 0.45); ry = Math.PI; pose = 'walk'; }
        place(i, x, slopeY(z, Math.max(kr, 0.25)), z, ry, pose, { speed: 0.85, phase: ph });
        if (pose === 'carry') { const bk = S.basket[k]; bk.visible = true; bk.position.set(x + (ry === 0 ? 0 : 0), slopeY(z, Math.max(kr, 0.25)) + 0.86, z + 0.36); }
      });
      // Lý Thường Kiệt walks along the crest, then stops and points along the river (11 s)
      const lx = lerp(-12, 4, seg(t, 4.0, 11.0));
      const lyy = hf(lx, RAMP_Z) - 0.05 + CREST * Math.max(kr, 0.25);
      if (t > 4.0) placeB(S.ltk, 0, lx, lyy, RAMP_Z, Math.PI / 2, t < 11 ? 'walk' : 'point', { speed: 0.55, reach: seg(t, 11, 12.2) });
    }

    // ---------------- b3: days and nights; guards on the platforms; a guard by the fire
    if (b === 2) {
      const gyc = (x) => hf(x, RAMP_Z) - 0.05 + CREST + 0.2;
      [0, 1, 2, 3].forEach((k) => {
        const x = PLAT_X[k] - 0.4;
        place(k, x, gyc(PLAT_X[k]), RAMP_Z, Math.PI, 'stand', { phase: 0.2 + k * 0.4 });
      });
      placeB(S.b3, 2, 23.2 - 1.0, hf(23.2, RAMP_Z) - 0.05 + CREST - 0.0, RAMP_Z + 0.6, -Math.PI / 2 + 0.3, 'fire', { seat: 0.28, look: 0.0 });
      const fl = 0.75 + 0.15 * Math.sin(time * 9.1) + 0.1 * Math.sin(time * 15.7);
      const fireK = t < 10 ? clamp(-el3 * 3, 0, 1) * 0.8 + 0.2 : 0.2 + 0.8 * dusk3;
      S.fire.material.opacity = 0.8 * fl * fireK;
      S.fireLight.intensity = 14 * fl * fireK;
      S.mist.forEach((m, i) => { m.visible = true; m.material.opacity = 0.18 + 0.2 * (t < 10 ? clamp(-el3 * 2, 0, 1) : dusk3); m.position.x = -40 + i * 24 + 2 * Math.sin(time * 0.1 + i); });
    }

    // ---------------- b4: the poem at night
    if (b === 3) {
      const gyc = (x) => hf(x, RAMP_Z) - 0.05 + CREST + 0.2;
      const turn = sseg(t, 5.0, 8.0);
      [0, 1, 2, 3].forEach((k) => {
        const x = PLAT_X[k] - 0.4;
        place(k, x, gyc(PLAT_X[k]), RAMP_Z, lerp(Math.PI, Math.PI * 0.5 + 0.35 * (k - 1), turn), 'stand', { phase: 0.2 + k * 0.4 });
      });
      placeB(S.b3, 2, 23.2 - 1.0, hf(23.2, RAMP_Z) - 0.05 + CREST, RAMP_Z + 0.6, -Math.PI / 2 + 0.3, 'fire', { seat: 0.28, look: turn });
      const fl = 0.75 + 0.15 * Math.sin(time * 9.1) + 0.1 * Math.sin(time * 15.7);
      S.fire.material.opacity = 0.8 * fl; S.fireLight.intensity = 12 * fl;
      S.mist.forEach((m, i) => { m.visible = true; m.material.opacity = 0.32; m.position.x = -40 + i * 24 + 2 * Math.sin(time * 0.1 + i); });
      S.lanterns.forEach((l) => { l.userData.glow.material.opacity = 0.7 + 0.2 * Math.sin(time * 5 + 1) * 0.5; });
      S.templeLight.intensity = 20 * (0.85 + 0.15 * Math.sin(time * 7.3) + 0.1 * Math.sin(time * 12.9)) * (0.7 + 0.5 * sseg(t, 8, 12));
    }

    // ---------------- b5: dawn, the Song camp leaves, peace boat, fisherman
    if (b === 4) {
      // the column of carts walks north (away) along x = 52 from z = -40, into the fog
      S.carts.forEach((c, i) => {
        const s0 = (t - 1.0) * 3.4 - 5.5 * i;
        const z = -24 - Math.max(0, s0), x = 14 + 2.5 * Math.sin(i + z * 0.05);
        c.visible = s0 > -1 && s0 < 150;
        c.position.set(x, hf(x, z), z);
        c.rotation.y = Math.PI;                                  // facing north (-z)
        P.setBanner(c.userData.banner, t, i);
      });
      // Lý Thường Kiệt (B) stands on the river bank by the landing and watches the boat go
      placeB(S.ltk, 0, 3.4, hf(3.4, 14.6) + 0.02, 14.6, Math.PI, 'stand', { phase: 0.4 });
      // messenger boat crosses toward the north bank and back (7.7 .. 13.0 s): one B rower
      const mk = seg(t, 7.7, 13.2), mz = 13.2 - 12 * Math.sin(mk * Math.PI);
      S.mBoat.visible = t > 7.0 && t < 14.4;
      S.mBoat.position.set(5.5, 0.1, mz);
      S.mBoat.rotation.y = mk < 0.5 ? Math.PI / 2 : -Math.PI / 2;      // bow toward -z (north) going out, +z coming back
      P.setBanner(S.mBoat.userData.pn, t, 0);
      if (S.mBoat.visible) {
        S.b2.visible = S.bb[1].visible = true; S.pole2.visible = false;
        P.put(S.b2, S.bb[1], S.mBoat.position.x, 0.2, mz + (mk < 0.5 ? 0.3 : -0.3), (mk < 0.5 ? Math.PI : 0));
        P.poseB(S.b2, 'row', st, { seat: 0.3, speed: 0.42 });
        S.bb[1].visible = false;
      }
      // fisherman (A, seated in a small boat) and three birds
      S.fBoat.visible = t > 12.0;
      S.fBoat.position.set(-3.5, 0.1 + 0.03 * Math.sin(time * 1.1), 6.5); S.fBoat.rotation.y = 0.35;
      place(8, -3.7, 0.22 + 0.03 * Math.sin(time * 1.1), 6.5, 0.35 + Math.PI / 2, 'sit', { seat: 0.26 });
      S.poolBlobs[8].visible = false;
      if (t < 12.0) S.pool[8].visible = false;
      S.birds.forEach((s, i) => {
        s.visible = t > 12.8;
        const u = (t - 12.8) * (1.1 + 0.15 * i);
        s.position.set(-14 + u * 3.2 - i * 4, 7 + i * 1.6 + Math.sin(u * 0.8) * 0.6, 8 - u * 0.3 + i * 2);
        K.setFrame(s, Math.floor(step(t, 6) * 6 + i));
      });
      S.mist.forEach((m, i) => { m.visible = true; m.material.opacity = 0.32 * (1 - sseg(t, 2, 10)); m.position.x = -40 + i * 24; });
    }
  },

  render(g, b, t, S) {
    if (!S.ltk) return;
    const tag = (obj, text, a, dx = 0) => {
      const q = K.pinXY(g, { x: obj.position.x, y: obj.position.y, z: obj.position.z });
      if (q && q.visible) K.chip(g, text, q.x + dx, Math.min(q.y + 36, 820), { size: 24, alpha: a, border: 'rgba(255,255,255,0.5)', color: '#e6e0d4' });
    };
    if (b < 0) {
      g.text.era('Năm 1077 · gần 950 năm trước', g.p(t, 0.2, 1.4), { sub: 'Sông Như Nguyệt' });
      g.fx.glow(960, 540, 240 + 30 * g.wave(g.time, 0.2), '#ffb060', 0.14);
      K.motes(g, 'c09s04-intro', '#cfe0ff', 30, 0.3);
      return;
    }
    if (b === 0) {
      g.text.era('Năm 1077 · gần 950 năm trước', g.p(t, 0.2, 1.4) * (1 - g.p(t, 5, 6.2)));
      K.chip(g, 'Thăng Long · năm 1010', 960, 150, { icon: '🏯', size: 36, alpha: g.p(t, 1.0, 1.6) * (1 - g.p(t, 6.0, 6.6)), border: '#ffd27a' });
      K.chip(g, 'Truyền thuyết', 960, 120, { icon: '📜', size: 38, color: '#2a1a06', bg: 'rgba(255,206,110,0.94)', border: '#fff0c0', alpha: g.p(t, 6.5, 7.1) * (1 - g.p(t, 12.6, 13.2)) });
      K.chip(g, 'Đại Việt', 960, 210, { size: 36, alpha: g.p(t, CUE1[2], CUE1[2] + 0.6) * (1 - g.p(t, 13.2, 13.8)), border: '#ffd27a' });
      K.pin(g, 'Lý Thường Kiệt', { x: S.ltk.position.x, y: S.ltk.position.y + 1.9, z: S.ltk.position.z }, 70, { alpha: win(t, CUE1[3], 20.5), size: 32, border: '#ffd27a', dx: -110 });
      tag(S.ltk, 'hình minh họa', win(t, CUE1[3] + 0.4, 20.5));
      // rule D: the real stele (Commons, CC0) fades in at the end
      K.photoCard(g, 'stele', 1500, 400, 330, { rot: 0.02, caption: 'ảnh thật', alpha: g.p(t, 15.8, 17.0) });
      K.chip(g, 'bia đá năm 1126 kể về ông Lý Thường Kiệt', 1500, 735, { size: 26, alpha: g.p(t, 16.4, 17.2), border: '#b0c8ff' });
      K.motes(g, 'c09s04-v1', '#ffe9b8', 30, 0.3);
      return;
    }
    if (b === 1) {
      K.chip(g, 'quân Tống từ phương Bắc kéo sang', 960, 150, { size: 32, icon: '⛺', alpha: g.p(t, 0.8, 1.4) * (1 - g.p(t, 3.4, 4.0)), border: '#9ab0c8' });
      K.pin(g, 'bờ bắc', { x: 0, y: 1.2, z: -26 }, 90, { alpha: win(t, 1.6, 3.8), size: 32, border: '#9ab0c8' });
      K.pin(g, 'lũy đất', { x: 0, y: CREST + 0.6, z: RAMP_Z }, 110, { alpha: win(t, 7.0, 12.2), size: 34, border: '#c8a070' });
      K.pin(g, 'rào tre', { x: 6, y: 1.4, z: FENCE_Z }, 80, { alpha: win(t, 9.0, 12.2), size: 34, border: '#9ad06a' });
      K.pin(g, 'sông Như Nguyệt (sông Cầu)', { x: 8, y: 0.6, z: 4 }, 80, { alpha: win(t, CUE2[2] - 0.4, CUE2[2] + 6), size: 30, border: '#7ac8ff' });
      tag(S.ltk, 'hình minh họa', win(t, 5.0, 12.5));
      K.motes(g, 'c09s04-v2', '#fff2c8', 28, 0.3);
      return;
    }
    if (b === 2) {
      const el = Math.sin(dayF(t) * TAU);
      if (t < 11) K.chip(g, 'nhiều tuần', 960, 150, { size: 38, icon: el > 0 ? '☀️' : '🌙', alpha: g.p(t, 0.4, 1.0) * (1 - g.p(t, 10.4, 11.0)), border: '#ffd27a' });
      K.pin(g, 'bờ bắc · bè buộc sát bờ', { x: 6, y: 0.8, z: -14.5 }, 90, { alpha: win(t, CUE3[2] - 0.3, 11.8), size: 30, border: '#9ab0c8' });
      K.pin(g, 'người gác', { x: PLAT_X[2] - 0.4, y: S.pool[2].position.y + 1.8, z: RAMP_Z }, 70, { alpha: win(t, CUE3[3], 19), size: 32, border: '#ffd27a' });
      K.motes(g, 'c09s04-v3', '#cfd8ff', 26, 0.3);
      return;
    }
    if (b === 3) {
      K.chip(g, 'Truyền thuyết kể', 960, 120, { icon: '📜', size: 38, color: '#2a1a06', bg: 'rgba(255,206,110,0.94)', border: '#fff0c0', alpha: g.p(t, 0.3, 0.9) });
      K.pin(g, 'đền thờ thần sông', { x: TEMPLE[0], y: 3.2, z: TEMPLE[1] }, 90, { alpha: win(t, 1.0, 5.0), size: 32, border: '#ffcf7a' });
      // the first two lines only (lines 3-4 are never shown): Hán text revealed left to right at 8 fps, then reading, then meaning
      const POEMX = 1290;
      const ctx = g.ctx, FONTHAN = '"Noto Serif CJK SC","Source Han Serif SC","Microsoft YaHei","SimSun","Songti SC",serif';
      const han = (txt, y, t0) => {
        const k = Math.floor(clamp((t - t0) / 1.7, 0, 1) * 8) / 8;
        if (k <= 0) return;
        ctx.save();
        ctx.font = `700 92px ${FONTHAN}`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const w = ctx.measureText(txt).width;
        ctx.beginPath(); ctx.rect(POEMX - w / 2 - 20, y - 70, (w + 40) * k, 140); ctx.clip();
        ctx.shadowColor = 'rgba(255,200,90,0.9)'; ctx.shadowBlur = 26;
        ctx.fillStyle = '#f6d27a';
        ctx.globalAlpha = (0.85 + 0.15 * Math.sin(g.time * 3)) * win(t, t0, 19.5, 0.3);
        ctx.fillText(txt, POEMX, y);
        ctx.restore();
      };
      han(POEM[0], 250, CUE4[1]);
      han(POEM[1], 360, CUE4[1] + 2.6);
      K.chip(g, 'Nam quốc sơn hà Nam đế cư', POEMX, 480, { size: 36, alpha: g.p(t, CUE4[1] + 1.0, CUE4[1] + 1.7) * (1 - g.p(t, 19.4, 20)), border: '#f6d27a' });
      K.chip(g, 'Tiệt nhiên định phận tại thiên thư', POEMX, 545, { size: 36, alpha: g.p(t, CUE4[1] + 3.4, CUE4[1] + 4.1) * (1 - g.p(t, 19.4, 20)), border: '#f6d27a' });
      K.chip(g, 'Sông núi nước Nam, vua Nam ở', POEMX, 625, { size: 34, alpha: g.p(t, CUE4[2], CUE4[2] + 0.7) * (1 - g.p(t, 19.4, 20)), border: '#b0c8ff' });
      K.chip(g, 'Rõ ràng đã định ở sách trời', POEMX, 690, { size: 34, alpha: g.p(t, CUE4[2] + 1.4, CUE4[2] + 2.1) * (1 - g.p(t, 19.4, 20)), border: '#b0c8ff' });
      g.text.factCard('Em có biết không?', ['Nhiều người gọi bài thơ này', 'là bản tuyên ngôn độc lập', 'đầu tiên của nước ta!'], g.p(t, CUE4[4], CUE4[4] + 0.8), { x: 90, y: 190, w: 620, icon: '✨' });
      K.motes(g, 'c09s04-v4', '#cfe0ff', 36, 0.35);
      return;
    }
    if (b === 4) {
      K.chip(g, 'quân Tống rút về', 960, 150, { size: 36, icon: '🏞️', alpha: g.p(t, CUE5[1] + 0.8, CUE5[1] + 1.4) * (1 - g.p(t, 7.0, 7.6)), border: '#9ab0c8' });
      K.chip(g, 'giảng hòa', 960, 150, { size: 36, icon: '🕊️', alpha: g.p(t, CUE5[2], CUE5[2] + 0.6) * (1 - g.p(t, 13.2, 13.8)), border: '#ffd27a' });
      tag(S.ltk, 'hình minh họa', win(t, CUE5[2], 13));
      K.photoCard(g, 'songcau', 1450, 420, 520, { rot: -0.02, caption: 'ảnh thật · sông Cầu ngày nay', alpha: g.p(t, 17.0, 18.2) });
      K.motes(g, 'c09s04-v5', '#fff2d8', 28, 0.3);
    }
  },
};
