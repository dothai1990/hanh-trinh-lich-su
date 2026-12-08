/**
 * scenes/c10/s02.js — c10s02 "Lâu đài và hiệp sĩ" (châu Âu, khoảng 1.000 đến 500 năm trước).
 *
 * Role:      b1 a stone castle at golden hour (moat reflection, pennants): the drawbridge lowers in stepped
 *            clanks, the portcullis rises, the real castle photo slides in; b2 a cut-away "doll's house"
 *            (hall, kitchen, stable, smithy, well, the funny wall toilet over the moat); b3 a squire dresses
 *            a knight piece by piece, the real Met armour replaces the drawing, a balance scale (armour ≈ child),
 *            the knight walks and mounts his horse alone; b4 a tournament FESTIVAL: ring-tilting and a spinning
 *            quintain, every lance points at a ring or a board, crowd, herald, flowers; b5 a machine puzzle:
 *            a trebuchet throws a stone at an EMPTY stone wall (no people anywhere in the siege part), then the
 *            same castle at sunset with tourists and a waving child (it ends on its own idea); b6 "Tóm tắt" = the
 *            engine recap montage (js/core/recap.js) + the "Tiếp theo" plate (the ships teaser lives there).
 * Inputs:    scene contract (spec §3.1); images photo (castle_photo), armour; helpers ./_lib.js.
 *            CUE_* = sentence starts from the narration mp3 lengths (content/narration/c10.json).
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic render(g,b,t,S); child-safety (iteration-4 storyboard §7.1): no fighters, no
 *            lance aimed at a person, no knight-against-knight, people count in the siege part = 0, `impact`
 *            only on the empty wall. Labels y <= ~850. Heavy loops thinned with g.quality.
 * Failure:   missing image -> engine placeholder; the rest is code-drawn.
 */
import * as L from './_lib.js';

const DUR = [20, 23, 22, 23, 21, 23.5];
const CUE1 = [0.3, 6.1, 10.2, 12.8, 16.0];
const CUE2 = [0.3, 4.0, 10.0, 14.9, 17.4];
const CUE3 = [0.3, 4.7, 8.1, 14.2, 15.6];
const CUE4 = [0.3, 2.1, 7.0, 8.7, 16.0, 17.7, 20.4];
const CUE5 = [0.3, 4.9, 7.7, 13.4, 15.8];
const TAU = Math.PI * 2;

const STONE = { base: '#d8b983', light: '#efd8a6', dark: '#a98655', line: 'rgba(120,84,40,0.35)' };

// ---------------------------------------------------------------------------------------
// sky / ground
// ---------------------------------------------------------------------------------------
function sky(g, T, pal = {}) {
  const ctx = g.ctx;
  const { top = '#3f7fc4', mid = '#97c4e6', low = '#fbe6b8', sun = [1500, 300], sunColor = '#fff0c8' } = pal;
  const gr = ctx.createLinearGradient(0, 0, 0, 700);
  gr.addColorStop(0, top); gr.addColorStop(0.55, mid); gr.addColorStop(1, low);
  ctx.fillStyle = gr; ctx.fillRect(-300, -300, 2520, 1100);
  g.fx.glow(sun[0], sun[1], 520, '#ffd9a0', 0.5);
  g.fx.glow(sun[0], sun[1], 120, sunColor, 0.9);
  L.clouds(g, T, { y0: 90, y1: 380, count: 7, color: '#ffffff', alpha: 0.5, speed: 5, size: 1.2, seed: 's2-cl' });
}

function hills(g, cam, far = '#8aa8a0', near = '#6f9a62') {
  L.put(g, L.bake(g, 's2-hills', 380, 560, (c) => {
    L.ridge(c, 's2-h1', { base: 600, amp: 130, color: far, fade: '#b8cdb4', freq: 0.5, jag: 4 });
    L.ridge(c, 's2-h2', { base: 680, amp: 90, color: near, fade: '#8fb877', freq: 0.8 });
  }), cam, 0.35);
}

// ---------------------------------------------------------------------------------------
// the castle (baked once)
// ---------------------------------------------------------------------------------------
function stoneBlock(c, x, y, w, h, o = {}) {
  const { base = STONE.base, light = STONE.light, dark = STONE.dark, rows = 18 } = o;
  const gr = c.createLinearGradient(x, 0, x + w, 0);
  gr.addColorStop(0, light); gr.addColorStop(0.55, base); gr.addColorStop(1, dark);
  c.fillStyle = gr; c.fillRect(x, y, w, h);
  c.strokeStyle = STONE.line; c.lineWidth = 1.4;
  let k = 0;
  for (let yy = y + rows; yy < y + h; yy += rows, k++) {
    c.beginPath(); c.moveTo(x, yy); c.lineTo(x + w, yy); c.stroke();
    for (let xx = x + (k % 2 ? rows * 0.9 : rows * 0.2); xx < x + w; xx += rows * 1.8) { c.beginPath(); c.moveTo(xx, yy - rows); c.lineTo(xx, yy); c.stroke(); }
  }
  c.strokeStyle = 'rgba(70,46,20,0.55)'; c.lineWidth = 2; c.strokeRect(x, y, w, h);
}

function merlons(c, x, y, w, mw = 30, gap = 18, h = 26, o = {}) {
  let xx = x;
  while (xx + mw <= x + w + 0.5) { stoneBlock(c, xx, y - h, mw, h + 2, { ...o, rows: 13 }); xx += mw + gap; }
}

function slit(c, x, y, w = 12, h = 38) {
  c.fillStyle = '#1b130c';
  c.beginPath(); c.moveTo(x - w / 2, y + h); c.lineTo(x - w / 2, y + 6); c.quadraticCurveTo(x, y - 8, x + w / 2, y + 6); c.lineTo(x + w / 2, y + h); c.closePath(); c.fill();
}

function cone(c, cx, base, w, h, col = '#8a3b2a') {
  const gr = c.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);
  gr.addColorStop(0, '#b4553a'); gr.addColorStop(0.6, col); gr.addColorStop(1, '#5e261b');
  c.fillStyle = gr; c.strokeStyle = '#3e1a10'; c.lineWidth = 2.5;
  c.beginPath(); c.moveTo(cx - w / 2 - 12, base); c.lineTo(cx, base - h); c.lineTo(cx + w / 2 + 12, base); c.closePath(); c.fill(); c.stroke();
}

const BASE_Y = 650;
function bakeCastle(c) {
  // keep (behind)
  stoneBlock(c, 800, 250, 320, 230);
  merlons(c, 800, 250, 320, 30, 20, 26);
  slit(c, 880, 310); slit(c, 960, 310); slit(c, 1040, 310);
  // curtain wall
  stoneBlock(c, 520, 440, 880, BASE_Y - 440);
  merlons(c, 520, 440, 880, 30, 18, 26);
  for (const x of [640, 760, 1160, 1280]) slit(c, x, 520);
  // towers
  for (const [x0, cx] of [[470, 545], [1300, 1375]]) {
    stoneBlock(c, x0, 340, 150, BASE_Y - 340, { rows: 17 });
    merlons(c, x0 - 8, 340, 166, 26, 14, 24);
    cone(c, cx, 316, 150, 108);
    slit(c, cx - 28, 430, 12, 44); slit(c, cx + 28, 430, 12, 44); slit(c, cx, 540, 14, 50);
  }
  // gatehouse
  stoneBlock(c, 840, 380, 240, BASE_Y - 380, { rows: 16 });
  merlons(c, 836, 380, 248, 28, 16, 24);
  for (const x of [830, 1070]) { stoneBlock(c, x, 340, 36, 110, { rows: 12 }); cone(c, x + 18, 340, 36, 52, '#7a3326'); }
  slit(c, 915, 440, 12, 40); slit(c, 1005, 440, 12, 40);
  // gate arch
  const gr = c.createLinearGradient(0, 500, 0, BASE_Y);
  gr.addColorStop(0, '#120c08'); gr.addColorStop(1, '#2b1d12');
  c.fillStyle = gr;
  c.beginPath(); c.moveTo(900, BASE_Y); c.lineTo(900, 540); c.quadraticCurveTo(960, 470, 1020, 540); c.lineTo(1020, BASE_Y); c.closePath(); c.fill();
  c.strokeStyle = '#5a3d1f'; c.lineWidth = 6; c.stroke();
}

function pennant(g, x, y, len, T, col, dir = 1, seed = 0) {
  const c = g.ctx;
  c.save();
  c.fillStyle = col;
  c.beginPath(); c.moveTo(x, y);
  const n = 8;
  for (let i = 1; i <= n; i++) { const u = i / n; c.lineTo(x + dir * len * u, y + 8 * u + Math.sin(T * 5 - u * 5 + seed) * 5 * u * (1 - u * 0.3)); }
  for (let i = n; i >= 0; i--) { const u = i / n; c.lineTo(x + dir * len * u * 0.98, y + 16 - 14 * u + Math.sin(T * 5 - u * 5 + seed) * 5 * u); }
  c.closePath(); c.fill();
  c.strokeStyle = '#3a2a18'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y - 6); c.lineTo(x, y + 60); c.stroke();
  c.restore();
}

// ---------------------------------------------------------------------------------------
// moat, bridge, portcullis (b1; the sunset view in b5 reuses them)
// ---------------------------------------------------------------------------------------
function moat(g, T, castleLayer) {
  const c = g.ctx;
  const y0 = BASE_Y, y1 = 790;
  c.save();
  c.beginPath(); c.rect(-300, y0, 2520, y1 - y0); c.clip();
  const gr = c.createLinearGradient(0, y0, 0, y1);
  gr.addColorStop(0, '#3d7aa0'); gr.addColorStop(1, '#1d4a6e');
  c.fillStyle = gr; c.fillRect(-300, y0, 2520, y1 - y0);
  // reflection: mirrored strips with a tiny sine wobble
  const n = Math.round(26 * (g.quality ?? 1) + 6);
  const h = (y1 - y0);
  c.globalAlpha = 0.42;
  for (let i = 0; i < n; i++) {
    const a = i / n, b = (i + 1) / n;
    const sy = BASE_Y - a * h * 1.4, sh = h * 1.4 * (b - a) + 1;
    const dx = Math.sin(T * 1.6 + i * 0.9) * (2 + a * 5);
    c.drawImage(castleLayer, 0, sy - sh, 1920, sh, dx, y0 + a * h, 1920, h * (b - a) + 1);
  }
  c.globalAlpha = 1;
  c.fillStyle = 'rgba(20,50,80,0.35)'; c.fillRect(-300, y0, 2520, y1 - y0);
  // ripples
  c.strokeStyle = 'rgba(220,240,255,0.35)'; c.lineWidth = 2; c.lineCap = 'round';
  const r = g.rng('s2-moat');
  for (let i = 0; i < 26; i++) {
    const x = (((r() * 2200 + T * (6 + r() * 10)) % 2200) + 2200) % 2200 - 150, y = y0 + 8 + r() * (y1 - y0 - 16), len = 30 + r() * 70;
    c.beginPath(); c.moveTo(x - len / 2, y); c.quadraticCurveTo(x, y - 3 + Math.sin(T + i) * 2, x + len / 2, y); c.stroke();
  }
  c.restore();
  // grass bank
  const gb = c.createLinearGradient(0, y1 - 6, 0, 1080);
  gb.addColorStop(0, '#6f9a4a'); gb.addColorStop(1, '#3a5a2a');
  c.fillStyle = gb; c.fillRect(-300, y1 - 6, 2520, 1080 - y1 + 400);
}

/** Bridge angle k: 0 raised against the gate … 1 lowered over the moat. */
function drawbridge(g, k) {
  const c = g.ctx;
  const A = [905, 640, 1015, 640, 1015, 522, 905, 522];                 // raised: flush against the arch
  const B = [905, 640, 1015, 640, 1075, 792, 845, 792];                 // lowered: toward the viewer
  const P = A.map((v, i) => v + (B[i] - v) * k);
  // chains from the arch top to the outer corners
  c.save();
  c.strokeStyle = 'rgba(60,50,40,0.9)'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(906, 508); c.lineTo(P[6], P[7]); c.moveTo(1014, 508); c.lineTo(P[4], P[5]); c.stroke();
  const gr = c.createLinearGradient(0, P[5], 0, P[1]);
  gr.addColorStop(0, '#9a6a3a'); gr.addColorStop(1, '#6a4423');
  c.fillStyle = gr; c.strokeStyle = '#2e1a0a'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(P[0], P[1]); c.lineTo(P[2], P[3]); c.lineTo(P[4], P[5]); c.lineTo(P[6], P[7]); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = 'rgba(40,24,10,0.6)'; c.lineWidth = 2;
  for (let i = 1; i < 6; i++) { const u = i / 6; c.beginPath(); c.moveTo(L_lerp(P[0], P[6], u), L_lerp(P[1], P[7], u)); c.lineTo(L_lerp(P[2], P[4], u), L_lerp(P[3], P[5], u)); c.stroke(); }
  c.restore();
}
const L_lerp = (a, b, u) => a + (b - a) * u;

function portcullis(g, up) {
  // up 0 closed … 1 raised out of sight above the arch
  const c = g.ctx;
  c.save();
  c.beginPath(); c.moveTo(900, BASE_Y); c.lineTo(900, 540); c.quadraticCurveTo(960, 470, 1020, 540); c.lineTo(1020, BASE_Y); c.closePath(); c.clip();
  const dy = -up * 150;
  c.strokeStyle = '#3a3a40'; c.lineWidth = 6;
  for (let x = 906; x <= 1016; x += 18) { c.beginPath(); c.moveTo(x, 480 + dy); c.lineTo(x, 650 + dy); c.stroke(); }
  for (let y = 500 + dy; y <= 650 + dy; y += 22) { c.beginPath(); c.moveTo(900, y); c.lineTo(1020, y); c.stroke(); }
  c.restore();
}

function castleScene(g, T, o = {}) {
  const { bridge = 1, port = 1, labels = null, tint = null, cam = L.pan(T, { ax: 14, ay: 3 }) } = o;
  const c = g.ctx;
  const pal = tint?.sky || {};
  sky(g, T, pal);
  hills(g, cam, tint?.far, tint?.near);
  const cl = g.layer('s2-castle', 1920, 1080, (cc) => bakeCastle(cc));
  c.save();
  c.translate(cam.x * 0.2, cam.y * 0.2);
  c.drawImage(cl, 0, 0);
  // gate: portcullis behind the bridge
  portcullis(g, port);
  pennant(g, 960, 150, 70, T, '#2f5fa8', 1, 0);
  pennant(g, 545, 212, 54, T, '#c8a23a', 1, 1.3);
  pennant(g, 1375, 212, 54, T, '#c8a23a', -1, 2.1);
  moat(g, T, cl);
  drawbridge(g, bridge);
  c.restore();
  if (tint?.wash) L.wash(g, tint.wash[0], tint.wash[1]);
  void labels;
}

// ---------------------------------------------------------------------------------------
// cut-away (b2)
// ---------------------------------------------------------------------------------------
const FLOOR_UP = 486, FLOOR_LO = 758;

function bakeCut(c) {
  const bg = c.createLinearGradient(0, 0, 0, 1080);
  bg.addColorStop(0, '#171a2c'); bg.addColorStop(1, '#2a2230');
  c.fillStyle = bg; c.fillRect(0, 0, 1920, 1080);
  // stone shell
  stoneBlock(c, 230, 160, 1380, 640, { rows: 20, base: '#c9a974', light: '#dcc08a', dark: '#97764a' });
  merlons(c, 230, 160, 1380, 34, 22, 34, { base: '#c9a974', light: '#dcc08a', dark: '#97764a' });
  // rooms
  const room = (x, y, w, h, col, col2) => { const gr = c.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, col); gr.addColorStop(1, col2); c.fillStyle = gr; c.fillRect(x, y, w, h); };
  room(272, 214, 830, 272, '#8a5532', '#5e3a22');              // hall
  room(1124, 214, 320, 272, '#4d4f78', '#34365a');             // chapel / bedroom
  room(272, 512, 372, 246, '#6a5535', '#443a26');              // stable
  room(664, 512, 436, 246, '#82402a', '#5a2c20');              // kitchen
  room(1124, 512, 320, 246, '#3c3434', '#26201f');             // smithy
  c.fillStyle = '#5a3a1e'; c.fillRect(272, 486, 1172, 26);     // floor beam
  c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(272, 486, 1172, 6);
  // thick right wall (toilet bay)
  stoneBlock(c, 1444, 214, 166, 544, { rows: 20, base: '#c9a974', light: '#dcc08a', dark: '#97764a' });
  stoneBlock(c, 1600, 380, 70, 90, { rows: 15, base: '#c9a974', light: '#dcc08a', dark: '#97764a' });
  c.fillStyle = '#1d1510'; c.fillRect(1612, 410, 46, 32);
  c.fillStyle = '#8a5a30'; c.fillRect(1606, 404, 58, 8);             // wooden seat
  // ground + moat band
  c.fillStyle = '#5c7a3c'; c.fillRect(0, 800, 330, 280);
  c.fillStyle = '#4a6a30'; c.fillRect(230, 800, 1380, 280);
  // hall: tapestries, windows, fireplace, table
  const tap = (x, col, col2) => { c.fillStyle = col; c.fillRect(x, 226, 56, 120); c.fillStyle = col2; c.beginPath(); c.moveTo(x, 346); c.lineTo(x + 28, 372); c.lineTo(x + 56, 346); c.closePath(); c.fill(); c.fillStyle = '#e8c860'; c.fillRect(x + 22, 252, 12, 12); c.fillRect(x + 12, 282, 32, 6); };
  tap(520, '#2f5fa8', '#244a84'); tap(700, '#a8362f', '#832a24'); tap(880, '#2f8a58', '#246a44');
  c.fillStyle = '#3a2a1e'; c.fillRect(960, 250, 110, 150);      // arched window (sky)
  const wg = c.createLinearGradient(0, 250, 0, 400); wg.addColorStop(0, '#9fd0f0'); wg.addColorStop(1, '#f8e4b0');
  c.fillStyle = wg; c.beginPath(); c.moveTo(968, 396); c.lineTo(968, 300); c.quadraticCurveTo(1015, 240, 1062, 300); c.lineTo(1062, 396); c.closePath(); c.fill();
  c.strokeStyle = '#3a2a1e'; c.lineWidth = 5; c.beginPath(); c.moveTo(1015, 262); c.lineTo(1015, 396); c.moveTo(968, 340); c.lineTo(1062, 340); c.stroke();
  stoneBlock(c, 286, 330, 140, 156, { rows: 16 });
  c.fillStyle = '#150e0a'; c.beginPath(); c.moveTo(310, 486); c.lineTo(310, 420); c.quadraticCurveTo(356, 372, 402, 420); c.lineTo(402, 486); c.closePath(); c.fill();
  c.fillStyle = '#6a4220'; c.fillRect(560, 392, 400, 14);         // table top
  c.fillRect(580, 406, 12, 80); c.fillRect(930, 406, 12, 80);
  c.fillStyle = '#7a4e28'; c.fillRect(560, 436, 400, 8); c.fillRect(540, 450, 440, 10);
  for (const x of [600, 700, 800, 900]) { c.fillStyle = '#e8c860'; c.beginPath(); c.arc(x, 386, 8, 0, TAU); c.fill(); c.fillStyle = '#c24a32'; c.fillRect(x + 22, 376, 20, 16); }
  // chapel window
  c.fillStyle = '#2a2a4a'; c.fillRect(1220, 250, 120, 190);
  const cols = ['#e8505a', '#f0c850', '#58b0e8', '#68d078'];
  c.save();
  c.beginPath(); c.moveTo(1230, 430); c.lineTo(1230, 320); c.quadraticCurveTo(1280, 250, 1330, 320); c.lineTo(1330, 430); c.closePath(); c.clip();
  for (let i = 0; i < 8; i++) { c.fillStyle = cols[i % 4]; c.fillRect(1230 + (i % 2) * 50, 262 + Math.floor(i / 2) * 42, 50, 42); }
  c.restore();
}

function bakeCut2(c) {
  // ground floor details drawn after clip reset (separate layer so clip does not leak)
  c.fillStyle = '#6a4a28'; for (const x of [330, 470, 610]) c.fillRect(x, 540, 10, 218);   // stall posts
  c.fillStyle = '#d9b35a'; for (let i = 0; i < 60; i++) { const x = 290 + (i * 37) % 330, y = 730 + (i * 13) % 26; c.fillRect(x, y, 14, 2.4); }   // hay
  // kitchen: stove + pot + hanging pans
  stoneBlock(c, 760, 640, 230, 118, { rows: 14, base: '#a0705a', light: '#b98a70', dark: '#6a4638' });
  c.fillStyle = '#150e0a'; c.fillRect(790, 690, 170, 68);
  c.fillStyle = '#3a3a40'; c.beginPath(); c.ellipse(875, 640, 70, 18, 0, 0, TAU); c.fill(); c.fillRect(805, 640, 140, 40); c.beginPath(); c.ellipse(875, 680, 70, 20, 0, 0, TAU); c.fill();
  c.strokeStyle = '#2a2a2f'; c.lineWidth = 4;
  for (const x of [700, 740, 1020, 1060]) { c.beginPath(); c.moveTo(x, 520); c.lineTo(x, 566); c.stroke(); c.fillStyle = '#b8b8c0'; c.beginPath(); c.arc(x, 580, 14, 0, TAU); c.fill(); }
  c.fillStyle = '#7a5530'; c.fillRect(1010, 690, 80, 12); c.fillRect(1018, 702, 8, 56); c.fillRect(1074, 702, 8, 56);
  for (let i = 0; i < 3; i++) { c.fillStyle = '#d9a64a'; c.beginPath(); c.ellipse(1030 + i * 22, 684, 11, 7, 0, 0, TAU); c.fill(); }
  // smithy: anvil + forge
  c.fillStyle = '#3a3a42'; c.beginPath(); c.moveTo(1180, 700); c.lineTo(1280, 700); c.lineTo(1262, 716); c.lineTo(1250, 716); c.lineTo(1256, 758); c.lineTo(1204, 758); c.lineTo(1210, 716); c.lineTo(1190, 716); c.closePath(); c.fill();
  stoneBlock(c, 1340, 650, 96, 108, { rows: 14, base: '#6a5a50', light: '#7a6a5e', dark: '#463a34' });
  c.fillStyle = '#150e0a'; c.fillRect(1356, 690, 64, 68);
  c.strokeStyle = '#9a9aa4'; c.lineWidth = 4; for (const [x, y] of [[1150, 560], [1176, 556], [1200, 562]]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 44); c.stroke(); }
  // bed in the upper right room
  c.fillStyle = '#6a3a2a'; c.fillRect(1150, 440, 220, 46); c.fillStyle = '#e8dcc0'; c.fillRect(1156, 414, 170, 28); c.fillStyle = '#c24a32'; c.fillRect(1156, 430, 170, 14);
  // well outside on the left
  c.fillStyle = '#9a8a74'; c.fillRect(110, 716, 110, 86);
  c.strokeStyle = '#6a5a44'; c.lineWidth = 3; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(110, 716 + i * 21); c.lineTo(220, 716 + i * 21); c.stroke(); }
  c.fillStyle = '#6a4a28'; c.fillRect(118, 650, 10, 72); c.fillRect(202, 650, 10, 72); c.fillRect(110, 640, 110, 14);
  // wooden chute from the wall toilet down to the moat
  c.fillStyle = '#6a4a28'; c.strokeStyle = '#2e1a0a'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(1624, 440); c.lineTo(1650, 440); c.lineTo(1684, 806); c.lineTo(1660, 806); c.closePath(); c.fill(); c.stroke();
  // moat water to the right
  const wg = c.createLinearGradient(0, 800, 0, 900); wg.addColorStop(0, '#3d7aa0'); wg.addColorStop(1, '#1d4a6e');
  c.fillStyle = wg; c.fillRect(1610, 800, 310, 120);
}

function cutaway(g, t, T, ctxO = {}) {
  const c = g.ctx;
  c.drawImage(g.layer('s2-cut', 1920, 1080, (cc) => { bakeCut(cc); bakeCut2(cc); }), 0, 0);
  const S = g.stepped(T, 8);
  // fire glows
  g.fx.glow(356, 450, 150 + 14 * Math.sin(S * 11), '#ff9a3a', 0.7);
  g.fx.glow(875, 720, 120 + 10 * Math.sin(S * 9), '#ff8a2a', 0.65);
  g.fx.glow(1388, 724, 100 + 10 * Math.sin(S * 10), '#ff7a22', 0.65);
  g.fx.glow(1285, 340, 130, '#bfa0ff', 0.2);
  g.fx.glow(1015, 330, 170, '#cfe8ff', 0.3);
  // flames (stepped flicker)
  for (const [fx, fy, s] of [[356, 486, 1.2], [875, 758, 1], [1388, 758, 1]]) {
    for (let i = 0; i < 3; i++) {
      const h = (30 + 18 * Math.abs(Math.sin(S * 7 + i * 2.1))) * s;
      c.fillStyle = ['#ff7a22', '#ffb347', '#fff0a0'][i];
      c.beginPath(); c.moveTo(fx - 18 * s + i * 4, fy); c.quadraticCurveTo(fx - 8 * s, fy - h * 0.7, fx + (i - 1) * 4, fy - h); c.quadraticCurveTo(fx + 10 * s, fy - h * 0.6, fx + 18 * s - i * 4, fy); c.closePath(); c.fill();
    }
  }
  // steam from the pot
  L.smoke(g, 875, 618, T, { count: 6, size: 18, rise: 80, drift: 18, color: '#f0e8dc', alpha: 0.5, seed: 's2-steam', period: 2.6 });
  // horses in the stable
  L.horse(g, 450, FLOOR_LO - 4, 190, { color: '#2a1c16', rim: 'rgba(255,200,130,0.45)', t: T, dir: 1 });
  L.horse(g, 566, FLOOR_LO - 4, 170, { color: '#5a3a22', rim: 'rgba(255,200,130,0.45)', t: T + 1.7, dir: -1 });
  // people (stepped chores)
  const k = (T * 1.6) % 1;
  L.person(g, 800, FLOOR_LO, 190, { color: '#1c1218', rim: 'rgba(255,190,120,0.8)', pose: 'work', pt: S * 0.9, hat: 'cap', robe: true, tunic: '#e8e0d0', t: S, dir: 1 });   // cook
  L.person(g, 1262, FLOOR_LO, 190, { color: '#1c1618', rim: 'rgba(255,170,100,0.8)', pose: 'work', pt: S * 2.2, hat: 'cap', t: S, dir: -1, tunic: '#5a4636' });                // smith
  // hammer sparks
  if (Math.floor(S * 2.2 * 2) % 2 === 0) g.fx.particles({ seed: 's2-sparks', count: Math.round(14 * (g.quality ?? 1)) + 2, t: (S * 2.2) % 0.5, origin: { x: 1236, y: 700 }, speed: [60, 160], angle: [-2.6, -0.6], life: [0.3, 0.5], size: [1, 2], colors: ['#ffd27a', '#ffb347'], gravity: 400, shape: 'spark' });
  // child with a basket walks the hall, dog wags
  const cx = 640 + 260 * (0.5 - 0.5 * Math.cos(T * 0.35));
  const cdir = Math.sin(T * 0.35) > 0 ? 1 : -1;
  L.person(g, cx, FLOOR_UP, 120, { color: '#1a1420', rim: 'rgba(255,200,140,0.85)', walk: g.stepped(T, 10) * 1.1, carry: 'basket', t: T, dir: cdir, tunic: '#4a78a8' });
  const dogX = 470;
  c.save(); c.fillStyle = '#2a1c14'; c.strokeStyle = 'rgba(255,200,140,0.7)'; c.lineWidth = 2;
  c.translate(dogX, FLOOR_UP); c.beginPath(); c.ellipse(0, -22, 26, 14, 0, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.arc(28, -34, 11, 0, TAU); c.fill(); c.stroke();
  c.fillRect(-12, -14, 7, 14); c.fillRect(10, -14, 7, 14);
  c.strokeStyle = '#2a1c14'; c.lineWidth = 5; c.beginPath(); c.moveTo(-24, -26); c.lineTo(-40, -42 + Math.sin(S * 14) * 9); c.stroke();
  c.restore();
  void k; void ctxO;
}

// ---------------------------------------------------------------------------------------
// knight (b3)
// ---------------------------------------------------------------------------------------
let mailPat = null;
function mailPattern(g, ctx) {
  const tile = g.layer('s2-mail', 24, 24, (c) => {
    c.strokeStyle = 'rgba(40,46,56,0.9)'; c.lineWidth = 2.2;
    for (const [x, y] of [[6, 6], [18, 6], [12, 12], [6, 18], [18, 18], [12, 0], [12, 24]]) { c.beginPath(); c.arc(x, y, 5, 0, TAU); c.stroke(); }
    c.strokeStyle = 'rgba(210,220,235,0.55)'; c.lineWidth = 1; for (const [x, y] of [[6, 6], [18, 6], [12, 12], [6, 18], [18, 18]]) { c.beginPath(); c.arc(x, y, 4, 3.6, 5.2); c.stroke(); }
  });
  if (!mailPat) mailPat = ctx.createPattern(tile, 'repeat');
  return mailPat;
}

/** pieces appear as k1..k5 (0..1 each) on a knight standing at (x, y feet), height h. */
function armourOn(g, x, y, h, ks, T) {
  const c = g.ctx;
  c.save();
  c.translate(x, y);
  c.scale(h / 100, h / 100);
  c.lineCap = 'round'; c.lineJoin = 'round';
  const pop = (k, fn, cx = 0, cy = -50, from = null) => {
    if (k <= 0) return;
    const e = g.ease.outBack(Math.min(1, k));
    c.save();
    c.globalAlpha *= Math.min(1, k * 2.2);
    if (from) c.translate((1 - e) * (from[0] - cx), (1 - e) * (from[1] - cy));
    c.translate(cx, cy); c.scale(0.55 + 0.45 * e, 0.55 + 0.45 * e); c.translate(-cx, -cy);
    fn();
    c.restore();
  };
  // 1 padded jacket
  pop(ks[0], () => {
    c.fillStyle = '#d9bd7a'; c.strokeStyle = 'rgba(80,50,20,0.8)'; c.lineWidth = 0.7;
    c.beginPath(); c.moveTo(-10.6, -76); c.lineTo(10.6, -76); c.lineTo(10, -42); c.lineTo(-10, -42); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = 'rgba(120,80,30,0.7)'; c.lineWidth = 0.5;
    for (let i = -8; i <= 8; i += 3.2) { c.beginPath(); c.moveTo(i, -75); c.lineTo(i, -43); c.stroke(); }
    for (let j = -72; j < -44; j += 4.5) { c.beginPath(); c.moveTo(-10, j); c.lineTo(10, j); c.stroke(); }
    c.strokeStyle = '#d9bd7a'; c.lineWidth = 6.2; c.beginPath(); c.moveTo(-8.5, -72); c.lineTo(-3.4, -52); c.moveTo(8.5, -72); c.lineTo(3.4, -52); c.stroke();
  });
  // 2 chain mail (tunic + coif + sleeves)
  pop(ks[1], () => {
    const pat = mailPattern(g, c);
    c.save();
    c.fillStyle = '#7e8896'; c.beginPath(); c.moveTo(-11.4, -78); c.lineTo(11.4, -78); c.lineTo(12.6, -35); c.lineTo(-12.6, -35); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(-11.4, -78); c.lineTo(11.4, -78); c.lineTo(12.6, -35); c.lineTo(-12.6, -35); c.closePath();
    c.clip(); c.save(); c.scale(0.16, 0.16); c.fillStyle = pat; c.fillRect(-100, -520, 200, 520); c.restore(); c.restore();
    c.strokeStyle = '#7e8896'; c.lineWidth = 6.8; c.beginPath(); c.moveTo(-8.5, -72); c.lineTo(-3, -48); c.moveTo(8.5, -72); c.lineTo(3, -48); c.stroke();
    c.fillStyle = '#7e8896'; c.beginPath(); c.arc(0.8, -86, 10.2, 0, TAU); c.fill();
    c.fillStyle = 'rgba(15,16,22,0.9)'; c.beginPath(); c.ellipse(3, -86, 5, 6, 0, 0, TAU); c.fill();
  });
  // 3 breastplate
  pop(ks[2], () => {
    const gr = c.createLinearGradient(-10, -76, 10, -44);
    gr.addColorStop(0, '#f2f5fa'); gr.addColorStop(0.45, '#b8c0cc'); gr.addColorStop(1, '#6a7482');
    c.fillStyle = gr; c.strokeStyle = 'rgba(30,36,46,0.9)'; c.lineWidth = 0.8;
    c.beginPath(); c.moveTo(-10.5, -76); c.quadraticCurveTo(0, -80, 10.5, -76); c.quadraticCurveTo(12, -62, 8, -48); c.lineTo(-8, -48); c.quadraticCurveTo(-12, -62, -10.5, -76); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(0, -77); c.lineTo(0.5, -49); c.stroke();
    c.strokeStyle = 'rgba(60,70,84,0.7)'; c.lineWidth = 0.7; for (const yy of [-45, -42]) { c.beginPath(); c.moveTo(-9, yy); c.lineTo(9, yy); c.stroke(); }
  });
  // 4 arm and leg plates
  pop(ks[3], () => {
    c.strokeStyle = '#aab3c0'; c.lineWidth = 6.6;
    c.beginPath(); c.moveTo(-8.5, -72); c.lineTo(-3.4, -50); c.moveTo(8.5, -72); c.lineTo(3.4, -50); c.stroke();
    c.beginPath(); c.moveTo(-3, -46); c.lineTo(-3.5, -4); c.moveTo(3, -46); c.lineTo(3.5, -4); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.65)'; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(-4.4, -70); c.lineTo(-1.6, -52); c.moveTo(2, -44); c.lineTo(2.1, -6); c.moveTo(-4.2, -44); c.lineTo(-4.4, -6); c.stroke();
    c.fillStyle = '#d4dae2'; c.strokeStyle = 'rgba(30,36,46,0.8)'; c.lineWidth = 0.7;
    for (const [px, py] of [[-3.4, -50], [3.4, -50], [-3.3, -26], [3.3, -26], [-8.5, -72], [8.5, -72]]) { c.beginPath(); c.arc(px, py, 3.7, 0, TAU); c.fill(); c.stroke(); }
    c.fillStyle = '#8a94a2'; c.fillRect(-9, -4, 8.4, 3.4); c.fillRect(1, -4, 8.4, 3.4);
  }, 0, -40);
  // 5 helmet (drops from above)
  pop(ks[4], () => {
    const gr = c.createLinearGradient(-10, -100, 10, -78);
    gr.addColorStop(0, '#f2f5fa'); gr.addColorStop(1, '#6a7482');
    c.fillStyle = gr; c.strokeStyle = 'rgba(30,36,46,0.9)'; c.lineWidth = 0.9;
    c.beginPath(); c.arc(0.8, -88, 11.4, Math.PI, TAU); c.lineTo(12.2, -80); c.lineTo(9, -76); c.lineTo(-7.4, -76); c.lineTo(-10.6, -80); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#12151c'; c.fillRect(-1, -87, 13, 2.4); c.fillRect(2, -83, 9, 1.8);
    c.strokeStyle = '#c0302a'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(0.8, -99); c.quadraticCurveTo(-8, -110 + Math.sin(T * 3) * 2, -16, -96); c.stroke();
  }, 0, -88, [0, -200]);
  c.restore();
}

function scaleBalance(g, x, y, k, T, t0) {
  // armour (left pan) ≈ child (right pan): the beam wobbles, then levels
  const c = g.ctx;
  const age = Math.max(0, T - t0);
  const ang = 0.16 * Math.exp(-1.1 * age) * Math.cos(age * 4.2);
  const ends = { L: [-250 * Math.cos(ang), 250 * Math.sin(ang)], R: [250 * Math.cos(ang), -250 * Math.sin(ang)] };
  c.save();
  c.globalAlpha *= k;
  c.translate(x, y);
  c.strokeStyle = '#4a3a2a'; c.lineWidth = 12; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, 380); c.lineTo(0, 0); c.stroke();
  c.fillStyle = '#6a4a2a'; c.beginPath(); c.ellipse(0, 384, 100, 18, 0, 0, TAU); c.fill();
  c.strokeStyle = '#c8a24a'; c.lineWidth = 12; c.beginPath(); c.moveTo(ends.L[0], ends.L[1]); c.lineTo(ends.R[0], ends.R[1]); c.stroke();
  c.fillStyle = '#e8c25a'; c.beginPath(); c.arc(0, 0, 18, 0, TAU); c.fill();
  for (const e of [ends.L, ends.R]) {
    c.strokeStyle = 'rgba(200,170,90,0.9)'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(e[0], e[1]); c.lineTo(e[0] - 80, e[1] + 190); c.moveTo(e[0], e[1]); c.lineTo(e[0] + 80, e[1] + 190); c.stroke();
    c.fillStyle = '#c8a24a'; c.beginPath(); c.ellipse(e[0], e[1] + 196, 100, 16, 0, 0, TAU); c.fill();
  }
  c.restore();
  return { L: [x + ends.L[0], y + ends.L[1] + 192], R: [x + ends.R[0], y + ends.R[1] + 192] };
}

// ---------------------------------------------------------------------------------------
// tournament (b4)
// ---------------------------------------------------------------------------------------
function bakeFestival(c) {
  const sk = c.createLinearGradient(0, 0, 0, 640);
  sk.addColorStop(0, '#4f8fd0'); sk.addColorStop(0.6, '#a8d0ea'); sk.addColorStop(1, '#fdeec8');
  c.fillStyle = sk; c.fillRect(0, 0, 1920, 700);
  L.ridge(c, 's2-fh1', { base: 560, amp: 90, color: '#86a898', fade: '#b6cdb6', freq: 0.5, jag: 3 });
  L.ridge(c, 's2-fh2', { base: 640, amp: 60, color: '#6e9a5a', fade: '#8fb872', freq: 0.8 });
  const gr = c.createLinearGradient(0, 700, 0, 1080);
  gr.addColorStop(0, '#79a850'); gr.addColorStop(1, '#486e30');
  c.fillStyle = gr; c.fillRect(0, 700, 1920, 380);
  const r = g_rng('s2-grass');
  for (let i = 0; i < 700; i++) { c.strokeStyle = r() < 0.5 ? 'rgba(60,100,30,0.4)' : 'rgba(150,200,90,0.35)'; c.lineWidth = 1.6; const x = r() * 1920, y = 700 + r() * 380; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 6, y - 7 - r() * 9); c.stroke(); }
  // tents
  const tent = (cx, base, w, h, c1, c2) => {
    const n = 8;
    for (let i = 0; i < n; i++) {
      c.fillStyle = i % 2 ? c1 : c2;
      c.beginPath(); c.moveTo(cx, base - h); c.lineTo(cx - w / 2 + (w / n) * i, base); c.lineTo(cx - w / 2 + (w / n) * (i + 1), base); c.closePath(); c.fill();
    }
    c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.moveTo(cx, base - h); c.lineTo(cx + w / 2, base); c.lineTo(cx + w * 0.12, base); c.closePath(); c.fill();
    c.fillStyle = '#2a1a10'; c.beginPath(); c.moveTo(cx - 24, base); c.lineTo(cx, base - 56); c.lineTo(cx + 24, base); c.closePath(); c.fill();
  };
  tent(180, 700, 300, 190, '#c8362f', '#f4ead0');
  tent(1760, 700, 320, 200, '#2f5fa8', '#f4ead0');
  tent(560, 690, 230, 150, '#d8a43a', '#f4ead0');
  // grassy bank: the stands sit ABOVE the riding lane, never level with a lance (child-safety rule, R8)
  const bank = c.createLinearGradient(0, 560, 0, 720); bank.addColorStop(0, '#8fba62'); bank.addColorStop(1, '#79a850');
  c.fillStyle = bank; c.beginPath(); c.moveTo(640, 720); c.quadraticCurveTo(650, 580, 760, 576); c.lineTo(1600, 576); c.quadraticCurveTo(1690, 580, 1700, 720); c.closePath(); c.fill();
  // wooden stands (seats y 440-580)
  const stand = (x, w) => {
    const sg = c.createLinearGradient(0, 440, 0, 580); sg.addColorStop(0, '#9a6a3a'); sg.addColorStop(1, '#5e3e22');
    c.fillStyle = sg; c.fillRect(x, 440, w, 140);
    c.strokeStyle = 'rgba(40,24,10,0.6)'; c.lineWidth = 3; for (let yy = 480; yy < 580; yy += 40) { c.beginPath(); c.moveTo(x, yy); c.lineTo(x + w, yy); c.stroke(); }
    c.fillStyle = '#c8362f'; c.fillRect(x - 10, 420, w + 20, 22);
  };
  stand(760, 420);
  stand(1230, 330);
  // bunting
  c.strokeStyle = '#2a1a10'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(0, 440); c.quadraticCurveTo(480, 520, 960, 460); c.quadraticCurveTo(1440, 400, 1920, 470); c.stroke();
  const cols = ['#c8362f', '#2f5fa8', '#e8c25a', '#3f8a54', '#f4ead0'];
  for (let i = 0; i < 26; i++) {
    const u = i / 26, x = u * 1920;
    const y = u < 0.5 ? L_lerp(440, 460, u * 2) + 60 * Math.sin(u * 2 * Math.PI) * 0.8 : L_lerp(460, 470, (u - 0.5) * 2) - 30 * Math.sin((u - 0.5) * 2 * Math.PI);
    c.fillStyle = cols[i % 5]; c.beginPath(); c.moveTo(x - 14, y); c.lineTo(x + 14, y + 6); c.lineTo(x, y + 36); c.closePath(); c.fill();
  }
}
const g_rng = (seed) => {
  // tiny local deterministic rng for baking (mulberry32 over a string hash)
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
  let s = h >>> 0;
  return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
};

const CROWD = [];
(() => {
  const r = g_rng('s2-crowd');
  for (let row = 0; row < 3; row++) for (let i = 0; i < (row === 2 ? 9 : 8); i++) {
    CROWD.push({ x: 790 + i * 50 + (row % 2) * 24, y: 476 + row * 40, h: 64 + r() * 8, col: ['#2a1a22', '#1c2430', '#2e2418', '#241830'][Math.floor(r() * 4)], ph: r() * 6 });
  }
  for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) CROWD.push({ x: 1260 + i * 50 + (row % 2) * 24, y: 476 + row * 40, h: 64 + r() * 8, col: ['#2a1a22', '#1c2430', '#2e2418', '#241830'][Math.floor(r() * 4)], ph: r() * 6 });
})();

function lanceRider(g, x, len, gait, o) {
  L.horse(g, x, 820, len, { gait, gallop: 1, color: o.color || '#1a1318', barding: o.barding, t: 0,
    rider: { color: '#3a3f4a', helm: true, plume: o.plume, lance: { len: 120, ang: 0.03 }, pennant: o.pennant } });
}

// ---------------------------------------------------------------------------------------
// siege wall + trebuchet (b5)
// ---------------------------------------------------------------------------------------
const KN_END = 1130;
const WALL = { x: 1320, w: 600, y: 400 };
function bakeWall(c) {
  stoneBlock(c, WALL.x, WALL.y, WALL.w, 860 - WALL.y, { rows: 22, base: '#d2b47e', light: '#e6cd9a', dark: '#a8845a' });
  merlons(c, WALL.x, WALL.y, WALL.w, 34, 22, 32, { base: '#d2b47e', light: '#e6cd9a', dark: '#a8845a' });
  stoneBlock(c, 1700, 280, 210, 120 + 460, { rows: 22, base: '#d2b47e', light: '#e6cd9a', dark: '#a8845a' });
  merlons(c, 1696, 280, 218, 30, 18, 28, { base: '#d2b47e', light: '#e6cd9a', dark: '#a8845a' });
  slit(c, 1805, 350, 14, 50);
}

const TB = { P: [560, 610], L1: 330, L2: 112, t0: 8.2, t1: 9.7, SL: 150, launch: -0.72, D: 1.5, gr: 1200 };
TB.rel = TB.t0 + (TB.t1 - TB.t0) * 0.92;
/** arm angle (rad) of the long end: 128° at rest, whips over to about -28°, then settles. */
function armPhi(g, tt) {
  const kk = g.p(tt, TB.t0, TB.t1, 'inQuad');
  let deg = L_lerp(128, -28, kk);
  if (tt > TB.t1) { const st = g.p(tt, TB.t1, TB.t1 + 1.6, 'linear'); deg = -28 - 22 * Math.sin(st * Math.PI) * (1 - st); }
  return deg * Math.PI / 180;
}
const armEnd = (phi) => [TB.P[0] + TB.L1 * Math.cos(phi), TB.P[1] + TB.L1 * Math.sin(phi)];

function trebuchet(g, tt, T) {
  const c = g.ctx;
  const { P, L2, SL, t0 } = TB;
  const phi = armPhi(g, tt);
  const E = armEnd(phi);
  const S = [P[0] - L2 * Math.cos(phi), P[1] - L2 * Math.sin(phi)];
  c.save();
  c.lineCap = 'round'; c.lineJoin = 'round';
  const wood = '#7a4e28', dk = '#3e2410';
  c.strokeStyle = dk; c.lineWidth = 22;
  c.beginPath(); c.moveTo(360, 860); c.lineTo(P[0], P[1]); c.lineTo(760, 860); c.stroke();
  c.strokeStyle = wood; c.lineWidth = 15;
  c.beginPath(); c.moveTo(360, 860); c.lineTo(P[0], P[1]); c.lineTo(760, 860); c.stroke();
  c.strokeStyle = dk; c.lineWidth = 14; c.beginPath(); c.moveTo(300, 860); c.lineTo(820, 860); c.stroke();
  c.strokeStyle = wood; c.lineWidth = 8; c.beginPath(); c.moveTo(300, 860); c.lineTo(820, 860); c.moveTo(430, 742); c.lineTo(690, 742); c.stroke();
  // counterweight box hanging from the short end
  const sway = Math.sin((tt - t0) * 4) * 0.25 * Math.exp(-Math.max(0, tt - t0) * 0.5);
  const hx = S[0] + Math.sin(sway) * 70, hy = S[1] + Math.cos(sway) * 70;
  c.strokeStyle = '#4a3a2a'; c.lineWidth = 6; c.beginPath(); c.moveTo(S[0], S[1]); c.lineTo(hx, hy); c.stroke();
  c.save(); c.translate(hx, hy); c.rotate(sway * 0.5);
  c.fillStyle = '#5a4a3a'; c.strokeStyle = dk; c.lineWidth = 4; c.fillRect(-48, 0, 96, 92); c.strokeRect(-48, 0, 96, 92);
  c.fillStyle = '#8a8a90'; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(-30 + (i % 3) * 30, 24 + Math.floor(i / 3) * 40, 14, 0, TAU); c.fill(); }
  c.restore();
  // arm + axle
  c.strokeStyle = dk; c.lineWidth = 22; c.beginPath(); c.moveTo(S[0], S[1]); c.lineTo(E[0], E[1]); c.stroke();
  c.strokeStyle = '#9a6a38'; c.lineWidth = 14; c.beginPath(); c.moveTo(S[0], S[1]); c.lineTo(E[0], E[1]); c.stroke();
  c.fillStyle = '#c8a24a'; c.beginPath(); c.arc(P[0], P[1], 13, 0, TAU); c.fill(); c.strokeStyle = dk; c.lineWidth = 3; c.stroke();
  // sling + stone until the release
  if (tt < TB.rel) {
    let sp;
    if (tt < t0) sp = [E[0] - 150, 846];
    else {
      const q = g.p(tt, t0, t0 + 0.3);
      const trail = Math.atan2(Math.cos(phi), -Math.sin(phi));
      const trailU = trail < -0.5 ? trail + TAU : trail;
      const kF = g.p(tt, t0 + 0.9 * (TB.t1 - t0), TB.rel, 'inOutSine');
      const ang = L_lerp(L_lerp(Math.PI, trailU, q), TB.launch, kF);
      sp = [E[0] + SL * Math.cos(ang), E[1] + SL * Math.sin(ang)];
    }
    c.strokeStyle = '#3a2a18'; c.lineWidth = 3; c.beginPath(); c.moveTo(E[0], E[1]); c.lineTo(sp[0], sp[1]); c.stroke();
    stoneDraw(c, sp[0], sp[1], 24);
  }
  c.restore();
  // flight of the stone toward the empty wall
  const Er = armEnd(armPhi(g, TB.rel));
  const R = [Er[0] + SL * Math.cos(TB.launch), Er[1] + SL * Math.sin(TB.launch)];
  const I = [WALL.x + 6, 560];
  const s = tt - TB.rel;
  if (s > 0 && s < TB.D + 0.01) {
    const vx = (I[0] - R[0]) / TB.D, vy = (I[1] - R[1] - 0.5 * TB.gr * TB.D * TB.D) / TB.D;
    for (let i = 5; i >= 0; i--) {
      const ss = Math.max(0, s - i * 0.05);
      c.save(); c.globalAlpha = 0.5 / (1 + i); stoneDraw(c, R[0] + vx * ss, R[1] + vy * ss + 0.5 * TB.gr * ss * ss, 24 - i * 2); c.restore();
    }
  }
  void T;
  return { impactAt: TB.rel + TB.D };
}
function stoneDraw(c, x, y, r) {
  const gr = c.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.2, x, y, r);
  gr.addColorStop(0, '#c8c8cc'); gr.addColorStop(1, '#5a5a62');
  c.fillStyle = gr; c.strokeStyle = '#2a2a30'; c.lineWidth = 2;
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.stroke();
}

const BLOCKS = [
  { x: 1330, y: 520, w: 70, h: 40, vx: -130, vy: -60, rot: -2.0 },
  { x: 1330, y: 560, w: 56, h: 38, vx: -90, vy: -20, rot: 1.6 },
  { x: 1344, y: 484, w: 52, h: 36, vx: -60, vy: -150, rot: -1.2 },
  { x: 1340, y: 600, w: 64, h: 40, vx: -50, vy: 10, rot: 0.8 },
];

function siegeScene(g, tt, T) {
  const c = g.ctx;
  const cam = L.pan(T, { ax: 10, ay: 3 });
  sky(g, T, { top: '#4a86c4', mid: '#a8cde8', low: '#fdecc0', sun: [380, 260] });
  hills(g, cam, '#8aa8a0', '#6f9a62');
  // ground
  const gg = c.createLinearGradient(0, 780, 0, 1080); gg.addColorStop(0, '#78a64e'); gg.addColorStop(1, '#486e30');
  c.fillStyle = gg; c.fillRect(-300, 780, 2520, 400);
  L.motes(g, T, { count: 40, color: '#f6e8b0', alpha: 0.35, y0: 500, y1: 840, wind: 25, seed: 's2-sg-motes' });
  c.save();
  c.translate(cam.x * 0.4, cam.y * 0.3);
  c.drawImage(g.layer('s2-wall', 700, 640, (cc) => { cc.translate(-1220, -240); bakeWall(cc); }), 1220, 240);
  const tr = trebuchet(g, tt, T);
  // impact
  const ia = tt - tr.impactAt;
  if (ia > 0) {
    const crack = g.p(tt, tr.impactAt, tr.impactAt + 0.3);
    c.strokeStyle = 'rgba(50,34,20,0.8)'; c.lineWidth = 3; c.lineCap = 'round';
    c.beginPath(); c.moveTo(1330, 540); c.lineTo(1352 + 30 * crack, 556); c.lineTo(1344 + 40 * crack, 590); c.lineTo(1372 + 30 * crack, 612); c.stroke();
    // little blocks tumble out and land on the grass at the wall foot
    BLOCKS.forEach((b, i) => {
      const s = Math.max(0, ia - 0.05 * i);
      const bx = b.x + b.vx * s * 0.6, by0 = b.y + b.vy * s + 0.5 * 900 * s * s;
      const by = Math.min(by0, 850 - b.h);
      const rot = by0 > 850 - b.h ? b.rot * 0.4 : b.rot * s;
      c.save(); c.translate(bx, by); c.rotate(rot * 0.5);
      c.fillStyle = '#c9aa74'; c.strokeStyle = '#6a4a28'; c.lineWidth = 2; c.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); c.strokeRect(-b.w / 2, -b.h / 2, b.w, b.h);
      c.restore();
    });
    // the hole in the wall course: darker patch
    c.fillStyle = 'rgba(70,46,24,0.55)'; c.fillRect(1318, 505, 36 * crack, 120);
    // dust
    L.smoke(g, 1340, 580, ia, { count: 12, size: 54, rise: 90, drift: -120, color: '#d8c8a8', alpha: 0.6, seed: 's2-dust', period: 3.4 });
    for (let i = 0; i < 3; i++) L.blob(c, 1330 - i * 60, 600 + i * 40, 130 + i * 40, 60, '#e0d0b0', 0.35 * (1 - g.p(ia, 0.3, 3.2)));
    g.fx.glow(1330, 560, 220 * (1 - g.p(ia, 0, 0.5)), '#ffe8b0', 0.8);
  }
  c.restore();
  return tr;
}

// ---------------------------------------------------------------------------------------
// scene
// ---------------------------------------------------------------------------------------
export default {
  id: 'c10s02',
  images: { photo: 'c10/castle_photo', armour: 'c10/armour' },
  ambient: { name: 'wind', vol: 0.2 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: 20, hint: 'Xem cầu hạ xuống, cổng nâng lên', hotspot: { x: 960, y: 780 },
      sfx: [{ at: 13.2, name: 'thud', opts: { size: 'small', vol: 0.35 } }, { at: 13.9, name: 'thud', opts: { size: 'small', vol: 0.3 } }, { at: 14.7, name: 'thud', opts: { size: 'big', vol: 0.4 } }, { at: 16.4, name: 'chime', opts: { vol: 0.35 } }] },
    { id: 'b2', duration: 23, hint: 'Cùng xem bên trong lâu đài', hotspot: { x: 800, y: 450 },
      sfx: [{ at: 0.5, name: 'fire', opts: { dur: 5, vol: 0.3 } }, { at: 10.3, name: 'chirp', opts: { vol: 0.25 } }, { at: 19.6, name: 'pop', opts: { vol: 0.5 } }, { at: 20.0, name: 'splash', opts: { vol: 0.5 } }] },
    { id: 'b3', duration: 22, hint: 'Xem hiệp sĩ mặc áo giáp', hotspot: { x: 1780, y: 420 },
      sfx: [0.9, 1.7, 2.5, 3.3, 4.1].map((at) => ({ at, name: 'pop', opts: { vol: 0.45 } }))
        .concat([{ at: 5.0, name: 'chime', opts: { vol: 0.35 } }, { at: 7.0, name: 'chime', opts: { vol: 0.3, pitch: 1.3 } }, { at: 11.7, name: 'whoosh', opts: { vol: 0.3 } }, { at: 12.4, name: 'thud', opts: { size: 'big', vol: 0.4 } }, { at: 14.4, name: 'sparkle', opts: { vol: 0.35 } }]) },
    { id: 'b4', duration: 23, hint: 'Xem ngày hội thi cưỡi ngựa', hotspot: { x: 1000, y: 460 },
      sfx: [{ at: 0.5, name: 'chime', opts: { vol: 0.35 } }, { at: 7.1, name: 'chime', opts: { vol: 0.45, pitch: 1.4 } }]
        .concat([2.8, 3.2, 3.6, 4.0, 4.4, 4.8, 5.2].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.22 } })))
        .concat([9.6, 10.1, 10.6, 11.1, 11.6, 12.1, 12.6, 13.1, 13.6, 14.1, 14.6, 15.1, 15.6].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.2 } })))
        .concat([{ at: 16.1, name: 'chime', opts: { vol: 0.4, pitch: 1.6 } }, { at: 16.6, name: 'sparkle', opts: { vol: 0.35 } }, { at: 17.8, name: 'sparkle', opts: { vol: 0.3 } }]) },
    { id: 'b5', duration: DUR[4], hint: 'Xem máy ném đá khổng lồ', hotspot: { x: 1300, y: 300 },
      sfx: [{ at: 8.3, name: 'whoosh', opts: { vol: 0.5 } }, { at: 11.1, name: 'impact', opts: { vol: 0.5 } }, { at: 11.3, name: 'rumble', opts: { dur: 1.5, vol: 0.3 } }, { at: 16.2, name: 'wind', opts: { dur: 3, vol: 0.25 } }, { at: 17.0, name: 'chirp', opts: { vol: 0.3 } }] },
    { id: 'b6', duration: DUR[5], hint: 'Xem lại cả chương nhỏ', hotspot: { x: 250, y: 400 }, recap: { title: 'Tóm tắt' }, sfx: L.recapSfx(5, DUR[5]) },
  ],

  render(g, b, t) {
    const ctx = g.ctx;
    const T = g.time;

    // ---------------- intro ----------------
    if (b < 0) {
      castleScene(g, T, { bridge: 0, port: 0 });
      g.text.era('Lâu đài và hiệp sĩ', g.p(t, 0.3, 1.5), { sub: 'châu Âu, khoảng 1.000 năm trước' });
      return;
    }

    // ---------------- b1: the castle ----------------
    if (b === 0) {
      // bridge raised -> lowered in stepped clanks; portcullis down -> up
      const dk = g.p(t, CUE1[3] + 0.2, CUE1[3] + 2.4, 'linear');
      const kStep = Math.round(dk * 7) / 7;
      const bridge = g.ease.inOutQuad(kStep);
      const port = g.ease.inOutQuad(Math.round(g.p(t, CUE1[3] + 0.2, CUE1[3] + 2.8, 'linear') * 8) / 8);
      const pk = g.p(t, CUE1[4], CUE1[4] + 1.2);
      const camX = L_lerp(960, 1120, g.ease.inOutCubic(pk));
      const cam = L.pan(T, { ax: 14, ay: 3 });
      const night = g.p(t, CUE1[2], CUE1[2] + 0.8) * (1 - g.p(t, CUE1[3], CUE1[3] + 0.8));
      g.camera({ x: camX, y: 540, zoom: 1 + 0.04 * (1 - pk) }, () => {
        castleScene(g, T, { bridge, port: 1 - port, cam });
        if (night > 0) { ctx.save(); ctx.globalAlpha = 0.5 * night; ctx.fillStyle = '#10163a'; ctx.fillRect(-300, -300, 2520, 1500); ctx.restore(); g.fx.glow(1700, 180, 220, '#dfe8ff', 0.8 * night); }
      });
      const la = (t0) => g.p(t, t0, t0 + 0.8) * (1 - pk);
      g.text.label('tường thành dày', 600, 380, { size: 36, color: '#fff0c6', alpha: la(CUE1[1]), box: true, line: { x: 660, y: 480 } });
      g.text.label('hào nước', 1200, 850 - 100, { size: 36, color: '#cfeaff', alpha: la(CUE1[1] + 1.4), box: true, line: { x: 1240, y: 720 } });
      g.text.label('tháp canh', 1450, 220, { size: 36, color: '#fff0c6', alpha: la(CUE1[0] + 2.6), box: true, line: { x: 1385, y: 290 } });
      g.text.label('cầu kéo', 960, 830, { size: 36, color: '#ffe2a8', alpha: la(CUE1[2] + 0.6), box: true });
      L.chip(g, 'ban đêm: kéo cầu lên', 1380, 130, { size: 32, icon: '🌙', alpha: night, border: '#8fa0ff' });
      L.frame(g, 'photo', 1450, 520, 640, g.p(t, CUE1[4] + 0.5, CUE1[4] + 1.5), { caption: 'Lâu đài thật vẫn còn đến hôm nay', tilt: 0.03, maxH: 340, captionSize: 26 });
      g.text.era('Lâu đài đá', g.p(t, 0.2, 1) * (1 - g.p(t, 4.8, 5.6)), { sub: 'tường dày · hào nước · cầu kéo' });
      return;
    }

    // ---------------- b2: cut-away ----------------
    if (b === 1) {
      const zoom = 1 + 0.03 * g.p(t, 0, DUR[1], 'linear');
      g.camera({ x: 930, y: 500, zoom }, () => cutaway(g, t, T));
      const lab = (txt, x, y, tx, ty, t0, col = '#ffe2a8') => g.text.label(txt, x, y, { size: 32, color: col, alpha: g.p(t, t0, t0 + 0.7), box: true, line: { x: tx, y: ty } });
      lab('phòng ăn', 700, 128, 700, 300, CUE2[1]);
      lab('nhà bếp', 880, 850 - 60, 880, 680, CUE2[1] + 1.0);
      lab('chuồng ngựa', 450, 850 - 60, 450, 700, CUE2[1] + 2.0);
      lab('cái giếng', 165, 600, 165, 700, CUE2[1] + 3.0);
      lab('lò rèn', 1280, 850 - 60, 1280, 700, CUE2[1] + 3.8);
      lab('bác thợ rèn gõ đe', 1280, 540, 1262, 650, CUE2[2] + 1.5, '#ffd9a0');
      lab('bác đầu bếp khuấy nồi', 880, 560, 820, 650, CUE2[2] + 0.4, '#ffd9a0');
      // the wall toilet: highlight, then a gentle "tõm!"
      const th = g.p(t, CUE2[3], CUE2[3] + 0.8);
      if (th > 0) {
        g.fx.glow(1636, 426, 120 + 24 * Math.sin(T * 5), '#ffe08a', 0.55 * th);
        g.text.label('nhà vệ sinh trên tường', 1500, 150, { size: 34, color: '#fff0c6', alpha: th, box: true, line: { x: 1636, y: 400 } });
      }
      const fall = g.p(t, CUE2[4] + 2.0, CUE2[4] + 2.7, 'inQuad');
      if (fall > 0 && fall < 1) { ctx.fillStyle = '#4a3322'; ctx.beginPath(); ctx.arc(1650 + 28 * fall, 445 + 355 * fall, 9, 0, TAU); ctx.fill(); }
      const sp = g.p(t, CUE2[4] + 2.7, CUE2[4] + 3.8);
      if (sp > 0) {
        ctx.save(); ctx.strokeStyle = `rgba(230,245,255,${0.8 * (1 - sp)})`; ctx.lineWidth = 4;
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(1678, 804, 18 + (sp + i * 0.3) * 60, 6 + (sp + i * 0.3) * 14, 0, 0, TAU); ctx.stroke(); }
        ctx.restore();
        g.text.label('tõm!', 1700, 740 - 30 * sp, { size: 56, color: '#cfeaff', alpha: Math.min(1, sp * 3) * (1 - g.p(t, CUE2[4] + 4.4, CUE2[4] + 5.2)) });
      }
      g.text.era('Một ngôi làng nhỏ', g.p(t, 0.2, 1.1) * (1 - g.p(t, 3.6, 4.4)), { sub: 'bếp · chuồng ngựa · lò rèn · cái giếng' });
      return;
    }

    // ---------------- b3: armour ----------------
    if (b === 2) {
      const S3 = g.stepped(t, 12);
      // courtyard backdrop
      const wall = g.layer('s2-court', 1920, 1080, (c) => {
        const gr = c.createLinearGradient(0, 0, 0, 1080); gr.addColorStop(0, '#2a2030'); gr.addColorStop(1, '#4a3424'); c.fillStyle = gr; c.fillRect(0, 0, 1920, 1080);
        stoneBlock(c, 0, 0, 1920, 820, { rows: 38, base: '#7a6448', light: '#8a7458', dark: '#5a4630' });
        c.fillStyle = 'rgba(20,12,8,0.35)'; c.fillRect(0, 0, 1920, 820);
        c.fillStyle = '#150d08'; c.beginPath(); c.moveTo(1560, 820); c.lineTo(1560, 380); c.quadraticCurveTo(1710, 250, 1860, 380); c.lineTo(1860, 820); c.closePath(); c.fill();
        const fl = c.createLinearGradient(0, 820, 0, 1080); fl.addColorStop(0, '#5a4630'); fl.addColorStop(1, '#2a1c10'); c.fillStyle = fl; c.fillRect(0, 820, 1920, 260);
        c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 3; for (let x = -400; x < 2400; x += 140) { c.beginPath(); c.moveTo(960 + (x - 960) * 0.4, 820); c.lineTo(x, 1080); c.stroke(); }
      });
      ctx.drawImage(wall, 0, 0);
      g.fx.glow(260, 330, 420, '#ff9a4a', 0.38 + 0.05 * Math.sin(T * 9));
      g.fx.glow(1250, 300, 380, '#ff9a4a', 0.28 + 0.05 * Math.sin(T * 8 + 2));
      for (const x of [260, 1250]) { ctx.fillStyle = '#4a3220'; ctx.fillRect(x - 6, x === 260 ? 340 : 310, 12, 60); ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.ellipse(x, (x === 260 ? 330 : 300) - 2 + Math.sin(S3 * 20) * 2, 16, 26, 0, 0, TAU); ctx.fill(); }
      L.motes(g, T, { count: 40, color: '#ffd9a0', alpha: 0.35, y0: 200, y1: 800, seed: 's2b3-m' });

      const FEET = 830;
      const KX = L_lerp(760, 760, 0);
      const stepAt = [0.9, 1.7, 2.5, 3.3, 4.1];
      const ks = stepAt.map((s) => g.p(t, s, s + 0.45, 'linear'));
      const real = g.p(t, CUE3[1] + 0.2, CUE3[1] + 1.0);
      const walkOut = g.p(t, CUE3[2] + 0.6, CUE3[2] + 0.6 + 0.1);   // switch to the walking knight
      if (t < CUE3[2] + 0.5) {
        // squire (left), knight (centre)
        L.shadow(g, KX, FEET + 4, 220, 0.5);
        const sqHand = [KX - 190, FEET - 200];
        L.person(g, KX - 250, FEET, 330, { color: '#1a1218', rim: 'rgba(255,200,140,0.75)', hat: 'cap', pose: 'hold', t: S3, dir: 1, tunic: '#5a8a6a' });
        const fadeDrawn = 1 - real;
        ctx.save(); ctx.globalAlpha *= fadeDrawn;
        L.person(g, KX, FEET, 560, { color: '#2a2530', rim: 'rgba(255,200,140,0.45)', t: 0, grow: 1.4 });
        armourOn(g, KX, FEET, 560, ks, T);
        ctx.restore();
        if (real > 0) {
          const im = g.img('armour'), ih = 560 * 1.0, iw = ih * (im.naturalWidth || im.width) / (im.naturalHeight || im.height);
          ctx.save(); ctx.globalAlpha *= real; ctx.drawImage(im, KX - iw / 2, FEET - ih, iw, ih); ctx.restore();
          g.fx.glow(KX, FEET - 300, 260, '#fff0d0', 0.25 * (1 - Math.abs(real - 0.5) * 2));
        }
        void sqHand;
        // labels of the pieces
        const names = ['áo lót dày', 'áo xích', 'giáp ngực', 'giáp tay và chân', 'mũ sắt'];
        const ly = [520, 600, 440, 700, 330];
        const tg = [[KX + 14, 520], [KX + 16, 612], [KX + 12, 462], [KX + 8, 705], [KX + 22, 340]];
        names.forEach((n, i) => g.text.label(n, 1030, ly[i], { size: 32, color: '#fff0c6', alpha: ks[i] * (1 - g.p(t, CUE3[1] - 0.2, CUE3[1] + 0.6)), box: true, align: 'left', line: { x: tg[i][0], y: tg[i][1] } }));
        // balance scale: armour ≈ child
        const sk = g.p(t, CUE3[1] + 0.8, CUE3[1] + 1.8);
        if (sk > 0) {
          const pans = scaleBalance(g, 1380, 300, sk, T, CUE3[1] + 1.6);
          ctx.save(); ctx.globalAlpha *= sk;
          const im2 = g.img('armour'); const h2 = 230, w2 = h2 * (im2.naturalWidth || im2.width) / (im2.naturalHeight || im2.height);
          ctx.drawImage(im2, pans.L[0] - w2 / 2, pans.L[1] - h2, w2, h2);
          L.child(g, pans.R[0], pans.R[1], 210, { t: T });
          ctx.restore();
          L.chip(g, 'khoảng 20 kg', pans.L[0], 760, { size: 30, alpha: sk, border: '#c8d0e0' });
          L.chip(g, 'gần bằng em!', pans.R[0], 760, { size: 30, alpha: g.p(t, CUE3[1] + 2.4, CUE3[1] + 3.2), border: '#ffb347' });
        }
      } else {
        // the knight, in armour, walks to his horse and mounts alone
        const tw = t - (CUE3[2] + 0.5);
        const HX = 1340, HLEN = 340;
        const walkP = g.p(t, 8.7, 11.3, 'inOutQuad');
        const kx = L_lerp(KX, 1130, walkP);
        const moving = walkP > 0.001 && walkP < 0.999;
        const jump = g.p(t, 11.4, 12.4, 'inOutSine');
        const mounted = t > 12.4;
        L.shadow(g, HX, FEET + 6, HLEN * 0.9, 0.45);
        if (!mounted) {
          L.horse(g, HX, FEET, HLEN, { color: '#25181a', barding: '#2f5fa8', t: T, dir: 1 });
          const px = L_lerp(kx, HX + 0.1 * HLEN, jump);
          const hh = L_lerp(560, 330, jump);
          const py = FEET - 150 * Math.sin(jump * Math.PI) - jump * 0.6 * HLEN * 0.95 + (moving ? -Math.abs(Math.sin(walkP * 40)) * 10 : 0);
          L.shadow(g, px, FEET + 4, 200 * (1 - jump), 0.4);
          L.person(g, px, py, hh, { color: '#2a2530', rim: 'rgba(255,200,140,0.5)', t: 0, grow: 1.4 });
          armourOn(g, px, py, hh, [1, 1, 1, 1, 1], T);
        } else {
          const ride = g.p(t, 12.6, 14.0, 'inOutQuad');
          L.horse(g, HX + 60 * ride, FEET, HLEN, { color: '#25181a', barding: '#2f5fa8', gait: ride > 0 && ride < 1 ? ride * 1.2 : undefined, t: T, dir: 1, rider: { color: '#6d7684', helm: true, plume: '#c0302a' } });
        }
        if (tw > 0 && tw < 3) g.text.label('tự leo lên ngựa!', 1150, 270, { size: 40, color: '#fff0c6', alpha: g.p(t, 10.5, 11.3) * (1 - g.p(t, 13.4, 14.0)), box: true });
        // the fact card
        const fk = g.p(t, CUE3[3], CUE3[3] + 1.2, 'linear');
        if (fk > 0) {
          g.text.factCard('Em có biết không?', ['Cậu bé muốn làm hiệp sĩ thường bắt đầu học từ khoảng 7 tuổi.'], fk, { x: 120, y: 190, w: 700, icon: '★' });
          L.child(g, 330, 830, 300, { t: T, wave: true, alpha: g.p(t, CUE3[4], CUE3[4] + 0.8) });
          L.chip(g, 'cậu bé thời xưa', 330, 480, { size: 36, alpha: g.p(t, CUE3[4] + 0.4, CUE3[4] + 1.2), border: '#ffb347' });
        }
      }
      g.text.era('Bộ áo giáp', g.p(t, 0.2, 1) * (1 - g.p(t, 4.2, 5)), { sub: 'từng mảnh một' });
      return;
    }

    // ---------------- b4: tournament festival ----------------
    if (b === 3) {
      const cam = L.pan(T, { ax: 10, ay: 2 });
      ctx.drawImage(g.layer('s2-fest', 1920, 1080, bakeFestival), 0, 0);
      L.clouds(g, T, { y0: 80, y1: 300, count: 6, color: '#ffffff', alpha: 0.5, speed: 5, size: 1.1, seed: 's2-fcl' });
      for (const [bx, bc, bd] of [[330, '#c8362f', 1], [960, '#2f5fa8', 1], [1520, '#d8a43a', -1]]) { pennant(g, bx, 250 + 6 * Math.sin(T + bx), 150, T, bc, bd, bx); pennant(g, bx, 290, 110, T, '#f4ead0', bd, bx + 1); }
      // pennants on the tents / stands
      pennant(g, 180, 540, 60, T, '#c8362f', 1, 0); pennant(g, 1760, 520, 60, T, '#2f5fa8', -1, 1);
      pennant(g, 560, 548, 50, T, '#d8a43a', 1, 2);
      // crowd (stepped cheering)
      const S4 = g.stepped(T, 8);
      const cheer = g.p(t, 1.2, 2.2);
      for (const p of CROWD) {
        L.person(g, p.x, p.y, p.h, { color: p.col, rim: 'rgba(255,220,160,0.7)', pose: cheer > 0.5 && ((S4 * 3 + p.ph) % 3) < 2 ? 'cheer' : 'down', t: S4 + p.ph, hat: p.ph > 4 ? 'cap' : 'none', alpha: 1, tunic: ['#c8362f', '#2f5fa8', '#d8a43a', '#3f8a54'][Math.floor(p.ph) % 4] });
      }
      // herald with a trumpet
      const hk = g.p(t, CUE4[2] - 0.5, CUE4[2] + 0.2);
      const HX = 735, HY = 590; // herald on the bank, far above and left of every lance line
      L.person(g, HX, HY, 120, { color: '#1c1218', rim: 'rgba(255,200,140,0.9)', hat: 'cap', pose: 'point', t: S4, tunic: '#e8c25a', robe: true, alpha: 1 });
      ctx.save(); ctx.strokeStyle = '#e8c25a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(HX + 14, HY - 82); ctx.lineTo(HX + 74, HY - 118); ctx.stroke();
      ctx.fillStyle = '#ffd96a'; ctx.beginPath(); ctx.moveTo(HX + 70, HY - 108); ctx.lineTo(HX + 96, HY - 134); ctx.lineTo(HX + 84, HY - 98); ctx.closePath(); ctx.fill(); ctx.restore();
      if (hk > 0 && t < CUE4[2] + 4) { g.fx.glow(HX + 90, HY - 120, 80, '#ffe08a', 0.6 * hk); for (let i = 0; i < 3; i++) { const u = ((T * 0.8 + i / 3) % 1); L.icon(g, 'notes', HX + 100 + u * 150, HY - 140 - u * 120, 34, { alpha: (1 - u) * hk }); } }
      // quintain (spinning board on a post) and the ring post
      const GY = 890; // riding lane: lances run at y ~ 630-690, always BELOW the stands (bottom 580) and herald
      const QX = 1000, QY = GY + 26;
      const hitT = 5.1;
      const RING = L.lanceTip(KN_END, GY, 300);
      const spin = t > hitT ? 7.5 * (1 - Math.exp(-1.6 * (t - hitT))) : 0;
      ctx.save(); ctx.translate(QX, QY);
      ctx.fillStyle = '#6a4220'; ctx.strokeStyle = '#2e1a0a'; ctx.lineWidth = 3; ctx.fillRect(-10, -250, 20, 250); ctx.strokeRect(-10, -250, 20, 250);
      const wv = Math.cos(spin), arm = 120 * wv;
      ctx.fillStyle = '#8a5a30'; ctx.fillRect(-Math.abs(arm) - 2, -266, Math.abs(arm) * 2 + 4, 12);
      ctx.fillStyle = '#2f5fa8'; ctx.strokeStyle = '#1a2a50'; ctx.lineWidth = 3;
      const bx = arm, bw = 22 + 30 * Math.abs(Math.sin(spin));
      ctx.beginPath(); ctx.roundRect(bx - bw / 2, -290, bw, 86, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e8c25a'; ctx.fillRect(bx - 4, -262, 8, 28);
      ctx.restore();
      ctx.save(); ctx.translate(1590, GY + 10);
      ctx.fillStyle = '#6a4220'; ctx.strokeStyle = '#2e1a0a'; ctx.lineWidth = 3; ctx.fillRect(-10, -270, 20, 270); ctx.strokeRect(-10, -270, 20, 270);
      ctx.fillStyle = '#8a5a30'; ctx.fillRect(-10, -276, 70, 12);
      ctx.restore();
      // riders: a young rider tilts at the quintain, then the knight catches the ring
      const kS = g.stepped(t, 12);
      {
        const run = L.runPath(g, t, { x0: -420, x1: 617, t0: 2.4, t1: 5.1, ease: 'linear', stride: 230, fps: 12 });
        const run2 = L.runPath(g, t, { x0: 617, x1: 2300, t0: 5.1, t1: 9.0, ease: 'linear', stride: 230, fps: 12 });
        const px = t < 5.1 ? run.x : run2.x;
        if (t > 2.3 && px < 2260) {
          L.shadow(g, px, GY + 6, 230, 0.4);
          L.horse(g, px, GY, 230, { gait: (t < 5.1 ? run.cycles : run2.cycles) + 0.0, gallop: 1, color: '#6a4a2a', barding: '#d8a43a', rider: { color: '#58606c', helm: true, plume: '#2f5fa8', lance: { len: 116, ang: 0.0 }, pennant: '#d8a43a' } });
        }
      }
      const kn = L.runPath(g, t, { x0: -460, x1: KN_END, t0: 9.0, t1: CUE4[4], ease: 'linear', stride: 300, fps: 12 });
      const cap = t >= CUE4[4];
      const slow = g.p(t, CUE4[4], CUE4[4] + 2.6, 'outQuad');
      const kx = cap ? KN_END + 300 * slow : kn.x;
      const kgait = cap ? (slow < 1 ? 0.5 * slow * 6 + 1000 : undefined) : kn.cycles;
      if (t > 8.9) {
        L.shadow(g, kx, GY + 6, 300, 0.45);
        L.horse(g, kx, GY, 300, { gait: kgait === undefined ? undefined : (cap ? kn.cycles + slow * 2.2 : kgait), gallop: cap ? 0 : 1, color: '#1a1318', barding: '#a8362f', rider: { color: '#58606c', helm: true, plume: '#c0302a', lance: { len: 120, ang: 0.03 }, pennant: '#e8c25a' } });
        // the ring on the lance tip once caught
        const [tipX, tipY] = L.lanceTip(kx, GY, 300);
        if (cap) {
          ctx.save(); ctx.strokeStyle = '#ffd96a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(tipX - 8, tipY + 6, 14, 0, TAU); ctx.stroke(); ctx.restore();
          g.fx.glow(tipX, tipY, 90 * (1 - g.p(t, CUE4[4], CUE4[4] + 1.2)), '#fff0b0', 0.9);
        } else {
          ctx.save(); ctx.strokeStyle = '#ffd96a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(RING[0], RING[1], 14, 0, TAU); ctx.stroke(); ctx.restore();
          g.fx.glow(RING[0], RING[1], 40 + 10 * Math.sin(T * 6), '#ffe9a0', 0.6);
        }
      } else {
        ctx.save(); ctx.strokeStyle = '#ffd96a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(RING[0], RING[1], 14, 0, TAU); ctx.stroke(); ctx.restore();
      }
      // flowers and confetti
      const fl = g.p(t, CUE4[5] - 0.3, CUE4[5] + 0.3, 'linear');
      if (fl > 0) {
        g.fx.particles({ seed: 's2-flowers', count: Math.round(120 * (g.quality ?? 1)) + 10, t: t - CUE4[5] + 0.3, origin: { x: 960, y: -40 }, originSpread: 900, speed: [30, 120], angle: [1.2, 1.9], life: [3, 5.5], size: [4, 8], colors: ['#ff8aa8', '#ffd24a', '#ffffff', '#ff6a4a', '#8ad0ff'], gravity: 60, loop: true, emitOver: 3, blend: 'source-over', shape: 'dot', fade: 'inout' });
      }
      L.motes(g, T, { count: 30, color: '#fff0c0', alpha: 0.3, y0: 200, y1: 760, seed: 's2b4-m' });
      g.fx.vignette(0.1);
      g.text.era('Hội thi tài', g.p(t, 0.2, 1) * (1 - g.p(t, 4.5, 5.3)), { sub: 'một ngày hội lớn' });
      L.chip(g, 'chạm vào cái vòng nhỏ!', 1580, 200, { size: 34, icon: '◯', alpha: g.p(t, CUE4[3] - 0.3, CUE4[3] + 0.5) * (1 - g.p(t, CUE4[4] + 1.5, CUE4[4] + 2.2)), border: '#ffe08a' });
      void cam;
      return;
    }

    // ---------------- b5: the trebuchet (empty field) and the peaceful castle ----------------
    {
      const tt = t;
      const toNow = g.p(t, CUE5[4] - 0.3, CUE5[4] + 1.4, 'inOutSine');
      const zoomIn = 1 + 0.03 * g.p(t, 0, 10, 'linear');
      if (toNow < 1) {
        g.camera({ x: 960, y: 540, zoom: zoomIn }, () => siegeScene(g, tt, T));
        // wall thickness + names
        const a1 = g.p(t, 1.0, 1.8) * (1 - g.p(t, 5.2, 6.0));
        if (a1 > 0) L.dimension(g, 1320, 380, 1920, 380, 'tường thật dày', a1, '#ffe2a8');
        g.text.label('máy ném đá khổng lồ', 560, 330, { size: 38, color: '#fff0c6', alpha: g.p(t, CUE5[1] + 0.3, CUE5[1] + 1.2) * (1 - g.p(t, CUE5[3], CUE5[3] + 0.8)), box: true, line: { x: 560, y: 600 } });
        g.text.label('đối trọng', 780, 470, { size: 32, color: '#ffd9a0', alpha: g.p(t, CUE5[1] + 1.4, CUE5[1] + 2.2) * (1 - g.p(t, 8.2, 8.8)), box: true, line: { x: 626, y: 540 } });
        g.text.label('cánh tay ném', 300, 540, { size: 32, color: '#ffd9a0', alpha: g.p(t, CUE5[1] + 2.0, CUE5[1] + 2.8) * (1 - g.p(t, 8.2, 8.8)), box: true, line: { x: 420, y: 700 } });
        L.chip(g, 'tường vẫn vững!', 1520, 260, { size: 38, icon: '✔', alpha: g.p(t, CUE5[3], CUE5[3] + 0.9) * (1 - toNow), border: '#9fe08a' });
      }
      if (toNow > 0) {
        // today: the same castle at sunset, a few tourists and a waving child
        ctx.save(); ctx.globalAlpha *= toNow;
        castleScene(g, T, { bridge: 1, port: 1, tint: { sky: { top: '#3a4a8a', mid: '#e0906a', low: '#fbd29a', sun: [1560, 560], sunColor: '#fff0c0' }, far: '#7a7a98', near: '#5a8060', wash: ['#ff9a4a', 0.12] } });
        const ppl = [[640, 842, 0], [740, 850, 1], [1150, 846, 2], [1260, 852, 3]];
        ppl.forEach(([px, py, i]) => L.person(g, px + Math.sin(T * 0.2 + i) * 6, py, 118 - i * 4, { color: '#150f18', rim: 'rgba(255,190,120,0.9)', walk: i % 2 ? T * 0.5 + i : undefined, t: T + i, hat: i === 1 ? 'hood' : 'none', robe: i === 2, carry: i === 0 ? 'bundle' : null, dir: i % 2 ? -1 : 1 }));
        L.child(g, 960, 856, 92, { t: T, wave: true });
        g.fx.glow(1560, 560, 340, '#ffb070', 0.3);
        ctx.restore();
        g.text.label('Ngày nay: nơi bình yên cho cả gia đình', 960, 130, { size: 44, color: '#fff0c6', alpha: g.p(t, CUE5[4] + 0.6, CUE5[4] + 1.6), box: true });
      }
      g.text.era('Máy ném đá', g.p(t, CUE5[1] + 0.2, CUE5[1] + 1) * (1 - g.p(t, 8, 8.8)), { sub: 'một cỗ máy, không có người' });
    }
  },
};
