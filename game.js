{
const $ = id => document.getElementById(id);
const cv = $('game'), g = cv.getContext('2d');
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join('');

// ================= game tables: change these to rebalance or add things =================
// avatars: add a row and an img/<id>.webp sheet with the same layout
window.AVATARS = { jagger: { name: 'Jagger', c: '#ff5a5f' }, cj: { name: 'CJ', c: '#5cb0ff' }, cole: { name: 'Cole', c: '#ffd23e' }, purple: { name: 'Purple', c: '#c98aff' } };
// fish, bait, lures and tackle boxes are in catalog.js
// hold: lb of fish the line is made for (pole and reel add up). react: seconds to follow a fish that turns.
// yank: ft of line per yank. cast: how far out. spd: how soon fish bite. hook: chance to keep a fish that shakes the hook
const ATTR = {
  hold: { n: 'Strength', max: 10, f: v => '+' + v + ' lb' }, react: { n: 'Reaction', max: .9, f: v => v.toFixed(2) + ' s' }, cast: { n: 'Casting', max: 1, f: v => Math.round(12 + v * 32) + ' ft' },
  holds: { n: 'Holds', max: 16, f: v => v + ' baits' },
  yank: { n: 'Yank', max: 5, f: v => v + ' ft' }, spd: { n: 'Bites', max: 1.6, f: v => Math.round(v * 100) + '%' }, hook: { n: 'Hook', max: .5, f: v => Math.round(v * 100) + '%' }
};
const GEAR = {
  pole: { tab: 'Poles', items: RODS },
  reel: { tab: 'Reels', items: REELS },
  bait: { tab: 'Live bait', items: BAITS },
  box: { tab: 'Tackle box', items: BOXES },
  extra: { tab: 'Accessories', items: [
    { id: 'cooler', name: 'Cooler',         cost: 80,  lvl: 1, art: 'graybox', about: 'Carry 10 fish instead of 5.' },
    { id: 'tires',  name: 'Fast Tires',     cost: 180, lvl: 2, c: '#20c4d6', about: 'Ride 35% faster.' },
    { id: 'bobber', name: 'Lucky Bobber',   cost: 260, lvl: 3, art: 'bob', about: '+0.7 s to yank when a fish bites.' },
    { id: 'gloves', name: 'Fishing Gloves', cost: 700, lvl: 5, c: '#e8a04a', about: 'Reaction +0.20 s, and the line calms down faster.' }] }
};
// HOME is the first Market, where riders start. Each place has its own, listed under market below
const HOME = [396, 123], RIDE = 118, ZOOM = 2, MAPW = 1287, MAPH = 1222;
// The places to ride, all drawn at the same size. ways: ride within r of x,y and you come out at to, in place go. bank: the water's edge, where a bike can stop to fish.
// lvl: the level it opens at. rare: how many times as many of the less common fish live there. market: where to stop to go in; the stand is drawn just right of it. solid: the stand is out in the open, so bikes go around it
const PLACES = [
  { map: 'map', market: HOME, runs: MASK_RUNS, bank: BANK, fish: [700, 822], sign: [712, 772], water: 'Lake', back: 'back', ways: [{ x: 6, y: 366, r: 17, go: 1, to: [985, 44], dir: 'down', label: 'Nana\'s Pond', at: [34, 340] }],
    deep: ['#0d5c99', '#0a5390', '#084b86', '#07437a', '#063b6d', '#053461'], glint: '#3f8fce' },
  { map: 'pondmap', market: [334, 316], solid: 1, runs: POND_RUNS, bank: POND_BANK, fish: [896, 520], sign: [800, 560], water: 'Nana\'s Pond', lvl: 3, rare: 2.5, back: 'pondback', ways: [{ x: 990, y: 6, r: 22, go: 0, to: [44, 366], dir: 'side', label: 'Grandview', at: [985, 60] }, { x: 24, y: 1204, r: 24, go: 0, to: [44, 366], dir: 'side', label: 'Grandview', at: [66, 1150] }],
    deep: ['#256b5c', '#1d5f55', '#17534e', '#124746', '#0e3b3d', '#0a3034'], glint: '#5fa890' }
];
// ==========================================================================================

const riderOf = window.riderOf = av => Object.hasOwn(AVATARS, av) ? av : { blue: 'cj', gold: 'cole' }[av] || 'jagger';   // saves made with the stand-ins they replaced
const has = id => P.owned.includes(id);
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
const cap = () => has('cooler') ? 10 : 5;
const freshPlayer = name => ({ name, av: 'jagger', coins: 0, xp: 0, lvl: 1, owned: ['pole0', 'reel0', 'bait0', 'box0'], equip: { pole: 'pole0', reel: 'reel0', bait: 'bait0', box: 'box0', t0: 'bait0' }, bucket: [], log: {}, sess: '', turn: 0, made: Date.now(), seen: Date.now() });

let P = null, pid = null, sess = null, joined = 0;      // the signed-in player
let scene = 'title', VW = 960, VH = 540, S = 1, T = 0, sound = true;
const me = { x: HOME[0], y: HOME[1], dir: 'down', flip: false, mv: false, ph: 0 };
const seen = new Map();                                  // peer -> smoothed copy for drawing
let catches = 0, lastFish = null;

// ---------- pictures ----------
const IMG = {}; let loaded = 0;
const pics = ['map', ...Object.keys(AVATARS), 'things', 'fish', 'walk', 'cover', 'pondmap', 'pondback', 'pondbank'].map(n => [n, 'img/' + n + '.webp']).concat([['back', 'img/lakeback.png']]);
const loading = Promise.all(pics.map(([n, src]) => new Promise((ok, no) => { const i = IMG[n] = new Image(); i.onload = () => { loaded++; ok() }; i.onerror = () => no(new Error(src)); i.src = src })));

for (const p of PLACES) { p.mask = new Uint8Array(MASK_W * MASK_H); let i = 0, v = 0; for (const r of p.runs) { if (v) p.mask.fill(1, i, i + r); i += r; v ^= 1 }
  if (p.solid) for (let y = p.market[1] - 5; y < p.market[1] + 9; y += 2) for (let x = p.market[0] + 9; x < p.market[0] + 77; x += 2) p.mask[(y >> 1) * MASK_W + (x >> 1)] = 0 }
let here = 0, fade = 0, landed = false; const place = () => PLACES[here];          // where I'm riding or fishing
const open = (x, y) => place().mask[(y >> 1) * MASK_W + (x >> 1)] === 1;

const pose = (av, name) => (ART[av] || SPR)[name];      // a rider's own frames, or the shared ones
function spr(ctx, av, name, x, y, o = {}) {              // draw a figure standing at x,y
  const f = pose(av, name), [sx, sy, w, h] = f.r, k = o.k || 1;
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(o.flip ? -k : k, k);
  ctx.drawImage(IMG[av], sx, sy, w, h, -f.a[0], -f.a[1], w, h); ctx.restore();
}
function thing(ctx, name, x, y, w) { const f = FISHART[name], [sx, sy, sw, sh] = f || THG[name], k = w / sw; ctx.drawImage(f ? IMG.fish : IMG.things, sx, sy, sw, sh, Math.round(x - w / 2), Math.round(y - sh * k / 2), Math.round(w), Math.round(sh * k)) }
const made = {}, sheet = (w, h, draw) => { const c = el('canvas', { width: w, height: h }); draw(c.getContext('2d')); return c };
// bait and lure pictures: pixel art from catalog.js with a dark outline, or the crankbait drawing in its own colors
const tackle = id => made[id] ??= PIX[id] ? sheet(PIX[id][0].length + 2, PIX[id].length + 2, x => {
  const at = (X, Y) => PIX[id][Y]?.[X] && PIX[id][Y][X] !== '.';
  PIX[id].forEach((row, Y) => [...row].forEach((ch, X) => { if (at(X, Y)) { x.fillStyle = INK.k; x.fillRect(X, Y + 1, 3, 1); x.fillRect(X + 1, Y, 1, 3) } }));
  PIX[id].forEach((row, Y) => [...row].forEach((ch, X) => { if (at(X, Y)) { x.fillStyle = INK[ch]; x.fillRect(X + 1, Y + 1, 1, 1) } }));
}) : sheet(THG.lure[2], THG.lure[3], x => { x.drawImage(IMG.things, ...THG.lure, 0, 0, THG.lure[2], THG.lure[3]); if (id === 'bait4') { x.globalCompositeOperation = 'source-atop'; x.globalAlpha = .68; x.fillStyle = '#ffc81e'; x.fillRect(0, 0, 999, 999) } });
// the red tackle box, recolored for each size
const boxArt = b => made[b.id] ??= sheet(THG.box[2], THG.box[3], x => {
  const put = () => x.drawImage(IMG.things, ...THG.box, 0, 0, THG.box[2], THG.box[3]); put();
  if (b.hue != null) { x.globalCompositeOperation = 'hue'; x.fillStyle = `hsl(${b.hue} 80% 50%)`; x.fillRect(0, 0, 999, 999); x.globalCompositeOperation = 'destination-in'; put() }
});
// a lure w wide with its middle at x,y. turn: 0 to 1, how far its blade or body has rolled
function drawLure(ctx, it, x, y, w, turn) {
  if (it.id === 'bait1') {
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
let ac;
function tone(f, d = .1, v = .08, type = 'square', at = 0, to) {
  if (!sound) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
    const o = ac.createOscillator(), a = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(a).connect(ac.destination); o.start(t); o.stop(t + d);
  } catch {}
}
const tune = (n, gap = .09, type = 'square') => n.forEach((f, i) => tone(f, .16, .07, type, i * gap));

// ---------- little messages ----------
function toast(msg, ms = 2600) { const p = document.createElement('p'); p.textContent = msg; $('toasts').append(p); while ($('toasts').children.length > 3) $('toasts').firstChild.remove(); setTimeout(() => p.remove(), ms) }
const setText = (el, s) => { if (el.textContent !== s) el.textContent = s };
Store.onStatus = s => setText($('save'), s);

function save() { if (!P) return; P.seen = Date.now(); P.at = [Math.round(me.x), Math.round(me.y)]; return Store.save(pid, P).then(ok => { if (ok === false) setText($('save'), 'This device can\'t save right now. Switch player and sign in again.'); return ok }) }
function gainXp(n) {
  P.xp += n; let up = false;
  while (P.xp >= need(P.lvl)) { P.xp -= need(P.lvl); P.lvl++; up = true }
  if (up) {
    tune([523, 659, 784, 1047, 1319], .1); toast('Level ' + P.lvl + '!', 4000);
    const f = Object.values(FISH).filter(f => f.lvl === P.lvl).map(f => f.name), n2 = Object.values(GEAR).flatMap(k => k.items).filter(i => i.lvl === P.lvl).length;
    if (f.length) toast(f.join(' and ') + ' will bite now.', 5000);
    for (const p of PLACES) if (p.lvl === P.lvl) toast(`${p.water} is open! Take the road out the west side.`, 6000);
    if (n2) toast(n2 + (n2 > 1 ? ' new items' : ' new item') + ' unlocked at the Market.', 5000);
  }
}

// ---------- small DOM builder: text always goes in as text ----------
function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) k === 'on' ? e.addEventListener(tag === 'form' ? 'submit' : 'click', v) : k === 'cls' ? e.className = v : k in e && k !== 'list' ? e[k] = v : e.setAttribute(k, v);
  e.append(...kids.filter(k => k != null && k !== false)); return e;
}
const panel = $('panel');
let panelKind = '';
function show(kind, ...kids) { const top = panelKind === kind ? panel.scrollTop : 0; panelKind = kind; panel.className = kind; panel.replaceChildren(...kids); panel.scrollTop = top; stopInput() }
function hide() { panelKind = ''; panel.replaceChildren(); panel.className = ''; cv.focus({ preventScroll: true }) }
function faceCanvas(av, name = 'face0') { const c = el('canvas', { width: 60, height: 60 }); drawFace(c, av, name); return c }
function drawFace(c, av, name) { const x = c.getContext('2d'), [sx, sy, w] = pose(av, name).r; x.imageSmoothingEnabled = false; x.clearRect(0, 0, 60, 60); x.drawImage(IMG[av], sx + 4, sy, w - 8, w - 8, 0, 0, 60, 60) }

// ---------- signing in ----------
let slow = false;
const known = () => (box('gg-known') || []).filter(k => typeof k?.name === 'string');   // players who have signed in on this device
function remember() { const k = { name: P.name, av: P.av, lvl: P.lvl, coins: P.coins }; box('gg-known', [k, ...known().filter(o => o.name.toLowerCase() !== k.name.toLowerCase())].slice(0, 6)) }
function titleScreen() {
  scene = 'title'; $('hud').hidden = $('pad').hidden = $('bBack').hidden = true; setText($('hint'), '');
  const win = el('div', { cls: 'win' });
  if (Store.error) win.append(el('p', { cls: 'err' }, Store.error), el('button', { on: () => location.reload() }, 'Reload'));
  else if (!Store.ready) win.append(el('p', {}, slow ? 'Still connecting. Check your connection if this doesn\'t finish.' : 'Connecting…'));
  else {
    const list = known();
    if (list.length) win.append(el('h2', {}, 'Who\'s playing?'), el('div', { cls: 'list' }, ...list.map(p =>
      el('button', { cls: 'pl', on: () => signInScreen(p.name) }, faceCanvas(riderOf(p.av)), el('span', {}, p.name, el('small', {}, `Level ${p.lvl | 0}, ${p.coins | 0} coins`))))));
    else win.append(el('p', {}, 'Pick a name and a PIN. Your level, coins and gear are saved under that name, on any phone or computer.'));
    win.append(el('div', { cls: 'rowb' }, el('button', { on: newScreen }, 'New player'), el('button', { cls: 'alt', on: () => signInScreen('') }, list.length ? 'Someone else' : 'I\'ve played before')));
  }
  const crew = Object.keys(AVATARS).map((a, i) => { const c = el('canvas', { width: 78, height: 76 }); spr(c.getContext('2d'), a, 'side' + i * 2, 39, 74); return c });
  show('title', el('div', { cls: 'start' }, el('div', { cls: 'crew', 'aria-hidden': 'true' }, ...crew), el('h1', {}, 'Grandview Games'), win));
}
const pinField = () => el('input', { id: 'pin', type: 'password', inputMode: 'numeric', autocomplete: 'off', maxLength: 4, pattern: '[0-9]{4}', required: true });
const nameField = () => el('input', { id: 'name', maxLength: 14, autocomplete: 'off', autocapitalize: 'words', spellcheck: false });
// one form for both: sign in, or make a new player
function nameForm(isNew, known) {
  const err = el('p', { cls: 'err', role: 'alert' }), name = known ? null : nameField(), pin = pinField(), go = el('button', { type: 'submit' }, isNew ? 'Next' : 'Sign in');
  if (isNew) name.placeholder = 'A nickname is fine';
  show('title', el('form', { cls: 'win', noValidate: true, on: async e => {
    e.preventDefault(); if (go.disabled) return;
    const n = known || name.value.trim().replace(/\s+/g, ' ');
    if (!n) { err.textContent = 'Type a name first.'; return name.focus() }
    if (!/^\d{4}$/.test(pin.value)) { err.textContent = 'The PIN needs 4 numbers.'; return pin.focus() }
    go.disabled = true; err.textContent = '';
    try {
      const id = await Store.signIn(n, pin.value, isNew);
      let d; try { [d] = await Promise.all([Store.load(id), Net.listen()]) } catch { Net.quit(); Store.signOut(); throw new Error('Can\'t reach your saved progress. Check the connection and try again.') }
      return avatarScreen(id, d || freshPlayer(n));
    } catch (e) { err.textContent = e.message; pin.value = ''; pin.focus() }
    go.disabled = false;
  } }, el('h2', {}, isNew ? 'New player' : known ? 'Hi, ' + known : 'Welcome back'), name && el('label', {}, 'Name', name), el('label', {}, isNew ? 'Make up a 4-digit PIN' : 'Your 4-digit PIN', pin),
    isNew && el('p', { cls: 'soft' }, 'You need this name and PIN to play on another phone, so remember them. Don\'t reuse a PIN that protects something real.'), err,
    el('div', { cls: 'rowb' }, go, el('button', { type: 'button', cls: 'alt', on: titleScreen }, 'Back'))));
  (name || pin).focus();
}
const signInScreen = name => nameForm(false, name), newScreen = () => nameForm(true);
function avatarScreen(id, d) {
  let pick = riderOf(d.av); const err = el('p', { cls: 'err', role: 'alert' });
  const row = el('div', { cls: 'avs' }, ...Object.entries(AVATARS).map(([a, v]) => {
    const c = el('canvas', { width: 76, height: 194 }), x = c.getContext('2d'); spr(x, a, 'stand', 38, 192);
    return el('button', { type: 'button', 'aria-pressed': a === pick, on: ev => { pick = a; for (const b of row.children) b.setAttribute('aria-pressed', b === ev.currentTarget) } }, c, el('b', {}, v.name));
  }));
  const go = el('button', { on: async () => { go.disabled = true; d.av = pick; if (!await enter(id, d, err)) go.disabled = false } }, 'Start riding');
  show('title', el('div', { cls: 'win' }, el('h2', {}, 'Pick your rider'), row, el('p', { cls: 'soft' }, `Level ${d.lvl}, ${d.coins} coins. Your gear, coins and level come with you whichever rider you pick.`), err,
    el('div', { cls: 'rowb' }, go, el('button', { cls: 'alt', on: () => leave() }, 'Back'))));
}
const playing = () => { const m = new Map(); for (const o of Net.others()) if (o.id !== pid && !m.has(o.id)) m.set(o.id, o); return [...m.values()] };
async function enter(id, d, err, resume) {
  pid = id;
  if (playing().length >= 4) { err.textContent = 'Four players are already out riding. Try again when someone leaves.'; pid = null; return false }
  P = Object.assign(freshPlayer(d.name), JSON.parse(JSON.stringify(d))); P.equip = Object.assign(freshPlayer('').equip, d.equip); if (!d.equip?.t0) delete P.equip.t0; P.av = riderOf(P.av); fixPack(!d.equip?.box);
  const log = JSON.parse(JSON.stringify(P.log)); sess = P.sess = resume || uid(); if (!resume) P.turn = (P.turn || 0) + 1;   // the rules let only the newest turn save
  joined = Date.now(); Net.begin(sess);
  const mine = sess; Promise.resolve(save()).then(() => { if (sess === mine) { Store.watch(id, mine); joinBoard(log) } }); remember();
  goTo(0); Object.assign(me, { x: HOME[0], y: HOME[1], dir: 'down', mv: false }); catches = 0; lastFish = null; F.st = 'idle';
  scene = 'ride'; $('hud').hidden = $('pad').hidden = false; hide(); hud(); tune([392, 523, 659, 784]);
  toast(P.bucket.length ? 'Welcome back, ' + P.name + '!' : 'Ride to the lake and catch some fish, ' + P.name + '!', 4500);
  return true;
}
function leave(msg, cls = 'err') { if (P) remember(); Net.quit(); Store.signOut(); P = null; pid = sess = null; LB.me = null; LB.log = null; LB.wait = []; titleScreen(); if (msg) panel.querySelector('.win')?.prepend(el('p', { cls }, msg)) }
Store.onChange = () => { if (scene === 'title' && loaded === pics.length) titleScreen() };
// the same player started somewhere else: stop here, so two devices can't overwrite each other
Store.onKick = () => { if (P) { Store.drop(); leave('You started playing on another device, so this one stopped. Your progress is safe there.') } };

// ---------- Leader Board ----------
// me: this player's record. all: everyone's, as last read. wait: what happened before the record was here
const LB = { me: null, all: {}, at: 0, log: null, wait: [], busy: null, cat: 'points', per: 'a', err: false };
function readBoard() {
  return LB.busy ??= Store.board().then(all => {
    LB.all = Object.fromEntries(Object.entries(all).map(([id, r]) => [id, Board.clean(r, Date.now())]).filter(([, r]) => r)); LB.at = Date.now(); LB.err = false; if (LB.me) LB.all[pid] = LB.me; return true;
  }).catch(() => { LB.err = true; return false }).finally(() => { LB.busy = null });
}
async function joinBoard(log) {
  const who = sess; LB.log = log; if (!await readBoard() || sess !== who || LB.me) return;
  const was = LB.all[pid]?.g || {}; LB.me = LB.all[pid] = Board.join(LB.all[pid], P, sess, log, Date.now()); saveBoard();
  const got = Board.MEDALS.filter(m => LB.me.g[m.id] && !was[m.id]); if (got.length) toast('Achievement: ' + list(got.map(m => m.n), 2) + '!', 5000);
  for (const f of LB.wait.splice(0)) f(LB.me);
}
function saveBoard() { LB.me.up = Date.now(); LB.me.lv = P.lvl; return Store.saveBoard(pid, LB.me) }
// do something to this player's record, now or as soon as it's here
function onBoard(f) { if (LB.me) f(LB.me); else { LB.wait.push(f); if (LB.log && !LB.busy) joinBoard(LB.log) } }
function boardCatch(f) {
  const c = { k: f.k, lb: f.lb, bait: P.equip.bait, hold: setup(f.k).hold }, log = P.log, now = Date.now();
  onBoard(b => {
    f.won = Board.land(b, c, Object.entries(LB.all).filter(([id, r]) => id !== pid && !r.test).map(([, r]) => Board.clean(r, now)), log, now); saveBoard();
    for (const m of f.won.got) toast('Achievement: ' + m.n + '!', 5000); if (f.won.got.length) tune([659, 784, 988, 1319], .08); if (Date.now() - LB.at > 60000) readBoard();
  });
}
const boardLose = (why, f) => onBoard(b => { Board.lose(b, why, f); saveBoard() });

// ---------- HUD ----------
function hud() {
  if (!P) return;
  drawFace($('face'), P.av, 'face0'); setText($('hName'), P.name); setText($('hLvl'), 'Level ' + P.lvl); $('xp').firstChild.style.width = Math.min(100, P.xp / need(P.lvl) * 100) + '%'; $('xp').setAttribute('aria-label', `Level ${P.lvl}, ${P.xp} of ${need(P.lvl)} experience`);
  setText($('hCoins'), P.coins + ' coins'); setText($('hBucket'), `Fish ${P.bucket.length}/${cap()}`);
}
function mini() {
  const c = $('mini'), x = c.getContext('2d'), k = c.width / MAPW; x.drawImage(IMG[place().map], 0, 0, c.width, c.height);
  const dot = (px, py, col, r = 3) => { x.fillStyle = '#141224'; x.fillRect(px * k - r - 1.5, py * k - r - 1.5, r * 2 + 3, r * 2 + 3); x.fillStyle = col; x.fillRect(px * k - r, py * k - r, r * 2, r * 2) };
  dot(...place().market, '#dd1322'); dot(...place().fish, '#fff3d6'); for (const w of place().ways) dot(clamp(w.x, 40, MAPW - 40), clamp(w.y, 40, MAPH - 40), '#ffd23e');
  for (const o of playing()) if (alongside(o)) dot(o.x, o.y, AVATARS[o.av].c);
  if (T % 1 < .75) dot(me.x, me.y, AVATARS[P.av].c, 4);
}

// ---------- the Market: turn in fish, shop ----------
let tab = 'sell';
// the Leader Board tab
const GLYPH = { up: ['...#...', '..###..', '.#####.', '...#...', '...#...', '...#...'], star: ['...#...', '..###..', '#######', '.#####.', '.##.##.', '##...##'], cup: ['#.###.#', '#.###.#', '.#####.', '...#...', '...#...', '.#####.'], sun: ['#..#..#', '..###..', '#######', '#######', '..###..', '#..#..#'], moon: ['..###..', '.##....', '##.....', '##.....', '.##...#', '..####.'] };
function medal(m, got) {
  const c = el('canvas', { width: 64, height: 60, 'aria-hidden': 'true' }), x = c.getContext('2d'), p = (X, Y, w, h, k) => { x.fillStyle = k; x.fillRect(X, Y, w, h) }, disc = (R, k) => { for (let y = -R; y < R; y += 2) { const w = Math.round(Math.sqrt(R * R - (y + 1) ** 2) / 2) * 2; p(32 - w, 36 + y, w * 2, 2, k) } };
  p(16, 0, 14, 22, '#141224'); p(34, 0, 14, 22, '#141224'); p(18, 0, 10, 20, got ? '#dd1322' : '#3a4a70'); p(36, 0, 10, 20, got ? '#3b6fc4' : '#3a4a70'); disc(24, '#141224'); disc(22, got ? m.c : '#33456f'); disc(17, got ? '#141224' : '#22325a'); disc(16, got ? m.c : '#2a3b66');
  if (m.art === 'fish') { if (!got) x.globalAlpha = .35; thing(x, 'bluegill', 32, 37, 28) } else if (GLYPH[m.art]) GLYPH[m.art].forEach((r, Y) => [...r].forEach((ch, X) => ch === '#' && p(21 + X * 3, 27 + Y * 3, 3, 3, got ? '#141224' : '#5b6f9f')));
  else { x.font = `400 ${m.art.length > 2 ? 21 : 26}px 'Jersey 20','Trebuchet MS',sans-serif`; x.textAlign = 'center'; x.fillStyle = got ? '#141224' : '#5b6f9f'; x.fillText(m.art, 32, m.art.length > 2 ? 43 : 45) }
  return c;
}
const face = r => faceCanvas(riderOf(r.av)), day = t => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const SCORE = { p: v => v + ' points', lb: v => v.toFixed(2) + ' lb', in: v => v + ' in', n: v => v + ' fish', k: v => v + (v === 1 ? ' kind' : ' kinds'), w: v => v.toFixed(1) + ' lb' };
const pick = (label, opts, on, go) => { const s = el('select', { 'aria-label': label }, ...opts.map(([v, n]) => el('option', { value: v, selected: v === on }, n))); s.addEventListener('change', () => go(s.value)); return s };
function boardRows() {
  if (Date.now() - LB.at > 15000 && !LB.busy && !LB.err) readBoard().then(() => { if (panelKind === 'home' && tab === 'board') homeScreen() });
  if (LB.err) { LB.err = false; return [el('p', {}, 'The Leader Board can\'t be reached right now. Your catches still count.'), el('button', { cls: 'alt', on: homeScreen }, 'Try again')] }
  if (!LB.at) return [el('p', {}, 'Loading the Leader Board…')];
  const all = Object.fromEntries(Object.entries(LB.all).map(([id, r]) => [id, id === pid ? r : Board.clean(r, Date.now())])), q = Board.BOARDS.find(b => b.id === LB.cat), rows = Board.rank(all, LB.cat, LB.per, pid), P0 = Board.POINTS, at = rows.findIndex(r => r.id === pid), again = () => { tone(520); homeScreen() };
  const line = (r, i) => el('button', { cls: 'rank' + (r.id === pid ? ' me' : ''), on: () => profileScreen(r.r) }, el('span', { cls: 'n n' + (i + 1) }, i + 1), face(r.r), el('span', { cls: 'who' }, r.r.n, el('small', {}, r.r.test ? 'Test player, only you see this' : r.k ? FISH[r.k].name : 'Level ' + r.r.lv)), el('span', { cls: 'money' }, SCORE[q.by](r.v)));
  return [el('div', { cls: 'picks' }, pick('Leader board', Board.BOARDS.map(b => [b.id, b.n]), LB.cat, v => { LB.cat = v; again() }), pick('Time period', Object.entries(Board.PERIODS), LB.per, v => { LB.per = v; again() })),
    ...(rows.length ? rows.slice(0, 10).map(line) : [el('p', {}, LB.per === 'a' ? 'Nobody is on this board yet. Catch one and take first place.' : 'Nothing caught yet. Catch one and take first place.')]), at > 9 && line(rows[at], at),
    el('p', { cls: 'soft' }, 'Tap a player to see their achievements.'),
    el('h3', {}, 'Fun awards, all time'), ...Board.holders(all, pid, Date.now()).map(a => el('div', { cls: 'award' }, el('div', {}, el('b', {}, a.n), el('p', { cls: 'soft' }, a.how)), el('div', { cls: 'won' }, ...(a.win ? [el('b', {}, a.win.r.n), el('p', { cls: 'soft' }, a.f(a.win.v) + (a.win.k ? ', ' + FISH[a.win.k].name : ''))] : [el('p', { cls: 'soft' }, 'Nobody yet')])))),
    el('h3', {}, 'How to earn points'), el('p', { cls: 'soft' }, `Any fish ${P0.fish}. A kind you've never caught ${P0.kind}. Beating your own record ${P0.best}. Taking the lead for biggest fish of the day ${P0.day} (once a day) or of the month ${P0.month} (once a month). Beating someone else's record for a kind of fish ${P0.record}. Catching all ${Board.COMPLETE} Indiana fish ${P0.all}. Days start at midnight, Indiana time.`)].filter(Boolean);
}
// a player's totals, achievements and latest catches
function profile(r) {
  const big = Object.entries(r.a.f).sort((x, y) => y[1] - x[1])[0], long = Object.entries(r.a.f).filter(f => f[1]).map(([k, lb]) => [k, inches(k, lb)]).sort((x, y) => y[1] - x[1])[0], fav = Board.favorite(r.b), n = Object.keys(r.g).length;
  const stats = [['Fish caught', r.a.n], ['Kinds of fish', Object.keys(r.a.f).length + ' of ' + Object.keys(FISH).length], ['Biggest fish', big?.[1] ? `${big[1].toFixed(2)} lb ${FISH[big[0]].name}` : 'None yet'], ['Longest fish', long ? `${long[1]} in ${FISH[long[0]].name}` : 'None yet'], ['Total weight', r.a.w.toFixed(1) + ' lb'], ['Points', r.a.p], ['Fishing sessions', r.x.trips?.v || 0], ['Favorite fish', r.v ? FISH[r.v].name : 'None yet'], ['Favorite bait', fav ? BAITS.find(b => b.id === fav).name : 'None yet']];
  return [el('dl', {}, ...stats.map(([k, v]) => el('div', {}, el('dt', {}, k), el('dd', {}, v)))), el('h3', {}, `Achievements: ${n} of ${Board.MEDALS.length}`),
    el('div', { cls: 'medals' }, ...Board.MEDALS.map(m => { const t = r.g[m.id], at = !t && m.at?.(r); return el('div', { cls: 'medal' + (t ? '' : ' locked') }, medal(m, t), el('div', {}, el('b', {}, m.n), el('p', { cls: 'soft' }, m.how), el('p', { cls: 'soft' }, t ? 'Earned ' + day(t) : at ? `${Math.min(...at)} of ${at[1]}` : 'Not yet'))) })),
    r.r.length && el('h3', {}, 'Latest catches'), ...r.r.map(c => el('div', { cls: 'it slim' }, icon('fish', c.k), el('div', {}, el('b', {}, FISH[c.k].name), el('p', { cls: 'soft' }, `${BAITS.find(b => b.id === c.b).name}, ${day(c.t)}`)), el('span', { cls: 'on' }, `${inches(c.k, c.lb)} in, ${c.lb.toFixed(2)} lb`)))].filter(Boolean);
}
function profileScreen(r) { tone(660); show('profile', el('div', { cls: 'win wide' }, el('div', { cls: 'rowb' }, face(r), el('h2', { cls: 'grow' }, r.n), el('span', { cls: 'money' }, 'Level ' + r.lv)), el('div', { cls: 'items' }, ...profile(r)), el('div', { cls: 'rowb' }, el('button', { cls: 'alt', on: homeScreen }, 'Back to the Leader Board')))) }
function icon(kind, it) {
  const c = el('canvas', { width: 64, height: 48 }), x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  const px = (X, Y, w, h, col) => { x.fillStyle = col; x.fillRect(X, Y, w, h) };
  if (kind === 'fish') { const f = FISHART[it], q = f || THG[it], [, , w, h] = q, k = Math.min(60 / w, 44 / h); x.drawImage(f ? IMG.fish : IMG.things, ...q, 32 - w * k / 2, 24 - h * k / 2, w * k, h * k); return c }
  if (kind === 'bait') { if (it.id === 'bait1') drawLure(x, it, 32, 24, 54, 0); else { const m = tackle(it.id), z = Math.min(60 / m.width, 46 / m.height), k = PIX[it.id] ? Math.floor(z) : z; x.drawImage(m, Math.round(32 - m.width * k / 2), Math.round(24 - m.height * k / 2), m.width * k, m.height * k) } return c }
  if (kind === 'box') { const h = 26 + BOXES.indexOf(it) * 7, m = boxArt(it), w = h * m.width / m.height; x.drawImage(m, 32 - w / 2, 47 - h, w, h); return c }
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
  lures: 'Lures have no bobber. Cast one out, hold Reel, and steer it past the fish. Bites is how soon they go for it, and Hook is how well it holds on.',
  box: 'Only what\'s in your tackle box goes to the lake with you. Everything else you own waits here on your shelf.' };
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
function homeScreen() {
  const tabs = { sell: 'Turn in fish', board: 'Leader Board', medals: 'Achievements', pole: 'Poles', reel: 'Reels', live: 'Live bait', lures: 'Lures', box: 'Tackle box', extra: 'Accessories' }, kind = tab === 'live' || tab === 'lures' ? 'bait' : tab, items = el('div', { cls: 'items' });
  if (tab === 'sell') {
    if (!P.bucket.length) items.append(el('p', {}, 'Your bucket is empty. Ride to the lake, catch some fish and bring them here.'));
    else {
      items.append(...P.bucket.map(f => el('div', { cls: 'it' }, icon('fish', f.k), el('div', {}, el('b', {}, FISH[f.k].name), el('p', {}, `${inches(f.k, f.lb)} in, ${f.lb.toFixed(2)} lb`)), el('span', { cls: 'money' }, worth(f) + ' coins'))));
      const sum = P.bucket.reduce((a, f) => a + worth(f), 0);
      items.append(el('button', { on: () => { P.coins += sum; P.bucket = []; tune([784, 988, 1175, 1568], .07); toast('+' + sum + ' coins'); save(); hud(); homeScreen() } }, `Turn in ${P.bucket.length} fish for ${sum} coins`));
    }
  } else if (tab === 'board') items.append(...boardRows().flat());
  else if (tab === 'medals') items.append(...(LB.me ? profile(LB.me) : [el('p', {}, 'Loading your achievements…')]));
  else items.append(...(ABOUT[tab] ? [el('p', { cls: 'soft' }, ABOUT[tab] + (tab !== 'pole' && tab !== 'reel' ? '' : ` Right now your pole and reel hold ${setup().hold} lb.`))] : []), ...(tab === 'box' ? boxRows() : []), ...GEAR[kind].items.filter(it => kind !== 'bait' || !!it.lure === (tab === 'lures')).map(it => {
    const own = has(it.id), on = own && (kind === 'extra' || P.equip[kind] === it.id), lock = P.lvl < it.lvl, small = kind === 'box' && it.holds < eq('box').holds;
    const buy = () => {
      if (P.coins < it.cost || has(it.id)) return; P.coins -= it.cost; P.owned.push(it.id); let msg = it.name + ' is yours!';
      if (kind === 'bait') { if (room() > 0) useBait(it.id); else msg += ' Your tackle box is full, so it\'s on your shelf here.' }
      else if (kind === 'box') { P.equip.box = it.id; setPack([...packed(), ...shelf().slice(0, room()).map(b => b.id)]) } else if (kind !== 'extra') P.equip[kind] = it.id;
      tune([523, 784, 1047]); toast(msg); save(); hud(); homeScreen();
    };
    const b = on ? el('span', { cls: 'on' }, kind === 'extra' ? 'Yours' : 'Using') : small ? el('span', { cls: 'on' }, own ? 'Yours' : 'Yours is bigger')
      : own ? el('button', { cls: 'alt', on: () => { if (kind === 'bait') useBait(it.id); else P.equip[kind] = it.id; tone(660); save(); homeScreen() } }, 'Use')
      : el('button', { disabled: lock || P.coins < it.cost, on: buy }, lock ? 'Level ' + it.lvl : it.cost + ' coins');
    return el('div', { cls: 'it' + (lock && !own ? ' locked' : '') }, icon(kind, it), el('div', {}, el('b', {}, it.name), el('p', {}, it.about + (kind === 'bait' && own ? packed().includes(it.id) ? ' It\'s in your box.' : ' It\'s on your shelf.' : '')), it.takes && el('p', { cls: 'soft' }, takers(it)), it.spec && el('p', { cls: 'soft' }, it.spec, el('br'), bestFor(it)), kind !== 'extra' && bars(it, on ? null : eq(kind))), b);
  }));
  show('home', el('div', { cls: 'win wide' }, el('div', { cls: 'rowb' }, el('h2', { cls: 'grow' }, 'Market'), el('span', { cls: 'money' }, P.coins + ' coins')),
    el('div', { cls: 'tabs', role: 'tablist' }, ...[['sell'], ['pole', 'reel', 'live', 'lures', 'box', 'extra'], ['board', 'medals']].map(row => el('div', { cls: 'trow' + (row.length > 2 ? ' many' : ''), role: 'presentation' }, ...row.map(k => el('button', { role: 'tab', 'aria-selected': k === tab, on: () => { tab = k; homeScreen() } }, tabs[k]))))), items,
    el('div', { cls: 'rowb' }, el('button', { cls: 'alt', on: hide }, 'Back to the bike'))));
}
function logScreen() {
  show('log', el('div', { cls: 'win' }, el('h2', {}, 'Fish log'), el('p', { cls: 'soft' }, `You've caught ${Object.keys(FISH).filter(k => P.log[k]).length} of ${Object.keys(FISH).length} kinds.`), el('div', { cls: 'items' }, ...Object.entries(FISH).map(([k, f]) => {
    const r = P.log[k], on = BAITS.filter(b => b.takes[k]).map(b => b.name);
    return el('div', { cls: 'it' + (r ? '' : ' locked') }, icon('fish', k), el('div', {}, el('b', {}, f.name), el('p', {}, r ? `Caught ${r.n}. Biggest ${inches(k, r.best)} in, ${r.best.toFixed(2)} lb` : 'Not caught yet'),
      el('p', { cls: 'soft' }, `${COMMON(f)}. ${f.len.join(' to ')} in, ${f.lb.join(' to ')} lb`), el('p', { cls: 'soft' }, 'Takes: ' + on.join(', '))), el('span', { cls: 'on' }, P.lvl >= f.lvl ? '' : 'Level ' + f.lvl));
  })), el('div', { cls: 'rowb' }, el('button', { cls: 'alt', on: hide }, 'Close'))));
}
async function invite() {
  const url = location.origin + location.pathname;
  try { if (navigator.share && touch) await navigator.share({ title: 'Grandview Games', url }); else { await navigator.clipboard.writeText(url); toast('Link copied. Send it to a friend.') } }
  catch (e) { if (e?.name !== 'AbortError') toast(url, 8000) }
}
// a web page can't close itself, so quitting saves, signs out and says it's safe to close
async function quitGame(e) {
  const b = e.currentTarget, who = sess; let refused = false;
  b.disabled = true; b.textContent = 'Saving…'; save().then(ok => { refused = ok === false }); await Store.flush(4000);
  if (!P || sess !== who) return;
  if (refused) leave('This device couldn\'t save your latest progress. Sign in again to check it.');
  else if (Store._busy || Store._next) leave('You\'re offline. Your latest progress is kept on this device and saves the next time you sign in here.');
  else leave('Your progress is saved. You can close this page, or pick a player to ride again.', 'done');
}
function menuScreen() {
  const os = playing();
  show('menu', el('div', { cls: 'win' }, el('h2', {}, 'Menu'), el('p', {}, os.length ? 'Out riding with you: ' + os.map(o => `${o.name} (level ${o.lv})`).join(', ') : Net.on ? 'Nobody else is out riding right now. Up to 4 can play together.' : 'You\'re offline. Other players show up when the connection is back.'),
    el('p', { cls: 'soft' }, 'Ride with the arrow keys or WASD, or drag anywhere with a finger. Space is the red button. The road out the west side leads to Nana\'s Pond, deep in the woods, where there\'s a second Market. It opens at level 3, and rare fish are easier to find there. At the water, walk along the bank with Left and Right. Hold Cast and let go to throw. The longer you hold, the farther it goes, and the bigger the fish. Fish like logs, weeds and trees, but your line can catch on them. A snag costs you the bait, and the more often you cast into them, the more it happens. With live bait, press Yank when the bobber goes under. With a lure, hold Reel to bring it in, steer it past the fish with Left and Right, and press Yank when one strikes. Your tackle box holds the bait and lures you can switch between at the lake. Once a fish is on, lean Left or Right the same way the fish swims, and keep yanking or reeling to bring it in. Lean the wrong way or pull too hard and the line snaps.'),
    el('div', { cls: 'rowb' }, el('button', { on: hide }, 'Keep playing'), el('button', { cls: 'alt', on: e => { sound = !sound; e.currentTarget.textContent = sound ? 'Sound: on' : 'Sound: off' } }, sound ? 'Sound: on' : 'Sound: off'), el('button', { cls: 'alt', on: invite }, 'Invite'), el('button', { cls: 'alt', on: quitGame }, 'Save and quit'))));
}

// ---------- controls ----------
const keys = new Set(); let stick = null, held = false, leanB = 0;            // leanB: the Left or Right button being held
const KEY = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
const lean = () => leanB || (keys.has('l') ? -1 : 0) + (keys.has('r') ? 1 : 0);
function stopInput() { keys.clear(); leanB = 0; stick = null; $('stick').hidden = true; if (held) release() }
addEventListener('keydown', e => {
  if (scene === 'title') return;
  if (panelKind) { if (e.key === 'Escape') { panelKind === 'catch' ? keep() : hide() } else if (panelKind === 'catch' && (e.code === 'Space' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); keep() } return }
  if (KEY[e.code]) { keys.add(KEY[e.code]); e.preventDefault() }
  else if (e.code === 'Space' || e.code === 'Enter') { if (e.target.tagName === 'BUTTON' && !['bAct', 'bLeft', 'bRight'].includes(e.target.id)) return; e.preventDefault(); if (!e.repeat) press() }
  else if (e.code === 'KeyT' && scene === 'lake') tackleScreen();
  else if (e.key === 'Escape') scene === 'lake' ? leaveLake() : menuScreen();
});
addEventListener('keyup', e => { if (KEY[e.code]) keys.delete(KEY[e.code]); if (e.code === 'Space' || e.code === 'Enter') release() });
addEventListener('blur', stopInput);
document.addEventListener('visibilitychange', () => document.hidden && stopInput());
cv.addEventListener('pointerdown', e => { if (!P || panelKind) return; cv.focus({ preventScroll: true }); if (scene === 'lake') return; stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; cv.setPointerCapture(e.pointerId); const s = $('stick'); s.hidden = false; s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px'; s.firstChild.style.transform = '' });
cv.addEventListener('pointermove', e => { if (stick?.id !== e.pointerId) return; let dx = e.clientX - stick.x, dy = e.clientY - stick.y; const m = Math.hypot(dx, dy), k = m > 45 ? 45 / m : 1; stick.dx = m > 10 ? dx / m : 0; stick.dy = m > 10 ? dy / m : 0; $('stick').firstChild.style.transform = `translate(${dx * k}px,${dy * k}px)` });
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, e => { if (stick?.id === e.pointerId) { stick = null; $('stick').hidden = true } });
$('bAct').addEventListener('pointerdown', e => { e.preventDefault(); $('bAct').setPointerCapture(e.pointerId); press() });
for (const t of ['pointerup', 'pointercancel']) $('bAct').addEventListener(t, release);
for (const [id, d] of [['bLeft', -1], ['bRight', 1]]) {
  $(id).addEventListener('pointerdown', e => { e.preventDefault(); $(id).setPointerCapture(e.pointerId); leanB = d });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $(id).addEventListener(t, () => { if (leanB === d) leanB = 0 });
}
$('bBack').addEventListener('click', () => leaveLake()); $('bBox').addEventListener('click', () => tackleScreen());
$('bLog').addEventListener('click', () => logScreen()); $('bMenu').addEventListener('click', () => menuScreen());
document.addEventListener('contextmenu', e => { if (e.target.tagName !== 'INPUT') e.preventDefault() });

function goTo(i) { here = i; Bank.COVER = Bank.LAKES[i]; F.st = 'idle' }
const shut = i => P.lvl < (PLACES[i].lvl || 1); let told = 0;
// ride into a way out and you're in the next place
function ways() {
  const w = me.mv && place().ways.find(w => Math.hypot(me.x - w.x, me.y - w.y) < w.r); if (!w) return;
  if (shut(w.go)) { if (T > told) { told = T + 6; tone(180, .2); toast(`${w.label} opens at level ${PLACES[w.go].lvl}. You're level ${P.lvl}. Catch more fish at the lake to level up.`, 5000) } return }
  goTo(w.go); me.x = w.to[0]; me.y = w.to[1]; me.dir = w.dir; me.flip = false; me.mv = false; stick = null; $('stick').hidden = true; landed = true; fade = 1; tune(w.go ? [523, 659, 784, 1047] : [784, 659, 523], .09); toast(w.go ? 'Welcome to Nana\'s Pond!' : 'Back in Grandview', 3000);
}
const alongside = o => o.place === here;
function near() {
  const BANK = place().bank, [mx, my] = place().market; if (Math.hypot(me.x - mx, me.y - my) < 30) return 'home';
  let d = 1e9; for (let i = 1; i < BANK.length; i++) { const [a, b] = BANK[i - 1], [c, e] = BANK[i], t = clamp(((me.x - a) * (c - a) + (me.y - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2), 0, 1); d = Math.min(d, Math.hypot(me.x - a - t * (c - a), me.y - b - t * (e - b))) }
  return d < (here ? 24 : 17) || (!here && me.x > 844 && me.x < 892 && me.y > 895 && me.y < 924) ? 'lake' : '';
}
function press() {
  if (panelKind || !P || held) return; held = true;
  if (scene === 'ride') { const n = near(); held = false; if (n === 'home') { tab = 'sell'; $('toasts').replaceChildren(); tone(520); if (!packed().length) { setPack(['bait0']); save(); toast('Fresh Red Worms are in your tackle box. They\'re always free.', 4500) } homeScreen() } else if (n === 'lake') { scene = 'lake'; F.st = 'idle'; stepUp(); tone(440, .2, .08, 'triangle', 0, 880); if (P.bucket.length >= cap()) toast('Your bucket is full. Ride to the Market to turn in your fish.') } }
  else if (scene === 'lake') fishPress();
}
function release() { if (!held) return; held = false; if (scene === 'lake') fishRelease() }
function leaveLake() { if (scene !== 'lake') return; F.st = 'idle'; scene = 'ride'; held = false; cv.focus({ preventScroll: true }) }

// ---------- riding ----------
function ride(dt) {
  let dx = keys.has('r') - keys.has('l'), dy = keys.has('d') - keys.has('u'); if (stick && !dx && !dy) { dx = stick.dx; dy = stick.dy }
  me.mv = false; if (!dx && !dy) landed = false; if (!dx && !dy || panelKind || landed) return;       // landed: let go first, so nobody rides straight back
  const v = RIDE * (has('tires') ? 1.35 : 1) * dt, a = Math.atan2(dy, dx);
  for (const off of [0, .35, -.35, .7, -.7, 1.05, -1.05, 1.3, -1.3]) {       // steer along the curb instead of stopping dead
    const c = Math.cos(a + off), s = Math.sin(a + off), k = Math.cos(off) * .5 + .5, nx = me.x + c * v * k, ny = me.y + s * v * k;
    if (open(nx, ny) && open(nx + c * 3, ny + s * 3)) {
      me.x = nx; me.y = ny; me.mv = true; me.ph += v * k * .16;
      if (Math.abs(dx) > .38) { me.dir = 'side'; me.flip = dx < 0 } else me.dir = dy < 0 ? 'up' : 'down';
      return ways();
    }
  }
}
function rider(av, x, y, dir, flip, ph, name, col) {
  g.fillStyle = '#14122455'; g.beginPath(); g.ellipse(x, y - 1, dir === 'side' ? 30 : 12, 5, 0, 0, 7); g.fill();
  spr(g, av, dir + (Math.floor(ph) % (dir === 'side' ? 8 : 4)), x, y, { flip: dir === 'side' && flip }); text(name, x, y - 84, 16, col);
}
function sign(label, x, y) {
  const b = Math.round(Math.sin(T * 3) * 4); g.font = "400 22px 'Jersey 20','Trebuchet MS',sans-serif"; const w = Math.ceil(g.measureText(label).width) + 20;
  boxy(x - w / 2, y - 34 + b, w, 28, '#dd1322'); g.fillStyle = '#141224'; for (let i = 0; i < 7; i++) g.fillRect(x - 7 + i, y + b + i, 14 - i * 2, 1.5); text(label, x, y - 14 + b, 18);
}
function stall(x, y) {                                    // the Market stand, its feet at x,y
  const p = (X, Y, w, h, c) => { g.fillStyle = c; g.fillRect(x + X, y + Y, w, h) };
  p(-42, -4, 84, 7, '#14122455'); p(-37, -56, 7, 56, '#141224'); p(30, -56, 7, 56, '#141224'); p(-35, -56, 3, 54, '#c98d58'); p(32, -56, 3, 54, '#c98d58');
  p(-30, -50, 60, 26, '#3f2410'); p(-39, -28, 78, 28, '#141224'); p(-36, -25, 72, 5, '#d9a26a'); p(-36, -20, 72, 17, '#a5673a'); for (const i of [-18, 0, 18]) p(i - 1, -20, 2, 17, '#6d4020');
  p(-46, -76, 92, 26, '#141224'); for (let i = 0; i < 8; i++) { const c = i % 2 ? '#fff3d6' : '#dd1322'; p(-43 + i * 10.75, -73, 10.75, 16, c); p(-42 + i * 10.75, -57, 8.75, 5, c) }
  // the Leader Board post beside it
  p(54, -30, 5, 30, '#141224'); p(77, -30, 5, 30, '#141224'); p(47, -62, 42, 36, '#141224'); p(50, -59, 36, 30, '#a5673a'); p(53, -56, 30, 24, '#fff3d6'); p(53, -56, 30, 6, '#dd1322'); [['#ffd23e', 20], ['#aeb6c8', 14], ['#c98d58', 9]].forEach(([c, w], i) => { p(56, -48 + i * 5, 3, 3, c); p(61, -48 + i * 5, w, 3, '#3f2410') });
  thing(g, 'bluegill', x - 18, y - 33, 24); thing(g, 'pumpkin', x + 14, y - 33, 24);
}
let cam = null;
function drawWorld(dt, cx, cy) {
  const hw = VW / 2 / ZOOM, hh = VH / 2 / ZOOM, X = hw * 2 > MAPW ? MAPW / 2 : clamp(cx, hw, MAPW - hw), Y = hh * 2 > MAPH ? MAPH / 2 : clamp(cy, hh, MAPH - hh);
  cam = { x: Math.round((X - hw) * ZOOM), y: Math.round((Y - hh) * ZOOM) };
  g.fillStyle = '#0c3a12'; g.fillRect(0, 0, VW, VH); g.drawImage(IMG[place().map], -cam.x, -cam.y, MAPW * ZOOM, MAPH * ZOOM);
}
const scr = (x, y) => [x * ZOOM - cam.x, y * ZOOM - cam.y];
function smooth(o, dt) {
  let s = seen.get(o.peer); if (!s || Math.hypot(s.x - o.x, s.y - o.y) > 160) seen.set(o.peer, s = { x: o.x, y: o.y, ph: 0, sx: null, nc: o.nc, cast: 0 });
  const k = Math.min(1, dt * 10); s.x = lerp(s.x, o.x, k); s.y = lerp(s.y, o.y, k); if (o.mv) s.ph += RIDE * dt * .16;
  if (o.nc > s.nc) { s.nc = o.nc; if (o.fish) { s.yay = T + 3; toast(`${o.name} caught a ${o.lb.toFixed(1)} lb ${FISH[o.fish].name}!`, 3600); tone(880, .12, .04) } } else s.nc = o.nc;
  return s;
}
function drawRide(dt) {
  drawWorld(dt, me.x, me.y); const list = [{ y: me.y, me: 1 }];
  for (const o of playing()) { const s = smooth(o, dt); if (alongside(o)) list.push({ y: s.y, o, s }) }
  const [mx, my] = place().market; list.push({ y: my + 6, stall: 1 });
  sign(place().water, ...scr(...place().sign)); for (const w of place().ways) { const [x, y] = scr(...w.at), k = Math.min(VW / 2, shut(w.go) ? 130 : 84); if (x > -60 && x < VW + 60 && y > -60 && y < VH + 60) sign(shut(w.go) ? `${w.label}: Level ${PLACES[w.go].lvl}` : w.label, clamp(x, k, VW - k), y) }
  for (const q of list.sort((a, b) => a.y - b.y)) {
    if (q.stall) stall(...scr(mx + 31, my + 6)); else if (q.me) rider(P.av, ...scr(me.x, me.y), me.dir, me.flip, me.ph, P.name, '#fff3d6');
    else rider(q.o.av, ...scr(q.s.x, q.s.y), q.o.dir, q.o.flip, q.s.ph, q.o.scene === 'lake' ? q.o.name + ' is fishing' : q.o.name, AVATARS[q.o.av].c);
  }
  sign('Market', ...scr(mx + 31, my - 38));
  // arrow toward where to go next
  const back = P.bucket.length >= cap() || (P.bucket.length && near() === 'lake'), goal = back ? place().market : P.bucket.length ? null : place().fish;
  if (goal) { const [x, y] = scr(...goal); if (x < 0 || y < 0 || x > VW || y > VH) { const [ax, ay] = scr(me.x, me.y - 14), a = Math.atan2(y - ay, x - ax), p = 78 + Math.sin(T * 6) * 5; g.save(); g.translate(ax + Math.cos(a) * p, ay + Math.sin(a) * p); g.rotate(a); g.fillStyle = '#141224'; g.beginPath(); g.moveTo(20, 0); g.lineTo(-13, -17); g.lineTo(-13, 17); g.fill(); g.fillStyle = '#ffd23e'; g.beginPath(); g.moveTo(13, 0); g.lineTo(-9, -11); g.lineTo(-9, 11); g.fill(); g.restore() } }
}

// ---------- fishing ----------
const F = { st: 'idle', t: 0, pow: 0, cast: 0, ten: 0, dist: 0, full: 0, fx: 0, side: 0, run: false, again: 0, pull: 0, fish: null, school: [], bait: '', ld: 0, lx: 0, roll: 0, chase: null, dips: [], biteAt: 0, dip: 0, splash: [], hit: [], heat: 0, snag: null, walk: 0 };
// ---------- the bank: walking, and what's in the water ----------
// screen position = place along the bank - lake.cam
function stepUp() {
  const o = playing().filter(o => o.scene === 'lake' && alongside(o)).map(o => o.wx), far = x => Math.min(999, ...o.map(q => Math.abs(q - x)));
  const n = playing().filter(o => o.joined < joined).length % 4, S = [...Bank.SPOTS.slice(n), ...Bank.SPOTS.slice(0, n)];      // each player tries a different spot first, in case two step up at once
  me.wx = S.find(x => far(x) > 60) || S[0]; me.sx = null; F.school = []; F.bait = ''; F.hit = []; F.heat = 0; F.walk = 0; F.walked = 0;
}
const reach = d => (VW > 700 ? 170 : 100) * (.55 + .45 * d), mid = (x, d) => clamp(x + 52 + 60 * d * (VW > 700 ? 1.6 : .7), reach(d) + 26 - lake.cam, Bank.WIDE - lake.cam - reach(d) - 26);
const size = d => 3 * lerp(1, .62, d) * (VH > 700 ? 1 : .8), half = c => COVERART[c.t][c.v || 0][2] * size(c.d) / 2;
const coverAt = (d, fx) => Bank.at(spot(me.wx - lake.cam, d, fx)[0] + lake.cam, d, half);
function walk(dt) {
  const d = F.st === 'idle' && !panelKind ? lean() : 0; F.walk = d; if (!d) return;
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
    Fight.start(F, { lb: f.lb, str: FISH[f.k].str }, setup(f.k), F.cast); F.fx = lure ? F.lx : 0;
    Object.assign(F, { st: 'fight', t: 0, again: .5, run: false, pull: 0 }); tune([440, 660]); splash(1.2);
  } else if (F.st === 'fight' && !luring()) yank();
}
const luring = () => !!eq('bait').lure;
function yank() { if (Fight.yank(F, lean())) { F.pull = .16; F.again = .5; tone(300 + F.ten * 5, .09, .06, 'sawtooth', 0, 180) } }
const LOST = { snap: 'Snap! The line broke. Lean the way the fish swims, and ease off when the bar turns red.', hook: 'It shook the hook and got away.', line: 'It took all your line and got away.' };
function fishRelease() { if (F.st === 'charge') { F.pow = charge(); F.cast = Math.max(.08, F.pow * eq('pole').cast); F.st = 'cast'; F.t = 0; if (!F.hit.length) F.heat = Math.max(0, F.heat - 1); F.hit = []; onBoard(b => { if (Board.cast(b, Date.now())) saveBoard() }); tone(300, .25, .06, 'sawtooth', 0, 900) } }
const charge = () => Math.min(1, F.t / 1.4);           // the longer it's held, the farther it goes
// which fish turns up depends on what's on the line. at: how far out, or nothing to pick for the whole lake
function pickFish(at, more = 0) {
  const b = eq('bait'); let pool = Object.entries(b.takes).filter(([k]) => FISH[k].lvl <= P.lvl); if (!pool.length) pool = [['bluegill', 1]];
  pool = pool.map(([k, n]) => [k, n * rarer(FISH[k], place().rare || 1) * (at === null ? 1 : around(FISH[k], F.cast))]);
  let r = Math.random() * pool.reduce((a, p) => a + p[1], 0), k = pool[0][0]; for (const p of pool) { r -= p[1]; if (r <= 0) { k = p[0]; break } }
  return sized({ k, deep: FISH[k].deep }, at === null ? FISH[k].deep : F.cast, more);
}
// give a fish the size that lives that far out
function sized(f, d, more = 0) { const [a, z] = FISH[f.k].lb; f.size = sizeAt(d, more, eq('bait').big); f.lb = Math.round((a + (z - a) * f.size) * 100) / 100; return f }
// how many fish out there want this bait: bait for common fish gets more company and quicker bites
const plenty = () => Object.entries(eq('bait').takes).reduce((a, [k, n]) => a + (FISH[k].lvl <= P.lvl ? n : 0), 0);
// the fish that can be seen while a lure is on the line
function stock(dt) {
  if (!luring()) { F.school = []; F.bait = ''; return }
  if (F.bait !== eq('bait').id + P.lvl) { F.bait = eq('bait').id + P.lvl; F.school = [] }
  const x = me.wx - lake.cam, near = Bank.COVER.map(c => ({ c, x: (c.x - lake.cam - mid(x, c.d)) / reach(c.d) })).filter(q => Math.abs(q.x) < 1.1);
  while (F.school.length < clamp(Math.round(2 + plenty() / 8), 2, 6) + Math.min(2, near.length)) {
    const q = Math.random() < .7 && near[Math.random() * near.length | 0], f = Lure.add(() => pickFish(null));                          // most fish like to hide by something, and the bigger ones do
    if (q) { f.d = clamp(q.c.d + rnd(-.08, .08), .12, .97); f.x = f.home = clamp(q.x + rnd(-.3, .3), -1, 1) } sized(f, f.d, q ? .12 : 0); F.school.push(f);
  }
  Lure.swim(F.school, dt);
}
function splash(k = 1) { F.splash.push({ t: 0, k }); tone(520, .25, .05, 'sawtooth', 0, 90) }
function fail(msg) { F.st = 'idle'; F.fish = null; toast(msg, 4600); tune([330, 262, 196], .12, 'triangle') }
function fishStep(dt) {
  walk(dt); stock(dt);
  F.t += dt; for (const s of F.splash) s.t += dt; F.splash = F.splash.filter(s => s.t < .5);
  if (F.st === 'cast' && F.t > .95 && luring()) { F.st = 'lure'; F.t = 0; splash(.6); Lure.cast(F, F.cast); touch1(coverAt(F.cast, 0)) }
  else if (F.st === 'cast' && F.t > .95) {
    F.st = 'wait'; F.t = 0; splash(.8); if (touch1(coverAt(F.cast, 0))) return; const w = (F.hit.length ? .6 : 1) * rnd(3, 8.5) / eq('bait').spd * clamp((25 / Math.max(1, plenty())) ** .3, .8, 1.7); F.biteAt = w; F.dip = 0; F.dips = Array.from({ length: Math.random() * 2.4 | 0 }, () => rnd(.8, w - .7)).sort((a, b) => a - b);
  } else if (F.st === 'wait') {
    F.dip = Math.max(0, F.dip - dt); if (F.dips.length && F.t > F.dips[0]) { F.dips.shift(); F.dip = .32; tone(260, .06, .05) }
    if (F.t > F.biteAt) { F.st = 'bite'; F.t = 0; splash(1); tune([988, 988], .1) }
  } else if (F.st === 'lure') {
    const b = eq('bait'); if (held) { F.roll += dt * 2.4; if (F.t % .16 < dt) tone(150, .02, .025, 'square') }
    const ev = Lure.step(F, F.school, { reel: held, lean: lean(), yank: eq('reel').yank, spd: b.spd }, dt); F.cast = F.ld;
    if (ev !== 'strike' && ev !== 'in' && touch1(coverAt(F.ld, F.lx))) return;
    if (ev === 'follow') tone(620, .08, .05); else if (ev === 'lost') toast('It lost interest. Keep the lure moving.');
    else if (ev === 'strike') { F.st = 'bite'; F.t = 0; held = false; splash(1.3); tune([988, 988], .1) }      // reeling stops, so the next press is the yank
    else if (ev === 'in') { if (F.chase) toast('It followed your lure all the way in, then turned away.'); Lure.scare(F); F.st = 'idle'; held = false }
  } else if (F.st === 'bite') {
    if (F.t > (has('bobber') ? 1.9 : 1.2)) { if (luring()) { Lure.scare(F); F.st = 'lure'; F.t = 0; toast('It spat out the lure. Yank as soon as one strikes.'); tone(200, .2) } else { boardLose('bait'); fail('It took the bait and left. Press as soon as the bobber goes under.') } }
  }
  else if (F.st === 'snag') { if (F.t > 1.7) { F.st = 'idle'; F.snag = null } }
  else if (F.st === 'fight') {
    if (luring()) { if (held) { Fight.reel(F, lean(), dt); F.roll += dt * 2.4; if (F.t % .16 < dt) tone(170 + F.ten * 2, .02, .03, 'square') } }
    else if (held && (F.again -= dt) <= 0) yank();        // holding the button yanks slowly by itself
    F.pull = Math.max(0, F.pull - dt);
    if (Fight.step(F, lean(), dt) === 'turn') { splash(.6 + .5 * F.ratio); tone(160, .15, .06) }
    F.run = !Fight.inStep(F, lean()); if (F.run && F.late > F.gear.react && F.t % .22 < dt) tone(880, .05, .04);
    if (F.end === 'land') land(); else if (F.end) { boardLose(F.end, F.fish); fail(LOST[F.end] + (F.ratio > 1 ? ` It was ${F.fish.lb.toFixed(1)} lb and your gear holds ${F.gear.hold} lb.` : '')) }
  }
}
let caught = null;
function land() {
  const f = F.fish, k = FISH[f.k], old = P.log[f.k], best = !old || f.lb > old.best, xp = 10 * k.lvl + Math.round(f.lb * 5);
  F.st = 'yay'; F.t = 0; splash(1.4); held = false; leanB = 0; tune([523, 659, 784, 1047]);
  P.bucket.push({ k: f.k, lb: f.lb }); P.log[f.k] = { n: (old?.n || 0) + 1, best: best ? f.lb : old.best }; catches++; lastFish = f; gainXp(xp); boardCatch(f); save(); hud(); caught = f;
  setTimeout(() => {
    if (caught !== f || scene !== 'lake') return;
    show('catch', el('div', { cls: 'win' }, el('div', { cls: 'it' }, icon('fish', f.k), el('div', {}, el('b', {}, k.name), el('p', {}, `${inches(f.k, f.lb)} in, ${f.lb.toFixed(2)} lb, +${xp} XP${best ? (old ? '. New personal best!' : '. First one!') : ''}`)), el('span', { cls: 'money' }, worth(f) + ' coins')), f.won && el('p', { cls: 'soft' }, `+${f.won.sum} points. ${f.won.pts.map(p => p[0] + ' ' + p[1]).join(', ')}.`), el('button', { on: keep }, P.bucket.length >= cap() ? 'Bucket\'s full. Time to ride to the Market' : 'Put it in the bucket')));
  }, 1000);
}
function keep() { caught = null; F.st = 'idle'; F.fish = null; hide(); if (P.bucket.length >= cap()) leaveLake() }

// how each state looks: [frames, frames per second]
const POSE = { idle: [['idle', 'idle', 'idle2'], 1.2], charge: [['charge'], 1], cast: [['cast', 'after'], 2.6], wait: [['wait', 'wait', 'idle2'], .9], bite: [['bite'], 1], lure: [['reel1', 'reel2', 'reel3', 'reel2'], 6], slack: [['wait'], 1], hold: [['reel1', 'reel2', 'reel3', 'reel2'], 6], run: [['pull1', 'pull2', 'pull3'], 4], snag: [['pull1', 'pull2', 'pull3', 'pull2'], 5], yay: [['yay1', 'yay2'], 3] };
// where on the screen the water is that lies d out and fx to the side of someone standing at x
const spot = (x, d, fx) => [mid(x, d) + fx * reach(d), lerp(lake.shore - 46, lake.hz + 26, d)];
function shade(x, y, L, d, c) {                           // a fish seen from above, L long, facing d
  const w = Math.sin(T * 9 + L) * L * .16; g.fillStyle = c; g.beginPath(); g.ellipse(x, y, L, L * .36, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - d * L * .8, y); g.lineTo(x - d * L * 1.5, y - L * .36 + w); g.lineTo(x - d * L * 1.5, y + L * .36 + w); g.fill();
}
const long = (lb, d) => (14 + 40 * Math.min(1, lb / 12) ** .5) * lerp(1.15, .6, d);
function drawSchool(x) {
  for (const f of F.school) { const [X, Y] = spot(x, f.d, f.x); g.globalAlpha = Math.min(1, f.age * 1.5) * (f.shy ? .35 : 1); shade(X, Y + 6, long(f.lb, f.d) * .85, Math.sign(f.v), f.on ? '#021831ee' : '#021831c4'); if (f.on && F.st === 'lure') text('!', X, Y - 14, 24 + 14 * clamp(f.want, 0, 1), f.want > .6 ? '#ff8a3b' : '#ffd23e') }
  g.globalAlpha = 1;
}
function angler(av, x, y, st, t, o) {                    // st: idle charge cast wait lure slack bite hold run yay
  const [fr, fps] = POSE[st] || POSE.idle, i = Math.floor(t * fps), n = fr[st === 'cast' ? Math.min(i, fr.length - 1) : i % fr.length], f = pose(av, n), hz = lake.hz;
  if (st === 'walk') {
    const w = WALK[av][Math.floor(t * 7) % 4], [sx, sy, sw, sh] = w.r, q = o.dir, hx = x + q * 16, hy = y - 66;
    for (const [c, k] of [['#141224', 7], [GEAR.pole.items[o.pole]?.c || '#8a5a2c', 3]]) { g.strokeStyle = c; g.lineWidth = k; g.lineCap = 'round'; g.beginPath(); g.moveTo(hx, hy); g.lineTo(x - q * 46, y - 168); g.stroke() }       // the rod rests on a shoulder
    g.save(); g.translate(Math.round(x), y); g.scale(q, 1); g.drawImage(IMG.walk, sx, sy, sw, sh, -w.a[0], -w.a[1], sw, sh); g.restore();
  } else if (st === 'yay') { spr(g, av, n, x, y); if (o.fish) { thing(g, o.fish, x, y - 200 - Math.abs(Math.sin(T * 5)) * 8, 56 + 84 * clamp(o.lb / 12, 0, 1) ** .5) } }
  else {
    const hx = x + (o.lean || 0) * 6 - f.a[0] + f.h[0], hy = y - f.a[1] + f.h[1], ux = f.t[0] - f.h[0], uy = f.t[1] - f.h[1], L = Math.hypot(ux, uy), k = 1.25 * 86 / L, b = o.bend || 0;
    const mx = hx + ux * k * .6, my = hy + uy * k * .6, tx = hx + ux * k + b * 26 + (o.lean || 0) * 34, ty = hy + uy * k + b * 34 - (o.pull ? 22 : 0);
    const work = st === 'lure' || st === 'slack', [wx0, wy0] = spot(x, o.cast, o.fx || 0), high = o.high ? 42 * size(o.cast) / 3 * 1.4 : 0, wx = wx0 + (st === 'run' || st === 'hold' ? Math.sin(T * 7) * 5 : 0), sz = lerp(1, .5, o.cast), wy = wy0 - high;
    let bx = tx, by = ty + 26;                           // bobber hangs from the tip until cast
    const fly = st === 'cast' ? clamp((t - .38) / .55, 0, 1) : ['wait', 'bite', 'hold', 'run', 'lure', 'slack', 'snag'].includes(st) ? 1 : 0;
    if (fly) { bx = lerp(tx, wx, fly); by = lerp(ty, wy, fly) - Math.sin(fly * Math.PI) * 110 }
    const under = st === 'bite' || st === 'hold' || st === 'run';
    if (work && st === 'lure') { g.strokeStyle = '#e6f6ff99'; g.lineWidth = 2; g.beginPath(); for (const q of [-1, 1]) { g.moveTo(bx, by - 5); g.lineTo(bx + q * 13 * sz - 0, by - 24 * sz) } g.stroke() }      // the wake it leaves
    if (fly === 1 && !work && !high) { g.strokeStyle = '#cfe9ff99'; g.lineWidth = 2; for (const q of [0, .5]) { const r = ((T * .8 + q) % 1); g.globalAlpha = 1 - r; g.beginPath(); g.ellipse(bx, by, 8 + r * 26 * sz * (under ? 1.6 : 1), 3 + r * 8 * sz, 0, 0, 7); g.stroke() } g.globalAlpha = 1 }
    if (o.shadow && (st === 'hold' || st === 'run')) {   // the fish under the water, as big as it really is
      shade(bx, by + 10, long(o.shadow, o.cast), o.side < 0 ? -1 : 1, '#021831cc');
    }
    if (!under && o.lure) drawLure(g, o.lure, bx, by + (work ? 3 : 0), 40 * (fly ? lerp(1, lerp(1, .62, o.cast), fly) : .8), fly && !work ? T * 2 : work ? (o.roll ?? T * 2.4) : 0);
    else if (!under) thing(g, 'bob', bx, by - (fly === 1 ? 4 : 0) + (o.dip ? 7 : fly === 1 ? Math.sin(T * 3) * 1.5 : 0), 20 * (fly ? lerp(1, sz, fly) : .8));
    for (const s of o.splash || []) { const w = 90 * s.k * sz; thing(g, s.t < .14 ? 'sp3' : s.t < .32 ? 'sp1' : 'sp2', bx, by - w * .3, w) }
    g.strokeStyle = '#f4f8ffcc'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo((tx + bx) / 2, Math.max(ty, by) * .5 + Math.min(ty, by) * .5 + (st === 'wait' || st === 'slack' ? 26 : 0), bx, by - 6); g.stroke();
    spr(g, av, n, x + (o.lean || 0) * 6, y);
    for (const [c, w] of [['#141224', 7], [GEAR.pole.items[o.pole]?.c || '#8a5a2c', 3]]) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(hx, hy); g.quadraticCurveTo(mx, my, tx, ty); g.stroke() }
    if (st === 'bite') { const p = Math.floor(T * 10) % 2; text('!!', x, y - 176, 54 + p * 6, '#ff3b30') }
  }
  text(o.name, x, y + 26, 18, o.col);
}
const lake = { hz: 190, shore: 420, cam: 0 };
function drawCover(c) { const [x, y, w, h, up] = COVERART[c.t][c.v || 0], k = size(c.d), X = c.x - lake.cam, Y = lerp(lake.shore - 46, lake.hz + 26, c.d); if (X > -w * k && X < VW + w * k) g.drawImage(IMG.cover, x, y, w, h, Math.round(X - w * k / 2), Math.round(Y - (h - up) * k), Math.round(w * k), Math.round(h * k)) }
const out = () => F.st === 'fight' ? F.cast * clamp(F.dist / F.full, 0, 1) : F.cast;   // how far out the line is
const rip = Array.from({ length: 90 }, () => [Math.random(), Math.random(), rnd(.4, 1.6), Math.random()]), deep = [[.2, .5, .03], [.7, .3, -.02], [.5, .75, .025]];
function dock(sh, cam) {
  g.fillStyle = '#04284d'; g.fillRect(0, sh - 6, VW, 14); g.fillStyle = '#5b3418'; g.fillRect(0, sh, VW, VH - sh); const pw = 64;
  for (let r = 0, y = sh; y < VH; r++, y += 30) { g.fillStyle = r % 2 ? '#a5673a' : '#b37443'; g.fillRect(0, y, VW, 26); g.fillStyle = '#c98d58'; g.fillRect(0, y, VW, 3); g.fillStyle = '#6d4020'; for (let x = (r * 37) % pw - pw - cam % (pw * 3); x < VW; x += pw * 3) { g.fillRect(x, y, 3, 26); g.fillStyle = '#3f2410'; g.fillRect(x + 10, y + 8, 4, 4); g.fillRect(x + 10, y + 18, 4, 4); g.fillStyle = '#6d4020' } }
  for (const x of [14, Bank.WIDE - 14]) { const X = Math.round(x - cam); g.fillStyle = '#141224'; g.fillRect(X - 13, sh - 44, 26, VH); g.fillStyle = '#8a5a2c'; g.fillRect(X - 9, sh - 40, 18, VH); g.fillStyle = '#c98d58'; g.fillRect(X - 9, sh - 40, 5, VH); g.fillRect(X - 9, sh - 40, 18, 5) }    // the ends of the walk
}
// Nana's Pond: a natural bank, light through the trees, and leaves coming down
const drift = Array.from({ length: 16 }, () => [Math.random(), Math.random(), rnd(.5, 1.3), Math.random()]);
function bankside(sh, row, cam) {
  g.save(); g.globalCompositeOperation = 'lighter'; for (const [x, w, v] of [[260, 90, .5], [820, 130, .35], [1330, 80, .6], [1900, 120, .42]]) { const X = x - cam * .9, q = .035 + .02 * Math.sin(T * v + x); g.fillStyle = `rgba(230,240,150,${q})`; g.beginPath(); g.moveTo(X, 0); g.lineTo(X + w, 0); g.lineTo(X + w - 150, sh); g.lineTo(X - 210, sh); g.fill() } g.restore();
  g.fillStyle = '#061f20'; g.fillRect(0, sh - 2, VW, 26); g.fillStyle = '#256322'; g.fillRect(0, sh + 60, VW, VH - sh); row(() => g.drawImage(IMG.pondbank, 0, sh - 8, 1440, 340));
  for (const [x, f] of [[6, 1], [Bank.WIDE - 6, -1]]) {     // the walk ends at a big old tree on each side
    const X = Math.round(x - cam); if (X < -90 || X > VW + 90) continue; const p = (a, w, c, y = 0, h = sh + 34) => { g.fillStyle = c; g.fillRect(X + a, y, w, h) };
    p(-46, 92, '#141224'); p(-42, 84, '#4b3420'); p(-42, 26, '#6d5030'); p(-34, 6, '#8a6a42'); p(-4, 5, '#35230f'); p(14, 6, '#35230f'); p(30, 12, '#2e1d10'); for (let y = 12; y < sh; y += 46) { p(-24 + y % 3 * 9, 5, '#35230f', y, 22); p(6 - y % 4 * 5, 4, '#6d5030', y + 20, 16) } p(-40, 12, '#4f9a3a', sh - 70, 64); p(-36, 20, '#79c04e', sh - 40, 24);
    p(-58, 116, '#141224', sh + 16, 24); p(-54, 108, '#4b3420', sh + 14, 22); p(-54, 40, '#6d5030', sh + 14, 8);
  }
}
function leaffall() { for (const [x, y, v, p] of drift) { const X = ((x * VW + T * 14 * v + Math.sin(T * v + p * 9) * 26 - lake.cam * .5) % VW + VW) % VW, Y = (y * VH + T * 26 * v) % (lake.shore + 40), w = Math.abs(Math.sin(T * 3 * v + p * 7)); g.fillStyle = p > .6 ? '#ff9630' : p > .3 ? '#e2d034' : '#c8501c'; g.fillRect(Math.round(X), Math.round(Y), 3 + Math.round(w * 4), 4) } }
function drawLake(dt) {
  const hz = lake.hz = Math.round(VH * .36), up = Math.round((($('pad').offsetHeight || 80) + (VH > 700 ? 34 : 12)) * VH / innerHeight),   // room for the buttons
    sh = lake.shore = VH - 118 - up, bw = 1440, W = sh - hz;
  if (me.wx == null) stepUp(); me.cx = me.sx == null ? me.wx : lerp(me.cx, me.wx, Math.min(1, dt * 8)); const cam = lake.cam = VW >= Bank.WIDE ? 0 : Math.round(clamp(me.cx - VW / 2, 0, Bank.WIDE - VW)); me.sx = me.wx - cam;
  g.fillStyle = '#4a90e2'; g.fillRect(0, 0, VW, hz); const row = f => { for (let i = Math.floor(cam / bw); i * bw < cam + VW; i++) { g.save(); g.translate(i * bw - cam + (i % 2 ? bw : 0), 0); if (i % 2) g.scale(-1, 1); f(); g.restore() } };      // every other one is mirrored, so the ends meet
  const pl = place(), B = IMG[pl.back], bh = B.height * 2; if (here) { g.fillStyle = '#0c3420'; g.fillRect(0, 0, VW, hz) }
  row(() => g.drawImage(B, 0, hz - bh, bw, bh));
  pl.deep.forEach((c, i, a) => { g.fillStyle = c; g.fillRect(0, hz + Math.floor(W * (i / a.length) ** 1.3), VW, W) });
  g.save(); g.beginPath(); g.rect(0, hz, VW, 80); g.clip(); g.globalAlpha = here ? .34 : .26; g.translate(0, hz); g.scale(1, -.7); row(() => g.drawImage(B, 0, B.height - 62, 720, 62, 0, -124, bw, 124)); g.restore();
  for (const [x, y, v] of deep) { const px = ((x + T * v - cam / VW) % 1.2 + 1.2) % 1.2 * VW - VW * .1, py = hz + W * y; g.fillStyle = here ? '#06262a88' : '#03244a88'; g.beginPath(); g.ellipse(px, py, 26 * (.5 + y), 8 * (.5 + y), 0, 0, 7); g.fill(); g.beginPath(); const s = -Math.sign(v) * (.5 + y); g.moveTo(px + 20 * s, py); g.lineTo(px + 38 * s, py - 9); g.lineTo(px + 38 * s, py + 9); g.fill() }
  for (const [x, y, v, p] of rip) { const d = y ** 1.5, tw = Math.sin(T * v + p * 9); if (tw < .1) continue; g.fillStyle = p > .82 ? '#e6f6ff' : pl.glint; g.fillRect(Math.round(((x * VW + T * 6 * v - cam) % VW + VW) % VW), Math.round(hz + 6 + d * (W - 20)), Math.round(6 + 30 * d * tw), 2) }
  if (here) bankside(sh, row, cam); else dock(sh, cam);
  drawSchool(me.sx); for (const c of [...Bank.COVER].sort((a, b) => b.d - a.d)) drawCover(c);
  if (F.st === 'charge') { const d = Math.max(.08, charge() * eq('pole').cast), [X, Y] = spot(me.sx, d, 0), c = coverAt(d, 0), w = 20 * lerp(1, .6, d); for (const [k, W] of [['#141224', 7], [c ? '#ff8a3b' : '#fff3d6', 3]]) { g.strokeStyle = k; g.lineWidth = W; g.beginPath(); g.ellipse(X, Y, w, w * .42, 0, 0, 7); g.stroke() } }      // where it will land
  // everyone fishing here
  const mine = { me: 1, j: joined, id: pid }, all = [mine, ...playing().filter(o => o.scene === 'lake' && alongside(o)).map(o => ({ o, j: o.joined, id: o.id }))].sort((a, b) => a.j - b.j || (a.id < b.id ? -1 : 1)).slice(0, 4), y = VH - 46 - up;
  for (const q of all) if (!q.me) { const s = smooth(q.o, dt); s.wx = s.wx == null || Math.abs(s.wx - q.o.wx) > 500 ? q.o.wx : lerp(s.wx, q.o.wx, Math.min(1, dt * 10)); s.sx = s.wx - cam }
  for (const q of all) if (!q.me) { const o = q.o, s = seen.get(o.peer); if (s.st !== o.st) { s.st = o.st; s.t0 = T } let st = o.st === 'fight' ? (o.bend > .72 ? 'run' : 'hold') : o.st; if (st === 'lure' && !o.hold) st = 'slack'; if (s.yay > T) st = 'yay'; else if (st === 'yay') st = 'idle'; if (s.sx < -40 || s.sx > VW + 40) { const L = s.sx < 0; text(L ? '◀ ' + o.name : o.name + ' ▶', L ? 12 : VW - 12, y - 90, 18, AVATARS[o.av].c, L ? 'left' : 'right') } else angler(o.av, s.sx, y, st, T - s.t0, { dir: o.fx < 0 ? -1 : 1, cast: o.cast, bend: o.bend, fx: o.fx, pole: o.pole, lure: GEAR.bait.items[o.bait]?.lure ? GEAR.bait.items[o.bait] : null, name: o.name, col: AVATARS[o.av].c, fish: o.fish, lb: o.lb }) }
  if (!F.walk) { const b = eq('box'), m = boxArt(b), h = b.w * m.height / m.width, x = Math.max(b.w / 2 + 3, me.sx - 84); if (has('cooler') && x > b.w / 2 + 50) thing(g, 'graybox', x - b.w / 2 - 22, y - 20, 58); g.drawImage(m, Math.round(x - b.w / 2), Math.round(y + 10 - h), b.w, Math.round(h)) }
  const st = F.st === 'fight' ? (F.run ? 'run' : 'hold') : F.st === 'lure' && !held ? 'slack' : F.walk ? 'walk' : F.st, wet = F.st === 'lure' || (F.st === 'bite' && luring());
  angler(P.av, me.sx, y, st, F.walk ? T : F.t, { dir: F.walk, high: F.snag?.tree, cast: out(), bend: F.st === 'fight' ? .3 + F.ten / 140 : F.snag ? .75 + Math.sin(T * 14) * .15 : 0, fx: F.snag ? F.snag.fx : wet ? F.lx : F.st === 'fight' ? F.fx : 0, lure: F.snag ? F.snag.it.lure && F.snag.it : luring() ? eq('bait') : null, roll: F.roll, side: F.side, lean: F.st === 'fight' || F.st === 'lure' ? lean() : 0, pull: F.pull > 0, shadow: F.st === 'fight' ? F.fish.lb : 0, pole: GEAR.pole.items.indexOf(eq('pole')), name: P.name, col: '#fff3d6', fish: lastFish?.k, lb: lastFish?.lb, dip: F.dip > 0, splash: F.splash });
  if (here) leaffall();
  // power and tension bars, over the water
  const w = Math.min(360, VW - 60), bx = (VW - w) / 2, by = hz + (VH > 700 ? 22 : -74);   // phones have room over the water, wide screens over the trees
  if (lakeHint) text(lakeHint, VW / 2, by + 20, 20);
  if (F.st === 'charge') { boxy(bx, by, w, 24, '#061431'); g.fillStyle = '#ffd23e'; g.fillRect(bx, by, w * charge(), 24); text(`${coverAt(Math.max(.08, charge() * eq('pole').cast), 0) ? 'Fish hide there, but it could snag! ' : 'Let go to cast '}${Math.round(12 + Math.max(.08, charge() * eq('pole').cast) * 32)} ft`, VW / 2, by + 50, 20) }
  if (F.st === 'fight') {
    boxy(bx, by, w, 24, '#061431'); g.fillStyle = '#7a1020'; g.fillRect(bx + w * .8, by, w * .2, 24); g.fillStyle = F.ten > 80 ? '#ff3b30' : F.ten > 55 ? '#ffb02e' : '#4fd04a'; g.fillRect(bx, by, w * F.ten / 100, 24);
    const bad = F.run, way = F.side < 0 ? 'left' : 'right';
    text(F.ten > 80 ? (luring() ? 'Let go! It\'s about to snap!' : 'It\'s about to snap!') : bad ? `Go ${way}!` : F.side ? luring() ? 'Good! Keep reeling' : 'Good! Keep yanking' : luring() ? 'It\'s tired. Reel!' : 'It\'s tired. Yank!', VW / 2, by + 50, 24, F.ten > 80 || (bad && F.late > F.gear.react) ? '#ff8a80' : bad ? '#ffd23e' : '#a6f0a0');
    text(Math.ceil(F.dist) + ' ft. ' + (F.ratio > 1.25 ? 'Way too big for your gear!' : F.ratio > .95 ? 'A big one for your gear' : F.ratio > .6 ? 'A good fish' : 'A small one') + (F.gear.suited ? '. Right gear for it' : ''), VW / 2, by + 74, 18, '#bfe2ff');
    if (bad && T % .3 < .2) { const ax = VW / 2 + F.side * (w / 2 - 14), ay = by + 43; g.beginPath(); g.moveTo(ax + F.side * 16, ay); g.lineTo(ax - F.side * 8, ay - 12); g.lineTo(ax - F.side * 8, ay + 12); g.closePath(); g.lineWidth = 8; g.strokeStyle = '#141224'; g.stroke(); g.fillStyle = '#ffd23e'; g.fill() }
  }
}

// ---------- the loop ----------
let last = 0, slowT = 0, full = 0;
function frame(ms) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (ms - last) / 1000 || 0); last = ms; T += dt;
  const w = innerWidth, h = innerHeight, d = Math.min(2, devicePixelRatio || 1), a = w / h; VH = 540; VW = VH * a; if (VW < 430) { VW = 430; VH = VW / a }
  const pw = Math.round(w * d), ph = Math.round(h * d); if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph }
  g.setTransform(pw / VW, 0, 0, ph / VH, 0, 0); g.imageSmoothingEnabled = false;
  if (!P) { const p = T * .05; return drawWorld(dt, 640 + Math.cos(p) * 330, 640 + Math.sin(p * 1.3) * 300) }
  if (scene === 'ride') { ride(dt); drawRide(dt) } else { fishStep(dt); drawLake(dt) }
  if (fade > 0) { g.globalAlpha = Math.min(1, fade * 1.4); g.fillStyle = '#141224'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1; fade -= dt * 1.7 }
  if (scene === 'ride') me.sx = null;
  if ((slowT += dt) > .12) { slowT = 0; mini(); prompt(); crowd() }
  Net.share({ id: pid, n: P.name, a: P.av, l: P.lvl, j: joined, x: Math.round(me.x * 10) / 10, y: Math.round(me.y * 10) / 10, d: me.dir, f: me.flip, m: me.mv, s: scene, wx: Math.round(me.wx || 0), st: F.walk ? 'walk' : F.st, c: Math.round(out() * 50) / 50, h: held, fx: F.walk ? F.walk : F.snag ? F.snag.fx : F.st === 'fight' ? Math.round(F.fx * 10) / 10 : F.st === 'lure' || F.st === 'bite' && luring() ? Math.round(F.lx * 20) / 20 : 0, bt: GEAR.bait.items.indexOf(eq('bait')),
    b: F.st === 'fight' ? Math.round((F.run ? .75 : .3 + F.ten / 300) * 100) / 100 : 0, p: GEAR.pole.items.indexOf(eq('pole')), nc: catches, fi: lastFish?.k ?? null, lb: lastFish?.lb ?? 0, mp: here }, ms);
}
function crowd() {                                       // five at once: the last one in steps out
  const ahead = playing().filter(o => o.joined < joined || (o.joined === joined && o.id < pid)).length; full = ahead >= 4 ? full + 1 : 0;
  if (full > 8) { full = 0; save(); leave('Four players were already out riding, so you\'re back here. Your progress is saved.') }
}
const touch = matchMedia('(pointer: coarse)').matches; let lakeHint = '';
function prompt() {
  const n = scene === 'ride' ? near() : '', st = F.st;
  let act = 'Go', hint = '';
  if (scene === 'ride') { act = n === 'home' ? 'Go in' : n === 'lake' ? 'Fish' : ''; hint = n === 'home' ? touch ? '' : 'Press Space to turn in fish and shop' : n === 'lake' ? touch ? '' : 'Press Space to fish here' : '' }
  else {
    const lure = luring();
    act = st === 'idle' || st === 'cast' || st === 'snag' ? 'Cast' : st === 'charge' ? 'Let go' : lure && st !== 'bite' ? 'Reel' : 'Yank';
    hint = st === 'snag' ? 'Snagged!' : st === 'idle' ? !packed().length ? 'No bait left. Ride to the Market' : F.walked ? `Hold ${touch ? 'Cast' : 'Space'}. Bigger fish are farther out` : 'Walk with Left and Right, then cast' : st === 'wait' ? 'Yank when the bobber goes under' : st === 'bite' ? lure ? 'Strike! Yank!' : 'Yank!'
      : st === 'lure' ? F.chase ? held ? 'It\'s following! Wiggle left and right' : 'Don\'t stop! Keep reeling' : held ? 'Steer it past a fish' : `Hold ${touch ? 'Reel' : 'Space'} to reel in your ${eq('bait').lure}` : '';
  }
  const lk = scene === 'lake', fight = lk && st === 'fight'; $('pad').className = lk ? 'lake' : ''; $('bLeft').hidden = $('bRight').hidden = !lk;
  for (const [id, d] of [['bLeft', -1], ['bRight', 1]]) $(id).className = lk && (st === 'lure' || st === 'idle') ? lean() === d ? 'good' : '' : !fight ? 'dim' : F.side === d ? lean() === d ? 'good' : 'go' : '';
  $('bAct').classList.toggle('go', lk && st === 'bite');
  $('bAct').hidden = !act; setText($('bAct'), act || 'Go'); setText($('bBack'), here ? 'Leave the pond' : 'Leave the lake'); $('bBack').hidden = !lk || !!panelKind; $('bBox').hidden = !lk || !!panelKind || st !== 'idle'; if (lk) setText($('bBox'), packed().length ? 'Bait: ' + eq('bait').name : 'No bait left'); lakeHint = scene === 'lake' && !panelKind ? hint : ''; setText($('hint'), panelKind || scene === 'lake' ? '' : hint); $('pad').hidden = !!panelKind;
}

// ---------- start, and carry on after a reload ----------
// phones drop pages in the background, so a tab that was playing picks up where it was
const setTab = v => { try { v ? sessionStorage.setItem('gg-tab', JSON.stringify(v)) : sessionStorage.removeItem('gg-tab') } catch {} };
const stash = () => setTab(P && { pid, sess, x: me.x, y: me.y, here });
addEventListener('pagehide', () => { if (P) save(); stash() });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (P) save(); stash() } else setTab(null) });
async function start() {
  show('title', el('div', { cls: 'start' }, el('h1', {}, 'Grandview Games'), el('div', { cls: 'win' }, el('p', { id: 'load' }, 'Loading the neighborhood…'))));
  document.fonts?.load("20px 'Jersey 20'").catch(() => {}); try { await loading } catch (e) { return $('load').textContent = 'Some pictures didn\'t load. Reload the page to try again.' }
  let d = null; try { d = JSON.parse(sessionStorage.getItem('gg-tab')) } catch {} setTab(null);
  requestAnimationFrame(frame); setTimeout(() => { slow = true; if (!Store.ready && !P) titleScreen() }, 12000);
  titleScreen(); await Store.start();
  if (!Store.uid) return;
  try {
    const [s] = d?.pid === Store.uid ? await Promise.all([Store.load(d.pid), Net.listen()]) : [];
    if (s && s.sess === d.sess) { if (await enter(d.pid, s, {}, d.sess)) { goTo(d.here === 1 && !shut(1) ? 1 : 0); if (open(d.x, d.y)) { me.x = d.x; me.y = d.y } else goTo(0) } return }
  } catch {}
  Net.quit(); Store.signOut();
}
window.GG = { me, F, LB, get P() { return P }, get scene() { return scene }, get here() { return here }, goTo, gainXp, fishPress, FISH, open, playing };   // for testing in the console
start();
}
