// Pickleball at Pioneer Park, one on one or in teams of two. The rules, the ball and the computer players. Change numbers here to rebalance it. No drawing, so it can be tested by itself.
// Feet and seconds. The net is at y 0. x: across the court, y: along it, h: up. Players 0 and 2 are on the side with y below 0, 1 and 3 on the other. Every rally is worth a point, whoever served.
const Pickle = (() => {
const X = 10, Y = 22, NET = 3, KITCHEN = 7, TO = 7, G = 26, RUN = 14.5, REACH = 4.4, HOLD = .4;       // half the width and length, the net, the kitchen, points to win (by two), gravity, how fast a player is, how far they reach, how long a swing waits for the ball
const LO = .56, HI = .8, FULL = 1, CLOCK = 12;                                                        // the serve: the green part of the dial, seconds until it's full, and seconds to serve in
const LEVELS = [{ n: 'Easy', v: .58, miss: .17, wide: 3.2, late: .34 }, { n: 'Medium', v: .7, miss: .13, wide: 2.2, late: .22 }, { n: 'Hard', v: .84, miss: .1, wide: 1.4, late: .12 }];      // how fast they are, how often they miss, how far off their shots land, how long they take to see where the ball goes
const SHOTS = ['serve', 'hit', 'dink', 'lob', 'smash'];
const side = i => i % 2, end = s => s ? 1 : -1, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), WHY = ['', 'Out!', 'Into the net!', 'Two bounces!', 'Great shot!'];
function start(n = 2, level = 1, server = 0) { const m = { n, level, score: [0, 0], server, st: 'serve', wait: 1.2, clock: 0, no: 0, seq: 0, shots: 0, over: false, win: -1, why: 0, to: -1, ev: [], p: Array.from({ length: n }, () => ({ x: 0, y: 0, f: 0, vx: 0, vy: 0, swing: 0, want: null, ai: null, mv: false })), ball: null }; line(m); return m }
const ev = (m, n, i = -1) => { m.ev.push({ n, i }); if (m.ev.length > 12) m.ev.shift() };
// everyone to their place for the serve. It goes across, from the right when the server's points are even
function line(m) {
  const s = side(m.server), right = m.score[s] % 2 === 0 ? 1 : -1, e = end(s), sx = -e * right * 5; m.sx = sx; m.st = 'serve'; m.wait = 1.1; m.clock = 0; m.ball = null; m.shots = 0; m.no++;
  m.p.forEach((p, i) => { const mine = side(i) === s, first = i === m.server || !mine && (m.n < 3 || i === m.back); Object.assign(p, { x: mine ? first ? sx : -sx : first ? -sx : sx, y: end(side(i)) * (first ? Y + 1.5 : mine ? 16 : KITCHEN + 1.5), vx: 0, vy: 0, want: null, ai: null, swing: 0, pow: null }) }); if (m.n > 2) { const l = [1 - s, 3 - s]; m.p.forEach((p, i) => { if (l.includes(i)) { const deep = i === l[m.no % 2]; p.x = deep ? -sx : sx; p.y = end(1 - s) * (deep ? Y + 1.5 : KITCHEN + 1.5) } }) }
}
// where the ball is t seconds after it was hit, with its bounces: { x, y, h, n: bounces so far, gone: past the back or done }
function at(b, t) {
  let { x, y, h, vx, vy, vh } = b, n = 0; for (let k = 0; k < 4; k++) { const land = (vh + Math.sqrt(vh * vh + 2 * G * Math.max(0, h))) / G; if (b.net && n === 0 && t > b.net) { const u = b.net, X1 = x + vx * u, H = Math.max(0, h + vh * u - G * u * u / 2), d = t - u, f = Math.sqrt(2 * H / G); return { x: X1, y: -Math.sign(vy) * Math.min(1.2, d * 3), h: Math.max(0, H - G * d * d / 2), n: d > f ? 1 : 0, dead: true } } if (t <= land) return { x: x + vx * t, y: y + vy * t, h: h + vh * t - G * t * t / 2, n, vy }; x += vx * land; y += vy * land; const up = G * land - vh; h = 0; vh = up * .66; vx *= .74; vy *= .74; t -= land; n++ } return { x, y, h: 0, n, vy, dead: true };
}
const lands = b => (b.vh + Math.sqrt(b.vh * b.vh + 2 * G * b.h)) / G;
// sends the ball from where it is to a spot, in t seconds or as many more as it takes to clear the net. low: it may hit the net
function send(m, i, from, X1, Y1, t, kind, low) {
  const h = Math.max(.6, from.h), dy = Y1 - from.y, u = clamp(-from.y / dy, .02, .98); let vh, clear; for (let k = 0; k < 40; k++) { vh = (G * t * t / 2 - h) / t; clear = h + vh * t * u - G * (t * u) ** 2 / 2; if (clear > NET + .45 || low) break; t += .04 }
  const b = { x: from.x, y: from.y, h, vx: (X1 - from.x) / t, vy: dy / t, vh, t: 0, by: i, kind, seq: ++m.seq, net: 0 }; if (clear < NET + .1) b.net = t * u; take(m, b); return b;
}
// a ball that was just hit, here or on another phone
function take(m, b) { const p = m.p[b.by]; m.ball = b; m.seq = b.seq; m.st = 'rally'; m.shots++; b.no = m.shots; b.was = 0; b.lx = b.x + b.vx * lands(b); b.ly = b.y + b.vy * lands(b); if (p) { p.swing = .34; p.want = null; p.kind = b.kind; p.back = m.p[b.by] && (b.x - p.x) * -end(side(b.by)) < 0 } for (const q of m.p) q.ai = null; ev(m, SHOTS[b.kind], b.by) }
// the serve. pow: where the needle was let go. aim: a little left or right as the server sees it
function serve(m, i, pow, aim = 0, r = Math.random) {
  if (m.st !== 'serve' || m.server !== i || m.over) return false; const p = m.p[i], e = end(side(i)), green = pow >= LO && pow <= HI, deep = pow > .94 ? Y + 1.5 + r() * 2 : green ? 18.5 + r() * 2 : pow > HI ? 20.6 : 9.5 + pow * 12, x = clamp(-m.sx * .95 + clamp(aim, -1, 1) * -e * 3.6 + (green ? 0 : (r() - .5) * 2), -9.4, 9.4);
  return !!send(m, i, { x: p.x - e * 1, y: p.y, h: 2.6 }, x, -e * deep, green ? .98 : 1.2, 0, pow < .1);
}
// can this player hit the ball now? 1: yes. 0: it's too far. -1: it has to bounce first. -2: they're in the kitchen, so it has to bounce
function reach(m, i, more = 0) {
  const b = m.ball, p = m.p[i]; if (m.st !== 'rally' || !b || side(b.by) === side(i)) return 0; const q = at(b, b.t), e = end(side(i)); if (q.dead || q.n > 1 || q.y * e < -.4 || q.h > 9.2) return 0; const d = Math.hypot(q.x - p.x, (q.y - p.y) * .9); if (d > REACH + more) return 0;
  if (!q.n) { if (b.no < 3) return -1; if (Math.abs(p.y) < KITCHEN) return -2 } return 1;
}
// kind: 1 hit, 2 dink, 3 lob. Hits get faster as a rally goes on, so it can't last forever. aim: { x, y } from -1 to 1, as the player sees it. Returns the ball, or null
function swing(m, i, kind, aim, r = Math.random, bad = 0) {
  const b = m.ball, p = m.p[i], s = side(i), e = end(s), q = at(b, b.t), d = Math.hypot(q.x - p.x, (q.y - p.y) * .9) / REACH, good = 1 - clamp(d - .35, 0, .65) / .65 * .75, off = (r() - .5) * (1 - good) * 5 + (r() - .5) * bad; let x = clamp(-e * clamp(aim.x, -1, 1) * 8 + off, -14, 14), y, t; if (Math.abs(aim.x) < .2) x = clamp(q.x * .35 + off, -8, 8);
  if (kind === 1 && q.h > 5.4) { y = 15 + aim.y * 3; t = .46 + Math.abs(q.y) * .006; kind = 4 } else if (kind === 1) { y = 17 + aim.y * 3; t = .74 * Math.max(.7, 1.05 - m.shots * .015) + (1 - good) * .4 + Math.abs(q.y) * .006 } else if (kind === 2) { y = 4.4 + aim.y * 1.8; t = .72 + Math.abs(q.y) * .013 } else { y = 19 + aim.y * 1.6; t = 1.75 }
  y += (r() - .5) * bad * .8 + (1 - good) * (r() - .4) * 3.5; return send(m, i, q, x, -e * Math.max(2.2, y), t, kind, bad > 9);
}
function point(m, s, why) { if (m.st !== 'rally') return; m.score[s]++; m.st = 'point'; m.wait = 1.9; m.to = s; m.why = why; ev(m, 'point', s); const a = m.score[s], b = m.score[1 - s]; if (a >= TO && a - b >= 2 || a >= 11) { m.over = true; m.win = s } }
// who serves next: the side that won the rally, and with four players they take turns
function next(m) { const s = m.to; if (side(m.server) !== s) { m.turns ??= [0, 0]; m.server = m.n > 2 ? s + 2 * (m.turns[s]++ % 2) : s } line(m) }
// moves the ball on. judge: only the phone running the game says when a rally is over. grace(i): how much longer to wait for someone on another phone, whose hit may still be on its way
function world(m, dt, judge = true, grace = () => 0) {
  if (m.st === 'serve') { m.wait = Math.max(0, m.wait - dt); if (!m.wait) m.clock += dt; return }
  const b = m.ball; if (!b) return; b.t += dt; const q = at(b, b.t); if (q.n > b.was) { b.was = q.n; if (m.st === 'rally' || q.n < 3) ev(m, b.net ? 'net' : 'bounce') } if (b.net && b.t > b.net && !b.hush) { b.hush = 1; ev(m, 'net') }
  if (m.st === 'point') { m.wait -= dt; return } if (!judge || m.st !== 'rally') return; const s = side(b.by), o = 1 - s, first = lands(b);
  if (b.net) { if (b.t > b.net + .35) point(m, o, 2); return }
  const out = Math.abs(b.lx) > X + .15 || Math.abs(b.ly) > Y + .15 || b.ly * end(s) > 0 || b.kind === 0 && (Math.abs(b.ly) < KITCHEN - .2 || b.lx * m.sx > .4); if (out && b.t > first + grace(o)) return point(m, o, 1);
  if (!out && q.n > 1) { b.dead = (b.dead || 0) + dt; if (b.dead > grace(o)) point(m, s, b.kind > 1 || b.no > 6 ? 4 : 3) }
}
// where to be to hit this ball well: after it bounces and comes down again, or in the air when that's better. Returns { x, y, t }
function meet(m, b, i) {
  const e = end(side(i)), first = lands(b), p = m.p[i]; let best = null; for (let t = b.t + .05; t < first + 1.4; t += .06) { const q = at(b, t); if (q.dead || q.n > 1) break; if (q.y * e < .6 || q.h > 6.8 || q.h < .7) continue; if (!q.n && (b.no < 3 || Math.abs(q.y) < KITCHEN + 1.2 || Math.abs(b.ly) > Y + .8)) continue; const need = Math.max(0, Math.hypot(q.x - p.x, q.y + e * .8 - p.y) - 1.4) / (RUN * .9), c = Math.max(0, need - (t - b.t)) * 9 + Math.abs(q.h - 3.2) * .16 + (t - b.t) * .2; if (!best || c < best.c) best = { x: q.x, y: q.y + e * .8, t, c } } return best || { x: b.lx, y: b.ly + e * 3, t: first + .3, c: 9 };
}
// a computer player. Returns which way to go, { x, y }, and swings by itself
function think(m, i, dt, r = Math.random) {
  const p = m.p[i], lv = LEVELS[m.level], s = side(i), e = end(s), b = m.ball, go = (x, y, v = 1) => { const dx = x - p.x, dy = y - p.y, n = Math.hypot(dx, dy); return n < .35 ? { x: 0, y: 0 } : { x: dx / n * lv.v * v * Math.min(1, n), y: dy / n * lv.v * v * Math.min(1, n) } };
  if (m.st === 'serve') { if (m.server === i && !m.wait && m.clock > .7) serve(m, i, r() < lv.miss * .5 ? 1 : r() < .75 ? .68 : .5, (r() - .5) * 1.6, r); return { x: 0, y: 0 } } if (m.st !== 'rally' || !b) return { x: 0, y: 0 };
  const two = m.n > 2, pal = two ? m.p[(i + 2) % 4] : null, half = two ? (i < 2 ? -1 : 1) * 5 : 0;
  if (side(b.by) === s) { const deep = b.no < 3 || b.kind === 3 && false; return go(two ? half : clamp(b.lx * .25, -3, 3), e * (deep ? Y - 1 : two ? KITCHEN + 1.6 : 13)) }
  const a = p.ai ??= { wait: lv.late * (.6 + r() * .8), ...meet(m, b, i), miss: r() < lv.miss * (b.kind === 4 ? 2.2 : 1) * (1 + b.no / 14), kind: 0 };
  if (two) { const d = Math.hypot(a.x - p.x, a.y - p.y), o = meet(m, b, (i + 2) % 4), f = Math.hypot(o.x - pal.x, o.y - pal.y); if (f + (pal.human ? -2.5 : 0) < d - (i < 2 ? 0 : .01)) return go(half, e * (b.no < 3 ? Y - 2 : KITCHEN + 1.6), .8) }
  if (b.t < a.wait) return { x: 0, y: 0 }; const out = (Math.abs(b.lx) > X + .7 || Math.abs(b.ly) > Y + .7) && r() > .02; if (out && at(b, b.t).n < 1) return go(p.x, p.y);
  if (b.t >= a.t - .05 && reach(m, i) === 1) {
    const foe = m.p.filter((_, j) => side(j) !== s), left = foe.reduce((v, q) => v + q.x, 0) / foe.length, near = Math.max(...foe.map(q => Math.abs(q.y))) < 11, close = Math.abs(p.y) < 11, k = r(), kind = near && k < .16 ? 3 : close && k < .5 || !near && k < .14 ? 2 : 1, wide = r() < .35 + .2 * m.level ? (left > 0 ? -1 : 1) : r() * 2 - 1;
    swing(m, i, kind, { x: -e * wide * (.45 + r() * .5), y: r() - .5 }, r, a.miss ? r() < .5 ? 10 : 20 : lv.wide * (Math.hypot(a.x - p.x, a.y - p.y) > 2 ? 1.6 : 1)); return { x: 0, y: 0 };
  }
  return go(a.x, a.y);
}
// one player moves. go: { x, y }
function move(m, i, go, dt) {
  const p = m.p[i], e = end(side(i)), n = Math.hypot(go.x, go.y), k = n > 1 ? 1 / n : 1, wait = m.st === 'serve', a = Math.min(1, dt * 12), v = RUN * (p.swing > .16 ? .6 : 1); p.swing = Math.max(0, p.swing - dt); p.vx += (go.x * k * v - p.vx) * a; p.vy += (go.y * k * v - p.vy) * a; if (wait) { p.vx = p.vy = 0 }
  p.x = clamp(p.x + p.vx * dt, -17, 17); p.y = e * clamp(p.y * e + p.vy * e * dt, 1.4, Y + 9); p.mv = Math.hypot(p.vx, p.vy) > 1.5;
}
return { X, Y, NET, KITCHEN, TO, G, RUN, REACH, HOLD, LO, HI, FULL, CLOCK, LEVELS, SHOTS, WHY, side, end, start, line, at, lands, send, take, serve, reach, swing, point, next, world, meet, think, move };
})();
if (typeof module !== 'undefined') module.exports = Pickle;
