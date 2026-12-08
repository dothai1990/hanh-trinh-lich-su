/**
 * js/fx3d/bind.js — attach the scene's loaded images (assets) to 3D objects built in init3d.
 *
 * Role:      init3d(T, S) runs BEFORE the scene's init(S, g) and T has no access to the loaded
 *            images, so image-based kit objects (photo cards, photo billboards, cut-out creatures)
 *            are built empty in init3d and registered on S; the scene's init(S, g) then calls
 *            bindImages(S, g) once, which turns g.img(key) + g.meta(key) into textures. The engine
 *            always calls init3d (inside createThree) before init (ensureInit) and both before the
 *            first frame (js/ui/scene.js, js/core/check.js, js/ui/chapter.js).
 * Inputs:    register(T, S, key, apply(tex, img, meta)) — called by the kit builders;
 *            bindImages(S, g) — g.img/g.meta of the 2D render API (keys declared in scene.images).
 * Outputs:   imageTexture(T, img, {maxPx=1024, crop=[0,0,1,1]}) -> CanvasTexture (sRGB, tracked) of
 *            the image, downscaled so its longest side <= maxPx (tablet memory), optional crop.
 *            Registered objects get userData.bound = true and userData.meta = the meta.json entry.
 * Usage:     init3d(T, S) { S.card = photoCard3d(T, S, 'drum', {...}); ... }
 *            init(S, g) { bindImages(S, g); }        // REQUIRED when any image object exists
 * Invariants: bindImages is idempotent (second call is a no-op) and does nothing when 3D did not
 *            initialise (no WebGL: S has no registry). Unbound objects stay invisible
 *            (material.visible = false) so a forgotten bindImages shows up as a missing picture,
 *            never as a white rectangle.
 * Failure:   an undeclared key throws from g.img (the player/check report it as an init error).
 */

const REG = '__fx3dImages';

/** Register an image consumer (kit-internal; scenes use the builders). */
export function register(T, S, key, apply) {
  if (!S[REG]) S[REG] = { done: false, list: [] };
  S[REG].list.push({ T, key, apply });
}

/** Texture from a loaded image/canvas, downscaled to maxPx and optionally cropped [x, y, w, h] 0..1. */
export function imageTexture(T, img, { maxPx = 1024, crop = [0, 0, 1, 1] } = {}) {
  const iw = img.naturalWidth || img.width || 1, ih = img.naturalHeight || img.height || 1;
  const sx = crop[0] * iw, sy = crop[1] * ih, sw = Math.max(1, crop[2] * iw), sh = Math.max(1, crop[3] * ih);
  const k = Math.min(1, maxPx / Math.max(sw, sh));
  const w = Math.max(2, Math.round(sw * k)), h = Math.max(2, Math.round(sh * k));
  const tex = T.canvasTexture(w, h, (c) => {
    try { c.drawImage(img, sx, sy, sw, sh, 0, 0, w, h); } catch (_) { /* placeholder/broken image */ }
  });
  tex.userData = { w: sw, h: sh, aspect: sw / sh };
  return tex;
}

/** Resolve every registered image object of this scene (call from init(S, g)). */
export function bindImages(S, g) {
  const R = S[REG];
  if (!R || R.done) return;
  R.done = true;
  for (const e of R.list) {
    const img = g.img(e.key);
    const meta = g.meta(e.key) || {};
    e.apply(img, meta);
  }
}

/** Default max texture size for a quality level (1024 normal, 512 on the low level). */
export const maxPxFor = (T, px = 1024) => (T.quality < 0.75 ? Math.round(px / 2) : px);
