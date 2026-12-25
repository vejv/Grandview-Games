// The fight between a hooked fish and the player's gear. No drawing here, so it can be simulated and tuned on its own.
// The fish swims left or right and the player leans the same way. Out of step, tension climbs and the line can snap.
// Each kind also has its own moves (way, set under WAYS in catalog.js):
// jump: it leaps, and pulling then can tear the hook out, so let go. dash: it tears off to one side with the line, so follow it and don't pull.
// dive: it heads for the bottom and takes line until it's pulled back up. After a jump or a dash it's worn out for a moment, and every pull counts for more
const Fight = {
  MOVES: ['', 'jump', 'dash', 'dive'], LAST: { jump: 1.15, dash: 1.5, dive: 1.9 }, GRACE: .5,      // how long each one goes on, and the time to answer it
  // seconds a fight should take someone who's any good, by weight. The two legends have three rounds
  goal: (lb, myth) => myth ? 46 : 4 + 3.7 * lb ** .5,
  BIG: 15,                                               // from here on it's a big one: it runs when it's hooked, and once more at the bank
  // gear: { hold: lb, react: s, yank: ft, hook: 0-1, calm: tension drop bonus }
  start(f, fish, gear, reach) {
    // over 1 means the fish is heavier than the gear is made for
    const ratio = Math.min(2.4, Math.max(.35, (fish.lb / gear.hold) ** .6));
    Object.assign(f, { gear, ratio, wild: fish.str, dist: 12 + reach * 32, ten: 25, side: 0, sideT: .9, fx: 0, late: 0, turns: 0, cool: 0, two: 0, end: '' });
    f.full = f.dist;
    // pace: feet a second it should come in. heavy: how much less each pull brings in, so that a big fish takes as long as a big fish should. Better gear still makes it quicker
    const goal = this.goal(fish.lb, fish.myth) * (fish.way === 'bore' ? 1.2 : 1), pull = 1.75 * gear.yank / (.9 + .68 * ratio);
    Object.assign(f, { way: fish.way || '', myth: !!fish.myth, big: goal >= this.BIG, heavy: Math.max(1, .82 * goal * pull / f.dist * (.8 + .2 * ratio)), pace: Math.min(2, f.dist / goal), mv: '', mvT: 0, mvA: 0, next: goal >= this.BIG ? .8 : 2 + Math.random() * 1.2, spent: 0, round: 1, burst: 0, slip: 0 });
  },
  // which move comes next. The legends dash in the first round, jump in the second and dive in the third
  pick(f, rnd) { if (f.myth) return rnd() < .6 ? ['dash', 'jump', 'dive'][f.round - 1] : this.MOVES[1 + Math.floor(rnd() * 3)]; const l = { jump: ['jump'], dash: ['dash'], dive: ['dive'], leap: ['jump', 'dash'], bore: ['dive'] }[f.way]; return l ? l[Math.floor(rnd() * l.length)] : f.big ? 'dash' : '' },
  move(f, mv, rnd) { f.mv = mv; f.mvT = this.LAST[mv]; f.mvA = 0; f.late = 0; f.side = mv === 'dash' ? f.side ? -f.side : rnd() < .5 ? -1 : 1 : 0; f.sideT = f.mvT + (mv === 'dash' ? 0 : .7) },
  // one pull, worth n yanks. Returns how much of it counts
  tug(f, lean, n) {
    const ok = this.inStep(f, lean) || f.late < f.gear.react, late = f.mvA > this.GRACE;
    if (f.mv === 'jump' && late) { f.ten += 26 * n; f.slip += .1 * n * (1 - f.gear.hook); return 0 }
    f.ten += (f.mv === 'dash' && late ? 12 : ok ? 7 : 19) * f.ratio * n * (f.mv === 'dive' ? .7 : 1);
    return (ok ? 1 : .35) * (f.mv === 'dash' ? .4 : f.mv === 'dive' ? 1.1 : f.spent > 0 ? 1.7 : 1) / f.heavy;
  },
  // a friend takes hold of the line too. hold: what their gear is made for, which adds to mine. 0 when they let go
  // It feels the extra pull and takes off, so it's a longer fight, but one with far better odds
  join(f, lb, hold) { f.ratio = Math.min(2.4, Math.max(.35, (lb / (f.gear.hold + 1.1 * hold)) ** .6)); if (hold && !f.two) { const q = 8 * Math.min(1, hold / f.gear.hold); f.dist += q; f.full += q } f.two = hold ? 1 + .4 * Math.min(1, hold / f.gear.hold) : 0 },
  // the friend yanks. Out of step it only adds strain
  pull(f, lean, yank) {
    if (f.end) return; const ok = f.mv !== 'jump' && (this.inStep(f, lean) || f.late < f.gear.react);
    f.ten += (ok ? 2 : f.mv === 'jump' ? 5 : 13) * f.ratio; f.dist -= yank * (ok ? 1 : f.mv === 'jump' ? 0 : .3) / f.heavy / (.9 + .68 * f.ratio) / (f.two || 1);
  },
  // big enough to call a friend over: a real giant, or too much for this gear
  giant: (lb, hold) => lb >= 9 || lb >= 2 && lb > hold,
  inStep: (f, lean) => f.side === 0 || lean === f.side,
  yank(f, lean) {
    if (f.cool > 0 || f.end) return false;
    f.cool = .24; f.dist -= f.gear.yank * this.tug(f, lean, 1) / (.9 + .68 * f.ratio) / (f.two || 1); return true;     // heavy fish come in slower
  },
  // lures are reeled in without a break instead of yanked, worth about two yanks a second
  reel(f, lean, dt) {
    if (f.end) return;
    const k = 2.1 * dt; f.dist -= f.gear.yank * k * this.tug(f, lean, k) / (.9 + .68 * f.ratio) / (f.two || 1);
  },
  // returns 'turn' when the fish changes direction, the name of a move as it starts, 'round' when a legend's next round begins, or 'burst' for the last run at the bank
  // f.end is set when it's over: land, snap, line or hook
  step(f, lean, dt, rnd = Math.random) {
    let ev = ''; f.cool -= dt; f.sideT -= dt; f.spent = Math.max(0, f.spent - dt);
    if (f.slip && rnd() < f.slip) f.end = 'tore'; f.slip = 0;
    if (f.mv) {
      f.mvA += dt; f.mvT -= dt; if (f.mv === 'dash') f.dist = Math.min(f.full + 6, f.dist + 1.7 * f.pace * dt); else if (f.mv === 'dive') f.dist = Math.min(f.full + 6, f.dist + 1.1 * f.pace * dt);
      if (f.mvT <= 0) { if (f.mv !== 'dive') f.spent = 1.6; f.mv = ''; f.next = (f.myth ? 2.4 : 3.2) + rnd() * 2.4 }
    } else if (f.big && !f.burst && f.dist < 5) { f.burst = 1; f.dist += Math.min(8, f.full * .22); this.move(f, 'dash', rnd); ev = 'burst' }
    else if (f.myth && f.round < 3 && f.dist < f.full * (1 - f.round / 3)) { f.round++; this.move(f, ['', 'jump', 'dive'][f.round - 1], rnd); ev = 'round' }
    else if ((f.next -= dt) <= 0) { const m = this.pick(f, rnd); if (m) { this.move(f, m, rnd); ev = m } else f.next = 1e9 }
    if (f.sideT <= 0 && !f.mv) {
      const was = f.side; f.side = was && rnd() < .3 ? 0 : was ? -was : rnd() < .5 ? -1 : 1;
      f.sideT = (f.way === 'bore' && f.side ? 1.5 : 1) * (f.side ? (1.5 + rnd() * 1.5) / (.75 + .25 * f.wild) : .7 + rnd() * .5); f.late = 0;
      if (f.side) {
        ev = 'turn'; f.turns++;
        // every turn is a chance to throw the hook, and big fish on light gear do it best
        if (f.turns > 1 && rnd() < Math.min(.22, Math.max(.006, .1 * (f.ratio - .65))) * (1 - f.gear.hook) / Math.max(1, f.heavy * .9)) f.end = 'hook';
      }
    }
    f.fx += (f.side - f.fx) * Math.min(1, dt * 1.6);
    if (this.inStep(f, lean)) { f.late = 0; f.ten -= (f.side ? 30 : 22) * (1 + f.gear.calm) * dt; f.dist += .5 * f.ratio / f.heavy * dt }
    else {
      f.late += dt * (lean === -f.side ? 1.6 : 1);           // pulling the wrong way uses up the time sooner
      if (f.late > f.gear.react) { f.ten += (lean ? 78 : 48) * f.ratio * dt; f.dist += 5 * f.ratio / f.heavy ** .5 * dt }
    }
    f.ten = Math.max(0, f.ten);
    if (f.ten >= 100) f.end = 'snap'; else if (f.dist <= 0) f.end = 'land'; else if (f.dist > f.full + 16) f.end = 'line';
    return ev;
  }
};
if (typeof module !== 'undefined') module.exports = Fight;
