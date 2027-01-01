// Everything that talks to Firebase: signing in, saved players, and who is online.
// The game only uses Store and Net, so moving to another host means replacing this file alone.
const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/firebase-';
const box = (k, v) => { try { return v === undefined ? JSON.parse(localStorage.getItem(k)) : v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)) } catch { return null } };
const within = (job, ms) => Promise.race([job, new Promise((_, no) => setTimeout(() => no(new Error('offline')), ms))]);
const cut = e => e?.code === 'auth/network-request-failed' || /offline|network|disconnect/i.test(e?.message || '');      // it failed because there's no connection
let fb = null, A = null, D = null;                       // sdk functions, auth, database

const Store = {
  ready: false, error: '', uid: null, onChange() {}, onStatus() {}, onKick() {},
  _busy: false, _next: null, _out: null, _off: null,
  // local: playing without a connection. Everything stays on this device until back() has looked at the player's save in Firebase
  local: false, _pass: null, _last: '',

  async start() {
    try {
      const [app, auth, db] = await Promise.all(['app', 'auth', 'database'].map(m => import(SDK + m + '.js')));
      fb = { ...auth, ...db };
      const a = app.initializeApp(firebaseConfig);
      // each tab signs in by itself, and a reload keeps it signed in. From a home screen icon it stays signed in until Save and quit
      A = fb.initializeAuth(a, { persistence: App.alone ? fb.browserLocalPersistence : fb.browserSessionPersistence }); D = fb.getDatabase(a);
      await within(A.authStateReady(), 8000).catch(() => {}); this.uid = A.currentUser?.uid || null;
      Net.start(); this.ready = true;
    } catch { this.error = 'Can\'t connect right now. Check the connection, then reload the page.' }
    this.onChange();
  },

  // A player signs in with a name and PIN. Firebase wants an email and password, so both are made from those;
  // the address is only a label and nothing is ever sent to it.
  async _keys(name, pin) {
    const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('grandview:' + name.normalize('NFKC').toLowerCase()));
    return [Array.from(new Uint8Array(d).slice(0, 16), b => b.toString(16).padStart(2, '0')).join('') + '@' + firebaseConfig.authDomain, 'gg-' + pin];
  },
  async signIn(name, pin, isNew) {
    await this._out; this.local = false; this._pass = null;
    const [mail, pass] = await this._keys(name, pin), who = isNew ? null : (box('gg-who') || {})[mail], here = who && this._copy(who.id);
    try {
      if (navigator.onLine === false) throw new Error('offline');
      const job = fb[isNew ? 'createUserWithEmailAndPassword' : 'signInWithEmailAndPassword'](A, mail, pass); this.uid = (await (here ? within(job, 10000) : job)).user.uid;
    } catch (e) {
      const c = e?.code || '';
      if (here && cut(e)) { if (await this._byte(who.s + pass) !== who.h) throw new Error('That name and PIN don\'t match. Try again.'); this.local = true; this._pass = [mail, pass]; return this.uid = who.id }
      if (navigator.onLine === false) throw new Error(isNew ? 'You\'re offline. Making a new player needs a connection.' : 'You\'re offline. Until the connection is back, only players who have signed in on this device before can play.');
      throw new Error(c === 'auth/email-already-in-use' ? 'Someone already plays as ' + name + '. Pick another name, or go back and sign in.'
        : /invalid-credential|wrong-password|user-not-found/.test(c) ? 'That name and PIN don\'t match. Try again.'
        : c === 'auth/too-many-requests' ? 'Too many tries. Wait a few minutes and try again.'
        : 'Can\'t connect right now. Check the connection and try again.');
    }
    await this._know(mail, pass, this.uid); return this.uid;
  },
  // Signing in without a connection. This device remembers one byte made from the PIN: enough to stop somebody else in the house from playing as you, but not to tell what the PIN is, because many PINs make the same one.
  // Firebase checks the whole PIN before anything offline is saved there
  async _byte(s) { return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))[0] },
  async _know(mail, pass, id) { const s = crypto.randomUUID?.() || String(Math.random()); box('gg-who', { ...box('gg-who'), [mail]: { id, s, h: await this._byte(s + pass) } }) },
  // asks for the current PIN again, so nobody can change it on a phone left signed in. The save belongs to the account, so it isn't touched
  async changePin(old, pin) {
    const u = A.currentUser;
    try { await fb.reauthenticateWithCredential(u, fb.EmailAuthProvider.credential(u.email, 'gg-' + old)); await fb.updatePassword(u, 'gg-' + pin); await this._know(u.email, 'gg-' + pin, u.uid) }
    catch (e) {
      const c = e?.code || '';
      throw new Error(/invalid-credential|wrong-password/.test(c) ? 'That isn\'t your current PIN. Try again.'
        : c === 'auth/too-many-requests' ? 'Too many tries. Wait a few minutes and try again.'
        : 'Can\'t connect right now. Check the connection and try again.');
    }
  },
  // finishes saving first, then signs out
  signOut() { this._won?.(); this._won = null; this.won = {}; return this._out = (async () => { if (!this.local) await this.flush(4000); this.local = false; this._pass = null; this._off?.(); this._off = this._live = null; this._next = null; this.uid = null; this.onStatus(''); await fb.signOut(A).catch(() => {}) })() },

  // Each player's newest save stays on this device (gg-save-<id>), so they can play without a connection. gg-base-<id> says how it relates to the one in Firebase:
  // s, t: the sess and turn Firebase had when they last agreed. m: how far along that was. own: sessions played here since. at: when this device got ahead, or 0
  _copy(id) { const save = box('gg-save-' + id), base = box('gg-base-' + id); return save && base && Array.isArray(base.own) ? { save, base } : null },
  _agree(id, d) { box('gg-save-' + id, d); box('gg-base-' + id, { s: d.sess, t: d.turn, m: this._far(d), own: [], at: 0 }) },
  _far: d => [d.lvl, d.xp, d.coins, d.equip?.xr || 0, Object.keys(d.bucket || {}).length, Object.values(d.log || {}).reduce((n, f) => n + (f?.n || 0), 0)].join(),
  // has something been earned or spent here that Firebase doesn't have?
  ahead(id) { const c = this._copy(id); return !!c && !!c.base.at && this._far(c.save) !== c.base.m },
  _fetch(id) { return within(fb.get(fb.ref(D, 'players/' + id)), 10000).then(s => s.val()) },
  // Which save goes on? d is Firebase's. new: Firebase has none yet. mine: this device's, which only adds to d. clash: both went on without the other, so the player has to choose. theirs: d.
  // Two saves are never put together, because that could double coins
  _weigh(id, d) {
    const c = this._copy(id), old = box('gg-save-' + id);
    if (!d) return { kind: 'new', d: c && !c.base.t ? { ...c.save, made: Net.now(), turn: 0 } : null };
    if (c ? c.base.at && (d.sess === c.base.s || c.base.own.includes(d.sess)) : old && old.sess === d.sess && old.turn === d.turn && old.seen > d.seen) return { kind: 'mine', d: { ...old, turn: d.turn }, there: d };      // the second: from before gg-base
    return this.ahead(id) ? { kind: 'clash', d, here: c.save, there: d } : { kind: 'theirs', d, there: d };
  },
  // the player's save. clash: set when they have to choose first, see choose()
  clash: null, _new: null,
  async load(id) {
    this.clash = this._new = null; let d;
    if (!this.local) try { if (navigator.onLine === false) throw new Error('offline'); d = await this._fetch(id) } catch (e) { if (!cut(e) || !this._copy(id)) throw e; this.local = true }
    if (this.local) return this._copy(id).save;
    const w = this._weigh(id, d); this._last = d?.sess || ''; if (w.kind === 'new') this._new = id; if (w.kind === 'theirs') this._agree(id, d); if (w.kind === 'mine' && !this._copy(id)) box('gg-base-' + id, { s: d.sess, t: d.turn, m: this._far(d), own: [], at: Date.now() }); if (w.kind === 'clash') this.clash = w; return w.d;
  },
  // The player chose: here, this device's save, or the one in Firebase, read again because it may have moved on. The other one is kept on this device as gg-spare-<id>, so a mistake can be put right by hand
  async choose(id, here) {
    const d = await this._fetch(id), c = this._copy(id); if (!d || !c) throw new Error('offline'); this.clash = null; this._last = d.sess; box('gg-spare-' + id, here ? d : c.save);
    if (!here) { this._agree(id, d); return d } box('gg-base-' + id, { ...c.base, s: d.sess, t: d.turn, at: c.base.at || Date.now() }); return { ...c.save, turn: d.turn };
  },
  // The connection is back after playing without one. Signs in and says which save goes on, but changes nothing: join() does, once the game is ready
  async back() {
    const id = this.uid; if (A.currentUser?.uid !== id) { if (!this._pass) throw new Error('pin'); try { await within(fb.signInWithEmailAndPassword(A, ...this._pass), 10000) } catch (e) { throw /invalid-credential|wrong-password|user-not-found/.test(e?.code || '') ? new Error('pin') : e } }
    const d = await this._fetch(id); return this.uid === id && this.local ? this._weigh(id, d) : null;
  },
  join(w) { this.local = false; this._last = w.there?.sess || ''; this._new = w.kind === 'new' ? this.uid : null; if (w.kind === 'theirs') this._agree(this.uid, w.d) },
  // A name belongs to one player. True when names/<key> says someone else has it, or one that looks the same
  async taken(id, name) { const s = await fb.get(fb.ref(D, 'names/' + Names.key(name))).catch(() => null); return !!s?.exists() && s.val() !== id },
  // Coins a computer player won at one of Coco's tables for the real player it's named after, kept under won/<who they're for>/<who ran the table>/<one of 100 places>
  // until that player comes to play. n: how many, k: counts the changes, so a match can't go on after its coins were taken, d: the match is over
  won: {}, _won: null,
  async owner(name) { if (this.local) return null; const s = await fb.get(fb.ref(D, 'names/' + Names.key(name))).catch(() => null); return s?.val() || null },
  leaveCoins(id, place, coins) { if (this.local) return Promise.resolve(false); return fb.set(fb.ref(D, `won/${id}/${this.uid}/${place}`), { ...coins, t: fb.serverTimestamp() }).then(() => true, () => false) },
  watchWon(id) { this._won?.(); this.won = {}; this._won = fb.onValue(fb.ref(D, 'won/' + id), s => { this.won = s.val() || {} }, () => {}) },
  // true only once, even if two devices ask
  takeCoins(id, from, place) { return fb.remove(fb.ref(D, `won/${id}/${from}/${place}`)).then(() => true, () => false) },
  // takes back an account that was just made and has no save
  async undo() { await fb.deleteUser(A.currentUser).catch(() => {}); this.uid = null },
  // stop this device when the same player starts on another one
  watch(id, sess) { this._off?.(); this._mine = sess; this._off = fb.onValue(fb.ref(D, 'players/' + id + '/sess'), s => { this._live = s.val(); this._check() }, () => {}) },
  _check() { if (this._off && !this._busy && this._live && this._live !== this._mine) this.onKick() },

  // one write at a time; a newer save replaces one still waiting. A copy stays on this device until Firebase has it.
  // resolves false only when the rules refused it
  save(id, data) {
    data = JSON.parse(JSON.stringify(data)); box('gg-save-' + id, data);
    const b = this._copy(id)?.base || { s: '', t: 0, m: '', own: [], at: 0 }; if (data.sess !== b.s && !b.own.includes(data.sess)) b.own.push(data.sess); b.at ||= Date.now(); box('gg-base-' + id, b);
    if (this.local) return Promise.resolve(true); this._next = [id, data]; return this._pump();
  },
  drop() { this._next = null },
  async flush(ms) { const end = Date.now() + ms; while ((this._busy || this._next) && Date.now() < end) await new Promise(r => setTimeout(r, 50)) },
  async _pump() {
    if (this._busy || !this._next) return;
    this._busy = true;
    const [id, data] = this._next; this._next = null;
    // offline, Firebase holds the write and sends it when the connection is back
    const wait = setTimeout(() => this.onStatus('Not saved yet. Waiting for the connection…'), 4000);
    let ok = true;
    const plain = () => fb.set(fb.ref(D, 'players/' + id), data);
    // a new player's first save takes the name in the same write. The rules refuse one without the other, or a name someone has
    try { await (this._new === id ? fb.update(fb.ref(D), { ['players/' + id]: data, ['names/' + Names.key(data.name)]: id }).catch(plain) : plain()); this._new = null } catch { ok = false }
    clearTimeout(wait); this._busy = false;
    if (ok) { this.onStatus(''); const s = box('gg-save-' + id); box('gg-base-' + id, { s: data.sess, t: data.turn, m: this._far(data), own: [], at: s?.sess === data.sess && s.seen === data.seen ? 0 : Date.now() }) }
    if (this._next) { const later = await this._pump(); return ok && later }
    this._check();
    return ok;
  },

  // Leader Board records: everyone's can be read, each player writes only their own. A copy waits on this device, like a save
  async board() {
    if (this.local) throw new Error('offline');
    const s = await Promise.race([fb.get(fb.ref(D, 'board')), new Promise((_, no) => setTimeout(() => no(new Error('offline')), 10000))]), all = s.val() || {}, kept = this.uid && box('gg-board-' + this.uid), mine = all[this.uid];
    if (kept && (!mine || kept.s === mine.s && kept.up > mine.up)) all[this.uid] = { ...kept, ...(mine?.test ? { test: true } : {}) };
    return all;
  },
  // just one player's record, for their garage: a small part of what everyone's would take
  async record(id) { if (this.local) throw new Error('offline'); return (await Promise.race([fb.get(fb.ref(D, 'board/' + id)), new Promise((_, no) => setTimeout(() => no(new Error('offline')), 10000))])).val() },
  async saveBoard(id, data) {
    data = JSON.parse(JSON.stringify(data)); box('gg-board-' + id, data);
    try { await fb.set(fb.ref(D, 'board/' + id), data); if (box('gg-board-' + id)?.up === data.up) box('gg-board-' + id, null); return true } catch { return false }
  }
};

// what only says how something moves. When nobody is watching closely it can wait; anything else is news and goes out right away
const MOVES = new Set(('x y d f m sx sy wx yu yv c h fx b tx ty tr ts tp ox oy ob oe og op gt gd gr df di ov q3 qa q2 q5 qd q7 qh qj ql qz qo qc q6 q8 qq qp q0 q1 qb qs qk qt qr qe qf qx qy q4 qv qu qg xa xb xh xi xj xm xn xo xp xq xg x8 ' + ['z', 'k', 'u', 'v'].flatMap(p => ['x', 'z', 'f', 'h', 's'].map(k => p + k)).join(' ')).split(' '));
// how far each number about the ball and the score on the court can honestly go, a little past the edges. A ball far behind the camera can't be drawn
const COURT = { q0: [0, 32 ** 4], q1: [0, 840999], qp: [0, 4095], qk: [0, 999], qt: [0, 99], qs: [0, 9], qe: [0, 1e9], qr: [0, 1e9], qf: [0, 1e4], q5: [-7, 7], qx: [-480, 480], qy: [0, 1500], q4: [-100, 660], qv: [-3e3, 3e3], qu: [-3e3, 3e3], qg: [-3e3, 3e3] };
const Net = {
  on: false, _all: {}, _key: null, _sent: null, _at: 0, _off: null, _skew: 0, _came: {}, _rest: null, _paused: false,
  now() { return Date.now() + this._skew },              // the server's clock, so a countdown ends at the same moment for everyone
  start() {
    fb.onValue(fb.ref(D, '.info/connected'), s => { this.on = s.val() === true; this._sent = null; this._hooked = false; this.onOut() });
    fb.onValue(fb.ref(D, '.info/serverTimeOffset'), s => { this._skew = s.val() || 0 });
    document.addEventListener('visibilitychange', () => { if (document.hidden) this._clear() });
    // a page nobody is looking at stops downloading the others after a little while, and catches up when it's back
    document.addEventListener('visibilitychange', () => {
      clearTimeout(this._rest); if (document.hidden) this._rest = setTimeout(() => { if (this._off) { this._off(); this._off = null; this._paused = true } }, 15000); else if (this._paused) this._hear();
    });
  },
  // How many are playing, for the sign-in screen, where nobody is signed in yet. Each rider keeps only a time under here/, no name or place,
  // and Firebase takes it away when they leave or lose the connection. out is null while the number isn't known
  out: null, _count: null, onOut() {},
  watchOut() { this._count ??= fb.onValue(fb.ref(D, 'here'), s => { this.out = s.size; this.onOut() }, () => { this.out = this._count = null; this.onOut() }) },
  unwatchOut() { this._count?.(); this._count = this.out = null },
  // who else is out; resolves once the first answer is in
  listen() {
    this._all = {}; this._came = {}; return this._hear();
  },
  // everyone before me and everyone after me, by id, so my own moves don't come back to me
  _hear() {
    this._off?.(); this._paused = false; const half = [null, null], all = fb.query(fb.ref(D, 'online'), fb.orderByKey());
    return Promise.race([new Promise(ok => {
      const got = i => s => {
        half[i] = s.val() || {}; const t = Date.now(); if (!half[0] || !half[1]) return; this._all = { ...half[0], ...half[1] };
        for (const [id, tabs] of Object.entries(this._all)) for (const [tab, g] of Object.entries(tabs || {})) { const k = [g?.x, g?.y, g?.sx, g?.sy].join(), at = id + tab; if (this._came[at]?.k !== k) this._came[at] = { k, t } } ok();
      };
      const offs = [fb.onValue(fb.query(all, fb.endBefore(Store.uid)), got(0), ok), fb.onValue(fb.query(all, fb.startAfter(Store.uid)), got(1), ok)]; this._off = () => offs.forEach(f => f());
    }), new Promise(r => setTimeout(r, 5000))]);
  },
  // Share where I am and what I'm doing, at most 8 times a second, sending only what changed.
  // far: nobody can see me move, so moves go out every 2 seconds. calm: no live game here, so 4 times a second will do. old: someone near has a page from before speeds were shared
  // On the map my speed goes along (sx, sy, dots a second). The others move me on by it, so nothing is sent until that would be wrong
  share(state, now) {
    if (!this.on || Store.local || !Store.uid || document.hidden || now - this._at < (state.far ? 500 : 120)) return;
    const { id, far, calm, old, ...s } = state, at = 'online/' + id + '/' + this._key, diff = {};
    for (const k in s) if (!this._sent || this._sent[k] !== s[k]) diff[k] = s[k];
    const news = Object.keys(diff), o = this._sent, wait = now - this._at; if (!news.length) return;
    if (o && news.every(k => MOVES.has(k))) {
      if (s.s === 'ride' && s.m && o.m) {
        const t = wait / 1000, off = Math.hypot(o.x + o.sx * t - s.x, o.y + o.sy * t - s.y);
        if (far ? wait < (off > 60 ? 1000 : 2000) : !old && off < 7 && wait < 1400 && news.every(k => 'x y sx sy'.includes(k))) return;
      } else if (wait < (far ? 2000 : calm ? 250 : 120)) return;
    }
    const ref = fb.ref(D, at), seat = fb.ref(D, 'here/' + this._key), first = !this._sent;
    if (!this._hooked) { this._hooked = true; for (const r of [ref, seat]) fb.onDisconnect(r).remove().catch(() => {}) }
    if (!this._sent) fb.remove(fb.ref(D, 'online/' + id)).catch(() => {});      // the rules keep one entry for each player, so one left by a crash or another device goes first
    (this._sent ? fb.update(ref, diff) : fb.set(ref, s)).then(() => { if (first && this._sent && this._seat === seat) return fb.set(seat, fb.serverTimestamp()).catch(() => {}) }, () => { this._sent = null });
    this._mine = ref; this._seat = seat; this._sent = s; this._at = now;
  },
  _clear() { if (this._mine && this._sent) for (const r of [this._mine, this._seat]) fb.remove(r).catch(() => {}); this._sent = null },
  begin(key) { this._clear(); this._key = key; this._hooked = false },
  quit() { this._clear(); this._off?.(); this._off = null; this._paused = false; this._all = {} },
  // other players, checked before use because the rules only check sizes and types
  others() {
    const n = (v, a, b) => Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : a, out = [];
    const court = g => { const q = {}; for (const k of '9windaghjlzocp01bsktrefxyvu2345678mq') { const v = g['q' + k]; q['q' + k] = Number.isFinite(v) ? v : 0 } q.qa = n(q.qa, -420, 420); q.q2 = n(q.q2, -75, 610); q.qo = n(q.qo, -9, 9); q.qh = n(g.qh, -1, 1.2); for (const k in COURT) q[k] = n(q[k], ...COURT[k]); q.qb = n(q.qb, 0, 4) | 0; q.line = [g.l0, g.l1, g.l2, g.l3].map(v => n(v, 0, 1e15)); q.lv = n(g.l4 % 10, 0, 2) | 0; q.side = n(g.l5, -9, 9); q.size = n(g.l4 / 10, 0, 4) | 0 || 4; q.cpu = ['z', 'k', 'u', 'v'].map(k => ({ x: n(g[k + 'x'], -420, 420), z: n(g[k + 'z'], -75, 610), f: n(g[k + 'f'], -7, 7), h: n(g[k + 'h'] ?? -1, -1, 1.2), s: n(g[k + 's'], 0, 63) | 0 })); return q };     // basketball, see courtOut in game.js
    for (const [id, tabs] of Object.entries(this._all)) {
      if (id === Store.uid) continue;
      const [tab, g] = Object.entries(tabs || {}).filter(([, t]) => t && t.n != null).sort((a, b) => b[1].j - a[1].j)[0] || [];
      if (!g) continue; const on = g.s === 'ride' && g.m ? Math.min(2, (Date.now() - (this._came[id + tab]?.t ?? Date.now())) / 1000) : 0;      // seconds since I heard where they were
      out.push({ peer: id, id, name: Names.show(g.n), av: riderOf(String(g.a), id),
        x: n(g.x + n(g.sx ?? 0, -600, 600) * on, 0, PIONEER_W), y: n(g.y + n(g.sy ?? 0, -600, 600) * on, 0, HERITAGE_H), sv: n(g.sv, 0, 99) | 0, dir: ['up', 'down', 'uside', 'dside'].includes(g.d) ? g.d : 'side', flip: !!g.f, mv: !!g.m, lv: n(g.l, 1, 999) | 0,
        place: [1, 2, 3, 4, 5, 6].includes(g.mp) ? g.mp : 0, boat: g.mp === 4 && g.bo === RAFT ? RAFT : g.mp === 3 || g.mp === 4 ? n(g.bo, 0, BOATS.length) | 0 : 0, cap: n(g.bc, 0, 1e15), seat: n(g.bk, 0, 3) | 0, rz: n(g.yu, 0, 600), rv: n(g.yv, 0, 4) | 0, wx: Number.isFinite(g.wx) ? n(g.wx, 0, Bank.WIDE) : Bank.SPOTS[1], scene: ['lake', 'court', 'garage', 'park', 'golf', 'sport'].includes(g.s) ? g.s : 'ride', q: court(g), dt: Darts.read(g), pl: Pool.read(g), bj: Blackjack.read(g), th: Poker.read(g), rl: Roulette.read(g), cr: Craps.read(g), pw: PaiGow.read(g), sp: Fields.read(g), st: String(g.st ?? 'idle'), cast: n(g.c, 0, 1), hold: !!g.h, bend: n(g.b, 0, 1), fx: n(g.fx, -1, 1), bait: n(g.bt, 0, 99) | 0, pole: n(g.p, 0, 99) | 0, reel: n(g.re, 0, 99) | 0,
        joined: n(g.j, 0, 1e15), fish: Object.hasOwn(FISH, g.fi) ? g.fi : null, lb: n(g.lb, 0, 99), at: n(g.fp, 0, 99) | 0, nc: n(g.nc, 0, 1e9), emote: n(g.em, 0, EMOTES.length) | 0, emotes: n(g.et, 0, 1e9), paint: n(g.pa, 0, PAINTS.length) | 0, look: (n(g.ha, 0, HATS.length) | 0) + 32 * (n(g.yw, 0, 2 ** 21 - 1) | 0), lamp: !!g.la, tx: n(g.tx, 0, Tricks.LEN), ty: n(g.ty, 0, 2000), tr: n(g.tr, -99, 99), ts: n(g.ts, 0, 4), tp: n(g.tp, 0, Tricks.TOP) | 0, golf: { i: n(g.oh, 0, 8) | 0, x: n(g.ox, 0, Golf.W), y: n(g.oy, 0, 2000), st: n(g.os, 0, 4) | 0, n: n(g.ot, -40, 80) | 0, d: n(g.od, 0, Golf.CLUBS.length - 1) | 0, bx: n(g.ob, 0, Golf.W), by: n(g.oe, 0, 2000), bh: n(g.og, 0, 400), p: n(g.op, 0, 1), mode: n(g.om, 0, 3) | 0, room: n(g.ow, 0, 1e15), no: n(g.oi, 0, 1e6) | 0, team: g.oj === 1, turn: n(g.on, 0, 20) | 0, got: n(g.ok, 0, 3) | 0, beat: n(g.ov, 0, 99) | 0, card: (c => c ? String(c).split('').map(Number) : [])(n(g.oc, 0, 999999999) | 0) }, door: n(g.gh, 0, 2 ** 32), team: { id: n(g.ga, 0, 1e9) | 0, st: n(g.gw, 0, 4) | 0, side: n(g.gs, -1, 1) | 0, mv: Fight.MOVES[n(g.gm, 0, 3) | 0] || '', ten: n(g.gt, 0, 100), dist: n(g.gd, 0, 99), ratio: n(g.gr, 0, 2.4), k: Object.keys(FISH)[n(g.gk, 0, 99) | 0] || 'bass', lb: n(g.gl, 0, 99), mate: n(g.gj, 0, 1e15), rest: n(g.gz, 0, 1) | 0, with: n(g.hj, 0, 1e15), lean: n(g.hl, -1, 1) | 0, pulls: n(g.hy, 0, 1e9) | 0, hold: n(g.hh, 0, 60), yank: n(g.hk, 0, 6) },      // team fishing, see teamOut in game.js
        cup: Cup.check(g.ct, g.ck, g.cs, this.now()), race: Race.check(g.rt, g.rc, g.rp, g.rf, this.now()) });
    }
    return out;
  }
};
