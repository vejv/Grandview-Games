// Daily challenges: three a day, the same kind of day for everyone but sized to each player's level. No drawing here, so it can be tested by itself.
// Each one is kept in the save as a short text in equip.d0, d1 and d2: kind:what:goal:done, plus the kinds already counted for v. equip.day is the day they're for.
const Daily = (() => {
const GROUPS = { cats: ['catfish or bullhead', ['catfish', 'yellowbull', 'brownbull', 'flathead', 'bluecat']], sun: ['sunfish', ['bluegill', 'greensun', 'redear', 'pumpkin', 'hybrid', 'warmouth']], crap: ['crappie', ['crappie', 'whitecrap']], bass: ['bass', ['bass', 'smallmouth', 'whitebass']] };
const WATER = [, 'Nana\'s Pond', 'Keegan\'s Cove', 'Autumn Lake', 'Heritage Lake'];
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ h >>> 13) >>> 0 };
const each = lvl => 5 + 2 * lvl, bonus = lvl => 10 + 3 * lvl;       // coins for one, and for finishing all three
const read = s => { const [t, a, n, d, x = ''] = String(s || '').split(':'); return { t, a, n: +n || 1, d: +d || 0, x } }, write = q => [q.t, q.a, q.n, Math.round(q.d * 10) / 10, q.x].join(':').replace(/:$/, '');
const round = v => v < 1 ? Math.max(.1, Math.round(v * 10) / 10) : Math.round(v * 2) / 2;
// race: how many bike races are open to this player. can: whether a kind of fish can be caught with bait this player has or can easily buy. lure: do they own a lure?
function make(day, lvl, { can = () => true, lure = false, race = 0 } = {}) {
  const kinds = Object.keys(FISH).filter(k => k !== 'legend' && !FISH[k].season && !FISH[k].at && !FISH[k].night && FISH[k].lvl <= lvl && can(k)), pick = (s, l) => l[hash(day + s) % l.length], few = k => FISH[k].rare >= 10 ? 3 : FISH[k].rare >= 5 ? 2 : 1;
  const usual = k => (FISH[k].lb[0] + FISH[k].lb[1] * .5) * .7, middling = kinds.reduce((a, k) => a + usual(k) * FISH[k].rare, 0) / kinds.reduce((a, k) => a + FISH[k].rare, 0), tops = kinds.map(k => FISH[k].lb[1]).sort((a, b) => b - a);
  const a = [['n', '', 5 + hash(day + 'n') % 4], ['w', '', round(middling * 7)]]; if (kinds.length > 4) a.push(['v', '', lvl > 2 ? 4 : 3]);
  const some = kinds.filter(k => FISH[k].rare >= 5), b = [['k', pick('k', some), 0]]; b[0][2] = few(b[0][1]);
  const g = Object.keys(GROUPS).filter(q => GROUPS[q][1].some(k => some.includes(k))); b.push(['g', pick('g', g), 3]); for (const p of [1, 2, 3, 4]) if (lvl >= [, 3, 6, 15, 13][p]) b.push(['p', p, 3]);
  const c = [['b', '', round((tops[1] || tops[0]) * .35)], ['s', '', 2]]; if (lure) c.push(['l', '', 3]); if (race) c.push(['r', hash(day + 'c') % race, 1]);
  return [a, b, c].map((l, i) => write({ t: '', ...Object.fromEntries(['t', 'a', 'n'].map((q, j) => [q, pick('slot' + i, l)[j]])), d: 0, x: '' }));
}
// something happened: a catch { k, lb, lure, place }, or a race { race }. Returns the challenge as it stands now
function hit(s, e) {
  const q = read(s); if (q.d >= q.n && q.t !== 'b' || q.t === 'b' && q.d) return s;
  const f = e.k && FISH[e.k];
  if (q.t === 'r') { if (e.race === +q.a) q.d = 1 }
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
  return write(q);
}
const done = s => { const q = read(s); return q.t === 'b' ? q.d > 0 : q.d >= q.n - .001 };
// names: the bike courses
function tell(s, names = []) {
  const q = read(s), of = q.t === 'b' ? [q.d, 1] : [q.d, q.n];
  const text = { n: `Catch ${q.n} fish`, w: `Catch ${q.n} lb of fish in all`, v: `Catch ${q.n} different kinds of fish`, k: `Catch ${q.n} ${FISH[q.a]?.name}`, g: `Catch ${q.n} ${GROUPS[q.a]?.[0]}`, p: `Catch ${q.n} fish at ${WATER[q.a]}`, b: `Land a fish of ${q.n} lb or more`, s: `Catch ${q.n} fish that are big for their kind`, l: `Catch ${q.n} fish on a lure`, r: `Finish the ${names[q.a] || 'bike'} race` }[q.t] || 'Catch a fish';
  return { text, of, unit: q.t === 'w' ? ' lb' : '', kind: q.t === 'k' ? q.a : '' };
}
return { make, hit, done, tell, each, bonus, hash, GROUPS };
})();
if (typeof module !== 'undefined') module.exports = Daily;
