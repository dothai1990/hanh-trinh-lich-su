/**
 * scenes/c01/s04x2.js — explore "Andromeda – thiên hà hàng xóm" (c01s04x2), parent c01s04.
 *
 * Role:      scene module (spec §3.1). b1 the real Andromeda photo (GALEX, soft round mask), a distance
 *            bar "2,5 triệu năm ánh sáng" with a light-dot travelling along it, and an inset of a dark
 *            meadow where the galaxy is only a faint smudge to the naked eye · b2 Milky Way and
 *            Andromeda drift together, a stop-motion "future" strip of four frames ends in one round
 *            galaxy ("Milkomeda?"), and a loupe shows two star swarms passing through each other
 *            without touching.
 * Inputs:    render(g, b, t, S); image andro = c01/andromeda (NASA/JPL-Caltech GALEX, read-only).
 *            Times follow the narration sentences (content/explore/c01.json + manifest durations).
 * Outputs:   draws one 1920x1080 frame on g.ctx.
 * Invariants: pure and deterministic (tables from g.rng in init, the photo layer is built lazily
 *            through g.layer); t may exceed duration, idle loops keep running; <= ~1,300 primitives.
 * Failure:   if the photo were missing the engine placeholder is shown; the scene still renders.
 */
import { makeGalaxy, drawGalaxy, withDrift } from './_lib.js';
import { TAU, rgba, glowAt, win, chip, chip2, plate, deepSky, loupe, step, child } from './_explore_wp2.js';

const AN = { x: 700, y: 470, size: 700 };          // Andromeda photo on stage in b1

function build(S, g) {
  const r = g.rng('c01s04x2');
  S.GA = makeGalaxy(g, 'x2-mw', 620, { arms: 2, wind: 5.6 });
  S.GB = makeGalaxy(g, 'x2-an', 620, { arms: 2, wind: 4.8 });
  S.stars = Array.from({ length: 70 }, () => ({ x: r(), y: r() * 0.75, s: 0.8 + r() * 1.6, a: 0.3 + 0.7 * r(), ph: r() * TAU }));
  // swarms for the loupe in b2
  const swarm = () => Array.from({ length: 46 }, () => { const a = r() * TAU, d = Math.sqrt(r()) * 82; return { x: Math.cos(a) * d, y: Math.sin(a) * d * 0.8, s: 3 + r() * 3 }; });
  S.sa = swarm();
  S.sb = swarm();
  S.mini = Array.from({ length: 4 }, () => Array.from({ length: 34 }, (_, i) => ({ a: r() * TAU, d: 0.15 + 0.85 * Math.pow(r(), 0.8), arm: i % 2, s: 1 + r() * 1.6 })));
}

/** Andromeda photo, centre crop with a soft round mask (the mosaic's ragged edge never shows). */
function photo(g) {
  return g.layer('c01s04x2:andro', 700, 700, (c) => {
    c.drawImage(g.img('andro'), 250, 250, 1420, 1420, 0, 0, 700, 700);
    c.globalCompositeOperation = 'destination-in';
    const gr = c.createRadialGradient(350, 350, 0, 350, 350, 350);
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.7, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = gr; c.fillRect(0, 0, 700, 700);
  });
}

/** Cheap small galaxy for icons and the future strip: glow + disc + a few spiral dots. */
function mini(g, S, k, x, y, r, rot, tilt, warm = 0, a = 1) {
  if (a <= 0 || r <= 0) return;
  const ctx = g.ctx;
  glowAt(g, x, y, r * 1.9, warm ? '#ffb070' : '#7aa0ff', 0.4 * a);
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot);
  ctx.globalCompositeOperation = 'lighter';
  for (const q of S.mini[k % 4]) {
    const th = q.arm * Math.PI + 4.4 * q.d, px = Math.cos(th) * q.d * r, py = Math.sin(th) * q.d * r * tilt;
    ctx.globalAlpha = a * 0.85;
    ctx.fillStyle = warm ? '#ffe2c0' : '#d6e4ff';
    ctx.fillRect(px - q.s / 2, py - q.s / 2, q.s, q.s);
  }
  ctx.restore();
  glowAt(g, x, y, r * 0.55, '#fff2d0', 0.95 * a);
}

function beat1(g, S, t) {
  const T = g.time;
  const ctx = g.ctx;
  withDrift(g, T, 'x2-a', 0.016, () => {
    deepSky(g, T, { seed: 'x2-sky', stars: 200 });
    const a = g.p(t, 0.2, 1.8);
    const pop = 0.92 + 0.08 * a;
    glowAt(g, AN.x, AN.y, 480, '#5a78d8', 0.16 * a);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(AN.x, AN.y);
    ctx.rotate(0.012 * Math.sin(T * 0.12));
    ctx.scale(pop, pop);
    ctx.drawImage(photo(g), -AN.size / 2, -AN.size / 2, AN.size, AN.size);
    ctx.restore();
  });
  g.text.label('Andromeda', 700, 130, { size: 60, color: '#eaf1ff', alpha: win(g, t, 1.0, 2.0), box: true });
  g.text.label('thiên hà xoắn ốc lớn gần ta nhất', 700, 860, { size: 36, color: '#cfe0ff', alpha: win(g, t, 2.2, 3.2, 5.0, 5.6), box: true });
  // distance bar between the Milky Way icon and Andromeda
  const da = g.p(t, 5.1, 6.1);
  if (da > 0) {
    const x0 = 1330, x1 = 1780, y = 270;
    mini(g, S, 0, x0, y, 48, -0.4, 0.55, 0, da);
    mini(g, S, 1, x1, y, 48, 0.8, 0.5, 0, da);
    g.text.label('Ngân Hà', x0, y + 84, { size: 30, color: '#cfe0ff', alpha: da, box: true });
    g.text.label('Andromeda', x1, y + 84, { size: 30, color: '#cfe0ff', alpha: da, box: true });
    ctx.save();
    ctx.globalAlpha = da * 0.9;
    ctx.strokeStyle = '#ffe9a0'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x0 + 70, y); ctx.lineTo(x1 - 70, y); ctx.stroke();
    ctx.beginPath(); for (const px of [x0 + 70, x1 - 70]) { ctx.moveTo(px, y - 16); ctx.lineTo(px, y + 16); } ctx.stroke();
    ctx.restore();
    const lp = ((T * 0.3) % 1);
    glowAt(g, x0 + 70 + (x1 - x0 - 140) * lp, y, 26, '#fff2c8', 0.9 * da);
    chip(g, '2,5 triệu năm ánh sáng', (x0 + x1) / 2, y - 80, { size: 38, alpha: da, border: '#ffe9a0', icon: '↔' });
  }
  // inset: the meadow at night, Andromeda as a faint smudge
  const ia = g.p(t, 9.6, 10.8);
  if (ia > 0) {
    const px = 1240, py = 470, pw = 520, ph = 280;
    ctx.save();
    ctx.globalAlpha = ia;
    ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 26); ctx.clip();
    const sky = ctx.createLinearGradient(0, py, 0, py + ph);
    sky.addColorStop(0, '#01030a'); sky.addColorStop(1, '#1b3563');
    ctx.fillStyle = sky; ctx.fillRect(px, py, pw, ph);
    for (const s of S.stars) {
      ctx.globalAlpha = ia * s.a * (0.6 + 0.4 * Math.sin(T * 1.5 + s.ph));
      ctx.fillStyle = '#fff'; ctx.fillRect(px + s.x * pw, py + s.y * ph, s.s, s.s);
    }
    ctx.globalAlpha = ia;
    const sm = { x: px + 330, y: py + 96 };
    glowAt(g, sm.x, sm.y, 54, '#bcd0ff', 0.32 + 0.06 * Math.sin(T * 1.2));
    glowAt(g, sm.x, sm.y, 18, '#f4f0ff', 0.6);
    // meadow + trees
    ctx.fillStyle = '#04080f';
    ctx.beginPath(); ctx.moveTo(px, py + ph);
    ctx.lineTo(px, py + 222);
    ctx.quadraticCurveTo(px + 150, py + 192, px + 270, py + 220);
    ctx.quadraticCurveTo(px + 400, py + 242, px + pw, py + 208);
    ctx.lineTo(px + pw, py + ph); ctx.closePath(); ctx.fill();
    for (const [tx, ty, th] of [[px + 70, py + 216, 70], [px + 120, py + 210, 50], [px + 470, py + 208, 80]]) {
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx - th * 0.32, ty); ctx.lineTo(tx, ty - th); ctx.lineTo(tx + th * 0.32, ty); ctx.closePath(); ctx.fill();
    }
    child(g, px + 210, py + 256, 62, { t: T, color: '#02050a', rim: 'rgba(160,190,255,0.5)' });
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = ia;
    ctx.strokeStyle = 'rgba(180,205,255,0.5)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 26); ctx.stroke();
    ctx.restore();
    const ring = 0.5 + 0.5 * Math.sin(T * 3);
    const sm2 = { x: px + 330, y: py + 96 };
    const ra = g.p(t, 15.0, 15.8);
    ctx.save();
    ctx.globalAlpha = ra * (0.5 + 0.5 * ring);
    ctx.strokeStyle = '#ffe9a0'; ctx.lineWidth = 3; ctx.setLineDash([8, 7]); ctx.lineDashOffset = -T * 14;
    ctx.beginPath(); ctx.arc(sm2.x, sm2.y, 36, 0, TAU); ctx.stroke();
    ctx.restore();
    g.text.label('Vệt sương mờ', sm2.x - 30, py - 28, { size: 34, color: '#ffe9c0', alpha: ia, box: true });
    g.text.label('Nơi trời tối và trong', px + pw / 2, py + ph + 40, { size: 32, color: '#cfe0ff', alpha: ia, box: true });
  }
  chip(g, 'Xa nhất mà mắt em nhìn thấy được!', 1500, 850, { size: 36, alpha: g.p(t, 15.1, 16.1), border: '#ffe9a0', icon: '👀' });
  if (t < 1.8) plate(g, 'Andromeda', 'thiên hà hàng xóm', g.p(t, 0.3, 1.0) * (1 - g.p(t, 1.4, 1.8)));
}

function beat2(g, S, t) {
  const T = g.time;
  const ctx = g.ctx;
  withDrift(g, T, 'x2-b', 0.014, () => deepSky(g, T, { seed: 'x2-sky', stars: 170 }));
  // main stage: the two galaxies fall toward each other (stepped drift)
  const m = g.ease.inOutSine(g.p(step(g, t, 10), 0.4, 11.5, 'linear'));
  const ax = g.lerp(430, 790, m), bx = g.lerp(1250, 1130, m);
  const cy = 330;
  const oa = { x: ax, y: cy + 8 * Math.sin(T * 0.4), R: 175, rot: -0.35, tilt: 0.55 };
  const ob = { x: bx, y: cy - 8 * Math.sin(T * 0.4), R: 175, rot: 0.55, tilt: 0.5 };
  const stride = g.quality < 0.75 ? 2 : 1;
  drawGalaxy(g, S.GA, { ...oa, spin: 0.1 * T, sizeK: 1.5, stride });
  drawGalaxy(g, S.GB, { ...ob, spin: -0.09 * T, sizeK: 1.5, stride });
  glowAt(g, (ax + bx) / 2, cy, 140 + 120 * m, '#ffe2b0', 0.1 + 0.3 * m);
  g.text.label('Ngân Hà', 410, 150, { size: 38, color: '#cfe0ff', alpha: win(g, t, 0.8, 1.6, 4.5, 5.5), box: true });
  g.text.label('Andromeda', 1270, 150, { size: 38, color: '#cfe0ff', alpha: win(g, t, 0.8, 1.6, 4.5, 5.5), box: true });
  // arrows toward each other
  const aa = win(g, t, 1.0, 2.0, 7.0, 8.0);
  if (aa > 0) {
    const w = 8 * Math.sin(T * 2.2);
    for (const [x0, x1, c] of [[ax + 190, ax + 280 + w, '#ffe9a0'], [bx - 190, bx - 280 - w, '#ffe9a0']]) {
      ctx.save();
      ctx.globalAlpha = aa; ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x0, cy + 190); ctx.lineTo(x1, cy + 190); ctx.stroke();
      const d = Math.sign(x1 - x0);
      ctx.beginPath(); ctx.moveTo(x1 + d * 16, cy + 190); ctx.lineTo(x1, cy + 176); ctx.lineTo(x1, cy + 204); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }
  // future strip: four stop-motion frames
  const FR = [
    { t: 3.2, cap: 'Bây giờ', sep: 1.0, merge: 0 },
    { t: 5.6, cap: 'Sau vài tỷ năm...', sep: 0.62, merge: 0 },
    { t: 8.0, cap: '...xuyên qua nhau', sep: 0.2, merge: 0.5 },
    { t: 10.4, cap: 'Milkomeda?', sep: 0, merge: 1 },
  ];
  const fw = 400, fh = 230, gap = 46, x0 = (1920 - (4 * fw + 3 * gap)) / 2, y0 = 590;
  FR.forEach((f, i) => {
    const a = g.p(t, f.t, f.t + 0.5, 'outBack');
    if (a <= 0) return;
    const cx = x0 + i * (fw + gap) + fw / 2, fy = y0 + fh / 2;
    ctx.save();
    ctx.translate(cx, fy); ctx.scale(0.9 + 0.1 * a, 0.9 + 0.1 * a); ctx.translate(-cx, -fy);
    ctx.globalAlpha = Math.min(1, a);
    ctx.fillStyle = 'rgba(4,8,22,0.88)';
    ctx.strokeStyle = i === 3 ? 'rgba(255,226,176,0.9)' : 'rgba(150,180,255,0.6)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(cx - fw / 2, y0, fw, fh, 22); ctx.fill(); ctx.stroke();
    ctx.save();
    ctx.beginPath(); ctx.roundRect(cx - fw / 2, y0, fw, fh, 22); ctx.clip();
    const sepPx = 120 * f.sep;
    if (f.merge < 1) {
      mini(g, S, 0, cx - sepPx - 18 * (1 - f.sep), fy - 6, 52, -0.35, 0.55, 0, 1);
      mini(g, S, 1, cx + sepPx + 18 * (1 - f.sep), fy + 6, 52, 0.5, 0.5, 0, 1);
      if (f.merge > 0) {                                  // tidal tails
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(200,220,255,0.35)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(cx - 40, fy - 10); ctx.quadraticCurveTo(cx - 110, fy - 80, cx - 170, fy - 60); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + 40, fy + 10); ctx.quadraticCurveTo(cx + 110, fy + 80, cx + 170, fy + 60); ctx.stroke();
      }
    } else {
      glowAt(g, cx, fy, 120, '#ffb070', 0.5);
      glowAt(g, cx, fy, 66, '#ffe2b0', 0.8);
      ctx.fillStyle = '#fff4d8';
      for (let k = 0; k < 40; k++) { const q = S.mini[2][k % 34]; ctx.globalAlpha = 0.7; ctx.fillRect(cx + Math.cos(q.a * 3 + k) * q.d * 74, fy + Math.sin(q.a * 3 + k) * q.d * 62, q.s, q.s); }
    }
    ctx.restore();
    ctx.restore();
    g.text.label(f.cap, cx, y0 + fh + 40, { size: 30, color: i === 3 ? '#ffe2b0' : '#cfe0ff', alpha: a, box: true });
    if (i < 3 && a > 0.6) {                               // little "next" arrow
      const nx = cx + fw / 2 + gap / 2;
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#ffe9a0';
      ctx.beginPath(); ctx.moveTo(nx - 9, fy - 12); ctx.lineTo(nx + 9, fy); ctx.lineTo(nx - 9, fy + 12); ctx.closePath(); ctx.fill(); ctx.restore();
    }
  });
  chip(g, 'Có thể sau vài tỷ năm', 960, 70, { size: 38, alpha: win(g, t, 7.6, 8.6, 9.8, 10.4), border: '#ffe9a0', icon: '⏳' });
  chip(g, 'Các nhà khoa học vẫn đang tính lại', 960, 70, { size: 38, alpha: g.p(t, 10.2, 11.2), border: '#9fc0ff', icon: '🔭' });
  // loupe: two swarms of stars slide through each other
  const la = g.p(t, 12.6, 13.8);
  if (la > 0) {
    const lx = 1590, ly = 300, lr = 170;
    const mid = { x: (ax + bx) / 2, y: cy };
    ctx.save();
    ctx.globalAlpha = la * 0.6; ctx.strokeStyle = '#ffe9a0'; ctx.lineWidth = 3; ctx.setLineDash([8, 8]);
    ctx.beginPath(); ctx.moveTo(mid.x + 70, mid.y); ctx.lineTo(lx - lr, ly); ctx.stroke();
    ctx.restore();
    loupe(g, lx, ly, lr, () => {
      ctx.fillStyle = '#02040c'; ctx.fillRect(lx - lr, ly - lr, lr * 2, lr * 2);
      const ph = Math.sin(step(g, T, 12) * 0.9);
      const dx = ph * 70;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const q of S.sa) { ctx.fillStyle = '#9fc4ff'; ctx.globalAlpha = 0.95; ctx.fillRect(lx - 40 - dx + q.x - q.s / 2, ly + q.y - q.s / 2, q.s, q.s); }
      for (const q of S.sb) { ctx.fillStyle = '#ffb070'; ctx.globalAlpha = 0.95; ctx.fillRect(lx + 40 + dx + q.x - q.s / 2, ly + q.y - q.s / 2, q.s, q.s); }
      ctx.restore();
    }, { alpha: la, rim: '#ffe9a0' });
    g.text.label('Sao lướt qua nhau,', lx, ly + lr + 36, { size: 32, color: '#ffe9c0', alpha: la, box: true });
    g.text.label('không va vào nhau!', lx, ly + lr + 80, { size: 32, color: '#ffe9c0', alpha: la, box: true });
  }
}

export default {
  id: 'c01s04x2',
  images: { andro: 'c01/andromeda' },
  ambient: { name: 'hum', vol: 0.1 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: 11, hint: 'Bấm để xem hai thiên hà gặp nhau', hotspot: { x: 700, y: 470 },
      sfx: [{ at: 0.4, name: 'hum', opts: { dur: 5, vol: 0.25 } }, { at: 5.2, name: 'whoosh', opts: { vol: 0.25 } }, { at: 9.7, name: 'sparkle', opts: { vol: 0.35 } }, { at: 15.2, name: 'chime', opts: { vol: 0.4 } }] },
    { id: 'b2', duration: 12, hint: 'Bấm để xem tiếp', hotspot: { x: 960, y: 330 },
      sfx: [{ at: 0.4, name: 'whoosh', opts: { vol: 0.3 } }, { at: 3.3, name: 'pop', opts: { vol: 0.25 } }, { at: 5.7, name: 'pop', opts: { vol: 0.25 } }, { at: 8.1, name: 'pop', opts: { vol: 0.25 } }, { at: 10.5, name: 'chime', opts: { vol: 0.4 } }, { at: 12.7, name: 'rumble', opts: { dur: 3, vol: 0.25 } }] },
  ],

  init(S, g) { build(S, g); },

  render(g, b, t, S) {
    if (b < 0) { beat1(g, S, 0); plate(g, 'Andromeda', 'thiên hà hàng xóm', g.p(t, 0.3, 1.2)); return; }
    if (b === 0) { beat1(g, S, t); return; }
    beat2(g, S, t);
  },
};
