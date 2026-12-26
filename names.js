// Names everyone can see: no swearing, slurs or rude jokes. Used when a player is made, and again on every name that comes from someone else,
// because a tampered page could skip the first check. The words are scrambled (rot13) so nobody reading the code has to see them;
// Names.code('word') gives the scrambled form to add here.
const Names = (() => {
const code = s => s.replace(/[a-z]/g, c => String.fromCharCode((c.charCodeAt(0) - 84) % 26 + 97)), list = s => code(s).split(' ');
// ANY: rude wherever it is inside a word. WORD: rude only as a word by itself, because ordinary names contain it. FINE: ordinary words that contain one from ANY
const ANY = list('shpx sipx shx spx cuhpx cuhx fuvg fulg ovgpu ovngpu olgpu phag avttre avtre avttn snttbg sntbg juber chffl chfl cravf intvan nffubyr nfubyr nefrubyr nffjvcr nffung sngnff fznegnff qhzonff wnpxnff onqnff zlnff rngnff qvpxurnq qvpxsnpr qvpxjnq ovtqvpx zlqvpx fhpxqvpx pbpxfhpx ovtpbpx zlpbpx fhpxzl fhpxvg yvpxzl onfgneq fyhg cbea uvgyre jnax gjng wvmm qvyqb oybjwbo unaqwbo obbo orjo gvggvrf gvggl ergneq encvfg genaal xxx znfgheong znfgreong znfgreonvg betnfz rwnphy pyvgbe grfgvpy fpebghz ohggubyr ohggsnpr ohggcyht qbhpur cvff ubeal crqbcuvy cnrqb crqb zbyrfg phzfubg phzzvat frktbq frkgvat zbgures qrrmahg yvtzn fhtzn uhtuwnff zvxruhag zvxrunjx zbryrfgre oraqbire wnpxbss wnpxzrbss wrexbss cbbcurnq snegsnpr urvyu tnatonat uragnv baylsnaf xvyylbhefrys');
const WORD = list('nff avtn shd zvys nefr nmm phz gvg qvpx qvx pbpx snt frk frkl nany nahf ubr qnza qnzzvg tbqqnza penc penccl uryy anmv pbba fcvp xvxr puvax tbbx qlxr cnxv ubzb ahqr anxrq obare gheq frzra cevpx cbbc sneg ohgg vqvbg fghcvq zbeba ybfre ubbxre fgsh jgs xlf yzsnb zvysf ogpu fug encr encre gubg fvzc vapry cvzc crei creireg');
const FINE = list('fphagubecr craavf ngjngre phzzvatunz fpujnaxr ubealnx obaare zbebarf crqbar phzzvatf onffuvggre onffuvggref shxhqn shxhfuvzn shxhv shxhbxn avtrevn avtrevna lbfuvgb lbfuvgnxn xvfuvgn bfuvgn unfuvgn fuvgnxr fuvvgnxr unefuvg unefuvgn enxfuvg enxfuvgn evfuvg evfuvgn avfuvg avfuvgn ynxfuvg ynxfuvgn nxfuvg nxfuvgn nefuvg nefuvgn qnefuvg qnefuvgn nfuvgn onffuvg chfuvg fjnax fjnaxl gurencvfg gurencvfgf gubeal cvffneeb gbecrqb gbecrqbrf gbecrqbf crqbzrgre fcrrqb fcrrqbf gbyrqb');
const NUMBERS = /(^|\D)(69|420|1488)(?!\d)/;
// each letter may be stretched. A double letter has to stay double, so Bob is fine
const long = w => w.replace(/(.)\1*/g, (m, c) => m.length > 1 ? `${c}{${m.length},}` : c + '+'), any = ANY.map(w => new RegExp(long(w), 'g'));
const alone = new RegExp(`^(?:${WORD.map(long).join('|')})(?:e?[sz]+)?$`), joined = new RegExp(`^(?:${ANY.map(long).join('|')})(?:e?[sz]+|e[dr]s?|ing?|y)?$`), short = new RegExp(`^(?:${WORD.join('|')})$`);
const LOOK = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', 9: 'g', '@': 'a', $: 's', '!': 'i', '|': 'i', '+': 't' };
const letters = s => s.replace(/[^a-z]/g, c => LOOK[c] || '');
// the ways a word with numbers in it can be read. Two or more numbers after a longer word are just numbers, as in Josh17
const read = w => new Set([letters(w.replace(/^([a-z]{4,})\d\d+$/, '$1')), letters(w.replace(/^\d+|\d+$/g, '').replace(/1/g, 'l')), w.replace(/[^a-z]/g, '')]);
function inside(w) {
  const safe = []; for (const f of FINE) for (let i = w.indexOf(f); i >= 0; i = w.indexOf(f, i + 1)) safe.push([i, i + f.length]);
  return any.some(re => [...w.matchAll(re)].some(m => !safe.some(([a, b]) => m.index >= a && m.index + m[0].length <= b)));
}
const solo = r => alone.test(r) && !FINE.includes(r);
function rude(name) {
  const flat = String(name).normalize('NFKD').replace(/\p{M}/gu, '');
  if (NUMBERS.test(flat)) return true;
  // both with and without starting a new word at a capital, so BassHitter is two words
  for (const s of new Set([flat, flat.replace(/(\p{Ll})(\p{Lu})/gu, '$1 $2')])) {
    const words = s.toLowerCase().split(/[^a-z0-9@$!|+]+/).filter(Boolean), split = s !== flat;
    if (!split && /[a-z][A-Z]/.test(flat)) { if (words.some(w => [...read(w)].some(r => solo(r)))) return true; continue }
    if (words.some(w => [...read(w)].some(r => solo(r) || inside(r)))) return true;
    // letters spread over several words: whole words put together have to spell it, so Push It is fine
    for (let i = 0; i < words.length; i++) for (let j = i + 2; j <= words.length; j++) {
      const part = words.slice(i, j), most = Math.max(...part.map(w => w.length));                    // a short word only when it's in bits, and Ana L is a name
      for (const r of read(part.join(''))) if (joined.test(r) && !FINE.includes(r) || most < 4 && short.test(r) && (most < 2 || r !== code('nany'))) return true;
    }
  }
  return false;
}
// Two names with the same key count as the same name: capitals, spaces, dots, dashes and accents make no difference, and neither do I, l and 1, or O and 0, which look alike.
// names/<key> in the database holds the player it belongs to. database.rules.json makes the key the same way, letter by letter in this order, so change both together (tools/check-rules.js compares them)
const SAME = [[" .'’_-", ''], ['àáâãäåāăą', 'a'], ['æ', 'ae'], ['çćč', 'c'], ['ďđð', 'd'], ['èéêëēęě', 'e'], ['ğ', 'g'], ['ìíîïīı', 'i'], ['ñńň', 'n'], ['òóôõöøōő0', 'o'], ['œ', 'oe'], ['řŕ', 'r'], ['śšşș', 's'], ['ß', 'ss'], ['ťțţ', 't'], ['þ', 'th'], ['ùúûüūůű', 'u'], ['ýÿ', 'y'], ['źżž', 'z'], ['łi1', 'l']].flatMap(([from, to]) => [...from].map(c => [c, to]));
const key = name => SAME.reduce((s, [a, b]) => s.replaceAll(a, b), String(name).toLowerCase());
// why a new name can't be used, or '' when it can
function problem(name) {
  if (!/^[\p{Script=Latin}\p{M}\d .'’_-]+$/u.test(name) || !/\p{L}/u.test(name) || !/^[a-z0-9]+$/.test(key(name))) return 'Use letters, numbers and spaces for the name.';
  return rude(name) ? 'That name can\'t be used here. Please pick a friendly one.' : '';
}
// how someone else's name is shown
const seen = new Map();
function show(name) {
  name = String(name ?? '').slice(0, 14); if (!seen.has(name)) { if (seen.size > 500) seen.clear(); seen.set(name, name.trim() && !problem(name) ? name : 'Player') } return seen.get(name);
}
return { problem, show, rude, code, key, SAME };
})();
if (typeof module !== 'undefined') module.exports = Names;
