/**
 * scenes/c09/_lib_a.js — chapter-9 people + props helpers for the scenes of builder "B9a"
 * (c09s01 people upgrade, c09s02 Hai Bà Trưng, c09s04 Sông Như Nguyệt), iteration 7 (2026-10-16).
 *
 * Role:      the "A+B" people rule of the user decision 2026-10-16 in one place for these three scenes:
 *            (A) CC0 Quaternius glTF characters (assets/models/quaternius-uac/) recoloured to the
 *            Văn Lang / Hán-Việt era look (brown, indigo, undyed linen), used for crowds and stock
 *            motions (idle, walk, walk-carry, pick-up, sit, cheer); (B) rounded procedural people for
 *            era-specific actions the clips lack. The shared kit js/fx3d/characters.js has no such
 *            poses, and js/** is not ours to edit, so `poseB` adds them HERE on top of
 *            K.poseCharacter: row, drum, point, raise, holdUp (two-hand pole overhead), carryPole
 *            (shoulder pole with baskets), plant (transplanting rice), pound (pestle), fire (seated by a
 *            fire, looking up). Also: small prop builders (pestle, drumstick, oar, banner, baskets,
 *            shoulder pole, plough handle), a rounded water buffalo and a rounded elephant with a howdah,
 *            a thatched stilt house, an earth-and-fence bank builder and the shadow-blob placement helper.
 * Inputs:    T (three host, js/core/three3d.js); the kit `../../js/fx3d/index.js`; plain numbers.
 *            The glTF models are parsed at the TOP LEVEL of this module (top-level await of
 *            K.preloadCharacters): every scene that imports it waits for them, and a model that fails
 *            falls back to the rounded person (M.<key> === null; `modelsMissing()` tells the scene).
 * Outputs:   exports `M`, `A`, `B`, `poseB`, prop/animal builders, colour tables. Builders run in init3d
 *            only and return THREE Groups (not added to the scene); the per-frame helpers (poseB,
 *            poseBuffalo, poseElephant, setBanner, setBlob) are PURE in their arguments.
 * Invariants: no Math.random / Date / performance.now in per-frame code; builders use T.rng(seed) only;
 *            every pose helper resets every joint it touches (it first calls K.poseCharacter 'stand' or
 *            the base pose, which resets all round joints / re-applies the glTF clip from t). People
 *            hold tools only — poles, oars, baskets, pestles, drumsticks, banners — never weapons
 *            (AGENTS rules 14, 42). Heights: adults 1.52-1.72 m, children 1.1-1.2 m.
 * Failure:   missing model -> rounded fallback (same API); poseB on a glTF with a round-only pose
 *            stands the character (idle clip).
 */
import * as K from '../../js/fx3d/index.js';

const { TAU, lerp, clamp, step } = K;

// ---------------------------------------------------------------------------------------
// models (top-level await: init3d is synchronous)
// ---------------------------------------------------------------------------------------
const MODEL_DIR = 'assets/models/quaternius-uac/';
export const M = await K.preloadCharacters({
  robe: MODEL_DIR + 'Kimono_Male.glb',
  worker: MODEL_DIR + 'Worker_Male.glb',
  man: MODEL_DIR + 'Casual_Male.glb',
  woman: MODEL_DIR + 'Casual2_Female.glb',
});
/** true when at least one glTF model failed to load (the scene may show a chip in ?check mode). */
export const modelsMissing = () => Object.values(M).some((e) => !e);

// ---------------------------------------------------------------------------------------
// colours: Văn Lang / Hán-Việt era (brown, indigo, undyed linen, ochre), warm skin tones
// ---------------------------------------------------------------------------------------
export const SKIN = ['#b57e55', '#a56f48', '#c08a60', '#9a6340'];
export const COL = {
  linen: '#d8ccaa', linen2: '#c4b48e', brown: '#7a5a3a', brown2: '#5e4430', indigo: '#2e3f66', indigo2: '#3c4e78',
  ochre: '#c8902a', gold: '#d8a838', rice: '#e8dcc0', black: '#16110c', hair: '#1a120c', clay: '#8a5a3c',
};
const LOOKS = {
  woman: [
    { Shirt: '#6a4a32', Pants: '#2e3f66', Belt: '#c8902a', Hair: '#14100c' },
    { Shirt: '#8a7a56', Pants: '#3a2a24', Belt: '#5e4430', Hair: '#1a120c' },
    { Shirt: '#2e3f66', Pants: '#5e4430', Belt: '#d8ccaa', Hair: '#14100c' },
    { Shirt: '#a8946a', Pants: '#2a3350', Belt: '#7a5a3a', Hair: '#1a120c' },
  ],
  man: [
    { Shirt: '#8a6a44', Pants: '#3a2a20', Belt: '#c8902a', Hair: '#14100c' },
    { Shirt: '#2e3f66', Pants: '#6a5a40', Belt: '#5e4430', Hair: '#1a120c' },
    { Shirt: '#c4b48e', Pants: '#4a3a2a', Belt: '#7a5a3a', Hair: '#14100c' },
  ],
  worker: [
    { Shirt: '#c4b48e', Vest: '#7a5a3a', Pants: '#3a2a20' },
    { Shirt: '#8a6a44', Vest: '#2e3f66', Pants: '#4a3a2a' },
    { Shirt: '#d8ccaa', Vest: '#5e4430', Pants: '#2a3350' },
  ],
  robe: [
    { Clothes: '#c8902a', Band: '#5e3a1a' },
    { Clothes: '#7a5a3a', Band: '#c8902a' },
    { Clothes: '#2e3f66', Band: '#d8a838' },
  ],
};
const FALLBACK = {
  woman: { kilt: null, robe: '#6a4a32', hair: '#14100c' },
  man: { kilt: '#8a6a44', top: '#8a6a44' },
  worker: { kilt: '#c4b48e', top: '#c4b48e' },
  robe: { robe: '#c8902a' },
};

/**
 * A: recoloured glTF character. model 'woman'|'man'|'worker'|'robe'; i picks the look and skin tone;
 * o.height (m, default 1.62 / 1.5 for women), o.skin, o.colors (extra material overrides).
 */
export function A(T, model, i = 0, o = {}) {
  const looks = LOOKS[model];
  const L = looks[i % looks.length];
  const skin = o.skin || SKIN[(i + (model === 'woman' ? 1 : 0)) % SKIN.length];
  const h = o.height ?? (model === 'woman' ? 1.52 : 1.62) - 0.03 * (i % 3);
  return K.gltfCharacter(T, M[model], {
    height: h, colors: { ...L, Skin: skin, ...(o.colors || {}) }, hide: ['Hat'],
    fallback: { skin, ...FALLBACK[model] },
  });
}

/** B: rounded person with era defaults (loincloth/robe, head cloth optional). */
export function B(T, o = {}) {
  return K.makeRoundPerson(T, { height: 1.62, skin: SKIN[0], kilt: COL.linen, ...o });
}
/** Heroes: robe + head cloth + gold band (no authentic likeness, so a generic face and clothes). */
export function hero(T, o = {}) {
  return B(T, { height: 1.62, robe: COL.brown, top: COL.brown, wrap: '#16110c', band: COL.gold, belt: COL.ochre, ...o });
}

// ---------------------------------------------------------------------------------------
// extra poses for rounded people (pure; reset first through K.poseCharacter)
// ---------------------------------------------------------------------------------------
const sin = Math.sin, cos = Math.cos;
const armSet = (R, fwd, out, elbow, side) => { R.sh.rotation.set(-fwd, 0, side * out); R.el.rotation.set(-elbow, 0, 0); };
const legSet = (Lg, fwd, knee) => { Lg.hip.rotation.set(-fwd, 0, 0); Lg.knee.rotation.set(Math.max(0, knee), 0, 0); };
const frac = (x) => ((x % 1) + 1) % 1;

const EXTRA = {
  // seated on a thwart, both hands on one oar, stroke from t (o.speed strokes per second, o.seat m)
  row: { base: 'stand', fn(C, J, t, o) {
    const c = frac(t * (o.speed ?? 0.45) + (o.phase || 0));
    const reach = c < 0.45 ? K.sseg(c, 0, 0.45) : 1 - K.sseg(c, 0.45, 1);         // 0 = pulled, 1 = reached
    J.hips.position.y = (o.seat ?? 0.3) + J.P.legR * J.s;
    legSet(J.legs[0], 1.3, 1.0); legSet(J.legs[1], 1.3, 1.0);
    J.waist.rotation.x = lerp(-0.3, 0.32, reach);
    J.head.rotation.x = lerp(0.1, -0.1, reach);
    armSet(J.arms[0], lerp(0.55, 1.3, reach), 0.12, lerp(1.2, 0.2, reach), -1);
    armSet(J.arms[1], lerp(0.55, 1.3, reach), 0.12, lerp(1.2, 0.2, reach), 1);
  } },
  // standing, striking a drum in front (stick props on the hands): alternate strokes
  drum: { base: 'stand', fn(C, J, t, o) {
    const ph = (t * (o.speed ?? 1.2) + (o.phase || 0)) * TAU;
    const a = 0.5 + 0.5 * sin(ph), b = 0.5 + 0.5 * sin(ph + Math.PI);
    J.waist.rotation.x = 0.1 + 0.05 * sin(ph * 2);
    armSet(J.arms[0], lerp(0.95, 1.7, a), 0.12, lerp(0.35, 1.05, a), -1);
    armSet(J.arms[1], lerp(0.95, 1.7, b), 0.12, lerp(0.35, 1.05, b), 1);
    legSet(J.legs[0], 0.12, 0.1); legSet(J.legs[1], -0.08, 0.1);
  } },
  // right arm forward, pointing; left hand on the hip (o.reach 0..1 how far the arm is out)
  point: { base: 'stand', fn(C, J, t, o) {
    const k = o.reach ?? 1;
    armSet(J.arms[1], lerp(0.1, 1.5, k), lerp(0.1, 0.18, k), lerp(0.12, 0.08, k), 1);
    armSet(J.arms[0], 0.18, 0.55, 1.05, -1);
    J.head.rotation.y = 0.1 * sin(t * 0.7) - 0.12 * k;
    J.waist.rotation.y = -0.12 * k;
  } },
  // both hands up, open (cheering, calling out)
  raise: { base: 'stand', fn(C, J, t, o) {
    const w = 0.12 * sin((t * 4.2 + (o.phase || 0)) * 1.0);
    armSet(J.arms[0], 2.75 + w, 0.45, 0.2, -1);
    armSet(J.arms[1], 2.75 - w, 0.45, 0.2, 1);
    J.head.rotation.x = -0.15;
    J.hips.position.y += 0.012 * s1(t * 5 + (o.phase || 0));
  } },
  // walking while holding a pole overhead with both hands (two carriers of a crucible pole)
  holdUp: { base: 'walk', fn(C, J, t, o) {
    armSet(J.arms[0], o.up ?? 2.55, 0.16, 0.55, -1);
    armSet(J.arms[1], o.up ?? 2.55, 0.16, 0.55, 1);
    J.head.rotation.x = -0.2;
  } },
  // shoulder pole across the shoulders (use shoulderPole()), one hand up on it, one steadying; slow walk
  carryPole: { base: 'walk', fn(C, J, t, o) {
    const ph = (t * (o.speed ?? 1) + (o.phase || 0)) * TAU;
    armSet(J.arms[1], 1.35, 1.25, 1.5, 1);
    armSet(J.arms[0], 1.25, 1.1, 1.65, -1);
    J.waist.rotation.z = 0.05 * sin(ph * 2);
    J.waist.rotation.x = 0.06;
  } },
  // bent over a rice paddy, dipping a hand in the water to plant seedlings
  plant: { base: 'stand', fn(C, J, t, o) {
    const ph = (t * (o.speed ?? 0.8) + (o.phase || 0)) * TAU;
    const dip = 0.5 + 0.5 * sin(ph);
    J.hips.position.y -= 0.07 * J.s;
    legSet(J.legs[0], 0.45, 0.55); legSet(J.legs[1], -0.1, 0.25);
    J.waist.rotation.x = 1.05 + 0.08 * sin(ph);
    J.head.rotation.x = -0.65;
    armSet(J.arms[1], lerp(0.05, 0.75, dip), 0.1, lerp(0.15, 0.55, dip), 1);
    armSet(J.arms[0], 0.2, 0.1, 0.3, -1);
  } },
  // two hands on a pestle (prop on handR), up and down
  pound: { base: 'stand', fn(C, J, t, o) {
    const c = frac(t * (o.speed ?? 0.9) + (o.phase || 0));
    const v = 0.5 + 0.5 * sin(c * TAU - Math.PI / 2);
    legSet(J.legs[0], 0.14, 0.1); legSet(J.legs[1], -0.1, 0.1);
    J.waist.rotation.x = lerp(0.3, 0.02, v);
    J.head.rotation.x = -lerp(0.2, 0, v);
    armSet(J.arms[0], lerp(1.45, 2.4, v), 0.14, lerp(0.7, 0.2, v), -1);
    armSet(J.arms[1], lerp(1.45, 2.4, v), 0.14, lerp(0.7, 0.2, v), 1);
  } },
  // seated beside a fire, forearms on the knees, head tipped up (o.look 0..1)
  fire: { base: 'sit', fn(C, J, t, o) {
    armSet(J.arms[0], 0.95, 0.05, 1.0, -1);
    armSet(J.arms[1], 0.95, 0.05, 1.0, 1);
    J.head.rotation.x = -0.12 - 0.35 * (o.look ?? 0);
    J.head.rotation.y = 0.15 * sin(t * 0.5);
  } },
};
const s1 = (x) => Math.abs(sin(x));

/** Pose any character: extra rounded poses here, everything else through the kit. Pure. */
export function poseB(C, pose, t, o = {}) {
  const E = EXTRA[pose];
  if (!E) { K.poseCharacter(C, pose, t, o); return; }
  K.poseCharacter(C, E.base, t, o);
  if (C.userData.kind === 'round') E.fn(C, C.userData.J, t, o);
}

// ---------------------------------------------------------------------------------------
// shadow blobs and placement
// ---------------------------------------------------------------------------------------
/** Soft contact blob under a character (add it to the same parent; set with setBlob). */
export function blobFor(T, parent, r = 0.4, a = 0.38) {
  const b = K.shadowBlob(T, r, a);
  parent.add(b);
  return b;
}
/** Place a character and its blob on the ground at (x, y, z) facing ry. */
export function put(C, blob, x, y, z, ry = 0) {
  C.position.set(x, y, z);
  C.rotation.set(0, ry, 0);
  if (blob) blob.position.set(x, y + 0.02, z);
}

// ---------------------------------------------------------------------------------------
// hand and shoulder props (hand frame: -y runs along the forearm beyond the fist, +z forward)
// ---------------------------------------------------------------------------------------
const cyl = (T, r0, r1, len, color, seg = 6, o = {}) => {
  const m = new T.THREE.Mesh(T.track(new T.THREE.CylinderGeometry(r0, r1, len, seg)), K.mat(T, color, { flat: false, ...o }));
  m.castShadow = true;
  return m;
};

/** Pestle held in both hands: axis along the hand's y, centred on the fist. */
export function pestle(T) {
  const g = new T.THREE.Group();
  const p = cyl(T, 0.03, 0.045, 1.0, '#8a6238', 8);
  p.position.y = -0.1;
  g.add(p);
  return g;
}
/** Short drumstick along the forearm. */
export function stick(T, len = 0.4) {
  const g = new T.THREE.Group();
  const p = cyl(T, 0.012, 0.018, len, '#7a5230', 5);
  p.position.y = -len / 2 + 0.06;
  g.add(p);
  return g;
}
/** Walking staff, short blunt and crooked is NOT needed here: a plain carried pole stays vertical in the hand. */
export function pole(T, len = 1.8, color = '#7a5230') {
  const g = new T.THREE.Group();
  const p = cyl(T, 0.02, 0.026, len, color, 5);
  p.position.y = -len / 2 + 0.2;
  g.add(p);
  return g;
}
/** Woven basket: tapered cylinder with an optional heap of earth / rice. */
export function basket(T, o = {}) {
  const g = new T.THREE.Group();
  const r = o.r ?? 0.22, h = o.h ?? 0.2;
  const b = cyl(T, r, r * 0.72, h, o.color || '#9a7a44', 10, { side: T.THREE.DoubleSide });
  b.position.y = h / 2;
  g.add(b);
  if (o.fill) {
    const f = new T.THREE.Mesh(T.track(new T.THREE.SphereGeometry(r * 0.95, 10, 6, 0, TAU, 0, Math.PI / 2)), K.mat(T, o.fill, { flat: false }));
    f.scale.y = 0.55; f.position.y = h * 0.92;
    g.add(f);
  }
  return g;
}
/**
 * Shoulder pole across a round person's shoulders (child of the waist joint) with a basket at each
 * end on cords. o.len (m), o.fill (earth colour), o.low (0..1 how far the baskets hang). Returns the
 * Group; userData.baskets = the two basket groups (their y can be bobbed per frame).
 */
export function shoulderPole(T, C, o = {}) {
  const J = C.userData.J, len = o.len ?? 1.5;
  const g = new T.THREE.Group();
  g.position.set(0, (J.P.torso + 0.01) * J.s, -0.012 * J.s);
  const p = cyl(T, 0.02, 0.02, len, '#6a4a2a', 5);
  p.rotation.z = Math.PI / 2;
  g.add(p);
  const baskets = [];
  for (const sx of [-1, 1]) {
    const x = sx * (len / 2 - 0.1);
    const cord = cyl(T, 0.006, 0.006, 0.5, '#b89a64', 3);
    cord.position.set(x, -0.25, 0);
    const bk = basket(T, { r: 0.2, h: 0.17, fill: o.fill || null });
    bk.position.set(x, -0.62, 0);
    g.add(cord, bk);
    baskets.push(bk);
  }
  g.userData.baskets = baskets;
  J.waist.add(g);
  return g;
}
/**
 * Free-standing banner: pole + stepped cloth wave (kit pennantGeos). Returns Group; userData.cloth is
 * the cloth mesh. setBanner(b, t, phase) swaps the 3-frame wave (6 fps).
 */
const penCache = new WeakMap();
export function banner(T, o = {}) {
  const { THREE } = T;
  let P = penCache.get(T);
  if (!P) {
    P = {
      geos: K.pennantGeos(T, o.w ?? 1.5, o.h2 ?? 0.75),
      ochre: K.mat(T, '#ffffff', { map: T.canvasTexture(64, 40, (c) => K.pennantTex(c, 64, 40)), side: THREE.DoubleSide, flat: false, emissive: '#6a4a14' }),
      grey: K.mat(T, '#8a96a6', { side: THREE.DoubleSide, flat: false, emissive: '#2a3240' }),
    };
    penCache.set(T, P);
  }
  const g = new THREE.Group();
  const h = o.h ?? 2.2;
  const pl = cyl(T, 0.035, 0.045, h, '#7a5230', 6);
  pl.position.y = h / 2;
  const cloth = new THREE.Mesh(P.geos[0], o.grey ? P.grey : P.ochre);
  cloth.position.set(0.02, h - 0.3, 0);
  cloth.castShadow = true;
  g.add(pl, cloth);
  g.userData = { cloth, geos: P.geos, h };
  return g;
}
export function setBanner(b, t, phase = 0) {
  const U = b.userData;
  U.cloth.geometry = U.geos[(((Math.floor(step(t, 6) * 6) + phase) % 3) + 3) % 3];
}
/** Oar: shaft + blade, origin at the inboard end (the loom), pointing +x. */
export function oar(T, len = 2.4) {
  const g = new T.THREE.Group();
  const s = cyl(T, 0.02, 0.025, len, '#8a6238', 5);
  s.rotation.z = Math.PI / 2; s.position.x = len / 2;
  const bl = new T.THREE.Mesh(T.track(new T.THREE.BoxGeometry(0.5, 0.025, 0.14)), K.mat(T, '#9a7444', { flat: false }));
  bl.position.x = len - 0.2;
  g.add(s, bl);
  return g;
}

// ---------------------------------------------------------------------------------------
// animals (rounded; animation pure in t)
// ---------------------------------------------------------------------------------------
/** Rounded water buffalo, body along +x (head at +x), feet at y = 0. userData.legs = 4 hip pivots. */
export function buffalo3d(T, o = {}) {
  const { THREE } = T;
  const hide = K.mat(T, o.color || '#3a342e', { flat: false, rough: 0.9 });
  const dark = K.mat(T, '#2a2622', { flat: false, rough: 0.9 });
  const horn = K.mat(T, '#d8ccb0', { flat: false, rough: 0.6 });
  const g = new THREE.Group();
  const sph = T.track(new THREE.SphereGeometry(1, 16, 12));
  const mk = (geo, m, x, y, z, sx, sy, sz) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.scale.set(sx, sy, sz); me.castShadow = true; g.add(me); return me; };
  mk(sph, hide, 0, 1.12, 0, 1.2, 0.62, 0.55);                 // barrel
  mk(sph, hide, 0.55, 1.28, 0, 0.7, 0.55, 0.52);              // shoulders / hump
  mk(sph, hide, 1.28, 1.12, 0, 0.45, 0.32, 0.3);              // neck
  const head = new THREE.Group(); head.position.set(1.55, 1.02, 0); g.add(head);
  const hm = new THREE.Mesh(sph, dark); hm.scale.set(0.38, 0.26, 0.24); hm.rotation.z = -0.35; hm.castShadow = true; head.add(hm);
  const muzzle = new THREE.Mesh(sph, dark); muzzle.scale.set(0.2, 0.17, 0.2); muzzle.position.set(0.3, -0.16, 0); head.add(muzzle);
  for (const sz of [-1, 1]) {   // swept-back horns (arc starts at the side of the skull, curls back) + ears + eyes
    const R = 0.3;
    const hn = new THREE.Mesh(T.track(new THREE.TorusGeometry(R, 0.035, 6, 14, Math.PI * 0.8)), horn);
    hn.position.set(-R, 0.17, sz * 0.16); hn.rotation.x = sz * Math.PI / 2; head.add(hn);
    const ear = new THREE.Mesh(sph, dark); ear.scale.set(0.12, 0.05, 0.1); ear.position.set(-0.12, 0.14, sz * 0.3); head.add(ear);
    const eye = new THREE.Mesh(sph, K.mat(T, '#0c0a08', { flat: false })); eye.scale.setScalar(0.03); eye.position.set(0.12, 0.08, sz * 0.19); head.add(eye);
  }
  const legs = [];
  for (const [lx, lz] of [[-0.78, -0.3], [-0.78, 0.3], [0.78, -0.3], [0.78, 0.3]]) {
    const hip = new THREE.Group(); hip.position.set(lx, 0.74, lz); g.add(hip);
    const lg = new THREE.Mesh(T.track(new THREE.CapsuleGeometry(0.1, 0.5, 4, 8)), dark);
    lg.position.y = -0.39; lg.castShadow = true; hip.add(lg);
    legs.push(hip);
  }
  const tail = new THREE.Mesh(T.track(new THREE.CapsuleGeometry(0.03, 0.55, 3, 6)), dark);
  tail.position.set(-1.28, 0.95, 0); tail.rotation.z = 0.35; g.add(tail);
  g.userData = { legs, head, tail };
  return g;
}
/** Stop-motion plod: gait phase from step(t, 12); walking true/false. Pure. */
export function poseBuffalo(Bf, t, walking = true) {
  const U = Bf.userData, st = step(t, 12);
  const ph = st * 0.45 * TAU;
  U.legs.forEach((lg, i) => { lg.rotation.z = walking ? 0.3 * sin(ph + (i === 0 || i === 3 ? 0 : Math.PI)) : 0; });
  U.head.rotation.z = walking ? 0.06 * sin(ph * 0.5) : 0;
  U.tail.rotation.x = 0.25 * sin(st * 3.1);
}

/**
 * Rounded Asian elephant, trunk toward +x, feet at y = 0, optional howdah (wooden seat box with an
 * ochre cloth). userData: legs[4], trunk, ear[2], seat (Object3D at the howdah floor: put riders in
 * it, feet down), seatY (height of the floor in metres).
 */
export function elephant3d(T, o = {}) {
  const { THREE } = T;
  const hide = K.mat(T, o.color || '#7a746c', { flat: false, rough: 0.95 });
  const dark = K.mat(T, '#5e5852', { flat: false, rough: 0.95 });
  const tusk = K.mat(T, '#e8e0cc', { flat: false, rough: 0.5 });
  const g = new THREE.Group();
  const sph = T.track(new THREE.SphereGeometry(1, 18, 14));
  const mk = (geo, m, par, x, y, z, sx, sy, sz) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.scale.set(sx, sy, sz); me.castShadow = true; par.add(me); return me; };
  const S = o.scale ?? 1;
  const body = new THREE.Group(); g.add(body);
  mk(sph, hide, body, 0, 1.9, 0, 1.75, 1.15, 1.0);
  mk(sph, hide, body, 1.4, 2.25, 0, 0.9, 0.95, 0.8);
  const head = new THREE.Group(); head.position.set(2.1, 2.3, 0); body.add(head);
  mk(sph, hide, head, 0, 0, 0, 0.8, 0.85, 0.7);
  for (const sz of [-1, 1]) {
    const ear = mk(sph, dark, head, -0.25, 0.1, sz * 0.62, 0.1, 0.55, 0.5);
    ear.rotation.y = sz * 0.2;
    const tk = new THREE.Mesh(T.track(new THREE.ConeGeometry(0.07, 0.8, 8)), tusk); tk.position.set(0.55, -0.45, sz * 0.32); tk.rotation.z = -1.0; tk.castShadow = true; head.add(tk);
    mk(sph, K.mat(T, '#0c0a08', { flat: false }), head, 0.55, 0.22, sz * 0.4, 0.05, 0.05, 0.05);
  }
  // trunk: 4 stacked capsules that curl a little; animated by poseElephant
  const trunk = new THREE.Group(); trunk.position.set(0.7, -0.2, 0); head.add(trunk);
  const segs = [];
  let parent = trunk;
  for (let i = 0; i < 4; i++) {
    const sg = new THREE.Group();
    if (i > 0) sg.position.y = -0.42;
    const m = new THREE.Mesh(T.track(new THREE.CapsuleGeometry(0.2 - i * 0.03, 0.4, 4, 8)), hide);
    m.position.y = -0.2; m.castShadow = true; sg.add(m);
    parent.add(sg); segs.push(sg); parent = sg;
  }
  const tail = new THREE.Mesh(T.track(new THREE.CapsuleGeometry(0.04, 0.7, 3, 6)), dark);
  tail.position.set(-1.7, 1.7, 0); tail.rotation.z = 0.25; body.add(tail);
  const legs = [];
  for (const [lx, lz] of [[-1.0, -0.5], [-1.0, 0.5], [1.0, -0.5], [1.0, 0.5]]) {
    const hip = new THREE.Group(); hip.position.set(lx, 1.45, lz); g.add(hip);
    const lg = new THREE.Mesh(T.track(new THREE.CapsuleGeometry(0.27, 0.95, 4, 10)), hide);
    lg.position.y = -0.7; lg.castShadow = true; hip.add(lg);
    legs.push(hip);
  }
  // howdah on the back: floor + 3 low rails + cloth canopy edge
  const seat = new THREE.Group(); seat.position.set(-0.1, 3.05, 0); body.add(seat);
  if (o.howdah !== false) {
    const wood = K.mat(T, '#7a5230', { flat: false });
    const cloth = K.mat(T, '#c8902a', { flat: false, side: THREE.DoubleSide });
    const floor = new THREE.Mesh(T.track(new THREE.BoxGeometry(1.5, 0.12, 1.2)), wood); floor.position.y = 0.0; floor.castShadow = true; seat.add(floor);
    for (const [px, pz, w, d] of [[0, -0.6, 1.5, 0.06], [0, 0.6, 1.5, 0.06], [-0.72, 0, 0.06, 1.2]]) {
      const r = new THREE.Mesh(T.track(new THREE.BoxGeometry(w, 0.28, d)), wood); r.position.set(px, 0.2, pz); seat.add(r);
    }
    const drape = new THREE.Mesh(T.track(new THREE.PlaneGeometry(2.0, 0.9)), cloth); drape.position.set(0, -0.55, 0.0);
    // saddle cloth hanging on both flanks
    for (const sz of [-1, 1]) { const d2 = drape.clone(); d2.position.set(0, -0.62, sz * 0.97); d2.rotation.y = 0; d2.scale.set(1, 1, 1); seat.add(d2); }
  }
  g.scale.setScalar(S);
  g.userData = { legs, segs, head, tail, seat, seatY: 3.05 * S + 0.06 };
  return g;
}
/** Elephant gait (pure): stepped 12 fps; trunk swing + ear flap. walking false = standing. */
export function poseElephant(E, t, speed = 1, walking = true) {
  const U = E.userData, st = step(t, 12);
  const ph = st * speed * 0.5 * TAU;
  U.legs.forEach((lg, i) => { lg.rotation.z = walking ? 0.28 * sin(ph + (i === 0 || i === 3 ? 0 : Math.PI)) : 0; });
  U.segs.forEach((s, i) => { s.rotation.z = (walking ? 0.2 : 0.08) * sin(ph * 0.5 - i * 0.7) + 0.22; });
  U.head.rotation.z = walking ? 0.03 * sin(ph) : 0;
  U.tail.rotation.x = 0.3 * sin(st * 2.4);
}

// ---------------------------------------------------------------------------------------
// thatched stilt house (Đông Sơn look) and bank/fence pieces
// ---------------------------------------------------------------------------------------
/** Stilt house with the curled "boat" roof, door side +z; veranda deck optional. */
export function stiltHouse(T, o = {}) {
  const w = o.w ?? 4.2, d = o.d ?? 2.8, st = o.stilts ?? 1.5;
  const g = K.house(T, { w, d, h: o.h ?? 1.3, roof: 'saddle', stilts: st, wall: o.wall || '#7a5a34', roofColor: o.roof || '#8a7042', door: false });
  if (o.veranda !== false) {
    const dk = new T.THREE.Mesh(T.track(new T.THREE.BoxGeometry(w * 0.7, 0.1, 1.2)), K.mat(T, '#5a4026'));
    dk.position.set(0, st + 0.02, d / 2 + 0.6); dk.receiveShadow = true; g.add(dk);
    g.userData.deck = dk; g.userData.deckY = st + 0.07; g.userData.deckZ = d / 2 + 0.6;
  }
  return g;
}

/**
 * Many stilt houses as FOUR InstancedMeshes (posts, floors, walls, curled roofs), the c09s01 recipe.
 * list = [[x, z, rotY, scale], ...]; hf(x, z) = ground height. Returns Group (add it yourself).
 */
export function stiltVillage(T, list, hf, o = {}) {
  const { THREE } = T;
  const g = new THREE.Group();
  const n = list.length;
  const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.12, 2, 5), K.mat(T, '#3a2a1a'), n * 6);
  const floors = new THREE.InstancedMesh(new THREE.BoxGeometry(4.2, 0.22, 2.8), K.mat(T, '#5a4026'), n);
  const walls = new THREE.InstancedMesh(new THREE.BoxGeometry(3.6, 1.2, 2.2), K.mat(T, o.wall || '#7a5a34'), n);
  const roofs = new THREE.InstancedMesh(K.saddleRoof(T, 4.4, 3.4, 1.7, 0.9), K.mat(T, o.roof || '#8a7042', { side: THREE.DoubleSide }), n);
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  list.forEach(([x, z, r, sc = 1], i) => {
    const y0 = hf(x, z);
    q4.setFromAxisAngle(up, r);
    s3.set(sc, sc, sc);
    let k = 0;
    for (const [px, pz] of [[-1.8, -1.1], [0, -1.1], [1.8, -1.1], [-1.8, 1.1], [0, 1.1], [1.8, 1.1]]) {
      v3.set(px * sc, 1 * sc, pz * sc).applyQuaternion(q4).add(new THREE.Vector3(x, y0, z));
      m4.compose(v3, q4, s3); posts.setMatrixAt(i * 6 + k++, m4);
    }
    v3.set(x, y0 + 2 * sc, z); m4.compose(v3, q4, s3); floors.setMatrixAt(i, m4);
    v3.set(x, y0 + 2.7 * sc, z); m4.compose(v3, q4, s3); walls.setMatrixAt(i, m4);
    v3.set(x, y0 + 3.2 * sc, z); m4.compose(v3, q4, s3); roofs.setMatrixAt(i, m4);
  });
  for (const m of [posts, floors, walls, roofs]) { m.castShadow = true; m.receiveShadow = true; g.add(m); }
  return g;
}

/** Plain wooden boat (bow +x, deck y = 0) with two thwarts; no people (add them as children). */
export function boat3d(T, o = {}) {
  const { THREE } = T;
  const L = o.length ?? 4.6, Bm = o.beam ?? 1.1;
  const g = new THREE.Group();
  const hull = new THREE.Mesh(K.hullGeo(T, L, Bm, o.depth ?? 0.4, 0.3), K.mat(T, o.color || '#7a5c38', { emissive: '#1a1208' }));
  hull.castShadow = true;
  g.add(hull);
  for (const x of [-L * 0.2, L * 0.15]) {
    const th = new THREE.Mesh(T.track(new THREE.BoxGeometry(0.3, 0.05, Bm * 0.8)), K.mat(T, '#5a4026'));
    th.position.set(x, 0.18, 0);
    g.add(th);
  }
  g.userData = { hull, length: L };
  return g;
}

/** Small bronze drum (lathe) on a four-legged wooden stand; the stand top is at y = standH. */
export function drumOnStand(T, o = {}) {
  const { THREE } = T;
  const R = o.r ?? 0.5, H = R * 1.55, standH = o.standH ?? 0.7;
  const g = new THREE.Group();
  const prof = [[0.98, 0], [0.86, 0.22], [0.8, 0.5], [0.81, 0.92], [0.94, 1.14], [0.99, 1.3], [0.97, 1.5], [1.02, 1.6]];
  const pts = prof.map(([r, y]) => new THREE.Vector2(r * R, (y / 1.6) * H));
  const bronze = new THREE.MeshStandardMaterial({ color: '#b88a44', metalness: 0.55, roughness: 0.42, emissive: '#2a1a08' });
  T.track(bronze);
  const body = new THREE.Mesh(T.track(new THREE.LatheGeometry(pts, 28)), bronze);
  body.position.y = standH; body.castShadow = true;
  const top = new THREE.Mesh(T.track(new THREE.CircleGeometry(R * 1.02, 28)), new THREE.MeshStandardMaterial({
    map: T.canvasTexture(256, 256, (c) => {
      c.fillStyle = '#b88a44'; c.fillRect(0, 0, 256, 256);
      c.strokeStyle = '#5a3a14'; c.lineWidth = 3;
      for (const r of [0.2, 0.45, 0.7, 0.92]) { c.beginPath(); c.arc(128, 128, r * 124, 0, TAU); c.stroke(); }
      c.fillStyle = '#e8c27a'; c.beginPath();
      for (let i = 0; i < 28; i++) { const a = (i / 28) * TAU; const r = (i % 2 ? 0.07 : 0.22) * 124; c.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); }
      c.closePath(); c.fill(); c.stroke();
    }), metalness: 0.3, roughness: 0.5 }));
  top.rotation.x = -Math.PI / 2; top.position.y = standH + H + 0.003;
  const wood = K.mat(T, '#6a4a2a', { flat: false });
  g.add(body, top);
  for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const lg = new THREE.Mesh(T.track(new THREE.CylinderGeometry(0.04, 0.05, standH, 5)), wood);
    lg.position.set(lx * R * 0.85, standH / 2, lz * R * 0.85); lg.castShadow = true; g.add(lg);
  }
  g.userData = { topY: standH + H, R };
  return g;
}
