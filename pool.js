// Pool at Coco's: the table, how balls roll, the rules of 8-ball, the computer player and what's shared online. Then Coco's itself: the room and
// the building on the map. The screens are in game.js. Lengths are in table dots: 200 long, 100 across, and x runs from the end you break at.
// Two phones each roll the same shot by themselves, so everything here has to come out exactly the same on both: no random numbers while balls
// roll, a fixed time step, our own sine, and balls that rest on tenths of a dot. A shot is shared with where every ball was before it
if (typeof module !== 'undefined') module.exports = {};
const Pool = (() => {
const L = 200, W = 100, R = 2.9, STEP = 1 / 240, SPOT = [50, 50], FOOT = [146, 50], TOP = 330, LOW = 36;
// each pocket: where a ball falls in, how near is near enough, and the middle of its hole in the picture
const POCKETS = [[-.8, -.8, 6.5, -3.4, -4], [100, -2.2, 5, 100, -5], [200.8, -.8, 6.5, 203.4, -4], [-.8, 100.8, 6.5, -3.4, 104], [100, 102.2, 5, 100, 105], [200.8, 100.8, 6.5, 203.4, 104]], MOUTH = 4.7;
const COLORS = ['#fffaf0', '#ffc81e', '#2458d8', '#e0202c', '#7a35c8', '#ff7a1e', '#1f8f4a', '#8f1f2c', '#17151f'], color = n => COLORS[n > 8 ? n - 8 : n];
const CLOCK = 45, LEVELS = [{ n: 'Easy', sd: 2.3 }, { n: 'Medium', sd: 1 }, { n: 'Hard', sd: .32 }];
const sin = a => { a %= 6.283185307179586; if (a > 3.141592653589793) a -= 6.283185307179586; if (a < -3.141592653589793) a += 6.283185307179586; if (a > 1.5707963267948966) a = 3.141592653589793 - a; if (a < -1.5707963267948966) a = -3.141592653589793 - a; const q = a * a; return a * (1 - q / 6 * (1 - q / 20 * (1 - q / 42 * (1 - q / 72 * (1 - q / 110 * (1 - q / 156)))))) }, cos = a => sin(a + 1.5707963267948966);
const tenth = v => Math.round(v * 10) / 10, seeded = s => () => (s = (s * 48271) % 2147483647) / 2147483647, speed = p => LOW + (TOP - LOW) * p * p;

// a new game. no: its number, which both players know, so they rack the same balls and agree on who breaks
function start(no) {
  const r = seeded(no % 2147483646 + 1), b = Array.from({ length: 16 }, () => ({ x: 0, y: 0, vx: 0, vy: 0, in: false })), l = [1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]] }
  l.splice(4, 0, 8); const solid = n => n < 8; if (solid(l[10]) === solid(l[14])) { const j = l.findIndex((n, i) => i < 10 && n !== 8 && solid(n) !== solid(l[10])); [l[14], l[j]] = [l[j], l[14]] }
  let k = 0; for (let row = 0; row < 5; row++) for (let i = 0; i <= row; i++) { const q = b[l[k++]]; q.x = tenth(FOOT[0] + row * R * 1.76); q.y = tenth(FOOT[1] + (i - row / 2) * R * 2.06) } [b[0].x, b[0].y] = SPOT;
  return { b, turn: no % 2, own: 0, hand: true, brk: true, seq: 0, moving: false, over: false, win: -1, ev: [] };
}
// own: 0 while the table is open, 1 if player 0 has the solids, 2 if player 0 has the stripes. group: 'a' solids, 'b' stripes
const kind = n => n === 8 ? '8' : n < 8 ? 'a' : 'b', group = (g, i) => !g.own ? '' : (g.own === 1) === (i === 0) ? 'a' : 'b', left = (g, i) => { const k = group(g, i); return k ? g.b.map((_, n) => n).filter(n => n && kind(n) === k && !g.b[n].in) : [] };
const onEight = (g, i) => !!g.own && !left(g, i).length;
// which balls may be hit first
const legal = (g, i = g.turn) => g.b.map((_, n) => n).filter(n => n && !g.b[n].in && (g.brk || (!g.own ? n !== 8 : onEight(g, i) ? n === 8 : kind(n) === group(g, i))));
const free = (g, x, y) => x >= R && x <= L - R && y >= R && y <= W - R && g.b.every((q, n) => !n || q.in || Math.hypot(q.x - x, q.y - y) > R * 2 + .1);
// the cue ball in hand: as near as it can go to x,y. The break is from behind the line
function place(g, x, y) { x = Math.max(R, Math.min(g.brk ? SPOT[0] : L - R, x)); y = Math.max(R, Math.min(W - R, y)); for (let r = 0; r < 60; r += 1.5) for (let a = 0; a < 6.28; a += .5) { const X = tenth(x + cos(a) * r), Y = tenth(y + sin(a) * r); if ((!g.brk || X <= SPOT[0]) && free(g, X, Y)) { g.b[0].x = X; g.b[0].y = Y; g.b[0].in = false; return true } } return false }
// ang: hundredths of a degree, pow: thousandths
function shoot(g, ang, pow) { const a = ang / 18000 * 3.141592653589793, v = speed(pow / 1000), q = g.b[0]; q.vx = cos(a) * v; q.vy = sin(a) * v; g.moving = true; g.seq++; g.hand = false; g.t = 0; g.clear = onEight(g, g.turn); g.first = 0; g.down = [] }
function step(g) {
  const b = g.b; let on = false; g.t += STEP;
  for (const q of b) if (!q.in && (q.vx || q.vy)) { const v = Math.sqrt(q.vx * q.vx + q.vy * q.vy), n = v - (30 + v * .42) * STEP; if (n <= 0) q.vx = q.vy = 0; else { q.vx *= n / v; q.vy *= n / v; q.x += q.vx * STEP; q.y += q.vy * STEP; on = true } }
  for (let i = 0; i < 16; i++) { const p = b[i]; if (p.in) continue; for (let j = i + 1; j < 16; j++) { const q = b[j]; if (q.in || !(p.vx || p.vy || q.vx || q.vy)) continue; const dx = q.x - p.x, dy = q.y - p.y, d2 = dx * dx + dy * dy; if (d2 >= R * R * 4 || !d2) continue;
    const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, lap = (R * 2 - d) / 2, rel = (p.vx - q.vx) * nx + (p.vy - q.vy) * ny; p.x -= nx * lap; p.y -= ny * lap; q.x += nx * lap; q.y += ny * lap; if (rel <= 0) continue; const k = rel * .975; p.vx -= nx * k; p.vy -= ny * k; q.vx += nx * k; q.vy += ny * k; if (!i && !g.first) g.first = j; if (rel > 4) g.ev.push({ k: 'hit', v: rel }) } }
  for (let i = 0; i < 16; i++) { const q = b[i]; if (q.in) continue; const h = POCKETS.find(([x, y, r]) => (q.x - x) * (q.x - x) + (q.y - y) * (q.y - y) < r * r); if (h) { q.in = true; q.vx = q.vy = 0; g.down.push(i); g.ev.push({ k: 'in', n: i, x: q.x, y: q.y, p: h }); continue }
    const side = q.x - 100 < MOUTH && q.x - 100 > -MOUTH; if (q.x < R && q.vx < 0 || q.x > L - R && q.vx > 0) { if (q.vx > 20 || q.vx < -20) g.ev.push({ k: 'rail', v: Math.abs(q.vx) }); q.x = q.x < R ? R : L - R; q.vx *= -.78; q.vy *= .96 } if (!side && (q.y < R && q.vy < 0 || q.y > W - R && q.vy > 0)) { if (q.vy > 20 || q.vy < -20) g.ev.push({ k: 'rail', v: Math.abs(q.vy) }); q.y = q.y < R ? R : W - R; q.vy *= -.78; q.vx *= .96 } }
  if (!on || g.t > 25) return settle(g); return null;
}
// everything has stopped: what the shot meant. Returns what to say
function settle(g) {
  g.moving = false; for (const q of g.b) { q.vx = q.vy = 0; q.x = tenth(Math.max(R, Math.min(L - R, q.x))); q.y = tenth(Math.max(R, Math.min(W - R, q.y))) }
  const i = g.turn, down = g.down.filter(n => n), scratch = g.b[0].in, was = group(g, i), brk = g.brk; let why = scratch ? 'Scratch!' : !g.first ? 'Missed everything!' : !brk && (g.clear ? g.first !== 8 : was ? kind(g.first) !== was : g.first === 8) ? g.first === 8 ? 'Hit the 8 too soon!' : 'Hit the wrong ball!' : ''; const e = { i, why, down, again: false, took: '' }; g.brk = false;
  if (down.includes(8)) { if (brk) { const q = g.b[8]; q.in = false; [q.x, q.y] = FOOT; for (let k = 0; k < 30 && g.b.some((o, n) => n !== 8 && !o.in && Math.hypot(o.x - q.x, o.y - q.y) < R * 2); k++) q.x = tenth(FOOT[0] + 12 - k * 3) } else { g.over = true; g.win = g.clear && !why ? i : 1 - i; if (scratch) { g.b[0].in = false; place(g, ...SPOT) } return e } }
  const mine = down.filter(n => n !== 8); if (!g.own && !brk && !why && mine.length) { const k = kind(mine[0]); g.own = (k === 'a') === (i === 0) ? 1 : 2; e.took = k }
  e.again = !why && (brk ? mine.length > 0 : mine.some(n => kind(n) === group(g, i))); if (!e.again) g.turn = 1 - i; if (why) { g.hand = true; if (scratch) { g.b[0].in = false; place(g, ...SPOT) } } return e;
}
// where the cue ball would touch something, going from x,y at angle a (radians): { x, y, n: the ball it hits, or 0 for a cushion }
function look(g, a, x = g.b[0].x, y = g.b[0].y) {
  const c = Math.cos(a), s = Math.sin(a); let best = Infinity, hit = 0; g.b.forEach((q, n) => { if (!n || q.in) return; const dx = q.x - x, dy = q.y - y, t = dx * c + dy * s, d = Math.abs(dx * s - dy * c); if (t <= 0 || d >= R * 2) return; const u = t - Math.sqrt(R * R * 4 - d * d); if (u < best) { best = u; hit = n } });
  if (!hit) best = Math.min(c > 0 ? (L - R - x) / c : c < 0 ? (R - x) / c : Infinity, s > 0 ? (W - R - y) / s : s < 0 ? (R - y) / s : Infinity); return { x: x + c * best, y: y + s * best, n: hit, d: best };
}
const clear = (g, x0, y0, x1, y1, skip) => { const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1; return g.b.every((q, n) => { if (!n || q.in || n === skip) return true; const t = Math.max(0, Math.min(d, ((q.x - x0) * dx + (q.y - y0) * dy) / d)); return Math.hypot(x0 + dx / d * t - q.x, y0 + dy / d * t - q.y) >= R * 2 - .05 }) };
// the best shot from x,y: { a, pow, v: how good }
function best(g, x, y) {
  let top = null; for (const n of legal(g)) for (const [px, py, pr] of POCKETS) {
    const q = g.b[n], X = Math.max(1, Math.min(L - 1, px)), Y = Math.max(1, Math.min(W - 1, py)), d2 = Math.hypot(X - q.x, Y - q.y) || 1, ux = (X - q.x) / d2, uy = (Y - q.y) / d2, gx = q.x - ux * R * 2, gy = q.y - uy * R * 2, d1 = Math.hypot(gx - x, gy - y) || 1, cut = ((gx - x) * ux + (gy - y) * uy) / d1; if (cut < .22 || gx < R * .8 || gx > L - R * .8 || gy < R * .8 || gy > W - R * .8 || pr < 6 && Math.abs(uy) < .55) continue;
    if (!clear(g, x, y, gx, gy, n) || !clear(g, q.x, q.y, X, Y, n)) continue; const v = cut * cut / (18 + d2) / (40 + d1); if (!top || v > top.v) top = { a: Math.atan2(gy - y, gx - x), v, pow: Math.min(1, Math.max(.3, Math.sqrt((Math.sqrt(66 * (d1 + d2 / (cut * cut)) + 900) + 22) / TOP))) } }
  return top;
}
function pick(g, level) {
  const c = g.b[0], gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(Math.random() * 6.283); let x = c.x, y = c.y, s = null; if (g.brk) { y = 38 + Math.random() * 24; place(g, 48, y); return { a: Math.atan2(FOOT[1] - c.y, FOOT[0] - c.x) + gauss() * .008, pow: .93 + Math.random() * .07 } }
  if (g.hand) { for (let i = 0; i < [6, 25, 70][level]; i++) { const X = R + Math.random() * (L - R * 2), Y = R + Math.random() * (W - R * 2); if (!free(g, X, Y)) continue; const q = best(g, X, Y); if (q && (!s || q.v > s.v)) { s = q; x = X; y = Y } } if (s) { place(g, x, y); s = best(g, c.x, c.y) || s } } else s = best(g, x, y);
  if (!s) { const l = legal(g).map(n => ({ q: g.b[n], n, d: Math.hypot(g.b[n].x - c.x, g.b[n].y - c.y) })).sort((a, b) => a.d - b.d), t = l.find(o => clear(g, c.x, c.y, o.q.x, o.q.y, o.n)) || l[0]; s = { a: t ? Math.atan2(t.q.y - c.y, t.q.x - c.x) : Math.random() * 6, pow: .55 }; if (t && !clear(g, c.x, c.y, t.q.x, t.q.y, t.n)) for (const [mx, my] of [[t.q.x, -t.q.y], [t.q.x, 2 * W - t.q.y], [-t.q.x, t.q.y], [2 * L - t.q.x, t.q.y]]) { const a = Math.atan2(my - c.y, mx - c.x), h = look(g, a); if (!h.n) { s.a = a; s.pow = .7; break } } }
  return { a: s.a + gauss() * LEVELS[level].sd * Math.PI / 180, pow: Math.min(1, s.pow * (1 + gauss() * .05)) };
}
const angle = a => { const n = Math.round(a / Math.PI * 18000) % 36000; return n < 0 ? n + 36000 : n };
// ---- online: whole numbers with two letter names that start with 0, which the database rules already allow ----
const num = (v, a, b) => Number.isFinite(v) ? Math.min(b, Math.max(a, Math.floor(v))) : a, BIG = 2 ** 21;
// the table, as eight numbers of two balls each, and the state of the rules
function pack(g) { const one = q => q.in ? 2047 * 1024 : Math.round(q.x * 10) * 1024 + Math.round(q.y * 10), o = { 'yj': g.turn + g.own * 10 + (g.hand ? 100 : 0) + (g.brk ? 1000 : 0) }; for (let i = 0; i < 8; i++) o['y' + 'klmnopqr'[i]] = one(g.b[i * 2]) * BIG + one(g.b[i * 2 + 1]); return o }
function read(g) {
  const s = num(g['yj'], 0, 9999), b = []; for (const k of 'klmnopqr') { const v = num(g['y' + k], 0, 2 ** 42 - 1); for (const q of [Math.floor(v / BIG), v % BIG]) { const x = Math.floor(q / 1024); b.push(x > 2000 ? { in: true, x: 0, y: 0 } : { in: false, x: x / 10, y: Math.min(1000, q % 1024) / 10 }) } }
  return { ph: num(g['ya'], 0, 3), room: num(g['yb'], 0, 1e15), pal: num(g['yc'], 0, 1e15), no: num(g['yd'], 0, 1e7), beat: num(g['ye'], 0, 100), aim: num(g['yf'], 0, 35999), seq: num(g['yg'], 0, 1e5), ang: num(g['yh'], 0, 35999), pow: num(g['yi'], 0, 1000), cue: [num(g['ys'], 0, 2000) / 10, num(g['yt'], 0, 1000) / 10], turn: Math.min(1, s % 10), own: Math.min(2, Math.floor(s / 10) % 10), hand: Math.floor(s / 100) % 10 === 1, brk: Math.floor(s / 1000) === 1, b };
}
// take a friend's table as it was before their shot
function load(g, q) { q.b.forEach((o, i) => Object.assign(g.b[i], { x: o.x, y: o.y, in: o.in, vx: 0, vy: 0 })); g.turn = q.turn; g.own = q.own; g.hand = q.hand; g.brk = q.brk; g.seq = q.seq - 1; g.over = false }

// ---- the pictures, all Erick's. The balls and the cue are img/poolballs.webp, cut by cocoballs.py ----
function ball(q, n, x, y, r, im) { q.imageSmoothingEnabled = true; q.imageSmoothingQuality = 'high'; r = Math.max(3, r) * 1.06; q.drawImage(im, n * 64, 0, 64, 64, x - r, y - r, r * 2, r * 2) }
// Erick's table, img/pooltable.webp, cut by cocotop.py at 6.78 pixels to a table dot, with the name for its cloth below it.
// X, Y: where the cloth's corner is on the screen. s: how big a table dot is. tall: the table stands on end, and you break from the bottom
const DOTS = 6.78, EDGE = [126 / DOTS, 120 / DOTS], TABLE = [0, 0, 1609, 922], NAME = [0, 926, 714, 320];
function table(q, X, Y, s, tall, im) {
  q.save(); q.imageSmoothingEnabled = true; q.imageSmoothingQuality = 'high'; q.translate(X, Y); if (tall) { q.translate(0, L * s); q.rotate(-Math.PI / 2) } q.scale(s, s); q.drawImage(im, ...TABLE, -EDGE[0], -EDGE[1], TABLE[2] / DOTS, TABLE[3] / DOTS);
  q.save(); q.translate(L / 2, W / 2); if (tall) q.rotate(Math.PI / 2); const w = tall ? 80 : 92, h = w * NAME[3] / NAME[2]; q.drawImage(im, ...NAME, -w / 2, -h / 2, w, h); q.restore();
  q.fillStyle = '#ffffff50'; q.fillRect(SPOT[0] - .25, 0, .5, W); q.beginPath(); q.arc(...FOOT, 1, 0, 7); q.fill(); q.restore();
}
// a cue, from the tip at x,y back along the way it points
function stick(q, x, y, dx, dy, len, im) { q.save(); q.imageSmoothingEnabled = true; q.imageSmoothingQuality = 'high'; q.translate(x, y); q.rotate(Math.atan2(dy, dx)); q.drawImage(im, 0, 66, 700, 32, 0, -len * .0225, len, len * .045); q.restore() }
return { L, W, R, STEP, SPOT, CLOCK, LEVELS, POCKETS, start, shoot, step, place, free, legal, group, left, onEight, look, pick, angle, pack, read, load, ball, table, stick, EDGE, color, kind };
})();

// ---------- Coco's, by the bike park ----------
// All Erick's pictures. img/cocoroom.webp, made by cocoinside.py, has 3 pixels to a room dot: THINGS, what hangs or stands in the room, blank where a
// name is written; LOW, the wall from the stripe down; FLOOR; and LOGO, the Coco's lettering. The boards above the stripe are the garage's, img/room.webp.
// Past the room's ends goes plain wall, so the view can go on until no button covers the rider.
// The building on the map is img/cocohouse.webp, cut by mapbuildings.py: 3.2 pixels to a map dot
const Coco = (() => {
const ID = 'cocos', W = 860, WALL = 130, SLOT = 687, TABLES = 396, DICE = 165, POKER = 430, ROUL = 695, POOL = DICE, CARDS = POKER, PAI = ROUL, beside = (x, l) => l.map(d => x + d), STOOLS = beside(CARDS, [-54, -18, 18, 54]), SEATS6 = beside(POKER, [-85, -51, -17, 17, 51, 85]), PSTOOLS = beside(PAI, [-85, -51, -17, 17, 51, 85]), ROULZ = TABLES, RSPOTS = beside(ROUL, [-42, -14, 14, 42, -70, 70]), DICEZ = TABLES, DSPOTS = beside(DICE, [-42, -14, 14, 42, -70, 70]), LOW = [0, 703, 1299, 213], FLOOR = [580, 499, 1354, 192], SMALL = [650, 310, 208, 336], HOUSE = [0, 0, 384, 196], LOGO = [1940, 499, 456, 182], AT = { x: 865, y: 338, sign: [858, 266] };
if (typeof SPOTART !== 'undefined') SPOTART.cocos = HOUSE;
// its front steps are level with the bike park's gate, and the same kind of walk (WALK in img/spots.webp) leads down to the road, where you stop to go in
const SPOT = ['cocos', 789.7, 268.5], WALK = { from: [182, 565, 38, 46], at: [859, 323, 11.9, 17.1] }, near = (x, y) => x > 846 && x < 884 && y > 322 && y < 357;
// The tables stand in two rows of three, as far from the walls as from each other: craps, Texas Hold'em and roulette in front, and pool, blackjack and pai gow poker right behind them.
// A row needs about 140 dots of floor behind it, or the dealers there hide what stands in the next one.
// The room, as rooms.js wants it. art.im is every picture, given by game.js. The blue boards go above the stripe and the wood below it
const art = { im: {} }, POOLAT = [POOL, 230], CARDZ = 215, PAIZ = 218, POKERZ = TABLES, D = 470, thing = (p, box, x, y, w) => p.pic(art.im.cocoroom, box, x, y, w), sign = (p, s, x, y, w, size) => { thing(p, [2064, 0, 240, 146], x - w / 2, y, w); p.say(s, x, y + w * .35, size, '#ffd23e') };
// a game's name in the middle of its table's front, y dots down. The letters are .6 of their size tall
const front = (p, s, x, y, size) => p.say(s, x, y + size * .3, size, '#ffd23e');
const blink = (T, n, was = '') => Blackjack.ART[(T && (T + n) % (4.3 + n * .4) < .14 ? 'blink' : 'rest') + was], stool = (x, z) => ({ x, z, w: 23, tall: 0, flat: 1, draw: p => { p.R(x - 11, 129, 22, 2, '#5a321888'); p.pic(art.im.blackjack, Blackjack.ART.stool, x - 11.5, 130 - 23 * 160 / 99, 23) } });
// the dealer behind a card table, sized to the riders. y: where the hands rest, .78 of the picture's width down it
const dealer = (p, im, box, x, y) => p.pic(im, box, x - 26.5, y - 41.5, 53);
const room = { id: ID, W, D, door: [14, 100], start: [57, 52], solid: [[322, 490, 40, 66]],
  floor: () => ({ im: art.im.cocoroom, box: FLOOR, wide: 1354 / 3, loose: 1 }), walls: () => [[art.im.room, ROOMART.w[2], ROOMART.w[2][4], 60], [art.im.cocoroom, LOW, 433, WALL, 1]], key: () => '',
  back(p) {
    thing(p, [9, 105, 250, 279], 14, 34, 86); thing(p, [2064, 0, 240, 146], 30, 1, 54); p.say('WELCOME', 57, 20.5, 10); thing(p, [262, 0, 250, 329], 116, 6, 84); thing(p, [518, 97, 177, 166], 222, 34, 60); p.say('DARTS', 252, 86.5, 8); thing(p, [720, 92, 266, 184], 540, 30, 88);
    sign(p, 'SLOTS', 757, -2, 78, 17);
  },
  left(p) { const w = [720, 92, 266, 184]; thing(p, w, 40, 32, 92); thing(p, [1122, 0, 240, 293], 168, 6, 96); p.say('POOL', 217, 110, 9.5); thing(p, [989, 114, 120, 203], 290, 26, 52); thing(p, w, 362, 32, 92) },
  right(p) { for (const x of [60, 186, 312]) thing(p, [720, 92, 266, 184], x, 32, 92) },
  things: () => THINGS_IN, spots: () => SPOTS };
const THINGS_IN = [
  { x: 405, z: 38, w: 215, tall: 118, solid: [298, 512, 0, 38], draw: p => thing(p, [1397, 64, 567, 329], 297.5, 5.3, 215) }, ...[333, 381, 429, 477].map(x => stool(x, 64)),
  { x: SLOT, z: 26, w: 60, tall: 100, solid: [SLOT - 31, SLOT + 31, 0, 26], draw: p => p.pic(art.im.slots, SMALL, SLOT - 31, 30, 64) }, { x: SLOT + 70, z: 26, w: 58, tall: 104, solid: [SLOT + 39, SLOT + 101, 0, 26], draw: p => p.pic(art.im.fishslot, [650, 0, 188, 336], SLOT + 40, 22.8, 60) },
  { x: SLOT + 140, z: 26, w: 58, tall: 104, solid: [SLOT + 109, SLOT + 171, 0, 26], draw: p => p.pic(art.im.hoopslot, HoopSlots.SMALL, SLOT + 110, 22.8, 60) },
  { x: POOLAT[0], z: POOLAT[1], w: 190, tall: 62, solid: [POOL - 93, POOL + 93, POOLAT[1] - 38, POOLAT[1]], draw: p => thing(p, [1013, 363, 379, 124], POOL - 95, 68, 190) },
  // the blackjack table and the Texas Hold'em table. The monkey deals from behind each, in purple and blue at blackjack and in Erick's first red and teal ('0') at Texas Hold'em
  { x: CARDS, z: CARDZ - 24, w: 60, tall: 80, flat: 1, draw(p, T) { dealer(p, art.im.blackjack, blink(T, 0), CARDS, 98.7) } }, { x: CARDS, z: CARDZ, w: 160, tall: 48, solid: [CARDS - 78, CARDS + 78, CARDZ - 26, CARDZ + 1], draw(p) { p.pic(art.im.blackjack, Blackjack.ART.stand, CARDS - 80, 80.3, 160); front(p, 'BLACKJACK', CARDS, 105.4, 14) } }, ...STOOLS.map(x => stool(x, CARDZ + 24)),
  { x: POKER, z: POKERZ - 24, w: 60, tall: 94, flat: 1, draw(p, T) { dealer(p, art.im.blackjack, blink(T, 2, '0'), POKER, 74.7) } },
  { x: POKER, z: POKERZ, w: 194, tall: 76, solid: [POKER - 97, POKER + 97, POKERZ - 32, POKERZ + 1], draw(p) { const A = Blackjack.ART, im = art.im.blackjack; p.pic(art.im.poker, Poker.ART.side, POKER - 97, 51, 194); for (const [i, x] of [[1, -40], [4, -26], [0, 23], [2, 37]]) p.pic(im, A['chip' + i], POKER + x - 5, 63, 10); for (const x of [-8, 1]) p.pic(im, A.back, POKER + x, 62, 8); front(p, 'TEXAS HOLD\'EM', POKER, 105, 15) } }, ...SEATS6.map(x => stool(x, POKERZ + 26)),
  // the pai gow poker table, with the monkey in gold and red
  { x: PAI, z: PAIZ - 24, w: 60, tall: 94, flat: 1, draw(p, T) { dealer(p, art.im.paigow, PaiGow.ART[T && (T + 2.3) % 4.8 < .14 ? 'blink' : 'rest'], PAI, 74.7) } },
  { x: PAI, z: PAIZ, w: 194, tall: 76, solid: [PAI - 97, PAI + 97, PAIZ - 32, PAIZ + 1], draw(p) { const A = Blackjack.ART, im = art.im.blackjack; p.pic(art.im.paigow, PaiGow.ART.side, PAI - 97, 53, 194); for (const [i, x] of [[3, -50], [0, 45]]) p.pic(im, A['chip' + i], PAI + x - 5, 63, 10); for (const x of [-30, -24, -4, 2, 8, 14, 20]) p.pic(im, A.back, PAI + x, 62, 8); front(p, 'PAI GOW POKER', PAI, 105, 14) } }, ...PSTOOLS.map(x => stool(x, PAIZ + 26)),
  // the roulette table, with the monkey in green and navy
  { x: ROUL, z: ROULZ - 24, w: 60, tall: 94, flat: 1, draw(p, T) { dealer(p, art.im.roulette, Roulette.ART[T && (T + 3.1) % 4.6 < .14 ? 'blink' : 'rest'], ROUL, 75.7) } },
  { x: ROUL, z: ROULZ, w: 194, tall: 74, solid: [ROUL - 97, ROUL + 97, ROULZ - 32, ROULZ + 1], draw(p) { p.pic(art.im.roulette, Roulette.ART.table, ROUL - 97, 56.5, 194); front(p, 'ROULETTE', ROUL, 109.5, 14) } },
  // the craps table, with the monkey in orange and gray
  { x: DICE, z: DICEZ - 24, w: 60, tall: 94, flat: 1, draw(p, T) { dealer(p, art.im.craps, Craps.ART[T && (T + 1.7) % 4.9 < .14 ? 'blink' : 'rest'], DICE, 75.7) } },
  { x: DICE, z: DICEZ, w: 194, tall: 74, solid: [DICE - 97, DICE + 97, DICEZ - 32, DICEZ + 1], draw(p) { p.pic(art.im.craps, Craps.ART.side, DICE - 97, 56.5, 194); front(p, 'CRAPS', DICE, 112.6, 13) } }];
const SPOTS = [{ id: 'out', box: [14, 100, 0, 8], b: 'Leave', pic: 'door' }, { id: 'darts', box: [222, 282, 0, 8], b: 'Darts', pic: 'dart', say: 'Darts' }, { id: 'slots', box: [SLOT - 26, SLOT + 26, 0, 26], b: 'Play', pic: 'slot', say: 'Coco\'s Classic slots' }, { id: 'fishslots', box: [SLOT + 44, SLOT + 96, 0, 26], b: 'Play', pic: 'slot', say: 'Reel \'Em In slots' }, { id: 'hoopslots', box: [SLOT + 114, SLOT + 166, 0, 26], b: 'Play', pic: 'slot', say: 'Buzzer Beater slots' },
  { id: 'pool', box: [POOL - 93, POOL + 93, POOLAT[1] - 38, POOLAT[1]], b: 'Pool', pic: 'pool', say: 'Pool' }, { id: 'bj', box: [CARDS - 78, CARDS + 78, CARDZ - 26, CARDZ + 30], b: 'Sit', pic: 'cards', say: 'Blackjack' }, { id: 'th', box: [POKER - 103, POKER + 103, POKERZ - 32, POKERZ + 32], b: 'Sit', pic: 'cards', say: 'Texas Hold\'em' }, { id: 'pai', box: [PAI - 103, PAI + 103, PAIZ - 32, PAIZ + 32], b: 'Sit', pic: 'cards', say: 'Pai gow poker' }, { id: 'roulette', box: [ROUL - 103, ROUL + 103, ROULZ - 32, ROULZ + 32], b: 'Play', pic: 'wheel', say: 'Roulette' }, { id: 'craps', box: [DICE - 103, DICE + 103, DICEZ - 32, DICEZ + 32], b: 'Play', pic: 'dice', say: 'Craps' }];
return { ID, W, WALL, SLOT, CARDS, CARDZ, STOOLS, POKER, POKERZ, SEATS6, PAI, PAIZ, PSTOOLS, ROUL, ROULZ, RSPOTS, DICE, DICEZ, DSPOTS, LOGO, FLOOR, AT, SPOT, WALK, near, room, art };
})();
if (typeof module !== 'undefined') module.exports = Pool;
