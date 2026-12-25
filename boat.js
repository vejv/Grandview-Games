// Boats, for lakes that have a map of where one can go. The rules and the drawing of the boat itself; game.js does the rest.
// speed: map dots a second. L, W and H: half its length, half its width and how high its sides are, in screen dots. line: its outline seen from above, bow at 1
const BOATS = [
  { id: 'boat1', name: 'Jon Boat', cost: 4000, lvl: 15, speed: 66, L: 33, W: 14, H: 9, c: '#6f8f4a', dark: '#4a6431', trim: '#cfd8b4', floor: '#a58a5c', art: 1, line: [[-1, -.9], [.7, -.9], [1, -.6], [1, .6], [.7, .9], [-1, .9]], about: 'Flat, steady and simple. It gets you out to the deep water.' },
  { id: 'boat2', name: 'Bass Boat', cost: 25000, lvl: 28, speed: 140, L: 41, W: 15, H: 10, c: '#dd1322', dark: '#8e0c18', trim: '#fff3d6', floor: '#5b6170', art: 2, line: [[-1, -.82], [.2, -.95], [.7, -.62], [1, 0], [.7, .62], [.2, .95], [-1, .82]], about: 'Twice as fast, with a big motor and room to cast.' }
];
// the pontoon at Heritage Lake isn't for sale: anyone may take one out, and up to four ride in it. seats: where each stands, the one at the wheel first, along the boat (the bow is +) and across it. deck: how wide it is up close, and spots: where they fish from there
const PONTOON = { id: 'pontoon', name: 'Pontoon', speed: 95, L: 56, W: 25, H: 10, c: '#1f4f9e', art: 3, seats: [[-7, 4], [10, -12], [25, 11], [40, -6]], deck: 472, spots: [-146, -50, 46, 142] }, RAFT = 9;      // RAFT: its number when it's shared, far from the ones for sale
const craft = n => n === RAFT ? PONTOON : BOATS[n - 1];
const Boat = (() => {
const FAR = 130, DEEP = .6;                              // map dots from shore where it's as deep as it gets, and how deep counts as deep water
// how deep it is everywhere, 0 to 1, from how far each spot is from shore. water: 1 where there's water, w wide, at half map size. shoal: a spot on the map, and how far around it the water stays shallower
function depths(water, w, shoal) {
  const d = new Float32Array(water.length), n = water.length; for (let i = 0; i < n; i++) d[i] = water[i] ? 1e4 : 0;
  const near = (i, j, c) => { if (j >= 0 && j < n && d[j] + c < d[i]) d[i] = d[j] + c };
  for (let i = 0; i < n; i++) if (d[i]) { near(i, i - 1, 1); near(i, i - w, 1); near(i, i - w - 1, 1.41); near(i, i - w + 1, 1.41) }
  for (let i = n - 1; i >= 0; i--) if (d[i]) { near(i, i + 1, 1); near(i, i + w, 1); near(i, i + w + 1, 1.41); near(i, i + w - 1, 1.41) }
  for (let i = 0; i < n; i++) d[i] = Math.min(1, d[i] * 2 / FAR);
  if (shoal) for (let i = 0; i < n; i++) if (d[i]) d[i] *= Math.min(1, .25 + .75 * Math.hypot(i % w * 2 - shoal[0], Math.floor(i / w) * 2 - shoal[1]) / shoal[2]);
  return d;
}
const feet = (d, most = 60) => Math.round(5 + (most - 5) * d);
// which way a rider's picture points, as an angle on the map
const angle = (dir, flip) => { const a = { side: 0, up: -Math.PI / 2, down: Math.PI / 2, uside: -Math.PI / 4, dside: Math.PI / 4 }[dir] ?? 0; return flip && dir.endsWith('side') ? Math.PI - a : a };
const turn = (a, to, k) => { const d = Math.atan2(Math.sin(to - a), Math.cos(to - a)); return a + d * Math.min(1, k) };
const poly = (g, p, c) => { g.fillStyle = c; g.beginPath(); p.forEach(q => g.lineTo(...q)); g.closePath(); g.fill() };
// Erick's boats have five views, mirrored for the other three: the one nearest to where it points
const WAYS = ['right', 'downright', 'down', '-downright', '-right', '-upright', 'up', 'upright'], view = a => WAYS[(Math.round(a / Math.PI * 4) % 8 + 8) % 8];
const artOf = b => b.art === 3 ? PONTOONART : b.art === 2 ? BASSART : BOATART;
// where a rider stands in the boat, from its middle, in dots on the map
function stand(b, a, seat = 0) {
  if (b.seats) { const q = Math.round(a / Math.PI * 4) * Math.PI / 4, c = Math.cos(q), s = Math.sin(q), [u, v] = b.seats[seat]; return [u * c - v * s, (u * s + v * c) * .66] }
  const v = view(a), flip = v[0] === '-', q = b.art && artOf(b)[flip ? v.slice(1) : v]; return q?.length > 6 ? [flip ? -q[6] : q[6], q[7]] : [0, 0];
}
function put(g, b, k, x, y, s, flip) { const [X, Y, w, h, ax, ay] = artOf(b)[k]; g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.translate(x, y); g.scale(flip ? -s : s, s); g.drawImage(Boat.img(b), X, Y, w, h, -ax, -ay, w, h); g.restore() }
// the boat at x,y pointing along a. front: only the side nearest us, to draw over whoever stands in it
function draw(g, b, x, y, a, z = 1, front = false) {
  if (b.art) {
    const v = view(a), flip = v[0] === '-', k = flip ? v.slice(1) : v; if (!front) { g.fillStyle = '#02152f55'; g.beginPath(); g.ellipse(x, y + 4 * z, (k === 'up' || k === 'down' ? 23 : 37) * z * b.L / 33, (k === 'right' ? 9 : 20) * z * b.L / 33, 0, 0, 7); g.fill() }
    return put(g, b, front ? k + '+' : k, x, y, z / BOATPX, flip);
  }
  const c = Math.cos(a), s = Math.sin(a), P = (u, v, h = 0) => [x + (c * u * b.L - s * v * b.W) * z, y + ((s * u * b.L + c * v * b.W) * .66 - h) * z], ring = (k, h) => b.line.map(([u, v]) => P(u * k, v * k, h)), low = ring(.9, 0), top = ring(1, b.H), n = low.length;
  const stern = () => { const [X, Y] = P(-1.08, 0, 0), w = (b.H > 9 ? 13 : 9) * z, h = (b.H > 9 ? 22 : 16) * z; g.fillStyle = '#141224'; g.fillRect(X - w / 2 - 2, Y - h - 2, w + 4, h + 4); g.fillStyle = '#3a3d49'; g.fillRect(X - w / 2, Y - h, w, h); g.fillStyle = b.c; g.fillRect(X - w / 2, Y - h, w, h * .4); g.fillStyle = '#ffffff66'; g.fillRect(X - w / 2, Y - h, w, 2) };
  if (!front) {
    if (s > .2) stern(); g.fillStyle = '#02152f66'; g.beginPath(); ring(1.12, -3).forEach(q => g.lineTo(...q)); g.fill();
    g.strokeStyle = '#141224'; g.lineWidth = 4 * z; g.lineJoin = 'round'; for (const p of [low, top]) { g.beginPath(); p.forEach(q => g.lineTo(...q)); g.closePath(); g.stroke() }
    poly(g, low, b.dark); poly(g, top, b.trim); poly(g, ring(.86, b.H), '#141224'); poly(g, ring(.82, b.H - 2), b.floor);
    for (const u of b.H > 9 ? [-.45] : [-.6, .45]) { const p = [P(u - .1, -.72, b.H - 1), P(u + .1, -.72, b.H - 1), P(u + .1, .72, b.H - 1), P(u - .1, .72, b.H - 1)]; poly(g, p, b.H > 9 ? '#dfe5f0' : '#7a6238') }
  }
  for (let i = 0; i < n; i++) {                          // the sides we can see
    const j = (i + 1) % n, [u, v] = b.line[i], [q, r] = b.line[j], nx = r - v, ny = -(q - u), face = s * nx * b.W + c * ny * b.L; if (face <= 0) continue;
    poly(g, [low[i], low[j], top[j], top[i]], Math.abs(ny) > Math.abs(nx) ? b.c : b.dark); g.strokeStyle = b.trim; g.lineWidth = 2.5 * z; g.beginPath(); g.moveTo(...top[i]); g.lineTo(...top[j]); g.stroke();
  }
  if (s <= .2 && front) stern();
}
// the deck you fish from, seen from behind and much closer. X: its middle, y: where feet go
function deck(g, b, X, y, w, front) {
  if (b.art) { const s = w / artOf(b).deck[2]; if (!front) { g.fillStyle = '#02152f66'; g.fillRect(X - w / 2 + 10, y + 40, w - 20, 24) } return put(g, b, front ? 'deck+' : 'deck', X, y, s) }
  const r = (a, c, W, h, col) => { g.fillStyle = col; g.fillRect(Math.round(X + a), Math.round(y + c), Math.round(W), Math.round(h)) }, big = b.H > 9;
  if (!front) {
    r(-w / 2 + 8, 40, w - 16, 16, '#02152f77'); r(-w / 2 - 4, -28, w + 8, 72, '#141224'); r(-w / 2, -24, w, 8, b.trim); r(-w / 2, -16, w, 10, b.dark); r(-w / 2 + 6, -8, w - 12, 24, b.floor);
    for (let i = 1; i < 9; i++) r(-w / 2 + i * w / 9, -8, 2, 24, '#14122433');
    if (big) { r(-w / 2 + 20, -34, 52, 34, '#141224'); r(-w / 2 + 23, -31, 46, 28, '#dfe5f0'); r(-w / 2 + 23, -31, 46, 5, '#ffffff') } else { r(-w / 2 + 16, -16, 44, 14, '#141224'); r(-w / 2 + 19, -14, 38, 9, '#7a6238') }
    return;
  }
  r(-w / 2 - 4, 12, w + 8, 36, '#141224'); r(-w / 2, 15, w, 7, b.trim); r(-w / 2, 22, w, 20, b.c); r(-w / 2, 34, w, 8, b.dark); r(-w / 2, 25, w, 3, '#ffffff44');
  r(w / 2 - 6, -18, 30, 52, '#141224'); r(w / 2 - 3, -15, 24, 46, '#3a3d49'); r(w / 2 - 3, -15, 24, 18, b.c); r(w / 2 - 3, -15, 24, 4, '#ffffff66');
}
return { DEEP, depths, feet, angle, turn, view, stand, draw, deck, img: () => null };
})();
if (typeof module !== 'undefined') module.exports = { BOATS, PONTOON, Boat };
