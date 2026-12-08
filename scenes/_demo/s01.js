/**
 * scenes/_demo/s01.js — engine self-test scene (route #/s/_demo, not listed on home).
 *
 * Role:      visual test of the whole render API: every g.fx member (starfield, particles,
 *            glow, flash, shockwave, rays, nebula, fall, fog, vignette, grain, lensFlare),
 *            g.camera / g.shake / g.layer / g.text.*, and g.creature options (height/length,
 *            facing, t, alpha, silhouette, tint, breathe, bob, walk, tail, head, flap, blur)
 *            on the placeholder cut-out assets/img/_test/dino.png.
 * Inputs:    scene contract (spec §3.1). Beat texts live in beats[i].text because the demo
 *            has no narration JSON.
 * Outputs:   default export scene module.
 * Invariants: pure, deterministic render (no Math.random/Date); logical 1920×1080.
 *            Iteration 3: `explore` targets for the explore fixtures scenes/_demo/s01x1.js and
 *            s01x2.js (texts in scenes/_demo/explore.json; cards fixture scenes/_demo/cards.json,
 *            loaded with ?cardsfix=1).
 * Failure:   none expected; check mode `?check=_demo` must PASS.
 */

const GROUND = 860;

function cosmos(g, t, S, o = {}) {
  const { ctx } = g;
  const cam = g.drift(t, 'demo-cam', 0.03);
  g.camera({ x: cam.x, y: cam.y, zoom: cam.zoom * (o.zoom || 1) }, () => {
    const neb = g.fx.nebula('demo', { w: 1024, h: 768, colors: ['#0d0a2e', '#3b1d6e', '#b8417d', '#ffb37a'], density: 0.62 });
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.8;
    ctx.drawImage(neb, -140, -120, 2200, 1320);
    ctx.restore();
    g.fx.starfield({ seed: 'demo', count: 700, t, drift: { x: -8, y: 2 }, twinkle: 0.7, depth: 1 });
  });
}

function landscape(g, t, S, light) {
  const { ctx } = g;
  // sky: colour shifts with a slow wave (exercises g.mix + g.wave)
  const k = 0.5 + 0.5 * g.wave(g.time, 0.03);
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
  sky.addColorStop(0, g.mix('#2b3d5c', '#4a5f7e', k));
  sky.addColorStop(0.7, g.mix('#d9a35e', '#f0c27a', k));
  sky.addColorStop(1, '#f6d9a0');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, g.W, g.H);
  g.fx.glow(1500, 420, 520, '#ffcf7a', 0.55 * light);
  g.fx.glow(1500, 420, 90, '#fff6e0', 0.9 * light);
  // cached hills + ground (g.layer, built once from S.hills computed in init)
  const hills = g.layer('demo-hills', 1920, 1080, (c) => {
    for (const [i, row] of S.hills.entries()) {
      c.fillStyle = ['#7d6a8a', '#6b6a5c', '#5a5a40'][i];
      c.beginPath();
      c.moveTo(0, 1080);
      row.forEach(([x, y]) => c.lineTo(x, y));
      c.lineTo(1920, 1080);
      c.closePath();
      c.fill();
    }
    const gr = c.createLinearGradient(0, GROUND - 40, 0, 1080);
    gr.addColorStop(0, '#8a7a4a');
    gr.addColorStop(1, '#3d331d');
    c.fillStyle = gr;
    c.fillRect(0, GROUND - 10, 1920, 1080);
  });
  ctx.drawImage(hills, 0, 0);
}

export default {
  id: '_demo',
  title: 'Kiểm tra engine',
  era: 'Cảnh thử nghiệm',
  images: { dino: '_test/dino' },
  ambient: { name: 'hum', vol: 0.18 },
  style: { grain: true, vignette: true },
  // iteration-3 engine fixture: explore targets (scenes/_demo/explore.json lists _demox1/_demox2);
  // duplicate id + from/to windows on purpose (the c01/c05 parents use the same shapes)
  explore: [
    { id: '_demox1', from: -1, to: 0, at: { x: 1500, y: 300, r: 110 } },
    { id: '_demox1', from: 2, at: { x: 1540, y: 700, r: 130 } },
    { id: '_demox2', from: 3, at: { x: 420, y: 640, r: 110 } },
  ],
  beats: [
    { id: 'b1', duration: 7, hint: 'Bấm vào ngôi sao!', hotspot: { x: 960, y: 500 },
      text: 'Đây là cảnh kiểm tra của engine. Bầu trời sao, tinh vân và những tia sáng đều được vẽ bằng mã.',
      sfx: [{ at: 0.2, name: 'chime' }, { at: 1.6, name: 'sparkle', opts: { vol: 0.6 } }] },
    { id: 'b2', duration: 7, hint: 'Bấm để làm nổ tung!', hotspot: { x: 960, y: 500 },
      text: 'Bùm! Ánh chớp trắng, vòng sóng xung kích và hàng nghìn tia lửa bay ra. Màn hình rung lên.',
      sfx: [{ at: 0.1, name: 'whoosh' }, { at: 0.6, name: 'boom' }, { at: 1.2, name: 'rumble', opts: { dur: 3, vol: 0.5 } }] },
    { id: 'b3', duration: 8, hint: 'Bấm vào mặt đất!', hotspot: { x: 320, y: 820 },
      text: 'Một chú khủng long thử nghiệm bước đi trên đồng cỏ đầy bụi. Đuôi của nó vẫy theo từng bước chân.',
      sfx: [0.5, 1.3, 2.1, 2.9, 3.7, 4.5, 5.3].map((at, i) => ({ at, name: 'thud', opts: { size: i % 2 ? 'small' : 'big', vol: 0.7 } }))
        .concat([{ at: 2.4, name: 'screech', opts: { vol: 0.35 } }, { at: 6.2, name: 'chirp', opts: { vol: 0.5 } }]) },
    { id: 'b4', duration: 8, hint: 'Bấm vào đầu khủng long!', hotspot: { x: 1180, y: 560 },
      text: 'Chú khủng long ngẩng đầu gầm vang! Thẻ thông tin trượt vào để kể thêm một điều thú vị.',
      sfx: [{ at: 0.9, name: 'roar', opts: { size: 'big' } }, { at: 3.2, name: 'pop', opts: { vol: 0.5 } }] },
  ],

  init(S, g) {
    const r = g.rng('demo-hills');
    S.hills = [620, 700, 780].map((base, i) => {
      const pts = [];
      for (let x = 0; x <= 1920; x += 60) {
        pts.push([x, base + Math.sin(x / (260 - i * 40) + i) * (60 - i * 12) + (r() - 0.5) * 24]);
      }
      return pts;
    });
  },

  render(g, b, t, S) {
    const { ctx } = g;

    // ---------- intro & beat 1: cosmos, star with rays + lens flare ----------
    if (b <= 0) {
      cosmos(g, b < 0 ? t : t + 3, S, { zoom: b === 0 ? 1 + 0.05 * g.p(t, 0, 7) : 1 });
      const pulse = 0.75 + 0.25 * g.wave(g.time, 0.6);
      if (b < 0) {
        g.fx.glow(960, 500, 60 * pulse, '#ffe2b0', 0.9);
        g.fx.glow(960, 500, 14, '#ffffff', 1);
        g.text.era('Kiểm tra engine', g.p(t, 0.2, 1.4), { sub: 'Cảnh thử mọi hiệu ứng' });
        return;
      }
      const grow = g.p(t, 0, 2.5, 'outCubic');
      g.fx.rays(960, 500, { count: 16, length: 300 + 700 * grow, alpha: 0.35 * grow, t, color: '#ffd9a0', spread: 0.05 });
      g.fx.glow(960, 500, 120 + 200 * grow, '#ffb066', 0.6);
      g.fx.lensFlare(960, 500, 0.4 + 0.6 * grow);
      g.fx.particles({ seed: 'twinkle', count: 120, t, origin: { x: 960, y: 500 }, originSpread: 260, speed: [5, 25], life: [2, 4], size: [1, 3], colors: ['#ffe9c0', '#9fd8ff'], loop: true, shape: 'glow', fade: 'inout' });
      g.text.label('Ngôi sao thử nghiệm', 960, 300, { size: 44, alpha: g.p(t, 1, 2), color: '#ffe9c0', line: { x: 960, y: 450 } });
      g.text.era('Nhịp 1 · Bầu trời', g.p(t, 0, 1));
      return;
    }

    // ---------- beat 2: flash -> shockwave -> sparks -> shake ----------
    if (b === 1) {
      const T = 0.6;
      const sh = g.shake(t, T, 0.6, 18, 'demo-boom');
      g.camera({ x: 960 - sh.x, y: 540 - sh.y }, () => {
        cosmos(g, t + 10, S);
        const k = g.p(t, T, T + 0.4, 'outExpo');
        g.fx.glow(960, 500, 120 + 900 * k, '#ffcf8a', t < T ? 0.5 : 0.9 * (1 - g.p(t, T + 0.4, 5)));
        g.fx.shockwave(960, 500, g.p(t, T, T + 2.2, 'linear'), 1400, '#ffe6c0', 50);
        g.fx.shockwave(960, 500, g.p(t, T + 0.25, T + 3, 'linear'), 1100, '#7fd7ff', 30);
        g.fx.particles({ seed: 'burst', count: 700, t: t - T, origin: { x: 960, y: 500 }, speed: [200, 1100], life: [1.2, 3.5], size: [1.5, 4], colors: ['#fff3d6', '#ffb347', '#ff6a3d', '#7fd7ff'], drag: 0.9, gravity: 40, shape: 'spark' });
        g.fx.particles({ seed: 'debris', count: 160, t: t - T, origin: { x: 960, y: 500 }, speed: [30, 160], life: [4, 7], size: [2, 5], colors: ['#ffcf8a', '#ff8a5c'], loop: true, emitOver: 4, shape: 'glow', fade: 'inout', alpha: 0.7 });
      });
      g.fx.flash(1 - g.p(t, T, T + 0.5, 'outQuad'), '#ffffff');
      g.text.era('Nhịp 2 · Bùng nổ', g.p(t, 2, 3));
      return;
    }

    // ---------- beats 3-4: landscape with puppets ----------
    const light = 1;
    const roarT = b === 3 ? t : -1;
    const sh = b === 3 ? g.shake(t, 0.9, 0.6, 16, 'demo-roar') : { x: 0, y: 0 };
    g.camera({ x: 960 - sh.x, y: 540 - sh.y, zoom: b === 3 ? 1 + 0.04 * g.p(t, 0.5, 2) : 1 }, () => {
      landscape(g, t, S, light);
      // far silhouette on the ridge (silhouette = 1) and a hazy, blurred tinted one
      g.creature('dino', { x: 420, y: 690, length: 220, t: g.time, silhouette: 1, tail: { amp: 0.04, hz: 0.4 }, breathe: 0.01 });
      g.creature('dino', { x: 1540, y: 742, length: 380, facing: 'left', t: g.time, tint: '#a9b8d0', alpha: 0.75, blur: 3, tail: { amp: 0.05, hz: 0.5 } });
      // flyer (flap + bob) crossing the sky
      const fx = g.lerp(-200, 2100, ((g.time * 0.06) % 1));
      g.creature('dino', { x: fx, y: 260, length: 170, t: g.time, tint: '#5a4a6a', flap: { hz: 1.6 }, bob: { amp: 14, hz: 0.4 }, silhouette: 0.6 });
      g.fx.fog(0.28, '#e8c890', { from: 0.45 });

      // hero dino: walks in during beat 3 (stop-motion stepped), roars in beat 4
      const ts = g.stepped(b === 2 ? t : t + 8, 12);
      const walkP = b === 2 ? g.p(t, 0, 6, 'linear') : 1;
      const walking = b === 2 && t < 6;
      const lift = b === 3 ? g.p(t, 0.7, 1.1, 'outBack') * (1 - g.p(t, 2.6, 3.4)) : 0;
      const pose = g.creature('dino', {
        x: g.lerp(-260, 860, walkP), y: GROUND + 6, length: 720, t: ts,
        walk: walking ? { hz: 1.25, amp: 10 } : null,
        tail: { amp: walking ? 0.08 : 0.035, hz: walking ? 1.25 : 0.4 },
        head: b === 3 ? { lift, shake: lift > 0.5 ? 0.6 : 0, hz: 9 } : { lift: 0.04 * (1 + g.wave(g.time, 0.3)) },
      });
      // dust puffs at the feet while walking
      if (b === 2) {
        g.fx.particles({ seed: 'dust-puffs', count: 90, t, origin: { x: g.lerp(-260, 860, walkP), y: GROUND }, originSpread: 120, speed: [10, 60], angle: [Math.PI * 1.05, Math.PI * 1.95], life: [0.8, 1.6], size: [5, 14], colors: ['rgba(210,180,130,0.6)'], blend: 'source-over', loop: true, emitOver: 0.8, alpha: walking ? 0.8 : 0 });
      }
      // roar breath at the mouth (uses the pose report)
      if (roarT > 0.9) {
        g.fx.particles({ seed: 'breath', count: 120, t: roarT - 0.9, origin: pose.mouth, speed: [120, 380], angle: [-0.7, 0.1], life: [0.6, 1.4], size: [3, 9], colors: ['rgba(255,240,220,0.5)', 'rgba(230,220,200,0.4)'], blend: 'source-over', emitOver: 1.4, drag: 1.5 });
      }
    });
    g.fx.fall({ seed: 'demo-dust', count: 160, t: g.time, kind: 'dust', wind: 18, alpha: 0.8 });
    g.fx.fall({ seed: 'demo-ash', count: 40, t: g.time, kind: 'ash', wind: 30, alpha: 0.5 });

    if (b === 2) {
      g.fx.flash(1 - g.p(t, 0, 0.8), '#ffffff');
      g.text.era('Nhịp 3 · Khủng long', g.p(t, 0.5, 1.5), { sub: 'Đi bộ · vẫy đuôi · bụi bay' });
      g.text.label('Bóng đen (silhouette)', 420, 560, { size: 30, alpha: g.p(t, 2, 3), box: true });
      g.text.label('Mờ + nhuộm màu', 1540, 600, { size: 30, alpha: g.p(t, 2.5, 3.5), box: true });
    } else {
      g.text.era('Nhịp 4 · Tiếng gầm', g.p(t, 0, 1));
      g.text.factCard('Em có biết không?', [
        'Khủng long thử nghiệm này dài 6 m.',
        'Nó được vẽ bằng Pillow, chỉ để kiểm tra engine.',
        'Đuôi và đầu cong nhờ cắt ảnh thành nhiều dải nhỏ.',
      ], g.p(t, 3.2, 4.4, 'linear'), { icon: '★' });
      g.fx.vignette(0.5 * g.p(t, 0.9, 1.3) * (1 - g.p(t, 2.5, 3.5)));
      g.fx.grain(g.time, 0.03);
    }
  },
};
