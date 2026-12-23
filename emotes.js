// Quick emotes: the only things players can say to each other, so there is nothing to type and nothing rude to send.
// n: the button's name. does: how it reads when you can't see them
const EMOTES = [
  { id: 'e-wave', n: 'Wave', does: 'waves hello', px: ['...y..y....', '.y.yy.yy.y..', '.yy.y.yy.yy.', '..yyyyyy.yy.', 'y.yyyyyyyy..', 'yyyyyyyyyyy.', '.yyyyyyyyyy.', '..yyyyyyyyY.', '...yyyyyyY..', '....yyyyY...', '.....YYY....'] },
  { id: 'e-thumb', n: 'Thumbs up', does: 'gives a thumbs up', px: ['.....yy.....', '....yyy.....', '....yyy.....', '...yyyy.....', '...yyyyyyyy.', 'bb.yyyyyyyyy', 'bb.yyyyyyyy.', 'bb.yyyyyyyyy', 'bb.yyyyyyyy.', 'bb.yyyyyyyy.', 'bb..YYYYYY..'] },
  { id: 'e-cheer', n: 'Cheer', does: 'cheers', px: ['d....y....g.', '..b..y..v...', '...y.y.y....', '.o..yyy..d..', '...yywyy....', 'yyyywwwyyyyy', '...yywyy....', '.g..yyy..b..', '...y.y.y....', '..v..y..o...', 'b....y....d.'] },
  { id: 'e-laugh', n: 'Laugh', does: 'laughs', px: ['...yyyyyy...', '..yyyyyyyy..', '.yykyyyykyy.', '.ykykyykyky.', 'yyyyyyyyyyyy', 'yykkkkkkkkyy', 'yykwwwwwwkyy', '.yykddddkyy.', '.yyykkkkyyy.', '..yyyyyyyy..', '...YYYYYY...'] },
  { id: 'e-fish', n: 'Let\'s fish', does: 'wants to go fishing', px: ['............', '....bbbb....', '..bbbbbbb..b', '.bbkbbbbbbbb', 'bbbbbbbbbbbb', 'bbbssbbbbbBB', '.bsssssbbb.B', '..ssssss...B', '....ss......'] },
  { id: 'e-race', n: 'Race me', does: 'wants to race', px: ['n.wwkkwwkk..', 'nwwkkwwkkww.', 'nkkwwkkwwkk.', 'nkkwwkkwwkk.', 'nwwkkwwkkww.', 'nwwkkwwkkww.', 'n.kkwwkkww..', 'n...........', 'n...........', 'n...........', 'n...........'] }
];
for (const e of EMOTES) PIX[e.id] = e.px;
