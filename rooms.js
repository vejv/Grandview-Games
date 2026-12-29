// Rooms you walk around in: how they're seen, walls and furniture that stop you, and what's within reach. The garage (garage.js), Coco's (pool.js) and the Market
// (at the end of this file) are each a table for it. Walking and the buttons are under "garages, and the rooms to walk in" in game.js.
// A room is W wide and D deep, in dots, and a rider is about 72 tall. x runs from the left wall, z from the back wall toward us, h up from the floor.
// It's seen straight on from above, so anything drawn from the front fits in as it is: it only gets bigger closer to us. On a wall, y runs down from its top, and WALL is the floor.
//
// A room has: id, W, D, door [from x, to x], start [x, z], tree [x, z] (where the Christmas tree goes, if it has one), and these, each given d, what's in the room:
//   floor(d)  { im, box, wide, loose }      walls(d)  [[im, box, wide, bottom, once]], from the back forward      key(d)  changes when back, left, right or flat would look different
//   back, left, right (pen, d)  what hangs on each wall. On the left wall x runs from the front to the back, and on the right wall from the back to the front
//   flat(d)  [{ im, box, at: [x, x, z, z] }], lying on the floor      live(pen, d, T)  moving things on the back wall
//   things(d)  [{ x, z, w, tall, solid: [x, x, z, z], flat, draw(pen, T, me) }], whatever stands on the floor. Things without draw only stop you
//   spots(d)  [{ id, box: [x, x, z, z], b: the button's word, pic: its picture, say }], what the button does nearby
const Rooms = (() => {
const WALL = 130, FAR = 1300, UP = 850, REACH = 32, FEET = [9, 5], EDGE = 12, RIDER = 1.35;      // FAR: from the eye to the back wall. UP: how high the eye is. FEET: how much room a rider's feet need. RIDER: how much bigger people are than 53 dots
// where a spot in the room is in its picture. Z: how many pixels a dot is at the front of the room. k: the same, right there
const size = (r, z, Z) => Z * (FAR - r.D) / (FAR - z);
function at(r, Z, x, h, z) { const k = size(r, z, Z); return { x: r.W * Z / 2 + (x - r.W / 2) * k, y: (UP - h) * k - (UP - WALL) * size(r, 0, Z), k } }
const wide = (r, Z) => r.W * Z, high = (r, Z) => at(r, Z, 0, 0, r.D).y;

// draws in room dots on an upright plane. X, Y: where its left end and its foot are on the canvas. z: pixels to a dot
function pen(q, X, Y, z) {
  const R = (x, y, w, H, c) => { const a = Math.round(X + x * z), b = Math.round(Y + (y - WALL) * z); q.fillStyle = c; q.fillRect(a, b, Math.round(X + (x + w) * z) - a, Math.round(Y + (y + H - WALL) * z) - b) };
  return { q, X, Y, z, R, B: (x, y, w, H, c) => { R(x - 1, y - 1, w + 2, H + 2, '#141224'); R(x, y, w, H, c) },
    // a picture, or part of one, w dots wide. H: how high, when it isn't the picture's own shape
    pic(im, box, x, y, w, H) { box ||= [0, 0, im.width, im.height]; q.imageSmoothingEnabled = true; q.imageSmoothingQuality = 'high'; q.drawImage(im, box[0], box[1], box[2], box[3], X + x * z, Y + (y - WALL) * z, w * z, (H ?? w * box[3] / box[2]) * z) },
    say(s, x, y, size, c = '#fff3d6') { q.font = `400 ${Math.max(1, Math.round(size * z))}px 'Jersey 20','Trebuchet MS',sans-serif`; q.textAlign = 'center'; q.lineJoin = 'round'; q.lineWidth = size * z / 5; q.strokeStyle = '#141224'; q.strokeText(s, X + x * z, Y + (y - WALL) * z); q.fillStyle = c; q.fillText(s, X + x * z, Y + (y - WALL) * z) } };
}
// Side walls are seen at a slant, so what hangs there looks about a quarter as wide. This makes it wider, drawn around x. Ends with q.restore()
const stretched = (q, p, x, by) => { q.save(); q.translate(p.X + x * p.z, 0); q.scale(by, 1); return pen(q, 0, p.Y, p.z) };
const penAt = (q, r, Z, z, X, Y) => { const p = at(r, Z, 0, 0, z); return pen(q, X + p.x, Y + p.y, p.k) };
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c };

// one wall, seen from the front: its boards, the trim along the floor and what hangs on it
function wall(r, d, len, S, hang) {
  const c = canvas(len * S, WALL * S), q = c.getContext('2d'), p = pen(q, 0, WALL * S, S); q.imageSmoothingQuality = 'high';
  for (const [im, [a, b, w, h], wide, foot, once] of r.walls(d)) { const t = wide * h / w; for (let y = foot - t; y > -t; y -= t) { for (let x = 0; x < len; x += wide) q.drawImage(im, a + 1, b + 1, w - 2, h - 2, x * S, y * S, wide * S + 1, t * S + 1); if (once) break } }
  p.R(0, WALL - 5, len, 5, '#141224'); p.R(0, WALL - 4, len, 3, '#f0e4cc'); hang?.(p, d); return c;
}
// lays a picture on the floor, one row at a time
function lay(q, r, Z, im, [a, b, w, h], [x0, x1, z0, z1]) {
  const top = at(r, Z, 0, 0, z0), end = at(r, Z, 0, 0, z1), k0 = size(r, 0, Z), n = Math.ceil(end.y) - Math.floor(top.y);
  for (let i = 0; i < n; i++) { const y = Math.floor(top.y) + i, k = (y + .5 + (UP - WALL) * k0) / UP, z = FAR - Z * (FAR - r.D) / k, v = (z - z0) / (z1 - z0); if (v < 0 || v >= 1) continue; q.drawImage(im, a, Math.min(b + h - 1, b + v * h), w, 1, r.W * Z / 2 + (x0 - r.W / 2) * k, y, (x1 - x0) * k, 1.5) }
}
// The room without anything that moves or stands in it. It takes a moment to make, so it's kept until something in it changes. slot: who's asking, each keeps one. s: screen pixels to a dot of the canvas
const kept = {};
function base(r, d, Z, s = 1, slot = 'room') {
  const key = [r.id, Z, s, r.key(d), document.fonts?.check?.("20px 'Jersey 20'")].join('|'); if (kept[slot]?.key === key) return kept[slot].c;
  const z = Z * s, c = canvas(wide(r, z), high(r, z)), q = c.getContext('2d'), k0 = size(r, 0, z), A = at(r, z, 0, WALL, 0), S = 3; q.imageSmoothingEnabled = true; q.imageSmoothingQuality = 'high';
  { const f = canvas(r.W * S, r.D * S), g = f.getContext('2d'), { im, box: [a, b, w, h], wide, loose } = r.floor(d), t = wide * h / w; g.imageSmoothingQuality = 'high'; for (let y = 0, i = 0; y < r.D; y += t, i++) for (let x = loose ? -(i * .37 % 1) * wide : 0; x < r.W; x += wide) g.drawImage(im, a + 1, b + 1, w - 2, h - 2, x * S, y * S, wide * S + 1, t * S + 1); lay(q, r, z, f, [0, 0, f.width, f.height], [0, r.W, 0, r.D]) }
  for (const o of r.flat?.(d) || []) lay(q, r, z, o.im, o.box, o.at);
  q.drawImage(wall(r, d, r.W, k0, r.back), A.x, A.y, r.W * k0, WALL * k0);
  // the side walls, one column at a time
  for (const right of [false, true]) {
    const w = wall(r, d, r.D, S, right ? r.right : r.left), e = right ? r.W : 0, a = at(r, z, e, 0, 0).x, b = at(r, z, e, 0, r.D).x, path = [[0, 0], [WALL, 0], [WALL, r.D], [0, r.D]].map(([h, v]) => at(r, z, e, h, v));
    for (let x = Math.floor(Math.min(a, b)); x < Math.max(a, b); x++) { const k = Math.max(k0, Math.min(z, (x + .5 - r.W * z / 2) / (e - r.W / 2))), v = FAR - z * (FAR - r.D) / k; q.drawImage(w, Math.min(r.D * S - 1, (right ? v : r.D - v) * S), 0, 1, WALL * S, x, (UP - WALL) * (k - k0), 1.5, WALL * k) }
    q.fillStyle = right ? '#14122438' : '#14122420'; q.beginPath(); path.forEach(p => q.lineTo(p.x, p.y)); q.fill(); q.strokeStyle = '#141224'; q.lineWidth = 2.5 * s; q.beginPath(); q.moveTo(path[0].x, path[0].y); for (const p of path.slice(1)) q.lineTo(p.x, p.y); q.stroke();
  }
  q.strokeStyle = '#141224'; q.lineWidth = 2.5 * s; q.strokeRect(A.x, A.y, r.W * k0, WALL * k0); kept[slot] = { key, c }; return c;
}
function shadow(q, r, Z, X, Y, x, z, w) { const p = at(r, Z, x, 0, z); q.fillStyle = '#14122455'; q.beginPath(); q.ellipse(X + p.x, Y + p.y, w / 2 * p.k, Math.min(w * .13, 9) * p.k, 0, 0, 7); q.fill() }
// The room, its corner at X, Y. more: [z, draw], such as the riders. me: { x, z }, so whatever hides me can be seen through. s and slot as in base()
function draw({ q, r, d, X = 0, Y = 0, Z, T = 0, s = 1, slot, more = [], me }) {
  const c = base(r, d, Z, s, slot), f = q.getTransform(), W = q.canvas.width / f.a, H = q.canvas.height / f.d, kx = c.width / wide(r, Z), ky = c.height / high(r, Z), x0 = Math.max(0, -X), y0 = Math.max(0, -Y), w = Math.min(wide(r, Z), W - X) - x0, h = Math.min(high(r, Z), H - Y) - y0;
  // just the part that shows. It's already the right size, so it needs no careful shrinking. On the screen it's lined up with the screen's own dots, and then it's only copied, which is much less work
  const same = Math.abs(kx - f.a) < .001 && Math.abs(ky - f.d) < .001 && !f.b && !f.c;
  if (same) { const a = Math.round(f.e + X * f.a), b = Math.round(f.f + Y * f.d), sx = Math.max(0, -a), sy = Math.max(0, -b), sw = Math.min(c.width - sx, q.canvas.width - Math.max(0, a)), sh = Math.min(c.height - sy, q.canvas.height - Math.max(0, b)); if (sw > 0 && sh > 0) { q.save(); q.setTransform(1, 0, 0, 1, 0, 0); q.imageSmoothingEnabled = false; q.drawImage(c, sx, sy, sw, sh, Math.max(0, a), Math.max(0, b), sw, sh); q.restore() } }
  q.imageSmoothingEnabled = true; q.imageSmoothingQuality = 'low'; if (!same && w > 0 && h > 0) q.drawImage(c, x0 * kx, y0 * ky, w * kx, h * ky, X + x0, Y + y0, w, h); q.imageSmoothingQuality = 'high'; r.live?.(penAt(q, r, Z, 0, X, Y), d, T);
  const list = more.map(([z, f]) => [z, f]);
  for (const t of r.things(d)) if (t.draw) list.push([t.z, () => {
    if (!t.flat) shadow(q, r, Z, X, Y, t.x, t.z - 2, t.w * 1.04); const over = me && me.z < t.z && Math.abs(me.x - t.x) < t.w / 2 + 12 && t.tall > 34 && at(r, Z, 0, 20, me.z).y > at(r, Z, 0, t.tall, t.z).y;
    if (over) q.globalAlpha = .5; t.draw(penAt(q, r, Z, t.z, X, Y), T, me); q.globalAlpha = 1 }]);
  list.sort((a, b) => a[0] - b[0]).forEach(l => l[1]()); q.imageSmoothingEnabled = false;
}
// a still of the room for behind a game or on the Decorate page: the spot x, h, z in the middle of the canvas, or y down from its top. k: how many pixels a dot is there
function still({ q, r, d, at: [x, h, z], k, y = q.canvas.height / 2, T = 0, slot = 'still' }) { const Z = k * (FAR - z) / (FAR - r.D), p = at(r, Z, x, h, z); draw({ q, r, d, X: Math.round(q.canvas.width / 2 - p.x), Y: Math.round(y - p.y), Z, T, slot }) }

// ---------- walking ----------
const solids = (r, d, tree) => [...r.things(d).map(t => t.solid).filter(Boolean), ...(r.solid || []), ...(tree && r.tree ? [[r.tree[0] - 17, r.tree[0] + 17, r.tree[1] - 9, r.tree[1] + 5]] : [])];
const free = (r, l, x, z) => x >= EDGE && x <= r.W - EDGE && z >= EDGE && z <= r.D - 4 && !l.some(([a, b, c, e]) => x > a - FEET[0] && x < b + FEET[0] && z > c - FEET[1] && z < e + FEET[1]);
// one step from x, z: around corners and along walls instead of stopping dead
function step(r, l, x, z, dx, dz) {
  if (!free(r, l, x, z)) return clear(r, l, x, z);
  for (let n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 4)), i = 0; i < n; i++) { const a = dx / n, b = dz / n; if (free(r, l, x + a, z)) x += a; else if (!b) { const s = [1, -1].find(s => free(r, l, x + a, z + s * 8)); if (s && free(r, l, x, z + s * Math.abs(a))) z += s * Math.abs(a) } if (free(r, l, x, z + b)) z += b; else if (!a) { const s = [1, -1].find(s => free(r, l, x + s * 12, z + b)); if (s && free(r, l, x + s * Math.abs(b), z)) x += s * Math.abs(b) } }
  return [x, z];
}
// the nearest open spot, for anyone who ends up inside something
function clear(r, l, x, z) { x = Math.max(EDGE, Math.min(r.W - EDGE, x || 0)); z = Math.max(EDGE, Math.min(r.D - 4, z || 0)); for (let n = 0; n < 400; n += 4) for (let a = 0; a < 6.28; a += .4) { const X = x + Math.cos(a) * n, Z = z + Math.sin(a) * n; if (free(r, l, X, Z)) return [X, Z] } return r.start }
const away = ([a, b, c, e], x, z) => Math.hypot(Math.max(a - x, 0, x - b), Math.max(c - z, 0, z - e));
const near = (r, d, x, z) => r.spots(d).map(s => [away(s.box, x, z), s]).filter(s => s[0] < REACH).sort((a, b) => a[0] - b[0])[0]?.[1] || null;
const atDoor = (r, x, z) => z < EDGE + 6 && x > r.door[0] && x < r.door[1];
// which way someone's turned, 0 toward us to 4 away, for the running pictures. was: how they were, so it doesn't flicker between two
const turn = (dx, dz, was) => { const v = (Math.atan2(-dz, Math.abs(dx)) * 57.3 + 90) / 45; return was != null && Math.abs(v - was) < .62 ? was : Math.max(0, Math.min(4, Math.round(v))) };
return { WALL, RIDER, at, wide, high, pen, stretched, penAt, base, draw, still, shadow, solids, free, step, clear, near, atDoor, turn };
})();

// ---------- the Market, the same inside on every map ----------
// Old Gus sells fishing gear, June boats and extras, and Coach Abbott everything to wear. The counters, boards, lure display, door and rug are in img/rooms.webp, made by roomthings.py
const Market = (() => {
const ID = 'market', W = 880, D = 320, GUS = 135, JUNE = 505, COACH = 735, art = { im: {} };      // art.im: the pictures, given by game.js
const near = (me, x) => !!me && Math.abs(me.x - x) < 120 && me.z < 150;
const gear = (p, id, x, foot, w) => { const a = GEARART[id]; p.pic(art.im.gear, a, x, foot - w * a[3] / a[2], w) };
// a counter with a neighbor behind it, and what's on it: [gear, x, width]
const counter = (who, x, x0, x1, name, on) => [
  { x, z: 40, w: 30, tall: 0, flat: 1, draw: (p, T, me) => Folk.draw(p.q, art.im.folk, who, p.X + x * p.z, p.Y, 55 * Rooms.RIDER * p.z, near(me, x), 'big') },
  { x: (x0 + x1) / 2, z: 86, w: x1 - x0, tall: 51, solid: [x0 - 4, x1 + 4, 0, 86], draw(p) {
    const b = ROOMTHINGS[who === 'gus' ? 'fishing' : 'gear'], w = x1 - x0; p.pic(art.im.rooms, b, x0, 130 - w * b[3] / b[2], w);
    p.say(name, (x0 + x1) / 2, 117, 12, '#ffd23e'); for (const [id, x, w] of on) gear(p, id, x, 87.5, w) } }];
const LURES = [['bait3', 'spoon', 'swim', 'bait4'], ['craw', 'minnow', 'cricket', 'corn']], SHELF = [['lantern', 404, 14], ['cooler2', 424, 24], ['gloves', 453, 20], ['box2', 494, 24], ['tires', 522, 18], ['box3', 543, 19]];
// what hangs on Coach Abbott's rail, and a piece of clothing hanging from its top
const hung = {}, RAIL = [['hoodie_navy', 644], ['sunshirt_rust', 677], ['hoodie_crimson', 764], ['golf_long_sleeve_forest', 797]], worn = (p, f, x, y, w) => { const m = hung[f] ??= Wear.icon(f); p.pic(m, null, x, y, w) };
const board = (p, x, k, name) => { p.pic(art.im.rooms, ROOMTHINGS[k], x, 14, 110, 100); const w = Rooms.stretched(p.q, p, x + 55, 1.9); w.say(name, 0, 99.5, 11, '#fff3d6'); p.q.restore() };
const room = { id: ID, W, D, door: [277, 363], start: [320, 52], tree: [252, 26],
  floor: () => ({ im: art.im.room, box: ROOMART.f[1], wide: ROOMART.f[1][4], loose: 1 }), walls: () => [[art.im.room, ROOMART.w[0], ROOMART.w[0][4], Rooms.WALL]], key: () => '',
  back(p) {
    const im = art.im; p.pic(im.rooms, ROOMTHINGS.door, 275, 33.8, 90);
    Garage.hang(p, 40, { poles: RODS.map(() => true), reels: REELS.map(() => true), pole: -1, reel: -1 }, art);
    p.pic(im.furnish, FURNISH.pegs, 660, 22, 150); [0, 1, 3, 4, 5, 7].forEach((h, i) => { const m = HATS[h] && art.hat(h); if (m) { const w = Math.min(19, m.width * 14 / m.height); p.pic(m, null, 673 + i * 24.5 - w / 2, 26 - w * m.height / m.width, w) } });
    for (const x of [400, 490]) p.pic(im.furnish, FURNISH.shelf, x, 62, 74); for (const [id, x, w] of SHELF) gear(p, id, x, 63.5, w);
    p.B(642, 56, 186, 3, '#8a5a2c'); for (const [f, x] of RAIL) worn(p, f, x, 57, 31);
  },
  left(p) { p.pic(art.im.rooms, ROOMTHINGS.lures, 132, 24, 186, 80); LURES.forEach((l, i) => l.forEach((id, j) => { gear(Rooms.stretched(p.q, p, 162 + j * 42, 2), id, -10, [61.5, 92.5][i], 20); p.q.restore() })) },
  right(p) { board(p, 52, 'leaders', 'LEADERS'); board(p, 182, 'awards', 'AWARDS') },
  flat: () => [{ im: art.im.rooms, box: ROOMTHINGS.rug, at: [277, 363, 8, 164] }],
  things: () => THINGS, spots: () => SPOTS };
const THINGS = [...counter('gus', GUS, 40, 232, 'FISHING', [['bait3', 48, 18], ['liver', 74, 20], ['corn', 206, 18]]), ...counter('june', JUNE, 408, 600, 'GEAR AND BOATS', [['lantern', 416, 13], ['cooler2', 572, 20]]), ...counter('coach', COACH, 638, 830, 'CLOTHES', []),
  { x: 735, z: 86.5, w: 0, tall: 0, flat: 1, draw: p => { worn(p, 'high_top_trainers', 652, 78, 24); worn(p, 'trail_boots_sand', 792, 78, 24) } },
  { x: 60, z: 160, w: 34, tall: 30, solid: [43, 77, 148, 162], draw: p => gear(p, 'box1', 43, 130, 34) }, { x: 62, z: 206, w: 40, tall: 32, solid: [42, 82, 194, 208], draw: p => gear(p, 'cooler2', 42, 130, 40) },
  { x: 500, z: 250, w: 190, tall: 58, solid: [408, 592, 224, 252], draw: p => p.pic(art.im.bassboat, BASSART.right.slice(0, 4), 405, 71.3, 190) }];
const SPOTS = [{ id: 'out', box: [277, 363, 0, 8], b: 'Leave', pic: 'door' }, { id: 'gus', box: [40, 232, 0, 90], b: 'Shop', pic: 'fish', say: 'Old Gus: turn in fish, fishing gear' }, { id: 'june', box: [408, 600, 0, 90], b: 'Shop', pic: 'home', say: 'June: accessories, boats and bike colors' }, { id: 'coach', box: [638, 830, 0, 90], b: 'Shop', pic: 'home', say: 'Coach Abbott: clothes, shoes, hats and glasses' },
  { id: 'bait', box: [0, 4, 92, 172], b: 'Bait', pic: 'hook', say: 'Bait and lures' }, { id: 'boats', box: [410, 590, 224, 254], b: 'Boats', pic: 'boat', say: 'Boats' }, { id: 'board', box: [W - 4, W, 60, 156], b: 'Look', pic: 'flag', say: 'Leader Board' }, { id: 'medals', box: [W - 4, W, 190, 286], b: 'Look', pic: 'flag', say: 'Your achievements' }];
return { ID, GUS, JUNE, COACH, room, art };
})();
