/**
 * scenes/c08/_lib_a.js — chapter-8 helpers for the three.js scenes c08s01, c08s02 and c08s03 (builder A).
 *
 * Role:      everything c08s01-s03 share and the shared kit (js/fx3d/) does not give: the era "looks"
 *            (cloth / skin colours per scene), people of both kinds of the user's "A+B" decision
 *            (2026-10-16) behind one pair of functions (A = CC0 glTF characters for crowds and the
 *            pack's own clips; B = rounded procedural people for era-specific actions the clips lack),
 *            the chapter-private B poses the kit does not know (reap, sow, grind, write, read, row,
 *            pour, plough, climb, plant, lay, heal, point, ...), an instanced "far crowd" of rounded
 *            people, rounded animals (goat, sheep, dog, ox, donkey) with a stepped walk, hand props
 *            (sickle, digging stick, basket, jar, sack, tablet, stylus, bowl) and a few small drawing /
 *            maths helpers. Nothing here draws boxy or flat people (no K.personSprite).
 *            Not shared with c08s04-s05 (their own helper file); promote to js/fx3d only with the
 *            engine owner (AGENTS rules 22, 40).
 * Inputs:    T (three host); era names 'hide' | 'wool' | 'linen'; metres; scene time t (seconds).
 * Outputs:   THREE objects (built once in init3d) and pure per-frame setters (pose*, setCrowd, ...).
 * Invariants: builders only in init3d; every setter resets every joint / transform it owns from
 *            (pose, t) each frame (the kit's poseCharacter does the resetting; extra poses call it first),
 *            no randomness except T.rng inside builders, no clock. The glTF models are parsed once at
 *            module top level (top-level await of K.preloadCharacters; cached per URL, shared by every
 *            scene that imports this file). Never uses the fighting clips (Punch, SwordSlash, ...).
 * Failure:   a model that fails to load yields the rounded fallback person (kit behaviour); an unknown
 *            pose name falls back to 'stand'.
 */
import * as K from '../../js/fx3d/index.js';

export { K };
export const { TAU, clamp, lerp, seg, sseg, smooth, win, step, vnoise } = K;

// ---------------------------------------------------------------------------------------
// glTF models (A) — parsed once per page
// ---------------------------------------------------------------------------------------
export const M = await K.preloadCharacters({
  robe: 'assets/models/quaternius-uac/Kimono_Male.glb',
  worker: 'assets/models/quaternius-uac/Worker_Male.glb',
  casual: 'assets/models/quaternius-uac/Casual_Male.glb',
  kid: 'assets/models/quaternius-uac/Casual2_Female.glb',
});
/** True when a glTF model failed to load (the scene may show a hint chip in check mode). */
export const MODELS_MISSING = Object.values(M).some((e) => !e);

// ---------------------------------------------------------------------------------------
// era looks (cloth, skin) shared by A and B
// ---------------------------------------------------------------------------------------
export const LOOKS = {
  // s01: undyed hide / wool browns
  hide: {
    top: ['#8a6a48', '#b49a72', '#7a5c3c', '#a08460'], bot: ['#b49a72', '#8a6a48', '#a08460', '#6a5238'],
    skin: ['#c8946a', '#b8845a', '#d0a070'], hair: ['#2a1a10', '#1e140c', '#3a2616'], belt: '#6a4a2a', band: '#8a5a30', wrap: null,
  },
  // s02: fleecy wool skirts cream + brown, dark hair
  wool: {
    top: ['#e8dcc0', '#8a6038', '#d8c8a0', '#a07848'], bot: ['#e8dcc0', '#d8c8a0', '#8a6038', '#e8dcc0'],
    skin: ['#b8805a', '#c28660', '#a8704a'], hair: ['#3a2616', '#4a2e1a'], belt: '#8a6038', band: '#8a6038', wrap: null,
  },
  // s03: white linen, ochre band
  linen: {
    top: ['#eee4cc', '#e2d4b0', '#f2ead6', '#e6dcc0'], bot: ['#eee4cc', '#e2d4b0', '#f0e6cc', '#e6d8b8'],
    skin: ['#9a6038', '#b5774a', '#a8683c'], hair: ['#1e140c', '#2a1a10'], belt: '#c8902a', band: '#c8902a', wrap: '#e2d4b0',
  },
};
const pick = (arr, i) => arr[((i % arr.length) + arr.length) % arr.length];
/** One person's colours for era `era`, variant `i`. */
export function look(era, i = 0) {
  const L = LOOKS[era] || LOOKS.linen;
  return { top: pick(L.top, i), bot: pick(L.bot, i + 1), skin: pick(L.skin, i), hair: pick(L.hair, i), belt: L.belt, band: L.band, wrap: L.wrap, vest: pick(L.top, i + 2) };
}

// ---------------------------------------------------------------------------------------
// people: A (glTF) and B (rounded)
// ---------------------------------------------------------------------------------------
/** A: recoloured glTF person. model: 'worker' | 'casual' | 'robe' | 'kid'. */
export function personA(T, model, era, i = 0, o = {}) {
  const c = look(era, i);
  const kid = model === 'kid';
  const colors = model === 'robe' ? { Clothes: o.top || c.top, Band: c.band, Skin: c.skin }
    : model === 'worker' ? { Shirt: o.top || c.top, Vest: c.vest, Pants: o.bot || c.bot, Skin: c.skin }
      : { Shirt: o.top || c.top, Pants: o.bot || c.bot, Belt: c.belt, Skin: c.skin, Hair: c.hair };
  const h = o.height ?? (kid ? 1.12 : 1.7 - 0.04 * (i % 3));
  return K.gltfCharacter(T, M[model], {
    height: h, colors, hide: ['Hat'],
    fallback: { kid, kilt: o.bot || c.bot, top: era === 'linen' ? null : (o.top || c.top), skin: c.skin, hair: c.hair, wrap: o.wrap ?? null, band: c.band },
  });
}

/** B: rounded procedural person with the era look. o: {height, kid, bare (no top), wrap, robe, hair, belt}. */
export function personB(T, era, i = 0, o = {}) {
  const c = look(era, i);
  const kid = !!o.kid;
  return K.makeRoundPerson(T, {
    height: o.height ?? (kid ? 1.12 : 1.7 - 0.04 * (i % 3)), kid, skin: c.skin,
    top: o.bare === false ? (o.top || c.top) : (o.bare ? null : (era === 'linen' ? null : (o.top || c.top))),
    kilt: o.kilt === null ? null : (o.kilt || c.bot), robe: o.robe || null,
    wrap: o.wrap === undefined ? (era === 'linen' && i % 2 === 0 ? c.wrap : null) : o.wrap,
    band: c.band, hair: c.hair, belt: o.belt || c.belt, sleeves: false, outline: o.outline !== false,
  });
}

// glTF clip per generic pose name (A people)
const A_CLIP = {
  stand: 'Idle', walk: 'Walk', run: 'Run', carry: 'Walk_Carry', runcarry: 'Run_Carry', wave: 'Victory', cheer: 'Victory',
  pick: 'PickUp', up: 'StandUp', jump: 'Jump',
};

/**
 * Pose any person for time t. A people play stock clips (name -> clip table above; 'sit' holds the end
 * of SitDown; unknown names -> 'pick' loop for work poses, else Idle). B people use the kit poses or the
 * chapter poses below. o: {speed, phase, lean, seat, amount}.
 */
export function pose(C, name, t, o = {}) {
  if (C.userData.kind === 'gltf') {
    if (name === 'sit') { K.poseCharacter(C, 'sit', t, o); return; }
    const clip = A_CLIP[name] || (['reap', 'grind', 'plant', 'lay', 'hoe', 'sow'].includes(name) ? 'PickUp' : 'Idle');
    K.poseCharacter(C, 'stand', t, { ...o, clip });
    return;
  }
  poseB(C, name, t, o);
}

const KIT_POSES = ['stand', 'walk', 'run', 'wave', 'pull', 'sit', 'carry', 'hoe'];
const armSet = (R, fwd, out, elbow, side) => { R.sh.rotation.set(-fwd, 0, side * out); R.el.rotation.set(-elbow, 0, 0); };
const legSet = (L, fwd, knee) => { L.hip.rotation.set(-fwd, 0, 0); L.knee.rotation.set(Math.max(0, knee), 0, 0); };

/** Rounded-person poses: kit poses + the chapter-8 set. Pure in (name, t, o). */
export function poseB(C, name, t, o = {}) {
  if (KIT_POSES.includes(name)) { K.poseCharacter(C, name, t, o); return; }
  K.poseCharacter(C, 'stand', t, { phase: o.phase, lean: o.lean });   // resets every joint
  const J = C.userData.J, P = J.P, s = J.s;
  const [aL, aR] = J.arms, [lL, lR] = J.legs;
  const f = o.speed ?? 1, ph = t * f + (o.phase || 0), a = ph * TAU;
  const A = o.amount ?? 1;
  switch (name) {
    case 'reap': {          // bent over the stalks: right hand (sickle) sweeps low, left hand holds the stalks
      const u = 0.5 + 0.5 * Math.sin(a);
      J.waist.rotation.x = 0.7; J.head.rotation.x = -0.4;
      J.hips.position.y = P.hip * s - 0.05 * s;
      legSet(lL, 0.5, 0.45); legSet(lR, -0.15, 0.15);
      armSet(aL, 1.5, 0.15, 0.25, -1);
      armSet(aR, lerp(1.15, 1.75, u), lerp(0.4, 0.02, u), 0.25 + 0.2 * u, 1);
      break;
    }
    case 'plant': {         // bent double, both hands dip seedlings into the paddy
      const u = 0.5 + 0.5 * Math.sin(a);
      J.waist.rotation.x = 0.95; J.head.rotation.x = -0.55;
      J.hips.position.y = P.hip * s - 0.03 * s;
      legSet(lL, 0.25, 0.2); legSet(lR, 0.2, 0.15);
      armSet(aL, 1.7 + 0.15 * u, 0.12, 0.2, -1); armSet(aR, 1.65 + 0.2 * (1 - u), 0.12, 0.2, 1);
      break;
    }
    case 'sow': {           // walks along the furrow, right hand throws a handful of seed, left holds the bag
      K.poseCharacter(C, 'walk', t, { speed: f * 0.8, phase: o.phase });
      const c = ((ph % 1) + 1) % 1, sw = Math.sin(Math.min(1, c / 0.6) * Math.PI);
      armSet(aL, 0.5, 0.3, 1.0, -1);
      armSet(aR, lerp(0.3, 1.7, sw), 0.25 + 0.35 * sw, 0.35, 1);
      break;
    }
    case 'grind': {         // kneeling, both hands push and pull a stone
      J.hips.position.y = (P.thigh + P.legR) * s + 0.015 * s;
      legSet(lL, 0.05, 1.5); legSet(lR, 0.05, 1.5);
      J.waist.rotation.x = 0.85; J.head.rotation.x = -0.55;
      const sw = Math.sin(a * 1.3);
      armSet(aL, 1.25 + 0.2 * sw, 0.12, 0.25 - 0.15 * sw, -1); armSet(aR, 1.25 + 0.2 * sw, 0.12, 0.25 - 0.15 * sw, 1);
      break;
    }
    case 'write': {         // seated (o.seat), tablet in the left hand, stylus tapping in the right
      K.poseCharacter(C, 'sit', t, { seat: o.seat, phase: o.phase });
      J.waist.rotation.x = 0.3; J.head.rotation.x = 0.3;
      const tap = Math.sin(a * 3) > 0.3 ? 0.12 : 0;
      armSet(aL, 0.95, 0.1, 1.2, -1); armSet(aR, 0.95 + tap, 0.1, 1.3 - tap * 2, 1);
      break;
    }
    case 'read': {          // tablet / scroll held at the chest, head tilting
      K.poseCharacter(C, o.seat != null ? 'sit' : 'stand', t, { seat: o.seat, phase: o.phase });
      J.waist.rotation.x += 0.08;
      J.head.rotation.x = 0.3 + 0.08 * Math.sin(a * 0.7);
      J.head.rotation.y = 0.2 * Math.sin(a * 0.35);
      armSet(aL, 1.05, 0.15, 1.4, -1); armSet(aR, 1.05, 0.15, 1.4, 1);
      break;
    }
    case 'row': {           // seated on a deck, legs forward, both hands draw an oar
      K.poseCharacter(C, 'sit', t, { seat: o.seat, phase: o.phase });
      legSet(lL, 1.35, 0.15); legSet(lR, 1.35, 0.15);
      const r = Math.sin(a);
      J.waist.rotation.x = 0.1 + 0.28 * r;
      armSet(aL, 0.9 + 0.5 * r, 0.2, 0.5 - 0.3 * r, -1); armSet(aR, 0.9 + 0.5 * r, 0.2, 0.5 - 0.3 * r, 1);
      break;
    }
    case 'pour': {          // standing, jar held out in the right hand and tipped (hand tilt)
      const k = clamp(o.pour ?? 0.5, 0, 1);
      J.waist.rotation.x = 0.18;
      armSet(aL, 0.9, 0.2, 0.9, -1);
      armSet(aR, 1.25, 0.15, 0.7, 1);
      aR.hand.rotation.x = -1.1 * k;
      break;
    }
    case 'plough': {        // slow walk, both hands forward on the plough handles
      K.poseCharacter(C, 'walk', t, { speed: f, phase: o.phase });
      J.waist.rotation.x = 0.22;
      armSet(aL, 0.95, 0.12, 0.5, -1); armSet(aR, 0.95, 0.12, 0.5, 1);
      break;
    }
    case 'pot': {           // seated potter, both hands shaping at the wheel
      K.poseCharacter(C, 'sit', t, { seat: o.seat, phase: o.phase });
      J.waist.rotation.x = 0.25; J.head.rotation.x = 0.25;
      const w = Math.sin(a * 0.9);
      armSet(aL, 1.1 + 0.1 * w, 0.15, 0.55, -1); armSet(aR, 1.1 - 0.1 * w, 0.15, 0.55, 1);
      break;
    }
    case 'reins': {         // seated carter, hands forward on the reins
      K.poseCharacter(C, 'sit', t, { seat: o.seat, phase: o.phase });
      J.waist.rotation.x = 0.05;
      armSet(aL, 0.85, 0.12, 0.6 + 0.05 * Math.sin(a * 2), -1); armSet(aR, 0.85, 0.12, 0.6 - 0.05 * Math.sin(a * 2), 1);
      break;
    }
    case 'cross': {         // cross-legged on the ground (scribe), hands in the lap; o.write taps a brush
      K.poseCharacter(C, 'sit', t, { seat: o.seat ?? 0.05, phase: o.phase });
      legSet(lL, 0.95, 2.3); legSet(lR, 0.95, 2.3);
      lL.hip.rotation.z = -0.75; lR.hip.rotation.z = 0.75;
      J.waist.rotation.x = 0.22; J.head.rotation.x = 0.28;
      const tap = o.write ? (Math.sin(a * 2.6) > 0.2 ? 0.1 : 0) : 0;
      armSet(aL, 0.8, 0.12, 1.3, -1); armSet(aR, 0.85 + tap, 0.12, 1.35 - tap * 2, 1);
      break;
    }
    case 'climb': {         // on a ladder: hands up on the rungs, legs step alternately (stepped by the caller's t)
      const w = Math.sin(a);
      J.waist.rotation.x = 0.1;
      legSet(lL, 0.7 + 0.5 * w, 1.0 - 0.5 * w); legSet(lR, 0.7 - 0.5 * w, 1.0 + 0.5 * w);
      armSet(aL, 2.4 - 0.4 * w, 0.2, 0.3, -1); armSet(aR, 2.4 + 0.4 * w, 0.2, 0.3, 1);
      break;
    }
    case 'lay': {           // kneeling at a table, one hand reaches and lays a strip, the other smooths
      J.hips.position.y = (P.thigh + P.legR) * s + 0.015 * s;
      legSet(lL, 0.05, 1.5); legSet(lR, 0.05, 1.5);
      J.waist.rotation.x = 0.45; J.head.rotation.x = -0.25;
      const w = Math.sin(a);
      armSet(aL, 1.2 + 0.2 * w, 0.2, 0.4, -1); armSet(aR, 1.2 - 0.2 * w, 0.2 + 0.2 * w, 0.4, 1);
      break;
    }
    case 'heal': {          // kneeling, both hands wrap a linen strip round a forearm
      J.hips.position.y = (P.thigh + P.legR) * s + 0.015 * s;
      legSet(lL, 0.05, 1.5); legSet(lR, 0.05, 1.5);
      J.waist.rotation.x = 0.3; J.head.rotation.x = 0.1;
      const w = Math.sin(a * 1.4);
      armSet(aL, 1.05, 0.12, 0.9, -1); armSet(aR, 1.05 + 0.2 * w, 0.12, 0.9 - 0.2 * w, 1);
      break;
    }
    case 'point': {         // standing, right arm points forward and up, then drops
      const k = o.amount ?? 1;
      armSet(aL, 0.1, 0.1, 0.2, -1);
      armSet(aR, 1.45 * k, 0.2, 0.1, 1);
      J.head.rotation.y = 0.1;
      break;
    }
    case 'nod': {           // standing, head nods
      J.head.rotation.x = 0.12 + 0.12 * Math.sin(a * 2.2);
      armSet(aL, 0.1, 0.1, 0.2, -1); armSet(aR, 0.1, 0.1, 0.2, 1);
      break;
    }
    case 'cheer': {         // both arms up
      J.waist.rotation.x = -0.05;
      armSet(aL, 2.7 + 0.15 * Math.sin(a * 3), 0.35, 0.2, -1); armSet(aR, 2.7 - 0.15 * Math.sin(a * 3), 0.35, 0.2, 1);
      J.hips.position.y += 0.02 * s * Math.abs(Math.sin(a * 1.5));
      break;
    }
    default: break;
  }
  void A;
}

// ---------------------------------------------------------------------------------------
// far crowd: two InstancedMeshes of rounded people (capsule body in cloth colour + sphere head)
// ---------------------------------------------------------------------------------------
/** Build a far crowd of n rounded people. colors: cloth hex list. Returns a Group (userData.n). */
export function crowd(T, n, o = {}) {
  const { THREE } = T;
  const cnt = Math.max(2, Math.round(n * (T.quality < 0.75 ? 0.6 : 1)));
  const bodyG = T.track(new THREE.CapsuleGeometry(0.2, 0.85, 4, 10));
  bodyG.translate(0, 0.66, 0);
  const headG = T.track(new THREE.SphereGeometry(0.15, 10, 8));
  headG.translate(0, 1.55, 0);
  const bm = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85, metalness: 0 });
  const hm = new THREE.MeshStandardMaterial({ color: o.skin || '#a8714a', roughness: 0.85, metalness: 0 });
  T.track(bm); T.track(hm);
  const bodies = new THREE.InstancedMesh(bodyG, bm, cnt);
  const heads = new THREE.InstancedMesh(headG, hm, cnt);
  const cols = o.colors || ['#e8dcc0', '#8a6038', '#d8c8a0'];
  const c = new THREE.Color();
  for (let i = 0; i < cnt; i++) { c.set(cols[i % cols.length]); bodies.setColorAt(i, c); }
  bodies.instanceColor.needsUpdate = true;
  bodies.frustumCulled = heads.frustumCulled = false;
  bodies.castShadow = heads.castShadow = false;
  const g = new THREE.Group();
  g.add(bodies, heads);
  g.userData = { n: cnt, bodies, heads, m4: new THREE.Matrix4(), q: new THREE.Quaternion(), v: new THREE.Vector3(), s: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0) };
  return g;
}

/**
 * Place the crowd for this frame. fn(i) -> [x, y, z, scale, ry] (or null to hide person i); a small stepped
 * bob (8 fps) makes them walk. Pure in (fn, t).
 */
export function setCrowd(G, fn, t, o = {}) {
  const U = G.userData;
  const st = Math.floor(t * 8);
  for (let i = 0; i < U.n; i++) {
    const p = fn(i);
    const bob = o.still ? 0 : 0.04 * ((st + i * 3) % 2);
    if (!p) U.s.set(0, 0, 0); else U.s.set(p[3] ?? 1, p[3] ?? 1, p[3] ?? 1);
    U.v.set(p ? p[0] : 0, p ? p[1] + bob : -50, p ? p[2] : 0);
    U.q.setFromAxisAngle(U.up, p ? (p[4] || 0) : 0);
    U.m4.compose(U.v, U.q, U.s);
    U.bodies.setMatrixAt(i, U.m4);
    U.heads.setMatrixAt(i, U.m4);
  }
  U.bodies.instanceMatrix.needsUpdate = true;
  U.heads.instanceMatrix.needsUpdate = true;
}

// ---------------------------------------------------------------------------------------
// rounded animals (stepped walk)
// ---------------------------------------------------------------------------------------
const ANIMALS = {
  goat: { len: 0.82, h: 0.72, bodyR: 0.17, color: '#8a6a48', head: 0.13, legR: 0.03, horn: true, ear: 0.07, tail: 'up' },
  sheep: { len: 0.9, h: 0.78, bodyR: 0.25, color: '#efe6d2', head: 0.12, legR: 0.03, horn: false, ear: 0.06, tail: 'down', face: '#4a3a30' },
  dog: { len: 0.8, h: 0.6, bodyR: 0.12, color: '#a8884e', head: 0.1, legR: 0.03, horn: false, ear: 0.07, tail: 'up', snout: true },
  ox: { len: 2.1, h: 1.3, bodyR: 0.42, color: '#6a4a30', head: 0.2, legR: 0.095, horn: true, ear: 0.1, tail: 'down', hump: true },
  donkey: { len: 1.3, h: 0.98, bodyR: 0.27, color: '#8a8478', head: 0.15, legR: 0.055, horn: false, ear: 0.17, tail: 'down', snout: true },
};
const cache = new WeakMap();
function sharedGeo(T) {
  let G = cache.get(T);
  if (!G) {
    const { THREE } = T;
    G = { sph: T.track(new THREE.SphereGeometry(1, 16, 12)), cone: T.track(new THREE.ConeGeometry(1, 1, 8)) };
    cache.set(T, G);
  }
  return G;
}
function capsule(T, r, len) {
  return T.track(new T.THREE.CapsuleGeometry(r, Math.max(1e-3, len - 2 * r), 5, 10));
}
const rmat = (T, color) => K.mat(T, color, { flat: false, rough: 0.9 });

/** A rounded animal facing +z, feet at y = 0. kind: goat | sheep | dog | ox | donkey. o: {color, scale}. */
export function animal(T, kind, o = {}) {
  const { THREE } = T;
  const S = ANIMALS[kind];
  const sc = o.scale ?? 1;
  const G = sharedGeo(T);
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const col = o.color || S.color;
  const m = rmat(T, col), dark = rmat(T, S.face || '#2a1c12'), light = rmat(T, '#d8c8a8');
  const L = S.len * sc, H = S.h * sc, R = S.bodyR * sc;
  // torso: horizontal capsule along z
  const torso = new THREE.Mesh(capsule(T, R, L), m);
  torso.rotation.x = Math.PI / 2; torso.position.set(0, H - R * 0.95, 0);
  if (kind === 'sheep') torso.scale.set(1, 1, 1.1);
  torso.castShadow = true;
  body.add(torso);
  if (S.hump) { const hp = new THREE.Mesh(G.sph, m); hp.scale.set(R * 0.6, R * 0.4, R * 0.7); hp.position.set(0, H + R * 0.02, L * 0.16); body.add(hp); }
  // neck + head
  const neck = new THREE.Group(); neck.position.set(0, H - R * 0.55, L / 2 - R * 0.5); body.add(neck);
  const nk = new THREE.Mesh(capsule(T, R * 0.55, R * 2.3), m);
  nk.position.set(0, R * 0.5, R * 0.45); nk.rotation.x = -0.6; neck.add(nk);
  const head = new THREE.Group(); head.position.set(0, R * 1.2, R * 1.2); neck.add(head);
  const hd = new THREE.Mesh(G.sph, kind === 'sheep' ? dark : m); hd.scale.set(S.head * sc, S.head * sc * 0.95, S.head * sc * 1.25); hd.castShadow = true; head.add(hd);
  if (S.snout) { const sn = new THREE.Mesh(G.sph, kind === 'donkey' ? light : m); sn.scale.set(S.head * sc * 0.7, S.head * sc * 0.6, S.head * sc * 0.9); sn.position.set(0, -S.head * sc * 0.25, S.head * sc * 1.0); head.add(sn); }
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(G.sph, rmat(T, '#120c08')); eye.scale.setScalar(S.head * sc * 0.16);
    eye.position.set(sx * S.head * sc * 0.72, S.head * sc * 0.18, S.head * sc * 0.55); head.add(eye);
    const ear = new THREE.Mesh(G.cone, kind === 'sheep' ? dark : m);
    ear.scale.set(S.ear * sc * 0.6, S.ear * sc * (kind === 'donkey' ? 1.8 : 1.2), S.ear * sc * 0.3);
    ear.position.set(sx * S.head * sc * 0.8, S.head * sc * 0.55, -S.head * sc * 0.15);
    ear.rotation.z = -sx * (kind === 'donkey' ? 0.25 : 1.0); head.add(ear);
    if (S.horn) {
      const hn = new THREE.Mesh(G.cone, rmat(T, '#d8d0b8'));
      hn.scale.set(S.head * sc * 0.28, S.head * sc * (kind === 'ox' ? 1.1 : 1.5), S.head * sc * 0.28);
      hn.position.set(sx * S.head * sc * 0.55, S.head * sc * 0.95, -S.head * sc * 0.1);
      hn.rotation.set(-0.5, 0, -sx * (kind === 'ox' ? 0.9 : 0.35)); head.add(hn);
    }
  }
  // legs: pivots at the belly
  const legs = [];
  const lg = capsule(T, S.legR * sc, H - R * 0.6);
  const lm = kind === 'sheep' ? dark : m;
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const pv = new THREE.Group();
    pv.position.set(sx * R * 0.62, H - R * 0.55, sz * L * 0.3);
    const me = new THREE.Mesh(lg, lm); me.position.y = -(H - R * 0.6) / 2; me.castShadow = true; pv.add(me);
    body.add(pv); legs.push(pv);
  }
  // tail
  const tail = new THREE.Mesh(G.cone, m);
  tail.scale.set(S.legR * sc * 1.8, (S.tail === 'up' ? 0.22 : 0.3) * sc, S.legR * sc * 1.8);
  tail.position.set(0, H - R * 0.2, -L / 2);
  tail.rotation.x = S.tail === 'up' ? -0.6 : 0.15 - 0.0;
  body.add(tail);
  root.userData = { kind, legs, head, neck, body, H, L, tail };
  return root;
}

/** Stepped (8 fps) four-leg walk; walk = 0 stands still, 1 = normal. headDown 0..1 lowers the head to graze. Pure. */
export function poseAnimal(A, t, o = {}) {
  const U = A.userData;
  const w = o.walk ?? 1;
  const st = Math.floor(t * 8) / 8;
  const ph = st * TAU * 1.1 * w + (o.phase || 0);
  const sw = 0.5 * Math.min(1, w);
  U.legs[0].rotation.x = sw * Math.sin(ph);       // front-left
  U.legs[3].rotation.x = sw * Math.sin(ph);       // back-right (diagonal pair)
  U.legs[1].rotation.x = -sw * Math.sin(ph);
  U.legs[2].rotation.x = -sw * Math.sin(ph);
  U.body.position.y = w > 0 ? 0.025 * Math.abs(Math.sin(ph)) : 0;
  U.body.rotation.z = 0;
  const hd = o.headDown ?? 0;
  U.neck.rotation.x = 0.45 * hd;
  U.head.rotation.x = 0.35 * hd + 0.05 * Math.sin(st * 1.7 + (o.phase || 0));
  U.tail.rotation.z = U.kind === 'dog' ? 0.5 * Math.sin(st * 13) : 0;
}

// ---------------------------------------------------------------------------------------
// hand props (attach with K.attach(person, 'handR', prop); -y runs along the forearm, +z forward)
// ---------------------------------------------------------------------------------------
const tm = (T, c, f = false) => K.mat(T, c, { flat: f, rough: 0.9 });

/** Flint sickle: wooden handle + curved blade with a row of small grey flint teeth. */
export function sickleProp(T) {
  const { THREE } = T;
  const g = new THREE.Group();
  const h = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.34, 7), tm(T, '#8a5e34'));
  h.position.y = -0.1; g.add(h);
  const arc = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.013, 6, 14, Math.PI * 0.85), tm(T, '#a07a48'));
  arc.position.set(0, -0.3, 0.1); arc.rotation.set(0, Math.PI / 2, Math.PI * 0.6); g.add(arc);
  const teeth = new THREE.Mesh(new THREE.TorusGeometry(0.157, 0.012, 4, 14, Math.PI * 0.85), tm(T, '#7a7c82'));
  teeth.position.set(0, -0.3, 0.1); teeth.rotation.set(0, Math.PI / 2, Math.PI * 0.6); g.add(teeth);
  return g;
}

/** Wooden digging stick (long thin pole from the fist forwards-down, pointed tip). */
export function stickProp(T, len = 1.15, color = '#8a5e34') {
  const { THREE } = T;
  const g = new THREE.Group();
  const s = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, len, 7), tm(T, color));
  s.position.y = -len * 0.35; g.add(s);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.1, 7), tm(T, '#6a4426'));
  tip.position.y = -len * 0.35 - len / 2 - 0.03; tip.rotation.x = Math.PI; g.add(tip);
  return g;
}

/** Shallow round basket (open top) with optional grain/ears. */
export function basketProp(T, r = 0.22, grain = '#d8b860') {
  const { THREE } = T;
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.72, r * 0.8, 12, 1, true), new THREE.MeshStandardMaterial({ color: '#a8803e', roughness: 1, side: THREE.DoubleSide }));
  b.position.y = r * 0.4; b.castShadow = true; g.add(b);
  const bot = new THREE.Mesh(new THREE.CircleGeometry(r * 0.72, 12), tm(T, '#8a6a30')); bot.rotation.x = -Math.PI / 2; bot.position.y = 0.01; g.add(bot);
  if (grain) { const fill = new THREE.Mesh(new THREE.SphereGeometry(r * 0.88, 10, 6, 0, TAU, 0, Math.PI / 2.4), tm(T, grain, false)); fill.position.y = r * 0.55; fill.scale.set(1, 0.55, 1); g.add(fill); }
  return g;
}

/** Water / grain jar (lathe), mouth up, origin at the base. */
export function jarProp(T, h = 0.45, color = '#b0683a') {
  const { THREE } = T;
  const pts = [[0, 0], [0.5, 0], [0.9, 0.2], [1, 0.45], [0.85, 0.75], [0.5, 0.92], [0.42, 1.0]].map(([x, y]) => new THREE.Vector2(x * h * 0.42, y * h));
  const m = new THREE.Mesh(T.track(new THREE.LatheGeometry(pts, 14)), tm(T, color, false));
  m.castShadow = true;
  const g = new THREE.Group(); g.add(m);
  return g;
}

/** Grain sack (soft lump). */
export function sackProp(T, s = 0.4) {
  const { THREE } = T;
  const m = new THREE.Mesh(sharedGeo(T).sph, tm(T, '#c8a868', false));
  m.scale.set(s * 0.7, s * 0.85, s * 0.6); m.position.y = s * 0.8; m.castShadow = true;
  const neck = new THREE.Mesh(T.track(new THREE.CylinderGeometry(s * 0.1, s * 0.2, s * 0.3, 8)), tm(T, '#b89858', false));
  neck.position.y = s * 1.55;
  const tie = new THREE.Mesh(T.track(new THREE.TorusGeometry(s * 0.13, s * 0.03, 5, 10)), tm(T, '#6a4a2a', false));
  tie.rotation.x = Math.PI / 2; tie.position.y = s * 1.46;
  const knot = new THREE.Mesh(sharedGeo(T).sph, tm(T, '#b89858', false)); knot.scale.set(s * 0.17, s * 0.12, s * 0.17); knot.position.y = s * 1.72;
  const g = new THREE.Group(); g.add(m, neck, tie, knot);
  return g;
}

/** Small clay tablet in a hand (+ optional stylus is a separate prop). */
export function tabletProp(T, w = 0.22, color = '#b8885a') {
  const { THREE } = T;
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.03, w * 0.8), tm(T, color, false));
  m.castShadow = true;
  const g = new THREE.Group(); g.add(m);
  return g;
}

/** Reed stylus / brush: thin stick. */
export function stylusProp(T, len = 0.22, color = '#a89a58') {
  const { THREE } = T;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, len, 6), tm(T, color));
  m.position.y = -len / 2;
  const g = new THREE.Group(); g.add(m);
  return g;
}

/** Hold a prop in a hand with an extra local offset / rotation (round people: hand frame). */
export function hold(C, where, prop, { pos = [0, 0, 0], rot = [0, 0, 0] } = {}) {
  prop.position.set(pos[0], pos[1], pos[2]);
  prop.rotation.set(rot[0], rot[1], rot[2]);
  K.attach(C, where, prop);
  return prop;
}

// ---------------------------------------------------------------------------------------
// small drawing / maths helpers
// ---------------------------------------------------------------------------------------
/** Place an object: x, y, z, rotation about Y. Returns it. */
export function place(o, x, y, z, ry = 0) { o.position.set(x, y, z); o.rotation.set(0, ry, 0); return o; }

/** Rotation about Y so an object whose front is +z faces the direction (dx, dz). */
export const faceXZ = (dx, dz) => Math.atan2(dx, dz);

/** Smooth hump 0..1..0 over [a, b]. */
export const hump = (t, a, b) => Math.sin(Math.PI * clamp((t - a) / (b - a || 1), 0, 1));

/** Add a soft contact shadow under a person / animal; returns the blob (place it each frame). */
export function blob(T, parent, r = 0.4, op = 0.38) {
  const b = K.shadowBlob(T, r, op);
  parent.add(b);
  return b;
}

/** Fill a canvas texture with a rough wedge/clay mark pattern etc. is done in the scenes; here: a plain clay texture. */
export function clayTex(T, w, h, base = '#b8885a') {
  return T.canvasTexture(w, h, (c) => {
    c.fillStyle = base; c.fillRect(0, 0, w, h);
    const r = T.rng('clay-' + base);
    for (let i = 0; i < 120; i++) {
      c.fillStyle = `rgba(${r() < 0.5 ? '255,235,200' : '70,40,20'},${0.04 + r() * 0.06})`;
      c.beginPath(); c.arc(r() * w, r() * h, 2 + r() * 10, 0, TAU); c.fill();
    }
  });
}

/** Flat ground disc / patch of a colour (decals: threshing floors, plots). Returns a Mesh lying at y = 0. */
export function patch(T, w, d, color, o = {}) {
  const { THREE } = T;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ color, roughness: 1, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, transparent: o.alpha != null, opacity: o.alpha ?? 1, depthWrite: o.alpha == null }));
  m.rotation.x = -Math.PI / 2;
  m.receiveShadow = true;
  return m;
}

// ---------------------------------------------------------------------------------------
// globe (land polygons and the lon/lat -> sphere mapping COPIED from scenes/c07/s05.js, AGENTS rule 22)
// ---------------------------------------------------------------------------------------
export const LAND = [
  // Africa
  [[-17, 21], [-17, 14], [-12, 7], [-8, 4], [0, 5], [9, 4], [9, -1], [12, -6], [13, -12], [12, -18], [15, -27], [18, -34], [20, -35], [26, -34], [33, -27], [35, -21], [40, -15], [40, -10], [39, -4], [42, 0], [48, 4], [51, 11], [43, 12], [38, 18], [35, 24], [33, 31], [25, 32], [20, 31], [11, 34], [10, 37], [2, 37], [-6, 36], [-10, 30], [-14, 26]],
  // Eurasia (Britain joined, dry Persian Gulf, Sundaland, Yellow Sea dry), ends at the date line (Beringia)
  [[-9, 43], [-9, 37], [-6, 36.2], [0, 38], [3, 42], [9, 44], [12, 42], [16, 38], [18, 40], [13, 45], [19, 42], [24, 37], [27, 37], [36, 36], [35, 32], [34, 29], [35, 28], [39, 21], [43, 13], [45, 13], [52, 16], [58, 20], [59, 23], [57, 25], [62, 25], [67, 24], [70, 21], [73, 16], [75, 10], [77, 8], [80, 6], [82, 8], [80, 15], [86, 20], [89, 22], [92, 21], [94, 17], [97, 16], [98, 10], [97, 6], [95, 5], [100, -2], [104, -6], [106, -8.5], [114, -9], [117, -8], [117, -4], [119, 1], [119, 7], [113, 9], [109, 12], [109, 16], [107, 19], [111, 20], [117, 23], [120, 26], [122, 30], [124, 34], [127, 37], [129, 35], [130, 40], [135, 44], [140, 48], [141, 52], [138, 55], [143, 59], [152, 59], [160, 61], [163, 60], [170, 60], [180, 62], [180, 72], [150, 75], [130, 73], [110, 77], [100, 79], [80, 74], [70, 72], [60, 70], [45, 68], [40, 66], [30, 70], [20, 70], [12, 66], [5, 62], [5, 58], [-2, 58.5], [-7, 58], [-9, 54], [-7, 50], [-2, 48.5], [-5, 48], [-1, 46], [-2, 44]],
  // North America incl. Alaska + Beringia from the date line
  [[-180, 72], [-180, 60], [-170, 58], [-165, 55], [-155, 57], [-150, 60], [-140, 59], [-133, 55], [-125, 49], [-124, 42], [-120, 34], [-115, 30], [-110, 23], [-105, 20], [-97, 16], [-92, 15], [-86, 12], [-83, 9], [-78, 8], [-77, 9], [-82, 10], [-84, 15], [-88, 16], [-87, 21], [-90, 21], [-97, 22], [-97, 27], [-90, 29], [-84, 30], [-82, 25], [-80, 27], [-81, 31], [-76, 35], [-70, 41], [-66, 44], [-60, 46], [-55, 50], [-60, 55], [-64, 60], [-78, 62], [-80, 70], [-90, 73], [-110, 75], [-125, 72], [-140, 70], [-156, 71], [-168, 69]],
  [[-50, 60], [-42, 60], [-20, 70], [-18, 80], [-35, 83], [-60, 82], [-70, 77], [-55, 68]],
  [[-77, 9], [-72, 12], [-62, 11], [-52, 5], [-50, 0], [-44, -2], [-35, -6], [-37, -12], [-39, -17], [-41, -22], [-48, -26], [-53, -34], [-57, -38], [-65, -42], [-66, -47], [-68, -52], [-73, -53], [-74, -48], [-73, -40], [-71, -30], [-70, -18], [-76, -14], [-81, -5], [-80, 0], [-78, 3]],
  // Sahul (Australia + New Guinea + Tasmania)
  [[114, -22], [115, -34], [118, -35], [123, -34], [130, -32], [135, -35], [138, -36], [141, -39], [146, -43], [149, -38], [151, -33], [153, -28], [153, -25], [146, -19], [145, -15], [143, -11], [143, -9], [147, -8], [150, -10.5], [151, -6], [145, -3], [138, -1], [131, -1], [133, -4], [137, -7], [137, -11], [130, -11], [126, -14], [122, -17]],
  [[130, 31], [131, 34], [136, 35], [140, 36], [141, 40], [142, 45], [140, 43], [139, 38], [135, 34], [130, 33]],
  [[120, -5], [123, 1], [125, 1], [121, -2], [122, -5]],
  [[116, -8.2], [123, -8.2], [123, -9], [116, -9]],
  [[124, -10], [127, -8], [127, -9], [124, -10.6]],
  [[120, 18], [122, 18], [126, 8], [124, 6], [121, 12]],
  [[44, -25], [47, -25], [50, -15], [49, -12], [44, -17]],
  [[172, -41], [175, -36], [178, -38], [171, -46], [167, -46]],
];
export const SEAS = [[[28, 41], [41, 41], [41, 46], [34, 46], [28, 44]], [[47, 37], [54, 37], [53, 46], [47, 46]]];   // Black Sea, Caspian

const gX = (lon, W) => ((lon + 180) / 360) * W;
const gY = (lat, H) => ((90 - lat) / 180) * H;
function polyPath(c, poly, W, H) { c.beginPath(); poly.forEach(([lo, la], i) => (i ? c.lineTo(gX(lo, W), gY(la, H)) : c.moveTo(gX(lo, W), gY(la, H)))); c.closePath(); }
function inPoly(lon, lat, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
/** World point (globe at its own origin) of lon/lat (deg) at radius r; matches SphereGeometry UVs. */
export function ll(lon, lat, r = 1) {
  const phi = ((lon + 180) / 360) * TAU, th = ((90 - lat) / 180) * Math.PI;
  return { x: -Math.cos(phi) * Math.sin(th) * r, y: Math.cos(th) * r, z: Math.sin(phi) * Math.sin(th) * r };
}
/**
 * A calm "farming" globe: dark blue sea, ochre-green land, a thin warm halo. Returns a Group with
 * userData.sphere (rotate it about Y per frame) and userData.R.
 */
export function globe(T, R = 5) {
  const { THREE } = T;
  const lo = T.quality < 0.75;
  const W = lo ? 1024 : 2048, H = W / 2;
  const tex = T.canvasTexture(W, H, (c) => {
    const gr = c.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#1e3a58'); gr.addColorStop(0.5, '#2a5478'); gr.addColorStop(1, '#1e3a58');
    c.fillStyle = gr; c.fillRect(0, 0, W, H);
    c.lineJoin = 'round';
    for (const p of LAND) { polyPath(c, p, W, H); c.fillStyle = '#a8a468'; c.fill(); c.strokeStyle = '#d8c890'; c.lineWidth = W / 900; c.stroke(); }
    const r = T.rng('c08-globe');
    for (let i = 0; i < 900; i++) {
      const lon = r() * 360 - 180, lat = r() * 140 - 70;
      if (LAND.some((p) => inPoly(lon, lat, p))) { c.fillStyle = `rgba(${r() < 0.55 ? '90,120,60' : '200,180,120'},0.3)`; c.beginPath(); c.arc(gX(lon, W), gY(lat, H), W / 300 + r() * W / 160, 0, TAU); c.fill(); }
    }
    for (const p of SEAS) { const xs = p.map((q) => gX(q[0], W)), ys = p.map((q) => gY(q[1], H)); const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); c.beginPath(); c.ellipse((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, 0, 0, TAU); c.fillStyle = '#2a5478'; c.fill(); }
    c.fillStyle = 'rgba(236,242,248,0.85)'; c.fillRect(0, gY(-66, H), W, H - gY(-66, H)); c.fillRect(0, 0, W, gY(80, H));
  });
  const segs = lo ? 40 : 64;
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(R, segs, segs / 2), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, metalness: 0 }));
  const g = new THREE.Group();
  g.add(sphere);
  const halo = T.glow('#8ab4ff', R * 3.0, 0.35);
  g.add(halo);
  g.userData = { sphere, R, halo };
  return g;
}

/** Stretch a thin cylinder (unit height along y) between two points (rope, pole, ladder rail). Pure. */
const _up = { x: 0, y: 1, z: 0 };
export function link(m, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const len = Math.hypot(dx, dy, dz) || 1e-4;
  m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  m.scale.set(1, len, 1);
  // quaternion rotating +y onto (dx,dy,dz)/len
  const nx = dx / len, ny = dy / len, nz = dz / len;
  const ax = _up.y * nz - _up.z * ny, ay = _up.z * nx - _up.x * nz, az = _up.x * ny - _up.y * nx;
  const w = 1 + _up.x * nx + _up.y * ny + _up.z * nz;
  const n = Math.hypot(ax, ay, az, w) || 1;
  if (w < 1e-6) m.quaternion.set(1, 0, 0, 0); else m.quaternion.set(ax / n, ay / n, az / n, w / n);
  return m;
}

/** Hoe: long handle from the fist, flat blade turned forward (+z) at the far end. */
export function hoeProp(T, len = 1.2) {
  const { THREE } = T;
  const g = new THREE.Group();
  const h = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, len, 8), tm(T, '#8a5e34'));
  h.position.y = -len * 0.33; h.castShadow = true;
  const bl = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.035, 0.34), tm(T, '#6a5a48'));
  bl.position.set(0, -len * 0.33 - len / 2 + 0.02, 0.15); bl.rotation.x = -0.35; bl.castShadow = true;
  g.add(h, bl);
  return g;
}

/**
 * Flat ribbon (river, canal, road) along 2D points [[x, z], ...] at height y. uv.x runs along the length
 * (`repeat` per metre) so a ripple map can scroll with flowRibbon. Returns a Mesh (userData.tex).
 */
export function ribbon(T, pts, w, { y = 0.1, color = '#8aa8b0', emissive = '#0a1c2c', repeat = 0.15, opacity = 1, rough = 0.4, metal = 0.1, ripple = true } = {}) {
  const { THREE } = T;
  const pos = [], uv = [], idx = [];
  let len = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let dx = b[0] - a[0], dz = b[1] - a[1];
    const n = Math.hypot(dx, dz) || 1; dx /= n; dz /= n;
    if (i) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    pos.push(pts[i][0] - dz * w / 2, y, pts[i][1] + dx * w / 2, pts[i][0] + dz * w / 2, y, pts[i][1] - dx * w / 2);
    uv.push(len * repeat, 0, len * repeat, 1);
    if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
  }
  const geo = T.track(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  let tex = null;
  if (ripple) { tex = T.canvasTexture(256, 256, (c) => K.rippleTex(c, 256, 256)); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; }
  const mat = new THREE.MeshStandardMaterial({ color, emissive, map: tex, roughness: rough, metalness: metal, transparent: opacity < 1, opacity, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  T.track(mat);
  const m = new THREE.Mesh(geo, mat);
  m.receiveShadow = true;
  m.userData.tex = tex;
  return m;
}
/** Scroll a ribbon's ripple map (pure in time). */
export function flowRibbon(m, time, speed = 0.05) { if (m.userData.tex) m.userData.tex.offset.x = -((time * speed) % 1); }
