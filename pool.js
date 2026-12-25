// Pool at Coco's: the table, how balls roll, the rules of 8-ball, the computer player and what's shared online. Then Coco's itself: the room and
// the building on the map. The screens are in game.js. Lengths are in table dots: 200 long, 100 across, and x runs from the end you break at.
// Two phones each roll the same shot by themselves, so everything here has to come out exactly the same on both: no random numbers while balls
// roll, a fixed time step, our own sine, and balls that rest on tenths of a dot. A shot is shared with where every ball was before it
if (typeof module !== 'undefined') module.exports = {};
const Pool = (() => {
const L = 200, W = 100, R = 2.9, STEP = 1 / 240, SPOT = [50, 50], FOOT = [146, 50], TOP = 330, LOW = 36;
const POCKETS = [[-.8, -.8, 6.5], [100, -2.2, 5], [200.8, -.8, 6.5], [-.8, 100.8, 6.5], [100, 102.2, 5], [200.8, 100.8, 6.5]], MOUTH = 4.7;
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

// ---- the pictures, made dot by dot so they stay 16 bit: few colors, hard edges, dithered shading ----
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k)), BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], DARK = [20, 18, 36], CREAM = [255, 250, 240], DIGITS = ['75557', '26227', '71747', '71717', '55711', '74717', '74757', '71111', '75757', '75717'];
function paint(w, h, f) { const c = document.createElement('canvas'), q = c.getContext('2d'); c.width = w; c.height = h; const D = q.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = f(x, y, BAYER[(y & 3) * 4 + (x & 3)] / 16 + .03); if (k) { const i = (y * w + x) * 4; D.data[i] = k[0]; D.data[i + 1] = k[1]; D.data[i + 2] = k[2]; D.data[i + 3] = 255 } } q.putImageData(D, 0, 0); return c }
const balls = {};
function ball(q, n, x, y, r) {
  r = Math.max(3, Math.round(r)); const c = balls[n + ',' + r] ??= (() => {
    const base = rgb(color(n)), tones = c => [mix(c, DARK, .5), mix(c, DARK, .22), c, mix(c, CREAM, .38)], A = tones(base), B = tones(CREAM), s = r * 2 + 4, m = r + 1.5, big = r >= 7, u = r >= 13 ? 2 : 1, txt = String(n), tw = (txt.length * 4 - 1) * u, disc = big ? Math.max(tw / 2 + 1.5, 3.6 * u) : r * .42;
    return paint(s, s, (X, Y, t) => { const a = X - m, b = Y - m, d = Math.hypot(a, b); if (d > r + 1.2) return null; if (d > r) return DARK; const na = a / r, nb = b / r, l = 1.5 - Math.hypot(na + .38, nb + .42) * 1.15, k = Math.max(0, Math.min(2, Math.floor(l * 2 + t))); if (Math.hypot(na + .42, nb + .46) < .2) return [255, 255, 255];
      if (n && d < disc) { if (big) { const i = Math.floor((a + tw / 2) / u), j = Math.floor((b + 2.5 * u) / u), g = Math.floor(i / 4), e = i % 4; if (i >= 0 && g < txt.length && j >= 0 && j < 5 && e < 3 && DIGITS[txt[g]][j] >> 2 - e & 1) return DARK } return CREAM } const T = n > 8 && Math.abs(nb) > .58 || !n ? B : A; return T[k + (k === 2 && l > 1.25 ? 1 : 0)] });
  })(); q.drawImage(c, Math.round(x - c.width / 2), Math.round(y - c.height / 2));
}
let kept = null;
// X, Y: where the cloth's corner is on the screen. s: how big a table dot is. tall: the table stands on end, and you break from the bottom. Drawn two screen dots to a pixel
function table(q, X, Y, s, tall, logo) {
  const key = [s, tall, !!logo].join(), w = (tall ? W : L) * s, h = (tall ? L : W) * s, m = Math.round(8 * s / 2) * 2; if (kept?.key !== key) {
    const U = s / 2, o = m / 2, cw = Math.round(w / 2), ch = Math.round(h / 2), wood = ['#4a2716', '#6d3d1e', '#945a2c', '#bb7c42', '#dca566'].map(rgb), cloth = ['#0c4a66', '#14789a', '#1c8fae', '#28a8c4', '#5fcfe0'].map(rgb), gold = ['#8a5a10', '#ffc81e', '#ffe98a'].map(rgb), diamonds = []; for (let i = 1; i < 8; i++) if (i !== 4) diamonds.push([i * 25, -4.6], [i * 25, 104.6]); for (let i = 1; i < 4; i++) diamonds.push([-4.6, i * 25], [204.6, i * 25]);
    let mark = null; if (logo) { const W0 = Math.min(logo.box[2], Math.round(Math.min(cw, ch * 1.6) * .8)), H0 = Math.round(W0 * logo.box[3] / logo.box[2]), c = document.createElement('canvas'), g = c.getContext('2d'); c.width = cw; c.height = ch; g.imageSmoothingEnabled = false; g.drawImage(logo.im, ...logo.box, Math.round((cw - W0) / 2), Math.round((ch - H0) / 2), W0, H0); mark = g.getImageData(0, 0, cw, ch).data }
    const c = paint(cw + o * 2 + 2, ch + o * 2 + 2, (px, py, t) => {
      const a = px - o - 1, b = py - o - 1, x = (tall ? ch - b : a) / U, y = (tall ? a : b) / U, out = Math.max(-a, a - cw + 1, -b, b - ch + 1), ex = Math.min(px, cw + o * 2 + 1 - px), ey = Math.min(py, ch + o * 2 + 1 - py), edge = Math.min(ex, ey); if (ex + ey < 3) return null; if (!edge || ex + ey === 3) return DARK;
      for (const [hx, hy, r] of POCKETS) { const d = Math.hypot(x - hx, y - hy), big = r > 6 ? 5.2 : 4.3; if (d < big) return d < big - 1.6 ? [8, 6, 14] : DARK; if (d < big + 1.5 && out > 0) return gold[d < big + .7 ? 0 : a + b < cw / 2 ? 2 : 1] }
      if (out > 0) { if (diamonds.some(([p, q]) => Math.abs(p - x) + Math.abs(q - y) < 1.1)) return gold[2]; if (out <= Math.max(1, Math.round(1.6 * U))) return out === 1 ? DARK : cloth[py < ch / 2 ? 0 : 1]; const lit = ex <= ey ? px < cw / 2 : py < ch / 2, g = Math.sin((ex < ey ? py : px) * .35 + Math.floor(edge) * 2.1); return wood[edge === 1 ? lit ? 4 : 1 : g > .75 ? 1 : g + t > .7 ? 2 : lit ? 3 : 2] }
      if (mark && mark[(b * cw + a) * 4 + 3]) { const i = (b * cw + a) * 4, v = mark[i] + mark[i + 1] + mark[i + 2]; if (v > 90) return v > 380 ? [40, 160, 190] : [32, 148, 178]; return cloth[1] }
      if (Math.abs(x - 50) < .35) return cloth[4]; if (Math.hypot(x - FOOT[0], y - FOOT[1]) < 1) return cloth[4]; const shade = Math.min(a, b, cw - a, ch - b) < 2 * U ? .4 : .62 + .3 * (1 - Math.hypot((a - cw / 2) / cw, (b - ch / 2) / ch) * 1.7); return cloth[shade > t ? 2 : 1] });
    kept = { key, c, o: m + 2 };
  }
  q.imageSmoothingEnabled = false; q.drawImage(kept.c, Math.round(X - kept.o), Math.round(Y - kept.o), kept.c.width * 2, kept.c.height * 2);
}
// a cue w thick at its end, from the tip at x,y back along the way it points, in square dots
function stick(q, x, y, dx, dy, len, w) { for (const o of [2, 0]) for (let t = 0; t < len; t += 2) { const u = t / len, r = Math.round((w * (.45 + .55 * u) + o * 1.4) / 2) * 2; q.fillStyle = o ? '#141224' : u < .02 ? '#3aa8f2' : u < .05 ? '#ffffff' : u < .62 ? '#dca566' : u < .66 ? '#ffc81e' : u < .92 ? '#b0142a' : '#141224'; q.fillRect(Math.round((x + dx * t - r / 2) / 2) * 2, Math.round((y + dy * t - r / 2) / 2) * 2, r, r) } }
return { L, W, R, STEP, SPOT, CLOCK, LEVELS, POCKETS, start, shoot, step, place, free, legal, group, left, onEight, look, pick, angle, pack, read, load, ball, table, stick, color, kind };
})();

// ---------- Coco's, by the bike park ----------
// img/cocoroom.webp: the wall of the room with what stands in front of it, all Erick's, three pixels to a room dot. cocoroom.py makes it and leaves the signs blank.
// The game writes on them. img/cocos.webp has the name on the pool table.
// The building on the map is Erick's, img/cocohouse.webp, cut by cocohouse.py: 3.2 pixels to a map dot.
const Coco = (() => {
const ID = 'cocos', W = 816, WALL = 130, FEET = 164, DOOR = 48, SLOT = 761, UP = [0, 512, 1299, 138], FLOOR = [0, 652, 1354, 192], HOUSE = [0, 0, 384, 172], LOGO = [318, 168, 152, 72], AT = { x: 865, y: 338, sign: [865, 283] };
if (typeof SPOTART !== 'undefined') SPOTART.cocos = HOUSE;
const SPOT = ['cocos', 805, 287.5], near = (x, y) => x > 846 && x < 884 && y > 322 && y < 357;
// X, Y: where the wall's foot starts on the screen. z: how big a room dot is, best a whole number. h: how far down the floor goes
function draw({ q, X, Y, z, T, h, im }) {
  const R = (x, y, w, H, c) => { const a = Math.round(X + x * z), b = Math.round(Y + (y - WALL) * z); q.fillStyle = c; q.fillRect(a, b, Math.round(X + (x + w) * z) - a, Math.round(Y + (y + H - WALL) * z) - b) };
  const say = (s, x, y, size, c) => { q.font = `400 ${Math.round(size * z)}px 'Jersey 20','Trebuchet MS',sans-serif`; q.textAlign = 'center'; q.lineJoin = 'round'; q.lineWidth = size * z / 5; q.strokeStyle = '#141224'; q.strokeText(s, X + x * z, Y + (y - WALL) * z); q.fillStyle = c; q.fillText(s, X + x * z, Y + (y - WALL) * z) }, top = Math.min(0, WALL - Y / z), deep = h / z;
  // the wall's boards going on up and the floor going on down, on a tall phone, each a strip that repeats
  const strip = ([sx, sy, w, H], y) => { for (let x = 0; x < W; x += w / 3) { const n = Math.min(w, (W - x) * 3), a = Math.round(X + x * z), b = Math.round(Y + (y - WALL) * z); q.drawImage(im, sx, sy, n, H, a, b, Math.round(X + (x + n / 3) * z) - a, Math.round(Y + (y + H / 3 - WALL) * z) - b) } };
  q.save(); q.imageSmoothingEnabled = z !== 3; q.imageSmoothingQuality = 'high'; for (let y = WALL; y < WALL + deep; y += FLOOR[3] / 3) strip(FLOOR, y); for (let y = 0; y > top; y -= UP[3] / 3) strip(UP, y - UP[3] / 3);
  if (top < 0) { for (let y = -12; y > top; y -= 54) { R(0, y - 1, W, 9, '#141224'); R(0, y, W, 7, '#6d3d1e'); R(0, y, W, 1, '#bb7c42'); R(0, y + 6, W, 1, '#4a2716') } for (const x of [384, 424]) { R(x - 1, top, 3, 1 - top, '#141224'); for (let y = 0; y > top; y -= 4) R(x, y - 2, 1, 3, '#e0a526') } }
  R(174, 157, 34, 2, '#fff3d6'); q.drawImage(im, 0, 0, W * 3, 510, Math.round(X), Math.round(Y - WALL * z), Math.round(W * z), Math.round(170 * z));
  for (let i = 0; i * 9 < W; i++) { const y = Math.round(1 + Math.sin(i * 9 % 72 / 72 * Math.PI) * 5), on = Math.sin(T * 2 + i * 1.7) > -.6; if (i) for (let k = 0; k < 9; k += 3) R(i * 9 - 8 + k, y, 3, 1, '#141224'); R(i * 9 - 1, y, 4, 5, '#141224'); R(i * 9, y + 1, 2, 3, on ? ['#ffc81e', '#ff7a6b', '#9be86a', '#8fdcff'][i % 4] : '#5a5470'); if (on) R(i * 9, y + 1, 1, 1, '#ffffff') }
  say('WELCOME', 48, 24, 9, '#fff3d6'); say('DARTS', 192.5, 75.5, 8, '#ffd23e'); say('POOL', 404, 36, 9, '#fff3d6'); say('COCO\'S', 582, 47, 21, '#fff3d6'); say('SLOTS', 761, 31, 19, '#ffd23e'); q.restore();
}
return { ID, W, WALL, FEET, DOOR, SLOT, LOGO, AT, SPOT, near, draw };
})();
if (typeof module !== 'undefined') module.exports = Pool;
