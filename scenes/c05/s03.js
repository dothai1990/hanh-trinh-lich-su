/**
 * scenes/c05/s03.js — c05s03 "Bầu trời và biển cả" (suốt thời đại khủng long).
 *
 * Role:      b1 Pteranodons glide over a sunlit sea (flying reptiles, NOT dinosaurs),
 *            b2 we dive: waterline sweeps up, light shafts + bubbles, Ichthyosaurus school (with calf),
 *            b3 Elasmosaurus (long neck) paddles past,
 *            b4 Mosasaurus lunges at a fish shoal (splash, shoal scatters, no gore).
 * Inputs:    scene contract (spec §3.1); images pteranodon, ichthyosaurus, elasmosaurus, mosasaurus.
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic; shoal tables are precomputed in init (seeded); sea creatures use
 *            stepped time (stop-motion) for tails/necks; loops keep running for any t.
 * Failure:   missing image -> engine placeholder.
 */
import * as L from './_lib.js';

const HORIZON = 640;
const PPM = 85;                                    // underwater metres → px (mid depth)
const DUR = [11, 12, 11, 12];
const SKY = L.SKY.seaDay;
const wrapX = (x0, v, T, span = 3300, off = 700) => ((((x0 + v * T) % span) + span) % span) - off;

/** Everything above the water line. */
function aboveWater(g, T, b, t) {
  const ctx = g.ctx;
  const cam = L.pan(T, { ax: 22, ay: 5 });
  L.drawSky(g, SKY, { horizon: HORIZON + 20 });
  L.sun(g, 1330, 250, 56, SKY, 1);
  L.clouds(g, T, { y0: 90, y1: 440, count: 9, color: '#ffffff', alpha: 0.5, speed: 8, size: 1.15, seed: 'sea-clouds' });
  // distant coast + haze
  const coast = L.bake(g, 'sea-coast', 480, 220, (c) => {
    L.ridge(c, 'sea-coast', { base: 668, amp: 70, color: '#5d8fa8', fade: '#9cc7d6', freq: 0.5, bottom: 700 });
    L.ridge(c, 'sea-coast2', { base: 664, amp: 40, color: '#7aa8bb', fade: '#b6d6e0', freq: 1.0, bottom: 700 });
  });
  L.put(g, coast, cam, 0.15);
  L.seaSurface(g, T, { horizon: HORIZON, pal: SKY, sunX: 1330 });

  // ---- the flyers
  const hero = [
    { x0: 700, v: 56, y: 330, ppm: 98, ph: 0, face: 'right', flap: 0.5 },
    { x0: 1900, v: 44, y: 190, ppm: 62, ph: 1.7, face: 'right', flap: 0.62 },
    { x0: 2600, v: -38, y: 440, ppm: 44, ph: 3.1, face: 'left', flap: 0.7 },
    { x0: 1300, v: 30, y: 520, ppm: 26, ph: 4.2, face: 'right', flap: 0.8, haze: 1 },
    { x0: 400, v: 26, y: 380, ppm: 24, ph: 2.3, face: 'right', flap: 0.85, haze: 1 },
  ];
  const poses = hero.map((h, i) => {
    const x = wrapX(h.x0, h.v, T, 3300);
    const y = h.y + 18 * Math.sin(T * 0.45 + h.ph) * (h.ppm / 80);
    return L.animal(g, 'pter', {
      x, y, ppm: h.ppm, facing: h.face, t: g.stepped(T, 12) + h.ph, flap: { hz: h.flap }, bob: { amp: 6, hz: 0.3 },
      head: { lift: 0.04 * Math.sin(T * 0.7 + h.ph) }, haze: h.haze || 0, shadow: false,
    });
  });
  // glints on the sea below the nearest flyer (its shadow-like reflection)
  const pA = poses[0];
  ctx.save();
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = '#04283f';
  ctx.beginPath();
  ctx.ellipse(pA.x, 790, pA.w * 0.28, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  g.fx.fog(0.1, '#e8f6fa', { from: 0.55 });
  return { poses, hero };
}

/** Underwater world (draws background → creatures are placed by the caller via hooks). */
function seaFloor(g, T, S) {
  const ctx = g.ctx;
  const cam = L.pan(T, { ax: 26, ay: 6 });
  L.underwater(g, T, {});
  L.shafts(g, T, { count: 9, alpha: 0.17, x0: 200, x1: 1750 });
  // far reef silhouette + haze (depth)
  const bed = L.seabedLayer(g);
  ctx.save();
  L.put(g, bed, cam, 0.6);
  ctx.restore();
  g.fx.fog(0.32, '#0b5a86', { from: 0.35 });
  return cam;
}

function underForeground(g, T, cam) {
  const ctx = g.ctx;
  ctx.save();
  ctx.translate(cam.x * 1.3, cam.y * 1.3);
  [[60, 1090, 300, '#1f6a45'], [210, 1100, 220, '#2b8656'], [1730, 1095, 330, '#1f6a45'], [1860, 1100, 250, '#2b8656'], [1560, 1100, 190, '#2b8656']].forEach(([x, y, h, c], i) => L.kelp(ctx, x, y, h, T, c, i * 1.9));
  ctx.restore();
  L.motes(g, T, { count: 70, color: '#bff0ff', alpha: 0.35, wind: 8, y0: 80, y1: 1000, seed: 'sea-snow', size: 2.2 });
  L.bubbles(g, T, { count: 50, seed: 'bub-a', alpha: 0.5 });
}

/** One Ichthyosaurus of the school. */
function ichthy(g, T, o) {
  const dir = o.dir ?? 1;
  const x = wrapX(o.x0, o.v * dir, T, 3000, 500);
  const y = o.y + 38 * Math.sin(T * 0.42 + o.ph);
  return L.animal(g, 'ichthyo', {
    x, y, ppm: o.ppm ?? PPM, facing: dir > 0 ? 'right' : 'left', t: g.stepped(T * 1.2 + o.ph, 12),
    tail: { amp: 0.11, hz: 1.4 }, head: { lift: 0.02 * Math.sin(T) }, shadow: false, haze: o.haze || 0,
    alpha: o.alpha ?? 1, length: o.len,
  });
}

export default {
  id: 'c05s03',
  explore: [
    { id: 'c05s03x1', from: 0, to: 0, at: { x: 600, y: 280, r: 150 } },
    { id: 'c05s03x2', from: 1, to: 1, at: { x: 560, y: 350, r: 130 } },
    { id: 'c05s03x2', from: 2, to: 2, at: { x: 150, y: 430, r: 140 } },
    { id: 'c05s03x3', from: 3, at: { x: 1420, y: 540, r: 160 } },
  ],
  images: { pter: 'c05/pteranodon', ichthyo: 'c05/ichthyosaurus', elasmo: 'c05/elasmosaurus', mosa: 'c05/mosasaurus' },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Bấm lên bầu trời!', hotspot: { x: 960, y: 330 },
      sfx: [{ at: 0.6, name: 'wind', opts: { dur: 10, vol: 0.2 } }, { at: 3.2, name: 'screech', opts: { vol: 0.55 } }, { at: 8.2, name: 'screech', opts: { vol: 0.4, pitch: 1.2 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Bấm để lặn xuống biển!', hotspot: { x: 960, y: 720 },
      sfx: [{ at: 0.4, name: 'splash', opts: { vol: 0.7 } }, { at: 1.0, name: 'water', opts: { dur: 14, vol: 0.4 } }, { at: 9.2, name: 'chirp', opts: { vol: 0.2, pitch: 2 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Bấm vào bóng dài đang lướt qua!', hotspot: { x: 1700, y: 420 },
      sfx: [{ at: 0.2, name: 'water', opts: { dur: 12, vol: 0.35 } }, { at: 2.2, name: 'whoosh', opts: { vol: 0.35, pitch: 0.6 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Bấm vào đàn cá nhỏ!', hotspot: { x: 700, y: 540 },
      sfx: [{ at: 0.2, name: 'water', opts: { dur: 14, vol: 0.35 } }, { at: 4.9, name: 'whoosh', opts: { vol: 0.7, pitch: 0.7 } }, { at: 5.95, name: 'splash', opts: { vol: 0.9 } }, { at: 6.0, name: 'impact', opts: { vol: 0.4 } }] },
  ],

  init(S, g) {
    S.shoal = L.makeShoal('c05s03-shoal', 46, 700, 560, 150);
    S.shoalFar = L.makeShoal('c05s03-shoal2', 26, 1480, 330, 120);
  },

  render(g, b, t, S) {
    const ctx = g.ctx;
    const T = g.time;

    // ======== intro + b1: above the sea ========
    if (b <= 0) {
      const { poses } = aboveWater(g, T, b, t);
      g.text.era(b < 0 || t < 2.6 ? 'Bầu trời và biển cả' : 'Pteranodon', b < 0 ? g.p(t, 0.3, 1.4) : (t < 2.6 ? 1 - g.p(t, 2.0, 2.6) : g.p(t, 2.8, 3.8) * (1 - g.p(t, 9.5, 10.5))), { sub: b < 0 || t < 2.6 ? 'khủng long không chỉ sống trên đất liền' : 'bò sát biết bay' });
      if (b === 0) {
        const p0 = poses[0];
        L.chip(g, 'sải cánh ~6 m', p0.x, p0.y + 210, { alpha: g.p(t, 4.4, 5.4), border: '#9fe0ff', size: 32 });
        L.chip(g, 'Bò sát biết bay', 960, 200, { icon: '🦎', alpha: g.p(t, 8.0, 9.0), border: '#9fe08a' });
        L.chip(g, 'KHÔNG phải khủng long!', 960, 275, { icon: '✗', alpha: g.p(t, 10.6, 11.6), border: '#ff7a6a', color: '#ffd9d2' });
      }
      return;
    }

    // ======== b2: dive (then the school) ========
    const inB2 = b === 1;
    const dive = inB2 ? g.p(t, 0.3, 3.2, 'inOutCubic') : 1;
    const cam = seaFloor(g, T, S);

    // fish far in the background (always there below the surface)
    L.drawShoal(g, S.shoalFar, T, -1, { x: 0, y: 0 }, { dir: 1, colors: ['#bfe9ff', '#8fd2ff', '#e8f6ff'] });

    // Ichthyosaurus school
    if (b >= 1) {
      const fade = inB2 ? g.p(t, 7.0, 9.0) : (b === 2 ? 0.8 : 0.55);
      const far = b >= 2;
      const school = [
        { x0: 300, y: 400, v: 150, ph: 0.0, ppm: far ? 50 : 170 },
        { x0: 900, y: 560, v: 165, ph: 1.4, ppm: far ? 44 : 130 },
        { x0: 1500, y: 340, v: 140, ph: 2.6, ppm: far ? 38 : 105 },
      ];
      school.forEach((o) => ichthy(g, T, { ...o, dir: 1, alpha: fade, haze: far ? 1 : 0 }));
      // calf swims close to the first adult
      if (inB2) {
        const m = school[0];
        const x = wrapX(m.x0, m.v, T, 3000, 500);
        const calf = L.animal(g, 'ichthyo', { x: x - 150, y: m.y + 120 + 26 * Math.sin(T * 0.5 + 2), ppm: 56, facing: 'right', t: g.stepped(T * 1.3 + 1, 12), tail: { amp: 0.14, hz: 1.6 }, shadow: false, alpha: g.p(t, 13.4, 14.4) });
        L.chip(g, 'Đẻ con ngay trong nước!', calf.x, calf.y + 90, { alpha: g.p(t, 14.6, 15.6) * (1 - g.p(t, 18.4, 19.4)), border: '#ffb3d1', size: 32 });
      }
    }

    // ======== b3: Elasmosaurus (leaves quickly when the Mosasaurus appears in b4) ========
    let elaPose = null;
    if (b >= 2) {
      const SPEED = 200, X0 = 2450;
      const tt = b === 2 ? Math.max(0, t - 0.2) : DUR[2] + t;
      const ex = X0 - SPEED * tt - (b === 3 ? 500 * t * t : 0);
      const bobY = 420 + 24 * Math.sin(T * 0.5);
      if (ex > -1100) {
        elaPose = L.animal(g, 'elasmo', {
          x: ex, y: bobY, ppm: PPM, facing: 'left', t: g.stepped(T, 12),
          tail: { amp: 0.06, hz: 0.9 }, head: { lift: 0.1 * Math.sin(T * 0.8), shake: 0 }, shadow: false,
          alpha: b === 3 ? 1 - g.p(t, 0, 2.5) : 1,
        });
      }
    }

    // ======== b4: Mosasaurus lunge ========
    if (b === 3) {
      const THREAT = { x: 650, y: 560 };
      const strike = 6.0;
      const scatter = t - strike;
      // calm shoal circles until the strike, then dashes away in all directions
      L.drawShoal(g, S.shoal, T, scatter, THREAT, { dir: -1, colors: ['#ffd27a', '#ffb347', '#fff1c0'] });
      // mosasaurus: stalks in from the right, then a fast lunge
      const prowl = g.p(t, 0.5, 4.8, 'inOutSine');
      const lunge = g.p(t, 4.9, strike, 'inExpo');
      const settle = g.p(t, strike, strike + 3.2, 'outCubic');
      let mx = L.W + 700;
      mx = 2650 - 1050 * prowl;                    // appears at the right edge
      mx -= 700 * lunge;                           // dash toward the shoal
      mx += 520 * settle;                          // glides back after the strike
      const my = 540 + 20 * Math.sin(T * 0.6) - 30 * lunge;
      const sh = g.shake(t, strike, 0.7, 10, 'mosa');
      ctx.save();
      ctx.translate(sh.x, sh.y);
      const m = L.animal(g, 'mosa', {
        x: mx, y: my, ppm: PPM, facing: 'left', t: g.stepped(T * (1 + 1.4 * lunge), 12),
        tail: { amp: 0.1 + 0.08 * lunge, hz: 1.2 + 1.4 * lunge }, head: { lift: 0.22 * g.p(t, 5.0, strike) * (1 - settle) }, shadow: false,
      });
      ctx.restore();
      // splash: ring + bubble burst + foam sparks at the shoal
      if (t > strike) {
        const k = t - strike;
        g.fx.shockwave(THREAT.x, THREAT.y, g.p(k, 0, 1.8, 'linear'), 520, '#d8f6ff', 26);
        g.fx.particles({ seed: 'foam', count: 120, t: k, origin: THREAT, originSpread: 40, speed: [100, 520], angle: [Math.PI, Math.PI * 2], life: [0.8, 1.8], size: [3, 8], colors: ['#ffffff', '#cfefff'], gravity: -60, drag: 1.4, blend: 'lighter', fade: 'out', shape: 'glow', alpha: 0.7 });
        L.bubbles(g, T, { count: 0, burst: { x: THREAT.x, y: THREAT.y, t: k, count: 70, seed: 'mosa' } });
        g.fx.flash(0.22 * (1 - g.p(k, 0, 0.35)), '#ffffff');
      }
      g.text.era('Mosasaurus', g.p(t, 1.6, 2.6) * (1 - g.p(t, 10, 11)), { sub: 'thằn lằn biển khổng lồ · dài ~12 m' });
      L.chip(g, 'Không phải khủng long!', 960, 262, { icon: '✗', alpha: g.p(t, 12.0, 13.0) * (1 - g.p(t, 16.4, 17.0)), border: '#ff7a6a', color: '#ffd9d2' });
      L.chip(g, 'Khủng long thật sự ở trên đất liền…', 960, 190, { alpha: g.p(t, 17.1, 18.1), border: '#ffb347', size: 34 });
      void m;
    }

    underForeground(g, T, cam);

    // ======== labels for b2 / b3 ========
    if (b === 1) {
      g.text.era('Lặn xuống biển', g.p(t, 0.5, 1.5) * (1 - g.p(t, 7.5, 8.5)), { sub: 'nắng xuyên xuống nước thành những dải sáng' });
      L.chip(g, 'Ichthyosaurus · thân thon như cá heo', 960, 190, { alpha: g.p(t, 9.0, 10.0), border: '#9fe0ff', size: 34 });
      L.chip(g, 'Cũng không phải khủng long', 960, 252, { icon: '✗', alpha: g.p(t, 18.2, 19.2), border: '#ff7a6a', color: '#ffd9d2', size: 30 });
    }
    if (b === 2) {
      g.text.era('Elasmosaurus', g.p(t, 2.3, 3.3) * (1 - g.p(t, 10, 11)), { sub: 'bò sát biển · cổ dài ~7 m' });
      if (elaPose) L.chip(g, 'bốn chân chèo như mái chèo', elaPose.x + elaPose.w * 0.2, elaPose.y + elaPose.h * 0.6, { alpha: g.p(t, 7.4, 8.4) * (1 - g.p(t, 12.4, 13.4)), border: '#9fe0ff', size: 30 });
    }

    // ======== above-water scene leaving through the top during the dive ========
    if (inB2 && dive < 1) {
      const waterY = L.H * (1 - dive) - 40 * dive;
      ctx.save();
      ctx.beginPath();
      ctx.rect(-300, -400, L.W + 600, 400 + Math.max(0, waterY));
      ctx.clip();
      ctx.translate(0, waterY - L.H);
      aboveWater(g, T, 0, 11);
      ctx.restore();
      // foam line + bubbles streaming past the camera
      const a = Math.min(1, waterY / 200);
      ctx.save();
      ctx.globalAlpha = 0.9 * a;
      const gr = ctx.createLinearGradient(0, waterY - 14, 0, waterY + 80);
      gr.addColorStop(0, 'rgba(255,255,255,0.95)');
      gr.addColorStop(0.3, 'rgba(190,240,255,0.55)');
      gr.addColorStop(1, 'rgba(120,210,240,0)');
      ctx.fillStyle = gr;
      ctx.fillRect(-300, waterY - 14, L.W + 600, 94);
      ctx.restore();
      L.bubbles(g, T, { count: 0, burst: { x: 960, y: Math.max(40, waterY), t: t, count: 90, seed: 'dive' } });
    }
  },
};
