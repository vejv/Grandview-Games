'use strict';
// The slot machines at Coco's: the reels, the odds, what a spin pays, and the picture of the machine. Only game coins, which can't be bought or cashed in.
// It works like a real three-reel machine. Each reel has 64 equal chances, spread over what's on it, so nothing about a spin depends on the ones before it, on the
// bet, or on who is playing. check() counts all 64 x 64 x 64 spins, so the odds shown to players are always the true ones. If you change WEIGHTS or PAYS, keep back under 1.03: at Erick's ask it wins a bit more than it takes (2026-12-26), and nothing is rarer than about 1 in 5,000 (2027-01-01)
const Slots = (() => {
const NAMES = ['Coco', '7', 'Triple bar', 'Double bar', 'Bar', 'Cherry'], COCO = 0, SEVEN = 1, CHERRY = 5, BLANK = 6, OF = 64;
const WEIGHTS = [4, 6, 8, 9, 10, 4, 23], BETS = [1, 5, 10, 25, 50];
const PAYS = [                                           // times the bet, best first
  { n: 'Three Cocos', show: [0, 0, 0], x: 500, is: r => r.every(s => s === COCO) }, { n: 'Three 7s', show: [1, 1, 1], x: 100, is: r => r.every(s => s === SEVEN) },
  { n: 'Three triple bars', show: [2, 2, 2], x: 35, is: r => r.every(s => s === 2) }, { n: 'Three double bars', show: [3, 3, 3], x: 20, is: r => r.every(s => s === 3) }, { n: 'Three single bars', show: [4, 4, 4], x: 10, is: r => r.every(s => s === 4) },
  { n: 'Three cherries', show: [5, 5, 5], x: 10, is: r => r.every(s => s === CHERRY) }, { n: 'Two cherries', show: [5, 5, 6], x: 5, is: r => r.filter(s => s === CHERRY).length === 2 },
  { n: 'Any three bars', show: [2, 4, 3], x: 4, is: r => r.every(s => s > 1 && s < 5) }, { n: 'One cherry', show: [5, 6, 6], x: 2, is: r => r.includes(CHERRY) } ];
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
// ---------- the picture, img/slots.webp, Erick's: three picture dots to a machine dot, cut by cocoslot.py ----------
// SIZE: the whole machine with its arm. DOWN TO: how far down the buttons are, for a screen too short for the beach and the coin tray
const SIZE = [234, 378], DOWNTO = 260, MACHINE = [0, 0, 636, 1135], BALL = [650, 0, 86, 83], ROD = [650, 87, 86, 150], BASE = [650, 241, 86, 60], SW = 39, SH = 24, PITCH = 24, REEL = i => 32.5 + i * 53, WINDOW = 41, TOP = 121.5, HIGH = 57, sym = s => [s * 141, 1139, 138, 84];
const BULBS = [[147, 257], [147, 195], [187, 155], [255, 112], [349, 92], [439, 89], [529, 92], [617, 111], [683, 154], [723, 196], [723, 257]].map(([x, y]) => [(x - 70) / 3.45, (y - 47) / 3.45]);
// X, Y: the machine's corner. z: how big a dot is. pos: where the three reels are, in stops. arm: 0 up to 1 pulled down. note: what the blue panel says
function draw({ q, X, Y, z, im, pos, coins, bet, won, arm = 0, T = 0, party = false, note = '', logo }) {
  const R = (x, y, w, h, c) => { const a = Math.round(X + x * z), b = Math.round(Y + y * z); q.fillStyle = c; q.fillRect(a, b, Math.max(1, Math.round(X + (x + w) * z) - a), Math.max(1, Math.round(Y + (y + h) * z) - b)) }, pic = (b, x, y, w = b[2] / 3, h = b[3] / 3) => q.drawImage(im, ...b, X + x * z, Y + y * z, w * z, h * z);
  const say = (s, x, y, size, c, wide = 999) => { q.font = `400 ${Math.round(size * z)}px 'Jersey 20','Trebuchet MS',sans-serif`; q.textAlign = 'center'; q.lineJoin = 'round'; q.lineWidth = size * z / 5; q.strokeStyle = '#141224'; q.strokeText(s, X + x * z, Y + y * z, wide * z); q.fillStyle = c; q.fillText(s, X + x * z, Y + y * z, wide * z) };
  q.save(); q.imageSmoothingEnabled = true; q.imageSmoothingQuality = 'high'; const flash = party && Math.sin(T * 14) > 0;
  for (let i = 0; i < 3; i++) {
    q.save(); q.beginPath(); q.rect(X + REEL(i) * z, Y + TOP * z, WINDOW * z, HIGH * z); q.clip(); R(REEL(i), TOP, WINDOW, HIGH, '#fff3d6'); const p = pos[i], n = Math.round(p);
    for (let k = n - 2; k <= n + 2; k++) { const s = at(k); if (s !== BLANK) pic(sym(s), REEL(i) + (WINDOW - SW) / 2, TOP + HIGH / 2 - SH / 2 + (p - k) * PITCH, SW, SH) }
    // the reel curves away at the top and the bottom
    const v = q.createLinearGradient(0, Y + TOP * z, 0, Y + (TOP + HIGH) * z); for (const [o, c] of [[0, '#141224cc'], [.24, '#14122400'], [.76, '#14122400'], [1, '#141224cc']]) v.addColorStop(o, c); q.fillStyle = v; q.fillRect(X + REEL(i) * z, Y + TOP * z, WINDOW * z, HIGH * z); q.restore();
  }
  // the arm turns on its base, so the rod gets short and then points down. It stands behind the machine's side
  const up = 1 - arm * 1.8, foot = 187, tip = foot - 50 * up; pic(ROD, 205, Math.min(foot, tip), 28.7, Math.max(1, Math.abs(foot - tip))); pic(BASE, 205, foot - 3); pic(BALL, 205, tip - 14 - 12 * Math.max(0, up)); pic(MACHINE, 0, 0);
  // the marks beside the line that counts, and the windows of a win
  for (const [x, d] of [[25, 1], [183, -1]]) for (let i = 0; i < 4; i++) R(d > 0 ? x : x + i, TOP + HIGH / 2 - 4 + i, 4 - i, 8 - i * 2, '#e8283a');
  if (party) for (let i = 0; i < 3; i++) for (const [x, y, w, h] of [[0, 0, WINDOW, 2], [0, HIGH - 2, WINDOW, 2], [0, 0, 2, HIGH], [WINDOW - 2, 0, 2, HIGH]]) R(REEL(i) + x, TOP + y, w, h, flash ? '#ffe98a' : '#ffc81e');
  // the lights round the sign run, and faster after a win
  const step = Math.floor(T * (party ? 14 : 3)); BULBS.forEach(([x, y], i) => { if ((i + step) % 3) { q.fillStyle = '#7a3c08a0'; q.beginPath(); q.arc(X + x * z, Y + y * z, 5.6 * z, 0, 7); q.fill() } });
  q.drawImage(logo, 1940, 499, 456, 182, X + 62 * z, Y + 25 * z, 88 * z, 35 * z); say(note, 106, 98.5, 16, party && flash ? '#ffffff' : '#ffd23e', 156);
  // red numbers, each with its name over it
  const num = (v, x) => say(String(v), x, 211, 13, '#ff5a48', 40);
  for (const [s, x] of [['Coins', 51.5], ['Bet', 106], ['Win', 160]]) say(s, x, 200.5, 7.5, '#ffe0a0'); num(coins, 51.5); num(bet, 106); if (!won || !party || flash || won.steady) num(won?.n ?? 0, 160);
  q.restore();
}
return { NAMES, WEIGHTS, OF, BETS, PAYS, BLANK, STOPS, SIZE, DOWNTO, sym, at, win, spin, check, draw };
})();
if (typeof module !== 'undefined') module.exports = Slots;
