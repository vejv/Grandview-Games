// The fish, bait, lures and tackle boxes. Change numbers here; nothing else needs to know.

// lvl: level needed to hook it. rare: how common (10 very common, 5 common, 2 less common). len: inches. lb: weight range. pay: coins per pound
// str: how wildly it fights. deep: how far out it lives, 0 the dock to 1 the far bank. bait: what it takes, live bait first
window.FISH = {
  bluegill:   { name: 'Bluegill',          lvl: 1, rare: 10, len: [5, 9],   lb: [.1, .5],  pay: 34, str: .45, deep: .1,  bait: 'bait0 crawler cricket waxworm jig bait1' },
  bass:       { name: 'Largemouth Bass',   lvl: 2, rare: 10, len: [10, 18], lb: [.5, 3],   pay: 12, str: 1.05, deep: .4, bait: 'crawler minnow leech shiner pworm bait2 sbait frog' },
  greensun:   { name: 'Green Sunfish',     lvl: 1, rare: 10, len: [4, 8],   lb: [.1, .4],  pay: 36, str: .4,  deep: .1,  bait: 'bait0 cricket waxworm jig bait1' },
  catfish:    { name: 'Channel Catfish',   lvl: 3, rare: 10, len: [12, 24], lb: [1, 6],    pay: 8,  str: 1.3, deep: .5,  bait: 'crawler liver bait3' },
  crappie:    { name: 'Black Crappie',     lvl: 2, rare: 10, len: [8, 12],  lb: [.25, 1],  pay: 22, str: .6,  deep: .35, bait: 'minnow waxworm jig tube' },
  redear:     { name: 'Redear Sunfish',    lvl: 1, rare: 10, len: [6, 10],  lb: [.2, .8],  pay: 24, str: .5,  deep: .2,  bait: 'bait0 crawler cricket jig' },
  carp:       { name: 'Common Carp',       lvl: 4, rare: 10, len: [15, 30], lb: [2, 12],   pay: 5,  str: 1.5, deep: .45, bait: 'corn bait0 boilie' },
  yellowbull: { name: 'Yellow Bullhead',   lvl: 3, rare: 5,  len: [8, 12],  lb: [.25, 1],  pay: 24, str: .7,  deep: .35, bait: 'crawler liver scent' },
  brownbull:  { name: 'Brown Bullhead',    lvl: 3, rare: 5,  len: [8, 14],  lb: [.25, 1.5], pay: 20, str: .75, deep: .4, bait: 'crawler bait0 liver scent' },
  pumpkin:    { name: 'Pumpkinseed',       lvl: 1, rare: 5,  len: [4, 7],   lb: [.1, .3],  pay: 60, str: .5,  deep: .15, bait: 'bait0 cricket waxworm jig' },
  whitecrap:  { name: 'White Crappie',     lvl: 2, rare: 5,  len: [8, 12],  lb: [.25, 1],  pay: 26, str: .6,  deep: .4,  bait: 'minnow waxworm tube jig' },
  perch:      { name: 'Yellow Perch',      lvl: 2, rare: 5,  len: [6, 12],  lb: [.1, .75], pay: 34, str: .6,  deep: .45, bait: 'minnow crawler waxworm jig bait1' },
  drum:       { name: 'Freshwater Drum',   lvl: 5, rare: 2,  len: [10, 20], lb: [.5, 4],   pay: 18, str: 1.2, deep: .6,  bait: 'crawler minnow craw bait2 jig' },
  warmouth:   { name: 'Warmouth',          lvl: 3, rare: 2,  len: [5, 9],   lb: [.1, .5],  pay: 70, str: .6,  deep: .2,  bait: 'bait0 cricket minnow jig bait1' },
  hybrid:     { name: 'Hybrid Sunfish',    lvl: 3, rare: 2,  len: [5, 9],   lb: [.1, .5],  pay: 70, str: .65, deep: .2,  bait: 'bait0 cricket jig' },
  walleye:    { name: 'Walleye',           lvl: 6, rare: 2,  len: [14, 24], lb: [1, 5],    pay: 20, str: 1.3, deep: .75, bait: 'minnow crawler leech bait2 swim jig' },
  pike:       { name: 'Northern Pike',     lvl: 7, rare: 2,  len: [18, 30], lb: [1, 8],    pay: 17, str: 1.75, deep: .5, bait: 'shiner spoon sbait swim' },
  smallmouth: { name: 'Smallmouth Bass',   lvl: 5, rare: 2,  len: [10, 18], lb: [.5, 3],   pay: 26, str: 1.45, deep: .6, bait: 'minnow craw crawler tube clawbait jerk' },
  whitebass:  { name: 'White Bass',        lvl: 4, rare: 2,  len: [10, 15], lb: [.5, 2],   pay: 28, str: 1.1, deep: .65, bait: 'minnow crawler spoon bait1 jig' },
  // not on the Indiana list: the lake's own legend. Its two lures are set under takes, below
  legend:     { name: 'Old Grandview',     lvl: 10, rare: .1, len: [30, 38], lb: [12, 24], pay: 40, str: 2.05, deep: .85, bait: '' }
};
const COMMON = f => f.rare >= 10 ? 'Very common' : f.rare >= 5 ? 'Common' : f.rare >= 2 ? 'Less common' : 'Legendary';
// how long a fish of that weight is
const inches = (k, lb) => { const f = FISH[k], q = Math.max(0, (lb - f.lb[0]) / (f.lb[1] - f.lb[0])); return Math.round((f.len[0] + (f.len[1] - f.len[0]) * q ** .6) * 2) / 2 };

// lure: what the screen calls it, and it's cast and reeled in. Without one it sits under a bobber
// spd: how soon fish go for it. hook: how well it holds. takes: extra fish beyond what the fish table says
const BAITS = [
  { id: 'bait0',    name: 'Red Worms',        cost: 0,    lvl: 1, spd: 1,    hook: 0,   about: 'Your basic bait. You never run out.' },
  { id: 'crawler',  name: 'Nightcrawlers',    cost: 30,   lvl: 1, spd: 1.1,  hook: .05, about: 'Big worms that nearly everything eats.' },
  { id: 'cricket',  name: 'Crickets',         cost: 35,   lvl: 1, spd: 1.3,  hook: .05, about: 'Sunfish can\'t leave them alone.' },
  { id: 'waxworm',  name: 'Waxworms',         cost: 45,   lvl: 2, spd: 1.25, hook: .1,  about: 'Small and soft, for sunfish, crappie and perch.' },
  { id: 'minnow',   name: 'Minnows',          cost: 70,   lvl: 2, spd: 1.2,  hook: .1,  about: 'Crappie, perch, and anything with teeth.' },
  { id: 'liver',    name: 'Liver and Cut Bait', cost: 80, lvl: 3, spd: 1.2,  hook: .1,  about: 'The smell brings catfish and bullheads.' },
  { id: 'corn',     name: 'Sweet Corn',       cost: 90,   lvl: 4, spd: 1.2,  hook: .15, about: 'Carp love it. Dough balls are in here too.' },
  { id: 'leech',    name: 'Leeches',          cost: 130,  lvl: 4, spd: 1.25, hook: .2,  about: 'Wriggly, for bass and walleye.' },
  { id: 'craw',     name: 'Crayfish',         cost: 170,  lvl: 5, spd: 1.2,  hook: .2,  about: 'What smallmouth and drum eat all day.' },
  { id: 'bait3',    name: 'Stink Bait',       cost: 190,  lvl: 4, spd: 1.4,  hook: .3,  about: 'Catfish dough. It smells awful, and it works.' },
  { id: 'boilie',   name: 'Corn Boilies',     cost: 220,  lvl: 5, spd: 1.4,  hook: .3,  about: 'Corn-flavored balls made for carp.' },
  { id: 'shiner',   name: 'Large Shiners',    cost: 300,  lvl: 7, spd: 1.2,  hook: .3,  about: 'A big meal for a pike or a big bass.' },

  { id: 'jig',      name: 'Tiny Jig and Grub', cost: 50,  lvl: 1, spd: 1,    hook: .1,  lure: 'jig', about: 'A little of everything goes for it.' },
  { id: 'bait1',    name: 'Inline Spinner',   cost: 70,   lvl: 2, spd: 1.05, hook: .15, lure: 'spinner', about: 'Its flash draws sunfish, perch and white bass.' },
  { id: 'scent',    name: 'Scented Soft Bait', cost: 90,  lvl: 3, spd: 1.1,  hook: .15, lure: 'soft bait', about: 'A smelly soft plastic for bullheads.' },
  { id: 'tube',     name: 'Tube Jig',         cost: 110,  lvl: 3, spd: 1.1,  hook: .2,  lure: 'tube jig', about: 'For both kinds of crappie, and smallmouth.' },
  { id: 'pworm',    name: 'Plastic Worm',     cost: 140,  lvl: 3, spd: 1.15, hook: .2,  lure: 'plastic worm', about: 'The classic largemouth lure.' },
  { id: 'sbait',    name: 'Spinnerbait',      cost: 200,  lvl: 4, spd: 1.2,  hook: .25, lure: 'spinnerbait', about: 'Flash and a skirt, for largemouth and pike.' },
  { id: 'bait2',    name: 'Crankbait',        cost: 260,  lvl: 4, spd: 1.2,  hook: .3,  lure: 'crankbait', takes: { legend: .08 }, about: 'Dives and wobbles like a hurt minnow.' },
  { id: 'spoon',    name: 'Spoon',            cost: 240,  lvl: 5, spd: 1.2,  hook: .25, lure: 'spoon', about: 'Flutters and flashes for pike and white bass.' },
  { id: 'frog',     name: 'Topwater Frog',    cost: 280,  lvl: 5, spd: 1.35, hook: .3,  lure: 'frog', top: 1, about: 'Hops along the top. Largemouth blow up on it.' },
  { id: 'clawbait', name: 'Crawfish Lure',    cost: 300,  lvl: 5, spd: 1.3,  hook: .3,  lure: 'crawfish lure', about: 'A fake crayfish for smallmouth.' },
  { id: 'jerk',     name: 'Jerkbait',         cost: 360,  lvl: 6, spd: 1.4,  hook: .35, lure: 'jerkbait', about: 'Darts side to side. Smallmouth chase it down.' },
  { id: 'swim',     name: 'Swimbait',         cost: 420,  lvl: 7, spd: 1.35, hook: .4,  lure: 'swimbait', about: 'Swims like a real fish, for walleye and pike.' },
  { id: 'bait4',    name: 'Golden Lure',      cost: 1200, lvl: 9, spd: 1.45, hook: .5,  lure: 'golden lure', big: 1.2, takes: { bass: 8, smallmouth: 3, walleye: 3, pike: 3, legend: 1.2 }, about: 'They say Old Grandview only looks at gold.' }
];
for (const b of BAITS) b.takes = { ...Object.fromEntries(Object.entries(FISH).filter(([, f]) => f.bait.split(' ').includes(b.id)).map(([k, f]) => [k, f.rare])), ...b.takes };

// holds: how many kinds of bait and lures go to the lake with you. The rest wait at the Market
const BOXES = [
  { id: 'box0', name: 'Basic Tackle Box', cost: 0,    lvl: 1, holds: 3,  w: 62, about: 'One small tray. Everyone starts with it.' },
  { id: 'box1', name: 'Two-Tray Box',     cost: 120,  lvl: 2, holds: 6,  w: 70, hue: 190, about: 'Room for live bait and a few lures.' },
  { id: 'box2', name: 'Angler\'s Box',    cost: 450,  lvl: 5, holds: 10, w: 78, hue: 95, about: 'Fold-out trays for a bigger collection.' },
  { id: 'box3', name: 'Pro Tackle Station', cost: 1300, lvl: 8, holds: 16, w: 88, hue: 265, about: 'The most anyone carries on this lake.' }
];

// small pictures, one letter a pixel; game.js adds the dark outline
const INK = { r: '#d9826b', R: '#a8503f', p: '#ffb8a0', w: '#ffffff', c: '#fff3d6', y: '#ffd23e', Y: '#d79a1c', g: '#5fc24e', G: '#2f7d34', b: '#6fb4ff', B: '#2f63b8', s: '#dfe5f0', S: '#97a1b5', n: '#a5673a', N: '#6d4020', k: '#141224', d: '#e03a3a', D: '#8e1420', o: '#ff9a3c', v: '#b07cf0', V: '#6d3fb0', m: '#7a6a2c', t: '#58564a' };
const PIX = {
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
