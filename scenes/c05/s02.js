/**
 * scenes/c05/s02.js — c05s02 "Những người khổng lồ kỷ Jura" (~150 triệu năm trước).
 *
 * Role:      b1 misty fern / cycad / conifer forest with a slow dolly (parallax) and plant labels,
 *            b2 Brachiosaurus walks in (each step shakes the ground), raises its neck to the treetops,
 *            b3 Stegosaurus arrives and swings its spiked tail (whoosh arcs),
 *            b4 Allosaurus steps out and roars; pterosaur / bird silhouettes scatter.
 * Inputs:    scene contract (spec §3.1); images brachiosaurus, stegosaurus, allosaurus (the flyers of b4 are drawn in code).
 *            Event times follow the narration of c05s02 (≈ 0.27 s per word, see content/narration/c05.json).
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic; earlier beats are drawn in their end state; idle loops keep the
 *            forest alive for any t (narration is longer than the animations).
 * Failure:   missing image -> engine placeholder.
 */
import * as L from './_lib.js';

const TAU = Math.PI * 2;

const DUR = [11, 12, 11, 11];
const BRACH_PPM = 46;
const BRACH_Y = 836;
// b2: Brachiosaurus walks in — a footfall every 0.6 s (the narration says "Rầm... rầm... rầm!" at 0.3/0.9/1.5 s)
const BR = { x0: -340, x1: 560, t0: 0.5, t1: 3.5, stride: 360 };
const BR_STEPS = L.contactTimes({ ...BR, ease: 'linear' });
const BR_CONTACTS = BR_STEPS.map((s) => s.at);
const LIFT = [6.3, 9.8];                           // "vươn lên ăn lá ngọn cây"
const BRACKET = [12.2, 13.2];                      // "cao bằng một tòa nhà bốn tầng"
const STEGO_TAIL = [5.3, 8.6];                     // "Nó vung cái đuôi… Vút!"
const ALLO = { x0: -520, x1: 770, t0: 4.0, t1: 8.0 };   // "Allosaurus… từ từ bước ra"
const ALLO_STRIDE = 8.5 * 82 * 0.46;
const ALLO_STEPS = L.contactTimes({ ...ALLO, ease: 'outQuad', stride: ALLO_STRIDE });
const ROAR_T = 8.7;                                // "Nó ngẩng đầu và gầm lên thật to!"

/** Hazy long-necks in the distance (always there: gives the forest scale and life). */
function farGiants(g, T, b) {
  const lift = 0.25 + 0.2 * Math.sin(T * 0.12);
  L.animal(g, 'brach', { x: 1480 - (T * 4) % 60, y: 800, ppm: 30, haze: 1, silhouette: 0.5, silhouetteColor: '#9fc0b2', t: T * 0.5, shadow: false, alpha: 0.85, head: { lift: b >= 1 ? 0.4 : lift }, tail: { amp: 0.03, hz: 0.2 } });
  L.animal(g, 'brach', { x: 330 + Math.sin(T * 0.03) * 20, y: 790, ppm: 22, facing: 'left', haze: 1, silhouette: 0.6, silhouetteColor: '#a6c4b8', t: T * 0.5 + 3, shadow: false, alpha: 0.75, head: { lift: 0.3 + 0.2 * Math.sin(T * 0.1 + 2) } });
}

function forest(g, b, t, sh, dolly = 0) {
  const ctx = g.ctx;
  const T = g.time;
  const cam = L.pan(T, { ax: 30, ay: 6, x: dolly });
  const env = L.envJurassic(g, cam, T);
  ctx.save();
  ctx.translate(sh.x, sh.y);
  env.sky();
  env.far();
  env.ground();
  env.mid();
  farGiants(g, T, b);
  env.midFront();
  return { cam, env, done() { env.near(T); ctx.restore(); } };
}

function atmosphere(g, T, k = 1) {
  L.beams(g, { x0: 1450, count: 7, angle: 1.95, len: 1250, alpha: 0.12 * k, color: '#fff2c0', t: T, width: 90, seed: 'jur-beams' });
  L.motes(g, T, { count: 90, color: '#e8f6c8', alpha: 0.5, wind: 10, y0: 160, y1: 900, seed: 'jur-motes', size: 2.6 });
  g.fx.fog(0.18, '#bfd6c4', { from: 0.5 });
}

const vols = (list, size, v0, v1) => list.map((at, i) => ({ at: at.at ?? at, name: 'thud', opts: { size, vol: v0 + (v1 - v0) * (i / Math.max(1, list.length - 1)) } }));

/** Generic small pterosaur silhouette (Jurassic flyers; NOT the Late-Cretaceous Pteranodon image, review m12).
 *  Pure drawing: body, long beak, thin tail and two bat-like wings that flap with `phase` (radians). */
function pteroSilhouette(ctx, x, y, size, phase, dir, color, alpha) {
  if (alpha <= 0) return;
  const flap = Math.sin(phase);                 // -1..1
  const wy = -0.55 * size * flap;               // wing-tip height
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha *= Math.min(1, alpha);
  ctx.fillStyle = color;
  // wings (far then near), both attached near the shoulder
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0.05 * size, -0.02 * size);
    ctx.quadraticCurveTo(0.1 * size, wy * 0.9 - 0.05 * size, 0.44 * size, wy + 0.04 * size * side);
    ctx.quadraticCurveTo(0.34 * size, wy * 0.35 + 0.1 * size, 0.2 * size, 0.07 * size);
    ctx.closePath();
    ctx.fill();
    ctx.translate(-0.04 * size, 0.01 * size);
  }
  ctx.translate(0.08 * size, -0.02 * size);
  // body, neck + long beak, short tail
  ctx.beginPath(); ctx.ellipse(0, 0.02 * size, 0.2 * size, 0.07 * size, -0.1, 0, TAU); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0.14 * size, -0.02 * size); ctx.lineTo(0.42 * size, -0.07 * size); ctx.lineTo(0.14 * size, 0.04 * size); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-0.16 * size, 0.0); ctx.lineTo(-0.4 * size, 0.06 * size); ctx.lineTo(-0.16 * size, 0.05 * size); ctx.closePath(); ctx.fill();
  ctx.restore();
}

export default {
  id: 'c05s02',
  explore: [
    { id: 'c05s02x1', from: 1, at: { x: 600, y: 500, r: 140 } },
    { id: 'c05s02x2', from: 2, at: { x: 1500, y: 680, r: 140 } },
    { id: 'c05s02x3', from: 3, at: { x: 800, y: 780, r: 130 } },
  ],
  images: { brach: 'c05/brachiosaurus', stego: 'c05/stegosaurus', allo: 'c05/allosaurus' },
  ambient: { name: 'wind', vol: 0.2 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Bấm vào khu rừng sương mù!', hotspot: { x: 960, y: 560 },
      sfx: [{ at: 0.3, name: 'chirp', opts: { vol: 0.25 } }, { at: 5.5, name: 'chirp', opts: { vol: 0.2, pitch: 0.8 } }, { at: 10.5, name: 'chirp', opts: { vol: 0.2, pitch: 1.2 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Bấm vào mặt đất đang rung!', hotspot: { x: 520, y: 880 },
      sfx: [...vols(BR_CONTACTS, 'big', 0.85, 0.7), { at: 6.4, name: 'whoosh', opts: { vol: 0.3, pitch: 0.7 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Bấm vào tấm xương trên lưng!', hotspot: { x: 1400, y: 700 },
      sfx: [{ at: 0.9, name: 'thud', opts: { size: 'small', vol: 0.5 } }, { at: 2.2, name: 'thud', opts: { size: 'small', vol: 0.5 } }, { at: 3.4, name: 'thud', opts: { size: 'small', vol: 0.4 } }, { at: 6.2, name: 'whoosh', opts: { vol: 0.7 } }, { at: 7.4, name: 'whoosh', opts: { vol: 0.8 } }, { at: 8.6, name: 'whoosh', opts: { vol: 0.9 } }, { at: 9.8, name: 'whoosh', opts: { vol: 0.8 } }, { at: 11.0, name: 'whoosh', opts: { vol: 0.7 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Bấm vào bụi cây rung rinh!', hotspot: { x: 330, y: 820 },
      sfx: [{ at: 0.4, name: 'rumble', opts: { dur: 3.5, vol: 0.45 } }, ...vols(ALLO_STEPS.slice(1), 'big', 0.45, 0.7), { at: ROAR_T, name: 'roar', opts: { size: 'big', vol: 0.9 } }, { at: ROAR_T + 0.6, name: 'screech', opts: { vol: 0.5 } }, { at: ROAR_T + 1.1, name: 'screech', opts: { vol: 0.4, pitch: 1.3 } }] },
  ],

  render(g, b, t) {
    const ctx = g.ctx;
    const T = g.time;

    // ================= intro =================
    if (b < 0) {
      const f = forest(g, -1, t, { x: 0, y: 0 });
      f.done();
      atmosphere(g, T);
      g.text.era('Kỷ Jura', g.p(t, 0.3, 1.5), { sub: 'khoảng 150 triệu năm trước' });
      return;
    }

    // ================= b1: forest =================
    if (b === 0) {
      const dolly = -70 * g.p(t, 0, 16, 'inOutSine');
      const zoom = 1 + 0.06 * g.p(t, 0, 16, 'inOutSine');
      ctx.save();
      ctx.translate(960, 540); ctx.scale(zoom, zoom); ctx.translate(-960, -540);
      const f = forest(g, 0, t, { x: 0, y: 0 }, dolly);
      f.done();
      ctx.restore();
      atmosphere(g, T, 1 + 0.35 * Math.sin(T * 0.5) + 0.5 * g.p(t, 14.2, 15.4) * (1 - g.p(t, 16.4, 18)));          // the forest "breathes"
      g.text.era('Kỷ Jura', g.p(t, 0, 1) * (1 - g.p(t, 7.5, 8.5)), { sub: 'khoảng 150 triệu năm trước' });
      const [cx, ch] = L.JUR_CYCADS[3];
      L.chip(g, 'Dương xỉ', 250, 770, { icon: '🌿', alpha: g.p(t, 3.6, 4.6), border: '#8fe08a' });
      L.chip(g, 'Cây tuế', cx, 800 - ch * 1.25, { icon: '🌴', alpha: g.p(t, 5.0, 6.0), border: '#8fe08a' });
      L.chip(g, 'Cây thông', 1650, 300, { icon: '🌲', alpha: g.p(t, 6.2, 7.2), border: '#8fe08a' });
      L.chip(g, 'Chưa có hoa, chưa có cỏ!', 960, 150, { alpha: g.p(t, 9.0, 10.0), border: '#ffb347', size: 34 });
      return;
    }

    // ================= b2..b4 =================
    // (Brachiosaurus is the base state of b3 / b4: the giant keeps browsing on the left)
    const inB2 = b === 1, inB3 = b === 2, inB4 = b === 3;
    const tb = inB2 ? t : 99;
    let sh = { x: 0, y: 0 };
    if (inB2) sh = L.shakeAt(g, t, BR_CONTACTS, 0.5, 9, 'brach');
    else if (inB4) {
      const rustle = g.p(t, 0.4, 1.2) * (1 - g.p(t, 3.2, 4.2));
      sh = { x: 2.2 * rustle * Math.sin(t * 31), y: 1.6 * rustle * Math.sin(t * 43) };
      const q = g.shake(t, ROAR_T + 0.1, 0.7, 14, 'roar');
      sh = { x: sh.x + q.x, y: sh.y + q.y };
    }
    const stegoOn = b >= 2;
    const alloOn = b >= 3;
    const alert = alloOn ? g.p(t, ROAR_T - 0.4, ROAR_T + 0.4) : 0;
    const f = forest(g, b, t, sh, -50 * g.p(tb, 0, 8));
    const ctxx = g.ctx;

    // --- Brachiosaurus
    {
      const ppm = BRACH_PPM, len = 22 * ppm;
      const run = inB2
        ? L.runPath(g, tb, { x0: BR.x0, x1: BR.x1, t0: BR.t0, t1: BR.t1, ease: 'linear', stride: BR.stride, fps: 10 })
        : { x: BR.x1, cycles: 0, moving: false, steps: [] };
      const x = inB2 ? run.x : BR.x1;
      const walking = inB2 && run.moving;
      const lift = inB2 ? -0.32 + 0.45 * g.p(tb, LIFT[0], LIFT[1], 'inOutSine') : (b === 2 ? 0.12 + 0.06 * Math.sin(T * 0.4) : 0.16 + 0.18 * alert);
      const pose = L.animal(g, 'brach', {
        x, y: BRACH_Y, length: len, facing: 'right', t: walking ? run.cycles : T,
        walk: walking ? { hz: 1, amp: 7 } : null,
        tail: { amp: walking ? 0.03 : 0.025, hz: walking ? 1 : 0.35 },
        head: { lift: walking ? -0.3 : lift + 0.03 * Math.sin(T * 1.1) },
        shadowScale: 0.8,
      });
      if (inB2) {
        L.puffs(g, BR_STEPS.map((s) => ({ at: s.at, x: s.x + 150, y: BRACH_Y + 6, size: 120 })), tb, '#cfd8b4');
        // leaves tumble from the crown when the giant munches
        if (tb > LIFT[1] + 0.2) {
          const k = tb - (LIFT[1] + 0.2);
          g.fx.particles({ seed: 'leaves', count: 40, t: k, origin: pose.mouth, originSpread: 40, speed: [10, 60], angle: [Math.PI * 0.2, Math.PI * 0.8], life: [2, 3.6], size: [3, 7], colors: ['#6fb04a', '#8fcf5a', '#4f8f3a'], gravity: 50, blend: 'source-over', loop: true, emitOver: 3, alpha: 0.9 });
        }
        // size bracket: ground → mouth
        const kd = g.p(tb, BRACKET[0], BRACKET[1]);
        if (kd > 0) {
          const bx = pose.mouth.x + 90;
          ctxx.save();
          ctxx.globalAlpha = kd;
          ctxx.strokeStyle = '#ffe2a8';
          ctxx.lineWidth = 3;
          ctxx.setLineDash([14, 8]);
          ctxx.beginPath(); ctxx.moveTo(bx, BRACH_Y); ctxx.lineTo(bx, pose.mouth.y); ctxx.stroke();
          ctxx.setLineDash([]);
          ctxx.beginPath(); ctxx.moveTo(bx - 14, BRACH_Y); ctxx.lineTo(bx + 14, BRACH_Y); ctxx.moveTo(bx - 14, pose.mouth.y); ctxx.lineTo(bx + 14, pose.mouth.y); ctxx.stroke();
          ctxx.restore();
          g.text.label('≈ 13 m', bx + 30, (BRACH_Y + pose.mouth.y) / 2 - 20, { size: 44, color: '#ffe2a8', alpha: kd, align: 'left', box: true });
          g.text.label('cao như nhà 4 tầng', bx + 30, (BRACH_Y + pose.mouth.y) / 2 + 36, { size: 32, color: '#fff3dc', alpha: kd, align: 'left' });
        }
        g.text.era('Brachiosaurus', g.p(tb, 3.6, 4.6) * (1 - g.p(tb, 11, 12)), { sub: 'cổ dài như cần cẩu' });
      }
    }

    // --- Stegosaurus (b3 and after)
    if (stegoOn) {
      const ppm = 80, len = 9 * ppm;
      const inB3b = b === 2;
      const stride = len * 0.4;
      const run = inB3b
        ? L.runPath(g, t, { x0: 2500, x1: 1500, t0: 0.3, t1: 4.4, ease: 'outQuad', stride, fps: 10 })
        : { x: 1500, cycles: 0, moving: false, steps: [] };
      const walking = inB3b && run.moving;
      const swing = inB3b ? g.p(t, STEGO_TAIL[0], STEGO_TAIL[1]) : 1;
      const tailHz = 0.8;
      const panic = alloOn ? g.p(t, ROAR_T, ROAR_T + 0.5) : 0;
      const amp = walking ? 0.05 : (0.05 + 0.2 * swing) * (1 + 0.5 * panic);
      const ts = inB3b ? t : T;
      const sx = run.x, sy = 872;
      L.animal(g, 'stego', {
        x: sx, y: sy, length: len, facing: 'left', t: walking ? run.cycles : g.stepped(ts, 12),
        walk: walking ? { hz: 1, amp: 6 } : null,
        tail: { amp: walking ? 0.05 : amp, hz: walking ? 1 : tailHz * (1 + 0.4 * panic) },
        head: { lift: 0.02 },
      });
      if (inB3b) L.puffs(g, run.steps.map((s) => ({ at: s.at, x: s.x, y: sy + 5, size: 70 })), t, '#cfd8b4');
      // whoosh crescents around the tail tip, timed with the swing
      if (!walking) {
        const ph = (inB3b ? Math.max(0, t - STEGO_TAIL[0]) : T) * tailHz * Math.PI * 2;
        const a = Math.max(0, Math.cos(ph - 0.2)) * swing;
        const cx = sx + len * 0.3, cy = sy - 190;
        ctxx.save();
        ctxx.globalCompositeOperation = 'lighter';
        ctxx.lineCap = 'round';
        for (let i = 0; i < 3; i++) {
          ctxx.strokeStyle = `rgba(255,244,214,${0.35 * a * (1 - i * 0.28)})`;
          ctxx.lineWidth = 14 - i * 4;
          ctxx.beginPath();
          ctxx.arc(cx, cy, len * 0.24 + i * 20, -0.55, 0.75, false);
          ctxx.stroke();
        }
        ctxx.restore();
      }
      if (inB3b) {
        g.text.era('Stegosaurus', g.p(t, 0.5, 1.5) * (1 - g.p(t, 8.5, 9.5)), { sub: 'tấm xương lớn trên lưng · đuôi đầy gai' });
        L.chip(g, 'đuôi gai nhọn!', sx + len * 0.3, sy - 410, { alpha: g.p(t, 6.0, 7.0), border: '#ff8a5c', size: 34 });
      }
    }

    // --- Allosaurus (b4)
    if (alloOn) {
      const ppm = 82, len = 8.5 * ppm;
      const run = L.runPath(g, t, { ...ALLO, ease: 'outQuad', stride: ALLO_STRIDE, fps: 10 });
      const walking = run.moving;
      const roarK = g.p(t, ROAR_T - 0.35, ROAR_T, 'outBack') * (1 - g.p(t, ROAR_T + 2.6, ROAR_T + 3.6));
      const here = t >= ALLO.t0 - 0.5;                    // steps out of the ferns only after the rustling
      const pose = here ? L.animal(g, 'allo', {
        x: run.x, y: 892, length: len, facing: 'right', t: walking ? run.cycles : g.stepped(T, 12),
        walk: walking ? { hz: 1, amp: 8 } : null,
        tail: { amp: walking ? 0.07 : 0.035, hz: walking ? 1 : 0.5 },
        head: walking ? { lift: 0.03 } : { lift: 0.06 + 0.9 * roarK, shake: roarK > 0.5 ? 0.5 : 0, hz: 10 },
      }) : null;
      if (here) L.puffs(g, run.steps.map((s) => ({ at: s.at, x: s.x - 30, y: 898, size: 80 })), t, '#cfd8b4');
      // roar rings + breath at the mouth
      if (pose && t > ROAR_T) {
        const k = t - ROAR_T;
        for (let i = 0; i < 3; i++) g.fx.shockwave(pose.mouth.x, pose.mouth.y, g.p(k - i * 0.3, 0, 1.6, 'linear'), 420, '#fff2d0', 18);
        g.fx.particles({ seed: 'roar-breath', count: 70, t: k, origin: pose.mouth, speed: [100, 340], angle: [-0.6, 0.15], life: [0.6, 1.4], size: [3, 9], colors: ['rgba(255,248,230,0.5)', 'rgba(230,240,225,0.4)'], blend: 'source-over', emitOver: 1.8, drag: 1.5 });
      }
      // before it appears: the ferns on the left rustle and leaves fly
      if (t < ALLO.t0 + 1.2) {
        g.fx.particles({ seed: 'rustle', count: 60, t, origin: { x: 150, y: 820 }, originSpread: 120, speed: [30, 140], angle: [-Math.PI * 0.9, -Math.PI * 0.1], life: [0.8, 1.8], size: [3, 7], colors: ['#6fb04a', '#8fcf5a', '#4f8f3a'], gravity: 80, blend: 'source-over', loop: true, emitOver: 1.6, alpha: 0.9 * (1 - g.p(t, 3.4, 4.6)) });
      }
      g.text.era('Allosaurus', g.p(t, 4.4, 5.4) * (1 - g.p(t, 12, 13)), { sub: 'thợ săn của kỷ Jura' });
    }

    f.done();

    // --- b4: birds and pterosaurs scatter from the tree tops
    if (alloOn && t > ROAR_T + 0.2) {
      const k = t - ROAR_T - 0.2;
      const r = g.rng('scatter');
      for (let i = 0; i < 8; i++) {
        const dir = r() < 0.5 ? -1 : 1;
        const sc = 90 + r() * 140;
        const a = -Math.PI * (0.15 + 0.55 * r());
        const v = 260 + r() * 520;
        const d = (1 - Math.exp(-1.2 * Math.max(0, k - i * 0.08))) / 1.2;
        const x = 700 + r() * 700 + Math.cos(a) * v * d * dir * 1.4;
        const y = 330 + r() * 120 + Math.sin(a) * v * d * 0.9 - Math.max(0, k - i * 0.08) * 10;
        pteroSilhouette(g.ctx, x, y, sc * 0.62, k * (1.5 + r() * 0.4) * TAU + i, dir, '#10161a', 1 - g.p(k, 6, 9));
      }
      L.fleeingBirds(g, k, { ox: 960, oy: 420, count: 18, seed: 'jur-birds', size: 15, spread: 1700, up: 600, color: '#10161a' });
      L.chip(g, 'Những con vật có cánh kia là ai nhỉ?', 960, 190, { alpha: g.p(t, ROAR_T + 7.2, ROAR_T + 8.2), border: '#9fe0ff', size: 36 });
    }
    atmosphere(g, T);
    if (b === 3) g.fx.vignette(0.35 * g.p(t, ROAR_T - 0.2, ROAR_T + 0.2) * (1 - g.p(t, ROAR_T + 2, ROAR_T + 3)));
  },
};
