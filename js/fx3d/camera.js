/**
 * js/fx3d/camera.js — deterministic camera rigs for 3D scenes (iteration-6 kit).
 *
 * Role:      describe camera moves as PURE pose functions of beat time and apply a pose to the
 *            three.js camera. A pose is {p:[x,y,z], l:[x,y,z] (look-at), f (vertical fov deg)}.
 *            camAt/setCam are the c09 pilot helpers (unchanged); orbit/dolly/flyover/mixPose are
 *            the rigs added for chapters 6, 7, 10, 11.
 * Inputs:    t = beat time in seconds (the `t` of render3d), keyframes / rig parameters in world
 *            metres; T (three host) for setCam only.
 * Outputs:   pose objects; setCam mutates T.camera (position, lookAt, fov, projection).
 * API:       camAt(keys, t)   keys [{t, p, l, f?=45}] — smoothstep between keys, held outside
 *            setCam(T, pose, time, amp=0.35)  apply pose + a tiny drift from SCENE time (T.time)
 *                                             (amp 0 = locked tripod; c09 uses 0.04..0.35)
 *            mixPose(A, B, k)  linear blend of two poses
 *            orbit({c, r, h, a0, a1, t0, t1, look?, f?})(t)  circle around centre c at radius r and
 *                     height h (absolute y), angle a0 -> a1 (rad, 0 = +z side, + = towards +x)
 *                     with smoothstep easing between t0 and t1; look defaults to c
 *            dolly({from, to, t0, t1, f0?, f1?})(t)  straight move between two poses (zoom via f)
 *            flyover({pts, look?, t0, t1, ahead=0.08, f?})(t)  Catmull-Rom path through world points;
 *                     looks `ahead` (fraction of the path) further along unless look is given
 *            rigAt(rigs, t)  rigs [{t0, rig}] — the last rig whose t0 <= t wins (cuts)
 * Invariants: PURE: same inputs -> same pose; no state, no randomness. Keep the camera clear of
 *            terrain bumps (AGENTS rule 37): check hf(p) + 1.5 < p.y for ground-level shots.
 * Failure:   empty key lists return a default pose looking at the origin.
 */
import { lerp, sseg, clamp } from './util.js';

const DEF = { p: [0, 10, 30], l: [0, 0, 0], f: 45 };

/**
 * Camera pose from keyframes [{t, p:[x,y,z], l:[x,y,z], f?:fov}], smoothstep between keys,
 * held before the first / after the last. Returns {p, l, f}. Pure.
 */
export function camAt(keys, t) {
  if (!keys || !keys.length) return { ...DEF };
  let i = 0;
  while (i < keys.length - 1 && t > keys[i + 1].t) i++;
  const a = keys[i], z = keys[Math.min(i + 1, keys.length - 1)];
  const k = a === z ? 0 : sseg(t, a.t, z.t);
  const mix3 = (u, v) => [lerp(u[0], v[0], k), lerp(u[1], v[1], k), lerp(u[2], v[2], k)];
  return { p: mix3(a.p, z.p), l: mix3(a.l, z.l), f: lerp(a.f ?? 45, z.f ?? 45, k) };
}

/** Apply a pose (+ tiny deterministic drift from scene time) to the camera. */
export function setCam(T, pose, time, amp = 0.35) {
  const c = T.camera;
  c.position.set(
    pose.p[0] + amp * Math.sin(time * 0.13),
    pose.p[1] + amp * 0.5 * Math.sin(time * 0.09 + 1),
    pose.p[2] + amp * 0.6 * Math.sin(time * 0.11 + 2),
  );
  c.lookAt(pose.l[0], pose.l[1], pose.l[2]);
  if (c.fov !== pose.f) { c.fov = pose.f; }
  c.updateProjectionMatrix();
}

/** Linear blend of two poses (k 0..1, clamped). */
export function mixPose(A, B, k) {
  const q = clamp(k, 0, 1);
  return { p: A.p.map((v, i) => lerp(v, B.p[i], q)), l: A.l.map((v, i) => lerp(v, B.l[i], q)), f: lerp(A.f ?? 45, B.f ?? 45, q) };
}

/** Orbit rig: returns t -> pose. */
export function orbit({ c = [0, 0, 0], r = 20, h = 8, a0 = 0, a1 = 0.5, t0 = 0, t1 = 10, look = null, f = 42 } = {}) {
  return (t) => {
    const a = lerp(a0, a1, sseg(t, t0, t1));
    return { p: [c[0] + Math.sin(a) * r, h, c[2] + Math.cos(a) * r], l: look ? look.slice() : c.slice(), f };
  };
}

/** Dolly rig (straight move between two poses, fov may change = zoom): returns t -> pose. */
export function dolly({ from, to, t0 = 0, t1 = 10 } = {}) {
  return (t) => mixPose(from || DEF, to || from || DEF, sseg(t, t0, t1));
}

function catmull(P, u) {
  const n = P.length - 1;
  const x = clamp(u, 0, 1) * n;
  const i = Math.min(n - 1, Math.floor(x)), k = x - i;
  const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(n, i + 2)];
  const k2 = k * k, k3 = k2 * k;
  return [0, 1, 2].map((j) => 0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * k + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * k2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * k3));
}

/** Flyover rig along a smooth path through pts (>= 2 points): returns t -> pose. */
export function flyover({ pts, look = null, t0 = 0, t1 = 10, ahead = 0.08, f = 44 } = {}) {
  return (t) => {
    if (!pts || pts.length < 2) return { ...DEF };
    const u = sseg(t, t0, t1);
    const p = catmull(pts, u);
    const l = look ? look.slice() : catmull(pts, Math.min(1, u + ahead));
    if (!look && u + ahead > 1) { // past the end: keep looking along the last segment
      const a = pts[pts.length - 2], b = pts[pts.length - 1];
      for (let j = 0; j < 3; j++) l[j] = p[j] + (b[j] - a[j]);
    }
    return { p, l, f };
  };
}

/** Cuts between rigs: [{t0, rig}] sorted by t0; the last whose t0 <= t is used. */
export function rigAt(rigs, t) {
  let r = rigs[0];
  for (const x of rigs) if (t >= x.t0) r = x;
  return r ? r.rig(t) : { ...DEF };
}
