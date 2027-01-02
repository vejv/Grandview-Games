{
const $ = id => document.getElementById(id);
const cv = $('game'), g = cv.getContext('2d');
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(4)), b => b.toString(16).padStart(2, '0')).join('');

// ================= game tables: change these to rebalance or add things =================
// avatars: add a row, a head in img/wear and what they start in, see START in wardrobe.js
window.AVATARS = { jagger: { name: 'Jagger', c: '#ff5a5f' }, cj: { name: 'CJ', c: '#5cb0ff' }, cole: { name: 'Cole', c: '#ffd23e' }, jeff: { name: 'Jeff', c: '#8fe08a' }, keegan: { name: 'Keegan', c: '#c98a3c' }, kyle: { name: 'Kyle', c: '#ff8a3d' }, kyla: { name: 'Kyla', c: '#3fd6c4' }, erick: { name: 'Erick', c: '#ffc21e' } };
const CREW = Object.keys(AVATARS).filter(a => a !== 'erick');          // the riders anyone can pick. Erick is only for CREATOR, see looks.js
// Computer players are Keegan, Jagger, Jeff and Erick first, and the others only when those are taken (Erick's ask, 2026-12-31). used: riders already in the game.
// cpus: everyone left, best first. turn: which of them starts, the same number on every page. cpuNext: one of them at random
const FIRST = ['keegan', 'jagger', 'jeff', 'erick'], CPUS = [...FIRST, ...CREW.filter(a => !FIRST.includes(a))];
const cpus = (used, turn = 0) => { const roll = l => l.map((_, i) => l[(i + turn) % l.length]), free = CPUS.filter(a => !used.includes(a)); return [...roll(free.filter(a => FIRST.includes(a))), ...roll(free.filter(a => !FIRST.includes(a)))] }, cpuNext = (...used) => cpus(used, Math.floor(Math.random() * 840))[0];
// at the card tables a computer player is shared as a number, its place in this list and one more. Only add at the end
const CPUID = ['jagger', 'cj', 'cole', 'jeff', 'keegan', 'kyle', 'kyla', 'erick'], cpuRider = id => CPUID[(id - 1) % CPUID.length];
// fish, bait, lures and tackle boxes are in catalog.js
// hold: lb of fish the line is made for (pole and reel add up). react: seconds to follow a fish that turns.
// yank: ft of line per yank. cast: how far out. spd: how soon fish bite. hook: chance to keep a fish that shakes the hook. big: how much bigger a middling fish is on this lure
const ATTR = {
  hold: { n: 'Strength', max: 24, f: v => '+' + v + ' lb' }, react: { n: 'Reaction', max: .95, f: v => v.toFixed(2) + ' s' }, cast: { n: 'Casting', max: 1, f: v => Math.round(12 + v * 32) + ' ft' },
  speed: { n: 'Speed', max: 150, f: v => Math.round(v / 4) + ' mph' }, holds: { n: 'Holds', max: 16, f: v => v + ' baits' },
  yank: { n: 'Yank', max: 5, f: v => v + ' ft' }, spd: { n: 'Bites', max: 1.6, f: v => Math.round(v * 100) + '%' }, hook: { n: 'Hook', max: .5, f: v => Math.round(v * 100) + '%' },
  big: { n: 'Fish size', max: 1.6, f: v => v > 1 ? '+' + Math.round((1 - 2 * .5 ** v) * 100) + '%' : 'usual' }
};
const GEAR = {
  pole: { tab: 'Poles', items: RODS },
  reel: { tab: 'Reels', items: REELS },
  bait: { tab: 'Live bait', items: BAITS },
  box: { tab: 'Tackle box', items: BOXES },
  boat: { tab: 'Boats', items: BOATS },
  extra: { tab: 'Accessories', items: [
    { id: 'cooler', name: 'Cooler',         cost: 80,  lvl: 1, art: 'graybox', about: 'Carry 10 fish instead of 5.' },
    { id: 'cooler2', name: 'Big Cooler',   cost: 900, lvl: 8, was: 4, art: 'graybox', hue: 205, about: 'Carry 20 fish at once. That\'s fewer trips to the Market.' },
    { id: 'tires',  name: 'Fast Tires',     cost: 200, lvl: 2, c: '#20c4d6', about: 'Ride 35% faster.' },
    { id: 'bobber', name: 'Lucky Bobber',   cost: 450, lvl: 5, was: 3, art: 'bob', about: '+0.7 s to yank when a fish bites.' },
    { id: 'gloves', name: 'Fishing Gloves', cost: 2200, lvl: 12, was: 5, c: '#e8a04a', about: 'Reaction +0.20 s, and the line calms down faster.' },
    { id: 'lantern', name: 'Lantern', cost: 300, lvl: 3, about: 'Lights your way after dark. Fish that only bite at night come to it three times as often, and one won\'t come without it.' }] }
};
// HOME is the first Market, where riders start. Each place has its own, listed under market below
const HOME = [455, 129], RIDE = 118, ZOOM = 1.7, SMALL = .55, MAPW = 1287, MAPH = 1222;       // ZOOM: how big the map is drawn. SMALL: how big riders are on it, so they fit the houses and roads
// The places to ride, all drawn at the same size. Roads are 28 wide with their curbs, trees about 38 and houses about 36 on every map, so the places match. ways: ride within r of x,y and you come out at to, in place go. bank: the water's edge, where a bike can stop to fish.
// lvl: the level it opens at. had: the level it opened at before, see opened in catalog.js. rare: how many times as many of the less common fish live there. big: the smallest the common fish get there, from 0 to 1 of their size range. pier: a box to fish from, out over the water. reach: how near the water's edge you can fish. market: where to stop to go in, in front of the door. shop: the middle of the building and the foot of its wall, see SPOTS
const PLACES = [
  { map: 'map', market: HOME, shop: [462, 120], tree: [540, 138], runs: MASK_RUNS, bank: BANK, fish: [700, 822], sign: [728, 884], water: 'Grandview Pond', leave: 'Leave the pond', back: 'back', sky: '#23a2fb', ways: [{ x: 6, y: 366, r: 17, go: 6, to: [799, 387], dir: 'side', flip: true, label: 'Roundabout', also: [1, 4, 5], at: [50, 334] }, { x: 572, y: 4, r: 16, go: 2, to: [238, 710], dir: 'up', label: 'Keegan\'s Cove', at: [606, 66] }, { x: 1264, y: 569, r: 15, go: 3, to: [48, 1235], dir: 'side', label: 'Autumn Lake', at: [1090, 548] }],
    deep: ['#0d5c99', '#0a5390', '#084b86', '#07437a', '#063b6d', '#053461'], glint: '#3f8fce', waves: [] },
  { map: 'pondmap', w: POND_W, h: POND_H, market: [569, 210], shop: [573, 204], tree: [531, 225], runs: POND_RUNS, bank: POND_BANK, fish: [435, 556], sign: [410, 496], water: 'Nana\'s Pond', lvl: 3, rare: 2.5, back: 'pondback', ways: [{ x: 754, y: 614, r: 22, go: 6, to: [44, 242], dir: 'side', label: 'Roundabout', at: [598, 582] }, { x: 11, y: 15, r: 27, go: 6, to: [44, 242], dir: 'side', label: 'Roundabout', at: [150, 75] }],
    deep: ['#256b5c', '#1d5f55', '#17534e', '#124746', '#0e3b3d', '#0a3034'], glint: '#5fa890', waves: ['#07282a', '#134c48', '#2a7565', '#7cc4a4'], shore: 'pondbank', wide: 1700, reach: 17, sky: '#1c3109', rays: 1, leave: 'Leave the pond', how: 'Take the road out the west side to the roundabout, then keep going west.' },
  { map: 'covemap', w: COVE_W, h: COVE_H, market: [415, 126], shop: [420, 117], tree: [364, 127], runs: COVE_RUNS, bank: COVE_BANK, pier: [254, 569, 335, 584], fish: [446, 233], sign: [446, 260], water: 'Keegan\'s Cove', blind: 1.6, lvl: 6, rare: 6, big: .5, reach: 31, back: 'coveback', ways: [{ x: 239, y: 754, r: 20, go: 0, to: [572, 46], dir: 'down', label: 'Grandview', at: [267, 719] }, { x: 796, y: 205, r: 24, go: 0, to: [572, 46], dir: 'down', label: 'Grandview', at: [668, 178] }],
    deep: ['#2482a8', '#1d739c', '#1a6494', '#165687', '#124776', '#0e3b68'], glint: '#8fd8ec', waves: ['#0b3560', '#17608f', '#2f92b8', '#9fe4f0'], shore: 'covebank', wide: 2204, rim: 30, sky: '#2f8fe8', leave: 'Leave the cove', how: 'Take the road past your Garage and off the top of the neighborhood.' },
  // the big one. w and h: its size, where it isn't MAPW by MAPH. boats: where a boat can go. wet: where there's water. z: how much bigger its Market is. dock: where you get in and out of a boat, off: where the boat waits. best: the deepest spot. deep1: how far from shore it's as deep as it gets. blind: no fish can be seen, so it takes the right choices and some luck. The higher the number, the kinder the luck
  { map: 'autumnmap', w: AUTUMN_W, h: AUTUMN_H, market: [172, 568], shop: [175, 554], tree: [104, 556], runs: AUTUMN_RUNS, boats: AUTUMN_BOAT, wet: AUTUMN_WATER, bank: AUTUMN_BANK, pier: [272, 556, 323, 586], dock: [342, 571], off: [376, 571], best: [445, 792], deep1: 96, fish: [303, 571], sign: [303, 596], water: 'Autumn Lake', blind: 1.2, lvl: 18, had: 15, rare: 5, big: .55, reach: 19, back: 'autumnback', ways: [{ x: 4, y: 1235, r: 24, go: 0, to: [1226, 569], dir: 'side', flip: true, label: 'Grandview', at: [104, 1165] }],
    deep: ['#2a6fae', '#1f619f', '#18548f', '#12477e', '#0d3b6c', '#092f5a'], glint: '#8fc4ee', waves: ['#07264d', '#134a82', '#2f74b4', '#9accf2'], shore: 'autumnbank', wide: 1700, rim: 30, sky: '#2490ff', leave: 'Leave the lake', how: 'Take the short road on the east side.' },
  // free: a pontoon anyone can take out, see boat.js. garage: where to stop to go into your own garage. ft: how deep the deepest water is. Ways that lead to the same place are roads that meet again past the edge of the map
  { map: 'heritagemap', w: HERITAGE_W, h: HERITAGE_H, market: [766, 994], shop: [769, 980], tree: [701, 986], garage: { x: 908, y: 994, sign: [908, 930] }, runs: HERITAGE_RUNS, boats: HERITAGE_BOAT, wet: HERITAGE_WATER, bank: HERITAGE_BANK, free: 1, ft: 120, shoal: [156, 1013, 186], pier: [93, 1003, 145, 1023], dock: [156, 1013], off: [193, 1013], best: [212, 813], deep1: 81, fish: [116, 1013], sign: [133, 1048], water: 'Heritage Lake', blind: 1.1, lvl: 13, rare: 4.5, big: .45, reach: 19, back: 'heritageback',
    ways: [{ x: 1047, y: 2, r: 25, go: 6, to: [109, 646], dir: 'up', label: 'Roundabout', at: [1004, 73] }, { x: 125, y: 2, r: 25, go: 6, to: [109, 646], dir: 'up', label: 'Roundabout', at: [190, 72] }, { x: 1134, y: 1151, r: 23, go: 6, to: [109, 646], dir: 'up', label: 'Roundabout', at: [1040, 1135] }, { x: 1134, y: 383, r: 18, go: 4, to: [1074, 240], dir: 'side', flip: true, label: 'North shore', at: [1000, 362] }, { x: 1134, y: 251, r: 18, go: 4, to: [1090, 430], dir: 'dside', flip: true, label: 'Market and Garage', at: [985, 236] }],
    deep: ['#034c92', '#034487', '#033b78', '#033269', '#03295a', '#04204a'], glint: '#4fa9ea', shore: 'autumnbank', wide: 2172, bankw: 1700, foot: 130, rim: 30, sky: '#0a7cff', leave: 'Leave the lake', how: 'Take the road out the west side to the roundabout, then go south.' },
  // the park: no water and nothing to fish, but three games, see fields.js. dry: there's no water
  { map: 'pioneermap', w: PIONEER_W, h: PIONEER_H, market: [294, 556], shop: [297, 541], tree: [358, 538], runs: PIONEER_RUNS, bank: [], dry: 1, fish: null, sign: [84, 623], water: 'Pioneer Park', ways: [{ x: 12, y: 858, r: 20, go: 6, to: [736, 44], dir: 'down', label: 'Roundabout', at: [48, 752] }, { x: 12, y: 2, r: 20, go: 6, to: [736, 44], dir: 'down', label: 'Roundabout', at: [41, 41] }],
    deep: [], leave: 'Leave the park', how: 'Take the road out the west side to the roundabout, then go north.' },
  // where the roads from the neighborhood, Nana's Pond, Pioneer Park and Heritage Lake meet: no Market, no water, and nothing to do yet. a: which way its sign points, where that isn't to the nearest edge
  { map: 'roundmap', w: ROUND_W, h: ROUND_H, runs: ROUND_RUNS, bank: [], dry: 1, fish: null, sign: [447, 359], water: 'The Roundabout', ways: [{ x: 843, y: 387, r: 20, go: 0, to: [44, 366], dir: 'side', label: 'Grandview', at: [601, 361] }, { x: 2, y: 242, r: 20, go: 1, to: [708, 609], dir: 'side', flip: true, label: 'Nana\'s Pond', at: [312, 390] }, { x: 739, y: 2, r: 20, go: 5, to: [12, 814], dir: 'up', label: 'Pioneer Park', at: [454, 266], a: -.78 }, { x: 109, y: 689, r: 20, go: 4, to: [1064, 42], dir: 'down', label: 'Heritage Lake', at: [421, 493], a: Math.PI }],
    deep: [] }
];
for (const p of PLACES) { p.w ??= MAPW; p.h ??= MAPH; p.mw = Math.ceil(p.w / 2); p.mh = Math.ceil(p.h / 2); p.z ??= 1 }
// ==========================================================================================

const riderOf = window.riderOf = (av, id = CREATOR) => { const was = { blue: 'cj', gold: 'cole', purple: 'jeff' }; return av === 'erick' && id !== CREATOR ? 'jagger' : Object.hasOwn(AVATARS, av) ? av : Object.hasOwn(was, av) ? was[av] : 'jagger' };   // saves made with the stand-ins they replaced. id: whose rider it is, needed wherever it comes from the database
const has = id => P.owned.includes(id) || HATS.some(h => h.free && h.id === id);
const eq = k => GEAR[k].items.find(i => i.id === P.equip[k]) || GEAR[k].items[0];
// everything the gear adds up to
const setup = fish => { const add = g => g.hold * (fish ? suits(g, fish, P.equip.bait) : 1); return { hold: Math.round((add(eq('pole')) + add(eq('reel'))) * 10) / 10, react: eq('pole').react + (has('gloves') ? .2 : 0), yank: eq('reel').yank, hook: eq('bait').hook, calm: has('gloves') ? .35 : 0, suited: !!fish && [eq('pole'), eq('reel')].some(g => suits(g, fish, P.equip.bait) > 1.2) } };
// What's in the tackle box is kept in the save as equip.t0, t1 and so on. Owned bait that doesn't fit waits on the shelf at the Market
const packed = () => Object.keys(P.equip).filter(k => /^t\d+$/.test(k)).sort((a, b) => a.slice(1) - b.slice(1)).map(k => P.equip[k]);
const shelf = () => { const p = packed(); return BAITS.filter(b => has(b.id) && !p.includes(b.id)) }, room = () => eq('box').holds - packed().length;
function setPack(ids) { for (const k of Object.keys(P.equip)) if (/^t\d+$/.test(k)) delete P.equip[k]; ids.forEach((id, i) => { P.equip['t' + i] = id }); if (!ids.includes(P.equip.bait)) P.equip.bait = ids[0] || 'bait0' }
// old: a save from before tackle boxes. The bait in use goes in first, then the best of the rest
function fixPack(old) {
  if (!has('box0')) P.owned.push('box0');
  let p = [...new Set(packed())].filter(id => has(id) && BAITS.some(b => b.id === id));
  if (!p.length && old) p = [P.equip.bait, ...BAITS.filter(b => has(b.id) && b.id !== P.equip.bait).sort((a, b) => b.cost - a.cost).map(b => b.id)].filter(id => has(id) && BAITS.some(b => b.id === id));
  setPack((p.length || !old ? p : ['bait0']).slice(0, eq('box').holds));
}
// put a bait on the line. If it was on the shelf and the box is full, it trades places with the one in use
function useBait(id) {
  const p = packed(), old = eq('bait');
  if (!p.includes(id)) { if (room() > 0) p.push(id); else { p[p.indexOf(old.id)] = id; toast(old.name + ' went back on your shelf at the Market.') } }
  P.equip.bait = id; setPack(p);
}
const openTo = (it, lvl = P.lvl) => opened(it, lvl, +P.equip.old || 0, +P.equip.xn || 0), unlocked = it => openTo(it);      // equip.old is the level this player had when the levels went from 10 to 40, and equip.xn when the game was rebalanced on 2026-12-31
const cap = () => has('cooler2') ? 20 : has('cooler') ? 10 : 5;
const freshPlayer = name => ({ name, av: 'jagger', coins: 0, xp: 0, lvl: 1, owned: ['pole0', 'reel0', 'bait0', 'box0'], equip: { pole: 'pole0', reel: 'reel0', bait: 'bait0', box: 'box0', t0: 'bait0', old: '0', xn: '0' }, bucket: [], log: {}, sess: '', turn: 0, made: Net.now(), seen: Date.now() });

const CROWD = 6, CROWDED = 'Six';                        // how many can be out at once. Each game in the game (basketball, darts, golf) is still for up to four
let P = null, pid = null, sess = null, joined = 0;      // the signed-in player
let scene = 'title', VW = 960, VH = 540, S = 1, T = 0;
let GF = null;                                          // the round of golf I'm playing, { s: the round, cam }. See golf.js. It waits here if I leave the course
let PK = null;                                          // my run at the bike park: { s: the run, see tricks.js, go: is it on, press: tapped since the last frame }
let GV = null;                                          // the room I'm in: { id: whose garage, or Coco's or the Market, r: its table, x, z, dir: 1 faces right, v: how far I'm turned away, go: walking }
const me = { x: HOME[0], y: HOME[1], dir: 'down', flip: false, mv: false, vx: 0, vy: 0, ph: 0, boat: 0, a: 0, sp: 0, cap: 0, seat: 0, crew: [] };      // boat: 0, or which one of BOATS I'm in, from 1, or RAFT for the pontoon. cap: who has the wheel (their `joined`), or 0 when I do. seat and crew: my place in it and who else is aboard. a: where its bow points. sp: how fast it's going
const seen = new Map();                                  // peer -> smoothed copy for drawing
let catches = 0, lastFish = null;

// ---------- pictures ----------
const IMG = Pics.IMG; let dressed = false;      // dressed: every picture the sign-in screen needs is here
const loading = Promise.all([Pics.all(Pics.START, 3), Promise.all((box('gg-known') || []).map(k => k && riderOf(k.av)).filter(av => Object.hasOwn(Wear.START, av)).map(av => Wear.need(av, 0)))]);
loading.then(() => { dressed = true }, () => {});
// what riding needs besides: it's fetched while someone types their name and PIN. Then the other places, see pictures.js
const riding = loading.then(() => Promise.all([Pics.all(Pics.RIDE, 3), ...Wear.first().map(f => Wear.get(f).done.then(ok => { if (!ok) throw new Error(f) }))]));
riding.then(() => { Pics.keep(Wear.here()); return Pics.rest() }).then(() => { Pics.keep(Wear.here()); return Pics.getAll() }).catch(() => {});
Season.set(Board.when(Date.now()).id.d);
for (const n of ['map', 'spots', 'markethouse', 'golfmap', 'pondmap', 'covemap', 'back', 'pondback', 'coveback', 'pondbank', 'covebank', 'autumnmap', 'autumnback', 'autumnbank', 'heritagemap', 'heritageback', 'pioneermap', 'roundmap', 'cover', 'court', 'park']) { const i = IMG[n]; Object.defineProperty(IMG, n, { get: () => i.complete && i.width ? Season.paint(n, i) : i }) }      // the season's own look

const unroll = (runs, n) => { const m = new Uint8Array(n); let i = 0, v = 0; for (const r of runs) { if (v) m.fill(1, i, i + r); i += r; v ^= 1 } return m };
for (const p of PLACES) { p.mask = unroll(p.runs, p.mw * p.mh); if (p.boats) p.boatMask = unroll(p.boats, p.mw * p.mh);
  if (!p.shop) continue; const [X, Y] = p.shop, z = p.z, box = (a, b, c, d, v) => { for (let y = b; y <= d; y += 2) for (let x = a; x <= c; x += 2) p.mask[(y >> 1) * p.mw + (x >> 1)] = v };
  box(X - 48 * z, Y - 44 * z, X + 63 * z, Y, 0); box(X - 36 * z, Y + 2, X + 28 * z, Y + 14 * z, 1); if (!PLACES.indexOf(p)) box(384, 116, 432, 129, 1) }      // bikes go around the Market, and may stop on its parking lot
let here = 0, fade = 0, landed = false; const place = () => PLACES[here];          // where I'm riding or fishing
for (const [a, b, c, d] of [[152, 320, 212, 338], [175, 336, 189, 358]]) for (let y = b >> 1; y <= d >> 1; y++) PLACES[0].mask.fill(1, y * MASK_W + (a >> 1), y * MASK_W + (c >> 1));      // the basketball court and its path
for (const [a, b, c, d] of [[690, 290, 770, 314], [716, 314, 734, 352], [467, 268, 512, 285], [468, 285, 540, 295], [857, 332, 873, 352]]) for (let y = b; y <= d; y += 2) for (let x = a; x <= c; x += 2) PLACES[0].mask[(y >> 1) * MASK_W + (x >> 1)] = 1;      // the bike park, and the short roads to it, to the garage and to Coco's
{ const R = [[572, 0], [572, 244], [568, 266], [558, 280], [547, 291], [541, 304], [540, 328], [536, 384], [535, 430]]; for (let i = 1; i < R.length; i++) { const [a, b] = R[i - 1], [c, d] = R[i], n = Math.ceil(Math.hypot(c - a, d - b)); for (let k = 0; k <= n; k++) { const X = lerp(a, c, k / n), Y = lerp(b, d, k / n); for (let y = -8; y <= 8; y += 2) for (let x = -8; x <= 8; x += 2) if (x * x + y * y < 70 && Y + y >= 0) PLACES[0].mask[(Y + y >> 1) * MASK_W + (X + x >> 1)] = 1 } } }      // the road past the garage and off the top, to Pioneer Park
for (let y = 1096; y <= 1128; y += 2) { const x = y < 1112 ? 1179 : y + 67; for (let i = -6; i <= 6; i += 2) PLACES[0].mask[(y >> 1) * MASK_W + (x + i >> 1)] = 1 }      // the way in to the golf course
const open = (x, y) => { const p = place(); return x >= 0 && x < p.w && (me.boat ? p.boatMask : p.mask)[(y >> 1) * p.mw + (x >> 1)] === 1 };
// how deep the water is here, 0 to 1. Only lakes for boats have it
const depth = (x = me.x, y = me.y) => { const p = place(); if (!p.wet) return 0; p.depths ??= Boat.depths(unroll(p.wet, p.mw * p.mh), p.mw, p.shoal, p.deep1); return p.depths[(y >> 1) * p.mw + (x >> 1)] || 0 };

// the riders are put together in wardrobe.js. name: a pose, see POSES there. o: { look: what they're wearing, paint: their bike's color, flip, k: how big }
const pose = name => Wear.POSES[name], spr = Wear.draw;
const paintNo = () => PAINTS.findIndex(p => p.id === P.equip.paint && has(p.id)) + 1, hatNo = () => Wear.worn(P, 'hat', has), lookNo = () => Wear.outfit(P, has);
function thing(ctx, name, x, y, w) { const f = FISHART[name], [sx, sy, sw, sh] = f || THG[name], k = w / sw, was = ctx.imageSmoothingEnabled; if (f) { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high' } ctx.drawImage(f ? IMG.fish : IMG.things, sx, sy, sw, sh, Math.round(x - w / 2), Math.round(y - sh * k / 2), Math.round(w), Math.round(sh * k)); ctx.imageSmoothingEnabled = was }
const made = {}, sheet = (w, h, draw) => { const c = el('canvas', { width: w, height: h }); draw(c.getContext('2d')); return c };
// bait and lure pictures: from the gear sheets, or pixel art from catalog.js with a dark outline, or the crankbait drawing in its own colors
const hatArt = id => { const h = HATS.find(h => h.id === id); return h && Wear.icon(h.f) };
const tackle = id => made[id] ??= hatArt(id) || (FINDART[id] ? sheet(FINDART[id][2], FINDART[id][3], x => x.drawImage(IMG.finds, ...FINDART[id], 0, 0, FINDART[id][2], FINDART[id][3])) : GEARART[id] ? sheet(GEARART[id][2], GEARART[id][3], x => x.drawImage(IMG.gear, ...GEARART[id], 0, 0, GEARART[id][2], GEARART[id][3])) : PIX[id] ? sheet(PIX[id][0].length + 2, PIX[id].length + 2, x => {
  const at = (X, Y) => PIX[id][Y]?.[X] && PIX[id][Y][X] !== '.';
  PIX[id].forEach((row, Y) => [...row].forEach((ch, X) => { if (at(X, Y)) { x.fillStyle = INK.k; x.fillRect(X, Y + 1, 3, 1); x.fillRect(X + 1, Y, 1, 3) } }));
  PIX[id].forEach((row, Y) => [...row].forEach((ch, X) => { if (at(X, Y)) { x.fillStyle = INK[ch]; x.fillRect(X + 1, Y + 1, 1, 1) } }));
}) : sheet(THG.lure[2], THG.lure[3], x => { x.drawImage(IMG.things, ...THG.lure, 0, 0, THG.lure[2], THG.lure[3]); if (id === 'bait4') { x.globalCompositeOperation = 'source-atop'; x.globalAlpha = .68; x.fillStyle = '#ffc81e'; x.fillRect(0, 0, 999, 999) } }));
// the red tackle box, recolored for each size
const boxArt = b => GEARART[b.id] ? tackle(b.id) : made[b.id] ??= sheet(THG.box[2], THG.box[3], x => {
  const put = () => x.drawImage(IMG.things, ...THG.box, 0, 0, THG.box[2], THG.box[3]); put();
  if (b.hue != null) { x.globalCompositeOperation = 'hue'; x.fillStyle = `hsl(${b.hue} 80% 50%)`; x.fillRect(0, 0, 999, 999); x.globalCompositeOperation = 'destination-in'; put() }
});
// the gray cooler, colored in for the big one
const coolArt = it => GEARART[it.id] ? tackle(it.id) : made[it.id] ??= sheet(THG.graybox[2], THG.graybox[3], x => {
  const put = () => x.drawImage(IMG.things, ...THG.graybox, 0, 0, THG.graybox[2], THG.graybox[3]); put();
  x.globalCompositeOperation = 'color'; x.fillStyle = `hsl(${it.hue} 75% 50%)`; x.fillRect(0, 0, 999, 999); x.globalCompositeOperation = 'destination-in'; put();
});
// a lure w wide with its middle at x,y. turn: 0 to 1, how far its blade or body has rolled
function drawLure(ctx, it, x, y, w, turn) {
  if (it.id === 'bait1' && !GEARART.bait1) {
    const k = w / 26, p = (X, Y, W, H, c) => { ctx.fillStyle = c; ctx.fillRect(x + X * k, y + Y * k, W * k, H * k) }, b = Math.max(.25, Math.abs(Math.cos(turn * Math.PI * 2)));
    p(-12, -1, 24, 2, '#141224'); p(-4, -3, 8, 6, '#141224'); p(-3, -2, 6, 4, '#e03a3a'); p(4, -3, 8, 6, '#141224'); p(5, -2, 3, 4, '#fff3d6'); p(8, -2, 3, 4, '#ffd23e');
    for (const [r, c] of [[5, '#141224'], [4, b > .6 ? '#ffffff' : '#aeb6c8']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x - 7 * k, y - 4 * k, r * k, r * .8 * k * b, -.4, 0, 7); ctx.fill() }
    return;
  }
  const im = tackle(it.id), h = w * im.height / im.width, a = turn * Math.PI * 2;
  ctx.save(); ctx.translate(Math.round(x), Math.round(y - (it.top && turn ? Math.abs(Math.sin(a)) * 8 : 0))); ctx.rotate(Math.sin(a) * .2); if (it.id === 'spoon') ctx.scale(1, .45 + .55 * Math.abs(Math.cos(a))); ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore();
}
function text(s, x, y, size = 16, c = '#fff3d6', al = 'center') {
  g.font = `400 ${Math.round(size * 1.22)}px 'Jersey 20','Trebuchet MS',sans-serif`; g.textAlign = al; g.lineJoin = 'round'; g.lineWidth = size / 3.4; g.strokeStyle = '#141224'; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y);
}
function boxy(x, y, w, h, c, edge = '#fff3d6') { x |= 0; y |= 0; g.fillStyle = '#141224'; g.fillRect(x - 6, y - 6, w + 12, h + 12); g.fillStyle = edge; g.fillRect(x - 3, y - 3, w + 6, h + 6); g.fillStyle = c; g.fillRect(x, y, w, h) }

// ---------- sound ----------
// how it's all made, and the tune for each place, is in sound.js
const tone = Sound.tone;
const tune = (n, gap = .09, type = 'square') => n.forEach((f, i) => tone(f, .16, .07, type, i * gap));

// ---------- little messages ----------
const later = [];                                      // notices wait while a catch is being held up, so nothing covers it
function toast(msg, ms = 2600) { if (P && scene === 'lake' && F.st === 'yay' && later.length < 6) return later.push([msg, ms]); const p = document.createElement('p'); p.textContent = msg; $('toasts').append(p); while ($('toasts').children.length > 3) $('toasts').firstChild.remove(); setTimeout(() => p.remove(), ms) }
const setText = (el, s) => { if (el.textContent !== s) el.textContent = s };
Store.onStatus = s => setText($('save'), s);

function save() { if (!P) return; P.seen = Date.now(); P.at = [Math.round(me.x), Math.round(me.y)]; shareGarage(); const mine = sess; return Store.save(pid, P).then(ok => { if (ok === false && sess === mine) setText($('save'), 'This device can\'t save right now. Switch player and sign in again.'); return ok }) }
// a finished game of anything but fishing: earn.js says what it's worth. did: what today's challenges should know about it. Returns the pay, to show with paidLine
function payFor(kind, shares, did) { if (did && shares > 0) dailyDid(did); const w = Earn.pay(P.equip.xa, today1(), kind, shares, P.lvl); if (!w.coins) return w; P.equip.xa = w.s; P.coins += w.coins; gainXp(w.xp); hud(); save(); return w }
const paidLine = (w, xp = 0) => w?.coins > 0 && el('p', { cls: 'goals' }, `+${w.coins} coins, +${w.xp + xp} XP.${w.last ? ` That's ${Earn.FULL} today, so the next ones pay less until midnight.` : w.k < 1 ? ' Full pay is back at midnight.' : ''}`);
// XP for the time spent playing, by the minute. earn.js says how much. Standing around, menus and riding about don't count, and neither does a game nobody is pressing anything in
const PT = { who: null, at: 0, press: -1e9, table: -1e9, busy: 0, secs: 0, shares: 0, xp: 0, mins: 0 };      // press, table and busy: when I last pressed something, had a bet running, and was playing at all. xp and mins: paid, but not told yet
for (const t of ['pointerdown', 'keydown']) addEventListener(t, e => { if (!e.repeat) PT.press = performance.now() }, true);
const betting = () => SL.on && (SL.spin || SL.game) || BJ.t && BJ.staked && !BJ.paid || TH.t && TH.staked && !TH.paid || PW.t && PW.staked && !PW.paid || RL.on && RL.ph && RL.staked || CR.on && CR.ph && CR.res?.stake;
function doing(now) {                                     // how many shares a minute of what I'm doing is worth
  if (now - PT.press > Earn.IDLE * 1000 || panelKind && panelKind !== 'catch') return 0;
  if (scene === 'lake') return F.st === 'idle' ? 0 : Earn.PLAY; if (scene === 'ride') return racing() ? Earn.PLAY : 0; if (scene === 'court') return HC.m && !HC.end ? Earn.PLAY : 0;
  if (scene === 'park') return PK?.go ? Earn.PLAY : 0; if (scene === 'golf') return GF?.s && GF.s.st !== 'done' ? Earn.PLAY : 0; if (scene === 'sport') return SP.m && !SP.end ? Earn.PLAY : 0; if (scene !== 'garage') return 0;
  if (now - PT.table < Earn.TABLEREST * 1000 && (SL.on || cardsOn())) return Earn.TABLE; return PG.g && !PG.g.over || DG.m && !DG.end ? Earn.PLAY : 0;
}
function playStep() {
  const now = performance.now(), d = Math.min(1, (now - PT.at) / 1000); PT.at = now; if (PT.who !== pid) Object.assign(PT, { who: pid, table: -1e9, busy: now, secs: 0, shares: 0, xp: 0, mins: 0 });
  if (betting()) PT.table = now; const n = doing(now);
  if (n) { PT.busy = now; PT.secs += d; PT.shares += n * d; if (PT.secs >= 60) { const w = Earn.minute(P.equip.xm, today1(), PT.shares / PT.secs, P.lvl); PT.secs = PT.shares = 0; P.equip.xm = w.s; PT.xp += w.xp; PT.mins++; gainXp(w.xp); hud(); save(); if (w.last) toast(`That's ${Earn.HOURS} hours of play today. Time pays less XP until midnight, but catches and wins pay as always.`, 6000) } }
  if (PT.mins >= 5 || PT.mins && now - PT.busy > 15000 && !panelKind) { toast(`+${PT.xp} XP for ${PT.mins} minute${PT.mins > 1 ? 's' : ''} of play`, 3500); PT.xp = PT.mins = 0 }
}
// at the last level it goes toward stars, see stars.js
function gainXp(n) {
  let up = false; if (P.lvl < TOP) { P.xp += n; n = 0; while (P.lvl < TOP && P.xp >= need(P.lvl)) { P.xp -= need(P.lvl); P.lvl++; up = true } }
  const star = P.lvl >= TOP ? Stars.gain(P, n) : { got: 0 }, won = up || star.got ? Stars.claim(P) : [];
  if (star.got) { tune([523, 659, 784, 1047, 1319, 1568], .1); App.buzz([40, 40, 80]); toast(`A new star! You have ${Stars.count(Stars.read(P.equip))} now. +${star.pay} coins`, 5000); hud(); onBoard(b => { saveBoard(); for (const m of Board.check(b, Date.now())) toast('Achievement: ' + m.n + '!', 5000) }) }
  if (up) {
    tune([523, 659, 784, 1047, 1319], .1); toast('Level ' + P.lvl + '!' + (P.lvl === TOP ? ' That\'s the last level. From here on, XP earns stars.' : ''), 4000);
    const f = Object.values(FISH).filter(f => f.lvl === P.lvl && !openTo(f, P.lvl - 1)).map(f => f.name), n2 = Object.values(GEAR).flatMap(k => k.items).filter(i => i.lvl === P.lvl && !has(i.id) && !openTo(i, P.lvl - 1)).length;
    if (f.length) toast(f.join(' and ') + ' will bite now.', 5000);
    for (const p of PLACES) if (p.lvl === P.lvl && !openTo(p, P.lvl - 1)) toast(`${p.water} is open! ${p.how}`, 6000);
    if (n2) toast(n2 + (n2 > 1 ? ' new items' : ' new item') + ' unlocked at the Market.', 5000);
  }
  giftNews(won);
}
// prizes that were just handed over, and where to put them on
function giftNews(l) {
  if (!l.length) return; const bike = l.every(i => PAINTS.includes(i)), worn = l.every(i => !PAINTS.includes(i));
  toast(`${l.length > 1 ? `${l.length} gifts` : 'A gift'} for you: ${list(l.map(i => i.name + (PAINTS.includes(i) ? ' for your bike' : '')), 3)}! ${bike ? 'June has it' : worn ? 'Coach Abbott has ' + (l.length > 1 ? 'them' : l[0].name.endsWith('s') ? 'them' : 'it') : 'Coach Abbott and June have them'} at the Market.`, 8000);
}

// ---------- small DOM builder: text always goes in as text ----------
function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) k === 'on' ? e.addEventListener(tag === 'form' ? 'submit' : 'click', v) : k === 'cls' ? e.className = v : k in e && k !== 'list' ? e[k] = v : e.setAttribute(k, v);
  e.append(...kids.filter(k => k != null && k !== false)); return e;
}
const panel = $('panel');
let panelKind = '';
function show(kind, ...kids) { const top = panelKind === kind ? panel.scrollTop : 0; panelKind = kind; panel.className = kind; panel.dataset.lob = ''; panel.replaceChildren(...kids); panel.scrollTop = top; stopInput() }
function hide() { panelKind = ''; panel.replaceChildren(); panel.className = ''; cv.focus({ preventScroll: true }) }
function faceCanvas(av, look) { const c = el('canvas', { width: 60, height: 60 }); drawFace(c, av, look); return c }
function drawFace(c, av, look) { const x = c.getContext('2d'); x.clearRect(0, 0, 60, 60); Wear.face(x, av, look, 0, 0, 60) }

// ---------- signing in ----------
const VERSION = document.currentScript?.src.match(/v=(\d+)/)?.[1];      // the ?v= number in index.html, so it's always the version this page really has
// under the sign-in screens: how many are playing right now, and the version
const outLine = el('p', { id: 'out', role: 'status' }), startFoot = () => { Net.watchOut(); showOut(); return el('div', { cls: 'foot' }, outLine, VERSION && el('p', {}, 'Version ' + VERSION)) };
function showOut() { const n = Net.on ? Net.out : null; setText(outLine, n === null ? navigator.onLine === false ? 'You\'re offline' : '' : !n ? 'Nobody is playing right now' : n >= CROWD ? `Full, ${CROWD} of ${CROWD} playing` : `${n} of ${CROWD} playing right now`); outLine.classList.toggle('some', n > 0) }
Net.onOut = () => { if (scene === 'title') showOut() }; for (const e of ['online', 'offline']) addEventListener(e, () => Net.onOut());
// Erick's title picture, with the logo in it. One element for every sign-in screen, so it never blinks when a screen is drawn again
const titleArt = el('h1', { cls: 'art' }, el('img', { src: 'img/title.webp?v=' + VERSION, width: 1241, height: 679, alt: 'Grandview Games' }));
let slow = false;
const known = () => (box('gg-known') || []).filter(k => typeof k?.name === 'string');   // players who have signed in on this device
function remember() { const k = { name: P.name, av: P.av, lvl: P.lvl, coins: P.coins }; box('gg-known', [k, ...known().filter(o => o.name.toLowerCase() !== k.name.toLowerCase())].slice(0, 6)) }
function titleScreen() {
  scene = 'title'; clearDarts(); clearPool(); clearBJ(); clearRL(); SL.on = false; GV = PK = GF = null; HC.m = HC.foe = HC.wait = HC.ask = HC.lob = null; HC.who = []; HC.duo = false; $('hud').hidden = $('bb').hidden = $('bBack').hidden = true; setText($('hint'), '');
  const win = el('div', { cls: 'win' });
  if (Store.error) win.append(el('p', { cls: 'err' }, Store.error), el('button', { on: () => location.reload() }, 'Reload'));
  else if (!Store.ready) win.append(el('p', {}, slow ? 'Still connecting. Check your connection if this doesn\'t finish.' : 'Connecting…'));
  else {
    const list = known();
    if (list.length) win.append(el('h2', {}, 'Who\'s playing?'), el('div', { cls: 'list' }, ...list.map(p =>
      el('button', { cls: 'pl', on: () => signInScreen(p.name) }, faceCanvas(riderOf(p.av)), el('span', {}, p.name, el('small', {}, `Level ${p.lvl | 0}, ${p.coins | 0} coins`))))));
    else win.append(el('p', {}, 'Pick a name and a PIN. Your level, coins and gear are saved under that name, on any phone or computer.'));
    win.append(el('div', { cls: 'rowb' }, el('button', { on: newScreen }, 'New player'), el('button', { cls: 'alt', on: () => signInScreen('') }, list.length ? 'Someone else' : 'I\'ve played before'), el('button', { cls: 'alt', on: () => riding.catch(() => {}).then(() => { if (scene === 'title' && !P) helpScreen(0) }) }, 'How to play'), canInstall() && el('button', { cls: 'alt', on: installScreen }, 'Put it on your home screen')));
  }
  win.append(Store.ready ? startFoot() : el('div', { cls: 'foot' }, el('p', {}, 'Version ' + VERSION)));
  show('title', el('div', { cls: 'start' }, titleArt, win));
}
// the PINs people try first: all one number, a pair twice, counting up or down, and years
const easyPin = p => /^(\d)\1*$/.test(p) || /^(\d\d)\1+$/.test(p) || /^(19|20)\d\d$/.test(p) || '01234567890'.includes(p) || '09876543210'.includes(p) || p === '2580';
const pinProblem = (p, isNew) => !/^\d{4,8}$/.test(p) ? 'The PIN needs 4 to 8 numbers.' : isNew && easyPin(p) ? 'That PIN is too easy to guess. Mix up the numbers.' : '';
const pinField = (id = 'pin') => el('input', { id, type: 'password', inputMode: 'numeric', autocomplete: 'off', maxLength: 8, pattern: '[0-9]{4,8}', required: true });
const nameField = () => el('input', { id: 'name', maxLength: 14, autocomplete: 'off', autocapitalize: 'words', spellcheck: false });
// one form for both: sign in, or make a new player
function nameForm(isNew, known) {
  const err = el('p', { cls: 'err', role: 'alert' }), name = known ? null : nameField(), pin = pinField(), go = el('button', { type: 'submit' }, isNew ? 'Next' : 'Sign in');
  if (isNew) name.placeholder = 'A nickname is fine';
  show('title', el('div', { cls: 'start form' }, titleArt, el('form', { cls: 'win', noValidate: true, on: async e => {
    e.preventDefault(); if (go.disabled) return;
    const n = known || name.value.normalize('NFKC').trim().replace(/\s+/g, ' ');
    if (!n) { err.textContent = 'Type a name first.'; return name.focus() }
    if (isNew && Names.problem(n)) { err.textContent = Names.problem(n); return name.focus() }
    if (pinProblem(pin.value, isNew)) { err.textContent = pinProblem(pin.value, isNew); return pin.focus() }
    go.disabled = true; err.textContent = '';
    try {
      const id = await Store.signIn(n, pin.value, isNew);
      let d; try { d = await openSave(id) } catch { Net.quit(); Store.signOut(); throw new Error('Can\'t reach your saved progress. Check the connection and try again.') }
      try { await riding } catch { Net.quit(); Store.signOut(); throw new Error('Some pictures didn\'t load. Reload the page to try again.') }
      if (Store._new === id && await Store.taken(id, n)) { Net.quit(); await Store.undo(); throw new Error('Someone already plays as ' + n + ', or a name that looks the same. Pick another name.') }
      return Store.clash ? clashScreen(id, Store.clash, d => avatarScreen(id, d)) : avatarScreen(id, d || freshPlayer(n));
    } catch (e) { err.textContent = e.message; pin.value = ''; pin.focus() }
    go.disabled = false;
  } }, el('h2', {}, isNew ? 'New player' : known ? 'Hi, ' + known : 'Welcome back'), name && el('label', {}, 'Name', name), el('label', {}, isNew ? 'Make up a PIN, 4 to 8 numbers' : 'Your PIN', pin),
    isNew && el('p', { cls: 'soft' }, 'Everyone playing can see the name, so use a nickname, not your full name. You need the name and PIN to play on another phone. Don\'t use the PIN from a phone or a bank card, and don\'t share it.'), err,
    el('div', { cls: 'rowb' }, go, el('button', { type: 'button', cls: 'alt', on: titleScreen }, 'Back')), startFoot())));
  (name || pin).focus();
}
const signInScreen = name => nameForm(false, name), newScreen = () => nameForm(true);
// a player's save, and who else is out
async function openSave(id) { const l = Store.local || Net.listen(), d = await Store.load(id); if (Store.local) Net.quit(); else await l; return d }
// The same player went on without a connection here and somewhere else too. Two saves can't be put together, so they pick one. done gets the one they keep
function clashScreen(id, w, done) {
  const err = el('p', { cls: 'err', role: 'alert' }), far = p => [Stars.whole(p), p.xp, p.coins], a = far(w.here), b = far(w.there), i = a.findIndex((v, n) => v !== b[n]), best = i < 0 || a[i] > b[i];
  const row = (d, here) => el('div', { cls: 'it goal' + (here === best ? ' try' : '') }, el('div', {}, el('b', {}, here ? 'This device, offline' : 'Your other device'), el('p', {}, `${Stars.say(Stars.whole(d))}, ${fine(d.coins)} coins`), el('p', { cls: 'soft' }, `${here === best ? 'Further along. ' : ''}Last played ${new Date(d.seen).toLocaleString('en-US', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })}.`)),
    el('button', { cls: here === best ? '' : 'alt', on: async () => { const l = [...panel.querySelectorAll('button')]; for (const q of l) q.disabled = true; try { await done(await Store.choose(id, here), here) } catch { err.textContent = 'Can\'t connect right now. Nothing was changed. Try again in a moment.'; for (const q of l) q.disabled = false } } }, 'Keep this'));
  const l = [row(w.here, true), row(w.there, false)]; if (!best) l.reverse(); if (P) tone(520); $('toasts').replaceChildren();
  show('menu', el('div', { cls: 'win clash' }, el('h2', {}, 'Which progress do you want to keep?'), el('p', {}, `${w.there.name} was played on this device without a connection, and on another device too. The two can't be added together, so the one you don't keep is replaced.`), ...l, err,
    el('div', { cls: 'rowb' }, el('button', { cls: 'alt', on: () => P ? hide() : leave() }, P ? 'Decide later' : 'Back'))));
}
function avatarScreen(id, d) {
  // one at a time, so any number of riders fits. Arrows, arrow keys or a swipe go to the next one, and around at the ends
  const creator = id === CREATOR, all = creator ? [...CREW, 'erick'] : CREW; let pick = creator && d.lvl < TOP ? 'erick' : riderOf(d.av, id), from = null; d.av = pick; const mine = Wear.outfit(d, i => d.owned.includes(i) || HATS.some(h => h.free && h.id === i)); Wear.need(pick, mine).then(() => draw()); const err = el('p', { cls: 'err', role: 'alert' });
  const c = el('canvas', { width: 180, height: 200 }), who = el('b', { 'aria-live': 'polite' }), count = el('small', {});
  const flip = by => { pick = all[(all.indexOf(pick) + by + all.length) % all.length]; tone(520); draw() };
  const arrow = (by, id, label, sign) => el('button', { type: 'button', id, 'aria-label': label, on: () => flip(by) }, sign);
  const row = el('div', { cls: 'avs' }, arrow(-1, 'avPrev', 'Previous avatar', '◀'), el('div', {}, c, who, count), arrow(1, 'avNext', 'Next avatar', '▶'));
  const draw = () => { const x = c.getContext('2d'); x.clearRect(0, 0, 180, 200); spr(x, pick, 'front', 90, 190, { look: pick === d.av ? mine : 0 }); setText(who, AVATARS[pick].name); setText(count, `${all.indexOf(pick) + 1} of ${all.length}`); row.dataset.n = all.indexOf(pick) + 1 };
  row.addEventListener('pointerdown', e => { from = e.clientX }); row.addEventListener('pointercancel', () => { from = null });
  row.addEventListener('pointerup', e => { const by = from === null ? 0 : e.clientX - from; from = null; if (Math.abs(by) > 40) flip(by < 0 ? 1 : -1) });
  row.addEventListener('keydown', e => { const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (by) { e.preventDefault(); flip(by) } }); draw();
  const go = el('button', { on: async () => { go.disabled = true; d.av = pick; if (!await enter(id, d, err)) go.disabled = false } }, 'Start riding');
  show('title', el('div', { cls: 'win' }, el('h2', { cls: 'mid' }, 'Select your avatar'), row, el('p', { cls: 'soft' }, `${Stars.say(Stars.whole(d))}, ${d.coins} coins. Your gear, coins and level come with you whichever avatar you pick.`), err,
    el('div', { cls: 'rowb' }, go, el('button', { cls: 'alt', on: () => leave() }, 'Back'))));
}
// whoever rides in someone else's pontoon goes where it goes
const playing = () => { const m = new Map(); for (const o of Net.others()) if (o.id !== pid && !m.has(o.id)) m.set(o.id, o); const all = [...m.values()]; for (const o of all) if (o.boat === RAFT && o.cap) { const c = o.cap === joined ? me.boat === RAFT && !me.cap && here === o.place && me : all.find(q => q.joined === o.cap && atWheel(q) && q.place === o.place); if (c) for (const k of ['x', 'y', 'dir', 'flip', 'mv']) o[k] = c[k] } return all };
// Erick made the game and has all of it, whatever gets added later too. Lost lures come back the next time
function everything() {
  if (P.lvl < TOP) delete P.equip.paint; for (const k of ['pole', 'reel', 'box', 'boat']) { const it = GEAR[k].items.at(-1); if (!has(it.id)) P.equip[k] = it.id }      // the newest best is put to use once, and after that it's their choice
  if (P.lvl < TOP) { P.lvl = TOP; P.xp = 0 } const all = [...Object.values(GEAR).flatMap(k => k.items.map(i => i.id)), ...PAINTS.map(p => p.id), ...HATS.map(h => h.id), ...Wear.all(), ...PLAQUES.map((_, i) => 'wall' + (i + 1)), ...Garage.all(), ...Aquarium.all()]; P.owned = [...new Set([...P.owned, ...all])];
}
async function enter(id, d, err, resume) {
  pid = id;
  if (playing().length >= CROWD) { err.textContent = CROWDED + ' players are already out riding. Try again when someone leaves.'; pid = null; return false }
  P = Object.assign(freshPlayer(d.name), JSON.parse(JSON.stringify(d))); P.equip = Object.assign(freshPlayer('').equip, d.equip); if (!d.equip?.t0) delete P.equip.t0; if (!d.equip?.old) P.equip.old = String(P.lvl); if (!d.equip?.xn) P.equip.xn = String(P.lvl); P.av = riderOf(P.av, id); if (id === CREATOR) everything(); fixPack(!d.equip?.box); const gifts = Stars.claim(P);
  const log = JSON.parse(JSON.stringify(P.log)); sess = P.sess = resume || uid(); if (!Store.local && Store._last !== sess) P.turn = (P.turn || 0) + 1;   // the rules let only the newest turn save, one higher than the last. Without a connection it waits for backStep
  joined = Net.now(); Net.begin(sess);      // the server's clock: the rules refuse a made-up time
  const mine = sess; Object.assign(BACK, { at: 0, wait: 5, log, told: false }); if (Store.local) { save(); setTimeout(() => P && sess === mine && Store.local && toast('You\'re offline. Your progress stays on this device and is saved when the connection is back.', 7000), 1500) } else goOnline(log); remember();
  { const S = Season.of(Board.when(Date.now()).id.d), k = 'gg-season', v = S + new Date().getFullYear(); try { if (localStorage.getItem(k) !== v) { localStorage.setItem(k, v); setTimeout(() => P && toast(Season.LIST[S].hello, 8000), 2500) } } catch {} }
  if (!P.equip.santa) { P.equip.santa = '1'; save(); setTimeout(() => P && toast('You got a Santa hat! Put it on at the clothes counter in the Market.', 9000), 4000) }      // Erick's present to every player, said once
  if (gifts.length) setTimeout(() => P && sess === mine && giftNews(gifts), 3000);
  goTo(0); Object.assign(me, { x: HOME[0], y: HOME[1], dir: 'down', mv: false }); catches = 0; lastFish = null; F.st = 'idle';
  C = R = lineup = null; said.clear(); emoted = 0; $('emotes').hidden = true; invited.clear(); called.clear(); const cup = Cup.load(P.equip.cup, Net.now()); if (cup) cupJoin(cup.at, cup.k, cup.s); else delete P.equip.cup;      // back in the one I was in
  scene = 'ride'; Net.unwatchOut(); $('hud').hidden = false; hide(); hud(); tune([392, 523, 659, 784]); if (!d.sess) helpScreen(0);      // the first time out
  if (d.sess) toast(P.bucket.length ? 'Welcome back, ' + P.name + '!' : 'Ride to Grandview Pond and catch some fish, ' + P.name + '!', 4500);
  return true;
}
// saves, then listens for this player starting somewhere else, coins that are waiting and the Leader Board
function goOnline(log) { const id = pid, mine = sess; return Promise.resolve(save()).then(ok => { if (sess !== mine) return false; Store.watch(id, mine); Store.watchWon(id); WON.at = T + 6; WON.left = CPUMOST; joinBoard(log); return ok !== false }) }
// Playing without a connection, this waits for it to come back. Then whatever happened here is saved, unless the same player went on somewhere else too: then they choose, once they're on the bike with nothing open
const BACK = { at: 0, wait: 5, busy: false, log: null, told: false };
async function backStep() {
  if (!P || !Store.local || !Net.on || BACK.busy || T < BACK.at) return; BACK.busy = true; const id = pid, mine = sess;
  const go = w => {
    Store.join(w); P.turn = w.there ? w.there.turn + (w.there.sess === sess ? 0 : 1) : 1; if (!w.there) P.made = Net.now(); const now = Net.now(); if (joined > now || joined < P.made) joined = now;      // a phone's own clock can be wrong
    Net.begin(sess); Net.listen(); return goOnline(BACK.log).then(ok => { if (ok && sess === mine) toast('You\'re back online. Your progress is saved.', 5000) });
  };
  try {
    save(); const w = await Store.back(); if (!w || pid !== id || sess !== mine) return;
    if (w.kind === 'mine' || w.kind === 'new' && w.d) return void go(w);
    if (w.kind === 'new') return;
    if (scene !== 'ride' || panelKind || me.boat || racing() || waiting()) { if (!BACK.told) { BACK.told = true; toast('You\'re back online, but you also played on another device. Get back on your bike to sort out your progress.', 9000) } BACK.wait = 3; return }
    // who's out is asked first, so from join to enter nothing can come in between and save the old progress over the new
    await Net.listen(); if (pid !== id || sess !== mine) return;
    if (w.kind === 'theirs') { const v = await Store.back(); if (v?.kind === 'theirs' && pid === id && sess === mine && scene === 'ride' && !panelKind) { const err = {}; Store.join(v); if (await enter(id, v.d, err)) toast('You\'re back online. This is your progress from your other device.', 6000); else leave(err.textContent) } return }
    BACK.told = true; BACK.wait = 120; clashScreen(id, w, async (d, here) => { if (pid !== id || sess !== mine) return; if (here) { hide(); return go({ kind: 'mine', there: { sess: Store._last, turn: d.turn } }) } Store.join({ kind: 'theirs', d, there: d }); const err = {}; if (!await enter(id, d, err)) leave(err.textContent) });
  } catch (e) { if (e.message === 'pin' && pid === id) { BACK.wait = 1e9; toast('You\'re back online, but your PIN didn\'t work. Tap Save and quit in the menu, then sign in again.', 12000) } }
  finally { BACK.busy = false; BACK.at = T + BACK.wait; BACK.wait = Math.min(BACK.wait * 1.5, BACK.wait > 1e6 ? 1e9 : 30) }
}
function leave(msg, cls = 'err') { if (P) { remember(); if (TH.t) clearTH(); if (BJ.t) clearBJ(); if (RL.on) clearRL(); if (CR.on) clearCR(); if (PW.t) clearPW() } Net.quit(); Store.signOut(); P = null; pid = sess = null; LB.me = null; LB.log = null; LB.wait = []; titleScreen(); if (msg) panel.querySelector('.win')?.prepend(el('p', { cls }, msg)) }
Store.onChange = () => { if (scene === 'title' && dressed) titleScreen() };
// the same player started somewhere else: stop here, so two devices can't overwrite each other
Store.onKick = () => { if (P) { const ahead = Store.ahead(pid); Store.drop(); leave(ahead ? 'You played on another device while this one had no connection. Sign in to pick which progress to keep.' : 'You started playing on another device, so this one stopped. Your progress is safe there.') } };

// ---------- Leader Board ----------
// me: this player's record. all: everyone's, as last read. wait: what happened before the record was here
const LB = { me: null, all: {}, at: 0, log: null, wait: [], busy: null, cat: 'points', per: 'a', err: false };
function readBoard() {
  return LB.busy ??= Store.board().then(all => {
    LB.all = Object.fromEntries(Object.entries(all).map(([id, r]) => [id, Board.clean(r, Date.now())]).filter(([, r]) => r)); for (const id in LB.all) LB.all[id].av = riderOf(LB.all[id].av, id); LB.at = Date.now(); LB.err = false; if (LB.me) LB.all[pid] = LB.me; return true;
  }).catch(() => { LB.err = true; return false }).finally(() => { LB.busy = null });
}
// only the record of the player whose garage I'm in
function readOwner() {
  const v = GV; if (!v || !someones() || v.id === pid || v.busy) return; v.busy = true; v.read = Date.now();
  Store.record(v.id).then(r => { const c = r && Board.clean(r, Date.now()); if (c) LB.all[v.id] = { ...c, av: riderOf(c.av, v.id) } }).catch(() => {}).finally(() => { v.busy = false });
}
async function joinBoard(log) {
  const who = sess; LB.log = log; if (!await readBoard() || sess !== who || LB.me) return;
  const was = LB.all[pid]?.g || {}; LB.me = LB.all[pid] = Board.join(LB.all[pid], { ...P, lvl: Stars.whole(P) }, sess, log, Date.now()); saveBoard();
  const got = Board.MEDALS.filter(m => LB.me.g[m.id] && !was[m.id]); if (got.length) toast('Achievement: ' + list(got.map(m => m.n), 2) + '!', 5000);
  for (const f of LB.wait.splice(0)) f(LB.me); hangWall(); shareGarage();
}
function saveBoard() { LB.me.up = Date.now(); LB.me.lv = Stars.whole(P); return Store.saveBoard(pid, LB.me) }
// do something to this player's record, now or as soon as it's here
function onBoard(f) { if (LB.me) f(LB.me); else { LB.wait.push(f); if (LB.log && !LB.busy) joinBoard(LB.log) } }
function boardCatch(f) {
  const c = { k: f.k, lb: f.lb, bait: P.equip.bait, hold: setup(f.k).hold }, log = P.log, now = Date.now();
  onBoard(b => {
    f.won = Board.land(b, c, Object.entries(LB.all).filter(([id, r]) => id !== pid && !r.test).map(([, r]) => Board.clean(r, now)), log, now); saveBoard();
    for (const m of f.won.got) toast('Achievement: ' + m.n + '!', 5000); if (f.won.got.length) tune([659, 784, 988, 1319], .08); if (Date.now() - LB.at > 300000) readBoard();
  });
}
const boardLose = (why, f) => onBoard(b => { Board.lose(b, why, f); saveBoard() });

// ---------- HUD ----------
function hud() {
  if (!P) return;
  drawFace($('face'), P.av, lookNo()); setText($('hName'), P.name); const st = Stars.of(Stars.whole(P)), goal = P.lvl >= TOP ? Stars.XP : need(P.lvl); setText($('hLvl'), 'Level ' + P.lvl + (st ? ' ★' + st : '')); $('xp').firstChild.style.width = Math.min(100, P.xp / goal * 100) + '%'; $('xp').setAttribute('aria-label', `${Stars.say(Stars.whole(P))}, ${P.xp} of ${goal} experience`);
  setText($('hCoins'), P.coins + ' coins'); setText($('hBucket'), `Fish ${P.bucket.length}/${cap()}`);
}
function mini() {
  if (!Pics.have([place().map])) return;
  const c = $('mini'), x = c.getContext('2d'), p = place(), k = Math.min(c.width / p.w, c.height / p.h), ox = Math.round((c.width - p.w * k) / 2); x.fillStyle = Season.id === 'winter' ? '#c9d6e8' : '#0c3a12'; x.fillRect(0, 0, c.width, c.height); x.drawImage(IMG[p.map], ox, 0, Math.round(p.w * k), Math.round(p.h * k));
  const dot = (px, py, col, r = 3) => { px += ox / k; x.fillStyle = '#141224'; x.fillRect(px * k - r - 1.5, py * k - r - 1.5, r * 2 + 3, r * 2 + 3); x.fillStyle = col; x.fillRect(px * k - r, py * k - r, r * 2, r * 2) };
  if (p.market) dot(...p.market, '#dd1322'); if (p.fish) dot(...p.fish, '#fff3d6'); for (const q of Object.values(p.market && p.dry ? Fields.AT : {})) dot(q.x, q.y, q.c); if (p.dock) dot(...p.dock, '#36c5d8'); if (p.garage) dot(p.garage.x, p.garage.y, '#78a6ee'); if (!here) { dot(COURT.x, COURT.y, '#ff8a3b'); dot(PARK.x, 300, '#c98dff'); dot(GOLF.x, 1140, '#2fd6a0'); dot(Coco.AT.x, 296, '#3aa8f2') } for (const w of place().ways) dot(clamp(w.x, 40, p.w - 40), clamp(w.y, 40, p.h - 40), '#ffd23e');
  Folk.LIST.forEach((q, i) => { if (q.at !== here) return; const e = errand(i); if (bringing(i) || ready(e) || e && !e.on && !e.shut) dot(q.x, q.y, '#4fd04a', 2.5) }); for (const e of errands()) if (lost(e) && e.q.in === here && T % 1 < .6) dot(...lostAt(e.q), '#ffffff', 2.5);
  for (const o of playing()) if (alongside(o)) dot(o.x, o.y, AVATARS[o.av].c);
  if (racing() || waiting()) dot(...Race.COURSES[R.c].gates[R.gate], '#ffd23e', 5);
  if (T % 1 < .75) dot(me.x, me.y, AVATARS[P.av].c, 4);
  const q = c.width / 150, X = c.width - 19 * q, Y = 19 * q; x.fillStyle = '#141224'; x.beginPath(); x.arc(X, Y, 16 * q, 0, 7); x.fill(); x.fillStyle = sky.dark > .5 ? '#dfe5f0' : sky.warm > .3 ? '#ff9a3c' : '#ffd23e'; x.beginPath(); x.arc(X, Y, 9 * q, 0, 7); x.fill();      // the sky now
  if (sky.dark > .5) { x.fillStyle = '#141224'; x.beginPath(); x.arc(X + 5 * q, Y - 3 * q, 8 * q, 0, 7); x.fill() }
  if (sky.wx !== 'clear') { x.fillStyle = '#dfe5f0'; for (const [a, b, k] of [[-5, 1, 5], [1, -2, 6], [6, 2, 4]]) { x.beginPath(); x.arc(X + a * q, Y + b * q, k * q, 0, 7); x.fill() } x.fillStyle = sky.wx === 'rain' ? '#6fb4ff' : '#97a1b5'; for (const a of [-5, 0, 5]) sky.wx === 'rain' ? x.fillRect(X + a * q, Y + 7 * q, 2 * q, 5 * q) : x.fillRect(X - 9 * q, Y + (6 + a * .6 + 2) * q, 18 * q, 1.5 * q) }
}

// ---------- the Market: turn in fish, shop ----------
let tab = 'sell';
// the Leader Board tab
// Erick's medal, tinted to the medal's color, with its symbol or number in the middle. Not won yet: all in dark blue
function medal(m, got) {
  const c = el('canvas', { width: 128, height: 120, 'aria-hidden': 'true' }), x = c.getContext('2d'), [X, Y, w, h] = FINDART.medal, k = .77, cut = 32, y0 = 1, H = (h - cut) * k, cy = y0 + (118 - cut) * k, round = (r, f) => { x.save(); x.beginPath(); x.arc(64, cy, r, 0, 7); x.clip(); f(); x.restore() }, wash = (mode, col) => { x.globalCompositeOperation = mode; x.fillStyle = col; x.fillRect(0, 0, 128, 120); x.globalCompositeOperation = 'source-over' };
  x.imageSmoothingQuality = 'high'; const big = () => x.drawImage(IMG.finds, X, Y + cut, w, h - cut, 64 - w * k / 2, y0, w * k, H); big();
  if (got && m.c !== '#ffd23e') { const d = sheet(128, 120, q => q.drawImage(c, 0, 0)); round(56, () => { wash('saturation', '#808080'); wash('multiply', m.c); wash('screen', m.c + '55') }); x.globalCompositeOperation = 'destination-in'; x.drawImage(d, 0, 0); x.globalCompositeOperation = 'source-over' }
  round(33, () => { x.fillStyle = got ? '#2a143088' : '#00000044'; x.fillRect(0, 0, 128, 120) });
  const at = FINDART['g-' + m.art];
  if (m.art === 'fish') thing(x, 'bluegill', 64, cy, 62); else if (at) { const s = 58 / Math.max(at[2], at[3]); x.drawImage(IMG.finds, ...at, 64 - at[2] * s / 2, cy - at[3] * s / 2, at[2] * s, at[3] * s) }
  else { x.font = `400 ${m.art.length > 2 ? 44 : 54}px 'Jersey 20','Trebuchet MS',sans-serif`; x.textAlign = 'center'; x.lineJoin = 'round'; x.lineWidth = 9; x.strokeStyle = '#141224'; x.strokeText(m.art, 64, cy + (m.art.length > 2 ? 14 : 17)); x.fillStyle = '#ffffff'; x.fillText(m.art, 64, cy + (m.art.length > 2 ? 14 : 17)) }
  if (!got) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = '#26376add'; x.fillRect(0, 0, 128, 120) }
  return c;
}
const face = r => faceCanvas(riderOf(r.av)), day = t => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const SCORE = { g: v => `${v} (${Golf.vs(v - Golf.PAR)})`, s: v => v.toLocaleString('en-US'), t: v => Race.clock(v) + ' s', p: v => v + ' points', lb: v => v.toFixed(2) + ' lb', in: v => v + ' in', n: v => v + ' fish', k: v => v + (v === 1 ? ' kind' : ' kinds'), w: v => v.toFixed(1) + ' lb' };
const pick = (label, opts, on, go) => { const s = el('select', { 'aria-label': label }, ...opts.map(([v, n]) => el('option', { value: v, selected: v === on }, n))); s.addEventListener('change', () => go(s.value)); return s };
function boardRows() {
  if (Date.now() - LB.at > 15000 && !LB.busy && !LB.err) readBoard().then(() => { if (panelKind === 'home' && tab === 'board') homeScreen() });
  if (LB.err) { LB.err = false; return [el('p', {}, 'The Leader Board can\'t be reached right now. Your catches still count.'), el('button', { cls: 'alt', on: homeScreen }, 'Try again')] }
  if (!LB.at) return [el('p', {}, 'Loading the Leader Board…')];
  const all = Object.fromEntries(Object.entries(LB.all).map(([id, r]) => [id, id === pid ? r : Board.clean(r, Date.now())])), q = Board.BOARDS.find(b => b.id === LB.cat), rows = Board.rank(all, LB.cat, LB.per), P0 = Board.POINTS, at = rows.findIndex(r => r.id === pid), again = () => { tone(520); homeScreen() };
  const line = (r, i) => el('button', { cls: 'rank' + (r.id === pid ? ' me' : ''), on: () => profileScreen(r.r) }, el('span', { cls: 'n n' + (i + 1) }, i + 1), face(r.r), el('span', { cls: 'who' }, r.r.n, badge(r.r), el('small', {}, r.k ? FISH[r.k].name : Stars.say(r.r.lv))), el('span', { cls: 'money' }, SCORE[q.by](r.v)));
  return [el('div', { cls: 'picks' }, pick('Leader board', Board.BOARDS.map(b => [b.id, b.n]), LB.cat, v => { LB.cat = v; again() }), pick('Time period', Object.entries(Board.PERIODS), 'tsg'.includes(q.by) ? 'a' : LB.per, v => { LB.per = v; again() })),
    ...(rows.length ? rows.slice(0, 10).map(line) : [el('p', {}, q.by === 't' ? 'Nobody has finished this race yet. Find it under Today, Races.' : q.by === 'g' ? 'Nobody has finished a round yet. The golf course is in the bottom right corner of the neighborhood.' : q.by === 's' ? q.id[0] === 'x' ? 'Nobody has a score yet. The games are at Pioneer Park, north of the roundabout, out the west side of the neighborhood.' : 'Nobody has a score yet. Ride to the bike park and set one.' : LB.per === 'a' ? 'Nobody is on this board yet. Catch one and take first place.' : 'Nothing caught yet. Catch one and take first place.')]), at > 9 && line(rows[at], at),
    el('p', { cls: 'soft' }, LB.me?.test ? 'You made the game and have everything in it, so you aren\'t ranked here. Your achievements and fun awards still count.' : 'Tap a player to see their achievements.'),
    el('h3', {}, 'Fun awards, all time'), ...Board.holders(all, Date.now()).map(a => el('div', { cls: 'award' }, el('div', {}, el('b', {}, a.n), el('p', { cls: 'soft' }, a.how)), el('div', { cls: 'won' }, ...(a.win ? [el('b', {}, a.win.r.n), el('p', { cls: 'soft' }, a.f(a.win.v) + (a.win.k ? ', ' + FISH[a.win.k].name : ''))] : [el('p', { cls: 'soft' }, 'Nobody yet')])))),
    el('h3', {}, 'How to earn points'), el('p', { cls: 'soft' }, `Any fish ${P0.fish}. A kind you've never caught ${P0.kind}. Beating your own record ${P0.best}. Taking the lead for biggest fish of the day ${P0.day} (once a day) or of the month ${P0.month} (once a month). Beating someone else's record for a kind of fish ${P0.record}. Catching all ${Board.COMPLETE} Indiana fish ${P0.all}. Days start at midnight, Indiana time.`)].filter(Boolean);
}
// the title next to a name on the Leader Board and in a profile
const badge = r => { const t = titleOf(r.n, r.av); return t && el('span', { cls: 'ptitle' + (t.fish ? ' fishy' : '') }, t.n) };
// a player's totals, achievements and latest catches
function profile(r) {
  const big = Object.entries(r.a.f).sort((x, y) => y[1] - x[1])[0], long = Object.entries(r.a.f).filter(f => f[1]).map(([k, lb]) => [k, inches(k, lb)]).sort((x, y) => y[1] - x[1])[0], fav = Board.favorite(r.b), n = Object.keys(r.g).length;
  const stats = [['Fish caught', r.a.n], ['Kinds of fish', Object.keys(r.a.f).length + ' of ' + Object.keys(FISH).length], ['Biggest fish', big?.[1] ? `${big[1].toFixed(2)} lb ${FISH[big[0]].name}` : 'None yet'], ['Longest fish', long ? `${long[1]} in ${FISH[long[0]].name}` : 'None yet'], ['Total weight', r.a.w.toFixed(1) + ' lb'], ['Points', r.a.p], ['Fishing sessions', r.x.trips?.v || 0], ['Favorite fish', r.v ? FISH[r.v].name : 'None yet'], ['Favorite bait', fav ? BAITS.find(b => b.id === fav).name : 'None yet']];
  return [...wall(r), el('dl', {}, ...stats.map(([k, v]) => el('div', {}, el('dt', {}, k), el('dd', {}, v)))), el('h3', {}, `Achievements: ${n} of ${Board.MEDALS.length}`),
    el('div', { cls: 'medals' }, ...Board.MEDALS.map(m => { const t = r.g[m.id], at = !t && m.at?.(r); return el('div', { cls: 'medal' + (t ? '' : ' locked') }, medal(m, t), el('div', {}, el('b', {}, m.n), el('p', { cls: 'soft' }, m.how), el('p', { cls: 'soft' }, t ? 'Earned ' + day(t) : at ? `${Math.min(...at)} of ${at[1]}` : 'Not yet'))) })),
    r.r.length && el('h3', {}, 'Latest catches'), ...r.r.map(c => el('div', { cls: 'it slim' }, icon('fish', c.k), el('div', {}, el('b', {}, FISH[c.k].name), el('p', { cls: 'soft' }, `${BAITS.find(b => b.id === c.b).name}, ${day(c.t)}`)), el('span', { cls: 'on' }, `${inches(c.k, c.lb)} in, ${c.lb.toFixed(2)} lb`)))].filter(Boolean);
}
function profileScreen(r, back = homeScreen, say = 'Back to the Leader Board') { tone(660); show('profile', el('div', { cls: 'win wide' }, el('div', { cls: 'rowb' }, face(r), el('h2', { cls: 'grow' }, r.n, badge(r)), el('span', { cls: 'money' }, Stars.say(r.lv))), el('div', { cls: 'items' }, ...profile(r)), el('div', { cls: 'rowb' }, el('button', { cls: 'alt', on: back }, say)))) }
function icon(kind, it) {
  const c = el('canvas', { width: 64, height: 48 }), x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  const px = (X, Y, w, h, col) => { x.fillStyle = col; x.fillRect(X, Y, w, h) };
  if (kind === 'fish') { const f = FISHART[it], q = f || THG[it], [, , w, h] = q, k = Math.min(188 / w, 140 / h); c.width = 192; c.height = 144; c.className = 'swims'; x.imageSmoothingQuality = 'high'; x.drawImage(f ? IMG.fish : IMG.things, ...q, 96 - w * k / 2, 72 - h * k / 2, w * k, h * k); return c }
  const m = kind === 'fish' || kind === 'boat' ? null : GEARART[it.id] || it.id === 'bait2' ? tackle(it.id) : kind === 'box' ? boxArt(it) : THG[it.art] ? made[it.id] ??= sheet(THG[it.art][2], THG[it.art][3], x => x.drawImage(IMG.things, ...THG[it.art], 0, 0, THG[it.art][2], THG[it.art][3])) : null;
  if (m) {                                               // a pole is as wide as the card, the rest fit the square
    const w = m.width, h = m.height, rod = kind === 'pole', k = rod ? 1 : Math.min(188 / w, 140 / h) * (it.id === 'box0' || it.id === 'bobber' ? .75 : 1); c.width = rod ? w : 192; c.height = rod ? h : 144; c.className = rod ? 'rod' : 'swims gear'; x.imageSmoothingEnabled = !rod; x.imageSmoothingQuality = 'high'; x.drawImage(m, (c.width - w * k) / 2, (c.height - h * k) / 2, w * k, h * k); return c;
  }
  if (kind === 'bait') { if (it.id === 'bait1') drawLure(x, it, 32, 24, 54, 0); else { const m = tackle(it.id), z = Math.min(60 / m.width, 46 / m.height), k = PIX[it.id] && !GEARART[it.id] ? Math.floor(z) : z; x.drawImage(m, Math.round(32 - m.width * k / 2), Math.round(24 - m.height * k / 2), m.width * k, m.height * k) } return c }
  if (kind === 'box') { const h = 26 + BOXES.indexOf(it) * 7, m = boxArt(it), w = h * m.width / m.height; x.drawImage(m, 32 - w / 2, 47 - h, w, h); return c }
  if (kind === 'boat' && it.art) { c.width = 192; c.height = 144; c.className = 'swims'; x.scale(3, 3); Boat.draw(x, it, it.art === 2 ? 35 : 34, 28, 0, it.art === 2 ? .62 : .78); return c }
  if (kind === 'boat') { Boat.draw(x, it, 32, 30, .35, .66); Boat.draw(x, it, 32, 30, .35, .66, true); return c }
  if (it.hue != null) { const m = coolArt(it), k = 47 / m.height; x.drawImage(m, 32 - m.width * k / 2, 0, m.width * k, 47); return c }
  if (kind === 'extra' && PIX[it.id]) return icon('bait', it);
  if (it.art) return icon('fish', it.art);
  if (kind === 'pole') { for (let i = 0; i < 26; i++) { px(4 + i * 2, 40 - i * 1.35, 5, 5, '#141224') } for (let i = 0; i < 26; i++) px(5 + i * 2, 41 - i * 1.35, 3, 3, i < 6 ? '#e8d6b0' : it.c); px(15, 36, 9, 9, '#141224'); px(17, 38, 5, 5, '#c4c9d6') }
  else if (kind === 'reel') { px(18, 8, 28, 32, '#141224'); px(14, 12, 36, 24, '#141224'); px(20, 12, 24, 24, it.c); px(18, 14, 28, 20, it.c); px(27, 19, 10, 10, '#fff3d6'); px(30, 22, 4, 4, '#141224'); px(48, 20, 10, 5, '#141224'); px(54, 14, 6, 11, '#e8d6b0') }
  else if (it.id === 'tires') { x.lineWidth = 7; x.strokeStyle = '#141224'; x.beginPath(); x.arc(32, 24, 18, 0, 7); x.stroke(); x.lineWidth = 3; x.strokeStyle = it.c; x.beginPath(); x.arc(32, 24, 13, 0, 7); x.stroke(); px(30, 12, 3, 24, '#c4c9d6'); px(20, 23, 24, 3, '#c4c9d6') }
  else { px(20, 8, 24, 34, '#141224'); px(12, 20, 12, 14, '#141224'); px(22, 10, 20, 24, it.c); px(14, 22, 9, 9, it.c); px(22, 34, 20, 6, '#fff3d6'); for (const i of [27, 32, 37]) px(i, 10, 2, 9, '#141224') }
  return c;
}
// attribute bars. was: what the player uses now, to show what a purchase changes
function bars(it, was) {
  return el('div', { cls: 'bars' }, ...Object.entries(ATTR).filter(([k]) => it[k] != null).map(([k, a]) => {
    const d = was ? it[k] - was[k] : 0, up = Math.abs(d) < 1e-6 ? '' : d > 0 ? 'up' : 'down', pct = v => Math.max(3, v / a.max * 100) + '%', base = el('i'), diff = el('u', { cls: up });
    base.style.width = pct(up === 'up' ? was[k] : it[k]); diff.style.width = pct(up ? Math.max(it[k], was[k]) : it[k]);
    return el('div', {}, el('span', {}, a.n), el('div', { cls: 'bar', 'aria-hidden': 'true' }, diff, base), el('span', { cls: up }, a.f(it[k]) + (up === 'up' ? ' ▲' : up ? ' ▼' : '')));
  }));
}
const list = (a, max) => a.slice(0, max).join(', ') + (a.length > max ? ` and ${a.length - max} more` : '');
const takers = (it, max = 6) => 'Catches: ' + list(Object.entries(it.takes).sort((a, b) => b[1] - a[1]).map(([k, n]) => FISH[k].name + (n < 1.3 ? ' (rare)' : '')), max);
const ABOUT = {
  pole: 'Strength is the size of fish your line can fight. Reaction is how long you have to follow a fish when it turns. A rod is a quarter stronger against the fish it\'s best for.',
  reel: 'Yank is how fast you bring in line, with a yank or by reeling a lure. Reel strength adds to your pole\'s, and a reel is a quarter stronger against the fish it\'s best for.',
  live: 'Live and prepared bait sits under a bobber. Yank when it goes under. Bites is how soon fish go for it, and Hook is how well it holds on.',
  lures: 'Lures have no bobber. Cast one out, hold Reel, and steer it past the fish. Bites is how soon they go for it, Hook is how well it holds on, and Fish size is how much bigger they run than on live bait.',
  boat: 'A boat takes you out to deep water at Autumn Lake, where the giants are. It waits for you at the end of the dock there. You can use it at Heritage Lake too, where the pontoon is free for everyone.',
  box: 'Only what\'s in your tackle box goes fishing with you. Everything else you own waits here on your shelf.' };
// what's in the tackle box and what's on the shelf, with a button to move each one
function boxRows() {
  const p = packed(), move = ids => { setPack(ids); tone(660); save(); homeScreen() }, row = (it, label, off, go) => el('div', { cls: 'it slim' }, icon('bait', it), el('div', {}, el('b', {}, it.name), el('p', { cls: 'soft' }, takers(it, 3))), el('button', { cls: 'alt', disabled: off, on: go }, label));
  const s = shelf();
  return [el('h3', {}, `In your box: ${p.length} of ${eq('box').holds}`), ...p.map(id => row(BAITS.find(b => b.id === id), 'Take out', p.length < 2, () => move(p.filter(q => q !== id)))),
    s.length && el('h3', {}, 'On your shelf'), ...s.map(it => row(it, room() > 0 ? 'Pack' : 'Box is full', room() <= 0, () => move([...p, it.id]))), el('h3', {}, 'Boxes')].filter(Boolean);
}
// at the lake: change to anything in the box without riding back
function tackleScreen() {
  if (F.st !== 'idle') return;
  show('tackle', el('div', { cls: 'win' }, el('h2', {}, 'Your tackle box'), !packed().length && el('p', {}, 'It\'s empty. Ride to the Market for free Red Worms, or buy something better.'), el('div', { cls: 'items' }, ...packed().map(id => { const it = BAITS.find(b => b.id === id);
    return el('div', { cls: 'it slim' }, icon('bait', it), el('div', {}, el('b', {}, it.name), el('p', { cls: 'soft' }, takers(it, 3))), P.equip.bait === id ? el('span', { cls: 'on' }, 'Using') : el('button', { on: () => { P.equip.bait = id; tone(660); save(); hide() } }, 'Use')) })),
    el('p', { cls: 'soft' }, shelf().length ? `${shelf().length} more on your shelf. Swap them at the Market.` : 'Buy more bait and lures at the Market.'), el('div', { cls: 'rowb' }, el('button', { cls: 'alt', on: hide }, 'Back to fishing'))));
}
// trying: what's being tried on at the Market, before buying: a slot (see SLOTS in wardrobe.js, or paint) and its number in the list
let trying = {};
const plaques = () => P.owned.filter(id => /^wall\d$/.test(id)).length;
function mirror() {                                      // how you'd look
  const c = el('canvas', { width: 600, height: 352, cls: 'mirror' }), x = c.getContext('2d'), paint = trying.paint ?? paintNo(), look = Wear.pack(Object.fromEntries(Object.keys(Wear.SLOTS).map(s => [s, trying[s] ?? Wear.worn(P, s, has)])));
  const draw = () => { x.fillStyle = '#5fa8ec'; x.fillRect(0, 0, 600, 352); x.fillStyle = '#4f9a3f'; x.fillRect(0, 280, 600, 72); x.fillStyle = '#6b6f7e'; x.fillRect(0, 304, 600, 48); spr(x, P.av, 'side0', 180, 332, { paint, look, k: 3.1 }); spr(x, P.av, 'front', 462, 334, { look, k: 1.72 }) };
  draw(); Wear.need(P.av, look).then(draw); return el('div', { cls: 'glass' }, c);     // a piece nobody has worn yet takes a moment to arrive
}
const pay = (it, then) => { if (P.coins < it.cost || has(it.id)) return; P.coins -= it.cost; P.owned.push(it.id); then(); tune([523, 784, 1047]); toast(it.name + ' is yours!'); save(); hud(); homeScreen() };
const swatch = draw => { const c = el('canvas', { width: 128, height: 96 }), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; draw(x); return c };
// Coach Abbott's counter: everything a rider can wear. Tapping pictures tries on a whole outfit, one piece from each list
const RACKS = { tops: ['Tops', 'xt'], pants: ['Pants', 'xb'], shoes: ['Shoes', 'xs'], hats: ['Hats', 'hat'], glasses: ['Glasses', 'xg'] };
function wearRows(slot) {
  const mine = Wear.START[P.av][slot], bare = slot === 'hat' || slot === 'xg', now = Wear.worn(P, slot, has), rank = i => i.star ? 100 + i.star : i.gift || i.lvl || 1, done = () => { delete trying[slot]; Wear.need(P.av, lookNo()).then(hud); save(); hud(); homeScreen() }, wear = id => { if (id === mine) delete P.equip[slot]; else P.equip[slot] = id; tone(660); done() };
  const off = () => { if (mine) P.equip[slot] = 'none'; else delete P.equip[slot]; tone(520); done() };
  return [el('p', { cls: 'soft' }, 'Just for looks. Everyone sees what you wear. Tap a picture to try it on. The last ones can\'t be bought: they\'re gifts for reaching a level, or for stars.'), mirror(), ...Wear.SLOTS[slot].map((it, i) => [it, i]).sort(([a], [b]) => rank(a) - rank(b) || a.cost - b.cost).map(([it, i]) => {
    const own = has(it.id) || it.id === mine, prize = it.gift || it.star, lock = !own && (prize || it.lvl && !unlocked(it)), m = Wear.icon(it.f), k = Math.min(116 / m.width, 88 / m.height, 2.4), try1 = () => { trying = { ...trying, [slot]: i + 1 }; tone(520); homeScreen() };
    return el('div', { cls: 'it slim' + (trying[slot] === i + 1 ? ' try' : '') + (lock ? ' locked' : '') }, el('button', { cls: 'pic', 'aria-label': 'Try on ' + it.name, on: try1 }, swatch(x => { x.imageSmoothingEnabled = k < 1; x.drawImage(m, 64 - m.width * k / 2, 48 - m.height * k / 2, m.width * k, m.height * k) })), el('b', {}, it.name),
      now === i + 1 ? bare ? el('button', { cls: 'alt', on: off }, 'Take off') : el('span', { cls: 'on' }, 'Wearing') : own ? el('button', { cls: 'alt', on: () => wear(it.id) }, 'Wear') : el('button', { disabled: lock || P.coins < it.cost, on: () => pay(it, () => { P.equip[slot] = it.id; delete trying[slot]; Wear.need(P.av, lookNo()).then(hud) }) }, prize ? Stars.needs(it) : lock ? 'Level ' + it.lvl : it.cost + ' coins'));
  })];
}
// June's "Show off" shelf: bike colors and the trophy wall
function styleRows() {
  const n = plaques(), next = PLAQUES[n], set = v => { if (v) P.equip.paint = v; else delete P.equip.paint; delete trying.paint; tone(660); save(); homeScreen() };
  return [el('p', { cls: 'soft' }, 'Just for looks. Everyone out riding sees them. Tap a picture to try it on.'), mirror(), el('h3', {}, 'Bike colors'), ...PAINTS.map((p, i) => { const own = has(p.id), on = own && P.equip.paint === p.id;
    return el('div', { cls: 'it slim' + (trying.paint === i + 1 ? ' try' : '') }, el('button', { cls: 'pic', 'aria-label': 'Try on ' + p.name, on: () => { trying = { ...trying, paint: i + 1 }; tone(520); homeScreen() } }, swatch(x => spr(x, P.av, 'side0', 64, 92, { paint: i + 1, look: lookNo(), k: 1.05 }))), el('b', {}, p.name),
      on ? el('button', { cls: 'alt', on: () => set() }, 'Undo') : own ? el('button', { cls: 'alt', on: () => set(p.id) }, 'Use') : el('button', { disabled: p.star || P.coins < p.cost, on: () => pay(p, () => { P.equip.paint = p.id; delete trying.paint }) }, p.star ? Stars.needs(p) : p.cost + ' coins')) }),
    el('h3', {}, 'Trophy wall'), el('p', { cls: 'soft' }, `Hang your best fish where everyone can see them. Your wall is under Achievements, and others find it by tapping your name on the Leader Board. It holds ${n} of ${PLAQUES.length} fish now.`),
    next ? el('button', { disabled: P.coins < next, on: () => pay({ id: 'wall' + (n + 1), name: 'A new plaque', cost: next }, () => hangWall()) }, `Add a plaque for ${next} coins`) : el('p', {}, 'Your wall is full.')];
}
const hangWall = () => onBoard(b => { if ((b.x.wall?.v || 0) !== plaques()) { if (plaques()) b.x.wall = { v: plaques() }; else delete b.x.wall; saveBoard() } });
// the wall itself, on anyone's profile: cups on a shelf, and the fish they've paid to hang
function wall(r) {
  const n = r.x.wall?.v || 0, cups = [['cups', 'Tournaments won', '#ffd23e'], ['racew', 'Races won', '#c4c9d6']].filter(([k]) => r.x[k]?.v), fish = wallFish(r.a.f, n); if (!cups.length && !n) return [];
  return [el('h3', {}, 'Trophy wall'), el('div', { cls: 'wall' }, ...cups.map(([k, t, c]) => el('div', { cls: 'plaque' }, medal({ c, art: 'cup' }, true), el('b', {}, r.x[k].v), el('small', {}, t))), ...fish.map(f => el('div', { cls: 'plaque' }, icon('fish', f.k), el('b', {}, f.lb.toFixed(2) + ' lb'), el('small', {}, FISH[f.k].name))), ...Array.from({ length: Math.max(0, n - fish.length) }, () => el('div', { cls: 'plaque' }, el('small', {}, 'Empty for now'))))];
}
// who sells what at the Market. The boards have a spot of their own on the wall
const SELLERS = [['Old Gus', [['sell'], ['pole', 'reel', 'live', 'lures', 'box']]], ['June', [['extra', 'boat', 'style']]], ['Coach Abbott', [Object.keys(RACKS)]], ['The boards', [['board', 'medals']]]];
function homeScreen() {
  const [seller, rows] = SELLERS.find(s => s[1].flat().includes(tab));
  const tabs = { sell: 'Turn in fish', style: 'Show off', board: 'Leader Board', medals: 'Achievements', pole: 'Poles', reel: 'Reels', live: 'Live bait', lures: 'Lures', box: 'Tackle box', extra: 'Accessories', boat: 'Boats', ...Object.fromEntries(Object.entries(RACKS).map(([k, [n]]) => [k, n])) }, kind = tab === 'live' || tab === 'lures' ? 'bait' : tab, items = el('div', { cls: 'items' });
  if (tab === 'sell') {
    if (!P.bucket.length) items.append(el('p', {}, 'Your bucket is empty. Catch some fish and bring them here.'));
    else {
      items.append(...P.bucket.map(f => el('div', { cls: 'it' }, icon('fish', f.k), el('div', {}, el('b', {}, FISH[f.k].name), el('p', {}, `${inches(f.k, f.lb)} in, ${f.lb.toFixed(2)} lb`), wants(f).length > 0 && el('p', { cls: 'goals' }, `${wants(f).join(' and ')} would like this one`)), el('span', { cls: 'money' }, worth(f) + ' coins'))));
      const sum = P.bucket.reduce((a, f) => a + worth(f), 0), rest = P.bucket.filter(f => !wants(f).length), some = rest.reduce((a, f) => a + worth(f), 0);
      if (rest.length && rest.length < P.bucket.length) items.append(el('button', { on: () => { P.coins += some; P.bucket = P.bucket.filter(f => wants(f).length); tune([784, 988, 1175, 1568], .07); toast('+' + some + ' coins'); save(); hud(); homeScreen() } }, `Keep the neighbors' fish, turn in ${rest.length} for ${some} coins`));
      items.append(el('button', { on: () => { P.coins += sum; P.bucket = []; tune([784, 988, 1175, 1568], .07); toast('+' + sum + ' coins'); save(); hud(); homeScreen() } }, `Turn in ${P.bucket.length} fish for ${sum} coins`));
    }
  } else if (tab === 'style') items.append(...styleRows());
  else if (RACKS[tab]) items.append(...wearRows(RACKS[tab][1]));
  else if (tab === 'board') items.append(...boardRows().flat());
  else if (tab === 'medals') items.append(...(LB.me ? profile(LB.me) : [el('p', {}, 'Loading your achievements…')]));
  else items.append(...(ABOUT[tab] ? [el('p', { cls: 'soft' }, ABOUT[tab] + (tab !== 'pole' && tab !== 'reel' ? '' : ` Right now your pole and reel hold ${setup().hold} lb.`))] : []), ...(tab === 'box' ? boxRows() : []), ...GEAR[kind].items.filter(it => kind !== 'bait' || !!it.lure === (tab === 'lures')).sort((a, b) => kind === 'pole' || kind === 'reel' || kind === 'bait' ? a.lvl - b.lvl : 0).map(it => {
    const own = has(it.id), on = own && (kind === 'extra' || P.equip[kind] === it.id), lock = !unlocked(it), small = kind === 'box' && it.holds < eq('box').holds || it.id === 'cooler' && has('cooler2');
    const buy = () => {
      if (P.coins < it.cost || has(it.id)) return; P.coins -= it.cost; P.owned.push(it.id); let msg = it.name + ' is yours!';
      if (kind === 'bait') { if (room() > 0) useBait(it.id); else msg += ' Your tackle box is full, so it\'s on your shelf here.' }
      else if (kind === 'box') { P.equip.box = it.id; setPack([...packed(), ...shelf().slice(0, room()).map(b => b.id)]) } else if (kind !== 'extra') P.equip[kind] = it.id;
      tune([523, 784, 1047]); toast(msg); save(); hud(); homeScreen();
    };
    const b = on ? el('span', { cls: 'on' }, kind === 'extra' ? 'Yours' : 'Using') : small ? el('span', { cls: 'on' }, own ? 'Yours' : 'Yours is bigger')
      : own ? el('button', { cls: 'alt', on: () => { if (kind === 'bait') useBait(it.id); else P.equip[kind] = it.id; tone(660); save(); homeScreen() } }, 'Use')
      : el('button', { disabled: lock || P.coins < it.cost, on: buy }, lock ? 'Level ' + it.lvl : it.cost + ' coins');
    return el('div', { cls: 'it' + (kind === 'pole' ? ' pole' : '') + (lock && !own ? ' locked' : '') }, icon(kind, it), el('div', {}, el('b', {}, it.name), el('p', {}, it.about + (kind === 'bait' && own ? packed().includes(it.id) ? ' It\'s in your box.' : ' It\'s on your shelf.' : '')), it.takes && el('p', { cls: 'soft' }, takers(it)), it.spec && el('p', { cls: 'soft' }, it.spec, el('br'), bestFor(it)), kind !== 'extra' && bars(it, on || kind === 'boat' && !boatNo() ? null : eq(kind))), b);
  }));
  show('home', el('div', { cls: 'win wide' }, el('div', { cls: 'rowb' }, el('h2', { cls: 'grow' }, seller), el('span', { cls: 'money' }, P.coins + ' coins')),
    el('div', { cls: 'tabs', role: 'tablist' }, ...rows.map(row => el('div', { cls: 'trow' + (row.length > 2 ? ' many' : ''), role: 'presentation' }, ...row.map(k => el('button', { role: 'tab', 'aria-selected': k === tab, on: () => { tab = k; homeScreen() } }, tabs[k]))))), items,
    el('div', { cls: 'rowb' }, el('button', { cls: 'alt', on: hide }, atMarket() ? 'Back to the Market' : 'Back to the bike'))));
}
let logBy = false;                                        // the fish log in order of what they pay?
function logScreen() {
  const pay = (k, q) => { const [a, z] = FISH[k].lb; return worth({ k, lb: a + (z - a) * q }) }, all = Object.entries(FISH); if (logBy) all.sort((a, b) => b[1].coin - a[1].coin);
  show('log', el('div', { cls: 'win' }, el('h2', {}, 'Fish log'), el('p', { cls: 'soft' }, `You've caught ${Object.keys(FISH).filter(k => P.log[k]).length} of ${Object.keys(FISH).length} kinds. The coins are what an average one pays at the Market.`), el('div', { cls: 'rowb' }, el('button', { cls: logBy ? 'alt' : '', on: () => { logBy = false; logScreen() } }, 'Most common first'), el('button', { cls: logBy ? '' : 'alt', on: () => { logBy = true; logScreen() } }, 'Most coins first')), el('div', { cls: 'items' }, ...all.map(([k, f]) => {
    const r = P.log[k], on = BAITS.filter(b => b.takes[k]).map(b => b.name);
    return el('div', { cls: 'it' + (r ? '' : ' unmet') }, icon('fish', k), el('div', {}, el('b', {}, f.name), el('p', {}, r ? `Caught ${r.n}. Biggest ${inches(k, r.best)} in, ${r.best.toFixed(2)} lb` : 'Not caught yet'),
      el('p', {}, `Pays ${pay(k, 0)} to ${pay(k, 1)} by size`), el('p', { cls: 'soft' }, `${COMMON(f)}. ${f.len.join(' to ')} in, ${f.lb.join(' to ')} lb`), el('p', { cls: 'soft' }, f.season ? 'Takes any bait, in every lake' : 'Takes: ' + on.join(', ')), Sky.best(k).length > 0 && el('p', { cls: 'soft' }, 'Bites best ' + list(Sky.best(k).map(w => WHEN[w]), 9))), el('span', { cls: 'money' }, `${f.coin} coins`, P.lvl < f.lvl && el('small', {}, 'Level ' + f.lvl)));
  })), el('div', { cls: 'rowb' }, el('button', { cls: 'alt', on: hide }, 'Close'))));
}
async function invite() {
  const url = location.origin + location.pathname;
  try { if (navigator.share && touch) await navigator.share({ title: 'Grandview Games', url }); else { await navigator.clipboard.writeText(url); toast('Link copied. Send it to a friend.') } }
  catch (e) { if (e?.name !== 'AbortError') toast(url, 8000) }
}
// a web page can't close itself, so quitting saves, signs out and says it's safe to close
async function quitGame(e) {
  const b = e.currentTarget, who = sess; let refused = false; if (Store.local) { save(); return leave('Your progress is kept on this device. To save it for your other devices too, sign in here when you have a connection.', 'done') }
  b.disabled = true; b.textContent = 'Saving…'; save().then(ok => { refused = ok === false }); await Store.flush(4000);
  if (!P || sess !== who) return;
  if (refused) leave('This device couldn\'t save your latest progress. Sign in again to check it.');
  else if (Store._busy || Store._next) leave('You\'re offline. Your latest progress is kept on this device and saves the next time you sign in here.');
  else leave('Your progress is saved.', 'done');
}
const COURSE_NAMES = Race.COURSES.map(c => c.n);
// today's three challenges. They're kept in the save (daily.js says how), and a new day starts at midnight in Indiana
function daily() {
  const e = P.equip, day = Board.when(Date.now()).id.d; if (e.day === day && e.d0) return [e.d0, e.d1, e.d2];
  const can = k => BAITS.some(b => b.takes[k] && (has(b.id) || unlocked(b) && b.cost <= 45));
  const l = Daily.make(day, P.lvl, { can, lure: BAITS.some(b => b.lure && has(b.id)), race: Race.COURSES.filter(c => c.lvl <= P.lvl).length, darts: has('gd3') }); e.day = day; l.forEach((s, i) => e['d' + i] = s); return l;
}
const share = n => [Math.round(Earn.coins(P.lvl) * n), Math.round(Earn.xp(P.lvl) * n * Daily.XP)];      // coins and XP for this many shares
function dailyHit(what) {                                // returns the challenges this moved along, as lines of text
  const l = daily(), was = l.filter(Daily.done).length, out = []; let won = 0;
  l.forEach((s, i) => { const n = Daily.hit(s, what); if (n === s) return; P.equip['d' + i] = n; const t = Daily.tell(n, COURSE_NAMES);
    if (Daily.done(n)) { won += Daily.EACH; out.push(t.text + ': done!') } else if (t.of[1] > 1) out.push(`${t.text}: ${t.of[0].toLocaleString('en-US')} of ${t.of[1].toLocaleString('en-US')}${t.unit}`) });
  if (won) {
    const day = P.equip.day, all = was < 3 && daily().every(Daily.done) && !Daily.doneToday(P.equip.xk, day); let row = 0; if (all) { P.equip.xk = Daily.keep(P.equip.xk, day); row = Daily.row(P.equip.xk, day); won += Daily.bonus(row) }
    const [c, x] = share(won); P.coins = Math.min(1e7, P.coins + c); setTimeout(() => { tune([784, 988, 1175, 1568, 1976], .07); toast(`${all ? 'All three of today\'s challenges done!' + (row > 1 ? ` That's ${row} days in a row.` : '') : 'Challenge done!'} +${c} coins, +${x} XP`, all ? 6000 : 4200) }, 500);
    gainXp(x); if (all) onBoard(b => { const got = Board.check(b, Date.now(), { row }); saveBoard(); for (const m of got) toast('Achievement: ' + m.n + '!', 5000) });
  }
  return out;
}
// the same for something other than a catch, which has no window of its own to say it in. The coins on the screen are left alone, because a table or a machine may not have shown yet what was won
function dailyDid(what) { const had = daily().join(), out = dailyHit(what); if (daily().join() === had) return; save(); for (const s of out) if (!s.endsWith('done!')) toast(s, 2500) }
function todayRows() {
  const l = daily(), left = l.filter(s => !Daily.done(s)).length, day = P.equip.day, k = P.equip.xk, row = Daily.row(k, day), full = Daily.doneToday(k, day), week = row ? (row - 1) % 7 + 1 : 0, big = n => n.toLocaleString('en-US'), pays = n => { const [c, x] = share(n); return `${big(c)} coins and ${big(x)} XP` }, [c, x] = share(Daily.EACH);
  return [el('p', { cls: 'soft' }, left ? `Three challenges, new every day at midnight. Finish all three for ${pays(Daily.bonus(Daily.today(k, day)))} more.` : 'You finished all three. New ones come at midnight.'), ...l.map(s => { const t = Daily.tell(s, COURSE_NAMES), ok = Daily.done(s);
    return el('div', { cls: 'it goal' }, el('div', {}, el('b', {}, t.text), !ok && t.where && el('p', { cls: 'soft' }, t.where), el('div', { cls: 'track', role: 'img', 'aria-label': `${t.of[0]} of ${t.of[1]}` }, el('i', { style: `width:${Math.min(100, t.of[0] / t.of[1] * 100)}%` })), el('p', {}, ok ? 'Done!' : `${big(t.of[0])} of ${big(t.of[1])}${t.unit}`)), el('span', { cls: ok ? 'on' : 'money' }, ok ? 'Done' : `${big(c)} coins`, !ok && el('small', {}, `${big(x)} XP`))) }),
    el('h3', {}, row > 1 ? `${row} days in a row` : 'Days in a row'), el('div', { cls: 'week', role: 'img', 'aria-label': `${week} of 7 days` }, ...Array.from({ length: 7 }, (_, i) => el('i', { cls: i < week ? 'on' : '' }, i === 6 ? '★' : i + 1))),
    el('p', { cls: 'soft' }, `${full ? 'Come back tomorrow to keep it going.' : row ? 'Finish all three today to keep it going.' : 'Finish all three on days in a row, and the prize for it grows.'} Every seventh day pays ${big(share(Daily.WEEK)[0])} coins on top.`), ...nextPrize()];
}
// what's ahead: the next gift for a level, or the way to the next star
function nextPrize() {
  const it = Stars.next(P), st = Stars.read(P.equip), top = P.lvl >= TOP, n = v => v.toLocaleString('en-US'); if (!top && !it) return [];
  return [el('h3', {}, top ? st ? `You have ${Stars.count(st)}` : 'Your first star' : 'Your next gift'), ...(top ? [el('div', { cls: 'track', role: 'img', 'aria-label': `${P.xp} of ${Stars.XP}` }, el('i', { style: `width:${P.xp / Stars.XP * 100}%` })), el('p', {}, `${n(P.xp)} of ${n(Stars.XP)} XP to the next star, which pays ${n(Stars.coins(st + 1))} coins.`)] : []),
    el('p', { cls: 'soft' }, it ? `${top ? 'Next prize: ' : ''}${it.name}${PAINTS.includes(it) ? ' for your bike' : ''}, at ${Stars.needs(it).toLowerCase()}.${top ? '' : ' The levels go up to ' + TOP + ', and after that XP earns stars, with prizes of their own.'}` : 'You\'ve won every prize there is. Stars still pay coins, and everyone sees how many you have.')];
}
// ---------- hidden finds ----------
// What they are and where they go is in finds.js. Everyone has the same ones, and each player picks up their own
let hidden = { day: '', list: [], have: 0 };
const trails = PLACES.map(() => null);                   // every spot a bike can get to, for each place
function reachable(i) {
  if (trails[i]) return trails[i]; const m = PLACES[i].mask, Wm = PLACES[i].mw, seenIt = new Uint8Array(m.length), out = [], [hx, hy] = PLACES[i].market || PLACES.find(p => p !== PLACES[i] && p.ways.some(w => w.go === i)).ways.find(w => w.go === i).to; let q = [], best = 1e9;
  for (let k = 0; k < m.length; k++) if (m[k]) { const d = Math.hypot(k % Wm * 2 - hx, Math.floor(k / Wm) * 2 - hy); if (d < best) { best = d; q = [k] } } seenIt[q[0]] = 1;
  while (q.length) { const k = q.pop(), x = k % Wm; if (m[k - 1] && m[k + 1] && m[k - Wm] && m[k + Wm] && k % 3 === 0) out.push([x * 2, Math.floor(k / Wm) * 2]); for (const n of [x ? k - 1 : -1, x < Wm - 1 ? k + 1 : -1, k - Wm, k + Wm]) if (n >= 0 && n < m.length && m[n] && !seenIt[n]) { seenIt[n] = 1; q.push(n) } }
  return trails[i] = out.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
}
function finds() {
  const day = Board.when(Date.now()).id.d; if (hidden.day !== day) hidden = { day, list: Finds.today(day, PLACES.map((_, i) => reachable(i)), PLACES.map((p, i) => [...(p.market ? [p.market] : []), ...p.ways.map(w => [w.x, w.y]), ...(i ? p.garage ? [[p.garage.x, p.garage.y]] : p.dry ? Object.values(Fields.AT).map(q => [q.x, q.y]) : [] : [[COURT.x, COURT.y], [GARAGE.x, GARAGE.y], [PARK.x, 300], [GOLF.x, GOLF.y], [Coco.AT.x, Coco.AT.y]])])), have: 0 };
  hidden.have = Finds.read(P.equip.finds, day); return hidden;
}
function findStep() {
  if (scene !== 'ride' || racing() || waiting() || me.boat) return; const h = finds(), i = h.list.findIndex((f, i) => f.at === here && !Finds.bit(h.have, i) && Math.hypot(f.x - me.x, f.y - me.y) < 15); if (i < 0) return;
  const f = h.list[i], k = Finds.KINDS[f.k], had = Math.floor(+P.equip.found || 0), fresh = !Finds.bit(had, f.k); h.have += 2 ** i; P.equip.finds = h.day + ':' + h.have; if (fresh) P.equip.found = String(had + 2 ** f.k);
  const n = Finds.count(h.have % 32), all = i < Finds.EACH && n === Finds.EACH, won = Finds.worth(P.lvl) + (all ? Finds.bonus(P.lvl) : 0); P.coins += won; h.pop = { k, x: f.x, y: f.y, t: T }; tune(fresh ? [784, 988, 1319, 1568] : [784, 988], .08); App.buzz(20); hud(); save();
  toast(`${fresh ? 'New! ' : ''}You found ${/^[AI]/.test(k.n) ? 'an' : 'a'} ${k.n}. ${all ? 'That\'s all 5 for today! ' : i < Finds.EACH ? `${n} of 5 today. ` : ''}+${won} coins`, 4500);
  if (fresh) onBoard(b => { b.x.gar3 = { v: +P.equip.found }; const got = Board.check(b, Date.now()); saveBoard(); for (const m of got) toast('Achievement: ' + m.n + '!', 5000) });
}
function drawFinds() {
  const h = finds(); h.list.forEach((f, i) => { if (f.at !== here || Finds.bit(h.have, i)) return; const [x, y] = scr(f.x, f.y); if (x < -30 || y < -30 || x > VW + 30 || y > VH + 30) return;
    const m = tackle(Finds.KINDS[f.k].id), z = 30 / Math.max(m.width, m.height), up = Math.round(Math.sin(T * 3 + i) * 3), t = (T * .6 + i * .3) % 1, s = Math.sin(t * Math.PI) * 7; g.fillStyle = '#14122455'; g.beginPath(); g.ellipse(x, y + 2, 11, 4, 0, 0, 7); g.fill(); soft(() => g.drawImage(m, Math.round(x - m.width * z / 2), Math.round(y - m.height * z - 3 + up), m.width * z, m.height * z));
    g.fillStyle = '#fffbe0'; const X = x + 11 - (i * 9 + Math.floor(T * .6 + i * .3) * 13) % 22, Y = y - 20 + up; g.fillRect(X - s, Y - 1, s * 2, 2); g.fillRect(X - 1, Y - s, 2, s * 2) });
  if (h.pop && T - h.pop.t < 1.1) { const [x, y] = scr(h.pop.x, h.pop.y), q = T - h.pop.t, m = tackle(h.pop.k.id); g.globalAlpha = Math.min(1, (1.1 - q) * 3); const z = 44 / Math.max(m.width, m.height); soft(() => g.drawImage(m, Math.round(x - m.width * z / 2), Math.round(y - 70 - q * 34 - m.height * z / 2), m.width * z, m.height * z)); g.globalAlpha = 1 }
}
function findRows() {
  const h = finds(), found = Math.floor(+P.equip.found || 0), left = h.list.map((f, i) => ({ ...f, i })).filter(f => !Finds.bit(h.have, f.i)), where = i => { const l = left.filter(f => f.at === i).map(f => Finds.part(f.x, f.y, PLACES[i].w, PLACES[i].h)); return l.length && el('p', {}, el('b', {}, (i ? PLACES[i].water : 'The neighborhood') + ': '), l.join(', ') + (shut(i) ? `. Opens at level ${PLACES[i].lvl}` : '')) };
  return [el('p', { cls: 'soft' }, `Small things are hidden along the streets and paths, in new places every day. Ride over one to pick it up: ${Finds.worth(P.lvl)} coins each, and ${Finds.bonus(P.lvl)} more for all 5 in the neighborhood.`), el('h3', {}, left.length ? 'Still out there today' : 'You found everything today'), ...PLACES.map((_, i) => where(i)).filter(Boolean),
    el('h3', {}, `Your collection: ${Finds.count(found)} of ${Finds.KINDS.length}`), el('div', { cls: 'finds' }, ...Finds.KINDS.map((k, i) => { const got = Finds.bit(found, i), m = tackle(k.id), c = el('canvas', { width: m.width, height: m.height, cls: got ? '' : 'no' }); c.getContext('2d').drawImage(m, 0, 0); return el('div', {}, c, el('small', {}, got ? k.n : '???')) })), el('p', { cls: 'soft' }, 'They go on the shelf in your garage.')];
}
// ---------- the neighbors ----------
// Who they are and what they ask for is in neighbors.js. They're the same for everyone, and each player does their own errands
const today1 = () => Board.when(Date.now()).id.d, chores = () => Folk.read(P.equip.nb), shine = (x, y) => { const s = Math.sin(T * 3) * 4 + 5; g.fillStyle = '#fffbe0'; g.fillRect(x - s, y - 1, s * 2, 2); g.fillRect(x - 1, y - s, 2, s * 2) };
// what neighbor i wants now: { q: the errand, on: said yes, got: found or carrying it, small: a daily one, shut: the level it opens at } or nothing left for today
function errand(i) {
  const s = chores()[i], p = Folk.LIST[i]; if (s.n < Folk.DONE) { const q = p.jobs[s.n]; return { i, q, on: s.st > 0, got: s.st > 1 || q.t === 'take' && s.st > 0, shut: openTo(q) ? 0 : q.lvl } }
  const d = today1(), t = Folk.today(P.equip.nbd, d); const on = !!Folk.bit(t.yes, i), kept = on ? Object.keys(FISH)[parseInt(String(P.equip.nbk || '')[i], 36)] : ''; return Folk.bit(t.done, i) ? null : { i, q: smalls[d + i + P.lvl + kept] ??= Folk.small(i, d, P.lvl, canCatch, kept), on, small: 1 };
}
const smalls = {}, canCatch = k => (!FISH[k].boat || !!P.equip.boat || PLACES[FISH[k].at].free) && BAITS.some(b => b.takes[k] && (has(b.id) || unlocked(b) && b.cost <= 45));
const errands = () => Folk.LIST.map((_, i) => errand(i)), ready = e => !!e?.on && (e.q.t === 'find' ? e.got : e.q.t !== 'take' && !!Folk.picks(e.q, P.bucket)), bringing = i => errands().find(e => e?.on && e.q.t === 'take' && e.q.to === i);
const wants = f => errands().filter(e => e?.on && Folk.fits(e.q, f)).map(e => Folk.LIST[e.i].name);          // who is waiting for a fish like this one
const folkNear = () => { let b = -1, best = 34; Folk.LIST.forEach((p, i) => { const d = p.at === here ? Math.hypot(p.x - me.x, p.y - me.y) : 99; if (d < best) { b = i; best = d } }); return b };
const lost = e => e?.on && !e.got && e.q.t === 'find', lostAt = q => { if (q.spot) return q.spot; const l = reachable(q.in); return q.spot = l.reduce((a, p) => Math.hypot(p[0] - q.x, p[1] - q.y) < Math.hypot(a[0] - q.x, a[1] - q.y) ? p : a, l[0]) };
function setErrand(e, st) {
  if (e.small) { const d = today1(), t = Folk.today(P.equip.nbd, d); t[st < 0 ? 'done' : 'yes'] |= 1 << e.i; P.equip.nbd = `${d}:${t.done}:${t.yes}`; if (st > 0) { const l = [...String(P.equip.nbk || '').padEnd(Folk.N, '0')]; l[e.i] = Object.keys(FISH).indexOf(e.q.k[0]).toString(36); P.equip.nbk = l.join('') } }
  else { const l = chores(), s = l[e.i]; if (st < 0) { s.n++; s.st = 0 } else s.st = st; P.equip.nb = Folk.write(l) }
}
// hand it over: the fish leave the bucket, the coins come in
function finish(e) {
  const p = Folk.LIST[e.i], q = e.q, ids = q.t === 'fish' || q.t === 'kinds' ? Folk.picks(q, P.bucket) : []; if (!ids) return false; const was = ids.map(i => P.bucket[i]), pay = q.pay + was.reduce((a, f) => a + worth(f), 0);
  P.bucket = P.bucket.filter((_, i) => !ids.includes(i)); P.coins += pay; setErrand(e, -1); tune([523, 659, 784, 1047, 1319], .08); App.buzz([40, 40, 80]); gainXp(Folk.xp(q)); hud(); save();
  const told = !e.small && chores()[e.i].n === Folk.DONE, n = chores().filter(s => s.n === Folk.DONE).length; if (told) onBoard(b => { b.x.hood = { v: n }; const got = Board.check(b, Date.now()); saveBoard(); for (const m of got) toast('Achievement: ' + m.n + '!', 5000) });
  return { pay, xp: Folk.xp(q), told, p };
}
const face2 = (id, call) => { const c = el('canvas', { width: 156, height: 228, cls: 'who' }); Folk.draw(c.getContext('2d'), IMG.folk, id, 70, 226, 222, call, 'big'); return c };
// an errand's item, small, for the windows
const itemPic = art => { const m = tackle(art), c = el('canvas', { width: m.width, height: m.height, cls: 'item' }); c.getContext('2d').drawImage(m, 0, 0); return c };
function talk(i, over) {
  const p = Folk.LIST[i], drop = bringing(i), e = drop || errand(i), say = (words, note, ...b) => show('talk', el('div', { cls: 'win' }, el('div', { cls: 'who' }, face2(p.id, 1), el('div', {}, el('h2', {}, p.name), el('p', {}, words))), note && el('p', { cls: 'goals' + (e?.q?.art ? ' withitem' : '') }, e?.q?.art && itemPic(e.q.art), el('span', {}, note)), el('div', { cls: 'rowb' }, ...b)));
  const bye = (t = 'Bye!') => el('button', { cls: 'alt', on: hide }, t), next = () => el('button', { on: () => talk(i) }, 'What else is new?'); tone(over ? 700 : 560, .08, .05);
  if (drop) { const w = finish(drop), from = Folk.LIST[drop.i]; return say(drop.q.got, `You delivered the ${drop.q.what}. +${w.pay} coins, +${w.xp} XP${w.told ? `. That's the end of ${from.name}'s story!` : ''}`, next(), bye()) }
  if (!e) return say(p.bye, '', bye()); const q = e.q;
  if (e.shut) return say(p.hi + ' I\'ll have something for you when you\'ve been around a little longer.', `Come back at level ${e.shut}.`, bye());
  if (ready(e)) return say(q.t === 'find' ? `Is that my ${q.what}?` : 'Is that for me?', q.t === 'find' ? '' : 'You have: ' + Folk.picks(q, P.bucket).map(j => `${FISH[P.bucket[j].k].name}, ${P.bucket[j].lb.toFixed(2)} lb`).join('; '), el('button', { on: () => { const w = finish(e); if (!w) return talk(i); say(q.ty, `+${w.pay} coins, +${w.xp} XP${w.told ? `. That's the end of ${p.name}'s story!` : ''}`, !e.small && next(), bye()) } }, q.t === 'find' ? 'Give it back' : q.n > 1 ? `Hand over ${q.n} fish` : 'Hand it over'), bye('Not yet'));
  if (e.on) return say(q.wait, Folk.short(q) + '.', bye('On my way'));
  say(q.say, `${Folk.short(q)}. Pays ${q.pay} coins and ${Folk.xp(q)} XP${q.t === 'fish' || q.t === 'kinds' ? ', and what the fish is worth' : ''}.`, el('button', { on: () => { setErrand(e, 1); save(); tune([659, 880]); hide(); if (ready(errand(i))) talk(i); else toast(q.t === 'take' ? `You have the ${q.what}. Take it to ${Folk.LIST[q.to].name}.` : 'It\'s on your Errands list, under Today.', 4500) } }, 'I\'ll do it'), bye('Not now'));
}
function errandStep() {
  if (scene !== 'ride' || racing() || waiting() || me.boat) return;
  for (const e of errands()) if (lost(e) && e.q.in === here) { const [x, y] = lostAt(e.q); if (Math.hypot(x - me.x, y - me.y) < 18) { setErrand(e, 2); save(); tune([784, 988, 1319], .08); App.buzz(30); toast(`You found the ${e.q.what}! Take it back to ${Folk.LIST[e.i].name}.`, 5000) } }
}
function drawFolk(i) {
  const p = Folk.LIST[i], [x, y] = scr(p.x, p.y); if (x < -40 || x > VW + 40 || y < -20 || y > VH + 90) return; const t = T + i * 1.7, close = Math.hypot(p.x - me.x, p.y - me.y) < 60, H = 44, e = errand(i), drop = bringing(i), up = Math.floor(t * 1.6) % 2, call = t % (close ? 2.6 : 9) < 1.3;
  g.fillStyle = '#14122455'; g.beginPath(); g.ellipse(x, y, 11, 4, 0, 0, 7); g.fill(); Folk.draw(g, IMG.folk, p.id, Math.round(x), Math.round(y + 3), H - up * .8, call); text(p.name, x, y - H - 1, 13, '#fff3d6');
  const mark = drop || ready(e) ? '?' : e && !e.on && !e.shut ? '!' : ''; if (mark) text(mark, x, y - H - 15 - Math.abs(Math.sin(T * 3)) * 4, 26, mark === '?' ? '#8df08a' : '#ffd23e');
}
const soft = f => { g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; f(); g.restore() };      // big pictures drawn small
function drawLost() { for (const e of errands()) if (lost(e) && e.q.in === here) { const [x, y] = scr(...lostAt(e.q)), m = tackle(e.q.art), up = Math.round(Math.sin(T * 3) * 3); g.fillStyle = '#14122455'; g.beginPath(); g.ellipse(x, y + 2, 12, 4, 0, 0, 7); g.fill(); const z = 32 / Math.max(m.width, m.height); soft(() => g.drawImage(m, Math.round(x - m.width * z / 2), Math.round(y - m.height * z - 3 + up), m.width * z, m.height * z)); shine(x + 10, y - 22 + up) } }
function errandRows() {
  const l = errands(), done = chores(), where = p => p.at ? 'at ' + PLACES[p.at].water : 'in the neighborhood', row = (e, on) => { const p = Folk.LIST[e.i]; return el('div', { cls: 'it' }, face2(p.id), el('div', {}, el('b', {}, p.name), el('p', {}, on ? Folk.short(e.q) + '.' : e.shut ? `Has something for you at level ${e.shut}.` : 'Has a favor to ask.'), el('p', { cls: 'soft' }, on && (e.got && e.q.t === 'find' || ready(e)) ? `You have it! ${p.name} is ${where(p)}.` : `${(w => w[0].toUpperCase() + w.slice(1))(where(p))}, ${(s => s === 'middle' ? 'in the middle' : 'to the ' + s)(Folk_part(p))}. Story: ${done[e.i].n} of ${Folk.DONE}`)), on && el('span', { cls: 'money' }, e.q.pay + ' coins')) };
  const on = l.filter(e => e?.on), off = l.filter(e => e && !e.on && !shut(Folk.LIST[e.i].at)); return [el('p', { cls: 'soft' }, 'Neighbors around the maps ask for favors. Look for a yellow ! over their heads, ride up and talk to them.'), ...(on.length ? [el('h3', {}, 'You said yes to'), ...on.map(e => row(e, 1))] : []), ...(off.length ? [el('h3', {}, 'Go say hello'), ...off.map(e => row(e))] : []), !on.length && !off.length && el('p', {}, 'That\'s everyone for today. New favors tomorrow!')].filter(Boolean);
}
const Folk_part = p => Finds.part(p.x, p.y, PLACES[p.at].w, PLACES[p.at].h);
let part = 'goals';                                       // which part of the Today window is open
function todayScreen(go) {
  if (go) part = go; const pick = [['goals', 'Challenges'], ['jobs', 'Errands'], ['finds', 'Finds'], ['cup', 'Tournament'], ['race', 'Races']];
  show('today', el('div', { cls: 'win' }, el('h2', {}, 'Today'), el('p', { id: 'sky', cls: 'soft' }, skyLine()), el('p', { cls: 'soft' }, `${Season.LIST[Season.of(Board.when(Date.now()).id.d)].name}: the ${FISH[Season.fish()].name} is out, in every lake and on any bait.`), el('div', { cls: 'tabs', role: 'tablist' }, el('div', { cls: 'trow', role: 'presentation' }, ...pick.map(([k, n]) => el('button', { role: 'tab', 'aria-selected': k === part, on: () => { tone(520); todayScreen(k) } }, n)))),
    el('div', { id: part, cls: 'items' }, ...(part === 'goals' ? todayRows() : part === 'jobs' ? errandRows() : part === 'finds' ? findRows() : [])), el('div', { cls: 'rowb' }, el('button', { cls: 'alt', on: hide }, scene === 'lake' ? 'Back to fishing' : 'Back to the bike'))));
  if (part === 'cup') cupRows(true); if (part === 'race') raceRows();
}

// ---------- emotes ----------
// said: who is showing what, { n: which, c: their count, until }. Mine is under my own id. Each player shares which one and how many they've sent
const said = new Map(); let emoted = 0, emoteAt = 0;
const saying = id => { const e = said.get(id); return e && T < e.until ? e.n : 0 };
function emote(n) {
  $('emotes').hidden = true; if (!P || !EMOTES[n - 1] || T - emoteAt < 1.2) return; emoteAt = T; emoted++; said.set(pid, { n, c: emoted, until: T + 3.2 }); tone(n === 3 ? 784 : 660, .1); cv.focus({ preventScroll: true });
}
function emoteStep() {
  const os = playing(); const off = !os.length || racing() || waiting(); $('bEmote').hidden = off; $('bMute').hidden = racing() || waiting(); if (off) $('emotes').hidden = true;      // a race's clock needs that corner
  for (const o of os) { const e = said.get(o.id); if (!e) { said.set(o.id, { n: 0, c: o.emotes, until: 0 }); continue }
    if (o.emotes === e.c) continue; e.c = o.emotes; if (!o.emote || T < (e.next || 0)) continue; e.next = T + 1; e.n = o.emote; e.until = T + 3.2;      // no more than one a second, whatever their device says
    tone(o.emote === 3 ? 784 : 660, .1, .05); if (T > (e.told || 0) && !(o.scene === scene && (scene === 'ride' ? alongside(o) : scene === 'lake' ? alongside(o) : scene === 'garage' ? o.door === Garage.door(GV.id) : scene === 'park' || scene === 'golf' ? o.scene === scene : scene === 'sport' ? SP.who.some(w => w?.id === o.id) : HC.who.some(w => w?.id === o.id)))) { e.told = T + 6; toast(`${o.name} ${EMOTES[o.emote - 1].does}!`, 2600) } }
}
function bubble(id, x, y) {                              // drawn with its tail at x,y
  const n = saying(id); if (!n) return; const m = tackle(EMOTES[n - 1].id), k = 32 / Math.max(m.width, m.height), w = m.width * k + 10, h = m.height * k + 8, up = Math.abs(Math.sin(T * 5)) * 4; x = Math.round(x - w / 2); y = Math.round(y - h - 12 - up);
  boxy(x, y, w, h, '#ffffff', '#ffffff'); g.fillStyle = '#141224'; g.fillRect(x + w / 2 - 6, y + h + 3, 12, 6); g.fillStyle = '#ffffff'; g.fillRect(x + w / 2 - 4, y + h, 8, 6); soft(() => g.drawImage(m, x + 5, y + 4, m.width * k, m.height * k));
}
const onIcon = async (c, id) => { c.icon = id; await riding.catch(() => {}); if (c.icon !== id || !IMG.finds.width) return; const m = tackle(id), x = c.getContext('2d'), k = Math.min(c.width / m.width, c.height / m.height); x.clearRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(m, (c.width - m.width * k) / 2, (c.height - m.height * k) / 2, m.width * k, m.height * k) };
for (const [i, e] of EMOTES.entries()) { const c = el('canvas', { width: 126, height: 126 }), b = el('button', { 'aria-label': e.n, title: `${e.n} (${i + 1})`, on: () => emote(i + 1) }, c); $('emotes').append(b); onIcon(c, e.id) }
onIcon($('bEmote').firstElementChild, 'e-wave');
$('bEmote').addEventListener('click', () => { $('emotes').hidden = !$('emotes').hidden; tone(520) });

// ---------- fishing tournaments ----------
// C: the one I'm in, { at, k, s, seen: everyone's last known score, done, card }. offer: one I could join. The rules are in cup.js
let C = null, offer = null, cupView = ''; const invited = new Map();
const cupTable = () => Cup.table([{ id: pid, name: P.name, s: C.s }, ...[...C.seen].map(([id, o]) => ({ id, ...o }))]);
function cupJoin(at, k, s = 0) { C = { at, k, s, seen: new Map(), done: false, went: Net.now() >= at }; offer = null; P.equip.cup = Cup.keep(C); save() }
function cupCatch(f) { if (!C || !Cup.running(C.at, Net.now())) return; C.s = Cup.add(C.k, C.s, f.lb); P.equip.cup = Cup.keep(C) }
function cupStep() {
  const now = Net.now(), os = playing(); offer = null; starry.clear(); for (const o of os) starry.set(o.name, Stars.of(o.lv));
  if (C) {
    for (const o of os) if (o.cup && o.cup.at === C.at && o.cup.k === C.k) C.seen.set(o.id, { name: o.name, s: Math.max(o.cup.s, C.seen.get(o.id)?.s || 0) });
    if (!C.went && now >= C.at) { C.went = true; tune([523, 523, 784], .12); toast('The tournament is on! 10 minutes. ' + Cup.KINDS[C.k].n + ' wins.', 4500) }
    if (!C.done && now > C.at + Cup.LAST + 4000) cupEnd();                                   // the last catches need a moment to arrive
    if (C.card && !panelKind && (scene === 'ride' || scene === 'lake' && F.st === 'idle')) { C.card = false; todayScreen('cup') }
    if (C.done && !Cup.check(C.at, C.k, C.s, now)) C = null;
  }
  if (!C || C.done) for (const o of os) {
    if (!o.cup || !Cup.open(o.cup.at, now) || C && C.at === o.cup.at) continue; offer ||= { ...o.cup, name: o.name };
    if (scene !== 'court' && now - (invited.get(o.id) || 0) > 60000) { invited.set(o.id, now); tune([659, 784, 659, 784], .09); toast(`${o.name} is in a fishing tournament: ${Cup.KINDS[o.cup.k].n}. Tap "Join in!" to play.`, 6000) }
  }
  raceNews(os, now);
  const b = $('bToday'), on = C && !C.done; b.className = TF.offer ? 'go' : lineup ? 'go' : on ? 'alt' : offer ? 'go' : '';
  setText(b, TF.offer ? 'Help ' + TF.offer.name : lineup ? 'Join in!' : on ? now < C.at ? 'Starts in ' + Cup.left(C.at, now) : `${Cup.left(C.at, now)}, ${Cup.nth(cupTable().find(r => r.id === pid).place)}` : offer ? 'Join in!' : `Today ${daily().filter(Daily.done).length}/3`);
  if (panelKind === 'today') cupRows();
}
function cupEnd() {
  const rows = cupTable(), won = Cup.won(rows, pid); C.done = C.card = true; delete P.equip.cup;
  if (won) { onBoard(b => { for (const m of Board.win(b, Date.now())) toast('Achievement: ' + m.n + '!', 5000); saveBoard() }); tune([523, 659, 784, 1047, 784, 1047, 1319], .1) } else tune([392, 523]);
  toast(won ? 'You won the tournament! The trophy is yours.' : rows.length < 2 ? 'Time\'s up! Nobody else joined, so there\'s no trophy this time.' : rows[0].s > 0 ? `Time's up! ${rows[0].name} won the tournament.` : 'Time\'s up! Nobody caught anything.', 6000); save();
}
// the tournament part of the Today window. The buttons are only made again when they change, so a tap is never lost
function cupRows(fresh) {
  const box = $('cup'); if (!box) return; const now = Net.now(), stage = C && !C.done ? 'in' + (now >= C.at) : (C ? 'done' : '') + (offer ? 'offer' + offer.at : 'none');
  if (fresh || stage !== cupView) {
    cupView = stage; const list = C ? [el('p', { id: 'cupTime', cls: 'soft' }), el('div', { id: 'cupList', cls: 'cup' })] : [];
    if (!C || C.done) list.push(offer ? el('button', { on: () => { cupJoin(offer.at, offer.k); tone(660); cupRows(true) } }, `Join ${offer.name}: ${Cup.KINDS[offer.k].n}`)
      : el('p', { cls: 'soft' }, C ? 'Start another one:' : 'Ten minutes, and the best catch wins a trophy. Everyone out riding can join, and any water counts. Pick what wins:'));
    if ((!C || C.done) && !offer) list.push(el('div', { cls: 'kinds' }, ...Cup.KINDS.map((q, k) => el('button', { on: () => { cupJoin(Math.round(Net.now() + Cup.WAIT), k); tone(660); cupRows(true) } }, q.n, el('small', {}, q.how)))));
    box.replaceChildren(...list);
  }
  if (!C) return; const rows = cupTable();
  setText($('cupTime'), C.done ? (Cup.won(rows, pid) ? 'You won! ' : '') + 'Final result, ' + Cup.KINDS[C.k].n.toLowerCase() + ':' : `${Cup.KINDS[C.k].n} wins. ` + (now < C.at ? 'Starts in ' : 'Time left: ') + Cup.left(C.at, now) + (rows.length < 2 ? '. Waiting for someone to join.' : ''));
  const key = JSON.stringify(rows), l = $('cupList'); if (l.dataset.k !== key) { l.dataset.k = key; l.replaceChildren(...rows.map(r => el('div', { cls: r.id === pid ? 'me' : '' }, el('b', {}, Cup.nth(r.place)), el('span', {}, r.name), el('span', { cls: 'money' }, Cup.say(C.k, r.s))))) }
}

// ---------- bike races ----------
// R: the one I'm in, { c: course, at: start time, gate: how many I've passed, done: my time, push: seconds of boost left, left: boosts left, seen: the others }. lineup: one I could join. Courses are in race.js
let R = null, lineup = null; const called = new Map();
const racing = () => !!R && !R.done && Net.now() >= R.at, waiting = () => !!R && !R.done && Net.now() < R.at;
const raceTable = () => Race.table([{ id: pid, name: P.name, done: R.done, far: Race.along(Race.COURSES[R.c], R.gate, me.x, me.y) }, ...[...R.seen].map(([id, o]) => ({ id, ...o }))]);
function raceStart(c, at) {
  if (scene === 'garage') leaveGarage(); if (scene === 'park') leavePark(); if (scene === 'golf') leaveGolf(); if (scene === 'sport') leaveSport();
  const q = Race.COURSES[c], [x, y] = q.pts[0], n = playing().filter(o => o.race && o.race.at === at && o.race.c === c).length; if (P.lvl < q.lvl) return toast(`${q.n} opens at level ${q.lvl}.`);
  hide(); leaveLake(); goTo(q.go); stopInput(); fade = 1; R = { c, at, gate: 0, done: 0, push: 0, left: Race.PUSHES, seen: new Map(), beep: 4 }; lineup = null; $('toasts').replaceChildren();
  const spots = [[0, 0], [0, 9], [9, 0], [0, -9], [-9, 0], [9, 9], [-9, -9], [9, -9]].filter(([a, b]) => open(x + a, y + b)), [a, b] = spots[n % spots.length], [gx, gy] = q.gates[0]; me.x = x + a; me.y = y + b; me.mv = false;
  me.dir = Math.abs(gx - x) > Math.abs(gy - y) ? 'side' : gy < y ? 'up' : 'down'; me.flip = gx < x; tone(520);
}
function raceNews(os, now) {                             // the other riders in my race, and races I could join
  lineup = null;
  if (R) { for (const o of os) if (o.race && o.race.at === R.at && o.race.c === R.c) { const was = R.seen.get(o.id), q = Race.COURSES[R.c]; R.seen.set(o.id, { name: o.name, done: was?.done || o.race.done, far: Race.along(q, o.race.gate, o.x, o.y), out: false }) }
    for (const [id, r] of R.seen) if (!r.done && !os.some(o => o.id === id && o.race?.at === R.at)) r.out = true }
  if (R && !R.done || scene === 'court') return;
  for (const o of os) if (o.race && now < o.race.at - 1500 && Race.COURSES[o.race.c].lvl <= P.lvl && R?.at !== o.race.at) { lineup ||= { ...o.race, name: o.name };
    if (now - (called.get(o.id) || 0) > 30000) { called.set(o.id, now); tune([523, 523, 784], .1); toast(`${o.name} is lining up for a bike race: ${COURSE_NAMES[o.race.c]}. Tap "Join in!" to ride.`, 6000) } }
}
function raceStep(dt) {
  if (!R) return; const now = Net.now(), q = Race.COURSES[R.c];
  if (R.done) { if (R.judge && now > R.judge) { R.judge = 0; readBoard(); const all = [...R.seen.values()]; if (all.length && !all.some(r => r.done && r.done < R.done)) { onBoard(b => { Board.add(b, 'racew'); saveBoard() }); tune([523, 659, 784, 1047, 1319], .09); const more = Math.round(R.paid.coins * Earn.RACEWIN); P.coins += more; hud(); save(); toast(`You won the race! +${more} coins`, 4000) } } if (panelKind === 'race') raceList(); if (now > R.at + Race.LONG + Race.AFTER) R = null; return }
  const togo = (R.at - now) / 1000; if (togo <= 3 && togo > 0 && Math.ceil(togo) < R.beep) { R.beep = Math.ceil(togo); tone(440, .12) } if (togo > 0) return;
  if (R.beep) { R.beep = 0; tone(880, .35); landed = false }
  R.push = Math.max(0, R.push - dt); const [x, y] = q.gates[R.gate];
  if (Math.hypot(me.x - x, me.y - y) < Race.NEAR) { R.gate++; if (R.gate < q.gates.length) tone(R.gate % q.per ? 660 : 990, .09); else raceDone() }
  if (R && !R.done && now > R.at + Race.LONG) { R = null; toast('That race is over. Try it again any time.') }
}
function raceDone() {
  const id = Race.COURSES[R.c].id; R.done = Math.max(Race.COURSES[R.c].least, Math.round((Net.now() - R.at) / 10) / 100); R.judge = Net.now() + 2000; R.push = 0; stopInput(); tune([659, 784, 1047]);
  onBoard(b => { R.was = Board.raced(b, id, R.done); R.told = true; saveBoard() }); dailyHit({ race: R.c }); R.paid = payFor('race', Earn.race());
  const again = () => raceStart(R.c, Math.round(Net.now() + (playing().length ? Race.WAIT : Race.SOLO)));
  show('race', el('div', { cls: 'win' }, el('h2', {}, Race.COURSES[R.c].n), el('p', { id: 'raceMine' }), paidLine(R.paid), el('div', { id: 'raceList', cls: 'cup' }), el('p', { id: 'raceBest', cls: 'soft' }), el('div', { cls: 'rowb' }, el('button', { on: again }, 'Race again'), el('button', { cls: 'alt', on: () => todayScreen('race') }, 'Other races'), el('button', { cls: 'alt', on: hide }, 'Keep riding')))); raceList();
}
// the fastest anyone has gone, as last read from the Leader Board
const record = id => Board.rank(LB.all, id, 'a', pid)[0];
function raceList() {
  const rows = raceTable(), l = $('raceList'), key = JSON.stringify(rows.map(r => [r.id, r.done, r.out])), top = record(Race.COURSES[R.c].id);
  setText($('raceMine'), `Your time: ${Race.clock(R.done)} seconds.` + (!R.told ? '' : !R.was ? ' That\'s your first time here.' : R.done < R.was ? ` New personal best! It was ${Race.clock(R.was)}.` : ` Your best is ${Race.clock(R.was)}.`));
  const first = rows[0], best = first.done && (!top || first.done < top.v) ? { v: first.done, id: first.id, n: first.name } : top && { v: top.v, id: top.id, n: top.r.n };      // someone in this race may have just beaten the record
  setText($('raceBest'), best ? `The record is ${Race.clock(best.v)}, by ${best.id === pid ? 'you' : best.n}.` : ''); if (l.dataset.k === key) return; l.dataset.k = key;
  l.replaceChildren(...(rows.length < 2 ? [] : rows.map(r => el('div', { cls: r.id === pid ? 'me' : '' }, el('b', {}, r.done ? Cup.nth(r.place) : ''), el('span', {}, r.name), el('span', { cls: 'money' }, r.done ? Race.clock(r.done) : r.out ? 'Left the race' : 'Still riding')))));
}
function raceRows() {
  const box = $('race'), mine = LB.me?.x || {}, os = playing().length; if (!box) return;
  box.replaceChildren(el('p', { cls: 'soft' }, `Ride through every gate as fast as you can. All race bikes are equally fast, and you get ${Race.PUSHES} boosts. ${os ? 'The others out riding get 20 seconds to join you.' : 'When others are out riding, they can join you.'}`), ...Race.COURSES.map((q, i) => { const top = record(q.id), lock = P.lvl < q.lvl;
    return el('div', { cls: 'it goal' + (lock ? ' locked' : '') }, el('div', {}, el('b', {}, q.n), el('p', {}, q.about), el('p', { cls: 'soft' }, [mine[q.id] ? `Your best: ${Race.clock(mine[q.id].v)}.` : 'You haven\'t ridden it yet.', top ? `Record: ${Race.clock(top.v)}, ${top.id === pid ? 'you' : top.r.n}.` : ''].join(' '))), el('button', { disabled: lock, on: () => raceStart(i, Math.round(Net.now() + (playing().length ? Race.WAIT : Race.SOLO))) }, lock ? 'Level ' + q.lvl : 'Race')) }));
}
function racePush() { if (waiting()) { if (!R.seen.size && R.at - Net.now() > 5000) R.at = Math.round(Net.now() + Race.SOLO) } else if (racing() && R.left && R.push <= 0) { R.left--; R.push = Race.BURST; tone(330, .3, .07, 'sawtooth', 0, 880) } }
function flag(x, y, r, end) {                            // a gate lies flat on the road, under the riders; the last one is checkered. Erick's, from party.py. r: to the middle of the ring
  const k = r * 390 / 330 * (1 + Math.sin(T * 5) * .06); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(IMG.gates, end ? 333 : 1, 1, 330, 208, x - k, y - k * .63, k * 2, k * 1.26); g.imageSmoothingEnabled = false;
}
function drawGates() { const q = Race.COURSES[R.c], n = q.gates.length; for (const [i, a] of [[R.gate + 1, .4], [R.gate, 1]]) if (i < n) { g.globalAlpha = a; flag(...scr(...q.gates[i]), Race.NEAR * ZOOM * .8, i === n - 1); g.globalAlpha = 1 } }
function drawRace() {                                    // the clock, lap and place, over the map
  const q = Race.COURSES[R.c], y = ((VW < VH ? 262 : 0) + App.safe.top) * VW / innerWidth + (VW < VH ? 0 : 58), now = Net.now(), togo = (R.at - now) / 1000;
  if (togo > 0) { text(q.n, VW / 2, y, 24, '#ffd23e'); if (togo > 3) text(`Starts in ${Math.ceil(togo)}`, VW / 2, y + 32, 22); else text(Math.ceil(togo) + '', VW / 2, VH * .72, 80, '#ffd23e'); if (R.seen.size) text('With ' + list([...R.seen.values()].map(r => r.name), 3), VW / 2, y + 60, 18); return }
  if (togo > -1) text('Go!', VW / 2, VH * .72, 80, '#8df08a'); text(Race.clock(-togo), VW / 2, y + 8, 34);
  text([q.laps > 1 && `Lap ${Math.min(q.laps, (R.gate / q.per | 0) + 1)} of ${q.laps}`, `Gate ${R.gate % q.per + 1} of ${q.per}`, R.seen.size && Cup.nth(raceTable().find(r => r.id === pid).place)].filter(Boolean).join('   '), VW / 2, y + 36, 19, '#ffd23e');
}

// ---------- how to play, and the home screen icon ----------
let helpAt = 0;
function helpScreen(i) {
  const h = HELP[i], end = i === HELP.length - 1, out = () => scene === 'title' ? titleScreen() : hide(), go = by => { tone(520); helpScreen(i + by) }; helpAt = i;
  show('help', el('div', { cls: 'win' }, el('h2', {}, h.t), el('canvas', { id: 'helpPic', cls: 'card', width: 480, height: 240, 'aria-hidden': 'true' }), el('p', {}, h.say[touch ? 0 : h.say.length - 1]),
    el('div', { cls: 'dots', role: 'img', 'aria-label': `Page ${i + 1} of ${HELP.length}` }, ...HELP.map((_, k) => el('i', { cls: k === i ? 'on' : '' }))),
    el('div', { cls: 'rowb' }, end ? el('button', { on: () => { tone(660); out() } }, scene === 'title' ? 'Got it' : 'Start riding') : el('button', { on: () => go(1) }, 'Next'), i > 0 && el('button', { cls: 'alt', on: () => go(-1) }, 'Back'), end ? el('button', { cls: 'alt', on: tipScreen }, 'More tips') : el('button', { cls: 'alt', on: out }, 'Skip')))); helpPic();
}
function tipScreen() { tone(520); show('tips', el('div', { cls: 'win' }, el('h2', {}, 'More tips'), el('div', { cls: 'items tips' }, ...TIPS.flatMap(([h, s]) => [el('h3', {}, h), el('p', {}, s)])), el('div', { cls: 'rowb' }, el('button', { on: () => scene === 'title' ? titleScreen() : hide() }, 'Got it'), el('button', { cls: 'alt', on: () => helpScreen(0) }, 'How to play')))) }
// the moving picture on each page, made from the game's own art
function helpPic() {
  const c = $('helpPic'); if (!c) return; const x = c.getContext('2d'), k = HELP[helpAt].pic, av = P ? P.av : 'jagger', t = T, W = 480, H = 240; x.imageSmoothingEnabled = false;
  const say = (s, X, Y, size, col = '#fff3d6') => { x.font = `400 ${size}px 'Jersey 20','Trebuchet MS',sans-serif`; x.textAlign = 'center'; x.lineJoin = 'round'; x.lineWidth = size / 4; x.strokeStyle = '#141224'; x.strokeText(s, X, Y); x.fillStyle = col; x.fillText(s, X, Y) };
  const map = (X, Y) => x.drawImage(IMG.map, ...[X - 120, Y - 60, 240, 120].map(v => v * IMG.map.width / PLACES[0].w), 0, 0, W, H) || drawSpots(x, 0, (120 - X) * 2, (60 - Y) * 2, 2), disc = (X, Y, r, c) => { x.fillStyle = c; x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill() }, button = (s, X, Y, on) => { disc(X, Y, 36, '#141224'); disc(X, Y, 32, on ? '#ff6b6b' : '#dd1322'); say(s, X, Y + 7, 21, '#fff') },
    joypad = (X, Y, side, lit) => { disc(X, Y, 45, '#141224'); disc(X, Y, 41, '#e9dfc4'); if (lit) { x.fillStyle = '#ffd23e'; x.beginPath(); x.arc(X, Y, 41, side > 0 ? -Math.PI / 2 : Math.PI / 2, side > 0 ? Math.PI / 2 : Math.PI * 1.5); x.fill() } disc(X + side * 18, Y, 21, '#141224'); disc(X + side * 18, Y, 18, '#3b6fc4') };
  if (k === 'ride') { const X = 940 + Math.sin(t * .9) * 60, right = Math.cos(t * .9) > 0; map(X, 420); spr(x, av, 'side' + Math.floor(t * 10) % 8, 240, 138, { flip: !right, k: .9 }); if (touch) joypad(62, 178, right ? 1 : -1) }
  else if (k === 'market') { map(440, 112); spr(x, av, 'side' + Math.floor(t * 8) % 8, 196, 196, { k: 1.4 }); for (let i = 0; i < 3; i++) thing(x, ['bluegill', 'bass', 'crappie'][i], 62, 50 + i * 62, 92); const a = t * 1.2 % 1; x.globalAlpha = 1 - a; say('+36 coins', 330, 56 - a * 24, 30, '#ffd23e'); x.globalAlpha = 1 }
  else if (k === 'more') { map(182, 330); CREW.slice(0, 5).forEach((a, i) => spr(x, a, i < 2 ? 'side' + (Math.floor(t * 9) + i * 3) % 8 : ['cheer0', 'drib0' + Math.floor(t * 8) % 6, 'ready1'][i - 2], [66, 158, 256, 342, 428][i], 214, { k: i < 2 ? 1.05 : .75 })) }
  else {                                                 // the water
    const B = IMG.back; x.drawImage(B, 0, 0, B.width, B.height, 0, 84 - B.height * W / B.width, W, B.height * W / B.width); PLACES[0].deep.forEach((q, i) => { x.fillStyle = q; x.fillRect(0, 84 + i * 16, W, 200) }); x.fillStyle = '#b37443'; x.fillRect(0, 196, W, 44); x.fillStyle = '#6d4020'; for (let i = 0; i < 9; i++) x.fillRect(i * 60 - 20, 196, 3, 44); x.fillStyle = '#c98d58'; x.fillRect(0, 196, W, 4);
    const u = t % 3, st = k === 'cast' ? u < 1.2 ? 'throw' + Math.min(4, 1 + Math.floor(u * 5)) : u < 1.6 ? 'throw6' : 'wait1' : k === 'yank' ? u < 1.8 ? 'wait' + (1 + Math.floor(u * 3) % 6) : 'pull2' : 'pull' + (2 + Math.floor(t * 6) % 3), f = pose(st), z = .86, X = 170, Y = 232, side = Math.sin(t * 1.3) > 0 ? 1 : -1;
    const hx = X + (f.h[0] - 144) * f.k * z, hy = Y + (f.h[1] - 200) * f.k * z, tx = hx + f.t[0] * z, ty = hy + f.t[1] * z; for (const [q, w] of [['#141224', 6], ['#8a5a2c', 3]]) { x.strokeStyle = q; x.lineWidth = w; x.beginPath(); x.moveTo(hx, hy); x.lineTo(tx, ty); x.stroke() }
    const dip = k === 'yank' && u > 1.4, out = k === 'cast' ? Math.max(0, Math.min(1, (u - 1.25) / .5)) : 1, bx = lerp(tx, k === 'fight' ? 320 + Math.sin(t * 1.3) * 60 : 320, out), by = lerp(ty + 14, 122, out) - Math.sin(out * Math.PI) * 40 + (dip ? 8 : 0); x.strokeStyle = '#f4f8ff'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(tx, ty); x.lineTo(bx, by - 4); x.stroke();
    if (k === 'fight' || dip) thing(x, Math.floor(t * 8) % 2 ? 'sp1' : 'sp2', bx, by - 6, 60); else thing(x, 'bob', bx, by, 18);
    if (k === 'cast') { button(u < 1.2 ? 'Hold' : 'Let go', 420, 190, u < 1.2); if (u < 1.2) { x.fillStyle = '#141224'; x.fillRect(150, 14, 184, 24); x.fillStyle = '#ffd23e'; x.fillRect(154, 18, 176 * u / 1.2, 16) } }
    if (k === 'yank') { button('Yank', 420, 190, dip && Math.floor(t * 8) % 2); if (dip) say('!!', X, 40, 44, '#ff3b30') }
    if (k === 'fight') { say(side > 0 ? 'Go right ▶' : '◀ Go left', 240, 40, 32, '#ffd23e'); joypad(62, 180, side, true); button('Yank', 420, 190, Math.floor(t * 4) % 2) }
  }
}
// on phones, or wherever the browser has its own install window
const canInstall = () => !App.alone && (App.offer || matchMedia('(pointer: coarse)').matches);
function installScreen() {
  tone(520); const back = () => scene === 'title' ? titleScreen() : menuScreen(), li = (...s) => el('ol', { cls: 'steps' }, ...s.map(t => el('li', {}, t)));
  const ask = async e => { const o = App.offer; e.currentTarget.disabled = true; App.offer = null; try { await o.prompt() } catch {} back() };
  show('install', el('div', { cls: 'win' }, el('h2', {}, 'Put it on your home screen'), el('p', {}, 'You get an icon like any other app, and the game fills the whole screen.'),
    App.offer ? el('button', { on: ask }, 'Add the icon') : App.ios ? li('Open this page in Safari, if it isn\'t already.', 'Tap Share, the square with an arrow pointing up. If you don\'t see it, tap the three dots first.', 'Scroll down and tap Add to Home Screen, then Add.') : li('Open this page in Chrome, if it isn\'t already.', 'Tap the three dots in the corner.', 'Tap Add to Home screen or Install app, and follow along.'),
    el('p', { cls: 'soft' }, 'The first time you open the icon, sign in with your name and PIN. After that you stay signed in on this phone until you tap Save and quit, and you can play without a connection.'), el('div', { cls: 'rowb' }, el('button', { cls: 'alt', on: back }, 'Back'))));
}
App.onOffer = () => { if (scene === 'title' && panelKind === 'title' && !panel.querySelector('form, .avs')) titleScreen() };

// can this phone play without a connection yet? Fills in by itself while the menu is open
function offlineLine() {
  const line = el('p', { cls: 'soft', role: 'status' }), b = el('button', { cls: 'alt', hidden: true, on: () => { b.hidden = true; Pics.getAll(true) } }, 'Download the game');
  const look = async () => { const k = await Pics.kept(); if (k === null) return; setText(line, k >= 1 ? 'This device can play without a connection.' : `Getting ready to play without a connection: ${Math.floor(k * 100)}%`); b.hidden = k >= 1 || !Pics.saver() || b.dataset.on === '1'; if (k < 1 && line.isConnected) setTimeout(look, 1500) };
  b.addEventListener('click', () => { b.dataset.on = '1' }); setTimeout(look); return [line, b];
}
function menuScreen() {
  const os = playing(), [offline, download] = offlineLine();
  show('menu', el('div', { cls: 'win' }, el('h2', {}, 'Menu'), el('p', {}, os.length ? 'Out riding with you: ' + os.map(o => `${o.name} (${Stars.say(o.lv).replace('Level', 'level').replace(',', ' with')})`).join(', ') : Net.on ? 'Nobody else is out riding right now. Up to ' + CROWD + ' can play together.' : 'You\'re offline. Other players show up when the connection is back.'), offline,
    el('div', { cls: 'rowb' }, el('button', { on: hide }, 'Keep playing'), el('button', { cls: 'alt', on: () => helpScreen(0) }, 'How to play'), ...[['m', 'Music'], ['f', 'Sounds']].map(([k, n]) => el('button', { cls: 'alt', on: e => { Sound.set(k, !Sound.on(k)); e.currentTarget.textContent = `${n}: ${Sound.on(k) ? 'on' : 'off'}`; tone(660) } }, `${n}: ${Sound.on(k) ? 'on' : 'off'}`)), App.buzzes && el('button', { cls: 'alt', on: e => { App.buzzOn = !App.buzzOn; try { localStorage.setItem('gg-buzz', App.buzzOn ? 'on' : 'off') } catch {} App.buzz(60); e.currentTarget.textContent = App.buzzOn ? 'Buzz: on' : 'Buzz: off' } }, App.buzzOn ? 'Buzz: on' : 'Buzz: off'), el('button', { cls: 'alt', on: invite }, 'Invite'), canInstall() && el('button', { cls: 'alt', on: installScreen }, 'Put it on your home screen'), download, el('button', { cls: 'alt', on: pinScreen }, 'Change PIN'), el('button', { cls: 'alt', on: quitGame }, 'Save and quit'))));
}
function pinScreen() {
  tone(520); const err = el('p', { cls: 'err', role: 'alert' }), old = pinField('pinOld'), pin = pinField('pinNew'), again = pinField('pinAgain'), go = el('button', { type: 'submit' }, 'Change PIN');
  const no = (why, f) => { err.textContent = why; f.focus() };
  const form = el('form', { cls: 'win', noValidate: true, on: async e => {
    e.preventDefault(); if (go.disabled) return;
    if (!old.value) return no('Type your current PIN first.', old);
    if (pinProblem(pin.value, true)) return no(pinProblem(pin.value, true), pin);
    if (pin.value !== again.value) { again.value = ''; return no('The two new PINs don\'t match. Type the new one again.', again) }
    if (pin.value === old.value) return no('That\'s the PIN you have now. Pick a different one.', pin);
    go.disabled = true; err.textContent = '';
    try { await Store.changePin(old.value, pin.value) } catch (e) { go.disabled = false; old.value = ''; if (form.isConnected) no(e.message, old); return }
    // the player may have closed this, or been signed out, while it was working
    if (!form.isConnected) { if (P) toast('Your PIN is changed.', 5000); return }
    tune([523, 659, 784]);
    const ok = el('button', { on: hide }, 'Keep playing'); show('menu', el('div', { cls: 'win' }, el('h2', {}, 'Your PIN is changed'), el('p', { role: 'status' }, `Use the new one the next time you sign in as ${P.name}, on any phone or computer. Your coins, gear and level stay the same.`), el('div', { cls: 'rowb' }, ok))); ok.focus();
  } }, el('h2', {}, 'Change PIN'), el('label', {}, 'Your PIN now', old), el('label', {}, 'New PIN, 4 to 8 numbers', pin), el('label', {}, 'New PIN again', again),
    el('p', { cls: 'soft' }, 'Don\'t use the PIN from a phone or a bank card, and don\'t share it. A forgotten PIN can\'t be looked up.'), err,
    el('div', { cls: 'rowb' }, go, el('button', { type: 'button', cls: 'alt', on: menuScreen }, 'Back')));
  show('menu', form); old.focus();
}

// ---------- controls ----------
const keys = new Set(); let held = false;
const KEY = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
const lean = () => (Math.abs(joy.x) > .3 ? Math.sign(joy.x) : 0) || (keys.has('l') ? -1 : 0) + (keys.has('r') ? 1 : 0);
const padded = () => scene === 'court' || scene === 'garage' || scene === 'park' || scene === 'golf' || scene === 'sport';      // the places where all three round buttons do something
function stopInput() { if (GF?.s?.st === 'power') { GF.s.st = 'aim'; GF.s.p = 0 } keys.clear(); joyOff(); HC.tb = false; if (scene === 'court' && HC.m) mine().pow = null; if (scene === 'sport' && SP.m?.p?.[SP.i]) SP.m.p[SP.i].pow = null; if (held) release() }
addEventListener('keydown', e => {
  if (scene === 'title') return;
  if (panelKind) { if (e.key === 'Escape') { panelKind === 'catch' ? keep() : hide() } else if (panelKind === 'catch' && (e.code === 'Space' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); keep() } return }
  if (KEY[e.code]) { keys.add(KEY[e.code]); e.preventDefault(); if (scene === 'golf' && !e.repeat && 'ud'.includes(KEY[e.code])) golfClub(KEY[e.code] === 'u' ? -1 : 1) }
  else if (e.code === 'Space' || e.code === 'Enter') { if (e.target.tagName === 'BUTTON' && !['b1', 'b2', 'b3', 'b4'].includes(e.target.id)) return; e.preventDefault(); if (!e.repeat) press() }
  else if (padded() && (e.code === 'KeyX' || e.code === 'KeyF')) { if (!e.repeat) padTwo() }
  else if ((scene === 'court' || scene === 'garage') && (e.code === 'KeyZ' || e.code === 'KeyV')) { if (!e.repeat) scene === 'court' ? courtPass() : cardsOn() ? cardPress(4) : slotsOn() ? slotBet() : poolOn() || dartsOn() || someones() && visitScreen() }
  else if (cardsOn() && (/^Shift|^KeyC$/.test(e.code) || /^Digit[1-7]$/.test(e.code))) { if (!e.repeat) e.code[0] === 'D' ? cardChip(e.code[5] - 1) : cardPress(3) }
  else if (scene === 'sport' && /^Shift|^KeyC$/.test(e.code)) { if (!e.repeat) sportThree() }
  else if (padded() && /^Shift|^KeyC$/.test(e.code)) HC.tb = true;
  else if (/^Digit[1-6]$/.test(e.code) && !e.repeat && playing().length) emote(+e.code[5]);
  else if (e.code === 'KeyT' && scene === 'lake') tackleScreen();
  else if (e.key === 'Escape') scene === 'lake' ? leaveLake() : scene === 'garage' ? cardsOn() ? leaveCards() : slotsOn() ? closeSlots() : poolOn() ? poolMenu() : dartsOn() ? dartsMenu() : leaveGarage() : scene === 'park' ? leavePark() : scene === 'golf' ? golfScreen() : scene === 'court' ? courtMenu() : scene === 'sport' ? sportMenu() : menuScreen();
});
addEventListener('keyup', e => { if (KEY[e.code]) keys.delete(KEY[e.code]); if (e.code === 'Space' || e.code === 'Enter') release(); if (/^Shift|^KeyC$/.test(e.code)) HC.tb = false });
addEventListener('blur', stopInput);
document.addEventListener('visibilitychange', () => document.hidden && stopInput());
// one round stick on the left and round buttons on the right, wherever you are. On the map a finger can also drag anywhere, and the stick follows it
const joy = { id: null, x: 0, y: 0, from: null };        // from: where a drag on the map began
const joyOff = () => { joy.x = joy.y = 0; $('joyKnob').style.transform = '' };
function joyAt(e) {
  const r = $('joy').getBoundingClientRect(), full = r.width * .36, f = joy.from, R = f ? 45 : full, x = e.clientX - (f ? f[0] : r.left + r.width / 2), y = e.clientY - (f ? f[1] : r.top + r.height / 2), d = Math.hypot(x, y), k = (d > R ? R / d : 1) * full / R, w = d < R * .2 ? 0 : Math.min(1, d / R / .8) / d;
  joy.x = x * w || 0; joy.y = y * w || 0; $('joyKnob').style.transform = `translate(${x * k}px,${y * k}px)`;
}
for (const c of [cv, $('joy')]) {
  c.addEventListener('pointerdown', e => {
    if (c === cv) { if (!P || panelKind) return; cv.focus({ preventScroll: true }); if (scene === 'garage') return dartsOn() || poolOn() || slotsOn() || cardsOn() ? undefined : void takeDown(e); if (scene !== 'ride' || joy.id != null) return } else e.preventDefault();
    joy.id = e.pointerId; joy.from = c === cv ? [e.clientX, e.clientY] : null; c.setPointerCapture(e.pointerId); joyAt(e);
  });
  c.addEventListener('pointermove', e => { if (joy.id === e.pointerId) joyAt(e) });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) c.addEventListener(t, e => { if (joy.id === e.pointerId) { joy.id = null; joyOff() } });
}
for (const [id, down, up] of [['b1', () => { press(); if (scene === 'park' && PK.s.air > 0) PK.press = false }, () => release()], ['b2', () => padTwo()], ['b4', () => scene === 'garage' ? cardsOn() ? cardPress(4) : slotsOn() ? slotBet() : poolOn() || dartsOn() || someones() && visitScreen() : courtPass()], ['b3', () => { if (cardsOn()) cardPress(3); else if (slotsOn()) slotOdds(); else if (scene === 'sport') sportThree(); else HC.tb = true }, () => { HC.tb = false }]]) {
  $(id).addEventListener('pointerdown', e => { e.preventDefault(); $(id).setPointerCapture(e.pointerId); down() }); if (up) for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $(id).addEventListener(t, up);
}
$('bBack').addEventListener('click', () => { scene === 'court' ? leaveCourt() : scene === 'garage' ? cardsOn() ? leaveCards() : slotsOn() ? closeSlots() : poolOn() ? leavePool() : dartsOn() ? leaveDarts() : leaveGarage() : scene === 'park' ? leavePark() : scene === 'golf' ? leaveGolf() : scene === 'sport' ? leaveSport() : scene === 'ride' ? me.boat ? tieUp() : (R = null, toast('You left the race.')) : leaveLake(); if (!panelKind) cv.focus({ preventScroll: true }) }); $('bBox').addEventListener('click', () => scene === 'court' ? courtMenu() : scene === 'garage' ? decorScreen() : scene === 'park' ? runTricks() : scene === 'golf' ? golfScreen() : F.st === 'fight' ? waitHelp() : tackleScreen());
$('bLog').addEventListener('click', () => logScreen()); $('bToday').addEventListener('click', () => { if (TF.offer) helpOut(TF.offer); else if (lineup) raceStart(lineup.c, lineup.at); else todayScreen(C && !C.done || offer ? 'cup' : undefined) }); $('bMenu').addEventListener('click', () => menuScreen());
// app.js stops the gestures that zoom the page. These stop the ones that start on the controls, and if it's zoomed anyway, setting the page's size again puts it back
for (const c of [cv, $('joy'), ...['b1', 'b2', 'b3', 'b4'].map($)]) c.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
{ const meta = document.querySelector('meta[name=viewport]'), was = meta.content, vv = window.visualViewport; let wait = 0; const check = () => { clearTimeout(wait); wait = setTimeout(() => { if (vv.scale < 1.02) return; meta.content = was.replace('initial-scale=1,', 'initial-scale=1,minimum-scale=1,'); setTimeout(() => { meta.content = was }, 120) }, 200) }; vv?.addEventListener('resize', check); vv?.addEventListener('scroll', check) }
document.addEventListener('contextmenu', e => { if (e.target.tagName !== 'INPUT') e.preventDefault() });

// The season's look is painted onto a place's pictures when someone gets there, the ones by the water a little later while nothing much is happening. The last place's are let go, because each takes a lot of a phone's memory
function dress(i) {
  const mine = Pics.SETS[PLACES[i].map]; Season.drop(PLACES.flatMap((p, n) => n === i ? [] : [p.map, p.back, p.shore]).filter(n => n && n !== 'map' && !mine.includes(n) && !(PLACES[i].back === n)));
  [PLACES[i].back, PLACES[i].shore, 'cover'].forEach((n, k) => n && setTimeout(() => { if (P && here === i) IMG[n] }, 3000 + k * 600));
}
function goTo(i) { if (P) dress(i); here = i; me.boat = me.cap = me.seat = 0; me.crew = []; F.help = F.mate = null; Bank.COVER = Bank.LAKES[i]; F.st = 'idle' }
const shut = i => !!PLACES[i].lvl && !openTo(PLACES[i]); let told = 0;
// ride into a way out and you're in the next place
function ways() {
  const w = me.mv && !racing() && !me.boat && place().ways.find(w => Math.hypot(me.x - w.x, me.y - w.y) < w.r); if (!w) return;
  if (shut(w.go)) { if (T > told) { told = T + 6; tone(180, .2); toast(`${w.label} opens at level ${PLACES[w.go].lvl}. You're level ${P.lvl}. Catch more fish to level up.`, 5000) } return }
  const same = w.go === here; goTo(w.go); me.x = w.to[0]; me.y = w.to[1]; me.dir = w.dir; me.flip = !!w.flip; me.mv = false; landed = true; fade = 1; tune(w.go ? [523, 659, 784, 1047] : [784, 659, 523], .09); toast(same ? w.label : w.go ? `Welcome to ${place().water}!` : 'Back in Grandview', 3000); noShadows();
}
const alongside = o => o.place === here, together = o => alongside(o) && !!o.boat === !!me.boat && (!me.boat || aboard(o) || Math.hypot(o.x - me.x, o.y - me.y) < 130);      // together: close enough to fish side by side. Boats see only boats
// ---------- boats ----------
const boatNo = () => BOATS.findIndex(b => b.id === P.equip.boat && has(b.id)) + 1;
function shove(n) {                                      // off the dock. n: which boat
  if (!n && place().free) return dockScreen();
  if (!n && !boatNo()) { tab = 'boat'; trying = {}; tone(520); return homeScreen() }
  me.boat = n || boatNo(); me.cap = me.seat = 0; me.crew = []; [me.x, me.y] = place().off; me.a = 0; me.sp = 0; me.dir = 'side'; me.flip = false; me.mv = false; landed = true; tune([196, 262, 330], .1, 'triangle');
  if (!P.equip.sailed) { P.equip.sailed = '1'; save(); toast('Steer for the dark water. The deeper it is, the bigger the fish. Stop anywhere to cast.', 7000) }
}
// ---------- the pontoon: one steers, up to three more ride along, and everyone fishes ----------
// Each page only says whose boat it's in (cap) and which seat. Whoever has the wheel shares where it is, and the rest follow. If they get off or lose the connection, the next one aboard takes the wheel
const atWheel = o => o.boat === RAFT && !o.cap, raftOf = o => o.boat === RAFT ? o.cap || o.joined : 0, myRaft = () => me.boat === RAFT ? me.cap || joined : 0, aboard = o => !!myRaft() && o.place === here && raftOf(o) === myRaft();
const riders = cap => playing().filter(o => o.place === here && raftOf(o) === cap), rafts = () => playing().filter(o => atWheel(o) && o.place === here), seatIn = cap => { const got = riders(cap).map(o => o.cap ? o.seat : 0); return [1, 2, 3].find(i => !got.includes(i)) || 0 };
const seatX = i => Bank.BOATAT + PONTOON.spots[i], FISHING = ['cast', 'wait', 'lure', 'bite', 'fight', 'snag'];
function getOn(o, quiet) {                               // o: who has the wheel
  const seat = seatIn(o.joined); if (!seat) return quiet || toast('That pontoon is full. Take another one, they\'re free.'), false;
  me.boat = RAFT; me.cap = o.joined; me.seat = seat; me.x = o.x; me.y = o.y; me.dir = o.dir; me.flip = o.flip; me.a = Boat.angle(o.dir, o.flip); me.mv = false; me.lost = 0; me.crew = riders(o.joined).map(q => q.joined); if (!quiet) { landed = true; fade = .7; tune([196, 262, 330], .1, 'triangle'); toast(`You're aboard with ${o.name}. Tap Fish any time.`, 4500) } return true;
}
function dockScreen() {
  const out = rafts(), own = boatNo(); if (!out.length && !own) return shove(RAFT); tone(520); $('toasts').replaceChildren();
  show('dock', el('div', { cls: 'win' }, el('h2', {}, 'At the dock'), el('p', { cls: 'soft' }, 'The pontoon is free and holds four. Whoever takes it out steers, and everyone aboard can fish.'), el('div', { cls: 'list' },
    ...out.map(o => { const n = riders(o.joined).length; return el('button', { cls: 'pl', disabled: n > 3, on: () => { hide(); const q = rafts().find(q => q.id === o.id); q ? getOn(q) : toast('That one just came back in.') } }, face(o), el('span', {}, 'Ride with ' + o.name, el('small', {}, n > 3 ? 'Full' : `${n} of 4 aboard`))) }),
    el('button', { on: () => { hide(); shove(RAFT) } }, out.length ? 'Take out another pontoon' : 'Take out the pontoon'), own > 0 && el('button', { on: () => { hide(); shove(own) } }, `Use my ${BOATS[own - 1].name}`)), el('div', { cls: 'rowb' }, el('button', { cls: 'alt', on: hide }, 'Back'))));
}
const seenOut = new Set();                               // whose pontoon I've been told about
// runs every frame. Aboard someone's pontoon, I go where it goes
function follow(dt) {
  if (me.boat !== RAFT || !me.cap) return; const c = playing().find(o => o.joined === me.cap && atWheel(o) && o.place === here); if (!c) return void (me.mv = false);
  const k = Math.hypot(c.x - me.x, c.y - me.y) > 200 ? 1 : Math.min(1, dt * 8); me.x = lerp(me.x, c.x, k); me.y = lerp(me.y, c.y, k); me.dir = c.dir; me.flip = c.flip; me.mv = c.mv; me.a = Boat.turn(me.a, Boat.angle(c.dir, c.flip), dt * 7);
  if (c.mv && scene === 'lake' && F.st === 'idle' && !F.help && !panelKind) { leaveLake(); toast(`${c.name} is moving the boat.`, 2500) }
}
// a few times a second: who is aboard, and who takes the wheel if nobody has it
function raftStep() {
  if (place().free && !me.boat) for (const o of rafts()) if (!seenOut.has(o.joined)) { seenOut.add(o.joined); if (scene === 'ride' && riders(o.joined).length < 4) toast(`${o.name} took a pontoon out. Get on with them at the dock!`, 5000) }
  if (me.boat !== RAFT || !Net.on) return; const all = playing().filter(o => o.place === here && o.boat === RAFT);
  if (!me.cap) { me.crew = riders(joined).map(o => o.joined); return }
  const c = all.find(o => o.joined === me.cap && !o.cap);
  if (c) {
    me.lost = 0; me.crew = riders(me.cap).map(o => o.joined); if (F.help) return;
    if (riders(me.cap).some(o => o.cap && o.seat === me.seat && o.joined < joined)) { me.seat = seatIn(me.cap); if (!me.seat) { me.seat = 1; tieUp(); toast('That pontoon was full, so you\'re back at the dock.', 4000) } }      // two got on at the same moment
    return;
  }
  if (F.help) return; me.lost = (me.lost || 0) + .12; const next = all.find(o => !o.cap && me.crew.includes(o.joined)); if (next && getOn(next, true)) return toast(`${next.name} has the wheel now.`, 3000);
  const gone = playing().some(o => o.joined === me.cap), mates = all.filter(o => o.cap === me.cap), first = !mates.some(o => o.seat < me.seat || o.seat === me.seat && o.joined < joined);      // gone: they got off. Otherwise it may only be their connection, so give it a moment
  if (me.lost > (gone ? .3 : 3) && first || me.lost > 9) { me.cap = me.seat = 0; me.sp = 0; me.lost = 0; toast('You have the wheel now!', 4000); tune([392, 523], .1, 'triangle') }
}
// who aboard has a line in the water, so the boat has to stay put
const lineOut = () => riders(joined).find(o => o.cap && o.scene === 'lake' && FISHING.includes(o.st)); let waitTold = 0;
function tieUp() { if (!me.boat) return; if (scene === 'lake') leaveLake(); if (myRaft() && !me.cap) { const o = riders(joined).sort((a, b) => a.seat - b.seat)[0]; if (o) toast(`${o.name} has the wheel now.`, 3000) } me.boat = me.cap = me.seat = 0; me.crew = []; [me.x, me.y] = place().dock; me.dir = 'side'; me.flip = true; me.mv = false; landed = true; tune([330, 262, 196], .1, 'triangle') }
const GARAGE = PLACES[0].garage = { x: 490, y: 284, sign: [480, 222] }, atGarage = () => { const q = place().garage; return !!q && Math.hypot(me.x - q.x, me.y - q.y) < 22 };
const PARK = { x: 725, y: 322, sign: [725, 268] }, atPark = () => !here && me.x > 684 && me.x < 776 && me.y > 280 && me.y < 336;
const GOLF = { x: 1185, y: 1117, sign: [1232, 1105], at: [1165, 1106, 94, 80] }, atGolf = () => !here && me.x > 1164 && me.x < 1208 && me.y > 1100 && me.y < 1130;
function near() {
  if (me.boat) return Math.hypot(me.x - place().off[0], me.y - place().off[1]) < 34 ? 'dock' : 'lake'; if (place().dock && Math.hypot(me.x - place().dock[0], me.y - place().dock[1]) < 27) return 'boat';
  const BANK = place().bank, [mx, my] = place().market || [-99, -99]; if (Math.hypot(me.x - mx, me.y - my) < 30) return 'home'; const p = place().pier; if (p && me.x > p[0] && me.x < p[2] && me.y > p[1] && me.y < p[3]) return 'lake'; if (atCourt()) return 'court'; if (atGarage()) return 'garage'; if (atPark()) return 'park'; if (atGolf()) return 'golf'; if (!here && Coco.near(me.x, me.y)) return 'cocos'; if (place().dry && place().market) { const k = Fields.near(me.x, me.y); if (k >= 0) return Fields.LIST[k].id } if (folkNear() >= 0) return 'folk';
  let d = 1e9; for (let i = 1; i < BANK.length; i++) { const [a, b] = BANK[i - 1], [c, e] = BANK[i], t = clamp(((me.x - a) * (c - a) + (me.y - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2), 0, 1); d = Math.min(d, Math.hypot(me.x - a - t * (c - a), me.y - b - t * (e - b))) }
  return d < (place().reach || 17) || (!here && me.x > 844 && me.x < 892 && me.y > 895 && me.y < 924) ? 'lake' : '';
}
function press() {
  if (panelKind || !P || held) return; held = true;
  if (scene === 'ride') { held = false; if (racing() || waiting()) return racePush(); const n = near(); if (n === 'court') enterCourt(); else if (n === 'garage') enterGarage(pid); else if (n === 'park') enterPark(); else if (n === 'golf') enterGolf(); else if (n === 'cocos') enterGarage(Coco.ID); else if (Fields.AT[n]) enterSport(Fields.LIST.findIndex(k => k.id === n)); else if (n === 'folk') talk(folkNear()); else if (n === 'boat') shove(); else if (n === 'dock') tieUp(); else if (n === 'home') { trying = {}; enterGarage(Market.ID); if (!packed().length) { setPack(['bait0']); save(); toast('Fresh Red Worms are in your tackle box. They\'re always free.', 4500) } } else if (n === 'lake') { scene = 'lake'; F.st = 'idle'; stepUp(); tone(440, .2, .08, 'triangle', 0, 880); if (P.bucket.length >= cap()) toast('Your bucket is full. Ride to the Market to turn in your fish.') } }
  else if (scene === 'lake') fishPress(); else if (scene === 'court') courtPress(); else if (scene === 'garage') { held = false; cardsOn() ? cardPress(1) : slotsOn() ? slotPull() : poolOn() ? poolPress() : dartsOn() ? throwDart() : useSpot() } else if (scene === 'park') PK.press = true; else if (scene === 'sport') sportPress();
}
function release() { if (!held) return; held = false; if (scene === 'lake') fishRelease(); else if (scene === 'court') courtRelease(); else if (scene === 'sport') sportRelease() }
function leaveLake() { if (scene !== 'lake') return; if (F.help) return goHome(); F.st = 'idle'; scene = 'ride'; held = false; cv.focus({ preventScroll: true }) }

// ---------- riding ----------
function ride(dt) {
  if (me.cap) return; if (me.boat) me.a = Boat.turn(me.a, Boat.angle(me.dir, me.flip), dt * 7);
  let dx = keys.has('r') - keys.has('l'), dy = keys.has('d') - keys.has('u'); if (!dx && !dy) { dx = joy.x; dy = joy.y }
  me.slipT = Math.max(0, (me.slipT || 0) - dt); me.mv = false; if (waiting()) return; if (!dx && !dy) landed = false; let go = (dx || dy) && !panelKind && !landed; if (go && me.boat === RAFT) { const o = lineOut(); if (o) { go = false; if (T > waitTold) { waitTold = T + 4; toast(`${o.name} has a line in the water. Wait until they reel in.`, 3000) } } } if (me.boat) me.sp = lerp(me.sp, go ? craft(me.boat).speed : 0, Math.min(1, dt * 2.6)); if (!go) return;       // landed: let go first, so nobody rides straight back
  const v = (me.boat ? me.sp : racing() ? Race.SPEED * (R.push > 0 ? Race.PUSH : 1) : RIDE * (has('tires') ? 1.35 : 1)) * dt, a = Math.atan2(dy, dx);
  for (const off of [0, .35, -.35, .7, -.7, 1.05, -1.05, 1.3, -1.3]) {       // steer along the curb instead of stopping dead
    const c = Math.cos(a + off), s = Math.sin(a + off), k = Math.cos(off) * .5 + .5, nx = me.x + c * v * k, ny = me.y + s * v * k;
    if (open(nx, ny) && open(nx + c * 3, ny + s * 3)) {
      me.x = nx; me.y = ny; me.mv = true; me.ph += v * k * .16;
      const l = Math.hypot(dx, dy), w = Math.abs(dx) / l; if (w > .38) { me.dir = w > .92 ? 'side' : dy < 0 ? 'uside' : 'dside'; me.flip = dx < 0 } else me.dir = dy < 0 ? 'up' : 'down';
      return ways();
    }
  }
  for (const q of [1, -1]) if (!(me.slipT > 0 && q !== me.slip)) for (const d of [2, 4]) {                          // a notch in the curb: slip sideways past it, but only if the way ahead is open there
    const c = Math.cos(a), s = Math.sin(a), sx = -s * q, sy = c * q; if (!open(me.x + sx * d, me.y + sy * d) || !open(me.x + sx * d + c * 3, me.y + sy * d + s * 3)) continue;
    const m = open(me.x + sx * Math.min(v, d), me.y + sy * Math.min(v, d)) ? Math.min(v, d) : d;
    me.x += sx * m; me.y += sy * m; me.slip = q; me.slipT = .5; me.mv = true; return ways();
  }
}
// dir: side, up, down, or on the slant: uside away from us, dside toward us. Riders without slanted pictures are drawn from the side
const across = dir => dir.endsWith('side');
function rider(av, x, y, dir, flip, ph, name, col, look, id) {
  const v = dir;
  g.fillStyle = '#14122455'; g.beginPath(); g.ellipse(x, y - 1, (v === 'side' ? 30 : across(v) ? 24 : 12) * SMALL, 5 * SMALL, 0, 0, 7); g.fill();
  spr(g, av, v + Math.floor(ph) % 8, x, y, { paint: look?.paint, look: look?.look, flip: across(v) && flip, k: SMALL }); const top = y - Wear.tall(av, look?.look, v + 0) * SMALL; tag(av, name, x, top - 6, 15, col, -1); bubble(id, x, top - (titleOf(name, av) ? 41 : 19));
  if (av === 'erick' && !look?.paint) for (let i = 0; i < 3; i++) { const t = (T * .7 + i / 3) % 1, n = Math.floor(T * .7 + i / 3) * 7 + i * 5, X = x + (n * 13 % 41 - 20) * (across(v) ? 1 : .3), Y = y - 4 - n * 11 % 24, s = Math.sin(t * Math.PI) * 5; g.fillStyle = '#fffbe0'; g.fillRect(X - s, Y - .75, s * 2, 1.5); g.fillRect(X - .75, Y - s, 1.5, s * 2) }      // the gold glints
}
// a rider out in a boat, with its wake behind it
// who: everyone in it, { av, name, col, look, id, seat }
function sailor(n, who, x, y, a, go, dir, flip) {
  const b = craft(n), c = Math.cos(a), s = Math.sin(a) * .66; y += Math.round(Math.sin(T * 2 + x * .01) * 1.5);
  if (go) for (let i = 0; i < 7; i++) { const t = (T * 1.6 + i / 7) % 1, d = b.L + t * 46; g.fillStyle = `rgba(230,246,255,${.7 * (1 - t)})`; for (const q of [-1, 1]) g.fillRect(Math.round(x - c * d - s * q * (6 + t * 16)), Math.round(y - s * d + c * q * (6 + t * 16) * .66), 5 - t * 2, 3) }
  Boat.draw(g, b, x, y, a); const k = SMALL * .5, h = 160 * k, side = across(dir), all = who.map(q => { const [ox, oy] = Boat.stand(b, a, q.seat); return { ...q, X: x + ox, Y: y - b.H + 2 + oy } }).sort((p, q) => p.Y - q.Y);
  for (const { av, look, X, Y } of all) spr(g, av, side ? 'walk0' : dir === 'up' ? 'back' : 'stand', X, Y, { k, look, flip: side && flip });
  Boat.draw(g, b, x, y, a, 1, true); for (const { av, name, id, X, Y } of all) bubble(id, X, Y - h - (all.length < 2 && titleOf(name, av) ? 37 : 15));
  if (all.length < 2) { const [{ av, name, col, X, Y }] = all; return tag(av, name, X, Y - h - 2, 15, col, -1) }
  const names = who.map((q, i) => [q.name + (i < who.length - 1 ? ',' : ''), q.col]), rows = names.length > 2 ? [names.slice(0, 2), names.slice(2)] : [names]; g.font = "400 18px 'Jersey 20','Trebuchet MS',sans-serif";      // more than one: their names go under the boat, so they don't cover each other
  rows.forEach((r, j) => { const ws = r.map(q => g.measureText(q[0]).width + 6); let X = x - ws.reduce((p, q) => p + q, 0) / 2; r.forEach(([s, col], i) => { text(s, X, y + 65 + j * 16, 15, col, 'left'); X += ws[i] }) });
}
// a rider's name, with their title above it (up -1) or, when they're standing (up 1), after it for a short one and under it for a long one. real: false for the computer's players
const starry = new Map();                               // the stars of everyone else out riding, by name
function tag(av, name, x, y, size, col, up, real = true) {
  const t = real && titleOf(name, av), low = up > 0 && t?.fish, st = real && up < 0 && (name === P.name ? Stars.read(P.equip) : starry.get(name)); if (low) y -= 10; text(st ? `${name} ★${st}` : name, x, y, size, t ? t.name : col); if (!t) return;
  const h = RIBBON, half = g.measureText(name).width / 2, Y = Math.round(up < 0 ? y - size - h - 3 : low ? y + 6 : y - 13), w = ribbonWide(t); let X = Math.round(up < 0 || low ? clamp(x - w / 2, 4, Math.max(4, VW - w - 4)) : x + half + 8); if (X + w > VW - 4) X = Math.round(x - half - 8 - w);
  ribbon(t, X, Y, w);
}
// the ribbon a title is written on: how high, how wide, and drawn with its corner at X,Y
const RIBBON = 14, ribbonFont = () => { g.font = "400 13px 'Jersey 20','Trebuchet MS',sans-serif" };
function ribbonWide(t) { ribbonFont(); return Math.ceil(g.measureText(t.n).width) + 12 + (t.fish ? 15 : 0) }
function ribbon(t, X, Y, w) {
  const h = RIBBON, F = t.fish ? 15 : 0, s = (T * 60) % 180; ribbonFont();
  g.fillStyle = '#141224'; g.fillRect(X - 2, Y - 2, w + 4, h + 4); g.fillStyle = t.c[0]; g.fillRect(X, Y, w, h); g.fillStyle = t.c[1]; g.fillRect(X, Y, w, 3); if (s < w - 6) g.fillRect(X + s, Y, 6, h); g.fillStyle = t.c[2]; g.fillRect(X, Y + h - 2, w, 2);
  if (F) { g.fillStyle = t.ink; for (const [a, b, c, d] of [[5, 6, 8, 3], [6, 5, 6, 5], [13, 5, 2, 5], [15, 4, 1, 7]]) g.fillRect(X + a, Y + b - 1, c, d); g.fillStyle = t.c[0]; g.fillRect(X + 7, Y + 6, 1, 1) }
  g.fillStyle = t.ink; g.textAlign = 'center'; g.fillText(t.n, X + F + (w - F) / 2, Y + 11);
}
function sign(label, x, y) {
  const b = Math.round(Math.sin(T * 3) * 3); g.font = "400 17px 'Jersey 20','Trebuchet MS',sans-serif"; const w = Math.ceil(g.measureText(label).width) + 12;
  boxy(x - w / 2, y - 23 + b, w, 18, '#dd1322'); g.fillStyle = '#141224'; for (let i = 0; i < 5; i++) g.fillRect(x - 5 + i, y - 1 + b + i, 10 - i * 2, 1.5); text(label, x, y - 9 + b, 14);
}
// a green road sign on two posts beside a way out: where it leads, an arrow that way, and the level it takes. Yellow: still shut. also: what's past it
function roadSign(w) {
  const [X, y] = scr(...w.at); if (X < -130 || X > VW + 130 || y < -10 || y > VH + 90) return; const p = place(), [L, R, U, D] = [w.x, p.w - w.x, w.y, p.h - w.y], m = Math.min(L, R, U, D), a = w.a ?? (m === L ? Math.PI : m === R ? 0 : m === U ? -Math.PI / 2 : Math.PI / 2);
  const rows = [{ t: w.label, lvl: w.go !== here && PLACES[w.go].lvl, shut: shut(w.go), big: 1 }, ...(w.also || []).map(i => ({ t: PLACES[i].water, lvl: PLACES[i].lvl, shut: shut(i) }))], font = r => `400 ${r.big ? 17 : 15}px 'Jersey 20','Trebuchet MS',sans-serif`;
  g.save(); g.textBaseline = 'middle'; let wide = 0; for (const r of rows) { g.font = font(r); r.w = g.measureText(r.t).width; r.l = r.lvl ? `Level ${r.lvl}` : ''; r.lw = r.l ? g.measureText(r.l).width + 10 : 0; wide = Math.max(wide, r.w + r.lw) }
  const bw = Math.ceil(wide) + 46, bh = rows.length * 18 + 8, x = Math.round(clamp(X, bw / 2 + 4, VW - bw / 2 - 4)), top = Math.round(y - 20 - bh), left = Math.round(x - bw / 2), back = a > 1.6 || a < -1.6, ax = back ? left + 17 : left + bw - 17, tx = back ? left + 34 : left + 10;
  g.fillStyle = '#14122455'; g.beginPath(); g.ellipse(x + 4, y, bw * .42, 5, 0, 0, 7); g.fill(); for (const s of [-1, 1]) { const px = Math.round(x + s * bw * .3); g.fillStyle = '#141224'; g.fillRect(px - 3, top + 4, 6, y - top - 3); g.fillStyle = '#aab2bd'; g.fillRect(px - 1, top + 4, 2, y - top - 5) }
  for (const [c, n] of [['#141224', 2], ['#f4f7f2', 0], ['#0b6b3a', -2]]) { g.fillStyle = c; g.beginPath(); g.roundRect(left - n, top - n, bw + n * 2, bh + n * 2, 5 + n); g.fill() }
  rows.forEach((r, i) => { const Y = top + 13 + i * 18; g.font = font(r); g.textAlign = 'left'; g.fillStyle = r.big ? '#ffffff' : '#d5efdc'; g.fillText(r.t, tx, Y + 1); if (r.l) { g.textAlign = 'right'; g.fillStyle = r.shut ? '#ffd23e' : '#a9dcb9'; g.fillText(r.l, back ? left + bw - 10 : left + bw - 34, Y + 1) } });
  g.translate(ax, top + bh / 2); g.rotate(a); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(9, 0); g.lineTo(1, -8); g.lineTo(1, -3); g.lineTo(-9, -3); g.lineTo(-9, 3); g.lineTo(1, 3); g.lineTo(1, 8); g.fill(); g.restore();
}
// the places to go, drawn on top of the map: name, and the map point of the picture's top left corner. A Market is placed by its middle and the foot of its wall
const SPOTS = [[['garage', 432, 230], ['park', 662, 271], ['court', 136, 295], shop(462, 120), Coco.SPOT], [shop(573, 204)], [shop(420, 117)], [shop(175, 554)], [['garage', 851, 937], shop(769, 974)], [shop(297, 541)], []];      // Heritage Lake's Market is drawn 6 higher than its place, to clear the road's middle
function shop(x, y, z = 1) { return ['market', x - 49.4 * z, y - 49.6 * z, z] }
// places with a picture of their own
const OWN = { garage: 'garagehouse', market: 'markethouse', cocos: 'cocohouse' };
// left, top: where the map's corner is on that screen. k: how big a map dot is there
function drawSpots(q, i, left, top, k) { q.imageSmoothingEnabled = true; for (const [n, x, y, z = 1] of SPOTS[i]) { const [sx, sy, w, h] = SPOTART[n]; if (n === 'cocos') { const [a, b, c, d] = Coco.WALK.at; q.drawImage(IMG.spots, ...Coco.WALK.from, Math.round(left + a * k), Math.round(top + b * k), Math.round(c * k), Math.round(d * k)) } q.drawImage(IMG[OWN[n] || 'spots'], sx, sy, w, h, Math.round(left + x * k), Math.round(top + y * k), Math.round(w * k * z / 3.2), Math.round(h * k * z / 3.2)) } if (!i) { const [x, y, w, h] = GOLF.at; q.drawImage(IMG.golfmap, Math.round(left + x * k), Math.round(top + y * k), Math.round(w * k), Math.round(h * k)) }; q.imageSmoothingEnabled = false }
let cam = null;
// day, night and weather, laid over a finished picture. The rules are in sky.js
let sky = Sky.at(0), skyWas = null; const drops = Array.from({ length: 90 }, () => [Math.random(), Math.random(), .7 + Math.random() * .6]);
// evening, rain and night are mixed into one color first, so the whole screen is only painted over once
function shadeSky(y = 0, h = VH) {
  let c = [0, 0, 0], a = 0; for (const [q, n] of [[[255, 120, 40], sky.warm * .2], [[40, 58, 92], sky.rain * .28], [[8, 14, 58], sky.dark * .55]]) if (n > 0) { const all = n + a * (1 - n); c = c.map((v, i) => (q[i] * n + v * a * (1 - n)) / all); a = all }
  if (a > 0) { g.fillStyle = `rgba(${c.map(Math.round)},${a.toFixed(4)})`; g.fillRect(0, y, VW, h) }
}
function glow(x, y, rad, a = 1) {                        // a warm light in the dark
  if (sky.dark < .05) return; const l = g.createRadialGradient(x, y, 0, x, y, rad); l.addColorStop(0, `rgba(255,214,130,${.5 * a * sky.dark})`); l.addColorStop(1, 'rgba(255,190,90,0)'); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = l; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); g.restore();
}
// one of Erick's snowflakes, petals or leaves (party.py), turning as it falls. big: 0 to 2. Each size is made once. calm: places it fades away from, like my bobber: [x, y, how far]
let calm = [], bobAt = null;
function flake(X, Y, i, big, v, row = Season.id === 'winter' ? 0 : Season.id === 'spring' ? 1 : 2) {
  let a = 1; for (const [x, y, r] of calm) a = Math.min(a, clamp(Math.hypot(X - x, Y - y) / r * 2 - 1, 0, 1)); if (a <= 0 || !IMG.falling.width) return;
  const s = (row ? [12, 16, 21] : [9, 13, 18])[big], c = i % 4, m = made['flake' + row + c + big] ??= sheet(s * 2, s * 2, q => { q.imageSmoothingQuality = 'high'; q.drawImage(IMG.falling, c * 64, row * 64, 64, 64, 0, 0, s * 2, s * 2) });
  g.save(); g.globalAlpha = a * (row ? 1 : .9); g.translate(X, Y); g.rotate(row ? Math.sin(T * 1.3 * v + i) * 1.2 + i : T * .3 * v + i); if (row) g.scale(1, .55 + .45 * Math.abs(Math.cos(T * 1.7 * v + i))); g.imageSmoothingEnabled = true; g.drawImage(m, -s / 2, -s / 2, s, s); g.restore();
}
// what the season drops from the sky, and fireflies on summer nights. px: how far the view has moved
function falling(px = 0, py = 0, low = VH) {
  const S = Season.now, winter = Season.id === 'winter', n = S.n + (winter ? Math.round(150 * sky.rain) : 0);
  for (let i = 0; i < n; i++) { const [x, y, v] = drops[i % 90], j = i / 90 | 0, near = i % 90 < S.near, big = near && !j ? i % 3 : 0, sp = (winter ? 40 : 26) * v * (1 + big * .3), X = ((x * VW + j * 97 - px * .9 + T * 14 * v + Math.sin(T * v + i) * 24) % VW + VW) % VW, Y = ((y * low + j * 53 - py * .9 + T * sp) % low + low) % low;
    if (near && !j) flake(X, Y, i, big, v); else { g.fillStyle = S.falls[i % S.falls.length]; g.fillRect(Math.round(X), Math.round(Y), 2 + i % 2, 2 + i % 2) } }      // the far ones stay small dots
  if (S.flies && sky.dark > .3) for (let i = 0; i < 26; i++) { const [x, y, v] = drops[i], a = Math.max(0, Math.sin(T * v * 1.6 + i * 2.4)) * sky.dark, X = ((x * VW - px * .9 + Math.sin(T * .5 * v + i) * 40) % VW + VW) % VW, Y = ((y * low - py * .9 + Math.cos(T * .4 * v + i * 2) * 26) % low + low) % low; g.fillStyle = `rgba(214,255,110,${a * .25})`; g.fillRect(X - 5, Y - 5, 12, 12); g.fillStyle = `rgba(240,255,150,${a})`; g.fillRect(X, Y, 3, 3) }
}
// a bulb, brighter after dark. x, y: the middle of its top. s: how wide. From 5 up it's one of Erick's (bulbs.py: five lit and the same five off), and smaller than that a square in the same colors
function bulb(x, y, n, s = 3) {
  n %= 5; const on = Math.sin(T * 2.2 + n * 2.1 + x * .001) > -.5, c = Season.HUES[n], i = IMG.bulbs ||= Object.assign(new Image(), { src: Pics.url('bulbs') }), big = s >= 5 && i.complete && i.width, h = big ? s * 52 / 32 : s;
  if (on && sky.dark > .05) { const r = big ? s * 1.7 : s * 2, m = made['halo' + n] ??= sheet(32, 32, q => { const l = q.createRadialGradient(16, 16, 0, 16, 16, 16); l.addColorStop(0, c); l.addColorStop(1, c + '00'); q.fillStyle = l; q.fillRect(0, 0, 32, 32) }); g.globalAlpha = .65 * sky.dark; g.drawImage(m, x - r, y + h * .6 - r, r * 2, r * 2); g.globalAlpha = 1 }
  if (!big) { g.fillStyle = on ? c : Season.OFF[n]; g.fillRect(Math.round(x - s / 2), Math.round(y), s, s); return }
  const k = s < 9 ? 2 : 1, m = k > 1 ? made.bulbs2 ??= sheet(80, 52, q => { q.imageSmoothingQuality = 'high'; q.drawImage(i, 0, 0, 80, 52) }) : i; soft(() => g.drawImage(m, n * 32 / k, on ? 0 : 52 / k, 32 / k, 52 / k, x - s / 2, y - 1, s, h));
}
// bulbs on a wire that hangs a little between two points
function wire(x0, y0, x1, y1, sag = 6, gap = 14, s = 4) { const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / gap)), at = i => [lerp(x0, x1, i / n), lerp(y0, y1, i / n) + Math.sin(i / n * Math.PI) * sag]; g.strokeStyle = '#141224'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= n; i++) g.lineTo(...at(i)); g.stroke(); for (let i = 0; i <= n; i++) bulb(...at(i), i, s) }
// Erick's Christmas tree, made by xmas.py: its size, its foot, its star, and each bulb with its color. Only loaded in its season
const XMAS = { w: 352, h: 541, foot: [169, 526], star: [170, 29], bulbs: [[183, 98, '#ffe04a'], [218, 145, '#6cb6ff'], [134, 151, '#a8f25a'], [177, 183, '#a8f25a'], [107, 193, '#6cb6ff'], [146, 222, '#ffe04a'], [172, 239, '#a8f25a'], [126, 309, '#a8f25a'], [198, 348, '#6cb6ff'], [114, 360, '#ffe04a'], [169, 365, '#a8f25a'], [79, 395, '#ffe04a'], [260, 382, '#ffe04a']] };
// x, y: the foot of it. k: 1 is 92 tall. The bulbs and the star brighten and dim in turn, and glow after dark
function xmas(x, y, k = 1) {
  const i = IMG.xmas ||= Object.assign(new Image(), { src: Pics.url('xmas') }); if (!i.complete || !i.width) return; const z = 92 * k / XMAS.h, at = (a, b) => [x + (a - XMAS.foot[0]) * z, y + (b - XMAS.foot[1]) * z], big = z * g.getTransform().a, m = big > .5 ? i : made['xmas' + (big > .25 ? 2 : 4)] ??= sheet(Math.ceil(XMAS.w / (big > .25 ? 2 : 4)), Math.ceil(XMAS.h / (big > .25 ? 2 : 4)), q => { q.imageSmoothingQuality = 'high'; q.drawImage(i, 0, 0, q.canvas.width, q.canvas.height) });
  g.fillStyle = '#14122455'; g.beginPath(); g.ellipse(x + 8 * z, y + 4 * z, 150 * z, 26 * z, 0, 0, 7); g.fill(); soft(() => g.drawImage(m, ...at(0, 0), XMAS.w * z, XMAS.h * z));
  const spot = (a, b, r, c, v) => { const [X, Y] = at(a, b); if (v < .5) { g.fillStyle = `rgba(14,44,30,${.75 - v * 1.5})`; g.beginPath(); g.arc(X, Y, 10 * z, 0, 7); g.fill(); return } const R = r * z * (1 + sky.dark * .5), l = g.createRadialGradient(X, Y, 0, X, Y, R), q = (v - .5) * 2; g.globalAlpha = q * (.6 + .4 * sky.dark); l.addColorStop(0, '#ffffff'); l.addColorStop(.25, c); l.addColorStop(1, c + '00'); g.fillStyle = l; g.fillRect(X - R, Y - R, R * 2, R * 2); g.globalAlpha = 1 };
  XMAS.bulbs.forEach(([a, b, c], n) => spot(a, b, 26, c, .5 + .5 * Math.sin(T * 2.4 + n * 2.1))); spot(...XMAS.star, 62, '#ffd23e', .72 + .2 * Math.sin(T * 1.7)); glow(x, y - 44 * k, 90 * k, .7);
}
// the lights on the map: in the trees, and on the places to go
function drawLights() {
  if (!Season.lights) return; const K = place().w / IMG[place().map].width; for (const [a, b, c] of Season.bulbs(place().map)) { const x = a * K, y = b * K; if (!here && (x > 1146 && y > 1106 && x < 1264 && y < 1188 || x > 786 && y > 262 && x < 927 && y < 342 || x > 430 && y > 228 && x < 522 && y < 288)) continue; const X = x * ZOOM - cam.x, Y = y * ZOOM - cam.y; if (X > -4 && X < VW && Y > -4 && Y < VH) bulb(X + 1, Y, c, 3) }
  const w = (a, b, c, d, s) => { const [x, y] = scr(a, b), [X, Y] = scr(c, d); if (Math.max(x, X) > 0 && Math.min(x, X) < VW && Math.max(y, Y) > 0 && Math.min(y, Y) < VH) wire(x, y, X, Y, s, 14, 6) };
  if (!place().shop) return; const [mx, fy] = place().shop, my = fy - (here === 4 ? 6 : 0), z = place().z; w(mx - 40 * z, my - 21 * z, mx, my - 35 * z, 1); w(mx, my - 35 * z, mx + 20 * z, my - 24 * z, 1); w(mx - 25 * z, my - 14 * z, mx + 21 * z, my - 14 * z, 1);
  if (!here) { w(466, 249, 490, 240, 1); w(490, 240, 514, 247, 1); w(712, 311, 738, 311, 3); w(673, 308, 703, 308, 2); w(159, 302, 212, 302, 5) }
}
function drawWeather(px = 0, py = 0) {
  falling(px, py);
  if (sky.fog > 0) for (let i = 0; i < 4; i++) { const y = VH * (.12 + i * .24) + Math.sin(T * .2 + i) * 20, l = g.createLinearGradient(0, y - VH * .2, 0, y + VH * .2); l.addColorStop(0, 'rgba(214,224,236,0)'); l.addColorStop(.5, `rgba(214,224,236,${.3 * sky.fog})`); l.addColorStop(1, 'rgba(214,224,236,0)'); g.fillStyle = l; g.fillRect(0, y - VH * .2, VW, VH * .4) }
  if (sky.rain > 0 && Season.id !== 'winter') { g.strokeStyle = `rgba(200,224,255,${.55 * sky.rain})`; g.lineWidth = 2; g.beginPath(); for (const [x, y, v] of drops) { const Y = (y + T * v * 1.1) % 1 * (VH + 40) - 20, X = ((x - T * v * .12) % 1 + 1) % 1 * VW; g.moveTo(X, Y); g.lineTo(X - 3, Y + 16 * v) } g.stroke() }
}
function skyStep() {
  Season.set(Board.when(Date.now()).id.d); sky = Sky.at(Net.now()); const n = skyWas && snowy(Sky.news(sky, skyWas)); if (n && scene === 'lake' && F.st !== 'fight') toast(n, 4000); skyWas = sky; const p = $('sky'); if (p) setText(p, skyLine());
}
const snowy = s => Season.id === 'winter' ? s.replace('it\'s raining', 'it\'s snowing').replace('and rain brings', 'and snow brings').replace(/^Rain:/, 'Snow:') : s;
const skyLine = () => `${snowy(Sky.say(sky))} ${sky.next[0].toUpperCase() + sky.next.slice(1)} comes in ${sky.left} minute${sky.left === 1 ? '' : 's'}.`;
const WHEN = { dawn: 'at dawn', day: 'by day', dusk: 'at dusk', night: 'at night', get rain() { return Season.id === 'winter' ? 'in snow' : 'in the rain' }, fog: 'in fog' };

function drawWorld(dt, cx, cy) {
  const { w: MW, h: MH } = place(), hw = VW / 2 / ZOOM, hh = VH / 2 / ZOOM, X = hw * 2 > MW ? MW / 2 : clamp(cx, hw, MW - hw), past = VW < VH ? 75 : 0, Y = hh * 2 > MH ? MH / 2 : clamp(cy, hh - past, MH - hh);      // a phone held upright may look past the top, so the cards up there don't cover the Market
  cam = { x: Math.round((X - hw) * ZOOM), y: Math.round((Y - hh) * ZOOM) };
  g.fillStyle = Season.id === 'winter' ? '#c9d6e8' : '#0c3a12'; g.fillRect(0, 0, VW, VH); const M = IMG[place().map]; g.drawImage(M, -cam.x, -cam.y, MW * ZOOM, MH * ZOOM);
  if (cam.y < 0) { g.save(); g.translate(0, -cam.y); g.scale(1, -1); g.drawImage(M, 0, 0, M.width, 80 * M.width / MW, -cam.x, 0, MW * ZOOM, 80 * ZOOM); g.restore() }      // mirrored there
  drawSpots(g, here, -cam.x, -cam.y, ZOOM); shadeSky(); drawLights();
}
const scr = (x, y) => [x * ZOOM - cam.x, y * ZOOM - cam.y];
function smooth(o, dt) {
  let s = seen.get(o.peer); if (!s || Math.hypot(s.x - o.x, s.y - o.y) > 160) seen.set(o.peer, s = { x: o.x, y: o.y, ph: 0, sx: null, nc: o.nc, cast: 0 });
  const k = Math.min(1, dt * 10); s.x = lerp(s.x, o.x, k); s.y = lerp(s.y, o.y, k); if (o.mv) s.ph += RIDE * dt * .16;
  if (o.nc > s.nc) { s.nc = o.nc; if (o.fish) { s.yay = T + 3; if (!bigOne(o.fish, o.lb) && !(F.st === 'yay' && lastFish?.k === o.fish && lastFish.lb === o.lb)) { toast(`${o.name} caught a ${o.lb.toFixed(1)} lb ${FISH[o.fish].name}${caughtAt(o)}!`, 3600); tone(880, .12, .04) } } } else s.nc = o.nc;
  return s;
}
// a big fish is news to everyone, wherever they are. Runs a few times a second
const caughtAt = o => PLACES[o.at - 1] ? ' at ' + PLACES[o.at - 1].water : '';          // where a friend's fish was caught, even if they've moved on. An old page doesn't say
const news = new Map();
function newsStep() {
  for (const o of playing()) {
    const was = news.get(o.peer); news.set(o.peer, o.nc); if (was == null || o.nc <= was || !o.fish || !bigOne(o.fish, o.lb) || F.st === 'yay' && lastFish?.k === o.fish && lastFish.lb === o.lb) continue;
    toast(`${o.name} just landed ${MYTHS[o.fish] ? `${FISH[o.fish].name}! ${o.lb.toFixed(1)} lb` : `a ${o.lb.toFixed(1)} lb ${FISH[o.fish].name}`}${caughtAt(o)}! It's ${inches(o.fish, o.lb)} inches long.`, 6000); tune(MYTHS[o.fish] ? [523, 659, 784, 1047, 1319] : [659, 784, 1047], .1); App.buzz([50, 40, 50])
  }
}
function drawRide(dt) {
  drawWorld(dt, me.x, me.y); const list = [{ y: me.y, me: 1 }], crews = new Map(), of = o => ({ av: o.av, name: o.scene === 'lake' ? o.name + ' (fishing)' : o.name, col: AVATARS[o.av].c, look: o.look, id: o.id, seat: o.cap ? o.seat : 0, wheel: !o.cap }), mine = () => ({ av: P.av, name: P.name, col: '#fff3d6', look: lookNo(), id: pid, seat: me.seat, wheel: !me.cap }); if (myRaft()) crews.set(myRaft(), [mine()]);
  const others = playing(); for (const o of others) { const s = smooth(o, dt); if (!alongside(o)) continue; const k = raftOf(o); if (k && crews.has(k)) { crews.get(k).push(of(o)); continue } if (k) crews.set(k, [of(o)]); list.push({ y: s.y, o, s }) }
  const [mx, my] = place().shop || [-999, -999]; if (Season.lights && place().tree) list.push({ y: place().tree[1], tree: place().tree }); const run = racing() || waiting(); if (run) drawGates(); else { drawFinds(); drawLost() } Folk.LIST.forEach((p, i) => { if (p.at === here) list.push({ y: p.y, folk: i }) });
  sign(place().water, ...scr(...place().sign)); for (const w of place().ways) list.push({ y: w.at[1], post: w });
  { const [x, y] = scr(mx, my - 8); glow(x, y, 130); if (!here) { for (const [a, b, r] of [[479, 259, 40], [458, 260, 24], [159, 298, 60], [212, 298, 60]]) glow(...scr(a, b), r * 1.3, .8) } const [a, b] = scr(me.x, me.y); glow(a + (across(me.dir) ? me.flip ? -26 : 26 : 0), b + (me.dir[0] === 'u' ? -24 : me.dir[0] === 'd' ? 16 : 0), 74, .8); if (has('lantern')) glow(a, b - 8, 180, .5) }
  for (const q of list) if (q.o) { const [x, y] = scr(q.s.x, q.s.y); glow(x, y, q.o.lamp ? 130 : 56, .6) }
  for (const q of list.sort((a, b) => a.y - b.y)) {
    if (q.post) roadSign(q.post); else if (q.folk != null) drawFolk(q.folk); else if (q.tree) xmas(...scr(...q.tree), .8); else if (q.me && me.boat) sailor(me.boat, crews.get(myRaft()) || [mine()], ...scr(me.x, me.y), me.a, me.mv, me.dir, me.flip); else if (q.o?.boat) { q.s.a = Boat.turn(q.s.a ?? 0, Boat.angle(q.o.dir, q.o.flip), dt * 7); sailor(q.o.boat, crews.get(raftOf(q.o)) || [{ ...of(q.o), name: q.o.scene === 'lake' ? q.o.name + ' is fishing' : q.o.name }], ...scr(q.s.x, q.s.y), q.s.a, q.o.mv, q.o.dir, q.o.flip) }
    else if (q.me) rider(P.av, ...scr(me.x, me.y), me.dir, me.flip, me.ph, P.name, '#fff3d6', { paint: paintNo(), look: lookNo() }, pid);
    else rider(q.o.av, ...scr(q.s.x, q.s.y), q.o.dir, q.o.flip, q.s.ph, q.o.scene === 'lake' ? q.o.name + ' is fishing' : q.o.scene === 'court' ? q.o.name + ' is playing basketball' : q.o.scene === 'garage' ? q.o.name + (q.o.pl.ph === 3 ? ' is playing pool' : q.o.dt.ph > 2 ? ' is playing darts' : q.o.door === Garage.door(Coco.ID) ? ' is at Coco\'s' : q.o.door === Garage.door(Market.ID) ? ' is at the Market' : ' is in a garage') : q.o.scene === 'park' ? q.o.name + ' is doing tricks' : q.o.scene === 'golf' ? q.o.name + ' is playing golf' : q.o.scene === 'sport' ? q.o.name + (q.o.sp.ph > 2 ? ' is playing ' + Fields.LIST[q.o.sp.k].short : ' is getting ready to play') : q.o.name, AVATARS[q.o.av].c, q.o, q.o.id);
  }
  if (me.boat) { const d = depth(), [x, y] = scr(me.x, me.y); text(`${Boat.feet(d, place().ft)} ft deep`, x, y + (me.boat === RAFT ? 50 : 40), 17, d > Boat.DEEP ? '#ffd23e' : '#cfe9ff') }
  drawWeather(cam.x, cam.y);
  if (place().shop) sign('Market', ...scr(mx, my - 47 * place().z)); if (place().garage) sign('Garage', ...scr(...place().garage.sign)); if (place().dock) sign(place().free ? 'Free pontoon' : 'Boats', ...scr(place().dock[0], place().dock[1] - 38)); if (!here) { sign('Basketball', ...scr(...COURT.sign)); sign('Bike park', ...scr(...PARK.sign)); sign('Golf', ...scr(...GOLF.sign)); sign('Coco\'s', ...scr(...Coco.AT.sign)) } if (place().dry && place().market) for (const k of Fields.LIST) sign(k.n, ...scr(...Fields.AT[k.id].sign));
  // arrow toward where to go next
  const back = P.bucket.length >= cap() || (P.bucket.length && near() === 'lake'), goal = run ? Race.COURSES[R.c].gates[R.gate] : me.boat ? back ? place().dock : depth() > Boat.DEEP ? null : place().best : back ? place().market : P.bucket.length ? null : place().fish;
  if (goal) { const [x, y] = scr(...goal); if (x < 0 || y < 0 || x > VW || y > VH) { const [ax, ay] = scr(me.x, me.y - 11), a = Math.atan2(y - ay, x - ax), p = 52 + Math.sin(T * 6) * 4; g.save(); g.translate(ax + Math.cos(a) * p, ay + Math.sin(a) * p); g.rotate(a); g.scale(.75, .75); g.fillStyle = '#141224'; g.beginPath(); g.moveTo(20, 0); g.lineTo(-13, -17); g.lineTo(-13, 17); g.fill(); g.fillStyle = '#ffd23e'; g.beginPath(); g.moveTo(13, 0); g.lineTo(-9, -11); g.lineTo(-9, 11); g.fill(); g.restore() } }
  if (run) drawRace();
}

// ---------- fishing ----------
const F = { st: 'idle', t: 0, pow: 0, cast: 0, ten: 0, dist: 0, full: 0, fx: 0, side: 0, run: false, again: 0, pull: 0, fish: null, school: [], bait: '', ld: 0, lx: 0, roll: 0, chase: null, dips: [], biteAt: 0, dip: 0, splash: [], hit: [], heat: 0, snag: null, walk: 0, dry: 0, meet: 0, felt: false, quit: 0, odds: null, clue: null, next: 0, slump: 0 };
// ---------- the bank: walking, and what's in the water ----------
// screen position = place along the bank - lake.cam
function stepUp(helping) {
  Bank.COVER = me.boat ? Bank.OPEN : Bank.LAKES[here]; const o = playing().filter(o => o.scene === 'lake' && together(o)).map(o => o.wx), far = x => Math.min(999, ...o.map(q => Math.abs(q - x)));
  const n = playing().filter(o => o.joined < joined).length % Bank.SPOTS.length, S = [...Bank.SPOTS.slice(n), ...Bank.SPOTS.slice(0, n)];      // each player tries a different spot first, in case two step up at once
  me.wx = me.boat === RAFT ? seatX(me.seat) : me.boat ? Bank.BOATAT : S.find(x => far(x) > 60) || S[0]; me.sx = null; F.school = []; F.bait = ''; F.hit = []; F.heat = 0; F.walk = 0; F.walked = 0; F.clue = null; F.next = rnd(20, 40);
  if (!helping) noShadows();
}
// said once to each player, the first time they come to a water where the fish don't show
function noShadows() {
  if (!place().blind || P.equip.blind >= 2) return; P.equip.blind = '2'; save(); tone(520); $('toasts').replaceChildren();
  show('dark', el('div', { cls: 'win' }, el('h2', {}, 'No more fish shadows'), el('p', {}, `At the higher level lakes and ponds, the shadows in the water vanish. You can't see where the fish are at ${place().water}.`), el('p', {}, 'Your bait, how far out you cast and the time of day decide how good your chances are, and the rest is luck. If a cast comes up empty, read the tip and change something. Now and then a small splash gives away where fish may be, so try casting near it.'), el('div', { cls: 'rowb' }, el('button', { on: hide }, 'Got it')))); panel.querySelector('button').focus({ preventScroll: true });
}
const reach = d => (VW > 700 ? 170 : 100) * (.55 + .45 * d), mid = (x, d) => clamp(x + 52 + 60 * d * (VW > 700 ? 1.6 : .7), reach(d) + 26 - lake.cam, Bank.WIDE - lake.cam - reach(d) - 26);
const size = d => 3 * lerp(1, .62, d) * (VH > 700 ? 1 : .8), half = c => COVERART[c.t][c.v || 0][5] * size(c.d) / 2;
const coverAt = (d, fx) => Bank.at(spot(me.wx - lake.cam, d, fx)[0] + lake.cam, d, half);
function walk(dt) {
  const d = F.st === 'idle' && !panelKind && !me.boat ? lean() : 0; F.walk = d; if (!d) return;
  const x = me.wx - lake.cam, was = F.school.map(f => mid(x, f.d)); F.walked = 1; F.t += dt; me.wx = clamp(me.wx + d * Bank.SPEED * dt, 90, Bank.WIDE - 90);
  F.school.forEach((f, i) => { const by = (was[i] - mid(me.wx - lake.cam, f.d)) / reach(f.d); f.x += by; if (f.home != null) f.home += by });       // the fish stay where they are
  F.school = F.school.filter(f => Math.abs(f.x) < 1.5);
}
// the line has come down on something, or been reeled into it. Each piece gets one chance a cast
function touch1(c) {
  if (!c || F.hit.includes(c)) return false;
  const p = Bank.risk(c, F.heat, eq('bait').slip); if (!F.hit.length) F.heat++; F.hit.push(c); if (Math.random() >= p) return false;
  const it = eq('bait'), tree = Bank.KINDS[c.t].tree, what = Bank.KINDS[c.t].n, free = it.id === 'bait0'; Lure.scare(F);
  if (!free) P.owned = P.owned.filter(id => id !== it.id); setPack(packed().filter(id => id !== it.id));
  F.snag = { it, tree, d: F.cast, fx: it.lure && F.st === 'lure' ? F.lx : 0 }; F.st = 'snag'; F.t = 0; held = false; tune([392, 311, 233], .13, 'sawtooth');
  toast(`${tree ? 'Stuck in the tree!' : `Snagged on the ${what}!`} ${free ? 'Your Red Worms are gone. Get more for free at the Market.' : `Your ${it.name} is gone. You can buy another at the Market.`}${packed().length ? ` Now using ${eq('bait').name}.` : ''}`, 5500);
  onBoard(b => { Board.lose(b, tree ? 'tree' : 'snag'); saveBoard() }); save(); return true;
}
function fishPress() {
  if (F.st === 'idle') { if (!packed().length) { toast('Your tackle box is empty. Ride to the Market for free Red Worms.', 4000); return tone(180, .2) } if (P.bucket.length >= cap()) { toast('Your bucket is full. Ride to the Market to turn in your fish.'); return tone(180, .2) } F.st = 'charge'; F.t = 0 }
  else if (F.st === 'wait') { if (F.dip > 0) { toast('Too soon! It was only a nibble.'); tone(200, .2) } F.st = 'idle' }
  else if (F.st === 'bite') {
    const lure = luring(), c = F.chase, f = F.fish = lure ? { k: c.k, size: c.size, lb: c.lb } : pickFish(undefined, F.hit.length ? .12 : 0); if (lure) { F.cast = Math.max(.1, F.ld); F.school = F.school.filter(q => q !== c); F.chase = null }
    Fight.start(F, { lb: f.lb, str: FISH[f.k].str, way: WAYS[f.k], myth: !!MYTHS[f.k] }, setup(f.k), F.cast); F.shown = false; F.say = null; $('toasts').replaceChildren(); if (F.big) F.shake = .5; F.fx = lure ? F.lx : 0; hooked();
    Object.assign(F, { st: 'fight', t: 0, again: .5, run: false, pull: 0 }); tune([440, 660]); splash(1.2);
  } else if (F.st === 'fight' && (!luring() || F.rest > 0)) yank();
}
const luring = () => !F.help && !!eq('bait').lure;
function yank() { if (F.help) return helpYank(); if (F.rest > 0) { F.rest = 0; return } if (Fight.yank(F, lean())) { for (let i = 0; i < 5; i++) setTimeout(() => Sound.fx('click', .5 + F.ten / 110), i * 34); F.pull = .16; F.again = .5; tone(300 + F.ten * 5, .09, .06, 'sawtooth', 0, 180); if (!F.mv) App.buzz(F.ten > 80 ? 40 : 14) } }
const LOST = { tore: 'It jumped and tore the hook out. When a fish leaps, let go until it lands.', snap: 'Snap! The line broke. Lean the way the fish swims, and ease off when the bar turns red.', hook: 'It shook the hook and got away.', line: 'It took all your line and got away.' };
function fishRelease() { if (F.st === 'charge') { F.pow = charge(); F.cast = Math.max(.08, F.pow * eq('pole').cast); F.st = 'cast'; F.t = 0; if (!F.hit.length) F.heat = Math.max(0, F.heat - 1); F.hit = []; onBoard(b => { if (Board.cast(b, Date.now())) saveBoard() }); Sound.fx('whip') } }
const charge = () => Math.min(1, F.t / 1.4);           // the longer it's held, the farther it goes
// can this kind be hooked here, by me? Some are only in one lake, and some of those only out in deep water
const lives = k => { const f = FISH[k]; return openTo(f) && (!f.at || f.at === here) && (!f.boat || !!me.boat && depth() > .4) && (!f.night || sky.part === 'night' && (!f.lamp || has('lantern'))) };
// out in a boat the deep water kinds take over as it gets deeper, and the small ones stay behind
const outThere = k => { if (!me.boat || FISH[k].night) return 1; const d = depth(), f = FISH[k]; return f.boat ? .4 + 2.2 * d : f.at ? 1 + .8 * d : f.rare > 2 ? 1 - .85 * d : 1 - .4 * d };
// which fish turns up depends on what's on the line. at: how far out, or nothing to pick for the whole lake
function pickFish(at, more = 0) {
  const own = Season.fish(); if (Math.random() < SEASONAL) return sized({ k: own, deep: FISH[own].deep }, at === null ? Math.random() : F.cast, more);
  const b = eq('bait'); let pool = Object.entries(b.takes).filter(([k]) => lives(k) && !MYTHS[k]); if (!pool.length) pool = [['bluegill', 1]];
  pool = pool.map(([k, n]) => [k, n * outThere(k) * rarer(FISH[k], place().rare || 1) * (FISH[k].night ? AFTERDARK[+has('lantern')] : 1) * (at === null ? 1 : around(FISH[k], F.cast)) * Sky.bites(k, sky)]);
  let r = Math.random() * pool.reduce((a, p) => a + p[1], 0), k = pool[0][0]; for (const p of pool) { r -= p[1]; if (r <= 0) { k = p[0]; break } }
  return sized({ k, deep: FISH[k].deep }, at === null ? FISH[k].deep : F.cast, more);
}
// give a fish the size that lives that far out
function sized(f, d, more = 0) { const [a, z] = FISH[f.k].lb; f.size = bigger(FISH[f.k], sizeAt(d, more + (me.boat ? .14 * depth() : 0), eq('bait').big), place().big); f.lb = Math.round((a + (z - a) * f.size) * 100) / 100; return f }
// Old Grandview and the Autumn King: rolled once a cast, so waiting around or coming back to the lake doesn't bring them
function myth() {
  F.school = F.school.filter(f => !MYTHS[f.k]); const k = Object.keys(MYTHS).find(k => lives(k) && Math.random() < 1 / (MYTHS[k][eq('bait').id] || Infinity)); if (!k) return;
  const f = Lure.add(() => ({ k, deep: FISH[k].deep })); f.d = clamp(F.cast - rnd(.05, .25), .25, .95); f.x = rnd(-.7, .7); F.school.push(sized(f, f.d));
}
// how many fish out there want this bait: bait for common fish gets more company and quicker bites
const plenty = () => Object.entries(eq('bait').takes).reduce((a, [k, n]) => a + (lives(k) ? n : 0), 0);
// the fish that can be seen while a lure is on the line
function stock(dt) {
  if (place().blind) { if (F.st === 'idle' || F.st === 'charge') F.school = []; return Lure.swim(F.school, dt) }
  if (!luring()) { F.school = []; F.bait = ''; return }
  if (F.bait !== eq('bait').id + P.lvl) { F.bait = eq('bait').id + P.lvl; F.school = [] }
  if (F.dark !== (sky.part === 'night') && F.st === 'idle') { F.dark = sky.part === 'night'; F.school = [] }      // others come out after dark, and go home at dawn
  const x = me.wx - lake.cam, near = Bank.COVER.map(c => ({ c, x: (c.x - lake.cam - mid(x, c.d)) / reach(c.d) })).filter(q => Math.abs(q.x) < 1.1);
  while (F.school.length < clamp(Math.round(2 + plenty() / 8), 2, 6) + Math.min(2, near.length)) {
    const q = Math.random() < .7 && near[Math.random() * near.length | 0], f = Lure.add(() => pickFish(null));                          // most fish like to hide by something, and the bigger ones do
    if (q) { f.d = clamp(q.c.d + rnd(-.08, .08), .12, .97); f.x = f.home = clamp(q.x + rnd(-.3, .3), -1, 1) } sized(f, f.d, q ? .12 : 0); F.school.push(f);
  }
  Lure.swim(F.school, dt);
}
// ---- fishing blind: nothing shows where the fish are. Bait, how far out it lands and the time of day set the odds, and luck does the rest ----
// p: the chance that this cast gets a fish. why: what to try instead
function odds() {
  const b = eq('bait'), all = Object.entries(b.takes).filter(([k]) => lives(k) && !MYTHS[k]).map(([k, n]) => [FISH[k], n * outThere(k), Sky.bites(k, sky)]), sum = f => all.reduce((a, q) => a + q[1] * f(q), 0), n = sum(() => 1);
  if (!n) return { p: .15, why: `Nothing here wants your ${b.name}. Try something else.` };
  const like = clamp((n / 10) ** .25, .6, 1), far = clamp(sum(([f]) => around(f, F.cast)) / n / .85, .3, 1), hour = clamp((sum(q => q[2]) / n) ** .7, .6, 1.35), want = sum(([f]) => f.deep) / n;
  const worst = Math.min(like, far, hour), why = worst > .85 ? '' : worst === far ? want > F.cast ? 'Try casting farther out.' : 'Try a shorter cast.' : worst === hour ? `Few fish that like your ${b.name} are out at this hour. Try another bait.` : 'Try a bait that more of the fish here like.';
  return { p: clamp(.58 * place().blind * like * far * hour * b.spd ** .5 + (F.hit.length ? .12 : 0), .12, .85), why };
}
// each empty cast in a row helps the next one, and the fourth always gets something
const lucky = () => { F.odds = odds(); return Math.random() < (F.dry >= 3 ? 1 : Math.max(F.odds.p, Math.min(.85, F.odds.p + .2 * nearClue())) + F.dry * .12) };
// now and then a small splash gives away where fish may be. Rare, but sooner for someone who has had empty casts since their last catch (F.slump).
// x and d: about where the fish are, along the bank and out from it. sx and sd: where it splashes, close to that but not right on it
const CLUE = 22;                                         // seconds that casting near one helps
function clues(dt) {
  if (F.clue && (F.clue.t += dt) > CLUE) F.clue = null;
  if (!place().blind || F.help || F.st === 'fight' || F.st === 'bite' || F.st === 'yay' || (F.next -= dt) > 0) return;
  F.next = F.slump > 1 ? rnd(12, 20) : F.slump ? rnd(28, 45) : rnd(50, 95);
  const all = Object.keys(FISH).filter(k => lives(k) && !MYTHS[k]).map(k => [k, outThere(k) * Sky.bites(k, sky)]), far = eq('pole').cast * .95; let n = Math.random() * all.reduce((a, q) => a + q[1], 0); const k = (all.find(q => (n -= q[1]) <= 0) || all[0])[0];
  for (let i = 0; i < 8; i++) {                          // on the screen, within a cast, and not on top of a log
    const d = clamp(FISH[k].deep + rnd(-.15, .15), .15, far), x = clamp(lake.cam + rnd(.12, .88) * VW, 120, Bank.WIDE - 120), sd = clamp(d + rnd(-.07, .07), .12, .95), sx = x + rnd(-.3, .3) * reach(d);
    if (Bank.at(sx, sd, half) || Bank.at(x, d, half)) continue; F.clue = { x, d, sx, sd, t: 0 }; Sound.fx('splash', .2);
    if (P.equip.blind === '2') { P.equip.blind = '3'; save(); toast('A splash! There may be fish near it. Try casting there.', 5000) } return;
  }
}
// how near this cast is to the last splash's fish, from 0 to 1. A lure only has to pass them on its way in
const nearClue = () => { const c = F.clue; if (!c) return 0; const X = mid(me.wx - lake.cam, F.cast) + lake.cam, out = F.cast - c.d; return clamp(1.3 - Math.hypot((X - c.x) / reach(c.d), (luring() ? Math.min(0, out) : out) / .22), 0, 1) };
function drawClue() {
  const c = F.clue; if (!c || c.t > 3.2) return; const [, Y] = spot(0, c.sd, 0), X = c.sx - lake.cam, s = lerp(1, .55, c.sd), t = c.t; g.save(); g.lineWidth = 2;
  for (const w of [0, .35, .7]) { const a = (t - w) / 2.4; if (a <= 0 || a >= 1) continue; g.strokeStyle = `rgba(230,246,255,${(1 - a) * .7})`; g.beginPath(); g.ellipse(X, Y, (6 + 34 * a) * s, (2 + 12 * a) * s, 0, 0, 7); g.stroke() }
  if (t < .75) for (let i = 0; i < 11; i++) {             // drops thrown up, the middle ones highest
    const q = i * 7 % 11 / 5 - 1, up = (62 - 34 * Math.abs(q) + i * 5 % 13) * s, a = t / (.5 + (i % 3) * .11), z = (i % 3 ? 4 : 6) * s; if (a >= 1) continue;
    g.fillStyle = i % 2 ? '#e6f6ff' : '#9fd0f0'; g.fillRect(Math.round(X + q * 30 * s * (.3 + a)), Math.round(Y - 4 * up * a * (1 - a)), z, z);
  }
  if (t < .3) { g.fillStyle = '#e6f6ff'; g.beginPath(); g.ellipse(X, Y, 15 * s, 5 * s, 0, 0, 7); g.fill() } g.restore();
}
function noBite() { F.dry++; F.slump++; F.st = 'idle'; held = false; toast('Nothing this time. ' + (F.odds.why || 'Good cast, just no luck. Try again.'), 4200); tone(240, .16, .05, 'triangle') }
function splash(k = 1) { F.splash.push({ t: 0, k }); Sound.fx('splash', k) }
function fail(msg) { F.st = 'idle'; F.fish = null; toast(msg, 4600); tune([330, 262, 196], .12, 'triangle') }
function fishStep(dt) {
  walk(dt); stock(dt); clues(dt);
  F.t += dt; F.shake = Math.max(0, (F.shake || 0) - dt * 1.3); for (const s of F.splash) s.t += dt; F.splash = F.splash.filter(s => s.t < .5);
  if (F.st === 'cast' && F.t > .95 && luring()) { F.st = 'lure'; F.t = 0; splash(.6); myth(); Lure.cast(F, F.cast); if (touch1(coverAt(F.cast, 0)) || !place().blind) return;
    F.felt = false; F.meet = 0; if (F.school.length) for (const f of F.school) f.x = rnd(-.15, .15); else if (lucky()) F.meet = nearClue() ? clamp(F.clue.d + rnd(-.05, .05), .1, F.cast * .95) : F.cast * rnd(.45, .95) }
  else if (F.st === 'cast' && F.t > .95) {
    F.st = 'wait'; F.t = 0; splash(.8); if (touch1(coverAt(F.cast, 0))) return;
    if (place().blind) { const yes = lucky(), w = yes ? rnd(3, 12) / eq('bait').spd ** .5 : rnd(9, 13); F.biteAt = yes ? w : Infinity; F.quit = w; F.dip = 0; F.dips = Array.from({ length: Math.random() * 3 | 0 }, () => rnd(1.2, w - .7)).sort((a, b) => a - b); return }
    const w = (F.hit.length ? .6 : 1) * rnd(3, 8.5) / eq('bait').spd * clamp((25 / Math.max(1, plenty())) ** .3, .8, 1.7); F.biteAt = w; F.dip = 0; F.dips = Array.from({ length: Math.random() * 2.4 | 0 }, () => rnd(.8, w - .7)).sort((a, b) => a - b);
  } else if (F.st === 'wait') {
    F.dip = Math.max(0, F.dip - dt); if (F.dips.length && F.t > F.dips[0]) { F.dips.shift(); F.dip = .32; Sound.fx('plop'); App.buzz(20) }
    if (F.biteAt === Infinity && F.t > F.quit) return noBite();
    if (F.t > F.biteAt) { F.dry = 0; F.st = 'bite'; F.t = 0; splash(1); tune([988, 988], .1); App.buzz([90, 50, 90]) }
  } else if (F.st === 'lure') {
    const b = eq('bait'); if (held) { F.roll += dt * 2.4; if (F.t % .16 < dt) Sound.fx('click', .3) }
    if (F.meet && held && !F.chase && F.ld <= F.meet) { const f = Lure.add(() => pickFish(undefined, F.hit.length ? .12 : 0)); f.d = F.ld; f.x = clamp(F.lx + rnd(-.05, .05), -1, 1); f.age = 1; F.school.push(f); F.meet = 0 }      // blind: this is where one notices it
    const ev = Lure.step(F, F.school, { reel: held, lean: lean(), yank: eq('reel').yank, spd: b.spd }, dt); F.cast = F.ld;
    if (ev !== 'strike' && ev !== 'in' && touch1(coverAt(F.ld, F.lx))) return;
    if (ev === 'follow') { tone(620, .08, .05); F.dry = 0; F.felt = true; if (place().blind) App.buzz(30) } else if (ev === 'lost') toast('It lost interest. Keep the lure moving.');
    else if (ev === 'strike') { F.st = 'bite'; F.t = 0; held = false; splash(1.3); tune([988, 988], .1); App.buzz([90, 50, 90]) }      // reeling stops, so the next press is the yank
    else if (ev === 'in') { if (place().blind && !F.felt) return noBite(); if (F.chase) toast('It followed your lure all the way in, then turned away.'); Lure.scare(F); F.st = 'idle'; held = false }
  } else if (F.st === 'bite') {
    if (F.t > (has('bobber') ? 1.9 : 1.2)) { if (luring()) { Lure.scare(F); F.st = 'lure'; F.t = 0; toast('It spat out the lure. Yank as soon as one strikes.'); tone(200, .2) } else { boardLose('bait'); fail('It took the bait and left. Press as soon as the bobber goes under.') } }
  }
  else if (F.st === 'snag') { if (F.t > 1.7) { F.st = 'idle'; F.snag = null } }
  else if (F.st === 'fight' && F.help) helpStep(dt);
  else if (F.st === 'fight' && F.rest > 0) { F.rest -= dt; if (F.rest <= 0) toast('It\'s on the move again!'); mateStep() }
  else if (F.st === 'fight') {
    mateStep(); if (luring()) { if (held) { Fight.reel(F, lean(), dt); F.roll += dt * 2.4; if (F.t % .13 < dt) Sound.fx('click', .3 + F.ten / 90) } }
    else if (held && (F.again -= dt) <= 0) yank();        // holding the button yanks slowly by itself
    F.pull = Math.max(0, F.pull - dt);
    const was = F.mv, ev = Fight.step(F, lean(), dt); if (F.mv && F.mv !== was) moved(ev); else if (was === 'jump' && !F.mv) { splash(1.6); thump(70); F.shake = Math.max(F.shake || 0, F.big ? .6 : .25); App.buzz(F.big ? 120 : 50) }
    if (F.ten > 80 && F.t % .3 < dt) App.buzz(30);
    if (ev === 'turn') { splash(.6 + .5 * F.ratio); tone(160, .15, .06); App.buzz(35) }
    F.run = !Fight.inStep(F, lean()); if (F.run && F.late > F.gear.react && F.t % .22 < dt) tone(880, .05, .04);
    if (F.end) teamEnd(F.end === 'land'); if (F.end === 'land') land(); else if (F.end) { App.buzz(250); boardLose(F.end, F.fish); fail(LOST[F.end] + (F.ratio > 1 ? ` It was ${F.fish.lb.toFixed(1)} lb and your gear holds ${F.gear.hold} lb.` : '')) }
  }
}
// a fish does something: what's heard, felt and said. Phones without a buzzer get the shake and a low thump
const thump = (f = 95, v = .13) => tone(f, .28, v, 'sine', 0, 42);
const bigOne = (k, lb) => !!MYTHS[k] || Fight.goal(lb) >= Fight.BIG;
const ROUNDS = ['', 'Round 1: it runs!', 'Round 2: it jumps!', 'Round 3: it dives!'];
function moved(ev) {
  const k = F.big ? 1 : .45; if (ev === 'round') F.say = { s: ROUNDS[F.round], t: T + 2.4 }; else if (ev === 'burst') F.say = { s: 'One last run!', t: T + 2.2 };
  if (F.mv === 'jump') { F.shown = true; splash(1 + .7 * k); tune([660, 990], .07); App.buzz(F.big ? [60, 40, 60, 40, 140] : [40, 30, 60]) }
  else if (F.mv === 'dash') { splash(.8 + .5 * k); for (let i = 0; i < 12; i++) setTimeout(() => F.st === 'fight' && Sound.fx('click', 1.1), i * 55); App.buzz(F.big ? [45, 25, 45, 25, 45, 25, 45, 25, 45, 25, 120] : [35, 25, 35, 25, 60]) }
  else if (F.mv === 'dive') { tone(260, .5, .09, 'triangle', 0, 70); App.buzz(F.big ? [260, 60, 260] : 160) }
  thump(F.big ? 80 : 120, .08 + .08 * k); F.shake = Math.max(F.shake || 0, .3 + .5 * k);
}
// ---------- team fishing ----------
// A giant on one player's line, and one friend who comes over to help. The one who hooked it runs the fight and shares how it's going; the friend shares which way they lean and how often they've yanked.
// F.help: whose fish I'm helping with, and where I was before. F.mate: who is helping me. F.giant: this fight's number. F.rest: seconds the fish still holds while I wait
const TF = { st: 0, id: 0, until: 0, k: 'bass', lb: 0, pulls: 0, told: new Set(), offer: null };
function hooked() {
  F.rest = 0; F.rested = false; F.mate = null; F.pal = ''; F.giant = Fight.giant(F.fish.lb, F.gear.hold) ? 1 + Math.floor(Math.random() * 1e9) : 0;
  if (F.giant) { Object.assign(TF, { st: 1, id: F.giant, until: 0, k: F.fish.k, lb: F.fish.lb }); if (playing().length) $('toasts').replaceChildren(), toast('It\'s a giant! Your friends can come and help.', 3500) }
}
const teamEnd = won => { if (F.giant) { TF.st = won ? 3 : 4; TF.until = T + 8; F.pal = F.mate?.name || ''; F.giant = 0; F.mate = null } };
function waitHelp() { if (F.st !== 'fight' || !F.giant || F.rested || F.mate) return; F.rest = 45; F.rested = true; F.side = 0; F.mv = ''; F.next = 2; F.ten = Math.min(F.ten, 30); held = false; tone(330, .2, .06, 'triangle'); $('toasts').replaceChildren(); toast('Hold on tight! It\'s staying put on the bottom while you wait.', 4000) }
function mateStep() {                                    // whoever comes to help me
  if (!F.giant) return; const os = playing();
  if (!F.mate) { const o = os.find(o => o.team.with === joined && o.scene === 'lake'); if (!o) return; F.mate = { id: o.id, name: o.name, n: o.team.pulls, hold: o.team.hold }; F.rest = 0; Fight.join(F, F.fish.lb, o.team.hold); tune([523, 659, 784], .08); $('toasts').replaceChildren(); toast(`${o.name} is here to help! Pull together.`, 3500); return }
  const o = os.find(o => o.id === F.mate.id); if (!o || o.team.with !== joined) { toast(F.mate.name + ' let go.'); F.mate = null; return Fight.join(F, F.fish.lb, 0) }
  const by = clamp(o.team.pulls - F.mate.n, 0, 3); F.mate.n = o.team.pulls; for (let i = 0; i < by; i++) Fight.pull(F, o.team.lean, o.team.yank);
}
// is there a giant I could help with? Runs a few times a second
function teamStep() {
  if (TF.until && T > TF.until) TF.st = TF.until = 0; if (TF.st === 1 && F.st !== 'fight') TF.st = 0; TF.offer = null; if (F.help || !(scene === 'ride' && !racing() && !waiting() || scene === 'lake' && F.st === 'idle')) return;
  const o = playing().find(o => o.scene === 'lake' && o.team.st === 1 && !o.team.mate && (o.boat !== RAFT || aboard(o) || roomFor(o))); if (!o) return; TF.offer = o;
  if (!TF.told.has(o.team.id)) { TF.told.add(o.team.id); tune([659, 880, 659, 880], .09); App.buzz([60, 40, 60]); toast(`${o.name} hooked a giant! Tap "Help ${o.name}" to ride over.`, 7000) }
}
const roomFor = o => { const c = playing().find(q => q.joined === raftOf(o) && atWheel(q) && q.place === o.place); return !!c && playing().filter(q => q.place === o.place && raftOf(q) === c.joined).length < 4 };
function helpOut(o) {
  o = playing().find(q => q.id === o.id); if (!o || o.team.st !== 1 || o.team.mate) return toast('That one is over already.');
  if (o.boat === RAFT && !aboard(o) && !roomFor(o)) return toast('That pontoon is full.');
  const back = { here, x: me.x, y: me.y, boat: me.boat, cap: me.cap, seat: me.seat, crew: me.crew, scene }, same = aboard(o); hide(); stopInput(); $('toasts').replaceChildren(); if (same) { F.help = F.mate = null; F.st = 'idle' } else { goTo(o.place); me.boat = o.boat; me.x = o.x + (o.boat ? 26 : 12); me.y = o.y; if (o.boat === RAFT) getOn(playing().find(q => q.joined === raftOf(o)), true); me.dir = 'side'; me.mv = false } scene = 'lake'; stepUp(true);
  if (o.boat !== RAFT) me.wx = o.boat ? Bank.BOATAT + 92 : clamp(o.wx + (o.wx > Bank.WIDE - 260 ? -105 : 105), 90, Bank.WIDE - 90); me.sx = null; fade = 1; tune([523, 784], .09);
  F.help = { id: o.id, name: o.name, j: o.joined, n: o.team.id, back, lost: 0 }; TF.pulls = 0; F.st = 'fight'; F.t = 0; F.cool = 0; F.pull = 0; F.fish = { k: o.team.k, lb: o.team.lb }; F.gear = setup(o.team.k); F.splash = []; F.mv = ''; F.mvA = F.mvT = F.spent = 0; F.big = bigOne(o.team.k, o.team.lb); F.shown = false; F.say = null; F.myth = !!MYTHS[o.team.k]; F.late = 0; helpStep(0);
}
function helpStep(dt) {                                  // I'm the one helping: follow the fight as they share it
  const h = F.help, o = playing().find(o => o.id === h.id), q = o?.team; F.cool -= dt; F.pull = Math.max(0, F.pull - dt);
  if (!q || o.scene !== 'lake' || q.id !== h.n || q.st === 0 || q.st === 1 && q.mate && q.mate !== joined) { if ((h.lost += dt) > 2.5) { toast(q?.mate && q.mate !== joined && q.id === h.n ? 'Someone else got there first.' : 'That one is over.'); goHome() } return }
  h.lost = 0; if (q.st === 4) { toast(`It got away. Thanks for helping ${h.name}!`, 4500); tune([330, 262, 196], .12, 'triangle'); return goHome() }
  if (q.st === 3) { F.fish = { k: q.k, lb: clamp(q.lb, FISH[q.k].lb[0], FISH[q.k].lb[1]) }; return land() }
  const was = F.side; Object.assign(F, { side: q.side, ten: q.ten, dist: Math.max(1, q.dist), full: Math.max(1, q.dist), cast: o.cast, fx: o.fx, ratio: q.ratio, rest: q.rest }); if (was !== F.side) { F.late = 0; if (F.side) { splash(.6); App.buzz(35) } }
  if (F.mv !== q.mv) { F.mv = q.mv; F.mvA = 0; F.mvT = Fight.LAST[q.mv] || 0; if (q.mv) moved('') } else { F.mvA += dt; F.mvT -= dt }
  F.run = !Fight.inStep(F, lean()); F.late = F.run ? F.late + dt : 0; if (held && (F.again -= dt) <= 0) helpYank();
}
function helpYank() { if (F.cool > 0) return; F.cool = .26; F.pull = .16; F.again = .5; TF.pulls++; tone(300 + F.ten * 5, .09, .06, 'sawtooth', 0, 180) }
// back to where I was before I went to help
function goHome() { const b = F.help.back; caught = null; goTo(b.here); Object.assign(me, { x: b.x, y: b.y, boat: b.boat, cap: b.cap, seat: b.seat, crew: b.crew, lost: 0, mv: false, sx: null }); if (b.boat === RAFT && !b.cap) { const c = rafts().find(o => b.crew.includes(o.joined)); if (c) getOn(c, true) } scene = b.scene; held = false; fade = .8; F.fish = null; if (scene === 'lake') stepUp(true); cv.focus({ preventScroll: true }) }
const teamOut = () => ({ ga: TF.id, gw: TF.st, gs: F.giant ? F.side : 0, gt: F.giant ? Math.round(F.ten) : 0, gd: F.giant ? Math.round(F.dist * 2) / 2 : 0, gr: F.giant ? Math.round(F.ratio * 100) / 100 : 0, gk: Object.keys(FISH).indexOf(TF.k), gl: TF.lb, gj: F.mate ? playing().find(o => o.id === F.mate.id)?.joined || 0 : 0, gz: F.giant && F.rest > 0 ? 1 : 0, gm: F.st === 'fight' && !F.help ? Fight.MOVES.indexOf(F.mv) : 0, hj: F.help?.j || 0, hl: F.help ? lean() : 0, hy: TF.pulls, hh: F.help ? F.gear.hold : 0, hk: F.help ? eq('reel').yank : 0 });
let caught = null;
function land() {
  const f = F.fish, k = FISH[f.k], old = P.log[f.k], best = !old || f.lb > old.best, xp = Math.round((10 * (k.at ? Math.min(10, k.lvl) : k.lvl) + (k.at ? Math.min(16, f.lb) : f.lb) * 5) * effort(f.k, f.lb)), grand = MYTHS[f.k] ? 3 : bigOne(f.k, f.lb) ? 2 : best || f.lb >= k.lb[0] + (k.lb[1] - k.lb[0]) * .85 ? 1 : 0;      // the giants pay in coins, not in a rush of levels
  $('toasts').replaceChildren(); F.st = 'yay'; F.t = 0; F.slump = 0; splash(1.4); held = false; f.grand = grand; f.best = best; f.first = !old; F.mv = ''; F.shake = [0, .2, .8, 1][grand]; if (grand > 1) thump(70);
  App.buzz([[40, 40, 40, 40, 120], [40, 40, 40, 40, 60, 40, 160], [80, 50, 80, 50, 80, 50, 350], [100, 50, 100, 50, 100, 50, 200, 80, 600]][grand]); tune([[523, 659, 784, 1047], [523, 659, 784, 1047, 1319], [392, 523, 659, 784, 659, 784, 1047, 1319], [392, 523, 659, 784, 1047, 784, 1047, 1319, 1568, 2093]][grand], grand > 1 ? .12 : .09);
  P.bucket.push({ k: f.k, lb: f.lb }); P.log[f.k] = { n: (old?.n || 0) + 1, best: best ? f.lb : old.best }; catches++; lastFish = f; f.at = here + 1; gainXp(xp); boardCatch(f); cupCatch(f); const goals = dailyHit({ k: f.k, lb: f.lb, lure: !!eq('bait').lure, place: here }); save(); hud(); caught = f;
  const pal = F.help ? F.help.name : F.pal; F.pal = ''; if (pal) onBoard(b => { const got = Board.team(b, Date.now()); saveBoard(); for (const m of got) toast('Achievement: ' + m.n + '!', 5000) });
  setTimeout(() => {
    if (caught !== f || scene !== 'lake') return;
    show('catch', el('div', { cls: 'win' }, el('div', { cls: 'it' }, icon('fish', f.k), el('div', {}, el('b', {}, k.name), el('p', {}, `${inches(f.k, f.lb)} in, ${f.lb.toFixed(2)} lb, +${xp} XP${best ? (old ? '. New personal best!' : '. First one!') : ''}`)), el('span', { cls: 'money' }, worth(f) + ' coins')), pal && el('p', { cls: 'goals' }, `You and ${pal} landed it together! You each get the fish.`), f.won && el('p', { cls: 'soft' }, `+${f.won.sum} points. ${f.won.pts.map(p => p[0] + ' ' + p[1]).join(', ')}.`), wants(f).length > 0 && el('p', { cls: 'goals' }, `${wants(f).join(' and ')} ${wants(f).length > 1 ? 'are' : 'is'} hoping for one like this. Keep it for them!`), goals.length > 0 && el('p', { cls: 'goals' }, ...goals.flatMap((t, i) => i ? [el('br'), t] : [t])), el('button', { on: keep }, P.bucket.length >= cap() ? 'Bucket\'s full. Time to ride to the Market' : 'Put it in the bucket'), tankRoom() > 0 && el('button', { cls: 'alt', on: () => { const i = P.bucket.findLastIndex(q => q.k === f.k && q.lb === f.lb); if (caught === f && tankIn(i)) toast(`Your ${k.name} is swimming in your aquarium, in your garage.`, 5000); keep() } }, 'Keep it for my aquarium')));
  }, [1100, 1900, 3200, 4600][grand]);
}
function keep() { caught = null; F.st = 'idle'; F.fish = null; hide(); if (F.help) return goHome(); if (P.bucket.length >= cap()) leaveLake() }

// how each state looks: [frames, frames per second]
// Every rider has six pictures of each move. They stand sideways on the bank, and are seen from behind from the wind-up until the line is in. A third number: play up to there once, then go round from there
const SIX = (() => { const f = (n, ...i) => i.map(i => n + i); return { idle: [f('idle', 1, 2, 3, 4, 5, 6, 5, 4, 3, 2), 3.5], charge: [f('throw', 1, 2, 3, 4), 11, 3], cast: [f('throw', 4, 5, 6), 9, 2], wait: [f('wait', 1, 2, 3, 4, 5, 6, 5, 4, 3, 2), 3], bite: [f('pull', 1), 1], lure: [f('reel', 1, 2, 3, 4, 5, 6), 9], slack: [f('wait', 1, 2, 3, 4, 5, 6, 5, 4, 3, 2), 3], hold: [f('reel', 1, 2, 3, 4, 5, 6), 9], run: [f('pull', 1, 2, 3, 4, 5, 4, 3, 2), 8], snag: [f('pull', 1, 2, 3, 2), 8], yay: [f('yay', 1, 2, 3, 4, 5, 6, 5), 9, 5] } })();
// where on the screen the water is that lies d out and fx to the side of someone standing at x
const spot = (x, d, fx) => [mid(x, d) + fx * reach(d), lerp(lake.shore - 46, lake.hz + 26, d)];
function shade(x, y, L, d, c) {                           // a fish seen from above, L long, facing d
  const w = Math.sin(T * 9 + L) * L * .16; g.fillStyle = c; g.beginPath(); g.ellipse(x, y, L, L * .36, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - d * L * .8, y); g.lineTo(x - d * L * 1.5, y - L * .36 + w); g.lineTo(x - d * L * 1.5, y + L * .36 + w); g.fill();
}
const long = (lb, d) => (14 + 40 * Math.min(2.2, lb / 12) ** .5) * lerp(1.15, .6, d);
function drawSchool(x) {
  if (place().blind) return;
  for (const f of F.school) { const [X, Y] = spot(x, f.d, f.x); g.globalAlpha = Math.min(1, f.age * 1.5) * (f.shy ? .35 : 1); shade(X, Y + 6, long(f.lb, f.d) * .85, Math.sign(f.v), f.on ? '#021831ee' : '#021831c4'); if (f.on && F.st === 'lure') text('!', X, Y - 14, 24 + 14 * clamp(f.want, 0, 1), f.want > .6 ? '#ff8a3b' : '#ffd23e') }
  g.globalAlpha = 1;
}
// the pole and reel in someone's hands, from the gear sheets. Its handle is held at x,y and it bends through u,v to its tip at X,Y. n and r: which pole and reel
const SEAT = { micro: .11, pole2: .15, slx: .14, pole3: .18, bigwat: .27, mojo: .28, legmus: .28 }, TOPREEL = ['ambass', 'tranx'];      // how far up each pole its reel sits, and the reels that sit on top
// a piece of gear at the size it's drawn here, shrunk once so it stays sharp
function small(id, w, h) { const R = cv.width / VW, k = id + '@' + Math.round(w * R) + 'x' + Math.round(h * R); return made[k] ??= sheet(Math.max(1, Math.round(w * R)), Math.max(1, Math.round(h * R)), x => { const [from, at] = kitArt(id); x.imageSmoothingQuality = 'high'; x.drawImage(from, ...at, 0, 0, x.canvas.width, x.canvas.height) }) }
function rodLine(n, r, x, y, u, v, X, Y) {
  const id = GEAR.pole.items[n]?.id || 'pole0', rid = GEAR.reel.items[r]?.id || 'reel0', seat = SEAT[id] || .17, from = seat - .08, far = Math.hypot(u - x, v - y) + Math.hypot(X - u, Y - v), L = far / (1 - from), side = X < x - 6 ? -1 : 1;
  const at = q => { const t = (q - from) / (1 - from); return t < 0 ? [x + 2 * t * (u - x), y + 2 * t * (v - y)] : [(1 - t) ** 2 * x + 2 * t * (1 - t) * u + t * t * X, (1 - t) ** 2 * y + 2 * t * (1 - t) * v + t * t * Y] };
  const put = (a, b, draw) => { const [ax, ay] = at(a), [bx, by] = at(b); g.save(); g.translate(ax, ay); g.rotate(Math.atan2(by - ay, bx - ax)); g.scale(1, side); draw(Math.hypot(bx - ax, by - ay)); g.restore() };
  g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  { const [, , w, h] = GEARART[rid], up = TOPREEL.includes(rid), H = up ? 19 : rid === 'battle' ? 27 : 24, W = H * w / h, m = small(rid, W, H); put(seat, seat + .06, () => { if (!up) g.scale(-1, 1); g.drawImage(m, up ? -W * .42 : -W * .55, up ? -H + 1 : 0, W, H) }) }
  const H = GEARART[id][3] * .36, m = small(id, 128, H), N = 26, sw = m.width / N; for (let i = 0; i < N; i++) put(i / N, (i + 1) / N, d => g.drawImage(m, i * sw, 0, Math.min(sw + 1, m.width - i * sw), m.height, 0, -H * .37, d * Math.min(sw + 1, m.width - i * sw) / sw, H));
  g.restore();
}
// how wide a fish is when it's held up: its real length next to the rider, with the smallest ones a little bigger so they can be seen
const held2 = (k, lb) => 38 + 2.9 * inches(k, lb);
let leapAt = null;                                       // mine is drawn after the bar, in front of it
// out of the water and back. l: { k, lb, a: how far through the leap, 0 to 1 }
// top: how high its middle may go, so it stays clear of the message and the buttons
function drawLeap(l, x, y, sz, top = -999) {
  const w = Math.max(44, held2(l.k, l.lb) * lerp(.55, 1, sz)), a = clamp(l.a, 0, 1), up = Math.max(26, Math.min(46 + w * .55, y - top)) * 4 * a * (1 - a), d = l.side < 0 ? -1 : 1;
  g.save(); g.beginPath(); g.rect(x - 400, y - 400, 800, 402); g.clip(); g.translate(x + d * lerp(-w * .3, w * .3, a), y - up + w * .12); g.scale(d, 1); g.rotate(lerp(-1, 1, a) + Math.sin(T * 26) * .13); thing(g, l.k, 0, 0, w); g.restore();
  g.fillStyle = '#e6f6ff'; for (let i = 0; i < 9; i++) { const q = i / 4 - 1, f = (a * 1.6 + i * .13) % 1; g.fillRect(Math.round(x + q * w * .5), Math.round(y - 60 * sz * f * (1 - f) * 4 * (1 - Math.abs(q) * .5)), 4, 4) }
}
// rays, confetti and the numbers, when a good one is held up. Under is behind the rider, over is in front
function drawGrand(x, y, over) {
  const f = lastFish, n = f?.grand || 0; if (F.st !== 'yay' || !n) return; const t = F.t, Y = y - 200;
  if (!over) {
    if (n < 2) return; g.save(); g.globalCompositeOperation = 'lighter'; const r = Math.min(1, t * 3) * Math.max(VW, VH) * .75, m = n > 2 ? 14 : 10; g.translate(x, Y); if (!still) g.rotate(t * .35);
    const c = g.createRadialGradient(0, 0, 20, 0, 0, r + 21); c.addColorStop(0, n > 2 ? 'rgba(255,214,80,.55)' : 'rgba(255,226,130,.38)'); c.addColorStop(1, 'rgba(255,214,80,0)'); g.fillStyle = c;
    for (let i = 0; i < m; i++) { const a = i / m * Math.PI * 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(a + Math.PI / m) * r, Math.sin(a + Math.PI / m) * r); g.fill() } g.restore(); return;
  }
  if (n > 1 && !still) for (let i = 0; i < 26 * n; i++) { const a = i * 2.4, v = 130 + i * 37 % 190, X = x + Math.cos(a) * v * Math.min(t, 1.1) * 1.1 + Math.sin(t * 3 + i) * 8, q = Y - (150 + i * 53 % 170) * t + 190 * t * t; if (q > VH) continue; g.fillStyle = ['#ffd23e', '#ff5a5f', '#4fd04a', '#6fb4ff', '#fff3d6'][i % 5]; g.fillRect(Math.round(X), Math.round(q), 7, 3 + Math.round(Math.abs(Math.sin(t * 9 + i)) * 6)) }
  const pop = Math.min(1, t * 4), top = Math.max(lake.hz - (VH > 700 ? 20 : 96), 64); text(n > 2 ? 'A legend!' : f.first ? 'First one!' : f.best ? 'New personal best!' : n > 1 ? 'What a fish!' : 'A beauty!', VW / 2, top, 22 * pop + 2, '#ffd23e');
  text(FISH[f.k].name, VW / 2, top + 32, (n > 1 ? 34 : 28) * pop + 2); if (t > .35) text(`${f.lb.toFixed(1)} lb, ${inches(f.k, f.lb)} inches`, VW / 2, top + 62, 24, '#bfe2ff');
}
function angler(av, x, y, st, t, o) {                    // st: idle charge cast wait lure slack bite hold run yay
  const all = SIX, [fr, fps, from = st === 'cast' ? fr.length - 1 : 0] = Object.hasOwn(all, st) ? all[st] : all.idle, i = Math.max(0, Math.floor(t * fps)), n = fr[i < from ? i : from + (i - from) % (fr.length - from)], f = pose(n), hz = lake.hz;
  const named = !o.plain && st !== 'bite' && st !== 'yay'; if (named) nameplate(av, o.name, x, y, o.col, o.look);      // the !! and a fish held up need the room
  if (st === 'walk') {
    const q = o.dir, n = 'walk' + Math.floor(t * 9) % 6, hx = x + q * 12, hy = y - 74;
    rodLine(o.pole, o.reel, hx, hy, (hx + x - q * 46) / 2, (hy + y - 168) / 2, x - q * 46, y - 168); spr(g, av, n, x, y, { flip: q < 0, look: o.look });       // the rod rests on a shoulder
  } else if (st === 'yay') { spr(g, av, n, x, y, { look: o.look }); if (o.fish) { const w = held2(o.fish, o.lb); thing(g, o.fish, clamp(x, w / 2 + 6, Math.max(w / 2 + 6, VW - w / 2 - 6)), y - 182 - w * .16 - Math.abs(Math.sin(T * 5)) * 8, w) } }
  else {
    const hx = x + (o.lean || 0) * 6 + (f.h[0] - 144) * f.k, hy = y + (f.h[1] - 200) * f.k, behind = !n.startsWith('idle'), [ux, uy] = f.t, L = Math.hypot(ux, uy), k = 1.25 * 86 / L, b = o.bend || 0;
    const mx = hx + ux * k * .6, my = hy + uy * k * .6, tx = hx + ux * k + b * 26 + (o.lean || 0) * 34, ty = hy + uy * k + b * 34 - (o.pull ? 22 : 0);
    const work = st === 'lure' || st === 'slack', [wx0, wy0] = spot(x, o.cast, o.fx || 0), high = o.high ? 42 * size(o.cast) / 3 * 1.4 : 0, wx = wx0 + (st === 'run' || st === 'hold' ? Math.sin(T * 7) * 5 : 0), sz = lerp(1, .5, o.cast), wy = wy0 - high;
    let bx = tx, by = ty + 26;                           // bobber hangs from the tip until cast
    const fly = st === 'cast' ? clamp((t - .38) / .55, 0, 1) : ['wait', 'bite', 'hold', 'run', 'lure', 'slack', 'snag'].includes(st) ? 1 : 0;
    if (fly) { bx = lerp(tx, wx, fly); by = lerp(ty, wy, fly) - Math.sin(fly * Math.PI) * 110 }
    if (o.id === pid) bobAt = fly ? [bx, by] : null;
    const under = st === 'bite' || st === 'hold' || st === 'run';
    if (work && st === 'lure') { g.strokeStyle = '#e6f6ff99'; g.lineWidth = 2; g.beginPath(); for (const q of [-1, 1]) { g.moveTo(bx, by - 5); g.lineTo(bx + q * 13 * sz - 0, by - 24 * sz) } g.stroke() }      // the wake it leaves
    if (fly === 1 && !work && !high) { g.strokeStyle = '#cfe9ff99'; g.lineWidth = 2; for (const q of [0, .5]) { const r = ((T * .8 + q) % 1); g.globalAlpha = 1 - r; g.beginPath(); g.ellipse(bx, by, 8 + r * 26 * sz * (under ? 1.6 : 1), 3 + r * 8 * sz, 0, 0, 7); g.stroke() } g.globalAlpha = 1 }
    if (o.leap && under) { if (o.leap.me) leapAt = [o.leap, bx, by, sz]; else drawLeap(o.leap, bx, by, sz) }
    else if (o.shadow && (st === 'hold' || st === 'run')) {   // the fish under the water, as big as it really is
      shade(bx, by + 10, long(o.shadow, o.cast), o.side < 0 ? -1 : 1, '#021831cc');
    }
    if (!under && o.lure) drawLure(g, o.lure, bx, by + (work ? 3 : 0), 40 * (fly ? lerp(1, lerp(1, .62, o.cast), fly) : .8), fly && !work ? T * 2 : work ? (o.roll ?? T * 2.4) : 0);
    else if (!under) thing(g, 'bob', bx, by - (fly === 1 ? 4 : 0) + (o.dip ? 7 : fly === 1 ? Math.sin(T * 3) * 1.5 : 0), 20 * (fly ? lerp(1, sz, fly) : .8));
    for (const s of o.splash || []) { const w = 90 * s.k * sz; thing(g, s.t < .14 ? 'sp3' : s.t < .32 ? 'sp1' : 'sp2', bx, by - w * .3, w) }
    g.strokeStyle = '#f4f8ffcc'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo((tx + bx) / 2, Math.max(ty, by) * .5 + Math.min(ty, by) * .5 + (st === 'wait' || st === 'slack' ? 26 : 0), bx, by - 6); g.stroke();
    // seen from behind, they hold the pole in front of them, so it's drawn first
    if (behind) rodLine(o.pole, o.reel, hx, hy, mx, my, tx, ty); spr(g, av, n, x + (o.lean || 0) * 6, y, { look: o.look });
    if (!behind) { rodLine(o.pole, o.reel, hx, hy, mx, my, tx, ty); g.save(); g.beginPath(); g.arc(hx, hy, 7, 0, 7); g.clip(); spr(g, av, n, x + (o.lean || 0) * 6, y, { look: o.look }); g.restore() }      // fingers around the handle
    if (st === 'bite') { const p = Math.floor(T * 10) % 2; text('!!', x, y - nameUp(av, o.look) - 4, 54 + p * 6, '#ff3b30') }
  }
  if (o.id) bubble(o.id, x, o.kit ? o.kit - KIT - 8 : named ? overName(av, o.name, y, o.look) : y - nameUp(av, o.look) - 6);
}
// while fishing and on foot indoors, a rider's name goes right over the head with the title above it, smaller than elsewhere. y: where the feet are. up: how far over them, for poses with their own height. Sideways phones draw everything smaller, so there they shrink less
const plate = () => VH / innerHeight > 1.3 ? 1 : .86;
// how far over a rider's feet the name stands: just over the head, or over the hat, which can be tall
const nameUp = (av, look) => Wear.tall(av, look, 'idle1', 'wait1') + 10;
const overName = (av, name, y, look, up = nameUp(av, look)) => y - up - 18 * plate() - (titleOf(name, av) ? (RIBBON + 5) * plate() : 0);      // the top of both
// the left edge of something w wide with its middle over x and its top at y, moved over a little when the page's buttons would cover it
function clear(x, w, y) {
  if (scene !== 'lake') return Math.round(x - w / 2); const q = VH / innerHeight, [l, r] = VW < VH ? y > 290 * q ? [0, 0] : [0, 125] : y > 235 * q ? [0, 0] : [y < 120 * q ? 284 : 192, 206], from = x - w / 2, to = clamp(from, l * q + 10, Math.max(l * q + 10, VW - r * q - w - 10));
  return Math.round(from + clamp(to - from, -160, 160));
}
function nameplate(av, name, x, y, col, look, up = nameUp(av, look)) {
  const t = titleOf(name, av), k = plate(), Y = Math.round(y - up); text(name, x, Y, 15 * k, t ? t.name : col); if (!t) return;
  const w = ribbonWide(t), top = Math.round(Y - (17 + RIBBON) * k); g.save(); g.translate(clear(x, w * k, top), top); g.scale(k, k); ribbon(t, 0, 0, w); g.restore();
}
const lake = { hz: 190, shore: 420, cam: 0 };
function drawCover(c) { const [x, y, w, h, up] = COVERART[c.t][c.v || 0], k = size(c.d) / COVERPX, X = c.x - lake.cam, Y = lerp(lake.shore - 46, lake.hz + 26, c.d); if (X < -w * k || X > VW + w * k) return; g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(IMG.cover, x, y, w, h, Math.round(X - w * k / 2), Math.round(Y - (h - up * COVERPX) * k), Math.round(w * k), Math.round(h * k)); g.restore() }
const out = () => F.st === 'fight' ? F.cast * clamp(F.dist / F.full, 0, 1) : F.cast;   // how far out the line is
const rip = Array.from({ length: 90 }, () => [Math.random(), Math.random(), rnd(.4, 1.6), Math.random()]), deep = [[.2, .5, .03], [.7, .3, -.02], [.5, .75, .025]];
// the dock: Erick's picture, its planks starting at sh, with deep water in front of it. DOCK: how big it's drawn, and how far down the picture the planks start
const DOCK = { k: .89, at: 28 };
const under = y => { const pl = place(); if (!pl.waves) { g.fillStyle = pl.deep.at(-1); g.fillRect(0, y, VW, VH - y + 1) } for (const [x, q, v, p] of rip) if (Math.sin(T * v + p * 9 + 2) > .1) { g.fillStyle = p > .8 ? '#e6f6ff' : pl.glint; g.fillRect(Math.round(((x * VW * 1.3 + T * 8 * v) % VW + VW) % VW), Math.round(y + q * (VH - y)), Math.round(16 + 26 * v), 3) } };
function dock(sh, cam) {
  const D = IMG.lakedock, w = D.width * DOCK.k, h = D.height * DOCK.k, y = Math.round(sh - DOCK.at * DOCK.k); under(sh + 60);
  for (let i = Math.floor(cam / w); i * w < cam + VW; i++) { g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.translate(Math.round(i * w - cam) + (i % 2 ? w : 0), y); if (i % 2) g.scale(-1, 1); g.drawImage(D, 0, 0, w + 1, h); g.restore() }
  for (const x of [14, Bank.WIDE - 14]) { const X = Math.round(x - cam), H = 176; g.fillStyle = '#141224'; g.fillRect(X - 13, sh - 44, 26, H); g.fillStyle = '#8a5a2c'; g.fillRect(X - 9, sh - 40, 18, H - 8); g.fillStyle = '#c98d58'; g.fillRect(X - 9, sh - 40, 5, H - 8); g.fillRect(X - 9, sh - 40, 18, 5) }    // the ends of the walk
}
// Nana's Pond: a natural bank, light through the trees, and leaves coming down
const drift = Array.from({ length: 16 }, () => [Math.random(), Math.random(), rnd(.5, 1.3), Math.random()]);
function bankside(sh, row, cam) {
  g.save(); g.globalCompositeOperation = 'lighter'; if (place().rays) for (const [x, w, v] of [[260, 90, .5], [820, 130, .35], [1330, 80, .6], [1900, 120, .42]]) { const X = x - cam * .9, q = .035 + .02 * Math.sin(T * v + x); g.fillStyle = `rgba(230,240,150,${q})`; g.beginPath(); g.moveTo(X, 0); g.lineTo(X + w, 0); g.lineTo(X + w - 150, sh); g.lineTo(X - 210, sh); g.fill() } g.restore();
  g.fillStyle = '#061f20'; g.fillRect(0, sh - 2, VW, 26); g.fillStyle = Season.now.ground; g.fillRect(0, sh + 60, VW, VH - sh); const pl = place(), i = IMG[pl.shore], w = pl.bankw || (pl.wide ? Math.round(i.width * pl.wide / IMG[pl.back].width) : 1440); row(() => { if (pl.wide) { g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, sh - (pl.rim || 14), w + 1, i.height * w / i.width) } else g.drawImage(i, 0, sh - 8, w, 340) }, w);      // Erick's come with the same scale as their far shore
  for (const [x, f] of [[6, 1], [Bank.WIDE - 6, -1]]) {     // the walk ends at a big old tree on each side
    const X = Math.round(x - cam); if (X < -90 || X > VW + 90) continue; const p = (a, w, c, y = 0, h = sh + 34) => { g.fillStyle = c; g.fillRect(X + a, y, w, h) };
    p(-46, 92, '#141224'); p(-42, 84, '#4b3420'); p(-42, 26, '#6d5030'); p(-34, 6, '#8a6a42'); p(-4, 5, '#35230f'); p(14, 6, '#35230f'); p(30, 12, '#2e1d10'); for (let y = 12; y < sh; y += 46) { p(-24 + y % 3 * 9, 5, '#35230f', y, 22); p(6 - y % 4 * 5, 4, '#6d5030', y + 20, 16) } p(-40, 12, '#4f9a3a', sh - 70, 64); p(-36, 20, '#79c04e', sh - 40, 24);
    p(-58, 116, '#141224', sh + 16, 24); p(-54, 108, '#4b3420', sh + 14, 22); p(-54, 40, '#6d5030', sh + 14, 8);
  }
}
function leaffall() { drift.forEach(([x, y, v, p], i) => flake(((x * VW + T * 14 * v + Math.sin(T * v + p * 9) * 26 - lake.cam * .5) % VW + VW) % VW, (y * VH + T * 26 * v) % (lake.shore + 40), i, i % 3, v, 2)) }
// two lines on the same fish: how far to the side it is for someone at x, when it's fx to the side of someone at from
const toFish = (x, from, fx) => { const d = out(); return (mid(from, d) - mid(x, d)) / reach(d) + fx };
Golf.img = () => IMG.golfball; Golf.art = () => IMG.golfart;
// golf's backgrounds are only loaded when they're needed
Golf.back = id => { const n = 'sky-' + id, i = IMG[n] ||= Object.assign(new Image(), { src: Pics.url(n) }); return i.complete && i.width ? id === 'home' ? Season.paint(n, i) : i : null };
Golf.land = id => { const n = 'ground-' + id, i = IMG[n] ||= Object.assign(new Image(), { src: Pics.url(n) }); return i.complete && i.width ? i : null }; Boat.img = b => b.art === 3 ? IMG.pontoon : b.art === 2 ? IMG.bassboat : IMG.boats;
const hull = (n, x, y, front) => Boat.deck(g, craft(n), n === RAFT ? x : x - 20, y + Math.sin(T * 1.6 + n) * 2, craft(n).deck || Math.min(330, VW - 50), front);
// the tackle box, cooler and lantern I'm using, as small icons in a row over my head with its foot at y. After dark the lantern is lit
const KIT = 21;                                          // how big they are
const kitArt = id => GEARART[id] ? [IMG.gear, GEARART[id]] : [IMG.things, THG[id === 'cooler' ? 'graybox' : 'box']];      // the first box and cooler are on the old sheet
function drawKit(x, y) {
  const all = [eq('box').id, has('cooler2') ? 'cooler2' : has('cooler') && 'cooler', has('lantern') && 'lantern'].filter(Boolean).map(id => { const [, [, , w, h]] = kitArt(id), k = KIT / Math.max(w, h); return [id, w * k, h * k] });
  const W = all.reduce((n, a) => n + a[1] + 6, -6), left = clear(x, W, y - KIT); let X = left;
  for (const [c, e] of [['#141224', 2], ['#cfe4f4', 0]]) { g.fillStyle = c; g.beginPath(); g.roundRect(left - 5 - e, y - KIT - 2 - e, W + 10 + e * 2, KIT + 4 + e * 2, 5 + e); g.fill() }
  soft(() => { for (const [id, w, h] of all) { const Y = y - (KIT + h) / 2; if (id === 'lantern') glow(X + w / 2, y - KIT / 2, 27, 1.4); g.drawImage(small(id, w, h), X, Y, w, h); X += w + 6 } });
}
// Erick's water, from the far shore to the bottom of the screen. waves in PLACES: that lake's colors for it from dark to light, or none for the picture's own
const WATER = {};
function tinted(pl) {
  const i = IMG.water; if (!pl.waves.length) return i;
  return WATER[pl.map] ??= sheet(i.width, i.height, x => {
    x.drawImage(i, 0, 0); const D = x.getImageData(0, 0, i.width, i.height), a = D.data, C = pl.waves.map(c => [1, 3, 5].map(n => parseInt(c.slice(n, n + 2), 16)));
    for (let p = 0; p < a.length; p += 4) { const v = clamp((.3 * a[p] + .59 * a[p + 1] + .11 * a[p + 2] - 32) / 118, 0, .999) * (C.length - 1), n = Math.floor(v); for (let q = 0; q < 3; q++) a[p + q] = lerp(C[n][q], C[n + 1][q], v - n) }
    x.putImageData(D, 0, 0);
  });
}
function drawWater(pl, hz, cam) {
  const i = tinted(pl), h = VH - hz, w = Math.round(h * i.width / i.height * 1.15); g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  for (let n = Math.floor(cam / w); n * w < cam + VW; n++) g.drawImage(i, n * w - cam, hz, w + 1, h); g.restore();
}
function drawLake(dt) {
  const hz = lake.hz = Math.round(VH * .36), tall = VW < VH, q = VH / innerHeight, up = Math.round(((tall && innerWidth < 700 ? clamp(100 + (innerHeight - 600) * .4, 100, 196) : 92) + App.safe.bottom) * q),   // room for the buttons
    sh = lake.shore = VH - 118 - up, bw = place().wide || 1440, W = sh - hz;       // bw: how wide the far shore and the bank are drawn
  if (me.wx == null) stepUp(); me.cx = me.sx == null ? me.wx : lerp(me.cx, me.wx, Math.min(1, dt * 8)); const cam = lake.cam = VW >= Bank.WIDE ? 0 : Math.round(clamp(me.cx - VW / 2, 0, Bank.WIDE - VW)); me.sx = me.wx - cam;
  const row = (f, w = bw) => { for (let i = Math.floor(cam / w); i * w < cam + VW; i++) { g.save(); g.translate(i * w - cam + (i % 2 ? w : 0), 0); if (i % 2) g.scale(-1, 1); f(); g.restore() } };      // every other one is mirrored, so the ends meet
  const pl = place(), B = IMG[pl.back], foot = pl.foot || 0, bh = (B.height - foot) * bw / B.width, fine = B.width > 1000, seen1 = 124 * B.width / bw; g.fillStyle = pl.sky; g.fillRect(0, 0, VW, hz); if (fine) { g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high' }
  row(() => g.drawImage(B, 0, 0, B.width, B.height - foot, 0, hz - bh, bw + (fine ? 1 : 0), bh));
  if (pl.waves) drawWater(pl, hz, cam); else pl.deep.forEach((c, i, a) => { g.fillStyle = c; g.fillRect(0, hz + Math.floor(W * (i / a.length) ** 1.3), VW, W) });
  if (foot) row(() => g.drawImage(B, 0, B.height - foot, B.width, foot, 0, hz, bw + 1, foot * bw / B.width));      // a picture with its own water goes on below the shore and fades out. The others get a reflection
  else { g.save(); g.beginPath(); g.rect(0, hz, VW, 80); g.clip(); g.globalAlpha = here ? .34 : .26; g.translate(0, hz); g.scale(1, -.7); row(() => g.drawImage(B, 0, B.height - seen1, B.width, seen1, 0, -124, bw, 124)); g.restore() }
  g.imageSmoothingEnabled = false;
  if (!pl.blind) for (const [x, y, v] of deep) { const px = ((x + T * v - cam / VW) % 1.2 + 1.2) % 1.2 * VW - VW * .1, py = hz + W * y; g.fillStyle = here ? '#06262a88' : '#03244a88'; g.beginPath(); g.ellipse(px, py, 26 * (.5 + y), 8 * (.5 + y), 0, 0, 7); g.fill(); g.beginPath(); const s = -Math.sign(v) * (.5 + y); g.moveTo(px + 20 * s, py); g.lineTo(px + 38 * s, py - 9); g.lineTo(px + 38 * s, py + 9); g.fill() }
  for (const [x, y, v, p] of rip) { const d = y ** 1.5, tw = Math.sin(T * v + p * 9); if (tw < .1) continue; g.fillStyle = p > .82 ? '#e6f6ff' : pl.glint; g.fillRect(Math.round(((x * VW + T * 6 * v - cam) % VW + VW) % VW), Math.round(hz + 6 + d * (W - 20)), Math.round(6 + 30 * d * tw), 2) }
  if (me.boat) under(sh - 1);
  else if (here) bankside(sh, row, cam); else dock(sh, cam);
  drawSchool(me.sx); for (const c of [...Bank.COVER].sort((a, b) => b.d - a.d)) drawCover(c);
  if (F.st === 'charge') { const d = Math.max(.08, charge() * eq('pole').cast), [X, Y] = spot(me.sx, d, 0), c = coverAt(d, 0), w = 20 * lerp(1, .6, d); for (const [k, W] of [['#141224', 7], [c ? '#ff8a3b' : '#fff3d6', 3]]) { g.strokeStyle = k; g.lineWidth = W; g.beginPath(); g.ellipse(X, Y, w, w * .42, 0, 0, 7); g.stroke() } }      // where it will land
  shadeSky(); drawClue(); if (has('lantern')) { glow(me.sx, VH - 130 - up, 330, 1); glow(me.sx, VH - 130 - up, 130, .9) } else glow(me.sx, VH - 150 - up, 230, .5);
  if (sky.rain > 0 && Season.id !== 'winter') for (const [x, y, v] of drops) { const a = (T * v * 1.6 + x * 7) % 1, d = y ** 1.4; g.strokeStyle = `rgba(220,238,255,${(1 - a) * .5 * sky.rain})`; g.lineWidth = 1.5; g.beginPath(); g.ellipse((x * 7.3 % 1) * VW, hz + 8 + d * (W - 24), (3 + 12 * a) * (.4 + d), (1 + 4 * a) * (.4 + d), 0, 0, 7); g.stroke() }
  // everyone fishing here
  const mine = { me: 1, j: joined, id: pid }, all = [mine, ...playing().filter(o => (o.scene === 'lake' || o.boat === RAFT) && together(o)).map(o => ({ o, j: o.joined, id: o.id }))].sort((a, b) => a.j - b.j || (a.id < b.id ? -1 : 1)).slice(0, CROWD), y = VH - 46 - up;
  for (const q of all) if (!q.me) { const s = smooth(q.o, dt); const mate = F.help?.id === q.o.id || F.mate?.id === q.o.id; q.mate = mate; if (aboard(q.o)) s.wx = seatX(q.o.cap ? q.o.seat : 0); else if (me.boat && mate) s.wx = Bank.BOATAT + (F.help ? 0 : 92); else if (me.boat) { const by = q.o.x - me.x; s.base = Bank.BOATAT + (by < 0 ? -1 : 1) * Math.max((VW > 700 ? 400 : 330) + 138 * ((me.boat === RAFT) + (q.o.boat === RAFT)), Math.abs(by) * 4); s.wx = s.base + (q.o.boat === RAFT ? PONTOON.spots[q.o.cap ? q.o.seat : 0] : 0) } else s.wx = s.wx == null || Math.abs(s.wx - q.o.wx) > 500 ? q.o.wx : lerp(s.wx, q.o.wx, Math.min(1, dt * 10)); s.sx = s.wx - cam }
  const near2 = new Map(); for (const q of all) if (!q.me && q.o.boat === RAFT && me.boat && !aboard(q.o)) near2.set(raftOf(q.o), seen.get(q.o.peer).base - cam); for (const x of near2.values()) if (x > -260 && x < VW + 260) hull(RAFT, x, y);      // other pontoons close by
  if (me.boat) hull(me.boat, Bank.BOATAT - cam, y);
  const q0 = VW / innerWidth; for (const q of all) if (!q.me) { const o = q.o, s = seen.get(o.peer); if (s.st !== o.st) { s.st = o.st; s.t0 = T } let st = o.scene !== 'lake' ? 'idle' : o.st === 'fight' ? (o.bend > .72 ? 'run' : 'hold') : o.st; if (o.boat && o.boat !== RAFT && !q.mate && s.sx > -160 && s.sx < VW + 160) hull(o.boat, s.sx, y); if (st === 'lure' && !o.hold) st = 'slack'; if (s.yay > T) st = 'yay'; else if (st === 'yay') st = 'idle'; if (s.mv !== o.team.mv) { s.mv = o.team.mv; s.mt = T } const party = st === 'idle' && saying(o.id) === 3; if (party) st = 'yay'; if (s.sx < -40 || s.sx > VW + 40) { const L = s.sx < 0; text(L ? '◀ ' + o.name : o.name + ' ▶', L ? 12 + App.safe.left * q0 : VW - 12 - App.safe.right * q0, y - 90, 15, AVATARS[o.av].c, L ? 'left' : 'right') } else angler(o.av, s.sx, y, st, T - s.t0, { dir: o.fx < 0 ? -1 : 1, cast: F.mate?.id === o.id ? out() : o.cast, leap: o.team.mv === 'jump' && o.team.st === 1 ? { k: o.team.k, lb: o.team.lb, side: o.fx, a: (T - s.mt) / Fight.LAST.jump } : null, bend: o.bend, fx: F.mate?.id === o.id ? toFish(s.sx, me.sx, F.fx) : o.fx, pole: o.pole, reel: o.reel, lure: GEAR.bait.items[o.bait]?.lure ? GEAR.bait.items[o.bait] : null, name: o.name, look: o.look, col: AVATARS[o.av].c, fish: party ? null : o.fish, lb: o.lb, id: o.id, afloat: o.boat }); if (o.boat && o.boat !== RAFT && s.sx > -160 && s.sx < VW + 160) { if (!q.mate) hull(o.boat, s.sx, y, true); } }
  const st = F.st === 'fight' ? (F.run ? 'run' : 'hold') : F.st === 'lure' && !held ? 'slack' : F.walk ? 'walk' : F.st === 'idle' && saying(pid) === 3 ? 'yay' : F.st, wet = F.st === 'lure' || (F.st === 'bite' && luring());
  // where the power and tension bars go, over the water
  const w = VW < 700 ? 270 : 360, bx = (VW - w) / 2, low = n => Math.max(hz + 22, (n + App.safe.top) * q);          // low: under the buttons on the right, which end n down the page
  const by = Math.round(!tall ? hz + (VH > 700 ? 22 : -74) : F.st === 'fight' || F.st === 'bite' ? low(262) : Math.min(low(296), y - 192));      // upright phones have room over the water, wide screens over the trees
  // my gear goes over my title and name. They make room for the !!, a fish held up, and on small screens the bars. The hint goes under my feet when they need its place
  const gearAt = overName(P.av, P.name, y, lookNo()) - 5, bar = F.st === 'charge' || F.st === 'fight', low2 = by + (F.st === 'fight' ? 80 : bar ? 56 : 26), wordy = bar && Math.abs(me.sx - VW / 2) < w / 2 + 60, hit = gearAt - KIT - 4 < low2, plain = wordy && gearAt < low2;
  const kit = wordy && hit || st === 'bite' || st === 'yay' ? 0 : gearAt; if (kit) drawKit(me.sx, kit);
  drawGrand(me.sx, y); angler(P.av, me.sx, y, st, F.walk ? T : F.t, { dir: F.walk, high: F.snag?.tree, cast: out(), leap: F.st === 'fight' && F.mv === 'jump' ? { me: 1, k: F.fish.k, lb: F.fish.lb, side: F.fx, a: 1 - F.mvT / Fight.LAST.jump } : null, bend: F.st === 'fight' ? .3 + F.ten / 140 + (F.big ? .22 + Math.sin(T * 11) * .05 : 0) + (F.mv === 'dash' || F.mv === 'dive' ? .3 : 0) : F.snag ? .75 + Math.sin(T * 14) * .15 : 0, fx: F.snag ? F.snag.fx : wet ? F.lx : F.st === 'fight' ? F.help ? toFish(me.sx, seen.get(playing().find(o => o.id === F.help.id)?.peer)?.sx ?? me.sx, F.fx) : F.fx : 0, lure: F.snag ? F.snag.it.lure && F.snag.it : luring() ? eq('bait') : null, roll: F.roll, side: F.side, lean: F.st === 'fight' || F.st === 'lure' ? lean() : 0, pull: F.pull > 0, shadow: F.st === 'fight' && !pl.blind ? F.fish.lb : 0, pole: GEAR.pole.items.indexOf(eq('pole')), reel: GEAR.reel.items.indexOf(eq('reel')), name: P.name, look: lookNo(), col: '#fff3d6', fish: F.st === 'yay' ? lastFish?.k : null, id: pid, lb: lastFish?.lb, dip: F.dip > 0, splash: F.splash, kit, plain });
  if (me.boat) { hull(me.boat, Bank.BOATAT - cam, y, true); for (const x of near2.values()) if (x > -260 && x < VW + 260) hull(RAFT, x, y, true); }
  calm = bobAt ? [[...bobAt, 60]] : []; if (here && !me.boat && Season.id === 'fall') leaffall();
  drawWeather(lake.cam * .5); calm = []; drawGrand(me.sx, y, 1);
  if (lakeHint) { const under = hit && !bar && F.st !== 'bite', tiny = under && tall && innerHeight < 640; text(lakeHint, VW / 2, under ? y + (tiny ? 14 : 25) : by + 20, tiny ? 16 : 20) };
  if (F.st === 'charge') { boxy(bx, by, w, 24, '#061431'); g.fillStyle = '#ffd23e'; g.fillRect(bx, by, w * charge(), 24); text(`${coverAt(Math.max(.08, charge() * eq('pole').cast), 0) ? pl.blind ? 'It could snag there! ' : 'Fish hide there, but it could snag! ' : 'Let go to cast '}${Math.round(12 + Math.max(.08, charge() * eq('pole').cast) * 32)} ft`, VW / 2, by + 50, 20) }
  if (F.st === 'fight') {
    boxy(bx, by, w, 24, '#061431'); g.fillStyle = '#7a1020'; g.fillRect(bx + w * .8, by, w * .2, 24); g.fillStyle = F.ten > 80 ? '#ff3b30' : F.ten > 55 ? '#ffb02e' : '#4fd04a'; g.fillRect(bx, by, w * F.ten / 100, 24);
    const mv0 = F.mv, bad = F.run, way = F.side < 0 ? 'left' : 'right';
    if (F.rest > 0) { text(F.help ? 'Take a grip!' : `Waiting for a friend: ${Math.ceil(F.rest)}`, VW / 2, by + 50, 24, '#ffd23e'); text(F.help ? 'It moves when you both pull' : `${touch ? 'Tap' : 'Press'} Yank to go on alone`, VW / 2, by + 74, 18, '#bfe2ff') } else {
    const mv = F.mv, off = mv === 'jump' ? (F.say && T < F.say.t ? `Round ${F.round}! ` : 'Jumping! ') + 'Let go!' : mv === 'dash' ? `Let it run! Go ${way}` : mv === 'dive' ? luring() ? 'It\'s diving! Reel!' : 'It\'s diving! Yank!' : '';
    if (mv === 'jump') { if (leapAt) drawLeap(...leapAt, by + 28); text(off, VW / 2, by - 14, 26, '#ff8a80') } else if (off) text(off, VW / 2, by + 50, 26, mv === 'dive' ? '#ffd23e' : '#ff8a80'); else if (F.spent > 0 && F.ten <= 80 && !bad) text(luring() ? 'It\'s worn out! Reel fast!' : 'It\'s worn out! Yank fast!', VW / 2, by + 50, 26, '#a6f0a0');
    else text(F.ten > 80 ? (luring() ? 'Let go! It\'s about to snap!' : 'It\'s about to snap!') : bad ? `Go ${way}!` : F.side ? luring() ? 'Good! Keep reeling' : 'Good! Keep yanking' : luring() ? 'It\'s tired. Reel!' : 'It\'s tired. Yank!', VW / 2, by + 50, 24, F.ten > 80 || (bad && F.late > F.gear.react) ? '#ff8a80' : bad ? '#ffd23e' : '#a6f0a0');
    if (mv !== 'jump') text(Math.ceil(F.dist) + ' ft. ' + (F.shown ? FISH[F.fish.k].name : F.ratio > 1.25 ? 'Way too big for your gear!' : F.ratio > .95 ? 'A big one for your gear' : F.ratio > .6 ? 'A good fish' : 'A small one') + (!F.shown && F.gear.suited && F.ratio <= 1.25 ? '. Right gear for it' : ''), VW / 2, by + 74, 18, '#bfe2ff');
    if (bad && T % .3 < .2) { const ax = VW / 2 + F.side * (w / 2 + (VW < 700 ? 18 : -14)), ay = by + 43; g.beginPath(); g.moveTo(ax + F.side * 16, ay); g.lineTo(ax - F.side * 8, ay - 12); g.lineTo(ax - F.side * 8, ay + 12); g.closePath(); g.lineWidth = 8; g.strokeStyle = '#141224'; g.stroke(); g.fillStyle = '#ffd23e'; g.fill() }
    }
    if (mv0 === 'jump') ; else if (F.say && T < F.say.t) text(F.say.s, VW / 2, by - 14, 26, '#ffd23e'); else if (F.mate || F.help) text(F.help ? `Helping ${F.help.name}` : `${F.mate.name} is pulling with you`, VW / 2, by - 14, 18, '#a6f0a0');
  }
}

const INSIDE = { [Coco.ID]: Coco.room, [Market.ID]: Market.room }, atCoco = () => GV?.id === Coco.ID, atMarket = () => GV?.id === Market.ID, someones = () => !!GV && !INSIDE[GV.id];      // someones: in a garage, mine or a friend's
// ---------- garages, and the rooms to walk in ----------
// Coco's and the Market are rooms like a garage, and everyone who goes in is in the same one. rooms.js says how a room is seen and what stops you. A garage's things, what's for sale and how it's shared are in garage.js. Anyone's can be visited, whether they're playing or not
const recordOf = id => id === pid ? LB.me : LB.all[id] && Board.clean(LB.all[id], Date.now());
function garageOf(id) {
  if (INSIDE[id]) return { things: Garage.THINGS.map((_, i) => i === 3 && id === Coco.ID), wall: 0, floor: 0 };
  const r = recordOf(id), x = id === pid ? Object.fromEntries(Object.entries(shared()).map(([k, v]) => [k, { v }])) : r?.x || {}, n = k => r?.x[k]?.v || 0, slots = id === pid ? plaques() : n('wall');
  return { ...Garage.read(x), ...Aquarium.read(x), own: id === pid, av: id === pid ? P.av : riderOf(r?.av), name: id === pid ? P.name : r?.n || 'Player', cups: n('cups'), races: n('racew'), tricks: n('trick'), slots, fish: r ? wallFish(r.a.f, slots) : []};
}
const shared = () => ({ ...Garage.share(P, paintNo(), hatNo()), ...Aquarium.share(P) });
function shareGarage() { if (!P || !LB.me) return; const q = shared(); if (Object.entries(q).every(([k, v]) => (LB.me.x[k]?.v || 0) === v)) return; for (const k in q) LB.me.x[k] = { v: q[k] }; saveBoard() }
function enterGarage(id) { if (racing() || waiting()) return; leaveDarts(); leavePool(); closeSlots(); leaveBJ('', true); leaveTH('', true); leaveRL(); leaveCR(); if (scene === 'garage' && GV.id !== id) fade = 1; else if (scene !== 'garage') fade = .6; const room = INSIDE[id] || Garage.room; GV = { id, r: room, x: room.start[0], z: room.start[1], dir: 1, v: 0, go: 0, cam: null, push: 0, free: false, spot: null, d: garageOf(id), at: T, met: new Set() }; scene = 'garage'; hide(); stopInput(); tone(150, .5, .07, 'sawtooth', 0, 240); toast(id === Coco.ID ? 'Welcome to Coco\'s!' : id === Market.ID ? 'Welcome to the Market!' : id === pid ? 'Your garage' : `${GV.d.name}'s garage`, 2200); if (!someones()) return; if (id === pid && !dartBoard() && !boardTold) { boardTold = true; noBoard() } readOwner() }
function leaveGarage() { if (scene !== 'garage') return; leaveDarts(); leavePool(); closeSlots(); leaveBJ('', true); leaveTH('', true); leaveRL(); leaveCR(); leavePW('', true); GV = null; scene = 'ride'; held = false; fade = .6; tone(240, .4, .07, 'sawtooth', 0, 150); if (['decor', 'visit', 'tank', 'rack', 'home', 'profile', 'shelf', 'darts', 'pool', 'slots', 'bj', 'cards', 'poker', 'roulette', 'craps', 'paigow'].includes(panelKind)) hide(); cv.focus({ preventScroll: true }) }
const guests = () => playing().filter(o => o.scene === 'garage' && o.door === Garage.door(GV.id));
const called2 = new Map();                               // who I've been told about, visiting my garage while I'm somewhere else
function garageStep() {
  if (GV) { GV.d = garageOf(GV.id); if (Date.now() - (GV.read || 0) > 20000) readOwner(); for (const o of guests()) if (!GV.met.has(o.id)) { GV.met.add(o.id); if (T - GV.at > 1) { toast(`${o.name} came in.`); tone(620, .1) } } for (const id of GV.met) if (!guests().some(o => o.id === id)) GV.met.delete(id) }
  const mineNo = Garage.door(pid); for (const o of playing()) if (o.scene === 'garage' && o.door === mineNo && GV?.id !== pid && T > (called2.get(o.id) || 0)) { called2.set(o.id, T + 300); toast(`${o.name} is looking around your garage.`, 4000) }
}
// what the button does where I'm standing. The spots are in each room's table
const doors = () => atCoco() ? 'Coco\'s' : atMarket() ? 'the Market' : 'the garage', sells = t => () => { tab = t; trying = {}; tone(520); homeScreen() };
const USE = { out: () => leaveGarage(), tank: () => tankScreen(), rack: () => rackScreen(), darts: () => dartsMenu(), pool: () => poolMenu(), slots: () => openSlots(false), fishslots: () => openSlots(1), hoopslots: () => openSlots(2), bj: () => bjMenu(), th: () => thMenu(), roulette: () => rlMenu(), craps: () => crMenu(), pai: () => pwMenu(), gus: sells('sell'), bait: sells('live'), june: sells('extra'), coach: sells('tops'), boats: sells('boat'), board: sells('board'), medals: sells('medals'),
  wins: () => { const r = recordOf(GV.id); if (r) profileScreen(r, hide, 'Back to the garage') }, finds: () => { tone(520); show('shelf', el('div', { cls: 'win' }, el('h2', {}, 'Hidden finds'), ...findRows(), el('div', { cls: 'rowb' }, el('button', { cls: 'alt', on: hide }, 'Back to the garage')))) } };
const useSpot = () => GV.spot && USE[GV.spot.id]();
function garagePrompt() {
  if (bjOn()) return bjPrompt(); if (thOn()) return thPrompt(); if (rlOn()) return rlPrompt(); if (crOn()) return crPrompt(); if (pwOn()) return pwPrompt(); if (slotsOn()) return slotPrompt(); if (poolOn()) return poolPrompt(); if (dartsOn()) return dartsPrompt();
  const on = !panelKind, s = GV.spot, own = GV.id === pid; padShow(on); $('b1').hidden = !s; if (s) padSet('b1', s.b, 0, s.pic, ''); padSet('b2', 'Decorate', 0, 'brush', ''); $('b2').hidden = !own; padSet('b3', 'Run', 5, 'fast', HC.tb ? 'on' : ''); padSet('b4', 'Visit', 0, 'door', ''); $('b4').hidden = !someones(); $('bbs').className = someones() ? 'duo' : '';
  setText($('bBack'), 'Leave ' + doors()); $('bBack').hidden = !on; $('bBox').hidden = true; setText($('hint'), on && s?.say || '');
}
// a pole or reel on the garage's rack, its foot at x,y. L: a pole's length or a reel's width. out: it's in use, so just its shadow
const hung = (id, w, h, out) => made[`${id}${out ? '-' : '+'}${Math.round(w)}`] ??= sheet(Math.ceil(w), Math.ceil(h), x => { x.imageSmoothingQuality = 'high'; if (id in SEAT || RODINK[id]) { x.translate(0, h); x.rotate(-Math.PI / 2); x.drawImage(IMG.gear, ...GEARART[id], 0, 0, h, w) } else x.drawImage(IMG.gear, ...GEARART[id], 0, 0, w, h); if (out) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#1412244d'; x.fillRect(0, 0, w, h) } });
const roomArt = { im: IMG, hat: i => tackle(HATS[i].id), find: i => tackle(Finds.KINDS[i].id), gear: (q, kind, i, x, y, L, out) => { const id = GEAR[kind].items[i].id, [, , w, h] = GEARART[id], k = kind === 'pole' ? L / w : Math.min(L / w, L * 1.1 / h), W = kind === 'pole' ? h * k * 1.45 : w * k, H = kind === 'pole' ? L : h * k, m = hung(id, W, H, out); q.drawImage(m, Math.round(x - (kind === 'pole' ? W * .42 : W / 2)), Math.round(y - H), W, H) },
  fish: (q, k, x, y, w, h, back) => { const f = FISHART[k], a = f || THG[k], s = Math.min(w / a[2], h / a[3]); q.save(); q.translate(x, y); if (back) q.scale(-1, 1); q.imageSmoothingEnabled = true; q.imageSmoothingQuality = 'high'; q.drawImage(f ? IMG.fish : IMG.things, ...a, -a[2] * s / 2, -a[3] * s / 2, a[2] * s, a[3] * s); q.restore() } };
for (const a of [Garage.art, Coco.art, Market.art]) Object.assign(a, roomArt);
// walking: the stick or the arrow keys, any way at all. Pushing up at the door goes out, once I've let go since coming in
function walkRoom(dt) {
  const { r, d } = GV; let x = joy.x, y = joy.y; if (!x && !y) { x = keys.has('r') - keys.has('l'); y = keys.has('d') - keys.has('u'); if (x && y) { x *= .71; y *= .71 } } if (panelKind || Math.hypot(x, y) < .15) x = y = 0;
  const solid = Rooms.solids(r, d, Season.lights), fast = HC.tb ? 165 : 100; [GV.x, GV.z] = Rooms.step(r, solid, GV.x, GV.z, x * fast * dt, y * fast * dt); GV.go = x || y ? 1 : 0; if (GV.go) { GV.v = Rooms.turn(x, y, GV.v); if (Math.abs(x) > .2) GV.dir = Math.sign(x) }
  GV.spot = Rooms.near(r, d, GV.x, GV.z); if (y >= 0) GV.free = true; GV.push = GV.free && y < -.4 && Rooms.atDoor(r, GV.x, GV.z) ? GV.push + dt : 0; if (GV.push > .2) leaveGarage();
}
function drawGarage(dt) {
  if (BJ.t) { drawBJ(dt); if (BJ.t) return } if (TH.t) { drawTH(dt); if (TH.t) return } if (RL.on) { drawRL(dt); if (RL.on) return } if (CR.on) { drawCR(dt); if (CR.on) return } if (PW.t) { drawPW(dt); if (PW.t) return } if (SL.on) return drawSlots(dt); if (PG.g) { drawPool(dt); if (PG.g) return } if (DG.m) { drawDarts(dt); if (DG.m) return }
  walkRoom(dt); if (!GV) return; const { r, d } = GV, k = VH / innerHeight, tall = padRoom() > 100, Z = tall ? 2.3 : innerHeight < 480 ? 2.2 : 1.9, w = Rooms.wide(r, Z), h = Rooms.high(r, Z), p = Rooms.at(r, Z, GV.x, 0, GV.z), s = Math.min(cv.width / VW, Math.sqrt(8e6 / (w * h)));
  // the view follows me, and goes on past the room's ends so the stick and the buttons never cover me
  const past = tall ? 0 : Math.min(190 * Z, 260 * k), low = VH - ((tall ? padRoom() : 30) + App.safe.bottom) * k, high = (App.safe.top + 64) * k, X = w + past * 2 <= VW ? (VW - w) / 2 : clamp(VW / 2 - p.x, VW - w - past, past), Y = h <= low - high ? (low + high - h) / 2 : clamp(high + (low - high) * .62 - p.y, low - h, high);
  if (!GV.cam) GV.cam = [X, Y]; else { const q = Math.min(1, dt * 7); GV.cam = [lerp(GV.cam[0], X, q), lerp(GV.cam[1], Y, q)] } const [cx, cy] = GV.cam.map(Math.round), at = (x, h, z) => { const q = Rooms.at(r, Z, x, h, z); return [cx + q.x, cy + q.y, q.k] };
  { const [x, y, k] = at(0, 0, 0); GV.at0 = [x, y, k] } const names = [], more = [[GV.z, () => walker(P.av, ...at(GV.x, 0, GV.z), GV, { name: P.name, look: lookNo(), col: '#fff3d6', id: pid }, names)]], solid = Rooms.solids(r, d, Season.lights);
  for (const o of guests()) {
    const q = smooth(o, dt); if (!o.rz) { q.in ??= Rooms.clear(r, solid, o.wx, 60) } else q.in = null; const [x, z] = q.in || [o.wx, o.rz]; if (q.gz == null || q.room !== GV || Math.hypot(q.gx - x, q.gz - z) > 200) { q.gx = x; q.gz = z; q.room = GV } else { const e = Math.min(1, dt * 7); q.gx = lerp(q.gx, x, e); q.gz = lerp(q.gz, z, e) }
    more.push([q.gz + .5, () => o.bj.ph || o.th.ph || o.pw.ph ? atCards(o, ...at(q.gx, 0, q.gz), q.gx > (o.th.ph ? Coco.POKER : o.pw.ph ? Coco.PAI : Coco.CARDS), names) : walker(o.av, ...at(q.gx, 0, q.gz), { go: o.st === 'walk', dir: o.fx < 0 ? -1 : 1, v: o.rv }, { name: o.name, look: o.look, col: AVATARS[o.av].c, id: o.id }, names)]);
  }
  if (Season.lights && r.tree) more.push([r.tree[1], () => { const [x, y, k] = at(r.tree[0], 0, r.tree[1]); xmas(x, y, k * .7) }]);
  g.fillStyle = '#0d0b1a'; g.fillRect(0, 0, VW, VH); Rooms.draw({ q: g, r, d, X: cx, Y: cy, Z, T, s, more, me: GV });
  if (Season.lights || atCoco()) for (let i = 0, n = Math.round(r.W / 85); i < n; i++) { const [a, y] = at(i * r.W / n, 128, 0), [b] = at((i + 1) * r.W / n, 128, 0); if (b > -20 && a < VW + 20) wire(a, y - 6, b, y - 6, 6, 26, 9) }
  for (const f of names) f();
}
// someone on foot in a room. m: { go, dir, v }, how they move and which way they're turned. Names are kept for last, so nothing stands in front of them
function walker(av, x, y, k, m, o, names) {
  k *= Rooms.RIDER; const s = k / 3, party = !m.go && saying(o.id) === 3, v = m.v || 0; g.fillStyle = '#14122455'; g.beginPath(); g.ellipse(x, y - 1, 12 * k, 3.4 * k, 0, 0, 7); g.fill();
  spr(g, av, m.go ? `run${v}${Math.floor(T * (o.id === pid && HC.tb ? 12 : 8)) % 4}` : party ? 'cheer0' : (v > 2 ? 'wait' : 'idle') + [1, 2, 3, 4, 5, 6, 5, 4, 3, 2][Math.floor(T * 3.5) % 10], x, y, { flip: m.dir < 0, look: o.look, k: s });
  const up = nameUp(av, o.look) * s + 4; names.push(() => { nameplate(av, o.name, x, y, o.col, o.look, up); bubble(o.id, x, overName(av, o.name, y, o.look, up)) });
}
// use a pole or reel from my own rack: tap where it hangs, or pick it from the list
function takeIt(kind, i) { const it = GEAR[kind].items[i]; P.equip[kind] = it.id; GV.d = garageOf(pid); save(); tone(660); App.buzz(15); toast(`You're using the ${it.name} now.`) }
function takeDown(e) {
  if (!GV || GV.id !== pid || !GV.at0) return; const r = cv.getBoundingClientRect(), [X, Y, z] = GV.at0, x = ((e.clientX - r.left) * VW / r.width - X) / z, y = ((e.clientY - r.top) * VH / r.height - Y) / z + Garage.WALL, s = Garage.hangs(GV.d, x, y); if (!s) return;
  takeIt(s.kind, s.i);
}
function rackScreen() {
  const rows = kind => GEAR[kind].items.map((it, i) => [it, i]).filter(([it]) => has(it.id)).sort((a, b) => a[0].lvl - b[0].lvl).map(([it, i]) => el('div', { cls: 'it' + (kind === 'pole' ? ' pole' : '') }, icon(kind, it), el('div', {}, el('b', {}, it.name), it.spec && el('p', { cls: 'soft' }, it.spec)), P.equip[kind] === it.id ? el('span', { cls: 'on' }, 'Using') : el('button', { cls: 'alt', on: () => { takeIt(kind, i); rackScreen() } }, 'Use')));
  if (!panelKind) tone(520); show('rack', el('div', { cls: 'win' }, el('h2', {}, 'Your poles and reels'), el('div', { cls: 'items' }, el('h3', {}, 'Poles'), ...rows('pole'), el('h3', {}, 'Reels'), ...rows('reel')), el('div', { cls: 'rowb' }, el('button', { cls: 'alt', on: hide }, 'Back to the garage'))));
}
// a decoration's picture for its row in the list
const decoPic = k => { const c = el('canvas', { width: 152, height: 112, cls: 'deco' }), [x, y, w, h] = DECORART[k], s = Math.min(152 / w, 112 / h), q = c.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(IMG.decor, x, y, w, h, (152 - w * s) / 2, (112 - h * s) / 2, w * s, h * s); return c };
let dtab = 'gd', peek = null;                            // the open part of the Decorate page, and what's being looked at before buying
function decorScreen(part) {
  if (part) { dtab = part; peek = null } const m = Garage.mine(P), lists = { gd: Garage.THINGS, gw: Garage.WALLS, gf: Garage.FLOORS }, d = garageOf(pid), c = el('canvas', { width: 720, height: 330, cls: 'mirror room' }), set = (w, f, off) => { P.equip.gar = Garage.keep(w, f, off); peek = null; save(); GV.d = garageOf(pid); decorScreen() };
  const spots = [[640, 65, 105], [240, 80, 0], [240, 20, 205], [241, 65, 0], [241, 60, 22], [640, 65, 220], [240, 30, 192], [242, 80, 0], [600, 40, 300], [600, 50, 22]], at = peek != null && dtab === 'gd' ? spots[peek] : [240, 45, 20]; if      // where to look for each of the THINGS
    (peek != null) { if (dtab === 'gd') d.things[peek] = true; else d[dtab === 'gw' ? 'wall' : 'floor'] = peek }
  Rooms.still({ q: c.getContext('2d'), r: Garage.room, d, at, k: 2, T });
  const rows = lists[dtab].map((it, i) => { const id = dtab + i, own = !it.cost || has(id), out = dtab === 'gd' ? Garage.bits(m.off, i, 1) : 0, on = own && (dtab === 'gd' ? !out : (dtab === 'gw' ? m.wall : m.floor) === i), flip = m.off + (out ? -1 : 1) * 2 ** i;
    const buy = () => { if (P.coins < it.cost || has(id)) return; P.coins -= it.cost; P.owned.push(id); tune([523, 784, 1047]); hud(); set(dtab === 'gw' ? i : m.wall, dtab === 'gf' ? i : m.floor, m.off) }, use = () => dtab === 'gd' ? set(m.wall, m.floor, flip) : set(dtab === 'gw' ? i : m.wall, dtab === 'gf' ? i : m.floor, m.off);
    const sw = it.c && el('canvas', { width: 104, height: 80, cls: 'sw' }); if (sw) { const [X, Y, w, h, wide] = ROOMART[dtab === 'gw' ? 'w' : 'f'][i], k = w / wide, H = Math.min(h, 40 * k); sw.getContext('2d').drawImage(IMG.room, X, Y, H * 1.3, H, 0, 0, 104, 80) }
    return el('div', { cls: 'it goal' + (peek === i ? ' try' : '') }, el('div', {}, it.pic && decoPic(it.pic), el('b', {}, it.c && sw, it.n), it.about && el('p', { cls: 'soft' }, it.about)), el('div', { cls: 'rowb duo' }, !on && peek !== i && el('button', { cls: 'alt', on: () => { peek = i; tone(520); decorScreen() } }, 'Look'), on ? dtab === 'gd' ? el('button', { cls: 'alt', on: use }, 'Put away') : el('span', { cls: 'on' }, 'Using') : own ? el('button', { on: use }, dtab === 'gd' ? 'Put out' : 'Use') : el('button', { disabled: P.coins < it.cost, on: buy }, it.cost + ' coins'))) });
  show('decor', el('div', { cls: 'win' }, el('div', { cls: 'rowb' }, el('h2', { cls: 'grow' }, 'Decorate'), el('span', { cls: 'money' }, P.coins + ' coins')), c, el('div', { cls: 'tabs', role: 'tablist' }, el('div', { cls: 'trow', role: 'presentation' }, ...[['gd', 'Things'], ['gw', 'Walls'], ['gf', 'Floors']].map(([k, n]) => el('button', { role: 'tab', 'aria-selected': k === dtab, on: () => { tone(520); decorScreen(k) } }, n)))),
    el('p', { cls: 'soft' }, 'Friends see all of this when they visit. Trophies, bikes, hats, and the poles and reels you aren\'t using show up by themselves. Walk up to the rack, or tap a pole or reel on it, to use another one. Get more room for fish on the wall from June at the Market, under Show off.'), el('div', { cls: 'items' }, ...rows), el('div', { cls: 'rowb' }, el('button', { cls: 'alt', on: () => { peek = null; hide() } }, 'Back to the garage'))));
}
// the aquarium's window: what's swimming, what's in the bucket that could, and a bigger tank. Visitors only look
const tankRoom = () => Aquarium.TANKS[Aquarium.tankNo(P)].holds - Aquarium.mine(P).length;
function tankIn(i) { const f = P.bucket[i]; if (!f || tankRoom() <= 0) return false; P.bucket = P.bucket.filter((_, j) => j !== i); Aquarium.keep(P, [...Aquarium.mine(P), { k: f.k, lb: f.lb }]); tone(420, .25, .07, 'sine', 0, 700); save(); shareGarage(); hud(); return true }
function tankOut(i) { const l = Aquarium.mine(P), f = l[i]; if (!f || P.bucket.length >= cap()) return; P.bucket.push({ k: f.k, lb: f.lb }); Aquarium.keep(P, l.filter((_, j) => j !== i)); tone(620, .2, .07, 'sine', 0, 320); save(); shareGarage(); hud(); tankScreen() }
function tankScreen() {
  const own = GV.id === pid, d = GV.d = garageOf(GV.id), t = Aquarium.TANKS[d.tank], next = Aquarium.TANKS[d.tank + 1], full = P.bucket.length >= cap(), row = (f, b) => el('div', { cls: 'it slim' }, icon('fish', f.k), el('div', {}, el('b', {}, FISH[f.k].name), el('p', { cls: 'soft' }, `${inches(f.k, f.lb)} in, ${f.lb.toFixed(2)} lb`)), b);
  tone(520); show('tank', el('div', { cls: 'win' }, el('div', { cls: 'rowb' }, el('h2', { cls: 'grow' }, own ? 'Your aquarium' : `${d.name}'s aquarium`), own && el('span', { cls: 'money' }, P.coins + ' coins')), el('p', { cls: 'soft' }, `${t.name}: ${d.swim.length} of ${t.holds} fish.${own ? ' Friends see them when they visit your garage.' : ''}`),
    el('div', { cls: 'items' }, ...d.swim.map((f, i) => row(f, own && el('button', { cls: 'alt', disabled: full, on: () => tankOut(i) }, full ? 'Bucket\'s full' : 'Take out'))), !d.swim.length && el('p', {}, own ? P.bucket.length ? 'Nobody\'s swimming yet. Put in a fish from your bucket.' : 'Nobody\'s swimming yet. Catch a fish, then choose "Keep it for my aquarium", or bring your bucket here.' : 'Nobody\'s swimming yet.'),
      own && P.bucket.length > 0 && el('h3', {}, 'In your bucket'), ...(own ? P.bucket.map((f, i) => row(f, el('button', { disabled: tankRoom() <= 0, on: () => { if (tankIn(i)) tankScreen() } }, tankRoom() > 0 ? 'Put in' : 'Tank\'s full'))) : []),
      own && next && el('h3', {}, 'A bigger tank'), own && next && el('div', { cls: 'it goal' }, el('div', {}, el('b', {}, `${next.name}, for ${next.holds} fish`), el('p', { cls: 'soft' }, next.about)), el('button', { disabled: P.coins < next.cost, on: () => { if (P.coins < next.cost || has(next.id)) return; P.coins -= next.cost; P.owned.push(next.id); tune([523, 784, 1047]); toast(next.name + ' is yours!'); save(); shareGarage(); hud(); tankScreen() } }, next.cost + ' coins'))),
    el('div', { cls: 'rowb' }, el('button', { cls: 'alt', on: hide }, 'Back to the garage'))));
}
function visitScreen() {
  const fill = () => { if (panelKind !== 'visit') return; const ids = Object.keys(LB.all).filter(id => id !== pid).sort((a, b) => LB.all[b].up - LB.all[a].up).slice(0, 30), out = playing(); list.replaceChildren(...(GV.id !== pid ? [el('button', { on: () => enterGarage(pid) }, 'Go back to mine')] : []), ...ids.map(id => { const r = LB.all[id], here = GV.id === id, on = out.some(o => o.id === id); return el('button', { cls: 'pl', disabled: here, on: () => enterGarage(id) }, face(r), el('span', {}, r.n, el('small', {}, here ? 'You\'re here' : on ? 'Playing now' : Stars.say(r.lv)))) }), ...(ids.length ? [] : [el('p', {}, LB.at ? 'Nobody else has a garage yet. Invite a friend from the menu.' : 'Loading…')])) };
  tone(520); const list = el('div', { cls: 'list' }); show('visit', el('div', { cls: 'win' }, el('h2', {}, 'Visit a garage'), el('p', { cls: 'soft' }, 'Look around anyone\'s garage, even when they\'re not playing. Only the owner can change things.'), list, el('div', { cls: 'rowb' }, el('button', { cls: 'alt', on: hide }, 'Back')))); fill(); if (Date.now() - LB.at > 10000) readBoard().then(fill);
}

// ---------- darts ----------
// The board, the rules and the computer players are in darts.js. The game is played in the garage where it was started. Whoever starts it
// runs it: they keep the score, throw for the computer players, and share it all. A friend shares only where they aim and their own dart
const DG = { m: null, lob: null, i: 0, who: [], line: [], host: true, room: 0, boss: null, no: 0, kind: 0, size: 2, level: 0, aim: { x: 0, y: 0 }, eye: { x: 0, y: 0 }, t: 0, clock: 0, cpu: null, fly: [], out: { n: 0, x: 0, y: 0 }, say: null, told: new Set(), stale: new Map(), end: 0, stop: null };
const DARTC = ['#ff7a75', '#6fb8ff', '#7be065', '#ffd23e'], dartsOn = () => scene === 'garage' && !!DG.m, myThrow = () => dartsOn() && !DG.m.over && !DG.m.wait && DG.m.turn === DG.i, dartsLive = () => DG.who.some(w => w && !w.cpu), dName = i => i === DG.i ? 'You' : DG.who[i]?.name || 'Player';
const dartSay = (s, c = '#fff3d6', d = 1.5, sub = '') => { DG.say = { s, c, sub, t: T + d, up: DG.eye.y > 0 } }, openGame = o => o.scene === 'garage' && (o.dt.ph === 1 || o.dt.ph === 3) && o.dt.room === o.joined;
// whose garage a friend is in, from its door number
const garageAt = o => [pid, o.id, ...Object.keys(INSIDE), ...Object.keys(LB.all)].find(id => Garage.door(id) === o.door) ?? o.id;
// a game can only be started where a dart board hangs on the wall. Friends who are asked can join, whatever they own
const dartBoard = () => !!GV?.d.things[3], noBoard = () => toast(has('gd3') ? 'Your dart board is put away. Put it out under Decorate to play darts.' : 'Want to play darts here? Get the dart board under Decorate.', 5000);
let boardTold = false;
function dartsMenu() {
  if (panelKind && panelKind !== 'darts' || scene !== 'garage') return; if (!dartBoard() && !DG.m && !DG.lob) { if (panelKind === 'darts') hide(); if (GV.id === pid) noBoard(); return } if (DG.lob) { DG.lob.key = ''; return dartsLobby() } if (PG.lob) clearPool(); tone(520); const open = playing().filter(o => openGame(o) && o.id !== DG.boss?.id);
  show('darts', el('div', { cls: 'win' }, el('h2', {}, 'Darts'), DG.m && el('p', {}, 'Picking a new game ends this one.'),
    open.length > 0 && el('div', { cls: 'rowb' }, ...open.map(o => el('button', { cls: 'grow', disabled: packedGame(o.dt.line, o.dt.size), on: () => joinDarts(o) }, `${packedGame(o.dt.line, o.dt.size) ? 'Full:' : 'Join'} ${o.name}'s game of ${Darts.KINDS[o.dt.kind].n}`))),
    el('h3', {}, 'Start a game'), el('div', { cls: 'rowb', id: 'rooms' }, ...Darts.KINDS.map((k, i) => el('button', { cls: 'alt grow', on: () => openDarts(i) }, k.n))), el('p', { cls: 'soft' }, 'For two to four players. Friends can join from anywhere in the neighborhood, and the computer plays any empty spots.'),
    el('h3', {}, 'How to throw'), el('p', { cls: 'soft' }, DARTHOW()), el('p', { cls: 'soft' }, '301 and 501: ' + DARTRULES[0]), el('p', { cls: 'soft' }, 'Cricket 200: ' + DARTRULES[2]),
    el('div', { cls: 'rowb' }, el('button', { on: hide }, DG.m ? 'Keep playing' : 'Back to ' + roomName()), DG.m && el('button', { cls: 'alt', on: () => { hide(); leaveDarts() } }, 'Leave darts'))));
}
const DARTHOW = () => `Move the ring with the ${touch ? 'round stick' : 'arrow keys'}. Your hand sways a little. ${touch ? 'Tap Throw' : 'Press Space'} when the needle on the dial is in the green. Dead center goes right where you aim. To the left lands low, and to the right lands high.`;
const DARTRULES = (a => [a, a, 'Hit 15, 16, 17, 18, 19, 20 and the bull three times each to close them. The outer thin ring counts as two hits, the inner one as three, and the middle of the bull as two. Once you\'ve closed a number, more hits on it are points, until everyone has closed it. Nobody can score more points while they\'re 200 or more ahead. Close everything with the most points to win.'])('Three darts a turn. Everything you hit comes off your score, right from the first dart. The outer thin ring counts double and the inner one triple. Land on exactly zero to win, with any dart. Go below zero and that\'s a bust: the turn doesn\'t count.');
function clearDarts() { DG.m = null; DG.lob = null; DG.boss = null; DG.who = []; DG.line = []; DG.room = 0; DG.fly = []; DG.end = 0; DG.cpu = null; DG.say = null; DG.out = { n: 0, x: 0, y: 0 }; DG.host = true }
function leaveDarts(why) { if (!DG.m && !DG.lob) return; const on = !!DG.m; clearDarts(); if (panelKind === 'darts') hide(); if (why || on) toast(why || 'You left the game of darts.', 4000) }
function openDarts(kind) { if (!dartBoard()) return dartsMenu(); clearDarts(); DG.kind = kind; DG.no = 1 + Math.floor(Math.random() * 1e6); DG.lob = { host: true, kind, size: DG.size, line: [joined, 0, 0, 0] }; dartsLobby() }
function joinDarts(o, again) {
  if (scene !== 'garage' || Garage.door(GV.id) !== o.door) { if (scene !== 'ride' && scene !== 'garage' || racing() || waiting()) return; enterGarage(garageAt(o)) }
  const kind = o.dt.kind; clearDarts(); DG.kind = kind; DG.lob = { id: o.id, name: o.name, j: o.joined, kind, size: o.dt.size, line: o.dt.line, spot: 0, at: T, came: T, again }; dartsLobby();
}
// the one running it gives each friend a place: the one they tapped if it's empty, or else the first empty one. Returns whether anything changed
function dartSeats(line, size) {
  const was = line.join(), asks = playing().filter(o => o.scene === 'garage' && (o.dt.ph === 2 || o.dt.ph === 4) && o.dt.room === joined && DG.stale.get(o.joined) !== o.dt.beat); line.forEach((j, i) => { if (j && j !== joined && !asks.some(o => o.joined === j)) line[i] = 0 });
  for (const o of asks) { const at = line.indexOf(o.joined), want = o.dt.seat - 1; let to = at; if (!DG.m && want >= 0 && want < size && !line[want]) to = want; else if (at < 0 || at >= size) to = [0, 1, 2, 3].find(i => i < size && !line[i]); if (to != null && to !== at) { if (at >= 0) line[at] = 0; line[to] = o.joined } }
  return line.join() !== was;
}
function dartsLobby() {
  const l = DG.lob, os = playing(), name = j => j === joined ? 'You' : os.find(o => o.joined === j)?.name || 'Player', key = JSON.stringify([l.line.map(j => j && name(j)), l.size, l.on, DG.level]); if (l.key === key && panelKind === 'darts' && panel.dataset.lob === '1') return; l.key = key;
  const go = i => { if (l.host) { l.line[l.line.indexOf(joined)] = 0; l.line[i] = joined } else { l.spot = i + 1; l.at = T } l.key = ''; dartsLobby() };
  const place = i => { const j = l.line[i]; return el('button', { cls: 'grow' + (j === joined ? '' : ' alt'), 'data-spot': i, disabled: !!j || !l.host && !l.on, on: () => go(i) }, `${i + 1}. ${j ? name(j) : 'Computer'}`) };
  show('darts', el('div', { cls: 'win' }, el('h2', {}, Darts.KINDS[l.kind].n), el('p', {}, l.host ? 'Friends who are playing get an invite. The computer plays any empty spots.' : l.on ? `Waiting for ${l.name} to start the game.` : `Waiting for ${l.name} to pick Play again.`),
    l.host && el('h3', {}, 'How many players?'), l.host && el('div', { cls: 'rowb' }, ...[2, 3, 4].map(n => el('button', { cls: (n === l.size ? '' : 'alt ') + 'grow', 'data-size': n, disabled: l.line.filter(Boolean).length > n, on: () => { l.line.forEach((j, i) => { if (j && i >= n) { l.line[i] = 0; l.line[l.line.indexOf(0)] = j } }); DG.size = l.size = n; dartsLobby() } }, n))),
    (l.host || l.on) && el('div', { cls: 'duo' }, ...[0, 1].map(t => el('div', {}, place(t), t + 2 < l.size && place(t + 2)))), (l.host || l.on) && el('p', { cls: 'soft' }, 'Player 1 throws first. Tap a computer spot to move there.'),
    l.host && el('h3', {}, 'How good is the computer?'), l.host && el('div', { cls: 'rowb' }, ...Darts.LEVELS.map((q, i) => el('button', { cls: (i === DG.level ? '' : 'alt ') + 'grow', on: () => { DG.level = i; dartsLobby() } }, q.n))),
    el('div', { cls: 'rowb' }, l.host && el('button', { cls: 'grow', on: () => playDarts(l) }, 'Start the game'), el('button', { cls: 'alt', on: () => { DG.lob = null; l.host ? dartsMenu() : hide() } }, l.host ? 'Cancel' : 'Never mind')), el('p', { cls: 'soft' }, DARTRULES[l.kind]), el('p', { cls: 'soft' }, DARTHOW())));
  panel.dataset.lob = '1';
}
// o: the player running it, or nobody if that's me
function playDarts(l, o) {
  const line = [...l.line.slice(0, l.size), 0, 0, 0].slice(0, 4), no = o ? o.dt.no : 1 + Math.floor(Math.random() * 1e6); clearDarts(); DG.kind = l.kind; DG.no = no; DG.host = !o; DG.room = o ? o.joined : joined; DG.boss = o ? { id: o.id, name: o.name } : null; DG.i = line.indexOf(joined); if (o) DG.level = o.dt.level;
  DG.m = Darts.start(l.kind, l.size); dartLine(line, true); Object.assign(DG.aim, Darts.spot(20, 3)); DG.eye = { ...DG.aim }; DG.t = Math.random() * 9; DG.clock = 0; DG.stale.clear(); if (panelKind) hide(); $('toasts').replaceChildren(); dartSay(Darts.KINDS[l.kind].n, '#ffd23e', 2, DG.i ? `${dName(0)} throws first` : 'You throw first'); tune([523, 659, 784, 1047]);
}
// who is in each place now. If someone leaves, the computer takes over, and a friend can take a computer's place
function dartLine(line, fresh) {
  const os = playing(), old = DG.who, n = DG.m.score.length; DG.line = [...line]; const people = line.slice(0, n).map((j, i) => i === DG.i || !j ? null : old[i]?.j === j && old[i].id ? old[i] : (o => o ? { id: o.id, name: o.name, av: o.av, j, lost: 0 } : { name: 'Player', av: 'jagger', j, lost: 0 })(os.find(o => o.joined === j)));
  const free = cpus([P.av, ...people.map(w => w?.av)]); DG.who = people.map((w, i) => w || i === DG.i ? w : (a => ({ cpu: true, av: a, name: AVATARS[a].name }))(free.shift() || CPUS[i])); DG.cpu = null;
  if (!fresh) DG.who.forEach((w, i) => { if (!w || !old[i] || w.j === old[i].j) return; if (w.cpu) toast(`${old[i].name} left. ${w.name} is a computer player.`, 4000); else if (w.id) { toast(`${w.name} is in the game!`, 3000); tune([659, 784]) } });
}
// runs in every scene: invites, the list of who's in, and friends coming and going
function dartInvites() {
  const os = playing(), l = DG.lob;
  if (DG.m && DG.host) { if (!DG.m.over && dartSeats(DG.line, DG.m.score.length)) dartLine(DG.line) }
  else if (l?.host) { dartSeats(l.line, l.size); if (panelKind === 'darts' && panel.dataset.lob === '1') dartsLobby() }
  else if (l) {
    const o = os.find(o => o.id === l.id), on = !!o && openGame(o) && !(l.again && o.dt.ph === 3); if (!o || !on && !l.again) return leaveDarts(l.name + ' closed the game.');
    l.on = on; if (on) { l.again = false; l.kind = o.dt.kind; l.size = o.dt.size; l.line = o.dt.line; if (packedGame(l.line, l.size) && T > l.came + 1.5) return leaveDarts(l.name + '\'s game is full.'); const at = l.line.indexOf(joined); if (l.spot && (at === l.spot - 1 || T > l.at + 1.5)) l.spot = 0; if (o.dt.ph === 3 && at >= 0) return playDarts(l, o) } if (panelKind === 'darts' && panel.dataset.lob === '1') dartsLobby();
  }
  for (const o of os) {
    if (!openGame(o) || o.dt.ph !== 1 || packedGame(o.dt.line, o.dt.size) || DG.m || DG.lob) continue; const key = o.id + 'd' + o.dt.no, far = key + 'far', what = 'a game of ' + Darts.KINDS[o.dt.kind].n; if (DG.told.has(key)) continue;
    const free = !PG.g && !PG.lob && !SL.on && !BJ.t && !TH.t && !RL.on && !CR.on && !PW.t && (scene === 'garage' || scene === 'ride' && !racing() && !waiting() && !me.boat) && !panelKind; if (!free) { if (!DG.told.has(far)) { DG.told.add(far); toast(`${o.name} is starting ${what} ${o.door === Garage.door(Coco.ID) ? 'at Coco\'s' : 'in the garage'}.`, 6000); tune([659, 784]) } continue }
    DG.told.add(key); tune([659, 784, 988]);
    show('darts', el('div', { cls: 'win' }, el('h2', {}, `${o.name} is starting darts!`), el('p', {}, `${Darts.KINDS[o.dt.kind].n}: ${Darts.KINDS[o.dt.kind].about}${scene === 'ride' ? ' Joining takes you straight there.' : ''}`), el('div', { cls: 'rowb' }, el('button', { on: () => { const q = playing().find(q => q.id === o.id); hide(); q && openGame(q) ? joinDarts(q) : toast(o.name + ' closed the game.') } }, 'Join'), el('button', { cls: 'alt', on: hide }, 'Not now'))));
  }
}
function dartsOut() {
  if (scene !== 'garage') return {}; const m = DG.m, l = DG.lob; if (!m && !l) return { d0: 0 };
  const line = DG.host && m ? DG.line : l?.host ? l.line : [0, 0, 0, 0], ph = m ? DG.host ? 3 : 4 : l.host ? 1 : 2; if (m && (m.turn === DG.i || DG.host && DG.who[m.turn]?.cpu) || !DG.shown) DG.shown = { x: DG.eye.x, y: DG.eye.y }; const a = DG.shown;      // only whoever throws has an aim the others look at
  return { d0: ph + 10 * (m ? DG.kind : l.kind) + 100 * (m ? m.score.length : l.size) + 1000 * DG.level, d1: m ? DG.room : l.host ? joined : l.j, d2: line[0], d3: line[1], d4: line[2], d5: line[3], d6: DG.no, di: Math.floor(T) % 100, ...(m ? { df: Darts.put(Math.round(a.x), Math.round(a.y)), dg: DG.out.n, dh: Darts.put(DG.out.x, DG.out.y), ...(DG.host ? Darts.pack(m) : {}) } : { dj: l.spot || 0 }) };
}
// a dart is on its way: what everyone sees and hears
function dartFlies(d) { DG.fly.push({ d, t: 0 }); tone(420, .12, .05, 'sine', 0, 200) }
function dartLands(x, y, e) {
  const m = DG.m, i = e ? e.i : m.turn, s = Darts.at(x, y), c = DARTC[i], big = s.by === 3 || s.n === 25, scored = !Darts.cricket(m) || Darts.NUMS.includes(s.n); dartFlies(m.darts.at(-1)); DG.note = { at: T + .2, f: () => {
    if (!DG.m) return; if (m.bust) { dartSay('Bust!', '#ffa24d', 1.6, `Back to ${m.score[i]}`); return tune([220, 175, 131], .12, 'sawtooth') }
    const sum = m.darts.reduce((a, d) => a + Darts.at(d.x, d.y).pts, 0); dartSay(s.say + (big ? '!' : ''), scored && s.n ? c : '#cfe0fb', 1.5, !Darts.cricket(m) && m.darts.length === Darts.HAND ? `${sum} this turn` : Darts.cricket(m) && s.n && !scored ? 'Not in Cricket' : ''); tone(170, .07, .09, 'square', 0, 90); if (big && scored) { tune([659, 880, 1175], .07); App.buzz(25) }
  } };
}
function throwDart() {                                    // the round red button
  if (!myThrow() || panelKind || T < (DG.next || 0)) return; const m = DG.m, p = Darts.swing(DG.t), d = Darts.land(DG.eye, p); d.x = Math.round(d.x * 10) / 10; d.y = Math.round(d.y * 10) / 10; DG.stop = { p, t: T + .55 }; DG.next = T + .6; const e = Darts.hit(m, d.x, d.y); DG.out = { n: m.seq, ...d }; DG.clock = 0; App.buzz(10); dartLands(d.x, d.y, e);
}
function dartsStep(dt) {
  const m = DG.m, live = dartsLive(); if (panelKind && !live && !m.over) return;
  if (DG.note && T >= DG.note.at) { const f = DG.note.f; DG.note = null; f() } for (const f of DG.fly) f.t += dt / .2; DG.fly = DG.fly.filter(f => f.t < 1); if (DG.stop && T > DG.stop.t) { DG.stop = null; DG.t = Math.random() * 9 }
  if (!DG.host) { dartsIn(dt); if (DG.m !== m) return } else for (const [i, w] of DG.who.entries()) {
    if (!w || w.cpu || !w.id) continue; const o = playing().find(o => o.id === w.id), q = o?.dt; if (!o || o.scene !== 'garage' || q.ph !== 4 || q.room !== joined || q.beat === w.beat) w.lost += dt; else { w.lost = 0; w.beat = q.beat }
    if (!m.over && w.lost > (o && o.scene === 'garage' && q.ph ? 7 : 2.5)) { DG.stale.set(w.j, w.beat); DG.line[i] = 0; dartLine(DG.line); break }
    if (m.turn === i && !m.over && q && q.ph === 4 && q.no === DG.no && q.room === joined) { if (!m.wait) DG.goal = q.aim; if (!m.wait && q.out.n === m.seq + 1) { const e = Darts.hit(m, q.out.x, q.out.y); DG.clock = 0; dartLands(q.out.x, q.out.y, e) } }
  }
  const w = DG.who[m.turn], my = myThrow();
  if (my) {
    let x = joy.x, y = joy.y; if (!x && !y) { x = keys.has('r') - keys.has('l'); y = keys.has('d') - keys.has('u'); if (x && y) { x *= .71; y *= .71 } } if (panelKind) x = y = 0; const v = Math.hypot(x, y); DG.run = v ? Math.min(1, (DG.run || .25) + dt * 1.4) : 0; const k = 210 * v * DG.run * dt;
    DG.aim.x += x * k; DG.aim.y += y * k; const r = Math.hypot(DG.aim.x, DG.aim.y); if (r > 190) { DG.aim.x *= 190 / r; DG.aim.y *= 190 / r } const s = Darts.sway(T); DG.eye = { x: DG.aim.x + s.x, y: DG.aim.y + s.y }; if (!DG.stop && T > (DG.next || 0)) DG.t += dt;
    if (live && !DG.stop) { DG.clock += dt; if (DG.clock > Darts.CLOCK && !panelKind || DG.clock > Darts.CLOCK + 4) { if (panelKind) hide(); throwDart() } }
  } else if (!m.over && !m.wait) {
    if (DG.host && w?.cpu) { const c = DG.cpu ??= { a: Darts.pick(m, m.turn, DG.level), t: m.darts.length ? .75 : 1.05 }; DG.goal = c.a; if ((c.t -= dt) <= 0) { const d = Darts.toss(c.a, DG.level); DG.cpu = null; const e = Darts.hit(m, d.x, d.y); dartLands(d.x, d.y, e) } }
    else if (DG.host && w && (DG.clock += dt) > Darts.CLOCK + 8) { DG.clock = 0; const d = Darts.toss(Darts.pick(m, m.turn, 0), 0), e = Darts.hit(m, d.x, d.y); dartLands(d.x, d.y, e) }          // a friend who has walked away from their phone
    if (DG.goal) { const k = Math.min(1, dt * 7); DG.eye = { x: lerp(DG.eye.x, DG.goal.x, k), y: lerp(DG.eye.y, DG.goal.y, k) } }
  }
  if (m.wait > 0 && DG.host && (m.wait -= dt) <= 0) { Darts.next(m); dartTurn() }
  if (m.over && !DG.end) { DG.end = T + 2.4; setTimeout(() => { if (DG.m === m) tune(m.win === DG.i ? [523, 659, 784, 1047, 1319] : [392, 349, 330, 262]) }, 450) } if (m.over && T > DG.end) dartsOver();
}
function dartTurn() { DG.clock = 0; DG.cpu = null; DG.goal = null; DG.stop = null; DG.note = null; const my = DG.m.turn === DG.i; if (my) { DG.t = Math.random() * 9; DG.next = T + .35; if (DG.who.some(w => w)) tune([659, 880]); App.buzz(20) } dartSay(my ? 'Your turn' : `${dName(DG.m.turn)}'s turn`, DARTC[DG.m.turn], 1.1) }
// the others take the score and the board from the one running the game
function dartsIn(dt) {
  const m = DG.m, o = playing().find(o => o.id === DG.boss.id), q = o?.dt; DG.lost = !o || o.scene !== 'garage' || q.beat === DG.beat ? (DG.lost || 0) + dt : 0; DG.beat = q?.beat;
  const gone = !o || o.scene !== 'garage' || q.ph !== 3 || q.no !== DG.no || q.room !== o.joined; if (!m.over && (DG.lost > 9 || gone && (DG.gone = (DG.gone || 0) + dt) > 1.5)) { DG.gone = 0; return leaveDarts(`${DG.boss.name} left, so the game is over.`) } if (gone) return; DG.gone = 0;
  if (!q.line.includes(joined)) return leaveDarts('You dropped out of the game.'); if (q.line.join() !== DG.line.join() || DG.who.some(w => w && !w.cpu && !w.id)) dartLine(q.line);
  const s = q.m; if (s.turn !== DG.i) DG.goal = q.aimBy?.[s.turn] ?? (DG.who[s.turn]?.cpu || DG.line[s.turn] === o.joined ? q.aim : playing().find(p => p.id === DG.who[s.turn]?.id)?.dt.aim);
  if (s.seq < m.seq || m.over || s.seq === m.seq && s.turn === m.turn && !m.bust === !s.bust && !m.wait === !s.held && !s.over) return;          // nothing new, or my own dart hasn't reached them yet
  const turned = s.turn !== m.turn, fresh = s.seq > m.seq && s.darts.length > 0; Object.assign(m, { score: s.score, marks: s.marks, seq: s.seq, turn: s.turn, darts: s.darts, bust: s.bust, wait: s.held ? 1 : 0, was: s.was, over: s.over, win: s.win }); if (turned) dartTurn(); if (fresh) { const d = s.darts.at(-1); dartLands(d.x, d.y) }
}
function dartsOver() {
  const m = DG.m, kind = DG.kind, i = DG.i, won = m.win === i, host = DG.host, boss = DG.boss, cr = Darts.cricket(m), size = m.score.length, level = DG.level, alone = !dartsLive(), paid = payFor('darts', Earn.darts(won, !alone, level, kind > 0), { play: 'darts', won });
  const list = m.score.map((s, j) => ({ n: j === i ? P.name : dName(j), s, j })).sort((a, b) => (b.j === m.win) - (a.j === m.win) || (cr ? b.s - a.s : a.s - b.s)); clearDarts();
  show('darts', el('div', { cls: 'win' }, el('h2', {}, won ? 'You win!' : list[0].n + ' wins'), el('p', {}, Darts.KINDS[kind].n), paidLine(paid), el('div', { cls: 'items' }, ...list.map((q, n) => el('div', { cls: 'rank' + (q.j === i ? ' me' : '') }, el('span', { cls: 'n n' + (n + 1) }, n + 1), el('span', { cls: 'who' }, q.n), el('span', { cls: 'money' }, cr ? q.s + ' points' : q.s ? q.s + ' left' : 'Zero!')))),
    el('div', { cls: 'rowb' }, el('button', { on: () => { if (host) { DG.size = size; return openDarts(kind) } const o = playing().find(o => o.id === boss.id); o && o.scene === 'garage' ? joinDarts(o, true) : (hide(), toast(`${boss.name} left ${roomName()}.`)) } }, 'Play again'), alone && won && level < 2 && el('button', { cls: 'alt', on: () => { DG.size = size; DG.level = level + 1; openDarts(kind) } }, `Try ${Darts.LEVELS[level + 1].n}`), el('button', { cls: 'alt', on: dartsMenu }, 'Other games'), el('button', { cls: 'alt', on: hide }, 'Back to ' + roomName()))));
}
// the scores: a line for each player. In Cricket each number shows / for one hit, X for two and a circled X once it's closed
const markPic = (c, n) => { if (c.dataset.n === n + '') return; c.dataset.n = n; const x = c.getContext('2d'); x.clearRect(0, 0, 22, 22); x.lineWidth = 3; x.lineCap = 'round'; x.strokeStyle = n >= 3 ? '#ffd23e' : '#fff3d6'; x.beginPath(); if (n) { x.moveTo(6, 16); x.lineTo(16, 6) } if (n > 1) { x.moveTo(6, 6); x.lineTo(16, 16) } x.stroke(); if (n > 2) { x.beginPath(); x.arc(11, 11, 9, 0, 7); x.stroke() } c.setAttribute('aria-label', ['open', 'one hit', 'two hits', 'closed'][n]) };
function dartScore() {
  const m = DG.m, box = $('oche'), cr = Darts.cricket(m), key = DG.kind + ',' + m.score.length; box.hidden = false;
  if (box.dataset.k !== key) { box.dataset.k = key; box.className = cr ? 'cricket' : ''; box.replaceChildren(...[cr && el('div', { cls: 'top' }, el('span'), ...Darts.NUMS.map(n => el('i', {}, n === 25 ? 'B' : n)), el('b', {}, 'Pts')), ...m.score.map((_, i) => el('div', { cls: 'pl' + i }, el('span'), ...(cr ? Darts.NUMS.map(() => el('canvas', { width: 22, height: 22, role: 'img' })) : []), el('b'))), el('p')].filter(Boolean)) }
  const rows = box.querySelectorAll('div:not(.top)'); m.score.forEach((s, i) => { const d = rows[i]; d.classList.toggle('on', m.over ? i === m.win : i === m.turn); setText(d.firstChild, dName(i)); d.firstChild.style.color = DARTC[i]; setText(d.lastChild, s + ''); if (cr) m.marks[i].forEach((n, k) => markPic(d.children[k + 1], n)) });
  if (cr) Darts.NUMS.forEach((_, k) => box.querySelector('.top').children[k + 1].classList.toggle('shut', m.marks.every(q => q[k] >= Darts.CLOSED)));
  const left = Math.ceil(Darts.CLOCK - DG.clock), late = myThrow() && dartsLive() && left <= 10; box.classList.toggle('late', late); const l = m.darts.map(d => { const s = Darts.at(d.x, d.y); return s.n ? ['', '', 'D', 'T'][s.by === 2 && s.n === 25 ? 0 : s.by] + (s.n === 25 ? s.pts : s.n) : '0' });
  setText(box.lastChild, m.over ? dName(m.win) + (m.win === DG.i ? ' win!' : ' wins!') : late ? `Throw in ${Math.max(0, left)}` : l.length ? l.join('\u2002') : `${m.turn === DG.i ? 'Your' : dName(m.turn) + '\'s'} turn, 3 darts`);
}
function dartsPrompt() {
  dartScore(); const on = !panelKind, my = myThrow(); padShow(on); $('b2').hidden = $('b3').hidden = true; $('joy').className = my ? '' : 'dim'; padSet('b1', 'Throw', 0, 'dart', my ? '' : 'dim'); setText($('bBack'), 'Leave'); $('bBack').hidden = !on; setText($('hint'), '');
}
// a dart from img/darts.webp, its point at x,y: red, blue, green and yellow, in the players' order. The end of the point is inside the board
const DARTW = 112, DARTAT = [4.6, 4.8];
function dartPic(i, x, y, s, up) {
  const k = 46 / 132 * s, w = DARTW * k, h = 132 * k, dim = made.dartdim ??= sheet(DARTW, 132, q => { q.drawImage(IMG.darts, 0, 0, DARTW, 132, 0, 0, DARTW, 132); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#0d0b1a66'; q.fillRect(0, 0, DARTW, 132) }), sm = g.imageSmoothingEnabled;
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; if (!up) g.drawImage(dim, x - DARTAT[0] * k + 5 * s, y - DARTAT[1] * k + 1.5 * s, w, h); g.drawImage(IMG.darts, i * DARTW, 0, DARTW, 132, x - DARTAT[0] * k, y - DARTAT[1] * k, w, h); g.imageSmoothingEnabled = sm;
}
let dartWall = null;                                     // the garage behind the board, blurred and dimmed, made once for each size of screen
function drawDarts(dt) {
  dartsStep(dt); if (!DG.m) return; const m = DG.m, k = VH / innerHeight, tall = innerHeight > innerWidth, box = $('oche').getBoundingClientRect(), top = tall ? (box.bottom || 150) * k + 12 : 10 + App.safe.top * k, foot = tall ? (196 + App.safe.bottom) * k + 8 : 8 + App.safe.bottom * k;
  const wide = VW - App.safe.right * k, side = tall ? 0 : (box.right || 0) * k + 14, end = wide - 90 * k, R = Math.min((VH - top - foot) / 2, tall ? wide / 2 - 8 : (end - side) / 2), X = tall ? wide / 2 : Math.min(Math.max(VW / 2, side + R), end - R), Y = top + (VH - top - foot) / 2, s = R / Darts.EDGE, at = p => [X + p.x * s, Y + p.y * s];
  const wk = [Math.round(VW), Math.round(VH), GV.d.wall, GV.d.floor, atCoco()].join(); if (dartWall?.k !== wk) { const c = el('canvas', { width: Math.ceil(VW / 4), height: Math.ceil(VH / 4) }), q = c.getContext('2d'), at = atCoco() ? [252, 72, 0] : [241, 72, 0]; Rooms.still({ q, r: GV.r, d: { ...GV.d, things: GV.d.things.map((v, i) => v && i !== 3) }, at, k: Math.max(VW, VH) / 4 / 150, T }); q.fillStyle = '#0d0b1a99'; q.fillRect(0, 0, c.width, c.height); dartWall = { k: wk, c } }
  g.imageSmoothingEnabled = true; g.drawImage(dartWall.c, 0, 0, VW, VH); g.imageSmoothingEnabled = false;
  g.fillStyle = '#14122488'; g.beginPath(); g.arc(X + 7, Y + 10, R + 3, 0, 7); g.fill(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(IMG.dartboard, X - R, Y - R, R * 2, R * 2); g.imageSmoothingEnabled = false;
  const cr = Darts.cricket(m), mine = m.marks[DG.i]; Darts.RING.forEach((n, i) => { const a = i * Math.PI / 10, r = 190 * s, j = Darts.NUMS.indexOf(n), open = cr && j >= 0 && m.marks.some(q => q[j] < Darts.CLOSED); text(n + '', X + Math.sin(a) * r, Y - Math.cos(a) * r + 8 * s + 1, Math.max(13, 21 * s), !cr ? '#fff3d6' : open ? mine[j] < Darts.CLOSED ? '#ffd23e' : '#9be86a' : '#77728c') });
  for (const d of m.darts) if (!DG.fly.some(f => f.d === d)) dartPic(m.turn, ...at(d), s);
  const my = myThrow(), w = DG.who[m.turn], e = at(DG.eye); if (!m.over && !m.wait) { const r = 15 * s + 2; for (const [c, l] of [['#141224', 6], [DARTC[m.turn], 3]]) { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); g.arc(...e, r, 0, 7); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(e[0] + a * r * .55, e[1] + b * r * .55); g.lineTo(e[0] + a * r * 1.6, e[1] + b * r * 1.6) } g.stroke() } if (!my && w) tag(w.av, w.name, e[0], Math.min(e[1] + r * 1.6 + 20, VH - 20), 17, DARTC[m.turn], 1) }
  for (const f of DG.fly) { const [x, y] = at(f.d), u = 1 - (1 - f.t) ** 2, sx = X + 60 * s, sy = VH + 40; dartPic(m.turn, lerp(sx, x, u), lerp(sy, y, u) - Math.sin(u * Math.PI) * 40, s * (3.2 - 2.2 * u), true) }
  if (my || DG.stop) { const r = 40, dx = Math.min(X + R + 14, VW - r - 18 - App.safe.right * k), dy = Y + R - (tall ? 12 : 60) - (tall ? 0 : Math.max(0, 230 - (VW - X - R)) * .6), p = DG.stop ? DG.stop.p : Darts.swing(DG.t); Golf.dialAt(g, dx, dy, r, .5 - Darts.GREEN, .5 + Darts.GREEN, .05, Math.max(.001, p)); text('Throw', dx, dy - 2, 17, '#ffd23e'); text(`${Math.min(Darts.HAND, m.darts.length + (DG.stop ? 0 : 1))} of ${Darts.HAND}`, dx, dy + 16, 16) }
  if (DG.say && T < DG.say.t) { const y = DG.say.up ? Y - R * .42 : Y + R * .5; text(DG.say.s, X, y, 36, DG.say.c); if (DG.say.sub) text(DG.say.sub, X, y + 28, 20) }
}

// ---------- Coco's and pool ----------
// Coco's is a room like a garage, and everyone who goes in is in the same one. It has a dart board and a pool table. The room, the table, the rules
// and the computer player are in pool.js. Pool is for two. Each player's phone rolls every shot itself, and whoever shoots shares the shot
const PG = { g: null, lob: null, i: 0, opp: null, host: true, room: 0, pal: 0, no: 0, level: 1, ang: 0, ph: '', t: 0, clock: 0, shot: null, say: null, cpu: null, fx: [], told: new Set(), stale: new Map(), end: 0, acc: 0 };
const roomName = () => doors(), poolOn = () => scene === 'garage' && !!PG.g, poolMine = () => poolOn() && !PG.g.over && !PG.g.moving && PG.g.turn === PG.i, poolWho = i => i === PG.i ? 'You' : PG.opp.name, poolLive = () => !!PG.opp && !PG.opp.cpu;
const poolSay = (s, c = '#fff3d6', sub = '', d = 1.9) => { PG.say = { s, c, sub, t: T + d } }, openTable = o => o.scene === 'garage' && o.pl.ph === 1 && o.pl.room === o.joined;
// a friend at one of the card tables, seen from behind
function atCards(o, x, y, k, flip, names) { const s = k * .37, up = Wear.tall(o.av, o.look, 'slide40') * s + 14; spr(g, o.av, 'slide40', x, y - 3 * k, { flip, k: s, look: o.look }); names.push(() => { nameplate(o.av, o.name, x, y, AVATARS[o.av].c, 0, up); bubble(o.id, x, overName(o.av, o.name, y, 0, up)) }) }
const POOLHOW = () => `Turn your aim with the ${touch ? 'round stick, or drag on the table' : 'left and right arrow keys, or drag on the table'}. ${touch ? 'Tap Shoot' : 'Press Space'} to start the power bar, and again to stop it. Higher is harder.`;
const POOLRULES = 'One of you gets the solids, 1 to 7, and the other the stripes, 9 to 15. The first ball you sink after the break decides which. Sink one of yours and you go again. Sink all seven, then the 8 to win. Sink the 8 too soon and you lose. If the white ball goes in, or you hit the wrong ball first, the other player puts the white ball anywhere they like.';
function poolMenu() {
  if (panelKind && panelKind !== 'pool' || !atCoco() || PG.g && PG.g.moving) return; tone(520); const open = playing().filter(openTable);
  show('pool', el('div', { cls: 'win' }, el('h2', {}, '8-ball pool'), PG.g && el('p', {}, 'Picking a new game ends this one.'), open.length > 0 && el('div', { cls: 'rowb' }, ...open.map(o => el('button', { cls: 'grow', on: () => joinPool(o) }, `Join ${o.name}'s table`))),
    el('h3', {}, 'Two players'), el('div', { cls: 'rowb' }, el('button', { cls: 'grow', on: () => openPool() }, 'Play a friend')), el('p', { cls: 'soft' }, 'Friends who are playing get an invite and can join from anywhere in the neighborhood.'),
    el('h3', {}, 'Play the computer'), el('div', { cls: 'rowb', id: 'cues' }, ...Pool.LEVELS.map((l, i) => el('button', { cls: 'alt grow', on: () => { PG.level = i; playPool() } }, l.n))), el('h3', {}, 'How to play'), el('p', { cls: 'soft' }, POOLHOW()), el('p', { cls: 'soft' }, POOLRULES),
    el('div', { cls: 'rowb' }, el('button', { on: hide }, PG.g ? 'Keep playing' : 'Back to Coco\'s'), PG.g && el('button', { cls: 'alt', on: () => { hide(); leavePool() } }, 'Leave the table'))));
}
function clearPool() { Object.assign(PG, { g: null, lob: null, opp: null, shot: null, say: null, cpu: null, fx: [], end: 0, acc: 0, clock: 0, ph: '', room: 0, pal: 0 }) }
function leavePool(why) { if (!PG.g && !PG.lob) return; const on = !!PG.g; clearPool(); if (panelKind === 'pool') hide(); if (why || on) toast(why || 'You left the pool table.', 4000) }
function openPool() { clearPool(); clearDarts(); PG.no = 1 + Math.floor(Math.random() * 1e6); PG.lob = { host: true }; poolLobby() }
function joinPool(o, again) { if (!atCoco()) { if (scene !== 'ride' && scene !== 'garage' || racing() || waiting()) return; enterGarage(Coco.ID) } const was = PG.no; clearPool(); clearDarts(); PG.lob = { id: o.id, name: o.name, j: o.joined, at: T, again, was: again ? was : 0 }; poolLobby() }
function poolLobby() {
  const l = PG.lob; show('pool', el('div', { cls: 'win' }, el('h2', {}, '8-ball pool'), el('p', {}, l.host ? 'Waiting for a friend to join. The game starts by itself when someone does.' : l.again ? `Waiting for ${l.name} to pick Play again.` : `Joining ${l.name}'s table…`), l.host && !playing().length && el('p', { cls: 'soft' }, 'Nobody else is out riding right now.'), el('p', { cls: 'soft' }, POOLHOW()), el('p', { cls: 'soft' }, POOLRULES),
    el('div', { cls: 'rowb' }, l.host && el('button', { on: () => playPool() }, 'Play the computer instead'), el('button', { cls: 'alt', on: () => { clearPool(); l.host ? poolMenu() : hide() } }, l.host ? 'Cancel' : 'Never mind'))));
}
const poolBot = () => { const av = cpuNext(P.av, PG.opp?.av); return { cpu: true, av, name: AVATARS[av].name } };
// o: the friend I'm playing, or nobody for the computer. host: I opened the table
function playPool(o, host = true, no = 1 + Math.floor(Math.random() * 1e6)) {
  clearPool(); clearDarts(); PG.no = no; PG.host = host; PG.i = host ? 0 : 1; PG.room = o && !host ? o.joined : joined; PG.pal = o && host ? o.joined : 0; PG.opp = o ? { id: o.id, name: o.name, av: o.av, j: o.joined, lost: 0, seen: false } : poolBot(); PG.g = Pool.start(no); if (panelKind) hide(); $('toasts').replaceChildren(); poolSay('8-ball', '#ffd23e', PG.g.turn === PG.i ? 'You break' : `${PG.opp.name} breaks`, 2.4); tune([523, 659, 784, 1047]); poolTurn();
}
function poolTurn() {
  const G = PG.g, my = G.turn === PG.i, c = G.b[0], l = Pool.legal(G).map(n => G.b[n]).sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y))[0]; PG.clock = 0; PG.cpu = null; PG.pow = 0; PG.t = 0; PG.turn = 0; if (l) PG.ang = Math.atan2(l.y - c.y, l.x - c.x); if (G.brk) PG.ang = 0;
  PG.ph = my ? G.hand && !G.brk ? 'hand' : 'aim' : ''; PG.at = { x: c.x, y: c.y }; if (my) { PG.next = T + .3; App.buzz(20) }
}
// runs in every scene: invites, and friends coming to the table
function poolInvites() {
  const os = playing(), l = PG.lob; if (l && (!atCoco() || panelKind !== 'pool')) return clearPool();
  if (l?.host) { const o = os.find(o => o.scene === 'garage' && o.pl.ph === 2 && o.pl.room === joined && PG.stale.get(o.joined) !== o.pl.beat); if (o) return playPool(o, true, PG.no) }
  else if (l) { const o = os.find(o => o.id === l.id), q = o?.pl; if (!o || o.scene !== 'garage') return leavePool(`${l.name} left.`); if (q.ph === 3 && q.pal === joined && q.no !== l.was) return playPool(o, false, q.no); if (q.ph === 1 && l.again) { l.again = false; l.at = T; poolLobby() } if (!l.again && (q.ph === 3 && q.pal !== joined || q.ph !== 1 && T > l.at + 5)) return leavePool(q.ph === 3 ? `${l.name} is already playing someone.` : `${l.name} closed the table.`) }
  for (const o of os) {
    if (!openTable(o) || PG.g || PG.lob || DG.m || DG.lob) continue; const key = o.id + 'p' + o.pl.no; if (PG.told.has(key)) continue; const free = !SL.on && !BJ.t && !TH.t && !RL.on && !CR.on && !PW.t && (scene === 'garage' || scene === 'ride' && !racing() && !waiting() && !me.boat) && !panelKind; if (!free) { if (!PG.told.has(key + 'far')) { PG.told.add(key + 'far'); toast(`${o.name} wants to play pool at Coco's.`, 6000); tune([659, 784]) } continue }
    PG.told.add(key); tune([659, 784, 988]); show('pool', el('div', { cls: 'win' }, el('h2', {}, `${o.name} wants to play pool!`), el('p', {}, `8-ball for two, at Coco's.${atCoco() ? '' : ' Joining takes you straight there.'}`), el('div', { cls: 'rowb' }, el('button', { on: () => { const q = playing().find(q => q.id === o.id); hide(); q && openTable(q) ? joinPool(q) : toast(o.name + ' closed the table.') } }, 'Join'), el('button', { cls: 'alt', on: hide }, 'Not now'))));
  }
}
function poolOut() {
  if (scene !== 'garage' || !PG.g && !PG.lob) return { 'ya': 0 }; const G = PG.g, l = PG.lob; if (!G) return { 'ya': l.host ? 1 : 2, 'yb': l.host ? joined : l.j, 'yd': PG.no, 'ye': Math.floor(T) % 100 };
  if (!poolLive()) return { 'ya': 0 }; const c = G.b[0]; return { 'ya': 3, 'yb': PG.room, 'yc': PG.pal, 'yd': PG.no, 'ye': Math.floor(T) % 100, 'yf': Pool.angle(PG.ang), 'ys': Math.round(c.x * 10), 'yt': Math.round(c.y * 10), ...(PG.shot || { 'yg': 0 }) };
}
function poolShoot(a, pow) { const G = PG.g, ang = Pool.angle(a), p = Math.round(clamp(pow, 0, 1) * 1000); PG.shot = { ...Pool.pack(G), 'yg': G.seq + 1, 'yh': ang, 'yi': p }; PG.ph = ''; poolHit(ang, p) }
function poolHit(ang, p) { Pool.shoot(PG.g, ang, p); PG.acc = 0; PG.ang = ang / 18000 * Math.PI; PG.say = null; tone(300 + p * .3, .06, .09, 'square', 0, 120); App.buzz(12) }
function poolPress() {                                     // the round red button
  if (!poolMine() || panelKind || T < (PG.next || 0)) return; if (PG.ph === 'hand') { PG.ph = 'aim'; PG.next = T + .2; const a = PG.at; poolTurn(); PG.ph = 'aim'; PG.at = a; return tone(520) } if (PG.ph === 'aim') { PG.ph = 'pow'; PG.t = 0; return tone(440) } if (PG.ph === 'pow') poolShoot(PG.ang, poolPow());
}
const poolPow = () => { const u = PG.t / 1.15 % 2; return u < 1 ? u : 2 - u };
// a finger on the table: turn the aim to it, or carry the white ball there
let poolTouch = null;
function poolPoint(e) {
  if (!poolMine() || panelKind || !PG.v) return; const r = cv.getBoundingClientRect(), [x, y] = PG.v.to((e.clientX - r.left) * VW / r.width, (e.clientY - r.top) * VH / r.height), c = PG.g.b[0]; if (PG.ph === 'hand') { PG.at = { x: clamp(x, 0, 200), y: clamp(y, 0, 100) }; Pool.place(PG.g, PG.at.x, PG.at.y) } else if (PG.ph === 'aim' && Math.hypot(x - c.x, y - c.y) > 5) PG.ang = Math.atan2(y - c.y, x - c.x);
}
cv.addEventListener('pointerdown', e => { if (poolOn() && !panelKind) { poolTouch = e.pointerId; cv.setPointerCapture(e.pointerId); poolPoint(e) } }); cv.addEventListener('pointermove', e => { if (poolTouch === e.pointerId) poolPoint(e) }); for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, e => { if (poolTouch === e.pointerId) poolTouch = null });
function poolStep(dt) {
  const G = PG.g, live = poolLive(); if (panelKind && !live) return; for (const f of PG.fx) f.t += dt / .28; PG.fx = PG.fx.filter(f => f.t < 1);
  if (live) { const w = PG.opp, o = playing().find(o => o.id === w.id), q = o?.pl, ok = !!o && o.scene === 'garage' && q.ph === 3 && q.no === PG.no && q.room === PG.room; w.lost = ok && q.beat !== w.beat ? 0 : w.lost + dt; if (ok) { w.seen = true; w.beat = q.beat; w.q = q } else w.q = null;
    if (!G.moving && !G.over) { if (ok && q.seq > G.seq && q.turn !== PG.i) { Pool.load(G, q); return poolHit(q.ang, q.pow) } if (w.lost > (ok || !w.seen ? 10 : 2)) { PG.stale.set(w.j, w.beat); PG.opp = poolBot(); toast(`${w.name} left. ${PG.opp.name} is a computer player.`, 4500); if (G.turn !== PG.i) poolTurn() } } }
  if (G.moving) { PG.acc += Math.min(dt, .1) * 1.15; let e = null; while (PG.acc > Pool.STEP && !e) { PG.acc -= Pool.STEP; e = Pool.step(G) } let k = 0; for (const v of G.ev.splice(0)) { if (v.k === 'in') { PG.fx.push({ ...v, t: 0 }); tone(150, .16, .1, 'square', 0, 70); if (v.n) tone(660, .08, .05, 'square', .08); App.buzz(18) } else if (k++ < 3) tone(v.k === 'hit' ? 1500 : 210, .03, Math.min(.07, v.v / 2200 + .008), v.k === 'hit' ? 'triangle' : 'sine') } if (e) poolDone(e); return }
  if (G.over) { if (T > PG.end) poolOver(); return }
  if (G.turn === PG.i) {
    let x = joy.x, y = joy.y; if (!x && !y) { x = keys.has('r') - keys.has('l'); y = keys.has('d') - keys.has('u') } if (panelKind) x = y = 0;
    if (PG.ph === 'hand') { if (x || y) { const [a, b] = PG.v?.tall ? [-y, x] : [x, y]; PG.at.x = clamp(PG.at.x + a * 60 * dt, 0, 200); PG.at.y = clamp(PG.at.y + b * 60 * dt, 0, 100); Pool.place(G, PG.at.x, PG.at.y) } }
    else if (PG.ph === 'aim') { PG.turn = x ? Math.min(1, (PG.turn || 0) + dt * .9) : 0; PG.ang += x * (.12 + 1.5 * PG.turn ** 2) * dt } else PG.t += dt;
    if (live && (PG.clock += dt) > Pool.CLOCK) { if (panelKind) hide(); poolShoot(PG.ang, .5) }
  } else if (PG.opp.cpu) { const c = PG.cpu ??= { t: 1.5, s: Pool.pick(G, PG.level) }; let d = c.s.a - PG.ang; d = Math.atan2(Math.sin(d), Math.cos(d)); PG.ang += d * Math.min(1, dt * 5); if ((c.t -= dt) <= 0) { PG.cpu = null; poolShoot(c.s.a, c.s.pow) } }
  else if (PG.opp.q) { const q = PG.opp.q; let d = q.aim / 18000 * Math.PI - PG.ang; d = Math.atan2(Math.sin(d), Math.cos(d)); PG.ang += d * Math.min(1, dt * 9); if (G.hand) Pool.place(G, ...q.cue) }
}
function poolDone(e) {
  const G = PG.g, mine = e.i === PG.i, who = mine ? 'You' : PG.opp.name; if (G.over) { PG.end = T + 2.4; PG.ph = ''; const won = G.win === PG.i; poolSay(won ? 'You win!' : `${PG.opp.name} wins!`, won ? '#ffd23e' : '#fff3d6', G.win === e.i ? 'Sank the 8!' : e.why ? `${who} sank the 8 on a foul` : `${who} sank the 8 too soon`, 3); return tune(won ? [523, 659, 784, 1047, 1319] : [392, 349, 330, 262]) }
  poolTurn(); const my = G.turn === PG.i, next = my ? 'Your turn' : `${PG.opp.name}'s turn`;
  if (e.why) { poolSay(e.why, '#ffa24d', my ? 'Put the white ball anywhere' : `${PG.opp.name} places the white ball`, 2.4); tune([220, 175], .12, 'sawtooth') } else if (e.took) { const k = Pool.group(G, PG.i) === 'a' ? 'solids' : 'stripes'; poolSay(`You're ${k}!`, '#8df08a', k === 'solids' ? '1 to 7' : '9 to 15', 2.4); tune([659, 784, 1047], .08) } else if (e.again) { poolSay(e.down.length > 1 ? `${e.down.length} balls!` : 'Nice shot!', '#8df08a', mine ? Pool.onEight(G, PG.i) ? 'Now sink the 8' : 'Go again' : next); if (mine) tune([659, 880], .07) } else poolSay(next, my ? '#ffd23e' : '#fff3d6', my && Pool.onEight(G, PG.i) ? 'Sink the 8 to win' : '', 1.4);
}
function poolOver() {
  const won = PG.g.win === PG.i, o = PG.opp, paid = payFor('pool', Earn.pool(won, !o.cpu, PG.level), { play: 'pool', won }), host = PG.host, left = Pool.left(PG.g, won ? 1 - PG.i : PG.i).length, level = PG.level, no = PG.no; clearPool(); PG.no = no;
  show('pool', el('div', { cls: 'win' }, el('h2', {}, won ? 'You win!' : `${o.name} wins`), el('p', {}, `${won ? o.name + ' had' : 'You had'} ${left ? `${left} ball${left > 1 ? 's' : ''} and the 8` : 'only the 8'} left.`), paidLine(paid), el('div', { cls: 'rowb' }, el('button', { on: () => { if (o.cpu) return playPool(); if (host) return openPool(); const q = playing().find(q => q.id === o.id); q && q.scene === 'garage' ? joinPool(q, true) : (hide(), toast(o.name + ' left Coco\'s.')) } }, 'Play again'), o.cpu && won && level < 2 && el('button', { cls: 'alt', on: () => { PG.level = level + 1; playPool() } }, `Try ${Pool.LEVELS[level + 1].n}`), el('button', { cls: 'alt', on: hide }, 'Back to Coco\'s'))));
}
function poolPrompt() { const on = !panelKind, my = poolMine(); padShow(on); $('b2').hidden = $('b3').hidden = true; $('joy').className = my && PG.ph !== 'pow' ? '' : 'dim'; padSet('b1', PG.ph === 'hand' ? 'Place' : 'Shoot', 0, 'pool', my ? PG.ph === 'pow' ? 'go' : '' : 'dim'); setText($('bBack'), 'Leave'); $('bBack').hidden = !on; $('bBox').hidden = true; setText($('hint'), '') }
function drawPool(dt) {
  poolStep(dt); if (!PG.g) return; const G = PG.g, k = VH / innerHeight, tall = innerHeight > innerWidth, st = App.safe.top * k, sb = App.safe.bottom * k, top = (tall ? 92 : 62) * k + st, foot = (tall ? 160 : 14) * k + sb, side = tall ? 6 : 152 * k, right = tall ? 104 * k : side, s = Math.floor(Math.min((VH - top - foot) / (tall ? 238 : 137), (VW - side - right) / (tall ? 137 : 238)) * 10) / 10, w = (tall ? 100 : 200) * s, h = (tall ? 200 : 100) * s, X = Math.round(side + (VW - side - right - w) / 2), Y = Math.round(top + (VH - top - foot - h) / 2);
  const at = tall ? (x, y) => [X + y * s, Y + (200 - x) * s] : (x, y) => [X + x * s, Y + y * s]; PG.v = { tall, to: tall ? (x, y) => [200 - (y - Y) / s, (x - X) / s] : (x, y) => [(x - X) / s, (y - Y) / s] };
  // Coco's floor under the table, then the table
  g.imageSmoothingEnabled = true; { const [fx, fy, fw, fh] = Coco.FLOOR, w = fw * .8, h = fh * .8; for (let y = 0; y < VH; y += h) for (let x = 0; x < VW; x += w) g.drawImage(IMG.cocoroom, fx + 1, fy + 1, fw - 2, fh - 2, x, y, w + 1, h + 1) } g.fillStyle = '#1a0e08a0'; g.fillRect(0, 0, VW, VH); const [ex, ey] = tall ? [Pool.EDGE[1], Pool.EDGE[0]] : Pool.EDGE, m = ex * s; g.fillStyle = '#14122466'; g.fillRect(X - m + 6, Y - ey * s + 10, w + m * 2, h + ey * s * 2); Pool.table(g, X, Y, s, tall, IMG.pooltable);
  const r = Math.max(4, Pool.R * s), c = G.b[0], my = poolMine(), dot = (x, y, n, col) => { g.fillStyle = col; g.fillRect(Math.round(x / 2) * 2 - n / 2, Math.round(y / 2) * 2 - n / 2, n, n) }; g.fillStyle = '#00483fa0'; for (const q of G.b) if (!q.in) { const [x, y] = at(q.x, q.y); g.fillRect(Math.round(x - r * .6), Math.round(y + r * .7), Math.round(r * 1.5), Math.round(r * .55)) }
  const aim = !G.moving && !G.over && PG.ph !== 'hand' && !c.in && (my || !G.hand || PG.opp.cpu), dir = [Math.cos(PG.ang), Math.sin(PG.ang)];
  if (aim) { const l = Pool.look(G, PG.ang), bad = l.n && !Pool.legal(G).includes(l.n), col = bad ? '#ff7a6b' : '#ffffff'; for (let d = Pool.R + 3; d < l.d - 1; d += 4) dot(...at(c.x + dir[0] * d, c.y + dir[1] * d), 2, col); const [gx, gy] = at(l.x, l.y); for (let i = 0; i < 20; i++) dot(gx + Math.cos(i * .314) * r, gy + Math.sin(i * .314) * r, 2, col);
    if (l.n && my) { const q = G.b[l.n], dx = q.x - l.x, dy = q.y - l.y, n = Math.hypot(dx, dy); if (bad) { for (let i = -3; i < 4; i++) for (const f of [1, -1]) dot(gx + i * 3, gy + i * 3 * f, 4, '#e8283a') } else for (let d = 4; d < 24; d += 3) dot(...at(q.x + dx / n * d, q.y + dy / n * d), 2, '#ffc81e') } }
  G.b.forEach((q, n) => { if (!q.in) Pool.ball(g, n, ...at(q.x, q.y), r, IMG.poolballs) }); for (const f of PG.fx) { const p = at(lerp(f.x, f.p[3], f.t), lerp(f.y, f.p[4], f.t)); Pool.ball(g, f.n, ...p, r * (1 - f.t * .55), IMG.poolballs) }
  const pow = PG.ph === 'pow' ? poolPow() : 0; if (aim) { const o = at(0, 0), e = at(dir[0], dir[1]), ux = -(e[0] - o[0]) / s, uy = -(e[1] - o[1]) / s, [x, y] = at(c.x, c.y), d = r * 1.5 + pow * 34 + (my && PG.ph === 'aim' ? Math.sin(T * 3) * 2 + 2 : 0); Pool.stick(g, x + ux * d, y + uy * d, ux, uy, 100 * s, IMG.poolballs) }
  if (PG.ph === 'hand' || G.hand && !G.brk && !my && !G.moving) { const [x, y] = at(c.x, c.y), b = 6 + Math.sin(T * 6) * 3; for (const [a, d] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let i = 0; i < 3; i++) dot(x + a * (r + b + i * 4), y + d * (r + b + i * 4), 8 - i * 2, i ? '#ffc81e' : '#ffe98a') }
  // the power bar, in steps
  if (my && PG.ph !== 'hand') { const bw = 26, n = 14, bx = Math.round(tall ? VW - 52 * k - bw / 2 : 70 * k), by = Math.round((tall ? 190 : 132) * k + st), H = Math.min(300, VH - by - sb - 184 * k), u = H / n; boxy(bx, by, bw, H, '#0a1c42'); for (let i = 0; i < n; i++) if ((i + .5) / n < pow) { g.fillStyle = i < 5 ? '#43b048' : i < 10 ? '#ffc81e' : '#e8283a'; g.fillRect(bx + 3, Math.round(by + H - (i + 1) * u + 2), bw - 6, Math.floor(u) - 2); g.fillStyle = '#ffffff66'; g.fillRect(bx + 3, Math.round(by + H - (i + 1) * u + 2), bw - 6, 2) } text('Power', bx + bw / 2, by + H + 20, 15, '#ffd23e') }
  // who has what left
  for (const i of [0, 1]) { const j = i ? 1 - PG.i : PG.i, on = !G.over && G.turn === j, l = Pool.left(G, j), k8 = Pool.onEight(G, j), rr = 7, x = tall ? 134 * k : i ? X + w / 2 + 14 : X - m, y = (tall ? 14 + i * 34 : 16) * k + st, wd = (tall ? VW - 134 * k - 12 : w / 2 + m - 14); boxy(x, y, Math.round(wd), Math.round(24 * k), on ? '#2b4f8f' : '#0b2350', on ? '#ffd23e' : '#fff3d6'); text(poolWho(j), x + 8, y + 17 * k, 16, on ? '#ffd23e' : '#fff3d6', 'left'); const L = k8 ? [8] : l; if (!G.own) text('Open table', x + wd - 8, y + 17 * k, 14, '#cfe0fb', 'right'); else L.forEach((n, q) => Pool.ball(g, n, x + wd - 14 - (L.length - 1 - q) * 18, y + 12 * k, rr, IMG.poolballs)) }
  const late = Math.ceil(Pool.CLOCK - PG.clock); if (my && poolLive() && late <= 10) text(`Shoot in ${Math.max(0, late)}`, X + w / 2, Y + h * .2, 24, '#ffa24d');
  if (PG.say && T < PG.say.t) { const x = tall ? VW / 2 : X + w / 2; text(PG.say.s, x, Y + h * .4, 36, PG.say.c); if (PG.say.sub) text(PG.say.sub, x, Y + h * .4 + 28, 20) }
}

// my place at a machine or a table, facing it
const standAt = (x, z) => Object.assign(GV, { x, z, v: 4, go: 0 });

// ---------- the slot machines at Coco's ----------
// slots.js picks the spin and says what it pays. The coins change hands and are saved the moment it starts, so closing the page can't undo a spin. The reels only show it
const SL = { on: false, bet: 0, pos: [2, 6, 4], from: null, spin: null, shown: 0, won: null, line: -1, t: 0, arm: 0, rain: [], next: 0, fish: false, reels: [3, 7, 12, 5, 9], per: 0, lines: 1, show: 0, wins: [], hoop: false, hot: false, game: null, held: 0, heldFree: 0, peek: 0 };      // fish: one of the two with five reels. hoop: the basketball one. hot: its reels are the ones for free spins
const slotsOn = () => scene === 'garage' && SL.on, slotStops = [1, 1.45, 2];
// kind: 0 the classic one, 1 fishing, 2 basketball
function openSlots(kind = 0) { const fish = !!kind; if (!atCoco() || panelKind) return; clearPool(); clearDarts(); Object.assign(SL, { on: true, fish, hoop: kind === 2, game: null, held: 0, heldFree: 0, peek: 0, wins: [], show: T + 2.5, spin: null, won: null, line: -1, arm: 0, rain: [], shown: P.coins, next: T + .3 }); while (SL.bet && Slots.BETS[SL.bet] > P.coins) SL.bet--; if (fishCost() > P.coins) SL.per = 0; if (fishCost() > P.coins) SL.lines = 0; const f = freeSpins(); if (f) { SL.lines = f.lines; SL.per = f.per } standAt(Coco.SLOT + 70 * kind, 46); $('toasts').replaceChildren(); tune([523, 659, 784], .07) }
function closeSlots() { if (!SL.on) return; if (SL.held || SL.heldFree) toast(`The Buzzer Beater game paid ${[SL.held && fine(SL.held) + ' coins', SL.heldFree && SL.heldFree + ' free spins'].filter(Boolean).join(' and ')}.${SL.heldFree ? ' The free spins are waiting on the machine.' : ''}`, 6000); SL.on = false; SL.spin = SL.game = null; SL.held = SL.heldFree = 0; hud(); if (panelKind === 'slots') hide() }
function slotBet() { if (SL.spin || panelKind) return; if (SL.fish) return fishBet(); SL.bet = (SL.bet + 1) % Slots.BETS.length; if (Slots.BETS[SL.bet] > P.coins) SL.bet = 0; SL.won = null; SL.line = -1; tone(440 + SL.bet * 90, .06) }
function slotPull() {
  if (SL.spin || panelKind || T < SL.next) return; if (SL.fish) return fishPull(); const bet = Slots.BETS[SL.bet]; if (P.coins < bet) { tone(180, .2); return toast(P.coins ? `You need ${bet} coins for that bet.` : 'You\'re out of coins. Catch some fish or play a game to earn more.', 4000) }
  const r = Slots.spin(), n = r.x * bet, before = P.coins - bet; P.coins = Math.min(1e7, before + n); save(); SL.rain = []; SL.won = null; SL.line = -1; SL.shown = before; SL.t = 0; SL.from = SL.pos.map(p => (p % Slots.STOPS + Slots.STOPS) % Slots.STOPS);
  SL.spin = { ...r, n, to: r.stops.map((s, i) => { const d = Math.round(slotStops[i] * 24 / Slots.STOPS) * Slots.STOPS; return SL.from[i] - d - ((SL.from[i] - s) % Slots.STOPS + Slots.STOPS) % Slots.STOPS }), down: 0 }; tone(190, .12, .08, 'sawtooth', 0, 90); tone(520, .05, .06, 'square', .05); App.buzz(12);
}
function slotStep(dt) {
  SL.t += dt; SL.arm = SL.spin ? SL.t < .18 ? SL.t / .18 : Math.max(0, 1 - (SL.t - .18) / .35) : 0; const s = SL.spin;
  if (s) {
    for (let i = 0; i < 3; i++) { const e = slotStops[i], d = s.to[i] - SL.from[i], u = SL.t / e; if (u < 1) SL.pos[i] = SL.from[i] + d * u; else { const b = Math.min(1, (SL.t - e) / .22); SL.pos[i] = s.to[i] - Math.sin(b * Math.PI) * .22 * (1 - b); if (s.down === i) { s.down++; tone(120, .07, .12, 'square', 0, 60); tone(900, .03, .04, 'triangle'); App.buzz(8) } } }
    if (Math.floor(SL.t * 14) !== Math.floor((SL.t - dt) * 14) && s.down < 3) tone(330 + Math.floor(SL.t * 14) % 4 * 60, .03, .025, 'triangle');
    if (SL.t > slotStops[2] + .25) { SL.pos = s.stops.slice(); SL.spin = null; SL.t = 0; SL.next = T + .1; dailyDid({ play: 'slot' }); if (s.n) { SL.line = s.line; SL.won = { n: 0, of: s.n, x: s.x }; tune(s.x >= 100 ? [523, 659, 784, 1047, 784, 1047, 1319, 1568] : s.x >= 10 ? [523, 659, 784, 1047] : [659, 880], .08); App.buzz(s.x >= 25 ? [60, 40, 60, 40, 120] : 25); if (s.x >= 10) for (let i = 0; i < Math.min(70, 12 + s.x); i++) SL.rain.push({ x: Math.random(), y: -Math.random() * (s.x >= 100 ? 2.5 : .8), v: .5 + Math.random() * .4, s: Math.random() * 6 }) } else SL.shown = P.coins; hud() }
  } else if (SL.won) { const w = SL.won, was = w.n; w.n = Math.min(w.of, Math.ceil(w.of * Math.min(1, SL.t / Math.min(3, .3 + w.x * .03)))); SL.shown = P.coins - w.of + w.n; if (w.n !== was && Math.floor(SL.t * 18) !== Math.floor((SL.t - dt) * 18)) tone(1319, .04, .035, 'square', 0, 200) }
  for (const c of SL.rain) c.y += c.v * dt; SL.rain = SL.rain.filter(c => c.y < 1.1);
}
function slotOdds() {
  if (panelKind || slotBusy()) return; tone(520); if (SL.fish) return fishOdds(); const k = Slots.check(), pic = r => { const c = el('canvas', { width: 288, height: 56, cls: 'reels', 'aria-hidden': 'true' }), q = c.getContext('2d'); q.scale(2, 2); r.forEach((s, i) => { q.fillStyle = '#141224'; q.fillRect(i * 49, 0, 46, 28); q.fillStyle = '#fff3d6'; q.fillRect(i * 49 + 1, 1, 44, 26); if (s !== Slots.BLANK) q.imageSmoothingQuality = 'high', q.drawImage(IMG.slots, ...Slots.sym(s), i * 49 + 2, 2, 42, 24) }); return c }, bet = Slots.BETS[SL.bet];
  show('slots', el('div', { cls: 'win' }, el('h2', {}, 'What it pays'), el('p', { cls: 'soft' }, `Coins you get back for a bet of ${bet}.`), el('div', { cls: 'items' }, ...Slots.PAYS.map((p, i) => el('div', { cls: 'pays' }, pic(p.show), el('span', {}, p.n, el('small', {}, `1 in ${k.odds[i].toLocaleString('en-US')} spins`)), el('b', {}, (p.x * bet).toLocaleString('en-US'))))),
    el('h3', {}, 'The odds'), el('p', {}, `They're a little kinder than a real machine's. About 1 spin in ${Math.round(1 / k.hit)} wins something, and over a very long time it gives back about ${Math.round(k.back * 100)} coins for every 100 bet. Most spins still lose, and a lot of what it pays is in rare big wins, so you can easily run out of coins first.`), el('p', { cls: 'soft' }, 'Every spin is pure luck. The machine is never due for a win. These are game coins, and they can\'t be bought or cashed in.'), el('div', { cls: 'rowb' }, el('button', { on: hide }, 'Back to the machine'))));
}
function slotPrompt() { if (SL.fish) return fishPrompt(); const on = !panelKind, bet = Slots.BETS[SL.bet], busy = !!SL.spin; padShow(on); $('joy').className = 'gone'; $('b2').hidden = true; padSet('b1', 'Spin', 0, 'slot', busy || P.coins < bet ? 'dim' : 'go'); padSet('b3', 'Odds', 0, 'odds', busy ? 'dim' : ''); padSet('b4', 'Bet ' + bet, 0, 'coin', busy ? 'dim' : ''); $('b4').hidden = !on; $('bbs').className = 'duo'; setText($('bBack'), 'Leave'); $('bBack').hidden = !on; $('bBox').hidden = true; setText($('hint'), '') }
// where the machine goes: all of it if that's big enough, or else down to its buttons, or on a phone held sideways just from the blue panel to the numbers. The basketball machine stays below the small buttons on an upright phone, so they don't cover its arena, and slides down to show it sideways
function slotBox() {
  const k = VH / innerHeight, tall = innerHeight > innerWidth, st = App.safe.top * k, sb = App.safe.bottom * k, pad = SL.hoop && tall ? 78 * k : 0, room = VH - st - pad - (tall ? 196 * k : 8 * k) - sb - 8, M = SL.hoop ? HoopSlots : SL.fish ? FishSlots : Slots, [w, h] = M.SIZE, z = Math.min((VW - 8) / w, room / h > 1.6 ? room / h : Math.max(room / M.DOWNTO, Math.min(room / 142, 1.9))), over = M.DOWNTO * z - room, up = over > 0 ? Math.min(over, 77 * z) * (1 - SL.peek) : 0;
  return { X: Math.round((VW - w * z) / 2), Y: Math.round(st + pad + 4 + (up ? -up : Math.max(tall ? 44 * k : 0, (room - h * z) / 2))), z };
}
function drawSlots(dt) {
  SL.fish ? reelStep(dt) : slotStep(dt); const { X, Y, z } = slotBox(); g.imageSmoothingEnabled = false;
  if (SL.wall?.k !== VW + ',' + VH) { const c = el('canvas', { width: Math.ceil(VW / 2), height: Math.ceil(VH / 2) }), q = c.getContext('2d'), v = Math.max(1, Math.ceil(c.height / 2 / 100)); Rooms.still({ q, r: Coco.room, d: GV.d, at: [Coco.SLOT + 70, 0, 0], k: v, y: c.height * .62 }); q.fillStyle = '#0d0b1ab0'; q.fillRect(0, 0, c.width, c.height); SL.wall = { k: VW + ',' + VH, c } }
  g.fillStyle = '#0d0b1a'; g.fillRect(0, 0, VW, VH); g.drawImage(SL.wall.c, 0, 0, SL.wall.c.width * 2, SL.wall.c.height * 2);
  if (SL.hoop) drawHoops(X, Y, z); else if (SL.fish) drawFish(X, Y, z); else { const party = SL.line >= 0, done = SL.won && SL.won.n === SL.won.of; Slots.draw({ q: g, X, Y, z, im: IMG.slots, logo: IMG.cocoroom, pos: SL.pos, coins: SL.shown, bet: Slots.BETS[SL.bet], won: SL.won && { n: SL.won.n, steady: !done || SL.t > 4 }, arm: SL.arm, T, party: party && SL.t < 6, note: party && SL.t < 6 ? Slots.PAYS[SL.line].x >= 25 && SL.t % 1.6 < .8 ? SL.line === 0 ? 'JACKPOT!' : 'Big win!' : Slots.PAYS[SL.line].n : `Three Cocos pay ${(Slots.PAYS[0].x * Slots.BETS[SL.bet]).toLocaleString('en-US')}` }); }
  for (const c of SL.rain) { const x = Math.round(c.x * VW / 2) * 2, y = Math.round(c.y * VH / 2) * 2, w = Math.max(2, Math.round(Math.abs(Math.cos(T * 5 + c.s)) * 5)) * 2; for (const [o, h, col] of [[2, 16, '#141224'], [0, 12, '#c98a12'], [-2, 12, '#ffc81e']]) { g.fillStyle = col; g.fillRect(x - w - o + (o < 0 ? -2 : 0), y - h / 2, w * 2 + o * 2, h) } g.fillStyle = '#ffe98a'; g.fillRect(x - 2, y - 4, 2, 6) }
}

// the fishing and basketball machines, next to it. fishslots.js and hoopslots.js have the reels, the lines and what they pay. They share the rest with the other one: the coins change hands as the spin starts
const fishStops = [.8, 1.1, 1.4, 1.7, 2.05], fishCost = (l = SL.lines, b = SL.per) => FishSlots.LINES[l] * FishSlots.BETS[b], lineCount = n => n === 1 ? '1 line' : n + ' lines', fiveReels = () => SL.hoop ? HoopSlots : FishSlots, freeSpins = () => SL.hoop ? HoopSlots.read(P.equip.xh) : null, slotBusy = () => !!SL.spin || !!SL.game;
function fishClear() { SL.won = null; SL.line = -1; SL.wins = []; SL.rain = []; SL.show = T + 2.5 }
function fishBet() { if (slotBusy() || panelKind) return; if (freeSpins()) return toast('Free spins use the bet that won them.', 3000); SL.per = (SL.per + 1) % FishSlots.BETS.length; if (fishCost() > P.coins) SL.per = 0; fishClear(); tone(440 + SL.per * 90, .06) }
function fishLines() { if (!SL.fish || slotBusy() || panelKind) return; if (freeSpins()) return toast('Free spins use the bet that won them.', 3000); SL.lines = (SL.lines + 1) % FishSlots.LINES.length; if (fishCost() > P.coins) SL.lines = 0; fishClear(); tone(520 + SL.lines * 120, .06) }
function fishPull() {
  if (SL.game) return; const M = fiveReels(), free = freeSpins(); if (free) { SL.lines = free.lines; SL.per = free.per } const cost = free ? 0 : fishCost(), lines = M.LINES[SL.lines], per = M.BETS[SL.per], N = M.STOPS; if (P.coins < cost) { tone(180, .2); return toast(P.coins ? `You need ${cost} coins for that bet.` : 'You\'re out of coins. Catch some fish or play a game to earn more.', 4000) }
  SL.hot = !!free; const r = SL.hoop ? M.spin(lines, per, SL.hot) : M.spin(lines), n = r.n ?? r.x * per, line = r.x * per, before = P.coins - cost; P.coins = Math.min(1e7, before + n);
  if (SL.hoop) { const left = HoopSlots.write({ n: (free ? free.n - 1 : 0) + r.free, lines: SL.lines, per: SL.per }); if (left) P.equip.xh = left; else delete P.equip.xh; SL.held = n - line; SL.heldFree = r.free }
  save(); fishClear(); SL.show = 0; SL.shown = before; SL.t = 0; SL.from = SL.reels.map(p => (p % N + N) % N);
  SL.spin = { ...r, n: line, k: r.x / lines, down: 0, to: r.stops.map((s, i) => SL.from[i] - Math.max(1, Math.round(fishStops[i] * 24 / N)) * N - ((SL.from[i] - s) % N + N) % N) }; tone(190, .12, .08, 'sawtooth', 0, 90); tone(520, .05, .06, 'square', .05); App.buzz(12);
}
function reelStep(dt) {
  SL.t += dt; const s = SL.spin, tick = Math.floor(SL.t * 14) !== Math.floor((SL.t - dt) * 14);
  if (s) {
    for (let i = 0; i < 5; i++) { const e = fishStops[i], u = SL.t / e; if (u < 1) SL.reels[i] = SL.from[i] + (s.to[i] - SL.from[i]) * u; else { const b = Math.min(1, (SL.t - e) / .2); SL.reels[i] = s.to[i] - Math.sin(b * Math.PI) * .2 * (1 - b); if (s.down === i) { s.down++; tone(120, .07, .12, 'square', 0, 60); tone(760 + i * 60, .03, .04, 'triangle'); App.buzz(8) } } }
    if (tick && s.down < 5) tone(330 + Math.floor(SL.t * 14) % 4 * 60, .03, .025, 'triangle');
    // k: how many times the whole bet came back. Less than the bet gets only a small sound, because it's still a loss
    if (SL.t > fishStops[4] + .22) { SL.reels = s.stops.slice(); SL.spin = null; SL.t = 0; SL.next = T + .1; dailyDid({ play: 'slot' }); if (s.shots) { SL.game = { shots: s.shots, i: 0, t: s.comeback ? -2.6 - HoopSlots.COMEBACK : -2.6, comeback: s.comeback, all: fishCost(), coins: 0, free: 0 }; [0, .35, .7].forEach(a => tone(196, .26, .12, 'sawtooth', a, 185)); App.buzz([120, 80, 120, 80, 200]) } if (s.n) { SL.line = 0; SL.wins = s.wins.sort((a, b) => b.x - a.x); SL.won = { n: 0, of: s.n, x: s.k }; tune(s.k >= 50 ? [523, 659, 784, 1047, 784, 1047, 1319, 1568] : s.k >= 5 ? [523, 659, 784, 1047] : s.k > 1 ? [659, 880] : [587], .08); App.buzz(s.k >= 20 ? [60, 40, 60, 40, 120] : 25); if (s.k >= 5) for (let i = 0; i < Math.min(70, 12 + s.k); i++) SL.rain.push({ x: Math.random(), y: -Math.random() * (s.k >= 50 ? 2.5 : .8), v: .5 + Math.random() * .4, s: Math.random() * 6 }) } else SL.shown = P.coins - SL.held; if (!SL.game) hud() }
  } else if (SL.won) { const w = SL.won, was = w.n; w.n = Math.min(w.of, Math.ceil(w.of * Math.min(1, SL.t / Math.min(3, .3 + w.x * .05)))); SL.shown = P.coins - SL.held - w.of + w.n; if (w.n !== was && tick) tone(1319, .04, .035, 'square', 0, 200) }
  if (SL.game) gameStep(dt); SL.peek = clamp(SL.peek + (SL.game ? dt : -dt) * 1.8, 0, 1);
  for (const c of SL.rain) c.y += c.v * dt; SL.rain = SL.rain.filter(c => c.y < 1.1);
}
// the Buzzer Beater game on top of the basketball machine. It was all decided and saved with the spin, so this only shows it and counts it up. t: seconds into shot i. After the last one, it says what it all came to
function gameStep(dt) {
  const G = SL.game, s = G.shots[G.i], was = G.t, at = a => was < a && G.t >= a; G.t += dt; if (!s) { if (G.t > 2.6) { SL.game = null; SL.held = SL.heldFree = 0; SL.shown = P.coins; SL.next = T + .1; hud() } return }
  const L = HoopSlots.LAND, add = n => { SL.held -= n; G.coins += n; SL.won ? (SL.won.of += n, SL.won.n = SL.won.of) : SL.won = { n, of: n, x: 0 }; SL.shown = P.coins - SL.held };
  if (G.comeback && at(-HoopSlots.COMEBACK)) { tune([392, 523, 659, 784, 659, 784, 1047, 1319, 1568], .1); App.buzz([60, 40, 60, 40, 60, 40, 200]) }
  if (at(0)) { tone(150, .12, .08, 'triangle', 0, 420); App.buzz(8) }
  if (at(L)) { if (s.make) { tone(1400, .22, .05, 'triangle', 0, 500); tune(s.run === 2 ? [784, 1047] : [659, 880], .07); App.buzz(30); if (s.x) add(s.x * G.all); if (s.free) { SL.heldFree -= s.free; G.free += s.free } } else { tone(210, .1, .12, 'square', 0, 90); tone(180, .3, .05, 'sawtooth', .12, 110) } }
  if (s.hot && at(L + .9)) { add(HoopSlots.HOT); tune([523, 659, 784, 1047, 784, 1047, 1319, 1568], .08); App.buzz([60, 40, 60, 40, 160]); for (let i = 0; i < 60; i++) SL.rain.push({ x: Math.random(), y: -Math.random() * 1.6, v: .5 + Math.random() * .4, s: Math.random() * 6 }) }
  if (G.t > HoopSlots.long(s)) { G.i++; G.t = 0; if (G.i === G.shots.length) { SL.line = -1; tune(G.coins || G.free ? [523, 659, 784, 1047] : [392, 330], .1) } }
}
function drawFish(X, Y, z) {
  const party = SL.line >= 0, lines = FishSlots.LINES[SL.lines], per = FishSlots.BETS[SL.per], w = SL.wins[Math.floor(T / .9) % SL.wins.length], big = party && SL.t < 6 && SL.won.x >= 5, top = big && SL.wins[0].fish === 0 && SL.wins[0].n === 5;
  FishSlots.draw({ q: g, X, Y, z, im: IMG.fishslot, pos: SL.reels, coins: SL.shown, bet: fishCost(), won: SL.won && { n: SL.won.n, steady: SL.won.n !== SL.won.of || SL.t > 4 }, lines, show: SL.show - T, wins: SL.wins, T, party, big, aside: innerHeight > innerWidth, note: big && SL.t % 1.8 < .9 ? top ? 'JACKPOT!' : 'Big win!' : party ? `${w.n} ${FishSlots.NAMES[w.fish]}: ${(w.x * per).toLocaleString('en-US')}` : `${lineCount(lines)}, ${per} ${per === 1 ? 'coin' : 'coins'} each` });
}
function drawHoops(X, Y, z) {
  const H = HoopSlots, G = SL.game, party = SL.line >= 0, lines = H.LINES[SL.lines], per = H.BETS[SL.per], w = SL.wins[Math.floor(T / .9) % SL.wins.length], big = party && !G && SL.t < 6 && SL.won.x >= 5, top = big && SL.wins[0].fish === 0 && SL.wins[0].n === 5, free = freeSpins(), left = (free?.n || 0) - SL.heldFree, s = G?.shots[G.i], some = (n, one) => `${fine(n)} ${one}${n === 1 ? '' : 's'}`;
  const note = G ? !s ? G.coins || G.free ? [G.coins && some(G.coins, 'coin'), G.free && some(G.free, 'free spin')].filter(Boolean).join(' + ') : 'No luck this time' : G.t < 0 ? G.comeback && G.t > -HoopSlots.COMEBACK ? '4th Quarter Comeback!' : 'BUZZER BEATER!' : `Shot ${G.i + 1} of ${G.shots.length}` : big && SL.t % 1.8 < .9 ? top ? 'JACKPOT!' : 'Big win!' : party ? `${w.n} ${H.NAMES[w.fish]}: ${fine(w.x * per)}` : left > 0 ? some(left, 'free spin') : SL.spin || T % 7 < 3.5 ? `${lineCount(lines)}, ${per} ${per === 1 ? 'coin' : 'coins'} each` : 'Buzzer Beater';
  H.draw({ q: g, X, Y, z, im: IMG.hoopslot, pos: SL.reels, coins: SL.shown, bet: fishCost(), won: SL.won && { n: SL.won.n, steady: !!G || SL.won.n !== SL.won.of || SL.t > 4 }, lines, show: SL.show - T, wins: SL.wins, T, party: party && (!G || G.t < 0), big, bells: !!G && G.t < 0 && !!s, mini: G && s ? G : null, free: SL.hot, note });
}
// what each picture pays, the lines and the odds, for the machine I'm at
function fishOdds() {
  const M = fiveReels(), hoop = SL.hoop, k = M.check(), back = hoop ? k.back(SL.lines, fishCost()) : k.back[SL.lines], im = hoop ? IMG.hoopslot : IMG.fishslot, per = FishSlots.BETS[SL.per], lines = FishSlots.LINES[SL.lines], num = n => n.toLocaleString('en-US'), pic = s => { const c = el('canvas', { width: 132, height: 90, 'aria-hidden': 'true' }); c.getContext('2d').drawImage(im, ...M.sym(s), 0, 0, 132, 90); return c };
  const path = l => { const c = el('canvas', { width: 80, height: 48, role: 'img', 'aria-label': `Line ${l + 1}` }), q = c.getContext('2d'); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { q.fillStyle = FishSlots.PATHS[l][i] === j ? FishSlots.COLORS[l] : '#3a3658'; q.fillRect(i * 16 + 1, j * 16 + 1, 14, 14) } return c };
  show('slots', el('div', { cls: 'win' }, el('h2', {}, 'What it pays'), el('p', { cls: 'soft' }, `Get the same ${hoop ? 'picture' : 'fish'} in a row on a line, starting from the left. These are the coins for one line with ${per} on it. If more than one line wins, you get them all.`),
    el('table', { cls: 'fishpays' }, el('tr', {}, el('th'), ...[2, 3, 4, 5].map(n => el('th', {}, n + ''))), ...M.PAYS.map((p, s) => el('tr', {}, el('td', {}, pic(s), el('small', {}, M.NAMES[s])), ...p.map(x => el('td', {}, num(x * per)))))),
    el('div', { cls: 'pays wild' }, pic(M.WILD), el('span', {}, hoop ? 'The Basketball stands in for any of these. It\'s on the three middle reels.' : 'The Golden Lure stands in for any fish. It\'s on the three middle reels.')),
    ...(hoop ? hoopHelp(k, pic) : []),
    el('h3', {}, 'The lines'), el('p', { cls: 'soft' }, '1 line is the middle row. 5 lines are the first row here, 10 are the first two rows, and 15 are all of them. You pay your bet for each line.'), el('div', { cls: 'paths' }, ...FishSlots.PATHS.map((_, l) => path(l))),
    el('h3', {}, 'The odds'), el('p', {}, `With 1 line, about ${Math.round(k.hit[0] * 100)} of every 100 spins win something. With 5 lines it's ${Math.round(k.hit[1] * 100)}, with 10 it's ${Math.round(k.hit[2] * 100)}, and with 15 it's ${Math.round(k.hit[3] * 100)}, but a small win can be less than you bet. Five ${hoop ? 'Trophies' : 'Old Grandviews'} come up about once in ${num(Math.round(k.odds[0][3]))} tries on each line.`),
    el('p', {}, `${hoop ? `With your bet of ${fishCost()}` : 'However many lines you play'}, over a very long time it gives back about ${Math.round(back * 100)} coins for every 100 bet.${hoop ? ' That\'s more for a small bet and less for a big one, because a Hot Streak always pays the same.' : ''} A lot of that is in rare big wins, so you can easily run out of coins first.`), el('p', { cls: 'soft' }, 'Every spin is pure luck. The machine is never due for a win. These are game coins, and they can\'t be bought or cashed in.'), el('div', { cls: 'rowb' }, el('button', { on: hide }, 'Back to the machine'))));
}
const hoopHelp = (k, pic) => { const H = HoopSlots; return [el('h3', {}, 'The Buzzer Beater game'), el('div', { cls: 'pays wild' }, pic(H.BUZZER), el('span', {}, `Get ${H.NEED} or more Buzzer Beaters anywhere to start it. ${H.NEED} give ${H.SHOTS[3]} shots, 4 give ${H.SHOTS[4]} and 5 give ${H.SHOTS[5]}.`)),
  el('p', {}, `The ball shoots by itself from the left and the right in turn, and half of the shots go in. Each make pays 2, 3 or 5 free spins, or 2, 5 or 10 times your whole bet.`), el('p', {}, `${H.STREAK} makes in a row are a Hot Streak, which pays ${H.HOT} coins whatever you bet.`), el('p', { cls: 'soft' }, `It starts about once in ${Math.round(k.start)} spins, and about 1 game in ${Math.round(1 / k.streak)} has a Hot Streak. Free spins use the bet that won them, and they wait for you if you leave.`),
  el('h3', {}, '4th Quarter Comeback'), el('p', {}, `Free spins have extra Buzzer Beaters on the three middle reels, so the game starts about once in ${Math.round(k.again)} of them. Win another game on your free spins and it's a 4th Quarter Comeback. About 1 game in ${Math.round(1 / k.comeback)} leads to one, and they can keep going.`)] };
function fishPrompt() { const on = !panelKind, free = freeSpins(), left = (free?.n || 0) - SL.heldFree, busy = slotBusy(), lines = FishSlots.LINES[SL.lines]; padShow(on); $('joy').className = 'gone'; padSet('b1', left > 0 ? 'Free ' + left : 'Spin', 0, 'slot', busy || !free && P.coins < fishCost() ? 'dim' : 'go'); padSet('b2', lineCount(lines), 0, 'lines', busy || free ? 'dim' : ''); padSet('b3', 'Odds', 0, 'odds', busy ? 'dim' : ''); padSet('b4', 'Bet ' + FishSlots.BETS[SL.per], 0, 'coin', busy || free ? 'dim' : ''); $('b4').hidden = !on; $('bbs').className = 'duo'; setText($('bBack'), 'Leave'); $('bBack').hidden = !on; $('bBox').hidden = true; setText($('hint'), '') }

// ---------- blackjack at Coco's ----------
// blackjack.js has the cards, the rules and the pictures. Whoever sits down first runs the table: they deal, play the computer players and the dealer, and share it all but the hidden card.
// Friends share their bet and their choices. Everyone's own page takes and pays their own coins, from the cards on the table. If the one running it leaves, bets go back and the next friend runs it
const BJ = { t: null, wins: {}, host: true, boss: null, room: 0, cpu: false, seat: 1, bet: 0, last: 0, ready: 0, say: 0, asked: {}, round: 0, staked: 0, paid: true, pend: 0, won: null, wait: 0, clock: 0, went: [], gone: new Map(), lost: 0, at: 0, step: 0, stepAt: 0, cards: new Map(), land: 0, hit: [], pose: '', poseAt: 0, told: new Set(), out: [0, 0] };
const bjOn = () => scene === 'garage' && !!BJ.t, bjTable = o => o.scene === 'garage' && o.bj.ph === 1 && o.bj.room === o.joined, bjMe = () => BJ.t?.seats.find(s => s?.id === joined), bjHuman = s => !!s && s.id > 99, bjLive = () => !!BJ.t?.seats.some(s => bjHuman(s) && s.id !== joined);
const bjWho = s => { if (!s) return null; if (s.id === joined) return { name: 'You', me: true, av: P.av }; if (!bjHuman(s)) { const av = cpuRider(s.id); return { name: AVATARS[av].name, av, cpu: true } } const o = playing().find(o => o.joined === s.id); return { name: o?.name || 'Player', av: o?.av } };
const bjLanded = () => T > BJ.land + .12, bjMyTurn = () => bjOn() && bjLanded() && BJ.t.ph === 3 && BJ.t.seats[BJ.t.turn]?.id === joined && BJ.out[0] !== BJ.t.step, bjSure = () => bjOn() && bjLanded() && BJ.t.ph === 2 && bjMe()?.bet > 1 && !BJ.asked.ins && P.coins >= Blackjack.cover(bjMe().bet), bjBetting = () => bjOn() && BJ.t.ph === 0 && BJ.ready !== BJ.t.no && !!bjMe();
const bjFull = t => t.seats.every(s => bjHuman(s) && s.id !== joined), bjList = () => playing().filter(bjTable).map(o => o.id + bjFull(o.bj.t)).join();
function bjMenu() {
  if (panelKind && panelKind !== 'bj' || !atCoco() || bjOn()) return; if (!panelKind) tone(520); const open = playing().filter(bjTable), full = o => bjFull(o.bj.t); BJ.list = bjList();
  show('bj', el('div', { cls: 'win' }, el('h2', {}, 'Blackjack'), ...open.map(o => el('div', { cls: 'rowb' }, el('button', { cls: 'grow', disabled: full(o), on: () => joinBJ(o) }, full(o) ? `${o.name}'s table is full` : `Join ${o.name}'s table`))),
    open.length > 0 && el('h3', {}, 'Start another table'), el('div', { cls: 'rowb' }, el('button', { cls: 'grow' + (open.length ? ' alt' : ''), on: () => openBJ(false) }, 'Sit down'), el('button', { cls: 'alt grow', on: () => openBJ(true) }, 'With computer players')), el('p', { cls: 'soft' }, 'The table seats four. Friends can sit down at any time, and one takes a computer player\'s seat if it\'s full.'), ...bjRules(), el('div', { cls: 'rowb' }, el('button', { cls: 'alt', on: hide }, 'Back to Coco\'s'))));
}
const bjRules = () => [el('h3', {}, 'How to play'), el('p', { cls: 'soft' }, `Get closer to 21 than the dealer without going over. Jack, Queen and King count 10, and an ace counts 1 or 11. Tap the chips to bet up to ${Blackjack.TOP}, then Deal. Hit takes a card and Stand stops.`), el('p', { cls: 'soft' }, 'Double doubles your bet for exactly one more card. Split turns two cards of the same value into two hands. Insurance is offered when the dealer shows an ace. It costs half your bet and pays 2 to 1 if the dealer has blackjack.'),
  el('h3', {}, 'The odds'), el('p', { cls: 'soft' }, `An ace with a 10 or a face card is blackjack, and pays 3 to 2. The dealer takes cards until ${Blackjack.STAND} or more, then stops. If you tie the dealer, you get your bet back. The six decks are shuffled for every hand. With good play you win about 43 of every 100 hands, lose 48 and tie the rest. Blackjacks and doubling make up most of the difference, so about 99 of every 100 coins bet come back over time. Expect to lose a little the longer you play. These are game coins, and they can\'t be bought or cashed in.`), cpuRule()];
const bjHelp = () => { if (panelKind || !bjOn()) return; tone(520); show('bj', el('div', { cls: 'win' }, el('h2', {}, 'Blackjack'), ...bjRules(), el('div', { cls: 'rowb' }, el('button', { on: hide }, 'Back to the table')))) };
function bjSit(t, o) {                                      // o: the friend who runs the table, or nobody when I do
  clearPool(); clearDarts(); Object.assign(BJ, { t, wins: {}, host: !o, boss: o ? { id: o.id, name: o.name } : null, room: o ? o.joined : joined, bet: 0, ready: 0, asked: {}, round: 0, staked: 0, paid: true, pend: 0, won: null, wait: 0, clock: 0, went: [], gone: new Map(), lost: 0, at: T, step: 0, stepAt: T, cards: new Map(), land: 0, out: [0, 0] });
  standAt(Coco.STOOLS[1], Coco.CARDZ + 25); if (panelKind) hide(); $('toasts').replaceChildren(); bjAgain();
}
function openBJ(cpu) { if (!atCoco() || bjOn()) return; BJ.cpu = cpu; bjSit(Blackjack.table(joined)); if (cpu) bjFill(); tune([523, 659, 784], .07) }
function joinBJ(o) { if (!atCoco() || bjOn() || !bjTable(o)) return; bjSit(o.bj.t, o); tune([523, 659, 784], .07) }
function clearBJ() { cpuKeep(BJ, true); Object.assign(BJ, { t: null, wins: {}, boss: null, room: 0, hit: [], cards: new Map(), staked: 0, paid: true, pend: 0 }) }
// leaving in the middle of a hand gives up the bet, so nobody can walk away from a bad one
function leaveBJ(why, sure) {
  if (!BJ.t) return; if (!why && !sure && BJ.staked && !BJ.paid && BJ.t.ph < 5) return show('bj', el('div', { cls: 'win' }, el('h2', {}, 'Leave in the middle of a hand?'), el('p', {}, `You'd lose the ${fine(BJ.staked)} ${BJ.staked === 1 ? 'coin' : 'coins'} you bet.`), el('div', { cls: 'rowb' }, el('button', { on: hide }, 'Keep playing'), el('button', { cls: 'alt', on: () => leaveBJ('', true) }, 'Leave the table'))));
  const up = cpuSay(BJ); clearBJ(); if (panelKind === 'bj') hide(); hud(); toast(why || 'You left the blackjack table.', 4000); if (up) toast(up, 6000);
}
// computer players in the empty seats, no two alike
function bjFill() { const t = BJ.t, used = new Set(t.seats.filter(Boolean).map(s => bjWho(s).av)); t.seats.forEach((s, i) => { if (s) return; const av = cpuNext(...used); if (!av) return; used.add(av); t.seats[i] = Blackjack.seat(CPUID.indexOf(av) + 1) }) }
const bjAgain = () => { BJ.won = null; if (BJ.pend) { BJ.pend = 0; hud() } BJ.bet = Math.min(BJ.last, P.coins, Blackjack.TOP); BJ.asked = {} };
const bjSame = (s, d) => Math.max(1, Math.min(s, d));
// what my bet and choices are called when they're shared: the round my bet is for, and the step my choice is for
function bjOut() { if (scene !== 'garage' || !BJ.t) return { 'w0': 0 }; return BJ.host ? Blackjack.pack(BJ.t, joined) : { 'w0': 2, 'w1': BJ.room, 'w2': BJ.ready === BJ.t.no ? BJ.bet : 0, 'w3': BJ.ready, 'w4': BJ.out[0] * 10 + BJ.out[1] } }
function bjChoose(what) { BJ.out = [BJ.t.step, what]; if (BJ.host) bjTake(joined, BJ.t.step, what, P.coins) }
// a choice, mine or a friend's. It only counts for the step it was made in
function bjTake(id, step, what, coins) {
  const t = BJ.t, s = t.seats.find(s => s?.id === id); if (!s || step !== t.step) return; if (t.ph === 2) { if (s.bet && !BJ.went.includes(id) && (what === 5 || what === 6)) { BJ.went.push(id); if (what === 5 && s.bet > 1) s.ins = Blackjack.cover(s.bet) } return }
  if (t.ph === 3 && t.seats[t.turn] === s && Blackjack.act(t, what, coins)) { BJ.clock = 0; BJ.wait = 0 }
}
// the four round buttons. n: 1 the red one, then 2, 3 and 4
const bjNextIn = () => Math.max(1, Math.ceil(Blackjack.SHOW - (T - BJ.stepAt))), bjNextOk = () => BJ.host && !bjLive() && BJ.t.ph === 5 && (!!BJ.won?.at || !bjMe()?.bet);
function bjPress(n) {
  if (!bjOn() || panelKind || T < (BJ.next || 0)) return; const s = bjMe(), t = BJ.t;
  if (bjBetting()) { if (n === 1) { if (!BJ.bet) { tone(180, .2); return toast(P.coins ? 'Tap the chips to make a bet first.' : 'You\'re out of coins. Catch some fish or play a game to earn more.', 4000) } BJ.last = BJ.bet; BJ.ready = t.no; BJ.won = null; BJ.next = T + .3; tone(660, .08); App.buzz(12) } else if (n === 2) { BJ.bet = 0; tone(300, .08) } else if (n === 3) bjHelp(); return }
  if (bjSure()) { if (n > 2) return; BJ.asked.ins = n; if (n === 1) tone(660, .08); else tone(330, .08); BJ.next = T + .3; return bjChoose(n === 1 ? 5 : 6) }
  if (!bjMyTurn()) { if (n === 3 && t.ph === 0) bjHelp(); if (n === 1 && bjNextOk()) { BJ.wait = 0; BJ.next = T + .3; tone(660, .08) } return } const ok = Blackjack.can(s, t.hand, P.coins); if (n === 1 && !ok.hit || n === 3 && !ok.dbl || n === 4 && !ok.split) { tone(180, .12); if (n > 2) toast(P.coins < s.bet ? 'You don\'t have enough coins left for that.' : n === 3 ? 'You can only double on your first two cards.' : 'You can only split two cards of the same value, once a hand.', 3000); return }
  if (n === 3) BJ.asked['d' + t.hand] = 1; if (n === 4) BJ.asked.split = 1; tone(n === 2 ? 392 : 587, .07); App.buzz(12); BJ.next = T + .25; bjChoose(n);
}
function bjChip(i) { if (!bjBetting() || panelKind || !(i in Blackjack.CHIPS)) return; const most = Math.min(P.coins, Blackjack.TOP), v = Blackjack.CHIPS[i]; if (BJ.bet >= most) { tone(180, .12); return toast(P.coins < Blackjack.TOP ? 'That\'s all your coins.' : `The most you can bet is ${Blackjack.TOP}.`, 2500) } BJ.bet = Math.min(most, BJ.bet + v); BJ.won = null; tone(700 + i * 60, .05, .06, 'triangle'); App.buzz(8) }
cv.addEventListener('pointerdown', e => { if (!bjOn() || panelKind) return; const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * VW / r.width, y = (e.clientY - r.top) * VH / r.height, c = BJ.hit.find(c => Math.hypot(c.x - x, c.y - y) < c.r * 1.12); if (c) bjChip(c.i) });
// running the table
function bjHost(dt) {
  const t = BJ.t, all = playing().filter(o => o.scene === 'garage' && o.bj.ph === 2 && o.bj.room === joined), by = id => all.find(o => o.joined === id); BJ.wait -= dt; if (panelKind && !bjLive()) return;
  // friends who sit down or go. One who's gone keeps the seat until the hand is over, and stands
  t.seats.forEach((s, i) => { if (!bjHuman(s) || s.id === joined) return; if (by(s.id)) return BJ.gone.delete(s.id); const n = (BJ.gone.get(s.id) || 0) + dt; BJ.gone.set(s.id, n); if (n > 4 && (t.ph === 0 || !s.bet)) { t.seats[i] = null; BJ.gone.delete(s.id); if (BJ.cpu && t.ph === 0) bjFill() } });
  for (const o of all) if (!t.seats.some(s => s?.id === o.joined)) { let i = [1, 2, 0, 3].find(i => !t.seats[i]); if (i == null) i = [2, 1, 3, 0].find(i => !bjHuman(t.seats[i]) && (t.ph === 0 || !t.seats[i].bet)); if (i != null) { t.seats[i] = Blackjack.seat(o.joined); toast(`${o.name} sat down.`); tone(620, .1) } }
  const people = t.seats.filter(s => bjHuman(s) && !(BJ.gone.get(s.id) > 1)), many = people.length > 1;
  if (t.ph === 0) {
    for (const s of t.seats) if (s) { const o = by(s.id); s.bet = s.id === joined ? BJ.ready === t.no ? BJ.bet : 0 : o ? o.bj.no === t.no ? o.bj.bet : 0 : bjHuman(s) ? 0 : [5, 10, 10, 25, 50][(s.id * 7 + t.no * 3) % 5] }
    const bets = people.filter(s => s.bet).length; BJ.clock = bets ? BJ.clock + dt : 0; if (bets && (bets === people.length || BJ.clock > Blackjack.BETS)) { t.seats.forEach(s => { if (bjHuman(s) && !people.includes(s)) s.bet = 0 }); Blackjack.deal(t); BJ.wait = Blackjack.live(t).length * .44 + 1.3; BJ.clock = 0; BJ.went = [] } return;
  }
  if (BJ.wait > 0) return;
  if (t.ph === 1) { if (Blackjack.worth(t.dealer[0]) === 11) { t.ph = 2; t.step++; BJ.clock = 0; BJ.went = [] } else if (Blackjack.natural(t.dealer)) bjReveal(); else Blackjack.next(t, true); return }
  if (t.ph === 2) { for (const o of all) if (o.bj.act > 4) bjTake(o.joined, o.bj.step, o.bj.act); if (bjMe().bet && !bjSure() && bjLanded() && !BJ.went.includes(joined)) BJ.went.push(joined); BJ.clock += dt; const ask = people.filter(s => s.bet && !BJ.went.includes(s.id)); if (!ask.length || many && BJ.clock > Blackjack.SURE) { BJ.clock = 0; if (Blackjack.natural(t.dealer)) bjReveal(); else { Blackjack.next(t, true); BJ.wait = .5 } } return }
  if (t.ph === 3) {
    const s = t.seats[t.turn], o = by(s.id), step = t.step; if (!bjHuman(s)) { if (BJ.clock += dt, BJ.clock > 1.1 && bjLanded()) { BJ.clock = 0; Blackjack.act(t, Blackjack.book(s.hands[t.hand], t.dealer[0], Blackjack.can(s, t.hand, 1e9))) } return }
    if (o && o.bj.act < 5) bjTake(o.joined, o.bj.step, o.bj.act, Infinity); if (t.step !== step) return; BJ.clock += dt; if ((BJ.gone.get(s.id) || 0) > 4 || many && BJ.clock > Blackjack.TURN + 1.5) { Blackjack.act(t, 2); BJ.clock = 0 } return;
  }
  if (t.ph === 4) { if (!t.open) { if (bjLanded()) bjReveal(); return } if (Blackjack.needs(t)) { t.dealer.push(t.shoe.pop()); t.step++; BJ.wait = .95; return } t.ph = 5; t.step++; BJ.wait = Blackjack.SHOW; for (const s of t.seats) if (s?.bet && !bjHuman(s)) cpuWon(BJ, cpuName(s.id), Blackjack.settle(s, t.dealer).won); cpuKeep(BJ); return }
  if (t.ph === 5) { Blackjack.fresh(t); if (BJ.cpu) bjFill(); bjAgain(); BJ.clock = 0 }
}
function bjReveal() { BJ.t.ph = 4; BJ.t.turn = -1; BJ.t.open = true; BJ.t.step++; BJ.wait = 1.15; BJ.clock = 0 }
// sitting at a friend's table
function bjGuest(dt) {
  const o = playing().find(o => o.id === BJ.boss.id), ok = !!o && bjTable(o) && o.joined === BJ.room, no = BJ.t.no;
  if (ok) { BJ.lost = 0; BJ.t = o.bj.t; if (BJ.t.no !== no) bjAgain(); if (!bjMe()) { if (BJ.at + 7 < T) return leaveBJ(BJ.t.seats.every(bjHuman) ? `${o.name}'s table is full.` : 'You lost your seat at the table.') } else BJ.at = T; const any = BJ.t.ph === 0 && BJ.t.seats.some(s => bjHuman(s) && s.bet); BJ.clock = BJ.step !== BJ.t.step || BJ.t.ph === 0 && !any ? 0 : BJ.clock + dt; if (BJ.t.ph && T > BJ.stepAt + 50) BJ.lost = 9 }
  else BJ.lost += dt; if (BJ.lost < (o && !ok ? .6 : 5)) return;
  // the one running it is gone: bets go back, and the friend in the lowest seat runs the table from here
  const t = BJ.t, was = BJ.boss.name, back = BJ.paid ? 0 : BJ.staked, rest = t.seats.filter(s => bjHuman(s) && s.id !== BJ.room), first = rest[0]; if (back) { P.coins = Math.min(1e7, P.coins + back); BJ.staked = 0; BJ.paid = true; save(); hud() } const note = `${was} left the table.${back ? ' Your bet is back.' : ''}`;
  if (!first || !bjMe()) return leaveBJ(note); BJ.lost = -4; BJ.ready = 0; BJ.won = null; BJ.clock = 0; BJ.cards = new Map(); BJ.land = 0; bjAgain(); toast(note, 4000);
  if (first.id === joined) { BJ.host = true; BJ.room = joined; BJ.boss = null; BJ.cpu = t.seats.some(s => s && !bjHuman(s)); BJ.t = { ...Blackjack.table(joined, t.no + 1), step: t.step + 1, seats: t.seats.map(s => s && s.id !== BJ.room && !rest.includes(s) && bjHuman(s) ? null : s && Blackjack.seat(s.id)) }; for (const s of rest) if (s.id !== joined) BJ.gone.set(s.id, -6) }
  else { const q = playing().find(o => o.joined === first.id); if (!q) return leaveBJ(note); BJ.boss = { id: q.id, name: q.name }; BJ.room = q.joined; BJ.at = T }
}
// my coins: what I bet goes when the cards come out, and what I win comes back at the end. Only bets I made myself are ever taken
function bjMoney() {
  const t = BJ.t, s = bjMe(); if (!s) return;
  if (BJ.round !== t.no && !BJ.paid) { BJ.paid = true; BJ.staked = 0; toast('That hand ended while you were away, so its bet is gone.', 5000) }
  if (t.ph && t.ph < 5 && BJ.round !== t.no && s.bet && s.bet === BJ.bet && BJ.ready === t.no) { BJ.round = t.no; BJ.staked = 0; BJ.paid = false; BJ.won = null }
  if (BJ.round !== t.no || BJ.paid) return;
  if (s.bet !== BJ.bet || s.hands.length > 1 && !BJ.asked.split || s.dbl.some((d, h) => d && !BJ.asked['d' + h]) || s.ins && BJ.asked.ins !== 1) return;
  const due = Blackjack.stake(s) - BJ.staked; if (due > 0) { P.coins = Math.max(0, P.coins - due); BJ.staked += due; save(); hud(); tone(900, .04, .06, 'triangle'); tone(1200, .04, .05, 'triangle', .06) }
  if (t.ph === 5 && t.open) { const r = Blackjack.settle(s, t.dealer); BJ.paid = true; BJ.won = { ...r, at: 0 }; BJ.pend = r.back; if (r.back) { P.coins = Math.min(1e7, P.coins + r.back); save() } dailyDid({ play: 'card' }); }
}
const bjWant = o => { const n = { bj: 'Blackjack!', win: 'You win', push: 'Tie, bet returned', lose: 'Dealer wins', bust: 'Bust' }; return n[o] };
function bjStep(dt) {
  BJ.host ? bjHost(dt) : bjGuest(dt); const t = BJ.t; if (!t) return; if (BJ.step !== t.step) { BJ.step = t.step; BJ.stepAt = T } const i = t.seats.findIndex(s => s?.id === joined); if (i >= 0) { BJ.seat = i; GV.x = Coco.STOOLS[i] } bjMoney();
  // cards come out of the shoe one after another, in the order a dealer gives them
  const now = new Set(), add = []; for (const [key, c, ord] of bjCards(t)) { now.add(key); const k = BJ.cards.get(key); if (!k) add.push([ord, key, c]); else if (k.c !== c) { if (k.c === Blackjack.DOWN) { k.flip = T; tone(520, .05, .06, 'triangle'); BJ.land = Math.max(BJ.land, T + .3) } k.c = c } }
  for (const k of BJ.cards.keys()) if (!now.has(k)) BJ.cards.delete(k); let at = Math.max(T, [...BJ.cards.values()].reduce((a, k) => Math.max(a, k.at + .22), 0)); for (const [, key, c] of add.sort((a, b) => a[0] - b[0])) { const moved = key.endsWith('1:0'); BJ.cards.set(key, { c, at: moved ? T - 1 : at, flip: 0, rung: moved }); if (!moved) { BJ.land = at + .3; at += .22 } }
  for (const k of BJ.cards.values()) if (!k.rung && T > k.at) { k.rung = true; tone(240 + Math.random() * 60, .05, .07, 'sawtooth', 0, 160) }
  if (BJ.won && !BJ.won.at && bjLanded()) { const w = BJ.won; w.at = T; BJ.pend = 0; hud(); const top = w.res.some(r => r.k === 'bj'); if (w.won > 0) { tune(top ? [523, 659, 784, 1047, 1319] : [523, 659, 784], .08); App.buzz(top ? [60, 40, 120] : 25) } else if (w.won < 0) tune([330, 262], .12); else tone(440, .15) }
  // the monkey: reaching for cards, asking for a choice, glad when someone wins
  const flying = [...BJ.cards.values()].some(k => T > k.at - .1 && T < k.at + .3), res = t.ph === 5 && bjLanded(); let p = 'rest'; if (flying) p = 'reach'; else if (res) p = BJ.won ? BJ.won.won > 0 ? 'cheer' : BJ.won.won < 0 ? 'shrug' : 'rest' : 'rest'; else if ((t.ph === 3 || t.ph === 2) && T < BJ.stepAt + 1.8 || t.ph === 0 && T < BJ.stepAt + 2) p = 'invite'; else if (T % 4.3 < .14) p = 'blink'; BJ.pose = p;
}
// every card on the table: a name that stays the same, the card, and when it's dealt
function bjCards(t) { const l = []; t.seats.forEach((s, i) => s?.hands.forEach((h, j) => h.forEach((c, n) => l.push([`${t.no}:${i}:${j}:${n}`, c, n * 10 + i])))); Blackjack.shown(t).forEach((c, n) => l.push([`${t.no}:d:${n}`, c, n * 10 + 5])); return l }
// where everything goes. tall: a phone held upright, with my own cards big under the table
// where style.css stands the buttons in a column, edge is how far the table may reach, so they don't cover the last seat
// The room and the table behind a card game don't change, so they're painted once, at the size of the screen's own dots, and then only copied. key: what they depend on
const scenery = { k: '', c: null };
function backdrop(key, paint) {
  const k = [cv.width, cv.height, VW, ...key].join(); if (scenery.k !== k) { const c = scenery.c ||= el('canvas'); c.width = cv.width; c.height = cv.height; const q = c.getContext('2d'); q.setTransform(cv.width / VW, 0, 0, cv.height / VH, 0, 0); paint(q); scenery.k = k }
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(scenery.c, 0, 0); g.restore();
}
const behind = (q, wall) => { q.imageSmoothingEnabled = false; q.fillStyle = '#0d0b1a'; q.fillRect(0, 0, VW, VH); q.drawImage(wall, 0, 0, wall.width * 2, wall.height * 2); q.imageSmoothingEnabled = true; q.imageSmoothingQuality = 'high' };
// On a phone held upright: how much of the screen's foot the round buttons take, as big as style.css makes them, and where the table has to stop on the right.
// A closed iPhone Duo keeps a strip free there for the clock, which hangs down twice as far as the strip is wide
const cardFoot = () => 236 * (innerWidth <= 400 ? 1.04 : innerWidth <= 560 && innerHeight <= 760 ? .92 : 1.16) * (App.zoom() > 1.3 ? 1.2 : 1), cardEdge = k => VW - App.safe.right * k, clockEnd = k => App.safe.right * 2 * k;
function bjBox() {
  const k = VH / innerHeight, tall = innerHeight > innerWidth, st = App.safe.top * k, sb = App.safe.bottom * k; if (tall) { const room = VH - st - sb - cardFoot() * k, D = clamp(room * .23, 84, 150), w = Math.min(VW - 6, (room - D - 96) / Blackjack.ART.table[3] * 1200), h = w * .6375, Z = clamp(room - D - h, 80, 210), y = st + D + Math.max(0, (room - D - h - Z) * .5); return { k, tall, st, sb, D, w, h, X: (VW - w) / 2, Y: y, cw: w * .076, Z, zy: y + h } }
  const D = clamp(VH * .25, 110, 140), side = Math.max(96, 128 * Math.min(1, k)), edge = innerHeight >= 560 && innerHeight <= 820 && innerWidth / innerHeight <= 1.75 ? VW - (App.safe.right + $('bbs').offsetWidth + 20) * k : VW * 2, w = Math.min((VH - st - sb - D - 6) / .6375, VW - side * 2, (edge - side) / .93), h = w * .6375; return { k, tall, st, sb, D, w, h, X: Math.min((VW - w) / 2, edge - w * .93), Y: Math.max(st + D, VH - sb - h - 4 - Math.max(0, (VH - st - sb - D - h - 6) / 2)), cw: w * .076, Z: 0, zy: 0 };
}
const BJSEAT = [[.175, .25], [.385, .52], [.615, .52], [.825, .25]];
const bjTell = c => { const { n, soft } = Blackjack.total(c); return soft && n < 21 && BJ.t.ph < 4 ? `${n - 10} or ${n}` : String(n) };
function bjFit(s, x, y, size, c, wide, al) { g.font = `400 ${Math.round(size * 1.22)}px 'Jersey 20','Trebuchet MS',sans-serif`; const w = g.measureText(s).width; text(s, x, y, w > wide ? size * wide / w : size, c, al) }
// what a hand adds up to, always in a dark box so it can't be taken for a bet. y: its top. Bets are gold, with the chips
function bjTotal(s, x, y, size, hot, wide) { g.font = `400 ${Math.round(size * 1.22)}px 'Jersey 20','Trebuchet MS',sans-serif`; const w = Math.min(wide, Math.max(size * 1.9, g.measureText(s).width + size)), h = size + 8; g.fillStyle = hot ? '#ffd23e' : '#fff3d6'; g.fillRect(x - w / 2, y, w, h); g.fillStyle = '#141224'; g.fillRect(x - w / 2 + 2, y + 2, w - 4, h - 4); bjFit(s, x, y + size + 1.5, size, hot ? '#ffd23e' : '#ffffff', w - 8); return h }
// words on a sign, in the middle of its panel whatever size they end up. m: how far down the picture the middle of the panel is
function bjSign(n, s, x, y, w, c = '#fff3d6') {
  const [, , a, b] = Blackjack.ART[n], h = w * b / a, m = { big: .635, win: .4, bust: .4, push: .485, turn: .375 }[n], z = w * (n === 'big' ? .1 : .135), wide = w * (n === 'big' ? .56 : .66); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; Blackjack.pic(g, IMG.blackjack, n, x - w / 2, y - h / 2, w);
  const font = z => { g.font = `400 ${Math.round(z * 1.22)}px 'Jersey 20','Trebuchet MS',sans-serif` }; font(z); const fit = z * Math.min(1, wide / g.measureText(s).width); font(fit); text(s, x, y - h / 2 + h * m + g.measureText('H').actualBoundingBoxAscent / 2, fit, c);
}
function drawBJ(dt) {
  bjStep(dt); if (!BJ.t) return; const t = BJ.t, b = bjBox(), { k, tall, X, Y, w, h, cw, D } = b, im = IMG.blackjack, B = Blackjack, dots = cv.width / VW, me = bjMe(), big = 1.18, cards = (x, y, c, W) => B.card(g, im, c, x, y, W, dots);
  g.imageSmoothingEnabled = false; if (BJ.wall?.k !== VW + ',' + VH) { const c = el('canvas', { width: Math.ceil(VW / 2), height: Math.ceil(VH / 2) }), q = c.getContext('2d'), v = tall ? 1 : Math.max(1, Math.ceil(c.height / 2 / 130)); Rooms.still({ q, r: Coco.room, d: GV.d, at: [570, 0, 0], k: v, y: (Y + D * .1) / 2 }); q.fillStyle = '#0d0b1a9c'; q.fillRect(0, 0, c.width, c.height); BJ.wall = { k: VW + ',' + VH, c } } 
  { const faint = bjSure(); backdrop(['blackjack', X, Y, w, h, faint], q => { behind(q, BJ.wall.c); B.pic(q, im, 'table', X, Y, w); const lw = w * .22; q.globalAlpha = faint ? .12 : .38; q.drawImage(IMG.cocoroom, ...Coco.LOGO, X + w / 2 - lw / 2, Y + h * .35, lw, lw * .4) }); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high' }
  B.pic(g, im, 'rack', X + w * .125, Y + h * .115, w * .19); B.pic(g, im, 'tray', X + w * .7, Y + h * .115, w * .075); B.pic(g, im, 'shoe', X + w * .79, Y + h * .095, w * .095);
  // the monkey stands behind the table with hands on its edge, and turns to whoever gets a card
  { const s = D / B.FOOT, p = B.ART[BJ.pose], fly = [...BJ.cards].find(([, c]) => T > c.at - .1 && T < c.at + .3), i = fly ? fly[0].split(':')[1] : BJ.pose === 'invite' ? t.turn : 0; g.save(); g.translate(X + w / 2, Y + h * .012); if (i >= 2) g.scale(-1, 1); g.drawImage(im, ...p, -p[2] * s / 2, -B.FOOT * s, p[2] * s, p[3] * s); g.restore() }
  const from = [X + w * .8, Y + h * .2], place = (key, x, y, W) => { const c = BJ.cards.get(key); if (!c || T < c.at) return; const u = Math.min(1, (T - c.at) / .3), e = 1 - (1 - u) ** 3, f = c.flip ? Math.min(1, (T - c.flip) / .3) : 1, px = lerp(from[0], x, e), py = lerp(from[1], y, e), show = c.c !== B.DOWN && u > .55 && f > .5, z = f < 1 ? Math.abs(1 - f * 2) : u < 1 && c.c !== B.DOWN ? Math.min(1, Math.abs(u - .55) * 4) : 1; if (z < .04) return; g.save(); g.translate(px + W / 2, py); g.scale(z, 1); cards(-W / 2, 0, show ? c.c : B.DOWN, W); g.restore() }, there = key => { const c = BJ.cards.get(key); return c && T > c.at + .3 && (!c.flip || T > c.flip + .3) };
  // the dealer's cards
  { const d = B.shown(t), n = d.length, W = cw * 1.1, gap = Math.min(W * 1.08, w * .24 / Math.max(1, n - .2)), x0 = X + w * .5 - (gap * (n - 1) + W) / 2, y = Y + h * .125; d.forEach((_, i) => place(`${t.no}:d:${i}`, x0 + i * gap, y, W)); const up = d.filter((c, i) => c !== B.DOWN && there(`${t.no}:d:${i}`)); if (up.length) { const z = tall ? 13 : 15, top = y + W * 1.32 + 3; text('Dealer', X + w / 2 - 4, top + z + 1.5, z, '#fff3d6', 'right'); const s = t.open && B.natural(t.dealer) ? 'Blackjack' : bjTell(up); g.font = `400 ${Math.round(z * 1.22)}px 'Jersey 20','Trebuchet MS',sans-serif`; const bw = Math.max(z * 1.9, g.measureText(s).width + z); bjTotal(s, X + w / 2 + 4 + bw / 2, top, z, false, 200) } }
  // the seats
  const res = t.ph === 5 && bjLanded(), size = tall ? 13 : 14; BJ.hit = [];
  t.seats.forEach((s, i) => {
    const [fx, fy] = BJSEAT[i], x = X + w * fx, y = Y + h * fy, mine = s?.id === joined, W = cw * (mine ? big : 1), H = W * 1.32, on = t.ph === 3 && t.turn === i && bjLanded(), two = s?.hands.length > 1;
    if (!s || !s.bet && t.ph) { g.save(); g.strokeStyle = '#fff3d680'; g.lineWidth = 2; g.setLineDash([5, 4]); g.beginPath(); g.ellipse(x, y + cw * .75, cw * .85, cw * .62, 0, 0, 7); g.stroke(); g.restore() }
    if (!s) return text('Open', x, y + cw * .75 + 4, size - 1, '#cfeeea'); const who = bjWho(s), c = on ? '#ffd23e' : mine ? '#fff3d6' : '#e2f5f3', wide = w * .205; let foot = y + H, put = mine && bjBetting() ? BJ.bet : s.bet;
    if (!t.ph) { g.strokeStyle = '#fff3d6b0'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y + cw * .75, cw * .85, cw * .62, 0, 0, 7); g.stroke(); if (put) { B.stack(g, im, put, x, y + cw * .68, cw * .4); text(`Bet ${fine(put)}`, x, y + cw * 1.37 + 3, size, '#ffd23e') } foot = y + cw * 1.37 + 4 }
    else if (s.bet) {
      const full = two ? w * .2 : w * .15; s.hands.forEach((hd, j) => { const n = hd.length, room = two ? full * .47 : full, step = n < 2 ? 0 : Math.min(W * .47, (room - W) / (n - 1)), wd = W + step * (n - 1), cx = two ? x + (j ? 1 : -1) * full * .27 : x, ww = two ? Math.min(W, room * .8) : W, x0 = cx - (two ? ww + Math.min(ww * .47, n > 1 ? (room - ww) / (n - 1) : 0) * (n - 1) : wd) / 2, st2 = two ? n > 1 ? Math.min(ww * .47, (room - ww) / (n - 1)) : 0 : step;
        hd.forEach((_, q) => place(`${t.no}:${i}:${j}:${q}`, x0 + q * st2, y + (two ? (W - ww) : 0), ww)); const got = hd.filter((_, q) => there(`${t.no}:${i}:${j}:${q}`)); if (got.length > 1) { const hot = on && t.hand === j, r = res && B.settle(s, t.dealer).res[j]; bjTotal(got.length === 2 && !two && B.natural(got) ? 'Blackjack' : bjTell(got), cx, foot + 5, size, hot, two ? room + 6 : wide); if (hot) { g.strokeStyle = '#ffd23e'; g.lineWidth = 3; g.strokeRect(x0 - 3, y + (two ? W - ww : 0) - 3, ww + st2 * (n - 1) + 6, ww * 1.32 + 6) } if (r && !mine) { const S = { bj: ['win', 'Blackjack'], win: ['win', 'Wins'], push: ['push', 'Tie'], lose: ['bust', 'Loses'], bust: ['bust', 'Bust'] }[r.k]; bjSign(S[0], S[1], cx, y + H * .5, two ? room * 1.05 : w * .18) } } });
      const cr = cw * .32, sb = `Bet ${fine(B.stake(s))}`, sx = x + (i % 2 ? -1 : 1) * (full / 2 + Math.max(cr * 1.25, size * .27 * sb.length + 5)); if (!res || B.settle(s, t.dealer).back) { const cy = y + cr * (two ? 2 : 1.3); B.stack(g, im, B.stake(s), sx, cy, cr); text(sb, sx, cy + cr + size, size - 1, '#ffd23e') } foot += size + 13;
    }
    bjFit(who.name, x, foot + size + 1, size, c, wide); if (on && !mine) bjSign('turn', `${who.name}'s turn`, x, y - w * .035, w * .2); else if (!t.ph && !s.bet && !(mine && bjBetting()) && bjHuman(s)) text('Betting…', x, y + cw * .8, size - 1, '#cfeeea');
  });
  // what's going on, in the middle of the cloth
  const mid = X + w / 2, my = bjMyTurn(), anyBet = t.seats.some(s => bjHuman(s) && s.bet), left = Math.ceil((t.ph === 0 ? B.BETS : t.ph === 2 ? B.SURE : B.TURN) - BJ.clock), tick = bjLive() && (t.ph === 0 ? anyBet : t.ph === 3 ? my : bjSure()) && left <= (t.ph === 3 ? 10 : 15) ? Math.max(0, left) : null;
  const note = !me ? 'Finding you a seat…' : bjSure() ? 'Insurance?' : bjBetting() ? tick != null ? `Bets close in ${tick}` : 'Place your bet' : t.ph === 0 ? tick != null ? `Dealing in ${tick}` : 'Good luck!' : my && tick != null ? `${tick} seconds left` : !me.bet ? 'You\'re in the next hand' : ''; const ny = Y + h * (bjSure() ? .415 : .515); if (note) text(note, mid, ny, tall ? 17 : 19, tick != null && tick <= 5 ? '#ffa24d' : '#ffd23e');
  if (bjSure()) text(`Costs ${fine(B.cover(me.bet))}, pays 2 to 1`, mid, ny + (tall ? 15 : 18), 12); if (my) { const [fx, fy] = BJSEAT[BJ.seat]; if (tick == null) bjSign('turn', 'Your turn', X + w * fx, Y + h * fy - w * .036 + Math.sin(T * 5) * 2, w * .18) }
  const coin = (x, y, s, al) => text(`Coins ${fine(P.coins - BJ.pend)}`, x, y, s, '#ffd23e', al);
  // my own part: the chips to bet with, or my cards again, big, on a phone held upright
  const chips = (list, r) => list.forEach(([x, y], i) => { const v = B.CHIPS[i], ok = BJ.bet + v <= Math.min(P.coins, B.TOP) || BJ.bet < Math.min(P.coins, B.TOP) && i === 0; g.globalAlpha = ok ? 1 : .4; B.chip(g, im, i, x, y, r); g.globalAlpha = 1; BJ.hit.push({ x, y, r, i }) });
  if (tall) {
    const zy = b.zy, Z = b.Z; if (bjBetting()) { const r = Math.min(31, Z * .24); text(BJ.bet ? `Your bet: ${fine(BJ.bet)}` : 'Tap the chips to bet', mid, zy + 22, 19, BJ.bet ? '#ffd23e' : '#fff3d6'); chips(B.CHIPS.map((_, i) => [VW / 2 + (i - 2.5) * Math.min(70, VW / 6.2), zy + 34 + r]), r); coin(mid, Math.min(zy + Z - 2, zy + 34 + r * 2 + 24), 16) }
    else if (me?.bet && t.ph) { const two = me.hands.length > 1, W = Math.min(two ? 60 : 80, (Z - 40) / 1.32), H = W * 1.32; me.hands.forEach((hd, j) => { const lots = hd.filter((_, q) => there(`${t.no}:${BJ.seat}:${j}:${q}`)), n = lots.length; if (!n) return; const room = two ? VW * .44 : VW * .8, step = n < 2 ? 0 : Math.min(W * 1.06, (room - W) / (n - 1)), cx = two ? VW * (j ? .75 : .25) : mid, x0 = cx - (W + step * (n - 1)) / 2, hot = my && t.hand === j; if (hot && two) { g.fillStyle = '#ffd23e'; g.fillRect(x0 - 4, zy + 26, W + step * (n - 1) + 8, H + 8) } lots.forEach((c, q) => cards(x0 + q * step, zy + 30, c, W)); if (n > 1) bjTotal(!two && B.natural(lots) ? 'Blackjack!' : `You have ${bjTell(lots)}`, cx, zy + (two ? 1 : -2), two ? 15 : 17, hot, room) }) }
    if (!bjBetting()) { coin(18 * k, VH - b.sb - 60 * k, 18, 'left'); if (me?.bet && t.ph) text(`Your bet ${fine(B.stake(me))}`, 18 * k, VH - b.sb - 60 * k - 24, 18, '#ffd23e', 'left') }
  } else {
    const lx = X / 2, ch = VH - b.sb; if (bjBetting()) { const r = Math.min(34, X / 4.5, VH / 16), top = ch - 30 - r * 6.6; bjFit(BJ.bet ? `Your bet: ${fine(BJ.bet)}` : 'Tap to bet', lx, top - r - 8, 17, BJ.bet ? '#ffd23e' : '#fff3d6', X - 14); chips(B.CHIPS.map((_, i) => [lx + (i % 2 ? 1 : -1) * r * 1.08, top + r * .1 + Math.floor(i / 2) * r * 2.2]), r) } coin(lx, ch - 14, 17); if (me?.bet && t.ph) bjFit(`Your bet ${fine(B.stake(me))}`, lx, ch - 37, 17, '#ffd23e', X - 14);
  }
  // how it went for me
  if (BJ.won?.at && t.ph === 5) { const o = BJ.won, r = o.res, one = r.length === 1, n = o.won, u = Math.min(1, (T - o.at) / .25), k2 = one ? r[0].k : n > 0 ? 'win' : n < 0 ? 'lose' : 'push', s = (one && !o.ins ? bjWant(k2) : n > 0 ? 'You win' : n < 0 ? 'Dealer wins' : 'You broke even') + (n > 0 ? ` +${fine(n)}` : n < 0 ? ` ${fine(n)}`.replace('-', '−') : ''), v = clamp((T - o.at - 2.3) / .3, 0, 1), W = lerp((k2 === 'bj' ? w * .72 : w * .56) * (.6 + .4 * (1 - (1 - u) ** 3)), w * .33, v); bjSign(k2 === 'bj' ? 'big' : { win: 'win', push: 'push', lose: 'bust', bust: 'bust' }[k2], s, mid, Y + h * .43, W) }
}
function bjPrompt() {
  const on = !panelKind, my = bjMyTurn(), t = BJ.t, s = bjMe(); padShow(on); $('joy').className = 'gone'; $('bbs').className = 'duo';
  if (bjBetting()) { padSet('b1', 'Deal', 0, 'deal', BJ.bet ? 'go' : 'dim'); padSet('b2', 'Clear', 0, 'nobet', BJ.bet ? '' : 'dim'); padSet('b3', 'Rules', 0, 'odds', '') }
  else if (bjSure()) { padSet('b1', 'Insure', 0, 'insure', ''); padSet('b2', 'No', 0, 'stand', ''); $('b3').hidden = true }
  else if (my) { const c = Blackjack.can(s, t.hand, P.coins); padSet('b1', 'Hit', 0, 'hit', ''); padSet('b2', 'Stand', 0, 'stand', ''); padSet('b3', 'Double', 0, 'double', c.dbl ? '' : 'dim'); padSet('b4', 'Split', 0, 'split', c.split ? '' : 'dim'); $('b4').hidden = !on }
  else { $('b2').hidden = $('b3').hidden = true; if (t.ph === 5) padSet('b1', `Next in ${bjNextIn()}`, 0, 'deal', bjNextOk() ? 'go' : 'dim'); else $('b1').hidden = true }
  setText($('bBack'), 'Leave'); $('bBack').hidden = !on; $('bBox').hidden = true; setText($('hint'), '');
}
// friends who aren't here hear once that a table has opened
function bjInvites() { if (BJ.t && (scene !== 'garage' || !atCoco())) clearBJ(); if (panelKind === 'bj' && !BJ.t && BJ.list !== bjList()) bjMenu(); for (const o of playing()) { if (!bjTable(o) || bjFull(o.bj.t)) continue; const key = o.id + '@' + o.joined; if ((BJ.heard ??= new Map()).get(key) > T) continue; BJ.heard.set(key, T + 600); if (bjOn()) continue; toast(`${o.name} is playing blackjack at Coco's, and there's a seat for you.`, 5000); tune([659, 784]) } }

// ---------- Texas Hold'em at Coco's ----------
// poker.js has the rules, the computer players, the pictures and how hidden cards stay hidden. As at blackjack, whoever sits down first runs the table, friends share their choices, and everyone's own page
// takes and pays their own coins, never more than they chose to put in. You play with your own coins, up to Poker.TOP a hand. If the one running it leaves, bets go back and the next friend runs it
const TH = { t: null, host: true, boss: null, room: 0, cpu: false, seat: 0, key: null, safe: new Map(), hid: [], mine: [], mineFor: '', purse: {}, wins: {}, bid: 0, sure: 0, away: false, slow: 0, cap: 0, round: 0, staked: 0, paid: true, pend: 0, won: null, wait: 0, clock: 0, gone: new Map(), lost: 0, at: 0, step: 0, stepAt: 0, cards: new Map(), land: 0, hit: [], pose: 'rest', out: [0, 0, 0], bets: [], flew: [], ph: 0, res: null };
const thOn = () => scene === 'garage' && !!TH.t, thTable = o => o.scene === 'garage' && o.th.ph === 1 && o.th.room === o.joined, thMe = () => TH.t?.seats.find(s => s?.id === joined), thLive = () => !!TH.t?.seats.some(s => bjHuman(s) && s.id !== joined), thFull = t => t.seats.every(s => bjHuman(s) && s.id !== joined);
const thLanded = () => T > TH.land + .12, thMyTurn = () => thOn() && thLanded() && TH.t.turn >= 0 && TH.t.seats[TH.t.turn]?.id === joined && TH.out[0] !== TH.t.step && TH.round === TH.t.no, thList = () => playing().filter(thTable).map(o => o.id + thFull(o.th.t)).join();
const cardsOn = () => bjOn() || thOn() || rlOn() || crOn() || pwOn(), cardPress = n => pwOn() ? pwPress(n) : crOn() ? crPress(n) : rlOn() ? rlPress(n) : thOn() ? thPress(n) : bjPress(n), cardChip = i => pwOn() ? pwChip(i) : crOn() ? crChip(i) : rlOn() ? rlChip(i) : thOn() ? thChip(i) : bjChip(i), leaveCards = () => pwOn() ? leavePW() : crOn() ? leaveCR() : rlOn() ? leaveRL() : thOn() ? leaveTH() : leaveBJ();      // roulette and craps share the card tables' buttons and keys
function thMenu() {
  if (panelKind && panelKind !== 'poker' || !atCoco() || cardsOn()) return; if (!panelKind) tone(520); const open = playing().filter(thTable), full = o => thFull(o.th.t); TH.list = thList();
  show('poker', el('div', { cls: 'win' }, el('h2', {}, 'Texas Hold\'em'), ...open.map(o => el('div', { cls: 'rowb' }, el('button', { cls: 'grow', disabled: full(o), on: () => joinTH(o) }, full(o) ? `${o.name}'s table is full` : `Join ${o.name}'s table`))),
    open.length > 0 && el('h3', {}, 'Start another table'), el('div', { cls: 'rowb' }, el('button', { cls: 'grow' + (open.length ? ' alt' : ''), on: () => openTH(true) }, 'With computer players'), el('button', { cls: 'alt grow', on: () => openTH(false) }, 'Just friends')), el('p', { cls: 'soft' }, 'The table seats six. Friends can sit down at any time, and take a computer player\'s seat if it\'s full.'), ...thRules(), el('div', { cls: 'rowb' }, el('button', { cls: 'alt', on: hide }, 'Back to Coco\'s'))));
}
const THORDER = [['Straight flush', 'five in a row, all one suit'], ['Four of a kind', ''], ['Full house', 'three of one and two of another'], ['Flush', 'five of one suit'], ['Straight', 'five in a row'], ['Three of a kind', ''], ['Two pair', ''], ['Pair', ''], ['High card', 'when nobody has any of these']];
const thRules = () => [el('h3', {}, 'What beats what'), el('ol', { cls: 'beats' }, ...THORDER.map(([a, b]) => el('li', {}, a, b && el('small', {}, b)))), el('h3', {}, 'How to play'), el('p', { cls: 'soft' }, 'Everyone gets two cards only they can see. Five more go face up in the middle for everyone: three, then one, then one. The best five cards out of your seven win the pot.'),
  el('p', { cls: 'soft' }, `You bet before and after each time cards come out. Check costs nothing, Call matches the bet, and Raise makes it bigger: tap the chips to pick how much. Fold gives up the hand. If everyone else folds, you win without showing your cards. Two players start each hand by putting in ${Poker.SMALL} and ${Poker.BIG}, and the D shows whose turn it is to go last.`),
  el('p', { cls: 'soft' }, `You play with your own coins, at most ${Poker.TOP} a hand. If you go all in with less than the others, you can only win that much from each of them. Leaving in the middle of a hand gives up what you put in. Everyone\'s cards are shuffled the same way, and the computer players can\'t see yours. These are game coins, and they can\'t be bought or cashed in.`), cpuRule()];
const thHelp = () => { if (panelKind || !thOn()) return; tone(520); show('poker', el('div', { cls: 'win' }, el('h2', {}, 'Texas Hold\'em'), ...thRules(), el('div', { cls: 'rowb' }, el('button', { on: hide }, 'Back to the table')))) };
function thSit(t, o) {                                      // o: the friend who runs the table, or nobody when I do
  clearPool(); clearDarts(); Object.assign(TH, { t, host: !o, boss: o ? { id: o.id, name: o.name } : null, room: o ? o.joined : joined, key: null, safe: new Map(), hid: [], mine: [], mineFor: '', purse: {}, wins: {}, bid: 0, sure: 0, away: false, slow: 0, cap: 0, round: 0, staked: 0, paid: true, pend: 0, won: null, wait: 1, clock: 0, gone: new Map(), lost: 0, at: T, step: 0, stepAt: T, cards: new Map(), land: 0, out: [0, 0, 0], bets: [], flew: [], ph: t.ph, res: null });
  standAt(Coco.SEATS6[0], Coco.POKERZ + 27); if (panelKind) hide(); $('toasts').replaceChildren(); Poker.keys().then(k => { if (TH.t) TH.key ??= k }).catch(() => {}); tune([523, 659, 784], .07);
}
function openTH(cpu) { if (!atCoco() || cardsOn()) return; if (P.coins < Poker.BIG) return thBroke(); TH.cpu = cpu; thSit(Poker.table(joined)); if (cpu) thFill() }
function joinTH(o) { if (!atCoco() || cardsOn() || !thTable(o)) return; if (P.coins < Poker.BIG) return thBroke(); thSit(o.th.t, o) }
function thBroke() { tone(180, .2); toast(`You need at least ${Poker.BIG} coins to play a hand. Catch some fish or play a game to earn more.`, 4500) }
function clearTH() { cpuKeep(TH, true); Object.assign(TH, { t: null, wins: {}, boss: null, room: 0, key: null, safe: new Map(), hid: [], mine: [], hit: [], cards: new Map(), staked: 0, paid: true, pend: 0, won: null }) }
function leaveTH(why, sure) {
  if (!TH.t) return; if (!why && !sure && TH.staked && !TH.paid && TH.t.ph < 5 && !thMe()?.fold) return show('poker', el('div', { cls: 'win' }, el('h2', {}, 'Leave in the middle of a hand?'), el('p', {}, `You'd lose the ${fine(TH.staked)} ${TH.staked === 1 ? 'coin' : 'coins'} you put in.`), el('div', { cls: 'rowb' }, el('button', { on: hide }, 'Keep playing'), el('button', { cls: 'alt', on: () => leaveTH('', true) }, 'Leave the table'))));
  const up = cpuSay(TH); clearTH(); if (panelKind === 'poker') hide(); hud(); toast(why || 'You left the poker table.', 4000); if (up) toast(up, 6000);
}
// A computer player whose rider has the name of a real player who's offline plays for them (Erick's ask: Hold'em 2026-12-29, the other tables a day later). What it's ahead by when the match ends is theirs, not counting coins it brought.
// If it's behind, nothing happens to them. A match lasts from when I sit down until I leave. It's written down after every hand, spin or roll, so closing the page doesn't lose it.
// G: the table (TH, BJ, PW, RL or CR). Only whoever runs it keeps count. G.wins: a computer player's name, and what it's ahead by (won)
const cpuName = id => AVATARS[cpuRider(id)].name, CPUMOST = 3000, cpuAhead = w => clamp(w.won, 0, CPUMOST);      // CPUMOST: the most that can wait for a player from all tables together, until they come and collect it (Erick's ask, 2026-12-30). The database takes up to 10,000 a match
function cpuWon(G, name, n) {
  if (!G.host) return; let w = G.wins[name]; if (!w) { w = G.wins[name] = { name, id: null, won: 0, n: 0, k: 0, place: 0, off: false }; w.line = Store.owner(name).then(o => { if (o && o !== Store.uid && !Net._all[o]) w.id = o; else w.off = true }) } w.won += n;
}
function cpuKeep(G, end) {
  if (!G.host || !P) return; for (const w of Object.values(G.wins)) {
    const n = cpuAhead(w); if (w.off || !(n !== w.n || end && w.k)) continue; w.n = n; const c = { n, k: ++w.k, f: P.name, s: sess, ...(end ? { d: true } : {}) };
    // the first time, a place that's still taken is refused, so try another
    w.line = w.line.then(async () => { if (w.off) return; for (let i = 0; i < (c.k === 1 ? 6 : 1); i++) { if (c.k === 1) w.place = Math.floor(Math.random() * 100); if (await Store.leaveCoins(w.id, w.place, c)) return } w.off = true });
  }
}
// what they won, to say when I leave. Ask before the table is cleared
function cpuSay(G) { const up = Object.values(G.wins).filter(w => w.id && cpuAhead(w) > 0), l = up.map(w => `${w.name} won ${fine(cpuAhead(w))}`); return l.length ? `${l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l.at(-1) : l[0]} ${l.length === 1 && cpuAhead(up[0]) === 1 ? 'coin' : 'coins'}, waiting for them when they play next.` : '' }
const cpuRule = () => el('p', { cls: 'soft' }, 'A computer player with the name of a real player who isn\'t playing right now plays for them: they keep what it wins at your table, and never lose anything. Up to ' + fine(CPUMOST) + ' coins can wait for them, from all tables together, until they come back and collect them.');
// what computer players won for me while I was away. A match counts as over when its table said so, or when whoever ran it is gone or has done nothing for a while
// Nobody else can see how much is waiting for me, so it's here that all of it together is held to CPUMOST. left: how much of that is still free. Once it's used up, whatever else is waiting goes, and once nothing is waiting it starts over
const WON = { at: 0, busy: false, left: CPUMOST };
async function wonStep() {
  if (!P || WON.busy || T < WON.at || scene !== 'ride' || panelKind) return; WON.at = T + 3; const id = pid, got = [], full = !WON.left, fresh = () => { if (!Object.keys(Store.won).length) WON.left = CPUMOST }; let n = 0; fresh();
  for (const [from, l] of Object.entries(Store.won)) for (const [place, w] of Object.entries(l || {})) { const age = Net.now() - w.t; if (full || w.d || age > 6e5 || age > 12e4 && !Net._all[from]?.[w.s]) got.push([from, place, w]) }
  if (!got.length) return; WON.busy = true; const who = new Set();
  try { for (const [from, place, w] of got) if (await Store.takeCoins(id, from, place) && pid === id) { const c = clamp(Math.floor(w.n) || 0, 0, WON.left); WON.left -= c; P.coins = Math.min(1e7, P.coins + c); n += c; if (c) { who.add(Names.show(w.f)); save() } } } finally { WON.busy = false }
  if (!n || pid !== id) return; hud(); tune([659, 784, 988, 1319]); toast(`While you were away, your computer player won ${fine(n)} ${n === 1 ? 'coin' : 'coins'} for you at ${who.size === 1 ? [...who][0] + '\'s table in Coco\'s' : 'Coco\'s'}!${WON.left ? '' : ` That's the most that can wait for you.`}`, 10000); fresh();
}
// computer players in the empty seats, no two alike. They bring 300 coins, and more when they run out
function thFill() { const t = TH.t, used = new Set(t.seats.filter(Boolean).map(s => bjWho(s).av)); for (const i of [2, 4, 1, 5, 3, 0]) { if (t.seats[i]) continue; const av = cpuNext(...used); if (!av) return; used.add(av); t.seats[i] = Poker.seat(CPUID.indexOf(av) + 1) } }
// what I share. While I'm in a hand my coins count what I have in it, so the number doesn't change until the hand is over
const thChips = () => TH.away ? 0 : Math.min(Poker.TOP, P.coins + (TH.paid ? 0 : TH.staked));
function thOut() { if (scene !== 'garage' || !TH.t) return { 'i0': 0 }; return TH.host ? Poker.pack(TH.t, joined, TH.key?.pub, TH.hid) : Poker.guest(TH.room, TH.key?.pub, TH.out, thChips(), TH.t.no) }
// the secret I share with one other player, worked out once
function thSafe(id, pub) { const k = pub.join(), had = TH.safe.get(id); if (had?.k === k || !TH.key || !pub.some(Boolean)) return had?.k === k ? had.s : null; const e = { k, s: null }; TH.safe.set(id, e); Poker.secret(TH.key.own, pub).then(s => { e.s = s }).catch(() => {}); return null }
function thChoose(what, to = 0) {
  const t = TH.t, s = thMe(), ok = Poker.can(t, s), all = what === 4; if (all) { what = ok.raise ? 3 : 1; to = ok.to } if (what === 1) TH.cap = s.put + ok.owe; if (what === 3) TH.cap = s.put + to - s.bet; TH.out = [t.step, what, to]; TH.slow = 0; TH.sure = 0; if (TH.host) { Poker.act(t, what, to); TH.clock = 0; if (t.turn < 0) TH.wait = .8 }
}
// the four round buttons. n: 1 the red one, then 2, 3 and 4
function thPress(n) {
  if (!thOn() || panelKind || T < (TH.next || 0)) return; const t = TH.t, s = thMe(); TH.next = T + .25;
  if (!thMyTurn()) { if (n === 3) return thHelp(); if (n !== 1) return; if (TH.away) { TH.away = false; TH.slow = 0; return tone(660, .08) } if (thNextOk()) { TH.wait = 0; return tone(660, .08) } if (thAddOk()) { TH.cpu = true; thFill(); tone(620, .1) } return }
  const ok = Poker.can(t, s); App.buzz(12);
  if (n === 1) { tone(ok.check ? 440 : 587, .07); return thChoose(1) } if (n === 2) { if (ok.check) { tone(180, .12); return toast('You can check for free, so there\'s no need to fold.', 2500) } tone(330, .1); return thChoose(2) }
  if (!ok.raise) { tone(180, .12); return toast(s.shut ? 'You can only call this one, because the last raise was too small.' : s.left <= ok.owe ? 'You don\'t have enough coins left to raise.' : 'Nobody is left who could answer a raise.', 3000) }
  if (n === 3) { tone(700, .08); return thChoose(3, clamp(TH.bid, ok.from, ok.to)) } if (T > TH.sure) { TH.sure = T + 4; return tone(520, .08) } tune([523, 784], .06); thChoose(4);
}
const thNextOk = () => TH.host && !thLive() && TH.t.ph === 5 && !!TH.won?.at || TH.host && !thLive() && TH.t.ph === 5 && !thMe()?.in, thAddOk = () => TH.host && TH.t.ph === 0 && TH.t.seats.filter(Boolean).length < 2;
// the chips make the raise bigger. The last one, crossed out, puts it back to the smallest
function thChip(i) { if (!thMyTurn() || panelKind) return; const ok = Poker.can(TH.t, thMe()), v = Blackjack.CHIPS[i + 1]; if (!ok.raise || i > 5) return; TH.bid = i > 4 ? ok.from : Math.min(ok.to, clamp(TH.bid, ok.from, ok.to) + v); tone(i > 4 ? 300 : 700 + i * 60, .05, .06, 'triangle'); App.buzz(8) }
cv.addEventListener('pointerdown', e => { if (!thOn() || panelKind) return; const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * VW / r.width, y = (e.clientY - r.top) * VH / r.height, c = TH.hit.find(c => Math.hypot(c.x - x, c.y - y) < c.r * 1.12); if (c) thChip(c.i) });
// running the table
function thHost(dt) {
  const t = TH.t, all = playing().filter(o => o.scene === 'garage' && o.th.ph === 2 && o.th.room === joined), by = id => all.find(o => o.joined === id); TH.wait -= dt; for (const o of all) thSafe(o.joined, o.th.pub); if (panelKind && !thLive()) return;
  // friends who sit down or go. One who's gone keeps the seat until the hand is over, and checks or folds
  t.seats.forEach((s, i) => { if (!bjHuman(s) || s.id === joined) return; if (by(s.id)) return TH.gone.delete(s.id); const n = (TH.gone.get(s.id) || 0) + dt; TH.gone.set(s.id, n); if (n > 4 && t.ph === 0) { t.seats[i] = null; TH.gone.delete(s.id); if (TH.cpu) thFill() } });
  for (const o of all) if (!t.seats.some(s => s?.id === o.joined)) { let i = [3, 1, 5, 2, 4, 0].find(i => !t.seats[i]); if (i == null && t.ph === 0) i = [3, 1, 5, 2, 4, 0].find(i => !bjHuman(t.seats[i])); if (i != null) { t.seats[i] = Poker.seat(o.joined); toast(`${o.name} sat down.`); tone(620, .1); if (t.ph === 0) TH.wait = Math.max(TH.wait, .8) } }
  if (t.ph === 0) {
    const chips = t.seats.map(s => !s ? 0 : s.id === joined ? thChips() : bjHuman(s) ? TH.safe.get(s.id)?.s && !(TH.gone.get(s.id) > 1) ? by(s.id)?.th.chips || 0 : 0 : TH.purse[s.id] >= 50 ? Math.min(Poker.TOP, TH.purse[s.id]) : TH.purse[s.id] = 300);
    if (chips.filter(n => n >= Poker.BIG).length < 2 || !t.seats.some((s, i) => bjHuman(s) && chips[i] >= Poker.BIG)) TH.wait = Math.max(TH.wait, .3); if (TH.wait > 0) return; Poker.deal(t, chips); TH.clock = 0; TH.hid = []; const no = t.no;
    t.seats.forEach((s, i) => { const k = s?.in && s.id !== joined && bjHuman(s) && TH.safe.get(s.id)?.s; if (k) { const c = s.cards; Poker.pad(k, joined, no, i).then(p => { if (TH.t === t && t.no === no) TH.hid[i] = Poker.hide(c, p) }).catch(() => {}) } }); return;
  }
  if (TH.wait > 0 || !thLanded()) return;
  if (t.ph === 5) { t.seats = t.seats.map(s => s && Poker.seat(s.id)); t.board = []; t.ph = 0; t.step++; t.high = 0; TH.wait = .5; return }
  if (Poker.over(t)) { Poker.finish(t); TH.wait = Poker.lone(t) ? Poker.SHOW : Poker.SHOWDOWN; return }
  if (t.turn < 0) { const run = Poker.runout(t); if (run && Poker.still(t).some(s => !s.open)) { Poker.reveal(t); TH.wait = 1.4; return } Poker.street(t); TH.clock = 0; TH.wait = run ? 1.3 : t.turn < 0 ? .8 : 0; return }
  const s = t.seats[t.turn], step = t.step, o = by(s.id), done = () => { TH.clock = 0; if (t.turn < 0) TH.wait = .8 }; TH.clock += dt;
  if (!bjHuman(s)) { if (TH.clock > (Poker.still(t).some(bjHuman) ? .95 : .35)) { const [what, to] = Poker.think(t); if (!Poker.act(t, what, to)) Poker.act(t, 1); done() } return }
  if (o && o.th.step === step && Poker.act(t, o.th.what, o.th.to)) return done();
  if ((TH.gone.get(s.id) || 0) > 4 || thLive() && TH.clock > Poker.TURN + (s.id === joined ? 0 : 1.5)) { Poker.act(t, Poker.can(t, s).check ? 1 : 2); done() }
}
// sitting at a friend's table
function thGuest(dt) {
  const o = playing().find(o => o.id === TH.boss.id), ok = !!o && thTable(o) && o.joined === TH.room;
  if (ok) {
    TH.lost = 0; const was = TH.t.step; TH.t = o.th.t; TH.clock = was !== TH.t.step ? 0 : TH.clock + dt; const i = TH.t.seats.findIndex(s => s?.id === joined), key = `${TH.t.no}:${o.th.hid[i]}`, safe = thSafe(o.joined, o.th.pub);
    if (i < 0) { if (TH.at + 8 < T && TH.t.seats.every(bjHuman)) return leaveTH(`${o.name}'s table is full.`) } else TH.at = T;
    if (i >= 0 && o.th.hid[i] && safe && TH.mineFor !== key) { TH.mineFor = key; Poker.pad(safe, TH.room, TH.t.no, i).then(p => { if (TH.mineFor === key) { TH.mine = Poker.show(o.th.hid[i], p); TH.mineNo = +key.split(':')[0] } }).catch(() => {}) } if (TH.t.ph && T > TH.stepAt + 50) TH.lost = 9;
  } else TH.lost += dt; if (TH.lost < (o && !ok ? .6 : 5)) return;
  // the one running it is gone: bets go back, and the friend in the lowest seat runs the table from here
  const t = TH.t, was = TH.boss.name, back = TH.paid ? 0 : TH.staked, rest = t.seats.filter(s => bjHuman(s) && s.id !== TH.room), first = rest[0]; if (back) { P.coins = Math.min(1e7, P.coins + back); TH.staked = 0; TH.paid = true; save(); hud() } const note = `${was} left the table.${back ? ' Your bet is back.' : ''}`;
  if (!first || !thMe()) return leaveTH(note); Object.assign(TH, { lost: -4, won: null, pend: 0, clock: 0, cards: new Map(), land: 0, mine: [], mineFor: '', hid: [], flew: [], bets: [] }); toast(note, 4000);
  if (first.id === joined) { TH.host = true; TH.room = joined; TH.boss = null; TH.wait = 2; TH.cpu = t.seats.some(s => s && !bjHuman(s)); TH.t = { ...Poker.table(joined, t.no + 1), btn: t.btn, step: t.step + 1, seats: t.seats.map(s => s && s.id !== TH.boss?.id && (!bjHuman(s) || rest.includes(s)) ? Poker.seat(s.id) : null) }; for (const s of rest) if (s.id !== joined) TH.gone.set(s.id, -6) }
  else { const q = playing().find(o => o.joined === first.id); if (!q) return leaveTH(note); TH.boss = { id: q.id, name: q.name }; TH.room = q.joined; TH.at = T }
}
// my coins: what I put in goes as I put it in, and what I win comes at the end. Never more than the blinds or what I chose myself
function thMoney() {
  const t = TH.t, s = thMe(); if (!s) return; const i = t.seats.indexOf(s);
  if (TH.round !== t.no && !TH.paid) { TH.paid = true; TH.staked = 0; toast('That hand ended while you were away, so what you put in is gone.', 5000) }
  if (t.ph && t.ph < 5 && TH.round !== t.no && s.in) Object.assign(TH, { round: t.no, staked: 0, paid: false, won: null, cap: Poker.BIG });
  if (TH.round !== t.no || TH.paid || s.put > TH.cap) return; const due = s.put - TH.staked; if (due > 0) { P.coins = Math.max(0, P.coins - due); TH.staked += due; save(); hud(); tone(900, .04, .06, 'triangle'); tone(1200, .04, .05, 'triangle', .06) }
  if (t.ph === 5 && TH.res) { const back = TH.res.r.back[i]; TH.paid = true; TH.won = { n: back - s.put, got: TH.res.r.won[i], fold: s.fold, at: 0 }; TH.pend = back; if (back) { P.coins = Math.min(1e7, P.coins + back); save() } if (s.put) dailyDid({ play: 'card' }); }
}
// a seat's two cards as I may see them: mine, or anyone's at the showdown. The one running the table is never shown the rest
const thHole = i => { const t = TH.t, s = t.seats[i], D = Poker.DOWN; return !s?.in || s.fold && s.id !== joined ? [] : s.open && !s.cards.includes(D) ? s.cards : s.id !== joined ? [D, D] : TH.host ? s.cards : TH.mineNo === t.no && TH.mine.length ? TH.mine : [D, D] };
function thStep(dt) {
  TH.host ? thHost(dt) : thGuest(dt); const t = TH.t; if (!t) return; if (t.ph !== 5) TH.res = null; else if (TH.res?.no !== t.no) { TH.res = { no: t.no, r: Poker.settle(t) }; if (TH.host) { t.seats.forEach((s, i) => { if (s?.in && !bjHuman(s)) { const n = TH.res.r.back[i] - s.put; TH.purse[s.id] += n; cpuWon(TH, cpuName(s.id), n) } }); cpuKeep(TH) } }
  const i = t.seats.findIndex(s => s?.id === joined); if (i >= 0) { TH.seat = i; GV.x = Coco.SEATS6[i] } thMoney();
  // chips slide to the middle when a round of betting is over
  if (TH.ph !== t.ph) { if (t.ph > 1 || !t.ph) TH.bets.forEach((n, j) => { if (n && t.ph) TH.flew.push({ i: j, n, at: T }) }); TH.ph = t.ph } TH.bets = t.seats.map(s => s?.in && t.ph < 5 ? s.bet : 0); TH.flew = TH.flew.filter(f => T < f.at + .4);
  if (TH.step !== t.step) { TH.step = t.step; TH.stepAt = T; TH.sure = 0; if (t.turn >= 0 && t.seats[t.turn]?.id === joined) { TH.bid = Poker.can(t, t.seats[t.turn]).from; if (t.ph > 1 || TH.round === t.no) tune([659, 880], .07) } }
  // someone who lets their time run out twice in a row sits out until they say they're back
  if (t.turn >= 0 && t.seats[t.turn]?.id === joined && thLive() && TH.clock > Poker.TURN - .3 && TH.late !== t.step && TH.out[0] !== t.step) { TH.late = t.step; if (++TH.slow > 1) TH.away = true }
  // cards come from the dealer one after another
  const now = new Set(), add = [], order = [1, 2, 3, 4, 5, 6].map(n => (t.btn + n) % 6), list = []; for (let n = 0; n < 2; n++) for (const j of order) { const c = thHole(j)[n]; if (c) list.push([`${t.no}:${j}:${n}`, c]) } t.board.forEach((c, n) => list.push([`${t.no}:b:${n}`, c]));
  for (const [key, c] of list) { now.add(key); const k = TH.cards.get(key); if (!k) add.push([key, c]); else if (k.c !== c) { if (k.c === Poker.DOWN) { k.flip = T; tone(520, .05, .06, 'triangle'); if (key.split(':')[1] !== String(TH.seat)) TH.land = Math.max(TH.land, T + .3) } k.c = c } }
  for (const k of TH.cards.keys()) if (!now.has(k)) TH.cards.delete(k); let at = T; for (const [key, c] of add) { TH.cards.set(key, { c, at, flip: 0, rung: false }); TH.land = at + .3; at += key.includes(':b:') ? .2 : .09 }
  for (const k of TH.cards.values()) if (!k.rung && T > k.at) { k.rung = true; tone(240 + Math.random() * 60, .05, .07, 'sawtooth', 0, 160) }
  if (TH.won && !TH.won.at && thLanded()) { const w = TH.won; w.at = T; TH.pend = 0; hud(); if (w.got) { tune(w.n > 199 ? [523, 659, 784, 1047, 1319] : [523, 659, 784], .08); App.buzz(w.n > 199 ? [60, 40, 120] : 25) } else if (w.n < 0 && !w.fold) tune([330, 262], .12) }
  const flying = [...TH.cards.values()].some(k => T > k.at - .1 && T < k.at + .3); TH.pose = flying ? 'reach' : t.ph === 5 && TH.won?.at ? TH.won.got ? 'cheer' : TH.won.n < 0 && !TH.won.fold ? 'shrug' : 'rest' : t.turn >= 0 && T < TH.stepAt + 1.2 ? 'invite' : T % 4.3 < .14 ? 'blink' : 'rest';
}
// Where everything goes, in parts of the table. The view turns so I always sit at the bottom left, and the rest go around from there the way the cards do.
// p: a seat's name plate, its cards right above it. b: its bet. d: the dealer button beside it
const THWIDE = [{ p: [.29, .915], b: [.45, .735], d: [.165, .8] }, { p: [.085, .56], b: [.245, .525], d: [.2, .66] }, { p: [.235, .165], b: [.3, .335], d: [.345, .17] }, { p: [.765, .165], b: [.7, .335], d: [.655, .17] }, { p: [.915, .56], b: [.755, .525], d: [.8, .66] }, { p: [.71, .915], b: [.585, .735], d: [.835, .8] }];
const THTALL = [{ p: [.22, .93], b: [.4, .82], d: [.42, .905] }, { p: [.145, .625], b: [.39, .625], d: [.33, .55] }, { p: [.16, .175], b: [.39, .2], d: [.36, .12] }, { p: [.84, .175], b: [.61, .2], d: [.64, .12] }, { p: [.855, .625], b: [.61, .625], d: [.67, .55] }, { p: [.78, .93], b: [.6, .82], d: [.58, .905] }];
function thBox() {
  const k = VH / innerHeight, tall = innerHeight > innerWidth, st = App.safe.top * k, sb = App.safe.bottom * k;
  if (tall) { const room = VH - st - sb - cardFoot() * k, D = clamp(room * .19, 66, 140), Z = clamp(room * .2, 100, 150), edge = cardEdge(k), w = Math.min(edge - 8, 620), h = Math.min(room - D - Z, w * 1.12), y = st + D + Math.max(0, (room - D - Z - h) * .4); return { k, tall, st, sb, D, w, h, X: (edge - w) / 2, Y: y, cw: Math.min(w * .118, h * .115), Z, zy: y + h, pw: w * .285, S: THTALL } }
  const D = clamp(VH * .19, 66, 140), right = (App.safe.right + $('bbs').offsetWidth + 18) * k, left = Math.max(App.safe.left * k + 104 * Math.min(1.3, k), VW * .11), w = Math.min((VH - st - sb - D - 6) / .58, VW - left - right), h = w * .58; return { k, tall, st, sb, D, w, h, X: left + (VW - left - right - w) / 2, Y: Math.max(st + D, VH - sb - h - 4 - Math.max(0, (VH - st - sb - D - h - 6) / 2)), cw: w * .07, Z: 0, zy: 0, pw: w * .165, S: THWIDE };
}
const THDID = ['', 'Check', 'Fold', 'Call', 'Bet', 'Raise', 'All in', ''];
function drawTH(dt) {
  thStep(dt); if (!TH.t) return; const t = TH.t, b = thBox(), { k, tall, X, Y, w, h, cw, D, S, pw } = b, im = IMG.blackjack, pk = IMG.poker, B = Blackjack, K = Poker, dots = cv.width / VW, me = thMe(), size = clamp(pw * .135, 11, 16), at = ([x, y]) => [X + w * x, Y + h * y], slot = i => S[(i - TH.seat + 6) % 6], live = thLive();
  if (TH.wall?.k !== VW + ',' + VH) { const c = el('canvas', { width: Math.ceil(VW / 2), height: Math.ceil(VH / 2) }), q = c.getContext('2d'), v = tall ? 1 : Math.max(1, Math.ceil(c.height / 2 / 130)); Rooms.still({ q, r: Coco.room, d: GV.d, at: [570, 0, 0], k: v, y: (Y + D * .1) / 2 }); q.fillStyle = '#0d0b1a9c'; q.fillRect(0, 0, c.width, c.height); TH.wall = { k: VW + ',' + VH, c } } 
  backdrop(['holdem', X, Y, w, h], q => { behind(q, TH.wall.c); q.drawImage(pk, ...K.ART[h > w * .8 ? 'tall' : 'wide'], X, Y, w, h); const lw = w * (tall ? .3 : .2); q.globalAlpha = .3; q.drawImage(IMG.cocoroom, ...Coco.LOGO, X + w / 2 - lw / 2, Y + h * (tall ? .69 : .63), lw, lw * .4) }); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  { const s = D / B.FOOT, p = B.ART[TH.pose], j = TH.pose === 'invite' ? (t.turn - TH.seat + 6) % 6 : 0; g.save(); g.translate(X + w / 2, Y + h * .02); if (j > 2) g.scale(-1, 1); g.drawImage(im, ...p, -p[2] * s / 2, -B.FOOT * s, p[2] * s, p[3] * s); g.restore() }
  const from = [X + w * .5, Y + h * .03], place = (key, x, y, W, dim) => { const c = TH.cards.get(key); if (!c || T < c.at) return; const u = Math.min(1, (T - c.at) / .3), e = 1 - (1 - u) ** 3, f = c.flip ? Math.min(1, (T - c.flip) / .3) : 1, show = c.c !== K.DOWN && u > .55 && f > .5, z = f < 1 ? Math.abs(1 - f * 2) : u < 1 && c.c !== K.DOWN ? Math.min(1, Math.abs(u - .55) * 4) : 1; if (z < .04) return; g.save(); if (dim) g.globalAlpha = .6; g.translate(lerp(from[0], x, e) + W / 2, lerp(from[1], y, e)); g.scale(z, 1); B.card(g, im, show ? c.c : K.DOWN, -W / 2, 0, W, dots); g.restore() }, there = key => { const c = TH.cards.get(key); return c && T > c.at + .3 && (!c.flip || T > c.flip + .3) };
  // the end of a hand: who won, and the five cards that did it
  const res = t.ph === 5 && thLanded() ? TH.res?.r : null, main = res && res.won.indexOf(Math.max(...res.won)), five = new Set(res && res.hand[main]?.five || []), glow = (x, y, W) => { g.strokeStyle = '#ffd23e'; g.lineWidth = 3; g.strokeRect(x - 2, y - 2, W + 4, W * 1.32 + 4) };
  // the cards in the middle, and the pot
  const mid = X + w / 2, W = cw * (tall ? 1.12 : 1.06), gap = W * 1.09, bx = mid - gap * 2 - W / 2, by = Y + h * (tall ? .325 : .335); g.strokeStyle = '#fff3d645'; g.lineWidth = 2; for (let n = 0; n < 5; n++) if (!there(`${t.no}:b:${n}`)) g.strokeRect(bx + gap * n + 2, by + 2, W - 4, W * 1.32 - 4);
  t.board.forEach((c, n) => { const up = five.has(c) ? 4 : 0; place(`${t.no}:b:${n}`, bx + gap * n, by - up, W, res && five.size && !up); if (up) glow(bx + gap * n, by - up, W) }); const py = by + W * 1.32 + (tall ? 5 : 7), pot = K.total(t), lying = pot - TH.bets.reduce((a, n) => a + n, 0) - TH.flew.reduce((a, f) => a + f.n, 0);
  if (t.ph && pot) { const cr = cw * .24, s = `Pot ${fine(t.ph === 5 ? pot : pot)}`; if (lying > 0 && !(res && T > (TH.won?.at || TH.land) + .5)) B.stack(g, im, lying, mid - size * 2.5 - cr, py + size * .75, cr); text(s, mid + (lying > 0 ? cr * .6 : 0), py + size * 1.15, size + 2, '#ffd23e') }
  for (const f of TH.flew) { const u = Math.min(1, (T - f.at) / .35), [x, y] = at(slot(f.i).b); B.stack(g, im, f.n, lerp(x, mid, u), lerp(y, py + size, u), cw * .3) }
  if (res) { const u = clamp((T - TH.land - .5) / .45, 0, 1); if (u > 0 && u < 1) res.won.forEach((n, i) => { if (!n) return; const [x, y] = at(slot(i).p); B.stack(g, im, n, lerp(mid, x, u), lerp(py + size, y, u), cw * .32) }) }
  // the seats
  t.seats.forEach((s, i) => {
    const q = slot(i), [x, y] = at(q.p), ph = size * 2.75, mine = s?.id === joined, on = t.turn === i && t.ph < 5, out = s && t.ph && (!s.in || s.fold), who = bjWho(s), wins = res?.won[i] || 0; if (!s) { g.strokeStyle = '#fff3d680'; g.lineWidth = 2; g.setLineDash([5, 4]); g.strokeRect(x - pw * .36, y - ph * .4, pw * .72, ph * .8); g.setLineDash([]); return text('Open', x, y + size * .4, size, '#cfeeea') }
    // cards, tucked behind the plate until they're shown. Mine are bigger, and on a phone held upright they're under the table instead
    const hole = thHole(i), big = mine && !tall, shown = s.open || big, C = cw * (big ? 1.36 : shown ? 1.02 : .82), st = C * (shown ? .92 : .6), x0 = x - (C + st) / 2, y0 = y - ph / 2 - C * 1.32 * (tall ? .72 : shown ? 1 : .74) + (big ? 5 : 0); if (!(mine && tall && !s.open)) hole.forEach((c, n) => { const up = five.has(c) && wins ? 4 : 0; place(`${t.no}:${i}:${n}`, x0 + n * st, y0 - up, C, s.fold || s.open && res && five.size && !up); if (up) glow(x0 + n * st, y0 - up, C) });
    g.save(); if (out && !mine) g.globalAlpha = .62; g.fillStyle = on || wins ? '#ffd23e' : mine ? '#fff3d6' : '#8a6a3a'; g.fillRect(x - pw / 2, y - ph / 2, pw, ph); g.fillStyle = wins ? '#23661f' : '#1c1830'; g.fillRect(x - pw / 2 + 2, y - ph / 2 + 2, pw - 4, ph - 4);
    if (on && live) { const u = clamp(1 - TH.clock / K.TURN, 0, 1); g.fillStyle = u < .3 ? '#ff7a3d' : '#4fbf5b'; g.fillRect(x - pw / 2 + 2, y + ph / 2 - 6, (pw - 4) * u, 4) }
    bjFit(who.name, x, y - size * .22, size, on ? '#ffd23e' : '#fff3d6', pw - 8); const away = !s.in && t.ph; bjFit(wins ? `+${fine(wins)}` : away ? bjHuman(s) && mine && TH.away ? 'Sitting out' : 'Next hand' : t.ph === 0 ? bjHuman(s) ? 'Ready' : ' ' : s.fold ? 'Folded' : res && s.open && res.hand[i] ? K.KINDS[res.hand[i].kind] : !s.left && t.ph < 5 ? 'All in' : fine(s.left + (res ? res.back[i] - wins : 0)), x, y + size * .95, size, wins ? '#b9ff8a' : res && s.open ? '#cfeeea' : !s.left && !s.fold && s.in ? '#ff9a5a' : '#ffd23e', pw - 8); g.restore();
    if (t.ph && t.ph < 5 && s.did && !(s.did === 2 && T > TH.stepAt + 1.5) && !(s.open && s.did !== 6) && !(mine && !tall)) { const a = THDID[s.did]; if (a && !s.open) { const ty = y - ph / 2 - 4; g.font = `400 ${Math.round(size * 1.22)}px 'Jersey 20','Trebuchet MS',sans-serif`; const tw = g.measureText(a).width + 10; g.fillStyle = s.did === 6 ? '#b3261e' : s.did > 3 ? '#8a5a0a' : s.did === 2 ? '#4a4660' : '#1f5f8a'; g.fillRect(x - tw / 2, ty - size - 2, tw, size + 5); text(a, x, ty, size, '#ffffff') } }
    if (s.in && s.bet && t.ph < 5) { const [ax, ay] = at(q.b), cr = cw * .29; B.stack(g, im, s.bet, ax, ay, cr); text(fine(s.bet), ax, ay + cr + size, size, '#ffd23e') }
    if (t.ph && t.btn === i) { const [ax, ay] = at(q.d), r = Math.max(10, cw * .3); g.drawImage(pk, ...K.ART.button, ax - r, ay - r, r * 2, r * 2); g.font = `400 ${Math.round(r * 1.25)}px 'Jersey 20','Trebuchet MS',sans-serif`; g.textAlign = 'center'; g.fillStyle = '#141224'; g.fillText('D', ax, ay + r * .4) }
  });
  // what's going on, over the cloth
  const my = thMyTurn(), ok = my && K.can(t, me), left = Math.ceil(K.TURN - TH.clock), hole = me ? thHole(TH.seat) : [], know = hole.length && hole[0] !== K.DOWN && there(`${t.no}:${TH.seat}:1`), have = know ? K.best([...hole, ...t.board.filter((_, n) => there(`${t.no}:b:${n}`))]) : null, hint = have ? K.say(have) : '';
  const few = t.seats.filter(Boolean).length < 2, note = !me ? 'You\'re in the next hand' : TH.away ? 'You\'re sitting out' : t.ph === 0 && few ? 'Waiting for a friend' : t.ph === 0 && P.coins < K.BIG ? `You need ${K.BIG} coins to play` : t.ph && !me.in ? 'You\'re in the next hand' : my && live && left < 11 ? `${Math.max(0, left)} seconds left` : ''; if (note && !res) text(note, mid, py + size * (tall ? 2.6 : 2.5), size + 2, left < 6 && my ? '#ffa24d' : '#ffffff');
  if (res) { const u = Math.min(1, (T - TH.land) / .3), i = main, n = res.won[i], tied = res.won.filter(x => x).length > 1 && res.pots.at(0)?.win.length > 1, mine = t.seats[i]?.id === joined, name = bjWho(t.seats[i])?.name, s = tied ? 'Split pot' : mine ? `You win ${fine(n)}` : `${name} wins ${fine(n)}`, sw = (tall ? w * .46 : w * .34) * (.6 + .4 * (1 - (1 - u) ** 3)), sy = Y + h * (tall ? .165 : .185); bjSign(mine || res.won[TH.seat] ? 'win' : 'push', s, mid, sy, sw); const how = res.hand[i] ? K.say(res.hand[i]) : 'Everyone else folded'; bjFit(how, mid, sy + sw * .14 + size, size + 1, '#fff3d6', w * (tall ? .42 : .36)) }
  // my own part: the chips to raise with, my coins, and on a phone held upright my cards
  TH.hit = []; const list = [1, 2, 3, 4, 5, -1], chips = (spots, r) => { const bid = clamp(TH.bid, ok.from, ok.to); list.forEach((c, i) => { const [x, y] = spots[i]; g.globalAlpha = (i < 5 ? bid < ok.to : bid > ok.from) ? 1 : .4; if (c < 0) { g.fillStyle = '#141224'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.drawImage(IMG.buttons, BTNART.indexOf('nobet') * 160, 0, 160, 160, x - r, y - r, r * 2, r * 2) } else B.chip(g, im, c, x, y, r); g.globalAlpha = 1; TH.hit.push({ x, y, r, i }) }); return bid >= ok.to ? `All in, ${fine(ok.to)}` : `${ok.first ? 'Bet' : 'Raise to'} ${fine(bid)}` };
  const coin = (x, y, s, al, wide) => al ? text(`Coins ${fine(P.coins - TH.pend)}`, x, y, s, '#ffd23e', al) : bjFit(`Coins ${fine(P.coins - TH.pend)}`, x, y, s, '#ffd23e', wide);
  if (tall) {
    const { zy, Z } = b, C = Math.min(74, (Z - 26) / 1.32), cx = VW * (ok?.raise ? .25 : .5), x0 = cx - C * 1.03; if (hole.length && !me.open) { if (hint && !me.fold) bjTotal(hint, cx, zy + 2, 15, my, VW * (ok?.raise ? .47 : .8)); hole.forEach((c, n) => place(`${t.no}:${TH.seat}:${n}`, x0 + n * C * 1.06, zy + 27, C, me.fold)) } else if (me?.open && hint) bjTotal(hint, mid, zy + 6, 16, false, VW * .8);
    if (ok?.raise) { const r = Math.min(VW * .073, (Z - 26) / 4.15), lx = VW * .75; const xy = list.map((_, i) => [lx + (i % 3 - 1) * r * 2.12, zy + 27 + r + (i > 2 ? 1 : 0) * r * 2.1]), s = chips(xy, r); bjFit(s, lx, zy + 18, 17, '#ffd23e', VW * .46) } coin(18 * k, VH - b.sb - 60 * k, 18, 'left'); if (me?.in && t.ph && me.put) text(`You put in ${fine(me.put)}`, 18 * k, VH - b.sb - 60 * k - 24, 17, '#ffd23e', 'left');
  } else {
    const L = App.safe.left * k, lx = L + (X - L) / 2, wide = X - L - 10, ch = VH - b.sb; if (ok?.raise) { const r = Math.min(34, wide / 4.4, VH / 17), top = ch - 44 - r * 5.4, s = chips(list.map((_, i) => [lx + (i % 2 ? 1 : -1) * r * 1.08, top + Math.floor(i / 2) * r * 2.15]), r); bjFit(s, lx, top - r - 9, 17, '#ffd23e', wide) } coin(lx, ch - 12, 17, '', wide); if (hint && !me.fold && !me.open) { const [x, y] = at(THWIDE[0].p); bjTotal(hint, x, Math.min(ch - size - 9, y + size * 1.6), size, my, w * .36) }
  }
}
function thPrompt() {
  const on = !panelKind, my = thMyTurn(), t = TH.t, s = thMe(); padShow(on); $('joy').className = 'gone'; $('bbs').className = 'duo';
  if (my) { const c = Poker.can(t, s), dim = c.raise ? '' : 'dim'; padSet('b1', c.check ? 'Check' : c.owe >= s.left ? 'All in' : `Call ${c.owe}`, 0, c.check ? 'stand' : 'double', ''); padSet('b2', 'Fold', 0, 'fold', c.check ? 'dim' : ''); padSet('b3', c.first ? 'Bet' : 'Raise', 0, 'yank', dim); padSet('b4', T < TH.sure ? 'Sure?' : 'All in', 0, 'pile', dim || (T < TH.sure ? 'go' : '')); $('b4').hidden = !on }
  else { padSet('b3', 'Rules', 0, 'odds', ''); $('b2').hidden = true; const a = TH.away ? ['I\'m back', 'stand'] : t.ph === 5 ? [`Next in ${Math.max(1, Math.ceil((Poker.lone(t) ? Poker.SHOW : Poker.SHOWDOWN) - (T - TH.stepAt)))}`, 'deal', thNextOk() ? 'go' : 'dim'] : thAddOk() ? ['Computers', 'cards'] : null; if (a) padSet('b1', a[0], 0, a[1], a[2] || 'go'); else $('b1').hidden = true }
  setText($('bBack'), 'Leave'); $('bBack').hidden = !on; $('bBox').hidden = true; setText($('hint'), '');
}
// friends who aren't here hear once that a table has opened
function thInvites() { if (TH.t && (scene !== 'garage' || !atCoco())) clearTH(); if (panelKind === 'poker' && !TH.t && TH.list !== thList()) thMenu(); for (const o of playing()) { if (!thTable(o) || thFull(o.th.t)) continue; const key = o.id + '@' + o.joined; if ((TH.heard ??= new Map()).get(key) > T) continue; TH.heard.set(key, T + 600); if (cardsOn()) continue; toast(`${o.name} is playing Texas Hold'em at Coco's, and there's a seat for you.`, 5000); tune([659, 784]) } }

// ---------- roulette at Coco's ----------
// roulette.js has the bets, the wheel, the computer players and the pictures. Whoever starts a table runs the wheel: their page picks the number, which is shared as the ball starts rolling so everyone sees the same spin.
// Everyone's own page takes and pays their own coins, for the chips they put down themselves. That happens as the ball starts rolling and is saved at once, so nothing is lost if someone leaves or drops off. The coins on the screen wait for the ball.
// If the one running the wheel leaves, a friend's page takes over
const RL = { on: false, wins: {}, host: true, boss: null, room: 0, cpu: false, no: 1, ph: 0, at: 0, num: 0, hist: [], bets: new Map(), order: [], last: null, ready: 0, chip: 2, won: null, pend: 0, staked: false, clock: 0, late: false, lost: 0, who: [], hold: null, hit: [], b: null, tick: 0, bw: 204, mates: new Set(), heard: new Map() };
const rlOn = () => scene === 'garage' && RL.on, rlTable = o => o.scene === 'garage' && o.rl.ph === 1 && o.rl.room === o.joined, rlMates = () => playing().filter(o => o.scene === 'garage' && o.rl.ph && o.rl.room === RL.room), rlList = () => playing().filter(rlTable).map(o => o.id).join(), rlBetting = () => rlOn() && !RL.ph && !RL.ready, rlHas = () => Roulette.total(RL.bets);
function rlMenu() {
  if (panelKind && panelKind !== 'roulette' || !atCoco() || cardsOn()) return; if (!panelKind) tone(520); const open = playing().filter(rlTable); RL.list = rlList();
  show('roulette', el('div', { cls: 'win' }, el('h2', {}, 'Roulette'), ...open.map(o => el('div', { cls: 'rowb' }, el('button', { cls: 'grow', on: () => joinRL(o) }, `Join ${o.name}'s table`))),
    open.length > 0 && el('h3', {}, 'Start another table'), el('div', { cls: 'rowb' }, el('button', { cls: 'grow' + (open.length ? ' alt' : ''), on: () => openRL(false) }, 'Play'), el('button', { cls: 'alt grow', on: () => openRL(true) }, 'With computer players')), el('p', { cls: 'soft' }, 'There\'s room for everyone, and friends can join at any time.'), ...rlRules(), el('div', { cls: 'rowb' }, el('button', { cls: 'alt', on: hide }, 'Back to Coco\'s'))));
}
const RLPAYS = [['Red or black, even or odd, 1 to 18 or 19 to 36', 1], ['Twelve numbers, or a whole line (2 to 1)', 2], ['Six numbers', 5], ['Four numbers', 8], ['Three numbers', 11], ['Two numbers', 17], ['One number', 35]];
const rlRules = () => [el('h3', {}, 'How to play'), el('p', { cls: 'soft' }, `Guess where the ball will stop. Pick a chip, then tap the board to put it down, as many as you like up to ${Roulette.TOP} coins a spin. Tap a line between numbers to bet on all the numbers it touches. Keep your finger down to see what you're about to pick, and slide off the board to change your mind.`), el('p', { cls: 'soft' }, 'With friends at the table, tap Ready when you\'re done. The others then have a few seconds to finish. Chips on the board count as soon as the wheel turns.'),
  el('h3', {}, 'What it pays'), el('div', { cls: 'rlpays' }, ...RLPAYS.map(([s, n]) => el('p', {}, el('span', {}, s), el('b', {}, `${n} to 1`)))), el('h3', {}, 'The odds'), el('p', { cls: 'soft' }, 'The wheel has the numbers 0 to 36, and each comes up as often as any other, whatever came before. Red or black wins 18 times in 37, and a single number once in 37. The green 0 loses every bet that isn\'t on it, so about 97 of every 100 coins bet come back over time. Expect to lose a little the longer you play. These are game coins, and they can\'t be bought or cashed in.'), cpuRule()];
const rlHelp = () => { if (panelKind || !rlOn()) return; tone(520); show('roulette', el('div', { cls: 'win' }, el('h2', {}, 'Roulette'), ...rlRules(), el('div', { cls: 'rowb' }, el('button', { on: hide }, 'Back to the table')))) };
function rlSit(o) {                                      // o: the friend who runs the wheel, or nobody when I do
  clearPool(); clearDarts(); Object.assign(RL, { on: true, wins: {}, host: !o, boss: o ? { id: o.id, name: o.name } : null, room: o ? o.joined : joined, no: o ? o.rl.no : 1 + Math.floor(Math.random() * 1e5), ph: 0, at: T, hist: [], bets: new Map(), order: [], ready: 0, won: null, pend: 0, staked: false, clock: 0, late: false, lost: 0, who: [], hold: null, mates: new Set() });
  const taken = guests().filter(q => q.rl.ph), x = Coco.RSPOTS.find(x => !taken.some(q => Math.abs(q.wx - x) < 12)) ?? Coco.RSPOTS[0]; standAt(x, Coco.ROULZ + 14); if (panelKind) hide(); $('toasts').replaceChildren(); tune([523, 659, 784], .07);
}
function openRL(cpu) { if (!atCoco() || cardsOn()) return; rlSit(); RL.cpu = cpu }
function joinRL(o) { if (!atCoco() || cardsOn() || !rlTable(o)) return; RL.cpu = o.rl.cpu; rlSit(o) }
function clearRL() { cpuKeep(RL, true); Object.assign(RL, { on: false, wins: {}, boss: null, room: 0, bets: new Map(), order: [], who: [], hold: null, hit: [], won: null, pend: 0, ph: 0, ready: 0 }) }
function leaveRL(why) {
  if (!RL.on) return; const w = RL.ph === 1 && RL.staked && RL.won, n = RL.num, up = cpuSay(RL); clearRL(); if (panelKind === 'roulette') hide(); hud(); toast(why || 'You left the roulette table.', 4000);
  if (w) toast(`The ball stopped on ${n}. ${w.n > 0 ? `You won ${fine(w.n)}.` : w.n < 0 ? `You lost ${fine(-w.n)}.` : 'You broke even.'}`, 6000); if (up) toast(up, 6000);
}
function rlOut() { if (scene !== 'garage' || !RL.on) return { 'n0': 0 }; const o = { ...RL, ready: !!RL.ready }; return RL.host ? Roulette.pack(o) : Roulette.guest(o) }
// putting chips down
function rlPut(i, v = Roulette.CHIPS[RL.chip]) {
  const most = Math.min(P.coins, Roulette.TOP), had = rlHas(), n = Math.min(v, most - had); if (n <= 0) { tone(180, .12); toast(!P.coins ? 'You\'re out of coins. Catch some fish or play a game to earn more.' : had >= Roulette.TOP ? `The most you can bet is ${Roulette.TOP} a spin.` : 'That\'s all your coins.', 3000); return false }
  RL.bets.set(i, (RL.bets.get(i) || 0) + n); RL.order.push([i, n]); tone(700 + RL.chip * 60, .05, .06, 'triangle'); App.buzz(8); return true;
}
function rlUndo() { const q = RL.order.pop(); if (!q) return tone(180, .12); const n = RL.bets.get(q[0]) - q[1]; n > 0 ? RL.bets.set(q[0], n) : RL.bets.delete(q[0]); tone(300, .08) }
// the four round buttons. n: 1 the red one, then 2, 3 and 4
const rlAlone = () => !rlMates().length, rlNextIn = () => Math.max(1, Math.ceil(Roulette.SHOW - (T - RL.at))), rlNextOk = () => RL.host && RL.ph === 2 && T > RL.at + .6 && rlAlone();
function rlPress(n) {
  if (!rlOn() || panelKind || T < (RL.next || 0)) return; RL.next = T + .12; if (n === 3) return RL.ph === 1 ? undefined : rlHelp(); if (n === 1 && rlNextOk()) { tone(660, .08); return rlNew(RL.no + 1) } if (!rlBetting()) return;
  if (n === 1) { if (!rlHas()) { tone(180, .2); return toast(P.coins ? 'Tap the board to put a chip down first.' : 'You\'re out of coins. Catch some fish or play a game to earn more.', 4000) } RL.ready = RL.no; RL.hold = null; tone(660, .08); App.buzz(12) } else if (n === 2) rlUndo();
  else if (rlHas()) { RL.bets = new Map(); RL.order = []; tone(300, .08) } else if (RL.last) for (const [i, b] of RL.last) if (!rlPut(i, b)) break;
}
function rlChip(i) { if (!rlOn() || panelKind || !(i in Roulette.CHIPS)) return; RL.chip = i; tone(700 + i * 60, .05, .06, 'triangle'); App.buzz(8) }
const rlAt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * VW / r.width, (e.clientY - r.top) * VH / r.height] }, rlOver = e => RL.b ? Roulette.touched(RL.b, ...rlAt(e)) : -1;
cv.addEventListener('pointerdown', e => { if (!rlOn() || panelKind) return; const [x, y] = rlAt(e), c = RL.hit.find(c => Math.hypot(c.x - x, c.y - y) < c.r * 1.15); if (c) return rlChip(c.i); if (rlBetting() && !RL.hold?.id) { const i = rlOver(e); if (i >= 0) { RL.hold = { id: e.pointerId, i }; try { cv.setPointerCapture(e.pointerId) } catch {} } } });
cv.addEventListener('pointermove', e => { if (!rlOn() || panelKind || !rlBetting()) return; if (RL.hold?.id === e.pointerId) RL.hold.i = rlOver(e); else if (!RL.hold?.id && e.pointerType === 'mouse') { const i = rlOver(e); RL.hold = i >= 0 ? { i } : null } });
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, e => { const h = RL.hold; if (!h?.id || h.id !== e.pointerId) return; RL.hold = null; if (t === 'pointerup' && h.i >= 0 && rlBetting() && !panelKind) rlPut(h.i) });
// one round: chips go down, the wheel turns, the result stays up
function rlNew(no) { if (RL.staked) { RL.bets = new Map(); RL.order = [] } Object.assign(RL, { no, ph: 0, at: T, ready: 0, staked: false, won: null, clock: 0, late: false, hold: null, who: [] }); if (RL.pend) { RL.pend = 0; hud() } }
function rlBegin(n) {
  while (rlHas() > P.coins && RL.order.length) rlUndo(); const stake = rlHas(), back = Roulette.won(RL.bets, n); Object.assign(RL, { ph: 1, at: T, num: n, hold: null, staked: stake > 0, pend: back, tick: 0, won: { n: back - stake, back, stake } });
  if (stake) { P.coins = Math.min(1e7, P.coins - stake + back); RL.last = new Map(RL.bets); save(); hud() } tone(240, .25, .06, 'sawtooth', 0, 90);
}
function rlLand() {
  RL.ph = 2; RL.at = T; RL.hist = [RL.num, ...RL.hist].slice(0, Roulette.HIST); RL.pend = 0; hud(); for (const o of RL.who) if (o.cpu) cpuWon(RL, o.name, Roulette.won(o.bets, RL.num) - Roulette.total(o.bets)); cpuKeep(RL); const w = RL.won; tone(900, .05, .08, 'triangle'); if (!w?.stake) return; dailyDid({ play: 'table' }); hud();
  if (w.n > 0) { const big = w.n >= w.stake * 8; tune(big ? [523, 659, 784, 1047, 1319] : [523, 659, 784], .08); App.buzz(big ? [60, 40, 120] : 25) } else if (w.n < 0) tune([330, 262], .12); else tone(440, .15);
}
function rlHost(dt) {
  if (RL.ph === 1) return T - RL.at >= Roulette.SPIN && rlLand(); if (RL.ph === 2) return T - RL.at >= Roulette.SHOW && !(panelKind && rlAlone()) && rlNew(RL.no + 1);
  const all = rlMates(); if (panelKind && !all.length) return; const done = o => o.rl.ready && o.rl.no === RL.no, any = !!RL.ready || all.some(done); RL.late = any && all.length > 0; RL.clock = any ? RL.clock + dt : 0;
  if (any && (RL.ready && all.every(done) || RL.clock > Roulette.BETS)) rlBegin(Roulette.spin());
}
function rlGuest(dt) {
  const o = playing().find(o => o.id === RL.boss.id), ok = !!o && rlTable(o) && o.joined === RL.room;
  if (RL.ph === 1 && T - RL.at >= Roulette.SPIN) rlLand();
  if (ok) {
    const q = o.rl; RL.lost = 0; RL.mates = new Set(rlMates().map(m => m.joined)); RL.cpu = q.cpu; if (q.no !== RL.no) { if (RL.ph === 1) rlLand(); rlNew(q.no) }
    if (!RL.ph) { RL.hist = q.hist; if (q.p === 1) rlBegin(q.num); else if (q.p === 2) Object.assign(RL, { ph: 2, at: T, num: q.num, won: null }) } RL.late = !RL.ph && q.late; RL.clock = RL.late ? RL.clock + dt : 0; if (RL.ph === 2 && T - RL.at > Roulette.SHOW + 12 || RL.clock > Roulette.BETS + 8) RL.lost = 9;
  } else RL.lost += dt; if (RL.lost < (o && !ok ? .6 : 5)) return;
  // the one running it is gone: of the friends still here, whoever came first runs the wheel from now on, unless one of them already does. Chips on the board stay where they are
  const rest = playing().filter(q => q.id !== RL.boss.id && RL.mates.has(q.joined) && (rlTable(q) || q.scene === 'garage' && q.rl.ph === 2)).sort((a, b) => a.joined - b.joined), on = rest.find(rlTable), first = on || rest[0]; toast(`${RL.boss.name} left the table.`, 4000); RL.lost = -3; RL.clock = 0; RL.late = false; if (RL.ph === 2) RL.at = Math.max(RL.at, T - Roulette.SHOW + 1);
  if (!on && (!first || joined < first.joined)) Object.assign(RL, { host: true, boss: null, room: joined, ready: 0 }); else Object.assign(RL, { boss: { id: first.id, name: first.name }, room: first.joined });
}
// who else is at the table and what they bet. Kept from the start of a spin, because friends clear their chips as soon as it's over for them
function rlWho() {
  if (RL.ph && T - RL.at > (RL.ph === 1 ? 1.5 : 0) && RL.who.length) return; const was = new Map(RL.who.map(w => [w.id, w])), l = rlMates().map(o => ({ id: o.id, name: o.name, c: AVATARS[o.av].c, bets: RL.ph && !(o.rl.bets.size && o.rl.no === RL.no) && was.get(o.id)?.bets || o.rl.bets, ready: o.rl.ready && o.rl.no === RL.no }));
  if (RL.cpu) { const crew = cpus([P.av, ...rlMates().map(o => o.av)], RL.room % 840), n = clamp(3 - l.length, 0, Math.min(3, crew.length)); for (let i = 0; i < n; i++) { const av = crew[i], on = RL.ph || T - RL.at > .8 + i * .9; l.push({ id: 'cpu' + i, cpu: true, name: AVATARS[av].name, c: AVATARS[av].c, bets: on ? Roulette.bot(RL.no, i, RL.room) : new Map(), ready: on }) } }
  RL.who = l;
}
// where everything goes. tall: a phone held upright, with the board on end
function rlBox() {
  const k = VH / innerHeight, tall = innerHeight > innerWidth, st = App.safe.top * k, sb = App.safe.bottom * k, bw = RL.bw = $('bbs').offsetWidth || RL.bw, bh = $('bbs').offsetHeight || RL.bh || 192; RL.bh = bh; const b = { k, tall, st, sb };
  if (tall) { const rail = 19, foot = VH - sb - Math.max((bh + 46) * k, 174), most = foot - st - 46 - rail * 2.4 - 8, D = clamp(most - 14 * 31, innerHeight < 760 ? 64 : 140, 170), u = Math.min(38, (most - D) / 14), W = Math.min(VW - 8, 14 * u * 1.1), w = W - rail * 2 - 10; return Object.assign(b, { D, rail, u, a: w / 4.56, b: w / 4.56 * .78, X: (VW - W) / 2, Y: st + D, w: W, h: 14 * u + rail * 2 + 10, foot }) }
  const D = clamp(VH * .2, 84, 112), rail = 24, side = Math.max(112, 132 * Math.min(1, k)), right = (bw + 26 + App.safe.right) * k, W = VW - side - right, H = VH - st - sb - D - 44 - rail * .3, u = Math.min(56, (W - rail * 2 - 12) / 14), a = Math.min(u * 1.35, (H - rail * 2 - 12) / 4.7), w = 14 * u + rail * 2 + 12, h = 4.7 * a + rail * 2 + 12; return Object.assign(b, { D, rail, u, a, b: a * .85, X: side + (W - w) / 2, Y: st + D + Math.max(0, (H - h) * .45), w, h, foot: 0 });
}
const rlPill = (n, x, y, w, h) => { g.fillStyle = '#141224'; g.fillRect(x - 1.5, y - 1.5, w + 3, h + 3); g.fillStyle = Roulette.C[Roulette.color(n)]; g.fillRect(x, y, w, h); g.fillStyle = '#ffffff'; g.font = `400 ${Math.round(h * 1.02)}px 'Jersey 20','Trebuchet MS',sans-serif`; g.textAlign = 'center'; g.fillText(n, x + w / 2, y + h * .82) };
function drawRL(dt) {
  RL.host ? rlHost(dt) : rlGuest(dt); if (!RL.on) return; rlWho(); const R = Roulette, b = rlBox(), { k, tall, X, Y, w, h, D, rail } = b, im = IMG.roulette, bj = IMG.blackjack, dots = cv.width / VW, z = 14 * b.u, dp = 3 * b.a + 2 * b.b, mid = X + w / 2, t = T - RL.at, res = RL.ph === 2;
  const B = RL.b = { tall, u: b.u, a: b.a, b: b.b, x: X + (w - (tall ? dp : z)) / 2, y: Y + (h - (tall ? z : dp)) / 2 };
  g.imageSmoothingEnabled = false; if (RL.wall?.k !== VW + ',' + VH) { const c = el('canvas', { width: Math.ceil(VW / 2), height: Math.ceil(VH / 2) }), q = c.getContext('2d'), v = tall ? 1 : Math.max(1, Math.ceil(c.height / 2 / 130)); Rooms.still({ q, r: Coco.room, d: GV.d, at: [570, 0, 0], k: v, y: (Y + D * .1) / 2 }); q.fillStyle = '#0d0b1a9c'; q.fillRect(0, 0, c.width, c.height); RL.wall = { k: VW + ',' + VH, c } } g.fillStyle = '#0d0b1a'; g.fillRect(0, 0, VW, VH); g.drawImage(RL.wall.c, 0, 0, RL.wall.c.width * 2, RL.wall.c.height * 2);
  // the monkey behind the table, and the wheel next to it until it's needed
  const u = RL.ph === 1 ? Math.min(1, t / .4) : res ? 1 - clamp((t - 1.9) / .35, 0, 1) : 0, e = u * u * (3 - 2 * u), won = RL.won?.n || 0, pose = RL.ph === 1 ? t < 1.2 ? 'reach' : T % 4.3 < .14 ? 'blink' : 'rest' : res ? won > 0 ? 'cheer' : won < 0 && t < 3 ? 'shrug' : 'rest' : t < 2 ? 'invite' : T % 4.3 < .14 ? 'blink' : 'rest';
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; { const s = Math.min(D, 150) / R.FOOT, p = R.ART[pose]; g.drawImage(im, ...p, mid - p[2] * s / 2, Y + 3 - R.FOOT * s, p[2] * s, p[3] * s) } const sw = Math.min(tall ? 118 : 130, D * 1.1), sx = mid - (tall ? Math.max(sw * .5 + D * .42, VW * .3) : D * .5 + sw * .75); if (!e && (!tall || D > 100)) R.pic(g, im, 'side', sx - sw / 2, Y + 10 - sw * .71, sw);
  { const c = R.table(bj, w * dots, h * dots, rail * dots); g.drawImage(c, X, Y, c.width / dots, c.height / dots) } { const c = R.board(B, dots); g.drawImage(c.c, B.x - c.m, B.y - c.m, c.W + c.m * 2, c.H + c.m * 2) }
  // what a tap would pick, or what won
  const glow = (n, c, line) => { const [x, y, W, H] = R.boxAt(B, R.SPOTS[n].box); if (c) { g.fillStyle = c; g.fillRect(x, y, W, H) } if (line) { g.lineWidth = 3.5; g.strokeStyle = '#141224'; g.strokeRect(x, y, W, H); g.lineWidth = 2; g.strokeStyle = line; g.strokeRect(x, y, W, H) } }, over = RL.hold?.i ?? -1; if (over >= 0) { for (const n of R.SPOTS[over].nums) glow(n, '#ffffff66'); if (R.SPOTS[over].box) glow(over, R.SPOTS[over].nums.length > 1 ? '#ffffff55' : '', '#ffd23e') }
  const show = res && e < .5; if (show) glow(RL.num, Math.sin(T * 7) > 0 ? '#ffffff59' : '', '#ffd23e');
  // the others' chips, small and in their own color, then mine on top
  const cr = clamp(Math.min(b.u, b.a) * .4, 10, 19), wins = i => R.SPOTS[i].nums.includes(RL.num), dot = (x, y, r, c) => { g.fillStyle = '#141224'; g.beginPath(); g.arc(x, y, r + 1.6, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = '#ffffffb0'; g.lineWidth = 1.4; g.setLineDash([r * .5, r * .55]); g.beginPath(); g.arc(x, y, r * .72, 0, 7); g.stroke(); g.setLineDash([]) };
  RL.who.forEach((o, j) => { const a = j * 1.26 - 2.2; for (const i of o.bets.keys()) { const [x, y] = R.spotAt(B, R.SPOTS[i].u, R.SPOTS[i].v); g.globalAlpha = show && !wins(i) ? .3 : 1; dot(x + Math.cos(a) * cr * .95, y + Math.sin(a) * cr * .8, cr * .5, o.c) } }); g.globalAlpha = 1;
  for (const [i, n] of RL.bets) { const [x, y] = R.spotAt(B, R.SPOTS[i].u, R.SPOTS[i].v), good = show && RL.staked && wins(i); g.globalAlpha = show && RL.staked && !good ? .35 : 1; if (good) { g.fillStyle = '#ffd23e'; g.beginPath(); g.arc(x, y, cr + 4 + Math.sin(T * 7), 0, 7); g.fill() } R.chip(g, bj, n, x, y, cr) } g.globalAlpha = 1;
  // under the table: what's going on, then the last numbers and who's playing
  const mates = rlMates().length, left = Math.max(0, Math.ceil(R.BETS - RL.clock)), sy = Y + h + rail * .3 + 19, sum = rlHas(), size = tall ? 16 : 17, clock = RL.late && left <= R.BETS;
  const note = over >= 0 ? `${R.called(over)}, pays ${R.pays(over)} to 1` : RL.ph === 1 ? 'No more bets' : res ? `${RL.num} ${R.color(RL.num)}` : RL.ready ? mates ? `Waiting for the others, ${left}` : 'No more bets' : clock ? `Bets close in ${left}` : sum ? 'Tap Spin when you\'re done'.replace('Spin', mates ? 'Ready' : 'Spin') : 'Pick a chip, then tap the board'; bjFit(note, mid, sy, size, clock && left <= 5 ? '#ffa24d' : '#ffd23e', tall ? VW - 16 : w);
  { const H = 15, W = 23, ps = RL.hist, y = sy + 8; let x = null; if (tall) ps.slice(0, Math.floor((B.b * 2 - 4) / 27)).forEach((n, i) => { g.globalAlpha = i ? .75 : 1; rlPill(n, B.x + 2 + i * 27, B.y + (b.u - H) / 2, W, H); g.globalAlpha = 1 }); else { x = mid - (ps.length * (W + 5) - 5) / 2; if (!tall && RL.who.length) x = X + w - ps.length * (W + 5) } if (x != null) ps.forEach((n, i) => { g.globalAlpha = i ? .75 : 1; rlPill(n, x + i * (W + 5), y, W, H); g.globalAlpha = 1 });
    if (RL.who.length) { const z = tall ? 12 : 13, tags = RL.who.map(o => { const s = show ? R.won(o.bets, RL.num) - R.total(o.bets) : 0, s2 = show && o.bets.size ? (s > 0 ? ' +' : s < 0 ? ' −' : ' ') + fine(Math.abs(s)) : ''; return [o, o.name + s2, s] }); g.font = `400 ${Math.round(z * 1.22)}px 'Jersey 20','Trebuchet MS',sans-serif`; const ws = tags.map(q => g.measureText(q[1]).width + 26), all = ws.reduce((a, c) => a + c, 0), wide = tall ? VW - 16 : w - ps.length * (W + 5) - 10, f = Math.min(1, wide / all); let x = tall ? mid - all * f / 2 : X; tags.forEach(([o, s, n], i) => { dot(x + 7 * f, y + 8, 5 * f, o.c); bjFit(s, x + 15 * f, y + 13, z, show && n > 0 ? '#ffd23e' : o.ready && mates ? '#b8f0a8' : '#fff3d6', (ws[i] - 20) * f, 'left'); x += ws[i] * f }) } }
  // my chips to pick from
  RL.hit = []; const coins = `Coins ${fine(P.coins - RL.pend - (RL.staked ? 0 : sum))}`, mine = sum ? `Your bets ${fine(sum)}` : '', spots = tall ? (() => { const r = clamp((VH - b.sb - b.foot - 74) / 7.4, 19, 27), y = VH - b.sb - 50 - r * 6.2, cx = Math.max(16 * k + r * 2, (VW - (b.k * (RL.bw + 20))) / 2 - 2); return R.CHIPS.map((_, i) => [cx + (i % 2 ? 1 : -1) * r * 1.1, y + r + Math.floor(i / 2) * r * 2.12, r]) })() : (() => { const r = Math.min(30, X / 4.6, VH / 17), y = VH - b.sb - 60 - r * 6.4; return R.CHIPS.map((_, i) => [X / 2 + (i % 2 ? 1 : -1) * r * 1.1, y + r + Math.floor(i / 2) * r * 2.12, r]) })();
  spots.forEach(([x, y, r], i) => { const on = i === RL.chip; g.globalAlpha = !rlBetting() ? .4 : R.CHIPS[i] > P.coins ? .5 : 1; if (on && rlBetting()) { g.fillStyle = '#141224'; g.beginPath(); g.arc(x, y, r + 5, 0, 7); g.fill(); g.fillStyle = '#ffd23e'; g.beginPath(); g.arc(x, y, r + 3, 0, 7); g.fill() } Blackjack.chip(g, bj, i, x, y, on ? r : r * .93); RL.hit.push({ x, y, r, i }) }); g.globalAlpha = 1;
  { const x = (spots[0][0] + spots[1][0]) / 2, wide = tall ? 2 * x - 8 : X - 10; bjFit(coins, x, VH - b.sb - 14, 16, '#ffd23e', wide); if (mine) bjFit(mine, x, VH - b.sb - 35, 16, '#fff3d6', wide) }
  // the wheel comes to the middle, and goes back once everyone has seen the number
  if (e > 0) {
    g.fillStyle = `rgba(13,11,26,${.62 * e})`; g.fillRect(0, 0, VW, VH); const full = tall ? Math.min(VW * .96, (b.foot || VH) - b.st - 90) : Math.min(VH - b.st - b.sb - 36, VW * .9), cx = lerp(sx, tall ? VW / 2 : mid, e), cy = lerp(Y - sw * .3, tall ? b.st + (b.foot - b.st) * .54 : b.st + (VH - b.st - b.sb) / 2, e), S = lerp(sw, full, e), tt = RL.ph === 1 ? still ? 99 : t : R.SPIN + t, ball = RL.ph === 1 && still ? null : R.ball(tt, RL.num, RL.no); g.globalAlpha = Math.min(1, e * 1.6); R.wheel(g, im, cx, cy, S, ball ? ball.turn : 0, ball, dots);
    if (ball && RL.ph === 1) { const n = Math.floor(ball.left / .34); if (n !== RL.tick && T > (RL.tock || 0)) { RL.tick = n; RL.tock = T + .045; tone(ball.r > 150 ? 1500 : 900 + Math.random() * 300, .018, .035, 'square') } }
    if (res) { const v = Math.min(1, t / .25), r = full * .2 * (.6 + .4 * v), c = R.color(RL.num); g.fillStyle = '#141224'; g.beginPath(); g.arc(cx, cy, r + 5, 0, 7); g.fill(); g.fillStyle = '#ffd23e'; g.beginPath(); g.arc(cx, cy, r + 3, 0, 7); g.fill(); g.fillStyle = R.C[c]; g.beginPath(); g.arc(cx, cy, r - 2, 0, 7); g.fill(); text(RL.num, cx, cy + r * .36, r * .95, '#ffffff'); text(c[0].toUpperCase() + c.slice(1), cx, cy + r * .72, r * .24, '#fff3d6') } g.globalAlpha = 1;
  }
  if (res && RL.won?.stake && t > .25) { const q = RL.won, s = q.n > 0 ? `You win +${fine(q.n)}` : q.n < 0 ? `You lose −${fine(-q.n)}` : 'You broke even', v = clamp((t - 1.9) / .35, 0, 1), W = lerp(Math.min(VW * .8, 330), Math.min(VW * .55, 220), v); bjSign(q.n > 0 ? 'win' : q.n < 0 ? 'bust' : 'push', s, mid, lerp(tall ? b.st + (b.foot - b.st) * .54 + VW * .36 : VH * .8, Y - 4 + (tall ? 0 : 6), v), W) }
}
function rlPrompt() {
  const on = !panelKind; padShow(on); $('joy').className = 'gone'; $('bbs').className = 'duo';
  if (rlBetting()) { const has = rlHas() > 0; padSet('b1', rlAlone() ? 'Spin' : 'Ready', 0, 'wheel', has ? 'go' : 'dim'); padSet('b2', 'Undo', 0, 'undo', has ? '' : 'dim'); padSet('b3', 'Rules', 0, 'odds', ''); if (has) padSet('b4', 'Clear', 0, 'nobet', ''); else if (RL.last) padSet('b4', 'Repeat', 0, 'again', ''); $('b4').hidden = !on || !has && !RL.last }
  else { $('b2').hidden = $('b3').hidden = true; if (RL.ph === 2) padSet('b1', `Next in ${rlNextIn()}`, 0, 'wheel', rlNextOk() ? 'go' : 'dim'); else $('b1').hidden = true }
  setText($('bBack'), 'Leave'); $('bBack').hidden = !on; $('bBox').hidden = true; setText($('hint'), '');
}
// friends who aren't here hear once that a table has opened
function rlInvites() { if (RL.on && (scene !== 'garage' || !atCoco())) clearRL(); if (panelKind === 'roulette' && !RL.on && RL.list !== rlList()) rlMenu(); for (const o of playing()) { if (!rlTable(o)) continue; const key = o.id + '@' + o.joined; if (RL.heard.get(key) > T) continue; RL.heard.set(key, T + 600); if (cardsOn()) continue; toast(`${o.name} is playing roulette at Coco's, and there's room for you.`, 5000); tune([659, 784]) } }
// ---------- craps at Coco's ----------
// craps.js has the bets, what they pay, the computer players and the pictures. Whoever starts a table runs it: their page rolls the dice, which are shared as they're thrown so everyone sees the same roll.
// Everyone's own page takes and pays their own coins, as the dice are thrown, and saves at once. Chips that could still be picked up (all but the Pass Line, Don't Pass and Come bets that wait for a number) are only set aside: they stay in P.coins until they lose.
// Waiting bets are taken out of P.coins. Leaving the table rolls the dice until they're settled (crFinish), so nobody can walk away from a bad point. If the one running the table leaves, a friend's page takes over
const CR = { on: false, wins: {}, host: true, boss: null, room: 0, cpu: false, no: 1, hand: 1, ph: 0, at: 0, dice: [1, 1], point: 0, hist: [], bets: new Map(), order: [], last: null, ready: 0, chip: 1, res: null, show: null, clock: 0, late: false, lost: 0, who: [], hold: null, hit: [], L: null, tick: 0, side: 0, bw: 204, mates: new Set(), heard: new Map() };
const crOn = () => scene === 'garage' && CR.on, crTable = o => o.scene === 'garage' && o.cr.ph === 1 && o.cr.room === o.joined, crMates = () => playing().filter(o => o.scene === 'garage' && o.cr.ph && o.cr.room === CR.room), crList = () => playing().filter(crTable).map(o => o.id).join(), crBetting = () => crOn() && !CR.ph && !CR.ready, crHas = () => Craps.total(CR.bets), crStuck = () => Craps.stuck(CR.bets, CR.point), crLoose = () => crHas() - crStuck(), crPlural = n => `${fine(n)} coin${n === 1 ? '' : 's'}`;
function crMenu() {
  if (panelKind && panelKind !== 'craps' || !atCoco() || cardsOn()) return; if (!panelKind) tone(520); const open = playing().filter(crTable); CR.list = crList();
  show('craps', el('div', { cls: 'win' }, el('h2', {}, 'Craps'), ...open.map(o => el('div', { cls: 'rowb' }, el('button', { cls: 'grow', on: () => joinCR(o) }, `Join ${o.name}'s table`))),
    open.length > 0 && el('h3', {}, 'Start another table'), el('div', { cls: 'rowb' }, el('button', { cls: 'grow' + (open.length ? ' alt' : ''), on: () => openCR(false) }, 'Play'), el('button', { cls: 'alt grow', on: () => openCR(true) }, 'With computer players')), el('p', { cls: 'soft' }, 'There\'s room for everyone, and friends can join at any time.'), ...crRules(), el('div', { cls: 'rowb' }, el('button', { cls: 'alt', on: hide }, 'Back to Coco\'s'))));
}
const CRPAYS = [['Pass Line, Don\'t Pass and Come', '1 to 1'], ['Behind your Pass Line on 4 or 10', '2 to 1'], ['On 5 or 9', '3 to 2'], ['On 6 or 8', '6 to 5'], ['Number 4 or 10', '9 to 5'], ['Number 5 or 9', '7 to 5'], ['Number 6 or 8', '7 to 6'], ['Red Big 6 or Big 8', '1 to 1'], ['Field: 3, 4, 9, 10, 11', '1 to 1'], ['Field: 2', '2 to 1'], ['Field: 12', '3 to 1'], ['Hard 4 or 10, the pair before a 7 or any other 4 or 10', '7 to 1'], ['Hard 6 or 8, the same way', '9 to 1'], ['Craps: 2, 3 or 12 on the next roll', '7 to 1'], ['Eleven on the next roll', '15 to 1']];
const crRules = () => [el('h3', {}, 'How to play'), el('p', { cls: 'soft' }, 'New to craps? Put a chip on the Pass Line and tap Roll. On the first roll, 7 or 11 wins and 2, 3 or 12 loses. Any other number becomes the point, and the ON marker shows it. Keep rolling: the point wins, and a 7 loses.'), el('p', { cls: 'soft' }, 'Don\'t Pass is the other way around, but a 12 on the first roll is a tie. Come is a Pass Line bet you can start once there\'s a point. Your chip moves to the number rolled, and wins if that number comes up again before a 7.'),
  el('p', { cls: 'soft' }, `Once there's a point, tap the Pass Line again to put more behind it, up to ${Craps.ODDS} times your bet. It's the fairest bet here. The numbers, red Big 6 and 8, and the pairs stay on the table and can win again and again, until a 7. The Field, Craps and Eleven are for one roll.`), el('p', { cls: 'soft' }, `Pick a chip, then tap the table, up to ${Craps.TOP} coins in all. Hold your finger down to see what a bet pays. Clear picks your chips back up, except Pass Line, Don't Pass and Come bets that are waiting for a number. If you leave the table, the dice finish those for you. If you close the game, they're lost.`),
  el('h3', {}, 'What it pays'), el('div', { cls: 'rlpays' }, ...CRPAYS.map(([s, n]) => el('p', {}, el('span', {}, s), el('b', {}, n)))), el('p', { cls: 'soft' }, 'Payouts are rounded to the nearest coin.'), el('h3', {}, 'The odds'), el('p', { cls: 'soft' }, 'The dice are fair, and every roll is new, whatever came before. A 7 comes up 1 roll in 6, more than anything else. The Pass Line gives back about 99 of every 100 coins over time, the numbers 93 to 98, and the bets in the middle 89 to 91. Expect to lose a little the longer you play. These are game coins, and they can\'t be bought or cashed in.'), cpuRule()];
const crHelp = () => { if (panelKind || !crOn()) return; tone(520); show('craps', el('div', { cls: 'win' }, el('h2', {}, 'Craps'), ...crRules(), el('div', { cls: 'rowb' }, el('button', { on: hide }, 'Back to the table')))) };
function crSit(o) {                                      // o: the friend who runs the table, or nobody when I do
  clearPool(); clearDarts(); Object.assign(CR, { on: true, wins: {}, host: !o, boss: o ? { id: o.id, name: o.name } : null, room: o ? o.joined : joined, no: o ? o.cr.no : 1 + Math.floor(Math.random() * 1e5), hand: o ? o.cr.hand : 1 + Math.floor(Math.random() * 1e4), ph: 0, at: T, point: o ? o.cr.point : 0, hist: [], bets: new Map(), order: [], ready: 0, res: null, show: null, clock: 0, late: false, lost: 0, who: [], hold: null, side: 0, mates: new Set() });
  const taken = guests().filter(q => q.cr.ph), x = Coco.DSPOTS.find(x => !taken.some(q => Math.abs(q.wx - x) < 12)) ?? Coco.DSPOTS[0]; standAt(x, Coco.DICEZ + 14); if (panelKind) hide(); $('toasts').replaceChildren(); tune([523, 659, 784], .07);
}
function openCR(cpu) { if (!atCoco() || cardsOn()) return; crSit(); CR.cpu = cpu }
function joinCR(o) { if (!atCoco() || cardsOn() || !crTable(o)) return; CR.cpu = o.cr.cpu; crSit(o) }
function clearCR() { cpuKeep(CR, true); Object.assign(CR, { on: false, wins: {}, boss: null, room: 0, bets: new Map(), order: [], who: [], hold: null, hit: [], res: null, show: null, ph: 0, ready: 0, point: 0 }) }
// Coins for one roll of my bets: whatever is still loose stays in P.coins, and whatever now waits for a number is taken out. Returns what settle() did
function crPay(bets, point, a, b) { const r = Craps.settle(bets, point, a, b), loose = Craps.total(bets) - Craps.stuck(bets, point); P.coins = Math.min(1e7, Math.max(0, P.coins - loose + r.back + Craps.total(r.left) - Craps.stuck(r.left, r.point))); return r }
// Leaving with bets that wait for a number: the dice are rolled until they're settled. Everything else goes back in my pocket
function crFinish() {
  let bets = CR.ph && CR.res ? CR.res.left : CR.bets, point = CR.ph && CR.res ? CR.res.point : CR.point, net = 0; bets = new Map([...bets].filter(([i]) => Craps.locked(i, point) || i === Craps.ODD)); if (!Craps.stuck(bets, point)) return null;
  const sums = []; while (bets.size) { const [a, b] = Craps.roll(), r = crPay(bets, point, a, b); net += r.net; sums.push(a + b); point = r.point; bets = new Map([...r.left].filter(([i]) => Craps.locked(i, point) || i === Craps.ODD)) } return { net, sums };
}
function leaveCR(why) {
  if (!CR.on) return; const w = CR.ph === 1 && CR.res?.stake ? CR.res : null, d = CR.dice, f = crFinish(), up = cpuSay(CR); clearCR(); if (f) save(); if (panelKind === 'craps') hide(); hud(); toast(why || 'You left the craps table.', 4000); const say = n => n > 0 ? `You won ${fine(n)}.` : n < 0 ? `You lost ${fine(-n)}.` : 'You broke even.';
  if (w && (w.net || !f)) toast(`The dice came up ${d[0] + d[1]}. ${say(w.net)}`, 6000); if (f) toast(`The dice finished your bets and ended on ${f.sums.at(-1)}. ${say(f.net)}`, 6000); if (up) toast(up, 6000);
}
function crOut() { if (scene !== 'garage' || !CR.on) return { 'm0': 0 }; const o = { ...CR, ready: !!CR.ready }; return CR.host ? Craps.pack(o) : Craps.guest(o) }
// putting chips down
function crPut(tap, v = Craps.CHIPS[CR.chip], quiet) {
  const q = Craps.open(tap, CR.bets, CR.point), no = (s, t = 3500) => { if (!quiet) { tone(180, .12); toast(s, t) } return false }; if (q.why) return no(q.why, 4500); const had = crHas(), n = Math.min(v, P.coins - crLoose(), Craps.TOP - had, q.most ?? 1e9); if (n <= 0) return no(!P.coins ? 'You\'re out of coins. Catch some fish or play a game to earn more.' : had >= Craps.TOP ? `The most you can have on the table is ${Craps.TOP}.` : 'That\'s all your coins.');
  CR.bets.set(q.i, (CR.bets.get(q.i) || 0) + n); CR.order.push([q.i, n]); tone(700 + CR.chip * 60, .05, .06, 'triangle'); App.buzz(8); return true;
}
function crUndo() { const q = CR.order.pop(); if (!q) return tone(180, .12); const n = CR.bets.get(q[0]) - q[1]; n > 0 ? CR.bets.set(q[0], n) : CR.bets.delete(q[0]); tone(300, .08) }
const crClear = () => { for (const i of [...CR.bets.keys()]) if (!Craps.locked(i, CR.point)) CR.bets.delete(i); CR.order = [] };
// the four round buttons. n: 1 the red one, then 2, 3 and 4
const crAlone = () => !crMates().length, crNextIn = () => Math.max(1, Math.ceil(Craps.SHOW - (T - CR.at))), crNextOk = () => CR.host && CR.ph === 2 && T > CR.at + .5 && crAlone(), crAgain = () => !crHas() && !CR.point && CR.last;
function crPress(n) {
  if (!crOn() || panelKind || T < (CR.next || 0)) return; CR.next = T + .12; if (n === 3) return CR.ph === 1 ? undefined : crHelp(); if (n === 1 && crNextOk()) { tone(660, .08); return crNew(CR.no + 1) } if (!crBetting()) return;
  if (n === 1) { if (!crHas()) { tone(180, .2); return toast(P.coins ? CR.point ? 'Tap the table to put a chip down first.' : 'Put a chip on the Pass Line first.' : 'You\'re out of coins. Catch some fish or play a game to earn more.', 4000) } CR.ready = CR.no; CR.hold = null; tone(660, .08); App.buzz(12) } else if (n === 2) crUndo();
  else if (crLoose()) { crClear(); tone(300, .08) } else if (crAgain()) for (const [i, b] of CR.last) if (!crPut(i, b)) break;
}
function crChip(i) { if (!crOn() || panelKind || !(i in Craps.CHIPS)) return; CR.chip = i; tone(700 + i * 60, .05, .06, 'triangle'); App.buzz(8) }
const crOver = e => CR.L ? Craps.touched(CR.L, ...rlAt(e)) : null;
cv.addEventListener('pointerdown', e => { if (!crOn() || panelKind) return; const [x, y] = rlAt(e), c = CR.hit.find(c => Math.hypot(c.x - x, c.y - y) < c.r * 1.15); if (c) return crChip(c.i); if (crBetting() && !CR.hold?.id) { const q = crOver(e); if (q) { CR.hold = { id: e.pointerId, ...q }; CR.side = q.i < 12 ? q.side : CR.side; try { cv.setPointerCapture(e.pointerId) } catch {} } } });
cv.addEventListener('pointermove', e => { if (!crOn() || panelKind || !crBetting()) return; const q = crOver(e); if (CR.hold?.id === e.pointerId) CR.hold = { id: e.pointerId, i: -1, side: 0, ...q }; else if (!CR.hold?.id && e.pointerType === 'mouse') CR.hold = q });
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, e => { const h = CR.hold; if (!h?.id || h.id !== e.pointerId) return; CR.hold = null; if (t === 'pointerup' && h.i >= 0 && crBetting() && !panelKind) { if (h.i < 12) CR.side = h.side; crPut(h.i) } });
// one roll: chips go down, the dice roll, the result stays up
function crNew(no) { if (CR.res) { CR.bets = CR.res.left; CR.point = CR.res.point; if (CR.res.out) CR.hand++ } Object.assign(CR, { no, ph: 0, at: T, ready: 0, order: [], res: null, show: null, clock: 0, late: false, hold: null, who: [] }); hud() }
function crBegin(dice) {
  while (crLoose() > P.coins && CR.order.length) crUndo(); if (crLoose() > P.coins) crClear(); const stake = crHas(), was = P.coins - crLoose(); if (stake && !crStuck() && !CR.point && CR.order.length) CR.last = new Map(CR.bets);
  const r = crPay(CR.bets, CR.point, ...dice); Object.assign(CR, { ph: 1, at: T, dice, hold: null, tick: 0, show: was, res: { ...r, stake, was: CR.point, out: CR.point > 0 && dice[0] + dice[1] === 7 } }); if (stake) save(); hud(); tone(240, .12, .06, 'sawtooth', 0, 90);
}
function crLand() {
  CR.ph = 2; CR.at = T; CR.hist = [CR.dice, ...CR.hist].slice(0, Craps.HIST); CR.show = null; hud(); for (const o of CR.who) if (o.cpu) cpuWon(CR, o.name, Craps.settle(o.bets, CR.point, ...CR.dice).net); cpuKeep(CR); const w = CR.res; tone(900, .05, .08, 'triangle'); if (!w?.stake) return; dailyDid({ play: 'table' }); hud();
  if (w.net > 0) { const big = w.net >= w.stake * 3 || w.was && !w.point; tune(big ? [523, 659, 784, 1047, 1319] : [523, 659, 784], .08); App.buzz(big ? [60, 40, 120] : 25) } else if (w.net < 0) tune([330, 262], .12); else tone(440, .15);
}
function crHost(dt) {
  if (CR.ph === 1) return T - CR.at >= Craps.ROLL && crLand(); if (CR.ph === 2) return T - CR.at >= Craps.SHOW && !(panelKind && crAlone()) && crNew(CR.no + 1);
  const all = crMates(); if (panelKind && !all.length) return; const done = o => o.cr.ready && o.cr.no === CR.no, any = !!CR.ready || all.some(done); CR.late = any && all.length > 0; CR.clock = any ? CR.clock + dt : 0;
  if (any && (CR.ready && all.every(done) || CR.clock > Craps.BETS)) crBegin(Craps.roll());
}
// Rolls I missed because the connection was slow: my bets go through them, from the list of the last rolls
function crCatch(q) {
  const l = []; for (let r = CR.no; r < q.no; r++) { const d = q.hist[(q.p === 2 ? 1 : 0) + q.no - 1 - r]; if (d) l.push(d) } if (!l.length) return; const had = crHas(); let net = 0; for (const [a, b] of l) { const r = crPay(CR.bets, CR.point, a, b); CR.bets = r.left; CR.point = r.point; net += r.net } CR.order = [];
  if (had) { save(); hud(); toast(`You missed ${l.length > 1 ? l.length + ' rolls' : 'a roll'}. ${net > 0 ? `You won ${fine(net)}.` : net < 0 ? `You lost ${fine(-net)}.` : 'Your bets are still on.'}`, 5000) }
}
function crGuest(dt) {
  const o = playing().find(o => o.id === CR.boss.id), ok = !!o && crTable(o) && o.joined === CR.room;
  if (CR.ph === 1 && T - CR.at >= Craps.ROLL) crLand();
  if (ok) {
    const q = o.cr; CR.lost = 0; CR.mates = new Set(crMates().map(m => m.joined)); CR.cpu = q.cpu; if (q.no !== CR.no) { if (CR.ph === 1) crLand(); if (CR.ph) crNew(CR.no + 1); if (q.no > CR.no) crCatch(q); crNew(q.no) }
    if (!CR.ph) {
      CR.hist = q.p === 2 ? q.hist.slice(1) : q.hist; CR.hand = q.hand; if (q.point !== CR.point) { const n = crStuck(); if (n) { P.coins += n; for (const i of [...CR.bets.keys()]) if (Craps.locked(i, CR.point) || i === Craps.ODD) CR.bets.delete(i); CR.order = []; save(); hud() } CR.point = q.point }      // I missed more than the list holds, so waiting bets go back
      if (q.p) { crBegin(q.dice); if (q.p === 2) crLand() }
    } CR.late = !CR.ph && q.late; CR.clock = CR.late ? CR.clock + dt : 0; if (CR.ph === 2 && T - CR.at > Craps.SHOW + 12 || CR.clock > Craps.BETS + 8) CR.lost = 9;
  } else CR.lost += dt; if (CR.lost < (o && !ok ? .6 : 5)) return;
  // the one running it is gone: of the friends still here, whoever came first runs the table from now on, unless one of them already does. Chips and the point stay as they are
  const rest = playing().filter(q => q.id !== CR.boss.id && CR.mates.has(q.joined) && (crTable(q) || q.scene === 'garage' && q.cr.ph === 2)).sort((a, b) => a.joined - b.joined), on = rest.find(crTable), first = on || rest[0]; toast(`${CR.boss.name} left the table.`, 4000); CR.lost = -3; CR.clock = 0; CR.late = false; if (CR.ph === 2) CR.at = Math.max(CR.at, T - Craps.SHOW + 1);
  if (!on && (!first || joined < first.joined)) Object.assign(CR, { host: true, boss: null, room: joined, ready: 0 }); else Object.assign(CR, { boss: { id: first.id, name: first.name }, room: first.joined });
}
// who else is at the table and what they bet. Kept from the start of a roll, because friends' chips change as soon as it's over for them
function crWho() {
  if (CR.ph && T - CR.at > (CR.ph === 1 ? 1.2 : 0) && CR.who.length) return; const was = new Map(CR.who.map(w => [w.id, w])), l = crMates().map(o => ({ id: o.id, name: o.name, at: o.joined, c: AVATARS[o.av].c, bets: CR.ph && o.cr.no !== CR.no && was.get(o.id)?.bets || o.cr.bets, ready: o.cr.ready && o.cr.no === CR.no }));
  if (CR.cpu) { const crew = cpus([P.av, ...crMates().map(o => o.av)], CR.room % 840), n = clamp(3 - l.length, 0, Math.min(3, crew.length)); for (let i = 0; i < n; i++) { const av = crew[i], on = CR.ph || T - CR.at > .5 + i * .5; l.push({ id: 'cpu' + i, cpu: true, name: AVATARS[av].name, at: 1e16 + i, c: AVATARS[av].c, bets: Craps.bot(CR.hand, i, CR.room, CR.point, CR.no), ready: on }) } }
  const all = [{ id: joined, at: joined }, ...l].sort((a, b) => a.at - b.at), up = all[CR.hand % all.length].id; CR.mine = up === joined; for (const o of l) o.up = o.id === up; CR.who = l;      // everyone takes a turn as the shooter, until they seven out
}
// where everything goes. tall: a phone held upright
function crBox() {
  const k = VH / innerHeight, tall = innerHeight > innerWidth, st = App.safe.top * k, sb = App.safe.bottom * k, bw = CR.bw = $('bbs').offsetWidth || CR.bw, bh = CR.bh = $('bbs').offsetHeight || CR.bh || 192, b = { k, tall, st, sb };
  if (tall) { const foot = VH - sb - Math.max((bh + 46) * k, 174), most = foot - st - 46 - 8, D = clamp(most - 430, innerHeight < 760 ? 60 : 120, 170), L = Craps.layout(Math.min(VW - 8, 620), most - D, true); return Object.assign(b, { D, L, X: (VW - L.w) / 2, Y: st + D + Math.max(0, (most - D - L.h) * .5), w: L.w, h: L.h, foot }) }
  const D = clamp(VH * .19, 66, 118), side = Math.max(112, 132 * Math.min(1, k)), right = (bw + 26 + App.safe.right) * k, W = VW - side - right, H = VH - st - sb - D - 46, L = Craps.layout(W, H, false, 1 / k); return Object.assign(b, { D, L, X: side + (W - L.w) / 2, Y: st + D + Math.max(0, (H - L.h) * .45), w: L.w, h: L.h, foot: 0 });
}
function crPill(d, x, y, w, h) { const n = d[0] + d[1]; g.fillStyle = '#141224'; g.fillRect(x - 1.5, y - 1.5, w + 3, h + 3); g.fillStyle = n === 7 ? '#c0141f' : '#0f6f68'; g.fillRect(x, y, w, h); g.fillStyle = '#ffffff'; g.font = `400 ${Math.round(h * 1.02)}px 'Jersey 20','Trebuchet MS',sans-serif`; g.textAlign = 'center'; g.fillText(n, x + w / 2, y + h * .82) }
function drawCR(dt) {
  CR.host ? crHost(dt) : crGuest(dt); if (!CR.on) return; crWho(); const R = Craps, b = crBox(), { k, tall, X, Y, w, h, D } = b, L = CR.L = Object.assign(b.L, { x: X, y: Y }), im = IMG.craps, bj = IMG.blackjack, dots = cv.width / VW, mid = X + w / 2, t = T - CR.at, res = CR.ph === 2, rolling = CR.ph === 1, q = CR.res, side = CR.side;
  g.imageSmoothingEnabled = false; if (CR.wall?.k !== VW + ',' + VH) { const c = el('canvas', { width: Math.ceil(VW / 2), height: Math.ceil(VH / 2) }), q = c.getContext('2d'), v = tall ? 1 : Math.max(1, Math.ceil(c.height / 2 / 130)); Rooms.still({ q, r: Coco.room, d: GV.d, at: [190, 0, 0], k: v, y: (Y + D * .1) / 2 }); q.fillStyle = '#0d0b1a9c'; q.fillRect(0, 0, c.width, c.height); CR.wall = { k: VW + ',' + VH, c } } g.fillStyle = '#0d0b1a'; g.fillRect(0, 0, VW, VH); g.drawImage(CR.wall.c, 0, 0, CR.wall.c.width * 2, CR.wall.c.height * 2);
  // the monkey behind the table
  const net = q?.net || 0, pose = rolling ? t < .9 ? 'reach' : T % 4.3 < .14 ? 'blink' : 'rest' : res ? net > 0 ? 'cheer' : net < 0 && t < 3 ? 'shrug' : 'rest' : t < 1.2 && !CR.point ? 'invite' : T % 4.3 < .14 ? 'blink' : 'rest'; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; { const s = Math.min(D, 150) / R.FOOT, p = R.ART[pose]; g.drawImage(im, ...p, mid - p[2] * s / 2, Y + 3 - R.FOOT * s, p[2] * s, p[3] * s) }
  g.drawImage(R.table(im, L, dots), X, Y, w, h);
  const path = i => { g.beginPath(); R.shape(L, i, side).forEach(p => g.lineTo(...p)); g.closePath() }, hold = CR.hold?.i >= 0 && crBetting() ? CR.hold : null; if (hold) { g.beginPath(); R.shape(L, hold.i, hold.side).forEach(p => g.lineTo(...p)); g.closePath(); g.fillStyle = '#ffffff40'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#ffd23e'; g.stroke() }
  // where to start, for anyone with nothing on the table
  if (crBetting() && !crHas() && !CR.point && !hold && P.coins) { path(R.PASS); g.fillStyle = `rgba(255,210,62,${.12 + .12 * Math.sin(T * 4)})`; g.fill() }
  // the point's marker, then everyone's chips: friends' small and in their own color, then mine on top
  const cr = clamp(L.k * (L.full ? 33 : 29), 9, 19), point = CR.point, ps = clamp(L.k * 62, 24, 40), old = res && t > .9 && q ? q.point : point, marks = (R.NUMS.indexOf(old)); for (const s of L.full ? [0, 1] : [0]) { const [x, y] = old ? R.spot(L, ...R.flip(4, [337.5 + marks * 71.3, 226], s)) : R.spot(L, ...R.flip(0, R.OFFAT, s)); R.pic(g, im, old ? 'on' : 'off', x - ps / 2, y - ps / 2, ps) }
  const dot = (x, y, r, c) => { g.fillStyle = '#141224'; g.beginPath(); g.arc(x, y, r + 1.6, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = '#ffffffb0'; g.lineWidth = 1.4; g.setLineDash([r * .5, r * .55]); g.beginPath(); g.arc(x, y, r * .72, 0, 7); g.stroke(); g.setLineDash([]) }, hits = res ? new Map(CR.who.map(o => [o, R.settle(o.bets, point, ...CR.dice)])) : null;
  CR.who.forEach((o, j) => { const a = j * 1.26 - 2.2; for (const i of o.bets.keys()) { const [x, y] = R.chipAt(L, i, side); g.globalAlpha = res && hits.get(o).hit.get(i) < 0 ? .25 : 1; dot(x + Math.cos(a) * cr * 1.05, y + Math.sin(a) * cr * .9, cr * .5, o.c) } }); g.globalAlpha = 1;
  for (const [i, n] of CR.bets) { const [x, y] = R.chipAt(L, i, side), won = res && q ? q.hit.get(i) || 0 : 0; g.globalAlpha = won < 0 ? .35 : 1; if (won > 0) { g.fillStyle = '#ffd23e'; g.beginPath(); g.arc(x, y, cr + 4 + Math.sin(T * 7), 0, 7); g.fill() } Roulette.chip(g, bj, n, x, y, cr); if (R.locked(i, point)) { g.strokeStyle = '#141224'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, cr + .5, 0, 7); g.stroke() } if (won > 0) text('+' + fine(won), x, y - cr - 5 - Math.min(1, t / .3) * 4, 15, '#ffd23e') } g.globalAlpha = 1;
  // the dice
  if (CR.ph) {
    const size = clamp(Math.min(w, h) * .17, 42, 88), tt = rolling ? still ? 99 : t : 99; g.globalAlpha = res ? 1 - clamp((t - R.SHOW + .35) / .3, 0, 1) : 1; const at = R.drawDice(g, im, L, tt, CR.no, CR.dice, size); g.globalAlpha = 1;
    if (rolling && !still) { const n = at.reduce((n, o) => n + (o.wall ? 1 : 0) + (o.frame < 0 ? 1 : 0), 0) * 10 + Math.floor(t / .17); if (n !== CR.tick) { const hard = Math.floor(n / 10) > Math.floor(CR.tick / 10); CR.tick = n; if (at.some(o => o.frame >= 0) || hard) tone(hard ? 420 : 900 + Math.random() * 500, hard ? .04 : .02, hard ? .07 : .03, 'square') } }
    if (res) { const v = Math.min(1, t / .2), s = R.call(point, ...CR.dice), x = X + w * .5, y = Y + h * .5 - size * 1.3; g.globalAlpha = v * (1 - clamp((t - R.SHOW + .35) / .3, 0, 1)); g.font = '400 24px \'Jersey 20\',\'Trebuchet MS\',sans-serif'; const W = Math.min(w - 20, Math.max(g.measureText(s).width * 1.05 + 30, 90)); g.fillStyle = '#141224'; g.fillRect(x - W / 2 - 3, y - 20, W + 6, 34); g.fillStyle = q?.out ? '#c0141f' : '#ffd23e'; g.fillRect(x - W / 2, y - 17, W, 28); g.fillStyle = '#141224'; g.fillRect(x - W / 2 + 2, y - 15, W - 4, 24); bjFit(s, x, y + 5, 20, '#fff3d6', W - 14); g.globalAlpha = 1 }
  }
  // under the table: what's going on, then the last rolls and who's playing
  const mates = crMates().length, left = Math.max(0, Math.ceil(R.BETS - CR.clock)), sy = Y + h + 18, sum = crHas(), size = tall ? 16 : 17, clock = CR.late && left <= R.BETS, up = CR.who.find(o => o.up), word = mates && !CR.mine ? 'Ready' : 'Roll';
  const note = hold ? R.called(hold.i, CR.bets, point) : rolling ? `${CR.mine || !up ? 'You roll' : up.name + ' rolls'} the dice` : res ? q?.point ? `The point is ${q.point}` : 'New first roll' : CR.ready ? mates ? `Waiting for the others, ${left}` : 'Here they come' : clock ? `Bets close in ${left}` : !sum ? point ? `The point is ${point}. Pick a chip, then tap the table` : 'Tap the Pass Line to start' : point ? CR.bets.has(R.DONT) && !CR.bets.has(R.PASS) ? `A 7 wins, ${point} loses` : CR.bets.has(R.PASS) ? `${point} wins, 7 loses` : `The point is ${point}` : `Tap ${word} when you're done`; bjFit(note, mid, sy, size, clock && left <= 5 ? '#ffa24d' : '#ffd23e', tall ? VW - 16 : w);
  { const H = 15, W = 23, ps = CR.hist, y = sy + 8, many = tall ? 0 : ps.length; let x = mid - (ps.length * (W + 5) - 5) / 2; if (!tall) { if (CR.who.length) x = X + w - ps.length * (W + 5); ps.forEach((n, i) => { g.globalAlpha = i ? .75 : 1; crPill(n, x + i * (W + 5), y, W, H) }) } else ps.slice(0, Math.floor((VW * .5 - 60) / 26)).forEach((n, i) => { g.globalAlpha = i ? .75 : 1; crPill(n, 10 + i * 26, Y - 21, 21, 14) }); g.globalAlpha = 1;
    if (CR.who.length) { const z = tall ? 12 : 13, tags = CR.who.map(o => { const s = res ? hits.get(o).net : 0; return [o, (o.up ? '⚄ ' : '') + o.name + (s > 0 ? ' +' + fine(s) : s < 0 ? ' −' + fine(-s) : ''), s] }); g.font = `400 ${Math.round(z * 1.22)}px 'Jersey 20','Trebuchet MS',sans-serif`; const ws = tags.map(q => g.measureText(q[1]).width + 26), all = ws.reduce((a, c) => a + c, 0), wide = tall ? VW - 16 : w - many * (W + 5) - 10, f = Math.min(1, wide / all); let x = tall ? mid - all * f / 2 : X; tags.forEach(([o, s, n], i) => { dot(x + 7 * f, y + 8, 5 * f, o.c); bjFit(s, x + 15 * f, y + 13, z, n > 0 ? '#ffd23e' : o.ready && mates ? '#b8f0a8' : '#fff3d6', (ws[i] - 20) * f, 'left'); x += ws[i] * f }) } }
  // my chips to pick from
  CR.hit = []; const coins = `Coins ${fine(CR.show ?? P.coins - (res && q ? R.total(q.left) - R.stuck(q.left, q.point) : crLoose()))}`, mine = sum ? `Your bets ${fine(res && q ? R.total(q.left) : sum)}` : '', spots = tall ? (() => { const r = clamp((VH - b.sb - b.foot - 74) / 7.4, 19, 27), y = VH - b.sb - 50 - r * 6.2, cx = Math.max(16 * k + r * 2, (VW - (b.k * (CR.bw + 20))) / 2 - 2); return R.CHIPS.map((_, i) => [cx + (i % 2 ? 1 : -1) * r * 1.1, y + r + Math.floor(i / 2) * r * 2.12, r]) })() : (() => { const S = Math.max(112, 132 * Math.min(1, k)), r = Math.min(30, S / 4.6, VH / 17), y = VH - b.sb - 60 - r * 6.4; return R.CHIPS.map((_, i) => [S / 2 + (i % 2 ? 1 : -1) * r * 1.1, y + r + Math.floor(i / 2) * r * 2.12, r]) })();
  spots.forEach(([x, y, r], i) => { const on = i === CR.chip; g.globalAlpha = !crBetting() ? .4 : R.CHIPS[i] > P.coins ? .5 : 1; if (on && crBetting()) { g.fillStyle = '#141224'; g.beginPath(); g.arc(x, y, r + 5, 0, 7); g.fill(); g.fillStyle = '#ffd23e'; g.beginPath(); g.arc(x, y, r + 3, 0, 7); g.fill() } Blackjack.chip(g, bj, i, x, y, on ? r : r * .93); CR.hit.push({ x, y, r, i }) }); g.globalAlpha = 1;
  { const x = (spots[0][0] + spots[1][0]) / 2, wide = tall ? 2 * x - 8 : 2 * x - 10; bjFit(coins, x, VH - b.sb - 14, 16, '#ffd23e', wide); if (mine) bjFit(mine, x, VH - b.sb - 35, 16, '#fff3d6', wide) }
  if (res && q?.stake && q.hit.size && t > .25) bjSign(net > 0 ? 'win' : net < 0 ? 'bust' : 'push', net > 0 ? `You win +${fine(net)}` : net < 0 ? `You lose −${fine(-net)}` : 'You broke even', mid, Y - (tall ? 4 : -4), Math.min(VW * .55, 220));
}
function crPrompt() {
  const on = !panelKind; padShow(on); $('joy').className = 'gone'; $('bbs').className = 'duo';
  if (crBetting()) { const loose = crLoose() > 0, again = crAgain(); padSet('b1', crAlone() || CR.mine ? 'Roll' : 'Ready', 0, 'dice', crHas() ? 'go' : 'dim'); padSet('b2', 'Undo', 0, 'undo', CR.order.length ? '' : 'dim'); padSet('b3', 'Rules', 0, 'odds', ''); if (loose) padSet('b4', 'Clear', 0, 'nobet', ''); else if (again) padSet('b4', 'Repeat', 0, 'again', ''); $('b4').hidden = !on || !loose && !again }
  else { $('b2').hidden = $('b3').hidden = $('b4').hidden = true; if (CR.ph === 2) padSet('b1', crNextOk() ? 'Next' : `Next in ${crNextIn()}`, 0, 'dice', crNextOk() ? 'go' : 'dim'); else $('b1').hidden = true }
  setText($('bBack'), 'Leave'); $('bBack').hidden = !on; $('bBox').hidden = true; setText($('hint'), '');
}
// friends who aren't here hear once that a table has opened
function crInvites() { if (CR.on && (scene !== 'garage' || !atCoco())) leaveCR(); if (panelKind === 'craps' && !CR.on && CR.list !== crList()) crMenu(); for (const o of playing()) { if (!crTable(o)) continue; const key = o.id + '@' + o.joined; if (CR.heard.get(key) > T) continue; CR.heard.set(key, T + 600); if (cardsOn()) continue; toast(`${o.name} is playing craps at Coco's, and there's room for you.`, 5000); tune([659, 784]) } }

// ---------- pai gow poker at Coco's ----------
// paigow.js has the cards, the rules, how the dealer sets a hand and the pictures. As at blackjack, whoever sits down first runs the table: they deal, play the computer players, and share it all but the dealer's cards until the end.
// Everyone sets their seven cards at the same time. Everyone's own page takes and pays their own coins, for the bet they made themselves. If the one running it leaves, bets go back and the next friend runs it
const PW = { t: null, wins: {}, host: true, boss: null, room: 0, cpu: false, seat: 0, bet: 0, last: 0, ready: 0, pick: [], mine: [0, 0], round: 0, staked: 0, paid: true, pend: 0, won: null, wait: 0, clock: 0, gone: new Map(), lost: 0, at: 0, no: 0, ph: 0, phAt: 0, tock: 0, hit: [], tap: [], heard: new Map() };
const pwOn = () => scene === 'garage' && !!PW.t, pwTable = o => o.scene === 'garage' && o.pw.ph === 1 && o.pw.room === o.joined, pwMe = () => PW.t?.seats.find(s => s?.id === joined), pwLive = () => !!PW.t?.seats.some(s => bjHuman(s) && s.id !== joined), pwFull = t => t.seats.every(s => bjHuman(s) && s.id !== joined), pwList = () => playing().filter(pwTable).map(o => o.id + pwFull(o.pw.t)).join();
const PWDEAL = 1.6, PWTELL = 1.5, pwLanded = () => T > PW.phAt + PWDEAL, pwBetting = () => pwOn() && !PW.t.ph && PW.ready !== PW.t.no && !!pwMe(), pwSetting = () => pwOn() && PW.t.ph === 1 && pwLanded() && !!pwMe()?.cards.length && !pwMe().set && PW.mine[0] !== PW.t.no;      // PWDEAL: how long the cards take to come out. PWTELL: from the dealer's cards turning over until it says who won
function pwMenu() {
  if (panelKind && panelKind !== 'paigow' || !atCoco() || cardsOn()) return; if (!panelKind) tone(520); const open = playing().filter(pwTable), full = o => pwFull(o.pw.t); PW.list = pwList();
  show('paigow', el('div', { cls: 'win' }, el('h2', {}, 'Pai gow poker'), ...open.map(o => el('div', { cls: 'rowb' }, el('button', { cls: 'grow', disabled: full(o), on: () => joinPW(o) }, full(o) ? `${o.name}'s table is full` : `Join ${o.name}'s table`))),
    open.length > 0 && el('h3', {}, 'Start another table'), el('div', { cls: 'rowb' }, el('button', { cls: 'grow' + (open.length ? ' alt' : ''), on: () => openPW(false) }, 'Sit down'), el('button', { cls: 'alt grow', on: () => openPW(true) }, 'With computer players')), el('p', { cls: 'soft' }, 'The table seats six. Friends can sit down at any time, and one takes a computer player\'s seat if it\'s full.'), ...pwRules(), el('div', { cls: 'rowb' }, el('button', { cls: 'alt', on: hide }, 'Back to Coco\'s'))));
}
const pwRules = () => [el('h3', {}, 'How to play'), el('p', { cls: 'soft' }, `Tap the chips to bet up to ${PaiGow.TOP}, then Deal. You get seven cards. Tap two of them for your small hand, and the other five are your big hand. The big hand has to be the better one of the two.`), el('p', { cls: 'soft' }, 'Not sure which two? Tap Set for me, and your cards are set the way the dealer would do it. You can still change them before you tap Done.'),
  el('p', { cls: 'soft' }, 'Then your small hand plays the dealer\'s small hand, and your big hand plays the dealer\'s big hand. Win both and you win as much as you bet. Win one and you get your bet back. Lose both and the bet is gone. If a hand is exactly the same as the dealer\'s, the dealer wins that one.'),
  el('h3', {}, 'What beats what'), el('ol', { cls: 'beats' }, el('li', {}, 'Five aces', el('small', {}, 'with the joker')), ...THORDER.map(([a, b]) => el('li', {}, a, b && el('small', {}, b)))), el('p', { cls: 'soft' }, 'A small hand is only a pair or two high cards. The joker is an ace, or any card that finishes a straight or a flush.'),
  el('h3', {}, 'The odds'), el('p', { cls: 'soft' }, 'About 41 of every 100 hands end in a tie, so your coins last a long time. If you set your cards like the dealer, you win about 29 and lose about 30, so about 99 of every 100 coins bet come back over time. Nothing is taken off what you win. Expect to lose a little the longer you play. These are game coins, and they can\'t be bought or cashed in.'), cpuRule()];
const pwHelp = () => { if (panelKind || !pwOn()) return; tone(520); show('paigow', el('div', { cls: 'win' }, el('h2', {}, 'Pai gow poker'), ...pwRules(), el('div', { cls: 'rowb' }, el('button', { on: hide }, 'Back to the table')))) };
function pwSit(t, o) {                                      // o: the friend who runs the table, or nobody when I do
  clearPool(); clearDarts(); Object.assign(PW, { t, wins: {}, host: !o, boss: o ? { id: o.id, name: o.name } : null, room: o ? o.joined : joined, bet: 0, ready: 0, pick: [], mine: [0, 0], round: 0, staked: 0, paid: true, pend: 0, won: null, wait: 0, clock: 0, gone: new Map(), lost: 0, at: T, no: t.no, ph: t.ph, phAt: T - 9 });
  standAt(Coco.PSTOOLS[0], Coco.PAIZ + 27); if (panelKind) hide(); $('toasts').replaceChildren(); pwAgain(); tune([523, 659, 784], .07);
}
function openPW(cpu) { if (!atCoco() || cardsOn()) return; PW.cpu = cpu; pwSit(PaiGow.table(joined, 1 + Math.floor(Math.random() * 1e5))); if (cpu) pwFill() }
function joinPW(o) { if (!atCoco() || cardsOn() || !pwTable(o)) return; pwSit(o.pw.t, o) }
function clearPW() { cpuKeep(PW, true); Object.assign(PW, { t: null, wins: {}, boss: null, room: 0, hit: [], tap: [], staked: 0, paid: true, pend: 0, won: null }) }
function leavePW(why, sure) {
  if (!PW.t) return; if (!why && !sure && PW.staked && !PW.paid) return show('paigow', el('div', { cls: 'win' }, el('h2', {}, 'Leave in the middle of a hand?'), el('p', {}, `You'd lose the ${fine(PW.staked)} ${PW.staked === 1 ? 'coin' : 'coins'} you bet.`), el('div', { cls: 'rowb' }, el('button', { on: hide }, 'Keep playing'), el('button', { cls: 'alt', on: () => leavePW('', true) }, 'Leave the table'))));
  const up = cpuSay(PW); clearPW(); if (panelKind === 'paigow') hide(); hud(); toast(why || 'You left the pai gow table.', 4000); if (up) toast(up, 6000);
}
// computer players in the empty seats, no two alike. One seat stays open, so a friend sees there's room
function pwFill() { const t = PW.t, used = new Set(t.seats.filter(Boolean).map(s => bjWho(s).av)); for (const i of [2, 4, 1, 5]) { if (t.seats[i]) continue; const av = cpuNext(...used); if (!av) return; used.add(av); t.seats[i] = PaiGow.seat(CPUID.indexOf(av) + 1) } }
const pwAgain = () => { PW.won = null; PW.pick = []; if (PW.pend) { PW.pend = 0; hud() } PW.bet = Math.min(PW.last, P.coins, PaiGow.TOP) };
function pwOut() { if (scene !== 'garage' || !PW.t) return { 'j0': 0 }; return PW.host ? PaiGow.pack(PW.t, joined) : PaiGow.guest(PW.room, PW.ready, PW.ready === PW.t.no ? PW.bet : 0, ...PW.mine) }
// the four round buttons. n: 1 the red one, then 2, 3 and 4
const pwSet = () => PW.pick.length === 2 ? PaiGow.setOf(...PW.pick) : 0, pwNextIn = () => Math.max(1, Math.ceil(PaiGow.SHOW - (T - PW.phAt))), pwNextOk = () => PW.host && !pwLive() && PW.t.ph === 2 && (!!PW.won?.at || !pwMe()?.bet && T > PW.phAt + PWTELL);
function pwPress(n) {
  if (!pwOn() || panelKind || T < (PW.next || 0)) return; PW.next = T + .2; const t = PW.t, s = pwMe(); if (n === 3) return pwHelp();
  if (pwBetting()) { if (n === 1) { if (!PW.bet) { tone(180, .2); return toast(P.coins ? 'Tap the chips to make a bet first.' : 'You\'re out of coins. Catch some fish or play a game to earn more.', 4000) } PW.last = PW.bet; PW.ready = t.no; tone(660, .08); App.buzz(12) } else if (n === 2) { PW.bet = 0; tone(300, .08) } return }
  if (pwSetting()) {
    if (n === 2) { PW.pick = [...PaiGow.SPLITS[PaiGow.house(s.cards) - 1]]; tune([659, 784, 988], .05); return App.buzz(12) } if (n !== 1) return; const k = pwSet();
    if (!k) { tone(180, .15); return toast(`Tap ${PW.pick.length ? 'one more card' : 'two cards'} for your small hand, or tap Set for me.`, 3000) } if (!PaiGow.legal(s.cards, k)) { tone(180, .15); return toast('Your five cards have to be the better hand. Try two others, or tap Set for me.', 3500) }
    PW.mine = [t.no, k]; if (PW.host) s.set = k; tone(784, .08); return App.buzz(12);
  }
  if (n === 1 && pwNextOk()) { PW.wait = 0; tone(660, .08) }
}
// chips while betting, and on a keyboard also the seven cards
function pwChip(i) {
  if (!pwOn() || panelKind) return; if (pwSetting()) return pwTap(i); if (!pwBetting() || !(i in PaiGow.CHIPS)) return; const most = Math.min(P.coins, PaiGow.TOP); if (PW.bet >= most) { tone(180, .12); return toast(P.coins < PaiGow.TOP ? 'That\'s all your coins.' : `The most you can bet is ${PaiGow.TOP}.`, 2500) }
  PW.bet = Math.min(most, PW.bet + PaiGow.CHIPS[i]); tone(700 + i * 60, .05, .06, 'triangle'); App.buzz(8);
}
// a card goes to the small hand, or back. A third one takes the place of the one picked first
function pwTap(i) { if (!pwSetting() || !(i in pwMe().cards)) return; const at = PW.pick.indexOf(i); if (at >= 0) PW.pick.splice(at, 1); else { if (PW.pick.length > 1) PW.pick.shift(); PW.pick.push(i) } tone(at >= 0 ? 420 : 600, .05, .06, 'triangle'); App.buzz(8) }
cv.addEventListener('pointerdown', e => { if (!pwOn() || panelKind) return; const [x, y] = rlAt(e), c = PW.hit.find(c => Math.hypot(c.x - x, c.y - y) < c.r * 1.12); if (c) return pwChip(c.i); const q = PW.tap.findLast(q => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h); if (q) pwTap(q.i) });
// running the table
function pwHost(dt) {
  const t = PW.t, all = playing().filter(o => o.scene === 'garage' && o.pw.ph === 2 && o.pw.room === joined), by = id => all.find(o => o.joined === id); PW.wait -= dt; if (panelKind && !pwLive()) return;
  // friends who sit down or go. One who's gone keeps the seat until the hand is over, and the house sets their cards
  t.seats.forEach((s, i) => { if (!bjHuman(s) || s.id === joined) return; if (by(s.id)) return PW.gone.delete(s.id); const n = (PW.gone.get(s.id) || 0) + dt; PW.gone.set(s.id, n); if (n > 4 && (!t.ph || !s.bet)) { t.seats[i] = null; PW.gone.delete(s.id); if (PW.cpu && !t.ph) pwFill() } });
  for (const o of all) if (!t.seats.some(s => s?.id === o.joined)) { let i = [3, 1, 5, 2, 4, 0].find(i => !t.seats[i]); if (i == null) i = [3, 1, 5, 2, 4, 0].find(i => !bjHuman(t.seats[i]) && (!t.ph || !t.seats[i].bet)); if (i != null) { t.seats[i] = PaiGow.seat(o.joined); toast(`${o.name} sat down.`); tone(620, .1) } }
  const people = t.seats.filter(s => bjHuman(s) && !(PW.gone.get(s.id) > 1)), many = people.length > 1;
  if (!t.ph) {
    for (const s of t.seats) if (s) { const o = by(s.id); s.bet = s.id === joined ? PW.ready === t.no ? PW.bet : 0 : o ? o.pw.no === t.no ? o.pw.bet : 0 : bjHuman(s) ? 0 : [5, 10, 10, 25, 50][(s.id * 7 + t.no * 3) % 5] }
    const bets = people.filter(s => s.bet).length; PW.clock = bets ? PW.clock + dt : 0; if (bets && (bets === people.length || PW.clock > PaiGow.BETS)) { t.seats.forEach(s => { if (bjHuman(s) && !people.includes(s)) s.bet = 0 }); PaiGow.deal(t); PW.clock = 0; PW.wait = .7 } return;
  }
  if (t.ph === 1) {
    if (T < PW.phAt + PWDEAL || PW.ph !== 1) return; PW.clock += dt;
    t.seats.forEach((s, i) => { if (!s?.bet || s.set) return; const o = by(s.id), late = (PW.gone.get(s.id) || 0) > 4 || many && PW.clock > PaiGow.SET + (s.id === joined ? 0 : 1.5); if (o && o.pw.hand === t.no && PaiGow.legal(s.cards, o.pw.set)) s.set = o.pw.set; else if (late || !bjHuman(s) && PW.clock > .8 + i * .7) s.set = PaiGow.house(s.cards) });
    if (!PaiGow.ready(t)) PW.wait = .7; else if (PW.wait <= 0) { PaiGow.finish(t); PW.wait = PaiGow.SHOW; for (const s of t.seats) if (s?.bet && !bjHuman(s)) cpuWon(PW, cpuName(s.id), PaiGow.settle(s, t).won); cpuKeep(PW) } return;
  }
  if (PW.wait <= 0) { PaiGow.fresh(t); if (PW.cpu) pwFill(); PW.clock = 0; pwAgain() }
}
// sitting at a friend's table
function pwGuest(dt) {
  const o = playing().find(o => o.id === PW.boss.id), ok = !!o && pwTable(o) && o.joined === PW.room, no = PW.t.no, ph = PW.t.ph;
  if (ok) { PW.lost = 0; PW.t = o.pw.t; if (PW.t.no !== no) pwAgain(); if (!pwMe()) { if (PW.at + 7 < T) return leavePW(PW.t.seats.every(bjHuman) ? `${o.name}'s table is full.` : 'You lost your seat at the table.') } else PW.at = T; const t = PW.t; PW.clock = t.no !== no || t.ph !== ph || !t.ph && !t.seats.some(s => bjHuman(s) && s.bet) || t.ph === 1 && !pwLanded() ? 0 : PW.clock + dt; if (t.ph && T > PW.phAt + PaiGow.SET + 25) PW.lost = 9 }
  else PW.lost += dt; if (PW.lost < (o && !ok ? .6 : 5)) return;
  // the one running it is gone: bets go back, and the friend in the lowest seat runs the table from here
  const t = PW.t, was = PW.boss.name, back = PW.paid ? 0 : PW.staked, rest = t.seats.filter(s => bjHuman(s) && s.id !== PW.room), first = rest[0]; if (back) { P.coins = Math.min(1e7, P.coins + back); save(); hud() } const note = `${was} left the table.${back ? ' Your bet is back.' : ''}`; PW.staked = 0; PW.paid = true;
  if (!first || !pwMe()) return leavePW(note); Object.assign(PW, { lost: -4, ready: 0, clock: 0, wait: 0 }); toast(note, 4000);
  if (first.id === joined) { PW.host = true; PW.cpu = t.seats.some(s => s && !bjHuman(s)); PW.t = { ...PaiGow.table(joined, t.no + 1), step: t.step + 1, seats: t.seats.map(s => s && (!bjHuman(s) || rest.includes(s)) ? PaiGow.seat(s.id) : null) }; PW.room = joined; PW.boss = null; for (const s of rest) if (s.id !== joined) PW.gone.set(s.id, -6) }
  else { const q = playing().find(o => o.joined === first.id); if (!q) return leavePW(note); PW.boss = { id: q.id, name: q.name }; PW.room = q.joined; PW.at = T; PW.t = { ...PaiGow.table(first.id, t.no + 1), seats: rest.map(s => PaiGow.seat(s.id)) }; while (PW.t.seats.length < 6) PW.t.seats.push(null) } pwAgain();
}
// my coins: the bet goes when the cards come out, and what comes back is saved as soon as the dealer's cards are known. Only a bet I made myself is ever taken
function pwMoney() {
  const t = PW.t, s = pwMe(); if (!s) return; if (PW.round !== t.no && !PW.paid) { PW.paid = true; PW.staked = 0; toast('That hand ended while you were away, so its bet is gone.', 5000) }
  if (t.ph === 1 && PW.round !== t.no && s.cards.length && s.bet && s.bet === PW.bet && PW.ready === t.no) { Object.assign(PW, { round: t.no, staked: s.bet, paid: false, won: null }); P.coins = Math.max(0, P.coins - s.bet); save(); hud(); tone(900, .04, .06, 'triangle'); tone(1200, .04, .05, 'triangle', .06) }
  if (PW.round !== t.no || PW.paid || t.ph !== 2 || !t.dealer.length) return; const r = PaiGow.settle({ ...s, bet: PW.staked }, t); PW.paid = true; PW.won = { ...r, at: 0 }; PW.pend = r.back; if (r.back) { P.coins = Math.min(1e7, P.coins + r.back); save() } dailyDid({ play: 'card' });
}
function pwStep(dt) {
  PW.host ? pwHost(dt) : pwGuest(dt); const t = PW.t; if (!t) return; if (PW.no !== t.no || PW.ph !== t.ph) { if (t.ph === 1) { PW.pick = []; PW.tock = 0 } if (t.ph === 2) tone(520, .06, .06, 'triangle'); PW.no = t.no; PW.ph = t.ph; PW.phAt = T }
  const i = t.seats.findIndex(s => s?.id === joined); if (i >= 0) { PW.seat = i; GV.x = Coco.PSTOOLS[i] } pwMoney(); const u = T - PW.phAt;
  if (t.ph === 1 && u < PWDEAL - .2 && u > PW.tock) { PW.tock = u + .1; tone(240 + Math.random() * 60, .05, .06, 'sawtooth', 0, 160) }
  if (t.ph === 1 && PW.rang !== t.no && pwSetting()) { PW.rang = t.no; tune([659, 880], .07) }
  if (PW.won && !PW.won.at && u > PWTELL) { const w = PW.won; w.at = T; PW.pend = 0; hud(); if (w.k === 'win') { tune([523, 659, 784, 1047], .08); App.buzz([40, 30, 80]) } else if (w.k === 'lose') tune([330, 262], .12); else tone(440, .15) }
}
// Where everything goes, in parts of the table, as at Texas Hold'em: I always sit at the bottom left. p: a seat's name plate, with its cards above it, or below it in the top row (up: -1). b: its bet
const PWWIDE = [{ p: [.24, .915], up: 1 }, { p: [.1, .6], up: 1 }, { p: [.2, .165], up: -1 }, { p: [.8, .165], up: -1 }, { p: [.9, .6], up: 1 }, { p: [.76, .915], up: 1 }], PWTALL = [{ p: [.22, .93], up: 1 }, { p: [.17, .61], up: 1 }, { p: [.17, .13], up: -1 }, { p: [.83, .13], up: -1 }, { p: [.83, .61], up: 1 }, { p: [.78, .93], up: 1 }], PWSHORT = PWTALL.map(q => ({ ...q, p: [q.p[0], q.p[1] === .61 ? .69 : q.p[1]] }));      // PWSHORT: a short phone, where only the plates fit
function drawPW(dt) {
  pwStep(dt); if (!PW.t) return; const t = PW.t, b = thBox(), { k, tall, X, Y, w, h, D, pw } = b, im = IMG.blackjack, pg = IMG.paigow, B = Blackjack, K = PaiGow, dots = cv.width / VW, me = pwMe(), size = clamp(pw * .135, 11, 16), short = tall && h < w * .8, S = short ? PWSHORT : tall ? PWTALL : PWWIDE, mid = X + w / 2, u = T - PW.phAt, tell = t.ph === 2 && u > PWTELL, open = t.ph === 2 && !!t.dealer.length, betting = pwBetting(), setting = pwSetting(), H = 317 / 240;
  if (PW.wall?.k !== VW + ',' + VH) { const c = el('canvas', { width: Math.ceil(VW / 2), height: Math.ceil(VH / 2) }), q = c.getContext('2d'), v = tall ? 1 : Math.max(1, Math.ceil(c.height / 2 / 130)); Rooms.still({ q, r: Coco.room, d: GV.d, at: [570, 0, 0], k: v, y: (Y + D * .1) / 2 }); q.fillStyle = '#0d0b1a9c'; q.fillRect(0, 0, c.width, c.height); PW.wall = { k: VW + ',' + VH, c } } 
  { const logo = (tall || !t.ph) && !(short && t.ph); backdrop(['paigow', X, Y, w, h, logo], q => { behind(q, PW.wall.c); q.drawImage(pg, ...K.ART[h > w * .8 ? 'tall' : 'wide'], X, Y, w, h); if (!logo) return; const lw = w * (tall ? .3 : .2); q.globalAlpha = .3; q.drawImage(IMG.cocoroom, ...Coco.LOGO, mid - lw / 2, Y + h * (tall ? .74 : .59), lw, lw * .4) }); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high' }
  // the monkey
  { const won = PW.won?.at ? PW.won.k : '', pose = t.ph === 1 && u < PWDEAL || t.ph === 2 && u < .5 ? 'reach' : won === 'win' ? 'cheer' : won === 'lose' && u < 4 ? 'shrug' : t.ph === 1 && u < PWDEAL + 1.5 || !t.ph && u < 2 ? 'invite' : T % 4.3 < .14 ? 'blink' : 'rest', s = D / K.FOOT, p = K.ART[pose]; g.save(); g.translate(mid, Y + h * .02); if (t.ph === 1 && u < PWDEAL && u % 1 > .5) g.scale(-1, 1); g.drawImage(pg, ...p, -p[2] * s / 2, -K.FOOT * s, p[2] * s, p[3] * s); g.restore() }
  // one card. n: how manieth to be dealt. up: its face shows once it's turned over
  const from = [mid, Y + h * .03], put = (c, x, y, W, n, up, flip) => { const v = t.ph === 1 ? clamp((u - n * .03) / .25, 0, 1) : 1; if (v <= 0) return; const e = 1 - (1 - v) ** 3, f = flip ? clamp((u - .15) / .3, 0, 1) : 1, z = f < 1 ? Math.max(.04, Math.abs(1 - f * 2)) : 1; g.save(); g.translate(lerp(from[0], x, e) + W / 2, lerp(from[1], y, e)); g.scale(z, 1); K.card(g, im, pg, up && f > .5 && v > .55 ? c : K.DOWN, -W / 2, 0, W, dots); g.restore() }, box = (x, y, W, H, c) => { g.strokeStyle = '#141224'; g.lineWidth = 5; g.strokeRect(x - 2, y - 2, W + 4, H + 4); g.strokeStyle = c; g.lineWidth = 3; g.strokeRect(x - 2, y - 2, W + 4, H + 4) };
  // the two hands of seven cards side by side, or the small one above the big one, x being the middle. Says what each is under it. hit: who won each, for the frames. vs: what to add under each
  const GOOD = '#8dff6a', BAD = '#ff9a8a', both = (cards, set, x, y, W, { row, up, flip, hit, names, vs, wide }) => {
    const c = K.cut(cards, set), st = W * .78, w5 = W + st * 4, w2 = W + st, gap = W * .62, X2 = row ? x - (w5 + gap + w2) / 2 : x - w2 / 2, X5 = row ? X2 + w2 + gap : x - w5 / 2, z = size - 1, y5 = row ? y : y + W * H + (names ? z * 1.35 : 3);
    c.low.forEach((q, i) => put(q, X2 + i * st, y, W, 0, up, flip)); c.high.forEach((q, i) => put(q, X5 + i * st, y5, W, 0, up, flip)); if (hit) { box(X2, y, w2, W * H, hit[0] ? GOOD : BAD); box(X5, y5, w5, W * H, hit[1] ? GOOD : BAD) }
    if (names) { const n = [K.say2(K.duo(c.low)), K.say5(K.five(c.high))], f = [[X2 + w2 / 2, y, row ? w2 + gap * 1.2 : wide || w5], [X5 + w5 / 2, y5, row ? w5 + gap * .6 : wide || w5]]; n.forEach((s, i) => { const [cx, cy, W2] = f[i]; bjFit(s, cx, cy + W * H + z + 3, z, hit ? hit[i] ? GOOD : BAD : '#ffffff', W2); if (vs) bjFit(vs[i], cx, cy + W * H + z * 2.3 + 3, z - 1, '#ffe9c8', W2) }) }
    return y5 + W * H + (names ? z + 4 : 0) + (vs ? z * 1.3 : 0);
  };
  // the dealer's cards, face down in a fan until the end
  if (t.ph) { const y = Y + (short ? h * .13 + size * 1.375 + 5 : h * (tall ? .085 : .115)), W = short ? Math.min(w * .092, h * .16) : tall ? w * .083 : w * .046; if (open) both(t.dealer, t.dset, mid, y, W, { row: !tall || short, up: true, flip: true, names: u > .5, wide: w * .36 }); else { const st = W * .55, x0 = mid - (W + st * 6) / 2; for (let i = 0; i < 7; i++) put(K.DOWN, x0 + i * st, y + (tall && !short ? W * .5 : 0), W, i * 6 + 5) } if (!open) text('Dealer', mid, y + W * H * (tall && !short ? 1.38 : 1) + size + 4, size, '#ffe9c8') }
  // the seats
  t.seats.forEach((s, i) => {
    const q = S[(i - PW.seat + 6) % 6], x = X + w * q.p[0], y = Y + h * q.p[1], ph = size * 2.75, mine = s?.id === joined, who = bjWho(s); if (!s) { g.strokeStyle = '#fff3d680'; g.lineWidth = 2; g.setLineDash([5, 4]); g.strokeRect(x - pw * .36, y - ph * .4, pw * .72, ph * .8); g.setLineDash([]); return text('Open', x, y + size * .4, size, '#ffe3d0') }
    const r = tell && s.bet ? K.settle(mine && PW.won ? { ...s, bet: s.bet } : s, t) : null, W = tall ? w * .071 : w * .04, st = W * .62, w5 = W + st * 4, low = y - ph / 2 - 5 - W * H, yy = q.up > 0 ? [low - W * .7, low] : [y + ph / 2 + 5, y + ph / 2 + 5 + W * .7];
    if (s.cards.length && !mine && !short) { const c = s.set ? K.cut(s.cards, s.set) : null; if (!c) { const a = W * .42, x0 = x - (W + a * 6) / 2; s.cards.forEach((_, n) => put(K.DOWN, x0 + n * a, yy[1], W, n * 6 + i)) } else { c.low.forEach((v, n) => put(v, x - (W + st) / 2 + n * st, yy[0], W, 0, open, open)); c.high.forEach((v, n) => put(v, x - w5 / 2 + n * st, yy[1], W, 0, open, open)) } }
    g.fillStyle = r ? { win: GOOD, push: '#ffd23e', lose: '#c76a5e' }[r.k] : mine ? '#fff3d6' : '#8a6a3a'; g.fillRect(x - pw / 2, y - ph / 2, pw, ph); g.fillStyle = r?.k === 'win' ? '#23661f' : '#1c1830'; g.fillRect(x - pw / 2 + 2, y - ph / 2 + 2, pw - 4, ph - 4); bjFit(who.name, x, y - size * .22, size, '#fff3d6', pw - 8);
    const bet = mine && betting ? PW.bet : s.bet, said = r ? r.k === 'win' ? `Wins ${fine(r.won)}` : r.k === 'push' ? 'Tie' : 'Loses' : t.ph === 1 && s.bet && u > PWDEAL && !mine ? s.set ? 'Ready' : 'Thinking…' : bet ? `Bet ${fine(bet)}` : t.ph ? 'Next hand' : mine ? 'No bet yet' : 'Betting…'; bjFit(mine && r ? { win: `+${fine(r.won)}`, push: 'Tie', lose: `−${fine(s.bet)}` }[r.k] : said, x, y + size * .95, size, r ? r.k === 'win' ? '#b9ff8a' : r.k === 'push' ? '#ffd23e' : '#ff9a8a' : said === 'Ready' ? '#b9ff8a' : said === 'Thinking…' || said === 'Betting…' || said === 'Next hand' ? '#cfc6e8' : '#ffd23e', pw - 8);
    if (bet && !(r && r.k === 'lose')) { const cr = size * .85, sx = x + (q.p[0] < .5 ? 1 : -1) * (pw / 2 + cr * .35); B.stack(g, im, r?.k === 'win' ? bet * 2 : bet, sx, y + ph * .18, cr) }
  });
  // my own two hands once they're set, in the middle of the table, or under it on a phone held upright
  const dealt = me?.cards.length && !setting, mySet = me?.set || (PW.mine[0] === t.no ? PW.mine[1] : 0), z2 = tall ? b.zy + 6 : Y + h * .5;
  if (dealt && mySet) { const r = tell ? K.settle(me, t) : null, W = tall ? Math.min(VW * .115, (b.Z - 46) / H) : Math.min(w * .062, h * .11), d = open ? K.rate(t.dealer, t.dset) : null; both(me.cards, mySet, tall ? VW / 2 : mid, z2, W, { row: true, up: true, names: true, hit: r && [r.low, r.high], vs: r && [r.low ? 'beats the dealer' : 'dealer wins', r.high ? 'beats the dealer' : 'dealer wins'] }) }
  else if (dealt) { const W = tall ? Math.min(VW * .12, (b.Z - 30) / H) : w * .055, st = W * 1.02, x0 = (tall ? VW / 2 : mid) - (W + st * 6) / 2; me.cards.forEach((c, n) => put(c, x0 + n * st, z2, W, n * 6 + PW.seat, true)) }
  // what's going on
  const live = pwLive(), any = t.seats.some(s => bjHuman(s) && s.bet), left = Math.max(0, Math.ceil((t.ph ? K.SET : K.BETS) - PW.clock)), tick = live && (!t.ph ? any : t.ph === 1 && u > PWDEAL && !K.ready(t)) && left <= (t.ph ? 20 : 15), note = !me ? 'Finding you a seat…' : betting ? tick ? `Bets close in ${left}` : 'Place your bet' : !t.ph ? tick ? `Dealing in ${left}` : 'Good luck!' : !me.bet ? 'You\'re in the next hand' : t.ph === 1 && dealt && u > PWDEAL ? K.ready(t) ? 'Here we go!' : tick ? `Waiting for the others, ${left}` : 'Waiting for the others' : '', ny = Y + h * (short ? t.ph ? .74 : .5 : tall ? .5 : t.ph ? .42 : .46);
  if (note && !setting) text(note, mid, ny, size + 4, tick && left <= 5 ? '#ffa24d' : '#ffd23e');
  if (PW.won?.at && t.ph === 2) { const o = PW.won, v = Math.min(1, (T - o.at) / .25), s = { win: `You win +${fine(o.won)}`, push: 'Tie, bet returned', lose: `Dealer wins −${fine(-o.won)}` }[o.k]; bjSign({ win: 'win', push: 'push', lose: 'bust' }[o.k], s, mid, ny - 6, (tall ? w * .43 : w * .3) * (.6 + .4 * (1 - (1 - v) ** 3))) }
  // setting my hand: my two hands, big, on top of the table
  PW.tap = []; PW.hit = []; if (setting) {
    const L = tall ? 6 : X + w * .02, R = tall ? VW - 6 : X + w * .98, top = Math.max(Y + 4, tall ? clockEnd(k) : 0), foot = tall ? b.zy + b.Z - 2 : Y + h - 2, pad = 10, z = tall ? 17 : 18, room = foot - top, W = Math.min((R - L - pad * 2) / 5.25, (room - z * 4.9 - pad) / (H * 2), 104), five = me.cards.map((_, i) => i).filter(i => !PW.pick.includes(i)), Hh = W * H, need = z * 4.9 + Hh * 2 + pad, y0 = top + Math.max(0, (room - need) / 2) + z * 1.35, k0 = pwSet(), r = k0 ? K.rate(me.cards, k0) : null, fair = !k0 || K.legal(me.cards, k0), cx = (L + R) / 2;
    g.fillStyle = '#141224'; g.fillRect(L, y0 - z * 1.35, R - L, need); g.strokeStyle = '#ffd23e'; g.lineWidth = 3; g.strokeRect(L + 1.5, y0 - z * 1.35 + 1.5, R - L - 3, need - 3);
    const head = (a, s, y, c) => { text(a, L + pad, y, z, '#fff3d6', 'left'); g.font = `400 ${Math.round(z * 1.22)}px 'Jersey 20','Trebuchet MS',sans-serif`; const aw = g.measureText(a).width; bjFit(s, R - pad, y, z, c, R - L - pad * 3 - aw, 'right') }, show = (i, x, y) => { K.card(g, im, pg, me.cards[i], x, y, W, dots); PW.tap.push({ i, x, y, w: W, h: Hh }) };
    head('Small hand', r ? K.say2(r.L) : PW.pick.length ? 'Tap one more card' : 'Tap two cards', y0 + 2, r ? fair ? '#ffd23e' : '#ff9a8a' : '#ffd23e'); const yl = y0 + z * .55, xl = cx - W * 1.05; for (let n = 0; n < 2; n++) { const i = [...PW.pick].sort((a, b) => a - b)[n], x = xl + n * W * 1.1; if (i == null) { g.setLineDash([6, 5]); g.strokeStyle = '#fff3d6a0'; g.lineWidth = 2; g.strokeRect(x + 2, yl + 2, W - 4, Hh - 4); g.setLineDash([]) } else show(i, x, yl) }
    const yb = yl + Hh + z * 1.6; head('Big hand', r ? K.say5(r.H) : '', yb - z * .4, fair ? '#ffd23e' : '#ff9a8a'); const n = five.length, st = Math.min(W * 1.05, (R - L - pad * 2 - W) / (n - 1)), xb = cx - (W + st * (n - 1)) / 2; five.forEach((i, j) => show(i, xb + j * st, yb + z * .15));
    const tip = !fair ? 'The big hand has to be better than the small one' : tick ? `${left} seconds left` : r ? 'Tap Done, or tap a card to change it' : 'Not sure? Tap Set for me'; bjFit(tip, cx, yb + z * 1.35 + Hh, z - 1, !fair ? '#ff9a8a' : tick && left <= 5 ? '#ffa24d' : '#ffffff', R - L - pad * 2);
  }
  // my chips to bet with, and my coins
  const chips = (spots, r) => spots.forEach(([x, y], i) => { const most = Math.min(P.coins, K.TOP); g.globalAlpha = PW.bet < most ? K.CHIPS[i] > P.coins ? .5 : 1 : .4; B.chip(g, im, i, x, y, r); g.globalAlpha = 1; PW.hit.push({ x, y, r, i }) }), coins = `Coins ${fine(P.coins - PW.pend)}`, bet = me?.bet && t.ph ? `Your bet ${fine(me.bet)}` : '';
  if (tall) { if (betting) { const { zy, Z } = b, r = Math.min(31, Z * .24); text(PW.bet ? `Your bet: ${fine(PW.bet)}` : 'Tap the chips to bet', VW / 2, zy + 22, 19, PW.bet ? '#ffd23e' : '#fff3d6'); chips(K.CHIPS.map((_, i) => [VW / 2 + (i - 2.5) * Math.min(70, VW / 6.2), zy + 34 + r]), r) } text(coins, 18 * k, VH - b.sb - 60 * k, 18, '#ffd23e', 'left'); if (bet) text(bet, 18 * k, VH - b.sb - 60 * k - 24, 17, '#ffd23e', 'left') }
  else { const L = App.safe.left * k, lx = L + (X - L) / 2, wide = X - L - 10, ch = VH - b.sb; if (betting) { const r = Math.min(34, wide / 4.4, VH / 17), top = ch - 44 - r * 5.4; chips(K.CHIPS.map((_, i) => [lx + (i % 2 ? 1 : -1) * r * 1.08, top + Math.floor(i / 2) * r * 2.15]), r); bjFit(PW.bet ? `Your bet: ${fine(PW.bet)}` : 'Tap to bet', lx, top - r - 9, 17, PW.bet ? '#ffd23e' : '#fff3d6', wide) } bjFit(coins, lx, ch - 12, 17, '#ffd23e', wide); if (bet) bjFit(bet, lx, ch - 35, 17, '#ffd23e', wide) }
}
function pwPrompt() {
  const on = !panelKind, t = PW.t, s = pwMe(); padShow(on); $('joy').className = 'gone'; $('bbs').className = 'duo'; padSet('b3', 'Rules', 0, 'odds', '');
  if (pwBetting()) { padSet('b1', 'Deal', 0, 'deal', PW.bet ? 'go' : 'dim'); padSet('b2', 'Clear', 0, 'nobet', PW.bet ? '' : 'dim') }
  else if (pwSetting()) { padSet('b1', 'Done', 0, 'tick', PaiGow.legal(s.cards, pwSet()) ? 'go' : 'dim'); padSet('b2', 'Set for me', 0, 'wand', '') }
  else { $('b2').hidden = true; if (t.ph === 2) padSet('b1', `Next in ${pwNextIn()}`, 0, 'deal', pwNextOk() ? 'go' : 'dim'); else $('b1').hidden = true }
  setText($('bBack'), 'Leave'); $('bBack').hidden = !on; $('bBox').hidden = true; setText($('hint'), '');
}
// friends who aren't here hear once that a table has opened
function pwInvites() { if (PW.t && (scene !== 'garage' || !atCoco())) clearPW(); if (panelKind === 'paigow' && !PW.t && PW.list !== pwList()) pwMenu(); for (const o of playing()) { if (!pwTable(o) || pwFull(o.pw.t)) continue; const key = o.id + '@' + o.joined; if (PW.heard.get(key) > T) continue; PW.heard.set(key, T + 600); if (cardsOn()) continue; toast(`${o.name} is playing pai gow poker at Coco's, and there's a seat for you.`, 5000); tune([659, 784]) } }

// ---------- bike park ----------
// The course and the rules of a run are in tricks.js. Friends who are here at the same time ride along, see-through
const fine = n => n.toLocaleString('en-US'), myTrick = () => LB.me?.x.trick?.v || 0;
function enterPark() { fade = .6; scene = 'park'; PK = { s: Tricks.start(), go: false, press: false, pops: [], ph: 0, lift: 0 }; stopInput(); $('toasts').replaceChildren(); tone(330, .3, .08, 'triangle', 0, 660); parkScreen(); if (Date.now() - LB.at > 20000 && !LB.busy) readBoard().then(() => { if (panelKind === 'park') parkScreen() }) }
function leavePark() { if (scene !== 'park') return; PK = null; scene = 'ride'; held = false; fade = .6; if (panelKind === 'park') hide(); cv.focus({ preventScroll: true }) }
function runTricks() { PK = { s: Tricks.start(), go: true, press: false, pops: [], ph: 0, lift: 0 }; hide(); tune([392, 523, 659], .08); cv.focus({ preventScroll: true }) }
function parkScreen(end) {
  const top = Board.rank(LB.all, 'trick', 'a').slice(0, 5), btn = touch ? 'Jump' : 'Space', [l, r] = touch ? ['the stick left', 'right'] : ['the left arrow', 'the right arrow'];
  show('park', el('div', { cls: 'win' }, el('h2', {}, end ? `${fine(end.score)} points` : 'Bike park'),
    end ? el('p', {}, end.score > end.was ? end.was ? `A new best! Your old one was ${fine(end.was)}.` : 'That\'s your first score. Can you beat it?' : `Your best is ${fine(end.was)}.`) : myTrick() > 0 && el('p', {}, `Your best is ${fine(myTrick())}.`),
    end ? el('p', { cls: 'soft' }, `${end.tricks} ${end.tricks === 1 ? 'trick' : 'tricks'} landed, ${end.falls} ${end.falls === 1 ? 'fall' : 'falls'}. Best trick: ${fine(end.best)} points.`)
      : el('p', { cls: 'soft' }, `Hold ${btn} on a ramp and let go at the top to jump. In the air, hold ${l} for a backflip or ${r} for a front flip, and tap ${touch ? 'Spin' : 'X'} to spin. Let go in time and the bike levels out for the landing. Jump onto the yellow rails to grind. Each trick you land is worth more than the last, up to 5 times, until you fall.`),
    paidLine(end?.paid), el('div', { cls: 'rowb' }, el('button', { cls: 'grow', on: runTricks }, end ? 'Go again' : 'Start')), el('h3', {}, 'High scores'), top.length ? el('div', { cls: 'items' }, ...top.map((q, i) => el('div', { cls: 'rank' + (q.id === pid ? ' me' : '') }, el('span', { cls: 'n n' + (i + 1) }, i + 1), face(q.r), el('span', { cls: 'who' }, q.r.n), el('span', { cls: 'money' }, fine(q.v))))) : el('p', { cls: 'soft' }, 'Nobody has one yet.'),
    el('div', { cls: 'rowb' }, el('button', { cls: 'alt', on: leavePark }, 'Leave the park'))));
}
function parkPrompt() {
  const on = PK.go && !panelKind, s = PK.s, air = s.air > 0; padShow(on); padSet('b1', !air && s.charge > 0 ? 'Let go' : 'Jump', 6, 'up', air ? 'dim' : s.charge > 0 ? 'go' : ''); padSet('b2', 'Spin', 0, 'spin', air ? '' : 'dim'); padSet('b3', 'Sprint', 5, 'fast', air ? 'dim' : HC.tb ? 'on' : '');
  setText($('bBack'), 'Leave the park'); $('bBack').hidden = !!panelKind; setText($('bBox'), 'Start over'); $('bBox').hidden = !on; setText($('hint'), '');
}
const ROUND = [['side'], ['dside'], ['down'], ['dside', 1], ['side', 1], ['uside', 1], ['up'], ['uside']];        // once around, for a spin
function stunt(av, x, y, a, spin, ph, z, look) {
  const [v, back] = ROUND[Math.round(spin * 8) % 8]; g.save(); g.translate(x, y - 26 * z); g.rotate(a); spr(g, av, v + Math.floor(ph) % 8, 0, 26 * z, { ...look, flip: !!back, k: z }); g.restore();
}
function drawPark(dt) {
  const s = PK.s, z = VW < 500 ? .82 : 1.05, base = VW < 500 ? VH * .66 : VH * .72;
  if (PK.go && (!panelKind || s.done)) { Tricks.step(s, { lean: panelKind ? 0 : lean() || (HC.tb && !(PK.s.air > 0) ? 1 : 0), held: held && !panelKind, press: PK.press }, dt); PK.press = false; PK.ph += s.air > 0 || s.rail ? 0 : s.v * dt / 16 }
  for (const e of s.ev.splice(0)) {
    if (e.k === 'jump') tone(300, .18, .07, 'triangle', 0, 620); if (e.k === 'rail') tone(900, .3, .05, 'sawtooth', 0, 700); if (e.k === 'land') tone(150, .08, .06);
    if (e.k === 'crash') { tone(180, .4, .1, 'sawtooth', 0, 60); App.buzz([40, 40, 80]); PK.pops.push({ t: 0, n: e.n, c: '#ff6b5a' }) }
    if (e.k === 'trick') { tune([523, 659, 784, 1047].slice(0, 2 + Math.min(2, e.m - 1)), .07); App.buzz(25); PK.pops.push({ t: 0, n: e.n + (e.clean ? ', perfect!' : ''), p: '+' + fine(e.p), c: '#ffd23e' }) }
    if (e.k === 'done') { tune([523, 659, 784, 1047, 1319], .09); PK.out = 1.6 }
  }
  if (PK.out > 0 && (PK.out -= dt) <= 0) { const end = { score: s.score, tricks: s.tricks, falls: s.falls, best: s.best, was: myTrick(), paid: payFor('tricks', Earn.tricks(s.score), { score: s.score }) }; if (s.score) onBoard(b => { const r = Board.trick(b, s.score, Date.now()); saveBoard(); for (const m of r.got) toast('Achievement: ' + m.n + '!', 5000) }); parkScreen(end) }
  const cam = s.x - VW * (VW < 500 ? .26 : .3) / z, high = Math.max(0, (s.h + 120) * z - base + 110); PK.lift = lerp(PK.lift, high, Math.min(1, dt * 6)); const lift = PK.lift, X = x => (x - cam) * z, Y = h => base + lift - h * z;
  Tricks.draw({ pics: { strip: IMG.park, sky: IMG.parksky, ramps: IMG.ramps }, q: g, W: VW, Hh: VH, base, z, cam, lift, T, skin: { ...Season.now.trees, lawn: Season.id === 'fall' ? '#4f9a3f' : Season.now.ground, ...(Season.id === 'winter' ? { winter: 1, sky: ['#7fa6cc', '#a3c0dc', '#c4d8ea', '#e4eef6'] } : {}) }, words: (t, x, y, k) => text(t, x, y, k) }); falling(cam * z * .35);
  for (const o of playing()) if (o.scene === 'park') { const q = smooth(o, dt); q.tx = q.tx == null || Math.abs(q.tx - o.tx) > 400 ? o.tx : lerp(q.tx, o.tx, Math.min(1, dt * 9)); q.ty = q.ty == null || Math.abs(q.ty - o.ty) > 300 ? o.ty : lerp(q.ty, o.ty, Math.min(1, dt * 12)); const x = X(q.tx); if (x < -80 || x > VW + 80) continue; g.globalAlpha = .6; stunt(o.av, x, Y(q.ty), o.tr, o.ts, q.tx / 16, z, { paint: o.paint, look: o.look }); g.globalAlpha = 1; tag(o.av, o.name + (o.tp ? ' ' + fine(o.tp) : ''), x, Y(q.ty) - 104 * z, 15, AVATARS[o.av].c, -1); bubble(o.id, x, Y(q.ty) - 118 * z) }
  const x = X(s.x), y = Y(s.h), floor = Y(Tricks.at(s.x)); g.fillStyle = '#14122455'; g.beginPath(); g.ellipse(x, floor + 2, Math.max(12, 34 - (floor - y) * .08) * z, 5 * z, 0, 0, 7); g.fill();
  if (s.down > 0) { stunt(P.av, x, y + 4, 1.45 + Math.sin(Math.min(1, (1.5 - s.down) * 3) * Math.PI) * .3, 0, 0, z, { paint: paintNo(), look: lookNo() }); for (let i = 0; i < 4; i++) { const a = T * 5 + i * 1.57; text('★', x + 40 * z + Math.cos(a) * 26, y - 44 * z + Math.sin(a) * 8, 15, '#ffd23e') } }
  else stunt(P.av, x, y + (s.charge > 0 ? 3 : 0), s.a, s.left > 0 ? 1 - s.left % 1 : 0, PK.ph, z, { paint: paintNo(), look: lookNo() });
  if (s.rail && !still) for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#ffd23e' : '#fff3d6'; g.fillRect(x - 10 - Math.random() * 50, y + 4 - Math.random() * 18, 4, 4) }
  bubble(pid, x, y - 104 * z);
  if (!PK.go) return; const top = (VW < 500 ? 172 : 46) + App.safe.top * VW / innerWidth; text(fine(s.score), VW / 2, top, 40, '#fff3d6'); if (s.mult > 1) text('Next trick x' + s.mult, VW / 2, top + 24, 19, '#ffd23e');
  { const w = Math.min(220, VW * .5), a = VW / 2 - w / 2, yy = top + 34; g.fillStyle = '#141224'; g.fillRect(a - 2, yy - 2, w + 4, 9); g.fillStyle = '#78a6ee'; g.fillRect(a, yy, w * clamp(s.x / Tricks.END, 0, 1), 5) }
  if (s.air > .1) { const [n] = Tricks.worth(s); if (n) text(n, x, y - 112 * z, 18, '#fff3d6') }
  PK.pops = PK.pops.filter(p => (p.t += dt) < 1.7); PK.pops.forEach((p, i) => { const yy = top + 84 + (PK.pops.length - 1 - i) * 46 - Math.max(0, .2 - p.t) * 60; g.globalAlpha = Math.min(1, (1.7 - p.t) * 3); text(p.n, VW / 2, yy, 24, p.c); if (p.p) text(p.p, VW / 2, yy + 23, 19); g.globalAlpha = 1 });
}

// ---------- golf ----------
// The holes, the rules and the pictures are in golf.js. Friends on the same hole can be seen playing it
// GF.s: my round. vs: the match I'm in: { room: when the one who set it up joined, no: which match, who: the others, by when they joined }. lob: a match that hasn't started. cpu: the computer's round
const GQ = { told: new Set() };
const myGolf = () => LB.me?.x.golf?.v || 0;
function enterGolf() { fade = .6; scene = 'golf'; GF ||= { s: null, cam: {} }; GF.pops = []; stopInput(); $('toasts').replaceChildren(); tone(523, .25, .08, 'triangle', 0, 784); golfScreen(); golfStep(); if (Date.now() - LB.at > 20000 && !LB.busy) readBoard().then(() => { if (panelKind === 'golf' && !GF.end && !GF.lob && !GF.ask) golfScreen() }) }
function leaveGolf() { if (scene !== 'golf') return; stopInput(); if (GF.vs && !GF.end) { toast('You left the match.'); GF = null } else if (GF.s?.st === 'done' || GF.vs) GF = null; else { GF.end = GF.lob = GF.ask = null; if (GF.s) toast('Your round is waiting. Come back and pick up where you left off, any time before you quit the game.', 5000) } scene = 'ride'; held = false; fade = .6; if (panelKind === 'golf') hide(); cv.focus({ preventScroll: true }) }
function runGolf(more = {}) { GF = { s: Golf.start(Math.random, more.seed), cam: {}, pops: [], ...more }; $('toasts').replaceChildren(); hide(); fade = .5; tune([523, 659, 784], .08); cv.focus({ preventScroll: true }) }
const golfCpu = l => { const av = cpuNext(P.av), seed = Math.floor(Math.random() * 1e6); GF_LAST.level = l; runGolf({ seed, cpu: { s: Golf.start(Math.random, seed), m: {}, level: l, name: AVATARS[av].name, av, card: [] } }) }, GF_LAST = { level: 1, team: false };
const golfClub = by => { if (scene === 'golf' && !panelKind && GF.s && Golf.club(GF.s, by)) tone(520, .06, .05) };
// ---- a match with friends. Whoever opens it starts it, and after that everyone keeps their own score, so it goes on if someone leaves ----
const golfOpen = () => playing().filter(o => o.scene === 'golf' && o.golf.mode === 1 && o.golf.room === o.joined);
function hostGolf() { GF = { s: null, cam: {}, pops: [], lob: { host: true, j: joined, no: 1 + Math.floor(Math.random() * 999998), team: GF_LAST.team } }; golfLobby() }
function joinGolf(o) { if (golfIn({ j: o.joined, no: o.golf.no }).length >= 4) { golfScreen(); return toast(o.name + '\'s match is full.') } GF = { s: null, cam: {}, pops: [], lob: { j: o.joined, no: o.golf.no, name: o.name, id: o.id, team: o.golf.team } }; golfLobby() }
const golfIn = l => playing().filter(o => o.scene === 'golf' && o.golf.room === l.j && o.golf.no === l.no && o.golf.mode > 0);
function startGolf(l) { const who = {}; for (const o of golfIn(l)) if (l.host ? o.golf.mode === 2 : true) who[o.joined] = { id: o.id, name: o.name, av: o.av, card: [], seen: T }; runGolf({ seed: l.no, vs: { room: l.j, no: l.no, who, team: l.team } }); GF.s.team = !!l.team }
function golfLobby() {
  const l = GF.lob, os = golfIn(l), key = JSON.stringify([l.no, l.team, os.map(o => o.id)]); if (l.key === key && panelKind === 'golf' && panel.dataset.lob === '1') return; l.key = key;
  show('golf', el('div', { cls: 'win' }, el('h2', {}, 'Golf match'), el('p', {}, l.host ? os.length ? 'Start when everyone is here.' : 'Friends who are playing get an invite. Waiting for someone to join.' : `Waiting for ${l.name} to start.`),
    el('div', { cls: 'items' }, ...[{ name: 'You', av: P.av }, ...os].map(o => el('div', { cls: 'rank' }, el('span', { cls: 'who' }, o.name), el('span', { cls: 'money' }, o.name === 'You' || o.golf.mode === 1 ? o.joined === l.j || l.host && !o.id ? 'Host' : 'Ready' : 'Ready')))),
    el('h3', {}, 'How do you want to play?'), el('div', { cls: 'rowb' }, ...['Regular', 'Scramble'].map((n, i) => el('button', { cls: (!!l.team === !!i ? '' : 'alt ') + 'grow', disabled: !l.host, 'aria-pressed': String(!!l.team === !!i), on: () => { GF_LAST.team = l.team = !!i; golfLobby() } }, n))),
    el('p', { cls: 'soft' }, l.team ? 'You\'re all one team. Everyone hits, then everyone plays the next shot from the best ball. See how low your team can go.' : 'Everyone plays their own ball, and the fewest strokes after nine holes wins. The next hole starts when everyone has finished this one.'),
    el('div', { cls: 'rowb' }, l.host && el('button', { cls: 'grow', disabled: !os.length, on: () => startGolf(l) }, 'Start the match'), el('button', { cls: 'alt', on: () => { GF.lob = null; golfScreen() } }, l.host ? 'Cancel' : 'Never mind'))));
  panel.dataset.lob = '1';
}
// invites, the lobby and what the others have scored. Runs in every scene
function golfStep() {
  const l = GF?.lob, v = GF?.vs, on = scene === 'golf';
  if (on && l) { if (!l.host) { const o = playing().find(o => o.id === l.id); if (!o || o.scene !== 'golf' || o.golf.room !== l.j || o.golf.no !== l.no || !o.golf.mode) { GF.lob = null; toast(l.name + ' closed the match.'); golfScreen(); return } l.team = o.golf.team; if (o.golf.mode === 3) return startGolf(l) } if (panelKind === 'golf') golfLobby(); return }
  if (on && v) {
    let news = false; for (const o of golfIn({ j: v.room, no: v.no })) if (o.golf.mode === 3 || v.who[o.joined]) { const w = v.who[o.joined] ||= { id: o.id, name: o.name, av: o.av, card: [] }; if (o.golf.beat !== w.beat || w.beat == null) { w.beat = o.golf.beat; w.seen = T; if (w.gone) { w.gone = false; news = true; toast(w.name + ' is back.') } } w.at = o.golf; if (o.golf.mode === 3 && o.golf.card.length > w.card.length) { w.card = o.golf.card.slice(0, 9); news = true } }
    for (const w of Object.values(v.who)) if (!w.gone && w.card.length < 9 && T - w.seen > (playing().some(o => o.id === w.id && o.scene === 'golf' && o.golf.no === v.no) ? 20 : 6)) { w.gone = true; news = true; toast(w.name + ' left the match.') }
    if (v.team && !GF.end) teamGolf(v);
    if (news && GF.end && panelKind === 'golf') golfScreen();
  }
  if (on && GF.ask && !golfOpen().some(o => o.id === GF.ask)) { GF.ask = null; if (panelKind === 'golf') golfScreen() }
  for (const o of golfOpen()) {
    const key = o.id + 'g' + o.golf.no; if (GQ.told.has(key) || on && (v && !GF.end || GF.ask)) continue;
    if (!on) { if (!GQ.told.has(key + 'far')) { GQ.told.add(key + 'far'); toast(`${o.name} is starting a golf match. Ride to the golf course!`, 6000); tune([659, 784]) } continue }
    if (panelKind && panelKind !== 'golf' || GF.s && !['aim', 'done'].includes(GF.s.st)) continue; GQ.told.add(key); GF.ask = o.id; tune([659, 784, 988]);
    show('golf', el('div', { cls: 'win' }, el('h2', {}, `${o.name} wants to play golf!`), el('p', {}, (o.golf.team ? 'A scramble: you\'re one team, and everyone plays from the best ball.' : 'Nine holes, everyone at once. Fewest strokes wins.') + (GF.s && GF.s.st !== 'done' ? ' Joining ends the round you\'re on.' : '')), el('div', { cls: 'rowb' }, el('button', { on: () => { const q = golfOpen().find(q => q.id === o.id); GF.ask = null; q ? joinGolf(q) : (golfScreen(), toast(o.name + ' closed the match.')) } }, 'Join'), el('button', { cls: 'alt', on: () => { GF.ask = null; GF.s && !GF.end ? hide() : golfScreen() } }, 'Not now'))));
  }
}
// a scramble: when every ball is down, everyone goes to the best one
function teamGolf(v) {
  const s = GF.s, live = Object.entries(v.who).filter(([, w]) => !w.gone && w.at?.mode === 3); if (!['wait', 'aim', 'power'].includes(s.st)) return;
  const on = live.find(([, { at: a }]) => a.y > 0 && (a.i > s.i || a.i === s.i && a.card.length === s.i && a.turn > s.base)); if (on) { const a = on[1].at; Golf.catchUp(s, a.i, a.turn, a.x, a.y, a.card.slice(0, a.i)); GF.pops = []; return }
  const fin = s.st === 'wait' && live.find(([, { at: a }]) => a.i === s.i && a.card.length === s.i + 1); if (fin) { s.by = fin[1].name; return Golf.holed(s, fin[1].at.card[s.i]) }
  if (s.st !== 'wait' || live.some(([, { at: a }]) => a.i !== s.i || a.turn !== s.base || !a.got || a.card.length > s.i)) return;
  const balls = [{ x: Math.round(s.x), y: Math.round(s.y), got: s.got, id: joined }, ...live.map(([j, { at: a }]) => ({ x: a.bx, y: a.by, got: a.got, id: +j }))].sort((a, b) => a.id - b.id), id = Golf.together(s, balls); if (s.st !== 'sunk' && live.length) golfSay(id === joined ? 'Your ball!' : v.who[id].name + '\'s ball!', id === joined ? '#8df08a' : AVATARS[v.who[id].av].c); s.by = id === joined ? '' : v.who[id]?.name;
}
// the others I'm playing against: [{ name, av, card, gone }]
const golfFoes = () => GF?.cpu ? [GF.cpu] : GF?.vs ? Object.values(GF.vs.who) : [], cardSum = c => c.reduce((a, n) => a + n, 0), cardOver = c => cardSum(c) - c.reduce((a, _, i) => a + GF.s.hs[i].par, 0);
const golfWait = () => GF.vs?.team ? GF.s.st === 'wait' ? golfFoes().filter(w => !w.gone && !(w.at?.i === GF.s.i && w.at.turn === GF.s.base && w.at.got)) : [] : GF.s.st === 'sunk' ? golfFoes().filter(w => !w.gone && w.card.length <= GF.s.i) : [];        // still on this hole, or in a scramble, still hitting
function golfResult() {
  if (GF.vs?.team) return { t: 'Your team shot ' + GF.end.n, win: GF.end.n <= Golf.PAR };
  const n = GF.end.n, all = golfFoes(), busy = all.filter(w => !w.gone && w.card.length < 9), done = all.filter(w => w.card.length === 9), low = Math.min(n, ...done.map(w => cardSum(w.card))), best = done.filter(w => cardSum(w.card) === low);
  if (busy.length) return { t: `Waiting for ${busy.map(w => w.name).join(' and ')}` }; if (!done.length) return { t: 'You win! Everyone else left', win: true }; if (n > low) return { t: `${best.map(w => w.name).join(' and ')} ${best.length > 1 ? 'win' : 'wins'}` }; return best.length ? { t: `You tied with ${best.map(w => w.name).join(' and ')}`, win: true } : { t: 'You win!', win: true };
}
// before, during and after a round. During one it's the scorecard
function golfScreen() {
  if (GF.lob) { GF.lob.key = ''; return golfLobby() }
  const s = GF.s, end = GF.end, on = s && !end, was = myGolf(), team = !!GF.vs?.team, foes = team ? [] : golfFoes(), top = Board.rank(LB.all, 'golf', 'a').slice(0, 5), [l, h, c] = touch ? ['the round stick', 'Swing', 'Club'] : ['the left and right arrows', 'Space', 'X'], say = n => `${n} strokes, ${n === Golf.PAR ? 'even par' : Math.abs(n - Golf.PAR) + (n < Golf.PAR ? ' under par' : ' over par')}`, res = end && (foes.length || team) ? golfResult() : null;
  if (res && !res.t.startsWith('Waiting') && !end.told) { end.told = true; tune(res.win ? [523, 659, 784, 1047, 1319] : [440, 392], .1) }
  const card = s && el('div', { cls: 'golfcard', role: 'table', 'aria-label': 'Scorecard' }, ...[['Hole', ...Array.from({ length: 9 }, (_, i) => i + 1), 'Total'], ['Par', ...s.hs.map(q => q.par), Golf.PAR], [team ? 'Team' : 'You', ...s.hs.map((_, i) => s.card[i] ?? ''), s.card.length ? Golf.total(s) : ''], ...foes.map(w => [w.name, ...s.hs.map((_, i) => w.card[i] ?? ''), w.gone && w.card.length < 9 ? 'left' : w.card.length ? cardSum(w.card) : ''])].map((r, j) => { const p = j === 2 ? s.card : foes[j - 3]?.card; return el('div', { role: 'row' }, ...r.map((v, i) => el('span', { role: 'cell', cls: p && i && i < 10 && p[i - 1] ? p[i - 1] < s.hs[i - 1].par ? 'low' : p[i - 1] > s.hs[i - 1].par ? 'high' : '' : '' }, v))) }));
  const pals = playing().filter(o => o.scene === 'golf' && o.golf.y > 0), open = golfOpen(), quiet = !on || !GF.vs;
  show('golf', el('div', { cls: 'win' }, el('h2', {}, res ? res.t : end ? say(end.n) : on ? 'Scorecard' : 'Golf'), res && el('p', {}, team ? `${say(end.n)[0].toUpperCase() + say(end.n).slice(1)}, with ${golfFoes().map(w => w.name).join(' and ')}.` : 'You: ' + say(end.n) + '.'),
    end ? !team && el('p', {}, !end.was ? 'That\'s your first round. Can you beat it?' : end.n < end.was ? `A new best! Your old one was ${end.was}.` : `Your best is ${end.was}.`) : !on && was > 0 && el('p', {}, `Your best round is ${say(was)}.`), paidLine(end?.paid, end?.xp), end && end.won + end.prize + end.coins > 0 && el('p', {}, 'More coins: ' + [end.won && `+${end.won} on the course`, end.prize && `+${end.prize} for ${end.n < Golf.PAR ? 'beating par' : 'matching par'}`, end.coins && `+${end.coins} for your first round today`].filter(Boolean).join(', ') + '.'), card,
    on && el('p', { cls: 'soft' }, `Hole ${s.i + 1} of 9${s.card.length ? `, ${Golf.vs(Golf.over(s))}${Golf.over(s) ? '' : ' par'} so far` : ''}.`),
    el('div', { cls: 'rowb' }, on ? el('button', { cls: 'grow', on: hide }, 'Keep playing') : el('button', { cls: 'grow', on: () => runGolf() }, 'Play alone'), on && !foes.length && el('button', { cls: 'alt', on: () => runGolf() }, 'Start over'), el('button', { cls: 'alt', on: leaveGolf }, on && GF.vs ? 'Leave the match' : 'Leave the course')),
    quiet && el('h3', {}, 'With friends'), quiet && el('div', { cls: 'rowb' }, ...open.map(o => el('button', { cls: 'grow', on: () => { const q = golfOpen().find(q => q.id === o.id); q ? joinGolf(q) : golfScreen() } }, `Join ${o.name}'s match`)), el('button', { cls: 'alt grow', on: hostGolf }, end && GF.vs ? 'Play another match' : 'Start a match')),
    quiet && el('h3', {}, 'Against the computer'), quiet && el('div', { cls: 'rowb' }, ...Golf.LEVELS.map((q, i) => el('button', { cls: 'alt grow', on: () => golfCpu(i) }, q.n))),
    quiet && on && el('p', { cls: 'soft' }, 'Starting a new game ends this round.'),
    !on && !end && el('p', {}, 'Every round is a new course: nine holes out of 100, in three different places. Roll over a purple pad for a boost, pick up coins, and stop your first shot in the white ring on a par 3 for more. Two holes each round are wild.'),
    !on && !end && el('p', { cls: 'soft' }, `Aim with ${l}. Hold ${h} and let go when the needle is in the green. Early goes short and left, late goes long and right. The brightest part is a perfect shot. The wind moves the ball, so aim against it. ${c} changes clubs. Now and then a swing just goes wrong, about 1 in 6, so leave room for a slice. Greens slope: watch which way the white specks slide, and aim your putt to the high side.`),
    !on && !end && el('p', {}, `Coins: a birdie pays ${Golf.pay(3, 4, P.lvl)}, an eagle ${Golf.pay(2, 4, P.lvl)}, and a hole in one ${Golf.pay(1, 3, P.lvl)}. Finish at par or better for ${Golf.prize(Golf.PAR, P.lvl)} more, plus 2 for every stroke under. A scramble pays half of that. Finishing a round pays ${Earn.coins(P.lvl) * Earn.golf(1, 1)} coins at par or better, or ${Earn.coins(P.lvl) * Earn.golf(1, 0)} over par, and XP too.`),
    pals.length > 0 && !GF.vs && el('p', {}, 'On the course: ' + pals.map(o => `${o.name}, hole ${o.golf.i + 1}${o.golf.n ? ' (' + Golf.vs(o.golf.n) + ')' : ''}`).join(', ')),
    el('h3', {}, 'Best rounds'), top.length ? el('div', { cls: 'items' }, ...top.map((q, i) => el('div', { cls: 'rank' + (q.id === pid ? ' me' : '') }, el('span', { cls: 'n n' + (i + 1) }, i + 1), face(q.r), el('span', { cls: 'who' }, q.r.n), el('span', { cls: 'money' }, SCORE.g(q.v))))) : el('p', { cls: 'soft' }, 'Nobody has one yet.')));
}
function golfPrompt() {
  const s = GF.s, on = !!s && !panelKind && s.st !== 'done', aim = on && s.st === 'aim', go = on && s.st === 'power'; padShow(on); padSet('b1', go ? 'Let go' : s?.club === Golf.PUTT ? 'Putt' : 'Swing', 1, 'club', go ? 'go' : aim ? '' : 'dim'); padSet('b2', 'Club', 0, 'spin', aim ? '' : 'dim'); $('b2').hidden = !!s && s.lie === 'green'; $('b3').hidden = true;
  setText($('bBack'), 'Leave'); $('bBack').hidden = !!panelKind; setText($('bBox'), 'Scorecard'); $('bBox').hidden = !on; setText($('hint'), aim && !touch && s.i === 0 && s.shots < 2 ? 'Left and right to aim. Hold Space, and let go in the green' : '');
}
function golfDone() {
  const s = GF.s, n = Golf.total(s), was = myGolf(), day = today1(), team = s.team; let coins = 0, xp = 0;      // a scramble isn't my own score, so it earns the day's coins but isn't a best round
  delete P.equip.gbest; if (P.equip.golf !== day) { P.equip.golf = day; coins = Earn.coins(P.lvl); P.coins += coins; xp = 10 + 2 * P.lvl; gainXp(xp) }
  if (!team) onBoard(b => { const r = Board.golf(b, n, Date.now()); saveBoard(); for (const m of r.got) toast('Achievement: ' + m.n + '!', 5000) }); const prize = Golf.prize(n, P.lvl, team); P.coins += prize; GF.end = { n, was, coins, prize, xp, won: GF.coins || 0, paid: payFor('golf', Earn.golf(n, Golf.PAR)) }; hud(); save(); golfScreen();
}
// what friends see: the match I'm in, which hole, where I'm standing, my ball, what I'm doing and my score
function golfOut() {
  if (scene !== 'golf' || !GF) return {}; const l = GF.lob, v = GF.vs, o = l ? { om: l.host ? 1 : 2, ow: l.j, oi: l.no, oj: +!!l.team } : v ? { om: 3, ow: v.room, oi: v.no, oj: +!!v.team, ov: Math.floor(T) % 100 } : {}, s = GF.s; if (!s) return o;
  const away = Golf.AWAY.includes(s.st), [x, y] = away ? s.from : [s.x, s.y], r = Math.round; return { ...o, oh: s.i, ox: r(x), oy: r(y), on: s.base, ok: s.got, os: s.st === 'power' || s.st === 'swing' ? 1 : s.st === 'wait' && s.got === 2 ? 3 : away ? 2 : s.st === 'sunk' && s.last.n <= s.last.par ? 3 : s.st === 'sunk' || s.st === 'done' ? 4 : 0, ot: Golf.over(s), od: s.club, ob: r(s.x), oe: r(s.y), og: r(s.h), op: r(s.p * 20) / 20, oc: +s.card.join('') || 0 };
}
function golfSay(n, c = '#fff3d6', p = '') { GF.pops = [{ t: 0, n, c, p }] }
// the others on this hole, as golf.js draws them
function golfPals(s, dt) {                                 // only the ones in my match: anyone else is on a course of their own
  const one = (av, name, id, x, y, st, club, t, p, bx, by, bh, look, solid) => ({ x, y, ...(st === 3 || st === 4 ? {} : { bx, by, bh }), c: AVATARS[av].c, draw: (X, Y, k, up) => { const putt = club === Golf.PUTT; g.globalAlpha = solid ? 1 : .8; Golf.golfer(g, spr, av, X, Y, k, ...(st === 1 ? [putt ? 'pputt' : 'power', p] : st === 2 ? [putt ? 'aputt' : 'after', 0] : st === 3 ? ['yay', 0] : ['aim', 0]), t, club, { look, up }); g.globalAlpha = 1; if (k > .3) { tag(av, name, X - Golf.REACH * k, Y - 186 * k, 15, AVATARS[av].c, -1); if (id) bubble(id, X - Golf.REACH * k, Y - 204 * k) } } });
  const L = playing().filter(o => Object.hasOwn(GF.vs?.who || {}, o.joined) && o.scene === 'golf' && o.golf.i === s.i && o.golf.y > 0).map(o => { const q = smooth(o, dt), w = o.golf; if (q.gs !== w.st) { q.gs = w.st; q.gt = T } const far = q.gx == null || Math.hypot(q.gx - w.bx, q.gy - w.by) > 260, k = far ? 1 : Math.min(1, dt * 9); q.gx = lerp(q.gx ?? w.bx, w.bx, k); q.gy = lerp(q.gy ?? w.by, w.by, k); q.gh = lerp(q.gh ?? 0, w.bh, k); return one(o.av, o.name, o.id, w.x, w.y, w.st, w.d, T - q.gt, w.p, q.gx, q.gy, q.gh, o.look) });
  const c = GF.cpu; if (c && c.s.i === s.i && c.s.st !== 'done') { const q = c.s, away = Golf.AWAY.includes(q.st), [x, y] = away ? q.from : [q.x, q.y]; L.push(one(c.av, c.name, 0, x, y, q.st === 'power' || q.st === 'swing' ? 1 : away ? 2 : q.st === 'sunk' ? q.last.n <= q.last.par ? 3 : 4 : 0, q.club, q.t, q.st === 'swing' ? 1 : q.p, q.x, q.y, q.h, 0)) } return L;
}
// a birdie gets confetti, and anything better gets fireworks too
function party() {
  const p = GF.party, t = p ? T - p.t : 9; if (t > 2.4) return; const C = ['#ff4a6b', '#ffd23e', '#4fd04a', '#4ab8ff', '#c884ff', '#ffffff'];
  for (let i = 0; i < 80; i++) { const a = Golf.hash(i, 3), b = Golf.hash(5, i), x = VW * a + Math.sin(t * 4 + i) * 14, y = -30 - b * 160 + t * (200 + b * 190); if (y > VH) continue; g.fillStyle = C[i % 6]; g.globalAlpha = clamp((2.4 - t) * 2, 0, 1); g.fillRect(x, y, 7, 3 + Math.abs(Math.sin(t * 9 + i)) * 7) }
  if (p.big) for (let k = 0; k < 5; k++) { const u = t - k * .34; if (u < 0 || u > 1) continue; const x = VW * (.15 + .7 * Golf.hash(k, 9)), y = VH * (.12 + .2 * Golf.hash(9, k)); g.fillStyle = C[k]; g.globalAlpha = 1 - u; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, r = 95 * Math.sqrt(u) * (i % 2 ? 1 : .6); g.fillRect(x + Math.cos(a) * r - 2, y + Math.sin(a) * r + 34 * u * u - 2, 5, 5) } } g.globalAlpha = 1;
}
function drawGolf(dt) {
  const tall = VW < 500, u = VW / innerWidth, tight = tall && VW - 14 - (122 + App.safe.right) * u < 245, y = Math.round((tall ? (tight ? 130 : 70) * u : 18) + App.safe.top * u), foot = (tall ? 205 * u : 56) + App.safe.bottom * u, top = y + 100;      // the round buttons and the ones along the top keep their size, so on a small phone they take more of the picture
  if (!GF.s) { const h = GF.back ||= Golf.start(); h.st = 'aim'; Golf.draw({ q: g, s: h, cam: GF.cam, VW, VH, T, dt, season: Season.id, words: text, me: (x, y, k, up) => Golf.golfer(g, spr, P.av, x, y, k, 'aim', 0, T, false, { look: lookNo(), up }), top, foot }); return falling() }
  const s = GF.s, foes = golfFoes(), wait = foes.length ? golfWait() : []; s.hold = s.st === 'sunk' && wait.length > 0; if ((!panelKind || GF.vs && s.st !== 'aim' && s.st !== 'intro') && s.st !== 'done') Golf.step(s, { lean: panelKind ? 0 : lean(), held: held && !panelKind }, dt);
  if (GF.cpu && (!panelKind || GF.end)) { const c = GF.cpu, l = Golf.LEVELS[c.level]; for (let n = GF.end ? 12 : 1; n--;) if (c.s.st !== 'done') { c.s.hold = !GF.end && s.st !== 'done' && c.s.i >= s.i; Golf.step(c.s, Golf.bot(c.s, l, c.m), dt); c.s.ev.length = 0 } if (c.card.length !== c.s.card.length) { c.card = [...c.s.card]; if (GF.end && c.card.length === 9 && panelKind === 'golf') golfScreen() } }
  for (const e of s.ev.splice(0)) {
    if (e.k === 'hit') { if (e.bad) { tone(210, .16, .12, 'sawtooth', 0, 110); App.buzz([20, 40, 60]); golfSay(e.bad, '#ff8a6b'); continue } tone(e.pure ? 1000 : e.good ? 900 : 520, .07, .14, 'square', 0, 260); if (e.pure) tone(1568, .12, .05, 'triangle', .06); App.buzz(20); golfSay(e.pure ? 'Perfect!' : e.good ? 'Nice shot!' : e.late ? 'Too much' : 'Not enough', e.good ? '#8df08a' : '#ffb02e') }
    if (e.k === 'putt') { tone(700, .05, .08, 'square'); GF.pops = [] } if (e.k === 'miss') golfSay(e.how, '#ffb02e');
    if (e.k === 'land') tone(170, .07, .06); if (e.k === 'sand') { tone(240, .18, .05, 'sawtooth', 0, 120); golfSay('In the sand', '#f4e8bc') } if (e.k === 'tree') { tone(320, .16, .07, 'sawtooth', 0, 140); golfSay('Hit a tree!', '#ffb02e') }
    if (e.k === 'boost') { tune([392, 523, 659, 880, 1175], .04); App.buzz([20, 20, 60]); golfSay('Boost!', '#c884ff') }
    if (e.k === 'coin' || e.k === 'near') { const n = Math.ceil((e.k === 'near' ? 4 + P.lvl * .4 : 1 + P.lvl * .1) * (Golf.wild(s) === 'gold' ? 3 : 1)); GF.coins = (GF.coins || 0) + n; P.coins += n; hud(); save(); if (e.k === 'coin') { tone(1319, .05, .08, 'square'); tone(1760, .12, .08, 'square', .05); if (GF.got?.t > T - 1.5) GF.got.n += n; else GF.got = { n }; GF.got.t = T; golfSay(`+${GF.got.n} coins`, '#ffd23e') } else { tune([784, 988, 1319], .07); golfSay('In the ring!', '#8df08a', `+${n} coins`) } }
    if (e.k === 'water') { tone(500, .4, .09, 'sine', 0, 120); App.buzz([30, 30, 60]); golfSay({ volcano: 'Into the lava!', candy: 'Into the chocolate!' }[Golf.world(s)] || 'Splash!', '#8fd0ff', 'One more stroke') } if (e.k === 'woods') golfSay('Lost in the woods', '#fff3d6', 'Free drop');
    if (e.k === 'in') { tone(260, .08, .1, 'square'); const d = e.n - e.par, won = Golf.pay(e.n, e.par, P.lvl, s.team) * (Golf.wild(s) === 'gold' ? 3 : 1); GF.won = won; if (d < 0) GF.party = { t: T, big: d < -1 || e.n === 1 }; if (won) { GF.coins = (GF.coins || 0) + won; P.coins += won; hud(); save() } if (d <= 0) { dailyDid({ par: 1 }); hud() } tune(d < 0 || e.n === 1 ? [523, 659, 784, 1047, 1319] : d === 0 ? [523, 659, 784] : [440, 392], .09); if (d <= 0) App.buzz([30, 30, 60]); if (e.n === 1 && !s.by) onBoard(b => { Board.add(b, 'ace'); const got = Board.check(b, Date.now()); saveBoard(); for (const m of got) toast('Achievement: ' + m.n + '!', 5000) }) }
    if (e.k === 'up') { GF.won = 0; tune([392, 330], .12) } if (e.k === 'done') golfDone();
  }
  const pals = golfPals(s, dt), [bx, by] = Golf.draw({ q: g, s, cam: GF.cam, VW, VH, T, dt, season: Season.id, words: text, others: pals, me: (x, y, k, up) => { Golf.golfer(g, spr, P.av, x, y, k, ...Golf.act(s), s.club, { look: lookNo(), up }); bubble(pid, x - Golf.REACH * k, y - 190 * k) }, top, foot }); if (Golf.world(s) === 'home') { calm = [[bx, by, 80], [bx + 96, by - 34, 120]]; falling(GF.cam.a * 300, 0); calm = [] } party();
  if (s.st === 'done' || panelKind) return; const h = s.hs[s.i], putt = s.club === Golf.PUTT, aiming = ['aim', 'power', 'swing'].includes(s.st), w = tall ? Math.min(268, VW - 14 - Math.round((tight ? 16 : 122) * u)) : 268, x = tall ? 14 : Math.round(VW / 2 - w / 2), o = Golf.over(s), bend = Golf.bends(s);      // the card along the top. bend: how far a putt goes to the right, and the hole is about 4 wide
  boxy(x, y, w, 46, '#0b2350'); g.fillStyle = '#dd1322'; g.fillRect(x + 8, y + 7, 30, 22); g.fillStyle = '#fff3d6'; g.fillRect(x + 6, y + 6, 3, 34); text(s.i + 1 + '', x + 23, y + 24, 20); text(`Par ${h.par}   Shot ${s.st === 'sunk' || Golf.AWAY.includes(s.st) ? Math.max(1, s.shots) : s.shots + 1}`, x + 48, y + 18, 18, '#fff3d6', 'left'); text(s.st === 'sunk' ? 'Total ' + Golf.vs(o) : putt && aiming ? s.tap ? 'Tap in' : Math.abs(bend) < 1 ? 'Straight putt' : `Slopes ${bend > 0 ? 'right' : 'left'}${Math.abs(bend) > 6 ? ' a lot' : ''}` : [Math.round(Golf.toPin(s) / Golf.YD) + ' yd', s.card.length ? 'Total ' + Golf.vs(o) : Golf.LIE[s.lie][0]].join('   '), x + 48, y + 38, 17, '#ffd23e', 'left');
  if (!putt) { const X = x + w - 34, Y = y + 17, a = s.wind.a - GF.cam.a - Math.PI / 2; g.save(); g.translate(X, Y); g.rotate(a); for (const [c, q] of [['#141224', 2], ['#8fd0ff', 0]]) { g.fillStyle = c; g.beginPath(); g.moveTo(13 + q, 0); g.lineTo(1, -8 - q); g.lineTo(1, -3 - q); g.lineTo(-12 - q, -3 - q); g.lineTo(-12 - q, 3 + q); g.lineTo(1, 3 + q); g.lineTo(1, 8 + q); g.fill() } g.restore(); text('Wind ' + Math.round(s.wind.w), X, y + 41, 15) }      // which way it blows from where they stand
  { const mw = tall ? 76 : 116, mh = tall ? 128 : 190, mx = (tall ? 19 : 26) + App.safe.left * u, my = tall ? y + 62 : (72 + App.safe.top) * u; Golf.chart(g, s, mx, my, mw, mh, Season.id, pals);
    if (GF.vs?.team) text('Team ' + Golf.vs(o), VW - 14 - App.safe.right * u, tall ? y + 76 : (150 + App.safe.top) * u, 17, '#ffd23e', 'right'); else if (foes.length) { const X = VW - 14 - App.safe.right * u; [{ name: 'You', c: '#ffd23e', n: o, d: s.card.length }, ...foes.map(w => ({ name: w.name, c: AVATARS[w.av].c, n: cardOver(w.card), d: w.card.length, gone: w.gone }))].forEach((w, i) => text(`${w.name}  ${w.gone ? 'left' : w.d ? Golf.vs(w.n) : '-'}`, X, (tall ? y + 76 : (150 + App.safe.top) * u) + i * 21, 17, w.c, 'right')) } }
  if (aiming && !(putt && s.tap && s.st === 'aim')) { const r = tall ? 42 : 46; Golf.gauge(g, s, clamp(bx + r + (tall ? 34 : 60), r + 16, VW - r - 18 - App.safe.right * u), clamp(by - 34, y + 70 + r, VH - foot - r + (tall ? 12 : 34)), r, (t, a, b, k, c) => text(t, a, b, k, c)) }
  const mid = y + 92, cx = tall ? VW / 2 + 34 : VW / 2; if (s.st === 'intro') { g.globalAlpha = clamp((2.6 - s.t) * 3, 0, 1); text(`Hole ${s.i + 1}: ${h.n}`, cx, mid, tall ? 25 : 30, '#ffd23e'); text(`Par ${h.par}, ${h.path.at(-1)[1]} yards`, cx, mid + 28, 20); if (s.i % 3 === 0) text('Welcome to ' + Golf.WORLDS[Golf.world(s)], cx, mid + 60, tall ? 22 : 27, '#8fd0ff'); if (Golf.wild(s)) text(Golf.WILD[Golf.wild(s)], cx, mid + 64 + (s.i % 3 ? 0 : 32) + Math.sin(T * 6) * 3, tall ? 30 : 36, '#c884ff'); g.globalAlpha = 1 }
  if (s.st === 'sunk') { const c = s.last.up ? '#ffb02e' : s.last.n < s.last.par ? '#8df08a' : s.last.n === s.last.par ? '#ffd23e' : '#fff3d6', k = 1 + Math.max(0, .25 - s.t) * 2, my = mid + (foes.length ? 100 : 30); text(s.last.name, VW / 2, my, (tall ? 40 : 46) * k, c); text(wait.length && s.t > 1.2 ? `Waiting for ${wait.map(w => w.name).join(' and ')}` : `${s.last.n} ${s.last.n === 1 ? 'stroke' : 'strokes'}, ${Golf.vs(o)} so far`, VW / 2, my + 32, 20); if (GF.won) text(`+${GF.won} coins`, VW / 2, my + 60, 22, '#ffd23e') }
  else if (s.st !== 'intro') { if (s.st === 'wait' && wait.length) { if (s.got === 2) text('In the hole!', VW / 2, mid + 60, tall ? 34 : 40, '#8df08a'); if (s.t > .5) text(`Waiting for ${wait.map(w => w.name).join(' and ')}`, cx, mid + 96, 20) } GF.pops = GF.pops.filter(p => (p.t += dt) < 1.5); for (const p of GF.pops) { g.globalAlpha = Math.min(1, (1.5 - p.t) * 3); const down = tall && GF.vs?.team ? 30 : 0; text(p.n, cx, mid + down, 28, p.c); if (p.p) text(p.p, cx, mid + down + 26, 19); g.globalAlpha = 1 } }
}

// ---------- basketball ----------
// m: the game being played (rules in hoops.js). i: which of its players is me. who: the others, by place: { id, name, av, j: when they joined, seen, lost } or { cpu, name, av }
// duo: two on two. line: who is in each of its four places, by when they joined, 0 for the computer. room: when the player running it joined. lob: a two on two that hasn't started yet. foe: who I'm playing one on one online. ask: who I've invited, or who has invited me
const HC = { m: null, i: 0, foe: null, host: true, wait: null, ask: null, told: new Set(), level: 0, no: 0, say: null, who: [], duo: false, kind: 0, line: [], room: 0, lob: null, news: [], newsAt: 0, calls: {}, stale: new Map(), n: { z: 0, j: 0, l: 0, c: 0, e: 0, x: 0, p: 0, k: 0 }, tb: false, pop: null, cam: null, po: 0, ev: 0, lost: 0, hush: 0, end: 0, cpu: 'cj' };
const COURT = { x: 182, y: 330, sign: [182, 292] }, EVS = ['score', 'win', 'steal', 'reach', 'block', 'clear', 'cleared', 'clock', 'rebound', 'back', 'fooled', 'pass', 'pick', 'free', 'bust', 'lead', 'match', 'letter', 'made', 'nope'], STS = ['held', 'air', 'loose', 'net', 'back', 'pass'];
// the games for up to four that someone sets up and friends join. HC.kind says which. An old page that doesn't know the newer ones never sees them, because each has its own q9
const ROOMS = [{ n: 'Two on two', id: '', about: () => `Two against two, first to ${Hoops.WIN}.` }, { n: '21', id: '21', about: () => 'Everyone for themselves. The first to land on exactly 21 wins.' }, { n: 'HORSE', id: 'horse', about: () => 'Make a shot, and the next player has to make it from the same spot.' }];
const RULES = ['', `Everyone plays for themselves. A basket is 2, or 3 from outside the white line. After a basket you shoot free throws for 1 point each, until you miss or make ${Hoops.FREE}. Those have two fast meters: stop the needle in the green on the dial, then again on the bar for left and right. Both have to be green. A missed one can be grabbed by anyone. You need exactly ${Hoops.TO21}: go over and you're back to ${Hoops.BACKTO}.`, 'Shoot from anywhere. If it goes in, the next player has to make it from the same spot. If they do, the player after them has to make it too. If they miss, they get a letter, and the next player can shoot from anywhere. If everyone makes it, whoever picked the spot picks a new one. Missing when you can shoot from anywhere costs nothing, and the next player goes. Spell HORSE and you\'re out. The last one left wins.'];
const packedGame = (line, size) => !line.includes(joined) && line.slice(0, size).every(Boolean);          // every spot has a person in it, and none of them is me
const roomOf = q => { const k = Math.floor(q.q9 / 10); return ROOMS[k] && (q.q9 % 10 === 4 || q.q9 % 10 === 6) ? k : -1 }, solo = () => HC.kind > 0, horse = () => HC.kind === 2;          // is this friend's game one that can be joined, and which?
const atCourt = () => !here && Math.abs(me.x - COURT.x) < 38 && me.y < 350 && me.y > 312;
const says = (s, c = '#fff3d6', d = 1.4) => { HC.say = { s, c, t: T + d } };
const mine = () => HC.m.p[HC.i], isMine = () => HC.m.ball.by === HC.i;
const nameOf = i => HC.who[i]?.name || 'Computer', avOf = i => i === HC.i ? P.av : HC.who[i]?.av || HC.cpu, lookOf = i => i === HC.i ? lookNo() : HC.who[i]?.id && playing().find(o => o.id === HC.who[i].id)?.look || 0, them = () => HC.duo ? (l => l.length > 2 ? l[0] + ', ' + l[1] + ' and ' + l[2] : l.join(' and '))(solo() ? HC.m.p.flatMap((_, i) => i === HC.i ? [] : [nameOf(i)]) : Hoops.foes(HC.m, HC.i).map(nameOf)) : nameOf(1 - HC.i);
const online = () => HC.who.some(w => w && !w.cpu), ours = i => Hoops.side(HC.m, i) === Hoops.side(HC.m, HC.i), mateHas = () => HC.duo && !solo() && !isMine() && Hoops.holder(HC.m) === Hoops.mate(HC.m, HC.i);
const movesOf = o => ({ z: o.q.qz, j: o.q.qj, l: o.q.ql, c: o.q.qc, x: o.q.q6, p: o.q.q8, k: o.q.qq });          // how many of each move they've made so far, so I notice the next one
function shootAround() { HC.m = Hoops.start(false); HC.i = 0; HC.foe = null; HC.who = []; HC.duo = false; HC.kind = 0; HC.boss = null; HC.line = []; HC.room = 0; HC.news = []; HC.calls = {}; HC.host = true; HC.end = 0; HC.say = null }
function enterCourt() { scene = 'court'; HC.wait = HC.lob = null; $('toasts').replaceChildren(); shootAround(); tone(440, .2, .08, 'triangle', 0, 880); courtMenu(); invites() }
function leaveCourt() { if (HC.foe) toast('You left the game with ' + HC.foe.name + '.'); else if (HC.duo) toast('You left the game.'); HC.wait = HC.ask = HC.lob = null; shootAround(); HC.m = null; HC.no = 0; scene = 'ride'; held = false; HC.tb = false; HC.cam = null; if (panelKind === 'court') hide(); cv.focus({ preventScroll: true }) }
function playCpu(level) { HC.wait = HC.lob = null; shootAround(); HC.level = level; HC.m = Hoops.start(true, Math.random() < .5 ? 0 : 1); HC.m.ai = { level }; HC.cpu = cpuNext(P.av); hide(); says('First to ' + Hoops.WIN + '!', '#ffd23e', 1.6); tune([523, 659, 784]) }
function playFoe(o) {                                     // the one who has been in the game longest runs the match, the other follows it
  HC.wait = HC.ask = HC.lob = null; $('toasts').replaceChildren(); shootAround(); HC.foe = { id: o.id, name: o.name, av: o.av, j: o.joined, seen: movesOf(o), lost: 0 }; HC.host = joined < o.joined || joined === o.joined && pid < o.id; HC.i = HC.host ? 0 : 1; HC.who[1 - HC.i] = HC.foe; HC.m = Hoops.start(true, HC.host && Math.random() < .5 ? 0 : 1); HC.m.far = HC.host ? 2 : 1; HC.m.resets = HC.host ? 1 : 0;
  HC.seen = { e: HC.host ? 0 : o.q.qe, r: 0, ball: '' }; HC.hush = 0; HC.end = 0; if (panelKind) hide(); says(`You against ${o.name}. First to ${Hoops.WIN}!`, '#ffd23e', 2); tune([523, 659, 784, 1047]);
}
// ---- two on two. Whoever opens it runs it. Friends pick a place, and the computer plays the empty ones ----
function openDuo(kind = 0) { HC.wait = HC.ask = null; shootAround(); HC.lob = { host: true, no: 1 + Math.floor(Math.random() * 1e6), line: [joined, 0, 0, 0], kind, size: HC.size || 4 }; HC.stale.clear(); invites(); lobbyScreen() }
function joinDuo(o, again, kind) { HC.wait = HC.ask = null; if (HC.m?.vs || !HC.m) shootAround(); HC.lob = { id: o.id, name: o.name, j: o.joined, spot: 0, again, line: o.q.line, size: o.q.size, kind: Math.max(0, roomOf(o.q)), at: T, came: T }; if (kind != null) HC.lob.kind = kind; lobbyScreen() }
// the host gives each friend a place: the one they tapped if it's empty, or else the first empty one, beside the host first. Returns whether anything changed
function seat(line, kind, size) {
  const was = line.join(), h = line.indexOf(joined), asks = playing().filter(o => o.scene === 'court' && (o.q.q9 === kind * 10 + 5 || o.q.q9 === kind * 10 + 6) && o.q.qw === joined && HC.stale.get(o.joined) !== o.q.q3); line.forEach((j, i) => { if (j && i !== h && !asks.some(o => o.joined === j)) line[i] = 0 });
  for (const o of asks) { const at = line.indexOf(o.joined), want = o.q.qm - 1, to = want < size && line[want] === 0 && !HC.duo ? want : at < 0 || at >= size ? (kind ? [1, 2, 3].map(i => (h + i) % size) : [(h + 2) % 4, (h + 1) % 4, (h + 3) % 4]).find(i => !line[i]) : at; if (to != null && to !== at) { if (at >= 0) line[at] = 0; line[to] = o.joined } }
  return line.join() !== was;
}
function lobbyStep(os) {
  const l = HC.lob; if (HC.duo && HC.host) { if (!HC.m.over && seat(HC.line, HC.kind, HC.m.p.length)) setLine(HC.line); return } if (!l) return;
  if (l.host) seat(l.line, l.kind, l.size); else {
    const o = os.find(o => o.id === l.id), on = o && o.scene === 'court' && o.q.qw === o.joined && roomOf(o.q) === l.kind; if (!o || !on && !l.again) { HC.lob = null; if (panelKind === 'court') hide(); toast(l.name + ' closed the game.'); return }
    l.on = on; if (on) { l.again = false; l.line = o.q.line; l.size = o.q.size; l.level = o.q.lv; if (packedGame(l.line, l.size) && T > l.came + 1.5) { HC.lob = null; if (panelKind === 'court') hide(); toast(l.name + '\'s game is full.'); return } const at = l.line.indexOf(joined); if (l.spot && (at === l.spot - 1 || T > l.at + 1.5)) l.spot = 0; if (o.q.q9 % 10 === 6 && at >= 0) return playDuo(l.line, o) }
  }
  if (panelKind === 'court' && panel.dataset.lob === '1') lobbyScreen();
}
function lobbyScreen() {
  const l = HC.lob, os = playing(), h = l.host ? joined : l.j, name = j => j === joined ? 'You' : os.find(o => o.joined === j)?.name || 'Player', key = JSON.stringify([l.line.map(j => j && name(j)), l.size, l.on, HC.level, os.map(o => o.id)]); if (l.key === key && panelKind === 'court' && panel.dataset.lob === '1') return; l.key = key;
  const go = i => { if (l.host) { l.line[l.line.indexOf(joined)] = 0; l.line[i] = joined } else { l.spot = i + 1; l.at = T } l.key = ''; lobbyScreen() };
  const place = i => { const j = l.line[i]; return el('button', { cls: 'grow' + (j === joined ? '' : ' alt'), 'data-spot': i, disabled: !!j || !l.host && !l.on, on: () => go(i) }, j ? name(j) : 'Computer') };
  show('court', el('div', { cls: 'win' }, el('h2', {}, ROOMS[l.kind].n), el('p', {}, l.host ? 'Friends who are playing get an invite. The computer plays any empty spots.' : l.on ? `Waiting for ${l.name} to start the game.` : `Waiting for ${l.name} to pick Play again.`),
    l.kind > 0 && l.host && el('h3', {}, 'How many players?'), l.kind > 0 && l.host && el('div', { cls: 'rowb' }, ...[2, 3, 4].map(n => el('button', { cls: (n === l.size ? '' : 'alt ') + 'grow', 'data-size': n, disabled: l.line.filter(Boolean).length > n, on: () => { const w = l.line.indexOf(joined); if (w >= n) { l.line[w] = 0; const to = l.line.indexOf(0); l.line[to] = joined } HC.size = l.size = n; lobbyScreen() } }, n))),
    (l.host || l.on) && el('div', { cls: 'duo' }, ...[0, 1].map(t => el('div', {}, !l.kind && el('h3', {}, t ? 'Team 2' : 'Team 1'), place(t), t + 2 < (l.kind ? l.size : 4) && place(t + 2)))), !l.kind && (l.host || l.on) && el('p', { cls: 'soft' }, 'Tap a computer spot to move there.'),
    l.host && el('h3', {}, 'How good is the computer?'), l.host && el('div', { cls: 'rowb' }, ...Hoops.LEVELS.map((q, i) => el('button', { cls: (i === HC.level ? '' : 'alt ') + 'grow', on: () => { HC.level = i; lobbyScreen() } }, q.n))),
    el('div', { cls: 'rowb' }, l.host && el('button', { cls: 'grow', on: () => playDuo(l.line) }, 'Start the game'), el('button', { cls: 'alt', on: () => { HC.lob = null; courtMenu() } }, l.host ? 'Cancel' : 'Never mind')), l.kind > 0 && el('p', { cls: 'soft' }, RULES[l.kind])));
  panel.dataset.lob = '1';
}
// o: the player running it, or nobody if that's me
function playDuo(line, o) {
  const level = HC.level, kind = HC.lob?.kind ?? 0, n = kind ? o ? o.q.size : HC.lob.size : 4; HC.lob = HC.wait = HC.ask = null; $('toasts').replaceChildren(); shootAround(); HC.duo = true; HC.kind = kind; HC.host = !o; HC.room = o ? o.joined : joined; HC.boss = o ? { id: o.id, name: o.name } : null; HC.level = level; HC.i = line.indexOf(joined);
  HC.m = Hoops.start(true, o ? 0 : Math.floor(Math.random() * (kind ? n : 2)), n, ROOMS[kind].id); HC.m.resets = o ? 0 : 1; HC.seen = { e: o ? o.q.qe : 0, r: 0, ball: '' }; HC.hush = 0; setLine(line, true); if (panelKind) hide(); says(kind === 1 ? `Get exactly ${Hoops.TO21} to win!` : kind ? 'Don\'t spell HORSE!' : `You and ${nameOf(Hoops.mate(HC.m, HC.i))}! First to ${Hoops.WIN}`, '#ffd23e', 2.2); tune([523, 659, 784, 1047]);
}
// who is in each place now. Someone can leave, and the computer takes over, or ride up and take the computer's place
function setLine(line, fresh) {
  const os = playing(), old = HC.who; HC.line = [...line]; const people = line.slice(0, HC.m.p.length).map((j, i) => i === HC.i || !j ? null : old[i]?.j === j && old[i].id ? old[i] : (o => o ? { id: o.id, name: o.name, av: o.av, j, seen: movesOf(o), lost: 0 } : { name: 'Player', av: 'jagger', j, lost: 0 })(os.find(o => o.joined === j)));
  const free = cpus([P.av, ...people.map(w => w?.av)]); HC.who = people.map((w, i) => w || i === HC.i ? w : (a => ({ cpu: true, av: a, name: AVATARS[a].name }))(free.shift() || CPUS[i]));
  HC.m.far = HC.host ? HC.who.reduce((a, w, i) => a | (w && !w.cpu ? 1 << i : 0), 0) : (1 << HC.m.p.length) - 1 & ~(1 << HC.i); if (HC.host) HC.m.ai = { level: HC.level, on: HC.who.flatMap((w, i) => w?.cpu ? [i] : []), minds: HC.m.ai?.minds };
  if (!fresh) HC.who.forEach((w, i) => { if (!w || !old[i] || w.j === old[i].j) return; HC.m.p[i].pow = null; if (w.cpu) toast(`${old[i].name} left. ${w.name} is a computer player.`, 4000); else if (w.id) { toast(`${w.name} is in the game!`, 3000); tune([659, 784]) } });
}
function courtMenu() {
  if (HC.lob) { HC.lob.key = ''; return lobbyScreen() }
  const os = playing(), open = os.filter(o => o.scene === 'court' && roomOf(o.q) >= 0 && o.q.qw === o.joined && o.id !== HC.boss?.id), busy = HC.m?.vs && !HC.m.over, go = f => () => { f() };
  show('court', el('div', { cls: 'win' }, el('h2', {}, 'Basketball'), HC.wait && el('p', {}, `Waiting for ${HC.wait.name} to say yes.`), busy && el('p', {}, `You're playing ${them()}. Picking a new game ends this one.`),
    el('div', { cls: 'rowb' }, el('button', { cls: 'grow', on: go(() => { HC.wait = null; if (busy || !HC.m || HC.m.vs) shootAround(); hide() }) }, HC.wait ? 'Stop waiting and shoot around' : 'Free shooting')),
    open.length > 0 && el('div', { cls: 'rowb' }, ...open.map(o => el('button', { cls: 'grow', disabled: packedGame(o.q.line, o.q.size), on: go(() => joinDuo(o)) }, (packedGame(o.q.line, o.q.size) ? `Full: ${o.name}'s ` : `Join ${o.name}'s `) + (roomOf(o.q) ? 'game of ' + ROOMS[roomOf(o.q)].n : 'game')))),
    el('h3', {}, 'Games for up to four'), el('div', { cls: 'rowb', id: 'rooms' }, ...ROOMS.map((r, k) => el('button', { cls: 'alt grow', on: go(() => openDuo(k)) }, r.n))),
    el('h3', {}, 'One on one against the computer'), el('div', { cls: 'rowb' }, ...Hoops.LEVELS.map((l, i) => el('button', { cls: 'alt grow', on: go(() => playCpu(i)) }, l.n))),
    el('h3', {}, 'One on one against a player'), os.length ? el('div', { cls: 'rowb' }, ...os.map(o => el('button', { cls: 'alt grow', on: go(() => challenge(o)) }, `${o.name}${o.scene === 'court' ? '' : o.scene === 'lake' ? ' (fishing)' : ' (riding)'}`))) : el('p', { cls: 'soft' }, 'Nobody else is on right now.'),
    el('p', { cls: 'soft' }, `Move with the ${touch ? 'round stick' : 'arrow keys'}. ${touch ? 'Hold Shoot' : 'Hold Space'} to jump, and let go when the needle on the dial is in the green, just like golf. Amber can still roll in. The green is bigger close to the hoop and smaller with someone in front of you. ${touch ? 'Crossover' : 'X'} is a quick move to get past them, and ${touch ? 'Sprint' : 'Shift'} makes you faster for a while. When they have the ball, the same buttons are Block, Steal and Guard. Hold Guard to stay between them and the hoop. After you win the ball, take it back past the white line first. Shots from behind it count 2. In two on two, ${touch ? 'Pass' : 'Z'} throws the ball to your teammate, and when they have it ${touch ? 'Call' : 'Space'} asks for it.`), el('p', { cls: 'soft' }, '21: ' + RULES[1]), el('p', { cls: 'soft' }, 'HORSE: ' + RULES[2]),
    el('div', { cls: 'rowb' }, el('button', { on: hide }, busy ? 'Keep playing' : 'Close'), el('button', { cls: 'alt', on: leaveCourt }, 'Leave the court'))));
}
function challenge(o) {
  HC.lob = null; if (HC.foe || HC.m?.vs) shootAround(); hide(); if (o.q.q9 === 1 && o.q.qw === joined) return playFoe(o);
  HC.wait = { id: o.id, name: o.name, j: o.joined, i: 1 + Math.floor(Math.random() * 1e6) }; toast(o.scene === 'court' ? `Asked ${o.name}. Shoot around until they answer.` : `Told ${o.name} to come to the court. Shoot around until they get here.`, 4500);
}
// who has invited me, and has the one I invited answered? Runs in every scene
function invites() {
  const os = playing(); lobbyStep(os);
  if (HC.wait && !HC.foe) {
    const o = os.find(o => o.id === HC.wait.id), n = HC.wait.name;
    if (!o) { HC.wait = null; toast(n + ' stopped playing.') } else if (o.q.qw === joined && o.q.q9 === 2 && o.scene === 'court') return playFoe(o); else if (o.q.qn === HC.wait.i) { HC.wait = null; toast(n + ' can\'t play right now.') }
  }
  for (const o of os) {
    if (o.scene !== 'court' || o.q.q9 % 10 !== 4 || roomOf(o.q) < 0 || o.q.qw !== o.joined || packedGame(o.q.line, o.q.size) || HC.foe || HC.duo || HC.lob || HC.wait) continue; const kind = roomOf(o.q), what = kind ? 'a game of ' + ROOMS[kind].n : 'two on two', key = o.id + 'd' + o.q.qi, far = key + scene; if (HC.told.has(key)) continue;
    if (scene !== 'court') { if (!HC.told.has(far)) { HC.told.add(far); toast(`${o.name} is starting ${what}. Ride to the basketball court!`, 6000); tune([659, 784]) } continue }
    if (panelKind && panelKind !== 'court' || HC.ask || HC.m?.p[HC.i].pow != null) continue; HC.told.add(key); tune([659, 784, 988]);
    show('court', el('div', { cls: 'win' }, el('h2', {}, `${o.name} is starting ${what}!`), el('p', {}, ROOMS[kind].about()), el('div', { cls: 'rowb' }, el('button', { on: () => { const q = playing().find(q => q.id === o.id); q && q.scene === 'court' && roomOf(q.q) >= 0 ? joinDuo(q) : (hide(), toast(o.name + ' closed the game.')) } }, 'Join'), el('button', { cls: 'alt', on: hide }, 'Not now'))));
  }
  for (const o of os) {
    if (o.scene !== 'court' || o.q.q9 !== 1 || o.q.qw !== joined || HC.foe || HC.duo || HC.lob) continue;
    if (HC.wait?.id === o.id) return playFoe(o);
    const key = o.id + o.q.qi, far = key + scene; if (HC.told.has(key)) continue;
    if (scene !== 'court') { if (!HC.told.has(far)) { HC.told.add(far); toast(`${o.name} wants to play one on one. Ride to the basketball court!`, 6000); tune([659, 784]) } continue }
    if (panelKind && panelKind !== 'court' || HC.m?.p[HC.i].pow != null) continue;
    HC.told.add(key); HC.ask = { id: o.id, i: o.q.qi }; tune([659, 784, 988]);
    show('court', el('div', { cls: 'win' }, el('h2', {}, `${o.name} wants to play!`), el('p', {}, `One on one, first to ${Hoops.WIN}.`), el('div', { cls: 'rowb' }, el('button', { on: () => { const q = playing().find(q => q.id === o.id); HC.ask = null; q && q.q.q9 === 1 && q.q.qw === joined ? playFoe(q) : (hide(), toast(o.name + ' isn\'t waiting any more.')) } }, 'Play'), el('button', { cls: 'alt', on: () => { HC.no = o.q.qi; HC.ask = null; hide() } }, 'Not now'))));
  }
  if (HC.ask && !os.some(o => o.id === HC.ask.id && o.q.q9 === 1 && o.q.qi === HC.ask.i)) { HC.ask = null; if (panelKind === 'court') hide() }
}
// what I share: my own moves, and if I run the match, the ball and the score too. Numbers only, two letters each, as the database rules ask
function courtOut() {
  if (scene !== 'court' || !HC.m) return {};
  const m = HC.m, p = mine(), l = HC.lob, line = HC.duo && HC.host ? HC.line : l?.host ? l.line : [0, 0, 0, 0], r = v => Math.round(v), turn = p => r(Math.atan2(p.fz, p.fx) * 20) / 20, up = p => p.pow == null ? -1 : r(p.pow * 20) / 20;
  const o = { q9: HC.duo ? HC.kind * 10 + 6 : l ? l.kind * 10 + (l.host ? 4 : 5) : HC.foe ? 2 : HC.wait ? 1 : m.vs ? 3 : 0, qw: HC.duo ? HC.room : l ? l.host ? joined : l.j : HC.foe?.j ?? HC.wait?.j ?? 0, qi: l?.no ?? HC.wait?.i ?? 0, qn: HC.no, q3: Math.floor(T) % 100, qa: r(p.x), q2: r(p.z), q5: turn(p), qd: p.mv ? 1 : 0, q7: p.turbo ? 1 : 0, qh: up(p), qj: HC.n.j, ql: HC.n.l, qz: HC.n.z, qo: HC.po, qc: HC.n.c, q6: HC.n.x, q8: HC.n.p, qq: HC.n.k, qm: l?.spot || 0, l0: line[0], l1: line[1], l2: line[2], l3: line[3], l4: HC.level + 10 * (HC.duo ? m.p.length : l ? l.size : 0), l5: HC.ps || 0 };
  if (HC.host && (HC.foe || HC.duo)) {
    if (HC.news.length && T > HC.newsAt) { HC.ev = HC.news.shift(); HC.n.e++; HC.newsAt = T + .16 }          // one at a time, so the others don't miss any
    const b = m.ball; Object.assign(o, { qp: m.live | m.over << 1 | m.clear << 2 | !!b.touch << 3 | !!b.in << 4 | !!b.dead << 5 | (b.who || 0) << 6 | m.ft << 8 | m.lead << 10, q0: m.kind ? m.score.reduce((a, n, i) => a + n * 32 ** i, 0) : m.score[0], q1: m.kind ? m.spot ? (r(m.spot.x) + 420) * 1000 + r(m.spot.z) + 76 : 0 : m.score[1], qb: b.by + 1, qs: STS.indexOf(b.st), qk: Math.ceil(m.clock), qt: Math.ceil(m.wait * 5) / 5, qr: m.resets, qe: HC.n.e, qf: HC.ev }, b.st === 'held' ? {} : { qx: r(b.x), qy: r(b.y), q4: r(b.z), qv: r(b.vx), qu: r(b.vy), qg: r(b.vz) });
    if (HC.duo && online()) HC.who.forEach((w, i) => { if (!w?.cpu) return; const c = m.p[i], k = 'zkuv'[i]; o[k + 'x'] = r(c.x); o[k + 'z'] = r(c.z); o[k + 'f'] = turn(c); o[k + 'h'] = up(c); o[k + 's'] = !!c.mv | !!c.turbo << 1 | (c.dash > 0) << 2 | (c.jt > 0) << 3 | (c.swipe > 0) << 4 | (c.stun > 0) << 5 });          // the computer players
  }
  return o;
}
// one of the others, player i: where they are and what they just did
const inRoom = () => HC.duo ? HC.kind * 10 + 6 : 2;          // q9 of everyone in the game I'm in
function peerIn(i, w, dt) {
  const o = playing().find(o => o.id === w.id), m = HC.m, s = w.seen, q = o?.q, f = m.p[i], room = HC.duo ? HC.room : joined, boss = HC.duo && w.id === HC.boss?.id;
  if (!q || o.scene !== 'court' || q.qw !== room || q.q3 === w.beat) w.lost += dt; else { w.lost = 0; w.beat = q.q3 }
  if (!m.over && (w.lost > 6 || boss && w.lost > .5 && q?.q9 !== inRoom())) {
    if (!HC.duo || boss) { shootAround(); toast(w.name + ' left the game. You can keep shooting.', 5000); return } if (HC.host) { HC.stale.set(w.j, w.beat); HC.line[i] = 0; setLine(HC.line); return }
  }
  if (!q || q.q9 !== inRoom() || q.qw !== room) return;
  if (Hoops.still(m, i)) f.mv = false; else if (m.wait < .7) { const k = Math.min(1, dt * 12); f.x += (q.qa - f.x) * k; f.z += (q.q2 - f.z) * k; f.fx = Math.cos(q.q5); f.fz = Math.sin(q.q5); f.mv = !!q.qd; f.turbo = !!q.q7 } else f.mv = false;
  if (q.qz === s.z || !HC.host) { if (q.qh < 0) f.pow = null; else if (f.pow == null && m.ball.by === i) f.pow = q.qh }
  if (q.q6 !== s.x) { s.x = q.q6; f.dash = .24; if (HC.host && m.ball.by === i) Hoops.fooled(m, i) }
  if (q.qj !== s.j) { s.j = q.qj; f.jt = f.stun = f.land = 0; Hoops.jump(m, i) }
  if (q.qq !== s.k) { s.k = q.qq; wantsIt(i) }
  if (!HC.host) return;
  if (q.qz !== s.z) { s.z = q.qz; if (m.ball.by === i) { f.x = q.qa; f.z = q.q2; f.pow = clamp(Hoops.SWEET + q.qo * .08, .2, 1); Hoops.shoot(m, i, q.qo, q.side) } }
  if (q.ql !== s.l) { s.l = q.ql; f.cool = f.jt = 0; Hoops.steal(m, i) }
  if (q.q8 !== s.p) { s.p = q.q8; f.stun = 0; Hoops.pass(m, i) }
  if (q.qc !== s.c) { s.c = q.qc; if (m.ball.st === 'air' && m.ball.t < 1.1) { m.ball.touch = false; Hoops.block(m, i) } }
}
function wantsIt(i) { HC.calls[i] = T + 1.1; if (HC.host) HC.m.call = i; if (ours(i)) tone(700, .08, .05, 'square', 0, 900) }
function courtIn(dt) {                                    // what the other players share
  const m = HC.m, s = HC.seen; for (const [i, w] of HC.who.entries()) if (w && !w.cpu && w.id) { peerIn(i, w, dt); if (HC.m !== m) return } if (HC.host) return;
  const bossId = HC.duo ? HC.boss.id : HC.foe.id, o = playing().find(o => o.id === bossId), q = o?.q; if (!q || o.scene !== 'court' || q.q9 !== inRoom() || q.qw !== (HC.duo ? HC.room : joined)) return;
  if (HC.duo) {
    if (!q.line.includes(joined)) { shootAround(); toast('You dropped out of the game.', 4000); return } if (q.line.join() !== HC.line.join() || HC.who.some(w => w && !w.cpu && !w.id)) setLine(q.line);
    HC.who.forEach((w, i) => { if (!w?.cpu) return; const c = q.cpu[i], f = m.p[i], on = b => c.s >> b & 1, was = w.s || 0, k = Math.min(1, dt * 12); if (Hoops.still(m, i)) f.mv = false; else if (m.wait < .7) { f.x += (c.x - f.x) * k; f.z += (c.z - f.z) * k; f.fx = Math.cos(c.f); f.fz = Math.sin(c.f); f.mv = !!on(0); f.turbo = !!on(1) } else f.mv = false; if (c.h < 0) f.pow = null; else if (f.pow == null && m.ball.by === i) f.pow = c.h; const fresh = b => on(b) && !(was >> b & 1); if (fresh(2)) f.dash = .24; if (fresh(3)) { f.jt = f.stun = f.land = 0; Hoops.jump(m, i) } if (fresh(4)) f.swipe = .25; if (fresh(5)) f.stun = .4; w.s = c.s });
  }
  // the follower takes the score, the clock and the ball from the one running the match
  if (m.kind) { m.score = m.p.map((_, i) => Math.floor(q.q0 / 32 ** i) % 32); m.ft = q.qp >> 8 & 3; const lead = clamp(q.qp >> 10 & 3, 0, m.p.length - 1), spot = q.q1 ? { x: Math.floor(q.q1 / 1000) - 420, z: Math.min(Hoops.FRONT, q.q1 % 1000 - 76) } : null; if (!spot && m.spot) m.old = lead === m.lead ? m.spot : null; if (lead !== m.lead) m.old = null; m.lead = lead; m.spot = spot } else m.score = [q.q0, q.q1]; m.live = !!(q.qp & 1); m.clear = !!(q.qp & 4); m.clock = q.qk; m.wait = m.live ? 0 : q.qt; if (q.qp & 2 && !m.over) { m.over = true; m.win = m.kind === 'horse' ? m.score.indexOf(Math.min(...m.score)) : m.kind ? m.score.indexOf(Hoops.TO21) : q.q0 > q.q1 ? 0 : 1; m.p.forEach((p, i) => { if (Hoops.side(m, i) === m.win) p.yay = 9 }) }
  if (q.qr !== s.r) { s.r = q.qr; Hoops.place(m, clamp(q.qb - 1, 0, m.p.length - 1)); HC.hush = 0 }
  if (q.qe !== s.e) { s.e = q.qe; const E = m.p.length * 5, c = q.qf, k = EVS[Math.floor(c / E)], who = Math.floor(c % E / 5), n = c % 5; if (k) courtEvent({ k, who, n }); if (k === 'steal' && n === HC.i) mine().stun = .55; if (k === 'reach' && who === HC.i) mine().stun = .38; if (k === 'fooled' && n === HC.i) mine().stun = .5 }
  if ((HC.hush -= dt) > 0) return; const b = m.ball, st = STS[q.qs] || 'held';
  if (st === 'held') { if (b.by !== q.qb - 1 || b.st !== 'held') { Object.assign(b, { by: clamp(q.qb, 1, m.p.length) - 1, st, in: false, touch: false, dead: false }); mine().pow = null } return }
  if (st === 'pass') { if (b.st !== 'pass') { const who = q.qp >> 6 & 3, to = Math.max(0, Hoops.mate(m, who)), t = clamp(Hoops.gap({ x: q.qx, z: q.q4 }, m.p[to]) / 720, .1, .8); Object.assign(b, { st, who, to, by: -1, x: q.qx, y: q.qy, z: q.q4, vx: 0, vz: 0, vy: q.qu, t: 0, left: t, in: false, touch: false, dead: false }) } return }
  const at = [q.qx, q.qy, q.q4, q.qv, q.qu, q.qp].join(); if (at === s.ball) return; s.ball = at;
  const n = { x: q.qx, y: q.qy, z: q.q4, vx: q.qv, vy: q.qu, vz: q.qg, in: !!(q.qp & 16), dead: !!(q.qp & 32) }; Hoops.fly(n, .1); const far = b.st === 'held' || Math.hypot(n.x - b.x, n.y - b.y, n.z - b.z) > 90, k = far ? 1 : .3;
  if (b.st !== 'air' || far) b.t = 0; Object.assign(b, { x: lerp(b.x, n.x, k), y: lerp(b.y, n.y, k), z: lerp(b.z, n.z, k), vx: n.vx, vy: n.vy, vz: n.vz, in: n.in, dead: n.dead, touch: !!(q.qp & 8), by: -1, st, who: q.qp >> 6 & 3 });
}
function courtEvent(e) {
  const my = e.who === HC.i, us = ours(e.who), n = HC.m.vs ? nameOf(e.who) : '', m = HC.m, good = '#8df08a', bad = '#ffb0a8', c = us ? good : bad;
  if (HC.host && (HC.foe || HC.duo && online()) && EVS.includes(e.k)) HC.news.push(EVS.indexOf(e.k) * m.p.length * 5 + e.who * 5 + (e.n || 0));
  if (e.k === 'rim') tone(300, .09, .07, 'triangle'); else if (e.k === 'board') tone(170, .08, .09, 'triangle'); else if (e.k === 'bounce') tone(95, .09, .12, 'sine', 0, 60); else if (e.k === 'shot') tone(420, .12, .04, 'triangle', 0, 620); else if (e.k === 'jump') tone(260, .1, .04, 'square', 0, 420);
  if (e.k === 'shot' && my && m.ft) { const x = Math.abs(e.n) > 1, y = Math.abs(e.s) > 1, a = e.n < 0 ? 'short' : 'long', b = e.s < 0 ? 'left' : 'right'; HC.pop = { ft: m.ft, ...HC.shotAt, s: x && y ? `Too ${a} and ${b}` : x ? `Too ${a}` : y ? `Too far ${b}` : 'Right on!', c: x || y ? '#ffd23e' : '#8df08a', t: T + 1.1 } } else if (e.k === 'shot' && my) { const a = Math.abs(e.n); HC.pop = { e: e.n, s: a <= .4 ? 'Perfect!' : a <= 1 ? 'Good release' : e.n < 0 ? a < 2 ? 'A little early' : 'Too early' : a < 2 ? 'A little late' : 'Too late', c: a <= 1 ? '#8df08a' : '#ffd23e', t: T + 1.1 } }
  if (e.k === 'cross') tone(520, .09, .05, 'square', 0, 300); if (e.k === 'fooled') { if (my || e.n === HC.i || !HC.duo) says(my ? 'You lost them!' : n + ' got past you!', c, 1); my && tune([784, 988], .06) }
  if (e.k === 'score') { Sound.fx('swish'); if (m.vs || m.row > 2) Sound.fx('cheer', !m.vs ? .35 : us ? 1 : .5) }
  if (m.vs && (e.k === 'block' || e.k === 'miss' || e.k === 'steal')) Sound.fx('ooh'); if (e.k === 'win') Sound.fx('cheer', us ? 1.6 : .7);
  if (e.k === 'score') { HC.net = T; if (m.vs) { says(m.kind ? e.n > 1 ? my ? `${e.n} points! Free throws` : `${n} scored ${e.n}` : my ? 'Good!' : n + ' made it' : my ? e.n === 2 ? 'Two points!' : 'You scored!' : n + ' scored' + (HC.duo && e.n === 2 ? ' two' : ''), c); us ? tune([659, 784, 988], .07) : tone(196, .25) } else { says(m.row > 2 ? m.row + ' in a row!' : e.n === 2 ? 'From downtown!' : 'Swish!', '#8df08a'); tune([659, 784, 988], .07) } }
  if (e.k === 'bust') says(my ? `Over ${Hoops.TO21}! Back to ${Hoops.BACKTO}` : `${n} went over, back to ${Hoops.BACKTO}`, my ? bad : good, 2.2);
  if (e.k === 'letter') HC.got = { n: my ? 'You' : n, t: T }; if (e.k === 'lead' && my) { says(HC.got?.t > T - .6 ? HC.got.n + ' missed! Shoot from anywhere' : m.old ? 'Everyone made it! Pick a new spot' : 'Your turn! Shoot from anywhere', '#ffd23e', 2.2); tune([659, 784], .07) } if (e.k === 'match' && my) { says('Your turn! Make it from here', '#ffd23e', 1.8); tune([659, 784], .07) }
  if (e.k === 'made') { HC.net = T; Sound.fx('swish'); says(my ? 'You made it!' : n + ' made it', c); us ? tune([659, 784, 988], .07) : tone(523, .15, .06) } if (e.k === 'nope' && m.spot == null) { says(my ? 'Missed! Next player leads' : n + ' missed', '#fff3d6'); tone(196, .2, .07) }
  if (e.k === 'letter') { const w = Hoops.WORD.slice(0, e.n + 1), out = e.n === 4; says(out ? my ? 'You\'re out!' : n + ' is out!' : my ? `You got ${'AEFHILMNORSX'.includes(w.at(-1)) ? 'an' : 'a'} ${w.at(-1)}` : `${n} got ${'AEFHILMNORSX'.includes(w.at(-1)) ? 'an' : 'a'} ${w.at(-1)}`, my ? bad : '#ffd23e', 1.8); tune([330, 262], .1) }
  if (e.k === 'moved') says('Pick a different spot this time', '#ffd23e', 1.6);
  if (e.k === 'miss') says('Missed!', '#fff3d6', 1);
  if (e.k === 'steal') { says(my ? 'Steal!' : n + ' stole it!', c); tune(us ? [523, 784] : [392, 262], .07) }
  if (e.k === 'reach') { if (my) says('Missed the ball', '#fff3d6', .8); tone(150, .08) }
  if (e.k === 'block') { says(my ? 'Blocked it!' : n + ' blocked it!', c); tone(120, .15, .12, 'sawtooth') }
  if (e.k === 'pass') tone(480, .1, .05, 'triangle', 0, 360); if (e.k === 'pick') { says(my ? 'You took the pass!' : n + ' took the pass!', c); tune(us ? [523, 784] : [392, 262], .07) }
  if (e.k === 'clear' && my || e.k === 'back' && my) says('Take it back past the white line', '#ffd23e', 1.8);
  if (e.k === 'clock') says(my ? 'Out of time' : n + ' ran out of time', '#ffd23e');
  if (e.k === 'win') { HC.end = T + 2.2; us ? tune([523, 659, 784, 1047, 1319], .1) : tune([392, 330, 262], .14); says(HC.duo && !m.kind ? us ? 'Your team wins!' : 'They win' : my ? 'You win!' : n + ' wins', c, 3) }
}
function courtOver() {
  const m = HC.m, kind = HC.kind, me2 = Hoops.side(m, HC.i), won = m.win === me2, f = HC.foe, lv = HC.level, sc = `${m.score[me2]} to ${m.score[1 - me2]}`, duo = HC.duo && { host: HC.host, boss: HC.boss, list: kind && m.p.map((_, i) => [i === HC.i ? P.name : nameOf(i), m.score[i], i]).sort((a, b) => (b[2] === m.win) - (a[2] === m.win) || (kind === 2 ? a[1] - b[1] : b[1] - a[1])), mate: nameOf(Hoops.mate(m, HC.i)), them: them() }, paid = payFor('court', Earn.court(won, online(), lv, kind === 2 || m.score[me2] > 0), { play: 'court', won }); HC.last = HC.i; shootAround();
  if (duo) return show('court', el('div', { cls: 'win' }, el('h2', {}, kind ? won ? 'You win!' : duo.list[0][0] + ' wins' : won ? 'Your team wins!' : 'They win'), kind ? el('div', { cls: 'items' }, ...duo.list.map((q, i) => el('div', { cls: 'rank' + (q[2] === HC.last ? ' me' : '') }, el('span', { cls: 'n n' + (i + 1) }, i + 1), el('span', { cls: 'who' }, q[0]), el('span', { cls: 'money' }, kind === 2 ? Hoops.WORD.slice(0, q[1]) || 'No letters' : q[1])))) : el('p', {}, `You and ${duo.mate} against ${duo.them}. The score was ${sc}.`), paidLine(paid),
    el('div', { cls: 'rowb' }, el('button', { on: () => { if (duo.host) return openDuo(kind); const o = playing().find(o => o.id === duo.boss.id); o ? joinDuo(o, true, kind) : (hide(), toast(duo.boss.name + ' stopped playing.')) } }, 'Play again'), el('button', { cls: 'alt', on: hide }, 'Free shooting'), el('button', { cls: 'alt', on: courtMenu }, 'Other games'))));
  show('court', el('div', { cls: 'win' }, el('h2', {}, won ? 'You win!' : (f ? f.name : 'Computer') + ' wins'), el('p', {}, `The score was ${sc}.`), paidLine(paid),
    el('div', { cls: 'rowb' }, el('button', { on: () => { if (!f) return playCpu(lv); const o = playing().find(o => o.id === f.id); o ? challenge(o) : (hide(), toast(f.name + ' stopped playing.')) } }, 'Play again'), !f && won && lv < 2 && el('button', { cls: 'alt', on: () => playCpu(lv + 1) }, `Try ${Hoops.LEVELS[lv + 1].n}`), el('button', { cls: 'alt', on: hide }, 'Free shooting'), el('button', { cls: 'alt', on: courtMenu }, 'Other games'))));
}
const defending = () => { const h = Hoops.holder(HC.m); return HC.m.vs && !horse() && h >= 0 && !ours(h) };
// the three buttons. With the ball: Shoot, Crossover, Sprint. Without it: Block, Steal, Guard. Two on two adds Pass, and Call when my teammate has it
function courtPress() { const m = HC.m; if (m.ft && isMine()) { const off = Hoops.tap(m, HC.i); if (off != null) { Math.abs(off) <= 1 ? tone(880, .08, .08, 'square') : tone(200, .12, .08, 'square'); App.buzz(15) } } else if (isMine()) { if (Hoops.wind(m, HC.i)) tone(220, .06, .05) } else if (mateHas()) courtCall(); else if (m.vs) courtJump() }
function courtPass() { if (panelKind || !HC.duo || solo()) return; if (!isMine()) { if (mateHas()) courtCall(); return } if (Hoops.pass(HC.m, HC.i)) { HC.n.p++; HC.hush = .6 } }
function courtCall() { if ((HC.calls[HC.i] || 0) > T + .5) return; HC.n.k++; wantsIt(HC.i) }
function padTwo() { if (scene === 'court') return courtTwo(); if (panelKind) return; if (scene === 'golf') golfClub(1); else if (scene === 'sport') sportTwo(); else if (scene === 'park') PK.press ||= PK.s.air > 0; else if (cardsOn()) cardPress(2); else if (slotsOn()) fishLines(); else if (GV.id === pid && !dartsOn()) decorScreen() }
function courtTwo() { const m = HC.m; if (panelKind) return; if (isMine()) { if (Hoops.cross(m, HC.i)) { HC.n.x++; if (HC.host) Hoops.fooled(m, HC.i) } } else if (defending()) courtSteal() }
function courtSteal() { const m = HC.m, p = mine(); if (Hoops.still(m, HC.i)) return; if (HC.host) { Hoops.steal(m, HC.i); return } if (m.live && p.cool <= 0 && p.jt <= 0) { p.cool = .9; p.swipe = .25; HC.n.l++ } }
function courtJump() { if (HC.m.vs && !panelKind && Hoops.jump(HC.m, HC.i)) HC.n.j++ }
function courtRelease() { const p = mine(), a = HC.m.ft ? p.aim : null; if (p.pow == null || HC.m.ft && (a?.st !== 2 || p.pow < Hoops.SWEET)) return; const e = a ? a.e : Hoops.timing(p); if (a) HC.shotAt = { u: a.at, v: Hoops.swing(a) }; if (Hoops.shoot(HC.m, HC.i, e, a ? a.s : 0)) { HC.ps = a ? Math.round(clamp(a.s, -9, 9) * 100) / 100 : 0; HC.po = Math.round(clamp(e, -9, 9) * 100) / 100; HC.n.z++; HC.hush = .6 } }
// how the court is seen: the way its picture was drawn. See courtart.js
const view = () => COURTART;
function courtStep(dt) {
  const m = HC.m, p = mine(); if (online()) { courtIn(dt); if (HC.m !== m) return } else if (m.vs && panelKind && !m.over) return;
  let x = joy.x, y = joy.y; if (!x && !y) { x = keys.has('r') - keys.has('l'); y = keys.has('d') - keys.has('u'); if (x && y) { x *= .71; y *= .71 } } if (panelKind) x = y = 0;
  const c = Math.cos(view().yaw), s = Math.sin(view().yaw); p.mx = c * x + s * y; p.mz = -s * x + c * y; p.turbo = HC.tb && !panelKind && (p.turbo || p.gas > .2);          // up on the stick is up on the screen
  Hoops.step(m, dt, HC.host); if (!HC.host && Hoops.canBlock(m, HC.i) && Hoops.block(m, HC.i)) { HC.n.c++; HC.hush = .45 }
  if (m.ft && p.aim?.st === 2) courtRelease(); else if (p.pow != null && p.pow >= Hoops.LATE) { courtRelease(); held = false }
  for (const e of m.ev.splice(0)) if (HC.host || !EVS.includes(e.k) || e.k === 'back') courtEvent(e);
  if (m.over && !HC.end) HC.end = T + 2.2; if (m.over && T > HC.end) courtOver();
}
// a spot on the court to a spot in its picture. k: how big things are there. w: how far away
const CV = (c => ({ cy: Math.cos(c.yaw), sy: Math.sin(c.yaw), ct: Math.cos(c.tip), st: Math.sin(c.tip), cr: Math.cos(c.roll), sr: Math.sin(c.roll) }))(COURTART);
function inPicture(x, y, z) {
  const c = COURTART, w = -CV.sy * x - CV.cy * z, k = c.k * c.D / (c.D + w * CV.ct - (y - 90) * CV.st), X = (CV.cy * x - CV.sy * z) * k, Y = -(w * CV.st + (y * c.up - 90) * CV.ct) * k, a = clamp(x, -560, 560) / 500, b = (clamp(z, -200, 760) - 200) / 400; let nx = 0, ny = 0, n = 0;
  for (let i = 0, p = 1; i < 4; i++, p *= a) for (let j = 0, q = p; j < 4 - i; j++, q *= b) { nx += c.n[n][0] * q; ny += c.n[n++][1] * q }
  return { x: c.ox + X * CV.cr - Y * CV.sr + nx, y: c.oy + X * CV.sr + Y * CV.cr + ny, k, w };
}
// how big riders are next to the hoop. Drawing only: reach, steals and blocks go by the rules in hoops.js
const MAN = .72, BALL = 1.1;             // the loose ball matches the one in the riders' hands
function drawCourt(dt) {
  const m = HC.m, u = VW / innerWidth, tall = innerWidth <= 480, me1 = (horse() || m.ft && m.ball.st === 'held') && !m.over ? m.p[m.ball.by >= 0 ? m.ball.by : m.ball.who] : mine(), { cy, sy } = CV, C = COURTART;
  // z: screen dots for one dot of the picture. Never so close that the hoop and I don't both fit, and never so far that the picture doesn't fill the screen
  const fit = (VW - 16) / (190 + Math.abs(inPicture(0, 285, 0).x - inPicture(me1.x, 0, me1.z).x)), z = Math.max(VW / C.w, Math.min(VW < VH ? .54 : clamp(VW / 1440, .52, .68), fit)), k0 = z * C.k;
  // the camera follows the middle of the hoop and me, or the ball when it's loose
  const who = m.ball.by < 0 && m.vs && m.ball.st !== 'net' ? { x: (me1.x + m.ball.x) / 2, z: (me1.z + m.ball.z) / 2 } : me1, want = { x: who.x * .55, z: who.z * .55 }; HC.cam ??= want; const q = Math.min(1, dt * 3.5); HC.cam = { x: lerp(HC.cam.x, want.x, q), z: lerp(HC.cam.z, want.z, q) };
  const cam = HC.cam; let ox = VW * .5, oy = VW < VH ? VH * .5 : VH * .6; const mid = inPicture(cam.x, 90, cam.z);
  const at = (x, y, h) => { const p = inPicture(x, y, h); return { x: ox + (p.x - mid.x) * z, y: oy + (p.y - mid.y) * z, k: p.k * z, w: p.w } };
  { const h = at(0, 390, -42), f = at(me1.x, 0, me1.z), t = at(me1.x, 200, me1.z), L = 60 * k0, low = VH - (tall ? 216 * u : 26) - App.safe.bottom * u, high = (tall ? solo() ? 176 : 158 : 40) * u + App.safe.top * u, over = Math.max(0, high - h.y); oy += over; const o = m.vs && !horse() && !m.ft && m.p[HC.duo ? m.ball.by >= 0 && !isMine() ? m.ball.by : Hoops.nearest(m, HC.i) : 1 - HC.i], y = Math.max(f.y, o ? at(o.x, 0, o.z).y - over : 0) + over; if (y > low) oy -= y - low; if (h.x + 70 * k0 > VW - 8) ox -= h.x + 70 * k0 - VW + 8; if (t.x + ox - VW * .5 < L) ox += L - (t.x + ox - VW * .5); if (t.x + ox - VW * .5 > VW - L) ox -= t.x + ox - VW * .5 - VW + L }
  ox = clamp(ox, VW - (C.w - mid.x) * z, mid.x * z); const px = ox - mid.x * z, py = oy - mid.y * z;          // where the picture's corner goes
  g.fillStyle = Season.id === 'winter' ? '#8ea5c2' : '#062820'; g.fillRect(0, 0, VW, VH); g.imageSmoothingEnabled = true; const top0 = Math.round(py - C.top * z), all = (C.top + C.h + C.low) * z; if (top0 + all < VH) g.drawImage(IMG.court, 0, C.top + C.h + C.low - 320, C.w, 320, px, top0 + all - 2, C.w * z, 320 * z); if (top0 > 0) { g.save(); g.translate(px, top0 + 1); g.scale(1, -1); g.drawImage(IMG.court, 0, 0, C.w, 380, 0, 0, C.w * z, 380 * z); g.restore() } g.drawImage(IMG.court, px, top0, C.w * z, all);
  const need = m.clear && isMine(), A = Math.PI / 2 + Math.asin(100 / Hoops.ARC); if (need && T % .6 < .4) { g.strokeStyle = '#ffd23e'; g.lineWidth = 13 * z; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 50; i++) { const a = A * (i / 25 - 1), p = at(Math.sin(a) * Hoops.ARC, 0, Math.cos(a) * Hoops.ARC); g.lineTo(p.x, p.y) } g.stroke(); g.lineCap = 'butt' }
  const part = (n, dx = 0) => { const [sx, sy, w, h, x, y] = C[n]; g.imageSmoothingEnabled = true; g.save(); g.transform(1, 0, dx / (h * z), 1, px + x * z, py + y * z); g.drawImage(IMG.courthoop, sx, sy, w, h, 0, 0, w * z, h * z); g.restore() };
  if (m.spot && !m.over) { const p = at(m.spot.x, 0, m.spot.z), k = p.k; for (const [c, w] of [['#141224', 9], ['#ffd23e', 5]]) { g.strokeStyle = c; g.lineWidth = w * k; g.beginPath(); g.ellipse(p.x, p.y, 40 * k, 18 * k, 0, 0, 7); g.moveTo(p.x - 14 * k, p.y - 7 * k); g.lineTo(p.x + 14 * k, p.y + 7 * k); g.moveTo(p.x + 14 * k, p.y - 7 * k); g.lineTo(p.x - 14 * k, p.y + 7 * k); g.stroke() } }          // HORSE: the spot to match
  falling();
  const shade = (x, z, w, a = 1) => { const p = at(x, 0, z); g.fillStyle = '#14122455'; g.beginPath(); g.ellipse(p.x, p.y, Math.max(0, w * p.k * a), Math.max(0, w * p.k * a * .42), 0, 0, 7); g.fill() };
  const things = [], put = (x, z, f, near = 0) => { const p = at(x, 0, z); if (p.x > -260 && p.x < VW + 260) things.push([p.w - near, f]) };
  // people waiting along the fence
  playing().filter(o => o.scene === 'court' && !HC.who.some(w => w?.id === o.id)).forEach((o, i) => { const x = -482, z = 120 + i * 150; put(x, z, () => { const p = at(x, 0, z); shade(x, z, 30 * MAN); spr(g, o.av, o.q.qh >= 0 ? 'ready2' : 'stand', p.x, p.y, { k: p.k * MAN, look: o.look }); text(o.name + (o.q.q9 % 10 === 4 || o.q.q9 % 10 === 5 ? ' is setting up a game' : o.q.q9 > 1 ? ' is in a game' : ' is shooting'), Math.max(p.x, 70), p.y - 180 * MAN * p.k, 13, AVATARS[o.av].c) }) });
  // the hoop is in the picture. Its board is drawn again over a ball behind it, and the front of its rim and the net over a ball inside
  if (m.ball.z < -45 && m.ball.by < 0) put(0, -48, () => part('back')); const swish = T - (HC.net || 0); put(0, 24, () => part('front', swish < .5 ? Math.sin(swish * 30) * 9 * z * (1 - swish * 2) : 0));
  // a ball in someone's hands sits as low as they do, and eases back to its real path when it leaves them
  const b = { ...m.ball }, tags = []; const inHand = b.by >= 0; { const o = b.by >= 0 && m.p[b.by]; if (o) { HC.hand = { x: (o.x - b.x) * (1 - MAN), y: -b.y * (1 - MAN), z: (o.z - b.z) * (1 - MAN), t: T } } const q = HC.hand && clamp(1 - (T - HC.hand.t) / .3, 0, 1); if (q) for (const c of 'xyz') b[c] += HC.hand[c] * q } shade(b.x, b.z, 13, clamp(1.2 - b.y / 700, .4, 1)); if (!inHand) put(b.x, b.z, () => { const p = at(b.x, b.y, b.z); ball(p.x, p.y, p.k * BALL); if (p.y < 0) text('▲', p.x, 20, 16, '#ff8a3b') }, b.st === 'net' || b.in ? 6 : 2);
  (m.vs ? [...m.p.keys()].sort((a, b) => (a === HC.i) - (b === HC.i)) : [0]).forEach(i => {
    const p = m.p[i], my = i === HC.i, av = avOf(i), has = b.by === i, up = (Hoops.lift(p) + (p.yay > 0 && p.land <= 0 ? Math.abs(Math.sin(T * 9)) * 22 : 0)) * MAN, body = h => { const a = at(p.x, h, p.z); a.k *= MAN; return a }, mv = courtPose(p, has, cy * p.fx - sy * p.fz, -sy * p.fx - cy * p.fz, m.ball), turn = cy * p.fx - sy * p.fz, sh = p.stun > 0 ? Math.sin(T * 50) * 2.5 : 0; if (Math.abs(turn) > .15) p.side = Math.sign(turn);
    const high = /^(shot|block)/.test(mv), look = lookOf(i), man = (x, y, k) => baller(p, av, mv, has, x, y, k, look);
    shade(p.x, p.z, 34 * MAN, 1 - up / 260); if (my || HC.duo) { const a = body(0); g.strokeStyle = my ? isMine() ? '#ffd23e' : '#8fd8ff' : ours(i) ? '#8df08a' : '#ff6b6b'; g.lineWidth = 3; g.beginPath(); g.ellipse(a.x, a.y, 42 * a.k, 18 * a.k, 0, 0, 7); g.stroke() }
    put(p.x, p.z, () => { const a = body(up); if (p.dash > 0) { g.globalAlpha = .35; const o = at(p.x - p.fx * 34, 0, p.z - p.fz * 34); spr(g, av, mv, o.x, o.y, { flip: p.side < 0, k: a.k, look }); g.globalAlpha = 1 } man(a.x + sh, a.y, a.k) });
    tags.push(() => {
      const a = body(up), w = HC.who[i], y = a.y - (high ? 198 : Math.max(176, nameUp(av, look))) * a.k - 6, off = HC.duo && !my && ours(i) && (a.x < 10 ? -1 : a.x > VW - 10 ? 1 : 0); if (!my || p.pow == null) tag(av, (off < 0 ? '◀ ' : '') + (my ? P.name : nameOf(i)) + (off > 0 ? ' ▶' : ''), off ? clamp(a.x, 50, VW - 50) : a.x, y, 14, my ? '#fff3d6' : HC.duo ? ours(i) ? '#8df08a' : '#ffb0a8' : AVATARS[av].c, -1, my || !!w?.id);
      if (!my && p.pow != null) text('!', a.x, y - 20, 30, ours(i) ? '#8df08a' : '#ff5a5f'); if (HC.calls[i] > T && ours(i)) text('Pass!', clamp(a.x, 40, VW - 40), y - 20, 20, '#ffd23e'); if (my || w?.id) bubble(my ? pid : w.id, a.x, y - (titleOf(my ? P.name : nameOf(i), av) ? 36 : 14)); if (my) mark(p, a, body(0), need, at) });
  });
  things.sort((a, b) => b[0] - a[0]).forEach(t => t[1]()); tags.forEach(t => t());
  // the score is on the page itself, see courtScore. This is what goes below the court, clear of the round buttons
  const low = VH - (tall ? 232 : innerHeight < 480 ? 22 : 30) * u - App.safe.bottom * u;
  if (m.vs) {
    const late = HC.who.find(w => w?.lost > 2.5); if (m.live && !m.over && b.st === 'held' && m.clock < 8) text(Math.ceil(m.clock) + '', VW / 2, low - 34, 26, '#ff8a3b'); if (!m.live && !m.over && !horse() && !m.ft) text(b.by === HC.i ? 'Your ball' : `${nameOf(b.by)} has the ball`, VW / 2, low - 34, 20, '#ffd23e');
    if (late) text(`Waiting for ${late.name}…`, VW / 2, low - 64, 18, '#ffb0a8');
  }
  if (HC.say && T < HC.say.t) text(HC.say.s, VW * (tall ? .5 : .47), low, tall || innerWidth < 760 ? 19 : 26, HC.say.c);          // below the court, clear of the hoop
}
// A rider's picture on the court: which way they're turned, as we see it, then what they're doing. right, away: the way they face on the screen, -1 to 1
// The number after a move is the view: 0 toward us, 1 toward us on the slant, 2 side, 3 away on the slant, 4 away
const BOUNCE = 6;                                        // pictures in one dribble, from the hand to the floor and back
function courtPose(p, has, right, away, b) {
  const deg = Math.atan2(away, Math.abs(right)) * 57.3, raw = (deg + 90) / 45; p.view ??= Math.round(raw); if (Math.abs(raw - p.view) > .62) p.view = Math.round(raw);          // a little past halfway, so it doesn't flicker between two
  const v = clamp(p.view, 0, 4), aim = Math.max(2, v), m = HC.m, step = Math.floor(p.ph);
  if (p.pow != null) return `shot${aim}${p.pow < .1 ? 0 : p.pow < .22 ? 1 : p.pow < .4 ? 2 : 3}`;
  if (p.land > 0) { p.shot = T; return `shot${aim}${p.land > .16 ? 4 : 5}` }
  if (T - p.shot < .22 && !p.mv) return `shot${aim}6`;
  if (p.yay > 0) return v > 2 ? 'cheer4' : 'cheer0';
  if (p.jt > 0) return p.jt < .1 || p.jt > .5 ? 'block0' : v > 2 ? 'block2' : 'block1';
  if (p.swipe > 0) return `steal${p.swipe > .19 ? 1 : p.swipe > .07 ? 2 : 0}`;
  if (has) return `drib${v}${Math.floor((Hoops.bounce(p) + .5) % 1 * BOUNCE)}`;
  const guard = m.vs && b.by >= 0;
  if (guard && v !== 2) return `slide${v}${p.mv ? step % 6 : 0}`;
  return p.mv && p.stun <= 0 ? `run${v}${step % 4}` : v === 4 ? 'slide40' : `ready${v}`;
}
// a player, with the ball if they have it. It's bounced under the hand and never above it, and held up to shoot. Far hands and held balls are behind the player
function baller(p, av, mv, has, x, y, k, look) {
  const f = pose(mv), dir = p.side < 0 ? -1 : 1, z = f.k * k, B = 16, up = Math.abs(Math.sin(Hoops.bounce(p) * Math.PI)), at = !has ? null : f.hand ? [f.hand[0], Math.max(f.hand[1] + B * .8, 200 - B - up * (200 - B * 1.8 - Math.min(f.hand[1], 140)))] : f.ball;
  const put = () => at && ball(x + (at[0] - 144) * z * dir, y + (at[1] - 200) * z, B / 13 * z); if (!f.over) put(); spr(g, av, mv, x, y, { flip: dir < 0, k, look }); if (f.over) put();
}
function ball(x, y, k) {
  made.ball ??= sheet(26, 26, x => { const d = (r, c) => { x.fillStyle = c; for (let j = -r; j < r; j++) { const w = Math.round(Math.sqrt(r * r - (j + .5) ** 2)); x.fillRect(13 - w, 13 + j, w * 2, 1) } }; d(13, '#141224'); d(11, '#e8682a'); x.globalCompositeOperation = 'source-atop'; x.fillStyle = '#ff9a55'; x.fillRect(6, 4, 7, 4); x.fillStyle = '#7a2c10'; x.fillRect(12, 2, 2, 22); x.fillRect(2, 12, 22, 2); x.fillRect(6, 3, 2, 5); x.fillRect(8, 7, 1, 12); x.fillRect(6, 18, 2, 5); x.fillRect(18, 3, 2, 5); x.fillRect(17, 7, 1, 12); x.fillRect(18, 18, 2, 5) });
  const r = 13 * k; g.save(); g.translate(x, y); g.rotate(HC.m.ball.by < 0 ? T * 7 % 6.283 : 0); g.drawImage(made.ball, -r, -r, r * 2, r * 2); g.restore();
}
// what only I see around my player: the shot meter, how the last shot was timed, sprint left, and the way back to the line
function mark(p, a, foot, need, at) {
  const m = HC.m;
  if (m.ft && (Hoops.aiming(m, HC.i) && p.aim || HC.pop?.ft && T < HC.pop.t)) {          // a free throw: golf's dial for how hard, and then a bar for left and right. Both stay for a moment after the shot
    const q = p.aim, pop = q ? null : HC.pop, r = 44, B = 62, G = Hoops.AIM, hy = 100 * a.k, o = r + 30 + 34 * a.k, side = a.x > 2 * B + 16 ? -1 : 1, x = clamp(a.x + side * o, B + 12, VW - B - 12), y = Math.max(a.y - hy, r + 14), Y = y + r + 24;
    Golf.dialAt(g, x, y, r, Hoops.POWER[0] - Hoops.POWER[1], Hoops.POWER[0] + Hoops.POWER[1], 0, Math.max(.001, pop ? pop.u : q.st || q.hold ? q.at : Hoops.swing(q))); text('Power', x, y - 4, 17, '#ffd23e'); text(`${m.ft} of ${Hoops.FREE}`, x, y + 15, 17);
    if (pop || q.st) { const v = x - B + 2 * B * (pop ? pop.v : Hoops.swing(q)); g.fillStyle = '#141224'; g.fillRect(x - B - 4, Y - 12, 2 * B + 8, 24); g.fillStyle = '#3a4a70'; g.fillRect(x - B, Y - 8, 2 * B, 16); g.fillStyle = '#4fd04a'; g.fillRect(x - 2 * B * G[1], Y - 8, 4 * B * G[1], 16); g.fillStyle = '#e9ffe4'; g.fillRect(x - 1, Y - 8, 2, 16); for (const [c, w, h] of [['#141224', 9, 30], ['#ffffff', 5, 26]]) { g.fillStyle = c; g.fillRect(v - w / 2, Y - h / 2, w, h) } text('Left', x - B + 14, Y + 30, 16, '#ffd23e'); text('Right', x + B - 16, Y + 30, 16, '#ffd23e') }
    if (pop) text(pop.s, a.x, a.y - 222 * a.k - 14, 20, pop.c); return;
  }
  // golf's dial, on the side away from the hoop. The whole dial is the time until the shot goes by itself, green is a sure make and amber can still roll in. The needle stays where I let go for a moment
  const pop = HC.pop && !HC.pop.ft && T < HC.pop.t ? HC.pop : null, on = p.pow != null, F = Hoops.LATE;
  if (on || pop && pop.t - T > .5) {
    const r = 44, s = Hoops.SWEET, w = p.w || .08, hoop = at(0, 0, 0).x, o = r + 24 + 34 * a.k; let side = hoop > a.x ? -1 : 1; if (a.x + side * (o + r + 8) < 0 || a.x + side * (o + r + 8) > VW) side = -side;
    const u = VW / innerWidth, y = Math.max(a.y - 100 * a.k, r + 14); if (side < 0 && y - r - 14 < (176 + App.safe.top) * u && a.x - o - r - 14 < 258 * u) side = 1;      // not under the buttons at the top left
    const x = clamp(a.x + side * o, r + 14, VW - r - 14); Golf.dialAt(g, x, y, r, (s - w) / F, (s + w) / F, w / F, clamp((on ? p.pow : s + pop.e * w) / F, .001, 1)); text('Shot', x, y - 4, 17, '#ffd23e'); text(Math.round(Hoops.far(p) * 19.75 / Hoops.ARC) + ' ft', x, y + 15, 17);
  }
  if (!on && pop) text(pop.s, a.x, a.y - 222 * a.k - 14 - (pop.t - T < .9 ? (.9 - pop.t + T) * 14 : 0), 20, pop.c);
  if (p.gas < .98) { const w = 70 * foot.k; boxy(foot.x - w / 2, foot.y + 14 * foot.k, w, 7, '#061431'); g.fillStyle = p.gas > .3 ? '#ffd23e' : '#ff5a5f'; g.fillRect(foot.x - w / 2 | 0, foot.y + 14 * foot.k | 0, w * p.gas, 7) }
  if (need) { const d = Hoops.far(p) || 1, o = 58 + Math.sin(T * 8) * 7, ux = p.x / d, uz = d < 30 ? 1 : p.z / d, e = at(p.x + ux * (o + 34), 0, p.z + uz * (o + 34)), l = at(p.x + ux * o - uz * 24, 0, p.z + uz * o + ux * 24), r = at(p.x + ux * o + uz * 24, 0, p.z + uz * o - ux * 24); g.beginPath(); g.moveTo(e.x, e.y); g.lineTo(l.x, l.y); g.lineTo(r.x, r.y); g.closePath(); g.lineWidth = 6; g.strokeStyle = '#141224'; g.stroke(); g.fillStyle = '#ffd23e'; g.fill() }
}
// a button's picture: the rider's own outline in white. f: which frame. extra: small lines or a ball beside it
// or one of Erick's, from buttons.py, blackjack.py and poker.py, then roulette.py, craps.py and paigow.py, in this order
const BTNART = ['dart', 'hook', 'yank', 'reel', 'talk', 'boat', 'flag', 'club', 'fish', 'door', 'brush', 'spin', 'deal', 'hit', 'stand', 'double', 'split', 'insure', 'nobet', 'cards', 'fold', 'pile', 'slot', 'pool', 'home', 'coin', 'odds', 'lines', 'wheel', 'undo', 'again', 'dice', 'wand', 'tick'];
const padShow = on => { $('bb').hidden = !on; $('joy').className = $('bbs').className = ''; $('b1').hidden = $('b2').hidden = $('b3').hidden = false; $('b4').hidden = true }, padSet = (id, s, f, x, c) => { setText($(id).children[1], s); padIcon(id, f, x); $(id).className = c };
const padRoom = () => innerWidth < 700 && innerHeight > innerWidth ? 196 : 92;      // how much of the screen's foot the round buttons need, where they'd cover the rider
const padIcon = (id, f, extra) => { const key = P.av + f + extra; if ($(id).dataset.k === key) return; const c = $(id).firstElementChild, x = c.getContext('2d'), art = BTNART.indexOf(extra); if (Fields.icon(c, extra)) { $(id).dataset.k = key; return } if (art < 0 && !Pics.have(['hoop'])) return Pics.get('hoop'); $(id).dataset.k = key; const [sx, sy, w, h] = HOOPER.jagger[f].r, k = 34 / Math.max(w, h); c.className = art < 0 ? '' : 'art'; c.width = c.height = art < 0 ? 40 : 160; if (art >= 0) return x.drawImage(IMG.buttons, art * 160, 0, 160, 160, 0, 0, 160, 160); x.clearRect(0, 0, 40, 40); x.globalCompositeOperation = 'source-over'; x.drawImage(IMG.hoop, sx, sy, w, h, 20 - w * k / 2, 38 - h * k, w * k, h * k); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, 40, 40); x.globalCompositeOperation = 'source-over'; for (const [a, b, c, d] of { ball: [[17, 0, 7, 5]], low: [[31, 27, 7, 7]], fast: [[0, 14, 8, 2], [0, 21, 6, 2], [0, 28, 8, 2]], hand: [[33, 12, 6, 3], [33, 18, 6, 3]], up: [[2, 4, 3, 10], [35, 4, 3, 10]], wall: [[36, 4, 3, 34]] }[extra]) x.fillRect(a, b, c, d) };
// 21 and HORSE: a line for each player, with whose turn it is, and what's going on underneath
function manyScore() {
  const m = HC.m, b = m.ball, at = b.by >= 0 ? b.by : horse() || m.ft ? b.who : -1, my = at === HC.i, n = at >= 0 && !my ? nameOf(at) : '', late = m.live && !m.over && b.st === 'held' && m.clock < 8;
  $('score').hidden = true; const box = $('many'); box.hidden = false; if (box.children.length !== m.p.length + 1) box.replaceChildren(...m.p.map(() => el('div', {}, el('span'), el('b'))), el('p'));
  m.p.forEach((_, i) => { const d = box.children[i], [name, val] = d.children; setText(name, i === HC.i ? 'You' : nameOf(i)); d.className = (i === at && !m.over ? 'on' : '') + (horse() && m.score[i] >= 5 ? ' out' : ''); if (horse()) { if (val.dataset.n !== m.score[i] + '') { val.dataset.n = m.score[i]; val.replaceChildren(...[...Hoops.WORD].map((c, j) => el('i', { cls: j < m.score[i] ? 'got' : '' }, c))); val.setAttribute('aria-label', Hoops.WORD.slice(0, m.score[i]) || 'no letters') } } else { delete val.dataset.n; setText(val, m.score[i] + '') } });
  box.classList.toggle('late', late); const clock = m.live && !m.over ? Math.ceil(m.clock) : '';
  setText(box.lastChild, m.over ? nameOr(m.win) + (m.win === HC.i ? ' win!' : ' wins!') : m.ft ? `Free throw ${m.ft} of ${Hoops.FREE}${late ? '\u2003' + clock : ''}` : horse() ? (my ? m.spot ? 'Make it from here' : 'Shoot from anywhere' : n + (m.spot ? ' has to match' : ' can pick')) + (late ? ' ' + clock : '') : `Get ${Hoops.TO21}${clock ? '\u2003Clock ' + clock : ''}`);
}
const nameOr = i => i === HC.i ? 'You' : nameOf(i);
// the score and the clock, or how free shooting is going. It takes the name card's place, so the phone's own edges and the buttons can't cover it
function courtScore() {
  if (solo()) return manyScore(); $('many').hidden = true;
  const m = HC.m, us = Hoops.side(m, HC.i), put = (a, A, b, B, l, r) => { setText($('sA'), a); setText($('nA'), A + ''); setText($('sB'), b); setText($('nB'), B + ''); setText($('sGame'), l); setText($('sClock'), r) }, late = m.vs && m.live && !m.over && m.clock < 8;
  $('score').hidden = false; $('score').className = (m.vs ? 'vs' : '') + (late ? ' late' : '');
  if (m.vs) put(HC.duo ? 'Your team' : 'You', m.score[us], HC.duo ? 'Their team' : them(), m.score[1 - us], `First to ${Hoops.WIN}`, m.live && !m.over ? `Clock ${Math.ceil(m.clock)}` : '');
  else put('Made', `${m.made} of ${m.tried}`, 'In a row', m.row, HC.lob ? 'Picking teams' : HC.wait ? `Waiting for ${HC.wait.name}` : `Best in a row: ${m.best}`, '');
}
function courtPrompt() {
  courtScore();
  const m = HC.m, has = isMine(), d = defending(), loose = m.vs && !has && !d, p = mine(), on = !panelKind, mt = mateHas(), calm = horse() || !!m.ft && m.ball.st === 'held', off = calm || !d && !loose || mt; $('b4').hidden = !(HC.duo && !solo() && has); 
  $('bb').hidden = $('bBack').hidden = $('bBox').hidden = !on; $('joy').className = ''; $('b1').hidden = false; $('bbs').className = (off ? '' : 'def') + (HC.duo && !solo() ? ' duo' : '');
  const set = padSet; $('b2').hidden = $('b3').hidden = false;
  if (mt) { set('b1', 'Call', 0, 'ball', ''); set('b2', 'Crossover', 1, 'low', 'dim'); set('b3', 'Sprint', 5, 'fast', p.turbo ? 'on' : p.gas < .2 ? 'dim' : '') }
  else if (off) { set('b4', 'Pass', 1, 'hand', ''); set('b1', p.aim && calm ? 'Stop it' : p.pow != null ? 'Let go' : 'Shoot', 6, 'ball', p.aim && calm ? p.aim.st < 2 ? 'go' : 'dim' : p.pow != null ? 'go' : !has || m.clear || !m.live ? 'dim' : ''); set('b2', 'Crossover', 1, 'low', !has || p.dcool > 0 || Hoops.still(m, HC.i) ? 'dim' : ''); set('b3', 'Sprint', 5, 'fast', Hoops.still(m, HC.i) ? 'dim' : p.turbo ? 'on' : p.gas < .2 ? 'dim' : '') }
  else { set('b1', d ? 'Block' : 'Jump', 6, 'up', d && m.p.some((q, i) => !ours(i) && q.pow != null && Hoops.gap(p, q) < (HC.duo ? 130 : 1e4)) ? 'go' : ''); set('b2', 'Steal', 1, 'hand', !d || p.cool > 0 ? 'dim' : ''); set('b3', d ? 'Guard' : 'Sprint', d ? 1 : 5, d ? 'wall' : 'fast', p.turbo ? 'on' : p.gas < .2 ? 'dim' : '') }
  setText($('bBack'), 'Leave'); setText($('bBox'), 'Change game'); setText($('hint'), '');
}

// ---------- the games at Pioneer Park ----------
// Home run derby, soccer and pickleball. Where they are, how they look and what is shared is in fields.js, and the rules are in derby.js, soccer.js and pickle.js.
// They're played in one scene, 'sport'. Whoever starts one runs it, like darts: they place everyone, play the computer players and keep the score. In the derby everyone bats at once, each on their own phone
const SP = { k: 0, m: null, lob: null, i: 0, who: [], line: [], host: true, room: 0, boss: null, no: 0, size: [2, 4, 2], level: [0, 0, 0], act: 0, arg: 0, own: 0, say: null, told: new Set(), stale: new Map(), end: 0, idle: null, bg: null };
const SPORTC = ['#6fb8ff', '#ff7a75', '#7be065', '#ffd23e'], sportOn = () => scene === 'sport' && !!SP.m, sportGame = () => Fields.LIST[SP.k], sportLive = () => SP.who.some(w => w && !w.cpu), sName = i => i === SP.i ? 'You' : SP.who[i]?.name || 'Player', sColor = i => SPORTC[sportGame().team ? i % 2 : i];
const sportSay = (s, c = '#fff3d6', d = 1.5, sub = '') => { SP.say = { s, c, sub, t: T + d } }, openSportGame = o => o.scene === 'sport' && (o.sp.ph === 1 || o.sp.ph === 3) && o.sp.room === o.joined;
const SPORTRULES = [`Everyone gets the same ${Derby.PITCHES} pitches and bats at the same time. Most home runs wins, and the gold ball at the end counts double. If it's a tie, the most feet wins.`, `First to ${Soccer.TO} goals, or the most after three minutes. If it's a tie, the next goal wins. The ball bounces off the boards, so it never goes out. The computer plays the goalkeepers.`, `First to ${Pickle.TO}, and you have to win by two. The serve and the shot after it have to bounce first. In the kitchen, the light blue part by the net, you can't hit the ball out of the air.`];
const SPORTHOW = k => { const st = touch ? 'the round stick' : 'the arrow keys', b = (t, key) => touch ? t : `${t} (${key})`; return k === 0 ? `Move your ring over the target with ${st}, and press ${b('Swing', 'Space')} when the closing ring meets it. A little early pulls the ball left, a little late sends it right. ${b('Power', 'X')} hits it farther, but your ring gets smaller and your timing has to be better.` : k === 1 ? `Run with ${st}. Hold ${b('Shoot', 'Space')} and let go when the needle is in the green. The stick picks which side of the goal. ${b('Pass', 'X')} goes to your teammate. Without the ball, ${b('Slide', 'Space')} takes it away, and ${b('Call', 'X')} asks your teammate for it. Hold ${b('Sprint', 'Shift')} to run faster.` : `Get to the yellow mark with ${st}, and press ${b('Hit', 'Space')} when the ball is close. The stick aims your shot. ${b('Dink', 'X')} drops it softly over the net, and ${b('Lob', 'Shift')} sends it high and deep. To serve, hold ${b('Serve', 'Space')} and let go in the green.` };
function enterSport(k) { scene = 'sport'; SP.k = k; SP.idle = null; held = false; tune([523, 659, 784], .07); sportMenu() }
function clearSport() { Object.assign(SP, { m: null, lob: null, boss: null, who: [], line: [], room: 0, end: 0, say: null, host: true, act: 0, arg: 0, own: 0, gone: 0, lost: 0 }) }
function leaveSport(why) { if (scene !== 'sport') return; const on = !!SP.m; clearSport(); if (panelKind === 'sport') hide(); scene = 'ride'; held = false; landed = true; HC.tb = false; if (why || on) toast(why || `You left ${sportGame().id === 'derby' ? 'the derby' : sportGame().n.toLowerCase()}.`, 4000); cv.focus({ preventScroll: true }) }
const sizeWord = (k, n) => k === 0 ? `${n} batters` : k === 1 ? 'Two on two' : n === 2 ? 'One on one' : 'Two on two';
function sportMenu() {
  if (panelKind && panelKind !== 'sport' || scene !== 'sport') return; if (SP.lob) { SP.lob.key = ''; return sportLobby() } const k = SP.k, G = sportGame(), open = playing().filter(o => openSportGame(o) && o.sp.k === k && o.id !== SP.boss?.id); tone(520);
  show('sport', el('div', { cls: 'win' }, el('h2', {}, G.n), SP.m && el('p', {}, 'Picking a new game ends this one.'),
    open.length > 0 && el('div', { cls: 'rowb' }, ...open.map(o => { const full = packedGame(o.sp.line, o.sp.size); return el('button', { cls: 'grow', disabled: full, on: () => joinSport(o) }, `${full ? 'Full:' : 'Join'} ${o.name}'s game`) })),
    el('h3', {}, 'Start a game'), el('div', { cls: 'rowb', id: 'rooms' }, ...G.sizes.map(n => el('button', { cls: 'alt grow', on: () => openSport(k, n) }, sizeWord(k, n)))), el('p', { cls: 'soft' }, 'Friends can join from anywhere, and the computer plays any empty spots.'),
    el('h3', {}, 'How to play'), el('p', { cls: 'soft' }, SPORTHOW(k)), el('p', { cls: 'soft' }, SPORTRULES[k]),
    el('div', { cls: 'rowb' }, SP.m && el('button', { on: hide }, 'Keep playing'), el('button', { cls: SP.m ? 'alt' : '', on: () => leaveSport() }, 'Back to the park'))));
}
function openSport(k, n) { clearSport(); SP.k = k; SP.size[k] = n; SP.no = 1 + Math.floor(Math.random() * 1e6); SP.lob = { host: true, k, size: n, line: [joined, 0, 0, 0] }; sportLobby() }
function joinSport(o, again) { if (scene !== 'sport') { if (scene !== 'ride' || racing() || waiting() || me.boat) return; scene = 'sport' } const k = o.sp.k ?? SP.k; clearSport(); SP.k = k; SP.idle = null; SP.lob = { id: o.id, name: o.name, j: o.joined, k, size: o.sp.size || SP.size[k], line: o.sp.line || [0, 0, 0, 0], spot: 0, at: T, came: T, again }; sportLobby() }
// the one running it gives each friend a place: the one they tapped if it's empty, or else the first empty one. Returns whether anything changed
function sportSeats(line, size) {
  const was = line.join(), asks = playing().filter(o => o.scene === 'sport' && (o.sp.ph === 2 || o.sp.ph === 4) && o.sp.room === joined && SP.stale.get(o.joined) !== o.sp.beat); line.forEach((j, i) => { if (j && j !== joined && !asks.some(o => o.joined === j)) line[i] = 0 });
  for (const o of asks) { const at = line.indexOf(o.joined), want = o.sp.spot - 1; let to = at; if (!SP.m && want >= 0 && want < size && !line[want]) to = want; else if (at < 0 || at >= size) to = (SP.k ? [2, 1, 3, 0] : [0, 1, 2, 3]).find(i => i < size && !line[i]); if (to != null && to !== at) { if (at >= 0) line[at] = 0; line[to] = o.joined } }
  return line.join() !== was;
}
function sportLobby() {
  const l = SP.lob, os = playing(), G = Fields.LIST[l.k], name = j => j === joined ? 'You' : os.find(o => o.joined === j)?.name || 'Player', key = JSON.stringify([l.line.map(j => j && name(j)), l.size, l.on, SP.level]); if (l.key === key && panelKind === 'sport' && panel.dataset.lob === '1') return; l.key = key;
  const go = i => { if (l.host) { l.line[l.line.indexOf(joined)] = 0; l.line[i] = joined } else { l.spot = i + 1; l.at = T } l.key = ''; sportLobby() }, spot = i => { const j = l.line[i]; return el('button', { cls: 'grow' + (j === joined ? '' : ' alt'), 'data-spot': i, disabled: !!j || !l.host && !l.on, on: () => go(i) }, j ? name(j) : 'Computer') }, spots = [0, 1, 2, 3].slice(0, l.size), lv = SP.level[l.k];
  const levels = [Derby, Soccer, Pickle][l.k].LEVELS, bots = l.host && l.line.slice(0, l.size).some(j => !j);
  show('sport', el('div', { cls: 'win' }, el('h2', {}, G.n), el('p', {}, l.host ? 'Tap a spot to move. Friends who join show up here.' : l.on ? `Waiting for ${l.name} to start. Tap a spot to move.` : `Waiting for ${l.name}.`),
    ...(G.team ? [0, 1].flatMap(s => [el('h3', {}, s ? 'Red team' : 'Blue team'), el('div', { cls: 'rowb' }, ...spots.filter(i => i % 2 === s).map(spot))]) : [el('div', { cls: 'rowb' }, ...spots.map(spot))]),
    bots && el('h3', {}, 'Computer players'), bots && el('div', { cls: 'rowb' }, ...levels.map((q, i) => el('button', { cls: 'grow' + (i === lv ? '' : ' alt'), 'aria-pressed': i === lv, on: () => { SP.level[l.k] = i; l.key = ''; tone(520); sportLobby() } }, q.n))),
    el('div', { cls: 'rowb' }, l.host && el('button', { cls: 'grow', on: () => playSport(l) }, 'Start the game'), el('button', { cls: 'alt', on: () => { SP.lob = null; l.host ? sportMenu() : leaveSport() } }, l.host ? 'Cancel' : 'Never mind')), el('p', { cls: 'soft' }, SPORTRULES[l.k]), el('p', { cls: 'soft' }, SPORTHOW(l.k))));
  panel.dataset.lob = '1';
}
const newSport = (k, size, level, no) => k === 0 ? { i: 0, st: 'wind', t: -1.2, p: Derby.pitch(no, 0), bat: { x: 0, h: 2.7 }, eye: null, power: false, s: 0, d: 0, far: 0, over: false, win: -1, ev: [], log: [] } : k === 1 ? Soccer.start(level) : Pickle.start(size, level, no % 2);
// o: the player running it, or nobody if that's me
function playSport(l, o) {
  const k = l.k, size = l.size, line = [...l.line.slice(0, size), 0, 0, 0].slice(0, 4), no = o ? o.sp.no : 1 + Math.floor(Math.random() * 1e6), level = o ? o.sp.level : SP.level[k]; clearSport(); Object.assign(SP, { k, no, lv: level, host: !o, room: o ? o.joined : joined, boss: o ? { id: o.id, name: o.name } : null, i: line.indexOf(joined), n: size, seen: {}, hostSeq: -1 });
  SP.m = newSport(k, size, level, no); SP.m.guest = !!o; sportLine(line, true); SP.stale.clear(); if (panelKind) hide(); held = false; HC.tb = false; $('toasts').replaceChildren(); tune([523, 659, 784, 1047]);
  sportSay(k === 0 ? 'Batter up!' : k === 1 ? 'Kick off!' : 'Play ball!', '#ffd23e', 2, k === 0 ? `${Derby.PITCHES} pitches. Swing for the fence!` : k === 1 ? `You're ${SP.i % 2 ? 'red' : 'blue'}. Shoot at the ` + (SP.i % 2 ? 'left' : 'right') + ' goal' : SP.m.server === SP.i ? 'You serve first' : `${sName(SP.m.server)} serves first`);
}
// who is in each place now. If someone leaves, the computer takes over, and a friend can take a computer's place
function sportLine(line, fresh) {
  const os = playing(), old = SP.who, n = SP.n; SP.line = [...line]; const people = line.slice(0, n).map((j, i) => i === SP.i || !j ? null : old[i]?.j === j && old[i].id ? old[i] : (o => o ? { id: o.id, name: o.name, av: o.av, look: o.look, j, lost: 0, act: o.sp.act } : { name: 'Player', av: 'jagger', j, lost: 0 })(os.find(o => o.joined === j)));
  const free = cpus([P.av, ...people.map(w => w?.av)]); SP.who = people.map((w, i) => w || i === SP.i ? w : old[i]?.cpu && !people.some(p => p?.av === old[i].av) ? (free.splice(free.indexOf(old[i].av), 1), old[i]) : null); SP.who = SP.who.map((w, i) => w || i === SP.i ? w : (a => ({ cpu: true, av: a, name: AVATARS[a].name }))(free.shift() || CPUS[i])); SP.m.p?.forEach?.((p, i) => { p.far = !!SP.who[i] && !SP.who[i].cpu; p.human = i === SP.i || p.far });
  if (!fresh) SP.who.forEach((w, i) => { if (!w || !old[i] || w.j === old[i].j) return; if (w.cpu) toast(`${old[i].name} left. ${w.name} is a computer player.`, 4000); else if (w.id) { toast(`${w.name} is in the game!`, 3000); tune([659, 784]) } });
}
// runs in every scene: invites, the list of who's in, and friends coming and going
function sportInvites() {
  const os = playing(), l = SP.lob;
  if (SP.m && SP.host) { if (!SP.m.over && SP.k && sportSeats(SP.line, SP.n)) sportLine(SP.line) }
  else if (l?.host) { sportSeats(l.line, l.size); if (panelKind === 'sport' && panel.dataset.lob === '1') sportLobby() }
  else if (l) {
    const o = os.find(o => o.id === l.id), on = !!o && openSportGame(o) && (l.again || o.sp.k === l.k) && !(l.again && o.sp.ph === 3); if (!o || !on && !l.again) return leaveSport(l.name + ' closed the game.');
    l.on = on; if (on) { l.again = false; if (l.k !== o.sp.k) { SP.k = l.k = o.sp.k; SP.idle = null } l.size = o.sp.size; l.line = o.sp.line; if (packedGame(l.line, l.size) && T > l.came + 1.5) return leaveSport(l.name + '\'s game is full.'); if (l.k === 0 && o.sp.ph === 3 && !l.line.includes(joined)) return leaveSport(`${l.name}'s derby has started. Catch the next one!`); const at = l.line.indexOf(joined); if (l.spot && (at === l.spot - 1 || T > l.at + 1.5)) l.spot = 0; if (o.sp.ph === 3 && at >= 0) return playSport(l, o) } if (panelKind === 'sport' && panel.dataset.lob === '1') sportLobby();
  }
  for (const o of os) {
    if (!openSportGame(o) || o.sp.ph !== 1 || packedGame(o.sp.line, o.sp.size) || SP.m || SP.lob) continue; const key = o.id + 's' + o.sp.no, far = key + 'far', what = Fields.LIST[o.sp.k].short; if (SP.told.has(key)) continue;
    const free = scene === 'ride' && !racing() && !waiting() && !me.boat && !panelKind || scene === 'sport' && panelKind === 'sport'; if (!free) { if (!SP.told.has(far)) { SP.told.add(far); toast(`${o.name} is starting ${o.sp.k ? '' : 'a '}${what} at Pioneer Park.`, 6000); tune([659, 784]) } continue }
    SP.told.add(key); tune([659, 784, 988]);
    show('sport', el('div', { cls: 'win' }, el('h2', {}, `${o.name} is starting ${o.sp.k ? '' : 'a '}${what}!`), el('p', {}, SPORTRULES[o.sp.k] + (scene === 'ride' ? ' Joining takes you straight there.' : '')), el('div', { cls: 'rowb' }, el('button', { on: () => { const q = playing().find(q => q.id === o.id); hide(); if (q && openSportGame(q)) joinSport(q); else { toast(o.name + ' closed the game.') } } }, 'Join'), el('button', { cls: 'alt', on: () => { hide(); if (scene === 'sport') sportMenu() } }, 'Not now'))));
  }
}
const SOCCERST = ['kick', 'play', 'goal'], BALLST = ['held', 'free', 'keep'], PICKLEST = ['serve', 'rally', 'point'];
function sportOut() {
  if (scene !== 'sport') return { x0: 0 }; const m = SP.m, l = SP.lob, k = SP.k; if (!m && !l) return { x0: 0 }; const line = SP.host && m ? SP.line : l?.host ? l.line : [0, 0, 0, 0], ph = m ? SP.host ? 3 : 4 : l.host ? 1 : 2, s = Fields.POS[k], put = Fields.put;
  const o = { x0: ph + 10 * k + 100 * (m ? SP.n : l.size) + 1000 * (m ? SP.lv : SP.level[k]), x1: m ? SP.room : l.host ? joined : l.j, x2: line[0], x3: line[1], x4: line[2], x5: line[3], x6: SP.no, x7: l?.spot || 0, x8: Math.floor(T) % 100 }; if (!m) return o; if (!sportLive()) return o;
  if (k === 0) return { ...o, xf: m.s + 100 * m.d, xg: m.i };
  const me1 = m.p[SP.i], cpu = SP.host ? Object.fromEntries(['m', 'n', 'o', 'p'].map((c, i) => [c, i]).filter(([, i]) => SP.who[i]?.cpu).map(([c, i]) => ['x' + c, k === 1 ? put(m.p[i].x, m.p[i].z, s) : put(m.p[i].x, m.p[i].y, s)])) : {};
  if (k === 1) {
    const b = m.ball; Object.assign(o, { xa: put(me1.x, me1.z, s), xb: Math.round((me1.f + 3.15) * 100) + 1000 * (m.seq % 8) + 10000 * +(me1.slide > 0), xc: SP.act, xd: SP.arg }, cpu);
    if (SP.host) Object.assign(o, { xe: SOCCERST.indexOf(m.st) + 10 * BALLST.indexOf(b.st) + 100 * (b.by + 1) + 1000 * +m.gold + 10000 * (m.win + 1) + 100000 * (m.seq % 100), xf: m.score[0] + 100 * m.score[1], xg: Math.ceil(m.t), xh: put(b.x, b.z, s), xi: b.st === 'free' ? put(b.vx, b.vz) : put(0, 0), xj: b.st === 'free' ? put(b.h, b.vh, 2) : put(0, 0), xq: put(m.k[0].z, m.k[1].z, 4) }); return o;
  }
  const b = m.ball; Object.assign(o, { xa: put(me1.x, me1.y, s) }, cpu); if (b && b.mine) Object.assign(o, { xh: put(b.x, b.y, s), xi: put(b.vx, b.vy, 20), xj: put(b.h, b.vh, 40), xk: Math.round(b.net * 1000), xl: b.seq * 100 + b.by * 10 + b.kind });
  if (SP.host) Object.assign(o, { xe: PICKLEST.indexOf(m.st) + 10 * m.server + 100 * m.why + 1000 * (m.to + 1) + 10000 * (m.win + 1) + 100000 * (m.no % 100), xf: m.score[0] + 100 * m.score[1] }); return o;
}
// ---------- what the buttons do ----------
const stick = () => { let x = joy.x, y = joy.y; if (!x && !y) { x = keys.has('r') - keys.has('l'); y = keys.has('d') - keys.has('u'); if (x && y) { x *= .71; y *= .71 } } return panelKind ? { x: 0, y: 0 } : { x, y } };
const sportDo = (type, a = 0, b = 0) => { SP.act = (Math.floor(SP.act / 8) + 1) % 1e7 * 8 + type; SP.arg = Fields.put(a, b, 1000); SP.own = T + .4 };
function sportPress() {
  const m = SP.m, i = SP.i; if (!m || m.over) return;
  if (SP.k === 0) { if (m.st === 'pitch' && m.swing == null) { m.swing = m.t; tone(300, .12, .05, 'sine', 0, 140) } return }
  const p = m.p[i]; if (SP.k === 1) { if (Soccer.has(m, i)) { if (m.st === 'play') p.pow = 0 } else if (m.st === 'play') { if (!Soccer.steal(m, i, SP.host ? .74 : 0) && p.slide < .3) return; if (!SP.host) sportDo(3) } return }
  if (m.st === 'serve') { if (m.server === i && !m.wait) p.pow = 0 } else p.want = { k: 1, t: T };
}
function sportRelease() {
  const m = SP.m, i = SP.i, p = m?.p?.[i]; if (!p || p.pow == null) return; const j = stick(), pow = Math.min(1, p.pow); p.pow = null; if (m.over || pow < .03) return;
  if (SP.k === 1) { if (Soccer.shoot(m, i, pow, -j.y) && !SP.host) sportDo(1, pow, -j.y) } else if (Pickle.serve(m, i, pow, j.x)) m.ball.mine = true;
}
function sportTwo() {
  const m = SP.m, i = SP.i; if (!m || m.over) return; if (SP.k === 0) { m.power = !m.power; return tone(m.power ? 700 : 480) }
  if (SP.k === 1) { if (Soccer.has(m, i)) { if (Soccer.pass(m, i) && !SP.host) sportDo(2) } else if (m.ball.st === 'held' && m.ball.by === Soccer.mate(i)) { if (SP.host) m.ask = Soccer.mate(i); else sportDo(4); tone(780, .08); SP.called = T + 1 } return } if (m.st === 'rally') m.p[i].want = { k: 2, t: T };
}
function sportThree() { const m = SP.m; if (SP.k === 2) { if (m && !m.over && m.st === 'rally') m.p[SP.i].want = { k: 3, t: T } } else HC.tb = true }
// ---------- one step of each game ----------
function sportStep(dt) {
  const m = SP.m; if (!m) return; const live = sportLive(); if (panelKind && !live && !m.over) return; const os = playing();
  for (const [i, w] of SP.who.entries()) {
    if (!w || w.cpu || !w.id) continue; const o = os.find(o => o.id === w.id), q = o?.sp, there = o && o.scene === 'sport' && q.no === SP.no && (q.ph === 3 || q.ph === 4); w.o = there ? o : null; if (!SP.host && SP.k) continue; if (!there || q.beat === w.beat) w.lost += dt; else { w.lost = 0; w.beat = q.beat }
    if (!m.over && w.lost > (there ? 7 : 2.5) && !(SP.k === 0 && w.n >= Derby.PITCHES)) { SP.stale.set(w.j, w.beat); SP.line[i] = 0; sportLine(SP.line); break }
  }
  if (SP.boss && SP.k) { const o = os.find(o => o.id === SP.boss.id), q = o?.sp; SP.lost = !o || o.scene !== 'sport' || q.beat === SP.beat ? (SP.lost || 0) + dt : 0; SP.beat = q?.beat; const gone = !o || o.scene !== 'sport' || q.ph !== 3 || q.no !== SP.no; if (!m.over && (SP.lost > 9 || gone && (SP.gone = (SP.gone || 0) + dt) > 1.5)) return leaveSport(`${SP.boss.name} left, so the game is over.`); if (!gone) { SP.gone = 0; if (!m.over && !q.line.includes(joined)) return leaveSport('You dropped out of the game.'); if (q.line.join() !== SP.line.join() || SP.who.some(w => w && !w.cpu && !w.id)) sportLine(q.line); SP.from = q } else SP.from = null }
  [derbyStep, soccerStep, pickleStep][SP.k](m, dt); if (SP.m !== m) return; for (const e of m.ev.splice(0)) sportEvent(m, e);
  if (m.over && !SP.end) { SP.end = T + (SP.k === 0 ? 1.2 : 2.6); setTimeout(() => { if (SP.m === m) tune(sportWon(m) ? [523, 659, 784, 1047, 1319] : [392, 349, 330, 262]) }, 500) } if (m.over && T > SP.end) sportOver();
}
const sportWon = m => SP.k === 0 ? m.win === SP.i : m.win === SP.i % 2;
function derbyScore(i) { const m = SP.m, w = SP.who[i]; if (i === SP.i) return { s: m.s, d: m.d, n: m.i }; if (w?.cpu || !w) return { ...Derby.tally(SP.no, i, m.i, SP.lv), n: m.i }; if (w.o) { w.n = w.o.sp.clock; w.s = w.o.sp.score % 100; w.d = Math.floor(w.o.sp.score / 100) } return { s: w.s || 0, d: w.d || 0, n: w.n || 0 } }
function derbyStep(m, dt) {
  const D = Derby, j = stick(), b = m.bat; if (m.st !== 'done') { const v = Math.hypot(j.x, j.y); SP.run = v ? Math.min(1, (SP.run || .35) + dt * 2.4) : 0; b.x = clamp(b.x + j.x * 5.6 * SP.run * dt, -2.6, 2.6); b.h = clamp(b.h - j.y * 5.6 * SP.run * dt, .7, 4.9) } m.t += dt;
  if (m.st === 'wind') { if (m.t > D.WINDUP) { m.st = 'pitch'; m.t = 0; m.swing = null; m.done = false; tone(240, .08, .04, 'triangle') } }
  else if (m.st === 'pitch') {
    if (m.swing != null && !m.done && m.t >= m.swing + D.SWING) { m.done = true; const hit = D.hit(m.p, m.swing + D.SWING - m.p.t, b, m.power); if (hit) { const w = D.fly(hit, m.p.h); m.hit = { ...hit, ...w }; m.st = 'fly'; m.t = 0; m.from = D.at(m.p, Math.min(1, (m.swing + D.SWING) / m.p.t)); tone(hit.q > .75 ? 1250 : 900, .09, .13, 'square', 0, 500); tone(180, .08, .1, 'triangle'); App.buzz(hit.q > .75 ? [30, 20, 40] : 20); return } m.late = m.swing + D.SWING > m.p.t; tone(150, .16, .05, 'sine', 0, 90) }
    if (m.t > m.p.t * 1.16) { m.st = 'rest'; m.t = 0; sportSay(m.swing == null ? 'No swing' : m.late ? 'Late!' : Math.hypot(m.p.x - b.x, m.p.h - b.h) > 1 ? 'Missed!' : 'Early!', '#cfe0fb', 1); m.i++; m.log.push(0) }
  } else if (m.st === 'fly') {
    const n = m.hit.way.length, u = m.t * 1.35 / D.STEP; if (m.hit.out && !m.told && u > n * .62) { m.told = true; tune([659, 784, 988, 1319], .07) }
    if (u >= n - 1) { const h = m.hit, i = m.i; m.st = 'rest'; m.t = 0; m.told = false; if (h.out) { m.s += D.worth(i); m.d += h.dist; m.far = Math.max(m.far, h.dist); m.boom = T; sportSay(m.p.gold ? 'Golden home run!' : h.dist > 440 ? 'Way out of here!' : 'Home run!', '#ffd23e', 1.7, `${h.dist} ft${m.p.gold ? ', counts double' : ''}`); App.buzz([40, 40, 80]) } else sportSay(h.foul ? 'Foul ball' : h.wall ? 'Off the wall!' : `${h.dist} ft`, h.foul ? '#ffa24d' : '#cfe0fb', 1.2, h.foul ? h.side < 0 ? 'A little early' : 'A little late' : ''); m.log.push(h.out ? D.worth(i) : 0); m.i++ }
  } else if (m.st === 'rest' && m.t > (m.log.at(-1) ? 1.7 : D.REST)) { m.hit = null; if (m.i >= D.PITCHES) { m.st = 'done'; m.t = 0 } else { m.p = D.pitch(SP.no, m.i); m.st = 'wind'; m.t = 0; if (m.p.gold) sportSay('Gold ball!', '#ffd23e', 1.2, 'It counts double') } }
  if (m.st === 'done' && !m.over) { const l = Array.from({ length: SP.n }, (_, i) => derbyScore(i)); if (l.every(q => q.n >= D.PITCHES)) { m.over = true; m.win = D.best(l); m.final = l } }
}
// where another player is, from what their phone last said
function sportFar(p, w, y, dt, v = 12) { const q = w.o?.sp; if (!q) { p.vx = p['v' + y] = 0; p.mv = false; return null } const X = p.x, Y = p[y], k = Math.min(1, dt * v); p.x += (q.at[0] - p.x) * k; p[y] += (q.at[1] - p[y]) * k; const a = Math.min(1, dt * 9); p.vx += ((p.x - X) / (dt || 1) - p.vx) * a; p['v' + y] += ((p[y] - Y) / (dt || 1) - p['v' + y]) * a; p.mv = Math.hypot(p.vx, p['v' + y]) > (y === 'z' ? 26 : 1.6); return q }
function soccerStep(m, dt) {
  const S = Soccer, i = SP.i, p = m.p[i], j = stick(), q = SP.from; if (p.pow != null) { if (!S.has(m, i) || m.st !== 'play') p.pow = null; else { p.pow += dt / S.FULL; if (p.pow > 1.06) sportRelease() } }
  S.move(m, i, { x: j.x, z: -j.y, run: HC.tb }, dt);
  m.p.forEach((o, n) => { const w = SP.who[n]; if (n === i || !w) return; if (w.cpu) { if (SP.host) S.move(m, n, S.think(m, n, dt), dt); else if (q) { const X = o.x, Z = o.z, k = Math.min(1, dt * 11); o.x += (q.cpu[n][0] - X) * k; o.z += (q.cpu[n][1] - Z) * k; o.vx = (o.x - X) / (dt || 1); o.vz = (o.z - Z) / (dt || 1); o.mv = Math.hypot(o.vx, o.vz) > 26; if (o.mv) o.f = Math.atan2(o.vz, o.vx) } return }
    if (w.o && w.o.sp.b % 10000 >= 1000 * (m.seq % 8) && Math.floor(w.o.sp.b / 1000) % 10 === m.seq % 8) { const g = sportFar(o, w, 'z', dt); if (g) { o.f = g.b % 1000 / 100 - 3.15; o.slide = g.b >= 10000 ? .1 : 0 } } for (const c of ['cool', 'stun', 'kick']) o[c] = Math.max(0, o[c] - dt);
    if (SP.host && w.o) { const g = w.o.sp; if (w.act == null) w.act = g.act; if (g.act !== w.act) { w.act = g.act; const [a, b] = g.arg, t = g.act % 8; if (t === 1) S.shoot(m, n, a, b); else if (t === 2) S.pass(m, n); else if (t === 3) { o.cool = 0; S.steal(m, n, .74); o.slide = 0 } else if (t === 4) m.ask = S.mate(n) } } });
  if (SP.host) return S.world(m, dt); const b = m.ball; if (b.st === 'free') S.roll(m, dt); else if (b.st === 'held') S.carry(m, dt); else { const k = m.k[b.by]; b.x = k.x + S.dir(b.by) * 14; b.z = k.z; b.h = 34 }
  for (const c of m.k) c.dive = Math.max(0, (c.dive || 0) - dt); if (m.wait > 0) m.wait -= dt; if (!q) return; const e = q.st, st = SOCCERST[e % 10] || 'play', bs = BALLST[Math.floor(e / 10) % 10] || 'free', by = clamp(Math.floor(e / 100) % 10 - 1, -1, bs === 'keep' ? 1 : 3), seq = Math.floor(e / 100000) % 100;
  if (seq !== m.seq % 100) { S.place(m, 0); m.seq = seq; m.ev.length = 0 } m.score = [q.score % 100, Math.floor(q.score / 100) % 100]; if (st === 'goal' && m.st !== 'goal') m.ev.push(m.score.join() === SP.seen.s ? { n: 'end' } : { n: 'goal', i: m.score[0] > +(SP.seen.s || '0').split(',')[0] ? 0 : 1 }); SP.seen.s = m.score.join(); m.st = st; m.t = q.clock; if (Math.floor(e / 1000) % 10 && !m.gold) { m.gold = true; m.ev.push({ n: 'gold' }) }
  m.k.forEach((c, n) => { const z = q.keep[n]; if (Math.abs(z - c.z) > 20) c.dive = .3; c.z += (z - c.z) * Math.min(1, dt * 12) }); const win = Math.floor(e / 10000) % 10 - 1; if (win >= 0 && st === 'goal') { m.win = win; m.over = true }
  const key = [bs, by, ...q.ball, ...q.go].join(); if (T < SP.own || key === SP.seen.b) return; SP.seen.b = key; const was = b.st === 'held' ? b.by : -1; if (was === i && !(bs === 'held' && by === i) && st === 'play') p.stun = .45; if (bs !== b.st || by !== b.by) m.ev.push({ n: bs === 'free' ? 'kick' : bs === 'keep' ? 'save' : 'take', i: by }); b.st = bs; b.by = by;
  if (bs === 'free') { const d = Math.hypot(q.ball[0] - b.x, q.ball[1] - b.z), k = d > 90 || was >= 0 ? 1 : .5; b.x += (q.ball[0] - b.x) * k; b.z += (q.ball[1] - b.z) * k; b.vx = q.go[0]; b.vz = q.go[1]; b.h = q.up[0]; b.vh = q.up[1] } else if (bs === 'held' && by < 0) b.st = 'free';
}
function pickleStep(m, dt) {
  const K = Pickle, i = SP.i, p = m.p[i], e = K.end(i % 2), j = stick(), q = SP.from; if (p.pow != null) { if (m.st !== 'serve') p.pow = null; else { p.pow += dt / K.FULL; if (p.pow > 1.05) sportRelease() } }
  K.move(m, i, { x: -e * j.x, y: e * j.y }, dt);
  if (p.want && m.st === 'rally') { const r = K.reach(m, i); if (r === 1) { K.swing(m, i, p.want.k, { x: j.x, y: -j.y }); m.ball.mine = true } else if (T - p.want.t > K.HOLD) { p.want = null; p.swing = Math.max(p.swing, .2); if (r < 0) sportSay(r === -1 ? 'Let it bounce first' : 'Let it bounce in the kitchen', '#cfe0fb', 1) } } else if (m.st !== 'rally') p.want = null;
  if (m.st === 'serve' && m.server === i && m.clock > K.CLOCK && p.pow == null && !panelKind) { K.serve(m, i, .5); m.ball.mine = true }
  m.p.forEach((o, n) => { const w = SP.who[n]; if (n === i || !w) return; if (w.cpu) { if (SP.host) { const was = m.ball; K.move(m, n, K.think(m, n, dt), dt); if (m.ball !== was && m.ball) m.ball.mine = true } else if (q && m.st !== 'serve') { const X = o.x, Y = o.y, k = Math.min(1, dt * 11); o.x += (q.cpu[n][0] - X) * k; o.y += (q.cpu[n][1] - Y) * k; o.vx = (o.x - X) / (dt || 1); o.vy = (o.y - Y) / (dt || 1); o.mv = Math.hypot(o.vx, o.vy) > 1.6; o.swing = Math.max(0, o.swing - dt) } } else { o.swing = Math.max(0, o.swing - dt); if (m.st !== 'serve') sportFar(o, w, 'y', dt); else o.mv = false }
    const g = w.o?.sp; if (g && !w.cpu) pickleShot(m, g, n) });
  const slow = SP.host ? s => m.p.some((o, n) => n % 2 === s && o.far) ? .75 : 0 : null; K.world(m, dt, SP.host, slow || undefined);
  if (SP.host) { if (m.st === 'serve' && SP.who[m.server] && !SP.who[m.server].cpu && m.clock > K.CLOCK + 5) { K.serve(m, m.server, .5); m.ball.mine = true } if (m.st === 'point' && m.wait <= 0 && !m.over) K.next(m); return } if (!q) return;
  pickleShot(m, q, -1); const s = q.st, st = PICKLEST[s % 10], server = Math.floor(s / 10) % 10 % m.n, no = Math.floor(s / 100000) % 100, win = Math.floor(s / 10000) % 10 - 1; if (no !== m.no % 100) { m.score = [q.score % 100, Math.floor(q.score / 100) % 100]; m.server = server; m.no = no - 1; K.line(m); m.ev.length = 0; return }
  if (st === 'point' && m.st !== 'point') { m.score = [q.score % 100, Math.floor(q.score / 100) % 100]; m.st = 'point'; m.wait = 9; m.why = Math.floor(s / 100) % 10; m.to = clamp(Math.floor(s / 1000) % 10 - 1, 0, 1); m.ev.push({ n: 'point', i: m.to }) } if (win >= 0 && st === 'point') { m.win = win; m.over = true }
}
// a shot from another phone. by: only shots by this player count, or -1 for the ones the host's phone made
function pickleShot(m, g, by) { const seq = Math.floor(g.seq / 100), who = Math.floor(g.seq / 10) % 10, kind = Math.min(4, g.seq % 10); if (!g.seq || seq <= m.seq || who >= m.n || by >= 0 && who !== by && !(SP.who[who]?.cpu) || m.st === 'point') return; if (kind === 0 && m.st !== 'serve') return; Pickle.take(m, { x: g.ball[0], y: g.ball[1], h: g.up[0], vx: g.go[0], vy: g.go[1], vh: g.up[1], net: g.net, t: 0, by: who, kind, seq }) }
function sportEvent(m, { n, i }) {
  if (SP.k === 1) {
    if (n === 'shoot') { tone(150, .1, .13, 'triangle', 0, 70); App.buzz(i === SP.i ? 25 : 0) } else if (n === 'pass' || n === 'kick' || n === 'throw') tone(190, .08, .08, 'triangle', 0, 110); else if (n === 'board') tone(120, .06, .05, 'square', 0, 80); else if (n === 'post') { tone(880, .25, .08, 'triangle'); sportSay('Off the post!', '#ffa24d', 1) }
    else if (n === 'steal') { tone(300, .1, .07, 'square', 0, 180); if (i === SP.i) sportSay('Got it!', '#9be86a', .8) } else if (n === 'save') { tone(240, .12, .08); if (T - (SP.saved || 0) > 2) { SP.saved = T; sportSay('Saved!', '#cfe0fb', .9) } } else if (n === 'slide') tone(100, .12, .04, 'sawtooth', 0, 60); else if (n === 'gold') { sportSay('Next goal wins!', '#ffd23e', 2); tune([659, 659, 880]) }
    else if (n === 'goal') { const us = i === SP.i % 2; tune(us ? [523, 659, 784, 1047] : [392, 330, 262], .1); App.buzz(us ? [40, 40, 80] : 40); sportSay('Goal!', us ? '#9be86a' : '#ff9a94', 2.2, us ? m.by === SP.i ? 'You scored!' : `${m.by >= 0 && SP.host ? sName(m.by) + ' scored' : 'Your team scored'}` : 'Their team scored'); m.boom = us ? T : 0 } else if (n === 'end') sportSay('Time!', '#ffd23e', 2); return;
  }
  if (SP.k === 2) {
    if (Pickle.SHOTS.includes(n)) { tone(n === 'smash' ? 620 : n === 'dink' ? 420 : 520, .05, n === 'dink' ? .06 : .11, 'square', 0, 260); if (i === SP.i) App.buzz(15); if (n === 'smash') sportSay('Smash!', '#ffd23e', .7) } else if (n === 'bounce') tone(210, .05, .06, 'triangle', 0, 130); else if (n === 'net') tone(110, .12, .07, 'sawtooth', 0, 70);
    else if (n === 'point') { const us = i === SP.i % 2, a = m.score[SP.i % 2], b = m.score[1 - SP.i % 2]; tune(us ? [659, 880] : [330, 262], .09); sportSay(Pickle.WHY[m.why] || 'Point!', us ? '#9be86a' : '#ff9a94', 1.8, (us ? SP.n > 2 ? 'Point for your team' : 'Your point' : SP.n > 2 ? 'Point for their team' : `${sName(1 - SP.i % 2)} gets the point`) + (!m.over && Math.max(a, b) >= Pickle.TO - 1 && a !== b ? '. Game point!' : '')) }
  }
}
function sportOver() {
  const m = SP.m, k = SP.k, i = SP.i, won = sportWon(m), host = SP.host, boss = SP.boss, n = SP.n, level = SP.lv, alone = !sportLive(), G = sportGame(), names = Array.from({ length: n }, (_, j) => j === i ? P.name : sName(j)), us = i % 2, paid = payFor(G.id, Earn[G.id](won, !alone, level, k === 0 ? m.s > 0 || won : k === 1 ? true : true), { play: G.id, won }); let best = '';
  onBoard(b => { const now = Date.now(); let got; if (k === 0) { const r = Board.most(b, 'xhb', m.s, now); got = r.got; if (m.s > r.was && m.s) best = `Your best derby yet: ${m.s} home run${m.s === 1 ? '' : 's'}!` } else if (won) got = Board.most(b, k === 1 ? 'xsw' : 'xpw', (b.x[k === 1 ? 'xsw' : 'xpw']?.v || 0) + 1, now).got; saveBoard(); for (const q of got || []) toast('Achievement: ' + q.n + '!', 5000) });
  const row = (name, s, mine, at) => el('div', { cls: 'rank' + (mine ? ' me' : '') }, el('span', { cls: 'n n' + at }, at), el('span', { cls: 'who' }, name), el('span', { cls: 'money' }, s)), list = k === 0 ? m.final.map((q, j) => ({ ...q, j })).sort((a, b) => (b.j === m.win) - (a.j === m.win) || b.s - a.s || b.d - a.d).map((q, r) => row(names[q.j], `${q.s} home run${q.s === 1 ? '' : 's'}, ${q.d} ft`, q.j === i, r + 1)) : [m.win, 1 - m.win].map((s, r) => row(names.filter((_, j) => j % 2 === s).join(' and '), m.score[s], s === us, r + 1));
  clearSport(); SP.k = k; SP.idle = null;
  show('sport', el('div', { cls: 'win' }, el('h2', {}, won ? 'You win!' : k === 0 ? names[m.win] + ' wins' : n > 2 ? 'Their team wins' : names[1 - us] + ' wins'), el('p', {}, G.n + (k === 0 && m.far ? `. Your longest home run went ${m.far} ft.` : '')), paidLine(paid), best && el('p', { cls: 'goals' }, best), el('div', { cls: 'items' }, ...list),
    el('div', { cls: 'rowb' }, el('button', { on: () => { if (host) return openSport(k, n); const o = playing().find(o => o.id === boss.id); o && o.scene === 'sport' ? joinSport(o, true) : (toast(`${boss.name} left ${G.back}.`), sportMenu()) } }, 'Play again'), alone && won && level < 2 && el('button', { cls: 'alt', on: () => { SP.level[k] = level + 1; openSport(k, n) } }, `Try ${[Derby, Soccer, Pickle][k].LEVELS[level + 1].n}`), el('button', { cls: 'alt', on: () => leaveSport() }, 'Back to the park'))));
}
// ---------- the score and the buttons ----------
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function sportScore() {
  const m = SP.m, k = SP.k, us = SP.i % 2; if (!m) { $('score').hidden = $('many').hidden = true; return }
  if (k === 0) {
    $('score').hidden = true; const box = $('many'); box.hidden = false; if (box.children.length !== SP.n + 1) box.replaceChildren(...Array.from({ length: SP.n }, () => el('div', {}, el('span'), el('b'))), el('p')); for (let i = 0; i < SP.n; i++) { const d = box.children[i], q = derbyScore(i); setText(d.children[0], sName(i)); delete d.children[1].dataset.n; setText(d.children[1], q.s + ''); d.className = i === SP.i ? 'on' : '' }
    box.classList.remove('late'); const wait = m.st === 'done' && !m.over && SP.who.find((w, i) => w && !w.cpu && derbyScore(i).n < Derby.PITCHES); setText(box.lastChild, m.over ? sName(m.win) + (m.win === SP.i ? ' win!' : ' wins!') : wait ? `Waiting for ${wait.name}` : `Pitch ${Math.min(Derby.PITCHES, m.i + (m.st === 'rest' ? 0 : 1))} of ${Derby.PITCHES}`); return;
  }
  $('many').hidden = true; $('score').hidden = false; const duo = SP.n > 2, late = k === 1 && !m.over && (m.gold || m.t < 15); $('score').className = 'vs' + (late ? ' late' : ''); setText($('sA'), duo ? 'Your team' : 'You'); setText($('nA'), m.score[us] + ''); setText($('sB'), duo ? 'Their team' : sName(1 - us)); setText($('nB'), m.score[1 - us] + '');
  setText($('sGame'), k === 1 ? m.gold ? 'Next goal wins' : `First to ${Soccer.TO}` : `First to ${Pickle.TO}`); setText($('sClock'), k === 1 ? m.gold ? '' : mmss(Math.ceil(m.t)) : m.st === 'serve' ? m.server === SP.i ? `Serve ${Math.max(0, Math.ceil(Pickle.CLOCK - m.clock))}` : m.server % 2 === us ? 'Your serve' : 'Their serve' : 'Win by 2');
}
function sportPrompt() {
  sportScore(); const on = !panelKind && !!SP.m, m = SP.m, k = SP.k, i = SP.i; padShow(on); $('bBox').hidden = true; $('bBack').hidden = !on; setText($('bBack'), 'Leave'); setText($('hint'), ''); if (!on) return; const p = m.p?.[i];
  if (k === 0) { $('b3').hidden = true; $('joy').className = m.st === 'done' ? 'dim' : ''; padSet('b1', 'Swing', 0, 'bat', m.st === 'pitch' && m.swing == null ? 'go' : 'dim'); padSet('b2', 'Power', 0, 'fast', m.power ? 'on' : '') }
  else if (k === 1) { const has = Soccer.has(m, i), pal = m.ball.st === 'held' && m.ball.by === Soccer.mate(i); padSet('b1', has ? p.pow != null ? 'Let go' : 'Shoot' : 'Slide', has ? 6 : 1, has ? 'soccer' : 'low', m.st !== 'play' || !has && (p.cool > 0 || pal) ? 'dim' : p.pow != null ? 'go' : ''); padSet('b2', has ? 'Pass' : 'Call', 1, 'hand', has || pal ? '' : 'dim'); padSet('b3', 'Sprint', 5, 'fast', p.turbo ? 'on' : p.gas < .2 ? 'dim' : '') }
  else { const sv = m.st === 'serve', my = sv && m.server === i, r = m.st === 'rally' ? Pickle.reach(m, i, 1.5) : 0, c = sv ? 'dim' : ''; padSet('b1', my ? p.pow != null ? 'Let go' : 'Serve' : 'Hit', 0, 'paddle', my ? p.pow != null ? 'go' : '' : r === 1 ? 'go' : c); padSet('b2', 'Dink', 1, 'low', c); padSet('b3', 'Lob', 0, 'up', c) }
}
// ---------- how they look ----------
// the ground is worked out once for each size of screen. Behind it are golf's sky, hills and trees, in the season's colors
function sportGround(key, make) { const k = key + Season.id; if (SP.bg?.k !== k) SP.bg = { k, c: make(Season.id === 'winter') }; return SP.bg.c }
const sportPic = n => Season.paint(n, IMG[n]);
function sportSky(hz, x = 0) { const m = sportPic('sky-home'), k = Math.max(1, VW / 1130, VH > VW ? 1.15 : 1), w = m.width * k, h = m.height * k; g.fillStyle = '#0f49b0'; g.fillRect(0, 0, VW, hz + 2); g.drawImage(m, Math.round((VW - w) / 2 - x), Math.round(hz - h + 3), Math.round(w), Math.round(h)) }
const TREES = ['round', 'large', 'orange', 'round', 'yellow', 'fir', 'round', 'red', 'large', 'fir'].filter(n => n !== 'red');
function sportTree(n, x, y, h) { const [sx, sy, w, H] = GOLFART[TREES[n % TREES.length]], k = h / H; if (x < -w * k || x > VW + w * k) return; g.imageSmoothingEnabled = true; g.drawImage(sportPic('golfart'), sx, sy, w, H, Math.round(x - w * k / 2), Math.round(y - H * k), Math.round(w * k), Math.round(H * k)); g.imageSmoothingEnabled = false }
const sportShade = (x, y, w) => { g.fillStyle = '#14122455'; g.beginPath(); g.ellipse(x, y, w, w * .28, 0, 0, 7); g.fill() }, sportRing = (x, y, w, c) => { for (const [q, l] of [['#141224', 5], [c, 2.6]]) { g.strokeStyle = q; g.lineWidth = l; g.beginPath(); g.ellipse(x, y, w, w * .34, 0, 0, 7); g.stroke() } };
const sportWho = i => i === SP.i ? { av: P.av, name: P.name, look: lookNo(), id: pid } : SP.who[i] || { av: CPUS.filter(a => a !== P.av)[i % 4], name: '' };
const sportName = (i, x, y) => { const w = sportWho(i); if (!w.name || !SP.m) return; text(i === SP.i ? 'You' : w.name, x, y, 14, i === SP.i ? '#fff3d6' : sColor(i)); if (w.id) bubble(w.id, x, y - 100) };
const sportFoot = () => { const k = VH / innerHeight, tall = innerHeight > innerWidth; return { k, tall, foot: tall ? (padRoom() + 8 + App.safe.bottom) * k : 26 + App.safe.bottom * k, top: (tall ? 104 : 14) * k + App.safe.top * k } };
function sportFx(m) { if (m.boom && T - m.boom < 1.8) { const t = T - m.boom; for (let i = 0; i < 46; i++) { const a = i * 2.4, v = 160 + i * 37 % 190, x = VW / 2 + Math.cos(a) * v * t, y = VH * .36 + Math.sin(a) * v * t * .6 + 210 * t * t; g.globalAlpha = clamp(1.8 - t, 0, 1); g.fillStyle = ['#ffd23e', '#ff7a75', '#6fb8ff', '#7be065', '#ffffff'][i % 5]; g.fillRect(x, y, 7, 5 + i % 3 * 2) } g.globalAlpha = 1 } if (SP.say && T < SP.say.t) { const y = VH * (VH > VW ? .3 : .27); text(SP.say.s, VW / 2, y, 38, SP.say.c); if (SP.say.sub) text(SP.say.sub, VW / 2, y + 28, 19) } }
function sportDial(x, y, lo, hi, p) { const r = 34; x = clamp(x, r + 20, VW - r - 20); Golf.dialAt(g, x, y, r, lo, hi, .07, Math.max(.001, Math.min(1, p))) }
function drawSport(dt) {
  sportStep(dt); if (scene !== 'sport') return; const m = SP.m || (SP.idle ??= newSport(SP.k, SP.size[SP.k], 0, 1)), v = sportFoot(); [drawDerby, drawSoccer, drawPickle][SP.k](m, dt, v); drawWeather(0, 0); if (SP.m) sportFx(m);
}
let derbyPitcher = '';
function drawDerby(m, dt, { foot, tall }) {
  const D = Derby, B = Fields.Ball, v = B.view(VW, VH, foot + (tall ? 14 : 34)), at = (x, y, h) => B.see(v, x, y, h), playing1 = !!SP.m, tp = SP.m && m.st === 'fly' ? m.hit : null; sportSky(v.hz);
  for (let i = 0; i < 30; i++) { const a = -1.15 + i * .08, r = 430 + i * 53 % 50, [x, y, s] = at(Math.sin(a) * r, Math.cos(a) * r); sportTree(i * 7 % 10, x, y + 2, (46 + i * 31 % 22) * s) }
  const G = sportGround('d' + [VW | 0, VH | 0, v.hz], snow => B.ground(IMG['ground-home'], v, VW, VH, snow)); g.drawImage(G, 0, v.hz, G.width * 2, G.height * 2);
  // the fence, its yellow top, the foul poles and how far it is
  const F = []; for (let a = -Math.PI / 4; a <= Math.PI / 4 + .01; a += Math.PI / 48) { const r = D.fence(a), x = Math.sin(a) * r, y = Math.cos(a) * r; F.push([at(x, y, 0), at(x, y, D.WALL)]) }
  g.beginPath(); F.forEach(([a], i) => i ? g.lineTo(a[0], a[1] + 1) : g.moveTo(a[0], a[1] + 1)); [...F].reverse().forEach(([, b]) => g.lineTo(b[0], b[1])); g.closePath(); g.fillStyle = '#17513a'; g.fill(); g.strokeStyle = '#141224'; g.lineWidth = 2; g.stroke(); g.strokeStyle = '#ffd23e'; g.lineWidth = 3; g.beginPath(); F.forEach(([, b], i) => i ? g.lineTo(b[0], b[1]) : g.moveTo(b[0], b[1])); g.stroke();
  for (const s of [-1, 1]) { const r = D.fence(0.7854 * s), [x, y] = at(Math.sin(.7854 * s) * r, Math.cos(.7854) * r), [, Y] = at(Math.sin(.7854 * s) * r, Math.cos(.7854) * r, 42); g.fillStyle = '#141224'; g.fillRect(x - 3, Y - 1, 6, y - Y + 1); g.fillStyle = '#ffd23e'; g.fillRect(x - 1.5, Y, 3, y - Y) }
  for (const a of [-.62, -.2, .2, .62]) { const d = Math.round(D.fence(a)), [x, y, s] = at(Math.sin(a) * d, Math.cos(a) * d, 2.6); text(d + '', x, y, Math.max(9, 5.4 * s), '#ffffff') }
  shadeSky(); const w = m.st === 'wind' ? m.t / D.WINDUP : m.st === 'pitch' ? 1 + m.t * 3 : 0, used = [P.av, ...SP.who.map(w => w?.av)]; if (!derbyPitcher || used.includes(derbyPitcher)) derbyPitcher = cpus(used)[0] || 'cj';
  { const [x, y, s] = at(0, D.MOUND + 5, 0), k = s * 6 / 142; sportShade(x, y, s * 1.5); spr(g, derbyPitcher, !playing1 || w <= .25 ? 'front' : w < .7 ? 'cheer0' : w < 1.05 ? 'ready0' : w < 1.6 ? 'steal0' : 'front', x, y, { k }) }
  const sh = (x, y, h, r) => { const [a, b, s] = at(x, y, 0); sportShade(a, b, Math.max(2, r * s)) }, R = m.p.gold;
  const ball = () => { if (!playing1) return; if (tp) { const n = tp.way.length - 1, u = Math.min(n, m.t * 1.35 / D.STEP), i = u | 0, a = tp.way[i], b = tp.way[Math.min(n, i + 1)], p = [0, 1, 2].map(j => lerp(a[j], b[j], u - i)); sh(p[0], p[1], p[2], .5); g.lineCap = 'round'; for (let t = Math.max(0, i - 9); t < i; t++) { const [x, y] = at(...tp.way[t]), [X, Y] = at(...tp.way[t + 1]); g.globalAlpha = (t - i + 10) / 14; g.strokeStyle = R ? '#ffd23e' : '#ffffff'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke() } g.globalAlpha = 1; const [x, y, s] = at(...p); Fields.orb(g, x, y, Math.max(3.2, s * .3), 0, T * 14, R) } else if (m.st === 'pitch') { const q = D.at(m.p, m.t / m.p.t), [x, y, s] = at(q.x, q.y, q.h); sh(q.x, q.y, 0, .3); if (q.y > -9) Fields.orb(g, x, y, Math.max(3, s * .26), 0, T * 16, R) } };
  const far = tp && m.t > .06; if (far) ball();
  // the batter stands left of the plate, in the pose of a golf swing with a bat
  { const [x, y] = at(-3.1, -.2, 0), k = v.k, t = m.swing == null ? -1 : m.st === 'pitch' ? m.t - m.swing : m.st === 'fly' ? D.SWING + m.t : m.st === 'rest' ? D.SWING + m.t + .4 : -1, yay = m.st === 'rest' && m.log.at(-1) && playing1, n = t < 0 ? 3 : t < .045 ? 2 : t < .08 ? 4 : t < .15 ? 5 : t < .27 ? 6 : 7, load = m.st === 'pitch' || m.st === 'wind' ? Math.sin(T * 5) * .06 : 0; sportShade(x + 2, y, 34 * k);
    if (yay) spr(g, P.av, Math.floor(T * 5) % 2 ? 'cheer0' : 'cheer4', x, y - Math.abs(Math.sin(T * 7)) * 12 * k, { k, look: lookNo() }); else { const f = Wear.POSES['swing' + n], z = f.k * k, hx = x + (f.h[0] - 144) * z, hy = y + (f.h[1] - 200) * z, [ex, ey] = at(m.bat.x, 0, m.bat.h), d = t >= .07 && t < .16 ? [ex - hx, ey - hy] : [[-.35 + load, -1], [0, 0], [-.9, -.15], [-.35 + load, -1], [.75, .5], [1, .1], [.35, -.95], [-.75, -.6]][n], bat = () => Fields.bat(g, hx, hy, d[0], d[1], k); if (n === 3 || n === 7) bat(); if (t > .05 && t < .2) { g.save(); g.strokeStyle = '#ffffff88'; g.lineWidth = 9; g.beginPath(); g.ellipse(x + 26 * k, y - 78 * k, 84 * k, 34 * k, -.15, -.4, 2.4); g.stroke(); g.restore() } spr(g, P.av, 'swing' + n, x, y, { k, look: lookNo() }); if (n !== 3 && n !== 7) bat() } }
  if (!far) ball(); if (!playing1 || m.over || m.st === 'done') return;
  if (m.st === 'wind' || m.st === 'pitch') { const s = v.f / B.BACK, [x, y] = at(m.bat.x, 0, m.bat.h), r = (m.power ? D.POWER.bat : D.BAT) * s; for (const [c, l] of [['#141224', 6], [m.power ? '#ffb02e' : SPORTC[0], 3]]) { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); g.arc(x, y, r, 0, 7); g.moveTo(x - 6, y); g.lineTo(x + 6, y); g.moveTo(x, y - 6); g.lineTo(x, y + 6); g.stroke() }
    if (m.st === 'pitch') { const [X, Y] = at(m.p.x, 0, m.p.h), u = m.t / m.p.t, on = Math.abs(1 - u) * m.p.t < .07 && m.t + D.SWING > 0, q = Math.max(0, m.p.t - m.t - D.SWING) / m.p.t, hot = q * m.p.t < .06; for (const [c, l] of [['#141224', 6], [hot ? '#7be065' : R ? '#ffd23e' : '#ffffff', 3]]) { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); g.arc(X, Y, 9 + q * 62, 0, 7); g.stroke() } void on; g.fillStyle = '#141224'; g.fillRect(X - 5, Y - 5, 10, 10); g.fillStyle = R ? '#ffd23e' : '#ff7a75'; g.fillRect(X - 3, Y - 3, 6, 6) } }
  if (m.st === 'pitch' && m.t < .7 && m.p.kind) text(D.KINDS[m.p.kind], VW / 2, v.hz - 34, 18, '#ffd23e');
}
const viewOf = f => { const s = Math.sin(f); return s > .8 ? 4 : s > .3 ? 3 : s > -.3 ? 2 : s > -.8 ? 1 : 0 };
function drawSoccer(m, dt, { foot, tall, top }) {
  const S = Soccer, F = Fields.Pitch, b = m.ball, k = tall ? clamp((VH - foot - top - 60) / ((S.W + F.FAR + F.NEAR) * F.TILT), .9, 1.45) : clamp((VH - 118) / ((S.W + F.FAR + F.NEAR) * F.TILT), 1.1, 1.62), base = VH - foot - (tall ? 6 : 0), full = (S.L + F.EDGE) * k, G = sportGround('s', snow => F.ground(IMG['ground-home'], snow)), mine = m.p[SP.i] || m.p[0];
  const lead = clamp((SP.m ? b.x * .65 + mine.x * .35 : 0) * k, -full + VW / 2, full - VW / 2); SP.cam = SP.cam == null || !SP.m || Math.abs(SP.cam - lead) > 900 ? lead : lerp(SP.cam, lead, Math.min(1, dt * 4)); if (full * 2 < VW) SP.cam = 0; const X = x => VW / 2 + x * k - SP.cam, Y = (z, h = 0) => base - (z + F.NEAR) * F.TILT * k - h * k, topY = Y(S.W + F.FAR);
  sportSky(topY - 10, SP.cam * .12); for (let i = 0; i < 26; i++) sportTree(i * 7 % 10, X(-S.L - 130 + i * 48) + SP.cam * .25, topY + 4, (78 + i * 31 % 40) * k); g.drawImage(G, Math.round(X(-S.L - F.EDGE)), Math.round(topY), Math.round(G.width * k), Math.round(G.height * k)); g.fillStyle = Season.id === 'winter' ? '#dfe9f5' : '#2c6a1c'; if (base < VH) g.fillRect(0, base - 1, VW, VH - base + 1);
  const boards = (z, h) => { const x0 = X(-S.L), x1 = X(S.L), y = Y(z); g.fillStyle = '#141224'; g.fillRect(x0 - 3, y - h * k - 3, x1 - x0 + 6, h * k + 5); g.fillStyle = '#e8ecf4'; g.fillRect(x0, y - h * k, x1 - x0, h * k); for (let i = 0; i < 20; i++) { g.fillStyle = i % 2 ? '#dd1322' : '#2f6fd0'; g.fillRect(x0 + (x1 - x0) * i / 20, y - h * k, (x1 - x0) / 20 + 1, 5 * k) } g.fillStyle = '#b9c3d6'; g.fillRect(x0, y - 3 * k, x1 - x0, 3 * k) };
  boards(S.W + 5, 17); const ends = s => { for (const [a, c] of [[0, S.MID - S.GOAL], [S.MID + S.GOAL, S.W]]) { const x = X(s * (S.L + 4)), y0 = Y(c), y1 = Y(a); g.fillStyle = '#141224'; g.fillRect(x - 4, y0 - 17 * k - 3, 8, y1 - y0 + 17 * k + 4); g.fillStyle = '#e8ecf4'; g.fillRect(x - 2, y0 - 17 * k, 4, y1 - y0 + 17 * k) } }; ends(-1); ends(1);
  const goal = s => { const x = X(s * S.L), B = X(s * (S.L + S.DEEP)), zs = [S.MID + S.GOAL, S.MID - S.GOAL], H = S.HIGH; g.strokeStyle = '#ffffff88'; g.lineWidth = 1.4; g.beginPath(); for (let i = 0; i <= 8; i++) { const z = lerp(zs[0], zs[1], i / 8); g.moveTo(x, Y(z, H)); g.lineTo(B, Y(z, H * .55)); g.lineTo(B, Y(z)) } for (let i = 1; i < 5; i++) { const h = H * .55 * i / 5; g.moveTo(B, Y(zs[0], h)); g.lineTo(B, Y(zs[1], h)); const u = i / 5, a = lerp(x, B, u); g.moveTo(a, Y(zs[0], H * (1 - .45 * u))); g.lineTo(a, Y(zs[1], H * (1 - .45 * u))); g.moveTo(a, Y(zs[0], H * (1 - .45 * u))); g.lineTo(a, Y(zs[0])) } g.stroke(); return { x, zs, H } };
  const posts = (q, near) => { const line = (a, b, c, d) => { for (const [col, w] of [['#141224', 8], ['#ffffff', 4.6]]) { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke() } }; if (!near) line(q.x, Y(q.zs[0]), q.x, Y(q.zs[0], q.H)); else { line(q.x, Y(q.zs[0], q.H), q.x, Y(q.zs[1], q.H)); line(q.x, Y(q.zs[1]), q.x, Y(q.zs[1], q.H)) } }; const gl = [goal(-1), goal(1)]; for (const q of gl) posts(q, false); shadeSky();
  const list = [{ z: b.z + (b.st === 'held' && Math.sin(m.p[b.by].f) > .2 ? 4 : -4), ball: 1 }, ...m.p.map((p, i) => ({ z: p.z, p, i })), ...m.k.map((q, n) => ({ z: q.z, q, n })), { z: S.MID - S.GOAL, posts: 1 }].sort((a, c) => c.z - a.z), R = .43 * k;
  for (const o of list) {
    if (o.posts) { for (const q of gl) posts(q, true); continue }
    if (o.ball) { const x = X(b.x), y = Y(b.z); sportShade(x, y, 8 * k); Fields.orb(g, x, y - (6 + b.h) * k, 6.4 * k, 1, b.spin); continue }
    if (o.q) { const q = o.q, x = X(q.x), y = Y(q.z), flip = o.n === 1, hold = b.st === 'keep' && b.by === o.n; sportShade(x, y, 17 * k); spr(g, ['cole', 'cj', 'kyle', 'kyla'].filter(a => a !== P.av && !SP.who.some(w => w?.av === a))[o.n] || 'cj', q.dive > 0 ? 'block0' : hold ? 'stand' : 'ready2', x, y + (q.dive > 0 ? (q.way || 0) * -7 * k : 0), { k: R, flip }); text('Keeper', x, y + 15, 12, SPORTC[o.n]); continue }
    const { p, i } = o, w = sportWho(i), x = X(p.x), y = Y(p.z), n = viewOf(p.f), flip = Math.cos(p.f) < 0, step = p.mv ? Math.floor((p.step = (p.step || 0) + Math.hypot(p.vx, p.vz) * dt * .042) % 4) : 0, us = SP.m && i % 2 === SP.i % 2, yay = m.st === 'goal' && SP.m && m.wait < 2.4 && (m.over ? m.win : 1 - m.off) === i % 2; sportShade(x, y, 17 * k); sportRing(x, y, 19 * k, sColor(i));
    spr(g, w.av, yay ? Math.floor(T * 5 + i) % 2 ? 'cheer0' : 'cheer4' : p.slide > 0 ? 'steal2' : p.kick > .1 ? n < 4 && n ? `run${n}2` : `run${n}0` : p.stun > 0 ? 'steal0' : p.mv ? `run${n}${step}` : n === 4 ? 'back' : `ready${n}`, x, y - (yay ? Math.abs(Math.sin(T * 7 + i)) * 9 : 0), { k: R, look: w.look, flip: flip && n !== 0 && n !== 4 || flip && p.slide > 0 }); void us; sportName(i, x, y + 17);
    if (i === SP.i && SP.m) { const Z = y - 78 * k - Math.abs(Math.sin(T * 4)) * 4; g.fillStyle = '#141224'; g.beginPath(); g.moveTo(x - 11, Z - 12); g.lineTo(x + 11, Z - 12); g.lineTo(x, Z + 5); g.fill(); g.fillStyle = '#ffd23e'; g.beginPath(); g.moveTo(x - 7, Z - 10); g.lineTo(x + 7, Z - 10); g.lineTo(x, Z + 1); g.fill(); if (p.gas < .98) { const W = 34 * k; g.fillStyle = '#141224'; g.fillRect(x - W / 2 - 2, y + 22, W + 4, 8); g.fillStyle = p.gas > .3 ? '#ffd23e' : '#ff5a5f'; g.fillRect(x - W / 2, y + 24, W * p.gas, 4) } if (p.pow != null) sportDial(x + (Math.cos(p.f) < 0 ? 66 : -66), y - 52 * k, S.LO, S.HI, p.pow) }
  }
  if (!SP.m || m.st === 'goal') return; const bx = X(b.x); if (X(mine.x) < -10 || X(mine.x) > VW + 10) { const s = X(mine.x) < 0 ? 1 : -1, x = s > 0 ? 22 : VW - 22, y = Y(mine.z, 30); g.fillStyle = '#141224'; g.beginPath(); g.moveTo(x - s * 16, y); g.lineTo(x + s * 10, y - 16); g.lineTo(x + s * 10, y + 16); g.fill(); g.fillStyle = '#ffd23e'; g.beginPath(); g.moveTo(x - s * 11, y); g.lineTo(x + s * 7, y - 11); g.lineTo(x + s * 7, y + 11); g.fill(); text('You', x + s * 6, y + 32, 14) } void bx;
}
function drawPickle(m, dt, { foot, tall, top }) {
  const K = Pickle, C = Fields.Court, v = C.view(VW, VH, foot + (tall ? 62 : 74), top), e = K.end(SP.i % 2), at = (x, y, h = 0) => C.see(v, -e * x, -e * y, h), b = m.ball, i = SP.i, me1 = m.p[i];
  sportSky(v.hz); const G = sportGround('p' + [VW | 0, VH | 0, v.hz, v.H | 0], snow => C.ground(IMG['ground-home'], v, VW, VH, snow)); for (let n = 0; n < 24; n++) { const [x, y, s] = C.see(v, -66 + n * 5.8, 96 + n * 37 % 30); sportTree(n * 7 % 10, x, y, (22 + n * 13 % 11) * s) } const past = Math.round(C.see(v, 0, 100)[1]); g.save(); g.beginPath(); g.rect(0, past, VW, VH); g.clip(); g.drawImage(G, 0, v.hz, G.width * 2, G.height * 2); g.restore(); for (let n = 0; n < 24; n++) { const s0 = C.see(v, -60 + n * 5.4, 62 + n * 37 % 18); if (n % 3 === 0) sportTree(n * 7 % 10, s0[0], s0[1], (20 + n * 13 % 9) * s0[2]) } shadeSky();
  const q = b && at2(m, b), list = []; m.p.forEach((p, n) => list.push({ d: -e * p.y, p, n })); list.push({ d: 0, net: 1 }); if (b) list.push({ d: -e * q.y, ball: 1 }); list.sort((a, c) => c.d - a.d);
  // where the ball will land, for whoever has to hit it
  if (b && m.st === 'rally' && !b.net) { const [x, y, s] = at(b.lx, b.ly), mine = K.side(b.by) !== i % 2 && SP.m; if (b.was < 1) { sportRing(x, y, s * 1.1, mine ? '#ffd23e' : '#ffffff99') } if (mine) { const a = SP.aid?.b === b ? SP.aid : SP.aid = { b, ...K.meet(m, b, i) }; if (b.t < a.t + .15) { const [X, Y, z] = at(a.x, a.y); g.globalAlpha = .55 + .35 * Math.sin(T * 10); g.fillStyle = '#ffd23e'; g.beginPath(); g.ellipse(X, Y, z * 1.5, z * .5, 0, 0, 7); g.fill(); g.globalAlpha = 1 } } }
  if (m.st === 'serve' && SP.m) { const s = K.side(m.server), y0 = -K.end(s) * K.KITCHEN, y1 = -K.end(s) * K.Y, x1 = -Math.sign(m.sx) * K.X; g.globalAlpha = .22 + .1 * Math.sin(T * 5); g.fillStyle = '#ffd23e'; g.beginPath(); [[0, y0], [x1, y0], [x1, y1], [0, y1]].forEach(([x, y], n) => { const [a, c] = at(x, y); n ? g.lineTo(a, c) : g.moveTo(a, c) }); g.fill(); g.globalAlpha = 1 }
  for (const o of list) {
    if (o.net) { const [x0, y0, s] = at(e * 11, 0), [x1] = at(-e * 11, 0), h = 3 * s; g.fillStyle = '#1b2340cc'; g.fillRect(x0, y0 - h, x1 - x0, h - 2); g.strokeStyle = '#ffffff30'; g.lineWidth = 1; g.beginPath(); for (let x = x0; x < x1; x += 7) { g.moveTo(x, y0 - h); g.lineTo(x, y0 - 2) } for (let y = y0 - h; y < y0; y += 7) { g.moveTo(x0, y); g.lineTo(x1, y) } g.stroke(); g.fillStyle = '#141224'; g.fillRect(x0 - 2, y0 - h - 5, x1 - x0 + 4, 8); g.fillStyle = '#ffffff'; g.fillRect(x0, y0 - h - 3, x1 - x0, 4); for (const x of [x0, x1]) { g.fillStyle = '#141224'; g.fillRect(x - 4, y0 - h - 8, 8, h + 10); g.fillStyle = '#c8d0e0'; g.fillRect(x - 2, y0 - h - 6, 4, h + 6) } continue }
    if (o.ball) { const [sx, sy, s] = at(q.x, q.y), [x, y] = at(q.x, q.y, q.h + .2); if (q.y > -90 && q.y < 90) { sportShade(sx, sy, Math.max(4, s * .45)); if (b.kind === 4 || b.kind === 1) for (let n = 1; n < 5; n++) { const z = K.at(b, Math.max(0, b.t - n * .022)), [X, Y, r] = at(z.x, z.y, z.h + .2); g.globalAlpha = .3 - n * .05; g.fillStyle = '#ffffff'; g.beginPath(); g.arc(X, Y, r * .3, 0, 7); g.fill() } g.globalAlpha = 1; Fields.orb(g, x, y, Math.max(4.6, s * .42), 2, b.t * 9) } continue }
    const { p, n } = o, w = sportWho(n), [x, y, s] = at(p.x, p.y), k = s * 6 / 140, near = K.side(n) === i % 2, step = p.mv ? Math.floor((p.step = (p.step || 0) + Math.hypot(p.vx, p.vy) * dt * .62) % 4) : 0, hit = p.swing > 0, u = 1 - p.swing / .34, yay = m.st === 'point' && SP.m && m.to === n % 2, dx = -e * p.vx, dy = -e * p.vy, vw = near ? Math.abs(dx) > Math.abs(dy) * 1.4 ? 3 : 4 : Math.abs(dx) > Math.abs(dy) * 1.4 ? 1 : 0; let flip = p.mv && !hit && dx < 0 && (vw === 3 || vw === 1);
    const pose = yay ? Math.floor(T * 5 + n) % 2 ? 'cheer0' : 'cheer4' : hit ? near ? u < .25 ? 'throw3' : u < .6 ? 'throw5' : 'throw6' : u < .5 ? 'drib00' : 'drib01' : p.pow != null || m.st === 'serve' && m.server === n ? near ? 'throw2' : 'front' : p.mv ? `run${vw}${step}` : near ? 'back' : 'ready0'; if (hit && p.back) flip = true; sportShade(x, y, 19 * k * 1.7); sportRing(x, y, 34 * k, sColor(n));
    const f = Wear.POSES[pose], h = f?.h && hit ? f.h : near ? [178, 138] : [106, 142], z = (f?.k || 1.1) * k, hx = x + (h[0] - 144) * z * (flip ? -1 : 1), hy = y + (h[1] - 200) * z, dirn = hit ? near ? lerp(-1.9, .1, Math.min(1, u * 1.6)) : lerp(-2.4, -3.6, Math.min(1, u * 1.6)) : near ? -.9 : -2.2; if (!near && !yay) spr(g, w.av, pose, x, y, { k, look: w.look, flip }); if (!yay) Fields.paddle(g, hx, hy, flip ? Math.PI - dirn : dirn, k * 1.35, sColor(n)); if (near || yay) spr(g, w.av, pose, x, y - (yay ? Math.abs(Math.sin(T * 7 + n)) * 9 : 0), { k, look: w.look, flip }); if (near && !yay && hit) Fields.paddle(g, hx, hy, flip ? Math.PI - dirn : dirn, k * 1.35, sColor(n)); sportName(n, x, y + (near ? 24 : 18));
    if (m.st === 'serve' && m.server === n) Fields.orb(g, hx + (near ? -34 : 24) * k, hy - 6 * k, Math.max(4, s * .3), 2); if (n === i && p.pow != null) sportDial(x + (x > VW / 2 ? -84 : 84), y - 74, K.LO, K.HI, p.pow);
  }
  if (SP.m && m.st === 'serve' && m.server === i && !m.wait && me1.pow == null && !(SP.say && T < SP.say.t)) text(touch ? 'Hold Serve' : 'Hold Space to serve', VW / 2, v.hz + (VH - foot - v.hz) * .16, 20, '#ffd23e');
}
const at2 = (m, b) => { const q = Pickle.at(b, b.t); return q };

// ---------- the loop ----------
// the pictures of the place I'm in. They're usually here long before I am. If not, the place stands still under a few words until they are
const needs = () => scene === 'garage' ? Pics.SETS[GV.id] || Pics.SETS.garage : scene === 'ride' ? [place().map, ...(place().boats ? ['boats', 'bassboat', 'pontoon'] : [])] : scene === 'lake' ? [...Pics.SETS[place().map], place().back] : Pics.SETS[scene] || [];
let asked = '';
function waitFor() {
  const list = needs(); if (Pics.have(list)) { asked = ''; return false } const k = scene + here + (GV?.id || ''); if (asked !== k) { asked = k; Pics.all(list) }
  g.fillStyle = '#141224'; g.fillRect(0, 0, VW, VH); text('Loading' + '.'.repeat(1 + Math.floor(T * 2.5) % 3), VW / 2, VH / 2, 26, '#fff3d6'); return true;
}
let last = 0, slowT = 0, full = 0, lonely = false, oldPage = false;
function frame(ms) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (ms - last) / 1000 || 0); last = ms; T += dt;
  const w = innerWidth, h = innerHeight, d = Math.min(2, devicePixelRatio || 1), a = w / h; VH = 540; VW = VH * a; if (VW < 430) { VW = 430; VH = VW / a }
  const pw = Math.round(w * d), ph = Math.round(h * d); if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph }
  g.setTransform(pw / VW, 0, 0, ph / VH, 0, 0); g.imageSmoothingEnabled = false;
  if (!P) { if ((slowT += dt) > .12) { slowT = 0; Sound.at({}) } const p = T * .05; if (panelKind === 'help') helpPic(); return drawWorld(dt, 640 + Math.cos(p) * 330, 640 + Math.sin(p * 1.3) * 300) }
  follow(dt); if (waitFor()) {} else if (scene === 'ride') { const x = me.x, y = me.y; ride(dt); me.vx = (me.x - x) / (dt || 1); me.vy = (me.y - y) / (dt || 1); if (!me.mv || Math.hypot(me.vx, me.vy) > 600) me.vx = me.vy = 0; raceStep(dt); drawRide(dt) } else if (scene === 'court') { courtStep(dt); drawCourt(dt) } else if (scene === 'garage') drawGarage(dt); else if (scene === 'park') drawPark(dt); else if (scene === 'golf') drawGolf(dt); else if (scene === 'sport') drawSport(dt); else { fishStep(dt); const j = still ? 0 : (F.st === 'bite' && F.t < .3 ? (.3 - F.t) * 26 : 0) + 9 * (F.shake || 0) + (F.st === 'fight' && F.big && F.mv === 'dash' ? 2 : 0); g.save(); g.translate(Math.sin(F.t * 70) * j, Math.cos(F.t * 55) * j * .5); drawLake(dt); g.restore() }
  if (panelKind === 'help') helpPic();
  if (fade > 0) { g.globalAlpha = Math.min(1, fade * 1.4); g.fillStyle = '#141224'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1; fade -= dt * 1.7 }
  if (scene !== 'lake') me.sx = null;
  if ((slowT += dt) > .12) { slowT = 0; { const os = playing().filter(nearMe); lonely = !os.length; oldPage = os.some(o => !o.sv) } App.fit(); mini(); prompt(); invites(); golfStep(); dartInvites(); poolInvites(); bjInvites(); thInvites(); rlInvites(); crInvites(); pwInvites(); sportInvites(); if (scene === 'sport' && !SP.m && !SP.lob && !panelKind) sportMenu(); wonStep(); backStep(); garageStep(); findStep(); errandStep(); skyStep(); emoteStep(); if (later.length && F.st !== 'yay' && !panelKind) for (const q of later.splice(0)) toast(...q); newsStep(); playStep(); raftStep(); teamStep(); cupStep(); crowd(); listen() }
  Net.share({ far: lonely, old: oldPage, calm: scene === 'garage' && !DG.m && !PG.g && !BJ.t && !TH.t && !RL.on && !CR.on && !PW.t || scene === 'lake' && !F.giant && !F.help && !TF.st, sv: 1, sx: scene === 'ride' && !me.cap ? Math.round(me.vx) : 0, sy: scene === 'ride' && !me.cap ? Math.round(me.vy) : 0, id: pid, n: P.name, a: P.av, l: Stars.whole(P), j: joined, ...(me.cap ? { x: place().off[0], y: place().off[1], d: 'side', f: false, m: false } : { x: Math.round(me.x * 10) / 10, y: Math.round(me.y * 10) / 10, d: me.dir, f: me.flip, m: me.mv }), s: scene, wx: Math.round((GV ? GV.x : me.wx) || 0), gh: GV ? Garage.door(GV.id) : 0, yu: GV ? Math.round(GV.z) : 0, yv: GV ? GV.v : 0, st: GV ? GV.go ? 'walk' : 'idle' : F.walk ? 'walk' : F.st, c: Math.round(out() * 50) / 50, h: held, fx: GV ? GV.dir : F.walk ? F.walk : F.snag ? F.snag.fx : F.st === 'fight' ? Math.round(F.fx * 10) / 10 : F.st === 'lure' || F.st === 'bite' && luring() ? Math.round(F.lx * 20) / 20 : 0, bt: GEAR.bait.items.indexOf(eq('bait')),
    b: F.st === 'fight' ? Math.round((F.run ? .75 : .3 + F.ten / 300) * 100) / 100 : 0, p: GEAR.pole.items.indexOf(eq('pole')), re: GEAR.reel.items.indexOf(eq('reel')), nc: catches, fi: lastFish?.k ?? null, lb: lastFish?.lb ?? 0, fp: lastFish?.at || 0, mp: here, bo: me.boat, bc: me.cap, bk: me.seat, ...teamOut(), ct: C?.at || 0, ck: C?.k || 0, cs: C?.s || 0, em: said.get(pid)?.n || 0, et: emoted, pa: paintNo(), ha: hatNo(), yw: Math.floor(lookNo() / 32), la: +has('lantern'), rt: R?.at || 0, rc: R?.c || 0, rp: R?.gate || 0, rf: R?.done || 0, ...courtOut(), ...dartsOut(), ...poolOut(), ...bjOut(), ...thOut(), ...rlOut(), ...crOut(), ...pwOut(), ...sportOut(), ...(PK ? { tx: Math.round(PK.s.x), ty: Math.round(PK.s.h), tr: Math.round(PK.s.a * 20) / 20, ts: Math.round((PK.s.left > 0 ? 1 - PK.s.left % 1 : 0) * 20) / 20, tp: PK.s.score } : {}), ...golfOut() }, ms);
}
// can this player see me move? If nobody can, I share less often, which saves everyone data
// On the golf course that's only those in my match on the same hole, and in a garage only those in the same one
const nearMe = o => aboard(o) || scene === 'garage' && guests().includes(o) || scene === 'sport' && SP.who.some(w => w?.id === o.id) || scene !== 'sport' && o.scene === scene && scene !== 'garage' && alongside(o) && (scene === 'ride' ? Math.hypot(o.x - me.x, o.y - me.y) < 480 : scene === 'golf' ? Object.hasOwn(GF?.vs?.who || {}, o.joined) && o.golf.i === GF.s?.i : true);
// tells sound.js where I am, so it plays that place's tune and what can be heard there
function listen() {
  const out = scene === 'ride' || scene === 'lake' || scene === 'park' || scene === 'golf' || scene === 'sport', warm = Season.id !== 'winter', race = racing() || waiting();
  Sound.at({ place: scene !== 'ride' && scene !== 'lake' ? atCoco() ? 'cocos' : atMarket() ? 'town' : scene : race ? 'park' : scene === 'lake' && !here ? 'lake' : ['town', 'pond', 'cove', 'autumn', 'heritage', 'pioneer', 'pioneer'][here], hot: race || F.st === 'fight' && scene === 'lake', night: sky.dark > .6 && out && !race && scene !== 'park' && scene !== 'golf' && scene !== 'sport', water: scene === 'lake' ? 1 : me.boat ? .7 : 0,
    rain: warm && out ? sky.rain : 0, birds: warm && out && sky.dark < .2 && sky.rain < .3, bugs: warm && out && sky.dark > .6 && sky.rain < .3, crowd: scene === 'court' ? HC.m?.vs ? 1 : .25 : sportOn() ? .5 : 0 });
}
const muteLook = () => { const b = $('bMute'), id = Sound.quiet() ? 'm-off' : 'm-on'; onIcon(b.firstElementChild, id); b.setAttribute('aria-label', Sound.quiet() ? 'Turn the sound on' : 'Mute'); b.className = Sound.quiet() ? 'alt' : '' };
Sound.onChange = muteLook; muteLook(); $('bMute').addEventListener('click', () => { Sound.mute(); tone(660); if (!panelKind) cv.focus({ preventScroll: true }) });
function crowd() {                                       // one too many at once: the last one in steps out
  const ahead = playing().filter(o => o.joined < joined || (o.joined === joined && o.id < pid)).length; full = ahead >= CROWD ? full + 1 : 0;
  if (full > 8) { full = 0; save(); leave(CROWDED + ' players were already out riding, so you\'re back here. Your progress is saved.') }
}
const touch = matchMedia('(pointer: coarse)').matches, still = matchMedia('(prefers-reduced-motion:reduce)').matches; let lakeHint = '';
function prompt() {
  $('mini').hidden = $('bLog').hidden = $('bToday').hidden = ['court', 'garage', 'park', 'golf', 'sport'].includes(scene); if (scene !== 'court' && scene !== 'sport') $('score').hidden = $('many').hidden = true; if (!dartsOn()) $('oche').hidden = true; document.body.classList.toggle('darts', dartsOn() || poolOn() || slotsOn() || cardsOn()); document.body.classList.toggle('pool', poolOn()); document.body.classList.toggle('slots', slotsOn() || cardsOn()); document.body.classList.toggle('holdem', thOn() || pwOn()); document.body.classList.toggle('roulette', rlOn() || crOn()); document.body.classList.toggle('slotm', slotsOn()); document.body.classList.toggle('bj', cardsOn() || slotsOn() && SL.fish); document.body.classList.toggle('many', scene === 'court' && solo() || sportOn() && !SP.k); document.body.classList.toggle('oncourt', scene === 'court' || scene === 'sport'); document.body.classList.toggle('ongolf', scene === 'golf'); document.body.classList.toggle('indoors', scene === 'garage' || scene === 'park' || scene === 'golf'); if (scene === 'court') return courtPrompt(); if (scene === 'garage') return garagePrompt(); if (scene === 'park') return parkPrompt(); if (scene === 'golf') return golfPrompt(); if (scene === 'sport') return sportPrompt();
  const run = scene === 'ride' && (racing() || waiting()), n = scene === 'ride' && !run ? near() : '', st = F.st;
  let act = '', hint = '', pic = 'hook';
  if (run) { act = racing() ? R.left ? `Boost ${R.left}` : '' : !R.seen.size && R.at - Net.now() > 5000 ? 'Start now' : ''; pic = racing() ? 'fast' : 'flag'; hint = act && !touch ? 'Space is the red button' : '' }
  else if (scene === 'ride') { pic = { home: 'home', lake: 'fish', court: 'ball', garage: 'door', park: 'spin', golf: 'flag', cocos: 'pool', folk: 'talk', boat: 'boat', dock: 'boat', derby: 'bat', soccer: 'soccer', pickle: 'paddle' }[n]; act = n === 'home' ? 'Go in' : n === 'lake' ? 'Fish' : n === 'court' ? 'Play' : n === 'garage' ? 'Go in' : n === 'park' ? 'Tricks' : n === 'golf' ? 'Golf' : n === 'cocos' ? 'Go in' : n === 'folk' ? 'Talk' : n === 'boat' ? boatNo() || place().free ? 'Boat' : 'Boats' : n === 'dock' ? 'Dock' : Fields.AT[n] ? Fields.LIST.find(k => k.id === n).act : ''; hint = touch ? '' : Fields.AT[n] ? `Press Space to play ${Fields.LIST.find(k => k.id === n).short}` : n === 'boat' ? place().free ? 'Press Space to get on a boat' : boatNo() ? 'Press Space to get in your boat' : 'Press Space to look at boats' : n === 'dock' ? 'Press Space to tie up at the dock' : n === 'court' ? touch ? '' : 'Press Space to play basketball' : n === 'folk' ? touch ? '' : `Press Space to talk to ${Folk.LIST[folkNear()]?.name}` : n === 'garage' ? touch ? '' : 'Press Space to go into your garage' : n === 'park' ? touch ? '' : 'Press Space to do bike tricks' : n === 'golf' ? touch ? '' : 'Press Space to play golf' : n === 'cocos' ? 'Press Space to go into Coco\'s' : n === 'home' ? touch ? '' : 'Press Space to turn in fish and shop' : n === 'lake' ? touch ? '' : 'Press Space to fish here' : '' }
  else {
    const lure = luring();
    act = st === 'idle' || st === 'cast' || st === 'snag' ? 'Cast' : st === 'charge' ? 'Let go' : lure && st !== 'bite' ? 'Reel' : 'Yank'; pic = act === 'Reel' ? 'reel' : act === 'Yank' ? 'yank' : 'hook';
    hint = st === 'snag' ? 'Snagged!' : st === 'idle' ? !packed().length ? 'No bait left. Ride to the Market' : F.walked || me.boat ? `Hold ${touch ? 'Cast' : 'Space'}. Bigger fish are farther out` : `Walk with the ${touch ? 'round stick' : 'left and right arrows'}, then cast` : st === 'wait' ? 'Yank when the bobber goes under' : st === 'bite' ? lure ? 'Strike! Yank!' : 'Yank!'
      : st === 'lure' ? F.chase ? held ? place().blind ? 'You feel a bump! Wiggle left and right' : 'It\'s following! Wiggle left and right' : 'Don\'t stop! Keep reeling' : held ? place().blind ? 'Keep reeling and feel for a bump' : 'Steer it past a fish' : `Hold ${touch ? 'Reel' : 'Space'} to reel in your ${eq('bait').lure}` : '';
  }
  const lk = scene === 'lake', fight = lk && st === 'fight', sail = scene === 'ride' && me.boat;
  if (fight && F.mv === 'jump') act = 'Let go'; padShow(!panelKind); $('b2').hidden = $('b3').hidden = true; $('b1').hidden = !act; if (act) padSet('b1', act, pic === 'ball' ? 6 : pic === 'fast' ? 5 : 0, pic, lk && st === 'bite' || fight && (F.mv === 'dive' || F.spent > 0) ? 'go' : fight && (F.mv === 'jump' || F.mv === 'dash') ? 'dim' : '');
  if (lk) $('joy').className = 'sides ' + (fight ? F.side ? (F.side < 0 ? 'l' : 'r') + (lean() === F.side ? ' good' : ' go') : '' : st === 'lure' || st === 'idle' && !me.boat ? '' : 'dim');      // in a fight the side to push lights up
  setText($('bBack'), run ? 'Leave the race' : F.help ? 'Stop helping' : me.boat ? lk ? 'Stop fishing' : me.boat === RAFT && me.crew.length ? 'Get off' : 'Back to the dock' : place().leave); $('bBack').hidden = !lk && !run && !sail || !!panelKind; const ask = fight && !!F.giant && !F.mate && !F.rested && playing().length > 0; $('bBox').hidden = !lk || !!panelKind || st !== 'idle' && !ask; if (lk) setText($('bBox'), ask ? 'Wait for help' : packed().length ? 'Bait: ' + eq('bait').name : 'No bait left'); lakeHint = scene === 'lake' && !panelKind ? hint : ''; setText($('hint'), panelKind || scene === 'lake' ? '' : hint);
}

// ---------- start, and carry on after a reload ----------
// phones drop pages in the background, so a tab that was playing picks up where it was
const setTab = v => { try { v ? placeKeeper().setItem('gg-tab', JSON.stringify(v)) : placeKeeper().removeItem('gg-tab') } catch {} };
const stash = () => { const b = F.help?.back || { here, x: me.x, y: me.y, boat: me.boat }, [x, y] = b.boat ? PLACES[b.here].dock : [b.x, b.y]; setTab(P && { pid, sess, x, y, here: b.here }) };
addEventListener('pagehide', () => { if (P) save(); stash() });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (P) save(); stash() } else setTab(null) });
async function start() {
  show('title', el('div', { cls: 'start' }, titleArt, el('div', { cls: 'win' }, el('p', { id: 'load' }, 'Loading the neighborhood…'))));
  document.fonts?.load("20px 'Jersey 20'").catch(() => {}); try { await loading } catch (e) { return $('load').textContent = 'Some pictures didn\'t load. Reload the page to try again.' }
  let d = null; try { d = JSON.parse(placeKeeper().getItem('gg-tab')) } catch {} setTab(null);
  requestAnimationFrame(frame); setTimeout(() => { slow = true; if (!Store.ready && !P) titleScreen() }, 12000);
  titleScreen(); await Store.start();
  if (!Store.uid) return; try { await riding } catch { return show('title', el('div', { cls: 'start' }, titleArt, el('div', { cls: 'win' }, el('p', {}, 'Some pictures didn\'t load. Reload the page to try again.')))) }
  try {
    const s = d?.pid === Store.uid ? await openSave(d.pid) : null;
    if (s && Store.clash) return clashScreen(d.pid, Store.clash, s => avatarScreen(d.pid, s));
    if (s && s.sess === d.sess) { if (await enter(d.pid, s, {}, d.sess)) { goTo(PLACES[d.here] && !shut(d.here) ? d.here : 0); if (open(d.x, d.y)) { me.x = d.x; me.y = d.y } else goTo(0); noShadows() } return }
    if (s && App.alone) return avatarScreen(d.pid, s);      // the icon stays signed in, even after a ride on another device
  } catch {}
  Net.quit(); Store.signOut();
}
window.GG = { SP, enterSport, openSport, playSport, joinSport, leaveSport, sportMenu, get T() { return T }, PT, doing, dailyDid, PW, openPW, joinPW, leavePW, pwPress, pwChip, pwMenu, CR, openCR, joinCR, leaveCR, crPress, crChip, crPut, crMenu, RL, openRL, joinRL, leaveRL, rlPress, rlChip, rlPut, rlMenu, TH, openTH, joinTH, leaveTH, thPress, thChip, thMenu, BJ, openBJ, joinBJ, leaveBJ, bjPress, bjChip, bjMenu, SL, openSlots, fishLines, fishBet, slotPull, DG, PG, playPool, openPool, poolMenu, openDarts, playDarts, throwDart, leaveDarts, dartsMenu, eq, lucky, mid, lake, get VW() { return VW }, get GF() { return GF }, enterGolf, runGolf, golfScreen, tankScreen, shareGarage, lives, talk, errands, errand, folkNear, lostAt, errandStep, pickFish, myth, PL: PLACES, IMG, goTo,  hide, me, spr, courtPose, F, HC, courtOut, LB, get P() { return P }, get scene() { return scene }, get here() { return here }, get GV() { return GV }, enterGarage, get PK() { return PK }, finds, reachable, findStep, enterPark, runTricks, save, goTo, gainXp, fishPress, land, near, depth, lives, helpOut, TF, shove, tieUp, getOn, riders, rafts, myRaft, Boat,  dailyHit, get C() { return C }, get R() { return R }, FISH, open, playing };   // for testing in the console
start();
}
