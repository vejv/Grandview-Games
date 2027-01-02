// The seasons, by the date in Indiana: how the maps and the lakes look, what falls from the sky (n of them, and how many of those are near enough to see their shape), the lights, and the fish that only comes then.
// The pictures in img/ are fall. The other seasons are painted from them, the first time each one is needed.
// To see a season early, add ?season=winter (or spring, summer, fall) to the address. That changes the look only, never which fish are out
const Season = (() => {
const LIST = {
  winter: { name: 'Winter', months: '12 01 02', fish: 'frost', hello: 'Winter is here! Look for the Frost Pike until the end of February.', ground: '#dfe8f4', court: ['#dfe8f4', '#c9d6e8', '#f4f8ff', '#b9c4d6', '#cfdbea'], falls: ['#ffffff', '#e4eefb', '#cfe0f5'], n: 34, near: 14,
    trees: { far: ['#dfe9f5', '#c9d8ea', '#b7c8de', '#eef4fb', '#a5b8d1'], near: ['#eef4fb', '#d5e2f0', '#bfd0e4', '#f7fbff', '#a9bcd4'] }, tree: ['#8ea5c2', '#c9d8ea', '#f4f8ff'] },
  spring: { name: 'Spring', months: '03 04 05', fish: 'blossom', hello: 'Spring is here! Look for the Blossom Crappie until the end of May.', ground: '#4a9a30', court: ['#55a552', '#4a9a4a', '#6bbf5a', '#ffb7d5', '#3f8f3f'], falls: ['#ffc4dd', '#ffe1ee', '#ff9cc6'], n: 14, near: 9,
    trees: { far: ['#5fae5a', '#7cc46a', '#f2a5c8', '#ffc4dd', '#8ccf74'], near: ['#4a9a45', '#66b552', '#f08db8', '#ffb7d5', '#7cc45f'] }, tree: ['#c9608f', '#f29dc3', '#ffd0e4'] },
  summer: { name: 'Summer', months: '06 07 08', fish: 'firefly', hello: 'Summer is here! Look for the Firefly Bass until the end of August.', ground: '#2f7a26', court: ['#3f8f4a', '#357f42', '#55a552', '#ffe98a', '#2f6b3d'], falls: [], n: 0, flies: 1,
    trees: { far: ['#3f8a50', '#4c9a52', '#5cab54', '#357a48', '#6bb558'], near: ['#2c7538', '#357f42', '#46954a', '#2a6a3a', '#58a54e'] }, tree: ['#24683a', '#3a8a44', '#68b84f'] },
  fall: { name: 'Fall', months: '09 10 11', fish: 'harvest', hello: 'Fall is here! Look for the Harvest Walleye until the end of November.', ground: '#256322', court: ['#3f8f4a', '#357f42', '#55a552', '#ffe98a', '#2f6b3d'], falls: ['#ff9630', '#e2d034', '#c8501c'], n: 12, near: 9 }
};
const want = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('season');
let shown = Object.hasOwn(LIST, want || '') ? want : null;
const of = day => Object.keys(LIST).find(k => LIST[k].months.includes(day.slice(5, 7))), lit = day => day.slice(5, 7) === '12' || day.slice(5) <= '01-06';      // the lights are up from December 1 to January 6
let today = '2026-10-01', id = 'fall', lights = false;
// call it now and then with the date. True when the season has just changed
function set(day) { today = day; const was = id + lights; id = shown || of(day); lights = shown ? id === 'winter' : lit(day); return was !== id + lights }
const fish = () => LIST[of(today)].fish;
const lim = v => v < 0 ? 0 : v > 1 ? 1 : v;
// each picture, painted: leaves and grass first, then the trees that were already orange and yellow. The buildings are brown and yellow too, so on those only the green changes
// parts of a picture that aren't trees and keep their color: Autumn Lake's cabins and Heritage Lake's, the cove's lighthouse and its house, and on its map the lighthouse, canoe, tents, fire, bridge and dock. On the Market, the two fish signs
const STILL = { markethouse: [[118, 56, 187, 91], [266, 101, 306, 126]], autumnback: [[226, 212, 318, 271], [410, 216, 496, 271], [596, 222, 670, 266], [886, 211, 974, 271]], heritageback: [[149, 258, 294, 351], [557, 287, 649, 346], [1449, 295, 1524, 340], [1876, 268, 2006, 349]], coveback: [[860, 50, 1030, 286]],
  covemap: [[804, 668, 852, 804], [659, 1081, 721, 1117], [664, 141, 733, 203], [929, 110, 995, 172], [888, 172, 940, 224], [1127, 246, 1227, 320], [496, 1088, 649, 1129]],
  pioneermap: [[2002, 708, 2160, 859], [2042, 892, 2175, 1040], [1692, 992, 1869, 1139], [1703, 1157, 1891, 1305], [324, 855, 560, 988], [840, 159, 981, 243], [804, 225, 1128, 538]], roundmap: [[685, 550, 940, 800]] };      // Pioneer Park: the infields, the playground and the pool. The roundabout: its bricks and flowers
const DOTS = { map: 2, pondmap: 2.03, covemap: 1.92, autumnmap: 1.08, heritagemap: 1.96, pioneermap: 2.19, roundmap: 1.82 };      // how many dots of each map's picture are one on the map
const done = {}, BULBS = {}, HUES = ['#fc121b', '#fdde14', '#67d922', '#0b8ffe', '#fd7b01'], OFF = ['#940614', '#a27405', '#305718', '#20327c', '#9b3801'];
function paint(name, img) {
  if (id === 'fall') return img; const key = name + id; if (done[key]) return done[key]; for (const k in done) if (!k.endsWith(id)) delete done[k];
  const c = document.createElement('canvas'), W = c.width = img.width, H = c.height = img.height, x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); const D = x.getImageData(0, 0, W, H), a = D.data, map = name.endsWith('map'), soil = /^(pond|cove|autumn)bank$/.test(name), red = name === 'autumnback' || name === 'coveback' || name === 'covemap' || name === 'autumnbank', still = STILL[name] || [], tree = ['spots', 'markethouse', 'court', 'cover'].includes(name) ? 0 : 1, leaf = map && id === 'winter' ? new Uint8Array(W * H) : null;
  for (let i = 0, p = 0; i < a.length; i += 4, p++) {
    if (!a[i + 3]) continue; const r = a[i] / 255, g = a[i + 1] / 255, b = a[i + 2] / 255, X = p % W, Y = p / W | 0, kept = still.some(q => X >= q[0] && X < q[2] && Y >= q[1] && Y < q[3]) && !(name === 'autumnback' && r > (Y < 246 ? .2 : .52) && b < r * .4);      // (leaves behind a cabin's roof do change)
    if (name === 'autumnback' && Y < 165 && b > .3 && g > r * .7 && r + g + b > 1.5) continue;      // the glow in the sky stays
    if (name === 'pioneermap' && X > 2414 && Y > 1297 && X < 2787 && Y < 1840) continue;      // the soccer field is swept
    const rosy = red && !kept ? lim((r - Math.max(g, b) * 1.6) * 6) : 0, mx = Math.max(r, g, b); if (mx < .05) continue; const s = (mx - Math.min(r, g, b)) / mx, v = .3 * r + .59 * g + .11 * b;
    const haze = id === 'winter' && name === 'heritageback' && Y > 235 ? lim((g * 1.12 - b) * 12) * lim((g - r * 1.5) * 6) : 0, green = kept && name === 'markethouse' ? 0 : Math.max(haze, lim((g - Math.max(r * .96, b * 1.02)) * 9)), warm = tree * lim((r - g * 1.12) * 4) * (name === 'park' || name === 'back' ? 1 : lim((g - b * 1.25) * 6)) * lim((s - (soil ? .8 : .62)) * 5) * (kept ? 0 : 1), yellow = (kept ? 0 : 1) * (name === 'court' ? lim((g - r * .8) * 9) : tree) * lim((Math.min(r, g) - b * 1.9) * 5) * lim((s - .55) * 5); let k, R, G, B;
    if (id === 'winter') {                               // shadows go blue, and everything else to snow
      k = Math.max(green, Math.min(1, yellow * 1.6), warm, rosy, soil && Y > H * (name === 'pondbank' ? .055 : .11) && r > b * 1.25 ? .62 : 0); if (k < .02) continue; const t = lim((v - .07) / .42) ** .62;
      if (t < .5) { R = .13 + .98 * t; G = .2 + 1.04 * t; B = .3 + 1.12 * t } else { const u = t * 2 - 1; R = .62 + .35 * u; G = .72 + .265 * u; B = .86 + .14 * u }
      if (leaf && green > .7) leaf[p] = v < .22 ? 1 : 2;
    } else {
      k = Math.max(warm, rosy, yellow * (1 - green)); if (k > .02) { if (id === 'spring' && (!name.startsWith('autumnba') || rosy > .5)) { R = Math.min(1, v * 1.35 + .2); G = v * .95; B = Math.min(1, v * 1.15 + .12) } else { const q = id === 'spring' ? .75 : .5; R = v * q; G = Math.min(1, v * 1.15 + .04); B = v * .32 } }
      else if (green > .02) { k = green; if (id === 'spring') { R = Math.min(1, r * 1.12 + .02); G = Math.min(1, g * 1.1 + .02); B = b * 1.02 } else { R = r * .9; G = g * .98; B = b * .82 } } else continue;
    }
    a[i] = (r * (1 - k) + R * k) * 255; a[i + 1] = (g * (1 - k) + G * k) * 255; a[i + 2] = (b * (1 - k) + B * k) * 255;
  }
  x.putImageData(D, 0, 0); if (leaf) BULBS[name] = string(leaf, W, H, DOTS[name] || 1); return done[key] = c;
}
// where to hang lights: trees, which are leafy and have dark gaps between the leaves, unlike lawns
// z: how many dots of the picture are one on the map, from DOTS
function string(leaf, W, H, z) {
  const out = [], rnd = n => { const v = Math.sin(n * 127.1) * 43758.5; return v - Math.floor(v) }; let n = 0;
  for (let y = 14; y < H / z - 14; y += 24) for (let x = 14; x < W / z - 14; x += 24) {
    n++; const X = x + rnd(n) * 14 - 7 | 0, Y = y + rnd(n + .5) * 14 - 7 | 0; let on = 0, dark = 0; for (let j = -7; j <= 7; j += 2) for (let i = -7; i <= 7; i += 2) { const q = leaf[Math.round((Y + j) * z) * W + Math.round((X + i) * z)]; if (q) on++; if (q === 1) dark++ }
    if (on < 34 || dark < 4 || dark > 26 || rnd(n + .2) < .45) continue; for (let i = 0; i < 7; i++) out.push([(X - 6 + i * 2) * z, (Y - 3 + Math.round(Math.sin(i / 6 * Math.PI) * 4) + (n % 2 ? 0 : i - 3 >> 1)) * z, (i + n) % 5]);
  }
  return out;
}
// lets go of the painted copies of these pictures
const drop = names => { for (const n of names) delete done[n + id] };
return { LIST, HUES, OFF, set, drop, show: k => { shown = k; set(today) }, paint, of, lit, fish, bulbs: name => lights ? BULBS[name] || [] : [], get id() { return id }, get now() { return LIST[id] }, get lights() { return lights }, get shown() { return shown } };
})();
if (typeof module !== 'undefined') module.exports = Season;
