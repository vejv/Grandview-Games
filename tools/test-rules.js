// What database.rules.json must always allow and always refuse. Runs against Firebase's local emulator, never the real database:
//   npx firebase-tools@14 emulators:exec --project grandview-games "node tools/test-rules.js"
const DB = 'http://127.0.0.1:9000/', NS = '?ns=grandview-games-default-rtdb', AUTH = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=x';
let bad = 0; const ok = (what, yes) => { console.log(yes ? 'ok  ' : 'FAIL', what); if (!yes) bad++ };
// who: a player's token, 'owner' to skip the rules, or nothing for someone not signed in
const ask = async (method, path, who, data) => (await fetch(DB + path + '.json' + NS + (who && who !== 'owner' ? '&auth=' + who : ''), { method, headers: who === 'owner' ? { authorization: 'Bearer owner' } : {}, body: data === undefined ? undefined : JSON.stringify(data) })).status;
const made = Date.now(); let n = 0; const signUp = async () => { const r = await (await fetch(AUTH, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: `p${n++}@example.com`, password: 'secret1', returnSecureToken: true }) })).json(); return { id: r.localId, token: r.idToken } };
const save = more => ({ name: 'Ann', av: 'cj', coins: 5, xp: 0, lvl: 1, owned: ['pole0', 'reel0', 'bait0', 'box0'], equip: { pole: 'pole0', reel: 'reel0', bait: 'bait0', box: 'box0', t0: 'bait0', old: '0' }, sess: 's1', turn: 1, made, seen: Date.now(), ...more });
const out = more => ({ n: 'Ann', a: 'cj', s: 'ride', j: Date.now(), x: 1, y: 1, ...more });
const rank = more => ({ n: 'Ann', av: 'cj', lv: 1, s: 's1', j: 1, up: 1, a: { i: 'all', n: 1, w: 1, p: 5, f: { bass: 1 } }, ...more });
(async () => {
  const ann = await signUp(), bob = await signUp(), mine = 'players/' + ann.id;
  // what players need
  ok('a new player can save', await ask('PUT', mine, ann.token, save()) === 200);
  ok('and catch fish', await ask('PUT', mine, ann.token, save({ log: { bass: { n: 1, best: 2 }, x1: { n: 1, best: 1 } }, bucket: [{ k: 'bass', lb: 2 }], at: [1, 2] })) === 200);
  ok('and read their save', await ask('GET', mine, ann.token) === 200);
  ok('new items with an x id save', await ask('PATCH', mine + '/equip', ann.token, { x1: '1', xab: '2' }) === 200);
  ok('others can see them ride', await ask('PUT', `online/${ann.id}/s1`, ann.token, out()) === 200 && await ask('GET', 'online', bob.token) === 200);
  ok('the Leader Board takes their record', await ask('PUT', 'board/' + ann.id, ann.token, rank({ x: { x1: { v: 1 } }, g: { first: 1, x1: 1 }, b: { bait0: 1, x1: 1 } })) === 200 && await ask('GET', 'board', bob.token) === 200);
  ok('a rider is counted for the sign-in screen, and anyone can read the count', await ask('PUT', 'here/s1', ann.token, { '.sv': 'timestamp' }) === 200 && await ask('GET', 'here') === 200);
  ok('and no longer counted after leaving', await ask('DELETE', 'here/s1', ann.token) === 200);
  // what nobody may do
  ok('refused: reading someone else\'s save', await ask('GET', mine, bob.token) === 401);
  ok('refused: listing all saves', await ask('GET', 'players', bob.token) === 401);
  ok('refused: reading everything', await ask('GET', '', bob.token) === 401);
  ok('refused: changing someone else\'s save', await ask('PUT', mine, bob.token, save({ coins: 0 })) === 401);
  ok('refused: changing someone else\'s record', await ask('PUT', 'board/' + ann.id, bob.token, rank()) === 401);
  ok('refused: riding as someone else', await ask('PUT', `online/${ann.id}/s1`, bob.token, out()) === 401);
  ok('refused: erasing a save', await ask('DELETE', mine, bob.token) === 401 && await ask('DELETE', mine, ann.token) === 401);
  for (const p of ['', 'players', 'board', 'online', mine]) ok('refused without signing in: ' + (p === mine ? 'a save' : p || 'everything'), await ask('GET', p) === 401);
  ok('refused: being counted without signing in', await ask('PUT', 'here/s1', undefined, { '.sv': 'timestamp' }) === 401);
  ok('refused: being counted twice', await ask('PUT', 'here/other', ann.token, { '.sv': 'timestamp' }) === 401 && await ask('PUT', 'here/s1', bob.token, { '.sv': 'timestamp' }) === 401);
  ok('refused: anything but the time in the count', await ask('PUT', 'here/s1', ann.token, 'Ann') === 401 && await ask('PUT', 'here/s1', ann.token, { n: 'Ann' }) === 401 && await ask('PUT', 'here/s1', ann.token, 5) === 401);
  ok('refused: a place that doesn\'t exist', await ask('PUT', 'anything', ann.token, 1) === 401);
  ok('refused: an older device overwriting', await ask('PUT', mine, ann.token, save({ sess: 'old', turn: 1 })) === 401);
  ok('refused: a changed name', await ask('PATCH', mine, ann.token, { name: 'Bob' }) === 401);
  ok('refused: a made-up field', await ask('PATCH', mine, ann.token, { zzz: 'x'.repeat(5000) }) === 401);
  ok('refused: the creator\'s rider', await ask('PATCH', mine, ann.token, { av: 'erick' }) === 401);
  ok('refused: hiding from the Leader Board, or unhiding', await ask('PATCH', 'board/' + ann.id, ann.token, { test: true }) === 401);
  console.log(bad ? `\n${bad} failed. These rules would stop saves or let players into each other's.` : '\nThe rules are fine.'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('FAIL', e); process.exit(1) });
