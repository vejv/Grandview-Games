// What playing pays, besides fish: bike races, the bike park, basketball, darts, golf, pool and the games at Pioneer Park. Change numbers here. No drawing, so it can be tested by itself.
// Everything is counted in shares, and one share is about what a minute of fishing brings in at the player's level.
// The first FULL games of each kind every day pay in full, and the rest pay AFTER of that until midnight, so nobody gets rich by repeating the quickest one.
// Saved as equip.xa: the day, then how many of each kind were played, one digit each in the order of KINDS. Add new kinds at the end.
const Earn = (() => {
const KINDS = ['race', 'tricks', 'court', 'darts', 'golf', 'pool', 'derby', 'soccer', 'pickle'], FULL = 5, AFTER = .25;
const coins = lvl => Math.round(10 + 3 * lvl + .025 * lvl * lvl), xp = lvl => 30 + 7 * lvl;            // one share
const BEAT = [1.5, 2.5, 4], FRIENDS = 3, LOST = 1;                      // a won game against an easy, medium or hard computer, one with friends in it, and a lost one
const versus = (won, friends, level) => !won ? LOST : friends ? FRIENDS : BEAT[level] ?? BEAT[0];
// how many shares a finished game is worth
const race = () => 1, RACEWIN = .5;                                     // RACEWIN: on top, for beating other riders. Coins only
const tricks = score => score >= 20000 ? 1.5 : score >= 5000 ? 1 : score > 0 ? .5 : 0;
const court = (won, friends, level, scored = true) => won || scored ? versus(won, friends, level) : 0;      // standing around until the other side wins pays nothing
const darts = (won, friends, level, long) => versus(won, friends, level) * (long ? 1.5 : 1);                // long: 501 and Cricket
const pool = (won, friends, level) => versus(won, friends, level) * 1.5;
const soccer = (won, friends, level) => versus(won, friends, level), pickle = soccer;                       // two or three minutes, like basketball
const derby = (won, friends, level, scored = true) => (won || scored ? versus(won, friends, level) : 0) * .75;      // ten pitches are over sooner. Never hitting one out pays nothing
const golf = (strokes, par) => strokes <= par ? 5 : 4;                  // on top of the coins from the course
const played = (s, day) => { const [d, n = ''] = String(s || '').split(':'); return KINDS.map((_, i) => d === day && +n[i] || 0) };
// a game of this kind is over. Returns the coins, the XP, how much of the full pay it was, and what to save
function pay(s, day, kind, shares, lvl) {
  const i = KINDS.indexOf(kind), l = played(s, day), k = l[i] < FULL ? 1 : AFTER; if (!(shares > 0) || i < 0) return { coins: 0, xp: 0, k, last: false, s };
  l[i] = Math.min(9, l[i] + 1); return { coins: Math.max(1, Math.round(coins(lvl) * shares * k)), xp: Math.max(1, Math.round(xp(lvl) * shares * k)), k, last: l[i] === FULL, s: day + ':' + l.join('') };
}
// ---------- time spent playing ----------
// Every full minute of really playing brings XP too, on top of what a catch or a finished game pays. It's how the tables and slot machines at Coco's pay XP at all, so a minute there
// is worth more than one in a game that pays at the end. Never coins. IDLE: seconds without pressing anything before it stops counting. TABLEREST: seconds between two bets that still count.
// The first HOURS of a day pay in full, and the rest pay AFTER of that until midnight. Saved as equip.xm: the day, then the minutes so far.
const TABLE = .25, PLAY = .1, IDLE = 45, TABLEREST = 12, HOURS = 3;
const minutes = (s, day) => { const [d, n] = String(s || '').split(':'); return d === day ? Math.max(0, Math.min(1440, Math.floor(+n) || 0)) : 0 };
// one more minute. shares: TABLE, PLAY, or something between when it was a bit of both
function minute(s, day, shares, lvl) { const n = minutes(s, day) + 1, k = n <= HOURS * 60 ? 1 : AFTER; return { xp: Math.max(1, Math.round(xp(lvl) * shares * k)), k, last: n === HOURS * 60, s: day + ':' + Math.min(1440, n) } }
return { TABLE, PLAY, IDLE, TABLEREST, HOURS, minutes, minute, KINDS, FULL, AFTER, BEAT, FRIENDS, LOST, RACEWIN, coins, xp, race, tricks, court, darts, golf, pool, derby, soccer, pickle, played, pay };
})();
if (typeof module !== 'undefined') module.exports = Earn;
