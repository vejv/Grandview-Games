// Will the database take everything the game saves and shares? It must know every fish, bait, award and saved setting in the game. Run after adding any of them: node tools/check-rules.js
// The rules refuse a save that holds a name they don't know, so a missing one would stop players' saves. GitHub runs this on every pull request too.
// New ids of x and one or two more letters or numbers (x1, xab) are always known to the rules, so they need nothing else.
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
// what riders share online goes under one or two small letters and numbers, a letter first. A page that sends anything else is refused, and nobody sees that rider
const digit = [...new Set([...all.matchAll(/'((?!2d')[0-9][a-z])'|\['([0-9])' \+/g)].map(m => m[1] || m[2] + '…'))];
console.log(digit.length ? 'REFUSED' : 'ok     ', 'names shared online', digit.length ? digit.join(', ') : '');
// a fish or bait without a picture stops the game where it's drawn (bait2's is in the older things.webp)
const art = get(['fishart.js', 'gearart.js'], '{ fish: Object.keys(FISH).filter(k => !FISHART[k]), bait: BAITS.map(b => b.id).filter(k => k !== "bait2" && !GEARART[k] && !PIX[k]) }'), bare = [...art.fish, ...art.bait];
console.log(bare.length ? 'MISSING' : 'ok     ', 'pictures', bare.join(', '));
// two names that look the same are one name, and the game and the rules must agree on which. The rules spell it out twice
const same = get([], 'Names.SAME.map(p => p.join(">")).join(" ")'), spelled = [player.name['.validate'], rules.names.$key['.validate']].map(r => [...r.matchAll(/\.replace\((['"])(.)\1, '([a-z]*)'\)/gu)].map(m => m[2] + '>' + m[3]).join(' ')), differ = spelled.some(s => s !== same);
console.log(differ ? 'DIFFERENT' : 'ok     ', 'names that count as the same');
if (differ) console.log('\nSAME in names.js and both .replace lists in database.rules.json must have the same letters in the same order.');
// two functions with the same name in one file: the browser quietly keeps only the last, so whatever used the first stops working
const twice = fs.readdirSync(path.join(__dirname, '..')).filter(f => f.endsWith('.js')).flatMap(f => { const n = [...read(f).matchAll(/^(?:async )?function\*? *([\w$]+)/gm)].map(m => m[1]); return [...new Set(n.filter((x, i) => n.indexOf(x) !== i))].map(x => `${x} in ${f}`) });
console.log(twice.length ? 'TWICE  ' : 'ok     ', 'function names', twice.join(', '));
if (bad) console.log('\nGive each new one an id of x and one or two more letters or numbers, such as x1. The rules in Firebase already take those.');
if (digit.length) console.log('\nStart each name shared online with a small letter, such as yj in place of 0j.');
if (bare.length) console.log('\nAdd a picture for each in img/fish.webp and fishart.js, or img/gear.webp and gearart.js.');
if (twice.length) console.log('\nGive one of the two another name, and change the places that call it.');
const numbered = require('./stamp'); console.log(numbered ? 'ok   every picture has its number' : 'FAIL a picture changed: run node tools/stamp.js, so phones load the new one');
if (twice.length || bad || digit.length || bare.length || differ || !numbered) process.exit(1);
