{
const $ = id => document.getElementById(id);
const cv = $('game'), g = cv.getContext('2d');
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join('');

// ================= game tables: change these to rebalance or add things =================
// avatars: add a row and an img/<id>.webp sheet with the same layout
window.AVATARS = { jagger: { name: 'Jagger', c: '#ff5a5f' }, cj: { name: 'CJ', c: '#5cb0ff' }, cole: { name: 'Cole', c: '#ffd23e' }, purple: { name: 'Purple', c: '#c98aff' } };
// lvl: level needed to hook it. rare: how often. lb: weight range. pay: coins per pound. str: how wildly it fights. deep: how far out it lives
window.FISH = {
  bluegill:  { name: 'Bluegill',         art: 'bluegill', lvl: 1,  rare: 10, lb: [.3, 1.3], pay: 12, str: .45, deep: .1 },
  greensun:  { name: 'Green Sunfish',    art: 'greensun', lvl: 1,  rare: 8,  lb: [.2, 1.1], pay: 14, str: .4,  deep: .1 },
  pumpkin:   { name: 'Pumpkinseed',      art: 'pumpkin',  lvl: 2,  rare: 7,  lb: [.3, 1.4], pay: 18, str: .55, deep: .2 },
  crappie:   { name: 'Black Crappie',    art: 'gray',     lvl: 3,  rare: 6,  lb: [.5, 2.8], pay: 16, str: .7,  deep: .35 },
  bass:      { name: 'Largemouth Bass',  art: 'bass',     lvl: 4,  rare: 5,  lb: [1, 8.5],  pay: 12, str: 1.05, deep: .45 },
  catfish:   { name: 'Channel Catfish',  art: 'catfish',  lvl: 6,  rare: 4,  lb: [2, 18],   pay: 8,  str: 1.35, deep: .65 },
  carp:      { name: 'Grass Carp',       art: 'carp',     lvl: 8,  rare: 3,  lb: [5, 30],   pay: 7,  str: 1.65, deep: .7 },
  legend:    { name: 'Old Grandview',    art: 'legend',   lvl: 10, rare: .8, lb: [12, 24],  pay: 40, str: 2.05, deep: .85 }
};
// hold: lb of fish the line is made for (pole and reel add up). react: seconds to follow a fish that turns.
// takes: which fish go for it, and how much. big: how large they run. lure: cast and reeled in, instead of sitting under a bobber
// yank: ft of line per yank. cast: how far out. spd: how soon fish bite. hook: chance to keep a fish that shakes the hook
const ATTR = {
  hold: { n: 'Strength', max: 18, f: v => '+' + v + ' lb' }, react: { n: 'Reaction', max: .9, f: v => v.toFixed(2) + ' s' }, cast: { n: 'Casting', max: 1, f: v => Math.round(12 + v * 32) + ' ft' },
  yank: { n: 'Yank power', max: 4.8, f: v => v + ' ft' }, spd: { n: 'Bites', max: 1.6, f: v => Math.round(v * 100) + '%' }, hook: { n: 'Hook', max: .5, f: v => Math.round(v * 100) + '%' }
};
const GEAR = {
  pole: { tab: 'Poles', items: [
    { id: 'pole0', name: 'Basic Pole',      cost: 0,   lvl: 1, hold: 3, react: 0.55, cast: .55, c: '#8a5a2c', about: 'Fine for pan fish. Big ones will snap it.' },
    { id: 'pole1', name: 'Fiberglass Pole', cost: 90,  lvl: 2, hold: 6, react: 0.65, cast: .7,  c: '#3fae5a', about: 'Twice the strength, and it casts farther.' },
    { id: 'pole2', name: 'Graphite Pole',   cost: 320, lvl: 4, hold: 10, react: 0.75, cast: .85, c: '#5a7dff', about: 'Holds a big bass or catfish.' },
    { id: 'pole3', name: 'Tournament Pole', cost: 950, lvl: 7, hold: 18, react: 0.9, cast: 1,   c: '#ff4d6d', about: 'Reaches the deepest water.' }] },
  reel: { tab: 'Reels', items: [
    { id: 'reel0', name: 'Basic Reel',    cost: 0,   lvl: 1, yank: 2.4, hold: 1, c: '#8b8f9c', about: 'Slow and steady.' },
    { id: 'reel1', name: 'Spinning Reel', cost: 80,  lvl: 2, yank: 3.1, hold: 3, c: '#3fae5a', about: 'More line in with every turn.' },
    { id: 'reel2', name: 'Baitcaster',    cost: 290, lvl: 4, yank: 3.9, hold: 5, c: '#5a7dff', about: 'Muscle for bass and catfish.' },
    { id: 'reel3', name: 'Pro Reel',      cost: 850, lvl: 7, yank: 4.8, hold: 9, c: '#ff4d6d', about: 'Twice the pull of the basic reel.' }] },
  bait: { tab: 'Bait and lures', items: [
    { id: 'bait0', name: 'Basic Worms', cost: 0,    lvl: 1, spd: 1, hook: 0, big: .75, takes: { bluegill: 10, greensun: 8, pumpkin: 6, crappie: 3, catfish: 1, bass: .7 }, c: '#d9826b', about: 'Live bait under a bobber. You never run out.' },
    { id: 'bait1', name: 'Spinner',     cost: 70,   lvl: 2, spd: 1, hook: 0.15, big: .8, lure: 'spinner', takes: { crappie: 8, pumpkin: 6, bluegill: 4, bass: 3 }, c: '#d8dde8', about: 'A lure. Cast it and reel it in, and its flash draws fish.' },
    { id: 'bait2', name: 'Crankbait',   cost: 260,  lvl: 4, spd: 1.2, hook: 0.3, big: 1, lure: 'crankbait', takes: { bass: 10, crappie: 2, catfish: .6, legend: .08 }, art: 'lure', about: 'A lure that dives and wobbles like a hurt minnow.' },
    { id: 'bait3', name: 'Stink Bait',  cost: 400,  lvl: 6, spd: 1.4, hook: 0.3, big: 1, takes: { catfish: 8, carp: 5 }, c: '#7a6a2c', about: 'Smells awful. Sits under a bobber for the big ones.' },
    { id: 'bait4', name: 'Golden Lure', cost: 1200, lvl: 9, spd: 1.45, hook: 0.5, big: 1.15, lure: 'golden lure', takes: { bass: 8, catfish: 1, legend: .7 }, c: '#ffd23e', art: 'lure', gold: 1, about: 'They say Old Grandview only looks at gold.' }] },
  extra: { tab: 'Accessories', items: [
    { id: 'cooler', name: 'Cooler',         cost: 60,  lvl: 1, art: 'graybox', about: 'Carry 10 fish instead of 5.' },
    { id: 'tires',  name: 'Fast Tires',     cost: 120, lvl: 2, c: '#20c4d6', about: 'Ride 35% faster.' },
    { id: 'bobber', name: 'Lucky Bobber',   cost: 150, lvl: 3, art: 'bob', about: '+0.7 s to yank when a fish bites.' },
    { id: 'gloves', name: 'Fishing Gloves', cost: 380, lvl: 5, c: '#e8a04a', about: 'Reaction +0.20 s, and the line calms down faster.' }] }
};
const need = l => Math.round(50 * l ** 1.35);           // xp to go from level l to l+1
// HOME is the Market: where riders start, turn in fish and shop
const HOME = [396, 123], RIDE = 118, ZOOM = 2, MAPW = 1287, MAPH = 1222;
// ==========================================================================================

const riderOf = window.riderOf = av => Object.hasOwn(AVATARS, av) ? av : { blue: 'cj', gold: 'cole' }[av] || 'jagger';   // saves made with the stand-ins they replaced
const has = id => P.owned.includes(id);
const eq = k => GEAR[k].items.find(i => i.id === P.equip[k]) || GEAR[k].items[0];
// everything the gear adds up to
const setup = () => ({ hold: eq('pole').hold + eq('reel').hold, react: eq('pole').react + (has('gloves') ? .2 : 0), yank: eq('reel').yank, hook: eq('bait').hook, calm: has('gloves') ? .35 : 0 });
const cap = () => has('cooler') ? 10 : 5;
const freshPlayer = name => ({ name, av: 'jagger', coins: 0, xp: 0, lvl: 1, owned: ['pole0', 'reel0', 'bait0'], equip: { pole: 'pole0', reel: 'reel0', bait: 'bait0' }, bucket: [], log: {}, sess: '', turn: 0, made: Date.now(), seen: Date.now() });

let P = null, pid = null, sess = null, joined = 0;      // the signed-in player
let scene = 'title', VW = 960, VH = 540, S = 1, T = 0, sound = true;
const me = { x: HOME[0], y: HOME[1], dir: 'down', flip: false, mv: false, ph: 0 };
const seen = new Map();                                  // peer -> smoothed copy for drawing
let catches = 0, lastFish = null;

// ---------- pictures ----------
const IMG = {}; let loaded = 0;
const pics = ['map', ...Object.keys(AVATARS), 'things'].map(n => [n, 'img/' + n + '.webp']).concat([['back', 'img/lakeback.png']]);
const loading = Promise.all(pics.map(([n, src]) => new Promise((ok, no) => { const i = IMG[n] = new Image(); i.onload = () => { loaded++; ok() }; i.onerror = () => no(new Error(src)); i.src = src })));

const mask = new Uint8Array(MASK_W * MASK_H);
{ let i = 0, v = 0; for (const r of MASK_RUNS) { if (v) mask.fill(1, i, i + r); i += r; v ^= 1 } }
const open = (x, y) => mask[(y >> 1) * MASK_W + (x >> 1)] === 1;

const pose = (av, name) => (ART[av] || SPR)[name];      // a rider's own frames, or the shared ones
function spr(ctx, av, name, x, y, o = {}) {              // draw a figure standing at x,y
  const f = pose(av, name), [sx, sy, w, h] = f.r, k = o.k || 1;
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(o.flip ? -k : k, k);
  ctx.drawImage(IMG[av], sx, sy, w, h, -f.a[0], -f.a[1], w, h); ctx.restore();
}
function thing(ctx, name, x, y, w) { const [sx, sy, sw, sh] = THG[name], k = w / sw; ctx.drawImage(IMG.things, sx, sy, sw, sh, Math.round(x - w / 2), Math.round(y - sh * k / 2), Math.round(w), Math.round(sh * k)) }
let goldArt = null;
// a lure w wide with its middle at x,y. turn: 0 to 1, how far its blade or body has rolled
function drawLure(ctx, it, x, y, w, turn) {
  if (it.lure === 'spinner') {
    const k = w / 26, p = (X, Y, W, H, c) => { ctx.fillStyle = c; ctx.fillRect(x + X * k, y + Y * k, W * k, H * k) }, b = Math.max(.25, Math.abs(Math.cos(turn * Math.PI * 2)));
    p(-12, -1, 24, 2, '#141224'); p(-4, -3, 8, 6, '#141224'); p(-3, -2, 6, 4, '#e03a3a'); p(4, -3, 8, 6, '#141224'); p(5, -2, 3, 4, '#fff3d6'); p(8, -2, 3, 4, '#ffd23e');
    for (const [r, c] of [[5, '#141224'], [4, b > .6 ? '#ffffff' : '#aeb6c8']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x - 7 * k, y - 4 * k, r * k, r * .8 * k * b, -.4, 0, 7); ctx.fill() }
    return;
  }
  const [sx, sy, sw, sh] = THG.lure, h = w * sh / sw; let im = IMG.things, X = sx, Y = sy;
  if (it.gold) {
    if (!goldArt) { goldArt = el('canvas', { width: sw, height: sh }); const q = goldArt.getContext('2d'); q.drawImage(IMG.things, sx, sy, sw, sh, 0, 0, sw, sh); q.globalCompositeOperation = 'source-atop'; q.globalAlpha = .68; q.fillStyle = '#ffc81e'; q.fillRect(0, 0, sw, sh) }
    im = goldArt; X = Y = 0;
  }
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(Math.sin(turn * Math.PI * 2) * .22); ctx.drawImage(im, X, Y, sw, sh, -w / 2, -h / 2, w, h); ctx.restore();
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
  P = Object.assign(freshPlayer(d.name), JSON.parse(JSON.stringify(d))); P.equip = Object.assign(freshPlayer('').equip, d.equip); P.av = riderOf(P.av);
  sess = P.sess = resume || uid(); if (!resume) P.turn = (P.turn || 0) + 1;   // the rules let only the newest turn save
  joined = Date.now(); Net.begin(sess);
  const mine = sess; Promise.resolve(save()).then(() => { if (sess === mine) Store.watch(id, mine) }); remember();
  Object.assign(me, { x: HOME[0], y: HOME[1], dir: 'down', mv: false }); catches = 0; lastFish = null; F.st = 'idle';
  scene = 'ride'; $('hud').hidden = $('pad').hidden = false; hide(); hud(); tune([392, 523, 659, 784]);
  toast(P.bucket.length ? 'Welcome back, ' + P.name + '!' : 'Ride to the lake and catch some fish, ' + P.name + '!', 4500);
  return true;
}
function leave(msg, cls = 'err') { if (P) remember(); Net.quit(); Store.signOut(); P = null; pid = sess = null; titleScreen(); if (msg) panel.querySelector('.win')?.prepend(el('p', { cls }, msg)) }
Store.onChange = () => { if (scene === 'title' && loaded === pics.length) titleScreen() };
// the same player started somewhere else: stop here, so two devices can't overwrite each other
Store.onKick = () => { if (P) { Store.drop(); leave('You started playing on another device, so this one stopped. Your progress is safe there.') } };

// ---------- HUD ----------
function hud() {
  if (!P) return;
  drawFace($('face'), P.av, 'face0'); setText($('hName'), P.name); setText($('hLvl'), 'Level ' + P.lvl); $('xp').firstChild.style.width = P.xp / need(P.lvl) * 100 + '%'; $('xp').setAttribute('aria-label', `Level ${P.lvl}, ${P.xp} of ${need(P.lvl)} experience`);
  setText($('hCoins'), P.coins + ' coins'); setText($('hBucket'), `Fish ${P.bucket.length}/${cap()}`);
}
function mini() {
  const c = $('mini'), x = c.getContext('2d'), k = c.width / MAPW; x.drawImage(IMG.map, 0, 0, c.width, c.height);
  const dot = (px, py, col, r = 3) => { x.fillStyle = '#141224'; x.fillRect(px * k - r - 1.5, py * k - r - 1.5, r * 2 + 3, r * 2 + 3); x.fillStyle = col; x.fillRect(px * k - r, py * k - r, r * 2, r * 2) };
  dot(...HOME, '#fff3d6'); dot(700, 822, '#fff3d6');
  for (const o of playing()) dot(o.x, o.y, AVATARS[o.av].c);
  if (T % 1 < .75) dot(me.x, me.y, AVATARS[P.av].c, 4);
}

// ---------- the Market: turn in fish, shop ----------
const worth = f => Math.max(3, Math.round(f.lb * FISH[f.k].pay));
let tab = 'sell';
function icon(kind, it) {
  const c = el('canvas', { width: 64, height: 48 }), x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  const px = (X, Y, w, h, col) => { x.fillStyle = col; x.fillRect(X, Y, w, h) };
  if (kind === 'fish') { const [, , w, h] = THG[it.art], k = Math.min(60 / w, 44 / h); x.drawImage(IMG.things, ...THG[it.art], 32 - w * k / 2, 24 - h * k / 2, w * k, h * k); return c }
  if (kind === 'bait' && it.lure) { if (it.gold || it.id === 'bait1') { drawLure(x, it, 32, 24, 52, 0); return c } }
  if (it.art) return icon('fish', it);
  if (kind === 'pole') { for (let i = 0; i < 26; i++) { px(4 + i * 2, 40 - i * 1.35, 5, 5, '#141224') } for (let i = 0; i < 26; i++) px(5 + i * 2, 41 - i * 1.35, 3, 3, i < 6 ? '#e8d6b0' : it.c); px(15, 36, 9, 9, '#141224'); px(17, 38, 5, 5, '#c4c9d6') }
  else if (kind === 'reel') { px(18, 8, 28, 32, '#141224'); px(14, 12, 36, 24, '#141224'); px(20, 12, 24, 24, it.c); px(18, 14, 28, 20, it.c); px(27, 19, 10, 10, '#fff3d6'); px(30, 22, 4, 4, '#141224'); px(48, 20, 10, 5, '#141224'); px(54, 14, 6, 11, '#e8d6b0') }
  else if (it.id === 'bait0' || it.id === 'bait3') for (let i = 0; i < 9; i++) { const y = 22 + Math.round(Math.sin(i * 1.2) * 7); px(9 + i * 5, y - 2, 8, 11, '#141224'); px(10 + i * 5, y, 6, 7, i === 4 ? '#ffb8a0' : it.c) }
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
const takers = it => Object.entries(it.takes).sort((a, b) => b[1] - a[1]).map(([k]) => FISH[k].name + (it.takes[k] < 1.1 ? ' (rare)' : '')).join(', ');
const ABOUT = {
  pole: 'Strength is the size of fish your line can fight. Reaction is how long you have to follow a fish when it turns.',
  reel: 'Yank power is how fast you bring in line, with a yank or by reeling a lure. Reel strength adds to your pole\'s.', bait: 'Worms and stink bait sit under a bobber. The spinner, crankbait and golden lure are cast out and reeled in. Each one brings different fish. Bites is how soon fish go for it, and Hook is how well it holds on to big ones.' };
function homeScreen() {
  const tabs = { sell: 'Turn in fish', ...Object.fromEntries(Object.entries(GEAR).map(([k, v]) => [k, v.tab])) }, items = el('div', { cls: 'items' });
  if (tab === 'sell') {
    if (!P.bucket.length) items.append(el('p', {}, 'Your bucket is empty. Ride to the lake, catch some fish and bring them here.'));
    else {
      items.append(...P.bucket.map(f => el('div', { cls: 'it' }, icon('fish', FISH[f.k]), el('div', {}, el('b', {}, FISH[f.k].name), el('p', {}, f.lb.toFixed(2) + ' lb')), el('span', { cls: 'money' }, worth(f) + ' coins'))));
      const sum = P.bucket.reduce((a, f) => a + worth(f), 0);
      items.append(el('button', { on: () => { P.coins += sum; P.bucket = []; tune([784, 988, 1175, 1568], .07); toast('+' + sum + ' coins'); save(); hud(); homeScreen() } }, `Turn in ${P.bucket.length} fish for ${sum} coins`));
    }
  } else items.append(...(ABOUT[tab] ? [el('p', { cls: 'soft' }, ABOUT[tab] + (tab === 'bait' ? '' : ` Right now your pole and reel hold ${setup().hold} lb.`))] : []), ...GEAR[tab].items.map(it => {
    const own = has(it.id), on = own && (tab === 'extra' || P.equip[tab] === it.id), lock = P.lvl < it.lvl;
    const b = on ? el('span', { cls: 'on' }, tab === 'extra' ? 'Yours' : 'Using') : own ? el('button', { cls: 'alt', on: () => { P.equip[tab] = it.id; tone(660); save(); homeScreen() } }, 'Use')
      : el('button', { disabled: lock || P.coins < it.cost, on: () => { if (P.coins < it.cost || has(it.id)) return; P.coins -= it.cost; P.owned.push(it.id); if (tab !== 'extra') P.equip[tab] = it.id; tune([523, 784, 1047]); toast(it.name + ' is yours!'); save(); hud(); homeScreen() } }, lock ? 'Level ' + it.lvl : it.cost + ' coins');
    return el('div', { cls: 'it' + (lock && !own ? ' locked' : '') }, icon(tab, it), el('div', {}, el('b', {}, it.name), el('p', {}, it.about), it.takes && el('p', { cls: 'soft' }, 'Catches: ' + takers(it)), tab !== 'extra' && bars(it, on ? null : eq(tab))), b);
  }));
  show('home', el('div', { cls: 'win wide' }, el('div', { cls: 'rowb' }, el('h2', { cls: 'grow' }, 'Market'), el('span', { cls: 'money' }, P.coins + ' coins')),
    el('div', { cls: 'tabs', role: 'tablist' }, ...Object.entries(tabs).map(([k, n]) => el('button', { role: 'tab', 'aria-selected': k === tab, on: () => { tab = k; homeScreen() } }, n))), items,
    el('div', { cls: 'rowb' }, el('button', { cls: 'alt', on: hide }, 'Back to the bike'))));
}
function logScreen() {
  show('log', el('div', { cls: 'win' }, el('h2', {}, 'Fish log'), el('div', { cls: 'items' }, ...Object.entries(FISH).map(([k, f]) => {
    const r = P.log[k]; return el('div', { cls: 'it' + (r ? '' : ' locked') }, icon('fish', f), el('div', {}, el('b', {}, f.name), el('p', {}, r ? `Caught ${r.n}. Biggest ${r.best.toFixed(2)} lb` : 'Not caught yet')), el('span', { cls: 'on' }, P.lvl >= f.lvl ? '' : 'Level ' + f.lvl));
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
    el('p', { cls: 'soft' }, 'Ride with the arrow keys or WASD, or drag anywhere with a finger. Space is the red button. At the lake, hold Cast and let go to throw. The longer you hold, the farther it goes. With worms or stink bait, press Yank when the bobber goes under. With a lure, hold Reel to bring it in, steer it past the fish with Left and Right, and press Yank when one strikes. Then lean Left or Right the same way the fish swims, and keep yanking or reeling to bring it in. Lean the wrong way or pull too hard and the line snaps.'),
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
$('bBack').addEventListener('click', () => leaveLake());
$('bLog').addEventListener('click', () => logScreen()); $('bMenu').addEventListener('click', () => menuScreen());
document.addEventListener('contextmenu', e => { if (e.target.tagName !== 'INPUT') e.preventDefault() });

function near() {
  if (Math.hypot(me.x - HOME[0], me.y - HOME[1]) < 30) return 'home';
  let d = 1e9; for (let i = 1; i < BANK.length; i++) { const [a, b] = BANK[i - 1], [c, e] = BANK[i], t = clamp(((me.x - a) * (c - a) + (me.y - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2), 0, 1); d = Math.min(d, Math.hypot(me.x - a - t * (c - a), me.y - b - t * (e - b))) }
  return d < 17 || (me.x > 844 && me.x < 892 && me.y > 895 && me.y < 924) ? 'lake' : '';
}
function press() {
  if (panelKind || !P || held) return; held = true;
  if (scene === 'ride') { const n = near(); held = false; if (n === 'home') { tab = 'sell'; tone(520); homeScreen() } else if (n === 'lake') { scene = 'lake'; F.st = 'idle'; tone(440, .2, .08, 'triangle', 0, 880); if (P.bucket.length >= cap()) toast('Your bucket is full. Ride to the Market to turn in your fish.') } }
  else if (scene === 'lake') fishPress();
}
function release() { if (!held) return; held = false; if (scene === 'lake') fishRelease() }
function leaveLake() { if (scene !== 'lake') return; F.st = 'idle'; scene = 'ride'; held = false; cv.focus({ preventScroll: true }) }

// ---------- riding ----------
function ride(dt) {
  let dx = keys.has('r') - keys.has('l'), dy = keys.has('d') - keys.has('u'); if (stick && !dx && !dy) { dx = stick.dx; dy = stick.dy }
  me.mv = false; if (!dx && !dy || panelKind) return;
  const v = RIDE * (has('tires') ? 1.35 : 1) * dt, a = Math.atan2(dy, dx);
  for (const off of [0, .35, -.35, .7, -.7, 1.05, -1.05, 1.3, -1.3]) {       // steer along the curb instead of stopping dead
    const c = Math.cos(a + off), s = Math.sin(a + off), k = Math.cos(off) * .5 + .5, nx = me.x + c * v * k, ny = me.y + s * v * k;
    if (open(nx, ny) && open(nx + c * 3, ny + s * 3)) {
      me.x = nx; me.y = ny; me.mv = true; me.ph += v * k * .16;
      if (Math.abs(dx) > .38) { me.dir = 'side'; me.flip = dx < 0 } else me.dir = dy < 0 ? 'up' : 'down';
      return;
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
  thing(g, 'bluegill', x - 18, y - 33, 24); thing(g, 'pumpkin', x + 14, y - 33, 24);
}
let cam = null;
function drawWorld(dt, cx, cy) {
  const hw = VW / 2 / ZOOM, hh = VH / 2 / ZOOM, X = hw * 2 > MAPW ? MAPW / 2 : clamp(cx, hw, MAPW - hw), Y = hh * 2 > MAPH ? MAPH / 2 : clamp(cy, hh, MAPH - hh);
  cam = { x: Math.round((X - hw) * ZOOM), y: Math.round((Y - hh) * ZOOM) };
  g.fillStyle = '#0c3a12'; g.fillRect(0, 0, VW, VH); g.drawImage(IMG.map, -cam.x, -cam.y, MAPW * ZOOM, MAPH * ZOOM);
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
  for (const o of playing()) { const s = smooth(o, dt); list.push({ y: s.y, o, s }) }
  stall(...scr(HOME[0] + 31, HOME[1] + 6)); sign('Market', ...scr(HOME[0] + 31, HOME[1] - 38)); sign('Lake', ...scr(712, 772));
  for (const q of list.sort((a, b) => a.y - b.y)) {
    if (q.me) rider(P.av, ...scr(me.x, me.y), me.dir, me.flip, me.ph, P.name, '#fff3d6');
    else rider(q.o.av, ...scr(q.s.x, q.s.y), q.o.dir, q.o.flip, q.s.ph, q.o.scene === 'lake' ? q.o.name + ' is fishing' : q.o.name, AVATARS[q.o.av].c);
  }
  // arrow toward where to go next
  const goal = P.bucket.length >= cap() || (P.bucket.length && near() === 'lake') ? HOME : P.bucket.length ? null : [700, 822];
  if (goal) { const [x, y] = scr(...goal); if (x < 0 || y < 0 || x > VW || y > VH) { const [mx, my] = scr(me.x, me.y - 14), a = Math.atan2(y - my, x - mx), p = 78 + Math.sin(T * 6) * 5; g.save(); g.translate(mx + Math.cos(a) * p, my + Math.sin(a) * p); g.rotate(a); g.fillStyle = '#141224'; g.beginPath(); g.moveTo(20, 0); g.lineTo(-13, -17); g.lineTo(-13, 17); g.fill(); g.fillStyle = '#ffd23e'; g.beginPath(); g.moveTo(13, 0); g.lineTo(-9, -11); g.lineTo(-9, 11); g.fill(); g.restore() } }
}

// ---------- fishing ----------
const F = { st: 'idle', t: 0, pow: 0, cast: 0, ten: 0, dist: 0, full: 0, fx: 0, side: 0, run: false, again: 0, pull: 0, fish: null, school: [], bait: '', ld: 0, lx: 0, roll: 0, chase: null, dips: [], biteAt: 0, dip: 0, splash: [] };
function fishPress() {
  if (F.st === 'idle') { if (P.bucket.length >= cap()) { toast('Your bucket is full. Ride to the Market to turn in your fish.'); return tone(180, .2) } F.st = 'charge'; F.t = 0 }
  else if (F.st === 'wait') { if (F.dip > 0) { toast('Too soon! It was only a nibble.'); tone(200, .2) } F.st = 'idle' }
  else if (F.st === 'bite') {
    const lure = luring(), c = F.chase, f = F.fish = lure ? { k: c.k, size: c.size, lb: c.lb } : pickFish(); if (lure) { F.cast = Math.max(.1, F.ld); F.school = F.school.filter(q => q !== c); F.chase = null }
    Fight.start(F, { lb: f.lb, str: FISH[f.k].str }, setup(), F.cast); F.fx = lure ? F.lx : 0;
    Object.assign(F, { st: 'fight', t: 0, again: .5, run: false, pull: 0 }); tune([440, 660]); splash(1.2);
  } else if (F.st === 'fight' && !luring()) yank();
}
const luring = () => !!eq('bait').lure;
function yank() { if (Fight.yank(F, lean())) { F.pull = .16; F.again = .5; tone(300 + F.ten * 5, .09, .06, 'sawtooth', 0, 180) } }
const LOST = { snap: 'Snap! The line broke. Lean the way the fish swims, and ease off when the bar turns red.', hook: 'It shook the hook and got away.', line: 'It took all your line and got away.' };
function fishRelease() { if (F.st === 'charge') { F.pow = charge(); F.cast = Math.max(.08, F.pow * eq('pole').cast); F.st = 'cast'; F.t = 0; tone(300, .25, .06, 'sawtooth', 0, 900) } }
const charge = () => Math.min(1, F.t / 1.4);           // the longer it's held, the farther it goes
// which fish turns up depends on what's on the line. at: how far out, or nothing to pick for the whole lake
function pickFish(at) {
  const b = eq('bait'), pool = Object.entries(b.takes).filter(([k]) => FISH[k].lvl <= P.lvl).map(([k, n]) => [k, n * (at === null ? 1 : Math.max(.06, 1 - Math.abs(F.cast - FISH[k].deep) * 1.15))]);
  let r = Math.random() * pool.reduce((a, p) => a + p[1], 0), k = pool[0][0]; for (const p of pool) { r -= p[1]; if (r <= 0) { k = p[0]; break } }
  const size = clamp((Math.random() ** 1.9 * .85 + (at === null ? .1 : F.cast * .15)) * b.big, 0, 1), [a, z] = FISH[k].lb; return { k, size, lb: Math.round((a + (z - a) * size) * 100) / 100, deep: FISH[k].deep };
}
// the fish that can be seen while a lure is on the line
function stock(dt) {
  if (!luring()) { F.school = []; F.bait = ''; return }
  if (F.bait !== eq('bait').id + P.lvl) { F.bait = eq('bait').id + P.lvl; F.school = [] }
  while (F.school.length < 6) F.school.push(Lure.add(() => pickFish(null)));
  Lure.swim(F.school, dt);
}
function splash(k = 1) { F.splash.push({ t: 0, k }); tone(520, .25, .05, 'sawtooth', 0, 90) }
function fail(msg) { F.st = 'idle'; F.fish = null; toast(msg, 4600); tune([330, 262, 196], .12, 'triangle') }
function fishStep(dt) {
  stock(dt);
  F.t += dt; for (const s of F.splash) s.t += dt; F.splash = F.splash.filter(s => s.t < .5);
  if (F.st === 'cast' && F.t > .95 && luring()) { F.st = 'lure'; F.t = 0; splash(.6); Lure.cast(F, F.cast) }
  else if (F.st === 'cast' && F.t > .95) {
    F.st = 'wait'; F.t = 0; splash(.8); const w = rnd(3, 8.5) / eq('bait').spd; F.biteAt = w; F.dip = 0; F.dips = Array.from({ length: Math.random() * 2.4 | 0 }, () => rnd(.8, w - .7)).sort((a, b) => a - b);
  } else if (F.st === 'wait') {
    F.dip = Math.max(0, F.dip - dt); if (F.dips.length && F.t > F.dips[0]) { F.dips.shift(); F.dip = .32; tone(260, .06, .05) }
    if (F.t > F.biteAt) { F.st = 'bite'; F.t = 0; splash(1); tune([988, 988], .1) }
  } else if (F.st === 'lure') {
    const b = eq('bait'); if (held) { F.roll += dt * 2.4; if (F.t % .16 < dt) tone(150, .02, .025, 'square') }
    const ev = Lure.step(F, F.school, { reel: held, lean: lean(), yank: eq('reel').yank, spd: b.spd }, dt); F.cast = F.ld;
    if (ev === 'follow') tone(620, .08, .05); else if (ev === 'lost') toast('It lost interest. Keep the lure moving.');
    else if (ev === 'strike') { F.st = 'bite'; F.t = 0; held = false; splash(1.3); tune([988, 988], .1) }      // reeling stops, so the next press is the yank
    else if (ev === 'in') { if (F.chase) toast('It followed your lure all the way in, then turned away.'); Lure.scare(F); F.st = 'idle'; held = false }
  } else if (F.st === 'bite') {
    if (F.t > (has('bobber') ? 1.9 : 1.2)) { if (luring()) { Lure.scare(F); F.st = 'lure'; F.t = 0; toast('It spat out the lure. Yank as soon as one strikes.'); tone(200, .2) } else fail('It took the bait and left. Press as soon as the bobber goes under.') }
  }
  else if (F.st === 'fight') {
    if (luring()) { if (held) { Fight.reel(F, lean(), dt); F.roll += dt * 2.4; if (F.t % .16 < dt) tone(170 + F.ten * 2, .02, .03, 'square') } }
    else if (held && (F.again -= dt) <= 0) yank();        // holding the button yanks slowly by itself
    F.pull = Math.max(0, F.pull - dt);
    if (Fight.step(F, lean(), dt) === 'turn') { splash(.6 + .5 * F.ratio); tone(160, .15, .06) }
    F.run = !Fight.inStep(F, lean()); if (F.run && F.late > F.gear.react && F.t % .22 < dt) tone(880, .05, .04);
    if (F.end === 'land') land(); else if (F.end) fail(LOST[F.end] + (F.ratio > 1 ? ` It was ${F.fish.lb.toFixed(1)} lb and your gear holds ${F.gear.hold} lb.` : ''));
  }
}
let caught = null;
function land() {
  const f = F.fish, k = FISH[f.k], old = P.log[f.k], best = !old || f.lb > old.best, xp = 10 * k.lvl + Math.round(f.lb * 5);
  F.st = 'yay'; F.t = 0; splash(1.4); held = false; leanB = 0; tune([523, 659, 784, 1047]);
  P.bucket.push({ k: f.k, lb: f.lb }); P.log[f.k] = { n: (old?.n || 0) + 1, best: best ? f.lb : old.best }; catches++; lastFish = f; gainXp(xp); save(); hud(); caught = f;
  setTimeout(() => {
    if (caught !== f || scene !== 'lake') return;
    show('catch', el('div', { cls: 'win' }, el('div', { cls: 'it' }, icon('fish', k), el('div', {}, el('b', {}, k.name), el('p', {}, `${f.lb.toFixed(2)} lb, +${xp} XP${best ? (old ? '. New personal best!' : '. First one!') : ''}`)), el('span', { cls: 'money' }, worth(f) + ' coins')), el('button', { on: keep }, P.bucket.length >= cap() ? 'Bucket\'s full. Time to ride to the Market' : 'Put it in the bucket')));
  }, 1000);
}
function keep() { caught = null; F.st = 'idle'; F.fish = null; hide(); if (P.bucket.length >= cap()) leaveLake() }

// how each state looks: [frames, frames per second]
const POSE = { idle: [['idle', 'idle', 'idle2'], 1.2], charge: [['charge'], 1], cast: [['cast', 'after'], 2.6], wait: [['wait', 'wait', 'idle2'], .9], bite: [['bite'], 1], lure: [['reel1', 'reel2', 'reel3', 'reel2'], 6], slack: [['wait'], 1], hold: [['reel1', 'reel2', 'reel3', 'reel2'], 6], run: [['pull1', 'pull2', 'pull3'], 4], yay: [['yay1', 'yay2'], 3] };
// where on the screen the water is that lies d out and fx to the side of someone standing at x
const spot = (x, d, fx) => {
  const r = (VW > 700 ? 170 : 100) * (.55 + .45 * d), mid = clamp(x + 52 + 60 * d * (VW > 700 ? 1.6 : .7), r + 26, VW - r - 26);     // all of it stays on the screen
  return [mid + fx * r, lerp(lake.shore - 46, lake.hz + 26, d)];
};
function shade(x, y, L, d, c) {                           // a fish seen from above, L long, facing d
  const w = Math.sin(T * 9 + L) * L * .16; g.fillStyle = c; g.beginPath(); g.ellipse(x, y, L, L * .36, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - d * L * .8, y); g.lineTo(x - d * L * 1.5, y - L * .36 + w); g.lineTo(x - d * L * 1.5, y + L * .36 + w); g.fill();
}
const long = (lb, d) => (20 + 34 * Math.min(1, lb / 14)) * lerp(1.15, .6, d);
function drawSchool(x) {
  for (const f of F.school) { const [X, Y] = spot(x, f.d, f.x); g.globalAlpha = Math.min(1, f.age * 1.5) * (f.shy ? .35 : 1); shade(X, Y + 6, long(f.lb, f.d) * .85, Math.sign(f.v), f.on ? '#021831ee' : '#021831c4'); if (f.on && F.st === 'lure') text('!', X, Y - 14, 24 + 14 * clamp(f.want, 0, 1), f.want > .6 ? '#ff8a3b' : '#ffd23e') }
  g.globalAlpha = 1;
}
function angler(av, x, y, st, t, o) {                    // st: idle charge cast wait lure slack bite hold run yay
  const [fr, fps] = POSE[st] || POSE.idle, i = Math.floor(t * fps), n = fr[st === 'cast' ? Math.min(i, fr.length - 1) : i % fr.length], f = pose(av, n), hz = lake.hz;
  if (st === 'yay') { spr(g, av, n, x, y); if (o.fish) { const k = FISH[o.fish]; thing(g, k.art, x, y - 200 - Math.abs(Math.sin(T * 5)) * 8, 66 + 74 * clamp(o.lb / 16, 0, 1)) } }
  else {
    const hx = x + (o.lean || 0) * 6 - f.a[0] + f.h[0], hy = y - f.a[1] + f.h[1], ux = f.t[0] - f.h[0], uy = f.t[1] - f.h[1], L = Math.hypot(ux, uy), k = 1.25 * 86 / L, b = o.bend || 0;
    const mx = hx + ux * k * .6, my = hy + uy * k * .6, tx = hx + ux * k + b * 26 + (o.lean || 0) * 34, ty = hy + uy * k + b * 34 - (o.pull ? 22 : 0);
    const work = st === 'lure' || st === 'slack', [wx0, wy] = spot(x, o.cast, o.fx || 0), wx = wx0 + (st === 'run' || st === 'hold' ? Math.sin(T * 7) * 5 : 0), sz = lerp(1, .5, o.cast);
    let bx = tx, by = ty + 26;                           // bobber hangs from the tip until cast
    const fly = st === 'cast' ? clamp((t - .38) / .55, 0, 1) : ['wait', 'bite', 'hold', 'run', 'lure', 'slack'].includes(st) ? 1 : 0;
    if (fly) { bx = lerp(tx, wx, fly); by = lerp(ty, wy, fly) - Math.sin(fly * Math.PI) * 110 }
    const under = st === 'bite' || st === 'hold' || st === 'run';
    if (work && st === 'lure') { g.strokeStyle = '#e6f6ff99'; g.lineWidth = 2; g.beginPath(); for (const q of [-1, 1]) { g.moveTo(bx, by - 5); g.lineTo(bx + q * 13 * sz - 0, by - 24 * sz) } g.stroke() }      // the wake it leaves
    if (fly === 1 && !work) { g.strokeStyle = '#cfe9ff99'; g.lineWidth = 2; for (const q of [0, .5]) { const r = ((T * .8 + q) % 1); g.globalAlpha = 1 - r; g.beginPath(); g.ellipse(bx, by, 8 + r * 26 * sz * (under ? 1.6 : 1), 3 + r * 8 * sz, 0, 0, 7); g.stroke() } g.globalAlpha = 1 }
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
const lake = { hz: 190, shore: 420 };
const out = () => F.st === 'fight' ? F.cast * clamp(F.dist / F.full, 0, 1) : F.cast;   // how far out the line is
const rip = Array.from({ length: 90 }, () => [Math.random(), Math.random(), rnd(.4, 1.6), Math.random()]), deep = [[.2, .5, .03], [.7, .3, -.02], [.5, .75, .025]];
function drawLake(dt) {
  const hz = lake.hz = Math.round(VH * .36), up = Math.round((($('pad').offsetHeight || 80) + (VH > 700 ? 34 : 12)) * VH / innerHeight),   // room for the buttons
    sh = lake.shore = VH - 118 - up, bw = 1440, W = sh - hz;
  g.fillStyle = '#4a90e2'; g.fillRect(0, 0, VW, hz); const ox = Math.round((VW - bw) / 2);
  g.drawImage(IMG.back, ox, hz - 224, bw, 224);
  ['#0d5c99', '#0a5390', '#084b86', '#07437a', '#063b6d', '#053461'].forEach((c, i, a) => { g.fillStyle = c; g.fillRect(0, hz + Math.floor(W * (i / a.length) ** 1.3), VW, W) });
  g.save(); g.beginPath(); g.rect(0, hz, VW, 80); g.clip(); g.globalAlpha = .26; g.translate(0, hz); g.scale(1, -.7); g.drawImage(IMG.back, 0, 50, 720, 62, ox, -124, bw, 124); g.restore();
  for (const [x, y, v] of deep) { const px = ((x + T * v) % 1.2 + 1.2) % 1.2 * VW - VW * .1, py = hz + W * y; g.fillStyle = '#03244a88'; g.beginPath(); g.ellipse(px, py, 26 * (.5 + y), 8 * (.5 + y), 0, 0, 7); g.fill(); g.beginPath(); const s = -Math.sign(v) * (.5 + y); g.moveTo(px + 20 * s, py); g.lineTo(px + 38 * s, py - 9); g.lineTo(px + 38 * s, py + 9); g.fill() }
  for (const [x, y, v, p] of rip) { const d = y ** 1.5, tw = Math.sin(T * v + p * 9); if (tw < .1) continue; g.fillStyle = p > .82 ? '#e6f6ff' : '#3f8fce'; g.fillRect(Math.round((x * VW + T * 6 * v) % VW), Math.round(hz + 6 + d * (W - 20)), Math.round(6 + 30 * d * tw), 2) }
  // dock
  g.fillStyle = '#04284d'; g.fillRect(0, sh - 6, VW, 14); g.fillStyle = '#5b3418'; g.fillRect(0, sh, VW, VH - sh); const pw = 64;
  for (let r = 0, y = sh; y < VH; r++, y += 30) { g.fillStyle = r % 2 ? '#a5673a' : '#b37443'; g.fillRect(0, y, VW, 26); g.fillStyle = '#c98d58'; g.fillRect(0, y, VW, 3); g.fillStyle = '#6d4020'; for (let x = (r * 37) % pw - pw; x < VW; x += pw * 3) { g.fillRect(x, y, 3, 26); g.fillStyle = '#3f2410'; g.fillRect(x + 10, y + 8, 4, 4); g.fillRect(x + 10, y + 18, 4, 4); g.fillStyle = '#6d4020' } }
  // everyone fishing here, side by side in the same order on every screen
  const mine = { me: 1, j: joined, id: pid }, all = [mine, ...playing().filter(o => o.scene === 'lake').map(o => ({ o, j: o.joined, id: o.id }))].sort((a, b) => a.j - b.j || (a.id < b.id ? -1 : 1)).slice(0, 4), y = VH - 46 - up, room = VW > 700 ? VW - 190 : VW;
  all.forEach((q, i) => { const s = q.me ? me : smooth(q.o, dt), x = room * (i + .5) / all.length - 16 + (all.length === 1 && VW > 700 ? 60 : 0); s.sx = s.sx == null ? x : lerp(s.sx, x, Math.min(1, dt * 6)) });
  for (const q of all) if (!q.me) { const o = q.o, s = seen.get(o.peer); if (s.st !== o.st) { s.st = o.st; s.t0 = T } let st = o.st === 'fight' ? (o.bend > .72 ? 'run' : 'hold') : o.st; if (st === 'lure' && !o.hold) st = 'slack'; if (s.yay > T) st = 'yay'; else if (st === 'yay') st = 'idle'; angler(o.av, s.sx, y, st, T - s.t0, { cast: o.cast, bend: o.bend, fx: o.fx, pole: o.pole, lure: GEAR.bait.items[o.bait]?.lure ? GEAR.bait.items[o.bait] : null, name: o.name, col: AVATARS[o.av].c, fish: o.fish, lb: o.lb }) }
  thing(g, has('cooler') ? 'graybox' : 'box', Math.max(38, me.sx - 84), y - 22, 70);
  const st = F.st === 'fight' ? (F.run ? 'run' : 'hold') : F.st === 'lure' && !held ? 'slack' : F.st, wet = F.st === 'lure' || (F.st === 'bite' && luring());
  drawSchool(me.sx);
  angler(P.av, me.sx, y, st, F.t, { cast: out(), bend: F.st === 'fight' ? .3 + F.ten / 140 : 0, fx: wet ? F.lx : F.st === 'fight' ? F.fx : 0, lure: luring() ? eq('bait') : null, roll: F.roll, side: F.side, lean: F.st === 'fight' || F.st === 'lure' ? lean() : 0, pull: F.pull > 0, shadow: F.st === 'fight' ? F.fish.lb : 0, pole: GEAR.pole.items.indexOf(eq('pole')), name: P.name, col: '#fff3d6', fish: lastFish?.k, lb: lastFish?.lb, dip: F.dip > 0, splash: F.splash });
  // power and tension bars, over the water
  const w = Math.min(360, VW - 60), bx = (VW - w) / 2, by = hz + (VH > 700 ? 22 : -74);   // phones have room over the water, wide screens over the trees
  if (lakeHint) text(lakeHint, VW / 2, by + 20, 20);
  if (F.st === 'charge') { boxy(bx, by, w, 24, '#061431'); g.fillStyle = '#ffd23e'; g.fillRect(bx, by, w * charge(), 24); text(`Let go to cast ${Math.round(12 + Math.max(.08, charge() * eq('pole').cast) * 32)} ft`, VW / 2, by + 50, 20) }
  if (F.st === 'fight') {
    boxy(bx, by, w, 24, '#061431'); g.fillStyle = '#7a1020'; g.fillRect(bx + w * .8, by, w * .2, 24); g.fillStyle = F.ten > 80 ? '#ff3b30' : F.ten > 55 ? '#ffb02e' : '#4fd04a'; g.fillRect(bx, by, w * F.ten / 100, 24);
    const bad = F.run, way = F.side < 0 ? 'left' : 'right';
    text(F.ten > 80 ? (luring() ? 'Let go! It\'s about to snap!' : 'It\'s about to snap!') : bad ? `Go ${way}!` : F.side ? luring() ? 'Good! Keep reeling' : 'Good! Keep yanking' : luring() ? 'It\'s tired. Reel!' : 'It\'s tired. Yank!', VW / 2, by + 50, 24, F.ten > 80 || (bad && F.late > F.gear.react) ? '#ff8a80' : bad ? '#ffd23e' : '#a6f0a0');
    text(Math.ceil(F.dist) + ' ft. ' + (F.ratio > 1.25 ? 'Way too big for your gear!' : F.ratio > .95 ? 'A big one for your gear' : F.ratio > .6 ? 'A good fish' : 'A small one'), VW / 2, by + 74, 18, '#bfe2ff');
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
  if (scene === 'ride') me.sx = null;
  if ((slowT += dt) > .12) { slowT = 0; mini(); prompt(); crowd() }
  Net.share({ id: pid, n: P.name, a: P.av, l: P.lvl, j: joined, x: Math.round(me.x * 10) / 10, y: Math.round(me.y * 10) / 10, d: me.dir, f: me.flip, m: me.mv, s: scene, st: F.st, c: Math.round(out() * 50) / 50, h: held, fx: F.st === 'fight' ? Math.round(F.fx * 10) / 10 : F.st === 'lure' || F.st === 'bite' && luring() ? Math.round(F.lx * 20) / 20 : 0, bt: GEAR.bait.items.indexOf(eq('bait')),
    b: F.st === 'fight' ? Math.round((F.run ? .75 : .3 + F.ten / 300) * 100) / 100 : 0, p: GEAR.pole.items.indexOf(eq('pole')), nc: catches, fi: lastFish?.k ?? null, lb: lastFish?.lb ?? 0 }, ms);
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
    act = st === 'idle' || st === 'cast' ? 'Cast' : st === 'charge' ? 'Let go' : lure && st !== 'bite' ? 'Reel' : 'Yank';
    hint = st === 'idle' ? `Hold ${touch ? 'Cast' : 'Space'}. Longer goes farther` : st === 'wait' ? 'Yank when the bobber goes under' : st === 'bite' ? lure ? 'Strike! Yank!' : 'Yank!'
      : st === 'lure' ? F.chase ? held ? 'It\'s following! Wiggle left and right' : 'Don\'t stop! Keep reeling' : held ? 'Steer it past a fish' : `Hold ${touch ? 'Reel' : 'Space'} to reel in your ${eq('bait').lure}` : '';
  }
  const lk = scene === 'lake', fight = lk && st === 'fight'; $('pad').className = lk ? 'lake' : ''; $('bLeft').hidden = $('bRight').hidden = !lk;
  for (const [id, d] of [['bLeft', -1], ['bRight', 1]]) $(id).className = lk && st === 'lure' ? lean() === d ? 'good' : '' : !fight ? 'dim' : F.side === d ? lean() === d ? 'good' : 'go' : '';
  $('bAct').classList.toggle('go', lk && st === 'bite');
  $('bAct').hidden = !act; setText($('bAct'), act || 'Go'); $('bBack').hidden = !lk || !!panelKind; lakeHint = scene === 'lake' && !panelKind ? hint : ''; setText($('hint'), panelKind || scene === 'lake' ? '' : hint); $('pad').hidden = !!panelKind;
}

// ---------- start, and carry on after a reload ----------
// phones drop pages in the background, so a tab that was playing picks up where it was
const setTab = v => { try { v ? sessionStorage.setItem('gg-tab', JSON.stringify(v)) : sessionStorage.removeItem('gg-tab') } catch {} };
const stash = () => setTab(P && { pid, sess, x: me.x, y: me.y });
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
    if (s && s.sess === d.sess) { if (await enter(d.pid, s, {}, d.sess) && open(d.x, d.y)) { me.x = d.x; me.y = d.y } return }
  } catch {}
  Net.quit(); Store.signOut();
}
window.GG = { me, F, get P() { return P }, get scene() { return scene }, FISH, open, playing };   // for testing in the console
start();
}
