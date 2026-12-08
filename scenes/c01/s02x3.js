/**
 * scenes/c01/s02x3.js — explore c01s02x3 "Heli: tìm thấy trên Mặt Trời trước" (parent: c01s02), 2 beats.
 *
 * Role:      b1 1868 total solar eclipse: the Moon slides over the Sun, a pearly corona appears, a prism
 *            splits the light into a rainbow and one unexpected yellow line blinks with "?" →
 *            "Heli — theo tên thần Mặt Trời Helios" · b2 27 years later (1895) a rock under a magnifier
 *            releases a puff of gas, the same yellow line shows up on Earth; balloons rise because helium
 *            is lighter than air; helium ≈ 1/4 of ordinary matter in the universe.
 * Inputs:    scene contract (spec §3.1); no images. Event times follow the narration of
 *            content/explore/c01.json (mp3 19.2 / 22.5 s). Helpers: ./_explore_wp1.js.
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic; the story only says helium is found on Earth (in rock) — it NEVER claims
 *            the helium in balloons comes from the Big Bang; the spectrum lines are schematic (red, yellow,
 *            cyan, blue, violet) with the yellow one being the "new" line.
 * Failure:   none expected; `python tools/smoke.py --check c01s02x3` must PASS without warnings.
 */
import { TAU, rgba, glowAt, backdrop, chip, panel, plate, rrect, win, dashed, arrow, pop, adult, earthDot, sunDisc, pie, magnifier, contact } from './_explore_wp1.js';

const DUR = [12, 12];

// ---- spectrum strip --------------------------------------------------------------------------
// lines: [x fraction 0..1, colour] — the yellow one (index 2) is the mystery line
const LINES = [[0.12, '#ff4a3a'], [0.36, '#ffe04a'], [0.52, '#4ad8ff'], [0.72, '#4a6aff'], [0.84, '#a05aff']];

function spectrum(g, x, y, w, h, a, T, o = {}) {
  if (a <= 0) return;
  const { blink = 0, quest = 0 } = o;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = a;
  // faint rainbow background strip
  const rg = ctx.createLinearGradient(x, 0, x + w, 0);
  [['#ff2a2a', 0], ['#ff9a2a', 0.2], ['#ffe82a', 0.38], ['#3aff6a', 0.55], ['#2ab8ff', 0.72], ['#4a3aff', 0.86], ['#9a3aff', 1]].forEach(([c, p]) => rg.addColorStop(p, c));
  ctx.fillStyle = rg;
  rrect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.fillStyle = 'rgba(2,4,14,0.78)';
  rrect(ctx, x, y, w, h, 14); ctx.fill();
  // emission lines
  LINES.forEach(([f, col], i) => {
    const lx = x + w * f;
    const mystery = i === 1;
    const pulse = mystery ? 0.55 + 0.45 * Math.sin(T * 7) * blink + (1 - blink) * 0.45 : 1;
    ctx.fillStyle = col;
    ctx.shadowColor = col; ctx.shadowBlur = mystery ? 22 * pulse : 8;
    ctx.globalAlpha = a * (mystery ? 0.4 + 0.6 * pulse : 0.85);
    ctx.fillRect(lx - (mystery ? 5 : 3), y + 10, mystery ? 10 : 6, h - 20);
  });
  ctx.restore();
  if (quest > 0) {
    const mx = x + w * LINES[1][0];
    g.text.label('?', mx, y - 56 + 6 * Math.sin(T * 5), { size: 90, color: '#ffe04a', alpha: quest * a });
    arrow(g, mx, y - 18, mx, y + 4, { color: '#ffe04a', w: 5, alpha: quest * a, head: 16 });
  }
}

// ---- b1 -----------------------------------------------------------------------------------
const SUN = { x: 560, y: 500, r: 205 };

function corona(g, a, T) {
  if (a <= 0) return;
  const ctx = g.ctx;
  glowAt(g, SUN.x, SUN.y, SUN.r * 3.6, '#cfe0ff', 0.28 * a);
  glowAt(g, SUN.x, SUN.y, SUN.r * 2.1, '#f4f6ff', 0.55 * a);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  // streamers: long pearly petals around the disc
  for (let i = 0; i < 16; i++) {
    const an = (i / 16) * TAU + 0.3 + Math.sin(T * 0.2 + i) * 0.03;
    const len = SUN.r * (1.5 + 1.1 * ((i * 7) % 5) / 5) * (0.92 + 0.08 * Math.sin(T * 0.7 + i));
    const gr = ctx.createLinearGradient(SUN.x + Math.cos(an) * SUN.r, SUN.y + Math.sin(an) * SUN.r, SUN.x + Math.cos(an) * len, SUN.y + Math.sin(an) * len);
    gr.addColorStop(0, `rgba(240,246,255,${0.55 * a})`); gr.addColorStop(1, 'rgba(200,220,255,0)');
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.moveTo(SUN.x + Math.cos(an - 0.09) * SUN.r, SUN.y + Math.sin(an - 0.09) * SUN.r);
    ctx.lineTo(SUN.x + Math.cos(an) * len, SUN.y + Math.sin(an) * len);
    ctx.lineTo(SUN.x + Math.cos(an + 0.09) * SUN.r, SUN.y + Math.sin(an + 0.09) * SUN.r);
    ctx.closePath(); ctx.fill();
  }
  // a few red prominences peeking at the edge
  ctx.strokeStyle = `rgba(255,90,70,${0.85 * a})`; ctx.lineWidth = 9; ctx.lineCap = 'round';
  for (const [an, h] of [[-0.9, 40], [0.6, 30], [2.4, 46]]) {
    const x0 = SUN.x + Math.cos(an - 0.1) * SUN.r, y0 = SUN.y + Math.sin(an - 0.1) * SUN.r;
    const x1 = SUN.x + Math.cos(an + 0.1) * SUN.r, y1 = SUN.y + Math.sin(an + 0.1) * SUN.r;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(SUN.x + Math.cos(an) * (SUN.r + h * 1.9), SUN.y + Math.sin(an) * (SUN.r + h * 1.9), x1, y1); ctx.stroke();
  }
  ctx.restore();
}

function beatEclipse(g, t, T) {
  const ctx = g.ctx;
  // the sky darkens as the Moon covers the Sun
  const cover = g.p(t, 0.5, 4.8, 'inOutSine');
  backdrop(g, T, {
    seed: 'x3b1', c0: g.mix('#2a4a8a', '#02030c', cover), c1: g.mix('#e0a868', '#080a20', cover), stars: 260, starA: 0.1 + 0.9 * cover,
    neb: [{ seed: 'x3b1-n', colors: ['#03030c', '#141a52', '#2a3a9a'], a: 0.5 * cover, density: 0.6, spin: 0.004, x: 900, y: 450 }],
  });
  // sun, then moon sliding over it
  const sunA = 1 - 0.0 * cover;
  sunDisc(g, SUN.x, SUN.y, SUN.r, { t: T, alpha: sunA * (1 - 0.8 * cover), corona: 1 - cover });
  corona(g, g.p(t, 3.8, 5.4), T);
  const mx = SUN.x - 330 + 330 * cover;
  const moon = ctx.createRadialGradient(mx - 40, SUN.y - 40, 20, mx, SUN.y, SUN.r + 4);
  moon.addColorStop(0, '#1c2030'); moon.addColorStop(1, '#05060c');
  ctx.fillStyle = moon;
  ctx.beginPath(); ctx.arc(mx, SUN.y, SUN.r + 3, 0, TAU); ctx.fill();
  ctx.strokeStyle = `rgba(255,236,200,${0.25 + 0.3 * cover})`; ctx.lineWidth = 3; ctx.stroke();
  chip(g, '1868 · nhật thực toàn phần', SUN.x, 800, { alpha: win(g, t, 0.8, 0.8), border: '#ffd27a', size: 38, icon: '🌒' });
  // prism and the rainbow (sentence 2: 5.2 s)
  const pr = win(g, t, 5.4, 0.9);
  const px = 1100, py = 500;
  if (pr > 0) {
    // beam from the corona to the prism
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = pr * 0.9;
    const bg = ctx.createLinearGradient(SUN.x + SUN.r, 0, px - 40, 0);
    bg.addColorStop(0, 'rgba(255,255,255,0)'); bg.addColorStop(0.3, 'rgba(255,255,255,0.9)'); bg.addColorStop(1, 'rgba(255,255,255,0.95)');
    ctx.strokeStyle = bg; ctx.lineWidth = 12; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(SUN.x + SUN.r + 80, py); ctx.lineTo(px - 46, py + 8); ctx.stroke();
    ctx.restore();
    // prism
    ctx.save();
    ctx.globalAlpha = pr;
    ctx.translate(px, py);
    ctx.beginPath(); ctx.moveTo(-60, 80); ctx.lineTo(0, -92); ctx.lineTo(60, 80); ctx.closePath();
    const gl = ctx.createLinearGradient(-60, -90, 60, 80);
    gl.addColorStop(0, 'rgba(220,240,255,0.7)'); gl.addColorStop(1, 'rgba(150,190,255,0.35)');
    ctx.fillStyle = gl; ctx.fill();
    ctx.strokeStyle = 'rgba(240,250,255,0.9)'; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.restore();
    // fan of colours out of the prism
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = pr * 0.7;
    const cols = ['#ff3a3a', '#ff9a3a', '#ffe83a', '#3aff6a', '#3ab8ff', '#6a4aff', '#a03aff'];
    cols.forEach((c, i) => {
      ctx.strokeStyle = c; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(px + 38, py + 22); ctx.lineTo(1280, 400 + i * 40); ctx.stroke();
    });
    ctx.restore();
  }
  const sp = win(g, t, 6.4, 0.9);
  const blink = g.p(t, 7.0, 7.6);
  spectrum(g, 1200, 720, 640, 120, sp, T, { blink, quest: win(g, t, 7.2, 0.7, 11.0, 0.7) });
  chip(g, 'một vạch vàng lạ!', 1520, 825, { alpha: win(g, t, 7.6, 0.8), border: '#ffe04a', size: 36, icon: '❓' });
  // name (sentence 3: 12.4 s)
  const nm = win(g, t, 12.4, 0.9);
  if (nm > 0) {
    sunDisc(g, 1280, 230, 52, { t: T, alpha: nm, corona: 0.9 });
    g.text.label('HELI', 1480, 205, { size: 84, color: '#ffe04a', alpha: nm, weight: 800 });
    g.text.label('theo tên thần Mặt Trời Helios', 1480, 280, { size: 34, color: '#fff2d8', alpha: nm });
  }
  chip(g, 'Em có biết không?', 1100, 150, { alpha: win(g, t, 11.0, 0.6, 12.6, 0.6), border: '#ffe08a', size: 38, icon: '💡' });
  void rgba; void panel; void dashed; void pop;
}

// ---- b2 -----------------------------------------------------------------------------------
const BAL = ['#ff5a7a', '#ffd23a', '#4ad8ff', '#7aff9a', '#b07aff'];

function balloon(g, x, y, s, col, T, ph) {
  const ctx = g.ctx;
  const sw = Math.sin(T * 1.3 + ph) * 8 * s;
  ctx.save();
  ctx.translate(x + sw, y);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(0, 70 * s); for (let i = 1; i <= 8; i++) ctx.lineTo(Math.sin(i * 0.8 + T * 2 + ph) * 8, 70 * s + i * 22 * s); ctx.stroke();
  const gr = ctx.createRadialGradient(-22 * s, -30 * s, 6, 0, 0, 80 * s);
  gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.25, col); gr.addColorStop(1, g.mix(col, '#000000', 0.45));
  ctx.fillStyle = gr;
  ctx.beginPath(); ctx.ellipse(0, 0, 56 * s, 70 * s, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = g.mix(col, '#000000', 0.3);
  ctx.beginPath(); ctx.moveTo(0, 68 * s); ctx.lineTo(-9 * s, 84 * s); ctx.lineTo(9 * s, 84 * s); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(-22 * s, -26 * s, 9 * s, 16 * s, 0.5, 0, TAU); ctx.fill();
  ctx.restore();
}

function beatEarth(g, t, T) {
  const ctx = g.ctx;
  backdrop(g, T, {
    seed: 'x3b2', c0: '#050a1e', c1: '#101a3c', stars: 200, starA: 0.6,
    neb: [{ seed: 'x3b2-n', colors: ['#03040c', '#14205a', '#3a5ab0'], a: 0.4, density: 0.58, spin: 0.003, x: 1000, y: 450 }],
  });
  // timeline 1868 -> 1895
  const tl = win(g, t, 0.3, 0.8);
  if (tl > 0) {
    ctx.save();
    ctx.globalAlpha = tl;
    ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(380, 190); ctx.lineTo(1540, 190); ctx.stroke();
    ctx.fillStyle = '#ffd27a'; ctx.beginPath(); ctx.arc(380, 190, 14, 0, TAU); ctx.arc(1540, 190, 14, 0, TAU); ctx.fill();
    ctx.restore();
    g.text.label('1868', 380, 148, { size: 40, color: '#fff2d8', alpha: tl });
    g.text.label('1895', 1540, 148, { size: 40, color: '#fff2d8', alpha: tl * win(g, t, 0.8, 0.8) });
    chip(g, '27 năm sau', 960, 190, { alpha: tl * win(g, t, 1.0, 0.8), border: '#ffd27a', size: 36 });
  }
  // lab bench, scientist, rock under the magnifier
  ctx.fillStyle = '#2a1c14'; ctx.fillRect(-100, 790, 2200, 300);
  ctx.fillStyle = '#4a3220'; ctx.fillRect(-100, 780, 2200, 20);
  const lab = win(g, t, 0.8, 0.9);
  contact(g, 520, 786, 150, 0.6 * lab);
  adult(g, 230, 790, 330, { alpha: lab, flip: 1, color: '#d8c8b0', rim: 'rgba(255,170,90,0.9)' });
  // rock
  ctx.save();
  ctx.globalAlpha = lab;
  ctx.translate(520, 780);
  ctx.beginPath(); ctx.moveTo(-110, 0); ctx.lineTo(-90, -70); ctx.lineTo(-30, -110); ctx.lineTo(50, -96); ctx.lineTo(110, -40); ctx.lineTo(120, 0); ctx.closePath();
  const rg = ctx.createLinearGradient(0, -110, 0, 0);
  rg.addColorStop(0, '#8a7a6a'); rg.addColorStop(1, '#4a3e34');
  ctx.fillStyle = rg; ctx.fill();
  ctx.strokeStyle = '#2a221c'; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = 'rgba(255,230,180,0.45)';
  [[-50, -60], [10, -80], [60, -30], [-20, -20], [80, -64]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 5, 0, TAU); ctx.fill(); });
  ctx.restore();
  magnifier(g, 590, 600, 90, lab, 0.9 + 0.04 * Math.sin(T * 1.2));
  // the puff of gas (sentence 1: 0.3-7.3 s)
  const gas = win(g, t, 3.0, 0.8);
  for (let i = 0; i < 12; i++) {
    const ph = ((T * 0.22 + i / 12) % 1);
    const x = 520 + Math.sin(T * 1.4 + i * 1.7) * 36 + ph * (i % 2 ? 50 : -30), y = 700 - ph * 300;
    glowAt(g, x, y, 22 + ph * 40, '#bfe6ff', 0.5 * gas * (1 - ph));
  }
  chip(g, 'khí bay ra từ đá!', 520, 470, { alpha: win(g, t, 4.0, 0.8, 10.0, 0.8), border: '#bfe6ff', size: 36, icon: '💨' });
  // the same yellow line, now on Earth (sentence 2: 7.3 s)
  const sp = win(g, t, 7.4, 0.9);
  spectrum(g, 1180, 270, 600, 120, sp, T, { blink: 1 });
  chip(g, 'cùng một vạch vàng!', 1480, 440, { alpha: win(g, t, 8.0, 0.8), border: '#ffe04a', size: 40, icon: '✅' });
  // Earth (sentence 3: 11 s)
  const ea = win(g, t, 11.0, 0.9);
  if (ea > 0) {
    earthDot(g, 1500, 640, 78, { alpha: ea });
    chip(g, 'heli có cả trên Trái Đất', 1500, 760, { alpha: ea, border: '#7ab8ff', size: 32 });
  }
  // balloons rise (sentence 4: 13.9 s)
  BAL.forEach((c, i) => {
    const t0 = 13.9 + i * 0.5;
    const k = g.p(t, t0, t0 + 4.5, 'inOutSine');
    const a = g.p(t, t0, t0 + 0.4);
    if (a <= 0) return;
    const x = 700 + i * 120 + Math.sin(i * 2.1) * 30, y = 700 - 380 * k - (i % 2) * 40;
    balloon(g, x, y, 0.62 + (i % 3) * 0.06, c, T, i);
    pop(g, x, y + 600 * (1 - a), t - t0, c, 24);
  });
  chip(g, 'heli nhẹ hơn không khí', 900, 840, { alpha: win(g, t, 14.2, 0.8), border: '#ffd27a', size: 34, icon: '🎈' });
  // pie (sentence 5: 18.8 s)
  const pa = win(g, t, 18.9, 0.9);
  pie(g, 1180, 650, 100, 0.25, '#ffe04a', '#5a7ae0', pa, { title: 'heli ≈ 1/4 chất thường', s1: 'heli', s2: '', size: 30 });
  void rgba; void panel; void sunDisc;
}

// ---------------------------------------------------------------------------------------
export default {
  id: 'c01s02x3',
  images: {},
  ambient: { name: 'hum', vol: 0.07 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Bấm vào vầng sáng đầu tiên!', hotspot: { x: 560, y: 450 },
      sfx: [{ at: 0.3, name: 'hum', opts: { dur: 5, vol: 0.2, pitch: 0.8 } }, { at: 4.8, name: 'chime', opts: { vol: 0.3, pitch: 0.8 } }, { at: 7.4, name: 'sparkle', opts: { vol: 0.35 } }, { at: 7.8, name: 'pop', opts: { vol: 0.3, pitch: 1.4 } }, { at: 12.6, name: 'chime', opts: { vol: 0.4 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Bấm vào vạch vàng!', hotspot: { x: 1500, y: 700 },
      sfx: [{ at: 3.0, name: 'hum', opts: { dur: 3, vol: 0.15, pitch: 1.5 } }, { at: 7.6, name: 'chime', opts: { vol: 0.35 } }, { at: 14.0, name: 'pop', opts: { vol: 0.4 } }, { at: 14.5, name: 'pop', opts: { vol: 0.4, pitch: 1.2 } }, { at: 15.0, name: 'pop', opts: { vol: 0.4, pitch: 1.4 } }, { at: 15.6, name: 'sparkle', opts: { vol: 0.35 } }, { at: 19.0, name: 'chime', opts: { vol: 0.3, pitch: 1.2 } }] },
  ],
  render(g, b, t) {
    const T = g.time;
    const tt = b < 0 ? 0 : t;
    const d = g.drift(T, 'x7', 0.012);
    g.camera({ x: d.x, y: d.y, zoom: d.zoom }, () => {
      if (b <= 0) beatEclipse(g, tt, T);
      else beatEarth(g, tt, T);
    });
    if (b <= 0) plate(g, b, t, 'Heli', 'Tìm thấy trên Mặt Trời trước', 5);
    else plate(g, b, t, 'Heli trên Trái Đất', 'Năm 1895', 4);
  },
};
