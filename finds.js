// Hidden finds: a few things to look for every day, in new places each day and the same for everyone. No drawing of the map here.
// The day's finds are in the save as equip.finds, "day:which ones I have", and the collection as equip.found, a number with one bit for each kind.
const Finds = (() => {
// w: how often it turns up
const KINDS = [
  { id: 'f-penny', n: 'Lucky Penny', w: 5, px: ['...oooo...', '..onnnno..', '.onoonnno.', 'onnoonnnno', 'onnnoonnno', 'onnnoonnno', 'onnoooonno', '.onnnnnNo.', '..onnnNo..', '...oooo...'] },
  { id: 'f-marble', n: 'Glass Marble', w: 5, px: ['...bbbb...', '..bwwbbb..', '.bwwbbvbb.', 'bbwbbvvbBb', 'bbbbvvybBb', 'bbbvvybbBb', 'bbvvybbBBb', '.bvybbBBb.', '..bbBBBb..', '...bbbb...'] },
  { id: 'f-ball', n: 'Lost Baseball', w: 5, px: ['...wwww...', '..wwwwwd..', '.dwwwwdww.', 'wwdwwwdwws', 'wwdwwwdwws', 'wwdwwwdwws', 'wwdwwwdwws', '.dwwwwdws.', '..wwwwwd..', '...ssss...'] },
  { id: 'f-key', n: 'Old Key', w: 5, px: ['..YYY.......', '.Yy.yY......', 'Yy...yY.....', 'Y.....yyyyyy', 'Yy...yYYYYYY', '.Yy.yY..Y.Y.', '..YYY...Y.Y.', '..........Y.'] },
  { id: 'f-feather', n: 'Blue Feather', w: 5, px: ['.........bb', '.......bbbb', '......bbwbB', '....bbbwbB.', '...bbbwbbB.', '..bbbwbbB..', '..bbwbbB...', '..bwbBB....', '..wBB......', '.w.........', 'w..........'] },
  { id: 'f-acorn', n: 'Giant Acorn', w: 5, px: ['....N.....', '....N.....', '..NNNNNN..', '.NnNnNnNN.', 'NnNnNnNnNN', '.oooooooo.', '.ocoooonn.', '.ocoooonn.', '..ooooon..', '...oonn...', '....nn....'] },
  { id: 'f-cap', n: 'Bottle Cap', w: 5, px: ['..d.dd.d..', '.dddddddd.', 'dddwwwwddd', '.dwwddwwd.', 'ddwdwwdwdd', 'ddwdwwdwdD', '.dwwddwwD.', 'dddwwwwdDD', '.dddddDDD.', '..d.DD.D..'] },
  { id: 'f-duck', n: 'Rubber Duck', w: 5, px: ['....yyyy...', '...yyyyyy..', '...yykyyy..', 'oooyyyyyy..', '.ooyyyyyy.y', '....yyyyyyy', '..yyyyYYyyy', '.yyyyyYYYyy', '.yyyyyyyyyY', '..yyyyyyYY.', '...YYYYYY..'] },
  { id: 'f-arrow', n: 'Arrowhead', w: 2, px: ['....s....', '...sSs...', '...sSs...', '..sSsSs..', '..ssSSs..', '.sSsSsSs.', '.ssSsSSs.', 'sSsSsSsSs', 'ssSsSsSSs', '.s.sSs.s.', '...sSs...', '..sSSSs..'] },
  { id: 'f-shoe', n: 'Horseshoe', w: 2, px: ['..SSSSSS..', '.SssssssS.', 'SssSSSSssS', 'SkS....SkS', 'SsS....SsS', 'SkS....SkS', 'SsS....SsS', 'SkS....SkS', 'SssS..SssS', '.SsS..SsS.', '.SSS..SSS.'] },
  { id: 'f-car', n: 'Toy Race Car', w: 2, px: ['....dddd.....', '...dbbddd....', '..dbbbdddd...', 'ddddddddddddd', 'dwwdddddddwwd', 'dwwdddddddwwD', 'DkkkDDDDDkkkD', '.kskDDDDDksk.', '.kkk.....kkk.'] },
  { id: 'f-watch', n: 'Pocket Watch', w: 2, px: ['....YY....', '...Y..Y...', '....YY....', '..yyyyyy..', '.ywwkwwwy.', 'ywwwkwwwwy', 'ywwwkwwwwY', 'ywwwkkkwwY', 'ywwwwwwwwY', '.ywwwwwwY.', '..yyYYYY..'] },
  { id: 'f-geode', n: 'Indiana Geode', w: .8, px: ['...SSSSS...', '..SmmmmmS..', '.SmwwwwwmS.', 'SmwvVvVvwmS', 'SmwVpvpVwmS', 'SmwvpwpvwmS', 'SmwVvpvVwmS', 'SmwvVvVvwmS', '.SmwwwwwmS.', '..SmmmmmS..', '...SSSSS...'] },
  { id: 'f-robot', n: 'Tin Robot', w: .8, px: ['....d....', '....s....', '..sssss..', '..skskS..', '..sssss..', '....S....', 'sssbbbsss', 's.sbybS.s', 's.sbbbS.s', 'd.sssSS.d', '..sS.sS..', '..sS.sS..', '.sss.sss.'] },
  { id: 'f-star', n: 'Fallen Star', w: .5, px: ['.....y.....', '.....y.....', '....yyy....', '....ywy....', 'yyyywwwyyyy', '.yywwwwwyy.', '..yywwwyy..', '..ywwwwwY..', '..ywwYwwY..', '.yyYY.YYyY.', '.yY.....Yy.'] }
];
for (const k of KINDS) PIX[k.id] = k.px;
const EACH = 5;                                          // on the first map. The others have two more between them
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ h >>> 13) >>> 0 }, roll = s => hash(s) / 4294967296;
// where today's are: [{ at: place, x, y, k: kind }]. reach: for each place, every spot a bike can get to, as [x, y]. far: spots to keep away from, for each place
function today(day, reach, far) {
  const out = [], left = KINDS.map((k, i) => i);
  for (let i = 0; i < EACH + reach.length - 1; i++) {
    const at = i < EACH ? 0 : i - EACH + 1, l = reach[at], sum = left.reduce((a, k) => a + KINDS[k].w, 0); let r = roll(day + 'kind' + i) * sum, k = left.find(k => (r -= KINDS[k].w) < 0) ?? left[0]; left.splice(left.indexOf(k), 1);
    let best = l[0], room = -1; for (let j = 0; j < 40; j++) { const p = l[hash(day + 'at' + i + ':' + j) % l.length], d = Math.min(...far[at].map(q => Math.hypot(p[0] - q[0], p[1] - q[1]) * 3), ...out.filter(o => o.at === at).map(o => Math.hypot(p[0] - o.x, p[1] - o.y))); if (d > room) { best = p; room = d } if (d > 260) break }
    out.push({ at, x: best[0], y: best[1], k });
  }
  return out;
}
const read = (s, day) => { const [d, m] = String(s || '').split(':'); return d === day ? (+m || 0) % 128 : 0 }, bit = (m, i) => Math.floor(m / 2 ** i) % 2 === 1, count = m => { let n = 0; for (let i = 0; i < KINDS.length; i++) n += bit(m, i); return n };
const worth = lvl => 10 + lvl, bonus = lvl => 25 + 3 * lvl;          // coins for one, and for all five
// which part of the map, in words
const part = (x, y, w, h) => { const v = y < h / 3 ? 'north' : y > h * 2 / 3 ? 'south' : '', u = x < w / 3 ? 'west' : x > w * 2 / 3 ? 'east' : ''; return v + u ? v + u : 'middle' };
return { KINDS, EACH, today, read, bit, count, worth, bonus, part };
})();
