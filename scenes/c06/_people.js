/**
 * scenes/c06/_people.js — chapter-6 people + hand props of the user's "A+B" people rule (AGENTS rule 43).
 *
 * Role:      replaces the faceless silhouette sprites of c06s01 (the child by the door) and c06s03 (ice-age
 *            people on the ridge, the cave painter, the people by the bone-hut fire) with real 3D people:
 *            (A) CC0 Quaternius glTF characters (assets/models/quaternius-uac/) recoloured to ice-age furs
 *            for stock motions (standing watchers), (B) rounded procedural people (K.makeRoundPerson) for
 *            era-specific actions the clips lack (painting with an ochre pole, warming hands, a child
 *            who points). Also hand props (walking staff, painting pole with an ochre tip, ochre bowl),
 *            log seats and a rock step so nobody floats.
 * Inputs:    T (three host); the kit ../../js/fx3d/index.js; metres; scene time t (seconds).
 * Outputs:   THREE Groups built once in init3d (not added to the scene) and PURE per-frame setters
 *            (pose, paintPose).
 * Invariants: builders only in init3d, no randomness except none (colours are tables), no clock; every
 *            pose resets every joint it owns (it first calls K.poseCharacter, which resets round joints
 *            and re-applies the glTF clip). People hold only walking staffs and a painting pole — never a
 *            weapon, no hunting, no blood (iteration-4 safety rules). Faces are never close to the lens:
 *            A people are seen from behind at mid distance, B people carry the close-ups.
 *            glTF models are parsed at module top level (top-level await, cached per URL).
 * Failure:   a model that fails to load yields the rounded fallback person (same API).
 */
import * as K from '../../js/fx3d/index.js';

const { TAU, lerp, clamp } = K;

// ---------------------------------------------------------------------------------------
// glTF models (A)
// ---------------------------------------------------------------------------------------
export const M = await K.preloadCharacters({
  man: 'assets/models/quaternius-uac/Casual_Male.glb',
  kid: 'assets/models/quaternius-uac/Casual2_Female.glb',
});

// ---------------------------------------------------------------------------------------
// ice-age looks: fur coats (recoloured), light weathered skin, dark hair
// ---------------------------------------------------------------------------------------
const FUR = [
  { coat: '#8a6540', band: '#3a2a1c', hood: '#a07e56', legs: '#5a4030' },
  { coat: '#a58660', band: '#4a3220', hood: '#b89a72', legs: '#6a4c34' },
  { coat: '#7a5a3c', band: '#5a3e24', hood: '#9a7650', legs: '#4e3828' },
];
const SKIN = ['#d4a47c', '#c8966c', '#dcae86'];
const HAIR = ['#2a1a10', '#3a2616', '#1e140c'];
const pick = (a, i) => a[((i % a.length) + a.length) % a.length];

/** Fur mantle (shoulder cape + hanging back) that rides on the character root; hem y of `h` metres tall person. */
function furCape(T, h, color, trim) {
  const { THREE } = T;
  const k = h / 1.7;
  const pts = [[0.14, 0.0], [0.27, -0.04], [0.34, -0.22], [0.38, -0.5], [0.33, -0.62]].map(([x, y]) => new THREE.Vector2(x * k, y * k));
  const m = new THREE.Mesh(T.track(new THREE.LatheGeometry(pts, 9)), new THREE.MeshStandardMaterial({ color, roughness: 1, metalness: 0, flatShading: true, side: THREE.DoubleSide }));
  m.castShadow = true;
  const rim = new THREE.Mesh(T.track(new THREE.TorusGeometry(0.33 * k, 0.04 * k, 5, 12)), new THREE.MeshStandardMaterial({ color: trim, roughness: 1, flatShading: true }));
  rim.rotation.x = Math.PI / 2; rim.position.y = -0.61 * k; rim.scale.setScalar(1.06);
  const g = new THREE.Group();
  g.add(m, rim);
  g.position.set(0, 1.46 * k, -0.025 * k);
  g.scale.set(1, 1, 0.85);
  return g;
}

/** A: recoloured glTF person (Casual_Male) in fur-coloured clothes + a fur mantle. kid -> the small model. o: {height, kid}. */
export function furA(T, i = 0, o = {}) {
  const f = pick(FUR, i), kid = !!o.kid;
  const h = o.height ?? (kid ? 1.1 : 1.72 - 0.05 * (i % 3));
  const C = K.gltfCharacter(T, kid ? M.kid : M.man, {
    height: h,
    colors: { Shirt: f.coat, Pants: f.legs, Belt: f.band, Skin: pick(SKIN, i), Hair: pick(HAIR, i) },
    hide: ['Hat'],
    fallback: { kid, robe: f.coat, top: f.coat, skin: pick(SKIN, i), hair: pick(HAIR, i), wrap: f.hood, belt: f.band },
  });
  if (C.userData.kind === 'gltf') {
    C.add(furCape(T, h, f.coat, f.hood));
    const k = h / 1.7, bm = new T.THREE.MeshStandardMaterial({ color: f.legs, roughness: 1, flatShading: true });
    const bg = T.track(new T.THREE.CylinderGeometry(0.07 * k, 0.085 * k, 0.5 * k, 7));
    for (const sx of [-1, 1]) { const b = new T.THREE.Mesh(bg, bm); b.position.set(sx * 0.1 * k, 0.25 * k, 0); C.add(b); }   // fur leg wraps (the model is bare-legged)
  }
  return C;
}

/** B: rounded person in a fur robe + fur hood. o: {height, kid, robe, wrap, belt}. */
export function furB(T, i = 0, o = {}) {
  const f = pick(FUR, i), kid = !!o.kid;
  return K.makeRoundPerson(T, {
    height: o.height ?? (kid ? 1.1 : 1.7 - 0.05 * (i % 3)), kid, skin: pick(SKIN, i), top: f.coat, kilt: null,
    robe: o.robe ?? f.coat, wrap: o.wrap === undefined ? f.hood : o.wrap, band: f.band, hair: pick(HAIR, i), belt: o.belt ?? f.band,
    sleeves: true, outline: true, merge: true,
  });
}

/** Plain B person in simple clothes (the child by the door in the Eocene forest): tunic + short kilt. */
export function plainB(T, o = {}) {
  return K.makeRoundPerson(T, {
    height: o.height ?? 1.1, kid: !!o.kid, skin: o.skin || '#c28a62', top: o.top || '#d8b878', kilt: o.kilt || '#8a6a48',
    hair: '#2a1a10', belt: '#6a4a2a', sleeves: false, outline: true, merge: true,
  });
}

// ---------------------------------------------------------------------------------------
// poses
// ---------------------------------------------------------------------------------------
const armSet = (R, fwd, out, elbow, side) => { R.sh.rotation.set(-fwd, 0, side * out); R.el.rotation.set(-elbow, 0, 0); };
const legSet = (L, fwd, knee) => { L.hip.rotation.set(-fwd, 0, 0); L.knee.rotation.set(Math.max(0, knee), 0, 0); };

/**
 * Pose any person. Names: 'stand' (A: Idle clip), 'sit' (B), 'warm' (B: seated, both hands held out to a fire,
 * a small rub), 'point' (B: right arm points forward, o.amount 0..1). Pure in (name, t, o).
 */
export function pose(C, name, t, o = {}) {
  if (C.userData.kind === 'gltf') { K.poseCharacter(C, 'stand', t, { phase: o.phase, speed: o.speed }); return; }
  const base = name === 'sit' || name === 'warm' ? 'sit' : 'stand';
  K.poseCharacter(C, base, t, { phase: o.phase, seat: o.seat, speed: o.speed });
  const J = C.userData.J;
  const [aL, aR] = J.arms;
  const a = (t * (o.speed ?? 1) + (o.phase || 0)) * TAU;
  if (name === 'warm') {
    const r = Math.sin(a * 1.6);
    J.waist.rotation.x = 0.12; J.head.rotation.x = 0.06;
    armSet(aL, 1.25 + 0.08 * r, 0.22, 0.55, -1); armSet(aR, 1.25 - 0.08 * r, 0.22, 0.55, 1);
  } else if (name === 'point') {
    const k = o.amount ?? 1;
    armSet(aL, 0.1, 0.1, 0.2, -1);
    armSet(aR, 1.45 * k, 0.12, 0.1, 1);
    J.head.rotation.y = 0.0;
  }
}

/**
 * Cave painter (B, facing -z when the caller sets rotation.y = PI): stands at (x, z), the LEFT-hand-side arm
 * (J.arms[0], on world +x when facing -z) reaches along a painting pole to the world point (tipX, tipY, wallZ);
 * the other hand holds the ochre bowl low. Pure in its arguments; step(t) gives stop-motion dabs.
 */
export function paintPose(C, t, x, y0, z, tip, wallZ, o = {}) {
  K.poseCharacter(C, 'stand', t, { phase: o.phase });
  const J = C.userData.J, P = J.P, s = J.s;
  const [aL, aR] = J.arms;
  // shoulder world point (the person stands at x, y0, z facing -z)
  const shx = x + P.torR * 1.25 * s, shy = y0 + (P.hip + P.torso - 0.035) * s;
  const dx = tip[0] - shx, dy = tip[1] - shy, dz = z - wallZ;       // dz = distance forward to the wall (> 0)
  const len = Math.hypot(dx, dy, dz) || 1;
  const th = Math.asin(clamp(dx / len, -0.9, 0.9));                  // sideways swing (toward +x)
  const fwd = clamp(Math.atan2(dz, -dy), 0.9, 3.05);
  const dab = Math.sin(t * TAU * 1.6) * 0.07;                        // small dabbing motion
  armSet(aL, fwd + dab, Math.abs(th) * (th > 0 ? 1 : 0.3), 0.18, -1);
  armSet(aR, 0.7, 0.2, 1.1, 1);
  J.waist.rotation.x = -0.05; J.head.rotation.x = -0.35;
  J.head.rotation.y = -0.15 * Math.sin(t * 0.7);
}

// ---------------------------------------------------------------------------------------
// props
// ---------------------------------------------------------------------------------------
const tm = (T, c) => K.mat(T, c, { flat: false, rough: 0.9 });

/** Plain walking staff held upright in a fist (-y runs along the forearm; the pole stands on the ground). */
export function staffProp(T, len = 1.5, color = '#7a5634') {
  const { THREE } = T;
  const g = new THREE.Group();
  const s = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.03, len, 7), tm(T, color));
  s.position.y = -len / 2 + 0.28; s.castShadow = true; g.add(s);
  return g;
}

/** Long painting pole: wooden stick from the fist along the arm, an ochre pad at the far end. */
export function paintPole(T, len = 1.9) {
  const { THREE } = T;
  const g = new THREE.Group();
  const s = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, len, 6), tm(T, '#7a5634'));
  s.position.y = -len / 2 + 0.18; g.add(s);
  const pad = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), tm(T, '#b4501e'));
  pad.position.y = -len + 0.18; g.add(pad);
  return g;
}

/** Small stone bowl of red ochre, origin at the fist (held under it). */
export function ochreBowl(T) {
  const { THREE } = T;
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 6, 0, TAU, Math.PI / 2, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#8a8478', roughness: 1, side: THREE.DoubleSide }));
  b.position.y = -0.04; g.add(b);
  const f = new THREE.Mesh(new THREE.CircleGeometry(0.085, 10), tm(T, '#b4501e'));
  f.rotation.x = -Math.PI / 2; f.position.y = -0.04; g.add(f);
  return g;
}

/** Log seat (upright stump, optional snow cap), origin on the ground. */
export function stump(T, h = 0.42, r = 0.2) {
  const { THREE } = T;
  const g = new THREE.Group();
  const s = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.12, h, 10), tm(T, '#6a4a30'));
  s.position.y = h / 2; s.castShadow = true; g.add(s);
  const top = new THREE.Mesh(new THREE.CircleGeometry(r, 10), tm(T, '#8a6a48'));
  top.rotation.x = -Math.PI / 2; top.position.y = h + 0.003; g.add(top);
  const snow = new THREE.Mesh(new THREE.SphereGeometry(r * 1.1, 10, 4, 0, TAU, 0, Math.PI / 2.8), tm(T, '#e8eef6'));
  snow.scale.set(1, 0.3, 1); snow.position.y = h * 0.96; snow.visible = false; g.add(snow);
  return g;
}

/** Flat rock step (a low boulder the painter stands on), top at y = h. */
export function rockStep(T, w = 1.5, d = 1.0, h = 0.45, color = '#6a5a4a') {
  const { THREE } = T;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.58, 1, 9), tm(T, color));
  m.scale.set(w, h, d); m.position.y = h / 2; m.castShadow = true;
  const g = new THREE.Group(); g.add(m);
  return g;
}

/** Hold a prop in a hand with a local offset / rotation. */
export function hold(C, where, prop, { pos = [0, 0, 0], rot = [0, 0, 0] } = {}) {
  prop.position.set(pos[0], pos[1], pos[2]);
  prop.rotation.set(rot[0], rot[1], rot[2]);
  K.attach(C, where, prop);
  return prop;
}

/** Rotation about Y so an object whose front is +z faces the direction (dx, dz). */
export const faceXZ = (dx, dz) => Math.atan2(dx, dz);

export { lerp, clamp };
