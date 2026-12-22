// Fishing with a lure: real fish swim in the lake, and the player reels the lure past them.
// No drawing here, so it can be simulated and tuned on its own.
// Places are d (0 at the dock, 1 at the far bank) and x (-1 left to 1 right).
const Lure = {
  // pick() gives a fish: { k, lb, size, deep }
  add(pick, rnd = Math.random) {
    const f = pick(), v = (.06 + rnd() * .1) * (rnd() < .5 ? -1 : 1);
    return { ...f, d: Math.min(.97, Math.max(.12, f.deep + (rnd() - .5) * .5)), x: rnd() * 2 - 1, v, age: 0, want: 0, on: false, shy: 0 };
  },
  swim(school, dt) {
    for (const f of school) { f.age += dt; f.shy = Math.max(0, f.shy - dt); if (!f.on) { f.x += f.v * dt; const q = f.x - (f.home ?? 0); if (Math.abs(q) > (f.home == null ? 1 : .22)) f.v = -Math.sign(q) * Math.abs(f.v) } }     // home: it stays by a log, weeds or a tree
  },
  cast(l, d) { Object.assign(l, { ld: d, lx: 0, still: 0, was: 0, twitch: 0, chase: null }) },
  // yank: the reel's power. spd: how tempting the lure is. returns 'follow', 'lost', 'strike' or 'in' when something happens
  step(l, school, { reel, lean, yank, spd }, dt) {
    let ev = '';
    l.twitch -= dt; l.still = reel ? 0 : l.still + dt;
    if (reel) l.ld -= (.016 * yank + .04) * dt;
    l.lx = Math.min(1, Math.max(-1, l.lx + lean * (reel ? .85 : .3) * dt));
    const jig = lean && lean !== l.was && l.twitch <= 0; l.was = lean; if (jig) l.twitch = .4;
    const near = f => Math.hypot((f.x - l.lx) * .8, (f.d - l.ld) * 1.7), c = l.chase;
    if (!c && reel) {                                      // only a moving lure gets noticed
      const f = school.filter(f => !f.shy && f.age > .4 && near(f) < .1 + .09 * spd).sort((a, b) => near(a) - near(b))[0];
      if (f) { l.chase = f; f.on = true; f.want = .1 + Math.max(0, .3 - l.ld) * 3; ev = 'follow' }
    } else if (c) {
      const tx = l.lx, td = l.ld + .06, k = Math.min(1, dt * 2.6); c.v = Math.abs(c.v) * (tx < c.x ? -1 : 1); c.x += (tx - c.x) * k; c.d += (td - c.d) * k;
      c.want += (reel ? .13 * spd : l.still < .5 ? .1 : -.7) * dt + (jig ? .17 : 0);     // a wiggle or a short pause tempts it, a dead lure doesn't
      if (c.want >= 1 && near(c) < .22) ev = 'strike'; else if (c.want < 0) { this.scare(l); ev = 'lost' }
    }
    if (l.ld <= .05 && ev !== 'strike') { ev = 'in'; }
    return ev;
  },
  scare(l) { const c = l.chase; if (c) { c.on = false; c.shy = 5; c.want = 0; c.d = Math.min(.97, c.d + .12) } l.chase = null }
};
if (typeof module !== 'undefined') module.exports = Lure;
