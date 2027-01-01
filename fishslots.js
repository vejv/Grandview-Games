'use strict';
// The fishing slot machine at Coco's: five reels of the game's own fish, three rows, and 1, 5, 10 or 15 lines. The odds, what it pays and its picture. Only game coins, which can't be bought or cashed in.
// Nothing about a spin depends on the ones before it, on the bet, on the lines or on who is playing. Most spins stop each reel anywhere, all equally likely. About 1 in 60 is a lucky one (LUCK), which puts four or
// five in a row on one of the 15 lines, played or not. That keeps the longest odds on a line near 1 in 5,000 instead of 1 in 73,000, at Erick's ask (2027-01-01): only a few people play. All lines have the same odds, give or
// take a hair, so more lines win more often but give back the same share. check() counts every way a spin can go, so the odds shown to players are always the true ones. If you change REELS, PAYS or LUCK, keep back level with
// the other machine's in slots.js, about 1.02, and never put the same fish twice within three stops, so a window never shows two of a fish on one reel
const FishSlots = (() => {
const NAMES = ['Old Grandview', 'The Autumn King', 'Moonlight Bass', 'Blossom Crappie', 'Largemouth Bass', 'Yellow Perch', 'Bluegill', 'Black Crappie', 'Golden Lure'], WILD = 8;
const LINES = [1, 5, 10, 15], BETS = [1, 2, 5, 10];      // a spin costs the bet for every line
// the rows each line runs through, left to right. 0 is the top. 1 line is the middle row, 5 adds the other rows and the two big V shapes. Only add lines at the end, and LINES too: free spins in a save refer to its places
const PATHS = [[1, 1, 1, 1, 1], [0, 0, 0, 0, 0], [2, 2, 2, 2, 2], [0, 1, 2, 1, 0], [2, 1, 0, 1, 2], [0, 0, 1, 2, 2], [2, 2, 1, 0, 0], [1, 0, 0, 0, 1], [1, 2, 2, 2, 1], [1, 0, 1, 2, 1],
  [1, 2, 1, 0, 1], [0, 1, 1, 1, 0], [2, 1, 1, 1, 2], [0, 2, 2, 2, 0], [2, 0, 0, 0, 2]];
const COLORS = ['#ff4d5e', '#ffc81e', '#3fd15a', '#38b6ff', '#d86bff', '#ff8a2a', '#2ee6d6', '#ff7ac8', '#b4f04a', '#5b5bff', '#ffffff', '#b07a4a', '#0f9d8a', '#ffb3a0', '#9aa4b8'];
// for each fish: times the line's bet for 2, 3, 4 and 5 in a row from the left. The Golden Lure stands in for any fish. It's only on the three middle reels
const PAYS = [[4, 40, 100, 1000], [4, 30, 60, 200], [3, 25, 50, 150], [3, 15, 30, 100], [2, 10, 25, 75], [2, 9, 20, 60], [1, 6, 15, 50], [1, 4, 12, 40]];
const REELS = [[7, 4, 6, 3, 7, 5, 6, 0, 7, 4, 1, 6, 5, 7, 2, 3, 6, 4, 7, 1, 5, 3, 0, 2], [5, 7, 3, 6, 8, 4, 7, 2, 6, 5, 0, 7, 3, 4, 6, 1, 7, 5, 2, 3, 6, 0, 4, 1], [6, 4, 7, 1, 5, 3, 6, 0, 7, 4, 8, 6, 2, 7, 5, 3, 1, 6, 4, 0, 7, 2, 5, 3], [4, 6, 0, 7, 5, 2, 6, 3, 8, 7, 4, 1, 6, 5, 7, 3, 0, 4, 6, 2, 7, 5, 1, 3], [7, 5, 2, 6, 4, 7, 0, 3, 6, 7, 1, 5, 4, 7, 6, 3, 2, 5, 7, 0, 4, 6, 1, 3]];
const LUCK = [[0, 5, 2790], [1, 5, 2790], [2, 5, 2790], [3, 5, 1900], [4, 5, 1900], [5, 5, 1900], [0, 4, 740], [1, 4, 740], [2, 4, 740]];
function chance(n) { const b = new Uint32Array(1), top = 2 ** 32 - 2 ** 32 % n; do crypto.getRandomValues(b); while (b[0] >= top); return b[0] % n }      // every number equally likely
// how lines win on any five reels: shared with the basketball machine. Something without a line in PAYS never pays on a line
// LUCK: the lucky spins, each [what, how many in a row, how many of a million spins]. With 0 in a row, it shows somewhere on all five reels instead
const MILLION = 1e6;
function rules(REELS, PAYS, WILD, LUCK = []) {
  const STOPS = REELS[0].length, at = (reel, i) => REELS[reel][(i % STOPS + STOPS) % STOPS], fits = (v, s) => v === s || v === WILD, ALL = [...Array(STOPS).keys()];
  const run = s => { let n = 1; while (n < 5 && fits(s[n], s[0])) n++; return n };      // how many in a row from the left
  // where each reel stops is its middle row. The row above it is the next stop, because the reels turn down
  const row = (stops, l) => PATHS[l].map((r, i) => at(i, stops[i] + 1 - r)), seen = (i, v, s) => [1, 0, -1].some(d => at(i, v + d) === s);
  function wins(stops, lines) { const w = []; for (let l = 0; l < lines; l++) { const s = row(stops, l), n = run(s), x = n > 1 && PAYS[s[0]] ? PAYS[s[0]][n - 2] : 0; if (x) w.push({ line: l, fish: s[0], n, x }) } return w }
  // the stops each reel can have on a lucky spin with s, n in a row on line l
  const lucky = (s, n, l) => REELS.map((_, i) => ALL.filter(v => !n ? seen(i, v, s) : i > n || fits(at(i, v + 1 - PATHS[l][i]), s) === i < n));
  function spin(lines, roll = chance) {
    let k = LUCK.length ? roll(MILLION) : 0, sets = null; for (const [s, n, w] of LUCK) { if (k < w) { sets = lucky(s, n, roll(PATHS.length)); break } k -= w }
    const stops = REELS.map((_, i) => sets ? sets[i][roll(sets[i].length)] : roll(STOPS)), w = wins(stops, lines); return { stops, wins: w, x: w.reduce((s, q) => s + q.x, 0) };
  }
  // back: how much of what's bet comes back in the long run, for each choice in LINES. hit: how often a spin wins with each. odds: 1 in this many, for each fish and 2 to 5 in a row on one line, over all the lines. show(s): how likely s is to show on 0 to 5 of the reels
  let known; function check() {
    if (known) return known; const ways = [{ p: 1 - LUCK.reduce((s, q) => s + q[2], 0) / MILLION, sets: REELS.map(() => ALL) }]; for (const [s, n, w] of LUCK) for (let l = 0; l < PATHS.length; l++) ways.push({ p: w / MILLION / PATHS.length, sets: lucky(s, n, l) });
    const pay = PATHS.map(() => 0), come = PAYS.map(() => [0, 0, 0, 0]), hit = LINES.map(() => 0);
    for (const { p, sets } of ways) {
      PATHS.forEach((path, l) => { for (let s = 0; s < PAYS.length; s++) { let q = p; for (let i = 0; i < 5 && q; i++) { const f = sets[i].filter(v => fits(at(i, v + 1 - path[i]), s)).length / sets[i].length; if (i > 1) { come[s][i - 2] += q * (1 - f); pay[l] += q * (1 - f) * PAYS[s][i - 2] } q *= f } come[s][3] += q; pay[l] += q * PAYS[s][3] } });
      // a line wins if its first two reels match, and so every win shows on the first two
      for (const a of sets[0]) for (const b of sets[1]) { const l = PATHS.findIndex(r => { const s = at(0, a + 1 - r[0]); return PAYS[s] && fits(at(1, b + 1 - r[1]), s) }); if (l >= 0) LINES.forEach((k, i) => { if (l < k) hit[i] += p / sets[0].length / sets[1].length }) }
    }
    const show = s => { const sum = [0, 0, 0, 0, 0, 0]; for (const { p, sets } of ways) { let d = [p]; sets.forEach((set, i) => { const f = set.filter(v => seen(i, v, s)).length / set.length; d = [...d, 0].map((q, n) => q * (1 - f) + (d[n - 1] || 0) * f) }); d.forEach((q, n) => sum[n] += q) } return sum };
    return known = { back: LINES.map(k => pay.slice(0, k).reduce((a, b) => a + b) / k), hit, odds: come.map(w => w.map(v => PATHS.length / v)), show };
  }
  return { STOPS, at, row, wins, spin, check };
}
const { STOPS, at, row, wins, spin, check } = rules(REELS, PAYS, WILD, LUCK);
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
