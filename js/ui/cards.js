/**
 * js/ui/cards.js — "Sổ sưu tập": the cards book (#/cards) and one card (#/cards/<id>)
 *                  (iteration-3 design §2).
 *
 * Role:      book = grid grouped by chapter; collected cards in colour (visual thumbnail,
 *            name, nick), locked ones as dark silhouettes with "?" and "Tìm ở: <scene>".
 *            Detail = big live visual (g.creature idle breathe, or the scene frame), name +
 *            nick, era / where / diet / mass chips, auto size comparison (1,2 m child, bus
 *            when lengthM > 6, wingspan bar), 3 facts, 🔊 read-aloud, "🎬 Xem cảnh", ◀ ▶ /
 *            swipe / arrow keys between cards, Esc back to the book. "Xem cảnh" opens the
 *            unlock scene held at the beat before the unlock beat (#/s/<id>?at=k).
 * Inputs:    mountCardsBook(app, {stale}), mountCardDetail(app, cardId, {stale})
 *            data from js/core/cards.js (loadCards, isCollected), scene titles via
 *            loader.sceneInfo, visuals via js/ui/cardart.js.
 *            Read-aloud: manifest key 'card-<id>' (assets/audio/narration/manifest.json; the
 *            mp3 lives in assets/audio/cards/<id>.mp3), Web Speech / timer fallback through
 *            the shared Narrator.
 * Outputs:   each mount returns unmount() (stops loops, narration, listeners, frees layers).
 * Invariants: thumbnails render one at a time and free baked scene layers afterwards; the
 *            card total is cards.length; every control is >= 48 px; a locked card's detail
 *            hides name/facts (shows "???" and where to find it).
 * Failure:   missing cards.json -> friendly empty book ("Sổ sưu tập đang được chuẩn bị");
 *            unknown card id -> message + back link; visual errors draw a "?" placeholder.
 */
import { h } from './dom.js';
import { CHAPTERS, chapterById } from '../content/chapters.js';
import { loadCards, cardById, isCollected, cardAudioKey, cardSpeech } from '../core/cards.js';
import { sceneInfo, loadManifest } from '../core/loader.js';
import { Narrator } from '../core/narrator.js';
import { setReturn } from '../core/explore.js';
import { prepareVisual, drawVisual, freeVisual, drawSize, fmtMass } from './cardart.js';

const groupTitle = (ch) => {
  const c = chapterById(ch);
  return c ? `Chương ${c.no} · ${c.title}` : ch === '_demo' ? 'Kiểm tra engine' : ch;
};
const order = (ch) => { const i = CHAPTERS.findIndex((c) => c.id === ch); return i < 0 ? 99 : i; };

async function whereText(card) {
  const sc = card.unlock?.scene;
  if (!sc) return '';
  const info = await sceneInfo(sc).catch(() => null);
  return info?.title || sc;
}

function sceneHash(card) {
  const u = card.unlock || {};
  if (!u.scene) return null;
  // start at the held end of the beat before the unlock beat, so the next tap plays it
  const m = /^b(\d+)$/.exec(String(u.beat || ''));
  const n = m ? parseInt(m[1], 10) : 0;
  return n >= 2 ? `#/s/${u.scene}?at=${n - 2}` : `#/s/${u.scene}`;
}

export async function mountCardsBook(app, opts = {}) {
  document.title = 'Sổ sưu tập — Hành Trình Lịch Sử';
  const { cards, error } = await loadCards();
  if (opts.stale?.()) return () => {};
  const n = cards.filter((c) => isCollected(c.id)).length;
  const head = h('header', { class: 'ch-head' },
    h('a', { class: 'btn btn-back', href: '#/', text: '← Trang chủ' }),
    h('div', { class: 'ch-titles' },
      h('div', { class: 'ch-kicker', text: cards.length ? `Em đã có ${n}/${cards.length} thẻ` : 'Sổ sưu tập' }),
      h('h1', { text: '📖 Sổ sưu tập' })));
  const screen = h('section', { class: 'screen cards-screen' }, head);
  app.root.appendChild(screen);
  if (!cards.length) {
    screen.appendChild(h('p', { class: 'ch-empty', text: 'Sổ sưu tập đang được chuẩn bị. Em xem phim để nhận thẻ nhé!' }));
    if (error) console.warn('[cards]', error);
    return () => {};
  }
  const groups = [...new Set(cards.map((c) => c.chapter))].sort((a, b) => order(a) - order(b));
  const tiles = [];
  for (const ch of groups) {
    const list = cards.filter((c) => c.chapter === ch);
    const have = list.filter((c) => isCollected(c.id)).length;
    const grid = h('div', { class: 'cd-grid' });
    screen.append(h('h2', { class: 'cd-group' }, groupTitle(ch), h('span', { class: 'cd-count', text: ` ${have}/${list.length}` })), grid);
    for (const c of list) {
      const got = isCollected(c.id);
      const cv = h('canvas', { class: 'cd-thumb', width: 384, height: 216 });
      const where = h('div', { class: 'cd-where' });
      const tile = h('a', { class: 'cd-tile ' + (got ? 'got' : 'locked'), href: `#/cards/${c.id}`, onClick: () => app.unlockAudio() },
        h('div', { class: 'cd-media' }, cv, got ? null : h('div', { class: 'cd-q', text: '?' })),
        h('div', { class: 'cd-body' },
          h('div', { class: 'cd-name', text: got ? c.name : '???' }),
          got ? h('div', { class: 'cd-nick', text: c.nick || '' }) : where));
      grid.appendChild(tile);
      tiles.push({ c, cv, got, where });
    }
  }
  let dead = false;
  (async () => {
    for (const tl of tiles) {
      if (dead) return;
      if (!tl.got) whereText(tl.c).then((w) => { if (w) tl.where.textContent = `Tìm ở: ${w}`; });
      // locked scene cards stay a mystery: no frame is rendered for them
      if (!tl.got && tl.c.visual?.type === 'scene') { tl.cv.classList.add('blank'); continue; }
      try {
        const vis = await prepareVisual(tl.c);
        if (dead) return;
        drawVisual(tl.cv, vis, { t: 0.5, silhouette: !tl.got, chapter: tl.c.chapter });
        freeVisual(vis);
      } catch (e) { console.warn('card thumb', tl.c.id, e); }
      await new Promise((r) => setTimeout(r, 0));
    }
  })();
  return () => { dead = true; };
}

export async function mountCardDetail(app, cardId, opts = {}) {
  const { cards } = await loadCards();
  if (opts.stale?.()) return () => {};
  const card = cardById(cards, cardId);
  const back = h('a', { class: 'btn btn-back', href: '#/cards', text: '← Sổ sưu tập' });
  if (!card) {
    app.root.appendChild(h('section', { class: 'screen cards-screen' },
      h('header', { class: 'ch-head' }, back, h('h1', { text: 'Không tìm thấy thẻ này' })),
      h('p', { class: 'ch-empty', text: 'Em quay lại Sổ sưu tập nhé!' })));
    return () => {};
  }
  const got = isCollected(card.id);
  document.title = `${got ? card.name : 'Thẻ bí mật'} — Sổ sưu tập`;
  const i = cards.indexOf(card);
  const prevC = cards[(i - 1 + cards.length) % cards.length], nextC = cards[(i + 1) % cards.length];
  const go = (c) => app.navigate(`#/cards/${c.id}`);

  const visCv = h('canvas', { class: 'cd-visual', width: 960, height: 540 });
  const sizeCv = h('canvas', { class: 'cd-size', width: 1200, height: 450 });
  const where = h('span');
  const sh = sceneHash(card);
  const narrator = new Narrator({});
  let speaking = false;
  const bListen = h('button', { class: 'btn cd-listen', type: 'button', onClick: () => listen() }, '🔊 Nghe');
  const bScene = sh ? h('a', { class: 'btn', href: sh, onClick: () => { app.unlockAudio(); setReturn(null); } }, '🎬 Xem cảnh') : null; // setReturn(null): no stale return path from an earlier visit (review m21)
  const chips = got ? [
    card.era ? h('span', { class: 'cd-chip' }, '🕰️ ', card.era) : null,
    card.where ? h('span', { class: 'cd-chip' }, '🌍 ', card.where) : null,
    card.diet ? h('span', { class: 'cd-chip' }, '🍽️ ', card.diet) : null,
    card.size?.massKg ? h('span', { class: 'cd-chip' }, '⚖️ Nặng khoảng ', fmtMass(card.size.massKg)) : null,
  ] : [];
  const info = h('div', { class: 'cd-info' },
    h('div', { class: 'cd-kicker', text: groupTitle(card.chapter) }),
    h('h1', { class: 'cd-title', text: got ? card.name : '???' }),
    got && card.nick ? h('div', { class: 'cd-nick big', text: card.nick }) : null,
    got ? h('div', { class: 'cd-chips' }, chips) : h('p', { class: 'cd-lockmsg' }, 'Thẻ này còn bí mật! ', where),
    got && Array.isArray(card.facts) ? h('ul', { class: 'cd-facts' }, card.facts.map((f) => h('li', { text: f }))) : null,
    h('div', { class: 'cd-actions' }, got ? bListen : null, bScene));
  const sizeWrap = h('div', { class: 'cd-sizewrap hidden' }, h('div', { class: 'cd-sizelabel', text: '📏 To cỡ nào?' }), sizeCv);
  const nav = h('div', { class: 'cd-nav' },
    h('button', { class: 'cd-arrow', type: 'button', 'aria-label': 'Thẻ trước', onClick: () => go(prevC) }, '◀'),
    h('span', { class: 'cd-pos', text: `${i + 1}/${cards.length}` }),
    h('button', { class: 'cd-arrow', type: 'button', 'aria-label': 'Thẻ sau', onClick: () => go(nextC) }, '▶'));
  const screen = h('section', { class: 'screen cards-screen card-detail' + (got ? '' : ' locked') },
    h('header', { class: 'ch-head cd-head' }, back, nav),
    h('div', { class: 'cd-main' },
      h('div', { class: 'cd-left' }, h('div', { class: 'cd-frame' }, visCv, got ? null : h('div', { class: 'cd-q big', text: '?' })), got ? sizeWrap : null),
      info));
  app.root.appendChild(screen);
  if (!got) whereText(card).then((w) => { where.textContent = w ? `Tìm ở: ${w}` : ''; });

  let dead = false, raf = 0, vis = null;
  const t0 = performance.now();
  const stopSpeech = () => { narrator.stop(); speaking = false; bListen.textContent = '🔊 Nghe'; };
  async function listen() {
    app.unlockAudio();
    if (speaking) { stopSpeech(); return; }
    const manifest = await loadManifest();
    const key = cardAudioKey(card.id);
    const e = manifest[key];
    const m = {};
    if (e && e.file) {
      const base = e.file.split('/').pop();
      m[key] = { ...e, file: e.file.startsWith('assets/') ? e.file : `assets/audio/cards/${base}` };
    }
    narrator.setManifest(m);
    speaking = true;
    bListen.textContent = '⏹ Dừng';
    const text = cardSpeech(card);
    narrator.speak({ key, text, say: text }, { onEnd: () => { if (!dead) { speaking = false; bListen.textContent = '🔊 Nghe'; } } });
  }

  // swipe + keys
  let sx = null, sy = null;
  const onDown = (e) => { if (e.target.closest('button, a')) return; sx = e.clientX; sy = e.clientY; };
  const onUp = (e) => {
    if (sx == null) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    sx = null;
    if (Math.abs(dx) > 70 && Math.abs(dy) < 80) go(dx < 0 ? nextC : prevC);
  };
  screen.addEventListener('pointerdown', onDown);
  screen.addEventListener('pointerup', onUp);
  const onKey = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'ArrowRight') go(nextC);
    else if (e.key === 'ArrowLeft') go(prevC);
    else if (e.key === 'Escape') app.navigate('#/cards');
    else return;
    e.preventDefault();
  };
  window.addEventListener('keydown', onKey);

  (async () => {
    vis = await prepareVisual(card);
    if (dead) { freeVisual(vis); return; }
    if (got && drawSize(sizeCv, card, vis)) sizeWrap.classList.remove('hidden');
    if (!got && card.visual?.type === 'scene') { visCv.classList.add('blank'); return; }
    const loop = () => {
      if (dead) return;
      if (!document.hidden) drawVisual(visCv, vis, { t: (performance.now() - t0) / 1000, silhouette: !got, chapter: card.chapter });
      raf = requestAnimationFrame(loop);
    };
    loop();
  })();

  return () => {
    dead = true;
    cancelAnimationFrame(raf);
    stopSpeech();
    window.removeEventListener('keydown', onKey);
    freeVisual(vis);
  };
}
