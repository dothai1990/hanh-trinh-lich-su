/**
 * scenes/c04/s01.js — c04s01 "Cá có hàm" (thời đại của cá, ~420–360 triệu năm trước).
 *
 * Role:      b1 jawless armoured fish grazing the sea floor, magnifier on the round mouth;
 *            b2 stop-motion strip: gill-arch bone swings forward and becomes a jaw (jawless fish
 *            -> diagram -> Dunkleosteus), sea fills with life; b3 Dunkleosteus glides in, plates
 *            like blades, car size compare, snap at a fish shoal; b4 a shark crosses a shoal,
 *            fact card "older than trees", camera tilts up to the green shore + Tiktaalik teaser.
 * Inputs:    scene contract (spec §3.1); images jf (jawless_fish), dunk (dunkleosteus),
 *            shark, tik (tiktaalik silhouette teaser). Sentence cues (CUE_*) come from the
 *            narration length: start of sentence i ≈ 0.3 + duration · chars-before / chars-total.
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic render(g,b,t); events retimed to the narration (15–17 s per
 *            beat) while idle loops (swimming, bubbles, light shafts) keep going afterwards.
 * Failure:   missing image -> engine placeholder; every optional draw is skipped at alpha 0.
 */
import * as L from './_lib.js';

const DUR = [12, 12, 12, 12];
const CUE1 = [0.3, 4.6, 7.5, 10.5];   // sentence starts of c04s01-b1 (mp3 16.4 s): "Chưa có hàm", "lỗ tròn", "Arandaspis"
const CUE2 = [0.3, 2.6, 9.0, 13.4];
const CUE3 = [0.3, 4.5, 9.6, 11.8];
const CUE4 = [0.3, 6.4, 7.8, 10.8];
const SURF = -260;            // world y of the water surface in b4 (camera tilts up to it)

// ---------------------------------------------------------------------------------------
// backdrop
// ---------------------------------------------------------------------------------------

/** Sunlit Devonian shallows: depth gradient, light shafts, reef floor, haze. */
function sea(g, T, o = {}) {
  const cam = L.pan(T, { ax: 26, ay: 4 });
  L.underwater(g, T, { top: o.top || '#34b4da', mid: o.mid || '#1279a8', bottom: o.bottom || '#06304f' });
  g.fx.glow(1500, -120, 900, '#d6fbff', 0.2);
  L.shafts(g, T, { count: 8, alpha: o.shafts ?? 0.12, x0: 200, x1: 1800 });
  L.put(g, L.devonianBed(g, 'dev-bed', 170), cam, 0.35);
  L.mist(g, T, { y: 760, h: 200, color: '#7fd0e8', alpha: 0.12, count: 5, seed: 'sea-haze' });
  // swaying algae at the foot of the reef
  const ctx = g.ctx;
  ctx.save();
  ctx.translate(cam.x * 0.6, 0);
  [[160, 880, 150], [330, 900, 110], [1010, 905, 130], [1560, 885, 170], [1780, 900, 120]].forEach(([x, y, h], i) => L.kelp(ctx, x, y, h, T, i % 2 ? '#2f8a58' : '#3da060', i));
  ctx.restore();
}

/** Foreground life: bubbles + plankton. */
function seaFront(g, T, o = {}) {
  L.bubbles(g, T, { count: o.bubbles ?? 22, seed: 'bub-s1', alpha: 0.5 });
  L.motes(g, T, { count: o.motes ?? 46, color: '#d6f4ff', alpha: 0.32, wind: 8, seed: 'plankton', size: 2.2, y0: 80, y1: 880 });
}

// ---------------------------------------------------------------------------------------
// small vector props
// ---------------------------------------------------------------------------------------

/** Round, toothless mouth for the magnifier (pulses a little, stop-motion). */
function roundMouth(c, r, T) {
  const k = 0.5 + 0.5 * Math.sin(T * 5.5);
  c.fillStyle = '#5b3a3a';
  c.fillRect(-r, -r, r * 2, r * 2);
  const gr = c.createRadialGradient(0, 0, r * 0.05, 0, 0, r * 0.95);
  gr.addColorStop(0, '#0a0508');
  gr.addColorStop(0.55, '#2a1218');
  gr.addColorStop(0.62, '#c28a78');
  gr.addColorStop(1, '#8a5a4c');
  c.fillStyle = gr;
  c.beginPath(); c.arc(0, 0, r * (0.9 + 0.04 * k), 0, Math.PI * 2); c.fill();
  // a plain, soft, toothless lip (no teeth, no jaws): a smooth ring that gently opens and closes
  c.strokeStyle = 'rgba(232,214,196,0.55)';
  c.lineWidth = r * 0.07;
  c.beginPath(); c.arc(0, 0, r * (0.58 + 0.03 * k), 0, Math.PI * 2); c.stroke();
}

/** Blade-like bony plates (Dunkleosteus beak) for the magnifier. */
function bladePlates(c, r, T) {
  const snap = 0.5 + 0.5 * Math.sin(T * 3);
  c.fillStyle = '#6a2a30';
  c.fillRect(-r, -r, r * 2, r * 2);
  c.fillStyle = '#2a0f14';
  c.beginPath(); c.ellipse(0, 6, r * 0.95, r * (0.26 + 0.2 * snap), 0, 0, Math.PI * 2); c.fill();
  const plate = (sy, rotDir) => {
    c.save();
    c.scale(1, sy);
    const gr = c.createLinearGradient(-r, 0, r, 0);
    gr.addColorStop(0, '#9a8c78'); gr.addColorStop(0.5, '#f4ecd8'); gr.addColorStop(1, '#a89a84');
    c.fillStyle = gr;
    c.strokeStyle = '#4a3e30';
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(-r * 0.95, -r * 0.1 * rotDir);
    for (let i = 0; i <= 6; i++) {            // saw-edge of the plate: sharp points
      const u = i / 6;
      c.lineTo(lerpX(-r * 0.95, r * 0.95, u), (i % 2 ? -0.02 : -0.2) * r * rotDir * 1.2 - (u * (1 - u)) * r * 0.5 * rotDir);
    }
    c.lineTo(r * 0.95, -r * 0.1 * rotDir);
    c.lineTo(r * 1.1, -r * 0.9 * rotDir);
    c.lineTo(-r * 1.1, -r * 0.9 * rotDir);
    c.closePath();
    c.fill(); c.stroke();
    c.restore();
  };
  c.save(); c.translate(0, -r * (0.1 + 0.14 * snap)); plate(1, 1); c.restore();
  c.save(); c.translate(0, r * (0.28 + 0.14 * snap)); plate(-1, 1); c.restore();
}
function lerpX(a, b, u) { return a + (b - a) * u; }

/** Side-view car silhouette, length len px, base y. Facing right. */
function car(g, x, y, len, a = 1) {
  if (a <= 0) return;
  const c = g.ctx;
  const s = len / 400;
  c.save();
  c.globalAlpha *= a;
  c.translate(x, y);
  c.scale(s, s);
  c.fillStyle = '#e4554a';
  c.strokeStyle = '#2a0f10';
  c.lineWidth = 5;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(0, -38); c.lineTo(8, -62); c.lineTo(95, -74); c.lineTo(140, -122); c.lineTo(255, -122); c.lineTo(318, -76); c.lineTo(388, -66); c.lineTo(400, -38); c.lineTo(400, -22); c.lineTo(0, -22);
  c.closePath();
  c.fill(); c.stroke();
  c.fillStyle = '#bfe6f6';
  c.beginPath(); c.moveTo(150, -112); c.lineTo(192, -112); c.lineTo(192, -78); c.lineTo(112, -78); c.closePath(); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(204, -112); c.lineTo(250, -112); c.lineTo(296, -78); c.lineTo(204, -78); c.closePath(); c.fill(); c.stroke();
  for (const wx of [92, 308]) {
    c.fillStyle = '#1a1a20';
    c.beginPath(); c.arc(wx, -22, 36, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#c8ccd4';
    c.beginPath(); c.arc(wx, -22, 17, 0, Math.PI * 2); c.fill();
  }
  c.fillStyle = '#ffe9a0';
  c.beginPath(); c.ellipse(392, -50, 8, 6, 0, 0, Math.PI * 2); c.fill();
  c.restore();
}

/**
 * Head diagram for the "gill arch becomes a jaw" stop-motion. Faces right, ~420 px long at s=1.
 * k 0..1 morphs the front gill arch into upper + lower jaw; gape 0..1 opens the lower jaw.
 */
function jawDiagram(g, cx, cy, s, k, gape, T) {
  const c = g.ctx;
  c.save();
  c.translate(cx, cy);
  c.scale(s, s);
  const head = new Path2D();
  head.moveTo(205, 18);
  head.bezierCurveTo(190, -40, 120, -96, 20, -104);
  head.bezierCurveTo(-90, -112, -190, -70, -215, -5);
  head.bezierCurveTo(-200, 60, -120, 100, 0, 100);
  head.bezierCurveTo(110, 100, 185, 70, 205, 18);
  head.closePath();
  const gr = c.createLinearGradient(0, -100, 0, 100);
  gr.addColorStop(0, '#86b6cc'); gr.addColorStop(1, '#3f7088');
  c.fillStyle = gr;
  c.fill(head);
  c.strokeStyle = '#d6eef8';
  c.lineWidth = 5;
  c.stroke(head);
  // eye
  c.fillStyle = '#ffffff'; c.beginPath(); c.arc(118, -42, 17, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#111827'; c.beginPath(); c.arc(123, -42, 8, 0, Math.PI * 2); c.fill();
  // gill arches 2..5 (stay as they are)
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.strokeStyle = 'rgba(214,238,248,0.88)';
  c.lineWidth = 11;
  for (let i = 1; i < 5; i++) {
    const x = 70 - 46 * i;
    c.beginPath(); c.moveTo(x - 12, -66); c.quadraticCurveTo(x + 26, 0, x - 12, 66); c.stroke();
  }
  // arch 1: T-M-B polyline morphs from ")" into a "<" (upper jaw, hinge, lower jaw)
  const e = k * k * (3 - 2 * k);
  const T0 = [58, -68], M0 = [96, 0], B0 = [58, 68];
  const T1 = [192, -6], M1 = [42, 14], B1 = [176, 36];
  const mx = (a, b) => a + (b - a) * e;
  const Tx = mx(T0[0], T1[0]), Ty = mx(T0[1], T1[1]);
  const Mx = mx(M0[0], M1[0]), My = mx(M0[1], M1[1]);
  let Bx = mx(B0[0], B1[0]), By = mx(B0[1], B1[1]);
  if (k >= 1 && gape > 0) {
    const ang = gape * 0.6, dx = Bx - Mx, dy = By - My;
    Bx = Mx + dx * Math.cos(ang) - dy * Math.sin(ang);
    By = My + dx * Math.sin(ang) + dy * Math.cos(ang);
  }
  if (k >= 1 && gape > 0) {                    // dark mouth cavity between the jaws
    c.fillStyle = 'rgba(20,6,12,0.85)';
    c.beginPath(); c.moveTo(Mx, My); c.lineTo(Tx, Ty + 4); c.lineTo(Bx, By - 3); c.closePath(); c.fill();
  }
  c.strokeStyle = '#8a6420';
  c.lineWidth = 25;
  c.beginPath(); c.moveTo(Tx, Ty); c.lineTo(Mx, My); c.lineTo(Bx, By); c.stroke();
  c.strokeStyle = '#ffe9a8';
  c.lineWidth = 17;
  c.beginPath(); c.moveTo(Tx, Ty); c.lineTo(Mx, My); c.lineTo(Bx, By); c.stroke();
  if (e > 0.75) {                              // teeth appear when it is a real jaw
    c.fillStyle = '#ffffff';
    c.save();
    c.globalAlpha *= (e - 0.75) * 4;
    for (let i = 1; i <= 5; i++) {
      const u = 0.35 + i * 0.12;
      const ux = Mx + (Tx - Mx) * u, uy = My + (Ty - My) * u + 9;
      c.beginPath(); c.moveTo(ux - 7, uy); c.lineTo(ux + 7, uy); c.lineTo(ux, uy + 17); c.closePath(); c.fill();
      const lx = Mx + (Bx - Mx) * u, ly = My + (By - My) * u - 9;
      c.beginPath(); c.moveTo(lx - 7, ly); c.lineTo(lx + 7, ly); c.lineTo(lx, ly - 17); c.closePath(); c.fill();
    }
    c.restore();
  }
  c.restore();
  return { hinge: { x: cx + Mx * s, y: cy + My * s }, arch: { x: cx + (Tx + Mx) / 2 * s, y: cy + (Ty + My) / 2 * s } };
}

// ---------------------------------------------------------------------------------------
// scene
// ---------------------------------------------------------------------------------------

export default {
  id: 'c04s01',
  images: { jf: 'c04/jawless_fish', dunk: 'c04/dunkleosteus', shark: 'c04/shark', tik: 'c04/tiktaalik' },
  ambient: { name: 'water', vol: 0.22 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Bấm vào cái miệng tròn!', hotspot: { x: 700, y: 640 },
      sfx: [{ at: 0.5, name: 'chime', opts: { vol: 0.3 } }, { at: 7.6, name: 'pop', opts: { vol: 0.5 } }, { at: 10.6, name: 'pop', opts: { vol: 0.4, pitch: 0.7 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Bấm để xem xương mang thành hàm!', hotspot: { x: 960, y: 470 },
      sfx: [{ at: 0.5, name: 'whoosh', opts: { vol: 0.3 } }, { at: 3.4, name: 'sparkle', opts: { vol: 0.5 } }, { at: 8.8, name: 'chime', opts: { vol: 0.6 } }, { at: 9.8, name: 'pop', opts: { vol: 0.5 } }, { at: 10.9, name: 'pop', opts: { vol: 0.5, pitch: 1.2 } }, { at: 12.0, name: 'pop', opts: { vol: 0.5, pitch: 1.4 } }, { at: 13.5, name: 'whoosh', opts: { vol: 0.4 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Bấm vào Dunkleosteus!', hotspot: { x: 880, y: 520 },
      sfx: [{ at: 0.4, name: 'whoosh', opts: { vol: 0.4 } }, { at: 4.6, name: 'pop', opts: { vol: 0.5 } }, { at: 9.7, name: 'chime', opts: { vol: 0.4 } }, { at: 12.3, name: 'impact', opts: { vol: 0.5 } }, { at: 12.4, name: 'splash', opts: { vol: 0.5 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Bấm vào chú cá mập!', hotspot: { x: 960, y: 560 },
      sfx: [{ at: 0.4, name: 'whoosh', opts: { vol: 0.5, pitch: 0.8 } }, { at: 8.0, name: 'chime', opts: { vol: 0.55 } }, { at: 11.0, name: 'whoosh', opts: { vol: 0.35, pitch: 0.7 } }, { at: 13.6, name: 'sparkle', opts: { vol: 0.5 } }] },
  ],

  init(S, g) {
    S.shoalA = L.makeShoal('s1-shoal-a', 16, 0, 0, 120);
    S.shoalB = L.makeShoal('s1-shoal-b', 14, 0, 0, 110);
    S.shoalC = L.makeShoal('s1-shoal-c', 12, 0, 0, 100);
    S.panelShoal = L.makeShoal('s1-panel', 6, 0, 0, 40);
  },

  render(g, b, t, S) {
    const T = g.time;
    const ctx = g.ctx;

    // =========================================================== intro + b1: jawless fish
    if (b <= 0) {
      const tt = b < 0 ? t : t;
      sea(g, T);
      // hero Arandaspis (the cut-out is Arandaspis), grazing; before 10.5 it cruises, then it noses down into the mud
      const dive = b === 0 ? g.p(t, CUE1[3] - 0.3, CUE1[3] + 2.2, 'inOutSine') : 0;
      const hx = 1010 - 16 * Math.min(T, 40) * 0.4 - 50 * dive;
      const hy = 575 + 18 * Math.sin(T * 0.7) + 150 * dive;
      const ts = g.stepped(T, 12);
      // two smaller companions in the haze
      L.animal(g, 'jf', { x: 1580 - 6 * T * 0.5, y: 450 + 14 * Math.sin(T * 0.5 + 1), length: 250, facing: 'left', t: ts + 2, tint: '#9ec6d8', alpha: 0.7, tail: { amp: 0.05, hz: 1.1 }, breathe: 0.01 });
      L.animal(g, 'jf', { x: 290 + 4 * T * 0.5, y: 640 + 10 * Math.sin(T * 0.6 + 2), length: 300, facing: 'left', t: ts + 4, tint: '#a9cadb', alpha: 0.78, tail: { amp: 0.05, hz: 1.0 }, breathe: 0.01 });
      const pose = L.animal(g, 'jf', {
        x: hx, y: hy, length: 600, facing: 'left', t: ts,
        tail: { amp: 0.06, hz: 1.25 }, breathe: 0.012, tilt: 0.12 * dive,
      });
      const m = g.meta('jf');
      if (b === 0) {
        // 4.6 "chưa có hàm"
        L.chip(g, 'Chưa có hàm!', 960, 200, { alpha: g.p(t, CUE1[1], CUE1[1] + 0.8) * (1 - g.p(t, CUE1[2] - 0.2, CUE1[2] + 0.5)), border: '#9fe0ff', size: 40 });
        // 7.5 "miệng chỉ là một cái lỗ tròn" -> magnifier
        const la = g.p(t, CUE1[2], CUE1[2] + 0.8);
        L.lens(g, 330, 340, 170, la, (c, r) => roundMouth(c, r, T), { from: pose.mouth, rim: '#ffd27a' });
        g.text.label('miệng chỉ là một lỗ tròn', 330, 570, { size: 36, color: '#ffe2a8', alpha: la, box: true });
        // 10.5 "hút bùn, thân bọc giáp xương, như Arandaspis"
        const sa = g.p(t, CUE1[3], CUE1[3] + 0.8);
        const shield = L.anchor(pose, m, 0.22, 0.2, false);
        g.text.label('Arandaspis · thân bọc giáp xương', 1100, 330, { size: 34, color: '#fff0c8', alpha: sa, box: true, line: { x: pose.x - pose.w * 0.2, y: pose.y - pose.h * 0.18 } });
        void shield;
        if (t > CUE1[3] + 1.0) {
          g.fx.particles({ seed: 'mud-suck', count: 70, t: t - CUE1[3] - 1.0, origin: { x: pose.mouth.x, y: pose.mouth.y + 40 }, originSpread: 40, speed: [20, 90], angle: [-Math.PI * 0.95, -Math.PI * 0.05], life: [1.0, 2.4], size: [4, 12], colors: ['#c8a870', '#e0c690'], blend: 'source-over', loop: true, emitOver: 3, gravity: -4, alpha: 0.75 });
        }
        g.text.era('Cá có hàm', g.p(t, 0, 1) * (1 - g.p(t, 4, 5)), { sub: 'thời đại của cá · ~420 triệu năm trước' });
      } else {
        g.text.era('Cá có hàm', g.p(tt, 0.3, 1.5), { sub: 'thời đại của cá · ~420 triệu năm trước' });
      }
      seaFront(g, T);
      return;
    }

    // =========================================================== b2: jaws appear (stop-motion strip)
    if (b === 1) {
      sea(g, T, { shafts: 0.09 });
      // busy sea behind (fades in as the strip leaves)
      const busy = 0.3 + 0.7 * g.p(t, CUE2[3] - 0.4, CUE2[3] + 1.2);
      ctx.save();
      ctx.globalAlpha = busy;
      L.drawShoal(g, { ...S.shoalA, cx: 520 + 40 * Math.sin(T * 0.2), cy: 480 }, T, -1, { x: 0, y: 0 }, { dir: 1, colors: ['#ffd27a', '#ffb347', '#fff1c0'] });
      L.drawShoal(g, { ...S.shoalB, cx: 1500 + 30 * Math.sin(T * 0.25), cy: 400 }, T, -1, { x: 0, y: 0 }, { dir: -1, colors: ['#ff9a8a', '#ffd0a0', '#fff1c0'] });
      L.animal(g, 'dunk', { x: 1180 + 40 * Math.sin(T * 0.15), y: 780, length: 520, facing: 'left', t: g.stepped(T, 12), tint: '#7fa8bc', alpha: 0.7, tail: { amp: 0.05, hz: 0.8 } });
      L.drawShoal(g, { ...S.shoalC, cx: 930 + 40 * Math.sin(T * 0.22), cy: 700 }, T, -1, { x: 0, y: 0 }, { dir: 1, colors: ['#9fe0ff', '#ffd27a', '#fff1c0'] });
      L.animal(g, 'jf', { x: 400 + 20 * Math.sin(T * 0.2), y: 800, length: 280, facing: 'right', t: g.stepped(T, 12), tint: '#9ec6d8', alpha: 0.8, tail: { amp: 0.05, hz: 1.2 } });
      ctx.restore();
      L.wash(g, '#04223a', 0.38 * (1 - g.p(t, CUE2[3] - 0.2, CUE2[3] + 1.0)));

      const out = 1 - g.p(t, CUE2[3] - 0.5, CUE2[3] + 0.8);
      if (out > 0) {
        const PW = 520, PH = 450, GAP = 70, X0 = (L.W - (3 * PW + 2 * GAP)) / 2, PY = 235;
        const slide = (1 - out) * 120;
        ctx.save();
        ctx.translate(0, slide);
        ctx.globalAlpha = out;
        const aPan = g.p(t, 0.3, 1.0, 'outBack'), bPan = g.p(t, CUE2[1], CUE2[1] + 0.7, 'outBack'), cPan = g.p(t, CUE2[2], CUE2[2] + 0.7, 'outBack');
        const px = (i) => X0 + i * (PW + GAP);
        const step = g.stepped(t, 6);
        // ---- panel A: jawless fish
        if (aPan > 0) {
          L.card(g, px(0), PY, PW, PH, { border: '#9fe0ff', alpha: aPan, fill: 'rgba(6,38,62,0.62)' });
          ctx.save(); L.rr(ctx, px(0), PY, PW, PH, 26); ctx.clip();
          g.fx.glow(px(0) + PW / 2, PY + 230, 240, '#9fe0ff', 0.14 * aPan);
          L.animal(g, 'jf', { x: px(0) + PW / 2, y: PY + 235, length: 400, facing: 'right', t: g.stepped(T, 12), alpha: aPan, tail: { amp: 0.05, hz: 1.2 } });
          ctx.restore();
          g.text.label('Cá không hàm', px(0) + PW / 2, PY + PH + 52, { size: 40, color: '#e8f8ff', alpha: aPan });
        }
        // ---- arrow A -> B
        L.arrow(g, px(0) + PW + 10, PY + PH / 2, px(1) - 10, PY + PH / 2, g.p(t, CUE2[1] - 0.2, CUE2[1] + 0.5), { color: '#ffd27a' });
        // ---- panel B: gill arch -> jaw (stop-motion at 6 fps)
        let jp = null;
        if (bPan > 0) {
          L.card(g, px(1), PY, PW, PH, { border: '#ffd27a', alpha: bPan, fill: 'rgba(6,38,62,0.62)' });
          ctx.save(); L.rr(ctx, px(1), PY, PW, PH, 26); ctx.clip();
          const k = g.p(step, 3.4, 8.4, 'inOutSine');
          const gape = k >= 1 ? 0.5 + 0.5 * Math.sin(step * 3.2) : 0;
          ctx.globalAlpha *= bPan;
          jp = jawDiagram(g, px(1) + PW / 2 - 6, PY + 235, 0.98, k, gape, T);
          ctx.restore();
          g.text.label(k < 0.98 ? 'xương gần mang xoay ra trước' : 'thành chiếc hàm!', px(1) + PW / 2, PY + PH + 52, { size: 36, color: '#ffe2a8', alpha: bPan });
          if (jp) {
            const la = g.p(t, 3.0, 3.8) * (1 - g.p(t, 8.6, 9.2));
            g.text.label('xương mang', px(1) + 110, PY - 40, { size: 34, color: '#fff0c8', alpha: la, box: true, line: jp.arch });
          }
        }
        // ---- arrow B -> C
        L.arrow(g, px(1) + PW + 10, PY + PH / 2, px(2) - 10, PY + PH / 2, g.p(t, CUE2[2] - 0.3, CUE2[2] + 0.4), { color: '#ffd27a' });
        // ---- panel C: Dunkleosteus bites
        if (cPan > 0) {
          L.card(g, px(2), PY, PW, PH, { border: '#ff9a8a', alpha: cPan, fill: 'rgba(6,38,62,0.62)' });
          ctx.save(); L.rr(ctx, px(2), PY, PW, PH, 26); ctx.clip();
          g.fx.glow(px(2) + PW / 2, PY + 230, 240, '#ff9a8a', 0.12 * cPan);
          const bite = t > CUE2[2] + 0.5 ? Math.max(0, Math.sin(g.stepped(t, 8) * 2.6)) : 0;
          L.animal(g, 'dunk', { x: px(2) + PW / 2 - 30, y: PY + 235, length: 440, facing: 'right', t: step, alpha: cPan, tail: { amp: 0.04, hz: 0.9 }, head: { lift: 0.55 * bite } });
          // little fish near the jaws dart off at each snap
          const tc = t - (CUE2[2] + 0.8);
          if (tc > -1) L.drawShoal(g, { ...S.panelShoal, cx: px(2) + PW - 80, cy: PY + 150 }, T, tc >= 0 ? tc : -1, { x: px(2) + PW - 150, y: PY + 235 }, { dir: -1, colors: ['#ffd27a', '#fff1c0'] });
          ctx.restore();
          g.text.label('Có hàm!', px(2) + PW / 2, PY + PH + 52, { size: 40, color: '#ffd0c8', alpha: cPan });
        }
        ctx.restore();
        // three action chips under the strip (bite / grind / bigger prey), in sentence order
        [['cắn', CUE2[2] + 0.5, '#ff9a8a'], ['nghiền', CUE2[2] + 1.9, '#ffd27a'], ['bắt con mồi lớn hơn', CUE2[2] + 3.2, '#9fe08a']].forEach(([txt, at, col], i) => {
          L.chip(g, txt, 520 + i * 440, 842, { alpha: g.p(t, at, at + 0.6) * out, border: col, size: 32 });
        });
        g.text.era('Cá có hàm', g.p(t, 0, 1) * out, { sub: 'xương mang → hàm' });
      } else {
        g.text.era('Cá có hàm', g.p(t, 0, 1) * (1 - g.p(t, 14, 15)), { sub: 'biển cả náo nhiệt!' });
      }
      // 13.4 "biển cả bắt đầu náo nhiệt": burst of life
      if (t > CUE2[3] - 0.2) L.bubbles(g, T, { count: 40, seed: 'bub-busy', alpha: 0.6, burst: { t: t - (CUE2[3] - 0.2), x: 960, y: 600, count: 50, seed: 3 } });
      seaFront(g, T, { bubbles: 12 });
      return;
    }

    // =========================================================== b3: Dunkleosteus
    if (b === 2) {
      sea(g, T, { top: '#2aa0cc', mid: '#0f6a98', bottom: '#052a48' });
      const ppm = 175;                           // px per metre
      const len = 5.5 * ppm;                     // ~5.5 m
      const enter = g.p(t, 0.2, 4.4, 'outCubic');
      const lungeT = 12.3;
      const lunge = g.p(g.stepped(t, 12), lungeT, lungeT + 0.35, 'outQuad') * (1 - g.p(t, lungeT + 0.6, lungeT + 2.6));
      const dx = g.lerp(-700, 820, enter) + 140 * lunge + 14 * Math.sin(T * 0.4);
      const dy = 410 + 16 * Math.sin(T * 0.55);
      const carA = g.p(t, CUE3[2], CUE3[2] + 0.8) * (1 - g.p(t, CUE3[3] - 0.4, CUE3[3] + 0.4));
      // shoal of small fish ahead of it, calm until the snap
      const shoalCx = 1560 + 20 * Math.sin(T * 0.3), shoalCy = 500 + 10 * Math.sin(T * 0.4);
      const open = t > lungeT ? 1 : 0;
      const bite = t >= lungeT ? 0.7 * Math.max(0, Math.sin(g.stepped(t, 12) * 9)) * (1 - g.p(t, lungeT + 1.2, lungeT + 2)) : 0;
      const pose = L.animal(g, 'dunk', {
        x: dx, y: dy, length: len, facing: 'right', t: g.stepped(T, 12),
        tail: { amp: 0.06, hz: 0.9 }, head: { lift: open ? 0.4 * bite : 0.05 * Math.sin(T * 0.8) }, breathe: 0.01,
      });
      const m = g.meta('dunk');
      L.drawShoal(g, { ...S.shoalC, cx: shoalCx, cy: shoalCy }, T, t >= lungeT + 0.1 ? t - lungeT - 0.1 : -1, { x: pose.mouth.x, y: pose.mouth.y }, { dir: -1, colors: ['#ffd27a', '#ffb347', '#fff1c0'] });
      // sentence 1: name
      g.text.era('Dunkleosteus', g.p(t, 0.3, 1.4), { sub: 'ông vua giáp xương' });
      L.chip(g, 'Ông vua giáp xương!', 960, 200, { alpha: g.p(t, 0.8, 1.6) * (1 - g.p(t, CUE3[1] - 0.2, CUE3[1] + 0.4)), border: '#ffb347', size: 38 });
      // sentence 2: bony blade plates instead of teeth
      const la = g.p(t, CUE3[1], CUE3[1] + 0.8);
      L.lens(g, 1640, 290, 140, la, (c, r) => bladePlates(c, r, T), { from: pose.mouth, rim: '#ffd27a' });
      g.text.label('tấm xương sắc như lưỡi dao', 1560, 480, { size: 34, color: '#ffe2a8', alpha: la, box: true });
      L.chip(g, 'không có răng!', 520, 200, { alpha: g.p(t, CUE3[1] + 1.2, CUE3[1] + 2.0), border: '#ff9a8a', size: 34 });
      // sentence 3: as long as a car
      if (carA > 0) {
        const unit = len / 5.5;
        const carLen = 4.6 * unit;
        const x0 = dx - len * 0.5;
        car(g, x0 + 10, 862, carLen, carA);
        L.dimension(g, x0, 590, x0 + len, 590, 'Dunkleosteus ≈ 5–6 m', carA, '#ffd27a');
        g.text.label('ô tô ≈ 4–5 m', x0 + carLen + 190, 800, { size: 34, color: '#ffd0c8', alpha: carA, box: true });
      }
      void m;
      // sentence 4: snap -> splash
      if (t > lungeT) {
        L.bubbles(g, T, { count: 0, burst: { t: t - lungeT, x: pose.mouth.x + 30, y: pose.mouth.y, count: 46, seed: 7 } });
        g.fx.particles({ seed: 'snap-spark', count: 30, t: t - lungeT, origin: pose.mouth, speed: [80, 320], life: [0.5, 1.2], size: [2, 5], colors: ['rgba(255,255,255,0.8)'], blend: 'lighter', shape: 'dot' });
      }
      seaFront(g, T);
      return;
    }

    // =========================================================== b4: shark, older than trees, up to the shore
    {
      const tilt = g.p(t, CUE4[3], CUE4[3] + 3.4, 'inOutCubic');
      const cy = g.lerp(540, -40, tilt);
      g.camera({ x: 960, y: cy }, () => {
        // --- above the surface (world y < SURF): sky, sun, shore on the right
        const pal = L.SKY.shore;
        L.drawSky(g, pal, { horizon: SURF + 10, top: SURF - 560 });
        L.sun(g, 520, SURF - 280, 70, pal, 1);
        g.fx.glow(520, SURF - 280, 600, '#fff0b8', 0.2);
        const shore = L.bake(g, 'devs1-shore', SURF - 260, 1500, (c) => {
          L.ridge(c, 'shore-far', { base: SURF - 40, amp: 110, color: '#6a9a8a', fade: '#8ab8a0', freq: 0.5, x0: -160, x1: 1700, bottom: SURF + 6 });
          // sloping bank on the right: green above water, sand under water
          c.beginPath();
          c.moveTo(860, SURF + 1180); c.quadraticCurveTo(1080, SURF + 560, 1220, SURF + 300); c.quadraticCurveTo(1330, SURF + 100, 1480, SURF - 30); c.quadraticCurveTo(1640, SURF - 150, 2060, SURF - 150); c.lineTo(2060, SURF + 1180); c.closePath();
          const gr = c.createLinearGradient(0, SURF - 160, 0, SURF + 1180);
          gr.addColorStop(0, '#6fa04a'); gr.addColorStop(0.1, '#7d9a52'); gr.addColorStop(0.2, '#4f8a82'); gr.addColorStop(0.6, '#2c6178'); gr.addColorStop(1, '#1d4a62');
          c.fillStyle = gr; c.fill();
          // mosses + tiny first plants on the bank
          for (let i = 0; i < 9; i++) L.mossMat(c, 1560 + i * 62, SURF - 130 + i * 3, 150, 30, i % 2 ? '#4f8a3c' : '#6fa046', 'sh' + i);
          for (let i = 0; i < 9; i++) L.cooksonia(c, 1500 + i * 70 + (i % 3) * 14, SURF - 120, 70 + (i % 4) * 22, { seed: 'sc' + i });
        });
        L.put(g, shore, null, 1);
        // --- the sea below the surface
        const sy = ctx.createLinearGradient(0, SURF, 0, 1300);
        sy.addColorStop(0, '#52c4e0'); sy.addColorStop(0.22, '#2aa0cc'); sy.addColorStop(0.6, '#0f6a98'); sy.addColorStop(1, '#05294a');
        ctx.fillStyle = sy;
        ctx.fillRect(-400, SURF, L.W + 800, 1700);
        // submerged part of the bank, tinted (drawn again over the water gradient)
        ctx.save();
        ctx.beginPath(); ctx.rect(-400, SURF, L.W + 800, 1700); ctx.clip();
        ctx.drawImage(shore.cv, -150, shore.y0);
        ctx.fillStyle = 'rgba(20,110,150,0.45)';
        ctx.fillRect(-400, SURF, L.W + 800, 1700);
        ctx.restore();
        // surface line + ripples
        ctx.save();
        ctx.strokeStyle = 'rgba(235,252,255,0.8)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        for (let x = -100; x <= 2000; x += 30) ctx.lineTo(x, SURF + 3 * Math.sin(x * 0.02 + T * 1.2));
        ctx.stroke();
        ctx.restore();
        L.shafts(g, T, { count: 8, alpha: 0.12, x0: 100, x1: 1100, y0: SURF });
        const bed = L.devonianBed(g, 'dev-bed', 170);
        L.put(g, bed, L.pan(T, { ax: 20, ay: 3 }), 0.3);
        // --- the shark crossing a shoal (right -> left)
        const sx = 2350 - 235 * Math.min(Math.max(t - 0.2, 0), 14);
        const sy2 = 560 + 24 * Math.sin(T * 0.8);
        const spose = L.animal(g, 'shark', { x: sx, y: sy2, length: 720, facing: 'left', t: g.stepped(T, 12), tail: { amp: 0.07, hz: 1.1 }, breathe: 0.01, tilt: 0.04 * Math.sin(T * 0.8) });
        L.drawShoal(g, { ...S.shoalA, cx: sx - 650, cy: 540 }, T, 0.0 + (sx < 2300 ? Math.max(0, (2300 - sx) / 700) : -1), { x: sx, y: sy2 }, { dir: -1, colors: ['#ffd27a', '#ffb347', '#fff1c0'] });
        L.drawShoal(g, { ...S.shoalB, cx: 700 + 40 * Math.sin(T * 0.2), cy: 760 }, T, -1, { x: 0, y: 0 }, { dir: 1, colors: ['#ff9a8a', '#ffd0a0', '#fff1c0'] });
        void spose;
        // --- Tiktaalik teaser at the water's edge ("someone is about to crawl ashore")
        const ta = g.p(t, CUE4[3] + 2.4, CUE4[3] + 4.0);
        if (ta > 0) L.animal(g, 'tik', { x: 1360, y: SURF + 44 + 4 * Math.sin(T * 1.2), length: 470, facing: 'left', t: g.stepped(T, 12), alpha: ta, silhouette: 0.88, silhouetteColor: '#10202e', tilt: -0.1, tail: { amp: 0.03, hz: 0.6 }, shadow: false });
        g.fx.particles({ seed: 'shore-drip', count: 20, t: T, origin: { x: 1360, y: SURF + 44 }, originSpread: 120, speed: [10, 40], angle: [-Math.PI, 0], life: [1, 2], size: [2, 5], colors: ['rgba(255,255,255,0.5)'], blend: 'source-over', loop: true, alpha: ta });
      });
      g.text.era('Cá mập', g.p(t, 0.3, 1.4) * (1 - g.p(t, 6, 7)), { sub: 'thợ săn vun vút của biển cổ' });
      // sentence 2-3: "Em có biết không?" + fact card
      const fa = g.p(t, CUE4[1], CUE4[1] + 1.0, 'linear') * (1 - g.p(t, CUE4[3] - 0.3, CUE4[3] + 0.6, 'linear'));
      if (fa > 0) {
        g.text.factCard('Em có biết không?', ['Cá mập xuất hiện trước cả cây cối!', 'Cá mập: khoảng 400 triệu năm trước.', 'Cây thật đầu tiên: khoảng 385 triệu năm.'], fa, { icon: '🦈', accent: '#ffb347', y: 230 });
      }
      // sentence 4: shore
      L.chip(g, 'Trên bờ, cây cối bắt đầu xanh tươi', 960, 200, { alpha: g.p(t, CUE4[3] + 1.2, CUE4[3] + 2.0), border: '#9fe08a', size: 34 });
      L.chip(g, 'Ai đó sắp bò lên bờ?', 1280, 640, { alpha: g.p(t, CUE4[3] + 3.4, CUE4[3] + 4.2), border: '#ffd27a', size: 34 });
      if (tilt < 0.6) seaFront(g, T, { bubbles: 16, motes: 30 });
    }
  },
};
