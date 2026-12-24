// Half court basketball: the ball, shots, steals, blocks, scoring and the computer opponent. No drawing here, so it can be tested on its own.
// The hoop is at x 0, z 0. x goes along the back of the court, z goes from the hoop out toward half court, y is height. A rider is about 165 tall.
const Hoops = (() => {
const G = 900, R = 11, RIM = 285, RR = 25, BOARD = -42, HAND = 165, WIDE = 420, BACK = -75, FRONT = 610, ARC = 385;      // BOARD: z of the backboard. ARC: shots from outside it count 2
const WIN = 11, CLOCK = 20, FILL = .85, LATE = 1.12, SWEET = .86, JUMP = .6, LEAP = 85, HOP = 66;                        // FILL: seconds for the shot meter to fill. SWEET: the middle of its green part. LATE: held this long, the shot goes by itself
const LEVELS = [{ n: 'Easy', off: .17, block: .08, steal: .1, spd: .74, see: .5 }, { n: 'Medium', off: .115, block: .2, steal: .22, spd: .86, see: .32 }, { n: 'Hard', off: .075, block: .38, steal: .38, spd: .97, see: .18 }];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), far = p => Math.hypot(p.x, p.z), gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const TIMERS = ['stun', 'cool', 'safe', 'yay', 'swipe', 'dash', 'dcool', 'land'];
// mx, mz: where the player pushes, up to 1. fx, fz: where they face. pow: how full the shot meter is. turbo: sprint or guard is held. gas: how much of it is left
const man = (x, z) => ({ x, z, mx: 0, mz: 0, fx: 0, fz: -1, pow: null, w: 0, jt: 0, ph: 0, gas: 1, turbo: false, stun: 0, cool: 0, safe: 0, yay: 0, swipe: 0, dash: 0, dcool: 0, land: 0, from: 0 });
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
const guarded = (m, i) => { if (!m.vs) return false; const p = m.p[i], o = m.p[1 - i], d = gap(p, o), r = far(p); return d < 100 && (d < 45 || far(o) < r + 15) };
// half the width of the green part of the meter: small from far out, and smaller with someone in your face or on the run
const green = (m, i) => { const p = m.p[i]; return clamp(.125 - .062 * far(p) / ARC, .052, .125) * (guarded(m, i) ? .66 : 1) * (p.mv ? .85 : 1) };
// how well a shot was timed: 0 is the middle of the green, -1 to 1 is green, below is early, above is late
const timing = p => (p.pow - SWEET) / p.w;
const noise = (x, z, e) => { const v = Math.sin(x * 12.9898 + z * 78.233 + e * 37.719) * 43758.5453; return (v - Math.floor(v)) * 2 - 1 };          // the same on both phones in an online game

// vs: a second player. first: who has the ball first
function start(vs, first = 0) {
  const m = { vs, p: [man(0, 300), man(0, 200)], ball: { x: 0, y: 80, z: 300, vx: 0, vy: 0, vz: 0, by: 0, st: 'held' }, score: [0, 0], live: !vs, wait: 0, over: false, win: -1, last: 0, clear: false, clock: CLOCK, from: 1, made: 0, tried: 0, row: 0, best: 0, ev: [], resets: 0, ai: null };
  if (vs) check(m, first); return m;
}
const say = (m, k, who, n) => m.ev.push({ k, who, n });
function place(m, who) { m.p[who] = man(0, ARC + 65); m.p[1 - who] = Object.assign(man(0, ARC - 45), { fz: 1 }) }
function check(m, who) {                                  // who gets the ball at the top
  place(m, who); m.live = false; m.wait = 1.3; m.last = who; m.clear = false; m.clock = CLOCK; m.resets++; Object.assign(m.ball, { by: who, st: 'held', in: false, dead: false, touch: false }); if (m.ai) m.ai.spot = null; say(m, 'check', who);
}
function take(m, i) {                                     // player i gets a loose ball, or steals it
  Object.assign(m.ball, { by: i, st: 'held', in: false, dead: false, touch: false }); const p = m.p[i]; p.safe = .7; p.pow = null; p.dash = 0;
  if (m.vs && i !== m.last) { m.last = i; m.clear = far(p) < ARC; m.clock = CLOCK; if (m.clear) say(m, 'clear', i) }
}
const free = m => m.live && !m.over;
function wind(m, i) {                                     // start a jump shot: the meter begins to fill
  const p = m.p[i]; if (!free(m) || m.ball.by !== i || p.pow != null || p.stun > 0 || p.land > 0) return false; if (m.clear) { say(m, 'back', i); return false }
  p.w = green(m, i); p.pow = 0; p.dash = 0; face(p, -p.x, -p.z); return true;
}
function shoot(m, i, e = timing(m.p[i])) {                // e: how it was timed
  const p = m.p[i]; if (!free(m) || m.ball.by !== i || m.clear) { p.pow = null; return false }
  p.x = Math.round(p.x); p.z = Math.round(p.z); e = Math.round(clamp(e, -9, 9) * 100) / 100; const up = lift(p), a = Math.abs(e), d = far(p) || 1, ux = -p.x / d, uz = -p.z / d;
  let miss = 0, side = 0; if (a > 1) { miss = Math.sign(e) * ((e > 0 ? 16 : 12) + Math.min(4, a - 1) * (e > 0 ? 27 : 21)); side = noise(p.x, p.z, e) * (5 + Math.min(4, a - 1) * 9) }          // early is short, late is long. Just outside the green can still roll in
  m.from = d > ARC ? 2 : 1; m.tried++; p.from = up; p.land = .26; p.pow = null; p.jt = 0; face(p, ux, uz);
  Object.assign(m.ball, launch(p.x + ux * 6, HAND + 31 + up, p.z + uz * 6, ux * miss - uz * side, uz * miss + ux * side), { by: -1, st: 'air', t: 0, who: i, in: false, dead: false, touch: false }); say(m, 'shot', i, e); return true;
}
function jump(m, i) { const p = m.p[i]; if (!free(m) || m.ball.by === i || p.jt > 0 || p.stun > 0 || p.land > 0) return false; p.jt = .001; say(m, 'jump', i); return true }
function steal(m, i) {
  const p = m.p[i], o = m.p[1 - i]; if (!m.vs || !free(m) || p.cool > 0 || p.jt > 0 || m.ball.by !== 1 - i) return false; p.cool = .9; p.swipe = .25; face(p, o.x - p.x, o.z - p.z);
  const front = (p.x - o.x) * o.fx + (p.z - o.z) * o.fz > 0;                                                             // easier from in front, and from someone sprinting. A crossover keeps the ball safe
  if (gap(p, o) < 80 && o.safe <= 0 && o.dash <= 0 && o.pow == null && Math.random() < .3 + (front ? .14 : 0) + (o.turbo && o.mv ? .14 : 0)) { say(m, 'steal', i); o.stun = .55; take(m, i); return true }
  p.stun = .38; say(m, 'reach', i); return true;
}
function cross(m, i) {                                    // a quick burst to one side. It can leave the other player flat footed
  const p = m.p[i], o = m.p[1 - i]; if (!free(m) || m.ball.by !== i || p.pow != null || p.dcool > 0 || p.stun > 0 || p.land > 0) return false;
  let x = p.mx, z = p.mz; if (Math.hypot(x, z) < .2) { const s = m.vs ? Math.sign((o.x - p.x) * p.fz - (o.z - p.z) * p.fx) || 1 : Math.random() < .5 ? 1 : -1; x = -p.fz * s; z = p.fx * s }
  face(p, x, z); p.dash = .24; p.dcool = 1.5; say(m, 'cross', i); return true;
}
function fooled(m, i) { const o = m.p[1 - i]; if (m.vs && gap(m.p[i], o) < 110 && o.jt <= 0 && Math.random() < .45) { o.stun = Math.max(o.stun, .5); say(m, 'fooled', i); return true } return false }
function block(m, i) { const b = m.ball, p = m.p[i]; if (b.st !== 'air' || b.touch || b.in || b.who === i) return false; Object.assign(b, { vx: b.x * .3 - b.vx * .5 + p.fx * 60, vy: 120, vz: Math.abs(b.vz) * .5 + 90, touch: true, dead: true, st: 'loose', t: 0 }); say(m, 'block', i); return true }
const canBlock = (m, i) => { const p = m.p[i], b = m.ball; return b.st === 'air' && b.who !== i && !b.touch && !b.in && b.t < .4 && p.jt > 0 && Math.hypot(b.x - p.x, b.z - p.z) < 56 && b.y < HAND + 51 + lift(p) && b.y > HAND - 30 };

function tick(p, dt) { for (const k of TIMERS) if (p[k] > 0) p[k] = Math.max(0, p[k] - dt); if (p.jt > 0 && (p.jt += dt) >= JUMP) p.jt = 0 }
function move(m, i, dt) {
  const p = m.p[i], o = m.p[1 - i], has = m.ball.by === i; tick(p, dt);
  if (p.pow != null) { p.pow += dt / FILL; p.mv = false; p.x = clamp(p.x + p.mx * 30 * dt, -WIDE, WIDE); p.z = clamp(p.z + p.mz * 30 * dt, BACK, FRONT); return }
  let x = p.mx, z = p.mz, l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; l = 1 }
  const foe = m.vs && m.ball.by === 1 - i, guard = foe && p.turbo;
  if (guard) {                                            // Guard held: slide to stay between the other player and the hoop. The stick still counts for a little
    const d = far(o) || 1, k = Math.min(52, d * .6), gx = o.x - o.x / d * k - p.x, gz = o.z - o.z / d * k - p.z, q = Math.hypot(gx, gz); x = x * .3; z = z * .3; if (q > 5) { const s = Math.min(1, q / 26); x += gx / q * s; z += gz / q * s } l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; l = 1 }
  }
  const run = p.turbo && p.gas > 0 && l > .1 && !guard; p.gas = clamp(p.gas + (run ? -dt / 2.4 : guard ? -dt / 9 : dt / 4), 0, 1); if (p.gas <= 0) p.turbo = false;
  let v = (has && m.vs ? 205 : 225) * (p.spd || 1) * (run ? 1.38 : guard ? 1.06 : 1); if (!m.live || m.over) v = 0; if (p.stun > 0) v *= .22; if (p.jt > 0 || p.land > 0) v *= .55;
  if (p.dash > 0) { x = p.fx; z = p.fz; l = 1; v = 470 }
  if (m.vs && has && p.dash <= 0 && o.stun <= 0 && gap(p, o) < 62 && (o.x - p.x) * x + (o.z - p.z) * z > 0) v *= .5;                      // someone in the way
  p.x = clamp(p.x + x * v * dt, -WIDE, WIDE); p.z = clamp(p.z + z * v * dt, BACK, FRONT); p.mv = l * v > 12; if (p.mv) { p.ph += l * v * dt * .045; if (p.dash <= 0) face(p, x, z) } if (foe && !p.mv || guard) face(p, o.x - p.x, o.z - p.z);
  if (Math.abs(p.x) < 26 && p.z < -42) p.z = p.z > -62 ? -42 : p.z;                                                       // the pole
}
function apart(m, only) {                                 // two players can't stand in the same place. only: the one player this device may move
  const [a, b] = m.p, d = gap(a, b) || 1, q = 44 - d; if (q <= 0) return; const x = (b.x - a.x) / d || .6, z = (b.z - a.z) / d || .8;
  for (const [p, s, i] of [[a, -1, 0], [b, 1, 1]]) if (only == null || only === i) { const k = only == null ? q / 2 : q; p.x = clamp(p.x + x * s * k, -WIDE, WIDE); p.z = clamp(p.z + z * s * k, BACK, FRONT) }
}
// rule: whether this device decides what happens (always, except for the guest in an online game). m.far: which player another device moves, plus 1
function step(m, dt, rule = true) {
  const b = m.ball; if (m.ai && rule) think(m, dt);
  for (const i of m.vs ? [0, 1] : [0]) if (!m.far || m.far !== i + 1) move(m, i, dt); else { const p = m.p[i]; tick(p, dt); if (p.pow != null) p.pow = Math.min(LATE, p.pow + dt / FILL); if (p.mv) p.ph += dt * 9 }
  if (m.vs && m.live) apart(m, m.far ? 2 - m.far : null);
  if (m.over) { if (b.st !== 'held') fly(b, dt); return }
  if (!m.live) { if (rule && (m.wait -= dt) <= 0) m.live = true; if (b.st === 'held') return hold(m) }
  if (b.st === 'held') {
    hold(m); if (!m.vs || !rule) return;
    const p = m.p[b.by]; if (m.clear && far(p) >= ARC) { m.clear = false; say(m, 'cleared', b.by) }
    if ((m.clock -= dt) <= 0 && p.pow == null) { say(m, 'clock', b.by); check(m, 1 - b.by) } return;
  }
  if (b.st === 'back') {                                  // free shooting: the ball hops back to the shooter's hands
    b.left -= dt; const p = m.p[0]; if (b.left <= 0) { Object.assign(b, { by: 0, st: 'held', in: false, touch: false }); say(m, 'catch', 0); return hold(m) }
    b.vy -= G * dt; b.y = Math.max(R, b.y + b.vy * dt); const k = Math.min(1, dt / b.left); b.x += (p.x - b.x) * k; b.z += (p.z - b.z) * k; return;
  }
  b.t += dt; const h = fly(b, dt); if (h.rim || h.board) { if (!b.touch) m.clock = Math.max(m.clock, 10); b.touch = true; say(m, h.board ? 'board' : 'rim', b.who) } if (h.floor) say(m, 'bounce', b.who);
  if (h.in && rule) {
    const i = b.who; m.made++; m.row++; m.best = Math.max(m.best, m.row); m.p[i].yay = 1.1; b.st = 'net';
    if (m.vs) { m.score[i] += m.from; say(m, 'score', i, m.from); m.gap = 1.2; if (m.score[i] >= WIN) { m.over = true; m.win = i; m.p[i].yay = 9; say(m, 'win', i) } } else say(m, 'score', i, m.from);
    return;
  }
  if (h.in) b.st = 'net';
  if (!m.vs) {
    if (h.floor || b.t > 5) { if (!b.in) { m.row = 0; say(m, 'miss', 0) } const T = clamp(gap(m.p[0], b) / 430, .5, 1); b.st = 'back'; b.left = T; b.y = R; b.vy = (75 - R) / T + G * T / 2 }
    return;
  }
  if (!rule) return;
  if (b.t > 9) return check(m, 1 - m.last);
  if (b.st === 'net') { if ((m.gap -= dt) <= 0) check(m, 1 - b.who); return }
  for (const i of [0, 1]) if (canBlock(m, i)) { block(m, i); return }
  if (h.floor && b.st === 'air') { b.st = 'loose'; b.dead = true }
  if (b.st === 'loose' || b.touch && b.vy < 0 && b.y < RIM - 25) {
    let who = -1, near = 48; for (const i of [0, 1]) { const p = m.p[i], d = gap(p, b); if (b.y < 185 + lift(p) && d < near && p.stun <= 0 && !(b.dead && b.t < .25)) { near = d; who = i } }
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

// ---------- the computer, always player 1 ----------
const near0 = s => (Math.random() + Math.random() + Math.random() - 1.5) * 1.15 * s;
function think(m, dt) {
  const a = m.ai, L = LEVELS[a.level], p = m.p[1], o = m.p[0], b = m.ball; p.spd = L.spd; if (!free(m)) { p.mx = p.mz = 0; p.turbo = false; return }
  const stop = () => { p.mx = p.mz = 0; return true }, go = (x, z, slack = 12) => { const d = Math.hypot(x - p.x, z - p.z); if (d < slack) return stop(); p.mx = (x - p.x) / d; p.mz = (z - p.z) / d; return false };
  if (b.by === 1) {
    if (p.pow != null) { stop(); if (p.pow >= a.pow) shoot(m, 1); return }
    if (m.clear) { const d = far(p) || 1; p.turbo = a.level > 0 && p.gas > .3; go(p.x / d * (ARC + 40), Math.max(p.z / d, .25) * (ARC + 40), 4); return }
    if (a.spot == null || a.resets !== m.resets) {       // pick somewhere to shoot from
      a.resets = m.resets; const out = Math.random() < .25, r = out ? ARC + 12 + Math.random() * 40 : 55 + Math.random() * 230, t = (Math.random() - .5) * 2.3; a.spot = [Math.sin(t) * r, Math.max(-20, Math.cos(t) * r)]; a.t = 0;
    }
    a.t += dt; const d = gap(p, o), tight = d < 90; p.turbo = a.level > 0 && !tight && a.t > .3 && p.gas > .25;
    if (tight && a.t > .5 && p.dcool <= 0 && Math.random() < (1 + a.level) * dt) { const s = Math.random() < .5 ? 1 : -1, r = far(p) || 1; p.mx = -p.x / r * .5 + -p.z / r * s; p.mz = -p.z / r * .5 + p.x / r * s; if (cross(m, 1)) fooled(m, 1); return }
    const there = go(...a.spot);
    if (there && (!tight || a.t > 2.2) || m.clock < 3 || a.t > 4.5 && far(p) < ARC || o.stun > .15 && far(p) < 300) if (wind(m, 1)) { stop(); a.pow = clamp(SWEET + near0(L.off), .3, LATE - .02); a.spot = null } return;
  }
  a.spot = null; p.turbo = false;
  if (b.by === 0) {                                       // guard: stay between the player and the hoop, a moment behind
    if ((a.look = (a.look || 0) - dt) <= 0) { a.look = L.see * (.7 + Math.random() * .6); const d = far(o) || 1, k = m.clear ? 110 : Math.min(58, d * .6); a.x = o.x - o.x / d * k; a.z = o.z - o.z / d * k; a.lost = Math.hypot(a.x - p.x, a.z - p.z) > 90 } go(a.x ?? p.x, a.z ?? p.z, 14); p.turbo = false; if (a.lost && a.level > 0) p.spd = L.spd * 1.22;
    const d = gap(p, o);
    if (o.pow != null) { if (a.shot !== m.tried) { a.shot = m.tried; a.jump = Math.random() < L.block; a.when = .5 + Math.random() * .25 } if (d < 95 && a.jump && o.pow > a.when) { jump(m, 1); a.jump = false } }
    else if (d < 74 && p.cool <= 0 && Math.random() < L.steal * dt) steal(m, 1); return;
  }
  // loose: run to where it's coming down
  if ((a.think = (a.think || 0) - dt) <= 0) { a.think = .12; const s = { ...b }; for (let i = 0; i < 45 && (s.y > 150 || s.vy > 0); i++) fly(s, 1 / 30); const r = Math.hypot(s.x, s.z); a.fx = s.x; a.fz = b.st === 'air' && !b.touch && r < 70 ? 75 : s.z; } p.turbo = a.level > 0; go(a.fx, a.fz, 10);
  if (b.touch && b.vy < 0 && gap(b, p) < 45 && b.y > 185 && b.y < 255 && Math.random() < 6 * dt) jump(m, 1);
}
return { R, RIM, RR, BOARD, HAND, WIDE, BACK, FRONT, ARC, WIN, CLOCK, FILL, SWEET, LATE, JUMP, LEVELS, start, place, check, take, wind, shoot, timing, green, jump, steal, cross, fooled, block, canBlock, step, fly, launch, lift, guarded, face, far, gap, bounce };
})();
if (typeof module !== 'undefined') module.exports = Hoops;
