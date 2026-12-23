// Half court basketball: the ball, shots, steals, blocks, scoring and the computer opponent. No drawing here, so it can be tested on its own.
// The middle of the hoop is x 0 and players stand at negative x. y is height above the ground. A rider is about 165 tall.
const Hoops = (() => {
const G = 900, R = 11, RIM = 285, RR = 25, BOARD = 42, HAND = 165, LEFT = -560, NEAR = -26, ARC = -340, WALL = 95;      // ARC: shots from behind it count 2
const WIN = 11, CLOCK = 20, V0 = 400, V1 = 480, FILL = 1.25, AIMS = [42, 82];                                          // FILL: seconds for the power bar to fill
const LEVELS = [{ n: 'Easy', off: .1, block: .2, steal: .18, spd: .78, see: .4 }, { n: 'Medium', off: .062, block: .4, steal: .32, spd: .9, see: .24 }, { n: 'Hard', off: .036, block: .62, steal: .5, spd: 1, see: .12 }];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), rad = a => a * Math.PI / 180;
const man = x => ({ x, run: 0, dir: 1, aim: 58, pow: null, t: 0, jt: 0, hop: 0, stun: 0, cool: 0, safe: 0, ph: 0, yay: 0 });
const lift = p => p.jt > 0 ? 340 * p.jt * (.6 - p.jt) / .36 : 0;                    // a jump lasts .6 s and is 85 high

// the ball in the air for dt. Returns what it touched
function fly(b, dt) {
  // the net side of the rim only stops a falling ball, so shots from underneath go up past it. A ball under the hoop rolls back out to the players
  const hit = {}; let n = Math.ceil(dt * 240); const s = dt / n;
  while (n--) {
    const py = b.y; b.vy -= G * s; if (b.x > -30 && b.y < 140) b.vx -= 260 * s; b.x += b.vx * s; b.y += b.vy * s;
    if (!b.in && b.vy < 0) for (const x of [-RR, RR]) {
      const dx = b.x - x, dy = b.y - RIM, d = Math.hypot(dx, dy);
      if (d < R && d > 0) { const nx = dx / d, ny = dy / d, v = b.vx * nx + b.vy * ny; b.x = x + nx * R; b.y = RIM + ny * R; if (v < 0) { b.vx -= 1.5 * v * nx; b.vy -= 1.5 * v * ny; if (Math.abs(v) > 25) hit.rim = 1 } }
    }
    if (b.y > RIM - 8 && b.y < RIM + 95 && Math.abs(b.x - BOARD - 3) < R + 3) { const l = b.x < BOARD + 3; if (l === b.vx > 0) { b.vx *= -.72; hit.board = 1 } b.x = l ? BOARD - R : BOARD + 6 + R }
    if (!b.in && !b.dead && py > RIM && b.y <= RIM && Math.abs(b.x) < RR - 3) { b.in = true; hit.in = 1; b.vx *= .15; b.vy *= .45 }
    if (b.y < R) { b.y = R; if (b.vy < 0) { if (b.vy < -60) hit.floor = 1; b.vy *= -.6; b.vx *= .78 } }
    if (b.x > WALL || b.x < LEFT - 30) { b.x = clamp(b.x, LEFT - 30, WALL); b.vx *= -.6 }
  }
  if (b.x > 5 && b.x < BOARD && b.y > RIM && b.y < RIM + 30 && Math.hypot(b.vx, b.vy) < 45) { b.vx = -70 - Math.random() * 60; b.vy = 95 }          // stuck between the rim and the board
  return hit;
}
const launch = (x, aim, v) => ({ x: x + 8, y: HAND, vx: v * Math.cos(rad(aim)), vy: v * Math.sin(rad(aim)) });
const bestAim = x => { const D = -x - 8; return clamp(50 + Math.atan((RIM - HAND) / D) * 90 / Math.PI, ...AIMS) };
// where on the power bar a shot from x drops in: at, and how far either side still counts (w). A wrong aim makes it smaller, or 0 if it can't go in
const seen = new Map();
function zone(x, aim, guard) {
  x = Math.round(x); aim = Math.round(aim); const key = x * 100 + aim; let z = seen.get(key);
  if (!z) {
    const D = -x - 8, h = RIM - HAND, up = D * Math.tan(rad(aim)) - h; z = { at: -1, w: 0 };
    if (up > 0) {
      const v = Math.sqrt(G * D * D / (2 * Math.cos(rad(aim)) ** 2 * up)), at = (v - V0) / V1;
      if (at >= 0 && at <= 1) { const b = launch(x, aim, v); let ok = false; for (let i = 0; i < 180 && !ok && (b.y > 200 || b.vy > 0); i++) ok = !!fly(b, 1 / 60).in; if (ok) z = { at, w: (.078 - .036 * D / 550) * clamp(1.1 - Math.abs(aim - bestAim(x)) / 18, .3, 1) } }
    }
    if (seen.size > 4000) seen.clear(); seen.set(key, z);
  }
  return guard ? { at: z.at, w: z.w * .62 } : z;
}

// vs: a second player. first: who has the ball first
function start(vs, first = 0) {
  const m = { vs, p: [man(-250), man(-200)], ball: { x: -250, y: 80, vx: 0, vy: 0, by: 0, st: 'held' }, score: [0, 0], live: !vs, wait: 0, over: false, win: -1, last: 0, clear: false, clock: CLOCK, from: 1, made: 0, tried: 0, row: 0, best: 0, ev: [], resets: 0, ai: null };
  if (vs) check(m, first); return m;
}
const say = (m, k, who, n) => m.ev.push({ k, who, n });
function check(m, who) {                                  // who gets the ball at the top
  m.p[who] = Object.assign(man(-430), { aim: m.p[who].aim }); m.p[1 - who] = Object.assign(man(-335), { aim: m.p[1 - who].aim, dir: -1 });
  m.live = false; m.wait = 1.3; m.last = who; m.clear = false; m.clock = CLOCK; m.resets++; Object.assign(m.ball, { by: who, st: 'held', in: false, dead: false, touch: false }); if (m.ai) m.ai.spot = null; say(m, 'check', who);
}
function take(m, i) {                                     // player i gets a loose ball, or steals it
  Object.assign(m.ball, { by: i, st: 'held', in: false, dead: false, touch: false }); m.p[i].safe = .7; m.p[i].pow = null; m.p[i].jt = 0;
  if (m.vs && i !== m.last) { m.last = i; m.clear = m.p[i].x > ARC; m.clock = CLOCK; if (m.clear) say(m, 'clear', i) }
}
const guarded = (m, i) => m.vs && Math.abs(m.p[1 - i].x - m.p[i].x) < 75;
const free = m => m.live && !m.over;
function wind(m, i) { const p = m.p[i]; if (!free(m) || m.ball.by !== i || p.pow != null || p.stun > 0) return false; if (m.clear) { say(m, 'back', i); return false } p.pow = 0; p.t = 0; p.dir = 1; return true }
function shoot(m, i, pow = m.p[i].pow, aim = m.p[i].aim, x = m.p[i].x) {
  const p = m.p[i]; if (!free(m) || m.ball.by !== i || pow == null || m.clear) { p.pow = null; return false }
  x = Math.round(x); aim = Math.round(aim); const z = zone(x, aim, guarded(m, i)), v = V0 + V1 * (Math.abs(pow - z.at) < z.w ? z.at : pow); p.x = x; p.pow = null; p.hop = .35; p.dir = 1; m.from = x < ARC ? 2 : 1; m.tried++;
  Object.assign(m.ball, launch(x, aim, v), { by: -1, st: 'air', t: 0, who: i, in: false, dead: false, touch: false }); say(m, 'shot', i); return true;
}
function jump(m, i) { const p = m.p[i]; if (!free(m) || m.ball.by === i || p.jt > 0 || p.stun > 0) return false; p.jt = .001; say(m, 'jump', i); return true }
function steal(m, i) {
  const p = m.p[i], o = m.p[1 - i]; if (!m.vs || !free(m) || p.cool > 0 || p.jt > 0 || m.ball.by !== 1 - i) return false; p.cool = .9; p.swipe = .25;
  if (Math.abs(p.x - o.x) < 72 && o.safe <= 0 && Math.random() < (o.pow != null ? .3 : .42) + (p.x > o.x ? .1 : 0)) { say(m, 'steal', i); o.stun = .55; o.pow = null; take(m, i); return true }
  p.stun = .4; say(m, 'reach', i); return true;
}
function block(m, i) { const b = m.ball; if (b.st !== 'air' || b.touch || b.in || b.who === i) return false; Object.assign(b, { vx: -190, vy: 130, touch: true, dead: true, st: 'loose' }); say(m, 'block', i); return true }
const canBlock = (m, i) => { const p = m.p[i], b = m.ball; return b.st === 'air' && b.who !== i && !b.touch && !b.in && b.t < .6 && p.jt > 0 && Math.hypot(b.x - p.x - 6, b.y - HAND - lift(p)) < 33 };

function move(m, i, dt) {
  const p = m.p[i], o = m.p[1 - i], has = m.ball.by === i; for (const k of ['stun', 'cool', 'safe', 'hop', 'yay', 'swipe']) if (p[k] > 0) p[k] -= dt;
  if (p.jt > 0 && (p.jt += dt) >= .6) p.jt = 0;
  if (p.pow != null) { p.t += dt; const q = p.t / FILL % 2; p.pow = q < 1 ? q : 2 - q; return }
  let v = (has && m.vs ? 188 : 215) * p.run * (p.spd || 1); if (!m.live || m.over) v = 0; if (p.stun > 0) v *= .3; if (p.jt > 0) v *= .8;
  if (m.vs && has && Math.abs(o.x - p.x) < 40 && (o.x - p.x) * v > 0 && o.stun <= 0) v *= .42;                      // someone in the way
  p.x = clamp(p.x + v * dt, LEFT, NEAR); p.mv = Math.abs(v) > 5; if (p.mv) { p.dir = v < 0 ? -1 : 1; p.ph += Math.abs(v) * dt * .045 }
}
// mine: which players this device moves. rule: whether this device decides what happens (always, except for the guest in an online game)
function step(m, dt, rule = true) {
  const b = m.ball; if (m.ai && rule) think(m, dt);
  for (const i of m.vs ? [0, 1] : [0]) if (!m.far || m.far !== i + 1) move(m, i, dt); else { const p = m.p[i]; if (p.jt > 0 && (p.jt += dt) >= .6) p.jt = 0; for (const k of ['stun', 'cool', 'safe', 'hop', 'yay', 'swipe']) if (p[k] > 0) p[k] -= dt; if (p.pow != null) p.pow = Math.min(1, p.pow + dt / FILL); if (p.mv) p.ph += dt * 9 }
  if (m.over) { if (b.st !== 'held') fly(b, dt); return }
  if (!m.live) { if (rule && (m.wait -= dt) <= 0) m.live = true; if (b.st === 'held') return hold(m); }
  if (b.st === 'held') {
    hold(m); if (!m.vs || !rule) return;
    const p = m.p[b.by]; if (m.clear && p.x <= ARC) { m.clear = false; say(m, 'cleared', b.by) }
    if ((m.clock -= dt) <= 0) { say(m, 'clock', b.by); check(m, 1 - b.by) } return;
  }
  if (b.st === 'back') {                                  // free shooting: the ball hops back to the shooter's hands
    b.left -= dt; const p = m.p[0]; if (b.left <= 0) { Object.assign(b, { by: 0, st: 'held', in: false, touch: false }); say(m, 'catch', 0); return hold(m) }
    b.vy -= G * dt; b.y = Math.max(R, b.y + b.vy * dt); b.x += (p.x + 16 - b.x) * Math.min(1, dt / b.left); return;
  }
  b.t += dt; const h = fly(b, dt); if (h.rim || h.board) { if (!b.touch) m.clock = Math.max(m.clock, 10); b.touch = true; say(m, h.board ? 'board' : 'rim', b.who) } if (h.floor) say(m, 'bounce', b.who);
  if (h.in && rule) {
    const i = b.who; m.made++; m.row++; m.best = Math.max(m.best, m.row); m.p[i].yay = 1.1; b.st = 'net';
    if (m.vs) { m.score[i] += m.from; say(m, 'score', i, m.from); m.gap = 1.2; if (m.score[i] >= WIN) { m.over = true; m.win = i; m.p[i].yay = 9; say(m, 'win', i) } } else say(m, 'score', i, m.from);
    return;
  }
  if (h.in) b.st = 'net';
  if (!m.vs) {
    if (h.floor || b.t > 5) { if (!b.in) { m.row = 0; say(m, 'miss', 0) } const T = clamp(Math.abs(m.p[0].x - b.x) / 430, .5, 1); b.st = 'back'; b.left = T; b.y = R; b.vy = (75 - R) / T + G * T / 2 }
    return;
  }
  if (!rule) return;
  if (b.t > 9) return check(m, 1 - m.last);
  if (b.st === 'net') { if ((m.gap -= dt) <= 0) check(m, 1 - b.who); return }
  for (const i of [0, 1]) if (canBlock(m, i)) { block(m, i); return }
  if (h.floor && b.st === 'air') { b.st = 'loose'; b.dead = true }
  if (b.st === 'loose' || b.touch && b.vy < 0 && b.y < RIM - 25) {
    let who = -1, near = 34; for (const i of [0, 1]) { const p = m.p[i], d = Math.abs(p.x + p.dir * 10 - b.x); if (b.y < 150 + lift(p) && d < near && p.stun <= 0 && !(b.dead && b.t < .25 && i === b.who)) { near = d; who = i } }
    if (who >= 0) { say(m, 'rebound', who); take(m, who) }
  }
}
function hold(m) {                                        // the ball in someone's hands, or bouncing beside them
  const b = m.ball, p = m.p[b.by]; if (!p) return; b.d = (b.d || 0) + 1 / 60; const f = Math.abs(Math.sin(T() * (p.mv ? 9 : 6.5)));
  if (p.pow != null) { b.x = p.x + 14; b.y = 128 } else { b.x = p.x + p.dir * (p.mv ? 34 : 28); b.y = R + f * 62 } b.vx = b.vy = 0;
}
const T = () => (typeof performance === 'undefined' ? Date : performance).now() / 1000;

// ---------- the computer, always player 1 ----------
const near0 = s => (Math.random() + Math.random() + Math.random() - 1.5) * 1.15 * s;
function think(m, dt) {
  const a = m.ai, L = LEVELS[a.level], p = m.p[1], o = m.p[0], b = m.ball; p.spd = L.spd; if (!free(m)) { p.run = 0; return }
  const go = (x, slack = 8) => { p.run = Math.abs(x - p.x) < slack ? 0 : x > p.x ? 1 : -1 };
  if (b.by === 1) {
    if (p.pow != null) { p.run = 0; if (p.pow >= a.pow || p.t > FILL) shoot(m, 1); return }
    if (m.clear) return go(ARC - 25);
    if (a.spot == null || a.resets !== m.resets) { a.resets = m.resets; a.spot = Math.random() < .25 ? ARC - 10 - Math.random() * 50 : -55 - Math.random() * 200; a.t = 0; a.fake = Math.random() < .3 ? -1 : 1 }
    a.t += dt; const open = Math.abs(o.x - p.x) > 85; if (a.fake < 0 && a.t < .45) return p.run = -1;
    go(a.spot); if (!p.run && a.t > .5 && (open || a.t > 1.6) || m.clock < 4 || a.t > 4.5 && p.x > -300) { p.aim = bestAim(p.x) + near0(4); const z = zone(p.x, p.aim, guarded(m, 1)); if (wind(m, 1)) { p.run = 0; a.pow = clamp((z.at < 0 ? .5 : z.at) + near0(L.off), .05, .99); a.spot = null } } return;
  }
  a.spot = null;
  if (b.by === 0) {                                       // guard: stay between the player and the hoop, a moment behind
    if ((a.look = (a.look || 0) - dt) <= 0) { a.look = L.see * (.7 + Math.random() * .6); a.x = Math.min(NEAR, o.x + (m.clear ? 90 : 46)) } go(a.x ?? p.x, 10);
    const d = Math.abs(p.x - o.x);
    if (o.pow != null) { if (a.shot !== m.tried) { a.shot = m.tried; a.jump = Math.random() < L.block } const z = zone(o.x, o.aim); if (d < 85 && a.jump && o.pow > (z.at < 0 ? .6 : z.at) - .16) { jump(m, 1); a.jump = false } }
    else if (d < 66 && p.cool <= 0 && Math.random() < L.steal * dt) steal(m, 1); return;
  }
  // loose: run to where it's coming down
  if ((a.think = (a.think || 0) - dt) <= 0) { a.think = .12; const s = { ...b }; for (let i = 0; i < 45 && (s.y > 120 || s.vy > 0); i++) fly(s, 1 / 30); a.fall = b.st === 'air' && !b.touch ? clamp(s.x - 40, -200, NEAR) : s.x } go(a.fall, 10);
  if (b.touch && b.vy < 0 && Math.abs(b.x - p.x) < 40 && b.y > 165 && b.y < 235 && Math.random() < 6 * dt) jump(m, 1);
}
return { R, RIM, RR, BOARD, HAND, LEFT, NEAR, ARC, WIN, CLOCK, V0, V1, FILL, AIMS, LEVELS, start, check, take, wind, shoot, jump, steal, block, canBlock, step, fly, launch, zone, bestAim, lift, guarded };
})();
if (typeof module !== 'undefined') module.exports = Hoops;
