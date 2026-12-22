// The bank of the lake and what's in the water. No drawing here, so it can be simulated and tuned on its own.
// Places along the bank are x, in the same units as the screen. d is how far out: 0 at the bank, 1 at the far side.
const Bank = {
  WIDE: 2200, SPEED: 150, SPOTS: [1000, 1090, 1180, 1270],                 // where riders step up: open water in front of them
  // r: half as wide as its picture, as a share. near and far: how much nearer or farther than d still counts as in it
  KINDS: {
    log:    { n: 'log', r: .4, near: .07, far: .07, risk: .04 },
    weeds:  { n: 'weeds', r: .42, near: .08, far: .09, risk: .04 },
    dead:   { n: 'tree', r: .3, near: .05, far: .12, risk: .08, tree: 1 },    // it stands up, so a cast that lands behind it catches too
    willow: { n: 'tree', r: .42, near: .1, far: .2, risk: .08, tree: 1 }
  },
  COVER: [
    { t: 'weeds', x: 230, d: .18 }, { t: 'willow', x: 400, d: .95 }, { t: 'log', x: 560, d: .36 }, { t: 'dead', x: 760, d: .58 }, { t: 'weeds', x: 890, d: .22, v: 1 },
    { t: 'log', x: 1500, d: .28, v: 1 }, { t: 'dead', x: 1665, d: .62, v: 1 }, { t: 'weeds', x: 1840, d: .32 }, { t: 'willow', x: 1960, d: .94, v: 1 }, { t: 'log', x: 2090, d: .5 }
  ],
  // Nana's Pond: wilder, with more in the water. The middle is open here too, where riders step up
  POND: [
    { t: 'dead', x: 170, d: .4 }, { t: 'weeds', x: 330, d: .2, v: 1 }, { t: 'log', x: 480, d: .52, v: 1 }, { t: 'willow', x: 640, d: .93, v: 1 }, { t: 'weeds', x: 700, d: .3 }, { t: 'log', x: 880, d: .24 },
    { t: 'dead', x: 940, d: .78, v: 1 }, { t: 'weeds', x: 1480, d: .2 }, { t: 'log', x: 1560, d: .62 }, { t: 'willow', x: 1690, d: .95 }, { t: 'dead', x: 1760, d: .44, v: 1 }, { t: 'log', x: 1900, d: .3, v: 1 }, { t: 'weeds', x: 2040, d: .24, v: 1 }
  ],
  // what's at this place, if anything. half(c): half the width of its picture there
  at(x, d, half) { return this.COVER.find(c => { const k = this.KINDS[c.t]; return Math.abs(x - c.x) < half(c) * 2 * k.r && d > c.d - k.near && d < c.d + k.far }) || null },
  // the chance that going into cover costs the bait. heat: how many of the last casts went in, less the ones that stayed clear.
  // The first time is rare, and doing it over and over soon isn't. slip: bait made to slide through
  risk(c, heat, slip) { const k = this.KINDS[c.t]; return Math.min(.6, k.risk + .09 * heat) * (slip ? .4 : 1) }
};
Bank.LAKES = [Bank.COVER, Bank.POND];          // the lake, then the pond. COVER is the one in use
if (typeof module !== 'undefined') module.exports = Bank;
