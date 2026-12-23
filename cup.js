// Fishing tournaments: anyone out riding can start one and the others can join. No drawing and no Firebase here.
// Everyone in one shares its start time, its kind and their score, and each device works out the same standings from those.
const Cup = (() => {
const WAIT = 20e3, LAST = 600e3, OPEN = 300e3, AFTER = 180e3;       // ms: before it starts, how long it runs, how late you can join, how long the result stays
const KINDS = [{ n: 'Biggest fish', how: 'One big one wins it' }, { n: 'Total weight', how: 'Every pound counts' }, { n: 'Most fish', how: 'Fair for every level' }];
const add = (k, s, lb) => k === 0 ? Math.max(s, lb) : k === 1 ? Math.round((s + lb) * 100) / 100 : s + 1;
const say = (k, s) => k === 2 ? s + ' fish' : s.toFixed(2) + ' lb';
const nth = n => n + (['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th');
// rows: [{ id, name, s }]. Best first, and equal scores share a place
const table = rows => rows.map(r => ({ ...r, place: 1 + rows.filter(q => q.s > r.s).length })).sort((a, b) => b.s - a.s || (a.id < b.id ? -1 : 1));
const running = (at, now) => now >= at && now < at + LAST, over = (at, now) => now >= at + LAST, open = (at, now) => now < at + OPEN;
const left = (at, now) => { const s = Math.max(0, Math.ceil(((now < at ? at : at + LAST) - now) / 1000)); return (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0') };
// as kept in the save, and as another player shares it. Anything odd is refused, because someone else's device wrote it
const keep = c => [c.at.toString(36), c.k, c.s].join(':');
function check(at, k, s, now) { return Number.isFinite(at) && at > now - LAST - AFTER && at < now + WAIT + 15e3 && [0, 1, 2].includes(k) && Number.isFinite(s) ? { at, k, s: Math.min(k === 1 ? 9999 : 999, Math.max(0, k === 2 ? Math.round(s) : s)) } : null }
const load = (t, now) => { const [a, k, s] = String(t || '').split(':'); return check(parseInt(a, 36), +k, +s, now) };
// a trophy needs someone to beat
const won = (rows, id) => rows.length > 1 && rows.some(r => r.id === id && r.s > 0 && r.place === 1);
return { WAIT, LAST, KINDS, add, say, nth, table, running, over, open, left, keep, load, check, won };
})();
if (typeof module !== 'undefined') module.exports = Cup;
