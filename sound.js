// Everything you hear: a tune for each place, played note by note as the game runs, the sounds of water, reels and crowds, and the mute button's memory. No sound files.
// game.js says where the player is (Sound.at) about eight times a second, and calls Sound.tone and Sound.fx when things happen
const Sound = (() => {
// ---------- the tunes ----------
// key: the note that 1 stands for, as a MIDI number. scale: steps above it. bars of eight eighth notes. chords: the note each bar is built on, 1 to 7
// tune: 1 to 7 are notes of the scale, ' an octave up, , an octave down, - holds the note, . is quiet. lead, bass and drum pick from the lists below. swing: how late the off beats come
const MAJOR = [0, 2, 4, 5, 7, 9, 11], MINOR = [0, 2, 3, 5, 7, 8, 10], MIXO = [0, 2, 4, 5, 7, 9, 10];
const TUNES = {
  town: { n: 'Grandview', key: 72, scale: MAJOR, bpm: 112, lead: 'pulse', bass: 'walk', drum: 'pop', arp: 1, chords: '1645 1645 4536 2511',
    tune: "3-5-1'-5- 6-5-3--- 4-6-1'-6- 5-4-2---  3-5-1'-2'- 3'-2'-1'-6- 4-6-1'-6- 5-6-7---  1'-6-4-6- 2'-7-5--- 7-5-3-5- 1'-6---3-  4-6-2'-1'- 7-6-5-4- 3-5-1'--- 1'---...." },
  lake: { n: 'Gone Fishing', key: 74, scale: MAJOR, bpm: 80, lead: 'soft', bass: 'long', drum: 'brush', arp: 2, chords: '1645 1345 2536 2511',
    tune: "5---1'--- 6---3--- 4-5-6--- 5---2---  3-5-1'--- 7---5--- 6-4-1--- 2-------  4---6--- 5-4-2--- 5---7--- 1'---6---  6-5-4-2- 7,---2--- 1------- ........" },
  pond: { n: 'Nana\'s Lullaby', key: 77, scale: MAJOR, bpm: 72, lead: 'bell', bass: 'long', drum: '', arp: 2, chords: '1415 6425 1436 4511',
    tune: "5---3--- 6---4--- 5--43--- 2-------  3---6--- 1'---6--- 4--56--- 5-------  1'---5--- 6-5-4--- 5---3--- 6,---1---  4---6--- 5---7--- 1'------- ........" },
  cove: { n: 'Keegan\'s Cove', key: 74, scale: MINOR, bpm: 92, lead: 'pulse', bass: 'roll', drum: 'brush', arp: 1, chords: '1767 1465 6711 6751',
    tune: "1-3-5--- 4-2-7,--- 6,-1-3--- 2---4---  5-3-1-3- 4-6-1'--- 1'-6-3--- 2---5,---  1'-7-6--- 7-4-2--- 5-4-3-1- 3---5---  6---1'--- 7---2'--- 7-5-2--- 1-------" },
  autumn: { n: 'Autumn Lake', key: 67, scale: MAJOR, bpm: 88, lead: 'reed', bass: 'long', drum: 'brush', arp: 1, chords: '1564 1544 6415 6541',
    tune: "1-2-3-5- 5---2--- 3-2-1-6,- 1---4---  3-5-1'-5- 7---5--- 6-5-4-6- 4-------  1'-7-6-3- 4-6-1'--- 5-3-1-3- 2---5---  6---3--- 5-4-2--- 4-3-1-6,- 1-------" },
  heritage: { n: 'Heritage Lake', key: 70, scale: MAJOR, bpm: 84, lead: 'soft', bass: 'roll', drum: 'brush', arp: 2, chords: '1465 1425 6415 4511',
    tune: "5-3-5-1'- 6---4--- 3-1-3-6- 5-------  5-3-5-1'- 6-4-2--- 4-6-5-2- 5-------  1'---6-5- 6-4-1--- 3-5-1'-5- 2---7,---  4-6-1'-6- 5---2--- 3-2-1--- 1-------" },
  pioneer: { n: 'Pioneer Park', key: 72, scale: MAJOR, bpm: 108, lead: 'reed', bass: 'walk', drum: 'pop', arp: 2, chords: '1415 1625 4163 2511',
    tune: "5-1'-5-3- 6-4-6--- 5-3-1-3- 2---5,---  3-5-1'-5- 6---1'--- 2'-1'-6-4- 5-------  6-1'-6-4- 5-3-5--- 6-7-1'-6- 7-5-3---  4-6-2'-1'- 7-6-5-4- 3-5-1'--- 1'---...." },
  sport: { n: 'Game Day', key: 67, scale: MIXO, bpm: 126, lead: 'pulse', bass: 'drive', drum: 'pop', arp: 1, chords: '1147 1147 4417 4577',
    tune: "1-3-5-5- 6-5-3--- 1'-7-5-3- 4---2---  1-3-5-5- 1'-5-6--- 5-3-1-3- 2-------  4-6-1'-6- 4-6-1'--- 1'-5-3-5- 7---4---  6-1'-6-4- 5-7-2'--- 4'-2'-7-5- 2'---...." },
  court: { n: 'Half Court', key: 64, scale: MINOR, bpm: 96, lead: 'pulse', bass: 'funk', drum: 'hop', arp: 0, chords: '1167 1167 6711 6751',
    tune: "1..3.4.5 5..4.3.1 3..3.5.6 7..5.4.2  1'..7.5.4 5..3.4.5 6..1'.6.3 4.2.7,---  1'..6.3.6 7..4.2.4 5.5.3.1. 3-1-....  1'..6.3.6 2'..7.4.7 5.7.2'.7. 1'---...." },
  garage: { n: 'Tune-Up', key: 70, scale: MAJOR, bpm: 94, lead: 'soft', bass: 'walk', drum: 'lofi', arp: 1, swing: .3, chords: '1625 1625 3625 4511',
    tune: "3..2.1.5, 1...3... 4..3.2.6, 2---7,---  3..5.6.5 3---1--- 6..5.4.2 5---4---  7..5.3.5 6..5.3.1 4..6.1'.6 5---2---  6..4.1.4 5..7.2'.7 1'--.5-3- 1-------" },
  cocos: { n: 'Crush Hour', key: 67, scale: MAJOR, bpm: 104, lead: 'bell', bass: 'roll', drum: 'lofi', arp: 1, swing: .15, chords: '1145 1125 4415 4511',
    tune: "5-3-5-1'- 6-5-3--- 4-6-1'-6- 5---2---  5-3-5-1'- 3'-2'-1'--- 6-4-2-4- 5-------  6-1'-2'-1'- 6---4--- 5-1'-3'-1'- 5---2---  4-6-1'-6- 7-5-2--- 3-5-1'--- 1'---...." },
  park: { n: 'Big Air', key: 69, scale: MIXO, bpm: 144, lead: 'pulse', bass: 'drive', drum: 'rock', arp: 0, chords: '1147 1147 6417 4477',
    tune: "1'-5-3-5- 1'-1'-2'-3'- 4'-3'-1'-6- 7-2'-4'---  3'-1'-5-1'- 3'-4'-5'--- 4'-3'-2'-1'- 2'---7---  1'-6-3-6- 1'-6-4-6- 5-1'-3'-1'- 2'---7---  6-1'-4'-1'- 6-4-6-1'- 2'-7-4-7- 2'-4'-7'---" },
  golf: { n: 'Nine Holes', key: 72, scale: MAJOR, bpm: 98, lead: 'soft', bass: 'walk', drum: 'brush', arp: 1, swing: .2, chords: '1625 1645 4516 2511',
    tune: "3-5-1'-7- 6-5-3--- 4-6-5-4- 2---5,---  1-3-5-6- 5---3--- 6-1'-6-4- 5-------  6-1'-2'-1'- 7-5-6--- 5-3-1-3- 6---5---  4-6-1'-6- 5-4-2--- 3-2-1--- 1-------" }
};
// kick, snare and hat, sixteen to a bar
const DRUMS = { pop: ['x.....x.x.......', '....x.......x...', 'x.x.x.x.x.x.x.x.'], brush: ['x.........x.....', '', '....x..x....x...'], hop: ['x..x....x.x.....', '....x.......x...', 'x.xxx.x.x.xxx.x.'], lofi: ['x.....x...x.....', '....x.......x..x', 'x...x...x...x...'], rock: ['x...x.x.x...x.x.', '....x.......x...', 'x.x.x.x.x.x.x.x.'], '': ['', '', ''] };
// where the bass plays, sixteen to a bar: 1 the chord's own note, 5 the fifth above, 8 the octave
const BASS = { walk: '1...5...8...5...', long: '1.......5.......', roll: '1.....5.8.....5.', funk: '1..1....1.8...5.', drive: '1.1.1.1.1.1.8.5.' };
// a tune as a list of bars, each a list of [when, note, how long] in sixteenths, checked as it's read
function read(t) {
  if (t.bars) return t.bars; const note = (d, o) => t.key + t.scale[(d - 1) % 7] + 12 * (o + Math.floor((d - 1) / 7));
  return t.bars = t.tune.trim().split(/\s+/).map((bar, b) => { const c = +t.chords.replace(/ /g, '')[b], out = []; let at = 0; for (const [q] of bar.matchAll(/[1-7][',]?|[-.]/g)) { if (q === '-') { if (out.length) out.at(-1)[2] += 2 } else if (q !== '.') out.push([at, note(+q[0], q[1] === "'" ? 1 : q[1] === ',' ? -1 : 0), 2]); at += 2 } return { lead: out, len: at, chord: [0, 2, 4].map(k => note(c + k, -1)), root: note(c, -3) } });
}
const hz = m => 440 * 2 ** ((m - 69) / 12);

// ---------- the instruments ----------
let on = { m: true, f: true, last: null }; try { const s = JSON.parse(localStorage.getItem('gg-sound')); if (s && typeof s.m === 'boolean' && typeof s.f === 'boolean') on = { m: s.m, f: s.f, last: s.last && { m: !!s.last.m, f: !!s.last.f } } } catch {}
// everything one speaker needs. Tests build one that writes to memory instead
function rig(c) {
  const gain = (v, to) => { const a = c.createGain(); a.gain.value = v; a.connect(to); return a }, end = c.createDynamicsCompressor(); end.threshold.value = -14; end.ratio.value = 5; end.connect(c.destination);
  const soft = c.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 4200; soft.connect(end); const r = { c, end, music: gain(.62, soft), fx: gain(1, end) }; r.big = gain(2.8, r.fx);
  const n = c.sampleRate * 2, buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; r.noise = buf;
  const wave = f => { const re = new Float32Array(20), im = new Float32Array(20); for (let i = 1; i < 20; i++) im[i] = f(i); return c.createPeriodicWave(re, im) };
  r.waves = { pulse: wave(i => Math.sin(i * Math.PI * .25) / i), reed: wave(i => i % 2 ? 1 / i ** 1.4 : .3 / i), soft: wave(i => [0, 1, .28, .12, .05][i] || 0), bell: wave(i => [0, 1, 0, 0, .35, 0, 0, .1][i] || 0) }; return r;
}
function play(r, out, wave, f, t, d, v, o = {}) {
  const s = r.c.createOscillator(), a = r.c.createGain(); if (r.waves[wave]) s.setPeriodicWave(r.waves[wave]); else s.type = wave; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + d);
  a.gain.setValueAtTime(.0001, t); a.gain.linearRampToValueAtTime(v, t + (o.in || .008)); if (o.hold) a.gain.setValueAtTime(v * .8, t + Math.max(.02, d * .6)); a.gain.exponentialRampToValueAtTime(.0005, t + d); s.connect(a).connect(out); s.start(t); s.stop(t + d + .02);
}
// a burst of noise. f: where it sounds, to: where it slides, q: how narrow
function hiss(r, out, t, d, v, { type = 'bandpass', f = 1000, to, q = 1, rise = .004 } = {}) {
  const s = r.c.createBufferSource(), b = r.c.createBiquadFilter(), a = r.c.createGain(); s.buffer = r.noise; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d);
  a.gain.setValueAtTime(.0001, t); a.gain.linearRampToValueAtTime(v, t + rise); a.gain.exponentialRampToValueAtTime(.0005, t + d); s.connect(b).connect(a).connect(out); s.start(t, Math.random() * 1.8); s.stop(t + d + .02);
}
// one sixteenth of a tune. hot: a fish is fighting or a race is on. night: quieter, without drums
const VOL = { pulse: .034, reed: .04, soft: .075, bell: .07 };
function sixteenth(r, out, t, i, when, { hot, night } = {}) {
  const bars = read(t), len = 60 / t.bpm / 4, b = Math.floor(i / 16) % bars.length, k = i % 16, bar = bars[b], at = when + (t.swing && k % 4 === 2 ? len * 2 * t.swing : 0), pass = Math.floor(i / 16 / bars.length) % 2;
  for (const [w, n, d] of bar.lead) if (w === k) play(r, out, pass && t.lead === 'pulse' && !night ? 'reed' : t.lead, hz(n), at, Math.max(.12, d * len * .96), VOL[t.lead] * (night ? .75 : 1), { hold: 1, in: t.lead === 'bell' ? .004 : .014 });
  const br = BASS[t.bass][k]; if (br !== '.') play(r, out, 'triangle', hz(bar.root + (br === '5' ? 7 : br === '8' ? 12 : 0) + 12), at, len * (t.bass === 'long' ? 7 : 2.2), .085, { hold: 1 });
  if (t.arp && k % (2 * t.arp) === 0) play(r, out, 'soft', hz(bar.chord[[0, 1, 2, 1][k / (2 * t.arp) % 4]]), at, len * 2.4 * t.arp, .02);
  if (!t.arp && (k === 4 || k === 12)) for (const n of bar.chord) play(r, out, 'pulse', hz(n), at, .11, .011);
  if (night) return; const [kick, snare, hat] = DRUMS[hot && t.drum !== 'rock' ? 'pop' : t.drum];
  if (kick[k] === 'x') play(r, out, 'sine', 130, at, .13, .13, { to: 42, in: .002 }); if (snare[k] === 'x') hiss(r, out, at, .12, .045, { f: 1900, q: .7 }); if (hat[k] === 'x' || hot && k % 2 === 0) hiss(r, out, at, .035, .014, { type: 'highpass', f: 7000 });
}

// ---------- playing ----------
let R = null, now = null, bus = null, next = 0, step = 0, mood = {}, beds = {}, wait = { bird: 0, bug: 0 };
const ready = () => R && R.c.state === 'running';
// browsers only let sound start from a tap or a key
function wake() { try { R ||= rig(new (window.AudioContext || window.webkitAudioContext)()); if (R.c.state !== 'running' && !document.hidden) R.c.resume()?.catch?.(() => {}); level() } catch {} }
function level() { if (R) { const t = R.c.currentTime; R.music.gain.setTargetAtTime(on.m ? .62 : 0, t, .05); R.fx.gain.setTargetAtTime(on.f ? 1 : 0, t, .03) } }
function keep() { try { localStorage.setItem('gg-sound', JSON.stringify(on)) } catch {} wake(); Sound.onChange?.() }
const set = (k, v) => { on[k] = v; on.last = null; keep() }, quiet = () => !on.m && !on.f;
function mute() { if (quiet()) Object.assign(on, on.last && (on.last.m || on.last.f) ? on.last : { m: true, f: true }, { last: null }); else on = { m: false, f: false, last: { m: on.m, f: on.f } }; keep() }
// a sound that goes on for as long as something is there, like rain: v is how loud
function bed(k, v, make) { if (!beds[k]) { if (v <= 0) return; const s = R.c.createBufferSource(), a = R.c.createGain(); s.buffer = R.noise; s.loop = true; a.gain.value = 0; make(s, a); a.connect(R.big); s.start(); beds[k] = a } beds[k].gain.setTargetAtTime(v, R.c.currentTime, .35) }
const through = (type, f, q = .7) => (s, a) => { const b = R.c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; s.connect(b).connect(a) };
// where the player is. place: which tune. The rest is what else can be heard: water, rain and crowd from 0 to 1, birds and bugs yes or no
function at(m) {
  mood = m; if (!ready()) return; const t = R.c.currentTime;
  if (now !== m.place) { if (bus) { const b = bus; b.gain.setTargetAtTime(0, t, .18); setTimeout(() => b.disconnect(), 1500) } now = m.place; bus = null; if (TUNES[now]) { bus = R.c.createGain(); bus.connect(R.music); next = t + .5; step = 0 } }
  if (bus) { if (next < t) next = t + .06; const T = TUNES[now], len = 60 / T.bpm / 4; while (next < t + .45) { if (on.m) sixteenth(R, bus, T, step, next, m); step++; next += len } }
  const sway = .7 + .3 * Math.sin(t * .9) * Math.sin(t * .37); bed('water', (m.water || 0) * .02 * sway, through('lowpass', 520)); bed('rain', (m.rain || 0) * .022, through('highpass', 2400)); bed('crowd', (m.crowd || 0) * .03 * (.75 + .25 * Math.sin(t * 1.7) * Math.sin(t * .53)), through('bandpass', 560, .8));
  if (!on.f) return;
  if (m.birds && t > wait.bird) { wait.bird = t + 4 + Math.random() * 8; const f = 2300 + Math.random() * 1500, n = 2 + Math.random() * 4 | 0; for (let i = 0; i < n; i++) play(R, R.fx, 'sine', f * (1 + i % 2 * .18), t + .1 + i * .13, .09, .012, { to: f * (i % 2 ? 1 : 1.3) }) }
  if (m.bugs && t > wait.bug) { wait.bug = t + .9 + Math.random() * .7; const f = 4100 + Math.random() * 350; for (let i = 0; i < 3; i++) play(R, R.fx, 'sine', f, t + .05 + i * .055, .04, .008) }
}
function tone(f, d = .1, v = .08, type = 'square', after = 0, to) { if (!on.f) return; try { wake(); play(R, R.fx, type, f, R.c.currentTime + after, d, v, { to, in: .001 }) } catch {} }
// the sounds that take more than one note. k: how big
const FX = {
  splash: (r, t, k) => { hiss(r, r.big, t, .28 + .2 * k, .13 * Math.min(1.5, k), { f: 1500, to: 380, q: .6 }); hiss(r, r.big, t + .05, .2 + .25 * k, .05 * k, { type: 'highpass', f: 3000 }); for (let i = 0; i < 2 + k * 2; i++) { const f = 320 + Math.random() * 500; play(r, r.big, 'sine', f, t + .12 + Math.random() * .3, .07, .035, { to: f * 1.9 }) } },
  plop: (r, t) => { play(r, r.big, 'sine', 260, t, .09, .09, { to: 620 }); hiss(r, r.big, t, .1, .03, { f: 1200 }) },
  click: (r, t, k) => { hiss(r, r.big, t, .018, .1, { f: 2600 + 900 * k, q: 3 }); play(r, r.big, 'square', 1500 + 500 * k, t, .012, .012) },
  whip: (r, t) => { hiss(r, r.big, t, .3, .07, { f: 700, to: 3400, q: 1.6, rise: .1 }); for (let i = 0; i < 9; i++) FX.click(r, t + .18 + i * (.035 + i * .006), .5) },
  swish: (r, t) => hiss(r, r.big, t, .26, .1, { f: 5200, to: 2600, q: .8, rise: .03 }),
  // people: a roar of noise shaped like voices, with some clapping
  cheer: (r, t, k) => { const d = .9 + k; hiss(r, r.big, t, d, .1 * k, { f: 750, to: 1000, q: .9, rise: .16 }); hiss(r, r.big, t + .05, d, .05 * k, { f: 2300, q: 1.2, rise: .22 }); for (let i = 0; i < 7; i++) { const f = 210 + Math.random() * 260; play(r, r.big, 'reed', f, t + Math.random() * .15, d * (.5 + Math.random() * .4), .009 * k, { to: f * 1.12, in: .12 }) } for (let i = 0; i < 26 * k; i++) hiss(r, r.big, t + .2 + Math.random() * d, .02, .035, { f: 1100 + Math.random() * 900, q: 1.5 }) },
  ooh: (r, t) => { for (let i = 0; i < 8; i++) { const f = 230 + Math.random() * 150; play(r, r.big, 'soft', f, t + Math.random() * .08, .75, .013, { to: f * .78, in: .12 }) } hiss(r, r.big, t, .7, .035, { f: 480, q: 1.4, rise: .12 }) }
};
function fx(k, size = 1) { if (!on.f) return; try { wake(); FX[k](R, R.c.currentTime, size) } catch {} }
for (const e of ['pointerdown', 'pointerup', 'keydown']) addEventListener(e, () => { if (!ready() && !quiet()) wake() }, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => { if (!R) return; if (document.hidden) R.c.suspend()?.catch?.(() => {}); else R.c.resume()?.catch?.(() => {}) });
return { TUNES, FX, read, rig, sixteenth, tone, fx, at, set, mute, quiet, on: k => on[k], state: () => ({ ctx: R?.c.state, now, mood, step }) };
})();
