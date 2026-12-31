// The fish, bait, lures and tackle boxes. Change numbers here; nothing else needs to know.

// lvl: level needed to hook it. rare: how common (10 very common, 5 common, 2 less common). len: inches. lb: weight range. coin: what a middling one is worth
// str: how wildly it fights. deep: how far out it lives, 0 the dock to 1 the far bank. bait: what it takes, live bait first
window.FISH = {
  bluegill:   { name: 'Bluegill',          lvl: 1, rare: 10, len: [5, 9],   lb: [.1, .5],  coin: 3, str: .45, deep: .1,  bait: 'bait0 crawler cricket waxworm jig bait1' },
  bass:       { name: 'Largemouth Bass',   lvl: 2, rare: 10, len: [10, 18], lb: [.5, 3],   coin: 10, str: 1.05, deep: .5, bait: 'crawler minnow leech shiner pworm bait2 sbait frog' },
  greensun:   { name: 'Green Sunfish',     lvl: 1, rare: 10, len: [4, 8],   lb: [.1, .4],  coin: 3, str: .4,  deep: .1,  bait: 'bait0 cricket waxworm jig bait1' },
  catfish:    { name: 'Channel Catfish',   lvl: 3, rare: 10, len: [12, 24], lb: [1, 6],    coin: 11,  str: 1.3, deep: .6,  bait: 'crawler liver bait3' },
  crappie:    { name: 'Black Crappie',     lvl: 2, rare: 10, len: [8, 12],  lb: [.25, 1],  coin: 6, str: .6,  deep: .35, bait: 'minnow waxworm jig tube' },
  redear:     { name: 'Redear Sunfish',    lvl: 1, rare: 10, len: [6, 10],  lb: [.2, .8],  coin: 4, str: .5,  deep: .2,  bait: 'bait0 crawler cricket jig' },
  carp:       { name: 'Common Carp',       lvl: 4, rare: 10, len: [15, 30], lb: [2, 12],   coin: 12,  str: 1.5, deep: .6, bait: 'corn bait0 boilie' },
  yellowbull: { name: 'Yellow Bullhead',   lvl: 3, rare: 5,  len: [8, 12],  lb: [.25, 1],  coin: 10, str: .7,  deep: .35, bait: 'crawler liver scent' },
  brownbull:  { name: 'Brown Bullhead',    lvl: 3, rare: 5,  len: [8, 14],  lb: [.25, 1.5], coin: 10, str: .75, deep: .4, bait: 'crawler bait0 liver scent' },
  pumpkin:    { name: 'Pumpkinseed',       lvl: 1, rare: 5,  len: [4, 7],   lb: [.1, .3],  coin: 6, str: .5,  deep: .15, bait: 'bait0 cricket waxworm jig' },
  whitecrap:  { name: 'White Crappie',     lvl: 2, rare: 5,  len: [8, 12],  lb: [.25, 1],  coin: 8, str: .6,  deep: .4,  bait: 'minnow waxworm tube jig' },
  perch:      { name: 'Yellow Perch',      lvl: 2, rare: 5,  len: [6, 12],  lb: [.1, .75], coin: 8, str: .6,  deep: .45, bait: 'minnow crawler waxworm jig bait1' },
  drum:       { name: 'Freshwater Drum',   lvl: 5, rare: 2,  len: [10, 20], lb: [.5, 4],   coin: 22, str: 1.2, deep: .6,  bait: 'crawler minnow craw bait2 jig' },
  warmouth:   { name: 'Warmouth',          lvl: 3, rare: 2,  len: [5, 9],   lb: [.1, .5],  coin: 15, str: .6,  deep: .2,  bait: 'bait0 cricket minnow jig bait1' },
  hybrid:     { name: 'Hybrid Sunfish',    lvl: 3, rare: 2,  len: [5, 9],   lb: [.1, .5],  coin: 15, str: .65, deep: .2,  bait: 'bait0 cricket jig' },
  walleye:    { name: 'Walleye',           lvl: 6, rare: 2,  len: [14, 24], lb: [1, 5],    coin: 36, str: 1.3, deep: .75, bait: 'minnow crawler leech bait2 swim jig' },
  pike:       { name: 'Northern Pike',     lvl: 7, rare: 2,  len: [18, 30], lb: [1, 8],    coin: 45, str: 1.75, deep: .75, bait: 'shiner spoon sbait swim' },
  smallmouth: { name: 'Smallmouth Bass',   lvl: 5, rare: 2,  len: [10, 18], lb: [.5, 3],   coin: 30, str: 1.45, deep: .6, bait: 'minnow craw crawler tube clawbait jerk' },
  whitebass:  { name: 'White Bass',        lvl: 4, rare: 2,  len: [10, 15], lb: [.5, 2],   coin: 20, str: 1.1, deep: .65, bait: 'minnow crawler spoon bait1 jig' },
  // not on the Indiana list: the lake's own legend. Its two lures are set under takes, below
  legend:     { name: 'Old Grandview',     lvl: 10, rare: .1, len: [30, 38], lb: [12, 24], coin: 2500, str: 2.05, deep: .85, bait: '' },
  // one for each season, in every lake and on any bait, but only in those months. Keep these last: saves count on the order
  frost:      { name: 'Frost Pike',        lvl: 1, rare: 1, len: [12, 20], lb: [.5, 2], coin: 30, str: .8, deep: .5, bait: '', season: 'winter' },
  blossom:    { name: 'Blossom Crappie',   lvl: 1, rare: 1, len: [9, 15],  lb: [.5, 2], coin: 30, str: .8, deep: .5, bait: '', season: 'spring' },
  firefly:    { name: 'Firefly Bass',      lvl: 1, rare: 1, len: [10, 17], lb: [.5, 2], coin: 30, str: .8, deep: .5, bait: '', season: 'summer' },
  harvest:    { name: 'Harvest Walleye',   lvl: 1, rare: 1, len: [12, 19], lb: [.5, 2], coin: 30, str: .8, deep: .5, bait: '', season: 'fall' },
  // only in Autumn Lake. at: which place, see PLACES in game.js. boat: only out in the deep water, where it takes a boat. They don't count toward the Indiana list. New fish go after these
  gar:        { name: 'Longnose Gar',      lvl: 18, had: 15, rare: 1, len: [26, 48], lb: [4, 14],  coin: 82,  str: 1.6,  deep: .55, bait: 'minnow shiner spoon sbait', at: 3 },
  striper:    { name: 'Striped Bass',      lvl: 20, had: 18, rare: 1, len: [24, 38], lb: [6, 20],  coin: 105,  str: 1.7,  deep: .7,  bait: 'shiner minnow swim spoon jerk bait2', at: 3 },
  flathead:   { name: 'Flathead Catfish',  lvl: 23, had: 21, rare: 1.4, len: [26, 45], lb: [10, 35], coin: 125, str: 1.6,  deep: .6,  bait: 'shiner liver crawler craw', at: 3, boat: 1 },
  bluecat:    { name: 'Blue Catfish',      lvl: 27, had: 26, rare: 1.2, len: [30, 50], lb: [15, 50], coin: 150, str: 1.7,  deep: .7,  bait: 'liver bait3 shiner', at: 3, boat: 1 },
  muskie:     { name: 'Muskellunge',       lvl: 32, had: 31, rare: 1, len: [34, 54], lb: [12, 40], coin: 185, str: 2,    deep: .75, bait: 'shiner swim jerk sbait frog', at: 3, boat: 1 },
  king:       { name: 'The Autumn King',   lvl: 36, rare: .1, len: [48, 60], lb: [35, 60], coin: 1800, str: 2.1, deep: .85, bait: '', at: 3, boat: 1 },
  // only after dark, in every lake. lamp: it only comes to the light of a lantern. They don't count toward the Indiana list either. New fish go after these
  madtom:     { name: 'Tadpole Madtom',    lvl: 1,  rare: 2,  len: [2, 5],   lb: [.05, .25], coin: 12, str: .45, deep: .15, bait: 'bait0 crawler waxworm liver', night: 1 },
  eel:        { name: 'American Eel',      lvl: 5,  rare: 2,  len: [18, 36], lb: [.5, 4],  coin: 36,  str: 1.35, deep: .4, bait: 'crawler liver minnow bait3', night: 1 },
  burbot:     { name: 'Burbot',            lvl: 9,  rare: 2,  len: [15, 30], lb: [1, 7],   coin: 58,  str: 1.3, deep: .7,  bait: 'minnow crawler liver shiner jig spoon', night: 1 },
  moon:       { name: 'Moonlight Bass',    lvl: 12, rare: .9, len: [13, 24], lb: [1.5, 7], coin: 115, str: 1.55, deep: .55, bait: 'crawler minnow leech shiner pworm frog swim bait2', night: 1, lamp: 1 },
  // only in Heritage Lake. New fish go after these
  x1:         { name: 'Bowfin',            lvl: 13, rare: 2, len: [18, 30], lb: [2, 9],     coin: 52,  str: 1.5,  deep: .35, bait: 'minnow crawler craw frog sbait', at: 4 },
  x2:         { name: 'Sauger',            lvl: 14, had: 13, rare: 2, len: [12, 20], lb: [.75, 4],   coin: 46,  str: 1.15, deep: .6,  bait: 'minnow leech crawler jig bait2 jerk', at: 4 },
  x3:         { name: 'Lake Whitefish',    lvl: 15, had: 13, rare: 1.6, len: [15, 26], lb: [1.5, 6], coin: 58,  str: 1.1,  deep: .55, bait: 'waxworm minnow jig spoon', at: 4, boat: 1 },
  x4:         { name: 'Lake Trout',        lvl: 17, had: 15, rare: 1.4, len: [18, 38], lb: [3, 18],  coin: 78,  str: 1.55, deep: .75, bait: 'minnow shiner spoon tube swim', at: 4, boat: 1 },
  x6:         { name: 'Chinook Salmon',    lvl: 21, had: 19, rare: 1.2, len: [24, 40], lb: [6, 25],  coin: 100, str: 1.85, deep: .65, bait: 'shiner spoon jerk bait2', at: 4, boat: 1 },
  x5:         { name: 'Paddlefish',        lvl: 25, had: 23, rare: 1.2, len: [30, 55], lb: [12, 45], coin: 125, str: 1.5,  deep: .7,  bait: 'crawler jig spoon', at: 4, boat: 1 },
  x7:         { name: 'Lake Sturgeon',     lvl: 30, had: 28, rare: 1, len: [38, 66], lb: [18, 55],   coin: 185, str: 1.75, deep: .8,  bait: 'crawler craw liver bait3', at: 4, boat: 1 },
  x8:         { name: 'The Heritage Queen', lvl: 34, rare: .1, len: [56, 70], lb: [38, 60], coin: 1800, str: 2.1, deep: .85, bait: '', at: 4, boat: 1 }
};
// how many times as often the night fish come, without a lantern and with one
const AFTERDARK = [1.6, 5];
// how far out decides the size: small ones stay by the bank, big ones keep to deep water. big: what the lure adds, never past the biggest. d: 0 the bank to 1 the far side. Returns 0 to 1, small to big for its kind
const sizeAt = (d, more = 0, big = 1) => 1 - (1 - Math.min(1, Math.max(0, .02 + .42 * d + Math.random() ** 1.9 * (.28 + .26 * d) + more))) ** big;
// how likely a kind is to be where the line is
const around = (f, d) => Math.max(.04, 1 - Math.abs(d - f.deep) * 1.35);
// some waters hold more of the less common fish: times is how many times as many
const rarer = (f, times) => f.rare <= 2 ? times : 1;
// and some hold bigger fish. q: the smallest size common fish get there. The less common ones run a little bigger too
const bigger = (f, size, q = 0) => { const lo = f.rare > 2 ? q : q * .3; return lo + (1 - lo) * size };
// how each kind fights, see fight.js. jump, dash, dive. leap: jumps and dashes. bore: long steady pulls that wear you down. The rest only swim side to side
const WAYS = Object.fromEntries(Object.entries({ jump: 'bass smallmouth whitebass moon firefly', dash: 'pike frost gar walleye harvest x1 x2 x4', leap: 'muskie striper x6', dive: 'catfish yellowbull brownbull flathead bluecat burbot eel madtom x7', bore: 'carp drum x3 x5' }).flatMap(([w, l]) => l.split(' ').map(k => [k, w])));
// a big fish takes longer to land, so it pays that much more, in coins and in XP. The legends' own prices already say so
const effort = (k, lb) => FISH[k].rare < 1 && !FISH[k].night ? 1 : Math.max(1, (12 + 4 + 3.7 * lb ** .5) / 20);
// what a fish brings at the Market: its kind sets the price, its size within that kind moves it from .6 to 1.5 times, and a trophy gets a quarter more on top
const worth = ({ k, lb }) => { const f = FISH[k], q = Math.min(1, Math.max(0, (lb - f.lb[0]) / (f.lb[1] - f.lb[0]))); return Math.max(1, Math.round(f.coin * (.6 + .9 * q) * (q >= .9 ? 1.25 : 1) * effort(k, lb))) };
// XP to go from level l to the next: quick at first, then every level takes a good deal longer than the one before. TOP is the last level
const TOP = 40, NEED = [40, 100, 260, 580, 1200, 2000, 2800, 3700, 4600], need = l => NEED[l - 1] || 5500 + 330 * (l - 10);
// has a player's level opened it? was: the level it opened at when there were only 10. since: the level they had reached by then, 0 for newer players. What was open to them stays open
// had and then: the same for the rebalance of 2026-12-31. Fish, places and errands use it too. When something moves to a higher level again, players past its old level need a new pair like this one
const opened = (it, lvl, since = 0, then = 0) => lvl >= it.lvl || (it.was || it.had || it.lvl) <= since || (it.had || it.lvl) <= then;
// the three fish of legend never swim with the others. One in this many casts, one comes by, and it leaves again if it isn't hooked on that cast
const MYTHS = { legend: { bait4: 150, bait2: 600 }, king: { bait4: 75, swim: 300 }, x8: { bait4: 75, spoon: 300 } };
const SEASONAL = .04;                                   // how many of the fish that turn up are the season's own
const ONLY = { 3: 'Autumn Lake', 4: 'Heritage Lake' };          // the lakes that have fish of their own
const COMMON = f => f.season ? f.season[0].toUpperCase() + f.season.slice(1) + ' only' : f.night ? 'Only at night' + (f.lamp ? ', by the light of a lantern' : '') : f.at ? (f.rare < 1 ? 'Legendary. ' : '') + 'Only in ' + ONLY[f.at] + (f.boat ? ', out in deep water' : '') : f.rare >= 10 ? 'Very common' : f.rare >= 5 ? 'Common' : f.rare >= 2 ? 'Less common' : 'Legendary';
// how long a fish of that weight is
const inches = (k, lb) => { const f = FISH[k], q = Math.max(0, (lb - f.lb[0]) / (f.lb[1] - f.lb[0])); return Math.round((f.len[0] + (f.len[1] - f.len[0]) * q ** .6) * 2) / 2 };

// lure: what the screen calls it, and it's cast and reeled in. Without one it sits under a bobber
// spd: how soon fish go for it. hook: how well it holds. big: over 1, bigger fish go for it (1.5 turns a middling fish into one two thirds of the way up its range). Lures have it and live bait doesn't. takes: extra fish beyond what the fish table says
const BAITS = [
  { id: 'bait0',    name: 'Red Worms',        cost: 0,    lvl: 1, spd: 1,    hook: 0,   about: 'Your basic bait. Always free here.' },
  { id: 'crawler',  name: 'Nightcrawlers',    cost: 15,   lvl: 1, spd: 1.1,  hook: .05, about: 'Big worms that nearly everything eats.' },
  { id: 'cricket',  name: 'Crickets',         cost: 15,   lvl: 1, spd: 1.5,  hook: .05, about: 'Sunfish can\'t leave them alone.' },
  { id: 'waxworm',  name: 'Waxworms',         cost: 20,   lvl: 2, spd: 1.4, hook: .1,  about: 'Small and soft, for sunfish, crappie and perch.' },
  { id: 'minnow',   name: 'Minnows',          cost: 30,   lvl: 2, spd: 1.2,  hook: .1,  about: 'Crappie, perch, and anything with teeth.' },
  { id: 'liver',    name: 'Liver and Cut Bait', cost: 40,   lvl: 3, spd: 1.2,  hook: .1,  about: 'The smell brings catfish and bullheads.' },
  { id: 'corn',     name: 'Sweet Corn',       cost: 45,   lvl: 4, spd: 1.2,  hook: .15, about: 'Carp love it. Dough balls are in here too.' },
  { id: 'leech',    name: 'Leeches',          cost: 60,   lvl: 6, was: 4, spd: 1.25, hook: .2,  about: 'Wriggly, for bass and walleye.' },
  { id: 'craw',     name: 'Crayfish',         cost: 80,   lvl: 9, was: 5, spd: 1.2,  hook: .2,  about: 'What smallmouth and drum eat all day.' },
  { id: 'bait3',    name: 'Stink Bait',       cost: 75,   lvl: 7, was: 4, spd: 1.4,  hook: .3,  about: 'Catfish dough. It smells awful, and it works.' },
  { id: 'boilie',   name: 'Corn Boilies',     cost: 70,   lvl: 8, was: 5, spd: 1.4,  hook: .3,  about: 'Corn-flavored balls made for carp.' },
  { id: 'shiner',   name: 'Large Shiners',    cost: 170,  lvl: 19, was: 7, spd: 1.2,  hook: .3,  about: 'A big meal for a pike or a big bass.' },

  { id: 'jig',      name: 'Tiny Jig and Grub', cost: 25,   lvl: 1, spd: 1.15,    hook: .1, big: 1.3,  lure: 'jig', about: 'A little of everything goes for it.' },
  { id: 'bait1',    name: 'Inline Spinner',   cost: 35,   lvl: 2, was: 2, spd: 1.25, hook: .15, big: 1.5, lure: 'spinner', about: 'Its flash draws sunfish, perch and white bass.' },
  { id: 'scent',    name: 'Scented Soft Bait', cost: 40,   lvl: 3, was: 3, spd: 1.25,  hook: .15, big: 1.4, lure: 'soft bait', about: 'A smelly soft plastic for bullheads.' },
  { id: 'tube',     name: 'Tube Jig',         cost: 50,   lvl: 5, was: 3, spd: 1.1,  hook: .2, big: 1.25,  lure: 'tube jig', about: 'For both kinds of crappie, and smallmouth.' },
  { id: 'pworm',    name: 'Plastic Worm',     cost: 60,   lvl: 6, was: 3, spd: 1.15, hook: .2, big: 1.5,  lure: 'plastic worm', slip: 1, about: 'The classic largemouth lure. It rarely snags.' },
  { id: 'sbait',    name: 'Spinnerbait',      cost: 80,   lvl: 8, had: 7, was: 4, spd: 1.2,  hook: .25, big: 1.3, lure: 'spinnerbait', about: 'Flash and a skirt, for largemouth and pike.' },
  { id: 'bait2',    name: 'Crankbait',        cost: 120,  lvl: 11, was: 4, spd: 1.2,  hook: .3, big: 1.35,  lure: 'crankbait', takes: { legend: .08 }, about: 'Dives and wobbles like a hurt minnow.' },
  { id: 'spoon',    name: 'Spoon',            cost: 140,  lvl: 14, was: 5, spd: 1.2,  hook: .25, big: 1.35, lure: 'spoon', takes: { x8: .1 }, about: 'Flutters and flashes for pike and white bass.' },
  { id: 'frog',     name: 'Topwater Frog',    cost: 180,  lvl: 17, was: 5, spd: 1.35, hook: .3, big: 1.4,  lure: 'frog', top: 1, slip: 1, about: 'Hops over weeds, so it rarely snags. Largemouth blow up on it.' },
  { id: 'clawbait', name: 'Crawfish Lure',    cost: 90,  lvl: 10, was: 5, spd: 1.3,  hook: .3, big: 1.35,  lure: 'crawfish lure', about: 'A fake crayfish for smallmouth.' },
  { id: 'jerk',     name: 'Jerkbait',         cost: 160,  lvl: 16, was: 6, spd: 1.4,  hook: .35, big: 1.4, lure: 'jerkbait', about: 'Darts side to side. Smallmouth chase it down.' },
  { id: 'swim',     name: 'Swimbait',         cost: 240,  lvl: 23, was: 7, spd: 1.35, hook: .4, big: 1.45,  lure: 'swimbait', takes: { king: .1 }, about: 'Swims like a real fish, for walleye and pike.' },
  { id: 'bait4',    name: 'Golden Lure',      cost: 1500,  lvl: 30, was: 9, spd: 1.45, hook: .5, slip: 1,  lure: 'golden lure', big: 1.6, takes: { bass: 8, smallmouth: 3, walleye: 3, pike: 3, muskie: 3, striper: 3, x4: 3, x6: 3, legend: 1.2, king: 1.2, x8: 1.2 }, about: 'They say Old Grandview, the Autumn King and the Heritage Queen only look at gold. It rarely snags.' }
];
for (const b of BAITS) b.big ??= 1, b.takes = { ...Object.fromEntries(Object.entries(FISH).filter(([, f]) => f.bait.split(' ').includes(b.id)).map(([k, f]) => [k, f.rare])), ...b.takes };

// holds: how many kinds of bait and lures go to the lake with you. The rest wait at the Market
const BOXES = [
  { id: 'box0', name: 'Basic Tackle Box', cost: 0,    lvl: 1, holds: 3,  w: 62, about: 'One small tray. Everyone starts with it.' },
  { id: 'box1', name: 'Two-Tray Box',     cost: 180,  lvl: 3, was: 2, holds: 6,  w: 70, hue: 190, about: 'Room for live bait and a few lures.' },
  { id: 'box2', name: 'Angler\'s Box',    cost: 2000,  lvl: 11, was: 5, holds: 10, w: 78, hue: 95, about: 'Fold-out trays for a bigger collection.' },
  { id: 'box3', name: 'Pro Tackle Station', cost: 10000, lvl: 25, was: 8, holds: 16, w: 88, hue: 265, about: 'The most anyone carries.' }
];

// small pictures, one letter a pixel; game.js adds the dark outline
const INK = { r: '#d9826b', R: '#a8503f', p: '#ffb8a0', w: '#ffffff', c: '#fff3d6', y: '#ffd23e', Y: '#d79a1c', g: '#5fc24e', G: '#2f7d34', b: '#6fb4ff', B: '#2f63b8', s: '#dfe5f0', S: '#97a1b5', n: '#a5673a', N: '#6d4020', k: '#141224', d: '#e03a3a', D: '#8e1420', o: '#ff9a3c', v: '#b07cf0', V: '#6d3fb0', m: '#7a6a2c', t: '#58564a' };
const PIX = {
  lantern: ['....SSSS....', '...S....S...', '..S......S..', '..S......S..', '...dddddd...', '..dDDDDDDd..', '...cyyyyc...', '...cywwyc...', '...cywwyc...', '...cyyyyc...', '...cyooyc...', '..dDDDDDDd..', '.ddddddddddd'],
  bait0: ['.rr...rr..', 'r..r.r..r.', 'R..R.R..Rp', '....r.....'],
  crawler: ['..nn....nnn.', '.n..n..n...n', 'n...nppn...N', 'N....nn.....'],
  cricket: ['.......t..t', '..ttttt..t.', 'nnNNNNnntt.', '.nnnnnnkn..', '..n.n..n...', '.n..n...n..'],
  waxworm: ['.ccc...ccc', 'cwcwc.cwcwc', 'ccccc.ccccn', '....ccc....', '...cwcwn...'],
  minnow: ['s....sss...', 'ssssSSSSSs.', '.sswwwwwwks', 'ss..wwww...', 's..........'],
  liver: ['..DDDD.....', '.DdddDDD...', 'DddDdddDD..', 'DddddDdddD.', '.DDDDDDDD..'],
  corn: ['.yy..yy.', 'yywyyywy', 'yyYyyyYy', '.yyyyyy.', '.ywyywy.', '..YYYY..'],
  leech: ['...tttt....', '..tkkkktt..', 'ttkkkkkkktt', '.tttkktt..t', '....tt.....'],
  craw: ['dd.......', 'd.dd.....o', 'dd..ddddoo', '..dddDdDdd', 'dd..ddddoo', 'd.dd.....o', 'dd.......'],
  bait3: ['..mmmm..', '.mmyymm.', 'mmymmmmm', 'mmmmmymm', '.mmmmmm.', '..tttt..'],
  boilie: ['.oo..oo.', 'owooowoo', 'ooYooooY', '.oo.oo..', '...owoo.', '....oY..'],
  shiner: ['s......sssss...', 'ss..sBBBBBBBss.', '.sssSSSSSSSSSks', 'ss..swwwwwwwss.', 's......sww.....'],
  jig: ['.........S.', 'g..gg..yy.S', '.gggggyykyS', 'g..gg..yy..', '........S..', '......SS...'],
  scent: ['..........S.', 'v.vvvvvvv.S.', '.vVvvVvvkvS.', 'v.vvvvvvv...', '.........S..'],
  tube: ['v..........S', '.vvvvvbbbb.S', 'v.vvvbwbbkbS', '.vvvvvbbbb..', 'v.........S.'],
  pworm: ['..VV......VV..', '.V..VV..VV..S.', 'V.....VV.....S', '...........SS.'],
  sbait: ['...sss...', '..swwSs..', '...sss...', '....SS...', '.....SS..', 'o.oo..S..', '.odooooyy', 'oodddooky', '.o.oo..S.', 'o.....S..'],
  spoon: ['S.........', '.sss......', '.swwdss...', '..swwddss.', '...sswwwsS', '.....sss.S', '........SS'],
  frog: ['....yy.yy.', 'g..gkg.gkg', '.g.gggggg.', 'ggggGgGggg', '..gcccccc.', 'gg..gg.g..', '...SS.....'],
  clawbait: ['oo.........', 'o.oo...n.n.', 'oo..nnnnn.S', '..onNnNnnkS', 'oo..nnnnn.S', 'o.oo...n.n.', 'oo.....SS..'],
  jerk: ['..BBBBBBBBB..', 'SbbbbbbbbbkbS', '.wwwwwwwwwwwS', '..S.....S....', '.SS....SS....'],
  swim: ['g.....GGGG...', 'gg.gGGGGGGGg.', '.gggggggggkgS', 'gg.cccccccc..', 'g.......S....', '.......SS....']
};

// Rods and reels. hold: lb of fish it's made for, and the two add up. react: seconds to follow a fish that turns. cast: how far out. yank: ft of line a turn
// best: which fish it suits, for a quarter more strength against them. "general" is a tenth more against everything. soft: it also suits any fish on a soft plastic or small jig
// Ids pole1 to pole3 and reel1 to reel3 were the first game's gear, so whoever bought those now owns these, all at least as strong
const KINDS = { panfish: 'bluegill greensun redear pumpkin hybrid warmouth', bluegill: 'bluegill', crappie: 'crappie whitecrap', perch: 'perch', bass: 'bass smallmouth whitebass', catfish: 'catfish yellowbull brownbull flathead bluecat x7', muskie: 'muskie', pike: 'pike x1', stripers: 'striper whitebass x4 x6', gar: 'gar x5', king: 'king x8', carp: 'carp', walleye: 'walleye x2' };
const SOFT = ['jig', 'tube', 'pworm', 'scent', 'clawbait', 'swim'];
const RODS = [
  { id: 'pole0', name: 'Basic Pole',                 cost: 0,    lvl: 1, hold: 1.2, react: .55, cast: .55, c: '#8a5a2c', about: 'What everyone starts with. Big fish will snap it.' },
  { id: 'micro', name: 'Shakespeare Micro Series',   cost: 40,   lvl: 1, hold: 1.5, react: .64, cast: .6,  c: '#c9ced9', spec: '5\'6" to 6\'6", Ultra Light',  best: 'bluegill crappie perch', about: 'Light and quick, for small fish.' },
  { id: 'pole1', name: 'Berkley Cherrywood HD',      cost: 120,  lvl: 2, hold: 2.5, react: .66, cast: .7,  c: '#a8402f', spec: '6\'6", Medium Light',        best: 'panfish crappie bass', about: 'A step up for a bit of everything.' },
  { id: 'ugly',  name: 'Ugly Stik GX2',              cost: 350,  lvl: 4, was: 3, hold: 4,   react: .7,  cast: .76, c: '#3a3d49', spec: '6\'6", Medium',              best: 'bass catfish general', about: 'Hard to break and good at most things.' },
  { id: 'pole2', name: 'Bass Pro Tourney Special',   cost: 1400,  lvl: 8, was: 4, hold: 5,   react: .75, cast: .85, c: '#2f9e57', spec: '6\'6" to 7\', Medium',       best: 'bass catfish', about: 'Backbone for bass and catfish.' },
  { id: 'tatxt', name: 'Daiwa Tatula XT',            cost: 3600, lvl: 12, was: 6, hold: 7,   react: .82, cast: .92, c: '#5a7dff', spec: '7\', Medium',                best: 'bass walleye general', about: 'A long caster that handles anything.' },
  { id: 'slx',   name: 'Shimano SLX',                cost: 7500, lvl: 16, was: 7, hold: 8.5, react: .86, cast: .96, c: '#36c5d8', spec: '7\', Medium',                best: 'bass walleye', about: 'Strong and quick, for bass and walleye.' },
  { id: 'pole3', name: 'St. Croix Bass X',           cost: 18000, lvl: 24, was: 8, hold: 14,  react: .92, cast: 1,   c: '#ff4d6d', spec: '6\'8" to 7\'1", Medium',     best: 'bass', soft: 1, about: 'The quickest rod there is, for bass and small lures.' },
  // for the giants in Autumn Lake: much stronger, but slower to answer than the rods above, until the last one
  { id: 'bigwat', name: 'Ugly Stik Bigwater',        cost: 12000,  lvl: 20, had: 18, hold: 12,  react: .66, cast: .8,  c: '#c9ced9', spec: '7\' to 8\', Medium Heavy',     best: 'catfish gar', about: 'Thick and tough, for heavy fish.' },
  { id: 'mojo',  name: 'St. Croix Mojo Musky',       cost: 28000, lvl: 29, had: 27, hold: 18,  react: .78, cast: .9,  c: '#b07cf0', spec: '7\' to 8\'6", Heavy',         best: 'muskie pike stripers', about: 'Throws big lures and turns big fish.' },
  { id: 'legmus', name: 'St. Croix Legend Musky',    cost: 60000, lvl: 37, hold: 24,  react: .94, cast: 1,   c: '#ffb02e', spec: '7\'6" to 9\', Extra Heavy',   best: 'muskie king general', about: 'The strongest rod there is.' }
];
const REELS = [
  { id: 'reel0', name: 'Basic Reel',         cost: 0,    lvl: 1, hold: .8,  yank: 2.4, c: '#8b8f9c', about: 'What everyone starts with. Slow and steady.' },
  { id: 'fx',    name: 'Shimano FX',         cost: 40,   lvl: 1, hold: 1.2, yank: 2.8, c: '#4b5162', spec: 'Size 2500, 6 to 12 lb line',        best: 'bass bluegill crappie', about: 'A smooth first upgrade.' },
  { id: 'reel1', name: 'Okuma Aria',         cost: 120,  lvl: 3, was: 2, hold: 2.4, yank: 3.1, c: '#3fae5a', spec: 'Size 3000, 8 to 15 lb line',        best: 'bass catfish carp', about: 'A bigger reel that takes heavier line.' },
  { id: 'presid', name: 'Pflueger President', cost: 450,  lvl: 5, was: 3, hold: 2.5, yank: 3.5, c: '#1f2a4a', spec: 'Size 25 (2500), 6 to 12 lb line',   best: 'bass crappie panfish', about: 'Smooth and quick.' },
  { id: 'regal', name: 'Daiwa Regal LT',     cost: 1800,  lvl: 10, was: 4, hold: 3.2, yank: 3.7, c: '#c8a24a', spec: 'Size 2500, 6 to 12 lb line',        best: 'bass perch crappie', about: 'Light, and a little faster again.' },
  { id: 'reel2', name: 'Shimano Sedona',     cost: 4800,  lvl: 14, was: 5, hold: 4, yank: 4,   c: '#5a7dff', spec: 'Size 2500, 6 to 12 lb line',        best: 'bass walleye general', about: 'Good at everything.' },
  { id: 'tatmq', name: 'Daiwa Tatula MQ LT', cost: 14000, lvl: 22, was: 7, hold: 9,   yank: 4.8, c: '#2b2e38', spec: 'Size 2500, 6 to 12 lb line',        best: 'bass', soft: 1, about: 'Made for finesse fishing with small lures.' },
  { id: 'reel3', name: 'Shimano Stradic FM', cost: 22000, lvl: 27, was: 8, hold: 10.5,   yank: 5,   c: '#dfe5f0', spec: 'Size 2500 or C3000, 6 to 15 lb line', best: 'bass walleye general', about: 'The fastest reel there is.' },
  { id: 'battle', name: 'Penn Battle III',   cost: 9500, lvl: 18, hold: 8,   yank: 3.4, c: '#d79a1c', spec: 'Size 6000, 15 to 30 lb line',       best: 'catfish gar stripers', about: 'Slow, but it holds heavy line.' },
  { id: 'ambass', name: 'Abu Garcia Ambassadeur', cost: 34000, lvl: 32, had: 29, hold: 13, yank: 4.5, c: '#a8402f', spec: 'Size 6500, 14 to 20 lb line',    best: 'catfish muskie', about: 'A round reel made for giants.' },
  { id: 'tranx', name: 'Shimano Tranx',      cost: 65000, lvl: 38, hold: 18,  yank: 5,   c: '#36c5d8', spec: 'Size 400, 30 to 65 lb line',        best: 'muskie king general', about: 'The strongest reel there is.' }
];
for (const g of [...RODS, ...REELS]) g.fish = (g.best || '').split(' ').flatMap(k => (KINDS[k] || '').split(' ')).filter(Boolean);
// how much stronger a rod or reel is against this fish, on this bait
const suits = (g, fish, bait) => g.fish.includes(fish) || g.soft && SOFT.includes(bait) ? 1.25 : /general/.test(g.best) ? 1.1 : 1;
const bestFor = g => g.best && 'Best for: ' + g.best.split(' ').map(k => k === 'general' ? 'general fishing' : k).concat(g.soft ? ['soft plastics and small jigs'] : []).join(', ');
