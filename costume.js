'use strict';
/* なりきり: whole-body costumes. Order matches the last list in gear.js. They are drawn at the ronin's own size,
   so a costume never hides a longer reach or a bigger body. */
const hood = (top, c, s) => ({ n: [7, top.length + 7], r: [...top, '.sccKKKKKKKKcc..', '.sccKWWWWWWWKc..', '.sccKWWKWWKWKc..', '.sccKWWKWWKWKc..', '.sccKWWWWWWWKc..', '.sscKKWWKKWKKc..', '..ssccKKKKKccc..', '...sscccccccc...'].map(r => r.replace(/s/g, s).replace(/c/g, c)) });
const suit = (head, c, sh, o = {}) => ({ head, top: [c, sh], arm: [c, sh], leg: ['bare', c, sh || c, 3.6], skin: c, ...o });
const as = (id, o = {}) => ({ ...BODY_OF[id], head: HEAD[id], k: 1, blade: 0, club: 0, spear: 0, staff: 0, ...o });
const COSTUME = [null,
  suit(hood(['.....WWWWWW.....', '...WWLLLLLWWW...', '.DDDWWWWWWWWDDD.', 'DDKDDDKDDDKDDDKD', 'D.DLLWWLLLWWLLD.', '.DLLLWKLLLWKLL..', '.DLLWWWWWWWWWWW.'], 'L', 'D'), L_, D_, { shell: 1 }),
  as('tengu', { skin: W_ }),
  suit(hood(['..WW.......WW...', '..WRWW...WWRW...', '..WRRWWWWWRRW...', '.LWWWWWRWWWWWW..', '.LWKKWWWWWKKWW..', '.LWWRKWWWWRKWW..', '.LWWWWWKKWWWWW..'], 'W', 'L'), W_, L_, { tails: 1 }),
  suit(hood(['...W.......W....', '...WW.....WW....', '..DDWWDDDDWWDD..', '.DDKDDDKDDDKDDD.', '.DRRKKRRRRKKRR..', '.DRRWKRRRRWKRR..', '.DRRWKWKWKWKRR..'], 'R', 'D'), R_, 0, { tiger: 1 }),
  suit(hood(['.DD.......DD....', '.DRD.....DRD....', '.DRRDLLLDRRD....', '.DLLLDLDLLLLL...', '.DLLWKLLLWKLL...', '.DLLLLLRRLLLL...'], 'L', 'D'), L_, D_, { tails: { c: L_, tip: W_, n: 2 }, sash: R_ }),
  as('gasha'), as('yuki'), as('nyudo', { arm: [L_, D_, 3.4] }), as('musha'),
  suit(hood(['....RRRRRRR.....', '..RRRRRRRRRRR...', '.DRRWRRRRRWRRR..', '.DRWWWRRRWWWRR..'], 'R', 'D'), R_, D_, { round: [R_, W_] }),
  suit(hood(['....DDDDDD......', '....DDDDDD......', '....RRRRRR......', '..DDDDDDDDDD....', '...WWWWWWWW.....', '.LWWWWWWWWWWW...'], 'W', 'L'), W_, L_, { round: [W_, K] }),
  suit(hood(['.......KK.......', '......RRRR......', '.....RRWRRR.....', '....RRRWRRRR....', '...RRRWRRWRRR...', '..RRRWWWWWWRRR..', '.RRRWWKKKWWWRRR.', 'RRRRRWWKKWWRRRRR'], 'R', 'D'), STRIPE(R_, W_, 6), 0, { leg: ['bare', W_, L_, 2.6], arm: [W_, L_], skin: W_ }),
  suit(hood(['.....KKKKK......', '...KKKKKKKKK....', '..WWWWWWWWWWW...', '.LLLLLLLLLLLLL..', '.WWKKWWWWKKWWW..', '.LLKKLLLLKKLLL..'], 'W', 'L'), BAND(W_, L_), 0, { round: [BAND(W_, L_), R_], leg: ['bare', D_, D_, 2.6], arm: [W_, L_], skin: W_ }),
  suit(hood(['......RR........', '....RRDDDD......', '..R.DDDDDDDDD...', '.RRDDDDWKDDDDDD.', '..RDDDDDDDDDDDDD', '.RDDDWKWKWKWKWK.', 'RRDDDDDDDDDDDD..'], 'D', 'K'), D_, 0, { tails: { c: D_, tip: R_, n: 1 }, belly: L_ }),
  suit(hood(['.DDD.....DDD....', '.DDDDWWWDDDD....', '..DWWWWWWWWDW...', '..WWWWWWWWWWWW..', '.LWWDDWWWWDDWW..', '.LWDDKWWWDKDWW..', '.LWWWWWKKWWWWW..'], 'W', 'L'), W_, L_, { arm: [D_, D_], leg: ['bare', D_, D_, 3.6], skin: D_ }),
  suit(hood(['.......R..R.....', '......R..R......', '.....LLLLLL.....', '...LLWLLWLLLL...', '..LLWLLWLLWLLL..', '..LLLLWLLLLWLL..'], 'L', 'D'), DOTS(W_, L_), 0, { leg: ['bare', DOTS(W_, L_), D_, 3.6], skin: R_ }),
  suit({ n: [7, 9], r: ['......R.........', '......L.........', '..LLLLLLLLLLL...', '..LDDDDDDDDDL...', '..LDRRDDDRRDL...', '..LDRRDDDRRDL...', '..LDDDDDDDDDL...', '..LLWKWKWKWLL...', '..LLLLLLLLLLL...', '....DDDDDDD.....'] }, L_, D_, { leg: ['bone', L_, D_, 2.4], arm: [L_, D_, 2.4], lamp: 1 }),
  suit({ n: [7, 9], r: ['...WWWWWWWW.....', '..WWWWWWWWWWW...', '.WWWKKKKKKKKWW..', '.WWKDDDDWWDDKW..', '.WWKDDDDDWWDKW..', '.WWKDDDDDDDDKW..', '.LWKDDDDDDDDKW..', '.LWWKKKKKKKKWW..', '..LWWWWWWWWWW...', '...LLWWWWWW.....'] }, W_, L_, { pack: 1, sash: R_, lamp: 1 }),
  suit({ n: [7, 10], r: ['.....RRR........', '...RRRLL........', '..RR.LLLLLL.....', '..R.LLLLLLLL....', '...LLLLLLLLLL...', '...LKKKKKKKKK...', '...LLLLWLLLLL...', '...DLKWKWKWLL...', '...DLKWKWKWL....', '....DLLLLLL.....', '.....DDLLL......'] }, L_, D_, { plate: 1, cape: 1 }),
  suit({ n: [7, 13], r: ['WW..............', 'WWRR............', '..RRRRRR........', '...RRRRRRR......', '...RRRRRRRR.....', '..WWWWWWWWWWW...', '..WWWWWWWWWWW...', '..DLLWWWWWWW....', '..DLLWKKWWKK....', '..DLWWWWWWWWW...', '...WWWWKKWWW....', '...WWWWWWWWW....', '....WWWWWWW.....', '.....WWWWW......'] }, R_, D_, { skin: W_, leg: ['hak', R_, R_], ft: { c: D_ }, sash: K }),
];
