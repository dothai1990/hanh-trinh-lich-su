/**
 * scenes/c10/_lib_a.js — chapter-10 people for the three.js scenes c10s01..s05 ("A+B" people rule,
 * AGENTS rule 43; conversion of 2026-10-26).
 *
 * Role:      the people of chapter 10 in one place: (A) CC0 Quaternius glTF characters recoloured per role
 *            (Silk Road traders in robes, medieval folk, 1492 islanders, mill workers, modern visitors) for
 *            crowds and stock motions (idle, walk, cheer, pick-up); (B) rounded procedural people for the
 *            era-specific actions the clips lack, with the extra poses added HERE on top of K.poseCharacter
 *            (stir, hammer, spin, point, pointUp, speak, trumpet, hop, ride, talk); a rounded armoured knight (padding, mail, plate, helmet pieces that pop on one by
 *            one); an instanced FAR crowd (>= ~20 m from every camera) and small hand props (ladle,
 *            hammer, trumpet, basket). Nothing here draws boxy or flat people (no K.personSprite).
 *            People hold tools and musical instruments only, never weapons (AGENTS rules 14, 42): the
 *            tournament lance is a scene prop and is never attached to a hand here.
 * Inputs:    T (three host); the kit `../../js/fx3d/index.js`; metres; scene time t (seconds).
 *            The glTF models are parsed at the TOP LEVEL of this module (top-level await of
 *            K.preloadCharacters, cached per URL): every scene that imports it waits for them; a model that
 *            fails falls back to a rounded person (M.<key> === null; `modelsMissing()` tells the scene).
 * Outputs:   `M`, `A`, `B`, `knight`, `poseB`, `crowd`/`setCrowd`, `blobFor`/`put`, prop builders.
 *            Builders run in init3d only and return THREE Groups (not added to the scene); the per-frame
 *            helpers (poseB, popKnight, setCrowd) are PURE in their arguments.
 * Invariants: no Math.random / Date / performance.now in per-frame code (builders use T.rng); every pose
 *            resets every joint it touches (it first calls K.poseCharacter, which resets all round joints
 *            and re-applies the glTF clip from t); characters face +z at rotation.y = 0.
 * Failure:   missing model -> rounded fallback (same API); poseB with a round-only pose on a glTF uses
 *            the nearest stock clip (idle / walk / wave / carry / pick-up).
 */
import * as K from '../../js/fx3d/index.js';

const { TAU, lerp, clamp, step } = K;
const sin = Math.sin, cos = Math.cos;

// ---------------------------------------------------------------------------------------
// glTF models (A): parsed once per page
// ---------------------------------------------------------------------------------------
const MODEL_DIR = 'assets/models/quaternius-uac/';
export const M = await K.preloadCharacters({
  robe: MODEL_DIR + 'Kimono_Male.glb',
  worker: MODEL_DIR + 'Worker_Male.glb',
  man: MODEL_DIR + 'Casual_Male.glb',
  woman: MODEL_DIR + 'Casual2_Female.glb',
});
/** true when at least one glTF model failed to load. */
export const modelsMissing = () => Object.values(M).some((e) => !e);

// ---------------------------------------------------------------------------------------
// looks per role (colours are the "period recolour": robes, tunics, aprons, coats)
// ---------------------------------------------------------------------------------------
export const SKIN = ['#c08a60', '#b57e55', '#d0a07a', '#a56f48', '#e0b890', '#9a6340'];
const HAIR = ['#14100c', '#2a1a10', '#3a2616', '#1a120c'];

/** Look tables: role -> model -> list of material overrides. */
const LOOKS = {
  // Silk Road traders: long robes in dyed wool / silk, sashes in a second colour
  trader: {
    robe: [
      { Clothes: '#8a2e3a', Band: '#e0b040' }, { Clothes: '#2e6a78', Band: '#e8d8a8' }, { Clothes: '#b8862a', Band: '#6a2a2a' },
      { Clothes: '#4a3a82', Band: '#d8a838' }, { Clothes: '#5a7a3a', Band: '#e8d8a8' },
    ],
    man: [{ Shirt: '#a85a2e', Pants: '#3a2a20', Belt: '#e0b040', Hair: HAIR[0] }],
  },
  // medieval castle folk: wool tunics, linen shirts, simple dresses (pants = shirt colour so it reads as a dress)
  folk: {
    man: [
      { Shirt: '#8a3a30', Pants: '#4a3a2a', Belt: '#5a3e26', Hair: HAIR[1] }, { Shirt: '#3a5a8a', Pants: '#5a4a38', Belt: '#8a6a40', Hair: HAIR[0] },
      { Shirt: '#4a7a3a', Pants: '#4a3a2a', Belt: '#5a3e26', Hair: HAIR[2] }, { Shirt: '#c09a40', Pants: '#6a4a32', Belt: '#5a3e26', Hair: HAIR[3] },
    ],
    woman: [
      { Shirt: '#8a4a6a', Pants: '#8a4a6a', Belt: '#d8c8a0', Hair: HAIR[0] }, { Shirt: '#3a6a5a', Pants: '#3a6a5a', Belt: '#c8b080', Hair: HAIR[1] },
      { Shirt: '#b0703a', Pants: '#b0703a', Belt: '#e8dcc0', Hair: HAIR[2] },
    ],
  },
  // visitors of today (sunset at the castle): bright jackets, jeans
  visitor: {
    man: [
      { Shirt: '#c8504a', Pants: '#2a3a5a', Belt: '#2a2a2a', Hair: HAIR[0] }, { Shirt: '#3a7ab8', Pants: '#3a3a40', Belt: '#2a2a2a', Hair: HAIR[1] },
      { Shirt: '#e0b040', Pants: '#2a3a5a', Belt: '#2a2a2a', Hair: HAIR[2] },
    ],
    woman: [
      { Shirt: '#d87aa0', Pants: '#2a3a5a', Belt: '#2a2a2a', Hair: HAIR[0] }, { Shirt: '#4a9a7a', Pants: '#3a3a40', Belt: '#2a2a2a', Hair: HAIR[3] },
    ],
  },
  // 1492 island: light cotton wraps and short skirts
  island: {
    man: [
      { Shirt: '#e6dcc0', Pants: '#e6dcc0', Belt: '#a8783a', Hair: HAIR[0] }, { Shirt: '#d8c8a0', Pants: '#e8e0cc', Belt: '#8a5a30', Hair: HAIR[3] },
    ],
    woman: [
      { Shirt: '#e8dcc0', Pants: '#d8b890', Belt: '#a8783a', Hair: HAIR[0] }, { Shirt: '#d8c8a0', Pants: '#e0c8a0', Belt: '#8a5a30', Hair: HAIR[1] },
    ],
  },
  // 19th-century mill: caps, waistcoats, work trousers
  mill: {
    worker: [
      { Shirt: '#cdbd9a', Vest: '#4a3a2e', Pants: '#3a3a3e', Hat: '#3a3028' }, { Shirt: '#b8a888', Vest: '#2e3a4a', Pants: '#4a3a2e', Hat: '#4a3a2e' },
      { Shirt: '#d8ccb0', Vest: '#5a3e2a', Pants: '#2e2e34', Hat: '#2e2a26' },
    ],
  },
};
const MODEL_FALLBACK = {
  robe: (L) => ({ robe: L.Clothes, wrap: '#e8dcc0' }),
  man: (L) => ({ kilt: L.Pants, top: L.Shirt }),
  woman: (L) => ({ robe: L.Shirt, top: L.Shirt, hair: L.Hair }),
  worker: (L) => ({ kilt: L.Pants, top: L.Shirt }),
};

/**
 * A: recoloured glTF character. role 'trader'|'folk'|'visitor'|'island'|'mill', model
 * 'robe'|'man'|'woman'|'worker' (must exist in the role table), i picks look + skin, o.height (m, default
 * 1.7 / 1.58 women), o.skin, o.colors (extra material overrides), o.hat (keep the worker hat).
 */
export function A(T, role, model, i = 0, o = {}) {
  const list = LOOKS[role][model];
  const L = list[i % list.length];
  const skin = o.skin || SKIN[(i * 2 + (model === 'woman' ? 1 : 0)) % SKIN.length];
  const h = o.height ?? ((model === 'woman' ? 1.58 : 1.7) - 0.035 * (i % 3));
  const hide = model === 'worker' && !o.hat && !L.Hat ? ['Hat'] : [];
  return K.gltfCharacter(T, M[model], {
    height: h, colors: { ...L, Skin: skin, ...(o.colors || {}) }, hide,
    fallback: { height: h, skin, kid: !!o.kid, ...MODEL_FALLBACK[model](L) },
  });
}

/** B: rounded person with sensible defaults (feet at y 0, faces +z). */
export function B(T, o = {}) {
  return K.makeRoundPerson(T, { height: 1.7, skin: SKIN[1], kilt: null, merge: true, ...o });
}

// ---------------------------------------------------------------------------------------
// extra poses for rounded people (pure; reset first through K.poseCharacter)
// ---------------------------------------------------------------------------------------
const armSet = (R, fwd, out, elbow, side) => { R.sh.rotation.set(-fwd, 0, side * out); R.el.rotation.set(-elbow, 0, 0); };
const legSet = (Lg, fwd, knee, abd = 0, side = 1) => { Lg.hip.rotation.set(-fwd, 0, side * abd); Lg.knee.rotation.set(Math.max(0, knee), 0, 0); };

const EXTRA = {
  // stirring a pot: right hand circles in front, left on the hip, slight bend
  stir: { base: 'stand', fn(C, J, t, o) {
    const ph = (t * (o.speed ?? 0.8) + (o.phase || 0)) * TAU;
    J.waist.rotation.x = 0.2;
    J.head.rotation.x = -0.05 + 0.05 * sin(ph);
    armSet(J.arms[1], 1.0 + 0.2 * sin(ph), 0.12 + 0.14 * cos(ph), 0.85 + 0.15 * cos(ph), 1);
    armSet(J.arms[0], 0.3, 0.55, 1.1, -1);
    legSet(J.legs[0], 0.12, 0.1); legSet(J.legs[1], -0.08, 0.1);
  } },
  // blacksmith: hammer rises and falls (o.speed strokes per second), left arm holds the work forward
  hammer: { base: 'stand', fn(C, J, t, o) {
    const c = ((t * (o.speed ?? 0.9) + (o.phase || 0)) % 1 + 1) % 1;
    const up = c < 0.6 ? Math.sin((c / 0.6) * Math.PI / 2) : 1 - K.sseg(c, 0.6, 0.72);
    J.waist.rotation.x = 0.1 + 0.2 * (1 - up);
    J.head.rotation.x = -0.1;
    armSet(J.arms[1], lerp(0.55, 2.35, up), 0.1, lerp(0.35, 0.95, up) , 1);
    armSet(J.arms[0], 1.0, 0.2, 0.55, -1);
    legSet(J.legs[0], 0.28, 0.2); legSet(J.legs[1], -0.18, 0.15);
    J.hips.position.y -= 0.02 * J.s;
  } },
  // spinning wheel, seated (use o.seat): right hand turns the wheel, left draws the thread
  spin: { base: 'sit', fn(C, J, t, o) {
    const ph = (t * (o.speed ?? 0.9) + (o.phase || 0)) * TAU;
    armSet(J.arms[1], 1.1 + 0.18 * sin(ph), 0.2, 0.7 + 0.2 * cos(ph), 1);
    armSet(J.arms[0], 1.0, 0.15, 0.5, -1);
    J.head.rotation.x = 0.18;
    J.waist.rotation.x = 0.12;
  } },
  // right arm out, pointing (o.reach 0..1), left hand on the hip; head follows
  point: { base: 'stand', fn(C, J, t, o) {
    const k = o.reach ?? 1;
    armSet(J.arms[1], lerp(0.1, 1.5, k), lerp(0.1, 0.22, k), lerp(0.12, 0.08, k), 1);
    armSet(J.arms[0], 0.18, 0.55, 1.05, -1);
    J.head.rotation.y = 0.1 * sin(t * 0.7) - 0.14 * k;
    J.waist.rotation.y = -0.14 * k;
  } },
  // right arm raised up and out (Franklin to the kite, sailor to the stars), head tipped back (o.look 0..1)
  pointUp: { base: 'stand', fn(C, J, t, o) {
    const k = o.reach ?? 1, look = o.look ?? 1;
    armSet(J.arms[1], lerp(0.1, 2.5, k), lerp(0.1, 0.32, k), lerp(0.12, 0.08, k), 1);
    armSet(J.arms[0], 0.18, 0.5, 1.0, -1);
    J.head.rotation.x = -0.5 * look;
    J.waist.rotation.x = -0.05 * look;
    J.head.rotation.y = 0.06 * sin(t * 0.6);
  } },
  // telephone call: right hand near the ear / mouth, left arm folded; o.talk 0..1 how animated
  speak: { base: 'stand', fn(C, J, t, o) {
    const talk = o.talk ?? 1;
    const hand = o.left ? 0 : 1, rest = 1 - hand, sd = hand ? 1 : -1;
    armSet(J.arms[hand], 0.55, 0.38, 2.35, sd);
    armSet(J.arms[rest], 0.45, 0.3, 1.4, -sd);
    J.head.rotation.z = 0.1 * sd;
    J.head.rotation.x = 0.04 * talk * sin(t * 5.5);
    J.waist.rotation.y = 0.05 * sin(t * 0.8);
  } },
  // trumpet to the lips (prop on handR): right forearm up, elbow out, left hand on the hip
  trumpet: { base: 'stand', fn(C, J, t, o) {
    const puff = 0.5 + 0.5 * sin(t * 6);
    armSet(J.arms[1], 1.55 + 0.04 * puff, 0.25, 2.1, 1);
    armSet(J.arms[0], 0.18, 0.5, 1.0, -1);
    J.head.rotation.x = -0.12 + 0.03 * puff;
  } },
  // jump onto the horse: both knees tucked, arms out (k 0..1 along the hop)
  hop: { base: 'stand', fn(C, J, t, o) {
    const k = o.k ?? 0.5;
    const tuck = Math.sin(k * Math.PI);
    legSet(J.legs[0], 0.2 + 1.0 * tuck, 0.3 + 1.1 * tuck, 0.25 * tuck, -1);
    legSet(J.legs[1], 0.2 + 1.0 * tuck, 0.3 + 1.1 * tuck, 0.25 * tuck, 1);
    armSet(J.arms[0], 1.0, 0.7, 0.3, -1); armSet(J.arms[1], 1.0, 0.7, 0.3, 1);
    J.waist.rotation.x = 0.1;
  } },
  // astride a horse (hips on the withers: place the origin so J.hips sits on the back), right hand forward
  // (lance side), left on the reins; o.grip = 0 hands low on the reins both, 1 = right hand forward
  ride: { base: 'stand', fn(C, J, t, o) {
    const grip = o.grip ?? 0;
    J.hips.position.y = 0.2 * J.s;
    legSet(J.legs[0], 0.85, 1.05, 0.34, -1); legSet(J.legs[1], 0.85, 1.05, 0.34, 1);
    J.waist.rotation.x = 0.04;
    armSet(J.arms[0], 0.6, 0.18, 1.0, -1);
    armSet(J.arms[1], lerp(0.95, 1.35, grip), lerp(0.12, 0.18, grip), lerp(0.75, 0.3, grip), 1);
    J.head.rotation.y = 0;
  } },
  // walking while looking around / facing the camera is done with rotation; "idle talk" for crowds
  talk: { base: 'stand', fn(C, J, t, o) {
    const ph = (t * 1.3 + (o.phase || 0)) * TAU;
    armSet(J.arms[1], 0.55 + 0.25 * sin(ph), 0.25, 0.8, 1);
    armSet(J.arms[0], 0.2, 0.2, 0.3, -1);
    J.head.rotation.y = 0.2 * sin(ph * 0.5);
  } },
};

const GLTF_NEAREST = { stir: 'hoe', hammer: 'hoe', spin: 'sit', point: 'stand', pointUp: 'stand', speak: 'stand', trumpet: 'stand', hop: 'stand', ride: 'sit', talk: 'stand' };

/** Pose any character: extra rounded poses here, everything else through the kit. Pure. */
export function poseB(C, pose, t, o = {}) {
  const E = EXTRA[pose];
  if (!E) { K.poseCharacter(C, pose, t, o); return; }
  if (C.userData.kind !== 'round') { K.poseCharacter(C, GLTF_NEAREST[pose] || 'stand', t, o); return; }
  K.poseCharacter(C, E.base, t, o);
  E.fn(C, C.userData.J, t, o);
}

// ---------------------------------------------------------------------------------------
// placement + soft contact shadows
// ---------------------------------------------------------------------------------------
/** Soft contact blob under a character (add to the SAME parent; position it with put). */
export function blobFor(T, parent, r = 0.4, a = 0.38) {
  const b = K.shadowBlob(T, r, a);
  parent.add(b);
  return b;
}
/** Place a character (and its blob) at (x, y, z) facing ry. */
export function put(C, blob, x, y, z, ry = 0) {
  C.position.set(x, y, z);
  C.rotation.set(0, ry, 0);
  if (blob) blob.position.set(x, y + 0.02, z);
}
/** rotation.y so a +z-facing character looks along (dx, dz). */
export const heading = (dx, dz) => Math.atan2(dx, dz);

// ---------------------------------------------------------------------------------------
// props (hand frame: -y runs along the forearm beyond the fist, +z forward)
// ---------------------------------------------------------------------------------------
const cyl = (T, r0, r1, len, color, seg = 6, o = {}) => {
  const m = new T.THREE.Mesh(T.track(new T.THREE.CylinderGeometry(r0, r1, len, seg)), K.mat(T, color, { flat: false, ...o }));
  m.castShadow = true;
  return m;
};
/** Big wooden ladle for the cook's pot (axis along the hand's -y). */
export function ladle(T) {
  const g = new T.THREE.Group();
  const shaft = cyl(T, 0.014, 0.018, 0.9, '#7a5230', 5);
  shaft.position.y = -0.3;
  const bowl = new T.THREE.Mesh(T.track(new T.THREE.SphereGeometry(0.08, 8, 6, 0, TAU, 0, Math.PI / 2)), K.mat(T, '#6a4a2a', { flat: false, side: T.THREE.DoubleSide }));
  bowl.position.y = -0.76; bowl.rotation.x = Math.PI;
  g.add(shaft, bowl);
  return g;
}
/** Blacksmith's hammer: handle along the forearm, head across at the end. */
export function hammer(T) {
  const g = new T.THREE.Group();
  const h = cyl(T, 0.022, 0.026, 0.55, '#6a4a2a', 5);
  h.position.y = -0.1;
  const head = new T.THREE.Mesh(T.track(new T.THREE.BoxGeometry(0.2, 0.1, 0.1)), K.mat(T, '#4a4a52', { flat: false, metal: 0.5, rough: 0.5 }));
  head.position.y = -0.36;
  g.add(h, head);
  return g;
}
/** Trumpet (herald): tube along +z from the hand with a flared bell, brass. */
export function trumpet(T) {
  const g = new T.THREE.Group();
  const brass = K.mat(T, '#e0b040', { flat: false, metal: 0.6, rough: 0.4 });
  const tube = new T.THREE.Mesh(T.track(new T.THREE.CylinderGeometry(0.018, 0.018, 0.75, 8)), brass);
  tube.rotation.x = Math.PI / 2; tube.position.z = 0.3;
  const bell = new T.THREE.Mesh(T.track(new T.THREE.ConeGeometry(0.1, 0.26, 10, 1, true)), K.mat(T, '#e0b040', { flat: false, metal: 0.6, rough: 0.4, side: T.THREE.DoubleSide }));
  bell.rotation.x = -Math.PI / 2; bell.position.z = 0.78;
  g.add(tube, bell);
  g.rotation.x = 0.0;
  return g;
}
/** Woven basket (open, tapered) for heads and hands. */
export function basket(T, r = 0.22, h = 0.2, color = '#9a7a44') {
  const g = new T.THREE.Group();
  const b = cyl(T, r, r * 0.72, h, color, 10, { side: T.THREE.DoubleSide });
  b.position.y = h / 2;
  g.add(b);
  return g;
}

// ---------------------------------------------------------------------------------------
// the rounded knight: padded jacket -> mail -> plate -> limb plates -> helmet (pieces pop on one by one)
// ---------------------------------------------------------------------------------------
const TORSO = [[0, 0], [0.82, 0.02], [0.9, 0.25], [1.0, 0.62], [0.92, 0.88], [0.55, 1.0], [0, 1.02]];
const SKIRT = [[1.0, 0], [0.96, 0.08], [0.82, 0.55], [0.72, 1.0]];

/**
 * Rounded knight (feet at y 0, faces +z). Parts of five "pieces" are children of the person's joints, hidden until
 * popKnight() shows them: 0 padded jacket, 1 mail (+ coif), 2 breastplate + shoulders, 3 arm and leg plates,
 * 4 helmet with a dark visor slit and a red plume (no face). o: {height, env, tabard}.
 */
export function knight(T, o = {}) {
  const { THREE } = T;
  const H = o.height ?? 1.78;
  const C = K.makeRoundPerson(T, { height: H, skin: '#d8b08a', top: '#d8cdb0', kilt: null, hair: '#3a2a1a', sandal: '#3a2a1a' });
  const J = C.userData.J, P = J.P, s = J.s;
  const tr = (g) => T.track(g);
  const lathe = (pts, seg = 20) => tr(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg));
  const gTor = lathe(TORSO), gSk = lathe(SKIRT);
  const sph = tr(new THREE.SphereGeometry(1, 16, 12));
  const cap = (r, len) => tr(new THREE.CapsuleGeometry(r, Math.max(1e-3, len - 2 * r), 6, 12));
  const metal = (color, rough) => T.track(new THREE.MeshStandardMaterial({ color, metalness: 0.85, roughness: rough, envMap: o.env || null }));
  const cloth = (color) => K.mat(T, color, { flat: false });
  const mHose = cloth('#5a4a7a'), mQuilt = cloth('#b8905a'), mMail = metal('#8a9098', 0.6), mPlate = metal('#d0d4dc', 0.3), mPlate2 = metal('#b8bec8', 0.35);
  const pieces = [[], [], [], [], []];
  const add = (parent, geo, m, x, y, z, sx, sy, sz, piece = null) => {
    const me = new THREE.Mesh(geo, m);
    me.position.set(x, y, z); me.scale.set(sx, sy, sz);
    me.userData.base = me.scale.clone();
    me.castShadow = true;
    parent.add(me);
    if (piece !== null) { me.visible = false; pieces[piece].push(me); }
    return me;
  };
  const torW = P.torR * 1.25 * s, torD = P.torR * 0.95 * s, torH = P.torso * s;
  // hose (always on): legs are skin in the base person
  for (const L of J.legs) {
    add(L.hip, cap(P.legR * 1.12 * s, P.thigh * s), mHose, 0, -P.thigh * s / 2, 0, 1, 1, 1);
    add(L.knee, cap(P.legR * 1.0 * s, P.shin * s), mHose, 0, -P.shin * s / 2, 0, 1, 1, 1);
  }
  // 0 padded jacket + short quilted skirt
  add(J.waist, gTor, mQuilt, 0, -0.02 * s, 0, torW * 1.1, torH * 1.04, torD * 1.14, 0);
  add(J.hips, gSk, mQuilt, 0, -P.thigh * 0.95 * s, 0, P.torR * 1.7 * s, P.thigh * 0.95 * s + 0.03 * s, P.torR * 1.45 * s, 0);
  // 1 mail shirt, long mail skirt, coif
  add(J.waist, gTor, mMail, 0, -0.03 * s, 0, torW * 1.2, torH * 1.07, torD * 1.24, 1);
  add(J.hips, gSk, mMail, 0, -P.thigh * 1.25 * s, 0, P.torR * 1.85 * s, P.thigh * 1.25 * s + 0.03 * s, P.torR * 1.6 * s, 1);
  const hr = P.head * s;
  add(J.head, sph, mMail, 0, -hr * 0.02, -hr * 0.04, hr * 1.12, hr * 1.1, hr * 1.1, 1);
  // 2 breastplate + shoulder plates
  add(J.waist, gTor, mPlate, 0, 0.04 * s, 0.006 * s, torW * 1.28, torH * 0.78, torD * 1.34, 2);
  for (const R of J.arms) add(R.sh, sph, mPlate, 0, 0, 0, P.armR * 2.1 * s, P.armR * 1.8 * s, P.armR * 2.1 * s, 2);
  // 3 arm + leg plates, knee and elbow cops, gauntlets
  for (const L of J.legs) {
    add(L.hip, cap(P.legR * 1.42 * s, P.thigh * 0.95 * s), mPlate2, 0, -P.thigh * s * 0.5, 0, 1, 1, 1, 3);
    add(L.knee, cap(P.legR * 1.3 * s, P.shin * 0.95 * s), mPlate2, 0, -P.shin * s * 0.5, 0, 1, 1, 1, 3);
    add(L.knee, sph, mPlate, 0, 0, P.legR * 0.35 * s, P.legR * 1.5 * s, P.legR * 1.5 * s, P.legR * 1.4 * s, 3);
  }
  for (const R of J.arms) {
    add(R.sh, cap(P.armR * 1.3 * s, P.uarm * 0.95 * s), mPlate2, 0, -P.uarm * s * 0.5, 0, 1, 1, 1, 3);
    add(R.el, cap(P.armR * 1.22 * s, P.farm * 0.95 * s), mPlate2, 0, -P.farm * s * 0.5, 0, 1, 1, 1, 3);
    add(R.hand, sph, mPlate, 0, -P.armR * 0.3 * s, 0, P.armR * 1.2 * s, P.armR * 1.4 * s, P.armR * 1.15 * s, 3);
  }
  // 4 helmet (rounded, faceless visor slit) + red plume
  add(J.head, sph, mPlate, 0, hr * 0.1, -hr * 0.02, hr * 1.2, hr * 1.28, hr * 1.2, 4);
  add(J.head, tr(new THREE.BoxGeometry(1, 1, 1)), K.mat(T, '#14100c'), 0, hr * 0.05, hr * 1.18, hr * 0.8, hr * 0.12, hr * 0.1, 4);
  add(J.head, cap(hr * 0.12, hr * 1.0), cloth('#b8362a'), 0, hr * 1.5, -hr * 0.05, 1, 1.2, 1, 4);
  C.userData.pieces = pieces;
  return C;
}

/** Pure: show/scale each piece i with k[i] (0 = hidden .. 1 = on). `k` is an array or a function i -> number. */
export function popKnight(C, k) {
  C.userData.pieces.forEach((arr, i) => {
    const v = typeof k === 'function' ? k(i) : (Array.isArray(k) ? k[i] : k);
    arr.forEach((m) => { m.visible = v > 0.001; m.scale.copy(m.userData.base).multiplyScalar(Math.max(0.001, v)); });
  });
}

// ---------------------------------------------------------------------------------------
// far crowd (instanced rounded people): ONLY for >= ~20 m from every camera of the beat
// ---------------------------------------------------------------------------------------
/**
 * o: {seed, n, colors[], skins[], place(i, r, n) -> [x, y, z, ry] (y = feet), scale: [lo, hi]}.
 * Returns Group with userData {body, head, base[], n, dummy}.
 */
export function crowd(T, o) {
  const { THREE } = T;
  const n = Math.max(1, Math.round(o.n * (T.quality < 0.75 ? 0.5 : 1)));
  const r = T.rng(o.seed || 'c10-crowd');
  const prof = [[0, 0], [0.22, 0], [0.25, 0.5], [0.29, 0.95], [0.3, 1.12], [0.22, 1.24], [0.09, 1.28], [0, 1.29]];
  const bg = T.track(new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 10));
  const hg = T.track(new THREE.SphereGeometry(0.21, 10, 8));
  const bm = T.track(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, metalness: 0 }));
  const hm = T.track(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, metalness: 0 }));
  const body = new THREE.InstancedMesh(bg, bm, n), head = new THREE.InstancedMesh(hg, hm, n);
  body.frustumCulled = head.frustumCulled = false;
  const cols = o.colors || ['#d8c8a0'], skins = o.skins || SKIN;
  const base = [];
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const p = o.place(i, r, n);
    const sc = lerp(o.scale?.[0] ?? 0.92, o.scale?.[1] ?? 1.1, r());
    base.push({ x: p[0], y: p[1], z: p[2], ry: p[3] || 0, s: sc, ph: r() * TAU });
    body.setColorAt(i, c.set(cols[Math.floor(r() * cols.length) % cols.length]));
    head.setColorAt(i, c.set(skins[Math.floor(r() * skins.length) % skins.length]));
  }
  const g = new THREE.Group();
  g.add(body, head);
  g.userData = { body, head, base, n, dummy: new THREE.Object3D() };
  return g;
}

/** Pure per-frame update. o: {vis 0..1, cheer(i, base) -> 0..1, bob (m)}. */
export function setCrowd(G, t, o = {}) {
  const U = G.userData, d = U.dummy;
  const show = Math.floor(U.n * clamp(o.vis ?? 1, 0, 1));
  const bobA = o.bob ?? 0.012;
  for (let i = 0; i < U.n; i++) {
    const B2 = U.base[i];
    if (i >= show) {
      d.position.set(B2.x, B2.y - 5, B2.z); d.scale.set(0.0001, 0.0001, 0.0001); d.rotation.set(0, 0, 0);
      d.updateMatrix(); U.body.setMatrixAt(i, d.matrix); U.head.setMatrixAt(i, d.matrix);
      continue;
    }
    const ch = o.cheer ? o.cheer(i, B2) : 0;
    const st = step(t, 12);
    const bob = bobA * sin(st * 2.2 + B2.ph) + ch * (0.07 + 0.07 * Math.abs(sin(st * 7 + B2.ph)));
    d.rotation.set(0, B2.ry, 0);
    d.scale.set(B2.s, B2.s * (1 + 0.1 * ch), B2.s);
    d.position.set(B2.x, B2.y + bob, B2.z);
    d.updateMatrix(); U.body.setMatrixAt(i, d.matrix);
    d.scale.set(B2.s, B2.s, B2.s);
    d.position.set(B2.x, B2.y + bob + (1.29 + 0.16 + 0.08 * ch) * B2.s, B2.z);
    d.updateMatrix(); U.head.setMatrixAt(i, d.matrix);
  }
  U.body.instanceMatrix.needsUpdate = true;
  U.head.instanceMatrix.needsUpdate = true;
}
