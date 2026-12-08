/**
 * js/fx3d/photo.js — REAL images in the 3D world (rule D): framed "ảnh thật" photo cards and plain
 * photo billboards built from an asset id (iteration-6 kit).
 *
 * Role:      photoCard3d: a thin card (box) standing in the set — cream border, the photo, an
 *            optional caption band — all painted into ONE canvas texture on the front face, so one
 *            draw call per card. photoBillboard: the bare image on a plane (paintings, maps, museum
 *            photos as backdrops, or transparent cut-outs that do not need motion; for animated
 *            creatures use ./cutout.js). Both are empty in init3d and get their texture from
 *            bindImages(S, g) in the scene's init (see ./bind.js), which also stores the image's
 *            meta.json entry on userData.meta (kind, note, credit id, w/h, facing...).
 *            The 2D overlay variant (a card drawn on the 2D canvas) is photoCard in ./labels.js.
 * Inputs:    photoCard3d(T, S, key, o): o.width (m, 3), o.caption ('' — e.g. 'ảnh thật'), o.pad
 *              (fraction of width, 0.05), o.border ('#f2ead8'), o.captionColor ('#3a3226'),
 *              o.crop ([x, y, w, h] 0..1), o.maxPx (1024 / 512 on low), o.lit (false: unlit, fog on;
 *              true: MeshStandardMaterial), o.anchor ('center' | 'bottom'), o.depth (m, 0.04*width)
 *            photoBillboard(T, S, key, o): o.height (m, 3) | o.width (m), o.crop, o.maxPx, o.lit,
 *              o.anchor ('bottom' | 'center'), o.transparent (true: alphaTest 0.4 for cut-out PNGs),
 *              o.doubleSide (true)
 * Outputs:   THREE.Group (position/rotation/scale are yours; turn it with faceCamera from
 *            ./figures.js if needed); userData {key, bound, meta, w, h (metres once bound), mat}.
 *            setPhotoAlpha(obj, a) — per-frame fade (0 hides; transparent only while fading).
 * Invariants: the card face reads at 1920x1080 when it covers >= ~300 px; caption text Vietnamese
 *            with full diacritics; credits come from assets/credits.json via tools/fetch_images.py
 *            (never invent a credit line on the card). Invisible until bound.
 * Failure:   a missing image (placeholder canvas from js/core/assets.js) shows the grey "?" picture.
 */
import { clamp, FONT } from './util.js';
import { register, imageTexture, maxPxFor } from './bind.js';

function rrPath(c, x, y, w, h, r) {
  const q = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + q, y); c.arcTo(x + w, y, x + w, y + h, q); c.arcTo(x + w, y + h, x, y + h, q);
  c.arcTo(x, y + h, x, y, q); c.arcTo(x, y, x + w, y, q); c.closePath();
}

/** Framed photo card (one texture, one draw call). */
export function photoCard3d(T, S, key, o = {}) {
  const { THREE } = T;
  const width = o.width ?? 3;
  const depth = o.depth ?? width * 0.04;
  const geo = new THREE.BoxGeometry(1, 1, depth);
  const M = o.lit ? THREE.MeshStandardMaterial : THREE.MeshBasicMaterial;
  const extra = o.lit ? { roughness: 0.9, metalness: 0 } : {};
  const face = new M({ color: '#ffffff', ...extra });
  const edge = new M({ color: o.border || '#f2ead8', ...extra });
  face.visible = false; edge.visible = false;
  const mesh = new THREE.Mesh(geo, [edge, edge, edge, edge, face, edge]);
  mesh.castShadow = !!o.lit;
  const grp = new THREE.Group();
  grp.add(mesh);
  grp.userData = { key, bound: false, meta: null, w: width, h: width, mats: [face, edge], mesh };
  register(T, S, key, (img, meta) => {
    const ph = imageTexture(T, img, { maxPx: o.maxPx ?? maxPxFor(T), crop: o.crop });
    const src = ph.image;
    const PX = src.width;                      // card canvas: photo width + border
    const pad = Math.round(PX * (o.pad ?? 0.05));
    const capH = o.caption ? Math.round(PX * 0.11) : 0;
    const cw = PX + pad * 2, chh = src.height + pad * 2 + capH;
    const tex = T.canvasTexture(cw, chh, (c) => {
      c.fillStyle = o.border || '#f2ead8';
      c.fillRect(0, 0, cw, chh);
      c.save(); rrPath(c, pad, pad, PX, src.height, Math.max(2, PX * 0.006)); c.clip();
      c.drawImage(src, pad, pad);
      c.restore();
      c.strokeStyle = 'rgba(60,50,38,0.35)'; c.lineWidth = Math.max(1, PX * 0.003);
      c.strokeRect(pad, pad, PX, src.height);
      if (o.caption) {
        c.fillStyle = o.captionColor || '#3a3226';
        c.font = `600 ${Math.round(capH * 0.55)}px ${FONT}`;
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(o.caption, cw / 2, chh - capH / 2 - pad * 0.4);
      }
    });
    face.map = tex; face.visible = true; face.needsUpdate = true;
    edge.visible = true;
    const h = width * (chh / cw);
    mesh.scale.set(width, h, 1);
    mesh.position.y = o.anchor === 'bottom' ? h / 2 : 0;
    Object.assign(grp.userData, { bound: true, meta, w: width, h });
  });
  return grp;
}

/** Bare image on a plane (backdrop painting/photo, or a still cut-out PNG). */
export function photoBillboard(T, S, key, o = {}) {
  const { THREE } = T;
  const geo = new THREE.PlaneGeometry(1, 1);
  const transparentCut = o.transparent ?? false;
  const opts = { color: '#ffffff', side: o.doubleSide === false ? THREE.FrontSide : THREE.DoubleSide, alphaTest: transparentCut ? 0.4 : 0, fog: true };
  const mat = o.lit ? new THREE.MeshStandardMaterial({ ...opts, roughness: 1, metalness: 0 }) : new THREE.MeshBasicMaterial(opts);
  mat.visible = false;
  const mesh = new THREE.Mesh(geo, mat);
  const grp = new THREE.Group();
  grp.add(mesh);
  grp.userData = { key, bound: false, meta: null, w: 1, h: 1, mats: [mat], mesh };
  register(T, S, key, (img, meta) => {
    const tex = imageTexture(T, img, { maxPx: o.maxPx ?? maxPxFor(T), crop: o.crop });
    mat.map = tex; mat.visible = true; mat.needsUpdate = true;
    const a = tex.userData.aspect;
    const h = o.width ? o.width / a : (o.height ?? 3), w = h * a;
    mesh.scale.set(w, h, 1);
    mesh.position.y = (o.anchor || 'bottom') === 'bottom' ? h / 2 : 0;
    Object.assign(grp.userData, { bound: true, meta, w, h });
  });
  return grp;
}

/** Per frame: fade a photo card/billboard (0 hides it). */
export function setPhotoAlpha(obj, a) {
  const k = clamp(a, 0, 1);
  obj.visible = k > 0.001;
  for (const m of obj.userData.mats || []) { m.opacity = k; m.transparent = k < 1; }
}
