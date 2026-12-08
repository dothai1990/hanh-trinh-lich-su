/**
 * scenes/c01/s01.js — "Vụ nổ lớn" (c01s01): darkness + a hot point -> flash/expansion ->
 *            the soup of fire -> cooling and still-expanding space.
 *
 * Role:      scene module (spec §3.1). Beats b1..b4 match content/narration/c01.json.
 * Inputs:    render(g, b, t, S): b = -1 intro, 0..3 beats; t seconds since the beat started
 *            (may exceed duration while narration finishes: every phase clamps and idle loops
 *            such as pulsing, jittering particles and drift keep running).
 * Outputs:   draws one 1920×1080 frame on g.ctx; nothing else.
 * Invariants: pure and deterministic — tables (foam, inflow, soup, collisions) are built in
 *            init with g.rng; no Math.random/Date; static sprites cached by the lib.
 *            Story timeline: b1 dot pulses · b2 flash at T_BANG=1.0 s · b3 hot soup (heat 1)
 *            · b4 heat 1 -> 0.08, particle spacing ×2.3.
 * Failure:   none expected; check mode `?check=c01s01` must pass without warnings.
 */
import { TAU, rgba, soft, glowAt, heatColor, heatQ, backdrop, withDrift, arrow } from './_lib.js';

const CX = 960, CY = 540;
const T_BANG = 1.0;
const ERA = '13,8 tỷ năm trước';

// ---- tables ---------------------------------------------------------------------------
function build(S, g) {
  const r = g.rng('c01s01');
  S.foam = Array.from({ length: 280 }, () => ({ x: r() * 1920, y: r() * 1080, f: 0.6 + r() * 2.4, ph: r() * TAU, s: 1 + r() * 1.6 }));
  S.inflow = Array.from({ length: 110 }, () => ({ ph: r(), a0: r() * TAU, s: 3 + r() * 4, d: 0.8 + r() * 0.5 }));
  S.soup = Array.from({ length: 1300 }, () => ({
    x: (r() - 0.5) * 2300, y: (r() - 0.5) * 1400, f1: 1.2 + r() * 3.2, f2: 1.2 + r() * 3.2,
    p1: r() * TAU, p2: r() * TAU, a: 0.45 + r() * 0.55, s: 1 + r() * 1.7, cls: Math.floor(r() * 3), bright: r() < 0.09,
  }));
  S.hits = Array.from({ length: 46 }, () => ({ x: 140 + r() * 1640, y: 120 + r() * 800, per: 0.9 + r() * 1.6, ph: r() * 3, s: 38 + r() * 40 }));
  S.sand = Array.from({ length: 11 }, (_, i) => {
    const a = (i / 11) * TAU;
    return [Math.cos(a) * (36 + r() * 12), Math.sin(a) * (28 + r() * 12)];
  });
}

// ---- reusable layers ------------------------------------------------------------------
function voidBg(g, t, S, a = 1) {
  backdrop(g, t, {
    seed: 's01-void', c0: '#010208', c1: '#04050f', stars: 0,
    neb: [{ seed: 's01-void1', colors: ['#02030a', '#140a3c', '#33176a'], a: 0.55 * a, density: 0.6, spin: 0.003 },
      { seed: 's01-void2', colors: ['#01020a', '#0a1a3a', '#1c3a78'], a: 0.3 * a, density: 0.5, spin: -0.004, x: 700, y: 700 }],
  });
  const ctx = g.ctx;
  ctx.save();
  ctx.fillStyle = '#b9a6ff';
  for (const q of S.foam) {
    const k = 0.5 + 0.5 * Math.sin(t * q.f + q.ph);
    ctx.globalAlpha = 0.28 * k * k * k * k * a;
    ctx.fillRect(q.x, q.y, q.s, q.s);
  }
  ctx.restore();
}

/** The tiny, impossibly hot point. k = size/brightness 0..1, tc = pulse clock. */
function singularity(g, S, tc, k, o = {}) {
  const phase = TAU * (0.7 * tc + 0.035 * tc * tc);
  const pul = 0.5 + 0.5 * Math.sin(phase);
  const squeeze = o.squeeze || 0;                  // 0..1 pre-bang squeeze
  const r = (3.2 + 2.6 * pul) * k * (1 - 0.35 * squeeze);
  const ctx = g.ctx;
  // inflow of energy
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const q of S.inflow) {
    const u = (tc * 0.38 * q.d + q.ph) % 1;
    const rad = 14 + 300 * Math.pow(1 - u, 1.7);
    const ang = q.a0 + u * 2.6;
    ctx.globalAlpha = Math.sin(Math.PI * u) * 0.8 * k;
    const sz = q.s * (0.6 + 0.6 * (1 - u));
    ctx.drawImage(soft(g, '#ffd9a0'), CX + Math.cos(ang) * rad - sz, CY + Math.sin(ang) * rad * 0.8 - sz, sz * 2, sz * 2);
  }
  ctx.restore();
  glowAt(g, CX, CY, 260 * k * (0.9 + 0.2 * pul + 0.4 * squeeze), '#ff9a4a', 0.28 + 0.2 * pul);
  glowAt(g, CX, CY, 90 * k * (0.8 + 0.4 * pul), '#ffd9a0', 0.7);
  glowAt(g, CX, CY, 34 * k * (0.8 + 0.5 * pul), '#ffffff', 1);
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(CX, CY, Math.max(1.2, r), 0, TAU);
  ctx.fill();
  ctx.restore();
}

function plasmaBg(g, t, heat, a = 1) {
  if (heat <= 0.01 || a <= 0) return;
  const ctx = g.ctx;
  const hot = g.p(heat, 0.35, 0.8, 'inOutSine');           // hot palette weight; cool (deep red) otherwise
  const pals = [
    ['hot', ['#240600', '#b83a08', '#ff9d33', '#fff0b8'], hot],
    ['cool', ['#0a0100', '#4a0c05', '#b3260c', '#e65a1e'], 1 - hot],
  ];
  for (const [name, cols, w] of pals) {
    if (w <= 0.01) continue;
    for (let i = 0; i < 2; i++) {
      const cv = g.fx.nebula(`s01-plasma-${name}${i}`, { w: 1024, h: 768, colors: cols, density: 0.78, scale: 1.1, warp: 1.3 });
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.min(1, Math.max(name === 'cool' ? 0.55 : 0.2, heat) * a * w * (i ? 0.7 : 1));
      ctx.translate(CX, CY);
      ctx.rotate((i ? -1 : 1) * 0.05 * t + i);
      const z = 1 + 0.04 * Math.sin(t * 0.4 + i);
      ctx.scale(z, z);
      ctx.drawImage(cv, -1500, -980, 3000, 1960);
      ctx.restore();
    }
  }
  glowAt(g, CX, CY, 900, heatQ(g, heat), 0.3 * a * heat);
}

/** Stretching space grid (cell = base × sc), centred on the point. */
function spaceGrid(g, sc, alpha, color = '#8fd0ff', base = 96) {
  if (alpha <= 0) return;
  const ctx = g.ctx;
  const cell = Math.max(34, base * sc);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  const nx = Math.ceil(1100 / cell), ny = Math.ceil(640 / cell);
  for (let i = -nx; i <= nx; i++) { ctx.moveTo(CX + i * cell, 0); ctx.lineTo(CX + i * cell, g.H); }
  for (let j = -ny; j <= ny; j++) { ctx.moveTo(0, CY + j * cell); ctx.lineTo(g.W, CY + j * cell); }
  ctx.stroke();
  ctx.restore();
}

/** The soup of particles. o: {scale, amp (jitter px), heat 0..1, alpha, spread (0..1 fade of far ones)} */
function soup(g, S, t, o) {
  const { scale = 1, amp = 46, heat = 1, alpha = 1 } = o;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  const hf = Math.max(0.3, heat);   // embers never go fully black
  const hs = [hf, hf * 0.85, Math.min(1, hf * 1.1 + 0.05)];
  const dt = 0.05;
  for (let cls = 0; cls < 3; cls++) {
    ctx.strokeStyle = heatColor(g, hs[cls]);
    ctx.lineWidth = 1.4 + cls * 0.5;
    ctx.globalAlpha = Math.min(1, alpha * (0.5 + 0.5 * heat) * 0.85);
    ctx.beginPath();
    for (const q of S.soup) {
      if (q.cls !== cls) continue;
      const bx = CX + q.x * scale, by = CY + q.y * scale;
      if (bx < -80 || bx > g.W + 80 || by < -80 || by > g.H + 80) continue;
      const jx = Math.sin(t * q.f1 + q.p1) * amp * q.a, jy = Math.cos(t * q.f2 + q.p2) * amp * q.a;
      const px = Math.sin((t - dt) * q.f1 + q.p1) * amp * q.a, py = Math.cos((t - dt) * q.f2 + q.p2) * amp * q.a;
      ctx.moveTo(bx + px, by + py);
      ctx.lineTo(bx + jx, by + jy);
    }
    ctx.stroke();
  }
  // hotter, bigger bright particles with glow
  for (const q of S.soup) {
    if (!q.bright) continue;
    const bx = CX + q.x * scale + Math.sin(t * q.f1 + q.p1) * amp * q.a;
    const by = CY + q.y * scale + Math.cos(t * q.f2 + q.p2) * amp * q.a;
    if (bx < -40 || bx > g.W + 40 || by < -40 || by > g.H + 40) continue;
    const gs = 7 + q.s * 3;
    ctx.globalAlpha = Math.min(1, alpha * 0.8);
    ctx.drawImage(soft(g, heatQ(g, Math.min(1, heat * 1.05 + 0.1))), bx - gs, by - gs, gs * 2, gs * 2);
  }
  ctx.restore();
}

function collisions(g, S, t, heat, alpha = 1) {
  if (alpha <= 0 || heat < 0.15) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const h of S.hits) {
    const u = (((t + h.ph) % h.per) + h.per) % h.per / h.per;
    if (u > 0.2) continue;
    const k = 1 - u / 0.2;
    ctx.globalAlpha = Math.min(1, k * alpha * heat);
    const r = h.s * (0.6 + 1.2 * u * 5);
    ctx.drawImage(soft(g, '#fff0c0'), h.x - r, h.y - r, r * 2, r * 2);
  }
  ctx.restore();
}

function sandGrain(g, S, x, y, a) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = a;
  glowAt(g, x, y, 90, '#ffd9a0', 0.2);
  ctx.globalAlpha = a;
  const gr = ctx.createRadialGradient(x - 12, y - 14, 4, x, y, 60);
  gr.addColorStop(0, '#f6e2b4');
  gr.addColorStop(1, '#a98756');
  ctx.fillStyle = gr;
  ctx.strokeStyle = 'rgba(60,40,20,0.8)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  S.sand.forEach(([px, py], i) => (i ? ctx.lineTo(x + px, y + py) : ctx.moveTo(x + px, y + py)));
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
function tempBar(g, heat, a) {
  if (a <= 0) return;
  const ctx = g.ctx;
  const x = 1790, y0 = 250, y1 = 760;
  ctx.save();
  ctx.globalAlpha = a;
  const gr = ctx.createLinearGradient(0, y0, 0, y1);
  for (let i = 0; i <= 5; i++) gr.addColorStop(i / 5, heatColor(g, 1 - i / 5));
  ctx.fillStyle = 'rgba(6,8,20,0.6)';
  ctx.fillRect(x - 26, y0 - 14, 52, y1 - y0 + 28);
  ctx.fillStyle = gr;
  ctx.fillRect(x - 14, y0, 28, y1 - y0);
  const my = y0 + (1 - heat) * (y1 - y0);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(x - 24, my);
  ctx.lineTo(x - 42, my - 12);
  ctx.lineTo(x - 42, my + 12);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  g.text.label('NÓNG', x, y0 - 40, { size: 28, color: '#fff2c4', alpha: a });
  g.text.label('NGUỘI', x, y1 + 42, { size: 28, color: '#ff9a7a', alpha: a });
}

function heatCompare(g, t0, t) {
  const p = g.p(t, t0, t0 + 0.9, 'outBack');
  if (p <= 0) return;
  const ctx = g.ctx;
  const x = 1240, y = 150, w = 600, h = 200;
  ctx.save();
  ctx.globalAlpha = Math.min(1, p * 1.4);
  ctx.translate((1 - p) * 120, 0);
  ctx.fillStyle = 'rgba(8,10,24,0.72)';
  ctx.strokeStyle = 'rgba(255,200,120,0.6)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 22);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  const a = Math.min(1, p * 1.4);
  const dx = (1 - p) * 120;
  g.text.label('Độ nóng', x + 36 + dx, y + 36, { size: 34, color: '#ffb347', align: 'left', alpha: a });
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = '#ffd36a';
  ctx.fillRect(x + 36 + dx, y + 70, 60, 26);
  const grd = ctx.createLinearGradient(x + 36 + dx, 0, x + w - 40 + dx, 0);
  grd.addColorStop(0, '#fff2c4');
  grd.addColorStop(1, '#ff4a1a');
  ctx.fillStyle = grd;
  ctx.fillRect(x + 36 + dx, y + 128, w - 100, 26);
  ctx.restore();
  g.text.label('Tâm Mặt Trời', x + 116 + dx, y + 84, { size: 28, align: 'left', alpha: a });
  g.text.label('Vũ trụ lúc đầu  →  nóng hơn rất nhiều!', x + 36 + dx, y + 176, { size: 28, color: '#fff2c4', align: 'left', alpha: a });
}

// ---- the scene ------------------------------------------------------------------------
export default {
  id: 'c01s01',
  explore: [
    { id: 'c01s01x3', from: 0, to: 0, at: { x: 1300, y: 560, r: 100 } },
    { id: 'c01s01x1', from: 1, to: 1, at: { x: 960, y: 175, r: 120 } },
    { id: 'c01s01x2', from: 2, to: 2, at: { x: 1540, y: 250, r: 150 } },
    { id: 'c01s01x1', from: 3, at: { x: 960, y: 185, r: 120 } },
    { id: 'c01s01x2', from: 3, at: { x: 1790, y: 500, r: 110 } },
  ],
  images: {},
  ambient: { name: 'hum', vol: 0.22 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: 10, hint: 'Bấm vào chấm sáng nhỏ', hotspot: { x: 960, y: 540 } },
    { id: 'b2', duration: 11, hint: 'Bấm để xem điều kỳ diệu!', hotspot: { x: 960, y: 540 },
      sfx: [{ at: 0.2, name: 'whoosh', opts: { vol: 0.5 } }, { at: T_BANG, name: 'boom', opts: { vol: 1 } },
        { at: T_BANG + 0.3, name: 'rumble', opts: { dur: 4, vol: 0.5 } }] },
    { id: 'b3', duration: 11, hint: 'Bấm vào nồi súp lửa', hotspot: { x: 1100, y: 600 },
      sfx: [{ at: 0.1, name: 'rumble', opts: { dur: 6, vol: 0.45 } }, { at: 5.2, name: 'pop', opts: { vol: 0.35 } }] },
    { id: 'b4', duration: 11, hint: 'Bấm để vũ trụ nguội dần', hotspot: { x: 880, y: 520 },
      sfx: [{ at: 0.2, name: 'whoosh', opts: { vol: 0.35 } }] },
  ],

  init(S, g) { build(S, g); },

  render(g, b, t, S) {
    const ctx = g.ctx;

    // ---------- intro + b1: darkness with texture, the point pulses ----------
    if (b <= 0) {
      const tc = b < 0 ? t : t + 3;
      voidBg(g, g.time, S);
      const k = b < 0 ? g.p(t, 0.2, 3, 'outCubic') * 0.55 + 0.15 : 0.7 + 0.3 * g.p(t, 0, 4, 'outCubic');
      singularity(g, S, tc, k, { squeeze: b === 0 ? g.p(t, 8, 10, 'inQuad') * 0.5 : 0 });
      if (b < 0) {
        g.text.era(ERA, g.p(t, 0.4, 1.6), { sub: 'Vụ nổ lớn' });
        return;
      }
      g.text.era(ERA, g.p(t, 0, 0.8) * (1 - g.p(t, 4.5, 5.5)), { sub: 'Vụ nổ lớn' });
      const la = g.p(t, 3.2, 4.4);
      g.text.label('Cả vũ trụ', CX, CY - 92, { size: 44, color: '#ffe9c0', alpha: la, line: { x: CX, y: CY - 14 } });
      g.text.label('nhỏ hơn', 1118, 538, { size: 40, color: '#ffb347', alpha: g.p(t, 4.6, 5.6) });
      sandGrain(g, S, 1300, 540, g.p(t, 4.4, 5.6));
      g.text.label('một hạt cát', 1300, 636, { size: 44, color: '#ffe9c0', alpha: g.p(t, 5, 6) });
      return;
    }

    // ---------- b2: BANG ----------
    if (b === 1) {
      const sh = g.shake(t, T_BANG, 0.6, 18, 'c01s01-bang');
      g.camera({ x: CX - sh.x, y: CY - sh.y }, () => {
        const afterK = g.p(t, T_BANG, T_BANG + 2.8, 'outExpo');
        // pre-bang: dark void + squeezed point
        voidBg(g, t + 3, S, 1 - afterK);
        if (t < T_BANG) {
          const sq = g.p(t, 0, T_BANG, 'inCubic');
          singularity(g, S, 7 + t * 2.5, 1, { squeeze: sq });
          glowAt(g, CX, CY, 120 + 260 * sq, '#ffffff', 0.35 * sq);
          return;
        }
        const tt = t - T_BANG;
        plasmaBg(g, t, 0.9 * g.p(tt, 0.2, 2.2), 0.62);
        // sphere of energy
        const R = 30 + 1500 * afterK;
        const gr = ctx.createRadialGradient(CX, CY, 0, CX, CY, R);
        gr.addColorStop(0, 'rgba(255,246,220,0.9)');
        gr.addColorStop(0.3, 'rgba(255,205,110,0.8)');
        gr.addColorStop(0.65, 'rgba(255,120,30,0.55)');
        gr.addColorStop(1, 'rgba(200,50,10,0)');
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.85 * (1 - 0.6 * g.p(tt, 2, 5));
        ctx.fillStyle = gr;
        ctx.beginPath();
        ctx.arc(CX, CY, R, 0, TAU);
        ctx.fill();
        ctx.restore();
        spaceGrid(g, 0.05 + 1.05 * g.p(tt, 0, 3.2, 'outExpo') + 0.01 * tt, 0.22 * g.p(tt, 1.2, 2.8), '#9fdcff');
        g.fx.shockwave(CX, CY, g.p(tt, 0, 2.6, 'linear'), 1500, '#fff0d0', 56);
        g.fx.shockwave(CX, CY, g.p(tt, 0.25, 3.2, 'linear'), 1100, '#7fd7ff', 34);
        g.fx.particles({ seed: 'bang-sparks', count: 520, t: tt, origin: { x: CX, y: CY }, speed: [300, 1500], life: [1.6, 3.8], size: [1.5, 4], colors: ['#ffffff', '#ffe4a8', '#ffb347', '#9fdcff'], drag: 1.0, shape: 'spark' });
        glowAt(g, CX, CY, 220 + 600 * g.p(tt, 0, 0.5, 'outExpo'), '#ffcf8a', 0.8 * (1 - g.p(tt, 0.4, 3)));
        // inflation arrows + label
        const la = g.p(tt, 3.0, 4.0);
        if (la > 0) {
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * TAU + 0.2;
            const r0 = 250 + 18 * Math.sin(t * 2 + i), r1 = r0 + 130;
            arrow(g, CX + Math.cos(a) * r0, CY + Math.sin(a) * r0 * 0.7, CX + Math.cos(a) * r1, CY + Math.sin(a) * r1 * 0.7, { color: '#e6f6ff', alpha: 0.75 * la, w: 5, head: 24 });
          }
          g.text.label('Không gian giãn ra!', CX, 170, { size: 60, color: '#e8f6ff', alpha: la });
        }
      });
      // additive flash (no grey veil while it fades)
      const fa = t < T_BANG ? 0 : 1 - g.p(t, T_BANG, T_BANG + 0.8, 'outQuad');
      if (fa > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const fg = ctx.createRadialGradient(CX, CY, 0, CX, CY, 1150);
        fg.addColorStop(0, `rgba(255,252,244,${fa})`);
        fg.addColorStop(0.45, `rgba(255,236,200,${fa * 0.55})`);
        fg.addColorStop(1, `rgba(255,200,150,${fa * 0.18})`);
        ctx.fillStyle = fg;
        ctx.fillRect(0, 0, g.W, g.H);
        ctx.restore();
      }
      return;
    }

    // ---------- b3: the soup of fire ----------
    if (b === 2) {
      const heat = 1;
      withDrift(g, t + 20, 'c01s01-b3', 0.03, () => {
        ctx.fillStyle = '#1a0500';
        ctx.fillRect(-500, -400, g.W + 1000, g.H + 800);
        plasmaBg(g, t + 20, 0.95);
        spaceGrid(g, 1.1, 0.14, '#ffd9a0');
        soup(g, S, t, { scale: 1, amp: 46, heat, alpha: 1 });
        collisions(g, S, t, heat);
      });
      // two labelled particles
      const q1 = { x: 560 + 70 * Math.sin(t * 1.3), y: 430 + 50 * Math.cos(t * 1.9) };
      const q2 = { x: 1140 + 60 * Math.cos(t * 1.6), y: 690 + 40 * Math.sin(t * 2.1) };
      const la = g.p(t, 2.0, 3.0);
      if (la > 0) {
        glowAt(g, q1.x, q1.y, 46, '#ff5a3a', 0.9 * la);
        glowAt(g, q2.x, q2.y, 40, '#5ad8ff', 0.9 * la);
        ctx.save();
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = la;
        for (const q of [q1, q2]) { ctx.beginPath(); ctx.arc(q.x, q.y, 7, 0, TAU); ctx.fill(); }
        ctx.restore();
        g.text.label('hạt quark', q1.x - 30, q1.y - 80, { size: 40, color: '#ffc0a8', alpha: la, line: { x: q1.x, y: q1.y - 10 }, box: true });
        g.text.label('electron', q2.x + 20, q2.y + 90, { size: 40, color: '#b8ecff', alpha: la, line: { x: q2.x, y: q2.y + 10 }, box: true });
      }
      g.text.label('Nồi súp lửa của vũ trụ', 700, 170, { size: 54, color: '#fff2c4', alpha: g.p(t, 0.4, 1.4) * (1 - g.p(t, 9, 10)) });
      heatCompare(g, 5.5, t);
      return;
    }

    // ---------- b4: cooling + expanding ----------
    {
      const pk = g.p(t, 0, 10, 'inOutSine');
      const heat = 1 - 0.92 * pk;
      const scale = 1 + 1.3 * pk + 0.01 * Math.max(0, t - 10);
      withDrift(g, t + 40, 'c01s01-b4', 0.03, () => {
        ctx.fillStyle = g.mix('#1a0500', '#030105', pk);
        ctx.fillRect(-500, -400, g.W + 1000, g.H + 800);
        plasmaBg(g, t + 40, heat, 1);
        spaceGrid(g, 1.1 * scale, 0.2 + 0.1 * pk, heatColor(g, Math.max(0.35, heat)));
        soup(g, S, t + 8, { scale, amp: 46 * (1 - 0.8 * pk), heat, alpha: 0.7 + 0.3 * heat });
        collisions(g, S, t + 8, heat, 1 - pk);
      });
      tempBar(g, heat, g.p(t, 0.3, 1.3));
      const ea = g.p(t, 5.5, 6.8);
      if (ea > 0) {
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU + 0.3, r0 = 330 + 14 * Math.sin(t * 1.6 + i), r1 = r0 + 110;
          arrow(g, CX + Math.cos(a) * r0, CY + Math.sin(a) * r0 * 0.72, CX + Math.cos(a) * r1, CY + Math.sin(a) * r1 * 0.72, { color: '#ffd0b0', alpha: 0.55 * ea, w: 4, head: 20 });
        }
        g.text.label('Vũ trụ vẫn đang giãn ra...', CX, 150, { size: 56, color: '#ffe9d0', alpha: ea });
        g.text.label('cho tới tận hôm nay!', CX, 222, { size: 44, color: '#ffb890', alpha: g.p(t, 6.4, 7.6) });
      }
      g.text.label('Trắng chói → vàng cam → đỏ thẫm', 700, 830, { size: 36, color: '#ffe0b0', alpha: g.p(t, 1, 2) * (1 - g.p(t, 6, 7)), box: true });
    }
  },
};
