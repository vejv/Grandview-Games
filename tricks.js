// Bike tricks: the course at the bike park, the rules of a run, and the picture of it. The buttons and windows are in game.js, under "bike park".
// Everyone rides the same course, so scores can be compared. Heights go up, angles are in radians with the nose down positive.
const Tricks = (() => {
const STEP = 4, G = 950, CRUISE = 350, TOP = 1e6;
// the course, piece by piece: [what, how long, how high]. up: a ramp that gets steeper. down: a landing. hump: over and down again. rail: flat ground with a rail over it
const COURSE = [['flat', 520], ['up', 150, 70], ['down', 210, -70], ['flat', 420], ['up', 170, 95], ['flat', 170], ['down', 230, -95], ['flat', 330], ['up', 90, 26], ['drop', 0, -26], ['rail', 420], ['flat', 330], ['up', 190, 120], ['flat', 230], ['down', 280, -120],
  ['hump', 260, 34], ['hump', 260, 34], ['flat', 200], ['up', 170, 95], ['drop', 0, -95], ['flat', 560], ['up', 190, 125], ['flat', 120], ['down', 280, -125], ['flat', 280], ['up', 90, 26], ['drop', 0, -26], ['rail', 640], ['flat', 330], ['up', 170, 95], ['down', 230, -95], ['flat', 330],
  ['up', 190, 120], ['flat', 260], ['down', 280, -120], ['flat', 330], ['up', 210, 150], ['drop', 0, -60], ['flat', 200], ['down', 260, -90], ['flat', 380], ['up', 230, 175], ['drop', 0, -85], ['flat', 240], ['down', 280, -90], ['flat', 700]];
const H = [], KIND = [], RAILS = []; { let x = 0, h = 0; for (const [k, len, d = 0] of COURSE) { if (k === 'rail') RAILS.push([x + 40, x + len, h + 44]);
  for (let i = 0; i < len / STEP; i++) { const u = i * STEP / len; H.push(k === 'up' ? h + d * u ** 1.8 : k === 'down' ? h + d * (1 - (1 - u) ** 1.8) : k === 'hump' ? h + d * (1 - Math.cos(u * Math.PI * 2)) / 2 : h); KIND.push(k) } if (k !== 'hump') h += d; x += len } }
const LEN = H.length * STEP, END = LEN - 420, at = x => { const i = Math.min(H.length - 2, Math.max(0, x / STEP)), n = i | 0, a = H[n], b = H[n + 1]; return Math.abs(b - a) > 20 ? a : a + (b - a) * (i - n) }, slope = x => -Math.atan2(at(x + 5) - at(x - 5), 10);      // a sheer drop isn't a slope
const turnTo = a => Math.atan2(Math.sin(a), Math.cos(a)), NUM = ['', '', 'Double ', 'Triple ', 'Quadruple '];

const start = () => ({ x: 60, h: 0, v: CRUISE * .6, vy: 0, a: 0, w: 0, air: 0, rot: 0, spin: 0, left: 0, charge: 0, down: 0, rail: null, ground: 0, grind: 0, t: 0, score: 0, mult: 1, tricks: 0, falls: 0, best: 0, done: false, ev: [] });
// what a jump was worth. [name, points]
function worth(s) {
  const n = Math.floor((Math.abs(s.rot) + .9) / (Math.PI * 2)), m = Math.round(s.spin), names = [], g = Math.round(s.grind / 10) * 8; let p = 0;
  if (g >= 80) { names.push('Grind'); p += g } if (n) { names.push((NUM[n] ?? n + ' ') + (s.rot < 0 ? 'Backflip' : 'Front Flip')); p += 200 * n * (n + 1) } if (m) { names.push(m * 360 + ' Spin'); p += 125 * m * (m + 1) } if (n && m) p += 300 * Math.min(n, m);
  return [names.join(' + '), p];
}
function crash(s, why) { s.ev.push({ k: 'crash', n: why }); s.down = 1.5; s.mult = 1; s.falls++; s.v = 0; s.vy = 0; s.w = 0; s.air = s.rot = s.spin = s.left = s.charge = s.grind = 0; s.rail = null; s.h = at(s.x) }
function land(s, to) {
  const off = Math.abs(turnTo(s.a - to)); if (off > .85) return crash(s, 'Wipeout!'); if (s.left > .2) return crash(s, 'Sideways!'); s.spin = Math.round(s.spin + s.left); s.left = 0;
  const [name, p] = worth(s); if (p) { const clean = off < .2, got = Math.round((p + (clean ? 150 : 0)) * s.mult / 10) * 10; s.score = Math.min(TOP, s.score + got); s.tricks++; s.best = Math.max(s.best, got); s.ev.push({ k: 'trick', n: name, p: got, clean, m: s.mult }); s.mult = Math.min(5, s.mult + 1) } else if (s.air > .25) s.ev.push({ k: 'land' });
  s.a = to; s.air = s.rot = s.spin = s.w = s.vy = s.grind = 0;
}
// where it comes down
function touchdown(s) { let { x, h, vy } = s; for (let i = 0; i < 90 && h > at(x); i++) { vy -= G / 30; h += vy / 30; x += s.v / 30 } return x }
// one small step. q: { lean: -1 0 1, press: just pressed, held }
function tick(s, q, dt) {
  s.t += dt; if (s.done) { s.v = Math.max(0, s.v - 260 * dt); s.x += s.v * dt; s.h = at(s.x); return }
  if (s.down > 0) { s.down -= dt; if (s.down <= 0) { s.a = slope(s.x); s.v = CRUISE * .7 } return }
  const jump = () => { s.vy += 130 + 190 * Math.min(1, s.charge / .4); s.charge = 0; s.ev.push({ k: 'jump' }) };
  if (s.air > 0) {                                       // flying
    s.air += dt; s.vy -= G * dt; const was = s.h; s.x += s.v * dt; s.h += s.vy * dt; s.w += (q.lean * 7.4 - s.w) * Math.min(1, dt * (q.lean ? 9 : 7)); s.a += s.w * dt; s.rot += s.w * dt;
    if (!q.lean) { const off = turnTo(slope(touchdown(s)) - s.a); if (Math.abs(off) < 1.5) { const d = off * Math.min(1, dt * 3.2); s.a += d; s.rot += d } }      // hands off, the bike levels out for the landing
    if (q.press && s.left < 1.2) s.left += 1; if (s.left > 0) { const d = Math.min(s.left, dt * 2.1); s.left -= d; s.spin += d; if (s.left < 1e-6) { s.left = 0; s.spin = Math.round(s.spin) } }
    const r = RAILS.find(r => s.x > r[0] && s.x < r[1] - 30 && was >= r[2] && s.h <= r[2] && s.vy < 0); if (r && Math.abs(turnTo(s.a)) < .7 && s.left < .2) { s.a = 0; s.h = r[2]; s.rail = r; s.air = 0; s.vy = s.w = 0; s.spin = Math.round(s.spin + s.left); s.left = 0; s.ev.push({ k: 'rail' }); return }
    if (s.h <= at(s.x)) { s.h = at(s.x); land(s, slope(s.x)) }
  } else if (s.rail) {                                   // along a rail
    s.x += s.v * dt; s.grind += s.v * dt; if (q.held) s.charge += dt; const off = s.x > s.rail[1]; if (s.charge && !q.held || off) { s.vy = 0; if (s.charge) jump(); s.rail = null; s.air = dt }
  } else {                                               // on the ground
    const a = slope(s.x), want = q.lean > 0 ? 470 : q.lean < 0 ? 240 : CRUISE; s.v += Math.sin(a) * 260 * dt + (want - s.v) * Math.min(1, dt * 1.6); s.v = Math.max(180, s.v); const c = Math.cos(a), rise = -Math.sin(a) * s.v; s.a += turnTo(a - s.a) * Math.min(1, dt * 22);
    if (q.held) s.charge += dt; const pop = s.charge && !q.held, x = s.x + s.v * c * dt, next = at(x), fly = s.h + (rise - G * dt) * dt; s.x = x;
    if (pop || next < fly - .5) { s.vy = rise; s.h = Math.max(fly, next); if (s.charge) jump(); s.air = dt; s.a = a; s.v = Math.max(200, s.v * c) } else s.h = next;
    if (s.x > END) { s.done = true; s.ev.push({ k: 'done' }) }
  }
}
function step(s, q, dt) { s.over = (s.over || 0) + Math.min(.1, dt); for (let i = 0; s.over >= 1 / 120; i++) { s.over -= 1 / 120; tick(s, { ...q, press: q.press && !i }, 1 / 120); } }

// ---------- the picture ----------
const SKIN = { sky: ['#4f9be0', '#74b4ea', '#a3d0f2', '#cfe6f5'], far: ['#4c8a5c', '#5c9a5e', '#c9773a', '#b8502f', '#d9a23c'], near: ['#357f42', '#2f6b3d', '#d2622c', '#b23c26', '#e0a030'], lawn: '#4f9a3f', deck: '#b7bdc9', wall: '#8f96a6', dark: '#7b8293', wood: '#d9a26a', board: '#b07040', beam: '#8a5530' };
const strips = {};
function strip(name, cols, W, H1, size) {                 // a row of round trees, blocky like the rest. Its ends meet
  return strips[name + cols[0]] ??= (() => { const c = document.createElement('canvas'), q = c.getContext('2d'); c.width = W; c.height = H1; for (let i = 0; i < W / size * 2.4; i++) { const r = n => { const v = Math.sin(i * 91.7 + n * 47.3 + size) * 43758.5; return v - Math.floor(v) }, R = size * (.6 + r(1) * .5) | 0, x = r(2) * W | 0, y = H1 - R * .7 - r(3) * (H1 - R * 1.8) | 0, k = cols[r(4) * cols.length | 0]; for (const o of [-W, 0, W]) for (let j = -R; j < R; j += 2) { const w = Math.sqrt(R * R - j * j) | 0; q.fillStyle = '#14322488'; q.fillRect(x + o - w - 1, y + j, w * 2 + 2, 2); q.fillStyle = k; q.fillRect(x + o - w, y + j, w * 2, 2); if (j < -R * .3 && j > -R * .85) { q.fillStyle = '#ffffff1f'; q.fillRect(x + o - w * .7, y + j, w * .6, 2) } } } q.fillStyle = cols[1]; q.fillRect(0, H1 - size * .4, W, size); return c })();
}
// o: ctx q, W and Hh of the screen, base where height 0 is, z the zoom, cam the course spot at the left edge, lift how far up the camera has gone, skin the colors
// pics: Erick's picture, cut by bikepark.py. strip: trees, fence and pavement, which repeats. sky: behind it, and slower
const DOT = .85, LINE = 272;                             // course units to a dot of the picture, and the row the bikes ride on
function draw({ q, W, Hh, base, z, cam, lift, T, skin: other, words, pics }) {
  const skin = { ...SKIN, ...other };
  const by = base + lift, R = (x, y, w, h, c) => { q.fillStyle = c; q.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h)) }, X = x => (x - cam) * z; q.imageSmoothingEnabled = false;
  if (pics) {
    const s = DOT * z, foot = Math.round(base - (LINE - 70) * s + lift * .35), k = Math.max(s, (base - (LINE - 70) * s) / pics.sky.height), sw = Math.round(pics.sky.width * k), sh = Math.round(pics.sky.height * k), pw = pics.strip.width * s, y = Math.round(by - LINE * s); q.imageSmoothingEnabled = true;
    R(0, 0, W, Hh, '#3f98ee'); R(0, foot - 2, W, Hh, '#abdafc'); for (let x = -Math.round(((cam * z * .06 + T * 4) % sw + sw) % sw); x < W; x += sw) q.drawImage(pics.sky, x, foot - sh, sw + 1, sh);
    if (skin.winter) R(0, 0, W, y + 130 * s, '#dfe8f477');
    for (let x = -((cam * z) % pw + pw) % pw; x < W; x += pw) q.drawImage(pics.strip, Math.round(x), y, Math.round(x + pw) - Math.round(x), Math.round(pics.strip.height * s)); q.imageSmoothingEnabled = false;
  } else {
  skin.sky.forEach((c, i) => R(0, i * by * .22, W, by, c)); for (let i = 0; i < 6; i++) { const x = ((i * 331 - cam * .06 - T * 5) % (W + 300) + W + 300) % (W + 300) - 150, y = 40 + i * 67 % Math.max(60, by * .4) + lift * .2; R(x, y, 110, 14, '#ffffffcc'); R(x + 18, y - 11, 62, 12, '#ffffffcc') }
  for (const [n, cols, sp, H1, size, dy] of [['far', skin.far, .15, 110, 30, 84], ['near', skin.near, .35, 120, 40, 30]]) { const c = strip(n, cols, 900, H1, size), y = by - H1 * 1.6 - dy + 60 + lift * (sp - .4); for (let x = -((cam * z * sp) % 1440 + 1440) % 1440; x < W; x += 1440) q.drawImage(c, Math.round(x), Math.round(y), 1440, H1 * 1.6) }
  R(0, by - 46, W, Hh, skin.lawn); { const s = 64 * z, o = (cam * z * .8) % s; for (let x = -o; x < W; x += s) R(x, by - 78 * z - 10, 5, 78 * z, '#6b7280'); R(0, by - 78 * z - 10, W, 4, '#97a1b5'); q.strokeStyle = '#97a1b555'; q.lineWidth = 2; q.beginPath(); for (let x = -o * 1 - s; x < W + s; x += s / 4) { q.moveTo(x, by - 78 * z - 8); q.lineTo(x + 70 * z, by - 10); q.moveTo(x + 70 * z, by - 78 * z - 8); q.lineTo(x, by - 10) } q.stroke() }
  }
  if (pics?.ramps) { q.imageSmoothingEnabled = true; const k = z / RAMPART.dot; for (const [at, sx, sy, w, h, line] of RAMPART.list) { const x = X(at); if (x > W + 4 || x + w * k < -4) continue; q.drawImage(pics.ramps, sx, sy, w, h, x, by - line * k, w * k, h * k) } q.imageSmoothingEnabled = false } else {
  // the ground, one narrow column at a time
  const i0 = Math.max(0, Math.floor(cam / STEP)), i1 = Math.ceil((cam + W / z) / STEP), w = STEP * z + 1; if (cam < 0 && !pics) R(0, by, -cam * z, Hh, skin.wall);
  for (let i = i0; i <= i1; i++) { const n = Math.min(H.length - 1, i), h = H[n], k = KIND[n], x = X(i * STEP), y = by - h * z, wood = k === 'up' || k === 'down' && h > 2 || k === 'flat' && h > 2; if (pics && !wood) { if (k === 'hump') { if (h > 1) { R(x, y, w, by - y, '#a4a9bf'); R(x, y, w, Math.min(by - y, 8 * z), '#bcc1d2'); R(x, by, w, 5 * z, '#777c95') } } } else if (wood && pics) { R(x, y, w, by - y, skin.board); R(x, by, w, 6 * z, '#777c95') } else { if (wood) R(x, y, w, by - y, skin.board); R(x, wood ? by : y, w, Hh, skin.wall); if (wood) R(x, by, w, 8 * z, i % 40 ? skin.deck : skin.dark) }
    if (wood) { if (i % 12 === 0) R(x, y, 4 * z, by - y, skin.beam); R(x, y, w, 7 * z, i % 6 ? skin.wood : skin.beam); R(x, by - 2, w, 3, '#14122466') } else if (!pics) R(x, y, w, 8 * z, i % 40 ? skin.deck : skin.dark); if (skin.snow && !wood && !pics) R(x, y - 2, w, 4, '#ffffff'); if (wood || k === 'hump' && (!pics || h > 1)) R(x, y - 2 * z, w, 3 * z, '#141224'); else if (!pics) R(x, y - 1, w, 2, '#141224');
    const prev = H[n - 1] ?? h; if (Math.abs(h - prev) > 20) { R(x - 5 * z, by - Math.max(h, prev) * z - 4 * z, 9 * z, 9 * z, '#141224'); R(x - 3 * z, by - Math.max(h, prev) * z - 2 * z, 5 * z, 5 * z, '#c4c9d6'); R(x - 3 * z, y - Math.abs(h - prev) * z, 4 * z, Math.abs(h - prev) * z, '#141224') } }
  if (!pics) R(0, by + 14 * z, W, 3, '#14122422'); if (!pics) for (let i = Math.floor(cam / 260); i * 260 < cam + W / z; i++) R(X(i * 260 + 40), by + (26 + i * 37 % 40) * z, 60 * z, 3, '#14122418');
  for (const [a, b, h] of RAILS) if (X(b) > -50 && X(a) < W + 50) { const y = by - h * z; for (let x = a + 14; x < b; x += 90) { R(X(x) - 4 * z, y, 8 * z, by - y, '#141224'); R(X(x) - 2 * z, y, 4 * z, by - y, '#97a1b5') } R(X(a), y - 2 * z, (b - a) * z, 10 * z, '#141224'); R(X(a) + 2, y, (b - a) * z - 4, 5 * z, '#ffd23e'); R(X(a) + 2, y, (b - a) * z - 4, 2 * z, '#fff3a0') }
  }
  // start and finish
  for (const [x, s, c] of [[150, 'BIKE PARK', '#2f63b8'], [END, 'FINISH', '#dd1322']]) { const sx = X(x), y = by - 190 * z; if (sx < -240 || sx > W + 240) continue; R(sx - 90 * z, y, 7 * z, 190 * z, '#141224'); R(sx + 83 * z, y, 7 * z, 190 * z, '#141224'); R(sx - 100 * z, y - 4 * z, 200 * z, 44 * z, '#141224'); R(sx - 96 * z, y, 192 * z, 36 * z, c); words(s, sx, y + 27 * z, 28 * z); if (s === 'FINISH') for (let i = 0; i < 24; i++) R(sx - 96 * z + i * 8 * z, y + 36 * z + (i % 2) * 5 * z, 8 * z, 5 * z, i % 2 ? '#fff3d6' : '#141224') }
}
return { start, step, worth, draw, at, H, LEN, END, RAILS, TOP, SKIN, COURSE };
})();
