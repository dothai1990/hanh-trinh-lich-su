/**
 * scenes/c01/s03x1.js — explore c01s03x1 "Sao to, sao nhỏ, sao nhiều màu" (parent: c01s03 Ngôi sao đầu tiên).
 *
 * Role:      b1 a stepped size ladder: a blue Earth dot beside the Sun (109 times wider), a disc of Earth dots
 *            fills the Sun ("khoảng 1,3 triệu Trái Đất"), zoom out to the planets' orbit rings, then the red
 *            supergiant Betelgeuse swells past Mars's ring · b2 three stars side by side (red ≈ 3.000 °C,
 *            Sun ≈ 5.500 °C, blue > 10.000 °C) and a gas-stove flame (blue base hotter than orange tip) ·
 *            b3 three hourglasses: the big blue star empties in a few million years, the Sun is half done
 *            (≈ 10 tỷ năm in all), a red dwarf barely trickles (hàng nghìn tỷ năm); the first huge stars
 *            "nổ sớm, rải ra nhiều chất mới" (gentle sparkle, no gore).
 * Inputs:    scene contract (spec §3.1); no images. Event times follow the narration of
 *            content/explore/c01.json (mp3 17.9 / 22.7 / 20.9 s). Helpers: ./_explore_wp1.js.
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic; the Earth-dot disc is a baked layer (one build); orbit rings are schematic
 *            (not to the real ratio — only the Mars ring vs Betelgeuse matters); never says Webb saw the
 *            first stars; temperatures "khoảng", colours red < Sun < blue.
 * Failure:   none expected; `python tools/smoke.py --check c01s03x1` must PASS without warnings.
 */
import { TAU, rgba, glowAt, backdrop, chip, panel, plate, win, stepP, dashed, arrow, pop, earthDot, sunDisc, hourglass, stoveFlame, blazingStar, ring } from './_explore_wp1.js';

const DUR = [12, 12, 12];

// ---- b1: size ladder -----------------------------------------------------------------------
const SUNC = { x: 1330, y: 540, r: 470 };
const EARTH_R = SUNC.r / 109;

/** Baked disc of tiny Earth-dots (hex packing) — "how many Earths fit inside the Sun". */
function dotDisc(g) {
  const R = SUNC.r, d = EARTH_R * 2.1;
  return g.layer('c01s03x1:dots', R * 2 + 4, R * 2 + 4, (c) => {
    c.translate(R + 2, R + 2);
    const rowH = d * 0.866;
    for (let j = -Math.ceil(R / rowH); j <= Math.ceil(R / rowH); j++) {
      const y = j * rowH;
      for (let i = -Math.ceil(R / d) - 1; i <= Math.ceil(R / d) + 1; i++) {
        const x = i * d + (j & 1 ? d / 2 : 0);
        if (x * x + y * y > (R - EARTH_R) * (R - EARTH_R)) continue;
        const gr = c.createRadialGradient(x - EARTH_R * 0.3, y - EARTH_R * 0.3, 0, x, y, EARTH_R);
        gr.addColorStop(0, '#9fd8ff'); gr.addColorStop(1, '#2a6ad0');
        c.fillStyle = gr;
        c.beginPath(); c.arc(x, y, EARTH_R, 0, TAU); c.fill();
      }
    }
  });
}

const RINGS = [['Thủy', 92, '#b8b0a8'], ['Kim', 154, '#e8c890'], ['Trái Đất', 214, '#5fa8ff'], ['Hỏa', 282, '#e8785a']];
const MARS_R = 282;

function planetRings(g, cx, cy, a, T, lab = 1) {
  if (a <= 0) return;
  const ctx = g.ctx;
  RINGS.forEach(([name, r, col], i) => {
    ctx.save();
    ctx.globalAlpha = a * 0.7;
    ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.setLineDash([8, 9]); ctx.lineDashOffset = -T * (8 + i * 2);
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke();
    ctx.restore();
    const an = T * (0.5 - i * 0.1) + i * 1.9;
    const px = cx + Math.cos(an) * r, py = cy + Math.sin(an) * r;
    glowAt(g, px, py, 18, col, 0.8 * a);
    ctx.fillStyle = col; ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(px, py, i === 2 ? 8 : 6, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
    if (lab) g.text.label(name, cx + r * 0.72 + 8, cy - r * 0.72 - 10, { size: 26, color: col, alpha: a * 0.9 });
  });
}

function betelgeuse(g, cx, cy, r, a, T) {
  if (a <= 0 || r <= 0) return;
  const ctx = g.ctx;
  glowAt(g, cx, cy, r * 1.9, '#ff5a2a', 0.5 * a);
  ctx.save();
  ctx.globalAlpha = a * 0.86;
  const gr = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.25, r * 0.05, cx, cy, r);
  gr.addColorStop(0, '#ffb070'); gr.addColorStop(0.55, '#e0482a'); gr.addColorStop(1, '#7a1408');
  ctx.fillStyle = gr;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill();
  // convection blotches
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 9; i++) {
    const an = i * 2.4 + Math.sin(T * 0.3 + i) * 0.1, d = r * (0.2 + 0.55 * ((i * 37) % 10) / 10);
    glowAt(g, cx + Math.cos(an) * d, cy + Math.sin(an) * d, r * (0.18 + 0.06 * Math.sin(T * 0.7 + i)), '#ffb070', 0.25 * a);
  }
  ctx.restore();
}

function beatLadder(g, t, T) {
  const ctx = g.ctx;
  backdrop(g, T, {
    seed: 'x1b1', c0: '#03030c', c1: '#0a0820', stars: 320,
    neb: [{ seed: 'x1b1-n', colors: ['#03030c', '#20104a', '#6a2a8a', '#d0507a'], a: 0.4, density: 0.56, spin: 0.004, x: 1000, y: 540 }],
  });
  // phase A+B: Sun (huge) and the Earth dot
  const shrink = g.p(g.stepped(t, 10), 8.4, 9.6, 'inOutCubic');
  if (shrink < 1) {
    const r = SUNC.r * (1 - shrink) + 26 * shrink;
    const cx = SUNC.x + (960 - SUNC.x) * shrink, cy = SUNC.y;
    const ea = 1 - shrink;
    sunDisc(g, cx, cy, r, { t: T, corona: 0.85 * (1 - shrink * 0.4) });
    // Earth dots fill the Sun (sentence 2: 3.6 – 8.3 s)
    const fill = g.p(g.stepped(t, 8), 3.8, 7.6, 'linear');
    if (fill > 0 && shrink < 0.4) {
      ctx.save();
      ctx.globalAlpha = 1 - shrink / 0.4;
      ctx.beginPath(); ctx.arc(cx, cy, r * fill, 0, TAU); ctx.clip();
      const D = dotDisc(g);
      ctx.globalAlpha *= 0.95;
      const kk = r / SUNC.r;
      ctx.drawImage(D, cx - (SUNC.r + 2) * kk, cy - (SUNC.r + 2) * kk, (SUNC.r * 2 + 4) * kk, (SUNC.r * 2 + 4) * kk);
      ctx.restore();
    }
    // Earth beside the Sun
    const ex = 330 * (1 - shrink) + 800 * shrink;
    earthDot(g, ex, SUNC.y, EARTH_R * 1.0 * (ea > 0.05 ? 1 : 1) + 1.5, { alpha: ea, glow: 1.5 });
    const ep = win(g, t, 0.5, 0.8) * ea;
    if (ep > 0) {
      ring(g, 330, SUNC.y, 34 + 4 * Math.sin(T * 3), { color: '#9fd8ff', alpha: ep, t: T, w: 3 });
      g.text.label('Trái Đất', 330, SUNC.y + 78, { size: 40, color: '#9fd8ff', alpha: ep, box: true });
    }
    // 109 x
    const ba = win(g, t, 1.4, 0.8) * ea;
    if (ba > 0) {
      dashed(g, SUNC.x - SUNC.r, 130, SUNC.x + SUNC.r, 130, { alpha: ba, color: '#ffe08a', t: T, w: 4 });
      chip(g, 'rộng gấp khoảng 109 lần Trái Đất', SUNC.x, 130, { alpha: ba, border: '#ffe08a', size: 38 });
    }
    // ticker
    const vals = ['0', '10.000', '200.000', '700.000', '1.300.000'];
    const idx = Math.min(4, Math.floor(fill * 5.0 + 0.0));
    const tk = idx > 0 ? win(g, t, 3.8, 0.7, 8.3, 0.5) * ea : 0;   // no chip "khoảng 0 Trái Đất" before the Sun starts to fill
    if (tk > 0) {
      chip(g, 'khoảng ' + vals[idx] + ' Trái Đất', 520, 760, { alpha: tk, border: '#9fd8ff', size: 44, icon: '🌍' });
    }
  }
  // phase C: zoom out to the planets' rings (drawn again on top of Betelgeuse below)
  const rg = g.p(t, 9.0, 10.2);
  if (rg > 0) {
    if (t <= 10.8) planetRings(g, 960, 540, rg, T);
    chip(g, 'đường đi của các hành tinh', 960, 200, { alpha: win(g, t, 9.6, 0.8, 12.0, 0.8), border: '#9fb4ff', size: 36 });
  }
  // phase D: Betelgeuse swells past the Mars ring (sentence 4: 11.5 s)
  const sw = g.p(g.stepped(t, 8), 11.8, 16.2, 'inOutCubic');
  if (t > 10.8) {
    const r = 26 + (480 - 26) * sw;
    betelgeuse(g, 960, 540, r, g.p(t, 11.2, 12.2), T);
    planetRings(g, 960, 540, 1, T);
    if (sw > 0.55) {
      ring(g, 960, 540, MARS_R, { color: '#ffd0a0', alpha: 0.9, t: T, w: 4 });
      chip(g, 'đường đi của sao Hỏa', 960 + MARS_R * 0.7, 540 + MARS_R * 0.75 + 36, { alpha: win(g, t, 14.4, 0.7), border: '#e8785a', size: 30 });
    }
    chip(g, 'sao đỏ Betelgeuse', 960, 140, { alpha: win(g, t, 12.0, 0.8), border: '#ff7a5a', size: 44, icon: '🔴' });
    chip(g, 'đặt vào chỗ Mặt Trời: to quá cả đường sao Hỏa!', 960, 215, { alpha: win(g, t, 15.0, 0.9), border: '#ffd0a0', size: 34 });
    // the Sun sits at the middle as a tiny dot for comparison
    sunDisc(g, 960, 540, 7, { t: T, corona: 0.5, alpha: 0.9 });
  }
  void rgba; void panel; void stepP; void arrow; void pop; void blazingStar;
}

// ---- b2: star colours ------------------------------------------------------------------------
const STARS = [
  { x: 360, r: 98, col: '#ff4a2a', core: '#ffb090', name: 'sao đỏ', temp: '≈ 3.000 °C', t0: 2.0 },
  { x: 800, r: 118, col: '#ffcf6a', core: '#fff6d8', name: 'Mặt Trời', temp: '≈ 5.500 °C', t0: 4.9 },
  { x: 1240, r: 86, col: '#6ab0ff', core: '#ffffff', name: 'sao xanh', temp: '> 10.000 °C', t0: 9.1 },
];

function beatColors(g, t, T) {
  const ctx = g.ctx;
  backdrop(g, T, {
    seed: 'x1b2', c0: '#03030c', c1: '#0a0820', stars: 300,
    neb: [{ seed: 'x1b1-n', colors: ['#03030c', '#20104a', '#6a2a8a', '#d0507a'], a: 0.4, density: 0.56, spin: 0.004, x: 900, y: 440 }],
  });
  STARS.forEach((s, i) => {
    const a = win(g, t, i === 0 ? 0.4 : s.t0 - 0.4, 0.9);
    if (a <= 0) return;
    const y = 400, bob = 4 * Math.sin(T * 1.2 + i);
    const hot = g.p(t, s.t0, s.t0 + 1.0, 'outCubic');
    ctx.save();
    ctx.globalAlpha = a;
    glowAt(g, s.x, y + bob, s.r * 3.4, s.col, 0.5);
    glowAt(g, s.x, y + bob, s.r * 1.8, s.core, 0.6);
    const gr = ctx.createRadialGradient(s.x - s.r * 0.3, y + bob - s.r * 0.3, s.r * 0.1, s.x, y + bob, s.r);
    gr.addColorStop(0, s.core); gr.addColorStop(0.55, s.col); gr.addColorStop(1, g.mix(s.col, '#000000', 0.45));
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.arc(s.x, y + bob, s.r * (1 + 0.04 * hot * Math.sin(T * 3)), 0, TAU); ctx.fill();
    ctx.restore();
    g.fx.rays(s.x, y + bob, { count: 10, length: s.r * 2.6, alpha: 0.12 * a, t: T, color: s.col, spread: 0.05, seed: 20 + i });
    g.text.label(s.name, s.x, 230, { size: 46, color: '#fff2d8', alpha: a });
    chip(g, s.temp, s.x, 590, { alpha: win(g, t, s.t0 + 0.3, 0.8), border: s.col, size: 42, color: '#fff' });
    pop(g, s.x, y, t - s.t0, s.col, s.r * 0.6);
  });
  // thermometer-like ramp under the three stars
  const ramp = win(g, t, 9.8, 1.0);
  if (ramp > 0) {
    ctx.save();
    ctx.globalAlpha = ramp;
    const rg = ctx.createLinearGradient(260, 0, 1340, 0);
    rg.addColorStop(0, '#ff4a2a'); rg.addColorStop(0.5, '#ffcf6a'); rg.addColorStop(1, '#6ab0ff');
    ctx.fillStyle = rg; ctx.fillRect(260, 680, 1080, 18);
    ctx.restore();
    g.text.label('nóng hơn  →', 1250, 730, { size: 30, color: '#cfe0ff', alpha: ramp });
  }
  chip(g, 'Em có biết không?', 1620, 200, { alpha: win(g, t, 12.4, 0.7, 14.0, 0.6), border: '#ffe08a', size: 40, icon: '💡' });
  // the gas stove (sentence 9: 14.0 s)
  const st = win(g, t, 14.0, 0.9);
  if (st > 0) {
    panel(g, 1450, 240, 400, 600, { alpha: st * 0.8, border: '#ffb36a' });
    stoveFlame(g, 1650, 680, 2.0, T, st);
    chip(g, 'bếp ga', 1650, 275, { alpha: st, border: '#ffb36a', size: 34, icon: '🔥' });
    const la = win(g, t, 15.4, 0.8);
    g.text.label('xanh: nóng hơn', 1560, 790, { size: 30, color: '#9fd0ff', alpha: la, align: 'center', box: true, line: { x: 1630, y: 640 } });
    g.text.label('cam: bớt nóng', 1650, 335, { size: 30, color: '#ffb36a', alpha: la, box: true });
  }
  chip(g, 'Sao xanh nóng hơn sao cam!', 960, 860, { alpha: win(g, t, 19.9, 0.9), border: '#9fd0ff', size: 44, icon: '⭐' });
  void rgba; void stepP; void dashed; void arrow; void earthDot; void sunDisc; void hourglass; void blazingStar; void ring;
}

// ---- b3: hourglasses ---------------------------------------------------------------------------
const HG = [
  { x: 440, col: '#6ab0ff', name: 'sao xanh khổng lồ', life: 'vài triệu năm', c: '#6ab0ff', core: '#ffffff', r: 38 },
  { x: 960, col: '#ffd27a', name: 'Mặt Trời', life: 'khoảng 10 tỷ năm', c: '#ffcf6a', core: '#fff6d8', r: 40 },
  { x: 1480, col: '#ff6a4a', name: 'sao lùn đỏ', life: 'hàng nghìn tỷ năm', c: '#ff4a2a', core: '#ffb090', r: 28 },
];

function beatHourglass(g, S, t, T) {
  const ctx = g.ctx;
  backdrop(g, T, {
    seed: 'x1b3', c0: '#03030c', c1: '#0a0820', stars: 280,
    neb: [{ seed: 'x1b1-n', colors: ['#03030c', '#20104a', '#6a2a8a', '#d0507a'], a: 0.4, density: 0.56, spin: 0.004, x: 900, y: 440 }],
  });
  const tops = [
    1 - g.p(g.stepped(t, 10), 3.0, 8.6, 'linear'),
    1 - 0.5 * g.p(g.stepped(t, 10), 8.8, 15.0, 'linear'),
    1 - 0.03 * g.p(g.stepped(t, 10), 13.0, 22.0, 'linear'),
  ];
  const flows = [g.p(t, 3.0, 3.4) * (1 - g.p(t, 8.6, 8.9)), g.p(t, 8.8, 9.2) * (1 - g.p(t, 15.0, 15.4)) + 0 * 1, g.p(t, 13.0, 13.4)];
  HG.forEach((h, i) => {
    const a = win(g, t, 0.4 + i * 0.4, 0.9);
    if (a <= 0) return;
    ctx.save();
    ctx.globalAlpha = a;
    hourglass(g, h.x, 570, 250, 390, tops[i], 1 - tops[i], h.col, flows[i], T);
    ctx.restore();
    // the star above its hourglass
    const blown = i === 0 && t > 15.9;
    if (!blown) {
      glowAt(g, h.x, 260, h.r * 3, h.c, 0.5 * a);
      ctx.fillStyle = h.core; ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(h.x, 260, h.r, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
      g.fx.rays(h.x, 260, { count: 8, length: h.r * 3.5, alpha: 0.16 * a, t: T, color: h.c, spread: 0.05, seed: 40 + i });
    }
    g.text.label(h.name, h.x, 190, { size: 38, color: '#fff2d8', alpha: a });
  });
  // lives
  chip(g, 'vài triệu năm', 440, 830, { alpha: win(g, t, 3.0, 0.8), border: '#6ab0ff', size: 36 });
  chip(g, 'khoảng 10 tỷ năm — mới dùng một nửa', 960, 830, { alpha: win(g, t, 8.8, 0.8), border: '#ffd27a', size: 30 });
  chip(g, 'hàng nghìn tỷ năm', 1480, 830, { alpha: win(g, t, 13.0, 0.8), border: '#ff6a4a', size: 36 });
  // the huge first stars end early and scatter new elements (sentence 5: 16 s) — a soft sparkle
  const bu = t - 16.0;
  if (bu > 0) {
    const col = ['#ffd27a', '#ff8a8a', '#8affc8', '#9fd0ff', '#ffffff', '#d8a0ff'];
    S.dust.forEach((d, k) => {
      const e = 1 - Math.exp(-bu * d.v);
      const x = 440 + Math.cos(d.a) * d.s * e, y = 260 + Math.sin(d.a) * d.s * e * 0.8;
      glowAt(g, x, y, d.r * 4, col[k % col.length], 0.8 * (1 - g.p(bu, 4, 6)));
    });
    glowAt(g, 440, 260, 160 * (1 - g.p(bu, 0.2, 2.0)) + 30, '#bfe0ff', 0.7 * (1 - g.p(bu, 0.1, 2.6)));
    chip(g, 'rải ra nhiều chất mới!', 440, 420, { alpha: win(g, t, 16.4, 0.8), border: '#9fd0ff', size: 36, icon: '✨' });
  }
  void rgba; void panel; void stepP; void dashed; void arrow; void earthDot; void sunDisc; void stoveFlame; void blazingStar; void ring;
}

// ---------------------------------------------------------------------------------------
export default {
  id: 'c01s03x1',
  images: {},
  ambient: { name: 'hum', vol: 0.08 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Bấm vào ngôi sao lớn!', hotspot: { x: 1330, y: 540 },
      sfx: [{ at: 0.4, name: 'whoosh', opts: { vol: 0.3 } }, { at: 3.8, name: 'whoosh', opts: { vol: 0.35, pitch: 1.2 } }, { at: 8.4, name: 'whoosh', opts: { vol: 0.45, pitch: 0.7 } }, { at: 9.5, name: 'hum', opts: { dur: 5, vol: 0.2, pitch: 0.7 } }, { at: 12.0, name: 'whoosh', opts: { vol: 0.45, pitch: 0.6 } }, { at: 15.0, name: 'chime', opts: { vol: 0.35 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Bấm vào ngôi sao xanh!', hotspot: { x: 1240, y: 400 },
      sfx: [{ at: 2.2, name: 'pop', opts: { vol: 0.35 } }, { at: 5.1, name: 'pop', opts: { vol: 0.35, pitch: 1.2 } }, { at: 9.3, name: 'pop', opts: { vol: 0.35, pitch: 1.4 } }, { at: 14.2, name: 'fire', opts: { dur: 2, vol: 0.25 } }, { at: 20.0, name: 'chime', opts: { vol: 0.35 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Bấm vào đồng hồ cát!', hotspot: { x: 960, y: 520 },
      sfx: [{ at: 3.0, name: 'whoosh', opts: { vol: 0.25, pitch: 1.4 } }, { at: 8.8, name: 'whoosh', opts: { vol: 0.2, pitch: 0.9 } }, { at: 16.0, name: 'sparkle', opts: { vol: 0.45 } }, { at: 16.2, name: 'chime', opts: { vol: 0.35 } }] },
  ],
  init(S, g) {
    const r = g.rng('c01s03x1');
    S.dust = Array.from({ length: 60 }, () => ({ a: r() * TAU, s: 120 + r() * 360, v: 0.5 + r() * 1.2, r: 3 + r() * 4 }));
  },
  render(g, b, t, S) {
    const T = g.time;
    const tt = b < 0 ? 0 : t;
    const d = g.drift(T, 'x8', 0.012);
    g.camera({ x: d.x, y: d.y, zoom: d.zoom }, () => {
      if (b <= 0) beatLadder(g, tt, T);
      else if (b === 1) beatColors(g, tt, T);
      else beatHourglass(g, S, tt, T);
    });
    if (b <= 0) plate(g, b, t, 'Sao to, sao nhỏ', 'Mặt Trời và những ngôi sao khổng lồ', 5);
    else if (b === 1) plate(g, b, t, 'Sao nhiều màu', 'Đỏ, vàng, xanh: màu nào nóng nhất?', 5);
    else plate(g, b, t, 'Đồng hồ cát của sao', 'Sao càng to, càng cháy nhanh', 5);
  },
};
