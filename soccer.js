// Soccer at Pioneer Park: two on two, with a computer goalkeeper on each side. The rules, the ball and the computer players. Change numbers here to rebalance it. No drawing, so it can be tested by itself.
// x: along the field, from one goal to the other. z: across it, 0 is the side nearest to us. h: up. Boards all around keep the ball in play. Players 0 and 2 are one team and shoot to the right, 1 and 3 shoot to the left.
const Soccer = (() => {
const L = 470, W = 430, MID = W / 2, GOAL = 68, HIGH = 66, DEEP = 46, TO = 5, TIME = 180;      // half the length, the width, half a goal, how high and deep it is, goals to win, seconds
const RUN = 178, SPRINT = 1.38, WITH = .9, REACH = 27, TACKLE = 50;                             // speeds a second, how much slower with the ball, and how near to take it or steal it
const LO = .56, HI = .8, FULL = .95;                                                            // the green part of a shot, and seconds until the dial is full
const LEVELS = [{ n: 'Easy', v: .8, aim: .5, steal: .28, keep: 74, arm: 25, fool: 74, think: .55 }, { n: 'Medium', v: .9, aim: .3, steal: .36, keep: 92, arm: 28, fool: 56, think: .32 }, { n: 'Hard', v: .99, aim: .17, steal: .46, keep: 112, arm: 31, fool: 40, think: .18 }];      // how fast they run, how far off they shoot, how often a steal works, how fast the goalkeeper is and how far they reach, how badly they can read a shot, how long they take to decide
const side = i => i % 2, dir = s => s ? -1 : 1, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), mate = i => (i + 2) % 4;
const HOME = [[-90, 130], [125, 290], [-210, 300], [230, 130]];
function start(level = 1) { const m = { level, score: [0, 0], t: TIME, gold: false, st: 'kick', wait: 1.6, off: 0, seq: 0, ev: [], over: false, win: -1, p: HOME.map(() => ({})), k: [{ z: MID, x: -L + 12 }, { z: MID, x: L - 12 }], ball: {} }; place(m, 0); return m }
// guest: this phone only shows the game, and another one keeps the score. Everyone back to their own half, and team s has the ball
function place(m, s) {
  m.p.forEach((p, i) => Object.assign(p, { x: HOME[i][0], z: HOME[i][1], f: side(i) ? Math.PI : 0, vx: 0, vz: 0, gas: 1, cool: side(i) === s ? 0 : 2.4, stun: 0, slide: 0, kick: 0, pow: null, mv: false, plan: null, think: 0, turbo: false }));
  const i = s, o = m.p[1 - s]; Object.assign(m.p[i], { x: -dir(s) * 22, z: MID }); o.x = dir(s) * 125; for (const [n, k] of m.k.entries()) { k.x = -dir(n) * (L - 12); k.z = MID; k.dive = 0; k.hold = 0 }
  m.ball = { st: 'held', by: i, x: 0, z: MID, h: 0, vx: 0, vz: 0, vh: 0, last: i, free: 0, spin: 0 }; m.st = 'kick'; m.wait = 1.6; m.seq++;
}
const ev = (m, n, i = -1) => { m.ev.push({ n, i }); if (m.ev.length > 12) m.ev.shift() };
const has = (m, i) => m.ball.st === 'held' && m.ball.by === i, team = m => m.ball.st === 'held' ? side(m.ball.by) : m.ball.st === 'keep' ? m.ball.by : -1;
const feet = p => ({ x: p.x + Math.cos(p.f) * 17, z: clamp(p.z + Math.sin(p.f) * 13, 3, W - 3) });
// how far from their goal, and where on it a shot goes. aim: -1 the near post, 1 the far one
const toGoal = (p, s) => Math.hypot(dir(s) * L - p.x, MID - p.z);
function loose(m, vx, vz, vh, i, free = .22) { Object.assign(m.ball, { st: 'free', by: -1, vx, vz, vh, last: i, free, h: Math.max(m.ball.h, 2), shot: false, to: -1 }) }
// pow: where the needle was let go, 0 to 1. aim: up or down on the stick
function shoot(m, i, pow, aim = 0, off = 0) {
  if (m.st !== 'play' || !has(m, i)) return false; const p = m.p[i], s = side(i), d = toGoal(p, s), green = pow >= LO && pow <= HI, wild = green ? 0 : pow < LO ? (LO - pow) * .5 : (pow - HI) * 2.2;
  const tz = MID + clamp(aim, -1, 1) * (GOAL - 8) + (off + (Math.random() - .5) * wild) * GOAL * 1.6 * (.6 + d / 700), v = pow < LO ? 330 + pow * 420 : 690, x = dir(s) * L, dx = x - p.x, dz = tz - p.z, n = Math.hypot(dx, dz) || 1, t = n / v, lift = green ? 24 + Math.random() * 14 : pow > HI ? 40 + (pow - HI) * 330 : 14;
  Object.assign(m.ball, feet(p)); m.ball.h = 3; loose(m, dx / n * v, dz / n * v, lift / t + 230 * t, i, .3); m.ball.shot = true; m.ball.green = green; p.kick = .32; p.f = Math.atan2(dz, dx); p.pow = null; p.cool = .35; ev(m, 'shoot', i); return true;
}
function pass(m, i) {
  if (m.st !== 'play' || !has(m, i)) return false; const p = m.p[i], q = m.p[mate(i)], d = gap(p, q), v = clamp(300 + d * .55, 330, 560), t = d / v, X = clamp(q.x + q.vx * t * .8, -L + 20, L - 20), Z = clamp(q.z + q.vz * t * .8, 14, W - 14), n = Math.hypot(X - p.x, Z - p.z) || 1;
  Object.assign(m.ball, feet(p)); loose(m, (X - p.x) / n * v, (Z - p.z) / n * v, d > 190 ? 90 : 20, i, .2); m.ball.to = mate(i); p.kick = .26; p.f = Math.atan2(Z - p.z, X - p.x); p.cool = .3; p.pow = null; ev(m, 'pass', i); return true;
}
// a slide at the ball. Near enough and in time knocks it loose, or takes it. A miss leaves them on the ground for a moment
function steal(m, i, sure = .62) {
  const p = m.p[i], b = m.ball; if (m.st !== 'play' || p.cool > 0 || p.stun > 0 || has(m, i)) return false; p.slide = .38; p.cool = .95; const at = b.st === 'held' ? m.p[b.by] : b; if (Math.hypot(at.x - p.x, at.z - p.z) < 130) p.f = Math.atan2(at.z - p.z, at.x - p.x); ev(m, 'slide', i);
  if (b.st === 'held' && side(b.by) !== side(i) && gap(p, m.p[b.by]) < TACKLE && Math.random() < sure * (m.p[b.by].turbo ? 1.1 : .92)) { const o = m.p[b.by]; o.stun = .5; o.pow = null; Object.assign(b, feet(o)); loose(m, Math.cos(p.f) * 170 + (Math.random() - .5) * 120, Math.sin(p.f) * 170 + (Math.random() - .5) * 120, 40, i, .1); p.cool = .5; ev(m, 'steal', i); return true }
  return false;
}
function goal(m, s) { if (m.guest) return; m.score[s]++; m.st = 'goal'; m.wait = 2.6; m.off = 1 - s; m.by = m.ball.last; ev(m, 'goal', s); if (m.score[s] >= TO || m.gold) { m.over = true; m.win = s; m.wait = 3 } }
// the ball on its own: rolling, bouncing off the boards and posts, and into a goal
function roll(m, dt) {
  const b = m.ball; b.free = Math.max(0, b.free - dt); b.vh -= 460 * dt; b.h += b.vh * dt; if (b.h < 0) { b.h = 0; b.vh = Math.abs(b.vh) > 60 ? -b.vh * .5 : 0 } const drag = b.h > 1 ? .25 : .95; b.vx -= b.vx * drag * dt; b.vz -= b.vz * drag * dt; const x = b.x; b.x += b.vx * dt; b.z += b.vz * dt; b.spin += Math.hypot(b.vx, b.vz) * dt * .06;
  if (b.z < 4 && b.vz < 0 || b.z > W - 4 && b.vz > 0) { b.vz *= -.72; b.z = clamp(b.z, 4, W - 4); ev(m, 'board') }
  const e = Math.sign(b.x); if (Math.abs(b.x) >= L - 3) {
    const inn = Math.abs(b.z - MID); if (m.st === 'play' && Math.abs(x) < L + 4 && (inn > GOAL - 4 || b.h > HIGH - 3)) { if (b.vx * e > 0) { const post = inn < GOAL + 6 && b.h < HIGH + 6; b.x = e * (L - 3); b.vx *= post ? -.7 : -.55; b.shot = false; ev(m, post ? 'post' : 'board') } }
    else { if (m.st === 'play' && Math.abs(b.x) > L + 3) goal(m, e > 0 ? 0 : 1); if (Math.abs(b.x) > L + DEEP - 6) { b.x = e * (L + DEEP - 6); b.vx *= -.03; b.vz *= .3 } if (Math.abs(b.x) > L) b.z = clamp(b.z, MID - GOAL + 5, MID + GOAL - 5) }
  }
}
function keeper(m, n, dt, slow) {
  const k = m.k[n], b = m.ball, own = -dir(n) * L, lv = LEVELS[m.level]; k.dive = Math.max(0, (k.dive || 0) - dt);
  if (b.st === 'keep' && b.by === n) { b.x = k.x + dir(n) * 14; b.z = k.z; b.h = 34; if ((k.hold -= dt) <= 0) { const l = [0, 1, 2, 3].filter(i => side(i) === n).sort((a, c) => open(m, c) - open(m, a)), q = m.p[l[0]], d = Math.hypot(q.x - k.x, q.z - k.z) || 1, v = clamp(280 + d * .5, 320, 560); b.h = 20; loose(m, (q.x - k.x) / d * v, (q.z - k.z) / d * v, 130, l[0], .12); b.to = l[0]; b.keep = .5; ev(m, 'throw', n) } return }
  const near = Math.abs(b.x - own), shot = b.st === 'free' && b.vx * -dir(n) > 220, t = shot ? near / Math.abs(b.vx) : 9; let want = MID + (b.z - MID) * clamp(1 - near / 900, .25, .72); if (shot && !k.see) { k.slow = .05 + Math.random() * lv.think * .7; k.off = (Math.random() + Math.random() - 1) * lv.fool } if (shot && t < .9) want = k.see > k.slow ? b.z + b.vz * t * .92 + k.off : k.z;
  k.see = shot ? (k.see || 0) + dt : 0; const v = (shot && k.see > k.slow ? lv.keep * 1.7 : lv.keep * .8) * dt; k.z += clamp(clamp(want, MID - GOAL + 8, MID + GOAL - 8) - k.z, -v, v); if (shot && t < .22 && Math.abs(want - k.z) > 16) { k.dive = .45; k.way = Math.sign(want - k.z) }
  if (m.st === 'play' && b.st === 'free' && !(b.keep > 0) && Math.abs(b.x - k.x) < 17 + Math.abs(b.vx) * .012 && Math.abs(b.z - k.z) < (k.dive ? LEVELS[m.level].arm : 17) && b.h < 60) {
    if (b.vx * -dir(n) > 0 || Math.abs(b.vx) < 160) { if (Math.abs(b.vx) > 560 && Math.random() < .4) { b.vx *= -.35; b.vz = (Math.random() - .5) * 320; b.vh = 110; b.keep = .45; b.shot = false; ev(m, 'save', n) } else { ev(m, 'save', n); Object.assign(b, { st: 'keep', by: n, vx: 0, vz: 0, vh: 0, shot: false }); k.hold = .9 } }
  } else if (m.st === 'play' && b.st === 'held' && side(b.by) !== n && Math.hypot(b.x - k.x, b.z - k.z) < 24) { m.p[b.by].stun = .4; m.p[b.by].pow = null; Object.assign(b, { st: 'keep', by: n }); k.hold = .9; ev(m, 'save', n) }
}
// how free a player is: how far away the nearest opponent is
const open = (m, i) => Math.min(...[0, 1, 2, 3].filter(j => side(j) !== side(i)).map(j => gap(m.p[i], m.p[j])));
// a computer player decides where to run, and shoots, passes or steals. Returns { x, z, run }
function think(m, i, dt) {
  const p = m.p[i], b = m.ball, s = side(i), D = dir(s), lv = LEVELS[m.level], q = m.p[mate(i)], own = team(m); let tx, tz, run = false; p.think -= dt; if (m.st !== 'play') return { x: 0, z: 0 };
  if (has(m, i)) {
    const d = toGoal(p, s), o = [0, 1, 2, 3].filter(j => side(j) !== s).map(j => m.p[j]).filter(o => (o.x - p.x) * D > -12).sort((a, c) => gap(a, p) - gap(c, p))[0], press = o ? gap(o, p) : 999;
    if (p.aim) { if ((p.aim.t -= dt) <= 0) { const a = p.aim; p.aim = null; const e = (Math.random() + Math.random() - 1) * lv.aim, need = Math.random() < .35 + (1 - lv.aim) * .6 ? (LO + HI) / 2 : Math.random() < .5 ? LO - .15 : HI + .07; shoot(m, i, need, a.z, e); } p.pow = p.aim ? (p.pow || 0) + dt : null; return { x: D * .5, z: 0 } }
    if (p.think <= 0) { p.think = lv.think * (.7 + Math.random() * .6); const k = m.k[1 - s];
      if (d < 235 + Math.random() * 60 && Math.abs(p.z - MID) < 165 || d < 130) { p.aim = { t: .28 + lv.think * .5, z: (k.z > MID ? -1 : 1) * (.55 + Math.random() * .45) }; return { x: D * .5, z: 0 } }
      if (m.ask === i || press < 74 && open(m, mate(i)) > 70 && Math.random() < .55 + .2 * m.level || (q.x - p.x) * D > 90 && open(m, mate(i)) > 100 && Math.random() < .3) { m.ask = -1; pass(m, i); return { x: 0, z: 0 } }
      p.dodge = o && press < 120 ? (p.z > o.z ? 1 : -1) * (p.z > W - 60 ? -1 : p.z < 60 ? -1 : 1) : 0 }
    tx = D * L; tz = MID + (p.z - MID) * .6; let x = tx - p.x, z = tz - p.z, n = Math.hypot(x, z) || 1; x /= n; z = z / n + (p.dodge || 0) * 1.1; n = Math.hypot(x, z) || 1; return { x: x / n * lv.v, z: z / n * lv.v, run: press < 90 && p.gas > .3 };
  }
  p.aim = null; const lead = b.st === 'free' ? .28 : .12, bx = b.x + (b.vx || 0) * lead, bz = b.z + (b.vz || 0) * lead, md = gap(q, { x: bx, z: bz }), dd = gap(p, { x: bx, z: bz }), first = dd < md - (p.chase ? -14 : 14) || dd === md && i < 2; p.chase = first;
  if (own === s || b.to === mate(i)) { const c = b.st === 'held' ? m.p[b.by] : b; tx = clamp(c.x + D * 150, -L + 60, L - 95); tz = c.z > MID ? 95 : W - 95 }              // with the ball: ahead of them, on the other side
  else if (b.to === i || own < 0 && first) { tx = bx; tz = bz; run = dd > 60 && p.gas > .25 }
  else if (own < 0) { tx = bx - D * 90; tz = MID + (bz - MID) * .3 }
  else if (first && b.st === 'held') { const o = m.p[b.by]; tx = o.x - D * 20; tz = o.z + (MID - o.z) * .06; run = gap(p, o) > 120 && p.gas > .4; if (gap(p, o) < TACKLE * .92 && p.cool <= 0 && p.think <= 0) { p.think = .3 + lv.think * 2.2; steal(m, i, lv.steal) } }
  else { const o = [0, 1, 2, 3].filter(j => side(j) !== s && !has(m, j)).map(j => m.p[j]).sort((a, c) => (a.x - c.x) * D)[0]; tx = o.x - D * 45; tz = o.z + (MID - o.z) * .25 }
  const x = clamp(tx, -L + 25, L - 25) - p.x, z = clamp(tz, 16, W - 16) - p.z, n = Math.hypot(x, z); return n < 9 ? { x: 0, z: 0 } : { x: x / n * lv.v * Math.min(1, n / 22), z: z / n * lv.v * Math.min(1, n / 22), run };
}
// one player moves. go: { x, z: which way, run }
function move(m, i, go, dt) {
  const p = m.p[i]; p.cool = Math.max(0, p.cool - dt); p.stun = Math.max(0, p.stun - dt); p.slide = Math.max(0, p.slide - dt); p.kick = Math.max(0, p.kick - dt); if (m.st !== 'play') go = { x: 0, z: 0 };
  let n = Math.hypot(go.x, go.z), k = n > 1 ? 1 / n : 1; p.turbo = !!go.run && n > .3 && p.gas > .02 && !p.stun; p.gas = clamp(p.gas + (p.turbo ? -.3 : .16) * dt, 0, 1);
  const v = RUN * (p.turbo ? SPRINT : 1) * (has(m, i) ? WITH : 1) * (p.pow != null ? .5 : 1) * (p.stun > 0 ? .12 : 1); let vx = go.x * k * v, vz = go.z * k * v; if (p.slide > 0) { vx = Math.cos(p.f) * 265; vz = Math.sin(p.f) * 265 } else if (p.cool > .55 && p.cool < .96 && !p.kick) { vx *= .45; vz *= .45 }
  const a = Math.min(1, dt * 11); p.vx += (vx - p.vx) * a; p.vz += (vz - p.vz) * a; p.x = clamp(p.x + p.vx * dt, -L + 10, L - 10); p.z = clamp(p.z + p.vz * dt, 8, W - 8); p.mv = Math.hypot(p.vx, p.vz) > 24; if (n > .15 && !p.slide && !p.kick) p.f = Math.atan2(go.z, go.x);
}
// the ball at the feet of whoever has it
function carry(m, dt) { const b = m.ball, p = m.p[b.by], f = feet(p), k = Math.min(1, dt * 18); b.x += (f.x - b.x) * k; b.z += (f.z - b.z) * k; b.h = p.mv ? Math.abs(Math.sin(b.spin * 1.6)) * 3 : 0; b.spin += Math.hypot(p.vx, p.vz) * dt * .06; b.vx = p.vx; b.vz = p.vz }
// everything besides the players: the ball, the goalkeepers and the clock. Whoever runs the game calls it
function world(m, dt) {
  const b = m.ball; for (const [i, p] of m.p.entries()) for (const [j, q] of m.p.entries()) if (j > i) { const d = gap(p, q) || 1; if (d < 24) { const e = (24 - d) / 2 / d, x = (p.x - q.x) * e, z = (p.z - q.z) * e; if (!p.far) { p.x += x; p.z += z } if (!q.far) { q.x -= x; q.z -= z } } }      // far: someone on another phone, who moves themselves
  if (m.wait > 0) { m.wait -= dt; if (m.st === 'goal') roll(m, dt); if (m.wait <= 0 && !m.over) { if (m.st === 'goal') place(m, m.off); else m.st = 'play' } if (m.st !== 'play') return }
  if (m.over) return; if (m.t > 0 && (m.t -= dt) <= 0) { m.t = 0; if (m.score[0] !== m.score[1]) { m.over = true; m.st = 'goal'; m.wait = 2; m.win = m.score[0] > m.score[1] ? 0 : 1; ev(m, 'end'); return } m.gold = true; ev(m, 'gold') }
  b.keep = Math.max(0, (b.keep || 0) - dt);
  if (b.st === 'held') carry(m, dt);
  else if (b.st === 'free') {
    roll(m, dt); if (m.st !== 'play') return; let best = -1, near = REACH; m.p.forEach((p, i) => { if (p.stun > 0 || b.free > 0 && (i === b.last || b.shot && side(i) === side(b.last)) || b.h > 44 || Math.hypot(b.vx, b.vz) > 610 && Math.random() > .25) return; const d = Math.hypot(p.x - b.x, p.z - b.z) - (b.to === i ? 7 : 0); if (d < near) { best = i; near = d } });
    if (best >= 0) { const was = b.last; Object.assign(b, { st: 'held', by: best, last: best, vh: 0, shot: false, to: -1 }); m.p[best].think = .12; if (was !== best) ev(m, 'take', best) }
  }
  keeper(m, 0, dt); keeper(m, 1, dt);
}
return { L, W, MID, GOAL, HIGH, DEEP, TO, TIME, LO, HI, FULL, LEVELS, REACH, TACKLE, RUN, SPRINT, side, dir, mate, gap, start, place, has, team, feet, toGoal, shoot, pass, steal, think, move, roll, carry, world, open };
})();
if (typeof module !== 'undefined') module.exports = Soccer;
