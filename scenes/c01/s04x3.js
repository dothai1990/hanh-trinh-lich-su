/**
 * scenes/c01/s04x3.js — explore "Hubble và mảnh trời trống rỗng" (c01s04x3), parent c01s04.
 *
 * Role:      scene module (spec §3.1). b1 Hubble (NASA render, cut-out) orbits a small real Earth (a lap
 *            ≈ 95 phút, stepped), is set beside a school bus, its first photos are blurry, then two
 *            astronauts bring it "glasses" (1993) and the star sharpens · b2 the Big Dipper, a tiny
 *            dark square beside it, a loupe shows nothing there, a grain of sand at arm's length covers
 *            it, a camera counts ten days · b3 galaxies bloom in the square (stop-motion), the
 *            real Ultra Deep Field photo fades in, then the square is shown as a tiny patch of a sky
 *            full of galaxies.
 * Inputs:    render(g, b, t, S); images: hub = c01/hubble_telescope, earth = c01/earth, udf = c01/hubble_udf.
 *            Event times follow the narration sentences (content/explore/c01.json + manifest durations).
 * Outputs:   draws one 1920x1080 frame on g.ctx.
 * Invariants: pure and deterministic (tables from g.rng in init; photo crop via g.layer); t may exceed
 *            duration — loops idle; <= ~1,500 primitives per frame (galaxy dots capped, thinned by quality).
 * Failure:   a missing image would show the engine placeholder; the scene still renders.
 */
import { withDrift } from './_lib.js';
import { TAU, rgba, soft, glowAt, win, chip, chip2, plate, deepSky, loupe, step, bus, astronaut, spikeStar } from './_explore_wp2.js';

const DIP = [[330, 340], [480, 296], [612, 306], [742, 340], [764, 468], [984, 490], [996, 346]];   // Alkaid..Dubhe
const SQ = { x: 868, y: 226, s: 38 };            // the "empty" patch beside the Big Dipper
const EARTH = { x: 500, y: 560, r: 150 };

function build(S, g) {
  const r = g.rng('c01s04x3');
  S.stars = Array.from({ length: 90 }, () => ({ x: r() * 1920, y: r() * 760, s: 1 + r() * 1.8, a: 0.3 + 0.7 * r(), ph: r() * TAU }));
  S.gx = Array.from({ length: 360 }, () => ({ x: r(), y: r(), s: 6 + Math.pow(r(), 2.2) * 34, k: Math.floor(r() * 3), rot: r() * Math.PI, sq: 0.35 + r() * 0.6, c: r() < 0.5 ? '#ffd9a8' : (r() < 0.5 ? '#bcd4ff' : '#ffffff'), at: r() }));
  S.far = Array.from({ length: 280 }, () => ({ x: r() * 1920, y: r() * 1080, s: 2 + r() * 5, c: r() < 0.5 ? '#ffd9a8' : '#bcd4ff', ph: r() * TAU }));
  S.specks = Array.from({ length: 14 }, () => ({ x: (r() - 0.5) * 0.8, y: (r() - 0.5) * 0.8, s: 1.5 + r() * 2, at: r() }));
}

/** An elliptical galaxy blob (soft sprite stretched + rotated). */
function ell(g, x, y, s, sq, rot, color, a) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot); ctx.scale(1, sq);
  ctx.globalAlpha = Math.min(1, a);
  ctx.drawImage(soft(g, color), -s, -s, s * 2, s * 2);
  ctx.restore();
}

/** Crop of the real Ultra Deep Field, rounded square. */
function udfLayer(g) {
  return g.layer('c01s04x3:udf', 640, 640, (c) => {
    c.beginPath(); c.roundRect(0, 0, 640, 640, 18); c.clip();
    c.drawImage(g.img('udf'), 330, 420, 1260, 1260, 0, 0, 640, 640);
  });
}

function earth(g, a = 1) {
  const ctx = g.ctx;
  glowAt(g, EARTH.x, EARTH.y, EARTH.r * 1.9, '#5aa0ff', 0.28 * a);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.drawImage(g.img('earth'), EARTH.x - EARTH.r, EARTH.y - EARTH.r, EARTH.r * 2, EARTH.r * 2);
  ctx.restore();
}

/** Hubble position on its tilted orbit; ph in radians. Returns {x, y, back}. */
function orbitPos(ph) {
  const rx = 330, ry = 120, tilt = -0.28;
  const lx = Math.cos(ph) * rx, ly = Math.sin(ph) * ry;
  return { x: EARTH.x + lx * Math.cos(tilt) - ly * Math.sin(tilt), y: EARTH.y + lx * Math.sin(tilt) + ly * Math.cos(tilt), back: Math.sin(ph) < 0 };
}

function hub(g, x, y, w, rot = 0, a = 1) {
  if (a <= 0) return;
  const ctx = g.ctx;
  const im = g.img('hub');
  const h = w * (im.naturalHeight || im.height || 1180) / (im.naturalWidth || im.width || 1400);
  glowAt(g, x, y, w * 0.9, '#9fc0ff', 0.14 * a);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(x, y); ctx.rotate(rot);
  ctx.drawImage(im, -w / 2, -h / 2, w, h);
  ctx.restore();
}

function glasses(g, x, y, s, a = 1) {
  if (a <= 0) return;
  const ctx = g.ctx;
  glowAt(g, x, y, s * 2.4, '#fff2c8', 0.4 * a);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(x, y); ctx.scale(s / 40, s / 40);
  ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.fillStyle = 'rgba(180,220,255,0.35)';
  for (const dx of [-28, 28]) { ctx.beginPath(); ctx.arc(dx, 0, 20, 0, TAU); ctx.fill(); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(-8, -3); ctx.quadraticCurveTo(0, -10, 8, -3); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-48, -4); ctx.lineTo(-62, -10); ctx.moveTo(48, -4); ctx.lineTo(62, -10); ctx.stroke();
  ctx.restore();
}

function beat1(g, S, t) {
  const T = g.time;
  const ctx = g.ctx;
  withDrift(g, T, 'x3-a', 0.014, () => {
    deepSky(g, T, { seed: 'x3-sky', stars: 200, lit: 0.6 });
  });
  const orb = 1 - g.p(t, 12.3, 13.0);
  if (orb > 0) {
    ctx.save();
    ctx.globalAlpha = orb;
    ctx.strokeStyle = 'rgba(255,233,160,0.35)'; ctx.lineWidth = 3; ctx.setLineDash([10, 12]);
    ctx.beginPath();
    for (let i = 0; i <= 80; i++) { const p = orbitPos((i / 80) * TAU); if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); }
    ctx.stroke();
    ctx.restore();
    const ph = 1.2 + step(g, T, 10) * 1.05;           // one lap in ~6 s; "95 phút" is on the label
    const p = orbitPos(ph);
    const sc = 0.9 + 0.3 * (p.back ? 0 : 1);
    if (p.back) hub(g, p.x, p.y, 120 * sc, 0.3 * Math.sin(ph), orb * g.p(t, 0.3, 1.2));
    earth(g, orb);
    if (!p.back) hub(g, p.x, p.y, 120 * sc, 0.3 * Math.sin(ph), orb * g.p(t, 0.3, 1.2));
    chip(g, 'Phóng lên năm 1990', 500, 150, { size: 38, alpha: win(g, t, 0.4, 1.4) * orb, border: '#9fc0ff', icon: '🚀' });
    chip(g, '1 vòng ≈ 95 phút', 500, 810, { size: 40, alpha: g.p(t, 4.2, 5.2) * orb, border: '#ffe9a0', icon: '⏱' });
  }
  // size comparison with a bus (right)
  const ca = win(g, t, 4.4, 5.6, 10.4, 11.2);
  if (ca > 0) {
    hub(g, 1450, 400, 520, -0.12, ca);
    bus(g, 1190, 760, 480, ca);
    g.text.label('Hubble', 1450, 208, { size: 40, color: '#cfe0ff', alpha: ca, box: true });
    g.text.label('xe buýt', 1190, 810, { size: 36, color: '#ffe9a0', alpha: ca, box: true });
    g.text.label('dài cỡ một chiếc xe buýt', 1560, 868 - 40, { size: 38, color: '#fff2d8', alpha: g.p(t, 6.0, 7.2) * ca, box: true });
  }
  // blurry vs sharp star (right), glasses + astronauts (left)
  const ba = g.p(t, 10.9, 11.9);
  if (ba > 0) {
    const sharp = g.p(t, 15.2, 17.0);
    const wx = [1330, 1670], wy = 440, wr = 140;
    [0, 1].forEach((i) => {
      loupe(g, wx[i], wy, wr, () => {
        ctx.fillStyle = '#02040c'; ctx.fillRect(wx[i] - wr, wy - wr, wr * 2, wr * 2);
        if (i === 0) {                                  // 1990: the star is a blur
          glowAt(g, wx[i], wy, 120, '#9fb8e8', 0.55); glowAt(g, wx[i] + 10, wy - 6, 70, '#cfe0ff', 0.55);
        } else {                                        // after the glasses
          const k = sharp;
          glowAt(g, wx[i], wy, 120 - 70 * k, '#9fb8e8', 0.5 - 0.3 * k);
          spikeStar(g, wx[i], wy, 4 + 8 * k, '#cfe0ff', k, 0.3 + 0.7 * k);
        }
      }, { alpha: ba, rim: i === 0 ? '#ff9a7a' : '#8fe0a0' });
    });
    g.text.label('1990: nhòe', wx[0], wy + wr + 46, { size: 34, color: '#ffc0a8', alpha: ba, box: true });
    g.text.label('Sau khi đeo kính: sắc nét!', wx[1], wy + wr + 46, { size: 34, color: '#b8f0c0', alpha: ba * (0.35 + 0.65 * sharp), box: true });
    const arrowA = ba * (1 - sharp * 0.4);
    ctx.save(); ctx.globalAlpha = arrowA; ctx.fillStyle = '#ffe9a0';
    ctx.beginPath(); ctx.moveTo(1475, wy - 22); ctx.lineTo(1520, wy); ctx.lineTo(1475, wy + 22); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  const aa = g.p(t, 12.8, 13.8);
  if (aa > 0) {
    const attach = g.p(t, 14.4, 15.2);
    hub(g, 500, 480, 360, -0.1, aa);
    const gx = g.lerp(250, 640, g.ease.inOutSine(g.p(t, 13.4, 15.0)));
    const gy = g.lerp(640, 470, g.ease.inOutSine(g.p(t, 13.4, 15.0)));
    const f = step(g, T, 8);
    astronaut(g, 220, 700, 220, { alpha: aa, t: f, arm: 1 - attach });
    astronaut(g, 780, 710, 220, { alpha: aa, t: f + 1, arm: 0.4 });
    glasses(g, attach < 1 ? gx : 640, attach < 1 ? gy : 470, 52, aa);
    if (attach > 0) { glowAt(g, 640, 470, 150 * (1 - attach * 0.4), '#fff2c8', 0.5 * (1 - attach)); }
    g.text.label('Năm 1993: lắp "kính đeo"', 500, 190, { size: 42, color: '#fff2d8', alpha: aa, box: true });
  }
  if (t < 1.8) plate(g, 'Hubble', 'kính viễn vọng bay trên trời', g.p(t, 0.3, 1.0) * (1 - g.p(t, 1.4, 1.8)));
}

function dipper(g, S, a, T) {
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.strokeStyle = 'rgba(200,220,255,0.55)'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  DIP.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.lineTo(DIP[3][0], DIP[3][1]);
  ctx.stroke();
  ctx.restore();
  DIP.forEach(([x, y], i) => spikeStar(g, x, y, 7 + 1.2 * Math.sin(T * 2 + i), '#e8f0ff', 0.55, a));
}

function beat2(g, S, t) {
  const T = g.time;
  const ctx = g.ctx;
  withDrift(g, T, 'x3-b', 0.01, () => {
    deepSky(g, T, { seed: 'x3-sky', stars: 150, lit: 0.5 });
    ctx.save();
    for (const q of S.stars) { ctx.globalAlpha = q.a * 0.6 * (0.7 + 0.3 * Math.sin(T * 1.4 + q.ph)); ctx.fillStyle = '#fff'; ctx.fillRect(q.x, q.y, q.s, q.s); }
    ctx.restore();
    dipper(g, S, g.p(t, 0.2, 1.4), T);
  });
  g.text.label('Đại Hùng (Gấu Lớn)', 660, 560, { size: 44, color: '#eaf1ff', alpha: win(g, t, 0.6, 1.6, 4.6, 5.4), box: true });
  chip(g, 'Năm 1995 — một ý tưởng liều lĩnh', 960, 96, { size: 38, alpha: win(g, t, 1.4, 2.4, 4.4, 5.0), border: '#ffe9a0', icon: '💡' });
  // the tiny dark square (pulsing)
  const sa = g.p(t, 2.4, 3.6);
  if (sa > 0) {
    const pu = 0.5 + 0.5 * Math.sin(T * 3.4);
    ctx.save();
    ctx.globalAlpha = sa;
    ctx.fillStyle = '#000'; ctx.fillRect(SQ.x - SQ.s / 2, SQ.y - SQ.s / 2, SQ.s, SQ.s);
    ctx.strokeStyle = '#ffe9a0'; ctx.lineWidth = 3; ctx.setLineDash([7, 6]); ctx.lineDashOffset = -T * 12;
    ctx.strokeRect(SQ.x - SQ.s / 2 - 5, SQ.y - SQ.s / 2 - 5, SQ.s + 10, SQ.s + 10);
    ctx.setLineDash([]);
    ctx.globalAlpha = sa * (0.3 + 0.4 * pu);
    ctx.strokeStyle = '#fff2c8'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(SQ.x, SQ.y, 44 + 14 * pu, 0, TAU); ctx.stroke();
    ctx.restore();
    g.text.label('mảnh trời tối đen', SQ.x + 20, SQ.y - 78, { size: 38, color: '#ffe9a0', alpha: sa * win(g, t, 4.8, 5.8), box: true, line: { x: SQ.x, y: SQ.y - 28 } });
  }
  // loupe 1: zoomed in on the patch — nothing there
  const L1 = g.p(t, 4.8, 6.0) * (1 - g.p(t, 10.4, 11.0));
  const lx = 1500, ly = 430, lr = 230;
  if (L1 > 0) {
    ctx.save();
    ctx.globalAlpha = L1 * 0.55; ctx.strokeStyle = '#ffe9a0'; ctx.lineWidth = 3; ctx.setLineDash([8, 8]);
    ctx.beginPath(); ctx.moveTo(SQ.x + 28, SQ.y + 6); ctx.lineTo(lx - lr + 10, ly - 80); ctx.stroke();
    ctx.restore();
    loupe(g, lx, ly, lr, () => {
      ctx.fillStyle = '#000'; ctx.fillRect(lx - lr, ly - lr, lr * 2, lr * 2);
      ctx.fillStyle = 'rgba(120,130,170,0.18)';           // a few grains of film noise, no galaxies
      for (let i = 0; i < 24; i++) { const q = S.stars[i]; ctx.fillRect(lx - lr + (q.x % 460), ly - lr + (q.y % 460), 1.5, 1.5); }
      ctx.fillStyle = 'rgba(255,233,160,0.5)'; ctx.font = '700 150px "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.globalAlpha = g.p(t, 7.4, 8.6); ctx.fillText('?', lx, ly);
    }, { alpha: L1, rim: '#ffe9a0' });
    g.text.label('Phóng to: trông tối đen', lx, ly + lr + 46, { size: 34, color: '#ffe9c0', alpha: L1 * g.p(t, 7.0, 8.0), box: true });
  }
  // loupe 2: a sand grain at arm's length covers the patch
  const L2 = g.p(t, 10.6, 11.8);
  if (L2 > 0) {
    const sc = 7;
    loupe(g, lx, ly, lr, () => {
      ctx.fillStyle = '#02040c'; ctx.fillRect(lx - lr, ly - lr, lr * 2, lr * 2);
      ctx.save();
      ctx.translate(lx, ly); ctx.scale(sc * 0.6, sc * 0.6); ctx.translate(-SQ.x, -SQ.y);
      for (const q of S.stars.slice(0, 40)) { if (Math.abs(q.x - SQ.x) < 420 && Math.abs(q.y - SQ.y) < 330) { ctx.fillStyle = '#9fb0d8'; ctx.globalAlpha = 0.6; ctx.fillRect(q.x, q.y, 2, 2); } }
      ctx.restore();
      // the patch, drawn at the same scale, and the sand grain exactly covering it
      ctx.fillStyle = '#000'; ctx.fillRect(lx - 30, ly - 30, 60, 60);
      const pinch = g.p(t, 11.0, 12.4, 'outCubic');
      // arm + hand from the lower right
      const hx = g.lerp(lx + 420, lx + 4, pinch), hy = g.lerp(ly + 330, ly + 4, pinch);
      ctx.strokeStyle = '#d9a47c'; ctx.lineCap = 'round';
      ctx.lineWidth = 70; ctx.beginPath(); ctx.moveTo(hx + 360, hy + 300); ctx.lineTo(hx + 120, hy + 80); ctx.stroke();
      ctx.lineWidth = 34;
      ctx.beginPath(); ctx.moveTo(hx + 100, hy + 70); ctx.lineTo(hx + 8, hy + 30); ctx.stroke();          // index finger
      ctx.beginPath(); ctx.moveTo(hx + 110, hy + 100); ctx.lineTo(hx + 18, hy + 66); ctx.stroke();        // thumb
      ctx.fillStyle = '#b8935c';                                                                           // the sand grain
      ctx.beginPath(); ctx.moveTo(hx - 44, hy + 16); ctx.lineTo(hx - 14, hy - 38); ctx.lineTo(hx + 38, hy - 30); ctx.lineTo(hx + 54, hy + 20); ctx.lineTo(hx + 8, hy + 50); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,240,200,0.5)';
      ctx.beginPath(); ctx.moveTo(hx - 24, hy + 6); ctx.lineTo(hx - 8, hy - 18); ctx.lineTo(hx + 10, hy - 14); ctx.closePath(); ctx.fill();
    }, { alpha: L2, rim: '#ffd9a0' });
    g.text.label('Hạt cát cầm ở đầu cánh tay', lx, ly + lr + 46, { size: 34, color: '#ffe9c0', alpha: L2 * g.p(t, 11.2, 12.2), box: true });
  }
  // 14.6: eyes see nothing
  const ea = g.p(t, 14.6, 15.6);
  if (ea > 0) {
    chip(g, 'Mắt thường: chẳng thấy gì', 470, 640, { size: 40, alpha: ea, border: '#ff9a7a', icon: '👁' });
  }
  // 17.7: the camera counts ten days
  const cd = g.p(t, 17.7, 18.5);
  if (cd > 0) {
    const day = Math.min(10, 1 + Math.floor(g.p(step(g, t, 6), 17.9, 20.1, 'linear') * 10));
    const cx = 560, cy = 790;
    ctx.save();
    ctx.globalAlpha = cd;
    ctx.fillStyle = '#2b3350'; ctx.strokeStyle = '#9fc0ff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(cx - 70, cy - 46, 140, 92, 14); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#10142a'; ctx.beginPath(); ctx.arc(cx, cy, 30, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#9fc0ff'; ctx.beginPath(); ctx.arc(cx, cy, 13, 0, TAU); ctx.fill();
    ctx.restore();
    const fl = Math.max(0, 1 - ((step(g, t, 6) * 6) % 1) * 3);
    glowAt(g, cx, cy, 90, '#ffffff', 0.7 * fl * cd);
    chip(g, `Ngày ${day} / 10`, 900, 790, { size: 42, alpha: cd, border: '#ffe9a0', icon: '📷' });
    ctx.save();
    for (let i = 0; i < 10; i++) { ctx.globalAlpha = cd * (i < day ? 1 : 0.25); ctx.fillStyle = '#ffe9a0'; ctx.beginPath(); ctx.arc(760 + i * 28, 858, 8, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
}

function beat3(g, S, t) {
  const T = g.time;
  const ctx = g.ctx;
  withDrift(g, T, 'x3-c', 0.01, () => deepSky(g, T, { seed: 'x3-sky', stars: 130, lit: 0.5 }));
  const zo = g.p(t, 14.0, 17.4, 'inOutCubic');
  const z = 1 - 0.78 * zo;
  const cx = 960, cy = 470, S0 = 600;
  // far sky of galaxies appears as we zoom out
  if (zo > 0) {
    const stride = g.quality < 0.75 ? 2 : 1;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < S.far.length; i += stride) {
      const q = S.far[i];
      const a = zo * (0.5 + 0.5 * Math.sin(T * 1.2 + q.ph));
      ctx.globalAlpha = Math.min(1, a * 0.8);
      ctx.drawImage(soft(g, q.c), q.x - q.s * 2, q.y - q.s * 2, q.s * 4, q.s * 4);
    }
    ctx.restore();
  }
  ctx.save();
  ctx.translate(cx, cy); ctx.scale(z, z); ctx.translate(-cx, -cy);
  const x0 = cx - S0 / 2, y0 = cy - S0 / 2;
  ctx.fillStyle = '#000';
  ctx.beginPath(); ctx.roundRect(x0, y0, S0, S0, 18); ctx.fill();
  // stop-motion bloom
  const n = Math.floor(S.gx.length * g.ease.outCubic(g.p(step(g, t, 8), 0.6, 5.4, 'linear')));
  const photoA = g.p(t, 5.0, 7.6, 'inOutSine');
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x0, y0, S0, S0, 18); ctx.clip();
  const stride = g.quality < 0.75 ? 2 : 1;
  for (let i = 0; i < n; i += stride) {
    const q = S.gx[i];
    const born = Math.max(0, Math.min(1, (g.stepped(t, 8) - (0.6 + q.at * 4.5)) * 2));
    ell(g, x0 + q.x * S0, y0 + q.y * S0, q.s * (q.k === 2 ? 1 : 0.85) * (0.3 + 0.7 * born), q.k === 2 ? 0.25 : q.sq, q.rot, q.c, born * (1 - 0.55 * photoA));
  }
  if (photoA > 0) {
    ctx.globalAlpha = photoA;
    ctx.drawImage(udfLayer(g), x0, y0, S0, S0);
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,233,160,0.85)'; ctx.lineWidth = 4 / Math.max(z, 0.3);
  ctx.beginPath(); ctx.roundRect(x0, y0, S0, S0, 18); ctx.stroke();
  ctx.restore();
  // counters and chips
  const cnt = Math.round(10000 * g.ease.outCubic(g.p(step(g, t, 8), 1.0, 8.6, 'linear')));
  const q1 = 1 - g.p(t, 13.6, 14.4);
  chip(g, `Đã đếm: ${String(cnt).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} thiên hà`, 960, 90, { size: 38, alpha: g.p(t, 1.4, 2.4) * q1, border: '#ffe9a0', icon: '🔭' });
  chip(g, 'khoảng 10.000 thiên hà trong một mảnh trời bé xíu', 960, 866 - 18, { size: 36, alpha: win(g, t, 9.1, 10.2, 13.4, 14.2), border: '#9fc0ff' });
  chip(g, 'Cả bầu trời: hàng trăm tỷ thiên hà, có thể còn nhiều hơn!', 960, 866 - 18, { size: 38, alpha: g.p(t, 14.2, 15.4), border: '#ffe9a0', icon: '🌌' });
  g.text.label('mảnh trời nhỏ cỡ hạt cát', 960, cy + (S0 * z) / 2 + 40, { size: 30, color: '#ffe9c0', alpha: g.p(t, 15.6, 16.8) * zo, box: true });
  void rgba;
}

export default {
  id: 'c01s04x3',
  images: { hub: 'c01/hubble_telescope', earth: 'c01/earth', udf: 'c01/hubble_udf' },
  ambient: { name: 'hum', vol: 0.1 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: 12, hint: 'Bấm để Hubble nhìn vào mảnh trời tối', hotspot: { x: 500, y: 520 },
      sfx: [{ at: 0.4, name: 'whoosh', opts: { vol: 0.35 } }, { at: 4.5, name: 'pop', opts: { vol: 0.3 } }, { at: 11.0, name: 'hum', opts: { dur: 2, vol: 0.2, pitch: 0.6 } }, { at: 14.9, name: 'pop', opts: { vol: 0.5 } }, { at: 15.3, name: 'sparkle', opts: { vol: 0.4 } }] },
    { id: 'b2', duration: 12, hint: 'Bấm để xem máy ảnh chụp', hotspot: { x: 868, y: 226 },
      sfx: [{ at: 0.4, name: 'hum', opts: { dur: 3, vol: 0.25 } }, { at: 4.9, name: 'pop', opts: { vol: 0.3 } }, { at: 10.8, name: 'pop', opts: { vol: 0.3 } }, { at: 17.9, name: 'pop', opts: { vol: 0.35 } }, { at: 18.6, name: 'pop', opts: { vol: 0.3 } }, { at: 19.3, name: 'pop', opts: { vol: 0.3 } }] },
    { id: 'b3', duration: 11, hint: 'Bấm để lùi ra xa', hotspot: { x: 960, y: 470 },
      sfx: [{ at: 0.8, name: 'sparkle', opts: { vol: 0.25 } }, { at: 2.0, name: 'sparkle', opts: { vol: 0.3 } }, { at: 3.2, name: 'sparkle', opts: { vol: 0.35 } }, { at: 4.4, name: 'sparkle', opts: { vol: 0.4 } }, { at: 5.6, name: 'chime', opts: { vol: 0.5 } }, { at: 14.2, name: 'whoosh', opts: { vol: 0.4, pitch: 0.8 } }] },
  ],

  init(S, g) { build(S, g); },

  render(g, b, t, S) {
    if (b < 0) { beat1(g, S, 0); plate(g, 'Hubble', 'kính viễn vọng bay trên trời', g.p(t, 0.3, 1.2)); return; }
    if (b === 0) { beat1(g, S, t); return; }
    if (b === 1) { beat2(g, S, t); return; }
    beat3(g, S, t);
  },
};
