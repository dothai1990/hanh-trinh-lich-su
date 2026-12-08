/**
 * scenes/c07/_lib.js — chapter-7 ("Tổ tiên loài người") helpers for the three.js scenes c07s01..c07s05
 * (mode: '3d', iteration 6), built ON TOP of the shared kit js/fx3d/ (imported, never copied).
 *
 * Role:      what the kit does not have and chapter 7 needs in several scenes:
 *              - drawBody / BODY / bodySprite: faceless hominin silhouettes of body types that
 *                stay consistent across the chapter — 'lucy' (short, long arms, hairy outline),
 *                'habilis' (a little taller, hairy), 'erectus' (tall, long legs, hide wrap), 'sapiens'
 *                (our shape, fur tunic, hair; pose.hair 'long'|'short'|'bun'|'curly', pose.noTunic),
 *                'neander' (stocky, fur cape) and 'modern' (scientists: hat, shirt) — with extra poses
 *                (reach, dig, knap, climb, sit-on-branch, carry branch/torch, paddle...) and child-safe
 *                held things only (walking/digging stick, basket, burning branch, torch, stone, baby,
 *                paddle, flute, needle, brush, notebook, reed); drawn like K.drawPerson (copied and
 *                extended from js/fx3d/figures.js drawPerson, rule 22: chapter-only variant).
 *              - animal silhouettes (antelope, ostrich, horse, reindeer) as 2-frame sprites;
 *              - savanna props: flat-topped acacias (instanced and single), grass tufts (instanced,
 *                tuftGeo), cobbles (instanced), a low-poly lathe volcano;
 *              - the campfire (stepped flame sprites + glow + flickering PointLight + embers) with a
 *                pure setter; hand silhouettes for knapping / fire-drill close-ups;
 *              - cavePanel(): a REAL painting photo composited into a rock texture at bind time
 *                (registered with K.register, bound by K.bindImages), handPath/stencilTex for hand
 *                stencils (c07s04);
 *              - pal(): a preset copy with overrides (keeps every frame readable: the documentary
 *                night look but brighter exposure / hemisphere fill than the raw presets).
 * Inputs:    T (three host, js/core/three3d.js header) for builders (init3d only); plain numbers
 *            (seconds, metres) for per-frame setters; a 2D context for drawBody.
 * Outputs:   THREE objects / CanvasTextures (tracked by T.canvasTexture / T.track) and pure setters.
 * Invariants: PURE & DETERMINISTIC — randomness only via T.rng(seed) inside builders; setters are pure
 *            functions of their arguments (fire flicker = sum of two sines of time). Figures are
 *            faceless; nobody holds a spear, club or a stone raised toward anyone (storyboard §4).
 * Failure:   builders throw only on a broken THREE (the engine then shows its 2D fallback frame).
 */
import * as K from '../../js/fx3d/index.js';

const { TAU, clamp, lerp } = K;

/** Atmosphere preset copy with overrides (readability pass: chapter 7 never goes near-black). */
export function pal(name, o = {}) {
  return { ...K.preset(name), ...o };
}

// ---------------------------------------------------------------------------------------
// silhouettes
// ---------------------------------------------------------------------------------------

const TYPES = {
  lucy: { leg: 19, shin: 17, torso: 30, arm: 22, fore: 21, headR: 9.5, tw: 17, fuzz: true, jaw: 3, lean: 0.06 },
  habilis: { leg: 22, shin: 21, torso: 30, arm: 20, fore: 19, headR: 8.6, tw: 15, fuzz: true, jaw: 1.5, lean: 0.03 },
  erectus: { leg: 27, shin: 26, torso: 30, arm: 17, fore: 16, headR: 7.6, tw: 13, wrap: true },
  sapiens: { leg: 25, shin: 24, torso: 31, arm: 18, fore: 17, headR: 8, tw: 14, hair: true, tunic: true },
  neander: { leg: 22, shin: 21, torso: 32, arm: 17, fore: 15, headR: 8.6, tw: 18, hair: true, tunic: true, cape: true },
  modern: { leg: 25, shin: 24, torso: 31, arm: 18, fore: 17, headR: 8, tw: 14, hat: true },
};

/**
 * Faceless silhouette on a 2D context; (x, y) = feet, h = height px. pose = K.POSES-style object
 * (+ hold: 'staff'|'stick'|'dig'|'branch'|'torch'|'stone'|'basket'|'paddle'|'flute'|'needle'|'brush'|
 * 'book'|'reed', holdAng, holdHand, baby, kid). type = key of TYPES.
 */
export function drawBody(c, x, y, h, pose = {}, type = 'sapiens', color = '#1c140e', rim = null) {
  const B = TYPES[type] || TYPES.sapiens;
  const P = { lean: B.lean || 0, aL: 0.15, aR: -0.15, eL: 0, eR: 0, lL: 0.08, lR: -0.08, kL: 0, kR: 0, bend: 0, ...pose };
  const kid = !!P.kid;
  const kf = kid ? 0.82 : 1;
  const leg = B.leg * kf, shin = B.shin * kf, torso = B.torso * (kid ? 0.86 : 1), arm = B.arm * kf, fore = B.fore * kf;
  const headR = B.headR * (kid ? 1.18 : 1);
  const s = h / 100;
  const draw = (col, grow) => {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.strokeStyle = col; c.fillStyle = col;
    c.lineCap = 'round'; c.lineJoin = 'round';
    const hip = [0, -(leg + shin)];
    const limb = (ox, oy, a1, l1, a2, l2, w) => {
      const x1 = ox + Math.sin(a1) * l1, y1 = oy + Math.cos(a1) * l1;
      const x2 = x1 + Math.sin(a1 + a2) * l2, y2 = y1 + Math.cos(a1 + a2) * l2;
      c.lineWidth = w + grow;
      c.beginPath(); c.moveTo(ox, oy); c.lineTo(x1, y1); c.lineTo(x2, y2); c.stroke();
      return [x2, y2];
    };
    limb(hip[0] - 2, hip[1], P.lL, leg, -P.kL, shin, type === 'neander' ? 9 : 7.5);
    limb(hip[0] + 2, hip[1], P.lR, leg, -P.kR, shin, type === 'neander' ? 9 : 7.5);
    const tilt = P.lean + P.bend;
    const sh = [hip[0] + Math.sin(tilt) * torso, hip[1] - Math.cos(tilt) * torso];
    c.lineWidth = B.tw + grow;
    c.beginPath(); c.moveTo(hip[0], hip[1]); c.lineTo(sh[0], sh[1]); c.stroke();
    // clothing
    if (B.wrap) {
      c.beginPath(); c.moveTo(hip[0] - 8, hip[1] - 6); c.lineTo(hip[0] - 11 - grow, hip[1] + 13 + grow);
      c.lineTo(hip[0] + 11 + grow, hip[1] + 13 + grow); c.lineTo(hip[0] + 8, hip[1] - 6); c.closePath(); c.fill();
    }
    if (B.tunic && !P.noTunic) {
      c.beginPath(); c.moveTo(sh[0] - 8, sh[1] + 2); c.lineTo(hip[0] - 13 - grow, hip[1] + 20 + grow);
      for (let i = -12; i <= 12; i += 4) c.lineTo(hip[0] + i + grow * Math.sign(i), hip[1] + 20 + (i % 8 ? 3 : 0) + grow);
      c.lineTo(hip[0] + 13 + grow, hip[1] + 20 + grow); c.lineTo(sh[0] + 8, sh[1] + 2); c.closePath(); c.fill();
    }
    if (B.cape) {
      c.beginPath(); c.moveTo(sh[0] - 11 - grow, sh[1] + 4);
      c.quadraticCurveTo(sh[0], sh[1] - 6 - grow, sh[0] + 11 + grow, sh[1] + 4);
      c.lineTo(sh[0] + 9, sh[1] + 16); c.lineTo(sh[0] - 9, sh[1] + 16); c.closePath(); c.fill();
    }
    if (B.fuzz) { // hairy outline: small bumps along the back and shoulders
      for (let k = 0; k <= 5; k++) {
        const f = k / 5;
        const px = lerp(hip[0], sh[0], f), py = lerp(hip[1], sh[1], f);
        c.beginPath(); c.arc(px - 6 - grow * 0.3, py, 3.2 + grow * 0.5, 0, TAU); c.fill();
      }
    }
    // head (jaw forward for 'lucy')
    const hd = [sh[0] + Math.sin(tilt) * (headR + 3.5) + (B.jaw || 0) * 0.4, sh[1] - Math.cos(tilt) * (headR + 3.5)];
    c.beginPath(); c.arc(hd[0], hd[1], headR + grow * 0.5, 0, TAU); c.fill();
    if (B.jaw) { c.beginPath(); c.ellipse(hd[0] + B.jaw, hd[1] + headR * 0.45, headR * 0.65 + grow * 0.4, headR * 0.5 + grow * 0.4, 0, 0, TAU); c.fill(); }
    const hs = P.hair || (B.hair ? 'long' : null);
    if (hs === 'long') { c.beginPath(); c.ellipse(hd[0] - 3, hd[1] + 2, headR * 0.95 + grow * 0.4, headR * 1.35 + grow * 0.4, 0.3, 0, TAU); c.fill(); }
    if (hs === 'bun') { c.beginPath(); c.arc(hd[0] - 2, hd[1] - headR - 2, 4.5 + grow * 0.5, 0, TAU); c.fill(); }
    if (hs === 'curly') { for (let k = 0; k < 7; k++) { const a = -3.0 + k * 0.45; c.beginPath(); c.arc(hd[0] + Math.cos(a) * headR, hd[1] + Math.sin(a) * headR, 3.6 + grow * 0.5, 0, TAU); c.fill(); } }
    if (hs === 'short') { c.beginPath(); c.arc(hd[0], hd[1] - 1, headR + 1.5 + grow * 0.5, Math.PI * 1.05, Math.PI * 1.95); c.fill(); }
    if (B.hat) { c.fillRect(hd[0] - headR - 5 - grow, hd[1] - headR * 0.4 - grow, 2 * headR + 10 + 2 * grow, 3.5 + 2 * grow); c.beginPath(); c.arc(hd[0], hd[1] - headR * 0.4, headR * 0.85 + grow * 0.5, Math.PI, TAU); c.fill(); }
    if (B.fuzz) { for (let k = 0; k < 5; k++) { const a = -2.4 + k * 0.5; c.beginPath(); c.arc(hd[0] + Math.cos(a) * headR, hd[1] + Math.sin(a) * headR, 2.6 + grow * 0.5, 0, TAU); c.fill(); } }
    // baby carried on the back (a small round bundle)
    if (P.baby) {
      const bx = lerp(hip[0], sh[0], 0.7) - 10, by = lerp(hip[1], sh[1], 0.7);
      c.beginPath(); c.arc(bx, by, 7 + grow * 0.5, 0, TAU); c.fill();
      c.beginPath(); c.arc(bx - 1, by - 9, 4.6 + grow * 0.5, 0, TAU); c.fill();
    }
    // arms
    const hL = limb(sh[0] - 3, sh[1] + 2, P.aL, arm, P.eL, fore, type === 'neander' ? 7.5 : 6);
    const hR = limb(sh[0] + 3, sh[1] + 2, P.aR, arm, P.eR, fore, type === 'neander' ? 7.5 : 6);
    if (P.hold) {
      const a = P.holdAng ?? 0;
      const [hx, hy] = P.holdHand === 'L' ? hL : hR;
      const len = { staff: 38, stick: 66, dig: 44, branch: 40, torch: 30, paddle: 54, flute: 14, needle: 9, brush: 10, reed: 16, book: 0, stone: 0, basket: 0 }[P.hold] ?? 30;
      const ex = hx + Math.sin(a) * len, ey = hy - Math.cos(a) * len;
      const bx = hx - Math.sin(a) * len * 0.2, by = hy + Math.cos(a) * len * 0.2;
      if (len > 0) {
        c.lineWidth = (P.hold === 'branch' || P.hold === 'torch' ? 4.5 : P.hold === 'staff' ? 4.6 : 3.2) + grow;
        c.beginPath(); c.moveTo(bx, by); c.lineTo(ex, ey); c.stroke();
      }
      if (P.hold === 'staff') { // short blunt walking staff: shoulder-low, crooked knob on top (never a spear, review m6)
        c.beginPath(); c.arc(ex + Math.cos(a) * 3.2, ey - Math.sin(a) * 3.2, 4.8 + grow * 0.5, 0, TAU); c.fill();
      }
      if (P.hold === 'branch') { // a forked dry branch
        c.lineWidth = 2.6 + grow;
        c.beginPath(); c.moveTo(lerp(bx, ex, 0.6), lerp(by, ey, 0.6)); c.lineTo(ex + 8, ey + 4); c.stroke();
      }
      if (P.hold === 'paddle') { c.save(); c.translate(bx, by); c.rotate(a); c.beginPath(); c.ellipse(0, 10, 4.5 + grow, 12 + grow, 0, 0, TAU); c.fill(); c.restore(); }
      if (P.hold === 'stone') { c.beginPath(); c.ellipse(hx + 1, hy - 1, 5 + grow, 4.2 + grow, 0.4, 0, TAU); c.fill(); }
      if (P.hold === 'basket') { c.beginPath(); c.moveTo(hx - 9 - grow, hy); c.lineTo(hx + 9 + grow, hy); c.lineTo(hx + 6 + grow, hy + 13 + grow); c.lineTo(hx - 6 - grow, hy + 13 + grow); c.closePath(); c.fill(); }
      if (P.hold === 'book') { c.fillRect(hx - 7 - grow, hy - 9 - grow, 12 + 2 * grow, 10 + 2 * grow); }
    }
    c.restore();
  };
  if (rim) draw(rim, 2.6);
  draw(color, 0);
}

/** Extra poses (spread K.POSES too). A/B pairs are stop-motion frames. */
export const BODY = {
  ...K.POSES,
  stand: { aL: 0.1, aR: -0.1 },
  walkA: { aL: 0.4, aR: -0.35, lL: 0.38, lR: -0.28, kR: 0.32 },
  walkB: { aL: -0.35, aR: 0.4, lL: -0.28, lR: 0.38, kL: 0.32 },
  stickA: { aL: 0.35, aR: 0.55, eR: -0.2, lL: 0.38, lR: -0.28, kR: 0.32, hold: 'staff', holdAng: 0.15 },
  stickB: { aL: -0.3, aR: 0.45, eR: -0.2, lL: -0.28, lR: 0.38, kL: 0.32, hold: 'staff', holdAng: 0.1 },
  reach: { aL: 0.25, aR: 2.85, eR: 0.15, lL: 0.05, lR: -0.05 },
  reachB: { aL: 2.6, aR: 0.2, eL: -0.2, lL: 0.05, lR: -0.05 },
  digA: { bend: 0.85, aL: 1.0, aR: 0.85, eL: 0.25, eR: 0.2, hold: 'dig', holdAng: 2.75, lL: 0.32, lR: -0.3, kL: 0.35 },
  digB: { bend: 0.6, aL: 0.75, aR: 0.6, eL: 0.4, eR: 0.35, hold: 'dig', holdAng: 2.55, lL: 0.32, lR: -0.3, kL: 0.35 },
  sit: { aL: 0.7, aR: 0.6, eL: 0.6, eR: 0.7, lL: 1.45, lR: 1.4, kL: -1.45, kR: -1.4 },
  knapUp: { bend: 0.25, aL: 1.2, aR: 2.1, eL: 0.4, eR: 0.7, lL: 1.45, lR: 1.4, kL: -1.5, kR: -1.45, hold: 'stone' },
  knapDown: { bend: 0.45, aL: 1.2, aR: 1.25, eL: 0.4, eR: 0.25, lL: 1.45, lR: 1.4, kL: -1.5, kR: -1.45, hold: 'stone' },
  nodA: { bend: 0.15, aL: 0.9, aR: 0.9, eL: 0.6, eR: 0.6, lL: 1.45, lR: 1.4, kL: -1.5, kR: -1.45 },
  nodB: { bend: 0.4, aL: 0.9, aR: 0.9, eL: 0.6, eR: 0.6, lL: 1.45, lR: 1.4, kL: -1.5, kR: -1.45 },
  kneelA: { bend: 0.7, aL: 1.3, aR: 1.0, eL: 0.3, eR: 0.5, lL: 1.2, lR: 0.2, kL: -1.6, kR: -2.0, hold: 'brush', holdAng: 2.4 },
  kneelB: { bend: 0.9, aL: 1.0, aR: 1.3, eL: 0.5, eR: 0.3, lL: 1.2, lR: 0.2, kL: -1.6, kR: -2.0, hold: 'brush', holdAng: 2.7 },
  book: { aL: 1.1, aR: 1.0, eL: 0.6, eR: 0.7, hold: 'book' },
  climbA: { aL: 2.9, aR: 2.5, eL: 0.2, eR: 0.3, lL: 0.9, lR: -0.1, kL: -1.0 },
  climbB: { aL: 2.5, aR: 2.9, eL: 0.3, eR: 0.2, lL: -0.1, lR: 0.9, kR: -1.0 },
  branchSit: { aL: 1.6, aR: 0.4, eL: -0.4, lL: 1.4, lR: 1.2, kL: -1.3, kR: -0.9, bend: 0.15 },
  carryBranch: { aL: 0.3, aR: 1.55, eR: -0.35, lL: 0.3, lR: -0.25, kR: 0.25, hold: 'branch', holdAng: 0.75 },
  carryBranchB: { aL: -0.25, aR: 1.5, eR: -0.35, lL: -0.25, lR: 0.3, kL: 0.25, hold: 'branch', holdAng: 0.8 },
  torchA: { aL: 0.3, aR: 1.7, eR: -0.5, lL: 0.32, lR: -0.24, kR: 0.28, hold: 'torch', holdAng: 0.35 },
  torchB: { aL: -0.25, aR: 1.65, eR: -0.5, lL: -0.24, lR: 0.32, kL: 0.28, hold: 'torch', holdAng: 0.4 },
  sitWarm: { bend: 0.35, aL: 1.3, aR: 1.3, eL: 0.9, eR: 0.9, lL: 1.45, lR: 1.4, kL: -1.6, kR: -1.55 },
  shiverA: { bend: 0.3, aL: 0.4, aR: -0.3, eL: 2.2, eR: -2.2, lL: 0.05, lR: -0.05 },
  shiverB: { bend: 0.36, aL: 0.5, aR: -0.4, eL: 2.3, eR: -2.3, lL: 0.05, lR: -0.05 },
  tellA: { bend: 0.1, aL: 0.6, aR: 2.2, eL: 0.6, eR: 0.4, lL: 1.45, lR: 1.4, kL: -1.5, kR: -1.45 },
  tellB: { bend: 0.1, aL: 0.6, aR: 1.7, eL: 0.6, eR: -0.2, lL: 1.45, lR: 1.4, kL: -1.5, kR: -1.45 },
  eatA: { bend: 0.2, aL: 0.8, aR: 2.4, eL: 0.6, eR: 1.6, lL: 1.45, lR: 1.4, kL: -1.5, kR: -1.45 },
  paddleA: { bend: 0.35, aL: 1.3, aR: 1.3, eL: 0.2, eR: 0.2, hold: 'paddle', holdAng: 2.6, lL: 1.3, lR: 1.3, kL: -1.5, kR: -1.5 },
  paddleB: { bend: -0.05, aL: 0.6, aR: 0.6, eL: 0.5, eR: 0.5, hold: 'paddle', holdAng: 2.1, lL: 1.3, lR: 1.3, kL: -1.5, kR: -1.5 },
  gatherA: { bend: 1.15, aL: 0.4, aR: 0.2, eL: 0.3, lL: 0.3, lR: -0.3, kL: 0.3, hold: 'basket', holdHand: 'L' },
  gatherB: { bend: 0.95, aL: 0.6, aR: 0.9, eL: 0.2, eR: 0.2, lL: 0.3, lR: -0.3, kL: 0.3, hold: 'basket', holdHand: 'L' },
  fluteA: { aL: 1.9, aR: 2.1, eL: 1.4, eR: 1.5, hold: 'flute', holdAng: 1.4, lL: 1.45, lR: 1.4, kL: -1.5, kR: -1.45 },
  fluteB: { aL: 1.95, aR: 2.05, eL: 1.5, eR: 1.4, hold: 'flute', holdAng: 1.5, lL: 1.45, lR: 1.4, kL: -1.5, kR: -1.45, bend: 0.06 },
  sewA: { bend: 0.3, aL: 1.2, aR: 1.6, eL: 0.6, eR: 0.9, hold: 'needle', holdAng: 0.6, lL: 1.45, lR: 1.4, kL: -1.5, kR: -1.45 },
  sewB: { bend: 0.3, aL: 1.2, aR: 1.25, eL: 0.6, eR: 0.5, hold: 'needle', holdAng: 1.4, lL: 1.45, lR: 1.4, kL: -1.5, kR: -1.45 },
  danceA: { aL: 2.6, aR: 1.0, eL: 0.4, eR: -0.6, lL: 0.5, lR: -0.1, kL: 0.6 },
  danceB: { aL: 1.0, aR: 2.6, eL: -0.6, eR: 0.4, lL: -0.1, lR: 0.5, kR: 0.6 },
  scrapeA: { bend: 0.2, aL: 1.7, aR: 1.9, eL: 0.2, eR: 0.3, lL: 0.2, lR: -0.2, hold: 'stone' },
  scrapeB: { bend: 0.3, aL: 1.4, aR: 1.5, eL: 0.4, eR: 0.5, lL: 0.2, lR: -0.2, hold: 'stone' },
  sprayA: { bend: 0.1, aL: 1.6, aR: 2.0, eL: 0.1, eR: 1.5, hold: 'reed', holdAng: 1.3 },
  cutA: { bend: 0.7, aL: 1.3, aR: 1.1, eL: 0.2, eR: 0.3, lL: 0.3, lR: -0.3, kL: 0.3, hold: 'stone' },
  cutB: { bend: 0.75, aL: 1.0, aR: 1.5, eL: 0.3, eR: -0.2, lL: 0.3, lR: -0.3, kL: 0.3, hold: 'stone' },
  point: { aL: 0.12, aR: 1.75, eR: 0.05 },
  holdHand: { aL: 0.25, aR: -0.6, lL: 0.05, lR: -0.05 },
};

/** Billboard of a body type: one canvas frame per pose (feet at the sprite position). */
export function bodySprite(T, type, poses, size, o = {}) {
  const w = o.w || 128, h = o.h || 256;
  const frames = poses.map((p) => T.canvasTexture(w, h, (c) => drawBody(c, w / 2, h - 4, h * 0.9, p, type, o.color || '#1c140e', o.rim === undefined ? '#e8b878' : o.rim)));
  return K.figureSprite(T, frames, size, w / h, { fog: o.fog, color: o.tint });
}

// ---------------------------------------------------------------------------------------
// animals (calm silhouettes)
// ---------------------------------------------------------------------------------------

function drawAnimal(c, w, h, kind, f, color, rim) {
  const draw = (col, g) => {
    c.save();
    c.fillStyle = col; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
    const legs = (pts, len, wd) => {
      c.lineWidth = wd + g;
      pts.forEach(([x, a], i) => { const sw = (i % 2 ? 1 : -1) * (f ? 0.28 : -0.28); c.beginPath(); c.moveTo(x, h * 0.55); c.lineTo(x + Math.sin(a + sw) * len, h * 0.55 + Math.cos(a + sw) * len); c.stroke(); });
    };
    if (kind === 'ostrich') {
      legs([[w * 0.47, 0], [w * 0.53, 0]], h * 0.4, 6);
      c.beginPath(); c.ellipse(w * 0.5, h * 0.5, w * 0.2 + g, h * 0.12 + g, -0.1, 0, TAU); c.fill();
      c.lineWidth = 6 + g; c.beginPath(); c.moveTo(w * 0.64, h * 0.46); c.quadraticCurveTo(w * 0.7, h * 0.25, w * 0.68, h * 0.12); c.stroke();
      c.beginPath(); c.ellipse(w * 0.7, h * 0.1, 8 + g, 5 + g, 0, 0, TAU); c.fill();
    } else {
      const deer = kind === 'reindeer';
      const horse = kind === 'horse';
      legs([[w * 0.3, 0], [w * 0.36, 0], [w * 0.64, 0], [w * 0.7, 0]], h * (horse ? 0.36 : 0.34), horse ? 7 : 5.5);
      c.beginPath(); c.ellipse(w * 0.5, h * 0.5, w * 0.24 + g, h * (horse ? 0.13 : 0.11) + g, 0, 0, TAU); c.fill();
      c.lineWidth = (horse ? 13 : 9) + g; c.beginPath(); c.moveTo(w * 0.68, h * 0.47); c.lineTo(w * 0.78, h * 0.27); c.stroke();
      c.beginPath(); c.ellipse(w * 0.83, h * 0.27, (horse ? 16 : 12) + g, (horse ? 7 : 6) + g, 0.4, 0, TAU); c.fill();
      c.lineWidth = 3 + g; c.beginPath(); c.moveTo(w * 0.26, h * 0.46); c.lineTo(w * 0.22, h * (horse ? 0.62 : 0.52)); c.stroke();
      if (kind === 'antelope') { c.lineWidth = 3 + g; c.beginPath(); c.moveTo(w * 0.79, h * 0.22); c.quadraticCurveTo(w * 0.74, h * 0.06, w * 0.7, h * 0.04); c.stroke(); }
      if (deer) {
        c.lineWidth = 2.5 + g;
        for (const s of [-1, 1]) { c.beginPath(); c.moveTo(w * 0.79, h * 0.22); c.quadraticCurveTo(w * (0.74 + s * 0.03), h * 0.08, w * (0.7 + s * 0.06), h * 0.02); c.stroke(); c.beginPath(); c.moveTo(w * 0.76, h * 0.13); c.lineTo(w * (0.8 + s * 0.04), h * 0.08); c.stroke(); }
      }
    }
    c.restore();
  };
  if (rim) draw(rim, 2.5);
  draw(color, 0);
}

/** 2-frame calm animal billboard ('antelope'|'ostrich'|'horse'|'reindeer'); feet at the position. */
export function animalSprite(T, kind, size, o = {}) {
  const w = 192, h = 160;
  const frames = [0, 1].map((f) => T.canvasTexture(w, h, (c) => drawAnimal(c, w, h, kind, f, o.color || '#1e1610', o.rim === undefined ? '#d8a868' : o.rim)));
  const s = K.figureSprite(T, frames, size, w / h, { fog: o.fog, color: o.tint });
  s.center.set(0.5, 0.06);
  return s;
}

// ---------------------------------------------------------------------------------------
// savanna props
// ---------------------------------------------------------------------------------------

/** Geometries of a flat-topped acacia (trunk + umbrella canopy), unit height 1. */
function acaciaGeos(T) {
  const { THREE } = T;
  const trunk = new THREE.CylinderGeometry(0.035, 0.06, 0.72, 5);
  trunk.translate(0, 0.36, 0);
  const canopy = new THREE.IcosahedronGeometry(0.5, 1);
  canopy.scale(1, 0.24, 1);
  canopy.translate(0, 0.8, 0);
  return { trunk, canopy };
}

/** Instanced acacias over an area (2 draw calls). Returns a Group. */
export function acacias(T, { seed = 'c07-acacia', n = 30, area = [-60, -60, 60, 0], hf = () => 0, h = [4, 7], avoid = () => false, canopy = '#4e5a2a', trunk = '#3a2a1c' } = {}) {
  const { THREE } = T;
  const r = T.rng(seed);
  const G = acaciaGeos(T);
  const mt = K.mat(T, trunk), mc = K.mat(T, canopy);
  const tI = new THREE.InstancedMesh(G.trunk, mt, n), cI = new THREE.InstancedMesh(G.canopy, mc, n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  let k = 0;
  for (let i = 0; i < n * 4 && k < n; i++) {
    const x = lerp(area[0], area[2], r()), z = lerp(area[1], area[3], r());
    if (avoid(x, z)) continue;
    const hh = lerp(h[0], h[1], r());
    e.set(0, r() * TAU, (r() - 0.5) * 0.12); q.setFromEuler(e);
    v.set(x, hf(x, z) - 0.1, z); sc.set(hh * (0.9 + r() * 0.5), hh, hh * (0.9 + r() * 0.5));
    m.compose(v, q, sc);
    tI.setMatrixAt(k, m); cI.setMatrixAt(k, m);
    k++;
  }
  tI.count = cI.count = k;
  tI.castShadow = cI.castShadow = true;
  const grp = new THREE.Group();
  grp.add(tI, cI);
  return grp;
}

/** One bigger acacia (for climbing): trunk + 2 limbs + canopy. Base at y 0. userData.branchY. */
export function bigAcacia(T, { h = 7, canopy = '#4e5a2a', trunk = '#3a2a1c', limbs = [] } = {}) {
  const { THREE } = T;
  const grp = new THREE.Group();
  const mt = K.mat(T, trunk), mc = K.mat(T, canopy);
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.38, h * 0.62, 7), mt);
  tr.position.y = h * 0.31; tr.castShadow = true;
  grp.add(tr);
  for (const s of [-1, 1]) {
    const lb = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.18, h * 0.38, 6), mt);
    lb.position.set(s * h * 0.11, h * 0.72, 0); lb.rotation.z = -s * 0.6; lb.castShadow = true;
    grp.add(lb);
  }
  // sleeping limbs (people sit ON them, c07 A+B rule): {x0, y0, x1, y1, z, r} in tree-local metres
  for (const L of limbs) {
    const len = Math.hypot(L.x1 - L.x0, L.y1 - L.y0);
    const lb = new THREE.Mesh(new THREE.CylinderGeometry(L.r * 0.8, L.r, len, 7), mt);
    lb.position.set((L.x0 + L.x1) / 2, (L.y0 + L.y1) / 2, L.z || 0);
    lb.rotation.z = Math.atan2(L.y1 - L.y0, L.x1 - L.x0) - Math.PI / 2;
    lb.castShadow = true;
    grp.add(lb);
  }
  const cg = new THREE.IcosahedronGeometry(h * 0.62, 1);
  cg.scale(1, 0.22, 0.85);
  const cm = new THREE.Mesh(cg, mc);
  cm.position.y = h * 0.9; cm.castShadow = true;
  grp.add(cm);
  grp.userData.branchY = h * 0.66;
  return grp;
}

/** One grass tuft: 5 thin leaning blades merged into one geometry (unit height). */
export function tuftGeo(T) {
  const { THREE } = T;
  const pos = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU, lean = 0.25 + 0.12 * (i % 2), w = 0.035;
    const bx = Math.cos(a) * 0.05, bz = Math.sin(a) * 0.05;
    const tx = bx + Math.cos(a) * lean, tz = bz + Math.sin(a) * lean, ty = 0.75 + 0.25 * ((i * 3) % 5) / 4;
    const px = -Math.sin(a) * w, pz = Math.cos(a) * w;
    pos.push(bx - px, 0, bz - pz, bx + px, 0, bz + pz, tx, ty, tz);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** Low-poly volcano (lathe: concave flanks + crater lip), flat-shaded; base at y 0. */
export function volcano(T, { r = 50, h = 40, color = '#4a4448', seg = 14 } = {}) {
  const { THREE } = T;
  const prof = [[r, 0], [r * 0.72, h * 0.22], [r * 0.46, h * 0.55], [r * 0.26, h * 0.86], [r * 0.19, h], [r * 0.15, h * 0.95], [r * 0.12, h * 0.9]];
  const geo = new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), seg);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), x = p.getX(i), z = p.getZ(i);
    const n = 1 + 0.08 * Math.sin(Math.atan2(z, x) * 5 + y * 0.2) * (1 - y / h);
    p.setXYZ(i, x * n, y, z * n);
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, K.mat(T, color, { side: THREE.DoubleSide }));
}

/**
 * Rounded, rocky mountain range for the horizon (jittered icosphere lumps, flat-shaded) — used instead
 * of K.mountains, whose 4-6-sided cones read as pyramids in these African/ice-age landscapes.
 * Optional snow: a second, slightly smaller white lump on top of each peak (one more draw call each).
 */
export function ranges(T, { seed = 'c07-ranges', n = 8, x0 = -160, dx = 45, z = -150, depth = 30, h = [16, 30], r = [26, 40], color = '#6a5a58', snow = null } = {}) {
  const { THREE } = T;
  const rr = T.rng(seed);
  const grp = new THREE.Group();
  const m = K.mat(T, color);
  const ms = snow ? K.mat(T, snow) : null;
  for (let i = 0; i < n; i++) {
    const geo = new THREE.IcosahedronGeometry(1, 2);
    const p = geo.attributes.position;
    const memo = new Map();
    for (let k = 0; k < p.count; k++) {
      const key = `${p.getX(k).toFixed(3)},${p.getY(k).toFixed(3)},${p.getZ(k).toFixed(3)}`;
      if (!memo.has(key)) memo.set(key, 0.82 + rr() * 0.36);
      const j = memo.get(key);
      p.setXYZ(k, p.getX(k) * j, Math.max(-0.2, p.getY(k) * j), p.getZ(k) * j);
    }
    geo.computeVertexNormals();
    const hh = lerp(h[0], h[1], rr()), rad = lerp(r[0], r[1], rr());
    const mesh = new THREE.Mesh(geo, m);
    mesh.scale.set(rad, hh, rad * 0.7);
    mesh.position.set(x0 + i * dx + (rr() - 0.5) * dx * 0.5, -2, z - rr() * depth);
    grp.add(mesh);
    if (ms) {
      const cap = new THREE.Mesh(geo, ms);
      cap.scale.set(rad * 0.42, hh * 0.32, rad * 0.3);
      cap.position.set(mesh.position.x, mesh.position.y + hh * 0.74, mesh.position.z);
      grp.add(cap);
    }
  }
  return grp;
}

/** Instanced grass tufts (1 draw call); thinned on low quality. */
export function grass(T, { seed = 'c07-grass', n = 500, area = [-60, -40, 60, 40], hf = () => 0, color = '#8a7a3a', size = [0.4, 0.9], avoid = () => false } = {}) {
  const { THREE } = T;
  const r = T.rng(seed);
  const nn = Math.round(n * (T.quality < 0.75 ? 0.5 : 1));
  const I = new THREE.InstancedMesh(tuftGeo(T), K.mat(T, '#ffffff', { side: THREE.DoubleSide }), nn);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  const c0 = new THREE.Color(color), c1 = new THREE.Color();
  let k = 0;
  for (let i = 0; i < nn * 3 && k < nn; i++) {
    const x = lerp(area[0], area[2], r()), z = lerp(area[1], area[3], r());
    if (avoid(x, z)) continue;
    const s = lerp(size[0], size[1], r());
    e.set((r() - 0.5) * 0.4, r() * TAU, (r() - 0.5) * 0.4); q.setFromEuler(e);
    v.set(x, hf(x, z) - 0.03, z); sc.set(s, s, s);
    m.compose(v, q, sc);
    I.setMatrixAt(k, m);
    c1.copy(c0).offsetHSL((r() - 0.5) * 0.04, (r() - 0.5) * 0.1, (r() - 0.5) * 0.12);
    I.setColorAt(k, c1);
    k++;
  }
  I.count = k;
  return I;
}

/** Instanced cobbles (pebble beach); 1 draw call. */
export function cobbles(T, { seed = 'c07-cobble', n = 260, area = [-20, -4, 20, 4], hf = () => 0, color = '#8a8070', size = [0.12, 0.4] } = {}) {
  const { THREE } = T;
  const r = T.rng(seed);
  const nn = Math.round(n * (T.quality < 0.75 ? 0.5 : 1));
  const I = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), K.mat(T, '#ffffff'), nn);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  const c0 = new THREE.Color(color), c1 = new THREE.Color();
  for (let k = 0; k < nn; k++) {
    const x = lerp(area[0], area[2], r()), z = lerp(area[1], area[3], r());
    const s = lerp(size[0], size[1], r() * r());
    e.set(r() * TAU, r() * TAU, r() * TAU); q.setFromEuler(e);
    v.set(x, hf(x, z), z); sc.set(s * 1.3, s * 0.6, s);
    m.compose(v, q, sc);
    I.setMatrixAt(k, m);
    c1.copy(c0).offsetHSL((r() - 0.5) * 0.06, (r() - 0.5) * 0.1, (r() - 0.5) * 0.18);
    I.setColorAt(k, c1);
  }
  I.receiveShadow = true;
  return I;
}

// ---------------------------------------------------------------------------------------
// campfire
// ---------------------------------------------------------------------------------------

function flameTex(T, seed) {
  return T.canvasTexture(128, 192, (c) => {
    const r = T.rng(seed);
    const lobe = (cx, w, hgt, col) => {
      const gr = c.createRadialGradient(cx, 170, 4, cx, 150, hgt);
      gr.addColorStop(0, col[0]); gr.addColorStop(0.45, col[1]); gr.addColorStop(1, 'rgba(255,80,10,0)');
      c.fillStyle = gr;
      c.beginPath(); c.moveTo(cx - w, 176);
      c.quadraticCurveTo(cx - w * 0.9, 120, cx + (r() - 0.5) * 16, 176 - hgt);
      c.quadraticCurveTo(cx + w * 0.9, 120, cx + w, 176); c.closePath(); c.fill();
    };
    lobe(64, 40, 150, ['rgba(255,190,90,1)', 'rgba(255,120,30,0.85)']);
    lobe(50 + r() * 10, 22, 110 + r() * 20, ['rgba(255,240,180,1)', 'rgba(255,170,60,0.8)']);
    lobe(70 + r() * 10, 20, 90 + r() * 30, ['rgba(255,250,210,1)', 'rgba(255,190,80,0.8)']);
  });
}

/**
 * Campfire group (feet at y 0): stone ring (instanced), two logs, 3 stepped flame frames on one
 * sprite (+ a smaller inner one), glow sprite, warm PointLight, embers (Points, n <= 120).
 * userData: {flame, inner, glow, light, embers, base}. Animate with setFire.
 */
export function campfire(T, { seed = 'c07-fire', ring = 0.7, stones = 9, embers = 90, light = true } = {}) {
  const { THREE } = T;
  const grp = new THREE.Group();
  const r = T.rng(seed);
  const st = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.16, 0), K.mat(T, '#6a6258'), stones);
  const m = new THREE.Matrix4();
  for (let i = 0; i < stones; i++) { const a = (i / stones) * TAU; m.makeTranslation(Math.cos(a) * ring, 0.08, Math.sin(a) * ring); st.setMatrixAt(i, m); }
  grp.add(st);
  const logM = K.mat(T, '#2a1a10');
  for (const a of [0.4, -0.5]) {
    const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, ring * 1.5, 5), logM);
    lg.rotation.set(Math.PI / 2, 0, a); lg.position.y = 0.1;
    grp.add(lg);
  }
  const frames = [0, 1, 2].map((i) => flameTex(T, seed + '-f' + i));
  const fm = new THREE.SpriteMaterial({ map: frames[0], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  T.track(fm);
  const flame = new THREE.Sprite(fm);
  flame.center.set(0.5, 0.06);
  flame.userData.frames = frames;
  grp.add(flame);
  const im = new THREE.SpriteMaterial({ map: frames[1], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  T.track(im);
  const inner = new THREE.Sprite(im);
  inner.center.set(0.5, 0.06);
  inner.userData.frames = frames;
  grp.add(inner);
  const glow = T.glow('#ff9a40', 4, 0.6);
  glow.position.y = 0.5;
  grp.add(glow);
  let pl = null;
  if (light) {
    pl = new THREE.PointLight('#ffa050', 10, 26, 1.4);
    pl.position.y = 0.9;
    grp.add(pl);
  }
  const n = Math.round(embers * (T.quality < 0.75 ? 0.5 : 1));
  const base = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { base[i * 4] = (r() - 0.5) * 0.6; base[i * 4 + 1] = (r() - 0.5) * 0.6; base[i * 4 + 2] = r(); base[i * 4 + 3] = 0.6 + r() * 0.8; }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const em = new THREE.PointsMaterial({ color: '#ffb060', size: 3, sizeAttenuation: false, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const pts = new THREE.Points(geo, em);
  pts.frustumCulled = false;
  grp.add(pts);
  grp.userData = { flame, inner, glow, light: pl, embers: pts, base, n };
  return grp;
}

/** Flicker factor (sum of two sines of time) — pure. */
export const flicker = (time, ph = 0) => 1 + 0.12 * Math.sin(time * 11.3 + ph) + 0.08 * Math.sin(time * 17.9 + ph * 2.1);

/**
 * Pure per-frame fire state. size 0 hides (light off); size 1 = a normal campfire (~1.6 m flame).
 * lightI = PointLight intensity at size 1.
 */
export function setFire(F, time, size, { lightI = 14, ph = 0, ember = 1 } = {}) {
  const u = F.userData;
  const on = size > 0.01;
  u.flame.visible = u.inner.visible = u.glow.visible = u.embers.visible = on;
  if (u.light) u.light.intensity = on ? lightI * size * flicker(time, ph) : 0;
  if (!on) return;
  const fr = Math.floor(time * 9 + ph * 3);
  const f1 = u.flame.userData.frames, f2 = u.inner.userData.frames;
  u.flame.material.map = f1[((fr % 3) + 3) % 3];
  u.inner.material.map = f2[(((fr + 1) % 3) + 3) % 3];
  const fl = flicker(time, ph);
  u.flame.scale.set(1.1 * size, 1.7 * size * fl, 1);
  u.inner.scale.set(0.7 * size, 1.1 * size * (2 - fl), 1);
  u.inner.position.set(0.05 * Math.sin(time * 3 + ph), 0, 0.02);
  u.glow.scale.set(5 * size * fl, 5 * size * fl, 1);
  u.glow.material.opacity = 0.55;
  const arr = u.embers.geometry.attributes.position.array;
  const B = u.base;
  for (let i = 0; i < u.n; i++) {
    const k = (time * 0.35 * B[i * 4 + 3] + B[i * 4 + 2]) % 1;
    const vis = i < u.n * clamp(ember, 0, 1);
    arr[i * 3] = vis ? B[i * 4] * size * (1 + k) + 0.25 * Math.sin(time * 1.3 + i) * k : 0;
    arr[i * 3 + 1] = vis ? 0.3 + k * 3.2 * size : -50;
    arr[i * 3 + 2] = vis ? B[i * 4 + 1] * size * (1 + k) : 0;
  }
  u.embers.geometry.attributes.position.needsUpdate = true;
  u.embers.material.opacity = 0.85;
}

// ---------------------------------------------------------------------------------------
// hands (close-ups: knapping, fire drill)
// ---------------------------------------------------------------------------------------

/**
 * Faceless hand silhouette texture (back of the hand, fingers curled round something).
 * kind 'grip' (fist round a stone), 'flat' (open palm), 'drill' (two flat palms pressed together).
 */
export function handTex(T, kind = 'grip', { color = '#3a2618', rim = '#e8b070' } = {}) {
  return T.canvasTexture(256, 256, (c) => {
    const draw = (col, g) => {
      c.fillStyle = col; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
      // forearm coming from the bottom
      c.lineWidth = 58 + g; c.beginPath(); c.moveTo(128, 262); c.lineTo(128, 170); c.stroke();
      if (kind === 'flat' || kind === 'drill') {
        c.beginPath(); c.ellipse(128, 128, 42 + g, 54 + g, 0, 0, TAU); c.fill();
        c.lineWidth = 15 + g;
        for (let i = -1.5; i <= 1.5; i += 1) { c.beginPath(); c.moveTo(128 + i * 19, 90); c.lineTo(128 + i * 22, 30 + Math.abs(i) * 12); c.stroke(); }
        c.lineWidth = 17 + g; c.beginPath(); c.moveTo(92, 140); c.lineTo(62, 100); c.stroke();
      } else {
        c.beginPath(); c.ellipse(128, 130, 50 + g, 46 + g, 0, 0, TAU); c.fill();
        c.lineWidth = 20 + g;
        for (let i = -1.5; i <= 1.5; i += 1) { c.beginPath(); c.arc(128 + i * 24, 92, 10 + g * 0.5, 0, TAU); c.fill(); }
        c.lineWidth = 19 + g; c.beginPath(); c.moveTo(84, 140); c.quadraticCurveTo(70, 104, 92, 92); c.stroke();
      }
    };
    draw(rim, 6);
    draw(color, 0);
  });
}

/** Sprite with a hand texture (normal blending, unlit, fog off for close-ups). */
export function handSprite(T, tex, size) {
  const { THREE } = T;
  const m = new THREE.SpriteMaterial({ map: tex, transparent: true, alphaTest: 0.3, depthWrite: true, fog: false });
  T.track(m);
  const s = new THREE.Sprite(m);
  s.scale.set(size, size, 1);
  return s;
}


// ---------------------------------------------------------------------------------------
// cave walls (c07s04): real paintings composited onto rock, hand stencils
// ---------------------------------------------------------------------------------------

function rockFill(T, c, w, h, seed, base = '#5a3c26') {
  const r = T.rng(seed);
  c.fillStyle = base; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 160; i++) {
    const x = r() * w, y = r() * h, rad = (0.02 + r() * 0.12) * w;
    const gr = c.createRadialGradient(x, y, 0, x, y, rad);
    const l = r() < 0.5 ? '255,220,180' : '20,10,4';
    gr.addColorStop(0, `rgba(${l},${0.05 + r() * 0.08})`); gr.addColorStop(1, `rgba(${l},0)`);
    c.fillStyle = gr; c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
}
function softMask(c, w, h, inner = 0.55) {
  c.save();
  c.globalCompositeOperation = 'destination-in';
  c.translate(w / 2, h / 2); c.scale(w / 2, h / 2);
  const gr = c.createRadialGradient(0, 0, inner, 0, 0, 1);
  gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = gr; c.fillRect(-1, -1, 2, 2);
  c.restore();
}

/**
 * Cave-wall panel with a REAL painting photo blended into rock (canvas composite at bind time):
 * gently curved plane (bend m at the edges), lit MeshStandardMaterial (the torch light makes it
 * glow), transparent soft edges. Bound by K.bindImages like the kit photo objects. Group, feet at
 * the panel centre; userData.mat. o.width (m), o.bend (m), o.maxPx (2048 / 1024 on low).
 */
export function cavePanel(T, S, key, o = {}) {
  const { THREE } = T;
  const width = o.width ?? 4, bend = o.bend ?? 0.25;
  const geo = new THREE.PlaneGeometry(1, 1, 12, 1);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, bend * 4 * x * x / width); }
  const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  mat.visible = false;
  const mesh = new THREE.Mesh(geo, mat);
  const grp = new THREE.Group();
  grp.add(mesh);
  grp.userData = { key, mat, mesh, w: width, h: width };
  K.register(T, S, key, (img) => {
    const iw = img.naturalWidth || img.width || 1, ih = img.naturalHeight || img.height || 1;
    const maxPx = o.maxPx ?? (T.quality < 0.75 ? 1024 : 2048);
    const W = Math.round(Math.min(maxPx, iw * 1.25)), H = Math.round(W * (ih / iw) * 1.05);
    const tex = T.canvasTexture(W, H, (c) => {
      const pw = W * 0.86, ph = pw * ih / iw;
      try { c.drawImage(img, (W - pw) / 2, (H - ph) / 2, pw, ph); } catch (_) { /* missing image */ }
      softMask(c, W, H, 0.62);
      c.save(); c.globalCompositeOperation = 'destination-over'; rockFill(T, c, W, H, 'c07-rock-' + key); c.restore();
      softMask(c, W, H, 0.8);
    });
    mat.map = tex; mat.visible = true; mat.needsUpdate = true;
    const h = width * H / W;
    mesh.scale.set(width, h, 1);
    Object.assign(grp.userData, { w: width, h });
  });
  return grp;
}

/** Hand outline path (palm + five fingers) for stencils, hand centre (x, y), size s px, angle a. */
export function handPath(c, x, y, s, a = 0) {
  c.save(); c.translate(x, y); c.rotate(a);
  c.beginPath(); c.ellipse(0, s * 0.18, s * 0.3, s * 0.34, 0, 0, TAU); c.fill();
  c.lineCap = 'round'; c.lineWidth = s * 0.13;
  [[-0.24, -0.05, -0.62, -0.42], [-0.12, -0.12, -0.2, -0.68], [0.0, -0.14, 0.02, -0.74], [0.12, -0.12, 0.22, -0.68], [0.26, 0.05, 0.52, -0.2]].forEach(([x0, y0, x1, y1]) => {
    c.beginPath(); c.moveTo(x0 * s, y0 * s); c.lineTo(x1 * s, y1 * s); c.stroke();
  });
  c.restore();
}

/** Spray-halo texture with a hand-shaped hole (one hand stencil), red ochre or black. */
export function stencilTex(T, color = '170,50,30', seed = 'c07-stencil') {
  return T.canvasTexture(256, 256, (c) => {
    const r = T.rng(seed);
    const gr = c.createRadialGradient(128, 128, 20, 128, 128, 126);
    gr.addColorStop(0, `rgba(${color},0.95)`); gr.addColorStop(0.6, `rgba(${color},0.6)`); gr.addColorStop(1, `rgba(${color},0)`);
    c.fillStyle = gr; c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 300; i++) { const a = r() * TAU, d = 60 + r() * 70; c.fillStyle = `rgba(${color},${0.2 + r() * 0.3})`; c.fillRect(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 2, 2); }
    c.globalCompositeOperation = 'destination-out';
    c.fillStyle = '#000'; c.strokeStyle = '#000';
    handPath(c, 128, 140, 150, -0.1);
  });
}

/**
 * Mirror a silhouette/animal sprite (dir -1 = face -x). Local fix: K.faceDir sets a negative
 * scale.x, but the three.js sprite shader uses length(modelMatrix[0]) so sprites never mirror; here
 * the sprite's OWN frame textures are flipped (repeat.x = -1, offset.x = 1). Pure per frame.
 */
export function faceSprite(sprite, dir) {
  const { size, aspect, frames } = sprite.userData;
  sprite.scale.set(size * aspect, size, 1);
  const flip = dir < 0;
  for (const tx of frames || []) {
    tx.repeat.x = flip ? -1 : 1;
    tx.offset.x = flip ? 1 : 0;
  }
}
