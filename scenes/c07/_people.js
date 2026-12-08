/**
 * scenes/c07/_people.js — chapter-7 people for the three.js scenes c07s01..c07s05: the user's "A+B" rule
 * (AGENTS rule 43) in one place, replacing the flat silhouette sprites (C.bodySprite) with real 3D people.
 *
 * Role:      person(T, kind, frames, size, o) builds ONE 3D person that scenes drive exactly like the old
 *            stop-motion sprites: place(p, x, y, z, frameIndex, dir). A frame is a pose spec (a name or an
 *            object {p, ph, hold, holdL, baby, head, clip, f}); the frame index picks the spec, so the
 *            scenes keep their stepped 12 fps timing. Two kinds of body:
 *              B  rounded code people (js/fx3d/characters.js makeRoundPerson) for everything era-specific:
 *                 'lucy' (small, furry, brow + muzzle), 'habilis', 'erectus' (tall, hide vest, heavy brow),
 *                 'neander' (stocky, fur coat, heavy brow), 'sapiens' (ice-age and later people);
 *              A  CC0 Quaternius glTF characters (stock clips) for 'modern' scientists and for the
 *                 Homo sapiens walkers ('sapA', hide colours) that only walk/stand at mid distance.
 *            Plus hand props (staff, digging stick, torch, branch, stone, basket, baby, paddle, flute,
 *            needle, reed, notebook, root, twig) held in the hands / on the head, kept upright in the WORLD
 *            by an inverse-hand-rotation each frame, and a pose library for B people (ground sit, kneel,
 *            climb, knap, dig, cut, scrape, sew, flute, dance, paddle, gather, ...).
 * Inputs:    T (three host), kind, frames[], size (metres), o {kid, outline, tint}. place(): metres, dir =
 *            +1/-1 (face +x/-x, turned a little toward the camera) or {yaw} (radians, 0 = +z).
 * Outputs:   THREE.Group per person (userData.pp), pure setters. tipOf(p, kind) world position of a prop's
 *            marker (flame / ember point) for the glows the scenes keep.
 * Invariants: builders only in init3d; place() resets every joint it owns from (frame) each call (kit stand
 *            pose first), no randomness, no clock, no allocation per frame beyond three's own; nobody holds
 *            a weapon: sticks are blunt walking / digging / carrying sticks, stones are hammerstones that
 *            strike stones on the ground or lap (never raised toward anyone). Sitting people sit ON the
 *            support (ground, log, branch) because the caller passes the support's top as y.
 * Failure:   a glTF model that fails to load falls back to the rounded person (kit behaviour); an unknown
 *            pose name stands; a missing prop is skipped.
 */
import * as K from '../../js/fx3d/index.js';

const { TAU, clamp, lerp } = K;

// ---------------------------------------------------------------------------------------
// glTF models (A) — parsed once per page (cached per URL by the kit)
// ---------------------------------------------------------------------------------------
export const M = await K.preloadCharacters({
  worker: 'assets/models/quaternius-uac/Worker_Male.glb',
  casual: 'assets/models/quaternius-uac/Casual_Male.glb',
  kid: 'assets/models/quaternius-uac/Casual2_Female.glb',
});

// ---------------------------------------------------------------------------------------
// kinds
// ---------------------------------------------------------------------------------------
const FUR = '#9a7650';
const KINDS = {
  lucy: { fac: 1.0, skin: '#b48a62', top: FUR, kilt: FUR, hair: '#4a3424', brow: 1.0, muzzle: 1.0, head: 0.95, belt: null },
  habilis: { fac: 0.96, skin: '#b08660', top: '#8a6444', kilt: '#8a6444', hair: '#4a3424', brow: 0.9, muzzle: 0.7, head: 0.98, belt: null },
  erectus: { fac: 0.91, skin: '#a06a46', top: '#9a7a52', kilt: '#a8895c', hair: '#4e3420', brow: 1.1, muzzle: 0.3, head: 1.0, belt: '#5a4028' },
  sapiens: { fac: 0.97, skin: '#a8714a', top: '#8a6a48', kilt: '#9a7a52', hair: '#4a3020', brow: 0, muzzle: 0, head: 1.0, belt: '#5a4028' },
  neander: { fac: 0.97, skin: '#c29a7c', top: '#6a4c34', kilt: '#6a4c34', hair: '#6a4a2c', brow: 1.0, muzzle: 0.2, head: 1.02, belt: '#3a281a', robe: '#6a4c34', sleeves: true, stout: 1.1 },
  modern: { fac: 1.0, skin: '#b8805a', top: '#4a6a8a', kilt: '#b8a478', hair: '#3a2616', brow: 0, muzzle: 0, head: 1.0, belt: '#5a4028', wrap: '#d8c890' },
  sapA: { fac: 0.97, A: 'casual' },
};
const SKINS = ['#b8805a', '#c28a62', '#a8714a', '#c8946a'];
const TOPS = ['#8a6a48', '#a08460', '#7a5c3c', '#b49a72'];
const HAIRS = ['#4a3020', '#5a3a22', '#3e2818', '#52361e'];

const mod = (i, n) => ((i % n) + n) % n;
const norm = (f) => (typeof f === 'string' ? { p: f } : f);

// ---------------------------------------------------------------------------------------
// props (grip at the origin, -y along the forearm, built in metres for a 1.7 m adult)
// ---------------------------------------------------------------------------------------
const WOOD = '#7a5a38', WOOD_D = '#4a3422';

function rod(T, r0, r1, y0, y1, color, seg = 7) {
  const { THREE } = T;
  const m = new THREE.Mesh(T.track(new THREE.CylinderGeometry(r1, r0, y1 - y0, seg)), K.mat(T, color, { flat: false, rough: 0.9 }));
  m.position.y = (y0 + y1) / 2;
  m.castShadow = true;
  return m;
}
function ball(T, r, color, sx = 1, sy = 1, sz = 1) {
  const { THREE } = T;
  const m = new THREE.Mesh(T.track(new THREE.SphereGeometry(r, 12, 9)), K.mat(T, color, { flat: false, rough: 0.9 }));
  m.scale.set(sx, sy, sz);
  m.castShadow = true;
  return m;
}
function marker(T, g, x, y, z) {
  const o = new T.THREE.Object3D();
  o.position.set(x, y, z);
  g.add(o);
  g.userData.tip = o;
}

const PROPS = {
  // blunt walking stick (shoulder-high, a little crooked end)
  staff: { make: (T) => { const g = new T.THREE.Group(); g.add(rod(T, 0.026, 0.021, -0.88, 0.32, WOOD)); g.add(ball(T, 0.03, WOOD, 1, 0.8, 1)).position.y = 0.33; return g; }, want: [-0.1, 0, 0] },
  // carried pole (longer, blunt)
  pole: { make: (T) => { const g = new T.THREE.Group(); g.add(rod(T, 0.028, 0.022, -0.9, 0.7, WOOD)); return g; }, want: [-0.06, 0, 0] },
  // digging stick: blunt end into the ground
  dig: { make: (T) => { const g = new T.THREE.Group(); g.add(rod(T, 0.03, 0.024, -1.0, 0.35, WOOD_D)); return g; }, want: [-0.12, 0, 0] },
  // branch carried at dawn (burnt end up and forward) — tip marker = the smouldering end
  branch: { make: (T) => { const g = new T.THREE.Group(); g.add(rod(T, 0.03, 0.04, -0.4, 0.85, '#3a2618')); g.add(ball(T, 0.06, '#241610', 1, 1.3, 1)).position.y = 0.88; marker(T, g, 0, 0.92, 0); return g; }, want: [0.75, 0, 0] },
  // stone-age lamp / torch (held upright, flame marker on top)
  torch: { make: (T) => { const g = new T.THREE.Group(); g.add(rod(T, 0.022, 0.022, -0.3, 0.38, WOOD_D)); g.add(ball(T, 0.06, '#2a1c12', 1, 1.2, 1)).position.y = 0.42; marker(T, g, 0, 0.5, 0); return g; }, want: [0.22, 0, 0] },
  stone: { make: (T) => { const g = new T.THREE.Group(); const s = ball(T, 0.05, '#8a827a', 1.2, 0.95, 1); s.position.y = -0.03; g.add(s); return g; }, want: null },
  twig: { make: (T) => { const g = new T.THREE.Group(); g.add(rod(T, 0.012, 0.016, -0.3, 0.1, '#5a4028', 5)); return g; }, want: null },
  root: { make: (T) => { const g = new T.THREE.Group(); const s = ball(T, 0.045, '#c8864a', 1.9, 0.9, 0.9); s.position.y = -0.03; s.rotation.z = 0.5; g.add(s); return g; }, want: null },
  needle: { make: (T) => { const g = new T.THREE.Group(); g.add(rod(T, 0.005, 0.005, -0.11, 0.06, '#e8dcc0', 4)); const h = ball(T, 0.09, '#8a6a44', 1.3, 0.2, 1); h.position.set(0.02, -0.12, 0.05); g.add(h); return g; }, want: null },
  brush: { make: (T) => { const g = new T.THREE.Group(); g.add(rod(T, 0.012, 0.012, -0.12, 0.1, '#8a6a44', 5)); g.add(ball(T, 0.025, '#c8b080', 1, 1.3, 1)).position.y = -0.13; return g; }, want: null },
  book: { make: (T) => { const g = new T.THREE.Group(); const b = new T.THREE.Mesh(T.track(new T.THREE.BoxGeometry(0.2, 0.025, 0.26)), K.mat(T, '#3a4a5a', { flat: true })); b.position.set(0, -0.05, 0.1); g.add(b); return g; }, want: null },
  flute: { make: (T) => { const g = new T.THREE.Group(); g.add(rod(T, 0.013, 0.013, -0.14, 0.14, '#e8dcc0', 6)); return g; }, want: [0, 0, TAU / 4] },
  reed: { make: (T) => { const g = new T.THREE.Group(); g.add(rod(T, 0.011, 0.011, -0.1, 0.22, '#a89048', 5)); return g; }, want: [TAU / 4, 0, 0] },
  paddle: { make: (T) => { const g = new T.THREE.Group(); g.add(rod(T, 0.022, 0.022, -0.65, 0.5, WOOD)); const bl = ball(T, 0.15, WOOD, 0.45, 1.5, 0.12); bl.position.y = -0.62; g.add(bl); return g; }, want: [0.0, 0, 0.0] },
  basket: { make: (T) => {
    const { THREE } = T;
    const g = new THREE.Group();
    const b = new THREE.Mesh(T.track(new THREE.CylinderGeometry(0.2, 0.14, 0.17, 12, 1, true)), new THREE.MeshStandardMaterial({ color: '#a8803e', roughness: 1, side: THREE.DoubleSide }));
    T.track(b.material);
    b.position.y = 0.085; b.castShadow = true; g.add(b);
    const bot = new THREE.Mesh(T.track(new THREE.CircleGeometry(0.14, 12)), K.mat(T, '#8a6a30', { flat: false }));
    bot.rotation.x = -TAU / 4; bot.position.y = 0.012; g.add(bot);
    const fr = ball(T, 0.17, '#c8483a', 1, 0.55, 1); fr.position.y = 0.15; g.add(fr);
    return g;
  }, want: null },
  baby: { make: (T) => {
    const g = new T.THREE.Group();
    const bundle = ball(T, 0.11, '#c8b890', 0.95, 1.4, 0.85); g.add(bundle);
    const hd = ball(T, 0.065, '#b88460'); hd.position.set(0, 0.17, 0.03); g.add(hd);
    return g;
  }, want: null },
};
const PROP_ALIGN = new Set(['staff', 'pole', 'dig', 'branch', 'torch', 'flute', 'reed', 'paddle']);

// ---------------------------------------------------------------------------------------
// building
// ---------------------------------------------------------------------------------------
function decorate(T, C, kd, hh) {
  const { THREE } = T;
  const J = C.userData.J, hr = J.P.head * J.s;
  if (kd.head && kd.head !== 1) J.head.scale.setScalar(kd.head);
  const dark = K.mat(T, kd.hair || '#2a1c14', { flat: false, rough: 0.9 });
  if (kd.brow) {      // heavy brow ridge across the forehead
    const brow = new THREE.Mesh(T.track(new THREE.SphereGeometry(1, 12, 8)), dark);
    brow.scale.set(hr * 0.86, hr * 0.17 * kd.brow, hr * 0.3);
    brow.position.set(0, hr * 0.3, hr * 0.78);
    J.head.add(brow);
  }
  if (kd.muzzle) {    // a little forward-jutting jaw / muzzle (Lucy and the earliest toolmakers)
    const mz = new THREE.Mesh(T.track(new THREE.SphereGeometry(1, 12, 8)), K.mat(T, '#94704e', { flat: false, rough: 0.9 }));
    mz.scale.set(hr * 0.5, hr * 0.4, hr * 0.42 * kd.muzzle + hr * 0.1);
    mz.position.set(0, -hr * 0.34, hr * 0.8);
    J.head.add(mz);
  }
  void hh;
}

/** A little self-light so people read against back-lit skies and the dark cave (shared B materials, per host). */
function fill(C) {
  C.traverse((n) => {
    const m = n.isMesh && n.material;
    if (!m || m.isMeshBasicMaterial || !m.emissive || m.userData.pFill) return;
    m.emissive.copy(m.color).multiplyScalar(0.2);
    m.userData.pFill = true;
  });
}

function buildB(T, kind, o, size, usesProps) {
  const kd = KINDS[kind];
  const i = o.i ?? 0;
  const kid = !!o.kid;
  const H = kid ? size : size * kd.fac;
  const C = K.makeRoundPerson(T, {
    height: H, kid, skin: o.skin || (kind === 'sapiens' ? SKINS[i % SKINS.length] : kd.skin),
    top: o.top === undefined ? (kind === 'sapiens' ? TOPS[i % TOPS.length] : kd.top) : o.top,
    kilt: o.kilt === undefined ? kd.kilt : o.kilt, robe: o.robe === undefined ? (kd.robe || null) : o.robe,
    belt: kd.belt, hair: o.hair || (kind === 'sapiens' ? HAIRS[i % HAIRS.length] : kd.hair), sleeves: !!(o.sleeves ?? kd.sleeves), wrap: kd.wrap || null,
    outline: o.outline !== false,
  });
  if (!kid) decorate(T, C, kd, H);
  fill(C);
  K.mergeRound(T, C, { fill: 0.2 });   // ~24-30 meshes -> ~12 draw calls; fill = the self-light of fill() above, per vertex colour
  if (kd.stout) C.userData.J.body.scale.set(kd.stout, 1, kd.stout);
  C.userData.stout = kd.stout || 1;
  void usesProps;
  return C;
}

function buildA(T, kind, o, size) {
  const kd = KINDS[kind];
  const i = o.i ?? 0;
  const kid = !!o.kid;
  const model = kid ? 'kid' : kd.A;
  const top = TOPS[i % TOPS.length], bot = ['#9a7a52', '#7a5c3c', '#a08460'][i % 3];
  const modern = kind === 'modern';
  const colors = model === 'worker'
    ? { Shirt: modern ? '#5a7a9a' : top, Vest: modern ? '#d8c890' : '#a08460', Pants: modern ? '#6a5a44' : bot, Skin: SKINS[i % SKINS.length] }
    : { Shirt: top, Pants: bot, Belt: '#5a4028', Skin: SKINS[i % SKINS.length], Hair: HAIRS[i % HAIRS.length] };
  return K.gltfCharacter(T, M[model], {
    height: kid ? size : size * kd.fac, colors, hide: ['Hat'],
    fallback: { kid, kilt: bot, top, skin: SKINS[i % SKINS.length], hair: HAIRS[i % HAIRS.length] },
  });
}

/**
 * One 3D person. frames: pose specs (name or {p, ph, hold, holdL, baby, head, clip, f}); size: height in metres;
 * o: {kid, i (variant), outline, skin, top, kilt, robe}. Returns a Group with userData.pp.
 */
export function person(T, kind, frames, size, o = {}) {
  const kd = KINDS[kind] || KINDS.sapiens;
  _T = T.THREE;
  const fr = frames.map(norm);
  const C = kd.A ? buildA(T, kind, o, size) : buildB(T, kind, o, size);
  const k = size / 1.7;
  const props = {};
  const slots = new Set();
  fr.forEach((f) => {
    if (f.hold) slots.add('R:' + f.hold);
    if (f.holdL) slots.add('L:' + f.holdL);
    if (f.head) slots.add('H:' + f.head);
    if (f.baby) slots.add('C:baby');
  });
  slots.forEach((key) => {
    const [slot, name] = key.split(':');
    const spec = PROPS[name];
    if (!spec) return;
    const p = spec.make(T);
    const pk = o.kid ? Math.max(0.55, k * 1.15) : Math.max(0.55, k);
    p.scale.setScalar(name === 'baby' ? Math.max(0.8, k) : pk);
    p.visible = false;
    p.userData.name = name;
    if (slot === 'C') {      // baby bundle on the chest (round people only; A people never carry one)
      const J = C.userData.J;
      if (J) { p.position.set(0, J.P.torso * J.s * 0.45, J.P.torR * 1.3 * J.s + 0.04); J.waist.add(p); }
      else { C.add(p); }
    } else if (slot === 'H') {
      K.attach(C, 'head', p);
      if (C.userData.J) p.position.y = C.userData.J.P.head * C.userData.J.s * 0.95;
    } else {
      K.attach(C, slot === 'L' ? 'handL' : 'handR', p);
    }
    props[key] = p;
  });
  C.userData.pp = { kind, frames: fr, props, size, kid: !!o.kid, A: !!kd.A, cur: -1 };
  return C;
}

// ---------------------------------------------------------------------------------------
// pose library (B people) — all pure in the frame spec
// ---------------------------------------------------------------------------------------
const armSet = (R, fwd, out, elbow, side) => { R.sh.rotation.set(-fwd, 0, side * out); R.el.rotation.set(-elbow, 0, 0); };
const legSet = (L, fwd, knee) => { L.hip.rotation.set(-fwd, 0, 0); L.knee.rotation.set(Math.max(0, knee), 0, 0); };
const wave = (ph, hz = 1) => Math.sin(ph * TAU * hz);

function sitGround(J) {          // on the ground, knees up (feet near the seat), hips at the ground
  const { P, s } = J;
  J.hips.position.y = P.legR * s + 0.004;
  legSet(J.legs[0], 2.25, 2.3); legSet(J.legs[1], 2.05, 2.1);
  J.legs[0].hip.rotation.z = 0.12; J.legs[1].hip.rotation.z = -0.12;
}
function sitLegsOut(J) {         // seated on logs / ground, legs straight forward
  const { P, s } = J;
  J.hips.position.y = P.legR * s + 0.004;
  legSet(J.legs[0], 1.52, 0.08); legSet(J.legs[1], 1.5, 0.1);
  J.legs[0].hip.rotation.z = 0.1; J.legs[1].hip.rotation.z = -0.1;
}
function kneel(J, drop = 0) {    // both knees on the ground
  const { P, s } = J;
  J.hips.position.y = (P.thigh + P.legR) * s + 0.012 * s + drop;
  legSet(J.legs[0], 0.04, 1.55); legSet(J.legs[1], 0.04, 1.55);
}

const POSES = {
  stand() {},
  walk(C, J, f) { K.poseCharacter(C, 'walk', 0, { phase: f.ph ?? 0 }); },
  staff(C, J, f) {              // walking with a stick planted ahead in the right hand
    K.poseCharacter(C, 'walk', 0, { phase: f.ph ?? 0 });
    armSet(J.arms[1], 0.42, 0.1, 0.3, 1);
  },
  torch(C, J, f) {              // walking, right arm lifted, elbow bent (holding the lamp up)
    K.poseCharacter(C, 'walk', 0, { phase: f.ph ?? 0 });
    armSet(J.arms[1], 1.45, 0.16, 1.0, 1);
  },
  carryBranch(C, J, f) {
    K.poseCharacter(C, 'walk', 0, { phase: f.ph ?? 0 });
    armSet(J.arms[1], 1.1, 0.15, 0.6, 1);
  },
  basket(C, J, f) { K.poseCharacter(C, 'carry', 0, { phase: f.ph ?? 0 }); },   // basket on the head, both hands up
  babyWalk(C, J, f) {
    K.poseCharacter(C, 'walk', 0, { phase: f.ph ?? 0 });
    armSet(J.arms[0], 0.95, 0.1, 1.25, -1); armSet(J.arms[1], 0.95, 0.1, 1.25, 1);
  },
  stoop(C, J, f) {              // bending to pick a branch off the ground
    J.waist.rotation.x = 0.95; J.head.rotation.x = -0.45;
    J.hips.position.y -= 0.05 * J.s;
    legSet(J.legs[0], 0.55, 0.7); legSet(J.legs[1], 0.25, 0.4);
    armSet(J.arms[0], 1.8, 0.1, 0.15, -1); armSet(J.arms[1], f.reach ?? 1.8, 0.1, 0.15, 1);
  },
  hold(C, J) {                  // standing with the branch held out in front
    armSet(J.arms[0], 0.1, 0.1, 0.2, -1); armSet(J.arms[1], 1.1, 0.15, 0.6, 1);
    J.head.rotation.x = -0.05;
  },
  climb(C, J, f) {              // vertical climb, hands up on the trunk, legs stepping alternately
    const w = wave(f.ph ?? 0);
    J.body.rotation.x = 0.16;
    J.waist.rotation.x = 0.08;
    legSet(J.legs[0], 0.95 + 0.5 * w, 1.15 - 0.5 * w); legSet(J.legs[1], 0.95 - 0.5 * w, 1.15 + 0.5 * w);
    armSet(J.arms[0], 2.45 - 0.3 * w, 0.2, 0.25, -1); armSet(J.arms[1], 2.45 + 0.3 * w, 0.2, 0.25, 1);
    J.head.rotation.x = -0.2;
  },
  branchSit(C, J, f) {          // sitting on a branch, legs dangling, one hand holding on above
    K.poseCharacter(C, 'sit', 0, { seat: 0 });
    armSet(J.arms[0], 2.3, 0.15, 0.25, -1); armSet(J.arms[1], 0.55, 0.1, 0.7, 1);
    J.head.rotation.z = 0.06;
  },
  reachUp(C, J, f) {            // picking fruit overhead, arms take turns
    const a = (f.ph ?? 0) < 0.5;
    J.head.rotation.x = -0.3;
    armSet(J.arms[a ? 1 : 0], 2.85, 0.15, 0.12, a ? 1 : -1);
    armSet(J.arms[a ? 0 : 1], 0.35, 0.1, 0.6, a ? -1 : 1);
    J.waist.rotation.x = -0.05;
  },
  dig(C, J, f) {                // bent over, both hands working a digging stick into the ground
    const u = (f.ph ?? 0) < 0.5 ? 1 : 0;
    J.waist.rotation.x = 0.7 + 0.18 * u; J.head.rotation.x = -0.35;
    J.hips.position.y -= 0.07 * J.s;
    legSet(J.legs[0], 0.55, 0.75); legSet(J.legs[1], 0.2, 0.45);
    armSet(J.arms[0], 1.0 + 0.3 * u, 0.1, 0.25, -1); armSet(J.arms[1], 1.05 + 0.3 * u, 0.1, 0.25, 1);
  },
  knap(C, J, f) {               // sitting on the ground, hammerstone taps a stone held in the lap (stepped)
    sitGround(J);
    const up = (f.ph ?? 0) < 0.5;
    J.waist.rotation.x = 0.28; J.head.rotation.x = 0.3;
    armSet(J.arms[1], up ? 1.95 : 1.15, 0.12, up ? 1.0 : 0.55, 1);
    armSet(J.arms[0], 1.1, 0.1, 0.95, -1);
  },
  cut(C, J, f) {                // bent over the grass, one hand sweeps a flake, the other gathers
    const u = (f.ph ?? 0) < 0.5 ? 0 : 1;
    J.waist.rotation.x = 0.78; J.head.rotation.x = -0.4;
    J.hips.position.y -= 0.05 * J.s;
    legSet(J.legs[0], 0.5, 0.45); legSet(J.legs[1], -0.15, 0.15);
    armSet(J.arms[0], 1.5, 0.15, 0.25, -1);
    armSet(J.arms[1], lerp(1.15, 1.75, u), lerp(0.4, 0.02, u), 0.25 + 0.2 * u, 1);
  },
  scrape(C, J, f) {             // standing at a stretched hide, a stone scraper pushed and pulled
    const u = (f.ph ?? 0) < 0.5 ? 0 : 1;
    J.waist.rotation.x = 0.14 + 0.06 * u; J.head.rotation.x = 0.12;
    legSet(J.legs[0], 0.12, 0.1); legSet(J.legs[1], -0.1, 0.1);
    armSet(J.arms[0], 1.45, 0.14, 0.75, -1);
    armSet(J.arms[1], 1.35 + 0.35 * u, 0.12, 0.95 - 0.45 * u, 1);
  },
  warm(C, J, f) {               // sitting, hands held out toward the fire
    sitGround(J);
    J.waist.rotation.x = 0.12;
    const w = 0.04 * wave(f.ph ?? 0);
    armSet(J.arms[0], 1.3 + w, 0.22, 0.45, -1); armSet(J.arms[1], 1.3 - w, 0.22, 0.45, 1);
  },
  shiver(C, J, f) {             // sitting hunched, arms hugging the chest, little shakes
    sitGround(J);
    const w = (f.ph ?? 0) < 0.5 ? 1 : -1;
    J.waist.rotation.x = 0.34 + 0.03 * w; J.head.rotation.x = 0.25; J.head.rotation.z = 0.04 * w;
    armSet(J.arms[0], 0.95, 0.0, 2.15, -1); armSet(J.arms[1], 0.95, 0.0, 2.15, 1);
    J.arms[0].sh.rotation.z = 0.55; J.arms[1].sh.rotation.z = -0.55;
  },
  feed(C, J, f) {               // sitting, leaning to put a stick on the fire
    sitGround(J);
    J.waist.rotation.x = 0.5;
    armSet(J.arms[1], 1.65, 0.1, 0.25, 1); armSet(J.arms[0], 1.0, 0.1, 0.8, -1);
  },
  reachFire(C, J, f) {          // sitting, one arm reaches forward to the warm stones
    sitGround(J);
    J.waist.rotation.x = 0.22;
    armSet(J.arms[1], 1.55, 0.15, 0.2, 1); armSet(J.arms[0], 1.0, 0.1, 0.9, -1);
  },
  eat(C, J, f) {                // sitting, a baked root raised to the mouth
    sitGround(J);
    const u = (f.ph ?? 0) < 0.5;
    J.waist.rotation.x = 0.16;
    armSet(J.arms[1], u ? 2.05 : 1.45, 0.14, u ? 1.6 : 1.0, 1); armSet(J.arms[0], 1.0, 0.1, 0.9, -1);
  },
  tell(C, J, f) {               // sitting, telling a story with one hand
    sitGround(J);
    const u = (f.ph ?? 0) < 0.5;
    J.waist.rotation.x = 0.06; J.head.rotation.y = 0.18 * (u ? 1 : -1);
    armSet(J.arms[1], u ? 2.2 : 1.7, 0.35, u ? 0.5 : -0.1 + 0.5, 1); armSet(J.arms[0], 1.0, 0.1, 0.9, -1);
  },
  sit(C, J, f) {                // sitting calmly (knees up), hands on knees
    sitGround(J);
    J.waist.rotation.x = 0.1;
    armSet(J.arms[0], 1.15, 0.12, 0.85, -1); armSet(J.arms[1], 1.15, 0.12, 0.85, 1);
  },
  nod(C, J, f) {                // sitting, head nodding
    sitGround(J);
    const u = (f.ph ?? 0) < 0.5;
    J.waist.rotation.x = u ? 0.14 : 0.3; J.head.rotation.x = u ? 0.05 : 0.3;
    armSet(J.arms[0], 1.15, 0.12, 0.85, -1); armSet(J.arms[1], 1.15, 0.12, 0.85, 1);
  },
  sew(C, J, f) {                // sitting, head bent over a hide, the needle hand pulling through
    sitGround(J);
    const u = (f.ph ?? 0) < 0.5 ? 0 : 1;
    J.waist.rotation.x = 0.34; J.head.rotation.x = 0.4;
    armSet(J.arms[0], 1.3, 0.1, 1.1, -1); armSet(J.arms[1], 1.2 + 0.35 * u, 0.1, 1.0 - 0.4 * u, 1);
  },
  flute(C, J, f) {              // sitting, a bone flute at the lips, fingers moving
    sitGround(J);
    const u = (f.ph ?? 0) < 0.5 ? 0 : 1;
    J.waist.rotation.x = 0.04; J.head.rotation.x = -0.05;
    armSet(J.arms[1], 1.95, 0.12, 1.6 + 0.05 * u, 1); armSet(J.arms[0], 1.95, 0.0, 1.55, -1);
  },
  dance(C, J, f) {              // a child hopping, arms swinging up
    const w = wave(f.ph ?? 0);
    const hop = Math.abs(w);
    J.hips.position.y += 0.05 * J.s * hop;
    legSet(J.legs[0], 0.55 * w, 0.6 * Math.max(0, w)); legSet(J.legs[1], -0.55 * w, 0.6 * Math.max(0, -w));
    armSet(J.arms[0], 2.4 - 1.0 * w, 0.5, 0.3, -1); armSet(J.arms[1], 2.4 + 1.0 * w, 0.5, 0.3, 1);
    J.waist.rotation.z = 0.1 * w; J.head.rotation.z = -0.1 * w;
  },
  wave(C, J, f) { K.poseCharacter(C, 'wave', 0, { phase: f.ph ?? 0 }); },
  point(C, J, f) {
    armSet(J.arms[0], 0.1, 0.1, 0.2, -1); armSet(J.arms[1], 1.45, 0.2, 0.1, 1);
    J.head.rotation.y = -0.1;
  },
  grind(C, J, f) {              // kneeling, grinding a lump of ochre with a stone
    kneel(J);
    J.waist.rotation.x = 0.75; J.head.rotation.x = -0.5;
    const sw = wave(f.ph ?? 0);
    armSet(J.arms[0], 1.2 + 0.15 * sw, 0.12, 0.3, -1); armSet(J.arms[1], 1.2 - 0.15 * sw, 0.12, 0.3, 1);
  },
  kneelBrush(C, J, f) {         // a scientist kneeling, a soft brush sweeping the soil / ash
    kneel(J);
    const w = wave(f.ph ?? 0);
    J.waist.rotation.x = 0.62; J.head.rotation.x = -0.4;
    armSet(J.arms[0], 1.3, 0.15, 0.3, -1); armSet(J.arms[1], 1.45 + 0.22 * w, 0.1, 0.25 + 0.1 * w, 1);
  },
  book(C, J, f) {               // standing, a notebook held at the chest, head bent to write
    J.waist.rotation.x = 0.08; J.head.rotation.x = 0.3;
    armSet(J.arms[0], 1.1, 0.15, 1.4, -1); armSet(J.arms[1], 1.1, 0.15, 1.45, 1);
  },
  wall(C, J, f) {               // standing, one open hand pressed on the cave wall
    J.waist.rotation.x = 0.08;
    armSet(J.arms[1], 1.6, 0.12, 0.05, 1); armSet(J.arms[0], 0.35, 0.1, 0.5, -1);
    legSet(J.legs[0], 0.12, 0.1); legSet(J.legs[1], -0.1, 0.1);
  },
  spray(C, J, f) {              // standing, blowing pigment through a reed at the wall
    J.waist.rotation.x = 0.1; J.head.rotation.x = -0.05;
    armSet(J.arms[1], 1.95, 0.1, 1.55, 1); armSet(J.arms[0], 1.55, 0.1, 0.45, -1);
  },
  gather(C, J, f) {             // bent low, one hand picks shells into a basket held in the other
    const u = (f.ph ?? 0) < 0.5 ? 0 : 1;
    J.waist.rotation.x = 0.98 - 0.12 * u; J.head.rotation.x = -0.5;
    J.hips.position.y -= 0.05 * J.s;
    legSet(J.legs[0], 0.4, 0.5); legSet(J.legs[1], 0.25, 0.4);
    armSet(J.arms[0], 1.25, 0.12, 0.25, -1); armSet(J.arms[1], 1.5 + 0.35 * u, 0.12, 0.2, 1);
  },
  childStone(C, J, f) {         // a child crouches and picks up a shell / small stone
    const u = (f.ph ?? 0) < 0.5;
    J.waist.rotation.x = u ? 0.85 : 0.55; J.head.rotation.x = -0.4;
    J.hips.position.y -= 0.05 * J.s;
    legSet(J.legs[0], 0.5, 0.7); legSet(J.legs[1], 0.35, 0.55);
    armSet(J.arms[0], 1.4, 0.1, 0.2, -1); armSet(J.arms[1], u ? 1.75 : 1.2, 0.1, 0.2, 1);
  },
  paddle(C, J, f) {             // seated on the logs, legs forward, both hands draw a paddle
    sitLegsOut(J);
    const r = wave(f.ph ?? 0);
    J.waist.rotation.x = 0.1 + 0.2 * r;
    armSet(J.arms[0], 0.95 + 0.4 * r, 0.3, 0.5 - 0.2 * r, -1); armSet(J.arms[1], 0.75 + 0.4 * r, 0.1, 0.6 - 0.25 * r, 1);
  },
  sitLog(C, J, f) {             // seated on the logs, legs forward, hands in the lap
    sitLegsOut(J);
    J.waist.rotation.x = 0.06;
    armSet(J.arms[0], 0.8, 0.1, 0.85, -1); armSet(J.arms[1], 0.8, 0.1, 0.85, 1);
  },
  sitLogWarm(C, J, f) {         // seated on the logs, arms wrapped round the knees (cold night)
    sitLegsOut(J);
    J.waist.rotation.x = 0.2;
    armSet(J.arms[0], 1.2, 0.05, 0.6, -1); armSet(J.arms[1], 1.2, 0.05, 0.6, 1);
  },
  pickA(C, J, f) { K.poseCharacter(C, 'hoe', 0, { phase: f.ph ?? 0 }); },
};
POSES.reach = POSES.reachUp;
POSES.stick = POSES.staff;

// glTF clip per pose name (A people, stock motions only)
const A_CLIP = { stand: 'Idle', walk: 'Walk', staff: 'Walk', pole: 'Walk', book: 'Idle', pick: 'PickUp', kneel: 'PickUp', run: 'Run', wave: 'Victory' };

// ---------------------------------------------------------------------------------------
// applying a frame
// ---------------------------------------------------------------------------------------
let _T = null;     // THREE namespace, taken from the host on the first person() call

function poseA(C, f) {
  const U = C.userData;
  const name = A_CLIP[f.p] || 'Idle';
  const act = U.actions && U.actions[name];
  const d = act ? act.getClip().duration : 1;
  K.poseCharacter(C, 'stand', 0, { clip: name, phase: (f.f ?? 0) * d });
}

function applyProps(C, f) {
  const pp = C.userData.pp;
  const keys = Object.keys(pp.props);
  if (!keys.length) return;
  keys.forEach((key) => {
    const p = pp.props[key];
    const [slot, name] = key.split(':');
    p.visible = slot === 'R' ? f.hold === name : slot === 'L' ? f.holdL === name : slot === 'H' ? f.head === name : !!f.baby;
  });
  C.updateWorldMatrix(true, true);
  keys.forEach((key) => {
    const p = pp.props[key];
    if (!p.visible) return;
    const name = key.split(':')[1];
    const want = f.want || (PROP_ALIGN.has(name) ? PROPS[name].want : null);
    if (want) alignProp(C, p, want, f.wantY || 0);
  });
}

function alignProp(C, p, want, yaw) {
  const THREE = _T;
  const q = alignProp.q || (alignProp.q = { a: new THREE.Quaternion(), b: new THREE.Quaternion(), e: new THREE.Euler() });
  // person-frame wanted orientation
  q.e.set(want[0], yaw, want[2], 'YXZ');
  q.a.setFromEuler(q.e);
  C.getWorldQuaternion(q.b);          // person root world
  q.a.premultiply(q.b);               // wanted world orientation
  p.parent.getWorldQuaternion(q.b);   // parent (hand / bone) world
  q.b.invert().multiply(q.a);
  p.quaternion.copy(q.b);
}

/** Pose person p for frame index i (does not move it). */
export function setFrame(p, i) {
  const pp = p.userData.pp;
  const f = pp.frames[mod(i, pp.frames.length)];
  pp.cur = f;
  if (pp.A) poseA(p, f);
  else {
    K.poseCharacter(p, 'stand', 0, {});       // resets every joint of the round person
    const J = p.userData.J;
    const fn = POSES[f.p] || POSES.stand;
    fn(p, J, f);
  }
  applyProps(p, f);
}

const TURN = 0.5;
/** Place person p (feet / seat support at y) facing dir (+1 / -1 profile turned a little toward +z, or {yaw}). */
export function place(p, x, y, z, frame, dir = 1) {
  const pp = p.userData.pp;
  if (!pp) {            // an animal sprite (or any other figure): the old billboard path
    p.visible = true;
    p.position.set(x, y, z);
    K.setFrame(p, frame);
    faceSprite(p, dir);
    return;
  }
  p.visible = true;
  p.position.set(x, y, z);
  const yaw = typeof dir === 'object' ? dir.yaw : dir * (Math.PI / 2 - TURN);
  p.rotation.set(0, yaw, 0);
  setFrame(p, frame);
}

function faceSprite(sprite, dir) {
  const { size, aspect, frames } = sprite.userData;
  sprite.scale.set(size * aspect, size, 1);
  const flip = (typeof dir === 'object' ? dir.yaw < 0 : dir < 0);
  for (const tx of frames || []) {
    tx.repeat.x = flip ? -1 : 1;
    tx.offset.x = flip ? 1 : 0;
  }
}

/** Yaw (radians, 0 = +z) of the direction (dx, dz). */
export const yawOf = (dx, dz) => Math.atan2(dx, dz);
/** {yaw} that faces the point (tx, tz) from (x, z), optionally turned `turn` rad toward the camera side (+z). */
export function toward(x, z, tx, tz, turn = 0) {
  let a = Math.atan2(tx - x, tz - z);
  a += (Math.sin(a) >= 0 ? -1 : 1) * turn;     // rotate toward +z (smaller |yaw| from +z)
  return { yaw: a };
}

/** World position of a prop's marker (flame / ember point) of person p in the current frame; null when none is shown. */
export function tipOf(p, name, out) {
  const pp = p.userData.pp;
  if (!pp) return null;
  for (const key of Object.keys(pp.props)) {
    const q = pp.props[key];
    if (key.endsWith(':' + name) && q.visible && q.userData.tip) {
      p.updateWorldMatrix(true, true);
      return q.userData.tip.getWorldPosition(out);
    }
  }
  return null;
}

