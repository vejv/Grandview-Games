// The bank of the lake and what's in the water. No drawing here, so it can be simulated and tuned on its own.
// Places along the bank are x, in the same units as the screen. d is how far out: 0 at the bank, 1 at the far side.
const Bank = {
  WIDE: 2200, SPEED: 150, SPOTS: [1000, 1090, 1180, 1270, 1360, 910],               // where riders step up: open water in front of them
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
  // Keegan's Cove: deep and clear, with drowned timber far out where the big ones are
  COVE: [
    { t: 'log', x: 200, d: .3, v: 1 }, { t: 'dead', x: 360, d: .7 }, { t: 'weeds', x: 520, d: .16 }, { t: 'log', x: 660, d: .58 }, { t: 'dead', x: 820, d: .84, v: 1 }, { t: 'weeds', x: 900, d: .2, v: 1 },
    { t: 'log', x: 1440, d: .74, v: 1 }, { t: 'dead', x: 1580, d: .5, v: 1 }, { t: 'weeds', x: 1700, d: .22 }, { t: 'log', x: 1850, d: .4 }, { t: 'dead', x: 2000, d: .78 }
  ],
  // Autumn Lake: wide and open, with sunken trees farther out
  AUTUMN: [
    { t: 'weeds', x: 210, d: .2 }, { t: 'log', x: 370, d: .44 }, { t: 'dead', x: 520, d: .72, v: 1 }, { t: 'log', x: 700, d: .26, v: 1 }, { t: 'willow', x: 850, d: .95 },
    { t: 'weeds', x: 1450, d: .18, v: 1 }, { t: 'dead', x: 1540, d: .8 }, { t: 'log', x: 1690, d: .5 }, { t: 'willow', x: 1830, d: .93, v: 1 }, { t: 'log', x: 1970, d: .3, v: 1 }, { t: 'dead', x: 2060, d: .6 }
  ],
  // Heritage Lake: stumps and weeds in the coves, open water past them
  HERITAGE: [
    { t: 'weeds', x: 190, d: .2, v: 1 }, { t: 'log', x: 340, d: .3 }, { t: 'dead', x: 480, d: .5 }, { t: 'willow', x: 630, d: .94, v: 1 }, { t: 'weeds', x: 780, d: .16 }, { t: 'log', x: 890, d: .66, v: 1 },
    { t: 'dead', x: 1470, d: .42, v: 1 }, { t: 'weeds', x: 1600, d: .24 }, { t: 'log', x: 1740, d: .54 }, { t: 'dead', x: 1880, d: .76 }, { t: 'log', x: 2030, d: .3, v: 1 }
  ],
  BOATAT: 1100, OPEN: [{ t: 'log', x: 830, d: .5 }, { t: 'dead', x: 1390, d: .74, v: 1 }],      // out in a boat: where it sits, and the little that floats out there
  // what's at this place, if anything. half(c): half the width of its picture there
  at(x, d, half) { return this.COVER.find(c => { const k = this.KINDS[c.t]; return Math.abs(x - c.x) < half(c) * 2 * k.r && d > c.d - k.near && d < c.d + k.far }) || null },
  // the chance that going into cover costs the bait. heat: how many of the last casts went in, less the ones that stayed clear.
  // The first time is rare, and doing it over and over soon isn't. slip: bait made to slide through
  risk(c, heat, slip) { const k = this.KINDS[c.t]; return Math.min(.6, k.risk + .09 * heat) * (slip ? .4 : 1) }
};
Bank.LAKES = [Bank.COVER, Bank.POND, Bank.COVE, Bank.AUTUMN, Bank.HERITAGE, [], []];          // the lake, the pond, the cove, Autumn Lake, Heritage Lake, and nothing at Pioneer Park or the roundabout. COVER is the one in use
if (typeof module !== 'undefined') module.exports = Bank;
