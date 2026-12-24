// The backyard behind everyone's garage, and the aquarium in it. Walk right through the garage to get there. The window for it is in game.js.
// Fish are kept in the save as equip.aqa, aqb and aqc, five letters and digits each: two for the kind, three for hundredths of a pound. Bigger tanks are ids in owned.
// Friends see them through x.aq0 to aq4 in the player's public record (board.js), two fish to a number.
const Aquarium = (() => {
const TANKS = [{ id: 'aq0', name: 'Starter Tank', holds: 3, cost: 0, w: 130 }, { id: 'aq1', name: 'Family Tank', holds: 5, cost: 400, w: 170, about: 'More room, with a sunken boat.' }, { id: 'aq2', name: 'Show Tank', holds: 7, cost: 2000, w: 215, about: 'Adds a castle.' }, { id: 'aq3', name: 'Giant Tank', holds: 10, cost: 7500, w: 262, about: 'Room for your ten favorites, and a treasure chest.' }];
const SLOTS = ['aqa', 'aqb', 'aqc'], ROW = 4, LEFT = 480, WIDE = 330, END = LEFT + WIDE, MID = 648;       // in the garage's room dots: where the yard starts, how wide it is, and the middle of the tank
const tankNo = p => Math.max(0, TANKS.findLastIndex(t => !t.cost || p.owned.includes(t.id))), all = () => TANKS.filter(t => t.cost).map(t => t.id), names = () => Object.keys(FISH);
// is that a fish there could be? Anything else is left out
const real = (k, lb) => Object.hasOwn(FISH, k ?? '') && lb >= 0 && lb <= FISH[k].lb[1] + .005 ? { k, lb } : null;
const mine = p => SLOTS.flatMap(s => String(p.equip[s] || '').match(/.{5}/g) || []).map(q => real(names()[parseInt(q.slice(0, 2), 36)], parseInt(q.slice(2), 36) / 100)).filter(Boolean).slice(0, 10);
const keep = (p, l) => { const q = l.map(f => names().indexOf(f.k).toString(36).padStart(2, '0') + Math.round(f.lb * 100).toString(36).padStart(3, '0')); SLOTS.forEach((s, i) => { const v = q.slice(i * ROW, i * ROW + ROW).join(''); if (v) p.equip[s] = v; else delete p.equip[s] }) };
const code = f => f ? (names().indexOf(f.k) + 1) * 8192 + Math.round(f.lb * 100) : 0;
function share(p) { const l = mine(p), o = {}; for (let i = 0; i < 5; i++) o['aq' + i] = code(l[i * 2]) + code(l[i * 2 + 1]) * 2 ** 19 + (i ? 0 : tankNo(p) * 2 ** 38); return o }
function read(x) {
  const n = i => x['aq' + i]?.v || 0, out = []; for (let i = 0; i < 5; i++) for (const j of [0, 1]) { const v = Math.floor(n(i) / 2 ** (19 * j)) % 2 ** 19, f = v ? real(names()[Math.floor(v / 8192) - 1], v % 8192 / 100) : null; if (f) out.push(f) }
  return { tank: Math.floor(n(0) / 2 ** 38) % 4, swim: out };
}
// how long a fish is in the tank, in dots
const long = f => Math.min(62, 8 + inches(f.k, f.lb) * .95);
// where each one is now: they swim back and forth at their own speed and depth. The same for everyone looking, near enough
function places(d, T) {
  const w = TANKS[d.tank].w, x0 = MID - w / 2;
  return d.swim.map((f, i) => { const L = long(f), run = Math.max(4, w - L - 10), t = (T * (7 + i * 37 % 6) / run + i * .377) % 2, back = t > 1, u = back ? 2 - t : t; return { f, L, back, x: x0 + 5 + L / 2 + run * (.5 - Math.cos(u * Math.PI) / 2 * .55 + (u - .5) * .45), y: 44 + (i * 5 % 11) / 10.5 * 58 + Math.sin(T * .9 + i * 2) * 2.5 } });
}
// the yard. The same letters as Garage.draw, and sky: from sky.js, back: draws the lake's trees along a line, ground: the season's grass, dark: shades a piece of the screen. near: which fish has its name showing
function draw({ q, X, Y, z, d, T, h, art, sky, ground, near }) {
  const WALL = Garage.WALL, R = (x, y, w, H, c) => { const a = Math.round(X + x * z), b = Math.round(Y + (y - WALL) * z); q.fillStyle = c; q.fillRect(a, b, Math.round(X + (x + w) * z) - a, Math.round(Y + (y + H - WALL) * z) - b) }, B = (x, y, w, H, c) => { R(x - 1, y - 1, w + 2, H + 2, '#141224'); R(x, y, w, H, c) };
  const top = Math.min(0, WALL - Y / z), deep = h / z, tank = TANKS[d.tank], w = tank.w, x0 = MID - w / 2, y0 = 34, H = 78;
  q.save(); q.beginPath(); q.rect(X + LEFT * z, 0, WIDE * z, Y + h); q.clip(); q.imageSmoothingEnabled = false;
  R(LEFT, top, WIDE, WALL - top, '#5fa8ec'); art.back(X + LEFT * z, Y + (92 - WALL) * z, WIDE * z, z);
  for (let x = LEFT; x < END; x += 14) { R(x, 82, 13, 44, '#141224'); R(x + 1, 84, 11, 42, '#a5673a'); R(x + 1, 84, 3, 42, '#c98d58'); R(x + 3, 81, 7, 4, '#141224'); R(x + 4, 82, 5, 3, '#c98d58') } for (const y of [92, 112]) { R(LEFT, y, WIDE, 5, '#141224'); R(LEFT, y + 1, WIDE, 3, '#8a5a2c') }      // the fence
  R(LEFT, 124, WIDE, deep + 8, ground[0]); for (let i = 0; i < 130; i++) R(LEFT + i * 67 % WIDE, 125 + i * 31 % Math.max(20, deep), 2 + i % 3, 1 + i % 2, ground[1 + i % 2]);
  for (const [a, k] of [[sky.warm * .2, '255,120,40'], [sky.rain * .22, '40,58,92'], [sky.dark * .55, '8,14,58']]) if (a > 0) R(LEFT, top, WIDE, WALL - top + deep, `rgba(${k},${a})`);
  if (sky.dark > .05) { const cx = X + MID * z, cy = Y + (80 - WALL) * z, r = (w * .5 + 70) * z, l = q.createRadialGradient(cx, cy, 0, cx, cy, r); l.addColorStop(0, `rgba(90,200,255,${.55 * sky.dark})`); l.addColorStop(1, 'rgba(60,150,255,0)'); q.fillStyle = l; q.fillRect(cx - r, cy - r, r * 2, r * 2) }      // it's lit at night
  // the stand and the glass
  R(x0 - 8, 138, w + 16, 5, '#14122455'); B(x0 - 5, y0 + H + 4, w + 10, 22, '#8d93a1'); R(x0 - 5, y0 + H + 4, w + 10, 3, '#b9bfcc'); for (let x = x0 - 5, r = 0; x < x0 + w + 4; x += 18, r++) { R(x, y0 + H + 7, 1, 19, '#5d6272'); if (x + 9 < x0 + w + 4) R(x + 9, y0 + H + 14, 1, 12, '#5d6272') } R(x0 - 5, y0 + H + 14, w + 10, 1, '#5d6272');
  B(x0 - 2, y0 - 2, w + 4, H + 6, '#2a2d3a'); R(x0, y0, w, H, '#1c86bd'); R(x0, y0 + 20, w, H - 20, '#1876aa'); R(x0, y0 + 46, w, H - 46, '#136493'); R(x0, y0, w, 2, '#a8e6f5');
  for (let i = 0; i < 4; i++) { const a = w * (.12 + i * .24) + Math.sin(T * .4 + i) * 5; q.globalAlpha = .1; for (let y = 0; y < H - 8; y += 4) R(x0 + a - y * .25, y0 + 2 + y, 9, 4, '#ffffff'); q.globalAlpha = 1 }
  const sand = y0 + H - 7; R(x0, sand, w, 7, '#e0c080'); for (let i = 0; i < w / 5; i++) R(x0 + i * 53 % (w - 3), sand + 1 + i % 5, 2, 1, i % 3 ? '#c9a565' : '#f4dca4');
  const weed = (x, n, c, e) => { for (let y = 0; y < n; y++) { const s = Math.round(Math.sin(T * 1.3 + y * .28 + x) * y / 9); R(x + s, sand - y, 2, 1, c); if (y % 5 === 2) R(x + s + (y % 2 ? 2 : -3), sand - y, 3, 1, e) } }; weed(x0 + 9, 34, '#2f9e2c', '#5fc24e'); weed(x0 + 15, 22, '#23782a', '#3fae3c'); weed(x0 + w - 13, 42, '#2f9e2c', '#5fc24e'); weed(x0 + w - 20, 26, '#23782a', '#3fae3c');
  if (d.tank > 0) { const x = x0 + 30; R(x, sand - 6, 34, 8, '#141224'); R(x + 1, sand - 5, 32, 6, '#7a4a28'); R(x + 1, sand - 5, 32, 1, '#a5673a'); R(x - 3, sand - 8, 6, 4, '#7a4a28'); R(x + 15, sand - 24, 2, 19, '#5a3418'); for (let i = 0; i < 9; i++) R(x + 17, sand - 23 + i, i < 5 ? i + 2 : 10 - i, 1, '#d8d2bd'); R(x + 6, sand - 3, 3, 3, '#141224'); R(x + 24, sand - 3, 3, 3, '#141224') }
  if (d.tank > 1) { const x = x0 + w - 62; for (const [a, k, b] of [[0, 11, 26], [23, 11, 26], [9, 16, 18]]) { R(x + a - 1, sand - b - 1, k + 2, b + 2, '#141224'); R(x + a, sand - b, k, b + 1, '#a9a2c4'); R(x + a, sand - b, 3, b + 1, '#cdc7e2'); for (let i = 0; i < k; i += 4) R(x + a + i, sand - b - 3, 2, 3, '#a9a2c4') } R(x + 14, sand - 9, 6, 10, '#141224'); R(x + 4, sand - 18, 3, 5, '#141224'); R(x + 27, sand - 18, 3, 5, '#141224') }
  if (d.tank > 2) { const x = x0 + w / 2 - 12, o = Math.sin(T * .8) > .2; R(x - 1, sand - 9, 24, 11, '#141224'); R(x, sand - 8, 22, 9, '#8a5a2c'); R(x, sand - 5, 22, 1, '#ffd23e'); R(x + 9, sand - 6, 4, 4, '#ffd23e'); if (o) { R(x, sand - 14, 22, 4, '#141224'); R(x + 1, sand - 13, 20, 2, '#a5673a'); R(x + 2, sand - 10, 18, 2, '#ffd23e'); R(x + 10, sand - 24 - T * 12 % 12, 2, 2, '#d8f6ff') } else R(x, sand - 10, 22, 2, '#a5673a') }
  for (const p of places(d, T).sort((a, b) => a.L - b.L)) art.fish(p.f.k, X + p.x * z, Y + (p.y - WALL) * z, p.L * z, p.L * z, p.back);
  for (let i = 0; i < 9; i++) { const t = (T * (.16 + i % 3 * .05) + i * .37) % 1, x = x0 + w * (i % 3 ? .9 : .07) + Math.sin(T * 2 + i) * 2 + i % 4; q.globalAlpha = .8; R(x, sand - t * (H - 12), 1 + i % 2, 1 + i % 2, '#d8f6ff'); q.globalAlpha = 1 }
  q.globalAlpha = .22; for (let y = 0; y < H - 14; y++) R(x0 + 14 - y * .1, y0 + 6 + y, y % 40 < 34 ? 5 : 0, 1, '#ffffff'); q.globalAlpha = 1; R(x0 - 3, y0 - 5, w + 6, 4, '#141224'); R(x0 - 2, y0 - 4, w + 4, 2, '#4a4f61');
  const say = (s, x, y, size, c) => { q.font = `400 ${Math.round(size * z)}px 'Jersey 20','Trebuchet MS',sans-serif`; q.textAlign = 'center'; q.lineJoin = 'round'; q.lineWidth = size * z / 5; q.strokeStyle = '#141224'; q.strokeText(s, X + x * z, Y + (y - WALL) * z); q.fillStyle = c; q.fillText(s, X + x * z, Y + (y - WALL) * z) };
  const p = near && places(d, T).map((p, i) => ({ ...p, i })).sort((a, b) => Math.abs(a.x - near) - Math.abs(b.x - near))[0]; if (p) say(`${FISH[p.f.k].name}, ${p.f.lb.toFixed(2)} lb`, MID, y0 - 10, 9, '#fff3d6'); else if (!d.swim.length) say('No fish yet', MID, 74, 9, '#fff3d6');
  q.restore();
  // the way out: the end of the garage wall
  R(LEFT - 3, top, 9, WALL - top + 3, '#141224'); R(LEFT - 2, top, 7, WALL - top + 2, '#8a5a2c'); R(LEFT - 2, top, 2, WALL - top + 2, '#b07a44');
  B(418, 18, 50, 13, '#2f7d34'); say('Backyard', 440, 27.5, 9, '#fff3d6'); for (let i = 0; i < 4; i++) R(460 + i, 21 + i, 1, 7 - i * 2, '#ffd23e');
}
return { TANKS, LEFT, END, MID, tankNo, all, mine, keep, share, read, places, draw };
})();
