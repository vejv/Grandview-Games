// The three games at Pioneer Park: where they are on the map, their words, the fields themselves, and what players share while they play together.
// The rules are in derby.js, soccer.js and pickle.js, and the part that ties them to the screen and the buttons is in game.js under "the games at Pioneer Park".
const Fields = (() => {
// where to stop on the map to play, and where its sign goes. c: its color on the small map
const AT = { derby: { x: 1611, y: 722, sign: [1744, 566], c: '#ffb02e' }, soccer: { x: 1950, y: 1038, sign: [2115, 1022], c: '#4fd04a' }, pickle: { x: 393, y: 1194, sign: [447, 1372], c: '#78a6ee' } };
const LIST = [
  { id: 'derby', n: 'Home run derby', short: 'home run derby', act: 'Bat', pic: 'club', sizes: [2, 3, 4], team: false, back: 'the ball field' },
  { id: 'soccer', n: 'Soccer', short: 'soccer', act: 'Play', pic: 'ball', sizes: [4], team: true, back: 'the soccer field' },
  { id: 'pickle', n: 'Pickleball', short: 'pickleball', act: 'Play', pic: 'hand', sizes: [2, 4], team: true, back: 'the courts' }
];
const near = (x, y) => LIST.findIndex(k => Math.hypot(AT[k.id].x - x, AT[k.id].y - y) < 30);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// ---------- the ground ----------
// Erick's ground from golf, five tiles of 128 dots: rough, fairway, green, sand, water. Every dot of a field is worked out once for each size of screen and kept
let dots = null; const tiles = img => { if (dots) return dots; const c = document.createElement('canvas'); c.width = 640; c.height = 128; const q = c.getContext('2d', { willReadFrequently: true }); q.drawImage(img, 0, 0); const d = q.getImageData(0, 0, 640, 128).data, avg = []; for (let t = 0; t < 5; t++) { const m = [0, 0, 0]; for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) for (let i = 0; i < 3; i++) m[i] += d[(y * 640 + t * 128 + x) * 4 + i] / 16384; avg.push(m) } return dots = { d, avg } };
// what a spot is made of: [tile, how much lighter, how strong its pattern is], or a plain color
const ROUGH = [0, 0, .8], SNOW = [0, 0, .42, [224, 234, 246]], CUT = [1, 22, .8], CUT2 = [1, 36, .8], DIRT = [3, 0, .7, [190, 122, 66]], DARK = [3, 0, .6, [160, 98, 52]], WHITE = [3, 0, .18, [244, 246, 240]], PATH = [3, 0, .5, [168, 160, 150]], BLUE = [3, 0, .12, [38, 92, 176]], KIT = [3, 0, .12, [58, 122, 206]], GREEN = [3, 0, .14, [46, 128, 84]];
// to(px, py): the spot in the world under a dot, or null. what(x, y): what it's made of. grain: dots of the tile to one foot
function paint(img, w, h, to, what, grain, far = () => 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d'), D = q.createImageData(w, h), a = D.data, { d, avg } = tiles(img), p = [0, 0];
  for (let y = 0, i = 0; y < h; y++) { const f = far(y); for (let x = 0; x < w; x++, i += 4) { if (!to(x, y, p)) continue; const [t, add, k, col] = what(p[0], p[1]), u = (Math.floor(p[0] * grain) % 128 + 128) % 128, v = (Math.floor(p[1] * grain) % 128 + 128) % 128, s = (v * 640 + t * 128 + u) * 4, m = avg[t]; for (let j = 0; j < 3; j++) a[i + j] = (col ? col[j] : m[j]) + add + (d[s + j] - m[j]) * k * f; a[i + 3] = 255 } }
  q.putImageData(D, 0, 0); return c;
}
const line = (v, at, w) => Math.abs(v - at) < w / 2;

// ---------- the ball field ----------
// The far part is drawn closer than it is, so the fence isn't tiny: past 60 feet every foot counts as FARK
const FARK = .34, deep = (x, y) => { const r = Math.hypot(x, y), k = r > 60 ? (60 + (r - 60) * FARK) / r : 1; return [x * k, y * k] }, undeep = (x, y) => { const r = Math.hypot(x, y), k = r > 60 ? (60 + (r - 60) / FARK) / r : 1; return [x * k, y * k] };
const Ball = {
  BACK: 13, H: 6.6,
  view(VW, VH, foot) { const f = clamp(VW * .72, 300, 400), Y = VH - foot, hz = Math.round(Y - this.H * f / this.BACK); return { f, hz, cx: VW / 2 + (VW < 520 ? 14 : 0), k: f / this.BACK / 27.5 } },
  // where a point in feet is on the screen: [x, y, dots to a foot]
  see(v, x, y, h = 0) { const [X, Z] = deep(x, y), z = Math.max(1.5, Z + this.BACK), s = v.f / z; return [v.cx + X * s, v.hz + (this.H - h) * s, s] },
  what: snow => (x, y) => {
    const a = Math.atan2(x, y), r = Math.hypot(x, y); if (r > 60 && r > Derby.fence(a) || Math.abs(a) > Math.PI / 4 + .1 && r > 62) return snow ? SNOW : ROUGH;
    if (r < 1.4 && y > -1.3 && Math.abs(x) < .75 && y < .4) return WHITE; if (y > -3 && y < 3.4) for (const s of [-1, 1]) { const X = x * s; if (X > 1.1 && X < 5 && (line(X, 1.25, .28) || line(X, 4.85, .28) || line(y, -2.85, .28) || line(y, 3.25, .28))) return WHITE }
    if (Math.abs(Math.abs(x) - y) < .26 + r * .004 && y > 3) return WHITE; if (r < 13) return DIRT; const m = Math.hypot(x, y - 60.5); if (m < 9) return m < 1.2 ? WHITE : DIRT;
    const u = (x + y) / 1.4142, w = (y - x) / 1.4142; for (const [A, B] of [[90, 0], [90, 90], [0, 90]]) if (Math.abs(u - A) < 2.4 && Math.abs(w - B) < 2.4) return WHITE; const sq = u > 3 && w > 3 && u < 87 && w < 87; if (Math.abs(a) < .84 && Math.hypot(x, y - 60.5) < 95 && !sq && y > 0) return DIRT; if (!sq && Math.abs(Math.abs(x) - y) < 3 && y < 70) return DIRT;
    if (r > Derby.fence(a) - 14 && r > 60) return DARK; if (y < 0 || Math.abs(a) > Math.PI / 4) return CUT; return (Math.floor((x + 1000) / 22) + Math.floor(r / 40)) % 2 ? CUT : CUT2;
  },
  ground(img, v, VW, VH, snow) { const w = Math.ceil(VW / 2), h = Math.ceil((VH - v.hz) / 2), what = this.what(snow), H = this.H, B = this.BACK; return paint(img, w, h, (px, py, p) => { const z = H * v.f / (py * 2 + 1.5), Z = z - B; if (Z > 220) { p[0] = 0; p[1] = 900; return true } const X = (px * 2 + 1 - v.cx) * z / v.f, o = undeep(X, Z); p[0] = o[0]; p[1] = o[1]; return true }, what, 7, y => clamp(y / 26, .15, 1)) }
};

// ---------- the soccer field ----------
const Pitch = {
  TILT: .56, EDGE: 84, FAR: 46, NEAR: 30,
  what: snow => (x, z) => {
    const S = Soccer, X = Math.abs(x), Z = Math.abs(z - S.MID), b = 4; if (X > S.L + b || z < -b || z > S.W + b) return X < S.L + S.DEEP && X > S.L && Z < S.GOAL ? CUT : snow ? SNOW : ROUGH;
    if (X > S.L - b || z < b || z > S.W - b || X < b / 2 || line(Math.hypot(x, z - S.MID), 62, b) || Math.hypot(x, z - S.MID) < 6 || line(X, S.L - 132, b) && Z < 132 || line(Z, 130, b) && X > S.L - 134 || line(X, S.L - 54, b) && Z < 88 || line(Z, 86, b) && X > S.L - 56 || Math.hypot(X - S.L + 95, z - S.MID) < 4) return WHITE; return Math.floor((x + 5000) / 62) % 2 ? CUT : CUT2;
  },
  ground(img, snow) { const S = Soccer, w = (S.L + this.EDGE) * 2, h = Math.round((S.W + this.FAR + this.NEAR) * this.TILT), T = this.TILT; return paint(img, w / 1 | 0, h, (px, py, p) => { p[0] = px - S.L - this.EDGE; p[1] = S.W + this.FAR - py / T; return true }, this.what(snow), .8) }
};

// ---------- the pickleball court ----------
// From high behind your own side. Whoever plays on the far side sees it turned around, so it always looks the same
const Court = {
  BACK: 36,
  view(VW, VH, foot, top) { const P = Pickle, near = VH - foot, tall = VH > VW, w = Math.min(VW, tall ? 560 : 760), f = w / (tall ? 27 : 32) * this.BACK, hz = Math.round(tall ? Math.max(top + 24, near - 470) : top * .5 + 20), H = (near - hz) * this.BACK / f; return { f, hz, H, cx: VW / 2 } },
  see(v, x, y, h = 0) { const z = Math.max(4, y + Pickle.Y + this.BACK), s = v.f / z; return [v.cx + x * s, v.hz + (v.H - h) * s, s] },
  what: snow => (x, y) => { const P = Pickle, X = Math.abs(x), Y = Math.abs(y), l = .17 + (y > 0 ? .1 : 0); if (X > P.X + 5 || Y > P.Y + 7.5) return snow ? SNOW : ROUGH; if (X > P.X + .2 || Y > P.Y + .2) return X > P.X + 4.6 || Y > P.Y + 7.1 ? PATH : GREEN; if (X > P.X - l * 1.6 || Y > P.Y - l * 2 || line(Y, P.KITCHEN, l * 2.2) || Y > P.KITCHEN && line(x, 0, l * 1.7)) return WHITE; return Y < P.KITCHEN ? KIT : BLUE },
  ground(img, v, VW, VH, snow) { return paint(img, Math.ceil(VW / 2), Math.ceil((VH - v.hz) / 2), (px, py, p) => { const z = v.H * v.f / (py * 2 + 1); p[1] = z - this.BACK - Pickle.Y; if (p[1] > 160) p[1] = 160; p[0] = (px * 2 + 1 - v.cx) * z / v.f; return true }, this.what(snow), 6, y => clamp(y / 60, .2, 1)) }
};

// ---------- things drawn with them ----------
// a bat from the hands at x, y toward dx, dy. k: how big
function bat(q, x, y, dx, dy, k) {
  const n = Math.hypot(dx, dy) || 1, L = 74 * k; q.save(); q.translate(x, y); q.rotate(Math.atan2(dy, dx)); q.lineJoin = 'round'; const shape = o => { q.beginPath(); q.moveTo(-9 * k, -2.2 * k - o); q.lineTo(16 * k, -2 * k - o); q.lineTo(L - 6 * k, -5.4 * k - o); q.lineTo(L + o, -3 * k); q.lineTo(L + o, 3 * k); q.lineTo(L - 6 * k, 5.4 * k + o); q.lineTo(16 * k, 2 * k + o); q.lineTo(-9 * k, 2.2 * k + o); q.closePath(); q.fill() }; void n;
  q.fillStyle = '#141224'; shape(2.4); q.fillStyle = '#d99a4e'; shape(0); q.fillStyle = '#f4c884'; q.fillRect(18 * k, -2.6 * k, L - 26 * k, 1.8 * k); q.fillStyle = '#2b2740'; q.fillRect(-9 * k, -2.2 * k, 22 * k, 4.4 * k); q.fillStyle = '#d99a4e'; q.fillRect(-11 * k, -3.4 * k, 3 * k, 6.8 * k); q.restore();
}
// a paddle held at x, y. a: which way it points, c: its color
function paddle(q, x, y, a, k, c) {
  q.save(); q.translate(x, y); q.rotate(a); const face = (o, col) => { q.fillStyle = col; q.beginPath(); q.moveTo(5 * k, -4 * k - o); q.lineTo(9 * k, -9 * k - o); q.lineTo(26 * k + o, -9 * k - o); q.lineTo(30 * k + o, -5 * k); q.lineTo(30 * k + o, 5 * k); q.lineTo(26 * k + o, 9 * k + o); q.lineTo(9 * k, 9 * k + o); q.lineTo(5 * k, 4 * k + o); q.closePath(); q.fill() };
  q.fillStyle = '#141224'; q.fillRect(-7 * k - 1.5, -2.4 * k - 1.5, 15 * k, 4.8 * k + 3); face(1.8, '#141224'); face(0, c); q.fillStyle = '#ffffff55'; q.fillRect(11 * k, -6 * k, 13 * k, 3 * k); q.fillStyle = '#f2ead2'; q.fillRect(-6 * k, -2.2 * k, 12 * k, 4.4 * k); q.restore();
}
// round balls with a dark edge and a light spot. kind: 0 baseball, 1 soccer ball, 2 pickleball. a: how far it has turned
function orb(q, x, y, r, kind, a = 0, gold = false) {
  const disc = (c, R) => { q.fillStyle = c; q.beginPath(); q.arc(x, y, R, 0, 7); q.fill() }; disc('#141224', r + Math.max(1.2, r * .16)); disc(gold ? '#ffd23e' : kind === 2 ? '#e4f24a' : '#f7f7fb', r); if (r < 2.4) return; q.save(); q.beginPath(); q.arc(x, y, r, 0, 7); q.clip();
  if (kind === 0) { q.strokeStyle = gold ? '#b8780a' : '#dd1322'; q.lineWidth = Math.max(1, r * .13); for (const s of [-1, 1]) { q.beginPath(); q.arc(x + Math.cos(a) * s * r * 1.25, y + Math.sin(a) * s * r * 1.25, r * .8, 0, 7); q.stroke() } }
  else if (kind === 1) { q.fillStyle = '#23203a'; for (let i = 0; i < 6; i++) { const t = i ? a + i * 1.2566 : 0, d = i ? r * .86 : 0; q.beginPath(); for (let j = 0; j < 5; j++) { const b = a * .7 + t + j * 1.2566, R = r * (i ? .3 : .36); q.lineTo(x + Math.cos(t) * d + Math.cos(b) * R, y + Math.sin(t) * d + Math.sin(b) * R) } q.fill() } }
  else { q.fillStyle = '#8b9a1e'; for (const [d, n] of [[.02, 1], [.55, 5]]) for (let i = 0; i < n; i++) { const t = a + i * 6.283 / n; q.beginPath(); q.arc(x + Math.cos(t) * r * d, y + Math.sin(t) * r * d, r * .15, 0, 7); q.fill() } }
  q.fillStyle = '#ffffffaa'; q.beginPath(); q.arc(x - r * .38, y - r * .42, r * .2, 0, 7); q.fill(); q.restore();
}

// the pictures on the buttons for these games, in white like the others. Returns whether there is one
function icon(c, n) {
  if (!['bat', 'paddle', 'soccer'].includes(n)) return false; c.className = 'art'; c.width = c.height = 160; const q = c.getContext('2d'); q.fillStyle = '#ffffff'; q.strokeStyle = '#ffffff'; const disc = (x, y, r) => { q.beginPath(); q.arc(x, y, r, 0, 7); q.fill() };
  if (n === 'soccer') { disc(80, 80, 62); q.globalCompositeOperation = 'destination-out'; const five = (x, y, r, t) => { q.beginPath(); for (let i = 0; i < 5; i++) q.lineTo(x + Math.cos(t + i * 1.2566) * r, y + Math.sin(t + i * 1.2566) * r); q.fill() }; five(80, 80, 24, -1.5708); q.lineWidth = 6; for (let i = 0; i < 5; i++) { const t = -1.5708 + i * 1.2566, x = Math.cos(t), y = Math.sin(t); q.beginPath(); q.moveTo(80 + x * 22, 80 + y * 22); q.lineTo(80 + x * 48, 80 + y * 48); q.stroke(); five(80 + x * 62, 80 + y * 62, 20, t + Math.PI) } }
  else { q.translate(n === 'bat' ? 34 : 40, 128); q.rotate(-.82); if (n === 'bat') { q.beginPath(); q.moveTo(-14, -9); q.lineTo(-6, -9); q.lineTo(-4, -5); q.lineTo(44, -6); q.lineTo(106, -14); q.quadraticCurveTo(122, 0, 106, 14); q.lineTo(44, 6); q.lineTo(-4, 5); q.lineTo(-6, 9); q.lineTo(-14, 9); q.fill() } else { q.fillRect(-14, -9, 44, 18); q.beginPath(); q.moveTo(24, -10); q.lineTo(42, -34); q.lineTo(96, -34); q.lineTo(112, -18); q.lineTo(112, 18); q.lineTo(96, 34); q.lineTo(42, 34); q.lineTo(24, 10); q.fill() } q.setTransform(1, 0, 0, 1, 0, 0); disc(n === 'bat' ? 44 : 30, n === 'bat' ? 46 : 34, n === 'bat' ? 19 : 17) }
  return true;
}

// ---------- playing together ----------
// Two numbers that say where something is go out as one. scale: how finely
const put = (a, b, k = 1) => (clamp(Math.round(a * k), -2047, 2047) + 2048) * 4096 + clamp(Math.round(b * k), -2047, 2047) + 2048, get = (v, k = 1) => [(Math.floor(v / 4096) - 2048) / k, (v % 4096 - 2048) / k];
const POS = [1, 4, 40];                                  // how finely each game's places are shared
// checks what came from another player, because the database only checks sizes and types
function read(g) {
  const n = (v, a, b) => Number.isFinite(v) ? clamp(v, a, b) : a, i = (k, b) => Math.floor(n(g['x' + k], 0, b)), two = (k, s) => get(i(k, 4096 * 4096 - 1), s), a = i(0, 9999), ph = a % 10; if (!ph) return { ph: 0 }; const k = Math.min(2, Math.floor(a / 10) % 10), s = POS[k], size = LIST[k].sizes.includes(Math.floor(a / 100) % 10) ? Math.floor(a / 100) % 10 : LIST[k].sizes[0];
  return { ph, k, size, level: Math.min(2, Math.floor(a / 1000)), room: n(g.x1, 0, 1e15), line: [2, 3, 4, 5].map(j => n(g['x' + j], 0, 1e15)), no: i(6, 1e6), spot: i(7, 4), beat: i(8, 99), at: two('a', s), b: i('b', 99999), act: i('c', 1e9), arg: two('d', 1000), st: i('e', 1e8), score: i('f', 1e7), clock: i('g', 1e6), ball: two('h', s), go: k === 2 ? two('i', 20) : two('i', 1), up: k === 2 ? two('j', 40) : two('j', 2), net: i('k', 5000) / 1000, seq: i('l', 1e8), cpu: ['m', 'n', 'o', 'p'].map(j => two(j, s)), keep: two('q', 4) };
}
return { AT, LIST, icon, near, paint, Ball, Pitch, Court, bat, paddle, orb, put, get, POS, read, deep };
})();
if (typeof module !== 'undefined') module.exports = Fields;
