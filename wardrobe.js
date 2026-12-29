// The riders and what they wear: every shirt, pair of pants, pair of shoes and pair of glasses, what each rider starts in, and how a picture of a rider is put together.
// All the art is Erick's, in img/wear: one body everyone shares, a head for each rider, and one sheet for each piece. wearart.js says where each pose is on them.
// Everything is bought once from Coach Abbott at the Market and kept in owned. What's worn is equip.xt (top), xb (pants), xs (shoes), xg (glasses) and hat: an id, 'none' for no hat or glasses, or nothing at all for what the rider starts in.
// Others hear a piece's place in its list, so new ones go at the end. f: its file in img/wear. An id is 20 characters or fewer.
// gift and star: can't be bought. A gift comes with that level and the others with that many stars, see stars.js. Their colors are made by prizewear.py out of Erick's pieces
// set: a short-sleeved (tee) or sleeveless (tank) top, which needs the shared body with bare arms, body-tee or body-tank, in the poses where the usual body has other sleeves
const TOPS = [
  { id: 'w-hood-char', f: 'hoodie_charcoal', name: 'Charcoal Hoodie', cost: 300, lvl: 3 }, { id: 'w-hood-gray', f: 'hoodie_heather', name: 'Gray Hoodie', cost: 300, lvl: 3 }, { id: 'w-hood-navy', f: 'hoodie_navy', name: 'Navy Hoodie', cost: 300, lvl: 4 }, { id: 'w-hood-green', f: 'hoodie_forest', name: 'Forest Hoodie', cost: 350, lvl: 5 }, { id: 'w-hood-red', f: 'hoodie_crimson', name: 'Crimson Hoodie', cost: 400, lvl: 6 },
  { id: 'w-sun-green', f: 'sunshirt_forest', name: 'Green Lake Shirt', cost: 180, lvl: 2 }, { id: 'w-sun-stone', f: 'sunshirt_stone', name: 'Stone Lake Shirt', cost: 180, lvl: 2 }, { id: 'w-sun-rust', f: 'sunshirt_rust', name: 'Rust Lake Shirt', cost: 220, lvl: 4 }, { id: 'w-sun-ocean', f: 'sunshirt_ocean', name: 'Ocean Lake Shirt', cost: 220, lvl: 4 },
  { id: 'w-long-slate', f: 'long_sleeve_slate', name: 'Slate Long Sleeve', cost: 80, lvl: 1 }, { id: 'w-long-green', f: 'long_sleeve_forest', name: 'Green Long Sleeve', cost: 80, lvl: 1 }, { id: 'w-cycle-slate', f: 'cycle_long_sleeve_slate', name: 'Cycling Jacket', cost: 260, lvl: 5 }, { id: 'w-golf-green', f: 'golf_long_sleeve_forest', name: 'Clubhouse Sweater', cost: 450, lvl: 8 },
  { id: 'w-tee-blue', f: 'walk_tee_royal', set: 'tee', name: 'Royal T-Shirt', cost: 50, lvl: 1 }, { id: 'w-tee-maroon', f: 'walk_tee_maroon', set: 'tee', name: 'Maroon T-Shirt', cost: 50, lvl: 1 }, { id: 'w-tee-gold', f: 'walk_tee_gold', set: 'tee', name: 'Gold T-Shirt', cost: 50, lvl: 1 },
  { id: 'w-polo-navy', f: 'golf_polo_navy', set: 'tee', name: 'Navy Polo', cost: 240, lvl: 5 }, { id: 'w-polo-red', f: 'golf_polo_crimson', set: 'tee', name: 'Crimson Polo', cost: 240, lvl: 5 }, { id: 'w-polo-stone', f: 'golf_polo_stone', set: 'tee', name: 'Stone Polo', cost: 240, lvl: 5 },
  { id: 'w-ride-blue', f: 'cycle_jersey_royal', set: 'tee', name: 'Royal Bike Jersey', cost: 160, lvl: 3 }, { id: 'w-ride-olive', f: 'cycle_jersey_olive', set: 'tee', name: 'Olive Bike Jersey', cost: 160, lvl: 3 }, { id: 'w-ride-red', f: 'cycle_jersey_crimson_panel', set: 'tee', name: 'Crimson Bike Jersey', cost: 160, lvl: 3 },
  { id: 'w-tank-blue', f: 'court_jersey_royal', set: 'tank', name: 'Royal Jersey', cost: 140, lvl: 2 }, { id: 'w-tank-gold', f: 'court_jersey_gold', set: 'tank', name: 'Gold Jersey', cost: 140, lvl: 2 }, { id: 'w-tank-navy', f: 'court_jersey_navy_panel', set: 'tank', name: 'Navy Jersey', cost: 140, lvl: 2 }, { id: 'w-tank-slate', f: 'court_jersey_slate', set: 'tank', name: 'Slate Jersey', cost: 140, lvl: 3 }, { id: 'w-tank-red', f: 'court_jersey_crimson', set: 'tank', name: 'Crimson Jersey', cost: 180, lvl: 4 }, { id: 'w-tank-teal', f: 'court_jersey_teal', set: 'tank', name: 'Teal Jersey', cost: 180, lvl: 4 },
  { id: 'w-hood-sunset', f: 'hoodie_sunset', name: 'Sunset Hoodie', cost: 0, gift: 25 }, { id: 'w-hood-storm', f: 'hoodie_storm', name: 'Lightning Hoodie', cost: 0, gift: 37 }, { id: 'w-tank-purple', f: 'jersey_purple', set: 'tank', name: 'Champion Jersey', cost: 0, gift: 40 }, { id: 'w-hood-star', f: 'hoodie_starlight', name: 'Starlight Hoodie', cost: 0, star: 4 }, { id: 'w-hood-gold', f: 'hoodie_gold', name: 'Golden Hoodie', cost: 0, star: 10 }
];
const PANTS = [
  { id: 'w-jean-blue', f: 'jeans_blue', name: 'Blue Jeans', cost: 150, lvl: 2 }, { id: 'w-jean-black', f: 'jeans_black', name: 'Black Jeans', cost: 180, lvl: 3 }, { id: 'w-sweat-char', f: 'sweatpants_charcoal', name: 'Charcoal Sweatpants', cost: 160, lvl: 3 }, { id: 'w-sweat-gray', f: 'sweatpants_heather', name: 'Gray Sweatpants', cost: 160, lvl: 3 }, { id: 'w-sweat-navy', f: 'sweatpants_navy', name: 'Navy Sweatpants', cost: 160, lvl: 4 }, { id: 'w-sweat-green', f: 'sweatpants_forest', name: 'Forest Sweatpants', cost: 190, lvl: 5 }, { id: 'w-sweat-red', f: 'sweatpants_crimson', name: 'Crimson Sweatpants', cost: 220, lvl: 6 },
  { id: 'w-jog-navy', f: 'walk_joggers_navy', name: 'Navy Joggers', cost: 170, lvl: 4 }, { id: 'w-jog-char', f: 'full_joggers', name: 'Charcoal Joggers', cost: 170, lvl: 4 }, { id: 'w-trousers', f: 'golf_trousers_charcoal', name: 'Golf Trousers', cost: 350, lvl: 8 }, { id: 'w-tights', f: 'cycle_full_tights', name: 'Cycling Tights', cost: 200, lvl: 5 }, { id: 'w-cargo-olive', f: 'field_cargo_olive', name: 'Olive Cargo Pants', cost: 260, lvl: 6 }, { id: 'w-cargo-sand', f: 'field_cargo_sand', name: 'Sand Cargo Pants', cost: 260, lvl: 6 }, { id: 'w-cargo-char', f: 'cargo_charcoal', name: 'Charcoal Cargo Pants', cost: 280, lvl: 7 },
  { id: 'w-court-navy', f: 'court_shorts_navy', name: 'Navy Court Shorts', cost: 120, lvl: 2 }, { id: 'w-court-maroon', f: 'court_shorts_maroon', name: 'Maroon Court Shorts', cost: 120, lvl: 2 }, { id: 'w-court-char', f: 'court_shorts_charcoal', name: 'Charcoal Court Shorts', cost: 120, lvl: 2 }, { id: 'w-short-slate', f: 'walk_shorts_slate', name: 'Slate Shorts', cost: 60, lvl: 1 }, { id: 'w-short-maroon', f: 'walk_shorts_maroon', name: 'Maroon Shorts', cost: 60, lvl: 1 }, { id: 'w-golf-olive', f: 'golf_shorts_olive', name: 'Olive Shorts', cost: 60, lvl: 1 }, { id: 'w-golf-navy', f: 'golf_shorts_navy', name: 'Navy Shorts', cost: 60, lvl: 1 }, { id: 'w-cycle-navy', f: 'cycle_shorts_navy', name: 'Navy Cycling Shorts', cost: 140, lvl: 3 }, { id: 'w-cycle-gray', f: 'cycle_shorts_slate', name: 'Slate Cycling Shorts', cost: 140, lvl: 3 },
  { id: 'w-sweat-sunset', f: 'sweatpants_sunset', name: 'Sunset Sweatpants', cost: 0, gift: 22 }, { id: 'w-sweat-storm', f: 'sweatpants_storm', name: 'Lightning Sweatpants', cost: 0, gift: 35 }, { id: 'w-sweat-star', f: 'sweatpants_starlight', name: 'Starlight Sweatpants', cost: 0, star: 3 }, { id: 'w-sweat-gold', f: 'sweatpants_gold', name: 'Golden Sweatpants', cost: 0, star: 8 }
];
const SHOES = [
  { id: 'w-low-red', f: 'walk_low_tops_crimson', name: 'Red Low Tops', cost: 100, lvl: 1 }, { id: 'w-low-gray', f: 'walk_low_tops_graphite', name: 'Gray Low Tops', cost: 100, lvl: 1 }, { id: 'w-high-blue', f: 'walk_high_tops_royal', name: 'Royal High Tops', cost: 200, lvl: 3 }, { id: 'w-high-red', f: 'high_top_trainers', name: 'Red High Tops', cost: 200, lvl: 3 },
  { id: 'w-ball-blue', f: 'court_trainers_cobalt', name: 'Cobalt Court Shoes', cost: 320, lvl: 6 }, { id: 'w-ball-red', f: 'court_trainers_crimson', name: 'Crimson Court Shoes', cost: 320, lvl: 6 }, { id: 'w-ball-gray', f: 'court_trainers_graphite', name: 'Graphite Court Shoes', cost: 320, lvl: 6 }, { id: 'w-ball-teal', f: 'court_trainers_teal', name: 'Teal Court Shoes', cost: 320, lvl: 6 },
  { id: 'w-golf-n', f: 'golf_trainers_navy', name: 'White and Navy Shoes', cost: 260, lvl: 5 }, { id: 'w-golf-g', f: 'golf_trainers_forest', name: 'White and Green Shoes', cost: 260, lvl: 5 }, { id: 'w-golf-c', f: 'golf_trainers_copper', name: 'White and Copper Shoes', cost: 260, lvl: 5 }, { id: 'w-bike-blue', f: 'cycle_shoes_azure', name: 'Azure Bike Shoes', cost: 180, lvl: 3 }, { id: 'w-bike-gray', f: 'cycle_shoes_graphite', name: 'Graphite Bike Shoes', cost: 180, lvl: 3 }, { id: 'w-bike-rust', f: 'cycle_shoes_rust', name: 'Rust Bike Shoes', cost: 180, lvl: 3 },
  { id: 'w-boot-brown', f: 'trail_boots', name: 'Brown Trail Boots', cost: 380, lvl: 7 }, { id: 'w-boot-gray', f: 'trail_boots_graphite', name: 'Graphite Trail Boots', cost: 380, lvl: 7 }, { id: 'w-boot-sand', f: 'trail_boots_sand', name: 'Sand Trail Boots', cost: 380, lvl: 7 }, { id: 'w-boot-olive', f: 'trail_boots_olive', name: 'Olive Trail Boots', cost: 380, lvl: 7 },
  { id: 'w-high-sunset', f: 'high_tops_sunset', name: 'Sunset High Tops', cost: 0, gift: 20 }, { id: 'w-high-storm', f: 'high_tops_storm', name: 'Lightning High Tops', cost: 0, gift: 32 }, { id: 'w-high-star', f: 'high_tops_starlight', name: 'Starlight High Tops', cost: 0, star: 2 }, { id: 'w-high-gold', f: 'high_tops_gold', name: 'Golden High Tops', cost: 0, star: 6 }
];
const GLASSES = [{ id: 'w-specs', f: 'optical_glasses', name: 'Glasses', cost: 100, lvl: 1 }, { id: 'w-shades', f: 'sunglasses', name: 'Sunglasses', cost: 250, lvl: 3 }, { id: 'w-wrap', f: 'wraparound_shades', name: 'Wraparound Shades', cost: 500, lvl: 8 }];

const Wear = (() => {
const A = WEARART;
const SLOTS = { hat: HATS, xg: GLASSES, xt: TOPS, xb: PANTS, xs: SHOES };       // in the order they go into the number the others hear
// what each rider starts in, for free. c: the color of their bike's frame, when they haven't painted it. ebike: rides the electric one, black until it's painted
const START = {
  jagger: { xt: 'w-hood-red', xb: 'w-golf-olive', xs: 'w-golf-n', c: '#3b6fc4' }, cj: { xt: 'w-long-slate', xb: 'w-jean-black', xs: 'w-golf-n', c: '', ebike: 1 }, cole: { xt: 'w-hood-navy', xb: 'w-golf-olive', xs: 'w-golf-g', xg: 'w-specs', c: '#4a34d8' },
  jeff: { xt: 'w-hood-char', xb: 'w-cargo-sand', xs: 'w-bike-gray', hat: 'h-cap', c: '#3b6fc4' }, keegan: { xt: 'w-hood-char', xb: 'w-jean-blue', xs: 'w-boot-sand', c: '#3b6fc4' }, erick: { xt: 'w-sun-stone', xb: 'w-short-slate', xs: 'w-golf-c', xg: 'w-specs', c: '#ffc21e' },
  kyle: { xt: 'w-hood-green', xb: 'w-jean-black', xs: 'w-low-gray', c: '#e8702a' }, kyla: { xt: 'w-sun-ocean', xb: 'w-jean-blue', xs: 'w-low-red', c: '#18a8a0' }
};
const no = (slot, id) => SLOTS[slot].findIndex(i => i.id === id) + 1;
// which piece of a slot a player has on, counted from 1. 0: nothing
const worn = (p, slot, has) => { const id = p.equip[slot]; return id === 'none' && (slot === 'hat' || slot === 'xg') ? 0 : id && has(id) && no(slot, id) || no(slot, START[p.av]?.[slot]) };
// one number for a whole outfit: the hat, then glasses, top, pants and shoes. A top, pants or shoes of 0 means what the rider starts in
const pack = o => o.hat + 32 * (o.xg + 8 * (o.xt + 64 * (o.xb + 64 * o.xs)));
const outfit = (p, has) => pack(Object.fromEntries(Object.keys(SLOTS).map(s => [s, worn(p, s, has)])));
const starter = av => pack(Object.fromEntries(Object.keys(SLOTS).map(s => [s, no(s, START[av][s])])));
const bits = (n, at, len) => Math.floor(n / at) % len;
// the pieces in an outfit's number. No number at all: what the rider starts in, such as for the computer's players
function read(av, n) {
  if (!n) n = starter(av); const o = { hat: bits(n, 1, 32), xg: bits(n, 32, 8), xt: bits(n, 256, 64), xb: bits(n, 16384, 64), xs: bits(n, 1048576, 64) }, r = {}, plain = n < 32;      // under 32 there's only a hat, from someone whose page is older than the clothes
  for (const s in SLOTS) r[s] = SLOTS[s][o[s] - 1] || (s === 'hat' || s === 'xg' && !plain ? null : SLOTS[s][no(s, START[av][s]) - 1] || null); return r;
}

// ---------- the pictures, fetched when someone first wears them ----------
const im = {}, waiting = new Map();
function get(f) {
  if (!im[f]) { const i = im[f] = new Image(); i.done = new Promise(ok => { i.onload = () => { i.ok = true; ok(true) }; i.onerror = () => { ok(false); setTimeout(() => { if (im[f] === i) delete im[f] }, 8000) } }); i.src = Pics.url('wear/' + f) }      // one that didn't come is asked for again later
  return im[f];
}
const files = (av, r) => [r.xb.f, r.xt.f, r.xs.f, ...(r.xt.set ? ['body-' + r.xt.set] : []), ...(r.hat ? [`${r.hat.f}-${av}`] : []), ...(r.xg ? [`${r.xg.f}-${av}`] : [])], heads = av => ['head-' + av, 'neck-' + av];
// what has to be there before the game starts: every rider in their own clothes
const first = () => [...new Set(['body', 'bikes', 'icons', 'clear0', 'clear1', 'clear2', 'clear3', ...Object.keys(START).flatMap(av => [...heads(av), ...files(av, read(av))])])];
const need = (av, look) => Promise.all(files(av, read(av, look)).map(f => get(f).done));

// ---------- poses. The game's names for them, and the pack's ----------
const at = Object.fromEntries(A.poses.split(' ').map((p, i) => [p, i])), POSES = {}, MAN = 1.1, BIKE = .55;      // MAN and BIKE: how big the pictures are drawn, so a rider stands about 160 high, and about 80 on a bike
const add = (n, id, o) => { POSES[n] = { i: at[id], k: MAN, ...o } }, six = [1, 2, 3, 4, 5, 6];
// the way a fishing pole points in each picture, from the hands
const RODS6 = { idle: [[62, -74], [62, -74], [62, -74], [62, -74], [62, -74], [62, -74]], wait: [[52, -82], [52, -82], [52, -82], [52, -82], [52, -82], [52, -82]], throw: [[52, -82], [30, -92], [8, -97], [-14, -96], [78, -58], [88, -42]], reel: [[56, -80], [60, -76], [62, -72], [60, -76], [56, -80], [52, -82]], pull: [[40, -90], [26, -94], [14, -96], [30, -92], [40, -90], [50, -84]] };
six.forEach(n => {
  for (const [name, row] of [['idle', 'fishing_side:1:'], ['wait', 'fishing_rear:1:'], ['throw', 'fishing_rear:2:'], ['reel', 'fishing_rear:3:'], ['pull', 'fishing_rear:4:']]) add(name + n, row + n, { h: A.grip[at[row + n]], t: RODS6[name][n - 1] });
  add('yay' + n, 'fishing_rear:5:' + n); add('walk' + (n - 1), 'walk:1:' + n);
});
const VIEWS = ['down', 'dside', 'side', 'uside', 'up']; VIEWS.forEach((v, r) => { for (let i = 0; i < 8; i++) add(v + i, `bike:${r + 1}:${i + 1}`, { k: BIKE, bike: r, f: i }) });
// where the ball is while it's bounced, held and shot: over the hand's middle, x and y for each picture
const HANDS = [[[96, 135], [99, 155], [104, 171], [104, 155], [108, 145], [101, 133]], [[106, 134], [108, 154], [104, 172], [106, 152], [105, 145], [106, 132]], [[198, 132], [194, 152], [192, 175], [194, 160], [193, 151], [198, 132]], [[188, 133], [188, 148], [189, 166], [188, 147], [190, 141], [192, 129]], [[193, 130], [192, 148], [191, 164], [190, 149], [192, 137], [194, 130]]];
const HOLD = [[[204, 153], [202, 126], [190, 64], [184, 36]], [[204, 150], [197, 114], [184, 66], [176, 44]], [[144, 150], [144, 118], [144, 52], [146, 42]]];
for (let v = 0; v < 5; v++) { six.forEach(n => add(`drib${v}${n - 1}`, `court_dribbling:${v + 1}:${n}`, { hand: HANDS[v][n - 1], over: v < 3 })); for (let i = 0; i < 4; i++) add(`run${v}${i}`, `court_running:${v + 1}:${i + 1}`) }
for (let v = 2; v < 5; v++) for (let i = 0; i < 7; i++) add(`shot${v}${i}`, `court_jump:${v - 1}:${i + 1}`, { ball: HOLD[v - 2][i] });
for (const [v, r] of [[0, 1], [4, 2], [1, 3], [3, 4]]) six.forEach(n => add(`slide${v}${n - 1}`, `court_defense:${r}:${n}`));
for (let i = 0; i < 3; i++) { add('steal' + i, 'court_defense:5:' + (i + 1)); add('block' + i, 'court_defense:5:' + (i + 4)) } for (let i = 0; i < 4; i++) add('ready' + i, 'court_defense:6:' + (i + 1)); add('cheer4', 'court_defense:6:5'); add('cheer0', 'court_defense:6:6');
for (const [n, id] of [['stand', 'front_diagonal'], ['front', 'front'], ['back', 'back']]) add(n, 'stand:' + id);
for (let i = 0; i < 8; i++) add('swing' + i, 'golf:1:' + (i + 1), { h: A.grip[at['golf:1:' + (i + 1)]] }); for (let i = 0; i < 4; i++) add('putt' + i, 'golf:2:' + (i + 1), { h: A.grip[at['golf:2:' + (i + 1)]] });

// ---------- the bikes, from Erick's two sheets. Made by wearbikes.py: a view's place on img/wear/bikes.webp, where it goes under the rider, and where its painted parts are, as shades of gray ----------
const BIKES = {bmx:[[0,0,55,77,117,128,56,0],[112,0,77,81,114,121,190,0],[268,0,113,81,104,120,382,0],[0,82,73,81,123,117,74,82],[148,82,52,77,118,125,201,82]],ebike:[[254,82,50,77,120,127,305,82],[356,82,86,82,109,122,0,165],[87,165,127,83,98,121,215,165],[343,165,78,82,121,118,422,165],[0,249,49,77,120,124,50,249]]};
// the middle of the cranks in each view, and the rider's two shoes in each of the eight pictures. The one that's nearer to us goes second
const CRANK = [[144, 178], [156, 174], [160, 174], [156, 174], [144, 172]];
const STILL = [2, 3, 3, 3, 3];                           // an electric bike doesn't need pedaling, so the feet rest here
const FEET = [[[133, 169, 155, 188], [133, 173, 156, 185], [133, 173, 157, 174], [133, 187, 157, 167], [133, 188, 155, 169], [133, 185, 155, 174], [133, 173, 157, 174], [133, 167, 156, 186]], [[139, 170, 152, 187], [162, 167, 132, 184], [167, 167, 128, 180], [159, 178, 132, 179], [149, 188, 137, 172], [127, 184, 146, 167], [123, 171, 162, 177], [127, 166, 149, 187]], [[161, 166, 147, 187], [176, 164, 141, 185], [187, 163, 136, 177], [178, 179, 140, 178], [165, 189, 144, 164], [141, 185, 157, 173], [138, 166, 175, 179], [153, 166, 155, 189]], [[163, 161, 142, 182], [173, 161, 140, 184], [181, 162, 135, 175], [170, 180, 139, 172], [161, 187, 141, 163], [143, 181, 158, 173], [142, 162, 165, 175], [155, 165, 141, 184]], [[156, 170, 133, 193], [155, 172, 135, 185], [155, 187, 132, 174], [155, 180, 131, 173], [155, 193, 133, 172], [155, 185, 134, 173], [155, 175, 133, 187], [155, 173, 134, 179]]];
const hue = t => `hsl(${Math.round(t * 360)} 95% 58%)`;
function bike(q, av, v, f, paint) {
  const s = START[av], [x, y, w, h, X, Y, mx, my] = BIKES[s.ebike ? 'ebike' : 'bmx'][v], I = im.bikes, col = PAINTS[paint - 1]?.c || s.c; q.drawImage(I, x, y, w, h, X, Y, w, h);
  if (col) {
    const c = document.createElement('canvas'), z = c.getContext('2d'); c.width = w; c.height = h; z.fillStyle = typeof col === 'string' ? col : '#fff'; if (col === 'rainbow') { const e = z.createLinearGradient(0, 0, v % 4 ? w : 0, v % 4 ? 0 : h); for (let i = 0; i < 8; i++) e.addColorStop(i / 7, hue(i / 7 * 1.6 % 1)); z.fillStyle = e }
    if (Array.isArray(col)) { const e = z.createLinearGradient(0, 0, v % 4 ? w : 0, v % 4 ? 0 : h); col.forEach((k, i) => e.addColorStop(i / (col.length - 1), k)); z.fillStyle = e }
    z.fillRect(0, 0, w, h); z.globalCompositeOperation = 'multiply'; z.drawImage(I, mx, my, w, h, 0, 0, w, h); z.globalCompositeOperation = 'destination-in'; z.drawImage(I, mx, my, w, h, 0, 0, w, h); q.drawImage(c, X, Y);
  }
  const [cx, cy] = CRANK[v], [a, b, c, d] = FEET[v][f];      // the cranks, out to a pedal under each shoe
  for (const [fx, fy] of [[a, b + 6], [c, d + 6]]) { if (v % 4) for (const [w, k] of [[5, '#141224'], [2, '#9aa3b5']]) { q.strokeStyle = k; q.lineWidth = w; q.beginPath(); q.moveTo(cx, cy); q.lineTo(fx, fy); q.stroke() } q.fillStyle = '#141224'; q.fillRect(fx - 8, fy - 2, 16, 5); q.fillStyle = '#4a5064'; q.fillRect(fx - 7, fy - 1, 14, 2) }
}

// ---------- a whole rider ----------
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }, scrap = canvas(288, 224), kept = new Map();
// The picture of a rider in a pose: { c: the canvas, x, y: where its corner is, from the feet }. Kept, so it's only put together once. A piece that hasn't arrived yet is shown as what the rider starts in
function frame(av, look, name, paint = 0) {
  const p = POSES[name], f = p.bike != null && START[av].ebike ? STILL[p.bike] : p.f, i = p.bike != null ? at[`bike:${p.bike + 1}:${f + 1}`] : p.i, key = `${av} ${look || 0} ${i} ${paint}`, was = kept.get(key); if (was) { kept.delete(key); kept.set(key, was); return was }
  const r = read(av, look), base = read(av); let all = true;
  const pick = (s, file) => { const it = r[s]; if (!it) return null; if (get(file(it)).ok && (!it.set || get('body-' + it.set).ok)) return it; all = false; const b = base[s]; return b && get(file(b)).ok ? b : null }, plain = it => it.f, own = it => `${it.f}-${av}`;
  const top = pick('xt', plain), pants = pick('xb', plain), shoes = pick('xs', plain), hat = pick('hat', own), eye = pick('xg', own), H = 'hat-' + av, E = 'eye-' + av;
  const bare = top?.set && A['body-' + top.set][i] ? 'body-' + top.set : 'body';
  const parts = [[bare, bare], [pants?.f, 'bottom'], [top?.f, top?.set || 'top'], [shoes?.f, 'shoe'], ['neck-' + av, 'neck'], ['head-' + av, 'head'], [eye && own(eye), E], [hat && own(hat), H]].filter(([n]) => n).map(([n, t]) => [n, A[t][i], t]).filter(([n, e]) => e && (get(n).ok || (all = false)));
  let x0 = 288, y0 = 224, x1 = 0, y1 = 0; const grow = (x, y, w, h) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + w); y1 = Math.max(y1, y + h) }; for (const [, e] of parts) grow(e[4], e[5], e[2], e[3]);
  if (p.bike != null) { const b = BIKES[START[av].ebike ? 'ebike' : 'bmx'][p.bike]; grow(b[4], b[5], b[2], b[3]); grow(115, 160, 60, 42) } if (x1 <= x0) return { c: scrap, x: 0, y: 0, w: 1, h: 1 };
  const c = canvas(x1 - x0, y1 - y0), q = c.getContext('2d'), B = scrap.getContext('2d'), put = (q, [n, [x, y, w, h, X, Y]]) => q.drawImage(im[n], x, y, w, h, X, Y, w, h), is = (...l) => parts.filter(e => l.includes(e[2])); q.translate(-x0, -y0);
  B.clearRect(0, 0, 288, 224); is(bare).forEach(e => put(B, e));
  if (A.clear[i]) { B.globalCompositeOperation = 'destination-out'; for (const it of [pants, top, shoes]) if (it && !(it === top && bare !== 'body') && A.wipe[it.f] != null && get('clear' + A.wipe[it.f]).ok) put(B, ['clear' + A.wipe[it.f], A.clear[i]]); B.globalCompositeOperation = 'source-over' }
  for (const s of ['bottom', top?.set || 'top', 'shoe']) is(s).forEach(e => put(B, e));
  if (p.bike) bike(q, av, p.bike, f, paint); is('neck').forEach(e => put(q, e)); const cut = A.cut[i], head = () => is('head', E, H).forEach(e => put(q, e));
  if (cut) { q.drawImage(scrap, 0, 0); head(); q.drawImage(scrap, 0, cut, 288, 224 - cut, 0, cut, 288, 224 - cut) } else { head(); q.drawImage(scrap, 0, 0) }
  if (p.bike === 0) bike(q, av, 0, f, paint);            // riding toward us, the front wheel and handlebars are nearest
  const o = { c, x: x0 - 144, y: y0 - 200, w: c.width, h: c.height }; if (all) { kept.set(key, o); if (kept.size > 420) kept.delete(kept.keys().next().value) } return o;
}
// how far over the feet a rider reaches in a pose, hat and all, at the size it's drawn
const tall = (av, look, ...names) => Math.max(...names.map(n => { const p = POSES[n], r = read(av, look); return (200 - Math.min(...[A.head[p.i], r.hat && A['hat-' + av][p.i]].filter(Boolean).map(e => e[5]))) * p.k }));
// draws a rider standing at x, y. o: { look: their outfit's number, paint: their bike's color, flip, k: how big }
function draw(q, av, name, x, y, o = {}) {
  const f = frame(av, o.look, name, o.paint), k = (o.k || 1) * POSES[name].k; q.save(); q.translate(Math.round(x), Math.round(y)); q.scale(o.flip ? -k : k, k); q.imageSmoothingEnabled = true; q.imageSmoothingQuality = 'high'; q.drawImage(f.c, f.x, f.y); q.restore();
}
// just the face, filling a square s wide at x, y. Every head is centered on 144.5 with its chin at 105. The square is taken from there up to the top of the hair or the hat, so a tall hat makes the face a little smaller
function face(q, av, look, x, y, s) {
  const f = frame(av, look, 'front'); if (f.top == null) { f.top = 0; if (f.h > 1) { const d = f.c.getContext('2d').getImageData(0, 0, f.w, f.h).data; let i = 3; while (i < d.length && d[i] < 128) i += 4; f.top = Math.floor((i >> 2) / f.w) } }
  const w = Math.max(56, 108 - (f.top + f.y + 200) + 3), k = s / w; q.imageSmoothingEnabled = true; q.imageSmoothingQuality = 'high'; q.save(); q.beginPath(); q.rect(x, y, s, s); q.clip(); q.drawImage(f.c, x + (f.x - .5 + w / 2) * k, y + (f.y + 200 - 108 + w) * k, f.w * k, f.h * k); q.restore();
}
// each piece by itself, for the shop. Made by wearicons.py
const ICONS = {hoodie_charcoal:[0,0,75,54],hoodie_heather:[76,0,75,54],hoodie_navy:[152,0,75,54],hoodie_forest:[228,0,75,54],hoodie_crimson:[304,0,75,54],sunshirt_forest:[380,0,72,51],sunshirt_stone:[0,55,72,51],sunshirt_rust:[73,55,72,52],sunshirt_ocean:[146,55,72,51],long_sleeve_slate:[219,55,73,49],long_sleeve_forest:[293,55,73,49],cycle_long_sleeve_slate:[367,55,74,46],golf_long_sleeve_forest:[0,108,73,52],walk_tee_royal:[74,108,64,50],walk_tee_maroon:[139,108,64,49],walk_tee_gold:[204,108,64,50],golf_polo_navy:[269,108,63,52],golf_polo_crimson:[333,108,63,52],golf_polo_stone:[397,108,64,52],cycle_jersey_royal:[0,161,66,46],cycle_jersey_olive:[67,161,66,46],cycle_jersey_crimson_panel:[134,161,66,46],court_jersey_royal:[201,161,40,54],court_jersey_gold:[242,161,41,54],court_jersey_navy_panel:[284,161,40,54],court_jersey_slate:[325,161,41,53],court_jersey_crimson:[367,161,40,53],court_jersey_teal:[408,161,40,53],jeans_blue:[449,161,47,40],jeans_black:[0,216,47,40],sweatpants_charcoal:[48,216,47,41],sweatpants_heather:[96,216,47,41],sweatpants_navy:[144,216,47,41],sweatpants_forest:[192,216,47,41],sweatpants_crimson:[240,216,47,41],walk_joggers_navy:[288,216,47,42],full_joggers:[336,216,47,42],golf_trousers_charcoal:[384,216,47,42],cycle_full_tights:[432,216,45,42],field_cargo_olive:[0,259,48,42],field_cargo_sand:[49,259,48,42],cargo_charcoal:[98,259,48,42],court_shorts_navy:[147,259,49,32],court_shorts_maroon:[197,259,49,32],court_shorts_charcoal:[247,259,49,32],walk_shorts_slate:[297,259,49,32],walk_shorts_maroon:[347,259,49,30],golf_shorts_olive:[397,259,49,29],golf_shorts_navy:[447,259,49,29],cycle_shorts_navy:[0,302,49,34],cycle_shorts_slate:[50,302,49,33],walk_low_tops_crimson:[100,302,60,22],walk_low_tops_graphite:[161,302,60,22],walk_high_tops_royal:[222,302,60,24],high_top_trainers:[283,302,60,24],court_trainers_cobalt:[344,302,60,24],court_trainers_crimson:[405,302,60,24],court_trainers_graphite:[0,337,60,24],court_trainers_teal:[61,337,60,24],golf_trainers_navy:[122,337,60,22],golf_trainers_forest:[183,337,60,22],golf_trainers_copper:[244,337,60,22],cycle_shoes_azure:[305,337,60,22],cycle_shoes_graphite:[366,337,60,22],cycle_shoes_rust:[427,337,60,22],trail_boots:[0,362,60,26],trail_boots_graphite:[61,362,60,26],trail_boots_sand:[122,362,60,26],trail_boots_olive:[183,362,60,26],party_hat:[244,362,40,43],bucket_hat:[285,362,56,40],straw_hat:[342,362,58,37],cowboy_hat:[401,362,60,41],top_hat:[0,406,51,38],viking_helmet:[52,406,57,48],wizard_hat:[110,406,59,48],gold_crown:[170,406,47,36],santa_hat:[218,406,51,36],baseball_cap:[270,406,59,30],cycling_helmet:[330,406,54,33],golf_visor:[385,406,55,22],optical_glasses:[441,406,29,10],sunglasses:[471,406,29,10],wraparound_shades:[0,455,30,10],hoodie_sunset:[0,466,75,54],sweatpants_sunset:[76,466,47,41],high_tops_sunset:[124,466,60,24],hoodie_storm:[185,466,75,54],sweatpants_storm:[261,466,47,41],high_tops_storm:[309,466,60,24],hoodie_starlight:[370,466,75,54],sweatpants_starlight:[446,466,47,41],high_tops_starlight:[0,521,60,24],hoodie_gold:[61,521,75,54],sweatpants_gold:[137,521,47,41],high_tops_gold:[185,521,60,24],jersey_purple:[246,521,40,54]};
const icon = f => { const [x, y, w, h] = ICONS[f], c = canvas(w, h); c.getContext('2d').drawImage(im.icons, x, y, w, h, 0, 0, w, h); return c };
const all = () => [...TOPS, ...PANTS, ...SHOES, ...GLASSES].map(i => i.id);
return { here: () => Object.keys(im).filter(f => im[f].ok).map(f => 'wear/' + f), SLOTS, START, POSES, MAN, pack, read, worn, outfit, starter, first, get, need, frame, tall, draw, face, icon, all };
})();
