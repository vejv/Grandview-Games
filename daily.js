// Daily challenges: three a day, the same kind of day for everyone but sized to each player's level. No drawing here, so it can be tested by itself.
// Each one is kept in the save as a short text in equip.d0, d1 and d2: kind:what:goal:done, plus the kinds already counted for v. equip.day is the day they're for. equip.xk is the last day all three were done, and how many days in a row that makes.
// The first is about how much you catch, the second about which fish or where, and the third is something else to do in the neighborhood.
const Daily = (() => {
const GROUPS = { cats: ['catfish or bullhead', ['catfish', 'yellowbull', 'brownbull', 'flathead', 'bluecat']], sun: ['sunfish', ['bluegill', 'greensun', 'redear', 'pumpkin', 'hybrid', 'warmouth']], crap: ['crappie', ['crappie', 'whitecrap']], bass: ['bass', ['bass', 'smallmouth', 'whitebass']] };
const WATER = [, 'Nana\'s Pond', 'Keegan\'s Cove', 'Autumn Lake', 'Heritage Lake', 'Pioneer Park'];
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ h >>> 13) >>> 0 };
// the pay, in shares, see earn.js: one share is about a minute of fishing. A challenge pays EACH, and all three pay ALL more, plus one for every day in a row after the first, up to ROW. Every seventh day in a row pays WEEK on top. XP comes at half as many shares
const EACH = 2, ALL = 4, ROW = 4, WEEK = 10, XP = .5, bonus = row => ALL + Math.min(ROW, Math.max(1, row) - 1) + (row > 0 && row % 7 === 0 ? WEEK : 0);
// the days in a row so far, as saved in equip.xk. today: the count once today is done too
const before = day => new Date(new Date(day + 'T12:00:00Z') - 864e5).toISOString().slice(0, 10), split = s => { const [d, n] = String(s || '').split(':'); return [d, Math.min(9999, Math.floor(+n) || 0)] };
const row = (s, day) => { const [d, n] = split(s); return d === day || d === before(day) ? n : 0 }, doneToday = (s, day) => split(s)[0] === day, today = (s, day) => doneToday(s, day) ? row(s, day) : row(s, day) + 1, keep = (s, day) => day + ':' + today(s, day);
// things to do besides fishing. from: the level they start at. m: finish that many. y: win one. where: where to go
const PLAY = {
  court: { from: 1, m: [2, n => `Finish ${n} basketball games`], y: 'Win a basketball game', where: 'The court is out west. Playing the computer counts.' },
  darts: { from: 1, m: [2, n => `Finish ${n} games of darts`], y: 'Win a game of darts', where: 'Your dart board is in your garage. Playing the computer counts.' },
  pool: { from: 1, m: [1, () => 'Finish a game of pool'], y: 'Win a game of pool', where: 'The table is in Coco\'s. Playing the computer counts.' },
  derby: { from: 1, m: [1, () => 'Bat in a home run derby'], y: 'Win a home run derby', where: 'The ball field is at Pioneer Park, on its east side. Playing the computer counts.' },
  soccer: { from: 1, m: [1, () => 'Finish a game of soccer'], y: 'Win a game of soccer', where: 'The field is at Pioneer Park, on its far east side. Playing the computer counts.' },
  pickle: { from: 1, m: [1, () => 'Finish a game of pickleball'], y: 'Win a game of pickleball', where: 'The courts are at Pioneer Park, north of the roundabout, out the west side of the neighborhood. Playing the computer counts.' },
  card: { from: 4, m: [5, n => `Play ${n} hands of cards`], where: 'Blackjack, Texas Hold\'em or pai gow at Coco\'s. Any bet counts, even 1 coin.' },
  table: { from: 4, m: [5, n => `Bet on ${n} spins or rolls`], where: 'Roulette or craps at Coco\'s. Any bet counts, even 1 coin.' },
  slot: { from: 4, m: [10, n => `Spin the slot machines ${n} times`], where: 'They\'re in Coco\'s. Any bet counts, even 1 coin.' }
};
const read = s => { const [t, a, n, d, x = ''] = String(s || '').split(':'); return { t, a, n: +n || 1, d: +d || 0, x } }, write = q => [q.t, q.a, q.n, Math.round(q.d * 10) / 10, q.x].join(':').replace(/:$/, '');
const round = v => v < 1 ? Math.max(.1, Math.round(v * 10) / 10) : Math.round(v * 2) / 2;
// race: how many bike races are open to this player. darts: do they have a dart board? can: whether a kind of fish can be caught with bait this player has or can easily buy. lure: do they own a lure?
function make(day, lvl, { can = () => true, lure = false, race = 0, darts = false } = {}) {
  const kinds = Object.keys(FISH).filter(k => k !== 'legend' && !FISH[k].season && !FISH[k].at && !FISH[k].night && FISH[k].lvl <= lvl && can(k)), pick = (s, l) => l[hash(day + s) % l.length], few = k => FISH[k].rare >= 10 ? 3 : FISH[k].rare >= 5 ? 2 : 1;
  const usual = k => (FISH[k].lb[0] + FISH[k].lb[1] * .5) * .7, middling = kinds.reduce((a, k) => a + usual(k) * FISH[k].rare, 0) / kinds.reduce((a, k) => a + FISH[k].rare, 0), tops = kinds.map(k => FISH[k].lb[1]).sort((a, b) => b - a);
  const a = [['n', '', 5 + hash(day + 'n') % 4], ['w', '', round(middling * 7)]]; if (kinds.length > 4) a.push(['v', '', lvl > 2 ? 4 : 3]);
  const some = kinds.filter(k => FISH[k].rare >= 5), b = [['k', pick('k', some), 0]]; b[0][2] = few(b[0][1]);
  const g = Object.keys(GROUPS).filter(q => GROUPS[q][1].some(k => some.includes(k))); b.push(['g', pick('g', g), 3]); for (const p of [1, 2, 3, 4]) if (lvl >= [, 3, 6, 18, 13][p]) b.push(['p', p, 3]);
  a.push(['b', '', round((tops[1] || tops[0]) * (lvl < 3 ? .6 : .35))], ['s', '', 2]); if (lure) a.push(['l', '', 3]);
  const rare = Object.keys(FISH).filter(k => FISH[k].rare >= 1 && !FISH[k].boat && !FISH[k].lamp && !FISH[k].season && FISH[k].lvl <= lvl && can(k));      // the special fish, where two or more kinds can be caught from the bank
  if (rare.filter(k => FISH[k].night).length > 1) b.push(['e', '', lvl < 20 ? 1 : 2]); for (const p of [3, 4]) if (rare.filter(k => FISH[k].at === p).length > 1) b.push(['u', p, lvl < 20 ? 1 : 2]);
  const c = [['o', '', lvl < 5 ? 2 : 3], ['z', '', lvl < 5 ? 3000 : lvl < 20 ? 6000 : 10000]]; if (race) c.push(['r', hash(day + 'c') % race, 1]);
  for (const k of ['court', 'darts', 'pool', 'derby', 'soccer', 'pickle']) if (k !== 'darts' || darts) c.push(hash(day + k) % 2 ? ['m', k, PLAY[k].m[0]] : ['y', k, 1]);
  if (lvl >= PLAY.card.from) { const k = pick('coco', ['card', 'table', 'slot']); c.push(['m', k, PLAY[k].m[0]]) }
  return [a, b, c].map((l, i) => write({ t: '', ...Object.fromEntries(['t', 'a', 'n'].map((q, j) => [q, pick('slot' + i, l)[j]])), d: 0, x: '' }));
}
// something happened: a catch { k, lb, lure, place }, a race { race }, a finished game { play, won }, a run at the bike park { score }, or a hole of golf in par or better { par }. Returns the challenge as it stands now
function hit(s, e) {
  const q = read(s); if (q.d >= q.n && q.t !== 'b' || q.t === 'b' && q.d) return s;
  const f = e.k && FISH[e.k];
  if (q.t === 'r') { if (e.race === +q.a) q.d = 1 }
  else if (q.t === 'm') q.d += e.play === q.a;
  else if (q.t === 'y') q.d += e.play === q.a && !!e.won;
  else if (q.t === 'z') q.d = Math.min(q.n, Math.max(q.d, e.score || 0));      // the best run so far
  else if (q.t === 'o') q.d += !!e.par;
  else if (!f) return s;
  else if (q.t === 'n') q.d++;
  else if (q.t === 'w') q.d = Math.min(q.n, q.d + e.lb);
  else if (q.t === 'v') { const c = String.fromCharCode(97 + Object.keys(FISH).indexOf(e.k)); if (!q.x.includes(c)) { q.x += c; q.d++ } }
  else if (q.t === 'k') q.d += e.k === q.a;
  else if (q.t === 'g') q.d += !!GROUPS[q.a]?.[1].includes(e.k);
  else if (q.t === 'p') q.d += e.place === +q.a;
  else if (q.t === 'b') q.d = +(e.lb >= q.n);
  else if (q.t === 's') q.d += (e.lb - f.lb[0]) / (f.lb[1] - f.lb[0]) >= .5;
  else if (q.t === 'l') q.d += !!e.lure;
  else if (q.t === 'e') q.d += !!f.night;
  else if (q.t === 'u') q.d += f.at === +q.a;
  return write(q);
}
const done = s => { const q = read(s); return q.t === 'b' ? q.d > 0 : q.d >= q.n - .001 };
// names: the bike courses
function tell(s, names = []) {
  const q = read(s), of = q.t === 'b' ? [q.d, 1] : [q.d, q.n];
  const text = { n: `Catch ${q.n} fish`, w: `Catch ${q.n} lb of fish in all`, v: `Catch ${q.n} different kinds of fish`, k: `Catch ${q.n} ${FISH[q.a]?.name}`, g: `Catch ${q.n} ${GROUPS[q.a]?.[0]}`, p: `Catch ${q.n} fish at ${WATER[q.a]}`, b: `Land a fish of ${q.n} lb or more`, s: `Catch ${q.n} fish that are big for their kind`, l: `Catch ${q.n} fish on a lure`, r: `Finish the ${names[q.a] || 'bike'} race`,
    e: `Catch ${q.n > 1 ? q.n + ' fish that only bite' : 'a fish that only bites'} at night`, u: `Catch ${q.n > 1 ? q.n : 'a'} fish found only in ${WATER[q.a]}`, o: `Make par or better on ${q.n} holes of golf`, z: `Score ${q.n.toLocaleString('en-US')} in one run at the bike park`, m: PLAY[q.a]?.m[1](q.n), y: PLAY[q.a]?.y }[q.t] || 'Catch a fish';
  const where = { r: 'Under Races, right here in Today.', e: 'After dark, in any lake. Night comes every half hour.', u: 'Any kind that lives nowhere else counts.', o: 'The course is in the southeast corner of the neighborhood.', z: 'The bike park is north of Grandview Pond. Your best run counts.', m: PLAY[q.a]?.where, y: PLAY[q.a]?.where }[q.t] || '';
  return { text, of, unit: q.t === 'w' ? ' lb' : '', kind: q.t === 'k' ? q.a : '', where };
}
return { make, hit, done, tell, EACH, XP, WEEK, bonus, row, today, doneToday, keep, hash, GROUPS };
})();
if (typeof module !== 'undefined') module.exports = Daily;
