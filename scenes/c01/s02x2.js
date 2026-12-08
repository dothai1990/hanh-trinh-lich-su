/**
 * scenes/c01/s02x2.js — explore c01s02x2 "Tiếng rè bí ẩn và lũ bồ câu" (parent: c01s02).
 *
 * Role:      b1 (REVEAL beat, cover 'dust') the huge Holmdel horn antenna photo (1964, New Jersey) is under
 *            the dust until the child wipes it; then two scientists with headphones and a waveform that
 *            never goes flat ("rè rè rè") · b2 pigeons fly out, a brush scrubs the horn, yet the hiss
 *            stays and comes from every direction of the sky dome → a light bulb: "Ánh sáng đầu tiên của
 *            vũ trụ!", a gold medal "Giải Nobel 1978" · b3 three satellites (COBE 1989, WMAP 2001,
 *            Planck 2009) fly by; the oval map of the first light sharpens in three stop-motion steps.
 * Inputs:    scene contract (spec §3.1); image c01/horn_antenna (NASA photo, B&W; tinted warm in code).
 *            Event times follow the narration of content/explore/c01.json (mp3 16.4 / 23.3 / 23.0 s);
 *            b1 narration + animation start only AFTER the wipe (engine reveal contract), the frame at
 *            t = 0 of b1 already shows the photo (the cover lies on top of it).
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic (noise tables from g.rng in init); the CMB map is a code-drawn
 *            Mollweide-like oval built from the parent's value-noise recipe at three detail levels
 *            (copied from scenes/c01/s02.js: makeNoise3, cmbColor, the oval projection), baked in init;
 *            facts: Penzias & Wilson 1964-65, Nobel 1978, COBE 1989, WMAP 2001, Planck 2009.
 * Failure:   missing photo -> engine placeholder; `smoke --check c01s02x2` must PASS without warnings.
 */
import { TAU, rgba, glowAt, backdrop, chip, panel, plate, rrect, win, dashed, arrow, pop, drawPhoto, adult, pigeon } from './_explore_wp1.js';

const DUR = [12, 12, 12];

// ---- the photo, graded -----------------------------------------------------------------
function photo(g, mode, T, extra = {}) {
  const ctx = g.ctx;
  const im = g.img('horn');
  drawPhoto(g, im, { u: 0.5, v: 0.457, zoom: 1.0 + (extra.zoom || 0) });
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = mode === 'warm' ? '#ffd9a4' : '#6a7aa8';
  ctx.globalAlpha = mode === 'warm' ? 0.78 : 0.9;
  ctx.fillRect(0, 0, 1920, 1080);
  ctx.restore();
  // top/bottom shading so overlays and subtitles stay readable
  const tg = ctx.createLinearGradient(0, 0, 0, 1080);
  tg.addColorStop(0, 'rgba(8,10,24,0.55)'); tg.addColorStop(0.3, 'rgba(8,10,24,0)'); tg.addColorStop(0.75, 'rgba(8,10,24,0)'); tg.addColorStop(1, 'rgba(8,10,24,0.7)');
  ctx.fillStyle = tg;
  ctx.fillRect(0, 0, 1920, 1080);
  if (mode === 'warm') {
    glowAt(g, 1500, 360, 700, '#ffc070', 0.10 + 0.03 * Math.sin(T * 0.8));
    g.fx.fall({ seed: 'x2b1-dust', count: 40, t: T, kind: 'dust', alpha: 0.5, wind: 10 });
  }
}

// ---- waveform panel ------------------------------------------------------------------------
function wavePanel(g, S, T, x, y, w, h, a, hiss = 1) {
  if (a <= 0) return;
  const ctx = g.ctx;
  panel(g, x, y, w, h, { alpha: a, border: '#7affb0', fill: 'rgba(4,16,10,0.82)' });
  ctx.save();
  ctx.globalAlpha = a;
  ctx.strokeStyle = 'rgba(122,255,176,0.18)'; ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x + 14, y + (h * i) / 4); ctx.lineTo(x + w - 14, y + (h * i) / 4); ctx.stroke(); }
  ctx.strokeStyle = '#7affb0'; ctx.lineWidth = 3; ctx.lineJoin = 'round';
  ctx.shadowColor = '#7affb0'; ctx.shadowBlur = 10;
  ctx.beginPath();
  const off = Math.floor(T * 22);
  for (let i = 0; i <= 90; i++) {
    const n = S.noise[(i * 3 + off) % S.noise.length], n2 = S.noise[(i * 7 + off * 2 + 11) % S.noise.length];
    const px = x + 18 + (i / 90) * (w - 36), py = y + h / 2 + ((n - 0.5) * 1.5 + (n2 - 0.5) * 0.6) * (h * 0.42) * hiss;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
  g.text.label('rè rè rè…', x + w / 2, y - 26, { size: 34, color: '#b8ffd8', alpha: a });
}

function headphones(g, x, y, r, a, T) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.strokeStyle = '#e8ecf8'; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(x, y - 2, r, Math.PI * 1.02, Math.PI * 1.98); ctx.stroke();
  ctx.fillStyle = '#e8ecf8';
  ctx.beginPath(); ctx.ellipse(x - r, y, 4.5, 8, 0, 0, TAU); ctx.ellipse(x + r, y, 4.5, 8, 0, 0, TAU); ctx.fill();
  ctx.restore();
  glowAt(g, x, y, r * 2.4 + 6 * Math.sin(T * 4), '#ffe9a8', 0.22 * a);
}

// ---- b1 -----------------------------------------------------------------------------------
const SCI = [[791, 700], [824, 724]];            // the two men on the platform (screen px at zoom 1)
const PIG = [[1196, 236, 1], [1288, 214, -1]];   // perched on the horn's rim

function beatHorn(g, S, t, T) {
  photo(g, 'warm', T);
  // pigeons on the rim
  PIG.forEach(([x, y, f], i) => pigeon(g, x, y, 72, { face: f, peck: Math.max(0, Math.sin(g.stepped(T, 5) * 3 + i * 2)) }));
  // scientists: headphones + highlight rings
  const hp = win(g, t, 0.6, 0.8);
  SCI.forEach(([x, y]) => headphones(g, x, y, 17, hp, T));
  const lab = win(g, t, 4.3, 0.8);
  if (lab > 0) {
    chip(g, '1964 · New Jersey, nước Mỹ', 400, 800, { alpha: lab, border: '#ffcf8a', size: 36, icon: '📍' });
    g.text.label('hai nhà khoa học nghe tín hiệu', 470, 700, { size: 32, color: '#fff2d8', alpha: lab, box: true, line: { x: 760, y: 700 } });
  }
  wavePanel(g, S, T, 90, 210, 560, 150, win(g, t, 4.6, 0.9), 1);
  chip(g, 'tiếng rè không lúc nào hết!', 370, 440, { alpha: win(g, t, 12.2, 0.8), border: '#7affb0', size: 34 });
}

// ---- b2 -----------------------------------------------------------------------------------
const MOUTH = [1560, 330];

function brush(g, x, y, ang, a, sc = 1) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(x, y); ctx.rotate(ang); ctx.scale(sc, sc);
  ctx.fillStyle = '#7a4a24'; rrect(ctx, -20, -90, 40, 100, 14); ctx.fill();
  ctx.fillStyle = '#e8c85a'; rrect(ctx, -34, 4, 68, 32, 6); ctx.fill();
  ctx.strokeStyle = '#a07a1a'; ctx.lineWidth = 3;
  for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 9, 36); ctx.lineTo(i * 9 + 1, 52); ctx.stroke(); }
  ctx.restore();
}

function dome(g, a, T) {
  if (a <= 0) return;
  const ctx = g.ctx;
  const cx = 1060, cy = 760, rx = 920, ry = 640;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.strokeStyle = 'rgba(160,190,255,0.55)'; ctx.lineWidth = 4; ctx.setLineDash([16, 12]); ctx.lineDashOffset = -T * 14;
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, Math.PI, 0); ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
  // hiss arrows drifting inward from every direction of the dome
  for (let i = 0; i < 15; i++) {
    const an = Math.PI + 0.12 + (i / 14) * (Math.PI - 0.24);
    const ph = (T * 0.45 + i * 0.137) % 1;
    const sx = cx + Math.cos(an) * rx, sy = cy + Math.sin(an) * ry;
    const ex = cx + Math.cos(an) * rx * 0.62, ey = cy + Math.sin(an) * ry * 0.62;
    const k0 = ph, k1 = Math.min(1, ph + 0.34);
    arrow(g, sx + (ex - sx) * k0, sy + (ey - sy) * k0, sx + (ex - sx) * k1, sy + (ey - sy) * k1, { color: '#cfe0ff', w: 5, alpha: a * Math.sin(ph * Math.PI), head: 18 });
  }
}

function bulb(g, x, y, a, T) {
  if (a <= 0) return;
  const ctx = g.ctx;
  glowAt(g, x, y, 380, '#fff0b0', 0.55 * a);
  g.fx.rays(x, y, { count: 16, length: 380, alpha: 0.35 * a, t: T, color: '#fff0b0', spread: 0.05, seed: 6 });
  ctx.save();
  ctx.globalAlpha = a;
  const gr = ctx.createRadialGradient(x - 14, y - 16, 6, x, y, 62);
  gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.6, '#fff0a0'); gr.addColorStop(1, '#ffc840');
  ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, 62, 0, TAU); ctx.fill();
  ctx.fillStyle = '#8a8f9c'; rrect(ctx, x - 26, y + 56, 52, 22, 5); ctx.fill();
  ctx.fillStyle = '#6a6f7c'; rrect(ctx, x - 22, y + 76, 44, 16, 5); ctx.fill();
  ctx.strokeStyle = '#d88a1a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - 14, y + 56); ctx.quadraticCurveTo(x - 8, y + 10, x, y + 30); ctx.quadraticCurveTo(x + 8, y + 10, x + 14, y + 56); ctx.stroke();
  ctx.restore();
}

function medal(g, x, y, a, T) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = '#2a4aa8';
  ctx.beginPath(); ctx.moveTo(x - 50, y - 130); ctx.lineTo(x - 8, y - 20); ctx.lineTo(x + 40, y - 20); ctx.lineTo(x + 6, y - 130); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c8321e';
  ctx.beginPath(); ctx.moveTo(x + 6, y - 130); ctx.lineTo(x + 40, y - 20); ctx.lineTo(x + 78, y - 20); ctx.lineTo(x + 54, y - 130); ctx.closePath(); ctx.fill();
  const gr = ctx.createRadialGradient(x - 20, y + 4, 8, x, y + 30, 82);
  gr.addColorStop(0, '#fff2a8'); gr.addColorStop(0.5, '#e8b83a'); gr.addColorStop(1, '#9a6a14');
  ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x + 16, y + 26, 78, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#8a5a10'; ctx.lineWidth = 5; ctx.stroke();
  ctx.strokeStyle = 'rgba(120,80,16,0.55)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x + 16, y + 26, 56, 0, TAU); ctx.stroke();
  ctx.fillStyle = '#8a5a10'; ctx.font = '800 38px "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('1978', x + 16, y + 28);
  ctx.restore();
  // glint
  const gl = (T * 0.8) % 1.6;
  if (gl < 0.5) { glowAt(g, x - 20 + gl * 120, y - 4 + gl * 40, 36, '#ffffff', 0.9 * (1 - gl * 2) * a); }
}

function beatHiss(g, S, t, T) {
  photo(g, 'dusk', T);
  const ctx = g.ctx;
  // pigeons (2 perched + 1 inside) fly out of the horn
  const fly = (i, t0) => {
    const k = g.p(t, t0, t0 + 3.2, 'inOutSine');
    const sx = i < 2 ? PIG[i][0] : MOUTH[0] - 40, sy = i < 2 ? PIG[i][1] + 20 : MOUTH[1] + 60;
    const ex = [-100, 700, 300][i], ey = [60, -80, 140][i];
    const x = sx + (ex - sx) * k + Math.sin(T * 3 + i) * 12 * (k > 0 && k < 1 ? 1 : 0), y = sy + (ey - sy) * k - 160 * Math.sin(k * Math.PI);
    if (k >= 1) return;
    pigeon(g, x, y, 54, { flying: k > 0.02, flap: g.stepped(T, 12) * 3 + i, face: ex < sx ? -1 : 1, peck: k > 0 ? 0 : Math.max(0, Math.sin(g.stepped(T, 5) * 3)) });
  };
  fly(0, 0.7); fly(1, 1.1); fly(2, 1.5);
  chip(g, 'Hai ông nghi có bồ câu làm tổ…', 500, 780, { alpha: win(g, t, 0.4, 0.7, 4.0, 0.6), border: '#ffcf8a', size: 34, icon: '🕊️' });
  chip(g, 'Em có biết không?', 960, 130, { alpha: win(g, t, 4.5, 0.6, 6.4, 0.6), border: '#ffe08a', size: 40, icon: '💡' });
  // the scrub (sentence 3: 6.1 – 12.4 s)
  const sc = win(g, t, 6.2, 0.7, 12.0, 0.8);
  if (sc > 0) {
    const k = g.stepped(T, 8);
    const bx = 1180 + 130 * Math.sin(k * 5), by = 520 + 20 * Math.sin(k * 9);
    brush(g, bx, by, -0.5 + 0.2 * Math.sin(k * 5), sc, 1.7);
    for (let i = 0; i < 6; i++) glowAt(g, bx - 40 + i * 14 + Math.sin(k * 3 + i) * 10, by + 70 + Math.cos(k * 4 + i) * 12, 14, '#cfe8ff', 0.7 * sc);
    chip(g, 'cọ sạch cả phân chim…', 1180, 420, { alpha: sc, border: '#cfe8ff', size: 34, icon: '🧽' });
    chip(g, '…vậy mà tiếng rè vẫn còn!', 1180, 700, { alpha: win(g, t, 9.5, 0.8, 12.0, 0.8), border: '#7affb0', size: 36 });
  }
  wavePanel(g, S, T, 90, 210, 560, 150, win(g, t, 6.0, 0.9), 1);
  // from every direction (sentence 4: 12.6 s)
  dome(g, win(g, t, 12.6, 1.0), T);
  const dn = win(g, t, 12.8, 0.8);
  if (dn > 0) {
    glowAt(g, 220, 560, 90, '#ffd070', 0.5 * dn); ctx.fillStyle = `rgba(255,214,120,${dn})`; ctx.beginPath(); ctx.arc(220, 560, 28, 0, TAU); ctx.fill();
    glowAt(g, 1780, 560, 80, '#cfe0ff', 0.45 * dn); ctx.fillStyle = `rgba(230,240,255,${dn})`; ctx.beginPath(); ctx.arc(1780, 560, 26, 0, TAU); ctx.fill();
    ctx.fillStyle = `rgba(20,30,60,${dn})`; ctx.beginPath(); ctx.arc(1792, 552, 22, 0, TAU); ctx.fill();
    chip(g, 'từ mọi hướng, ngày và đêm', 960, 130, { alpha: dn, border: '#cfe0ff', size: 38 });
  }
  // light bulb (sentence 5: 15.5 s)
  const bl = win(g, t, 15.6, 0.7, 19.5, 0.8);
  if (bl > 0) {
    g.fx.flash(0.35 * g.p(t, 15.6, 15.9, 'outQuad') * (1 - g.p(t, 15.9, 17, 'inOutCubic')), '#fff4c8');
    bulb(g, 960, 330, bl, T);
    chip(g, 'Ánh sáng đầu tiên của vũ trụ!', 960, 520, { alpha: win(g, t, 16.2, 0.8, 19.5, 0.8), border: '#ffe08a', size: 46, icon: '✨' });
  }
  // Nobel (sentence 6: 19.5 s)
  const nb = win(g, t, 19.6, 0.9);
  if (nb > 0) {
    panel(g, 640, 190, 640, 520, { alpha: nb * 0.9, border: '#e8b83a' });
    medal(g, 960, 360, nb, T);
    chip(g, 'Giải Nobel 1978', 960, 600, { alpha: nb, border: '#e8b83a', size: 44, icon: '🏅' });
    g.text.label('Arno Penzias và Robert Wilson', 960, 664, { size: 34, color: '#fff2d8', alpha: nb });
  }
  void adult;
}

// ---- b3: the CMB map in three steps ----------------------------------------------------------
// Value-noise + colour ramp + oval projection copied from scenes/c01/s02.js (the parent's cmbLayer).
function makeNoise3(r) {
  const P = 32;
  const v = new Float32Array(P * P * P);
  for (let i = 0; i < v.length; i++) v[i] = r();
  const sm = (x) => x * x * (3 - 2 * x);
  const at = (x, y, z) => v[(x & 31) + P * ((y & 31) + P * (z & 31))];
  return (x, y, z) => {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    const xf = sm(x - xi), yf = sm(y - yi), zf = sm(z - zi);
    const l = (a, b, k) => a + (b - a) * k;
    return l(
      l(l(at(xi, yi, zi), at(xi + 1, yi, zi), xf), l(at(xi, yi + 1, zi), at(xi + 1, yi + 1, zi), xf), yf),
      l(l(at(xi, yi, zi + 1), at(xi + 1, yi, zi + 1), xf), l(at(xi, yi + 1, zi + 1), at(xi + 1, yi + 1, zi + 1), xf), yf),
      zf);
  };
}
const CMB_STOPS = [[0, 14, 28, 120], [0.18, 40, 100, 220], [0.36, 140, 205, 238], [0.5, 245, 240, 216], [0.66, 255, 198, 90], [0.82, 232, 82, 42], [1, 130, 22, 8]];
function cmbColor(v) {
  v = Math.max(0, Math.min(1, v));
  for (let i = 1; i < CMB_STOPS.length; i++) {
    if (v <= CMB_STOPS[i][0]) {
      const a = CMB_STOPS[i - 1], b = CMB_STOPS[i], k = (v - a[0]) / (b[0] - a[0]);
      return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k];
    }
  }
  return [130, 22, 8];
}
const MAP_W = 1000, MAP_H = 500, MAP_CX = 1130, MAP_CY = 540;
const LEVELS = [{ w: 56, h: 28, oct: 2, amp: 2.2 }, { w: 220, h: 110, oct: 3, amp: 2.5 }, { w: 800, h: 400, oct: 5, amp: 2.7 }];

function cmbLevel(g, k) {
  const L = LEVELS[k];
  return g.layer('c01s02x2:cmb' + k, MAP_W, MAP_H, (c) => {
    const { w, h } = L;
    const tmp = c.canvas.ownerDocument.createElement('canvas');
    tmp.width = w; tmp.height = h;
    const tc = tmp.getContext('2d');
    const img = tc.createImageData(w, h);
    const n1 = makeNoise3(g.rng('cmb1'));
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const X = ((i + 0.5) / w - 0.5) * 2 * 2 * Math.SQRT2;
        const Y = (0.5 - (j + 0.5) / h) * 2 * Math.SQRT2;
        const sT = Y / Math.SQRT2;
        const idx = (j * w + i) * 4;
        const e = (X * X) / 8 + (Y * Y) / 2;
        if (e >= 1.05 || Math.abs(sT) >= 1) { img.data[idx + 3] = 0; continue; }
        const th = Math.asin(Math.max(-1, Math.min(1, sT)));
        const lat = Math.asin((2 * th + Math.sin(2 * th)) / Math.PI);
        const cth = Math.cos(th);
        const lon = cth < 1e-6 ? 0 : (Math.PI * X) / (2 * Math.SQRT2 * cth);
        const x = Math.cos(lat) * Math.cos(lon), y = Math.sin(lat), z = Math.cos(lat) * Math.sin(lon);
        let s = 0, a = 0.5, f = 3.0, nrm = 0;
        for (let o = 0; o < L.oct; o++) { s += a * n1(x * f + 7, y * f + 3, z * f + 11); nrm += a; a *= 0.62; f *= 2.05; }
        const v = (s / nrm - 0.5) * L.amp + 0.5;
        const [r, gg, b] = cmbColor(v);
        img.data[idx] = r; img.data[idx + 1] = gg; img.data[idx + 2] = b;
        img.data[idx + 3] = e >= 1 ? 0 : 255;
      }
    }
    tc.putImageData(img, 0, 0);
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    c.drawImage(tmp, 0, 0, MAP_W, MAP_H);
  });
}

function satellite(g, x, y, s, kind, T, a = 1) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(0.12 * Math.sin(T * 1.3));
  const wing = (sx) => {
    ctx.fillStyle = '#1a3a8a'; ctx.strokeStyle = '#8ab0f0'; ctx.lineWidth = 2;
    ctx.fillRect(sx, -22, 76, 44); ctx.strokeRect(sx, -22, 76, 44);
    ctx.beginPath(); for (let i = 1; i < 4; i++) { ctx.moveTo(sx + i * 19, -22); ctx.lineTo(sx + i * 19, 22); } ctx.moveTo(sx, 0); ctx.lineTo(sx + 76, 0); ctx.stroke();
  };
  wing(-130); wing(54);
  const bg = ctx.createLinearGradient(-50, 0, 50, 0);
  bg.addColorStop(0, '#b88a2a'); bg.addColorStop(0.5, '#f0d070'); bg.addColorStop(1, '#a87a1a');
  ctx.fillStyle = bg;
  if (kind === 0) { rrect(ctx, -46, -40, 92, 84, 12); ctx.fill(); }           // COBE: boxy drum
  else if (kind === 1) { ctx.beginPath(); ctx.moveTo(-50, 36); ctx.lineTo(-30, -36); ctx.lineTo(30, -36); ctx.lineTo(50, 36); ctx.closePath(); ctx.fill(); }   // WMAP: trapezoid
  else { ctx.beginPath(); ctx.arc(0, 0, 50, 0, TAU); ctx.fill(); }              // Planck: round
  ctx.fillStyle = '#d8dce8';
  ctx.beginPath(); ctx.ellipse(0, -52, 30, 12, 0, 0, TAU); ctx.fill();
  ctx.restore();
}

function beatMaps(g, S, t, T) {
  const ctx = g.ctx;
  backdrop(g, T, {
    seed: 'x2b3', c0: '#03040e', c1: '#080a24', stars: 300,
    neb: [{ seed: 'x2b3-n', colors: ['#03030c', '#141a52', '#2a3a9a'], a: 0.45, density: 0.6, spin: 0.004, x: 900, y: 500 }],
  });
  // map frame
  const mf = win(g, t, 0.6, 1.0);
  const cx = MAP_CX, cy = MAP_CY;
  g.text.label('Bản đồ ánh sáng đầu tiên của vũ trụ', cx, cy - MAP_H / 2 - 56, { size: 40, color: '#fff2d8', alpha: mf });
  ctx.save();
  ctx.globalAlpha = mf;
  ctx.fillStyle = 'rgba(10,14,40,0.7)';
  ctx.beginPath(); ctx.ellipse(cx, cy, MAP_W / 2 + 10, MAP_H / 2 + 8, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(200,215,255,0.5)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
  // three steps: COBE 1989 (blurry blobs), WMAP 2001 (clearer), Planck 2009 (fine speckles)
  const T1 = [7.6, 11.6, 16.0];
  const draws = [0, 1, 2].map((k) => ({ k, a: g.p(g.stepped(t, 10), T1[k], T1[k] + 0.6, 'linear') }));
  ctx.save();
  ctx.beginPath(); ctx.ellipse(cx, cy, MAP_W / 2, MAP_H / 2, 0, 0, TAU); ctx.clip();
  let sharp = -1;
  for (const d of draws) {
    if (d.a <= 0) continue;
    ctx.globalAlpha = d.a;
    ctx.drawImage(S.maps[d.k], cx - MAP_W / 2, cy - MAP_H / 2, MAP_W, MAP_H);
    sharp = d.k;
  }
  ctx.restore();
  if (sharp < 0) g.text.label('?', cx, cy, { size: 160, color: '#9fb4ff', alpha: mf * (0.5 + 0.2 * Math.sin(T * 2)) });
  for (let k = 0; k < 3; k++) pop(g, cx + (k - 1) * 260, cy, t - T1[k], '#ffe9a8', 80);
  // the three satellites: cards on the left, each one flies across the map when its turn comes
  const SATS = [
    { name: 'COBE', year: '1989', note: 'ảnh còn mờ', t0: 6.1, col: '#9fb4ff' },
    { name: 'WMAP', year: '2001', note: 'rõ hơn', t0: 10.4, col: '#8affc8' },
    { name: 'Planck', year: '2009', note: 'thấy cả đốm li ti', t0: 14.5, col: '#ffd27a' },
  ];
  SATS.forEach((s, i) => {
    const y = 300 + i * 190;
    const a = win(g, t, s.t0 - 0.5, 0.8);
    const on = g.p(t, s.t0 + 1.4, s.t0 + 1.8);
    panel(g, 60, y - 70, 380, 140, { alpha: a * (0.6 + 0.4 * on), border: s.col });
    g.text.label(s.name + ' · ' + s.year, 290, y - 22, { size: 42, color: '#fff', alpha: a, weight: 800 });
    g.text.label(s.note, 290, y + 30, { size: 32, color: s.col, alpha: a });
    // flight across the sky above the map
    const k = g.p(t, s.t0, s.t0 + 2.2, 'inOutSine');
    if (k > 0 && k < 1) {
      const sx = 120 + (1860 - 120) * k, sy = 150 + 36 * Math.sin(k * Math.PI);
      satellite(g, sx, sy, 0.7, i, T, 1);
      glowAt(g, sx, sy, 90, s.col, 0.25);
    } else if (a > 0 && k <= 0) satellite(g, 118, y, 0.38, i, T, a);
  });
  void rgba;
}

// ---------------------------------------------------------------------------------------
export default {
  id: 'c01s02x2',
  images: { horn: 'c01/horn_antenna' },
  ambient: { name: 'hum', vol: 0.07 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Bấm vào chiếc ăng-ten khổng lồ!', hotspot: { x: 1100, y: 560 },
      reveal: { cover: 'dust', need: 0.6, hint: 'Lau sạch ăng-ten nào!' },
      sfx: [{ at: 0.3, name: 'hum', opts: { dur: 6, vol: 0.2, pitch: 1.4 } }, { at: 3.0, name: 'chirp', opts: { vol: 0.3 } }, { at: 5.0, name: 'chirp', opts: { vol: 0.3, pitch: 1.2 } }, { at: 12.4, name: 'hum', opts: { dur: 3, vol: 0.2, pitch: 2 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Bấm vào ăng-ten để nghe tiếng rè!', hotspot: { x: 1100, y: 560 },
      sfx: [{ at: 0.8, name: 'chirp', opts: { vol: 0.35 } }, { at: 1.2, name: 'chirp', opts: { vol: 0.3, pitch: 1.3 } }, { at: 1.6, name: 'chirp', opts: { vol: 0.3, pitch: 0.9 } }, { at: 6.6, name: 'whoosh', opts: { vol: 0.25, pitch: 1.2 } }, { at: 15.6, name: 'sparkle', opts: { vol: 0.4 } }, { at: 16.0, name: 'chime', opts: { vol: 0.45 } }, { at: 19.8, name: 'chime', opts: { vol: 0.35, pitch: 1.3 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Bấm vào bản đồ!', hotspot: { x: 960, y: 520 },
      sfx: [{ at: 6.1, name: 'whoosh', opts: { vol: 0.35 } }, { at: 7.6, name: 'pop', opts: { vol: 0.4 } }, { at: 10.4, name: 'whoosh', opts: { vol: 0.35, pitch: 1.1 } }, { at: 11.6, name: 'pop', opts: { vol: 0.4, pitch: 1.2 } }, { at: 14.5, name: 'whoosh', opts: { vol: 0.35, pitch: 1.2 } }, { at: 16.0, name: 'pop', opts: { vol: 0.4, pitch: 1.4 } }, { at: 20.4, name: 'chime', opts: { vol: 0.35 } }] },
  ],
  init(S, g) {
    const r = g.rng('c01s02x2');
    S.noise = Array.from({ length: 256 }, () => r());
    S.maps = [cmbLevel(g, 0), cmbLevel(g, 1), cmbLevel(g, 2)];
  },
  render(g, b, t, S) {
    const T = g.time;
    const tt = b < 0 ? 0 : t;
    const d = g.drift(T, 'x6', 0.012);
    g.camera({ x: d.x, y: d.y, zoom: d.zoom }, () => {
      if (b <= 0) beatHorn(g, S, tt, T);
      else if (b === 1) beatHiss(g, S, tt, T);
      else beatMaps(g, S, tt, T);
    });
    if (b <= 0) plate(g, b, t, 'Tiếng rè bí ẩn', 'Ăng-ten khổng lồ, năm 1964', 5);
    else if (b === 1) plate(g, b, t, 'Bồ câu và tiếng rè', 'Vì sao tiếng rè không biến mất?', 4);
    else plate(g, b, t, 'Vệ tinh chụp ảnh', 'COBE · WMAP · Planck', 5);
  },
};
