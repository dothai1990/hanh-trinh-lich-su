/**
 * js/ui/home.js — home screen (spec §4 "Screens: Home"; iteration-2 spec §1, review m15).
 *
 * Role:      animated cosmic background, title "Hành Trình Lịch Sử", subtitle, big
 *            "Bắt đầu" button (unlocks audio), horizontal timeline of the 11 chapters
 *            (locked ones greyed "Sắp ra mắt") with scroll affordances, and a footer with
 *            "📱 Mở trên máy tính bảng" (PC only, js/ui/tablet.js), "Chất lượng hình:
 *            Tự động / Cao / Tiết kiệm" (js/core/quality.js) and the credits link.
 *            Under the start button: "📖 Sổ sưu tập (n/N)" -> #/cards (iteration 3; N is the
 *            number of cards in cards.json, read at runtime, never hard-coded).
 *            A ⛶ full-screen button (top right) where the Fullscreen API exists.
 * Inputs:    mountHome(app, {panel?}) — app from main.js; panel 'tablet' (route #/tablet) opens
 *            the tablet panel at once; progress from store.js; CHAPTERS registry.
 * Outputs:   returns unmount() which stops the background animation and listeners.
 * Invariants: fits 1280×720, 1180×820 and 820×1180 without vertical overflow (m15).
 *            Timeline: ◀ ▶ buttons (≥ 48 px) + edge fades that appear only when there is
 *            more to scroll, mouse wheel maps to horizontal scroll, native swipe on touch.
 *            The background uses the same fx code as scenes (cover-fit 1920×1080 logical
 *            canvas) at DPR ≤ min(1.5, quality level), and pauses when the tab is hidden.
 * Failure:   if the background throws, it simply stops (the screen stays usable).
 */
import { h } from './dom.js';
import { CHAPTERS } from '../content/chapters.js';
import { isDone } from '../core/store.js';
import { makeG } from '../core/stage.js';
import { currentLevel, getMode, setMode, MODES, MODE_LABELS } from '../core/quality.js';
import { CAPS, toggleFullscreen } from '../core/compat.js';
import { isHostPC, openTabletPanel } from './tablet.js';
import { loadCards, isCollected } from '../core/cards.js';

function startBackground(canvas) {
  const bundle = { id: 'home', images: {}, metas: {}, layers: new Map() };
  const ctx = canvas.getContext('2d');
  const g = makeG(ctx, bundle, 1);
  let raf = 0, dead = false, offX = 0, offY = 0;
  const size = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5, currentLevel().maxDpr);
    const w = canvas.clientWidth || window.innerWidth, hh = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(hh * dpr);
    // cover-fit the logical 1920×1080 frame
    g.scale = Math.max(canvas.width / 1920, canvas.height / 1080);
    offX = (canvas.width - 1920 * g.scale) / 2; offY = (canvas.height - 1080 * g.scale) / 2;
  };
  size();
  window.addEventListener('resize', size);
  const t0 = performance.now();
  const frame = () => {
    if (dead) return;
    if (!document.hidden) {
      const t = (performance.now() - t0) / 1000;
      try {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = '#03040a';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.setTransform(g.scale, 0, 0, g.scale, offX, offY);
        const neb = g.fx.nebula('home', { w: 1024, h: 768, colors: ['#120b33', '#51207a', '#c2477a', '#ffb070'], density: 0.6 });
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.75;
        ctx.translate(960 + Math.sin(t * 0.05) * 40, 470);
        ctx.rotate(t * 0.006);
        ctx.drawImage(neb, -1100, -760, 2200, 1520);
        ctx.restore();
        g.fx.starfield({ seed: 'home', count: 650, t, drift: { x: -6, y: 1.5 }, twinkle: 0.6 });
        g.fx.glow(1460 + Math.sin(t * 0.1) * 20, 250, 320, '#ff9a4a', 0.35);
        g.fx.glow(1460 + Math.sin(t * 0.1) * 20, 250, 60, '#fff1d0', 0.8);
        g.fx.particles({ seed: 'home-dust', count: 90, t, origin: { x: 960, y: 560 }, originSpread: 900, speed: [4, 18], life: [6, 12], size: [1, 2.6], colors: ['#ffd59a', '#9fd8ff'], loop: true, shape: 'glow', fade: 'inout', alpha: 0.7 });
        ctx.setTransform(1, 0, 0, 1, 0, 0);
      } catch (e) {
        console.warn('home background stopped', e);
        dead = true;
        return;
      }
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return () => { dead = true; cancelAnimationFrame(raf); window.removeEventListener('resize', size); };
}

/** Wire ◀ ▶, edge fades and wheel→horizontal on a scrollable timeline. Returns cleanup. */
function timelineAffordances(shell, track) {
  const prev = shell.querySelector('.tl-prev'), next = shell.querySelector('.tl-next');
  const update = () => {
    const max = track.scrollWidth - track.clientWidth;
    const atStart = track.scrollLeft <= 2, atEnd = track.scrollLeft >= max - 2;
    shell.classList.toggle('can-left', !atStart && max > 2);
    shell.classList.toggle('can-right', !atEnd && max > 2);
    prev.disabled = atStart || max <= 2;
    next.disabled = atEnd || max <= 2;
  };
  const page = (dir) => track.scrollBy({ left: dir * Math.max(240, track.clientWidth * 0.8), behavior: 'smooth' });
  prev.addEventListener('click', () => page(-1));
  next.addEventListener('click', () => page(1));
  const onWheel = (e) => {
    if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; // real horizontal / zoom
    const max = track.scrollWidth - track.clientWidth;
    if (max <= 2) return;
    const d = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY;
    if ((d < 0 && track.scrollLeft <= 0) || (d > 0 && track.scrollLeft >= max)) return;
    e.preventDefault();
    track.scrollLeft += d;
  };
  track.addEventListener('wheel', onWheel, { passive: false });
  track.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  requestAnimationFrame(update);
  update();
  return () => window.removeEventListener('resize', update);
}

export async function mountHome(app, opts = {}) {
  document.title = 'Hành Trình Lịch Sử';
  const bg = h('canvas', { class: 'home-bg', 'aria-hidden': 'true' });
  const firstOpen = CHAPTERS.find((c) => c.enabled && c.scenes.some((s) => !isDone(s))) || CHAPTERS.find((c) => c.enabled);
  const start = h('button', {
    class: 'btn btn-start', type: 'button',
    onClick: () => { app.unlockAudio(); app.navigate(`#/c/${firstOpen.id}`); },
  }, h('span', { text: 'Bắt đầu' }), h('span', { class: 'btn-start-arrow', text: '▶' }));
  const bCards = h('a', { class: 'btn btn-cards', href: '#/cards', onClick: () => app.unlockAudio() }, '📖 Sổ sưu tập');
  loadCards().then(({ cards }) => {
    if (cards.length) bCards.textContent = `📖 Sổ sưu tập (${cards.filter((c) => isCollected(c.id)).length}/${cards.length})`;
  });

  const cards = CHAPTERS.map((c) => {
    const done = c.scenes.filter(isDone).length;
    const inner = [
      h('div', { class: 'cc-no', text: String(c.no) }),
      h('div', { class: 'cc-body' },
        h('div', { class: 'cc-era', text: c.era }),
        h('div', { class: 'cc-title', text: c.title }),
        c.enabled
          ? h('div', { class: 'cc-prog' }, h('span', { class: 'cc-bar' }, h('i', { style: { width: (100 * done / Math.max(1, c.scenes.length)) + '%' } })), h('span', { text: `${done}/${c.scenes.length} ⭐` }))
          : h('div', { class: 'cc-soon', text: 'Sắp ra mắt' })),
    ];
    return c.enabled
      ? h('a', { class: 'ch-card', href: `#/c/${c.id}`, onClick: () => app.unlockAudio(), 'data-ch': c.id }, inner)
      : h('div', { class: 'ch-card locked', 'aria-disabled': 'true', title: 'Sắp ra mắt', 'data-ch': c.id }, inner);
  });

  const track = h('div', { class: 'timeline', role: 'list' }, h('div', { class: 'timeline-line', 'aria-hidden': 'true' }), cards);
  const shell = h('div', { class: 'timeline-shell' },
    h('button', { class: 'tl-arrow tl-prev', type: 'button', 'aria-label': 'Chương trước' }, '◀'),
    track,
    h('button', { class: 'tl-arrow tl-next', type: 'button', 'aria-label': 'Chương sau' }, '▶'));

  // ---- footer: tablet panel (PC only), quality setting, credits -------------------
  let screen = null;
  const bTablet = isHostPC()
    ? h('button', { class: 'foot-btn foot-tablet', type: 'button', onClick: () => openTabletPanel(screen) }, '📱 Mở trên máy tính bảng')
    : null;
  const qLabel = () => `🎞️ Chất lượng hình: ${MODE_LABELS[getMode()]}`;
  const bQuality = h('button', {
    class: 'foot-btn foot-quality', type: 'button',
    title: 'Tự động: tự giảm khi máy chạy chậm · Cao: đẹp nhất · Tiết kiệm: nhẹ nhất cho máy tính bảng',
    onClick: () => {
      const i = MODES.indexOf(getMode());
      setMode(MODES[(i + 1) % MODES.length]);
      bQuality.textContent = qLabel();
    },
  }, qLabel());
  const bFull = CAPS.fullscreen
    ? h('button', { class: 'home-full', type: 'button', 'aria-label': 'Toàn màn hình', title: 'Toàn màn hình', onClick: () => toggleFullscreen(document.documentElement) }, '⛶')
    : null;

  screen = h('section', { class: 'screen home-screen' },
    bg,
    bFull,
    h('div', { class: 'home-content' },
      h('header', { class: 'hero' },
        h('div', { class: 'hero-kicker', text: 'Lịch sử lớn cho bạn nhỏ' }),
        h('h1', { text: 'Hành Trình Lịch Sử' }),
        h('p', { class: 'hero-sub', text: 'Từ Vụ Nổ Lớn đến hôm nay' }),
        h('div', { class: 'hero-actions' }, start, bCards)),
      h('div', { class: 'timeline-wrap' },
        h('div', { class: 'timeline-label', text: 'Dòng thời gian · 11 chương' }),
        shell),
      h('footer', { class: 'home-foot' },
        bTablet, bQuality,
        h('a', { class: 'foot-link', href: '#/credits', text: 'Nguồn ảnh & âm thanh' }))));
  app.root.appendChild(screen);
  const stopTl = timelineAffordances(shell, track);
  if (opts.panel === 'tablet' && bTablet) openTabletPanel(screen);
  const stop = startBackground(bg);
  return () => { stop(); stopTl(); };
}
