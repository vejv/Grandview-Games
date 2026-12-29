// Fetches the pictures. picver.js, made by tools/stamp.js, has a number for each one that only changes when the picture does, so an update never makes a phone fetch the others again.
// What the sign-in screen needs comes first, then what riding needs. The rest comes by itself after that, a place at a time. Whoever gets to a place sooner waits a moment while its pictures go first (see waitFor in game.js).
const Pics = (() => {
const START = ['map', 'spots', 'cocohouse', 'garagehouse', 'markethouse', 'golfmap', 'folk', 'falling', 'things', 'finds', 'buttons'], RIDE = ['fish', 'gear', 'gates', 'back'];
const LAKE = ['water', 'cover'], BOATS = ['boats', 'bassboat', 'pontoon', 'lakedock'];
// what each place draws. The maps are by the name of their picture
const SETS = {
  market: ['rooms', 'room', 'furnish', 'bassboat'], court: ['court', 'courthoop', 'hoop'], lake: LAKE, garage: ['room', 'rooms', 'furnish', 'tanks', 'decor', 'dartboard', 'darts'],
  cocos: ['cocoroom', 'room', 'pooltable', 'poolballs', 'slots', 'fishslot', 'hoopslot', 'blackjack', 'poker', 'roulette', 'craps', 'paigow'],
  park: ['park', 'parksky', 'ramps'], golf: ['golfart', 'golfball'],
  pondmap: ['pondmap', 'pondback', 'pondbank', ...LAKE], covemap: ['covemap', 'coveback', 'covebank', ...LAKE], autumnmap: ['autumnmap', 'autumnback', 'autumnbank', ...LAKE, ...BOATS], heritagemap: ['heritagemap', 'heritageback', 'autumnbank', ...LAKE, ...BOATS], map: LAKE
};
const IMG = {}, jobs = {}, FILE = { back: 'lakeback' }, url = n => `img/${FILE[n] || n}.webp?v=${PICVER[FILE[n] || n]}`;
for (const n of new Set([...START, ...RIDE, ...Object.values(SETS).flat()])) IMG[n] = new Image();
const raw = { ...IMG };      // game.js puts the season's own look over some in IMG
const wait = ms => new Promise(ok => setTimeout(ok, ms));
const once = (i, src) => new Promise(ok => { i.onload = () => ok(true); i.onerror = () => ok(false); i.src = src });
// fetches one, and tries again when it doesn't come: a few times, or for as long as it takes
const get = (n, tries = 1e9) => jobs[n] ??= (async () => { for (let k = 1; ; k++) { if (await once(raw[n], url(n))) return raw[n].here = true; if (k >= tries) { delete jobs[n]; throw new Error(n) } await wait(Math.min(20000, 1000 * k)) } })();
const all = (list, tries) => Promise.all(list.map(n => get(n, tries))), have = list => list.every(n => raw[n].here);
// the rest, one place after the other. Not for someone who has asked their phone to save data: they get each place when they go there
async function rest() { if (navigator.connection?.saveData) return; for (const k of ['market', 'lake', 'court', 'garage', 'cocos', 'golf', 'park', 'pondmap', 'covemap', 'autumnmap', 'heritagemap']) await all(SETS[k]) }
// sw.js keeps the pictures on the phone. It's told which ones the game still uses, and which are here already
function keep(more = []) {
  if (!('serviceWorker' in navigator)) return; const full = u => new URL(u, location.href).href;
  navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(r => r.active?.postMessage({ use: Object.keys(PICVER).map(n => full(url(n))), have: [...Object.keys(raw).filter(n => raw[n].here), ...more].map(n => full(url(n))) })).catch(() => {});
}
return { IMG, SETS, START, RIDE, url, get, all, have, rest, keep };
})();
