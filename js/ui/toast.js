/**
 * js/ui/toast.js — small celebratory toasts ("✨ Em nhận được thẻ mới: …", iteration-3 §2).
 *
 * Role:      show short messages at the top centre of the screen, one after another.
 * Inputs:    showToast(text, {ms=3600, href?, onShow?}) — href makes the toast a link
 *            (e.g. '#/cards/trex'); onShow fires when it becomes visible (play the chime).
 * Outputs:   DOM in a fixed .toast-stack under <body>; clearToasts() removes all
 *            (exported for tests/tools; the router does NOT call it, so a toast queued by the last beat of a scene
 *            may still show after the child has moved on, which is intended: the card is celebrated once).
 * Invariants: at most one toast visible; the queue is FIFO; tap/click on a toast closes it
 *            (and follows href when set). Never blocks the stage (pointer-events only on
 *            the toast itself).
 * Failure:   none (pure DOM).
 */
import { h } from './dom.js';

let stack = null, queue = [], showing = false, timer = 0;

function ensureStack() {
  if (!stack || !stack.isConnected) {
    stack = h('div', { class: 'toast-stack', 'aria-live': 'polite' });
    document.body.appendChild(stack);
  }
  return stack;
}

function pump() {
  if (showing || !queue.length) return;
  showing = true;
  const { text, ms = 3600, href, onShow } = queue.shift();
  const el = h(href ? 'a' : 'div', { class: 'toast', href: href || null, role: 'status' }, text);
  const close = () => {
    clearTimeout(timer);
    el.classList.add('out');
    setTimeout(() => { el.remove(); showing = false; pump(); }, 260);
  };
  el.addEventListener('click', () => { close(); });
  ensureStack().appendChild(el);
  try { onShow?.(); } catch (_) { /* */ }
  timer = setTimeout(close, ms);
}

export function showToast(text, opts = {}) {
  queue.push({ text, ...opts });
  pump();
}

export function clearToasts() {
  queue = [];
  clearTimeout(timer);
  if (stack) stack.innerHTML = '';
  showing = false;
}
