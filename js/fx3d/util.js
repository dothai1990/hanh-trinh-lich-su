/**
 * js/fx3d/util.js — pure maths, easing, noise and colour mixing for 3D scenes (iteration-6 kit).
 *
 * Role:      the small numeric helpers every 3D scene and every other js/fx3d module uses:
 *            clamp/lerp, beat-time progress (seg, sseg, win), stop-motion time (step), seedless
 *            value noise (vnoise) for height fields, and colour mixing into THREE.Color targets /
 *            palette objects. Promoted unchanged from the c09 pilot (scenes/c09/_lib.js, 2026-10-15).
 * Inputs:    plain numbers (seconds, metres, 0..1 factors); hex colour strings '#rrggbb'; T (three
 *            host, js/core/three3d.js) only for the colour helpers that need THREE.Color.
 * Outputs:   numbers / palette objects / the THREE.Color passed in.
 * API:       TAU, FONT
 *            clamp(x, a, b), lerp(a, b, k), smooth(x) (smoothstep 0..1)
 *            seg(t, a, b)   linear 0..1 progress of t between a and b
 *            sseg(t, a, b)  smoothstep progress
 *            win(t, a, b, w=0.7)  fade in at a, out at b (ramp width w) — label/opacity windows
 *            step(t, fps=12)      stop-motion time (floor to 1/fps) — feed it to every figure loop
 *            vnoise(x, z)   deterministic value noise 0..1 (seedless hash, smooth)
 *            mixInto(T, target, hexA, hexB, k)  target THREE.Color = mix (cached source colours)
 *            mixPal(T, A, B, k)  palette object lerp: hex strings mix, numbers lerp, arrays lerp
 *                                element-wise (same length), anything else switches at k = 0.5
 * Invariants: PURE and deterministic (no Math.random, Date, performance.now). Safe to call from
 *            render3d every frame. mixPal allocates two THREE.Color per call (cheap; fine per frame).
 * Failure:   never throws on numbers; mixPal/mixInto throw only on a broken THREE.
 */

export const TAU = Math.PI * 2;
export const FONT = '"Segoe UI", system-ui, sans-serif';
export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, k) => a + (b - a) * k;
/** Linear 0..1 progress of t between a and b. */
export const seg = (t, a, b) => clamp((t - a) / (b - a || 1), 0, 1);
/** Smoothstep 0..1. */
export const smooth = (x) => { const k = clamp(x, 0, 1); return k * k * (3 - 2 * k); };
/** Smoothstep progress of t between a and b. */
export const sseg = (t, a, b) => smooth(seg(t, a, b));
/** Fade in at a, out at b (width w). */
export const win = (t, a, b, w = 0.7) => clamp((t - a) / w, 0, 1) * (1 - clamp((t - b) / w, 0, 1));
/** Stop-motion time (default 12 fps). */
export const step = (t, fps = 12) => Math.floor(t * fps) / fps;

/** Cheap deterministic value noise (pure; seedless hash). */
export function vnoise(x, z) {
  const h = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  return lerp(lerp(h(xi, zi), h(xi + 1, zi), u), lerp(h(xi, zi + 1), h(xi + 1, zi + 1), u), v);
}

const _ca = {}, _cb = {};
/** Mix two hex colours into a THREE.Color target (k 0..1). */
export function mixInto(T, target, a, b, k) {
  const { THREE } = T;
  const A = _ca[a] || (_ca[a] = new THREE.Color(a));
  const B = _cb[b] || (_cb[b] = new THREE.Color(b));
  target.copy(A).lerp(B, clamp(k, 0, 1));
  return target;
}

/** Lerp a palette object {top, mid, bot, fog, ...} of hex strings → hex strings. */
export function mixPal(T, A, B, k) {
  const { THREE } = T;
  const out = {};
  const c1 = new THREE.Color(), c2 = new THREE.Color();
  for (const key of Object.keys(A)) {
    if (typeof A[key] === 'string' && typeof B[key] === 'string') {
      c1.set(A[key]); c2.set(B[key]); c1.lerp(c2, clamp(k, 0, 1));
      out[key] = '#' + c1.getHexString();
    } else if (typeof A[key] === 'number') out[key] = lerp(A[key], B[key], clamp(k, 0, 1));
    else if (Array.isArray(A[key]) && Array.isArray(B[key]) && A[key].length === B[key].length) {
      out[key] = A[key].map((v, i) => lerp(v, B[key][i], clamp(k, 0, 1)));
    } else out[key] = k < 0.5 ? A[key] : B[key];
  }
  return out;
}
