'use strict';
/* なりきり: whole-body costumes. Order matches the last list in gear.js. They are drawn at the ronin's own size,
   so a costume never hides a longer reach or a bigger body. */
const hood = (top, c, s) => ({ n: [7, top.length + 7], r: [...top, '.sccKKKKKKKKcc..', '.sccKWWWWWWWKc..', '.sccKWWKWWKWKc..', '.sccKWWKWWKWKc..', '.sccKWWWWWWWKc..', '.sscKKWWKKWKKc..', '..ssccKKKKKccc..', '...sscccccccc...'].map(r => r.replace(/s/g, s).replace(/c/g, c)) });
const suit = (head, c, sh, o = {}) => ({ head, top: [c, sh], arm: [c, sh], leg: ['bare', c, sh || c, 3.6], skin: c, ...o });
const as = (id, o = {}) => ({ ...BODY_OF[id], head: HEAD[id], k: 1, blade: 0, club: 0, spear: 0, staff: 0, ...o });
const HEAD_KARAKURI = { n: [7, 14], eye: [[5, 7], [10, 7]], r: ['...DDD...DDD....', '..DDDDD.DDDDD...', '..DDDDDRDDDDD...', '...DDDDRDDDD....', '.DDDDDDDDDDDDD..', '.DDWWWWWWWWWDD..', 'DDWWKKWWWKKWWD..', 'DDWWKKWWWKKWWD..', 'DDWWWWWWWWWWWD..', 'DDWRWWWWWWWRWD..', 'DDWWWWRRRWWWWD..', 'DDDWWKWRWKWWDD..', '.DDDWKWWWKWDD...', '.....KWWWK......', '......LLL.......'] };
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
  as('rokuro', { longneck: 0, neckup: 13 }), as('tsuchi'), as('rikishi', { arm: [W_, L_, 3.8] }), as('umibozu', { arm: [L_, D_, 3.6] }), as('maihime', { arm: [R_, D_, 3.4] }),
  /* 死神, a guest from over the sea. The scythe stays on the back: the hand holds the real weapon */
  suit({ n: [7, 12], r: ['.....DDDDDD.....', '...DDDDDDDDDD...', '..DDDDDDDDDDDD..', '.DDDDDKKKKKKDDD.', '.DDDDKWWWWWWKDD.', 'DDDDKWWWWWWWWKD.', 'DDDDKWKKWWKKWKD.', 'DDDDKWKRWWKRWKD.', 'DDDDKWWWKKWWWKD.', 'DDDDDKWWWWWWKDD.', '.DDDDKWKWKWKKD..', '..DDDDKKKKKKD...', '...DDDDDDDDD....'] }, D_, K, { leg: ['hak', D_, K], arm: [D_, K, 4], skin: W_, sash: R_, scythe: 1 }),
  /* 大蝦蟇 and からくり人形, in cloth and paper */
  suit({ n: [7, 13], r: ['..DDD.....DDD...', '.DWWWD...DWWWD..', '.DWKWDLLLDWKWD..', '.LDDDLLLLLDDDL..', 'LLLLLLLLLLLLLLL.', 'LLDLLLLLLLLLDLL.', 'LRRRRRRRRRRRRRR.', 'LLKKKKKKKKKKKL..', 'LLKWWWWWWWWWKL..', 'LLKWKKWWWKKWKL..', 'LLKWWWWWWWWWKL..', '.LLKKWWKWWKKL...', '..LLLKKKKKLL....'] }, L_, D_, { belly: W_ }),
  suit(HEAD_KARAKURI, CHECK(R_, W_), 0, { leg: ['hak', D_, K], skin: W_, sash: K, winder: 1 }),
];

/* ---------- 一反木綿: a strip of cloth in the air, no legs, no head ---------- */
HEAD.ittan = { n: [2, 3], r: ['....', '....', '....'] };
BODY_OF.ittan = { top: [W_, L_], leg: ['bare', W_, L_, 3], arm: [W_, L_, 2.4], skin: W_, cloth: 1, hover: 11 };

/* ---------- one new face for each of the volumes five to eight ---------- */
HEAD.jizo = { n: [10, 17], eye: [[9, 11], [14, 11]], r: ['.........WWW.........', '.......WWWWWWW.......', '.....WWWWWWWWWWW.....', '...WWWWWWWWWWWWWWW...', '..LWWLLWWWWWLLWWWWL..', '.LLLLDLLLWLLLDLLLLLL.', 'LLDLLLDLLLLLDLLLDLLLL', 'KKKKKKKKKKKKKKKKKKKKK', '.....DDLLLLLLLLL.....', '....DDLLLLLLLLLLL....', '....DDLLLLLLLLLLL....', '....DDLLKKKLLKKKL....', '....DDLLLLLLLLLLL....', '....DDLLLLLLLLLL.....', '.....DDLLLLKKKL......', '......DDLLLLLL.......', '.......DDLLL.........'] };
HEAD.gama = HEAD.ungai = { n: [2, 3], r: ['....', '....', '....'] };
HEAD.karakuri = HEAD_KARAKURI;
Object.assign(BODY_OF, {
  jizo:     { top: [L_, D_], leg: ['bare', L_, D_, 4], arm: [L_, D_, 4], skin: L_, stone: 1, staff: 1, blade: 34 },
  gama:     { top: [L_, D_], leg: ['bare', L_, D_, 4], arm: [L_, D_, 3], skin: L_, toad: 1, blade: 22 },
  karakuri: { top: [CHECK(R_, W_), 0], leg: ['hak', D_, K], arm: [CHECK(R_, W_), D_, 3.4], skin: L_, doll: 1, sash: K },
  ungai:    { top: [L_, D_], leg: ['bare', L_, D_, 3], arm: [L_, D_, 2.8], skin: W_, mirror: 1, hover: 9 },
});

/* ---------- the chiefs: ten names, ten shapes ---------- */
const tint = (r, m) => r.map(l => l.replace(/[KDLWR]/g, c => m[c] || c));
/* 岩鉄: boulders that got up; his head is one of them (see crag in sprites.js) */
HEAD.gantetsu = HEAD.gantetsu2 = { n: [2, 3], r: ['....', '....', '....'] };
/* 玄斎, 白蔵, 円海: their heads are drawn with their bodies (moonlit, giant and monk in sprites.js) */
for (const id of ['gensai', 'hakuzo', 'enkai']) HEAD[id] = HEAD[id + 2] = { n: [2, 3], r: ['....', '....', '....'] };
HEAD.sayo = { n: HEAD.kitsune.n, eye: HEAD.kitsune.eye, r: tint(HEAD.kitsune.r, { W: 'D', L: 'K', K: 'W' }) };
HEAD.osumi = { n: HEAD.yuki.n, eye: HEAD.yuki.eye, r: [...HEAD.yuki.r.slice(0, 16), ...Array.from({ length: 18 }, (_, i) => i < 12 ? 'DLDDD...........' : i < 16 ? 'DLDD............' : '.DD.............')] };
/* 朱羅: an 阿修羅. Three faces under one knot of hair */
HEAD.shura = { n: [10, 17], eye: [[7, 11], [12, 11]], r: ['.........DDD.........', '........DDDDD........', '........DDDDD........', '.........RRR.........', '.......DDDDDDD.......', '......DDDDDDDDD......', '..DDDDDDDDDDDDDDDDD..', '.DDDDDRRRRWRRRRDDDDD.', '.LLDDDWWWWWWWWWDDDLL.', '.LLLLDWDDWWWDDWDLLLL.', '.KLLLDWWWWWWWWWDLLLK.', 'LLLLLDWKKWWWKKWDLLLLL', '.LLLLDWWWWWWWWWDLLLL.', '.KKLLDWWWWLWWWWDLLKK.', '.LLLLDWWWWWWWWWDLLLL.', '..LLLDLWWRRRWWLDLLL..', '.......LWWWWWL.......', '........LWWWL........'] };
HEAD.shura2 = { ...HEAD.shura, r: tint(HEAD.shura.r, { W: 'R', L: 'R', R: 'W' }) };
/* 宗十: a 面霊気, old masks that have learned to walk. Behind the last one there is nobody */
HEAD.soju = { n: [8, 23], eye: [[5, 15], [10, 15]], r: ['.....KDDD........', '.....KDDDD.......', '.....KDDDD.......', '.....KDDDDD......', '.....KDDDDD......', '......KDDDD......', '......KDDDDD.....', '......KDDDDD.....', '....DDDDDDDDD....', '...RRRRRRRRRRR...', '..DDWWWWWWWWWDD..', '..DWWWWWWWWWWWD..', '..DWDDDWWWDDDWD..', '..DWWWWWWWWWWWD..', '..DWWWWWWWWWWWD..', '..DWKKKWWWKKKWD..', '..DWWWWWWWWWWWD..', '..DWWWWWWWWWWWD..', '..DDWWWWLWWWWDD..', '...DWWWRRRWWWD...', '...DDWWWRWWWDD...', '....RWWWWWWWR....', '....RRLWWWLRR....', '....R.RRRRR.R....'] };
HEAD.soju2 = { n: [8, 17], r: ['....LWWWWWWL.....', '..LWWWWWWWWWWL...', '.LWWWWWWWWWWWWL..', '.WWWWWKKKKKWWWW..', 'LWWWKKKKKKKKKWWL.', 'LWWKKKKKKKKKKKWL.', 'LWWKKKKKKKKKKKWW.', 'WWWKKKKKKKKKKKWW.', 'WWWKKKKKKKKKKKWW.', 'WWWKKKKKKKKKKKWW.', 'WLWKKKKKKKKKKKWW.', 'WLWKKKKKKKKKKWWL.', 'WLWWKKKKKKKKKWW..', 'WLWWWKKKKKKKWWW..', 'WL.WWWKKKKKWWLW..', 'WL..WWWWWWWW.LW..', '.L...LWWWWL...L..', '.L............L..'] };
HEAD.kage2 = { n: HEAD.ronin.n, eye: HEAD.kage.eye, r: HEAD.kage.r.map((l, y) => [...l].map((c, x) => x > 10 + (y % 3) ? HEAD.ronin.r[y][x] : c).join('')) };
/* 黒鋼: nobody is inside. The breastplate is the face */
HEAD.kurogane = { n: [2, 3], r: ['....', '....', '....'] };
HEAD.kurogane2 = HEAD.kurogane;
Object.assign(BODY_OF, {
  gantetsu: { top: [D_, K], leg: ['bare', L_, D_, 4.4], arm: [L_, D_, 4], skin: L_, rock: 1, k: 1.4, blade: 43, wp: 'beam', blunt: 1 },
  gensai:   { top: [D_, K], leg: ['hak', L_, D_], arm: [D_, K, 3.2], skin: W_, own: 1, moon: 1, k: 1.2, wp: 'nito' },
  hakuzo:   { top: [W_, L_], leg: ['bone', W_, L_, 1.5], arm: [W_, L_, 2], skin: W_, own: 1, giant: 1, k: 1.28, wp: 'bone', flag: 1 },
  sayo:     { top: [D_, K], leg: ['hak', R_, D_], arm: [D_, K], skin: D_, tails: { c: W_, tip: R_, n: 9 }, sash: R_, fire: 1 },
  osumi:    { top: [W_, L_], leg: ['hak', W_, L_], arm: [W_, L_], skin: W_, float: 1, sash: W_, rope: 1, blade: 28 },
  shura:    { top: [W_, L_], leg: ['bare', W_, L_, 2.8], arm: [W_, L_, 2.7], skin: W_, asura: 1, k: 1.16, blade: 40, wide: 3, straight: 1 },
  enkai:    { top: [W_, L_], leg: ['bare', W_, L_, 4.6], arm: [W_, L_, 5], skin: W_, own: 1, sutra: 1, k: 1.4, wp: 'nagi' },
  soju:     { top: [D_, K], leg: ['hak', D_, D_], arm: [D_, D_, 3], skin: W_, wp: 'nito', k: 1.26, noh: 1 },
  soju2:    { top: [D_, K], leg: ['hak', D_, K], arm: [D_, K, 2.8], skin: W_, wp: 'kusari', k: 1.26, noh: 2, rim: 1 },
  kage2:    { top: [L_, K], leg: ['hak', D_, K], arm: [W_, K], skin: W_, sash: R_, rim: 1 },
  kurogane: { top: [D_, K], leg: ['hak', D_, K], arm: [D_, K, 3.4], skin: D_, own: 1, hollow: 1, k: 1.5, blade: 50, rim: 1 },
});
HEAD.sayo2 = HEAD.sayo; HEAD.osumi2 = HEAD.osumi;
BODY_OF.sayo2 = { ...BODY_OF.sayo, k: 1.08, blaze: 1 }; BODY_OF.osumi2 = { ...BODY_OF.osumi, k: 1.15, camellia: 1 };
BODY_OF.kurogane2 = { ...BODY_OF.kurogane, hollow: 2 };
BODY_OF.gantetsu2 = { ...BODY_OF.gantetsu, rock: 2 };
BODY_OF.gensai2 = { ...BODY_OF.gensai, moon: 2 }; BODY_OF.hakuzo2 = { ...BODY_OF.hakuzo, giant: 2 }; BODY_OF.enkai2 = { ...BODY_OF.enkai, sutra: 2 };
BODY_OF.shura2 = { ...BODY_OF.shura, top: [R_, R_], leg: ['bare', R_, R_, 2.8], arm: [R_, R_, 2.7], skin: R_, asura: 2 };
BODY_OF.kage.rim = 1; for (const k of ['oni', 'umibozu', 'rikishi']) BODY_OF[k].blunt = 1;
/* 朱羅 and 黒鋼, at a man's size (the second pulls his head in: see husk in sprites.js) */
COSTUME.push(as('shura', { wide: 0, straight: 0 }),
  { head: { n: [2, 3], r: ['....', '....', '....'] }, top: [D_, K], leg: ['hak', D_, K], arm: [D_, K, 3.2], skin: D_, own: 1, husk: 1, rim: 1 });
/* ---------- 六文屋: 六兵衛's daughter お文 with a carrying pole, the clerk 九十九 (a marten) with a long abacus, and 千両, a money chest that has come to life ---------- */
Object.assign(HEAD, {
  ofumi: { n: [7, 13], r: ['..DD......DD....', '.DDDD.RR.DDDD...', '.DLLDRRRRDLLD...', '.DLLLRRRLLLLD...', '..LLLLRLLLLL....', '.LLLLLWWLLLLL...', '.LLLDDWWDDLLLL..', 'LLLDDDWWDDDDLL..', 'LLDWWDWDWWDDL...', 'LLDWKDWDWKDDL...', 'LLLDDDWWWDDDWW..', '.LLLLWWWWWKKWW..', '.LRRWWWWWWWWW...', '..LLWWWWRRW.....', '....LWWWW.......'] },
  tsukumo: { n: [7, 13], r: ['..LL......LL....', '.LWWL....LWWL...', '.LWWLLLLLLWWL...', '..LLLLLLLLLL....', '.LLLWWWWWWLLL...', '.LLWWWWWWWWLL...', '.LWKKKKWKKKKW...', '.LWKWWKKKWWKW...', '.LWKWKKWKWKKWW..', '.LWWKKWWWKKWWWW.', '.LLWWWWWWWWWWKK.', '..LLWWWWWKKKWW..', '..LLLWWWWWWW....', '....LLWWW.......'] },
  senryo: { n: [2, 3], r: ['....', '....', '....'] },
});
Object.assign(BODY_OF, {
  ofumi:   { top: [W_, L_], leg: ['bare', D_, D_, 3], arm: [L_, D_, 3], skin: D_, sash: R_, rope: 1, apron: 1, brush: [L_, D_, 5.5, 26], wp: 'tenbin', k: .94, blunt: 1 },
  tsukumo: { top: [STRIPE(D_, L_), 0], leg: ['hak', L_, D_], arm: [STRIPE(D_, L_), D_], skin: L_, sash: R_, brush: [W_, D_, 3.6, 34], wp: 'soroban', blade: 38, blunt: 1 },
  senryo:  { top: [L_, D_], leg: ['bare', L_, D_, 2.6], arm: [L_, D_, 2.4], skin: W_, coffer: 1, wp: 'bite', blunt: 1 },
});
/* the three of them again, for the ronin to wear: a paper box with a lid for a hood, and two disguises */
COSTUME.push(
  suit({ n: [11, 14], r: ['....LDDLLLLLLLLLLLDDL....', '..LLLDDLLLLLLLLLLLDDLLL..', '.LLLLDDWWWWLLLWWWWDDLLLL.', 'LLLLLDDWWKKLLLWWKKDDLLLLL', 'LLLLLDDWWKKLLLWWKKDDLLLLL', 'LLLLLDDWWWWLLLWWWWDDLLLLL', 'DDDDDDDDDDDDDDDDDDDDDDDDD', '..LDKWWKKWWKKWWKKWWKKDL..', '..LDKKKKKKKKKKKKKKKKKDL..', '..LDKKKKWWWWWWWWWKKKKDL..', '..LDKKKKWWWKWWWKWKKKKDL..', '..LDKKKKWWWKWWWKWKKKKDL..', '..LDKKKKWWWWWWWWWKKKKDL..', '..LDKKKKKWWWWWWWKKKKKDL..', '..LDKKKKKKKKKKKKKKKKKDL..', '..LDDDDDDDDDDDDDDDDDDDL..'] }, L_, D_, { crate: 1, own: 1, arm: [W_, L_, 2.8], skin: W_, leg: ['bare', W_, L_, 3] }),
  as('tsukumo', { abacus: 1 }), as('ofumi'),
  /* 目吉 of the 賭場: his robe thrown open over bleached cloth */
  suit({ n: [7, 16], r: ['....LWWWWWWW....', '..LWWWWWWWWWWW..', '.LWWWWWWWWWWWWW.', 'RRWRRRWRRRWRRRW.', 'RRRRWRRRWRRRWRR.', 'R.LWWWKKKKKWWWW.', 'RRLWWKWWRWWKWWW.', 'R.LWWKWRRRWKWWW.', '..LWWKWWRWWKWWW.', '.LLWWWKKKKKWWWW.', 'LLLWWWWWWWWWWWW.', 'LLLWKKKWWWKKKWW.', '.LLWWWKWWWKWWWW.', '.LLWWWWWWWWWWWW.', '..LLWWWWKKKKWW..', '...LLWWWWWWWW...', '.....LLWWW......'] }, D_, K, { top: [(x, y) => x > 1 ? md(y, 3) ? W_ : L_ : DICE(x, y), 0], arm: [W_, L_, 3.2], skin: W_, leg: ['hak', D_, D_], sash: R_ }));
/* てるてる坊主 */
COSTUME.push(suit({ n: [8, 16], r: ['.....WWWWWW.....', '...WWWWWWWWWW...', '..WWWWWWWWWWWW..', '.LWWWWWWWWWWWWW.', '.LWWWWWWWWWWWWW.', 'LLWWWWWWWWWWWWWW', 'LLWWWWWKKWWWKKWW', 'LLWWWWWKKWWWKKWW', 'LLWWWWWWWWWWWWWW', 'LLWWWWWWWWWWWWWW', '.LLWWWWKWWWKWWW.', '.LLWWWWWKKKWWWW.', '..LLWWWWWWWWWW..', '...LLWWWWWWWW...', '.....LLWWWW.....', '......LWWW......'] }, W_, L_, { own: 1, teru: 1, leg: ['bare', W_, L_, 2.4], arm: [W_, L_, 3] }));
/* 黒子, 飛脚, 案山子 */
COSTUME.push(
  suit({ n: [7, 11], r: ['.....DDDDDD.....', '...DDDDDDDDDD...', '..DDDDDDDDDDDD..', '..DDDLLLLLLLLL..', '.DDDDLKLLKLLKL..', '.DDDDLLLKLLKLL..', '.DDDDLKLLKLLKL..', '.DDDDLLLKLLKLL..', '.DDDDLKLLKLLKL..', '..DDDLLLKLLKLL..', '...DDLKLLKLLK...', '...DDLLLKLLKL...', '....DLKLLKLLK...'] }, D_, K, { leg: ['hak', D_, K], skin: W_, sash: K, ft: { c: D_ }, rim: 1 }),
  suit({ n: [7, 13], r: HAIR.map((r, i) => i === 4 ? 'WWDDDDDKDDDD....' : i === 5 ? '.WWWRWWRWWRWW...' : i === 6 ? 'WWWWWRWWRWWRW...' : r) }, D_, K, { box: 1, leg: ['bare', W_, L_, 3], arm: [D_, K, 3.4], skin: W_, sash: R_ }),
  suit({ n: [10, 12], r: [...HEAD.ronin.r.slice(0, 7), '.....LLWWWWWWW.......', '.....LWKKWWKKW.......', '.....LWKKWWKKW.......', '.....LWWWWWWWW.......', '......LKWKWKW........', '.......LKKKW.........'] }, L_, D_, { top: [(x, y) => x > 0 && x < 6 && y > -13 && y < -7 ? CHECK(R_, W_)(x, y) : x < -1 && y > -9 ? D_ : L_, 0], leg: ['hak', (x, y) => x > 3 && x < 9 && y > 7 && y < 13 ? R_ : x < -5 && y > 5 && y < 11 ? W_ : D_, D_], skin: W_, sash: K, straw: 1, crow: 1 }));
