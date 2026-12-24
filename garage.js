// Everyone's garage: what can go in it, how it's shared, and the picture of the room. The walking and the windows are in game.js.
// Bought things are ids in owned (gd = things, gw = walls, gf = floors). What's in use is equip.gar, "wall.floor.things put away".
// Friends see it through four numbers in the player's public record (board.js, x.gar1 to gar4), so it can be visited when its owner is away.
const Garage = (() => {
const THINGS = [
  { n: 'Lake Poster', pic: 'poster', cost: 80, about: 'Sunset over the lake.' }, { n: 'String Lights', pic: 'lights', cost: 120, about: 'Warm bulbs all along the ceiling.' }, { n: 'Rug', pic: 'rug', cost: 150, about: 'Red, with a yellow border.' }, { n: 'Dartboard', pic: 'darts', cost: 200, about: 'With two darts, ready to throw.' },
  { n: 'Radio', pic: 'radio', cost: 250, about: 'It never stops playing.' }, { n: 'Mini Hoop', pic: 'hoop', cost: 300, about: 'For practice between games.' }, { n: 'Couch', pic: 'couch', cost: 500, about: 'Soft and blue, with two yellow pillows.' }, { n: 'Neon Sign', pic: 'neon', cost: 800, about: 'GRANDVIEW, in lights.' },
  { n: 'Fish Tank', pic: 'tank', cost: 1200, about: 'Two swimmers that never need feeding.' }, { n: 'Arcade Machine', pic: 'arcade', cost: 2000, about: 'It plays a tiny fishing game.' }
];
const WALLS = [{ n: 'Plywood', cost: 0, c: ['#b98a55', '#a87a48', '#c99a63'] }, { n: 'Clean White', cost: 100, c: ['#dfe3ea', '#cdd3de', '#eef1f6'] }, { n: 'Sky Blue', cost: 150, c: ['#6fa8dc', '#5f98cd', '#83b8e8'] }, { n: 'Red Brick', cost: 350, c: ['#a8503f', '#7f3a2e', '#bb6350'], brick: 1 }, { n: 'Forest Green', cost: 400, c: ['#3c7a4b', '#326a40', '#4a8c5a'] }, { n: 'Outer Space', cost: 1500, c: ['#1b1740', '#151233', '#241f55'], stars: 1 }];
const FLOORS = [{ n: 'Concrete', cost: 0, c: ['#8d93a1', '#838998'] }, { n: 'Wood Planks', cost: 200, c: ['#a5673a', '#94592f'], plank: 1 }, { n: 'Checkered', cost: 400, c: ['#e8ecf4', '#2a2d3a'], check: 1 }, { n: 'Gold Tiles', cost: 2500, c: ['#ffd23e', '#e0ae22'], check: 1 }];
const W = 970, WALL = 130, FEET = 163, DOOR = 98;        // the room's width, where the wall meets the floor, where feet go and where you come in. In room dots, each about 3 pixels on screen
const bits = (n, at, len) => Math.floor(n / 2 ** at) % 2 ** len, pack = a => a.reduce((s, on, i) => s + (on ? 2 ** i : 0), 0), unpack = (n, len) => Array.from({ length: len }, (_, i) => bits(n, i, 1) === 1);
// the save: what's in use. Anything odd falls back to plain
function mine(p) { const own = id => id.endsWith('0') && id[1] !== 'd' || p.owned.includes(id), [w, f, off] = String(p.equip.gar || '').split('.').map(Number); return { wall: WALLS[w] && own('gw' + w) ? w : 0, floor: FLOORS[f] && own('gf' + f) ? f : 0, off: off > 0 ? off : 0, things: THINGS.map((_, i) => own('gd' + i) && !bits(off || 0, i, 1)) } }
const all = () => [['gd', THINGS], ['gw', WALLS], ['gf', FLOORS]].flatMap(([k, l]) => l.map((it, i) => it.cost ? k + i : '')).filter(Boolean);
const keep = (w, f, off) => `${w}.${f}.${off}`;
// what goes in the public record, and back again
function share(p, paint, hat) { const m = mine(p), has = l => pack(l.map(i => p.owned.includes(i.id))); return { gar1: pack(m.things) + m.wall * 2 ** 12 + m.floor * 2 ** 16, gar2: has(PAINTS) + has(HATS) * 2 ** 14 + paint * 2 ** 28 + hat * 2 ** 33, gar3: Math.floor(+p.equip.found || 0) % 2 ** 15, gar4: kit(p) } }
function read(x) { const a = x.gar1?.v || 0, b = x.gar2?.v || 0, w = bits(a, 12, 4), f = bits(a, 16, 4), p = bits(b, 28, 5), h = bits(b, 33, 5); return { things: unpack(a, THINGS.length), wall: WALLS[w] ? w : 0, floor: FLOORS[f] ? f : 0, paints: unpack(b, PAINTS.length), hats: unpack(bits(b, 14, 14), HATS.length), found: unpack(x.gar3?.v || 0, Finds.KINDS.length), rack: rack(x.gar4?.v || 0), paint: PAINTS[p - 1] ? p : 0, hat: HATS[h - 1] ? h : 0 } }
// the gear rack: gar4 is the poles owned, the reels owned, and one more than the number of the pole and the reel in use
const kit = p => { const no = (l, id) => l.findIndex(i => i.id === id) + 1, has = l => pack(l.map(i => p.owned.includes(i.id))); return has(RODS) + has(REELS) * 2 ** 14 + no(RODS, p.equip.pole) * 2 ** 28 + no(REELS, p.equip.reel) * 2 ** 32 };
const rack = v => ({ poles: unpack(v, RODS.length), reels: unpack(bits(v, 14, 14), REELS.length), pole: bits(v, 28, 4) - 1, reel: bits(v, 32, 4) - 1 });
// where each one hangs, in room dots: x, y, width, height. Poles stand in a row, reels sit on three shelves
const RACK = 482, HANGS = [...RODS.map((r, i) => ({ kind: 'pole', i, x: RACK + 5 + i * 8.6, y: 22, w: 8.6, h: 100 })), ...REELS.map((r, i) => ({ kind: 'reel', i, x: RACK + 104 + i % 4 * 17, y: 30 + (i / 4 | 0) * 30, w: 17, h: 24 }))];
// what's hanging at a spot on the wall, and what someone who taps there gets
const hangs = (d, x, y) => HANGS.find(s => x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h && d.rack[s.kind + 's'][s.i] && d.rack[s.kind] !== s.i);
// a number for each garage, so riders can tell who's in the same one
const door = uid => { let h = 7; for (const c of uid) h = (h * 31 + c.charCodeAt(0)) % 4294967291; return h };

// a bike with nobody on it, 48 by 31 dots
const bikes = {};
function bike(av, paint) {
  return bikes[av + paint] ??= (() => {
    const c = document.createElement('canvas'), q = c.getContext('2d'); c.width = 48; c.height = 31; const dot = (x, y, w, h, k) => { q.fillStyle = k; q.fillRect(x, y, w, h) };
    const line = (x0, y0, x1, y1, k, s) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) dot(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), s, s, typeof k === 'function' ? k(i / n) : k) };
    const ring = (cx, cy, r, k, s) => { for (let a = 0; a < 64; a++) dot(Math.round(cx + Math.cos(a / 32 * Math.PI) * r), Math.round(cy + Math.sin(a / 32 * Math.PI) * r), s, s, k) };
    const p = PAINTS[paint - 1]?.c, own = { cj: '#3a4048', cole: '#4a34d8', erick: '#ffc21e' }[av] || '#3b6fc4', col = p === 'rainbow' ? t => `hsl(${Math.round(t * 300)} 95% 60%)` : p || own, K = '#141224';
    for (const x of [10, 36]) { ring(x, 20, 8.5, K, 2); ring(x, 20, 6.5, av === 'erick' ? '#ffd23e' : '#97a1b5', 1); for (const [a, b] of [[0, 1], [1, 0], [.7, .7], [.7, -.7]]) line(x - a * 5 | 0, 20 - b * 5 | 0, x + a * 5 | 0, 20 + b * 5 | 0, '#c4c9d666', 1); dot(x - 1, 19, 3, 3, K); if (av === 'cj' && x === 10) { dot(x - 3, 17, 7, 7, K); dot(x - 2, 18, 5, 5, '#c4c9d6') } }
    const tubes = [[10, 20, 17, 10], [10, 20, 22, 20], [17, 10, 22, 20], [17, 10, 32, 9], [22, 20, 32, 10], [31, 6, 36, 20]]; for (const t of tubes) line(t[0] - 1, t[1] - 1, t[2] - 1, t[3] - 1, K, 4); for (const t of tubes) line(...t, col, 2);
    dot(12, 5, 11, 4, K); dot(13, 6, 9, 2, '#6d4020'); dot(28, 2, 10, 4, K); dot(29, 3, 8, 2, '#c4c9d6'); dot(20, 18, 6, 6, K); dot(21, 19, 4, 4, '#97a1b5'); line(23, 21, 27, 25, K, 2); dot(26, 25, 5, 2, K);
    if (av === 'cj') { line(24, 12, 29, 13, K, 5); line(25, 13, 28, 13, '#58c470', 2) } return c;
  })();
}
// the room. o: ctx q, X and Y where the wall's foot starts on screen, z pixels per dot, d what's in it (read plus cups, races, tricks, fish, slots, found, av), T the time, h how far down the floor goes, art for hats, fish and finds, own: is it mine
function draw({ q, X, Y, z, d, T, h, art, own }) {
  const R = (x, y, w, H, c) => { const a = Math.round(X + x * z), b = Math.round(Y + (y - WALL) * z); q.fillStyle = c; q.fillRect(a, b, Math.round(X + (x + w) * z) - a, Math.round(Y + (y + H - WALL) * z) - b) }, B = (x, y, w, H, c) => { R(x - 1, y - 1, w + 2, H + 2, '#141224'); R(x, y, w, H, c) };
  const pic = (im, x, y, w, H) => q.drawImage(im, Math.round(X + x * z), Math.round(Y + (y - WALL) * z), Math.round(w * z), Math.round(H * z)), say = (s, x, y, size, c, al = 'center') => { q.font = `400 ${Math.round(size * z)}px 'Jersey 20','Trebuchet MS',sans-serif`; q.textAlign = al; q.lineJoin = 'round'; q.lineWidth = size * z / 5; q.strokeStyle = '#141224'; q.strokeText(s, X + x * z, Y + (y - WALL) * z); q.fillStyle = c; q.fillText(s, X + x * z, Y + (y - WALL) * z) };
  // one of the decorations from img/decor.webp, w dots wide. a: how bright, H: how high when it isn't the picture's own shape
  const put = (k, x, y, w, a = 1, H = w * DECORART[k][3] / DECORART[k][2]) => { q.save(); q.globalAlpha = a; q.imageSmoothingEnabled = true; q.imageSmoothingQuality = 'high'; q.drawImage(art.decor(), ...DECORART[k], X + x * z, Y + (y - WALL) * z, w * z, H * z); q.restore() };
  const top = Math.min(0, WALL - Y / z), wl = WALLS[d.wall], fl = FLOORS[d.floor], deep = h / z; q.imageSmoothingEnabled = false;
  // wall
  // one of Erick's walls or floors from img/room.webp, repeated over a w by H part of the room. up: count its rows from the bottom
  const tile = (a, y, H, up) => { const [sx, sy, sw, sh, wide] = a, tall = wide * sh / sw, im = art.room(); q.save(); q.beginPath(); q.rect(Math.round(X), Math.round(Y + (y - WALL) * z), Math.round(W * z), Math.ceil(H * z)); q.clip(); q.imageSmoothingEnabled = true; q.imageSmoothingQuality = 'high';
    for (let r = 0; r * tall < H; r++) for (let c = -1; c * wide < W; c++) { const x0 = X + (c * wide + (up ? 0 : r * .37 % 1 * wide * (a.loose || 0))) * z, y0 = Y + ((up ? y + H - (r + 1) * tall : y + r * tall) - WALL) * z, x1 = Math.round(x0), y1 = Math.round(y0), x2 = Math.round(x0 + wide * z), y2 = Math.round(y0 + tall * z); if (x2 > 0 && x1 < q.canvas.width) q.drawImage(im, sx, sy, sw, sh, x1, y1, x2 - x1, y2 - y1) } q.restore() };
  tile(ROOMART.w[d.wall], top, WALL - top, true);
  if (wl.stars) for (let i = 0; i < 40; i++) { const x = i * 83 % W, y = WALL - 4 - i * 47 % (WALL - top - 6), tw = Math.sin(T * 2 + i); if (tw > .5) { R(x, y, 1, 1, '#ffffff'); if (tw > .9) { R(x - 1, y, 3, 1, '#ffffff66'); R(x, y - 1, 1, 3, '#ffffff66') } } }
  if (top < -8) { for (let x = 20; x < W; x += 80) R(x, top, 5, 8 - top - 8, '#6d4020'); R(0, -8, W, 7, '#6d4020'); R(0, -8, W, 1, '#8a5a2c') }
  R(0, WALL - 5, W, 5, '#141224'); R(0, WALL - 4, W, 3, '#f0e4cc');
  // floor
  { const a = ROOMART.f[d.floor]; a.loose = fl.check ? 0 : 1; tile(a, WALL, deep) }
  R(0, WALL, W, 2, '#14122455');
  // the roll-up door you came in by
  B(12, 44, 80, WALL - 44, '#e6eaf2'); for (let y = 44; y < WALL; y += 14) { R(12, y, 80, 1, '#aeb6c8'); R(12, y + 1, 80, 1, '#ffffff') } for (let i = 0; i < 4; i++) { B(17 + i * 19, 49, 12, 6, '#5fa8ec'); R(18 + i * 19, 50, 4, 2, '#bfe2ff') } R(48, 112, 8, 2, '#141224');
  // trophies
  for (const y of [66, 98]) { B(102, y, 66, 3, '#a5673a'); R(102, y, 66, 1, '#c98d58') }
  const cup = (x, y, n, a, b, label) => { const on = n > 0; for (const [i, w] of [[0, 14], [1, 14], [2, 14], [3, 12], [4, 12], [5, 10], [6, 8], [7, 4], [8, 4], [9, 8], [10, 12]].entries()) { const Q = w[1]; R(x - Q / 2 - 1, y - 12 + i, Q + 2, 1, '#141224'); R(x - Q / 2, y - 12 + i, Q, 1, on ? i > 8 ? '#6d4020' : a : '#14122466') } if (on) { R(x - 5, y - 12, 2, 5, '#ffffffaa'); R(x + 3, y - 12, 3, 6, b); say(n.toLocaleString('en-US'), x, y + 11, 9, '#fff3d6') } else say(label, x, y - 16, 6, '#fff3d6') };
  cup(118, 66, d.cups, '#ffd23e', '#d79a1c', 'Cup'); cup(150, 66, d.races, '#dfe5f0', '#97a1b5', 'Race'); cup(134, 98, d.tricks, '#e09a5a', '#a8683a', 'Tricks');
  // fish on the wall
  for (let i = 0; i < 6; i++) { const x = 180 + i % 3 * 33, y = 28 + (i / 3 | 0) * 33, f = d.fish[i]; if (i < d.slots) { B(x, y, 29, 20, '#8a5a2c'); R(x, y, 29, 2, '#b07a44'); R(x + 1, y + 18, 27, 2, '#6d4020'); if (f) { art.fish(f.k, X + (x + 14.5) * z, Y + (y + 10 - WALL) * z, 25 * z, 17 * z); say(f.lb.toFixed(1) + ' lb', x + 14.5, y + 29, 7.5, '#fff3d6') } } else if (own) { R(x, y, 29, 1, '#14122444'); R(x, y + 19, 29, 1, '#14122444'); R(x, y, 1, 20, '#14122444'); R(x + 28, y, 1, 20, '#14122444') } }
  // hats on their pegs
  { const l = d.hats.map((on, i) => on ? i : -1).filter(i => i >= 0).slice(0, 8); if (l.length) { B(178, 107, 98, 2, '#6d4020'); l.forEach((i, k) => { const m = art.hat(i), w = Math.min(12, m.width * 11 / m.height), H = w * m.height / m.width; pic(m, 184 + k * 12 - w / 2, 107 - H, w, H) }) } }
  const on = d.things;
  if (on[0]) put('poster', 284, 38, 33);
  // the workbench, always there
  B(284, 98, 64, 5, '#c98d58'); R(286, 104, 5, WALL - 104, '#6d4020'); R(341, 104, 5, WALL - 104, '#6d4020'); B(292, 110, 48, 12, '#a5673a'); R(292, 115, 48, 1, '#6d4020'); B(326, 89, 14, 8, '#dd1322'); R(330, 86, 6, 2, '#141224'); R(326, 92, 14, 1, '#8e1420');
  if (on[4]) { put('radio', 288, 76, 37); for (const i of [0, 1]) { const t = (T * .4 + i * .5) % 1; put('note' + (i + 1), 322 + i * 4 + Math.sin(T * 3 + i) * 2, 76 - t * 16, 5, Math.sin(t * Math.PI)) } }
  if (on[3]) put('darts', 319, 47, 36);
  if (on[7]) put('neon', 314, 19, 74, Math.sin(T * 1.7) > -.96 ? 1 : .4);
  if (on[5]) put('hoop', 360, 48, 29);
  if (on[9]) put('arcade', 345, 82, 45);
  // the shelf for things found around the maps
  for (const y of [56, 78, 100]) { B(394, y, 76, 2, '#a5673a'); R(394, y, 76, 1, '#c98d58') } R(392, 36, 2, 68, '#6d4020'); R(470, 36, 2, 68, '#6d4020'); art.finds?.(d.found, (im, i) => { const k = 13 / Math.max(im.width, im.height); pic(im, 398 + i % 5 * 15 + (13 - im.width * k) / 2, [56, 78, 100][i / 5 | 0] - 1 - im.height * k, im.width * k, im.height * k) });
  if (on[8]) { put('tank', 396, 105, 48); for (let i = 0; i < 5; i++) { const t = (T * .3 + i * .21) % 1; R(406 + i * 15 % 28 + Math.sin(T * 2 + i), 130 - t * 14, 1, 1, '#d8f3ff') } }
  // the rack for poles and reels. What's in use is out with its owner, so only its shadow is left
  { const x = RACK; B(x, 18, 99, 108, '#8a5a2c'); for (let i = 0; i < 6; i++) R(x, 18 + i * 18, 99, 1, '#75491f'); for (const y of [36, 104]) { B(x, y, 99, 5, '#a5673a'); R(x, y, 99, 1, '#c98d58') } B(x, 120, 99, 6, '#a5673a'); R(x, 120, 99, 1, '#c98d58');
    say('REELS', x + 139, 126.5, 7, '#ffd23e'); say('POLES', x + 49, 126, 7, '#ffd23e'); for (const y of [54, 84, 114]) { B(x + 104, y, 70, 3, '#a5673a'); R(x + 104, y, 70, 1, '#c98d58') }
    for (const s of HANGS) if (d.rack[s.kind + 's'][s.i]) { const out = d.rack[s.kind] === s.i; q.save(); q.imageSmoothingEnabled = true; q.imageSmoothingQuality = 'high'; art.gear(s.kind, s.i, X + (s.x + s.w / 2) * z, Y + (s.y + s.h - WALL) * z, (s.kind === 'pole' ? 92 : 16) * z, out); q.restore() }
    for (const y of [36, 104]) for (let i = 0; i < RODS.length; i++) if (d.rack.poles[i] && d.rack.pole !== i) R(HANGS[i].x + 1.6, y + 2, 5.4, 1.4, '#141224') }
  if (on[1]) for (let i = 0; i * 66 < W; i++) put('lights', i * 66 - 3, 0, 72, .9 + Math.sin(T * 2 + i * 2) * .1);
  // the bikes: every color that's owned, five at a time
  const l = d.paints.map((p, i) => p ? i + 1 : 0).filter(p => p && p !== d.paint).reverse().slice(0, 4); l.forEach((p, i) => { R(112 + i * 43, 138, 38, 2, '#14122444'); pic(bike(d.av, p), 106 + i * 43, 109, 48, 31) });
  if (on[2]) put('rug', 146, 142, 104, 1, 38);
  if (on[6]) put('couch', 276, 111, 73);
  R(28, 152, 52, 2, '#14122455'); pic(bike(d.av, d.paint), 29, 122, 48, 31); R(48, 150, 9, 3, '#141224');
}
return { RACK, HANGS, hangs, THINGS, WALLS, FLOORS, W, WALL, FEET, DOOR, bits, mine, all, keep, share, read, door, bike, draw };
})();
