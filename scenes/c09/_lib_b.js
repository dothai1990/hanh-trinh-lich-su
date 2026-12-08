/**
 * scenes/c09/_lib_b.js — chapter-9 helpers of the "A+B people" build of c09s03 (people upgrade), c09s05 and
 * c09s06 (mode '3d', js/core/three3d.js; user decision 2026-10-16).
 *
 * Role:      everything the three scenes need beyond the shared kit js/fx3d/ (which none of them may edit):
 *            (A) factories + pose helpers for the CC0 Quaternius glTF crowd people (assets/models/
 *            quaternius-uac/, recoloured per role), (B) hero builders and the era-specific poses the kit
 *            lacks (sit on a mat, read, point, raise both hands, toast, drum, row, mallet, shoulder pole,
 *            ride, lie in a hammock), small prop builders (pole + baskets, hammock, mallet, oar, scroll,
 *            cup, peach branch, drum on a stand, lantern, tent, bucket), a rounded horse and buffalo, a
 *            map painter, and the usual easing / recap-sfx helpers (copied from scenes/c10/_lib.js,
 *            rule 22). The kit's characters.js is NOT edited: the missing poses are applied AFTER
 *            K.poseCharacter on the round person's joints (userData.J) or on glTF bones (`bones`).
 * Inputs:    T (three host); K = js/fx3d/index.js; scene time t (seconds) for the pose setters.
 *            The four glTF models are parsed at module top level (top-level await of
 *            K.preloadCharacters, init3d is synchronous); a missing file falls back to the rounded person.
 * Outputs:   THREE objects built once in init3d; pure pose setters called from render3d.
 * API:       M, modelsMissing()                       parsed glTF entries
 *            aPerson(T, kind, o)  kind 'worker'|'casual'|'female'|'elder' -> glTF character (A)
 *            bPerson(T, kind, o)  kind 'thuong'|'hungdao'|'quangtrung'|'nguoc'|'elder'|'elderw'|'carrier'|
 *                                 'drummer'|'rider'|'ngohan'|'ngo' -> rounded person (B) with beard/cape/bun
 *            poseA(C, name, t, o) names stand walk run carry cheer sit sitUp dig bow row
 *            poseB(C, name, t, o) names stand walk run carry wave sit sitFloor read talk point raise toast
 *                                 drum row mallet pole ride lie
 *            props: poleProp, hammockProp, malletProp, oarProp, stickProp, scrollProp, cupProp, peachProp,
 *                   trowelProp, bucketProp, drumStand, lanternProp, tentProp, matTile, horseR + poseHorseR,
 *                   buffaloR + poseBuffaloR, pennantFlag, mapTexture
 *            popS, outQuad, inOut, recapSfx
 * Invariants: PURE and deterministic: every pose setter resets every joint it owns each call (poseB first
 *            calls the kit's K.poseCharacter, which resets all joints; poseA never resets glTF bones, see
 *            characters.js "Determinism gotcha"); randomness only through T.rng in builders. People hold
 *            tools only (poles, oars, mallets, sticks, cups, branches, scrolls), never weapons (rule 42).
 * Failure:   builders throw only on a broken THREE; a missing glTF model gives the rounded fallback.
 */
import * as K from '../../js/fx3d/index.js';

const { TAU, clamp, lerp, sseg, seg } = K;
export { TAU, clamp, lerp };

// ---------------------------------------------------------------------------------------
// small maths (copy of scenes/c10/_lib.js, rule 22)
// ---------------------------------------------------------------------------------------
/** Pop-in scale 0..~1.12..1 (easeOutBack) starting at `at`, lasting `d` seconds. */
export function popS(t, at, d = 0.5) {
  const k = clamp((t - at) / d, 0, 1);
  if (k <= 0) return 0;
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2);
}
export const outQuad = (k) => 1 - (1 - clamp(k, 0, 1)) ** 2;
export const inOut = (k) => { const x = clamp(k, 0, 1); return x < 0.5 ? 2 * x * x : 1 - ((-2 * x + 2) ** 2) / 2; };
/** Sfx cue helper for the recap beat. */
export const recapSfx = (n, d) => Array.from({ length: Math.min(6, n) }, (_, i) => (
  { at: +(0.4 + 0.42 * i).toFixed(2), name: 'pop', opts: { vol: 0.28, pitch: 0.9 + 0.09 * i } }
)).concat([{ at: +(d - 2.4).toFixed(1), name: 'chime', opts: { vol: 0.28 } }]);

// ---------------------------------------------------------------------------------------
// glTF models (A)
// ---------------------------------------------------------------------------------------
const DIR = 'assets/models/quaternius-uac/';
export const M = await K.preloadCharacters({
  worker: DIR + 'Worker_Male.glb', casual: DIR + 'Casual_Male.glb', kimono: DIR + 'Kimono_Male.glb', female: DIR + 'Casual2_Female.glb',
});
export const modelsMissing = () => Object.values(M).some((e) => !e);

export const SKIN = ['#b5774a', '#a8683e', '#c08a5a', '#9a6038', '#b9824f'];
const CLOTH = ['#6a4a2e', '#2e3a5a', '#d8cba8', '#5a4a30', '#3a4a3a', '#8a6a3c'];
const PANTS = ['#3a2c20', '#2a2e40', '#4a3a28', '#2e2a22'];

/** A: recoloured Quaternius character. kind: worker | casual | female | elder. o: {height, i, skin, cloth, cloth2, pants, hat, band}. */
export function aPerson(T, kind, o = {}) {
  const i = o.i ?? 0;
  const H = o.height ?? (kind === 'female' ? 1.55 : 1.62);
  const skin = o.skin || SKIN[i % SKIN.length];
  const cloth = o.cloth || CLOTH[i % CLOTH.length];
  const cloth2 = o.cloth2 || CLOTH[(i + 2) % CLOTH.length];
  const pants = o.pants || PANTS[i % PANTS.length];
  const fb = { skin, kilt: cloth, top: cloth2 };
  if (kind === 'worker') {
    return K.gltfCharacter(T, M.worker, { height: H, colors: { Skin: skin, Shirt: cloth, Vest: cloth2, Pants: pants, Hat: o.hat || '#c8a040' }, hide: o.hat ? [] : ['Hat'], fallback: fb });
  }
  if (kind === 'elder') {
    return K.gltfCharacter(T, M.kimono, { height: H, colors: { Skin: skin, Clothes: o.cloth || '#e8e0cc', Band: o.band || '#7a5a34' }, fallback: { skin, robe: o.cloth || '#e8e0cc', hair: '#e8e8e8' } });
  }
  const entry = kind === 'female' ? M.female : M.casual;
  return K.gltfCharacter(T, entry, { height: H, colors: { Skin: skin, Shirt: cloth, Pants: pants, Belt: o.belt || '#3a2a1a', Hair: o.hair || '#1e140c' }, fallback: fb });
}

// ---------------------------------------------------------------------------------------
// B: rounded heroes
// ---------------------------------------------------------------------------------------
const HERO = {
  thuong: { height: 1.7, skin: '#c8935f', robe: '#e6cf74', wrap: '#d8b040', band: '#8a6a20', belt: '#8a6a20', beard: '#f0f0f0' },
  hungdao: { height: 1.76, skin: '#bf8a58', robe: '#2a3f78', wrap: '#1c2650', band: '#c8a040', belt: '#c8a040', beard: '#2a1a10' },
  quangtrung: { height: 1.74, skin: '#b5774a', robe: '#b8862a', wrap: '#7a4a28', band: '#e0b84a', belt: '#e0b84a', cape: '#8a5a22' },
  ngo: { height: 1.78, skin: '#b5774a', robe: '#4a4a62', wrap: '#2a2a3a', band: '#c8a040', belt: '#c8a040', cape: '#2e3a5a' },
  nguoc: { height: 1.7, skin: '#b5774a', kilt: '#3a2c20', top: '#6a4a2e', wrap: '#8a6a3c' },
  elder: { height: 1.62, skin: '#c0885a', robe: '#e8e0cc', hair: '#ececec', beard: '#f2f2f2' },
  elderw: { height: 1.6, skin: '#c0885a', robe: '#8a6a44', hair: '#e4e4e4', beard: '#f2f2f2' },
  carrier: { height: 1.62, skin: '#a8683e', top: '#6a4a2e', kilt: '#3a2c20', wrap: '#a89870' },
  drummer: { height: 1.66, skin: '#a8683e', top: '#3a4a6a', kilt: '#3a2c20', wrap: '#8a6a3c' },
  rider: { height: 1.66, skin: '#a8683e', top: '#6a5a2e', kilt: '#3a2c20', wrap: '#3a3a30' },
  ngohan: { height: 1.6, skin: '#d2a070', robe: '#c86a8c', hair: '#150d08', bun: '#150d08', belt: '#e0b84a' },
};

/** B: rounded person with the era extras. kind: see HERO. o overrides makeRoundPerson options (+ beard/cape/bun/kid). */
export function bPerson(T, kind, o = {}) {
  const { THREE } = T;
  const P = { ...(HERO[kind] || HERO.nguoc), ...o };
  const C = K.makeRoundPerson(T, { height: P.height, kid: P.kid, skin: P.skin, top: P.top ?? P.robe ?? null, kilt: P.robe ? undefined : P.kilt, robe: P.robe || null, wrap: P.wrap || null, band: P.band, hair: P.hair, belt: P.belt, outline: o.outline });
  const J = C.userData.J, s = J.s, Pp = J.P;
  const hr = Pp.head * s;
  if (P.beard) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), K.mat(T, P.beard, { flat: false }));
    b.scale.set(hr * 0.55, hr * 0.85, hr * 0.4); b.position.set(0, -hr * 0.78, hr * 0.5); b.castShadow = false;
    J.head.add(b);
  }
  if (P.bun) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), K.mat(T, P.bun, { flat: false }));
    b.scale.set(hr * 0.5, hr * 0.42, hr * 0.46); b.position.set(0, hr * 0.5, -hr * 0.85);
    J.head.add(b);
  }
  if (P.cape) {
    const cg = new THREE.Group();
    const geo = new THREE.CylinderGeometry(0.2 * s * 0.62, 0.3 * s * 0.62, 0.62 * s * 0.9, 12, 1, true, Math.PI * 0.6, Math.PI * 0.8);
    geo.translate(0, -0.28 * s, 0);
    const cm = new THREE.Mesh(geo, K.mat(T, P.cape, { flat: false, side: THREE.DoubleSide }));
    cg.add(cm);
    cg.position.set(0, (Pp.torso - 0.03) * s, -0.01 * s);
    J.waist.add(cg);
    C.userData.cape = cg;
  }
  if (P.robe) {          // cloth pool that hides folded legs of a seated person (shown by poseB 'sitFloor'/'sit')
    const pile = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), K.mat(T, P.robe, { flat: false }));
    pile.scale.set(0.34 * s * 0.62, 0.1 * s * 0.62, 0.36 * s * 0.62); pile.position.set(0, 0.06 * s * 0.62, 0.14 * s);
    pile.visible = false;
    C.add(pile);
    C.userData.pile = pile;
  }
  C.userData.hero = kind;
  return C;
}

// ---------------------------------------------------------------------------------------
// pose helpers
// ---------------------------------------------------------------------------------------
const sin = Math.sin, cos = Math.cos;
const armSet = (R, fwd, out, elbow, side) => { R.sh.rotation.set(-fwd, 0, side * out); R.el.rotation.set(-elbow, 0, 0); R.hand.rotation.set(0, 0, 0); };
const legSet = (L, fwd, knee, spread = 0) => { L.hip.rotation.set(-fwd, 0, spread); L.knee.rotation.set(Math.max(0, knee), 0, 0); };

/**
 * B pose setter. Extra names on top of the kit: sitFloor, read, talk, point, raise, toast, drum, row, mallet,
 * pole, ride, lie. o: {speed, phase, seat, lean, dir (point yaw), frame (mallet 0..2), k (blend 0..1 for 'rise')}.
 */
export function poseB(C, name, t, o = {}) {
  const kit = ['stand', 'walk', 'run', 'wave', 'sit', 'carry', 'hoe', 'pull'];
  const base = kit.includes(name) ? name : name === 'sitFloor' || name === 'row' || name === 'ride' ? 'sit' : 'stand';
  K.poseCharacter(C, base, t, { speed: o.speed, phase: o.phase, seat: o.seat, lean: o.lean || 0, amount: o.amount });
  const J = C.userData.J, P = J.P, s = J.s;
  const [aL, aR] = J.arms, [lL, lR] = J.legs;
  const ph = (t * (o.speed ?? 1) + (o.phase || 0)) * TAU;
  const pile = C.userData.pile;
  if (pile) pile.visible = name === 'sitFloor' || (name === 'sit' && o.seat !== undefined && o.seat < 0.3);
  switch (name) {
    case 'sitFloor': {
      J.hips.position.y = (o.seat ?? 0.1) + P.legR * s;
      legSet(lL, 1.25, 2.5, 0.5); legSet(lR, 1.15, 2.4, -0.5);
      J.waist.rotation.x = 0.04 + 0.012 * sin(t * 1.7 + (o.phase || 0));
      armSet(aL, 0.45, 0.06, 1.05, -1); armSet(aR, 0.45, 0.06, 1.05, 1);
      if (o.read) { armSet(aL, 0.95, 0.12, 1.4, -1); armSet(aR, 0.95, 0.12, 1.4, 1); J.head.rotation.x = 0.3; J.waist.rotation.x = 0.14; }
      break;
    }
    case 'read': {
      armSet(aL, 0.95, 0.12, 1.4, -1); armSet(aR, 0.95, 0.12, 1.4, 1);
      J.head.rotation.x = 0.3;
      if (o.seat !== undefined) { J.hips.position.y = o.seat + P.legR * s; legSet(lL, 1.5, 1.5); legSet(lR, 1.45, 1.45); J.waist.rotation.x = 0.12; }
      break;
    }
    case 'talk': {          // seated or standing speaker: one open palm out, a small nod
      const g = 0.5 + 0.5 * sin(ph);
      armSet(aR, 0.95 + 0.25 * g, 0.2, 0.7, 1); armSet(aL, 0.5, 0.08, 1.0, -1);
      J.head.rotation.x = 0.06 + 0.08 * sin(ph * 1.7); J.head.rotation.y = 0.1 * sin(ph * 0.6);
      if (o.seat !== undefined) { J.hips.position.y = (o.seat) + P.legR * s; legSet(lL, 1.5, 1.5); legSet(lR, 1.45, 1.45); }
      break;
    }
    case 'point': {          // right arm out toward o.dir (yaw about Y, rad; the body turns, the arm points forward)
      J.waist.rotation.y = o.dir || 0;
      armSet(aR, 1.45, 0.1, 0.12, 1); armSet(aL, 0.1, 0.1, 0.2, -1);
      J.head.rotation.y = (o.dir || 0) * 0.4;
      break;
    }
    case 'raise': {          // both hands up and open
      const w = 0.1 * sin(ph * 1.3);
      armSet(aL, 0.25, 2.55 + w, 0.2, -1); armSet(aR, 0.25, 2.55 - w, 0.2, 1);
      J.head.rotation.x = -0.12;
      break;
    }
    case 'toast': {          // one arm up with a cup, the other on the hip
      armSet(aR, 2.0 + 0.1 * sin(ph), 0.25, 1.0, 1); armSet(aL, 0.35, 0.3, 1.4, -1);
      J.head.rotation.x = -0.08;
      break;
    }
    case 'drum': {           // both arms alternate strikes forward-down
      const a = sin(ph * 2), b = sin(ph * 2 + Math.PI);
      armSet(aL, 1.0 + 0.4 * Math.max(0, a), 0.15, 1.1 - 0.4 * Math.max(0, a), -1);
      armSet(aR, 1.0 + 0.4 * Math.max(0, b), 0.15, 1.1 - 0.4 * Math.max(0, b), 1);
      J.waist.rotation.x = 0.08 + 0.06 * Math.max(0, a, b);
      legSet(lL, 0.1, 0.1); legSet(lR, -0.1, 0.1);
      break;
    }
    case 'row': {            // seated on a thwart, legs forward, both hands on one oar, stroke from phase
      J.hips.position.y = (o.seat ?? 0.42) + P.legR * s;
      legSet(lL, 1.5, 0.5, 0.12); legSet(lR, 1.5, 0.5, -0.12);
      const st = 0.5 + 0.5 * cos(ph);     // 1 = oar pulled in, 0 = reach out
      J.waist.rotation.x = lerp(0.42, -0.28, st);
      armSet(aL, lerp(1.25, 0.55, st), 0.12, lerp(0.15, 1.45, st), -1); armSet(aR, lerp(1.25, 0.55, st), 0.12, lerp(0.15, 1.45, st), 1);
      break;
    }
    case 'mallet': {         // two-hand overhead swing, o.frame 0 (up) / 1 (down-swing) / 2 (strike)
      const f = o.frame ?? 0;
      const fw = [2.85, 2.1, 1.3][f], el = [0.3, 0.3, 0.2][f], lean = [-0.12, 0.2, 0.42][f];
      armSet(aL, fw, 0.16, el, -1); armSet(aR, fw, 0.16, el, 1);
      J.waist.rotation.x = lean;
      J.head.rotation.x = -lean * 0.6;
      legSet(lL, 0.28, 0.2); legSet(lR, -0.2, 0.18);
      J.hips.position.y = P.hip * s - 0.02 * s;
      break;
    }
    case 'pole': {           // walks with a pole on the +x shoulder; o.carry ('both' = two-person log)
      const w = sin(ph), st = 0.34;
      legSet(lL, w * st, 0.5 * Math.max(0, -cos(ph))); legSet(lR, -w * st, 0.5 * Math.max(0, cos(ph)));
      J.hips.position.y = P.hip * s - 0.015 * s + Math.abs(cos(ph)) * 0.016 * s;
      const up = (o.side ?? 1) < 0 ? aL : aR, free = up === aR ? aL : aR, sd = up === aR ? 1 : -1;
      J.waist.rotation.set(0.06, 0, -0.1 * sd);
      armSet(up, 2.45, 0.28, 2.0, sd);                              // hand up to the pole on the shoulder
      armSet(free, 0.5 + 0.2 * w, 0.12, 0.35, -sd);
      break;
    }
    case 'ride': {           // astride: the root origin is the saddle surface, legs hang either side
      J.hips.position.y = P.legR * s + 0.02;
      legSet(lL, 0.85, 1.25, 0.42); legSet(lR, 0.85, 1.25, -0.42);
      J.waist.rotation.x = o.lean ?? 0.22;
      J.head.rotation.x = -0.15;
      armSet(aL, 0.85, 0.12, 0.85, -1); armSet(aR, 0.85, 0.12, 0.85, 1);
      break;
    }
    case 'lie': {            // lying on the back (the caller rotates the root); arms folded, legs straight
      J.waist.rotation.x = 0;
      armSet(aL, 0.5, 0.1, 1.3, -1); armSet(aR, 0.5, 0.1, 1.3, 1);
      legSet(lL, 0.0, 0.05, 0.05); legSet(lR, 0.0, 0.05, -0.05);
      break;
    }
    case 'bow': {
      const k = o.k ?? 1;
      J.waist.rotation.x = 0.55 * k; J.head.rotation.x = 0.2 * k;
      armSet(aL, 0.5 * k, 0.1, 0.9 * k, -1); armSet(aR, 0.5 * k, 0.1, 0.9 * k, 1);
      break;
    }
    default: break;
  }
  // blend a sit-to-stand rise: o.rise = k (0 = sat, 1 = standing) is done by the caller through o.seat; nothing here
  const cape = C.userData.cape;
  if (cape) cape.rotation.x = 0.1 + 0.07 * sin(K.step(t, 8) * 3.1) + (name === 'walk' || name === 'pole' ? 0.12 : 0);
}

/** Linear blend of two B poses (joint by joint): used for a stepped sit-to-stand. Calls poseB twice. */
export function poseBBlend(C, nameA, nameB, k, t, oA = {}, oB = {}) {
  const J = C.userData.J;
  const joints = [J.body, J.hips, J.waist, J.head, ...J.legs.flatMap((l) => [l.hip, l.knee]), ...J.arms.flatMap((a) => [a.sh, a.el, a.hand])];
  poseB(C, nameA, t, oA);
  const A = joints.map((j) => [j.position.x, j.position.y, j.position.z, j.rotation.x, j.rotation.y, j.rotation.z]);
  poseB(C, nameB, t, oB);
  joints.forEach((j, i) => {
    const a = A[i];
    j.position.set(lerp(a[0], j.position.x, k), lerp(a[1], j.position.y, k), lerp(a[2], j.position.z, k));
    j.rotation.set(lerp(a[3], j.rotation.x, k), lerp(a[4], j.rotation.y, k), lerp(a[5], j.rotation.z, k));
  });
  if (C.userData.pile) C.userData.pile.visible = k < 0.5 && (nameA === 'sitFloor' || nameA === 'sit');
}

/**
 * A pose setter (glTF). Names: stand walk run carry runCarry cheer sit sitUp (sit, then StandUp at o.at, then Idle/cheer)
 * dig (kneel + trowel sway) bow (Idle + lean) row (seated + stroke bones). o: {speed, phase, at, lean, cheerAfter, bones}.
 */
const A_CLIP = { stand: 'Idle', walk: 'Walk', run: 'Run', carry: 'Walk_Carry', runCarry: 'Run_Carry', cheer: 'Victory' };
export const SIT_DROP = 0.42;   // metres (for a 1.62 m person): the SitDown clip sits on a ~0.55 m chair; this puts the seat on the floor
export function poseA(C, name, t, o = {}) {
  const hk = (C.userData.height || 1.62) / 1.62;
  if (C.userData.kind !== 'gltf') {      // rounded fallback of a missing model
    const m = { cheer: 'wave', runCarry: 'run', sitUp: t < (o.at ?? 0) ? 'sit' : 'stand', dig: 'hoe', bow: 'stand', row: 'sit' }[name] || name;
    K.poseCharacter(C, m, t, { speed: o.speed, phase: o.phase, lean: o.lean || 0, seat: o.seat ?? 0.12 });
    return 0;
  }
  if (A_CLIP[name]) { K.poseCharacter(C, 'stand', t, { clip: A_CLIP[name], speed: o.speed ?? 1, phase: o.phase || 0, lean: o.lean || 0, bones: o.bones }); return 0; }
  switch (name) {
    case 'sit': K.poseCharacter(C, 'sit', t, { lean: o.lean || 0, bones: o.bones }); return SIT_DROP * hk;
    case 'sitUp': {
      const at = o.at ?? 0;
      if (t < at) { K.poseCharacter(C, 'sit', t, { bones: o.bones }); return SIT_DROP * hk; }
      if (t < at + 1.29) { K.poseCharacter(C, 'stand', t, { clip: 'StandUp', speed: 1, phase: -at, bones: o.bones }); return SIT_DROP * hk * (1 - (t - at) / 1.29); }
      K.poseCharacter(C, 'stand', t, { clip: o.after || (o.cheerAfter ? 'Victory' : 'Idle'), speed: o.afterSpeed ?? 1, phase: (o.phase || 0) - (at + 1.29) * (o.afterSpeed ?? 1), bones: o.bones });
      return 0;
    }
    case 'dig': {          // PickUp frozen near its lowest point, with a small trowel sway
      const k = 0.5 + 0.1 * sin(t * 5 + (o.phase || 0));
      K.poseCharacter(C, 'stand', t, { clip: 'PickUp', speed: 0, phase: k, lean: o.lean || 0, bones: o.bones });
      return 0;
    }
    case 'bow': K.poseCharacter(C, 'stand', t, { clip: 'Idle', speed: 1, phase: o.phase || 0, lean: o.lean ?? 0.3 }); return 0;
    case 'row': {          // seated, the near arm pulls an oar: bone offsets per stroke (tuned from stills)
      const ph = (t * (o.speed ?? 1) + (o.phase || 0)) * TAU, st = 0.5 + 0.5 * cos(ph);
      K.poseCharacter(C, 'sit', t, { lean: lerp(0.28, -0.2, st), bones: { 'UpperArm.R': [lerp(-0.2, 0.9, st), 0, 0], 'UpperArm.L': [lerp(-0.2, 0.9, st), 0, 0], 'LowerArm.R': [lerp(0.1, -0.8, st), 0, 0], 'LowerArm.L': [lerp(0.1, -0.8, st), 0, 0] } });
      return o.seatDrop ?? 0.2 * hk;
    }
    default: K.poseCharacter(C, 'stand', t, { speed: o.speed, phase: o.phase });
  }
  return 0;
}

// ---------------------------------------------------------------------------------------
// props (local frame of a hand: -y along the forearm, +z forward) — see characters.js attach()
// ---------------------------------------------------------------------------------------
const cyl = (T, r0, r1, len, color, seg = 8, flat = false) => {
  const m = new T.THREE.Mesh(new T.THREE.CylinderGeometry(r0, r1, len, seg), K.mat(T, color, { flat }));
  m.castShadow = true; return m;
};

/** Mallet: handle continues the forearm, wooden head across the end. */
export function malletProp(T) {
  const { THREE } = T, g = new THREE.Group();
  const h = cyl(T, 0.025, 0.03, 1.0, '#7a5232'); h.position.y = -0.38;
  const head = cyl(T, 0.1, 0.1, 0.34, '#6a4426', 10); head.rotation.z = Math.PI / 2; head.position.y = -0.9;
  g.add(h, head); return g;
}
/** Oar held by one hand: loom along the forearm, flat blade at the end. */
export function oarProp(T, len = 2.2) {
  const { THREE } = T, g = new THREE.Group();
  const l = cyl(T, 0.02, 0.025, len, '#8a6a40'); l.position.y = -len / 2 + 0.2;
  const bl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.5, 0.025), K.mat(T, '#7a5a34')); bl.position.y = -len + 0.15;
  g.add(l, bl); return g;
}
/** Drumstick continuing the forearm. */
export function stickProp(T, len = 0.42) {
  const g = new T.THREE.Group(); const s = cyl(T, 0.014, 0.018, len, '#5a3c22', 6); s.position.y = -len / 2 + 0.05; g.add(s); return g;
}
/** Small cup (toast). */
export function cupProp(T) {
  const g = new T.THREE.Group(); const c = cyl(T, 0.045, 0.032, 0.08, '#d8c890', 10, false); c.position.y = -0.04; g.add(c); return g;
}
/** Blooming peach branch held in a hand (stem along the forearm, or `up` = stem rising from the fist), 3 blossom clusters on the tip (4 meshes). */
export function peachProp(T, n = 3, up = false) {
  const { THREE } = T, g = new THREE.Group();
  const sg = up ? 1 : -1;
  const st = cyl(T, 0.012, 0.018, 0.8, '#4a3020', 5); st.position.y = sg * 0.3; st.rotation.z = 0.12; g.add(st);
  const pm = K.mat(T, '#f4a0b8', { flat: false, emissive: '#3a1020' });
  const r = T.rng('peach-prop');
  for (let i = 0; i < Math.min(n, 4); i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.11 + 0.04 * r(), 8, 6), pm);
    b.position.set((r() - 0.5) * 0.2, sg * (0.5 + i * 0.13), (r() - 0.5) * 0.2); g.add(b);
  }
  return g;
}

/** Archaeologist's trowel. */
export function trowelProp(T) {
  const { THREE } = T, g = new THREE.Group();
  const h = cyl(T, 0.02, 0.02, 0.14, '#5a3a22', 6); h.position.y = -0.04;
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.16, 0.012), K.mat(T, '#b8b8c0', { metal: 0.5 })); b.position.y = -0.2;
  g.add(h, b); return g;
}
/** Bucket held in a hand (handle up from the fist). */
export function bucketProp(T, color = '#3a6a9a') {
  const { THREE } = T, g = new THREE.Group();
  const b = cyl(T, 0.15, 0.11, 0.26, color, 10); b.position.y = -0.3; g.add(b);
  const ar = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.008, 5, 12, Math.PI), K.mat(T, '#2a2a2a')); ar.position.y = -0.17; ar.rotation.z = 0; g.add(ar);
  return g;
}
/** Scroll across the chest (add it to J.waist of a reading person). */
export function scrollProp(T) {
  const { THREE } = T, g = new THREE.Group();
  const r = cyl(T, 0.035, 0.035, 0.52, '#e6d8b4', 10); r.rotation.z = Math.PI / 2; g.add(r);
  const e = cyl(T, 0.045, 0.045, 0.02, '#6a4a2a', 8); e.rotation.z = Math.PI / 2; e.position.x = 0.27; g.add(e);
  const e2 = e.clone(); e2.position.x = -0.27; g.add(e2);
  return g;
}
/** Shoulder pole with two hanging baskets (rice), pole along local z. Returns Group; add it to J.waist at the +x shoulder. */
export function poleProp(T, o = {}) {
  const { THREE } = T, g = new THREE.Group();
  const L = o.len ?? 1.7;
  const p = cyl(T, 0.022, 0.022, L, '#7a5a34', 6); p.rotation.x = Math.PI / 2; g.add(p);
  const bm = K.mat(T, o.basket || '#b08a50');
  for (const z of [-L / 2 + 0.1, L / 2 - 0.1]) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.2, 10), bm); b.position.set(0, -0.62, z); b.castShadow = true; g.add(b);
    const rope = cyl(T, 0.005, 0.005, 0.5, '#6a5a3a', 4); rope.position.set(0, -0.3, z); g.add(rope);
    const rice = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 6, 0, TAU, 0, Math.PI / 2), K.mat(T, '#efe6c0', { flat: false })); rice.position.set(0, -0.52, z); g.add(rice);
  }
  return g;
}
/** Hammock slung under a pole along z: {pole, cloth}. Local y = 0 at the pole; the sag reaches y = -0.80. */
export function hammockProp(T, len = 2.4) {
  const { THREE } = T, g = new THREE.Group();
  const p = cyl(T, 0.04, 0.04, len + 1.0, '#7a5a34', 8); p.rotation.x = Math.PI / 2; g.add(p);
  // a real hammock (review m17): a cloth slung from the pole, gathered to a point at both ends, sagging in the middle with a
  // U-shaped cross-section (it read as a log when it was a plain half-pipe). Lowest point y = -0.80, rim at the middle y = -0.46.
  const geo = new THREE.PlaneGeometry(1, 1, 10, 28);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) * 2, s = pos.getY(i) * 2;             // u, s in [-1, 1]: across / along the hammock
    const sag = 1 - s * s;                                       // 0 at the pole ends, 1 in the middle
    const w = 0.4 * (1 - 0.92 * Math.pow(Math.abs(s), 3.2));    // gathered ends
    pos.setXYZ(i, u * w, (-0.8 + 0.34 * u * u) * sag, s * len / 2);
  }
  geo.computeVertexNormals();
  T.track(geo);
  const cloth = new THREE.Mesh(geo, K.mat(T, '#b8603e', { flat: false, side: THREE.DoubleSide }));
  cloth.position.y = 0; g.add(cloth);
  for (const z of [-len / 2, len / 2]) {
    const rp = cyl(T, 0.008, 0.008, 0.2, '#5a4a30', 4); rp.position.set(0, -0.1, z * 0.98); g.add(rp);
  }
  g.userData.cloth = cloth;
  return g;
}
/** Bronze-and-wood war-drum on a stand (a plain festival drum, no weapons): body along x, skin facing +z. */
export function drumStand(T, r = 0.55) {
  const { THREE } = T, g = new THREE.Group();
  const body = cyl(T, r, r * 0.92, 0.7, '#7a3a24', 18, false); body.rotation.x = Math.PI / 2; body.position.y = 1.0; g.add(body);
  const skin = new THREE.Mesh(new THREE.CircleGeometry(r * 0.96, 18), K.mat(T, '#d8c89a', { flat: false })); skin.position.set(0, 1.0, 0.36); g.add(skin);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.96, 0.03, 6, 22), K.mat(T, '#c8a040')); rim.position.set(0, 1.0, 0.36); g.add(rim);
  for (const x of [-0.5, 0.5]) { const leg = cyl(T, 0.04, 0.05, 1.0, '#4a2e1a', 6); leg.position.set(x * r * 1.4, 0.5, 0); leg.rotation.z = x * 0.18; g.add(leg); }
  return g;
}
/** Paper-lantern: emissive body (add a T.glow sprite yourself). */
export function lanternProp(T, color = '#ffb860') {
  const { THREE } = T;
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.8, roughness: 0.6 }));
  m.scale.set(1, 1.2, 1); return m;
}
/** Plain canvas tent (cone/pyramid) of the army camp: no banner of the other side. */
export function tentProp(T, o = {}) {
  const { THREE } = T, g = new THREE.Group();
  const w = o.w ?? 3.2, h = o.h ?? 2.4;
  const m = new THREE.Mesh(new THREE.ConeGeometry(w * 0.72, h, 4), K.mat(T, o.color || '#b8a888'));
  m.rotation.y = Math.PI / 4; m.position.y = h / 2; m.castShadow = true; g.add(m);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.34, h * 0.5), K.mat(T, '#2a1e14')); fl.position.set(0, h * 0.25, w * 0.5 - 0.1); fl.rotation.x = -0.28; g.add(fl);
  return g;
}
/** Floor mat tile (straw). */
export function matTile(T, w = 1.2, d = 1.6, color = '#b89a60') {
  const m = new T.THREE.Mesh(new T.THREE.BoxGeometry(w, 0.04, d), K.mat(T, color));
  m.receiveShadow = true; return m;
}
/** Pennant on a pole: {g, pen} (swap pen.geometry from K.pennantGeos). */
export function pennantFlag(T, geos, mapTex, h = 3.0) {
  const { THREE } = T, g = new THREE.Group();
  const p = cyl(T, 0.03, 0.04, h, '#3a2a1a', 5); p.position.y = h / 2; g.add(p);
  const pen = new THREE.Mesh(geos[0], new THREE.MeshStandardMaterial({ map: mapTex, side: THREE.DoubleSide, roughness: 1 }));
  pen.position.set(0.6, h - 0.35, 0); g.add(pen);
  g.userData.pen = pen; return g;
}

// ---------------------------------------------------------------------------------------
// rounded animals (faces +x, hooves at y = 0)
// ---------------------------------------------------------------------------------------
/** Rounded horse: {legs[4] (upper pivots, .userData.lower), head, tail, saddleY}. */
export function horseR(T, o = {}) {
  const { THREE } = T, g = new THREE.Group();
  const col = K.mat(T, o.color || '#7a4a2c', { flat: false, rough: 0.85 }), dark = K.mat(T, o.mane || '#241810', { flat: false });
  const cap = (r, len, m) => { const x = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(0.01, len - 2 * r), 5, 12), m); x.castShadow = true; return x; };
  const body = cap(0.44, 1.95, col); body.rotation.z = Math.PI / 2; body.position.set(0, 1.2, 0); body.scale.set(1, 1, 0.9); g.add(body);
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 10), col); chest.position.set(0.72, 1.28, 0); chest.scale.set(0.9, 1.05, 0.9); g.add(chest);
  const rump = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), col); rump.position.set(-0.72, 1.26, 0); rump.scale.set(0.9, 1.0, 0.9); g.add(rump);
  const neck = cap(0.2, 0.9, col); neck.position.set(0.98, 1.75, 0); neck.rotation.z = -0.62; g.add(neck);
  const head = new THREE.Group(); head.position.set(1.28, 2.12, 0);
  const sk = cap(0.15, 0.66, col); sk.rotation.z = -1.15; sk.position.set(0.2, -0.1, 0); head.add(sk);
  const muz = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), dark); muz.position.set(0.42, -0.3, 0); head.add(muz);
  for (const z of [-0.08, 0.08]) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 5), dark); e.position.set(-0.04, 0.14, z); head.add(e); }
  g.add(head);
  const mane = cap(0.07, 0.95, dark); mane.position.set(0.86, 1.82, 0); mane.rotation.z = -0.62; mane.scale.set(0.6, 1, 1.2); g.add(mane);
  const tail = new THREE.Group(); tail.position.set(-1.12, 1.45, 0);
  const tl = cap(0.07, 0.8, dark); tl.position.y = -0.35; tail.add(tl); tail.rotation.z = 0.4; g.add(tail);
  const legs = [];
  for (const [x, z] of [[0.62, 0.22], [0.62, -0.22], [-0.62, 0.22], [-0.62, -0.22]]) {
    const up = new THREE.Group(); up.position.set(x, 1.05, z);
    const u = cap(0.13, 0.7, col); u.position.y = -0.3; up.add(u);
    const low = new THREE.Group(); low.position.y = -0.6;
    const l = cap(0.085, 0.62, col); l.position.y = -0.28; low.add(l);
    const hf = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), dark); hf.scale.set(1.15, 0.75, 1.15); hf.position.y = -0.6; low.add(hf);
    up.add(low); up.userData.lower = low; g.add(up); legs.push(up);
  }
  const sad = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 14), K.mat(T, o.cloth || '#b8862a', { flat: false })); sad.position.set(0.1, 1.64, 0); sad.scale.set(1.1, 1, 0.95); g.add(sad);
  g.userData = { legs, head, tail, saddleY: 1.66 };
  return g;
}
/** Pose the rounded horse: ph = gait phase (rad), amp 0..1. Returns body bounce (m). */
export function poseHorseR(H, ph, amp = 1, time = 0) {
  const U = H.userData, off = [0, Math.PI, Math.PI, 0];
  U.legs.forEach((leg, i) => {
    leg.rotation.z = sin(ph + off[i]) * 0.75 * amp;
    leg.userData.lower.rotation.z = -Math.max(0, sin(ph + off[i] + 1.2)) * 0.95 * amp;
  });
  U.tail.rotation.z = 0.35 + 0.12 * sin(time * 2.1 + ph * 0.5);
  U.head.rotation.z = 0.05 * sin(ph * 0.5) * amp - 0.05;
  return 0.06 * amp * Math.abs(sin(ph));
}
/** Rounded water buffalo (plough animal): {legs[4], head, tail}. */
export function buffaloR(T, o = {}) {
  const { THREE } = T, g = new THREE.Group();
  const col = K.mat(T, o.color || '#4c4a46', { flat: false, rough: 0.95 }), horn = K.mat(T, '#c8c0a8', { flat: false });
  const cap = (r, len, m) => { const x = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(0.01, len - 2 * r), 4, 10), m); x.castShadow = true; return x; };
  const body = cap(0.46, 1.9, col); body.rotation.z = Math.PI / 2; body.position.set(0, 0.98, 0); g.add(body);
  const head = new THREE.Group(); head.position.set(1.0, 0.82, 0);
  const sk = cap(0.2, 0.62, col); sk.rotation.z = -1.1; sk.position.set(0.18, -0.08, 0); head.add(sk);
  for (const z of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.035, 6, 14, Math.PI * 0.85), horn); h.rotation.set(Math.PI / 2, 0, z > 0 ? -0.3 : 0.3); h.position.set(0.02, 0.18, z * 0.16); h.rotation.y = z * 0.3; head.add(h); }
  g.add(head);
  const tail = new THREE.Group(); tail.position.set(-1.0, 1.1, 0);
  const tl = cap(0.04, 0.6, col); tl.position.y = -0.28; tail.add(tl); g.add(tail);
  const legs = [];
  for (const [x, z] of [[0.55, 0.26], [0.55, -0.26], [-0.55, 0.26], [-0.55, -0.26]]) {
    const up = new THREE.Group(); up.position.set(x, 0.72, z);
    const u = cap(0.11, 0.74, col); u.position.y = -0.36; up.add(u); g.add(up); legs.push(up);
  }
  g.userData = { legs, head, tail };
  return g;
}
export function poseBuffaloR(B, ph, amp = 1, time = 0) {
  const U = B.userData, off = [0, Math.PI, Math.PI, 0];
  U.legs.forEach((leg, i) => { leg.rotation.z = sin(ph + off[i]) * 0.5 * amp; });
  U.tail.rotation.z = 0.2 + 0.25 * sin(time * 2.3 + ph * 0.3);
  U.head.rotation.z = -0.1 + 0.05 * sin(ph * 0.5) * amp;
  return 0.03 * amp * Math.abs(sin(ph));
}

// ---------------------------------------------------------------------------------------
// canvas painting
// ---------------------------------------------------------------------------------------
/** Parchment base + soft edge burn (used by the map tiles). */
export function paintParchment(c, w, h, rng) {
  c.fillStyle = '#d8c398'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 700; i++) { c.fillStyle = `rgba(110,80,40,${0.03 + (i % 4) * 0.012})`; c.fillRect(rng() * w, rng() * h, 3, 2); }
}
export function paintEdge(c, w, h) {
  const e = c.createRadialGradient(w / 2, h / 2, h * 0.32, w / 2, h / 2, w * 0.62);
  e.addColorStop(0, 'rgba(60,35,10,0)'); e.addColorStop(1, 'rgba(60,35,10,0.6)');
  c.fillStyle = e; c.fillRect(0, 0, w, h);
  c.strokeStyle = 'rgba(80,50,20,0.7)'; c.lineWidth = 10; c.strokeRect(5, 5, w - 10, h - 10);
}
