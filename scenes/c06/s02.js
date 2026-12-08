/**
 * scenes/c06/s02.js — c06s02 "Cá voi trở về biển" (khoảng 50 đến 35 triệu năm trước), three.js (mode '3d').
 *
 * Role:      one COAST set (a river bank that slopes into the sea, water plane, palms, ferns, far hills) and one UNDER
 *            set (sea column: sunlit surface, sand + caustics, kelp, light shafts, bubbles) with the paleoart cut-outs
 *            standing / swimming as billboards. intro + b1 a warm river bank "nay là Pakistan": Pakicetus (cut-out)
 *            trots, wades belly-deep (ripple rings), dips its head; a glowing ear-bone inset says "giống xương tai
 *            cá voi"; b2 Ambulocetus walks down the bank, slides in, paddles and ends with only its eyes above the
 *            water (fish pass, nothing is caught); b3 UNDER: Basilosaurus glides by with a ghost 12 m bus above it and
 *            a lens on its tiny hind legs; b4 COAST strip: Pakicetus -> Ambulocetus -> Rodhocetus -> Basilosaurus ->
 *            blue whale pop up one by one along the shore (white flashes, stop-motion), the nose dot climbs from the
 *            snout to the head top, a hippo links in as the closest living relative; b5 the blue whale (UNDER, then
 *            at the surface with a misty breath and a calf), ghost buses and a ruler for 30 m; b6 "Tóm tắt" = engine
 *            recap montage with the "Tiếp theo" plate (the ice-age teaser lives there).
 * Inputs:    3D scene contract (js/core/three3d.js header); narration content/narration/c06.json (6 beats); kit js/fx3d/
 *            + ./_lib.js. Images: pakicetus, ambulocetus, rodhocetus, basilosaurus, blue_whale (c06), brachio (c05,
 *            size comparison card). Hippo, bus, ear bone and hind legs are drawn in code. CUE* = sentence starts (s),
 *            char-weighted from the mp3 lengths (manifest.json); durations = mp3 length rounded up (+ ~1 s).
 * Outputs:   default export scene module, id 'c06s02'. NOTE the beat order is the narration order: b1 Pakicetus (river),
 *            b2 Ambulocetus (river), b3 Basilosaurus (sea), b4 the strip, b5 blue whale, b6 recap.
 * Invariants: pure & deterministic render3d/render (T.time / g.time derive from (b, t)); render3d resets every property
 *            it animates and never creates or disposes objects; stop-motion 12 fps; labels y <= ~850; the breath of the
 *            whale is white mist (never a water fountain from the mouth); nothing is caught, chased or eaten.
 * Failure:   without WebGL the engine shows its friendly 2D frame; render() tolerates g.three = null.
 */
import * as K from '../../js/fx3d/index.js';
import * as L from './_lib.js';

const { TAU, lerp, clamp, seg, sseg, win, step } = K;

const DUR = [23, 21, 20.5, 20.5, 15.5, 22];
const CUE = [
  [0.3, 6.4, 11.7, 13.4, 20.3],
  [0.3, 6.8, 10.5, 15.5],
  [0.3, 5.2, 10.0, 14.7],
  [0.3, 5.1, 10.9, 14.2, 15.6],
  [0.3, 6.1, 9.5],
];
const UNDER = [500, 0, 0];

// ---------------------------------------------------------------------------------------
// palettes
// ---------------------------------------------------------------------------------------
const RIVER = { top: '#4a86b8', mid: '#f4dcae', bot: '#5a7a58', fog: '#cfd8b8', density: 0.008, key: '#ffe2b0', keyI: 2.4, hemiSky: '#b0d0e0', hemiGround: '#5a6a40', hemiI: 1.15, sunDir: [-0.5, 0.35, 0.7], sunAmt: 0, sunGlow: 0.6, stars: 0, exposure: 1.1 };
const SEA = { ...RIVER, top: '#3a7ab0', mid: '#cfe0e4', fog: '#bcd2d8', density: 0.007, sunDir: [-0.4, 0.5, 0.7] };
const WATER = { top: '#46c0b8', mid: '#1a7a78', bot: '#062428', fog: '#1a7478', density: 0.012, key: '#c8fff0', keyI: 1.8, hemiSky: '#9aeee0', hemiGround: '#0e3a3a', hemiI: 1.45, sunDir: [0.2, 1, 0.3], sunAmt: 0, sunGlow: 0, stars: 0, exposure: 1.25 };
const DEEP = { ...WATER, top: '#3aa0d8', mid: '#106aa0', bot: '#031c34', fog: '#0e5a88', density: 0.011, keyI: 1.7, hemiSky: '#86d0f0', hemiGround: '#082a48' };
const SURF = { ...RIVER, top: '#2a70b4', mid: '#8fbad8', fog: '#9cc4dc', density: 0.006, keyI: 2.6, sunDir: [-0.5, 0.55, 0.65] };

// ---------------------------------------------------------------------------------------
// the shore (pure): land plateau -> shallows -> shelf -> deep sea along +x
// ---------------------------------------------------------------------------------------
const SHORE = [[-70, 1.2], [-12, 1.0], [-6, 0.1], [8, -1.5], [20, -4.2], [32, -9], [44, -14], [90, -19]];
function shoreY(x) {
  if (x <= SHORE[0][0]) return SHORE[0][1];
  for (let i = 1; i < SHORE.length; i++) {
    if (x <= SHORE[i][0]) { const a = SHORE[i - 1], b = SHORE[i]; return lerp(a[1], b[1], K.smooth((x - a[0]) / (b[0] - a[0]))); }
  }
  return SHORE[SHORE.length - 1][1];
}
const hfC = (x, z) => {
  let y = shoreY(x) + 0.25 * K.vnoise(x / 6, z / 6);
  if (z < -16) y += 7 * K.smooth((-z - 16) / 30) * (0.6 + 0.4 * K.vnoise(x / 20, 2));
  if (x < -4 && z > 14) y -= 0.4 * K.smooth((z - 14) / 12);
  return y;
};

// ---------------------------------------------------------------------------------------
// creature motion (pure functions of t)
// ---------------------------------------------------------------------------------------
const PAK = { len: 2.4 };
const AMB = { len: 3.0, H: 3.0 / (683 / 241) };
/** Pakicetus x in b1 (stop-motion): trots along the bank, then wades. */
const pakX = (t) => (t < 6.4 ? lerp(-13, -6.6, seg(step(t, 12), 0.3, 6.4)) : lerp(-6.6, -2.3, sseg(step(t, 12), 6.4, 10.2)));
const pakDip = (t) => (t > 11.8 ? clamp(Math.sin(Math.PI * clamp((t - 11.8) / 2.4, 0, 1)) * 1.0, 0, 1) : 0.25 * Math.max(0, Math.sin(t * 1.3)) * seg(t, 8, 10));
/** Ambulocetus x in b2 (stop-motion): along the bank, into the water, out to the deeper channel. */
const ambX = (t) => (t < 2.3 ? lerp(-10.5, -5.6, sseg(step(t, 12), 0.3, 2.3)) : t < 10 ? lerp(-5.6, 3, sseg(t, 2.3, 10)) : lerp(3, 6.2, sseg(t, 10, 15.5)));
const ambY = (t) => {
  const x = ambX(t), g = hfC(x, 0) + AMB.H * 0.5 + 0.02;
  if (t < 2.3) return g;
  return Math.max(g, lerp(0.14, -0.3, sseg(t, 10, 15.5)));
};

// evolution strip (b4): stations along the coast
const ST = [
  { key: 'pak', x: -22, y: () => hfC(-22, 0), len: 4.0, face: 'right', name: 'Pakicetus', t0: 0.5, ground: 0.95 },
  { key: 'amb', x: -7, y: () => 0.5, len: 6.0, face: 'right', name: 'Ambulocetus', t0: 2.5, ground: 0.5 },
  { key: 'rod', x: 8, y: () => 0.0, len: 7.0, face: 'left', name: 'Rodhocetus', t0: 4.5, ground: 0.5 },
  { key: 'bas', x: 23, y: () => -0.8, len: 11.0, face: 'right', name: 'Basilosaurus', t0: 6.5, ground: 0.5 },
  { key: 'blue', x: 38, y: () => -0.6, len: 15.0, face: 'right', name: 'cá voi xanh (ngày nay)', t0: 8.5, ground: 0.5 },
];
const BASE = [2.4, 3.0, 7, 16.5, 30];   // cut-out lengths in init3d (the strip rescales them)
const ASPECT = { pak: 718 / 240, amb: 683 / 241, rod: 675 / 290, bas: 687 / 222, blue: 1087 / 166 };

function setOf(b) { return b === 2 || b === 4 ? 'under' : 'coast'; }

function camFor(b, t) {
  const U = UNDER[0];
  if (b < 0) return { p: [-5.5, 1.3, 7.0], l: [-3.5, 0.1, 0], f: 44 };
  if (b === 0) return K.camAt([{ t: 0, p: [-12.5, 1.5, 7.2], l: [-10.5, 0.4, 0], f: 44 }, { t: 6.4, p: [-9, 1.4, 7.2], l: [-7, 0.3, 0], f: 44 }, { t: 12, p: [-5.5, 1.3, 7.0], l: [-3.5, 0.1, 0], f: 44 }, { t: 23, p: [-5.2, 1.3, 6.8], l: [-3.3, 0.1, 0], f: 44 }], t);
  if (b === 1) return K.camAt([{ t: 0, p: [-9, 1.4, 6.8], l: [-7.5, 0.2, 0], f: 44 }, { t: 2.3, p: [-6.5, 1.4, 6.8], l: [-5, 0.1, 0], f: 44 }, { t: 10, p: [-0.5, 1.3, 7], l: [1.5, -0.1, 0], f: 44 }, { t: 21, p: [3.5, 1.3, 6.4], l: [5.6, -0.15, 0], f: 44 }], t);
  if (b === 2) return K.camAt([{ t: 0, p: [U - 3, -9, 30], l: [U, -8.5, 0], f: 44 }, { t: 20.5, p: [U + 3, -8.6, 29], l: [U, -8.2, 0], f: 44 }], t);
  if (b === 3) {
    const pan = K.camAt([{ t: 0, p: [-14, 5, 24], l: [-14, 0, 0], f: 46 }, { t: 4.5, p: [-2, 5, 24], l: [-2, -0.5, 0], f: 46 }, { t: 8.8, p: [14, 6, 26], l: [14, -1, 0], f: 46 }, { t: 10.8, p: [14, 6, 26], l: [14, -1, 0], f: 46 },
      { t: 13.2, p: [10, 11, 47], l: [10, -1, 0], f: 50 }, { t: 20.5, p: [10, 11, 45], l: [10, -1, 0], f: 50 }], t);
    return pan;
  }
  // b4: blue whale, underwater first, then the surface
  if (t < 9.1) return K.camAt([{ t: 0, p: [U - 4, -9, 40], l: [U, -8, 0], f: 46 }, { t: 9, p: [U + 3, -8.6, 38], l: [U, -8, 0], f: 46 }], t);
  return K.camAt([{ t: 9.1, p: [U - 6, 3.0, 36], l: [U - 1, -0.9, 0], f: 44 }, { t: 15.5, p: [U - 2, 2.8, 33], l: [U + 1, -0.8, 0], f: 44 }], t);
}

function palFor(T, b, t) {
  if (b < 0) return RIVER;
  if (b === 0) return RIVER;
  if (b === 1) return K.mixAtmo(T, RIVER, SEA, sseg(t, 4, 16));
  if (b === 2) return WATER;
  if (b === 3) return SEA;
  return t < 9.1 ? DEEP : SURF;
}

export default {
  id: 'c06s02',
  mode: '3d',
  images: {
    pakicetus: 'c06/pakicetus', ambulocetus: 'c06/ambulocetus', rodhocetus: 'c06/rodhocetus', basilosaurus: 'c06/basilosaurus',
    blue_whale: 'c06/blue_whale', brachio: 'c05/brachiosaurus',
  },
  ambient: { name: 'water', vol: 0.15 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Xem chú thú lội xuống sông', hotspot: { x: 1350, y: 700 },
      sfx: [{ at: 0.8, name: 'chirp', opts: { vol: 0.3, pitch: 1.4 } }, { at: 7.4, name: 'splash', opts: { vol: 0.25 } }, { at: 9.6, name: 'splash', opts: { vol: 0.25 } }, { at: 12.8, name: 'splash', opts: { vol: 0.3 } }, { at: 14.8, name: 'chime', opts: { vol: 0.35 } }, { at: 21.0, name: 'chime', opts: { vol: 0.35, pitch: 1.3 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Xem con thú chỉ lộ đôi mắt', hotspot: { x: 1400, y: 780 },
      sfx: [{ at: 2.3, name: 'splash', opts: { vol: 0.5 } }, { at: 2.6, name: 'water', opts: { dur: 4, vol: 0.4 } }, { at: 7.0, name: 'whoosh', opts: { vol: 0.2, pitch: 0.7 } }, { at: 12.0, name: 'whoosh', opts: { vol: 0.2, pitch: 0.7 } }, { at: 16.4, name: 'chime', opts: { vol: 0.3, pitch: 0.8 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Xem cá voi dài hơn xe buýt', hotspot: { x: 1500, y: 780 },
      sfx: [{ at: 0.4, name: 'water', opts: { dur: 5, vol: 0.4 } }, { at: 2.6, name: 'whoosh', opts: { vol: 0.25, pitch: 0.6 } }, { at: 10.4, name: 'pop', opts: { vol: 0.3 } }, { at: 15.7, name: 'pop', opts: { vol: 0.35, pitch: 1.2 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Xem chân thành vây, từng bước', hotspot: { x: 600, y: 400 },
      sfx: [0.5, 2.5, 4.5, 6.5, 8.5].map((at, i) => ({ at, name: 'pop', opts: { vol: 0.4, pitch: 0.9 + i * 0.12 } }))
        .concat([{ at: 6.5, name: 'chime', opts: { vol: 0.3 } }, { at: 11.4, name: 'sparkle', opts: { vol: 0.4 } }, { at: 16.0, name: 'sparkle', opts: { vol: 0.35 } }]) },
    { id: 'b5', duration: DUR[4], hint: 'Xem cá voi xanh khổng lồ', hotspot: { x: 480, y: 800 },
      sfx: [{ at: 1.0, name: 'hum', opts: { dur: 4, vol: 0.35, pitch: 0.5 } }, { at: 11.4, name: 'splash', opts: { vol: 0.25 } }, { at: 11.6, name: 'wind', opts: { dur: 2, vol: 0.3 } }] },
    { id: 'b6', duration: DUR[5], hint: 'Xem lại cả chương nhỏ', hotspot: { x: 480, y: 700 }, recap: { title: 'Tóm tắt' }, sfx: L.recapSfx(5, DUR[5]) },
  ],

  init3d(T, S) {
    const { THREE, scene } = T;
    S.T = T;
    S.A = K.atmosphere(T, { preset: 'day', shadows: false });
    // ---------------- coast set ----------------
    const C = new THREE.Group();
    const nC = T.quality < 0.75 ? 48 : 70;
    S.shore = K.terrain(T, { w: 230, d: 120, nx: nC, nz: Math.round(nC * 0.55), hf: hfC, x: 20, z: 0, col: (x, z, y) => {
      if (y < -0.6) return [0.62, 0.56, 0.42];
      if (y < 0.5) return [0.74, 0.68, 0.5];
      const v = K.vnoise(x / 4, z / 4); return [0.42 + 0.1 * v, 0.56 + 0.1 * v, 0.26 + 0.05 * v];
    } });
    C.add(S.shore);
    S.water = K.waterPlane(T, { w: 520, d: 320, color: '#4a8a8c', emissive: '#3a7068', opacity: 0.7, repeat: [60, 36] });
    S.water.position.x = 120;
    C.add(S.water);
    C.add(K.forest(T, { seed: 'c06s02-palms', n: 46, area: [-70, -48, -12, 4], hf: hfC, kinds: ['palm', 'round'], h: [6, 11], color: '#4a8a40', avoid: (x, z) => x > -10 }));
    C.add(K.ferns(T, { seed: 'c06s02-ferns', n: 90, area: [-30, -12, -13, 2], hf: hfC, size: [0.9, 1.7], color: '#7cc65c' }));
    C.add(K.mountains(T, { seed: 'c06s02-hills', n: 9, x0: -110, dx: 34, z: -100, depth: 40, h: [14, 30], r: [14, 26], color: '#4a6a58' }));
    S.rings = L.rippleRings(T, 5);
    C.add(S.rings);
    S.shoal = L.fishShoal(T, { n: 12, seed: 'c06s02-fish', size: 0.55 });
    S.shoal.sprites.forEach((s) => C.add(s));
    scene.add(C);
    S.C = C;
    // ---------------- under set ----------------
    const U = new THREE.Group();
    U.position.set(UNDER[0], 0, UNDER[2]);
    const sand = new THREE.Mesh(new THREE.CircleGeometry(140, 28), K.mat(T, '#c8b888'));
    sand.rotation.x = -Math.PI / 2; sand.position.y = -26;
    U.add(sand);
    S.caustics = K.causticPlane(T, { w: 200, d: 200, repeat: 8, color: '#a8ffe8' });
    S.caustics.position.y = -25.9;
    U.add(S.caustics);
    [[-30, -22, 5], [14, -36, 7], [36, -14, 4], [-8, -50, 9]].forEach(([x, z, r], i) => { const rk = K.rock(T, { r, seed: 'c06s02-reef' + i, color: '#5a6a5a' }); rk.position.set(x, -26 + r * 0.25, z); U.add(rk); });
    const kelpGeo = new THREE.ConeGeometry(0.35, 1, 5); kelpGeo.translate(0, 0.5, 0);
    const kelp = new THREE.InstancedMesh(kelpGeo, K.mat(T, '#2f8a52'), 46);
    { const r = T.rng('c06s02-kelp'); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3();
      for (let i = 0; i < 46; i++) { const h = 6 + r() * 10; v.set(-60 + r() * 120, -26, -50 + r() * 38); s.set(1, h, 1); m4.compose(v, q, s); kelp.setMatrixAt(i, m4); } }
    U.add(kelp);
    S.surface = K.waveSurface(T, { w: 260, d: 200, nx: 30, nz: 22, color: '#2f6f94', opacity: 0.92 });
    U.add(S.surface);
    S.ushafts = L.sunShafts(T, { n: 12, h: 44, w: 4.5, color: '#d8fff0', seed: 'c06s02-ushafts', spread: [-40, 40], depth: [-30, 6] });
    U.add(S.ushafts);
    S.bubbles = L.particleField(T, { n: 240, area: [90, 26, 60], size: 0.16, color: '#d8f4ff', seed: 'c06s02-bub', opacity: 0.7 });
    U.add(S.bubbles);
    // ghost buses (b3: one of 12 m, b5: two and a half)
    S.buses = new THREE.Group();
    const busTex = T.canvasTexture(256, 64, (c) => {
      c.fillStyle = '#f2c24a'; c.fillRect(0, 0, 256, 64);
      c.fillStyle = '#bfe4f4';
      for (let i = 0; i < 8; i++) c.fillRect(14 + i * 29, 12, 22, 22);
      c.fillStyle = '#3a2a08'; c.fillRect(0, 0, 256, 4); c.fillRect(0, 60, 256, 4);
    });
    S.busMats = [];
    for (let i = 0; i < 3; i++) {
      const mt = new THREE.MeshBasicMaterial({ map: busTex, transparent: true, opacity: 0.5, depthWrite: false, fog: false });
      S.busMats.push(mt);
      const bus = new THREE.Mesh(new THREE.BoxGeometry(i === 2 ? 6 : 12, 2.8, 2.6), mt);
      bus.position.set(i * 12.4 + (i === 2 ? -3 : 0), 0, 0);
      S.buses.add(bus);
    }
    U.add(S.buses);
    scene.add(U);
    S.U = U;
    // ---------------- creatures (scene level, world coordinates) ----------------
    S.pak = K.cutout(T, S, 'pakicetus', { length: PAK.len, shadow: true });
    S.amb = K.cutout(T, S, 'ambulocetus', { length: AMB.len });
    S.rod = K.cutout(T, S, 'rodhocetus', { length: 7 });
    S.bas = K.cutout(T, S, 'basilosaurus', { length: 16.5 });
    S.blue = K.cutout(T, S, 'blue_whale', { length: 30 });
    S.calf = K.cutout(T, S, 'blue_whale', { length: 9 });
    scene.add(S.pak, S.amb, S.rod, S.bas, S.blue, S.calf);
    S.flash = ST.map(() => { const f = T.glow('#ffffff', 9, 0); scene.add(f); return f; });
    // breath (b5): white mist puffs
    S.puffTex = K.puffTex(T, 'c06s02-breath', '255,255,255');
    S.breath = [0, 1, 2, 3, 4, 5].map(() => { const s = K.texSprite(T, S.puffTex, 2.2, 2.2, { opacity: 0, fog: false }); scene.add(s); return s; });
  },

  init(S, g) {
    K.bindImages(S, g);
    if (S.T) {
      // Rodhocetus: the source PNG keeps a navy water block under the animal; make those pixels transparent
      const img = g.img('rodhocetus');
      const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
      if (w > 8 && h > 8) {
        const tex = S.T.canvasTexture(w, h, (c) => {
          c.drawImage(img, 0, 0, w, h);
          try {
            const d = c.getImageData(0, 0, w, h), p = d.data;
            for (let i = 0; i < p.length; i += 4) if (p[i + 2] > p[i] + 28 && p[i + 2] > p[i + 1] + 10 && p[i] < 110) p[i + 3] = 0;
            c.putImageData(d, 0, 0);
          } catch (_) { /* tainted canvas: keep the original */ }
        });
        const mat = S.rod.userData.mesh.material;
        mat.map = tex; mat.needsUpdate = true;
      }
    }
  },

  render3d(T, b, t, S) {
    const time = T.time;
    const set = setOf(b);
    const U = UNDER[0];
    S.C.visible = set === 'coast';
    S.U.visible = set === 'under';
    const tt = b < 0 ? 11.0 : t;                      // the intro already shows the wading animal
    const surf = b === 4 && t >= 9.1;

    K.setCam(T, camFor(b, t), time, b === 3 ? 0.05 : 0.14);
    const pal = palFor(T, b, t);
    K.applyAtmosphere(T, S.A, pal, { anchor: set === 'under' ? UNDER : [0, 0, 0] });

    // default: everything hidden, then switch on what the beat needs
    [S.pak, S.amb, S.rod, S.bas, S.blue, S.calf].forEach((c) => { c.visible = false; c.scale.setScalar(1); });
    S.flash.forEach((f) => { f.visible = false; });
    S.breath.forEach((s) => { s.visible = false; });
    S.shoal.sprites.forEach((s) => { s.visible = false; });

    if (set === 'coast') {
      const river = b <= 1;
      K.setWater(S.water, 0, time, { color: river ? '#7ab49c' : '#4a8ab4', opacity: river ? 0.6 : (b === 3 ? 0.46 : 0.62) });
      const ringsOn = (i, x, t0, r, y = 0) => L.setRipple(S.rings, i, x, y, 0.4, seg(tt, t0, t0 + 1.6), r);
      for (let i = 0; i < 5; i++) L.setRipple(S.rings, i, 0, 0, 0, 0);
      if (b <= 0) {
        // ---- Pakicetus (b1)
        const x = pakX(tt), wad = tt >= 6.4;
        S.pak.visible = true;
        S.pak.position.set(x, Math.max(hfC(x, 0), -0.3), 0.3);
        K.poseCutout(S.pak, { t: tt, facing: 'right', walk: tt < 10.4 ? { hz: wad ? 1.7 : 2.4, amp: 0.03 } : null, tail: { amp: 0.08, hz: 1.1 }, head: { lift: -0.9 * pakDip(tt) + 0.05 }, breathe: 0.02 });
        if (b <= 0) { ringsOn(0, -5.8, 7.4, 2.2); ringsOn(1, -3.9, 9.6, 2.2); ringsOn(2, -2.0, 12.8, 2.6); }
        // fish that Pakicetus looks for
        S.shoal.sprites.forEach((s, i) => {
          const bs = S.shoal.base[i];
          s.visible = tt > 5;
          const u = (tt * 0.5 * bs.s + bs.ph) % 1;
          s.position.set(lerp(9, -1.5, u), -0.35 - bs.y * 0.5, 0.2 + bs.z * 2.4);
          K.setFrame(s, K.frameAt(tt, 6, 2, i));
          s.scale.set(0.9, 0.45, 1);
        });
      } else if (b === 1) {
        // ---- Ambulocetus (b2)
        const x = ambX(t), y = ambY(t);
        S.amb.visible = true;
        S.amb.position.set(x, y, 0.2);
        const onLand = t < 2.3;
        const still = t > 14.5;
        K.poseCutout(S.amb, { t, facing: 'right', walk: onLand ? { hz: 1.5, amp: 0.025 } : null, tail: { amp: still ? 0.02 : 0.1, hz: 1.1 }, bob: still ? null : { amp: 0.03, hz: 0.7 }, breathe: 0.01, head: { lift: 0.04 } });
        L.setRipple(S.rings, 0, -5.6, 0, 0.4, seg(t, 2.3, 4.2), 3.2);
        L.setRipple(S.rings, 1, ambX(t) + 0.8, 0, 0.4, seg((t * 1.2) % 3, 0, 3), 1.6 * (t > 3 && t < 14.5 ? 1 : 0));
        // a calm shoal passes by ("nhìn đàn cá bơi qua")
        S.shoal.sprites.forEach((s, i) => {
          const bs = S.shoal.base[i];
          s.visible = t > 13;
          const u = clamp((t - 13.5) / 7.5 * (0.8 + 0.3 * bs.s) + bs.dz * 0.15, 0, 1.2);
          s.position.set(lerp(18, 7, u), -0.45 - bs.y * 0.7, 0.9 + bs.z * 2.0);
          K.setFrame(s, K.frameAt(t, 6, 2, i));
          s.scale.set(0.9, 0.45, 1);
        });
      }
      if (b === 3) {
        // ---- the evolution strip (b4)
        for (let i = 0; i < 5; i++) {
          const st = ST[i];
          const k = pop2(t, st.t0);
          const C = [S.pak, S.amb, S.rod, S.bas, S.blue][i];
          C.visible = k > 0;
          const y = st.y();
          C.position.set(st.x, y + (i === 0 ? 0 : 0), 0);
          C.scale.setScalar(Math.max(0.001, k) * st.len / BASE[i]);
          K.poseCutout(C, { t, facing: st.face, walk: i === 0 ? { hz: 0.9, amp: 0.01 } : null, tail: { amp: i === 0 ? 0.05 : 0.09, hz: 0.7 }, bob: i > 0 ? { amp: 0.02, hz: 0.45 } : null, breathe: 0.012 });
          const f = S.flash[i];
          const fk = seg(t, st.t0, st.t0 + 0.5);
          f.visible = fk > 0 && fk < 1;
          f.position.set(st.x, y + 1.2 + i * 0.4, 0.5);
          f.material.opacity = 0.9 * (1 - fk);
          f.scale.setScalar(6 + 8 * fk + i * 1.5);
        }
        for (let i = 0; i < 5; i++) L.setRipple(S.rings, i, 0, 0, 0, 0);
      } else if (b >= 1) { /* ripples set above for b === 1 */ }
      return;
    }

    // ---------------- under set ----------------
    K.setCaustics(S.caustics, time, surf ? 0 : 0.45);
    K.setWaves(S.surface, time, { amp: surf ? 0.28 : 0.35, len: 16, speed: 0.7 });
    S.surface.material.color.set(surf ? '#2d7098' : '#2f6f94');
    L.setShafts(S.ushafts, time, surf ? 0 : 0.2);
    S.ushafts.position.set(0, -44 * 0.92 + 1, 0);
    L.setParticles(S.bubbles, time, { speed: 0.5, drift: [0.3, 0.2], dir: 1, centre: [0, -26, -10], amount: surf ? 0 : 1, opacity: 0.6 });
    S.buses.visible = false;
    S.busMats.forEach((m) => { m.opacity = 0; });
    if (b === 2) {
      // ---- Basilosaurus (b3) glides by; a ghost bus (12 m) hovers above it
      const x = lerp(-15, 15, sseg(t, 0.3, 19.5));
      S.bas.visible = true;
      S.bas.position.set(U + x, -8.0 + 0.35 * Math.sin(time * 0.6), 0);
      K.poseCutout(S.bas, { t, facing: 'right', tail: { amp: 0.14, hz: 0.55 }, bob: { amp: 0.015, hz: 0.35 }, breathe: 0.01, tint: '#c8ece8', light: 1.1 });
      const ba = win(t, CUE[2][2] + 0.3, 19.6, 0.9);
      S.buses.visible = ba > 0.01;
      S.busMats.forEach((m, i) => { m.opacity = i === 0 ? 0.5 * ba : 0; });
      S.buses.position.set(x - 8.25 + 6.0, -2.3, 0.4);
      S.buses.scale.set(1, 1, 1);
    } else {
      // ---- blue whale (b5)
      const sx = surf ? lerp(-8, -3, sseg(t, 9.1, 15.5)) : lerp(-24, 16, sseg(t, 0.3, 9.1));
      S.blue.visible = true;
      const wy = surf ? 0.0 : -8.0 + 0.4 * Math.sin(time * 0.5);
      S.blue.position.set(U + sx, wy, 0);
      K.poseCutout(S.blue, { t, facing: 'right', tail: { amp: 0.1, hz: 0.45 }, bob: { amp: 0.012, hz: 0.3 }, breathe: 0.008, tint: surf ? '#9fb8cc' : '#bfe6f0', light: surf ? 1.0 : 1.15 });
      // two and a half ghost buses along the whale (30 m ruler)
      const ra = win(t, CUE[4][1] + 0.2, 9.0, 0.9);
      S.buses.visible = !surf && ra > 0.01;
      S.busMats.forEach((m) => { m.opacity = 0.5 * ra; });
      S.buses.position.set(sx - 15 + 6, -1.2, 0.5);
      // calf next to the mother at the surface
      S.calf.visible = surf;
      S.calf.position.set(U + sx - 6.5, 0.0 + 0.1 * Math.sin(time * 0.9), 4.0);
      K.poseCutout(S.calf, { t: t + 1.3, facing: 'right', tail: { amp: 0.1, hz: 0.7 }, breathe: 0.01, light: 1.05 });
      // breath: white mist puffs from the blowhole, rising and fading
      S.breath.forEach((p, i) => {
        const u = ((t - 11.0) * 0.45 + i / 6) % 1;
        const on = surf && t > 11.0 && t < 14.8;
        p.visible = on;
        if (!on) return;
        const sc = lerp(1.0, 3.6, u);
        p.position.set(U + sx + 4.6 + Math.sin(i * 2.1) * 0.4 + u * 1.2, 1.4 + u * 4.4, 0.2);
        p.scale.set(sc, sc, 1);
        p.material.opacity = 0.7 * Math.sin(Math.PI * u) * 0.9;
      });
    }
  },

  render(g, b, t, S) {
    const U = UNDER[0];
    const tt = b < 0 ? 11.0 : t;
    if (b < 0) {
      g.text.era('Cá voi trở về biển', g.p(t, 0.3, 1.3), { sub: 'từ con thú đi trên cạn…' });
      K.motes(g, 'c06s02-intro', '#fff2c8', 28, 0.3);
      return;
    }
    if (b === 0) {
      g.text.era('50 triệu năm trước', g.p(t, 0.3, 1.3) * (1 - g.p(t, 6.8, 7.6)), { sub: 'bên một dòng sông ấm áp' });
      K.chip(g, 'nay là Pakistan', 1600, 190, { size: 30, alpha: win(t, 1.2, 8.0, 0.8), border: '#ffd27a', icon: '📍' });
      K.pin(g, 'Pakicetus', { x: pakX(t), y: 1.0, z: 0.3 }, 130, { alpha: win(t, CUE[0][2] + 0.1, CUE[0][3], 0.7), size: 34, border: '#ffd27a', maxY: 650 });
      // ear bone inset ("giống xương tai cá voi")
      const ea = win(t, CUE[0][3] + 0.2, 22.0, 0.8);
      if (ea > 0.01) {
        L.plate(g, 130, 190, 520, 300, ea * 0.9);
        L.earBone(g, 290, 340, 80, ea, 0.6 + 0.4 * Math.sin(t * 3));
        L.earBone(g, 500, 340, 80, ea * g.p(t, CUE[0][3] + 1.0, CUE[0][3] + 1.8), 1.0);
        K.chip(g, 'Pakicetus', 290, 440, { size: 24, alpha: ea, border: '#ffd9a0' });
        K.chip(g, 'cá voi', 500, 440, { size: 24, alpha: ea * g.p(t, CUE[0][3] + 1.0, CUE[0][3] + 1.8), border: '#7ac8ff' });
        K.chip(g, 'xương tai giống nhau!', 390, 230, { size: 28, alpha: ea, border: '#ffd27a' });
      }
      K.chip(g, 'một manh mối lớn', 960, 790, { size: 34, icon: '🔍', alpha: win(t, CUE[0][4], 22.6, 0.7), border: '#ffd27a' });
      return;
    }
    if (b === 1) {
      g.text.era('Cá voi biết đi', g.p(t, 0.3, 1.3) * (1 - g.p(t, 6.4, 7.2)), { sub: 'khoảng 49 triệu năm trước' });
      K.pin(g, 'Ambulocetus · cá voi biết đi', { x: ambX(t), y: ambY(t) + 0.6, z: 0.2 }, 170, { alpha: win(t, 0.8, 7.0, 0.7), size: 32, border: '#ffd27a', maxY: 640 });
      K.chip(g, 'dài khoảng 3 mét · thân giống cá sấu', 960, 790, { size: 30, alpha: win(t, CUE[1][1] + 0.2, CUE[1][2] - 0.3, 0.7), border: '#9ad06a' });
      K.pin(g, 'chân sau to, có màng', { x: ambX(t) - 1.0, y: ambY(t) - 0.2, z: 0.2 }, 140, { alpha: win(t, CUE[1][2] + 0.2, CUE[1][3] - 0.3, 0.7), size: 30, border: '#7ac8ff', maxY: 700 });
      if (t > CUE[1][3]) K.pin(g, 'chỉ lộ đôi mắt', { x: ambX(t) + 0.8, y: 0.25, z: 0.2 }, 120, { alpha: g.p(t, CUE[1][3] + 0.4, CUE[1][3] + 1.2), size: 32, border: '#ffd27a', icon: '👀', maxY: 700 });
      return;
    }
    if (b === 2) {
      g.text.era('Cá voi sống hẳn ở biển', g.p(t, 0.3, 1.3) * (1 - g.p(t, 4.2, 5.0)), { sub: 'khoảng 40 triệu năm trước' });
      const x = lerp(-15, 15, sseg(t, 0.3, 19.5));
      K.pin(g, 'Basilosaurus', { x: U + x + 1.5, y: -5.4, z: 0 }, 70, { alpha: win(t, CUE[2][1] + 0.1, 12.5, 0.7), size: 36, border: '#ffd27a', maxY: 640 });
      const ba = win(t, CUE[2][2] + 0.3, 19.6, 0.9);
      if (ba > 0.02) {
        const p1 = K.pinXY(g, { x: U + x - 8.25, y: -3.2, z: 0 }), p2 = K.pinXY(g, { x: U + x + 8.25, y: -3.2, z: 0 });
        if (p1 && p2 && p1.visible && p2.visible) {
          const c = g.ctx;
          c.save(); c.globalAlpha = ba; c.strokeStyle = '#ffd27a'; c.lineWidth = 4;
          c.beginPath(); c.moveTo(p1.x, p1.y - 24); c.lineTo(p2.x, p2.y - 24); c.moveTo(p1.x, p1.y - 40); c.lineTo(p1.x, p1.y - 8); c.moveTo(p2.x, p2.y - 40); c.lineTo(p2.x, p2.y - 8); c.stroke();
          c.restore();
          K.chip(g, '15–18 m', (p1.x + p2.x) / 2 + 150, Math.max(150, p1.y - 90), { size: 32, alpha: ba, border: '#ffd27a' });
          K.chip(g, 'xe buýt ~12 m', p1.x + (p2.x - p1.x) * 0.2, Math.max(150, p1.y + 40), { size: 26, alpha: ba, border: '#f2c24a', icon: '🚌' });
        }
      }
      // hind legs lens (a tiny pair of stubby legs, drawn)
      const la = win(t, CUE[2][3] + 0.2, 20.2, 0.8);
      if (la > 0.01) {
        const hp = K.pinXY(g, { x: U + x - 4.2, y: -8.8, z: 0 });
        if (hp && hp.visible) {
          const c = g.ctx, lx = clamp(hp.x - 120, 260, 1500), ly = 520;
          c.save(); c.globalAlpha = la;
          c.strokeStyle = 'rgba(255,226,168,0.8)'; c.lineWidth = 3; c.beginPath(); c.moveTo(lx + 70, ly + 70); c.lineTo(hp.x, hp.y); c.stroke();
          c.beginPath(); c.arc(lx, ly, 100, 0, TAU); c.fillStyle = 'rgba(8,24,40,0.88)'; c.fill(); c.lineWidth = 5; c.strokeStyle = '#ffd9a0'; c.stroke();
          c.fillStyle = '#9a7a98'; c.strokeStyle = '#2a1a2a'; c.lineWidth = 3;
          c.beginPath(); c.ellipse(lx - 10, ly - 20, 70, 26, 0.1, 0, TAU); c.fill(); c.stroke();
          for (const dx of [-26, 14]) { c.beginPath(); c.ellipse(lx + dx, ly + 18, 11, 26, 0.35, 0, TAU); c.fill(); c.stroke(); }
          c.restore();
          K.chip(g, 'hai chân sau bé xíu', lx, ly + 132, { size: 28, alpha: la, border: '#ffd9a0' });
        }
      }
      return;
    }
    if (b === 3) {
      g.text.era('Từ đất liền ra biển', g.p(t, 0.3, 1.3) * (1 - g.p(t, 5.0, 5.8)), { sub: 'hàng chục triệu năm' });
      // names under the stations
      ST.forEach((st, i) => {
        const p = K.pinXY(g, { x: st.x, y: st.y() + (i === 0 ? 0.6 : 0.4), z: 0 });
        const al = t < 11 ? win(t, st.t0 + 0.4, st.t0 + 2.6, 0.5) : win(t, 11, 30, 0.6);
        if (p && p.visible && al > 0.02) K.pin(g, st.name, { x: st.x, y: st.y() + (i === 0 ? 1 : 0.2) + ST[i].len / ASPECT[st.key] * 0.5, z: 0 }, 70, { alpha: al, size: t > 11 ? 26 : 30, border: i === 4 ? '#7ac8ff' : '#ffd27a', maxY: 700 });
      });
      // the nose dot: snout -> head top, one step per station
      if (t > CUE[3][1] - 0.2) {
        ST.forEach((st, i) => {
          const H = st.len / ASPECT[st.key];
          const dir = st.face === 'right' ? 1 : -1;
          const u = i / 4;
          const px = st.x + dir * st.len * (0.5 - 0.11 * u), py = st.y() + (st.ground > 0.9 ? H * 0.5 : 0) + H * (0.05 + 0.34 * u) * (st.ground > 0.9 ? 1 : 1) - (st.ground > 0.9 ? 0 : 0);
          const p = K.pinXY(g, { x: px, y: py, z: 0 });
          const al = g.p(t, CUE[3][1] + 0.1 + i * 0.3, CUE[3][1] + 0.8 + i * 0.3) * (1 - g.p(t, 14.0, 14.6));
          if (p && p.visible && al > 0.02) {
            const c = g.ctx;
            c.save(); c.globalAlpha = al; c.fillStyle = '#ffe66a'; c.strokeStyle = '#3a2a08'; c.lineWidth = 3;
            c.beginPath(); c.arc(p.x, p.y, 9, 0, TAU); c.fill(); c.stroke(); c.restore();
          }
        });
        K.chip(g, 'lỗ mũi dời dần lên đỉnh đầu', 1300, 150, { size: 28, alpha: win(t, CUE[3][1] + 0.1, 11.0, 0.7), border: '#ffe66a', icon: '•' });
      }
      K.chip(g, 'chân trước → chân chèo · đuôi → vây đuôi', 960, 780, { size: 28, alpha: win(t, 0.6, CUE[3][1] - 0.3, 0.7), border: '#7ac8ff' });
      K.chip(g, 'không vẽ đúng tỉ lệ', 1560, 810, { size: 22, alpha: g.p(t, 2, 3) * 0.8, border: 'rgba(255,255,255,0.4)', color: '#e6e0d4' });
      // wow: the hippo
      const wa = g.p(t, CUE[3][3], CUE[3][3] + 0.8);
      if (wa > 0) {
        g.text.factCard('Em có biết không?', ['Họ hàng gần nhất còn sống của cá voi là con hà mã!'], wa, { x: 1100, y: 200, w: 740, icon: '✨' });
        const ha = g.p(t, CUE[3][4], CUE[3][4] + 1.0);
        L.hippo(g, 1480, 700, 260, ha);
        K.chip(g, 'hà mã', 1480, 730, { size: 28, alpha: ha, border: '#c8a0ff' });
      }
      return;
    }
    if (b === 4) {
      g.text.era('Cá voi xanh', g.p(t, 0.3, 1.3) * (1 - g.p(t, 6.0, 6.8)), { sub: 'ngày nay · dài khoảng 30 m' });
      const surf = t >= 9.1;
      if (!surf) {
        const sx = lerp(-24, 16, sseg(t, 0.3, 9.1));
        K.pin(g, 'cá voi xanh', { x: U + sx + 4, y: -6.4, z: 0 }, 90, { alpha: win(t, 1.0, 6.0, 0.7), size: 34, border: '#7ac8ff', maxY: 650 });
        // size comparison card: blue whale vs brachiosaurus ("lớn hơn cả khủng long")
        const ca = win(t, 1.8, 6.1, 0.8);
        if (ca > 0.01) {
          const c = g.ctx;
          c.save(); c.globalAlpha = ca;
          L.plate(g, 120, 170, 620, 260, ca, '#7ac8ff');
          c.font = '700 26px "Segoe UI", system-ui, sans-serif'; c.fillStyle = '#e8f4ff'; c.textBaseline = 'middle'; c.textAlign = 'left';
          c.fillText('cá voi xanh · khoảng 30 m', 150, 208);
          c.fillStyle = '#7ac8ff'; c.fillRect(150, 228, 560, 26);
          c.fillStyle = '#e8f4ff'; c.fillText('khủng long Brachiosaurus · khoảng 22 m', 150, 290);
          c.fillStyle = '#9ad06a'; c.fillRect(150, 310, 560 * 22 / 30, 26);
          try { c.drawImage(g.img('brachio'), 580, 292, 120, 77); } catch (_) { /* image missing */ }
          c.restore();
        }
        // ruler against the buses: "hơn hai chiếc xe buýt"
        const ra = win(t, CUE[4][1] + 0.2, 9.0, 0.8);
        if (ra > 0.01) {
          const p1 = K.pinXY(g, { x: U + sx - 15, y: -1.2, z: 0 }), p2 = K.pinXY(g, { x: U + sx + 15, y: -1.2, z: 0 });
          if (p1 && p2 && p1.visible && p2.visible) {
            const c = g.ctx;
            c.save(); c.globalAlpha = ra; c.strokeStyle = '#ffd27a'; c.lineWidth = 4;
            c.beginPath(); c.moveTo(p1.x, 150); c.lineTo(p2.x, 150); c.moveTo(p1.x, 138); c.lineTo(p1.x, 162); c.moveTo(p2.x, 138); c.lineTo(p2.x, 162); c.stroke(); c.restore();
            K.chip(g, '30 m ≈ 2,5 xe buýt', (p1.x + p2.x) / 2, 200, { size: 30, alpha: ra, border: '#ffd27a', icon: '🚌' });
          }
        }
      } else {
        K.chip(g, 'thở bằng không khí', 560, 360, { size: 32, alpha: win(t, CUE[4][2] + 0.3, 14.6, 0.7), border: '#c8f0ff', icon: '💨' });
        K.chip(g, 'cho con bú sữa', 1380, 560, { size: 32, alpha: win(t, CUE[4][2] + 1.6, 15.0, 0.7), border: '#ffc0d0', icon: '🍼' });
        K.chip(g, 'cá voi không phải là cá', 960, 780, { size: 32, alpha: win(t, CUE[4][2] + 0.1, 15.0, 0.8), border: '#ffd27a' });
      }
      // dip between the underwater shot and the surface shot
      K.dip(g, win(t, 8.55, 9.65, 0.45), '#04202a');
    }
  },
};

/** Pop-in 0..1.1..1 (stop-motion 12 fps) starting at t0 (strip stations). */
function pop2(t, t0) {
  const k = seg(step(t, 12), t0, t0 + 0.45);
  if (k <= 0) return 0;
  return k < 0.6 ? lerp(0, 1.12, k / 0.6) : lerp(1.12, 1, (k - 0.6) / 0.4);
}
