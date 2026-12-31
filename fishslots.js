'use strict';
// The fishing slot machine at Coco's: five reels of the game's own fish, three rows, and 1, 5, 10 or 15 lines. The odds, what it pays and its picture. Only game coins, which can't be bought or cashed in.
// Every stop on a reel is equally likely, so nothing about a spin depends on the ones before it, on the bet, on the lines or on who is playing. All lines have the same odds, so more lines win more
// often but give back the same share. check() counts every way the reels can stop, so the odds shown to players are always the true ones. If you change REELS or PAYS, keep back level with
// the other machine's in slots.js, about 1.02, and never put the same fish twice within three stops, so a window never shows two of a fish on one reel
const FishSlots = (() => {
const NAMES = ['Old Grandview', 'The Autumn King', 'Moonlight Bass', 'Blossom Crappie', 'Largemouth Bass', 'Yellow Perch', 'Bluegill', 'Black Crappie', 'Golden Lure'], WILD = 8;
const LINES = [1, 5, 10, 15], BETS = [1, 2, 5, 10];      // a spin costs the bet for every line
// the rows each line runs through, left to right. 0 is the top. 1 line is the middle row, 5 adds the other rows and the two big V shapes. Only add lines at the end, and LINES too: free spins in a save refer to its places
const PATHS = [[1, 1, 1, 1, 1], [0, 0, 0, 0, 0], [2, 2, 2, 2, 2], [0, 1, 2, 1, 0], [2, 1, 0, 1, 2], [0, 0, 1, 2, 2], [2, 2, 1, 0, 0], [1, 0, 0, 0, 1], [1, 2, 2, 2, 1], [1, 0, 1, 2, 1],
  [1, 2, 1, 0, 1], [0, 1, 1, 1, 0], [2, 1, 1, 1, 2], [0, 2, 2, 2, 0], [2, 0, 0, 0, 2]];
const COLORS = ['#ff4d5e', '#ffc81e', '#3fd15a', '#38b6ff', '#d86bff', '#ff8a2a', '#2ee6d6', '#ff7ac8', '#b4f04a', '#5b5bff', '#ffffff', '#b07a4a', '#0f9d8a', '#ffb3a0', '#9aa4b8'];
// for each fish: times the line's bet for 2, 3, 4 and 5 in a row from the left. The Golden Lure stands in for any fish. It's only on the three middle reels
const PAYS = [[5, 60, 300, 2000], [4, 40, 150, 800], [4, 30, 120, 500], [3, 15, 65, 250], [3, 12, 55, 200], [2, 10, 45, 150], [1, 6, 25, 100], [1, 5, 20, 75]];
const REELS = [[7, 4, 6, 3, 7, 5, 6, 0, 7, 4, 1, 6, 5, 7, 2, 3, 6, 4, 7, 1, 5, 3, 0, 2], [5, 7, 3, 6, 8, 4, 7, 2, 6, 5, 0, 7, 3, 4, 6, 1, 7, 5, 2, 3, 6, 0, 4, 1], [6, 4, 7, 1, 5, 3, 6, 0, 7, 4, 8, 6, 2, 7, 5, 3, 1, 6, 4, 0, 7, 2, 5, 3], [4, 6, 0, 7, 5, 2, 6, 3, 8, 7, 4, 1, 6, 5, 7, 3, 0, 4, 6, 2, 7, 5, 1, 3], [7, 5, 2, 6, 4, 7, 0, 3, 6, 7, 1, 5, 4, 7, 6, 3, 2, 5, 7, 0, 4, 6, 1, 3]];
function chance(n) { const b = new Uint32Array(1), top = 2 ** 32 - 2 ** 32 % n; do crypto.getRandomValues(b); while (b[0] >= top); return b[0] % n }      // every number equally likely
// how lines win on any five reels: shared with the basketball machine. Something without a line in PAYS never pays on a line
function rules(REELS, PAYS, WILD) {
  const STOPS = REELS[0].length, at = (reel, i) => REELS[reel][(i % STOPS + STOPS) % STOPS], fits = (v, s) => v === s || v === WILD;
  const run = s => { let n = 1; while (n < 5 && fits(s[n], s[0])) n++; return n };      // how many in a row from the left
  // where each reel stops is its middle row. The row above it is the next stop, because the reels turn down
  const row = (stops, l) => PATHS[l].map((r, i) => at(i, stops[i] + 1 - r));
  function wins(stops, lines) { const w = []; for (let l = 0; l < lines; l++) { const s = row(stops, l), n = run(s), x = n > 1 && PAYS[s[0]] ? PAYS[s[0]][n - 2] : 0; if (x) w.push({ line: l, fish: s[0], n, x }) } return w }
  function spin(lines, roll = chance) { const stops = REELS.map(() => roll(STOPS)), w = wins(stops, lines); return { stops, wins: w, x: w.reduce((s, q) => s + q.x, 0) } }
  let known; function check() {                          // back: how much of what's bet comes back in the long run. hit: how often a spin wins with each choice in LINES. odds: 1 in this many, for each fish and 2 to 5 in a row on one line
    if (known) return known; const has = (r, s) => REELS[r].filter(v => fits(v, s)).length, all = STOPS ** 5;
    const ways = PAYS.map((_, s) => [2, 3, 4, 5].map(n => { let w = 1; for (let r = 0; r < 5; r++) w *= r < n ? has(r, s) : r === n ? STOPS - has(r, s) : STOPS; return w }));
    // a line wins if its first two reels match, and so every win shows on the first two
    const hit = LINES.map(k => { let c = 0; for (let a = 0; a < STOPS; a++) for (let b = 0; b < STOPS; b++) if (PATHS.slice(0, k).some(p => { const s = at(0, a + 1 - p[0]); return PAYS[s] && fits(at(1, b + 1 - p[1]), s) })) c++; return c / STOPS ** 2 });
    return known = { back: ways.reduce((s, w, i) => s + w.reduce((q, v, j) => q + v * PAYS[i][j], 0), 0) / all, hit, ways, odds: ways.map(w => w.map(v => all / v)) };
  }
  return { STOPS, at, row, wins, spin, check };
}
const { STOPS, at, row, wins, spin, check } = rules(REELS, PAYS, WILD);
// ---------- the picture, img/fishslot.webp: Erick's machine in teal with his Heritage Lake and his fish, three picture dots to a machine dot, made by fishslot.py ----------
const SIZE = [212, 378], DOWNTO = 260, MACHINE = [0, 0, 636, 1135], SMALL = [650, 0, 188, 336], LEFT = 27.4, WIDE = 158, TOP = 117, HIGH = 67, SW = 30, SH = SW * 90 / 132, sym = s => [s * 133, 1139, 132, 90];
const BULBS = [[147, 257], [147, 195], [187, 155], [255, 112], [349, 92], [439, 89], [529, 92], [617, 111], [683, 154], [723, 196], [723, 257]].map(([x, y]) => [(x - 70) / 3.45, (y - 47) / 3.45]);
// what both machines draw with, in machine dots from the machine's corner at X, Y. z: how big a dot is
function brush(q, X, Y, z, im) {
  const R = (x, y, w, h, c) => { const a = Math.round(X + x * z), b = Math.round(Y + y * z); q.fillStyle = c; q.fillRect(a, b, Math.max(1, Math.round(X + (x + w) * z) - a), Math.max(1, Math.round(Y + (y + h) * z) - b)) }, pic = (b, x, y, w = b[2] / 3, h = b[3] / 3) => q.drawImage(im, ...b, X + x * z, Y + y * z, w * z, h * z);
  const say = (s, x, y, size, c, wide = 999) => { q.font = `400 ${Math.round(size * z)}px 'Jersey 20','Trebuchet MS',sans-serif`; q.textAlign = 'center'; q.lineJoin = 'round'; q.lineWidth = size * z / 5; q.strokeStyle = '#141224'; q.strokeText(s, X + x * z, Y + y * z, wide * z); q.fillStyle = c; q.fillText(s, X + x * z, Y + y * z, wide * z) };
  return { R, pic, say };
}
// the window with the five reels, the lines and what won. M: the machine: its at, sym, LEFT, TOP, WIDE and HIGH
function reels({ q, X, Y, z, im, pos, lines, show = 0, wins = [], T = 0, party = false }, M, { R, pic }, flash) {
  const { at, sym, LEFT, TOP, WIDE, HIGH } = M, CELL = WIDE / 5, PITCH = HIGH / 3, mid = (i, r) => [X + (LEFT + (i + .5) * CELL) * z, Y + (TOP + (r + .5) * PITCH) * z];
  q.save(); q.beginPath(); q.rect(X + LEFT * z, Y + TOP * z, WIDE * z, HIGH * z); q.clip(); R(LEFT, TOP, WIDE, HIGH, '#fff3d6');
  for (let i = 0; i < 5; i++) { const n = Math.round(pos[i]); for (let k = n - 2; k <= n + 2; k++) pic(sym(at(i, k)), LEFT + i * CELL + (CELL - SW) / 2, TOP + HIGH / 2 - SH / 2 + (pos[i] - k) * PITCH, SW, SH); if (i) R(LEFT + i * CELL - .75, TOP, 1.5, HIGH, '#141224') }
  const v = q.createLinearGradient(0, Y + TOP * z, 0, Y + (TOP + HIGH) * z); for (const [o, c] of [[0, '#14122488'], [.1, '#14122400'], [.9, '#14122400'], [1, '#14122488']]) v.addColorStop(o, c); q.fillStyle = v; q.fillRect(X + LEFT * z, Y + TOP * z, WIDE * z, HIGH * z);
  const wire = (l, w, a = 1) => { q.globalAlpha = a; q.lineJoin = 'round'; q.beginPath(); PATHS[l].forEach((r, i) => { const [x, y] = mid(i, r), d = (l - (Math.max(10, lines) - 1) / 2) * .9 * z; if (!i) q.moveTo(X + LEFT * z, y + d); q.lineTo(x, y + d); if (i === 4) q.lineTo(X + (LEFT + WIDE) * z, y + d) }); for (const [t, c] of [[w + 1.6, '#141224'], [w, COLORS[l]]]) { q.lineWidth = t * z; q.strokeStyle = c; q.stroke() } q.globalAlpha = 1 };
  if (show > 0) for (let l = lines - 1; l >= 0; l--) wire(l, 1.1, Math.min(1, show));
  // a win: its line, and a box round each fish that counts. More than one win takes turns
  if (party && wins.length) { const w = wins[Math.floor(T / .9) % wins.length]; wire(w.line, 1.3); PATHS[w.line].slice(0, w.n).forEach((r, i) => { const x = LEFT + i * CELL + 1, y = TOP + r * PITCH + .5, a = CELL - 2, b = PITCH - 1; R(x, y, a, b, '#fff3d6'); pic(sym(at(i, Math.round(pos[i]) + 1 - r)), LEFT + i * CELL + (CELL - SW) / 2, y + (b - SH) / 2, SW, SH); for (const [m, n, o, p] of [[0, 0, a, 1.6], [0, b - 1.6, a, 1.6], [0, 0, 1.6, b], [a - 1.6, 0, 1.6, b]]) R(x + m, y + n, o, p, flash ? '#ffffff' : COLORS[w.line]) }) }
  q.restore();
}
// X, Y: the machine's corner. z: how big a dot is. pos: where the five reels are, in stops. lines: how many are played. show: how strongly the played lines are drawn, 0 to 1. wins: what won. note: what the blue panel says. aside: keep the name left of the small buttons on a phone held upright
function draw(o) {
  const { q, X, Y, z, im, coins, bet, won, T = 0, party = false, big = false, note = '', aside = false } = o, { R, pic, say } = brush(q, X, Y, z, im);
  q.save(); q.imageSmoothingEnabled = true; q.imageSmoothingQuality = 'high'; const flash = party && Math.sin(T * 14) > 0;
  reels(o, { at, sym, LEFT, TOP, WIDE, HIGH }, { R, pic }, flash); pic(MACHINE, 0, 0);
  const step = Math.floor(T * (big ? 14 : 3)); BULBS.forEach(([x, y], i) => { if ((i + step) % 3) { q.fillStyle = '#7a3c08a0'; q.beginPath(); q.arc(X + x * z, Y + y * z, 5.6 * z, 0, 7); q.fill() } });
  aside ? say('Reel \'Em In', 85, 48, 22, '#ffd23e', 90) : say('Reel \'Em In', 106, 49, 27, '#ffd23e', 140); say(note, 106, 98.5, 16, big && flash ? '#ffffff' : '#ffd23e', 156);
  const num = (n, x) => say(String(n), x, 211, 13, '#ff5a48', 40);
  for (const [s, x] of [['Coins', 51.5], ['Bet', 106], ['Win', 160]]) say(s, x, 200.5, 7.5, '#ffe0a0'); num(coins, 51.5); num(bet, 106); if (!won || !party || flash || won.steady) num(won?.n ?? 0, 160);
  q.restore();
}
return { NAMES, WILD, LINES, BETS, PATHS, COLORS, PAYS, REELS, STOPS, SIZE, DOWNTO, SMALL, SW, SH, chance, rules, brush, reels, sym, at, row, wins, spin, check, draw };
})();
if (typeof module !== 'undefined') module.exports = FishSlots;
