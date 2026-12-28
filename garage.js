// Everyone's garage: what can go in it, how it's shared, and the picture of the room. How a room is seen is in rooms.js, and the walking and the windows are in game.js.
// Bought things are ids in owned (gd = things, gw = walls, gf = floors). What's in use is equip.gar, "wall.floor.things put away".
// Friends see it through four numbers in the player's public record (board.js, x.gar1 to gar4), so it can be visited when its owner is away.
const Garage = (() => {
const THINGS = [
  { n: 'Lake Poster', pic: 'poster', cost: 80, about: 'Sunset over the lake.' }, { n: 'String Lights', pic: 'lights', cost: 120, about: 'Warm bulbs all along the ceiling.' }, { n: 'Rug', pic: 'rug', cost: 150, about: 'Red, with a yellow border.' }, { n: 'Dartboard', pic: 'darts', cost: 200, about: 'Play 301, 501 and Cricket 200 right here, with friends or the computer.' },
  { n: 'Radio', pic: 'radio', cost: 250, about: 'It never stops playing.' }, { n: 'Mini Hoop', pic: 'hoop', cost: 300, about: 'For practice between games.' }, { n: 'Couch', pic: 'couch', cost: 500, about: 'Soft and blue, with two yellow pillows.' }, { n: 'Neon Sign', pic: 'neon', cost: 800, about: 'GRANDVIEW, in lights.' },
  { n: 'Fish Tank', pic: 'tank', cost: 1200, about: 'Two swimmers that never need feeding.' }, { n: 'Arcade Machine', pic: 'arcade', cost: 2000, about: 'It plays a tiny fishing game.' }
];
const WALLS = [{ n: 'Plywood', cost: 0, c: ['#b98a55', '#a87a48', '#c99a63'] }, { n: 'Clean White', cost: 100, c: ['#dfe3ea', '#cdd3de', '#eef1f6'] }, { n: 'Sky Blue', cost: 150, c: ['#6fa8dc', '#5f98cd', '#83b8e8'] }, { n: 'Red Brick', cost: 350, c: ['#a8503f', '#7f3a2e', '#bb6350'], brick: 1 }, { n: 'Forest Green', cost: 400, c: ['#3c7a4b', '#326a40', '#4a8c5a'] }, { n: 'Outer Space', cost: 1500, c: ['#1b1740', '#151233', '#241f55'], stars: 1 }];
const FLOORS = [{ n: 'Concrete', cost: 0, c: ['#8d93a1', '#838998'] }, { n: 'Wood Planks', cost: 200, c: ['#a5673a', '#94592f'], plank: 1 }, { n: 'Checkered', cost: 400, c: ['#e8ecf4', '#2a2d3a'], check: 1 }, { n: 'Gold Tiles', cost: 2500, c: ['#ffd23e', '#e0ae22'], check: 1 }];
const W = 680, D = 350, WALL = Rooms.WALL;
const bits = (n, at, len) => Math.floor(n / 2 ** at) % 2 ** len, pack = a => a.reduce((s, on, i) => s + (on ? 2 ** i : 0), 0), unpack = (n, len) => Array.from({ length: len }, (_, i) => bits(n, i, 1) === 1);
// the save: what's in use. Anything odd falls back to plain
function mine(p) { const own = id => id.endsWith('0') && id[1] !== 'd' || p.owned.includes(id), [w, f, off] = String(p.equip.gar || '').split('.').map(Number); return { wall: WALLS[w] && own('gw' + w) ? w : 0, floor: FLOORS[f] && own('gf' + f) ? f : 0, off: off > 0 ? off : 0, things: THINGS.map((_, i) => own('gd' + i) && !bits(off || 0, i, 1)) } }
const all = () => [['gd', THINGS], ['gw', WALLS], ['gf', FLOORS]].flatMap(([k, l]) => l.map((it, i) => it.cost ? k + i : '')).filter(Boolean);
const keep = (w, f, off) => `${w}.${f}.${off}`;
// what goes in the public record, and back again
function share(p, paint, hat) { const m = mine(p), has = l => pack(l.map(i => i.free || p.owned.includes(i.id))); return { gar1: pack(m.things) + m.wall * 2 ** 12 + m.floor * 2 ** 16, gar2: has(PAINTS) + has(HATS) * 2 ** 14 + paint * 2 ** 28 + hat * 2 ** 33, gar3: Math.floor(+p.equip.found || 0) % 2 ** 15, gar4: kit(p) } }
function read(x) { const a = x.gar1?.v || 0, b = x.gar2?.v || 0, w = bits(a, 12, 4), f = bits(a, 16, 4), p = bits(b, 28, 5), h = bits(b, 33, 5); return { things: unpack(a, THINGS.length), wall: WALLS[w] ? w : 0, floor: FLOORS[f] ? f : 0, paints: unpack(b, PAINTS.length), hats: unpack(bits(b, 14, 14), HATS.length), found: unpack(x.gar3?.v || 0, Finds.KINDS.length), rack: rack(x.gar4?.v || 0), paint: PAINTS[p - 1] ? p : 0, hat: HATS[h - 1] ? h : 0 } }
// the gear rack: gar4 is the poles owned, the reels owned, and one more than the number of the pole and the reel in use
const kit = p => { const no = (l, id) => l.findIndex(i => i.id === id) + 1, has = l => pack(l.map(i => p.owned.includes(i.id))); return has(RODS) + has(REELS) * 2 ** 14 + no(RODS, p.equip.pole) * 2 ** 28 + no(REELS, p.equip.reel) * 2 ** 32 };
const rack = v => ({ poles: unpack(v, RODS.length), reels: unpack(bits(v, 14, 14), REELS.length), pole: bits(v, 28, 4) - 1, reel: bits(v, 32, 4) - 1 });
// where each one hangs, in room dots: x, y, width, height. Poles stand in a row, reels sit on three shelves
const RACK = 400, HANGS = [...RODS.map((r, i) => ({ kind: 'pole', i, x: RACK + 5 + i * 8.6, y: 22, w: 8.6, h: 100 })), ...REELS.map((r, i) => ({ kind: 'reel', i, x: RACK + 104 + i % 4 * 17, y: 30 + (i / 4 | 0) * 30, w: 17, h: 24 }))];
// what's hanging at a spot on the wall, and what someone who taps there gets
const hangs = (d, x, y) => HANGS.find(s => x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h && d.rack[s.kind + 's'][s.i] && d.rack[s.kind] !== s.i);
// a number for each garage, so riders can tell who's in the same one
const door = uid => { let h = 7; for (const c of uid) h = (h * 31 + c.charCodeAt(0)) % 4294967291; return h };

// a parked bike, with its frame painted. CJ's is electric. The wheels, seat and grips keep their own colors
const bikes = {};
function bike(av, paint, im) {
  return bikes[av + paint] ??= (() => {
    const k = av === 'cj' ? 'ebike' : 'bike', [X, Y, w, h] = FURNISH[k], [FX, FY] = FURNISH[k + 'f'], c = document.createElement('canvas'), f = document.createElement('canvas'), q = c.getContext('2d'), r = f.getContext('2d'); c.width = f.width = w; c.height = f.height = h; q.drawImage(im, X, Y, w, h, 0, 0, w, h);
    let col = PAINTS[paint - 1]?.c || ({ cj: '', cole: '#4a34d8', erick: '#ffc21e' }[av] ?? '#3b6fc4'); if (!col) return c;
    if (col === 'rainbow') { col = r.createLinearGradient(w * .2, 0, w * .82, 0); for (let i = 0; i < 7; i++) col.addColorStop(i / 6, `hsl(${i * 50} 95% 60%)`) }
    r.fillStyle = col; r.fillRect(0, 0, w, h); r.globalCompositeOperation = 'multiply'; r.drawImage(im, FX, FY, w, h, 0, 0, w, h); r.globalCompositeOperation = 'destination-in'; r.drawImage(im, FX, FY, w, h, 0, 0, w, h); q.drawImage(f, 0, 0); return c;
  })();
}
// the dark outline of a trophy that isn't won yet
const shades = {};
const shade = (k, im) => shades[k] ??= (() => { const [x, y, w, h] = FURNISH[k], c = document.createElement('canvas'), q = c.getContext('2d'); c.width = w; c.height = h; q.drawImage(im, x, y, w, h, 0, 0, w, h); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#14122466'; q.fillRect(0, 0, w, h); return c })();
// the rack for poles and reels, x dots along the wall. rack: which are there, and which are in use: those are out with their owner, so only their shadow is left
function hang(p, x, rack, art) {
  const { R, B, say } = p; B(x, 18, 99, 108, '#a86420'); for (let i = 0; i < 6; i++) R(x, 18 + i * 18, 99, 1, '#8d5018'); for (const y of [36, 104]) { B(x, y, 99, 5, '#d6862f'); R(x, y, 99, 1, '#f2b257') } B(x, 120, 99, 6, '#d6862f'); R(x, 120, 99, 1, '#f2b257');
  say('REELS', x + 139, 126.5, 7, '#ffd23e'); say('POLES', x + 49, 126, 7, '#ffd23e'); for (const y of [54, 84, 114]) { B(x + 104, y, 70, 3, '#d6862f'); R(x + 104, y, 70, 1, '#f2b257') }
  const at = s => s.x - RACK + x; p.q.imageSmoothingEnabled = true; p.q.imageSmoothingQuality = 'high'; for (const s of HANGS) if (rack[s.kind + 's'][s.i]) art.gear(p.q, s.kind, s.i, p.X + (at(s) + s.w / 2) * p.z, p.Y + (s.y + s.h - WALL) * p.z, (s.kind === 'pole' ? 92 : 16) * p.z, rack[s.kind] === s.i);
  for (const y of [36, 104]) for (let i = 0; i < RODS.length; i++) if (rack.poles[i] && rack.pole !== i) R(at(HANGS[i]) + 1.6, y + 2, 5.4, 1.4, '#141224');
}
// The room, as rooms.js wants it. d: what's in it (read plus cups, races, tricks, fish, slots, tank, swim, av and own: is it mine). art.im is every picture, and art also draws hats, fish and finds. Both are given by game.js
const art = { im: {} }, deco = (p, k, x, y, w) => p.pic(art.im.decor, DECORART[k], x, y, w), wood = (p, k, x, y, w, H) => p.pic(art.im.furnish, FURNISH[k], x, y, w, H), TANKX = Aquarium.MID, TANKZ = 215, stretched = Rooms.stretched;
const room = { id: 'garage', W, D, door: [14, 96], start: [55, 52], tree: [652, 40],
  floor(d) { const box = ROOMART.f[d.floor]; return { im: art.im.room, box, wide: box[4], loose: !FLOORS[d.floor].check } }, walls: d => [[art.im.room, ROOMART.w[d.wall], ROOMART.w[d.wall][4], WALL]],
  key: d => JSON.stringify([d.wall, d.floor, d.things, d.cups, d.races, d.tricks, d.fish, d.slots, d.hats, d.found, d.rack, d.own]),
  back(p, d) {
    const on = d.things; wood(p, 'door', 14, WALL - 82, 82, 82);
    wood(p, 'shelf', 112, 86, 74); [['cup', d.cups, 'Cup'], ['race', d.races, 'Race'], ['tricks', d.tricks, 'Tricks']].forEach(([k, n, label], i) => { const b = FURNISH[k], x = 125.5 + i * 23.5, w = 22 * b[2] / 151, H = w * b[3] / b[2]; n > 0 ? wood(p, k, x - w / 2, 88 - H, w, H) : p.pic(shade(k, art.im.furnish), null, x - w / 2, 88 - H, w, H); p.say(n > 0 ? n.toLocaleString('en-US') : label, x, 104.5, n > 0 ? 8 : 6.5) });
    if (on[3]) deco(p, 'darts', 222, 46, 38);
    wood(p, 'finds', 302, 30, 80); d.found.forEach((has, i) => { if (!has) return; const m = art.find(i), k = 11.6 / Math.max(m.width, m.height), w = m.width * k, H = m.height * k; p.pic(m, null, 313.6 + i % 5 * 11.8 + (11.6 - w) / 2, [55.8, 76.3, 98][i / 5 | 0] - H, w, H) });
    hang(p, RACK, d.rack, art);
  },
  // the biggest fish, and the hats on their pegs
  left(p, d) {
    const whole = p, q = p.q; for (let i = 0; i < 6; i++) { const x = -23, y = 18 + (i / 3 | 0) * 44, f = d.fish[i]; p = stretched(q, whole, 46 + i % 3 * 70, 1.45); if (i < d.slots) { wood(p, 'plaque', x, y, 46); if (f) { art.fish(q, f.k, p.X + (x + 23) * p.z, p.Y + (y + 12 - WALL) * p.z, 37 * p.z, 20 * p.z); p.say(f.lb.toFixed(1) + ' lb', x + 23, y + 36, 10) } } else if (d.own) for (const [a, b, w, h] of [[0, 0, 44, 1], [0, 25, 44, 1], [0, 0, 1, 26], [43, 0, 1, 26]]) p.R(x + a, y + b, w, h, '#14122444'); q.restore() }
    p = whole; const l = d.hats.map((on, i) => on ? i : -1).filter(i => i >= 0), step = 108 / Math.max(6, l.length); if (l.length) { wood(p, 'pegs', 224, 52, 112); l.forEach((i, k) => { const m = art.hat(i), w = Math.min(step, m.width * 16 / m.height), H = w * m.height / m.width; p.pic(m, null, 226 + (k + .5) * step - w / 2, 55 - H, w, H) }) }
  },
  right(p, d) { if (d.things[0]) deco(p, 'poster', 78, 30, 54); if (d.things[5]) deco(p, 'hoop', 200, 28, 46) },
  flat: d => d.things[2] ? [{ im: art.im.decor, box: DECORART.rug, at: [150, 330, 150, 262] }] : [],
  live(p, d, T) {
    if (d.things[1]) for (let i = 0; i * 66 < W; i++) { p.q.save(); p.q.globalAlpha = .9 + Math.sin(T * 2 + i * 2) * .1; if (i * 66 + 69 > W) { p.q.beginPath(); p.q.rect(p.X, 0, W * p.z, p.Y); p.q.clip() } deco(p, 'lights', i * 66 - 3, 1, 72); p.q.restore() }
    if (d.things[7]) { p.q.globalAlpha = Math.sin(T * 1.7) > -.96 ? 1 : .4; deco(p, 'neon', 205, 13, 74); p.q.globalAlpha = 1 }
    if (WALLS[d.wall].stars) for (let i = 0; i < 30; i++) { const x = i * 83 % W, y = 4 + i * 47 % 36, tw = Math.sin(T * 2 + i); if (tw > .5) { p.R(x, y, 1, 1, '#ffffff'); if (tw > .9) { p.R(x - 1, y, 3, 1, '#ffffff66'); p.R(x, y - 1, 1, 3, '#ffffff66') } } }
  },
  things(d) {
    const on = d.things, tw = Aquarium.TANKS[d.tank].w, l = [];
    l.push({ x: 241, z: 22, w: 74, tall: 45, solid: [204, 278, 0, 22], draw(p, T) { wood(p, 'bench', 204, 85, 74); if (on[4]) { deco(p, 'radio', 214, 72, 37); for (const i of [0, 1]) { const t = (T * .4 + i * .5) % 1; p.q.globalAlpha = Math.sin(t * Math.PI); deco(p, 'note' + (i + 1), 250 + i * 4 + Math.sin(T * 3 + i) * 2, 72 - t * 16, 5); p.q.globalAlpha = 1 } } } });
    if (on[9]) l.push({ x: 600, z: 22, w: 45, tall: 52, solid: [578, 622, 0, 22], draw: p => deco(p, 'arcade', 577, 78, 46) });
    if (on[6]) l.push({ x: 240, z: 192, w: 92, tall: 45, solid: [194, 286, 178, 193], draw: p => deco(p, 'couch', 194, 85, 92) });
    if (on[8]) l.push({ x: 630, z: 300, w: 56, tall: 38, solid: [602, 658, 290, 301], draw(p, T) { deco(p, 'tank', 602, 92, 56); for (let i = 0; i < 5; i++) { const t = (T * .3 + i * .21) % 1; p.R(614 + i * 17 % 32 + Math.sin(T * 2 + i), 121 - t * 16, 1, 1, '#d8f3ff') } } });
    l.push({ x: TANKX, z: TANKZ, w: tw + 10, tall: 104, solid: [TANKX - tw / 2 - 5, TANKX + tw / 2 + 5, TANKZ - 26, TANKZ], draw: (p, T, me) => Aquarium.draw({ q: p.q, X: p.X, Y: p.Y - 8 * p.z, z: p.z, d, T, art, near: me && byTank(d, me.x, me.z) ? me.x : 0 }) });
    // the bikes: the one in use first, then every other color that's owned, up to four
    [d.paint, ...d.paints.map((p, i) => p ? i + 1 : 0).filter(p => p && p !== d.paint).reverse().slice(0, 4)].forEach((n, i) => { const z = 92 + i * 50, w = d.av === 'cj' ? 62 : 58; l.push({ x: 48, z, w: 56, tall: 34, solid: [20, 76, z - 9, z + 1], draw(p) { const im = bike(d.av, n, art.im.furnish); p.pic(im, null, 48 - w / 2, WALL - w * im.height / im.width, w) } }) });
    return l;
  },
  spots(d) {
    const l = [{ id: 'out', box: [14, 96, 0, 8], b: 'Leave', pic: 'door' }, { id: 'wins', box: [112, 186, 0, 8], b: 'Look', pic: 'flag', say: 'Trophies and achievements' }, { id: 'tank', box: tankBox(d), b: 'Tank', pic: 'fish', say: 'Aquarium' }];
    if (d.things[3]) l.push({ id: 'darts', box: [205, 277, 0, 22], b: 'Darts', pic: 'dart', say: 'Dart board' }); if (d.own) l.push({ id: 'finds', box: [302, 382, 0, 8], b: 'Look', pic: 'flag', say: 'Hidden finds' }, { id: 'rack', box: [RACK, 572, 0, 8], b: 'Gear', pic: 'hook', say: 'Poles and reels' }); return l;
  } };
const tankBox = d => { const w = Aquarium.TANKS[d.tank].w / 2; return [TANKX - w, TANKX + w, TANKZ - 26, TANKZ] }, byTank = (d, x, z) => { const [a, b, c, e] = tankBox(d); return x > a - 30 && x < b + 30 && z > c - 34 && z < e + 60 };
return { RACK, HANGS, hangs, hang, THINGS, WALLS, FLOORS, W, WALL, TANKX, TANKZ, bits, mine, all, keep, share, read, door, bike, room, art };
})();
