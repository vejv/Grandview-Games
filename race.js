// Bike races: the courses, and who is ahead. No drawing and no Firebase here.
// Everyone in a race shares its start time, course, gates passed and finish time. All race bikes are equally fast, so Fast Tires don't decide it.
const Race = (() => {
const SPEED = 160, PUSH = 1.4, PUSHES = 3, BURST = 1.5, NEAR = 30;       // pixels a second, how much a boost adds, how many you get, how many seconds each lasts, how close counts as through the gate
const WAIT = 20e3, SOLO = 4e3, LONG = 240e3, AFTER = 90e3;              // ms: before a race with others, before one alone, when everyone still riding is out, how long the result stays
// go: where on the map. pts: the start, then every gate in order. A course with laps starts and ends at the same place, and one marked back turns around at the end
const COURSES = [
  { id: 'race0', n: 'Block Circuit', about: 'Three quick laps around the block by the court.', go: 0, lvl: 1, laps: 3, pts: [[318, 364], [184, 366], [184, 500], [184, 630], [350, 633], [470, 580], [585, 505], [530, 420], [430, 377]] },
  { id: 'race1', n: 'Neighborhood Loop', about: 'Three laps of the big roads on the east side.', go: 0, lvl: 1, laps: 3, pts: [[610, 497], [720, 420], [930, 416], [1130, 420], [1190, 500], [1192, 620], [1150, 705], [980, 722], [740, 762], [670, 625]] },
  { id: 'race2', n: 'Grandview Tour', about: 'Once around everything, from the Market to Grandview Pond.', go: 0, lvl: 1, laps: 1, pts: [[340, 130], [316, 250], [330, 364], [470, 395], [597, 497], [720, 420], [930, 416], [1130, 420], [1190, 520], [1160, 705], [1192, 850], [1190, 1070], [950, 1111], [700, 1103], [590, 1030], [505, 935], [400, 815], [230, 790], [100, 880], [100, 1050], [230, 1111], [340, 1065], [505, 935], [620, 845], [705, 785]] },
  { id: 'race3', n: 'Pond Trail', about: 'Through the woods at Nana\'s Pond, up to the water and all the way back.', go: 1, lvl: 3, laps: 1, back: 1, pts: [[1162, 985], [922, 980], [682, 962], [512, 925], [387, 780], [342, 550], [292, 340], [277, 252], [402, 222], [542, 238], [682, 232], [812, 220], [922, 330], [842, 425], [722, 430], [642, 460]] },
  { id: 'race4', n: 'Cove Dash', about: 'Over the bridge, around Keegan\'s Cove, out to the lighthouse and back.', go: 2, lvl: 6, laps: 1, back: 1, pts: [[1200, 325], [1085, 270], [985, 236], [800, 235], [600, 250], [430, 258], [320, 340], [274, 480], [270, 700], [300, 880], [385, 985], [300, 860], [275, 690], [480, 668], [650, 652]] }
];
const len = pts => pts.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
for (const c of COURSES) {
  if (c.back) c.pts = [...c.pts, ...c.pts.slice(0, -1).reverse()];
  const lap = c.pts.slice(1); c.gates = c.laps > 1 ? Array.from({ length: c.laps }, () => [...lap, c.pts[0]]).flat() : lap; c.per = c.gates.length / c.laps;
  c.least = Math.round((len([c.pts[0], ...c.gates]) - c.gates.length * NEAR) / SPEED / PUSH * 10) / 10;      // no honest time is shorter than this
}
// how far along someone is, to tell who is ahead. gate: how many they passed
const along = (c, gate, x, y) => gate - Math.min(.99, c.gates[gate] ? Math.hypot(c.gates[gate][0] - x, c.gates[gate][1] - y) / 900 : 0);
// rows: [{ id, name, done: seconds or 0, far }]. Finished ones first, by time, then whoever is farther along
const table = rows => [...rows].sort((a, b) => (a.done ? 0 : 1) - (b.done ? 0 : 1) || (a.done ? a.done - b.done : b.far - a.far) || (a.id < b.id ? -1 : 1)).map((r, i) => ({ ...r, place: i + 1 }));
const clock = s => (s >= 60 ? (s / 60 | 0) + ':' + (s % 60).toFixed(2).padStart(5, '0') : s.toFixed(2));
// what another player shares, checked because their device wrote it
function check(at, c, gate, done, now) {
  if (!Number.isFinite(at) || at < now - LONG - AFTER || at > now + WAIT + 15e3 || !Number.isInteger(c) || !COURSES[c] || !Number.isFinite(gate) || !Number.isFinite(done)) return null;
  const n = COURSES[c].gates.length; return { at, c, gate: Math.min(n, Math.max(0, gate | 0)), done: gate >= n && done >= COURSES[c].least && done <= LONG / 1000 ? done : 0 };
}
return { SPEED, PUSH, PUSHES, BURST, NEAR, WAIT, SOLO, LONG, AFTER, COURSES, along, table, clock, check };
})();
if (typeof module !== 'undefined') module.exports = Race;
