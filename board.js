// Leader Board, points and achievements. No drawing and no Firebase here, so the rules can be tested on their own.
// Each player has one public record at board/<uid>. It holds a block of totals for each time period:
//   a all time, y year, e season, m month, w week, d day, o this session. Block: { i: which one, n: fish, w: lb, p: points, c: casts, f: { fish: best lb } }
if (typeof module !== 'undefined') { globalThis.Names = require('./names.js'); globalThis.Race = require('./race.js'); globalThis.Golf = require('./golf.js') }
const Board = (() => {
const SUN = ['bluegill', 'greensun', 'redear', 'pumpkin', 'hybrid', 'warmouth'], BASS = ['bass', 'smallmouth'], CATS = ['catfish', 'yellowbull', 'brownbull', 'flathead', 'bluecat'], CRAP = ['crappie', 'whitecrap'];
const COMPLETE = 19;                                     // kinds on the Indiana list. The legendary fish isn't needed
const POINTS = { fish: 5, kind: 15, best: 20, day: 25, month: 50, record: 50, all: 100 };
const PERIODS = { d: 'Today', w: 'This week', m: 'This month', e: 'This season', y: 'This year', a: 'All time' };
const PARK = ['xhb', 'xsw', 'xpw'];                       // Pioneer Park: the most in one home run derby, soccer games won, pickleball games won
const BOARDS = [
  { id: 'points', n: 'Points', by: 'p' }, { id: 'big', n: 'Biggest fish', by: 'lb' }, { id: 'long', n: 'Longest fish', by: 'in' }, { id: 'most', n: 'Most fish', by: 'n' }, { id: 'kinds', n: 'Most kinds of fish', by: 'k' }, { id: 'weight', n: 'Total weight', by: 'w' },
  { id: 'bass', n: 'Biggest bass', by: 'lb', of: BASS }, { id: 'lbass', n: 'Longest bass', by: 'in', of: BASS }, { id: 'gill', n: 'Biggest bluegill', by: 'lb', of: ['bluegill'] }, { id: 'crap', n: 'Biggest crappie', by: 'lb', of: CRAP },
  { id: 'cat', n: 'Biggest catfish', by: 'lb', of: CATS }, { id: 'lcat', n: 'Longest catfish', by: 'in', of: CATS }, { id: 'carp', n: 'Biggest carp', by: 'lb', of: ['carp'] }, { id: 'sun', n: 'Biggest sunfish', by: 'lb', of: SUN }, { id: 'pan', n: 'Biggest panfish', by: 'lb', of: [...SUN, ...CRAP, 'perch'] },
  ...Race.COURSES.map(c => ({ id: c.id, n: 'Race: ' + c.n, by: 't' })), { id: 'trick', n: 'Bike tricks', by: 's' }, { id: 'golf', n: 'Golf, 9 holes', by: 'g' }, { id: 'xhb', n: 'Home run derby', by: 's' }, { id: 'xsw', n: 'Soccer wins', by: 's' }, { id: 'xpw', n: 'Pickleball wins', by: 's' }          // best times and scores, all time only. Kept with the fun awards, in x
];
// fun awards, all time. The most wins, or the least when low is set
const AWARDS = [
  { id: 'small', n: 'The Minnow Award', how: 'Smallest fish caught', low: 1, f: v => v.toFixed(2) + ' lb' }, { id: 'away', n: 'The One That Got Away', how: 'Biggest fish that escaped', f: v => v.toFixed(2) + ' lb' },
  { id: 'luck', n: 'Lucky Catch', how: 'Landed a fish too big for their gear', f: v => v.toFixed(1) + ' times too big' }, { id: 'tree', n: 'Tree Hugger', how: 'Most bait lost in trees', f: v => v + (v === 1 ? ' time' : ' times') }, { id: 'snap', n: 'Bird\'s Nest Award', how: 'Most snapped and snagged lines', f: v => v + (v === 1 ? ' line' : ' lines') },
  { id: 'stole', n: 'Bait Bandit', how: 'Most bait stolen by fish', f: v => v + (v === 1 ? ' time' : ' times') }, { id: 'trips', n: 'Hooked on Fishing', how: 'Most fishing sessions', f: v => v + (v === 1 ? ' session' : ' sessions') },
  { id: 'skunk', n: 'Skunked Award', how: 'Most sessions fishing with no catch', f: v => v + (v === 1 ? ' session' : ' sessions') }, { id: 'rookie', n: 'The Rookie Award', how: 'Most points by a player in their first week', f: v => v + ' points' },
  { id: 'cups', n: 'Tournament Champion', how: 'Most fishing tournaments won', f: v => v + (v === 1 ? ' trophy' : ' trophies') },
  { id: 'racew', n: 'Fastest on Two Wheels', how: 'Most races won against other riders', f: v => v + (v === 1 ? ' race' : ' races') },
  { id: 'ace', n: 'Hole-in-One Club', how: 'Most holes in one at golf', f: v => v + (v === 1 ? ' ace' : ' aces') },
  { id: 'team', n: 'Dream Team', how: 'Most giants landed with a friend', f: v => v + (v === 1 ? ' giant' : ' giants') }
];
const kinds = b => Object.keys(b.a.f).filter(k => k !== 'legend' && !FISH[k].season && !FISH[k].at && !FISH[k].night).length;
// c: what just happened. at: [so far, goal], shown until it's earned
const MEDALS = [
  { id: 'first', n: 'First Catch', how: 'Catch your first fish', c: '#c98d58', art: 'fish', at: b => [b.a.n, 1] },
  { id: 'five', n: 'Five-Fish Challenge', how: 'Catch 5 fish in one session', c: '#c98d58', art: '5', at: b => [b.o.n, 5] },
  { id: 'ten', n: 'Ten-Fish Challenge', how: 'Catch 10 fish in one session', c: '#c4c9d6', art: '10', at: b => [b.o.n, 10] },
  { id: 'slam', n: 'Grand Slam', how: 'Catch 3 kinds of fish in one session', c: '#c4c9d6', art: 'x3', at: b => [Object.keys(b.o.f).length, 3] },
  { id: 'super', n: 'Super Slam', how: 'Catch 5 kinds of fish in one session', c: '#ffd23e', art: 'x5', at: b => [Object.keys(b.o.f).length, 5] },
  { id: 'best', n: 'Personal Best', how: 'Beat your own record for a kind of fish', c: '#c4c9d6', art: 'up', if: (b, c) => c.best },
  { id: 'trophy', n: 'Trophy Hunter', how: 'Catch a fish at 90% or more of the biggest its kind gets', c: '#ffd23e', art: 'cup', if: (b, c) => c.k && c.lb >= FISH[c.k].lb[1] * .9 },
  { id: 'back', n: 'Comeback Kid', how: 'Catch a fish after losing 5 in a row', c: '#c98d58', art: 'star', if: (b, c) => c.dry >= 5 },
  { id: 'early', n: 'Early Bird', how: 'Catch a fish between 4 and 7 AM, Indiana time', c: '#ffd23e', art: 'sun', if: (b, c) => c.k && c.hour >= 4 && c.hour < 7 },
  { id: 'owl', n: 'Night Owl', how: 'Catch a fish after sunset in Indiana', c: '#8f7bff', art: 'moon', if: (b, c) => c.k && (c.hour < 4 || c.hour >= SUNSET[c.month - 1]) },
  { id: 'master', n: 'Species Master', how: 'Catch 10 kinds of fish', c: '#c4c9d6', art: '10', at: b => [kinds(b), 10] },
  { id: 'collect', n: 'Species Collector', how: 'Catch all 19 Indiana fish', c: '#ffd23e', art: '19', at: b => [kinds(b), COMPLETE] },
  { id: 'century', n: 'Century Club', how: 'Catch 100 fish', c: '#ffd23e', art: '100', at: b => [b.a.n, 100] },
  { id: 'champ', n: 'Champion', how: 'Win a fishing tournament', c: '#ffd23e', art: 'cup', at: b => [b.x.cups?.v || 0, 1] },
  { id: 'team', n: 'Team Player', how: 'Land a giant with a friend', c: '#4fd04a', art: 'fish', at: b => [b.x.team?.v || 0, 1] },
  { id: 'stunt', n: 'Trick Star', how: 'Score 20,000 in one run at the bike park', c: '#ffd23e', art: 'star', at: b => [b.x.trick?.v || 0, 20000] },
  { id: 'under', n: 'Under Par', how: 'Finish 9 holes of golf under par', c: '#4fd04a', art: 'flag', at: b => [+(b.x.golf?.v < Golf.PAR), 1] },
  { id: 'ace', n: 'Hole in One', how: 'Make a hole in one at golf', c: '#ffd23e', art: 'flag', at: b => [b.x.ace?.v || 0, 1] },
  { id: 'finder', n: 'Treasure Hunter', how: 'Find all 15 kinds of hidden things', c: '#ffd23e', art: '15', at: b => [(b.x.gar3?.v || 0).toString(2).replaceAll('0', '').length, 15] },
  { id: 'neighbor', n: 'Good Neighbor', how: 'Finish one neighbor\'s story', c: '#4fd04a', art: 'star', at: b => [b.x.hood?.v || 0, 1] },
  { id: 'friend', n: 'Friend to All', how: 'Finish all six neighbors\' stories', c: '#ffd23e', art: 'star', at: b => [b.x.hood?.v || 0, 6] },
  { id: 'night', n: 'Moonlight Angler', how: 'Catch all four of the fish that only bite at night', c: '#8f7bff', art: '4', at: b => [Object.keys(b.a.f).filter(k => FISH[k].night).length, 4] },
  { id: 'seasons', n: 'Fish for All Seasons', how: 'Catch the special fish of all four seasons', c: '#4fd04a', art: '4', at: b => [Object.keys(b.a.f).filter(k => FISH[k].season).length, 4] },
  { id: 'xwk', n: 'Seven in a Row', how: 'Finish all three daily challenges seven days in a row', c: '#4fd04a', art: '7', if: (b, c) => c.row >= 7 },
  { id: 'xst', n: 'Rising Star', how: 'Earn a star at level 40', c: '#ffd23e', art: 'star', at: b => [Math.min(1, Math.max(0, b.lv - 40)), 1] },
  { id: 'xhr', n: 'Slugger', how: 'Score 6 in one home run derby at Pioneer Park', c: '#ffd23e', art: 'star', at: b => [b.x.xhb?.v || 0, 6] },
  { id: 'xgb', n: 'Golden Boot', how: 'Win 5 games of soccer', c: '#4fd04a', art: 'cup', at: b => [b.x.xsw?.v || 0, 5] },
  { id: 'xkk', n: 'King of the Kitchen', how: 'Win 5 games of pickleball', c: '#ffd23e', art: 'cup', at: b => [b.x.xpw?.v || 0, 5] }
];
const SUNSET = [17.75, 18.4, 19.8, 20.3, 20.8, 21.25, 21.2, 20.7, 19.8, 19.1, 17.5, 17.3];      // by month, on the Indiana clock

// everyone's day starts at the same moment, midnight on the Indiana clock
const clock = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Indiana/Indianapolis', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' });
function when(t) {
  const q = {}; for (const p of clock.formatToParts(t)) q[p.type] = +p.value;
  const { year: y, month: m, day: d } = q, two = n => String(n).padStart(2, '0'), day = new Date(Date.UTC(y, m - 1, d)), mon = new Date(day - (day.getUTCDay() + 6) % 7 * 864e5);
  return { hour: q.hour + q.minute / 60, month: m, id: { a: 'all', y: '' + y, e: (m === 12 ? y + 1 : y) + '-' + ['winter', 'spring', 'summer', 'fall'][(m % 12) / 3 | 0], m: y + '-' + two(m), w: mon.toISOString().slice(0, 10), d: y + '-' + two(m) + '-' + two(d) } };
}
const block = i => ({ i, n: 0, w: 0, p: 0, c: 0, f: {} });
// starts a new block wherever the day, week or other period has moved on
function roll(b, now) { const { id } = when(now); for (const k in id) if (b[k]?.i !== id[k]) b[k] = block(id[k]); return b }

// a record from the database, checked before use because its owner's device wrote it. now: drop totals from periods that are over
function clean(r, now) {
  if (!r || typeof r !== 'object' || typeof r.n !== 'string' && !r.test) return null;                    // a player can be marked as a test before they have a record
  const num = (v, max = 1e9) => Number.isFinite(v) ? Math.min(max, Math.max(0, v)) : 0, only = (o, ok, f) => Object.fromEntries(Object.entries(o || {}).filter(([k]) => ok(k)).map(([k, v]) => [k, f(v, k)])), fish = k => Object.hasOwn(FISH, k);
  const b = { n: Names.show(r.n), av: String(r.av), lv: num(r.lv, 999) || 1, j: num(r.j, 1e15), up: num(r.up, 1e15), s: String(r.s || ''), dry: num(r.dry), v: fish(r.v) ? r.v : '' };
  if (r.test) b.test = true;
  for (const k of ['a', 'y', 'e', 'm', 'w', 'd', 'o']) { const q = r[k]; b[k] = q ? { i: String(q.i), n: num(q.n), w: num(q.w), p: num(q.p), c: num(q.c), ...(q.t ? { t: 1 } : {}), f: only(q.f, fish, (v, f) => v <= FISH[f].lb[1] + .005 ? num(v) : 0) } : block('') }
  b.x = only(r.x, k => k === 'wall' || k === 'trick' || PARK.includes(k) || k === 'golf' && r.x[k]?.v >= Golf.LEAST || /^(gar[1-4]|aq[0-4])$/.test(k) || AWARDS.some(a => a.id === k) || Race.COURSES.some(c => c.id === k && r.x[k]?.v >= c.least), (v, k) => ({ v: k === 'wall' ? Math.floor(num(v?.v, 6)) : k === 'trick' || k === 'golf' || PARK.includes(k) ? Math.floor(num(v?.v, 1e6)) : /^(ga|aq)/.test(k) ? Math.floor(num(v?.v, 2 ** 40)) : num(v?.v), ...(fish(v?.k) ? { k: v.k } : {}) }));
  b.g = only(r.g, k => MEDALS.some(m => m.id === k), v => num(v, 1e15)); b.b = only(r.b, k => BAITS.some(i => i.id === k), v => num(v));
  b.r = Object.values(r.r || {}).filter(c => c && fish(c.k)).slice(0, 6).map(c => ({ k: c.k, lb: num(c.lb, FISH[c.k].lb[1]), b: BAITS.some(i => i.id === c.b) ? c.b : 'bait0', t: num(c.t, 1e15) }));
  return roll(b, now);
}
// starts a session. log is the fish log in the player's save, which is never lost, so anything missing here is filled in from it
function join(old, p, sess, log, now) {
  const b = old || clean({ n: p.name, j: p.made || now }, now); Object.assign(b, { n: p.name, av: p.av, lv: p.lvl, s: sess, j: b.j || p.made || now });
  if (b.o.i !== sess) { if (b.o.c && !b.o.n) add(b, 'skunk'); b.o = block(sess) }
  let n = 0;
  for (const [k, r] of Object.entries(log)) {
    if (!Object.hasOwn(FISH, k)) continue; n += r.n;
    if (!Object.hasOwn(b.a.f, k)) { const ok = r.best <= FISH[k].lb[1]; b.a.f[k] = ok ? r.best : 0; b.a.w += ok ? r.best : 0; b.a.p += POINTS.kind }     // fish could be bigger once, and those would be records nobody can beat
  }
  if (n > b.a.n) { b.a.p += (n - b.a.n) * POINTS.fish; b.a.n = n }
  b.v = favorite(log);
  medals(b, {}, now); return b;
}
const favorite = o => Object.entries(o).sort((x, y) => (y[1].n ?? y[1]) - (x[1].n ?? x[1]))[0]?.[0] || '';
const add = (b, id, n = 1) => { b.x[id] = { v: (b.x[id]?.v || 0) + n } };
function medals(b, c, now) { const got = MEDALS.filter(m => !b.g[m.id] && (m.at ? m.at(b)[0] >= m.at(b)[1] : m.if(b, c))); for (const m of got) b.g[m.id] = now; return got }
const top = (q, of) => Math.max(0, ...Object.entries(q.f).filter(([k]) => !of || of.includes(k)).map(([, v]) => v));

// a cast. The first one of a session makes it count as a fishing session
function cast(b, now) { roll(b, now); if (!b.o.c++) { add(b, 'trips'); return true } }
// something was lost. why: snap, hook, line or bait when a fish got away, snag or tree when the line caught
function lose(b, why, f) {
  if (why === 'tree') return add(b, 'tree'); if (why === 'snag') return add(b, 'snap');
  b.dry++; if (why === 'snap') add(b, 'snap'); if (why === 'bait') add(b, 'stole');
  if (f && f.lb > (b.x.away?.v || 0)) b.x.away = { v: f.lb, k: f.k };
}
// a catch: { k, lb, bait, hold }. rest: everyone else's records. Returns the points it earned and any new achievements
function land(b, c, rest, log, now) {
  roll(b, now);
  const { hour, month } = when(now), all = b.a.f, was = Object.hasOwn(all, c.k) ? all[c.k] : null, best = was > 0 && c.lb > was, done = kinds(b), pts = [['Fish caught', POINTS.fish]], most = (k, of) => Math.max(0, ...rest.map(r => top(r[k], of)));
  if (was === null) pts.push(['New kind of fish', POINTS.kind]); if (best) pts.push(['Personal best', POINTS.best]);
  if (!b.d.t && c.lb > Math.max(top(b.d), most('d'))) { b.d.t = 1; pts.push(['Biggest fish of the day', POINTS.day]) }
  if (!b.m.t && c.lb > Math.max(top(b.m), most('m'))) { b.m.t = 1; pts.push(['Biggest fish of the month', POINTS.month]) }
  const held = most('a', [c.k]); if (held && c.lb > held && !(was >= held)) pts.push([FISH[c.k].name + ' record', POINTS.record]);
  for (const k of ['a', 'y', 'e', 'm', 'w', 'd', 'o']) { const q = b[k]; q.n++; q.w = Math.round((q.w + c.lb) * 100) / 100; q.f[c.k] = Math.max(q.f[c.k] || 0, c.lb) }
  if (done < COMPLETE && kinds(b) >= COMPLETE) pts.push(['Every Indiana fish', POINTS.all]);
  const sum = pts.reduce((a, p) => a + p[1], 0); for (const k of ['a', 'y', 'e', 'm', 'w', 'd', 'o']) b[k].p += sum;
  if (!b.x.small || c.lb < b.x.small.v) b.x.small = { v: c.lb, k: c.k };
  const luck = Math.round(c.lb / c.hold * 10) / 10; if (luck > 1 && luck > (b.x.luck?.v || 0)) b.x.luck = { v: luck, k: c.k };
  b.b[c.bait] = (b.b[c.bait] || 0) + 1; b.r = [{ k: c.k, lb: c.lb, b: c.bait, t: now }, ...b.r].slice(0, 6); b.v = favorite(log);
  const got = medals(b, { ...c, best, hour, month, dry: b.dry }, now); b.dry = 0;
  return { pts, sum, got };
}
// a run at the bike park. Only the best is kept. Returns the best before this one and new achievements
function trick(b, v, now) { const was = b.x.trick?.v || 0; if (v > was) b.x.trick = { v }; return { was, got: medals(b, {}, now) } }
// the best of a number that only goes up: home runs in one derby, or games won at Pioneer Park. Returns the best before this one and new achievements
function most(b, id, v, now) { const was = b.x[id]?.v || 0; if (v > was) b.x[id] = { v }; return { was, got: medals(b, {}, now) } }
// nine holes of golf in v strokes. The fewest strokes are kept. Returns the best before this one, or 0, and new achievements
function golf(b, v, now) { const was = b.x.golf?.v || 0; if (!was || v < was) b.x.golf = { v }; return { was, got: medals(b, {}, now) } }
const team = (b, now) => { add(b, 'team'); return medals(b, {}, now) };        // landed one with a friend. Returns new achievements
const check = (b, now, c = {}) => medals(b, c, now);           // anything new, now that the record has changed
const win = (b, now) => { add(b, 'cups'); return medals(b, {}, now) };         // won a tournament. Returns new achievements
// finished a race. Returns the best time before this one, or 0 for the first
function raced(b, id, v) { const was = b.x[id]?.v || 0; if (!was || v < was) b.x[id] = { v }; return was }
// the standings: [{ id, r, v, k }], best first. A player marked as test in the database isn't ranked, but still earns achievements and fun awards. That's Erick, who has everything and would win too easily
function rank(all, id, per) {
  const q = BOARDS.find(b => b.id === id), rows = [];
  for (const [uid, r] of Object.entries(all)) {
    if (r.test) continue;
    const b = r[per]; let v = 0, k = '';
    if (q.by === 't' || q.by === 's' || q.by === 'g') v = r.x[id]?.v || 0;
    else if (q.by === 'lb' || q.by === 'in') for (const [f, lb] of Object.entries(b.f)) { const s = lb > 0 && (!q.of || q.of.includes(f)) ? q.by === 'in' ? inches(f, lb) : lb : 0; if (s > v) { v = s; k = f } }
    else v = q.by === 'k' ? Object.keys(b.f).length : b[q.by];
    if (v > 0) rows.push({ id: uid, r, v, k });
  }
  return rows.sort((x, y) => (q.by === 't' || q.by === 'g' ? x.v - y.v : y.v - x.v) || x.r.j - y.r.j);
}
function holders(all, now) {
  return AWARDS.map(a => {
    let win = null;
    for (const [uid, r] of Object.entries(all)) { const s = a.id === 'rookie' ? now - r.j < 7 * 864e5 && r.a.p ? { v: r.a.p } : null : r.x[a.id]; if (s?.v && (!win || (a.low ? s.v < win.v : s.v > win.v))) win = { ...s, id: uid, r } }
    return { ...a, win };
  });
}
return { POINTS, PERIODS, BOARDS, AWARDS, MEDALS, COMPLETE, when, clean, join, cast, lose, land, win, team, trick, most, golf, check, add, raced, rank, holders, top, favorite, kinds };
})();
if (typeof module !== 'undefined') module.exports = Board;
