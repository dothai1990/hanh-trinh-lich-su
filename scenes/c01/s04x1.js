/**
 * scenes/c01/s04x1.js — explore "Ngân Hà – dòng sông bạc trên trời" (c01s04x1), parent c01s04.
 *
 * Role:      scene module (spec §3.1, iteration-3 storyboard §1). b1 the Milky Way seen from above as a
 *            pinwheel of light, our Sun two-thirds out on an arm, a light-dot crossing the disc
 *            ("100.000 năm"), "100–400 tỷ ngôi sao" · b2 the Sun makes one stepped lap round the
 *            centre (≈ 230 triệu năm) and a Herrerasaurus pops up where it started, then a zoom to
 *            the black hole in the core · b3 a Vietnamese countryside at night: the Milky Way band
 *            ("sông Ngân"), Chức Nữ and Ngưu Lang, a bridge of birds, a little "mưa ngâu".
 * Inputs:    render(g, b, t, S); images: dino = c05/eoraptor (it is the Herrerasaurus cut-out, read-only).
 *            Event times follow the narration (content/explore/c01.json, manifest durations): each
 *            caption/effect appears with the sentence that speaks of it (≈ char share of the mp3).
 * Outputs:   draws one 1920x1080 frame on g.ctx.
 * Invariants: pure and deterministic (all tables from g.rng in init; ground baked via g.layer);
 *            t may exceed duration (idle loops keep running through g.time); <= ~1,800 primitives
 *            per frame, galaxy stars thinned with g.quality.
 * Failure:   none expected; `?check=c01s04x1` must pass with no warnings.
 */
import { makeGalaxy, drawGalaxy, withDrift, backdrop, ring } from './_lib.js';
import { TAU, rgba, soft, glowAt, win, fmt, chip, chip2, plate, deepSky, plane, pinwheel, spikeStar, step } from './_explore_wp2.js';

const GO = { x: 700, y: 520, R: 400, rot: -0.35, tilt: 0.9 };
const SUN_RAD = 0.66;
const WIND = 6.6;
const TH0 = WIND * SUN_RAD;          // disc angle of the arm point where the Sun marker sits
const ZOOM_T = [14.2, 18.0];
const VEGA = { x: 700, y: 236 }, ALTAIR = { x: 1255, y: 566 };
const BAND_A = -0.45;

function build(S, g) {
  const r = g.rng('c01s04x1');
  S.G = makeGalaxy(g, 'wp2-mw', 1150, { arms: 2, wind: WIND });
  S.glints = S.G.stars.map((s, i) => ({ s, i })).filter((q) => q.s.big).slice(0, 12).map((q, k) => ({ rad: q.s.rad, th: q.s.th, ph: r() * 6, per: 2.2 + r() * 2, k }));
  // b3 night sky
  S.band = Array.from({ length: 360 }, () => {
    const u = (r() - 0.5) * 2600, v = (r() + r() + r() - 1.5) * 150;
    return { x: 960 + u * Math.cos(BAND_A) - v * Math.sin(BAND_A), y: 400 + u * Math.sin(BAND_A) + v * Math.cos(BAND_A), s: 0.8 + r() * 1.6, a: 0.3 + 0.7 * r(), ph: r() * TAU };
  });
  S.fly = Array.from({ length: 26 }, () => ({ x: 120 + r() * 1700, y: 790 + r() * 140, ph: r() * TAU, sp: 0.2 + r() * 0.3, sz: 5 + r() * 5 }));
  S.birds = Array.from({ length: 24 }, (_, i) => ({ u: i / 23, ph: r() * TAU, off: (r() - 0.5) * 16 }));
}

/** Baked countryside foreground (y 420..1080): tree line, paddies, bamboo, stilt house. */
function ground(g) {
  return g.layer('c01s04x1:ground', 1920, 660, (c) => {
    c.translate(0, -420);
    const r = g.rng('x1-ground');
    // far tree line
    c.fillStyle = '#060b16';
    c.beginPath();
    c.moveTo(0, 800);
    for (let x = 0; x <= 1920; x += 24) c.lineTo(x, 770 - 22 * Math.abs(Math.sin(x * 0.011 + 1)) - 14 * r());
    c.lineTo(1920, 800); c.closePath(); c.fill();
    // paddies
    const gr = c.createLinearGradient(0, 780, 0, 1080);
    gr.addColorStop(0, '#0e1d33'); gr.addColorStop(1, '#040810');
    c.fillStyle = gr;
    c.fillRect(0, 782, 1920, 300);
    for (let i = 0; i < 12; i++) {
      const y = 790 + i * i * 2.4 + i * 10, h = 5 + i * 2.6;
      c.fillStyle = `rgba(120,160,230,${0.05 + 0.012 * i})`;
      c.fillRect(0, y, 1920, h * 0.5);
    }
    c.strokeStyle = 'rgba(2,5,10,0.85)';                 // dikes (bờ ruộng)
    c.lineWidth = 7;
    for (let k = 0; k < 4; k++) {
      c.beginPath(); c.moveTo(380 + k * 330, 790); c.lineTo(-300 + k * 760, 1090); c.stroke();
    }
    // bamboo clumps
    const bamboo = (bx, n, spread, lean) => {
      for (let i = 0; i < n; i++) {
        const x0 = bx + (r() - 0.5) * spread, top = 330 + r() * 260, l = lean + (r() - 0.5) * 120;
        c.strokeStyle = '#04070d';
        c.lineWidth = 6 + r() * 5;
        c.lineCap = 'round';
        c.beginPath(); c.moveTo(x0, 815); c.quadraticCurveTo(x0 + l * 0.2, (815 + top) / 2, x0 + l, top); c.stroke();
        c.lineWidth = 2;
        for (let j = 0; j < 6; j++) {
          const u = 0.15 + j * 0.14, px = x0 + l * u * u * 1.0, py = 815 + (top - 815) * u;
          c.beginPath(); c.moveTo(px - 6, py); c.lineTo(px + 6, py); c.stroke();
        }
        for (let j = 0; j < 14; j++) {                   // drooping leaves at the top
          const a = Math.PI * (0.1 + 0.8 * r()), len = 55 + r() * 60;
          const px = x0 + l * (0.78 + 0.22 * r()), py = top + r() * 130;
          c.lineWidth = 3 + r() * 2;
          c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(px + Math.cos(a) * len * 0.6, py - 10, px + Math.cos(a) * len, py + Math.sin(a) * len * 0.5 + 18); c.stroke();
        }
      }
    };
    bamboo(150, 8, 240, -80);
    bamboo(1800, 5, 170, 70);
    // stilt house (nhà sàn)
    const hx = 1500, hy = 815;
    c.fillStyle = '#05080f';
    for (let i = 0; i < 6; i++) c.fillRect(hx - 130 + i * 52, hy - 70, 9, 72);
    c.fillRect(hx - 150, hy - 80, 310, 14);
    c.fillRect(hx - 126, hy - 160, 260, 82);
    c.beginPath();
    c.moveTo(hx - 190, hy - 150); c.quadraticCurveTo(hx - 120, hy - 186, hx - 80, hy - 238);
    c.lineTo(hx + 90, hy - 238); c.quadraticCurveTo(hx + 130, hy - 186, hx + 200, hy - 150);
    c.quadraticCurveTo(hx + 20, hy - 178, hx - 190, hy - 150); c.closePath(); c.fill();
    c.fillRect(hx - 100, hy - 244, 8, 22); c.fillRect(hx + 82, hy - 244, 8, 22);
    c.fillStyle = '#ffb457';
    c.globalAlpha = 0.9;
    c.fillRect(hx - 40, hy - 142, 34, 36);
    c.fillRect(hx + 28, hy - 142, 34, 36);
    c.globalAlpha = 1;
    c.fillStyle = '#05080f';
    c.fillRect(hx - 40, hy - 125, 34, 3); c.fillRect(hx - 25, hy - 142, 3, 36);
    c.fillRect(hx + 28, hy - 125, 34, 3); c.fillRect(hx + 43, hy - 142, 3, 36);
  });
}

function pinwheelBadge(g, t, a) {
  const x = 1500, y = 330;
  glowAt(g, x, y, 190, '#ffd9a0', 0.16 * a);
  pinwheel(g, x, y, 110, g.stepped(t, 12) * 1.7, a);
  g.text.label('giống chiếc chong chóng!', x, y + 290, { size: 40, color: '#ffeccb', alpha: a, box: true });
}

/** Black hole with a glowing, lensed accretion disc. */
function blackHole(g, x, y, r, t, a) {
  if (a <= 0) return;
  const ctx = g.ctx;
  glowAt(g, x, y, r * 7, '#ff7a2a', 0.34 * a);
  glowAt(g, x, y, r * 3.4, '#ffb060', 0.4 * a);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(x, y);
  ctx.rotate(-0.22);
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i++) {
    ctx.strokeStyle = rgba(g, i < 2 ? '#ff8a34' : '#ffe0a0', 0.55 - i * 0.1);
    ctx.lineWidth = r * (0.7 - i * 0.14);
    ctx.beginPath(); ctx.ellipse(0, 0, r * 2.5, r * 0.62, 0, 0, TAU); ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = Math.min(1, a * 2.5);
  ctx.fillStyle = '#000';
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
  ctx.globalAlpha = a;
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i++) {                                    // the near half of the disc passes in FRONT of the hole
    ctx.strokeStyle = rgba(g, i < 2 ? '#ff8a34' : '#ffe0a0', 0.6 - i * 0.1);
    ctx.lineWidth = r * (0.7 - i * 0.14);
    ctx.beginPath(); ctx.ellipse(0, 0, r * 2.5, r * 0.62, 0, 0.02, Math.PI - 0.02); ctx.stroke();
  }
  ctx.strokeStyle = rgba(g, '#ffd9a0', 0.8);                    // lensed ring over the top
  ctx.lineWidth = r * 0.16;
  ctx.beginPath(); ctx.arc(0, 0, r * 1.18, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  const ha = t * 1.6;                                           // a hot spot racing round the disc
  glowAt(g, Math.cos(ha) * r * 2.5, Math.sin(ha) * r * 0.62, r * 0.7, '#fff2c8', 0.9);
  ctx.restore();
}

function galaxyLayer(g, S, spin, sizeK = 1.5, alpha = 1) {
  const stride = g.quality < 0.75 ? 2 : 1;
  glowAt(g, GO.x, GO.y, 560, '#6a8cff', 0.12 * alpha);
  drawGalaxy(g, S.G, { ...GO, spin, sizeK, stride, alpha });
}

function sunMarker(g, S, pos, t, a, label = true) {
  const pulse = 0.5 + 0.5 * Math.sin(t * 4);
  glowAt(g, pos.x, pos.y, 44 + 12 * pulse, '#ffd24a', 0.85 * a);
  glowAt(g, pos.x, pos.y, 14, '#ffffff', a);
  ring(g, pos.x, pos.y, 30 + 8 * pulse, { color: '#ffe9a0', w: 3.5, alpha: 0.9 * a, t });
  void label; void S;
}

function beat1(g, S, t) {
  const T = g.time;
  withDrift(g, T, 'x1-a', 0.02, () => {
    deepSky(g, T, { seed: 'x1-sky' });
    galaxyLayer(g, S, 0.012 * T);
  });
  const sun = plane(GO, SUN_RAD, TH0 + 0.012 * T);
  // intro words + pinwheel
  const pw = win(g, t, 0.4, 1.4, 5.2, 6.2);
  if (pw > 0) pinwheelBadge(g, t, pw);
  g.text.label('Dải Ngân Hà nhìn từ trên cao', 960, 120, { size: 50, color: '#eaf1ff', alpha: win(g, t, 1.4, 2.6, 5.4, 6.2), box: true });
  // the Sun
  const sa = g.p(t, 5.8, 6.8);
  if (sa > 0) {
    sunMarker(g, S, sun, T, sa);
    g.text.label('Mặt Trời ở đây', 330, 200, { size: 48, color: '#ffe9a0', alpha: sa, line: sun, box: true });
    chip2(g, 'Một cánh tay xoắn', 'cách tâm khoảng 2/3 đường ra rìa', 1500, 330, { size: 36, alpha: sa, border: '#ffd24a' });
  }
  // light crossing the whole disc
  const y = GO.y, x0 = GO.x - GO.R, x1 = GO.x + GO.R;
  const pa = win(g, t, 11.8, 12.6);
  const lp = g.p(step(g, t, 24), 12.5, 17.0, 'linear');
  if (pa > 0) {
    const ctx = g.ctx;
    ctx.save();
    ctx.globalAlpha = pa * 0.85;
    ctx.strokeStyle = '#ffe9a0';
    ctx.lineWidth = 3;
    ctx.setLineDash([16, 10]);
    ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    for (const px of [x0, x1]) { ctx.moveTo(px, y - 20); ctx.lineTo(px, y + 20); }
    ctx.stroke();
    ctx.restore();
    const px = x0 + (x1 - x0) * lp;
    const tr = ctx.createLinearGradient(x0, 0, px, 0);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    tr.addColorStop(0, 'rgba(255,230,160,0)');
    tr.addColorStop(1, 'rgba(255,240,200,0.8)');
    ctx.strokeStyle = tr;
    ctx.lineWidth = 8;
    ctx.globalAlpha = pa;
    ctx.beginPath(); ctx.moveTo(Math.max(x0, px - 340), y); ctx.lineTo(px, y); ctx.stroke();
    ctx.restore();
    glowAt(g, px, y, 54, '#fff2c8', pa);
    glowAt(g, px, y, 20, '#ffffff', pa);
    chip(g, `Ánh sáng đã bay: ${fmt(100000 * lp)} năm`, 1500, 520, { size: 36, alpha: pa, border: '#ffe9a0' });
  }
  // many stars
  const ca = g.p(t, 17.0, 18.0);
  if (ca > 0) {
    chip(g, '100–400 tỷ ngôi sao', 1500, 650, { size: 40, alpha: ca, border: '#9fc0ff', icon: '✨' });
    S.glints.forEach((q, i) => {
      const k = Math.max(0, Math.sin((t - 17 - i * 0.18) * 3.2));
      if (k > 0) { const p = plane(GO, q.rad, q.th + 0.012 * T); spikeStar(g, p.x, p.y, 5 + 4 * k, '#cfe0ff', k * 0.8, ca * k); }
    });
  }
  if (t < 1.8) plate(g, 'Ngân Hà', 'dòng sông bạc trên trời', g.p(t, 0.3, 1.0) * (1 - g.p(t, 1.4, 1.8)));
}

function beat2(g, S, t) {
  const T = g.time;
  const zp = g.p(t, ZOOM_T[0], ZOOM_T[1], 'inOutCubic');
  const z = 1 + 1.2 * zp;
  g.ctx.save();
  g.ctx.translate(GO.x, GO.y); g.ctx.scale(z, z); g.ctx.translate(-GO.x, -GO.y);
  deepSky(g, T, { seed: 'x1-sky', stars: 160 });
  galaxyLayer(g, S, 0.012 * 14, 1.5 / Math.sqrt(z), 1 - 0.7 * zp);
  g.ctx.restore();
  const gone = 1 - g.p(t, 13.6, 14.4);
  // dashed orbit + a stepped lap
  const T0 = 1.0, T1 = 9.0;
  const prog = g.ease.inOutSine(g.p(step(g, t, 8), T0, T1, 'linear'));
  const ang = TH0 + 0.012 * 14 + TAU * prog;
  const marker = plane(GO, SUN_RAD, ang);
  const ctx = g.ctx;
  if (gone > 0) {
    ctx.save();
    ctx.globalAlpha = gone;
    ctx.strokeStyle = 'rgba(255,233,160,0.45)';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 12]);
    ctx.beginPath();
    for (let i = 0; i <= 90; i++) { const p = plane(GO, SUN_RAD, TH0 + 0.012 * 14 + (i / 90) * TAU); if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#ffd24a';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const n = Math.max(2, Math.round(90 * prog));
    for (let i = 0; i <= n; i++) { const p = plane(GO, SUN_RAD, TH0 + 0.012 * 14 + (i / 90) * TAU); if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); }
    ctx.stroke();
    ctx.restore();
    sunMarker(g, S, marker, T, gone);
    g.text.label('Mặt Trời', marker.x - 4, marker.y - 52, { size: 34, color: '#ffe9a0', alpha: gone * g.p(t, 0.4, 1.2), box: true });
    chip(g, 'Một vòng ≈ 230 triệu năm', 1500, 300, { size: 40, alpha: win(g, t, 4.6, 5.6) * gone, border: '#ffd24a', icon: '⏳' });
    // the dinosaur pops up where the lap started
    const pop = g.p(t, 9.2, 10.0, 'outBack');
    if (pop > 0) {
      const bx = 1470, by = 560;
      glowAt(g, bx, by, 260, '#ffb86a', 0.22 * pop * gone);
      ctx.save();
      ctx.globalAlpha = gone;
      ctx.beginPath(); ctx.arc(bx, by, 170 * pop, 0, TAU);
      ctx.fillStyle = 'rgba(20,16,30,0.78)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,200,130,0.9)'; ctx.lineWidth = 4; ctx.stroke();
      ctx.restore();
      g.creature('dino', { x: bx, y: by + 56, length: 280 * pop, facing: 'right', t: g.stepped(T, 10), alpha: pop * gone, silhouette: 1, silhouetteColor: '#ffe3b0', tail: { amp: 0.03, hz: 0.5 } });
      chip2(g, 'Lần trước ở đúng chỗ này', '230 triệu năm trước: khủng long đầu tiên!', bx, by + 250, { size: 32, alpha: g.p(t, 9.8, 10.8) * gone, border: '#ffb86a' });
      ctx.save();
      ctx.globalAlpha = 0.6 * g.p(t, 9.6, 10.4) * gone;
      ctx.strokeStyle = '#ffd9a0'; ctx.lineWidth = 3; ctx.setLineDash([8, 8]);
      ctx.beginPath(); ctx.moveTo(marker.x + 40, marker.y); ctx.lineTo(bx - 150, by - 40); ctx.stroke();
      ctx.restore();
    }
  }
  // zoom into the core: black hole
  const bh = g.p(t, 15.2, 17.4);
  if (bh > 0) {
    const dk = ctx.createRadialGradient(GO.x, GO.y, 40, GO.x, GO.y, 520);
    dk.addColorStop(0, `rgba(2,3,10,${0.85 * bh})`); dk.addColorStop(1, 'rgba(2,3,10,0)');
    ctx.fillStyle = dk; ctx.fillRect(0, 0, g.W, g.H);
    blackHole(g, GO.x, GO.y, 30 + 40 * bh, T, bh);
    chip2(g, 'Hố đen ở tâm', 'nặng khoảng 4 triệu Mặt Trời', 1500, 640, { size: 38, alpha: g.p(t, 15.0, 16.2), border: '#ff9a4a' });
  }
}

function beat3(g, S, t) {
  const T = g.time;
  const ctx = g.ctx;
  const nebColors = ['#03050c', '#1c3070', '#7f9be0', '#efe6ff'];
  withDrift(g, T, 'x1-c', 0.012, () => {
    backdrop(g, T, { seed: 'x1-night', c0: '#01030a', c1: '#16305a', stars: 260, starA: 0.9, neb: [] });
    const neb = g.fx.nebula('x1-milkyway', { w: 1024, h: 768, colors: nebColors, density: 0.7, scale: 1.2, warp: 1.2 });
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.62;
    ctx.translate(960, 400); ctx.rotate(BAND_A);
    ctx.drawImage(neb, -1750, -250, 3500, 500);
    ctx.globalAlpha = 0.28;
    ctx.drawImage(neb, -1750, -420, 3500, 840);
    ctx.restore();
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const q of S.band) {
      ctx.globalAlpha = q.a * (0.65 + 0.35 * Math.sin(T * 1.6 + q.ph));
      ctx.fillStyle = '#eaf0ff';
      ctx.fillRect(q.x - q.s / 2, q.y - q.s / 2, q.s, q.s);
    }
    ctx.restore();
    // two bright stars on either bank
    const sa = g.p(t, 2.6, 4.0);
    spikeStar(g, VEGA.x, VEGA.y, 9 + 1.2 * Math.sin(T * 2), '#cfe0ff', 0.8, sa);
    spikeStar(g, ALTAIR.x, ALTAIR.y, 8.5 + 1.2 * Math.sin(T * 2.3 + 1), '#fff0cf', 0.8, sa);
    // reflection of the sky in the paddies
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 800, 1920, 300); ctx.clip();
    ctx.globalAlpha = 0.16;
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(960, 1210); ctx.scale(1, -0.5); ctx.rotate(BAND_A * 0.4);
    ctx.drawImage(neb, -1750, -250, 3500, 500);
    ctx.restore();
    ctx.drawImage(ground(g), 0, 420);
    // window light + fireflies
    glowAt(g, 1475, 690, 110, '#ffb457', 0.35);
    glowAt(g, 1546, 690, 90, '#ffb457', 0.3);
    for (const f of S.fly) {
      const x = f.x + 40 * Math.sin(T * f.sp + f.ph), y = f.y + 26 * Math.sin(T * f.sp * 1.7 + f.ph * 2);
      glowAt(g, x, y, f.sz * 3.4, '#d6ff7a', 0.55 * Math.max(0, Math.sin(T * 1.9 + f.ph)));
    }
  });
  // labels (sentences: 0.3 sông Ngân, 7.5 Chức Nữ / Ngưu Lang, 11.7 bridge, 17.0 mưa ngâu)
  g.text.label('Sông Ngân', 1150, 255, { size: 56, color: '#e6eeff', alpha: win(g, t, 1.0, 2.2, 7.0, 7.8), box: true });
  g.text.label('Chức Nữ', VEGA.x, VEGA.y + 70, { size: 46, color: '#cfe0ff', alpha: g.p(t, 7.6, 8.6), box: true });
  g.text.label('Ngưu Lang', ALTAIR.x, ALTAIR.y + 70, { size: 46, color: '#ffe9c0', alpha: g.p(t, 9.0, 10.0), box: true });
  // bridge of birds (stepped wing flaps)
  ctx.save();
  ctx.strokeStyle = '#f4f7ff';
  ctx.lineCap = 'round';
  ctx.lineWidth = 3.6;
  const cx = (VEGA.x + ALTAIR.x) / 2 - 60, cy = Math.min(VEGA.y, ALTAIR.y) - 130;
  S.birds.forEach((q, i) => {
    const a = g.p(t, 11.7 + i * 0.2, 12.4 + i * 0.2);
    if (a <= 0) return;
    const u = q.u, mu = 1 - u;
    const x = mu * mu * VEGA.x + 2 * mu * u * cx + u * u * ALTAIR.x, y = mu * mu * VEGA.y + 2 * mu * u * cy + u * u * ALTAIR.y + q.off;
    const f = Math.sin(g.stepped(T, 8) * 7 + q.ph);
    ctx.globalAlpha = a * 0.95;
    ctx.beginPath();
    ctx.moveTo(x - 21, y - f * 12); ctx.quadraticCurveTo(x - 8, y - 13 - f * 6, x, y); ctx.quadraticCurveTo(x + 8, y - 13 - f * 6, x + 21, y - f * 12);
    ctx.stroke();
  });
  ctx.restore();
  g.text.label('Đàn chim bắc cầu', 960, 120, { size: 48, color: '#fff2d8', alpha: win(g, t, 13.0, 14.2, 18.6, 19.4), box: true });
  // mưa ngâu: a gentle drizzle
  const ra = g.p(t, 17.0, 19.0);
  if (ra > 0) {
    g.fx.fall({ seed: 'x1-rain', count: 90, t: T, kind: 'rain', alpha: 0.45 * ra, wind: -20 });
    chip(g, 'Mưa ngâu · tháng 7 âm lịch', 1560, 150, { size: 38, alpha: g.p(t, 17.2, 18.2), border: '#9fc0ff', icon: '🌧' });
  }
}

export default {
  id: 'c01s04x1',
  images: { dino: 'c05/eoraptor' },
  ambient: { name: 'hum', vol: 0.1 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: 11, hint: 'Bấm để xem Mặt Trời bay vòng', hotspot: { x: 700, y: 520 },
      sfx: [{ at: 0.4, name: 'sparkle', opts: { vol: 0.3 } }, { at: 5.9, name: 'pop', opts: { vol: 0.35 } }, { at: 12.5, name: 'whoosh', opts: { vol: 0.3 } }, { at: 17.1, name: 'sparkle', opts: { vol: 0.5 } }] },
    { id: 'b2', duration: 11, hint: 'Bấm để ngắm sông Ngân', hotspot: { x: 960, y: 520 },
      sfx: [{ at: 1.0, name: 'whoosh', opts: { vol: 0.3 } }, { at: 9.2, name: 'pop', opts: { vol: 0.5 } }, { at: 14.6, name: 'hum', opts: { dur: 4, vol: 0.35, pitch: 0.6 } }] },
    { id: 'b3', duration: 10, hint: 'Bấm để về với mặt đất', hotspot: { x: 960, y: 420 },
      sfx: [{ at: 0.3, name: 'wind', opts: { dur: 6, vol: 0.18 } }, { at: 12.0, name: 'chirp', opts: { vol: 0.2 } }, { at: 14.2, name: 'chirp', opts: { vol: 0.18 } }, { at: 16.0, name: 'chirp', opts: { vol: 0.16 } }] },
  ],

  init(S, g) { build(S, g); },

  render(g, b, t, S) {
    if (b <= 0) { beat1(g, S, b < 0 ? 0 : t); if (b < 0) plate(g, 'Ngân Hà', 'dòng sông bạc trên trời', g.p(t, 0.3, 1.2)); return; }
    if (b === 1) { beat2(g, S, t); return; }
    beat3(g, S, t);
  },
};
