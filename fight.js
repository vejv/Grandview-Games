// The fight between a hooked fish and the player's gear. No drawing here, so it can be simulated and tuned on its own.
// The fish swims left or right and the player leans the same way. Out of step, tension climbs and the line can snap.
const Fight = {
  // gear: { hold: lb, react: s, yank: ft, hook: 0-1, calm: tension drop bonus }
  start(f, fish, gear, reach) {
    // over 1 means the fish is heavier than the gear is made for
    const ratio = Math.min(2.4, Math.max(.35, (fish.lb / gear.hold) ** .6));
    Object.assign(f, { gear, ratio, wild: fish.str, dist: 12 + reach * 32, ten: 25, side: 0, sideT: .9, fx: 0, late: 0, turns: 0, cool: 0, end: '' });
    f.full = f.dist;
  },
  inStep: (f, lean) => f.side === 0 || lean === f.side,
  yank(f, lean) {
    if (f.cool > 0 || f.end) return false;
    const ok = this.inStep(f, lean) || f.late < f.gear.react; f.cool = .24;
    f.ten += (ok ? 7 : 19) * f.ratio; f.dist -= f.gear.yank * (ok ? 1 : .35) / (.9 + .68 * f.ratio); return true;     // heavy fish come in slower
  },
  // lures are reeled in without a break instead of yanked, worth about two yanks a second
  reel(f, lean, dt) {
    if (f.end) return;
    const ok = this.inStep(f, lean) || f.late < f.gear.react, k = 2.1 * dt;
    f.ten += (ok ? 7 : 19) * f.ratio * k; f.dist -= f.gear.yank * k * (ok ? 1 : .35) / (.9 + .68 * f.ratio);
  },
  // returns 'turn' when the fish changes direction; f.end is set when it's over: land, snap, line or hook
  step(f, lean, dt, rnd = Math.random) {
    let ev = ''; f.cool -= dt; f.sideT -= dt;
    if (f.sideT <= 0) {
      const was = f.side; f.side = was && rnd() < .3 ? 0 : was ? -was : rnd() < .5 ? -1 : 1;
      f.sideT = f.side ? (1.5 + rnd() * 1.5) / (.75 + .25 * f.wild) : .7 + rnd() * .5; f.late = 0;
      if (f.side) {
        ev = 'turn'; f.turns++;
        // every turn is a chance to throw the hook, and big fish on light gear do it best
        if (f.turns > 1 && rnd() < Math.min(.22, Math.max(.006, .1 * (f.ratio - .65))) * (1 - f.gear.hook)) f.end = 'hook';
      }
    }
    f.fx += (f.side - f.fx) * Math.min(1, dt * 1.6);
    if (this.inStep(f, lean)) { f.late = 0; f.ten -= (f.side ? 30 : 22) * (1 + f.gear.calm) * dt; f.dist += .5 * f.ratio * dt }
    else {
      f.late += dt * (lean === -f.side ? 1.6 : 1);           // pulling the wrong way uses up the time sooner
      if (f.late > f.gear.react) { f.ten += (lean ? 78 : 48) * f.ratio * dt; f.dist += 5 * f.ratio * dt }
    }
    f.ten = Math.max(0, f.ten);
    if (f.ten >= 100) f.end = 'snap'; else if (f.dist <= 0) f.end = 'land'; else if (f.dist > f.full + 16) f.end = 'line';
    return ev;
  }
};
if (typeof module !== 'undefined') module.exports = Fight;
