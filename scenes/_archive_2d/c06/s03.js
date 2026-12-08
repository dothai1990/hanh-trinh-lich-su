/**
 * scenes/c06/s03.js — c06s03 "Kỷ băng hà và voi ma mút" (khoảng 2,6 triệu đến 11.700 năm trước).
 *
 * Role:      b1 Earth in space: the white ice cap pulses (stepped) over the north, retreats, returns; a sea-level panel shows the
 *            sea dropping until a land bridge appears ("cầu đất"); snow starts to fall, b2 mammoth steppe (Eurasia) with a
 *            blizzard: three woolly mammoths walk in (size bracket ~3 m, a child beside), the lead one sweeps snow with its
 *            tusks, a woolly rhino grazes behind, b3 the Americas: a giant ground sloth reaches for a branch (dashed elephant
 *            outline for size), Smilodon yawns on a ledge (threat only, no chase; canine next to a pencil), b4 fur-clad people
 *            with plain walking staffs watch the mammoths from a ridge, iris to a cave where an ochre mammoth is drawn stroke by
 *            stroke, iris to a mammoth-bone hut by a fire, b5 warming: ice melts, the herd thins, an island lens (Wrangel) and a
 *            timeline show the pyramid BEFORE the last mammoth (it ends on its own idea), b6 "Tóm tắt" = engine recap montage +
 *            the "Tiếp theo" plate (the teaser for chapter 7 lives there).
 * Inputs:    scene contract (spec §3.1); images woolly_mammoth, woolly_rhino, smilodon, megatherium (c06), earth (c01).
 *            Durations follow the mp3 lengths; sfx and captions are retimed to the sentence starts of content/narration/c06.json.
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic; stop-motion stepping for animals and the cave drawing; labels at y <= ~850; snow and
 *            blizzard thinned by g.quality (<= ~450 particles); people are faceless silhouettes with walking staffs only, no
 *            spears raised, no hunting, no blood; Smilodon never chases anything.
 * Failure:   missing image -> engine placeholder; render keeps idling for any t beyond the beat duration.
 */
import * as L from './_lib.js';

const DUR = [22, 21.5, 22.5, 21, 21, 21.5];
const P6 = L.SKY6;
const CTA = '#ffd9a0';
const TAU = Math.PI * 2;

// ---------------------------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------------------------
function tundra(g, T, o = {}) {
  const cam = L.pan(T, { ax: 14, ay: 3 });
  const env = L.envTundra(g, cam, T, { pal: o.pal || P6.tundra, sunX: o.sunX, sunY: o.sunY, sunK: o.sunK });
  env.sky(); env.far(); env.mid(); env.ground();
  return { cam, env };
}

/** keyframed value with linear interpolation: kf = [[t, v], ...] */
function kf(t, pts) {
  if (t <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) { const a = pts[i - 1], b = pts[i]; return a[1] + (b[1] - a[1]) * ((t - a[0]) / (b[0] - a[0] || 1)); }
  return pts[pts.length - 1][1];
}

function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); }

function inset(g, cx, cy, R, a, from, fn) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = a;
  if (from) {
    const d = Math.hypot(cx - from.x, cy - from.y) || 1;
    ctx.strokeStyle = 'rgba(255,226,168,0.85)'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(cx - (cx - from.x) * R / d, cy - (cy - from.y) * R / d); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffe2a8'; ctx.beginPath(); ctx.arc(from.x, from.y, 7, 0, TAU); ctx.fill();
  }
  ctx.fillStyle = 'rgba(8,16,30,0.92)';
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R - 3, 0, TAU); ctx.clip();
  fn();
  ctx.restore();
  ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke();
  ctx.restore();
}

// =============================================================================================
// b1 — the ice comes and goes
// =============================================================================================
function iceCap(ctx, cx, cy, R, depth, south, T) {
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.clip();
  const dir = south ? 1 : -1;
  const edge = cy + dir * (R - depth * R * 0.95);
  const wob = (x) => 6 * Math.sin(x * 0.045 + 1) + 4 * Math.sin(x * 0.12 + 2) + 2 * Math.sin(x * 0.3 + T * 0.4);   // thin sliver: ice never reached Africa (R8)
  ctx.beginPath();
  ctx.moveTo(cx - R - 10, cy + dir * (R + 10));
  for (let x = cx - R - 10; x <= cx + R + 10; x += 10) ctx.lineTo(x, edge + wob(x));
  ctx.lineTo(cx + R + 10, cy + dir * (R + 10));
  ctx.closePath();
  const gr = ctx.createLinearGradient(0, cy + dir * R, 0, edge);
  gr.addColorStop(0, 'rgba(245,250,255,0.98)');
  gr.addColorStop(0.75, 'rgba(235,246,255,0.95)');
  gr.addColorStop(1, 'rgba(200,228,248,0.8)');
  ctx.fillStyle = gr;
  ctx.fill();
  ctx.strokeStyle = 'rgba(200,235,255,0.7)'; ctx.lineWidth = 5; ctx.stroke();
  ctx.restore();
}

function seaPanel(g, t, T) {
  const ctx = g.ctx;
  const k = g.p(t, 13.0, 14.0);
  if (k <= 0) return;
  const px = 1000, py = 215, pw = 820, ph = 520;
  ctx.save();
  ctx.globalAlpha = k;
  ctx.translate(px, py);
  rrect(ctx, 0, 0, pw, ph, 28);
  ctx.save(); ctx.clip();
  const sky = ctx.createLinearGradient(0, 0, 0, ph);
  sky.addColorStop(0, '#c9dcee'); sky.addColorStop(1, '#eaf2f8');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, pw, ph);
  const seaK = g.p(t, 14.8, 19.2, 'inOutSine');
  const level = g.lerp(250, 372, seaK);                          // sea surface (v grows downwards)
  // terrain profile
  const prof = (u) => {
    if (u < 190) return 238;
    if (u < 290) return g.lerp(238, 470, (u - 190) / 100);
    if (u < 520) return 470 - 160 * Math.exp(-Math.pow((u - 405) / 80, 2));       // seabed with a hump (the future bridge) peaking at v = 310
    if (u < 620) return g.lerp(470, 238, (u - 520) / 100);
    return 238;
  };
  // water first, terrain after: the hump pokes out once the sea drops below it
  const wg = ctx.createLinearGradient(0, level, 0, ph);
  wg.addColorStop(0, '#3a9ac2'); wg.addColorStop(1, '#0d4a72');
  ctx.fillStyle = wg;
  ctx.fillRect(0, level, pw, ph - level);
  ctx.strokeStyle = 'rgba(230,250,255,0.8)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, level); for (let x = 0; x <= pw; x += 20) ctx.lineTo(x, level + 2 * Math.sin(x * 0.04 + T * 1.5)); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, ph);
  for (let u = 0; u <= pw; u += 10) ctx.lineTo(u, prof(u));
  ctx.lineTo(pw, ph);
  ctx.closePath();
  const tg = ctx.createLinearGradient(0, 230, 0, ph);
  tg.addColorStop(0, '#8a7a5a'); tg.addColorStop(1, '#3a3022');
  ctx.fillStyle = tg;
  ctx.fill();
  // ice sheets on both coasts, growing with the cold
  const ik = g.p(t, 13.2, 17.0);
  ctx.fillStyle = '#f6fbff';
  [[0, 210], [620, 210]].forEach(([x0, w]) => {
    ctx.beginPath();
    ctx.moveTo(x0 - 4, 240);
    ctx.quadraticCurveTo(x0 + w * 0.35, 240 - 120 * ik, x0 + w * 0.8 + (x0 ? 40 : 0), 240 - 36 * ik);
    ctx.lineTo(x0 + w + 12, 240);
    ctx.closePath();
    ctx.fill();
  });
  ctx.restore();
  rrect(ctx, 0, 0, pw, ph, 28);
  ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 5; ctx.stroke();
  ctx.restore();
  // labels (outside the clip, in page coordinates)
  const a = k;
  L.chip(g, 'châu Á', px + 100, py + 60, { alpha: a, border: '#9fd8ff', size: 28 });
  L.chip(g, 'châu Mỹ', px + 720, py + 60, { alpha: a, border: '#9fd8ff', size: 28 });
  const sl = py + g.lerp(250, 372, seaK);
  ctx.save();
  ctx.globalAlpha = a * g.p(t, 14.8, 15.8);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(px + 405, py + 255); ctx.lineTo(px + 405, sl - 12); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(px + 405, sl - 2); ctx.lineTo(px + 391, sl - 28); ctx.lineTo(px + 419, sl - 28); ctx.closePath(); ctx.fill();
  ctx.restore();
  L.chip(g, 'biển hạ thấp', px + 405, py + 225, { alpha: a * g.p(t, 14.8, 15.8), border: '#9fd8ff', size: 28 });
  L.chip(g, 'cầu đất!', px + 405, py + 470, { alpha: g.p(t, 18.6, 19.6), border: '#ffe08a', size: 34, icon: '★' });
}

function renderB1(g, b, t, S) {
  const ctx = g.ctx;
  const T = g.time;
  const bg = ctx.createLinearGradient(0, 0, 0, L.H);
  bg.addColorStop(0, '#04081a'); bg.addColorStop(1, '#0a1430');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, L.W, L.H);
  g.fx.starfield({ seed: 's3stars', count: 420, t: T, drift: { x: -4, y: 1 }, twinkle: 0.6, depth: 1 });
  const slide = g.p(t, 12.2, 13.3, 'inOutCubic');
  const cx = b < 0 ? 960 : g.lerp(960, 520, slide), cy = 545, R = 290;
  g.fx.glow(cx, cy, R * 1.9, '#6aa8ff', 0.18);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(0.03 * Math.sin(T * 0.15));
  ctx.drawImage(g.img('earth'), -R, -R, R * 2, R * 2);
  ctx.restore();
  const ts = g.stepped(t, 5);
  // depth is the cap thickness as a fraction of the radius: <= 0.12 keeps it a thin top sliver (<= ~8 % of the diameter)
  const depth = kf(b < 0 ? 4 : ts, [[0, 0.03], [2, 0.04], [4.5, 0.07], [8.4, 0.1], [10.4, 0.05], [12.4, 0.11], [13.6, 0.09], [14.8, 0.12], [24, 0.12]]);
  iceCap(ctx, cx, cy, R, depth, false, T);
  iceCap(ctx, cx, cy, R, depth * 0.55, true, T);
  // cold rim light
  g.fx.glow(cx, cy - R * 0.9, 200 + 160 * depth * 5, '#dff2ff', 0.25 * depth * 5);
  if (b >= 0) {
    L.chip(g, 'băng dày hơn 3 km', cx, 180, { alpha: g.p(t, 2.6, 3.6) * (1 - g.p(t, 8.2, 9.0)), border: '#bfe8ff', size: 34, icon: '❄' });
    L.chip(g, 'băng tràn tới… rồi lại lùi', cx, 180, { alpha: g.p(t, 9.0, 10.0) * (1 - g.p(t, 12.0, 12.8)), border: '#bfe8ff', size: 34 });
    // pulse arrows next to the globe
    const dirUp = (t > 8.6 && t < 10.6) || (t > 13 && t < 14.4);
    if (t > 2 && t < 15) g.text.label(dirUp ? '↺' : '❄', cx + R + 70, cy - R * 0.5, { size: 54, color: '#bfe8ff', alpha: 0.5 + 0.3 * Math.sin(T * 4) });
    g.text.era('Kỷ băng hà', g.p(t, 12.1, 13.1), { sub: 'khoảng 2,6 triệu đến 11.700 năm trước' });
    seaPanel(g, t, T);
    g.fx.fall({ seed: 's3b1snow', count: Math.round(160 * g.p(t, 14.5, 18)), t: T, kind: 'snow', alpha: 0.8, wind: 40 });
  } else {
    g.text.era('Kỷ băng hà', g.p(t, 0.3, 1.3), { sub: 'Trái Đất lạnh dần' });
  }
  void S;
}

// =============================================================================================
// b2 — the mammoth steppe
// =============================================================================================
function renderB2(g, b, t, S) {
  const ctx = g.ctx;
  const T = g.time;
  const { cam } = tundra(g, T, { pal: P6.tundra, sunX: 1450, sunY: 330, sunK: 0.5 });
  ctx.save();
  ctx.translate(cam.x, cam.y);
  const ts = g.stepped(T, 12);
  const PL = 165;                                              // lead mammoth px per metre
  // walkers
  const r1 = L.runPath(g, t, { x0: 2250, x1: 760, t0: 0.3, t1: 8.0, ease: 'outQuad', stride: 330, fps: 12 });
  const r2 = L.runPath(g, t, { x0: 2560, x1: 1260, t0: 0.3, t1: 8.6, ease: 'outQuad', stride: 280, fps: 12 });
  const r3 = L.runPath(g, t, { x0: 2800, x1: 1570, t0: 0.3, t1: 9.0, ease: 'outQuad', stride: 200, fps: 12 });
  // rhino grazing far right
  const rh = L.animal(g, 'rhino', { x: 1660, y: 800, ppm: 125, facing: 'left', t: ts, head: { lift: -0.5 + 0.12 * Math.sin(T * 1.6) }, breathe: 0.012, haze: 0.25 });
  L.animal(g, 'mammoth', { x: r3.x, y: 826, ppm: 88, facing: 'left', t: r3.moving ? r3.cycles : ts, walk: r3.moving ? { hz: 1, amp: 4 } : null, breathe: 0.012, haze: 0.2 });
  L.animal(g, 'mammoth', { x: r2.x, y: 850, ppm: 140, facing: 'left', t: r2.moving ? r2.cycles : ts, walk: r2.moving ? { hz: 1, amp: 5 } : null, breathe: 0.012, haze: 0.1 });
  // lead mammoth: after 11.2 s it nods and sweeps the snow with its tusks
  const sweepT = t - 11.2;
  const sweep = sweepT > 0 && sweepT < 6 ? Math.max(0, Math.sin(sweepT * 2.8)) : 0;
  const lead = L.animal(g, 'mammoth', { x: r1.x, y: 888, ppm: PL, facing: 'left', t: r1.moving ? r1.cycles : ts, walk: r1.moving ? { hz: 1, amp: 6 } : null, tilt: 0.11 * L.stepK(sweep, 4), breathe: 0.012 });
  const tusk = L.imgPt(g, 'mammoth', { x: r1.x, y: 888, length: 4 * PL, facing: 'left' }, 0.14, 0.52);
  if (sweepT > 0.2 && sweepT < 6.2) {
    g.fx.particles({ seed: 's3sweep', count: 70, t: sweepT, origin: { x: tusk.x, y: 872 }, originSpread: 30, speed: [120, 300], angle: [-Math.PI * 0.95, -Math.PI * 0.55], life: [0.6, 1.3], size: [3, 8], colors: ['#ffffff', '#e6f0fa'], gravity: 420, loop: true, blend: 'source-over', alpha: 0.9, emitOver: 1.1 });
  }
  if (r1.moving) L.puffs(g, r1.steps.filter((s) => s.at <= t && t - s.at < 1.4).map((s) => ({ at: s.at, x: s.x, y: 892, size: 44 })), t, '#e8eff6');
  // the child for scale (appears at 3.5 s) and the 3 m bracket
  const ck = L.stepK(g.p(t, 3.6, 4.1, 'linear'), 4);
  L.popIn(g, 250, 896, ck, () => L.child(g, 0, 0, 1.2 * PL, { t: T }));
  ctx.restore();
  // 3 m bracket right of the lead (screen space)
  const bk = g.p(t, 4.2, 5.2) * (1 - g.p(t, 11.0, 11.8));
  if (bk > 0) {
    const bx = 1130;
    ctx.save();
    ctx.globalAlpha = bk;
    ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(bx, 888); ctx.lineTo(bx, 888 - 3 * PL); ctx.moveTo(bx - 14, 888); ctx.lineTo(bx + 14, 888); ctx.moveTo(bx - 14, 888 - 3 * PL); ctx.lineTo(bx + 14, 888 - 3 * PL); ctx.stroke();
    ctx.restore();
    L.chip(g, 'cao khoảng 3 m — gần bằng voi ngày nay', bx + 110, 888 - 3 * PL - 6, { alpha: bk, border: '#ffe2a8', size: 28, align: 'left' });
  }
  L.blizzard(g, T, 0.4 + 0.2 * g.p(t, 0, 3), { seed: 's3b2', wind: 180 });
  // labels
  const lx = lead.x;
  L.chip(g, 'voi ma mút lông xoăn', lx, 330, { alpha: g.p(t, 5.2, 6.2) * (1 - g.p(t, 17.0, 17.8)), border: CTA, size: 32 });
  const ear = L.imgPt(g, 'mammoth', { x: lead.x, y: 888, length: 4 * PL, facing: 'left' }, 0.47, 0.3);
  const fur = L.imgPt(g, 'mammoth', { x: lead.x, y: 888, length: 4 * PL, facing: 'left' }, 0.74, 0.34);
  const fat = L.imgPt(g, 'mammoth', { x: lead.x, y: 888, length: 4 * PL, facing: 'left' }, 0.66, 0.6);
  const pts = [['bộ lông dày', fur, 6.8, { x: 150, y: -60 }], ['đôi tai nhỏ', ear, 8.0, { x: -40, y: -120 }], ['lớp mỡ dưới da', fat, 9.2, { x: 170, y: 40 }]];
  pts.forEach(([text, p, t0, off]) => {
    const a = g.p(t, t0, t0 + 0.9) * (1 - g.p(t, 11.0, 11.8));
    if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + off.x * 0.6, p.y + off.y * 0.6); ctx.stroke(); ctx.fillStyle = '#ffe2a8'; ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, TAU); ctx.fill(); ctx.restore();
    L.chip(g, text, p.x + off.x, p.y + off.y, { alpha: a, border: '#ffe2a8', size: 28 });
  });
  L.chip(g, 'ngà cong dài khoảng 4 m', tusk.x + 60, tusk.y - 250, { alpha: g.p(t, 11.6, 12.6) * (1 - g.p(t, 17.0, 17.8)), border: '#ffe08a', size: 28 });
  L.chip(g, 'tê giác lông dày', rh.x, 540, { alpha: g.p(t, 17.2, 18.2), border: CTA, size: 30 });
  g.text.era('Thảo nguyên lạnh lẽo', g.p(t, 0.3, 1.3) * (1 - g.p(t, 4.5, 5.3)), { sub: 'châu Âu – châu Á' });
  void S; void b;
}

// =============================================================================================
// b3 — the Americas: ground sloth and Smilodon
// =============================================================================================
function renderB3(g, b, t, S) {
  const ctx = g.ctx;
  const T = g.time;
  const { cam, env } = tundra(g, T, { pal: P6.tundra, sunX: 600, sunY: 300, sunK: 0.45 });
  ctx.save();
  ctx.translate(cam.x, cam.y);
  // forest edge (left, centre) and a rocky ledge (right), baked once
  const LEDGE_Y = 792;
  const scenery = L.bake(g, 's3b3-scn', 120, 900, (c) => {
    [[110, 700], [300, 640], [950, 560]].forEach(([x, h], i) => L.conifer(c, x, 884, h, { color: '#2e4a42', trunk: '#3a342c', crownFrom: 0.3, tiers: 8, hi: '#f4f8fc', seed: 's3t' + i, wide: 0.2 }));
    const r = g.rng('s3-ledge');
    const ledge = c.createLinearGradient(0, LEDGE_Y, 0, 980);
    ledge.addColorStop(0, '#8a8f98'); ledge.addColorStop(0.5, '#5a5f68'); ledge.addColorStop(1, '#30343c');
    c.fillStyle = ledge;
    c.beginPath(); c.moveTo(1130, 990); c.lineTo(1200, 860); c.quadraticCurveTo(1290, 806, 1420, LEDGE_Y); c.lineTo(2100, LEDGE_Y - 4); c.lineTo(2100, 990); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(20,24,32,0.45)'; c.lineWidth = 3;                      // rock strata and cracks
    for (let i = 0; i < 9; i++) { const y = LEDGE_Y + 30 + i * 22; c.beginPath(); c.moveTo(1180 + i * 8, y); c.quadraticCurveTo(1500 + r() * 200, y + (r() - 0.5) * 22, 2100, y + (r() - 0.5) * 16); c.stroke(); }
    for (let i = 0; i < 6; i++) { const x = 1300 + r() * 700; c.beginPath(); c.moveTo(x, LEDGE_Y + 6); c.lineTo(x + (r() - 0.5) * 30, LEDGE_Y + 70 + r() * 80); c.stroke(); }
    c.fillStyle = '#f2f7fb';                                                      // snow cap
    c.beginPath(); c.moveTo(1205, 858); c.quadraticCurveTo(1290, 806, 1420, LEDGE_Y); c.lineTo(2100, LEDGE_Y - 4); c.lineTo(2100, LEDGE_Y + 14); c.quadraticCurveTo(1760, LEDGE_Y + 34, 1480, LEDGE_Y + 20); c.quadraticCurveTo(1330, LEDGE_Y + 20, 1230, 880); c.closePath(); c.fill();
    L.rock(c, 1240, 900, 150, 80, '#6a707a', 'lr1'); L.rock(c, 1960, 960, 220, 120, '#5a606a', 'lr2');
  });
  L.put(g, scenery, null, 1);
  // a ghost elephant (3 m) for size, then the sloth (3.5 m)
  const GY = 884, PPM = 150;
  const ek = g.p(t, 2.2, 3.4) * (1 - g.p(t, 9.6, 10.4));
  L.elephantOutline(g, 300, GY, 3 * PPM, ek, { dir: 1 });
  L.chip(g, 'cỡ một con voi', 330, GY - 3 * PPM - 70, { alpha: ek, border: '#ffe2a8', size: 28 });
  // the sloth reaches up for a branch (stepped: three tugs)
  const tug = (t0) => { const u = t - t0; return u < 0 || u > 1.6 ? 0 : Math.sin(Math.PI * u / 1.6); };
  const reach = L.stepK(Math.max(tug(9.4), tug(11.2), tug(13.0)), 5);
  const sx = 650, sh = 3.5 * PPM;
  ctx.save();
  ctx.translate(sx, GY);
  ctx.scale(1 + 0.012 * reach, 1 + 0.045 * reach);
  ctx.translate(-sx, -GY);
  L.animal(g, 'sloth', { x: sx, y: GY, height: sh, facing: 'right', t: g.stepped(T, 8), breathe: 0.012 });
  ctx.restore();
  // the branch: a limb of the spruce at x = 950, bending down toward the sloth's nose as it pulls
  const nose = L.imgPt(g, 'sloth', { x: sx, y: GY, height: sh, facing: 'right' }, 0.6, 0.06);
  const bx0 = 940, by0 = 520, bend = 46 * reach;
  const tipx = nose.x + 30, tipy = nose.y - 10 + bend * 0.3;
  ctx.save();
  ctx.strokeStyle = '#4a3a2a'; ctx.lineCap = 'round'; ctx.lineWidth = 14;
  ctx.beginPath(); ctx.moveTo(bx0, by0); ctx.quadraticCurveTo((bx0 + tipx) / 2, by0 - 40 + bend, tipx, tipy); ctx.stroke();
  for (let i = 0; i < 9; i++) {                                                    // needle tufts along the limb
    const u = (i + 1) / 10, px = g.lerp(bx0, tipx, u), py = g.lerp(by0, tipy, u) - 30 * Math.sin(u * Math.PI) * (1 - bend / 120);
    L.blob(ctx, px, py + 10, 36, 20, i % 2 ? '#2e5a46' : '#3e7a58', 0.95);
  }
  ctx.restore();
  // Smilodon on the ledge: yawns (stepped head lift), never moves toward anything
  const yw = (t0) => { const u = t - t0; return u < 0 || u > 2.2 ? 0 : Math.sin(Math.PI * u / 2.2); };
  const yawn = L.stepK(Math.max(yw(12.4), yw(15.0)), 6);
  const SMX = 1540;
  const sm = L.animal(g, 'smilodon', { x: SMX, y: LEDGE_Y + 8, ppm: 250, facing: 'right', t: g.stepped(T, 10), head: { lift: 0.3 * yawn, shake: 0.3 * yawn, hz: 7 }, tail: { amp: 0.05, hz: 0.6 }, breathe: 0.015 });
  if (yawn > 0.4) g.fx.particles({ seed: 's3yawn', count: 22, t: T, origin: { x: sm.mouth.x - 4, y: sm.mouth.y + 6 }, speed: [30, 90], angle: [-0.9, 0.1], life: [0.7, 1.3], size: [6, 14], colors: ['rgba(255,255,255,0.35)'], blend: 'source-over', loop: true, alpha: 0.6 * yawn });
  ctx.restore();
  L.blizzard(g, T, 0.22, { seed: 's3b3', wind: 90 });
  // labels
  L.chip(g, 'châu Mỹ', 190, 215, { alpha: g.p(t, 0.3, 1.2) * (1 - g.p(t, 5, 6)), border: '#9fd8ff', size: 32, icon: '📍' });
  L.chip(g, 'lười đất khổng lồ', sx + cam.x, GY - sh - 56, { alpha: g.p(t, 2.2, 3.2) * (1 - g.p(t, 15.5, 16.3)), border: CTA, size: 32 });
  L.chip(g, 'hổ răng kiếm', SMX + 150 + cam.x, 470, { alpha: g.p(t, 12.5, 13.5) * (1 - g.p(t, 15.5, 16.3)), border: '#ffb070', size: 32 });
  // inset: the long canine next to a pencil (16 s)
  const ik = g.p(t, 15.8, 16.8);
  const mouth = L.imgPt(g, 'smilodon', { x: SMX, y: LEDGE_Y + 8, ppm: 250, facing: 'right' }, 0.9, 0.27);
  const ICX = 1420, ICY = 300;
  inset(g, ICX, ICY, 175, ik, { x: mouth.x + cam.x, y: mouth.y + cam.y }, () => {
    L.canine(g, ICX + 50, ICY - 110, 215, 0.08);
    L.pencil(g, ICX - 90, ICY + 130, 250, -1.45);
  });
  L.chip(g, 'dài gần bằng cây bút chì!', ICX, ICY + 215, { alpha: g.p(t, 16.6, 17.6), border: '#ffe08a', size: 28 });
  L.chip(g, 'không phải hổ thật đâu!', 960, 215, { alpha: g.p(t, 18.6, 19.6), border: '#ffb070', size: 32 });
  g.text.era('Châu Mỹ thời băng giá', g.p(t, 0.3, 1.3) * (1 - g.p(t, 4.5, 5.3)), { sub: 'lười đất và hổ răng kiếm' });
  void env; void S; void b;
}

// =============================================================================================
// b4 — people, cave, hut
// =============================================================================================
function ridgeView(g, T, t) {
  const ctx = g.ctx;
  const { cam } = tundra(g, T, { pal: P6.tundraDusk, sunX: 1500, sunY: 430, sunK: 0.9 });
  g.fx.glow(1500, 440, 520, '#ffb070', 0.3);
  // far herd (tiny mammoth silhouettes, hazy) on the plain
  [[1180, 760, 150], [1320, 770, 190], [1470, 756, 130], [1620, 774, 170], [1770, 762, 120]].forEach(([x, y, len], i) => {
    L.animal(g, 'mammoth', { x: x + 6 * Math.sin(T * 0.1 + i), y, length: len, facing: 'left', t: g.stepped(T + i, 8), shadow: false, breathe: 0.01, tint: '#8a8fa8', silhouette: 0.55, silhouetteColor: '#2a3050', alpha: 0.95 });
  });
  // the near ridge (left) where the people stand
  const ridge = L.bake(g, 's3b4-ridge', 640, 440, (c) => {
    const gr = c.createLinearGradient(0, 760, 0, 1080);
    gr.addColorStop(0, '#e8f0f8'); gr.addColorStop(1, '#8a97a8');
    c.fillStyle = gr;
    c.beginPath(); c.moveTo(-160, 1100); c.lineTo(-160, 860); c.quadraticCurveTo(200, 790, 520, 810); c.quadraticCurveTo(820, 830, 1000, 960); c.lineTo(1100, 1100); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 14; i++) { c.beginPath(); c.ellipse(-60 + i * 80, 850 + 20 * Math.sin(i), 70, 12, 0, 0, TAU); c.fill(); }
  });
  L.put(g, ridge, cam, 1);
  // four people with plain walking staffs (one is small = a child), watching from afar
  const sway = (i) => 0.8 * Math.sin(T * 0.7 + i);
  [[250, 842, 230, 0], [390, 836, 215, 1], [520, 840, 160, 2], [630, 856, 205, 3]].forEach(([x, y, h, i]) => {
    L.person(g, x, y + sway(i), h, { dir: 1, walk: false, ph: 0, staff: true });
  });
  void t;
  return cam;
}

function caveView(g, T, t) {
  const ctx = g.ctx;
  const wall = L.bake(g, 's3b4-cave', 0, 1080, (c) => {
    const gr = c.createRadialGradient(560, 640, 80, 960, 540, 1300);
    gr.addColorStop(0, '#5a4636'); gr.addColorStop(0.6, '#2c2018'); gr.addColorStop(1, '#0a0705');
    c.fillStyle = gr; c.fillRect(-160, 0, L.W + 320, 1080);
    const r = g.rng('cavewall');
    for (let i = 0; i < 90; i++) {
      L.blob(c, r() * L.W, r() * 1080, 90 + r() * 200, 40 + r() * 100, r() < 0.5 ? '#6a523e' : '#1a120c', 0.28);
    }
    c.strokeStyle = 'rgba(10,6,4,0.55)'; c.lineWidth = 3;
    for (let i = 0; i < 22; i++) { const x = r() * L.W, y = r() * 900; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + (r() - 0.5) * 80, y + 60, x + (r() - 0.5) * 60, y + 140 + r() * 120); c.stroke(); }
    c.fillStyle = '#120c08';
    c.beginPath(); c.moveTo(-160, 1100); c.lineTo(-160, 930); c.quadraticCurveTo(500, 880, 1100, 960); c.quadraticCurveTo(1600, 1000, 2100, 920); c.lineTo(2100, 1100); c.closePath(); c.fill();
  });
  L.put(g, wall, null, 1);
  const flick = 0.85 + 0.15 * Math.sin(T * 9) * Math.sin(T * 5.3);
  g.fx.glow(330, 860, 760, '#ff8a30', 0.34 * flick);
  // hand prints (stencils) appear first
  [[1240, 400, 0.15, 0], [1380, 330, -0.1, 1], [1530, 440, 0.2, 2]].forEach(([x, y, rot, i]) => {
    const a = g.p(t, 9.6 + i * 0.5, 10.4 + i * 0.5);
    if (a > 0) L.handPrint(ctx, x, y, 70, `rgba(190,80,40,${0.75 * a})`, rot);
  });
  // the painting: stroke by stroke, 12 fps
  const p = L.stepK(g.p(t, 10.4, 14.0, 'linear'), 36);
  const tip = L.mammothArt(ctx, 520, 300, 880, p, '#d0682c');
  g.fx.glow(560, 520, 700, '#ff9a50', 0.1 * flick);
  // the painter's arm (a silhouette in fur sleeve) with a little ochre stick; the hand follows the pen tip
  if (tip && p < 1) {
    const ex = tip.x - 150, ey = tip.y + 190;                      // elbow
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const arm = (col, grow) => {
      ctx.strokeStyle = col; ctx.fillStyle = col;
      ctx.lineWidth = 58 + grow;
      ctx.beginPath(); ctx.moveTo(tip.x - 520, 1060); ctx.lineTo(ex, ey); ctx.stroke();                       // upper arm (fur sleeve)
      ctx.lineWidth = 40 + grow;
      ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(tip.x - 26, tip.y + 34); ctx.stroke();                   // forearm
      ctx.beginPath(); ctx.ellipse(tip.x - 8, tip.y + 20, 30 + grow / 2, 26 + grow / 2, -0.6, 0, TAU); ctx.fill();   // fist
      ctx.beginPath(); ctx.ellipse(tip.x - 36, tip.y + 2, 11 + grow / 2, 19 + grow / 2, 0.5, 0, TAU); ctx.fill();    // thumb
    };
    arm('rgba(255,170,90,0.75)', 6);
    arm('#0c0a10', 0);
    ctx.strokeStyle = '#5a4630'; ctx.lineWidth = 12;                                                           // fur cuff at the wrist
    ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.moveTo(tip.x - 100, tip.y + 120); ctx.lineTo(tip.x - 72, tip.y + 86); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#0c0a10';
    for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.ellipse(tip.x + 6 + k * 7, tip.y + 2 + k * 9, 8, 13, 0.7, 0, TAU); ctx.fill(); }   // fingers
    ctx.strokeStyle = '#d0682c'; ctx.lineWidth = 9;                                                            // the ochre stick
    ctx.beginPath(); ctx.moveTo(tip.x + 4, tip.y + 12); ctx.lineTo(tip.x - 2, tip.y - 2); ctx.stroke();
    ctx.restore();
  }
  L.campfire(g, 250, 930, 0.9, T, 1);
  g.fx.fall({ seed: 'cave-dust', count: 30, t: T, kind: 'dust', alpha: 0.4, wind: 6 });
  g.text.label('tranh voi ma mút trên vách hang', 960, 205, { size: 34, color: '#ffd9a0', alpha: g.p(t, 10.0, 11.0), box: true });
}

function hutView(g, T, t) {
  const ctx = g.ctx;
  const { cam } = tundra(g, T, { pal: P6.tundraDusk, sunX: 300, sunY: 560, sunK: 0.5 });
  L.wash(g, '#10143a', 0.34 * g.p(t, 14.4, 19));
  g.fx.starfield({ seed: 's3hut', count: 160, t: T, drift: { x: -2, y: 0 }, twinkle: 0.7, depth: 1, alpha: 0.8 * g.p(t, 15, 20) });
  void cam;
  const k = L.stepK(g.p(t, 14.8, 19.2, 'linear'), 12);
  const hx = 1230, hy = 850;
  g.fx.glow(hx, hy - 120, 520, '#ff9a40', 0.3 * g.p(t, 17, 20));
  L.boneHut(g, hx, hy, 620, k, T);
  L.campfire(g, 840, 880, 1.0, T, g.p(t, 16.4, 17.6));
  // two people sit near the fire (silhouettes)
  L.person(g, 700, 890, 170, { dir: 1, staff: true });
  L.person(g, 960, 894, 150, { dir: -1, staff: true });
  // smoke from the hut
  g.fx.particles({ seed: 's3smoke', count: 40, t: T, origin: { x: hx, y: hy - 380 }, originSpread: 14, speed: [20, 50], angle: [-Math.PI * 0.58, -Math.PI * 0.42], life: [3, 5], size: [18, 40], colors: ['rgba(200,200,215,0.3)'], blend: 'source-over', loop: true, alpha: 0.7 * g.p(t, 18, 20) });
  L.chip(g, 'lều bằng xương voi ma mút và da thú', 1230, 250, { alpha: g.p(t, 14.6, 15.6), border: '#efe4c8', size: 32 });
  L.chip(g, 'có nơi', 1230, 310, { alpha: g.p(t, 15.4, 16.4), border: '#ffd9a0', size: 26 });
}

function renderB4(g, b, t, S) {
  const T = g.time;
  ridgeView(g, T, t);
  L.chip(g, 'người xưa nhìn đàn voi ma mút từ xa', 700, 250, { alpha: g.p(t, 4.2, 5.2) * (1 - g.p(t, 8.2, 9.0)), border: CTA, size: 32 });
  g.text.era('Con người thời băng giá', g.p(t, 0.3, 1.3) * (1 - g.p(t, 5, 6)), { sub: 'áo lông, gậy chống' });
  const ip = g.p(t, 8.6, 10.0, 'inOutCubic');
  if (ip > 0) L.iris(g, ip, () => caveView(g, T, t), { cx: 960, cy: 600, maxR: 1700, rim: '#ffb070' });
  const jp = g.p(t, 14.0, 15.6, 'inOutCubic');
  if (jp > 0) L.iris(g, jp, () => hutView(g, T, t), { cx: 960, cy: 700, maxR: 1700, rim: '#ffd9a0' });
  void S; void b;
}

// =============================================================================================
// b5 — the cold ends, the last mammoths, the people walk on
// =============================================================================================
function renderB5(g, b, t, S) {
  const ctx = g.ctx;
  const T = g.time;
  const warm = g.p(t, 0.5, 9.5, 'inOutSine');
  const pal = L.mixPal(P6.tundra, P6.dawnThaw, warm);
  const { cam } = tundra(g, T, { pal, sunX: 1400, sunY: g.lerp(330, 270, warm), sunK: 0.5 + 0.4 * warm });
  // green spreads over the snow (a veil over the ground, plus fresh grass)
  ctx.save();
  ctx.globalAlpha = 0.62 * warm;
  const gv = ctx.createLinearGradient(0, 760, 0, 1080);
  gv.addColorStop(0, 'rgba(120,170,70,0)'); gv.addColorStop(0.15, 'rgba(120,170,70,1)'); gv.addColorStop(1, 'rgba(70,120,50,1)');
  ctx.fillStyle = gv; ctx.fillRect(-50, 760, L.W + 100, 330);
  ctx.restore();
  const gr = g.rng('s3-thaw');
  for (let i = 0; i < 46; i++) {
    const x = gr() * L.W, y = 820 + Math.pow(gr(), 0.7) * 240, a = g.p(t, 2 + gr() * 6, 5 + gr() * 6);
    ctx.globalAlpha = a * 0.9;
    L.grass(ctx, x, y, 24 + gr() * 40, gr() < 0.5 ? '#6f9a3a' : '#9bb04a', { blades: 6, sway: 0.4 * Math.sin(T + i), seed: 'th' + i });
    ctx.globalAlpha = 1;
  }
  g.fx.fall({ seed: 's3b5snow', count: Math.round(140 * (1 - warm)), t: T, kind: 'snow', alpha: 0.7, wind: 30 });
  // the herd thins: mammoths fade out one by one (5.3 s ...)
  ctx.save();
  ctx.translate(cam.x, cam.y);
  const ts = g.stepped(T, 10);
  [[560, 880, 140, 8.6], [980, 850, 120, 7.4], [1380, 830, 100, 6.2], [1720, 812, 80, 5.6], [260, 900, 150, 9.6]].forEach(([x, y, ppm, fade], i) => {
    const a = 1 - g.p(t, fade, fade + 1.2);
    if (a > 0.01) L.animal(g, 'mammoth', { x, y, ppm, facing: 'left', t: ts + i, breathe: 0.012, alpha: a, haze: 0.1 + 0.1 * i / 4 });
  });
  ctx.restore();
  // a small group on a little island (a round "map zoom" lens, 9.9 s ...)
  const lens = g.p(t, 9.9, 11.4, 'inOutCubic');
  if (lens > 0) {
    const cx = 960, cy = 385, R = 285 * lens;
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.clip();
    const sea = ctx.createRadialGradient(cx, cy, 20, cx, cy, 290);
    sea.addColorStop(0, '#2a9ac0'); sea.addColorStop(1, '#0d5a86');
    ctx.fillStyle = sea; ctx.fillRect(cx - 340, cy - 340, 680, 680);
    ctx.strokeStyle = 'rgba(230,250,255,0.35)'; ctx.lineWidth = 3;
    for (let i = 0; i < 9; i++) { const y = cy - 280 + i * 70, o = 14 * Math.sin(T * 0.9 + i); ctx.beginPath(); ctx.moveTo(cx - 330, y); ctx.quadraticCurveTo(cx - 160, y + 10 + o, cx, y); ctx.quadraticCurveTo(cx + 160, y - 10 - o, cx + 330, y); ctx.stroke(); }
    ctx.fillStyle = '#f0f6fa';                                          // sea ice at the edge
    ctx.beginPath(); ctx.ellipse(cx - 200, cy - 220, 120, 50, 0.4, 0, TAU); ctx.ellipse(cx + 230, cy + 210, 140, 46, -0.3, 0, TAU); ctx.fill();
    ctx.fillStyle = '#6f9a50';                                          // the little island
    ctx.beginPath(); ctx.moveTo(cx - 120, cy + 20); ctx.quadraticCurveTo(cx - 90, cy - 70, cx, cy - 74); ctx.quadraticCurveTo(cx + 110, cy - 60, cx + 124, cy + 18); ctx.quadraticCurveTo(cx + 80, cy + 76, cx - 10, cy + 70); ctx.quadraticCurveTo(cx - 100, cy + 70, cx - 120, cy + 20); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#e8f4f8'; ctx.lineWidth = 6; ctx.stroke();
    [[-46, 8, 0], [10, 16, 1], [58, 0, 2]].forEach(([dx, dy, i]) => L.animal(g, 'mammoth', { x: cx + dx, y: cy + dy + 14, length: 62, facing: 'left', t: ts + i, shadow: false, breathe: 0.01, alpha: 1 }));
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke();
    ctx.restore();
    L.chip(g, 'đảo Vran-ghen', cx, 62, { alpha: lens, border: '#ffe2a8', size: 34 });
  }
  // timeline: the pyramid comes BEFORE the last mammoth (11.5 s ...)
  const tk = g.p(t, 11.6, 12.6);
  if (tk > 0) {
    const x0 = 300, x1 = 1620, ty = 790;
    const X = (yrs) => x0 + (11700 - yrs) / 11700 * (x1 - x0);
    ctx.save();
    ctx.globalAlpha = tk;
    ctx.fillStyle = 'rgba(8,14,30,0.7)';
    rrect(ctx, x0 - 90, ty - 130, x1 - x0 + 180, 190, 26); ctx.fill();
    ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x0, ty); ctx.lineTo(x1, ty); ctx.stroke();
    ctx.fillStyle = '#ffe2a8'; ctx.beginPath(); ctx.moveTo(x1 + 22, ty); ctx.lineTo(x1 - 4, ty - 15); ctx.lineTo(x1 - 4, ty + 15); ctx.closePath(); ctx.fill();
    [[11700, '11.700'], [0, 'nay']].forEach(([yrs, lab]) => { ctx.beginPath(); ctx.moveTo(X(yrs), ty - 14); ctx.lineTo(X(yrs), ty + 14); ctx.stroke(); });
    ctx.restore();
    g.text.label('11.700 năm trước', x0, ty + 40, { size: 26, color: '#ffe2a8', alpha: tk });
    g.text.label('nay', x1, ty + 40, { size: 26, color: '#ffe2a8', alpha: tk });
    // pyramid first (17.2 s, last sentence); the last mammoth icon stays
    const pk = L.stepK(g.p(t, 17.2, 17.7, 'linear'), 4);
    if (pk > 0) { L.popIn(g, X(4500), ty - 8, pk, () => L.pyramidIcon(ctx, 0, 0, 64)); L.chip(g, 'kim tự tháp Ai Cập · khoảng 4.500', X(4500) - 70, ty - 100, { alpha: g.p(t, 17.4, 18.4) * tk, border: '#f4d78e', size: 26, align: 'right' }); }
    const mk = g.p(t, 11.8, 12.8);
    L.animal(g, 'mammoth', { x: X(4000) + 60, y: ty - 8, length: 130, facing: 'left', t: ts, shadow: false, breathe: 0.01, alpha: mk * tk });
    L.chip(g, 'voi ma mút cuối cùng · khoảng 4.000', X(4000) + 70, ty - 100, { alpha: g.p(t, 11.8, 12.8) * tk, border: CTA, size: 26, align: 'left' });
  }
  // (no teaser here: b6 "Tóm tắt" ends with the engine's "Tiếp theo" plate)
  g.text.era('Đợt lạnh kết thúc', g.p(t, 0.3, 1.3) * (1 - g.p(t, 5, 6)), { sub: 'khoảng 11.700 năm trước' });
  void S; void b;
}

// =============================================================================================
export default {
  id: 'c06s03',
  images: {
    mammoth: 'c06/woolly_mammoth', rhino: 'c06/woolly_rhino', smilodon: 'c06/smilodon', sloth: 'c06/megatherium', earth: 'c01/earth',
  },
  ambient: { name: 'wind', vol: 0.3 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Xem băng phủ Trái Đất', hotspot: { x: 1400, y: 540 },
      sfx: [{ at: 0.5, name: 'wind', opts: { dur: 6, vol: 0.3 } }, { at: 2.0, name: 'rumble', opts: { dur: 3, vol: 0.35, pitch: 0.6 } }, { at: 9.0, name: 'whoosh', opts: { vol: 0.25, pitch: 0.7 } }, { at: 12.2, name: 'chime', opts: { vol: 0.3, pitch: 0.8 } }, { at: 14.6, name: 'water', opts: { dur: 3, vol: 0.3 } }, { at: 19.0, name: 'chime', opts: { vol: 0.35 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Xem voi ma mút đi trong tuyết', hotspot: { x: 900, y: 820 },
      sfx: [0.8, 1.6, 2.4].map((at) => ({ at, name: 'thud', opts: { size: 'big', vol: 0.5 } }))
        .concat([{ at: 3.4, name: 'thud', opts: { size: 'big', vol: 0.4 } }, { at: 5.0, name: 'roar', opts: { size: 'small', vol: 0.3, pitch: 1.6 } }, { at: 11.6, name: 'wind', opts: { dur: 4, vol: 0.3 } }, { at: 17.6, name: 'chirp', opts: { vol: 0.2, pitch: 0.7 } }]) },
    { id: 'b3', duration: DUR[2], hint: 'Xem lười đất và hổ răng kiếm', hotspot: { x: 1000, y: 330 },
      sfx: [{ at: 1.6, name: 'thud', opts: { size: 'big', vol: 0.4 } }, { at: 9.8, name: 'wind', opts: { dur: 3, vol: 0.25 } }, { at: 12.8, name: 'roar', opts: { size: 'small', vol: 0.4, pitch: 0.9 } }, { at: 15.6, name: 'roar', opts: { size: 'small', vol: 0.35, pitch: 0.8 } }, { at: 16.3, name: 'pop', opts: { vol: 0.4 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Xem người xưa vẽ voi ma mút', hotspot: { x: 1100, y: 520 },
      sfx: [{ at: 0.4, name: 'wind', opts: { dur: 6, vol: 0.3 } }, { at: 9.2, name: 'fire', opts: { dur: 5, vol: 0.45 } }, { at: 13.8, name: 'sparkle', opts: { vol: 0.4 } }, { at: 14.6, name: 'fire', opts: { dur: 6, vol: 0.4 } }, { at: 19.4, name: 'chime', opts: { vol: 0.25, pitch: 0.8 } }] },
    { id: 'b5', duration: DUR[4], hint: 'Xem băng tan, đàn voi thưa dần', hotspot: { x: 1650, y: 380 },
      sfx: [{ at: 0.6, name: 'water', opts: { dur: 3, vol: 0.3 } }, { at: 6.0, name: 'chime', opts: { vol: 0.3, pitch: 0.9 } }, { at: 10.2, name: 'sparkle', opts: { vol: 0.35 } }, { at: 17.3, name: 'pop', opts: { vol: 0.45, pitch: 1.2 } }] },
    { id: 'b6', duration: DUR[5], hint: 'Xem lại cả chương nhỏ', hotspot: { x: 1560, y: 420 }, recap: { title: 'Tóm tắt' }, sfx: L.recapSfx(5, DUR[5]) },
  ],

  render(g, b, t, S) {
    if (b < 0) { renderB1(g, -1, t, S); return; }
    if (b === 0) renderB1(g, b, t, S);
    else if (b === 1) renderB2(g, b, t, S);
    else if (b === 2) renderB3(g, b, t, S);
    else if (b === 3) renderB4(g, b, t, S);
    else renderB5(g, b, t, S);
  },
};
