/**
 * scenes/c01/s05x1.js — explore "Ngôi sao khách năm 1054" (c01s05x1), parent c01s05.
 *
 * Role:      scene module (spec §3.1). b1 a night in 1054: a curved-roof observatory tower, two robed
 *            astronomers, a new star flares beside the horn of the Bull (Kim Ngưu), a scroll unrolls with
 *            brush strokes, and day/night cycles (stepped) while the star stays visible · b2 almost
 *            1,000 years later a telescope ring opens on the same spot: the REAL Crab Nebula photo,
 *            then a zoom to its heart where a neutron star sweeps two lighthouse beams (slowed down) ·
 *            b3 Orion with pulsing red Betelgeuse, "một ngày nào đó sẽ nổ — rất xa, an toàn", and a
 *            labelled imaginary daytime frame.
 * Inputs:    render(g, b, t, S); image crab = c01/crab_nebula (NASA/ESA, read-only).
 *            Times follow the narration sentences (content/explore/c01.json + manifest durations).
 * Outputs:   draws one 1920x1080 frame on g.ctx.
 * Invariants: pure and deterministic (tables from g.rng in init; tower baked through g.layer);
 *            t may exceed duration, loops idle; <= ~1,200 primitives per frame.
 * Failure:   a missing image shows the engine placeholder; the scene still renders.
 */
import { backdrop, withDrift } from './_lib.js';
import { TAU, rgba, soft, glowAt, win, chip, chip2, plate, loupe, step, spikeStar } from './_explore_wp2.js';

const GUEST = { x: 1372, y: 300 };                   // the 1054 guest star, beside the lower horn tip
const TAURUS = {
  stars: [[1000, 430, 0], [940, 350, 1], [900, 470, 1], [850, 405, 1], [1180, 360, 1], [1400, 322, 0], [1160, 280, 1], [1420, 170, 0]],
  lines: [[1, 0], [2, 0], [3, 1], [3, 2], [0, 4], [4, 5], [0, 6], [6, 7]],
};
const ORION = {
  stars: [[584, 268, '#ff7a4a', 12], [896, 292, '#cfe0ff', 8], [656, 530, '#e6efff', 6], [754, 515, '#e6efff', 6], [853, 501, '#e6efff', 6], [615, 796, '#ffd0a0', 6], [910, 815, '#bcd4ff', 10]],
  lines: [[0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6], [0, 1]],
};

function build(S, g) {
  const r = g.rng('c01s05x1');
  S.stars = Array.from({ length: 150 }, () => ({ x: r() * 1920, y: r() * 760, s: 1 + r() * 1.7, a: 0.3 + 0.7 * r(), ph: r() * TAU }));
  S.glyph = Array.from({ length: 7 }, () => Array.from({ length: 5 }, () => ({ dx: (r() - 0.5) * 20, dy: r() * 26, l: 10 + r() * 22, a: (r() - 0.5) * 1.6, w: 2.5 + r() * 3 })));
}

function skyColors(dayK) {
  return [[2, 4, 14], [10, 20, 48], [86, 150, 215], [196, 224, 244]].map((c) => c);   // [night top, night low, day top, day low]
}

/** Baked foreground: hill + the observatory tower with curved eaves. */
function towerLayer(g) {
  return g.layer('c01s05x1:tower', 1920, 700, (c) => {
    c.translate(0, -380);
    c.fillStyle = '#05080f';
    c.beginPath(); c.moveTo(0, 1080); c.lineTo(0, 880);
    c.quadraticCurveTo(250, 800, 520, 850); c.quadraticCurveTo(900, 900, 1300, 860); c.quadraticCurveTo(1650, 830, 1920, 870); c.lineTo(1920, 1080); c.closePath(); c.fill();
    const tx = 360, by = 835;
    c.fillRect(tx - 100, by - 190, 200, 200);                            // base
    c.fillRect(tx - 80, by - 270, 160, 90);                             // second storey
    // curved roofs (three tiers)
    const roof = (cx, y, w, h) => {
      c.beginPath();
      c.moveTo(cx - w, y + 8);
      c.quadraticCurveTo(cx - w * 0.55, y + 4, cx - w * 0.3, y - h * 0.5);
      c.quadraticCurveTo(cx - w * 0.1, y - h, cx, y - h * 1.05);
      c.quadraticCurveTo(cx + w * 0.1, y - h, cx + w * 0.3, y - h * 0.5);
      c.quadraticCurveTo(cx + w * 0.55, y + 4, cx + w, y + 8);
      c.quadraticCurveTo(cx + w * 0.4, y - 8, cx, y - 6);
      c.quadraticCurveTo(cx - w * 0.4, y - 8, cx - w, y + 8);
      c.closePath(); c.fill();
      c.strokeStyle = 'rgba(140,170,255,0.35)'; c.lineWidth = 3; c.stroke();
    };
    roof(tx, by - 188, 150, 52);
    roof(tx, by - 268, 120, 50);
    c.fillRect(tx - 54, by - 330, 108, 62);
    roof(tx, by - 328, 96, 62);
    c.fillRect(tx - 3, by - 420, 6, 40);                                  // finial
    c.beginPath(); c.arc(tx, by - 424, 8, 0, TAU); c.fill();
    // balcony rail
    c.fillRect(tx - 150, by - 192, 300, 8);
    for (let i = 0; i < 13; i++) c.fillRect(tx - 148 + i * 24, by - 192, 5, 36);
    // small trees
    for (const [x, h] of [[640, 130], [720, 90], [1650, 150], [1770, 110]]) {
      c.fillRect(x - 5, 875 - h * 0.4, 10, h * 0.4);
      c.beginPath(); c.arc(x, 875 - h * 0.65, h * 0.38, 0, TAU); c.fill();
    }
  });
}

function robed(g, x, y, h, T, point) {
  const ctx = g.ctx;
  ctx.save();
  ctx.translate(x, y);
  const s = h / 100;
  ctx.scale(s, s);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const sway = Math.sin(T * 1.3) * 1.5;
  const draw = (col, grow) => {                       // pass 1: slightly fatter pale-blue rim, pass 2: the dark figure
    ctx.fillStyle = col; ctx.strokeStyle = col;
    ctx.beginPath(); ctx.moveTo(-10 - grow, -72); ctx.lineTo(10 + grow, -72); ctx.lineTo(18 + grow, 0); ctx.lineTo(-18 - grow, 0); ctx.closePath(); ctx.fill();   // robe
    ctx.beginPath(); ctx.arc(0, -82, 8.5 + grow, 0, TAU); ctx.fill();
    ctx.fillRect(-12 - grow, -92 - grow, 24 + 2 * grow, 4 + grow);                                                                                          // flat hat brim
    ctx.fillRect(-6 - grow, -99 - grow, 12 + 2 * grow, 8 + grow);
    ctx.lineWidth = 6 + 2 * grow;
    ctx.beginPath(); ctx.moveTo(-8, -68); ctx.lineTo(-17, -45); ctx.stroke();
    ctx.beginPath();
    if (point) { ctx.moveTo(8, -68); ctx.lineTo(28, -100 + sway); } else { ctx.moveTo(8, -68); ctx.lineTo(16, -45); }
    ctx.stroke();
  };
  draw('rgba(150,185,255,0.55)', 1.6);
  draw('#0a0d17', 0);
  ctx.restore();
}

function constellation(g, def, a, T, o = {}) {
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = a * 0.55;
  ctx.strokeStyle = '#a8c4ff'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
  ctx.beginPath();
  for (const [i, j] of def.lines) { ctx.moveTo(def.stars[i][0], def.stars[i][1]); ctx.lineTo(def.stars[j][0], def.stars[j][1]); }
  ctx.stroke();
  ctx.restore();
  def.stars.forEach((s, i) => {
    const col = o.color ? o.color(s, i) : '#eaf0ff';
    spikeStar(g, s[0], s[1], 5 + (s[2] === 0 ? 2 : 0) + 0.8 * Math.sin(T * 1.8 + i), col, 0.35, a);
  });
}

/** Paper scroll with brush strokes unrolling left to right. open 0..1. */
function scroll(g, S, x, y, w, h, open, T) {
  if (open <= 0) return;
  const ctx = g.ctx;
  const pw = Math.max(20, w * open);
  ctx.save();
  ctx.translate(x - w / 2, y - h / 2);
  ctx.fillStyle = '#e8d2a0';
  ctx.beginPath(); ctx.roundRect(0, 0, pw, h, 6); ctx.fill();
  const gr = ctx.createLinearGradient(0, 0, pw, 0);
  gr.addColorStop(0, 'rgba(120,80,30,0.35)'); gr.addColorStop(0.1, 'rgba(120,80,30,0)'); gr.addColorStop(0.9, 'rgba(120,80,30,0)'); gr.addColorStop(1, 'rgba(120,80,30,0.3)');
  ctx.fillStyle = gr; ctx.fillRect(0, 0, pw, h);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, pw, h); ctx.clip();
  ctx.strokeStyle = '#1b1208'; ctx.lineCap = 'round';
  const cols = Math.floor((pw - 70) / 40);
  for (let c = 0; c < cols; c++) {
    const gl = S.glyph[c % S.glyph.length];
    const cx = pw - 50 - c * 40;
    gl.forEach((q, k) => {
      ctx.lineWidth = q.w;
      const y0 = 28 + k * 42 + q.dy * 0.4;
      ctx.beginPath();
      ctx.moveTo(cx + q.dx - Math.cos(q.a) * q.l * 0.5, y0 - Math.sin(q.a) * q.l * 0.5);
      ctx.quadraticCurveTo(cx + q.dx, y0 + q.l * 0.2, cx + q.dx + Math.cos(q.a) * q.l * 0.5, y0 + Math.sin(q.a) * q.l * 0.5);
      ctx.stroke();
    });
  }
  ctx.fillStyle = '#b3201a';
  ctx.fillRect(pw - 56, h - 54, 30, 30);
  ctx.restore();
  for (const rx of [0, pw]) {                            // wooden rollers
    ctx.fillStyle = '#6a3c1c';
    ctx.beginPath(); ctx.roundRect(rx - 9, -12, 18, h + 24, 8); ctx.fill();
    ctx.fillStyle = '#c99a5c';
    ctx.fillRect(rx - 9, -12, 18, 7); ctx.fillRect(rx - 9, h + 5, 18, 7);
  }
  ctx.restore();
  void T;
}

function nightSky(g, S, T, dayK) {
  const ctx = g.ctx;
  backdrop(g, T, { seed: 'x1s05-sky', c0: '#02040e', c1: '#101c3e', stars: 0, neb: [] });
  ctx.save();
  for (const q of S.stars) {
    ctx.globalAlpha = q.a * 0.75 * (0.7 + 0.3 * Math.sin(T * 1.4 + q.ph)) * (1 - dayK);
    ctx.fillStyle = '#fff'; ctx.fillRect(q.x, q.y, q.s, q.s);
  }
  ctx.restore();
  if (dayK > 0) {
    const gr = ctx.createLinearGradient(0, 0, 0, 880);
    gr.addColorStop(0, '#4f93d8'); gr.addColorStop(1, '#bfe0f4');
    ctx.save();
    ctx.globalAlpha = dayK; ctx.fillStyle = gr; ctx.fillRect(-300, -300, 2520, 1300);
    ctx.restore();
    glowAt(g, 700, 190, 300, '#fff6d0', 0.5 * dayK);
    ctx.save(); ctx.globalAlpha = dayK; ctx.fillStyle = '#fffbe8'; ctx.beginPath(); ctx.arc(700, 190, 46, 0, TAU); ctx.fill(); ctx.restore();
  }
  void skyColors;
}

function beat1(g, S, t) {
  const T = g.time;
  const ctx = g.ctx;
  const cyc = t > 14.1 ? g.stepped(t - 14.1, 6) : 0;
  const dayK = t > 14.1 ? 0.5 - 0.5 * Math.cos(cyc * TAU / 2.4) : 0;
  withDrift(g, T, 's05x1-a', 0.01, () => {
    nightSky(g, S, T, dayK);
    constellation(g, TAURUS, 1 - dayK, T, { color: (s, i) => (i === 0 ? '#ffb070' : '#eaf0ff') });
    // the guest star appears (flare) near the lower horn tip
    const fl = g.p(t, 3.4, 4.6, 'outBack');
    if (fl > 0) {
      const pulse = 1 + 0.08 * Math.sin(T * 5);
      glowAt(g, GUEST.x, GUEST.y, 200 * fl * pulse, '#ffd9a0', 0.5);
      spikeStar(g, GUEST.x, GUEST.y, 15 * fl * pulse, '#fff0cf', 1, fl);
    }
    // "yesterday it was not there": ghost ring
    const gh = win(g, t, 8.2, 9.0, 9.8, 10.6);
    if (gh > 0) {
      ctx.save();
      ctx.globalAlpha = gh * 0.9; ctx.strokeStyle = '#ffe9a0'; ctx.lineWidth = 3; ctx.setLineDash([8, 8]); ctx.lineDashOffset = -T * 14;
      ctx.beginPath(); ctx.arc(GUEST.x, GUEST.y, 44, 0, TAU); ctx.stroke();
      ctx.restore();
    }
  });
  g.text.label('Kim Ngưu (con bò tót)', 1010, 540, { size: 38, color: '#d6e4ff', alpha: win(g, t, 1.2, 2.2, 6.0, 6.8) * (1 - dayK), box: true });
  g.text.label('Sao mới!', GUEST.x, GUEST.y - 84, { size: 48, color: '#fff0cf', alpha: win(g, t, 4.8, 5.6, 8.0, 8.8), box: true });
  g.text.label('Hôm trước chưa có!', GUEST.x, GUEST.y + 96, { size: 42, color: '#ffe9a0', alpha: win(g, t, 8.3, 9.2, 10.0, 10.8), box: true });
  // observatory
  ctx.drawImage(towerLayer(g), 0, 380);
  const bx = 360, by = 835;
  glowAt(g, bx + 118, by - 160, 70, '#ffb457', 0.5 + 0.1 * Math.sin(T * 2.2));       // lantern
  ctx.fillStyle = '#7a1d12'; ctx.beginPath(); ctx.ellipse(bx + 118, by - 158, 9, 12, 0, 0, TAU); ctx.fill();
  robed(g, bx - 44, by - 190, 134, T, true);
  robed(g, bx + 44, by - 190, 126, T + 1, false);
  // scroll
  const open = g.ease.outCubic(g.p(t, 10.0, 13.2, 'linear'));
  scroll(g, S, 1380, 650, 520, 250, open, T);
  g.text.label('Họ ghi lại trên giấy cuộn', 1380, 818, { size: 34, color: '#ffeccb', alpha: win(g, t, 10.4, 11.4, 13.6, 14.4), box: true });
  // 23 days: the star stays in the daytime sky
  const ca = g.p(t, 14.1, 15.0);
  if (ca > 0) {
    const day = Math.min(23, 1 + Math.floor(g.p(step(g, t, 6), 14.2, 17.0, 'linear') * 23));
    chip(g, `Ban ngày vẫn thấy sao: ngày ${day} / 23`, 1160, 850, { size: 36, alpha: ca, border: '#ffe9a0', icon: '☀' });
  }
  if (t < 1.8) plate(g, 'Ngôi sao khách', 'năm 1054', g.p(t, 0.3, 1.0) * (1 - g.p(t, 1.4, 1.8)));
}

function crab(g) {
  return g.layer('c01s05x1:crab', 900, 900, (c) => {
    c.drawImage(g.img('crab'), 0, 0, 900, 900);
    c.globalCompositeOperation = 'destination-in';
    const gr = c.createRadialGradient(450, 450, 0, 450, 450, 450);
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.82, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = gr; c.fillRect(0, 0, 900, 900);
  });
}

function beat2(g, S, t) {
  const T = g.time;
  const ctx = g.ctx;
  nightSky(g, S, T, 0);
  constellation(g, TAURUS, 0.5, T);
  ctx.drawImage(towerLayer(g), 0, 380);
  // the telescope ring opens on the guest-star spot and glides to the centre
  const op = g.ease.inOutCubic(g.p(t, 0.9, 4.6, 'linear'));
  const rr = g.lerp(46, 350, op);
  const lx = g.lerp(GUEST.x, 960, op), ly = g.lerp(GUEST.y, 500, op);
  const zoom = 1 + 1.4 * g.ease.inOutCubic(g.p(t, 11.6, 15.6, 'linear'));
  glowAt(g, lx, ly, rr * 1.5, '#9fc0ff', 0.2 * op);
  loupe(g, lx, ly, rr, () => {
    ctx.fillStyle = '#02030a'; ctx.fillRect(lx - rr, ly - rr, rr * 2, rr * 2);
    ctx.save();
    ctx.translate(lx, ly);
    const sc = (rr / 350) * zoom;
    ctx.scale(sc, sc);
    ctx.translate(-0, -0);
    const na = g.p(t, 1.6, 4.4);
    ctx.globalAlpha = na;
    ctx.rotate(0.01 * Math.sin(T * 0.1));
    ctx.drawImage(crab(g), -520, -520, 1040, 1040);
    ctx.globalAlpha = 1;
    ctx.restore();
    // neutron star at the heart + two lighthouse beams (slowed down), drawn in screen space
    const heart = g.p(t, 11.6, 13.0);
    if (heart > 0) {
      ctx.fillStyle = `rgba(0,2,12,${0.5 * heart})`;
      ctx.fillRect(lx - rr, ly - rr, rr * 2, rr * 2);
      const ang = T * 1.3;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 2; k++) {
        const a = ang + k * Math.PI, len = rr * 1.1;
        const gr = ctx.createLinearGradient(lx, ly, lx + Math.cos(a) * len, ly + Math.sin(a) * len);
        gr.addColorStop(0, `rgba(210,232,255,${0.85 * heart})`); gr.addColorStop(1, 'rgba(120,170,255,0)');
        ctx.fillStyle = gr;
        ctx.beginPath(); ctx.moveTo(lx, ly);
        ctx.lineTo(lx + Math.cos(a - 0.05) * len, ly + Math.sin(a - 0.05) * len);
        ctx.lineTo(lx + Math.cos(a + 0.05) * len, ly + Math.sin(a + 0.05) * len);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      glowAt(g, lx, ly, 70, '#bcd8ff', 0.8 * heart);
      glowAt(g, lx, ly, 20, '#ffffff', heart);
    }
  }, { alpha: op, rim: '#cfe0ff', w: 8 });
  chip(g, 'Gần 1.000 năm sau', 960, 96, { size: 42, alpha: win(g, t, 0.3, 1.3, 4.6, 5.4), border: '#ffe9a0', icon: '🔭' });
  chip(g, 'Tinh vân Con Cua', 960, 96, { size: 44, alpha: win(g, t, 5.0, 6.0, 11.2, 12.0), border: '#ffb070', icon: '☁' });
  g.text.label('phần còn lại của ngôi sao đã nổ', 960, 868, { size: 36, color: '#ffe9c0', alpha: win(g, t, 8.0, 9.2, 11.2, 12.0), box: true });
  const ha = g.p(t, 11.8, 12.8);
  if (ha > 0) {
    chip2(g, 'Sao neutron ở giữa', 'quay ≈ 30 vòng mỗi giây (đây là hình quay chậm)', 1500, 760, { size: 34, alpha: ha, border: '#bcd8ff' });
    g.text.label('hai chùm sáng quét như ngọn hải đăng', 1500, 470, { size: 34, color: '#d6e8ff', alpha: ha, box: true });
  }
}

function beat3(g, S, t) {
  const T = g.time;
  const ctx = g.ctx;
  withDrift(g, T, 's05x1-c', 0.01, () => {
    nightSky(g, S, T, 0);
    const bet = 1 + 0.12 * Math.sin(T * 2.5) + 0.04 * Math.sin(T * 6.1);
    constellation(g, ORION, g.p(t, 0.2, 1.4), T, { color: (s) => s[2] });
    glowAt(g, ORION.stars[0][0], ORION.stars[0][1], 170 * bet, '#ff6a3a', 0.5 * g.p(t, 0.5, 1.5));
    glowAt(g, ORION.stars[0][0], ORION.stars[0][1], 70 * bet, '#ffb080', 0.65);
    const pr = (T * 0.45) % 1;                                       // slow breathing rings: "the star is old and restless"
    ctx.save(); ctx.globalAlpha = 0.35 * (1 - pr) * g.p(t, 1.5, 2.5); ctx.strokeStyle = '#ff9a6a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(ORION.stars[0][0], ORION.stars[0][1], 40 + 120 * pr, 0, TAU); ctx.stroke(); ctx.restore();
  });
  g.text.label('Chòm Lạp Hộ', 760, 130, { size: 52, color: '#eaf1ff', alpha: win(g, t, 1.0, 2.0, 7.0, 7.8), box: true });
  g.text.label('Betelgeuse — vai đỏ', 400, 205, { size: 40, color: '#ffc0a0', alpha: g.p(t, 3.7, 4.7), box: true, line: { x: 570, y: 258 } });
  g.text.label('đang già đi', 400, 250, { size: 30, color: '#ffd9c0', alpha: g.p(t, 4.8, 5.8) });
  // right column: will explode someday, but far away
  chip2(g, 'Một ngày nào đó sẽ nổ', 'có thể trong 100.000 năm tới', 1500, 230, { size: 36, alpha: g.p(t, 8.9, 9.9), border: '#ff9a7a' });
  const fa = g.p(t, 9.8, 11.0);
  if (fa > 0) {                                           // imaginary daytime frame
    const px = 1260, py = 330, pw = 480, ph = 290;
    ctx.save();
    ctx.globalAlpha = fa;
    ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 24); ctx.clip();
    const sky = ctx.createLinearGradient(0, py, 0, py + ph);
    sky.addColorStop(0, '#4a90d8'); sky.addColorStop(1, '#bfe0f4');
    ctx.fillStyle = sky; ctx.fillRect(px, py, pw, ph);
    glowAt(g, px + 130, py + 90, 120, '#fff6d0', 0.7);
    ctx.fillStyle = '#fffbe8'; ctx.beginPath(); ctx.arc(px + 130, py + 90, 30, 0, TAU); ctx.fill();
    const pu = 1 + 0.1 * Math.sin(T * 3);
    glowAt(g, px + 350, py + 120, 60 * pu, '#ffffff', 0.9);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(px + 350, py + 120, 11 * pu, 0, TAU); ctx.fill();
    ctx.fillStyle = '#5c8a50'; ctx.beginPath(); ctx.moveTo(px, py + ph); ctx.lineTo(px, py + 244); ctx.quadraticCurveTo(px + 200, py + 214, px + pw, py + 250); ctx.lineTo(px + pw, py + ph); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.save(); ctx.globalAlpha = fa; ctx.strokeStyle = 'rgba(255,233,160,0.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 24); ctx.stroke(); ctx.restore();
    g.text.label('Tranh tưởng tượng', px + pw / 2, py + ph + 36, { size: 32, color: '#ffe9c0', alpha: fa, box: true });
    g.text.label('Mặt Trời', px + 130, py + 160, { size: 28, color: '#ffffff', alpha: fa });
    g.text.label('sao nổ?', px + 350, py + 175, { size: 28, color: '#ffffff', alpha: fa });
  }
  const fl = g.p(t, 15.3, 16.6);
  if (fl > 0) {
    const ex = 1180, ey = 820;
    ctx.save();
    ctx.globalAlpha = fl * 0.8; ctx.strokeStyle = '#9fe0a0'; ctx.lineWidth = 3; ctx.setLineDash([4, 12]); ctx.lineDashOffset = -T * 20; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(ex - 30, ey - 22); ctx.lineTo(ORION.stars[0][0] + 40, ORION.stars[0][1] + 30); ctx.stroke();
    ctx.restore();
    glowAt(g, ex, ey, 60, '#5aa0ff', 0.5 * fl);
    ctx.save(); ctx.globalAlpha = fl; ctx.fillStyle = '#4a9aff'; ctx.beginPath(); ctx.arc(ex, ey, 20, 0, TAU); ctx.fill(); ctx.fillStyle = '#6ad08a'; ctx.beginPath(); ctx.arc(ex - 6, ey - 4, 8, 0, TAU); ctx.fill(); ctx.restore();
    g.text.label('Trái Đất', ex, ey + 48, { size: 30, color: '#d6f0ff', alpha: fl, box: true });
    g.text.label('rất, rất xa', 880, 560, { size: 38, color: '#d6f0ff', alpha: fl, box: true });
  }
  chip2(g, 'Ở rất xa', 'Trái Đất vẫn an toàn', 1500, 770, { size: 40, alpha: g.p(t, 15.5, 16.6), border: '#9fe0a0' });
}

export default {
  id: 'c01s05x1',
  images: { crab: 'c01/crab_nebula' },
  ambient: { name: 'wind', vol: 0.1 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: 12, hint: 'Bấm để nhìn qua kính thiên văn', hotspot: { x: 1372, y: 300 },
      sfx: [{ at: 1.5, name: 'wind', opts: { dur: 6, vol: 0.18 } }, { at: 3.4, name: 'chime', opts: { vol: 0.55 } }, { at: 10.4, name: 'whoosh', opts: { vol: 0.2 } }, { at: 14.2, name: 'chime', opts: { vol: 0.25 } }] },
    { id: 'b2', duration: 12, hint: 'Bấm để xem ngôi sao khác đang già đi', hotspot: { x: 960, y: 470 },
      sfx: [{ at: 1.0, name: 'whoosh', opts: { vol: 0.35 } }, { at: 5.0, name: 'sparkle', opts: { vol: 0.4 } }, { at: 11.8, name: 'hum', opts: { dur: 6, vol: 0.3 } }, { at: 12.4, name: 'pop', opts: { vol: 0.2 } }, { at: 13.6, name: 'pop', opts: { vol: 0.2 } }, { at: 14.8, name: 'pop', opts: { vol: 0.2 } }, { at: 16.0, name: 'pop', opts: { vol: 0.2 } }, { at: 17.2, name: 'pop', opts: { vol: 0.2 } }] },
    { id: 'b3', duration: 10, hint: 'Bấm để xem tiếp', hotspot: { x: 560, y: 250 },
      sfx: [{ at: 0.4, name: 'sparkle', opts: { vol: 0.3 } }, { at: 3.8, name: 'hum', opts: { dur: 4, vol: 0.2, pitch: 0.7 } }, { at: 9.9, name: 'sparkle', opts: { vol: 0.3 } }] },
  ],

  init(S, g) { build(S, g); },

  render(g, b, t, S) {
    if (b < 0) { beat1(g, S, 0); plate(g, 'Ngôi sao khách', 'năm 1054', g.p(t, 0.3, 1.2)); return; }
    if (b === 0) { beat1(g, S, t); return; }
    if (b === 1) { beat2(g, S, t); return; }
    beat3(g, S, t);
  },
};
