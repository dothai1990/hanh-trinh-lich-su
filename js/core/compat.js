/**
 * js/core/compat.js — browser feature detection + tiny polyfills (iteration-2 spec §1,
 *                     "Safari gaps"). Imported first by js/main.js.
 *
 * Role:      make older iPadOS Safari / Android Chrome run the same scene code as desktop.
 * Inputs:    none (runs once at import).
 * Outputs:   CAPS = { filter, roundRect, fullscreen, touch, offscreen }
 *              filter     ctx.filter really applies (blur etc.); false on Safari < 18
 *              roundRect  native CanvasRenderingContext2D.roundRect existed before polyfill
 *              fullscreen element Fullscreen API usable (standard or webkit-prefixed)
 *              touch      coarse pointer / touch points present
 *              offscreen  OffscreenCanvas exists (never required: makeCanvas uses <canvas>)
 *            Polyfills installed when missing: CanvasRenderingContext2D.prototype.roundRect
 *            and Path2D.prototype.roundRect (number or [radii] like the standard, clamped).
 *            requestFullscreen(el) / exitFullscreen() / isFullscreen() helpers.
 * Invariants: idempotent; never overrides a native implementation; no DOM writes.
 * Failure:   every probe is wrapped in try/catch and reports false on error.
 */

function probeFilter() {
  try {
    const c = document.createElement('canvas');
    c.width = c.height = 8;
    const ctx = c.getContext('2d');
    if (!ctx || !('filter' in ctx)) return false;
    ctx.filter = 'blur(2px)';
    if (ctx.filter !== 'blur(2px)') return false;
    // Safari may keep the string but ignore it: draw a sharp dot and look for spread
    ctx.fillStyle = '#fff';
    ctx.fillRect(3, 3, 2, 2);
    ctx.filter = 'none';
    const d = ctx.getImageData(0, 0, 8, 8).data;
    return d[(0 * 8 + 3) * 4 + 3] > 0 || d[(3 * 8 + 0) * 4 + 3] > 0 || d[(1 * 8 + 1) * 4 + 3] > 0;
  } catch (_) { return false; }
}

function roundRectPoly(x, y, w, h, radii = 0) {
  let r = Array.isArray(radii) ? radii : [radii];
  r = r.map((v) => (typeof v === 'object' && v ? Number(v.x) || 0 : Number(v) || 0));
  let [tl, tr, br, bl] = r.length === 1 ? [r[0], r[0], r[0], r[0]]
    : r.length === 2 ? [r[0], r[1], r[0], r[1]]
      : r.length === 3 ? [r[0], r[1], r[2], r[1]] : r;
  if (w < 0) { x += w; w = -w; }
  if (h < 0) { y += h; h = -h; }
  const k = Math.min(1, w / Math.max(1e-9, tl + tr), w / Math.max(1e-9, bl + br),
    h / Math.max(1e-9, tl + bl), h / Math.max(1e-9, tr + br));
  tl *= k; tr *= k; br *= k; bl *= k;
  this.moveTo(x + tl, y);
  this.lineTo(x + w - tr, y);
  this.arcTo(x + w, y, x + w, y + tr, tr);
  this.lineTo(x + w, y + h - br);
  this.arcTo(x + w, y + h, x + w - br, y + h, br);
  this.lineTo(x + bl, y + h);
  this.arcTo(x, y + h, x, y + h - bl, bl);
  this.lineTo(x, y + tl);
  this.arcTo(x, y, x + tl, y, tl);
  this.closePath();
}

const nativeRoundRect = typeof CanvasRenderingContext2D !== 'undefined'
  && typeof CanvasRenderingContext2D.prototype.roundRect === 'function';
try {
  if (typeof CanvasRenderingContext2D !== 'undefined' && !nativeRoundRect) {
    CanvasRenderingContext2D.prototype.roundRect = roundRectPoly;
  }
  if (typeof Path2D !== 'undefined' && typeof Path2D.prototype.roundRect !== 'function') {
    Path2D.prototype.roundRect = roundRectPoly;
  }
} catch (_) { /* read-only prototype: scenes fall back to rect where they guard */ }

const fsEnabled = () => {
  try { return !!(document.fullscreenEnabled || document.webkitFullscreenEnabled); } catch (_) { return false; }
};

export const CAPS = {
  filter: typeof document !== 'undefined' ? probeFilter() : false,
  roundRect: nativeRoundRect,
  fullscreen: typeof document !== 'undefined' && fsEnabled(),
  touch: typeof window !== 'undefined' && ((window.matchMedia && window.matchMedia('(pointer: coarse)').matches)
    || (navigator.maxTouchPoints || 0) > 0),
  offscreen: typeof OffscreenCanvas !== 'undefined',
};

export function isFullscreen() {
  return !!(document.fullscreenElement || document.webkitFullscreenElement);
}

export function requestFullscreen(el = document.documentElement) {
  try {
    const f = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!f) return Promise.resolve(false);
    const r = f.call(el, { navigationUI: 'hide' });
    return (r && r.then ? r : Promise.resolve()).then(() => true, () => false);
  } catch (_) { return Promise.resolve(false); }
}

export function exitFullscreen() {
  try {
    const f = document.exitFullscreen || document.webkitExitFullscreen;
    if (f && isFullscreen()) { const r = f.call(document); if (r && r.catch) r.catch(() => {}); }
  } catch (_) { /* ignore */ }
}

export function toggleFullscreen() {
  if (isFullscreen()) { exitFullscreen(); return Promise.resolve(false); }
  return requestFullscreen();
}
