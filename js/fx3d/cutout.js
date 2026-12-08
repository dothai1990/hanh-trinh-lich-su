/**
 * js/fx3d/cutout.js — photo cut-out creatures and people as 3D billboards, animated like
 * g.creature (js/fx/creature.js) with shader-free vertex offsets (iteration-6 kit, rule D).
 *
 * Role:      show a transparent cut-out PNG from assets/img (paleoart, museum figure, engraving
 *            cut-out) standing on the 3D ground: a vertical plane strip-mesh (segs columns) whose
 *            vertices are re-bent every frame for tail sway / head lift, plus whole-body breathe, bob,
 *            walk bounce + tilt and flap — all pure functions of the time you pass (stop-motion by
 *            default: t is floored to 12 fps). The meta.json entry (facing, ground, tail, head, mouth)
 *            is read exactly like g.creature reads it.
 * Inputs:    cutout(T, S, key, o) in init3d — key = scene image key (scene.images), S = scene state
 *            (the image is attached later by bindImages(S, g) in the scene's init, see ./bind.js).
 *              o.height (m, default 1.5) | o.length (m, image width instead), o.segs (24), o.lit
 *              (false: MeshBasicMaterial, fog on; true: MeshStandardMaterial roughness 1),
 *              o.alphaTest (0.4), o.maxPx (1024 / 512 on low), o.shadow (false | radius factor:
 *              adds a shadowBlob under the feet), o.billboard (false | 'y': poseCutout turns it to
 *              the camera about Y; needs o.camera at pose time)
 *            poseCutout(C, o) in render3d — every frame, sets everything it owns:
 *              o.t (s, beat or scene time), o.fps (12; 0 = smooth), o.facing 'left'|'right' (mirrors
 *              when different from meta.facing; 'right' = local +x), o.alpha (1), o.light (1 = full
 *              brightness, < 1 darkens), o.tint (css colour multiply), o.silhouette 0..1 (to
 *              o.silhouetteColor '#0a0c12'), o.breathe (0.008), o.bob {amp 0.02 (x height), hz 0.5},
 *              o.walk {hz 1.6, amp 0.03 (x height)}, o.tail {amp 0.06 (x height), hz 0.8},
 *              o.head {lift 0..1, shake 0..1, hz 9}, o.flap {p | hz}, o.camera (for billboard 'y')
 * Outputs:   cutout -> THREE.Group (position/rotation/scale are YOURS: place the feet with
 *            group.position); child userData.mesh is driven by poseCutout. group.userData.meta after
 *            binding. poseCutout returns {mouth: Vector-like {x,y,z} world point} for breath/sound puffs.
 * Invariants: pure per frame (positions rebuilt from the flat base each call, no accumulation);
 *            invisible until bound; one draw call per cut-out (+1 with a shadow blob). Child safety:
 *            predators threaten, roar (head lift) and chase; never contact.
 * Failure:   missing meta fields fall back like g.creature (ground 1, facing 'right', no bending).
 */
import { TAU, clamp, step } from './util.js';
import { register, imageTexture, maxPxFor } from './bind.js';
import { shadowBlob } from './figures.js';

function range(r) {
  if (!Array.isArray(r) || r.length < 2) return null;
  const a = clamp(Math.min(r[0], r[1]), 0, 1), b = clamp(Math.max(r[0], r[1]), 0, 1);
  if (b - a < 0.01) return null;
  const joint = Math.abs(a - 0.5) < Math.abs(b - 0.5) ? a : b;
  const tip = joint === a ? b : a;
  return { a, b, joint, len: Math.abs(tip - joint) };
}

/** Build an (empty until bound) cut-out billboard. */
export function cutout(T, S, key, o = {}) {
  const { THREE } = T;
  const segs = o.segs ?? 24;
  const geo = new THREE.PlaneGeometry(1, 1, segs, 2);
  geo.translate(0, 0.5, 0);   // bottom edge at y = 0, x in -0.5..0.5
  const base = Float32Array.from(geo.attributes.position.array);
  const opts = { side: THREE.DoubleSide, alphaTest: o.alphaTest ?? 0.4, transparent: false, fog: true };
  const mat = o.lit ? new THREE.MeshStandardMaterial({ ...opts, roughness: 1, metalness: 0 }) : new THREE.MeshBasicMaterial(opts);
  mat.visible = false;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;   // vertices move every frame
  const grp = new THREE.Group();
  grp.add(mesh);
  let blob = null;
  if (o.shadow) { blob = shadowBlob(T, 0.5, 0.4); blob.position.y = 0.02; grp.add(blob); }
  const H = o.height ?? null, Lm = o.length ?? null;
  grp.userData = { mesh, base, blob, key, bound: false, meta: null, aspect: 1, size: { height: H ?? 1.5, length: Lm }, billboard: o.billboard || false, white: new THREE.Color('#ffffff'), tmp: new THREE.Color() };
  register(T, S, key, (img, meta) => {
    const tex = imageTexture(T, img, { maxPx: o.maxPx ?? maxPxFor(T) });
    mat.map = tex;
    mat.visible = true;
    mat.needsUpdate = true;
    grp.userData.aspect = tex.userData.aspect;
    grp.userData.meta = meta;
    grp.userData.bound = true;
    if (Lm) grp.userData.size.height = Lm / tex.userData.aspect;
  });
  return grp;
}

/** Drive a cut-out for this frame (pure in o). */
export function poseCutout(C, o = {}) {
  const U = C.userData;
  const mesh = U.mesh;
  const m = U.meta || {};
  const H = o.height ?? U.size.height;
  const aspect = U.aspect || 1;
  const t = (o.fps ?? 12) ? step(o.t || 0, o.fps ?? 12) : (o.t || 0);
  const flip = !!o.facing && o.facing !== (m.facing || 'right');
  const ground = clamp(m.ground ?? 1, 0, 1);

  // whole body
  let dy = 0, rot = 0, sx = 1, sy = 1;
  const br = o.breathe ?? 0.008;
  if (br) { const b = Math.sin(TAU * 0.3 * t); sy *= 1 + br * b; sx *= 1 - br * 0.4 * b; }
  if (o.bob) dy += (o.bob.amp ?? 0.02) * H * Math.sin(TAU * (o.bob.hz ?? 0.5) * t);
  if (o.walk) {
    const ph = TAU * (o.walk.hz ?? 1.6) * t, amp = o.walk.amp ?? 0.03;
    dy += amp * H * Math.abs(Math.sin(ph));
    rot -= amp * 0.6 * Math.sin(ph);
  }
  if (o.flap) {
    const fp = o.flap.p ?? t * (o.flap.hz ?? 1.5);
    const c = Math.cos(TAU * fp);
    sy *= 0.58 + 0.42 * c;
    dy -= c * H * 0.05;
  }

  // vertex bending (image space u 0..1 left->right, offsets in plane units of height 1)
  const tail = o.tail ? range(m.tail) : null;
  const head = o.head ? range(m.head) : null;
  const bend = (u) => {
    let y = 0;
    if (tail && u >= tail.a && u <= tail.b) {
      const k = Math.abs(u - tail.joint) / tail.len;
      y -= (o.tail.amp ?? 0.06) * Math.pow(k, 1.5) * Math.sin(TAU * (o.tail.hz ?? 0.8) * t - k * 2.2);
    }
    if (head && u >= head.a && u <= head.b) {
      const k = Math.abs(u - head.joint) / head.len;
      y += (o.head.lift ?? 0) * 0.38 * Math.pow(k, 1.6);
      y -= (o.head.shake ?? 0) * 0.035 * k * Math.sin(TAU * (o.head.hz ?? 9) * t);
    }
    return y;
  };
  const pos = mesh.geometry.attributes.position;
  const arr = pos.array, base = U.base;
  for (let i = 0; i < pos.count; i++) {
    const bx = base[i * 3], by = base[i * 3 + 1];
    arr[i * 3] = bx;
    arr[i * 3 + 1] = (tail || head) ? by + bend(bx + 0.5) : by;
    arr[i * 3 + 2] = 0;
  }
  pos.needsUpdate = true;

  // place: feet (ground line) at the group origin
  mesh.scale.set(H * aspect * sx * (flip ? -1 : 1), H * sy, 1);
  mesh.position.set(0, -(1 - ground) * H * sy + dy, 0);
  mesh.rotation.set(0, 0, (flip ? -1 : 1) * rot);

  // look
  const mat = mesh.material;
  const alpha = clamp(o.alpha ?? 1, 0, 1);
  mat.opacity = alpha;
  mat.transparent = alpha < 1;
  mesh.visible = alpha > 0.001;
  const col = mat.color;
  col.copy(U.white);
  if (o.tint) col.multiply(U.tmp.set(o.tint));
  const sil = clamp(o.silhouette ?? 0, 0, 1);
  if (sil > 0) col.lerp(U.tmp.set(o.silhouetteColor || '#0a0c12'), sil);
  const light = clamp(o.light ?? 1, 0, 2);
  if (light !== 1) col.multiplyScalar(light);
  if (U.blob) { U.blob.visible = mesh.visible; U.blob.scale.set(H * aspect * 0.8, H * 0.35, 1); U.blob.material.opacity = 0.4 * alpha; }
  if (U.billboard === 'y' && o.camera) C.rotation.y = Math.atan2(o.camera.position.x - C.position.x, o.camera.position.z - C.position.z);

  // mouth point in world space (approximate: ignores the billboard turn)
  const mouthN = Array.isArray(m.mouth) ? m.mouth : [m.facing === 'left' ? 0.03 : 0.97, 0.3];
  const mu = mouthN[0] - 0.5, mv = 1 - mouthN[1];
  const lx = mu * H * aspect * (flip ? -1 : 1), ly = mesh.position.y + (mv + bend(mouthN[0])) * H * sy;
  return { mouth: { x: C.position.x + lx * C.scale.x, y: C.position.y + ly * C.scale.y, z: C.position.z } };
}
