'use strict';
// Pai gow poker at Coco's, for up to six against the dealer: the cards and the joker, what beats what, how the dealer sets a hand, what a hand pays, what is shared online, and the pictures.
// Only game coins, which can't be bought or cashed in. The table's screen, the bets and who runs the table are under "pai gow poker" in game.js. The cards and chips are blackjack.js's, and what five cards are worth comes from poker.js.
const PaiGow = (() => {
const P5 = typeof Poker !== 'undefined' ? Poker : require('./poker.js');
// ---- all the numbers to change ----
const SEATS = 6, CHIPS = [1, 5, 10, 25, 50, 100], TOP = 500;      // TOP: the most on one hand
const BETS = 15, SET = 60, SHOW = 7;                              // seconds to bet and to set a hand when friends are waiting, and how long the end of a hand stays up
// a card is 1 to 52 as in blackjack.js: hearts, diamonds, spades, clubs, each ace to king. 53 is one lying face down, and 54 is the joker
const DOWN = 53, JOKER = 54, ACE = 14, high = c => c === JOKER ? ACE : P5.high(c), suit = c => Math.floor((c - 1) / 13);
function shuffle(roll) { const s = P5.shuffle(roll), i = roll ? roll(53) : crypto.getRandomValues(new Uint32Array(1))[0] % 53; s.splice(i, 0, JOKER); return s }      // 53 cards, shuffled new for every hand
const tidy = cards => [...cards].sort((a, b) => high(b) - high(a) || b - a);

// ---- what a hand is worth. A higher n wins ----
// Five cards. The joker is an ace, unless it makes a straight or a flush. Five aces beat everything
const memo = { k: '', v: null };
function five(cards) {
  if (!cards.includes(JOKER)) return P5.best(cards); const key = cards.join(); if (memo.k === key) return memo.v;
  const l = cards.filter(c => c !== JOKER), one = l.every(c => suit(c) === suit(l[0])), aces = l.filter(c => high(c) === ACE).length; let top = null;
  if (aces === 4) top = { kind: 9, vals: [ACE], n: (9 * 15 + ACE) * 15 ** 4 };
  else for (let r = 1; r < 14; r++) { let c = (one ? suit(l[0]) : 0) * 13 + r; if (l.includes(c)) { if (one) continue; c = [0, 1, 2, 3].map(s => s * 13 + r).find(c => !l.includes(c)); if (!c) continue } const h = P5.best([...l, c]); if ((r === 1 || [4, 5, 8].includes(h.kind)) && (!top || h.n > top.n)) top = h }
  memo.k = key; memo.v = top; return top;
}
// Two cards: a pair, or the higher card and then the other. n is on the same scale as five cards, so the two hands can be compared
const duo = cards => { const [a, b] = cards.map(high).sort((a, b) => b - a); return a === b ? { kind: 1, vals: [a], n: (15 + a) * 15 ** 4 } : { kind: 0, vals: [a, b], n: (a * 15 + b) * 15 ** 3 } };
const NAME = { 14: 'ace', 13: 'king', 12: 'queen', 11: 'jack' }, one = v => NAME[v] || String(v), big = s => s[0].toUpperCase() + s.slice(1);
const say5 = h => h.kind === 9 ? 'Five aces' : P5.say(h), say2 = h => h.kind ? `Pair of ${one(h.vals[0])}s` : `${big(one(h.vals[0]))} and ${one(h.vals[1])}`;

// ---- setting a hand: which two of the seven cards go in the small one. A set is 1 to 21, a place in this list, and 0 is not set yet ----
const SPLITS = []; for (let i = 0; i < 7; i++) for (let j = i + 1; j < 7; j++) SPLITS.push([i, j]);
const setOf = (i, j) => SPLITS.findIndex(([a, b]) => a === Math.min(i, j) && b === Math.max(i, j)) + 1;
const cut = (cards, set) => { const p = SPLITS[set - 1]; return { low: p.map(i => cards[i]), high: cards.filter((_, i) => !p.includes(i)) } };
const rate = (cards, set) => { const c = cut(cards, set); return { set, ...c, L: duo(c.low), H: five(c.high) } }, fair = r => r.H.n >= r.L.n;      // the five cards must be worth at least as much as the two
const legal = (cards, set) => set > 0 && set <= SPLITS.length && cards.length === 7 && fair(rate(cards, set));
// How the dealer and the computer players set a hand, and what "Set it for me" does. It's close to how casinos do it
function house(cards) {
  const all = SPLITS.map((_, i) => rate(cards, i + 1)).filter(fair), top = l => l.reduce((a, b) => !a || b.L.n > a.L.n || b.L.n === a.L.n && b.H.n > a.H.n ? b : a, null);
  const count = {}; for (const c of cards) count[high(c)] = (count[high(c)] || 0) + 1; const of = n => Object.keys(count).map(Number).filter(v => count[v] === n).sort((a, b) => b - a), s = of(1), pair = of(2), three = of(3), four = [...of(5), ...of(4)][0];
  const low = (a, b = a) => { const w = [a, b].sort((x, y) => y - x).join(), l = all.filter(r => r.low.map(high).sort((x, y) => y - x).join() === w); return l.length ? l.reduce((a, b) => b.H.n > a.H.n ? b : a) : null };
  const pick = () => {
    if (four) {
      if (three[0]) return low(three[0]); const p = pair[0]; if (count[four] === 5) return p === 13 ? low(13) : low(four);
      if (p) return low(p >= (four === ACE ? 7 : four > 10 ? 10 : 2) ? p : four);
      return four < 7 || four < 11 && s[0] === ACE ? low(s[0], s[1]) : low(four);
    }
    if (three[1]) return low(three[0]); if (three[0] && pair[0]) return pair[0] === 2 && s[0] === ACE && s[1] === 13 ? low(ACE, 13) : low(pair[0]); if (pair[2]) return low(pair[0]);
    const made = all.filter(r => [4, 5, 8].includes(r.H.kind));
    // two pair: apart, unless they're small and there's an ace for the small hand
    if (pair[1]) { const size = v => v === ACE ? 9 : v > 10 ? 2 : v > 6 ? 1 : 0; return s[0] === ACE && size(pair[0]) + size(pair[1]) < 3 ? top(made) || low(s[0], s[1]) : low(pair[1]) }
    if (made.length) return top(made); if (three[0]) return three[0] === ACE ? low(ACE, s[0]) : low(s[0], s[1]);
    return pair[0] ? low(s[0], s[1]) : low(s[1], s[2]);
  };
  return (pick() || top(all)).set;
}

// ---- a hand, run by whoever opened the table ----
// ph: 0 betting, 1 everyone sets their hand at the same time, 2 the results. step goes up whenever that changes
const seat = id => ({ id, bet: 0, set: 0, cards: [] }), table = (id, no = 1) => ({ no, ph: 0, step: 1, seats: [seat(id), null, null, null, null, null], dealer: [], dset: 0 });
function fresh(t) { t.no++; t.ph = 0; t.step++; t.dealer = []; t.dset = 0; t.seats = t.seats.map(s => s && seat(s.id)) }
const live = t => t.seats.filter(s => s?.bet), ready = t => live(t).every(s => s.set);
function deal(t, deck = shuffle()) { t.ph = 1; t.step++; for (const s of live(t)) { s.cards = tidy(deck.splice(-7)); s.set = 0 } t.dealer = tidy(deck.splice(-7)); t.dset = house(t.dealer) }
function finish(t) { for (const s of live(t)) if (!legal(s.cards, s.set)) s.set = house(s.cards); t.ph = 2; t.step++ }
// Both hands better than the dealer's win the bet, one of them gives it back, and none loses it. On an exact tie the dealer has the better hand. Nothing is taken off a win
function settle(s, t) {
  if (!legal(s.cards, s.set) || t.dealer.length !== 7 || !t.dset) return { k: 'push', low: false, high: false, back: s.bet, won: 0 };      // nothing to go by, so the bet goes back
  const a = rate(s.cards, s.set), d = rate(t.dealer, t.dset), low = a.L.n > d.L.n, hi = a.H.n > d.H.n, k = low && hi ? 'win' : low || hi ? 'push' : 'lose', back = { win: 2, push: 1, lose: 0 }[k] * s.bet; return { k, low, high: hi, back, won: back - s.bet };
}

// ---- online: whole numbers under j and one more letter or number, which the database rules already take ----
// j0: 1 runs the table, 2 sits at someone's. j1: whose table. The one running it shares the step (j2), the hand and its part (j3), who sits where (j4 to j9), their bets and how they set (ja to jf), their cards (jg to jl), and the dealer's only at the end (jm, jn).
// The others share the hand they've bet on (j2), the bet (j3), and how they've set which hand (j4). Players only play the dealer, so their cards needn't be secret, but the screen shows them face down until the end
const num = (v, a, b) => Number.isFinite(v) ? Math.min(b, Math.max(a, Math.floor(v))) : a, K = 'j', WHO = [...'456789'].map(c => K + c), HOW = [...'abcdef'].map(c => K + c), HELD = [...'ghijkl'].map(c => K + c), B = 55;
const pack7 = c => c.reduce((a, v) => a * B + v, 0), read7 = v => { const l = []; for (v = num(v, 0, B ** 7 - 1); v; v = Math.floor(v / B)) l.unshift(v % B); return l.length === 7 && new Set(l).size === 7 && l.every(c => c > 0 && c !== DOWN) ? l : [] };
function pack(t, room) { const o = { j0: 1, j1: room, j2: t.step, j3: t.no * 10 + t.ph, jm: t.ph === 2 ? pack7(t.dealer) : 0, jn: t.ph === 2 ? t.dset : 0 }; t.seats.forEach((s, i) => { o[WHO[i]] = s?.id || 0; o[HOW[i]] = s ? s.bet * 100 + s.set : 0; o[HELD[i]] = pack7(s?.cards || []) }); return o }
const guest = (room, ready, bet, hand, set) => ({ j0: 2, j1: room, j2: ready, j3: bet, j4: hand * 100 + set });
function read(g) {
  const ph = num(g.j0, 0, 2); if (!ph) return { ph }; const room = num(g.j1, 0, 1e15); if (ph === 2) { const v = num(g.j4, 0, 1e12); return { ph, room, no: num(g.j2, 0, 1e9), bet: num(g.j3, 0, TOP), hand: Math.floor(v / 100), set: Math.min(SPLITS.length, v % 100) } }
  const j3 = num(g.j3, 0, 1e12), p = Math.min(2, j3 % 10), seats = WHO.map((k, i) => { const id = num(g[k], 0, 1e15), v = num(g[HOW[i]], 0, 1e6); if (!id) return null; const cards = p ? read7(g[HELD[i]]) : [], bet = Math.min(TOP, Math.floor(v / 100)); return { id, bet: p && !cards.length ? 0 : bet, set: cards.length ? Math.min(SPLITS.length, v % 100) : 0, cards } });
  return { ph, room, t: { no: Math.floor(j3 / 10), ph: p, step: num(g.j2, 0, 1e9), seats, dealer: p === 2 ? read7(g.jm) : [], dset: p === 2 ? num(g.jn, 0, SPLITS.length) : 0 } };
}

// ---- the pictures: img/paigow.webp, made by paigow.py from Erick's Texas Hold'em table and dealer until there are sheets of its own. wide and tall are the table from above, side is for the room ----
const ART = {tall:[0, 0, 800, 801], wide:[0, 804, 1100, 650], joker:[0, 1457, 300, 353], rest:[303, 1457, 368, 309], blink:[674, 1457, 368, 309], reach:[0, 1813, 368, 309], invite:[371, 1813, 368, 309], cheer:[742, 1813, 368, 309], shrug:[0, 2125, 368, 309], side:[371, 2125, 560, 219]}, FOOT = 288, kept = new Map();
// one card, as Blackjack.card draws them, and the joker
function card(q, bj, im, c, x, y, w, dots = 1) {
  if (c !== JOKER) return Blackjack.card(q, bj, c, x, y, w, dots); const W = Math.max(8, Math.round(w * dots)), H = Math.round(W * 317 / 240); let k = kept.get(W);
  if (!k) { if (kept.size > 40) kept.clear(); k = document.createElement('canvas'); k.width = W; k.height = H; const p = k.getContext('2d'); p.imageSmoothingEnabled = true; p.imageSmoothingQuality = 'high'; Blackjack.pic(p, bj, 'card', 0, 0, W, H); const [, , a, b] = ART.joker, z = W * .86 / a; p.drawImage(im, ...ART.joker, (W - a * z) / 2, H * .955 - b * z, a * z, b * z); p.fillStyle = '#7a35c8'; p.textAlign = 'center'; p.font = `400 ${W * .36}px 'Jersey 20','Trebuchet MS',sans-serif`; p.fillText('JOKER', W / 2, H * .27); kept.set(W, k) }
  q.drawImage(k, x, y, w, w * H / W);
}
return { SEATS, CHIPS, TOP, BETS, SET, SHOW, DOWN, JOKER, SPLITS, ART, FOOT, high, suit, shuffle, tidy, five, duo, say5, say2, setOf, cut, rate, legal, house, seat, table, fresh, live, ready, deal, finish, settle, pack, guest, read, card };
})();
if (typeof module !== 'undefined') module.exports = PaiGow;
