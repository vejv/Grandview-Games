'use strict';
// Blackjack at Coco's, for up to four against the dealer: the cards, the rules, what a hand pays, the computer players, what is shared online, and the pictures of the cards and chips.
// Only game coins, which can't be bought or cashed in. The table's screen, the bets and who runs the table are under "blackjack" in game.js.
const Blackjack = (() => {
// ---- all the numbers to change ----
const DECKS = 6, SEATS = 4, CHIPS = [1, 5, 10, 25, 50, 100], TOP = 500, STAND = 17, MOST = 9;      // STAND: the dealer stops there, as in a real casino (Erick's ask, 2026-12-26). If it changes, book() below and the odds text in game.js should too. MOST: a hand stops at this many cards. BETS, TURN and SURE are seconds to bet, to play and to answer, when others are waiting. SHOW: how long the end of a hand stays up
const BETS = 15, TURN = 25, SURE = 12, SHOW = 3.5;
// a card is 1 to 52: hearts, diamonds, spades, clubs, each ace to king. 53 is one lying face down
const SUITS = ['heart', 'diamond', 'spade', 'club'], RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], DOWN = 53, rank = c => (c - 1) % 13, suit = c => Math.floor((c - 1) / 13), worth = c => c === DOWN ? 0 : rank(c) ? Math.min(10, rank(c) + 1) : 11;
function chance(n) { const b = new Uint32Array(1), top = 2 ** 32 - 2 ** 32 % n; do crypto.getRandomValues(b); while (b[0] >= top); return b[0] % n }      // every number equally likely
// six decks, shuffled new for every hand, so nothing about a hand depends on the ones before it, on the bets, or on who is playing
function shuffle(roll = chance) { const s = []; for (let d = 0; d < DECKS; d++) for (let c = 1; c <= 52; c++) s.push(c); for (let i = s.length - 1; i > 0; i--) { const j = roll(i + 1); [s[i], s[j]] = [s[j], s[i]] } return s }
// what a hand is worth. soft: an ace still counts as 11
function total(cards) { let n = 0, a = 0; for (const c of cards) { n += worth(c); if (worth(c) === 11) a++ } while (n > 21 && a) { n -= 10; a-- } return { n, soft: a > 0 } }
const natural = cards => cards.length === 2 && total(cards).n === 21, split = s => s.hands.length > 1, bj = s => !split(s) && natural(s.hands[0]);

// ---- a hand, run by whoever opened the table ----
// ph: 0 betting, 1 dealing, 2 insurance, 3 playing, 4 the dealer's turn, 5 the results. step goes up at every decision, so an old answer can't count twice
const seat = id => ({ id, bet: 0, ins: 0, dbl: [0, 0], hands: [[]] }), table = (id, no = 1) => ({ no, ph: 0, step: 1, seats: [null, seat(id), null, null], dealer: [], open: false, turn: -1, hand: 0, shoe: [] });
function fresh(t) { t.no++; t.ph = 0; t.step++; t.dealer = []; t.open = false; t.turn = -1; t.hand = 0; t.seats = t.seats.map(s => s && seat(s.id)) }
const live = t => t.seats.filter(s => s && s.bet);
function deal(t, shoe = shuffle()) { t.shoe = shoe; t.ph = 1; t.step++; for (let i = 0; i < 2; i++) { for (const s of live(t)) s.hands[0].push(shoe.pop()); t.dealer.push(shoe.pop()) } }
const cover = bet => Math.floor(bet / 2);                // what insurance costs
// what may be done with a hand. coins: what the player has left
function can(s, h, coins) { const c = s.hands[h] || [], two = c.length === 2; return { hit: total(c).n < 21 && c.length < MOST, dbl: two && !s.dbl[h] && coins >= s.bet, split: two && !split(s) && worth(c[0]) === worth(c[1]) && coins >= s.bet } }
const done = (s, h) => { const c = s.hands[h]; return total(c).n >= 21 || c.length >= MOST || !!s.dbl[h] || split(s) && rank(s.hands[0][0]) === 0 };      // split aces get one card each
// on to the next hand with a choice to make, or to the dealer
function next(t, fresh) { t.step++; let i = t.turn, h = t.hand + 1; if (fresh) { i = 0; h = 0 } for (; i < SEATS; i++, h = 0) { const s = t.seats[i]; if (s && s.bet) for (; h < s.hands.length; h++) if (!done(s, h)) { t.ph = 3; t.turn = i; t.hand = h; return } } t.turn = -1; t.hand = 0; t.ph = 4 }
// 1 hit, 2 stand, 3 double, 4 split
function act(t, what, coins = Infinity) {
  const s = t.seats[t.turn], h = t.hand; if (t.ph !== 3 || !s) return false; const ok = can(s, h, coins), c = s.hands[h];
  if (what === 1 && ok.hit) { c.push(t.shoe.pop()); done(s, h) ? next(t) : t.step++; return true }
  if (what === 2) { next(t); return true }
  if (what === 3 && ok.dbl) { s.dbl[h] = 1; c.push(t.shoe.pop()); next(t); return true }
  if (what === 4 && ok.split) { s.hands = [[c[0], t.shoe.pop()], [c[1], t.shoe.pop()]]; if (done(s, 0)) { t.hand = 0; next(t) } else t.step++; return true }
  return false;
}
// the dealer takes cards only when someone is still in, and stops at STAND
const bust = c => total(c).n > 21, needs = t => live(t).some(s => !bj(s) && s.hands.some(c => !bust(c))) && !natural(t.dealer) && total(t.dealer).n < STAND && t.dealer.length < MOST;
// what a seat has put in, and what comes back for it once the dealer is done. A blackjack pays 3 to 2, rounded up, and insurance 2 to 1.
// A tie gives the bet back (Erick's ask, 2026-12-26)
const stake = s => s.bet * (s.hands.length + s.dbl[0] + s.dbl[1]) + s.ins;
function settle(s, dealer) {
  const d = total(dealer).n, dn = natural(dealer), res = s.hands.map((c, h) => { const n = total(c).n, b = s.bet * (1 + s.dbl[h]); if (bj(s)) return dn ? { k: 'push', back: b } : { k: 'bj', back: b + Math.ceil(b * 1.5) }; if (n > 21) return { k: 'bust', back: 0 }; if (dn) return { k: 'lose', back: 0 }; return d > 21 || n > d ? { k: 'win', back: b * 2 } : n === d ? { k: 'push', back: b } : { k: 'lose', back: 0 } });
  const ins = s.ins && dn ? s.ins * 3 : 0, back = res.reduce((a, r) => a + r.back, ins); return { res, ins, back, won: back - stake(s) };
}
// the computer players, and the advice in the tests: what most often does best. up: what the dealer shows
function book(c, up, may) {
  const { n, soft } = total(c), u = worth(up), low = u < 7; if (may.split) { const w = worth(c[0]); if (w === 11 || w === 8 || (w === 2 || w === 3 || w === 7) && u < 8 || w === 6 && low || w === 9 && u !== 7 && u < 10) return 4 }
  if (may.dbl && (n === 11 && u < 11 || n === 10 && u < 10 || n === 9 && !soft && u > 2 && low)) return 3; if (soft) return n >= 19 || n === 18 && u < 9 ? 2 : 1; return n >= 17 || n >= 13 && low || n === 12 && low && u > 3 ? 2 : 1;
}

// ---- online: whole numbers under two letter names starting with w, which the database rules already take. wx is not one of them, it's where someone stands ----
// The one who runs the table shares all of it but the dealer's hidden card. The others share their seat, their bet and their last choice
const num = (v, a, b) => Number.isFinite(v) ? Math.min(b, Math.max(a, Math.floor(v))) : a, SEATED = ['w2', 'w3', 'w4', 'w5'], HANDS = [['wa', 'wb'], ['wc', 'wd'], ['we', 'wf'], ['wg', 'wh']], cardsIn = c => c.reduce((a, v) => a * 54 + v, 0), cardsOut = v => { const l = []; for (v = num(v, 0, 54 ** MOST - 1); v; v = Math.floor(v / 54)) if (v % 54) l.unshift(v % 54); return l };
function pack(t, room) {
  const o = { w0: 1, w1: room, w6: t.step, wi: t.no * 1000 + t.ph * 100 + (t.turn + 1) * 10 + t.hand, w9: cardsIn(shown(t)) }, f = s => s ? s.bet + 1000 * (s.dbl[0] + 2 * s.dbl[1] + 4 * (s.ins > 0)) : 0; o.w7 = f(t.seats[0]) * 1e4 + f(t.seats[1]); o.w8 = f(t.seats[2]) * 1e4 + f(t.seats[3]);
  t.seats.forEach((s, i) => { o[SEATED[i]] = s ? s.id : 0; HANDS[i].forEach((k, h) => { o[k] = cardsIn(s?.hands[h] || []) }) }); return o;
}
const shown = t => t.open ? t.dealer : t.dealer.map((c, i) => i ? DOWN : c);
function read(g) {
  const ph = num(g.w0, 0, 2), room = num(g.w1, 0, 1e15); if (ph !== 1) return { ph, room, bet: num(g.w2, 0, TOP), no: num(g.w3, 0, 1e9), step: Math.floor(num(g.w4, 0, 1e10) / 10), act: num(g.w4, 0, 1e10) % 10 };
  const wi = num(g.wi, 0, 1e12), pair = v => { v = num(v, 0, 1e8 - 1); return [Math.floor(v / 1e4), v % 1e4] }, f = [...pair(g.w7), ...pair(g.w8)], dealer = cardsOut(g.w9), p = Math.min(5, Math.floor(wi / 100) % 10), turn = Math.min(SEATS, Math.floor(wi / 10) % 10) - 1;
  const seats = SEATED.map((k, i) => { const id = num(g[k], 0, 1e15); if (!id) return null; const bet = Math.min(TOP, f[i] % 1000), b = Math.floor(f[i] / 1000), two = cardsOut(g[HANDS[i][1]]), clean = l => l.filter(c => c !== DOWN); return { id, bet, dbl: [b & 1, b >> 1 & 1], ins: b & 4 ? cover(bet) : 0, hands: [clean(cardsOut(g[HANDS[i][0]])), ...(two.length ? [clean(two)] : [])] } });
  return { ph, room, t: { no: Math.floor(wi / 1000), ph: p, turn: seats[turn] ? turn : -1, hand: seats[turn] ? Math.min(wi % 10, seats[turn].hands.length - 1) : 0, step: num(g.w6, 0, 1e9), seats, dealer, open: !dealer.includes(DOWN) } };
}

// ---- the pictures, all Erick's: img/blackjack.webp, cut by blackjack.py, with the dealer in the colors of outfit.py (rest0 and blink0 are the first ones, for Texas Hold'em). The dealer's vest ends FOOT down its box, in the middle ----
const ART = {table:[0, 0, 1200, 765], rest:[0, 768, 460, 386], rest0:[463, 768, 460, 386], blink:[926, 768, 460, 386], blink0:[0, 1157, 460, 386], reach:[463, 1157, 460, 386], invite:[926, 1157, 460, 386], cheer:[0, 1546, 460, 386], shrug:[463, 1546, 460, 386], card:[926, 1546, 240, 317], back:[1169, 1546, 240, 317], big:[0, 1935, 640, 262], jack:[643, 1935, 235, 220], queen:[881, 1935, 173, 220], king:[1057, 1935, 217, 220], shoe:[1277, 1935, 200, 212], stand:[0, 2200, 528, 164], stool:[531, 2200, 99, 160], turn:[633, 2200, 360, 135], heart:[996, 2200, 138, 130], diamond:[1137, 2200, 110, 130], spade:[1250, 2200, 114, 130], club:[1367, 2200, 127, 130], chip0:[1497, 2200, 128, 130], chip2:[0, 2367, 128, 130], chip3:[131, 2367, 128, 130], chip4:[262, 2367, 128, 130], chip5:[393, 2367, 128, 130], chip1:[524, 2367, 128, 129], rack:[655, 2367, 380, 129], tray:[1038, 2367, 150, 126], push:[1191, 2367, 360, 110], bust:[0, 2500, 360, 109], win:[363, 2500, 360, 100]};
const FOOT = 360, INK = ['#d81826', '#d81826', '#141224', '#141224'], kept = new Map();
const pic = (q, im, n, x, y, w, h = w * ART[n][3] / ART[n][2]) => q.drawImage(im, ...ART[n], x, y, w, h);
// one card, w wide with its corner at x, y. dots: how many of the screen's dots make one of the game's. Each is put together once for each size
function card(q, im, c, x, y, w, dots = 1) {
  if (c === DOWN) return pic(q, im, 'back', x, y, w); const W = Math.max(8, Math.round(w * dots)), H = Math.round(W * 317 / 240), key = c + '@' + W; let k = kept.get(key);
  if (!k) {
    if (kept.size > 400) kept.clear(); k = document.createElement('canvas'); k.width = W; k.height = H; const p = k.getContext('2d'); p.imageSmoothingEnabled = true; p.imageSmoothingQuality = 'high'; pic(p, im, 'card', 0, 0, W, H); const s = SUITS[suit(c)], r = rank(c), box = (n, x, y, w, h) => { const [, , a, b] = ART[n], z = Math.min(w / a, h / b); pic(p, im, n, x + (w - a * z) / 2, y + (h - b * z) / 2, a * z, b * z) };
    p.fillStyle = INK[suit(c)]; p.textAlign = 'center'; p.textBaseline = 'alphabetic'; p.font = `400 ${W * (r === 9 ? .5 : .58)}px 'Jersey 20','Trebuchet MS',sans-serif`; if (r === 9) { p.font = `400 ${W * .54}px 'Jersey 20','Trebuchet MS',sans-serif`; p.fillText('1', W * .16, H * .385); p.fillText('0', W * .335, H * .385) } else p.fillText(RANKS[r], W * .245, H * .385); box(s, W * .1, H * .43, W * .29, H * .2);
    if (r > 9) box(['jack', 'queen', 'king'][r - 10], W * .3, H * .4, W * .65, H * .52); else box(s, W * .4, H * .45, W * .5, H * .44); kept.set(key, k);
  }
  q.drawImage(k, x, y, w, w * H / W);
}
// a chip with its number, its middle at x, y
function chip(q, im, i, x, y, r) { pic(q, im, 'chip' + i, x - r, y - r, r * 2); if (r > 8) { q.font = `400 ${Math.round(r * (CHIPS[i] > 99 ? .82 : 1))}px 'Jersey 20','Trebuchet MS',sans-serif`; q.textAlign = 'center'; q.fillStyle = '#141224'; q.fillText(CHIPS[i], x, y + r * .31) } }
// a bet as a stack, the biggest chips at the bottom and no more than six
function stack(q, im, n, x, y, r) { const l = []; for (let i = CHIPS.length - 1; i >= 0; i--) while (n >= CHIPS[i]) { l.push(i); n -= CHIPS[i] } l.slice(0, 6).forEach((c, i) => chip(q, im, c, x, y - i * r * .34, r)) }
return { DECKS, SEATS, CHIPS, TOP, STAND, MOST, BETS, TURN, SURE, SHOW, DOWN, ART, FOOT, rank, worth, total, natural, split, bj, bust, shuffle, seat, table, fresh, live, deal, cover, can, done, next, act, needs, stake, settle, book, pack, shown, read, pic, card, chip, stack };
})();
if (typeof module !== 'undefined') module.exports = Blackjack;
