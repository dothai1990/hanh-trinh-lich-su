/**
 * scenes/_demo/s02.js — 3D engine + shared 3D kit fixture (route #/s/_demo3d, not listed on home).
 *
 * Role:      self-test of the iteration-5 3D engine (js/core/three3d.js) and a LIVE CATALOGUE of every
 *            piece of the iteration-6 kit js/fx3d/ (builders read this file next to the module headers):
 *              b1 golden valley — atmosphere preset 'golden', terrain (hillsHF + groundRamp), snowy
 *                 mountains, instanced forest + ferns, rocks, houses (gable / stilt saddle / thatch /
 *                 hip), a castle on the hill; orbit camera rig; pinned labels.
 *              b2 real images — framed 3D photo card (c09/ngoc_lu_drum, caption 'ảnh thật') turned to
 *                 the camera, photo billboard (c10/marco_polo), cut-out creature (c06/eohippus) walking
 *                 with tail sway + head bob, silhouette people (POSES walk frames) with shadow blobs;
 *                 dolly rig; palette mix day -> dusk.
 *              b3 river and sea — tide plane (levelAt keys), stakes showing at low tide, open-sea wave
 *                 surface, boat with rowers + pennant, junk + square-rig ships; flyover rig; 'dawn'.
 *              b4 underwater — preset 'underwater', caustics on the sand, cut-out basilosaurus swimming
 *                 (tail sway); orbit.
 *              b5 ice age -> night -> space — 'ice-age' with a walking woolly mammoth cut-out, then
 *                 mixAtmo to 'night' and 'space' (stars); camera tilts up.
 *              b6 engine recap montage (beat.recap, js/core/recap.js).
 * Inputs:    3D scene contract (js/core/three3d.js header); kit js/fx3d/index.js; images declared in
 *            `images` (bound in init via K.bindImages). Beat texts live in beats[i].text (fixture: no
 *            narration JSON, no mp3).
 * Outputs:   default export scene module, id '_demo3d'.
 * Invariants: pure, deterministic render3d/render (no Math.random/Date; T.rng / g.rng only);
 *            render3d never creates or disposes objects and resets every property it animates;
 *            labels stay at y <= ~820; ~<= 150 draw calls per frame.
 * Failure:   none expected; `python tools/smoke.py --check _demo` must PASS (check mode also verifies
 *            render3d determinism across beats). Without WebGL the engine shows its fallback frame.
 */
import * as K from '../../js/fx3d/index.js';

const { lerp, seg, sseg, win, step } = K;

const UNDER = [400, 0, 0];     // underwater set
const ICE = [-400, 0, 0];      // ice-age set
const DUR = [8, 8, 9, 8, 10, 10];

// valley land (pure)
const riverZ = (x) => 16 + 4 * Math.sin(x / 20);
const HILLS = [[-30, -28, 9, 12], [-6, -40, 6, 14], [26, -30, 7, 12], [44, -8, 4, 10]];
const hf = K.hillsHF(HILLS, { floor: 1.2, river: { z: riverZ, half: 7, bed: -1.4 } });
const col = K.groundRamp({ low: '#5a5a2a', high: '#2e4a24', wet: '#5a4030', rock: '#6a6458', riverZ, wetHalf: 6 });
const CASTLE = [-30, -28];
const TIDE = [{ t: 0, y: 0.4 }, { t: 3, y: -1.0 }, { t: 6.5, y: 0.4 }];
const SHIPS_Z = 60;

const PAL = { golden: K.preset('golden'), day: K.preset('day'), dusk: K.preset('dusk'), dawn: K.preset('dawn'), under: K.preset('underwater'), ice: K.preset('ice-age'), night: K.preset('night'), space: K.preset('space') };

function setOf(b) { return b === 3 ? 'under' : b === 4 ? 'ice' : 'valley'; }

function camFor(b, t) {
  if (b < 0) return { p: [0, 40, 90], l: [0, 2, 0], f: 45 };
  if (b === 0) return K.orbit({ c: [0, 2, -6], r: 64, h: 26, a0: -0.35, a1: 0.25, t0: 0, t1: DUR[0], look: [0, 3, -10] })(t);
  if (b === 1) return K.dolly({ from: { p: [14, 6, 26], l: [0, 1.6, 4], f: 42 }, to: { p: [9, 3.6, 17], l: [0, 1.4, 4], f: 40 }, t0: 0, t1: DUR[1] })(t);
  if (b === 2) return K.flyover({ pts: [[-30, 9, 40], [-10, 8, 38], [10, 9, 42], [24, 13, 52]], look: [0, 0, 18], t0: 0, t1: DUR[2], f: 46 })(t);
  if (b === 3) return K.orbit({ c: [UNDER[0], 3, 0], r: 16, h: 4.5, a0: 0.2, a1: 0.9, t0: 0, t1: DUR[3], look: [UNDER[0], 3.5, 0], f: 50 })(t);
  // b4 ice age: ground shot, then tilt up to the stars
  const tilt = sseg(t, 5, 9.5);
  return { p: [ICE[0] + 2, 3.2, 22], l: [ICE[0], lerp(2.2, 40, tilt), lerp(0, -30, tilt)], f: 46 };
}

function palFor(T, b, t) {
  if (b < 0) return PAL.night;
  if (b === 0) return PAL.golden;
  if (b === 1) return K.mixAtmo(T, PAL.day, PAL.dusk, sseg(t, 2, 7));
  if (b === 2) return PAL.dawn;
  if (b === 3) return PAL.under;
  const k1 = sseg(t, 4, 6.5), k2 = sseg(t, 6.5, 9);
  return k2 > 0 ? K.mixAtmo(T, PAL.night, PAL.space, k2) : K.mixAtmo(T, PAL.ice, PAL.night, k1);
}

export default {
  id: '_demo3d',
  mode: '3d',
  title: 'Kiểm tra 3D',
  era: 'Cảnh thử nghiệm',
  images: { drum: 'c09/ngoc_lu_drum', polo: 'c10/marco_polo', horse: 'c06/eohippus', whale: 'c06/basilosaurus', mammoth: 'c06/woolly_mammoth' },
  ambient: { name: 'hum', vol: 0.15 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Xem thung lũng lúc hoàng hôn', hotspot: { x: 960, y: 520 },
      text: 'Thung lũng thử nghiệm: đồi, núi tuyết, rừng, nhà và lâu đài đều dựng bằng bộ công cụ 3D.',
      sfx: [{ at: 0.3, name: 'whoosh', opts: { vol: 0.4 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Xem ảnh thật và con vật cắt dán', hotspot: { x: 960, y: 560 },
      text: 'Ảnh thật đứng trong khung, con ngựa nhỏ cắt dán bước đi, vẫy đuôi.',
      sfx: [{ at: 0.6, name: 'chime' }] },
    { id: 'b3', duration: DUR[2], hint: 'Bấm để thấy thuyền đi trên sông', hotspot: { x: 960, y: 640 },
      text: 'Nước sông rút rồi lên lại. Thuyền chèo trên sông, thuyền buồm ngoài biển.',
      sfx: [{ at: 0.5, name: 'splash', opts: { vol: 0.4 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Xem dưới đáy biển', hotspot: { x: 960, y: 540 },
      text: 'Dưới đáy biển, ánh sáng lung linh trên cát, một con cá voi cổ bơi qua.',
      sfx: [{ at: 0.4, name: 'water', opts: { vol: 0.3, dur: 3 } }] },
    { id: 'b5', duration: DUR[4], hint: 'Xem kỷ băng hà và bầu trời sao', hotspot: { x: 960, y: 540 },
      text: 'Kỷ băng hà với voi ma mút. Trời tối dần, rồi ta nhìn lên các vì sao.',
      sfx: [{ at: 0.5, name: 'wind', opts: { vol: 0.3, dur: 4 } }] },
    { id: 'b6', duration: DUR[5], hint: 'Xem lại cả chương nhỏ', hotspot: { x: 960, y: 540 },
      recap: { title: 'Tóm tắt', next: 'Cảnh kiểm tra 2D' },
      text: 'Cùng nhìn lại nhé. Ta đã thấy thung lũng, ảnh thật, dòng sông, đáy biển và kỷ băng hà. Vậy là bộ công cụ 3D chạy tốt. Tiếp theo là cảnh kiểm tra 2D.' },
  ],

  init3d(T, S) {
    const { THREE, scene } = T;
    S.A = K.atmosphere(T, { preset: 'golden', shadowBox: 50, stars: true, starSeed: 'demo3d-stars' });
    // ---- valley set
    const v = new THREE.Group();
    v.add(K.terrain(T, { w: 180, d: 180, nx: T.quality < 0.75 ? 40 : 60, nz: T.quality < 0.75 ? 40 : 60, hf, col }));
    v.add(K.mountains(T, { seed: 'demo3d-mtn', n: 10, x0: -110, dx: 24, z: -80, depth: 30, h: [18, 34], r: [12, 20], snow: '#e8eef4' }));
    v.add(K.forest(T, { seed: 'demo3d-forest', n: 46, area: [-70, -60, 70, 0], hf, kinds: ['round', 'conifer'], avoid: (x, z) => Math.hypot(x - CASTLE[0], z - CASTLE[1]) < 14 || Math.abs(z - riverZ(x)) < 9 }));
    const fernIM = K.ferns(T, { seed: 'demo3d-ferns', n: 30, area: [-20, 2, 20, 9], hf });
    v.add(fernIM);
    [[8, 6], [-12, 8], [20, 3]].forEach(([x, z], i) => { const r = K.rock(T, { r: 1 + i * 0.4, seed: 'demo3d-rock' + i }); r.position.set(x, hf(x, z), z); v.add(r); });
    S.houses = [['gable', 4, -4], ['saddle', -6, -2], ['thatch', -14, -6], ['hip', 14, -6]].map(([roof, x, z]) => {
      const h = K.house(T, { roof, stilts: roof === 'saddle' ? 1.6 : 0, wall: roof === 'thatch' ? '#7a6040' : '#8a6a44', roofColor: roof === 'thatch' ? '#9a8050' : '#6a4a30' });
      h.position.set(x, hf(x, z), z); h.rotation.y = x * 0.03;
      v.add(h); return h;
    });
    S.castle = K.castle(T, { size: 14, wallH: 4, towerH: 7 });
    S.castle.position.set(CASTLE[0], hf(CASTLE[0], CASTLE[1]) - 0.4, CASTLE[1]);
    v.add(S.castle);
    // river (tide plane) + stakes + sea
    S.river = K.waterPlane(T, { w: 400, d: 400, color: '#3a6a88' });
    v.add(S.river);
    const sk = K.stakes(T, 12);
    S.stakes = sk;
    const m4 = new THREE.Matrix4();
    for (let i = 0; i < 13; i++) {
      const x = -10 + i * 1.6, z = riverZ(x);
      m4.makeScale(1, 1.6, 1); m4.setPosition(x, -0.6, z); sk.wood.setMatrixAt(i, m4);
      if (i < 12) { m4.makeTranslation(x, 0.3, z); sk.tip.setMatrixAt(i, m4); }
    }
    v.add(sk.wood, sk.tip);
    S.sea = K.waveSurface(T, { w: 260, d: 80, nx: 32, nz: 10 });
    S.sea.position.set(0, -0.1, SHIPS_Z + 20);
    v.add(S.sea);
    S.boat = K.boat(T, { rowers: 3, pennant: true });
    S.junk = K.ship(T, { rig: 'junk', masts: 3, length: 14 });
    S.carrack = K.ship(T, { rig: 'square', masts: 2, length: 11, lantern: true, color: '#4a3a2a' });
    v.add(S.boat, S.junk, S.carrack);
    // real images + cut-outs (bound in init)
    S.card = K.photoCard3d(T, S, 'drum', { width: 3.2, caption: 'ảnh thật', anchor: 'bottom' });
    S.card.position.set(-4, hf(-4, 6), 6);
    S.portrait = K.photoBillboard(T, S, 'polo', { height: 3.4 });
    S.portrait.position.set(5.5, hf(5.5, 1), 1);
    S.horse = K.cutout(T, S, 'horse', { length: 1.6, shadow: true });
    S.people = [0, 1].map((i) => {
      const s = K.personSprite(T, [K.POSES.walkA, K.POSES.walkB], 1.7, { rim: '#ffd9a0' });
      const blob = K.shadowBlob(T, 0.4); v.add(blob); s.userData.blob = blob;
      v.add(s); return s;
    });
    v.add(S.card, S.portrait, S.horse);
    S.smoke = K.texSprite(T, K.puffTex(T, 'demo3d-smoke', '210,200,190'), 3, 3, { opacity: 0.5 });
    v.add(S.smoke);
    scene.add(v);
    S.valley = v;
    // ---- underwater set
    const u = new THREE.Group();
    u.position.set(UNDER[0], 0, UNDER[2]);
    const sand = new THREE.Mesh(new THREE.CircleGeometry(60, 24), K.mat(T, '#b8a878'));
    sand.rotation.x = -Math.PI / 2; sand.receiveShadow = true;
    S.caustics = K.causticPlane(T, { w: 60, d: 60, repeat: 5 });
    S.caustics.position.y = 0.05;
    u.add(sand, S.caustics);
    [[-6, -4], [5, -7], [8, 4]].forEach(([x, z], i) => { const r = K.rock(T, { r: 1.4, seed: 'demo3d-reef' + i, color: '#5a6a5a' }); r.position.set(x, 0.3, z); u.add(r); });
    S.whale = K.cutout(T, S, 'whale', { length: 7 });
    u.add(S.whale);
    scene.add(u);
    S.under = u;
    // ---- ice-age set
    const ice = new THREE.Group();
    ice.position.set(ICE[0], 0, ICE[2]);
    const ihf = K.hillsHF([[-20, -30, 8, 16], [24, -26, 10, 18]], { base: 0.6, noise: 6 });
    ice.add(K.terrain(T, { w: 140, d: 140, nx: 36, nz: 36, hf: ihf, col: K.groundRamp({ low: '#dfe8ee', high: '#f4f8fb', rock: '#8a909a', hHigh: 4 }) }));
    ice.add(K.mountains(T, { seed: 'demo3d-ice', n: 8, x0: -70, dx: 20, z: -60, h: [20, 32], color: '#7a8698', snow: '#f4f8fb' }));
    S.mammoth = K.cutout(T, S, 'mammoth', { height: 3.4, shadow: true });
    ice.add(S.mammoth);
    scene.add(ice);
    S.ice = ice;
  },

  init(S, g) {
    K.bindImages(S, g);
  },

  render3d(T, b, t, S) {
    const time = T.time;
    const set = setOf(b);
    // ---- visibility (reset every frame)
    S.valley.visible = set === 'valley';
    S.under.visible = set === 'under';
    S.ice.visible = set === 'ice';
    S.card.visible = b === 1;
    S.portrait.visible = b === 1;
    S.horse.visible = b === 1;
    S.people.forEach((p) => { p.visible = b === 1; p.userData.blob.visible = b === 1; });
    S.boat.visible = S.junk.visible = S.carrack.visible = b === 2 || b < 0;
    S.sea.visible = b === 2 || b < 0;
    S.smoke.visible = b <= 1;
    // ---- camera + atmosphere
    K.setCam(T, camFor(b, t), time, b === 4 ? 0.05 : 0.25);
    const anchor = set === 'under' ? UNDER : set === 'ice' ? ICE : [0, 0, 0];
    K.applyAtmosphere(T, S.A, palFor(T, b, t), { anchor });
    // ---- valley content
    const lvl = b === 2 ? K.levelAt(TIDE, t) : 0.4;
    K.setWater(S.river, lvl, time);
    const sm = (time * 0.3) % 1;
    S.smoke.position.set(-14 + sm * 1.5, hf(-14, -6) + 4 + sm * 5, -6);
    S.smoke.material.opacity = 0.45 * Math.sin(sm * Math.PI);
    if (b === 1) {
      K.faceCamera(S.card, T.camera);
      K.faceCamera(S.portrait, T.camera);
      const hx = lerp(-10, 3, seg(step(t, 12), 0.5, 7.5));
      S.horse.position.set(hx, hf(hx, 9), 9);
      K.poseCutout(S.horse, { t, facing: 'right', walk: { hz: 2 }, tail: { amp: 0.08, hz: 1.2 }, head: { lift: 0.15 * Math.sin(t) ** 2 }, light: lerp(1, 0.75, sseg(t, 2, 7)) });
      S.people.forEach((p, i) => {
        const px = lerp(12 + i * 2, 0 + i * 2, seg(step(t, 12), 0, 8)), pz = 3 + i * 1.2;
        p.position.set(px, hf(px, pz), pz);
        K.faceDir(p, -1);
        K.setFrame(p, K.frameAt(t, 4, 2, i));
        p.userData.blob.position.set(px, hf(px, pz) + 0.03, pz);
      });
    }
    if (b === 2 || b < 0) {
      const u = b === 2 ? t : 0;
      K.setWaves(S.sea, time, { amp: 0.3, len: 12 });
      S.boat.position.set(lerp(-14, 10, seg(u, 0, DUR[2])), lvl, riverZ(0) - 1);
      S.boat.rotation.set(0, 0, 0.03 * Math.sin(time * 1.3));
      S.boat.userData.rowers.forEach((r, i) => K.setFrame(r, K.frameAt(u, 3, 2, i)));
      S.boat.userData.pennant.geometry = S.boat.userData.pennant.userData.geos[K.frameAt(time, 6, 3)];
      S.junk.position.set(lerp(-50, -20, seg(u, 0, DUR[2])), 0.1 + 0.15 * Math.sin(time * 0.9), SHIPS_Z);
      S.junk.rotation.set(0.02 * Math.sin(time * 0.7), 0, 0.03 * Math.sin(time * 0.9));
      S.carrack.position.set(lerp(40, 22, seg(u, 0, DUR[2])), 0.1 + 0.15 * Math.sin(time * 0.8 + 1), SHIPS_Z + 12);
      S.carrack.rotation.set(0.02 * Math.sin(time * 0.6 + 1), Math.PI, 0.03 * Math.sin(time * 0.8));
    }
    // ---- underwater
    if (set === 'under') {
      K.setCaustics(S.caustics, time, 0.45);
      const wx = lerp(-12, 12, seg(t, 0, DUR[3]));
      S.whale.position.set(wx, 3.6 + 0.3 * Math.sin(time * 0.8), 0);
      K.poseCutout(S.whale, { t, facing: 'right', tail: { amp: 0.12, hz: 0.9 }, bob: { amp: 0.02, hz: 0.4 }, tint: '#a8e0d8' });
    }
    // ---- ice age
    if (set === 'ice') {
      const mx = lerp(-8, 4, seg(step(t, 12), 0, 6));
      S.mammoth.position.set(mx, 0.6, 2);
      K.poseCutout(S.mammoth, { t, facing: 'right', walk: { hz: 1.1, amp: 0.02 }, light: lerp(1, 0.35, sseg(t, 4, 7)) });
    }
  },

  render(g, b, t, S) {
    if (b < 0) { g.text.era('Kiểm tra 3D', g.p(t, 0.2, 1.4), { sub: 'bộ công cụ js/fx3d' }); return; }
    g.text.era(['Nhịp 1 · Thung lũng', 'Nhịp 2 · Ảnh thật', 'Nhịp 3 · Sông và biển', 'Nhịp 4 · Đáy biển', 'Nhịp 5 · Băng hà, bầu trời'][b] || '', g.p(t, 0, 1));
    if (b === 0) {
      K.pin(g, 'lâu đài', { x: CASTLE[0], y: hf(CASTLE[0], CASTLE[1]) + 8, z: CASTLE[1] }, 90, { alpha: win(t, 1, 30), size: 30 });
      K.pin(g, 'nhà sàn', { x: -6, y: hf(-6, -2) + 4.5, z: -2 }, 110, { alpha: win(t, 1.6, 30), size: 30, border: '#c8a070' });
      K.pin(g, 'rừng', { x: 30, y: 6, z: -20 }, 80, { alpha: win(t, 2.2, 30), size: 30, border: '#9ad06a' });
      K.chip(g, 'preset: golden', 1700, 140, { size: 26, alpha: g.p(t, 0.5, 1.2), border: '#ffd27a' });
    }
    if (b === 1) {
      K.pin(g, 'ảnh thật (thẻ 3D)', S.card, 220, { alpha: win(t, 0.8, 30), size: 28, dx: -60 });
      K.pin(g, 'con vật cắt dán', S.horse, 120, { alpha: win(t, 2, 30), size: 28, border: '#9ad06a' });
    }
    if (b === 2) {
      K.chip(g, t < 3.2 ? 'nước rút' : 'nước lên', 960, 150, { size: 34, icon: '🌊', alpha: g.p(t, 0.4, 1), border: '#7ac8ff' });
      K.pin(g, 'cọc', { x: -2, y: 0.3, z: riverZ(-2) }, 90, { alpha: win(t, 2, 5.5), size: 28 });
    }
    if (b === 3) K.motes(g, 'demo3d-under', '#cfffe8', 40, 0.4);
    if (b === 4) K.chip(g, t < 6.5 ? 'preset: ice-age → night' : 'preset: space', 1700, 140, { size: 26, alpha: g.p(t, 0.5, 1.2), border: '#b0c8ff' });
  },
};
