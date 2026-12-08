/**
 * scenes/c01/s01x3.js — explore c01s01x3 "Lịch vũ trụ: cả lịch sử trong một năm" (parent: c01s01).
 *
 * Role:      b1 13,8 tỷ năm squeezed into one wall calendar: the cover page flips (stop-motion) to
 *            January, "1 tháng 1, 0 giờ" flashes = Vụ Nổ Lớn, one day ≈ 38 triệu năm, first blue stars
 *            switch on a few days later · b2 pages race: early September (Sun + Earth), late September
 *            (first tiny life), 25/12 a Brachiosaurus silhouette walks across the page, 30/12 an asteroid
 *            streak hits and the dinosaurs fade · b3 the camera dives into 31/12: a clock runs to
 *            23:48 (modern humans), then the last 6 seconds (Văn Lang, bronze drum), midnight chime;
 *            "100 năm = chưa tới 1/4 giây".
 * Inputs:    scene contract (spec §3.1); image c05/brachiosaurus (silhouette only). Event times follow the
 *            narration of content/explore/c01.json (mp3 18.2 / 19.9 / 19.7 s). Helpers: ./_explore_wp1.js.
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic; the calendar is a schematic (no real weekdays are shown, only a
 *            7-column grid); dates follow the storyboard guard-rails ("khoảng"); asteroid + dinosaur
 *            fade is a gentle streak and fading silhouette, never a death scene.
 * Failure:   missing brachiosaurus image -> the engine placeholder; `smoke --check c01s01x3` must PASS.
 */
import { TAU, rgba, glowAt, backdrop, chip, panel, plate, rrect, win, stepP, pop, child, adult, earthDot, sunDisc, arrow } from './_explore_wp1.js';

const DUR = [12, 12, 12];
const PG = { x: 470, y: 190, w: 820, h: 640 };
const MONTHS = [null, ['THÁNG 1', 31], ['THÁNG 2', 28], ['THÁNG 3', 31], ['THÁNG 4', 30], ['THÁNG 5', 31], ['THÁNG 6', 30], ['THÁNG 7', 31], ['THÁNG 8', 31], ['THÁNG 9', 30], ['THÁNG 10', 31], ['THÁNG 11', 30], ['THÁNG 12', 31]];

function cell(d) {
  const col = (d - 1) % 7, row = Math.floor((d - 1) / 7);
  const gx = PG.x + 20, gy = PG.y + 112, cw = (PG.w - 40) / 7, ch = (PG.h - 112 - 22) / 5;
  return { x: gx + col * cw, y: gy + row * ch, w: cw, h: ch, cx: gx + col * cw + cw / 2, cy: gy + row * ch + ch / 2 };
}

/** One calendar page (paper, rings, header, 7x5 grid). m = month 1..12 or 0 for the cover. */
function drawPage(g, m, T) {
  const ctx = g.ctx;
  const { x, y, w, h } = PG;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 14;
  const pg = ctx.createLinearGradient(0, y, 0, y + h);
  pg.addColorStop(0, '#fbf5e4'); pg.addColorStop(1, '#e8dcbc');
  ctx.fillStyle = pg;
  rrect(ctx, x, y, w, h, 22); ctx.fill();
  ctx.restore();
  ctx.save();
  // header band
  ctx.fillStyle = m === 0 ? '#2a4a8a' : '#c0402e';
  ctx.beginPath(); ctx.moveTo(x, y + 22); ctx.arcTo(x, y, x + 22, y, 22); ctx.lineTo(x + w - 22, y); ctx.arcTo(x + w, y, x + w, y + 22, 22); ctx.lineTo(x + w, y + 92); ctx.lineTo(x, y + 92); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(x, y + 70, w, 22);
  g.text.label(m === 0 ? 'LỊCH VŨ TRỤ' : MONTHS[m][0], x + w / 2, y + 52, { size: 54, color: '#fff7e6', shadow: false, weight: 800 });
  // binding rings
  for (let i = 0; i < 9; i++) {
    const rx = x + 70 + i * ((w - 140) / 8);
    ctx.fillStyle = '#20222c'; ctx.beginPath(); ctx.ellipse(rx, y + 2, 10, 14, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#9aa0b0'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(rx, y - 18); ctx.lineTo(rx, y + 16); ctx.stroke();
  }
  if (m === 0) {
    g.text.label('13,8 tỷ năm', x + w / 2, y + 250, { size: 96, color: '#1c2f66', shadow: false, weight: 800 });
    g.text.label('= 1 năm', x + w / 2, y + 360, { size: 80, color: '#c0402e', shadow: false, weight: 800 });
    g.text.label('12 tháng, 365 ngày', x + w / 2, y + 470, { size: 40, color: '#6b5a3a', shadow: false });
  } else {
    const n = MONTHS[m][1];
    ctx.strokeStyle = 'rgba(120,100,60,0.28)'; ctx.lineWidth = 2;
    for (let d = 1; d <= 35; d++) {
      const c = cell(d);
      ctx.strokeRect(c.x + 3, c.y + 3, c.w - 6, c.h - 6);
    }
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.font = '700 26px "Segoe UI", system-ui, sans-serif';
    for (let d = 1; d <= n; d++) {
      const c = cell(d);
      ctx.fillStyle = '#7a6844'; ctx.fillText(String(d), c.x + 10, c.y + 8);
    }
  }
  ctx.restore();
  void T;
}

/** Flip: while f in (0,1) the OLD page folds up (squashed toward the top, darkened) over the new one. */
function flipped(g, t, t0, dur, drawOld, drawNew, fps = 12) {
  const f = g.clamp((g.stepped(t, fps) - t0) / dur, 0, 1);
  if (f >= 1 || t < t0) { (t < t0 ? drawOld : drawNew)(); return; }
  drawNew();
  const ctx = g.ctx;
  ctx.save();
  ctx.translate(0, PG.y); ctx.scale(1, 1 - f); ctx.translate(0, -PG.y);
  drawOld();
  ctx.fillStyle = `rgba(30,20,10,${0.45 * f})`;
  rrect(ctx, PG.x, PG.y, PG.w, PG.h, 22); ctx.fill();
  ctx.restore();
}

function yearGrid(g, a, hi, T) {
  if (a <= 0) return;
  const x0 = 1430, y0 = 250, tw = 104, th = 74, gap = 12;
  g.text.label('Cả một năm', x0 + 2 * tw + 1.5 * gap, y0 - 46, { size: 34, color: '#e8f0ff', alpha: a });
  for (let i = 0; i < 12; i++) {
    const cx = x0 + (i % 4) * (tw + gap), cy = y0 + Math.floor(i / 4) * (th + gap);
    const on = i + 1 === hi;
    const ctx = g.ctx;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = on ? '#ffd27a' : 'rgba(240,232,210,0.85)';
    rrect(ctx, cx, cy, tw, th, 10); ctx.fill();
    ctx.fillStyle = on ? '#c0402e' : '#c0402e';
    ctx.fillRect(cx, cy, tw, 18);
    ctx.fillStyle = '#4a3c22'; ctx.font = '700 28px "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('T' + (i + 1), cx + tw / 2, cy + 46);
    ctx.restore();
    if (on) glowAt(g, cx + tw / 2, cy + th / 2, 90, '#ffd27a', 0.45 * a * (0.8 + 0.2 * Math.sin(T * 4)));
  }
}

function starCell(g, d, T, a, color = '#2a6aff') {
  const c = cell(d);
  const ph = d * 1.7;
  const ctx = g.ctx;
  const tw = 0.75 + 0.25 * Math.sin(T * 3 + ph);
  ctx.save();
  ctx.globalAlpha = a;
  const hg = ctx.createRadialGradient(c.cx, c.cy + 8, 2, c.cx, c.cy + 8, 40);
  hg.addColorStop(0, 'rgba(110,170,255,0.65)'); hg.addColorStop(1, 'rgba(110,170,255,0)');
  ctx.fillStyle = hg; ctx.fillRect(c.cx - 42, c.cy - 34, 84, 84);
  ctx.translate(c.cx, c.cy + 8); ctx.scale(tw, tw);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) { const r = i % 2 ? 6 : 19, an = (i / 8) * TAU - Math.PI / 2; ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r); }
  ctx.closePath();
  ctx.fillStyle = color; ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
}

// ---- b1 -----------------------------------------------------------------------------
function beatBang(g, t, T) {
  const ctx = g.ctx;
  backdrop(g, T, {
    seed: 'x3b1', c0: '#04061a', c1: '#0b1030', stars: 260,
    neb: [{ seed: 'x3b1-n', colors: ['#03030c', '#1a1a5a', '#4a3aa8', '#c07ab0'], a: 0.42, density: 0.58, spin: 0.004, x: 900, y: 500 }],
  });
  flipped(g, t, 5.0, 0.6, () => drawPage(g, 0, T), () => drawPage(g, 1, T));
  const jan = t >= 5.7;
  yearGrid(g, win(g, t, 0.5, 0.8), jan ? 1 : 0, T);
  chip(g, '13,8 tỷ năm = 1 năm', 1620, 600, { alpha: win(g, t, 1.5, 0.8), border: '#9fb4ff', size: 34 });
  if (!jan) return;
  const c1 = cell(1);
  // sentence 2 (6.1 s): 0 giờ ngày 1 tháng 1 = Vụ Nổ Lớn
  const k = win(g, t, 6.3, 0.5);
  if (k > 0) {
    const fl = g.p(t, 6.3, 6.5, 'outQuad') * (1 - g.p(t, 6.5, 8.0, 'inOutCubic'));
    const ctx2 = g.ctx;
    ctx2.save();
    ctx2.globalAlpha = k;
    ctx2.translate(c1.cx, c1.cy);
    ctx2.rotate(T * 0.3);
    ctx2.fillStyle = '#ff9a1a';
    ctx2.beginPath();
    for (let q = 0; q < 24; q++) { const r = (q % 2 ? 40 : 78 + 26 * fl) , an = (q / 24) * TAU; ctx2.lineTo(Math.cos(an) * r, Math.sin(an) * r); }
    ctx2.closePath(); ctx2.fill();
    ctx2.restore();
    glowAt(g, c1.cx, c1.cy, 150 + 120 * fl, '#fff0c0', 0.5 * fl);
    ctx.fillStyle = '#fff6d0'; ctx.beginPath(); ctx.arc(c1.cx, c1.cy, 20, 0, TAU); ctx.fill();
    chip(g, '0 giờ: Vụ Nổ Lớn!', 900, 140, { alpha: win(g, t, 6.6, 0.7), border: '#ffe08a', size: 40, icon: '💥' });
  }
  // sentence 3 (9.6 s): one day is about 38 million years
  const br = win(g, t, 9.6, 0.8);
  if (br > 0) {
    const c2 = cell(2);
    ctx.save();
    ctx.globalAlpha = br; ctx.strokeStyle = '#ff7a5a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.strokeRect(c2.x + 5, c2.y + 5, c2.w - 10, c2.h - 10);
    ctx.restore();
    chip(g, '1 ngày ≈ 38 triệu năm', 1620, 735, { alpha: br, border: '#ff7a5a', size: 36, icon: '⏳' });
    arrow(g, 1470, 700, c2.x + c2.w - 8, c2.y + c2.h / 2 + 24, { color: '#ff9a7a', w: 5, alpha: br * 0.8, head: 20 });
  }
  // sentence 4 (13.7 s): the first stars switch on a few days later
  for (let d = 3; d <= 6; d++) starCell(g, d, T, win(g, t, 13.9 + (d - 3) * 0.45, 0.5));
  chip(g, 'những ngôi sao đầu tiên!', cell(4).cx + 40, cell(4).cy + 126, { alpha: win(g, t, 14.4, 0.8), border: '#9fd0ff', size: 32, icon: '⭐' });
}

// ---- b2 -----------------------------------------------------------------------------
const SCHEDULE = [[-9, 1], [0.4, 2], [0.7, 3], [1.0, 4], [1.3, 5], [1.6, 6], [1.9, 7], [2.2, 8], [2.5, 9], [8.6, 10], [8.9, 11], [9.2, 12]];

function monthAt(t) {
  let i = 0;
  while (i + 1 < SCHEDULE.length && t >= SCHEDULE[i + 1][0]) i++;
  return { m: SCHEDULE[i][1], prev: i > 0 ? SCHEDULE[i - 1][1] : SCHEDULE[0][1], from: SCHEDULE[i][0] };
}

function brachioWalk(g, d0, p, a) {
  // silhouette walks along the row of 22..28
  const r0 = cell(22), r1 = cell(28);
  const x = r0.cx - 30 + (r1.cx - r0.cx + 60) * p;
  const y = cell(25).y + cell(25).h - 14;
  g.creature('brach', { x, y, length: 150, silhouette: 1, tint: '#3a3228', t: g.stepped(g.time, 10), alpha: a, walk: { hz: 1.4, amp: 0.02 }, tail: { amp: 0.03, hz: 0.8 } });
}

function beatPages(g, t, T) {
  const ctx = g.ctx;
  backdrop(g, T, {
    seed: 'x3b2', c0: '#04061a', c1: '#0b1030', stars: 240,
    neb: [{ seed: 'x3b1-n', colors: ['#03030c', '#1a1a5a', '#4a3aa8', '#c07ab0'], a: 0.42, density: 0.58, spin: 0.004, x: 900, y: 500 }],
  });
  const { m, prev, from } = monthAt(t);
  const pageOf = (mm) => () => {
    drawPage(g, mm, T);
    overlay(g, mm, t, T);
  };
  flipped(g, t, from, 0.28, pageOf(prev), pageOf(m), 14);
  yearGrid(g, 1, m, T);
    // captions (sentence by sentence)
  chip(g, 'Lật nhanh các trang nào!', 1620, 600, { alpha: win(g, t, 0.3, 0.5, 2.3, 0.5), border: '#9fb4ff', size: 34 });
  chip(g, 'Mặt Trời và Trái Đất ra đời', 1620, 600, { alpha: win(g, t, 2.9, 0.7, 5.6, 0.6), border: '#ffd27a', size: 32, icon: '🌍' });
  chip(g, 'sự sống tí hon đầu tiên', 1620, 600, { alpha: win(g, t, 6.2, 0.7, 8.3, 0.6), border: '#8affc8', size: 32, icon: '🌱' });
  chip(g, '25/12: khủng long xuất hiện', 1620, 600, { alpha: win(g, t, 9.9, 0.7, 13.0, 0.6), border: '#ffb36a', size: 32, icon: '🦕' });
  chip(g, '30/12: thiên thạch lao xuống', 1620, 600, { alpha: win(g, t, 13.3, 0.7), border: '#ff7a5a', size: 32, icon: '☄️' });
  void ctx;
}

function overlay(g, m, t, T) {
  const ctx = g.ctx;
  if (m === 1) { for (let d = 3; d <= 6; d++) starCell(g, d, T, 1); const c1 = cell(1); glowAt(g, c1.cx, c1.cy, 80, '#fff0c0', 0.6); }
  if (m === 9) {
    const a = win(g, t, 2.7, 0.8);
    const c = cell(2);
    sunDisc(g, c.cx - 6, c.cy + 6, 28, { corona: 0.7, alpha: a });
    earthDot(g, cell(4).cx - 10, cell(4).cy + 10, 15, { alpha: a });
    // life: green specks wiggle in the last days of the month
    const la = win(g, t, 6.0, 0.8);
    for (let d = 26; d <= 30; d++) {
      const cc = cell(d);
      for (let i = 0; i < 5; i++) {
        const px = cc.cx + Math.sin(T * 2 + i * 1.9 + d) * 22 + (i - 2) * 6, py = cc.cy + 10 + Math.cos(T * 2.3 + i * 2.4 + d) * 16;
        glowAt(g, px, py, 14, '#7affb0', 0.6 * la);
        ctx.fillStyle = `rgba(120,255,170,${0.9 * la})`; ctx.beginPath(); ctx.arc(px, py, 3.4, 0, TAU); ctx.fill();
      }
    }
  }
  if (m === 12) {
    const hit = 14.3;                                   // asteroid reaches 30/12
    const dinoA = (1 - g.p(t, hit, hit + 2.2, 'inOutCubic')) * win(g, t, 9.6, 0.6);
    const c25 = cell(25), c30 = cell(30);
    ctx.save();
    ctx.globalAlpha = win(g, t, 9.9, 0.6) * (1 - g.p(t, hit, hit + 1.5));
    ctx.strokeStyle = '#ffb36a'; ctx.lineWidth = 6;
    ctx.strokeRect(c25.x + 5, c25.y + 5, c25.w - 10, c25.h - 10);
    ctx.restore();
    brachioWalk(g, 22, g.p(t, 10.0, 13.2, 'inOutSine'), dinoA);
    // asteroid: a thin bright streak from the top right to the 30th
    const ap = g.p(t, 13.5, hit, 'inQuad');
    if (ap > 0 && t < hit + 0.05) {
      const sx = c30.cx + 560, sy = c30.cy - 560;
      const hx = sx + (c30.cx - sx) * ap, hy = sy + (c30.cy - sy) * ap;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const tg = ctx.createLinearGradient(hx, hy, hx + 160, hy - 160);
      tg.addColorStop(0, 'rgba(255,230,170,0.95)'); tg.addColorStop(1, 'rgba(255,120,40,0)');
      ctx.strokeStyle = tg; ctx.lineWidth = 9; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + 160, hy - 160); ctx.stroke();
      ctx.restore();
      glowAt(g, hx, hy, 40, '#fff2c0', 1);
    }
    if (t >= hit) {
      const age = t - hit;
      glowAt(g, c30.cx, c30.cy, 130 * (1 - g.p(age, 0.2, 2.2)) + 30, '#ffd08a', 0.9 * (1 - g.p(age, 0.2, 2.6)));
      ctx.fillStyle = 'rgba(70,40,20,0.7)'; ctx.beginPath(); ctx.arc(c30.cx, c30.cy + 6, 13, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#ff7a5a'; ctx.lineWidth = 5; ctx.strokeRect(c30.x + 5, c30.y + 5, c30.w - 10, c30.h - 10);
      pop(g, c30.cx, c30.cy, age, '#ffe0a0', 54);
    }
  }
}

// ---- b3 -----------------------------------------------------------------------------
const CK = { x: 700, y: 500, r: 290 };
const SECS = [[0, 0], [2.6, 0], [3.2, 0], [7.0, 85680], [9.0, 85680], [11.4, 86394], [17.6, 86400], [40, 86400]];

function clockSeconds(g, t) {
  const ts = g.stepped(t, 12);
  for (let i = 1; i < SECS.length; i++) {
    if (ts <= SECS[i][0]) {
      const [t0, s0] = SECS[i - 1], [t1, s1] = SECS[i];
      const k = (ts - t0) / Math.max(1e-6, t1 - t0);
      return s0 + (s1 - s0) * (i === 3 ? k * k * (3 - 2 * k) : k);
    }
  }
  return 86400;
}

function drawClock(g, S, T, a, t) {
  if (a <= 0) return;
  const ctx = g.ctx;
  const { x, y, r } = CK;
  ctx.save();
  ctx.globalAlpha = a;
  glowAt(g, x, y, r * 1.7, '#ffcf8a', 0.28);
  const fg = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  fg.addColorStop(0, '#fffaf0'); fg.addColorStop(1, '#e6d9bd');
  ctx.fillStyle = fg;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 16; ctx.stroke();
  ctx.strokeStyle = '#b8903a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y, r - 12, 0, TAU); ctx.stroke();
  for (let i = 0; i < 60; i++) {
    const an = (i / 60) * TAU - Math.PI / 2;
    const big = i % 5 === 0;
    ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = big ? 8 : 3;
    ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * (r - 24), y + Math.sin(an) * (r - 24)); ctx.lineTo(x + Math.cos(an) * (r - (big ? 52 : 38)), y + Math.sin(an) * (r - (big ? 52 : 38))); ctx.stroke();
  }
  ctx.fillStyle = '#3a2a1a'; ctx.font = '800 54px "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  [[12, 0, -1], [3, 1, 0], [6, 0, 1], [9, -1, 0]].forEach(([n, dx, dy]) => ctx.fillText(String(n), x + dx * (r - 92), y + dy * (r - 92) + 3));
  const hAng = ((S / 3600) % 12) / 12 * TAU - Math.PI / 2;
  const mAng = ((S / 60) % 60) / 60 * TAU - Math.PI / 2;
  const sAng = (S % 60) / 60 * TAU - Math.PI / 2;
  const hand = (an, len, w, col) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - Math.cos(an) * 24, y - Math.sin(an) * 24); ctx.lineTo(x + Math.cos(an) * len, y + Math.sin(an) * len); ctx.stroke(); };
  hand(hAng, r * 0.5, 16, '#2a1c10');
  hand(mAng, r * 0.74, 11, '#2a1c10');
  if (S > 86300) hand(sAng, r * 0.82, 5, '#d0301e');
  ctx.fillStyle = '#d0301e'; ctx.beginPath(); ctx.arc(x, y, 14, 0, TAU); ctx.fill();
  ctx.restore();
  void T; void t;
}

function drum(g, x, y, r, a, T) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = a;
  glowAt(g, x, y, r * 1.8, '#d8a64a', 0.3);
  const bg = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  bg.addColorStop(0, '#d8b45a'); bg.addColorStop(0.7, '#a07a2a'); bg.addColorStop(1, '#5a6a3a');
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#4a3a14'; ctx.lineWidth = 3;
  for (const f of [0.92, 0.78, 0.64, 0.5, 0.38]) { ctx.beginPath(); ctx.arc(x, y, r * f, 0, TAU); ctx.stroke(); }
  // ring of small ticks + the central star
  for (let i = 0; i < 36; i++) {
    const an = (i / 36) * TAU;
    ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * r * 0.66, y + Math.sin(an) * r * 0.66); ctx.lineTo(x + Math.cos(an) * r * 0.76, y + Math.sin(an) * r * 0.76); ctx.stroke();
  }
  ctx.fillStyle = '#f0d890';
  ctx.beginPath();
  for (let i = 0; i < 28; i++) { const rr = i % 2 ? r * 0.2 : r * 0.36, an = (i / 28) * TAU - Math.PI / 2; ctx.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  void T;
}

function beatClock(g, t, T) {
  const ctx = g.ctx;
  backdrop(g, T, {
    seed: 'x3b3', c0: '#04061a', c1: '#0e0f2c', stars: 260,
    neb: [{ seed: 'x3b3-n', colors: ['#03030c', '#241a5a', '#6a3aa8', '#ffb06a'], a: 0.4, density: 0.58, spin: 0.004, x: 1100, y: 500 }],
  });
  // dive into the 31st: the December page zooms away, the clock appears
  const dive = g.p(t, 0.3, 2.3, 'inOutCubic');
  if (dive < 1) {
    const c = cell(31);
    const zoom = 1 + 7 * dive;
    ctx.save();
    ctx.globalAlpha = 1 - g.p(t, 1.6, 2.4);
    ctx.translate(960, 540); ctx.scale(zoom, zoom); ctx.translate(-c.cx, -c.cy);
    drawPage(g, 12, T);
    ctx.strokeStyle = '#ffb36a'; ctx.lineWidth = 6 / zoom * 2; ctx.strokeRect(c.x + 5, c.y + 5, c.w - 10, c.h - 10);
    ctx.restore();
  }
  const S = clockSeconds(g, t);
  const ca = g.p(t, 1.6, 2.6);
  drawClock(g, S, T, ca, t);
  if (ca > 0) {
    g.text.label('31 tháng 12', CK.x, CK.y - CK.r - 52, { size: 48, color: '#ffe9c0', alpha: ca });
    // digital readout
    const hh = Math.floor(S / 3600), mm = Math.floor((S % 3600) / 60), ss = Math.floor(S % 60);
    const txt = S > 86300 ? `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}` : `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    chip(g, txt === '24:00:00' ? '00:00:00' : txt, 1380, 300, { alpha: ca, size: 70, border: '#ffcf8a', color: '#fff2d8' });
  }
  // modern humans appear (sentence 2: 23:48)
  const hum = win(g, t, 6.8, 0.8);
  if (hum > 0) {
    [[1250, 640, 150, 1], [1360, 650, 140, -1], [1480, 640, 148, 1]].forEach(([x, y, h, f], i) => adult(g, x, y, h * (0.9 + 0.1 * Math.sin(T + i)), { alpha: hum, flip: f, color: '#f0dcb8', rim: 'rgba(255,170,90,0.9)' }));
    chip(g, 'người hiện đại xuất hiện: 23 giờ 48 phút', 1370, 760, { alpha: win(g, t, 6.8, 0.8, 11.0, 0.6), border: '#ffb36a', size: 30 });
  }
  // the last six seconds: Văn Lang
  const vl = win(g, t, 11.4, 0.9);
  if (vl > 0) {
    const vx = 1560, vy = 560;
    drum(g, vx, vy, 130, vl, T);
    chip(g, 'Văn Lang — khoảng 2.700 năm trước', vx, vy + 200, { alpha: vl, border: '#d8a64a', size: 32, icon: '🥁' });
    chip(g, 'lúc ấy: 6 giây trước nửa đêm!', vx - 20, vy - 160, { alpha: vl, border: '#ff7a5a', size: 32, icon: '⏱️' });
  }
  // "100 năm" chip + midnight
  const em = win(g, t, 14.8, 0.9);
  if (em > 0) {
    child(g, 1090, 840, 110, { t: T, alpha: em, wave: true });
    chip(g, '100 năm = chưa tới 1/4 giây!', 1500, 850, { alpha: em, border: '#9fe8ff', size: 36, icon: '⏳' });
  }
  const mid = g.p(t, 17.5, 17.9, 'outQuad') * (1 - g.p(t, 17.9, 19.6, 'inOutCubic'));
  if (mid > 0) { glowAt(g, CK.x, CK.y, 520, '#fff2c0', 0.7 * mid); g.fx.rays(CK.x, CK.y, { count: 16, length: 600, alpha: 0.25 * mid, t: T, color: '#ffe9a8', spread: 0.05, seed: 8 }); }
  void rgba; void stepP; void panel;
}

// ---------------------------------------------------------------------------------------
export default {
  id: 'c01s01x3',
  images: { brach: 'c05/brachiosaurus' },
  ambient: { name: 'hum', vol: 0.08 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Bấm vào tờ lịch!', hotspot: { x: 960, y: 520 },
      sfx: [{ at: 5.1, name: 'whoosh', opts: { vol: 0.4 } }, { at: 6.3, name: 'boom', opts: { vol: 0.4 } }, { at: 9.7, name: 'chime', opts: { vol: 0.3 } }, { at: 13.9, name: 'sparkle', opts: { vol: 0.35 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Bấm để lật trang!', hotspot: { x: 600, y: 330 },
      sfx: [...[0.4, 0.7, 1.0, 1.3, 1.6, 1.9, 2.2, 8.6, 8.9, 9.2].map((at) => ({ at, name: 'whoosh', opts: { vol: 0.28, pitch: 1.2 } })),
        { at: 3.0, name: 'chime', opts: { vol: 0.3 } }, { at: 6.4, name: 'sparkle', opts: { vol: 0.3 } },
        ...[10.4, 11.4, 12.4].map((at) => ({ at, name: 'thud', opts: { size: 'big', vol: 0.3 } })), { at: 14.3, name: 'impact', opts: { vol: 0.35 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Bấm vào ngày 30 tháng 12!', hotspot: { x: 800, y: 700 },
      sfx: [{ at: 0.4, name: 'whoosh', opts: { vol: 0.4 } }, { at: 3.0, name: 'hum', opts: { dur: 4, vol: 0.25 } }, { at: 7.0, name: 'pop', opts: { vol: 0.35 } }, { at: 11.6, name: 'hum', opts: { dur: 6, vol: 0.2, pitch: 1.3 } }, { at: 17.6, name: 'chime', opts: { vol: 0.5 } }] },
  ],
  render(g, b, t) {
    const T = g.time;
    const tt = b < 0 ? 0 : t;
    const d = g.drift(T, 'x3', 0.012);
    g.camera({ x: d.x, y: d.y, zoom: d.zoom }, () => {
      if (b <= 0) beatBang(g, tt, T);
      else if (b === 1) beatPages(g, tt, T);
      else beatClock(g, tt, T);
    });
    if (b <= 0) plate(g, b, t, 'Lịch vũ trụ', 'Cả lịch sử trong một năm', 5);
    else if (b === 1) plate(g, b, t, 'Lật trang lịch', 'Từ tháng 1 đến cuối tháng 12', 4);
    else plate(g, b, t, 'Ngày cuối năm', '31 tháng 12', 4);
  },
};
