/**
 * scenes/c09/s01.js — c09s01 "Văn Lang – trống đồng Đông Sơn" (three.js pilot, mode '3d').
 *
 * Role:      intro: above the dawn clouds; b1 dive through the mist to the Red River delta, the sun
 *            rises, rice paddies turn green row by row (stop-motion), egrets glide; b2 the legend
 *            (paper-theatre stage rising out of the mist: sea waves, mountains, the dragon Lạc Long
 *            Quân and the fairy Âu Cơ, the sac, 100 eggs hatching into 100 children who walk away,
 *            50 to the sea and 50 to the mountains; gold "Truyền thuyết" chip all beat); b3 the
 *            village of Văn Lang (stilt houses with boat roofs, a buffalo pulling a bronze plough,
 *            people transplanting rice, a child pounding rice, smoke, the king's house on the hill,
 *            Giỗ Tổ chip); b4 night workshop: the furnace, a crucible carried on poles, the pour into a
 *            clay mould, the mould glows and cools, opens in three steps, the new drum shines; b5 the
 *            Ngọc Lũ drum on a museum plinth: orbit, crane to the tympanum, bands light up one by one
 *            (14-ray star, dancers and houses, deer and birds, 18 flying birds), the boats on the mantle,
 *            a gentle strike ripple; b6 engine recap montage (beat.recap = { title: 'Tóm tắt' }).
 * Inputs:    3D scene contract (js/core/three3d.js header); narration content/narration/c09.json
 *            (beat texts, 6 beats); helpers ./_lib.js. CUE* = sentence starts (s) estimated from
 *            the mp3 durations (char-weighted, like the subtitles). Images: only c09/ngoc_lu_drum (real photo card in b5); everything else is drawn in code.
 * Outputs:   default export scene module.
 * Invariants: render3d and render are pure functions of (b, t) (T.time / g.time derive from them);
 *            render3d resets every property it animates for every beat (visibility, transforms,
 *            light, fog, materials) and never creates or disposes objects; stop-motion figures step
 *            at 12 fps; instance counts and texture sizes follow T.quality (0.5 halves them, shadows
 *            only at quality 1); 2D labels at y <= ~820 (subtitle band clear). The drum is a simplified
 *            reconstruction ("hình phỏng theo trống Ngọc Lũ"): no frog statuettes, rowers only (no
 *            weapons) on the boats. People stand well back from the hot metal.
 * People (iteration 7, user decision 2026-10-16 "A+B", storyboard 2026-10-16-c09-rest-storyboard.md section 10.1): the flat
 *            silhouettes are gone. b3: the farmer behind the plough, 2 transplanters and the child with the pestle are B
 *            (rounded people, poses in ./_lib_a.js), 3 villagers carrying baskets along the field edge are A (glTF,
 *            Walk_Carry), the buffalo is a rounded 3D animal with a stepped plod; b4: the two crucible carriers are B
 *            holding the pole overhead, 3.5 m from the pour. The legend paper theatre (b2) and the drum engravings (b5) are
 *            unchanged on purpose. The b3 camera now also visits the transplanting plot and the plough so the people read.
 * Failure:   without WebGL the engine shows its friendly 2D frame; render() also tolerates g.three = null.
 */
import * as L from './_lib.js';
import * as K from '../../js/fx3d/index.js';
import * as P from './_lib_a.js';

const { TAU, clamp, lerp, seg, sseg, win, step } = L;

const DUR = [20, 21, 21, 21, 23, 24];   // b6 24 s: the rewritten recap teaser mp3 is 23.2 s
const CUE1 = [0.3, 3.4, 10.0, 13.9];
const CUE2 = [0.3, 7.3, 11.6, 16.4];
const CUE3 = [0.3, 5.5, 10.4, 15.7];
const CUE4 = [0.3, 5.1, 6.9, 14.1];
const CUE5 = [0.3, 5.4, 13.4, 14.8, 19.2];

// set origins (each beat set lives in its own place; fog hides the others)
const STAGE = [0, 0, 330];     // legend paper theatre
const SHOP = [-330, 0, 0];     // casting workshop
const MUSEUM = [330, 0, 0];    // museum plinth
const DRUM_H = 1.6;            // drum height (tympanum radius = 1)

// ---------------------------------------------------------------------------------------
// landscape (pure functions shared by builders and labels)
// ---------------------------------------------------------------------------------------

const riverZ = (x) => 8 + 10 * Math.sin(x / 60);
const HILLS = [[-36, -38, 9, 13], [-62, -24, 12, 16], [-80, -60, 16, 20], [-48, -76, 13, 15], [-100, -30, 18, 22], [-20, -70, 8, 12]];
function hf(x, z) {
  let y = 0.25 * L.vnoise(x / 9, z / 9);
  for (const [hx, hz, h, r] of HILLS) {
    const d2 = ((x - hx) ** 2 + (z - hz) ** 2) / (r * r);
    y += h * Math.exp(-d2 * 1.6);
  }
  // far north-west ranges
  y += 26 * L.smooth((-x - 90) / 90) * (0.6 + 0.4 * L.vnoise(x / 25, z / 25)) * L.smooth((-z - 20) / 60);
  y += 22 * L.smooth((-z - 120) / 60) * (0.5 + 0.5 * L.vnoise(x / 30, 3));
  const d = Math.abs(z - riverZ(x));
  if (d < 9) y = lerp(-1.2, y, L.smooth(d / 9));
  return y;
}
function groundCol(x, z, y) {
  const d = Math.abs(z - riverZ(x));
  if (d < 8) return [0.42, 0.27, 0.17];
  if (y > 3) return [0.16 + 0.04 * L.vnoise(x / 6, z / 6), 0.27, 0.13];
  return [0.3 + 0.08 * L.vnoise(x / 5, z / 5), 0.31, 0.15];
}

const HOUSES = [
  [-12, -9, 0.3], [-4, -13, -0.1], [5, -10, 0.15], [13, -14, -0.25], [-9, -20, 0.05], [3, -22, 0.4], [20, -6, 0.2],
];
const KING = [-36, -38, 0.5];
const PADDY = { x0: -32, z0: 22, cols: 14, rows: 9, dx: 4.6, dz: 3.6 };
const MUD = { x0: -31, z0: -12, x1: -17, z1: -3 };
const PLOT = { x0: 23, z0: -17, x1: 35, z1: -7 };   // transplanting plot (b3)
const FURROW_Z = -7.5;
/** Buffalo x in b3 (stop-motion steps at 12 fps), pure. */
const buffaloX = (t) => MUD.x0 + 4.5 + Math.min(step(t, 12), 18) * 0.42;

// ---------------------------------------------------------------------------------------
// canvas art
// ---------------------------------------------------------------------------------------

const BRONZE = '#b0803e';

/** Tympanum (top face) of the drum: star, hatching, circle rings, scene band, deer/birds, 18 flying birds. */
function drawTympanum(c, S) {
  const w = S, cx = w / 2, R = w / 2;
  const ink = '#4a2e12', hi = '#e8c27a';
  c.fillStyle = '#7a5226';
  c.fillRect(0, 0, w, w);
  const rg = c.createRadialGradient(cx, cx, 0, cx, cx, R);
  rg.addColorStop(0, '#d9ae66'); rg.addColorStop(0.6, '#b98a46'); rg.addColorStop(1, '#8a5f2c');
  c.fillStyle = rg;
  c.beginPath(); c.arc(cx, cx, R, 0, TAU); c.fill();
  const ring = (r, lw = R * 0.006) => { c.lineWidth = lw; c.beginPath(); c.arc(cx, cx, r * R, 0, TAU); c.stroke(); };
  c.strokeStyle = ink;
  // 14-ray star with hatched triangles between rays
  c.save(); c.translate(cx, cx);
  c.fillStyle = hi;
  c.beginPath();
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * TAU - Math.PI / 2, r = (i % 2 ? 0.05 : 0.18) * R;
    c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  c.closePath(); c.fill();
  c.lineWidth = R * 0.004; c.strokeStyle = ink; c.stroke();
  for (let i = 0; i < 14; i++) {
    const a0 = (i / 14) * TAU - Math.PI / 2 + TAU / 28;
    for (let k = 0; k < 4; k++) {
      const r = (0.07 + k * 0.025) * R;
      c.beginPath(); c.moveTo(Math.cos(a0 - 0.06) * r, Math.sin(a0 - 0.06) * r); c.lineTo(Math.cos(a0 + 0.06) * r, Math.sin(a0 + 0.06) * r); c.stroke();
    }
  }
  c.restore();
  // ring of circles with tangent lines
  const circleRing = (r0, r1, n) => {
    ring(r0); ring(r1);
    const rm = (r0 + r1) / 2, cr = (r1 - r0) * R * 0.32;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      const x = cx + Math.cos(a) * rm * R, y = cx + Math.sin(a) * rm * R;
      c.lineWidth = R * 0.004;
      c.beginPath(); c.arc(x, y, cr, 0, TAU); c.stroke();
      c.beginPath(); c.arc(x, y, cr * 0.3, 0, TAU); c.fill();
      const a2 = ((i + 1) / n) * TAU;
      c.beginPath(); c.moveTo(x + Math.cos(a + Math.PI / 2) * cr, y + Math.sin(a + Math.PI / 2) * cr);
      c.lineTo(cx + Math.cos(a2) * rm * R - Math.cos(a2 + Math.PI / 2) * cr, cx + Math.sin(a2) * rm * R - Math.sin(a2 + Math.PI / 2) * cr); c.stroke();
    }
  };
  c.fillStyle = ink;
  circleRing(0.2, 0.26, 26);
  // scene band 0.28..0.50: dancers with feather headdresses, rice pounders, stilt houses, drummer
  ring(0.28); ring(0.5);
  const items = ['dance', 'dance', 'dance', 'house', 'pound', 'drum', 'dance', 'dance', 'house', 'pound', 'dance', 'dance', 'house', 'drum'];
  items.forEach((kind, i) => {
    const a = (i / items.length) * TAU;
    c.save();
    c.translate(cx + Math.cos(a) * 0.39 * R, cx + Math.sin(a) * 0.39 * R);
    c.rotate(a + Math.PI / 2);
    const u = R * 0.0018; // units -> px
    c.scale(u, u);
    c.fillStyle = ink; c.strokeStyle = ink;
    if (kind === 'house') {
      c.beginPath(); c.moveTo(-34, -6); c.quadraticCurveTo(0, 6, 34, -6); c.lineTo(46, -26); c.quadraticCurveTo(0, -2, -46, -26); c.closePath(); c.fill();
      c.fillRect(-24, -6, 48, 14);
      c.lineWidth = 5; for (const px of [-20, -6, 8, 20]) { c.beginPath(); c.moveTo(px, 8); c.lineTo(px, 30); c.stroke(); }
      c.beginPath(); c.arc(36, -30, 6, 0, TAU); c.fill(); // bird on the roof end
    } else {
      const pose = kind === 'dance' ? { feather: true, aL: -0.9, aR: 1.1, eL: -0.6, eR: 0.4, lL: 0.35, lR: -0.2, kL: 0.4, holdHand: 'R' }
        : kind === 'pound' ? { aL: 2.6, aR: 2.6, eL: 0.2, eR: -0.2, hold: 'pestle', holdAng: 0, holdHand: 'R', lL: 0.15, lR: -0.15 }
          : { aL: 2.2, aR: 1.2, eL: 0.5, eR: 0.8, hold: 'stick', holdAng: 1.2, lL: 0.2, lR: -0.2, feather: true };
      L.drawPerson(c, 0, 34, 80, pose, ink);
      if (kind === 'pound') { c.fillRect(-14, 34, 28, 10); }
      if (kind === 'drum') { c.beginPath(); c.ellipse(26, 18, 14, 18, 0, 0, TAU); c.fill(); }
    }
    c.restore();
  });
  circleRing(0.52, 0.57, 40);
  // deer and birds band 0.59..0.72
  ring(0.59); ring(0.72);
  for (let i = 0; i < 20; i++) {
    const a = -(i / 20) * TAU; // animals move anticlockwise
    c.save();
    c.translate(cx + Math.cos(a) * 0.655 * R, cx + Math.sin(a) * 0.655 * R);
    c.rotate(a - Math.PI);
    const u = R * 0.0016; c.scale(u, u);
    c.fillStyle = ink; c.strokeStyle = ink; c.lineWidth = 5; c.lineCap = 'round';
    if (i % 2 === 0) { // deer
      c.beginPath(); c.ellipse(0, 0, 26, 10, 0, 0, TAU); c.fill();
      c.beginPath(); c.moveTo(20, -4); c.lineTo(32, -22); c.stroke();
      c.beginPath(); c.arc(34, -24, 6, 0, TAU); c.fill();
      c.beginPath(); c.moveTo(34, -30); c.lineTo(28, -44); c.moveTo(34, -30); c.lineTo(42, -42); c.stroke();
      for (const lx of [-16, -8, 10, 18]) { c.beginPath(); c.moveTo(lx, 6); c.lineTo(lx + 3, 26); c.stroke(); }
    } else { // standing bird
      c.beginPath(); c.ellipse(0, 0, 18, 9, -0.2, 0, TAU); c.fill();
      c.beginPath(); c.moveTo(14, -6); c.lineTo(22, -24); c.lineTo(40, -22); c.stroke();
      for (const lx of [-4, 4]) { c.beginPath(); c.moveTo(lx, 6); c.lineTo(lx, 26); c.stroke(); }
    }
    c.restore();
  }
  circleRing(0.74, 0.78, 54);
  // 18 long-beaked flying birds, all heading the same way (anticlockwise)
  ring(0.8); ring(0.95);
  for (let i = 0; i < 18; i++) {
    const a = -(i / 18) * TAU;
    c.save();
    c.translate(cx + Math.cos(a) * 0.875 * R, cx + Math.sin(a) * 0.875 * R);
    c.rotate(a - Math.PI);
    const u = R * 0.0016; c.scale(u, u);
    c.fillStyle = ink; c.strokeStyle = ink; c.lineCap = 'round';
    c.beginPath(); c.ellipse(0, 0, 26, 7, 0, 0, TAU); c.fill();
    c.lineWidth = 4; c.beginPath(); c.moveTo(24, -2); c.lineTo(70, 2); c.stroke();          // long beak
    c.beginPath(); c.moveTo(-8, -4); c.quadraticCurveTo(-4, -30, 14, -40); c.lineTo(6, -6); c.fill();   // wing
    c.beginPath(); c.moveTo(-26, 0); c.lineTo(-48, -10); c.lineTo(-44, 8); c.closePath(); c.fill();     // tail
    c.restore();
  }
  ring(0.97, R * 0.012);
}

/** Mantle/side texture: lines + 6 long boats with rowers only (no weapons). vOf(y) maps height→v. */
function drawSide(c, W, H, vOf) {
  const ink = '#4a2e12';
  const gr = c.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#9c7036'); gr.addColorStop(0.5, '#b38446'); gr.addColorStop(1, '#8a5f2c');
  c.fillStyle = gr; c.fillRect(0, 0, W, H);
  // patina blotches (deterministic)
  for (let i = 0; i < 60; i++) {
    const x = (i * 197) % W, y = (i * 83) % H, r = 6 + (i % 7) * 4;
    c.fillStyle = 'rgba(70,110,90,0.18)'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  }
  const py = (y) => (1 - vOf(y)) * H;
  c.strokeStyle = ink; c.lineWidth = 3;
  for (const y of [0.15, 0.5, 0.92, 1.0, 1.36, 1.5]) { c.beginPath(); c.moveTo(0, py(y)); c.lineTo(W, py(y)); c.stroke(); }
  // boats band between y 1.0 and 1.36
  const y0 = py(1.36), y1 = py(1.0), bh = y1 - y0;
  for (let i = 0; i < 6; i++) {
    const x = (i + 0.5) * (W / 6), bw = W / 6 * 0.84, by = y0 + bh * 0.72;
    c.fillStyle = ink;
    c.beginPath(); c.moveTo(x - bw / 2, by - bh * 0.32); c.quadraticCurveTo(x, by + bh * 0.22, x + bw / 2, by - bh * 0.32);
    c.lineTo(x + bw / 2 - 8, by - bh * 0.18); c.quadraticCurveTo(x, by + bh * 0.05, x - bw / 2 + 8, by - bh * 0.18); c.closePath(); c.fill();
    c.beginPath(); c.arc(x + bw / 2 + 4, by - bh * 0.38, bh * 0.06, 0, TAU); c.fill();   // bird-head prow
    for (let k = 0; k < 5; k++) {
      const rx = x - bw * 0.32 + k * bw * 0.16;
      L.drawPerson(c, rx, by - bh * 0.06, bh * 0.42, { aL: 0.9, aR: 0.9, eL: 0.3, eR: 0.3, bend: 0.3, lL: 0.9, lR: 0.9, kL: -1.2, kR: -1.2, feather: true }, ink);
      c.lineWidth = 2.5; c.beginPath(); c.moveTo(rx + bh * 0.05, by - bh * 0.22); c.lineTo(rx - bh * 0.12, by + bh * 0.12); c.stroke();  // oar
    }
  }
  // hatched band low on the drum
  for (let x = 0; x < W; x += 14) { c.beginPath(); c.moveTo(x, py(0.5)); c.lineTo(x + 10, py(0.92)); c.stroke(); }
}

function cloudTex(T) { return L.puffTex(T, 'c09s01-cloud', '236,226,214'); }

function paperBackdrop(c, w, h) {
  const gr = c.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#5a3e22'); gr.addColorStop(0.6, '#8a6236'); gr.addColorStop(1, '#3a2614');
  c.fillStyle = gr; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 400; i++) { c.fillStyle = `rgba(255,230,180,${0.03 + (i % 5) * 0.01})`; c.fillRect((i * 131) % w, (i * 71) % h, 2 + (i % 3), 2); }
  const v = c.createRadialGradient(w / 2, h * 0.45, h * 0.1, w / 2, h / 2, h * 0.9);
  v.addColorStop(0, 'rgba(255,214,140,0.35)'); v.addColorStop(1, 'rgba(0,0,0,0.4)');
  c.fillStyle = v; c.fillRect(0, 0, w, h);
}
function wavesCut(c, w, h, k) {
  c.fillStyle = ['#1f3a44', '#2c5058', '#3d6a6c'][k];
  c.beginPath(); c.moveTo(0, h);
  for (let x = 0; x <= w; x += 8) c.lineTo(x, h * 0.45 + Math.sin(x / 40 + k * 1.7) * 18 + Math.sin(x / 13 + k) * 5);
  c.lineTo(w, h); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(230,220,190,0.6)'; c.lineWidth = 4;
  for (let x = 30 + k * 20; x < w; x += 110) { c.beginPath(); c.arc(x, h * 0.45 + Math.sin(x / 40 + k * 1.7) * 18 + 14, 16, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
}
function mountainsCut(c, w, h, k) {
  c.fillStyle = ['#3b2a1c', '#5a4028'][k];
  c.beginPath(); c.moveTo(0, h);
  const pts = k ? [[0, 0.55], [0.2, 0.3], [0.38, 0.5], [0.55, 0.18], [0.75, 0.45], [0.9, 0.25], [1, 0.4]] : [[0, 0.7], [0.15, 0.45], [0.33, 0.62], [0.5, 0.38], [0.7, 0.6], [0.85, 0.42], [1, 0.6]];
  for (const [px, py] of pts) c.lineTo(px * w, py * h);
  c.lineTo(w, h); c.closePath(); c.fill();
}
function dragonSeg(c, w, h, head) {
  c.fillStyle = '#2e5a46'; c.strokeStyle = '#d8b45a'; c.lineWidth = 4;
  if (head) {
    c.beginPath(); c.ellipse(w * 0.45, h * 0.55, w * 0.36, h * 0.26, 0, 0, TAU); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(w * 0.75, h * 0.5); c.lineTo(w * 0.98, h * 0.42); c.lineTo(w * 0.78, h * 0.66); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(w * 0.35, h * 0.32); c.quadraticCurveTo(w * 0.2, h * 0.05, w * 0.05, h * 0.12); c.stroke();   // horn / crest
    c.beginPath(); c.moveTo(w * 0.5, h * 0.3); c.quadraticCurveTo(w * 0.42, h * 0.02, w * 0.25, h * 0.04); c.stroke();
    c.fillStyle = '#f5d98a'; c.beginPath(); c.arc(w * 0.6, h * 0.48, w * 0.04, 0, TAU); c.fill();
  } else {
    c.beginPath(); c.ellipse(w / 2, h / 2, w * 0.48, h * 0.3, 0, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = '#d8b45a';
    for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(w * (0.25 + i * 0.25), h * 0.22); c.lineTo(w * (0.32 + i * 0.25), h * 0.04); c.lineTo(w * (0.38 + i * 0.25), h * 0.22); c.fill(); }
  }
}
function fairyCut(c, w, h) {
  // wings
  c.fillStyle = 'rgba(240,226,190,0.85)';
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(w / 2, h * 0.35); c.quadraticCurveTo(w / 2 + s * w * 0.5, h * 0.05, w / 2 + s * w * 0.46, h * 0.42); c.quadraticCurveTo(w / 2 + s * w * 0.3, h * 0.45, w / 2, h * 0.42); c.fill(); }
  L.drawPerson(c, w / 2, h * 0.98, h * 0.78, { aL: -1.0, aR: 1.0, eL: -0.3, eR: 0.3, skirt: true, sleeves: 1, knot: true, lL: 0.05, lR: -0.05 }, '#7a3a2a', '#f0d9a0');
}
function childCut(c, w, h) { L.drawPerson(c, w / 2, h - 2, h * 0.92, { kid: true, aL: 0.5, aR: -0.5, knot: true }, '#f2dfb8', '#5a3a1a'); }
function birdTex(c, w, h, up) {
  c.fillStyle = '#f4f1ea';
  c.beginPath(); c.ellipse(w / 2, h / 2, w * 0.14, h * 0.08, 0, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(w * 0.46, h / 2); c.quadraticCurveTo(w * 0.3, up ? h * 0.05 : h * 0.8, w * 0.04, up ? h * 0.12 : h * 0.62); c.lineTo(w * 0.42, h * 0.56); c.fill();
  c.beginPath(); c.moveTo(w * 0.54, h / 2); c.quadraticCurveTo(w * 0.7, up ? h * 0.05 : h * 0.8, w * 0.96, up ? h * 0.12 : h * 0.62); c.lineTo(w * 0.58, h * 0.56); c.fill();
  c.strokeStyle = '#f4f1ea'; c.lineWidth = 3; c.beginPath(); c.moveTo(w * 0.62, h * 0.5); c.lineTo(w * 0.78, h * 0.47); c.stroke();
}

// ---------------------------------------------------------------------------------------
// builders
// ---------------------------------------------------------------------------------------

function buildDrum(T, S) {
  const { THREE } = T;
  const q = T.quality;
  const prof = [[0.98, 0], [0.93, 0.06], [0.86, 0.22], [0.81, 0.45], [0.8, 0.7], [0.81, 0.92], [0.86, 1.02], [0.94, 1.14], [0.99, 1.27], [0.99, 1.38], [0.96, 1.48], [0.97, 1.56], [1.0, DRUM_H]];
  // resample by height so v ~ height (texture bands line up)
  const pts = [];
  const N = 26;
  for (let i = 0; i < N; i++) {
    const y = (i / (N - 1)) * DRUM_H;
    let j = 0; while (j < prof.length - 2 && prof[j + 1][1] < y) j++;
    const a = prof[j], b = prof[j + 1], k = (y - a[1]) / (b[1] - a[1] || 1);
    pts.push(new THREE.Vector2(lerp(a[0], b[0], k), y));
  }
  const vOf = (y) => clamp(y / DRUM_H, 0, 1);
  const sideTex = T.canvasTexture(q < 0.75 ? 1024 : 2048, q < 0.75 ? 256 : 512, (c, cv) => drawSide(c, cv.width, cv.height, vOf));
  sideTex.wrapS = THREE.RepeatWrapping;
  const topSize = q < 0.75 ? 512 : 1024;
  const topTex = T.canvasTexture(topSize, topSize, (c) => drawTympanum(c, topSize));
  const env = L.warmEnv(T);
  const side = new THREE.MeshStandardMaterial({ map: sideTex, bumpMap: sideTex, bumpScale: 1.2, metalness: 0.8, roughness: 0.42, color: '#ffffff', side: THREE.DoubleSide, envMap: env, envMapIntensity: 0.9 });
  const top = new THREE.MeshStandardMaterial({ map: topTex, bumpMap: topTex, bumpScale: 1.6, metalness: 0.8, roughness: 0.38, emissive: '#000000', envMap: env, envMapIntensity: 0.7 });
  S.drumTopMat = top;
  S.drumSideMat = side;
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, q < 0.75 ? 32 : 56), side);
  body.castShadow = true; body.receiveShadow = true;
  const face = new THREE.Mesh(new THREE.CircleGeometry(1.03, q < 0.75 ? 40 : 72), top);
  face.rotation.x = -Math.PI / 2; face.position.y = DRUM_H + 0.002;
  face.castShadow = true;
  g.add(body, face);
  const hMat = new THREE.MeshStandardMaterial({ color: BRONZE, metalness: 0.8, roughness: 0.45, envMap: env, envMapIntensity: 0.9 });
  for (let i = 0; i < 4; i++) {
    const a = (i < 2 ? 0 : Math.PI) + (i % 2 ? 0.22 : -0.22);
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 5, 10, Math.PI), hMat);
    h.position.set(Math.cos(a) * 0.86, 0.98, Math.sin(a) * 0.86);
    h.rotation.set(0, -a, Math.PI / 2);
    g.add(h);
  }
  // band highlight rings (b5) + strike ripple + star glow
  const bandMat = (col) => T.track(new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  S.bands = [[0, 0.19], [0.28, 0.5], [0.59, 0.72], [0.8, 0.95]].map(([a, b]) => {
    const m = new THREE.Mesh(new THREE.RingGeometry(Math.max(0.001, a), b, 64, 1), bandMat('#ffcf7a'));
    m.rotation.x = -Math.PI / 2; m.position.y = DRUM_H + 0.01;
    g.add(m);
    return m;
  });
  S.boatBand = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 0.9, 0.36, 48, 1, true), bandMat('#ffcf7a'));
  S.boatBand.position.y = 1.18;
  g.add(S.boatBand);
  S.ripple = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.0, 64, 1), bandMat('#fff0c8'));
  S.ripple.rotation.x = -Math.PI / 2; S.ripple.position.y = DRUM_H + 0.015;
  g.add(S.ripple);
  S.starGlow = T.glow('#ffd890', 1.2, 0);
  S.starGlow.position.y = DRUM_H + 0.08;
  g.add(S.starGlow);
  S.drum = g;
  return g;
}

function buildDelta(T, S) {
  const { THREE, scene } = T;
  const q = T.quality;
  const g = new THREE.Group();
  g.add(L.terrain(T, { w: 420, d: 420, nx: q < 0.75 ? 56 : 84, nz: q < 0.75 ? 56 : 84, hf, col: groundCol }));
  // river water (one wide plane; ochre-red silt)
  const water = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), new THREE.MeshStandardMaterial({ color: '#8a5038', roughness: 0.22, metalness: 0.15, transparent: true, opacity: 0.88 }));
  water.rotation.x = -Math.PI / 2; water.position.y = -0.35;
  g.add(water);
  S.riverMat = water.material;
  // paddies
  const n = PADDY.cols * PADDY.rows;
  const pad = new THREE.InstancedMesh(new THREE.BoxGeometry(PADDY.dx - 0.5, 0.12, PADDY.dz - 0.45), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3, metalness: 0.1 }), n);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < n; i++) {
    const cx = i % PADDY.cols, rz = Math.floor(i / PADDY.cols);
    const x = PADDY.x0 + cx * PADDY.dx, z = PADDY.z0 + rz * PADDY.dz;
    const jx = (L.vnoise(i * 1.7, 3.1) - 0.5) * 0.5, jz = (L.vnoise(2.3, i * 1.3) - 0.5) * 0.4;
    m4.compose(new THREE.Vector3(x + jx, Math.max(0.05, hf(x, z)) + 0.06, z + jz), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (L.vnoise(i, 7) - 0.5) * 0.08), new THREE.Vector3(0.9 + 0.2 * L.vnoise(i * 0.7, 1), 1, 0.9 + 0.2 * L.vnoise(5, i * 0.9)));
    pad.setMatrixAt(i, m4);
    pad.setColorAt(i, new THREE.Color('#6d8aa8'));
  }
  pad.receiveShadow = true;
  g.add(pad);
  S.paddy = pad;
  // stilt houses (instanced posts / floors / walls / roofs)
  const all = HOUSES.concat([KING]);
  const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.12, 2, 5), new THREE.MeshStandardMaterial({ color: '#3a2a1a', roughness: 1 }), all.length * 6);
  const floors = new THREE.InstancedMesh(new THREE.BoxGeometry(4.2, 0.22, 2.8), new THREE.MeshStandardMaterial({ color: '#5a4026', roughness: 1, flatShading: true }), all.length);
  const walls = new THREE.InstancedMesh(new THREE.BoxGeometry(3.6, 1.2, 2.2), new THREE.MeshStandardMaterial({ color: '#7a5a34', roughness: 1, flatShading: true }), all.length);
  const roofs = new THREE.InstancedMesh(L.saddleRoof(T, 4.4, 3.4, 1.7, 0.9), new THREE.MeshStandardMaterial({ color: '#8a7042', roughness: 1, flatShading: true, side: THREE.DoubleSide }), all.length);
  const q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
  all.forEach(([x, z, r], i) => {
    const sc = i === all.length - 1 ? 1.5 : 1;
    const y0 = hf(x, z);
    q4.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r);
    s3.set(sc, sc, sc);
    let k = 0;
    for (const [px, pz] of [[-1.8, -1.1], [0, -1.1], [1.8, -1.1], [-1.8, 1.1], [0, 1.1], [1.8, 1.1]]) {
      v3.set(px * sc, 1 * sc, pz * sc).applyQuaternion(q4).add(new THREE.Vector3(x, y0, z));
      m4.compose(v3, q4, s3); posts.setMatrixAt(i * 6 + k++, m4);
    }
    v3.set(x, y0 + 2 * sc, z); m4.compose(v3, q4, s3); floors.setMatrixAt(i, m4);
    v3.set(x, y0 + 2.7 * sc, z); m4.compose(v3, q4, s3); walls.setMatrixAt(i, m4);
    v3.set(x, y0 + 3.2 * sc, z); m4.compose(v3, q4, s3); roofs.setMatrixAt(i, m4);
  });
  for (const m of [posts, floors, walls, roofs]) { m.castShadow = true; m.receiveShadow = true; g.add(m); }
  // bamboo clumps + trees
  const r = T.rng('c09s01-bamboo');
  const nb = Math.round(34 * (q < 0.75 ? 0.6 : 1));
  const bamGeo = new THREE.IcosahedronGeometry(1, 1);
  bamGeo.translate(0, 0.35, 0);
  const bam = new THREE.InstancedMesh(bamGeo, new THREE.MeshStandardMaterial({ color: '#4f7a36', roughness: 1, flatShading: true }), nb);
  for (let i = 0; i < nb; i++) {
    let x, z;
    do { x = -40 + r() * 80; z = -34 + r() * 30; } while (HOUSES.some(([hx, hz]) => Math.hypot(hx - x, hz - z) < 4.2) || Math.abs(z - riverZ(x)) < 9 || [MUD, PLOT].some((R) => x > R.x0 - 2 && x < R.x1 + 2 && z > R.z0 - 2 && z < R.z1 + 2));
    const h = 2.6 + r() * 2.4, rad = 0.9 + r() * 0.7;
    m4.compose(new THREE.Vector3(x, hf(x, z) + h * 0.35, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 3), new THREE.Vector3(rad, h * 0.75, rad));
    bam.setMatrixAt(i, m4);
  }
  bam.castShadow = true;
  g.add(bam);
  // mud plot for the buffalo (b3)
  const mud = new THREE.Mesh(new THREE.BoxGeometry(MUD.x1 - MUD.x0, 0.1, MUD.z1 - MUD.z0), new THREE.MeshStandardMaterial({ color: '#4a3220', roughness: 0.35, metalness: 0.05 }));
  mud.position.set((MUD.x0 + MUD.x1) / 2, hf((MUD.x0 + MUD.x1) / 2, (MUD.z0 + MUD.z1) / 2) + 0.06, (MUD.z0 + MUD.z1) / 2);
  mud.receiveShadow = true;
  g.add(mud);
  // furrow marks behind the plough (count grows in b3)
  S.furrows = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.06, 0.18), new THREE.MeshStandardMaterial({ color: '#2a1a10', roughness: 1 }), 16);
  for (let i = 0; i < 16; i++) { m4.makeTranslation(MUD.x0 + 1 + i * 0.8, mud.position.y + 0.07, FURROW_Z); S.furrows.setMatrixAt(i, m4); }
  // transplanting plot: shallow water box (sky mirror)
  const plot = new THREE.Mesh(new THREE.BoxGeometry(PLOT.x1 - PLOT.x0, 0.1, PLOT.z1 - PLOT.z0), new THREE.MeshStandardMaterial({ color: '#8aa0b0', roughness: 0.15, metalness: 0.2 }));
  plot.position.set((PLOT.x0 + PLOT.x1) / 2, hf((PLOT.x0 + PLOT.x1) / 2, (PLOT.z0 + PLOT.z1) / 2) + 0.06, (PLOT.z0 + PLOT.z1) / 2);
  plot.receiveShadow = true;
  g.add(plot);
  g.add(S.furrows);
  // seedlings planted by the transplanters (count grows in b3)
  const ns = 40;
  S.seedlings = new THREE.InstancedMesh(new THREE.ConeGeometry(0.12, 0.5, 4), new THREE.MeshStandardMaterial({ color: '#7ab04a', roughness: 1 }), ns);
  for (let i = 0; i < ns; i++) {
    const x = PLOT.x0 + 1.5 + (i % 20) * 0.45, z = PLOT.z1 - 1.2 - Math.floor(i / 20) * 0.8;
    m4.makeTranslation(x, hf(x, z) + 0.3, z); S.seedlings.setMatrixAt(i, m4);
  }
  g.add(S.seedlings);
  scene.add(g);
  S.delta = g;

  // buffalo + plough: rounded buffalo (kit-free, ./_lib_a.js), bronze-share plough dragged behind it, a handle for the farmer
  const bf = P.buffalo3d(T);
  const dark = new THREE.MeshStandardMaterial({ color: '#4a3420', roughness: 1, flatShading: true });
  const yoke = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.9), dark); yoke.position.set(1.1, 1.62, 0);
  const plough = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 0.08), dark);
  plough.position.set(-2.1, 0.75, 0); plough.rotation.z = 0.3;
  const share = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 4), new THREE.MeshStandardMaterial({ color: '#c8964a', metalness: 0.85, roughness: 0.3 }));
  share.position.set(-3.2, 0.25, 0); share.rotation.z = Math.PI / 2 + 0.4;
  // handle: from the share up and back to where the farmer's hands are (about 1.05 m high, 4.9 m behind the buffalo's origin)
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.9, 6), dark);
  handle.position.set(-4.05, 0.7, 0); handle.rotation.z = 1.18;
  bf.add(yoke, plough, share, handle);
  bf.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  S.shareGlint = T.glow('#ffe2a0', 1.4, 0); S.shareGlint.position.set(-3.2, 0.4, 0); bf.add(S.shareGlint);
  S.buffalo = bf;
  scene.add(bf);
}

/** People of b3 (delta set; shown only in b3): B farmer / transplanters / pounder, A basket carriers. */
function buildPeople(T, S) {
  const { THREE, scene } = T;
  const C = P.COL;
  const grp = new THREE.Group();
  scene.add(grp);
  S.people = grp;
  S.farmer = P.B(T, { height: 1.66, skin: P.SKIN[1], top: C.brown, kilt: C.linen2, wrap: C.indigo, band: C.ochre, belt: C.ochre });
  S.planters = [
    P.B(T, { height: 1.6, skin: P.SKIN[0], top: C.linen2, kilt: C.brown2, wrap: '#c8b88a', band: C.brown }),
    P.B(T, { height: 1.56, skin: P.SKIN[2], top: C.indigo, kilt: C.linen, hair: '#1a120c' }),
  ];
  S.pounder = P.B(T, { height: 1.14, kid: true, skin: P.SKIN[0], top: '#b89a64', kilt: C.linen, hair: '#14100c' });
  // the pestle stands in the mortar in front of the child (a free prop: it rises with the hands, see render3d)
  const pestleGeo = T.track(new THREE.CylinderGeometry(0.035, 0.05, 0.95, 8));
  pestleGeo.translate(0, 0.475, 0);
  S.pestle = new THREE.Mesh(pestleGeo, K.mat(T, '#8a6238', { flat: false }));
  S.pestle.castShadow = true;
  const mortar = new THREE.Mesh(T.track(new THREE.CylinderGeometry(0.2, 0.15, 0.3, 10)), K.mat(T, '#8a8478', { flat: false }));
  mortar.position.y = 0.15; mortar.castShadow = true;
  S.mortar = mortar;
  // three A villagers walking the field edge with baskets held in front (glTF Walk_Carry)
  S.walkers = [P.A(T, 'woman', 0), P.A(T, 'woman', 2), P.A(T, 'worker', 1)];
  S.walkers.forEach((w, i) => {
    const bk = P.basket(T, { r: 0.23, h: 0.2, fill: i === 2 ? '#e8dcc0' : '#6a4a2a' });
    bk.position.set(0, 0.86, 0.36);       // hands carry it at chest height, in front of the body
    w.add(bk);
  });
  S.blobs = [S.farmer, ...S.planters, S.pounder, ...S.walkers].map((c) => P.blobFor(T, grp, c === S.pounder ? 0.3 : 0.42));
  grp.add(S.farmer, ...S.planters, S.pounder, mortar, S.pestle, ...S.walkers);
}

function buildFigures(T, S) {
  const { scene } = T;
  // egrets
  const up = T.canvasTexture(128, 64, (c) => birdTex(c, 128, 64, true));
  const dn = T.canvasTexture(128, 64, (c) => birdTex(c, 128, 64, false));
  S.egrets = [0, 1].map(() => { const s = L.figureSprite(T, [up, dn], 0.8, 2); s.center.set(0.5, 0.5); scene.add(s); return s; });
  // smoke puffs (village + workshop steam reuse)
  const pt = L.puffTex(T, 'c09s01-smoke', '200,196,190');
  S.smoke = [0, 1, 2, 3, 4].map(() => { const s = L.texSprite(T, pt, 2, 2, { opacity: 0 }); scene.add(s); return s; });
  // clouds (intro / b1)
  const ct = cloudTex(T);
  const r = T.rng('c09s01-clouds');
  S.clouds = [];
  const nc = T.quality < 0.75 ? 10 : 16;
  for (let i = 0; i < nc; i++) {
    const a = r() * TAU, d = 20 + r() * 90;
    const s = L.texSprite(T, ct, 60 + r() * 50, 30 + r() * 20, { opacity: 0.85, fog: false });
    s.userData.base = [Math.cos(a) * d, 58 + r() * 18, Math.sin(a) * d - 10];
    // leave a gap in the middle (the glowing hole the camera dives through)
    if (Math.hypot(s.userData.base[0], s.userData.base[2] - 10) < 34) s.userData.base[0] += 45 * Math.sign(s.userData.base[0] || 1);
    scene.add(s); S.clouds.push(s);
  }
}

function buildStage(T, S) {
  const { THREE, scene } = T;
  const q = T.quality;
  const g = new THREE.Group();
  g.position.set(STAGE[0], STAGE[1], STAGE[2]);
  const basic = (tex, o = {}) => T.track(new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide, fog: false, ...o }));
  const back = new THREE.Mesh(new THREE.PlaneGeometry(74, 40), basic(T.canvasTexture(512, 288, (c, cv) => paperBackdrop(c, cv.width, cv.height)), { transparent: false, alphaTest: 0 }));
  back.position.set(0, 12, -8);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(120, 60), new THREE.MeshStandardMaterial({ color: '#2a1a0e', roughness: 1 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -0.6, 10);
  g.add(back, floor);
  S.waves = [0, 1, 2].map((k) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(30, 7), basic(T.canvasTexture(512, 128, (c, cv) => wavesCut(c, cv.width, cv.height, k))));
    m.position.set(-15, 2.4 - k * 0.5, -4 + k * 2.2);
    g.add(m); return m;
  });
  S.mtns = [0, 1].map((k) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(30, 16), basic(T.canvasTexture(512, 256, (c, cv) => mountainsCut(c, cv.width, cv.height, k))));
    m.position.set(15, 6.5 - k * 2.5, -6 + k * 2.5);
    g.add(m); return m;
  });
  // dragon (head + 8 segments)
  const segT = T.canvasTexture(128, 96, (c) => dragonSeg(c, 128, 96, false));
  const headT = T.canvasTexture(192, 128, (c) => dragonSeg(c, 192, 128, true));
  S.dragon = [];
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(i === 0 ? 3.6 : 2.4, i === 0 ? 2.4 : 1.8), basic(i === 0 ? headT : segT, { alphaTest: 0.3 }));
    g.add(m); S.dragon.push(m);
  }
  S.fairy = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 5.2), basic(T.canvasTexture(256, 304, (c) => fairyCut(c, 256, 304)), { alphaTest: 0.3 }));
  g.add(S.fairy);
  S.meetGlow = T.glow('#ffe2a8', 9, 0); g.add(S.meetGlow);
  // the sac (bọc)
  S.sac = new THREE.Mesh(new THREE.SphereGeometry(1.3, 20, 14), new THREE.MeshStandardMaterial({ color: '#f4ecdc', emissive: '#a08a6a', emissiveIntensity: 0.6, roughness: 0.3, metalness: 0.1 }));
  g.add(S.sac);
  // eggs + children (100 at quality >= 0.75, 50 on low)
  const n = q < 0.75 ? 50 : 100;
  S.nKids = n;
  S.eggs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshStandardMaterial({ color: '#f6efe0', emissive: '#6a5a40', emissiveIntensity: 0.5, roughness: 0.4 }), n);
  S.kids = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.8, 1.3), basic(T.canvasTexture(64, 104, (c) => childCut(c, 64, 104)), { alphaTest: 0.4 }), n);
  g.add(S.eggs, S.kids);
  S.stageLight = new THREE.PointLight('#ffd9a0', 0, 60, 1.2);
  S.stageLight.position.set(0, 10, 10);
  g.add(S.stageLight);
  scene.add(g);
  S.stage = g;
}

function buildShop(T, S) {
  const { THREE, scene } = T;
  const g = new THREE.Group();
  g.position.set(SHOP[0], SHOP[1], SHOP[2]);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(18, 24), new THREE.MeshStandardMaterial({ color: '#2a1c12', roughness: 1 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(13, 5.5, 9, 1, true), new THREE.MeshStandardMaterial({ color: '#4a3a22', roughness: 1, flatShading: true, side: THREE.DoubleSide }));
  roof.position.y = 7.2;
  g.add(floor, roof);
  const postM = new THREE.MeshStandardMaterial({ color: '#3a2818', roughness: 1 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.3;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 4.6, 5), postM);
    p.position.set(Math.cos(a) * 9, 2.3, Math.sin(a) * 9); g.add(p);
  }
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(10, 10, 4.6, 18, 1, true, Math.PI * 0.75, Math.PI * 1.1), new THREE.MeshStandardMaterial({ color: '#3a2a18', roughness: 1, side: THREE.DoubleSide, flatShading: true }));
  wall.position.y = 2.3; g.add(wall);
  // furnace
  const clay = new THREE.MeshStandardMaterial({ color: '#6a4028', roughness: 1, flatShading: true });
  const furnace = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.3, 1.8, 9), clay);
  furnace.position.set(-4.5, 0.9, -3); furnace.castShadow = true; g.add(furnace);
  S.furnaceGlow = T.glow('#ff8a2a', 4.5, 0.9); S.furnaceGlow.position.set(-4.5, 1.9, -3); g.add(S.furnaceGlow);
  S.fireLight = new THREE.PointLight('#ff8a3a', 0, 30, 1.4); S.fireLight.position.set(-4.5, 2.6, -3); g.add(S.fireLight);
  // mould: two half shells around the drum position (0,0,0 of the shop)
  S.mouldMat = new THREE.MeshStandardMaterial({ color: '#a8785a', roughness: 1, flatShading: true, emissive: '#ff5a10', emissiveIntensity: 0, side: THREE.DoubleSide });
  S.mould = [0, 1].map((k) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 1.95, 14, 1, false, k * Math.PI, Math.PI), S.mouldMat);
    m.position.y = 0.98; m.castShadow = true;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.12, 14, 1, false, k * Math.PI, Math.PI), S.mouldMat);
    cap.position.y = 1.0; m.add(cap);
    g.add(m); return m;
  });
  // crucible on two poles, two silhouettes holding the pole ends (well back from the pour)
  S.crucible = new THREE.Group();
  const cru = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.3, 0.6, 8), clay);
  const melt = new THREE.Mesh(new THREE.CircleGeometry(0.38, 12), new THREE.MeshBasicMaterial({ color: '#ffb040' }));
  melt.rotation.x = -Math.PI / 2; melt.position.y = 0.29;
  const poles = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.08, 0.08), new THREE.MeshStandardMaterial({ color: '#8a6238', emissive: '#2a1608', roughness: 1 }));
  S.crucible.add(cru, melt, poles);
  g.add(S.crucible);
  S.cruGlow = T.glow('#ffb040', 2.2, 0); S.crucible.add(S.cruGlow); S.cruGlow.position.y = 0.5;
  // two B carriers hold the pole overhead at its ends (3.5 m from the pour), faces toward the crucible
  S.porters = [P.B(T, { height: 1.84, skin: P.SKIN[1], top: P.COL.brown2, kilt: P.COL.linen2, wrap: P.COL.indigo, band: P.COL.ochre }),
    P.B(T, { height: 1.8, skin: P.SKIN[3], top: P.COL.clay, kilt: P.COL.linen, hair: '#14100c' })];
  S.porters.forEach((p) => g.add(p));
  S.porterBlobs = S.porters.map(() => P.blobFor(T, g, 0.4));
  S.pour = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 1, 6), new THREE.MeshBasicMaterial({ color: '#ffb850' }));
  S.pour.geometry.translate(0, -0.5, 0);
  g.add(S.pour);
  S.pourGlow = T.glow('#ffa040', 2.4, 0); g.add(S.pourGlow);
  // embers (points; positions written per frame from (b, t))
  const ne = Math.round(220 * (T.quality < 0.75 ? 0.5 : 1));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ne * 3), 3));
  const r = T.rng('c09s01-embers');
  S.emberSeed = Array.from({ length: ne }, () => [r(), r(), r(), r()]);
  S.embers = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#ffb060', size: 0.09, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
  S.embers.frustumCulled = false;
  g.add(S.embers);
  scene.add(g);
  S.shop = g;
}

function buildMuseum(T, S) {
  const { THREE, scene } = T;
  const g = new THREE.Group();
  g.position.set(MUSEUM[0], MUSEUM[1], MUSEUM[2]);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 24), new THREE.MeshStandardMaterial({ color: '#16141a', roughness: 0.6, metalness: 0.2 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(3, 1.1, 3), new THREE.MeshStandardMaterial({ color: '#24222a', roughness: 0.7 }));
  plinth.position.y = 0.55; plinth.receiveShadow = true; plinth.castShadow = true;
  const spot = T.glow('#ffe6c0', 9, 0.18); spot.position.set(0, 0.05, 0); spot.material.rotation = 0;
  g.add(floor, plinth, spot);
  S.rim = new THREE.DirectionalLight('#7aa2ff', 0);
  S.rim.position.set(MUSEUM[0] - 6, 6, -10);
  S.rim.target.position.set(MUSEUM[0], 1, 0);
  scene.add(S.rim, S.rim.target);
  scene.add(g);
  S.museum = g;
}

// ---------------------------------------------------------------------------------------
// per-beat state (pure)
// ---------------------------------------------------------------------------------------

const PAL = {
  dawn: { top: '#1a2340', mid: '#c87a52', bot: '#2a2420', fog: '#8a7a6c', key: '#ff9a5a' },
  morning: { top: '#3a5a7a', mid: '#e8c890', bot: '#5a6248', fog: '#b4b096', key: '#ffd89a' },
  sepia: { top: '#2a1a10', mid: '#7a5430', bot: '#1a120a', fog: '#4a3420', key: '#ffd090' },
  night: { top: '#06070e', mid: '#1a1418', bot: '#050508', fog: '#120c0a', key: '#ff9a5a' },
  museum: { top: '#050608', mid: '#0c0d14', bot: '#040406', fog: '#08090e', key: '#ffd8a8' },
};

function camFor(b, t) {
  const V = [0, 0, -8];
  if (b < 0) return L.camAt([{ t: 0, p: [0, 122, 120], l: [0, 40, -60], f: 45 }], t);
  if (b === 0) {
    return L.camAt([
      { t: 0, p: [0, 122, 120], l: [0, 40, -60], f: 45 },
      { t: 6.5, p: [-34, 19, 66], l: [6, 3, 0], f: 40 },
      { t: 21, p: [-24, 17, 70], l: [12, 3, 0], f: 40 },
    ], t);
  }
  if (b === 1) {
    const c = [STAGE[0], 7, STAGE[2]];
    const a = -0.1 + 0.2 * seg(t, 0, 21);
    return { p: [c[0] + Math.sin(a) * 36, 9 - 1.5 * seg(t, 0, 21), c[2] + Math.cos(a) * (36 - 4 * seg(t, 0, 21))], l: [c[0], 6.5, c[2]], f: 44 };
  }
  if (b === 2) {
    // wide orbit (as before) until 9.8 s; then the camera visits the transplanters (planting), swings back up and
    // comes down to the plough (iteration 7: the people must read), and pulls back to the wide orbit at the end
    const orbit = (u) => { const a = 0.08 + 0.3 * seg(u, 0, 21); return { p: [2 + Math.sin(a) * 38, 15, -10 + Math.cos(a) * 38], l: [0, 1, -14], f: 42 }; };
    if (t < 9.0) return orbit(t);
    const o9 = orbit(9.0), o21 = orbit(21);
    return L.camAt([
      { t: 9.0, ...o9 },
      { t: 10.8, p: [24.0, 2.6, -2.4], l: [29.2, 0.7, -9.4], f: 44 },
      { t: 13.0, p: [24.6, 2.6, -2.4], l: [29.2, 0.7, -9.4], f: 44 },
      { t: 14.6, p: [2, 11, 20], l: [-2, 1, -8], f: 44 },
      { t: 16.2, p: [-9.8, 3.0, 3.8], l: [-20.5, 1.1, -7.4], f: 44 },
      { t: 19.4, p: [-9.8, 3.0, 3.8], l: [-20.5, 1.1, -7.4], f: 44 },
      { t: 21, ...o21 },
    ], t);
  }
  if (b === 3) {
    const s = SHOP;
    if (t < 14.5) {
      return L.camAt([
        { t: 0, p: [s[0] - 3, 4.2, s[2] + 9.5], l: [s[0] - 4, 1.4, s[2] - 2.5], f: 44 },
        { t: 5, p: [s[0] + 3.5, 4.6, s[2] + 10], l: [s[0] - 1.8, 1.4, s[2]], f: 44 },
        { t: 14.5, p: [s[0] + 3.5, 4.2, s[2] + 9], l: [s[0], 1.2, s[2]], f: 42 },
      ], t);
    }
    const a = 0.36 - 0.5 * sseg(t, 14.5, 21);
    return { p: [s[0] + Math.sin(a) * 7.2, 3.6 - 0.6 * sseg(t, 14.5, 21), s[2] + Math.cos(a) * 7.2], l: [s[0], 1.1, s[2]], f: 40 };
  }
  // b4 museum
  const m = MUSEUM, top = 1.1 + DRUM_H;
  const orbit = seg(t, 0.3, 5.2) * TAU * 0.75;
  if (t < 5.2) return { p: [m[0] + Math.sin(orbit) * 5.2, 2.9, m[2] + Math.cos(orbit) * 5.2], l: [m[0], 1.9, m[2]], f: 40 };
  const a0 = TAU * 0.75;
  const topV = { p: [m[0] + Math.sin(a0) * 0.6, top + 4.3, m[2] + Math.cos(a0) * 0.6 + 0.01], l: [m[0], top, m[2]], f: 40 };
  const side = { p: [m[0] + Math.sin(a0) * 3.8, 2.1, m[2] + Math.cos(a0) * 3.8], l: [m[0], 2.25, m[2]], f: 40 };
  const three4 = { p: [m[0] + Math.sin(a0 + 0.3) * 3.2, top + 2.3, m[2] + Math.cos(a0 + 0.3) * 3.2], l: [m[0], top - 0.45, m[2]], f: 40 };
  const start = { p: [m[0] + Math.sin(a0) * 5.2, 2.9, m[2] + Math.cos(a0) * 5.2], l: [m[0], 1.9, m[2]], f: 40 };
  const mixP = (A, B, k) => ({ p: A.p.map((v, i) => lerp(v, B.p[i], k)), l: A.l.map((v, i) => lerp(v, B.l[i], k)), f: lerp(A.f, B.f, k) });
  if (t < 7) return mixP(start, topV, sseg(t, 5.2, 7));
  if (t < 11) return topV;
  if (t < 12.4) return mixP(topV, side, sseg(t, 11, 12.4));
  if (t < 13.4) return side;
  return mixP(side, three4, sseg(t, 13.4, 15));
}

/** Which bands are lit on the drum in b5 (0..1 each: star, scene, deer, birds, boats). */
function bandsLit(b, t) {
  if (b !== 4) return [0, 0, 0, 0, 0];
  const st = step(t, 8);
  return [7.0, 8.2, 9.4, 10.6, 12.0].map((a) => (st >= a ? 1 : 0));
}

export default {
  id: 'c09s01',
  mode: '3d',
  images: { drum: 'c09/ngoc_lu_drum' },
  ambient: { name: 'wind', vol: 0.15 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Bấm để bay về sông Hồng', hotspot: { x: 960, y: 560 },
      sfx: [{ at: 0.3, name: 'wind', opts: { vol: 0.15, dur: 4 } }, { at: 1.0, name: 'whoosh', opts: { vol: 0.25 } }, { at: 3.0, name: 'chirp', opts: { vol: 0.3 } }, { at: 9.0, name: 'chirp', opts: { vol: 0.3 } }, { at: 12.0, name: 'sparkle', opts: { vol: 0.25 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Xem chuyện Rồng và Tiên', hotspot: { x: 960, y: 420 },
      sfx: [{ at: 0.5, name: 'chime', opts: { vol: 0.3 } }, { at: 2.5, name: 'water', opts: { vol: 0.15, dur: 3 } }, { at: 4.0, name: 'whoosh', opts: { vol: 0.3 } }, { at: 5.5, name: 'sparkle', opts: { vol: 0.3 } }, { at: 7.4, name: 'chime', opts: { vol: 0.3 } },
        ...[10.0, 10.4, 10.8, 11.2, 11.6].map((at, i) => ({ at, name: 'pop', opts: { vol: 0.3, pitch: 1.2 + i * 0.1 } })), { at: 13.0, name: 'chirp', opts: { vol: 0.3 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Xem làng Văn Lang thức dậy', hotspot: { x: 1180, y: 330 },
      sfx: [{ at: 0.5, name: 'chirp', opts: { vol: 0.3 } }, ...[3.0, 3.5, 4.0].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.3 } })), { at: 6.0, name: 'water', opts: { vol: 0.2, dur: 2 } },
        ...[9.0, 9.5, 10.0, 10.5].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.25 } })), { at: 15.8, name: 'chime', opts: { vol: 0.3 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Bấm để thấy đúc trống đồng', hotspot: { x: 1700, y: 470 },
      sfx: [{ at: 0.2, name: 'fire', opts: { vol: 0.2, dur: 6 } }, { at: 5.2, name: 'hum', opts: { vol: 0.2 } }, { at: 6.0, name: 'sparkle', opts: { vol: 0.2 } }, { at: 10.0, name: 'whoosh', opts: { vol: 0.2 } },
        ...[15.0, 15.5, 16.0].map((at) => ({ at, name: 'pop', opts: { vol: 0.35, pitch: 0.9 } })), { at: 16.6, name: 'chime', opts: { vol: 0.35 } }] },
    { id: 'b5', duration: DUR[4], hint: 'Xem trống đồng xoay tròn', hotspot: { x: 960, y: 560 },
      sfx: [{ at: 0.5, name: 'hum', opts: { vol: 0.15, dur: 4 } }, ...[7.0, 8.2, 9.4, 10.6].map((at, i) => ({ at, name: 'chime', opts: { vol: 0.3, pitch: 1 + i * 0.2 } })), { at: 10.8, name: 'chirp', opts: { vol: 0.2 } }, { at: 12.0, name: 'chime', opts: { vol: 0.3, pitch: 1.7 } },
        { at: 13.4, name: 'sparkle', opts: { vol: 0.3 } }, { at: 19.6, name: 'thud', opts: { size: 'big', pitch: 0.7, vol: 0.5 } }, { at: 19.7, name: 'hum', opts: { vol: 0.2 } }] },
    { id: 'b6', duration: DUR[5], hint: 'Xem lại cả chương nhỏ', hotspot: { x: 960, y: 420 }, recap: { title: 'Tóm tắt' },
      sfx: [...[1.0, 4.4, 8.6].map((at) => ({ at, name: 'chime', opts: { vol: 0.3 } })), { at: 15.9, name: 'whoosh', opts: { vol: 0.25 } }, { at: 21.8, name: 'thud', opts: { size: 'big', pitch: 0.7, vol: 0.3 } }] },
  ],

  init3d(T, S) {
    const { THREE, scene, renderer } = T;
    const hi = T.quality >= 1;
    renderer.toneMappingExposure = 1.05;
    scene.background = new THREE.Color('#000000');
    scene.fog = new THREE.FogExp2('#8a7a6c', 0.02);
    S.sky = L.skyDome(T);
    scene.add(S.sky);
    S.hemi = new THREE.HemisphereLight('#8aa0c8', '#3a2a1a', 0.8);
    scene.add(S.hemi);
    S.key = new THREE.DirectionalLight('#ffd89a', 2.2);
    S.key.castShadow = hi;
    if (hi) {
      S.key.shadow.mapSize.set(1024, 1024);
      Object.assign(S.key.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 260 });
      S.key.shadow.bias = -0.0008;
    }
    scene.add(S.key, S.key.target);
    S.sun = T.glow('#ffb070', 90, 0.9);
    scene.add(S.sun);
    buildDelta(T, S);
    buildFigures(T, S);
    buildPeople(T, S);
    buildStage(T, S);
    buildShop(T, S);
    buildMuseum(T, S);
    scene.add(buildDrum(T, S));
    S.c1 = new THREE.Color(); S.m4 = new THREE.Matrix4(); S.v3 = new THREE.Vector3(); S.q4 = new THREE.Quaternion(); S.s3 = new THREE.Vector3();
  },

  render3d(T, b, t, S) {
    const { scene } = T;
    const time = T.time;
    const set = b <= 0 ? 'delta' : b === 1 ? 'stage' : b === 2 ? 'delta' : b === 3 ? 'shop' : 'museum';
    // ---- visibility (reset every frame)
    S.delta.visible = set === 'delta';
    S.buffalo.visible = b === 2;
    S.people.visible = b === 2;
    S.egrets.forEach((s) => { s.visible = b === 0; });
    S.clouds.forEach((s) => { s.visible = b <= 0; });
    S.stage.visible = set === 'stage';
    S.shop.visible = set === 'shop';
    S.museum.visible = set === 'museum';
    S.drum.visible = set === 'shop' || set === 'museum';
    S.sun.visible = set === 'delta';
    S.smoke.forEach((s) => { s.visible = false; });
    S.rim.intensity = 0;
    S.fireLight.intensity = 0;

    // ---- camera
    L.setCam(T, camFor(b, t), time, b === 4 ? 0.04 : b === 3 ? 0.08 : 0.35);

    // ---- palette, light, fog
    let pal, dens, keyI = 2.2, hemiI = 0.8, sunDir = [0.6, 0.05, -1], sunAmt = 1;
    if (b < 0) { pal = PAL.dawn; dens = 0.006; sunDir = [0.2, -0.05, -1]; sunAmt = 0.8; keyI = 0.9; hemiI = 0.5; }
    else if (b === 0) {
      const k = sseg(t, 0.5, 9);
      pal = L.mixPal(T, PAL.dawn, PAL.morning, k);
      dens = lerp(0.006, 0.011, sseg(t, 0, 6));
      sunDir = [0.62, lerp(-0.03, 0.2, k), -1]; keyI = lerp(0.9, 2.6, k); hemiI = lerp(0.5, 0.9, k);
    } else if (b === 1) { pal = PAL.sepia; dens = 0.004; keyI = 1.6; hemiI = 0.7; sunAmt = 0; }
    else if (b === 2) { pal = PAL.morning; dens = 0.012; sunDir = [0.62, 0.24, -1]; keyI = 2.6; hemiI = 0.95; }
    else if (b === 3) { pal = PAL.night; dens = 0.03; keyI = 0.25; hemiI = 0.18; sunAmt = 0; }
    else { pal = PAL.museum; dens = 0.01; keyI = 2.0; hemiI = 0.15; sunAmt = 0; }
    L.setSky(T, S.sky, pal.top, pal.mid, pal.bot, sunAmt ? { color: pal.key, dir: sunDir, amt: sunAmt } : null);
    scene.fog.color.set(pal.fog);
    scene.fog.density = dens;
    S.hemi.intensity = hemiI;
    S.key.color.set(pal.key);
    S.key.intensity = keyI;
    const cp = T.camera.position;
    S.sky.position.copy(cp);
    // key light follows the active set (shadow frustum stays small)
    const anchor = set === 'stage' ? STAGE : set === 'shop' ? SHOP : set === 'museum' ? MUSEUM : [0, 0, 0];
    S.key.target.position.set(anchor[0], 0, anchor[2]);
    if (set === 'delta') S.key.position.set(anchor[0] + sunDir[0] * 120, Math.max(8, sunDir[1] * 300 + 20), anchor[2] + sunDir[2] * 120);
    else if (set === 'museum') S.key.position.set(anchor[0] + 6, 9, anchor[2] + 7);
    else S.key.position.set(anchor[0] + 10, 20, anchor[2] + 14);
    S.key.target.updateMatrixWorld();
    S.sun.position.set(cp.x + sunDir[0] * 700, cp.y + sunDir[1] * 700, cp.z + sunDir[2] * 700);
    S.sun.material.opacity = set === 'delta' ? (b < 0 ? 0.5 : 0.9) : 0;

    // ---- delta: paddies, river, clouds, egrets, village life
    const c = S.c1;
    S.seedlings.count = 0;
    S.furrows.count = 0;
    if (set === 'delta') {
      S.riverMat.color.set(b < 0 ? '#5a3428' : '#8a5038');
      const n = PADDY.cols * PADDY.rows;
      const wave = b < 0 ? -1 : b === 0 ? step(seg(t, 3, 14), 12) * (PADDY.cols + PADDY.rows + 2) : 99;
      for (let i = 0; i < n; i++) {
        const cx = i % PADDY.cols, rz = Math.floor(i / PADDY.cols);
        const on = cx + rz < wave;
        L.mixInto(T, c, '#7c92a6', (cx * 7 + rz * 3) % 4 ? '#5a8a3a' : '#6e9a44', on ? 1 : 0);
        S.paddy.setColorAt(i, c);
      }
      S.paddy.instanceColor.needsUpdate = true;
      // clouds (intro + the dive)
      const cloudA = b < 0 ? 0.85 : 0.85 * (1 - sseg(t, 2.5, 5.5));
      S.clouds.forEach((s, i) => {
        const [x, y, z] = s.userData.base;
        s.position.set(x + Math.sin(time * 0.05 + i) * 2, y, z);
        s.material.opacity = cloudA;
        s.visible = b <= 0 && cloudA > 0.01;
      });
      if (b === 0) {
        S.egrets.forEach((s, i) => {
          const u = t * (1.6 + i * 0.2);
          s.position.set(-20 + u * 2.2 - i * 5, 6 + i * 1.5 + Math.sin(u * 0.6) * 0.5, 30 - u * 0.4 + i * 3);
          L.setFrame(s, Math.floor(step(t, 6) * 6 + i));
        });
      }
      if (b === 2) {
        const st = step(t, 12);
        // buffalo walks along the mud plot (stop-motion), farmer behind
        const bx = buffaloX(t);
        const by = hf(MUD.x0 + 4, FURROW_Z) + 0.12;
        S.buffalo.position.set(bx, by, FURROW_Z);
        S.buffalo.rotation.set(0, 0, 0);
        const walking = st < 18;
        P.poseBuffalo(S.buffalo, t, walking);
        S.shareGlint.material.opacity = 0.7 * win(t, 10.4, 15.5) * (0.6 + 0.4 * Math.sin(time * 3));
        S.furrows.count = Math.min(16, Math.max(0, Math.floor((bx - MUD.x0 - 3) / 0.8)));
        // B farmer behind the plough, hands on the handle (the handle ends 5.6 m behind the buffalo origin)
        P.put(S.farmer, S.blobs[0], bx - 5.6, by - 0.01, FURROW_Z, Math.PI / 2);
        P.poseB(S.farmer, 'pull', st, { speed: walking ? 0.45 : 0, lean: 0.2 });
        // B transplanters bent over the plot, hands dipping in the water (seedlings appear with them)
        [[PLOT.x0 + 3.2, PLOT.z1 - 2.1, Math.PI / 2], [PLOT.x0 + 7.4, PLOT.z1 - 2.7, Math.PI / 2 + 0.12]].forEach(([x, z, ry], i) => {
          P.put(S.planters[i], S.blobs[1 + i], x, hf(x, z) + 0.11, z, ry);
          P.poseB(S.planters[i], 'plant', st, { speed: 0.55, phase: i * 0.45 });
        });
        S.seedlings.count = Math.min(40, Math.floor(st * 2.2));
        // B child pounding rice beside a house: pestle rises with the hands (same cycle as the pose)
        const kx = -13.6, kz = -6.6, ky = hf(kx, kz) + 0.05, cyc = (((st * 0.9) % 1) + 1) % 1, lift = 0.5 + 0.5 * Math.sin(cyc * TAU - Math.PI / 2);
        P.put(S.pounder, S.blobs[3], kx, ky, kz, 0.1);
        P.poseB(S.pounder, 'pound', st, { speed: 0.9 });
        S.mortar.position.set(kx + 0.04, ky, kz + 0.38);
        S.pestle.position.set(kx + 0.04, ky + 0.3 + 0.33 * lift, kz + 0.38);
        // three A villagers walk the field edge with baskets (glTF Walk_Carry), same stepped time
        S.walkers.forEach((w, i) => {
          const x = -33 + i * 3.0 + 0.85 * st, z = -3.6 - 0.5 * i;
          P.put(w, S.blobs[4 + i], x, hf(x, z) + 0.04, z, Math.PI / 2);
          P.poseB(w, 'carry', st, { speed: 0.9, phase: i * 0.31 });
        });
        // smoke from the far house (where the next beat's workshop is)
        const sm = [20, -6];
        S.smoke.forEach((s, i) => {
          const u = ((time * 0.25 + i / S.smoke.length) % 1);
          s.visible = true;
          s.position.set(sm[0] + u * 2.2, hf(sm[0], sm[1]) + 4.2 + u * 9, sm[1] - u);
          s.scale.set(1.6 + u * 4.5, 1.6 + u * 4.5, 1);
          s.material.opacity = 0.55 * Math.sin(u * Math.PI);
        });
      }
    }

    // ---- legend stage (b2)
    if (set === 'stage') {
      const st = step(t, 12);
      const rise = Math.floor(clamp(t / 1.5, 0, 1) * 4) / 4;     // 4 stepped frames
      S.stage.position.y = STAGE[1] - 26 * (1 - rise);
      S.stageLight.intensity = 60 * rise;
      S.waves.forEach((m, k) => { m.position.y = 2.4 - k * 0.5 + Math.sin(time * 0.9 + k * 1.3) * 0.25; m.position.x = -15 + Math.sin(time * 0.4 + k) * 0.6; });
      // dragon rises from the sea (t 1..6), coils left of centre
      const dk = sseg(t, 1, 6.2);
      const hx = lerp(-17, -3.6, dk), hy = lerp(-2, 6.4, dk);
      S.dragon.forEach((m, i) => {
        const ph = st * 5 - i * 0.7;
        const x = hx - i * 1.75, y = hy - i * 0.35 + Math.sin(ph) * 0.55 - (i > 4 ? (i - 4) * 0.5 : 0);
        m.position.set(x, y, 1.2 - i * 0.02);
        m.rotation.z = Math.cos(ph) * 0.25;
        m.visible = t > 0.9;
      });
      // fairy glides down from the mountains (t 2.5..6.5)
      const fk = sseg(t, 2.5, 6.6);
      S.fairy.position.set(lerp(16, 3.6, fk), lerp(12, 5.4, fk) + Math.sin(time * 1.4) * 0.15, 1.3);
      S.fairy.visible = t > 2.3;
      S.meetGlow.position.set(0, 6, 1.6);
      S.meetGlow.material.opacity = 0.7 * win(t, 6.2, 8.4, 0.8);
      // sac appears 7.3..8.2, opens at 8.6
      const sacIn = seg(t, 7.3, 8.2), sacOut = seg(t, 8.6, 9.2);
      S.sac.visible = sacIn > 0 && sacOut < 1;
      S.sac.position.set(0, 4.2, 2);
      const sk = Math.max(0.01, sacIn * (1 - sacOut) * (1 + 0.04 * Math.sin(time * 4)));
      S.sac.scale.set(sk, sk * 1.1, sk);
      // eggs in a spiral, hatch in 5 stepped bursts 10..11.6, kids split 12..16.5
      const n = S.nKids;
      const eggK = seg(t, 8.6, 9.6);
      const walk = step(seg(t, 12, 16.5), 10);
      for (let i = 0; i < n; i++) {
        const a = i * 2.39996, r = 0.35 * Math.sqrt(i + 1) * (100 / n) ** 0.5 * 0.62;
        const ex = Math.cos(a) * r * eggK, ey = 4.2 + Math.sin(a) * r * 0.62 * eggK;
        const burst = Math.floor(i / (n / 5));
        const hatched = st >= 10 + burst * 0.4;
        const sc = hatched || eggK <= 0 ? 0.0001 : 1;
        S.m4.makeScale(sc, sc * 1.25, sc); S.m4.setPosition(ex, ey, 2.2);
        S.eggs.setMatrixAt(i, S.m4);
        const left = i % 2 === 0;
        const tx = left ? -12 - (i % 10) * 0.55 : 12 + (i % 10) * 0.55;
        const ty = left ? 0.5 + (Math.floor(i / 10) % 5) * 0.18 : 3.2 + (Math.floor(i / 10) % 5) * 0.5;
        const kx = lerp(ex, tx, walk), ky = lerp(ey - 0.3, ty, walk) + (walk > 0 && walk < 1 ? (Math.floor(st * 6 + i) % 2) * 0.12 : 0);
        const ks = hatched ? 1 : 0.0001;
        S.m4.makeScale(ks, ks, ks); S.m4.setPosition(kx, ky, 2.4 + (i % 7) * 0.05);
        S.kids.setMatrixAt(i, S.m4);
      }
      S.eggs.instanceMatrix.needsUpdate = true;
      S.kids.instanceMatrix.needsUpdate = true;
    }

    // ---- workshop (b4)
    if (set === 'shop') {
      const st = step(t, 12);
      const fl = 0.75 + 0.15 * Math.sin(time * 9.1) + 0.1 * Math.sin(time * 15.7);
      S.fireLight.intensity = 55 * fl;
      S.furnaceGlow.material.opacity = 0.75 * fl;
      S.hemi.intensity = 0.18;
      // crucible: lifted 2..5 from the furnace, carried to the mould, tilts 5.2..6, pours 6..10
      const s = SHOP;
      const carry = step(sseg(t, 2, 5), 12);
      const cx = lerp(-4.5, -1.15, carry), cy = lerp(1.95, 2.15, Math.min(1, carry * 2.5));   // pole at hand height of the two B carriers
      const tilt = step(sseg(t, 5.2, 6.2), 8) * 0.9 * (1 - sseg(t, 10.2, 11));
      S.crucible.position.set(cx, cy, 0);
      S.crucible.visible = t < 12.6;
      S.crucible.rotation.set(0, 0, -tilt);
      S.cruGlow.material.opacity = 0.6 * fl * (1 - seg(t, 10.5, 12));
      // porters at the pole ends: 3.1 m either side of the crucible, along z (well back)
      S.crucible.children[2].rotation.y = Math.PI / 2;
      const moving = carry > 0 && carry < 1;
      S.porters.forEach((p, i) => {
        P.put(p, S.porterBlobs[i], cx, 0, i ? 3.5 : -3.5, i ? Math.PI : 0);     // each faces the crucible, hands on the pole end
        P.poseB(p, 'holdUp', st, { speed: moving ? 1 : 0, phase: i * 0.5, up: 2.7 });
        p.visible = S.porterBlobs[i].visible = t < 13;
      });
      // pour stream
      const pourOn = t > 6 && t < 10.2;
      S.pour.visible = pourOn;
      const lipX = cx + 0.4, lipY = cy + 0.2;
      S.pour.position.set(lipX, lipY, 0);
      S.pour.scale.set(1, Math.max(0.01, (lipY - 1.95) * seg(t, 6, 6.5)), 1);
      S.pourGlow.position.set(lipX, 2.1, 0);
      S.pourGlow.material.opacity = pourOn ? 0.8 * fl : 0;
      // mould glow + cool, open in 3 steps 15..16.5
      const glow = sseg(t, 6.5, 9) * (1 - sseg(t, 9.5, 13.5));
      S.mouldMat.emissiveIntensity = 0.75 * glow;
      S.mouldMat.emissive.set(glow > 0.5 ? '#e0581a' : '#a03008');
      const open = Math.floor(clamp((t - 15) / 1.5, 0, 1) * 3) / 3;
      // half 0 spans x >= 0, half 1 spans x <= 0: they slide apart along x and lean outwards
      S.mould.forEach((m, k) => { const sgn = k ? -1 : 1; m.position.set(sgn * open * 2.8, 0.98, -open * 0.9); m.rotation.set(0, 0, -sgn * open * 0.18); });
      // drum: hidden inside the mould until it opens
      S.drum.position.set(s[0], 0, s[2]);
      S.drum.rotation.set(0, 0.3, 0);
      S.drum.visible = open > 0;
      // steam (8..13)
      S.smoke.forEach((sp, i) => {
        const u = ((time * 0.4 + i / S.smoke.length) % 1);
        sp.visible = t > 8 && t < 14;
        sp.position.set(s[0] + Math.sin(i * 2.1) * 0.6, 2.1 + u * 3.5, s[2] + Math.cos(i * 1.7) * 0.4);
        sp.scale.set(1 + u * 2.5, 1 + u * 2.5, 1);
        sp.material.opacity = 0.35 * Math.sin(u * Math.PI) * win(t, 8, 13.4);
      });
      // embers rising from the furnace (pure positions)
      const arr = S.embers.geometry.attributes.position.array;
      S.emberSeed.forEach(([a, b2, c2, d], i) => {
        const life = 1.6 + a * 1.4;
        const u = ((time + d * 10) % life) / life;
        arr[i * 3] = -4.5 + (b2 - 0.5) * 1.2 + Math.sin(time * 2 + i) * 0.2 * u;
        arr[i * 3 + 1] = 1.9 + u * (2.5 + c2 * 2.5);
        arr[i * 3 + 2] = -3 + (c2 - 0.5) * 1.2;
      });
      S.embers.geometry.attributes.position.needsUpdate = true;
      // key sweep across the new drum (specular)
      S.key.intensity = 0.25 + 2.4 * sseg(t, 16, 18);
      S.key.position.set(s[0] + 8 * Math.cos(time * 0.35), 9, s[2] + 8 * Math.sin(time * 0.35) + 4);
    }

    // ---- museum (b5)
    if (set === 'museum') {
      const m = MUSEUM;
      S.drum.position.set(m[0], 1.1, m[2]);
      S.drum.rotation.set(0, -0.12 * t, 0);
      S.rim.intensity = 3.2;
      S.hemi.intensity = 0.2;
    }

    // ---- drum highlights (only b5 lights bands; reset otherwise)
    const lit = bandsLit(b, t);
    S.bands.forEach((m, i) => { m.material.opacity = 0.34 * lit[i] * (0.8 + 0.2 * Math.sin(time * 2 + i)); });
    S.boatBand.material.opacity = 0.3 * lit[4] * (1 - sseg(t, 13.5, 15));
    const starA = b === 4 ? (lit[0] * 0.5 + 0.5 * win(t, 13.4, 19, 0.6) * (0.75 + 0.25 * Math.sin(time * 4))) : b === 3 ? 0.4 * sseg(t, 16.5, 18) : 0;
    S.starGlow.material.opacity = starA;
    S.drumTopMat.emissive.setRGB(0.1 * starA, 0.06 * starA, 0.02 * starA);
    const rp = b === 4 ? seg(t, 19.6, 21.4) : 0;
    S.ripple.visible = rp > 0 && rp < 1;
    const rs = 0.2 + rp * 0.85;
    S.ripple.scale.set(rs, rs, rs);
    S.ripple.material.opacity = 0.7 * (1 - rp);
  },

  render(g, b, t, S) {
    const T3 = g.three;
    if (b < 0) {
      g.text.era('Khoảng 2.700 năm trước', g.p(t, 0.2, 1.4), { sub: 'Văn Lang – trống đồng Đông Sơn' });
      g.fx.glow(960, 560, 260 + 30 * g.wave(g.time, 0.2), '#ffcf8a', 0.22);
      L.motes(g, 'c09s01-intro', '#ffe2b0', 40, 0.35);
      return;
    }
    if (b === 0) {
      g.text.era('Khoảng 2.700 năm trước', g.p(t, 0.2, 1.4) * (1 - g.p(t, 8, 9.2)));
      L.pin(g, 'sông Hồng', { x: 14, y: 0, z: riverZ(14) }, 120, { alpha: win(t, CUE1[1], 30), icon: '🌊' });
      L.pin(g, 'phù sa đỏ', { x: -6, y: 0, z: riverZ(-6) + 2 }, 70, { alpha: win(t, CUE1[2], 30), size: 30, border: '#d88a5a', dx: -120 });
      L.pin(g, 'lúa nước', { x: 6, y: 0.2, z: 34 }, 150, { alpha: win(t, CUE1[3], 30), icon: '🌾', border: '#9ad06a' });
      if (T3) g.fx.glow(1700, 230, 200, '#ffd08a', 0.12 * g.p(t, 4, 9));
      return;
    }
    if (b === 1) {
      L.chip(g, 'Truyền thuyết', 960, 120, { icon: '📜', size: 40, color: '#2a1a06', bg: 'rgba(255,206,110,0.94)', border: '#fff0c0', alpha: g.p(t, 0, 0.6) });
      L.pin(g, 'Lạc Long Quân', { x: STAGE[0] - 5, y: 8.4, z: STAGE[2] + 1 }, 70, { alpha: win(t, 4.2, 9.5), size: 32, border: '#7ad0a0' });
      L.pin(g, 'Âu Cơ', { x: STAGE[0] + 3.6, y: 8.4, z: STAGE[2] + 1 }, 50, { alpha: win(t, 5.4, 9.5), size: 32, border: '#ffd27a' });
      L.pin(g, '100 trứng', { x: STAGE[0], y: 6.0, z: STAGE[2] + 2 }, 70, { alpha: win(t, 9.0, 12.2), size: 34 });
      L.pin(g, '50 xuống biển', { x: STAGE[0] - 14, y: 1.6, z: STAGE[2] + 2 }, 110, { alpha: win(t, 12.8, 30), size: 34, border: '#7ac8ff' });
      L.pin(g, '50 lên núi', { x: STAGE[0] + 14, y: 4.6, z: STAGE[2] + 2 }, 110, { alpha: win(t, 12.8, 30), size: 34, border: '#c8a070' });
      L.chip(g, 'đồng bào = cùng một bọc', 960, 760, { size: 36, icon: '🤝', alpha: g.p(t, CUE2[3], CUE2[3] + 0.7) });
      L.motes(g, 'c09s01-stage', '#ffd9a0', 36, 0.4);
      return;
    }
    if (b === 2) {
      L.pin(g, 'Văn Lang', { x: 0, y: 6, z: -12 }, 170, { alpha: win(t, 0.6, 30), size: 40, icon: '🏞️', border: '#ffd27a' });
      L.pin(g, 'vua Hùng (theo truyền thuyết và sử cũ)', { x: KING[0], y: hf(KING[0], KING[1]) + 5.5, z: KING[1] }, 90, { alpha: win(t, 1.6, 30), size: 28 });
      L.pin(g, 'nhà sàn', { x: HOUSES[2][0], y: 4.5, z: HOUSES[2][1] }, 80, { alpha: win(t, CUE3[2], 30), size: 30, border: '#c8a070' });
      L.pin(g, 'cấy lúa nước', { x: PLOT.x0 + 5, y: 1.8, z: PLOT.z1 - 3.3 }, 90, { alpha: win(t, CUE3[2] + 0.8, 30), size: 30, border: '#9ad06a' });
      L.pin(g, 'lưỡi cày đồng', { x: buffaloX(t) - 3.2, y: hf(MUD.x0 + 4, FURROW_Z) + 0.4, z: FURROW_Z }, 110, { alpha: win(t, CUE3[2] + 1.6, 30), size: 30, border: '#e8b060' });
      L.chip(g, 'Giỗ Tổ Hùng Vương · mùng 10 tháng 3 âm lịch', 960, 790, { size: 34, icon: '🌸', alpha: g.p(t, CUE3[3], CUE3[3] + 0.7), border: '#ffd27a' });
      L.motes(g, 'c09s01-village', '#fff2c8', 40, 0.35);
      return;
    }
    if (b === 3) {
      L.chip(g, 'đồng pha thiếc', 560, 150, { icon: '🔥', size: 36, alpha: g.p(t, CUE4[2], CUE4[2] + 0.6), border: '#ff9a4a' });
      L.chip(g, 'rất nóng — chỉ thợ giỏi mới làm', 1340, 150, { icon: '⚠️', size: 30, alpha: g.p(t, CUE4[2] + 1.2, CUE4[2] + 1.8), border: '#ffcf7a' });
      L.pin(g, 'khuôn đất sét', { x: SHOP[0], y: 2.1, z: SHOP[2] }, 110, { alpha: win(t, CUE4[3], 15.1), size: 32, border: '#c8805a' });
      L.pin(g, 'trống đồng mới đúc', { x: SHOP[0], y: DRUM_H + 0.1, z: SHOP[2] }, 140, { alpha: g.p(t, 16.8, 17.5), size: 34, border: '#ffd27a' });
      g.fx.glow(600, 520, 300, '#ff7a2a', 0.12 + 0.04 * g.wave(g.time, 1.3));
      g.fx.particles({ seed: 'c09s01-sparks', count: Math.round(40 * g.quality), t: g.time, origin: { x: 560, y: 560 }, originSpread: 140, speed: [20, 60], life: [1, 2], size: [1, 2.6], colors: ['#ffb060', '#ffd890'], loop: true, shape: 'glow', fade: 'inout', alpha: 0.5 });
      return;
    }
    if (b === 4) {
      const lit = bandsLit(b, t);
      const lab = [['ngôi sao 14 cánh', 1500, 300], ['người múa, nhà sàn', 1500, 400], ['hươu và chim', 1500, 500], ['chim bay', 1500, 600]];
      const topHold = t >= 6.8 && t < 11.2;
      lab.forEach(([txt, x, y], i) => { if (topHold) L.chip(g, txt, x, y, { size: 32, alpha: lit[i], align: 'left', border: '#ffd27a' }); });
      if (topHold && T3) {
        // leader lines from the chips to the band (drum centre projects near the screen centre)
        const c0 = T3.project({ x: MUSEUM[0], y: 1.1 + DRUM_H, z: MUSEUM[2] });
        const rads = [0.1, 0.39, 0.655, 0.875];
        const e = T3.project({ x: MUSEUM[0] + 1, y: 1.1 + DRUM_H, z: MUSEUM[2] });
        const pxR = Math.hypot(e.x - c0.x, e.y - c0.y);
        const ctx = g.ctx;
        ctx.save(); ctx.strokeStyle = 'rgba(255,214,140,0.7)'; ctx.lineWidth = 2.5;
        lab.forEach(([, x, y], i) => {
          if (!lit[i]) return;
          const tx = c0.x + pxR * rads[i] * 0.8, ty = c0.y - pxR * rads[i] * 0.6;
          ctx.beginPath(); ctx.moveTo(x - 6, y); ctx.lineTo(tx, ty); ctx.stroke();
          ctx.beginPath(); ctx.arc(tx, ty, 5, 0, TAU); ctx.fillStyle = 'rgba(255,214,140,0.9)'; ctx.fill();
        });
        ctx.restore();
      }
      L.chip(g, 'thuyền', 1500, 560, { size: 34, alpha: win(t, 12.0, 13.6), align: 'left', icon: '🛶', border: '#ffd27a' });
      g.text.factCard('Em có biết không?', ['Mặt trống rộng gần 80 cm.', 'Giữa mặt trống là ngôi sao 14 cánh.'], g.p(t, CUE5[2], CUE5[2] + 0.8) * (1 - g.p(t, 19, 19.6)), { x: 1150, y: 170, w: 640, icon: '✨' });
      // rule D: the real drum (Commons, public domain) beside the 3D reconstruction; gone before the fact card
      L.photoCard(g, 'drum', 330, 370, 420, { rot: -0.03, caption: 'ảnh thật', alpha: win(t, 1.4, 12.8, 0.8) });
      L.chip(g, 'Trống đồng Ngọc Lũ — Bảo tàng Lịch sử Quốc gia, Hà Nội', 90, 790, { size: 28, align: 'left', alpha: g.p(t, 0.8, 1.6), border: '#b0c8ff' });
      L.chip(g, 'hình phỏng theo trống Ngọc Lũ', 90, 720, { size: 24, align: 'left', alpha: g.p(t, 1.2, 2), border: 'rgba(255,255,255,0.5)', color: '#e6e0d4' });
      L.motes(g, 'c09s01-museum', '#cfe0ff', 30, 0.3);
    }
  },
};
