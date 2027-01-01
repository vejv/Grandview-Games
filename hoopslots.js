'use strict';
// The basketball slot machine at Coco's: five reels, three rows and 1, 5, 10 or 15 lines, by the same line rules as the fishing one (rules in fishslots.js). Only game coins, which can't be bought or cashed in.
// What's different: three or more Buzzer Beaters anywhere start a game in the arena on top of the machine. The ball comes from the left and the right in turn, and each shot is pure luck. A make pays
// free spins or coins, and three makes in a row are a Hot Streak, HOT coins whatever the bet. The whole thing is decided the moment the reels start; the arena only shows it.
// check() counts every way it can go, so the odds shown to players are always the true ones. If you change anything here, look at back() for small and large bets. It's well over the other machines' 1.02, because Erick wants the game about once in 50 spins with its prizes as they are (2026-12-28).
// Free spins have more Buzzer Beaters, so one game can lead to the next: Erick's 4th Quarter Comeback (2027-01-01)
const HoopSlots = (() => {
const NAMES = ['Trophy', 'Ring', 'Jersey', 'Sneaker', 'Hoop', 'Foam Finger', 'Court', 'Whistle', 'Basketball', 'Buzzer Beater'], WILD = 8, BUZZER = 9, { LINES, BETS, PATHS, COLORS, chance } = FishSlots;
// for each picture: times the line's bet for 2, 3, 4 and 5 in a row from the left. The Basketball stands in for any of them. It's only on the three middle reels
const PAYS = [[4, 40, 100, 1000], [3, 30, 60, 175], [3, 25, 50, 125], [2, 12, 30, 100], [2, 9, 20, 75], [2, 7, 15, 60], [1, 5, 12, 50], [1, 4, 10, 40]];
// never the same picture twice within three stops, so a window never shows two of one on a reel. Each reel has one Buzzer Beater
const REELS = [[0, 5, 7, 6, 4, 3, 7, 5, 6, 4, 7, 3, 1, 6, 7, 4, 2, 6, 5, 7, 9, 6], [4, 6, 7, 3, 2, 5, 7, 6, 0, 1, 4, 2, 3, 6, 8, 4, 5, 1, 0, 9, 7, 5], [7, 2, 5, 0, 7, 4, 3, 6, 1, 7, 4, 5, 6, 2, 4, 9, 3, 8, 0, 5, 6, 1], [1, 5, 0, 9, 4, 2, 5, 6, 4, 7, 8, 6, 3, 1, 4, 7, 5, 2, 0, 7, 6, 3], [4, 6, 5, 7, 4, 6, 5, 7, 4, 6, 1, 7, 3, 6, 9, 7, 3, 5, 6, 0, 7, 2]];
// a few spins are lucky ones, as on the fishing machine, so nothing on a line is much rarer than 1 in 5,000. The last one is a Buzzer Beater on all five reels
const LUCK = [[0, 5, 2880], [1, 5, 2880], [2, 5, 2880], [3, 5, 2660], [4, 5, 1290], [5, 5, 1290], [0, 4, 1340], [1, 4, 1340], [2, 4, 1340], [BUZZER, 0, 150]];
// on a free spin, the three middle reels have a second Buzzer Beater: these stops change to one. So a game won on free spins can lead straight to another, the 4th Quarter Comeback
const SECOND = [null, 7, 4, 15, null], HOT_REELS = REELS.map((r, i) => r.map((s, j) => j === SECOND[i] ? BUZZER : s));
const R5 = FishSlots.rules(REELS, PAYS, WILD, LUCK), FREE = FishSlots.rules(HOT_REELS, PAYS, WILD, LUCK), { STOPS } = R5, on = free => free ? FREE : R5;
// ---------- the Buzzer Beater game ----------
const NEED = 3, SHOTS = { 3: 5, 4: 7, 5: 10 }, HOT = 500, STREAK = 3;      // how many shots 3, 4 and 5 Buzzer Beaters give
// what a make can pay: free spins, or times the whole bet. OF: the chances, out of 20. Half of the shots go in
const OF = 20, PRIZES = [{ free: 2, w: 5 }, { free: 3, w: 3 }, { free: 5, w: 2 }, { x: 2, w: 5 }, { x: 5, w: 3 }, { x: 10, w: 2 }];
const buzzers = (stops, free) => stops.map((s, i) => [1, 0, -1].findIndex(d => on(free).at(i, s + d) === BUZZER));      // the row it shows in on each reel, or -1. free: on a free spin
function game(n, roll = chance) {                       // l: from the left. how: which way a miss bounces
  let streak = 0; return Array.from({ length: n }, (_, i) => {
    const s = { l: i % 2 === 0, make: roll(2) === 1, how: roll(2) }; if (!s.make) { streak = 0; return s } let k = roll(OF), p = 0; while (k >= PRIZES[p].w) k -= PRIZES[p++].w;
    s.free = PRIZES[p].free || 0; s.x = PRIZES[p].x || 0; s.run = ++streak; if (streak === STREAK) { s.hot = 1; streak = 0 } return s });
}
// bet: for every line. n: all the coins it pays. line: the part from the lines. free: the free spins it adds
const coins = (s, all) => (s.x || 0) * all + (s.hot ? HOT : 0);
// was: this is a free spin. comeback: a game won on one
function spin(lines, bet, was = false, roll = chance) {
  const r = on(was).spin(lines, roll), found = buzzers(r.stops, was).filter(v => v >= 0).length, shots = found >= NEED ? game(SHOTS[found], roll) : null, line = r.x * bet;
  return { ...r, shots, comeback: was && !!shots, line, n: line + (shots || []).reduce((s, q) => s + coins(q, lines * bet), 0), free: (shots || []).reduce((s, q) => s + (q.free || 0), 0) };
}
// free spins still to play are kept in the save as equip.xh, "how many,lines,bet" with places in LINES and BETS, so closing the page doesn't lose them
const read = s => { const m = /^(\d{1,3}),([0-3]),([0-3])$/.exec(s || ''); return m && +m[1] ? { n: +m[1], lines: +m[2], per: +m[3] } : null }, write = f => f?.n ? [Math.min(999, f.n), f.lines, f.per].join() : '';
// back(lines, bet): how much comes back in the long run with that place in LINES and that many coins on a spin. It's more for a small bet, because a Hot Streak pays the same on all of them
// start: a game comes once in this many spins, and again: in this many free ones. comeback: how many games lead to another one on their free spins
let known; function check() {
  if (known) return known; const hots = n => { let sum = 0; for (let m = 0; m < 2 ** n; m++) { let k = 0; for (let i = 0; i < n; i++) { k = m >> i & 1 ? k + 1 : 0; if (k === STREAK) { sum++; k = 0 } } } return sum / 2 ** n };
  const avg = k => PRIZES.reduce((s, p) => s + (p[k] || 0) * p.w, 0) / OF, side = R => { const c = R.check(), find = c.show(BUZZER), o = { c, start: 0, x: 0, free: 0, hot: 0 }; for (const n of [3, 4, 5]) { const s = SHOTS[n]; o.start += find[n]; o.x += find[n] * s / 2 * avg('x'); o.free += find[n] * s / 2 * avg('free'); o.hot += find[n] * hots(s) } return { ...o, find } };
  const a = side(R5), b = side(FREE), pays = (o, l, bet) => o.c.back[l] + o.x + o.hot * HOT / bet;
  // the chance that none of a game's free spins starts another
  const none = n => (.5 + PRIZES.reduce((s, p) => s + p.w * (1 - b.start) ** (p.free || 0), 0) / OF / 2) ** SHOTS[n], comeback = 1 - [3, 4, 5].reduce((s, n) => s + a.find[n] * none(n), 0) / a.start;
  return known = { ...a.c, start: 1 / a.start, again: 1 / b.start, comeback, streak: hots(SHOTS[3]), five: 1 / a.find[5], back: (l, bet) => pays(a, l, bet) + a.free * pays(b, l, bet) / (1 - b.free) };
}
// ---------- the picture, img/hoopslot.webp: Erick's machine, arena and pictures, three picture dots to a machine dot, made by hoopslot.py ----------
const SIZE = [213, 380], DOWNTO = 258, MACHINE = [0, 0, 640, 1140], SMALL = [650, 0, 188, 336], ARENA = [650, 350, 459, 120], FRONT = [650, 480, 459, 120], BALL = [650, 610, 72, 72], VIEW = [30.7, 21, 153, 40], sym = s => [s * 133, 1144, 132, 90];
const WINDOW = { sym, LEFT: 28, WIDE: 158, TOP: 117.2, HIGH: 67 };
const BULBS = [[161, 236], [161, 182], [197, 145], [257, 108], [339, 91], [417, 89], [496, 91], [573, 108], [631, 145], [666, 182], [666, 236]].map(([x, y]) => [(x - 93) / 3, (y - 51) / 3]);
// how long a shot takes, how long a comeback is cheered before the first one, and when in it the ball gets to the rim
const LAND = .85, COMEBACK = 3.8, long = s => s.hot ? 4 : 2.1;
// where the ball is u seconds into a shot, in arena dots. in: it's going through the net
const RIM = [76.5, 19];
function ball(s, u) {
  const d = s.l ? 1 : -1, from = RIM[0] - d * 86, to = s.make ? [RIM[0], RIM[1] - 8] : [RIM[0] + d * (s.how ? 11 : -11), RIM[1] - 8], arc = (a, b, k, up) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - up * 4 * k * (1 - k)];
  if (u < LAND) return { p: arc([from, 36], to, u / LAND, 14), turn: d * u * 7 }; const v = u - LAND;
  return s.make ? { p: [RIM[0], to[1] + 26 * v + 70 * v * v], turn: d * (LAND * 7 + v), in: v > .1 } : { p: arc(to, [to[0] + d * (s.how ? 34 : -34), 56], v / .8, 9), turn: d * (LAND * 7 + (s.how ? 6 : -6) * v) };
}
// the arena. mini: { shots, i, t }, t in seconds into shot i, or below 0 before it. Without one, the hoop just waits
function arena({ q, X, Y, z, im, T, all, mini }, { R, pic, say }) {
  const [x0, y0, w, h] = VIEW; q.save(); q.beginPath(); q.rect(X + x0 * z, Y + y0 * z, w * z, h * z); q.clip(); pic(ARENA, x0, y0, w, h); const s = mini?.shots[mini.i], u = mini ? mini.t : -1;
  if (s && u >= 0) {
    const b = ball(s, u), S = 15, hot = (mini.shots[mini.i - 1]?.run || 0) === STREAK - 1 && !mini.shots[mini.i - 1].hot, put = (b, k = 1) => { q.save(); q.translate(X + (x0 + b.p[0]) * z, Y + (y0 + b.p[1]) * z); q.rotate(b.turn); q.drawImage(im, ...BALL, -S * k * z / 2, -S * k * z / 2, S * k * z, S * k * z); q.restore() };
    // one away from a Hot Streak, the ball burns
    if (hot) for (let i = 7; i > 0; i--) { const v = u - i * .035; if (v < 0 || v > LAND) continue; const p = ball(s, v).p, a = 11 - i * 1.2, j = Math.sin(T * 40 + i * 9) * 1.5; R(x0 + p[0] - a / 2, y0 + p[1] - a / 2 + j, a, a, i > 5 ? '#c8280e' : i > 2 ? '#ff7a1a' : '#ffd23e') }
    if (b.p[1] < 60) put(b);
  }
  const shake = s?.make && u > LAND + .1 && u < LAND + .6 ? Math.sin((u - LAND) * 30) * .8 : 0; pic(FRONT, x0, y0 + Math.max(0, shake), w, h);
  if (mini) mini.shots.forEach((o, i) => { const done = i < mini.i || i === mini.i && u > LAND, c = !done ? '#3a3658' : o.make ? '#3fd15a' : '#e8283a', x = x0 + 4 + i * 6; R(x - .8, y0 + 33.2, 5.6, 5.6, i === mini.i ? '#ffffff' : '#141224'); R(x, y0 + 34, 4, 4, c) });
  // a game won on a free spin
  if (s && mini.comeback && u < -.3) { const p = Math.min(1, (u + COMEBACK) / .25), lit = Math.sin(T * 14) > 0; R(x0, y0, w, h, '#141224e0'); say('4TH QUARTER', x0 + w / 2, y0 + 18, 17 * p + 1, lit ? '#ffffff' : '#7ff0ff', 140); say('COMEBACK!', x0 + w / 2, y0 + 35, 19 * p + 1, lit ? '#ff8a2a' : '#ffd23e', 140) }
  if (s && u > LAND) {
    const v = u - LAND, up = Math.min(1, v / .25), side = s.l ? 119 : 34, f = s.free ? [`+${s.free}`, 'free spins'] : [`+${s.x * all}`, 'coins'];
    if (!s.make) say('Miss', x0 + side, y0 + 24, 12, '#c9c4e0', 60); else if (!s.hot || v < .9) { say(f[0], x0 + side, y0 + 27 - 7 * up, 17, s.free ? '#7ff0ff' : '#ffd23e', 60); say(f[1], x0 + side, y0 + 36 - 7 * up, 9, '#ffffff', 60) }
    else { const p = Math.min(1, (v - .9) / .2), on = Math.sin(T * 14) > 0; R(x0, y0, w, h, '#141224a0'); say('HOT STREAK!', x0 + w / 2, y0 + 21, 19 * p + 1, on ? '#ffffff' : '#ff8a2a', 130); say(`+${HOT} coins`, x0 + w / 2, y0 + 35, 13 * p + 1, '#ffd23e', 120) }
  }
  q.restore();
}
// the same as the fishing machine's, mini: what arena() shows, and free: on a free spin's reels. all: the whole bet. bells: boxes round the Buzzer Beaters
function draw(o) {
  const { q, X, Y, z, im, pos, coins, bet, won, T = 0, party = false, big = false, note = '', bells = false, mini, free = false } = o, B = FishSlots.brush(q, X, Y, z, im), { R, pic, say } = B, { LEFT, WIDE, TOP, HIGH } = WINDOW;
  q.save(); q.imageSmoothingEnabled = true; q.imageSmoothingQuality = 'high'; const flash = (party || bells) && Math.sin(T * 14) > 0; arena({ q, X, Y, z, im, T, all: bet, mini }, B); FishSlots.reels(o, { ...WINDOW, at: on(free).at }, B, flash);
  if (bells) buzzers(pos.map(Math.round), free).forEach((r, i) => { if (r < 0) return; const w = WIDE / 5, h = HIGH / 3, x = LEFT + i * w + 1, y = TOP + r * h + .5; for (const [a, b, c, d] of [[0, 0, w - 2, 1.8], [0, h - 2.8, w - 2, 1.8], [0, 0, 1.8, h - 1], [w - 3.8, 0, 1.8, h - 1]]) R(x + a, y + b, c, d, flash ? '#ffffff' : '#ff4d5e') });
  pic(MACHINE, 0, 0); const step = Math.floor(T * (big || bells || mini ? 14 : 3)); BULBS.forEach(([x, y], i) => { if ((i + step) % 3) { q.fillStyle = '#7a3c08a0'; q.beginPath(); q.arc(X + x * z, Y + y * z, 5.4 * z, 0, 7); q.fill() } });
  say(note, 106.7, 98.3, 16, (big || bells) && flash ? '#ffffff' : '#ffd23e', 154); const num = (n, x) => say(String(n), x, 210.5, 13, '#ff5a48', 40);
  for (const [s, x] of [['Coins', 52.4], ['Bet', 106.7], ['Win', 161.4]]) say(s, x, 200, 7.5, '#ffe0a0'); num(coins, 52.4); num(bet, 106.7); if (!won || !party || flash || won.steady) num(won?.n ?? 0, 161.4); q.restore();
}
return { NAMES, WILD, BUZZER, LINES, BETS, PATHS, COLORS, PAYS, REELS, HOT_REELS, STOPS, NEED, SHOTS, HOT, STREAK, PRIZES, SIZE, DOWNTO, SMALL, LAND, COMEBACK, long, sym, on, buzzers, game, coins, spin, read, write, check, draw };
})();
if (typeof module !== 'undefined') module.exports = HoopSlots;
