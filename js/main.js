/**
 * js/main.js — boot: picks the mode from the URL, runs the hash router (spec §3.9).
 *
 * Role:      entry module loaded by index.html.
 * Modes:     ?check=all|<id>[,<id>]     -> smoke check (js/core/check.js), audio disabled
 *            ?scene=<id>&beat=k&t=s&still=1[&ui=0][&subs=1][&targets=1][&reveal=1]
 *                                       -> render exactly one frame, no audio, then
 *                                          document.title = 'STILL READY'; targets=1 draws the
 *                                          explore targets of that beat (with ids), reveal=1
 *                                          lays the untouched reveal cover (iteration 3)
 *            any mode also takes &quality=high|medium|low (js/core/quality.js override)
 *            otherwise                  -> app with hash routes:
 *              #/ home · #/c/<chapterId> chapter · #/s/<sceneId>[?at=k] scene (also explore
 *              ids cXXsYYxN; at=k starts at the held end of beat k; engine fixtures #/s/_demo,
 *              #/s/_demo3d = 3D + recap fixture, #/s/_democ08 = people-style sample) · #/cards book ·
 *              #/cards/<cardId> card detail · #/credits
 *              #/tablet home with the "Mở trên máy tính bảng" panel open (PC only)
 * Outputs:   mounts one screen at a time into #app; app context passed to screens:
 *            { root, navigate(hash), unlockAudio(), settings, setSetting(k,v) }
 * Invariants: the previous screen's unmount() runs before the next mounts (stops loops,
 *            audio, narration). A route generation counter guards the async mount: a screen
 *            whose mount finishes after a newer navigation is unmounted at once (never
 *            current), and mountScene receives opts.stale() so it skips player.start().
 *            Unknown routes fall back to home.
 *            js/core/compat.js is imported first (roundRect polyfill, feature probes).
 *            Audio unlock (tablets): the first pointerdown/touchend/click/keydown anywhere
 *            unlocks WebAudio (sfx.unlock) and the shared narration <audio>
 *            (narrator.unlockNarration) inside the gesture; listeners stay until both work.
 * Failure:   a screen that throws while mounting shows a friendly Vietnamese error panel
 *            with a "Về trang chủ" link (and the message for debugging).
 */
import './core/compat.js';
import * as sfx from './core/sfx.js';
import { unlockNarration, narrationUnlocked } from './core/narrator.js';
import { runCheck } from './core/check.js';
import { getSettings, setSetting } from './core/store.js';
import { mountHome } from './ui/home.js';
import { mountChapter } from './ui/chapter.js';
import { mountScene } from './ui/scene.js';
import { mountCredits } from './ui/credits.js';
import { mountCardsBook, mountCardDetail } from './ui/cards.js';

const root = document.getElementById('app');
const params = new URLSearchParams(location.search);

const app = {
  root,
  settings: getSettings(),
  setSetting,
  navigate(hash) { if (location.hash !== hash) location.hash = hash; else route(); },
  unlockAudio() { sfx.unlock(); unlockNarration(); },
};

let current = null;

function parseRoute(hash) {
  const h = (hash || '').replace(/^#/, '');
  let m;
  if ((m = /^\/c\/(c\d\d)$/.exec(h))) return { name: 'chapter', id: m[1] };
  if ((m = /^\/s\/(c\d\ds\d\d(?:x\d+)?|_demo3d|_democ08|_demo(?:x\d+)?)(?:\?at=(-?\d+))?$/.exec(h))) {
    return { name: 'scene', id: m[1], at: m[2] != null ? parseInt(m[2], 10) : null };
  }
  if (h === '/cards') return { name: 'cards' };
  if ((m = /^\/cards\/([a-z0-9_-]+)$/i.exec(h))) return { name: 'card', id: m[1] };
  if (h === '/credits') return { name: 'credits' };
  if (h === '/tablet') return { name: 'home', panel: 'tablet' };
  return { name: 'home' };
}

function showError(e) {
  console.error(e);
  root.innerHTML = '';
  const box = document.createElement('div');
  box.className = 'screen fatal';
  box.innerHTML = '<div class="fatal-card"><h2>Ôi, có lỗi rồi!</h2><p>Màn hình này chưa mở được.</p><pre></pre><a class="btn btn-primary" href="#/">Về trang chủ</a></div>';
  box.querySelector('pre').textContent = String(e && e.message ? e.message : e);
  root.appendChild(box);
}

let routeGen = 0; // generation counter: a mount that finishes after a newer route() must be undone

async function route() {
  if (current) { try { current(); } catch (e) { console.warn('unmount failed', e); } current = null; }
  const gen = ++routeGen;
  const stale = () => gen !== routeGen;
  root.innerHTML = '';
  window.scrollTo(0, 0);
  const r = parseRoute(location.hash);
  try {
    let un;
    if (r.name === 'chapter') un = await mountChapter(app, r.id, { stale });
    else if (r.name === 'scene') un = await mountScene(app, r.id, { stale, at: r.at });
    else if (r.name === 'cards') un = await mountCardsBook(app, { stale });
    else if (r.name === 'card') un = await mountCardDetail(app, r.id, { stale });
    else if (r.name === 'credits') un = await mountCredits(app, { stale });
    else un = await mountHome(app, { stale, panel: r.panel });
    if (stale()) { try { if (typeof un === 'function') un(); } catch (e) { console.warn('stale unmount failed', e); } return; }
    current = un;
  } catch (e) {
    if (!stale()) showError(e);
    else console.warn('stale route failed', e);
  }
}

function boot() {
  if (params.has('check')) {
    sfx.setEnabled(false);
    document.body.classList.add('mode-check');
    runCheck(params.get('check') || 'all');
    return;
  }
  if (params.get('still') === '1' && params.get('scene')) {
    sfx.setEnabled(false);
    document.body.classList.add('mode-still');
    if (params.get('ui') === '0') document.body.classList.add('no-ui');
    mountScene(app, params.get('scene'), {
      still: {
        beat: parseInt(params.get('beat') ?? '-1', 10),
        t: parseFloat(params.get('t') ?? '1'),
        subs: params.get('subs') === '1',
        ui: params.get('ui') !== '0',
        targets: params.get('targets') === '1',
        reveal: params.get('reveal') === '1',
      },
    }).catch((e) => { showError(e); document.title = 'STILL ERROR'; });
    return;
  }
  window.addEventListener('hashchange', route);
  // unlock audio inside the first gestures anywhere (autoplay policy; iOS needs touchend/click)
  const EVTS = ['pointerdown', 'touchend', 'click', 'keydown'];
  const unlockOnce = () => {
    app.unlockAudio();
    if (sfx.isReady() && narrationUnlocked()) EVTS.forEach((n) => window.removeEventListener(n, unlockOnce, true));
  };
  EVTS.forEach((n) => window.addEventListener(n, unlockOnce, { capture: true, passive: true }));
  route();
}

boot();
