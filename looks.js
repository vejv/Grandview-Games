// Things to show off: bike colors, hats and the trophy wall. Looks only, nothing here makes anyone faster or stronger.
// Each is bought once and kept in owned. The one in use is equip.paint and equip.hat; other players hear only its place in these lists, counted from 1
const PAINTS = [
  { id: 'p-red', name: 'Fire Red', cost: 120, c: '#ff3b3b' }, { id: 'p-orange', name: 'Pumpkin Orange', cost: 120, c: '#ff8f2b' }, { id: 'p-yellow', name: 'School Bus Yellow', cost: 120, c: '#ffd92e' }, { id: 'p-lime', name: 'Lime Green', cost: 150, c: '#7dea3c' },
  { id: 'p-green', name: 'Forest Green', cost: 150, c: '#2fae5a' }, { id: 'p-teal', name: 'Lake Teal', cost: 150, c: '#2fd3e0' }, { id: 'p-blue', name: 'Royal Blue', cost: 150, c: '#3f78ff' }, { id: 'p-purple', name: 'Grape Purple', cost: 200, c: '#a657ff' },
  { id: 'p-pink', name: 'Bubblegum Pink', cost: 200, c: '#ff7ac8' }, { id: 'p-white', name: 'Snow White', cost: 250, c: '#ffffff' }, { id: 'p-gold', name: 'Solid Gold', cost: 1500, c: '#ffc61a' }, { id: 'p-rainbow', name: 'Rainbow', cost: 2500, c: 'rainbow' }
];
// w: how wide next to the head. down: how much of its height sits below the top of the head. px: letters are colors in INK, catalog.js
const HATS = [
  { id: 'h-party', name: 'Party Hat', cost: 80, w: .72, down: .16, px: ['.....yy.....', '.....yy.....', '.....vv.....', '....vvvv....', '....pvvv....', '...vvvvyy...', '...vvvvyv...', '..ppvvvvvv..', '..pvvvvvpp..', '.vvvyvvvpvv.', '.vvyyvvvvvv.', 'yyyyyyyyyyyy'] },
  { id: 'h-bucket', name: 'Bucket Hat', cost: 120, w: 1.24, down: .62, px: ['....gggggggg....', '...ggGggggGgg...', '...gggggggggg...', '..gGgggGggggGg..', '..GGGGGGGGGGGG..', '.ggggggggggggGg.', 'gggGggggggGggggg', 'GGGGGGGGGGGGGGGG'] },
  { id: 'h-straw', name: 'Straw Hat', cost: 180, w: 1.5, down: .5, px: ['......yyyyyyyy......', '.....yyYyyyyYyy.....', '.....yyyyYyyyyy.....', '....yyYyyyyyyYyy....', '....dddddddddddd....', '....DDDDDDDDDDDD....', '.yyyyyYyyyyYyyyyyyy.', 'yyYyyyyyyYyyyyyYyyyy', '.YYYYYYYYYYYYYYYYYY.'] },
  { id: 'h-cowboy', name: 'Cowboy Hat', cost: 350, w: 1.5, down: .5, px: ['.....nnn....nnn.....', '....nnnnn..nnnnn....', '....nnnnnnnnnnnn....', '....nnnnnnnnnnnn....', '....nnnnnnnnnnnn....', 'n...NNNNNyyNNNNN...n', 'nn.nnnnnnnnnnnnnn.nn', '.nnnnnnnnnnnnnnnnnn.', '..NNNNNNNNNNNNNNNN..', '....NNNNNNNNNNNN....'] },
  { id: 'h-top', name: 'Top Hat', cost: 500, w: 1.2, down: .24, px: ['...BBBBBBBBBB...', '...BbBBBBBBBB...', '...BbBBBBBBBB...', '...BbBBBBBBBB...', '...BbBBBBBBBB...', '...BbBBBBBBBB...', '...dddddddddd...', '...DDDDDDDDDD...', 'BBBBBBBBBBBBBBBB', '.BBBBBBBBBBBBBB.'] },
  { id: 'h-viking', name: 'Viking Helmet', cost: 700, w: 1.42, down: .56, px: ['cc................cc', 'ccc..............ccc', 'ccc....ssssss....ccc', '.ccc.ssssYYssss.ccc.', '.cccssssSYYsssssccc.', '..ccsssSSYYsssSscc..', '....sssSSYYsssSs....', '....YYYYYYYYYYYY....', '....YyYyYyyYyYyY....'] },
  { id: 'h-wizard', name: 'Wizard Hat', cost: 900, w: 1.4, down: .3, px: ['...........VVV....', '.........vvvV.....', '........vvvV......', '.......vvvvV......', '.......vyvvV......', '......vyyyvvV.....', '......vvyvvvV.....', '.....vvvvvvvvV....', '.....vvvvvyvvV....', '....yyyyyyyyyyy...', '.vvvvvvvvvvvvvvvv.', 'vvvvvvvvvvvvvvvvvv', '..VVVVVVVVVVVVVV..'] },
  { id: 'h-crown', name: 'Gold Crown', cost: 3000, w: 1.02, down: .34, px: ['y.....yy.....y', 'yy....yy....yy', 'yyy..yyyy..yyy', 'yyyyyyyyyyyyyy', 'yyyyyyyyyyyyyy', 'yydyyybbyyydyy', 'yyyyyybbyyyyyy', 'YYYYYYYYYYYYYY'] }
];
for (const h of HATS) PIX[h.id] = h.px;
// each plaque hangs one more of your best fish on the wall in your profile, where everyone can see it
const PLAQUES = [60, 150, 300, 500, 800, 1200];

// The colored parts of a bike, so they can be painted: a pixel's shade from 0 to 1.3, or 0 when it isn't frame.
// CJ's electric bike is as dark as his pants, so its tubes are found by where they are: x,y in a frame, on lines between these points
const TUBES = { side: [[18, 64, 31, 47], [31, 47, 37, 63], [31, 47, 54, 45], [60, 64, 54, 39], [18, 64, 37, 63], [40, 61, 53, 49]], down: [[35, 46, 35, 58], [43, 46, 43, 58]], up: [[35, 47, 35, 60], [43, 47, 43, 60]] };
function frameShade(av, view, x, y, r, g, b) {
  const hi = Math.max(r, g, b), lo = Math.min(r, g, b);
  if (av === 'cj') { if (hi < 50 || hi > 150 || hi - lo > 40 || b < r) return 0; return TUBES[view].some(([a, c, d, e]) => { const L = (d - a) ** 2 + (e - c) ** 2, t = Math.min(1, Math.max(0, ((x - a) * (d - a) + (y - c) * (e - c)) / L)); return Math.hypot(x - a - t * (d - a), y - c - t * (e - c)) < 1.9 }) ? .45 + hi / 170 : 0 }
  if (hi < 60 || (hi - lo) / hi < .5 || b < hi && b < g * .9) return 0;
  return av === 'jeff' || av === 'jagger' ? b > r * 1.7 && b > g * 1.15 ? Math.min(1.3, hi / 200) : 0 : g > r * 1.6 && b > r * 1.6 && g > b * .75 ? Math.min(1.3, hi / 205) : 0;      // Jeff's and Jagger's are blue, Cole's is teal. Cole's shirt is a plainer blue
}
const painted = new Map();
// a copy of a rider's picture with the bike in another color
function paintBike(av, n, img, frames) {
  const key = av + n; if (painted.has(key)) return painted.get(key); const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = img.width; c.height = img.height; x.drawImage(img, 0, 0);
  const done = new Set(), p = PAINTS[n - 1].c, rgb = p === 'rainbow' ? null : [1, 3, 5].map(i => parseInt(p.slice(i, i + 2), 16));
  for (const [name, f] of Object.entries(frames)) { const v = /^([ud]?side|down|up)\d/.exec(name)?.[1], at = f.r.join(); if (!v || done.has(at)) continue; done.add(at); const [sx, sy, w, h] = f.r, d = x.getImageData(sx, sy, w, h), q = d.data;
    for (let i = 0; i < q.length; i += 4) { if (q[i + 3] < 128) continue; const X = i / 4 % w, Y = i / 4 / w | 0, s = frameShade(av, v, X, Y, q[i], q[i + 1], q[i + 2]); if (!s) continue; const [r, g, b] = rgb || hue((v.endsWith('side') ? X / w : Y / h) * 1.6 % 1); q[i] = r * s; q[i + 1] = g * s; q[i + 2] = b * s } x.putImageData(d, sx, sy) }
  painted.set(key, c); if (painted.size > 8) painted.delete(painted.keys().next().value); return c;                  // each is a whole picture, so only a few are kept
}
const hue = t => [0, 1 / 3, 2 / 3].map(o => 255 * Math.min(1, Math.max(0, Math.abs(((t + 1 - o) % 1) * 6 - 3) - 1)));
// the best fish to hang up: the biggest for their kind first. f: { fish: best lb }
const wallFish = (f, n) => Object.entries(f).filter(([k, lb]) => lb > 0).map(([k, lb]) => ({ k, lb, q: (lb - FISH[k].lb[0]) / (FISH[k].lb[1] - FISH[k].lb[0]) + (FISH[k].rare <= 2 ? .5 : 0) + (k === 'legend' ? 9 : 0) })).sort((a, b) => b.q - a.q).slice(0, n);
