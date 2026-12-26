'use strict';
// Texas Hold'em at Coco's, for up to six: the rules, side pots, what beats what, the computer players, what is shared online, and the pictures of the table.
// Only game coins, which can't be bought or cashed in. The table's screen and who runs the table are under "Texas Hold'em" in game.js. The cards and chips are blackjack.js's.
const Poker = (() => {
// ---- all the numbers to change ----
const SEATS = 6, SMALL = 5, BIG = 10, TOP = 500;          // the blinds, and the most anyone can put in during one hand
const TURN = 25, SHOW = 7, SHOWDOWN = 10;                 // seconds to play when others are waiting, and how long the end of a hand stays up when everyone folded or when cards were shown
// a card is 1 to 52 as in blackjack.js: hearts, diamonds, spades, clubs, each ace to king. 53 is one lying face down
const DOWN = 53, ACE = 14, high = c => (c - 1) % 13 ? (c - 1) % 13 + 1 : ACE, suit = c => Math.floor((c - 1) / 13);
function chance(n) { const b = new Uint32Array(1), top = 2 ** 32 - 2 ** 32 % n; do crypto.getRandomValues(b); while (b[0] >= top); return b[0] % n }      // every number equally likely
function shuffle(roll = chance) { const s = Array.from({ length: 52 }, (_, i) => i + 1); for (let i = 51; i > 0; i--) { const j = roll(i + 1); [s[i], s[j]] = [s[j], s[i]] } return s }

// ---- what a hand is worth: the best five of up to seven cards. A higher n wins, the same n splits. kind: 0 high card to 8 straight flush ----
const KINDS = ['High card', 'Pair', 'Two pair', 'Three of a kind', 'Straight', 'Flush', 'Full house', 'Four of a kind', 'Straight flush'], NAME = { 14: 'ace', 13: 'king', 12: 'queen', 11: 'jack' }, one = v => NAME[v] || String(v), many = v => one(v) + 's';
function run(vals) { const s = new Set(vals); if (s.has(ACE)) s.add(1); for (let t = ACE; t > 4; t--) if (s.has(t) && s.has(t - 1) && s.has(t - 2) && s.has(t - 3) && s.has(t - 4)) return t; return 0 }
function best(cards) {
  const by = Array.from({ length: 15 }, () => []), bs = [[], [], [], []]; for (const c of cards) { by[high(c)].push(c); bs[suit(c)].push(c) }
  const l = []; for (let v = ACE; v > 1; v--) if (by[v].length) l.push(v); const out = (kind, vals, five) => ({ kind, vals, five, n: vals.reduce((a, v) => a * 15 + v, kind) * 15 ** (5 - vals.length) }), rest = (n, ...no) => l.filter(v => !no.includes(v)).slice(0, n);
  const line = (t, from) => [t, t - 1, t - 2, t - 3, t - 4].map(v => from.find(c => high(c) === (v === 1 ? ACE : v))), fl = bs.find(s => s.length > 4)?.sort((a, b) => high(b) - high(a));
  if (fl) { const t = run(fl.map(high)); if (t) return out(8, [t], line(t, fl)) }
  const of = n => l.filter(v => by[v].length >= n), four = of(4)[0], three = of(3), pair = l.filter(v => by[v].length >= 2);
  if (four) { const k = rest(1, four); return out(7, [four, ...k], [...by[four], ...k.map(v => by[v][0])]) }
  if (three.length) { const p = pair.find(v => v !== three[0]); if (p) return out(6, [three[0], p], [...by[three[0]], ...by[p].slice(0, 2)]) }
  if (fl) return out(5, fl.slice(0, 5).map(high), fl.slice(0, 5));
  const t = run(l); if (t) return out(4, [t], line(t, cards));
  if (three.length) { const k = rest(2, three[0]); return out(3, [three[0], ...k], [...by[three[0]], ...k.map(v => by[v][0])]) }
  if (pair.length > 1) { const [a, b] = pair, k = rest(1, a, b); return out(2, [a, b, ...k], [...by[a], ...by[b], ...k.map(v => by[v][0])]) }
  if (pair.length) { const k = rest(3, pair[0]); return out(1, [pair[0], ...k], [...by[pair[0]], ...k.map(v => by[v][0])]) }
  return out(0, l.slice(0, 5), l.slice(0, 5).map(v => by[v][0]));
}
function say({ kind, vals: [a, b] }) { return kind === 8 && a === ACE ? 'Royal flush' : kind === 8 || kind === 4 ? `${KINDS[kind]} to the ${one(a)}` : kind === 7 ? `Four ${many(a)}` : kind === 6 ? `Full house, ${many(a)} and ${many(b)}` : kind === 5 ? `Flush, ${one(a)} high` : kind === 3 ? `Three ${many(a)}` : kind === 2 ? `Two pair, ${many(a)} and ${many(b)}` : kind === 1 ? `Pair of ${many(a)}` : `${one(a)[0].toUpperCase() + one(a).slice(1)} high` }

// ---- a hand, run by whoever opened the table ----
// ph: 0 between hands, 1 before the flop, 2 flop, 3 turn, 4 river, 5 the results. step goes up at every decision, so an old answer can't count twice.
// A seat: put is what it has in for the whole hand, bet for this round of betting, left what it can still bet. did: its last move, 1 check, 2 fold, 3 call, 4 bet, 5 raise, 6 all in, 7 blind
const seat = id => ({ id, in: false, fold: false, open: false, acted: false, shut: false, left: 0, bet: 0, put: 0, did: 0, cards: [] });
const table = (id, no = 1) => ({ no, ph: 0, step: 1, seats: [null, null, null, null, null, null].map((_, i) => i ? null : seat(id)), btn: SEATS - 1, turn: -1, high: 0, more: BIG, board: [], deck: [] });
const after = (t, i, ok) => { for (let n = 1; n <= SEATS; n++) { const j = (i + n) % SEATS, s = t.seats[j]; if (s && ok(s)) return j } return -1 };
const still = t => t.seats.filter(s => s?.in && !s.fold), canAct = s => s.in && !s.fold && s.left > 0, owes = (t, s) => Math.min(t.high - s.bet, s.left);
const pay = (s, n) => { n = Math.min(n, s.left); s.left -= n; s.bet += n; s.put += n };
// chips: what each seat may play with this hand, up to TOP. A seat with less than the big blind waits
function deal(t, chips, deck = shuffle()) {
  t.no++; t.step++; t.ph = 1; t.board = []; t.deck = deck; t.high = BIG; t.more = BIG;
  t.seats = t.seats.map((s, i) => { if (!s) return s; const n = seat(s.id); n.left = Math.min(TOP, Math.floor(chips[i] || 0)); n.in = n.left >= BIG; if (!n.in) n.left = 0; return n });
  const isIn = s => s.in; t.btn = after(t, t.btn, isIn); const two = still(t).length === 2, sb = two ? t.btn : after(t, t.btn, isIn), bb = after(t, sb, isIn);
  for (let r = 0, i = t.btn; r < 2; r++) for (let n = 0; n < still(t).length; n++) { i = after(t, i, isIn); t.seats[i].cards.push(t.deck.pop()) }
  pay(t.seats[sb], SMALL); pay(t.seats[bb], BIG); t.seats[sb].did = t.seats[bb].did = 7; turnTo(t, bb);
}
// whoever plays next after seat i, or nobody (-1) when this round of betting is over
function turnTo(t, i) { t.turn = lone(t) ? -1 : after(t, i, s => canAct(s) && (!s.acted || s.bet < t.high) && !(alone(t, s) && s.bet >= t.high)) }
const lone = t => still(t).length < 2, alone = (t, s) => !still(t).some(o => o !== s && o.left > 0);      // alone: nobody is left who could answer a bet
// what a seat may do. from and to: the smallest and the biggest total it can raise its bet to
function can(t, s) { const owe = owes(t, s), to = s.bet + s.left; return { owe, check: owe <= 0, raise: !s.shut && s.left > owe && !alone(t, s), from: Math.min(to, t.high + t.more), to, first: t.high === 0 } }
// 1 check or call, 2 fold, 3 raise to so many, 4 all in
function act(t, what, to = 0) {
  const s = t.seats[t.turn]; if (t.ph < 1 || t.ph > 4 || !s) return false; const ok = can(t, s); if (what === 4) { what = ok.raise ? 3 : 1; to = ok.to } if (what === 3) { if (!ok.raise) return false; to = Math.floor(to); if (!(to >= ok.from && to <= ok.to)) return false } else if (what !== 1 && what !== 2) return false;
  if (what === 2) { s.fold = true; s.did = 2 }
  else if (what === 1) { s.did = ok.check ? 1 : 3; pay(s, ok.owe); if (!s.left && !ok.check) s.did = 6 }
  else {
    // a full raise lets everyone go again. An all in that's smaller only has to be called
    const full = to - t.high >= t.more; s.did = ok.first ? 4 : 5; pay(s, to - s.bet); if (!s.left) s.did = 6; if (full) t.more = to - t.high; t.high = to; for (const o of t.seats) if (o && o !== s) { if (full) o.shut = false; else if (o.acted) o.shut = true; if (full) o.acted = false }
  }
  s.acted = true; t.step++; turnTo(t, t.turn); return true;
}
// a round of betting is over: the next cards, or the end
const over = t => t.turn < 0 && (lone(t) || t.ph === 4), runout = t => !lone(t) && t.turn < 0 && still(t).filter(s => s.left > 0).length < 2;
function street(t) { t.ph++; t.step++; for (const s of t.seats) if (s) { s.bet = 0; s.acted = s.shut = false; if (!s.fold && s.left) s.did = 0 } t.high = 0; t.more = BIG; t.deck.pop(); for (let i = t.ph === 2 ? 3 : 1; i; i--) t.board.push(t.deck.pop()); turnTo(t, t.btn) }
const reveal = t => { for (const s of still(t)) s.open = true; t.step++ };
function finish(t) { if (!lone(t)) reveal(t); t.ph = 5; t.turn = -1; t.step++ }
const total = t => t.seats.reduce((a, s) => a + (s?.put || 0), 0);
// who gets what, counted by every player's own page from the cards on the table. Each side pot goes to the best hand that paid into it, and an odd coin to the first one left of the button
function settle(t) {
  const in_ = still(t), back = t.seats.map(() => 0), hand = t.seats.map(s => s?.in && !s.fold && s.cards.length === 2 && !s.cards.includes(DOWN) && t.board.length === 5 ? best([...s.cards, ...t.board]) : null), won = t.seats.map(() => 0); let was = 0;
  const steps = [...new Set(in_.map(s => s.put))].sort((a, b) => a - b); if (!steps.length) return { back, hand, won, pots: [] }; const all = total(t), pots = [];
  for (const [k, lv] of steps.entries()) {
    let n = t.seats.reduce((a, s) => a + Math.max(0, Math.min(s?.put || 0, lv) - was), 0); if (k === steps.length - 1) n = all - pots.reduce((a, p) => a + p.n, 0); was = lv; if (!n) continue;
    const who = t.seats.map((s, i) => i).filter(i => t.seats[i]?.in && !t.seats[i].fold && t.seats[i].put >= lv), top = Math.max(...who.map(i => hand[i]?.n ?? 0)), win = who.filter(i => (hand[i]?.n ?? 0) === top).sort((a, b) => (a - t.btn - 1 + SEATS) % SEATS - (b - t.btn - 1 + SEATS) % SEATS);
    win.forEach((i, j) => { const x = Math.floor(n / win.length) + (j < n % win.length ? 1 : 0); back[i] += x; if (who.length > 1 || in_.length === 1) won[i] += x }); pots.push({ n, who, win });
  }
  return { back, hand, won, pots };
}

// ---- the computer players. They know their own cards and what's on the table, and nothing else ----
// How often a hand wins against others with cards nobody has seen, tried out many times
function odds(cards, board, others, tries = 160) {
  const left = []; for (let c = 1; c <= 52; c++) if (!cards.includes(c) && !board.includes(c)) left.push(c); let won = 0; const need = 5 - board.length;
  for (let k = 0; k < tries; k++) { for (let i = 0, n = need + others * 2; i < n; i++) { const j = i + Math.floor(Math.random() * (left.length - i)); [left[i], left[j]] = [left[j], left[i]] } const b = [...board, ...left.slice(0, need)], me = best([...cards, ...b]).n; let tie = 1, ok = true; for (let o = 0; o < others && ok; o++) { const n = best([left[need + o * 2], left[need + o * 2 + 1], ...b]).n; if (n > me) ok = false; else if (n === me) tie++ } if (ok) won += 1 / tie }
  return won / tries;
}
// each one plays a little differently. shy: how much better than fair a call must be. bold: how often it bets good hands. sly: how often it bluffs
const MOODS = [{ shy: .03, bold: .75, sly: .10 }, { shy: .07, bold: .6, sly: .04 }, { shy: 0, bold: .5, sly: .07 }, { shy: .04, bold: .85, sly: .15 }, { shy: .05, bold: .7, sly: .08 }];
function think(t) {
  const s = t.seats[t.turn], ok = can(t, s), m = MOODS[(s.id - 1 + MOODS.length) % MOODS.length], foes = still(t).length - 1, pot = total(t), roll = Math.random(), e = odds(s.cards, t.board, foes), fair = 1 / (foes + 1);
  // someone who puts in a lot usually has something, so the more it costs the better the hand has to be
  const price = ok.owe / (pot + ok.owe), scare = ok.owe > BIG ? Math.min(.13, ok.owe / TOP * .22 + (ok.owe > pot * .6 ? .04 : 0)) : 0, good = e - scare, size = f => Math.round(Math.max(ok.from, Math.min(ok.to, t.high + Math.max(t.more, pot * f))) / 5) * 5, raise = f => { let to = size(f); if (to > ok.to * .75) to = ok.to; return ok.raise ? [3, Math.max(ok.from, Math.min(ok.to, to))] : [1] };
  if (ok.check) { if (e > fair * 1.45 && roll < m.bold) return raise(.4 + Math.random() * .4); if (t.ph > 1 && foes < 3 && roll > 1 - m.sly) return raise(.5); return [1] }
  if (good > Math.max(.62, fair * 1.9) && roll < m.bold) return raise(.5 + Math.random() * .5); if (good > price + m.shy || ok.owe <= BIG / 2 && e > fair * .7) return [1];
  if (t.ph > 1 && foes === 1 && ok.owe < 60 && roll > 1 - m.sly / 2) return raise(.7); return [2];
}

// ---- keeping hidden cards hidden ----
// Everything shared online can be read by every player's page, so nobody's cards go out in the open. Each page makes a pair of keys when it sits down and shares only the public one.
// Whoever deals and each player then share a secret that nobody else can work out, and the two cards go out mixed with it, different for every hand. Only at a showdown are cards shared openly.
// Whoever runs the table does have the whole deck in their page's memory, like any dealer; the game never shows it to them.
const PUB = 'pqrstuvwxyz'.split('').map(k => 'i' + k), CURVE = { name: 'ECDH', namedCurve: 'P-256' }, KIN = 53 * 53, enc = new TextEncoder();
async function keys() { const k = await crypto.subtle.generateKey(CURVE, false, ['deriveBits']), b = new Uint8Array(await crypto.subtle.exportKey('raw', k.publicKey)), pub = PUB.map((_, i) => { let n = 0; for (let j = 0; j < 6; j++) n = n * 256 + (b[1 + i * 6 + j] ?? 0); return n }); return { own: k.privateKey, pub } }
async function secret(own, pub) { const b = new Uint8Array(67); b[0] = 4; pub.forEach((n, i) => { for (let j = 5; j >= 0; j--) { b[1 + i * 6 + j] = n % 256; n = Math.floor(n / 256) } }); const k = await crypto.subtle.importKey('raw', b.slice(0, 65), CURVE, false, []), bits = await crypto.subtle.deriveBits({ name: 'ECDH', public: k }, own, 256); return crypto.subtle.importKey('raw', bits, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']) }
async function pad(key, room, no, i) { const v = new DataView(await crypto.subtle.sign('HMAC', key, enc.encode(`cards:${room}:${no}:${i}`))); return Number(v.getBigUint64(0) % BigInt(KIN)) }
const two = c => c.length === 2 ? c[0] * 53 + c[1] : 0, hide = (c, p) => 1 + (two(c) + p) % KIN, apart = v => { const a = Math.floor(v / 53), b = v % 53; return a && b && a !== b ? [a, b] : [] }, show = (v, p) => apart((v - 1 - p + KIN * 2) % KIN);      // never 0, which means not ready

// ---- online: whole numbers under i and one more letter or number, which the database rules already take. Never id, which is the player's own ----
// The one who runs the table shares the table, each seat's cards hidden for its player only. The others share their last choice and how many coins they can play with
const num = (v, a, b) => Number.isFinite(v) ? Math.min(b, Math.max(a, Math.floor(v))) : a, WHO = ['i6', 'i7', 'i8', 'i9', 'ia', 'ib'], HOW = ['ic', 'ie', 'if', 'ig', 'ih', 'ii'], HELD = ['ij', 'ik', 'il', 'im', 'in', 'io'], B = TOP + 1, SHOWN = 1e4;
const keyOut = pub => Object.fromEntries(PUB.map((k, i) => [k, pub?.[i] || 0]));
// hid: the hidden cards for each seat, made with hide()
function pack(t, room, pub, hid = []) {
  const o = { i0: 1, i1: room, i2: t.step, i3: t.no * 1000 + t.ph * 100 + (t.turn + 1) * 10 + t.btn, i4: t.board.reduce((a, c) => a * 53 + c, 0), i5: t.high * B + t.more, ...keyOut(pub) };
  t.seats.forEach((s, i) => { o[WHO[i]] = s ? s.id : 0; o[HOW[i]] = s ? ((((s.did * 32 + s.in + 2 * s.fold + 4 * s.open + 8 * s.acted + 16 * s.shut) * B + s.left) * B + s.bet) * B + s.put) : 0; o[HELD[i]] = !s?.in || s.fold ? 0 : s.open ? SHOWN + two(s.cards) : hid[i] || 0 }); return o;
}
const guest = (room, pub, [step, what, to], chips, no) => ({ i0: 2, i1: room, i2: step * 1e4 + what * 1000 + to, i3: chips, i4: no, ...keyOut(pub) });
function read(g) {
  const ph = num(g.i0, 0, 2); if (!ph) return { ph: 0 }; const room = num(g.i1, 0, 1e15), pub = PUB.map(k => num(g[k], 0, 2 ** 48 - 1)), i2 = num(g.i2, 0, 1e13); if (ph === 2) return { ph, room, pub, step: Math.floor(i2 / 1e4), what: Math.floor(i2 / 1000) % 10, to: Math.min(TOP, i2 % 1000), chips: num(g.i3, 0, TOP), no: num(g.i4, 0, 1e9) };
  const i3 = num(g.i3, 0, 1e12), p = Math.min(5, Math.floor(i3 / 100) % 10), turn = Math.floor(i3 / 10) % 10 - 1, i5 = num(g.i5, 0, B * B), board = []; for (let v = num(g.i4, 0, 53 ** 5 - 1); v; v = Math.floor(v / 53)) if (v % 53) board.unshift(v % 53); const hid = [];
  const seats = WHO.map((k, i) => { const id = num(g[k], 0, 1e15); if (!id) return null; let v = num(g[HOW[i]], 0, 256 * B ** 3 - 1); const put = v % B; v = Math.floor(v / B); const bet = v % B; v = Math.floor(v / B); const left = v % B; v = Math.floor(v / B); const c = num(g[HELD[i]], 0, SHOWN + KIN - 1), s = { id, did: v >> 5 & 7, in: !!(v & 1), fold: !!(v & 2), open: !!(v & 4), acted: !!(v & 8), shut: !!(v & 16), left, bet, put, cards: [] }; hid[i] = c < SHOWN ? c : 0; if (s.in && !s.fold) { s.cards = s.open && c > SHOWN ? apart(c - SHOWN) : []; if (!s.cards.length) s.cards = [DOWN, DOWN] } return s });
  return { ph, room, pub, hid, t: { no: Math.floor(i3 / 1000), ph: p, step: num(g.i2, 0, 1e9), btn: Math.min(SEATS - 1, i3 % 10), turn: seats[turn]?.in ? turn : -1, high: Math.min(TOP, Math.floor(i5 / B)), more: i5 % B, board, deck: [], seats } };
}

// ---- the pictures: img/poker.webp, made by poker.py from Erick's blackjack art until there are sheets of its own. wide and tall are the table from above, side is for the room ----
const ART = {tall:[0, 0, 900, 966], wide:[0, 969, 1200, 696], side:[0, 1668, 560, 178], button:[563, 1668, 128, 129]};
return { SEATS, SMALL, BIG, TOP, TURN, SHOW, SHOWDOWN, DOWN, KINDS, ART, high, shuffle, best, say, seat, table, still, lone, runout, over, deal, can, act, street, reveal, finish, total, settle, odds, think, keys, secret, pad, hide, show, pack, guest, read };
})();
if (typeof module !== 'undefined') module.exports = Poker;
