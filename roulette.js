'use strict';
// Roulette at Coco's: where a bet can go and what it pays, the wheel, the computer players, what is shared online, and the pictures of the wheel, the table and the bets.
// Only game coins, which can't be bought or cashed in. The screen, the coins and who runs the wheel are under "roulette" in game.js.
const Roulette = (() => {
// ---- all the numbers to change ----
const CHIPS = [1, 5, 10, 25, 50, 100], TOP = 500, BETS = 15, SPIN = 6.6, SHOW = 5, HIST = 9;      // TOP: the most on one spin. BETS: seconds the others have once a friend is ready. SPIN and SHOW: how long the wheel turns, and how long the result stays up
// one zero, and the numbers in the order they have on a real wheel
const ORDER = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26], REDS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]), color = n => n ? REDS.has(n) ? 'red' : 'black' : 'green';
function chance(n) { const b = new Uint32Array(1), top = 2 ** 32 - 2 ** 32 % n; do crypto.getRandomValues(b); while (b[0] >= top); return b[0] % n }      // every number equally likely
const spin = () => chance(37);

// ---- the board ----
// It's 14 long and 5 deep: u runs from the zero to the "2 to 1" ends, v from the row of 3, 6, 9 to the red and black. A phone held upright turns it on end.
// Every place a bet can go: { k: the kind, nums: what it covers, u, v: where its chips lie, box: its square, if it has one }. A place's spot in this list is what's shared online, so add new ones at the end
const at = (c, r) => c * 3 + 3 - r, SPOTS = [], find = new Map(), add = (k, nums, u, v, box, n) => { nums = [...nums].sort((a, b) => a - b); find.set(k + ':' + nums, SPOTS.length); SPOTS.push({ k, nums, u, v, box, n }) }, range = (a, b, f = () => true) => Array.from({ length: b - a + 1 }, (_, i) => a + i).filter(f);
add('one', [0], .5, 1.5, [0, 0, 1, 3], '0'); for (let n = 1; n < 37; n++) { const c = Math.floor((n - 1) / 3), r = 2 - (n - 1) % 3; add('one', [n], c + 1.5, r + .5, [c + 1, r, 1, 1], String(n)) }
for (let c = 0; c < 12; c++) for (let r = 0; r < 3; r++) { add('two', c ? [at(c, r), at(c - 1, r)] : [0, at(0, r)], c + 1, r + .5); if (r < 2) add('two', [at(c, r), at(c, r + 1)], c + 1.5, r + 1) }
for (let c = 0; c < 12; c++) add('street', [0, 1, 2].map(r => at(c, r)), c + 1.5, 3); add('street', [0, 2, 3], 1, 1); add('street', [0, 1, 2], 1, 2);
for (let c = 1; c < 12; c++) for (let r = 0; r < 2; r++) add('corner', [at(c, r), at(c, r + 1), at(c - 1, r), at(c - 1, r + 1)], c + 1, r + 1); add('corner', [0, 1, 2, 3], 1, 3);
for (let c = 1; c < 12; c++) add('six', range(c * 3 - 2, c * 3 + 3), c + 1, 3);
for (let i = 0; i < 3; i++) add('dozen', range(i * 12 + 1, i * 12 + 12), i * 4 + 3, 3.5, [i * 4 + 1, 3, 4, 1], `${i * 12 + 1} to ${i * 12 + 12}`);
for (let r = 0; r < 3; r++) add('column', range(1, 36, n => n % 3 === (3 - r) % 3), 13.5, r + .5, [13, r, 1, 1], '2 to 1');
[['low', range(1, 18), '1 to 18'], ['even', range(1, 36, n => n % 2 === 0), 'Even'], ['red', [...REDS], 'Red'], ['black', range(1, 36, n => !REDS.has(n)), 'Black'], ['odd', range(1, 36, n => n % 2), 'Odd'], ['high', range(19, 36), '19 to 36']].forEach(([k, l, n], i) => add(k, l, i * 2 + 2, 4.5, [i * 2 + 1, 4, 2, 1], n));
// a win pays 36 for each coin divided by how many numbers it covers, the bet included. With one zero on the wheel, 36 of every 37 come back over time
const back = (i, bet, num) => SPOTS[i].nums.includes(num) ? bet * 36 / SPOTS[i].nums.length : 0, pays = i => 36 / SPOTS[i].nums.length - 1, total = bets => { let n = 0; for (const b of bets.values()) n += b; return n }, won = (bets, num) => { let n = 0; for (const [i, b] of bets) n += back(i, b, num); return n };
const spotOf = (k, nums) => find.get(k + ':' + nums.sort((a, b) => a - b)) ?? -1;
// which place is touched at u, v. Near a line it's the numbers on both sides of it, and near a crossing all those around it. eu, ev: how near, in squares
function touch(u, v, eu = .24, ev = .24) {
  if (u < 0 || u > 14 || v < 0 || v > 5) return -1; const box = SPOTS.findIndex(s => s.box && u >= s.box[0] && u <= s.box[0] + s.box[2] && v >= s.box[1] && v <= s.box[1] + s.box[3]); if (u > 13 || v > 3 + ev * .7 || u < 1 - eu) return box;
  const line = (x, e) => Math.abs(x - Math.round(x)) < e ? Math.round(x) : -1, b = line(u, eu), h = line(v, ev), c = Math.min(11, Math.max(0, Math.floor(u - 1))), r = Math.min(2, Math.floor(v)), across = b >= 1 && b <= 12, cu = across ? b - 1 : -1;
  if (h === 3) { if (across && cu === 0) return spotOf('corner', [0, 1, 2, 3]); return across ? spotOf('six', range(cu * 3 - 2, cu * 3 + 3)) : spotOf('street', [0, 1, 2].map(r => at(c, r))) }
  if (h === 1 || h === 2) { if (across && cu === 0) return spotOf('street', h === 1 ? [0, 2, 3] : [0, 1, 2]); return across ? spotOf('corner', [at(cu, h - 1), at(cu, h), at(cu - 1, h - 1), at(cu - 1, h)]) : spotOf('two', [at(c, h - 1), at(c, h)]) }
  return across ? spotOf('two', [cu ? at(cu - 1, r) : 0, at(cu, r)]) : box;
}
// what a place is called
const NAMES = { dozen: 'numbers', column: 'This whole line', low: '1 to 18', even: 'Even numbers', red: 'Red numbers', black: 'Black numbers', odd: 'Odd numbers', high: '19 to 36' }, list = l => l.length < 3 ? l.join(' and ') : l.slice(0, -1).join(', ') + ' and ' + l.at(-1);
const called = i => { const s = SPOTS[i]; return s.k === 'one' ? `Number ${s.n}` : s.k === 'dozen' ? s.n : NAMES[s.k] || (s.k === 'six' || s.k === 'street' && s.nums[0] ? `${s.nums[0]} to ${s.nums.at(-1)}` : list(s.nums)) };
// a computer player's bets: the same on everyone's page, since they come from the round's number. Each has its own favorites
function bot(no, i, room) {
  let s = (no * 7919 + i * 104729 + room % 1e6 * 31) % 2147483646 + 1; const r = n => { s = s * 48271 % 2147483647; return Math.floor(s / 2147483647 * n) }; for (let j = 0; j < 4; j++) r(2); const l = new Map(), put = (k, b) => l.set(k, (l.get(k) || 0) + b), outside = SPOTS.map((q, j) => q.nums.length > 11 ? j : -1).filter(j => j >= 0);
  if (i % 3 !== 1) put(outside[r(outside.length)], [5, 10, 10, 25][r(4)]); if (i % 3) for (let j = 0, n = 1 + r(3); j < n; j++) put(r(SPOTS.length - outside.length), [1, 5, 5, 10][r(4)]); return l;
}

// ---- online: whole numbers under n and a digit, which the database rules already take ----
// n0: 1 runs the wheel, 2 plays at someone's. n1: whose table. n2: the round, and the wheel's part of it (or whether a friend is ready). n3: the number that came up, once it's spinning. n4: the numbers before it.
// n5: 1 with computer players, 2 the one who runs it is ready, 4 the clock is running. n6 to n9: the 12 biggest bets, three to a number
const num = (v, a, b) => Number.isFinite(v) ? Math.min(b, Math.max(a, Math.floor(v))) : a, ONE = 160 * 501;
function packBets(bets) { const l = [...bets].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([i, b]) => (i + 1) * 501 + b), o = {}; for (let j = 0; j < 4; j++) o['n' + (6 + j)] = (l[j * 3] || 0) + (l[j * 3 + 1] || 0) * ONE + (l[j * 3 + 2] || 0) * ONE * ONE; return o }
function readBets(g) { const m = new Map(); let sum = 0; for (let j = 6; j < 10; j++) { let v = num(g['n' + j], 0, ONE ** 3 - 1); for (let i = 0; i < 3; i++) { const q = v % ONE, s = Math.floor(q / 501) - 1, b = q % 501; v = Math.floor(v / ONE); if (s >= 0 && s < SPOTS.length && b && sum + b <= TOP) { sum += b; m.set(s, b) } } } return m }
const pack = o => ({ n0: 1, n1: o.room, n2: o.no * 10 + o.ph, n3: o.ph ? o.num + 1 : 0, n4: o.hist.reduceRight((a, n) => a * 38 + n + 1, 0), n5: +!!o.cpu + 2 * !!o.ready + 4 * !!o.late, ...packBets(o.bets) }), guest = o => ({ n0: 2, n1: o.room, n2: o.no * 10 + !!o.ready, ...packBets(o.bets) });
function read(g) {
  const ph = num(g.n0, 0, 2), n2 = num(g.n2, 0, 1e12), o = { ph, room: num(g.n1, 0, 1e15), no: Math.floor(n2 / 10), bets: ph ? readBets(g) : new Map() }; if (ph === 2) return { ...o, ready: n2 % 10 > 0 }; if (!ph) return o;
  const hist = []; for (let v = num(g.n4, 0, 38 ** HIST - 1); v; v = Math.floor(v / 38)) if (v % 38) hist.push(v % 38 - 1); const n = num(g.n3, 0, 37) - 1, f = num(g.n5, 0, 7), p = n < 0 ? 0 : Math.min(2, n2 % 10); return { ...o, p, num: Math.max(0, n), hist, cpu: !!(f & 1), ready: !!(f & 2), late: !!(f & 4) };
}

// ---- the wheel, seen from above ----
// All Erick's but the pockets: img/roulette.webp, cut by roulette.py. The bowl ('rim') is 442 across. The ring of 37 pockets and their numbers is drawn here, in the colors of Erick's, between the bowl and the middle ('hub')
const ART = {rim:[0, 0, 442, 444], rest:[445, 0, 368, 309], blink:[0, 447, 368, 309], reach:[371, 447, 368, 309], invite:[742, 447, 368, 309], cheer:[0, 759, 368, 309], shrug:[371, 759, 368, 309], table:[0, 1071, 640, 243], side:[643, 1071, 300, 213], hub:[0, 1317, 206, 206]}, FOOT = 288;
const C = { red: '#e8261a', black: '#1b1520', green: '#1f9a46', line: '#ffe6a0', felt: '#0c7f7c' }, DEEP = { red: '#a5130f', black: '#0c090f', green: '#136b2f' }, TAU = Math.PI * 2, kept = {}, FONT = "'Jersey 20','Trebuchet MS',sans-serif", canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c };
const pic = (q, im, n, x, y, w, h = w * ART[n][3] / ART[n][2]) => q.drawImage(im, ...ART[n], x, y, w, h), smooth = q => { q.imageSmoothingEnabled = true; q.imageSmoothingQuality = 'high' };
const fontUp = () => !!document.fonts?.check?.("20px 'Jersey 20'");
// the part that turns, D pixels across the whole bowl. Kept until the size changes
function rotor(im, D) {
  const key = D + '|' + fontUp(); if (kept.rotor?.key === key) return kept.rotor.c; const k = D / 442, R = 156, S = Math.ceil(R * 2 * k), c = canvas(S, S), q = c.getContext('2d'), a = TAU / 37; smooth(q); q.translate(S / 2, S / 2); q.scale(k, k);
  const ring = (r0, r1, i) => { q.beginPath(); q.arc(0, 0, r1, (i - .5) * a - TAU / 4, (i + .5) * a - TAU / 4); q.arc(0, 0, r0, (i + .5) * a - TAU / 4, (i - .5) * a - TAU / 4, true); q.closePath() };
  ORDER.forEach((n, i) => { ring(122, 153, i); q.fillStyle = C[color(n)]; q.fill(); ring(98, 122, i); q.fillStyle = DEEP[color(n)]; q.fill() });
  q.strokeStyle = C.line; q.lineWidth = 1.4; for (let i = 0; i < 37; i++) { q.save(); q.rotate((i + .5) * a); q.beginPath(); q.moveTo(0, -100); q.lineTo(0, -153); q.stroke(); q.restore() } q.lineWidth = 3; q.strokeStyle = '#f5c13e'; for (const r of [122, 153.5]) { q.beginPath(); q.arc(0, 0, r, 0, TAU); q.stroke() }
  q.fillStyle = '#ffffff'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = `400 23px ${FONT}`; ORDER.forEach((n, i) => { q.save(); q.rotate(i * a); q.fillText(n, 0, -137); q.restore() }); pic(q, im, 'hub', -103, -103, 206); kept.rotor = { key, c }; return c;
}
// where the ball is, t seconds into a spin that ends on n: { a: how far around, clockwise from the top, r: how far from the middle, turn: the wheel's own, down: it's in its pocket }
const DROP = SPIN - .9;
function ball(t, n, no) {
  const turn = no * 2.4 % TAU + Math.min(t, SPIN + SHOW) * .55, home = turn + ORDER.indexOf(n) / 37 * TAU, u = Math.min(1, t / DROP); if (u >= 1) return { a: home, r: 111, turn, down: true, left: 0 };
  const left = 7.5 * TAU * (1 - u) ** 1.9, f = Math.max(0, (u - .66) / .34), r = 167 + (111 - 167) * f * f * (3 - 2 * f) + (f > .35 ? Math.abs(Math.sin((f - .35) / .65 * Math.PI * 3)) * (1 - f) * 26 : 0); return { a: home - left, r, turn, down: false, left };
}
// the whole wheel, its middle at x, y and D across. b: what ball() gave, or nothing for no ball. dots: how many of the screen's dots make one of the game's
function wheel(q, im, x, y, D, turn, b, dots = 1) {
  smooth(q); const k = D / 442, c = rotor(im, Math.round(D * dots)), w = 312 * k; pic(q, im, 'rim', x - 220.5 * k, y - 221.5 * k, D); q.save(); q.translate(x, y); q.rotate(turn); q.drawImage(c, -w / 2, -w / 2, w, w); q.restore(); if (!b) return;
  const X = x + Math.sin(b.a) * b.r * k, Y = y - Math.cos(b.a) * b.r * k, r = 8.5 * k; q.fillStyle = '#14122488'; q.beginPath(); q.arc(X + 2.5 * k, Y + 3.5 * k, r, 0, TAU); q.fill(); q.fillStyle = '#141224'; q.beginPath(); q.arc(X, Y, r + 1.6 * k, 0, TAU); q.fill(); q.fillStyle = '#f4f1ea'; q.beginPath(); q.arc(X, Y, r, 0, TAU); q.fill(); q.fillStyle = '#ffffff'; q.beginPath(); q.arc(X - r * .3, Y - r * .3, r * .4, 0, TAU); q.fill();
}

// ---- the table, seen from above ----
// Erick's wooden rail and cloth from the blackjack table (img/blackjack.webp), bent around a table of any size, with gold corners as on the roulette sheet. w, h: its size in pixels. rail: how wide the rail is
function table(bj, w, h, rail) {
  w = Math.round(w); h = Math.round(h); const key = [w, h, rail].join(); if (kept.table?.key === key) return kept.table.c; const DEEP = 96, LONG = 533, n = DEEP / rail, s = canvas(LONG, DEEP), f = canvas(300, 300), p = s.getContext('2d', { willReadFrequently: true }), o = f.getContext('2d', { willReadFrequently: true }); p.drawImage(bj, 243, 6, LONG, DEEP, 0, 0, LONG, DEEP); o.drawImage(bj, 300, 135, 300, 300, 0, 0, 300, 300);
  const wood = p.getImageData(0, 0, LONG, DEEP).data, felt = o.getImageData(0, 0, 300, 300).data, lip = Math.round(rail * .3), c = canvas(w, h + lip), q = c.getContext('2d'), out = q.createImageData(w, h + lip), D = out.data, R = rail * 2.1, H = Math.PI / 2, long = LONG / n / 3, G = [[20, 12, 8], [150, 88, 8], [226, 158, 22], [255, 214, 66], [255, 244, 176]];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const X = Math.abs(x + .5 - w / 2), Y = Math.abs(y + .5 - h / 2), cx = X - (w / 2 - R), cy = Y - (h / 2 - R), corner = cx > 0 && cy > 0, d = corner ? R - Math.hypot(cx, cy) : Math.min(w / 2 - X, h / 2 - Y), i = (y * w + x) * 4; if (d <= 0) continue; let r, g, b;
    if (d * n >= DEEP - 8) { const e = ((y % 600 < 300 ? y % 300 : 299 - y % 300) * 300 + (x % 600 < 300 ? x % 300 : 299 - x % 300)) * 4; r = felt[e]; g = felt[e + 1]; b = felt[e + 2] }
    else { const flat = cx > cy ? h - 2 * R : w - 2 * R, along = cx > cy ? y + .5 - h / 2 : x + .5 - w / 2, parts = Math.max(1, Math.round(flat / long)), g3 = LONG / 3, m = corner ? g3 / 2 : ((along / flat * parts + (parts % 2 ? .5 : 0)) * g3 % g3 + g3) % g3, e = (Math.floor(d * n) * LONG + Math.floor(m + (corner ? 0 : g3))) * 4; r = wood[e]; g = wood[e + 1]; b = wood[e + 2];
      if (corner) { const v = Math.min(3.99, Math.max(0, (r * .5 + g * .5) / 255 * 6.2)), j = Math.floor(v), z = v - j, t = Math.atan2(cy, cx), edge = Math.min(t, H - t) * Math.max(R - d, 1) < rail * .09, A = G[edge ? 0 : j], B = G[edge ? 0 : j + 1]; r = A[0] + (B[0] - A[0]) * z; g = A[1] + (B[1] - A[1]) * z; b = A[2] + (B[2] - A[2]) * z } }
    D[i] = r; D[i + 1] = g; D[i + 2] = b; D[i + 3] = 255;
  }
  // under it, the side of the table in darker wood
  for (let x = 0; x < w; x++) { let y = h - 1; while (y > h / 2 && !D[(y * w + x) * 4 + 3]) y--; for (let j = 1; j <= lip; j++) { const i = ((y + j) * w + x) * 4, l = j > lip * .72 ? [14, 6, 6] : [128, 52, 12]; D[i] = l[0]; D[i + 1] = l[1]; D[i + 2] = l[2]; D[i + 3] = 255 } }
  q.putImageData(out, 0, 0); kept.table = { key, c }; return c;
}
// Where the board's squares are. b: { x, y, tall, u: how long a square is, a: how deep a number is, b: how deep the bets outside are }
const deep = (b, v) => v <= 3 ? v * b.a : 3 * b.a + (v - 3) * b.b, spotAt = (b, u, v) => b.tall ? [b.x + deep(b, 5) - deep(b, v), b.y + u * b.u] : [b.x + u * b.u, b.y + deep(b, v)], boxAt = (b, [u, v, w, h]) => { const [x0, y0] = spotAt(b, u, v), [x1, y1] = spotAt(b, u + w, v + h); return [Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0)] };
function touched(b, x, y) { const l = b.tall ? y - b.y : x - b.x, d = b.tall ? b.x + deep(b, 5) - x : y - b.y, v = d <= 3 * b.a ? d / b.a : 3 + (d - 3 * b.a) / b.b; return touch(l / b.u, v, Math.min(.27, 13 / b.u), Math.min(.27, 13 / b.a)) }
function board(b, dots) {
  const key = [b.tall, b.u, b.a, b.b, dots, fontUp()].join(); if (kept.board?.key === key) return kept.board; const m = 4, W = b.tall ? deep(b, 5) : b.u * 14, H = b.tall ? b.u * 14 : deep(b, 5), c = canvas((W + m * 2) * dots, (H + m * 2) * dots), q = c.getContext('2d'), z = { ...b, x: m, y: m }; q.scale(dots, dots); q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineJoin = 'round';
  for (const s of SPOTS) if (s.box) { const [x, y, w, h] = boxAt(z, s.box), X = x + w / 2, Y = y + h / 2, hue = s.k === 'one' ? C[color(+s.n)] : ''; if (hue) { q.fillStyle = hue; q.fillRect(x, y, w, h); q.fillStyle = '#ffffff1c'; q.fillRect(x, y, w, Math.min(4, h * .12)) } else { q.fillStyle = '#06494a66'; q.fillRect(x, y, w, h) }
    q.strokeStyle = C.line; q.lineWidth = 2; q.strokeRect(x, y, w, h); if (s.k === 'red' || s.k === 'black') { const r = Math.min(w * .36, h * .36, 22); q.beginPath(); q.moveTo(X - r * 1.35, Y); q.lineTo(X, Y - r); q.lineTo(X + r * 1.35, Y); q.lineTo(X, Y + r); q.closePath(); q.fillStyle = C[s.k]; q.fill(); q.stroke(); continue }
    let f = s.k === 'one' ? Math.min(h * .82, w * .78, 34) : Math.min(h * .6, 23); q.font = `400 ${f}px ${FONT}`; const t = q.measureText(s.n).width; if (t > w - 8) { f *= (w - 8) / t; q.font = `400 ${f}px ${FONT}` } q.fillStyle = '#fff8e6'; q.fillText(s.n, X, Y + f * .04) }
  return kept.board = { key, c, m, W, H };
}
// a bet: the chip for its biggest part, with all of it written on top
function chip(q, bj, n, x, y, r) { let i = CHIPS.length - 1; while (i && CHIPS[i] > n) i--; smooth(q); q.drawImage(bj, ...Blackjack.ART['chip' + i], x - r, y - r, r * 2, r * 2); const s = String(n); q.font = `400 ${Math.round(r * (s.length > 2 ? .84 : 1.1))}px ${FONT}`; q.textAlign = 'center'; q.textBaseline = 'alphabetic'; q.fillStyle = '#141224'; q.fillText(s, x, y + r * (s.length > 2 ? .3 : .37)) }
return { CHIPS, TOP, BETS, SPIN, SHOW, HIST, DROP, ORDER, SPOTS, C, ART, FOOT, color, spin, back, pays, total, won, touch, called, bot, pack, guest, read, pic, ball, wheel, table, board, spotAt, boxAt, touched, chip };
})();
if (typeof module !== 'undefined') module.exports = Roulette;
