'use strict';
/* More heads and bodies: the ronin's wardrobe (order matches the lists in gear.js) and six more opponents. */
const HAIR = ['.DD.............', 'DDKD............', '.DDDDDDDD.......', '..DDKDDDDDD.....', '..DDDDDKDDDD....', '..DDDDDDDDKDD...', '..DDDLDDDWWDD...', '..DDLLWWWWWWW...', '..DLLWWWWWWW....', '..DLLWKKWWKK....', '..DLLWWWWWWWW...', '...LLLWWWWWW....', '....LLLWKKW.....', '.....LLLWW......'];
/* the wanderer's own face: dot for dot the one under the 編笠 (HEAD.ronin). Whatever sits on the head, this is what looks out from under it. HAIR above keeps the face of other people */
const FACE = ['..DDKKKKKKKKK...', '..DDLLWWKWWKW...', '...DLLWWWWWWWW..', '...LLLWWWWWWW...', '....LLLWWKKW....', '.....LLLWWW.....'], HERO = [...HAIR.slice(0, 6), '..DDDLDDDDDDD...', '..DDLLDDDWDDD...', '..DDLLKKKWKKK...', ...FACE.slice(1)];
const BASKET = ['.....LLLLL......', '...LLWWLWWLL....', '..LLWLLWLLWLL...', '..LWLLWLLWLLL...', '.LLLWLLWLLWLLL..', '.LWLLWLLWLLWLL..', '.LLWLLWLLWLLWL..', '.LWLLKKKKKKKLL..', '.LLWKWWKKWWKWL..', '.LLLWLLWLLWLLL..', '.LWLLWLLWLLWLL..', '..LLWLLWLLWLL...', '..DDDDDDDDDDD...', '....LLWWW.......'];
Object.assign(HEAD, {
  /* 着せ替え */
  g4: { n: HEAD.ronin.n, r: HEAD.ronin.r.map((r, i) => i < 6 ? r.replace(/W/g, 'D') : r) },
  g5: { n: [7, 13], r: HERO },
  g6: { n: [7, 13], r: ['..WW.....WW.....', '..WRW...WRRW....', ...HERO.slice(2)] },
  g7: { n: [7, 12], r: [
    '...W.......W....', '...WW.....WW....', '.DDDWWDDDWWDD...', 'DDKDDDDDDDDDDD..', '.DDRRRRRRRRRRD..', '.DDRKKRRRRKKRR..', '.DDRRWKRRRWKRR..',
    '.DDRRRRRKRRRRR..', '.DDRRKKKKKKKRR..', '..DRWWKWKWKWWR..', '..DDRRKKKKKRR...', '...LLRRRRRR.....', '.....LLWW.......'] },
  g8: { n: [7, 14], r: [
    '...DDDD.........', '..DDLDDD........', '..DLDDDDD.......', '..DLDDDDD.......', '..DDLDDDDD......', '..DDDDDDDD......', '.WWWWWWWWWWW....',
    '..DDDDDDDDDD....', ...HERO.slice(7)] },
  g9: { n: [7, 12], r: [
    '....DDDDDD......', '..DDDDDDDDDD....', '.DDDLDDDDDDDD...', '.DDLDDDDDDDDD...', 'RRRRRRRRRRRRRR..', 'RDRDDDDDDDDDDD..', 'R.DDKKKKKKKKK...',
    'R.DDLLWWKWWKW...', '..DDDDDDDDDDDD..', '..DDDDDLDDDDDD..', '...DDDDDDDDDD...', '....DDDDDDD.....', '.....DDDDD......'] },
  g10: { n: [8, 13], r: BASKET },
  g11: { n: HEAD.gasha.n, r: HEAD.gasha.r.map((r, i) => i < 3 ? r.replace(/W/g, '.') : r) },
  g14: { n: [9, 12], r: ['........WWW........', '......WWWWWWW......', '....WWWWWWWWWWW....', '..WWWWWWWWWWWWWWW..', '.LWWLLWWWWLLWWWWLL.', 'LLLLLLLWLLLLLLLLLLL', 'KKKKKKKKKKKKKKKKKKK', ...HEAD.ronin.r.slice(7).map(r => r.slice(1, 20))] },
  g15: { n: [8, 14], r: ['.....DDDDDD.....', '...DDWWWWWWDD...', '..DWWLLLLLLWWD..', '.DWLLLLLLWWLLWD.', '.DWLLLLLWWLLLWD.', 'DWLLLLLWWLLLLLWD', 'DWLLKKLLLLKKLLWD', 'DWLLKKLLLLKKLLWD', 'DWLWWLLLLLLLLLWD', 'DWWWLLLLLLLLLLWD', '.DWLLLLKKKLLLWD.', '.DWLLLLLLLLLLWD.', '..DWWLLLLLLWWD..', '...DDWWWWWWDDR..', '.....DDDDDD.RR..'] },
  /* 新しい敵 */
  ashigaru: { n: [7, 12], eye: [[6, 7], [10, 7]], r: [
    '......LL........', '....LLLWLL......', '..LLLLRRLLLL....', 'LLLLLLRRLLLLLLL.', 'KKKKKKKKKKKKKKK.', '..DDDKKKKKKKK...', '..DDLLWWWWWWW...',
    '..DDLWKKWWKK....', '..DLLWWWWWWWW...', '...LLWWWWWWW....', '...RLLLWKKW.....', '....RRRRRR......', '.....LLWW.......'] },
  tsuji: { n: [8, 13], eye: [[5, 8], [9, 8]], r: BASKET },
  neko: { n: [7, 12], eye: [[4, 6], [10, 6]], r: [
    '.DD.........DD..', '.DRD.......DRD..', '.DRRD.....DRRD..', '.DLLLLDLDLLLLD..', 'DLLLLLDLDLLLLL..', 'DLLLLLLLLLLLLL..', 'DLLWWKLLLLWKWL..',
    'DLLWKKLLLLKKWL..', 'DLLLLLLWWWWWLL..', 'WWWLLLWWRRWWWWW.', '.DLLLLWKWKWKW...', '..DLLLLWWWWW....', '...DDLLLLL......'] },
  yuki: { n: [7, 13], eye: [[7, 7], [11, 7]], r: [
    '....DDDDDDD.....', '..DDLLDDDDDDD...', '.DLLDDDDDDDDDD..', '.DLDDDDWWDDDDD..', 'DDLDDDWWWWWDDD..', 'DLDDDWWWWWWWDD..', 'DLDDDWWWWWWWW...',
    'DLDDLWWKKWWKK...', 'DLDDLWWWWWWWW...', 'DLDDLWWWWWWWW...', 'DLDDLLWWWRRW....', 'DLDDDLLWWWW.....', 'DLDDD.LLWW......', 'DLDDD..LWW......',
    'DLDDD...........', 'DLDDD...........', 'DLDD............', '.DDD............', '.DD.............'] },
  nyudo: { n: [8, 14], eye: [[7, 7]], r: [
    '.....WWWWW......', '...LLLWWWWWW....', '..LLLLLLLLLLL...', '..LLLLLLLLLLLL..', '.LLLLKKKKKKLLL..', '.LLLKWWWWWWKLL..', 'DLLLKWWKKWWKLL..',
    'DLLLKWWKKWWKLL..', 'DDLLLKWWWWKLLL..', '.DLLLLKKKKLLLL..', '.DLLLLLLLLLLLL..', '.DDLLKKKKKKKL...', '..DLLKWWWWWKL...', '..DDLLLLLLLL....', '....DDLLLL......'] },
  musha: { n: [9, 16], eye: [[7, 10], [12, 10]], r: [
    '.W.............W.', 'WW.............WW', 'WWW...........WWW', '.WWWW..RRR..WWWW.', '..WWWWWWRWWWWWW..', '....WWWWRWWWW....', '...DDDDDRDDDDD...', '..DDLDDDRDDDLDD..',
    '.RRRRRRRRRRRRRRR.', 'RRDKKKKKKKKKKKKK.', 'RDRDKLWWKKLWWKK..', 'DRDRKKKKKKKKKKK..', 'RDRDRRRRRRRRRRR..', 'DRDRRKWKWKWKWRR..', '.DRDRRKKKKKKRR...', '..DRDRRRRRRRR....', '.....DDDDDD......'] },
});
Object.assign(BODY_OF, {
  ashigaru: { top: [D_, D_], leg: ['bare', L_, D_, 3], arm: [W_, L_], skin: W_, plate: 1, wp: 'yari' },
  tsuji:    { top: [D_, D_], leg: ['hak', D_, D_], arm: [D_, D_], skin: W_, sash: R_ },
  neko:     { top: [R_, R_], leg: ['bare', L_, D_, 2.8], arm: [L_, D_, 2.8], skin: L_, tails: { c: L_, tip: W_, n: 2 }, blade: 24 },
  yuki:     { top: [W_, L_], leg: ['hak', W_, L_], arm: [W_, L_], skin: W_, float: 1, sash: L_ },
  nyudo:    { top: [D_, D_], leg: ['hak', L_, D_], arm: [L_, D_, 4], skin: L_, beads: 1, staff: 1, k: 1.2, blade: 40 },
  musha:    { top: [R_, D_], leg: ['hak', D_, D_], arm: [R_, D_], skin: D_, plate: 1, k: 1.1, wp: 'nito' },
});

/* cloth: a colour, or a pattern given the distance from the hip */
const md = (a, n) => ((Math.floor(a) % n) + n) % n;
const CHECK = (a, b) => (x, y) => md(x / 3, 2) === md(y / 3, 2) ? a : b, STRIPE = (a, b, n = 4) => x => md(x, n) < n / 2 ? a : b, BAND = (a, b, n = 6) => (x, y) => md(y, n) < n / 2 ? a : b;
const SCALE = (a, b) => (x, y) => md(x + (md(y / 4, 2) ? 2 : 0), 5) <= md(y, 4) ? a : b, DOTS = (a, b) => (x, y) => md(x + (md(y / 4, 2) ? 3 : 0), 6) < 2 && md(y, 4) < 2 ? a : b;
/* small dice, the one with its red pip, the two with black ones */
const DICE = (x, y) => { const u = md(x + (md(y / 7, 2) ? 4 : 0), 8), v = md(y, 7); return u > 4 || v > 4 ? D_ : md(x / 8 + y / 7, 2) ? u === 2 && v === 2 ? R_ : W_ : u === v && (u === 1 || u === 3) ? K : W_ };
/* 矢絣: arrow feathers, every other column upside down */
const YABANE = (x, y) => { const u = md(x + 2, 5), l = md((x + 2) / 5, 2), c = u === 0 || u === 3 ? 1 : 0; return u === 4 ? K : md(l ? y + c : y - c + 4, 7) < 4 ? W_ : R_ };
const ROBE = [[W_, L_], [D_, D_], [R_, R_], [L_, D_], [CHECK(W_, D_), 0], [STRIPE(W_, D_), 0], [SCALE(R_, W_), 0], [DOTS(R_, W_), 0], [BAND(R_, W_), 0], [CHECK(R_, D_), 0], [DOTS(W_, D_), 0], [(x, y) => y < -9 ? R_ : W_, 0], [(x, y) => { const a = Math.abs(x + 1), c = Math.abs(y + 9); return md(a + c, 6) === 0 || a === 0 || c === 0 || a === c ? W_ : D_ }, 0], [DICE, 0], null, [YABANE, 0], [D_, K], [(x, y) => x > -2 ? md(x, 4) < 2 ? R_ : W_ : D_, 0],
  [(x, y) => md(Math.floor((x + y + 60) / 5) + Math.floor((x - y + 60) / 5), 2) ? K : W_, 0], [(x, y) => md(x, 4) === 0 && md(y, 4) < 2 ? W_ : D_, 0], [R_, D_], [R_, D_], [W_, L_], [W_, L_],      // 曲芸師, 火消し, 令嬢, 猛獣使い, 海の王, 料理人
  [D_, K], [D_, D_], [W_, L_], [R_, D_], [W_, L_], [W_, L_], [D_, K], [D_, D_], [W_, L_], [D_, K]];      // the robes sewn only at 仕立屋
/* a scatter that is the same every time */
const SPECK = (x, y) => md(x * 73 + y * 151 + x * y * 31, 97);
const HAKAMA = [D_, W_, R_, L_, STRIPE(D_, L_), CHECK(D_, L_), STRIPE(R_, W_), (x, y) => y > 10 ? R_ : D_, (x, y) => y > 8 && md(x + y, 6) < 3 ? W_ : D_, , L_, W_, STRIPE(R_, W_), W_, STRIPE(W_, K), SCALE(R_, K), (x, y) => md(Math.floor(x / 2) + Math.floor(y / 2), 2) ? W_ : D_,
  /* sewn only at 仕立屋. For these y is counted from the ground (0) upwards (negative), so a hem stays a hem in every stance */
  D_, (x, y) => y === -9 || y === -10 ? W_ : R_, D_, (x, y) => SPECK(Math.floor(x / 2), Math.floor(y / 2)) < (y > -6 ? 62 : y > -10 ? 34 : y > -15 ? 14 : 4) ? md(Math.floor(x / 2) + Math.floor(y / 2) * 2, 3) ? W_ : R_ : D_,
  (x, y) => -y < [0, 10, 18][Math.min(2, BLOOD)] + [0, 2, 3, 1, 0, 1][md(x, 6)] * (BLOOD ? 1 : 0) ? R_ : W_, D_, (x, y) => SPECK(x, y) < 5 ? W_ : Math.abs(x * .7 - y - 13) < 3 && md(x + y, 2) ? L_ : D_, (x, y) => y < -15 ? R_ : y < -8 ? W_ : CHECK(D_, L_)(x, y), R_];
/* cloth cut to order by お絹: a weave and two colours packed into one number (see CLOTH in gear.js). It hangs in the last place of each list */
const GRID = (a, b) => (x, y) => md(x, 6) === 0 || md(y, 6) === 0 ? b : a, SLANT = (a, b) => (x, y) => md(x + y, 6) < 3 ? a : b;
const DYE = [W_, D_, R_, L_], WEAVE = [null, CHECK, (a, b) => STRIPE(a, b, 6), BAND, SCALE, DOTS, GRID, SLANT];
const clothOf = n => { const a = DYE[n >> 3 & 3], b = DYE[n >> 5 & 3], w = WEAVE[n & 7]; return w && a !== b ? [w(b, a), 0] : [a, a === W_ ? L_ : a === L_ ? D_ : a] };
/* the ground colour of each robe and hakama. A new colour changes places with it, so a pattern stays a pattern */
const BASECLOTH = [[W_, D_, R_, L_, D_, D_, R_, W_, R_, R_, D_, R_, D_, D_, 0, R_, D_, D_, W_, D_, R_, R_, W_, W_, D_, D_, W_, R_, W_, W_, D_, D_, W_, D_], [D_, W_, R_, L_, D_, D_, R_, D_, D_, 0, L_, W_, R_, W_, W_, R_, W_, D_, R_, D_, D_, W_, D_, D_, R_, R_]], DYED = [0, W_, R_, D_, L_];
const groundOf = (k, G) => BASECLOTH[k][G[2 + k]] || DYE[G[8 + k] >> 3 & 3];
const redo = (c, k, G) => { const t = DYED[SEW(G)[k * 3]], g = groundOf(k, G), f = Array.isArray(c) ? c[0] : c; if (!t || t === g) return c; const n = typeof f === 'function' ? (x, y) => { const v = f(x, y); return v === g ? t : v === t ? g : v } : t; return Array.isArray(c) ? [n, typeof n === 'function' ? 0 : t === W_ ? L_ : t === L_ ? D_ : t] : n };
const robeOf = G => redo(ROBE[G[2]] || clothOf(G[8] | 0), 0, G), hakamaOf = G => redo(HAKAMA[G[3]] || clothOf(G[9] | 0)[0], 1, G);
const SCARF = [{ c: [R_, R_] }, { c: [W_, W_] }, { c: [D_, D_] }, { c: [R_, W_] }, { c: [W_, D_] }, { c: [R_, R_], len: .5 }, { c: [R_, R_], len: 1.35 }, { c: [R_, W_], two: 1 }, { c: [L_, L_] }, null, { c: [R_, W_, R_, D_], len: 1.35, two: 1 }, { c: [W_, W_, L_], len: 1.2, two: 1 }, { neck: 'beads' }, { neck: 'rope' }, { neck: 'bib' }, { neck: 'ruff' }];
const FEET = [{ c: W_ }, { c: R_ }, { c: D_ }, { c: L_, geta: 1 }, { c: R_, geta: 1 }, { c: W_, band: W_ }, { c: W_, band: R_ }, { c: D_, band: L_ }, { c: D_, boot: 1 }, { c: D_, boot: 1, peg: 1 }, { c: R_, curl: 1 }];

/* ---------- five more: 僧兵, 忍, 岡っ引き, 琉球の武人, 鎖鎌の野伏 ---------- */
Object.assign(HEAD, {
  sohei: { n: [7, 13], eye: [[7, 6], [11, 6]], r: [
    '....WWWWWWW.....', '..WWWWWWWWWWW...', '.LWWWWWWWWWWWW..', '.LWWLWWWWWWWWW..', 'LWWLLLLLLLLLLW..', 'LWWLWWWWWWWWWW..', 'LWWDWWKKWWKKWD..', 'LWWDWWWWWWWWWD..', 'LWWWLLLLLLLLLW..',
    'LWWWWWWWWWWWWW..', '.LWWWLWWWWWWW...', '.LLWWWLLWWWW....', '..LLWWWWWWW.....', '.LLLWWWWWWWW....'] },
  shinobi: { n: [7, 12], eye: [[6, 6], [10, 6]], r: [
    '....DDDDDD......', '..DDDDDDDDDD....', '.DDDDDDDDDDDD...', '.DDDDDLLLLLLD...', '.DDDDLWWKWWWLD..', '.DDDDKKKKKKKKD..', '.DDDWWKKWWKKWD..', '.DDDDWWWWWWWDD..', 'RDDDDDDDDDDDDD..', 'RRDDDDDDKDDDDD..',
    'R.DDDDDDDDDDD...', '...DDDDDDDDD....', '....DDDDDD......'] },
  okappiki: { n: [7, 13], eye: [[6, 9], [10, 9]], r: HAIR.map((r, i) => i === 6 ? '.RRRRRRRRRRRR...' : i === 7 ? 'R.DLLWWWWWWW....' : r) },
  ryukyu: { n: [7, 14], eye: [[6, 8], [10, 8]], r: [
    '....DD..........', '...DDDD.........', '...DKDDDDD......', '..DDDDDDDDDD....', '.RRRRRRRRRRRR...', '.RWRWRWRWRWRR...', 'RRRRRRRRRRRRR...', 'R.DLLWWWWWWWW...', 'R.DLLWKKWWKKW...', '..DLLWWWWWWWWW..', '...LLWWWWWWWW...',
    '...LDDDDDDDD....', '....DDWKKWD.....', '.....DDDDD......', '......DDD.......'] },
  kusari: { n: [8, 13], eye: [[7, 7], [11, 7]], r: [
    '..D..DD..D......', '.DDDDDDDDDD.D...', 'DDKDDDDDDDDDD...', '.DDDDKDDDDDDDD..', 'DDDDDDDKDDDDD...', 'DDDDDDDDDDDDD...', '.DDDLWWWWWWWW...', 'DDDLLWKKWWKKW...', '.DDLLWWWWWWWWW..', '.DDRRRRRRRRRRR..',
    'DD.RRRRKRKRRR...', '.D..RRRRRRRR....', '....RRRRRRR.....', '.....LRRR.......'] },
});
Object.assign(BODY_OF, {
  sohei:    { top: [W_, L_], leg: ['hak', D_, D_], arm: [D_, D_, 3.8], skin: W_, beads: 1, sash: L_, wp: 'nagi', k: 1.06 },
  shinobi:  { top: [D_, D_], leg: ['hak', D_, D_], arm: [D_, D_], skin: W_, sash: R_, wp: 'kunai' },
  okappiki: { top: [STRIPE(L_, D_), 0], leg: ['bare', D_, D_, 3], arm: [STRIPE(L_, D_), D_], skin: W_, sash: R_, wp: 'jitte' },
  ryukyu:   { top: [L_, D_], leg: ['bare', W_, L_, 3], arm: [W_, L_, 3], skin: W_, sash: R_, wp: 'sai' },
  kusari:   { top: [CHECK(D_, L_), 0], leg: ['hak', L_, D_], arm: [W_, L_, 3.2], skin: W_, sash: K, wp: 'kusari' },
});
/* 影: the ronin's own shape without its colours; carries whatever the player carries */
HEAD.kage = { n: HEAD.ronin.n, eye: [[10, 8], [14, 8]], r: HEAD.ronin.r.map((r, i) => i < 6 ? r.replace(/[WL]/g, 'D') : r.replace(/[WL]/g, 'K')) };
BODY_OF.kage = { top: [D_, K], leg: ['hak', K, K], arm: [D_, K], skin: L_, sash: R_ };

/* ---------- six more, each with a shape nobody else has: ろくろ首, 唐傘, 土蜘蛛, 力士, 海坊主, 舞姫 ---------- */
Object.assign(HEAD, {
  rokuro: { n: [7, 13], eye: [[7, 7], [11, 7]], r: [
    '....DDDDD.......', '..DDDDDDDDD.....', 'DDDDDDDDDDDDD...', 'DDRRDDDDDDDDDD..', '.DDDDDDDDDDDDD..', '..DDDWWWWWWWDD..', '..DDWWWWWWWWWD..', '..DDWWKKWWKKW...', '..DDWWWWWWWWW...', '..DDLWWWWWWWWW..', '...DLWWWWRRRW...', '...DLLWWWRRWW...', '....LLWWWWWW....', '.....LWWWW......'] },
  karakasa: { n: [2, 3], r: ['.KK.', '.KK.', '.KK.'] },
  tsuchi: { n: [7, 13], eye: [[7, 7], [11, 7]], r: [
    '...DDDDDDDD.....', '..DDDDDDDDDDD...', '.DDDDDDDDDDDDD..', 'DDDDDDDDDDDDDD..', 'DDDDLWRWWRWDDD..', 'DDDLWWWWWWWWDD..', 'DDDLWWWWWWWWD...', 'DDDLWKKWWKKWW...', 'DDDLWWWWWWWWW...', 'DDDLLWWWWWWWW...', 'DDDLLWKKKKKW....', 'DDDDLLWRRRW.....', 'DDDD.LLWWW......', 'DDD....LW.......'] },
  rikishi: { n: [8, 16], eye: [[7, 10], [11, 10]], r: [
    '.....DDDDD......', '....DDDDDD......', '......DDD.......',
    '....DDDDDD......', '..DDDDDDDDD.....', '.DDDDDKKDDDD....', 'DDDDDDDDDDDDD...', '.DDDDDDDDDDDD...', '..DDWWWWWWWWW...', '.DDWWWWWWWWWWW..', '.DLWWKKWWKKWWW..', '.LLWWWWWWWWWWW..', '.LLLWWWWWWWWWWW.', '.LLLWWWKKKKWWW..', '..LLLWWWWWWWWW..', '..LLLLWWWWWWW...', '....LLLLWWW.....'] },
  umibozu: { n: [2, 3], r: ['....', '....', '....'] },
  maihime: { n: [9, 16], eye: [[9, 10], [13, 10]], r: [
    '.....DDDDDD.......', '....DDDDDDDD......', '.WW..DDDDDD...WW..', '...WRDDDDDDRW.....', '...WDDDDDDDDDDWW..', '..DDDDDDDDDDDDD...', '.RDDDDDDDDDDDDDR..', '.DDDDDDDDDDDDDDD..', '..DDDDWWWWWWWDD...', '...DDWWWWWWWWWD...', '...DDWWWKKWWKKW...', '...DDWWWWWWWWWW...', '...DDLWWWWWWWWWW..', '....DLWWWWWRRW....', '.....LLWWWWWW.....', '......LLWWWW......', '.......LWWW.......'] },
});
Object.assign(BODY_OF, {
  rokuro:   { top: [R_, D_], leg: ['hak', R_, D_], arm: [R_, D_], skin: W_, sash: W_, longneck: 1 },
  karakasa: { top: [L_, D_], leg: ['bare', W_, L_, 3], arm: [W_, L_, 2.6], skin: W_, umb: 1, one: 1, ft: { c: R_, geta: 1 } },
  tsuchi:   { top: [D_, K], leg: ['hak', D_, D_], arm: [R_, D_], skin: W_, sash: R_, spider: 1, wp: 'nito' },
  rikishi:  { top: [W_, L_], leg: ['bare', W_, L_, 5.4], arm: [W_, L_, 4.6], skin: W_, fat: 1, k: 1.12, blade: 26, wp: 'gunbai' },
  umibozu:  { top: [L_, D_], leg: ['bare', L_, D_, 3], arm: [L_, D_, 4.2], skin: L_, dome: 1, k: 1.16, blade: 38, wp: 'ikari' },
  maihime:  { top: [W_, L_], leg: ['hak', R_, D_], arm: [R_, D_, 4], skin: W_, sash: K, skirt: 1, wp: 'fan' },
});

/* ---------- 目 ---------- each foe looks at you in his own way: only the rows round the eyes, by row number; eye is where the red light of the higher ranks goes */
const LOOKS = {
  yuki:     { eye: [[6, 7], [10, 7]], 6: 'DLDDDKWWWWWWK...', 7: 'DLDDLWKKWWKKW...' },      // 切れ長: long and cool, the outer corner lifted
  maihime:  { eye: [[7, 10], [11, 10]], 9: '...DDRKWWWWWWKR...', 10: '...DDWWKKWWKKWW...' },      // 流し目, a touch of red at the corner
  rokuro:   { eye: [[6, 7], [11, 7]], 7: '..DDWWKKWWWKW...', 8: '..DDWKWWKWKWK...' },      // smiling, and that is the worst of it
  okappiki: { eye: [[7, 9], [10, 9]], 8: '..DLLKKKWKKW....', 9: '..DLLWWKWWKW....' },      // じろり: a heavy lid, the pupil already on you
  ryukyu:   { eye: [[7, 8], [10, 8]], 7: 'R.DLLDDDWDDDW...', 8: 'R.DLLWWKWWKWW...' },      // thick straight brows, small steady eyes
  kusari:   { eye: [[6, 7], [9, 7]], 6: '.DDDLKKWWWWKK...', 7: 'DDDLLWKKWKKWW...' },      // にらむ
  rikishi:  { eye: [[5, 11], [10, 11]], 9: '.DDWKKKWWWKKKW..', 10: '.DLWWWWWWWWWWW..', 11: '.LLWWKWWWWWKWW..' },      // thick level brows over two beads: he does not budge
  shinobi:  { eye: [[6, 7], [10, 7]], 5: '.DDDDDDDDDDDDD..', 6: '.DDDKKWWWWWKKD..', 7: '.DDDDWKWWWKWDD..' },      // two slits under the shadow of the iron
  tsuchi:   { eye: [], 6: 'DDDLKKWWWWKKD...', 7: 'DDDLWRKWWKRWW...' },      // red, like the two on the brow
  sohei:    { eye: [[6, 7], [11, 7]], 5: 'LWWLWDDDWWDDDW..', 6: 'LWWDWWWWWWWWWD..', 7: 'LWWDWKKKWWKKKD..' },      // 半眼, as he sits before the altar
  ashigaru: { eye: [[7, 8], [10, 8]], 7: '..DDLKKKWKKW....', 8: '..DLLWWKWWKWW...' },      // the same heavy lids as 岡っ引き
};
for (const id in LOOKS) { const { eye, ...o } = LOOKS[id]; HEAD[id] = { ...HEAD[id], eye, look: 1, r: HEAD[id].r.map((r, i) => o[i] || r) } }

/* 南蛮の剣士 and 海賊: a wide hat with a plume, a tricorne over an eye patch */
{ const far = (n, rows) => rows.map(r => '.'.repeat(n) + r), ALL = FACE;
HEAD.g21 = { n: [12, 14], r: ['...WWWWW................', '.WWWLWWWWW..............', 'WWLWWWLWWWWDDDDDD.......', 'WLW..WWWLWWDDDDDDD......', 'WW.....WWWLWDDDDDD......', 'W........WWRRRRRRR....DD', '....DDDDDDDDDDDDDDDDDDD.', '.DDDDDDDDDDDDDDDDDDDDD..', '....KKKKKKKKKKKKKKKK....', ...far(5, ALL)] };
HEAD.g22 = { n: [10, 14], r: ['......KKKKKKKKKK......', '....KKKKKWWWWKKKKK....', '..KKKKKKWKWKWWKKKKKK..', '.KKKKKKKWWWWWWKKKKKKK.', 'KKKKKKKKKWKWKKKKKKKKKK', 'WKKKKKKKKKKKKKKKKKKKKW', '.WWKKKKKKKKKKKKKKKKWW.', '...WWWWKKKKKKKKWWWW...', '.......WWWWWWWW.......', ...far(3, ['..KKKKKKKKKKK...', '..DDLKKKKWWKW...', '...DLLKKKWWWWW..', '...LLLWKWWWWW...', ...ALL.slice(4)])] };
/* 曲芸師, 火消し, 令嬢, 猛獣使い, 海の王, 料理人 */
HEAD.g23 = { n: [10, 13], r: ['...RRR........DDD....', '..RRRRR......DDDDD...', '.RRRRRRR....DDDDDDD..', '.RR..RRRR..DDDD..DD..', '.R....RRRRRDDDD...D..', 'WW....RRRRRDDDD...WW.', 'WW...WWWWWWWWWWW..WW.', '.....WWWWWWWWWWW.....', ...far(3, ALL.map((r, i) => i === 2 ? '...DLLWWRWWRWW..' : r))] };
HEAD.g24 = { n: [7, 12], r: ['....DDDDDDD.....', '..DDDWDDWDDDD...', '..DDDDDDDDDDDD..', '.DWDDWDDWDDWDD..', '.RRRRRRRRRRRRR..', '.DDDDDDDDDDDDD..', '.DWDDKKKKKKKKD..', '.DDDDLWWKWWKWD..', '.DDWDDDDDDDDDD..', '.WDDDDWDDWDDD...', '.DDDWDDDDDDD....', 'DDWDDDDWDDD.....', 'DDDDDWDDD.......'] };
HEAD.g25 = { n: [12, 12], r: ['.........DDDDDDD........', '........DDDDDDDDD.......', '......RRDDDDDDDDD.......', '.....RRWRRRRRRRRR.......', 'DDD...RRDDDDDDDDD...DDD.', '.DDDDDDDDDDDDDDDDDDDDD..', '....KKKKKKKKKKKKKKKK....', ...far(5, ['DDDDKKKKKKKKK..', 'DDDDLLWWKWWKW..', 'DDDDLLWWWWWWWW.', 'DDDDLLWWWWWWW..', 'DDDDDLLWWKKW...', 'DDDDDLLLWWW....', 'DDDD...........', '.DDD...........', '..DD...........'])] };
HEAD.g26 = { n: [8, 14], r: ['....DDDDDDDDD.....', '....DDDDDDDDD.....', '....DLDDDDDDD.....', '....DLDDDDDDD.....', '....DLDDDDDDD.....', '....DLDDDDDDD.....', '....RRRRRRRRR.....', '.DDDDDDDDDDDDDDD..', '..KKKKKKKKKKKKK...', ...far(1, ALL)] };
HEAD.g27 = { n: [7, 11], r: ['..R...R...R..R..', '..RR..RR.RR.RR..', '...RR.RRRRR.RR..', '..RRRRRRRRRRRR..', '..RRRRWWWRRRR...', '..LLRRWDWRRRR...', '.LLLKKKKKKKKK...', '.LLLLLWWKWWKW...', '.LLLLLWWWWWWWW..', '.LLLLLWWWWWWW...', '.LLLLLLWWKKW....', 'LLLLLLLLWWW.....', 'LLLL............', 'LLL.............', '.LL.....LL......'] };
HEAD.g28 = { n: [7, 13], r: ['....WWWWWWW.....', '..WWWWWWWWWWW...', '.LWWWWWWWWWWWW..', '.LWWWLWWLWWWWW..', '.LLWWLWWLWWWW...', '..LWWLWWLWWW....', '..LWWWWWWWWW....', '..KKKKKKKKKK....', ...ALL] }; }
/* 大銀杏 and 花簪: worn by the ronin too */
HEAD.g16 = { n: [8, 14], r: ['.....WWWWWW.....', '...DDWWWWWWWW...', '..DDWWLLWWWWWW..', '.DDWWLLLLWWWLWW.', '.DDWWLLLLWWWWWW.', 'DDWWWWLLWWWWWWWW', 'DDWWWWWWWWWWWWWW', 'DDWWWKKKWWWKKKWW', 'DDWWKWWWKWKWWWKW', 'DDWWWWWWWWWWWWWW', 'DDLWWWWWWWWWLLWW', '.DDWWWKWWWKWLLW.', '.DDWLWWKKKWWWWW.', '..DDWWWWWWWWWW..', '..RDDWWWWWWWW...', '.RR..WWWWWW.....'] };      // 満月の面
HEAD.g17 = { n: [7, 13], r: ['..RR.RR.........', '.RRRRRRR........', '.RRRWWRRDDD.....', '..RRWWRRDDDDD...', '.RRRRRRRDDDDDD..', '..RRDRRDDKDDDD..', ...HERO.slice(6)] };      // 赤い椿
HEAD.g18 = { n: [7, 17], r: ['.KDDD...........', '.KDDDD..........', '.KDDDD..........', '.KDDDDD.........', '.KDDDDD.........', '..KDDDD.........', '..KDDDDD........', '..KDDDDD........', '..DDDDDDDD......', '.RRRRRRRRRRR....', 'R.DDDDDDDDD.....', ...HERO.slice(7)] };      // 高烏帽子
HEAD.g19 = { n: [7, 19], r: ['.........RR.....', '.......RRRR.....', '......RRRKR.....', '.....RRRKRR.....', '.....RRKRR......', '......KRR.......', ...HERO.slice(1)] };      // 化け狸の葉
HEAD.g20 = { n: [7, 13], r: HERO.map((r, i) => i === 3 ? '..DDDDDDDDD.RR..' : i === 4 ? 'R.DDDDDKDDDDR...' : i === 5 ? 'RRWRRRWRRRWRRRR.' : i === 6 ? '.RRWRRRWRRRWR.R.' : r) };      // ねじり鉢巻
HEAD.g12 = { n: [7, 14], r: [...HEAD.rikishi.r.slice(0, 8), ...HERO.slice(7)] }; HEAD.g13 = { n: [9, 14], r: [...HEAD.maihime.r.slice(0, 8), ...HERO.slice(7).map(r => '..' + r)] };      // the wrestler's topknot and the dancer's pins, over his own face

/* what each foe wears over his cloth. n: 0 behind the body, 1 on the trunk, 2 over the near arm (left out while that arm is raised) */
const KIKKO = (a, b) => (x, y) => { const u = md(x + (md(y / 5, 2) ? 4 : 0), 8), v = md(y, 5); return v === 1 && u > 0 && u < 4 || (v === 0 || v === 2) && u === 2 ? b : a };      // small flowers, scattered
function TRIM(n, B, { b, hip, sh, nk, k, ww, fast, lie, pn, T, nx, ny }) {
  const w = B.trim, [hx, hy] = hip, u = fast ? -5 : ww * .7, P = (p, c, z = 0, f = .3) => b.part(t => t.poly(p, 9), c, z, f), spine = (v, o) => { const m = T(v); return [m[0] + nx * o, m[1] + ny * o] };
  /* 草摺: the plates that hang from the waist */
  const kusa = (list, c, lace) => { if (lie) return; for (const [x, l] of list) { const X = hx + x * k, y = hy - 2, o = u * .4 * (x < 0 ? 1.4 : .6); P([[X - 2.6 * k, y], [X + 2.6 * k, y], [X + 3 * k + o, y + l], [X - 3 * k + o, y + l]], c); for (let j = 3; j < l; j += 3) { b.line(X - 2 * k + o * j / l, y + j, X + 2 * k + o * j / l, y + j, K); b.set(X - k + o * j / l, y + j - 1, lace); b.set(X + k + o * j / l, y + j - 1, lace) } } };
  const crestAt = (p, r = 2.2) => { b.disc(...p, r, W_); b.set(...p, K) };
  if (w === 'nobushi') {
    if (n === 1 && !lie) kusa([[-5, 7], [1, 7], [6, 6]], D_, W_);
    if (n === 2 && !/^(miz|uki)/.test(pn)) { const X = hx + 7, Y = hy + 4 + ww * .4; b.part(t => t.line(X - 2, hy - 3, X, Y - 2, 9, .4), R_); b.part(t => { t.disc(X, Y, 1.7, 9); t.disc(X, Y + 5, 3, 9) }, L_); b.set(X - 1, Y + 4, W_); b.line(X - 1, Y + 2, X + 1, Y + 2, R_) }
  } else if (w === 'kappa') {
    if (n === 1 && !lie) { const p = [[hx - 6, hy - 3], [hx + 6, hy - 3]]; for (let i = 8; i >= -10; i -= 3) p.push([hx + i + u * .4, hy + 7], [hx + i - 1.5 + u * .4, hy + 4]); P(p, L_, D_); for (let i = -6; i < 7; i += 3) b.line(hx + i * .7, hy - 1, hx + i + u * .3, hy + 5, i % 2 ? K : D_); b.line(hx - 5, hy - 3, hx + 5, hy - 3, W_) }
  } else if (w === 'gasha') {
    if (n === 0 && !lie) { const [x, y] = [sh[0] - 3, sh[1] + 7]; b.part(t => t.line(x, y, x - 14, y - 9, 9, .4), L_); for (const i of [0, 2, 4]) b.part(t => t.line(x - 11 - i, y - 7 - i * .65, x - 12 - i, y - 11 - i * .65, 9, .3), i === 2 ? R_ : W_) }
    if (n === 1) kusa([[-4, 10], [2, 5], [6, 8]], D_, R_);
  } else if (w === 'tengu') {
    if (n === 0 && !lie) P([[hx - 6, hy - 4], [hx, hy - 3], [hx - 3, hy + 9], [hx - 5, hy + 7], [hx - 7 + u * .4, hy + 11], [hx - 9 + u * .5, hy + 7], [hx - 12 + u * .6, hy + 9], [hx - 9, hy]], D_, K);      // the skin he sits on
    if (n === 1) { const a = spine(1.05, 4), z = spine(.1, -5); b.part(t => t.line(...a, ...z, 9, 1.3), D_); for (const v of [.2, .55, .9]) b.set(a[0] + (z[0] - a[0]) * v, a[1] + (z[1] - a[1]) * v, W_); for (const v of [.3, .75]) b.part(t => t.disc(a[0] + (z[0] - a[0]) * v, a[1] + (z[1] - a[1]) * v, 1.7, 9), R_) }
  } else if (w === 'kitsune') {
    if (n === 1) { const a = spine(.85, -5), z = spine(.35, -5); for (const v of [0, .5, 1]) b.set(a[0] + (z[0] - a[0]) * v + 2, a[1] + (z[1] - a[1]) * v, R_); if (!lie) { b.part(t => { t.line(hx + 3, hy - 2, hx + 5 + u * .3, hy + 7, 9, .4); t.line(hx + 3, hy - 2, hx + 2 + u * .3, hy + 9, 9, .4) }, W_) } }
  } else if (w === 'ashigaru') {
    if (n === 1) { kusa([[-5, 8], [1, 8], [6, 7]], D_, W_); const m = spine(.55, -1); b.part(t => t.disc(...m, 2.6, 9), R_); b.set(...m, W_) }
  } else if (w === 'tsuji') {
    if (n === 1) { if (!lie) P([[hx - 6, hy - 5], [hx, hy - 5], [hx - 1, hy + 12], [hx - 11 + u, hy + 11]], D_, K, .3); crestAt(spine(.78, -2)) }
    if (n === 2) crestAt([sh[0] + 1, sh[1] + 5], 1.6);
  } else if (w === 'neko') {
    if (n === 2) { b.part(t => t.cap(nk[0] - 4, nk[1] + 1, nk[0] + 4, nk[1] + 2, 1, 1, 9), W_); b.part(t => t.disc(nk[0] + 3, nk[1] + 5, 2, 9), L_); b.line(nk[0] + 2, nk[1] + 6, nk[0] + 4, nk[1] + 6, K); b.set(nk[0] + 2, nk[1] + 4, W_) }
  } else if (w === 'nyudo' || w === 'sohei') {
    const c = w === 'nyudo' ? L_ : D_, e = w === 'nyudo' ? D_ : L_;      // 袈裟: patches sewn into one cloth, from the far shoulder to the waist
    if (n === 1) { const a = spine(1.02, 5), z = spine(.02, -6), q = [spine(1.05, 1), spine(1, 6), spine(.12, 0), spine(-.05, -7), spine(.3, -7)]; P(q, c, 0); for (const v of [.25, .5, .75]) { const m = [a[0] + (z[0] - a[0]) * v, a[1] + (z[1] - a[1]) * v]; b.line(m[0] - 2, m[1] - 2, m[0] + 2, m[1] + 1, e) } if (!lie && w === 'sohei') kusa([[-5, 7], [1, 7], [6, 6]], D_, R_) }
  } else if (w === 'musha') {
    if (n === 1) kusa([[-6, 10], [0, 11], [6, 9]], D_, R_);
    if (n === 2) { const [x, y] = [sh[0] - 1, sh[1] - 1]; P([[x - 5, y - 2], [x + 5, y - 2], [x + 6, y + 11], [x - 6, y + 11]], R_); for (const j of [1, 4, 7, 10]) { b.line(x - 5, y + j, x + 5, y + j, K); for (const i of [-4, -1, 2, 5]) b.set(x + i, y + j - 1, W_) } b.line(x - 4, y - 2, x + 4, y - 2, L_) }
  } else if (w === 'shinobi') {
    if (n === 1) for (let j = 0; j < 4; j++) for (let i = -3; i < 4; i++) if (i + j & 1) { const m = spine(1.02 - j * .055, i); b.set(...m, L_) }      // mail at the neck
    if (n === 0 && !lie) b.part(t => { t.cap(hx - 5, hy - 2, hx - 11 + u, hy + 6, 1, 1.4, 9); t.cap(hx - 5, hy - 2, hx - 8 + u, hy + 9, 1, 1.4, 9) }, R_);
  } else if (w === 'okappiki') {
    if (n === 1 && !lie) { P([[hx - 6, hy - 1], [hx + 6, hy - 1], [hx + 7, hy + 4], [hx, hy + 3], [hx - 9 + u * .3, hy + 8], [hx - 9, hy + 3]], B.top[0]); if (!/^(yo|una|war)/.test(pn)) { const X = hx - 4, Y = hy + 2; b.part(t => { t.cap(X - 2, Y, X + 2, Y, 3, 3, 9) }, L_); b.line(X - 2, Y, X + 2, Y, K); for (const i of [-4, -1, 2]) { b.line(X + i, Y - 1, X + i + 1, Y - 3, W_); b.line(X + i + 1, Y + 1, X + i + 2, Y + 3, W_) } } }
  } else if (w === 'rokuro') {
    if (n === 0 && !lie) { b.part(t => { t.disc(hx - 8, hy - 7, 3.4, 9); t.disc(hx - 8, hy - 1, 3.2, 9); t.cap(hx - 7, hy, hx - 9 + u * .5, hy + 9, 1.4, 1.8, 9) }, W_, L_, .4); b.set(hx - 6, hy - 4, R_) }
  } else if (w === 'sayo') {
    if (n === 2 && !lie) { for (let i = -5; i <= 6; i++) { const y = Math.round(nk[1] + 5 + (1 - (i - .5) ** 2 / 31) * 5); b.set(nk[0] + i, y + 1, K); b.set(nk[0] + i, y, i & 1 ? W_ : L_) } b.part(t => t.disc(nk[0] + 1, nk[1] + 12, 1.6, 9), R_); b.set(nk[0], nk[1] + 11, W_) }      // a court lady's beads
  } else if (w === 'osumi') {
    if (n === 0 && !lie) { b.part(t => { t.poly([[hx - 4, hy - 4], [hx - 13, hy - 9], [hx - 14, hy - 3]], 9); t.poly([[hx - 4, hy - 4], [hx - 14, hy - 2], [hx - 12, hy + 3]], 9); t.cap(hx - 6, hy - 1, hx - 9 + u * .5, hy + 8, 1.2, 1.7, 9) }, W_, L_, .4) }
  } else if (w === 'kage') {
    if (n === 1 && !lie) { b.line(hx - 4, hy - 1, hx - 6 + u * .4, hy + 6, R_); b.line(hx - 2, hy - 1, hx - 3 + u * .3, hy + 3, R_) }
  } else if (w === 'tsuchi') {
    if (n === 1 && !lie) { const m = spine(.95, 4); for (const [i, j] of [[-9, 1], [-9, 7], [-5, 12]]) b.line(m[0], m[1], m[0] + i, m[1] + j, L_); for (const r of [.45, .8]) { b.line(m[0] - 9 * r, m[1] + r, m[0] - 9 * r + 1, m[1] + 7 * r, L_); b.line(m[0] - 9 * r + 1, m[1] + 7 * r, m[0] - 5 * r, m[1] + 12 * r, L_) } }
  }
}
for (const [id, o] of Object.entries({
  nobushi: { trim: 'nobushi', arm: [GRID(L_, D_), D_] }, kappa: { trim: 'kappa' }, gasha: { trim: 'gasha' }, tengu: { trim: 'tengu', cuff: R_ }, kitsune: { trim: 'kitsune', cuff: R_, hem: [W_, 'scale'] }, oni: { bangle: D_ },
  ashigaru: { trim: 'ashigaru', gaiter: D_ }, tsuji: { trim: 'tsuji' }, neko: { trim: 'neko', stripes: D_, top: [KIKKO(R_, W_), 0] }, yuki: { arm: [KIKKO(W_, L_), L_], hem: [D_, 'snow'] }, nyudo: { trim: 'nyudo' }, musha: { trim: 'musha', lace: W_ },
  sohei: { trim: 'sohei', ft: { c: W_, geta: 1 } }, shinobi: { trim: 'shinobi', wrap: L_ }, okappiki: { trim: 'okappiki' }, ryukyu: { top: [KIKKO(L_, R_), D_], wrap: R_, gaiter: D_ }, kusari: { wrap: D_ },
  rokuro: { trim: 'rokuro', arm: [KIKKO(R_, W_), D_], hem: [W_, 'flower'], cuff: W_ }, kage: { trim: 'kage' }, tsuchi: { trim: 'tsuchi', hem: [L_, 'scale'], cuff: W_ }, maihime: { cuff: W_ },
})) Object.assign(BODY_OF[id], o);

/* ---------- 面 ---------- every mask is drawn once, as it sits on the face (n: the neck, as in HEAD), and goes under whatever is on the head */
const MASKS = [null,
  /* 狐: slanted eyes lined in red, a flame on the brow, whiskers, a black nose at the end of the snout */
  { n: [7, 13], low: 1, r: ['..W.......W.....', '..WW.....WW.....', '..WRW...WRW.....', '..WRRW.WRRW.....', '..LWRWWWRWWW....', '..LWWWRWRWWWW...', '..LWWWWRWWWWW...', '..LRRWWWWWRRW...', '..LKKRWWWRKKW...', '..LWRKWWWKRWW...', '..LWWWWWWWWWWWW.', '..LLRRWWWWWWWKK.', '...LLWRWWWRRRK..', '....LLLWWWWW....'] },
  /* 鬼: brows drawn down to the nose, white eyes, wrinkled cheeks, fangs from below */
  { n: [7, 13], low: 2, r: ['.W..........W...', '.WW........WW...', '.LWW......WWL...', '..LWWRRRRWWL....', '..DRRRRRRRRRR...', '..DKKRRRRRKKR...', '..DRKKRDRKKRR...', '..DWWKRRRKWWR...', '..DRWKRRRWKRRR..', '..DDRRRKRKRRRR..', '..DRKKKKKKKKRR..', '..DRWWKWKWKWWR..', '...DWKKKKKKWR...', '....DDRRRRRR....'] },
  /* 鏡: a rim cast in bronze with bosses on it, the light sliding across, whoever looks in looking back */
  { n: [8, 14], low: 2, r: ['.....DDDDDD.....', '...DDLWLLWLDD...', '..DLWKKKKKKWLD..', '.DLKLLLLLWWLKLD.', '.DWKLLLLWWLLKWD.', 'DLKLLLLWWLLWLKLD', 'DWKLKKLLLLKKLKWD', 'DLKLKKLLLLKKLKLD', 'DWKLLLLLLLLLWKWD', 'DLKLLLLLLLLWWKLD', '.DWKLLLKKKLLKWD.', '.DLKWLLLLLLLKLD.', '..DLWKKKKKKWLD..', '...DDLWLLWLDDR..', '.....DDDDDD.RR..'], under: { n: [8, 6], r: ['DWKLLLLLLWWLLKWD', 'DLKLKKLLLLKKLKLD', 'DWKLKKLLLLKKLKWD', 'DLKLLLLLLLLLWKLD', '.DWKLLLKKKLLKWD.', '.DLKWLLLLLLLKLD.', '..DLWKKKKKKWLD..', '...DDLWLLWLDD...'] } },
  /* 満月: seas and craters, and a contented face among them */
  { n: [8, 14], low: 2, r: ['.....WWWWWW.....', '...WWWWWWWWWW...', '..LWWLLWWWWWWW..', '.LWWLDLLWWWLWWW.', '.LWWLLLLWWWWWWW.', 'LLWWWLLWWWWWLLWW', 'LLWWWWWWWWWWLWWW', 'LLWWKKKWWWWKKKWW', 'LLWKWWWKWWKWWWKW', 'LLWWWWWWWWWWWWWW', 'LLLWRRWWWWWWRRWW', '.LLWWKWWWWWKWLW.', '.LLLWWKKKKKWLLW.', '..LLLWWWWWWWWW..', '...RLLLWWWWW....', '..RR..LLLL......'], under: { n: [8, 6], r: ['LLWWWLLWWWWWLLWW', 'LLWWKKKWWWWKKKWW', 'LLWKWWWKWWKWWWKW', 'LLWRRWWWWWWWRRWW', '.LLWWKWWWWWKWLW.', '.LLLWWKKKKKWLLW.', '..LLLWWWWWWWWW..', '....LLLLWWWW....'] } },
  /* ひょっとこ: a dotted cloth knotted behind, one eye wide and one screwed up, the mouth blown out to one side */
  { n: [7, 13], low: 0, r: ['................', '....WWRWWRW.....', '..WWRWWRWWRWW...', '..RWWRWWRWWRW...', 'W.WWRWWRWWRWWW..', '.WWDDDDDDDDDDD..', 'WW.LKKWWWWKKW...', 'W..LWWWWWWWWWW..', '...LKKKWWWWKKW..', '...LKWKWWWKWWW..', '...LKKKWWWWKKKK.', '...LRRWWDWKWWWRR', '....LRWWWDKWWWRR', '.....LLWWWWKKKK.'] },
  /* おかめ: smooth hair parted in the middle, two dabs for brows, cheeks fuller than the face, a small red mouth */
  { n: [7, 13], low: 1, r: ['................', '................', '....KKKKLKKKK...', '...KKKKWWKKKKK..', '..KKKWWWWWWKKK..', '..KKWDDWWWDDWK..', '..KWWWWWWWWWWK..', '..KWWKKWWWKKWK..', '..LWKWWKWKWWKW..', '.LWWWWWLWWWWWWW.', '.LWRRRWWWWRRRWW.', '.LWWRWWRRWWRWWW.', '..LWWWWRRWWWWW..', '...LLWWWWWWWW...'] },
  /* 天狗: a small black cap, white brows like brushes, a long nose with the light on top, a white beard */
  { n: [7, 14], low: 2, r: ['................', '................', '......KKKK......', '.....KKDDKK.....', '....RRKKKKRR....', '...DRRRRRRRRR...', '..WWWWRRRRWWWW..', '..DRKKKRRKKKRR..', '..DRRWKRRKWRRR..', '..DRRRRRRRRRRWWRR', '..DRRKRRRRRRRRRRR', '..DRRRKRRDDDDDDD.', '...WWWWWWWWWW...', '...LWKKKKKWWW...', '....LWWDWWWW....', '.....LWWWW......'] },
  /* 翁: tufts of thread for brows, eyes closed in laughter, the jaw cut loose and tied on with a red cord */
  { n: [7, 15], low: 2, r: ['................', '................', '................', '....LWWWWWWWW...', '...LWWDDDDWWW...', '...DDDWWWWDDDW..', '...DDDWDDWDDDW..', '...LWWWWWWWWWW..', '...LWKKWWWWKKW..', '...LKWWKWWKWWK..', '...LDWWWLLWWWD..', '...LWDWRRRRWDW..', '...RKKKKKKKKKR..', '....LWWWWWWWWR..', '.....LWWLWWLW...', '......LWLWLWW...', '.......WWLW.....', '........WW......'] },
  /* 面頬: iron from the nose down, a moustache of white hair, bared teeth, plates laced in red over the throat */
  { n: [7, 13], low: 0, half: 1, r: ['.', '.', '.', '.', '.', '.', '.', '.', '.', '.', '..DDLDDDDDLDDD..', '..DDDWWWDWWWWD..', '...DRKWKWKWKRD..', '...DDRRRRRRRD...', '....KDDLLLDDK...', '....RLRLRLRLR...', '....DDDDDDDDD...'] },
  /* 髑髏: a crack down the brow, a red spark deep in each socket, cheekbones, two rows of teeth */
  { n: [7, 13], low: 0, r: ['................', '................', '................', '....LWWWWWWWW...', '...LWWWWWKWWWW..', '..LWWWWWWKWWWW..', '..LWWWWWKWWWWW..', '..LWDKKWWWKKDW..', '..LWKKKKWKKKKW..', '..LWKRKKWKRKKW..', '...LWKKWKWKKWW..', '...DLWWWKWWWWD..', '....LWWWWWWWW...', '....KWKWKWKWK...', '....LWLWLWLWL...', '.....LWWWWWW....'] }];
/* low: how far a mask slides down under a brim, so its eyes stay in sight; under: a lower drawing for the big round ones */
/* the lowest row of each headgear that stays in front of a mask, counted from the neck; the rest leave the whole face free */
const BRIM = { 0: -6, 1: -6, 3: -6, 4: -6, 6: -10, 8: -7, 9: -8, 10: -9, 11: -9, 12: -7, 13: -7, 14: -6, 17: -8, 18: -7, 20: -7, 21: -6, 22: -6, 23: -6, 24: -8, 25: -6, 26: -6, 27: -6, 28: -6 };
function masked(h, m) {
  const key = h + '/' + m; if (masked.kept[key]) return masked.kept[key];
  const H = HEAD['g' + h] || HEAD.ronin, brim = h in BRIM ? BRIM[h] : -99, low = brim > -8, M = low && MASKS[m].under || MASKS[m], dy = low && !MASKS[m].under ? M.low : 0, P = 12, w = Math.max(...H.r.map(r => r.length)) + P * 2, a = Array.from({ length: H.r.length + P * 2 }, (_, j) => [...((H.r[j - P] ? '.'.repeat(P) + H.r[j - P] : '').padEnd(w, '.'))]), nx = H.n[0] + P, ny = H.n[1] + P;
  if (!M.half) for (let y = Math.max(brim + 1, -8); y <= 0; y++) for (let x = -3; x < 9; x++) if ('WLK'.includes(a[ny + y][nx + x])) a[ny + y][nx + x] = '.';      // the face behind it
  M.r.forEach((r, j) => { const y = j - M.n[1] + dy; if (y > brim) [...r].forEach((c, i) => { if (c !== '.') a[ny + y][nx + i - M.n[0]] = c }) });
  /* cut the empty margin off again: a head that lies on the ground is laid down by the edge of its picture. drop: how far the mask hangs below the neck */
  const inkRow = a.map(r => r.some(c => c !== '.')), y0 = inkRow.indexOf(true), y1 = inkRow.lastIndexOf(true), cols = a[0].map((_, x) => a.some(r => r[x] && r[x] !== '.')), x0 = cols.indexOf(true), x1 = cols.lastIndexOf(true);
  return masked.kept[key] = { n: [nx - x0, ny - y0], drop: y1 - ny, r: a.slice(y0, y1 + 1).map(r => r.slice(x0, x1 + 1).join('')) };
}
masked.kept = {};
