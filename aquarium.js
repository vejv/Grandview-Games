// The aquarium at the far end of everyone's garage. Walk right to get there. The window for it is in game.js.
// Fish are kept in the save as equip.aqa, aqb and aqc, five letters and digits each: two for the kind, three for hundredths of a pound. Bigger tanks are ids in owned.
// Friends see them through x.aq0 to aq4 in the player's public record (board.js), two fish to a number.
const Aquarium = (() => {
const TANKS = [{ id: 'aq0', name: 'Starter Tank', holds: 3, cost: 0, w: 130 }, { id: 'aq1', name: 'Family Tank', holds: 5, cost: 400, w: 170, about: 'More room, with a sunken boat.' }, { id: 'aq2', name: 'Show Tank', holds: 7, cost: 2000, w: 215, about: 'Adds a castle.' }, { id: 'aq3', name: 'Giant Tank', holds: 10, cost: 7500, w: 262, about: 'Room for your ten favorites, and a treasure chest.' }];
const SLOTS = ['aqa', 'aqb', 'aqc'], ROW = 4, LEFT = 660, WIDE = Garage.W - LEFT, END = Garage.W, MID = 816;       // in the garage's room dots: where its part of the room starts, how wide that is, and the middle of the tank
const tankNo = p => Math.max(0, TANKS.findLastIndex(t => !t.cost || p.owned.includes(t.id))), all = () => TANKS.filter(t => t.cost).map(t => t.id), names = () => Object.keys(FISH);
const TOP = 30, GLASS = 46, BED = 107;      // down the wall: the tank's lid, where the glass starts, and the sand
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
  return d.swim.map((f, i) => { const L = long(f), run = Math.max(4, w - L - 10), t = (T * (7 + i * 37 % 6) / run + i * .377) % 2, back = t > 1, u = back ? 2 - t : t; return { f, L, back, x: x0 + 5 + L / 2 + run * (.5 - Math.cos(u * Math.PI) / 2 * .55 + (u - .5) * .45), y: GLASS + 10 + L * .22 + (i * 5 % 11) / 10.5 * (BED - GLASS - 14 - L * .44) + Math.sin(T * .9 + i * 2) * 2 } });
}
// the tank, drawn over the room. The same letters as Garage.draw, and near: which fish has its name showing
function draw({ q, X, Y, z, d, T, h, art, near }) {
  const WALL = Garage.WALL, R = (x, y, w, H, c) => { const a = Math.round(X + x * z), b = Math.round(Y + (y - WALL) * z); q.fillStyle = c; q.fillRect(a, b, Math.round(X + (x + w) * z) - a, Math.round(Y + (y + H - WALL) * z) - b) }, B = (x, y, w, H, c) => { R(x - 1, y - 1, w + 2, H + 2, '#141224'); R(x, y, w, H, c) };
  const w = TANKS[d.tank].w, x0 = MID - w / 2, sand = BED + 4, im = art.tanks(), put = (k, x, foot, wide, H = wide * TANKART[k][3] / TANKART[k][2]) => q.drawImage(im, ...TANKART[k], X + x * z, Y + (foot - H - WALL) * z, wide * z, H * z);
  q.save(); q.beginPath(); q.rect(X + LEFT * z, 0, WIDE * z, Y + h); q.clip(); q.imageSmoothingEnabled = false;
  { const cx = X + MID * z, cy = Y + (76 - WALL) * z, r = Math.min(w * .5 + 60, MID - LEFT) * z, l = q.createRadialGradient(cx, cy, 0, cx, cy, r); l.addColorStop(0, 'rgba(150,225,255,.42)'); l.addColorStop(1, 'rgba(110,190,255,0)'); q.fillStyle = l; q.fillRect(cx - r, cy - r, r * 2, r * 2) }      // its lamp lights the wall
  // Erick's tank with its stand, and what sits on the sand. The plants sway: they're drawn in strips, the top ones moving most
  R(x0 - 8, 138, w + 16, 5, '#14122455'); q.imageSmoothingEnabled = true; q.imageSmoothingQuality = 'high'; put('t' + d.tank, x0 - 5, TOP + 108, w + 10, 108);
  const weed = (k, x, wide, foot = sand) => { const [a, b, c, e] = TANKART[k], n = 14, H = wide * e / c, s = H / n; for (let i = 0; i < n; i++) q.drawImage(im, a, b + e * i / n, c, e / n, X + (x + Math.sin(T * 1.3 + i * .3 + x) * (n - 1 - i) ** 1.5 / 24) * z, Y + (foot - H + i * s - WALL) * z, wide * z, s * z + .6) };
  weed('tall', x0 + 6, 27); weed('short', x0 + w - 34, 25, sand + 1); if (d.tank) weed('tall', x0 + w - 52, 22, sand - 1);
  if (d.tank > 0) put('boat', x0 + 34, sand + 1, 46);
  if (d.tank > 1) put('castle', x0 + w - 104, sand, 52);
  if (d.tank > 2) { const o = Math.sin(T * .8) > .2, x = x0 + w / 2 - 29; put(o ? 'open' : 'chest', x, sand + 2, o ? 31.5 : 29); if (o) R(x + 14, sand - 30 - T * 12 % 14, 2, 2, '#e8fbff') }
  q.save(); q.beginPath(); q.rect(X + (x0 + 3) * z, Y + (GLASS - WALL) * z, (w - 6) * z, (sand - GLASS) * z); q.clip();      // nothing swims past the glass
  for (const p of places(d, T).sort((a, b) => a.L - b.L)) art.fish(p.f.k, X + p.x * z, Y + (p.y - WALL) * z, p.L * z, p.L * z, p.back); q.restore();
  for (let i = 0; i < 9; i++) { const t = (T * (.16 + i % 3 * .05) + i * .37) % 1, x = x0 + w * (i % 3 ? .9 : .07) + Math.sin(T * 2 + i) * 2 + i % 4; q.globalAlpha = .8; R(x, sand - 2 - t * (sand - GLASS - 12), 1 + i % 2, 1 + i % 2, '#d8f6ff'); q.globalAlpha = 1 }
  const say = (s, x, y, size, c) => { q.font = `400 ${Math.round(size * z)}px 'Jersey 20','Trebuchet MS',sans-serif`; q.textAlign = 'center'; q.lineJoin = 'round'; q.lineWidth = size * z / 5; q.strokeStyle = '#141224'; q.strokeText(s, X + x * z, Y + (y - WALL) * z); q.fillStyle = c; q.fillText(s, X + x * z, Y + (y - WALL) * z) };
  const p = near && places(d, T).map((p, i) => ({ ...p, i })).sort((a, b) => Math.abs(a.x - near) - Math.abs(b.x - near))[0]; if (p) say(`${FISH[p.f.k].name}, ${p.f.lb.toFixed(2)} lb`, MID, TOP - 5, 9, '#fff3d6'); else if (!d.swim.length) say('No fish yet', MID, 78, 9, '#fff3d6');
  q.restore();
  B(418, 12, 50, 13, '#2f7d34'); say('Aquarium', 440, 21.5, 9, '#fff3d6'); for (let i = 0; i < 4; i++) R(460 + i, 15 + i, 1, 7 - i * 2, '#ffd23e');
}
return { TANKS, LEFT, END, MID, tankNo, all, mine, keep, share, read, places, draw };
})();
