'use strict';
/* Pixel fighters. Everything is drawn at 320x180 with five colours only: black, two greys, white and one red.
   Fighters are built from parts on a tiny index buffer, then cached as sprites. */
const PAL = ['', '#0b0b0d', '#55555a', '#a9a9ac', '#f3f1ea', '#d8201a'];
const [K, D_, L_, W_, R_] = [1, 2, 3, 4, 5];
const VW = 320, VH = 180, GROUND = 150;
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c };
const RGB = PAL.map(h => h ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) : [0, 0, 0]);

class Pix {
  constructor(w, h, ox = 0, oy = 0) { this.w = w; this.h = h; this.ox = ox; this.oy = oy; this.d = new Uint8Array(w * h); this.px = this.py = 0 }
  set(x, y, c) { x = Math.round(x + this.ox); y = Math.round(y + this.oy); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c }
  disc(x, y, r, c) { for (let j = Math.ceil(-r); j <= r; j++) for (let i = Math.ceil(-r); i <= r; i++) if (i * i + j * j <= r * r + .4) this.set(x + i, y + j, c) }
  line(x0, y0, x1, y1, c, r = 0) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; r ? this.disc(x, y, r, c) : this.set(x, y, c) } }
  cap(x0, y0, x1, y1, r0, r1, c) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)) || 1; for (let i = 0; i <= n; i++) this.disc(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, r0 + (r1 - r0) * i / n, c) }
  poly(p, c) {
    const ys = p.map(q => q[1]), y0 = Math.round(Math.min(...ys)), y1 = Math.round(Math.max(...ys));
    for (let y = y0; y <= y1; y++) {
      const xs = [];
      for (let i = 0; i < p.length; i++) { const [ax, ay] = p[i], [bx, by] = p[(i + 1) % p.length], yy = y + .01; if ((ay <= yy) !== (by <= yy)) xs.push(ax + (yy - ay) / (by - ay) * (bx - ax)) }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x <= Math.round(xs[i + 1]); x++) this.set(x, y, c);
    }
  }
  stamp(rows, x, y) { rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = '.KDLWR'.indexOf(r[i]); if (c > 0) this.set(x + i, y + j, c) } }) }
  /* one body part: black edge all round, main tone (9), darker tone on the back side */
  part(fn, c, sh = 0, frac = .36) {
    const t = new Pix(this.w, this.h, this.ox, this.oy); fn(t);
    const { w, h } = this, m = t.d;
    for (let y = 0; y < h; y++) {
      let a = -1, b = -1; for (let x = 0; x < w; x++) if (m[y * w + x]) { if (a < 0) a = x; b = x }
      if (a < 0) continue;
      for (let x = Math.max(0, a - 1); x <= Math.min(w - 1, b + 1); x++) { const i = y * w + x; if (!m[i]) { if (m[i - 1] || m[i + 1]) this.d[i] = K } else this.d[i] = sh && x < a + (b - a) * frac ? sh : m[i] !== 9 ? m[i] : typeof c === 'function' ? c(x - this.ox - this.px, y - this.oy - this.py) : c }
    }
    for (let y = 1; y < h - 1; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!m[i] && (m[i - w] || m[i + w])) this.d[i] = K }
  }
  canvas(map) {
    const c = mk(this.w, this.h), g = c.getContext('2d'), im = g.createImageData(this.w, this.h);
    for (let i = 0; i < this.d.length; i++) { let v = this.d[i]; if (!v) continue; if (map) v = map[v]; const p = RGB[v]; im.data[i * 4] = p[0]; im.data[i * 4 + 1] = p[1]; im.data[i * 4 + 2] = p[2]; im.data[i * 4 + 3] = 255 }
    g.putImageData(im, 0, 0); return c;
  }
}

/* ---------- heads (facing right); n = [neck x, neck y] inside the stamp ---------- */
const HEAD = {
  ronin: { n: [10, 12], r: [
    '.........LW..........',
    '.......LLWWWW........',
    '.....LLWLWWLWWW......',
    '...LLWWLWWWWLWWWW....',
    '.LLWWLWWLWWLWWLWWWW..',
    'LLWWLWWWLWWLWWWLWWWWW',
    'KKKKKKKKKKKKKKKKKKKKK',
    '.....DDKKKKKKKKK.....',
    '.....DDLLWWKWWKW.....',
    '......DLLWWWWWWWW....',
    '......LLLWWWWWWW.....',
    '.......LLLWWKKW......',
    '........LLLWWW.......'] },
  nobushi: { n: [7, 14], eye: [[8, 8]], r: [
    '..DDD...........',
    '.DDKDD..........',
    '...DDDDDDD......',
    '..DDKDDDDDDD....',
    '.DDKDDDKDDDDD...',
    '.LLLLLLLLLLLLL..',
    'LLKKKKKKKKKKK...',
    '.DDDDLWWWWWWW...',
    '.DDDLLWWKKWWWW..',
    '..DDLWWWWKWWWWW.',
    '..DLLWWWWWWWWW..',
    '...LLDDDDDDDW...',
    '...LDDDKKKDD....',
    '....LDDDDDD.....',
    '.....LDDD.......'] },
  kappa: { n: [7, 13], eye: [[7, 7], [10, 7]], r: [
    '.....WWWWWW.....',
    '...WWLLLLLWWW...',
    '.DDDWWWWWWWWDDD.',
    'DDKDDDKDDDKDDDKD',
    'D.DKDDLKDLLKDD..',
    '..DDLLLLLLLLLL..',
    '..DLLWWWLWWWLL..',
    '..DLLWWKLWWKLLL.',
    '..DLLLLLLLWWWWWW',
    '..DDLLLLLWWWWWWK',
    '..DDLLLLLWKKKKW.',
    '...DDLLLLLWWWW..',
    '....DDLLLLLL....',
    '.....DDLLL......'] },
  gasha: { n: [8, 15], eye: [[8, 9], [12, 9]], r: [
    '......WW.......WW',
    '......WWW.....WWW',
    '.......WWWWWWWWW.',
    '....DDDDDWWWWW...',
    '..DDLDDDLDDDDDD..',
    '.DDDLDDDLDDDLDDD.',
    'LLLLLLLLLLLLLLLLL',
    'DDDKWWWWWWWWWWW..',
    'DDKLWWWKKKWKKKW..',
    'DDKLWWWKKKWKKKW..',
    'DDKLLWWKKKWKKKW..',
    'DDKKLWWWWWKWWWW..',
    'DD..LLWWWWWWWW...',
    '.....LWKWKWKWW...',
    '.....LLKLKLKW....',
    '......LLWWWW.....'] },
  tengu: { n: [7, 14], eye: [[7, 6], [11, 6]], r: [
    '......DDDD..........',
    '......DDDD..........',
    '..WWWKKKKKKWW.......',
    '.WWWWWWWWWWWWW......',
    'WWLWWWRRRRRRRR......',
    'WWLWWRRRRRRRRRR.....',
    'WLWWWRKKKRRKKKR.....',
    'WLWWRRRWWRRRWWR.....',
    'WLWWRRRRRRRRRRRRRRR.',
    'WWLWRRRRRRRRRRRRRRRR',
    'WWLWWRRRRRRRRR......',
    '.WLWWWWWWWWWWWWW....',
    '.WWLWWWRKKKKRWW.....',
    '..WWLWWWWWWWWW......',
    '....WWLWWWWW........'] },
  kitsune: { n: [7, 14], eye: [[5, 8], [11, 8]], r: [
    '..WW........WW....',
    '..WRWW....WWRW....',
    '..WRRWW..WWRRW....',
    '.WWWRWWWWWWRWW....',
    '.WWWWWWWRWWWWWW...',
    'WWLWWWWWRWWWWWW...',
    'WWLWWWWWRWWWWWWW..',
    'WLWWKKWWWWWWKKWW..',
    'WLWWRKKKWWWKKKRWW.',
    'WLWWWWRRWWWRRWWWWW',
    'WWLWRRWWWWWWWWWWKK',
    'WWLWWWWWWWWWWWWWW.',
    '.WLLWWWWWWKKKKW...',
    '.WWLLLWWWWWWW.....',
    '..WWLLLLWWW.......'] },
  oni: { n: [9, 17], eye: [[6, 9], [12, 9]], r: [
    '....W...........W.',
    '....WW.........WW.',
    '....LWW.......WWL.',
    '.....LWWDDDDDWWL..',
    '..DDDDLWDDKDDWLDD.',
    '.DDKDDDDKDDDKDDDDD',
    'DDKDDRRRRRRRRRRRDD',
    'DDDDRRKKRRRRRKKRRD',
    'DKDRRRRKKRRRKKRRR.',
    'DDDRRRWWWRRRWWWRR.',
    'DKDRRRRRRRRRRRRRR.',
    'DDDRRRRRKRRRKRRRR.',
    'DDKDRWRRRRRRRRRWR.',
    'DDDDRWWKKKKKKKWWR.',
    '.DDDDRRWKWKWKWRR..',
    '..DKDDRRRRRRRRR...',
    '...DDDDDRRRRR.....',
    '.....DDDDRR.......'] },
};
/* the ronin's other headgear: 鉢金, 狐面, 角兜 */
HEAD.g1 = { n: [7, 13], r: [
    '.DD.............',
    'DDKD............',
    '.DDDDDDDD.......',
    '..DDKDDDDDD.....',
    '..DDDDDKDDDD....',
    '.RLLLLWWWWWWR...',
    'RRLLLLWKWKWWW...',
    'R.DDRRRRRRRR....',
    '..DDKKKKKKKKK...',
    '..DDLLWWKWWKW...',
    '...DLLWWWWWWWW..',
    '...LLLWWWWWWW...',
    '....LLLWWKKW....',
    '.....LLLWWW.....'] };
HEAD.g2 = { n: [7, 12], r: [
    '...W.......W....',
    '..WRW.....WRW...',
    '..WRRW...WRRW...',
    '.DWWWWWWWWWWW...',
    'DDWWWWRWWRWWW...',
    'DDWWWWWWWWWWWW..',
    'DDWRKKWWWRKKWW..',
    'DDWWRRWWWWRRWW..',
    'DDLWWWWWWWWWWWW.',
    '.DDLWRWWWWWWWKK.',
    '..DLLWRWWWKKKW..',
    '...LLLWWWWWW....',
    '.....LLWWW......'] };
HEAD.g3 = { n: [8, 14], r: [
    '..W.........W...',
    '..WW.......WW...',
    '...WW.....WW....',
    '...LWWDDDWWL....',
    '....DDDRDDD.....',
    '...DDKDRDKDDD...',
    '..DDKDDRDDKDDD..',
    '.LLLLLLRLLLLLLL.',
    'DDKKKKKKKKKKKKK.',
    'DKDDKKKKKKKKK...',
    'DDKDLLWWWKWWKW..',
    'DKDDDDDDDDDDDD..',
    'DDKDDKDKDKDKD...',
    '..DDDDDDDDDD....',
    '....DLLLW.......'] };
const BODY_OF = {
  ronin:   { top: [W_, L_], leg: ['hak', D_, D_], arm: [W_, L_], skin: W_, scarf: R_ },
  nobushi: { top: [D_, D_], leg: ['hak', L_, D_], arm: [L_, D_], skin: W_, plate: 1 },
  kappa:   { top: [L_, D_], leg: ['bare', L_, D_, 3], arm: [L_, D_, 2.6], skin: L_, shell: 1 },
  gasha:   { top: [D_, D_], leg: ['bone', W_, L_, 1.4], arm: [W_, L_, 1.4], skin: W_, ribs: 1 },
  tengu:   { top: [W_, L_], leg: ['hak', L_, D_], arm: [W_, L_], skin: R_, pom: 1 },
  kitsune: { top: [W_, L_], leg: ['hak', R_, R_], arm: [W_, L_], skin: W_, tails: 1 },
  oni:     { top: [R_, R_], leg: ['bare', R_, R_, 4.4], arm: [R_, R_, 4.2], skin: R_, tiger: 1, k: 1.22, blade: 42, club: 1 },
};

/* ---------- poses: hip, neck, feet x, hands, sword angle (0 forward, 90 up) ---------- */
const POSE = {
  idle0: { hip: [-1, -24], nk: [1, -42], ff: 9, bf: -10, h: [13, -30], a: 38 },
  idle1: { hip: [-1, -23], nk: [1, -41], ff: 9, bf: -10, h: [13, -29], a: 36 },
  walk0: { hip: [0, -24], nk: [3, -42], ff: 12, bf: -12, h: [14, -30], a: 40 },
  walk1: { hip: [0, -25], nk: [3, -43], ff: 4, bf: -5, bfy: -3, h: [14, -31], a: 41 },
  walk2: { hip: [0, -24], nk: [3, -42], ff: -4, bf: 6, h: [14, -30], a: 40 },
  walk3: { hip: [0, -25], nk: [3, -43], ff: 5, bf: -3, ffy: -3, h: [14, -31], a: 41 },
  dash0: { hip: [2, -20], nk: [11, -36], ff: 17, bf: -17, h: [2, -20], a: 192 },
  wind0: { hip: [-2, -23], nk: [-1, -41], ff: 9, bf: -11, h: [13, -46], a: 80 },
  wind1: { hip: [-3, -23], nk: [-3, -41], ff: 9, bf: -12, h: [9, -59], a: 118 },
  wind2: { hip: [-4, -22], nk: [-4, -40], ff: 10, bf: -13, h: [4, -62], a: 146 },
  katsu0: { hip: [-3, -22], nk: [-2, -40], ff: 9, bf: -12, h: [2, -43], a: 152 },      // the sword laid back over the shoulder: as ready to fall as a raised one, but no taller than the man. For the small pictures of 指南書
  act0: { hip: [4, -20], nk: [12, -36], ff: 21, bf: -15, h: [25, -34], a: 14 },
  act1: { hip: [5, -19], nk: [14, -34], ff: 22, bf: -15, h: [25, -23], a: -20 },
  rec0: { hip: [4, -19], nk: [12, -34], ff: 20, bf: -14, h: [21, -18], a: -32 },
  rec1: { hip: [2, -22], nk: [6, -39], ff: 14, bf: -12, h: [17, -24], a: 0 },
  def0: { hip: [-2, -23], nk: [0, -41], ff: 10, bf: -11, h: [15, -40], a: 112 },
  def1: { hip: [-2, -22], nk: [-1, -40], ff: 11, bf: -11, h: [4, -47], a: 158 },
  def2: { hip: [-1, -22], nk: [2, -39], ff: 10, bf: -11, h: [5, -22], a: 205 },
  guard0: { hip: [-3, -21], nk: [-3, -38], ff: 9, bf: -13, h: [12, -29], a: 96 },
  gstun0: { hip: [-6, -20], nk: [-8, -36], ff: 8, bf: -17, h: [8, -31], a: 104 },
  parry0: { hip: [0, -22], nk: [3, -40], ff: 12, bf: -11, h: [16, -43], a: 132 },
  stag0: { hip: [-6, -22], nk: [-13, -38], ff: 9, bf: -14, ffy: -4, h: [-12, -54], a: 160 },
  stag1: { hip: [-5, -20], nk: [-10, -36], ff: 8, bf: -15, h: [-9, -45], a: 172 },
  stag2: { hip: [-5, -20], nk: [-7, -36], ff: 8, bf: -15, h: [1, -44], a: 146 },      // pulling it back in, and it will not come
  brk0: { hip: [-7, -19], nk: [-15, -33], ff: 10, bf: -16, ffy: -5, h: [-20, -24], a: 215, open: 1 },
  brk1: { hip: [-5, -17], nk: [-9, -33], ff: 9, bf: -15, h: [-13, -17], a: 220 },
  hop0: { hip: [-7, -23], nk: [-5, -41], ff: 7, bf: -15, ffy: -5, bfy: -2, h: [8, -32], a: 62 },
  feint0: { hip: [-2, -23], nk: [0, -41], ff: 9, bf: -10, h: [10, -44], a: 66 },
  bash0: { hip: [6, -20], nk: [16, -34], ff: 19, bf: -14, h: [13, -21], a: 128 },
  clash0: { hip: [-4, -21], nk: [-5, -38], ff: 9, bf: -14, h: [9, -41], a: 74 },
  hit0: { hip: [-2, -22], nk: [-1, -39], ff: 9, bf: -10, h: [11, -20], a: -30 },
  kneel0: { hip: [-3, -13], nk: [3, -28], ff: 9, bf: -13, h: [13, -9], a: -48 },
  down0: { hip: [-6, -5], nk: [15, -6], ff: -24, bf: -22, h: [26, -3], a: -4, lie: 1 },
  win0: { hip: [-1, -25], nk: [0, -43], ff: 6, bf: -7, h: [12, -22], a: -52 },
  win1: { hip: [-1, -25], nk: [0, -43], ff: 6, bf: -7, h: [8, -24], a: 200 },
};
Object.assign(POSE, {
  bind0: { ...POSE.gstun0, h: [14, -31], a: 60 }, reel0: { ...POSE.rec1 },
  thr0: { hip: [3, -21], nk: [10, -37], ff: 19, bf: -14, h: [26, -39], a: 6, bare: 1 },                 // クナイ just left the hand
  xw0: { hip: [-1, -22], nk: [3, -39], ff: 14, bf: -12, h: [-3, -33], a: 188, h2: [13, -26], a2: -25 },   // 二刀流: gathering for the second cut
  xa0: { hip: [5, -20], nk: [14, -35], ff: 22, bf: -15, h: [26, -31], a: -4, h2: [2, -24], a2: 196 },
  cw0: { hip: [-2, -23], nk: [-2, -41], ff: 9, bf: -12, h: [8, -57], a: 0, chain: 17 }, cr0: { hip: [3, -21], nk: [9, -37], ff: 17, bf: -13, h: [22, -30], a: -34, chain: 26 },
});
/* 所作: the weapon rests in the far hand (h, a) and the near one is free (nh; el: its elbow). kn: a knee drawn up */
Object.assign(POSE, {
  hat0: { hip: [-1, -25], nk: [0, -43], ff: 6, bf: -7, h: [-11, -23], a: 205, nh: [15, -39] }, hat1: { hip: [-1, -25], nk: [1, -42], ff: 6, bf: -7, h: [-11, -22], a: 208, nh: [12, -47] },
  mai0: { hip: [0, -23], nk: [1, -41], ff: 11, bf: -9, h: [-14, -36], a: 158, nh: [22, -43] }, mai1: { hip: [-1, -25], nk: [-2, -43], ff: 5, bf: -6, ffy: -4, h: [-10, -46], a: 122, nh: [15, -30] },
  mai2: { hip: [-3, -20], nk: [-4, -38], ff: 15, bf: -11, h: [-15, -45], a: 142, nh: [20, -45] },
  chi0: { hip: [-2, -23], nk: [-2, -41], ff: 10, bf: -11, h: [2, -58], a: 128 }, chi1: { hip: [3, -19], nk: [9, -35], ff: 20, bf: -14, h: [20, -21], a: -30 },
  kata0: { hip: [-1, -25], nk: [0, -43], ff: 8, bf: -7, h: [12, -36], a: 148, fh: [7, -24] }, kata1: { hip: [-1, -24], nk: [-1, -42], ff: 10, bf: -7, h: [11, -32], a: 156, fh: [7, -23] },
  nug0: { hip: [-1, -25], nk: [1, -42], ff: 8, bf: -8, h: [7, -33], a: 14, nh: [13, -31], paper: 1 }, nug1: { hip: [-1, -25], nk: [2, -42], ff: 8, bf: -8, h: [6, -33], a: 14, nh: [23, -36], paper: 1 }, nug2: { hip: [-1, -25], nk: [-1, -43], ff: 8, bf: -8, h: [5, -30], a: -20, nh: [17, -52] },
  mie0: { hip: [-2, -24], nk: [-3, -42], ff: 7, bf: -8, ffy: -5, h: [-13, -40], a: 150, nh: [10, -54] }, mie1: { hip: [-3, -16], nk: [-4, -33], ff: 24, bf: -17, h: [-13, -49], a: 118, nh: [23, -37], palm: 1 }, mie2: { hip: [-4, -14], nk: [-6, -31], ff: 25, bf: -18, h: [-14, -48], a: 126, nh: [22, -37], palm: 1 },
  in0: { hip: [-1, -22], nk: [1, -39], ff: 9, bf: -9, h: [-10, -20], a: 205, nh: [13, -37], seal: 1 },
  noto0: { hip: [-1, -25], nk: [1, -42], ff: 7, bf: -8, h: [8, -24], a: 200, nh: [23, -31] },
  mawa0: { hip: [-1, -24], nk: [0, -42], ff: 9, bf: -8, h: [19, -38], a: 40 },
  tate0: { hip: [-1, -25], nk: [1, -43], ff: 10, bf: -9, h: [19, -47], a: -90, nh: [17, -49] }, tate1: { hip: [-1, -24], nk: [2, -41], ff: 11, bf: -10, h: [21, -32], a: -90, nh: [18, -34] },
  kaka0: { hip: [0, -24], nk: [1, -42], ff: 10, bf: -9, h: [12, -45], a: 74 }, kaka1: { hip: [0, -25], nk: [0, -43], ff: 11, bf: -9, h: [7, -60], a: 84 },
  nigi0: { hip: [-4, -9], nk: [-1, -26], ff: 13, bf: -13, h: [-12, -9], a: 190, nh: [14, -20] }, nigi1: { hip: [-4, -9], nk: [1, -25], ff: 13, bf: -13, h: [-12, -9], a: 190, nh: [11, -28] },
  kito0: { hip: [-1, -25], nk: [0, -43], ff: 7, bf: -7, h: [-11, -22], a: 205, nh: [18, -47] },
  nag0: { hip: [-1, -22], nk: [1, -39], ff: 9, bf: -8, h: [15, -24], a: 30 }, nag1: { hip: [-1, -25], nk: [0, -44], ff: 8, bf: -8, h: [10, -60], a: 80 }, nag2: { hip: [-1, -25], nk: [-1, -43], ff: 8, bf: -8, h: [-9, -24], a: 200, nh: [15, -47], palm: 1, air: 1, bare: 1 },
  kas0: { hip: [-1, -25], nk: [0, -43], ff: 7, bf: -7, h: [-11, -23], a: 205, nh: [13, -48] }, kas1: { hip: [-1, -25], nk: [-1, -43], ff: 7, bf: -7, h: [-11, -23], a: 205, nh: [14, -53], palm: 1 },
  ten0: { hip: [-1, -25], nk: [2, -42], ff: 6, bf: -7, h: [-11, -22], a: 205, nh: [13, -36], seal: 1 },
  mak0: { hip: [-1, -25], nk: [0, -43], ff: 7, bf: -7, h: [-11, -22], a: 205, nh: [13, -57] }, mak1: { hip: [-1, -25], nk: [0, -43], ff: 7, bf: -7, h: [-11, -22], a: 205, nh: [11, -42] },
  miz0: { hip: [-1, -25], nk: [-1, -43], ff: 7, bf: -7, h: [-11, -22], a: 205, nh: [14, -45] }, miz1: { hip: [-1, -25], nk: [1, -42], ff: 8, bf: -8, h: [7, -31], a: 6, nh: [19, -46] },
  dai0: { hip: [-6, -5], nk: [15, -6], ff: -24, bf: -26, h: [27, -3], a: -4, lie: 1, up: 1, nh: [3, -10] },
  umb0: { hip: [-1, -25], nk: [0, -43], ff: 6, bf: -7, h: [-11, -22], a: 205, nh: [11, -36] },
  shiko0: { hip: [0, -16], nk: [2, -33], ff: 16, bf: -15, h: [-13, -20], a: 200, nh: [14, -17] }, shiko1: { hip: [-5, -23], nk: [-12, -39], ff: 23, ffy: -15, kn: [14, -29], bf: -5, h: [-16, -23], a: 206, nh: [12, -33] },
});
/* what the winner does, u frames after lowering the blade: [pose, turned round?, steps walked]. 0 is plain 納刀 */
const MANNER = [
  u => [u < 20 ? 'win0' : u < 30 ? 'noto0' : 'win1', 0, 0],
  u => [u < 6 ? 'win0' : u < 15 ? 'noto0' : u < 24 ? 'hat0' : 'hat1', 0, 0],
  u => u < 20 ? [u < 6 ? 'win0' : u < 14 ? 'noto0' : 'win1', 0, 0] : ['road' + Math.floor(u / 8) % 4, 1, (u - 20) * .62],
  u => u < 8 ? ['win0', 0, 0] : u < 50 ? [['mai0', 'mai1'][Math.floor((u - 8) / 7) % 2], Math.floor((u - 1) / 14) % 2, 0] : ['mai2', 0, 0],
  u => [u < 4 ? 'win0' : u < 11 ? 'noto0' : u < 16 || u >= 38 ? 'shiko0' : 'shiko1', 0, 0],
  u => [u < 6 ? 'win0' : u < 16 ? 'chi0' : u < 40 ? 'chi1' : u < 50 ? 'noto0' : 'win1', 0, 0],
  u => [u < 8 ? 'win0' : u < 16 ? 'kata0' : u >= 26 && u < 31 || u >= 37 && u < 42 ? 'kata0' : 'kata1', 0, 0],
  u => [u < 8 ? 'win0' : u < 18 ? 'nug0' : u < 32 ? 'nug1' : u < 54 ? 'nug2' : u < 63 ? 'noto0' : 'win1', 0, 0],
  u => [u < 8 ? 'win0' : u < 24 ? 'mie0' : u < 30 ? 'mie1' : 'mie2', 0, 0],
  u => [u < 4 ? 'win0' : u < 11 ? 'noto0' : u < 24 ? 'in0' : '', 0, 0],
  u => [u < 6 ? 'win0' : u < 38 ? 'mawa' + Math.floor((u - 6) / 2) % 8 : u < 44 ? 'win0' : u < 54 ? 'noto0' : 'win1', 0, 0],
  u => [u < 6 ? 'win0' : u < 16 ? 'kaka0' : 'kaka1', 0, 0],
  u => [u < 6 ? 'win0' : u < 18 ? 'tate0' : 'tate1', 0, 0],
  u => [u < 4 ? 'win0' : u < 11 ? 'noto0' : u < 20 || u < 64 && (u - 20) % 14 > 6 || u >= 64 ? 'nigi0' : 'nigi1', 0, 0],
  u => [u < 4 ? 'win0' : u < 11 ? 'noto0' : 'kito0', 0, 0],
  u => [u < 6 ? 'win0' : u < 11 ? 'nag0' : u < 16 ? 'nag1' : u < 50 ? 'nag2' : u < 58 ? 'noto0' : 'win1', 0, 0],
  u => [u < 4 ? 'win0' : u < 11 ? 'noto0' : u < 17 || u >= 50 && u < 60 ? 'kas0' : u < 50 ? 'kas1' : 'win1', 0, 0],
  u => [u < 4 ? 'win0' : u < 11 ? 'noto0' : 'ten0', 0, 0],
  u => [u < 4 ? 'win0' : u < 11 ? 'noto0' : u < 42 ? 'mak0' : u < 58 ? 'mak1' : 'win1', 0, 0],
  u => [u < 6 ? 'win0' : u < 26 ? 'miz0' : u < 52 ? 'miz1' : u < 60 ? 'noto0' : 'win1', 0, 0],
  u => [u < 8 ? 'win0' : u < 14 ? 'kneel0' : 'dai0', 0, 0],
  u => [u < 4 ? 'win0' : u < 11 ? 'noto0' : 'umb0', 0, 0],
  u => { const n = Math.round(Math.max(0, Math.min(6, (u - 14) / 2, (68 - u) / 2))); return [u < 4 ? 'win0' : u < 11 ? 'noto0' : n ? 'kub' + n + (u >= 38 && u < 50 ? 'b' : '') : 'win1', 0, 0] },
  u => [u < 8 ? 'win0' : u < 16 ? 'noto0' : 'win1', 0, 0],
  u => [u < 4 ? 'win0' : u < 11 ? 'noto0' : 'win1', 0, 0, boneLift(u)],
  u => [u < 4 ? 'win0' : u < 11 ? 'noto0' : 'win1', u >= 70 && u < 85 ? 1 : 0, 0],
];
/* how high the great hand of bone has lifted the winner */
function boneLift(u) { const k = Math.max(0, Math.min(1, (u - 16) / 16)); return Math.round((1 - (1 - k) ** 2) * 28) }
/* frames until all of it has been seen: the next round waits for that. Online every round lasts 196, so none may be longer than 98 */
const MANNER_LEN = [34, 44, 92, 84, 56, 62, 58, 78, 62, 66, 66, 58, 52, 76, 82, 68, 68, 98, 68, 68, 84, 78, 76, 96, 72, 97];
/* what is heard with it: [frame, sound] */
const MANNER_SE = { 0: [[30, 'noto']], 1: [[15, 'noto']], 2: [[14, 'noto']], 4: [[11, 'noto'], [38, 'stamp']], 5: [[16, 'swing'], [50, 'noto']], 7: [[32, 'paper'], [63, 'noto']], 8: [[24, 'tsuke'], [30, 'tsuke']], 9: [[11, 'noto'], [20, 'puff']], 10: [[8, 'swing'], [22, 'swing'], [54, 'noto']], 11: [[20, 'glint']], 12: [[18, 'stamp']], 13: [[11, 'noto'], [22, 'pori'], [36, 'pori'], [50, 'pori']], 14: [[11, 'noto'], [18, 'puff'], [30, 'bell']], 15: [[13, 'swing'], [58, 'noto']], 16: [[11, 'noto'], [17, 'raise'], [50, 'miss']], 17: [[11, 'noto'], [24, 'bell']], 18: [[11, 'noto'], [15, 'paper'], [42, 'miss']], 19: [[28, 'rain'], [60, 'noto']], 20: [[14, 'fall']], 21: [[11, 'noto'], [16, 'miss'], [26, 'rain']], 22: [[11, 'noto'], [16, 'raise'], [58, 'feint']], 23: [[16, 'noto'], [54, 'noto']], 24: [[11, 'noto'], [16, 'bone']], 25: [[11, 'noto'], [47, 'howl']] };
/* the sword is in its 鞘 (only for those who wear one). nh: the near hand, fh: the far one (else it holds the mouth of the 鞘), out: how much of the blade still shows */
const PUT = { win1: { nh: [4, -20] }, noto0: { out: 10 }, hat0: {}, hat1: {}, in0: { fh: [9, -36] }, shiko0: { nh: [14, -15], fh: [-11, -14] }, shiko1: { fh: [-12, -20] }, nigi0: { fh: [6, -11] }, nigi1: { fh: [6, -11] }, kito0: {}, kas0: {}, kas1: {}, ten0: { fh: [11, -35] }, mak0: {}, mak1: {}, umb0: {}, road0: { nh: [9, -22] }, road1: { nh: [4, -20] }, road2: { nh: [-4, -22] }, road3: { nh: [4, -20] } };
/* petals about a dancer; the same u always gives the same picture */
function petals(g, x, y, u) { if (u > 8 && u < 110) for (let i = 0; i < 16; i++) { const t = u - 8 - i * 2.4; if (t < 0 || t > 60) continue; const a = i * 2.4 + t * .05, r = 12 + t * .5 + i % 4 * 4, X = Math.round(x + Math.cos(a) * r), Y = Math.round(y - 62 + i % 5 * 7 + t * .85 + Math.sin(a) * 5); if (Y < y) { rect(g, i % 3 ? R_ : W_, X, Y, 2, 2); if (Math.floor(t / 6 + i) % 2) rect(g, i % 3 ? R_ : W_, X + 2, Y - 1, 1, 1) } } }
/* 影が化ける: one outline, point for point: the man's own shadow under his hat, a wolf standing over him, the wolf howling */
const SHADES = [
  [[-12, 0], [-12, -2], [-12, -6], [-11, -14], [-9, -26], [-8, -32], [-9, -38], [-8, -44], [-7, -47], [-13, -49], [-8, -54], [-4, -57], [0, -59], [4, -57], [9, -53], [13, -49], [9, -47], [7, -45], [7, -43], [6, -41], [8, -34], [10, -20], [11, -10], [12, 0]],
  [[-20, 0], [-36, -5], [-31, -19], [-20, -20], [-25, -34], [-19, -38], [-24, -54], [-18, -58], [-16, -72], [-12, -82], [-13, -98], [-4, -88], [1, -99], [6, -86], [13, -80], [29, -76], [29, -71], [14, -69], [25, -64], [10, -60], [14, -44], [12, -26], [17, -12], [20, 0]],
  [[-20, 0], [-36, -5], [-31, -19], [-20, -20], [-25, -34], [-19, -38], [-25, -52], [-19, -58], [-21, -70], [-18, -77], [-31, -87], [-15, -86], [-21, -98], [-6, -92], [2, -100], [13, -115], [18, -112], [8, -94], [20, -103], [11, -83], [15, -58], [13, -28], [17, -12], [20, 0]]];
function wolfShade(g, x, y, u, d) {
  const X = Math.max(38, Math.min(VW - 38, x - d * 25)), e = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v) }, k = Math.min(e((u - 17) / 10), 1 - e((u - 86) / 8)), out = Math.min(1, (u - 10) / 7, (97 - u) / 4); if (out <= 0) return;
  { const z = Math.round(x + (X - x) * out), a = Math.min(x, z) - 9, b = Math.max(x, z) + 9; rect(g, K, a, y, b - a, 2); rect(g, K, a + 4, y + 2, b - a - 8, 1) }      // first it only lies there, running back from the feet
  if (k <= 0) return; const seen = u >= 70, w = seen ? 0 : e((u - 28) / 14), h = seen ? 0 : Math.min(e((u - 43) / 6), 1 - e((u - 61) / 6));
  const P = SHADES[0].map((q, i) => [0, 1].map(j => { const t = q[j] + (SHADES[1][i][j] - q[j]) * w + (SHADES[2][i][j] - SHADES[1][i][j]) * h; return j ? t * k : t * d })), rows = [];
  for (let Y = Math.floor(Math.min(...P.map(q => q[1]))); Y <= 0; Y++) { const xs = []; P.forEach(([ax, ay], i) => { const [bx, by] = P[(i + 1) % P.length], yy = Math.min(Y + .01, -.01); if (ay <= yy !== by <= yy) xs.push(ax + (yy - ay) / (by - ay) * (bx - ax)) }); xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) rows.push([Math.round(xs[i]), Y, Math.round(xs[i + 1]) - Math.round(xs[i]) + 1]) }
  for (const [a, Y, n] of rows) { rect(g, L_, X + a - 1, y + Y, n + 2, 1); if (Y < 0) rect(g, L_, X + a, y + Y - 1, n, 3) } for (const [a, Y, n] of rows) rect(g, K, X + a, y + Y, n, 1);
  if (w > .9) { const E = (a, b, n, c) => rect(g, c, d > 0 ? X + a : X - a - n + 1, y + b, n, h > .5 ? 1 : 2); h > .5 ? E(-3, -91, 4, R_) : E(6, -80, 4, R_) }
}
/* what stands behind the winner, drawn before the body */
function aura(g, way, x, y, u, d, id = 'ronin') {
  if (way === 23 && u >= 12) {      // the shadow gets up behind the man with its sword still raised, and sheathes it late
    const pn = u < 44 ? 'wind1' : u < 50 ? 'win0' : u < 58 ? 'noto0' : 'win1', k = Math.min(1, (u - 12) / 14, Math.max(0, (92 - u) / 16)), X = x - d * 25; if (k <= 0) return; const hh = Math.round(112 * k); g.save(); g.beginPath(); g.rect(X - 90, y - hh, 180, hh + 2); g.clip();
    const at = (m, i, j) => { const s = sprite(id, pn, 0, d, 0, 0, m); g.drawImage(s.c, X - s.ox + i, y - s.oy + j) }; for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) at(3, i, j); at(1, 0, 0); for (const i of [3, 7]) rect(g, R_, X + d * i, y - 46, 2, 1); g.restore() }
  if (way === 24 && u >= 14) boneHand(g, x, y, u, d, 0);
  if (way === 25) wolfShade(g, x, y, u, d);
}
/* 白蔵's hand comes out of the ground: palm and far fingers behind the winner's feet, thumb and near finger before them */
function boneHand(g, x, y, u, d, near) {
  const h = boneLift(u), k = Math.min(1, (u - 14) / 14), top = y - h + 2, bone = (a, b, r) => { for (const [c, w] of [[K, r + 1], [W_, r]]) { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])) || 1; for (let i = 0; i <= n; i += .5) discB(g, c, Math.round(a[0] + (b[0] - a[0]) * i / n), Math.round(a[1] + (b[1] - a[1]) * i / n), w); for (const e of [a, b]) discB(g, c, Math.round(e[0]), Math.round(e[1]), w + (w > 2 ? 1 : 0)) } };
  g.save(); g.beginPath(); g.rect(x - 60, y - 110, 120, 111); g.clip();
  if (!near) { for (const o of [-4, 4]) bone([x + o, top + 9], [x + o * 1.3, y + 8], 2); for (const [o, l] of [[-24, 15], [-13, 21], [13, 22], [24, 17]]) { const a = [x + d * o * .7, top + 5], b = [x + d * o * 1.15, top - l * .35 * k], c = [x + d * o * 1.02, top - l * k]; bone(a, b, 2); bone(b, c, 1) } for (const o of [-14, -5, 5, 14]) bone([x + o * .5, top + 9], [x + o, top + 4], 2) }
  else { bone([x - 15, top + 4], [x + 15, top + 4], 2); bone([x + d * 17, top + 5], [x + d * 28, top - 1], 2); bone([x + d * 28, top - 1], [x + d * 27, top - 9 * k], 1) }
  g.restore();
}
/* the red cloth of the winner's own scarf, or a plain red one from the sleeve */
const wayCloth = () => { const s = !MYGEAR[6] && SCARF[MYGEAR[4]]; return s && s.c ? s.c : [R_, R_] }, HATTED = G => !G[6] && (G[1] === 0 || G[1] === 4);
/* what flies about besides the body. d: the way the winner faces */
function flourish(g, way, x, y, u, d, tip) {
  if (way === 11 && tip && u >= 20 && u < 44) { const r = Math.round([3, 6, 9, 11, 10, 8, 6, 5, 4, 3, 2, 1][Math.floor((u - 20) / 2)]), X = x + tip[0], Y = y + tip[1]; rect(g, K, X - r - 1, Y - 1, r * 2 + 3, 3); rect(g, K, X - 1, Y - r - 1, 3, r * 2 + 3); rect(g, W_, X - r, Y, r * 2 + 1, 1); rect(g, W_, X, Y - r, 1, r * 2 + 1); if (r > 4) rect(g, R_, X - 1, Y - 1, 3, 3) }
  if (way === 13 && u >= 11 && u < 64) {      // a rice ball, one bite smaller each time
    const n = u < 24 ? 0 : u < 38 ? 1 : u < 52 ? 2 : 3, up = u >= 20 && (u - 20) % 14 <= 6, X = Math.round(x + d * (up ? 14 : 18)), Y = y - (up ? 31 : 23); if (n < 3) for (const o of [1, 0]) for (let i = 0; i < 8; i++) { const w = Math.min(5, 1 + i * .7); for (let q = -Math.round(w); q <= w; q++) if (!(n && (q * -d + 5) * .8 + (7 - i) * .5 > 11 - n * 3.2)) rect(g, o || i > 4 && Math.abs(q) < 3 ? K : W_, X + q - o, Y - 4 + i - o, 1 + o * 2, 1 + o * 2) } }
  if (way === 15 && u >= 16 && u < 50) {      // the sword itself, turning in the air; it comes down into the 鞘 or the hand
    const t = (u - 16) / 34, put = hasSaya('ronin', MYGEAR), k = u < 46 ? Math.floor((u - 16) / 2) % 8 : put ? 4 : 2, a = k * Math.PI / 4, s = sprite('ronin', 'tool' + k, 0, d), cx = x + d * (12 - 2 * t), cy = y - 60 - 200 * t * (1 - t) + (put ? 36 : 30) * t; g.drawImage(s.c, Math.round(cx - d * Math.cos(a) * 14 * (1 - t)) - s.ox, Math.round(cy + Math.sin(a) * 14 * (1 - t)) + 62 - s.oy) }
  if (way === 16 && u >= 17 && u < 50) {      // the hat, or a coin for whoever wears none
    const t = (u - 17) / 33, hat = HATTED(MYGEAR), X = Math.round(x + d * (hat ? 2 + 10 * Math.sin(t * 3.14) : 15)), Y = Math.round(y - 54 - 150 * t * (1 - t)), w = Math.cos(t * Math.PI * 4); if (hat) { const r = (HEAD['g' + MYGEAR[1]] || HEAD.ronin).r, m = Math.max(.25, Math.abs(w)); for (const o of [1, 0]) for (let j = 0; j < 7; j++) for (let i = 0; i < 21; i++) { const c = r[j][i]; if (c === '.') continue; rect(g, o ? K : { K, L: L_, W: W_, D: D_ }[c], X + (i - 10) * d - o, Y + (j - 6) * m * (w < 0 ? -1 : 1) - o, 1 + o * 2, 1 + o * 2) } }
    else { const v = Math.max(1, Math.abs(Math.cos(u * .8)) * 4); rect(g, K, X - v - 1, Y - 5, v * 2 + 2, 10); rect(g, W_, X - v, Y - 4, v * 2, 8); if (v > 2) rect(g, K, X - 1, Y - 1, 2, 2) } }
  if (way === 17 && u >= 24) for (let i = 0; i < 3; i++) {      // a pale light goes up from the fallen
    const t = u - 24 - i * 6; if (t < 0 || t > 60) continue; const X = Math.round(x + d * (40 + i * 9) + Math.sin(t / 8 + i) * 4), Y = Math.round(y - 6 - t * 1.1), r = [4, 3, 2][i]; discB(g, K, X, Y, r + 1); discB(g, i ? L_ : W_, X, Y, r); for (let j = 1; j < 8; j++) rect(g, i ? D_ : L_, X + Math.sin(t / 8 + i - j * .3) * 2, Y + r + j, 1, 1) }
  if (way === 18 && u >= 13 && u < 58) { const c = wayCloth(), hx = x + d * (u < 42 ? 12 : 10), hy = y - (u < 42 ? 58 : 42);
    if (u < 42) { const n = Math.min(62, (u - 12) * 4); for (const o of [1, 0]) for (let i = 0; i < n; i++) { const v = Math.sin(i / 8 - u / 3) * Math.min(5, i / 7); rect(g, o ? K : c[Math.floor(i / 9) % c.length], hx - d * i, hy - 3 + v - i * .06 - o, 1 + o, 4 + o * 2) } }
    else { const k = (u - 42) / 16, n = 54 * (1 - k) + 14, turn = u / 2.4; for (const o of [1, 0]) for (let i = 0; i < 46; i++) { const a = i / 46 * 3.3 - .1; rect(g, o ? K : c[Math.floor(i / 9) % c.length], x + d + Math.cos(a) * 10, y - 41 + Math.sin(a) * 4 - o, 2 + o, 3 + o * 2) }      // round the neck, while the loose end whips about it and gets shorter
      for (const o of [1, 0]) for (let i = 0; i < n; i++) { const a = turn - i / n * 1.9, r = 9 + i * .42; rect(g, o ? K : c[Math.floor(i / 9) % c.length], x + d * (Math.cos(a) * r + 1), y - 41 + Math.sin(a) * r * .3 - i * .12 - o, 2 + o, 3 + o * 2) } } }
  if (way === 19 && u >= 6 && u < 52) {      // a bamboo flask: one mouthful, the rest over the blade
    const p = u >= 26, a = p ? -.5 : .75, hx = x + d * (p ? 19 : 14), hy = y - 46; for (const o of [1, 0]) for (let i = -6; i <= 6; i += .5) { const X = hx + d * Math.cos(a) * i * (p ? 1 : 1), Y = hy - Math.sin(a) * i; rect(g, o ? K : Math.round(i) === -3 || Math.round(i) === 3 ? D_ : L_, X - 1 - o, Y - 1 - o, 3 + o * 2, 3 + o * 2) }
    if (p) for (let i = 0; i < 16; i++) { const t = u - 28 - i; if (t < 0) continue; const X = hx + d * (6 + i % 3), Y = hy + 4 + t * 1.6; if (Y < y - 31) rect(g, W_, X, Y, 1, 3); else { const q = t - 8, v = i % 5; if (q > 0 && q < 17) rect(g, i < 7 && i % 2 ? R_ : W_, X + d * (v * 3 - 5) , y - 30 + q * q * .11, 1, 2) } } }
  if (way === 20 && u >= 26) {      // a small bird takes the raised knee for a branch
    const t = Math.min(1, (u - 26) / 22), X = Math.round(x - d * 16 + d * (1 - t) * 90), Y = Math.round(y - 23 - Math.sin(t * 1.57 + 1.57) * 46), hop = t === 1 && u % 34 < 4 ? 1 : 0, v = t < 1 ? -d : d, r = t < 1 ? Math.floor(u / 3) % 2 ? ['...DD......', '...DDD.WWW.', '....DDDWKWR', 'WWWWWWWWWW.', '..WWWWWWW..'] : ['.......WWW.', '.......WKWR', 'WWWWWWWWWW.', '..WDDDWWW..', '...DDD.....'] : ['......WWW..', '......WKWR.', 'W....WWWW..', '.WWDDDWWW..', '...WWWWW...', '....K.K....']; for (const o of [1, 0]) r.forEach((q, j) => [...q].forEach((c, i) => { if (c !== '.' && !(o && c === 'K' && j === 5)) rect(g, o ? K : { K, W: W_, D: D_, R: R_ }[c], X + (i - 5) * v - o, Y - 5 + j - o - hop, 1 + o * 2, 1 + o * 2) })) }
  if (way === 21 && u >= 13) {      // a paper umbrella, red and white, and the rain that comes with it
    const k = Math.min(1, (u - 13) / 7), X = x + d * 3, Y = y - 62, w = Math.round(6 + 26 * k), hh = Math.round(30 - 12 * k); if (u > 22) for (let i = 0; i < 46; i++) { const px = X - 88 + i * 37 % 176, t = (u * 5 + i * 53) % 150, py = y - 138 + t, off = Math.abs(px - X) < w; if (py < y - 6 && !(off && py > Y - hh - 7)) rect(g, i % 3 ? L_ : W_, px, py, 1, 7); else if (!off && py < y) rect(g, W_, px - 2 + (t % 2) * 4, y - 1 - t % 3, 1, 1); if (off && i % 6 === 0) rect(g, W_, X + (i % 12 ? -w - 1 : w + 1), Y + (u * 3 + i * 9) % 58, 1, 3) }
    for (let j = 0; j < 30; j++) rect(g, K, X + d * (j / 30) * 8 - 1, Y - 2 + j, 3, 1); for (let j = 0; j < 30; j++) rect(g, L_, X + d * (j / 30) * 8, Y - 2 + j, 1, 1);
    for (const o of [1, 0]) for (let i = -w - o; i <= w + o; i++) { const v = i / (w + o), top = Math.sqrt(Math.max(0, 1 - v * v)) * hh, seg = Math.floor((v + 1) * 3), low = Math.sin((v + 1) * 3 % 1 * Math.PI) * 2; rect(g, o ? K : seg % 2 ? W_ : R_, X + i, Y - top - o, 1, top + 1 - low + o * 2) }
    for (const v of [-.66, -.33, 0, .33, .66]) for (let j = 0; j < hh * Math.sqrt(1 - v * v) - 1; j++) rect(g, K, X + v * w * Math.sqrt(1 - (j / hh) ** 2), Y - j, 1, 1); rect(g, K, X - 2, Y - hh - 4, 4, 5); rect(g, L_, X - 1, Y - hh - 3, 2, 3); rect(g, K, x + d * 10 - 1, y - 38, 4, 5); rect(g, W_, x + d * 10, y - 37, 2, 3) }
  if (way === 24 && u >= 14) boneHand(g, x, y, u, d, 1);
  if (way === 14 && u >= 18) for (let i = 0; i < 5; i++) {      // fox fires come one by one and circle
    const t = u - 18 - i * 6; if (t < 0) continue; const a = i * 1.257 + u * .05, k = Math.min(1, t / 10), X = Math.round(x + Math.cos(a) * 32 * k), Y = Math.round(y - 40 + Math.sin(a) * 20 * k), h = (7 + (Math.floor(u / 4) + i) % 3 * 2) * k, w = 4 * k;
    discB(g, K, X, Y, Math.round(w + 1)); for (let j = 0; j < h; j++) { const q = w * (1 - j / h); rect(g, R_, X - q + Math.sin(j / 2 + u / 4 + i), Y - 1 - j, Math.max(1, q * 2), 1) } discB(g, R_, X, Y, Math.round(w)); discB(g, W_, X, Y + 1, Math.round(w * .45)) }
  if (way === 3) return petals(g, x, y, u);
  if (way === 5 && u >= 16) for (let i = 0; i < 26; i++) {      // the blood leaves the blade in one arc and stays where it falls
    const t = (u - 16) * 1.5, vx = 1 + i % 9 * .42 + (i * 7 % 5) * .1, vy = -2.1 + i % 7 * .42, f = 1 + i * 5 % 4, y0 = -38 + i % 6 * 4, land = (-vy + Math.sqrt(vy * vy - .4 * (y0 - f))) / .2, q = Math.min(t, land);
    const X = Math.round(x + d * (22 + vx * q)), Y = Math.round(y + y0 + vy * q + .1 * q * q); if (t < land) rect(g, R_, X, Y, i % 3 ? 2 : 3, 2); else rect(g, R_, X - 1, Y, 3 + i % 3, 1) }
  if (way === 7 && u >= 32) {      // the sheet of paper sails down behind the fallen foe
    const t = u - 32, k = Math.min(1, t / 76), X = Math.round(x + d * (22 + k * 34 + Math.sin(t / 9) * 7 * (1 - k))), Y = Math.round(y - 56 + k * 54), w = k === 1 ? 5 : [5, 4, 2, 4][Math.floor(t / 6) % 4];
    rect(g, K, X - w - 1, Y - 3, w * 2 + 2, 6); rect(g, W_, X - w, Y - 2, w * 2, 4); rect(g, R_, X - 1, Y - 2, Math.min(3, w), 4) }
  if (way === 9 && u >= 20 && u < 74) for (const c of [K, L_, W_]) for (let i = 0; i < 13; i++) {      // a ball of smoke, thinning as it climbs
    const t = u - 20 - i % 4, a = i * 2.4; if (t < 0) continue; const r = (t < 7 ? 4 + t * 1.4 : 13.8 - (t - 7) * .32) * (.7 + i % 3 * .16) ; if (r < 3) continue; const z = r + (c === K ? 1 : c === W_ ? -3 : 0), v = i % 3 ? 1 : .35;
    const s = Math.min(1, t / 9); discB(g, c, Math.round(x + Math.cos(a) * 15 * s * v + (c === W_ ? 1 : 0)), Math.min(y - Math.round(z), Math.round(y - 27 + Math.sin(a) * 20 * s * v - t * (.2 + i % 5 * .1))), Math.round(z)) }
}
for (let i = 0; i < 8; i++) POSE['tool' + i] = { hip: [-1, -25], nk: [1, -62], ff: 6, bf: -7, h: [0, -62], a: i * 45, fh: [0, -62] };      // the weapon alone, see 'only' in drawFighter
for (let i = 7; i >= 0; i--) POSE['mawa' + i] = { ...POSE.mawa0, a: 40 - i * 45 };        // the blade turns once round in the hand every sixteen frames
for (const i of [0, 1, 2, 3]) POSE['road' + i] = { ...POSE['walk' + i], h: [11, -23], a: -50 };        // on the road: the blade hangs low, nobody to face
for (const i of [1, 2, 3]) POSE['cw' + i] = { ...POSE.cw0, a: -90 * i };                             // 鎖鎌: the sickle circles overhead
for (const i of [0, 1, 2]) POSE['ct' + i] = { hip: [4, -20], nk: [11, -36], ff: 20, bf: -15, h: [23, -33], a: 0, chain: [14, 30, 44][i] };
/* the same moments held differently for each kind of weapon; anything not listed keeps the sword's pose */
const every = (names, o) => Object.fromEntries(names.split(' ').map(n => [n, o]));
const STAND = 'idle0 idle1 walk0 walk1 walk2 walk3', REST = { ...every('win0 win1 road0 road1 road2 road3', { h: [13, -27], a: 88 }), hit0: { a: -8 }, kneel0: { h: [14, -14], a: 8 } };
/* long weapons in the newer 所作: shaken level, laid on the shoulder, wiped along the shaft */
const POLISH = { chi0: { a: 100, h: [3, -46] }, chi1: { a: -4, h: [20, -27] }, kata0: { a: 152, h: [12, -36] }, kata1: { a: 160, h: [11, -33] }, nug0: { a: 12 }, nug1: { a: 12 }, nug2: { a: 60, h: [4, -30] }, miz1: { a: 12 }, nag0: { a: 70 }, nag1: { a: 84, h: [8, -56] }, mie0: { a: 150 }, mie1: { a: 140, h: [-10, -40] }, mie2: { a: 146, h: [-11, -39] }, ...every('mawa0 mawa1 mawa2 mawa3 mawa4 mawa5 mawa6 mawa7', { h: [9, -59] }), tate0: { a: 88, h: [18, -34], nh: [18, -42] }, tate1: { a: 88, h: [19, -27], nh: [19, -36] }, kaka0: { a: 70 }, kaka1: { a: 82, h: [8, -58] } };
const MOVES = {
  yari: { ...every(STAND, { h: [12, -30], a: 9 }), dash0: { h: [8, -27], a: 6 }, hop0: { a: 20 }, ...REST, wind0: { h: [5, -31], a: 5 }, wind1: { h: [-2, -32], a: 1, nk: [-5, -40] }, wind2: { h: [-8, -32], a: 0, hip: [-5, -21], nk: [-7, -39] },
    act0: { h: [27, -32], a: 0 }, act1: { h: [27, -31], a: 0 }, rec0: { h: [20, -30], a: -3 }, rec1: { h: [13, -30], a: 5 }, feint0: { h: [4, -31], a: 6 }, bash0: { h: [12, -26], a: 70 } },
  nagi: { ...every(STAND, { h: [13, -28], a: 58 }), ...REST, wind0: { h: [6, -36], a: 116 }, wind1: { h: [-3, -37], a: 156 }, wind2: { h: [-8, -34], a: 184 }, act0: { h: [23, -32], a: 24 }, act1: { h: [26, -28], a: -6 }, rec0: { h: [21, -25], a: -16 }, rec1: { h: [15, -27], a: 24 }, feint0: { h: [6, -34], a: 100 } },
  nito: { ...every(STAND, { h: [14, -33], a: 52, h2: [13, -22], a2: -4 }), ...every('wind0 wind1 wind2', { h2: [13, -28], a2: 24 }), act0: { h2: [-3, -30], a2: 172 }, act1: { h2: [-4, -31], a2: 178 }, guard0: { h: [13, -36], a: 128, h2: [13, -26], a2: 52 } },
  sai: { ...every(STAND, { h: [15, -35], a: 34, h2: [13, -26], a2: 8 }), wind0: { h: [4, -34], a: 8, h2: [14, -32], a2: 40 }, wind1: { h: [-3, -34], a: 2, h2: [15, -32], a2: 44 }, wind2: { h: [-7, -33], a: 0, h2: [15, -32], a2: 48 }, act0: { h: [29, -34], a: 0, h2: [1, -28], a2: 10 }, act1: { h: [29, -33], a: 0, h2: [0, -28], a2: 10 }, rec0: { h: [22, -30], a: -6, h2: [4, -26], a2: 14 }, rec1: { h: [16, -32], a: 14 }, guard0: { h: [13, -37], a: 118, h2: [13, -25], a2: 62 }, feint0: { h: [5, -34], a: 12 } },
  jitte: every(STAND, { h: [15, -33], a: 42 }),
  kunai: { ...every(STAND, { h: [15, -32], a: 12 }), dash0: { h: [6, -26], a: 184 } },
  kusari: { ...every(STAND, { h: [14, -32], a: 62, h2: [6, -20] }), wind0: POSE.cw3, wind1: POSE.cw0, wind2: POSE.cw1, act0: POSE.ct1, act1: POSE.ct2, rec0: POSE.cr0 },
};
/* 蛇腹剣: whole, then trailing behind, then reared up like a snake; it strikes over the top, drops, and is drawn back in along the ground.
   j: where the blade runs, from the hand to the point. f = how far it reaches; no j = the joints are closed and it is a sword */
for (const k in MOVES) if (MOVES[k].win1) Object.assign(MOVES[k], POLISH);
POSE.wind3 = POSE.wind2; POSE.act2 = POSE.act1; POSE.rec2 = POSE.rec1;
MOVES.jabara = {
  wind0: { hip: [-2, -22], nk: [1, -39], h: [13, -24], a: -24 },
  wind1: { hip: [-3, -21], nk: [0, -37], h: [-6, -22], a: 200, j: () => [[-20, -13], [-34, -4], [-50, -3]] },
  wind2: { hip: [-4, -22], nk: [-4, -40], h: [-7, -46], a: 170, j: () => [[-22, -40], [-36, -46], [-42, -62], [-34, -76]] },
  wind3: { hip: [-5, -21], nk: [-6, -39], h: [0, -58], a: 150, j: () => [[-15, -54], [-29, -61], [-31, -79], [-17, -90], [-4, -84]] },
  act0: { hip: [3, -21], nk: [9, -37], h: [19, -48], a: 80, j: f => [[14, -66], [26, -80], [f * .62, -76], [f * .8, -60]] },
  act1: { h: [24, -36], a: 24, j: f => [[f * .5, -49], [f * .74, -44], [f, -31]] },
  act2: { h: [25, -30], a: 0, j: f => [[f * .5, -25], [f * .66, -36], [f * .82, -27], [f, -36]] },
  rec0: { h: [22, -20], a: -30, j: f => [[f * .5, -6], [f * .64, -11], [f * .78, -4], [f * .95, -3]] },
  rec2: { hip: [3, -21], nk: [9, -37], ff: 17, bf: -13, h: [15, -24], a: -40, j: () => [[26, -9], [35, -13], [43, -4], [52, -3]] },
  rec1: { h: [14, -27], a: 10 },
  reel0: { hip: [-2, -20], nk: [-4, -37], h: [9, -30], a: 0, j: () => [[20, -32], [29, -39], [36, -31], [30, -25]] },
  stag0: { j: () => [[-24, -66], [-38, -60], [-42, -44], [-52, -36]] },
};
/* 白蔵: no weapon but his own arm. It folds up like a carpenter's rule, joint on joint, and shoots out straight; then it falls and is dragged home.
   j: the joints after the shoulder, the last one the hand. fist: the fingers have closed */
MOVES.bone = {
  ...every(STAND + ' road0 road1 road2 road3', { j: () => [[21, -21], [27, -34]] }), ...every('win0 win1', { j: () => [[24, -44], [22, -62]] }), guard0: { j: () => [[22, -25], [25, -45]], fist: 1 }, gstun0: { j: () => [[20, -26], [22, -44]], fist: 1 },
  wind0: { hip: [-2, -22], nk: [1, -39], j: () => [[23, -26], [17, -18]], fist: 1 },
  wind1: { hip: [-3, -21], nk: [0, -38], j: () => [[26, -38], [17, -46], [26, -53]], fist: 1 },
  wind2: { hip: [-4, -22], nk: [-2, -39], j: () => [[27, -40], [15, -48], [27, -56], [17, -65]] },
  wind3: { hip: [-5, -21], nk: [-4, -39], j: () => [[27, -40], [13, -48], [27, -56], [13, -64], [23, -74]] },
  act0: { hip: [-1, -21], nk: [-2, -38], j: f => [[f * .36, -47], [f * .5, -54], [f * .62, -47], [f * .74, -50], [f * .86, -44]] },
  act1: { hip: [-1, -21], nk: [-3, -36], j: f => [[f * .3, -35], [f * .44, -33], [f * .58, -35], [f * .72, -32], [f * .85, -34], [f - 4, -33]] },
  act2: { hip: [-1, -21], nk: [-3, -36], j: f => [[f * .3, -31], [f * .44, -35], [f * .58, -31], [f * .72, -35], [f * .85, -31], [f - 3, -32]], fist: 1 },
  rec0: { hip: [-1, -21], nk: [-2, -37], j: f => [[f * .33, -20], [f * .46, -7], [f * .6, -11], [f * .73, -4], [f * .85, -8], [f - 5, -4]] },
  rec2: { hip: [0, -21], nk: [0, -38], j: () => [[21, -20], [27, -8], [33, -13], [41, -4]] },
  rec1: { j: () => [[23, -18], [31, -20]] },
  reel0: { hip: [-2, -20], nk: [-3, -37], j: () => [[23, -24], [30, -34], [24, -40], [34, -36]], fist: 1 },
  stag0: { j: () => [[18, -52], [6, -66], [-8, -66], [-20, -76]] }, brk0: { j: () => [[14, -18], [22, -6]] }, bash0: { j: () => [[24, -24], [33, -30]], fist: 1 }, hit0: { j: () => [[22, -20], [31, -14]] },
  ...every('parry0 def0 def1 def2', { j: () => [[27, -30], [29, -52]] }), feint0: { j: () => [[26, -38], [18, -46], [27, -52]], fist: 1 }, dash0: { j: () => [[24, -20], [33, -27]] }, hop0: { j: () => [[25, -28], [25, -46]] }, kneel0: { j: () => [[24, -14], [31, -4]] },
};
MOVES.fan = { ...MOVES.sai, wind0: { h: [10, -46], a: 80, h2: [13, -26], a2: 8 }, wind1: { h: [7, -55], a: 110, h2: [13, -26], a2: 8 }, wind2: { h: [3, -60], a: 135, h2: [13, -26], a2: 8 } };
/* 天秤棒: held by the middle. One end comes down, and the other follows it round */
MOVES.tenbin = { ...every(STAND, { h: [11, -28], a: 24 }), ...REST, ...every('win0 win1', { h: [11, -30], a: 82 }), wind0: { h: [7, -36], a: 100 }, wind1: { h: [1, -41], a: 132 }, wind2: { h: [-4, -42], a: 158 }, act0: { h: [22, -34], a: 26 }, act1: { h: [24, -29], a: -4 }, rec0: { h: [20, -25], a: -18 }, rec1: { h: [14, -27], a: 10 },
  guard0: { h: [13, -32], a: 84 }, gstun0: { h: [9, -32], a: 96 }, feint0: { h: [7, -36], a: 90 }, xw0: { hip: [-1, -22], nk: [2, -39], ff: 13, bf: -12, h: [6, -31], a: 204, h2: 0 }, xa0: { hip: [5, -20], nk: [13, -35], ff: 21, bf: -15, h: [24, -30], a: 4, h2: 0 }, bash0: { h: [13, -27], a: 84 }, stag0: { h: [-6, -50], a: 150 }, brk0: { h: [-10, -26], a: 200 } };
const stem = id => id.split('#')[0].replace(/2$/, '');      // 'nobushi#5' and 'gensai2' are looks of 野武士 and 玄斎
const foeOf = id => FOES.find(F => F.id === stem(id) || F.rage && F.rage.look === id);      // an angry chief has a second look, but it is still the same foe
const OX = 104, OY = 146;
/* 作り変え: what お絹 has done to the clothes in G: [colour, cut, crest] of the robe, then of the hakama (see DYES, CUTS, CRESTS in gear.js). main.js fills it in; a costume never shows any */
const UNSEWN = [0, 0, 0, 0, 0, 0]; let SEW = G => UNSEWN;
/* 飾り: which trinket hangs from the weapon in G (see CHARMS in gear.js). main.js fills it in */
let CHARM = G => 0;
/* 色: 0 as it was made, 1 red, 2 black, 3 bare steel (see HUES in gear.js). main.js fills it in */
let HUE = G => 0;
/* 見立て: 0 its own shape, otherwise which of MITATE (gear.js) it is drawn as. main.js fills it in */
let SHAPE = G => 0;
/* where it is tied, measured along the weapon from the hand: at the butt, or under the blade of a pole */
const TIE = { yari: 29, nagi: 23, jitte: -8, sai: -6, kunai: -7, kusari: -7, gunbai: -7, fan: 0, ikari: -12, jabara: -8 };
/* keepsakes of the ten chiefs, dot by dot: [on the weapon, enlarged at the forge] */
const KEEP = {
  9: [['..LLL..', '.LWLLD.', 'WWWWWWW', 'LDWDWDD', '.DDDDD.'], ['....LLLLL....', '..LLWWLLLDD..', '.LWWLLLLLDDD.', '.LWLLLLLLLDD.', 'RWWWRWWWRWWWR', 'DWWWDWWWDWWWD', 'LDWDDDWDDDWDD', 'LLWWDDWWDDWWD', '.LDWDDDWDDDW.', '..DDDDDDDDD..']],
  10: [['.WWWW..', 'WWL....', 'WW...R.', 'WWL..W.', '.WWWWL.'], ['....WWWW.....', '..WWWL.......', '.WWWL........', '.WWL....RR...', 'WWWL...RRRR..', 'WWWL...RRRR..', 'WWWWL...RR.W.', '.WWWWL....WW.', '.LWWWWWWWWWL.', '..LWWWWWWWL..', '....LLLLL....']],
  11: [['.WWWWW.', 'WWWWWWL', 'WKKWKKL', 'WWWKWWL', '.WKWKW.'], ['...WWWWWWW...', '.WWWWWWWWWWL.', '.WWWWWWWWWWL.', 'WWWWWWWWWWWLL', 'WWKKKWWKKKWLL', 'WWKRKWWKRKWLL', 'WWKKKWWKKKWL.', '.WWWWKKWWWWL.', '..WWWWWWWWL..', '..WKWKWKWKL..', '..WWWWWWWWL..']],
  12: [['...R...', '.R.RR..', '.RRRRR.', 'RRWWRRR', 'RWWWWRR', '.RWWRR.'], ['......R......', '.....RR......', '..R..RRR..R..', '..RR.RRRR.RR.', '.RRRRRRWRRRR.', '.RRRRWWWRRRR.', 'RRRWWWWWWRRRR', 'RRWWWLWWWWRRR', 'RRWWLLLWWWRR.', '.RRWWLWWWRRR.', '..RRRWWRRRR..', '....RRRRR....']],
  13: [['W..W..W', '.W.W.W.', '..WWW..', 'WWWRWWW', '..WWW..', '.W.W.W.', 'W..W..W'], ['......W......', '.W..W.W.W..W.', '..W..WWW..W..', '...W..W..W...', '.W..W.W.W..W.', '..W..WWW..W..', 'WWWWWWRWWWWWW', '..W..WWW..W..', '.W..W.W.W..W.', '...W..W..W...', '..W..WWW..W..', '.W..W.W.W..W.', '......W......']],
  14: [['.R.R.R.', 'RRWWWRR', '.W...W.', 'RW...WR', '.W...W.', 'RRWWWRR', '.R.R.R.'], ['...R..R..R...', '..RR.RRR.RR..', 'R..RRRWRRR..R', 'RRRRW...WRRRR', '.RRW.....WRR.', '.RW.......WR.', 'RRW.......WRR', '.RW.......WR.', '.RRW.....WRR.', 'RRRRW...WRRRR', 'R..RRRWRRR..R', '..RR.RRR.RR..', '...R..R..R...']],
  15: [['..WLW..', '.L...L.', 'W.....W', '.L...L.', '..WRW..', '...R...'], ['....WW.LL....', '....WW.LL....', '.LL.......WW.', '.LL.......WW.', 'WW.........LL', 'WW.........LL', '.LL.......WW.', '.LL.......WW.', '....WWRLL....', '....WRRRL....', '......R......', '.....RRR.....', '.....R.R.....']],
  16: [['.KKKKK.', 'KWWWWWK', 'WKKWKKW', 'WWWWWWL', '.WRRWL.', '..WWL..'], ['..KKKKKKKKK..', '.KKWWWWWWWKK.', '.KWWWWWWWWWK.', '.WWDDWWWDDWW.', '.WWWWWWWWWWW.', '.WKKKWWWKKKL.', '.WWWWWLWWWWL.', '.WWWWWLWWWWL.', '..WWWRRRWWL..', '..WWWWRWWWL..', '...WWWWWWL...', '....WWWWL....']],
  17: [['..WWW..', '.WWRWW.', '.WKKWW.', '.WKKKW.', '.WWKWL.', '.WLLLL.'], ['....WWWWW....', '..WWWWRWWWW..', '..WWWWWWWWL..', '..WWKWWWWWL..', '..WWKKKKWWL..', '..WKKKKKKWL..', '..WWKKKKKWL..', '..WWKKKKWWL..', '..WWWKKKKWL..', '..WWWWWKWWL..', '..WWWWWKWWL..', '..LLLLLLLLL..']],
  18: [['W..R..W', 'WW.D.WW', '.WDDDW.', '.DLDLD.', 'RRRRRRR', 'D.K.K.D'], ['W...........W', 'WW....R....WW', 'WWW..RRR..WWW', '.WWW.DDD.WWW.', '..WWWDDDWWW..', '...DDWWWDD...', '..DDLDDDLDD..', '..DLDDDDDLD..', '.RRRRRRRRRRR.', '.LDDDDDDDDDL.', 'DDLDKRKRKDLDD', 'DD..KKKKK..DD']],
};
for (const k of ['nito', 'sai', 'fan']) (MOVES[k] = MOVES[k] || {}).chi1 = { h2: [0, -25], a2: 198 };      // the second blade is held back, clear of the ground
(MOVES.ikari = MOVES.ikari || {}).chi1 = { a: -12 }; MOVES.ikari.kneel0 = { a: -12 };      // laid on the ground, not through it
/* what cannot be sheathed is laid on the shoulder, stood upright or held low after a win */
for (const k of ['club', 'soroban', 'ikari', 'beam']) MOVES[k] = { ...MOVES[k], win1: { h: [12, -33], a: 150 } };
for (const k of ['jitte', 'kunai', 'gunbai', 'kyuri']) MOVES[k] = { ...MOVES[k], win1: { h: POSE.win0.h, a: -36 } };
MOVES.staff = { ...MOVES.staff, win0: { h: [13, -27], a: 88 }, win1: { h: [13, -27], a: 88 } }; MOVES.kasa = { ...MOVES.kasa, win1: { h: [12, -29], a: -60 } };
for (const k of ['ikari', 'kyuri', 'kasa']) Object.assign(MOVES[k], every('road0 road1 road2 road3', MOVES[k].win1));
/* who wears a 鞘: everybody with a real sword and a waist to put it on */
function hasSaya(id, G) {
  const B = BODY_OF[id], own = G; G = G || PLAIN; const me = id === 'ronin', wp = own || me ? GEAR[0].items[G[0]].kind || 'blade' : B.wp || (B.club ? 'club' : B.staff ? 'staff' : 'blade'), n = own || me ? SHAPE(G) : 0, as = n && MITATE[G[0]] && MITATE[G[0]][n - 1] ? MITATE[G[0]][n - 1][3] : '';
  return (wp === 'blade' || wp === 'nito' || wp === 'jabara') && ['', 'rapier', 'dagger', 'knight', 'flame', 'cutlass'].includes(as) && !(B.longneck || B.umb || B.cloth || B.toad || B.mirror || B.asura || B.noh || B.coffer || B.dome);
}
function keepsake(b, rows, x, y, flip) {
  const C = { W: W_, R: R_, D: D_, L: L_, K }, each = f => rows.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') f(x + (flip ? 1 : -1) * ((r.length >> 1) - i), y + j, C[c]) }));
  b.part(t => each((i, j) => t.set(i, j, 9)), W_); each((i, j, c) => b.set(i, j, c));
}
/* the trinket itself, hanging from [x, y]. sw: how far it swings back, wv: which of the four drawings, spin: the wearer is rushing */
function trinket(b, id, x, y, sw, wv, spin) {
  x = Math.round(x); y = Math.round(y); const w = [0, 1, 0, -1][wv], far = sw > 3 || sw < -3, cx = x + Math.round(far ? sw * .7 : sw), cy = y + (far ? 3 : 4), dot = (l, c) => l.forEach(([i, j]) => b.set(cx + i, cy + j, c));
  if (id < 3) { const c = id === 1 ? R_ : W_, u = far ? Math.sign(sw) * 2 : w; b.part(t => { t.line(x, y, cx, cy, 9); t.cap(cx, cy + 1, cx + u, cy + 4, .9, 1.4, 9) }, c); b.set(cx, cy, id === 1 ? W_ : R_); b.set(cx + u, cy + 5, id === 1 ? D_ : L_); return }
  b.line(x, y, cx, cy, id === 5 ? L_ : R_);
  if (KEEP[id]) keepsake(b, KEEP[id][0], cx + Math.round(w * .6), cy, id === 12 && wv % 2);
  else if (id === 3) { b.part(t => t.disc(cx, cy + 2, 2.2, 9), W_); dot([[-2, 2], [-1, 2], [0, 2], [1, 2], [2, 2]], L_); dot([[0, 3], [0, 4]], K) }
  else if (id === 4) { const o = (spin ? wv * 22.5 + 11 : w * 8) * Math.PI / 180, m = [cx, cy + 2]; for (let i = 0; i < 4; i++) { const n = o + i * Math.PI / 2, p = (r, z) => [m[0] + Math.cos(n + z) * r, m[1] + Math.sin(n + z) * r]; b.part(t => t.poly([m, p(3.9, 0), p(2.8, .8)], 9), i % 2 ? W_ : R_) } b.set(...m, K) }
  else if (id === 5) { b.part(t => { t.line(cx - 1, cy + 1, cx + 1, cy + 1, 9); for (const j of [2, 3, 4]) t.line(cx - 2, cy + j, cx + 2, cy + j, 9); t.line(cx - 1, cy + 5, cx + 1, cy + 5, 9) }, R_); dot(wv % 2 ? [[0, 2], [0, 3], [-1, 4], [0, 4], [1, 4]] : [[0, 3], [-1, 4], [0, 4], [1, 4]], W_); dot([[-1, 1], [0, 1], [1, 1]], L_) }
  else if (id === 7) { const u = Math.round(w * .5), l = [cx - 3 + u, cy + 5], r = [cx + 3 + u, cy + 5]; b.part(t => { t.line(cx, cy, ...l, 9); t.line(cx, cy, ...r, 9) }, L_); b.part(t => t.poly([[r[0] - 1, r[1]], [r[0] + 1, r[1] - 1], [r[0] + 2, r[1] + 3]], 9), W_); b.set(l[0], l[1], R_); b.set(l[0] - 1, l[1], R_); b.set(l[0] - 1, l[1] + 1, R_); b.set(l[0] + 1, l[1] - 1, R_) }
  else if (id === 8) { const u = w * .5; for (const d of [3, -3]) b.part(t => t.cap(cx + d * .3, cy + 1, cx + d + u, cy + 6, .6, .9, 9), W_); for (const d of [3, -3]) { b.set(cx + d * .7 + u, cy + 4, D_); b.set(cx + d + u, cy + 6, D_) } b.set(cx, cy, R_) }
  else { const u = Math.round(w * .6); b.part(t => { t.disc(cx, cy + 1, 1.2, 9); t.disc(cx + u, cy + 5, 2.2, 9) }, W_); dot([[-1, 2], [0, 2], [1, 2]], R_); dot([[u + 1, 6], [u + 2, 5], [u + 1, 7], [u, 7]], L_) }
}
/* the same six, larger and in more detail, for the counter at the forge */
function trinketBig(b, id, x, y, sw, wv, spin) {
  const w = [0, 1, 0, -1][wv], cx = x + sw, cy = y + (sw > 3 || sw < -3 ? 5 : 7);
  if (id < 3) { const c = id === 1 ? R_ : W_, e = [cx + sw * .6 + w, cy + 6]; b.part(t => t.line(x, y, cx, cy - 2, 9, .6), c); b.part(t => t.cap(cx, cy, ...e, 1.3, 2.5, 9), c); b.line(cx - 1, cy, cx + 1, cy, id === 1 ? W_ : R_); b.set(e[0] - 1, e[1] + 1, id === 1 ? D_ : L_); b.set(e[0] + 1, e[1] + 1, id === 1 ? D_ : L_); return }
  b.part(t => t.line(x, y, cx, cy - 2, 9, .5), id === 3 || id === 6 ? R_ : L_);
  if (KEEP[id]) keepsake(b, KEEP[id][1], cx + Math.round(w * .6), cy - 1, id === 12 && wv % 2);
  else if (id === 3) { b.part(t => t.disc(cx, cy + 2, 3.1, 9), W_); b.line(cx - 3, cy + 2, cx + 3, cy + 2, L_); b.set(cx, cy + 3, K); b.set(cx, cy + 4, K); b.set(cx - 1, cy + 3, K); b.set(cx + 1, cy + 3, K) }
  else if (id === 4) { const o = (spin ? wv * 22.5 + 11 : w * 8) * Math.PI / 180, m = [cx, cy + 3]; for (let i = 0; i < 4; i++) { const a = o + i * Math.PI / 2, p = (r, z) => [m[0] + Math.cos(a + z) * r, m[1] + Math.sin(a + z) * r]; b.part(t => t.poly([m, p(6, 0), p(4.6, .75)], 9), i % 2 ? W_ : R_) } b.disc(m[0], m[1], .8, K) }
  else if (id === 5) { const on = wv % 2; b.part(t => t.poly([[cx - 2, cy - 1], [cx + 2, cy - 1], [cx + 4, cy + 2], [cx + 4, cy + 5], [cx + 2, cy + 8], [cx - 2, cy + 8], [cx - 4, cy + 5], [cx - 4, cy + 2]], 9), R_); for (const j of [1, 6]) b.line(cx - 4, cy + j, cx + 4, cy + j, D_); b.set(cx + (on ? 1 : 0), cy + 2, W_); for (const j of [3, 4]) b.line(cx - 1, cy + j, cx + 1, cy + j, W_); b.line(cx - 2, cy - 1, cx + 2, cy - 1, L_); b.line(cx - 2, cy + 8, cx + 2, cy + 8, L_) }
  else if (id === 7) { const u = w * .5, l = [cx - 6 + u, cy + 9], r = [cx + 5 + u, cy + 8]; b.part(t => t.line(cx, cy, ...l, 9, .5), L_); b.part(t => t.line(cx, cy, ...r, 9, .5), L_); b.line(cx - 1, cy - 2, cx, cy, W_); b.line(cx + 2, cy - 1, cx, cy, W_);
    b.part(t => t.poly([[r[0] - 2.4, r[1] + .6], [r[0] + 2.2, r[1] - 2], [r[0] + 3.4, r[1] + 6]], 9), W_); b.line(...r, r[0] + 2, r[1] + 3, L_); b.part(t => { t.poly([[l[0] + 3, l[1] - 5], [l[0], l[1] - 4], [l[0] - 3.4, l[1] + 2], [l[0] - 1, l[1] + 1]], 9); t.poly([[l[0] + 3, l[1] - 4], [l[0] + 3.6, l[1] - 1], [l[0] + 1, l[1] + 4], [l[0], l[1] + 1]], 9) }, R_); b.line(l[0] + 3, l[1] - 4, ...l, W_) }
  else if (id === 8) { const f = (dx, dy) => { const n = Math.hypot(dx, dy), p = (s, o) => [cx + dx * s + w * .5 * s - dy / n * o, cy + dy * s + dx / n * o]; b.part(t => t.poly([p(.08, 0), p(.3, 1.7), p(.72, 2), p(1.04, 0), p(.72, -2), p(.3, -1.7)], 9), W_); for (const s of [.52, .8]) { b.line(...p(s, 0), ...p(s - .1, 2), D_); b.line(...p(s, 0), ...p(s - .1, -2), D_) } b.line(...p(0, 0), ...p(.9, 0), L_) }; f(3.4, 13); f(-7.4, 10); b.part(t => t.disc(cx, cy - 1, 1.3, 9), R_) }
  else { const u = cx + w * .4; b.part(t => t.disc(u, cy + 7, 3.4, 9), W_); b.part(t => t.disc(cx, cy + 1, 2.2, 9), W_); b.line(cx - 2, cy + 3, cx + 2, cy + 3, R_); for (const [i, j] of [[2, 7], [1, 8], [2, 6], [0, 9], [1, 9]]) b.set(u + i, cy + j, L_); b.set(cx + 1, cy + 1, L_) }
}
function drawFighter(id, pn, wv, rank, alt, G) {
  const only = /^tool/.test(pn), neckOut = /^kub(\d)(b?)/.exec(pn); if (neckOut) pn = 'win1'; const own = G, saya = !only && hasSaya(id, G); if (pn === 'noto0' && !saya) pn = 'win1'; G = G || PLAIN;
  const me = id === 'ronin', cos = me && COSTUME[G[6]], sc = /^mak/.test(pn) ? 0 : cos ? cos.cape && { c: [R_, R_], len: .9, two: 1 } : me && !(SCARF[G[4]] || {}).neck && SCARF[G[4]], neck = me && !cos && (SCARF[G[4]] || {}).neck, ft = cos ? cos.ft || FEET[0] : me ? FEET[G[5]] : BODY_OF[id].ft || FEET[0];
  let B = cos ? { ...cos, scarf: sc ? R_ : 0 } : me ? { ...BODY_OF.ronin, top: robeOf(G), arm: (c => [c[0], c[1] || c[0]])(robeOf(G)), leg: ['hak', hakamaOf(G), hakamaOf(G)], scarf: sc ? sc.c[0] : 0 } : BODY_OF[id], H = cos ? cos.head : me && HEAD['g' + G[1]] || HEAD[id], wp = own || me ? GEAR[0].items[G[0]].kind || 'blade' : B.wp || (B.club ? 'club' : B.staff ? 'staff' : 'blade'), q = MOVES[wp] && MOVES[wp][pn] ? { ...POSE[pn], ...MOVES[wp][pn] } : POSE[pn].nh && MOVES[wp] && MOVES[wp].win1 && MOVES[wp].win1.a > 80 && MOVES[wp].win1.a < 90 ? { ...POSE[pn], a: 88, h: [POSE[pn].h[0], -27] } : /^su/.test(pn) && !POSE[pn].nh && MOVES[wp] && MOVES[wp].win1 ? { ...POSE[pn], ...MOVES[wp].win1 } : POSE[pn], b = new Pix(216, 158, OX, OY), k = B.k || 1, hue = own || me ? HUE(G) : 0, forged = own || me ? G[7] & ~3 | hue : 0, mt = [W_, R_, D_, L_][hue], seen = own || me ? SHAPE(G) : 0, as = seen && MITATE[G[0]] && MITATE[G[0]][seen - 1] ? MITATE[G[0]][seen - 1][3] : '', Hl = hue ? hue === 3 ? D_ : W_ : L_, Tr = hue === 1 ? W_ : R_;
  if (B.coffer && /^(act|rec)/.test(pn)) {      // 千両 leaps when it bites: the hips go with the box, one foot lands under it, the other trails. It walks back while it recovers
    const far = foeOf(id).P.reach - 16, x = q.hip[0] + (far - q.hip[0]) * (pn === 'rec0' ? .66 : pn === 'rec1' ? .3 : 1), on = /^act/.test(pn); q = { ...q, hip: [x, on ? -23 : q.hip[1]], ff: x + (on ? 12 : 13), bf: x - (on ? 19 : 14) } }
  if (/^men\d/.test(pn) && MENFACE[id]) H = MENFACE[id][pn[3]] || H;
  { const off = pn === 'kas1' && HATTED(G); if (me && !cos && G[10]) H = masked(off ? 5 : G[1], G[10]); else if (off) H = HEAD.g5 } if (neckOut && B.longneck) { if (neckOut[2]) H = { n: [H.r[0].length - 1 - H.n[0], H.n[1]], r: H.r.map(r => [...r].reverse().join('')) } } else if (neckOut) { B = { ...B, neckup: neckOut[1] * 5 }; if (neckOut[2]) H = { n: [H.r[0].length - 1 - H.n[0], H.n[1]], r: H.r.map(r => [...r].reverse().join('')) } }
  /* 作り変え: rc the cut of the robe, hc of the hakama. A crest sits on a black round so that it can be read on any cloth */
  const sew = me && !cos ? SEW(G) : UNSEWN, gr = me && !cos ? G : PLAIN, rc = sew[1], hs = me && !cos && gr[3] > 16 ? gr[3] - 16 : 0, hc = hs ? 0 : sew[4] || [6, 7, 6, 8, 6, 3, 6][gr[3] - 10] || 0, rb = rc || gr[2] < 16 ? 0 : gr[2] - 15, lv = sew[6] | 0, bare = rc === 1 || rc === 2 || rc === 4,      // no sleeve to put a crest on
     crest = (x, y, v) => { if (!v) return; b.disc(x, y, 3.4, K); b.stamp(CRESTS[v][2], x - 2, y - 2) };
  const put = saya && PUT[pn]; if (put) { const o = put.out || 0; q = { ...q, ...put, nh: put.nh || POSE[pn].nh, h2: 0, a: 200, h: [q.hip[0] + 9 + o * .94, q.hip[1] - o * .34] }; if (o) q.fh = [q.hip[0] + 8, q.hip[1]] } else if (pn === 'win1' && !saya && wp === 'blade') q = { ...POSE.win0, a: -30 };
  /* 二刀流: at rest one blade stays in its 鞘 and the other is held like any sword; both are out only to guard and to cut */
  const tuck = saya && !put && !q.lie && (own || me) && wp === 'nito' && !/^(guard|gstun|wind|act|xw|xa|rec|feint|bash|stag)/.test(pn); if (tuck) q = POSE[pn];
  /* an arm has one length: a hand that would be farther away than that comes nearer, and the weapon with it */
  if (!q.lie && !put && !/^(act|xa|ct|cr|rec0|thr)/.test(pn) && !(B.rock || B.giant || B.sutra || B.hollow || B.husk || B.mirror || B.dome || B.toad || B.coffer || B.longneck || B.cloth || q.j)) { const near = p => { const x = q.nk[0] - 1, y = q.nk[1] + 5, d = Math.hypot(p[0] - x, p[1] - y) / 24; return d > 1 ? [x + (p[0] - x) / d, y + (p[1] - y) / d] : p }; q = { ...q, h: near(q.h) }; if (q.nh) q.nh = near(q.nh) }
  if (/^tate/.test(pn)) { const L = wp === 'blade' ? [34, 27, 45, 35, 41][G[0]] : { jitte: 20, sai: 17, kunai: 15, fan: 17, gunbai: 27, kasa: 33, ikari: 38, kyuri: 31, nito: 29, kusari: 18 }[wp]; if (L) { const y = -L + (pn === 'tate1' ? 2 : -9), x = L < 25 ? 16 : 20; q = { ...q, nk: L < 25 ? [6, -38] : q.nk, h: [x, y], nh: [x - 2, y - 2] } } }      // the point just enters the ground, whatever its length
  const s = p => [p[0] * k, p[1] * k], hip = s(q.hip), nk = s(q.nk), h = s(q.h), lie = q.lie;
  /* the point of a landed swing is drawn where it really reaches */
  if (/^(act|xa|rec0)/.test(pn) && !q.chain && !q.j && !lie && !B.longneck) { const L = { tenbin: 31, soroban: 38, bite: 24, yari: 49, nagi: 48, jitte: 20, sai: 17, kunai: 15, fan: 17, gunbai: 27, kasa: 33, ikari: 38, kyuri: 31, nito: 29 * k }[wp] || (own && !B.staff && wp !== 'club' ? [34, 27, 45, 35, 41][G[0]] || 34 : (B.blade || [34, 27, 45, 35, 41][G[0]]) + (wp === 'staff' ? 11 : 0)), far = ((own ? GEAR[0].items[G[0]].p : (foeOf(id) || { P: {} }).P).reach || 46) + (pn === 'rec0' ? -2 : 4); h[0] += Math.max(-13, Math.min(pn === 'rec0' ? 0 : 7, far - h[0] - Math.cos(q.a * Math.PI / 180) * L)) }
  if (wp === 'bone' && q.j) { const e = s(q.j((foeOf(id).P.reach + 4) / k).at(-1)); h[0] = e[0]; h[1] = e[1] }
  /* ろくろ首: the head travels on its own and holds the blade between its teeth */
  let hd = nk, qa = q.a, ww0 = 0;
  if (B.longneck && !lie) {
    const far = foeOf(id).P.reach + 4 - 24 - 11; ww0 = [0, 1, 0, -1][wv];
    hd = pn === 'wind0' ? [nk[0] + 2, nk[1] - 23] : pn === 'wind1' ? [nk[0] - 6, nk[1] - 26] : pn === 'wind2' ? [nk[0] - 12, nk[1] - 24] : /^act/.test(pn) ? [far, -31] : pn === 'rec0' ? [far * .6, -33] : pn === 'rec1' ? [nk[0] + 10, nk[1] - 13] : /^(hit|kneel)/.test(pn) ? [nk[0] + 6, nk[1] - 8] : [nk[0] + 5 + ww0, nk[1] - 19 + ww0 - (neckOut ? neckOut[1] * 5 : 0)];
    if (q.np) hd = q.np[q.np.length - 1];
    qa = q.np ? q.qa : pn.startsWith('wind') ? 28 : /^act/.test(pn) ? 0 : pn === 'guard0' || pn.startsWith('def') ? 70 : -14; h[0] = hd[0] + 11; h[1] = hd[1] - 2;
  }
  /* 大蝦蟇: low and wide. The blade is held by the tongue, so the mouth is where the hand would be */
  const mouth = [hip[0] + (pn.startsWith('act') ? 19 : 15), pn === 'kneel0' ? -13 : -22];
  if (B.toad && !lie) {
    const far = foeOf(id).P.reach + 4 - 21, m = mouth, o = pn === 'wind0' ? [3, -16, 100] : pn === 'wind1' ? [-4, -21, 128] : pn === 'wind2' ? [-9, -20, 146] : /^act/.test(pn) ? [far - m[0], -9, 0] : pn === 'rec0' ? [far * .62 - m[0], -3, -8] : pn === 'rec1' ? [12, 5, -20] : pn === 'guard0' || pn === 'gstun0' ? [9, 3, 92] : /^(def|parry)/.test(pn) ? [10, -9, pn === 'def1' ? 150 : 118] : /^(stag|brk)/.test(pn) ? [-2, -24, 168] : pn === 'feint0' ? [5, -9, 70] : /^(hit|kneel)/.test(pn) ? [8, 8, -50] : [6, 1, 12];
    if (q.drop) { o[0] += q.drop * 12; o[1] += q.drop * 3; o[2] = 12 - 102 * q.drop }      // let go of, the sword stands in the ground
    h[0] = m[0] + o[0]; h[1] = m[1] + o[1]; qa = o[2];
  }
  const plain = !B.cloth && !B.toad && !B.mirror && !B.coffer;      // a body of the usual build
  b.px = Math.round(hip[0]); b.py = Math.round(hip[1]);
  let top = B.top, leg = B.leg, arm = B.arm;
  if (rc === 1) arm = [W_, L_, 2.5]; if (rc === 2) arm = [W_, arm[1], 2.9]; const cloth = DYED[sew[0]] || 0; if (rb === 1) { arm = [W_, L_, 4.3]; B = { ...B, sash: W_ } } if (rb === 2 || gr[2] === 17 && rc) arm = [cloth || D_, cloth && cloth !== D_ ? D_ : K, rc === 1 ? 2.5 : 3.9]; if (rb === 2) B = { ...B, sash: R_ };
  if (rc === 11) { const w = cloth || W_, r = w === R_ ? W_ : R_, z = [99, 1, -13][Math.min(2, BLOOD)], f = (x, y) => y + [0, 2, -1, 1, 3, 0][md(x, 6)] > z ? r : w; top = [f, 0]; arm = [f, w, arm[2]] }      // 返り血染め: red climbs from the hem, a step for every round won
  if (rc === 12) { const w = cloth || W_, i = w === D_ ? W_ : K, f = (x, y) => { const v = Math.floor((y + 20) / 3), a = md(x + v, 4); return md(y + 20, 3) < 2 && a < 3 && v * 2 + (x > -1 ? 1 : 0) < lv && (a * 5 + v * 7 + Math.floor((x + 40) / 4) * 3 + y) % 3 ? i : w }; top = [f, 0]; arm = [f, w, 4] }      // 名入りの衣
  if (rc === 13) { const w = cloth || D_; top = [w, w === D_ ? K : w === W_ ? L_ : D_]; arm = [...top] }
  if (rc === 14) arm = [CHECK(R_, W_), 0, 3.9];
  if (rc === 16) { const w = cloth || D_; top = [w, 0]; arm = [w, w === W_ ? L_ : w === L_ ? D_ : w === R_ ? R_ : K, 3.3] }
  if (rb === 3) { arm = [R_, D_, 3.3]; B = { ...B, sash: R_ } } if (rb === 4) { arm = [arm[0], arm[1], 4]; B = { ...B, sash: R_ } } if (rb === 5) B = { ...B, sash: K, skin: D_ }; if (rb === 6) B = { ...B, sash: K }; if (rb === 7) { arm = [W_, L_, 3]; B = { ...B, sash: W_ } } if (rb === 8) { arm = [arm[0], arm[1], 4]; B = { ...B, sash: R_ } }
  if (alt) { top = [D_, D_]; arm = [D_, D_, arm[2]]; leg = [leg[0], L_, D_, leg[3]] }      // second player wearing the same skin
  const outer = top, inner = top[0] === W_ ? D_ : W_; if ((rc === 3 || rc === 4) && !lie) { top = [inner, inner === W_ ? L_ : D_]; if (rc === 4) arm = [top[0], top[1], arm[2]] }
  const fast = pn.startsWith('dash') || /^(act|thr|xa|ct)/.test(pn), pole = wp === 'yari' || wp === 'nagi' || wp === 'tenbin', pair = wp === 'nito' && !tuck || wp === 'sai' || wp === 'fan';
  const sh = [nk[0] - 1, nk[1] + 4 * k], ww = [0, 1, 0, -1][wv], ang = Math.atan2(nk[1] - hip[1], nk[0] - hip[0]);
  const nx = -Math.sin(ang), ny = Math.cos(ang);                       // across the torso
  /* behind the body */
  /* 小夜, angry: every tail burns at the end */
  const flame = (x, y, w, l) => { const s = [0, 1.6, 0, -1.6][(wv + Math.abs(Math.round(x))) % 4] + (fast ? -4 : 0), P = (f, c) => b.part(t => { t.disc(x, y - w * .3 * f, w * f, 9); t.poly([[x - w * f, y - w * .4 * f], [x - w * .75 * f, y - l * .45 * f], [x - w * .1 + s * f, y - l * f], [x + w * .45 * f, y - l * .5 * f], [x + w * .85 * f + s * .4, y - l * .62 * f], [x + w * f, y - w * .3 * f]], 9) }, c); P(1, R_); const v = w * .5; b.disc(x, y - w * .2, v, W_); b.poly([[x - v, y - w * .3], [x + s * .5, y - l * .5], [x + v, y - w * .3]], W_) };
  /* お澄, angry: her white train turns to the red of fallen camellias */
  if (B.camellia && !lie) { const u = fast ? -10 : ww * 1.5, x = hip[0], y = hip[1]; b.part(t => t.poly([[x - 7, y - 3], [x + 7, y - 3], [x + 13, -3], [x + 4, -1], [x - 8, -4], [x - 18 + u, -1], [x - 28 + u, -5], [x - 42 + u, -2], [x - 24 + u * .5, -13]], 9), W_, L_, .3); b.part(t => t.poly([[x - 22 + u * .5, -13], [x - 14, -10], [x - 6, -13], [x + 3, -14], [x + 11, -9], [x + 13, -3], [x + 4, -1], [x - 8, -4], [x - 18 + u, -1], [x - 28 + u, -5], [x - 42 + u, -2], [x - 26 + u * .6, -11]], 9), R_, D_, .15); for (const [i, j] of [[-12, -17], [-16, -21], [-9, -24]]) b.disc(x + i, j, 1.2, R_) }
  const tl = B.tails && (B.tails.n ? B.tails : { c: W_, tip: R_, n: 3 });
  if (tl) for (const [dx, dy, o, ti] of (tl.n > 3 && !(lie && tl.n < 9) ? [[6, -50, 1], [-6, -52, -1], [-18, -48, 1], [-28, -40, -1], [-35, -29, 1], [-39, -17, -1], [-38, -5, 1], [-33, 6, -1], [-25, 14, 1]].map((p, i) => { const v = q.fan || 0, n = Math.PI * (.05 + i * .1125); return [p[0] + (Math.cos(n) * 52 - p[0]) * v, p[1] + (4 - Math.sin(n) * 54 - p[1]) * v, p[2] * (1 - v * .4), i] }) : [[-24, -20, 1], [-30, -8, 0], [-25, 5, -1]]).slice(0, tl.n)) {
    const e = [hip[0] + dx, hip[1] + dy + ww * 2 * (o || 1)], m = [hip[0] + dx * .55, hip[1] + dy * (.3 + .24 * (q.fan || 0)) + 3];
    b.part(t => { const w = tl.n === 2 ? 2.4 : tl.n > 3 ? 3.4 : 5; t.cap(hip[0] - 3, hip[1], m[0], m[1], 2, w, 9); t.cap(m[0], m[1], e[0], e[1], w, 1.5, 9); t.disc(e[0] + 1, e[1] + 1, 2, tl.tip) }, tl.c);
    if ((B.blaze || q.lit > ti) && !lie) flame(e[0], e[1] + 2, 4.2, 15 + (wv + dy + 60) % 3 * 2);
  }
  /* the thick tail of a tanuki, the long one of a marten */
  if (B.brush) { const [c, tip, w, l] = B.brush, o = fast ? -6 : ww, P = lie ? [[hip[0] - 2, -5], [hip[0] - l * .5, -9], [hip[0] - l, -5]] : [[hip[0] - 3, hip[1] + 1], [hip[0] - l * .55, hip[1] + 9], [hip[0] - l * .95, hip[1] + 2 + o], [hip[0] - l * 1.05, hip[1] - 9 + o * 2]]; b.part(t => { for (let i = 0; i < P.length - 1; i++) t.cap(...P[i], ...P[i + 1], i ? w : w * .5, i === P.length - 2 ? w * .55 : w, 9) }, c, c === L_ ? D_ : L_, .3); const e = P[P.length - 1], m = P[P.length - 2]; b.part(t => t.cap(m[0] + (e[0] - m[0]) * .6, m[1] + (e[1] - m[1]) * .6, ...e, w * .75, w * .4, 9), tip) }
  if (B.abacus && !/^suso/.test(pn)) { const l = Math.hypot(sh[0] - hip[0], sh[1] - hip[1]) || 1, u = [(sh[0] - hip[0]) / l, (sh[1] - hip[1]) / l], c = [(sh[0] + hip[0]) / 2 - 7 * -u[1], (sh[1] + hip[1]) / 2 - 7 * u[0]], d = [u[0] * .8 + u[1] * .6, u[1] * .8 - u[0] * .6], at = (x, y) => [c[0] + d[0] * x - d[1] * y, c[1] + d[1] * x + d[0] * y]; b.part(t => t.poly([at(-15, -4), at(17, -4), at(17, 4), at(-15, 4)], 9), D_); b.line(...at(-15, -1), ...at(17, -1), L_); for (let x = -13; x < 17; x += 3) { b.set(...at(x, -3), R_); b.set(...at(x, 1 + (x & 1)), W_); b.set(...at(x + 1, 1 + (x & 1)), W_) } }
  if (B.neckup && !lie) hd = [nk[0] + 2, nk[1] - B.neckup];
  /* what only the chiefs carry: a cloak, a war banner, a load of tools */
  if (B.mantle && !lie) b.part(t => { const u = fast ? -9 : ww * 2, x = sh[0], y = sh[1]; t.poly([[x - 2, y - 5], [x + 5, y - 2], [hip[0] + 2, hip[1]], [hip[0] - 4, -3], [hip[0] - 10 + u * .4, -6], [hip[0] - 14 + u * .6, -2], [hip[0] - 20 + u, -7], [hip[0] - 25 + u, -3], [x - 15 + u * .4, y + 14], [x - 8, y - 2]], 9) }, B.mantle, B.mantle === R_ ? D_ : 0, .3);
  if (rc === 6 && !lie) b.part(t => { const u = fast ? -12 : ww * 2, x = sh[0], y = sh[1]; t.poly([[x - 2, y - 5], [x + 5, y - 2], [hip[0] + 2, hip[1]], [hip[0] - 5, -5], [hip[0] - 14 + u * .6, -4], [hip[0] - 23 + u, -6], [x - 14 + u * .4, y + 14], [x - 8, y - 2]], 9) }, outer[0], outer[1], .3);
  /* 裏勝り: plain at rest; the moment the sword falls the skirts fly open and show a red lining with one great eye */
  const show = rc === 7 && !lie && /^(act|xa|ct|thr|rec0)/.test(pn), lining = cloth === R_ || outer[0] === R_ ? W_ : R_;
  if (show) {
    const x = sh[0] - 2, y = sh[1] - 3, o = pn === 'rec0' ? 5 : 0, P = [[x + 2, y], [x - 12, y - 1 + o * .4], [x - 25, y - 5 + o], [x - 40, y + 1 + o], [x - 36, y + 8 + o], [x - 42, y + 17 + o], [x - 30, y + 16 + o], [x - 24, y + 24], [x - 15, y + 19], [hip[0] - 1, hip[1] + 5]];
    b.part(t => t.poly(P, 9), lining); b.part(t => { for (let i = 0; i < 3; i++) t.line(P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], 9, .9) }, typeof outer[0] === 'function' ? D_ : outer[0]);
    const e = [x - 24, y + 7 + o]; b.part(t => t.disc(e[0], e[1], 5, 9), lining === R_ ? W_ : R_); b.disc(e[0] + 1, e[1], 2.4, K); b.set(e[0] + 2, e[1] - 1, W_); b.line(e[0] - 6, e[1] + 7, e[0] + 5, e[1] + 8, K); for (const i of [-4, -1, 2]) b.set(e[0] + i, e[1] + 9, lining === R_ ? W_ : R_);
  } else if (rc === 7 && !lie) { const u = fast ? -12 : ww * 1.4, D = [[sh[0] - 2, sh[1] - 4], [hip[0] + 2, hip[1]], [hip[0] - 4, hip[1] + 14], [hip[0] - 15 + u, hip[1] + 14], [sh[0] - 9 + u * .3, sh[1] + 8], [sh[0] - 8, sh[1] - 1]]; b.part(t => t.poly(D, 9), outer[0], outer[1], .3); b.line(D[2][0] - 1, D[2][1], D[3][0] + 1, D[3][1], lining) }
  /* the pirate's long coat and the swordsman's short red cape */
  if (rb === 2 && !lie) b.part(t => { const u = fast ? -11 : ww * 1.5; t.poly([[sh[0] - 5, sh[1]], [hip[0] + 1, hip[1] - 2], [hip[0] - 1, hip[1] + 15], [hip[0] - 15 + u, hip[1] + 16], [hip[0] - 8, hip[1]]], 9) }, arm[0], arm[1], .12);
  if (rb === 6 && !lie) b.part(t => { const u = fast ? -10 : ww * 1.4; t.poly([[hip[0] - 5, hip[1] - 4], [hip[0] + 2, hip[1] - 2], [hip[0] - 4, hip[1] + 8], [hip[0] - 7 + u * .8, hip[1] + 17], [hip[0] - 14 + u, hip[1] + 13]], 9) }, top[0], 0);
  if (rb === 7 && !lie) { const u = fast ? -12 : ww * 1.8, x = sh[0], y = sh[1]; b.part(t => t.poly([[x - 1, y - 4], [x + 3, y - 2], [hip[0], hip[1]], [hip[0] - 5 + u * .3, hip[1] + 13], [hip[0] - 9 + u * .5, hip[1] + 9], [hip[0] - 13 + u * .8, hip[1] + 17], [hip[0] - 17 + u, hip[1] + 10], [hip[0] - 22 + u, hip[1] + 14], [x - 14 + u * .4, y + 9], [x - 8, y - 1]], 9), (X, Y) => md(X + Y, 5) === 0 || md(X - Y, 5) === 0 ? W_ : D_) }
  /* 飛脚 carries a letter box on a pole, 案山子 has a crow for company */
  if (B.box && !lie) { const [x, y] = sh, o = fast ? -2 : ww * .8; b.part(t => t.line(x + 7, y + 1, x - 19, y - 8 + o, 9, .8), L_); b.part(t => t.poly([[x - 31, y - 17 + o], [x - 17, y - 14 + o], [x - 19, y - 2 + o], [x - 33, y - 5 + o]], 9), D_); b.poly([[x - 28, y - 13 + o], [x - 21, y - 11.5 + o], [x - 22, y - 6 + o], [x - 29, y - 7.5 + o]], W_); b.line(x - 27, y - 11 + o, x - 23, y - 10 + o, R_); b.line(x - 27, y - 9 + o, x - 24, y - 8 + o, R_) }
  if (B.crow && !lie) { const x = sh[0] - 11, y = sh[1] - 4 - (wv === 1 ? 1 : 0); b.part(t => { t.poly([[x - 9, y + 8], [x - 5, y - 1], [x + 2, y - 3], [x + 3, y + 3], [x - 2, y + 7]], 9); t.disc(x + 1, y - 4, 2.7, 9) }, K); b.part(t => t.line(x - 3, y - 4, x - 6, y - 3, 9, .4), L_); b.set(x, y - 5, R_); b.line(x - 5, y + 4, x, y, D_) }
  if (neck === 'ruff' && !lie) { const u = fast ? -11 : ww * 1.6, x = sh[0], y = sh[1]; b.part(t => t.poly([[x - 1, y - 5], [x + 4, y - 3], [hip[0] - 1, hip[1] + 1], [hip[0] - 7 + u * .4, hip[1] + 9], [hip[0] - 14 + u * .8, hip[1] + 6], [hip[0] - 21 + u, hip[1] + 8], [x - 14 + u * .4, y + 9], [x - 8, y - 2]], 9), R_); b.line(x - 5, y + 2, hip[0] - 13 + u * .8, hip[1] + 4, K) }
  if (B.flag && !lie) { const x = sh[0] - 9, y = sh[1] + 8, z = y - 58; b.part(t => t.line(x, y, x - 4, z, 9, .7), L_); b.part(t => t.poly([[x - 4, z + 1], [x - 22, z + 1 + ww], [x - 21, z + 32 + ww], [x - 15, z + 28], [x - 9, z + 33], [x - 2, z + 30]], 9), W_); b.part(t => t.disc(x - 12, z + 13, 5, 9), R_); b.disc(x - 12, z + 13, 2, W_); for (const [i, l] of [[-18, 6], [-12, 4], [-5, 5]]) { b.line(x + i, z + 28 - l + ww * (i < -14 ? 1 : 0), x + i, z + 31, K); b.set(x + i - 1, z + 30, L_) }; b.line(x - 20, z + 6 + ww, x - 17, z + 9 + ww, K); b.line(x - 19, z + 5 + ww, x - 19, z + 8 + ww, L_); for (const j of [4, 10, 16, 22]) b.set(x - 5, z + j, L_) }
  /* 土蜘蛛: four long legs rising from the back */
  if (B.spider && lie) for (const [x, X, y] of [[-16, -9, -22], [-7, -4, -27], [4, 2, -26], [13, 8, -21]]) b.part(t => { t.cap(x * .4 + 2, -9, x + 2, y + 5, 2, 1.7, 9); t.cap(x + 2, y + 5, X + (x < 0 ? 6 : -4), y, 1.7, .8, 9) }, B.spider === 1 ? D_ : B.spider);      // a dead spider's legs fold in over it
  if (B.spider && !lie) for (const [kx, ky, fx, fy] of [[-15, -30, -27, -46], [-22, -16, -38, 3], [-26, -2, -36, 22], [12, -12, 24, -20]]) { const o = ww * (ky < -20 ? 2 : -1), a = [sh[0] - 2, sh[1] + 5], m = [a[0] + kx, a[1] + ky + o], e = [a[0] + fx + o, a[1] + fy + o]; b.part(t => { t.cap(a[0], a[1], m[0], m[1], 2.2, 1.8, 9); t.cap(m[0], m[1], e[0], e[1], 1.8, .8, 9); t.disc(e[0], e[1], 1.4, L_) }, B.spider === 1 ? D_ : B.spider) }
  if (B.scythe) { const a = lie ? [hip[0] - 14, -9] : [hip[0] - 4, hip[1] + 6], z = lie ? [nk[0] + 6, -12] : [sh[0] - 13, sh[1] - 24]; b.part(t => t.line(...a, ...z, 9, .9), L_); if (!lie) b.part(t => t.poly([[z[0] + 3, z[1] - 1], [z[0] - 6, z[1] - 4], [z[0] - 16, z[1]], [z[0] - 23, z[1] + 9], [z[0] - 25, z[1] + 19], [z[0] - 18, z[1] + 10], [z[0] - 10, z[1] + 5], [z[0] + 2, z[1] + 4]], 9), W_) }
  if (B.pack) b.part(t => t.poly([[hip[0] - 13, hip[1] - 3], [hip[0] - 4, hip[1] - 3], [sh[0] - 4, sh[1] - 1], [sh[0] - 13, sh[1] - 1]], 9), L_);
  if (B.shell) b.part(t => { const m = [(hip[0] + sh[0]) / 2 - 6, (hip[1] + sh[1]) / 2]; t.disc(m[0], m[1], 10, D_); t.disc(m[0] - 1, m[1], 7, L_); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, z = a + Math.PI / 3, p = (r, v) => [m[0] - 2 + Math.cos(v) * r, m[1] + Math.sin(v) * r]; t.line(...p(4, a), ...p(4, z), K); t.line(...p(4, a), ...p(8.6, a), K) } t.disc(m[0] - 2, m[1], 1, W_) }, D_);
  if (B.scarf && !lie) {
    const cc = alt ? [L_, L_] : sc.c, ln = sc.len || 1, x = nk[0] - 5, y = nk[1] + 2, st = fast ? 6 : 0, w = [[0, 0], [-8, 1 + ww], [-16, 4 - ww * 2 - st * .6], [-24, 6 + ww * 2 - st], [-30, 5 - ww * 2 - st * 1.2]];
    if (AGAINST && !sc.two && cc.every(c => c === R_)) {      // a long band of cloth: a fold of shadow along its under side, a split end out beyond the sun
      const L = ln * 1.2, m = [[0, 0, 2.6], [-9, 2 + ww * .5, 3], [-18, -1 - ww, 3.4], [-28, -4 + ww, 3.6], [-37, 0 + ww * 1.6, 3.4], [-44, 2 - ww, 3]], p = (o, s) => m.map(([X, Y, h]) => [x + X * L, y + Y + h * s + o]), top = p(0, -1), low = p(0, 1), end = m[5], cut = [x + (end[0] + 6) * L, y + end[1]];
      b.part(t => t.poly([...top, cut, ...low.reverse()], 9), R_); low.reverse(); const under = low.map(([X, Y], i) => [X, Y - m[i][2] * .7]); for (let i = 0; i < 4; i++) { b.line(...under[i], ...under[i + 1], K); b.poly([under[i], under[i + 1], low[i + 1], low[i]], D_) }
      for (let i = 0; i < 5; i++) b.line(low[i][0], low[i][1] + 1, low[i + 1][0], low[i + 1][1] + 1, K);
    } else for (const dy of sc.two ? [7, 0] : [0]) b.part(t => { for (let i = 0; i < 4; i++) t.cap(x + w[i][0] * ln, y + w[i][1] + dy * i / 4, x + w[i + 1][0] * ln, y + w[i + 1][1] + dy * (i + 1) / 4, 2, i > 1 ? 1.4 : 2, cc[(i + (dy ? 2 : 0)) % cc.length]) }, cc[0]);
  }
  /* one boulder: s picks its shape. The cracks glow once he is angry */
  const raging = B.rock > 1;
  const rock = (x, y, w, z, s, c = L_) => {
    b.part(t => t.poly(Array.from({ length: 8 }, (_, i) => { const an = i * Math.PI / 4 + s * .37, v = 1 - (s * 7 + i * 5) % 4 * .075; return [x + Math.cos(an) * w * v, y + Math.sin(an) * z * v] }), 9), c, c === L_ ? D_ : K, .3); if (w < 5) return;
    if (c === L_) b.line(x - w * .25, y - z * .66, x + w * .4, y - z * .62, W_); const e = raging ? R_ : c === L_ ? D_ : K;
    b.line(x + w * .1, y - z * .35, x + w * .35, y + z * .05, e); b.line(x + w * .35, y + z * .05, x + w * .12, y + z * .5, e); if (w > 11) { b.line(x - w * .5, y - z * .1, x - w * .2, y + z * .3, e); b.line(x + w * .35, y + z * .05, x + w * .62, y + z * .2, e) }
  };
  /* what the nine hakama of 仕立屋 carry besides their cloth. y: the hem */
  const trim = (fx, y, back) => {
    const hx = hip[0] + (back ? -2 : 2), kx = (hx + fx) / 2 + 3, ky = hip[1] * .48 + (y + 3) * .5, g0 = DYED[sew[3]] || BASECLOTH[1][gr[3]], on = c => g0 === c ? c === W_ ? K : W_ : c, at = v => v < .5 ? [hx + (kx - hx) * v * 2, hip[1] + (ky - hip[1]) * v * 2] : [kx + (fx - kx) * (v - .5) * 2, ky + (y - ky) * (v - .5) * 2], sway = fast ? -4 : ww;
    if (hs === 1) { const c = on(R_); if (/^(act|xa|ct|thr|rec0)/.test(pn)) { b.part(t => t.poly([[kx - 5, ky], [fx - 5, y], [fx - 12, y + 1], [fx - 17, y - 5], [fx - 13, y - 9]], 9), c); b.disc(fx - 10, y - 4, 2.4, W_); b.disc(fx - 9, y - 4, 1, K) } b.line(fx - 6, y, fx + 6, y, c); b.line(fx - 6, y - 1, fx + 6, y - 1, c) }
    if (hs === 2) { for (const v of [-4, 0, 4]) b.line(hx + v * .4, hip[1] + 3, fx + v, y, K); if (!back) { b.disc(kx + 2, ky + 1, 1.6, K); b.disc(fx - 2, y - 3, 1.2, K) } }
    if (hs === 3) { const c = back ? on(L_) : on(W_), [ax, ay] = [hx + 1, hip[1] + 3]; b.line(ax, ay, kx, ky - 2, c, .7); b.disc(kx, ky, 1.9, c); b.line(kx - 1, ky + 3, fx - 1, y - 1, c, .6); b.line(kx + 2, ky + 3, fx + 2, y - 1, c); b.line(fx - 3, y, fx + 4, y, c); if (!back) { b.disc(hx - 1, hip[1] + 1, 2.6, c); b.set(hx - 1, hip[1] + 1, K); b.set(hx, hip[1] + 2, K) } }
    if (hs === 4 && !back) b.stamp(g0 === W_ ? ['.R.', 'RWR', '.R.'] : ['.W.', 'WRW', '.W.'], Math.round(kx) - 1, Math.round(ky) - 1);
    if (hs === 6) for (let i = 0; i < 5; i++) { const n = i * 2 + (back ? 1 : 0), open = n <= (sew[7] | 0), [x, z] = at([.8, .5, .65, .22, .36][i]), X = Math.round(x) + [1, 0, -5, -1, -5][i], Y = Math.round(z) - 1, w = g0 === W_; b.stamp(open ? w ? ['.KKK.', 'KWRWK', '.KKK.'] : ['.WWW.', 'WWKWW', '.WWW.'] : ['', w ? '.LLL.' : g0 === D_ ? '.LLL.' : '.KKK.'], X, Y) }
    if (hs === 7) { const [x, z] = at(back ? .8 : .52).map(Math.round), l = wv % 2 ? 2 : 1, c = on(W_); for (let i = -l; i <= l; i++) { b.set(x + i, z, c); b.set(x, z + i, c) } if (!back) { const [u, v] = at(.84).map(Math.round), n = wv % 2 ? 1 : 2; for (let i = -n; i <= n; i++) { b.set(u + i, v, on(R_)); b.set(u, v + i, on(R_)) } } }
    if (hs === 8) { if (!back) { const [X, Y] = [Math.round(kx), Math.round(ky + 1)]; b.disc(X, Y, 3.6, K); b.disc(X, Y, 2.7, W_); b.disc(X, Y, 1.5, R_) } for (let i = -5; i < 6; i += 3) b.line(fx + i, y - 5, fx + i + 1, y - 5, K) }
    if (hs === 9) { for (const v of back ? [-3] : [0]) { const X = Math.round(kx + v), Y = Math.round(ky + 1); b.part(t => [0, 2, 0].forEach((o, i) => { for (let a = 0; a < 3; a++) for (let j = 0; j < 3; j++) t.set(X + o + a + Math.round(sway * (i + 1) * .3), Y + i * 3 + j, 9) }), on(W_)) } b.part(t => t.cap(kx - 5, ky - 1, kx + 5, ky, 1.7, 1.7, 9), on(W_)); for (let i = -4; i < 6; i += 3) b.line(kx + i, ky + 1, kx + i + 1, ky - 2, D_) }
  };
  /* on his back, face to the sky: the near leg along the ground, the far one a little drawn up behind it, toes up. Chiefs and odd bodies keep their own way of lying */
  const twoLegs = lie && !(/^(gantetsu|gensai|hakuzo|shura|enkai|soju|kurogane)/.test(id) || B.one || B.doll || B.own || B.asura || B.noh || B.moon || B.hollow || B.husk || B.teru);
  const restLeg = (c, back) => {
    const P = (x, y) => [x * k, y * k], hak = leg[0] === 'hak', num = typeof c === 'number', dim = num ? c === W_ ? L_ : c === L_ ? D_ : c === K ? D_ : K : K, r = Math.min(leg[3] || 3, 4.4), z = Math.max(0, r - 3);
    const foot = (x, y, col, tall = 4.8) => { const [X, Y] = P(x, y), m = col === W_ ? L_ : col === L_ ? D_ : K; b.part(t => { t.cap(X + 2 * k, Y - .6, X - .6 * k, Y - .6, 1.5 * k, 1.5 * k, 9); t.cap(X - .6 * k, Y - .6, X - 1.8 * k, Y - tall * k, 1.5 * k, 1.1 * k, 9) }, col); if (hak && !B.float) b.line(X - 2 * k, Y, X - 3 * k, Y - tall * k, m); if (ft.geta) for (const v of [.4, tall - .8]) b.line(X - 3 * k - v * .2, Y - v * k, X - 4.6 * k, Y - v * k, m) };
    const shoe = hak && !B.float && !B.skirt ? ft.boot ? D_ : ft.curl ? back ? W_ : R_ : typeof ft.c === 'number' ? ft.c : W_ : B.skin;
    /* one cloth round both legs: the hem lies open and the feet come out of it */
    if (B.float || B.skirt || hc === 1 || hc === 8) {
      if (back) return; foot(-24.5, -8, shoe, 3.6); foot(-28, -1.4, shoe); const w = B.skirt || hc === 8 ? 1 : 0;
      b.part(t => t.poly([P(-3, -11), P(-12, -11 - w), P(-20, -12 - w * 1.5), P(-22.5, -10), P(-22, -7), P(-24, -5), P(-26 - w, -3), P(-26 - w * 2, 0), P(-14, 0), P(-3, 0)], 9), c);
      b.line(...P(-9, -7), ...P(-21, -7.5), dim); b.line(...P(-12, -4), ...P(-23, -4), dim); b.line(...P(-15, -9.5), ...P(-20, -10.5), dim);
      if (B.skirt) { b.line(...P(-20, -12.5), ...P(-20.5, -8), W_); b.line(...P(-21, -7), ...P(-24.5, -1), W_); for (const p of [P(-15, -8.5), P(-13, -2.5)]) { for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) b.set(p[0] + u, p[1] + v, W_); b.set(...p, D_) } }
      else if (B.hem) for (const p of [P(-18, -9), P(-19, -2), P(-12, -2)]) for (const [u, v] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) b.set(p[0] + u, p[1] + v, B.hem[0]); return }
    /* hip, knee, ankle of this leg, and half its breadth at each */
    const A = back ? [[-5, -8], [-13, -10], [-20, -10.8]] : [[-5, -4.4], [-15, -3.8], [-24, -2.4]], wd = hak ? hc === 4 ? [4, 3.4, 3.8] : hc === 6 ? [4, 3, 2] : hc === 7 ? [4, 4, 2.4] : [4, 3, back ? 2.3 : 2.7] : 0, at = v => { const i = v < .5 ? 0 : 1, u = v * 2 - i; return P(A[i][0] + (A[i + 1][0] - A[i][0]) * u, A[i][1] + (A[i + 1][1] - A[i][1]) * u) };
    if (ft.peg && back) b.part(t => t.line(...at(.8), ...P(-26, -10), 9, 1), L_); else foot(A[2][0] - (hak ? 3 : 2.2), A[2][1] + (hak ? 1.6 : 1.2), shoe, back ? 3 : 4.8);
    if (!hak) {
      const g = v => leg[0] === 'bone' ? r : v < .5 ? r * 1.1 : r; b.part(t => { t.cap(...at(0), ...at(.5), g(0) * k, g(0) * .95 * k, 9); t.cap(...at(.5), ...at(1), r * .95 * k, r * .7 * k, 9); if (leg[0] === 'bone') { t.disc(...at(.5), 2.2, 9); t.disc(...at(1), 1.8, 9) } }, c);
      if (B.gaiter !== undefined) for (const v of [.64, .78, .92]) { const [x, y] = at(v); b.line(x, y - 2, x - 1, y + 2, B.gaiter) } if (B.stripes) for (const v of [.3, .45, .6]) { const [x, y] = at(v); b.line(x, y - 2, x + 1, y + 1, B.stripes) } if (B.bangle) { const [x, y] = at(.86); b.part(t => t.line(x, y - 2 * k, x, y + 2 * k, 9, .8), B.bangle) } return }
    const e = hc === 3 || hc === 5 ? .56 : hc === 7 ? .8 : hc === 2 || hc === 6 ? .6 : 1, W = v => (v < .5 ? wd[0] + (wd[1] - wd[0]) * v * 2 : wd[1] + (wd[2] - wd[1]) * (v - .5) * 2) * k, edge = (v, o) => { const [x, y] = at(v); return [x, y + o * W(v)] };
    if (e < 1) b.part(t => t.cap(...at(.5), ...at(1), 2.6 * k, 2.1 * k, 9), hc === 2 || hc === 6 ? c === D_ ? L_ : D_ : hc === 7 ? W_ : B.skin); if (hc === 2 || hc === 6 || ft.band) for (const v of [.7, .8, .9]) { const [x, y] = at(v); b.line(x, y - 2, x - 1, y + 2, K) }
    b.part(t => t.poly([edge(0, -1), edge(.5, -1), edge(e, -1), [edge(e, 0)[0] - 1.4 * k, edge(e, .3)[1]], edge(e, 1), edge(.5, 1), edge(0, 1)], 9), c);
    for (const [o, v] of num ? back ? [[-.3, .3], [.35, .6]] : [[-.45, .3], [.25, .45]] : [[0, .4]]) for (let u = v; u < e - .06; u += .1) b.line(...edge(u, o), ...edge(Math.min(e - .04, u + .1), o), dim);
    if (B.hem) { const [x, y] = edge(e - .1, .1); for (const [i, j] of [[0, 0], [1, -1], [0, 2]]) b.set(x + i, y + j, B.hem[0]) }
  };
  /* legs */
  const oneLeg = (fx, fy, back) => { bareLeg(fx, fy, back); if (hs && !lie && !(q.kn && !back)) { trim(fx, (fy || 0) - 3, back); if (!back) crest(Math.round((hip[0] + 2 + fx) / 2 + 3), Math.round(hip[1] * .48 + (fy || 0) * .5 - 1), sew[5]) } };
  const bareLeg = (fx, fy, back) => {
    if (!plain && !B.coffer || B.stone || B.coffer && lie || B.dome || B.one && back || (B.skirt || B.doll || B.noh) && !lie || B.giant || B.sutra && lie) return; if (B.one && !lie) fx = q.hip[0] + 3;
    if (B.rock) { if (lie) return; const x = fx * k, y = (fy || 0) * k; if (Math.abs(x - hip[0]) > 21) rock(hip[0] + (x - hip[0]) * .24, hip[1] * .74 + y * .26 + 3, 7, 7, back ? 1 : 3, back ? D_ : L_); rock((hip[0] + x) / 2 + (back ? -2 : 3), hip[1] * .5 + y * .5 + 2, 8, 9, back ? 3 : 1, back ? D_ : L_); rock(x + 1, y - 6, 9, 6.5, back ? 1 : 4, back ? D_ : L_); return }
    let c = back ? leg[2] : leg[1], hx = hip[0] + (back ? -2 : 2) * k, y = (fy || 0) * k; fx *= k; if (hs && typeof c === 'function') { const f = c; c = (x, z) => f(x, z + b.py) }
    if (lie && q.up && !back) { b.part(t => { t.cap(hx, hip[1], hx - 11, -17, 4.6, 3.4, 9); t.cap(hx - 11, -17, hx - 17, -4, 3.4, 2.8, 9) }, c); b.part(t => t.cap(hx - 20, -2, hx - 15, -2, 1.6, 1.4, 9), B.skin); return }
    if (lie && !q.up && twoLegs) return restLeg(c, back);
    if (lie) { b.part(t => t.cap(hx, hip[1] + (back ? 1 : 0), fx, -3, 5, 4, 9), c); b.part(t => t.disc(fx - 4, -3, 2, 9), B.skin); return }
    const kx = (hx + fx) / 2 + 3, ky = hip[1] * .48 + y * .5;
    const Y = y, boot = () => { if (!ft.boot || ft.peg && back) return; b.part(t => { t.cap(fx, Y - 9, fx, Y - 3, 2.9, 2.5, 9); t.cap(fx - 1, Y - 1, fx + 5, Y - 1, 1.7, 1.3, 9) }, D_); b.part(t => t.line(fx - 3, Y - 10, fx + 3, Y - 10, 9, .7), L_) }, curl = () => { if (!ft.curl) return; const v = back ? W_ : R_; b.part(t => { t.cap(fx - 1, Y - 1, fx + 5, Y - 1, 1.7, 1.3, 9); t.line(fx + 5, Y - 1, fx + 8, Y - 4, 9, .8) }, v); b.part(t => t.disc(fx + 8, Y - 6, 1, 9), v === W_ ? R_ : W_) };
    if (ft.peg && back) { b.part(t => { t.line(fx, y - 9, fx, y, 9, 1); t.line(fx - 1, y, fx + 1, y, 9) }, L_); y -= 7 } else if (!B.float) b.part(t => { t.cap(fx - 1, y - 1, fx + 5 * k, y - 1, 1.6, 1.2, 9); if (ft.geta) { t.line(fx - 1, y + 1, fx - 1, y + 2, 9, .6); t.line(fx + 4, y + 1, fx + 4, y + 2, 9, .6) } }, leg[0] === 'hak' || B.one ? ft.c : B.skin);
    if (leg[0] === 'hak' && !B.float && !B.one && !(ft.peg && back) && !ft.boot && !ft.curl && !ft.geta && k > .8) { const m = DIM(typeof ft.c === 'number' ? ft.c : W_); b.set(fx + 3 * k, y - 1, K); b.set(fx + 3 * k, y - 2, K); for (let x = -2; x <= 5 * k + 1; x++) b.set(fx + x, y, m); b.set(fx, y - 2, m); b.set(fx + 1, y - 1, m) }
    if (hc && leg[0] === 'hak' && !(q.kn && (!back || hc === 1 || hc === 8))) {      // the hakama cut anew
      const [ha, hb] = [hip[1] - 2, y - 3], red = (typeof c === 'function' ? 0 : c) === R_ ? W_ : R_, shin = () => b.part(t => t.cap((hx + kx) / 2, (hip[1] + ky) / 2, fx, y - 3, 2.6, 2.1, 9), B.skin), shin2 = () => b.part(t => t.cap(fx, y - 5, fx, y - 3, 2.2, 2.1, 9), W_);
      if (hc === 1) { if (back) return; const fb = q.bf * k, l = Math.min(fx, fb), r = Math.max(fx, fb), o = fast ? -3 : ww * .6; b.part(t => t.poly([[hip[0] - 6, ha], [hip[0] + 6, ha], [r + 4 + o, -4], [l - 4 + o, -4]], 9), c); b.line(hip[0] + 3, ha + 2, r - 1 + o, -5, K); crest(Math.round((hip[0] + r) / 2), Math.round(ha * .45), sew[5]); return }
      if (hc === 8) { if (back) return; const fb = q.bf * k, l = Math.min(fx, fb), r = Math.max(fx, fb), o = fast ? -5 : ww * .8, m = (l + r) / 2; b.part(t => t.poly([[hip[0] - 6, ha - 1], [hip[0] + 6, ha - 1], [hip[0] + 11, ha + 6], [r + 7 + o, -3], [r + 6 + o, -1], [l - 6 + o, -1], [l - 7 + o, -3], [hip[0] - 11, ha + 6]], 9), c, c === W_ ? L_ : 0, .3); for (const [Y, v] of [[ha + 9, .62], [-3, 1]]) for (let i = -3; i <= 3; i++) { const X = Math.round(hip[0] + (m + o - hip[0]) * v + i * ((r - l) / 2 + 5) * v / 3.4); b.set(X, Y, red); b.set(X + 1, Y, red); b.set(X, Y - 1, red) } b.line(hip[0] + 3, ha + 3, r - 2 + o, -6, L_); crest(Math.round((hip[0] + r) / 2), Math.round(ha * .5), sew[5]); return }
      if (hc === 2) { b.part(t => t.cap(kx, ky, fx, y - 4, 3, 2.4, 9), c === D_ ? L_ : D_); for (const v of [.35, .6, .85]) { const px = kx + (fx - kx) * v, py = ky + (y - 4 - ky) * v; b.line(px - 3, py, px + 3, py + 1, K) } b.part(t => t.poly([[hx - 5, ha], [hx + 5, ha], [kx + 7, ky - 1], [kx + 4, ky + 3], [kx - 5, ky + 3], [kx - 6, ky - 1]], 9), c) }
      if (hc === 3) { shin(); b.part(t => t.poly([[hx - 5, ha], [hx + 5, ha], [kx + 7, ky + 2], [kx - 6, ky + 2]], 9), c) }
      if (hc === 4) b.part(t => t.poly([[hx - 5, ha], [hx + 5, ha], [kx + 7, ky], [fx + 10, y - 2], [fx - 10, y - 2], [kx - 6, ky]], 9), c);
      if (hc === 5) { shin(); const p = u => [hx - 5 + (fx - 6 - hx + 5) * u, ha + (hb - ha) * u], r = u => [hx + 5 + (fx + 6 - hx - 5) * u, ha + (hb - ha) * u], z = d => t => t.poly([p(0), r(0), r(.9 - d), [fx + 3, hb - 5 - d * 9], [fx + 1, hb - 1 - d * 9], [fx - 2, hb - 6 - d * 9], [fx - 4, hb - 2 - d * 9], p(.75 - d)], 9); b.part(z(0), red); b.part(z(.14), c) }
      if (hc === 6) { b.part(t => { t.cap(fx, y - 8, fx, y - 3, 2.8, 2.6, 9); t.cap(fx - 1, y - 1, fx + 5, y - 1, 1.6, 1.3, 9) }, c === D_ ? L_ : D_); b.part(t => { t.cap(hx, hip[1], kx - 1, ky, 4.2, 3.2, 9); t.cap(kx - 1, ky, fx, y - 9, 3.2, 2.8, 9) }, c) }
      if (hc === 7) { b.part(t => { t.cap(hx, hip[1], kx, ky, 5.2, 5.4, 9); t.cap(kx, ky, fx, y - 7, 5.2, 2.8, 9) }, c, c === W_ ? L_ : 0, .3); if (!ft.boot) shin2() }
      if (gr[3] === 10 && !back) b.line(hx + 1, hip[1] + 4, kx + 1, ky, c === R_ ? W_ : R_); boot(); curl();
      if (!back) { if (hc > 2 && hc < 5) b.line(hx + 1, hip[1] + 3, hc === 3 ? kx + 1 : fx + 1, hc === 3 ? ky + 1 : y - 3, K); crest(Math.round(kx), Math.round(ky - (hc === 4 ? 1 : 3)), sew[5]) } return
    }
    if (q.kn && !back) b.part(t => { t.cap(hx, hip[1], ...s(q.kn), 5 * k, 5 * k, 9); t.cap(...s(q.kn), fx, y - 3, 4.8 * k, 3.6 * k, 9) }, c, leg[2] !== c ? leg[2] : 0, .3); else if (leg[0] === 'hak') {
      b.part(t => t.poly([[hx - 5, hip[1] - 2], [hx + 5, hip[1] - 2], [kx + 6, ky], [fx + 6, y - 3], [fx - 6, y - 3], [kx - 5, ky]], 9), c, !back && leg[2] !== c ? leg[2] : 0, .3);
      if (typeof c === 'number') { const m = DIM(c), P = (a, z, u, w) => { const f = v => v < .5 ? [hx + a + (kx + (a + z) / 2 - hx - a) * v * 2, hip[1] + (ky - hip[1]) * v * 2] : [kx + (a + z) / 2 + (fx + z - kx - (a + z) / 2) * (v - .5) * 2, ky + (y - 4 - ky) * (v - .5) * 2]; for (let v = u; v < w; v += .1) b.line(...f(v), ...f(Math.min(w, v + .1)), m) }; if (back) { P(-1, -2, .3, 1); P(2, 3, .55, 1) } else { P(3, 4, .25, 1); P(-2, -3, .5, 1) } }
      if (!back) { b.line(hx + 1, hip[1] + 3, fx + 1, y - 4, K); crest(Math.round(kx), Math.round(ky - 1), sew[5]) }
      if (B.hem) { const [m, how] = B.hem, x0 = fx - 6, y0 = y - 4; if (how === 'scale') for (let i = 1; i < 12; i += 4) { b.line(x0 + i, y0, x0 + i + 2, y0, m); b.set(x0 + i + 1, y0 - 1, m) } else if (how === 'cloud') for (const [i, j] of [[2, -3], [8, -8]]) { const X = x0 + i + (kx - fx) * -j / 16, Y2 = y0 + j; b.line(X - 1, Y2, X + 4, Y2, m); b.line(X, Y2 - 1, X + 1, Y2 - 2, m); b.set(X + 2, Y2 - 1, m); b.set(X + 3, Y2 - 1, m) } else if (how === 'fire') for (const [i, j] of [[3, -1], [9, -4], [4, -9]]) { const X = x0 + i + (kx - fx) * -j / 16, Y2 = y0 + j; b.line(X - 1, Y2, X + 1, Y2, m); b.line(X - 1, Y2 - 1, X + 1, Y2 - 1, m); b.set(X, Y2 - 2, m); b.set(X + 1, Y2 - 3, m) } else for (const [i, j] of how === 'snow' ? [[3, -2], [9, -5], [5, -10]] : [[3, -3], [9, -6], [4, -11]]) { const X = x0 + i + (kx - fx) * -j / 16, Y2 = y0 + j; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) b.set(X + u, Y2 + v, m); if (how === 'snow') b.set(X, Y2, m) } }
      if (ft.band) { b.part(t => t.cap(fx, y - 10, fx, y - 4, 3.2, 2.8, 9), ft.band); for (const d of [-10, -7, -4]) b.line(fx - 3, y + d, fx + 3, y + d + 1, K) } boot(); curl();
    } else b.part(t => { t.cap(hx, hip[1], kx, ky, leg[3] * k * 1.1, leg[3] * k, 9); t.cap(kx, ky, fx, y - 3, leg[3] * k, leg[3] * k * .8, 9); if (leg[0] === 'bone') t.disc(kx, ky, 2, 9) }, c);
    if (B.gaiter !== undefined) for (const d of [5, 8, 11]) { const X = fx + (kx - fx) * d / Math.max(12, y - ky); b.line(X - 2, y - d, X + 2, y - d - 1, B.gaiter) }; if (B.bangle) b.part(t => t.line(fx - 3 * k, y - 6, fx + 3 * k, y - 6, 9, 1), B.bangle);
    if (B.stripes) for (const v of [.3, .5, .7]) { const X = kx + (hx - kx) * (1 - v * 1.6), Y2 = ky + (hip[1] - ky) * (1 - v * 1.6); b.line(X - 4, Y2, X - 1, Y2 + 1, B.stripes) }
  };
  /* arms: both hands on the hilt */
  const held = (wp === 'blade' || tuck) && !as && !B.longneck, gd = pole ? 14 : held ? 7.5 * k : 5, solo = wp === 'jitte' || wp === 'kunai' || q.chain || q.j, grip = q.fh ? s(q.fh) : q.nh ? h : !lie && (q.h2 || pair) ? s(q.h2 || [q.h[0] - 7, q.h[1] + 9]) : solo && !lie ? [sh[0] + 9 * k, sh[1] + 15 * k] : [h[0] - Math.cos(q.a * Math.PI / 180) * gd, h[1] + Math.sin(q.a * Math.PI / 180) * gd], ar = arm[2] || 3.6;
  /* a hand closed round a hilt that lies along deg: the fingers go across it */
  const DIM = v => v === W_ ? L_ : v === L_ ? D_ : K, fist = (x, y, deg) => { const c = Math.cos(deg * Math.PI / 180), z = -Math.sin(deg * Math.PI / 180), p = (u, o) => [x + c * u - z * o, y + z * u + c * o]; b.part(t => { t.disc(x, y, 1.8, 9); t.cap(...p(-1, 1), ...p(1.2, 1), 1.5, 1.4, 9); t.disc(...p(1, -1.2), 1, 9) }, B.skin); const m = typeof B.skin === 'number' ? DIM(B.skin) : D_; for (const u of [-.9, 1]) { b.set(...p(u, .6), m); b.set(...p(u, 1.8), m) } };
  const oneArm = (from, to, back) => {
    if (B.umb) return;      // 唐傘 has no arms: the tongue holds the sword
    if (B.giant && !lie && !back) {      // the near arm: bone after bone, and a hand to seize with
      const J = [from, ...(q.j ? q.j((foeOf(id).P.reach + 4) / k).map(s) : [[(from[0] + to[0]) / 2 + 6, Math.max(from[1], to[1]) + 8], to])], n = J.length - 1, p = J[n - 1], z = J[n], t0 = q.j && n > 2 ? /^wind/.test(pn) ? .1 : Math.atan2(z[1] - p[1], z[0] - p[0]) : -.35;
      for (let i = 0; i < n; i++) b.part(t => { t.cap(...J[i], ...J[i + 1], 1.9, 1.6, 9); t.disc(...J[i], 2.9, 9) }, W_, L_, .3);
      const at = (u, o) => [z[0] + Math.cos(t0) * u - Math.sin(t0) * o, z[1] + Math.sin(t0) * u + Math.cos(t0) * o];
      b.part(t => t.disc(...z, 3.6, 9), W_, L_, .3); for (const o of [-1.25, -.45, .35, 1.2]) { const m = at(q.fist ? 6 : 5.5, o * (q.fist ? 3 : 5)), e = q.fist ? at(3, o * 3 + 3) : at(11, o * 5.4 + 1.5); b.part(t => { t.cap(...at(2, o * 2.4), ...m, 1.1, 1, 9); t.cap(...m, ...e, 1, .5, 9) }, W_) }
      return }
    if (B.giant && !lie) {      // the far hand holds the ground
      const e = back ? [sh[0] - 30, sh[1] + 20] : [(from[0] + to[0]) / 2 + 4, Math.max(from[1], to[1]) + 5], a = back ? [sh[0] - 15, sh[1] + 2] : from, z = back ? [sh[0] - 27, -4] : to; if (!back && to[1] < from[1] - 14) { e[0] = from[0] + 8; e[1] = (from[1] + to[1]) / 2 }
      b.part(t => { t.cap(...a, ...e, 1.9, 1.7, 9); t.cap(...e, ...z, 1.8, 1.7, 9); t.disc(...e, 3, 9); t.disc(...z, 2.6, 9); if (back) for (const i of [-6, -1, 4]) t.cap(z[0], z[1], z[0] + i, -1, 1.2, .9, 9) }, back ? L_ : W_, back ? D_ : L_, .3); return }
    if (B.rock && !lie) { const c = back ? D_ : L_; const up = !back && to[1] < from[1] - 14; for (const u of up ? [.3, .65] : [.45]) rock(from[0] + (to[0] - from[0]) * u + (up ? 5 : 0), from[1] + (to[1] - from[1]) * u + (up ? 0 : 2), 6, up ? 7 : 6, 2, c); rock(to[0] - 1, to[1], 7, 6.5, 5, c); return }
    /* two bones of one length: the nearer the hand, the more the elbow bends, down and back, or forward when the arm is raised */
    const dx = to[0] - from[0], dy = to[1] - from[1], d = Math.hypot(dx, dy) || 1, bend = Math.min((dx < 0 && dy > 0 && d > 8 * k ? 3 : 7) * k, Math.max(1, Math.sqrt(Math.max(0, 144 * k * k - d * d / 4)))), v = d < 8 * k ? [-.7, .7] : dx < 0 && Math.abs(dx) > Math.abs(dy) ? [dy / d, -dx / d] : [-dy / d, dx / d], mx = (from[0] + to[0]) / 2 + v[0] * bend, my = (from[1] + to[1]) / 2 + v[1] * bend;
    b.part(t => { t.cap(from[0], from[1], mx, my, ar, ar, 9); t.cap(mx, my, to[0], to[1], ar, arm[2] ? ar : 3, 9) }, back ? arm[1] : arm[0], arm[2] < 2 || back || typeof arm[1] === 'function' ? 0 : arm[1], .3);
    { const c = back ? arm[1] : arm[0], l = Math.hypot(to[0] - mx, to[1] - my) || 1, ux = (to[0] - mx) / l, uy = (to[1] - my) / l, r = arm[2] ? ar : 3; if (!lie && !bare && typeof c === 'number' && c !== B.skin | plain && r >= 3 && l > 7) b.line(to[0] - ux * 4 - uy * (r - 1), to[1] - uy * 4 + ux * (r - 1), to[0] - ux * 4 + uy * (r - 1), to[1] - uy * 4 - ux * (r - 1), B.cuff ?? DIM(c)) }      // the mouth of the sleeve
    if (rc === 16) { const c = outer[0] === W_ ? K : back ? L_ : W_; b.line(from[0], from[1], mx, my, c); b.line(mx, my, to[0] - (to[0] - mx) * .3, to[1] - (to[1] - my) * .3, c); b.disc(mx, my, 1, c) }
    if ((B.wrap !== undefined || B.bangle) && !lie) { const l = Math.hypot(to[0] - mx, to[1] - my) || 1, ux = (to[0] - mx) / l, uy = (to[1] - my) / l, r = arm[2] ? ar : 3, at = (d, o) => [to[0] - ux * d - uy * o, to[1] - uy * d + ux * o]; if (B.bangle) b.part(t => t.line(...at(9, r - .4), ...at(9, .4 - r), 9, .8), B.bangle); else for (const d of [4, 6, 8]) if (d < l) b.line(...at(d, r - 1), ...at(d - 1, 1 - r), B.wrap) }      // cloth wound round the forearm, or an iron ring
    lie || q.open ? b.part(t => t.disc(to[0], to[1], 1.8, 9), B.skin) : fist(to[0], to[1], back && q.fh ? 0 : q.nh && !back ? 90 : q.a); if (sew[2] && !back && !lie && !bare && rc !== 3 && rc !== 5 && rc !== 10) crest(Math.round(from[0] * .5 + mx * .5), Math.round(from[1] * .5 + my * .5) + 1, sew[2]);
  };
  /* hand weapons: at = hand, deg = angle, u runs along the weapon, o across it */
  const from = (at, deg) => { const c = Math.cos(deg * Math.PI / 180), z = -Math.sin(deg * Math.PI / 180); return (u, o = 0) => [at[0] + c * u - z * o, at[1] + z * u + c * o] };
  /* what 鉄 has done to the sword: the steel, the pattern along the edge, the guard, and what hangs from the hilt (see FORGE in gear.js). The length never changes */
  const blade = (at, deg, len, wide, edge, bow) => { const p = from(at, deg);
    if (as === 'cutlass') { const c = u => (u / len) ** 2 * -3.4; b.part(t => t.line(...p(-7), ...p(0), 9, 1), D_); b.part(t => { for (let u = 1; u <= len; u += .5) { const w = u > len - 6 ? (len - u) * .55 : 1.2 + u / len * 2.1; for (let o = -.8; o <= w; o += .5) t.set(...p(u, c(u) + o), 9) } }, mt); for (let u = 4; u < len - 5; u++) b.set(...p(u, c(u)), Hl); b.part(t => { t.line(...p(1, -2), ...p(1, 4), 9, .6); t.line(...p(1, 4), ...p(-5, 4.4), 9, .5); t.line(...p(-5, 4.4), ...p(-8, 1), 9, .5) }, Tr); return }
    if (as === 'bachi') { const c = [L_, R_, D_, W_][hue]; b.part(t => { t.line(...p(-8), ...p(len - 2), 9, 1.2); t.disc(...p(len - 2), 1.9, 9) }, c); b.line(...p(3, -.6), ...p(len - 3, -.6), hue === 3 ? L_ : W_); b.part(t => t.line(...p(-6), ...p(-2), 9, 1.3), hue === 1 ? W_ : R_); return } if (forged) return smithed(p, len, wide, edge, bow); hilt(p); b.part(t => { for (let u = 2; u <= len; u += .5) { const c = Math.sin(u / len * Math.PI) * -bow * .8; for (let o = 0; o < wide; o++) { if (o && u > len - o * 2) continue; const e = p(u, c + o); t.set(e[0], e[1], o === wide - 1 && wide > 2 ? L_ : o && u % 9 >= 7 ? L_ : edge) } } }, W_); b.part(t => t.line(...p(1, -2.4), ...p(1, 2.4), 9, .6), L_) };
  const HL = held ? 11 * k : 8, hilt = p => { b.part(t => t.line(...p(-HL), ...p(0), 9, 1), D_); for (let u = 2; u < HL - 1; u += 2) b.set(...p(-u, u % 4 ? -.6 : .6), L_); b.set(...p(-HL - .4, 0), L_); b.set(...p(-HL - .4, .8), L_) };
  const smithed = (p, len, wide, edge, bow) => {
    const st = forged & 3, ha = forged >> 2 & 3, ts = forged >> 4 & 3, tl = forged >> 6 & 3, w = wide + (ha ? 1 : 0) + (st === 2 ? 1 : 0), main = st ? [0, R_, D_, L_][st] : edge, lip = main === W_ ? L_ : W_;
    if (tl) { const e = p(-HL - 1), x = e[0] - 1 + ww, y = e[1] + 7; b.part(t => t.line(...e, x, y, 9, .5), tl === 2 ? W_ : R_); if (tl === 3) { b.part(t => t.disc(x, y + 1, 2.2, 9), W_); b.set(x, y + 2, K) } else b.part(t => t.cap(x, y - 1, x + ww * .6, y + 4, .8, 1.8, 9), tl === 2 ? W_ : R_) }
    hilt(p);
    b.part(t => { for (let u = 2; u <= len; u += .5) { const c = Math.sin(u / len * Math.PI) * -bow * .8; for (let o = 0; o < w; o++) { if (o && u > len - o * 2) continue; const e = p(u, c + o), last = o === w - 1; t.set(e[0], e[1], !o && st === 2 ? W_ : last && ha === 1 ? lip : last && ha === 2 ? u % 7 < 3.5 ? lip : main : o && ha === 3 && u % 6 < (last ? 3.6 : 1.6) ? main === R_ ? W_ : R_ : last && !ha && u % 9 >= 7 ? lip : main) } } }, W_);
    if (ts === 3) { b.part(t => t.disc(...p(1), 3.6, 9), W_); b.disc(...p(1), 1.2, R_) } else b.part(t => t.line(...p(1, ts ? -4.2 : -2.4), ...p(1, ts ? 4.2 : 2.4), 9, ts ? 1 : .6), ts === 2 ? R_ : L_);
  };
  const fork = (at, deg) => { const p = from(at, deg);
    if (as === 'claw') { for (const o of [-3.4, 0, 3.4]) b.part(t => { t.line(...p(0, o * .7), ...p(9, o * 1.2), 9, .5); t.line(...p(9, o * 1.2), ...p(17, o * .8 + 1), 9) }, mt); b.part(t => t.line(...p(0, -3.2), ...p(0, 3.2), 9, 1.2), Tr); b.part(t => t.line(...p(-6), ...p(-2), 9, 1), D_); return }
    if (as === 'pins') { b.part(t => { t.line(...p(-4), ...p(4), 9, .8); for (const o of [-1.1, 1.1]) t.line(...p(3, o), ...p(17, o * .4), 9) }, mt); for (let i = 0; i < 5; i++) { const n = i * 1.257, e = p(-6); b.part(t => t.disc(e[0] + Math.cos(n) * 2.3, e[1] + Math.sin(n) * 2.3, 1.4, 9), hue === 1 ? W_ : R_) } b.disc(...p(-6), 1, hue === 1 ? R_ : W_); return } b.part(t => t.line(...p(-6), ...p(0), 9, 1), hue === 1 ? W_ : R_); b.part(t => { t.line(...p(0), ...p(17), 9, .6); for (const o of [-1, 1]) { t.line(...p(1), ...p(2, 4 * o), 9); t.line(...p(2, 4 * o), ...p(7, 5 * o), 9) } }, mt); for (let u = -5; u < 0; u += 2) b.set(...p(u), K); if (!hue) b.line(...p(4), ...p(14), L_); if (hue === 2) b.line(...p(3), ...p(16), L_) };
  const fan = (at, deg) => { if (as === 'peacock') { const p = from(at, deg), at2 = (a, r) => p(Math.cos(a * Math.PI / 180) * r, Math.sin(a * Math.PI / 180) * r), m = [L_, R_, D_, W_][hue]; b.part(t => { t.poly([p(0), at2(-50, 13), at2(-25, 14), at2(0, 14), at2(25, 14), at2(50, 13)], 9); for (const a of [-46, 0, 46]) t.disc(...at2(a, 12.6), 4, 9) }, m); for (const a of [-23, 23]) b.line(...p(3), ...at2(a, 14), hue === 2 ? L_ : D_); for (const a of [-46, 0, 46]) { b.disc(...at2(a, 12.6), 2.6, hue === 2 ? K : D_); b.disc(...at2(a, 13), 1.3, Tr) } b.part(t => t.line(...p(-5), ...p(2), 9, 1), Tr); return }
    if (as === 'uchiwa') { const p = from(at, deg); b.part(t => t.line(...p(-6), ...p(6), 9, .7), L_); b.part(t => t.disc(...p(10.4), 6.3, 9), mt); for (const o of [-4, -2, 0, 2, 4]) b.line(...p(5.5, o * .4), ...p(15, o), hue ? hue === 3 ? D_ : W_ : L_); b.disc(...p(11), 2.4, hue === 1 ? W_ : R_); return }
    const p = from(at, deg), A = [-42, -28, -14, 0, 14, 28, 42].map(z => z * Math.PI / 180); const E = hue === 1 || hue === 3 ? W_ : R_, B2 = [L_, W_, L_, D_][hue]; b.part(t => { t.poly([p(0), ...A.map(z => p(Math.cos(z) * 17, Math.sin(z) * 17))], mt); for (let i = 0; i < 6; i++) t.line(...p(Math.cos(A[i]) * 16, Math.sin(A[i]) * 16), ...p(Math.cos(A[i + 1]) * 16, Math.sin(A[i + 1]) * 16), E, .7); for (const z of [A[1], A[3], A[5]]) t.line(...p(3), ...p(Math.cos(z) * 14, Math.sin(z) * 14), B2) }, mt) };
  const sickle = (at, deg) => { const p = from(at, deg); b.part(t => t.line(...p(-7), ...p(13), 9, .8), L_); b.part(t => t.poly([p(11, -2), p(16, 0), p(18, 6), p(14, 14), p(13, 7), p(11, 2)], 9), mt); b.line(...p(17, 6), ...p(14.5, 12), hue ? hue === 3 ? D_ : W_ : L_); for (let u = -5; u < 6; u += 3) b.line(...p(u, -.6), ...p(u + 1, .6), D_); b.part(t => t.disc(...p(12), 1.5, 9), D_) };
  const links = (x0, y0, x1, y1, sag) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)); for (let i = 0; i <= n; i++) { const u = i / n, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * sag; b.set(x, y + 1, K); b.set(x, y - 1, K); b.set(x, y, i % 4 < 2 ? [W_, R_, L_, L_][hue] : [L_, W_, D_, D_][hue]) } };
  /* 朱羅: a ring of fire once he is angry; two arms lift the sun and the moon, two pray, two hold the sword */
  const reachUp = (dx, dy, back) => {
    const o = ww * (back ? 1 : -1), a = [sh[0] + (back ? -3 : 3), sh[1] + 1], m = [sh[0] + dx * .8, sh[1] - 3 + o * .5], e = [sh[0] + dx, sh[1] + dy + o], c = back ? arm[1] : arm[0];
    b.part(t => { t.cap(a[0], a[1], m[0], m[1], 2.6, 2.4, 9); t.cap(m[0], m[1], e[0], e[1], 2.4, 2, 9) }, c); b.part(t => t.disc(e[0], e[1] - 1, 2, 9), c); b.line(m[0] - 2, m[1] - 3, m[0] + 2, m[1] - 3, B.asura > 1 ? W_ : R_); { const v = (m[1] + e[1]) / 2 - 1, x = (m[0] + e[0]) / 2; b.line(x - 2, v, x + 2, v, B.asura > 1 ? W_ : D_) }
    if (q.orb) return; b.part(t => t.disc(e[0], e[1] - 9, 6, 9), back ? R_ : W_); if (!back) b.disc(e[0] - 2.4, e[1] - 10, 4.4, D_);
  };
  if (B.asura && lie) {      // the sun and the moon have left his hands: they drop behind him and roll to a stop. wv 0 is where they rest; the duel plays 1, 2, 3 before it
    b.part(t => { t.cap(9, -11, 0, -19, 2.4, 2.2, 9); t.cap(0, -19, -11, -14, 2.2, 1.9, 9); t.disc(-12, -13, 2, 9) }, arm[1]); b.line(-2, -20, 1, -17, B.asura > 1 ? W_ : R_);
    const [sx, sy, mx, my] = [[-60, -7, -43, -7], [-30, -21, -20, -26], [-43, -9, -31, -15], [-54, -8, -38, -7]][wv], a = [0, 2.6, 1.7, .8][wv]; b.part(t => t.disc(sx, sy, 6, 9), R_); b.part(t => t.disc(mx, my, 6, 9), W_); b.disc(mx - Math.cos(a) * 2.6, my - Math.sin(a) * 2.6, 4.2, D_);
  }
  if (B.asura && !lie) {
    if (B.asura > 1) { const c = [nk[0], nk[1] - 6]; b.part(t => { for (let i = 0; i < 16; i++) { const an = i * Math.PI / 8, f = i % 2 ? 33 : 28 + (i + wv) % 3, w = .17; t.poly([[c[0] + Math.cos(an - w) * 23, c[1] + Math.sin(an - w) * 23], [c[0] + Math.cos(an + .1) * f, c[1] + Math.sin(an + .1) * f], [c[0] + Math.cos(an + w) * 23, c[1] + Math.sin(an + w) * 23]], 9) } for (let i = 0; i < 90; i++) { const an = i * Math.PI / 45; t.disc(c[0] + Math.cos(an) * 22, c[1] + Math.sin(an) * 22, 1.3, 9) } }, W_) }
    reachUp(-21, -20, 1); reachUp(20, -20, 0);
  }
  /* 宗十: masks. kind 0 a woman, 1 an old man, 2 a red one, 3 a grey one that weeps */
  const mask = (x, y, kind, z = 1) => {
    const c = [W_, W_, R_, L_][kind], e = kind === 2 ? W_ : K; b.part(t => t.cap(x, y - 1.6 * z, x, y + 1.6 * z, 4.6 * z, 3.8 * z, 9), c);
    for (const o of [-2, 2]) { b.set(x + o, y - 1, e); b.set(x + o - Math.sign(o), y - 1, e) }
    if (kind === 2) { b.part(t => { t.cap(x - 3, y - 5 * z, x - 4, y - 8 * z, 1, .5, 9); t.cap(x + 3, y - 5 * z, x + 4, y - 8 * z, 1, .5, 9) }, W_); b.set(x - 2, y + 3, W_); b.set(x + 2, y + 3, W_); b.line(x - 3, y - 3, x - 1, y - 2, K); b.line(x + 1, y - 2, x + 3, y - 3, K) } else if (kind === 0) { b.set(x - 2, y - 4, D_); b.set(x + 2, y - 4, D_); b.set(x - 3, y + 1, R_); b.set(x + 3, y + 1, R_) } else if (kind === 1) { b.line(x - 3, y - 3, x - 2, y - 3, L_); b.line(x + 2, y - 3, x + 3, y - 3, L_); b.set(x - 3, y, K); b.set(x + 3, y, K) } else { b.line(x - 3, y - 2, x - 1, y - 3, K); b.line(x + 1, y - 3, x + 3, y - 2, K); b.set(x + 2, y + 1, W_); b.set(x + 2, y + 2, W_) }
    if (kind === 0) { b.set(x, y + 3, R_); b.set(x - 1, y + 3, R_) } else if (kind === 1) { b.line(x - 1, y + 2, x + 1, y + 2, K); b.part(t => t.poly([[x - 2, y + 4], [x + 2, y + 4], [x, y + 10]], 9), W_) } else if (kind === 2) b.line(x - 2, y + 2, x + 2, y + 2, W_); else { b.line(x - 2, y + 1, x - 2, y + 4, K); b.set(x + 1, y + 3, K) }
  };
  const orbit = near => { for (let i = 0; i < 6; i++) { const an = (i * 60 + wv * 15) * Math.PI / 180, z = Math.sin(an); if (z > 0 !== near) continue; mask(hip[0] + 4 + Math.cos(an) * 34, sh[1] + 4 + z * 14, i % 4, near ? 1 : .82) } };
  if (B.noh > 1 && !lie) {
    orbit(false); const u = fast ? -11 : ww * 1.5;      // white hair down to the heels
    b.part(t => { for (const [a, c, e] of [[-5, -13, -22], [-1, -8, -14], [-7, -17, -30]]) { t.cap(nk[0] + a, nk[1] - 7, sh[0] + c + u * .5, sh[1] + 14, 4, 4, 9); t.cap(sh[0] + c + u * .5, sh[1] + 14, hip[0] + e + u, -8, 4, 1, 9) } }, W_, L_, .4);
  }
  /* 玄斎: the crescent he carries */
  if (B.moon && !lie) { const c = [sh[0] - 9, sh[1] - 4 + ww * .5]; b.part(t => { for (let j = -28; j <= 28; j++) for (let i = -28; i <= 28; i++) if (i * i + j * j <= 720 && (i - 9 - (q.mo || 0) * 34) ** 2 + (j + 9 + (q.mo || 0) * 34) ** 2 > 520) t.set(c[0] + i, c[1] + j, 9) }, B.moon > 1 ? R_ : W_, B.moon > 1 ? D_ : L_, .25); for (const [i, j, r] of [[-17, 3, 2.6], [-12, 12, 3.4], [-20, -5, 1.6], [-3, 18, 2], [6, 22, 1.4], [-18, 10, 1.2]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const u = i + x, v = j + y; if (x * x + y * y <= r * r && u * u + v * v < 660 && (u - 9 - (q.mo || 0) * 34) ** 2 + (v + 9 + (q.mo || 0) * 34) ** 2 > 580) b.set(c[0] + u, c[1] + v, B.moon > 1 ? K : x * x + y * y > (r - 1) ** 2 && x + y > 0 ? D_ : L_) } if (q.mo >= 1) for (const [i, j, r] of [[-13, -12, 3.4], [8, -17, 2.6], [-17, 5, 2.4], [16, -4, 3]]) b.disc(c[0] + i, c[1] + j, r, B.moon > 1 ? D_ : L_) }
  /* 鞘: worn at the far hip, the blade in it or not */
  if (saya) for (let i = wp === 'nito' ? 1 : 0; i >= 0; i--) {
    const L = wp === 'nito' ? 29 * k : own || me ? [34, 27, 45, 35, 41][G[0]] || 34 : B.blade || 34, x0 = hip[0] + 9 * k - i * 2, y0 = hip[1] + (lie ? -4 : i * 3), z = Math.min(Math.sin((lie ? 3 : fast ? 10 : 20 - i * 8) * Math.PI / 180), Math.max(0, (-3 - y0) / L)), w = Math.sqrt(1 - z * z), P = (u, o = 0) => [x0 - w * u + z * o, y0 + z * u + w * o + (B.straight || as === 'knight' || as === 'rapier' ? 0 : Math.sin(Math.max(0, u) / L * Math.PI) * 1.6)], red = G[0] === 3 && (own || me), c = red ? R_ : D_, out = q.out || 0;
    if (put || tuck && i) { if (out) b.part(t => t.line(...P(-out), ...P(0), 9, .6), mt); b.part(t => t.line(...P(-out - 2), ...P(-out - 10), 9, 1), D_); for (const u of [4, 7]) b.set(...P(-out - u), L_); b.part(t => t.line(...P(-out - 1, -2.4), ...P(-out - 1, 2.4), 9, .6), hue ? Tr : L_) }
    b.part(t => { for (let u = 0; u < L - 2; u += .5) { t.set(...P(u, -.8), 9); t.set(...P(u, .2), 9); t.set(...P(u, 1.2), 9) } }, c); for (let u = 3; u < L - 5; u++) b.set(...P(u, -.8), red ? D_ : L_); b.part(t => t.line(...P(0, -1), ...P(0, 1), 9, .5), W_); b.part(t => t.line(...P(L - 3, -.6), ...P(L - 3, .8), 9, .6), L_);
    if (!lie && !i) b.part(t => { const e = P(15 * k); t.line(e[0], e[1], e[0] - 1 + (fast ? -4 : ww * .7), Math.min(-1, e[1] + 7), 9, .6) }, red ? W_ : R_);
  }
  oneLeg(q.bf, q.bfy, 1);
  if (B.trim || B.wear) TRIM(0, B, { b, hip, sh, nk, k, ww, wv, fast, lie, pn, T: u => [hip[0] + (sh[0] - hip[0]) * u, hip[1] + (sh[1] - hip[1]) * u], nx, ny });
  if ((B.doll || B.winder) && lie) { b.part(t => { t.disc(-3, -15, 4, 9); t.disc(-12, -14, 4, 9) }, R_); b.set(-3, -16, K); b.set(-12, -15, K) }
  if ((B.doll || B.winder) && !lie) {      // the key in the back, turning by quarters
    const x = sh[0] - 15, y = sh[1] + 11, w = [5.5, 3.5, 1, 3.5][wv]; b.part(t => t.line(sh[0] - 4, y, x, y, 9, 1), L_); b.part(t => { t.disc(x - 2, y - w, 2.6 + w * .3, 9); t.disc(x - 2, y + w, 2.6 + w * .3, 9) }, R_); if (w > 3) { b.set(x - 2, y - w, K); b.set(x - 2, y + w, K) }
  }
  if (!B.toad && !B.coffer) oneArm(B.mirror ? [nk[0] + 10, nk[1] + 20] : [sh[0] - 2, sh[1] + 1], q.open ? [sh[0] + 14, sh[1] - 8] : B.longneck ? [sh[0] + 7, sh[1] + 15] : grip, 1);
  if (pair && !lie && !put) { const a2 = q.a2 ?? q.a - 45, at = q.open ? [sh[0] + 14, sh[1] - 8] : grip; wp === 'sai' ? fork(at, a2) : wp === 'fan' ? fan(at, a2) : blade(at, a2, 27 * k, 2, W_, a2 > 90 ? 3 : -3) }
  oneLeg(q.ff, q.ffy, 0);
  if (B.skirt && !lie) { const u = fast ? -8 : ww; b.part(t => t.poly([[hip[0] - 6, hip[1] - 3], [hip[0] + 6, hip[1] - 3], [hip[0] + 12, -1], [hip[0] - 14, -1], [hip[0] - 31 + u, -1], [hip[0] - 25 + u, -5], [hip[0] - 14, -10]], 9), leg[1], leg[2], .4); for (const i of [0, 1, 2]) { const X = hip[0] - 14 + i * 9, Y = -6 - i % 2 * 6; b.disc(X, Y, 1.6, W_); for (const [u2, v2] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) b.set(X + u2, Y + v2, W_); b.set(X, Y, D_) } b.line(hip[0] - 24 + u, -3, hip[0] + 9, -3, W_) }
  const deva = () => {
    if (lie) { b.part(t => t.cap(hip[0], hip[1], nk[0], nk[1] - 1, 5, 6, 9), top[0], top[1], .3); b.part(t => t.poly([[hip[0] + 5, -11], [hip[0] - 20, -8], [hip[0] - 22, -1], [hip[0] + 5, -1]], 9), D_); return }
    const u = fast ? -5 : ww; b.part(t => t.poly([[sh[0] - 8, sh[1] - 1], [sh[0] - 2, sh[1] - 5], [sh[0] + 3, sh[1] - 5], [sh[0] + 9, sh[1]], [hip[0] + 5, hip[1] - 3], [hip[0] - 5, hip[1] - 3]], 9), top[0], top[1], .3);
    b.line(sh[0] + 1, sh[1] + 7, sh[0] + 6, sh[1] + 7, B.asura > 1 ? K : L_); b.part(t => t.cap(sh[0] - 6, sh[1], hip[0] + 4, hip[1] - 5, 1.6, 1.8, 9), B.asura > 1 ? W_ : R_);
    b.part(t => t.poly([[hip[0] - 6, hip[1] - 4], [hip[0] + 6, hip[1] - 4], [hip[0] + 13, -9], [hip[0] + 6, -6], [hip[0], -10], [hip[0] - 8 + u * .5, -6], [hip[0] - 17 + u, -9]], 9), D_, K, .25); b.part(t => { t.cap(sh[0] - 4, sh[1] - 3, sh[0] + 1, sh[1] + 1, 1, 1.3, 9); t.cap(sh[0] + 1, sh[1] + 1, sh[0] + 6, sh[1] - 2, 1.3, 1, 9) }, B.asura > 1 ? W_ : D_); for (const [i, j] of [[-3, 0], [1, 4], [5, 1]]) b.set(sh[0] + i, sh[1] + j, B.asura > 1 ? K : R_); b.set(sh[0] + 1, sh[1] + 1, B.asura > 1 ? R_ : W_); for (const v of [-6, 1, 7]) b.line(hip[0] + v * .5, hip[1], hip[0] + v * 1.3, -11, L_);
    b.part(t => t.cap(hip[0] - 6, hip[1] - 3, hip[0] + 6, hip[1] - 3, 1.7, 1.7, 9), B.asura > 1 ? W_ : R_); b.part(t => { t.cap(hip[0] + 3, hip[1] - 2, hip[0] + 5 + u * .5, hip[1] + 13, 1.3, 1.8, 9); t.cap(hip[0] - 5, hip[1] - 2, hip[0] - 11 + u, hip[1] + 4, 1, 1.4, 9); t.cap(hip[0] - 11 + u, hip[1] + 4, hip[0] - 15 + u * 1.6, hip[1] + 11, 1.4, 1, 9) }, B.asura > 1 ? W_ : R_); b.line(hip[0] + 3, hip[1] + 1, hip[0] + 5 + u * .5, hip[1] + 12, K, .3); b.part(t => t.disc(hip[0] + 3, hip[1] - 3, 1.8, 9), B.asura > 1 ? W_ : R_);
  };
  const pray = () => { const p = [sh[0] + 11, sh[1] + 4], c = arm[0]; b.part(t => { t.cap(sh[0] - 5, sh[1] + 2, sh[0] + 1, sh[1] + 12, 2.4, 2.2, 9); t.cap(sh[0] + 1, sh[1] + 12, p[0], p[1] + 3, 2.2, 1.8, 9) }, c, B.asura > 1 ? 0 : L_, .3); b.part(t => t.poly([[p[0] - 2, p[1] + 4], [p[0] - 1, p[1] - 6], [p[0] + 1, p[1] - 6], [p[0] + 3, p[1] + 4]], 9), c); b.line(p[0], p[1] - 5, p[0], p[1] + 3, K) };
  /* 宗十's robe, wide enough to hide whoever is, or is not, inside it */
  const robe = () => {
    const u = fast ? -7 : ww;
    if (B.noh > 1) {      // thrown off: it hangs from the belt, and what is left is thin and black
      if (lie) { b.part(t => t.cap(hip[0], -6, nk[0], -7, 5, 5, 9), K); b.part(t => t.poly([[hip[0] + 4, -10], [hip[0] - 22, -7], [hip[0] - 26, -1], [hip[0] + 6, -1]], 9), D_); mask(hip[0] - 12, -15, 2); mask(hip[0] + 2, -16, 0); return }
      b.part(t => t.poly([[sh[0] - 7, sh[1] - 1], [sh[0] + 7, sh[1] - 1], [hip[0] + 5, hip[1]], [hip[0] - 5, hip[1]]], 9), D_, K, .4); for (const v of [4, 8, 12]) b.line(sh[0] - 3 - v * .1, sh[1] + v, sh[0] + 4 - v * .1, sh[1] + v, L_);
      b.part(t => t.poly([[hip[0] - 7, hip[1] - 4], [hip[0] + 7, hip[1] - 4], [hip[0] + 15, -4], [hip[0] + 8, -1], [hip[0] - 14 + u, -1], [hip[0] - 23 + u, -4]], 9), CHECK(R_, W_), D_, .18); b.part(t => t.cap(hip[0] - 7, hip[1] - 4, hip[0] + 7, hip[1] - 4, 1.8, 1.8, 9), K); return;
    }
    if (lie) { b.part(t => t.poly([[nk[0] + 2, -13], [hip[0] - 4, -17], [hip[0] - 24, -9], [hip[0] - 28, -1], [nk[0] + 3, -1]], 9), D_, K, .3); mask(hip[0] - 14, -7, 2); mask(hip[0] - 2, -10, 0); mask(hip[0] + 9, -7, 3); return }
    const y0 = sh[1] - 4, at = (v, w) => [sh[0] + (hip[0] - 1 - sh[0]) * v + w, y0 + (-1 - y0) * v];
    b.part(t => t.poly([at(0, -8), at(0, 8), at(.3, 15), at(.7, 19), at(1, 25), at(1, -31 + u), at(.8, -24 + u * .6), at(.3, -16)], 9), D_, K, .2);
    b.part(t => t.poly([at(.93, 23), at(1, 25), at(1, -31 + u), at(.93, -28 + u)], 9), R_); b.line(...at(0, 2), ...at(.93, 6), K); b.part(t => { t.line(...at(.02, -6), ...at(.24, 3), 9, 1); t.line(...at(.02, 7), ...at(.24, 3), 9, 1) }, R_);
    for (const [v, w, c] of [[.36, -10, 2], [.42, 8, 1], [.6, -1, 0], [.72, -17, 3], [.8, 14, 2], [.82, -6, 1]]) { const p = at(v, w + (v > .6 ? u * .4 : 0)); mask(p[0], p[1], c === 1 && v > .7 ? 0 : c) }
  };
  const hand = () => q.nh ? (p => [p[0] + ca, p[1] + sa])(s(q.nh)) : h, sleeve = () => { const h = hand(); if (rb === 2 && !lie) { const e = [h[0] - ca * 4 - 2, h[1] - sa * 3]; b.part(t => t.disc(e[0], e[1], 2.3, 9), W_); b.part(t => t.disc(h[0] - ca, h[1] - sa, 1.8, 9), B.skin) } if ((rc === 5 || rc === 3 || rc === 10) && !lie) { const n = rc !== 3 ? 15 : 7, x0 = sh[0] + 3, y0 = sh[1] + 1, x1 = h[0] - ca * 5 - 2, y1 = h[1] - sa * 5, o = fast ? -5 : ww; b.part(t => t.poly([[x0, y0], [x1, y1 - 3], [x1 + 1, y1 + 3], [x1 - 1 + o, y1 + n], [x1 - 9 + o, y1 + n + 1], [(x0 + x1) / 2 - 2, (y0 + y1) / 2 + 5]], 9), outer[0], outer[1], .25); if (n > 9) b.line(x1 + 1, y1 + 4, x1 - 1 + o, y1 + n - 1, outer[0] === R_ ? W_ : R_); crest(Math.round((x0 + x1) / 2 - 1), Math.round((y0 + y1) / 2 + 2), sew[2]) } if (B.noh !== 1 || lie) return; const x0 = sh[0] + 2, y0 = sh[1] - 1, x1 = h[0] - 4, y1 = h[1], o = fast ? -5 : ww; b.part(t => t.poly([[x0, y0], [x1, y1 - 3], [x1 + 2, y1 + 3], [x1 - 1 + o, y1 + 17], [x1 - 13 + o, y1 + 18], [x0 + 1, y0 + 12]], 9), CHECK(R_, W_)); { const X = Math.round((x0 + x1) / 2 - 2 + o * .5), Y = Math.round((y0 + y1) / 2 + 9); b.disc(X, Y, 4.6, K); for (let i = 0; i < 8; i++) b.line(X + Math.cos(i * .785) * 1.6, Y + Math.sin(i * .785) * 1.6, X + Math.cos(i * .785) * 3.4, Y + Math.sin(i * .785) * 3.4, W_); b.disc(X, Y, 1, R_) } b.line(x1 - 1 + o, y1 + 16, x1 - 12 + o, y1 + 17, R_) };
  /* 岩鉄: a heap of boulders. A sacred rope holds him together, until he is angry */
  const crag = () => {
    if (lie) { for (const [x, y, w, z, s] of [[-26, -6, 8, 6, 1], [-12, -9, 12, 9, 4], [5, -8, 11, 8, 2], [-3, -18, 8, 6, 3], [17, -6, 7, 6, 5]]) rock(hip[0] + x, y, w, z, s); b.part(t => t.disc(nk[0] + 9, -8, 7.5, 9), L_, D_, .3); b.line(nk[0] + 7, -10, nk[0] + 10, -10, K); b.line(nk[0] + 12, -10, nk[0] + 14, -10, K); return }
    const m = [(sh[0] + hip[0]) / 2 + 1, (sh[1] + hip[1]) / 2 + 4], X = nk[0] + 7, Y = nk[1] - 3;
    rock(sh[0] - 17, sh[1] - 1, 12, 11, 3, D_); rock(hip[0], hip[1] + 3, 12, 8, 5); rock(m[0] - 3, m[1], 17, 12, 2); rock(sh[0] + 1, sh[1] + 1, 18, 12, 1); 
    if (!raging) {      // しめ縄, with its paper
      b.part(t => t.cap(m[0] - 18, m[1] + 1, m[0] + 14, m[1] + 4, 2.6, 2.6, 9), W_); for (let u = -16; u <= 13; u += 5) b.line(m[0] + u, m[1] + 4 + u * .09, m[0] + u + 3, m[1] + 1 + u * .09, D_);
      for (const u of [-11, 0, 10]) { const x = m[0] + u, y = m[1] + 6 + u * .09, o = ww * .5; b.part(t => { t.poly([[x - 2, y], [x + 2, y], [x + 1 + o, y + 5], [x - 3 + o, y + 5]], 9); t.poly([[x - 1 + o, y + 5], [x + 3 + o, y + 5], [x + 2 + o * 2, y + 10], [x - 2 + o * 2, y + 10]], 9) }, W_); b.line(x - 2 + o, y + 5, x + 2 + o, y + 5, D_); b.line(x - 1, y + 1, x - 2 + o, y + 4, L_) }
    }
    rock(X, Y, 11, 10, 4); b.poly([[X - 5, Y - 4], [X + 9, Y - 4], [X + 8, Y + 1], [X + 2, Y], [X - 4, Y + 1]], K); for (const e of [-2, 5]) { const c = raging || rank >= 3 ? R_ : W_; b.line(X + e - 1, Y - 2, X + e + 1, Y - 2, c); b.line(X + e, Y - 1, X + e + 1, Y - 1, c) } b.line(X - 3, Y + 4, X + 1, Y + 3, K); b.line(X + 1, Y + 3, X + 7, Y + 4, K);
    rock(sh[0] + 19, sh[1] + 1, 10, 9, 2);
    for (const [x, y, c] of [[sh[0] + 5, sh[1] + 5, D_], [m[0] + 6, m[1] - 5, D_], [sh[0] - 21, sh[1] - 3, L_], [X + 5, Y - 7, D_]]) for (const [j, a, z] of [[0, -2, 2], [1, -3, 3], [2, -3, 1], [3, -1, 0]]) for (let i = a; i <= z; i++) if (c === D_ || (i + j) % 2) b.set(x + i, y + j, c)      // moss, flat on the stone
    b.poly([[sh[0] + 25, sh[1] - 6], [sh[0] + 29, sh[1] - 2], [sh[0] + 24, sh[1] - 2]], K); b.line(sh[0] + 23, sh[1] - 2, sh[0] + 28, sh[1] - 1, W_);      // a corner knocked off
    if (raging) for (const [x, y, w] of [[-34, -8, 3.4], [-26, -22, 2.4], [-9, -30, 2.8], [27, -20, 2.6], [36, 2, 3], [-32, 14, 2.2]]) rock(sh[0] + x, sh[1] + y + [0, 1, 2, 1][(wv + Math.round(w * 5)) % 4], w, w, 1);
  };
  /* 玄斎: the moon has him. A full moon for a face and a crescent on his back; the face breaks to a half */
  const eyeRed = rank >= 3;
  const moonlit = () => {
    const half = B.moon > 1, face = (x, y) => {
      b.part(t => t.disc(x, y, 10, 9), half ? K : W_, half ? 0 : L_, .2);
      if (half) { b.part(t => { for (let j = -10; j <= 10; j++) for (let i = -10; i <= 0; i++) if (i * i + j * j <= 101 && i < (j % 4 ? 0 : 1) - (j > 4 ? 1 : 0)) t.set(x + i, y + j, 9) }, W_, L_, .3); b.part(t => t.disc(x + 5, y - 1, 1.6, 9), R_) } else { b.line(x + 2, y - 1, x + 6, y - 1, eyeRed ? R_ : K); b.set(x + 6, y - 2, K) }
      b.line(x - 5, y - 1, x - 2, y - 1, eyeRed || half ? R_ : K); for (const [i, j, z] of [[-5, -6, 1.6], [-4, 5, 1.2], ...(half ? [] : [[4, -6, 1], [5, 5, 1.8]])]) b.disc(x + i, y + j, z, L_); if (!half) b.line(x, y + 5, x + 2, y + 5, K);
    };
    if (lie) { b.part(t => t.poly([[nk[0], -13], [hip[0], -13], [hip[0] - 24, -8], [hip[0] - 28, -1], [nk[0], -1]], 9), D_, K, .3); b.line(hip[0], -7, nk[0], -8, R_); face(nk[0] + 8, -10); return }
    const u = fast ? -9 : ww * 1.5;
    b.part(t => t.poly([[sh[0] - 10, sh[1]], [sh[0] - 3, sh[1] - 5], [sh[0] + 4, sh[1] - 5], [sh[0] + 9, sh[1]], [hip[0] + 7, hip[1]], [hip[0] + 13, -9], [hip[0] + 5, -10], [hip[0] + 1, hip[1] + 5], [hip[0] - 4, -5], [hip[0] - 12 + u, -2], [hip[0] - 20 + u, -6], [hip[0] - 7, hip[1]]], 9), D_, K, .3);
    b.part(t => t.poly([[sh[0] - 1, sh[1] - 5], [sh[0] + 5, sh[1] - 5], [hip[0] + 4, hip[1] - 5]], 9), W_); b.part(t => t.cap(hip[0] - 6, hip[1] - 3, hip[0] + 7, hip[1] - 3, 1.8, 1.8, 9), R_); b.line(hip[0] + 7, hip[1] + 1, hip[0] + 13, -10, L_); b.line(hip[0] - 12 + u, -3, hip[0] - 19 + u, -7, L_);
    b.part(t => { t.cap(nk[0] - 5, nk[1] - 10, nk[0] - 13 + u * .5, nk[1] + 2, 3.4, 3, 9); t.cap(nk[0] - 13 + u * .5, nk[1] + 2, nk[0] - 17 + u, nk[1] + 19, 3, .8, 9) }, K); face(nk[0] + 3, nk[1] - 7);
  };
  /* 白蔵: a がしゃどくろ, half out of the ground of the old battlefield */
  const giant = () => {
    const lit = B.giant > 1, skull = (x, y) => {
      b.part(t => { t.disc(x - 1, y, 12, 9); t.poly([[x - 4, y + 6], [x + 11, y + 5], [x + 10, y + 13], [x + 6, y + 16], [x - 1, y + 15]], 9) }, W_, L_, .28);
      for (const e of [0, 8]) { b.disc(x + e, y + 1, e ? 2.8 : 3.4, K); if (lit || eyeRed) { b.disc(x + e + .5, y + 1, 1.2, R_) } } b.set(x + 4, y + 6, K); b.set(x + 5, y + 6, K); b.line(x - 2, y + 10, x + 10, y + 9, K); for (let i = 0; i < 6; i++) b.line(x - 1 + i * 2, y + 8, x - 1 + i * 2, y + 12, i % 2 ? K : W_); b.line(x - 5, y - 11, x - 3, y - 6, K); b.line(x - 3, y - 6, x - 6, y - 3, K);
    };
    if (lie) { b.part(t => { for (let i = 0; i < 5; i++) t.cap(hip[0] - 22 + i * 7, -1, hip[0] - 17 + i * 7, -13 + Math.abs(i - 2) * 2, 1.4, 1.2, 9) }, W_, L_, .3); b.part(t => t.cap(hip[0] - 24, -2, nk[0] - 2, -2, 2, 2, 9), L_); skull(nk[0] + 6, -14); return }
    const cx = sh[0] - 2, cy = sh[1] + 15;
    b.part(t => { for (let i = 0; i < 5; i++) t.disc(cx + (hip[0] - cx) * i / 4, cy + 8 - (cy + 12) * i / 4, 2.8, 9) }, L_, D_, .4);
    b.part(t => t.cap(cx, cy - 6, cx + 1, cy + 5, 16, 11, 9), K); if (lit) { b.disc(cx + 1, cy, 10, R_); for (const [i, l] of [[-3, 11], [2, 15], [7, 10]]) b.poly([[cx + i - 3, cy], [cx + i + ww, cy - l - (wv + i) % 2], [cx + i + 3, cy]], R_); b.disc(cx + 2, cy + 2, 4, W_) }
    b.part(t => { for (let i = 0; i < 5; i++) { if (lit && i % 2) continue; const w = [16, 17, 16, 13, 9][i], y = cy - 15 + i * 6; for (let a = -w; a <= w; a++) t.disc(cx + a, y + a * a / w * .32 - 1, 1.05, 9) } t.cap(cx + 3, cy - 14, cx + 3, cy + 3, 1.3, 1, 9) }, W_, L_, .3);
    b.part(t => { t.cap(sh[0] - 15, sh[1] + 1, sh[0] + 15, sh[1] + 1, 2, 2, 9); t.disc(sh[0] + 16, sh[1] + 2, 4, 9); t.disc(sh[0] - 16, sh[1] + 2, 4, 9) }, W_, L_, .3);
    for (const [i, y, d] of [[-9, -13, 1], [8, -8, -1], [-6, -1, 1], [6, 4, 1]]) { b.line(cx + i, cy + y, cx + i + d, cy + y + 3, K) }
    { const X = sh[0] - 18, Y = sh[1] + 1; for (let j = 0; j < 3; j++) { const y = Y + j * 5, o = j * .8; b.part(t => t.poly([[X - 6 - o, y], [X + 6 - o, y - 1], [X + (j === 2 ? 1 : 6) - o, y + 4], [X - 7 - o, y + 5]], 9), D_, K, .25); b.set(X - 3 - o, y + 2, R_); b.set(X + 2 - o, y + 2, R_) } b.line(X - 6, Y, X + 6, Y - 1, L_) }      // the last of a shoulder plate
    for (const [x, y, a, l] of [[-9, 4, -14, 20], [-2, 10, -22, 13]]) { const X = sh[0] + x, Y = sh[1] + y; b.part(t => t.line(X, Y, X + a, Y - l, 9, .6), D_); b.part(t => t.cap(X + a * .8, Y - l * .8, X + a * 1.1, Y - l * 1.1, 1.8, 1.4, 9), R_) }
    b.part(t => t.cap(nk[0] - 2, nk[1] + 3, nk[0] + 1, nk[1] - 3, 2.6, 2.6, 9), L_); skull(nk[0] + 5, nk[1] - 12);
    /* the earth he came out of, and those still in it */
    b.part(t => { for (const [x, w] of [[-26, 5], [-15, 8], [-2, 9], [11, 8], [22, 5]]) t.poly([[hip[0] + x - w, 0], [hip[0] + x - w * .5, -w * .8], [hip[0] + x + w * .4, -w * .9], [hip[0] + x + w, 0]], 9) }, D_, K, .2); for (const x of [-19, 6, 19]) { b.part(t => t.cap(hip[0] + x - 3, -3, hip[0] + x + 3, -5, 1, 1, 9), W_) }
  };
  /* 円海: the scripture he stole is written on him, and it has not stopped growing */
  const script = (x, y, y2, c) => { for (let v = y, i = 0; v < y2; v += 4, i++) { if (q.ink != null) c = v > q.ink ? R_ : K; const z = (Math.round(x) * 3 + i * 5 & 3); b.line(x - 1, v, x + 1, v, c); if (z !== 1) b.set(x, v + 1, c); b.set(x + (z & 1 ? 1 : -1), v + 2, c); if (z > 1) b.set(x, v + 2, c) } };
  const bead = (x, y, i) => { b.part(t => t.disc(x, y, 3.5, 9), i % 3 ? D_ : R_); b.set(x - 1, y - 1, i % 3 ? L_ : W_) };
  const monk = () => {
    const wrath = B.sutra > 1, ink = wrath ? R_ : K, head = (x, y) => {
      b.part(t => { t.disc(x, y, 13, 9); t.cap(x + 1, y + 5, x + 5, y + 7, 9, 7, 9) }, W_, L_, .25); for (const i of [-8, -3, 2, 7]) script(x + i, y - 11 + Math.abs(i) * .6, y - 3, ink); script(x - 9, y + 1, y + 7, ink);
      b.line(x - 1, y - 1, x + 2, y, K); b.line(x + 6, y, x + 9, y - 1, K); const e = wrath || eyeRed ? R_ : K; b.line(x - 1, y + 2, x + 2, y + 2, e); b.line(x + 6, y + 2, x + 9, y + 2, e); if (wrath) { b.set(x, y + 1, e); b.set(x + 7, y + 1, e) } b.line(x + 1, y + 8, x + 7, y + 8, K); b.part(t => t.cap(x - 6, y + 2, x - 6, y + 6, 1.8, 1.6, 9), W_);
    };
    if (lie) { b.part(t => { t.cap(hip[0] - 8, -10, nk[0] - 6, -11, 11, 10, 9); t.poly([[hip[0] - 20, -10], [hip[0] - 28, -1], [nk[0], -1]], 9) }, D_, K, .3); b.part(t => t.cap(nk[0] - 6, -13, nk[0] - 2, -8, 7, 6, 9), W_); head(nk[0] + 7, -12); return }
    const u = fast ? -5 : ww, m = [(sh[0] + hip[0]) / 2 + 1, (sh[1] + hip[1]) / 2 + 5];
    b.part(t => { t.cap(sh[0] - 5, sh[1] + 6, sh[0] + 6, sh[1] + 6, 14, 14, 9); t.disc(m[0], m[1] + 2, 22, 9) }, W_, L_, .3); for (const i of [-15, -10, -5, 0, 5, 10, 15]) script(m[0] + i, sh[1] + 1 + Math.abs(i) * .7, m[1] + 13, ink);
    b.part(t => t.poly([[m[0] - 21, m[1] + 9], [m[0] - 6, m[1] + 15], [m[0] + 20, m[1] + 11], [hip[0] + 20, -9], [hip[0] + 6, -6], [hip[0] - 5, -7], [hip[0] - 25 + u, -6]], 9), D_, K, .25); b.line(m[0] - 20, m[1] + 10, m[0] - 6, m[1] + 16, R_); b.line(m[0] - 6, m[1] + 16, m[0] + 19, m[1] + 12, R_); for (const v of [-10, 0, 10]) b.line(m[0] + v, m[1] + 18, hip[0] + v * 1.2 + u * .4, -9, K);
    for (let i = -17; i < 17; i += 4) b.line(m[0] + i, m[1] + 17 - (i > 0 ? i * .22 : -i * .1), m[0] + i + 1, m[1] + 17 - (i > 0 ? i * .22 : -i * .1), L_); if (hip[1] < -19) for (let i = -18; i < 17; i += 7) { const X = hip[0] + i + u * .3, y = -12; b.line(X, y, X + 1, y - 2, L_); b.line(X + 1, y - 2, X + 4, y - 2, L_); b.line(X + 4, y - 2, X + 5, y, L_); b.set(X + 3, y, L_) }
    head(nk[0] + 5, nk[1] - 8);
    if (!wrath) for (let i = 0; i <= 8; i++) { const a = Math.PI * (i / 8), x = sh[0] + 2 - Math.cos(a) * 17, y = sh[1] + Math.sin(a) * 12; bead(x, y, i); if (i === 4) { b.part(t => { t.disc(x, y + 5, 1.6, 9); t.poly([[x - 1, y + 6], [x + 1, y + 6], [x + 3 + u * .5, y + 14], [x - 3 + u * .5, y + 14]], 9) }, R_); b.line(x, y + 8, x + u * .5, y + 13, K) } }
    else for (let i = 0; i < 9; i++) { const a = (i * 40 + wv * 10) * Math.PI / 180; bead(sh[0] + 2 + Math.cos(a) * 38, sh[1] + 2 + Math.sin(a) * 31, i) }
  };
  /* 黒鋼: a slim suit of armour with nobody in it. Its breast is a mouth that opens down the middle */
  const maw = (cx, cy, w, op, wide) => { for (let i = -w; i <= w; i++) { const v = op * Math.sqrt(1 - i * i / (w * w + 1)), n = Math.round(v), t = Math.max(0, 1 - Math.abs(((i + 40) % 4) - 2) / 2) * (wide ? 5 : 3); for (let j = -n; j <= n; j++) b.set(Math.round(cx) + j, Math.round(cy) + i, j + v < t || v - j < t - .4 ? W_ : wide && Math.abs(j) >= v * .55 ? R_ : K); for (const e of [-n - 1, n + 1]) b.set(Math.round(cx) + e, Math.round(cy) + i, K) } };
  /* 草摺: rows of small plates hung from the waist on red cords, the last row cross-stitched */
  const tasset = (X, Y, w, most, sway, c) => {
    const rows = Math.max(1, Math.min(most, Math.floor((-9 - Y) / 4) + 1));      // kneeling, they rest on the ground
    for (const o of [-w * .6, w * .6]) { b.line(X + o, Y - 1, X + o + sway * .3, Y + 5, R_); b.line(X + o + (o < 0 ? 1 : -1), Y - 1, X + o + (o < 0 ? 1 : -1) + sway * .3, Y + 5, K) }
    for (let i = 0; i < rows; i++) { const y = Y + 5 + i * 4, x = X + sway * (i + 1) / rows, z = w + i * .25, last = i === rows - 1;
      b.part(t => t.poly([[x - z, y], [x + z, y], [x + z + .4, y + 3.6], [x - z - .4, y + 3.6]], 9), c); b.line(x - z + 1, y, x + z - 1, y, c === D_ ? L_ : D_);
      if (last) for (let u = -Math.floor(z) + 1; u < z - 1; u += 3) { b.set(x + u, y + 1, R_); b.set(x + u + 1, y + 2, R_); b.set(x + u, y + 3, R_); b.set(x + u + 1, y + 4, K); b.set(x + u - 1, y + 4, K) } else for (let u = -Math.floor(z) + 1 + i % 2; u < z; u += 3) b.set(x + u, y + 2, K) }
  };
  const shell = () => {
    const rage = B.hollow > 1, u = (fast ? -12 : 0) + ww * 1.6, [sx, sy] = sh, [hx, hy] = hip, P = (pts, c, z, a) => b.part(t => t.poly(pts, 9), c, z || 0, a || .25);
    if (lie) { P([[hx + 2, -8], [hx - 20, -9], [hx - 34, -5], [hx - 40, -1], [hx, -1]], R_, D_, .2); P([[hx - 2, -15], [nk[0] - 4, -17], [nk[0] + 3, -13], [nk[0] + 3, -2], [hx - 2, -2]], D_, K, .3); for (let v = 5; v < nk[0] - hx - 2; v += 5) b.line(hx + v, -14, hx + v, -4, L_);
      for (const [o, y] of [[-5, -13], [-9, -9], [-13, -5]]) { P([[hx + o - 9, y - 1], [hx + o + 3, y - 2], [hx + o + 3, y + 3], [hx + o - 9, y + 3]], D_, K, .2); b.line(hx + o - 5, y - 1, hx + o - 5, y + 2, R_); b.line(hx + o - 1, y - 1, hx + o - 1, y + 2, L_) } b.part(t => t.disc(nk[0] + 5, -8, 5.5, 9), D_, K, .3); b.line(nk[0] + 1, -13, nk[0] + 1, -3, L_); return }
    /* the night leaking out of the collar: straight up, a fire and not a head of hair */
    const l = rage ? 42 : 27, lean = fast ? -12 : -3; b.part(t => { for (const [a, m, z] of rage ? [[-3, .6, 1], [3, .5, 2], [0, 1, 0]] : [[-2.5, .4, 1], [2.5, .36, 2], [0, 1, 0]]) { let o = [nk[0] + a * .6, nk[1] + 1], w = 3.4; for (let i = 1; i <= 6; i++) { const q = i / 6, e = [nk[0] + a * (1 + q * .6) + Math.sin(q * 5 + z * 2 + wv * 1.57) * 3.4 * q + lean * q, nk[1] + 1 - l * m * q], v = (3.6 + 11 * q * (1 - q)) * (1 - q * q) + .4; t.cap(o[0], o[1], e[0], e[1], w, v, 9); o = e; w = v } } }, D_, K, .42);      // lit along one edge, or the black of it is lost against a black roof
    for (const [i, v] of [[-2, 7], [2, 12], [-1, 17], ...(rage ? [[3, 6], [-3, 13], [0, 24]] : [])]) b.set(nk[0] + i + lean * v / l, nk[1] - v - wv % 2, rage ? R_ : W_);
    /* a torn red mantle */
    P([[sx - 9, sy], [sx - 3, sy - 3], [hx - 3, hy + 2], [hx - 14 + u, -8], [hx - 20 + u, -16], [hx - 25 + u, -5], [hx - 32 + u, -13], [hx - 40 + u, -6], [hx - 18 + u * .5, hy + 4]], R_, D_, .2);
    tasset(hx + 11, hy, 2.6, 4, 7 + u * .15, K); tasset(hx - 9, hy, 3.6, 5, -7 + u * .3, D_); tasset(hx + 7, hy, 3.6, 5, 4.5 + u * .15, D_); tasset(hx - 1, hy, 3.8, 5, -1 + u * .2, D_);
    P([[sx - 13, sy - 1], [sx - 6, sy - 5], [sx + 8, sy - 5], [sx + 14, sy], [sx + 11, sy + 10], [hx + 8, hy], [hx - 8, hy], [sx - 10, sy + 10]], D_, K, .25);
    for (let v = 2; v < hy - sy - 1; v += 4) { b.line(sx - 9, sy + v, sx - 4, sy + v, L_); b.line(sx + 7, sy + v, sx + 10, sy + v, L_); b.set(sx - 7, sy + v + 1, R_); b.set(sx + 9, sy + v + 1, R_) }
    for (const o of [-10, 11]) { b.disc(sx + o, sy + 1, 1, W_); b.set(sx + o, sy + 1, D_) } b.line(sx - 5, sy - 4, sx + 8, sy - 4, L_);
    maw(sx + 1.5, (sy + hy) / 2 - 1, 12, rage ? 9 : 3.8, rage); b.line(sx - 10, sy + 5, sx - 5, sy + 11, K, 1); b.line(sx - 10, sy + 5, sx - 5, sy + 11, W_, .3);
    b.part(t => t.cap(hx - 8, hy, hx + 8, hy, 1.6, 1.6, 9), R_); b.part(t => t.disc(hx + 3, hy, 2.2, 9), R_); b.line(hx + 3, hy + 2, hx + 1 + ww, hy + 8, R_); b.line(hx + 4, hy + 2, hx + 6 + ww, hy + 7, R_);
    /* one great shoulder plate, the far side bare */
    P([[sx - 7, sy - 5], [sx - 17, sy - 8], [sx - 25, sy + 8], [sx - 15, sy + 11]], D_, K); for (const v of [.25, .5, .75]) b.line(sx - 17 - 7 * v, sy - 7 + 15 * v, sx - 8 - 7 * v, sy - 4 + 15 * v, v === .5 ? R_ : L_); for (const o of [2, 5, 8]) b.set(sx - 25 + o, sy + 7 + o * .3, R_); b.line(sx - 16, sy - 6, sx - 9, sy - 4, W_); for (const o of [-24, -16]) { b.line(sx + o, sy + 7 + (o + 24) * .35, sx + o + 1, sy + 5 + (o + 24) * .35, W_) } b.line(sx - 20, sy + 1, sx - 13, sy + 5, K, 1); b.line(sx - 19, sy + 1, sx - 13, sy + 4, L_, .3);
    P([[nk[0] - 7, nk[1] + 4], [nk[0] - 6, nk[1]], [nk[0] + 7, nk[1]], [nk[0] + 8, nk[1] + 4]], L_, D_); b.line(nk[0] - 4, nk[1] + 1, nk[0] + 5, nk[1] + 1, K);
  };
  /* 首なし鎧, worn: the same armour cut for a man, with a small fire at the collar */
  const husk = () => {
    const u = (fast ? -7 : 0) + ww, [sx, sy] = sh, [hx, hy] = hip, P = (pts, c, z, a) => b.part(t => t.poly(pts, 9), c, z || 0, a || .25);
    if (lie) { P([[hx - 2, -13], [nk[0], -14], [nk[0] + 2, -2], [hx - 2, -2]], D_, K, .3); for (let v = 4; v < nk[0] - hx; v += 4) b.line(hx + v, -12, hx + v, -4, L_); P([[hx, -11], [hx - 11, -9], [hx - 11, -2], [hx, -2]], D_, K, .2); b.line(hx - 4, -9, hx - 4, -3, R_); b.part(t => t.disc(nk[0] + 3, -7, 4, 9), K); return }
    b.part(t => { for (const [a, l, z] of [[-2.6, 12, 1], [2.8, 8, 2], [0, 24, 0]]) { let o = [nk[0] + a * .6, nk[1] + 1], w = a ? 1 : 1.8; for (let i = 1; i <= 7; i++) { const q = i / 7, e = [nk[0] + a * (1 + q * .8) + Math.sin(q * 5.4 + z * 2 + wv * 1.57) * 3 * q + (fast ? -8 : -1) * q, nk[1] + 1 - l * q], v = (a ? 1.3 : 1.8 + 8 * q * (1 - q)) * (1 - q * q) + .3; t.cap(o[0], o[1], e[0], e[1], w, v, 9); o = e; w = v } } }, K); for (const [i, v] of [[-1, 5], [1, 9], [0, 13]]) b.set(nk[0] + i, nk[1] - v - wv % 2, v === 9 ? R_ : W_);
    P([[sx - 6, sy - 1], [hx - 2, hy + 1], [hx - 9 + u, -9], [hx - 15 + u, -13], [hx - 21 + u, -7], [hx - 12 + u * .5, hy + 2]], R_, D_, .2);
    tasset(hx - 6, hy, 2.6, 3, -3 + u * .3, D_); tasset(hx + 6, hy, 2.6, 3, 3 + u * .2, D_); tasset(hx, hy, 2.6, 3, u * .2, D_);
    P([[sx - 8, sy - 1], [sx - 4, sy - 4], [sx + 5, sy - 4], [sx + 9, sy], [hx + 6, hy], [hx - 6, hy]], D_, K, .25); for (let v = 2; v < hy - sy - 1; v += 4) b.line(sx - 6, sy + v, sx - 3, sy + v, L_);
    maw(sx + 2, (sy + hy) / 2, 7, 2.4, 0); b.part(t => t.cap(hx - 6, hy, hx + 6, hy, 1.2, 1.2, 9), R_);
    P([[sx - 4, sy - 4], [sx - 10, sy - 5], [sx - 14, sy + 5], [sx - 8, sy + 7]], D_, K); b.line(sx - 11, sy, sx - 6, sy + 2, L_); b.line(sx - 12, sy + 3, sx - 7, sy + 5, R_);
    P([[nk[0] - 5, nk[1] + 3], [nk[0] - 5, nk[1]], [nk[0] + 5, nk[1]], [nk[0] + 6, nk[1] + 3]], L_, D_);
  };
  /* 一反木綿: one long strip, upright in front and trailing away behind */
  const strip = () => {
    const [cw, cd, cb] = B.cloth === 2 ? [R_, D_, W_] : [W_, L_, R_];
    const f = fast ? 6 : 0, P = lie ? [[34, -5], [20, -3], [8, -6], [-6, -3], [-20, -5], [-34, -2], [-46, -3]] : [[nk[0] + 6, nk[1] - 22], [nk[0] + 4, nk[1] - 8], [nk[0] + 1, nk[1] + 6], [hip[0] - 5, hip[1] + 1 - f], [hip[0] - 17, hip[1] + 6 - f + ww], [hip[0] - 31, hip[1] - f - ww * 2], [hip[0] - 45, hip[1] - 9 - f - ww * 3], [hip[0] - 58, hip[1] - 7 - f + ww * 3]];
    const w = lie ? [4, 4, 4, 4, 4, 3, 2] : [8.5, 8.5, 8, 7.5, 7, 6, 5, 4], n = (P.length - 1) * 6, at = (A, u) => { const i = Math.min(P.length - 2, Math.floor(u)), v = u - i, q = k => A[Math.max(0, Math.min(P.length - 1, i + k))]; return .5 * (2 * q(0) + (q(1) - q(-1)) * v + (2 * q(-1) - 5 * q(0) + 4 * q(1) - q(2)) * v * v + (3 * q(0) - q(-1) - 3 * q(1) + q(2)) * v * v * v) };
    const X = P.map(p => p[0]), Y = P.map(p => p[1]), E = []; for (let i = 0; i <= n; i++) { const u = i / 6, x = at(X, u), y = at(Y, u), dx = at(X, Math.min(P.length - 1, u + .1)) - at(X, Math.max(0, u - .1)), dy = at(Y, Math.min(P.length - 1, u + .1)) - at(Y, Math.max(0, u - .1)), l = Math.hypot(dx, dy) || 1, r = at(w, u); E.push([x, y, dy / l * r, -dx / l * r]) }
    const side = (e, v) => [e[0] + e[2] * v, e[1] + e[3] * v];
    /* one outline for the whole cloth; grey where it shows its back, a red hem, a torn end */
    b.part(t => { for (let i = 0; i < n; i++) { const c = i / n, col = c > .9 && c < .95 ? cb : cw; if (i > n - 3) for (const [v0, v1] of [[-1, -.35], [.1, 1]]) t.poly([side(E[i], v0), side(E[i + 1], v0), side(E[i + 1], v1), side(E[i], v1)], cw); else t.poly([side(E[i], -1), side(E[i + 1], -1), side(E[i + 1], 1), side(E[i], 1)], col) }
      for (const [i0, i1, v0, v1] of [[2, n * .5, -.95, -.55], [n * .36, n * .62, -.95, .1], [n * .6, n * .88, .45, .95]]) for (let i = Math.floor(i0); i < i1; i++) { const z = Math.sin((i - i0) / (i1 - i0) * Math.PI) ** .5, m = (v0 + v1) / 2, h = (v1 - v0) / 2 * z; t.poly([side(E[i], m - h), side(E[i + 1], m - h), side(E[i + 1], m + h), side(E[i], m + h)], cd) } }, cw);
    if (!lie) { const x = Math.round(nk[0]), y = Math.round(nk[1]) - 14, e = B.cloth === 2 ? W_ : rank >= 3 ? R_ : K; for (const [d, q] of [[2, 0], [9, -1]]) { for (let j = 0; j < 5; j++) b.line(x + d, y + q + j, x + d + (j && j < 4 ? 2 : 1), y + q + j, e); b.set(x + d + 1, y + q + 2, B.cloth === 2 ? K : rank >= 3 ? W_ : R_) } }
  };
  /* 大蝦蟇 */
  const toad = () => {
    if (lie) { b.part(t => { t.cap(-16, -7, 14, -7, 8, 7, 9); t.cap(-20, -12, -26, -19, 3, 2, 9); t.cap(16, -12, 22, -20, 2.6, 2, 9) }, top[0], top[1], .3); b.part(t => t.cap(-10, -11, 10, -11, 3.4, 3, 9), W_); b.part(t => t.cap(18, -3, 34, -1, 1.6, 1.2, 9), R_); return }
    const x = hip[0], low = pn === 'kneel0' ? 6 : 0, up = fast ? 3 : 0, open = /^(act|wind|rec|def|parry|feint)/.test(pn), y = low - up, sac = q.sac || 0, air = q.lung || 0, hy = y - Math.round(sac * 3);
    b.part(t => { t.cap(x - 17, -13 + low, x - 5, -8, 8, 5, 9); t.cap(x - 8, -5, x - 20 - (fast ? 7 : 0), -2, 3, 2, 9); t.cap(x - 24 - (fast ? 7 : 0), -2, x - 14, -2, 1.8, 1.8, 9) }, top[1]);
    b.part(t => { t.cap(x - 13, -16 + y - air, x + 5, -20 + y - air, 12 + air * 2, 11 + air * 1.5, 9) }, top[0], top[1], .34); b.part(t => t.cap(x + 1, -9 + low, x + 9, -11 + y, 6, 6, 9), W_);
    const arm = () => { const a = sac * 7; b.part(t => { t.cap(x + 3 - a, -13 + y, x + 9 - a, -5, 4, 3, 9); t.cap(x + 8 - a, -2, x + 15 - a, -2, 2, 1.6, 9) }, top[0]) }; if (!sac) arm();
    // Calling, a frog keeps its mouth shut: air goes from the flanks into the floor of the mouth and back. Head and throat are one skin, so one outline
    const X = x + 9 + sac * 4, Y = -19 + y + sac * 3, r = 5 + sac * 9;
    b.part(t => { t.cap(x + 1, -27 + hy, x + 13, -26 + hy, 8.5, 6.5, 9); if (open) t.cap(x + 4, -18 + y, x + 14, -18 + y, 3.6, 3, 9); if (sac) { t.disc(X, Y, r, 9); t.cap(x + 13, -25 + hy, X + r * .3, Y, 5, r * .72, 9) } }, top[0], top[1], .2);
    if (sac) {      // stretched thin, the skin goes pale and its spots draw apart
      for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const px = Math.round(X + i), py = Math.round(Y + j), d = Math.hypot(i - r * .22, j - r * .05) / r; if (py > -22 + hy && d < .3 + sac * .4 && (px + py) % 2 === 0 && (d < sac * .5 || px % 2 === 0)) b.set(px, py, W_) }
      b.line(X + r * .3, Y - r * .3, X + r * .55, Y - r * .1, W_); b.line(X + r * .32, Y - r * .3 + 1, X + r * .55, Y - r * .1 + 1, W_);
      for (const [i, j] of [[-.5, .1], [-.1, .62], [.42, .5], [-.42, .6], [.7, .02]]) b.set(X + i * r, Y + j * r, D_);
      arm();
    }
    if (open) { b.part(t => t.poly([[x + 4, -25 + y], [x + 20, -25 + y], [x + 17, -18 + y], [x + 5, -19 + y]], 9), K); b.line(x + 5, -26 + y, x + 19, -25 + y, R_) } else { b.line(x + 3, -22 + hy, x + 12, -21 + hy, K); b.line(x + 12, -21 + hy, x + 19, -24 + hy, K); if (!sac) b.line(x + 4, -21 + y, x + 12, -20 + y, W_) }
    for (const [ex, ey] of [[4, -36], [12, -34]]) { b.part(t => t.disc(x + ex, ey + hy, 4.2, 9), W_); if (q.sac === 1) b.line(x + ex - 2, ey + hy + 1, x + ex + 3, ey + hy + 1, K); else b.disc(x + ex + 1.4, ey + hy + .4, 1.7, rank >= 3 ? R_ : K); b.line(x + ex - 4, ey + hy - 3, x + ex + 3, ey + hy - 4, D_) }
    for (const [wx, wy] of [[-20, -22], [-14, -26], [-8, -23], [-15, -18], [-4, -29], [-22, -15]]) { b.disc(x + wx, wy + y, 1.7, D_); b.set(x + wx, wy + y - 1, W_) }
    const m = [mouth[0], mouth[1] + y], n = Math.ceil(Math.hypot(h[0] - m[0], h[1] - m[1])), bend = /^act/.test(pn) ? -3 : pn === 'rec0' ? 7 : /^wind|stag|brk/.test(pn) ? 0 : 3;
    if (open || /^(guard|gstun|stag|brk|hit|kneel)/.test(pn)) b.part(t => { for (let i = 0; i <= n; i++) { const u = i / n, out = /^(wind|stag|brk|def|parry)/.test(pn) ? Math.sin(u * Math.PI) * 9 : 0; t.disc(m[0] + (h[0] - m[0]) * u + out, m[1] + (h[1] - m[1]) * u + Math.sin(u * Math.PI) * bend, 1.9 - u * .5, 9) } }, R_);
  };
  /* 雲外鏡: a bronze mirror on a scrap of cloud. What it shows is whoever looks at it */
  const glass = () => {
    const [x, y] = lie ? [6, -6] : [nk[0] + 2, nk[1] + 7], R0 = 18;
    if (lie) { b.part(t => { for (let j = -5; j <= 5; j++) { const w = 21 * Math.sqrt(1 - j * j / 30); t.line(x - w, y + j, x + w, y + j, 9) } }, W_); b.part(t => { for (let j = -3; j <= 3; j++) { const w = 17 * Math.sqrt(1 - j * j / 12); t.line(x - w, y + j, x + w, y + j, 9) } }, D_); b.line(x - 12, y - 2, x + 2, y + 1, W_); b.line(x + 2, y + 1, x + 13, y - 2, W_); b.line(x + 2, y + 1, x - 2, y + 3, W_); return }
    b.part(t => { for (const [dx, dy, s] of [[-24, 3, 4], [-15, 0, 6], [-4, 2, 7], [8, 1, 6], [16, 4, 4]]) t.disc(hip[0] + dx - (fast ? 8 : 0) + ww * .6, -7 + dy, s, 9); t.cap(hip[0] - 4, -8, x - 1, y + 14, 5, 7, 9) }, B.mirror === 2 ? D_ : W_, B.mirror === 2 ? K : L_, .3);
    b.part(t => { t.disc(x, y, R0 + 1.4, 9); t.cap(x, y - R0 - 2, x, y - R0, 3, 3, 9); if (B.mirror === 2) for (let i = 0; i < 9; i++) { const a = i * Math.PI / 4.5; t.poly([[x + Math.cos(a - .2) * R0, y + Math.sin(a - .2) * R0], [x + Math.cos(a) * (R0 + 8), y + Math.sin(a) * (R0 + 8)], [x + Math.cos(a + .2) * R0, y + Math.sin(a + .2) * R0]], 9) } }, B.mirror === 2 ? R_ : L_, D_, .22); for (let i = 0; i < 12; i++) b.disc(x + Math.cos(i * Math.PI / 6) * (R0 - .6), y + Math.sin(i * Math.PI / 6) * (R0 - .6), .9, D_);
    b.part(t => t.disc(x, y, R0 - 3, 9), K); b.disc(x, y, R0 - 4, D_); for (const o of [-1, 0, 5]) b.line(x - 11 + o, y + 5 - o * .3, x + 2 + o, y - 11, L_);
    b.poly([[x + 1, y - 7], [x - 9, y - 1], [x + 12, y - 1]], W_); const e = rank >= 3 ? R_ : W_; for (const dx of [-3, 5]) { b.line(x + dx, y + 2, x + dx + 3, y + 2, e); b.set(x + dx + 1, y + 3, e) }
    if (/^(act|wind)/.test(pn)) { b.line(x - 4, y + 7, x + 8, y + 7, R_); for (let i = -3; i < 8; i += 3) b.set(x + i, y + 8, W_) } else b.line(x - 1, y + 7, x + 6, y + 7, L_); b.part(t => t.cap(x - 9, y + R0 - 1, x - 12 - ww, y + R0 + 9, 1, 1.8, 9), R_);
  };
  /* 笠地蔵: one block of stone; からくり人形: a stiff skirt on wheels */
  const block = () => { if (lie) b.part(t => t.cap(-20, -8, nk[0], -8, 9, 7, 9), top[0], top[1], .2); else { b.part(t => { t.poly([[sh[0] - 9, sh[1] + 1], [sh[0] + 9, sh[1] + 1], [hip[0] + 13, hip[1] + 6], [hip[0] + 13, -5], [hip[0] - 13, -5], [hip[0] - 13, hip[1] + 6]], 9) }, top[0], top[1], .28); b.part(t => t.poly([[hip[0] - 16, -5], [hip[0] + 16, -5], [hip[0] + 16, -1], [hip[0] - 16, -1]], 9), D_); for (const [a, e] of [[-4, -2], [2, 4], [7, 9]]) b.line(sh[0] + a, sh[1] + 16, hip[0] + e, -8, D_); b.line(hip[0] - 9, hip[1] + 1, hip[0] - 5, hip[1] + 7, K); b.line(hip[0] - 5, hip[1] + 7, hip[0] - 8, hip[1] + 13, K); for (const [x, y] of [[-12, -7], [-11, -8], [-9, -7], [-10, -9], [9, -7], [11, -8], [10, -10], [12, -7], [-13, -2], [-8, -3], [3, -3], [12, -3]]) b.set(hip[0] + x, y, y > -5 ? L_ : K) } };
  const gown = () => { b.part(t => t.poly([[hip[0] - 6, hip[1] - 3], [hip[0] + 6, hip[1] - 3], [hip[0] + 15, -5], [hip[0] - 15, -5]], 9), leg[1], K, .25); for (const v of [-8, 0, 8]) b.line(hip[0] + v * .4, hip[1], hip[0] + v, -6, L_); for (let v = -12; v < 14; v += 3) { b.set(hip[0] + v, -7, R_); b.set(hip[0] + v + 1, -8, W_) } for (const v of [-9, 0, 9]) { b.part(t => t.disc(hip[0] + v, -2.4, 2.4, 9), L_); b.set(hip[0] + v + [1, 0, -1, 0][wv], -2 + [0, 1, 0, -1][wv], K) } };
  /* 千両: the lid is the upper jaw. a = how far it stands open; the box throws itself forward to bite */
  const coffer = () => {
    const bite = /^act/.test(pn), a = (pn === 'wind0' ? 24 : pn === 'wind1' ? 46 : pn === 'wind2' ? 62 : pn === 'act0' ? 50 : pn === 'act1' ? 12 : pn === 'rec0' ? 34 : pn === 'rec1' ? 22 : pn === 'feint0' ? 14 : /^def/.test(pn) ? 26 : pn === 'parry0' ? 40 : /^stag/.test(pn) ? 78 : /^brk/.test(pn) ? 88 : /^(hit|kneel)/.test(pn) ? 66 : pn === 'win1' ? 20 + wv * 8 : /^(guard|gstun|bash)/.test(pn) ? 0 : 5 + (wv === 1 ? 3 : 0)) * Math.PI / 180;
    const tilt = lie ? 0 : (/^wind/.test(pn) ? -12 : bite ? 9 : /^(stag|brk)/.test(pn) ? -16 : pn === 'kneel0' ? 14 : ww * 1.2) * Math.PI / 180, W = 34, H = 17, x0 = lie ? -14 : hip[0] - 15, y0 = lie ? -2 : hip[1] + 9, ct = Math.cos(tilt), st = Math.sin(tilt);
    const at = (u, v) => [x0 + u * ct + v * st, y0 + u * st - v * ct], hinge = at(1, H), ca2 = Math.cos(a - tilt), sa2 = Math.sin(a - tilt), lid = (u, v) => [hinge[0] + u * ca2 - v * sa2, hinge[1] - u * sa2 - v * ca2];
    if (!lie) for (const [u, dx, dy] of [[3, -7, 6], [W - 4, bite ? 2 : 8, /^(guard|gstun)/.test(pn) ? -9 : bite ? 2 : 5 + ww]]) { const p = at(u, 9), e = [p[0] + dx, p[1] + dy]; b.part(t => { t.cap(...p, ...e, 2.2, 1.8, 9); t.disc(...e, 2.4, 9) }, W_, L_, .2) }
    if (a > .1) { b.part(t => t.poly([at(2, H - 3), hinge, lid(W * .5, 1), lid(W - 3, 0), at(W - 2, H - 3)], 9), K); if (a > .35) { for (const [u, v] of [[8, 2], [13, 4], [19, 5], [24, 3], [28, 1]]) { b.part(t => t.disc(...at(u, H + v - 2), 2.8, 9), W_); b.line(...at(u, H + v - 3), ...at(u, H + v - 1), L_) } b.part(t => t.cap(...at(17, H), ...at(W + 2, H + (bite ? 1 : -4)), 2.4, 1.8, 9), R_) } }
    b.part(t => t.poly([at(0, 0), at(W, 0), at(W, H), at(0, H)], 9), L_, D_, .22); for (const u of [5, W - 6]) b.part(t => t.poly([at(u - 1.6, 0), at(u + 1.6, 0), at(u + 1.6, H), at(u - 1.6, H)], 9), D_); for (const v of [6, 11]) b.line(...at(8, v), ...at(W - 9, v), D_);
    b.part(t => t.disc(...at(W / 2, 8), 4, 9), R_); b.disc(...at(W / 2, 9.4), 1.5, K); b.line(...at(W / 2, 9), ...at(W / 2, 5.6), K);
    b.part(t => t.poly([lid(-1, 0), lid(W, 0), lid(W, 6), lid(W - 4, 10), lid(4, 10), lid(-1, 6)], 9), L_, D_, .15); for (const u of [5, W - 6]) b.part(t => t.poly([lid(u - 1.6, 0), lid(u + 1.6, 0), lid(u + 1.6, 9), lid(u - 1.6, 9)], 9), D_);
    for (const u of [13, 23]) { const e = lid(u, 5), shut = /^(hit|kneel|down)/.test(pn); if (shut) { b.line(e[0] - 2, e[1] - 2, e[0] + 2, e[1] + 2, K); b.line(e[0] - 2, e[1] + 2, e[0] + 2, e[1] - 2, K) } else { b.part(t => t.disc(...e, 3.2, 9), W_); b.disc(e[0] + 1, e[1], 1.3, /^(wind|act)/.test(pn) ? R_ : K) } }
    if (a > .1) for (let u = 9; u < W; u += 5) { b.part(t => t.poly([lid(u - 2, 0), lid(u + 2, 0), lid(u, -4)], 9), W_); b.part(t => t.poly([at(u - 2, H), at(u + 2, H), at(u, H + 4)], 9), W_) }
    if (lie) for (const [x, y] of [[26, -2], [31, -3], [37, -2], [43, -2], [-20, -2]]) b.part(t => t.disc(x, y, 2.4, 9), W_);
    b.tip = lid(W, 2);
  };
  /* a paper money chest to walk about in: it leans as the body leans */
  const crate = () => {
    const l = Math.hypot(sh[0] - hip[0], sh[1] - hip[1]) || 1, u = [(sh[0] - hip[0]) / l, (sh[1] - hip[1]) / l], at = (x, y) => [hip[0] + 1 + u[0] * y - u[1] * x, hip[1] + u[1] * y + u[0] * x], top = l + 1;
    for (const x of [-7, -2, 3, 8]) b.part(t => t.disc(...at(x, top), 2.4, 9), W_);
    b.part(t => t.poly([at(-13, -5), at(13, -5), at(13, top), at(-13, top)], 9), L_, D_, .22); for (const x of [-9, 9]) b.part(t => t.poly([at(x - 1.5, -5), at(x + 1.5, -5), at(x + 1.5, top), at(x - 1.5, top)], 9), D_); for (const y of [1, top - 4]) b.line(...at(-6, y), ...at(6, y), D_);
    const c = at(0, (top - 5) / 2); b.part(t => t.disc(...c, 3.4, 9), R_); b.line(c[0], c[1] - 1, c[0], c[1] + 1, K);
  };
  /* torso */
  const tw = 6.5 * k, bw = 5.5 * k;
  if (B.doll && !lie) gown();
  if (B.umb) { if (!lie) b.part(t => t.cap(nk[0], nk[1] + 2, hip[0] + 3, hip[1] - 1, 2, 3, 9), W_, L_, .35) } else if (B.cloth) strip(); else if (B.coffer) coffer(); else if (B.crate) crate(); else if (B.toad) toad(); else if (B.mirror) glass(); else if (B.stone) block(); else if (B.asura) deva(); else if (B.hollow) shell(); else if (B.husk) husk(); else if (B.rock) crag(); else if (B.moon) moonlit(); else if (B.giant) giant(); else if (B.sutra) monk(); else if (B.noh) robe(); else if (B.teru) {          // てるてる坊主: one sheet over everything
    if (lie) b.part(t => t.poly([[nk[0], -13], [hip[0], -12], [hip[0] - 14, -14], [hip[0] - 11, -8], [hip[0] - 16, -5], [hip[0] - 12, -1], [nk[0], -2]], 9), W_, L_, .2);
    else { const u = fast ? -9 : ww * 1.2, [hx, hy] = hip, y1 = -6; b.part(t => t.poly([[nk[0] - 5, nk[1]], [nk[0] + 5, nk[1]], [hx + 9, hy], [hx + 13 + u * .2, y1 - 1], [hx + 8 + u * .3, y1 - 4], [hx + 4 + u * .4, y1 + 1], [hx - 1 + u * .5, y1 - 3], [hx - 6 + u * .6, y1 + 1], [hx - 11 + u * .8, y1 - 4], [hx - 17 + u, y1 - 1], [hx - 9 + u * .3, hy]], 9), W_, L_, .3); for (const v of [-1, 5]) b.line(nk[0] + v * .5, nk[1] + 5, hx + v + u * .4, y1 - 6, L_) }
  } else b.part(t => t.poly([[hip[0] + nx * bw, hip[1] + ny * bw], [sh[0] + nx * tw, sh[1] + ny * tw], [sh[0] + nx * 3, sh[1] - 4 * k + ny * 3], [sh[0] - nx * 4, sh[1] - 4 * k - ny * 3], [sh[0] - nx * tw, sh[1] - ny * tw], [hip[0] - nx * bw, hip[1] - ny * bw]], 9), top[0], top[1] !== top[0] ? top[1] : 0, .34);
  if (B.round) {          // 達磨 and friends: a ball for a body
    const m = [(hip[0] + sh[0]) / 2 + 1, (hip[1] + sh[1]) / 2 + 2]; b.part(t => t.disc(m[0], m[1], 12.5, 9), B.round[0]);
    if (B.round[1] === K) for (const d of [-6, 0, 6]) b.part(t => t.disc(m[0] + 5, m[1] + d, 1, 9), K); else b.part(t => t.disc(m[0] + 4, m[1] + 1, 4, 9), B.round[1]);
  }
  if (B.fat) { const m = [(hip[0] + sh[0]) / 2 + 2, (hip[1] + sh[1]) / 2 + 2]; b.part(t => { t.disc(m[0], m[1], lie ? 9 : 14, 9); t.disc(m[0] - 1, m[1] - 8, lie ? 7 : 11, 9) }, top[0], top[1], .3); if (!lie) { b.part(t => t.poly([[hip[0] - 13, hip[1] - 3], [hip[0] + 15, hip[1] - 3], [hip[0] + 13, hip[1] + 4], [hip[0] + 5, hip[1] + 5], [hip[0] + 4, hip[1] + 13], [hip[0] - 2, hip[1] + 13], [hip[0] - 3, hip[1] + 5], [hip[0] - 12, hip[1] + 4]], 9), R_); for (const y of [-1, 2]) b.line(hip[0] - 11, hip[1] + y, hip[0] + 12, hip[1] + y, K); for (const i of [5, 8, 11]) b.part(t => t.line(hip[0] + i, hip[1] + 5, hip[0] + i + ww * .5, hip[1] + 12, 9), W_); b.line(m[0] + 3, m[1] - 5, m[0] + 9, m[1] - 5, L_) } }
  if (B.belly) b.part(t => t.cap((hip[0] + sh[0]) / 2 + 3, (hip[1] + sh[1]) / 2 - 3, hip[0] + 2, hip[1] - 2, 3.4, 4, 9), B.belly);
  const T = u => [hip[0] + (sh[0] - hip[0]) * u, hip[1] + (sh[1] - hip[1]) * u];           // point up the spine
  const across = (u, a, z, c) => { const m = T(u); b.line(m[0] + nx * a, m[1] + ny * a, m[0] + nx * z, m[1] + ny * z, c) };
  if (B.plate) { for (const u of [.2, .45, .7]) across(u, -5, 5, L_); for (const u of [.32, .57, .82]) for (const o of [-4, -3, 1, 2]) { const m = T(u); b.set(m[0] + nx * o, m[1] + ny * o, B.lace ?? W_) } }
  else if (B.ribs) { for (const u of [.25, .45, .65, .85]) across(u, -4, 5, W_); b.line(...T(.1), ...T(1), W_) }
  else if (B.tiger) {
    b.line(...T(.95), ...T(.35), K); across(.62, -6, 3, K);
    b.part(t => t.poly([[hip[0] - 9, hip[1] - 4], [hip[0] + 9, hip[1] - 4], [hip[0] + 11, hip[1] + 8], [hip[0] + 3, hip[1] + 5], [hip[0] - 3, hip[1] + 9], [hip[0] - 10, hip[1] + 6]], 9), L_);
    for (const [x0, y0, x1, y1] of [[-8, -1, -5, 1], [-9, 4, -5, 5], [-3, -3, -2, 1], [-2, 4, 0, 6], [2, -3, 3, 0], [3, 3, 5, 5], [6, -2, 9, 0], [7, 4, 10, 4]]) { b.line(hip[0] + x0, hip[1] + y0, hip[0] + x1, hip[1] + y1, K); b.set(hip[0] + x1, hip[1] + y1 + 1, K) } b.part(t => t.cap(hip[0] - 8, hip[1] - 5, hip[0] + 8, hip[1] - 5, 1.3, 1.3, 9), W_); for (let i = -7; i < 9; i += 3) b.set(hip[0] + i, hip[1] - 5, D_);
  } else if (plain && !B.stone && !B.rock && !B.noh && !B.own && !B.shell && !B.round && !B.belly) { const m = T(.35), n = T(1.1); b.line(n[0] + 3, n[1], m[0] + 2, m[1], alt || top[0] === D_ ? L_ : K) }
  if (plain && !B.stone && !B.asura && !B.hollow && !B.rock && !B.noh && !B.own && !B.dome && !B.tiger && !B.ribs && !B.plate && !B.round && !B.belly) { const c = B.sash || (B.tails ? R_ : 0); across(.08, -5, 5, c || K); across(.18, -5, 5, B.shell ? K : c || D_) }
  if (rb === 1) { for (const u of [.35, .6, .85]) { const m = T(u); b.set(m[0] + 3, m[1], W_); b.set(m[0] + 4, m[1], W_) } if (!lie) { const [hx, hy] = hip, u = fast ? -3 : ww * .4; b.part(t => t.poly([[hx - 6, hy], [hx + 6, hy], [hx + 8 + u * .3, hy + 6], [hx - 9 + u, hy + 6]], 9), top[0], top[1], .3); across(.1, -5, 5, W_); b.set(hx + 3, hy - 2, R_); b.set(hx + 4, hy - 2, R_) } }
  if (rb === 2 && !lie) { const [hx, hy] = hip, u = fast ? -4 : ww * .5; b.part(t => t.poly([[sh[0] + 3, sh[1] - 2], [sh[0] + 7, sh[1] + 1], [hx + 7, hy - 2], [hx + 10 + u, hy + 13], [hx + 4 + u, hy + 14], [hx + 4, hy]], 9), arm[0]); for (let i = 1; i < 5; i++) b.set(hx + 6 + (i > 2 ? u * .6 + 1 : 0), hy - 12 + i * 5, W_); b.part(t => t.cap(hx + 1, hy, hx - 1 + u * .6, hy + 9, 1.6, 2, 9), R_) }
  const skirt = (c, z, l = 12) => { const u = fast ? -6 : ww * .7, [hx, hy] = hip; b.part(t => t.poly([[hx - 6, hy], [hx + 6, hy], [hx + 9 + u * .3, hy + l], [hx - 11 + u, hy + l]], 9), c, z, .3); return u };
  if (rc >= 11 && rc <= 13 && !lie) { skirt(outer[0], outer[1]); across(.12, -5, 5, rc === 12 ? R_ : K); across(.04, -5, 5, rc === 12 ? R_ : K) }
  if (rc === 13 && !lie) {      // 月の衣: the moon on the back fills volume by volume; after the tenth it is full and red
    const c = T(.42), r = 5.2, X = Math.round(c[0] - 4), Y = Math.round(c[1]), e = Math.cos(Math.PI * Math.min(1, .16 + lv * .084)), full = lv >= 10; b.disc(X, Y, r + 1.4, K);
    for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) if (i * i + j * j <= r * r) b.set(X + i, Y + j, full ? R_ : -i >= Math.sqrt(r * r - j * j) * e ? W_ : outer[0] === W_ ? K : D_); if (full) { b.set(X - 2, Y - 1, D_); b.set(X + 1, Y + 2, D_) } for (const [i, j] of [[-5, 3], [2, 7], [6, 4]]) b.set(hip[0] + i, hip[1] + j, outer[0] === W_ ? K : W_);
  }
  if (rc === 14 && !lie) {      // 旗の羽織: old banners sewn together
    const u = fast ? -7 : ww, [sx, sy] = sh, [hx, hy] = hip, y0 = Math.round(sy - hy), f = (x, y) => y < y0 + 7 ? R_ : y > 8 ? CHECK(D_, L_)(x, y) : W_; b.part(t => t.poly([[sx - 7, sy], [sx, sy - 3], [sx + 1, sy + 4], [hx, hy], [hx + 1, hy + 11], [hx - 3 + u * .4, hy + 9], [hx - 6 + u * .6, hy + 13], [hx - 10 + u * .8, hy + 10], [hx - 14 + u, hy + 13], [hx - 9, hy - 2]], 9), f);
    b.part(t => t.poly([[sx + 4, sy - 2], [sx + 7, sy + 1], [hx + 6, hy - 3], [hx + 9 + u * .3, hy + 10], [hx + 6 + u * .3, hy + 8], [hx + 4 + u * .3, hy + 11], [hx + 4, hy]], 9), (x, y) => y < 1 ? W_ : R_); b.disc(hx - 5, hy + 1, 3.8, K); { const X = Math.round(hx) - 5, Y = Math.round(hy) + 1; b.disc(X, Y, 2.7, W_); b.disc(X, Y, 1.5, R_) }
  }
  if (rc === 16) {      // 骨の衣: seen half from behind, so that the arm does not hide it: the spine down the back, the ribs going round to the breastbone, the lowest stopping short over the belly
    const c = outer[0] === W_ ? K : W_, at = (u, a, d = 0) => { const v = T(u); return [Math.round(v[0] + nx * a), Math.round(v[1] + ny * a + d)] }; if (!lie) { skirt(outer[0], 0, 9); const [hx, hy] = [Math.round(hip[0]), Math.round(hip[1])]; b.stamp(['CC.....CC', 'CCCC.CCCC', '.CCCCCCC.', '...CCC...', '....C....'].map(r => r.replace(/C/g, c === K ? 'K' : 'W')), hx - 4, hy + 1) }
    b.line(...at(0, -3), ...at(1, -3), c); b.line(...at(.42, 5), ...at(1, 5), c); for (const [u, w] of [[.98, 5], [.74, 5], [.5, 5], [.26, 1]]) { b.line(...at(u, -6, 1), ...at(u, -3), c); b.line(...at(u, -3), ...at(u, 1, 1), c); if (w > 1) b.line(...at(u, 1, 1), ...at(u, w), c) }
  }
  if (rc === 15 && !lie) {      // しめ縄の帯
    const u = fast ? -6 : ww * 1.4, [hx, hy] = hip; for (const x of [-4, 4]) { const X = hx + x, Y = hy + 1; b.part(t => { t.poly([[X, Y], [X + 4, Y], [X + 4 + u * .2, Y + 5], [X + u * .2, Y + 5]], 9); t.poly([[X + 2 + u * .3, Y + 5], [X + 6 + u * .3, Y + 5], [X + 6 + u * .6, Y + 10], [X + 2 + u * .6, Y + 10]], 9); t.poly([[X + u * .7, Y + 10], [X + 4 + u * .7, Y + 10], [X + 4 + u, Y + 15], [X + u, Y + 15]], 9) }, W_) }
    b.part(t => { t.cap(hx - 9, hy, hx - 12 + u, hy + 9, 1, 1.6, 9); t.cap(hx - 7, hy, hx - 7 + u, hy + 10, 1, 1.6, 9) }, L_); b.part(t => { t.cap(hx - 8, hy - 2, hx + 7, hy - 1, 3, 3, 9); t.disc(hx - 9, hy - 2, 3.6, 9) }, W_, L_, .25); for (let i = -7; i < 9; i += 3) b.line(hx + i, hy + 1, hx + i + 2, hy - 4, D_);
  }
  if (rb === 3) { const n = lie ? 0 : 1; if (n) { b.part(t => { for (const v of [-5, 0, 5]) t.poly([[nk[0] + v - 3, nk[1] + 2], [nk[0] + v + 3, nk[1] + 2], [nk[0] + v, nk[1] + 8]], 9) }, R_); for (const v of [-5, 0, 5]) b.set(nk[0] + v, nk[1] + 9, W_); b.part(t => { for (const v of [-5, 0, 5]) t.poly([[hip[0] + v - 3, hip[1] - 1], [hip[0] + v + 3, hip[1] - 1], [hip[0] + v + ww * .3, hip[1] + 5]], 9) }, R_) } }
  if (rb === 4 && !lie) { const u = skirt(top[0], 0, 11), [hx, hy] = hip; b.line(hx - 10 + u, hy + 10, hx + 8 + u * .3, hy + 10, R_); b.line(hx - 11 + u, hy + 11, hx + 9 + u * .3, hy + 11, R_); across(.1, -5, 5, R_); across(.02, -5, 5, R_); b.line(hx + 4, hy + 2, hx + 5, hy + 9, W_); const m = T(.55), X = Math.round(m[0] - 3), Y = Math.round(m[1]); b.disc(X, Y, 4.4, K); b.disc(X, Y, 3.7, W_); b.stamp(['..R..', 'R.R.R', '..R..', '.R.R.', 'R...R'], X - 2, Y - 2) }
  if (rb === 5) { for (const u of [.35, .55, .75]) { const m = T(u); b.set(m[0] + 2, m[1], W_); b.set(m[0] + 4, m[1], W_) } if (!lie) b.part(t => { for (const v of [-3, 0, 3]) t.disc(nk[0] + v, nk[1] + 2.5, 1.5, 9) }, W_) }
  if (rb === 6) { for (const u of [.25, .4, .55, .7, .85]) { const m = T(u); b.line(m[0] + 2, m[1], m[0] + 4, m[1], W_) } for (const u of [.35, .65]) { const m = T(u); b.set(m[0] - 1, m[1], W_); b.set(m[0] + 3, m[1], K) } if (!lie) b.part(t => t.cap(sh[0] - 7, sh[1] - 1, sh[0] - 3, sh[1] - 3, 1.5, 1.5, 9), W_) }
  if (rb === 7) { const m = T(.7), n = T(.4); b.line(m[0], m[1], m[0] + 4, m[1] + 1, L_); b.line(n[0], n[1], n[0] + 3, n[1], L_) }
  if (rb === 8) { for (const u of [.4, .6, .8]) { const m = T(u); b.set(m[0], m[1], K); b.set(m[0] + 4, m[1], K) } if (!lie) { const u = fast ? -3 : ww * .4, [hx, hy] = hip; b.part(t => t.poly([[hx - 4, hy - 1], [hx + 6, hy - 1], [hx + 9 + u, hy + 13], [hx - 6 + u, hy + 13]], 9), R_); b.line(hx + 1, hy + 4, hx + 5, hy + 4, K); b.line(hx + 1, hy + 4, hx + 1 + u * .5, hy + 8, K); across(.08, -5, 5, W_) } }
  if (B.box && !lie) { const u = skirt(top[0], top[1], 7), [hx, hy] = hip; for (let i = -9; i < 9; i += 4) { b.set(hx + i + u, hy + 6, W_); b.line(hx + i - 1 + u, hy + 7, hx + i + 1 + u, hy + 7, W_) } across(.1, -5, 5, R_); across(.02, -5, 5, R_) }
  if (rc === 8 && !lie) {      // 唐傘外套: an old umbrella worn over the shoulders, ribs and holes and all
    const u = fast ? -9 : ww * .8, c = cloth || R_, w = c === W_ ? R_ : W_, A = [nk[0], nk[1] + 1], n = 6, at = (i, r) => { const v = i / n, x = hip[0] - 17 + u + v * 31 - u * v * .7, y = hip[1] + 14 - Math.abs(v - .5) * 7; return [A[0] + (x - A[0]) * r, A[1] + (y - A[1]) * r] }, all = [];
    all.push([A[0] - 4, A[1]]); for (let i = 0; i <= n; i++) { all.push(at(i, 1)); if (i < n) all.push(at(i + .5, .87)) } all.push([A[0] + 5, A[1]]); b.part(t => t.poly(all, 9), c);
    for (let i = 0; i < n; i++) { b.line(...at(i, .56), ...at(i + 1, .56), w); b.line(...at(i, .61), ...at(i + 1, .61), w) } for (let i = 1; i < n; i++) b.line(...at(i, .1), ...at(i, .97), K);
    for (const [i, r] of [[1.5, .72], [4.4, .76]]) b.disc(...at(i, r), 1.5, K);
  }
  if (rc && !lie) {      // the robe cut anew: what lies over the body
    const u = fast ? -5 : ww, [sx, sy] = sh, [hx, hy] = hip;
    if (rc === 2) { b.part(t => t.poly([[hx + 1, hy - 4], [sx + 1, sy - 3], [sx + 6, sy], [hx + 6, hy - 4]], 9), W_); b.part(t => t.poly([[hx - 7, hy - 5], [hx + 6, hy - 5], [hx + 4, hy - 1], [hx - 1, hy + 1], [hx - 4 + u * .4, hy + 9], [hx - 11 + u * .6, hy + 7]], 9), outer[0]) }
    if (rc === 3 || rc === 4) { const w = rc === 4 ? 3 : 0; b.part(t => t.poly([[sx - 7 - w, sy], [sx, sy - 3], [sx + 1, sy + 4], [hx - 1, hy], [hx - 1, hy + 12], [hx - 14 + u - w, hy + 11], [hx - 8, hy - 2]], 9), outer[0], outer[1], .3); b.part(t => t.poly([[sx + 4, sy - 2], [sx + 8 + w, sy + 1], [hx + 7, hy - 3], [hx + 11 + u * .3 + w * .5, hy + 9], [hx + 5 + u * .3, hy + 11], [hx + 5, hy]], 9), outer[0]);
      if (w) { const c = outer[0] === R_ ? W_ : R_; b.line(sx + 1, sy + 3, hx - 2, hy + 11, c); b.line(sx + 5, sy, hx + 5 + u * .3, hy + 10, c); b.part(t => t.poly([[sx - 10, sy - 1], [sx - 1, sy - 4], [sx - 2, sy], [sx - 10, sy + 2]], 9), c) } }
  }
  if (!lie && sew[2] && bare) { const [x, y] = rc === 1 ? T(.5) : rc === 2 ? [hip[0] - 5, hip[1] + 1] : [hip[0] - 7, hip[1] + 4]; crest(Math.round(x - (rc === 1 ? 2 : 0)), Math.round(y), sew[2]) }
  if (B.rope) { for (const [u, v] of [[.95, .5], [.6, .2]]) { const m = T(u), n = T(v); b.part(t => t.line(m[0] - 6, m[1], n[0] + 6, n[1], 9, .8), R_) } b.part(t => { t.line(hip[0] - 4, hip[1] - 3, hip[0] - 9, hip[1] + 7 + ww, 9, .8); t.line(hip[0] - 4, hip[1] - 3, hip[0] - 5, hip[1] + 10 + ww, 9, .8) }, R_) }
  if (B.apron && !lie) b.part(t => t.poly([[hip[0] - 2, hip[1] - 2], [hip[0] + 6, hip[1] - 2], [hip[0] + 9 + ww * .4, hip[1] + 9], [hip[0] - 8, hip[1] + 9], [hip[0] - 6, hip[1] - 2]], 9), CHECK(W_, L_));
  if (B.lamp) { const m = T(.62); b.part(t => t.poly([[m[0], m[1] - 2], [m[0] + 5, m[1] - 2], [m[0] + 5, m[1] + 2], [m[0], m[1] + 2]], 9), R_) }
  if (B.beads) for (let i = 0; i < 6; i++) { const m = T(1 - i * .11); b.part(t => t.disc(m[0] + 1 + i * 1.1, m[1], 1.4, 9), i === 5 ? R_ : W_) }
  if (B.pom) for (const u of [.75, .45]) { const m = T(u); b.part(t => t.disc(m[0] + 3, m[1], 1.6, 9), R_) }
  if (B.trim || B.wear) TRIM(1, B, { b, hip, sh, nk, k, ww, wv, fast, lie, pn, T, nx, ny });
  if (B.scarf) { const c = alt ? L_ : B.scarf; b.part(t => t.cap(nk[0] - 5, nk[1] + 2, nk[0] + 5, nk[1] + 2, 2.4, 2.4, 9), c) }
  /* what hangs round the neck in place of a scarf: 円海's beads, 岩鉄's rope with its paper. The near half goes over the arm */
  const collar = near => {
    if (neck === 'beads') for (let i = 0; i < 12; i++) { const an = (i + .5) / 12 * 6.283, d = Math.cos(an); if (near && d > .3) continue; const m = lie ? [nk[0] - 4 + d * 8, -8 + Math.sin(an) * 6] : [nk[0] + 1 + Math.sin(an) * 8, nk[1] + 11 - d * 9 + ww * .3]; b.part(t => t.disc(m[0], m[1], 2.3, 9), i === 5 ? R_ : W_, i === 5 ? 0 : L_, .35) }
    if (neck === 'bib') {          // 六兵衛's bib: tied behind, a rounded point in front, one white coin
      const o = lie ? [nk[0] - 3, -11] : [nk[0] + 1, nk[1] + 1], p = (lie ? [[0, -3], [0, 6], [-7, 6], [-11, 1], [-7, -3]] : [[-5, 0], [6, 0], [8 + ww * .2, 6], [4 + ww * .3, 12], [-3, 8]]).map(([x, y]) => [o[0] + x, o[1] + y]), m = lie ? [o[0] - 5, o[1] + 1] : [o[0] + 3, o[1] + 6];
      if (!near) { if (!lie) b.part(t => { t.cap(o[0] - 6, o[1] + 1, o[0] - 11, o[1] + 4 + ww * .3, 1.6, 1, 9); t.cap(o[0] - 6, o[1] + 1, o[0] - 10, o[1] - 1 + ww * .3, 1.6, 1, 9) }, R_); return }
      b.part(t => t.poly(p, 9), R_); b.disc(m[0], m[1], 2, W_); b.set(Math.round(m[0]), Math.round(m[1]), K);
    }
    if (neck === 'ruff' && near) { if (lie) b.part(t => { for (const y of [-12, -9, -6, -3]) t.disc(nk[0] - 1, y, 2.2, 9) }, W_); else { b.part(t => { for (const v of [-6, -3, 0, 3, 6]) t.disc(nk[0] + v, nk[1] + 2 + (Math.abs(v) < 4 ? 1 : 0), 2.1, 9) }, W_); for (const v of [-4, -1, 2, 5]) b.line(nk[0] + v, nk[1] + 1, nk[0] + v, nk[1] + 4, L_) } }
    if (neck === 'rope') {
      const p = lie ? [[nk[0] - 3, -14], [nk[0] - 5, -8], [nk[0] - 3, -2]] : [[nk[0] - 9, nk[1] + 2], [nk[0] + 1, nk[1] + 7], [nk[0] + 10, nk[1] + 3]], w = ww * .5; if (!near) return;
      if (!lie) for (const [x, y] of [[p[0][0] + 3, p[0][1] + 5], [p[1][0], p[1][1] + 3], [p[2][0] - 2, p[2][1] + 4]]) b.part(t => { t.poly([[x - 2, y], [x + 2, y], [x + 1 + w, y + 5], [x - 3 + w, y + 5]], 9); t.poly([[x - 1 + w, y + 5], [x + 3 + w, y + 5], [x + 2 + w * 2, y + 10], [x - 2 + w * 2, y + 10]], 9) }, W_);
      b.part(t => { t.cap(...p[0], ...p[1], 2.4, 3.6, 9); t.cap(...p[1], ...p[2], 3.6, 2.4, 9) }, L_); for (let i = 0; i < 2; i++) for (const u of [.1, .4, .7]) { const x = p[i][0] + (p[i + 1][0] - p[i][0]) * u, y = p[i][1] + (p[i + 1][1] - p[i][1]) * u; b.line(x - 1, y + 2, x + 2, y - 2, W_); b.line(x + 1, y + 2, x + 4, y - 2, D_) }
    }
  };
  if (neck) collar(false);
  /* head; a raised sword arm goes behind it so the face stays visible */
  const raised = !lie && !q.nh && !B.longneck && h[1] < nk[1] - 8, front = () => { if (B.toad || B.coffer) return; oneArm((B.rock || B.giant || B.sutra) && !lie ? [sh[0] + (B.rock ? 20 : B.sutra ? 18 : 15), sh[1] + 2] : B.hollow && !lie ? [sh[0] + 12, sh[1] + (raised ? 0 : 3)] : B.husk && !lie ? [sh[0] + 8, sh[1] + 1] : B.mirror ? raised ? [nk[0] + 18, nk[1] + 2] : [nk[0] + 13, nk[1] + 21] : B.dome && !raised ? [sh[0] + 13, sh[1] + 14] : [sh[0] + 1, sh[1] + 2], B.longneck ? [sh[0] + 10, sh[1] + 13] : q.nh ? s(q.nh) : q.open ? h : [h[0] - ca, h[1] - sa], 0); sleeve();
    if (q.paper) { const [x, y] = s(q.nh); b.part(t => t.poly([[x - 3, y - 6], [x + 3, y - 7], [x + 4, y + 3], [x - 2, y + 4]], 9), W_); b.line(x - 1, y - 2, x + 3, y - 3, R_); b.disc(x - 2, y + 1, 1.4, B.skin) }
    if (q.palm) { const [x, y] = s(q.nh); b.part(t => { t.disc(x, y, 2.4, 9); for (const [i, j] of [[-1, -5], [2, -5], [4, -3], [4, 1]]) t.line(x, y, x + i, y + j, 9, .5) }, B.skin) }
    if (q.seal) { const [x, y] = s(q.nh); b.part(t => t.line(x, y, x, y - 6, 9, .8), B.skin) } };
  const a = qa * Math.PI / 180, ca = Math.cos(a), sa = -Math.sin(a), len = B.blade || [34, 27, 45, 35, 41][G[0]] || { ikari: 38, gunbai: 26, kasa: 33 }[wp] || 34, bow = B.straight ? 0 : q.a > 90 ? 3 : -3;
  if (raised) front();
  if (B.dome) {          // 海坊主: a wave with eyes
    if (lie) b.part(t => t.poly([[-34, 0], [-22, -9], [0, -14], [20, -9], [32, 0]], 9), top[0], top[1]);
    else { if (B.dome === 4) { const x = hip[0] - 25, y = -13; b.part(t => t.line(x - 3, y, x - 9, y - 27, 9, .8), L_); b.part(t => t.poly([[x - 17, y - 21], [x - 2, y - 25], [x + 1, y - 12 + ww * .5], [x - 3, y - 14], [x - 6, y - 9 + ww * .5], [x - 9, y - 12], [x - 14, y - 8 + ww * .5]], 9), W_, L_, .3); b.line(x - 14, y - 16, x - 2, y - 19, R_); b.part(t => t.poly([[x - 17, y - 9], [x - 11, y - 3], [x + 8, y + 1], [x + 8, y + 13], [x - 6, y + 13], [x - 13, y + 4]], 9), D_); b.line(x - 11, y - 2, x + 6, y + 2, W_); b.line(x - 11, y + 4, x + 4, y + 7, K) }      // what is left of the ship goes down in his wake
      b.part(t => { t.cap(hip[0], -6, nk[0], nk[1] - 2, 21, 15, 9) }, top[0], top[1], .4); for (let i = 0; i < 6; i++) b.part(t => t.disc(hip[0] - 25 + i * 10, -2 + (i + wv) % 2 * 2, 4.2, 9), W_); for (const [i, y] of [[-14, -22], [-4, -15], [7, -20], [-9, -32], [4, -31], [13, -13]]) { b.line(hip[0] + i - 3, y, hip[0] + i - 1, y - 2, W_); b.line(hip[0] + i - 1, y - 2, hip[0] + i + 2, y - 1, W_); b.set(hip[0] + i + 3, y, W_) } if (B.dome === 2) { const x = nk[0] + 4, y = nk[1] - 3; b.part(t => t.disc(x, y, 6.4, 9), W_); b.disc(x + 1.6, y, 3, R_); b.disc(x + 2, y, 1.4, K); b.line(x - 6, y - 7, x + 6, y - 5, K) } else for (const x of [-3, 8]) { b.part(t => t.cap(nk[0] + x - 3, nk[1] - 5, nk[0] + x + 3, nk[1] - 4, 1.6, 1.6, 9), W_); b.disc(nk[0] + x + 1, nk[1] - 4, 1, rank >= 3 ? R_ : K) }
      if (B.dome === 3) {      // 昆布: it grows up out of the sea at his feet and clings to him, broad blades with a rib down the middle. Nothing on the head: there it reads as hair
        for (const [x0, l0, w, c] of [[-15, 27, 2.4, L_], [15, 37, 2.8, D_], [-5, 15, 2.2, L_], [6, 25, 2.6, D_]]) { const l = Math.min(l0, -nk[1] * l0 / 50, -15 - nk[1]), f = j => [hip[0] + x0 + (nk[0] - hip[0]) * j / -nk[1] - x0 * j * .006 + Math.sin(j * .28 + x0 + wv * 1.57) * 1.7, -5 - j]; b.part(t => { for (let j = 0; j <= l; j++) t.disc(...f(j), w * Math.min(1, (l - j) / 7 + .15), 9) }, c); for (let j = 2; j < l - 4; j++) { const p = f(j); b.set(Math.round(p[0]), Math.round(p[1]), c === D_ ? L_ : D_) } }
        for (let i = 0; i < 6; i++) b.part(t => t.disc(hip[0] - 25 + i * 10, -2 + (i + wv) % 2 * 2, 4.2, 9), W_) }
      if (B.dome === 4) { b.part(t => t.poly([[nk[0] - 2, nk[1] + 6], [nk[0] + 15, nk[1] + 5], [nk[0] + 12, nk[1] + 13], [nk[0] + 1, nk[1] + 13]], 9), K); for (let i = 0; i < 4; i++) { b.poly([[nk[0] + i * 4, nk[1] + 6], [nk[0] + i * 4 + 3, nk[1] + 6], [nk[0] + i * 4 + 1, nk[1] + 9]], W_) } } }
    for (let y = 1; y < 12; y++) for (let x = -90; x < 90; x++) b.set(x, y, 0);
  }
  if (B.wear) TRIM(3, B, { b, hip, sh, nk, k, ww, wv, fast, lie, pn, T, nx, ny });
  if (B.neckup && !lie) b.part(t => t.cap(nk[0], nk[1], hd[0], hd[1], 2.8, 2.6, 9), W_);
  if (B.longneck && q.np) b.part(t => { q.np.forEach((p, i) => t.cap(...(q.np[i - 1] || nk), ...p, 2.6, 2.6, 9)) }, W_, L_, .25); else if (B.longneck && !lie) b.part(t => { const m = [(nk[0] + hd[0]) / 2 - (hd[0] > 25 ? 0 : 9), Math.min(nk[1], hd[1]) + (hd[0] > 25 ? -12 : 8)]; let o = nk; for (let i = 1; i <= 12; i++) { const u = i / 12, v = 1 - u, e = [v * v * nk[0] + 2 * u * v * m[0] + u * u * hd[0], v * v * nk[1] + 2 * u * v * m[1] + u * u * (hd[1] + 1)]; t.cap(o[0], o[1], e[0], e[1], 2.6, 2.6, 9); o = e } }, W_);
  if (lie) {
    const r = H.r, w = Math.max(...r.map(z => z.length)), rot = [];
    for (let i = w - 1; i >= 0; i--) { let z = ''; for (let j = r.length - 1; j >= 0; j--) z += r[j][i] || '.'; rot.push(z) }
    b.part(t => t.stamp(rot, nk[0] - (H.drop | 0), -w), 9);
  } else b.part(t => t.stamp(H.r, Math.round(hd[0]) - H.n[0], Math.round(hd[1]) - H.n[1] + 1), 9);
  if (q.pouch) { const r = q.pouch, x = nk[0] + 3 + r * .55, y = nk[1] + 1 + r * .8; b.part(t => t.disc(x, y, r, 9), W_, L_, .3); if (r > 6) for (const i of [-.45, 0, .45]) b.line(x + i * r, y - r * .55, x + i * r * 1.3, y + r * .5, L_) }      // a frog's throat
  if (B.teru) { const [x, y] = lie ? [nk[0], -8] : [nk[0], nk[1] + 1]; b.part(t => lie ? t.cap(x, y - 5, x, y + 5, 1.5, 1.5, 9) : t.cap(x - 5, y, x + 6, y, 1.6, 1.6, 9), R_); if (!lie) { b.part(t => { t.line(x + 4, y + 1, x + 6 + ww * .5, y + 9, 9, .5); t.line(x + 3, y + 1, x + 1 + ww * .5, y + 10, 9, .5) }, R_); b.part(t => { t.disc(x + 1, y, 1.5, 9); t.disc(x + 6, y, 1.5, 9) }, R_) } }
  if (B.umb) {          // 唐傘: the umbrella is the body, one eye and a tongue
    const n = lie ? [[nk[0] + 24, -6], [nk[0] - 12, -20], [nk[0] - 14, -1]] : [[nk[0] - 1, nk[1] - 27], [nk[0] + 19, nk[1] + 13], [nk[0] - 21, nk[1] + 13]];
    b.part(t => { for (let i = 0; i < 6; i++) { const f = u => [n[2][0] + (n[1][0] - n[2][0]) * u, n[2][1] + (n[1][1] - n[2][1]) * u + (lie ? 0 : Math.sin(u * Math.PI) * 3)]; t.poly([n[0], f(i / 6), f((i + 1) / 6)], B.umb === 3 ? D_ : i % 2 ? W_ : R_) } }, R_);
    if (B.umb === 3) for (const [v, c] of [[.5, W_], [.53, W_], [.56, W_], [.59, W_], [.62, W_], [.65, W_]]) for (let i = 0; i <= 24; i++) { const u = i / 24, e = [n[2][0] + (n[1][0] - n[2][0]) * u, n[2][1] + (n[1][1] - n[2][1]) * u + (lie ? 0 : Math.sin(u * Math.PI) * 3)]; b.disc(n[0][0] + (e[0] - n[0][0]) * v, n[0][1] + (e[1] - n[0][1]) * v, .8, c) }      // the ring of a 蛇の目
    if (B.umb === 2 && !lie) for (const P of [[[-15, 7], [-10, -6], [-6, 8], [-9, 15], [-14, 15]], [[12, 2], [8, -8], [15, 8], [17, 15], [11, 15]]]) { b.poly(P.map(([x, y]) => [nk[0] + x, nk[1] + y]), 0); const e = P[0], z = P[2]; b.line(nk[0] + P[1][0], nk[1] + P[1][1], nk[0] + (e[0] + z[0]) / 2 - 1, nk[1] + 14, D_); b.line(nk[0] + e[0], nk[1] + 4, nk[0] + z[0], nk[1] + 5, D_) }      // torn: only the ribs are left there
    if (!lie) { b.part(t => t.line(n[0][0], n[0][1] - 5, n[0][0], n[0][1], 9, 1), D_); b.part(t => t.disc(nk[0] + 4, nk[1] - 3, 6, 9), W_); b.part(t => t.disc(nk[0] + 6, nk[1] - 3, 2.2, 9), rank >= 3 ? R_ : K)} else { b.part(t => t.disc(nk[0] - 3, -9, 4.6, 9), W_); b.line(nk[0] - 6, -9, nk[0], -8, K); b.part(t => { t.cap(nk[0] + 1, -5, nk[0] + 6, -1, 2, 1.8, 9); t.cap(nk[0] + 6, -1, nk[0] + 13, -1, 1.8, 1.4, 9) }, R_); b.part(t => t.line(n[0][0], -6, n[0][0] + 5, -5, 9, 1), D_) }
  }
  if (B.stone && !lie) b.part(t => t.poly([[sh[0] - 5, sh[1] - 2], [sh[0] + 9, sh[1] - 2], [sh[0] + 11, sh[1] + 8], [sh[0] + 4, sh[1] + 13], [sh[0] - 4, sh[1] + 9]], 9), R_);
  if (rank >= 3 && H.eye && !lie) for (const [x, y] of H.eye) { const X = Math.round(hd[0]) - H.n[0] + x, Y = Math.round(hd[1]) - H.n[1] + 1 + y, c = B.skin === R_ ? W_ : R_; const ink = (H.r[y] || '').slice(x, x + 2); for (const i of [0, 1]) if (!H.look || !ink.includes('K') || ink[i] === 'K') b.set(X + i, Y, c) }      // look: a face with eyes of its own (LOOKS); only the dark of the eye takes the light, lids and brows stay as they are drawn
  if (B.asura && !lie) pray(); else if (B.asura) { b.part(t => { t.cap(10, -11, 3, -5, 2.5, 2.3, 9); t.cap(3, -5, -7, -3, 2.3, 1.9, 9); t.disc(-9, -3, 2, 9) }, arm[0]); b.line(-4, -5, -4, -2, B.asura > 1 ? W_ : R_) }
  if (B.camellia) {
    const bloom = (x, y, z) => { for (let i = 0; i < 5; i++) b.part(t => t.disc(x + Math.cos(i * 1.257) * z, y + Math.sin(i * 1.257) * z, z * .8, 9), R_); b.disc(x, y, z * .45, W_) }, petal = (x, y) => b.part(t => t.cap(x, y, x + 3, y + 1, 1.5, .8, 9), R_);
    if (lie) { bloom(nk[0] + 14, -3, 2.8); for (const [x, y] of [[-30, -1], [-14, -17], [4, -16], [-42, -1]]) petal(x, y) }
    else {
      const x = hip[0], fx = x + q.ff * k; b.part(t => t.poly([[fx - 9, -8], [fx - 5, -13], [fx - 1, -8], [fx + 3, -11], [fx + 5, -2], [fx - 8, -2]], 9), R_); for (const [i, j] of [[-4, -17], [0, -20]]) b.disc(fx + i, j, 1.1, R_);
      bloom(nk[0] - 4, nk[1] - 8, 2.8); for (const [px, py] of [[-40, -62], [-54, -34], [24, -58], [30, -28], [-30, -84], [-44, -16]]) petal(px + ww * 2, py + wv * 2) }
  }
  /* sword: hilt, guard, slightly curved blade; then the front arm over the hilt */
  const pt = (u, o = 0) => [h[0] + ca * u - sa * o, h[1] + sa * u + ca * o];
  if (only) b.d.fill(0);
  if (wp === 'club' || wp === 'staff') b.part(t => t.line(...pt(-8), ...pt(0), 9, 1), D_);
  if (put || q.air || q.bare && wp === 'kunai') {} else if (as === 'rapier') {          // レイピア: a needle of a blade behind a cup and a ring
    b.part(t => { t.line(...pt(-6), ...pt(0), 9, .7); t.disc(...pt(-8), 1.4, 9) }, hue === 1 ? W_ : R_); b.part(t => t.line(...pt(3), ...pt(34), 9, .5), mt); if (hue) b.line(...pt(6), ...pt(30), hue === 3 ? D_ : W_); else b.line(...pt(5), ...pt(14), L_);
    b.part(t => { t.poly([pt(1, -5), pt(4, -3.4), pt(5, 0), pt(4, 3.4), pt(1, 5)], 9) }, hue === 3 ? D_ : L_); b.line(...pt(1, 5), ...pt(-3, 5.4), W_); b.line(...pt(-3, 5.4), ...pt(-7, 2), W_);
  } else if (as === 'daikon') {          // 大根: held by its leaves
    const w = u => u < 5 ? 2.6 + u * .3 : u < 20 ? 4.1 : Math.max(.3, 4.1 - (u - 20) * .28); b.part(t => { for (const [u, o] of [[-9, -5], [-11, 0], [-9, 5]]) t.line(...pt(0), ...pt(u, o), 9, .9) }, hue === 2 ? L_ : D_); b.part(t => { for (let u = 1; u <= 34; u += .5) for (let o = -w(u); o <= w(u); o += .5) t.set(...pt(u, o), 9) }, mt); for (const [u, o] of [[7, -2.6], [12, 1], [18, -2], [23, .6]]) b.line(...pt(u, o), ...pt(u, o + 1.8), Hl); b.line(...pt(5, 3), ...pt(19, 3), Hl);
  } else if (as === 'dagger' || as === 'knight') {          // 短剣 and 騎士の剣: straight, two-edged, a cross for a guard
    const big = as === 'knight', L = big ? 45 : 27, w = big ? 2.4 : 2.8, g = big ? 7 : 4.6; b.part(t => t.line(...pt(big ? -10 : -6), ...pt(0), 9, 1), D_); b.part(t => t.disc(...pt(big ? -11 : -8), 1.9, 9), Tr); b.part(t => t.poly(big ? [pt(1, -w), pt(38, -w + .4), pt(L), pt(38, w - .4), pt(1, w)] : [pt(1, -w), pt(9, -w), pt(L), pt(9, w), pt(1, w)], 9), mt); b.line(...pt(4), ...pt(big ? 32 : 18), Hl); if (big) b.line(...pt(4, 1), ...pt(24, 1), Hl);
    b.part(t => { t.line(...pt(1, -g), ...pt(1, g), 9, .8); if (!big) for (const o of [-g, g]) t.line(...pt(1, o), ...pt(3.4, o * 1.1), 9, .5) }, big ? hue === 3 ? D_ : L_ : Tr); if (big) b.disc(...pt(1), 1.2, Tr);
  } else if (as === 'flame') {          // 炎の剣: the edge ripples like a fire
    const m = [R_, R_, D_, L_][hue], c = u => Math.sin(u * .62) * 1.7 * Math.min(1, (36 - u) / 9), w = u => u > 24 ? Math.max(.2, 2.5 - (u - 24) * .21) : 2.5; b.part(t => t.line(...pt(-8), ...pt(0), 9, 1), D_); b.part(t => { for (let u = 1; u <= 35; u += .5) for (let o = -w(u); o <= w(u); o += .5) t.set(...pt(u, c(u) + o), 9) }, m); for (let u = 4; u < 32; u++) b.set(...pt(u, c(u)), hue === 3 ? D_ : W_); b.part(t => { t.line(...pt(-1, -6), ...pt(2, 0), 9, .7); t.line(...pt(2, 0), ...pt(-1, 6), 9, .7) }, L_);
  } else if (as === 'cleaver') {          // 肉切り包丁
    b.part(t => t.line(...pt(-10), ...pt(9), 9, 1.3), D_); for (const u of [-6, 0, 6]) b.set(...pt(u), W_); b.part(t => t.poly([pt(9, -3), pt(41, -3), pt(41, 6), pt(38, 8), pt(11, 8), pt(9, 4)], 9), mt); b.line(...pt(12, 6), ...pt(38, 6), Hl); b.disc(...pt(37, 0), 1.5, K); b.line(...pt(15, 1), ...pt(24, 1), Tr); b.line(...pt(17, 2), ...pt(21, 2), Tr);
  } else if (as === 'trident') {          // 三つ又の矛
    b.part(t => t.line(...pt(-30), ...pt(35), 9, .7), D_); b.part(t => t.line(...pt(31, -1), ...pt(31, 1), 9, 1.4), Tr); b.part(t => { t.line(...pt(35), ...pt(49), 9, .6); t.poly([pt(44, -2), pt(49), pt(44, 2)], 9); for (const o of [-1, 1]) { t.line(...pt(35), ...pt(37, 5.4 * o), 9, .7); t.line(...pt(37, 5.4 * o), ...pt(47, 5.4 * o), 9, .4); t.line(...pt(43, 7.2 * o), ...pt(46, 5.4 * o), 9) } }, mt); b.line(...pt(36), ...pt(43), Hl);
  } else if (as === 'broom') {          // ほうき
    b.part(t => t.line(...pt(-26), ...pt(35), 9, .7), D_); b.part(t => t.poly([pt(33, -1.6), pt(39, -4.6), pt(48, -6.4), pt(46.6, -3), pt(48, 0), pt(46.6, 3), pt(48, 6.4), pt(39, 4.6), pt(33, 1.6)], 9), [L_, R_, D_, W_][hue]); for (const o of [-4, -1.4, 1.4, 4]) b.line(...pt(38, o * .6), ...pt(46, o), hue === 2 ? L_ : hue ? hue === 1 ? W_ : L_ : D_); b.part(t => t.line(...pt(35, -1.6), ...pt(35, 1.6), 9, .7), Tr);
  } else if (as === 'key') {          // 鉄の鍵
    b.part(t => t.line(...pt(-3), ...pt(19.4), 9, .8), mt); b.part(t => t.disc(...pt(-7), 3.8, 9), mt); b.disc(...pt(-7), 1.7, K); b.part(t => { t.line(...pt(11), ...pt(11, 4.6), 9, .8); t.line(...pt(18.6), ...pt(18.6, 6), 9, .9) }, mt); b.line(...pt(5, -1.6), ...pt(5, 1.6), Tr); b.line(...pt(6, -1.6), ...pt(6, 1.6), Tr);
  } else if (as === 'knife') {          // 投げナイフ
    b.part(t => t.line(...pt(-6), ...pt(0), 9, 1.1), Tr); b.part(t => t.poly([pt(1, -2), pt(10, -2), pt(15, .6), pt(12, 2), pt(1, 2)], 9), mt); b.line(...pt(3, 0), ...pt(11, 0), Hl); b.set(...pt(-4), K); b.set(...pt(-2), K);
  } else if (as === 'parasol') {          // 日傘: pale, a frill at the hem and a big bow, the same blade for a tip
    b.part(t => { t.line(...pt(4), ...pt(-8), 9, .7); t.disc(...pt(-9), 1.6, 9) }, D_); b.part(t => t.poly([pt(5, -4.6), pt(12, -3.6), pt(26, -1), pt(26, 1), pt(12, 3.6), pt(5, 4.6)], 9), mt); for (const o of [-1.6, 1.6]) b.line(...pt(8, o * 1.6), ...pt(24, o * .3), Hl); b.part(t => { for (const o of [-4.8, -1.6, 1.6, 4.8]) t.disc(...pt(4.6, o), 1.8, 9) }, hue === 2 ? L_ : W_);
    b.part(t => { const e = pt(15); t.poly([[e[0], e[1]], [e[0] - 4, e[1] - 3], [e[0] - 4, e[1] + 3]], 9); t.poly([[e[0], e[1]], [e[0] + 4, e[1] - 3], [e[0] + 4, e[1] + 3]], 9) }, Tr); b.part(t => t.poly([pt(26, -1), pt(34), pt(26, 1)], 9), W_);
  } else if (as === 'maul') {          // 戦の大槌
    b.part(t => t.line(...pt(-12), ...pt(30), 9, 1), D_); b.part(t => t.poly([pt(28, -8), pt(38, -8), pt(38, 8), pt(28, 8)], 9), mt); b.line(...pt(30, -6), ...pt(30, 6), Hl); for (const o of [-5, 5]) b.part(t => t.line(...pt(28.5, o), ...pt(37.6, o), 9, .6), Tr); b.disc(...pt(33), 1.8, hue === 2 ? L_ : D_);
  } else if (as === 'club') {          // 棍棒: picked up somewhere, and nailed
    const w = u => u > 27 ? 4.6 - (u - 27) * .5 : 1.5 + (u + 8) * .09; b.part(t => { for (let u = -8; u <= 31; u += .5) for (let o = -w(u); o <= w(u); o += .5) t.set(...pt(u, o), 9) }, [L_, R_, D_, W_][hue]); const c = hue === 2 ? L_ : hue === 1 ? W_ : hue ? L_ : D_; b.line(...pt(4, .6), ...pt(12, 1), c); b.line(...pt(15, -1.6), ...pt(22, -2), c); b.line(...pt(25, 1), ...pt(29, 1), c); for (const [u, o] of [[17, 1], [23, 1], [20, -1], [27, -1]]) b.part(t => t.line(...pt(u, o * w(u)), ...pt(u + .6, o * (w(u) + 2.6)), 9), hue === 3 ? L_ : W_); for (const u of [-5, -3, -1]) b.line(...pt(u, -1.6), ...pt(u + 1, 1.6), Tr);
  } else if (as === 'buckler') {          // 丸い盾
    b.part(t => t.line(...pt(-5), ...pt(9), 9, 1.1), D_); b.part(t => t.disc(...pt(17), 10, 9), hue === 3 ? W_ : L_); b.disc(...pt(17), 8.4, [W_, R_, D_, L_][hue]); b.disc(...pt(17), 5.8, hue === 1 ? W_ : R_); b.disc(...pt(17), 4, [W_, R_, D_, L_][hue]); b.part(t => t.disc(...pt(17), 1.8, 9), hue === 3 ? W_ : L_); for (let i = 0; i < 8; i++) { const n = i * Math.PI / 4; b.set(...pt(17 + Math.cos(n) * 9, Math.sin(n) * 9), K) }
  } else if (as === 'flail') {          // 星鉄球: the chain keeps its length, a star of iron on the end
    const loose = !!q.chain, dr = pn === 'cr0', wh = loose && q.a % 90 === 0 && h[1] < nk[1] - 8, a2 = (loose ? wh ? 80 : q.a : qa) * Math.PI / 180, rp = u => [h[0] + Math.cos(a2) * u, h[1] - Math.sin(a2) * u], tip = rp(loose ? 5 : 17);
    const e = loose ? wh ? [h[0] + ca * 19, h[1] - 5 + sa * 5] : pt(q.chain + 13) : [tip[0] + 2 + ww * .5, Math.min(tip[1] + 11, -7)]; if (dr) { e[0] = h[0] + 30; e[1] = -6 } links(tip[0], tip[1], e[0], e[1], dr ? 6 : 0); b.part(t => t.line(...rp(-9), ...tip, 9, 1), D_); b.part(t => t.disc(...rp(-9), 1.6, 9), Tr);
    b.part(t => { for (let i = 0; i < 8; i++) { const n = i * Math.PI / 4; t.line(e[0], e[1], e[0] + Math.cos(n) * 6, e[1] + Math.sin(n) * 6, 9) } t.disc(...e, 4, 9) }, mt); b.disc(e[0] + 1, e[1] + 1, 1.8, Hl); b.set(e[0] - 2, e[1] - 2, W_); if (loose) b.tip = e;
  } else if (as === 'saury') {          // さんま: slim, silver, held by the tail
    const back = [D_, R_, D_, L_][hue], belly = [W_, W_, L_, W_][hue], w = u => u < 20 ? 1 + u * .075 : Math.max(.3, 2.5 - (u - 20) * .32);
    b.part(t => t.poly([pt(1, -.6), pt(-5, -4.5), pt(-3, 0), pt(-5, 4.5), pt(1, .6)], 9), back); b.part(t => { for (let u = 0; u <= 27; u += .5) for (let o = -w(u); o <= w(u); o += .5) t.set(...pt(u, o), o > 0 ? belly : back) }, back); b.line(...pt(4), ...pt(18), hue === 3 ? D_ : L_); b.set(...pt(22, -.6), W_); b.set(...pt(19, 0), K); b.set(...pt(19, 1), K); b.set(...pt(26), R_);
  } else if (as === 'pole') {          // 物干し竿: bamboo, and what was drying on it
    b.part(t => t.line(...pt(-9), ...pt(45), 9, 1), [L_, R_, D_, W_][hue]); for (let u = -3; u < 45; u += 8) b.line(...pt(u, -1.4), ...pt(u, 1.4), hue === 2 ? L_ : D_); b.line(...pt(5, -.7), ...pt(12, -.7), hue === 3 ? L_ : W_); b.line(...pt(22, -.7), ...pt(28, -.7), hue === 3 ? L_ : W_);
    const e = pt(31), z = fast ? -5 : ww, y1 = Math.min(e[1] + 10, -1); if (!lie) { b.part(t => t.poly([[e[0] - 3, e[1]], [e[0] + 3, e[1]], [e[0] + 3 + z, y1], [e[0] - 3 + z, y1]], 9), W_); b.line(e[0] - 2 + z * .7, y1 - 3, e[0] + 2 + z * .7, y1 - 3, R_) }
  } else if (as === 'chili') {          // 大唐辛子
    const c = u => Math.sin(u / 35 * Math.PI) * -bow, w = u => u < 8 ? 2.4 + u * .12 : Math.max(.4, 3.4 - (u - 8) * .115), m = [R_, R_, D_, L_][hue]; b.part(t => { t.line(...pt(-8, 1), ...pt(0), 9, .8) }, L_); b.part(t => { for (let u = 1; u <= 34; u += .7) t.disc(...pt(u, c(u)), w(u), 9) }, m); b.part(t => t.poly([pt(-1, -2.4), pt(4, -3.4), pt(3, 0), pt(4, 3.4), pt(-1, 2.4)], 9), hue === 2 ? L_ : D_); for (let u = 7; u < 24; u++) if (u % 9 < 6) b.set(...pt(u, c(u) - w(u) * .5), W_);
  } else if (as === 'ladle') {          // おたま
    b.part(t => t.line(...pt(-8), ...pt(-2), 9, 1), hue === 1 ? W_ : R_); b.part(t => t.line(...pt(-2), ...pt(13), 9, .5), mt); b.part(t => t.disc(...pt(16, 1), 4, 9), mt); b.disc(...pt(16, .4), 2.4, hue === 2 ? K : D_); b.set(...pt(15, -.6), hue === 2 ? L_ : W_);
  } else if (as === 'pencil') {          // 鉛筆: freshly sharpened
    b.part(t => t.disc(...pt(-7), 1.5, 9), R_); b.part(t => t.line(...pt(-5), ...pt(9), 9, 1.3), mt); b.line(...pt(-4), ...pt(9), hue ? hue === 3 ? D_ : W_ : L_); b.part(t => t.poly([pt(9, -1.6), pt(15), pt(9, 1.6)], 9), hue ? W_ : L_); b.set(...pt(14), K); b.set(...pt(15), K);
  } else if (as === 'brolly') {          // こうもり: a black umbrella from abroad, rolled up, still with a blade for a tip
    b.part(t => { t.line(...pt(4), ...pt(-6), 9, .7); t.line(...pt(-6), ...pt(-9, 2), 9, .7); t.line(...pt(-9, 2), ...pt(-6, 4.6), 9, .7) }, hue === 1 ? W_ : R_); b.part(t => t.poly([pt(3, -2.4), pt(6, -4), pt(26, -1), pt(26, 1), pt(6, 4), pt(3, 2.4)], 9), [D_, R_, D_, L_][hue]); const rb = [L_, W_, R_, D_][hue]; b.line(...pt(6, -1.8), ...pt(25), rb); b.line(...pt(6, 1.6), ...pt(23, .5), rb); b.line(...pt(14, -2.6), ...pt(14, 2.6), W_); b.part(t => t.poly([pt(26, -1), pt(34), pt(26, 1)], 9), W_);
  } else if (as === 'paddle') {          // 大しゃもじ: for a hundred bowls
    const c = hue ? hue === 3 ? D_ : W_ : L_; b.part(t => t.line(...pt(-12), ...pt(24), 9, 1.5), mt); b.part(t => { t.poly([pt(18, -1.6), pt(26, -6.6), pt(34, -6.6), pt(34, 6.6), pt(26, 6.6), pt(18, 1.6)], 9); t.disc(...pt(33), 6.8, 9) }, mt); b.line(...pt(-10), ...pt(14), c); b.line(...pt(25, 4), ...pt(35, 4), c); b.part(t => t.line(...pt(6, -1), ...pt(6, 1), 9, 1.2), hue === 1 ? W_ : R_); for (const [u, o] of [[29, -3], [33, -1], [36, 1], [30, 1]]) { b.set(...pt(u, o), hue === 1 ? W_ : R_); b.set(...pt(u + 1, o), hue === 1 ? W_ : R_) }
  } else if (as === 'corn') {          // もろこし: in its husk
    const w = u => u < 4 ? 3.4 : u > 20 ? Math.max(1, 4 - (u - 20) * .3) : 4, [m, d] = [[W_, L_], [R_, W_], [D_, L_], [L_, D_]][hue]; b.part(t => t.line(...pt(-9), ...pt(-4), 9, .9), L_); b.part(t => { for (let u = -3; u <= 29; u += .5) for (let o = -w(u); o <= w(u); o += .5) t.set(...pt(u, o), (Math.floor((u + 9) / 2) + Math.floor((o + 9) / 2)) % 2 ? m : d) }, m);
    b.part(t => { t.poly([pt(-5, -1), pt(1, -5.4), pt(12, -4.6), pt(4, -1)], 9); t.poly([pt(-5, 1), pt(1, 5.4), pt(12, 4.6), pt(4, 1)], 9) }, hue === 2 ? L_ : D_); for (const o of [-1.5, 0, 1.5]) b.line(...pt(29, o * .4), ...pt(33, o), R_);
  } else if (as === 'fork') {          // フォーク: four tines on the shaft of a spear
    b.part(t => t.line(...pt(-30), ...pt(34), 9, .6), L_); b.part(t => { t.poly([pt(33, -1), pt(36, -5.6), pt(40, -5.6), pt(40, 5.6), pt(36, 5.6), pt(33, 1)], 9); for (const o of [-5, -1.7, 1.7, 5]) t.line(...pt(39, o), ...pt(49, o), 9, .3) }, mt); if (hue) b.line(...pt(37, -4), ...pt(37, 4), hue === 3 ? D_ : W_); else b.line(...pt(37, -4), ...pt(37, 4), L_);
  } else if (as === 'scythe') {          // 死神の大鎌: the blade stands across the shaft and looks ahead
    const gp = (u, o = 0) => { const p = pt(u, lie ? -o : o); return [p[0], Math.min(p[1], -1)] }; b.part(t => t.line(...pt(-26), ...pt(44), 9, .7), D_); b.part(t => t.poly([gp(39, -3), gp(45, -3), gp(48, 4), gp(47, 12), gp(43, 19), gp(36, 25), gp(40, 16), gp(41, 9), gp(39, 3)], 9), mt); const c = hue ? hue === 3 ? D_ : W_ : L_; b.line(...gp(41, 3), ...gp(42, 9), c); b.line(...gp(42, 9), ...gp(41, 16), c); b.line(...gp(41, 16), ...gp(38, 22), c); b.part(t => t.disc(...gp(42), 1.8, 9), hue === 1 ? W_ : R_);
  } else if (as === 'tuna') {          // 冷凍まぐろ: held by the tail, stiff as a plank
    const back = [D_, R_, D_, L_][hue], belly = [W_, W_, L_, W_][hue], w = u => u < 5 ? 1.4 + u * .16 : u < 24 ? 2.2 + (u - 5) * .19 : Math.max(.6, 5.8 - ((u - 24) / 17) ** 2 * 5.2);
    b.part(t => t.poly([pt(1, -1), pt(-5, -7), pt(-3, 0), pt(-5, 7), pt(1, 1)], 9), back); b.part(t => { for (let u = 0; u <= 41; u += .5) for (let o = -w(u); o <= w(u); o += .5) t.set(...pt(u, o), o > w(u) * .15 ? belly : back) }, back);
    b.part(t => { t.poly([pt(22, -5), pt(17, -9), pt(18, -4.6)], 9); t.poly([pt(20, 4.6), pt(14, 8.4), pt(16, 4)], 9) }, back); for (const u of [8, 11, 14]) { b.set(...pt(u, -w(u) - 1), R_); b.set(...pt(u, w(u) + 1), R_) } b.line(...pt(31, -3), ...pt(30, 2.6), K); b.disc(...pt(35, -1), 1, W_); b.set(...pt(35, -1), K); b.line(...pt(10, -1), ...pt(26, -2.4), L_);
  } else if (as === 'pan') {          // フライパン: with breakfast still in it
    b.part(t => t.line(...pt(-8), ...pt(10), 9, 1), hue === 1 ? W_ : R_); b.part(t => t.disc(...pt(18.5), 9, 9), [L_, R_, D_, W_][hue]); b.disc(...pt(18.5), 7.4, [D_, D_, K, L_][hue]); b.disc(...pt(17.5, -.6), 3.6, W_); b.disc(...pt(20.6, 2), 2.4, W_); b.disc(...pt(18, 0), 2, R_);
  } else if (as === 'rod') {          // 釣り竿: the line does what the chain did
    const loose = !!q.chain, dr = pn === 'cr0', wh = loose && q.a % 90 === 0 && h[1] < nk[1] - 8, a2 = (loose ? wh ? 70 : 38 : qa) * Math.PI / 180, rp = u => [h[0] + Math.cos(a2) * u, h[1] - Math.sin(a2) * u - (u > 12 ? (u - 12) ** 2 * (loose ? -.012 : .006) : 0)], tl = loose ? 27 : 34, tip = rp(tl);
    b.part(t => t.line(...rp(-8), ...rp(4), 9, .9), hue === 1 ? W_ : R_); b.part(t => { for (let u = 4; u < tl; u += 1) t.line(...rp(u), ...rp(u + 1), 9, u < 14 ? .5 : 0) }, [L_, R_, D_, W_][hue]); b.part(t => t.disc(rp(2)[0], rp(2)[1] + 2, 1.6, 9), W_);
    const e = loose ? wh ? [h[0] + ca * 19, h[1] - 5 + sa * 5] : pt(q.chain + 15) : [tip[0] + ww * .6, tip[1] + 11]; if (dr) { e[0] = h[0] + 30; e[1] = -5 }
    const n = Math.ceil(Math.hypot(e[0] - tip[0], e[1] - tip[1])) || 1; for (let i = 0; i <= n; i++) b.set(tip[0] + (e[0] - tip[0]) * i / n, tip[1] + (e[1] - tip[1]) * i / n + (dr ? Math.sin(i / n * Math.PI) * 6 : 0), W_);
    b.part(t => { t.line(e[0], e[1], e[0], e[1] + 4, 9); t.line(e[0], e[1] + 4, e[0] + 3, e[1] + 4, 9); t.line(e[0] + 3, e[1] + 4, e[0] + 3, e[1] + 2, 9) }, mt); b.part(t => t.disc(e[0], e[1] - 1, 1.4, 9), R_); if (loose) b.tip = e;
  } else if (wp === 'gunbai') {          // 軍配: an iron war fan shaped like a gourd
    b.part(t => t.line(...pt(-7), ...pt(6), 9, 1.1), R_); const f = [D_, D_, L_, D_][hue]; b.part(t => { t.disc(...pt(11), 6.4, 9); t.disc(...pt(20), 7.6, 9) }, mt); b.disc(...pt(11), 4.6, f); b.disc(...pt(20), 5.8, f); b.disc(...pt(19.5), 3, hue === 1 ? W_ : R_); b.line(...pt(5), ...pt(27), hue === 2 ? W_ : L_);
  } else if (wp === 'bone') { b.tip = [h[0] + 7, h[1]];          // the arm is the weapon (see oneArm)
  } else if (wp === 'jabara') {          // 蛇腹剣: joints of steel on a wire (see MOVES.jabara)
    const n = 10, J = [], far = (((own ? GEAR[0].items[G[0]].p : foeOf(id).P).reach || 60) + 4) / k;
    if (q.j) {
      const c = [pt(3), ...q.j(far).map(s)], R = [];
      for (let i = 0; i < c.length - 1; i++) { const p0 = c[i - 1] || c[i], p1 = c[i], p2 = c[i + 1], p3 = c[i + 2] || p2; for (let m = 0; m < 16; m++) { const u = m / 16; R.push([0, 1].map(v => .5 * (2 * p1[v] + (p2[v] - p0[v]) * u + (2 * p0[v] - 5 * p1[v] + 4 * p2[v] - p3[v]) * u * u + (3 * p1[v] - p0[v] - 3 * p2[v] + p3[v]) * u * u * u))) } }
      R.push(c[c.length - 1]); const D = [0]; for (let i = 1; i < R.length; i++) D.push(D[i - 1] + Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1]));
      for (let i = 0, m = 0; i <= n; i++) { const w = D[D.length - 1] * i / n; while (m < R.length - 1 && D[m] < w - 1e-6) m++; J.push(R[m]) }
    } else for (let i = 0; i <= n; i++) J.push(pt(3 + i / n * 40, Math.sin(i / n * Math.PI) * bow * .8));
    b.part(t => t.line(...pt(-8), ...pt(0), 9, 1), D_); b.part(t => t.line(...pt(1, -3), ...pt(1, 3), 9, .7), R_);
    if (as === 'thorn') {          // 茨の鞭: a bramble with its rose still on
      const m = [L_, R_, D_, W_][hue]; b.part(t => { for (let i = 0; i < n; i++) { const [x0, y0] = J[i], [x1, y1] = J[i + 1], l = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / l, uy = (y1 - y0) / l, d = i % 2 ? 1 : -1, r = i < 4 ? 1.3 : i < 8 ? .9 : .4; t.line(x0, y0, x1, y1, 9, r); if (i > 0 && i < n - 1) t.poly([[x0 - ux * 1.4, y0 - uy * 1.4], [x0 + ux * 1.4, y0 + uy * 1.4], [x0 - uy * 4 * d, y0 + ux * 4 * d]], 9) } }, m); for (let i = 1; i < n - 1; i += 2) b.line(...J[i], ...J[i + 1], hue === 2 ? L_ : hue === 1 ? W_ : D_);
      b.part(t => t.disc(...pt(2), 3.6, 9), Tr); b.set(...pt(2), hue === 1 ? R_ : K); b.set(...pt(3, 1), hue === 1 ? R_ : K); b.set(...pt(1, -1.4), hue === 1 ? L_ : W_);
    } else if (as === 'dango') {          // 串団子: five on a string that is far too long
      for (let i = 0; i < n; i++) b.line(...J[i], ...J[i + 1], i % 2 ? W_ : L_); for (let i = 2; i <= n; i += 2) { const e = i < n ? J[i] : [J[n - 1][0] * .7 + J[n][0] * .3, J[n - 1][1] * .7 + J[n][1] * .3], c = [[R_, W_, L_], [R_, W_, R_], [D_, R_, D_], [L_, W_, D_]][hue][(i / 2 - 1) % 3]; b.part(t => t.disc(...e, 3.3, 9), c); b.set(e[0] - 1, e[1] - 2, c === W_ ? L_ : W_) }
    } else for (let i = 0; i < n; i++) {
      const [x0, y0] = J[i], [x1, y1] = J[i + 1], l = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / l, uy = (y1 - y0) / l, z = i === n - 1 ? l : Math.min(l - 1, q.j ? 8 : 4), w = 3.4 - i * .16;
      if (q.j) b.line(x0, y0, x1, y1, R_); b.part(t => t.poly([[x0 - uy * w, y0 + ux * w], [x0 + uy * w, y0 - ux * w], [x0 + ux * z + uy * .6, y0 + uy * z - ux * .6], [x0 + ux * z - uy * .6, y0 + uy * z + ux * .6]], 9), (i % 2 ? [L_, W_, R_, D_] : [W_, R_, D_, L_])[hue]) }
    b.tip = J[n];
  } else if (wp === 'bite') {          // 千両 bites (see coffer)
  } else if (wp === 'tenbin') {          // 天秤棒: a springy pole, a red cord at each end
    const v = u => Math.sin((u + 30) / 60 * Math.PI) * -2.4; b.part(t => { for (let u = -30; u < 30; u += 1.5) t.line(...pt(u, v(u)), ...pt(u + 1.5, v(u + 1.5)), 9, 1.3) }, L_); for (const u of [-27, 27]) { b.part(t => t.line(...pt(u, v(u) - 2), ...pt(u, v(u) + 2), 9, 1.4), R_); const e = pt(u); b.part(t => t.line(e[0], e[1] + 1, e[0] - 1 + ww * .7, e[1] + 6, 9, .5), R_) }
  } else if (wp === 'soroban') {          // 算盤: a frame as long as a sword, full of beads
    b.part(t => t.line(...pt(-7), ...pt(2), 9, 1), R_); b.part(t => t.poly([pt(2, -4), pt(38, -4), pt(38, 4), pt(2, 4)], 9), D_); for (const o of [-4, -1.4, 4]) b.line(...pt(2, o), ...pt(38, o), L_); b.line(...pt(38, -4), ...pt(38, 4), L_); for (let u = 5; u < 37; u += 3) { b.set(...pt(u, -2.7), R_); b.set(...pt(u + 1, -2.7), R_); for (const o of (u * 7 % 5 > 2 ? [.4, 2.6] : [1.2, 2.6])) { b.set(...pt(u, o), W_); b.set(...pt(u + 1, o), W_) } }
  } else if (wp === 'kyuri') {          // キュウリ: bumps, stripes, and the flower still on it
    const c = u => Math.sin(u / 31 * Math.PI) * Math.sign(-bow) * 1.4, z = u => u < 1 ? 2.6 : u > 25 ? 3.4 - (u - 25) * .3 : 3.7; b.part(t => t.line(...pt(-9), ...pt(-5), 9, .8), L_); b.part(t => { for (let u = -5; u <= 28; u += 1) t.disc(...pt(u, c(u)), z(u), 9) }, [D_, R_, D_, L_][hue]); const st = [L_, W_, K, D_][hue], bp = hue === 2 ? R_ : hue === 3 ? K : W_;
    for (let u = 2; u < 28; u++) { if (u % 10 < 7) b.set(...pt(u, c(u) - 1.6), st); if ((u + 5) % 10 < 7) b.set(...pt(u, c(u) + 1.4), st) } for (let u = 3; u < 28; u += 6) { b.set(...pt(u, c(u) - 3), bp); b.set(...pt(u + 3, c(u)), bp); b.set(...pt(u + 1, c(u) + 3), bp) }
    b.part(t => { for (const o of [-2, 0, 2]) t.disc(...pt(o ? 30 : 32, o), 1.4, 9) }, W_); b.disc(...pt(30), .9, R_);
  } else if (wp === 'kasa') {          // 仕込み傘: a folded umbrella with a blade for a tip
    b.part(t => t.line(...pt(-9), ...pt(2), 9, .9), D_); b.part(t => t.poly([pt(1, -3.4), pt(3, -4), pt(24, -1), pt(24, 1), pt(3, 4), pt(1, 3.4)], 9), [R_, W_, D_, L_][hue]); const rb = [W_, R_, L_, D_][hue]; b.line(...pt(2, -1.6), ...pt(23), rb); b.line(...pt(2, 2), ...pt(22, .6), rb); b.part(t => t.poly([pt(24, -1), pt(34), pt(24, 1)], 9), hue === 1 ? R_ : W_);
  } else if (wp === 'beam') {          // 閂: the bar of a castle gate
    b.part(t => t.poly([pt(-9, -2.6), pt(len + 3, -4.4), pt(len + 3, 4.4), pt(-9, 2.6)], 9), L_, 0); for (const u of [8, 22, 36]) b.part(t => t.line(...pt(u, -4), ...pt(u, 4), 9, 1.2), D_); b.line(...pt(11, 0), ...pt(20, 0), D_); b.line(...pt(25, 1), ...pt(34, 1), D_); b.part(t => t.line(...pt(len + 2, -4), ...pt(len + 2, 4), 9, 1.3), R_);
  } else if (wp === 'yari') {          // 槍: a long level shaft, blade only at the far end
    b.part(t => t.line(...pt(-30), ...pt(33), 9, .6), L_);
    b.part(t => t.poly([pt(33, -2), pt(37, -3), pt(49), pt(37, 3), pt(33, 2)], 9), mt); b.line(...pt(36), ...pt(46), hue ? hue === 3 ? D_ : W_ : L_); for (let u = 20; u < 27; u += 2) { b.set(...pt(u, -.6), K); b.set(...pt(u + 1, .6), K) } b.part(t => t.line(...pt(-32), ...pt(-32 + 3), 9, .9), hue === 2 ? D_ : W_); b.set(...pt(-14), D_); b.set(...pt(4), D_); b.part(t => t.disc(...pt(32), 1.6, 9), hue === 1 ? W_ : R_);
  } else if (wp === 'nagi') {
    b.part(t => t.line(...pt(-26), ...pt(28), 9, .6), L_);
    b.part(t => t.poly([pt(28, -2), pt(37, -3), pt(48, -9), pt(44, 0), pt(37, 3), pt(28, 2)], 9), mt); if (hue) { b.line(...pt(31, 1.6), ...pt(37, 2), hue === 3 ? D_ : W_); b.line(...pt(37, 2), ...pt(44, -1), hue === 3 ? D_ : W_) } else { b.line(...pt(31, -.6), ...pt(37, -1), L_); b.line(...pt(37, -1), ...pt(43, -4), L_) } for (let u = 16; u < 23; u += 2) { b.set(...pt(u, -.6), K); b.set(...pt(u + 1, .6), K) } b.part(t => t.line(...pt(-28), ...pt(-28 + 3), 9, .9), hue === 2 ? D_ : W_); b.set(...pt(-14), D_); b.set(...pt(4), D_); b.part(t => t.disc(...pt(27), 1.6, 9), hue === 1 ? W_ : R_);
  } else if (wp === 'jitte') {
    b.part(t => t.line(...pt(-7), ...pt(0), 9, 1), hue === 1 ? W_ : R_); b.part(t => { t.line(...pt(0), ...pt(20), 9, .8); t.line(...pt(2), ...pt(3, 5), 9); t.line(...pt(3, 5), ...pt(9, 5), 9) }, mt); for (let u = -6; u < 0; u += 2) b.set(...pt(u), hue === 1 ? R_ : K); if (!hue) b.line(...pt(4, .8), ...pt(18, .8), L_); if (hue === 2) b.line(...pt(3, -.8), ...pt(19, -.8), L_); if (!((own || me) && CHARM(G))) b.part(t => t.cap(...pt(-8), pt(-8)[0] - 3, pt(-8)[1] + 6, 1, 1.4, 9), R_);
  } else if (wp === 'sai') fork(h, q.a);
  else if (wp === 'fan') fan(h, q.a);
  else if (wp === 'ikari') {          // 錨: a ship's anchor swung by its shaft
    b.part(t => { t.line(...pt(-12), ...pt(len), 9, 1.2); t.line(...pt(2, -5), ...pt(2, 5), 9, .8) }, hue === 3 ? D_ : L_); b.part(t => { for (const o of [-1, 1]) { t.cap(...pt(len), ...pt(len - 6, 10 * o), 2.4, 2, 9); t.cap(...pt(len - 6, 10 * o), ...pt(len - 14, 13 * o), 2, .8, 9) } }, mt); b.part(t => t.disc(...pt(-14), 2.6, 9), hue === 3 ? D_ : L_); b.set(...pt(-14), K); for (let u = -9; u < 2; u += 3) b.line(...pt(u, -1), ...pt(u + 2, 1), R_); if (!hue) b.line(...pt(6, -.6), ...pt(len - 3, -.6), W_); if (hue === 2 || hue === 1) for (const o of [-1, 1]) b.line(...pt(len + 1, o), ...pt(len - 5, 11 * o), W_);
  }
  else if (wp === 'kunai') {
    b.part(t => { t.line(...pt(-5), ...pt(2), 9); t.disc(...pt(-7), 1.4, 9) }, L_); b.part(t => t.poly([pt(2, -1), pt(5, -3), pt(15), pt(5, 3), pt(2, 1)], 9), mt); b.line(...pt(4), ...pt(12), hue ? hue === 3 ? D_ : W_ : L_); b.set(...pt(-7), K); b.set(...pt(-3), D_); b.set(...pt(-1), D_);
  } else if (wp === 'kusari') {
    if (q.chain) { const dr = pn === 'cr0', wh = q.a % 90 === 0 && h[1] < nk[1] - 8, e = wh ? [h[0] + ca * 19, h[1] - 5 + sa * 5] : pt(q.chain); if (dr) { e[0] = h[0] + 30; e[1] = -5 } links(h[0], h[1], e[0], e[1], dr ? 6 : 0); sickle(e, dr ? 10 : wh ? (ca < -.5 ? 160 : 20) : q.a); b.tip = e }
    else { if (!lie) links(...pt(-7), ...grip, 9); sickle(h, q.a) }
  } else if (B.staff && wp === 'staff') {   // 錫杖: ringed staff
    b.part(t => t.line(...pt(-26), ...pt(len), 9, 1), L_); b.part(t => t.line(...pt(-27), ...pt(-24), 9, 1.2), D_); for (const u of [-14, 8, 20]) { b.line(...pt(u, -1), ...pt(u, 1), D_); b.set(...pt(u + 2, -.6), W_) } b.part(t => { t.disc(...pt(len + 5), 6, 9) }, W_); for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (i * i + j * j < 10) { const e = pt(len + 5); b.set(e[0] + i, e[1] + j, K) } b.part(t => t.disc(...pt(len + 1), 1.6, 9), R_); for (const v of [-5, 5]) { const e = pt(len, v), x = e[0] - (fast ? 2 : ww * .5), y = e[1] + 3; b.part(t => { for (let i = 0; i < 12; i++) t.set(x + Math.cos(i * .524) * 2, y + Math.sin(i * .524) * 2.4, 9) }, L_) }
  } else if (wp === 'club') {          // 金棒: thick iron, wider at the end, studded
    b.part(t => t.cap(...pt(3), ...pt(len), 2, 5.2, 9), D_); b.part(t => t.disc(...pt(-10), 2, 9), L_); b.set(...pt(-10), K); for (let u = -7; u < 0; u += 2) b.set(...pt(u), L_); b.part(t => t.line(...pt(9, -2.6), ...pt(9, 2.6), 9, .7), L_);
    for (let u = 13; u <= len + 1; u += 6) for (const o of [-3, 0, 3]) { const e = pt(u + (o ? 0 : 3), o * (.55 + u / len * .5)); b.set(e[0], e[1], W_); b.set(e[0] + 1, e[1], L_) }
  } else blade(h, qa, B.longneck ? 24 : wp === 'nito' ? 29 * k : own ? [34, 27, 45, 35, 41][G[0]] || 34 : len, B.wide || (G[0] === 4 ? 4 : 2), G[0] === 3 ? R_ : W_, bow);
  if (wp === 'club' || wp === 'staff') b.part(t => t.line(...pt(1, -2.4), ...pt(1, 2.4), 9, .6), L_);
  if (held && !lie && !put && !only && !B.toad && !B.coffer && !B.umb && !B.rock && !B.giant && !pair && !solo && !q.fh && !q.nh && !q.h2 && !q.open && !q.air) fist(...grip, q.a);
  const alone = only && b.d.slice();
  if (!lie && !raised) { front(); if (B.trim || B.wear) TRIM(2, B, { b, hip, sh, nk, k, ww, wv, fast, lie, pn, T, nx, ny }) } else if (raised && !put && !B.toad && !B.coffer) fist(h[0] - ca, h[1] - sa, q.a);
  /* the cloth where the blade went through it: a slit from the front of the shoulder to the back of the hip, opening on what is worn beneath. Never on bare skin */
  if (SLIT && plain && !cos && !(B.shell || B.tiger || B.ribs || B.fat || B.stone || B.rock || B.dome || B.mirror || B.giant || B.asura || B.hollow || B.husk || B.umb || B.round || B.belly || B.doll || B.noh || B.sutra || B.moon || B.own || B.lamp || B.crate)) {
    const p = (u, o) => { const m = T(u); return [m[0] + nx * o * k, m[1] + ny * o * k] }, a = p(.92, 4), z = p(.36, -4.2), l = Math.hypot(z[0] - a[0], z[1] - a[1]), ux = (z[0] - a[0]) / l, uy = (z[1] - a[1]) / l, light = top[0] === W_ || top[0] === L_, w0 = [0, .1, .5, 1][SLIT] * k;
    const cut = (x, y, c) => { const i = Math.round(y + b.oy) * b.w + Math.round(x + b.ox); if (b.d[i]) b.d[i] = c };      // only where there is cloth: his outline stays as it was
    for (const lip of [1, 0]) for (let i = 0; i <= l * 2; i++) { const v = i / l / 2, w = Math.sin(v * Math.PI) ** 1.3 * w0 + (lip ? .3 + .5 * Math.sin(v * Math.PI) : -.25); if (w < 0) continue; const x = a[0] + ux * i / 2, y = a[1] + uy * i / 2; for (let o = -w; o <= w; o += .5) cut(x - uy * o, y + ux * o, lip ? K : light ? SLIT > 2 ? D_ : K : SLIT > 2 ? W_ : L_) }
    if (SLIT > 1) { const m = [a[0] + ux * l * .55, a[1] + uy * l * .55]; for (let j = 0; j < SLIT; j++) cut(m[0] - uy * (w0 + 1.4) + j * .4, m[1] + ux * (w0 + 1.4) + j, K) }      // the lower edge hangs a little
  }
  if (rc === 10 && !lie) { const c = outer[0] === W_ ? R_ : W_; for (const [u, o] of [[.3, -2], [.6, 1], [.85, -3]]) { const m = T(u); b.set(m[0] + o, m[1], c); b.set(m[0] + o + 1, m[1], c); b.set(m[0] + o, m[1] + 1, c) }      // 桜吹雪: petals leave the sleeve with the swing and come down behind it
    const p = /^(act|xa|ct|thr)/.test(pn) ? 0 : pn === 'rec0' ? 1 : pn === 'rec1' ? 2 : -1; if (p >= 0) for (let i = 0; i < 16; i++) { const x = Math.round(h[0] - 6 - i * 3.1 - p * 3 + (i * 7 + wv * 2) % 5), y = Math.round(Math.min(-3, h[1] - 16 + (i * 13) % 31 + p * 6 + wv)), v = i % 3 ? W_ : R_; b.set(x, y, v); b.set(x + 1, y, v); b.set(x, y + 1, v); if (i % 2) { b.set(x + 1, y - 1, v); b.set(x + 2, y, v) } } }
  if (B.straw) { const f = (x, y, a, n = 4) => { for (let i = 0; i < n; i++) { const z = a + (i - (n - 1) / 2) * .42; b.part(t => t.line(x, y, x + Math.cos(z) * 5, y + Math.sin(z) * 5, 9), W_) } }; if (lie) f(hip[0] - 22, -5, 3.14); else { const h = hand(); f(h[0] - ca * 5 - 1, h[1] - sa * 5, Math.atan2(h[1] - sh[1], h[0] - sh[0]) + 2.6, 3); f(q.ff, -5 + (q.ffy || 0), 1.6, 3); f(q.bf, -5 + (q.bfy || 0), 1.6, 3); f(nk[0] + 3, nk[1] + 4, 1.1, 3) } }
  if (neck) collar(true);
  if (B.noh > 1 && !lie) orbit(true);
  if (B.umb && !lie) { const m = [nk[0] + 5, nk[1] + 6], z = [h[0] - ca * 4, h[1] - sa * 4], c = [Math.max(m[0], z[0]) + 3, Math.max(m[1], z[1]) + 7], at = u => [(1 - u) ** 2 * m[0] + 2 * u * (1 - u) * c[0] + u * u * z[0], (1 - u) ** 2 * m[1] + 2 * u * (1 - u) * c[1] + u * u * z[1]];
    b.part(t => { for (let i = 0; i < 12; i++) t.cap(...at(i / 12), ...at((i + 1) / 12), 2.5 - i * .06, 2.5 - (i + 1) * .06, 9) }, R_); for (let i = 1; i < 10; i++) b.set(...at(i / 12), K);
    for (const u of [-3, 0, 3]) b.part(t => t.line(z[0] + ca * u + sa * 2.4, z[1] + sa * u - ca * 2.4, z[0] + ca * (u + 1.5) - sa * 2.4, z[1] + sa * (u + 1.5) + ca * 2.4, 9, 1), R_) }
  const ch = (own || me) && !q.bare ? CHARM(G) : 0;
  if (ch) { const e = pt(TIE[wp] === undefined ? -HL - 1 : TIE[wp]); if (lie) trinket(b, ch, e[0], Math.min(e[1], -9) , 4, 0, 0); else trinket(b, ch, e[0], Math.min(e[1], -16), fast ? -5 : ww, wv, fast) }
  if (!b.tip) b.tip = pt({ tenbin: 29, soroban: 37, yari: 46, nagi: 45, jitte: 19, sai: 16, kunai: 13, fan: 16, gunbai: 24, kasa: 32, kyuri: 29, beam: len, ikari: len, nito: 27 * k, club: len, staff: len + 5 }[wp] || (own ? [34, 27, 45, 35, 41][G[0]] || 34 : B.longneck ? 24 : len) - 2);      // where the blade flashes
  if (alone) b.d.set(alone); return b;
}
const spr = new Map();
let AGAINST = 0;      // the ronin stands before a red sun: his own red scarf is drawn so that it stands out from it
let ONESHADE = false;      // 影が化ける is under way: the wolf of 影違い steps aside for it
let SLIT = 0;      // how far the cloth of the one being drawn has opened where he was cut: 1 just now, 3 wide
let BLOOD = 0;      // 返り血染め: how many rounds the one being drawn has won in this duel
/* gear worn by this player; used wherever the ronin is drawn without a list of its own */
const PLAIN = [0, 0, 0, 0, 0, 0, 0];
let MYGEAR = PLAIN;
/* 影違い: the clothes are ordinary, the shadow is a wolf's. Every other dot only, behind the man, so it never hides how he stands */
function wolf(b, pn, wv) {
  if (/^(down|kneel|hit)/.test(pn)) return; const bite = /^(act|xa|ct|thr)/.test(pn) ? 4 : 0, o = [0, 0, 1, 1][wv], s = new Pix(b.w, b.h, b.ox, b.oy);
  s.poly([[-31, 0], [-27, -14], [-28, -29], [-23, -38], [-33, -40 + bite], [-38, -42 + bite], [-27, -45], [-38, -48 - o], [-37, -52 - o], [-27, -56 - o], [-24, -65 - o], [-19, -58 - o], [-14, -65 - o], [-11, -54], [-5, -44], [1, -28], [8, 0]], 9);
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) { const i = y * b.w + x; if (!s.d[i] || b.d[i]) continue; if (!s.d[i - 1] || !s.d[i + 1] || !s.d[i - b.w] || !s.d[i + b.w] && y < b.oy) b.d[i] = D_; else if (x + y & 1) b.d[i] = K }
  for (const [x, y] of [[-28, -52 - o], [-27, -52 - o], [-27, -51 - o]]) b.set(x, y, R_); for (const x of [-35, -32]) b.set(x, -46 - o, W_);
}
/* returns {c: canvas, ox, oy}; mode 0 normal, 1 all black, 2 all red, 3 all white */
function sprite(id, pn, wv, dir, rank, alt, mode = 0, G) {
  G = G || (id === 'ronin' ? MYGEAR : null);
  const key = id + pn + wv + dir + (rank >= 3 ? 'r' : '') + (alt ? 'a' : '') + mode + (SLIT ? 'c' + SLIT : '') + (G ? G.join() + '+' + CHARM(G) + HUE(G) + SHAPE(G) : '') + (id === 'ronin' ? (AGAINST ? 's' : '') + (ONESHADE ? 'o' : '') + '/' + SEW(G).join() + (SEW(G)[1] === 11 || G[3] === 21 ? 'b' + BLOOD : '') : ''); let s = spr.get(key); if (s) return s;
  const b = drawFighter(id, pn, wv, rank, alt, G); if (id === 'ronin' && !mode && SEW(G)[1] === 9 && !ONESHADE) wolf(b, pn, wv); const c = b.canvas(mode ? Array(10).fill([0, K, R_, W_][mode]) : null);
  if (dir < 0) { const m = mk(c.width, c.height), g = m.getContext('2d'); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); s = { c: m, ox: c.width - OX - 1, oy: OY } } else s = { c, ox: OX, oy: OY };
  /* whoever floats does so in every picture; they come down only to die */
  const up = BODY_OF[id].hover; if (up && !/^(down|kneel)/.test(pn)) { const h = up + [0, 1, 2, 1][wv]; s.oy += h; b.tip = [b.tip[0], b.tip[1] - h] }
  s.tip = [Math.round(b.tip[0]) * (dir < 0 ? -1 : 1), Math.round(b.tip[1])];
  if (spr.size > 900) spr.clear();
  spr.set(key, s); return s;
}
/* how far a drawing reaches from the point it stands on: [left, right, top, bottom]. Kept with the drawing */
function boxOf(s) {
  if (s.box) return s.box; const { width: w, height: h } = s.c, d = s.c.getContext('2d').getImageData(0, 0, w, h).data; let l = w, r = 0, t = h, b = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3]) { if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y }
  return s.box = [l - s.ox, r - s.ox, t - s.oy, b - s.oy];
}
/* which drawing belongs to which moment */
function poseOf(f, t, phase) {
  const r = f.fr;
  switch (f.st) {
    case 'guard': return 'guard0';
    case 'idle': return f.mv ? 'walk' + (Math.floor(t / 7) * (f.mv > 0 ? 1 : 3)) % 4 : 'idle' + Math.floor(t / 26) % 2;
    case 'wind': if (f.P.way === 4) { const u = r / Math.max(1, f.w); return 'wind' + (u < .18 ? 0 : u < .38 ? 1 : u < .62 ? 2 : 3) } if (f.P.pull) return 'cw' + Math.floor(t / 3) % 4; if (f.P.twin && !f.cb && f.w < f.P.W - 2) return 'xw0'; { const u = r / Math.max(1, f.w); return u < .22 ? 'wind0' : u < .5 ? 'wind1' : 'wind2' }
    case 'act': if (f.tw) return 'thr0'; if (f.P.way === 4) return 'act' + (r < 2 ? 0 : r < 5 ? 1 : 2); if (f.P.pull) return 'ct' + Math.min(2, Math.floor(r / 3)); if (f.P.twin && !f.cb) return 'xa0'; return r < 2 ? 'act0' : 'act1';
    case 'rec': if (f.P.way === 4) return r < f.P.rec * .3 ? 'rec0' : r < f.P.rec * .6 ? 'rec2' : 'rec1'; return r < f.P.rec * .6 ? 'rec0' : 'rec1';
    case 'def': return r < 4 ? 'def0' : r < 12 ? 'def1' : 'def2';
    case 'stag': return r < 12 ? 'stag0' : 'stag1';
    case 'brk': return r < 16 ? 'brk0' : 'brk1';
    case 'dead': return phase < 46 ? 'hit0' : phase < 74 ? 'kneel0' : 'down0';
    default: return f.st + '0';
  }
}
