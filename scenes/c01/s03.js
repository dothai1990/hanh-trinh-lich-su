/**
 * scenes/c01/s03.js — "Ngôi sao đầu tiên" (c01s03).
 *
 * Role:      scene module (spec §3.1). b1 gravity swirls and thickens the gas · b2 a clump
 *            collapses, its heart glows red -> orange · b3 IGNITION: fusion switches on, a blue-white
 *            star flares (flash, bloom, shockwave, short shake, rays, lens flare) with a small
 *            "hydrogen -> helium + light" inset and the "Em có biết không?" card · b4 cosmic dawn:
 *            stars switch on one after another across the sky.
 * Inputs:    render(g, b, t, S) per spec §3.1 (b = -1 intro; t may exceed duration — phases clamp,
 *            swirl/twinkle/rays keep running).
 * Outputs:   draws one 1920×1080 frame on g.ctx.
 * Invariants: pure/deterministic; gas wisps and sky stars come from init tables (g.rng);
 *            the star sits at STAR = (800, 520) in every beat so the story stays composed.
 * Failure:   none expected; `?check=c01s03` must pass with no warnings.
 */
import { TAU, rgba, soft, glowAt, heatColor, heatQ, backdrop, withDrift, arrow, blazingStar, makeGas, gasSwirl } from './_lib.js';

const STAR = { x: 800, y: 520 };
const T_IGN = 2.8;
const ERA = '100–200 triệu năm sau Vụ Nổ Lớn';

function build(S, g) {
  const r = g.rng('c01s03');
  S.gas = makeGas(g, 'c01s03', 900);
  S.motes = Array.from({ length: 260 }, () => ({ a: r() * TAU, d: Math.pow(r(), 0.7), ph: r() * TAU, s: 1 + r() * 1.8, f: 0.3 + r() * 1.2 }));
  // b4: first star + sky stars; ignition time grows with distance from the first star (a dawn front)
  const sky = [];
  for (let i = 0; i < 78; i++) {
    const x = 60 + r() * 1800, y = 50 + r() * 900;
    const d = Math.hypot(x - STAR.x, y - STAR.y) / 1300;
    sky.push({ x, y, t0: 0.5 + 8.6 * Math.pow(Math.min(1, d), 0.85) + r() * 1.3, s: 3 + r() * 5.5, c: ['#bcd8ff', '#9fd0ff', '#e4efff', '#c8b8ff', '#ffe9d0'][Math.floor(r() * 5)], ph: r() * TAU });
  }
  S.sky = sky;
  S.tiny = Array.from({ length: 520 }, () => {
    const x = r() * 1920, y = r() * 1080;
    const d = Math.hypot(x - STAR.x, y - STAR.y) / 1400;
    return { x, y, t0: 0.3 + 9 * Math.min(1, d) + r() * 1.6, s: 0.8 + r() * 1.4, ph: r() * TAU, f: 0.5 + r() * 2 };
  });
}

function gasBackdrop(g, t, lit = 0) {
  backdrop(g, t, {
    seed: 's03-bg', c0: '#02020a', c1: '#07071c', stars: 0,
    neb: [{ seed: 's03-n1', colors: ['#03030c', '#141a52', '#2a3a9a'], a: 0.55, density: 0.62, spin: 0.004, x: 800, y: 540 },
      { seed: 's03-n2', colors: ['#040208', '#2a1450', '#6a3a9a', '#b86aa8'], a: 0.38, density: 0.55, spin: -0.005, x: 1100, y: 500 },
      ...(lit > 0 ? [{ seed: 's03-lit', colors: ['#03040c', '#0e2a6a', '#3a7ad8', '#bfe0ff'], a: 0.55 * lit, density: 0.6, spin: 0.006, x: 800, y: 520 }] : [])],
  });
}

function motes(g, S, t, cx, cy, R, collapse, alpha) {
  const ctx = g.ctx;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = '#cfd8ff';
  const shrink = 1 - 0.65 * collapse;
  for (const m of S.motes) {
    const ang = m.a + (0.5 / (0.3 + m.d * shrink)) * t * 0.5;
    const rr = m.d * R * shrink * 1.15;
    ctx.globalAlpha = alpha * (0.2 + 0.4 * (0.5 + 0.5 * Math.sin(t * m.f + m.ph)));
    ctx.fillRect(cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr * 0.62, m.s, m.s);
  }
  ctx.restore();
}

function coreBall(g, x, y, r, heat, flick = 0) {
  const ctx = g.ctx;
  const hc = heatQ(g, heat);
  glowAt(g, x, y, r * 5, hc, 0.4 + 0.2 * flick);
  glowAt(g, x, y, r * 2.4, hc, 0.7);
  ctx.save();
  const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, heatColor(g, Math.min(1, heat + 0.22)));
  gr.addColorStop(0.7, heatColor(g, heat));
  gr.addColorStop(1, heatColor(g, Math.max(0, heat - 0.2)));
  ctx.fillStyle = gr;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function fusionInset(g, t, x, y, a) {
  if (a <= 0) return;
  const ctx = g.ctx;
  const w = 470, h = 290;
  ctx.save();
  ctx.globalAlpha = Math.min(1, a);
  ctx.fillStyle = 'rgba(8,10,28,0.74)';
  ctx.strokeStyle = 'rgba(159,208,255,0.6)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 22); ctx.fill(); ctx.stroke();
  ctx.restore();
  const cx = x + w / 2, cy = y + 140;
  const u = (((t * 0.28) % 1) + 1) % 1;
  const conv = g.p(u, 0.05, 0.55, 'inOutCubic');
  const starts = [[-170, -80], [170, -70], [-160, 85], [175, 80]];
  const types = [0, 0, 0, 0];
  if (u < 0.58) {
    starts.forEach(([dx, dy], i) => {
      const px = cx + dx * (1 - conv), py = cy + dy * (1 - conv);
      glowAt(g, px, py, 40, '#ff7a5a', 0.5 * a);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = '#e8452e';
      ctx.beginPath(); ctx.arc(px, py, 16, 0, TAU); ctx.fill();
      ctx.restore();
    });
  } else {
    const k = (u - 0.58) / 0.42;
    glowAt(g, cx, cy, 130 * (1 - k * 0.6) + 40, '#ffffff', 0.9 * (1 - k) * a);
    [[-10, -9, '#e8452e'], [10, -8, '#6f8fd6'], [-9, 10, '#6f8fd6'], [11, 9, '#e8452e']].forEach(([dx, dy, c]) => {
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 15, 0, TAU); ctx.fill(); ctx.restore();
    });
    // light flies out
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * TAU + 0.3;
      const d = 40 + 130 * k;
      glowAt(g, cx + Math.cos(ang) * d, cy + Math.sin(ang) * d * 0.7, 14, '#fff0c0', (1 - k) * 0.9 * a);
    }
  }
  g.text.label('Hydro + hydro → heli + ánh sáng', cx, y + 252, { size: 26, color: '#e8f2ff', alpha: a });
  g.text.label('Phản ứng nhiệt hạch', cx, y + 34, { size: 32, color: '#9fd0ff', alpha: a });
}

export default {
  id: 'c01s03',
  explore: [
    { id: 'c01s03x1', from: 2, to: 2, at: { x: 1480, y: 340, r: 140 } },
    { id: 'c01s03x2', from: 2, to: 2, at: { x: 305, y: 735, r: 150 } },
    { id: 'c01s03x1', from: 3, at: { x: 800, y: 520, r: 150 } },
    { id: 'c01s03x3', from: 3, at: { x: 1450, y: 330, r: 150 } },
  ],
  images: {},
  ambient: { name: 'hum', vol: 0.15 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: 11, hint: 'Bấm để lực hấp dẫn làm việc', hotspot: { x: 800, y: 540 },
      sfx: [{ at: 0.3, name: 'whoosh', opts: { vol: 0.3 } }] },
    { id: 'b2', duration: 11, hint: 'Bấm vào trái tim đang nóng lên', hotspot: { x: 800, y: 520 },
      sfx: [{ at: 0.3, name: 'rumble', opts: { dur: 7, vol: 0.35 } }] },
    { id: 'b3', duration: 11, hint: 'Bấm để thổi bùng ngôi sao!', hotspot: { x: 800, y: 520 },
      sfx: [{ at: T_IGN, name: 'pop', opts: { vol: 0.9 } }, { at: T_IGN + 0.05, name: 'boom', opts: { vol: 0.55, pitch: 1.4 } }, { at: T_IGN + 0.4, name: 'chime', opts: { vol: 0.5 } }] },
    { id: 'b4', duration: 11, hint: 'Bấm để bình minh vũ trụ đến', hotspot: { x: 800, y: 520 },
      sfx: [0.8, 2.0, 3.1, 4.2, 5.3, 6.4, 7.6, 8.8].map((at, i) => ({ at, name: 'sparkle', opts: { vol: 0.28, pitch: 0.85 + (i % 4) * 0.15 } })) },
  ],

  init(S, g) { build(S, g); },

  render(g, b, t, S) {
    const ctx = g.ctx;
    const { x: SX, y: SY } = STAR;

    // ====================== intro + b1: gas swirls and thickens ======================
    if (b <= 0) {
      const cl = b < 0 ? 0 : 0.5 * g.p(t, 0, 11, 'inOutSine');
      withDrift(g, g.time, 'c01s03-a', 0.03, () => {
        gasBackdrop(g, g.time);
        gasSwirl(g, S.gas, { cx: SX, cy: SY, R: 640, t: g.time, collapse: cl, alpha: 1 });
        motes(g, S, g.time, SX, SY, 640, cl, 0.8);
      });
      glowAt(g, SX, SY, 120 + 120 * cl, '#9a8cff', 0.12 + 0.2 * cl);
      if (b < 0) { g.text.era(ERA, g.p(t, 0.4, 1.6), { sub: 'Ngôi sao đầu tiên' }); return; }
      g.text.era(ERA, g.p(t, 0, 0.8) * (1 - g.p(t, 5, 6)), { sub: 'Ngôi sao đầu tiên' });
      const aa = g.p(t, 2.2, 3.4);
      if (aa > 0) {
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU + g.time * 0.05;
          arrow(g, SX + Math.cos(a) * 560, SY + Math.sin(a) * 350, SX + Math.cos(a) * 430, SY + Math.sin(a) * 268, { color: '#d8ccff', alpha: 0.7 * aa, w: 5, head: 22 });
        }
        g.text.label('Lực hấp dẫn kéo khí lại gần', 1330, 190, { size: 46, color: '#efe8ff', alpha: aa, box: true });
      }
      g.text.label('Khí hydro và heli đặc dần...', 1350, 760, { size: 40, color: '#cfd8ff', alpha: g.p(t, 6, 7), box: true });
      return;
    }

    // ====================== b2: collapse, the heart glows red -> orange ======================
    if (b === 1) {
      const pr = g.p(t, 0, 10, 'inOutSine');
      const cl = 0.5 + 0.45 * pr;
      const heat = 0.14 + 0.5 * pr;
      withDrift(g, g.time, 'c01s03-a', 0.03, () => {
        gasBackdrop(g, g.time);
        gasSwirl(g, S.gas, { cx: SX, cy: SY, R: 640, t: g.time, collapse: cl, alpha: 1, heat: Math.min(1, pr * 1.2) });
        motes(g, S, g.time, SX, SY, 640, cl, 0.8);
      });
      const r = 78 - 40 * pr + 3 * Math.sin(g.time * 3);
      coreBall(g, SX, SY, r, heat, 0.5 + 0.5 * Math.sin(g.time * 5));
      // thermometer of the heart
      const x = 1700, y0 = 250, y1 = 760, a = g.p(t, 1, 2);
      ctx.save();
      ctx.globalAlpha = a;
      const gr = ctx.createLinearGradient(0, y0, 0, y1);
      for (let i = 0; i <= 4; i++) gr.addColorStop(i / 4, heatColor(g, 0.75 - i * 0.15));
      ctx.fillStyle = 'rgba(6,8,20,0.6)'; ctx.fillRect(x - 26, y0 - 14, 52, y1 - y0 + 28);
      ctx.fillStyle = gr; ctx.fillRect(x - 14, y0, 28, y1 - y0);
      const my = y1 - (heat - 0.14) / 0.5 * (y1 - y0) * 0.95 - 10;
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x - 24, my); ctx.lineTo(x - 42, my - 12); ctx.lineTo(x - 42, my + 12); ctx.closePath(); ctx.fill();
      ctx.restore();
      g.text.label('NÓNG', x, y0 - 40, { size: 28, color: '#ffe0a0', alpha: a });
      g.text.label('ẤM', x, y1 + 42, { size: 28, color: '#ff9a7a', alpha: a });
      g.text.label('Càng nén, trái tim càng nóng', 1250, 170, { size: 48, color: '#ffe9d0', alpha: g.p(t, 0.6, 1.8), box: true });
      g.text.label(heat < 0.28 ? 'hồng' : heat < 0.46 ? 'đỏ rực' : 'cam sáng', SX + 190, SY - 140, { size: 44, color: heatColor(g, Math.min(1, heat + 0.3)), alpha: g.p(t, 2, 3), line: { x: SX + 40, y: SY - 40 } });
      return;
    }

    // ====================== b3: IGNITION ======================
    if (b === 2) {
      const sh = g.shake(t, T_IGN, 0.6, 14, 'c01s03-ign');
      const lit = g.p(t, T_IGN, T_IGN + 3);
      const clear = g.p(t, T_IGN, T_IGN + 5, 'outCubic');
      g.camera({ x: 960 - sh.x, y: 540 - sh.y }, () => {
        gasBackdrop(g, g.time, lit);
        gasSwirl(g, S.gas, { cx: SX, cy: SY, R: 640 + 500 * clear, t: g.time, collapse: 0.95 - 0.6 * clear, alpha: 1 - 0.25 * clear, heat: 1 - clear });
        motes(g, S, g.time, SX, SY, 640, 0.95 - 0.5 * clear, 0.7);
        if (t < T_IGN) {
          const k = g.p(t, 0, T_IGN, 'inCubic');
          const flick = Math.sin(t * 22) * 0.5 + 0.5;
          coreBall(g, SX, SY, 40 - 6 * k + 2 * flick, 0.64 + 0.2 * k, flick);
          glowAt(g, SX, SY, 160 + 220 * k, '#ffd9a0', 0.25 * k);
          return;
        }
        const tt = t - T_IGN;
        const grow = g.p(tt, 0, 0.9, 'outBack');
        glowAt(g, SX, SY, 500 * (1 - g.p(tt, 0, 3)) + 120, '#bfe0ff', 0.5);
        blazingStar(g, SX, SY, 12 + 62 * grow, { t: g.time, rays: g.p(tt, 0.3, 1.5), flare: 0.5 + 0.5 * g.p(tt, 0.4, 1.4) });
        g.fx.shockwave(SX, SY, g.p(tt, 0, 2.2, 'linear'), 1400, '#a8d4ff', 50);
        g.fx.shockwave(SX, SY, g.p(tt, 0.3, 2.8, 'linear'), 1000, '#ffffff', 26);
        g.fx.particles({ seed: 'ign-sparks', count: 260, t: tt, origin: { x: SX, y: SY }, speed: [200, 1100], life: [1.2, 3.2], size: [1.5, 3.6], colors: ['#ffffff', '#bfe0ff', '#7fb8ff'], drag: 1.0, shape: 'spark' });
        if (tt > 1) g.fx.lensFlare(SX, SY, 0.55 * g.p(tt, 1, 2.2));
      });
      // additive flash
      const fa = t < T_IGN ? 0 : 1 - g.p(t, T_IGN, T_IGN + 0.8, 'outQuad');
      if (fa > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const fg = ctx.createRadialGradient(SX, SY, 0, SX, SY, 1300);
        fg.addColorStop(0, `rgba(235,246,255,${fa})`);
        fg.addColorStop(0.4, `rgba(170,205,255,${fa * 0.5})`);
        fg.addColorStop(1, `rgba(120,160,255,${fa * 0.12})`);
        ctx.fillStyle = fg;
        ctx.fillRect(0, 0, g.W, g.H);
        ctx.restore();
      }
      g.text.label('Ngôi sao đầu tiên bừng sáng!', 1360, 120, { size: 54, color: '#e8f4ff', alpha: g.p(t, T_IGN + 0.6, T_IGN + 1.6), box: true });
      fusionInset(g, t - 5.2, 70, 590, g.p(t, 5.2, 6.2));
      g.text.factCard('Em có biết không?', ['Những ngôi sao đầu tiên có thể nặng hơn Mặt Trời hàng chục lần!'], g.p(t, 6.4, 7.6, 'linear'), { x: 1130, y: 260, w: 700, accent: '#9fd0ff', icon: '★' });
      return;
    }

    // ====================== b4: cosmic dawn ======================
    {
      withDrift(g, g.time, 'c01s03-d', 0.03, () => {
        const lit = 0.55 + 0.45 * g.p(t, 0, 10);
        gasBackdrop(g, g.time, lit);
        // far, tiny stars blink on
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const q of S.tiny) {
          const k = g.p(t, q.t0, q.t0 + 0.6, 'outCubic');
          if (k <= 0) continue;
          ctx.globalAlpha = k * (0.5 + 0.4 * Math.sin(g.time * q.f + q.ph));
          ctx.fillStyle = '#dfeaff';
          ctx.fillRect(q.x, q.y, q.s, q.s);
        }
        ctx.restore();
        // the first star stays brightest
        blazingStar(g, SX, SY, 70, { t: g.time, rays: 0.8, flare: 0.8, halo: 0.9 });
        for (const q of S.sky) {
          const k = g.p(t, q.t0, q.t0 + 0.9, 'outBack');
          if (k <= 0) continue;
          const tw = 0.75 + 0.25 * Math.sin(g.time * 1.3 + q.ph);
          // ignition burst for the first 0.7 s
          const burst = 1 - g.p(t, q.t0, q.t0 + 0.8, 'outQuad');
          glowAt(g, q.x, q.y, q.s * (5 + 7 * burst) * k, q.c, 0.55 * tw + 0.4 * burst);
          glowAt(g, q.x, q.y, q.s * 1.4 * k, '#ffffff', 0.9 * tw);
          if (burst > 0.05) g.fx.shockwave(q.x, q.y, 1 - burst, 90, q.c, 8);
        }
      });
      g.text.era('Bình minh của vũ trụ', g.p(t, 0, 1) * (1 - g.p(t, 6, 7)), { sub: 'Những ngôi sao lần lượt bật sáng' });
      g.text.label('Sau bóng tối dài, vũ trụ có ánh sáng!', 1120, 170, { size: 50, color: '#eef4ff', alpha: g.p(t, 7, 8.2), box: true });
    }
  },
};
