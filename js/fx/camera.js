/**
 * js/fx/camera.js — virtual camera (spec §3.2 g.camera).
 *
 * Role:      draw part of a scene through a pan/zoom/rotate camera.
 * Inputs:    g.camera({x, y, zoom=1, rot=0}, fn)  — (x,y) is the world point shown at the
 *            screen centre (default: the centre, i.e. identity); rot in radians.
 *            drift(t, seed, amp=0.02) -> {x,y,zoom} gentle ±2 %/10 s documentary drift
 *            (exposed as g.drift) to feed into g.camera.
 * Outputs:   calls fn() with the transformed context; returns fn's return value.
 * Invariants: ctx state (transform, alpha, composite) is restored even if fn throws.
 * Failure:   exceptions from fn propagate after the restore.
 */
import { hashSeed } from '../core/rng.js';

export function camera(g, o = {}, fn) {
  const { x = g.W / 2, y = g.H / 2, zoom = 1, rot = 0 } = o || {};
  const ctx = g.ctx;
  ctx.save();
  try {
    ctx.translate(g.W / 2, g.H / 2);
    if (rot) ctx.rotate(rot);
    if (zoom !== 1) ctx.scale(zoom, zoom);
    ctx.translate(-x, -y);
    return fn ? fn() : undefined;
  } finally {
    ctx.restore();
  }
}

export function drift(g, t, seed = 0, amp = 0.02) {
  const h = hashSeed(seed);
  const p1 = (h & 0xff) / 40, p2 = ((h >> 8) & 0xff) / 40;
  return {
    x: g.W / 2 + Math.sin((t / 10) * Math.PI * 2 * 0.5 + p1) * g.W * amp * 0.5,
    y: g.H / 2 + Math.sin((t / 10) * Math.PI * 2 * 0.37 + p2) * g.H * amp * 0.4,
    zoom: 1 + amp * 0.5 + Math.sin((t / 10) * Math.PI * 2 * 0.29 + p1 + p2) * amp * 0.5,
  };
}
