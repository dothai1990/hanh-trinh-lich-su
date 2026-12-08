/**
 * js/fx3d/figures.js — drawn silhouettes as stop-motion billboards, puffs, glow-free sprites and
 * ground blobs (iteration-6 kit). For PHOTO cut-outs (asset images) see ./cutout.js.
 *
 * Role:      faceless person silhouettes painted into canvas textures (one texture per pose = one
 *            stop-motion frame), shown as THREE.Sprites with their feet at the sprite position; soft
 *            puff textures (smoke, mist, clouds); textured sprites; a soft contact shadow blob; and
 *            a Y-axis "face the camera" helper for planes. drawPerson/silTex/figureSprite/setFrame/
 *            faceDir/puffTex/texSprite are the c09 pilot helpers unchanged.
 * Inputs:    T (three host); a 2D context for drawPerson; pose objects (below); sizes in metres.
 * Outputs:   CanvasTextures / Sprites / Meshes (built in init3d); per-frame setters.
 * API:       drawPerson(ctx, x, y, h, pose, color='#16110c', rim=null)  feet at (x, y), height h px.
 *              pose {lean, aL, aR (shoulder angle from straight down, + = forward), eL, eR (elbow),
 *              lL, lR (hip), kL, kR (knee), bend (waist), knot (topknot), feather (headdress),
 *              cloak 0..1, skirt, sleeves 0..1, kid, hold: null|'pole'|'mallet'|'pestle'|'oar'|'stick'|
 *              'flag', holdAng (rad), holdHand 'L'|'R'}
 *            POSES {stand, walkA, walkB, waveA, waveB, point, carryA, carryB, rowA, rowB, sit, bendA,
 *              bendB} — ready poses (spread and override: {...POSES.walkA, kid: true})
 *            silTex(T, w, h, pose|fn(ctx, w, h), {dx, scale=0.92, color, rim}) -> CanvasTexture
 *            figureSprite(T, frames[], size, aspect=0.5, {fog=true, color}) -> Sprite (center = feet)
 *            personSprite(T, posesArray, size, {w=128, h=256, color, rim, aspect}) -> Sprite (one
 *              texture per pose; e.g. [POSES.walkA, POSES.walkB])
 *            setFrame(sprite, i)   pick frame i (wraps; negative ok) — i from step(t, 12)
 *            frameAt(t, fps=4, n=2, offset=0) -> index   stop-motion frame number for setFrame
 *            faceDir(sprite, dir)  mirror (dir -1) keeping the height
 *            puffTex(T, seed='puff', color='255,255,255') -> soft blob texture
 *            texSprite(T, tex, w, h, {opacity=1, fog=true, color, additive}) -> Sprite
 *            shadowBlob(T, r=1, opacity=0.45) -> flat Mesh (soft dark ellipse on the ground; set
 *              y = ground + 0.02; scale x/z for long animals)
 *            faceCamera(obj, camera)  rotate obj about Y so its +z faces the camera (planes,
 *              cut-outs, cards); uses obj.position, so keep such objects in an un-rotated parent
 * Invariants: deterministic (T.rng only); textures are tracked by T.canvasTexture, sprite materials by
 *            T.track. Child safety (iteration-4 rules): figures are faceless, hold tools only —
 *            poles, oars, mallets, pestles, sticks, flags, drumsticks; never weapons.
 * Failure:   builders throw only on a broken THREE; setFrame on a sprite without frames throws.
 */
import { TAU } from './util.js';

/**
 * Draw a faceless person silhouette on a 2D context. (x,y) = feet, h = height px.
 * pose: {lean (rad, + = forward/right), aL, aR (shoulder angle from straight down, + = forward),
 *        eL, eR (elbow bend), lL, lR (hip angle), kL, kR (knee bend), bend (waist bend rad),
 *        knot (topknot), cloak (0..1 flutter), hold: null|'pole'|'mallet'|'pestle'|'oar'|'stick'|'flag',
 *        holdAng (rad of the held thing), kid, skirt, sleeves (long fairy sleeves 0..1)}
 */
export function drawPerson(c, x, y, h, pose = {}, color = '#16110c', rim = null) {
  const s = h / 100;
  const P = { lean: 0, aL: 0.15, aR: -0.15, eL: 0, eR: 0, lL: 0.08, lR: -0.08, kL: 0, kR: 0, bend: 0, ...pose };
  const kid = !!P.kid;
  const legLen = kid ? 20 : 25, shin = kid ? 19 : 24, torso = kid ? 26 : 31, arm = kid ? 15 : 18, fore = kid ? 14 : 17;
  const headR = kid ? 9.5 : 8;
  const draw = (col, grow) => {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.strokeStyle = col; c.fillStyle = col;
    c.lineCap = 'round'; c.lineJoin = 'round';
    const hip = [0, -(legLen + shin)];
    const limb = (ox, oy, a1, l1, a2, l2, w) => {
      const x1 = ox + Math.sin(a1) * l1, y1 = oy + Math.cos(a1) * l1;
      const x2 = x1 + Math.sin(a1 + a2) * l2, y2 = y1 + Math.cos(a1 + a2) * l2;
      c.lineWidth = w + grow;
      c.beginPath(); c.moveTo(ox, oy); c.lineTo(x1, y1); c.lineTo(x2, y2); c.stroke();
      return [x2, y2];
    };
    // legs (angle from straight down, + = forward = +x)
    limb(hip[0] - 2, hip[1], P.lL, legLen, -P.kL, shin, 7.5);
    limb(hip[0] + 2, hip[1], P.lR, legLen, -P.kR, shin, 7.5);
    // torso (lean + bend)
    const tilt = P.lean + P.bend;
    const sh = [hip[0] + Math.sin(tilt) * torso, hip[1] - Math.cos(tilt) * torso];
    c.lineWidth = 15 + grow;
    c.beginPath(); c.moveTo(hip[0], hip[1]); c.lineTo(sh[0], sh[1]); c.stroke();
    if (P.skirt) {
      c.beginPath(); c.moveTo(hip[0] - 7, hip[1] - 4); c.lineTo(hip[0] - 13 - grow, hip[1] + 24 + grow);
      c.lineTo(hip[0] + 13 + grow, hip[1] + 24 + grow); c.lineTo(hip[0] + 7, hip[1] - 4); c.closePath(); c.fill();
    }
    if (P.cloak) {
      const f = P.cloak;
      c.beginPath(); c.moveTo(sh[0] - 6, sh[1] + 2);
      c.quadraticCurveTo(sh[0] - 18 - f * 8, (sh[1] + hip[1]) / 2, hip[0] - 16 - f * 14, hip[1] + 26);
      c.lineTo(hip[0] + 4, hip[1] + 20); c.lineTo(sh[0] + 4, sh[1]); c.closePath(); c.fill();
    }
    // head
    const hd = [sh[0] + Math.sin(tilt) * (headR + 4), sh[1] - Math.cos(tilt) * (headR + 4)];
    c.beginPath(); c.arc(hd[0], hd[1], headR + grow * 0.5, 0, TAU); c.fill();
    if (P.knot) { c.beginPath(); c.arc(hd[0] - 2, hd[1] - headR - 2.5, 4 + grow * 0.5, 0, TAU); c.fill(); }
    if (P.feather) { // feather headdress (dancers on the drum, here as cut-outs)
      c.lineWidth = 3 + grow;
      for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(hd[0], hd[1] - headR); c.quadraticCurveTo(hd[0] + i * 6, hd[1] - headR - 14, hd[0] + i * 9 - 8, hd[1] - headR - 22); c.stroke(); }
    }
    // arms
    const hL = limb(sh[0] - 3, sh[1] + 2, P.aL, arm, P.eL, fore, 6);
    const hR = limb(sh[0] + 3, sh[1] + 2, P.aR, arm, P.eR, fore, 6);
    if (P.sleeves) {
      c.globalAlpha *= 0.9;
      for (const [hx, hy, sgn] of [[hL[0], hL[1], -1], [hR[0], hR[1], 1]]) {
        c.beginPath(); c.moveTo(sh[0], sh[1] + 4);
        c.quadraticCurveTo(hx + sgn * 10 * P.sleeves, hy + 4, hx + sgn * 22 * P.sleeves, hy + 26 * P.sleeves);
        c.lineTo(hx, hy); c.closePath(); c.fill();
      }
    }
    if (P.hold) {
      const a = P.holdAng ?? 0;
      const [hx, hy] = P.holdHand === 'L' ? hL : hR;
      const len = { pole: 70, mallet: 34, pestle: 46, oar: 52, stick: 22, flag: 80 }[P.hold] || 40;
      const ex = hx + Math.sin(a) * len, ey = hy - Math.cos(a) * len;
      const bx = hx - Math.sin(a) * len * 0.25, by = hy + Math.cos(a) * len * 0.25;
      c.lineWidth = (P.hold === 'pestle' ? 5 : 4) + grow;
      c.beginPath(); c.moveTo(bx, by); c.lineTo(ex, ey); c.stroke();
      if (P.hold === 'mallet') { c.save(); c.translate(ex, ey); c.rotate(a); c.fillRect(-11 - grow, -7 - grow, 22 + 2 * grow, 14 + 2 * grow); c.restore(); }
      if (P.hold === 'oar') { c.save(); c.translate(bx, by); c.rotate(a); c.beginPath(); c.ellipse(0, 8, 4 + grow, 11 + grow, 0, 0, TAU); c.fill(); c.restore(); }
      if (P.hold === 'flag') { c.save(); c.translate(ex, ey); c.rotate(a); c.fillRect(0, 0, 30 + grow, 20 + grow); c.restore(); }
    }
    c.restore();
  };
  if (rim) draw(rim, 2.4);
  draw(color, 0);
}

/** Ready-made poses (spread + override). Walk/wave/carry/row/bend come in A/B frame pairs. */
export const POSES = {
  stand: { aL: 0.12, aR: -0.12 },
  walkA: { aL: 0.35, aR: -0.3, lL: 0.35, lR: -0.25, kR: 0.3 },
  walkB: { aL: -0.3, aR: 0.35, lL: -0.25, lR: 0.35, kL: 0.3 },
  waveA: { aL: 0.12, aR: 2.6, eR: 0.3 },
  waveB: { aL: 0.12, aR: 2.2, eR: -0.4 },
  point: { aL: 0.12, aR: 1.75, eR: 0.05 },
  carryA: { aL: 2.7, aR: 2.7, eL: 0.4, eR: -0.4, lL: 0.3, lR: -0.2 },
  carryB: { aL: 2.7, aR: 2.7, eL: 0.4, eR: -0.4, lL: -0.2, lR: 0.3 },
  rowA: { bend: 0.35, aL: 1.3, aR: 1.3, eL: 0.2, eR: 0.2, hold: 'oar', holdAng: 2.6, lL: 1.2, lR: 1.2, kL: -1.4, kR: -1.4 },
  rowB: { bend: -0.1, aL: 0.6, aR: 0.6, eL: 0.5, eR: 0.5, hold: 'oar', holdAng: 2.1, lL: 1.2, lR: 1.2, kL: -1.4, kR: -1.4 },
  sit: { aL: 0.6, aR: 0.6, eL: 0.6, eR: 0.6, lL: 1.4, lR: 1.4, kL: -1.4, kR: -1.4 },
  bendA: { bend: 1.1, aL: 0.2, aR: -0.1, eL: 0.2, lL: 0.25, lR: -0.25 },
  bendB: { bend: 0.8, aL: 0.6, aR: 0.3, eL: 0.6, lL: 0.25, lR: -0.25 },
};

/**
 * Canvas texture with a silhouette pose. w×h px, feet at bottom centre (pad 4 px). fn(ctx, w, h)
 * may draw anything instead (props). Returns THREE.CanvasTexture.
 */
export function silTex(T, w, h, pose, o = {}) {
  return T.canvasTexture(w, h, (c) => {
    if (typeof pose === 'function') pose(c, w, h);
    else drawPerson(c, w / 2 + (o.dx || 0) * w, h - 4, h * (o.scale ?? 0.92), pose, o.color || '#16110c', o.rim || null);
  });
}

/**
 * Billboard figure: a Sprite (feet at its position) with a list of frame textures.
 * size = world height; aspect = w/h of the textures. setFrame by index in render3d.
 */
export function figureSprite(T, frames, size, aspect = 0.5, o = {}) {
  const { THREE } = T;
  const mat = new THREE.SpriteMaterial({ map: frames[0], alphaTest: 0.45, transparent: false, fog: o.fog ?? true, color: o.color || '#ffffff', depthWrite: true });
  T.track(mat);
  const s = new THREE.Sprite(mat);
  s.center.set(0.5, 0);
  s.scale.set(size * aspect, size, 1);
  s.userData.frames = frames;
  s.userData.size = size;
  s.userData.aspect = aspect;
  return s;
}

/** Person billboard from a list of poses (one stop-motion frame per pose). */
export function personSprite(T, poses, size, o = {}) {
  const w = o.w || 128, h = o.h || 256;
  const frames = poses.map((p) => silTex(T, w, h, p, { color: o.color, rim: o.rim }));
  return figureSprite(T, frames, size, o.aspect ?? w / h, { fog: o.fog, color: o.tint });
}

export function setFrame(sprite, i) {
  const fr = sprite.userData.frames;
  const tex = fr[((i % fr.length) + fr.length) % fr.length];
  if (sprite.material.map !== tex) sprite.material.map = tex;
}

/** Stop-motion frame index: fps frames per second over n frames (+offset). Pure. */
export const frameAt = (t, fps = 4, n = 2, offset = 0) => ((Math.floor(t * fps) + offset) % n + n) % n;

/** Mirror a billboard horizontally (dir -1) without touching its height. */
export function faceDir(sprite, dir) {
  const { size, aspect } = sprite.userData;
  sprite.scale.set(size * aspect * (dir < 0 ? -1 : 1), size, 1);
}

/** Soft cloud / mist puff texture (radial blobs), for sprites. */
export function puffTex(T, seed = 'puff', color = '255,255,255') {
  return T.canvasTexture(256, 256, (c) => {
    const r = T.rng(seed);
    for (let i = 0; i < 9; i++) {
      const x = 70 + r() * 116, y = 90 + r() * 76, rad = 40 + r() * 50;
      const gr = c.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, `rgba(${color},0.55)`); gr.addColorStop(1, `rgba(${color},0)`);
      c.fillStyle = gr; c.beginPath(); c.arc(x, y, rad, 0, TAU); c.fill();
    }
  });
}

/** Sprite using a texture (normal blending, fog aware). */
export function texSprite(T, tex, w, h, o = {}) {
  const { THREE } = T;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: o.opacity ?? 1, fog: o.fog ?? true, color: o.color || '#ffffff', blending: o.additive ? THREE.AdditiveBlending : THREE.NormalBlending });
  T.track(mat);
  const s = new THREE.Sprite(mat);
  s.scale.set(w, h, 1);
  return s;
}

let blobKey = null;
/** Soft contact shadow on the ground (flat, unlit, transparent). */
export function shadowBlob(T, r = 1, opacity = 0.45) {
  const { THREE } = T;
  if (!blobKey || blobKey.T !== T) {
    blobKey = { T, tex: T.canvasTexture(128, 128, (c) => {
      const gr = c.createRadialGradient(64, 64, 4, 64, 64, 62);
      gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = gr; c.fillRect(0, 0, 128, 128);
    }) };
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * r, 2 * r), new THREE.MeshBasicMaterial({ map: blobKey.tex, transparent: true, opacity, depthWrite: false, fog: true }));
  m.rotation.x = -Math.PI / 2;
  m.renderOrder = 1;
  return m;
}

/** Turn obj about Y so its local +z faces the camera (obj in an un-rotated parent). Pure in poses. */
export function faceCamera(obj, camera) {
  obj.rotation.y = Math.atan2(camera.position.x - obj.position.x, camera.position.z - obj.position.z);
}
