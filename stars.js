// What's left to win once the levels run out, and at the levels that open nothing new. Change numbers here. No drawing, so it can be tested by itself.
// At the last level XP keeps counting, and every XP of it is a star. The save keeps the XP toward the next one in xp, as always, and the stars in equip.xr.
// Prizes are pieces of clothing (wardrobe.js) and bike colors (looks.js) that can't be bought: gift is the level that brings one, star how many stars it takes. Everything a player should have by now is handed over when they sign in too, so a new prize also reaches those who are past it.
const Stars = (() => {
const XP = 15000, MOST = 900;                            // about an hour of steady play at the last level
const coins = n => n <= 10 ? 500 : 1000;                 // for the star itself. The clothes stop at 10, so later ones pay more
const read = equip => { const n = Math.floor(+equip.xr || 0); return n > 0 ? Math.min(MOST, n) : 0 };
const prizes = () => [...TOPS, ...PANTS, ...SHOES, ...PAINTS].filter(i => i.gift || i.star);
// adds n XP to a player at the last level. Returns the stars it brought and their coins
function gain(p, n) { p.xp += n; let got = 0, pay = 0; for (; p.xp >= XP; got++) { p.xp -= XP; const s = read(p.equip); if (s < MOST) p.equip.xr = String(s + 1); pay += coins(s + 1) } p.coins = Math.min(1e7, p.coins + pay); return { got, pay } }
// hands over whatever a player has won and doesn't have yet. Returns those
function claim(p) { const s = read(p.equip), l = prizes().filter(i => (i.gift ? p.lvl >= i.gift : p.lvl >= TOP && s >= i.star) && !p.owned.includes(i.id)); p.owned.push(...l.map(i => i.id)); return l }
// the next prize ahead of a player, or nothing
const next = p => { const s = read(p.equip); return prizes().filter(i => !p.owned.includes(i.id)).sort((a, b) => (a.gift || 100 + a.star) - (b.gift || 100 + b.star)).find(i => i.star ? i.star > s || p.lvl < TOP : i.gift > p.lvl) };
const count = n => n + (n === 1 ? ' star' : ' stars'), needs = i => i.gift ? 'Level ' + i.gift : count(i.star);
// others hear the level and the stars as one number: 43 is level 40 with 3 stars
const whole = p => p.lvl >= TOP ? TOP + read(p.equip) : p.lvl, of = v => Math.max(0, v - TOP), say = v => v > TOP ? `Level ${TOP}, ${count(v - TOP)}` : 'Level ' + v;
return { XP, coins, read, prizes, gain, claim, next, count, needs, whole, of, say };
})();
if (typeof module !== 'undefined') module.exports = Stars;
