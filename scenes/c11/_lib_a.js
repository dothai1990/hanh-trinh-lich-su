/**
 * scenes/c11/_lib_a.js — chapter-11 people (A+B rule, AGENTS rule 43) for c11s01..c11s04, 2026-10-26.
 *
 * Role:      the people of "Thế giới hiện đại" in one place. (A) CC0 Quaternius glTF characters
 *            (assets/models/quaternius-uac/) recoloured to the period (1903 coats and caps, muted
 *            1914-45 civilian coats, white space suits, 1946 dresses, modern casual) for crowds and stock
 *            motions (idle, walk, cheer); (B) rounded procedural people (K.makeRoundPerson) for the
 *            hero people seen up close and for era-specific actions the clips lack: flap, point, talk,
 *            hug, shoulder ride, ladder climb, moon walk, reading a tablet. `dress` gives a round person
 *            trousers, shoes and long sleeves (the kit draws bare skin legs and arms), `capHat` a flat
 *            cap or brimmed hat, `spaceSuit` a helmet with a gold visor and a backpack (faceless: the
 *            visor hides the face), `bagProp` a small shoulder bag. Nothing here draws boxy or flat
 *            people (no K.personSprite / K.figureSprite).
 * Inputs:    T (three host); era names; metres; scene time t (seconds, the caller passes step(t, 12) for the
 *            stop-motion look).
 * Outputs:   THREE Groups built once in init3d, pure per-frame setters (pose, poseB).
 * Invariants: builders only in init3d; every setter resets every joint it owns from (pose, t) each frame
 *            (K.poseCharacter resets; extra poses call it first); no randomness except T.rng in builders, no
 *            clock. The glTF models are parsed once at module top level (top-level await). The fighting
 *            clips (Punch, SwordSlash, ...) are never used; nobody holds a weapon, nobody wears a helmet
 *            except the astronauts of c11s03 (AGENTS rules 14, 42; c11s02 child-safety rules).
 *            A people never face the lens at close range (Quaternius face texture reads as tears).
 * Failure:   a model that fails to load gives the rounded fallback (same API); an unknown pose name
 *            stands the person.
 */
import * as K from '../../js/fx3d/index.js';

export { K };
export const { TAU, clamp, lerp, seg, sseg, smooth, win, step } = K;

const MODEL_DIR = 'assets/models/quaternius-uac/';
export const M = await K.preloadCharacters({
  man: MODEL_DIR + 'Casual_Male.glb',        // T-shirt + SHORTS (bare legs): modern summer only
  woman: MODEL_DIR + 'Casual2_Female.glb',   // T-shirt + long trousers to the ankle, long hair
  worker: MODEL_DIR + 'Worker_Male.glb',     // shirt + vest + calf-length trousers (hat hidden)
  robe: MODEL_DIR + 'Kimono_Male.glb',       // long robe with long sleeves to the ankles: the "long coat" / dress of every winter scene
});
/** true when a glTF model failed to load (the scene falls back to rounded people). */
export const modelsMissing = () => Object.values(M).some((e) => !e);

// ---------------------------------------------------------------------------------------
// period looks
// ---------------------------------------------------------------------------------------
const SKINS = ['#e2b890', '#d4a37a', '#c48f66', '#8a5a3a', '#eac8a4', '#b87c54'];
const HAIRS = ['#2a1a10', '#4a3220', '#1e140c', '#6a4a2a', '#8a6a40', '#16110c'];
export const LOOKS = {
  // 1903 and 1914-18 civilian clothes: dark wool coats, plain trousers, long dresses for women
  old: {
    top: ['#4a4036', '#3a3a44', '#5a4a3a', '#44485a', '#54483c'], bot: ['#2e2a26', '#383438', '#322e2a', '#403a34'],
    dress: ['#6a5a6a', '#5a6a7a', '#7a6a5a', '#586458', '#7a5a58'], shoes: '#1c1612', cap: ['#3a3430', '#4a4038', '#2e2c34'],
  },
  // c11s02 truce: two groups of plain long coats (no uniform, no helmet, no badge): blue-grey and warm brown
  blue: { top: ['#6f86ab', '#7a8fb2', '#667c9e', '#8296b6'], bot: ['#3a4560', '#444e68', '#3a4258', '#3e485e'], dress: ['#6f86ab'], shoes: '#1a1a22', cap: ['#56688a'] },
  amber: { top: ['#b88a52', '#c09460', '#a87c48', '#c89a62'], bot: ['#5a4630', '#64503a', '#54422c', '#5e4a34'], dress: ['#b88a52'], shoes: '#1e1610', cap: ['#8a6a3c'] },
  // 1945 homecoming and the UN table: muted suits and dresses
  mid: {
    top: ['#5a6070', '#6a5a50', '#4a5668', '#7a6a58', '#585a64'], bot: ['#34363e', '#3e3a36', '#2e3440', '#44403a'],
    dress: ['#8a6a6a', '#6a7a8a', '#9a8a68', '#6a8070', '#7a6a8a'], shoes: '#1c1814', cap: ['#44403a'],
  },
  // 1946 and today
  now: {
    top: ['#d8d0c0', '#6a8ab8', '#c87a5a', '#7aa88a', '#e0c070', '#a07ac0'], bot: ['#3a4660', '#4a4038', '#2e3440', '#5a6a80'],
    dress: ['#c87a8a', '#6a9ac0', '#e0b060', '#8ab078'], shoes: '#2a2420', cap: ['#3a4660'],
  },
  suit: { top: ['#f4f4f6'], bot: ['#f4f4f6'], dress: ['#f4f4f6'], shoes: '#6a6e7a', cap: ['#f4f4f6'] },
};
const pick = (arr, i) => arr[((i % arr.length) + arr.length) % arr.length];
/** One person's colours for look `era`, variant i. */
export function look(era, i = 0) {
  const L = LOOKS[era] || LOOKS.old;
  return { top: pick(L.top, i), bot: pick(L.bot, i + 1), dress: pick(L.dress, i), skin: pick(SKINS, i), hair: pick(HAIRS, i + 2), shoes: L.shoes, cap: pick(L.cap, i) };
}

// ---------------------------------------------------------------------------------------
// people: A (glTF) and B (rounded)
// ---------------------------------------------------------------------------------------
/**
 * A: recoloured glTF person. model 'robe' (long coat / dress, the winter choice) | 'woman' (long trousers) |
 * 'worker' | 'man' (shorts: modern summer only). o: {height, top, bot, skin, hair, band, colors}.
 */
export function personA(T, model, era, i = 0, o = {}) {
  const c = look(era, i);
  const kid = !!o.kid;
  const top = o.top || (model === 'woman' || o.woman ? c.dress : c.top), bot = o.bot || c.bot;
  const colors = model === 'robe' ? { Clothes: top, Band: o.band || o.hair || c.hair, Skin: o.skin || c.skin }
    : model === 'worker' ? { Shirt: top, Vest: o.vest || c.cap, Pants: bot, Skin: o.skin || c.skin }
      : { Shirt: top, Pants: bot, Belt: o.belt || bot, Skin: o.skin || c.skin, Hair: o.hair || c.hair };
  const h = o.height ?? (kid ? 1.12 : (model === 'woman' ? 1.62 : 1.72) - 0.04 * (i % 3));
  const C = K.gltfCharacter(T, M[model], {
    height: h, colors: { ...colors, ...(o.colors || {}) }, hide: model === 'robe' ? ['Hat', 'Band'] : ['Hat'],   // robe: the Band material is the sash AND two hair-pins (they read as antlers), so a cap replaces it
    fallback: { kid, kilt: model === 'woman' || model === 'robe' ? null : bot, robe: model === 'woman' || model === 'robe' ? top : null, top, skin: o.skin || c.skin, hair: o.hair || c.hair },
  });
  if (model === 'robe' && C.userData.kind === 'gltf' && o.cap !== false) hatA(T, C, h, o.capColor || pick(LOOKS.old.cap, i + 1), o.woman ? 'beanie' : 'cap', o.hair || c.hair);
  tagOf(T, C, h);
  return C;
}

/** A flat cap / soft beanie fixed to the root of an A person (static offset: the clips move the head by a few cm only). */
function hatA(T, C, H, color, kind, hair) {
  const { THREE } = T;
  const mat = K.mat(T, color, { flat: false, rough: 0.9 });
  const dome = new THREE.Mesh(T.track(new THREE.SphereGeometry(1, 16, 10, 0, TAU, 0, Math.PI * 0.5)), mat);
  dome.scale.set(0.178 * H, kind === 'beanie' ? 0.2 * H : 0.17 * H, 0.18 * H);
  dome.position.set(0, 0.862 * H, -0.004 * H);
  dome.castShadow = true;
  C.add(dome);
  // hair at the back of the head, from the cap down to the collar (Kimono_Male has no Hair material: without it a bare pale
  // strip shows between cap and collar from behind and reads as a bandage; review M2)
  const nape = new THREE.Mesh(T.track(new THREE.SphereGeometry(1, 14, 10)), K.mat(T, hair || '#2a1a10', { flat: false, rough: 0.95 }));
  nape.scale.set(0.168 * H, 0.1 * H, 0.118 * H);
  nape.position.set(0, 0.812 * H, -0.066 * H);
  nape.castShadow = true;
  C.add(nape);
  if (kind === 'cap') {
    const peak = new THREE.Mesh(T.track(new THREE.BoxGeometry(1, 1, 1)), mat);
    peak.scale.set(0.15 * H, 0.012 * H, 0.09 * H);
    peak.position.set(0, 0.885 * H, 0.17 * H); peak.rotation.x = 0.2;
    peak.castShadow = true;
    C.add(peak);
  }
  return dome;
}

/** Invisible anchor just above the head (C.userData.tag) for K.pin labels. */
function tagOf(T, C, h) {
  const tag = new T.THREE.Object3D();
  tag.position.y = h + 0.12;
  C.add(tag);
  C.userData.tag = tag;
  return tag;
}

/**
 * B: rounded person in period clothes. o: {height, kid, woman (long dress), skirt (knee skirt), top, bot,
 * skin, hair, sleeves (default true), outline (default true), shoes, cap ('cap'|'brim'|null)}.
 */
export function personB(T, era, i = 0, o = {}) {
  const c = look(era, i);
  const kid = !!o.kid;
  const top = o.top || (o.woman ? c.dress : c.top), bot = o.bot || c.bot;
  const C = K.makeRoundPerson(T, {
    height: o.height ?? (kid ? 1.12 : 1.7 - 0.04 * (i % 3)), kid, skin: o.skin || c.skin, top,
    kilt: o.woman || o.skirt ? (o.skirtColor || (o.woman ? top : bot)) : null, robe: o.woman ? (o.dressColor || top) : null,
    hair: o.hair || c.hair, sleeves: o.sleeves !== false, outline: o.outline !== false, sandal: o.shoes || c.shoes,
  });
  dress(T, C, { pants: o.woman ? top : bot, shoes: o.shoes || c.shoes, sleeve: o.sleeves === false ? null : top });
  if (o.cap) capHat(T, C, { color: o.capColor || c.cap, kind: o.cap });
  K.mergeRound(T, C);        // ~24-30 meshes -> ~12 draw calls (after the last material edit)
  tagOf(T, C, o.height ?? (kid ? 1.12 : 1.7 - 0.04 * (i % 3)));
  return C;
}

/** Give a round person trousers (legs), shoes and sleeves (forearms) instead of bare skin. No-op for glTF. */
export function dress(T, C, o = {}) {
  if (C.userData.kind !== 'round') return C;
  const J = C.userData.J;
  const mk = (col) => K.mat(T, col, { flat: false, rough: 0.85 });
  const pm = o.pants ? mk(o.pants) : null, sm = o.shoes ? mk(o.shoes) : null, slm = o.sleeve ? mk(o.sleeve) : null;
  for (const Lg of J.legs) {
    if (pm) {
      Lg.hip.children.forEach((ch) => { if (ch.isMesh) ch.material = pm; });
      Lg.knee.children.forEach((ch) => { if (ch.isMesh && ch !== Lg.foot) ch.material = pm; });
    }
    if (sm) Lg.foot.material = sm;
  }
  if (slm) {
    for (const R of J.arms) R.el.children.forEach((ch) => { if (ch.isMesh) ch.material = slm; });
  }
  return C;
}

/** A flat cap or a brimmed hat on the head of a person. kind 'cap' | 'brim' | 'beanie'. */
export function capHat(T, C, o = {}) {
  const { THREE } = T;
  const kind = o.kind || 'cap';
  const hr = C.userData.kind === 'round' ? C.userData.J.P.head * C.userData.J.s : 0.13;
  const mat = K.mat(T, o.color || '#3a3430', { flat: false, rough: 0.9 });
  const g = new THREE.Group();
  const dome = new THREE.Mesh(T.track(new THREE.SphereGeometry(1, 16, 10, 0, TAU, 0, Math.PI * 0.5)), mat);
  dome.scale.set(hr * 1.1, hr * (kind === 'beanie' ? 0.85 : 0.62), hr * 1.1);
  dome.position.y = hr * 0.4;
  g.add(dome);
  if (kind === 'cap') {          // short peak at the front, above the eyes
    const peak = new THREE.Mesh(T.track(new THREE.BoxGeometry(1, 1, 1)), mat);
    peak.scale.set(hr * 1.25, hr * 0.07, hr * 0.7);
    peak.position.set(0, hr * 0.42, hr * 1.1);
    peak.rotation.x = 0.18;
    g.add(peak);
  } else if (kind === 'brim') {  // round brim
    const br = new THREE.Mesh(T.track(new THREE.CylinderGeometry(1, 1, 0.03, 18)), mat);
    br.scale.set(hr * 1.7, hr * 0.6, hr * 1.7);
    br.position.y = hr * 0.42;
    g.add(br);
  }
  g.children.forEach((m) => { m.castShadow = true; });
  K.attach(C, 'head', g);
  return g;
}

/**
 * Faceless astronaut (round person): white suit, gold-visor helmet, backpack. Returns the helmet group.
 * The visor hides the face, so no eyes show.
 */
export function spaceSuit(T, C) {
  const { THREE } = T;
  const J = C.userData.J, s = J.s, hr = J.P.head * s, P = J.P;
  const white = K.mat(T, '#f2f2f6', { flat: false, rough: 0.55 });
  const gold = new THREE.MeshStandardMaterial({ color: '#d8b458', roughness: 0.22, metalness: 0.85, emissive: '#3a2a08' });
  T.track(gold);
  const helmet = new THREE.Group();
  const sph = new THREE.Mesh(T.track(new THREE.SphereGeometry(1, 20, 14)), white);
  sph.scale.set(hr * 1.42, hr * 1.42, hr * 1.42);
  const visor = new THREE.Mesh(T.track(new THREE.SphereGeometry(1, 18, 12, -Math.PI * 0.45, Math.PI * 0.9, Math.PI * 0.2, Math.PI * 0.55)), gold);
  visor.scale.set(hr * 1.46, hr * 1.46, hr * 1.46);
  helmet.add(sph, visor);
  helmet.children.forEach((m) => { m.castShadow = true; });
  K.attach(C, 'head', helmet);
  // collar ring between helmet and shoulders
  const ring = new THREE.Mesh(T.track(new THREE.TorusGeometry(1, 0.22, 8, 18)), K.mat(T, '#c8cad4', { flat: false, rough: 0.5 }));
  ring.scale.set(hr * 0.95, hr * 0.95, hr * 0.95); ring.rotation.x = Math.PI / 2; ring.position.y = -hr * 1.05;
  K.attach(C, 'head', ring);
  // backpack on the waist pivot (back = -z)
  const pack = new THREE.Mesh(T.track(new THREE.BoxGeometry(P.torR * 2.0 * s, P.torso * 0.95 * s, P.torR * 1.3 * s)), K.mat(T, '#d6d8e0', { flat: false, rough: 0.6 }));
  pack.position.set(0, P.torso * 0.5 * s, -P.torR * 1.6 * s);
  pack.castShadow = true;
  K.attach(C, 'back', pack);
  return helmet;
}

/**
 * Faceless astronaut as an A person (cheap: ~8 draw calls): the long-trousers glTF model tinted all white, plus a
 * helmet with a gold visor and a backpack fixed to the root (static offsets: the Idle / Victory clips move the head
 * by only a few centimetres). The visor hides the face.
 */
export function astronautA(T, i = 0, height = 1.9) {
  const W = '#eeeef2';
  const C = K.gltfCharacter(T, M.woman, {
    height, colors: { Shirt: W, Pants: W, Belt: '#b8bac4', Skin: '#e4e4ea', Hair: W }, hide: ['Hat'],
    fallback: { top: W, kilt: null, skin: '#e4e4ea', hair: W },
  });
  if (C.userData.kind !== 'gltf') { dress(T, C, { pants: W, shoes: '#6a6e7a', sleeve: W }); spaceSuit(T, C); tagOf(T, C, height); return C; }
  const { THREE } = T, H = height;
  const white = K.mat(T, W, { flat: false, rough: 0.55 });
  const gold = new THREE.MeshStandardMaterial({ color: '#d8b458', roughness: 0.22, metalness: 0.85, emissive: '#3a2a08' });
  T.track(gold);
  const hm = new THREE.Mesh(T.track(new THREE.SphereGeometry(1, 18, 12)), white);
  hm.scale.setScalar(0.205 * H); hm.position.set(0, 0.855 * H, 0.01 * H);
  const vz = new THREE.Mesh(T.track(new THREE.SphereGeometry(1, 16, 10, -Math.PI * 0.45, Math.PI * 0.9, Math.PI * 0.2, Math.PI * 0.55)), gold);
  vz.scale.setScalar(0.212 * H); vz.position.copy(hm.position);
  const pack = new THREE.Mesh(T.track(new THREE.BoxGeometry(0.24 * H, 0.27 * H, 0.1 * H)), K.mat(T, '#d6d8e0', { flat: false, rough: 0.6 }));
  pack.position.set(0, 0.52 * H, -0.17 * H);
  for (const m of [hm, vz, pack]) { m.castShadow = true; C.add(m); }
  tagOf(T, C, height);
  void i;
  return C;
}

/** Small shoulder bag for a walker (A or B): a soft box on the back. */
export function bagProp(T, size = 0.3, color = '#6a5a44') {
  const m = new T.THREE.Mesh(T.track(new T.THREE.BoxGeometry(size * 0.9, size, size * 0.45)), K.mat(T, color, { flat: false, rough: 0.9 }));
  m.castShadow = true;
  return m;
}

/** Soft contact shadow under a standing person (child of the person, so it follows and hides with it). */
export function groundBlob(T, C, r = 0.45, a = 0.4) {
  const b = K.shadowBlob(T, r, a);
  b.position.y = 0.02;
  C.add(b);
  return b;
}

// ---------------------------------------------------------------------------------------
// posing
// ---------------------------------------------------------------------------------------
const A_CLIP = { stand: 'Idle', walk: 'Walk', run: 'Run', carry: 'Walk_Carry', wave: 'Victory', cheer: 'Victory', pick: 'PickUp', jump: 'Jump' };
const KIT_POSES = ['stand', 'walk', 'run', 'wave', 'pull', 'sit', 'carry', 'hoe'];
const armSet = (R, fwd, out, elbow, side) => { R.sh.rotation.set(-fwd, 0, side * out); R.el.rotation.set(-elbow, 0, 0); };
const legSet = (Lg, fwd, knee) => { Lg.hip.rotation.set(-fwd, 0, 0); Lg.knee.rotation.set(Math.max(0, knee), 0, 0); };
const sin = Math.sin, cos = Math.cos;

/** Pose any person for time t. A people play stock clips (name -> clip), B people the kit and chapter poses. */
export function pose(C, name, t, o = {}) {
  if (C.userData.kind === 'gltf') {
    const clip = A_CLIP[name] || 'Idle';
    K.poseCharacter(C, 'stand', t, { ...o, clip });
    return;
  }
  poseB(C, name, t, o);
}

/** Rounded-person poses: kit poses + the chapter-11 set. Pure in (name, t, o). o: {speed, phase, lean, seat, amount}. */
export function poseB(C, name, t, o = {}) {
  if (KIT_POSES.includes(name)) { K.poseCharacter(C, name, t, o); return; }
  K.poseCharacter(C, 'stand', t, { phase: o.phase, lean: o.lean });   // resets every joint
  if (C.userData.kind !== 'round') return;
  const J = C.userData.J, P = J.P, s = J.s;
  const [aL, aR] = J.arms, [lL, lR] = J.legs;
  const f = o.speed ?? 1, ph = t * f + (o.phase || 0), a = ph * TAU;
  const A = o.amount ?? 1;
  switch (name) {
    case 'flap': {          // a child flaps both arms like wings, head tipped up (c11s01 b1)
      const u = 0.5 + 0.5 * sin(a);
      J.head.rotation.x = -0.3;
      armSet(aL, 0.15, lerp(0.35, 2.3, u) * A, 0.1, -1); armSet(aR, 0.15, lerp(0.35, 2.3, u) * A, 0.1, 1);
      J.hips.position.y += 0.015 * s * Math.abs(sin(a));
      break;
    }
    case 'point': {         // right arm points forward and up
      armSet(aL, 0.1, 0.1, 0.2, -1);
      armSet(aR, 1.45 * A, 0.2, 0.1, 1);
      J.head.rotation.y = 0.12;
      break;
    }
    case 'show': {          // right hand gestures at chest height, left rests (explaining, "this is the engine")
      const w = sin(a);
      armSet(aL, 0.1, 0.1, 0.2, -1);
      armSet(aR, 0.95 + 0.15 * w, 0.3, 1.0, 1);
      J.head.rotation.y = -0.15 + 0.1 * sin(a * 0.5);
      J.waist.rotation.y = 0.12;
      break;
    }
    case 'talk': {          // standing, one hand gestures while speaking, head nods
      const w = sin(a * 1.6);
      armSet(aL, 0.08, 0.08, 0.2, -1);
      armSet(aR, 0.85 + 0.35 * w, 0.28, 1.1 - 0.3 * w, 1);
      J.head.rotation.x = 0.06 + 0.07 * sin(a * 2.4);
      J.head.rotation.y = 0.1 * sin(a * 0.7);
      break;
    }
    case 'listen': {        // standing, hands together, head tilts a little
      armSet(aL, 0.55, 0.08, 1.0, -1); armSet(aR, 0.55, 0.08, 1.0, 1);
      J.head.rotation.z = 0.08 * sin(a * 0.6);
      break;
    }
    case 'cheer': {         // both arms up, a little hop
      armSet(aL, 2.7 + 0.15 * sin(a * 3), 0.35, 0.2, -1); armSet(aR, 2.7 - 0.15 * sin(a * 3), 0.35, 0.2, 1);
      J.hips.position.y += 0.025 * s * Math.abs(sin(a * 1.5));
      J.waist.rotation.x = -0.05;
      break;
    }
    case 'hug': {           // facing the partner, both arms reach forward and wrap round (partner stands ~0.5 m away)
      const w = 0.5 + 0.5 * sin(a * 0.8);
      armSet(aL, 1.3 + 0.05 * w, -0.32, 0.8, -1); armSet(aR, 1.3 + 0.05 * w, -0.32, 0.8, 1);
      J.waist.rotation.x = 0.1;
      J.head.rotation.z = (o.side || 1) * 0.22;
      J.head.rotation.y = (o.side || 1) * 0.35;
      J.hips.position.y += 0.01 * s * w;
      break;
    }
    case 'carryKid': {      // an adult walks gently with a child on the shoulders, hands hold the child's legs
      K.poseCharacter(C, 'walk', t, { speed: f * 0.6, phase: o.phase, amount: 0.5 });
      armSet(aL, 0.9, 0.25, 0.4, -1); armSet(aR, 0.9, 0.25, 0.4, 1);
      break;
    }
    case 'shoulder': {      // a child sits on shoulders: legs astride, arms up, swaying
      legSet(lL, 0.25, 0.25); legSet(lR, 0.25, 0.25);
      lL.hip.rotation.z = -0.5; lR.hip.rotation.z = 0.5;
      armSet(aL, 2.5 + 0.35 * sin(a * 1.4), 0.3, 0.2, -1); armSet(aR, 2.5 - 0.35 * sin(a * 1.4), 0.3, 0.2, 1);
      J.waist.rotation.z = 0.06 * sin(a * 0.9);
      J.head.rotation.z = 0.08 * sin(a * 0.9);
      break;
    }
    case 'sitwave': {       // seated, one arm waves
      K.poseCharacter(C, 'sit', t, { seat: o.seat, phase: o.phase });
      aR.sh.rotation.set(-0.3, 0, 2.4); aR.el.rotation.set(0, 0, 0.55 + 0.45 * sin(a * 2.4));
      break;
    }
    case 'tablet': {        // seated, both hands hold a tablet in front of the chest, head tipped down
      K.poseCharacter(C, 'sit', t, { seat: o.seat, phase: o.phase });
      J.waist.rotation.x = 0.12; J.head.rotation.x = 0.32 + 0.05 * sin(a * 0.7);
      armSet(aL, 1.05, 0.1, 1.5, -1); armSet(aR, 1.05, 0.1, 1.5, 1);
      const tap = sin(a * 3) > 0.4 ? 0.1 : 0;
      aR.el.rotation.x = -(1.5 - tap);
      break;
    }
    case 'sitread': {       // seated at a table, hands on the table, head turned and nodding toward the lamp / letter
      K.poseCharacter(C, 'sit', t, { seat: o.seat, phase: o.phase });
      J.waist.rotation.x = 0.16; J.head.rotation.x = 0.28 + 0.05 * sin(a * 0.8); J.head.rotation.y = (o.look || 0.25);
      armSet(aL, 0.95, 0.12, 0.9, -1); armSet(aR, 0.95, 0.12, 0.9, 1);
      break;
    }
    case 'sitreach': {      // seated, right hand reaches up and forward (holds a letter up)
      K.poseCharacter(C, 'sit', t, { seat: o.seat, phase: o.phase });
      const k = A;
      J.waist.rotation.x = 0.1; J.head.rotation.x = 0.1;
      armSet(aL, 0.95, 0.12, 0.9, -1);
      armSet(aR, lerp(0.95, 1.6, k), 0.18, lerp(0.9, 0.7, k), 1);
      break;
    }
    case 'wave2': {         // both arms wave overhead (a child at the window, a parent on the platform)
      armSet(aL, 0.05, 0.08, 0.15, -1);
      aR.sh.rotation.set(-0.2, 0, 2.5); aR.el.rotation.set(0, 0, 0.55 + 0.45 * sin(a * 2.4));
      J.head.rotation.z = 0.08 * sin(a);
      break;
    }
    case 'climb': {         // on a ladder: hands up on the rungs, legs step alternately
      const w = sin(a);
      J.waist.rotation.x = 0.08;
      legSet(lL, 0.7 + 0.5 * w, 1.0 - 0.5 * w); legSet(lR, 0.7 - 0.5 * w, 1.0 + 0.5 * w);
      armSet(aL, 2.4 - 0.4 * w, 0.2, 0.3, -1); armSet(aR, 2.4 + 0.4 * w, 0.2, 0.3, 1);
      break;
    }
    case 'moonwalk': {      // slow, springy steps in low gravity
      K.poseCharacter(C, 'walk', t, { speed: f * 0.55, phase: o.phase, amount: 0.8 });
      J.body.position.y = 0.09 * s * Math.abs(sin(a * 0.55 * 1.0 + 0.3));
      aL.sh.rotation.z = -0.35; aR.sh.rotation.z = 0.35;
      break;
    }
    case 'moonwave': {      // standing in the dust, one arm raised and waving slowly
      aR.sh.rotation.set(-0.2, 0, 2.6); aR.el.rotation.set(0, 0, 0.4 + 0.35 * sin(a * 1.6));
      armSet(aL, 0.05, 0.3, 0.15, -1);
      break;
    }
    case 'plug': {          // standing at a patch panel: both hands at chest height pushing a cable plug
      const w = sin(a * 1.3);
      J.waist.rotation.x = 0.06;
      armSet(aL, 1.15 + 0.1 * w, 0.2, 0.5, -1); armSet(aR, 1.35 - 0.12 * w, 0.2, 0.6, 1);
      J.head.rotation.x = 0.1;
      break;
    }
    default: break;
  }
  void P; void cos;
}

/** Face direction helper: yaw ry for facing (dx, dz) in the XZ plane (+z = 0). */
export const faceXZ = (dx, dz) => Math.atan2(dx, dz);
/** Put a person at (x, y, z) facing ry. */
export function place(C, x, y, z, ry = 0) { C.position.set(x, y, z); C.rotation.set(0, ry, 0); return C; }
