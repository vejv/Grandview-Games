'use strict';
// The slot machines at Coco's: the reels, the odds, what a spin pays, and the picture of the machine. Only game coins, which can't be bought or cashed in.
// It works like a real three-reel machine. Each reel has 64 equal chances, spread over what's on it, so nothing about a spin depends on the ones before it, on the
// bet, or on who is playing. check() counts all 64 x 64 x 64 spins, so the odds shown to players are always the true ones. If you change WEIGHTS or PAYS, keep back between .85 and .97
const Slots = (() => {
const NAMES = ['Coco', '7', 'Triple bar', 'Double bar', 'Bar', 'Cherry'], COCO = 0, SEVEN = 1, CHERRY = 5, BLANK = 6, OF = 64;
const WEIGHTS = [2, 6, 8, 9, 10, 3, 26], BETS = [1, 5, 10, 25, 50];
const PAYS = [                                           // times the bet, best first
  { n: 'Three Cocos', show: [0, 0, 0], x: 1000, is: r => r.every(s => s === COCO) }, { n: 'Three 7s', show: [1, 1, 1], x: 100, is: r => r.every(s => s === SEVEN) },
  { n: 'Three triple bars', show: [2, 2, 2], x: 40, is: r => r.every(s => s === 2) }, { n: 'Three double bars', show: [3, 3, 3], x: 25, is: r => r.every(s => s === 3) }, { n: 'Three single bars', show: [4, 4, 4], x: 10, is: r => r.every(s => s === 4) },
  { n: 'Three cherries', show: [5, 5, 5], x: 10, is: r => r.every(s => s === CHERRY) }, { n: 'Any three bars', show: [2, 4, 3], x: 5, is: r => r.every(s => s > 1 && s < 5) },
  { n: 'Two cherries', show: [5, 5, 6], x: 5, is: r => r.filter(s => s === CHERRY).length === 2 }, { n: 'One cherry', show: [5, 6, 6], x: 2, is: r => r.includes(CHERRY) } ];
const win = r => PAYS.findIndex(p => p.is(r));           // which line of PAYS, or -1
// what is on a reel, in order. There is a gap after every one
const ROUND = [0, 4, 1, 3, 5, 2, 4, 1, 3, 2, 4], STOPS = ROUND.length * 2, at = i => { i = (i % STOPS + STOPS) % STOPS; return i % 2 ? BLANK : ROUND[i / 2] };
function chance(n) { const b = new Uint32Array(1), top = 2 ** 32 - 2 ** 32 % n; do crypto.getRandomValues(b); while (b[0] >= top); return b[0] % n }      // every number equally likely
function spin(roll = chance) {
  const stops = [0, 1, 2].map(() => { let k = roll(OF), s = 0; while (k >= WEIGHTS[s]) k -= WEIGHTS[s++]; const all = [...Array(STOPS).keys()].filter(i => at(i) === s); return all[roll(all.length)] }), reels = stops.map(at), line = win(reels);
  return { stops, reels, line, x: line < 0 ? 0 : PAYS[line].x };
}
let known; function check() {                            // back: how much of what's bet comes back in the long run. hit: how often a spin wins. ways: out of 262,144, for each line of PAYS
  if (known) return known; const ways = PAYS.map(() => 0); for (let a = 0; a < 7; a++) for (let b = 0; b < 7; b++) for (let c = 0; c < 7; c++) { const l = win([a, b, c]); if (l >= 0) ways[l] += WEIGHTS[a] * WEIGHTS[b] * WEIGHTS[c] }
  const all = OF ** 3; return known = { back: ways.reduce((s, w, i) => s + w * PAYS[i].x, 0) / all, hit: ways.reduce((a, b) => a + b, 0) / all, ways, odds: ways.map(w => Math.round(all / w)) };
}
// ---------- the picture, img/slots.webp, one pixel to a dot ----------
const BOX = [0, 0, 212, 262], SW = 46, SH = 28, PITCH = 25, REEL = i => 23 + i * 50, TOP = 107, HIGH = 52, sym = s => [s * (SW + 1), 263, SW, SH], WIDE = 206;
const SEGS = ['1110111', '0010010', '1011101', '1011011', '0111010', '1101011', '1101111', '1010010', '1111111', '1111011'];      // top, top left, top right, middle, bottom left, bottom right, bottom
// X, Y: the machine's corner. z: how big a dot is, a whole number. pos: where the three reels are, in stops. arm: 0 up to 1 pulled down. lit: which line won, or -1
function draw({ q, X, Y, z, im, pos, coins, bet, won, arm = 0, T = 0, party = false }) {
  const R = (x, y, w, h, c) => { q.fillStyle = c; q.fillRect(X + x * z, Y + y * z, w * z, h * z) }; q.save(); q.imageSmoothingEnabled = false;
  for (let i = 0; i < 3; i++) {
    q.save(); q.beginPath(); q.rect(X + REEL(i) * z, Y + TOP * z, SW * z, HIGH * z); q.clip(); R(REEL(i), TOP, SW, HIGH, '#fff3d6'); const p = pos[i], n = Math.round(p);
    for (let k = n - 2; k <= n + 2; k++) { const s = at(k), y = TOP + HIGH / 2 - SH / 2 + Math.round((p - k) * PITCH); if (s !== BLANK) q.drawImage(im, ...sym(s), X + REEL(i) * z, Y + y * z, SW * z, SH * z) }
    // the reel curves away at the top and the bottom
    for (let y = 0; y < 10; y++) for (const Y2 of [TOP + y, TOP + HIGH - 1 - y]) { if (y < 2) R(REEL(i), Y2, SW, 1, y ? '#5a5470' : '#2a2540'); else for (let x = (y * 3 + (Y2 & 1)) % 4 >> 1; x < SW; x += y < 5 ? 2 : 4) R(REEL(i) + x + (y & 1), Y2, 1, 1, '#8a8298') } q.restore();
  }
  q.drawImage(im, ...BOX, X, Y, BOX[2] * z, BOX[3] * z); const flash = party && Math.sin(T * 14) > 0; R(19, TOP + HIGH / 2, 4, 1, '#e8283a'); if (party) for (let i = 0; i < 3; i++) for (const [x, y, w, h] of [[-1, -1, SW + 2, 2], [-1, HIGH - 1, SW + 2, 2], [-1, 0, 2, HIGH], [SW - 1, 0, 2, HIGH]]) R(REEL(i) + x, TOP + y, w, h, flash ? '#ffe98a' : '#ffc81e');
  // the lights round the sign run, and faster after a win
  const step = Math.floor(T * (party ? 14 : 3)); for (let i = 0; i < 40; i++) { const side = i < 16 ? 0 : i < 20 ? 1 : i < 36 ? 2 : 3, k = [i, i - 16, i - 20, i - 36][side], [x, y] = [[22 + k * 10 - 2, 2], [172, 9 + k * 11], [170 - k * 10, 50], [16, 42 - k * 11]][side], on = (i + step) % 3 === 0; R(x, y, 2, 2, on ? '#ffffff' : '#c98a12'); if (on) R(x, y + 2, 2, 1, '#ffe98a') }
  // red number lights
  const num = (v, x, w) => { const s = String(v), sm = s.length * 7 > w - 2, dw = sm ? 5 : 6; let a = x + w - s.length * dw - 1; for (const ch of s) { const g = SEGS[+ch], c = '#ff4a3a', o = sm ? 3 : 4; [[0, 0, o, 1], [0, 0, 1, 5], [o - 1, 0, 1, 5], [0, 4, o, 1], [0, 4, 1, 5], [o - 1, 4, 1, 5], [0, 8, o, 1]].forEach(([dx, dy, dW, dH], i) => R(a + dx, 182 + dy, dW, dH, '#5a0e14')); [[0, 0, o, 1], [0, 0, 1, 5], [o - 1, 0, 1, 5], [0, 4, o, 1], [0, 4, 1, 5], [o - 1, 4, 1, 5], [0, 8, o, 1]].forEach(([dx, dy, dW, dH], i) => { if (g[i] === '1') R(a + dx, 182 + dy, dW, dH, c) }); a += dw } };
  num(coins, 19, 64); num(bet, 87, 31); if (!won || !party || flash || won.steady) num(won?.n ?? 0, 121, 50);
  // the arm
  const y0 = 156, y1 = Math.round(108 + arm * 78), a = Math.min(y0, y1), h = Math.abs(y1 - y0); R(195, a, 6, h + 4, '#141224'); R(196, a, 4, h + 3, '#a3a9bd'); R(196, a, 1, h + 3, '#ffffff'); for (const [x, w, c, d] of [[191, 14, '#141224', 0], [192, 12, '#b0142a', 1], [192, 9, '#e8283a', 1]]) { R(x, y1 - 7 + d + 2, w, 14 - d * 2 - 4, c); R(x + 2, y1 - 7 + d, w - 4, 14 - d * 2, c) } R(194, y1 - 4, 3, 3, '#ffffff');
  q.restore();
}
return { NAMES, WEIGHTS, OF, BETS, PAYS, BLANK, STOPS, BOX, WIDE, sym, at, win, spin, check, draw };
})();
if (typeof module !== 'undefined') module.exports = Slots;
