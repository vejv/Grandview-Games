// The home run derby at Pioneer Park: the pitches, the swing and how far the ball goes. Change numbers here to rebalance it. No drawing, so it can be tested by itself.
// Everyone gets the same pitches and bats at the same time, each on their own screen. Feet and seconds. x: to the right of home plate, y: toward center field, h: up.
const Derby = (() => {
const PITCHES = 10, MOUND = 55, LEVELS = [{ n: 'Easy', hit: .3 }, { n: 'Medium', hit: .45 }, { n: 'Hard', hit: .62 }];      // hit: how often a computer player hits one out
const WINDUP = 1.15, REST = 1.1, SWING = .1;          // seconds before each pitch leaves the hand, after each one is over, and from the press until the bat is over the plate
const WINDOW = .17, BAT = 1.25, POWER = { win: .1, bat: .8, mph: 5 };      // how far off the timing can be, how far off the bat can be, and both when swinging for the fences
const hash = (a, b, c = 0) => { let h = 2166136261; for (const v of [a, b, c]) { h = Math.imul(h ^ v, 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477) } h ^= h >>> 15; return (h >>> 0) / 4294967296 };
// pitch number i, from 0: how long it's in the air, where it crosses the plate, and how it bends on the way. The last one is gold and counts double
function pitch(no, i) {
  const r = k => hash(no, i, k), gold = i === PITCHES - 1, kind = gold ? 0 : i < 2 ? 0 : [0, 0, 1, 2, 3][r(1) * 5 | 0];
  return { gold, kind, t: [1.12, 1.4, 1.22, .98][kind] - i * .012, x: (r(2) - .5) * 1.7, h: 1.8 + r(3) * 1.7, bend: kind === 2 ? (r(4) < .5 ? -1 : 1) * 1.9 : 0, drop: kind === 1 ? 1.4 : .5 };
}
const KINDS = ['Fastball', 'Slowball', 'Curveball', 'Heater'];
// where the ball is, u from 0 (the hand) to 1 (the plate) and a little past it
const at = (p, u) => ({ x: p.x * u + p.bend * Math.sin(Math.min(1, u) * Math.PI) * .8, y: MOUND * (1 - u), h: 5.6 + (p.h - 5.6) * u + p.drop * Math.sin(Math.min(1, u) * Math.PI) * 1.3 });
const fence = a => 325 + 75 * Math.cos(2 * a) ** 2 * (Math.abs(a) < Math.PI / 4 ? 1 : 0), WALL = 10;      // how far the fence is, straight out at angle a from center, and how high it is
// off: seconds the bat was late (more than 0) or early. bat: where it was. power: swung for the fences. Returns null for a miss, or the ball's way: { mph, up, side: angles, q: how good, foul }
function hit(p, off, bat, power, r = Math.random) {
  const w = power ? POWER.win : WINDOW, b = power ? POWER.bat : BAT, dx = p.x - bat.x, dh = p.h - bat.h, d = Math.hypot(dx, dh) / b, t = off / w; if (Math.abs(t) > 1 || d > 1) return null;
  const q = (1 - t * t * .75) * (1 - d * d * .8), side = t * .8 + dx * .1 + (r() - .5) * .1, up = .47 + dh * .42 + (r() - .5) * .07;
  return { mph: 57 + 49 * q + (power ? POWER.mph : 0) + r() * 2, up: Math.max(-.25, Math.min(1.35, up)), side, q, foul: Math.abs(side) > Math.PI / 4 };
}
// the ball's whole way: where it is every 1/30 s, whether it clears the fence, and how far it goes before it lands
const STEP = 1 / 30;
function fly(b, h = 3) {
  const v = b.mph * 1.467, c = Math.cos(b.up); let x = 0, y = 1, vx = v * c * Math.sin(b.side), vy = v * c * Math.cos(b.side), vh = v * Math.sin(b.up), out = false, off = false, dist = 0, gone = false; const way = [[x, y, h]];
  for (let i = 0; i < 300; i++) {
    const s = Math.hypot(vx, vy, vh), k = .00125 * s * STEP; vx -= vx * k; vy -= vy * k; vh -= vh * k + 32 * STEP; x += vx * STEP; y += vy * STEP; h += vh * STEP; const d = Math.hypot(x, y), F = fence(Math.atan2(x, y));
    if (!gone && !b.foul && d >= F) { gone = true; if (h > WALL && !dist) out = true; else { off = true; vx *= -.3; vy *= -.3; x += vx * STEP * 2; y += vy * STEP * 2 } }
    if (h < 0) { if (!dist) dist = d; h = 0; if (Math.abs(vh) < 5) { vh = 0 } else vh *= -.42; vx *= .72; vy *= .72; if (Math.hypot(vx, vy) < 6) { way.push([x, y, h]); break } }
    way.push([x, y, h]); if (out && dist) break;
  }
  return { way, out, wall: off && !out, dist: Math.round(dist || Math.hypot(x, y)) };
}
// how a computer player does on pitch i: how far it goes, and whether it's out. The same on everyone's screen
function cpu(no, seat, i, level) { const r = hash(no, 100 + seat, i), hit = r < LEVELS[level].hit, d = hash(no, 200 + seat, i); return hit ? { out: true, dist: Math.round(385 + d * 80 + level * 8) } : { out: false, dist: r > .82 ? 0 : Math.round(140 + d * 220) } }
const worth = i => i === PITCHES - 1 ? 2 : 1;
// a computer player's score after n pitches: { s: home runs, d: feet in all of them }
function tally(no, seat, n, level) { const o = { s: 0, d: 0 }; for (let i = 0; i < n; i++) { const c = cpu(no, seat, i, level); if (c.out) { o.s += worth(i); o.d += c.dist } } return o }
// who's first: the most home runs, then the most feet. l: [{ s, d }]
const best = l => l.reduce((b, q, i) => q.s > l[b].s || q.s === l[b].s && q.d > l[b].d ? i : b, 0);
return { PITCHES, MOUND, LEVELS, KINDS, WINDUP, REST, SWING, WINDOW, BAT, POWER, WALL, STEP, hash, pitch, at, fence, hit, fly, cpu, worth, tally, best };
})();
if (typeof module !== 'undefined') module.exports = Derby;
