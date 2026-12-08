/**
 * scenes/c08/_lib_b.js — chapter-8 helpers for scenes s04 (Hy Lạp – La Mã) and s05 (Vạn Lý Trường Thành),
 * built on the shared kit js/fx3d (K). Private to these two scenes (AGENTS rule 22: a chapter's helper
 * file is not imported by another chapter; scenes s01-s03 have their own `_lib.js`).
 *
 * Role:      the "A + B" people of the 2026-10-16 decision and the small props both scenes need.
 *            (A) glTF characters (CC0 Quaternius, K.gltfCharacter) recoloured per era: `aPerson`, `poseA`;
 *            (B) rounded procedural people (K.makeRoundPerson) with extra poses the kit lacks, built on
 *            top of K.poseCharacter + a two-link arm solver: `bPerson`, `poseB` (tamp, haul, chisel, act,
 *            pipe, ride, pole, torch, offer, lay, wave, sit, walk, stand);
 *            far crowds as two InstancedMesh (rounded capsule body + sphere head): `crowd` / `setCrowd`;
 *            rounded animals (horse, donkey) with stepped-free smooth gaits: `animal` / `poseAnimal`;
 *            props: olive wreath, theatre masks, double pipe, rammer, basket, yoke, torch, mallet, cart,
 *            rope between two points, smoke puffs, arch-bay geometry for arcades.
 * Inputs:    T (three host); kit K = ../../js/fx3d/index.js; option objects (metres, '#rrggbb').
 * Outputs:   THREE objects built once in init3d (never in render3d) and pure per-frame setters that take
 *            (object, t, options): same inputs -> same pose, no clocks, no randomness (T.rng seeds only).
 * Invariants: people face +z at rotation.y = 0 (heading(dx, dz) gives the angle); feet / hooves at y = 0 of
 *            their own group; poseB ALWAYS starts with K.poseCharacter so every joint is reset (the kit
 *            determinism rule); poseB on a glTF character falls back to its nearest stock clip. No weapon
 *            prop exists here (AGENTS rule 42): the torch is a short blunt stick with a flame, the mallet a
 *            small hammer, the "pack" is a sack. No `.dispose(` calls: resources go through T.track.
 * Failure:   a missing glTF model gives the rounded fallback of the same palette (K.gltfCharacter); every
 *            builder throws only on a broken THREE.
 */
import * as K from '../../js/fx3d/index.js';

const { TAU, clamp, lerp } = K;

export const MODEL_URLS = {
  robe: 'assets/models/quaternius-uac/Kimono_Male.glb',
  worker: 'assets/models/quaternius-uac/Worker_Male.glb',
  casual: 'assets/models/quaternius-uac/Casual_Male.glb',
  kid: 'assets/models/quaternius-uac/Casual2_Female.glb',
};

export const SKIN = ['#b07a50', '#a8714a', '#c28a5e', '#9a6038', '#c99a70'];
export const HAIR = ['#2a1a10', '#1e140c', '#3a2616', '#4a3220'];

/** Heading (rotation.y) so a character built facing +z looks along (dx, dz). */
export const heading = (dx, dz) => Math.atan2(dx, dz);
/** Ground-following placement helper: set position from a height function. */
export function put(obj, hf, x, z, lift = 0) { obj.position.set(x, hf(x, z) + lift, z); return obj; }

// ---------------------------------------------------------------------------------------
// people A: glTF
// ---------------------------------------------------------------------------------------

/**
 * kind: 'man' (Casual_Male) | 'worker' (Worker_Male, hat hidden unless o.hat) | 'robe' (Kimono_Male) |
 *       'woman' | 'kid' (Casual2_Female; 'kid' is shorter).
 * o: {height, skin, top, bottom, belt, vest, hair, hat, original}. original = the models' own colours.
 */
export function aPerson(T, M, kind, o = {}) {
  const entry = { man: M.casual, worker: M.worker, robe: M.robe, woman: M.kid, kid: M.kid }[kind];
  const H = o.height ?? (kind === 'kid' ? 1.1 : kind === 'woman' ? 1.62 : 1.7);
  const skin = o.skin || SKIN[0], top = o.top || '#eee4cc', bottom = o.bottom || top;
  let colors = {};
  const hide = [];
  if (!o.original) {
    if (kind === 'man') colors = { Shirt: top, Pants: bottom, Belt: o.belt || '#8a6a40', Skin: skin, Hair: o.hair || HAIR[0] };
    else if (kind === 'worker') colors = { Shirt: top, Vest: o.vest || top, Pants: bottom, Skin: skin };
    else if (kind === 'robe') colors = { Clothes: top, Band: o.belt || '#c8902a', Skin: skin };
    else colors = { Shirt: top, Pants: bottom, Belt: o.belt || '#8a6a40', Skin: skin, Hair: o.hair || HAIR[1] };
  }
  if (kind === 'worker') { if (o.hat) colors.Hat = o.hat; else if (!o.original) hide.push('Hat'); }
  return K.gltfCharacter(T, entry, { height: H, colors, hide, fallback: { height: H, kid: kind === 'kid', skin, kilt: bottom, top, hair: o.hair || HAIR[0] } });
}

const A_POSE = {
  idle: { pose: 'stand' }, walk: { pose: 'walk' }, run: { pose: 'run' }, cheer: { pose: 'wave' }, carry: { pose: 'carry' },
  sit: { pose: 'sit' }, pick: { pose: 'hoe' }, jump: { pose: 'stand', clip: 'Jump' }, runcarry: { pose: 'run', clip: 'Run_Carry' },
  standup: { pose: 'stand', clip: 'StandUp' },
};
/** Pure per-frame pose of an A (or rounded fallback) person from a stock-clip name. */
export function poseA(C, name, t, o = {}) {
  const m = A_POSE[name] || A_POSE.idle;
  K.poseCharacter(C, m.pose, t, { ...o, clip: m.clip || o.clip });
}

// ---------------------------------------------------------------------------------------
// people B: rounded, extra poses
// ---------------------------------------------------------------------------------------

export function bPerson(T, o = {}) {
  return K.makeRoundPerson(T, { height: 1.7, skin: SKIN[0], ...o });
}

/** Two-link reach: put the hand at (f forward, dy up) of the shoulder, in the shoulder frame. */
function reach(J, R, side, f, dy, out = 0.08) {
  const L1 = J.P.uarm * J.s, L2 = J.P.farm * J.s;
  const d = clamp(Math.hypot(f, dy), Math.abs(L1 - L2) + 0.02, L1 + L2 - 0.004);
  const gam = Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
  const del = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  const alpha = Math.atan2(f, -dy) - del;
  R.sh.rotation.set(-alpha, 0, side * out);
  R.el.rotation.set(-(Math.PI - gam), 0, 0);
}
const arm = (R, side, fwd, out, elbow) => { R.sh.rotation.set(-fwd, 0, side * out); R.el.rotation.set(-elbow, 0, 0); };
const leg = (L, fwd, knee) => { L.hip.rotation.set(-fwd, 0, 0); L.knee.rotation.set(Math.max(0, knee), 0, 0); };

const B_BASE = { tamp: 'stand', haul: 'walk', chisel: 'stand', act: 'stand', pipe: 'sit', ride: 'stand', pole: 'walk', torch: 'stand', offer: 'stand', lay: 'stand', hoe: 'hoe', stand: 'stand', walk: 'walk', wave: 'wave', sit: 'sit', pull: 'pull', carry: 'carry', run: 'run' };

/**
 * Pure per-frame pose of a B (rounded) person. name: stand walk run wave sit pull carry hoe (kit) or the
 * chapter poses tamp haul chisel act pipe ride pole torch offer lay.
 * o: {speed, phase, lean, seat (m, seated/riding), drop (0..1 tamp: 0 = rammer up, 1 = on the earth),
 *     h (hand height for tamp, metres above the feet), strike (0..1 chisel)}.
 */
export function poseB(C, name, t, o = {}) {
  const U = C.userData;
  const base = B_BASE[name] || 'stand';
  if (U.kind !== 'round') {   // a glTF character: nearest stock clip
    const m = { tamp: 'pick', haul: 'carry', chisel: 'pick', act: 'cheer', pipe: 'sit', ride: 'sit', pole: 'carry', torch: 'idle', offer: 'idle', lay: 'pick' }[name];
    poseA(C, m || name, t, o);
    return;
  }
  K.poseCharacter(C, base, t, { speed: o.speed, phase: o.phase, lean: o.lean, seat: o.seat, amount: o.amount });
  const J = U.J, P = J.P, s = J.s, [aL, aR] = J.arms, [lL, lR] = J.legs;
  const ph = (t * (o.speed ?? 1) + (o.phase || 0)) * TAU;
  const shY = (P.hip + P.torso - 0.035) * s;   // shoulder height above the feet (upright)
  switch (name) {
    case 'tamp': {
      const hh = o.h ?? 1.2;
      J.waist.rotation.x = 0.16 + 0.1 * (1 - (o.drop ?? 1));
      J.head.rotation.x = -0.1;
      leg(lL, 0.25, 0.2); leg(lR, -0.15, 0.15);
      J.hips.position.y = P.hip * s - 0.02 * s;
      reach(J, aL, -1, 0.3, hh - shY + 0.03, 0.12);
      reach(J, aR, 1, 0.3, hh - shY + 0.03, 0.12);
      break;
    }
    case 'haul': {   // leaning back on a rope, stepping backwards: use a NEGATIVE speed for the walk
      J.body.rotation.x = -0.28;
      J.waist.rotation.x = 0.1;
      J.head.rotation.x = 0.2;
      reach(J, aL, -1, 0.4, 0.2 + 0.05 * Math.sin(ph), 0.1);
      reach(J, aR, 1, 0.4, 0.2 - 0.05 * Math.sin(ph), 0.1);
      break;
    }
    case 'chisel': {   // bent over a block: left hand holds the chisel, right hand taps with a mallet
      J.waist.rotation.x = 0.55;
      J.head.rotation.x = -0.35;
      leg(lL, 0.2, 0.3); leg(lR, -0.1, 0.2);
      J.hips.position.y = P.hip * s - 0.04 * s;
      reach(J, aL, -1, 0.34, -0.2, 0.1);
      reach(J, aR, 1, 0.3, -0.05 + 0.2 * (o.strike ?? 0.5), 0.1);
      break;
    }
    case 'act': {      // big friendly gestures
      const a = Math.sin(ph), b = Math.sin(ph * 0.5 + 1);
      J.waist.rotation.y = 0.25 * b;
      J.waist.rotation.z = 0.06 * a;
      J.head.rotation.z = 0.12 * a;
      arm(aL, -1, 2.3 + 0.5 * a, 0.9 + 0.25 * b, 0.35);
      arm(aR, 1, 1.5 - 0.7 * a, 0.7 + 0.2 * a, 0.5);
      leg(lL, 0.12 * a, 0.1); leg(lR, -0.12 * a, 0.1);
      break;
    }
    case 'pipe': {     // seated, hands to the mouth
      J.head.rotation.x = 0.05;
      arm(aL, -1, 1.35, 0.1, 1.9); arm(aR, 1, 1.4, 0.1, 1.95);
      aL.sh.rotation.z = 0.25; aR.sh.rotation.z = -0.25;
      break;
    }
    case 'ride': {     // astride: hips at the saddle, thighs out, hands on the reins
      J.hips.position.y = (o.seat ?? 1.3) + P.legR * s * 0.5;
      lL.hip.rotation.set(-0.3, 0, -0.5); lR.hip.rotation.set(-0.3, 0, 0.5);
      lL.knee.rotation.set(1.0, 0, 0); lR.knee.rotation.set(1.0, 0, 0);
      J.waist.rotation.x = 0.1 + 0.03 * Math.sin(ph * 2);
      arm(aL, -1, 0.95, 0.12, 0.8); arm(aR, 1, 0.95, 0.12, 0.8);
      break;
    }
    case 'pole': {     // yoke over both shoulders, hands up on it
      J.waist.rotation.z = 0.03 * Math.sin(ph);
      arm(aL, -1, 0.2, 1.05, 1.75); arm(aR, 1, 0.2, 1.05, 1.75);
      break;
    }
    case 'torch': {    // one arm out at full stretch, the other relaxed; the body stays back
      J.waist.rotation.x = -0.06;
      J.head.rotation.x = -0.12;
      arm(aR, 1, 1.25, 0.12, 0.25);
      arm(aL, -1, 0.1, 0.1, 0.2);
      break;
    }
    case 'offer': {    // holds a wreath out in front at chest height
      arm(aR, 1, 1.15, 0.12, 0.5); arm(aL, -1, 0.15, 0.12, 0.2);
      J.head.rotation.y = 0.05;
      break;
    }
    case 'lay': {      // bends and sets a slab down in front
      J.waist.rotation.x = 0.7;
      J.head.rotation.x = -0.4;
      leg(lL, 0.5, 0.7); leg(lR, -0.1, 0.6);
      J.hips.position.y = P.hip * s - 0.09 * s;
      reach(J, aL, -1, 0.36, -0.28, 0.14); reach(J, aR, 1, 0.36, -0.28, 0.14);
      break;
    }
    default:
  }
}

// ---------------------------------------------------------------------------------------
// far crowds (instanced rounded people)
// ---------------------------------------------------------------------------------------

/**
 * o: {seed, n, seated=false, colors=[hex], skins=[hex], place(i, r, n) -> [x, y, z, ry] (y = feet or seat top; n = instances kept after the quality cut),
 *     scale=[0.9, 1.1]}. Returns Group with userData {body, head, base[], n, seated, dummy}.
 */
export function crowd(T, o) {
  const { THREE } = T;
  const n = Math.max(1, Math.round(o.n * (T.quality < 0.75 ? 0.5 : 1)));
  const r = T.rng(o.seed || 'c08b-crowd');
  const seated = !!o.seated;
  // body: a soft tunic-shaped lathe (wide shoulders, narrow waist), seated = the upper half only
  const prof = seated
    ? [[0, 0], [0.26, 0], [0.28, 0.3], [0.27, 0.62], [0.2, 0.78], [0.08, 0.85], [0, 0.86]]
    : [[0, 0], [0.22, 0], [0.25, 0.5], [0.29, 0.95], [0.3, 1.12], [0.22, 1.24], [0.09, 1.28], [0, 1.29]];
  const bg = new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 10);
  const hg = new THREE.SphereGeometry(0.21, 10, 8);
  T.track(bg); T.track(hg);
  const bm = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, metalness: 0 });
  const hm = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, metalness: 0 });
  T.track(bm); T.track(hm);
  const body = new THREE.InstancedMesh(bg, bm, n), head = new THREE.InstancedMesh(hg, hm, n);
  body.frustumCulled = head.frustumCulled = false;
  const cols = o.colors || ['#d8c8a0'], skins = o.skins || SKIN;
  const base = [];
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const p = o.place(i, r, n);
    const sc = lerp(o.scale?.[0] ?? 0.9, o.scale?.[1] ?? 1.1, r());
    base.push({ x: p[0], y: p[1], z: p[2], ry: p[3] || 0, s: sc, ph: r() * TAU });
    body.setColorAt(i, c.set(cols[Math.floor(r() * cols.length) % cols.length]));
    head.setColorAt(i, c.set(skins[Math.floor(r() * skins.length) % skins.length]));
  }
  const g = new THREE.Group();
  g.add(body, head);
  g.userData = { body, head, base, n, seated, dummy: new THREE.Object3D() };
  return g;
}

/** Pure per-frame update. o: {vis (0..1 fraction of the crowd shown), cheer (i, base) -> 0..1, bob (m), t}. */
export function setCrowd(G, t, o = {}) {
  const U = G.userData, d = U.dummy;
  const show = Math.floor(U.n * clamp(o.vis ?? 1, 0, 1));
  const bobA = o.bob ?? 0.012;
  for (let i = 0; i < U.n; i++) {
    const B = U.base[i];
    if (i >= show) {
      d.position.set(B.x, B.y - 5, B.z); d.scale.set(0.0001, 0.0001, 0.0001); d.rotation.set(0, 0, 0);
      d.updateMatrix(); U.body.setMatrixAt(i, d.matrix); U.head.setMatrixAt(i, d.matrix);
      continue;
    }
    const ch = o.cheer ? o.cheer(i, B) : 0;
    const bob = bobA * Math.sin(t * 2.2 + B.ph) + ch * (0.07 + 0.07 * Math.abs(Math.sin(t * 7 + B.ph)));
    const top = U.seated ? 0.86 : 1.29;
    d.rotation.set(0, B.ry, 0);
    d.scale.set(B.s, B.s * (1 + 0.1 * ch), B.s);
    d.position.set(B.x, B.y + bob, B.z);
    d.updateMatrix(); U.body.setMatrixAt(i, d.matrix);
    d.scale.set(B.s, B.s, B.s);
    d.position.set(B.x, B.y + bob + (top + 0.16 + 0.08 * ch) * B.s, B.z);
    d.updateMatrix(); U.head.setMatrixAt(i, d.matrix);
  }
  U.body.instanceMatrix.needsUpdate = true;
  U.head.instanceMatrix.needsUpdate = true;
}

// ---------------------------------------------------------------------------------------
// rounded animals (face +z, hooves at y = 0)
// ---------------------------------------------------------------------------------------

/** kind 'horse' | 'donkey'. Group with userData {legs[4] (FL FR BL BR pivots), body, neck, tail, saddleY, H}. */
export function animal(T, kind = 'horse', o = {}) {
  const { THREE } = T;
  const horse = kind === 'horse';
  const k = o.size ?? (horse ? 1 : 0.74);
  const col = o.color || (horse ? '#8a5a3a' : '#8c8a82'), dark = o.dark || (horse ? '#2a1a12' : '#5a5852');
  const mt = (c) => K.mat(T, c, { flat: false, rough: 0.9 });
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);
  const cap = (r, len, m) => { const geo = new THREE.CapsuleGeometry(r, Math.max(0.01, len - 2 * r), 5, 10); T.track(geo); const me = new THREE.Mesh(geo, m); me.castShadow = true; return me; };
  const legLen = 0.95 * k, bodyY = legLen + 0.2 * k;
  const torso = cap(0.34 * k, 1.9 * k, mt(col)); torso.rotation.x = Math.PI / 2; torso.position.set(0, bodyY, 0); body.add(torso);
  const neck = new THREE.Group(); neck.position.set(0, bodyY + 0.2 * k, 0.78 * k); body.add(neck);
  const nk = cap(0.17 * k, 0.8 * k, mt(col)); nk.position.set(0, 0.28 * k, 0.12 * k); nk.rotation.x = 0.7; neck.add(nk);
  const hd = cap(0.14 * k, 0.62 * k, mt(col)); hd.position.set(0, 0.62 * k, 0.45 * k); hd.rotation.x = 1.25; neck.add(hd);
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.05 * k, (horse ? 0.16 : 0.3) * k, 5), mt(col)); T.track(ear.geometry);
    ear.position.set(sx * 0.07 * k, 0.8 * k, 0.28 * k); ear.rotation.x = -0.2; neck.add(ear);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025 * k, 6, 5), mt('#1a120c')); T.track(eye.geometry);
    eye.position.set(sx * 0.1 * k, 0.69 * k, 0.45 * k); neck.add(eye);
  }
  const mane = cap(0.05 * k, 0.8 * k, mt(dark)); mane.position.set(0, 0.34 * k, -0.04 * k); mane.rotation.x = 0.7; neck.add(mane);
  const tail = new THREE.Group(); tail.position.set(0, bodyY + 0.12 * k, -0.95 * k); body.add(tail);
  const tl = cap(0.06 * k, 0.7 * k, mt(dark)); tl.position.set(0, -0.3 * k, -0.04 * k); tail.add(tl);
  const legs = [];
  [[-1, 0.62], [1, 0.62], [-1, -0.62], [1, -0.62]].forEach(([sx, z]) => {
    const p = new THREE.Group(); p.position.set(sx * 0.17 * k, bodyY - 0.05 * k, z * k); body.add(p);
    const upper = cap(0.1 * k, legLen * 0.62, mt(col)); upper.position.y = -legLen * 0.29; p.add(upper);
    const kn = new THREE.Group(); kn.position.y = -legLen * 0.55; p.add(kn);
    const low = cap(0.07 * k, legLen * 0.6, mt(col)); low.position.y = -legLen * 0.3; kn.add(low);
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.075 * k, 0.085 * k, 0.07 * k, 8), mt(dark)); T.track(hoof.geometry);
    hoof.position.y = -legLen * 0.62; kn.add(hoof);
    legs.push({ p, kn });
  });
  g.userData = { legs, body, neck, tail, saddleY: bodyY + 0.34 * k, H: 1.5 * k, k };
  return g;
}

/** Pure gait. gait: 'stand' | 'walk' | 'gallop'; speed = cycles per second. */
export function poseAnimal(A, t, o = {}) {
  const U = A.userData, gait = o.gait || 'walk', ph = (t * (o.speed ?? 1) + (o.phase || 0)) * TAU;
  const amp = gait === 'gallop' ? 0.75 : gait === 'walk' ? 0.4 : 0;
  const order = gait === 'gallop' ? [0, 0.12, 0.5, 0.62] : [0, 0.5, 0.75, 0.25];
  U.legs.forEach((L, i) => {
    const a = Math.sin(ph + order[i] * TAU);
    L.p.rotation.x = amp * a;
    L.kn.rotation.x = amp * 0.9 * Math.max(0, -Math.cos(ph + order[i] * TAU));
  });
  U.body.position.y = gait === 'stand' ? 0 : (gait === 'gallop' ? 0.07 : 0.025) * U.k * Math.abs(Math.sin(ph));
  U.body.rotation.x = gait === 'gallop' ? 0.04 * Math.sin(ph) : 0;
  U.neck.rotation.x = gait === 'gallop' ? 0.3 + 0.1 * Math.sin(ph) : 0.05 * Math.sin(ph * 0.5);
  U.tail.rotation.x = 0.35 + (gait === 'gallop' ? 0.5 : 0.12 * Math.sin(ph));
}

/** Two-wheeled cart for a donkey (faces +z, ground at y = 0). userData.wheels[] spin about x. */
export function cart(T, o = {}) {
  const { THREE } = T;
  const g = new THREE.Group();
  const wood = K.mat(T, o.wood || '#7a5232', { flat: false }), dark = K.mat(T, '#5a3a22', { flat: false });
  const bed = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 1.9), wood); T.track(bed.geometry);
  bed.position.set(0, 0.78, 0); bed.castShadow = true; g.add(bed);
  for (const sx of [-1, 1]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 1.9), wood); T.track(side.geometry);
    side.position.set(sx * 0.62, 1.0, 0); g.add(side);
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 6), dark); T.track(sh.geometry);
    sh.rotation.x = Math.PI / 2; sh.position.set(sx * 0.4, 0.82, 2.0); g.add(sh);
  }
  const wheels = [];
  for (const sx of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(sx * 0.78, 0.5, 0); g.add(w);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.09, 14), wood); T.track(disc.geometry);
    disc.rotation.z = Math.PI / 2; disc.castShadow = true; w.add(disc);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.16, 8), dark); T.track(hub.geometry);
    hub.rotation.z = Math.PI / 2; w.add(hub);
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.9), dark); T.track(spoke.geometry);
    spoke.position.x = sx * 0.06; w.add(spoke);
    wheels.push(w);
  }
  // sacks on the bed
  const sack = K.mat(T, '#c8b48a', { flat: false });
  [[-0.3, 0.2], [0.3, -0.3], [0, 0.65]].forEach(([x, z]) => {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), sack); T.track(s.geometry);
    s.scale.set(1, 0.8, 1.1); s.position.set(x, 1.0, z); s.castShadow = true; g.add(s);
  });
  g.userData = { wheels };
  return g;
}

// ---------------------------------------------------------------------------------------
// props
// ---------------------------------------------------------------------------------------

/** Olive wreath: green ring of leaves lying flat (y up), radius ~0.13. */
export function wreath(T) {
  const { THREE } = T;
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.016, 6, 22), K.mat(T, '#5a4a2a', { flat: false })); T.track(ring.geometry);
  ring.rotation.x = Math.PI / 2; g.add(ring);
  const lg = new THREE.SphereGeometry(0.03, 6, 5); T.track(lg);
  const leaves = new THREE.InstancedMesh(lg, K.mat(T, '#7a9a4a', { flat: false }), 22);
  const d = new THREE.Object3D();
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * TAU;
    d.position.set(Math.cos(a) * 0.135, 0.01 * (i % 2), Math.sin(a) * 0.135);
    d.rotation.set(0, -a, 0.3 * (i % 2 ? 1 : -1)); d.scale.set(2.4, 0.4, 0.9);
    d.updateMatrix(); leaves.setMatrixAt(i, d.matrix);
  }
  g.add(leaves);
  return g;
}

/** Friendly theatre mask (disc with a painted face). mood 'happy' | 'sad' (a gentle funny-sad one). */
export function mask(T, mood = 'happy', size = 0.46) {
  const { THREE } = T;
  const tex = T.canvasTexture(256, 256, (c) => {
    c.clearRect(0, 0, 256, 256);
    c.fillStyle = mood === 'happy' ? '#f0dcae' : '#d8dcc8';
    c.strokeStyle = '#3a2a1a'; c.lineWidth = 7;
    c.beginPath(); c.ellipse(128, 130, 98, 112, 0, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = '#3a2616';
    c.beginPath(); c.ellipse(128, 40, 90, 34, 0, Math.PI, TAU); c.fill();
    c.fillStyle = '#1e140c';
    c.beginPath(); c.ellipse(88, 112, 19, mood === 'happy' ? 17 : 22, 0, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(168, 112, 19, mood === 'happy' ? 17 : 22, 0, 0, TAU); c.fill();
    c.lineWidth = 8; c.strokeStyle = '#3a2616'; c.lineCap = 'round';
    c.beginPath();
    if (mood === 'happy') { c.moveTo(60, 78); c.quadraticCurveTo(88, 62, 114, 76); c.moveTo(142, 76); c.quadraticCurveTo(168, 62, 196, 78); }
    else { c.moveTo(60, 86); c.quadraticCurveTo(90, 72, 116, 62); c.moveTo(140, 62); c.quadraticCurveTo(166, 72, 196, 86); }
    c.stroke();
    c.beginPath(); c.lineWidth = 10; c.strokeStyle = '#8a2a1a';
    if (mood === 'happy') { c.moveTo(70, 168); c.quadraticCurveTo(128, 232, 186, 168); }
    else { c.moveTo(82, 200); c.quadraticCurveTo(128, 168, 174, 200); }
    c.stroke();
    c.fillStyle = 'rgba(210,110,90,0.5)';
    c.beginPath(); c.ellipse(60, 160, 18, 12, 0, 0, TAU); c.ellipse(196, 160, 18, 12, 0, 0, TAU); c.fill();
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide }));
  T.track(m.geometry); T.track(m.material);
  return m;
}

/** Double pipe: two thin reeds in a V, hand-local -y points away from the mouth (attach to 'head'). */
export function pipes(T) {
  const { THREE } = T;
  const g = new THREE.Group();
  const m = K.mat(T, '#8a6a3a', { flat: false });
  for (const sx of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.5, 6), m); T.track(p.geometry);
    p.rotation.set(Math.PI / 2 + 0.5, 0, sx * 0.22);
    p.position.set(sx * 0.07, -0.06, 0.3);
    g.add(p);
  }
  return g;
}

/** Wooden rammer standing on its head: origin at the foot (y 0), top at 1.5. */
export function rammer(T) {
  const { THREE } = T;
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.5, 7), K.mat(T, '#8a5e34', { flat: false })); T.track(shaft.geometry);
  shaft.position.y = 0.75; shaft.castShadow = true;
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.26, 9), K.mat(T, '#7a7468', { flat: false })); T.track(head.geometry);
  head.position.y = 0.13; head.castShadow = true;
  g.add(shaft, head);
  return g;
}

/** Earth basket. Origin at the bottom. */
export function basket(T, o = {}) {
  const { THREE } = T;
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.3, 10, 1, true), K.mat(T, '#b8964e', { flat: false, side: THREE.DoubleSide })); T.track(b.geometry);
  b.position.y = 0.15; g.add(b);
  if (o.earth !== false) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.23, 9, 6, 0, TAU, 0, Math.PI / 2), K.mat(T, o.earth || '#a07a4a', { flat: false })); T.track(e.geometry);
    e.position.y = 0.27; e.scale.y = 0.55; g.add(e);
  }
  return g;
}

/** Carrying pole (yoke) with two baskets on short cords; origin at the neck, along x. */
export function yoke(T) {
  const { THREE } = T;
  const g = new THREE.Group();
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.5, 6), K.mat(T, '#8a5e34', { flat: false })); T.track(rod.geometry);
  rod.rotation.z = Math.PI / 2; g.add(rod);
  for (const sx of [-1, 1]) {
    const b = basket(T); b.position.set(sx * 0.62, -0.62, 0); g.add(b);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.6, 4), K.mat(T, '#6a5230')); T.track(c.geometry);
    c.position.set(sx * 0.62, -0.32, 0); g.add(c);
  }
  return g;
}

/** Short blunt torch with a flame (hand local: extends along -y from the fist). g.userData.flame = glow sprite. */
export function torch(T) {
  const { THREE } = T;
  const g = new THREE.Group();
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.5, 6), K.mat(T, '#6a4a2a', { flat: false })); T.track(stick.geometry);
  stick.position.y = -0.18; g.add(stick);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), K.mat(T, '#3a2a1a', { flat: false })); T.track(head.geometry);
  head.position.y = -0.46; g.add(head);
  const glow = T.glow('#ffb050', 0.9, 0.9); glow.position.y = -0.56; g.add(glow);
  g.userData.flame = glow;
  return g;
}

/** Small mallet (hand local, head across). */
export function mallet(T) {
  const { THREE } = T;
  const g = new THREE.Group();
  const h = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.3, 6), K.mat(T, '#8a5e34', { flat: false })); T.track(h.geometry);
  h.position.y = -0.1; g.add(h);
  const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 8), K.mat(T, '#6a5a40', { flat: false })); T.track(hd.geometry);
  hd.rotation.z = Math.PI / 2; hd.position.y = -0.26; g.add(hd);
  return g;
}

/** Cylinder rope between two world points; setRope(R, a, b) is pure. */
export function rope(T, o = {}) {
  const { THREE } = T;
  const geo = new THREE.CylinderGeometry(o.r ?? 0.02, o.r ?? 0.02, 1, 5);
  T.track(geo);
  const m = new THREE.Mesh(geo, K.mat(T, o.color || '#b89a64', { flat: false }));
  m.userData = { a: new THREE.Vector3(), b: new THREE.Vector3(), q: new THREE.Quaternion(), up: new THREE.Vector3(0, 1, 0) };
  return m;
}
export function setRope(R, a, b) {
  const U = R.userData;
  U.a.set(a[0], a[1], a[2]); U.b.set(b[0], b[1], b[2]);
  U.b.sub(U.a);
  const len = Math.max(1e-4, U.b.length());
  R.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  R.scale.set(1, len, 1);
  R.quaternion.setFromUnitVectors(U.up, U.b.multiplyScalar(1 / len));
}

/**
 * Billboard smoke puffs: ONE InstancedMesh of camera-facing planes. setSmoke(S, cam, t, o) is pure in
 * (t, camera pose). o: {x, y, z (base), rise (m), n shown, a (0..1 strength), spread, sky '#hex' for fade}.
 */
export function smoke(T, n = 16, color = '#6a6460') {
  const { THREE } = T;
  const tex = K.puffTex(T, 'c08b-smoke', '255,255,255');
  const geo = new THREE.PlaneGeometry(1, 1); T.track(geo);
  const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.8, fog: true, color });
  T.track(m);
  const im = new THREE.InstancedMesh(geo, m, n);
  im.frustumCulled = false;
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) im.setColorAt(i, c.set('#ffffff'));
  im.userData = { n, d: new THREE.Object3D() };
  return im;
}
/** Place the puffs of one column. `list` = [{x, y, z, a, k}]: base, strength, phase offset. */
export function setSmoke(S, camera, t, list, o = {}) {
  const U = S.userData, d = U.d;
  const per = Math.floor(U.n / list.length);
  let idx = 0;
  list.forEach((L) => {
    for (let j = 0; j < per; j++, idx++) {
      const u = (((t * (o.speed ?? 0.35) + j / per + (L.k || 0)) % 1) + 1) % 1;       // life 0..1
      const on = L.a > 0.01 ? 1 : 0;
      const sz = (o.size ?? 2.2) * (0.5 + 1.8 * u) * on;
      d.quaternion.copy(camera.quaternion);
      d.position.set(L.x + (o.drift ?? 4) * u * u + 0.4 * Math.sin(j * 1.9 + t), L.y + (o.rise ?? 22) * u, L.z + 0.4 * Math.cos(j * 2.3));
      d.scale.set(sz * L.a, sz * L.a, 1);
      d.updateMatrix(); S.setMatrixAt(idx, d.matrix);
    }
  });
  for (; idx < U.n; idx++) { d.scale.set(0.0001, 0.0001, 1); d.updateMatrix(); S.setMatrixAt(idx, d.matrix); }
  S.instanceMatrix.needsUpdate = true;
}

// ---------------------------------------------------------------------------------------
// geometry
// ---------------------------------------------------------------------------------------

/** Arcade bay: a rectangle (w x h) with an arched opening, extruded `depth` (centred on z, base y = 0). */
export function archBay(T, { w = 3.4, h = 6, aw = 2, ah = 3.6, depth = 1.2 } = {}) {
  const { THREE } = T;
  const sh = new THREE.Shape();
  sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, h); sh.lineTo(-w / 2, h); sh.lineTo(-w / 2, 0);
  const hole = new THREE.Path();
  const r = aw / 2, yb = 0;
  hole.moveTo(-r, yb); hole.lineTo(-r, ah - r); hole.absarc(0, ah - r, r, Math.PI, 0, true); hole.lineTo(r, yb); hole.lineTo(-r, yb);
  sh.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 8 });
  g.translate(0, 0, -depth / 2);
  return T.track(g);
}

/** Palette helper: a preset with overrides. */
export const pal = (name, patch = {}) => ({ ...K.preset(name), ...patch });
