/**
 * scenes/c11/s03.js — c11s03 "Lên Mặt Trăng" (1957 – 1969).
 *
 * Role:      b1 Sputnik (PD photo card next to a beach ball, then a code-drawn Sputnik beeping round the
 *            Earth, then Gagarin's capsule); b2 the Saturn V on its pad at dawn: size against a 30-storey
 *            building, 3-2-1, ignition = the big moment (flash, bloom, shake, flame, billowing smoke), liftoff,
 *            the three astronauts, the real launch photo; b3 the Moon grows, the lunar module lands in dust,
 *            Armstrong climbs down and leaves the first footprint, the Aldrin photo, Collins waits in orbit;
 *            b4 a footprint in sand is wiped away by wind and rain while the Moon print stays (PD photo),
 *            then the mirror and the laser (the Moon drifts 3,8 cm a year, callback to chapter 2);
 *            b5 the Earthrise photo (Apollo 8, 1968), 12 footprints, the Apollo computer vs a phone (it ends on its
 *            own idea); b6 "Tóm tắt" = the engine recap montage (js/core/recap.js) + the "Tiếp theo" plate.
 * Inputs:    scene contract (spec §3.1); images earth (c01/earth), moon (c02/moon), sput, sat, ald, boot, rise
 *            (assets/img/c11/*); helpers ./_lib.js. CUE_* = sentence starts of the narration.
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic render(g,b,t); the launch flash decays in 0.6 s and is the only strong
 *            flash (<= 0.45 alpha); particle counts thinned by g.quality; labels at y <= ~850. Photos are
 *            shown only as framed cards / the Earthrise full frame; art around them is code-drawn.
 * Failure:   a missing image leaves an empty card, nothing else depends on it.
 */
import * as L from './_lib.js';
import { rng } from '../../js/core/rng.js';

const TAU = Math.PI * 2;
const DUR = [22, 26, 22, 20, 20, 22];
const CUE1 = [0.3, 7.0, 11.1, 16.1];
const CUE2 = [0.3, 7.2, 11.8, 13.1, 18.3];
const CUE3 = [0.3, 7.2, 15.3, 17.1];
const CUE4 = [0.3, 4.2, 5.5, 10.2, 13.1];
const CUE5 = [0.3, 6.4, 11.3, 14.3];                  // 4 sentences (the old 5th, the cyan-glow teaser, now lives in the recap)

// ---------------------------------------------------------------------------------------
// shared pieces
// ---------------------------------------------------------------------------------------

function space(g, T, seed = 's03') {
  L.sky(g, 'c11s03:space', [[0, '#02030a'], [1, '#070b18']]);
  g.fx.starfield({ seed, count: 520, t: T, twinkle: 0.7, drift: { x: -3, y: 0 }, depth: 0.6 });
}

function planetDisc(g, key, x, y, r, o = {}) {
  const { alpha = 1, shade = 0.55, glowA = 0.25, glowC = '#9fc4ff', rot = 0 } = o;
  const ctx = g.ctx;
  if (alpha <= 0 || r <= 0) return;
  g.fx.glow(x, y, r * 1.7, glowC, glowA * alpha);
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  if (rot) ctx.rotate(rot);
  try { ctx.drawImage(g.img(key), -r, -r, r * 2, r * 2); } catch (_) { /* missing image */ }
  const sd = ctx.createRadialGradient(-r * 0.45, -r * 0.35, r * 0.4, r * 0.3, r * 0.2, r * 1.3);
  sd.addColorStop(0, 'rgba(0,0,0,0)'); sd.addColorStop(1, `rgba(0,0,10,${shade})`);
  ctx.fillStyle = sd;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
  ctx.restore();
}

function astro(g, x, y, h, o = {}) {
  const { t = 0, walk = 0, alpha = 1, arm = 0, lean = 0, dir = 1 } = o;
  if (alpha <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.scale(dir * h / 100, h / 100);
  ctx.rotate(lean);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const ph = Math.sin(t * TAU) * walk;
  const white = '#f2f2f4', shade = '#b8bcc8';
  ctx.strokeStyle = shade; ctx.fillStyle = white;
  ctx.lineWidth = 15;
  ctx.beginPath(); ctx.moveTo(-6, -38); ctx.lineTo(-7 + ph * 9, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(7, -38); ctx.lineTo(8 - ph * 9, -4); ctx.stroke();
  ctx.lineWidth = 15; ctx.strokeStyle = white;
  ctx.beginPath(); ctx.moveTo(-6, -38); ctx.lineTo(-7 + ph * 9, -4); ctx.moveTo(7, -38); ctx.lineTo(8 - ph * 9, -4); ctx.stroke();
  ctx.fillStyle = '#6a6e7a'; ctx.beginPath(); ctx.ellipse(-8 + ph * 9, -2, 10, 5, 0, 0, TAU); ctx.ellipse(10 - ph * 9, -2, 10, 5, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#e4e6ec'; L.rr(ctx, -26, -88, 22, 44, 8); ctx.fill();                  // backpack
  ctx.fillStyle = white; L.rr(ctx, -16, -86, 34, 52, 12); ctx.fill();                       // torso
  ctx.strokeStyle = white; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(8, -76); ctx.lineTo(20, -56 + arm * -26); ctx.moveTo(-8, -76); ctx.lineTo(-14, -54 - ph * 6); ctx.stroke();
  ctx.fillStyle = white; ctx.beginPath(); ctx.arc(2, -100, 17, 0, TAU); ctx.fill();         // helmet
  const vg = ctx.createLinearGradient(0, -108, 0, -90);
  vg.addColorStop(0, '#ffd76a'); vg.addColorStop(1, '#8a5a1c');
  ctx.fillStyle = vg; ctx.beginPath(); ctx.ellipse(8, -100, 11, 12, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.ellipse(5, -104, 3, 4, 0, 0, TAU); ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------------------------------
// b1 : Sputnik and the first person in space
// ---------------------------------------------------------------------------------------

function beachBall(g, x, y, r, a = 1) {
  const ctx = g.ctx;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.clip();
  const cols = ['#e8c850', '#f2f2f2', '#4a90d0', '#f2f2f2', '#e07050', '#f2f2f2'];
  for (let i = 0; i < 6; i++) { ctx.fillStyle = cols[i]; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r * 1.2, (i / 6) * TAU, ((i + 1) / 6) * TAU); ctx.closePath(); ctx.fill(); }
  const sh = ctx.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.1, 0, 0, r);
  sh.addColorStop(0, 'rgba(255,255,255,0.35)'); sh.addColorStop(1, 'rgba(0,0,20,0.35)');
  ctx.fillStyle = sh; ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.restore();
}

function sputnik(g, x, y, s, T, beep = 0, dirA = 0) {
  const ctx = g.ctx;
  g.fx.glow(x, y, s * 3 + 60 * beep, '#cfe6ff', 0.25 + 0.5 * beep);
  ctx.save(); ctx.translate(x, y); ctx.rotate(dirA);
  ctx.strokeStyle = '#dfe6f0'; ctx.lineWidth = Math.max(2, s * 0.09); ctx.lineCap = 'round';
  [[-3.4, -1.0], [-3.2, 1.2], [3.6, -0.9], [3.4, 1.0]].forEach(([dx, dy]) => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(dx * s, dy * s); ctx.stroke(); });
  const gr = ctx.createRadialGradient(-s * 0.3, -s * 0.35, s * 0.1, 0, 0, s);
  gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.5, '#b9c4d4'); gr.addColorStop(1, '#5a6478');
  ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, s, 0, TAU); ctx.fill();
  ctx.restore();
}

function b1(g, t) {
  const T = g.time;
  const ctx = g.ctx;
  space(g, T);
  const ex = 1210, ey = 520, er = 235;
  const orbit = (rx, ry, tilt, ang) => ({ x: ex + Math.cos(ang) * rx * Math.cos(tilt) - Math.sin(ang) * ry * Math.sin(tilt), y: ey + Math.cos(ang) * rx * Math.sin(tilt) + Math.sin(ang) * ry * Math.cos(tilt), back: Math.sin(ang) < 0 });
  const orbA = (a) => orbit(430, 120, -0.22, a), orbB = (a) => orbit(520, 160, 0.2, a);
  // orbit rings (faint)
  ctx.save(); ctx.strokeStyle = 'rgba(180,210,255,0.22)'; ctx.lineWidth = 2; ctx.setLineDash([8, 12]);
  [[430, 120, -0.22], [520, 160, 0.2]].forEach(([rx, ry, tl], i) => { ctx.save(); ctx.globalAlpha = i === 0 ? 1 : L.seg(t, CUE1[3], CUE1[3] + 1.2); ctx.beginPath(); ctx.ellipse(ex, ey, rx, ry, tl, 0, TAU); ctx.stroke(); ctx.restore(); });
  ctx.restore();
  const aSp = (T * 0.9) % TAU, aGa = (T * 0.6 + 2.2) % TAU;
  const sp = orbA(aSp), ga = orbB(aGa);
  const spA = L.seg(t, 2.8, 3.8) * (1 - 0 * 0);
  const beepK = (tt) => { const ph = (tt % 1.2) / 1.2; return ph < 0.18 ? 1 - ph / 0.18 : 0; };
  // things behind the Earth
  if (spA > 0 && sp.back) { ctx.save(); ctx.globalAlpha = spA; sputnik(g, sp.x, sp.y, 17, T, beepK(T), -0.22); ctx.restore(); }
  if (L.seg(t, CUE1[3], CUE1[3] + 1) > 0 && ga.back) capsule(g, ga.x, ga.y, 28, T, L.seg(t, CUE1[3], CUE1[3] + 1));
  planetDisc(g, 'earth', ex, ey, er, { glowA: 0.3 });
  if (spA > 0 && !sp.back) { ctx.save(); ctx.globalAlpha = spA; sputnik(g, sp.x, sp.y, 17, T, beepK(T), -0.22); ctx.restore(); }
  if (L.seg(t, CUE1[3], CUE1[3] + 1) > 0 && !ga.back) capsule(g, ga.x, ga.y, 28, T, L.seg(t, CUE1[3], CUE1[3] + 1));
  // "bíp" pulses
  if (spA > 0 && t > 3.5) { const ph = (T % 1.2); if (ph < 0.9) L.rings(g, sp.x, sp.y, ph, { max: 110, alpha: 0.5, n: 2, color: '#cfe6ff' }); if (ph < 0.5) g.text.label('bíp!', sp.x + 30, sp.y - 46, { size: 34, color: '#cfe6ff', alpha: 1 - ph / 0.5 }); }
  // the PD photo next to a beach ball
  const card = L.seg(t, 0.3, 1.4) * (1 - L.seg(t, CUE1[1] + 1.0, CUE1[1] + 2.0));
  if (card > 0) {
    const sl = (1 - g.ease.outCubic(L.seg(t, 0.3, 1.4))) * -500;
    L.photoCard(g, 'sput', 330 + sl, 380, 520, { crop: [0.1, 0.12, 0.85, 0.5], rot: -0.03, caption: 'Sputnik 1, bản sao trong bảo tàng', alpha: card });
    const bk = L.seg(t, 2.2, 3.2) * card;
    beachBall(g, 330 + sl, 740, 70, bk);
    L.chip(g, 'cỡ quả bóng bãi biển', 330 + sl, 835, { size: 30, alpha: bk, border: '#9fd8ff' });
  }
  L.chip(g, 'Sputnik · vệ tinh nhân tạo đầu tiên', 560, 800, { size: 36, alpha: L.seg(t, CUE1[1] + 0.4, CUE1[1] + 1.4) * (1 - L.seg(t, CUE1[3] - 0.4, CUE1[3] + 0.4)), border: '#9fd8ff' });
  L.chip(g, '96 phút một vòng', 560, 700, { size: 40, alpha: L.seg(t, CUE1[2] + 0.2, CUE1[2] + 1.2), border: '#ffe2a8', color: '#fff6dc' });
  L.chip(g, '1957', 1000, 140, { size: 64, alpha: L.seg(t, 0.6, 1.6) * (1 - L.seg(t, CUE1[3] - 0.4, CUE1[3] + 0.4)), border: '#9fd8ff', color: '#e6f4ff' });
  L.chip(g, '1961: Yuri Gagarin, người đầu tiên bay vào vũ trụ', 960, 800, { size: 36, alpha: L.seg(t, CUE1[3] + 0.4, CUE1[3] + 1.4), border: '#ffe2a8', color: '#fff6dc' });
  g.text.era('Năm 1957 đến 1969', g.p(t, 0.3, 1.2) * (1 - g.p(t, 3.0, 4.0)), { sub: 'những bước đầu tiên vào vũ trụ' });
}

function capsule(g, x, y, s, T, a) {
  const ctx = g.ctx;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y);
  g.fx.glow(0, 0, s * 3, '#ffe2a8', 0.3);
  const gr = ctx.createRadialGradient(-s * 0.3, -s * 0.3, 2, 0, 0, s);
  gr.addColorStop(0, '#f4f0e8'); gr.addColorStop(1, '#7a7468');
  ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, s, 0, TAU); ctx.fill();
  ctx.fillStyle = '#243044'; ctx.beginPath(); ctx.arc(s * 0.25, -s * 0.2, s * 0.26, 0, TAU); ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------------------------------
// b2 : the Saturn V
// ---------------------------------------------------------------------------------------

/** Saturn V, side view, base centre at (x, y), ppm = px per metre of a 110 m rocket (we draw ~119 m of parts, scaled). */
function saturnV(g, x, y, ppm) {
  const ctx = g.ctx;
  const m = ppm * (110 / 119);
  const P = (v) => v * m;
  const segs = [
    ['S-IC', 42, 10, 'white'], ['ring', 4, 10, 'black'], ['S-II', 25, 10, 'white'], ['ring', 4, 10, 'black'], ['S-IVB', 18, 6.6, 'white'], ['adapter', 8, 6.6, 'cone'], ['csm', 9, 3.9, 'sil'],
  ];
  ctx.save(); ctx.translate(x, y);
  let yy = 0;
  // engines + fins at the bottom
  ctx.fillStyle = '#3a3e46'; [-3.2, -1.1, 1.1, 3.2].forEach((dx) => { ctx.beginPath(); ctx.moveTo(P(dx) - P(0.9), 0); ctx.lineTo(P(dx) + P(0.9), 0); ctx.lineTo(P(dx) + P(0.5), P(2.2)); ctx.lineTo(P(dx) - P(0.5), P(2.2)); ctx.closePath(); ctx.fill(); });
  [-1, 1].forEach((sd) => { ctx.fillStyle = '#d8d8dc'; ctx.beginPath(); ctx.moveTo(sd * P(5), -P(2)); ctx.lineTo(sd * P(10), P(1.5)); ctx.lineTo(sd * P(10), P(3)); ctx.lineTo(sd * P(5), P(0)); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#16181e'; ctx.fillRect(sd > 0 ? P(7.2) : -P(10), -P(0.2), P(2.8), P(2.4)); });
  segs.forEach(([name, h, w, kind]) => {
    const hw = P(w) / 2, hh = P(h);
    if (kind === 'white') {
      const gr = ctx.createLinearGradient(-hw, 0, hw, 0);
      gr.addColorStop(0, '#c4c8d0'); gr.addColorStop(0.35, '#ffffff'); gr.addColorStop(1, '#a8acb8');
      ctx.fillStyle = gr; ctx.fillRect(-hw, -yy - hh, hw * 2, hh);
      if (name === 'S-IC') { ctx.fillStyle = '#16181e'; ctx.fillRect(-hw, -yy - hh * 0.18, hw * 2, hh * 0.18); ctx.fillRect(-hw, -yy - hh * 0.62, hw * 2, hh * 0.1); ctx.fillRect(-hw, -yy - hh * 0.98, hw * 2, hh * 0.1); }
      if (name === 'S-II') { ctx.fillStyle = '#16181e'; ctx.fillRect(-hw, -yy - hh * 0.14, hw * 2, hh * 0.1); }
    } else if (kind === 'black') { ctx.fillStyle = '#1a1c22'; ctx.fillRect(-hw, -yy - hh, hw * 2, hh); }
    else if (kind === 'cone') {
      const gr = ctx.createLinearGradient(-hw, 0, hw, 0); gr.addColorStop(0, '#c4c8d0'); gr.addColorStop(0.35, '#fff'); gr.addColorStop(1, '#a8acb8');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(-hw, -yy); ctx.lineTo(hw, -yy); ctx.lineTo(P(2), -yy - hh); ctx.lineTo(-P(2), -yy - hh); ctx.closePath(); ctx.fill();
    } else {
      ctx.fillStyle = '#e4e6ec'; ctx.fillRect(-P(1.95), -yy - hh * 0.62, P(3.9), hh * 0.62);
      ctx.fillStyle = '#d8dae0'; ctx.beginPath(); ctx.moveTo(-P(1.95), -yy - hh * 0.62); ctx.lineTo(0, -yy - hh * 1.15); ctx.lineTo(P(1.95), -yy - hh * 0.62); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#d8dae0'; ctx.lineWidth = Math.max(2, P(0.5)); ctx.beginPath(); ctx.moveTo(0, -yy - hh * 1.1); ctx.lineTo(0, -yy - hh * 1.1 - P(10)); ctx.stroke();
    }
    yy += hh;
  });
  ctx.restore();
}

function tower(g, x, y, ppm, h) {
  const ctx = g.ctx;
  ctx.save(); ctx.translate(x, y);
  const w = 72, top = -h;
  ctx.fillStyle = '#7a3a22';
  ctx.fillRect(-w / 2, top, 8, h); ctx.fillRect(w / 2 - 8, top, 8, h);
  ctx.strokeStyle = '#a0502c'; ctx.lineWidth = 4;
  for (let yy = 0; yy > top; yy -= 46) { ctx.beginPath(); ctx.moveTo(-w / 2, yy); ctx.lineTo(w / 2, yy - 46); ctx.moveTo(w / 2, yy); ctx.lineTo(-w / 2, yy - 46); ctx.stroke(); }
  ctx.fillStyle = '#c8a22a'; ctx.fillRect(-w / 2 - 30, top - 14, w + 60, 28);
  ctx.restore();
}

function building(g, x, y, ppm, a = 1) {
  const ctx = g.ctx;
  const h = 108 * ppm * 1.0, w = 150;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y);
  const gr = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
  gr.addColorStop(0, '#2a3040'); gr.addColorStop(1, '#161a26');
  ctx.fillStyle = gr; ctx.fillRect(-w / 2, -h, w, h);
  for (let i = 0; i < 30; i++) {
    const yy = -h + 6 + i * (h / 30);
    for (let k = 0; k < 4; k++) { ctx.fillStyle = (i * 7 + k * 3) % 5 === 0 ? 'rgba(255,214,150,0.8)' : 'rgba(120,150,190,0.4)'; ctx.fillRect(-w / 2 + 12 + k * 33, yy, 22, h / 30 - 6); }
  }
  ctx.restore();
}

function b2(g, t) {
  const T = g.time;
  const ctx = g.ctx;
  const t0 = CUE2[3];                                              // ignition
  const GY = 800, PPM = 5.9, SX = 880;
  const sh = g.shake(t, t0, 3.4, 11, 'sat') ;
  const rumble = t > t0 ? { x: 2.2 * Math.sin(t * 61), y: 1.6 * Math.sin(t * 47) } : { x: 0, y: 0 };
  ctx.save();
  ctx.translate(sh.x + rumble.x * (t < t0 + 14 ? 1 : 0), sh.y + rumble.y);
  // dawn sky
  L.sky(g, 'c11s03:dawn', [[0, '#0f1c3a'], [0.5, '#4c5a86'], [0.8, '#e8a470'], [1, '#f6cf8a']]);
  g.fx.glow(1500, 800, 800, '#ffd9a0', 0.5);
  g.fx.starfield({ seed: 's03-dawn', count: 120, t: T, twinkle: 0.5, alpha: 0.5, area: { x: 0, y: 0, w: 1920, h: 420 } });
  // ground, far reflecting water, pad
  const gnd = ctx.createLinearGradient(0, GY, 0, 1080);
  gnd.addColorStop(0, '#6a6458'); gnd.addColorStop(1, '#2c2a26');
  ctx.fillStyle = gnd; ctx.fillRect(-40, GY, 2000, 400);
  ctx.fillStyle = '#4a4640'; ctx.fillRect(SX - 190, GY - 14, 380, 16);
  const lift = t > t0 ? Math.max(0, (t - t0 - 0.7)) : 0;
  const rise = 26 * lift * lift + (t > t0 ? 6 * Math.min(1, lift) : 0);
  // vapour wisps on the pad before ignition (calm)
  if (t < t0) for (let i = 0; i < 4; i++) { const ag = ((T * 0.3 + i * 0.25) % 1); L.blob(ctx, SX + (i % 2 ? 70 : -70), GY - 200 - ag * 160, 30 + ag * 40, 24 + ag * 36, '#f2f4f8', 0.35 * (1 - ag)); }
  tower(g, SX + 86, GY, PPM, 740);
  // exhaust flame (behind the rocket)
  if (t > t0) {
    const fl = 0.85 + 0.15 * Math.sin(t * 40) + 0.08 * Math.sin(t * 91);
    const k = L.seg(t, t0, t0 + 0.8);
    const fy = GY - rise;
    const len = (180 + 420 * Math.min(1, lift * 0.5)) * fl * k;
    const gr = ctx.createLinearGradient(0, fy, 0, fy + len);
    gr.addColorStop(0, 'rgba(255,250,225,0.95)'); gr.addColorStop(0.3, 'rgba(255,190,90,0.8)'); gr.addColorStop(1, 'rgba(255,100,30,0)');
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = gr;
    ctx.beginPath(); ctx.moveTo(SX - 50, fy); ctx.quadraticCurveTo(SX - 70, fy + len * 0.5, SX, fy + len); ctx.quadraticCurveTo(SX + 70, fy + len * 0.5, SX + 50, fy); ctx.closePath(); ctx.fill();
    ctx.restore();
    g.fx.glow(SX, fy + 20, 340 * k, '#ffcf8a', 0.7);
    g.fx.particles({ seed: 's03-spark', count: 110, t: t - t0, origin: { x: SX, y: fy + 30 }, originSpread: 30, speed: [120, 480], angle: [Math.PI * 0.35, Math.PI * 0.65], life: [0.6, 1.6], size: [1.5, 3.5], colors: ['#fff3d6', '#ffb347', '#ff8a3d'], drag: 0.6, shape: 'spark', alpha: 0.9 });
  }
  saturnV(g, SX, GY - rise, PPM);
  // billowing smoke on the ground
  if (t > t0) {
    const rs = rng('s03-smoke');
    const nS = Math.round(22 * Math.min(1, (g.quality ?? 1) + 0.2));
    for (let i = 0; i < nS; i++) {
      const dir = i % 2 ? 1 : -1, d0 = rs(), v = 0.5 + rs() * 0.9, seedY = rs();
      const age = (t - t0 - d0 * 0.4) * v;
      if (age <= 0) continue;
      const k = Math.min(1, age / 9);
      const x = SX + dir * (50 + 520 * Math.pow(k, 0.6) * (0.5 + d0));
      const y = GY - 30 - 120 * Math.pow(k, 0.5) * (0.4 + seedY) + 20 * Math.sin(i);
      const r = 50 + 220 * Math.sqrt(k) * (0.6 + seedY * 0.6);
      const warm = k < 0.15 ? '#ffd9a0' : '#d8cdbc';
      L.blob(ctx, x, y, r, r * 0.7, warm, 0.7 * (1 - k * 0.7));
      L.blob(ctx, x, y + r * 0.2, r * 0.8, r * 0.5, '#8a8276', 0.35 * (1 - k * 0.7));
    }
    // the bloom: a big warm glow that flares and fades
    const bl = Math.max(0, 1 - (t - t0) / 1.6);
    g.fx.glow(SX, GY - 40, 900, '#ffd9a0', 0.55 * bl);
  }
  ctx.restore();
  // single warm flash at ignition (decays in 0.6 s)
  if (t >= t0) g.fx.flash(0.45 * Math.max(0, 1 - (t - t0) / 0.6), '#fff1d0');
  // scale: a 30-storey building and a dimension line
  const bk = L.seg(t, CUE2[1] + 0.2, CUE2[1] + 1.4) * (1 - L.seg(t, t0 + 1.0, t0 + 2.4));
  if (bk > 0) {
    building(g, 1250, GY, PPM, bk);
    L.dimension(g, 700, GY - 110 * PPM * 1.0, 700, GY, '', bk);
    g.text.label('cao khoảng 110 m', 590, 330, { size: 40, color: '#ffe2a8', alpha: bk, box: true });
    L.chip(g, 'bằng tòa nhà 30 tầng', 1250, GY - 108 * PPM - 36, { size: 36, alpha: bk, border: '#9fd8ff' });
  }
  // countdown 3 2 1
  [0, 1, 2].forEach((i) => {
    const a = L.seg(t, CUE2[2] + 0.1 + i * 0.45, CUE2[2] + 0.35 + i * 0.45) * (1 - L.seg(t, CUE2[2] + 0.45 + i * 0.45, CUE2[2] + 0.62 + i * 0.45));
    g.text.label(String(3 - i), 1500, 300, { size: 220, color: '#fff6dc', alpha: a });
  });
  // names
  ['Neil Armstrong', 'Buzz Aldrin', 'Michael Collins'].forEach((n, i) => L.chip(g, n, 470, 230 + i * 74, { size: 38, alpha: L.seg(t, CUE2[4] + 0.6 + i * 0.9, CUE2[4] + 1.5 + i * 0.9), border: '#ffe2a8', color: '#fff6dc' }));
  L.chip(g, '16 tháng 7 năm 1969', 470, 150, { size: 38, alpha: L.seg(t, 0.4, 1.4), border: '#9fd8ff' });
  // the real launch photo
  const pk = L.seg(t, 21.0, 22.4);
  if (pk > 0) L.photoCard(g, 'sat', 1560 + (1 - g.ease.outCubic(pk)) * 500, 420, 430, { rot: 0.02, caption: 'Bức ảnh thật, năm 1969', alpha: pk });
}

// ---------------------------------------------------------------------------------------
// b3 : the Moon landing
// ---------------------------------------------------------------------------------------

function lunarSurface(g) {
  const cv = g.layer('c11s03:surface', 1920, 420, (c) => {
    const gr = c.createLinearGradient(0, 0, 0, 420);
    gr.addColorStop(0, '#8c8c92'); gr.addColorStop(0.5, '#6c6c74'); gr.addColorStop(1, '#3a3a42');
    c.fillStyle = gr;
    c.beginPath(); c.moveTo(0, 60);
    for (let x = 0; x <= 1920; x += 40) c.lineTo(x, 50 + Math.sin(x / 300) * 14 + Math.sin(x / 70) * 4);
    c.lineTo(1920, 420); c.lineTo(0, 420); c.closePath(); c.fill();
    const r = rng('s03-moon');
    for (let i = 0; i < 60; i++) {
      const x = r() * 1920, y = 90 + r() * 310, rx = 14 + r() * 70 * (0.4 + (y - 90) / 310);
      c.fillStyle = 'rgba(30,30,38,0.35)'; c.beginPath(); c.ellipse(x, y, rx, rx * 0.28, 0, 0, TAU); c.fill();
      c.fillStyle = 'rgba(210,210,220,0.18)'; c.beginPath(); c.ellipse(x + rx * 0.1, y - rx * 0.05, rx * 0.9, rx * 0.22, 0, Math.PI, TAU); c.fill();
    }
    for (let i = 0; i < 400; i++) { c.fillStyle = `rgba(${150 + (i % 5) * 12},${150 + (i % 5) * 12},${160 + (i % 5) * 12},0.25)`; c.fillRect(r() * 1920, 70 + r() * 340, 2, 2); }
  });
  g.ctx.drawImage(cv, 0, 660);
}

function lunarModule(g, x, y, s, flame = 0, T = 0) {
  const ctx = g.ctx;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // legs + footpads
  ctx.strokeStyle = '#c9a43c'; ctx.lineWidth = 7;
  [[-62, -20, -118, 0], [62, -20, 118, 0], [-30, -24, -62, 0], [30, -24, 62, 0]].forEach(([x0, y0, x1, y1]) => { ctx.beginPath(); ctx.moveTo(x0, y0 - 38); ctx.lineTo(x1, y1 - 4); ctx.stroke(); });
  ctx.fillStyle = '#d8d8dc'; [-118, 118].forEach((px) => { ctx.beginPath(); ctx.ellipse(px, -3, 18, 5, 0, 0, TAU); ctx.fill(); });
  ctx.strokeStyle = '#b8bcc4'; ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-100, -10 - i * 11); ctx.lineTo(-62, -10 - i * 11); ctx.stroke(); }          // the ladder on the front leg
  // descent stage (gold foil)
  const gold = ctx.createLinearGradient(-70, 0, 70, 0);
  gold.addColorStop(0, '#8a6a22'); gold.addColorStop(0.4, '#ecc65a'); gold.addColorStop(1, '#a77f2c');
  ctx.fillStyle = gold; ctx.beginPath(); ctx.moveTo(-70, -34); ctx.lineTo(-56, -78); ctx.lineTo(56, -78); ctx.lineTo(70, -34); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(80,50,10,0.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-60, -50); ctx.lineTo(60, -56); ctx.moveTo(-58, -64); ctx.lineTo(58, -68); ctx.stroke();
  // ascent stage
  const sil = ctx.createLinearGradient(-50, 0, 50, 0);
  sil.addColorStop(0, '#9a9ea8'); sil.addColorStop(0.5, '#e8eaf0'); sil.addColorStop(1, '#8a8e98');
  ctx.fillStyle = sil; ctx.beginPath(); ctx.moveTo(-50, -78); ctx.lineTo(-38, -128); ctx.lineTo(38, -128); ctx.lineTo(50, -78); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1c2230'; ctx.beginPath(); ctx.moveTo(-26, -108); ctx.lineTo(-10, -122); ctx.lineTo(0, -108); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(26, -108); ctx.lineTo(10, -122); ctx.lineTo(0, -108); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#d8dae0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(30, -128); ctx.lineTo(48, -158); ctx.stroke();
  ctx.fillStyle = '#d8dae0'; ctx.beginPath(); ctx.ellipse(48, -162, 14, 5, -0.4, 0, TAU); ctx.fill();
  // engine bell + flame
  ctx.fillStyle = '#4a4e58'; ctx.beginPath(); ctx.moveTo(-14, -34); ctx.lineTo(14, -34); ctx.lineTo(24, -6); ctx.lineTo(-24, -6); ctx.closePath(); ctx.fill();
  if (flame > 0) {
    const fl = 0.85 + 0.15 * Math.sin(T * 34);
    const gr = ctx.createLinearGradient(0, -6, 0, 120 * flame * fl);
    gr.addColorStop(0, 'rgba(255,245,210,0.9)'); gr.addColorStop(1, 'rgba(255,170,70,0)');
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(-18, -6); ctx.lineTo(0, 130 * flame * fl); ctx.lineTo(18, -6); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  ctx.restore();
}

/** Boot sole (about 100 units tall at s = 1). o:{rot, squash, fill, tread}. */
function footprint(g, x, y, s, a = 1, o = {}) {
  if (a <= 0) return;
  const { rot = 0, squash = 1, fill = 'rgba(25,25,32,0.72)', tread = 'rgba(190,190,200,0.6)' } = o;
  const ctx = g.ctx;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s * squash);
  ctx.beginPath();
  ctx.moveTo(-14, -48); ctx.bezierCurveTo(-22, -48, -24, -20, -20, -6); ctx.bezierCurveTo(-18, 4, -16, 10, -17, 26);
  ctx.bezierCurveTo(-18, 46, -8, 52, 0, 52); ctx.bezierCurveTo(10, 52, 16, 44, 15, 26); ctx.bezierCurveTo(14, 10, 18, -6, 19, -18);
  ctx.bezierCurveTo(21, -44, 12, -48, -14, -48); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.strokeStyle = tread; ctx.lineWidth = 3;
  for (let yy = -42; yy <= 48; yy += 8) { ctx.beginPath(); ctx.moveTo(-30, yy); ctx.lineTo(30, yy); ctx.stroke(); }
  ctx.restore();
  ctx.restore();
}

function b3(g, t) {
  const T = g.time;
  const ctx = g.ctx;
  // S1: the Moon grows
  const grow = g.p(t, 0.3, 4.6, 'inOutCubic');
  const toSurf = L.seg(t, 3.6, 5.2);
  if (toSurf < 1) {
    space(g, T, 's03-m');
    planetDisc(g, 'moon', 960, 540, 90 + 1400 * grow * grow, { shade: 0.3 - 0.3 * grow, glowC: '#d8dce8', glowA: 0.2 });
    L.chip(g, 'Mặt Trăng', 960, 800, { size: 40, alpha: L.seg(t, 0.4, 1.2) * (1 - grow), border: '#d8dce8' });
    g.text.era('20 tháng 7 năm 1969', g.p(t, 0.3, 1.3) * (1 - g.p(t, 3.2, 4.0)), { sub: 'tàu đổ bộ Đại Bàng' });
  }
  // S2: the surface
  if (toSurf > 0) {
    ctx.save(); ctx.globalAlpha = toSurf;
    L.sky(g, 'c11s03:black', [[0, '#000000'], [1, '#05070d']]);
    g.fx.starfield({ seed: 's03-ground', count: 260, t: T, twinkle: 0.5, alpha: 0.9, area: { x: 0, y: 0, w: 1920, h: 700 } });
    planetDisc(g, 'earth', 1500, 230, 62, { shade: 0.5, glowA: 0.3 });
    lunarSurface(g);
    // landing: descends 2.5 -> 6.6, thrust glow and dust
    const dk = g.p(t, 2.4, 6.6, 'outQuad');
    const ly = L.lerp(-200, 790, dk), lx = 760;
    const landed = t > 6.6;
    if (!landed) g.fx.glow(lx, ly + 20, 260 * (1 - dk * 0.5), '#ffd9a0', 0.4 * (1 - 0.0));
    // dust blasted sideways
    if (t > 5.2) {
      const k = Math.min(1, (t - 5.2) / 3.2);
      for (let i = 0; i < 12; i++) { const dir = i % 2 ? 1 : -1; const d = (i >> 1) / 6; L.blob(ctx, lx + dir * (60 + 420 * k * (0.5 + d)), 800 - 10 * d, 60 + 70 * k, 14 + 14 * k, '#c4c4cc', 0.5 * (1 - k)); }
    }
    L.shadow(g, lx, 806, 280, 0.5 * dk);
    lunarModule(g, lx, ly, 2.0, landed ? 0 : 1, T);
    // Armstrong climbs down the ladder and steps onto the Moon
    const a0 = CUE3[1] + 0.4;
    if (t > a0) {
      const k = L.seg(g.stepped(t, 5), a0, a0 + 4.0);
      const ax = 760 - 200 + (k > 0.85 ? (k - 0.85) / 0.15 * -110 : 0);
      const ay = L.lerp(690, 800, Math.min(1, k / 0.85));
      astro(g, ax, ay, 112, { t: g.stepped(T, 4), walk: k > 0.85 ? 0.35 : 0, arm: k < 0.85 ? 1 : 0 });
      footprint(g, 440, 818, 0.3, L.seg(k, 0.92, 1), { rot: -Math.PI / 2, squash: 0.45 });
    }
    // Collins waits above
    const cv = L.seg(t, CUE3[3], CUE3[3] + 1.0);
    if (cv > 0) {
      const cx = L.lerp(200, 1100, ((T * 0.05) % 1)), cy = 250 + 40 * Math.sin((T * 0.05) * TAU);
      g.fx.glow(cx, cy, 40, '#ffe2a8', 0.8 * cv);
      ctx.fillStyle = `rgba(240,240,248,${cv})`; ctx.beginPath(); ctx.arc(cx, cy, 6, 0, TAU); ctx.fill();
      L.chip(g, 'Collins chờ trên quỹ đạo', cx, cy + 64, { size: 32, alpha: cv, border: '#9fd8ff' });
    }
    // words
    const q = L.seg(t, CUE3[1] + 3.6, CUE3[1] + 4.8) * (1 - L.seg(t, CUE3[2] + 4.2, CUE3[2] + 5.2));
    g.text.label('Một bước nhỏ của một người,', 780, 120, { size: 50, color: '#fff6dc', alpha: q });
    g.text.label('một bước nhảy vọt của nhân loại', 780, 188, { size: 50, color: '#ffe2a8', alpha: q });
    L.chip(g, 'Neil Armstrong', 640, 880 - 60, { size: 30, alpha: L.seg(t, CUE3[1] + 0.6, CUE3[1] + 1.6) * 0.0, border: '#ffe2a8' });
    // the real Aldrin photo
    const pk = L.seg(t, CUE3[2], CUE3[2] + 1.3);
    if (pk > 0) L.photoCard(g, 'ald', 1530 + (1 - g.ease.outCubic(pk)) * 500, 440, 500, { rot: 0.02, caption: 'Buzz Aldrin trên Mặt Trăng', alpha: pk });
    ctx.restore();
  }
}

// ---------------------------------------------------------------------------------------
// b4 : the footprint stays
// ---------------------------------------------------------------------------------------

function sandPanel(g, x, y, w, h, T, t) {
  const ctx = g.ctx;
  ctx.save();
  L.rr(ctx, x, y, w, h, 22); ctx.clip();
  const sky = ctx.createLinearGradient(0, y, 0, y + h * 0.4);
  sky.addColorStop(0, '#6a8cb0'); sky.addColorStop(1, '#cdd9e0');
  ctx.fillStyle = sky; ctx.fillRect(x, y, w, h * 0.42);
  const sand = ctx.createLinearGradient(0, y + h * 0.4, 0, y + h);
  sand.addColorStop(0, '#dccb9c'); sand.addColorStop(1, '#b8a272');
  ctx.fillStyle = sand; ctx.fillRect(x, y + h * 0.4, w, h * 0.6);
  // the footprint, wiped by wind and rain
  const wipe = L.seg(t, 0.8, 4.2);
  const cx = x + w / 2, cy = y + h * 0.7;
  footprint(g, cx, cy, 2.6, 1 - wipe, { rot: -0.35, squash: 0.8, fill: 'rgba(96,76,42,0.85)', tread: 'rgba(238,224,182,0.55)' });
  ctx.save(); ctx.globalAlpha = 0.5 * wipe * (1 - L.seg(t, 4.2, 5.0)); ctx.fillStyle = '#d6c28e'; ctx.beginPath(); ctx.ellipse(cx, cy, 120, 60, 0, 0, TAU); ctx.fill(); ctx.restore();
  // wind streaks and rain
  const st = g.stepped(T, 12);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3;
  const wk = L.seg(t, 0.3, 1.2) * (1 - 0 * wipe);
  for (let i = 0; i < 16; i++) { const yy = y + h * 0.3 + (i * 41) % (h * 0.6), xx = x + (((st * 380 + i * 133) % (w + 120)) - 60); ctx.globalAlpha = wk * 0.7; ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx + 60, yy - 6); ctx.stroke(); }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(170,200,235,0.75)'; ctx.lineWidth = 2.4;
  const rk = L.seg(t, 1.6, 2.6);
  for (let i = 0; i < 24; i++) { const xx = x + (i * 61 + st * 40) % w, yy = y + (((st * 520 + i * 97) % h)); ctx.globalAlpha = rk * 0.8; ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx - 10, yy + 34); ctx.stroke(); }
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3; L.rr(ctx, x, y, w, h, 22); ctx.stroke();
}

function crossed(g, x, y, kind, a) {
  const ctx = g.ctx;
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y);
  ctx.strokeStyle = '#dfe6f2'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  if (kind === 'wind') { [[-24, -10, 16], [-20, 2, 24], [-26, 14, 12]].forEach(([dx, dy, l]) => { ctx.beginPath(); ctx.moveTo(dx, dy); ctx.lineTo(dx + l + 20, dy); ctx.stroke(); }); }
  else { ctx.beginPath(); ctx.arc(0, -8, 16, Math.PI * 0.9, Math.PI * 2.1); ctx.stroke(); [[-12, 12], [0, 16], [12, 12]].forEach(([dx, dy]) => { ctx.beginPath(); ctx.moveTo(dx, dy); ctx.lineTo(dx - 4, dy + 14); ctx.stroke(); }); }
  ctx.strokeStyle = '#b0b4c0'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, 38, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-27, 27); ctx.lineTo(27, -27); ctx.stroke();
  ctx.restore();
}

function b4(g, t) {
  const T = g.time;
  const ctx = g.ctx;
  const panels = 1 - L.seg(t, CUE4[4] - 0.2, CUE4[4] + 0.9);
  if (panels > 0) {
    ctx.save(); ctx.globalAlpha = panels;
    L.sky(g, 'c11s03:dark2', [[0, '#05070e'], [1, '#101626']]);
    const pa = L.seg(t, 0.1, 1.0);
    ctx.save(); ctx.globalAlpha *= pa;
    sandPanel(g, 80, 140, 850, 560, T, t);
    // the Moon panel with the real footprint photo
    ctx.save(); L.rr(ctx, 990, 140, 850, 560, 22); ctx.clip();
    try { ctx.drawImage(g.img('boot'), 0, 420, 1920, 1265, 990, 140, 850, 560); } catch (_) { /* image */ }
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3; L.rr(ctx, 990, 140, 850, 560, 22); ctx.stroke();
    ctx.restore();
    L.chip(g, 'Trái Đất', 505, 100, { size: 42, alpha: pa, border: '#9fd8ff' });
    L.chip(g, 'Mặt Trăng', 1415, 100, { size: 42, alpha: pa, border: '#d8dce8' });
    // wow
    const w = L.seg(t, CUE4[2], CUE4[2] + 1.0);
    if (w > 0) {
      const gp = 0.6 + 0.4 * Math.sin(T * 2);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(255,226,168,${0.6 * w * gp})`; ctx.lineWidth = 8; L.rr(ctx, 984, 134, 862, 572, 26); ctx.stroke(); ctx.restore();
      L.chip(g, 'vẫn còn đến hôm nay!', 1415, 752, { size: 44, alpha: w, border: '#ffb347', color: '#fff6dc' });
    }
    crossed(g, 1160, 815, 'wind', L.seg(t, CUE4[3], CUE4[3] + 1) * 0.95);
    crossed(g, 1270, 815, 'rain', L.seg(t, CUE4[3] + 0.5, CUE4[3] + 1.5) * 0.95);
    L.chip(g, 'không gió, không mưa', 1570, 815, { size: 34, alpha: L.seg(t, CUE4[3] + 0.8, CUE4[3] + 1.8), border: '#9fd8ff' });
    L.chip(g, 'dấu chân trên cát bị gió mưa xóa', 505, 752, { size: 34, alpha: L.seg(t, 1.2, 2.2) * (1 - L.seg(t, CUE4[2] - 0.3, CUE4[2] + 0.5)), border: '#ffe2a8' });
    ctx.restore();
  }
  // the mirror and the laser
  const m = L.seg(t, CUE4[4], CUE4[4] + 1.3);
  if (m > 0) {
    ctx.save(); ctx.globalAlpha = m;
    space(g, T, 's03-mir');
    const ex = 360, ey = 450, er = 150, mx = 1430, my = 520, mr = 300;
    const drift = 14 * Math.sin(T * 0.4);
    planetDisc(g, 'earth', ex, ey, er, { shade: 0.5 });
    planetDisc(g, 'moon', mx + drift, my, mr, { shade: 0.4, glowC: '#d8dce8' });
    // the little mirror on the near side of the Moon
    const px = mx + drift - mr * 0.62, py = my + 20;
    ctx.fillStyle = '#c8cad2'; ctx.fillRect(px - 3, py, 6, 24); ctx.save(); ctx.translate(px, py); ctx.rotate(-0.4); ctx.fillStyle = '#e9d9a0'; ctx.fillRect(-18, -12, 36, 24); ctx.fillStyle = '#9fd8ff'; ctx.fillRect(-14, -9, 28, 18); ctx.restore();
    g.fx.glow(px, py, 38 + 8 * Math.sin(T * 5), '#9fd8ff', 0.6);
    // the laser: out and back, a pulse travelling
    const lk = L.seg(t, CUE4[4] + 1.0, CUE4[4] + 2.6);
    if (lk > 0) {
      const x1 = ex + er * 0.85, y1 = ey - 20;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(120,255,160,0.85)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(L.lerp(x1, px, Math.min(1, lk * 1.6)), L.lerp(y1, py, Math.min(1, lk * 1.6))); ctx.stroke();
      const back = L.clamp((lk - 0.6) / 0.4, 0, 1);
      ctx.strokeStyle = 'rgba(160,255,200,0.55)';
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(L.lerp(px, x1, back), L.lerp(py, y1 + 30, back)); ctx.stroke();
      ctx.restore();
      const ph = (T % 1.6) / 1.6;
      g.fx.glow(L.lerp(x1, px, ph), L.lerp(y1, py, ph), 16, '#c8ffd8', 0.9 * lk);
    }
    L.chip(g, 'gương và tia laser đo Mặt Trăng', 960, 140, { size: 44, alpha: L.seg(t, CUE4[4] + 0.6, CUE4[4] + 1.6), border: '#9fd8ff' });
    L.chip(g, 'Mặt Trăng lùi xa 3,8 cm mỗi năm', 960, 800, { size: 46, alpha: L.seg(t, CUE4[4] + 2.6, CUE4[4] + 3.6), border: '#ffb347', color: '#fff6dc' });
    ctx.restore();
  }
}

// ---------------------------------------------------------------------------------------
// b5 : Earthrise, 12 people, the computer vs a phone
// ---------------------------------------------------------------------------------------

function phoneIcon(g, x, y, s, a) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#1a1f2c'; L.rr(ctx, -26, -50, 52, 100, 10); ctx.fill();
  ctx.strokeStyle = '#8a96b0'; ctx.lineWidth = 3; ctx.stroke();
  const gr = ctx.createLinearGradient(0, -44, 0, 44); gr.addColorStop(0, '#2a6ad0'); gr.addColorStop(1, '#2fc8d8');
  ctx.fillStyle = gr; L.rr(ctx, -21, -44, 42, 84, 6); ctx.fill();
  ctx.restore();
}

function b5(g, t) {
  const T = g.time;
  const ctx = g.ctx;
  L.sky(g, 'c11s03:dark3', [[0, '#02030a'], [1, '#080c18']]);
  g.fx.starfield({ seed: 's03-er', count: 220, t: T, twinkle: 0.5, alpha: 0.6, area: { x: 960, y: 0, w: 960, h: 1080 } });
  // the photo: full frame (slow push-in on the Earth) -> framed card on the left
  const toCard = g.p(t, CUE5[2], CUE5[2] + 1.6, 'inOutCubic');
  const push = 1 + 0.22 * g.p(t, 0.3, 11, 'inOutSine');
  const srcFull = [1085 - 1085 / push, 1000 - 380 / push, 1920 / push, 1080 / push];
  const srcCard = [380, 520, 1160, 1160];
  const dstFull = [0, 0, 1920, 1080];
  const card = { x: 170, y: 170, w: 640, h: 640 };
  const dstCard = [card.x, card.y, card.w, card.h];
  const photoA = 1;
  if (photoA > 0) {
    const mixr = (a2, b2) => a2.map((v, i) => v + (b2[i] - v) * toCard);
    const sr = mixr(srcFull, srcCard), ds = mixr(dstFull, dstCard);
    ctx.save(); ctx.globalAlpha = photoA;
    if (toCard > 0.001) {
      ctx.save(); ctx.globalAlpha *= toCard;
      L.rr(ctx, ds[0] - 14, ds[1] - 14, ds[2] + 28, ds[3] + 28, 14); ctx.fillStyle = '#f2ead8'; ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 26; ctx.fill();
      ctx.restore();
    }
    ctx.save();
    if (toCard > 0.001) { L.rr(ctx, ds[0], ds[1], ds[2], ds[3], 6 * toCard); ctx.clip(); }
    try { ctx.drawImage(g.img('rise'), sr[0], sr[1], sr[2], sr[3], ds[0], ds[1], ds[2], ds[3]); } catch (_) { /* image */ }
    ctx.restore();
    ctx.restore();
  }
  // labels on the first part
  const lbl = L.seg(t, 0.8, 1.8) * (1 - toCard);
  if (lbl > 0) {
    g.text.label('một viên bi xanh nhỏ xíu', 1500, 250, { size: 44, color: '#cfe6ff', alpha: lbl, line: { x: 1190, y: 330 } });
    L.chip(g, 'Trái Đất mọc · ảnh chụp năm 1968, tàu Apollo 8', 960, 130, { size: 40, alpha: L.seg(t, CUE5[1] + 0.3, CUE5[1] + 1.3) * (1 - toCard), border: '#9fd8ff', color: '#f4f8ff' });
  }
  if (toCard > 0.9) L.chip(g, 'Trái Đất mọc · Apollo 8, 1968', card.x + card.w / 2, card.y - 60, { size: 34, alpha: (toCard - 0.9) * 10 * photoA, border: '#9fd8ff' });
  // 12 footprints
  const fk = L.seg(t, CUE5[2] + 1.2, CUE5[2] + 3.2);
  if (fk > 0) {
    const n = Math.floor(fk * 12.99);
    for (let i = 0; i < 12; i++) {
      if (i >= n) break;
      const a = L.seg(t, CUE5[2] + 1.2 + i * 0.16, CUE5[2] + 1.6 + i * 0.16);
      const cx = 960 + i * 78, cy = 330;
      g.fx.glow(cx, cy, 36, '#cfe0ff', 0.25 * a);
      footprint(g, cx, cy, 0.72, a * photoA, { rot: -0.4 + (i % 2) * 0.8, fill: 'rgba(220,226,240,0.85)', tread: 'rgba(20,24,40,0.7)' });
    }
    L.chip(g, '12 người đã đi bộ trên Mặt Trăng', 1380, 220, { size: 42, alpha: fk * photoA, border: '#ffe2a8', color: '#fff6dc' });
  }
  // computer vs phone
  const ck = L.seg(t, CUE5[3], CUE5[3] + 1.4) * photoA;
  if (ck > 0) {
    const bx = 1000, base = 790;
    ctx.save(); ctx.globalAlpha *= ck;
    ctx.fillStyle = '#6a7690'; ctx.fillRect(bx, base - 56, 120, 56);
    const gr = ctx.createLinearGradient(0, base - 400, 0, base); gr.addColorStop(0, '#2fc8d8'); gr.addColorStop(1, '#2a6ad0');
    ctx.fillStyle = gr; ctx.fillRect(bx + 400, base - 290 * g.ease.outCubic(L.seg(t, CUE5[3] + 0.8, CUE5[3] + 2.4)), 120, 290 * g.ease.outCubic(L.seg(t, CUE5[3] + 0.8, CUE5[3] + 2.4)));
    ctx.fillStyle = '#9aa4b8'; ctx.fillRect(bx - 30, base, 700, 4);
    ctx.restore();
    L.chip(g, 'máy tính trên tàu Apollo', bx + 60, base + 40, { size: 30, alpha: ck, border: '#9aa4b8' });
    L.chip(g, 'điện thoại ngày nay', bx + 460, base + 40, { size: 30, alpha: ck, border: '#2fc8d8' });
    phoneIcon(g, bx + 460, base - 345, 1.0, ck * L.seg(t, CUE5[3] + 1.8, CUE5[3] + 2.6));
  }
}

// ---------------------------------------------------------------------------------------

export default {
  id: 'c11s03',
  images: { earth: 'c01/earth', moon: 'c02/moon', sput: 'c11/sputnik', sat: 'c11/saturn_v_launch', ald: 'c11/aldrin_moon', boot: 'c11/bootprint', rise: 'c11/earthrise' },
  ambient: { name: 'hum', vol: 0.16 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Xem vệ tinh bay quanh Trái Đất', hotspot: { x: 500, y: 500 },
      sfx: [...Array.from({ length: 12 }, (_, i) => ({ at: 3.6 + i * 1.2, name: 'chime', opts: { vol: 0.2, pitch: 2.2 } })), { at: CUE1[1] + 0.2, name: 'whoosh', opts: { vol: 0.25 } }, { at: CUE1[3] + 0.4, name: 'sparkle', opts: { vol: 0.25 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Xem tên lửa Saturn V cất cánh', hotspot: { x: 500, y: 400 },
      sfx: [{ at: CUE2[2] + 0.2, name: 'chime', opts: { vol: 0.4, pitch: 1.2 } }, { at: CUE2[2] + 0.65, name: 'chime', opts: { vol: 0.4, pitch: 1.2 } }, { at: CUE2[2] + 1.1, name: 'chime', opts: { vol: 0.45, pitch: 1.5 } },
        { at: CUE2[3], name: 'boom', opts: { vol: 0.55 } }, { at: CUE2[3] + 0.1, name: 'rumble', opts: { vol: 0.7, dur: 9 } }, { at: CUE2[3] + 3.0, name: 'whoosh', opts: { vol: 0.4, pitch: 0.7 } }, { at: 21.0, name: 'chime', opts: { vol: 0.25 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Xem tàu đáp xuống Mặt Trăng', hotspot: { x: 1250, y: 300 },
      sfx: [{ at: 0.5, name: 'whoosh', opts: { vol: 0.3, pitch: 0.7 } }, { at: 4.4, name: 'hum', opts: { vol: 0.25, dur: 3, pitch: 0.8 } }, { at: 6.6, name: 'thud', opts: { size: 'small', vol: 0.35 } }, { at: CUE3[1] + 3.8, name: 'pop', opts: { vol: 0.35, pitch: 0.8 } }, { at: CUE3[2] + 0.3, name: 'chime', opts: { vol: 0.3 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Xem dấu chân trên Mặt Trăng', hotspot: { x: 700, y: 300 },
      sfx: [{ at: 0.8, name: 'wind', opts: { vol: 0.3, dur: 3 } }, { at: CUE4[2] + 0.2, name: 'sparkle', opts: { vol: 0.3 } }, { at: CUE4[4] + 2.0, name: 'sparkle', opts: { vol: 0.3, pitch: 1.4 } }, { at: CUE4[4] + 3.0, name: 'chime', opts: { vol: 0.3 } }] },
    { id: 'b5', duration: DUR[4], hint: 'Xem Trái Đất mọc trên Mặt Trăng', hotspot: { x: 1750, y: 150 },
      sfx: [{ at: 0.5, name: 'hum', opts: { vol: 0.22, dur: 4, pitch: 0.6 } }, ...Array.from({ length: 12 }, (_, i) => ({ at: CUE5[2] + 1.2 + i * 0.16, name: 'pop', opts: { vol: 0.18, pitch: 1.4 } })), { at: CUE5[3] + 1.8, name: 'sparkle', opts: { vol: 0.3 } }] },
    { id: 'b6', duration: DUR[5], hint: 'Xem lại cả chương nhỏ', hotspot: { x: 900, y: 560 }, recap: { title: 'Tóm tắt' }, sfx: L.recapSfx(5, DUR[5]) },
  ],

  render(g, b, t) {
    if (b < 0) {
      const T = g.time + t;
      space(g, T, 's03-intro');
      planetDisc(g, 'earth', 1210, 540, 250, { glowA: 0.3 });
      g.fx.glow(560, 300, 160, '#cfe6ff', 0.12);
      const a = (T * 0.7) % TAU;
      const sx = 1210 + Math.cos(a) * 440, sy = 540 + Math.sin(a) * 110;
      if (Math.sin(a) > 0) sputnik(g, sx, sy, 12, T, 0, -0.2);
      g.text.era('Năm 1957 đến 1969', g.p(t, 0.3, 1.5), { sub: 'từ vệ tinh đầu tiên đến Mặt Trăng' });
      return;
    }
    [b1, b2, b3, b4, b5][Math.min(b, 4)](g, t);
  },
};
