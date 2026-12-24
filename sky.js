// Time of day and weather, the same for everyone because it comes from the shared clock. No drawing here.
// A day in the game takes 30 minutes. The weather changes every 10
const Sky = (() => {
const DAY = 1800e3, SPELL = 600e3, FADE = 25e3;
const PARTS = [['dawn', .1, 'Dawn'], ['day', .6, 'Day'], ['dusk', .73, 'Dusk'], ['night', 1, 'Night']];      // each lasts until this much of the day has passed
const SUN = ['bluegill', 'greensun', 'redear', 'pumpkin', 'hybrid', 'warmouth'], CATS = ['catfish', 'yellowbull', 'brownbull'], CRAP = ['crappie', 'whitecrap'];
// who bites more, or less, than usual. The numbers multiply how likely each kind is
const LIKES = { dawn: [[['bass', 'smallmouth', 'walleye', 'pike'], 1.6]], day: [[SUN, 1.25], [['perch', 'carp'], 1.25], [['walleye'], .7], [CATS, .8]], dusk: [[['bass', 'smallmouth', 'whitebass', ...CRAP], 1.7], [['walleye'], 1.4]],
  night: [[CATS, 2.2], [CRAP, 1.5], [['walleye'], 1.5], [SUN, .5], [['pike', 'perch', 'smallmouth', 'whitebass'], .6]], clear: [], rain: [[['bass', 'carp', 'drum', ...CATS], 1.6], [SUN, .7]], fog: [[['pike', 'walleye', 'perch', ...CRAP], 1.4]] };
const SAY = { dawn: 'bass, walleye and pike', day: 'sunfish, perch and carp', dusk: 'bass and crappie', night: 'catfish, crappie and the night fish', rain: 'bass, carp and catfish', fog: 'pike, walleye and crappie' };
const hash = n => { n = Math.imul(n ^ n >>> 15, 2246822507); n = Math.imul(n ^ n >>> 13, 3266489909); return ((n ^ n >>> 16) >>> 0) / 4294967296 };
const kind = i => { const r = hash(i + 7717); return r < .6 ? 'clear' : r < .86 ? 'rain' : 'fog' }, ramp = (v, a, b) => Math.min(1, Math.max(0, (v - a) / (b - a)));
function at(now) {
  const t = now % DAY / DAY, i = Math.floor(now / SPELL), into = now % SPELL, wx = kind(i), was = kind(i - 1), k = Math.min(1, into / FADE), p = PARTS.find(p => t < p[1]);
  return { t, part: p[0], name: p[2], left: Math.ceil((p[1] - t) * DAY / 60e3), next: PARTS[(PARTS.indexOf(p) + 1) % 4][2].toLowerCase(), wx, dark: Math.min(ramp(t, .66, .78), 1 - ramp(t, .97, 1)) + (t < .05 ? 1 - ramp(t, -.03, .05) : 0) * .5, warm: Math.max(Math.min(ramp(t, .58, .66), 1 - ramp(t, .7, .78)), 1 - Math.abs(t - .05) / .05), rain: (wx === 'rain' ? k : 0) + (was === 'rain' ? 1 - k : 0), fog: (wx === 'fog' ? k : 0) + (was === 'fog' ? 1 - k : 0) };
}
const bites = (k, s) => [...LIKES[s.part], ...LIKES[s.wx]].reduce((a, [l, n]) => l.includes(k) ? a * n : a, 1);
const best = k => Object.keys(LIKES).filter(w => LIKES[w].some(([l, n]) => n > 1 && l.includes(k)));
const say = s => `${s.name}${s.wx === 'rain' ? ', and it\'s raining' : s.wx === 'fog' ? ', with fog' : ''}. ${(t => t[0].toUpperCase() + t.slice(1))(SAY[s.part])} bite more${s.wx === 'clear' ? '' : `, and ${s.wx} brings ${SAY[s.wx]}`}.`;
// what just changed, in a few words
const news = (s, was) => s.part !== was.part ? `${s.name}: ${SAY[s.part]} bite more.` : s.wx === was.wx ? '' : s.wx === 'clear' ? 'The sky is clear again.' : `${s.wx === 'rain' ? 'Rain' : 'Fog'}: ${SAY[s.wx]} bite more.`;
return { DAY, SPELL, at, bites, best, say, news, kind };
})();
if (typeof module !== 'undefined') module.exports = Sky;
