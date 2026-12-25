// Darts in the garage: the board, 301, 501 and Cricket 200, the computer players, and what's shared online. No screens here, only rules and
// the board's picture. Lengths are in millimetres from the middle of the board, y down, the way a real board is measured. The two thin
// rings and the bull are a little bigger than real ones, so a finger on a phone can find them.
if (typeof module !== 'undefined') module.exports = {};
const Darts = (() => {
const RING = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];          // clockwise from the top
const BULL = 8, OUTER = 17, TRIPLE = [96, 109], DOUBLE = [158, 171], EDGE = 215;
// ---- the rules. Change them here ----
const KINDS = [
  { n: '301', from: 301, about: 'Start at 301 and get to exactly zero.' },
  { n: '501', from: 501, about: 'Start at 501 and get to exactly zero.' },
  { n: 'Cricket 200', lead: 200, about: 'Close 15 to 20 and the bull, and score on what the others left open.' }];
const NUMS = [20, 19, 18, 17, 16, 15, 25], CLOSED = 3, HAND = 3;          // the numbers in Cricket, marks to close one, darts in a turn
const PAUSE = 1.6, CLOCK = 30;                           // seconds to look at a finished turn, and to throw a dart when friends are waiting
// ---- throwing: the needle goes back and forth, and the middle is dead on. Left of it lands low, right of it lands high ----
const SWEEP = .62, GREEN = .045, REACH = 330, SWAY = 5, HAND_SD = 2.5;
const LEVELS = [{ n: 'Easy', sd: 36 }, { n: 'Medium', sd: 22 }, { n: 'Hard', sd: 14 }];
const swing = t => { const u = (t / SWEEP) % 2; return u < 1 ? u : 2 - u };
const sway = t => ({ x: Math.sin(t * 2.1) * SWAY, y: Math.cos(t * 1.63) * SWAY });
const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(Math.random() * 2 * Math.PI);
const land = (a, p) => ({ x: a.x + gauss() * HAND_SD, y: a.y - (p - .5) * REACH + gauss() * HAND_SD });

// what's at x,y: the number n, how many times it counts, and what to call it
function at(x, y) {
  const r = Math.hypot(x, y); if (r <= OUTER) return r <= BULL ? { n: 25, by: 2, pts: 50, say: 'Bullseye' } : { n: 25, by: 1, pts: 25, say: 'Bull' };
  if (r > DOUBLE[1]) return { n: 0, by: 0, pts: 0, say: 'Miss' };
  const n = RING[Math.floor(((Math.atan2(x, -y) / Math.PI * 10 + 20.5) % 20))], by = r >= DOUBLE[0] ? 2 : r >= TRIPLE[0] && r <= TRIPLE[1] ? 3 : 1;
  return { n, by, pts: n * by, say: (by === 3 ? 'Triple ' : by === 2 ? 'Double ' : '') + n };
}
// the middle of a spot on the board, to aim at. A plain number is the wide part between the rings
function spot(n, by = 1) {
  if (n === 25) return { x: 0, y: 0 }; const a = RING.indexOf(n) * Math.PI / 10, r = by === 3 ? (TRIPLE[0] + TRIPLE[1]) / 2 : by === 2 ? (DOUBLE[0] + DOUBLE[1]) / 2 : 134;
  return { x: Math.sin(a) * r, y: -Math.cos(a) * r };
}
const start = (kind, n, first = 0) => ({ kind, score: Array(n).fill(KINDS[kind].from || 0), marks: Array.from({ length: n }, () => Array(7).fill(0)), turn: first % n, darts: [], was: KINDS[kind].from || 0, seq: 0, wait: 0, bust: false, over: false, win: -1 });
const cricket = m => !!KINDS[m.kind].lead, shut = (m, i) => m.marks[i].every(k => k >= CLOSED), best = (m, i) => Math.max(...m.score.filter((_, j) => j !== i));
// a dart lands. Returns what happened
function hit(m, x, y) {
  if (m.over || m.wait > 0) return null; const i = m.turn, s = at(x, y), e = { i, s, got: 0, marks: 0, bust: false, win: false }; m.darts.push({ x, y }); m.seq++;
  if (cricket(m)) {
    const k = NUMS.indexOf(s.n); if (k >= 0) for (let j = 0; j < s.by; j++) {
      if (m.marks[i][k] < CLOSED) { m.marks[i][k]++; e.marks++ }
      else if (m.marks.some((q, o) => o !== i && q[k] < CLOSED) && m.score[i] - best(m, i) < KINDS[m.kind].lead) { m.score[i] += s.n; e.got += s.n }
    }
    m.win = m.score.findIndex((v, j) => shut(m, j) && v >= best(m, j)); m.over = m.win >= 0;
  } else if (s.pts > m.score[i]) { m.score[i] = m.was; m.bust = e.bust = true } else { e.got = s.pts; m.score[i] -= s.pts; if (!m.score[i]) { m.over = true; m.win = i } }
  e.win = m.over; e.last = !m.over && (e.bust || m.darts.length >= HAND); if (e.last) m.wait = PAUSE; return e;
}
function next(m) { m.turn = (m.turn + 1) % m.score.length; m.was = m.score[m.turn]; m.darts = []; m.bust = false; m.wait = 0 }
// ---- the computer players: where one of them would aim now, and a throw at it ----
function pick(m, i, level) {
  if (cricket(m)) {
    const mine = m.marks[i], open = k => m.marks.some((q, o) => o !== i && q[k] < CLOSED), lead = m.score[i] - best(m, i), need = NUMS.map((_, k) => k).filter(k => mine[k] < CLOSED), pays = NUMS.map((_, k) => k).filter(k => mine[k] >= CLOSED && open(k) && k < 6);
    const k = pays.length && lead < (need.length ? level ? 0 : -40 : 1) ? pays[0] : need.length ? need[0] : NUMS.findIndex((_, k) => open(k)); const n = NUMS[Math.max(0, k)]; return n === 25 ? spot(25) : spot(n, level ? 3 : 1);
  }
  const s = m.score[i]; if (s <= 20) return spot(s, 1); if (s === 25 || s === 50) return spot(25); if (level && s <= 40 && s % 2 === 0) return spot(s / 2, 2); if (level && s <= 60 && s % 3 === 0) return spot(s / 3, 3);
  if (s <= 40) return spot(Math.min(19, s - 1), 1); return s <= 60 || !level ? spot(level || s < 80 ? 20 : 19, 1) : spot(20, 3);
}
const toss = (a, level) => ({ x: a.x + gauss() * LEVELS[level].sd, y: a.y + gauss() * LEVELS[level].sd });
// ---- online: whole numbers with two letter names, which the database rules already allow. The one running the game shares all of it ----
const num = (v, a, b) => Number.isFinite(v) ? Math.min(b, Math.max(a, Math.floor(v))) : a, put = (x, y) => (Math.round(num(x * 10, -4e3, 4e3)) + 4000) * 1e4 + Math.round(num(y * 10, -4e3, 4e3)) + 4000, get = v => { v = num(v, 0, 80008000); return { x: Math.min(8000, Math.floor(v / 1e4)) / 10 - 400, y: Math.min(8000, v % 1e4) / 10 - 400 } };
function pack(m) {
  const s = i => num(m.score[i], 0, 99999), k = i => (m.marks[i] || []).reduce((a, n) => a * 4 + n, 0), d = i => m.darts[i] ? put(m.darts[i].x, m.darts[i].y) : 0;
  return { d7: s(0) * 1e5 + s(1), d8: s(2) * 1e5 + s(3), d9: k(0) * 16384 + k(1), da: k(2) * 16384 + k(3), db: m.seq * 1e3 + m.turn * 100 + m.darts.length * 10 + (m.over ? 1 : 0) + (m.bust ? 2 : 0) + (m.wait > 0 ? 4 : 0), dc: d(0), dd: d(1), de: d(2), dk: num(m.was, 0, 99999), dl: m.win + 1 };
}
function read(g) {
  const h = num(g.d0, 0, 99999), marks = v => { v = num(v, 0, 2 ** 28 - 1); return [Math.floor(v / 16384), v % 16384].map(q => { const l = []; for (let i = 0; i < 7; i++) { l.unshift(q % 4); q = Math.floor(q / 4) } return l }) }, two = v => { v = num(v, 0, 1e10 - 1); return [Math.floor(v / 1e5), v % 1e5] }, b = num(g.db, 0, 1e8);
  const size = Math.min(4, Math.max(2, Math.floor(h / 100) % 10)), n = Math.min(HAND, Math.floor(b / 10) % 10);
  return { ph: Math.min(4, h % 10), kind: Math.min(KINDS.length - 1, Math.floor(h / 10) % 10), size, level: Math.min(2, Math.floor(h / 1e3) % 10), room: num(g.d1, 0, 1e15), line: [g.d2, g.d3, g.d4, g.d5].map(v => num(v, 0, 1e15)), no: num(g.d6, 0, 1e7), seat: num(g.dj, 0, 4), beat: num(g.di, 0, 100), aim: get(g.df), out: { n: num(g.dg, 0, 1e5), ...get(g.dh) },
    m: { score: [...two(g.d7), ...two(g.d8)].slice(0, size), marks: [...marks(g.d9), ...marks(g.da)].slice(0, size), seq: Math.floor(b / 1e3), turn: Math.min(size - 1, Math.floor(b / 100) % 10), darts: [g.dc, g.dd, g.de].slice(0, n).map(get), over: !!(b & 1 && b % 10 & 1), bust: !!(b % 10 & 2), held: !!(b % 10 & 4), was: num(g.dk, 0, 99999), win: Math.min(size, num(g.dl, 0, 4)) - 1 } };
}
// ---- the board's picture, in big square dots like everything else. The numbers go on top of it, drawn with the game's own letters ----
function art(make) {
  const D = 1.6, N = Math.ceil(EDGE * 2 / D), c = make(N, N), q = c.getContext('2d'), im = q.createImageData(N, N), px = im.data;
  const C = { black: [35, 31, 48], cream: [240, 222, 180], red: [205, 45, 50], green: [30, 140, 82], rim: [24, 21, 36], edge: [62, 57, 80], wire: [178, 184, 200] };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i + .5) * D - EDGE, y = (j + .5) * D - EDGE, r = Math.hypot(x, y), o = (j * N + i) * 4; if (r > EDGE) continue;
    let k; if (r > EDGE - 7) k = C.edge; else if (r > DOUBLE[1]) k = C.rim; else {
      const w = (Math.atan2(x, -y) / Math.PI * 10 + 20.5) % 20, dark = Math.floor(w) % 2 === 0, ring = r >= TRIPLE[0] && r <= TRIPLE[1] || r >= DOUBLE[0], f = Math.min(w % 1, 1 - w % 1) * r * Math.PI / 10;
      k = r <= BULL ? C.red : r <= OUTER ? C.green : ring ? dark ? C.red : C.green : dark ? C.black : C.cream;
      if (r > OUTER && f < .8 || [BULL, OUTER, ...TRIPLE, ...DOUBLE].some(v => Math.abs(r - v) < .8)) k = C.wire;
    }
    const lit = r > DOUBLE[1] ? 1 : 1.07 - .16 * (y + EDGE) / (2 * EDGE) - ((i * 7 + j * 13) % 11 === 0 ? .06 : 0); px[o] = k[0] * lit; px[o + 1] = k[1] * lit; px[o + 2] = k[2] * lit; px[o + 3] = 255;
  }
  q.putImageData(im, 0, 0); return c;
}
// a dart in the board, its point at x,y. s: how big, c: the color of its flights
function dart(q, x, y, s, c) {
  const P = (a, b) => [x + a * s, y + b * s], line = (a, b, w, k) => { q.lineWidth = w * s; q.strokeStyle = k; q.beginPath(); q.moveTo(...P(...a)); q.lineTo(...P(...b)); q.stroke() }; q.lineCap = 'butt';
  line([3, 3], [15, 34], 7, '#14122455'); line([0, 0], [11, 30], 7.5, '#141224'); line([0, 0], [4, 11], 2.4, '#e8edf5'); line([3.6, 10], [8.4, 23], 5, '#aab2c4'); for (const t of [12, 15, 18]) line([t * .367, t], [t * .367 + .5, t + 1.3], 5, '#6d7488'); line([8.4, 23], [11, 30], 3, '#4d5368');
  q.beginPath(); [[11, 20], [15, 28], [23, 32], [15, 36], [12, 45], [8, 36], [0, 33], [8, 28]].forEach((p, i) => q[i ? 'lineTo' : 'moveTo'](...P(...p))); q.closePath(); q.lineWidth = 3 * s; q.strokeStyle = '#141224'; q.stroke(); q.fillStyle = c; q.fill(); q.fillStyle = '#14122466'; q.fillRect(...P(10.4, 31), 2.6 * s, 2.6 * s);
}
return { RING, KINDS, NUMS, CLOSED, HAND, CLOCK, PAUSE, SWEEP, GREEN, EDGE, TRIPLE, DOUBLE, LEVELS, SWAY, swing, sway, land, at, spot, start, hit, next, pick, toss, cricket, shut, best, pack, read, put, art, dart };
})();
if (typeof module !== 'undefined') module.exports = Darts;
