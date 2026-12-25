// Half court basketball: the ball, shots, steals, blocks, scoring and the computer opponent. No drawing here, so it can be tested on its own.
// One on one has two players, two on two has four. Players 0 and 2 are one side, 1 and 3 the other.
// In 21 and in HORSE (m.kind) two to four play, and everyone is their own side.
// The hoop is at x 0, z 0. x goes along the back of the court, z goes from the hoop out toward half court, y is height. A rider is about 165 tall.
const Hoops = (() => {
const G = 900, R = 11, RIM = 285, RR = 25, BOARD = -42, HAND = 165, WIDE = 420, BACK = -75, FRONT = 610, ARC = 385;      // BOARD: z of the backboard. ARC: shots from outside it count 2
const WIN = 11, CLOCK = 20, FILL = .85, LATE = 1.12, SWEET = .86, JUMP = .6, LEAP = 85, HOP = 66;                        // FILL: seconds for the shot meter to fill. SWEET: the middle of its green part. LATE: held this long, the shot goes by itself
const LINE = 262, TO21 = 21, BACKTO = 15, FREE = 3, WORD = 'HORSE', SWEEP = .577, POWER = [SWEET / LATE, .067], AIM = [.5, .067];                                          // LINE: z of the free throw line. 21: over TO21 drops back to BACKTO, up to FREE free throws in a row
const LEVELS = [{ n: 'Easy', off: .17, block: .08, steal: .1, spd: .74, see: .5 }, { n: 'Medium', off: .115, block: .2, steal: .22, spd: .86, see: .32 }, { n: 'Hard', off: .075, block: .38, steal: .38, spd: .97, see: .18 }];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), far = p => Math.hypot(p.x, p.z), gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const TIMERS = ['stun', 'cool', 'safe', 'yay', 'swipe', 'dash', 'dcool', 'land', 'toss'];
// mx, mz: where the player pushes, up to 1. fx, fz: where they face. pow: how full the shot meter is. turbo: sprint or guard is held. gas: how much of it is left
const man = (x, z) => ({ x, z, mx: 0, mz: 0, fx: 0, fz: -1, pow: null, w: 0, jt: 0, ph: 0, gas: 1, turbo: false, stun: 0, cool: 0, safe: 0, yay: 0, swipe: 0, dash: 0, dcool: 0, land: 0, toss: 0, from: 0 });
const face = (p, x, z) => { const d = Math.hypot(x, z); if (d > .01) { p.fx = x / d; p.fz = z / d } };
const rise = pow => HOP * Math.sin(clamp((pow - .12) / (SWEET - .12), 0, 1.25) * Math.PI / 2);                          // a shooter is at the top of the jump in the middle of the green
const lift = p => p.pow != null ? rise(p.pow) : p.jt > 0 ? 4 * LEAP * p.jt * (JUMP - p.jt) / JUMP ** 2 : p.land > 0 ? p.from * (1 - (1 - p.land / .26) ** 2) : 0;

// the ball in the air for dt. Returns what it touched
function fly(b, dt) {
  const hit = {}; let n = Math.ceil(dt * 240); const s = dt / n;
  while (n--) {
    const py = b.y; b.vy -= G * s; b.x += b.vx * s; b.y += b.vy * s; b.z += b.vz * s;
    if (!b.in && b.vy < 0) {                              // the rim only stops a falling ball, so shots from underneath go up past it
      const r = Math.hypot(b.x, b.z) || .01, ux = b.x / r, uz = b.z / r, dr = r - RR, dy = b.y - RIM, d = Math.hypot(dr, dy);
      if (d < R && d > 0) { const nr = dr / d, ny = dy / d, v = (b.vx * ux + b.vz * uz) * nr + b.vy * ny, r2 = RR + nr * R; b.x = ux * r2; b.z = uz * r2; b.y = RIM + ny * R; if (v < 0) { b.vx -= 1.5 * v * nr * ux; b.vz -= 1.5 * v * nr * uz; b.vy -= 1.5 * v * ny; if (v < -25) hit.rim = 1 } }
    }
    if (b.y > RIM - 8 && b.y < RIM + 95 && Math.abs(b.x) < 62 && Math.abs(b.z - BOARD + 3) < R + 3) { const front = b.z > BOARD - 3; if (front === b.vz < 0) { b.vz *= -.72; hit.board = 1 } b.z = front ? BOARD + R : BOARD - 6 - R }
    if (!b.in && !b.dead && py > RIM && b.y <= RIM && Math.hypot(b.x, b.z) < RR - 3) { b.in = true; hit.in = 1; b.vx *= .12; b.vz *= .12; b.vy *= .45 }
    if (b.y < R) { b.y = R; if (b.vy < 0) { if (b.vy < -60) hit.floor = 1; b.vy *= -.6; b.vx *= .8; b.vz *= .8 } }
    if (Math.abs(b.x) > WIDE + 20) { b.x = clamp(b.x, -WIDE - 20, WIDE + 20); b.vx *= -.6 } if (b.z < BACK - 10 || b.z > FRONT + 20) { b.z = clamp(b.z, BACK - 10, FRONT + 20); b.vz *= -.6 }
  }
  if (b.y > RIM - 14 && b.y < RIM + 40 && !b.in && Math.hypot(b.vx, b.vy, b.vz) < 45 && Math.hypot(b.x, b.z) < 60) { b.vz = 90 + Math.random() * 50; b.vx = Math.random() * 60 - 30; b.vy = 95 }          // stuck on the rim
  return hit;
}
// a throw from x, y, z that comes down through rim height at tx, tz
function launch(x, y, z, tx = 0, tz = 0) {
  const d = Math.hypot(tx - x, tz - z), top = Math.max(RIM + 42 + d * .24, y + 20), up = Math.sqrt(2 * G * (top - y)), t = up / G + Math.sqrt(2 * (top - RIM) / G);
  return { x, y, z, vx: (tx - x) / t, vy: up, vz: (tz - z) / t };
}
// which side a player is on, everyone on the other side, my teammate (or -1), and who has the ball or is about to catch it (or -1)
const side = (m, i) => m.kind ? i : i & 1, teams = m => !m.kind && m.p.length > 2, foes = (m, i) => m.vs && m.kind !== 'horse' ? m.p.map((_, j) => j).filter(j => side(m, j) !== side(m, i)) : [], mate = (m, i) => teams(m) ? (i + 2) % 4 : -1, holder = m => m.ball.by >= 0 ? m.ball.by : m.ball.st === 'pass' ? m.ball.to : -1;
// who gets the ball next: the other side, or the next player round
const other = (m, s) => m.kind ? (s + 1) % m.p.length : 1 - s;
// a free throw waits for the shooter, and in HORSE only the one leading may move
const still = (m, i) => m.kind === 'horse' ? m.ball.by !== i || !!m.spot : !!m.ft && m.ball.st === 'held';
const nearest = (m, i) => foes(m, i).reduce((a, j) => a < 0 || gap(m.p[i], m.p[j]) < gap(m.p[i], m.p[a]) ? j : a, -1);
const mine = (m, i) => teams(m) ? m.man[i] : m.kind ? holder(m) >= 0 && holder(m) !== i ? holder(m) : Math.max(0, nearest(m, i)) : 1 - i;                                                              // the one this player guards
// two on two: who guards whom. Teammates trade when that saves enough running
function pair(m) { for (const i of [0, 1]) { const a = m.p[i], b = m.p[i + 2], c = m.p[1 - i], d = m.p[3 - i], q = m.man[i] === 1 - i, now = gap(a, c) + gap(b, d), swap = gap(a, d) + gap(b, c); if (q ? swap < now - 70 : now >= swap - 70) { m.man[i] = 3 - i; m.man[i + 2] = 1 - i } else { m.man[i] = 1 - i; m.man[i + 2] = 3 - i } } }
const guarded = (m, i) => foes(m, i).some(j => { const p = m.p[i], o = m.p[j], d = gap(p, o); return d < 100 && (d < 45 || far(o) < far(p) + 15) });
// half the width of the green part of the meter: a bit smaller in HORSE, small from far out, and smaller with someone in your face or on the run
const green = (m, i) => { const p = m.p[i]; return clamp(.125 - .062 * far(p) / ARC, .052, .125) * (m.kind === 'horse' ? .75 : 1) * (guarded(m, i) ? .66 : 1) * (p.mv ? .85 : 1) };
// how well a shot was timed: 0 is the middle of the green, -1 to 1 is green, below is early, above is late
const timing = p => (p.pow - SWEET) / p.w;
const noise = (x, z, e) => { const v = Math.sin(x * 12.9898 + z * 78.233 + e * 37.719) * 43758.5453; return (v - Math.floor(v)) * 2 - 1 };          // the same on both phones in an online game

// vs: a game, not free shooting. first: which side has the ball first. n: how many players
// kind: '' for one on one and two on two, '21' or 'horse'
function start(vs, first = 0, n = 2, kind = '') {
  const m = { vs, kind, ft: 0, lead: first, spot: null, old: null, line: [], p: Array.from({ length: n }, (_, i) => man(0, 300 - i * 100)), man: [1, 0, 3, 2], ball: { x: 0, y: 80, z: 300, vx: 0, vy: 0, vz: 0, by: 0, st: 'held' }, score: Array(kind ? n : 2).fill(0), live: !vs, wait: 0, over: false, win: -1, last: 0, clear: false, clock: CLOCK, from: 1, made: 0, tried: 0, row: 0, best: 0, ev: [], resets: 0, ai: null };
  if (kind === 'horse') turn(m, first); else if (vs) check(m, first); return m;
}
const say = (m, k, who, n) => m.ev.push({ k, who, n });
function place(m, who) {
  if (m.kind) return stand(m, who);
  const s = m.p.length > 2 && who > 1 ? -1 : 1, set = (i, x, z, fz = -1) => { m.p[i] = Object.assign(man(x, z), { fz }) }; set(who, 0, ARC + 65); const o = m.p.length > 2 ? who ^ 1 : 1 - who; set(o, 0, ARC - 45, 1);
  if (m.p.length > 2) { set((who + 2) % 4, s * 285, 235); set((o + 2) % 4, s * 215, 175, 1); m.man = [1, 0, 3, 2] }
}
// 21 and HORSE: where everyone stands when who gets the ball
function stand(m, who) {
  const n = m.p.length, set = (i, x, z, fx = 0, fz = -1) => { m.p[i] = Object.assign(man(x, z), { fx, fz }) }, rest = Array.from({ length: n - 1 }, (_, k) => (who + 1 + k) % n);
  if (m.kind === 'horse') { const at = m.spot || { x: 0, z: 300 }, s = at.x < -170 ? 1 : -1; set(who, at.x, at.z); face(m.p[who], -at.x, -at.z); m.p.forEach((_, i) => { if (i !== who) set(i, s * 395, 150 + 105 * i, -s, 0) }) }
  else if (m.ft) { set(who, 0, LINE); rest.forEach((i, k) => set(i, [125, -165, 125][k], [100, 20, 215][k], k === 1 ? 1 : -1, 0)) }
  else { set(who, 0, ARC + 65); rest.forEach((i, k) => k ? set(i, k > 1 ? -200 : 200, 150, 0, 1) : set(i, 0, ARC - 45, 0, 1)) }
}
const give21 = (m, who, wait) => { m.live = false; m.wait = wait; m.last = who; m.clear = false; m.resets++; Object.assign(m.ball, { by: who, st: 'held', in: false, dead: false, touch: false, t: 0 }); for (const i of robots(m)) mind(m, i).spot = null; place(m, who); hold(m) };
// a free throw has two meters, one after the other: how hard, then left or right. The needle runs from end to end and back, SWEEP seconds each way, from a random place and direction, and a tap stops it.
// POWER and AIM: the middle of each green part and half its width. p.aim: st 0 and 1 while they run, 2 when both are stopped and the ball is on its way up. e, s: how far off each was, 1 is the edge of the green
const swing = a => a.u < 1 ? a.u : 2 - a.u;
const spin = green => { let u; do u = Math.random() * 2; while (Math.abs(swing({ u }) - green[0]) < green[1] + .12); return u };
const aiming = (m, i) => !!m.ft && free(m) && m.ball.st === 'held' && m.ball.by === i;
function aimStep(m, dt) {
  const i = m.ball.by; if (!aiming(m, i) || away(m, i) || robots(m).includes(i)) return; const p = m.p[i], a = p.aim ??= { st: 0, u: spin(POWER), hold: 0, e: 0, s: 0, at: 0 };
  if (a.hold > 0) { if ((a.hold -= dt) <= 0) { a.hold = 0; a.st = 1; a.u = spin(AIM) } } else if (a.st < 2) a.u = (a.u + dt / SWEEP) % 2; else p.pow ??= .4;
}
function tap(m, i) {                                      // stop the needle that's running. Returns how far off it was, or nothing if none is
  const p = m.p[i], a = p.aim; if (!aiming(m, i) || !a || a.hold > 0 || a.st > 1) return null; const g = a.st ? AIM : POWER, off = (swing(a) - g[0]) / g[1];
  if (a.st) { a.s = off; a.st = 2; p.pow = .4; face(p, -p.x, -p.z) } else { a.e = off; a.at = swing(a); a.hold = .3 } return off;
}
function shootFree(m, who, n) { m.ft = n; give21(m, who, .9); m.clock = 10; say(m, 'free', who, n) }          // 21: the nth free throw in a row
// HORSE. m.lead picks the spots. m.spot: the one the others have to match, m.line: who still has to. m.score: letters. m.old: where the leader last made it, so they can't stay there
const inIt = m => m.score.flatMap((n, i) => n < WORD.length ? [i] : []);
const after = (m, i) => { do i = (i + 1) % m.p.length; while (m.score[i] >= WORD.length); return i };
function turn(m, who) { give21(m, who, .8); m.clock = CLOCK; say(m, m.spot ? 'match' : 'lead', who) }
function judge(m, i, made) {
  if (m.spot) {                                           // a miss is a letter, and the next player starts over from anywhere
    if (!made) { m.score[i]++; say(m, 'letter', i, m.score[i] - 1) } m.line.shift();
    const left = inIt(m), bots = robots(m); if (left.length === 1 || left.every(j => bots.includes(j))) { const w = left.reduce((a, j) => m.score[j] < m.score[a] ? j : a); m.over = true; m.win = w; m.p[w].yay = 9; say(m, 'win', w); return }          // when only computers are left, the one with the fewest letters wins
    if (!made) { m.spot = m.old = null; m.line = []; m.lead = after(m, i); return turn(m, m.lead) } if (m.line.length) return turn(m, m.line[0]); m.old = m.spot; m.spot = null; return turn(m, m.lead);
  }
  if (made) { m.spot = { x: m.p[i].x, z: m.p[i].z }; m.line = []; for (let j = after(m, i); j !== i; j = after(m, j)) m.line.push(j); return turn(m, m.line[0]) }
  m.old = null; m.lead = after(m, i); turn(m, m.lead);
}
function check(m, s) {                                    // side s gets the ball at the top. Teammates take turns
  m.ft = 0; const who = teams(m) ? s + ((m.turn = (m.turn || 0) + 1) >> 1 & 1) * 2 : s; place(m, who); m.live = false; m.wait = 1.3; m.last = s; m.clear = false; m.clock = CLOCK; m.resets++; Object.assign(m.ball, { by: who, st: 'held', in: false, dead: false, touch: false }); m.call = -1; for (const i of robots(m)) mind(m, i).spot = null; say(m, 'check', who);
}
function take(m, i) {                                     // player i gets a loose ball, or steals it
  Object.assign(m.ball, { by: i, st: 'held', in: false, dead: false, touch: false }); const p = m.p[i]; m.ft = 0; p.safe = .7; p.pow = null; p.dash = 0;
  m.call = -1; if (m.vs && side(m, i) !== m.last) { m.last = side(m, i); m.clear = far(p) < ARC; m.clock = CLOCK; if (m.clear) say(m, 'clear', i) }
}
const free = m => m.live && !m.over;
function wind(m, i) {                                     // start a jump shot: the meter begins to fill
  const p = m.p[i]; if (!free(m) || m.ball.by !== i || p.pow != null || p.stun > 0 || p.land > 0) return false; if (m.clear) { say(m, 'back', i); return false } if (m.old && !m.spot && gap(p, m.old) < 90) { say(m, 'moved', i); return false }
  p.w = green(m, i); p.pow = 0; p.dash = 0; face(p, -p.x, -p.z); return true;
}
function shoot(m, i, e = timing(m.p[i]), s = 0) {         // e: how it was timed. s: free throws only, how far left (below 0) or right it was aimed
  const p = m.p[i]; if (!free(m) || m.ball.by !== i || m.clear) { p.pow = null; return false }
  p.x = Math.round(p.x); p.z = Math.round(p.z); e = Math.round(clamp(e, -9, 9) * 100) / 100; const up = lift(p), a = Math.abs(e), d = far(p) || 1, ux = -p.x / d, uz = -p.z / d;
  let miss = 0, side = 0; if (a > 1) { miss = Math.sign(e) * ((e > 0 ? 16 : 12) + Math.min(4, a - 1) * (e > 0 ? 27 : 21)); side = noise(p.x, p.z, e) * (5 + Math.min(4, a - 1) * 9) }          // early is short, late is long. Just outside the green can still roll in
  if (m.ft) { s = Math.round(clamp(s, -9, 9) * 100) / 100; const b = Math.abs(s); miss = a <= 1 ? 0 : e < 0 ? -27 - Math.min(4, a - 1) * 9 : a < 3 ? 23.5 + (a - 1) : 48 + Math.min(4, a - 3); side = b > 1 ? Math.sign(s) * (31 + Math.min(4, b - 1) * 12) : 0 } p.aim = null;          // both have to be good, and it goes the way it was off. The long ones are picked so they don't bank in off the board
  m.from = m.ft ? 1 : (d > ARC ? 2 : 1) + (m.kind === '21' ? 1 : 0); m.tried++; p.from = up; p.land = .26; p.pow = null; p.jt = 0; face(p, ux, uz);
  Object.assign(m.ball, launch(p.x + ux * 6, HAND + 31 + up, p.z + uz * 6, ux * miss - uz * side, uz * miss + ux * side), { by: -1, st: 'air', t: 0, who: i, in: false, dead: false, touch: false }); say(m, 'shot', i, e); m.ev.at(-1).s = s; return true;
}
function jump(m, i) { const p = m.p[i]; if (!free(m) || still(m, i) || m.kind === 'horse' || m.ball.by === i || p.jt > 0 || p.stun > 0 || p.land > 0) return false; p.jt = .001; say(m, 'jump', i); return true }
function steal(m, i) {
  const p = m.p[i], j = m.ball.by, o = m.p[j]; if (!m.vs || !free(m) || !o || still(m, i) || side(m, j) === side(m, i) || p.cool > 0 || p.jt > 0) return false; p.cool = .9; p.swipe = .25; face(p, o.x - p.x, o.z - p.z);
  const front = (p.x - o.x) * o.fx + (p.z - o.z) * o.fz > 0;                                                             // easier from in front, and from someone sprinting. A crossover keeps the ball safe
  if (gap(p, o) < 80 && o.safe <= 0 && o.dash <= 0 && o.pow == null && Math.random() < .3 + (front ? .14 : 0) + (o.turbo && o.mv ? .14 : 0)) { say(m, 'steal', i, j); o.stun = .55; take(m, i); return true }
  p.stun = .38; say(m, 'reach', i); return true;
}
function cross(m, i) {                                    // a quick burst to one side. It can leave the other player flat footed
  const p = m.p[i], o = m.p[nearest(m, i)]; if (!free(m) || still(m, i) || m.ball.by !== i || p.pow != null || p.dcool > 0 || p.stun > 0 || p.land > 0) return false;
  let x = p.mx, z = p.mz; if (Math.hypot(x, z) < .2) { const s = o ? Math.sign((o.x - p.x) * p.fz - (o.z - p.z) * p.fx) || 1 : Math.random() < .5 ? 1 : -1; x = -p.fz * s; z = p.fx * s }
  face(p, x, z); p.dash = .24; p.dcool = 1.5; say(m, 'cross', i); return true;
}
function fooled(m, i) { const j = nearest(m, i), o = m.p[j]; if (o && gap(m.p[i], o) < 110 && o.jt <= 0 && Math.random() < .45) { o.stun = Math.max(o.stun, .5); say(m, 'fooled', i, j); return true } return false }
function block(m, i) { const b = m.ball, p = m.p[i]; if (b.st !== 'air' || b.touch || b.in || m.ft || m.kind === 'horse' || side(m, b.who) === side(m, i)) return false; Object.assign(b, { vx: b.x * .3 - b.vx * .5 + p.fx * 60, vy: 120, vz: Math.abs(b.vz) * .5 + 90, touch: true, dead: true, st: 'loose', t: 0 }); say(m, 'block', i); return true }
const canBlock = (m, i) => { const p = m.p[i], b = m.ball; return b.st === 'air' && !m.ft && m.kind !== 'horse' && side(m, b.who) !== side(m, i) && !b.touch && !b.in && b.t < .4 && p.jt > 0 && Math.hypot(b.x - p.x, b.z - p.z) < 56 && b.y < HAND + 51 + lift(p) && b.y > HAND - 30 };

// two on two: throw the ball to my teammate, a little ahead of where they're running. Someone on the other side can reach in and take it
function pass(m, i) {
  const p = m.p[i], b = m.ball, j = mate(m, i); if (j < 0 || !free(m) || b.by !== i || p.stun > 0) return false; const o = m.p[j], d = gap(p, o), t = clamp(d / 720, .16, .8), y = Math.max(110, b.y);
  p.pow = null; p.dash = 0; face(p, o.x - p.x, o.z - p.z); p.toss = .22; m.call = -1; Object.assign(b, { x: p.x + p.fx * 26, z: p.z + p.fz * 26, y, vy: (112 - y) / t + G * t / 2, by: -1, st: 'pass', to: j, who: i, t: 0, left: t, in: false, dead: false, touch: false, tried: 0 }); say(m, 'pass', i); return true;
}
// how open the way is from one player to another: how far the closest player on the other side is from the line between them
const lane = (m, i, j) => { const a = m.p[i], b = m.p[j], x = b.x - a.x, z = b.z - a.z, d = x * x + z * z || 1; return Math.min(...foes(m, i).map(q => { const o = m.p[q], k = clamp(((o.x - a.x) * x + (o.z - a.z) * z) / d, 0, 1); return Math.hypot(a.x + x * k - o.x, a.z + z * k - o.z) })) };

function tick(p, dt) { for (const k of TIMERS) if (p[k] > 0) p[k] = Math.max(0, p[k] - dt); if (p.jt > 0 && (p.jt += dt) >= JUMP) p.jt = 0 }
function move(m, i, dt) {
  const p = m.p[i], o = m.p[mine(m, i)], has = m.ball.by === i; tick(p, dt);
  if (p.pow != null) { p.pow += dt / FILL; p.mv = false; if (still(m, i)) return; p.x = clamp(p.x + p.mx * 30 * dt, -WIDE, WIDE); p.z = clamp(p.z + p.mz * 30 * dt, BACK, FRONT); return }
  let x = p.mx, z = p.mz, l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; l = 1 }
  const h = holder(m), foe = m.vs && m.kind !== 'horse' && h >= 0 && side(m, h) !== side(m, i), guard = foe && p.turbo;
  if (guard) {                                            // Guard held: slide to stay between the other player and the hoop. The stick still counts for a little
    const d = far(o) || 1, k = Math.min(52, d * .6), gx = o.x - o.x / d * k - p.x, gz = o.z - o.z / d * k - p.z, q = Math.hypot(gx, gz); x = x * .3; z = z * .3; if (q > 5) { const s = Math.min(1, q / 26); x += gx / q * s; z += gz / q * s } l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; l = 1 }
  }
  const run = p.turbo && p.gas > 0 && l > .1 && !guard; p.gas = clamp(p.gas + (run ? -dt / 2.4 : guard ? -dt / 9 : dt / 4), 0, 1); if (p.gas <= 0) p.turbo = false;
  let v = (has && m.vs ? 205 : 225) * (p.spd || 1) * (run ? 1.38 : guard ? 1.06 : 1); if (!m.live || m.over || still(m, i)) v = 0; if (p.stun > 0) v *= .22; if (p.jt > 0 || p.land > 0) v *= .55;
  if (p.dash > 0) { x = p.fx; z = p.fz; l = 1; v = 470 }
  if (m.vs && has && p.dash <= 0 && foes(m, i).some(j => { const o = m.p[j]; return o.stun <= 0 && gap(p, o) < 62 && (o.x - p.x) * x + (o.z - p.z) * z > 0 })) v *= .5;                      // someone in the way
  p.x = clamp(p.x + x * v * dt, -WIDE, WIDE); p.z = clamp(p.z + z * v * dt, BACK, FRONT); p.mv = l * v > 12; if (p.mv) { p.ph += l * v * dt * .045; if (p.dash <= 0) face(p, x, z) } if ((foe && !p.mv || guard) && !still(m, i)) face(p, o.x - p.x, o.z - p.z);
  if (Math.abs(p.x) < 26 && p.z < -42) p.z = p.z > -62 ? -42 : p.z;                                                       // the pole
}
const away = (m, i) => m.far >> i & 1;
function apart(m, i, j) {                                 // two players can't stand in the same place. Only the ones this device may move are moved
  const a = m.p[i], b = m.p[j], d = gap(a, b) || 1, q = 44 - d; if (q <= 0) return; const x = (b.x - a.x) / d || .6, z = (b.z - a.z) / d || .8;
  for (const [p, s, me, you] of [[a, -1, i, j], [b, 1, j, i]]) if (!away(m, me)) { const k = away(m, you) ? q : q / 2; p.x = clamp(p.x + x * s * k, -WIDE, WIDE); p.z = clamp(p.z + z * s * k, BACK, FRONT) }
}
// rule: whether this device decides what happens (always, except for the guest in an online game). m.far: the players other devices move, one bit each
function step(m, dt, rule = true) {
  const b = m.ball, all = m.vs ? m.p.map((_, i) => i) : [0]; if (teams(m)) pair(m); if (rule) for (const i of robots(m)) think(m, i, dt); aimStep(m, dt);
  for (const i of all) if (!away(m, i)) move(m, i, dt); else { const p = m.p[i]; tick(p, dt); if (p.pow != null) p.pow = Math.min(LATE, p.pow + dt / FILL); if (p.mv) p.ph += dt * 9 }
  if (m.vs && m.live && m.kind !== 'horse' && !(m.ft && b.st === 'held')) for (const i of all) for (const j of all) if (j > i) apart(m, i, j);
  if (m.over) { if (b.st !== 'held') fly(b, dt); return }
  if (!m.live) { if (rule && (m.wait -= dt) <= 0) m.live = true; if (b.st === 'held') return hold(m) }
  if (b.st === 'held') {
    hold(m); if (!m.vs || !rule) return;
    const p = m.p[b.by]; if (m.clear && far(p) >= ARC) { m.clear = false; say(m, 'cleared', b.by) }
    if ((m.clock -= dt) <= 0 && p.pow == null) { say(m, 'clock', b.by); if (m.kind === 'horse') judge(m, b.by, false); else check(m, other(m, side(m, b.by))) } return;
  }
  if (b.st === 'pass') {                                  // a pass flies to the teammate, who can keep running
    const p = m.p[b.to]; b.t += dt; b.left -= dt; const k = Math.min(1, dt / Math.max(dt, b.left + dt)); if (b.left > 0 || rule) { b.x += (p.x + p.fx * 14 - b.x) * k; b.z += (p.z + p.fz * 14 - b.z) * k; b.vx = b.vz = 0 } b.vy -= G * dt; b.y = clamp(b.y + b.vy * dt, 60, 260);
    if (!rule) return;
    for (const i of foes(m, b.to)) if (!(b.tried >> i & 1) && m.p[i].stun <= 0 && gap(m.p[i], b) < 38 && b.y < 175 + lift(m.p[i])) { b.tried |= 1 << i; if (Math.random() < (m.p[i].jt > 0 || m.p[i].swipe > 0 ? .75 : .42)) { say(m, 'pick', i, b.who); take(m, i); return } }
    if (b.left <= 0) { say(m, 'caught', b.to); take(m, b.to); m.p[b.to].safe = .35 } return;
  }
  if (b.st === 'back') {                                  // free shooting: the ball hops back to the shooter's hands
    b.left -= dt; const p = m.p[0]; if (b.left <= 0) { Object.assign(b, { by: 0, st: 'held', in: false, touch: false }); say(m, 'catch', 0); return hold(m) }
    b.vy -= G * dt; b.y = Math.max(R, b.y + b.vy * dt); const k = Math.min(1, dt / b.left); b.x += (p.x - b.x) * k; b.z += (p.z - b.z) * k; return;
  }
  b.t += dt; const h = fly(b, dt); if (h.rim || h.board) { if (!b.touch) m.clock = Math.max(m.clock, 10); b.touch = true; say(m, h.board ? 'board' : 'rim', b.who) } if (h.floor) say(m, 'bounce', b.who);
  if (h.in && rule) {
    const i = b.who, s = side(m, i); m.made++; m.row++; m.best = Math.max(m.best, m.row); m.p[i].yay = 1.1; b.st = 'net';
    if (m.kind === 'horse') { say(m, 'made', i); m.gap = .9 } else if (m.kind) {
      m.score[i] += m.from; say(m, 'score', i, m.from); m.gap = 1; if (m.score[i] > TO21) { m.score[i] = BACKTO; say(m, 'bust', i) } if (m.score[i] === TO21) { m.over = true; m.win = i; m.p[i].yay = 9; say(m, 'win', i) }
    } else if (m.vs) { m.score[s] += m.from; say(m, 'score', i, m.from); m.gap = 1.2; if (m.score[s] >= WIN) { m.over = true; m.win = s; for (const j of all) if (side(m, j) === s) m.p[j].yay = 9; say(m, 'win', i) } } else say(m, 'score', i, m.from);
    return;
  }
  if (h.in) b.st = 'net';
  if (!m.vs) {
    if (h.floor || b.t > 5) { if (!b.in) { m.row = 0; say(m, 'miss', 0) } const T = clamp(gap(m.p[0], b) / 430, .5, 1); b.st = 'back'; b.left = T; b.y = R; b.vy = (75 - R) / T + G * T / 2 }
    return;
  }
  if (!rule) return;
  if (m.kind === 'horse') { if (b.st === 'net') { if ((m.gap -= dt) <= 0) judge(m, b.who, true) } else if (b.st === 'loose') { if ((m.gap -= dt) <= 0) judge(m, b.who, false) } else if (h.floor || b.t > 5) { b.st = 'loose'; m.gap = .45; m.row = 0; say(m, 'nope', b.who) } return }
  if (b.t > 9) return check(m, other(m, m.last));
  if (b.st === 'net') { if ((m.gap -= dt) <= 0) { if (m.kind) m.ft < FREE ? shootFree(m, b.who, m.ft + 1) : check(m, b.who); else check(m, 1 - side(m, b.who)) } return }          // 21: a basket earns free throws, and after the last one the same player checks it up top
  for (const i of all) if (canBlock(m, i)) { block(m, i); return }
  if (h.floor && b.st === 'air') { b.st = 'loose'; b.dead = true }
  if (b.st === 'loose' || b.touch && b.vy < 0 && b.y < RIM - 25) {
    let who = -1, near = 48; for (const i of all) { const p = m.p[i], d = gap(p, b); if (b.y < 185 + lift(p) && d < near && p.stun <= 0 && !(b.dead && b.t < .25)) { near = d; who = i } }
    if (who >= 0) { say(m, 'rebound', who); take(m, who) }
  }
}
function hold(m) {                                        // the ball in someone's hands, or bouncing beside them
  const b = m.ball, p = m.p[b.by]; if (!p) return; b.vx = b.vy = b.vz = 0;
  if (p.pow != null) { const k = clamp(p.pow / .3, 0, 1); b.x = p.x + p.fx * 10; b.z = p.z + p.fz * 10; b.y = 95 + k * 101 + lift(p); return }
  // bounced on the side nearer the camera
  const want = p.fx * .9 - p.fz * .45 >= 0 ? 1 : -1, q = p.dash > 0 ? 6 : 14; p.hand = (p.hand ?? want) + (want - (p.hand ?? want)) * .2; b.x = p.x + p.fx * q - p.fz * 27 * p.hand; b.z = p.z + p.fz * q + p.fx * 27 * p.hand; b.y = R + Math.abs(Math.sin(bounce(p) * Math.PI)) * (p.dash > 0 ? 34 : 62);
}
// how far the dribble has come: 0 and 1 are on the floor, .5 is in the hand
const bounce = p => T() * (p.dash > 0 ? 15 : p.mv ? 9 : 6.5) / Math.PI % 1;
const T = () => (typeof performance === 'undefined' ? Date : performance).now() / 1000;

// ---------- the computer ----------
// m.ai.level: how good. One on one, the computer is player 1. In two on two, m.ai.on lists the players it runs, and mind(m, i) is what each one is thinking
const robots = m => !m.ai ? [] : m.ai.on || [1], mind = (m, i) => m.ai.on ? (m.ai.minds ??= {})[i] ??= {} : m.ai;
const near0 = s => (Math.random() + Math.random() + Math.random() - 1.5) * 1.15 * s;
function think(m, i, dt) {
  const a = mind(m, i), level = m.ai.level, L = LEVELS[level], b = m.ball, h = holder(m), p = m.p[i], foe = h >= 0 && side(m, h) !== side(m, i), mt = mate(m, i), o = m.p[foe ? mine(m, i) : nearest(m, i)]; p.spd = L.spd; if (!free(m)) { p.mx = p.mz = 0; p.turbo = false; return }
  if (m.kind === 'horse' || m.ft && b.st === 'held') return spotShot(m, i, a, dt);
  const stop = () => { p.mx = p.mz = 0; return true }, go = (x, z, slack = 12) => { const d = Math.hypot(x - p.x, z - p.z); if (d < slack) return stop(); p.mx = (x - p.x) / d; p.mz = (z - p.z) / d; return false };
  if (b.by === i) {
    if (p.pow != null) { stop(); if (p.pow >= a.pow) shoot(m, i); return }
    if (mt >= 0 && give(m, i, a, dt)) return;
    if (m.clear) { const d = far(p) || 1; p.turbo = level > 0 && p.gas > .3; go(p.x / d * (ARC + 40), Math.max(p.z / d, .25) * (ARC + 40), 4); return }
    if (a.spot == null || a.resets !== m.resets) {       // pick somewhere to shoot from
      a.resets = m.resets; const out = Math.random() < .25, r = out ? ARC + 12 + Math.random() * 40 : 55 + Math.random() * 230, t = (Math.random() - .5) * 2.3; a.spot = [Math.sin(t) * r, Math.max(-20, Math.cos(t) * r)]; a.t = 0;
    }
    a.t += dt; const d = gap(p, o), tight = d < 90; p.turbo = level > 0 && !tight && a.t > .3 && p.gas > .25;
    if (tight && a.t > .5 && p.dcool <= 0 && Math.random() < (1 + level) * dt) { const s = Math.random() < .5 ? 1 : -1, r = far(p) || 1; p.mx = -p.x / r * .5 + -p.z / r * s; p.mz = -p.z / r * .5 + p.x / r * s; if (cross(m, i)) fooled(m, i); return }
    const there = go(...a.spot);
    if (there && (!tight || a.t > 2.2) || m.clock < 3 || a.t > 4.5 && far(p) < ARC || o.stun > .15 && far(p) < 300) if ((mt < 0 || m.call !== mt || a.t > 1.6 || m.clock < 3) && wind(m, i)) { stop(); a.pow = clamp(SWEET + near0(L.off), .3, LATE - .02); a.spot = null } return;
  }
  a.spot = null; p.turbo = false; if (h >= 0 && !foe) return b.by < 0 ? go(b.x, b.z, 60) : roam(m, i, a, dt, go);          // my side has it: catch it, or get open
  if (foe && m.kind && !closest(m, i, h)) return hang(m, i, h, go);
  if (foe) {                                       // guard: stay between the player and the hoop, a moment behind
    if ((a.look = (a.look || 0) - dt) <= 0) { a.look = L.see * (.7 + Math.random() * .6); const d = far(o) || 1, ball = m.p[h] === o, k = m.clear ? 110 : ball ? Math.min(58, d * .6) : Math.min(105, d * .45); a.x = o.x - o.x / d * k; a.z = o.z - o.z / d * k; if (!ball) { a.x += (m.p[h].x - a.x) * .12; a.z += (m.p[h].z - a.z) * .12 } a.lost = Math.hypot(a.x - p.x, a.z - p.z) > 90 } go(a.x ?? p.x, a.z ?? p.z, 14); p.turbo = false; if (a.lost && level > 0) p.spd = L.spd * 1.22;
    const d = gap(p, o);
    if (o.pow != null) { if (a.shot !== m.tried) { a.shot = m.tried; a.jump = Math.random() < L.block; a.when = .5 + Math.random() * .25 } if (d < 95 && a.jump && o.pow > a.when) { jump(m, i); a.jump = false } }
    else if (d < 74 && p.cool <= 0 && Math.random() < L.steal * dt) steal(m, i); return;
  }
  // loose: run to where it's coming down
  if ((a.think = (a.think || 0) - dt) <= 0) { a.think = .12; const s = { ...b }; for (let i = 0; i < 45 && (s.y > 150 || s.vy > 0); i++) fly(s, 1 / 30); const r = Math.hypot(s.x, s.z); a.fx = s.x; a.fz = b.st === 'air' && !b.touch && r < 70 ? 75 : s.z; } p.turbo = level > 0;
  if (mt >= 0 && Math.hypot(m.p[mt].x - a.fx, m.p[mt].z - a.fz) + 50 < Math.hypot(p.x - a.fx, p.z - a.fz)) { const d = Math.hypot(a.fx, a.fz) || 1; p.turbo = false; go(a.fx + a.fx / d * 120, a.fz + 120, 30) } else go(a.fx, a.fz, 10);          // my teammate is closer, so I hang back
  if (b.touch && b.vy < 0 && gap(b, p) < 45 && b.y > 185 && b.y < 255 && Math.random() < 6 * dt) jump(m, i);
}
// with the ball in two on two: is it time to pass?
function give(m, i, a, dt) {
  const j = mate(m, i), p = m.p[i], q = m.p[j]; a.held = a.whose === m.tried + '.' + m.last + b0(m) ? a.held + dt : 0; a.whose = m.tried + '.' + m.last + b0(m); if (a.held < (m.call === j ? .15 : .3) || q.stun > 0) return false;
  const way = lane(m, i, j), asked = m.call === j, open = Math.min(...foes(m, i).map(k => gap(m.p[k], q))), tight = Math.min(...foes(m, i).map(k => gap(m.p[k], p))); if (way < (asked ? 34 : 44)) return false;
  if (m.clear && far(p) < ARC && far(q) > far(p) + 40) return Math.random() < 3 * dt && pass(m, i);
  const rate = (m.ai.on.includes(j) ? 1 : 1.8) * (asked ? 5 : open > 125 && far(q) < ARC + 60 ? tight < 90 ? 2.2 : .55 : open > tight + 40 ? .5 : .04); return Math.random() < rate * dt && pass(m, i);
}
// 21: one computer guards whoever has the ball, and the others wait near the hoop for the rebound
function closest(m, i, h) {
  const p = m.p[h], bots = robots(m).filter(j => j !== h), d = j => gap(m.p[j], p) - (m.guard === j ? 60 : 0); m.guard = bots.reduce((a, j) => d(j) < d(a) ? j : a, bots[0]); return m.guard === i;
}
function hang(m, i, h, go) { const p = m.p[i], o = m.p[h], k = robots(m).filter(j => j !== h && j !== m.guard).indexOf(i), d = far(o) || 1, s = k ? -1 : 1; p.turbo = false; if (go(o.x / d * 95 + s * 95, Math.max(20, o.z / d * 120) + s * 20, 22)) face(p, o.x - p.x, o.z - p.z) }
// free throws and HORSE: walk to a spot when it's mine to pick, then take the shot
function spotShot(m, i, a, dt) {
  const p = m.p[i], L = LEVELS[m.ai.level]; p.mx = p.mz = 0; p.turbo = false; if (m.ball.by !== i) return; if (p.pow != null) { if (p.pow >= a.pow) m.ft ? shoot(m, i, luck(m), luck(m)) : shoot(m, i); return }
  if (a.resets !== m.resets) { a.resets = m.resets; a.t = 0; do { const r = Math.random() < .15 + .15 * m.ai.level ? ARC + 12 + Math.random() * 40 : 110 + 70 * m.ai.level + Math.random() * (240 - 60 * m.ai.level), t = (Math.random() - .5) * 2.4; a.spot = { x: clamp(Math.sin(t) * r, -WIDE, WIDE), z: Math.max(-10, Math.cos(t) * r) } } while (m.old && gap(a.spot, m.old) < 110) }
  if (!still(m, i)) { const d = gap(a.spot, p); if (d > 12) { p.mx = (a.spot.x - p.x) / d; p.mz = (a.spot.z - p.z) / d; return } }
  if ((a.t += dt) > (m.ft ? 1.1 : .55) && wind(m, i)) a.pow = m.ft ? SWEET : clamp(SWEET + near0(L.off), .3, LATE - .02);
}
// how far off a computer stops one of the free throw meters. Half to three quarters of them are green, so about half its free throws go in
const luck = m => Math.random() < [.72, .79, .85][m.ai.level] ? Math.random() * 1.8 - .9 : (Math.random() < .5 ? -1 : 1) * (1.2 + Math.random() * 2.5);
const b0 = m => m.ball.by + '.' + m.resets;
// without the ball in two on two: run to a spot with room around it, then to another
function roam(m, i, a, dt, go) {
  const p = m.p[i], h = m.p[holder(m)], L = m.ai.level; if ((a.rt = (a.rt ?? 0) - dt) <= 0 || a.rs !== m.resets || a.rc !== m.clear) {
    a.rs = m.resets; a.rc = m.clear; a.rt = 1.5 + Math.random() * 1.8; let best = -1e9; for (let n = 0; n < 9; n++) { const out = m.clear || Math.random() < .4, r = out ? ARC + 15 + Math.random() * 45 : 70 + Math.random() * 250, t = (Math.random() - .5) * 2.5, x = clamp(Math.sin(t) * r, -WIDE + 25, WIDE - 25), z = Math.max(-20, Math.cos(t) * r), s = { x, z }, v = Math.min(200, ...foes(m, i).map(k => gap(m.p[k], s))) + Math.min(230, gap(h, s)) * 1.3 - gap(p, s) * .25 + Math.random() * 60; if (v > best) { best = v; a.rx = x; a.rz = z } }
  }
  p.turbo = L > 0 && gap(p, { x: a.rx, z: a.rz }) > 130 && p.gas > .4; if (go(a.rx, a.rz, 16)) face(p, h.x - p.x, h.z - p.z);
}
return { SWEEP, POWER, AIM, swing, aiming, tap, still, LINE, TO21, BACKTO, FREE, WORD, inIt, side, mate, foes, holder, nearest, pass, lane, R, RIM, RR, BOARD, HAND, WIDE, BACK, FRONT, ARC, WIN, CLOCK, FILL, SWEET, LATE, JUMP, LEVELS, start, place, check, take, wind, shoot, timing, green, jump, steal, cross, fooled, block, canBlock, step, fly, launch, lift, guarded, face, far, gap, bounce };
})();
if (typeof module !== 'undefined') module.exports = Hoops;
