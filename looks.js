// Things to show off: bike colors, hats and the trophy wall. Looks only, nothing here makes anyone faster or stronger.
// Each is bought once and kept in owned. The one in use is equip.paint and equip.hat; other players hear only its place in these lists, counted from 1
// The player who made the game. Only this player can ride as Erick, on the gold bike and with the Creator tag. The database rules hold the same id and refuse that rider from anyone else
const CREATOR = 'TqH57r2YPuUQtjzVH6eWT8Qz7dt2';
// Titles shown with a name. Creator goes with the Erick rider. The others go by player name, small letters: a name belongs to one player, whatever the capitals
const CREATOR_TITLE = { n: 'CREATOR', name: '#ffd23e', c: ['#ffc21e', '#ffe88a', '#c98a10'], ink: '#141224' };
const TITLES = { jeff: { n: 'FISHING LEGEND', name: '#7ff0e0', c: ['#0f8f8a', '#3fd0c0', '#0a5f62'], ink: '#ffffff', fish: 1 } };
const titleOf = (name, av) => { const k = String(name).normalize('NFKC').replace(/^◀ | ▶$/g, '').toLowerCase(); return av === 'erick' ? CREATOR_TITLE : Object.hasOwn(TITLES, k) ? TITLES[k] : null };
const PAINTS = [
  { id: 'p-red', name: 'Fire Red', cost: 120, c: '#ff3b3b' }, { id: 'p-orange', name: 'Pumpkin Orange', cost: 120, c: '#ff8f2b' }, { id: 'p-yellow', name: 'School Bus Yellow', cost: 120, c: '#ffd92e' }, { id: 'p-lime', name: 'Lime Green', cost: 150, c: '#7dea3c' },
  { id: 'p-green', name: 'Forest Green', cost: 150, c: '#2fae5a' }, { id: 'p-teal', name: 'Lake Teal', cost: 150, c: '#2fd3e0' }, { id: 'p-blue', name: 'Royal Blue', cost: 150, c: '#3f78ff' }, { id: 'p-purple', name: 'Grape Purple', cost: 200, c: '#a657ff' },
  { id: 'p-pink', name: 'Bubblegum Pink', cost: 200, c: '#ff7ac8' }, { id: 'p-white', name: 'Snow White', cost: 250, c: '#ffffff' }, { id: 'p-gold', name: 'Solid Gold', cost: 1500, c: '#ffc61a' }, { id: 'p-rainbow', name: 'Rainbow', cost: 2500, c: 'rainbow' }
];
// Erick's hats, made by party.py. r: where it is in img/hats.webp. w: how wide next to the head. down: how much of its height sits below the top of the head.
// x: how far its middle is from the head's, next to its own width. free: everyone has it. New ones go last, because the others hear a hat's place in this list
const HATS = [
  { id: 'h-party', name: 'Party Hat', cost: 80, w: .86, down: .2, r: [2, 2, 95, 126] },
  { id: 'h-bucket', name: 'Bucket Hat', cost: 120, w: 1.46, down: .44, r: [152, 2, 126, 82] },
  { id: 'h-straw', name: 'Straw Hat', cost: 180, w: 1.6, down: .42, r: [302, 2, 140, 86] },
  { id: 'h-cowboy', name: 'Cowboy Hat', cost: 350, w: 1.66, down: .46, r: [452, 2, 135, 89] },
  { id: 'h-top', name: 'Top Hat', cost: 500, w: 1.5, down: .3, r: [602, 2, 118, 98] },
  { id: 'h-viking', name: 'Viking Helmet', cost: 700, w: 1.46, down: .52, r: [752, 2, 138, 88] },
  { id: 'h-wizard', name: 'Wizard Hat', cost: 900, w: 1.56, down: .28, r: [902, 2, 133, 114] },
  { id: 'h-crown', name: 'Gold Crown', cost: 3000, w: 1.06, down: .34, r: [1052, 2, 112, 92] },
  { id: 'h-santa', name: 'Santa Hat', cost: 0, w: 1.34, down: .42, r: [1202, 2, 126, 102], x: .09, free: 1 }
];
// each plaque hangs one more of your best fish on the wall in your profile, where everyone can see it
const PLAQUES = [60, 150, 300, 500, 800, 1200];

// The colored parts of a bike, so they can be painted: a pixel's shade from 0 to 1.3, or 0 when it isn't frame.
// CJ's electric bike is black with a hint of blue, which nothing else in the picture has
function frameShade(av, view, x, y, r, g, b) {
  const hi = Math.max(r, g, b), lo = Math.min(r, g, b);
  if (av === 'cj') return b > 24 && b < 125 && b > r * 1.26 && b - r > 8 && b > g * 1.12 ? .4 + b / 150 : 0;
  if (av === 'erick') return r > 70 && b < r * .6 && g > r * (b < r * .4 ? .62 : .85) ? Math.min(1.3, r / 215) : 0;        // gold already
  if (hi < 60 || (hi - lo) / hi < .5 || b < hi && b < g * .9) return 0;
  return av === 'jeff' || av === 'jagger' || av === 'keegan' ? b > r * 1.7 && b > g * 1.15 ? Math.min(1.3, hi / 200) : 0 : b > r * 1.7 && r > g * 1.15 ? Math.min(1.3, hi / 200) : 0;      // Jeff's, Jagger's and Keegan's are blue, Cole's has a touch of violet, which the blue shirt doesn't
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
