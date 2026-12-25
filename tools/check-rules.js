// Is every fish, bait, award and saved setting in the game also in database.rules.json? Run after adding any of them: node tools/check-rules.js
// The rules refuse a save that holds a name they don't know, so a missing one would stop players' saves.
const fs = require('fs'), path = require('path'), vm = require('vm'), read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const box = { console, Math, Intl, Date, Object, Number, String, Array, Set, Map, navigator: {}, document: { createElement: () => ({ getContext: () => ({}) }) } }; box.window = box.globalThis = box; vm.createContext(box);
const get = (files, out) => vm.runInContext(files.map(read).join('\n') + `\n;(${out})`, box);
const rules = JSON.parse(read('database.rules.json')).rules, player = rules.players.$uid, board = rules.board.$uid;
const inside = rule => { const m = JSON.stringify(rule).match(/matches\(\/(\^\(.*?\)\$)\//); if (!m) throw new Error('No list of names in the rules here: ' + JSON.stringify(rule).slice(0, 80)); return new RegExp(m[1]) };
const game = get(['catalog.js', 'names.js', 'race.js', 'golf.js', 'board.js'], '{ fish: Object.keys(FISH), bait: BAITS.map(b => b.id), medals: Board.MEDALS.map(m => m.id), awards: [...Board.AWARDS.filter(a => a.id !== "rookie"), ...Race.COURSES].map(a => a.id) }');
// settings are saved as equip.something, and records as x.something
const all = fs.readdirSync(path.join(__dirname, '..')).filter(f => f.endsWith('.js')).map(read).join('\n'), names = re => [...new Set([...all.matchAll(re)].map(m => m[1]))];
const checks = [['fish log', game.fish, player.log.$fish], ['Leader Board fish', game.fish, board.$block.f.$fish], ['bait', game.bait, board.b.$id], ['achievement', game.medals, board.g.$id], ['award', [...game.awards, ...names(/\b(?:x|b\.x|LB\.me\.x)\.([a-z][a-z0-9]+) = \{ v/g), ...names(/add\(b, '([a-z0-9]+)'/g)], board.x.$id], ['saved setting', names(/\bequip\.([a-z][a-z0-9]*)/g), player.equip.$slot]];
let bad = 0; for (const [what, ids, rule] of checks) { const ok = inside(rule), miss = ids.filter(i => !ok.test(i)); bad += miss.length; console.log(miss.length ? 'MISSING' : 'ok     ', what, miss.length ? miss.join(', ') : ids.length) }
if (bad) { console.log('Add these to database.rules.json, put the rules into Firebase, and only then publish the game.'); process.exit(1) }
