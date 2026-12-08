/**
 * scenes/c10/s03.js — c10s03 "Vượt đại dương" (năm 1405 đến 1522).
 *
 * Role:      b1 a night sea, the stars, a floating-needle compass that swings and settles north–south, an old
 *            map scroll unrolls (blank spaces, "?" and doodles); b2 Zheng He's treasure fleet (red-sailed junks,
 *            one very large ship beside a small caravel, hedged), route inset to Africa, a giraffe walks up the
 *            gangplank and the 1414 painting is framed; b3 1492: three ships sail west on an Atlantic chart, a
 *            continent rises in the way, cut to an island beach where people already live and watch calmly;
 *            b4 1519: five ships, the route draws down South America, a narrow strait between cliffs, the
 *            vast calm ocean (gold label) and a day counter; b5 a globe turns while one ship closes the golden
 *            loop (1522), the blank map morphs in 4 stop-motion frames into a fuller world map (it ends on its own
 *            idea); b6 "Tóm tắt" = the engine recap montage (js/core/recap.js) + the "Tiếp theo" plate (steam teaser).
 * Inputs:    scene contract (spec §3.1); images giraffe (tribute_giraffe), victoria (victoria_ship) and helpers
 *            ./_lib.js. CUE_* = sentence starts from the narration mp3 lengths (content/narration/c10.json).
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic render(g,b,t,S); no battle, no conquest imagery (Columbus b3 shows islanders
 *            as calm onlookers); Magellan's death is spoken only, never drawn. Labels y <= ~850.
 * Failure:   missing image -> engine placeholder; the rest is code-drawn.
 */
import * as L from './_lib.js';

const DUR = [20, 22, 21, 21, 20.5, 22.5];
const CUE1 = [0.3, 4.0, 9.6, 12.8];
const CUE2 = [0.3, 5.4, 8.5, 13.9, 15.3];
const CUE3 = [0.3, 5.9, 10.0, 15.0, 17.1];
const CUE4 = [0.3, 5.4, 11.3, 16.9];
const CUE5 = [0.3, 4.9, 11.3, 15.2];                  // 4 sentences (the old 5th was the steam teaser, now in the recap)
const TAU = Math.PI * 2;
const lerp = (a, b, u) => a + (b - a) * u;
const SERIF = '"Palatino Linotype", "Book Antiqua", Georgia, serif';

// ---------------------------------------------------------------------------------------
// night sea + compass (b1)
// ---------------------------------------------------------------------------------------
const STAR_LINES = [[[1180, 150], [1290, 210], [1380, 190], [1460, 270], [1410, 340], [1290, 210]], [[300, 190], [390, 250], [470, 210], [540, 300]]];

function nightSea(g, T, o = {}) {
  const ctx = g.ctx;
  const { zoom = 1 } = o;
  const gr = ctx.createLinearGradient(0, 0, 0, 620);
  gr.addColorStop(0, '#05081c'); gr.addColorStop(0.7, '#14224a'); gr.addColorStop(1, '#2c3a68');
  ctx.fillStyle = gr; ctx.fillRect(-300, -300, 2520, 920);
  g.fx.starfield({ seed: 's3-stars', count: 420, t: T, drift: { x: -2, y: 0 }, twinkle: 0.9, depth: 0.4 });
  g.fx.glow(1500, 160, 220 * zoom, '#cfdcff', 0.35);
  L.sea(g, T, { top: '#14305a', bot: '#030a18', y0: 620, glitterX: 1500, glitterColor: '#cfdcff', glitter: 0.5, seed: 's3-sea' });
}

function compassBowl(g, cx, cy, R, T, t0) {
  const c = g.ctx;
  const age = Math.max(0, T - t0);
  const ang = -Math.PI / 2 + 2.6 * Math.exp(-0.75 * age) * Math.cos(4.6 * age + 0.4);
  c.save();
  c.translate(cx, cy);
  // bowl
  const wood = c.createRadialGradient(0, 0, R * 0.7, 0, 0, R * 1.12);
  wood.addColorStop(0, '#7a4a22'); wood.addColorStop(1, '#3a2010');
  c.fillStyle = wood; c.beginPath(); c.arc(0, 0, R * 1.1, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(255,210,140,0.45)'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, R * 1.1, 0, TAU); c.stroke();
  const wat = c.createRadialGradient(-R * 0.3, -R * 0.3, R * 0.1, 0, 0, R);
  wat.addColorStop(0, '#9fe0f0'); wat.addColorStop(1, '#2a7a9a');
  c.fillStyle = wat; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = 2;
  for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0, 0, R * (0.35 + i * 0.22 + 0.02 * Math.sin(T * 2 + i)), 0, TAU); c.stroke(); }
  // marks on the rim
  c.fillStyle = '#ffe8b0'; c.font = `700 ${R * 0.16}px ${SERIF}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('Bắc', 0, -R * 1.0 - R * 0.2); c.fillText('Nam', 0, R * 1.0 + R * 0.2);
  for (let i = 0; i < 16; i++) { const a = i * TAU / 16; c.strokeStyle = 'rgba(255,230,170,0.7)'; c.lineWidth = i % 4 ? 2 : 4; c.beginPath(); c.moveTo(Math.cos(a) * R * 0.92, Math.sin(a) * R * 0.92); c.lineTo(Math.cos(a) * R, Math.sin(a) * R); c.stroke(); }
  // leaf boat
  c.save(); c.rotate(ang + Math.PI / 2);
  c.fillStyle = '#4f9a3a'; c.strokeStyle = '#2a5a22'; c.lineWidth = 3;
  c.beginPath(); c.ellipse(0, 0, R * 0.28, R * 0.52, 0, 0, TAU); c.fill(); c.stroke();
  c.strokeStyle = 'rgba(220,250,170,0.7)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -R * 0.5); c.lineTo(0, R * 0.5); c.stroke();
  c.restore();
  // needle
  c.save(); c.rotate(ang);
  c.fillStyle = '#d63a2a'; c.beginPath(); c.moveTo(R * 0.8, 0); c.lineTo(0, -R * 0.06); c.lineTo(0, R * 0.06); c.closePath(); c.fill();
  c.fillStyle = '#c8cdd8'; c.beginPath(); c.moveTo(-R * 0.8, 0); c.lineTo(0, -R * 0.06); c.lineTo(0, R * 0.06); c.closePath(); c.fill();
  c.strokeStyle = '#1a1a22'; c.lineWidth = 2; c.beginPath(); c.moveTo(R * 0.8, 0); c.lineTo(0, -R * 0.06); c.lineTo(-R * 0.8, 0); c.lineTo(0, R * 0.06); c.closePath(); c.stroke();
  c.fillStyle = '#e8c25a'; c.beginPath(); c.arc(0, 0, R * 0.06, 0, TAU); c.fill();
  c.restore();
  c.restore();
  const settled = Math.exp(-0.75 * age) < 0.12;
  if (settled) g.fx.glow(cx, cy - R * 0.8, R * 0.5, '#ff9a7a', 0.4);
}

function scrollMap(g, x, y, w, h, p, T) {
  if (p <= 0) return;
  const c = g.ctx;
  const lay = g.layer('s3-scroll', 820, 560, (cc) => {
    L.parchment(cc, 0, 0, 820, 560, { seed: 's3-scroll', base: '#ecd8a8', edge: '#b88a4a', stains: 14, border: true });
    const rr = g.rng('s3-doodles');
    // a few coasts, deliberately incomplete (dashed)
    cc.strokeStyle = '#6a4420'; cc.lineWidth = 3; cc.setLineDash([12, 9]); cc.lineJoin = 'round';
    cc.beginPath(); cc.moveTo(560, 70); cc.bezierCurveTo(640, 120, 700, 90, 740, 160); cc.bezierCurveTo(760, 230, 700, 270, 720, 330); cc.stroke();
    cc.beginPath(); cc.moveTo(80, 440); cc.bezierCurveTo(130, 380, 200, 400, 250, 340); cc.bezierCurveTo(300, 290, 330, 250, 380, 250); cc.stroke();
    cc.setLineDash([]);
    cc.fillStyle = 'rgba(228,205,150,0.9)'; cc.beginPath(); cc.moveTo(560, 70); cc.bezierCurveTo(640, 120, 700, 90, 740, 160); cc.lineTo(780, 40); cc.lineTo(560, 40); cc.closePath(); cc.fill(); cc.stroke();
    // question marks
    cc.fillStyle = 'rgba(110,60,20,0.85)'; cc.font = `700 ${80}px ${SERIF}`; cc.textAlign = 'center'; cc.textBaseline = 'middle';
    for (const [qx, qy, s] of [[210, 170, 1], [430, 310, 1.4], [620, 450, 1], [300, 470, 0.8], [140, 300, 0.9], [560, 220, 0.8]]) { cc.save(); cc.translate(qx, qy); cc.rotate((rr() - 0.5) * 0.4); cc.scale(s, s); cc.fillText('?', 0, 0); cc.restore(); }
    // doodles: sea serpent, whale with a spout, little ship
    cc.strokeStyle = '#2f5560'; cc.fillStyle = 'rgba(70,120,130,0.4)'; cc.lineWidth = 4; cc.lineCap = 'round';
    cc.beginPath(); cc.moveTo(120, 120); cc.quadraticCurveTo(160, 60, 200, 110); cc.quadraticCurveTo(240, 160, 280, 100); cc.quadraticCurveTo(300, 70, 330, 90); cc.stroke();
    cc.beginPath(); cc.arc(333, 86, 9, 0, TAU); cc.fill(); cc.stroke();
    cc.beginPath(); cc.ellipse(560, 380, 70, 30, 0, 0, TAU); cc.fill(); cc.stroke(); cc.beginPath(); cc.moveTo(630, 380); cc.lineTo(670, 350); cc.lineTo(668, 400); cc.closePath(); cc.stroke();
    cc.beginPath(); cc.moveTo(540, 350); cc.quadraticCurveTo(535, 320, 515, 305); cc.moveTo(540, 350); cc.quadraticCurveTo(552, 320, 572, 308); cc.stroke();
    cc.beginPath(); cc.moveTo(380, 510); cc.lineTo(450, 510); cc.lineTo(440, 530); cc.lineTo(392, 530); cc.closePath(); cc.stroke(); cc.beginPath(); cc.moveTo(415, 510); cc.lineTo(415, 470); cc.moveTo(415, 472); cc.lineTo(444, 504); cc.lineTo(415, 504); cc.stroke();
  });
  c.save();
  c.translate(x, y);
  const rw = 820 * p;
  c.beginPath(); c.rect(0, 0, rw, h); c.clip();
  c.drawImage(lay, 0, 0);
  c.restore();
  // rollers
  const roller = (rx) => {
    const gr = c.createLinearGradient(rx - 18, 0, rx + 18, 0);
    gr.addColorStop(0, '#7a4a22'); gr.addColorStop(0.5, '#d9a860'); gr.addColorStop(1, '#6a3c18');
    c.fillStyle = gr; c.strokeStyle = '#2e1a0a'; c.lineWidth = 3;
    c.beginPath(); c.roundRect(rx - 18, y - 16, 36, h + 32, 12); c.fill(); c.stroke();
    c.fillStyle = '#e8c25a'; c.beginPath(); c.arc(rx, y - 18, 12, 0, TAU); c.fill(); c.beginPath(); c.arc(rx, y + h + 18, 12, 0, TAU); c.fill();
  };
  roller(x);
  roller(x + rw);
  void T;
}

// ---------------------------------------------------------------------------------------
// Zheng He (b2)
// ---------------------------------------------------------------------------------------
function daySea(g, T, o = {}) {
  const ctx = g.ctx;
  const gr = ctx.createLinearGradient(0, 0, 0, 600);
  gr.addColorStop(0, '#2f7fc8'); gr.addColorStop(0.65, '#9ccfee'); gr.addColorStop(1, '#fdeabc');
  ctx.fillStyle = gr; ctx.fillRect(-300, -300, 2520, 900);
  g.fx.glow(o.sunX ?? 1480, 260, 480, '#ffe0a0', 0.5);
  g.fx.glow(o.sunX ?? 1480, 260, 100, '#fff6dc', 0.9);
  L.clouds(g, T, { y0: 70, y1: 330, count: 7, color: '#ffffff', alpha: 0.55, speed: 5, size: 1.2, seed: 's3-cl' });
  L.sea(g, T, { top: '#2a8cc0', bot: '#0b3a66', y0: 600, glitterX: o.sunX ?? 1480, glitterColor: '#fff4cf', glitter: 0.6, seed: 's3-daysea' });
}

function giraffe(g, x, y, h, walk, dir = 1) {
  const c = g.ctx;
  const ph = walk * TAU;
  c.save();
  c.translate(x, y);
  c.scale(dir * h / 100, h / 100);
  c.lineCap = 'round'; c.lineJoin = 'round';
  const body = (col, gw) => {
    c.fillStyle = col; c.strokeStyle = col;
    // legs
    c.lineWidth = 3.6 + gw;
    for (const [hx, off] of [[-14, 0], [-9, Math.PI], [11, Math.PI], [16, 0]]) {
      const sw = Math.sin(ph + off) * 6;
      c.beginPath(); c.moveTo(hx, -44); c.lineTo(hx + sw * 0.5, -22); c.lineTo(hx + sw, -1); c.stroke();
    }
    c.lineWidth = 1 + gw;
    c.beginPath(); c.ellipse(0, -52, 22, 11, -0.08, 0, TAU); c.fill();
    c.lineWidth = 5 + gw; c.beginPath(); c.moveTo(14, -58); c.quadraticCurveTo(22, -86, 26, -112); c.stroke();
    c.beginPath(); c.ellipse(31, -116, 8 + gw * 0.4, 4.6 + gw * 0.4, -0.35, 0, TAU); c.fill();
    c.lineWidth = 1.6 + gw; c.beginPath(); c.moveTo(25, -120); c.lineTo(24, -127); c.moveTo(29, -121); c.lineTo(30, -128); c.stroke();
    c.lineWidth = 2.4 + gw; c.beginPath(); c.moveTo(-22, -56); c.quadraticCurveTo(-30, -48, -28, -34); c.stroke();
  };
  body('rgba(255,215,150,0.9)', 2);
  body('#c8963a', 0);
  c.fillStyle = '#7a4a1a';
  for (const [sx, sy, r] of [[-10, -54, 4], [0, -50, 3.6], [9, -56, 4], [-4, -58, 3], [18, -70, 3], [22, -86, 2.6], [20, -98, 2.4], [14, -50, 3]]) { c.beginPath(); c.arc(sx, sy, r, 0, TAU); c.fill(); }
  c.restore();
}

function routeInset(g, x, y, w, h, p, T) {
  if (p <= 0) return;
  const c = g.ctx;
  c.save();
  c.globalAlpha *= Math.min(1, p * 2);
  const lay = g.layer('s3-zh-map', 420, 330, (cc) => {
    L.parchment(cc, 0, 0, 420, 330, { seed: 's3-zh', base: '#efdcab', edge: '#a8773f', stains: 6, border: false });
    const mp = L.flatMapper({ x: 16, y: 16, w: 388, h: 298 }, { lon0: 20, lon1: 135, lat0: -28, lat1: 48 });
    cc.fillStyle = '#aebfae'; cc.fillRect(16, 16, 388, 298);
    L.drawLand(cc, mp, { fill: '#ecdcaa', ink: '#5c3a18', lw: 2 });
  });
  c.drawImage(lay, x, y, w, h);
  c.strokeStyle = '#2e1a0a'; c.lineWidth = 4; c.strokeRect(x, y, w, h);
  const mp = L.flatMapper({ x: x + 16 * w / 420, y: y + 16 * h / 330, w: 388 * w / 420, h: 298 * h / 330 }, { lon0: 20, lon1: 135, lat0: -28, lat1: 48 });
  const rt = L.route('s3-zh-route', [[118, 32], [114, 22], [108, 12], [98, 5], [84, 7], [72, 12], [58, 13], [48, 12], [42, 3], [40, -4]].map(([lo, la]) => mp(lo, la)), 8);
  const head = L.strokeRoute(g, rt, p, { color: '#b0301c', width: 4, glow: '#ff9a7a', dash: [2, 9], flow: 14, t: T, glowWidth: 10 });
  g.fx.glow(head.x, head.y, 22, '#ffd0a0', 0.9);
  c.restore();
}

// ---------------------------------------------------------------------------------------
// Atlantic chart + beach (b3)
// ---------------------------------------------------------------------------------------
const CHART = { x: 160, y: 170, w: 1600, h: 640 };
const CV = { lon0: -105, lon1: 12, lat0: 8, lat1: 55 };
const chartMp = L.flatMapper(CHART, CV);

function chartLayer(g, withLand) {
  return g.layer(withLand ? 's3-chart-land' : 's3-chart', 1920, 1080, (c) => {
    const bg = c.createLinearGradient(0, 0, 0, 1080); bg.addColorStop(0, '#0d2a3a'); bg.addColorStop(1, '#091c28');
    c.fillStyle = bg; c.fillRect(0, 0, 1920, 1080);
    const sea = c.createRadialGradient(960, 480, 100, 960, 480, 900); sea.addColorStop(0, '#2c6a86'); sea.addColorStop(1, '#173f58');
    c.fillStyle = sea; c.fillRect(CHART.x, CHART.y, CHART.w, CHART.h);
    // rhumb lines
    c.strokeStyle = 'rgba(255,230,170,0.16)'; c.lineWidth = 1.6;
    for (const [cx, cy] of [[1000, 480], [500, 640]]) for (let i = 0; i < 16; i++) { const a = i * TAU / 16; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * 1600, cy + Math.sin(a) * 1600); c.stroke(); }
    c.save(); c.beginPath(); c.rect(CHART.x, CHART.y, CHART.w, CHART.h); c.clip();
    c.restore();
    c.strokeStyle = 'rgba(255,230,170,0.7)'; c.lineWidth = 4; c.strokeRect(CHART.x, CHART.y, CHART.w, CHART.h);
    c.strokeStyle = 'rgba(255,230,170,0.35)'; c.lineWidth = 1.5; c.strokeRect(CHART.x + 10, CHART.y + 10, CHART.w - 20, CHART.h - 20);
    c.save(); c.beginPath(); c.rect(CHART.x, CHART.y, CHART.w, CHART.h); c.clip();
    L.drawLand(c, chartMp, { only: ['eurasia', 'africa', 'britain'], fill: '#d8c590', ink: '#5c3a18', lw: 3 });
    if (withLand) L.drawLand(c, chartMp, { only: ['namerica', 'samerica', 'greenland'], fill: '#cfd29a', ink: '#5c3a18', lw: 3 });
    c.restore();
  });
}

function palm(c, x, y, h, lean, T, seed) {
  c.save();
  c.translate(x, y);
  c.lineCap = 'round';
  c.strokeStyle = '#4a2c14'; c.lineWidth = h * 0.06;
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(lean * 0.3, -h * 0.5, lean, -h); c.stroke();
  c.strokeStyle = 'rgba(120,80,40,0.7)'; c.lineWidth = h * 0.03;
  for (let i = 1; i < 8; i++) { const u = i / 8; const px = lean * (0.3 * 2 * u * (1 - u) + u * u), py = -h * u; c.beginPath(); c.moveTo(px - h * 0.03, py); c.lineTo(px + h * 0.03, py - 4); c.stroke(); }
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI / 2 + (i - 3.5) * 0.5 + Math.sin(T * 1.3 + seed + i) * 0.06;
    const len = h * 0.55;
    c.strokeStyle = '#2f7a34'; c.lineWidth = h * 0.045;
    c.beginPath(); c.moveTo(lean, -h); c.quadraticCurveTo(lean + Math.cos(a) * len * 0.6, -h + Math.sin(a) * len * 0.6 - len * 0.2, lean + Math.cos(a) * len, -h + Math.sin(a) * len + len * 0.35); c.stroke();
    c.strokeStyle = '#59a84a'; c.lineWidth = h * 0.02;
    c.beginPath(); c.moveTo(lean, -h); c.quadraticCurveTo(lean + Math.cos(a) * len * 0.6, -h + Math.sin(a) * len * 0.6 - len * 0.2, lean + Math.cos(a) * len, -h + Math.sin(a) * len + len * 0.35); c.stroke();
  }
  c.fillStyle = '#5a3a1a'; c.beginPath(); c.arc(lean - 4, -h + 6, h * 0.03, 0, TAU); c.arc(lean + 6, -h + 8, h * 0.03, 0, TAU); c.fill();
  c.restore();
}

function canoe(g, x, y, len, T, dir, paddlers) {
  const c = g.ctx;
  const bob = Math.sin(T * 1.6 + x * 0.01) * 2.5;
  c.save();
  c.translate(x, y + bob);
  c.scale(dir, 1);
  c.fillStyle = '#4a2c14'; c.strokeStyle = 'rgba(255,200,130,0.7)'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(-len / 2, -8); c.quadraticCurveTo(0, 22, len / 2, -10); c.lineTo(len / 2 - 14, -16); c.lineTo(-len / 2 + 10, -16); c.closePath(); c.fill(); c.stroke();
  c.restore();
  const S = g.stepped(T, 8);
  for (let i = 0; i < paddlers; i++) {
    const px = x + dir * (-len * 0.25 + i * len * 0.3);
    L.person(g, px, y + bob - 6, 74, { color: '#1a1214', rim: 'rgba(255,200,130,0.9)', pose: 'work', pt: S * 0.9 + i * 0.3, hat: 'none', dir, t: S });   // no conical hat: Caribbean islanders must not read as East-Asian (R8)
  }
  // water ripples behind
  g.ctx.save(); g.ctx.strokeStyle = 'rgba(255,255,255,0.35)'; g.ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) { g.ctx.beginPath(); g.ctx.ellipse(x - dir * (len * 0.6 + i * 26), y + 10, 24 + i * 8, 5 + i * 1.5, 0, 0, TAU); g.ctx.stroke(); }
  g.ctx.restore();
}

function beach(g, t, T) {
  const c = g.ctx;
  const gr = c.createLinearGradient(0, 0, 0, 560);
  gr.addColorStop(0, '#3a9ad8'); gr.addColorStop(0.7, '#a8e0f0'); gr.addColorStop(1, '#fff0c4');
  c.fillStyle = gr; c.fillRect(-300, -300, 2520, 860);
  g.fx.glow(400, 200, 420, '#ffe8a8', 0.5);
  L.clouds(g, T, { y0: 80, y1: 300, count: 5, color: '#ffffff', alpha: 0.6, speed: 4, size: 1.1, seed: 's3-bcl' });
  // sea: turquoise shallows
  const sg = c.createLinearGradient(0, 560, 0, 800);
  sg.addColorStop(0, '#2a9ac0'); sg.addColorStop(0.5, '#4cc8d0'); sg.addColorStop(1, '#a8ecd8');
  c.fillStyle = sg; c.fillRect(-300, 560, 2520, 260);
  L.sea(g, T, { top: 'rgba(0,0,0,0)', bot: 'rgba(0,0,0,0)', y0: 580, glitterX: 400, glitterColor: '#fff4cf', glitter: 0.45, seed: 's3-bsea', lines: 40 });
  // sand
  const sand = c.createLinearGradient(0, 780, 0, 1080);
  sand.addColorStop(0, '#f6e3b0'); sand.addColorStop(1, '#d6b878');
  c.fillStyle = sand; c.beginPath(); c.moveTo(-300, 820); c.quadraticCurveTo(500, 760, 1000, 800); c.quadraticCurveTo(1500, 840, 2200, 780); c.lineTo(2200, 1180); c.lineTo(-300, 1180); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 6; c.beginPath(); c.moveTo(-300, 820); c.quadraticCurveTo(500, 760, 1000, 800); c.quadraticCurveTo(1500, 840, 2200, 780); c.stroke();
  // palms (far to near)
  palm(c, 140, 840, 360, 80, T, 1); palm(c, 300, 820, 280, -40, T, 2); palm(c, 1740, 830, 340, -80, T, 3); palm(c, 1600, 800, 250, 50, T, 4);
  // three ships at anchor on the horizon
  const ships = [[1180, 610, 130, 0], [1330, 600, 150, 1.1], [1500, 612, 120, 2.2]];
  const arr = g.p(t, 0.2, 1.4);
  ships.forEach(([sx, sy, ln, ph]) => L.caravel(g, sx, sy, ln, { t: T + ph, alpha: arr, sails: 2 }));
  // canoes gliding
  canoe(g, 520 + 40 * Math.sin(T * 0.3), 690, 190, T, 1, 2);
  canoe(g, 980 - 36 * Math.sin(T * 0.25 + 1), 660, 160, T + 1, -1, 1);
  // people on the beach: fishing, then watching the ships
  const watch = g.p(t, CUE3[4], CUE3[4] + 0.8);
  const S = g.stepped(T, 8);
  const folks = [[760, 905, 0], [880, 925, 1], [1010, 905, 2], [1130, 930, 3]];
  folks.forEach(([px, py, i]) => L.person(g, px, py, 150 - i * 6, { color: '#1a1214', rim: 'rgba(255,200,130,0.9)', pose: watch > 0.5 ? 'point' : 'work', pt: watch > 0.5 ? 0.3 : S * 0.6 + i * 0.4, hat: 'none', dir: 1, t: S + i }));
  c.save(); c.strokeStyle = 'rgba(80,60,40,0.8)'; c.lineWidth = 3; c.beginPath(); c.moveTo(1200, 930); c.quadraticCurveTo(1260, 900, 1330, 925); c.stroke(); c.restore();
}

// ---------------------------------------------------------------------------------------
// Magellan (b4)
// ---------------------------------------------------------------------------------------
const MAG = { x: 160, y: 130, w: 1600, h: 715 };
const MV = { lon0: -160, lon1: -10, lat0: -58, lat1: 9 };
const magMp = L.flatMapper(MAG, MV);
const MAG_ROUTE = [[-12, 8], [-24, 0], [-34, -10], [-44, -24], [-55, -37], [-64, -50], [-70, -53.5], [-78, -50], [-96, -42], [-120, -28], [-145, -14], [-160, -8]];
const magRoute = L.route('s3-mag', MAG_ROUTE.map(([lo, la]) => magMp(lo, la)), 10);

function magLayer(g) {
  return g.layer('s3-mag-map', 1920, 1080, (c) => {
    const bg = c.createLinearGradient(0, 0, 0, 1080); bg.addColorStop(0, '#0d2a3a'); bg.addColorStop(1, '#091c28');
    c.fillStyle = bg; c.fillRect(0, 0, 1920, 1080);
    const sea = c.createLinearGradient(MAG.x, 0, MAG.x + MAG.w, 0);
    sea.addColorStop(0, '#2f8fb0'); sea.addColorStop(0.5, '#256f90'); sea.addColorStop(1, '#1d5878');
    c.fillStyle = sea; c.fillRect(MAG.x, MAG.y, MAG.w, MAG.h);
    c.strokeStyle = 'rgba(255,230,170,0.14)'; c.lineWidth = 1.5;
    for (let lo = -150; lo <= -20; lo += 20) { const [x] = magMp(lo, 0); c.beginPath(); c.moveTo(x, MAG.y); c.lineTo(x, MAG.y + MAG.h); c.stroke(); }
    for (let la = -50; la <= 0; la += 10) { const [, y] = magMp(0, la); c.beginPath(); c.moveTo(MAG.x, y); c.lineTo(MAG.x + MAG.w, y); c.stroke(); }
    c.save(); c.beginPath(); c.rect(MAG.x, MAG.y, MAG.w, MAG.h); c.clip();
    L.drawLand(c, magMp, { only: ['samerica', 'namerica'], fill: '#cfd29a', ink: '#5c3a18', lw: 3 });
    c.restore();
    c.strokeStyle = 'rgba(255,230,170,0.7)'; c.lineWidth = 4; c.strokeRect(MAG.x, MAG.y, MAG.w, MAG.h);
    c.font = `italic 700 34px ${SERIF}`; c.fillStyle = 'rgba(255,240,200,0.8)'; c.textAlign = 'center';
    const [ax, ay] = magMp(-33, -34); c.fillText('Đại Tây Dương', ax + 110, ay);
    const [lx, ly] = magMp(-58, -22); c.fillStyle = 'rgba(80,50,20,0.9)'; c.fillText('Nam Mỹ', lx - 10, ly);
  });
}

function straitInset(g, x, y, w, h, T, k) {
  const c = g.ctx;
  c.save();
  c.translate(x, y);
  c.beginPath(); c.roundRect(0, 0, w, h, 24); c.clip();
  const sk = c.createLinearGradient(0, 0, 0, h * 0.6);
  sk.addColorStop(0, '#8aa0b8'); sk.addColorStop(1, '#d8dce0');
  c.fillStyle = sk; c.fillRect(0, 0, w, h);
  // cliffs left and right (perspective channel)
  const cliff = (pts, col, col2) => { const gr = c.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, col); gr.addColorStop(1, col2); c.fillStyle = gr; c.beginPath(); pts.forEach(([px, py], i) => { if (i === 0) c.moveTo(px, py); else c.lineTo(px, py); }); c.closePath(); c.fill(); c.strokeStyle = 'rgba(20,20,30,0.7)'; c.lineWidth = 3; c.stroke(); };
  cliff([[0, 0], [w * 0.42, 0], [w * 0.4, h * 0.32], [w * 0.36, h * 0.5], [w * 0.46, h * 0.62], [w * 0.2, h], [0, h]], '#4a4a56', '#6a6a78');
  cliff([[w, 0], [w * 0.62, 0], [w * 0.6, h * 0.28], [w * 0.64, h * 0.5], [w * 0.55, h * 0.62], [w * 0.8, h], [w, h]], '#7a7a88', '#3a3a46');
  // far headland
  c.fillStyle = 'rgba(90,100,120,0.6)'; c.beginPath(); c.moveTo(w * 0.4, h * 0.52); c.lineTo(w * 0.5, h * 0.38); c.lineTo(w * 0.6, h * 0.52); c.closePath(); c.fill();
  // water channel (trapezoid)
  const wg = c.createLinearGradient(0, h * 0.5, 0, h); wg.addColorStop(0, '#9ab8c8'); wg.addColorStop(1, '#2a5a78');
  c.fillStyle = wg; c.beginPath(); c.moveTo(w * 0.46, h * 0.62); c.lineTo(w * 0.55, h * 0.62); c.lineTo(w * 0.8, h); c.lineTo(w * 0.2, h); c.closePath(); c.fill();
  // ship passing (stepped), growing as it comes toward the viewer
  const u = (k % 1);
  const py = h * (0.66 + 0.26 * u), pw = w * (0.12 + 0.14 * u);
  const S = Math.floor(T * 8) / 8;
  L.caravel(g, w * (0.5 + 0.02 * Math.sin(S * 1.5)), py, pw, { t: S, sails: 2 });
  // mist and birds
  L.blob(c, w * 0.5, h * 0.64, w * 0.4, h * 0.1, '#e8eef2', 0.5);
  c.strokeStyle = '#2a2a34'; c.lineWidth = 3;
  for (let i = 0; i < 4; i++) { const bx = ((T * 30 + i * 150) % (w + 100)) - 50, by = h * (0.15 + 0.06 * i) + Math.sin(T * 3 + i) * 5; c.beginPath(); c.moveTo(bx - 12, by); c.quadraticCurveTo(bx - 6, by - 8 - Math.sin(T * 8 + i) * 4, bx, by); c.quadraticCurveTo(bx + 6, by - 8 + Math.sin(T * 8 + i) * 4, bx + 12, by); c.stroke(); }
  c.restore();
  c.save(); c.strokeStyle = '#ffe2a8'; c.lineWidth = 5; c.beginPath(); c.roundRect(x, y, w, h, 24); c.stroke(); c.restore();
}

// ---------------------------------------------------------------------------------------
// the loop (b5)
// ---------------------------------------------------------------------------------------
const LOOP = [[-6, 37], [-25, 15], [-35, -6], [-50, -35], [-68, -53], [-85, -45], [-120, -25], [-160, -10], [-200, -5], [-235, 10], [-240, -8], [-260, -15], [-300, -28], [-340, -38], [-365, -10], [-372, 15], [-366, 37]];
const loopRt = L.route('s3-loop', LOOP, 8);

const FRAMES = [
  { only: ['eurasia', 'africa'], dashed: true },
  { only: ['eurasia', 'africa', 'britain'], dashed: false, ghost: ['namerica', 'samerica'] },
  { only: ['eurasia', 'africa', 'britain', 'namerica', 'samerica'], dashed: false },
  { only: ['eurasia', 'africa', 'britain', 'namerica', 'samerica', 'australia', 'greenland', 'japan'], dashed: false },
];

function mapPanel(g, x, y, w, h, frame, T) {
  const c = g.ctx;
  c.save();
  c.translate(x, y);
  c.fillStyle = '#ecd8a8'; c.strokeStyle = '#6a4420'; c.lineWidth = 5;
  c.beginPath(); c.roundRect(0, 0, w, h, 14); c.fill(); c.stroke();
  c.save(); c.beginPath(); c.roundRect(8, 8, w - 16, h - 16, 10); c.clip();
  const mp = L.flatMapper({ x: 12, y: 16, w: w - 24, h: h - 32 }, { lon0: -170, lon1: 190, lat0: -62, lat1: 80 });
  c.fillStyle = '#b8c8b4'; c.fillRect(0, 0, w, h);
  const fr = FRAMES[Math.max(0, Math.min(3, frame))];
  if (fr.dashed) { c.setLineDash([10, 7]); }
  L.drawLand(c, mp, { only: fr.only, fill: fr.dashed ? '#e8d8a8' : '#ecdcaa', ink: '#5c3a18', lw: 2.2 });
  c.setLineDash([]);
  if (fr.ghost) { c.save(); c.setLineDash([8, 8]); c.globalAlpha = 0.6; L.drawLand(c, mp, { only: fr.ghost, fill: 'rgba(0,0,0,0)', ink: '#8a5a2a', lw: 2 }); c.restore(); }
  c.fillStyle = 'rgba(110,60,20,0.85)'; c.font = `700 ${Math.round(h * 0.14)}px ${SERIF}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  if (frame < 2) for (const [lo, la] of [[-110, 20], [-60, -20], [150, -30], [-130, -40]]) { const [qx, qy] = mp(lo, la); c.fillText('?', qx, qy); }
  if (frame === 2) for (const [lo, la] of [[150, -30]]) { const [qx, qy] = mp(lo, la); c.fillText('?', qx, qy); }
  c.restore();
  c.restore();
  void T;
}

// ---------------------------------------------------------------------------------------
// scene
// ---------------------------------------------------------------------------------------
export default {
  id: 'c10s03',
  images: { giraffe: 'c10/tribute_giraffe', victoria: 'c10/victoria_ship' },
  ambient: { name: 'wind', vol: 0.25 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: 20, hint: 'Xem la bàn quay về hướng bắc', hotspot: { x: 1300, y: 300 },
      sfx: [{ at: 0.4, name: 'sparkle', opts: { vol: 0.3 } }, { at: 1.0, name: 'water', opts: { dur: 3, vol: 0.2 } }, { at: 5.6, name: 'whoosh', opts: { vol: 0.3 } }, { at: 10.4, name: 'chime', opts: { vol: 0.4 } }, { at: 13.0, name: 'whoosh', opts: { vol: 0.35 } }] },
    { id: 'b2', duration: 22, hint: 'Xem hạm đội buồm đỏ ra khơi', hotspot: { x: 600, y: 830 },
      sfx: [{ at: 0.4, name: 'water', opts: { dur: 4, vol: 0.2 } }, { at: 1.0, name: 'whoosh', opts: { vol: 0.3 } }, { at: 5.6, name: 'chime', opts: { vol: 0.3 } }, { at: 14.4, name: 'chime', opts: { vol: 0.4, pitch: 1.4 } }, { at: 15.6, name: 'sparkle', opts: { vol: 0.35 } }] },
    { id: 'b3', duration: 21, hint: 'Xem ba con tàu đi về phía tây', hotspot: { x: 300, y: 650 },
      sfx: [{ at: 1.0, name: 'wind', opts: { dur: 3, vol: 0.25 } }, { at: 6.0, name: 'splash', opts: { vol: 0.3 } }, { at: 10.4, name: 'chirp', opts: { vol: 0.3 } }, { at: 11.0, name: 'splash', opts: { vol: 0.25 } }, { at: 13.2, name: 'chirp', opts: { vol: 0.25, pitch: 1.3 } }] },
    { id: 'b4', duration: 21, hint: 'Xem lối hẹp ra biển lớn', hotspot: { x: 1000, y: 450 },
      sfx: [{ at: 0.5, name: 'wind', opts: { dur: 3, vol: 0.25 } }, { at: 5.6, name: 'water', opts: { dur: 3, vol: 0.3 } }, { at: 11.5, name: 'chime', opts: { vol: 0.4 } }, { at: 16.0, name: 'wind', opts: { dur: 3, vol: 0.2 } }] },
    { id: 'b5', duration: DUR[4], hint: 'Xem tàu đi trọn vòng Trái Đất', hotspot: { x: 960, y: 920 },
      sfx: [{ at: 4.0, name: 'whoosh', opts: { vol: 0.3 } }, { at: 11.6, name: 'sparkle', opts: { vol: 0.45 } }, { at: 15.8, name: 'pop', opts: { vol: 0.3 } }, { at: 16.7, name: 'pop', opts: { vol: 0.3 } }, { at: 17.6, name: 'pop', opts: { vol: 0.3 } }, { at: 18.5, name: 'pop', opts: { vol: 0.3 } }] },
    { id: 'b6', duration: DUR[5], hint: 'Xem lại cả chương nhỏ', hotspot: { x: 1500, y: 140 }, recap: { title: 'Tóm tắt' }, sfx: L.recapSfx(5, DUR[5]) },
  ],

  render(g, b, t) {
    const ctx = g.ctx;
    const T = g.time;

    // ---------------- intro ----------------
    if (b < 0) {
      nightSea(g, T);
      L.caravel(g, 700 + 20 * Math.sin(T * 0.2), 646, 190, { t: T, sails: 2, sail: '#cdbf9e', hull: '#2a1810' });
      g.fx.glow(640, 640, 90, '#ffb347', 0.35);
      g.text.era('Vượt đại dương', g.p(t, 0.3, 1.5), { sub: 'năm 1405 đến 1522' });
      return;
    }

    // ---------------- b1: stars, compass, old map ----------------
    if (b === 0) {
      const push = 1 + 0.04 * g.p(t, 0, 12, 'linear');
      g.camera({ x: 960, y: 500, zoom: push }, () => {
        nightSea(g, T);
        L.caravel(g, 420 + 10 * Math.sin(T * 0.2), 668, 210, { t: T, sails: 2, sail: '#cdbf9e', hull: '#2a1810' });
        g.fx.glow(380, 666, 80, '#ffb347', 0.4);
        // star lines glow in
        const sl = g.p(t, CUE1[1], CUE1[1] + 1.4);
        if (sl > 0) {
          ctx.save(); ctx.strokeStyle = `rgba(255,236,170,${0.7 * sl})`; ctx.lineWidth = 2.4; ctx.setLineDash([6, 8]);
          for (const line of STAR_LINES) { ctx.beginPath(); line.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }); ctx.stroke(); }
          ctx.setLineDash([]); ctx.restore();
          for (const line of STAR_LINES) for (const [x, y] of line) g.fx.glow(x, y, 30 + 8 * Math.sin(T * 3 + x), '#fff0b0', 0.9 * sl);
        }
      });
      // sailor looking up (bottom-left)
      L.person(g, 160, 980, 340, { color: '#06080f', rim: 'rgba(160,190,255,0.6)', pose: 'point', pt: 0.5, hat: 'cap', t: T, dir: 1, alpha: g.p(t, CUE1[1] - 0.2, CUE1[1] + 0.8) });
      // compass
      const ck = g.p(t, 5.2, 6.4, 'inOutCubic');
      const shift = g.p(t, CUE1[3] - 0.2, CUE1[3] + 1.0, 'inOutCubic');
      const cx = lerp(1300, 520, 0) * 0 + lerp(lerp(1300, 960, ck), 560, shift), cy = lerp(lerp(560, 580, ck), 600, shift);
      const R = lerp(lerp(40, 230, ck), 160, shift);
      if (ck > 0.02) {
        g.fx.glow(cx, cy, R * 1.9, '#9fd8ff', 0.25 * ck);
        compassBowl(g, cx, cy, R, T, 6.0);
        g.text.label('kim luôn chỉ bắc – nam', cx + R * 1.3, cy, { size: 34, color: '#ffe2a8', alpha: g.p(t, CUE1[2], CUE1[2] + 0.8) * (1 - shift), box: true, align: 'left' });
      }
      scrollMap(g, 780, 250, 1000, 560, g.ease.inOutCubic(g.p(t, CUE1[3], CUE1[3] + 3.4, 'linear')), T);
      L.chip(g, 'nơi chưa biết thì vẽ dấu hỏi!', 1280, 190, { size: 32, alpha: g.p(t, CUE1[3] + 3.2, CUE1[3] + 4.2), border: '#ffe2a8' });
      g.text.era('Giữa biển khơi', g.p(t, 0.2, 1) * (1 - g.p(t, 3.4, 4.2)), { sub: 'không thấy bờ đâu cả' });
      return;
    }

    // ---------------- b2: Zheng He ----------------
    if (b === 1) {
      const dock = g.p(t, CUE2[3] - 0.5, CUE2[3] + 0.5, 'linear');
      const fleet = () => {
        daySea(g, T);
        // far rows of junks
        for (let i = 0; i < 9; i++) {
          const x = ((i * 240 + T * 9) % 2200) - 140;
          L.junk(g, x, 600 + (i % 3) * 3, 120, { t: T + i, masts: 3, alpha: 0.9 });
        }
        for (let i = 0; i < 5; i++) {
          const x = ((i * 460 + 120 + T * 12) % 2300) - 200;
          L.junk(g, x, 640 + (i % 2) * 6, 210, { t: T + i * 0.7, masts: 3 });
        }
        // the treasure ship (huge) + a small caravel for scale
        const big = g.p(t, 0.4, 1.6, 'outCubic');
        L.junk(g, lerp(-300, 560, big), 850, 640, { t: T, masts: 5, hull: '#3a2014' });
        const sm = g.p(t, CUE2[2], CUE2[2] + 1.2, 'outCubic');
        L.caravel(g, lerp(2300, 1500, sm), 860, 190, { t: T, sails: 2 });
        g.text.label('tàu châu báu', 560, 470, { size: 40, color: '#fff0c6', alpha: g.p(t, CUE2[2] + 0.3, CUE2[2] + 1.2) * (1 - dock), box: true });
        g.text.label('sách xưa kể: rất lớn', 560, 520, { size: 30, color: '#ffe2a8', alpha: g.p(t, CUE2[2] + 0.8, CUE2[2] + 1.6) * (1 - dock) });
        g.text.label('tàu của Cô-lôm-bô', 1500, 700, { size: 34, color: '#fff0c6', alpha: sm * (1 - dock), box: true });
        L.chip(g, 'Trịnh Hòa · 1405 – 1433 · bảy chuyến', 960, 150, { size: 36, alpha: g.p(t, 0.8, 1.8) * (1 - dock), border: '#ff9a7a' });
        routeInset(g, 1420, 190, 420, 330, g.p(t, CUE2[1], CUE2[1] + 2.8, 'inOutSine'), T);
        g.text.label('tới tận châu Phi', 1630, 570, { size: 30, color: '#ffe2a8', alpha: g.p(t, CUE2[1] + 2.4, CUE2[1] + 3.2), box: true });
      };
      const harbour = () => {
        // quay + gangplank + giraffe + painting
        daySea(g, T, { sunX: 400 });
        ctx.fillStyle = '#8a6a44'; ctx.fillRect(0, 760, 1920, 320);
        for (let x = 0; x < 1920; x += 120) { ctx.strokeStyle = 'rgba(40,24,10,0.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, 760); ctx.lineTo(x - 40, 1080); ctx.stroke(); }
        L.junk(g, 1500, 800, 760, { t: T, masts: 4, hull: '#3a2014' });
        ctx.save(); ctx.fillStyle = '#7a4e28'; ctx.strokeStyle = '#2e1a0a'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(980, 770); ctx.lineTo(1190, 735); ctx.lineTo(1200, 760); ctx.lineTo(990, 796); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
        const gt = g.p(t, CUE2[3], CUE2[3] + 7.5, 'linear');
        const gx = lerp(220, 1060, gt), gy = lerp(790, 774, g.p(gt, 0.72, 1, 'linear'));
        L.shadow(g, gx, gy + 4, 220, 0.4);
        giraffe(g, gx, gy, 380, g.stepped(T, 10) * 0.9, 1);
        // gentle golden glow around the head: "kỳ lân?"
        const hk = g.p(t, CUE2[3] + 1.4, CUE2[3] + 2.4);
        g.fx.glow(gx + 117, gy - 440, 130 * hk, '#ffe08a', 0.55);
        g.text.label('người ta tưởng đó là kỳ lân!', 760, 150, { size: 42, color: '#fff0c6', alpha: hk, box: true });
        L.frame(g, 'giraffe', 1600, 330, 330, g.p(t, CUE2[4], CUE2[4] + 1), { caption: 'Tranh vẽ hươu cao cổ, khoảng 600 năm trước', tilt: 0.03, maxH: 380, captionSize: 22 });
      };
      fleet();
      L.wipe(g, g.ease.inOutCubic(dock), harbour, { rim: '#ffd9a0' });
      g.text.era('Hạm đội châu báu', g.p(t, 0.2, 1) * (1 - g.p(t, 4.6, 5.4)), { sub: 'hàng trăm thuyền ra khơi' });
      return;
    }

    // ---------------- b3: Columbus ----------------
    if (b === 2) {
      const toBeach = g.p(t, CUE3[2] - 0.3, CUE3[2] + 0.7, 'linear');
      const chart = () => {
        ctx.drawImage(chartLayer(g, false), 0, 0);
        // continent rises
        const rise = g.p(t, CUE3[1] + 0.4, CUE3[1] + 3.2, 'outCubic');
        if (rise > 0) {
          ctx.save();
          ctx.beginPath(); ctx.rect(CHART.x, CHART.y, CHART.w, CHART.h); ctx.clip();
          ctx.globalAlpha *= rise;
          ctx.translate(0, (1 - rise) * 80);
          ctx.drawImage(chartLayer(g, true), 0, 0);
          ctx.restore();
        }
        // route + three ships
        const sp = g.p(t, 0.6, 7.6, 'inOutSine');
        const rt = L.route('s3-col', [[-6, 37], [-18, 31], [-34, 27], [-52, 25], [-68, 24.5], [-76, 24]].map(([lo, la]) => chartMp(lo, la)), 8);
        const head = L.strokeRoute(g, rt, sp, { color: '#ffd76a', width: 5, glow: '#ffe9a0', dash: [2, 12], flow: 12, t: T });
        // "Châu Á?" dotted line continues west (the dream)
        const dream = g.p(t, CUE3[0] + 2.0, CUE3[1] + 0.2);
        const dr = L.route('s3-dream', [[-76, 24], [-92, 25], [-104, 27]].map(([lo, la]) => chartMp(lo, la)), 6);
        L.strokeRoute(g, dr, dream * (1 - 0.0), { color: '#ffd76a', width: 4, dash: [2, 14], alpha: 0.8 * (1 - g.p(t, CUE3[1] + 1, CUE3[1] + 3)), flow: 12, t: T });
        L.caravel(g, head.x, head.y + 18, 70, { t: T, sails: 2, alpha: 1 });
        L.caravel(g, head.x - 50, head.y + 30, 54, { t: T + 0.5, sails: 1 });
        L.caravel(g, head.x - 92, head.y + 22, 50, { t: T + 1.1, sails: 1 });
        const [qx, qy] = chartMp(-96, 28);
        L.chip(g, 'châu Á?', qx, qy - 40, { size: 38, alpha: dream * (1 - g.p(t, CUE3[1] + 1.4, CUE3[1] + 2.4)), border: '#ffd76a', icon: '?' });
        const [bx, by] = chartMp(-76, 24);
        g.fx.glow(bx, by, 36 * g.p(t, 7.4, 8.4), '#ffe9a0', 0.9);
        g.text.label('đảo ở châu Mỹ', bx - 30, by + 90, { size: 34, color: '#fff0c6', alpha: g.p(t, CUE3[2] - 2.0, CUE3[2] - 1.0) * (1 - toBeach), box: true, line: { x: bx, y: by + 8 } });
        L.chip(g, 'năm 1492 · ba con tàu nhỏ', 960, 120, { size: 38, alpha: g.p(t, 0.2, 1.2) * (1 - toBeach), border: '#ffd76a' });
        const [spx, spy] = chartMp(-6, 37);
        g.text.label('Tây Ban Nha', spx - 30, spy - 80, { size: 30, color: '#fff0c6', alpha: g.p(t, 0.4, 1.2), box: true, line: { x: spx, y: spy - 6 } });
        const [ax, ay] = chartMp(-70, 52);
        void ax; void ay;
        const lab = g.p(t, CUE3[1] + 2.4, CUE3[1] + 3.4);
        const [nx, ny] = chartMp(-84, 40);
        g.text.label('một vùng đất lớn!', nx, ny, { size: 42, color: '#3a2410', alpha: lab * (1 - toBeach), shadow: false });
      };
      chart();
      L.wipe(g, g.ease.inOutCubic(toBeach), () => beach(g, t, T), { rim: '#ffe6a8' });
      if (toBeach > 0.5) {
        L.chip(g, 'người dân ở đây đã sống từ rất lâu', 960, 150, { size: 38, alpha: g.p(t, CUE3[2] + 0.8, CUE3[2] + 1.8), border: '#9fe08a' });
        L.chip(g, 'ông tưởng mình đã tới châu Á', 960, 220, { size: 32, alpha: g.p(t, CUE3[3], CUE3[3] + 0.8), border: '#ffe2a8' });
      }
      g.text.era('Cô-lôm-bô', g.p(t, 0.2, 1) * (1 - g.p(t, 4.6, 5.4)), { sub: 'đi về phía tây' });
      return;
    }

    // ---------------- b4: Magellan ----------------
    if (b === 3) {
      ctx.drawImage(magLayer(g), 0, 0);
      const sp = g.p(t, CUE4[0] + 1.2, 14.2, 'inOutSine');
      const head = L.strokeRoute(g, magRoute, sp, { color: '#ffd76a', width: 5, glow: '#ffe9a0', dash: [2, 12], flow: 14, t: T });
      // five ships leaving port (top right)
      const port = g.p(t, 0.3, 1.2);
      for (let i = 0; i < 5; i++) {
        const lag = i * 0.045;
        const hp = L.routeAt(magRoute, Math.max(0, sp - lag));
        L.caravel(g, i === 0 ? head.x : hp.x, (i === 0 ? head.y : hp.y) + 14, 64 - i * 2, { t: T + i * 0.6, sails: 1, alpha: port, dir: -1 });
      }
      L.chip(g, '5 chiếc tàu', 1480, 190, { size: 40, icon: '⛵', alpha: g.p(t, 0.4, 1.4) * (1 - g.p(t, 5, 6)), border: '#ffd76a' });
      L.chip(g, 'năm 1519', 330, 190, { size: 40, alpha: g.p(t, 0.2, 1.2), border: '#ffd76a' });
      // the strait close-up
      const sk = g.p(t, CUE4[1] - 0.2, CUE4[1] + 0.7) * (1 - g.p(t, CUE4[2] - 0.8, CUE4[2] - 0.1));
      if (sk > 0) {
        ctx.save(); ctx.globalAlpha *= sk;
        const k = (t - CUE4[1]) / 5.4;
        straitInset(g, 560, 170, 800, 480, T, Math.max(0, Math.min(0.999, k)));
        ctx.restore();
        g.text.label('lối hẹp giữa hai vách đá', 960, 700, { size: 38, color: '#fff0c6', alpha: sk * g.p(t, CUE4[1] + 0.6, CUE4[1] + 1.6), box: true });
      }
      // the calm ocean
      const gold = g.p(t, CUE4[2], CUE4[2] + 1.2);
      if (gold > 0) {
        g.fx.glow(820, 250, 520, '#ffd76a', 0.2 * gold);
        g.text.label('Thái Bình Dương', 820, 215, { size: 78, color: '#ffe08a', alpha: gold });
        g.text.label('= biển bình yên', 820, 290, { size: 46, color: '#fff0c6', alpha: g.p(t, CUE4[2] + 0.8, CUE4[2] + 1.8) });
        // calm: slow ripples
        ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2.4;
        for (let i = 0; i < 12; i++) { const rx = 260 + (i * 97) % 640, ry = 520 + ((i * 61) % 240); ctx.beginPath(); ctx.moveTo(rx - 40, ry); ctx.quadraticCurveTo(rx, ry - 6 + Math.sin(T + i) * 3, rx + 40, ry); ctx.stroke(); }
        ctx.restore();
      }
      // day counter + sailor
      const dk = g.p(t, CUE4[3], CUE4[3] + 0.9);
      if (dk > 0) {
        const day = Math.floor(g.p(t, CUE4[3] + 0.4, DUR[3] + 1, 'linear') * 100) + 1;
        L.chip(g, `ngày ${Math.min(100, day)}`, 1500, 300, { size: 54, icon: '📅', alpha: dk, border: '#ffe2a8' });
        L.chip(g, 'vẫn chưa thấy bờ…', 1500, 380, { size: 32, alpha: dk, border: '#8fd8ff' });
        ctx.save(); ctx.globalAlpha *= dk;
        ctx.fillStyle = '#0d2438'; ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(1240, 440, 520, 330, 22); ctx.fill(); ctx.stroke();
        ctx.save(); ctx.beginPath(); ctx.roundRect(1244, 444, 512, 322, 20); ctx.clip();
        const gg = ctx.createLinearGradient(0, 444, 0, 766); gg.addColorStop(0, '#3a6a9a'); gg.addColorStop(0.55, '#a8d0e8'); gg.addColorStop(0.56, '#2a6a90'); gg.addColorStop(1, '#10405c');
        ctx.fillStyle = gg; ctx.fillRect(1244, 444, 512, 322);
        ctx.fillStyle = '#4a2c18'; ctx.fillRect(1244, 720, 512, 46);
        const SS = g.stepped(T, 6);
        L.person(g, 1420, 722, 200, { color: '#10141c', rim: 'rgba(255,225,170,0.9)', pose: 'point', pt: 0.3 + 0.2 * Math.sin(SS), hat: 'cap', t: SS });
        L.person(g, 1600, 722, 190, { color: '#10141c', rim: 'rgba(255,225,170,0.9)', pose: 'hold', hat: 'wrap', dir: -1, t: SS });
        ctx.restore(); ctx.restore();
      }
      g.text.era('Ma-gien-lăng', g.p(t, 0.2, 1) * (1 - g.p(t, 4.6, 5.4)), { sub: 'năm 1519' });
      return;
    }

    // ---------------- b5: the loop around the world ----------------
    {
      const p = g.p(t, CUE5[0] + 0.6, CUE5[2] + 1.6, 'inOutSine');
      const head = L.routeAt(loopRt, p);
      const lon0 = lerp(head.x, head.x, 1), lat0 = 12 + 18 * Math.sin(p * Math.PI);
      const bg = ctx.createLinearGradient(0, 0, 0, 1080); bg.addColorStop(0, '#050a1c'); bg.addColorStop(1, '#0c1830');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, 1920, 1080);
      g.fx.starfield({ seed: 's3-gs', count: 260, t: T, drift: { x: -2, y: 0 }, twinkle: 0.8, depth: 0.3 });
      const GX = lerp(960, 600, g.p(t, CUE5[3] - 0.6, CUE5[3] + 0.6, 'inOutCubic')), GY = 520, GR = 330;
      const gl = L.globe(g, GX, GY, GR, lon0, lat0, {});
      // golden loop drawn on the sphere
      const ctxG = ctx;
      ctxG.save(); ctxG.beginPath(); ctxG.arc(GX, GY, GR, 0, TAU); ctxG.clip();
      const n = Math.floor(p * (loopRt.pts.length - 1));
      ctxG.lineCap = 'round'; ctxG.lineJoin = 'round';
      for (const [col, wd, a] of [['#ffcf6a', 14, 0.25], ['#ffe9a0', 5, 0.95]]) {
        ctxG.strokeStyle = col; ctxG.lineWidth = wd; ctxG.globalAlpha = a; ctxG.beginPath(); let on = false;
        for (let i = 0; i <= n; i++) { const q = gl.pt(loopRt.pts[i][0], loopRt.pts[i][1]); if (q.z > 0) { if (!on) { ctxG.moveTo(q.x, q.y); on = true; } else ctxG.lineTo(q.x, q.y); } else on = false; }
        ctxG.stroke();
      }
      ctxG.restore();
      const sh = gl.pt(head.x, head.y);
      if (sh.z > 0) { g.fx.glow(sh.x, sh.y, 40, '#fff0c0', 0.9); L.caravel(g, sh.x, sh.y + 10, 56, { t: T, sails: 1 }); }
      // the ring closes
      const ring = g.p(t, CUE5[2] + 1.6, CUE5[2] + 3.4);
      if (ring > 0) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(255,220,130,${0.8 * ring})`; ctx.lineWidth = 8 + 6 * Math.sin(T * 4);
        ctx.beginPath(); ctx.ellipse(GX, GY, GR * (1 + 0.06 * ring), GR * (0.3 + 0.1 * ring), -0.35, 0, TAU); ctx.stroke(); ctx.restore();
        g.fx.glow(GX, GY, GR * 1.6, '#ffd76a', 0.25 * ring);
        g.text.label('một vòng quanh Trái Đất!', GX, 140, { size: 52, color: '#ffe08a', alpha: ring });
      }
      L.chip(g, 'năm 1522 · tàu Victoria về tới Tây Ban Nha', 960, 960 - 120, { size: 32, alpha: g.p(t, CUE5[1] + 0.2, CUE5[1] + 1.2), border: '#ffd76a' });
      L.frame(g, 'victoria', 330, 690, 330, g.p(t, CUE5[1] + 2.4, CUE5[1] + 3.4) * (1 - g.p(t, CUE5[3] - 0.6, CUE5[3] + 0.2)), { caption: 'bản đồ cổ vẽ tàu Victoria', tilt: -0.04, maxH: 230, captionSize: 22 });
      // map panel morphs in four frames
      const mk = g.p(t, CUE5[3] - 0.2, CUE5[3] + 0.8);
      if (mk > 0) {
        const fr = Math.min(3, Math.floor(g.p(t, CUE5[3] + 0.6, CUE5[3] + 4.2, 'linear') * 4));
        ctx.save(); ctx.globalAlpha *= mk;
        mapPanel(g, 1000, 240, 820, 440, fr, T);
        ctx.restore();
        const flash = 1 - g.p((t - CUE5[3] - 0.6) % ((CUE5[3] + 4.2 - CUE5[3] - 0.6) / 4), 0, 0.25);
        if (t > CUE5[3] + 0.6 && fr < 3 || (fr === 3 && t < CUE5[3] + 5)) g.fx.flash(0.07 * flash, '#ffffff');
        g.text.label(['bản đồ cũ: còn nhiều chỗ trống', 'thêm một vùng đất lớn…', 'bản đồ đầy đủ hơn', 'vẽ lại bản đồ cả thế giới!'][fr], 1410, 740, { size: 34, color: '#fff0c6', alpha: mk, box: true });
      }
      g.text.era('Một vòng quanh thế giới', g.p(t, 0.2, 1) * (1 - g.p(t, 4.4, 5.2)), { sub: 'ba năm trên biển' });
    }
  },
};
