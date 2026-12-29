'use strict';
// Craps at Coco's: the rules, what a bet pays, the computer players, what is shared online, and the pictures of the table and the dice.
// Only game coins, which can't be bought or cashed in. The screen, the coins and who runs the table are under "craps at Coco's" in game.js.
const Craps = (() => {
// ---- all the numbers to change ----
const CHIPS = [1, 5, 10, 25, 50, 100], TOP = 500, BETS = 12, ROLL = 2.1, SHOW = 2.6, HIST = 9, ODDS = 3;      // TOP: the most on the table at once. BETS: seconds the others have once a friend is ready. ROLL and SHOW: how long the dice roll, and how long the result stays up. ODDS: how many times the Pass Line bet can go behind it
const NUMS = [4, 5, 6, 8, 9, 10], PLACE = { 4: [9, 5], 5: [7, 5], 6: [7, 6], 8: [7, 6], 9: [7, 5], 10: [9, 5] }, TRUE = { 4: [2, 1], 5: [3, 2], 6: [6, 5], 8: [6, 5], 9: [3, 2], 10: [2, 1] }, HARD = { 4: 7, 6: 9, 8: 9, 10: 7 };
function die() { const b = new Uint8Array(1); do crypto.getRandomValues(b); while (b[0] >= 252); return b[0] % 6 + 1 }      // every side equally likely
const roll = () => [die(), die()];

// ---- the bets ----
// A bet's place in this list is what's shared online, so add new ones at the end. Those from 18 on can't be tapped: 18 goes behind the Pass Line, and the rest are Come bets that have moved to their number
const SPOTS = [{ k: 'pass' }, { k: 'dont' }, { k: 'come' }, { k: 'field' }, ...NUMS.map(n => ({ k: 'num', n })), { k: 'big', n: 6 }, { k: 'big', n: 8 }, ...[4, 10, 6, 8].map(n => ({ k: 'hard', n })), { k: 'craps' }, { k: 'eleven' }, { k: 'odds' }, ...NUMS.map(n => ({ k: 'come', n }))];
const PASS = 0, DONT = 1, COME = 2, ODD = 18, TAPS = 18, comeOn = n => 19 + NUMS.indexOf(n), by = (b, [a, c]) => Math.round(b * a / c), total = bets => { let n = 0; for (const b of bets.values()) n += b; return n };
// Pass Line and Don't Pass bets stay until they win or lose once there's a point, and so do Come bets on a number
const locked = (i, point) => i > ODD || i < 2 && point > 0, stuck = (bets, point) => { let n = 0; for (const [i, b] of bets) if (locked(i, point)) n += b; return n };
// what a roll does to one bet: how much it wins, 'lose', or nothing. stay: it stays on the table even when it wins
function fate(i, bet, point, a, b) {
  const s = a + b, { k, n } = SPOTS[i], one = s === 7 || s === 11, crap = s < 4 || s === 12;
  if (k === 'pass') return point ? s === point ? bet : s === 7 ? 'lose' : 0 : one ? bet : crap ? 'lose' : 0; if (k === 'dont') return point ? s === 7 ? bet : s === point ? 'lose' : 0 : one ? 'lose' : s < 4 ? bet : 0;
  if (k === 'come') return n ? s === n ? bet : s === 7 ? 'lose' : 0 : one ? bet : crap ? 'lose' : 0; if (k === 'odds') return s === point ? by(bet, TRUE[point]) : s === 7 ? 'lose' : 0;
  if (k === 'field') return s === 2 ? bet * 2 : s === 12 ? bet * 3 : s < 5 || s > 8 && s < 12 ? bet : 'lose'; if (k === 'num') return s === n ? by(bet, PLACE[n]) : s === 7 ? 'lose' : 0; if (k === 'big') return s === n ? bet : s === 7 ? 'lose' : 0;
  if (k === 'hard') return s === n ? a === b ? bet * HARD[n] : 'lose' : s === 7 ? 'lose' : 0; if (k === 'craps') return crap ? bet * 7 : 'lose'; return s === 11 ? bet * 15 : 'lose';
}
const stays = i => ['num', 'big', 'hard'].includes(SPOTS[i].k), after = (point, a, b) => { const s = a + b; return point ? s === point || s === 7 ? 0 : point : NUMS.includes(s) ? s : 0 };
// one roll. left: the bets still on the table, back: coins that come off it, net: what was won or lost, hit: each bet that won or lost and by how much
function settle(bets, point, a, b) {
  const left = new Map(), hit = new Map(); let back = 0, net = 0;
  for (const [i, bet] of bets) { const f = fate(i, bet, point, a, b); if (f === 'lose') { hit.set(i, -bet); net -= bet } else if (f) { hit.set(i, f); net += f; back += f; if (stays(i)) left.set(i, (left.get(i) || 0) + bet); else back += bet } else { const j = i === COME ? comeOn(a + b) : i; left.set(j, (left.get(j) || 0) + bet) } }
  return { left, back, net, hit, point: after(point, a, b) };
}
// can a chip go there now? { i: where it goes } or { why }
function open(i, bets, point) {
  if (i === PASS && point) return !bets.has(PASS) ? { why: `The Pass Line opens again after the ${point} or a 7. Come works the same way right now.` } : (bets.get(ODD) || 0) >= bets.get(PASS) * ODDS ? { why: `Up to ${ODDS} times your Pass Line bet can go behind it.` } : { i: ODD, most: bets.get(PASS) * ODDS - (bets.get(ODD) || 0) };
  if (i === DONT && point) return { why: `Don't Pass opens again after the ${point} or a 7.` }; if (i === COME && !point) return { why: 'Come opens once there\'s a point. Use the Pass Line for now.' }; return { i };
}
const to = ([a, b]) => `${a} to ${b}`;
function called(i, bets, point) {
  const { k, n } = SPOTS[i]; if (i === PASS && point && bets?.has(PASS) || i === ODD) return `Behind your Pass Line, pays ${to(TRUE[point] || [1, 1])}`;
  return { pass: 'Pass Line, pays 1 to 1', dont: 'Don\'t Pass, pays 1 to 1', come: 'Come, pays 1 to 1', field: 'Field, one roll. 2 pays 2, 12 pays 3', num: `Number ${n}, pays ${to(PLACE[n] || [])}`, big: `Big ${n}, pays 1 to 1`, hard: `Hard ${n}, only ${n / 2} and ${n / 2}, pays ${HARD[n]} to 1`, craps: '2, 3 or 12 on this roll, pays 7 to 1', eleven: '11 on this roll, pays 15 to 1' }[k];
}
const WORDS = { 4: 'four', 5: 'five', 6: 'six', 8: 'eight', 9: 'nine', 10: 'ten' };
// what the dealer calls out
function call(point, a, b) {
  const s = a + b; if (point && s === 7) return 'Seven out!'; if (point && s === point) return `${s}, the point! Pass wins`; if (!point && s === 7) return 'Seven, Pass wins!'; if (s === 11) return point ? 'Yo eleven!' : 'Yo eleven, Pass wins!'; if (s === 2) return 'Snake eyes!'; if (s === 3) return 'Three, craps'; if (s === 12) return 'Boxcars, twelve!';
  const w = `${s % 2 ? '' : a === b ? 'Hard ' : 'Easy '}${WORDS[s]}`, W = w[0].toUpperCase() + w.slice(1); return point ? W : `${W} is the point`;
}
// a computer player's bets: the same on everyone's page, since they come from the shooter's number, the point and the roll
function bot(hand, i, room, point, no) {
  const seeded = v => { let s = v % 2147483646 + 1; const r = n => { s = s * 48271 % 2147483647; return Math.floor(s / 2147483647 * n) }; for (let j = 0; j < 4; j++) r(2); return r }, r = seeded(hand * 7919 + i * 104729 + room % 1e6 * 31), l = new Map(), main = [5, 10, 10, 25][r(4)], dont = r(5) === 0, odds = r(2), many = r(3), first = r(6), q = seeded(no * 6151 + i * 7717 + room % 1e6);
  l.set(dont ? DONT : PASS, main); if (point && odds && !dont) l.set(ODD, main); if (point && !dont) for (let j = 0; j < many; j++) { const n = NUMS[(first + j * 2) % 6]; if (n !== point) l.set(4 + NUMS.indexOf(n), [5, 10][r(2)]) } if (q(4) === 0) l.set(3, 5); if (q(9) === 0) l.set(12 + q(4), 1); return l;
}

// ---- online: whole numbers under m and a digit, which the database rules already take ----
// m0: 1 runs the table, 2 plays at someone's. m1: whose table. m2: the roll's number, and the table's part of it (or whether a friend is ready). m3: the dice, once they roll. m4: the rolls before it.
// m5: 1 with computer players, 2 the one who runs it is ready, 4 the clock is running, and which shooter it is. m6: the point before the roll. m7 to m9: the 9 biggest bets, three to a number
const num = (v, a, b) => Number.isFinite(v) ? Math.min(b, Math.max(a, Math.floor(v))) : a, ONE = 30 * 501, PAIRS = []; for (let a = 1; a < 7; a++) for (let b = a; b < 7; b++) PAIRS.push([a, b]);
const pairNo = ([a, b]) => PAIRS.findIndex(p => p[0] === Math.min(a, b) && p[1] === Math.max(a, b));
function packBets(bets) { const l = [...bets].sort((a, b) => b[1] - a[1]).slice(0, 9).map(([i, b]) => (i + 1) * 501 + Math.min(500, b)), o = {}; for (let j = 0; j < 3; j++) o['m' + (7 + j)] = (l[j * 3] || 0) + (l[j * 3 + 1] || 0) * ONE + (l[j * 3 + 2] || 0) * ONE * ONE; return o }
function readBets(g) { const m = new Map(); let sum = 0; for (let j = 7; j < 10; j++) { let v = num(g['m' + j], 0, ONE ** 3 - 1); for (let i = 0; i < 3; i++) { const q = v % ONE, s = Math.floor(q / 501) - 1, b = q % 501; v = Math.floor(v / ONE); if (s >= 0 && s < SPOTS.length && b && !m.has(s) && sum + b <= TOP) { sum += b; m.set(s, b) } } } return m }
const pack = o => ({ m0: 1, m1: o.room, m2: o.no * 10 + o.ph, m3: o.ph ? o.dice[0] * 10 + o.dice[1] : 0, m4: o.hist.reduceRight((a, p) => a * 22 + pairNo(p) + 1, 0), m5: +!!o.cpu + 2 * !!o.ready + 4 * !!o.late + 8 * o.hand, m6: o.point, ...packBets(o.bets) }), guest = o => ({ m0: 2, m1: o.room, m2: o.no * 10 + !!o.ready, ...packBets(o.bets) });
function read(g) {
  const ph = num(g.m0, 0, 2), n2 = num(g.m2, 0, 1e12), o = { ph, room: num(g.m1, 0, 1e15), no: Math.floor(n2 / 10), bets: ph ? readBets(g) : new Map() }; if (ph === 2) return { ...o, ready: n2 % 10 > 0 }; if (!ph) return o;
  const hist = []; for (let v = num(g.m4, 0, 22 ** HIST - 1); v; v = Math.floor(v / 22)) if (v % 22) hist.push(PAIRS[v % 22 - 1]); const d = num(g.m3, 0, 66), dice = [Math.floor(d / 10), d % 10], good = dice.every(n => n > 0 && n < 7), f = num(g.m5, 0, 1e9), pt = num(g.m6, 0, 10); return { ...o, p: good ? Math.min(2, n2 % 10) : 0, dice: good ? dice : [1, 1], hist, cpu: !!(f & 1), ready: !!(f & 2), late: !!(f & 4), hand: Math.floor(f / 8), point: NUMS.includes(pt) ? pt : 0 };
}

// ---- the table ----
// Erick's picture (img/craps.webp, cut by craps.py). All places are in the dots of the picture Erick sent: 'top' is that from FROM on, 'bare' the table without its lettering, for bending around another shape
const ART = {top:[0, 0, 1718, 792], bare:[0, 795, 493, 354], rest:[496, 795, 368, 309], blink:[867, 795, 368, 309], reach:[1238, 795, 368, 309], invite:[0, 1152, 368, 309], cheer:[371, 1152, 368, 309], shrug:[742, 1152, 368, 309], side:[0, 1464, 640, 243], d6:[643, 1464, 112, 124], d4:[758, 1464, 112, 124], d5:[873, 1464, 112, 123], d3:[988, 1464, 112, 123], d2:[1103, 1464, 112, 123], d1:[1218, 1464, 112, 121], r0:[1333, 1464, 120, 120], r1:[1456, 1464, 120, 120], r2:[1579, 1464, 120, 120], r3:[0, 1710, 120, 120], r4:[123, 1710, 120, 120], r5:[246, 1710, 120, 120], r6:[369, 1710, 120, 120], r7:[492, 1710, 120, 120], on:[615, 1710, 120, 120], off:[738, 1710, 120, 120]}, FROM = [28, 48], FOOT = 288;
// the left end's bets. The right end is the same the other way around, except that its numbers still run from 4 to 10
const EDGES = [295, 365, 437, 510, 583, 657, 730], ROWS = [324, 437, 555, 682], ENDS = {
  0: [[168, 300], [237, 262], [237, 600], [262, 638], [300, 651], [730, 651], [730, 716], [285, 716], [215, 685], [180, 640], [168, 590]], 1: [[383, 568], [730, 568], [730, 651], [310, 651], [273, 632]], 2: [[300, 341], [730, 341], [730, 455], [331, 455], [304, 392]], 3: [[331, 455], [730, 455], [730, 568], [383, 568]],
  ...Object.fromEntries(NUMS.map((_, i) => [4 + i, [[EDGES[i], 223], [EDGES[i + 1], 223], [EDGES[i + 1], 341], [EDGES[i], 341]]])), 10: [[241, 384], [300, 384], [332, 476], [241, 500]], 11: [[241, 500], [332, 476], [380, 565], [273, 630], [245, 590]] };
const CHIPAT = { 0: [664, 685], 1: [690, 610], 2: [664, 398], 3: [664, 512], 10: [284, 452], 11: [302, 545], 18: [330, 685], ...Object.fromEntries(NUMS.flatMap((_, i) => [[4 + i, [EDGES[i] + 36, 312]], [19 + i, [EDGES[i] + 36, 254]]])) }, END = [160, 214, 578, 510], isNum = i => i > 3 && i < 10 || i > 18, OFFAT = [268, 316];
const flip = (i, [x, y], side) => !side ? [x, y] : isNum(i) ? [x + 749, y] : [1773 - x, y];
// How it fits a space W wide and H high, zoom: how many of the screen's own pixels a dot is. All of Erick's table when that's big enough to tap, and otherwise one end of it with the middle beside it or below
function layout(W, H, tall, zoom = 1) {
  const all = Math.min(W / 1718, H / 792); if (!tall && all * zoom >= .5) return { full: true, k: all, w: 1718 * all, h: 792 * all };
  const s = tall ? .23 : W < 620 ? .22 : .3, r = 80 * s + (tall ? 6 : 10), gap = 8, iw = W - r * 2, ih = H - r * 2, b = { full: false, s, r, gap, cells: [] }, order = [12, 14, 16, 13, 15, 17]; let k, w, h;
  if (tall) { k = Math.min(iw / END[2], (ih - gap - 78) / END[3]); let rows = 2; if (k < iw / END[2] * .97) { const one = Math.min(iw / END[2], (ih - gap - 48) / END[3]); if (one > k) { k = one; rows = 1 } } const cols = 6 / rows, ew = Math.max(END[2] * k, Math.min(iw, 300)), cw = ew / cols, ch = Math.min(cw * (rows > 1 ? .66 : 1), Math.max(36, (ih - gap - END[3] * k) / rows)); w = ew + r * 2; h = END[3] * k + gap + ch * rows + r * 2; b.end = [r + (ew - END[2] * k) / 2, r]; (rows > 1 ? order : [12, 13, 14, 15, 16, 17]).forEach((i, j) => b.cells.push([i, r + j % cols * cw, r + END[3] * k + gap + Math.floor(j / cols) * ch, cw, ch])) }
  else { k = Math.min(ih / END[3], (iw - gap * 2 - 116) / END[2]); const ch = END[3] * k / 3, cw = Math.max(58, Math.min((iw - gap * 2 - END[2] * k) / 2, ch * 1.35)); w = END[2] * k + gap * 2 + cw * 2 + r * 2; h = END[3] * k + r * 2; b.end = [r, r]; for (let j = 0; j < 6; j++) b.cells.push([12 + j, r + END[2] * k + gap * 2 + j % 2 * cw, r + Math.floor(j / 2) * ch, cw, ch]) }
  return Object.assign(b, { k, w, h });
}
// where a place on the picture is on the screen. L: from layout(), with x and y added
const spot = (L, x, y) => L.full ? [L.x + (x - FROM[0]) * L.k, L.y + (y - FROM[1]) * L.k] : [L.x + L.end[0] + (x - END[0]) * L.k, L.y + L.end[1] + (y - END[1]) * L.k];
function shape(L, i, side) {
  if (i > 11 && i < 18) { if (L.full) { const c = i % 2, r = (i - 12) >> 1, x = [763, 889, 1012]; return [[x[c], ROWS[r]], [x[c + 1], ROWS[r]], [x[c + 1], ROWS[r + 1]], [x[c], ROWS[r + 1]]].map(p => spot(L, ...p)) } const [, x, y, w, h] = L.cells.find(c => c[0] === i); return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([a, b]) => [L.x + a, L.y + b]) }
  return ENDS[i === ODD ? 0 : i > ODD ? i - 15 : i].map(p => spot(L, ...flip(i, p, L.full && side)));
}
function chipAt(L, i, side) { if (i > 11 && i < 18) { const p = shape(L, i); return [(p[0][0] + p[2][0]) / 2, (p[0][1] + p[2][1]) / 2] } return spot(L, ...flip(i, CHIPAT[i], L.full && side)) }
const within = (p, x, y) => { let on = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) on = !on; return on };
// which bet is touched: { i, side }, or nothing
function touched(L, x, y) { for (const side of L.full ? [0, 1] : [0]) for (let i = 0; i < TAPS; i++) if (within(shape(L, i, side), x, y)) return { i, side }; return null }
const kept = {}, canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c };
// the whole table, as big as layout() says. dots: how many of the screen's dots make one of the game's. Kept until the size changes
function table(im, L, dots) {
  const key = [L.w, L.h, L.k, dots].join(); if (kept.key === key) return kept.c; const c = canvas(L.w * dots, L.h * dots), q = c.getContext('2d'); q.scale(dots, dots); q.imageSmoothingEnabled = true; q.imageSmoothingQuality = 'high'; kept.key = key; kept.c = c; if (L.full) { q.drawImage(im, ...ART.top, 0, 0, L.w, L.h); return c }
  // the corners as they are, and the sides stretched to a whole number of diamonds. The bare table is .6 of the picture's size
  const [bx, by] = ART.bare, S = .6, cx = 300 * S, cy = 200 * S, px = 222 * S, py = 190 * S, z = L.s / S, X = cx * z, Y = cy * z, mw = L.w - X * 2, mh = L.h - Y * 2, nx = Math.max(1, Math.round(mw / (px * z))), ny = Math.max(1, Math.round(mh / (py * z))), put = (sx, sy, w, h, x, y, W, H) => q.drawImage(im, bx + sx, by + sy, w, h, x, y, W + .5, H + .5);
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) put(cx, cy, px, py, X + i * mw / nx, Y + j * mh / ny, mw / nx, mh / ny); for (let i = 0; i < nx; i++) { const x = X + i * mw / nx; put(cx, 0, px, cy, x, 0, mw / nx, Y); put(cx, cy + py, px, cy, x, L.h - Y, mw / nx, Y) } for (let j = 0; j < ny; j++) { const y = Y + j * mh / ny; put(0, cy, cx, py, 0, y, X, mh / ny); put(cx + px, cy, cx, py, L.w - X, y, X, mh / ny) }
  for (const [sx, x] of [[0, 0], [cx + px, L.w - X]]) for (const [sy, y] of [[0, 0], [cy + py, L.h - Y]]) put(sx, sy, cx, cy, x, y, X, Y);
  // one end of the table, without the bit of cloth outside its corners
  const [ex, ey] = L.end, T = ART.top; q.save(); q.beginPath(); [[160, 296], [236, 250], [290, 214], [738, 214], [738, 724], [270, 724], [200, 690], [160, 610]].forEach(([x, y]) => q.lineTo(ex + (x - END[0]) * L.k, ey + (y - END[1]) * L.k)); q.clip(); q.drawImage(im, T[0] + END[0] - FROM[0], T[1] + END[1] - FROM[1], END[2], END[3], ex, ey, END[2] * L.k, END[3] * L.k); q.restore();
  q.strokeStyle = '#fdefc4'; q.lineWidth = Math.max(1.5, 6.5 * L.k); for (const [i, x, y, w, h] of L.cells) { const r = (i - 12) >> 1, mx = i % 2 ? 951 : 825, my = ([333, 442, 559][r] + [433, 551, 675][r]) / 2 + 2, f = Math.min((w - 6) / 112, (h - 6) / 88); q.drawImage(im, T[0] + mx - 56 - FROM[0], T[1] + my - 44 - FROM[1], 112, 88, x + (w - 112 * f) / 2, y + (h - 88 * f) / 2, 112 * f, 88 * f); q.strokeRect(x, y, w, h) }
  return c;
}
// ---- the dice ----
// Where the two dice are, t seconds into a roll. They come from the near side, bounce off the far one and stop in the middle. x, y: from 0 to 1 across the table, h: how high, frame: which of the rolling pictures, or -1 once they lie still
function dice(t, no) {
  const seed = i => { const v = Math.sin(no * 12.9898 + i * 78.233) * 43758.5453; return v - Math.floor(v) }; return [0, 1].map(i => {
    const T0 = ROLL - .25 + i * .15, u = Math.min(1, t / T0), e = 1 - (1 - u) ** 2, W = .62, sx = .6 + i * .12, wx = .42 + i * .2 + seed(i) * .06, rx = .4 + i * .2 + (seed(i + 2) - .5) * .05, ry = .5 + (seed(i + 4) - .5) * .12, wy = .16, a = e < W ? e / W : (e - W) / (1 - W), x = e < W ? sx + (wx - sx) * a : wx + (rx - wx) * a, y = e < W ? 1.12 + (wy - 1.12) * a : wy + (ry - wy) * a;
    return { x, y, h: Math.abs(Math.sin(e < W ? a * Math.PI * 2 : a * Math.PI * 2)) * (1 - e) * .5, frame: u >= 1 ? -1 : Math.floor(e * 26 + i * 3) % 8, spin: u >= 1 ? 0 : (1 - u) * 5, wall: e >= W } })
}
const pic = (q, im, n, x, y, w, h = w * ART[n][3] / ART[n][2]) => q.drawImage(im, ...ART[n], x, y, w, h);
// both dice on the table L. size: how wide one is
function drawDice(q, im, L, t, no, d, size) {
  const at = dice(t, no); q.imageSmoothingEnabled = true; q.imageSmoothingQuality = 'high'; at.forEach((o, i) => { const x = L.x + L.w * o.x, y = L.y + L.h * o.y, w = size * (1 + o.h * .6); q.fillStyle = '#0006'; q.beginPath(); q.ellipse(x + size * .06, y + size * .4, size * .5 * (1 - o.h * .5), size * .2 * (1 - o.h * .5), 0, 0, 7); q.fill(); q.save(); q.translate(x, y - o.h * size * 1.6); if (o.frame >= 0) { q.rotate(o.spin); pic(q, im, 'r' + o.frame, -w * .54, -w * .54, w * 1.08) } else pic(q, im, 'd' + d[i], -w / 2, -w * .55, w); q.restore() }); return at;
}
return { CHIPS, TOP, BETS, ROLL, SHOW, HIST, ODDS, NUMS, PASS, DONT, COME, ODD, TAPS, SPOTS, ART, FOOT, OFFAT, roll, fate, settle, after, open, called, call, bot, pack, guest, read, locked, stuck, total, layout, spot, shape, chipAt, touched, table, dice, drawDice, pic, flip };
})();
if (typeof module !== 'undefined') module.exports = Craps;
