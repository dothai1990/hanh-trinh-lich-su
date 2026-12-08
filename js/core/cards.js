/**
 * js/core/cards.js — collectible cards ("Sổ sưu tập") data + progress (iteration-3 design §2).
 *
 * Role:      load content/cards/cards.json, answer "which cards does finishing this beat
 *            unlock", and remember collected cards.
 * Inputs:    content/cards/cards.json = {voice, rate, cards:[{id, chapter, name, nick, kind,
 *            visual:{type:'image', asset} | {type:'scene', scene, beat, t}, era, where, diet?,
 *            size?:{lengthM?, heightM?, massKg?, wingspanM?}, facts:[3], say?,
 *            unlock:{scene, beat}}]} — unlock.scene may be a main or an explore scene id,
 *            unlock.beat is a beat id ('b2').
 *            Test-only URL params: ?cardsfix=1 loads the engine fixture
 *            scenes/_demo/cards.json instead (progress key 'htls.cards.test');
 *            ?unlockall=1 shows every card as collected (memory only, never saved).
 * Outputs:   loadCards() -> {cards:[], error|null, url} (cached; never throws)
 *            cardById(list, id), unlocksFor(cards, sceneId, beatId) -> [card]
 *            collected() -> {cardId: {at}}, isCollected(id), collect(id, at) -> true if new
 *            cardAudioKey(id) -> 'card-<id>' (manifest key; mp3 assets/audio/cards/<id>.mp3)
 *            cardSpeech(card) -> text spoken by the Web Speech fallback
 * Invariants: progress localStorage 'htls.cards.v1' = {"<cardId>": {"at": "<sceneId>"}},
 *            every access in try/catch with an in-memory copy (works without storage,
 *            cards just do not persist). The card total is always cards.length (never
 *            hard-coded).
 * Failure:   missing/invalid cards.json -> empty book + error string (UI shows an empty
 *            book, check mode reports the error).
 */
import { fetchJSON } from './assets.js';

const params = (() => { try { return new URLSearchParams(location.search); } catch (_) { return new URLSearchParams(); } })();
export const FIXTURE = params.get('cardsfix') === '1';
const UNLOCK_ALL = params.get('unlockall') === '1';
export const CARDS_URL = FIXTURE ? 'scenes/_demo/cards.json' : 'content/cards/cards.json';
const KEY = FIXTURE ? 'htls.cards.test' : 'htls.cards.v1';

let cardsP = null;
export function loadCards() {
  if (!cardsP) {
    cardsP = fetchJSON(CARDS_URL).then(
      (d) => (d && Array.isArray(d.cards)
        ? { cards: d.cards.filter((c) => c && typeof c.id === 'string'), error: null, url: CARDS_URL, voice: d.voice }
        : { cards: [], error: `${CARDS_URL}: no "cards" array`, url: CARDS_URL }),
      (e) => ({ cards: [], error: e.message, url: CARDS_URL }));
  }
  return cardsP;
}

export const cardById = (cards, id) => (cards || []).find((c) => c.id === id) || null;

export const unlocksFor = (cards, sceneId, beatId) =>
  (cards || []).filter((c) => c.unlock && c.unlock.scene === sceneId && c.unlock.beat === beatId);

let mem = null;
export function collected() {
  if (!mem) {
    mem = {};
    try {
      const v = JSON.parse(window.localStorage.getItem(KEY) || '{}');
      if (v && typeof v === 'object' && !Array.isArray(v)) mem = v;
    } catch (_) { /* blocked or corrupt: start empty */ }
  }
  return mem;
}
export const isCollected = (id) => UNLOCK_ALL || !!collected()[id];

export function collect(id, at) {
  const c = collected();
  if (c[id]) return false;
  c[id] = { at: at || '' };
  try { window.localStorage.setItem(KEY, JSON.stringify(c)); } catch (_) { /* memory only */ }
  return !UNLOCK_ALL;
}

export const cardAudioKey = (id) => `card-${id}`;

export function cardSpeech(card) {
  if (card.say) return card.say;
  return [card.name + (card.nick ? `, ${card.nick}` : '') + '.', ...(card.facts || [])].join(' ');
}
