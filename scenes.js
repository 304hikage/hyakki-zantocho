'use strict';
/* Backgrounds (drawn once, dithered) with a few moving bits on top, and the dot text. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const TONE = [K, D_, L_, W_];
const dith = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + .5) / 16;
/* fn gives brightness 0..1, dithered between the four tones */
function shade(g, x0, y0, x1, y1, fn) {
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const v = Math.max(0, Math.min(2.999, fn(x, y) * 3)), i = Math.floor(v); g.fillStyle = PAL[TONE[v - i > dith(x, y) ? i + 1 : i]]; g.fillRect(x, y, 1, 1) }
  if (shade.moon) { const m = shade.moon; shade.moon = null; redMoon(g, ...m) }
}
/* the red moon of the sixth volume. In most places it is painted right after the sky, so gates and trees stand in front of it */
function redMoon(g, x, y) { discB(g, K, x, y, 33); discB(g, R_, x, y, 31); discB(g, K, x - 10, y - 8, 4); discB(g, K, x + 10, y + 10, 6); discB(g, K, x + 14, y - 10, 3) }
const rect = (g, c, x, y, w, h) => { g.fillStyle = PAL[c]; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)) };
function discB(g, c, x, y, r, skip) { g.fillStyle = PAL[c]; for (let j = -r; j <= r; j++) { if (skip && skip(j)) continue; const w = Math.floor(Math.sqrt(Math.max(0, r * r + r * .8 - j * j))); g.fillRect(x - w, y + j, w * 2 + 1, 1) } }
function polyB(g, c, p) { const b = new Pix(VW, VH); b.poly(p, c); g.drawImage(b.canvas(), 0, 0) }
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
function ridge(g, c, y, amp, seed, end = GROUND) { const r = seeded(seed), a = [r() * 6, r() * 6, r() * 6]; for (let x = 0; x < VW; x++) { const h = Math.round(y - amp * (Math.sin(x / 47 + a[0]) + .5 * Math.sin(x / 19 + a[1]) + .22 * Math.sin(x / 7 + a[2]))); rect(g, c, x, h, 1, end - h) } }
function floor(g, near = .12, far = .42) { shade(g, 0, GROUND - 4, VW, VH, (x, y) => far + (near - far) * Math.min(1, (y - GROUND + 4) / 14)); rect(g, W_, 0, GROUND - 4, VW, 1) }

/* what the places are built from: a filled shape, a line, a tiled roof whose eaves turn up, stones and tufts on the ground */
const BG = {
  poly(g, c, p) { const ys = p.map(q => q[1]); for (let y = Math.round(Math.min(...ys)); y <= Math.max(...ys); y++) { const xs = []; p.forEach(([ax, ay], i) => { const [bx, by] = p[(i + 1) % p.length], v = y + .01; if ((ay <= v) !== (by <= v)) xs.push(ax + (v - ay) / (by - ay) * (bx - ax)) }); xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) rect(g, c, Math.round(xs[i]), y, Math.round(xs[i + 1]) - Math.round(xs[i]) + 1, 1) } },
  line(g, c, x0, y0, x1, y1, w = 1) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) rect(g, c, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, w, w) },
  /* x0..x1 the ridge, y0..y1 ridge to eaves, o how far the eaves reach out */
  roof(g, x0, x1, y0, y1, o, c = D_, edge = L_, tile = 5) {
    const h = y1 - y0, L = j => x0 - o * Math.pow(j / h, 1.5), R = j => x1 + o * Math.pow(j / h, 1.5);
    for (let j = 0; j <= h; j++) rect(g, c, L(j), y0 + j, R(j) - L(j) + 1, 1);
    if (tile) for (let i = 0, n = Math.round((x1 - x0 + o) / tile); i <= n; i++) for (let j = 1; j < h; j++) rect(g, K, L(j) + (R(j) - L(j)) * i / n, y0 + j, 1, 1);
    rect(g, K, x0 - 2, y0 - 2, x1 - x0 + 5, 3); rect(g, edge, x0 - 1, y0 - 2, x1 - x0 + 3, 1); rect(g, K, L(h), y1 + 1, R(h) - L(h) + 1, 2);
    for (let x = Math.round(L(h)); x <= R(h); x++) rect(g, x % 3 ? edge : K, x, y1, 1, 1); for (const [x, d] of [[L(h), -1], [R(h), 1]]) { rect(g, edge, x + d, y1 - 1, 1, 1); rect(g, edge, x + d * 2, y1 - 2, 1, 1) }
  },
  grit(g, seed, a = D_, b = L_, n = 34) { const r = seeded(seed); for (let i = 0; i < n; i++) { const x = r() * 316, y = 151 + Math.pow(r(), .8) * 27, w = 1 + r() * (y - 146) / 9; rect(g, K, x, y + 1, w + 1, 1); rect(g, r() < .7 ? a : b, x, y, w, 1); if (r() < .3) { rect(g, a, x - 2, y - 2, 1, 2); rect(g, a, x, y - 3, 1, 3) } } },
  /* a pine: a bent trunk with flat pads of needles */
  pine(g, x, y, h, d, c = K, rim = 0) { const X = v => x + d * (Math.sin(v * 3.4) * h * .13 + v * h * .12); for (let v = 0; v < 1; v += .5 / h) rect(g, c, X(v), y - v * h, Math.max(1, (1 - v) * h * .07 + 1), 1); for (const [v, o, w] of [[.42, 1, .3], [.55, -1, .34], [.7, 1, .32], [.82, -1, .28], [1, 0, .3]]) { const cx = X(v) + o * h * .2, cy = y - v * h, l = w * h; BG.line(g, c, X(v - .06), y - (v - .06) * h, cx, cy + 1); for (let i = -l; i <= l; i++) { const t = Math.sqrt(1 - (i / l) ** 2) * h * .07 + (Math.round(cx + i) * 7 % 3) * .5; rect(g, c, cx + i, cy - t, 1, t + 1.5); if (rim && Math.round(cx + i) % 4) rect(g, rim, cx + i, cy - t - (rim === W_ ? 1 : 0), 1, rim === W_ ? 2 : 1) } } },
};

/* what lies on the ground in each place. All of it stays below the feet (y 154 and down), dark, and never white: the blade must be the only long bright thing.
   Small stamps: k black, d dark grey, l light grey */
const SOIL = (() => {
  const C = { k: K, d: D_, l: L_ }, st = (g, a, x, y, flip) => { x = Math.round(x); y = Math.round(y); a.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = C[r[flip ? r.length - 1 - i : i]]; if (c) rect(g, c, x + i, y + j, 1, 1) } }) };
  /* n things spread evenly over the width, so that none pile up; the far ones are laid down first. f(x, y, near 0..1, random) */
  const strew = (seed, n, f, y0 = 156, y1 = 176) => { const r = seeded(seed), a = []; for (let i = 0; i < n; i++) a.push([(i + .1 + r() * .8) * 320 / n, r()]); a.sort((p, q) => p[1] - q[1]).forEach(([x, v]) => f(x, y0 + v * (y1 - y0), v, r)) };
  const clod = (g, seed, n) => strew(seed, n, (x, y, v, r) => st(g, v < .5 ? ['.dd.', 'dddk', '.kk.'] : ['..ddd.', '.dlddk', 'dddddk', '.kkkk.'], x, y, r() < .5));
  /* a stone rubbed round by water: half its breadth and height, a wet light on its shoulder */
  const pebble = (g, x, y, a, b, wet) => { const R = Math.ceil(b) + 1; for (let j = -R; j <= R; j++) for (let i = -Math.ceil(a) - 1; i <= a + 1; i++) { const q = Math.hypot(i / a, j / b), o = Math.hypot(i / (a + 1), j / (b + 1)); if (o > 1.02 || y + j > 179) continue; rect(g, q > 1 ? K : wet && i < a * .1 && i > -a * .6 && j < -b * .2 && j > -b * .85 ? L_ : j > b * .45 && i > -a * .3 && (i + j) % 2 ? K : D_, Math.round(x) + i, Math.round(y) + j, 1, 1) } };
  return {
    /* how dark the earth is here. Only from the feet down: what stands behind is left as it was */
    base(g, near, far) { shade(g, 0, GROUND, VW, VH, (x, y) => far + (near - far) * Math.min(1, (y - GROUND + 4) / 14)) },
    /* dry land: the mud has split into plates, and the stubs of dead grass stand in it */
    waste(g) {
      const r = seeded(311), P = []; for (let j = 0; j < 4; j++) for (let i = 0; i <= 14; i++) P.push([i * 24 - 8 + (j % 2) * 12 + (r() - .5) * 12, 158 + j * 6.4 + (r() - .5) * 3]);
      const crack = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])), m = r() * 6; for (let k = 0; k <= n; k++) { const u = k / n, x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u + Math.sin(u * 5 + m) * .8; if (y > 156) rect(g, K, x, y, 1, y > 168 && k % 7 < 5 ? 2 : 1) } };
      for (let j = 0; j < 4; j++) for (let i = 0; i < 14; i++) { const q = j * 15 + i; if (r() < .56) crack(P[q], P[q + 1]); if (j < 3 && r() < .62) crack(P[q], P[q + 15]) }
      strew(312, 9, (x, y, v, r) => st(g, [['l.k.l', 'kl.lk', '.klk.', 'kkkkk'], ['l..k...l', 'kl.l..lk', '.klkl.lk', '.kklklk.', '..klkkk.', '.kkkkkk.'], ['..l....l..', 'l.kl..lk.l', 'kl.kl.lklk', '.klklklkk.', '.kkklklk..', '..kklkkk..', '.kkkkkkkk.']][v < .3 ? 0 : v < .65 ? 1 : 2], x, y - 4, r() < .5), 160, 175);
    },
    /* the bank: a bed of stones, still wet; the nearer the larger */
    river(g) {
      const r = seeded(321), a = []; for (const [y, w, h] of [[156, 2, 1], [160, 3, 1.5], [165, 4.4, 2.2], [171, 6, 3], [178, 7, 3.4]]) for (let x = -4 - r() * 8; x < 326;) { const k = .7 + r() * .7; x += w * k; if (y > 158 || r() < .4) if (r() < .84) a.push([x, y + (r() - .5) * 2, w * k, h * (.8 + r() * .4), r() < .34 && y < 176]); x += w * k + 1.5 + r() * 3 } for (const p of a) pebble(g, ...p);
    },
    /* the graveyard: broad leaves on black soil, stem and rib and all */
    grave(g) {
      /* a leaf: two curved sides, a rib, a stalk. It lies flat, so it is drawn half as deep as it is long */
      const leaf = (x, y, a, l, w, c) => { const ux = Math.cos(a), uy = Math.sin(a); for (const [col, dy, e] of [[K, 1, 1], [c, 0, 0]]) for (let k = 0; k <= l; k += .5) { const h = Math.pow(Math.sin(Math.PI * Math.pow(k / l, .8)), .8) * w + e * .5; for (let s = -h; s <= h; s += .5) rect(g, col, x + ux * k - uy * s, y + (uy * k + ux * s) * .6 + dy, 1, 1) } for (let k = 1; k < l * .8; k++) rect(g, K, x + ux * k, y + uy * k * .6, 1, 1); for (let k = 1; k < l * .4; k++) rect(g, L_, x - ux * k, y - uy * k * .6, 1, 1) };
      strew(332, 16, (x, y, v, r) => leaf(x, y, r() * 6.3, 5, 1.8, D_), 156, 162); strew(333, 21, (x, y, v, r) => leaf(x, y, r() * 6.3, 8 + v * 3, 2.6 + v, D_), 161, 173);
    },
    /* the town: a trodden road. The two ruts of the carts, and prints of straw sandals between them */
    town(g) {
      for (const [y0, h, a] of [[160, 2, 0], [173, 3, .5]]) for (let x = 0; x < 320; x++) { const y = y0 + Math.round(Math.sin(x / 52 + 1 + a) * 2.2 + Math.sin(x / 17 + a) * .7), n = h - (Math.sin(x / 7) + Math.sin(x / 19 + y0) > 1 ? 1 : 0); rect(g, D_, x, y - 1, 1, 1); rect(g, K, x, y, 1, n); rect(g, D_, x, y + n, 1, 2); if (Math.sin(x / 11 + y0) + Math.sin(x / 5) > 1.1) rect(g, L_, x, y + n, 1, 1) }
      for (const x0 of [16, 176]) for (let i = 0; i < 6; i++) st(g, ['..kkkkk.', '.kkkkkkk', '.kkkkkk.'], x0 + i * 22, 164 + (i & 1) * 4); clod(g, 343, 6);
    },
    /* the grove: narrow leaves lying every way, a few sheaths the young stalks have dropped */
    bamboo(g) {
      const leaf = (x, y, a, l, c) => { const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l * .5; BG.line(g, K, x, y + 1, X, Y + 2); BG.line(g, c, x, y, X, Y); BG.line(g, c, x + (X - x) * .25, y + 1 + (Y - y) * .25, x + (X - x) * .7, y + 1 + (Y - y) * .7) };
      strew(351, 22, (x, y, v, r) => leaf(x, y, (r() - .5) * 1.5, 5 + r() * 2, D_), 154, 163); strew(352, 42, (x, y, v, r) => leaf(x, y, (r() - .5) * 2.2, 8 + r() * 5, r() < .14 ? L_ : D_), 161, 175);
      strew(353, 4, (x, y, v, r) => st(g, ['........ddd......', '....ddddddddd....', '..dddkddkddkddd..', 'dddddddddddddddkk', '.kkddddddddddkk..', '...kkkkkkkkkk....'], x, y, r() < .5), 164, 171);
    },
    /* the camp: earth thrown up by feet, and the round prints of horses, open at the heel */
    camp(g) {
      const H = [['..kkkkk..', '.kkkkkkk.', 'kkkkkdkkk', '.kkkddkkk', '..kkkkk..', '..ddddd..'], ['...kkkkkk...', '.kkkkkkkkkk.', 'kkkkkkkddkkk', 'kkkkddddkkkk', 'kkkkkkkddkkk', '.kkkkkkkkkk.', '..dkkkkkkd..', '....dddd....']];
      for (const [x0, y0, n, z] of [[8, 157, 5, 0], [186, 158, 5, 0], [84, 167, 5, 1], [262, 168, 2, 1]]) for (let i = 0; i < n; i++) st(g, H[z], x0 + i * 25 + (i & 1) * 3, y0 + (i & 1) * 4);
      strew(361, 14, (x, y, v, r) => st(g, v < .4 ? ['.dd.', 'dddk', '.kk.'] : ['...dd...', '.dlddd..', 'dddddddk', '.kddddkk', '..kkkkk.'], x, y, r() < .5), 157, 174);
    },
  };
})();

let WX = '';      // the hour, while a scene is being painted for one ('' : its own sky)
const SCENES = {
  waste(g) {      // an old battlefield at sunset
    if (!WX) {
    shade(g, 0, 0, VW, GROUND, (x, y) => .02 + Math.pow(y / GROUND, 2.2) * .62);
    discB(g, R_, 160, 96, 48, j => j > 8 && (j - 8) % 9 < Math.min(5, (j - 4) / 8));
    for (const [x, y, w] of [[96, 78, 66], [180, 66, 58], [30, 58, 44], [252, 84, 52], [120, 91, 40]]) for (let j = 0; j < 3; j++) { const a = [6, 0, 14][j], b = [9, 3, 20][j]; rect(g, j === 1 ? K : D_, x + a, y + j, w - a - b, 1) }
    }
    ridge(g, D_, 126, 7, 11); for (let x = 0; x < VW; x++) { const r = seeded(11), a = [r() * 6, r() * 6, r() * 6], h = Math.round(126 - 7 * (Math.sin(x / 47 + a[0]) + .5 * Math.sin(x / 19 + a[1]) + .22 * Math.sin(x / 7 + a[2]))); if (!WX && Math.abs(x - 160) < 92 && (x * 5) % 7 < 5) rect(g, Math.abs(x - 160) < 46 ? R_ : L_, x, h, 1, 1) }
    ridge(g, K, 137, 5, 29); BG.pine(g, 30, 146, 58, 1); BG.pine(g, 300, 146, 34, -1);
    for (const [x, h, k, t] of [[70, 20, 0, 3], [92, 15, 1, -3], [118, 11, 0, -2], [206, 13, 1, 3], [232, 22, 2, 4], [252, 14, 0, -3], [276, 17, 1, 2]]) {      // blades, arrows and a torn banner left standing
      BG.line(g, K, x, 146, x + t, 146 - h, 2); BG.line(g, L_, x, 145, x + t, 146 - h);
      if (k === 0) { BG.line(g, L_, x + t - 3, 150 - h, x + t + 3, 149 - h); rect(g, K, x + t, 143 - h, 2, 4) } else if (k === 1) for (let j = 0; j < 4; j++) rect(g, W_, x + t - 1 + j % 2, 146 - h + j, 3 - j % 2, 1); else for (let j = 0; j < 12; j++) rect(g, R_, x + t + 2, 146 - h + j, 11 - (j > 7 ? (j * 5) % 7 : 0) + Math.sin(j / 3) * 2, 1) }
    floor(g); SOIL.base(g, .29, .42); SOIL.waste(g);
  },
  river(g) {
    if (!WX) {
    shade(g, 0, 0, VW, 104, (x, y) => .03 + y / 104 * .22 + Math.max(0, .3 - Math.hypot(x - 238, y - 44) / 190));
    discB(g, W_, 238, 44, 19); for (const [x, y, r] of [[232, 40, 3], [244, 50, 4], [240, 35, 2], [229, 50, 2]]) discB(g, L_, x, y, r); for (const [x, y, w] of [[206, 55, 40], [230, 58, 44], [214, 31, 22]]) { rect(g, D_, x + 5, y - 1, w - 14, 1); rect(g, K, x, y, w, 1); rect(g, D_, x + 9, y + 1, w - 15, 1) }
    }
    ridge(g, D_, 94, 5, 19, 108); ridge(g, K, 98, 4, 7, 108); { const r = seeded(8); for (let x = 150; x < 322; x += 5 + r() * 6) discB(g, K, Math.round(x), 101 - Math.round(r() * 5), 3 + Math.round(r() * 3)) }
    for (const [x, w] of [[172, 15], [197, 11]]) { BG.poly(g, K, [[x - 3, 98], [x + 3, 90], [x + w - 3, 90], [x + w + 3, 98]]); rect(g, K, x, 98, w, 6); rect(g, D_, x + 2, 90, w - 4, 1); rect(g, W_, x + 4, 100, 2, 2) }
    shade(g, 0, 104, VW, GROUND, (x, y) => .1 + (y - 104) / 46 * .16); rect(g, D_, 150, 104, 170, 1);
    if (!WX) for (let y = 106; y < 146; y += 3) { const w = 6 + ((y * 13) % 17); rect(g, W_, 238 - w / 2 + ((y * 7) % 9) - 4, y, w, 1); if (y % 2) rect(g, L_, 238 + ((y * 11) % 31) - 24, y + 1, 5, 1) }
    BG.poly(g, K, [[184, 121], [190, 126], [212, 126], [220, 119], [212, 123], [190, 123]]); BG.line(g, L_, 185, 121, 190, 123); BG.line(g, L_, 190, 123, 211, 123); BG.line(g, L_, 211, 123, 219, 119); BG.line(g, K, 194, 124, 180, 112); for (let i = 0; i < 5; i++) rect(g, K, 188 + (i * 7) % 5, 128 + i * 2, 26 - i * 4, 1);
    /* an arched bridge: two rails, posts with onion caps, the ends of the boards, piers tied across */
    const H = x => 112 - Math.round(20 * Math.sin((x + 12) / 170 * Math.PI));
    for (const x of [22, 60, 98, 134]) { const h = H(x); for (const o of [0, 7]) { rect(g, K, x + o, h, 4, 36); rect(g, D_, x + o, h + 6, 1, 28) } rect(g, K, x - 3, h + 13, 17, 3); rect(g, D_, x - 3, h + 13, 17, 1); rect(g, L_, x - 2, h + 35, 5, 1); rect(g, L_, x + 6, h + 36, 6, 1) }
    for (let x = 0; x < 152; x++) { const h = H(x); rect(g, K, x, h, 1, 8); rect(g, L_, x, h, 1, 1); if (x % 4 < 3) rect(g, D_, x, h + 2, 1, 2); rect(g, x % 9 ? D_ : K, x, h + 6, 1, 1); rect(g, K, x, h - 12, 1, 4); rect(g, R_, x, h - 11, 1, 2); rect(g, R_, x, h - 5, 1, 1); }
    for (let x = 4; x < 152; x += 18) { const h = H(x); rect(g, K, x - 1, h - 14, 5, 14); rect(g, R_, x, h - 13, 3, 13); rect(g, K, x - 1, h - 16, 5, 2); rect(g, L_, x, h - 17, 3, 2); rect(g, W_, x, h - 19, 2, 2); rect(g, L_, x + 1, h - 20, 1, 1) }
    const r = seeded(5); for (let i = 0; i < 15; i++) { const x = 252 + i * 5, l = 40 + r() * 62; for (let y = 0; y < l; y++) { const X = x + Math.sin(y / 17 + i) * 3; rect(g, K, X, y, 1, 1); if (y % 5 < 2) rect(g, D_, X + (y % 10 < 5 ? 1 : -2), y, 2, 1) } }
    BG.poly(g, K, [[309, 0], [320, 0], [320, 146], [302, 146], [307, 120], [306, 60]]); for (let y = 6; y < 144; y += 5) rect(g, D_, 310 + (y * 3) % 7, y, 1, 4);
    for (let i = 0; i < 26; i++) { const x = 262 + i * 2.4, h = 9 + r() * 17, t = r() * 6 - 3; BG.line(g, K, x, 147, x + t, 147 - h); if (i % 4 === 0) rect(g, D_, x + t, 143 - h, 2, 5) }
    floor(g, .1, .36); SOIL.base(g, .06, .36); SOIL.river(g);
  },
  grave(g) {
    if (!WX) {
    shade(g, 0, 0, VW, GROUND, (x, y) => .03 + Math.pow(y / GROUND, 1.6) * .42);
    for (let j = -17; j <= 17; j++) for (let i = -17; i <= 17; i++) { const d = i * i + j * j; if (d > 300) continue; if ((i - 8) ** 2 + (j + 5) ** 2 > 236) rect(g, i < -12 || (i * 3 + j) % 11 ? W_ : L_, 84 + i, 40 + j, 1, 1); else if (d > 262) rect(g, D_, 84 + i, 40 + j, 1, 1) }
    for (const [x, y, w] of [[60, 50, 54], [150, 34, 60], [226, 58, 70]]) for (let j = 0; j < 3; j++) rect(g, j === 1 ? D_ : K, x + [8, 0, 16][j], y + j, w - [20, 0, 26][j], 1);
    }
    ridge(g, D_, 122, 5, 41); { const r = seeded(3); for (let i = 0; i < 30; i++) { const x = r() * 320, h = 3 + r() * 5; rect(g, K, x, 125 - h, 2 + r() * 2, h + 6) } } ridge(g, K, 134, 4, 63);
    /* a dead tree with a crow on it */
    const br = (x, y, a, l, w) => { if (l < 4) return; const X = x + Math.cos(a) * l, Y = y - Math.sin(a) * l; BG.line(g, K, x, y, X, Y, w); br(X, Y, a + .5, l * .66, w > 1 ? w - 1 : 1); br(X, Y, a - .42, l * .72, w > 1 ? w - 1 : 1) }; br(300, 147, 1.75, 30, 5); br(299, 126, 2.7, 18, 2);
    rect(g, K, 278, 93, 6, 3); rect(g, K, 276, 91, 3, 3); rect(g, K, 283, 95, 4, 1); rect(g, R_, 277, 92, 1, 1);
    const r = seeded(17), stone = (x, y, w, h) => { rect(g, K, x - 1, y - 1, w + 2, h + 2); rect(g, D_, x, y, w, h); rect(g, L_, x, y, w, 1); rect(g, L_, x, y, 1, h); };
    for (let i = 0; i < 11; i++) {
      const x = Math.round(8 + i * 29 + r() * 12), h = 14 + r() * 20, y = Math.round(146 - h);
      if (i % 3 === 1) { rect(g, K, x - 1, y - 18, 3, h + 18); rect(g, D_, x, y - 18, 1, h + 18); rect(g, K, x, y - 19, 15, 2); for (let k = 0; k < 26; k++) { const e = k > 15 ? (k * 7) % 9 : (k * 5) % 11 === 0 ? 3 : 0; rect(g, i === 4 ? R_ : L_, x + 2, y - 17 + k, 13 - e + Math.sin(k / 4) * 2, 1); if (k % 3 === 0) rect(g, i === 4 ? K : D_, x + 11 - e + Math.sin(k / 4) * 2, y - 17 + k, 2, 1) } discB(g, K, x + 7, y - 9, 3); discB(g, i === 4 ? R_ : L_, x + 7, y - 9, 1) }
      else if (i % 6 === 0) {      // five stones: jewel, bowl, roof, ball, cube
        stone(x - 7, 138, 15, 8); BG.poly(g, K, [[x - 6, 128], [x + 7, 128], [x + 7, 138], [x - 6, 138]]); discB(g, K, x, 132, 6); discB(g, D_, x, 132, 5); rect(g, L_, x - 4, 129, 1, 4); BG.poly(g, K, [[x - 3, 117], [x + 3, 117], [x + 11, 126], [x - 11, 126]]); BG.poly(g, D_, [[x - 2, 119], [x + 2, 119], [x + 9, 125], [x - 9, 125]]); rect(g, L_, x - 9, 125, 19, 1); rect(g, L_, x - 10, 124, 2, 1); rect(g, L_, x + 9, 124, 2, 1); rect(g, K, x - 5, 112, 11, 5); rect(g, D_, x - 4, 113, 9, 3); BG.poly(g, K, [[x, 102], [x + 5, 108], [x + 3, 112], [x - 3, 112], [x - 5, 108]]); BG.poly(g, D_, [[x, 104], [x + 3, 108], [x + 2, 111], [x - 2, 111], [x - 3, 108]]); rect(g, L_, x - 2, 107, 1, 3) }
      else if (i % 3 === 0) { stone(x - 9, 141, 19, 5); stone(x - 6, y + 2, 13, 138 - y); BG.poly(g, K, [[x - 7, y + 2], [x, y - 4], [x + 7, y + 2]]); BG.poly(g, D_, [[x - 5, y + 2], [x, y - 2], [x + 5, y + 2]]); BG.line(g, L_, x - 5, y + 1, x, y - 3); rect(g, K, x - 3, y + 6, 7, 129 - y); rect(g, D_, x - 2, y + 7, 5, 127 - y); rect(g, L_, x + 5, y + 14, 1, 1); rect(g, K, x + 3, y + 10, 1, 5); rect(g, W_, x - 7, 139, 1, 2); rect(g, R_, x - 7, 138, 1, 1) }
      else for (const [o, t] of [[-3, 5], [1, 0], [5, 8]]) { const X = x + o, Y = y + t - 4; rect(g, K, X - 1, Y - 1, 5, 151 - Y); rect(g, L_, X, Y + 1, 3, 146 - Y); rect(g, W_, X + 1, Y - 1, 1, 147 - Y); for (const v of [3, 6, 9]) { rect(g, K, X, Y + v, 1, 1); rect(g, K, X + 2, Y + v, 1, 1) } for (let v = 13; v < 143 - Y; v += 3) rect(g, D_, X + 1, Y + v, 1, 2) }
    }
    for (let y = 136; y < 146; y++) for (let x = 0; x < VW; x++) if ((y - 134) / 34 * (1 + Math.sin(x / 23 + y / 3)) > dith(x, y)) rect(g, D_, x, y, 1, 1);
    floor(g, .08, .34); SOIL.base(g, .05, .34); SOIL.grave(g);
  },
  bamboo(g) {
    if (WX === 'mist') return mistGrove(g);
    if (!WX) {
    shade(g, 0, 0, VW, GROUND, (x, y) => .1 + .3 * Math.exp(-Math.pow((x - 160) / 90, 2)) + (y / GROUND) * .16);
    }
    const r = seeded(77), leaves = (x, y, n, s, c, e) => { for (let i = 0; i < n; i++) { const a = .5 + r() * 2.1, l = s * (.7 + r() * .6), X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l, m = [(x + X) / 2, (y + Y) / 2]; BG.poly(g, c, [[x, y], [m[0] + s * .13, m[1]], [X, Y], [m[0] - s * .13, m[1] + 1]]); if (e) BG.line(g, e, x, y, m[0], m[1]) } };
    for (const [n, c, e, w] of [[22, D_, K, 3], [13, L_, D_, 5], [6, K, D_, 8]]) for (let i = 0; i < n; i++) {
      const x = r() * 330 - 8, tl = (r() - .5) * 14; if (w === 8 && x > 60 && x < 252) continue; const gap = 18 + w, X = y => x + tl * (1 - y / GROUND), mid = w === 5 && x > 40 && x < 280, skin = mid ? D_ : c;      // where the two stand no stalk is as white as a blade
      for (let y = 0; y < GROUND - 2; y++) { const v = (y + i * 11) % gap; rect(g, skin, X(y), y, w, 1); if (w > 3) { rect(g, K, X(y) - 1, y, 1, 1); rect(g, K, X(y) + w, y, 1, 1) } rect(g, mid ? K : e, X(y) + (w > 4 ? w - 2 : 0) + (mid ? 1 : 0), y, w > 4 && !mid ? 2 : 1, 1); if (w === 5) rect(g, mid ? L_ : W_, X(y) + 1, y, 1, v > 2 && v < gap - 3 ? 1 : 0);
        if (v === 0) { rect(g, K, X(y) - 1, y, w + 2, 1) } else if (v === 1 || v === gap - 1) rect(g, w === 5 ? mid ? L_ : W_ : D_, X(y) - (w > 3 ? 1 : 0), y, w + (w > 3 ? 2 : 0), 1) }
      for (let y = gap - (i * 11) % gap; y < (w === 3 ? 60 : 84); y += gap) { const d = (y / gap | 0) % 2 ? 1 : -1; if (w === 3 && r() < .5) continue; const bx = X(y) + d * (8 + r() * 12), by = y - 6 - r() * 7; BG.line(g, w === 8 ? K : D_, X(y) + (d > 0 ? w : 0), y, bx, by); leaves(bx, by, 5, w === 3 ? 7 : 11, w === 5 ? D_ : K, w === 8 ? D_ : 0); leaves((bx + X(y)) / 2, (by + y) / 2, 3, w === 3 ? 6 : 9, w === 5 ? D_ : K) }
    }
    for (const [x, h] of [[34, 17], [47, 9], [282, 14], [268, 7], [104, 6]]) { BG.poly(g, K, [[x - h * .32 - 1, 147], [x, 145 - h], [x + h * .32 + 1, 147]]); BG.poly(g, D_, [[x - h * .26, 147], [x, 147 - h], [x + h * .26, 147]]); for (let j = 3; j < h; j += 3) BG.line(g, L_, x - j * .2, 147 - h + j, x + j * .16, 146 - h + j) }
    floor(g, .08, .3); SOIL.bamboo(g);
  },
  torii(g) {
    if (!WX) {
    shade(g, 0, 0, VW, GROUND, (x, y) => .04 + Math.pow(y / GROUND, 1.5) * .34);
    }
    ridge(g, D_, 104, 8, 33); ridge(g, K, 112, 9, 13);
    const fir = (x, h) => { for (let k = 0; k < 6; k++) { const w = 4 + k * h * .045, y = 146 - h + k * h * .15; BG.poly(g, K, [[x, y], [x + w, y + h * .2], [x + w * .5, y + h * .17], [x, y + h * .21], [x - w * .5, y + h * .17], [x - w, y + h * .2]]); for (const d of [-1, 1]) BG.line(g, k % 2 ? L_ : W_, x + d * w * .35, y + h * .09, x + d * w * .9, y + h * .185) } rect(g, K, x - 1, 140, 3, 8) };
    fir(46, 58); fir(4, 84); fir(270, 50); fir(316, 88); fir(66, 36);
    for (const [s, y] of [[.3, 132], [.46, 137], [.7, 142], [1.08, 147]]) {
      const X = v => 160 + v * s * 100, w = Math.max(2, Math.round(9 * s)), top = y - 104 * s, hd = Math.max(2, Math.round(9 * s)), up = v => -Math.pow(Math.abs(v), 3) * 7 * s;
      for (const sd of [-.62, .62]) { const c = X(sd); rect(g, K, c - w / 2 - 1, top, w + 2, y - top); rect(g, R_, c - w / 2, top, w, y - top); if (s > .4) for (let v = top + 20 * s; v < y - 9 * s; v++) if (v % 2 < 1) rect(g, K, c + w / 2 - 1, v, 1, 1); rect(g, K, c - w / 2 - 1, y - 9 * s, w + 2, 9 * s); if (s > .6) { rect(g, L_, c - w / 2 - 1, y - 9 * s, w + 2, 1); rect(g, K, c - w / 2 - 4, y - 4, w + 8, 5); rect(g, L_, c - w / 2 - 3, y - 3, w + 6, 3); rect(g, W_, c - w / 2 - 2, y - 4, w + 4, 1) } }
      for (let x = Math.round(X(-.98)); x <= X(.98); x++) { const v = (x - 160) / (s * 100), u = up(v); if (Math.abs(v) < .93) { rect(g, K, x, top - hd + u, 1, hd + 3); rect(g, R_, x, top - hd * .55 + u, 1, hd * .55 + 1) } rect(g, K, x, top - hd - 3 * s + u, 1, hd * .5 + 3 * s); rect(g, W_, x, top - hd - 3 * s + u - 1, 1, Math.max(1, 2 * s + (x * 7 % 5 < 2 ? .6 : 0))) }
      rect(g, K, X(-.78) - 1, top + 14 * s - 1, X(.78) - X(-.78) + 2, Math.max(2, 6 * s) + 2); rect(g, R_, X(-.78), top + 14 * s, X(.78) - X(-.78), Math.max(2, 6 * s)); if (s > .4) for (const sd of [-.62, .62]) for (const d of [-1, 1]) rect(g, K, X(sd) + d * (w / 2 + 1) - (d < 0 ? 3 * s : 0), top + 12 * s, 3 * s, 4 * s);
      const pw = Math.max(1, 6 * s); rect(g, K, 160 - pw - 1, top + 1, pw * 2 + 2, 15 * s); rect(g, s > .6 ? W_ : R_, 160 - pw + 1, top + 2, pw * 2 - 2, 15 * s - 3); if (s > .6) { rect(g, L_, 160 - pw + 2, top + 3, pw * 2 - 4, 15 * s - 5); rect(g, R_, 159, top + 5 * s, 2, 6 * s) }
      if (s > 1) { const Y = x => top + 24 * s + 8 * (1 - ((x - 160) / 62) ** 2); for (let x = 98; x < 223; x++) { const y = Y(x), t = 2 + 2.4 * (1 - ((x - 160) / 62) ** 2); rect(g, K, x, y - 1, 1, t + 2); rect(g, (x + Math.round(y)) % 4 < 2 ? W_ : L_, x, y, 1, t) } for (const x of [116, 145, 175, 204]) { const y = Y(x) + 4; [[0, 0], [3, 4], [0, 8]].forEach(([a, b]) => { rect(g, K, x + a - 1, y + b - 1, 5, 6); rect(g, W_, x + a, y + b, 3, 4) }) } }
    }
    for (const x of [18, 292]) {      // stone lanterns: jewel, roof with curled corners, fire box, table, shaft, foot
      rect(g, K, x - 2, 92, 5, 5); rect(g, L_, x - 1, 93, 3, 4); rect(g, W_, x, 91, 1, 2); BG.poly(g, K, [[x - 3, 96], [x + 3, 96], [x + 11, 104], [x - 11, 104]]); BG.poly(g, L_, [[x - 2, 98], [x + 2, 98], [x + 8, 103], [x - 8, 103]]); BG.line(g, W_, x - 9, 102, x - 2, 97, 2); BG.line(g, W_, x + 8, 102, x + 2, 97, 2); for (const d of [-1, 1]) { rect(g, K, x + d * 10 - 1, 100, 3, 4); rect(g, W_, x + d * 10, 101, 1, 2) }
      rect(g, K, x - 6, 104, 13, 12); rect(g, D_, x - 5, 105, 11, 10); rect(g, K, x - 3, 106, 7, 8); rect(g, R_, x - 2, 107, 5, 6); rect(g, W_, x, 110, 1, 2); rect(g, K, x - 9, 115, 19, 5); rect(g, L_, x - 8, 116, 17, 2); rect(g, D_, x - 6, 118, 13, 1); rect(g, K, x - 4, 120, 9, 24); rect(g, D_, x - 3, 120, 7, 22); rect(g, L_, x - 3, 120, 2, 22); rect(g, K, x - 4, 131, 9, 1); rect(g, L_, x - 4, 132, 9, 1); rect(g, K, x - 9, 141, 19, 6); rect(g, L_, x - 8, 142, 17, 4); rect(g, W_, x - 8, 141, 17, 2) }
    if (WX) floor(g, .1, .36); else { shade(g, 0, GROUND - 4, VW, VH, (x, y) => .92 - (y - GROUND + 4) / 34 * .3 - (Math.sin(x / 19 + y) > .93 && y > 154 ? .2 : 0)); rect(g, W_, 0, GROUND - 5, VW, 2); }
  },
  castle(g) {
    if (!WX) {
    shade(g, 0, 0, VW, GROUND, (x, y) => .02 + (y / GROUND) * .16);
    for (let x = 0; x < VW; x++) { const h = 40 + 26 * Math.abs(Math.sin(x / 23)) + 18 * Math.abs(Math.sin(x / 9 + 1)) + 22 * Math.exp(-Math.pow((x - 160) / 70, 2)); for (let y = 0; y < h; y++) if ((1 - y / h) * 1.25 > dith(x, 147 - y)) rect(g, R_, x, 147 - y, 1, 1) }
    { const r = seeded(12); for (let i = 0; i < 9; i++) { let x = r() * 320, y = 74 - r() * 20; for (let k = 0; k < 5; k++) { const w = 14 - k * 2; for (let a = -w; a < w; a++) for (let b = -4; b < 4; b++) if (a * a / w / w + b * b / 16 < 1 && dith(Math.round(x + a), Math.round(y + b)) < .34) rect(g, K, x + a, y + b, 1, 1); x += 7; y -= 7 } } }
    }
    /* the outer wall: tiled, with holes to shoot from */
    for (const [a, b] of [[0, 78], [242, 320]]) { rect(g, K, a, 124, b - a, 23); rect(g, D_, a, 123, b - a, 1); for (let x = a; x < b; x += 3) rect(g, D_, x, 125, 1, 1); for (let x = a + 9; x < b - 4; x += 17) { if (x / 17 & 1) { rect(g, R_, x, 132, 3, 3) } else BG.poly(g, R_, [[x, 134], [x + 2, 131], [x + 4, 134]]) } }
    /* the foot of the keep: sides like an opened fan, long stones laid crosswise at the corners */
    for (let y = 132; y < 148; y++) { const v = (y - 132) / 15, e = 80 + 14 * Math.pow(v, 1.7); rect(g, K, 160 - e, y, e * 2, 1); const row = (y - 132) >> 2; if ((y - 132) % 4 === 3) for (let x = -e + 9; x < e - 9; x++) if ((x * 7 + row * 3 | 0) % 5) rect(g, D_, 160 + x, y, 1, 1); if ((y - 132) % 4 !== 3) { for (let x = -72 + row * 5 % 9; x < 74; x += 9 + row % 2 * 3) rect(g, D_, 160 + x, y, 1, 1); const l = row % 2 ? 9 : 5; for (const d of [-1, 1]) { rect(g, D_, 160 + d * e - (d > 0 ? l : 0), y, l, 1) } } }
    const T = (y, w, h, roof, top, gable) => {
      rect(g, K, 160 - w / 2, y, w, h); BG.roof(g, 160 - w / 2 + (top ? 9 : 2), 160 + w / 2 - (top ? 9 : 2), y - (top ? 10 : 7), y + 5, roof + (top ? 9 : 2), K, D_, 0);
      for (let i = -w / 2 - roof + 6; i < w / 2 + roof - 4; i += 5) BG.line(g, D_, 160 + i * .93, y, 160 + i, y + 4);
      rect(g, D_, 160 - w / 2 + 2, y + 8, w - 4, 1); for (let x = 160 - w / 2 + 6; x < 160 + w / 2 - 6; x += 11) { rect(g, R_, x, y + 11, 4, 5); rect(g, K, x + 1, y + 11, 1, 5); rect(g, D_, x - 1, y + 16, 6, 1) }
      if (gable) for (const o of gable) { const X = 160 + o, G2 = 10; BG.poly(g, K, [[X - G2 - 3, y + 4], [X, y - 9], [X + G2 + 3, y + 4]]); for (const d of [-1, 1]) { BG.line(g, L_, X, y - 9, X + d * 5, y - 3); BG.line(g, L_, X + d * 5, y - 3, X + d * (G2 + 2), y + 2); BG.line(g, D_, X, y - 6, X + d * 8, y + 2) } rect(g, D_, X - 1, y - 3, 3, 3); rect(g, D_, X, y, 1, 1) }
    };
    T(106, 130, 30, 14, 0, [-34, 34]); T(80, 96, 24, 12, 0, [0]); T(56, 68, 22, 10, 0, [-16, 16]); T(34, 44, 20, 9, 1);
    for (const d of [-1, 1]) { const x = 160 + d * 14; BG.poly(g, K, [[x - 2, 24], [x + d * 3, 23], [x + d * 4, 17], [x + d * 2, 12], [x + d * 6, 10], [x + d * 7, 17], [x + d * 6, 24], [x, 26]]); BG.line(g, L_, x + d * 4, 22, x + d * 5, 16); BG.line(g, L_, x + d * 5, 16, x + d * 4, 12) }
    floor(g, .06, .26); BG.grit(g, 306);
  },
  town(g) {
    if (!WX) {
    shade(g, 0, 0, VW, GROUND, (x, y) => .03 + Math.pow(y / GROUND, 2) * .3); discB(g, W_, 160, 38, 15); for (const [x, y, r] of [[155, 34, 3], [165, 43, 3], [163, 31, 1]]) discB(g, L_, x, y, r);
    for (const [x, y, w] of [[118, 48, 44], [168, 27, 34]]) { rect(g, K, x, y, w, 1); rect(g, D_, x + 7, y + 1, w - 15, 1) }
    }
    /* far roofs and a fire watch tower */
    for (const [x, w, y] of [[104, 40, 112], [138, 36, 106], [168, 34, 113]]) { BG.poly(g, K, [[x - 4, y + 6], [x + 6, y - 5], [x + w - 6, y - 5], [x + w + 4, y + 6]]); rect(g, K, x, y + 6, w, 40); rect(g, D_, x + 6, y - 5, w - 12, 1); }
    { const x = 206, y = 58; BG.line(g, K, x + 1, y + 13, x - 4, 146, 2); BG.line(g, K, x + 11, y + 13, x + 16, 146, 2); for (let v = 0; v < 5; v++) { BG.line(g, K, x - v, y + 18 + v * 14, x + 12 + v, y + 30 + v * 14); BG.line(g, K, x + 12 + v, y + 18 + v * 14, x - v, y + 30 + v * 14) } rect(g, K, x - 3, y + 11, 19, 3); rect(g, D_, x - 3, y + 11, 19, 1); for (const o of [-2, 4, 9, 14]) rect(g, K, x + o, y, 1, 12); BG.poly(g, K, [[x - 6, y + 1], [x + 6, y - 8], [x + 18, y + 1]]); BG.line(g, D_, x - 5, y + 1, x + 17, y + 1); rect(g, L_, x + 5, y + 3, 3, 4); rect(g, K, x + 6, y + 6, 1, 2) }
    [[-20, 96, 62], [80, 58, 44], [182, 60, 48], [246, 100, 66]].forEach(([x, w, h], n) => {
      const y = 146 - h, big = h > 50; rect(g, K, x, y, w, h); BG.roof(g, x + 6, x + w - 6, y - 12, y + 4, 14, D_, L_, 5);
      if (big) { rect(g, D_, x + 3, y + 7, w - 6, 10); for (let i = x + 9; i < x + w - 12; i += 24) { rect(g, K, i, y + 8, 17, 8); for (let j = 1; j < 16; j += 3) rect(g, L_, i + j, y + 9, 1, 6) } BG.roof(g, x + 1, x + w - 1, y + 20, y + 27, 6, D_, L_, 5) }      // plastered upper floor with a slatted window, then a second, lower roof
      const q = y + (big ? 30 : 9), H = 146 - q; for (const i of [x + 1, x + w - 3]) rect(g, D_, i, q, 1, H);
      const door = n % 2 ? x + w - 24 : big && x > 0 ? x + 8 : x + w - 26; for (let i = x + 5; i < x + w - 14; i += 17) if (Math.abs(i - door) > 14) { rect(g, L_, i, q + 3, 14, H - 11); for (let j = 1; j < 14; j += 3) rect(g, K, i + j, q + 3, 1, H - 11); rect(g, K, i, q + 3 + (H - 11 >> 1), 14, 1); rect(g, D_, i - 1, q + 2, 16, 1); rect(g, D_, i - 1, 139, 16, 1); rect(g, D_, i + 1, 142, 12, 1) }
      rect(g, D_, door - 1, q + 2, 18, 1); shade(g, Math.max(0, door), q + 9, Math.min(VW, door + 16), 146, (X, Y) => .5 - Math.abs(X - door - 8) / 40); for (let j = 0; j < 4; j++) { rect(g, big ? R_ : W_, door + j * 4, q + 3, 3, 8 + j % 2); rect(g, big ? W_ : R_, door + j * 4 + 1, q + 6, 1, 1) }
    });
    for (const x of [76, 240]) { rect(g, K, x - 6, 91, 13, 1); rect(g, K, x, 92, 1, 8); rect(g, K, x - 5, 99, 11, 15); rect(g, R_, x - 4, 100, 9, 13); for (const y of [102, 105, 108, 111]) rect(g, K, x - 4, y, 2, 1), rect(g, K, x + 3, y, 2, 1); rect(g, L_, x - 3, 99, 7, 1); rect(g, L_, x - 3, 113, 7, 1); rect(g, W_, x - 1, 104, 3, 5) }
    /* rain water kept against fire, small pails stacked on top */
    for (const x of [141, 183]) { rect(g, K, x - 1, 131, 15, 16); rect(g, D_, x, 132, 13, 14); for (let j = 2; j < 13; j += 3) rect(g, K, x + j, 132, 1, 14); rect(g, L_, x, 135, 13, 1); rect(g, L_, x, 142, 13, 1); for (const [a, b] of [[0, 126], [5, 126], [9, 126], [2, 121], [7, 121]]) { rect(g, K, x + a - 1, b - 1, 6, 6); rect(g, L_, x + a, b, 4, 4); rect(g, D_, x + a, b + 2, 4, 1) } BG.poly(g, K, [[x - 1, 120], [x + 6, 116], [x + 13, 120]]); BG.line(g, D_, x, 119, x + 6, 116) }
    floor(g, .08, .3); SOIL.base(g, .24, .3); SOIL.town(g);
  },
  camp(g) {
    if (!WX) shade(g, 0, 0, VW, GROUND, (x, y) => .04 + Math.pow(y / GROUND, 1.8) * .4); ridge(g, D_, 92, 12, 51); ridge(g, K, 104, 5, 8);
    /* far fires on the hills, a rack of spears behind the curtain */
    for (const [x, y] of [[52, 98], [150, 96], [174, 99], [286, 97]]) { rect(g, R_, x, y, 2, 2); rect(g, W_, x, y + 1, 1, 1); rect(g, D_, x, y - 5, 1, 4) }
    for (const x0 of [92, 222]) { for (let i = 0; i < 7; i++) { const x = x0 + i * 4; rect(g, K, x, 82 - i % 2 * 3, 1, 24); rect(g, L_, x, 78 - i % 2 * 3, 1, 4); rect(g, W_, x, 77 - i % 2 * 3, 1, 2); rect(g, R_, x, 83 - i % 2 * 3, 1, 1) } rect(g, K, x0 - 3, 92, 31, 2) }
    for (let x = 0; x < VW; x++) { const p = x % 64, y = Math.round(103 + 4 * Math.sin(p / 64 * Math.PI)), f = Math.sin(x / 5) + Math.sin(x / 13); rect(g, K, x, y, 1, 46); rect(g, D_, x, y + 1, 1, 44); if (f > 1.1) for (let v = y + 9; v < 146; v += 2) rect(g, K, x, v + x % 2, 1, 1); if (p > 42 && p < 53) { rect(g, R_, x, y + 1, 1, 44); if (p === 43 || p === 52) rect(g, K, x, y + 1, 1, 44) } rect(g, L_, x, y + 1, 1, 1); for (const s of [10, 19, 28, 37]) if (x % 3) rect(g, K, x, y + s, 1, 1); if (p % 8 === 4) { rect(g, L_, x, y - 2, 1, 3); rect(g, L_, x + 1, y - 2, 1, 1); rect(g, L_, x + 2, y - 2, 1, 3) } rect(g, L_, x, y - 3, 1, 1) }
    for (let i = 0; i < 5; i++) { const x = 27 + i * 64, y = 124; discB(g, K, x, y, 8); discB(g, D_, x, y, 6); for (let a = 0; a < 6; a++) { const n = a * Math.PI / 3; discB(g, K, Math.round(x + Math.cos(n) * 3.6), Math.round(y + Math.sin(n) * 3.6), 1) } rect(g, K, x, y, 1, 1) }      // a crest on each breadth, kept dark: blades and their flash have to stand out against it
    for (let x = 8; x < VW; x += 64) { rect(g, K, x, 57, 3, 91); rect(g, D_, x + 1, 59, 1, 86); rect(g, W_, x + 1, 55, 1, 2); const c = (x / 64 | 0) % 2 ? R_ : W_, e = c === R_ ? W_ : R_, sway = k => Math.sin(k / 5 + x) * 1.6 * k / 36; rect(g, K, x + 2, 60, 17, 2); for (let k = 0; k < 40; k++) { rect(g, K, x + 3, 62 + k, 15 + sway(k), 1); rect(g, c, x + 4, 62 + k, 12 + sway(k), 1); if (k % 8 === 2) rect(g, L_, x + 2, 62 + k, 2, 2) } rect(g, K, x + 3, 102, 14, 1); rect(g, e, x + 4, 66, 12, 2); discB(g, e, x + 10, 78, 4); discB(g, c, x + 10, 78, 2); rect(g, e, x + 4, 92, 12 + sway(30), 1); rect(g, e, x + 4, 95, 12 + sway(33), 3) }
    floor(g, .1, .36); SOIL.base(g, .24, .36); SOIL.camp(g);
  },
  snow(g) {
    if (!WX) shade(g, 0, 0, VW, GROUND, (x, y) => .06 + y / GROUND * .34); const M = x => Math.round(98 - 20 * Math.sin(x / 47 + 1) - 9 * Math.abs(Math.sin(x / 17)) - 2 * Math.sin(x / 5));
    for (let x = 0; x < VW; x++) { const y = Math.round(78 - 12 * Math.sin(x / 61 + 3) - 7 * Math.abs(Math.sin(x / 21 + 1))); for (let v = y; v < 120; v++) if ((v - y < 7 ? .62 : .36) > dith(x, v)) rect(g, D_, x, v, 1, 1) }
    for (let x = 0; x < VW; x++) { const y = M(x), lit = M(x + 2) <= y; rect(g, D_, x, y, 1, 146 - y); rect(g, W_, x, y, 1, 5 + (Math.floor(x / 3) * 5) % 7); for (let v = y + 5; v < y + 26; v++) if ((lit ? .5 : .16) * (1 - (v - y) / 27) > dith(x, v)) rect(g, lit ? L_ : W_, x, v, 1, 1); if (!lit) for (let v = y + 12; v < 146; v++) if (.24 > dith(x + v, v)) rect(g, K, x, v, 1, 1) }
    /* a farmhouse under deep thatch, one window lit */
    rect(g, K, 126, 124, 36, 22); BG.poly(g, K, [[118, 127], [133, 105], [155, 105], [170, 127]]); BG.poly(g, W_, [[120, 124], [134, 105], [154, 105], [168, 124], [162, 125], [156, 123], [148, 126], [138, 124], [128, 126]]); BG.poly(g, L_, [[150, 105], [154, 105], [168, 124], [162, 125], [156, 116]]); rect(g, K, 132, 102, 24, 3); rect(g, W_, 131, 101, 26, 2); for (const x of [136, 143, 150]) rect(g, K, x, 100, 2, 4); rect(g, R_, 133, 131, 8, 7); rect(g, K, 136, 131, 1, 7); rect(g, K, 133, 134, 8, 1); rect(g, D_, 149, 130, 8, 16); rect(g, K, 153, 130, 1, 16); for (let i = 0; i < 14; i++) rect(g, i % 3 ? D_ : L_, 144 + Math.sin(i / 3) * 3 + i * .5, 98 - i * 3, 2, 2);
    const r = seeded(21); for (let i = 0; i < 12; i++) { const x = Math.round(r() * 320), h = 30 + r() * 34; if (x > 110 && x < 210) continue; rect(g, K, x, 146 - h, 2, h); for (let k = 0; k < 6; k++) { const w = 4 + k * h * .062, y = 146 - h + k * h * .145; BG.poly(g, K, [[x + 1, y - 1], [x + w + 1, y + h * .18], [x + w * .6, y + h * .15], [x + 1, y + h * .2], [x - w * .6, y + h * .15], [x - w, y + h * .18]]); for (const d of [-1, 1]) { BG.line(g, W_, x + 1 + d * w * .25, y + h * .055, x + 1 + d * w * .85, y + h * .145, k > 2 ? 2 : 1); if (k > 2) rect(g, L_, x + d * w * .8, y + h * .16, 3, 1) } } }
    for (let x = 92; x < 236; x += 13) { rect(g, K, x, 138, 3, 9); rect(g, D_, x + 1, 139, 1, 7); rect(g, W_, x - 1, 136, 5, 2) } rect(g, K, 92, 141, 134, 1);
    shade(g, 0, GROUND - 4, VW, VH, (x, y) => .94 - (y - GROUND + 4) / 34 * .26 - (Math.sin(x / 23 + y * .9) > .95 && y > 154 ? .18 : 0)); rect(g, W_, 0, GROUND - 5, VW, 2);
  },
  dojo(g) {
    rect(g, L_, 0, 0, VW, 112);
    for (let x = 0; x < VW; x += 40) { rect(g, D_, x + 3, 4, 37, 17); rect(g, K, x + 5, 6, 33, 13); for (let i = 0; i < 11; i++) rect(g, i % 2 ? D_ : L_, x + 6 + i * 3, 6, 1, 13); rect(g, L_, x + 5, 12, 33, 1);
      rect(g, W_, x + 3, 30, 34, 50); for (let i = 1; i < 4; i++) rect(g, L_, x + 3 + i * 8.5, 30, 1, 50); for (let i = 1; i < 5; i++) rect(g, L_, x + 3, 30 + i * 10, 34, 1); rect(g, K, x + 3, 80, 34, 1); rect(g, D_, x + 3, 81, 34, 9); rect(g, L_, x + 5, 83, 30, 1); rect(g, K, x + 20, 81, 1, 9); rect(g, D_, x + 37, 28, 1, 62); rect(g, K, x, 0, 3, 112); rect(g, D_, x + 1, 0, 1, 112) }
    rect(g, K, 0, 24, VW, 4); rect(g, D_, 0, 25, VW, 1); rect(g, D_, 0, 90, VW, 22); rect(g, K, 0, 90, VW, 2); for (let y = 97; y < 111; y += 6) rect(g, K, 0, y, VW, 1); for (let i = 0; i < 40; i++) rect(g, L_, (i * 37) % 320, 93 + (i * 5) % 17, 5, 1);
    /* the alcove: a painting of a hill and a red sun, and two swords on a stand */
    rect(g, K, 134, 26, 52, 68); rect(g, D_, 137, 29, 46, 62); rect(g, K, 137, 29, 46, 2); rect(g, K, 151, 31, 20, 46); rect(g, R_, 152, 32, 18, 44); rect(g, W_, 153, 37, 16, 34); discB(g, R_, 164, 44, 3); BG.poly(g, L_, [[153, 62], [157, 52], [161, 59], [165, 55], [168, 62], [168, 66], [153, 66]]); BG.line(g, K, 153, 62, 157, 52); BG.line(g, K, 157, 52, 161, 59); BG.line(g, D_, 161, 59, 165, 55); rect(g, D_, 155, 68, 9, 1); rect(g, K, 149, 76, 24, 2); rect(g, L_, 149, 76, 2, 1); rect(g, L_, 171, 76, 2, 1);
    rect(g, K, 146, 80, 2, 11); rect(g, K, 172, 80, 2, 11); rect(g, K, 142, 90, 36, 2); BG.line(g, W_, 141, 81, 179, 82); BG.line(g, K, 141, 82, 179, 83); BG.line(g, R_, 144, 86, 177, 87); BG.line(g, K, 144, 87, 177, 88); rect(g, L_, 153, 80, 1, 4); rect(g, L_, 154, 85, 1, 4);
    /* wooden swords on the wall */
    for (const x of [44, 244]) { rect(g, K, x, 30, 32, 50); rect(g, D_, x + 1, 31, 30, 48); for (const o of [5, 25]) { rect(g, K, x + o, 34, 2, 42); rect(g, L_, x + o, 34, 1, 42) } for (let i = 0; i < 5; i++) { const y = 37 + i * 8; BG.line(g, K, x + 1, y + 2, x + 30, y + 1); BG.line(g, i === 2 ? R_ : L_, x + 1, y + 1, x + 9, y + 1, 1); BG.line(g, W_, x + 10, y + 1, x + 29, y) } }
    shade(g, 0, 112, VW, VH, (x, y) => .52 - (y - 112) / 68 * .3 + (Math.abs((x - 160) / (1 + (y - 112) * .02)) % 40 < 26 && y < 134 ? .07 * (134 - y) / 22 : 0));
    for (let i = -12; i < 13; i++) for (let y = 112; y < VH; y++) rect(g, K, 160 + i * (14 + (y - 112) * .5), y, 1, 1);
    for (let i = -12; i < 13; i++) for (const v of [(i * 17 + 200) % 31, (i * 17 + 200) % 31 + 34]) { const y = 114 + v, s = 14 + v * .5; if (y < VH) { rect(g, K, 160 + i * s, y, s, 1); rect(g, K, 162 + i * s, y - 2, 1, 1) } }
    rect(g, K, 0, 112, VW, 2);
  },
};
const SCENE_OF = { nobushi: 'waste', kappa: 'river', gasha: 'grave', tengu: 'bamboo', kitsune: 'torii', oni: 'castle', ashigaru: 'camp', tsuji: 'town', neko: 'town', yuki: 'snow', nyudo: 'grave', musha: 'camp', sohei: 'torii', shinobi: 'castle', okappiki: 'town', ryukyu: 'river', kusari: 'waste', kage: 'grave', rokuro: 'town', karakasa: 'bamboo', tsuchi: 'bamboo', rikishi: 'town', umibozu: 'river', maihime: 'snow', ittan: 'grave', jizo: 'snow', gama: 'river', karakuri: 'dojo', ungai: 'torii', gantetsu: 'castle', gensai: 'river', hakuzo: 'grave', sayo: 'bamboo', osumi: 'snow', shura: 'castle', enkai: 'torii', soju: 'town', kurogane: 'castle', ofumi: 'town', tsukumo: 'town', senryo: 'town', ronin: 'waste' };
const bgs = {};
function scene(n, moon) {
  if (n.includes('#')) return bgs[n] || (bgs[n] = hourScene(...n.split('#')));
  const k = n + (moon ? '*' : ''); if (bgs[k]) return bgs[k]; const c = mk(VW, VH), g = c.getContext('2d'), over = moon && { grave: [84, 44], river: [237, 48], town: [158, 46] }[n];      // those three have a white moon to cover
  shade.moon = moon && !over ? n === 'torii' ? [288, 58] : [236, 58] : null; SCENES[n](g); if (over) redMoon(g, ...over); return bgs[k] = c;
}

/* moving bits: grass, water, crows, spirit fires, leaves, snow, embers */
function sceneLife(g, place, t, front) {
  const [n, w] = place.split('#'), r = seeded(99); if (w) hourLife(g, n, w, t, front);
  if (w && (n === 'torii' || n === 'snow' || n === 'castle' || n === 'waste' && w === 'snow')) return;
  const bird = (x, y, f, w) => { rect(g, K, x, y, w, 2); rect(g, K, x - w + 1, y - (f ? 2 : -1), w, 1); rect(g, K, x + w - 1, y - (f ? 2 : -1), w, 1) };
  if (n === 'waste') {
    if (front) for (let i = 0; i < 46; i++) { const x = i * 7.2 + r() * 5, h = 10 + r() * 15, sw = Math.sin(t / 34 + x / 40) * 4 + 3; for (let y = 0; y < h; y++) rect(g, K, x + sw * (y / h) * (y / h), 182 - y, 1, 1); for (let k = 0; k < 6; k++) rect(g, k % 3 ? L_ : W_, x + sw + k * .7, 178 - h + k, 2, 1) }
    else if (!w) for (let i = 0; i < 3; i++) bird((i * 130 + t * .12) % 360 - 20, 40 + i * 13, Math.floor(t / 14 + i) % 2, 3);
  }
  if (n === 'river' && !front) for (let i = 0; i < 26; i++) { const y = 108 + r() * 36, x = (r() * 340 + t * (.1 + r() * .2)) % 340 - 10; rect(g, i % 4 ? L_ : W_, x, y, 4 + r() * 9, 1) }
  if (n === 'grave') for (let i = 0; i < 3; i++) {
    if (!front) { if (!w) bird(330 - (i * 120 + t * .3) % 370, 52 + i * 11 + Math.sin(t / 30 + i) * 3, Math.floor(t / 9 + i) % 2, 5) }
    else { const x = 40 + i * 118 + Math.sin(t / 60 + i * 2) * 12, y = 92 + Math.sin(t / 38 + i) * 8, f = Math.floor(t / 8 + i) % 3; if (f < 2) { rect(g, R_, x, y, 3, 4); rect(g, R_, x + 1, y - 2 - f, 1, 2); rect(g, W_, x + 1, y + 1, 1, 2) } }
  }
  if (n === 'bamboo' && front) for (let i = 0; i < 12; i++) { const y = (r() * 190 + t * (.35 + r() * .3)) % 190, x = r() * 320 + Math.sin(t / 24 + i) * 9, c = L_; rect(g, c, x, y, 3, 1); rect(g, c, x + 1, y + 1, 1, 1) }
  if (n === 'torii' || n === 'snow') for (let i = 0; i < 34; i++) { const a = r(), b = r(), c = r(); if ((i % 2 === 1) !== !!front) continue; const x = a * 340 + Math.sin(t / 40 + i) * 8 - t * .15; rect(g, W_, ((x % 340) + 340) % 340 - 10, (b * 184 + t * (.3 + c * .4)) % 184, front ? 2 : 1, front ? 2 : 1) }
  if (n === 'castle') for (let i = 0; i < 26; i++) { const a = r(), b = r(), c = r(); if ((i % 3 === 0) !== !!front) continue; const s = c > .6 ? 2 : 1; rect(g, i % 5 ? R_ : W_, a * 320 + Math.sin(t / 20 + i * 2) * 6, 184 - (b * 184 + t * (.4 + c * .6)) % 184, s, s) }
}

/* ---------- dot text: the web font is snapped to pure on/off pixels so it stays crisp when enlarged ---------- */
const JP = '"DotGothic16",monospace', EN = '"Press Start 2P",monospace';
const glyphs = new Map();
function clearText() { glyphs.clear() }
/* arrows are drawn as dots, never taken from a font: some devices have no such letters and show an empty box */
const ARROW = { '◀': [8, (x, y) => x >= Math.abs(y) && x < 7], '▶': [8, (x, y) => x > 0 && 7 - x >= Math.abs(y)], '←': [16, (x, y) => x > 0 && x < 15 && (y === 0 || y === 1 || (x < 7 && (x - 1 === -y || x - 2 === -y || x - 1 === y - 1 || x - 2 === y - 1)))], '→': [16, (x, y) => ARROW['←'][1](15 - x, y)], '▼': [16, (x, y) => y > -5 && y < 5 && Math.abs(x - 7.5) < 5.5 - y] };
const parts = s => s.split(/([◀▶←→▼])/).filter(Boolean);
function textMask(s, col, font, size) {
  const key = font + col + s; let c = glyphs.get(key); if (c) return c;
  if (glyphs.size > 700) glyphs.clear();
  const t = mk(4, 4).getContext('2d'); t.font = size + 'px ' + font; const w = Math.max(1, Math.ceil(parts(s).reduce((a, p) => a + (ARROW[p] ? ARROW[p][0] : t.measureText(p).width), 0))), h = size + 4;
  c = mk(w, h); const g = c.getContext('2d', { willReadFrequently: true }); g.font = size + 'px ' + font; let at = 0;
  for (const q of parts(s)) { const A = ARROW[q]; if (A) { at = Math.round(at); for (let y = -8; y < 9; y++) for (let x = 0; x < A[0]; x++) if (A[1](x, y)) g.fillRect(at + x, y + size / 2, 1, 1); at += A[0] } else { g.fillText(q, at, size - (font === JP ? 2 : 0)); at += g.measureText(q).width } }
  const im = g.getImageData(0, 0, w, h), p = RGB[col];
  for (let i = 0; i < im.data.length; i += 4) { const on = im.data[i + 3] > 118; im.data[i] = p[0]; im.data[i + 1] = p[1]; im.data[i + 2] = p[2]; im.data[i + 3] = on ? 255 : 0 }
  g.putImageData(im, 0, 0); glyphs.set(key, c); return c;
}
/* o: a 0 left / .5 centre / 1 right, z zoom, e edge colour, f font. Returns the width drawn. */
function text(g, s, x, y, col = W_, o = {}) {
  s = String(s); const f = o.f || JP, size = f === EN ? 8 : 16, z = o.z || 1, c = textMask(s, col, f, size), w = c.width * z, X = Math.round(x - w * (o.a || 0)); y = Math.round(y);
  if (o.e) { const m = textMask(s, o.e, f, size); for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) g.drawImage(m, X + i * z, y + j * z, w, c.height * z) }
  g.drawImage(c, X, y, w, c.height * z); return w;
}

/* ---------- 筆の字: the letters of the title and of the last cut, written by hand for this game alone ----------
   One entry is one stroke, in the order it is written: { p: [[x, y, half the width], ...], a: the weight of the first touch, z: the weight where the brush stops, d: [from, to] the part where the ink runs low }, in a 48-dot square.
   The number of entries in s is the number of strokes of the letter. i: drops of ink */
const FUDE = {
  百: { s: [
    { p: [[2, 10.4, 1.7], [9, 9.4, 1.3], [24, 7, 1], [38, 4.4, 1.7], [45, 4.4, 1.9]], a: 2.9, z: 2.3, d: [.52, .95] },
    { p: [[26, 7, 1.7], [22.6, 12.4, 1.6], [15, 19.6, .4]] },
    { p: [[9.6, 17.4, 1.7], [10.6, 26, 2.2], [11.6, 36, 2.5], [12.6, 45, 2]], a: 2.4, z: 2.5 },
    { p: [[12, 18.6, .8], [24, 16.6, .9], [35, 15, 1.7], [38.4, 16.6, 3.4], [38.8, 23, 3.1], [38, 34, 3.5], [36.4, 44, 2.5], [32, 47.4, .4]], d: [.55, 1] },
    { p: [[14, 30, .7], [23, 29, .7], [31, 28, 1.2]] },
    { p: [[14.6, 41.4, .9], [24, 40.4, .8], [33, 39.6, 1.2]] }] },
  鬼: { s: [
    { p: [[26, -1, 2], [22, 4.6, 1.8], [15.6, 9.8, .4]], a: 2.6 },
    { p: [[7.6, 10.6, 1.5], [9.2, 17, 2], [11.4, 27, 1.4]], a: 2 },
    { p: [[9.6, 11.6, .7], [22, 10, .8], [33, 7.8, 1.4], [37, 8.8, 2.7], [36.4, 14, 2.3], [33.8, 26, 1]] },
    { p: [[12, 18.8, .6], [22, 17.6, .6], [33, 16.6, .7]] },
    { p: [[22.6, 10.6, 1.2], [22.2, 25, .9]] },
    { p: [[12, 27, .6], [22, 25.6, .6], [33, 24.8, .8]] },
    { p: [[17.4, 28, 1.6], [15.6, 34, 2.5], [10, 41.6, 2.4], [1, 48.6, .3]], a: 1.8, d: [.5, 1] },
    { p: [[25.4, 26.6, 1.5], [24.8, 35, 1.6], [26, 43, 2.3], [32.6, 47.4, 2.7], [41, 47.4, 3.2], [46.4, 43.6, 2], [47, 32.6, .3]], d: [.5, .86] },
    { p: [[36, 27.4, 1.4], [33, 32, .8], [30.8, 35.8, 1], [35, 35.8, .5], [39, 34.4, .5]] },
    { p: [[38, 30.4, .4], [40.6, 34, 1.3], [42, 36.8, 1.5]] }], i: [[-1.4, 45.6]] },
  斬: { s: [
    { p: [[3, 9, 1.1], [11, 7.4, .8], [20, 5.4, 1.3]], a: 1.9, z: 1.7 },
    { p: [[3.6, 14.4, 1.1], [4.6, 20, 1.5], [5.8, 29.4, .9]], a: 1.6 },
    { p: [[5, 14.8, .6], [12, 13.4, .6], [17.6, 12.2, 1], [20, 13.2, 2], [19.8, 18, 1.7], [18.6, 29, .8]] },
    { p: [[7, 21.6, .6], [17, 20.2, .6]] },
    { p: [[7, 28.8, .6], [17, 27.6, .7]] },
    { p: [[-1.6, 38.6, 1.5], [6, 36.8, 1.1], [14, 35, .9], [24, 32.6, 1.5]], a: 2.5, z: 1.7 },
    { p: [[12.8, 0, 1.9], [12.4, 10, 1.4], [12.4, 30, 1.6], [12.2, 41, 1.6], [11.4, 48.6, .3]], a: 2.3 },
    { p: [[46, .4, 2.4], [39.4, 5.6, 2], [28.6, 10.6, .4]], a: 3 },
    { p: [[28.6, 9.6, 1.6], [30.2, 17, 2], [29.4, 28, 2.4], [26.4, 38, 2.1], [18.6, 48.6, .3]], a: 1.8, d: [.5, 1] },
    { p: [[32, 22.4, 1], [39, 20.6, .9], [48, 18, 1.9]], a: 1.5, z: 2.3 },
    { p: [[40, 21.6, 2], [40.8, 31, 2.7], [40.4, 41, 2.6], [39.4, 49.6, .3]], a: 2.3, d: [.5, 1] }], i: [[50.6, 24]] },
  刀: { s: [
    { p: [[4, 13, 1.9], [13, 11.6, 1.2], [26, 9, 1.2], [34, 7.4, 2], [39.4, 8.8, 4.2], [40, 14, 3.6], [38.8, 26, 3.4], [35.6, 38, 3.8], [31.6, 44.6, 3], [27, 41.4, 1], [22.4, 36, .3]], a: 3, d: [.5, .78] },
    { p: [[21.8, 11.4, 1.5], [20.6, 20, 2.4], [15.6, 31, 3.2], [8, 41, 2.4], [-2, 48.8, .3]], a: 1.8, d: [.5, 1] }] },
  帖: { s: [
    { p: [[2.6, 15.6, 1.4], [3.6, 22, 1.8], [4.2, 36, .8]], a: 1.9 },
    { p: [[3.6, 16, .7], [11, 14.6, .7], [16.6, 13.2, 1.1], [19.6, 14.4, 2.2], [19.8, 22, 1.8], [19.4, 33, 2], [17.4, 35.6, 1.3], [13.6, 32, .3]] },
    { p: [[11.4, 1.6, 2], [11.6, 12, 1.5], [11.6, 33, 1.9], [11.4, 42, 1.7], [10.6, 51, .3]], a: 2.5, d: [.55, 1] },
    { p: [[33, 3, 2], [33.8, 11, 1.8], [33.2, 23, 1.6]], a: 2.7 },
    { p: [[35, 13.6, .8], [40, 12.6, .8], [47, 11, 1.8]], z: 2.1 },
    { p: [[23.6, 26, 1.5], [25, 33, 2.3], [26.6, 46, 1.9]], a: 2, z: 2.2 },
    { p: [[25.4, 26.4, .7], [34, 24.4, .8], [41, 22.6, 1.5], [44.6, 24.2, 2.9], [44.6, 33, 2.8], [42.6, 46.6, 1.9]], z: 2.1, d: [.6, 1] },
    { p: [[28, 42.4, .7], [35, 41.2, .7], [40, 40.6, 1]] }], i: [[15.4, 47.6]] },
  無: { s: [
    { p: [[14.4, -.6, 2], [10.6, 6, 1.7], [1.4, 13.6, .3]], a: 2.6 },
    { p: [[10, 9, 1], [24, 7, .7], [40, 4.4, 1.6]], a: 1.6, z: 1.9 },
    { p: [[-2, 21, 1.7], [8, 19.4, 1.1], [24, 17.2, .8], [40, 15.4, 1.5], [49, 15, 2]], a: 2.6, z: 1.8, d: [.6, 1] },
    { p: [[11.6, 9.4, 1.4], [12.8, 30, .9]] }, { p: [[19.6, 8.4, .8], [20, 29.4, .8]] }, { p: [[27.4, 7.6, 1.1], [27.2, 28.6, .8]] }, { p: [[36.2, 6.4, 1.9], [35, 28, 1.1]] },
    { p: [[3, 32, 1.4], [23, 29.8, .8], [44, 27.4, 1.9]], a: 2.1, z: 2.2 },
    { p: [[9.6, 35, .4], [7.4, 40, 1.9], [2.6, 45, 2.5]] }, { p: [[17, 37, .4], [18.8, 41, 1.5], [19.4, 44, 1.8]] }, { p: [[27, 36, .4], [29.4, 40.4, 1.5], [30.6, 43.4, 1.8]] }, { p: [[36.6, 34, .5], [41, 39, 2.3], [45, 44, 2.9]] }],
    i: [[51.4, 19.6]] },
  /* the reading under the title, in squares of 17 dots; the small ones in 12 */
  ひ: { s: [{ p: [[.6, 4.8, 0.8], [3.6, 4.4, 0.56], [6.6, 3, 0.72], [4.2, 7, 0.72], [2.6, 11, 1.2], [4.4, 15, 1.38], [8, 15.6, 1.29], [11.2, 12.4, 0.88], [12.4, 7.4, 0.64], [12.4, 2.8, 0.64], [13.6, 6.6, 0.8], [17, 10.4, 0.88]] }] },
  ゃ: { s: [{ p: [[0, 6.6, 0.8], [4, 4.8, 0.56], [8.6, 3.4, 0.72], [11.2, 5, 0.8], [10.2, 7.6, 0.72], [7.8, 8.6, 0.32]] }, { p: [[6, 0, 0.64], [7.6, 1.6, 0.72]] }, { p: [[2.2, 1.4, 0.64], [4.2, 6.4, 0.64], [6.8, 12.4, 1.1]] }] },
  っ: { s: [{ p: [[0, 5, 0.88], [4, 3.2, 0.56], [8.4, 2.6, 0.8], [11.2, 4.8, 1.2], [10, 8.4, 0.88], [5.4, 11, 0.32]] }] },
  き: { s: [{ p: [[2.6, 4.4, 0.72], [8, 3.4, 0.56], [13.4, 1.8, 0.8]] }, { p: [[1.6, 8.2, 0.72], [8, 7, 0.56], [14.6, 5.2, 0.8]] }, { p: [[6, -.4, 0.72], [8.8, 5, 0.72], [12.6, 11.2, 1.2], [9.4, 10.4, 0.32]] }, { p: [[3.8, 11.6, 0.64], [3.2, 14.4, 0.88], [6.4, 16.6, 1.2], [12.4, 16.2, 0.8]] }] },
  ざ: { s: [{ p: [[.6, 6, 0.72], [6, 5, 0.56], [11.4, 3.6, 0.8]] }, { p: [[5, 0, 0.72], [7.6, 5.6, 0.72], [11.4, 11, 1.2], [8.2, 10.2, 0.32]] }, { p: [[2.6, 11, 0.64], [2, 14.2, 0.88], [5.2, 16.6, 1.2], [11, 16.2, 0.8]] }, { p: [[13.4, 0, 0.4], [14.6, 2, 0.8]] }, { p: [[16.4, -1.4, 0.4], [17.6, .6, 0.8]] }] },
  ん: { s: [{ p: [[8.4, .2, 1.1], [5.6, 6, 0.88], [1, 15.8, 1.1], [4.4, 10, 0.48], [7.2, 8.2, 0.64], [8.6, 10.6, 0.88], [9.2, 14.6, 1.2], [11.8, 15.6, 0.88], [16.4, 10.4, 0.32]] }] },
  と: { s: [{ p: [[4.4, .8, 0.88], [5.8, 4.4, 0.72], [7, 7.8, 0.56]] }, { p: [[14.2, 4, 0.8], [8, 7.2, 0.64], [3, 11.4, 1.1], [4, 15.2, 1.29], [9, 16.4, 1.2], [14.6, 15.8, 0.88]] }] },
  う: { s: [{ p: [[5.4, .2, 0.48], [8, 1.2, 0.8], [10.8, 2.6, 0.88]] }, { p: [[2, 7.4, 0.8], [7.6, 5.6, 0.64], [12.2, 6, 1.1], [12.8, 9.8, 1.29], [10.4, 13.8, 0.88], [5.4, 17.2, 0.32]] }] },
  ち: { s: [{ p: [[1, 4.6, 0.8], [7, 3.8, 0.56], [14.2, 2.2, 0.8]] }, { p: [[7.4, 0, 0.8], [5.6, 5.4, 0.72], [3, 11.6, 0.72], [6.4, 9, 0.48], [11, 7.8, 0.8], [14, 10.6, 1.29], [12, 14.4, 1.1], [6.4, 17.2, 0.32]] }] },
  ょ: { s: [{ p: [[6.4, 4.4, 0.64], [11, 3.4, 0.8]] }, { p: [[6.2, 0, 0.72], [6.2, 5, 0.64], [6.4, 10, 0.8], [4.2, 12, 0.8], [1.6, 10.8, 0.64], [4, 9, 0.48], [7.4, 10, 0.56], [11.4, 12.4, 0.8]] }] },
  念: { s: [
    { p: [[24.4, -.6, 2.1], [20, 7, 2.1], [11.6, 15, 1.4], [-3, 22.6, .3]], a: 2.5, d: [.7, 1] },
    { p: [[23.6, 3, .6], [29, 10, 1.6], [38, 16.6, 3.4], [49.6, 20.4, .3]], d: [.78, 1] },
    { p: [[17, 15.6, .9], [29, 13.8, 1.1]], a: 1.2 },
    { p: [[12.6, 23, 1], [22, 21.6, .7], [29.6, 20, 1.2], [32.6, 21, 1.9], [30.4, 25, 1], [26, 28.8, .3]], a: 1.4 },
    { p: [[8.6, 32, .4], [6.8, 37, 1.7], [2.6, 42.6, 2.4]] },
    { p: [[15, 31, .8], [15.2, 37, 1.5], [18, 43, 2.3], [25, 46.2, 3], [33, 45.6, 3.2], [37.6, 42, 1.7], [37.4, 34, .3]], d: [.4, .8] },
    { p: [[22.8, 33.4, .4], [25.2, 36.6, 1.4], [26.6, 39, 1.7]] },
    { p: [[37, 28, .4], [41.6, 33, 1.9], [45.4, 38.6, 2.8]] }],
    i: [[-4, 26]] },
};
/* one letter, k times its size (or [wider, taller]; the brush itself stays as thick as the smaller of the two): [the letter, the letter before any ink ran dry, the margin round it].
   The brush comes down at a slant (the first touch has a corner, up and to the left), swells where it rests, and where it is quick and dry its hairs part and leave long streaks along the stroke */
const fudes = new Map();
function fudeOf(ch, col, size = 1) {
  const [kx, ky] = [].concat(size, size), k = Math.min(kx, ky);
  const key = ch + col + '/' + size; let c = fudes.get(key); if (c) return c; const O = 16, S = Math.ceil(48 * Math.max(kx, ky)) + O * 2, ink = new Pix(S, S, O, O), full = new Pix(S, S, O, O), r = seeded(ch.charCodeAt(ch.length - 1) + 3), M = FUDE[ch];
  const lay = (x, y) => { ink.set(x, y, col); full.set(x, y, col) }, near = [];
  for (const { p, a, z, d } of M.s) {
    const q = p.map(([x, y, w]) => [x * kx, y * ky, (w + Math.max(0, w - 1.3) * .45) * k * (M.b ? k > .5 ? M.b : M.t : 1)]), at = (a, b, c, d, u) => .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u), line = [];
    for (let i = 0; i + 1 < q.length; i++) { const w = [q[Math.max(0, i - 1)], q[i], q[i + 1], q[Math.min(q.length - 1, i + 2)]], n = Math.ceil(Math.hypot(w[2][0] - w[1][0], w[2][1] - w[1][1]) * 3) || 1; for (let j = 0; j < n; j++) line.push([at(w[0][0], w[1][0], w[2][0], w[3][0], j / n), at(w[0][1], w[1][1], w[2][1], w[3][1], j / n), w[1][2] + (w[2][2] - w[1][2]) * j / n]) } line.push(q[q.length - 1].slice()); line.forEach((v, n) => { const i = n / 3 / k, j = (line.length - 1 - n) / 3 / k; if (a) v[2] = Math.max(v[2], a * k * (.92 - i / 9)); if (z) v[2] = Math.max(v[2], z * k * (.92 - j / 8)) });
    const N = line.length, tan = n => { const [x1, y1] = line[Math.min(N - 1, n + 3)], [x0, y0] = line[Math.max(0, n - 3)], l = Math.hypot(x1 - x0, y1 - y0) || 1; return [(x1 - x0) / l, (y1 - y0) / l] }, wob = [r() * 6, r() * 6];
    /* hairs: each runs dry at its own moment, and stays dry */
    let wet = 0; const hair = Array.from({ length: 24 }, () => { const o = wet > 1 || wet >= 0 && r() < .5; wet = o ? -1 : wet < 0 ? r() < .3 ? 0 : 1 : wet + 1; return o ? [r() ** 1.5 * .75, r() < .3 ? .6 + r() * .3 : 2, r() < .5 ? .2 + r() * .4 : 0] : [r() < .3 ? .86 : 2, 2, 0] });
    const lim = i => [Math.max(-O, Math.floor(Math.min(...line.map(v => v[i] - v[2]))) - 2), Math.min(S - O - 1, Math.ceil(Math.max(...line.map(v => v[i] + v[2]))) + 2)], [xa, xb] = lim(0), [ya, yb] = lim(1);
    /* the nearest part of the stroke for every dot, by walking along the stroke once */
    const W = xb - xa + 1, top = new Float64Array(Math.max(0, W * (yb - ya + 1))).fill(-1e9), who = new Int32Array(top.length);
    for (let n = 0; n < N; n++) { const [x, y, w] = line[n], b = w + 1.01; for (let Y = Math.max(ya, Math.ceil(y - b)); Y <= Math.min(yb, y + b); Y++) for (let X = Math.max(xa, Math.ceil(x - b)); X <= Math.min(xb, x + b); X++) { const e = w - Math.hypot(X - x, Y - y), i = (Y - ya) * W + X - xa; if (e > top[i]) { top[i] = e; who[i] = n } } }
    for (let Y = ya; Y <= yb; Y++) for (let X = xa; X <= xb; X++) {
      const best = top[(Y - ya) * W + X - xa], m = who[(Y - ya) * W + X - xa]; if (best < -1) continue;
      const [tx, ty] = tan(m), v = (X - line[m][0]) * -ty + (Y - line[m][1]) * tx, w = line[m][2], edge = w > 1.3 * k ? .3 * Math.sin(m / 9 + wob[v > 0 ? 1 : 0]) : 0; if (best + edge + .12 < 0 && !(w < .75 && best > -.5 + w * .3)) continue;
      full.set(X, Y, col); const u = m / (N - 1); if (d && u > d[0] && u < d[1]) { const f = (u - d[0]) / (d[1] - d[0]), h = hair[Math.round(v) + 12] || hair[0]; if (f > h[0] && f < h[1] && !(h[2] && Math.abs(f - h[0] - h[2]) < .05)) { near.push([X, Y]); continue } } ink.set(X, Y, col); near.push([X, Y, 1])
    }
    /* the first touch, and the place where it comes to rest */
    const dab = ([x, y], w, pts) => { for (const o of [ink, full]) o.poly(pts.map(([i, j]) => [x + i * w * k, y + j * w * k]), col) };
    if (a) dab(q[0], a, [[-1.1, -.95], [-.4, -1.05], [.6, -.5], [1.05, .4], [.6, 1], [-.35, .7]]); if (z) dab(q[q.length - 1], z, [[-.9, -.35], [-.1, -.95], [.6, -.6], [1.1, .25], [.55, .9], [-.4, .7]]);
  }
  for (const [n, [x, y]] of (M.i || []).entries()) { lay(x * kx, y * ky); if (!n) { lay(x * kx + 1, y * ky); lay(x * kx, y * ky + 1) } }
  c = [ink.canvas(), full.canvas([0, K, K, K, K, K]), O]; fudes.set(key, c); return c;
}
/* list: [letter, x, y, k] — the corner of its square and its size. All the black goes down first, so that no letter eats into its neighbour */
function brush(g, list, col = W_) {
  const l = list.map(([ch, x, y, k]) => [fudeOf(ch, col, k), Math.round(x), Math.round(y)]);
  for (const [[, m, o], x, y] of l) for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [-1, 1], [1, -1], [-1, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]) g.drawImage(m, x - o + a, y - o + b); for (const [[c, , o], x, y] of l) g.drawImage(c, x - o, y - o);
}

/* ---------- the words of a duel, by the same brush ----------
   Each letter in a 48-dot square, stroke by stroke in the order it is written: x y x y ... / the next stroke. ~ the brush leaves the paper as it goes (払い, はね); without it, it stops and rests */
const KAKI = {
  一: '3 25 24 23 45 22', 二: '9 13 24 12 39 11/3 39 24 37 45 37', 三: '7 9 24 8 41 7/10 23 24 22 38 21/3 41 24 39 45 39', 四: '6 11 8 40/6 11 41 8 39 39/18 11 17 20 10 29~/28 10 28 23 31 25 36 24/8 37 39 36',
  五: '8 9 24 8 40 7/22 8 17 42/10 24 35 22 32 42/3 43 24 41 46 41', 六: '23 2 25 11/3 18 24 15 45 14/17 24 12 35 4 44~/29 23 36 32 43 43', 七: '4 22 24 18 44 14/20 4 20 36 25 43 36 43 42 40 42 32~', 八: '18 10 14 27 3 43~/27 7 31 23 46 43~',
  九: '18 3 17 20 12 34 3 45~/6 17 31 13 29 35 33 43 42 43 45 33~', 十: '4 22 24 19 45 17/24 3 24 47', 本: '5 15 24 12 43 11/24 2 24 47/22 14 15 27 2 38~/25 14 33 26 46 36~/15 36 33 34', 目: '11 5 12 45/11 5 37 4 36 45/12 17 36 16/12 29 36 28/12 42 36 41',
  構: '1 14 17 12/9 2 9 47/9 14 6 24 0 33~/10 17 16 24/22 6 45 4/29 0 30 17/38 0 37 16/24 11 43 10/19 18 47 16/24 24 24 47/24 24 43 22 43 46 39 44~/33 17 33 37/25 30 42 29/18 38 48 36',
  最: '12 2 13 18/12 2 36 1 35 17/13 9 35 8/13 16 35 15/3 22 45 20/9 22 9 41/20 22 20 47/9 28 20 27/9 34 20 33/2 43 25 38/25 27 42 25 37 36 22 47~/27 30 34 39 47 46~',
  後: '12 2 8 9 2 15~/14 13 8 22 1 29~/9 23 9 47/30 1 21 11 31 13/37 8 20 23 40 21/35 17 42 25/27 24 22 33 15 38~/27 28 40 27 33 38 17 47~/25 32 34 41 47 46~', 太: '4 17 24 14 44 12/23 2 21 20 14 34 2 45~/24 16 32 32 46 44~/20 36 26 42',
  勝: '5 4 5 28 1 44~/5 4 17 3 17 43 12 41~/6 15 17 14/6 26 17 25/24 3 27 9/41 1 37 8/21 14 45 12/19 21 47 19/32 1 30 16 18 31~/35 20 47 30~/24 33 42 31 40 45 35 43~/32 26 30 37 21 47~',
  負: '19 1 14 9 7 15~/18 6 32 5 26 12/13 14 13 39/13 14 35 13 35 38/13 22 35 21/13 29 35 28/13 37 35 36/18 40 12 44 5 47~/29 40 41 47', 日: '11 6 12 44/11 6 37 5 36 44/12 24 36 23/12 42 36 41',
  没: '5 4 10 8/2 16 8 20/1 44 6 38 12 29~/22 4 21 14 15 21~/22 4 37 3 37 14 45 13/19 25 40 23 32 37 14 47~/21 27 30 38 47 46~', 弾: '3 5 16 4 16 14/4 14 16 13/4 14 2 25 16 24 15 42 9 41~/23 2 26 8/32 0 34 7/43 0 39 8/24 12 24 30/24 12 43 11 43 29/25 20 43 19/25 28 43 27/20 37 48 35/34 12 34 48',
  合: '23 1 15 12 2 22~/24 3 33 13 47 20~/15 21 33 20/12 29 13 46/12 29 36 28 35 45/13 43 35 42', 相: '1 15 20 13/11 2 11 47/11 15 7 26 0 35~/12 19 19 26/26 6 26 45/26 6 43 5 43 45/27 18 43 17/27 30 43 29/27 42 43 41', 打: '2 14 18 12/11 2 11 44 6 40~/1 31 19 25/22 10 46 8/35 9 35 44 28 40~',
  引: '5 6 21 5 21 17/6 17 21 16/6 17 4 29 20 28 19 44 12 42~/38 2 38 47', 寄: '24 0 24 5/5 8 4 16~/5 8 44 7 40 14/14 17 34 15/24 10 21 18 11 26~/26 18 36 24/2 29 46 27/11 34 11 43/11 34 26 33 26 42/12 41 26 40/37 28 37 46 31 43~',
  崩: '24 0 24 11/11 4 11 12 38 11/38 3 37 12/7 17 6 35 1 47~/7 17 21 16 21 45 17 43~/7 26 21 25/7 34 21 33/28 17 27 35 23 47~/28 17 43 16 43 45 38 43~/28 26 43 25/28 34 43 33', 砕: '2 8 20 6/12 7 8 20 1 32~/7 23 7 40/7 23 18 22 18 39/7 37 18 36/31 2 29 14 22 25~/24 11 39 9 38 20 45 21 46 16~/20 32 47 30/34 23 34 47',
  分: '18 3 13 15 2 26~/28 2 34 14 46 24~/11 25 35 23 33 44 26 41~/22 25 18 37 7 47~', 寸: '4 14 24 12 45 11/31 2 31 44 23 40~/13 22 19 30', 止: '25 3 25 42/26 20 41 19/11 16 11 42/2 44 24 42 46 42',
  通: '19 4 38 3 30 10/24 7 33 12/18 15 18 38/18 15 42 14 42 37 38 35~/19 22 42 21/19 29 42 28/30 14 30 37/4 5 10 10/3 20 11 19 8 28 10 37/2 43 10 38 22 44 47 45~', 月: '13 4 13 28 5 46~/13 4 36 3 36 44 28 41~/14 16 36 15/14 28 36 27',
  落: '3 7 45 5/15 1 16 11/33 0 31 11/5 15 10 19/2 25 7 29/2 46 7 40 12 33~/25 13 21 20 14 26~/24 17 39 16 31 26 14 36~/24 20 34 28 47 33~/22 35 22 47/22 35 38 34 37 46/22 45 37 44',
  続: '12 1 4 11 12 13/18 7 4 23 17 21/15 17 19 24/11 23 11 47/5 31 2 39/16 30 19 37/24 8 45 6/34 1 34 14/26 15 43 14/23 21 22 28~/23 21 47 20 44 27/31 27 28 39 20 47~/38 26 38 42 42 45 47 43 47 37~',
  血: '25 0 21 6 14 11~/9 14 10 42/9 14 39 13 38 42/19 14 20 41/29 14 29 41/2 44 24 42 47 42', 経: '12 1 4 11 12 13/18 7 4 23 17 21/15 17 19 24/11 23 11 47/5 31 2 39/16 30 19 37/25 5 43 4 36 15 22 24~/27 8 35 17 47 22~/26 31 44 30/35 23 35 44/22 45 48 44',
  終: '12 1 4 11 12 13/18 7 4 23 17 21/15 17 19 24/11 23 11 47/5 31 2 39/16 30 19 37/33 2 28 12 21 20~/31 7 43 6 36 19 22 31~/28 11 36 21 47 28~/32 30 38 34/29 39 39 46', 面: '3 5 24 4 45 3/24 5 20 12/7 13 8 46/7 13 41 12 40 46/18 13 18 43/30 13 30 43/19 23 30 22/19 32 30 31/8 44 40 43',
  下: '3 8 24 7 45 6/23 7 23 47/25 19 35 28', 空: '24 0 24 6/5 9 4 18~/5 9 44 8 40 16/17 13 14 22 5 29~/30 12 30 20 35 22 41 20/12 31 36 29/24 30 24 44/3 45 24 43 46 43', 夜: '23 1 25 7/3 12 45 10/14 13 9 25 1 35~/9 24 9 47/27 15 23 25 16 33~/27 19 42 18 34 35 16 47~/25 24 31 29/23 29 33 39 48 46~',
  喰: '2 12 3 32/2 12 13 11 13 31/3 30 13 29/31 0 25 9 15 17~/32 2 38 9 48 15~/31 10 31 15/23 17 41 16 40 31/24 24 40 23/24 30 40 29/23 17 23 44 33 39~/41 32 34 37~/28 32 36 41 47 46~', 怒: '13 0 9 14 19 24/20 6 14 18 3 26~/2 11 24 9/27 5 43 4 37 16 25 26~/29 8 36 18 47 25~/8 31 4 40/17 29 17 41 24 45 34 44 35 37~/24 28 28 34/38 30 45 39',
  影: '7 2 7 16/7 2 24 1 24 15/8 8 24 7/8 14 24 13/15 17 15 21/1 23 30 21/8 27 8 34/8 27 23 26 23 33/8 33 23 32/15 33 15 46 11 44~/8 37 3 43~/22 37 27 42/43 2 37 9 30 14~/45 15 38 24 31 29~/47 29 39 40 28 47~',
  早: '11 4 12 25/11 4 37 3 36 25/12 14 36 13/12 24 36 23/3 34 24 32 46 31/24 24 24 48', 光: '24 1 24 17/9 6 14 13/40 4 34 13/3 20 24 18 45 17/18 20 15 35 3 46~/29 19 29 40 34 44 44 43 45 34~', 呼: '3 13 4 32/3 13 14 12 14 31/4 30 14 29/42 2 32 6 20 8~/23 14 26 20/41 11 37 19/17 26 47 24/33 7 33 44 26 41~',
  吸: '2 13 3 32/2 13 13 12 13 31/3 30 13 29/22 6 40 5 36 17 43 17 36 33 18 47~/27 7 25 24 16 43~/27 18 34 33 47 45~', 遠: '18 6 42 4/30 0 30 11/15 13 46 11/21 17 21 24/21 17 39 16 39 23/21 23 39 22/30 23 25 30 14 36~/25 29 25 39 31 36~/38 26 33 31~/30 29 36 35 45 38~/4 5 10 10/3 20 11 19 8 28 10 37/2 43 10 38 22 44 47 45~',
  外: '12 2 9 14 2 25~/11 10 23 9 17 28 3 45~/10 19 17 26/34 2 34 47/35 18 45 27', 守: '24 0 24 6/5 10 4 18~/5 10 44 9 40 17/7 25 43 23/30 17 30 44 22 41~/15 31 20 37', 受: '39 1 25 4 10 5~/10 9 13 15/23 8 25 14/39 7 34 14/5 18 4 26~/5 18 45 17 41 24/12 28 35 27 28 39 6 47~/15 31 27 41 46 47~',
  達: '17 7 40 5/29 0 29 13/14 14 46 12/22 15 25 19/37 14 34 19/18 22 43 21/20 28 41 27/15 35 46 34/30 19 30 41/4 5 10 10/3 20 11 19 8 28 10 37/2 43 10 38 22 44 47 45~', 成: '8 13 7 29 2 45~/8 13 44 11/9 24 20 23 19 38 13 36~/27 1 31 22 43 42 47 35~/41 20 35 34 23 45~/36 2 42 7', 惜: '4 15 2 25/16 12 19 18/10 1 10 48/22 10 46 8/29 3 29 19/39 2 39 18/19 20 48 18/25 27 25 46/25 27 42 26 42 45/26 35 42 34/26 44 42 43',
  え: '22 3 28 7/10 17 33 14 22 28 6 44 20 31 25 32 27 42 43 42', い: '8 9 8 26 13 38 19 31~/35 12 41 20 42 31', ざ: '7 16 22 14 34 11/17 2 23 17 34 32 26 30~/11 31 9 40 19 46 35 45/37 2 40 7/43 0 46 5', の: '25 10 22 26 10 39 4 27 14 13 30 8 44 20 41 35 27 44~', ち: '6 13 24 11 40 7/21 1 17 17 10 31 21 25 35 25 40 34 33 43 19 47~',
  か: '5 16 22 12 30 15 28 33 21 43 17 37~/18 3 14 22 5 41~/37 11 42 18 45 26', ら: '19 2 26 5 31 8/13 13 10 30 22 23 34 24 37 34 30 43 17 47~', め: '11 9 15 24 23 38/31 5 27 22 16 37 6 39 6 27 18 15 33 14 43 25 40 36 29 44~', た: '5 13 16 12 28 9/17 2 13 22 4 44~/26 22 34 20 41 21/25 35 25 42 33 44 45 43', き: '9 12 24 10 38 6/7 23 24 20 41 16/18 1 25 16 35 32 27 29~/12 32 10 40 20 46 35 45',
  せ: '3 20 24 17 45 14/33 3 33 19 30 29 26 25~/14 6 13 26 15 40 26 43 39 42', し: '15 4 14 22 16 38 26 44 36 39 42 30~', け: '9 4 6 24 10 42 13 34~/21 15 32 14 43 11/35 2 36 22 32 37 23 46~', こ: '11 9 23 9 35 8 29 14~/8 30 9 40 22 43 40 41', は: '9 4 6 24 10 43 13 35~/20 15 32 14 43 12/33 2 34 22 32 40 22 44 20 36 31 34 44 43',
  さ: '7 15 23 13 40 9/19 1 26 17 36 32 27 30~/11 31 9 40 20 46 36 45', ぬ: '9 10 13 24 21 37/28 5 24 22 14 37 5 38 6 26 18 14 33 14 42 26 38 40 28 42 29 34 37 34 46 43', る: '12 7 32 5 20 20 7 33 21 24 35 24 40 34 32 44 21 43 21 36 29 37', く: '31 3 22 13 11 23 22 33 33 45', ど: '13 4 15 13 18 21/35 14 20 22 9 33 14 43 36 44/37 3 40 8/43 0 46 5',
  れ: '12 2 12 24 12 47/2 14 14 11 11 22 1 38~/12 22 25 11 32 14 30 34 35 43 46 36~', が: '4 17 21 13 28 16 26 33 19 43 15 37~/16 4 12 22 3 41~/34 14 39 20 42 28/37 3 40 8/43 0 46 5', ま: '9 12 24 11 40 9/11 23 24 22 38 20/24 1 25 20 25 38 16 45 9 39 18 34 30 37 42 44', と: '13 4 16 13 19 21/40 12 22 21 9 33 14 44 40 44',
  も: '24 2 20 20 19 36 26 45 37 42 41 30~/9 15 22 16 34 14/7 27 20 28 34 26', う: '15 1 23 4 31 6/6 19 22 14 35 16 37 26 29 38 15 47~', よ: '24 14 33 13 42 11/24 2 24 20 24 37 16 44 7 38 16 33 30 37 43 45', で: '5 10 22 9 43 6 28 17 22 30 29 41 39 44/37 17 40 22/43 14 46 19', す: '4 12 24 10 45 8/27 1 28 17 27 27 20 28 19 20 28 20 29 32 19 46~',
  ぎ: '7 14 20 12 33 8/5 24 20 21 36 18/15 3 22 17 32 33 24 30~/10 33 8 41 18 47 32 46/38 2 41 7/44 0 47 5', だ: '4 13 14 12 25 9/15 2 11 22 3 44~/23 22 31 20 38 21/22 35 22 42 30 44 42 43/35 4 38 9/42 1 45 6', ご: '10 12 22 12 34 11 28 17~/7 31 8 41 21 44 39 42/37 2 40 7/43 0 46 5', っ: '9 24 22 20 34 20 37 29 30 37 18 42~', て: '5 11 22 10 43 7 28 18 21 30 28 41 39 45',
  ひ: '4 13 18 9 10 22 9 34 18 43 29 38 34 23 34 9 38 20 46 30', お: '6 14 19 13 29 10/18 2 18 22 18 38 9 44 5 37 17 26 31 24 41 32 37 42 27 45~/36 9 43 17', そ: '12 5 32 4 20 14 6 23 24 20 43 18 28 25 22 36 29 44 38 45', あ: '8 11 22 10 35 7/20 2 19 20 23 38/32 17 25 32 12 41 6 33 17 23 33 21 42 31 36 41 26 46~',
  '？': '11 14 14 5 26 2 37 9 34 19 25 26 24 35/24 43 25 45', '！': '24 3 24 31/24 42 25 45', '。': '8 38 4 42 8 46 12 42 8 38',
};
/* from those lines to strokes with weight: many strokes, thinner ones. A bar runs lighter than a post, a corner is pressed, and a dot swells as it is put down */
for (const [ch, v] of Object.entries(KAKI)) {
  const kana = ch < '一' || ch > '龠', l = v.split('/'), w = kana ? 2.5 : Math.max(1.15, 2.9 - l.length * .125);
  FUDE['*' + ch] = { b: kana ? 1.08 : 1.1 + Math.max(0, Math.min(6, l.length - 7)) * .06, t: kana ? .88 : l.length < 8 ? .72 : .95, s: l.map(s => {
    const go = s.endsWith('~'), n = s.replace('~', '').split(' ').map(Number), q = []; for (let i = 0; i < n.length; i += 2) q.push([n[i], n[i + 1]]); const len = q.reduce((a, p, i) => i ? a + Math.hypot(p[0] - q[i - 1][0], p[1] - q[i - 1][1]) : 0, 0), p = [];
    if (len < 11 && !go) return { p: [[...q[0], w * .4], [...q[q.length - 1], w * 1.35]] };
    q.forEach(([x, y], i) => {
      const a = q[i - 1], b = q[i + 1], flat = b ? Math.abs(b[0] - x) > Math.abs(b[1] - y) * 1.6 : a && Math.abs(x - a[0]) > Math.abs(y - a[1]) * 1.6, z = !b ? go ? .3 : w * (flat ? 1 : 1.05) : w * (flat ? .72 : 1);
      if (!kana && a && b) { const la = Math.hypot(x - a[0], y - a[1]), lb = Math.hypot(b[0] - x, b[1] - y); if (((x - a[0]) * (b[0] - x) + (y - a[1]) * (b[1] - y)) / la / lb < .5) { const u = Math.min(2.4, la / 3) / la, t = Math.min(2.4, lb / 3) / lb; p.push([x + (a[0] - x) * u, y + (a[1] - y) * u, w * .85], [x, y, w * 1.25], [x + (b[0] - x) * t, y + (b[1] - y) * t, w * 1.05]); return } }
      p.push([x, y, z])
    });
    return { p, a: w * 1.2, ...(go || kana ? {} : { z: w * 1.12 }), ...(!kana && len > 30 && l.length < 7 ? { d: go ? [.6, 1] : [.55, .9] } : {}) } }) };
}
/* how wide and how tall each one is written, and where it sits, so that it fills the square just as the same letter of the font does */
const FIT = Object.fromEntries('一0.97,0.94,0,-0.01 二0.97,1.03,0,-0.02 三0.97,1.12,0,-0.09 四1.11,1.2,-0.07,-0.1 五0.94,1.08,0,-0.08 六0.97,1.01,0,0.02 七1.04,0.97,-0.03,-0.01 八1.14,1.16,-0.1,-0.09 九1.07,1.03,-0.07,-0.04 十0.97,0.94,0,-0.01 本1.04,0.94,-0.03,-0.01 目1.3,0.97,-0.18,-0.01 構0.97,0.94,-0.03,0.02 最1,0.91,-0.03,0.02 後1,0.91,-0.03,0.02 太1.04,1.04,-0.03,-0.01 勝1.03,0.97,-0.06,-0.01 負1.24,1,-0.12,-0.04 日1.34,1,-0.18,-0.01 没0.97,0.97,0.03,-0.01 弾0.97,0.94,-0.03,-0.01 合1.04,0.94,-0.03,0.02 相1.07,0.94,0,-0.01 打0.94,0.97,0.03,-0.01 引1.01,0.94,0.03,-0.01 寄0.97,0.97,0,-0.01 崩1.07,0.97,-0.04,-0.01 砕1,0.94,-0.03,-0.01 分1.04,0.97,-0.03,-0.01 寸1,0.91,-0.03,0.02 止0.94,0.94,0.03,-0.01 通0.97,1.04,0,-0.01 月1.19,0.94,-0.06,0.02 落0.97,0.94,0,0.02 続1,0.97,-0.03,-0.01 血0.94,0.91,0,0.02 経0.97,0.97,-0.03,-0.01 終1,0.91,-0.03,0.02 面1,1,0,-0.04 下0.97,1,0,-0.08 空0.97,0.94,0,-0.01 夜0.97,0.94,0,-0.01 喰1,1,-0.03,-0.01 怒1.03,0.97,0,0.02 影0.97,0.97,0,-0.01 早0.97,0.91,0,-0.01 光1,0.97,0,0.02 呼0.94,1.03,0,-0.04 吸0.97,1.04,0,-0.04 遠0.97,1,0,0.02 外1,0.91,-0.03,0.02 守1.07,0.97,-0.07,-0.01 受1.01,1.03,-0.07,-0.04 達0.97,1,0,0.02 成1.07,1,-0.03,0.02 惜0.94,0.94,0,-0.01 え0.94,0.97,0,-0.04 い1.19,1.11,-0.11,-0.04 ざ1.04,0.91,-0.1,-0.01 の1,1.13,-0.03,-0.06 ち1.01,0.88,-0.01,0.02 か1,0.97,-0.03,-0.04 ら1.3,0.91,-0.15,-0.01 め1.04,1.07,-0.03,-0.02 た0.94,0.94,-0.03,-0.01 き1.05,0.91,-0.04,-0.01 せ0.97,0.97,0,-0.01 し1.36,0.97,-0.29,-0.05 け1.01,0.94,-0.07,0.05 こ1.09,1.06,-0.08,-0.05 は1.04,0.88,-0.1,0.05 さ1.05,0.88,-0.04,0.02 ぬ1,0.97,-0.06,-0.05 る1.09,0.91,-0.05,0.02 く1.3,0.97,-0.1,-0.01 ど1.11,0.94,-0.16,-0.01 れ1,0.91,0,0.02 が0.97,0.97,-0.03,-0.04 ま1.05,0.97,-0.07,-0.01 と1.1,0.97,-0.05,-0.08 も1.29,1.03,-0.13,-0.04 う1.14,0.88,-0.02,0.02 よ1.09,0.88,-0.14,0.02 で0.97,0.94,-0.03,-0.01 す1,0.97,-0.03,0.02 ぎ0.94,0.88,-0.03,-0.02 だ0.97,0.94,-0.03,-0.01 ご1.04,0.97,-0.1,-0.04 っ1.2,1.12,-0.1,-0.06 て1.11,0.94,-0.07,-0.04 ひ1,1.09,-0.03,-0.09 お1.07,0.97,-0.07,0.02 そ1.16,1,-0.08,-0.04 あ1.11,1,-0.07,-0.01 ？1.35,0.88,-0.19,-0.02 ！0.94,0.88,0,-0.01'.split(' ').map(s => [s[0], s.slice(1).split(',').map(Number)]));
const kaku = s => [...s].every(c => c === '　' || FUDE['*' + c] || c > '一' && FUDE[c]);
/* a word by the brush, in the same place and as large as the letters of the font would be */
function fude(g, s, x, y, col = W_, o = {}) {
  if (!kaku(s)) return text(g, s, x, y, col, { e: K, ...o }); const k = 16 * (o.z || 1), l = [...s], X = x - l.length * k * (o.a == null ? .5 : o.a);
  brush(g, l.map((c, i) => { const [a, b, u, v] = FIT[c] || [.98, .98, 0, 0]; return [FUDE['*' + c] ? '*' + c : c, X + (i + u) * k, y + v * k, [a * k / 48, b * k / 48]] }).filter(q => q[0] !== '　'), col);
}

/* ---------- 六文屋: a 化け狸 who walks the night with a shop on his back ---------- */
const peddler = { f: new Map() };
/* mouth 0 shut, 1 open; blink; wv 0..3 for the tail and the hand he holds out */
function tanuki(mouth, blink, wv) {
  const key = mouth + '' + blink + wv; let c = peddler.f.get(key); if (c) return c;
  const b = new Pix(118, 98), u = [0, 1, 2, 1][wv], P = (fn, c, z, a) => b.part(fn, c, z || 0, a || .3);
  /* a thick tail, dark at the end */
  P(t => { t.cap(38, 84, 22, 84, 5, 8, 9); t.cap(22, 84, 12, 72 - u, 8, 8, 9); t.cap(12, 72 - u, 12, 63 - u, 7, 3, 9) }, L_, D_); P(t => { t.cap(13, 70 - u, 12, 63 - u, 7, 3, 9) }, D_, K, .25);
  /* the load: blades, a rolled umbrella, a chest of drawers, a mask */
  b.part(t => t.line(30, 30, 20, 4, 9, 1), W_); b.part(t => t.line(31, 32, 28, 24, 9, 1.4), R_); b.part(t => t.line(39, 28, 35, 1, 9, 1), W_); b.part(t => t.line(40, 30, 38, 20, 9, 1.4), D_); b.part(t => t.poly([[46, 26], [44, 2], [50, 2], [51, 26]], 9), R_); b.line(47, 4, 48, 24, W_);
  P(t => t.poly([[22, 27], [52, 27], [52, 72], [22, 72]], 9), D_, K, .2); for (const y of [38, 49, 60]) b.line(23, y, 51, y, L_); for (const y of [32, 43, 54]) { b.set(30, y, W_); b.set(31, y, W_) }
  b.part(t => t.cap(25, 45, 25, 50, 5, 4, 9), W_); b.set(23, 46, K); b.set(27, 46, K); b.line(24, 51, 26, 51, R_);
  /* feet, body, belly */
  P(t => { t.cap(48, 93, 55, 94, 4, 3, 9); t.cap(68, 93, 76, 94, 4, 3, 9) }, D_); P(t => { t.disc(61, 73, 20, 9); t.cap(60, 58, 60, 66, 13, 17, 9) }, L_, D_, .28); b.disc(66, 75, 14, W_); b.set(69, 80, D_); b.set(70, 80, D_);
  /* a red bib, with the straps of the load */
  b.part(t => t.poly([[53, 56], [74, 56], [77, 67], [65, 73], [52, 67]], 9), R_); b.line(55, 58, 73, 58, W_); b.disc(65, 65, 3.4, W_); b.set(65, 65, K); b.set(64, 65, K); b.set(65, 64, K); b.set(64, 64, K);
  P(t => { t.cap(47, 60, 41, 70, 4.6, 4.4, 9); t.cap(41, 70, 50, 78, 4.4, 4, 9) }, L_, D_); b.part(t => t.disc(51, 79, 3.6, 9), D_);
  /* head */
  b.part(t => { t.disc(46, 26, 5, 9); t.disc(74, 26, 5, 9) }, D_); b.disc(46, 27, 2, L_); b.disc(74, 27, 2, L_);
  P(t => { t.cap(53, 39, 68, 39, 14, 14, 9); t.cap(48, 45, 73, 45, 9, 9, 9) }, L_, D_, .16); b.poly([[56, 27], [66, 27], [62, 37], [60, 37]], W_);
  for (const x of [53, 70]) { b.disc(x, 40, 5.4, D_); if (blink) b.line(x - 2, 40, x + 3, 40, K); else { b.disc(x + 1, 39, 2.6, W_); b.disc(x + 2, 39, 1, K) } }
  b.disc(62, 48, 6.4, W_); b.part(t => t.cap(61, 44, 64, 44, 1.6, 1.6, 9), K); b.set(61, 43, L_);
  if (mouth) { b.disc(62, 51, 2.8, K); b.disc(62, 52, 1.6, R_) } else { b.line(58, 49, 60, 51, K); b.line(60, 51, 62, 49, K); b.line(62, 49, 65, 51, K); b.line(65, 51, 67, 49, K) }
  for (const s of [-1, 1]) for (const d of [0, 3]) b.line(62 + s * 10, 47 + d, 62 + s * 15, 46 + d * 1.6, K);
  /* the leaf he changes shape with */
  b.part(t => t.poly([[58, 25], [54, 18], [58, 12], [66, 9], [67, 17], [63, 24]], 9), R_); b.line(60, 25, 65, 12, K);
  /* the open hand */
  P(t => { t.cap(76, 62, 86, 69 - u * .5, 4.6, 4, 9); t.cap(86, 69 - u * .5, 95, 62 - u, 4, 3.4, 9) }, L_, D_, .2); b.part(t => { t.cap(96, 60 - u, 101, 59 - u, 3.2, 2, 9) }, D_);
  b.part(t => t.disc(99, 53 - u, 3.4, 9), W_); b.set(99, 53 - u, K); b.set(98, 53 - u, K); b.set(99, 52 - u, K); b.set(98, 52 - u, K);
  c = b.canvas(); if (peddler.f.size > 40) peddler.f.clear(); peddler.f.set(key, c); return c;
}
/* 目吉, who keeps the bowl at the 賭場: three eyes, one for each die. blink; mouth 0/1; up: the hand that has just thrown */
const gambler = { f: new Map() };
/* lo, hi: which way the two lower eyes and the third one look, -1 left, 1 right */
function mekichi(mouth, blink, up, lo = 0, hi = 0) {
  const key = [mouth, blink, up, lo, hi].join(); let c = gambler.f.get(key); if (c) return c;
  const b = new Pix(118, 98), P = (fn, c, z, a) => b.part(fn, c, z || 0, a || .3);
  /* sitting with one knee up; a dark robe with dice sewn on it, thrown off one shoulder */
  P(t => { t.poly([[18, 97], [26, 80], [46, 72], [78, 72], [98, 82], [104, 97]], 9) }, D_, K, .2);
  P(t => { t.cap(84, 90, 92, 70, 9, 8, 9); t.cap(92, 70, 98, 92, 8, 7, 9) }, D_, K, .2);
  P(t => t.poly([[40, 52], [74, 50], [82, 78], [78, 86], [38, 86], [34, 74]], 9), W_, L_, .22);      // the bare chest
  for (let y = 66; y < 84; y += 4) b.line(38, y, 80, y - 1, L_); b.part(t => t.poly([[37, 82], [81, 81], [82, 87], [36, 88]], 9), R_);      // bleached cloth wound round, a red sash
  P(t => t.poly([[28, 58], [44, 48], [56, 66], [44, 88], [22, 92]], 9), D_, K, .2); b.line(45, 49, 56, 66, W_); b.line(56, 66, 45, 87, W_);
  for (const [x, y, n] of [[33, 68, 5], [92, 82, 3], [30, 88, 1]]) { b.poly([[x - 4, y - 4], [x + 4, y - 4], [x + 4, y + 4], [x - 4, y + 4]], W_); for (const [i, j] of n === 5 ? [[-2, -2], [2, -2], [0, 0], [-2, 2], [2, 2]] : n === 3 ? [[-2, -2], [0, 0], [2, 2]] : [[0, 0]]) b.set(x + i, y + j, n === 1 ? R_ : K) }
  /* the hand on his knee, and the one that throws */
  P(t => { t.cap(30, 62, 24, 76, 6, 5, 9); t.cap(24, 76, 34, 86, 5, 4, 9) }, D_, K, .25); b.part(t => t.disc(36, 87, 4, 9), W_);
  if (up) { P(t => { t.cap(75, 56, 91, 60, 5.4, 4.4, 9); t.cap(91, 60, 102, 46, 4.4, 3.6, 9) }, W_, L_, .25); b.part(t => { t.disc(104, 42, 4, 9); t.cap(104, 40, 107, 35, 1.4, 1, 9); t.cap(101, 40, 101, 34, 1.4, 1, 9); t.cap(107, 43, 112, 41, 1.4, 1, 9) }, W_) }
  else { P(t => { t.cap(75, 56, 86, 68, 5.4, 4.6, 9); t.cap(86, 68, 97, 74, 4.6, 3.8, 9) }, W_, L_, .25); b.part(t => t.disc(100, 75, 4.4, 9), W_); b.line(99, 73, 103, 74, L_) }
  /* a bald round head with a twisted band across the crown */
  b.part(t => { t.cap(57, 44, 57, 54, 6, 6, 9) }, L_); b.part(t => { t.disc(38, 32, 4.4, 9); t.disc(80, 32, 4.4, 9) }, W_); b.set(38, 32, L_); b.set(80, 32, L_);
  P(t => { t.cap(56, 24, 62, 24, 18, 18, 9); t.cap(54, 36, 64, 36, 14, 14, 9) }, W_, L_, .12);
  P(t => t.poly([[41, 13], [59, 9], [78, 13], [80, 18], [59, 14], [39, 18]], 9), R_); for (let x = 43; x < 78; x += 5) b.line(x, 17 - (x > 48 && x < 70 ? 3 : 0), x + 2, 11, K); b.part(t => { t.poly([[78, 12], [87, 6], [86, 13]], 9); t.poly([[79, 15], [89, 16], [84, 20]], 9) }, R_);
  /* the third eye is the big one, and red */
  b.disc(60, 22, 5.4, K); b.disc(60, 22, 4.4, W_); if (blink) { b.disc(60, 22, 4.4, W_); b.line(56, 22, 64, 22, K) } else { const x = 60 + hi * 3; for (let j = -3; j < 4; j++) for (let i = -3; i < 4; i++) if (i * i + j * j < 8 && Math.hypot(x + i - 60, j) < 4.8) b.set(x + i, 22 + j, R_); b.set(x, 22, K); b.set(x + 1, 22, K); b.set(x, 23, K); b.set(x + 1, 23, K) }
  for (const x of [51, 69]) { b.line(x - 5, 28 + (x < 60 ? 0 : 1), x + 4, 29 - (x < 60 ? -1 : 1), K, 1); if (blink) b.line(x - 4, 34, x + 4, 34, K); else { b.disc(x, 34, 3.4, K); b.disc(x, 34, 2.4, W_); const u = x + lo * 2; b.set(u, 34, K); b.set(u + 1, 34, K); b.set(u, 35, K); b.set(u + 1, 35, K) } }
  b.line(60, 36, 62, 40, L_); b.line(59, 41, 63, 41, D_);
  if (mouth) { b.poly([[53, 44], [68, 43], [65, 49], [56, 49]], K); b.line(55, 45, 66, 44, W_) } else { b.line(53, 45, 66, 45, K); b.line(66, 45, 69, 43, K); b.line(66, 46, 77, 50, D_); b.line(77, 50, 79, 49, R_) }
  c = b.canvas(); gambler.f.set(key, c); return c;
}
/* the back room: a paper lantern, a wooden wall, a mat */
function den(g, x, y, t, talk, up, look) {
  if (!gambler.bg) { const c = gambler.bg = mk(118, 98), q = c.getContext('2d'); shade(q, 0, 0, 118, 98, (i, j) => Math.max(.04, .5 - Math.hypot(i - 16, (j - 24) * 1.1) / 120)); q.fillStyle = PAL[K]; for (const a of [32, 64, 96]) q.fillRect(a, 0, 1, 76); q.fillRect(0, 76, 118, 1); rect(q, L_, 0, 77, 118, 1);
    for (const [x, y] of [[8, 60], [44, 12], [76, 8], [106, 70], [84, 40]]) { rect(q, K, x, y, 1, 7); rect(q, K, x + 2, y + 3, 1, 5) }
    KIT(q, (b, P, box) => {
      box(91, 24, 30, 2, L_); b.line(94, 27, 94, 30, K); P(t => t.poly([[95, 12], [106, 5], [117, 12]], 9), D_); box(98, 13, 16, 10, L_); b.line(106, 14, 106, 22, K); b.line(100, 18, 104, 18, D_); b.line(108, 18, 112, 18, D_); b.line(93, 12, 119, 12, W_); for (const x of [98, 106, 114]) { b.line(x, 13, x - 1, 15, W_); b.line(x - 1, 15, x, 17, W_) }
      for (let i = 0; i < 4; i++) { box(97 + i * 5, 33, 3, 10, i === 1 ? R_ : L_); b.set(98 + i * 5, 35, K); b.line(98 + i * 5, 38, 98 + i * 5, 41, K) } b.line(95, 32, 118, 32, W_);
      box(8, 63, 4, 9, W_, L_); b.line(4, 73, 16, 73, L_, 1); b.line(4, 72, 16, 72, W_); P(t => t.cap(10, 75, 10, 90, 1, 1, 9), D_); P(t => t.poly([[3, 95], [17, 95], [13, 90], [7, 90]], 9), D_); b.line(9, 66, 9, 69, L_)
    }) }
  g.drawImage(gambler.bg, x, y); const s = OPT.calm ? 0 : Math.round(Math.sin(t / 60)); rect(g, L_, x + 14, y, 1, 8); rect(g, K, x + 4 + s, y + 7, 21, 30); rect(g, R_, x + 5 + s, y + 8, 19, 3); rect(g, W_, x + 5 + s, y + 11, 19, 22); rect(g, R_, x + 5 + s, y + 33, 19, 3); text(g, '賽', x + 7 + s, y + 14, K); tongue(g, x + 10, y + 61, 9, t);
  g.drawImage(mekichi(talk && t % 12 < 6 ? 1 : 0, !look && t % 170 < 7 ? 1 : 0, up ? 1 : 0, look ? look[0] : 0, look ? look[1] : 0), x, y);
}
/* what stands about in the houses. KIT draws on a Pix the size of the picture and lays it on the wall */
const KIT = (q, f) => { const b = new Pix(118, 98), P = (fn, c, z = 0, a = .3) => b.part(fn, c, z, a), box = (x, y, w, h, c, z = 0, a = .3) => P(t => t.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], 9), c, z, a); f(b, P, box); q.drawImage(b.canvas(), 0, 0) };
/* a flame that never keeps still: x is its middle, y its foot */
function tongue(g, x, y, h, t) { const k = OPT.calm ? 0 : Math.floor(t / 7) % 4, s = [0, 1, 0, -1][k], H = h + (k & 1); for (let j = 0; j < H; j++) { const w = j < 2 ? 1 : Math.max(0, Math.round((1 - j / H) * h * .34)); rect(g, R_, x - w + (j > H * .6 ? s : 0), y - j, w * 2 + 1, 1) } rect(g, W_, x, y - Math.round(h * .45), 1, Math.round(h * .4)) }
/* the woven cup of 丁半, mouth down; tilt lifts one side */
function cup(g, x, y) { const k = 'cup'; let c = kept.get(k); if (!c) { const b = new Pix(60, 52); const half = j => j < 14 ? 9 + Math.sqrt(Math.max(0, 1 - ((14 - j) / 11) ** 2)) * 9 : 18 + (j - 14) * .22;      // a deep round cup of split bamboo: the rings run round it, the light slides down the right
      b.part(t => { for (let j = 3; j < 46; j++) for (let i = 0; i < 60; i++) if (Math.abs(i - 29.5) <= half(j)) t.set(i, j, 9) }, (i, j) => { const u = (i - 29.5) / half(j), ring = Math.round(j + (1 - u * u) * 3) % 4 === 0, v = u < -.62 ? 0 : u < -.18 ? 1 : u < .42 ? 2 : u < .72 ? 3 : 2, d = (u > -.7 && u < -.62 || u > -.28 && u < -.18 || u > .34 && u < .42) && i + j & 1 ? 1 : 0; return [K, D_, L_, W_][Math.max(0, Math.min(3, v + d - (ring ? 1 : 0)))] });
      for (const j of [9, 41]) for (let i = 0; i < 60; i++) { const u = (i - 29.5) / half(j); if (Math.abs(u) <= 1) for (const k of [0, 1, 2]) b.set(i, j + k + (1 - u * u) * 3, k === 0 && u > .1 && u < .7 ? W_ : R_) } kept.set(k, c = b.canvas()) } g.drawImage(c, Math.round(x - 30), Math.round(y - 47)) }
/* the ten cards of おいちょかぶ, 30 by 46. Each picture has its number in it: one eye, two swords, three dumplings, a four-pointed star, five petals, six coins, seven stars, eight legs, nine tails; ten counts for nothing, a black night with a hat in it. 0 = the back */
function card(g, x, y, n) {
  const key = 'card' + n; let c = kept.get(key); if (!c) {
    const b = new Pix(32, 48), dark = n === 10; b.part(t => t.poly([[2, 1], [29, 1], [30, 2], [30, 45], [29, 46], [2, 46], [1, 45], [1, 2]], 9), dark ? K : W_); const X = 15.5, Y = 32, ring = (px, py, r, col) => { for (let a = 0; a < 40; a++) b.set(px + Math.cos(a * .157) * r, py + Math.sin(a * .157) * r, col) };
    for (let i = 3; i < 29; i++) { b.set(i, 3, dark ? D_ : L_); b.set(i, 44, dark ? D_ : L_) } for (let j = 3; j < 45; j++) { b.set(3, j, dark ? D_ : L_); b.set(28, j, dark ? D_ : L_) }
    if (!n) { for (let j = 4; j < 44; j++) for (let i = 4; i < 28; i++) b.set(i, j, (i + j) % 6 < 1 || (i - j + 90) % 6 < 1 ? K : R_); b.part(t => t.disc(X, 24, 7, 9), W_); b.part(t => t.disc(X, 24, 4, 9), R_); b.set(15, 24, K); b.set(16, 24, K) }
    if (n === 1) { b.part(t => t.poly([[5, Y], [11, Y - 6], [20, Y - 6], [26, Y], [20, Y + 6], [11, Y + 6]], 9), W_); b.disc(X, Y, 4.6, R_); b.disc(X, Y, 2, K); b.set(17, Y - 2, W_) }
    if (n === 2) for (const s of [-1, 1]) { b.line(X - s * 8, Y + 9, X + s * 8, Y - 9, K, 1.4); b.line(X - s * 4, Y + 4.5, X + s * 8, Y - 9, L_, .5); b.line(X - s * 8, Y + 9, X - s * 5, Y + 5.6, R_, 1.2) }
    if (n === 3) { b.line(X, Y - 11, X, Y + 11, K); [[-7, R_], [0, L_], [7, D_]].forEach(([d, q]) => { b.part(t => t.disc(X, Y + d, 3.6, 9), q); b.set(17, Y + d - 2, W_) }) }
    if (n === 4) { b.part(t => { for (let k = 0; k < 4; k++) { const a = k * 1.571 - 1.571; t.poly([[X + Math.cos(a) * 11, Y + Math.sin(a) * 11], [X + Math.cos(a + .785) * 4, Y + Math.sin(a + .785) * 4], [X, Y], [X + Math.cos(a - .785) * 4, Y + Math.sin(a - .785) * 4]], 9) } }, (i, j) => (i - X) * (j - Y) > 0 ? D_ : L_); b.disc(X, Y, 2, R_) }
    if (n === 5) { for (let k = 0; k < 5; k++) { const a = k * 1.257 - 1.571; b.part(t => t.disc(X + Math.cos(a) * 6.4, Y + Math.sin(a) * 6.4, 4, 9), R_) } b.disc(X, Y, 2.6, W_); b.disc(X, Y, 1, K) }
    if (n === 6) for (let k = 0; k < 6; k++) { const px = 9 + k % 3 * 6.7, py = Y - 5 + Math.floor(k / 3) * 9; b.disc(px, py, 3, D_); b.disc(px, py, 2, L_); b.set(px, py, K) }
    if (n === 7) { const s = [[6, 23], [11, 24], [15, 28], [18, 32], [17, 38], [24, 40], [26, 33]]; s.slice(1).forEach(([px, py], k) => b.line(s[k][0], s[k][1], px, py, L_)); s.forEach(([px, py], k) => { b.disc(px, py, 1.7, k === 3 ? R_ : K) }) }
    if (n === 8) { for (const s of [-1, 1]) for (const [ky, ey, fy] of [[-2, -8, -4], [-1, -4, 1], [1, 2, 7], [2, 6, 11]]) { b.line(X + s * 2, Y + ky, X + s * 8, Y + ey, K); b.line(X + s * 8, Y + ey, X + s * 11, Y + fy, K) } b.disc(X, Y + 2, 4.4, K); b.disc(X, Y - 4, 2.4, K); b.line(X - 1, Y + 1, X + 1, Y + 1, R_); b.line(X, Y, X, Y + 4, R_); b.set(14, Y - 5, R_); b.set(17, Y - 5, R_) }
    if (n === 9) { for (let k = 0; k < 9; k++) { const a = -Math.PI + .1 + k * .368; b.line(X, Y + 4, X + Math.cos(a) * 9, Y + 4 + Math.sin(a) * 13, K, 1.5); b.line(X, Y + 4, X + Math.cos(a) * 9, Y + 4 + Math.sin(a) * 13, L_, .5); b.disc(X + Math.cos(a) * 9, Y + 4 + Math.sin(a) * 13, 1.2, R_) } b.part(t => { t.poly([[X - 5, Y], [X - 5, Y - 5], [X - 1, Y - 1], [X + 1, Y - 1], [X + 5, Y - 5], [X + 5, Y], [X, Y + 10]], 9) }, W_); b.set(13, Y + 3, K); b.set(18, Y + 3, K); b.set(15, Y + 9, K); b.set(16, Y + 9, K) }
    if (dark) { b.disc(21, 26, 4, R_); b.part(t => t.poly([[5, Y + 5], [13, Y - 3], [16, Y - 3], [24, Y + 5]], 9), W_); b.line(8, Y + 4, 13, Y - 1, L_); b.line(12, Y + 9, 6, Y + 10, R_, 1); b.line(12, Y + 9, 19, Y + 9, D_, 1.2) }
    c = b.canvas(); kept.set(key, c) }
  g.drawImage(c, Math.round(x) - 1, Math.round(y) - 1); if (n) text(g, kan(n), Math.round(x) + 15, Math.round(y) + 3, n === 10 ? W_ : K, { a: .5 });
}
/* one die, 21 wide, seen a little from above. The single pip is the red one */
const PIPS = [[], [[0, 0]], [[-5, -5], [5, 5]], [[-5, -5], [0, 0], [5, 5]], [[-5, -5], [5, -5], [-5, 5], [5, 5]], [[-5, -5], [5, -5], [0, 0], [-5, 5], [5, 5]], [[-5, -6], [5, -6], [-5, 0], [5, 0], [-5, 6], [5, 6]]];
function die(g, x, y, n) {
  x = Math.round(x); y = Math.round(y); rect(g, K, x - 11, y - 10, 23, 24); rect(g, K, x - 10, y - 11, 21, 26); rect(g, L_, x - 10, y + 9, 21, 4); rect(g, W_, x - 10, y - 10, 21, 20); if (n === 1) discB(g, R_, x, y, 4); else for (const [a, b] of PIPS[n]) rect(g, K, x + a - 1, y + b - 1, 3, 3);
}
/* a white bowl from above */
function bowl(g, x, y) {
  if (!bowl.c) { const c = bowl.c = mk(170, 84), q = c.getContext('2d'), e = (c, rx, ry, dy) => { q.fillStyle = PAL[c]; for (let j = -ry; j <= ry; j++) { const w = Math.round(rx * Math.sqrt(1 - j * j / (ry * ry + 1))); q.fillRect(85 - w, 40 + dy + j, w * 2 + 1, 1) } }; e(K, 83, 34, 4); e(D_, 82, 33, 3); e(K, 84, 34, 0); e(W_, 82, 32, 0); e(K, 77, 28, 0); e(D_, 76, 27, 0); q.fillStyle = PAL[L_]; for (let j = 46; j < 66; j++) for (let i = 20; i < 150; i++) { const u = Math.hypot((i - 85) / 68, (j - 40) / 25); if (u < 1 && (j - 44) / 22 * .5 * (1 - u) + .06 > dith(i, j)) q.fillRect(i, j, 1, 1) } q.fillStyle = PAL[R_]; for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; q.fillRect(Math.round(85 + Math.cos(a) * 79.5), Math.round(40 + Math.sin(a) * 30), 2, 1) } }
  g.drawImage(bowl.c, x - 85, y - 40);
}
/* 町: the crossing where 六兵衛 sets his lantern down, and the house with the dice on its curtain */
function street(g, t, at, cam = 0) {
  if (!street.c) { const c = street.c = mk(VW, 134), q = c.getContext('2d');
    shade(q, 0, 0, VW, 112, (x, y) => .03 + y / 112 * .2 + Math.max(0, .26 - Math.hypot(x - 98, y - 20) / 200)); discB(q, W_, 98, 22, 12); discB(q, L_, 94, 19, 2); discB(q, L_, 102, 26, 3);
    const house = (x, y, w, h, r) => { rect(q, K, x, y, w, h); BG.roof(q, x - 7 + r * .8, x + w + 7 - r * .8, y - r + 1, y, r * .8, D_, L_, 5); for (const X of [x + 1, x + w - 3]) rect(q, D_, X, y + 4, 1, h - 4) };
    house(-10, 62, 52, 50, 12); house(50, 70, 44, 42, 10); house(112, 66, 48, 46, 11); for (const [x, y] of [[4, 74], [22, 74], [60, 82], [122, 78], [140, 78]]) { rect(q, D_, x - 1, y - 2, 15, 1); rect(q, L_, x, y, 13, 14); for (let i = 1; i < 13; i += 3) rect(q, K, x + i, y, 1, 14); rect(q, K, x, y + 7, 13, 1); rect(q, D_, x - 1, y + 15, 15, 1) }
    /* the gambling house */
    house(178, 48, 150, 64, 20); for (let x = 186; x < 214; x += 4) { rect(q, D_, x, 64, 2, 40) } for (let x = 290; x < 316; x += 4) rect(q, D_, x, 64, 2, 40); shade(q, 222, 62, 284, 112, (x, y) => .95 - Math.hypot(x - 253, y - 98) / 90); rect(q, K, 220, 58, 66, 4); rect(q, K, 252, 84, 1, 28);
    for (let i = 0; i < 4; i++) { rect(q, K, 220 + i * 16.5, 61, 16, 25); rect(q, R_, 221 + i * 16.5, 61, 14.5, 23) } for (const [i, n] of [[0, 4], [1, 5], [2, 6], [3, 1]]) { const x = 228 + i * 16.5, y = 72; rect(q, W_, x - 5, y - 5, 11, 11); if (n === 1) rect(q, R_, x - 1, y - 1, 3, 3); else for (const [a, b] of PIPS[n]) rect(q, K, x + a * .6, y + b * .6, 1, 1) }
    /* a willow at the crossing */
    const w = new Pix(VW, 134); w.line(20, 112, 24, 60, K, 3); w.line(24, 62, 34, 40, K, 2); w.line(24, 62, 8, 44, K, 2); const r = seeded(5); for (let i = 0; i < 26; i++) { const x = -4 + r() * 56, y = 34 + r() * 12, n = 20 + r() * 34; for (let k = 0; k < n; k++) w.set(x + Math.sin(k / 9 + i) * 1.6, y + k, i % 3 ? D_ : K) } q.drawImage(w.canvas(), 0, 0);
    shade(q, 0, 110, VW, 134, (x, y) => .42 - (y - 110) / 24 * .28); rect(q, W_, 0, 110, VW, 1);
    /* the peddler: his mat, his load, himself */
    const b = new Pix(80, 60), P = (f, c, z) => b.part(f, c, z || 0, .3);
    P(f => f.poly([[2, 54], [76, 54], [70, 48], [8, 48]], 9), L_); P(f => f.poly([[8, 22], [26, 22], [26, 50], [8, 50]], 9), D_, K); for (const y of [30, 38]) b.line(9, y, 25, y, L_); b.part(f => f.line(12, 22, 6, 4, 9, 1), W_); b.part(f => f.line(20, 22, 22, 2, 9, 1), W_);
    P(f => { f.cap(28, 46, 22, 42, 3, 4, 9) }, L_, D_); P(f => f.disc(39, 41, 9.6, 9), L_, D_); b.disc(41, 42, 6, W_); b.part(f => f.poly([[34, 33], [45, 33], [46, 39], [33, 39]], 9), R_); b.part(f => { f.disc(33, 17, 2.6, 9); f.disc(46, 17, 2.6, 9) }, D_); P(f => { f.disc(39, 24, 8.4, 9) }, L_, D_); for (const x of [36, 43]) { b.disc(x, 24, 2.6, D_); b.set(x, 24, W_) } b.disc(40, 28, 2.4, W_); b.set(40, 27, K); b.part(f => f.poly([[38, 15], [36, 10], [42, 8], [43, 14]], 9), R_);
    b.part(f => f.cap(56, 48, 56, 50, 3, 4, 9), W_); b.part(f => f.line(62, 49, 72, 47, 9, 1.4), D_); q.drawImage(b.canvas(), 48, 62) }
  if (!street.d) street.d = eastSide();
  g.drawImage(street.c, -cam, 27); g.drawImage(street.d, VW - cam, 27);
  /* a lantern for every house; the one ahead of you burns */
  const s = OPT.calm ? 0 : Math.round(Math.sin(t / 50)); [[122, 56, '六'], [205, 62, '賽'], [347, 60, '鉄'], [482, 60, '茶'], [617, 60, '絹']].forEach(([X, y, c], i) => { const on = at === i, x = X - cam; if (x < -20 || x > VW) return; if (!i) { rect(g, K, x + 9, y - 9, 2, 92); rect(g, K, x + 2, y - 9, 16, 2) } rect(g, K, x + s, y, 19, 27); rect(g, on ? R_ : D_, x + 1 + s, y + 1, 17, 3); rect(g, on ? W_ : L_, x + 1 + s, y + 4, 17, 19); rect(g, on ? R_ : D_, x + 1 + s, y + 23, 17, 3); text(g, c, x + 2 + s, y + 5, on ? R_ : K) });
  /* sparks from the forge */
  if (!OPT.calm) for (let i = 0; i < 5; i++) { const u = (t * .7 + i * 17) % 60, x = 420 - cam + Math.sin(i * 9 + t / 20) * 6 + i * 3; if (u < 40) rect(g, i % 2 ? R_ : L_, x, 78 - u, 1, 1) }
}
/* the road goes on: a forge with its fire, a tea house with a red bench, a tailor with cloth hung out to dry */
function eastSide() {
  const w = 420, c = mk(w, 134), q = c.getContext('2d'); shade(q, 0, 0, w, 112, (x, y) => .03 + y / 112 * .2);
  const r = seeded(11); for (let i = 0; i < 26; i++) rect(q, i % 5 ? D_ : L_, r() * w, r() * 40, 1, 1);
  const far = new Pix(w, 134); far.poly([[0, 112], [18, 84], [62, 56], [92, 62], [150, 38], [214, 56], [280, 42], [340, 57], [420, 40], [420, 112], [0, 112]], D_); q.drawImage(far.canvas(), 0, 0); { q.fillStyle = PAL[K]; for (let y = 30; y < 112; y++) for (let x = 0; x < w; x++) if (dith(x, y) > .34) q.fillRect(x, y, 1, 1) }
  const house = (x, y, w, h, r) => { rect(q, K, x, y, w, h); BG.roof(q, x - 7 + r * .8, x + w + 7 - r * .8, y - r + 1, y, r * .8, D_, L_, 5); for (const X of [x + 1, x + w - 3]) rect(q, D_, X, y + 4, 1, h - 4) };
  /* 鍛冶屋: a stone chimney, a wide open front, the fire inside, an anvil */
  rect(q, K, 97, 26, 17, 30); rect(q, D_, 98, 27, 15, 29); for (let y = 31; y < 54; y += 6) { rect(q, K, 98, y, 15, 1); rect(q, K, 102 + y % 4 * 2, y, 1, 6) } rect(q, L_, 95, 25, 21, 3);
  house(20, 56, 108, 56, 16); shade(q, 50, 64, 122, 112, (x, y) => .9 - Math.hypot(x - 98, y - 100) / 62); rect(q, K, 82, 74, 34, 38); shade(q, 85, 78, 113, 110, (x, y) => .2); const f = new Pix(w, 134); f.poly([[86, 110], [87, 96], [92, 100], [96, 82], [101, 95], [106, 86], [109, 99], [112, 95], [113, 110]], R_); f.poly([[93, 110], [95, 100], [99, 103], [102, 97], [105, 110]], W_); q.drawImage(f.canvas(), 0, 0);
  const b = new Pix(w, 134); b.part(t => t.poly([[54, 100], [78, 100], [74, 104], [69, 105], [70, 111], [60, 111], [61, 105], [50, 102]], 9), L_, D_, .3); b.line(60, 98, 78, 98, R_, 1);
  for (const [x, h] of [[24, 26], [31, 32], [38, 22]]) { b.line(x, 110 - h, x, 108, W_); b.line(x + 1, 110 - h + 3, x + 1, 108, L_); b.line(x - 2, 102, x + 3, 102, R_) }
  q.drawImage(b.canvas(), 0, 0); rect(q, K, 46, 64, 76, 4); for (let i = 0; i < 4; i++) { rect(q, K, 47 + i * 18.5, 62, 18, 12); rect(q, D_, 48 + i * 18.5, 62, 16.5, 10) }
  /* 茶屋: an open front, a big paper umbrella over a bench with a red cloth, steam from the kettle */
  house(158, 60, 104, 52, 14); shade(q, 190, 68, 256, 112, (x, y) => .8 - Math.hypot(x - 226, y - 92) / 74); for (let i = 0; i < 4; i++) { rect(q, K, 188 + i * 17, 60, 17, 17); rect(q, i % 2 ? W_ : R_, 189 + i * 17, 61, 15.5, 15) }
  const v = new Pix(w, 134); v.part(t => t.poly([[162, 62], [186, 44], [212, 62]], 9), R_); for (const x of [174, 186, 199]) v.line(186, 45, x, 61, W_); v.line(186, 40, 186, 110, K, 1); v.line(186, 63, 186, 110, L_); v.part(t => t.poly([[166, 100], [222, 100], [222, 106], [166, 106]], 9), R_); for (const x of [170, 217]) v.line(x, 107, x, 111, L_, .6);
  for (const x of [206, 211, 216]) v.part(t => t.disc(x, 96, 2.2, 9), x === 211 ? R_ : W_); v.line(202, 97, 221, 97, L_); v.part(t => { t.disc(240, 88, 5, 9); t.line(245, 87, 249, 84, 9, .7) }, L_, D_, .3); v.line(236, 83, 244, 83, K); q.drawImage(v.canvas(), 0, 0); rect(q, D_, 230, 94, 24, 18); rect(q, K, 230, 98, 24, 1);
  /* 仕立屋: lattice, a curtain with a spider's web, cloths on a pole */
  house(296, 58, 116, 54, 15); shade(q, 326, 66, 384, 112, (x, y) => .75 - Math.hypot(x - 355, y - 92) / 74); for (let x = 390; x < 410; x += 4) rect(q, D_, x, 70, 2, 34);
  const z = new Pix(w, 134); for (let i = 0; i < 3; i++) z.part(t => t.poly([[326 + i * 20, 62], [344 + i * 20, 62], [344 + i * 20, 86], [326 + i * 20, 86]], 9), D_); for (let a = 0; a < 7; a++) z.line(355, 62, 355 + Math.cos(a * .52) * 27, 62 + Math.sin(a * .52) * 23, L_); for (const d of [8, 15, 22]) for (let a = 0; a < 6; a++) z.line(355 + Math.cos(a * .52) * d, 62 + Math.sin(a * .52) * d, 355 + Math.cos(a * .52 + .52) * d, 62 + Math.sin(a * .52 + .52) * d, L_);
  z.line(268, 66, 324, 66, K, 1); z.line(268, 66, 324, 66, L_); [[272, CHECK(R_, W_)], [286, STRIPE(W_, D_)], [300, SCALE(R_, W_)]].forEach(([x, p], i) => z.part(t => t.poly([[x, 67], [x + 11, 67], [x + 11, 96 - i * 4], [x, 96 - i * 4]], 9), p)); q.drawImage(z.canvas(), 0, 0);
  shade(q, 0, 110, w, 134, (x, y) => .42 - (y - 110) / 24 * .28); rect(q, W_, 0, 110, w, 1); return c;
}
/* ---------- the three keepers further down the road ---------- */
const kept = new Map(), drawn = (key, f) => { let c = kept.get(key); if (!c) { const b = new Pix(118, 98); f(b, (fn, c, z, a) => b.part(fn, c, z || 0, a || .3)); kept.set(key, c = b.canvas()) } return c };
const room = (key, f) => { let c = kept.get(key); if (!c) { kept.set(key, c = mk(118, 98)); f(c.getContext('2d')) } return c };
/* 一徹 of the 鍛冶屋, a 一本だたら: one eye like a plate, one leg like a post. hit: the hammer is down */
const ittetsu = (mouth, blink, hit) => drawn('i' + mouth + blink + hit, (b, P) => {
  P(t => t.poly([[36, 74], [58, 74], [57, 95], [38, 95]], 9), L_, D_); for (const y of [80, 85, 90]) b.line(38, y, 57, y - 1, D_); P(t => { t.cap(40, 95, 62, 95, 3, 2.6, 9) }, W_, L_);      // the one leg
  P(t => { t.cap(33, 52, 24, 64, 7, 6, 9); t.cap(24, 64, 40, 72, 5.4, 4.4, 9) }, L_, D_);      // holding the tongs
  P(t => t.poly([[28, 46], [66, 46], [68, 62], [62, 78], [34, 78], [28, 62]], 9), L_, D_, .26); P(t => t.poly([[37, 52], [60, 52], [64, 80], [33, 80]], 9), D_, K, .2); b.line(37, 52, 33, 46, D_, 1); b.line(60, 52, 63, 46, D_, 1); b.part(t => t.poly([[31, 72], [66, 72], [66, 76], [31, 76]], 9), R_);
  P(t => { t.cap(47, 22, 49, 22, 17, 17, 9); t.cap(47, 32, 50, 32, 14, 14, 9) }, L_, D_, .2); b.part(t => t.disc(30, 28, 4, 9), L_);
  b.part(t => { t.poly([[31, 14], [47, 3], [66, 14], [66, 19], [31, 19]], 9); t.poly([[31, 14], [20, 10], [22, 17]], 9); t.poly([[31, 17], [19, 21], [27, 23]], 9) }, W_); for (const x of [38, 46, 54, 62]) b.disc(x, 13, 1.4, R_);
  b.disc(51, 29, 9, K); b.disc(51, 29, 7.8, W_); if (blink) { b.disc(51, 29, 7.8, L_); b.line(44, 30, 58, 30, K, 1) } else { b.disc(53, 30, 4, R_); b.disc(53, 30, 1.8, K); b.set(55, 28, W_) } b.line(41, 19, 60, 21, K, 1.2);
  P(t => t.poly([[35, 40], [44, 42], [58, 42], [65, 38], [63, 50], [55, 62], [49, 66], [43, 60], [37, 50]], 9), W_, L_, .3); for (const x of [44, 50, 56]) b.line(x, 48, x - 1, 57, L_); if (mouth) b.poly([[46, 43], [57, 43], [55, 48], [48, 48]], K); else b.line(46, 44, 57, 44, K);
  P(t => t.poly([[72, 78], [112, 78], [104, 84], [96, 85], [97, 97], [78, 97], [80, 86], [66, 82]], 9), D_, K, .3); b.line(73, 78, 111, 78, L_); b.line(42, 73, 74, 75, D_, 1); b.line(42, 73, 74, 75, L_); b.part(t => t.poly([[72, 73], [104, 72], [110, 74], [104, 76], [72, 77]], 9), R_); b.line(84, 74, 103, 73, W_);
  if (hit) { P(t => { t.cap(64, 52, 80, 56, 7, 5.6, 9); t.cap(80, 56, 86, 62, 5.4, 4, 9) }, L_, D_); b.line(80, 64, 96, 62, K, 2); b.line(80, 64, 96, 62, W_, .6); P(t => t.poly([[88, 56], [99, 55], [100, 71], [89, 72]], 9), D_, K, .3); for (const [x, y] of [[84, 66], [104, 64], [110, 58], [107, 69], [114, 67], [80, 60]]) { b.set(x, y, W_); b.set(x + 1, y, R_) } }
  else { P(t => { t.cap(64, 52, 80, 44, 7, 5.6, 9); t.cap(80, 44, 84, 28, 5.4, 4, 9) }, L_, D_); b.line(78, 24, 96, 18, K, 2); b.line(78, 24, 96, 18, W_, .6); P(t => t.poly([[91, 9], [101, 7], [105, 25], [95, 27]], 9), D_, K, .3) }
});
/* お福 of the 茶屋, a 二口女: a polite mouth in front, a greedy one at the back of her head, fed by her own hair */
const ofuku = (mouth, blink, wv) => drawn('f' + mouth + blink + wv, (b, P) => {
  const s = Math.sin(wv * Math.PI / 2) * 2;
  P(t => t.poly([[46, 97], [44, 72], [54, 58], [84, 58], [98, 72], [102, 97]], 9), W_, L_, .28); for (const [x, y] of [[54, 72], [60, 88], [92, 74], [96, 90]]) { b.disc(x, y, 1.6, R_) } P(t => t.poly([[60, 74], [90, 74], [94, 97], [58, 97]], 9), R_, 0); b.line(60, 78, 90, 78, W_); P(t => t.poly([[62, 56], [70, 68], [80, 56]], 9), R_);
  b.part(t => t.cap(70, 48, 70, 58, 5, 5.6, 9), L_); P(t => { t.cap(72, 32, 72, 40, 14, 11, 9) }, W_, L_, .1);
  P(t => t.poly([[84, 38], [87, 27], [80, 19], [66, 15], [48, 14], [36, 22], [32, 34], [36, 48], [48, 54], [58, 52], [61, 40], [64, 27], [74, 25]], 9), D_, 0); b.part(t => { t.disc(62, 9, 8, 9) }, D_); b.part(t => t.line(50, 6, 76, 12, 9, .8), R_); b.disc(77, 12, 2, W_);
  for (const [x, y, u, v] of [[52, 18, 40, 24], [62, 19, 74, 21], [54, 22, 46, 26]]) b.line(x, y, u, v, L_);
  /* the mouth behind */
  if (mouth === 2) { b.part(t => t.cap(42, 34, 46, 40, 8, 7, 9), R_); b.disc(44, 37, 5, K); for (const [x, y] of [[38, 30], [43, 29], [48, 32], [39, 43], [44, 45], [49, 42]]) b.part(t => t.disc(x, y, 1.6, 9), W_); b.part(t => t.cap(43, 39, 36, 44, 2.4, 1.8, 9), R_) }
  else { b.part(t => t.poly([[34, 34], [43, 31], [53, 38], [45, 42], [37, 40]], 9), R_); b.line(36, 36, 51, 38, K); for (const x of [39, 43, 47]) b.set(x, 35 + (x - 39) / 4, W_) }
  /* two locks of hair that serve as hands, with a skewer */
  b.part(t => { t.cap(38, 48, 24, 58 + s, 3.4, 2.6, 9); t.cap(24, 58 + s, 14, 44 + s, 2.6, 1.6, 9) }, D_); b.part(t => { t.cap(34, 24, 20, 16 - s, 3, 2.2, 9); t.cap(20, 16 - s, 10, 24 - s, 2.2, 1.2, 9) }, D_);
  b.line(6, 48 + s, 30, 30 + s, K, 1); b.line(6, 48 + s, 30, 30 + s, L_); for (const [i, c] of [[0, L_], [1, W_], [2, R_]]) { const x = 12 + i * 6.6, y = 43.5 - i * 5 + s; P(t => t.disc(x, y, 4.4, 9), c, c === W_ ? L_ : c === L_ ? D_ : 0, .28); b.set(x + 1, y - 3, W_); b.set(x + 2, y - 2, W_) }
  for (const x of [68, 78]) if (blink) b.line(x, 36, x + 4, 36, K); else { b.line(x, 34, x + 4, 34, K); b.poly([[x + 1, 35], [x + 3, 35], [x + 3, 38], [x + 1, 38]], K) } b.set(67, 41, R_); b.set(68, 41, R_); b.set(81, 41, R_); b.set(82, 41, R_);
  if (mouth === 1) b.part(t => t.disc(75, 45, 1.6, 9), R_); else b.line(73, 45, 77, 45, R_);
  /* the tray */
  P(t => { t.cap(52, 68, 56, 82, 6, 5, 9); t.cap(56, 82, 70, 86, 5, 3.6, 9) }, W_, L_); P(t => { t.cap(94, 68, 98, 80, 6, 5, 9); t.cap(98, 80, 92, 86, 5, 3.6, 9) }, W_, L_); b.part(t => t.poly([[64, 86], [106, 86], [103, 91], [67, 91]], 9), D_); b.part(t => t.poly([[72, 77], [82, 77], [80, 85], [74, 85]], 9), W_); b.line(73, 79, 81, 79, L_); b.line(84, 83, 106, 81, L_); for (const [x, c] of [[89, L_], [95, W_], [101, R_]]) { b.part(t => t.disc(x, 82, 2.8, 9), c); b.set(x + 1, 80, W_) }
});
/* the people on the bench of the 茶屋, one for each chief: a charcoal burner, a retainer, a foot soldier, a young wife, a maid, a doctor, an acolyte, a merchant's wife, a fisherman, an old woman.
   glad: the chief who hurt them has been cut down */
const folk = (v, mouth, blink, glad) => drawn('t' + [v, mouth, blink, glad], (b, P) => {
  const kid = v === 4 || v === 6, X = 60, Y = kid ? 48 : 36, S = Y + (kid ? 17 : 21), tan = v === 0 || v === 8, face = tan ? L_ : W_, shade = tan ? D_ : L_, w = kid ? 20 : v === 7 ? 33 : v === 9 ? 24 : 28;
  const robe = (c, z = 0, a = .28) => P(t => t.poly([[X - w - 3, 97], [X - w, S + 12], [X - w * .55, S + 2], [X + w * .55, S + 2], [X + w, S + 12], [X + w + 3, 97]], 9), c, z, a), collar = (c, d) => { P(t => t.poly([[X - 9, S], [X - 4, S - 1], [X + 3, S + 15], [X - 1, S + 19]], 9), c); P(t => t.poly([[X + 9, S], [X + 4, S - 1], [X - 4, S + 17], [X, S + 21]], 9), c); if (d) b.line(X - 1, S + 18, X - 1, 97, d) };
  const arm = (c, z, x0 = X - w + 5, x1 = X - 8, y1 = 88) => { P(t => { t.cap(x0, S + 16, x0 + 1, 84, 6.5, 6, 9); t.cap(x0 + 1, 84, x1, y1, 6, 4.6, 9) }, c, z); P(t => t.disc(x1 + 4, y1, 3.4, 9), face, shade) }, neck = () => P(t => t.cap(X, S - 8, X, S + 3, 5, 6, 9), shade, 0);
  const head = () => { P(t => { t.cap(X, Y - 4, X + 1, Y + 6, kid ? 13.5 : 13, kid ? 11 : 10, 9); t.disc(X - 13, Y + 3, 2.6, 9) }, face, shade, .16); b.set(X - 13, Y + 3, D_) };
  const look = (lip = 0, lash = 0) => { const y = Y + 2; for (const [x, s] of [[X, 1], [X + 9, -1]]) {
    if (glad) { b.line(x - 2, y + 1, x, y - 1, K); b.line(x, y - 1, x + 2, y + 1, K); b.line(x - 2, y - 5, x + 2, y - 5, v === 0 || v === 9 ? tan ? W_ : L_ : K) }
    else { if (blink) b.line(x - 2, y, x + 2, y, K); else { b.line(x - 2, y - 1, x + 2, y - 1, K); b.poly([[x - 1, y], [x + 1, y], [x + 1, y + 2], [x - 1, y + 2]], K); if (kid) b.set(x - 1, y, W_) } b.line(x - 3, y - 4 - (s < 0 ? 2 : 0), x + 3, y - 4 - (s > 0 ? 2 : 0), v === 0 || v === 9 ? tan ? W_ : L_ : K) }
    if (lash) b.set(x + (s > 0 ? -3 : 3), y - 2, K) } b.line(X + 6, y + 3, X + 6, y + 5, tan ? D_ : L_); if (kid) for (const x of [X - 4, X + 12]) { b.set(x, y + 5, R_); b.set(x + 1, y + 5, R_) }
    const c = lip ? R_ : tan ? K : D_, m = y + 9; if (mouth) b.part(t => t.disc(X + 5, m, 1.8, 9), R_); else if (glad) { b.line(X + 1, m - 1, X + 3, m + 1, c); b.line(X + 3, m + 1, X + 7, m + 1, c); b.line(X + 7, m + 1, X + 9, m - 1, c) } else { b.line(X + 2, m + 1, X + 4, m, c); b.line(X + 4, m, X + 8, m + 1, c) } };
  if (v === 0) {      // 弥平: soot on his cheeks, a bale of charcoal on his back
    P(t => t.poly([[12, 52], [36, 44], [44, 97], [16, 97]], 9), (x, y) => (x + 90) % 5 < 1 ? D_ : L_); for (const y of [58, 74, 90]) b.line(14, y + 1, 42, y - 5, W_, .6); for (const [x, y] of [[20, 50], [27, 46], [33, 46]]) P(t => t.cap(x, y, x - 2, y - 9, 2.4, 2.4, 9), K); robe(D_, K); for (const [x, y] of [[74, 84], [44, 78]]) b.part(t => t.poly([[x, y], [x + 8, y - 1], [x + 9, y + 7], [x + 1, y + 8]], 9), CHECK(L_, D_)); neck(); collar(L_); head();
    P(t => { t.cap(X - 12, Y - 8, X - 14, Y + 4, 4, 3, 9) }, W_, L_); P(t => t.poly([[X - 9, Y + 7], [X + 2, Y + 14], [X + 13, Y + 8], [X + 11, Y + 20], [X + 4, Y + 29], [X - 3, Y + 21]], 9), W_, L_, .3); look(); b.line(X + 1, Y + 9, X + 10, Y + 9, W_); P(t => t.poly([[X - 14, Y - 12], [X + 14, Y - 12], [X + 14, Y - 7], [X - 14, Y - 7]], 9), W_); b.part(t => { t.poly([[X - 14, Y - 11], [X - 23, Y - 15], [X - 20, Y - 8]], 9); t.poly([[X - 14, Y - 9], [X - 22, Y - 3], [X - 17, Y - 5]], 9) }, W_); for (const [x, y] of [[X - 6, Y + 5], [X - 5, Y + 6], [X + 12, Y + 5], [X - 3, Y - 4]]) b.set(x, y, K);
  } else if (v === 1) {      // 左門: stiff shoulders of a house that is gone
    robe(L_, D_); P(t => t.poly([[X - 4, S + 22], [X - 8, S + 1], [X - 38, S + 6], [X - 30, S + 16], [X - 18, 97], [X - 6, 97]], 9), D_, K, .3); P(t => t.poly([[X + 3, S + 22], [X + 8, S + 1], [X + 38, S + 6], [X + 30, S + 16], [X + 18, 97], [X + 5, 97]], 9), D_); neck(); collar(W_); for (const x of [X - 19, X + 18]) { b.disc(x, S + 16, 3.4, W_); b.disc(x, S + 16, 1.4, D_) } head();
    P(t => t.poly([[X - 14, Y + 4], [X - 15, Y - 10], [X - 9, Y - 16], [X - 5, Y - 9], [X - 9, Y - 2], [X - 9, Y + 5]], 9), K); b.part(t => t.poly([[X - 9, Y - 16], [X + 6, Y - 18], [X + 13, Y - 11], [X - 5, Y - 9]], 9), L_); P(t => { t.cap(X - 11, Y - 16, X + 2, Y - 21, 3, 2.6, 9) }, K); b.line(X - 7, Y - 19, X - 5, Y - 15, R_, .6); b.line(X - 13, Y - 10, X - 12, Y, D_); look(); for (let i = 0; i < 9; i++) b.set(X - 3 + i * 1.7, Y + 13 + i % 2, L_);
  } else if (v === 2) {      // 又八: one eye bandaged, one arm in a sling
    P(t => t.poly([[18, 62], [38, 40], [52, 66], [34, 78]], 9), D_, K); b.disc(35, 60, 4, R_); robe(D_, K); for (let y = S + 22; y < 97; y += 7) b.line(X - 24, y, X + 24, y, L_); neck(); collar(L_); head();
    P(t => { t.poly([[X - 14, Y + 2], [X - 17, Y - 7], [X - 13, Y - 15], [X - 5, Y - 20], [X + 7, Y - 19], [X + 15, Y - 11], [X + 14, Y - 4], [X + 9, Y - 8], [X + 5, Y - 5], [X - 1, Y - 10], [X - 6, Y - 5], [X - 9, Y + 3]], 9) }, D_); for (const x of [-8, 0, 7]) b.line(X + x, Y - 16, X + x + 2, Y - 11, L_); look(); b.part(t => t.poly([[X + 4, Y - 2], [X + 14, Y - 4], [X + 13, Y + 7], [X + 5, Y + 6]], 9), W_); b.part(t => t.line(X - 13, Y - 11, X + 7, Y - 1, 9, 1.4), W_); b.disc(X + 9, Y + 2, 1.6, R_);
    P(t => t.poly([[X - 14, S + 14], [X - 8, S + 10], [X + 26, 80], [X + 20, 96], [X - 16, 94]], 9), W_, L_); b.line(X - 10, S + 13, X + 6, S - 1, W_, 1); P(t => t.disc(X + 25, 85, 4, 9), W_, L_);
  } else if (v === 3) {      // おみつ: a flower she has not thrown yet
    robe((x, y) => (x * 3 + y * 5 + 900) % 23 < 2 ? R_ : L_, D_); b.part(t => t.poly([[X - 17, 80], [X + 17, 80], [X + 19, 92], [X - 19, 92]], 9), R_); neck(); collar(W_); head();
    P(t => { t.poly([[X - 15, Y + 6], [X - 19, Y - 3], [X - 15, Y - 15], [X - 3, Y - 21], [X + 9, Y - 19], [X + 15, Y - 9], [X + 14, Y + 1], [X + 10, Y - 8], [X, Y - 12], [X - 8, Y - 7], [X - 10, Y + 5]], 9); t.cap(X - 11, Y - 22, X - 3, Y - 23, 6, 5, 9) }, D_); b.line(X - 12, Y - 12, X - 5, Y - 16, L_); b.line(X - 14, Y - 25, X - 8, Y - 27, L_); b.part(t => t.line(X - 1, Y - 20, X + 7, Y - 17, 9, 1), R_); look(1, 1);
    arm(L_, D_, X + w - 6, X + 8, 84); b.line(X + 10, 84, X + 15, 64, D_, .6); for (let i = 0; i < 5; i++) { const a = i * 1.257 - 1.57; b.part(t => t.disc(X + 15 + Math.cos(a) * 4, 61 + Math.sin(a) * 4, 2.4, 9), W_) } b.disc(X + 15, 61, 1.8, R_); b.part(t => t.poly([[X + 13, 74], [X + 21, 69], [X + 19, 76]], 9), L_);
  } else if (v === 4) {      // お鈴: the brush お澄 gave her
    robe(R_); for (const [x, y] of [[46, 82], [74, 78], [66, 92], [50, 94]]) { b.set(x, y, W_); b.set(x + 1, y, W_); b.set(x, y + 1, W_) } b.part(t => t.poly([[X - 14, 84], [X + 14, 84], [X + 15, 91], [X - 15, 91]], 9), D_); neck(); collar(W_); head();
    P(t => t.poly([[X - 14, Y + 9], [X - 18, Y + 6], [X - 18, Y - 9], [X - 9, Y - 19], [X + 7, Y - 19], [X + 16, Y - 10], [X + 17, Y + 6], [X + 14, Y + 6], [X + 13, Y - 5], [X - 9, Y - 5], [X - 9, Y + 9]], 9), D_); b.line(X - 10, Y - 14, X + 2, Y - 16, L_); b.part(t => { t.poly([[X + 9, Y - 18], [X + 3, Y - 23], [X + 3, Y - 15]], 9); t.poly([[X + 9, Y - 18], [X + 16, Y - 22], [X + 15, Y - 14]], 9) }, R_); look(0, 1);
    b.part(t => t.poly([[80, 70], [102, 66], [106, 92], [84, 96]], 9), W_); for (const [x, y, u, z] of [[90, 73, 97, 72], [93, 70, 94, 81], [88, 79, 99, 77], [90, 85, 99, 83], [94, 82, 95, 90]]) b.line(x, y, u, z, K); P(t => t.cap(X + 15, S + 14, X + 22, 86, 5, 4, 9), R_); P(t => t.disc(X + 23, 86, 3, 9), W_, L_); b.line(X + 21, 90, X + 30, 74, D_, .7);
  } else if (v === 5) {      // 道庵: round glasses, a chest of small drawers
    P(t => t.poly([[4, 62], [32, 62], [32, 97], [4, 97]], 9), D_); for (let i = 0; i < 6; i++) { const x = 6 + i % 2 * 13, y = 65 + Math.floor(i / 2) * 11; b.part(t => t.poly([[x, y], [x + 11, y], [x + 11, y + 8], [x, y + 8]], 9), L_); b.set(x + 5, y + 4, K); b.set(x + 6, y + 4, K) } robe(D_, K); neck(); collar(W_, K); b.line(X - 5, S + 30, X + 5, S + 30, W_); b.disc(X, S + 30, 2, R_); head();
    look(); for (const x of [X, X + 9]) for (let a = 0; a < 20; a++) b.set(x + Math.cos(a * .314) * 4.4, Y + 2 + Math.sin(a * .314) * 4.4, D_); b.line(X - 5, Y + 1, X - 12, Y, D_); P(t => t.poly([[X + 2, Y + 14], [X + 9, Y + 14], [X + 6, Y + 22]], 9), L_, D_); b.line(X - 6, Y - 12, X + 2, Y - 14, L_); b.line(X - 5, Y - 9, X + 5, Y - 10, L_); arm(D_, K, X + w - 5, X + 12, 90);
  } else if (v === 6) {      // 一念: the bell is all they left him
    robe(W_, L_); P(t => t.poly([[X - 17, S + 5], [X - 9, S + 1], [X + 18, 91], [X + 8, 97], [X - 6, 97]], 9), (x, y) => (x + 90) % 8 < 1 || (y + 90) % 8 < 1 ? L_ : D_); neck(); collar(L_); head(); for (const [x, y] of [[-6, -13], [-2, -15], [3, -15], [-9, -9], [7, -13]]) b.set(X + x, Y + y, L_); look();
    P(t => { t.cap(X + 16, S + 14, X + 18, 84, 5, 5, 9); t.cap(X + 18, 84, X + 11, 80, 5, 4, 9) }, W_, L_); P(t => t.poly([[X + 5, 71], [X + 10, 69], [X + 12, 80], [X + 6, 82]], 9), W_, L_); for (let a = 0; a < 9; a++) b.disc(X + 9 + Math.cos(a * .7) * 6, 86 + Math.sin(a * .7) * 6, 1.3, R_);
  } else if (v === 7) {      // お駒: the keys of an empty storehouse
    robe((x, y) => (x + 90) % 6 < 2 ? K : D_); b.part(t => t.poly([[X - 24, 82], [X + 24, 82], [X + 26, 97], [X - 26, 97]], 9), W_); for (let x = X - 22; x < X + 24; x += 8) b.stamp(['..R..', '.R.R.', 'R...R', '.R.R.', '..R..'], x, 87); neck(); collar(W_); head(); P(t => { t.disc(X - 7, Y + 9, 6, 9); t.disc(X + 9, Y + 9, 6, 9) }, W_, 0); b.poly([[X - 9, Y - 3], [X + 12, Y - 3], [X + 13, Y + 13], [X - 7, Y + 13]], W_);
    P(t => { t.poly([[X - 15, Y + 6], [X - 21, Y - 4], [X - 17, Y - 15], [X - 4, Y - 22], [X + 11, Y - 20], [X + 17, Y - 9], [X + 14, Y - 1], [X + 9, Y - 9], [X, Y - 12], [X - 8, Y - 8], [X - 10, Y + 5]], 9); t.cap(X - 8, Y - 24, X + 5, Y - 24, 6.5, 5, 9) }, K); b.line(X - 14, Y - 12, X - 5, Y - 17, D_); b.line(X - 12, Y - 27, X, Y - 29, D_); b.part(t => t.line(X - 17, Y - 23, X + 16, Y - 18, 9, .8), W_); b.disc(X + 17, Y - 18, 2.6, R_); look(1, 1); b.set(X + 11, Y + 12, K);
    P(t => t.disc(X + 28, 74, 3.6, 9), W_, L_); for (let a = 0; a < 20; a++) b.set(X + 30 + Math.cos(a * .314) * 5, 80 + Math.sin(a * .314) * 5, L_); for (const [x, y] of [[27, 86], [32, 87]]) { b.line(X + x, y, X + x + 1, y + 9, W_, .6); b.line(X + x + 1, y + 7, X + x + 4, y + 7, W_) }
  } else if (v === 8) {      // 浜吉: a net over the shoulder
    robe((x, y) => ((Math.floor((y + 90) / 6) % 2 ? x + 4 : x) + 96) % 8 < 1 || (y + 90) % 6 < 1 ? W_ : D_); neck(); P(t => t.poly([[X - 8, S], [X + 8, S], [X + 2, S + 20]], 9), L_, D_); head(); P(t => { t.poly([[X - 14, Y + 2], [X - 16, Y - 9], [X - 8, Y - 19], [X + 7, Y - 19], [X + 15, Y - 10], [X + 13, Y - 6], [X - 9, Y - 6], [X - 10, Y + 2]], 9); t.cap(X - 14, Y - 15, X - 18, Y - 20, 3, 2, 9) }, K); look();
    P(t => t.poly([[X - 15, Y - 11], [X + 15, Y - 12], [X + 15, Y - 7], [X - 15, Y - 6]], 9), (x, y) => (x + 90) % 6 < 2 ? R_ : W_); b.part(t => { t.poly([[X + 14, Y - 10], [X + 22, Y - 16], [X + 21, Y - 8]], 9); t.poly([[X + 14, Y - 9], [X + 22, Y - 4], [X + 17, Y - 3]], 9) }, W_);
    P(t => t.poly([[X - 34, 97], [X - 32, S + 10], [X - 20, S - 2], [X - 10, S + 2], [X - 14, 97]], 9), (x, y) => (x + y + 200) % 5 < 1 || (x - y + 200) % 5 < 1 ? W_ : K); for (const y of [66, 78, 90]) b.disc(X - 33, y, 2.2, R_);
  } else {      // おとめ: the roll of names she keeps
    robe(L_, D_); P(t => t.poly([[X - 24, S + 14], [X - 12, S + 1], [X, S + 18], [X + 12, S + 1], [X + 24, S + 14], [X + 18, 86], [X - 18, 86]], 9), D_, K); neck(); collar(W_); head(); P(t => { t.poly([[X - 14, Y + 3], [X - 16, Y - 9], [X - 7, Y - 18], [X + 7, Y - 17], [X + 14, Y - 8], [X + 5, Y - 11], [X - 6, Y - 8], [X - 10, Y + 3]], 9); t.disc(X - 9, Y - 19, 5.5, 9) }, W_, L_); b.line(X - 11, Y - 12, X - 3, Y - 15, L_); b.part(t => t.line(X - 15, Y - 22, X - 3, Y - 17, 9, .7), R_); look();
    for (const [x, y, u, z] of [[-6, 6, -3, 8], [-5, 10, -2, 12], [13, 6, 12, 9], [2, -7, 8, -7]]) b.line(X + x, Y + y, X + u, Y + z, L_); P(t => t.poly([[X - 24, 80], [X + 32, 76], [X + 34, 90], [X - 22, 95]], 9), W_, 0); P(t => t.cap(X - 24, 79, X - 22, 96, 3, 3, 9), L_); P(t => t.cap(X + 33, 74, X + 35, 91, 3, 3, 9), L_); for (let i = 0; i < 8; i++) { const x = X - 16 + i * 6, y = 83 - i * .4; b.line(x, y, x, y + 7, glad && i === 7 ? R_ : D_); b.set(x + 1, y + 2, D_); b.set(x - 1, y + 5, D_) }
  }
});
/* お絹 of the 仕立屋, a 絡新婦: six legs that sew while her hands rest */
const okinu = (mouth, blink, wv) => drawn('k' + mouth + blink + wv, (b, P) => {
  [[[44, 62], [18, 34], [8, 62]], [[44, 68], [14, 56], [10, 88]], [[46, 74], [24, 78], [22, 97]], [[74, 62], [100, 34], [110, 60]], [[74, 68], [104, 56], [108, 86]], [[72, 74], [94, 78], [96, 97]]].forEach(([p, q, r], i) => { const s = Math.sin((wv + i) * Math.PI / 2) * 2; b.part(t => { t.cap(...p, q[0], q[1] + s, 3, 2.4, 9); t.cap(q[0], q[1] + s, r[0], r[1] + (i % 3 < 2 ? s : 0), 2.4, .8, 9) }, D_); b.disc(q[0], q[1] + s, 2, R_) });
  b.part(t => { t.cap(47, 24, 42, 62, 8, 5, 9); t.cap(71, 24, 76, 62, 8, 5, 9) }, D_); b.line(43, 30, 39, 60, K); b.line(75, 30, 79, 60, K);      // hair, with a sheen so it reads as hair
  P(t => t.poly([[36, 97], [40, 70], [48, 57], [70, 57], [78, 70], [83, 97]], 9), (x, y) => (x + y) % 9 < 1 || (x - y + 900) % 9 < 1 ? L_ : K, 0); b.part(t => t.poly([[38, 80], [80, 80], [81, 88], [37, 88]], 9), R_); for (let x = 42; x < 80; x += 6) b.line(x, 82, x + 2, 86, W_);
  b.part(t => t.poly([[50, 57], [59, 72], [68, 57], [64, 55], [54, 55]], 9), W_); b.line(54, 56, 59, 66, R_); b.line(64, 56, 59, 66, R_); b.part(t => t.cap(59, 46, 59, 57, 4.6, 5, 9), L_);
  P(t => { t.cap(59, 30, 59, 38, 13, 10, 9) }, W_, L_, .08); b.part(t => t.poly([[45, 34], [46, 18], [59, 9], [72, 18], [73, 34], [69, 26], [59, 20], [49, 26]], 9), D_); for (const [x, y] of [[50, 18], [59, 13], [67, 17]]) b.line(x - 2, y, x + 3, y - 1, L_); b.part(t => t.disc(59, 8, 6, 9), D_); b.part(t => t.line(47, 5, 71, 9, 9, .7), R_); b.part(t => { t.disc(46, 5, 2, 9); t.disc(72, 9, 2, 9) }, W_);
  for (const [x, y] of [[55, 26], [63, 26], [59, 23]]) { b.set(x, y, R_); b.set(x + 1, y, R_) } for (const x of [53, 65]) { b.line(x - 3, 34, x + 3, 34, K); if (!blink) { b.poly([[x - 1, 35], [x + 1, 35], [x + 1, 37], [x - 1, 37]], R_); b.set(x, 36, K) } b.set(x + (x < 59 ? -4 : 4), 33, K) }
  b.line(59, 37, 59, 40, L_); if (mouth) b.part(t => t.disc(59, 44, 1.8, 9), R_); else { b.line(57, 44, 61, 44, R_); b.set(59, 45, R_) }
  /* a needle, and the red thread that runs from it */
  const n = Math.sin(wv * Math.PI / 2) * 2; P(t => { t.cap(46, 66, 42, 80, 5, 4.4, 9); t.cap(42, 80, 54, 78, 4, 3, 9) }, K, 0); P(t => { t.cap(72, 66, 78, 78, 5, 4.4, 9); t.cap(78, 78, 70, 72 - n, 4, 3, 9) }, K, 0); b.part(t => { t.disc(56, 77, 2.6, 9); t.disc(69, 71 - n, 2.6, 9) }, W_); b.line(56, 76, 69, 70 - n, R_); b.line(69, 70 - n, 78, 60 - n, W_);
});
/* ---------- 団子 ----------
   one skewer, tip to the right. (x, y) = the first dumpling, r its radius; eaten counts half dumplings.
   tare: grilled, under a thick glossy sauce. kusa: flecked with mugwort, bean paste on top. mikado: red, white, green. kinako: buried in flour */
const MESH = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], grain = (x, y, k = 0) => { const v = Math.sin(x * 12.99 + y * 78.23 + k * 37.7) * 43758.55; return v - Math.floor(v) };
const tone = (v, ramp, x, y) => { const f = Math.max(0, Math.min(.999, v)) * (ramp.length - 1), i = Math.floor(f); return ramp[f - i > (MESH[(y & 3) * 4 + (x & 3)] + .5) / 16 ? i + 1 : i] };
function dango(b, kind, x0, y0, r, eaten = 0, tail = 30) {
  const n = kind === 'tare' ? 4 : 3, gap = r * 1.84, tilt = .1, big = r > 9, end = x0 - (n - 1) * gap - r, at = i => [Math.round(x0 - i * gap), Math.round(y0 + i * gap * tilt)], yy = x => y0 + (x0 - x) * tilt;
  if (big) { b.part(t => t.line(x0 + r + 6, yy(x0 + r + 6), end - tail, yy(end - tail), 9, 1.2), L_); b.line(x0 + r + 5, yy(x0 + r + 5) - 1, end - tail, yy(end - tail) - 1, W_) } else b.line(x0 + r + 2, yy(x0 + r + 2), end - tail, yy(end - tail), L_);
  for (let k = n - 1; k >= 0; k--) {
    const [cx, cy] = at(k), left = eaten - k * 2; if (left >= 2) { if (big && kind !== 'mikado') for (let i = 0; i < 5; i++) b.set(cx - 8 + i * 4, yy(cx - 8 + i * 4) - i % 2, kind === 'tare' ? D_ : kind === 'kusa' ? K : W_); continue }
    const rx = r, ry = r * .93, R = Math.ceil(r), inner = kind === 'kusa' ? L_ : kind === 'mikado' ? [W_, W_, W_][k] : W_, rim = 1 - (big ? 1.5 : 1.3) / r;
    const cut = (i, j) => left === 1 ? Math.max(r * .56 - Math.hypot(i - r * .86, j + r * .5), r * .56 - Math.hypot(i - r * .8, j - r * .4)) : -99;
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
      const u = i / rx, v = j / ry, d = Math.hypot(u, v); if (d > 1) continue; const q = cut(i, j); if (q > 0) continue; const X = cx + i, Y = cy + j;
      if (d > rim || q > -1.2) { b.set(X, Y, K); continue } if (q > -r * .3) { b.set(X, Y, grain(i, j, k) > .93 ? L_ : inner); continue }
      const z = Math.sqrt(1 - d * d), lum = u * .22 - v * .5 + z * .62, g = grain(i, j, k); let c;
      if (kind === 'mikado') c = tone(lum * .95 + .12, [[K, R_, R_, R_, R_, W_], [D_, L_, W_, W_, W_], [K, D_, L_, L_, L_, W_]][k], X, Y);
      else if (kind === 'kinako') c = tone(lum * .8 + .12 + (g - .5) * .55, [D_, L_, L_, W_, W_], X, Y);
      else if (kind === 'kusa') c = big && g > .9 ? K : g > .72 ? D_ : tone(lum * .9 + .02, [K, D_, L_, L_, L_, W_], X, Y);
      else {
        const e = .3 + .08 * Math.sin(u * 4.2 + k * 1.7) + (Math.abs(u + .38 - k % 2 * .3) < .14 ? .34 : 0) + (Math.abs(u - .42 - k % 3 * .08) < .1 ? .2 : 0);      // the sauce ends in a wavy line with two runs
        if (v < e) {
          const line = v + u * .45 + (k % 2) * .05, burnt = u > -.72 && u < .3 - k % 3 * .12 && (Math.abs(line + .52) < .062 || Math.abs(line + .14) < .062), shine = Math.hypot(u, v) > .56 && Math.hypot(u, v) < .72 && u > .06 && u < .56 && v < -.2;      // the marks of the grill, one long shine
          c = big && (shine || Math.hypot(u - .72, v + .06) < .07) || !big && j === -3 && (i === 1 || i === 2) ? W_ : burnt && big ? K : v > e - .09 ? D_ : tone(lum * .9 + .1, [D_, D_, L_, L_], X, Y);
        } else c = tone(lum + .5, [D_, L_, W_, W_], X, Y);
      }
      b.set(X, Y, c);
    }
    if (kind === 'kusa') for (const [p, o, s] of [[-.6, -.52, .27], [.52, -.56, .25], [-.28, -.78, .32], [.18, -.82, .33], [-.02, -.5, .3]]) {      // bean paste, whole beans and all
      const X = Math.round(cx + p * r), Y = Math.round(cy + o * r), w = s * r; if (left === 1 && p > .1) continue; b.disc(X, Y, w + (big ? 1 : 0), big ? K : D_); if (!big) b.set(X, Y - 1, p > 0 ? L_ : K); if (big) { b.disc(X, Y, w - 1, D_); b.line(X - 1, Y + 1, X + 2, Y + 2, K); b.set(X + 1, Y - 2, L_); b.set(X + 2, Y - 2, L_); b.set(X - 2, Y, K) }
    }
    if (big && kind === 'kinako' && !left) for (let i = 0; i < 16; i++) { const a = -2.7 + i * .15, h = 1 + grain(i, k) * 1.6; b.set(cx + Math.cos(a) * (r + h - 1), cy + Math.sin(a) * (r * .93 + h - 1), W_) }
  }
}
/* ---------- 土地の菓子 ----------
   what each of the ten lands is known for, drawn around (80, 56); eaten = 0..4, from the right (the ice from the top, the sugar stars one handful at a time) */
const confect = (v, eaten = 0) => {
  const b = new Pix(201, 98), P = (f, c, z, a) => b.part(f, c, z || 0, a || .3), grainy = (c, d, k) => (x, y) => grain(x, y, k) > .86 ? d : c;
  const slab = (x, y, w, h, c, top, side, d = 7) => { P(t => t.poly([[x, y], [x + d, y - d * .7], [x + w + d, y - d * .7], [x + w, y]], 9), top); P(t => t.poly([[x + w, y], [x + w + d, y - d * .7], [x + w + d, y + h - d * .7], [x + w, y + h]], 9), side); P(t => t.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], 9), c) };
  if (v === 0) { for (let i = 0; i < 4; i++) { const x = 28 + i * 25; slab(x, 48, 17, 24, grainy(L_, D_, i), grainy(W_, L_, i), D_, 10); b.line(x + 2, 51, x + 2, 69, W_); b.set(x + 9, 58, D_); b.set(x + 12, 64, D_) } b.line(119, 48, 131, 22, K, 1); b.line(119, 48, 131, 22, W_) }
  if (v === 1) { P(t => t.poly([[18, 66], [50, 54], [108, 54], [146, 64], [112, 76], [48, 76]], 9), D_); b.line(24, 66, 138, 65, L_); for (let i = 0; i < 7; i++) b.line(40 + i * 13, 65, 48 + i * 13, 58, L_);
    for (const [x, y] of [[44, 66], [82, 62], [120, 67]]) { const wob = (i, j) => Math.hypot(i / 19, (j - 2) / 23);      // clear jelly sitting flat, the bean paste a soft shadow low inside
      for (let j = -21; j <= 5; j++) for (let i = -19; i <= 19; i++) { const d = wob(i, j) + (j > 1 ? (j - 1) * .035 : 0); if (d > 1) continue; const p = Math.hypot(i / 12, (j - 3) / 11), m = (i + j) & 1; b.set(x + i, y + j, d > .92 || j === 5 ? K : p < .8 && j < 4 ? D_ : p < 1.05 && j < 4 ? m ? D_ : L_ : j > 2 ? W_ : p < 1.3 ? L_ : m && i < 6 ? L_ : W_) }
      b.line(x + 6, y - 15, x + 11, y - 10, W_, 1); b.set(x + 13, y - 7, W_); b.line(x - 14, y + 3, x + 12, y + 3, L_) } }
  if (v === 2) for (const [x, y, f] of [[50, 58, 0], [110, 60, 1]]) { P(t => t.poly([[x - 25, y + 13], [x + 25, y + 13], [x + 22, y + 18], [x - 22, y + 18]], 9), K); P(t => t.poly([[x - 26, y + 15], [x + 26, y + 15], [x + 22, y + 21], [x - 22, y + 21]], 9), L_, D_);      // wafer, paste, wafer
    P(t => t.poly([[x - 26, y + 14], [x - 23, y + 2], [x + 23, y + 2], [x + 26, y + 14]], 9), L_, D_, .2); for (const k of [6, 10]) b.line(x - 23, y + k, x + 23, y + k, D_); P(t => { for (let a = 0; a <= 20; a++) t.line(x, y + 2, x + Math.cos(Math.PI + a * .157) * 18, y + 2 + Math.sin(Math.PI + a * .157) * 19, 9, 1) }, L_, D_, .2); for (const k of [-11, -4, 4, 11]) b.line(x + k * .3, y - 16, x + k, y + 1, D_); b.line(x + 5, y - 13, x + 10, y - 7, W_); P(t => t.poly([[x - 20, y + 1], [x + 20, y + 1], [x + 23, y + 5], [x - 23, y + 5]], 9), W_);
    b.part(t => { for (let a = 0; a <= 12; a++) t.disc(x + Math.cos(.35 + a * .2) * 13, y - 13 + Math.sin(.35 + a * .2) * 13, 1.6, 9) }, W_); b.part(t => t.disc(x, y, 2.6, 9), R_) }
  if (v === 3) for (const [x, y, s] of [[44, 58, 1], [82, 54, -1], [119, 59, 1]]) { P(t => t.poly([[x, y - 24], [x + 19, y + 13], [x - 19, y + 13]], 9), D_); P(t => t.poly([[x + s * 3, y - 20], [x + s * 15, y + 12], [x - s * 4, y + 12]], 9), W_, 0); b.set(x + s * 6, y + 4, L_); b.set(x + s * 3, y - 4, L_); P(t => t.poly([[x, y - 24], [x + s * 6, y + 13], [x - s * 19, y + 13]], 9), D_); for (let i = 0; i < 4; i++) b.line(x - s, y - 18, x - s * (14 - i * 4), y + 11, L_); b.line(x - 12, y - 1, x + 12, y - 1, K, 1.4); b.line(x - 12, y - 1, x + 12, y - 1, R_, .6); P(t => { t.poly([[x, y - 1], [x - 6, y - 5], [x - 6, y + 3]], 9); t.poly([[x, y - 1], [x + 6, y - 5], [x + 6, y + 3]], 9) }, R_) }
  if (v === 4) for (const [x, y] of [[50, 57], [110, 57]]) { P(t => { t.poly([[x - 20, y - 8], [x - 21, y - 28], [x - 5, y - 17]], 9); t.poly([[x + 20, y - 8], [x + 21, y - 28], [x + 5, y - 17]], 9); t.poly([[x - 22, y - 8], [x - 12, y - 18], [x + 12, y - 18], [x + 22, y - 8], [x + 17, y + 8], [x + 5, y + 20], [x - 5, y + 20], [x - 17, y + 8]], 9) }, (i, j) => { const u = i - x, w = j - y, d = Math.hypot(u / 22, w / 20); return grain(i, j) > (d > .82 ? .35 : .9) ? D_ : grain(j, i) > .82 ? W_ : L_ });
    for (const s of [-1, 1]) { b.poly([[x + s * 17, y - 23], [x + s * 17, y - 14], [x + s * 10, y - 17]], R_); b.line(x + s * 14, y - 6, x + s * 5, y - 2, K, 1); b.line(x + s * 15, y - 10, x + s * 7, y - 8, R_, .7); b.line(x + s * 14, y + 5, x + s * 8, y + 6, R_, .6); b.line(x + s * 12, y + 9, x + s * 7, y + 9, R_) } b.poly([[x - 3, y + 11], [x + 3, y + 11], [x, y + 15]], K); b.disc(x, y - 12, 1.8, R_) }
  if (v === 5) for (const [x, y, c, k] of [[43, 60, W_, 0], [81, 54, R_, 1], [119, 60, L_, 2]]) { const dk = c === R_ ? K : D_; P(t => t.cap(x, y + 5, x, y + 6, 18, 18, 9), dk); P(t => t.disc(x, y, 18, 9), (i, j) => grain(i, j, k) > .93 ? c === R_ ? K : c === W_ ? L_ : D_ : c); for (let a = 0; a < 32; a++) b.set(x + Math.cos(a * .196) * 15, y + Math.sin(a * .196) * 15, dk);
    if (k === 1) { b.part(t => { t.cap(x - 4, y + 5, x + 4, y + 4, 5.4, 4.4, 9); t.disc(x + 7, y - 2, 4, 9); t.cap(x + 5, y - 6, x + 1, y - 12, 1.7, 1.4, 9); t.cap(x + 9, y - 6, x + 8, y - 12, 1.7, 1.4, 9) }, W_); b.set(x + 8, y - 2, R_) } else if (k === 0) { for (let i = 0; i < 5; i++) { const a = i * 1.257 - 1.57; b.part(t => t.disc(x + Math.cos(a) * 7, y + Math.sin(a) * 7, 4, 9), W_) } b.disc(x, y, 3, R_) } else for (let i = -2; i <= 2; i++) for (let j = -9; j <= 9; j++) b.set(x + j, y + i * 4 + Math.sin(j * .7) * 1.6, W_) }
  if (v === 6) for (const [x, y, k] of [[50, 56, 0], [110, 56, 1]]) { P(t => { t.cap(x, y - 6, x, y + 6, 20, 17, 9) }, (i, j) => grain(i, j, k) > .88 ? W_ : L_, D_, .2); P(t => { t.cap(x, y - 6, x, y + 5, 17, 14, 9) }, (i, j) => grain(i, j, k + 3) > .8 ? D_ : L_);
    if (k) { for (const s of [-1, 1]) { P(t => t.poly([[x + s * 13, y - 18], [x + s * 19, y - 31], [x + s * 6, y - 22]], 9), W_, L_); b.line(x + s * 11, y - 12, x + s * 3, y - 7, K, 1.2); b.disc(x + s * 7, y - 4, 2.4, W_); b.set(x + s * 7, y - 4, K) } b.part(t => t.poly([[x - 9, y + 6], [x + 9, y + 6], [x + 6, y + 13], [x - 6, y + 13]], 9), K); for (const u of [-6, -2, 2, 6]) b.line(x + u, y + 7, x + u, y + 9, W_); b.line(x, y - 2, x, y + 2, D_, 1) }
    else { for (const s of [-1, 1]) { b.line(x + s * 11, y - 9, x + s * 7, y - 12, K, .8); b.line(x + s * 7, y - 12, x + s * 3, y - 9, K, .8); b.disc(x + s * 11, y + 1, 3.4, R_) } b.part(t => t.disc(x, y - 2, 3.2, 9), W_); b.line(x - 7, y + 6, x, y + 10, K, .9); b.line(x, y + 10, x + 7, y + 6, K, .9) } }
  if (v === 7) { for (const [x, y] of [[44, 57], [86, 55]]) { P(t => { t.cap(x, y, x, y + 7, 19, 19, 9) }, D_, K); P(t => t.disc(x, y, 19, 9), (i, j) => grain(i, j) > .8 ? W_ : grain(j, i) > .8 ? D_ : L_); for (let a = 0; a < 40; a++) b.set(x + Math.cos(a * .157) * 15.5, y + Math.sin(a * .157) * 15.5, D_); b.poly([[x - 2.5, y - 9], [x + 2.5, y - 9], [x + 3, y + 8], [x - 3, y + 8]], K); b.line(x - 9, y - 3, x - 9, y + 3, K, 1); b.line(x + 9, y - 3, x + 9, y + 3, K, 1) }      // like the guard of a sword
    slab(113, 50, 20, 22, (i, j) => Math.abs(i - 123) > 8 || Math.abs(j - 61) > 9 ? L_ : grain(Math.floor(i / 3), Math.floor(j / 3)) > .55 ? D_ : K, L_, D_, 9); for (const [x, y] of [[118, 57], [124, 62], [119, 67], [127, 56]]) { b.disc(x, y, 2, D_); b.set(x + 1, y - 1, L_) } }
  if (v === 8) { const top = 18 + eaten * 9; if (eaten < 4) { P(t => t.poly([[80, top], [90, top + 5], [102, 38 + eaten * 4], [112, 56], [48, 56], [58, 38 + eaten * 4], [70, top + 5]], 9), (i, j) => { const s = j - top < 13 + Math.sin(i * .5) * 5 - Math.abs(i - 80) * .1; return s ? grain(i, j) > .82 ? W_ : R_ : grain(i, j) > .8 ? L_ : W_ }) }
    P(t => t.poly([[44, 54], [116, 54], [108, 70], [92, 76], [68, 76], [52, 70]], 9), (i, j) => i + j & 1 && j > 58 ? D_ : L_); b.line(50, 58, 57, 69, W_, .8); b.line(60, 57, 65, 70, W_); b.line(46, 55, 114, 55, W_); for (const x of [72, 84, 96]) b.line(x, 58, x - 4 + (x - 72) / 4, 72, L_); P(t => t.poly([[72, 76], [88, 76], [94, 82], [66, 82]], 9), L_, D_); P(t => { t.line(104, 46, 124, 26, 9, 1); }, W_) }
  if (v === 9) { const L = []; for (let i = 0; i < 26; i++) L.push([34 + grain(i, 1) * 92, 50 + grain(i, 2) * 24, i]); L.sort((p, q) => p[1] - q[1]); const keep = 26 - eaten * 6.5; for (const [x, y, i] of L) { if (i >= keep) continue; const c = [W_, R_, L_, W_, R_][i % 5], r = 4.4 + grain(i, 5) * 1.2; P(t => { t.disc(x, y, r - 1, 9); for (let a = 0; a < 7; a++) t.disc(x + Math.cos(a * .9 + i) * r, y + Math.sin(a * .9 + i) * r, 1.3, 9) }, c); b.set(x + 1, y - 2, c === W_ ? L_ : W_); b.set(x - 2, y + 2, c === L_ ? D_ : c === W_ ? L_ : K) } }
  if (eaten && v < 8) {      // bitten away from the right
    if (eaten > 3) { b.d.fill(0); return b } let l = 200, r = 0; for (let i = 0; i < b.d.length; i++) if (b.d[i]) { l = Math.min(l, i % 201); r = Math.max(r, i % 201) } const at = r - (r - l) * eaten / 4, edge = y => at + Math.abs(Math.sin(y * .33)) * 5; for (let y = 0; y < 98; y++) { const e = Math.round(edge(y)); for (let x = e; x < 201; x++) { const i = y * 201 + x; if (b.d[i]) b.d[i] = x === e ? K : 0 } }
  } return b;
};
/* the recipe on its scroll */
const scroll = v => { const key = 'scroll' + v; let c = kept.get(key); if (c) return c; const b = new Pix(201, 98); b.part(t => t.poly([[20, 9], [180, 9], [180, 84], [20, 84]], 9), W_); for (let i = 0; i < 90; i++) b.set(22 + grain(i, 1) * 156, 11 + grain(i, 2) * 71, L_); b.line(22, 13, 178, 13, R_); b.line(22, 80, 178, 80, R_); for (const x of [18, 182]) { b.part(t => t.cap(x, 4, x, 89, 4, 4, 9), D_); b.line(x + 1, 8, x + 1, 85, L_); b.part(t => { t.disc(x, 3, 3, 9); t.disc(x, 90, 3, 9) }, R_) } const p = confect(v); for (let y = 0; y < 98; y++) for (let x = 0; x < 201; x++) { const q = p.d[y * 201 + x]; if (q) b.set(x + 20, y - 6, q) } kept.set(key, c = b.canvas()); return c };
/* the plate from close by: red felt, a cup of tea, the moon */
const platter = (kind, eaten) => {
  const key = 'platter' + kind + eaten; let c = kept.get(key); if (c) return c; kept.set(key, c = mk(201, 98)); const q = c.getContext('2d'), b = new Pix(201, 98), land = kind[0] === 's' ? +kind.slice(1) : -1, pale = kind === 'kusa' || [2, 6, 7].includes(land), oval = (x, y, w, h, f) => { for (let j = -h; j <= h; j++) for (let i = -w; i <= w; i++) { const d = Math.hypot(i / w, j / h); if (d <= 1) { const v = f(d, i, j); if (v) b.set(x + i, y + j, v) } } };
  shade(q, 0, 0, 201, 34, (x, y) => .05 + Math.max(0, .42 - Math.hypot(x - 178, y - 14) / 110)); discB(q, W_, 180, 14, 8); discB(q, L_, 177, 12, 1); rect(q, K, 0, 25, 201, 1); rect(q, R_, 0, 26, 201, 72);
  for (let y = 30; y < 98; y += 4) for (let x = (y / 2) % 8; x < 201; x += 8) b.set(x, y, K);      // the weave of the felt
  oval(80, 66, 77, 29, () => K); oval(80, 62, 78, 30, (d, i, j) => d > .975 ? K : d > .9 ? (j < 0 ? pale ? L_ : D_ : pale ? W_ : L_) : d > .87 ? pale ? L_ : K : pale ? (j < -14 && (i + j & 1) ? L_ : W_) : (j + 40) % 7 === 0 && grain(Math.floor(i / 9), j) > .3 ? D_ : K);      // white ware for the dark ones, black lacquer for the pale ones
  const x0 = kind === 'tare' ? 122 : 118, r = kind === 'tare' ? 14 : 16.5, y0 = 54;
  oval(82, 77, 58, 7, (d, i, j) => pale ? (i + j & 1 ? L_ : 0) : 0);
  if (kind === 'tare') { oval(84, 74, 56, 9, (d, i, j) => d > .93 + .06 * Math.sin(i / 5) ? 0 : d > .84 ? L_ : D_); b.line(48, 80, 66, 81, W_); b.line(98, 79, 106, 78, W_); b.set(110, 77, W_) }
  if (kind === 'kinako') oval(80, 74, 66, 13, (d, i, j) => grain(i, j) > d * .95 + .02 ? grain(j, i) > .45 ? W_ : L_ : 0);
  if (land >= 0) { const p = confect(land, eaten); for (let i = 0; i < p.d.length; i++) if (p.d[i]) b.d[i] = p.d[i] } else dango(b, kind, x0, y0, r, eaten, 22);
  if (kind === 'kinako') for (let i = 0; i < 90; i++) { const x = 24 + grain(i, 3) * 112, y = 74 + grain(i, 9) * 7; b.set(x, y, i % 3 ? W_ : L_) }
  b.part(t => t.poly([[166, 52], [192, 52], [189, 82], [169, 82]], 9), W_, 0); for (let y = 56; y < 82; y++) for (let x = 167; x < 173 + (y - 56) / 6; x++) if (x + y & 1 && x > 167 + (y - 52) / 10) b.set(x, y, L_); b.line(169, 66, 190, 66, R_); b.line(169, 68, 189, 68, R_); oval(179, 52, 14, 4, d => d > .9 ? K : d > .72 ? W_ : D_); b.line(172, 53, 178, 54, L_); b.part(t => t.poly([[164, 83], [194, 83], [190, 88], [168, 88]], 9), D_);
  q.drawImage(b.canvas(), 0, 0); return c;
};
/* the same skewers, small, for the menu */
const morsel = kind => { const key = 'morsel' + kind; let c = kept.get(key); if (!c) { const b = new Pix(44, 17); dango(b, kind, kind === 'tare' ? 32 : 31, 7, kind === 'tare' ? 5 : 6, 0, 4); kept.set(key, c = b.canvas()) } return c };
/* each at work: the picture on the left of the shop screen, 118 by 98 */
const FORGEROOM = (g, x, y, t, talk) => {
  g.drawImage(room('forge', q => { shade(q, 0, 0, 118, 98, (i, j) => .75 - Math.hypot(i - 104, j - 70) / 92); KIT(q, (b, P, box) => {
      box(78, 27, 44, 54, D_); for (let j = 0; j < 9; j++) { b.line(78, 27 + j * 6, 118, 27 + j * 6, K); for (let i = j & 1 ? 84 : 78; i < 118; i += 12) b.line(i, 27 + j * 6, i, 32 + j * 6, K) } b.line(79, 28, 117, 28, L_); P(t => t.poly([[84, 80], [84, 46], [90, 38], [112, 38], [118, 46], [118, 80]], 9), K);      // the hearth, walled with clay
      b.line(0, 7, 76, 7, K, 2); for (let i = 0; i < 76; i++) b.set(i, 7 + (md(i, 4) < 2 ? 0 : 1), md(i, 4) < 2 ? W_ : L_); for (const x of [5, 71]) { P(t => t.poly([[x, 9], [x + 3, 9], [x + 5, 13], [x + 2, 13], [x + 4, 18], [x, 18]], 9), W_) }      // a sacred rope over the workplace
      b.line(0, 24, 20, 24, K, 1.5); b.line(0, 24, 20, 24, L_); for (const [x, h] of [[3, 25], [9, 30], [15, 22]]) { const y = 18 + h; for (const [c, w] of [[K, 1.6], [L_, .4]]) { b.line(x - 2, 26, x, y, c, w); b.line(x + 2, 26, x, y, c, w); b.line(x, y, x - 2, y + 4, c, w); b.line(x - 2, y + 4, x, y + 9, c, w); b.line(x, y, x + 2, y + 4, c, w); b.line(x + 2, y + 4, x, y + 9, c, w) } b.set(x, y, W_); b.set(x, y + 1, W_) }      // tongs
      box(0, 62, 25, 27, D_); b.line(0, 68, 24, 68, K); b.line(0, 82, 24, 82, K); box(3, 71, 9, 8, K); b.line(4, 72, 11, 72, L_); b.line(1, 63, 24, 63, L_); for (const y of [65, 85]) for (const x of [2, 22]) b.set(x, y, W_);      // the box bellows
      for (const [x, y, r] of [[4, 95, 2.4], [10, 96, 2], [15, 95, 2.4], [7, 93, 2]]) { P(t => t.disc(x, y, r, 9), D_); b.set(x - 1, y - 1, L_) }
    }); rect(q, L_, 0, 90, 118, 1) }), x, y);
  { const k = OPT.calm ? 0 : Math.floor(t / 8) % 3; g.drawImage(drawn('fire' + k, b => { const o = [0, 3, -2][k], p = [0, -3, 3][k]; b.poly([[86, 79], [87, 56 + p], [93, 63], [98 + o * .4, 42 + o], [105, 59], [111 - o * .4, 48 - o], [116, 61 + p], [117, 79]], R_); b.poly([[95, 79], [98, 64 - o], [102, 69], [106 + p * .3, 62 + o], [111, 79]], W_); for (let i = 0; i < 9; i++) b.disc(87 + i * 3.6, 79, 1.6, i + k & 1 ? D_ : R_) }), x, y) }
  { const pull = !talk && t % 90 > 40 ? Math.round(3 + 3 * Math.sin((t % 90 - 40) / 8)) : 3; rect(g, K, x + 25, y + 74, pull + 5, 4); rect(g, L_, x + 25, y + 75, pull + 3, 2) }      // the bellows work between two blows
  const u = t % 90; g.drawImage(ittetsu(talk && t % 12 < 6 ? 1 : 0, t % 210 < 7 ? 1 : 0, !talk && u < 12 ? 1 : 0), x, y);
};
const TEAWALL = () => room('tea', q => { shade(q, 0, 0, 118, 98, (i, j) => .06 + Math.max(0, .5 - Math.hypot(i - 100, j - 18) / 90)); discB(q, W_, 104, 16, 9); rect(q, K, 0, 0, 118, 5); for (let i = 0; i < 6; i++) { rect(q, K, i * 20, 0, 20, 14); rect(q, i % 2 ? W_ : R_, i * 20 + 1, 0, 18, 12) }
  KIT(q, (b, P, box) => {
    for (let i = 0; i < 46; i += 2) b.line(i, 34 + (i * 7 % 3), i, 98, i % 4 ? D_ : L_); for (const y of [40, 58, 76, 94]) { b.line(0, y, 46, y, K, 1.2); b.line(0, y, 46, y, W_, .3) } box(46, 28, 3, 72, D_);      // a screen of reeds
    box(84, 26, 3, 74, D_); for (const [y, n] of [[41, 4], [55, 4]]) { box(86, y, 34, 2, L_); for (let i = 0; i < n; i++) { const X = 91 + i * 8; P(t => t.poly([[X - 3, y - 6], [X + 3, y - 6], [X + 2, y - 1], [X - 2, y - 1]], 9), (i + (y > 50)) % 3 === 1 ? R_ : W_, L_, .35); b.line(X - 2, y - 6, X + 2, y - 6, K) } }      // tea bowls, two rows
    P(t => t.poly([[90, 98], [91, 82], [120, 82], [120, 98]], 9), D_); P(t => t.poly([[100, 98], [101, 88], [113, 88], [114, 98]], 9), K); P(t => { t.cap(103, 77, 112, 77, 6, 6, 9) }, D_); P(t => t.cap(103, 71, 112, 71, 1, 1, 9), L_); b.disc(107, 69, 1.4, K); b.line(97, 80, 118, 80, L_); for (const x of [99, 103, 107]) b.set(x, 75, L_);      // the kettle on its hearth
    P(t => t.poly([[103, 98], [106, 91], [108, 94], [110, 90], [112, 98]], 9), R_)
  }) });
/* the kettle breathes */
const steam = (g, x, y, t) => { if (OPT.calm) return; for (let i = 0; i < 3; i++) { const u = (t + i * 30) % 90; if (u < 74) rect(g, u < 40 ? W_ : L_, x + 108 + Math.round(Math.sin(u / 11 + i) * 2.4), y + 67 - Math.round(u / 7), u < 24 ? 2 : 1, 1) } };
const TEAROOM = (g, x, y, t, talk, back) => {
  g.drawImage(TEAWALL(), x, y); steam(g, x, y, t); g.drawImage(ofuku(talk && t % 12 < 6 ? back ? 2 : 1 : 0, t % 180 < 7 ? 1 : 0, Math.floor(t / 16) % 4), x, y);
};
const FOLKROOM = (g, x, y, t, talk, v, glad) => { g.drawImage(TEAWALL(), x, y); steam(g, x, y, t); g.drawImage(folk(v, talk && t % 12 < 6 ? 1 : 0, t % 190 < 7 ? 1 : 0, glad ? 1 : 0), x, y) };
const SEWROOM = (g, x, y, t, talk) => {
  g.drawImage(room('sew', q => { shade(q, 0, 0, 118, 98, (i, j) => .05 + Math.max(0, .42 - Math.hypot(i - 59, j - 30) / 100)); const w = new Pix(118, 98); for (let a = 0; a < 10; a++) w.line(59, 30, 59 + Math.cos(a * .628) * 90, 30 + Math.sin(a * .628) * 90, D_); for (const d of [24, 38, 52, 68]) for (let a = 0; a < 10; a++) w.line(59 + Math.cos(a * .628) * d, 30 + Math.sin(a * .628) * d, 59 + Math.cos(a * .628 + .628) * d, 30 + Math.sin(a * .628 + .628) * d, D_);
    for (const [i, j] of [[1, 24], [4, 38], [6, 52], [9, 38], [0, 52], [3, 24]]) w.set(59 + Math.cos(i * .628) * j, 30 + Math.sin(i * .628) * j, W_); q.drawImage(w.canvas(), 0, 0);
    KIT(q, (b, P, box) => {
      P(t => t.cap(-2, 3, 120, 3, 1, 1, 9), L_); for (const [x, p, h] of [[1, SCALE(R_, W_), 30], [18, STRIPE(L_, D_, 4), 21], [87, KIKKO(D_, L_), 21], [102, CHECK(W_, D_), 30]]) { box(x, 5, 14, h - 5, p); P(t => t.cap(x + 1, 5, x + 13, 5, 3, 3, 9), D_); b.line(x + 1, 4, x + 13, 4, L_) }      // cloth let down from the bar
      const bolt = (x, y, c) => { P(t => t.disc(x, y, 4.4, 9), c); b.disc(x, y, 1.8, K); b.set(x, y, W_); b.set(x + 2, y - 2, W_) };
      box(-2, 69, 12, 2, D_); box(-2, 84, 12, 2, D_); for (const [y, c] of [[64, L_], [79, W_], [93, L_]]) bolt(4, y, c);      // rolls of cloth on their shelf
      box(100, 82, 20, 18, D_); b.line(100, 90, 118, 90, K); b.disc(109, 86, 1, W_); b.disc(109, 94, 1, W_); b.line(101, 83, 118, 83, L_); P(t => t.cap(112, 78, 118, 78, 3, 3, 9), W_, L_); for (const [i, h] of [[111, 68], [114, 65], [117, 69]]) { b.line(i, 76, i + (i - 114) * .3, h, L_); b.set(i + (i - 114) * .3, h, W_) }      // drawers, a cushion full of needles, a reel
    }) }), x, y);
  g.drawImage(okinu(talk && t % 12 < 6 ? 1 : 0, t % 200 < 7 ? 1 : 0, Math.floor(t / 14) % 4), x, y);
};
/* the corner of a dark road where he has set his lantern down */
function stall(g, x, y, t, talk) {
  if (!peddler.bg) { const c = peddler.bg = mk(118, 98), q = c.getContext('2d'); shade(q, 0, 0, 118, 98, (i, j) => { const d = Math.hypot(i - 100, (j - 26) * 1.1); return Math.max(j > 86 ? .2 : .03, .52 - d / 110) + (j > 86 ? .1 : 0) }); rect(q, L_, 0, 87, 118, 1); q.fillStyle = PAL[K]; for (const [a, w] of [[4, 3], [14, 2], [112, 4]]) q.fillRect(a, 0, w, 87);
    KIT(q, (b, P, box) => {
      P(t => t.poly([[-2, -2], [120, -2], [120, 3], [-2, 5]], 9), D_); for (let i = 3; i < 118; i += 7) { P(t => t.disc(i, 5, 2.4, 9), D_); b.set(i, 5, L_) }      // the edge of someone's roof
      for (const y of [30, 58]) b.line(0, y, 14, y, D_); P(t => t.poly([[72, 98], [79, 89], [120, 89], [120, 98]], 9), (x, y) => md(x + y * 2, 6) < 2 ? D_ : L_); b.line(79, 90, 118, 90, W_);      // a mat for the goods
      box(91, 62, 26, 27, D_); for (const y of [63, 72, 81]) { b.line(91, y - 1, 117, y - 1, K); b.line(92, y, 103, y, L_); b.line(105, y, 116, y, L_); for (const x of [98, 110]) { b.disc(x, y + 4, 1, K); b.set(x, y + 4, W_) } } b.line(104, 62, 104, 89, K);      // his chest of small drawers
      P(t => t.poly([[92, 61], [97, 55], [102, 61]], 9), R_); b.line(95, 60, 99, 57, W_); P(t => { t.disc(110, 57, 3.4, 9); t.disc(110, 52, 2, 9) }, L_); b.set(109, 56, W_)      // a bundle and a gourd on top
    }) }
  g.drawImage(peddler.bg, x, y);
  const s = OPT.calm ? 0 : Math.round(Math.sin(t / 50)); rect(g, L_, x + 100, y, 1, 12); rect(g, K, x + 90 + s, y + 11, 21, 29); rect(g, R_, x + 91 + s, y + 12, 19, 3); rect(g, W_, x + 91 + s, y + 15, 19, 21); rect(g, R_, x + 91 + s, y + 36, 19, 3); text(g, '六', x + 93 + s, y + 17, R_);
  g.drawImage(tanuki(talk && t % 12 < 6 ? 1 : 0, t % 190 < 7 ? 1 : 0, Math.floor(t / 14) % 4), x, y);
}

/* ---------- 矢弾き: behind the forge ---------- */
/* the back yard: a plank wall, straw bundles behind the ronin, the glow of the furnace behind the doll */
function yard(g) {
  let c = kept.get('yard'); if (!c) {
    kept.set('yard', c = mk(VW, VH)); const q = c.getContext('2d'), r = seeded(7); rect(q, K, 0, 0, VW, VH); shade(q, 0, 21, VW, GROUND - 20, (x, y) => .62 - Math.hypot(x - 306, (y - 84) * 1.2) / 260); for (let x = 0; x < VW; x += 26) { rect(q, K, x, 21, 1, GROUND - 20); for (let k = 0; k < 3; k++) rect(q, K, x + 4 + r() * 16, 30 + r() * 100, 1, 6 + r() * 12) } rect(q, K, 0, 46, VW, 3); rect(q, D_, 0, 49, VW, 1);
    for (const [x, w] of [[118, 34], [158, 30], [196, 36]]) { rect(q, K, x + w / 2 - 1, 49, 2, 8); rect(q, K, x - 1, 55, w + 2, 5); rect(q, L_, x, 56, w, 2); rect(q, D_, x + 6, 55, 5, 4) }      // blades waiting on their pegs
    rect(q, K, 280, 76, 40, GROUND - 76); const f = new Pix(VW, VH); f.poly([[286, 148], [288, 118], [296, 128], [301, 98], [309, 122], [314, 106], [320, 124], [320, 148]], R_); f.poly([[298, 148], [302, 126], [308, 136], [314, 128], [318, 148]], W_); q.drawImage(f.canvas(), 0, 0); rect(q, L_, 276, 72, 44, 4); rect(q, K, 276, 76, 44, 2);
    const b = new Pix(VW, VH); for (const [x, h] of [[16, 62], [38, 54]]) { b.part(t => t.poly([[x - 9, GROUND - h], [x + 9, GROUND - h], [x + 10, GROUND], [x - 10, GROUND]], 9), (X, Y) => ((X * 3 + Y * 5) % 7 + 7) % 7 < 2 ? D_ : L_); for (const y of [.25, .55, .85]) b.part(t => t.poly([[x - 10, GROUND - h * y - 1], [x + 10, GROUND - h * y - 1], [x + 10, GROUND - h * y + 1], [x - 10, GROUND - h * y + 1]], 9), W_) } q.drawImage(b.canvas(), 0, 0);
    rect(q, K, 0, GROUND + 1, VW, VH); rect(q, L_, 0, GROUND + 1, VW, 1); for (let i = 0; i < 60; i++) rect(q, D_, r() * VW, GROUND + 4 + r() * 24, 2 + r() * 7, 1);
  } g.drawImage(c, 0, 0);
}
/* 弓曳童子, the bow-drawing doll 一徹 built on a wheeled box. st: 0 at rest, 1 half drawn, 2 full, 3 loosed; up: aiming high, for the red arrow. It faces left; tip = the arrow's point */
function yumi(st, up, turn) {
  const key = 'yumi' + st + up + turn; let c = kept.get(key); if (c) return c;
  const b = new Pix(116, 118, 66, 106), P = (f, c, s, w) => b.part(f, c, s, w), a = up ? .72 : 0, dx = -Math.cos(a), dy = -Math.sin(a), px = -dy, py = dx, H = [2 + dx * 20, -54 + dy * 20], pull = [9, 19, 28, 7][st], S = [H[0] - dx * pull, H[1] - dy * pull];
  P(t => t.poly([[-20, -22], [22, -22], [24, -5], [-22, -5]], 9), D_, 0); b.line(-20, -20, 22, -20, R_); b.line(-21, -8, 23, -8, R_); P(t => t.disc(1, -14, 5, 9), L_); for (let i = 0; i < 6; i++) { const w = i * Math.PI / 3 + turn * .5; b.line(1, -14, 1 + Math.cos(w) * 5, -14 + Math.sin(w) * 5, K) } b.disc(1, -14, 1.4, W_);
  for (const x of [-14, 16]) { P(t => t.disc(x, -4, 5, 9), L_, D_); b.disc(x, -4, 1.4, K) }
  P(t => t.poly([[-9, -38], [12, -38], [19, -22], [-15, -22]], 9), (x, y) => md(x, 6) < 3 ? D_ : L_);
  /* the far arm draws the string */
  P(t => { t.cap(8, -52, S[0] + 3 - dx * 3, S[1] + 3, 4.4, 3.4, 9); t.cap(S[0] + 3 - dx * 3, S[1] + 3, S[0], S[1], 3.2, 2.4, 9) }, CHECK(R_, W_)); 
  P(t => t.cap(2, -40, 2, -52, 9, 8, 9), CHECK(R_, W_)); P(t => t.poly([[-8, -41], [12, -41], [12, -37], [-8, -37]], 9), K); b.line(-7, -39, 11, -39, R_);
  P(t => t.cap(1, -67, 1, -65, 8.4, 7.6, 9), W_, 0); P(t => { t.poly([[-5, -72], [-2, -77], [6, -77], [11, -70], [10, -60], [6, -63], [5, -70]], 9); t.cap(4, -77, 6, -82, 2.6, 2, 9) }, D_); b.line(2, -78, 7, -77, R_, .8);
  b.line(-6, -68, -4, -68, K); b.line(0, -68, 2, -68, K); for (const x of [-5, 1]) { b.set(x, -66, up ? R_ : K); b.set(x, -65, up ? R_ : K) } b.set(-3, -61, R_); b.set(-2, -61, R_); b.set(3, -63, R_); for (const y of [-62, -61, -60]) { b.set(-5, y, L_); b.set(0, y, L_) }      // the jaw of a doll
  P(t => t.cap(-2, -53, H[0] + 2, H[1] + 1, 4.4, 3, 9), CHECK(R_, W_)); b.part(t => t.disc(H[0], H[1], 2.4, 9), W_);
  /* bow, string, arrow */
  const flex = 5 + pull * .28, at = u => [H[0] + dx * (2 - u * u * flex) + px * u * 27, H[1] + dy * (2 - u * u * flex) + py * u * 27]; for (const [c, w] of [[K, 2], [L_, .8]]) for (let i = -12; i < 12; i++) { const [x0, y0] = at(i / 12), [x1, y1] = at((i + 1) / 12); b.line(x0, y0, x1, y1, c, w) } for (const i of [-1, 1]) { const [x, y] = at(i); b.line(x, y, st === 3 ? H[0] - dx * 5 : S[0], st === 3 ? H[1] - dy * 5 : S[1], W_) }
  const tip = [S[0] + dx * 36, S[1] + dy * 36]; if (st < 3) { b.line(S[0], S[1], tip[0], tip[1], K, 1.4); b.line(S[0], S[1], tip[0], tip[1], up ? R_ : W_, .5); b.disc(tip[0], tip[1], 1.4, up ? R_ : W_); for (const i of [0, 3]) b.line(S[0] + dx * i + px * 2, S[1] + dy * i + py * 2, S[0] + dx * i - px * 2, S[1] + dy * i - py * 2, R_) }
  c = { c: b.canvas(), ox: 66, oy: 106, tip }; kept.set(key, c); return c;
}
/* an arrow in the air: point at x, y, flying along (vx, vy) */
function arrow(g, x, y, vx, vy, red, n = 22) {
  const l = Math.hypot(vx, vy) || 1, a = vx / l, b = vy / l, c = red ? R_ : W_; for (let i = -1; i <= n + 1; i++) rect(g, K, Math.round(x - a * i) - 1, Math.round(y - b * i) - 1, 3, 3); for (let i = 0; i <= n; i++) rect(g, i > n - 6 ? i % 2 ? R_ : W_ : i < 4 ? c : red ? R_ : W_, Math.round(x - a * i), Math.round(y - b * i), 1, 1);
  if (red) { for (let i = 0; i <= n; i++) rect(g, R_, Math.round(x - a * i) - 1, Math.round(y - b * i) - 1, 2, 2); for (let i = 1; i < 5; i++) rect(g, i % 2 ? R_ : W_, Math.round(x - a * (n + i * 6)), Math.round(y - b * (n + i * 6)), 2, 2); if (T % 6 < 3) rect(g, W_, Math.round(x) - 2, Math.round(y) - 2, 4, 4); return }
  rect(g, c, Math.round(x - a * 2) - 1, Math.round(y - b * 2) - 1, 3, 3);
}

/* ---------- 師匠の思い出: ten short films, one after each chief. Nothing here is red but the master's cloth ---------- */
const FILM = (() => {
  const OX = 64, OY = 112, FLOOR = 118, lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = u => { u = lim(u); return u * u * (3 - 2 * u) };
  /* a figure is painted once per pose; its origin is the ground between the feet */
  const fig = (key, f) => { key = 'film' + key; let c = kept.get(key); if (!c) { const b = new Pix(128, 122, OX, OY); f(b, (fn, c, z, a) => b.part(fn, c, z || 0, a || .3)); kept.set(key, c = b.canvas()) } return c };
  const put = (g, c, x, y, flip) => { x = Math.round(x); y = Math.round(y); if (!flip) { g.drawImage(c, x - OX, y - OY); return } g.save(); g.translate(x, y); g.scale(-1, 1); g.drawImage(c, -OX, -OY); g.restore() };
  const wide = (key, f) => { key = 'film' + key; let c = kept.get(key); if (!c) { kept.set(key, c = mk(VW, VH)); f(c.getContext('2d')) } return c };
  const pix = (g, f) => { const b = new Pix(VW, VH); f(b, (fn, c, z, a) => b.part(fn, c, z || 0, a || .3)); g.drawImage(b.canvas(), 0, 0) };
  const dark = (g, a) => { const n = Math.round(lim(a) * 8); if (n) g.drawImage(wide('veil' + n, q => { for (let y = 0; y < VH; y++) for (let x = 0; x < VW; x++) if (dith(x, y) < n / 8) rect(q, K, x, y, 1, 1) }), 0, 0) };

  /* the master: grey hair tied up, a goatee, brows like brushes. m: 0 shut, 1 singing, 2 smile, 3 chewing. e: 0 open, 1 laughing, 2 looking down or shut */
  const oldHead = (b, P, x, y, { m = 0, e = 0, band = 0 } = {}) => {
    P(t => { t.cap(x, y - 3, x + 1, y + 4, 9.4, 8, 9); t.cap(x + 9, y, x + 10, y + 2, 1.5, 1.8, 9) }, W_, L_, .16);
    P(t => { t.cap(x - 7, y - 12, x - 13, y - 18, 2.6, 2.2, 9); t.cap(x - 13, y - 18, x - 17, y - 16, 2.4, 1.6, 9) }, L_, D_, .3);
    P(t => t.poly([[x + 4, y - 12], [x - 1, y - 14], [x - 6, y - 14], [x - 11, y - 8], [x - 11, y + 2], [x - 9, y + 7], [x - 5, y + 6], [x - 6, y + 1], [x - 4, y - 3], [x + 1, y - 5], [x - 1, y - 9]], 9), L_, D_, .2);
    for (const [a, c] of [[2, -12], [-1, -7], [-6, -1], [-8, 5]]) b.line(x + a, y + c, x - 8, y - 11, D_); b.line(x + 1, y - 10, x - 6, y - 12, W_); b.line(x - 4, y - 5, x - 8, y - 9, W_); b.line(x - 8, y - 14, x - 5, y - 12, K, .6); b.line(x + 4, y - 9, x + 7, y - 9, L_);
    b.disc(x - 4, y + 2, 1.6, W_); b.set(x - 4, y + 2, L_);
    b.line(x + 2, y - 5, x + 8, y - 6, D_); b.line(x + 2, y - 4, x + 5, y - 5, D_);
    if (e === 1) { b.line(x + 3, y - 1, x + 5, y - 3, K); b.line(x + 5, y - 3, x + 7, y - 1, K) } else if (e === 2) b.line(x + 3, y - 1, x + 7, y - 1, K); else { b.line(x + 3, y - 2, x + 7, y - 2, K); b.set(x + 6, y - 1, K); b.set(x + 5, y - 1, K) }
    b.set(x + 1, y, L_); b.set(x, y + 1, L_);
    if (m === 1) { b.disc(x + 5, y + 6, 3.4, K); b.line(x + 4, y + 8, x + 6, y + 8, L_) } else if (m === 2) { b.line(x + 3, y + 5, x + 6, y + 6, K); b.set(x + 7, y + 5, K); b.set(x + 8, y + 4, K) } else if (m === 3) { b.line(x + 4, y + 5, x + 7, y + 5, K); b.disc(x + 1, y + 5, 2, W_); b.set(x + 1, y + 7, L_) } else b.line(x + 4, y + 5, x + 8, y + 5, K);
    P(t => t.poly([[x + 1, y + 9], [x + 8, y + 9], [x + 7, y + 13], [x + 5, y + 17], [x + 3, y + 13]], 9), L_); for (const i of [-4, -2, 0]) b.set(x + i, y + 8, L_);
    if (band) { P(t => t.poly([[x - 12, y - 7], [x + 9, y - 10], [x + 9, y - 7], [x - 12, y - 3]], 9), R_); P(t => { t.poly([[x - 11, y - 6], [x - 20, y - 9], [x - 19, y - 4]], 9); t.poly([[x - 11, y - 4], [x - 19, y + 2], [x - 15, y + 4]], 9) }, R_) }
  };
  /* his usual face, with the master's lids and pupils. Nothing else moves but the line over the eyes and the corners of the mouth. f: 0 usual, 1 joy, 2 anger, 3 sorrow, 4 mirth */
  const feel = (b, x, e, m) => {
    const L = (p, c = K) => { for (let i = 0; i + 1 < p.length; i++) b.line(x + p[i][0], e + p[i][1], x + p[i + 1][0], e + p[i + 1][1], c) };
    /* the line over the eyes: level / lifted in an arch / down to the nose / up at the nose / high and round */
    const N = [[[-2, -2], [2, -2]], [[-2, -2], [-1, -3], [1, -3], [2, -2]], [[-2, -4], [2, -1]], [[-2, -1], [2, -4]], [[-2, -4], [-1, -5], [1, -5], [2, -4]]][m];
    const R = [[[6, -2], [9, -2]], [[6, -2], [7, -3], [8, -3], [9, -2]], [[6, -1], [9, -4]], [[6, -4], [9, -1]], [[6, -4], [7, -5], [8, -5], [9, -4]]][m];
    L(N); L(R); L([[-2, 0], [2, 0]]); L([[6, 0], [9, 0]]); for (const q of [0, 1, 7, 8]) b.set(x + q, e + 1, K);
    if (!m) L([[3, 5], [6, 5]]); else if (m === 1) L([[2, 4], [3, 5], [6, 5], [7, 4]]); else if (m === 2 || m === 3) L([[2, 6], [3, 5], [6, 5], [7, 6]]); else { L([[2, 4], [7, 4]]); L([[3, 5], [6, 5]]) }
  };
  /* the boy, no hat and no scarf yet. The fringe hangs in points as it always did; the brows are drawn over it */
  const boyHead = (b, P, x, y, { f = 0 } = {}) => {
    P(t => { t.cap(x - 6, y - 10, x - 11, y - 16, 2.4, 3, 9); t.poly([[x - 9, y - 17], [x - 17, y - 21], [x - 18, y - 13], [x - 11, y - 12]], 9) }, D_);
    P(t => t.cap(x + 1, y, x + 2, y + 3, 9.2, 8, 9), W_, L_, .16);
    P(t => t.poly([[11, 0], [9, -8], [2, -12], [-6, -11], [-10, -5], [-10, 5], [-6, 7], [-5, 1], [-3, -3], [-1, 1], [2, -3], [4, 1], [7, -3], [9, 1]].map(([u, v]) => [x + u, y + v]), 9), D_);
    b.line(x + 2, y - 9, x - 6, y - 8, L_); b.line(x - 1, y - 7, x - 7, y - 3, L_); feel(b, x, y + 4, f);
  };
  /* the same boy grown; the 編笠 goes on top of this, at y - 5 */
  const manHead = (b, P, x, y, { f = 0 } = {}) => {
    P(t => t.cap(x + 1, y, x + 2, y + 3, 9.2, 8, 9), W_, L_, .16);
    P(t => t.poly([[x - 10, y - 6], [x - 3, y - 6], [x - 5, y], [x - 5, y + 5], [x - 9, y + 5], [x - 11, y]], 9), D_);
    P(t => t.poly([[-6, -7], [10, -7], [11, 0], [9, 1], [7, -3], [4, 1], [2, -3], [-1, 1], [-3, -3], [-5, 2], [-7, 2]].map(([u, v]) => [x + u, y + v]), 9), D_); feel(b, x, y + 4, f);
  };
  const BOY = { robe: W_, sh: L_, leg: D_, belt: K, h: .78 }, OLD = { robe: L_, sh: D_, leg: D_, belt: K, h: 1 };
  const arm = (P, w, sx, sy, hx, hy, bend) => { const mx = (sx + hx) / 2, my = (sy + hy) / 2, n = Math.hypot(hx - sx, hy - sy) || 1, ex = mx - (hy - sy) / n * bend, ey = my + (hx - sx) / n * bend; P(t => t.disc(hx, hy, 2.6, 9), W_); P(t => { t.cap(sx, sy, ex, ey, 5, 5.4, 9); t.cap(ex, ey, hx - (hx - ex) * .22, hy - (hy - ey) * .22, 5.2, 4, 9) }, w.robe, w.sh, .26) };
  const scarf = (b, P, x, y, s = 1) => { P(t => t.poly([[x - 8, y - 2], [x - 13, y + 8], [x - 15, y + 20], [x - 9, y + 22], [x - 5, y + 6]], 9), R_); P(t => t.cap(x - 6, y, x + 7, y + 1, 4.2, 3.8, 9), R_); b.line(x - 5, y + 1, x + 6, y + 2, K) };
  const trunk = (b, P, w, y0, y1, a = 0) => { P(t => t.poly([[-11 + a, y0], [10 + a, y0], [13, y1], [-14, y1]], 9), w.robe, w.sh, .26); b.line(7 + a, y0, 1, y1 - 6, D_); b.line(6 + a, y0, 0, y1 - 6, D_); P(t => t.poly([[-13, y1 - 6], [12, y1 - 6], [13, y1 - 1], [-14, y1 - 1]], 9), w.belt === K ? D_ : w.belt) };
  /* sitting cross-legged; near and far are the hands */
  const sit = (b, P, w, { near = [14, -18], far = [18, -20], nb = 4, fb = 4, head, neck, mid } = {}) => {
    const s = w === BOY ? 40 : 46; arm(P, w, 6, -s + 7, ...far, fb);
    trunk(b, P, w, -s, -8); P(t => { t.cap(-13, -6, 14, -6, 6, 6, 9); t.cap(6, -4, 20, -4, 4.4, 4, 9) }, w.leg, K, .1); b.line(-6, -8, 10, -4, K); P(t => t.disc(0, -s - 1, 4, 9), W_);
    if (neck) scarf(b, P, 0, -s + 1); head && head(b, P, 1, -s - 13); mid && mid(b, P); arm(P, w, -5, -s + 8, ...near, nb);
  };
  /* on his feet. st: legs apart, a: leaning */
  const stand = (b, P, w, { near = [8, -40], far = [12, -40], nb = 4, fb = 4, head, neck, mid, st = 6, a = 0, lift = 0 } = {}) => {
    const h = w.h, hip = -34 * h, sh = -68 * h; arm(P, w, 6 + a, sh + 8, ...far, fb);
    if (w.hak) {      // the wide pleated 袴 he fights in, over 足袋 and sandals
      for (const x of [st + 4, -st - 6]) { P(t => t.cap(x, -3, x + 6, -3, 2.6, 2.2, 9), W_); b.line(x - 3, 0, x + 9, 0, K); b.line(x - 2, -1, x + 8, -1, D_); b.set(x + 5, -3, K); b.set(x + 5, -4, K) }
      P(t => t.poly([[-4, hip], [6, hip], [st + 2, -7], [-st, -7]], 9), K); P(t => t.poly([[0, hip], [12, hip], [st + 15, -5], [st - 1, -5]], 9), D_); for (const [u, v] of [[5, st + 4], [8, st + 8], [11, st + 12]]) b.line(u, hip + 6, v, -5, K);
      P(t => t.poly([[-13, hip], [3, hip], [-st + 6, -5], [-st - 14, -5]], 9), D_); for (const [u, v] of [[-9, -st - 9], [-5, -st - 4], [-1, -st + 1]]) b.line(u, hip + 6, v, -5, K);
    } else { P(t => { t.cap(st, -2, st + 5, -2, 2.4, 2, 9) }, W_); P(t => t.cap(-st, -2 - lift, -st + 5, -2 - lift, 2.4, 2, 9), W_);
    P(t => { t.poly([[0, hip], [11, hip], [st + 6, -4], [st - 5, -4]], 9) }, w.leg, K, .2); P(t => t.poly([[-12, hip], [3, hip], [-st + 6, -4 - lift], [-st - 6, -4 - lift]], 9), w.leg, K, .16) }
    trunk(b, P, w, sh, hip + 4, a); P(t => t.disc(a, sh - 1, 4, 9), W_); if (neck) scarf(b, P, a, sh + 1); head && head(b, P, 1 + a, sh - 13); mid && mid(b, P); arm(P, w, -5 + a, sh + 9, ...near, nb);
  };
  const old = o => (b, P, x, y) => oldHead(b, P, x, y, o), boy = o => (b, P, x, y) => boyHead(b, P, x, y, o);
  const katana = (b, x, y, u, v, wood) => { b.line(x, y, u, v, K, 2); b.line(x, y, u, v, wood ? L_ : W_, .7); const a = [x + (u - x) * .22, y + (v - y) * .22]; if (!wood) { b.line(x, y, ...a, D_, 1); b.disc(...a, 2, K); b.disc(...a, 1.2, L_) } };
  const flameW = (g, x, y, t) => { const h = 9 + [0, 2, 3, 1][Math.floor(t / 7) % 4]; pix2(g, x, y, h) }, pix2 = (g, x, y, h) => { for (let j = 0; j < h; j++) { const w = Math.round(Math.sin(Math.min(1, (h - j) / h * 1.25) * Math.PI * .55) * 5 * (h - j) / h + 1); rect(g, K, x - w - 1, y - j, w * 2 + 3, 1) } for (let j = 0; j < h - 2; j++) { const w = Math.round(4 * (h - 2 - j) / h); rect(g, j < h / 3 ? W_ : L_, x - w, y - j, w * 2 + 1, 1) } };
  const steam = (g, x, y, t, c = W_, n = 5) => { for (let k = 0; k < n; k++) { const q = (t / 3 + k * 5) % (n * 5); rect(g, q > n * 3.4 ? L_ : c, x + Math.sin((t / 2 + q * 5) / 13) * (1 + q / 9), y - q, 1, 3) } };
  const planks = (q, y0, y1, a, c = K) => { for (let y = y0; y < y1; y += 5 + Math.floor((y - y0) / 5)) rect(q, c, 0, y, VW, 1) };
  /* a small bowl, a pair of straw sandals, notes of a song */
  const bowl = (g, x, y, c = D_) => { rect(g, K, x - 9, y - 9, 18, 6); rect(g, K, x - 7, y - 3, 14, 3); rect(g, K, x - 4, y, 8, 2); rect(g, c, x - 8, y - 8, 16, 4); rect(g, c, x - 6, y - 4, 12, 3); rect(g, L_, x - 8, y - 8, 16, 1); rect(g, c, x - 3, y - 1, 6, 2) };
  const waraji = (g, x, y) => { for (const d of [0, 13]) { rect(g, K, x + d, y, 12, 6); rect(g, L_, x + d + 1, y + 1, 10, 4); for (let i = 2; i < 10; i += 2) rect(g, D_, x + d + i, y + 1, 1, 4); rect(g, W_, x + d + 6, y + 1, 1, 1); rect(g, W_, x + d + 5, y + 2, 1, 2); rect(g, W_, x + d + 6, y + 4, 1, 1) } };
  const note = (g, x, y, c = W_, two) => { x = Math.round(x); y = Math.round(y); for (const [d, k] of [[1, K], [0, c]]) { rect(g, k, x - d, y - d, 4 + d * 2, 3 + d * 2); rect(g, k, x + 3 - d, y - 9 - d, 1 + d * 2, 10 + d * 2); if (two) { rect(g, k, x + 7 - d, y - 1 - d, 4 + d * 2, 3 + d * 2); rect(g, k, x + 10 - d, y - 10 - d, 1 + d * 2, 10 + d * 2); rect(g, k, x + 3 - d, y - 10 - d, 8 + d * 2, 2 + d * 2) } else rect(g, k, x + 4 - d, y - 8 - d, 3 + d * 2, 2 + d * 2) } };
  const song = (g, x, y, t, dir = 1) => { for (let i = 0; i < 4; i++) { const u = ((t + i * 24) % 96) / 96; if (t < i * 24 - 10) continue; note(g, x + dir * (8 + u * 74), y - Math.sin(u * 7 + i) * 7 - u * 26, u > .75 ? L_ : W_, i % 2) } };
  const tiedBook = (g, x, y) => { rect(g, K, x - 1, y - 1, 34, 13); rect(g, D_, x, y, 32, 11); rect(g, L_, x, y + 7, 32, 3); rect(g, W_, x, y + 8, 32, 1); for (const i of [9, 21]) rect(g, L_, x + i, y, 2, 11) };

  const S = [];
  /* 一 棒のない戸: the door is left a hand's width open, and it snows in */
  /* the elder pupil standing with a sword, from behind: raised, or resting at the fruit */
  const stopper = hit => fig('stopper' + hit, (b, P) => {
        const w = STRIPE(D_, L_); P(t => t.cap(-10, -2, -13, -2, 2.6, 2.6, 9), W_); P(t => t.cap(10, -2, 13, -2, 2.6, 2.6, 9), W_); P(t => t.poly([[-12, -32], [1, -32], [-3, -4], [-18, -4]], 9), D_, K, .3); P(t => t.poly([[-1, -32], [12, -32], [18, -4], [3, -4]], 9), D_, K, .2);
        if (hit) katana(b, 22, -58, 47, -64); else katana(b, 14, -78, -6, -104);
        P(t => t.poly([[-13, -62], [12, -62], [13, -29], [-14, -29]], 9), w); P(t => t.poly([[-14, -35], [13, -35], [13, -30], [-14, -30]], 9), L_); P(t => { t.cap(-11, -56, -16, -42, 5, 5, 9) }, w); P(t => t.disc(hit ? 22 : 13, hit ? -57 : -78, 3, 9), W_); P(t => hit ? t.cap(10, -57, 19, -56, 5.2, 4.4, 9) : (t.cap(10, -58, 18, -66, 5.2, 5, 9), t.cap(18, -66, 14, -74, 5, 4, 9)), w);
        P(t => t.disc(0, -63, 4, 9), W_); P(t => t.cap(0, -76, 0, -72, 9, 8, 9), D_); for (const x of [-5, -1, 3]) b.line(x, -68, x * .5, -83, L_); P(t => t.cap(0, -85, -1, -90, 2.4, 3, 9), D_); b.line(-3, -85, 3, -85, W_, .6) });
  /* the elder pupil seated, seen from behind */
  const brosit = n => fig('brosit' + n, (b, P) => { const w = STRIPE(D_, L_); P(t => { t.cap(-15, -5, 15, -5, 6, 6, 9) }, D_, K, .1); P(t => t.poly([[-12, -40], [11, -40], [14, -8], [-15, -8]], 9), w); P(t => t.poly([[-14, -13], [13, -13], [14, -8], [-15, -8]], 9), L_); P(t => t.cap(-11, -35, -15, -20, 5, 5, 9), w); P(t => { t.cap(10, -35, 16, -24, 5, 5, 9); t.cap(16, -24, 10, -36 - n * 2, 4, 3, 9) }, w); P(t => t.disc(0, -41, 4, 9), W_); P(t => t.cap(0, -54 + n, 0, -50 + n, 8.6, 7.6, 9), D_); for (const x of [-5, -1, 3]) b.line(x, -46 + n, x * .5, -60 + n, L_); P(t => t.cap(0, -62 + n, -1, -67 + n, 2.4, 3, 9), D_); b.line(-3, -62 + n, 3, -62 + n, W_, .6) });
  S[0] = (g, t, p, u) => {
    g.drawImage(wide('door', q => {
      shade(q, 0, 0, VW, FLOOR, (x, y) => .58 - Math.hypot(x - 132, (y - 104) * 1.1) / 260); for (let x = 12; x < 232; x += 31) rect(q, K, x, 14, 1, FLOOR - 14); rect(q, K, 0, 34, 232, 4); rect(q, D_, 0, 38, 232, 1);
      shade(q, 0, FLOOR, VW, VH, (x, y) => .5 - Math.hypot(x - 132, y - 118) / 330); rect(q, L_, 0, FLOOR, VW, 1);
      rect(q, K, 228, 14, 92, FLOOR - 14); rect(q, L_, 226, 14, 3, FLOOR - 14); rect(q, L_, 226, 20, 94, 3); shade(q, 256, 24, VW, FLOOR, () => .24); for (let x = 256; x < VW; x += 13) rect(q, K, x, 24, 1, FLOOR - 24); for (const y of [44, 96]) { rect(q, K, 256, y, 64, 6); rect(q, L_, 256, y + 1, 64, 2) } rect(q, W_, 254, 24, 2, FLOOR - 24);
      for (const x of [262, 298]) { rect(q, K, x, 66, 12, 9); rect(q, D_, x + 1, 67, 10, 7) } }), 0, 0);
    if (p === 3) {      // the night it happened: nobody by the hearth, the door as always, and a shadow that comes in
      dark(g, .55); g.save(); g.globalAlpha = 1; for (let y = FLOOR; y < 140; y++) { const w = 13 + (y - FLOOR) * .5, x = 242 - (y - FLOOR) * 3.4; for (let i = -w; i < w; i++) if (dith(Math.round(x + i), y) < .8) rect(g, L_, x + i, y, 1, 1) } const k = ease((u - 50) / 90); for (let y = FLOOR; y < FLOOR + 22 * k; y++) { const d = y - FLOOR, w = d < 13 ? 6 : d < 15 ? 3 : 5; rect(g, K, 242 - d * 3.4 - w, y, w * 2, 1) } g.restore();
      rect(g, K, 126, 106, 24, 13); rect(g, D_, 127, 107, 22, 10); return }
    const wind = OPT.calm ? 1 : 1 + Math.max(0, Math.sin(t / 37)) * 1.5; for (let i = 0; i < 26; i++) { const y = 26 + (i * 37 + t * (1 + i % 3 * .3)) % 92, x = 230 + (i * 11 + t * .4) % 24; rect(g, i % 3 ? W_ : L_, x, y, 2, 2) }
    for (let i = 0; i < 22; i++) { const k = (i * 23 + t * wind * .9) % 120, y = 40 + i * 41 % 70 + k * .42; if (y < FLOOR + 8) rect(g, i % 4 ? W_ : L_, 252 - k, y, i % 5 ? 1 : 2, 1) } for (let i = 0; i < 26; i++) { const h = Math.max(1, Math.round(6 * Math.sin(i / 26 * Math.PI) + (i % 3))); rect(g, W_, 214 + i * 1.7, FLOOR + 1 - h, 2, h + 2) }
    rect(g, K, 126, 106, 24, 13); rect(g, D_, 127, 107, 22, 10); rect(g, L_, 125, 105, 26, 2); flameW(g, 138, 105, t);
    const k = Math.floor(t / 16) % 2, look = p === 2; put(g, fig('weave' + k + look, (b, P) => { sit(b, P, OLD, { near: [22, -19 - k * 5], far: [27, -16 - k * 3], neck: 1, head: old(look ? { m: 2, e: 2 } : { e: 2 }) }); b.part(t => t.poly([[20, -16], [40, -13], [40, -7], [20, -9]], 9), (x, y) => md(x, 4) < 2 ? L_ : W_); for (const i of [0, 3, 6]) b.line(20, -14 + i / 2, 10 - i, -6 + i / 2, W_) }), 82, FLOOR + 8);
    const s = !OPT.calm && t % 6 < 3 ? 1 : 0; put(g, fig('quilt' + (p === 2), (b, P) => { P(t => t.poly([[-24, 0], [-20, -34], [-10, -49], [6, -50], [16, -38], [24, 0]], 9), (x, y) => md(x + y, 12) < 2 || md(x - y, 12) < 2 ? L_ : W_, L_, .2); boyHead(b, P, 5, -43, { f: p === 2 ? 1 : 3 }); P(t => t.poly([[-10, -34], [8, -33], [17, -40], [22, -20], [2, -18], [-14, -24]], 9), W_, L_, .24); }), 194 + s, FLOOR + 6, true);
    const br = t % 90; if (br < 34) for (let i = 0; i < 5; i++) rect(g, W_, 180 - br * .35 - i * 2, 80 - br * .15 + i % 2 * 2, 2, 1);
    put(g, brosit(0), 142 - s, 139);
    if (p === 2) { const d = ease((u - 34) / 50), x = 262 - d * 24, w = u < 90 ? Math.floor(u / 12) % 2 : 0; g.save(); g.beginPath(); g.rect(0, 0, d < .9 ? 256 : VW, VH); g.clip(); put(g, fig('guest' + w, (b, P) => { P(t => { t.cap(-6 + w * 3, -2, -9 + w * 3, -2, 2.4, 2.4, 9); t.cap(6 - w * 3, -2, 3 - w * 3, -2, 2.4, 2.4, 9) }, W_); P(t => t.poly([[-9, -20], [9, -20], [8, -4], [-8, -4]], 9), D_); P(t => t.poly([[-7, -52], [7, -52], [16, -16], [-16, -16]], 9), (x, y) => md(x * 2 + y, 5) < 1 ? D_ : L_); P(t => t.cap(-1, -58, -2, -54, 7, 6, 9), W_, 0); b.line(-6, -56, -4, -56, K); b.line(-6, -51, -4, -51, K); P(t => t.poly([[-20, -58], [-9, -68], [0, -73], [9, -68], [20, -58]], 9), L_, D_); P(t => t.poly([[-11, -66], [0, -74], [11, -66], [4, -68], [-4, -67]], 9), W_); for (const [x, y] of [[-10, -40], [8, -36], [-4, -28], [10, -24], [0, -46]]) b.disc(x, y, 1.4, W_) }), x, FLOOR + 7); g.restore() }
  };
  /* 二 柿の皮一枚: he never stops the blade in time */
  S[1] = (g, t, p, u) => {
    g.drawImage(wide('kaki', q => {
      shade(q, 0, 0, VW, FLOOR, (x, y) => .74 - y / 330 + Math.max(0, .3 - Math.hypot(x - 60, y - 36) / 160)); ridge(q, L_, 98, 6, 41, FLOOR); shade(q, 0, 112, VW, VH, (x, y) => .36 - (y - 112) / 160); rect(q, W_, 0, 112, VW, 1);
      pix(q, (b, P) => { P(t => { t.cap(14, 124, 20, 60, 9, 6, 9); t.cap(20, 60, 60, 26, 5.4, 3.4, 9); t.cap(60, 26, 142, 24, 3.2, 1.4, 9); t.cap(20, 62, 4, 22, 5, 3, 9); t.cap(64, 26, 86, 6, 2.6, 1.2, 9) }, D_, K, .4); for (const [x, y] of [[40, 34], [72, 19], [100, 21], [124, 22], [6, 28], [84, 10]]) P(t => t.poly([[x, y], [x + 7, y - 4], [x + 12, y + 1], [x + 5, y + 4]], 9), L_) });
      rect(q, K, 226, 14, 94, 100); shade(q, 236, 30, VW, 100, (x, y) => .3 + (x - 236) / 400); for (const x of [236, 276, 316]) rect(q, K, x, 30, 3, 70); rect(q, K, 206, 14, 114, 10); rect(q, L_, 204, 24, 116, 2); rect(q, K, 222, 99, 98, 14); rect(q, L_, 220, 97, 100, 5); rect(q, D_, 222, 102, 98, 2); for (const x of [232, 300]) rect(q, D_, x, 104, 6, 12) }), 0, 0);
    const fruit = (x, y, half) => { x = Math.round(x); y = Math.round(y); if (!half) { discB(g, K, x, y, 8); discB(g, L_, x, y, 7); rect(g, W_, x - 4, y - 4, 2, 2); rect(g, K, x - 5, y - 8, 11, 2); rect(g, D_, x - 4, y - 8, 9, 1) } else { const d = half; g.save(); g.beginPath(); g.rect(d < 0 ? x - 9 : x, y - 9, 9, 19); g.clip(); discB(g, K, x, y, 8); discB(g, W_, x, y, 7); discB(g, L_, x, y, 5); rect(g, K, x, y - 2, 1, 4); g.restore() } };
    const X = 138, m = p === 3, e = t % 60, sway = Math.round(Math.sin(t / 22) * 2);
    /* the master, eating what falls */
    const bite = p === 1 && e < 36, ch = Math.floor(t / 9) % 2; put(g, fig('eater' + bite + (bite || m ? ch : 0) + p, (b, P) => { sit(b, P, OLD, { near: [bite ? 18 : 20, bite ? -48 : -28], nb: 7, far: [15, -12], neck: 1, head: old({ m: bite ? ch ? 3 : 1 : p === 2 ? 2 : m ? ch ? 1 : 0 : 0, e: p === 2 ? 1 : 0 }) }); if (p === 1) { b.disc(bite ? 20 : 23, bite ? -51 : -31, 4.4, K); b.disc(bite ? 20 : 23, bite ? -51 : -31, 3.4, L_) } }), 270, 104, true);
    if (p < 2) {
      const c = p ? u % 80 : -40, st = c < 18 ? 0 : c < 30 ? 1 : c < 66 ? 2 : 0, f = c - 30; if (f < 0 || f > 44) { rect(g, W_, X, 24, 1, 32); fruit(X + sway, 62) } else { rect(g, W_, X, 24, 1, 18); const d = Math.min(f, 26), y = Math.min(118, 62 + d * d * .13); fruit(X - 3 - d * .5, y, -1); fruit(X + 4 + d * .6, y, 1) }
      put(g, fig('cutter' + st + (st === 2 && f > 8), (b, P) => stand(b, P, BOY, { st: 9, a: st === 2 ? 4 : 0, near: st === 0 ? [14, -40] : st === 1 ? [4, -72] : [24, -32], far: st === 0 ? [17, -43] : st === 1 ? [8, -74] : [27, -33], head: boy({ f: st === 2 ? 3 : 0 }), mid: b => st === 0 ? katana(b, 12, -38, 34, -66) : st === 1 ? katana(b, 6, -72, -26, -88) : katana(b, 22, -33, 56, -22) })), 94, 126);
      if (f >= 0 && f < 7) for (let i = 0; i < 60; i++) { const a = -1.9 + i / 60 * 2.2, w = (1 - f / 8) * 5 * Math.sin(i / 60 * Math.PI) + 1; rect(g, W_, 106 + Math.cos(a) * 46, 84 + Math.sin(a) * 40, w, w) }
      if (p) for (let i = 0; i < 1 + Math.floor(u / 80) * 2; i++) { rect(g, K, 226 + i * 8, 95, 7, 4); rect(g, L_, 227 + i * 8, 96, 5, 2) }
    } else {
      /* the elder pupil does it: the edge rests in the skin, and only a strip of peel comes away */
      const hit = p === 3 || u > 48; rect(g, W_, X, 24, 1, 32); fruit(X + (hit ? 0 : sway), 62); put(g, stopper(hit), 86, 128);
      if (hit) { rect(g, W_, X - 9, 58, 2, 9); const q = Math.min(1, (p === 3 ? 99 : u - 48) / 40); for (let i = 0; i < 12; i++) rect(g, W_, X - 10 + Math.sin(i / 2.4) * 2, 66 + i * q, 2, 1); if (p === 2 && u < 60) for (let i = -8; i < 9; i++) { rect(g, W_, X - 8 + i, 62, 1, 1); rect(g, W_, X - 8, 62 + i, 1, 1) } }
      put(g, fig('watch' + hit, (b, P) => stand(b, P, BOY, { st: 5, near: [-5, -24], nb: 2, far: [9, -24], fb: -2, head: boy({ f: hit ? 1 : 0 }) })), 190, 128, true);
    }
  };
  /* the room where he sings; the same room is seen from the shelf in the eighth film */
  const singRoom = () => wide('sing', q => {
    shade(q, 0, 0, VW, FLOOR, (x, y) => .6 - Math.hypot(x - 150, (y - 80) * 1.2) / 270); rect(q, K, 0, 14, VW, 9); rect(q, D_, 0, 23, VW, 1); for (const x of [58, 222]) { rect(q, K, x, 14, 7, FLOOR - 14); rect(q, D_, x + 1, 14, 2, FLOOR - 14) }
    shade(q, 70, 34, 130, 106, (x, y) => .82 - Math.hypot(x - 150, y - 80) / 200); for (let x = 70; x <= 130; x += 15) rect(q, K, x, 34, 1, 72); for (let y = 34; y <= 106; y += 14) rect(q, K, 70, y, 61, 1); rect(q, K, 68, 32, 2, 76); rect(q, K, 131, 32, 2, 76);
    rect(q, K, 244, 52, 62, 5); rect(q, L_, 244, 53, 62, 1); rect(q, K, 250, 57, 4, 8); rect(q, K, 296, 57, 4, 8); tiedBook(q, 258, 40); shade(q, 0, FLOOR, VW, VH, (x, y) => .44 - Math.hypot(x - 150, y - 118) / 400); planks(q, FLOOR, VH); rect(q, L_, 0, FLOOR, VW, 1) });
  const deaf = (k, t) => fig('deaf' + k, (b, P) => { sit(b, P, BOY, { near: [-9, -53], nb: -8, far: [13, -53], fb: -7, head: boy({ f: k ? 4 : 2 }) }) });
  const singer = (k, l) => fig('singer' + k + l, (b, P) => stand(b, P, OLD, { st: 3, lift: 0, near: l ? [-26, -78] : [-24, -58], nb: -5, far: l ? [30, -62] : [27, -84], fb: 5, a: l ? 2 : -2, head: old({ m: k ? 1 : 2, e: 1, band: 1 }) }));
  /* 三 下手な歌 */
  S[2] = (g, t, p, u) => {
    g.drawImage(singRoom(), 0, 0); const l = Math.floor(t / 26) % 2, hop = Math.abs(Math.sin(t / 26 * Math.PI)) * 6;
    if (p === 3) {      // asked why, he only looks at the book on the shelf
      put(g, fig('silent', (b, P) => stand(b, P, OLD, { st: 5, near: [-4, -36], nb: 3, far: [10, -36], fb: -2, head: old({ m: 0, e: 0, band: 1 }) })), 172, 131); put(g, fig('asking', (b, P) => stand(b, P, BOY, { st: 5, near: [6, -26], nb: 3, far: [12, -28], head: boy() })), 108, 131); if (u > 40 && Math.floor(u / 26) % 2) { for (const [x, y, w, h] of [[256, 37, 37, 1], [256, 53, 37, 1], [255, 37, 1, 17], [292, 37, 1, 17]]) rect(g, W_, x, y, w, h) } return }
    const X = p ? 158 : 196; put(g, singer(1, l), X, 131 - hop, l); 
    song(g, X + 12, 66, t, 1); song(g, X - 12, 60, t + 40, -1);
    put(g, deaf(p === 1 ? 1 : 0, t), 92 + (t % 26 < 4 ? 1 : 0), 131, p === 0 ? true : false);
    /* somebody rolling with laughter; only a back and a hand */
    if (p === 0) put(g, brosit(0), 142, 139); else pix2d(g, Math.floor(t / 9) % 2);
  };
  const pix2d = (g, q) => put(g, fig('laugh' + q, (b, P) => { P(t => { t.cap(24, -8, 2, -13 - q, 9, 12, 9); t.cap(2, -13 - q, -12, -10 - q, 11, 8, 9) }, STRIPE(D_, L_)); P(t => { t.cap(-17, -12 - q, -20, -9 - q, 7.6, 7, 9) }, D_); b.line(-22, -16 - q, -14, -17 - q, L_); P(t => { t.cap(-22, -17 - q, -29, -23 - q, 2, 2.4, 9) }, D_); P(t => { t.cap(-4, -8, -20, q ? -10 : -4, 4.4, 3.6, 9) }, STRIPE(D_, L_)); P(t => t.disc(-25, q ? -13 : -3, 2.8, 9), W_); if (!q) for (const [x, y] of [[-32, -3], [-31, -7], [-20, 1]]) b.set(x, y, W_) }), 286, 136);
  /* 四 前の背中: two backs, one stance */
  S[3] = (g, t, p, u) => {
    g.drawImage(wide('sunset', q => { shade(q, 0, 0, VW, 92, (x, y) => .3 + y / 92 * .5); discB(q, W_, 112, 78, 34); ridge(q, D_, 88, 4, 23, 100); shade(q, 0, 94, VW, VH, (x, y) => .62 - (y - 94) / 170); rect(q, W_, 0, 94, VW, 1);
      rect(q, K, 244, 14, 76, 12); rect(q, L_, 240, 26, 80, 2); rect(q, K, 252, 28, 68, 70); shade(q, 256, 34, VW, 92, () => .28); rect(q, K, 288, 28, 3, 66); rect(q, K, 236, 98, 84, 18); rect(q, L_, 232, 96, 88, 4); rect(q, D_, 236, 101, 84, 2) }), 0, 0);
    const C = 84, beat = (t % C), late = p === 0 ? Math.max(0, 12 - Math.floor(t / C) * 6) : 0, st = b => b < 34 ? 0 : b < 52 ? 1 : b < 72 ? 2 : 0, a = st(beat), z = st((beat - late + C) % C), same = p === 2 ? ease((u - 70) / 70) : 0;
    /* shadows come toward us; at the master's word the two become one */
    const cast = (x, y, s, h) => { g.fillStyle = PAL[K]; const c = back(s, 0); const lx = -.3; for (let j = 0; j < 100; j++) { const yy = Math.round(y + j * h); if (yy > 139) break; g.save(); g.globalCompositeOperation = 'source-over'; const m = shadowOf(c, s); g.drawImage(m, 0, OY - 1 - j, 128, 1, Math.round(x - OX + j * lx * h * 2), yy, 128, 1); g.restore() } };
    const X0 = 146, X1 = 78, sx = 2 * same; cast(X0 - 34 * same, 101 + sx, a, .4); cast(X1 + 34 * same, 105 - sx, z, .4);
    put(g, back(a, 1), X0, 104); put(g, back(z, 0), X1, 108);
    const m = p === 2 && u > 10; put(g, fig('porch' + (m ? Math.floor(t / 10) % 2 : 2), (b, P) => { const k = m && Math.floor(t / 10) % 2; sit(b, P, OLD, { near: [16, -22], far: [18, -14], head: old({ m: m ? k ? 1 : 2 : 0, e: m ? 1 : 0 }) }); P(t => t.poly([[-10, -45], [-7, -46], [12, -17], [9, -15]], 9), R_); P(t => t.poly([[9, -45], [6, -46], [-12, -18], [-9, -16]], 9), R_); P(t => t.poly([[-12, -41], [-20, -36], [-17, -30], [-10, -36]], 9), R_) }), 280, 102, true);
  };
  const shadowOf = (c, s) => { const key = 'filmshade' + s; let m = kept.get(key); if (!m) { kept.set(key, m = mk(128, 122)); const q = m.getContext('2d'); q.drawImage(c, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = PAL[K]; q.fillRect(0, 0, 128, 122) } return m };
  /* seen from behind, a wooden sword: 0 middle guard, 1 raised, 2 brought down. big: the one in front */
  const back = (s, big) => fig('back' + s + big, (b, P) => {
    const h = big ? .9 : .74, hip = -34 * h, sh = -66 * h, w = big ? { robe: STRIPE(D_, L_), leg: K } : { robe: W_, leg: D_ }, y = s === 1 ? sh - 14 : s === 2 ? hip - 2 : sh + 18;
    if (s !== 1) { b.line(5, y, 26, y - (s === 2 ? -8 : 26), K, 2); b.line(5, y, 26, y - (s === 2 ? -8 : 26), L_, .8) }
    P(t => t.cap(-9, -2, -11, -2, 2.6, 2.6, 9), W_); P(t => t.cap(9, -3, 11, -3, 2.6, 2.6, 9), W_); P(t => t.poly([[-12, hip], [1, hip], [-2, -4], [-17, -4]], 9), D_, big ? K : 0, .4); P(t => t.poly([[-1, hip], [12, hip], [17, -5], [2, -5]], 9), D_, big ? K : 0, .4);
    P(t => t.poly([[-13, sh], [12, sh + 3], [13, hip + 3], [-14, hip + 3]], 9), w.robe, big ? 0 : L_, .22); P(t => t.poly([[-14, hip - 3], [13, hip - 3], [13, hip + 2], [-14, hip + 2]], 9), big ? L_ : D_); b.line(0, sh + 6, 0, hip - 5, big ? D_ : L_);
    P(t => { t.cap(-11, sh + 5, s === 1 ? -14 : -15, s === 1 ? sh - 4 : sh + 17, 5, 4.6, 9); if (s === 1) t.cap(-14, sh - 4, -3, sh - 13, 4.4, 3.4, 9) }, w.robe); P(t => { t.cap(11, sh + 7, 15, s === 1 ? sh - 3 : sh + 18, 5, 4.6, 9); if (s === 1) t.cap(15, sh - 3, 5, sh - 13, 4.4, 3.4, 9); else t.cap(15, sh + 18, 9, y, 4.4, 3.4, 9) }, w.robe);
    P(t => t.disc(0, sh - 1, 4, 9), W_); P(t => t.cap(0, sh - 13, 0, sh - 9, 9, 8, 9), D_); for (const x of [-5, -1, 3]) b.line(x, sh - 5, x * .5, sh - 20, L_); P(t => { t.cap(0, sh - 22, -1, sh - 27, 2.4, 3, 9) }, D_); b.line(-3, sh - 22, 3, sh - 22, W_, .6);
    if (s === 1) { b.line(1, sh - 15, -14, sh - 40, K, 2); b.line(1, sh - 15, -14, sh - 40, L_, .8); P(t => t.disc(1, sh - 15, 3, 9), W_) }
  });
  /* 五 手をつく */
  /* the elder pupil from behind. 1: arms held out */
  const bro = k => fig('bro' + k, (b, P) => {
    const w = STRIPE(D_, L_); P(t => t.cap(-8, -2, -10, -2, 2.6, 2.6, 9), W_); P(t => t.cap(8, -2, 10, -2, 2.6, 2.6, 9), W_); P(t => t.poly([[-12, -32], [1, -32], [-1, -4], [-15, -4]], 9), D_, K, .3); P(t => t.poly([[-1, -32], [12, -32], [15, -4], [1, -4]], 9), D_, K, .2);
    P(t => t.poly([[-13, -62], [12, -62], [13, -29], [-14, -29]], 9), w); P(t => t.poly([[-14, -35], [13, -35], [13, -30], [-14, -30]], 9), L_);
    for (const s of [-1, 1]) { const [x, y] = k ? [s * 32, -50] : [s * 16, -30]; P(t => t.disc(x, y, 2.8, 9), W_); P(t => t.cap(s * 11, -56, x - (k ? s * 4 : 0), y - (k ? 0 : 4), 5.2, 5, 9), w) }
    P(t => t.disc(0, -63, 4, 9), W_); P(t => t.cap(0, -76, 0, -72, 9, 8, 9), D_); for (const x of [-5, -1, 3]) b.line(x, -68, x * .5, -83, L_); P(t => t.cap(0, -85, -1, -90, 2.4, 3, 9), D_); b.line(-3, -85, 3, -85, W_, .6) });
  S[4] = (g, t, p, u) => {
    if (p === 4) {      // today, in the snow. He does what he once saw done
      g.drawImage(wide('snow', q => { shade(q, 0, 0, VW, 104, (x, y) => .12 + y / 104 * .3); ridge(q, D_, 92, 7, 13, 110); shade(q, 0, 104, VW, VH, (x, y) => .95 - (y - 104) / 130); rect(q, W_, 0, 104, VW, 1) }), 0, 0); for (const [x, k] of [[8, 0], [236, 1], [270, 2]]) pine(g, x, 107, k, 1);
      const o = sprite('osumi', 'down0', 0, -1, 1, 0); g.drawImage(o.c, 206 - o.ox, 130 - o.oy); const s = sprite('ronin', 'kneel0', Math.floor(t / 9) % 4, 1, 0, 0, 0, PLAIN); g.drawImage(s.c, 116 - s.ox, 130 - s.oy);
      for (let i = 0; i < 60; i++) { const y = (i * 41 + t * (.4 + i % 3 * .15)) % 134 + 8, x = ((i * 67 + Math.sin(t / 40 + i) * 8 - t * .2) % 330 + 330) % 330; rect(g, i % 4 ? W_ : L_, x, y, i % 5 ? 1 : 2, i % 5 ? 1 : 2) } return }
    g.drawImage(wide('doma', q => { shade(q, 0, 0, VW, FLOOR, (x, y) => .42 + Math.max(0, .46 - Math.hypot(x - 270, (y - 70)) / 260)); rect(q, K, 0, 30, VW, 4); for (let x = 20; x < 232; x += 40) rect(q, D_, x, 34, 1, 84); rect(q, K, 236, 26, 60, FLOOR - 26); rect(q, W_, 240, 30, 52, FLOOR - 30); shade(q, 240, 30, 292, FLOOR, (x, y) => 1.05 - (y - 30) / 400); ridgeIn(q); rect(q, K, 294, 26, 4, 92); rect(q, K, 234, 26, 4, 92); shade(q, 0, FLOOR, VW, VH, (x, y) => .46 + Math.max(0, .5 - Math.abs(x - 262 + (y - 118) * 1.6) / 60) - (y - 118) / 200); rect(q, K, 0, FLOOR, VW, 1) }), 0, 0);
    /* the money box, open and empty */
    rect(g, K, 48, 116, 34, 17); rect(g, D_, 49, 120, 32, 12); rect(g, K, 51, 118, 28, 5); rect(g, K, 46, 104, 36, 13); rect(g, L_, 47, 105, 34, 10); rect(g, D_, 49, 107, 30, 6); rect(g, W_, 62, 124, 6, 4);
    const st = p < 2 ? 0 : p === 2 ? u < 50 ? 1 : 2 : u < 24 ? 3 : u < 70 ? 4 : 5;
    put(g, fig('boystill' + [3, 1, 0, 1][p], (b, P) => stand(b, P, BOY, { st: 5, near: [-5, -24], nb: 2, far: [9, -24], fb: -2, head: boy({ f: [3, 1, 0, 1][p] }) })), 226, 131, true);
    const f = [(b, P) => stand(b, P, OLD, { near: [6, -36], nb: 3, far: [36, -60], fb: 1, neck: 1, a: 2, head: old({ m: 1 }) }), (b, P) => stand(b, P, OLD, { near: [22, -54], nb: 9, far: [12, -44], fb: 5, neck: 1, head: old() }), (b, P) => stand(b, P, OLD, { near: [22, -54], nb: 9, far: [12, -44], fb: 5, neck: 1, head: old({ e: 2, m: 1 }) }),
      (b, P) => kneel(b, P, 0), (b, P) => kneel(b, P, 1), (b, P) => kneel(b, P, 2)][st]; put(g, fig('sorry' + st, f), 112, 131);
    /* the elder pupil steps between them; afterwards he stands at the door. Only ever his back */
    if (p === 1) put(g, bro(1), 262 - 96 * ease(u / 22), 133); else if (p > 1) put(g, bro(0), 268, 128);
    if (p > 1) { const d = p === 2 ? lim((u - 50) / 16) : 1; if (d > 0) for (let i = 0; i < 6; i++) { const low = d >= 1, X = low ? 130 + i * 5 : 133, Y = low ? 131 + i % 2 : 84 + ease(d) * 47 - 18 + i * 4; rect(g, K, X - 2, Y - 3, 7, 6); rect(g, i % 2 ? W_ : L_, X - 1, Y - 2, 5, 4); rect(g, K, X + 1, Y - 1, 1, 2) } }
  };
  const ridgeIn = q => { for (let i = 0; i < 52; i++) { const h = 12 + Math.sin(i / 9) * 5; rect(q, L_, 240 + i, 96 - h, 1, h) } rect(q, D_, 240, 96, 52, 1) };
  const kneel = (b, P, s) => {
    if (s === 0) { P(t => { t.cap(-16, -5, 8, -5, 5, 6, 9) }, D_, K, .1); arm(P, OLD, 8, -38, 24, -18, 3); trunk(b, P, OLD, -46, -8, 2); P(t => t.disc(3, -47, 4, 9), W_); scarf(b, P, 3, -45); oldHead(b, P, 6, -58, { e: 2 }); arm(P, OLD, -3, -38, 20, -16, 3); return }
    /* both hands on the ground: first with the head bowed, then with the brow in the dust */
    const x = s === 1 ? 14 : 19, y = s === 1 ? -31 : -15; P(t => { t.cap(-26, -5, 2, -5, 5, 6, 9) }, D_, K, .1);
    P(t => { t.cap(x + 5, y + 6, 28, -6, 4.6, 4, 9) }, L_, D_); P(t => t.disc(32, -3, 2.8, 9), W_);
    P(t => { t.cap(-20, -15, x - 4, y + 2, 10, 9.4, 9) }, L_, D_, .22); P(t => t.poly([[-19, -26], [-14, -27], [-10, -7], [-16, -6]], 9), D_);
    P(t => t.cap(x + 4, y + 1, x + 7, y + 1, 4, 4, 9), W_); P(t => t.cap(x + 3, y - 4, x + 5, y + 7, 3.6, 3.6, 9), R_); P(t => t.poly([[x + 1, y + 5], [x + 8, y + 5], [x + 7, -1], [x - 4, -1]], 9), R_);
    /* the head, bowed: mostly hair */
    P(t => t.cap(x + 14, y + 4, x + 17, y + 6, 8.6, 7.4, 9), W_, L_, .1); P(t => t.poly([[x + 6, y + 2], [x + 8, y - 5], [x + 16, y - 6], [x + 24, y], [x + 25, y + 6], [x + 19, y + 3], [x + 12, y + 7]], 9), L_, D_, .2); b.line(x + 10, y - 2, x + 20, y - 1, W_); b.line(x + 11, y + 1, x + 21, y + 2, W_); P(t => { t.cap(x + 10, y - 6, x + 8, y - 12, 2.4, 2, 9) }, L_, D_); b.line(x + 8, y - 7, x + 13, y - 7, K, .6);
    P(t => { t.cap(x - 4, y + 4, 26, -5, 5, 4.4, 9) }, L_, D_, .2); P(t => t.cap(31, -1, 34, -1, 2.8, 2.4, 9), W_);
  };
  /* 六 三つ目のおわん */
  const hearth = night => wide('hearth' + night, q => {
    shade(q, 0, 0, VW, FLOOR, night ? (x, y) => .34 - Math.hypot(x - 160, (y - 112)) / 330 : (x, y) => .72 - Math.hypot(x - 268, (y - 60)) / 420); rect(q, K, 0, 14, VW, 8); for (const x of [22, 228]) rect(q, K, x, 14, 6, FLOOR - 14);
    rect(q, K, 236, 26, 66, FLOOR - 26); if (night) { discB(q, W_, 252, 44, 8); rect(q, K, 266, 26, 36, 92); rect(q, K, 234, 26, 4, 92) } else shade(q, 238, 30, 266, FLOOR, (x, y) => 1.1 - (y - 30) / 260);
    shade(q, 266, 28, 300, FLOOR, () => night ? .12 : .36); for (let x = 268; x < 300; x += 8) rect(q, K, x, 28, 1, 90); rect(q, night ? D_ : W_, 265, 26, 1, 92);
    shade(q, 0, FLOOR, VW, VH, night ? (x, y) => .3 - Math.abs(x - 160) / 700 : () => .5); planks(q, FLOOR, VH); rect(q, L_, 0, FLOOR, VW, 1); rect(q, K, 130, 119, 60, 14); rect(q, L_, 129, 117, 62, 2); rect(q, D_, 132, 121, 56, 9); rect(q, K, 159, 14, 2, 72);
    pix(q, (b, P) => { P(t => { t.poly([[146, 90], [174, 90], [172, 106], [165, 111], [155, 111], [148, 106]], 9) }, D_, K, .3); P(t => t.poly([[143, 87], [177, 87], [177, 91], [143, 91]], 9), L_); b.line(148, 88, 160, 78, L_); b.line(172, 88, 160, 78, L_) }) });
  /* three bowls, large: his own, the boy's, and one for a seat with nobody on it */
  const threeBowls = (g, t, p, u) => {
    g.drawImage(wide('tray', q => { shade(q, 0, 0, VW, VH, (x, y) => .3 + y / 420); for (const y of [30, 62, 100]) rect(q, K, 0, y, VW, 1); pix(q, (b, P) => { P(t => t.poly([[14, 98], [306, 98], [318, 130], [2, 130]], 9), D_); P(t => t.poly([[2, 131], [318, 131], [318, 137], [2, 137]], 9), L_) });
      /* a flat cushion behind the third, still plump */ pix(q, (b, P) => P(t => t.poly([[214, 38], [298, 38], [310, 62], [202, 62]], 9), (x, y) => md(x + y, 10) < 2 ? D_ : L_)) }), 0, 0);
    for (let i = 0; i < 3; i++) { const full = i < 2 || p === 2 || u > 84; put(g, fig('big' + full, (b, P) => { P(t => t.poly([[-13, -8], [13, -8], [11, 0], [-11, 0]], 9), W_, L_); P(t => t.poly([[-35, -40], [35, -40], [31, -22], [20, -8], [-20, -8], [-31, -22]], 9), W_, L_, .24); P(t => { for (let k = -34; k < 35; k++) t.line(k, -41 - Math.sqrt(1 - k * k / 1225) * 7, k, -41 + Math.sqrt(1 - k * k / 1225) * 7, 9) }, W_); for (let k = -30; k < 31; k++) { const h = Math.sqrt(1 - k * k / 930) * 4.6; b.line(k, -41 - h, k, -41 + h, full ? L_ : D_) } if (full) for (const [x, y] of [[-12, -42], [4, -40], [15, -43], [-3, -44]]) b.line(x, y, x + 5, y, W_); b.line(-29, -24, 29, -24, D_); b.line(-27, -21, 27, -21, D_) }), 60 + i * 98, 124); if (full && !(p === 2 && u > 50 && i === 2)) for (const d of [-9, 8]) steam(g, 60 + i * 98 + d, 72, t + d * 3 + i * 20, W_, 9) }
    if (p === 1) { const d = u < 76 ? ease((u - 52) / 24) : 1 - ease((u - 104) / 22), x = 256 + (1 - d) * 110, y = 66 - (1 - d) * 20, tip = u > 78 && u < 100; if (d > 0) { put(g, fig('ladle' + tip, (b, P) => { b.line(12, -4, 60, -34, K, 3.4); b.line(12, -4, 60, -34, L_, 2); P(t => { for (let k = -13; k < 14; k++) t.line(k, tip ? -4 : -6, k, -6 + Math.sqrt(1 - k * k / 190) * 13, 9) }, D_); b.line(-12, -6, 12, -6, tip ? L_ : W_, 1) }), x, y); if (tip) { rect(g, K, x - 5, y + 2, 7, 18); rect(g, W_, x - 4, y + 2, 5, 18) } } }
    if (p === 2) { const d = ease((u - 24) / 34), y = 84 - (1 - d) * 74, hands = u < 76 ? 0 : ease((u - 76) / 24) * 70; put(g, fig('drape' + (d > .9), (b, P) => { if (d > .9) { P(t => t.poly([[-43, 26], [-41, 6], [-34, -9], [34, -9], [41, 6], [43, 26], [30, 18], [18, 28], [4, 20], [-12, 29], [-26, 19]], 9), R_); for (const [x, y0, z, w] of [[-30, -4, -34, 12], [-10, 0, -13, 18], [12, -2, 14, 16], [30, -4, 35, 14]]) b.line(x, y0, z, w, K) } else { P(t => t.poly([[-43, -6], [43, -6], [38, 12], [14, 8], [-10, 13], [-38, 9]], 9), R_); b.line(-20, -2, -22, 6, K); b.line(14, -2, 16, 5, K) } }), 256, y); if (hands < 70) for (const s of [-1, 1]) put(g, fig('hand', (b, P) => { P(t => { t.poly([[10, -12], [30, -109], [62, -109], [25, 3]], 9) }, L_, D_, .3); P(t => { t.cap(14, -4, 4, 2, 7, 6, 9); for (const k of [0, 5, 10]) t.cap(4, -2 + k * .7, -7 + k * .3, 2 + k, 2.4, 2.2, 9) }, W_, 0); b.line(-3, 3, 5, 1, L_); b.line(-1, 8, 6, 5, L_) }), 256 + s * 38, y - 2 - hands, s < 0) }
  };
  S[5] = (g, t, p, u) => {
    if (p === 1 && u >= 50 || p === 2 && u < 116) return threeBowls(g, t, p, u);
    const night = p === 3; g.drawImage(hearth(night ? 1 : 0), 0, 0); if (!night || u < 90) flameW(g, 160, 122, t); else for (let i = 0; i < 5; i++) rect(g, i % 2 ? L_ : D_, 150 + i * 5, 121, 3, 2);
    if (!night) {
      steam(g, 160, 84, t); const c = t % 110, eat = p === 0 && c < 50 ? 1 : 0, eb = p === 0 && c > 56 ? 1 : 0, serve = 0, tuck = 0, look = p > 0 ? 1 : 0;
      put(g, fig('meal' + eat + serve + tuck + look, (b, P) => { const up = serve || tuck; sit(b, P, OLD, { near: [eat ? 14 : up ? 38 : 18, eat ? -50 : up ? -18 : -26], nb: up ? 2 : 7, far: [up ? 34 : 22, up ? -14 : -24], fb: up ? 1 : 4, head: old({ e: look ? 0 : 2 }) }); if (serve) { b.line(38, -18, 52, -14, K, 1.4); b.line(38, -18, 52, -14, L_, .5); P(t => t.disc(54, -12, 3, 9), L_) } else if (!tuck) bowlP(b, P, eat ? 17 : 22, eat ? -53 : -29) }), 80, 132);
      put(g, fig('mealboy' + eb + (p > 0), (b, P) => { sit(b, P, BOY, { near: [eb ? 13 : 17, eb ? -44 : -24], nb: 6, far: [20, -22], head: boy({ f: p ? 3 : 1 }) }); bowlP(b, P, eb ? 15 : 20, eb ? -47 : -27) }), 246, 132, true);
      if (p === 0) put(g, brosit(c % 40 < 20 ? 1 : 0), 162, 139);
      else {      // his seat, and nobody on it
        rect(g, K, 138, 132, 48, 7); rect(g, L_, 139, 133, 46, 4); for (let i = 0; i < 46; i += 4) rect(g, D_, 139 + i, 134, 2, 2); const X = 162, Y = 135; if (p === 2) { rect(g, K, X - 12, Y - 16, 24, 9); rect(g, K, X - 9, Y - 8, 18, 5); rect(g, K, X - 5, Y - 4, 10, 4); rect(g, D_, X - 11, Y - 15, 22, 7); rect(g, D_, X - 8, Y - 8, 16, 4); rect(g, D_, X - 4, Y - 3, 8, 2); rect(g, W_, X - 11, Y - 15, 22, 2); if (p === 1 || u < 60) steam(g, X, Y - 18, t, W_, 6) }
        if (p === 2 && u > 44) { const d = ease((u - 44) / 22), y = Y - 40 + d * 22; put(g, fig('cover', (b, P) => { P(t => t.poly([[-14, 9], [-15, 2], [-10, -3], [10, -3], [15, 2], [14, 9], [9, 6], [4, 10], [-2, 7], [-8, 10]], 9), R_); b.line(-8, 0, -9, 5, K); b.line(3, 1, 4, 6, K); b.line(9, 0, 11, 4, K) }), X, y) }
      }
    } else {
      const d = u < 90 ? 0 : 1; put(g, fig('alone' + d, (b, P) => { sit(b, P, OLD, { near: [d ? 13 : 18, d ? -53 : -28], nb: 7, far: [d ? 17 : 22, d ? -50 : -26], head: old({ e: 2 }) }); bowlP(b, P, d ? 17 : 22, d ? -56 : -31) }), 100, 134);
      rect(g, K, 138, 132, 48, 7); rect(g, D_, 139, 133, 46, 4); put(g, fig('cloth', (b, P) => P(t => t.poly([[-17, -1], [-9, -5], [2, -3], [12, -6], [18, -2], [8, 2], [-8, 2]], 9), R_)), 162, 135);
    }
  };
  const bowlP = (b, P, x, y) => { P(t => { t.poly([[x - 7, y - 3], [x + 7, y - 3], [x + 5, y + 3], [x - 5, y + 3]], 9) }, D_); b.line(x - 6, y - 3, x + 6, y - 3, W_) };
  /* 七 歌のない夜: a house cut open. On the right, only a lit paper door */
  S[6] = (g, t, p, u) => {
    const morn = p === 3; g.drawImage(wide('sick' + morn, q => {
      shade(q, 0, 0, VW, VH, morn ? (x, y) => .82 - y / 500 : (x, y) => .1 + Math.max(0, .1 - y / 600)); if (!morn) { const r = seeded(9); for (let i = 0; i < 26; i++) rect(q, L_, r() * VW, 14 + r() * 14, 1, 1) }
      rect(q, K, 14, 30, 292, 110); shade(q, 18, 36, 182, FLOOR, morn ? (x, y) => .66 - y / 700 : (x, y) => .44 - Math.hypot(x - 128, y - 100) / 260); rect(q, K, 182, 30, 8, 90);
      shade(q, 18, FLOOR, 302, VH, () => morn ? .5 : .3); for (let x = 30; x < 300; x += 44) rect(q, K, x, FLOOR, 1, 22); rect(q, L_, 18, FLOOR, 284, 1); pix(q, (b, P) => P(t => t.poly([[2, 34], [26, 18], [294, 18], [318, 34]], 9), D_)); for (let x = 12; x < 312; x += 9) rect(q, K, x, 20, 1, 14) }), 0, 0);
    /* the light behind the paper breathes; once, it goes out for a moment */
    const gone = p === 2 && !OPT.calm && (u > 60 && u < 70 || u > 96 && u < 124), lit = morn ? 0 : gone ? 0 : Math.floor(t / 13) % 2 ? 1 : 2, open = morn ? 46 * ease((u - 20) / 40) : p === 1 ? 46 * (1 - ease((u - 74) / 24)) : 0;
    g.drawImage(wide('paper' + lit + morn, q => { shade(q, 190, 36, 302, FLOOR, morn ? () => .72 : lit ? (x, y) => 1.16 - lit * .03 - Math.hypot(x - 246, y - 92) / 210 : () => .16); for (let x = 190; x < 302; x += 14) rect(q, x === 246 ? K : D_, x, 36, x === 246 ? 3 : 1, 82); for (let y = 36; y < 104; y += 13) rect(q, D_, 190, y, 112, 1); rect(q, K, 190, 104, 112, 14); rect(q, D_, 192, 106, 52, 10); rect(q, D_, 250, 106, 50, 10) }), 0, 0);
    if (open > 1) { g.save(); g.beginPath(); g.rect(247, 36, open, 82); g.clip(); rect(g, morn ? K : L_, 247, 36, open, 82); if (!morn) { rect(g, K, 256, 70, 40, 3); tiedBook(g, 258, 58) } const away = morn ? ease((u - 120) / 60) : 0; if (away < 1) put(g, bro(0), 270 + away * 40, 128); g.restore(); rect(g, W_, 247 + open, 36, 2, 82) }
    /* two voices behind the paper, though only one man went in */
    if (p === 2) { const a = Math.floor(u / 34) % 2, n = 1 + Math.floor(u % 34 / 9), x = a ? 262 : 206; if (u > 16) for (let i = 0; i < Math.min(3, n); i++) { discB(g, K, x + i * 10, a ? 58 : 72, a ? 4 : 3); if (!a) discB(g, D_, x + i * 10, 72, 1) } }
    put(g, fig('patient' + morn, (b, P) => { P(t => t.cap(-44, -2, 40, -2, 3, 3, 9), W_); P(t => t.cap(-40, -9, -32, -9, 4, 4, 9), L_); 
      P(t => { t.cap(-32, -17, -30, -17, 8, 8, 9); t.disc(-31, -26, 1.8, 9) }, W_); P(t => t.poly([[-40, -14], [-43, -20], [-38, -25], [-33, -24], [-36, -17], [-35, -11]], 9), L_); P(t => t.cap(-42, -21, -48, -23, 2.4, 2, 9), L_); b.line(-29, -23, -26, -22, K); P(t => t.poly([[-24, -18], [-20, -16], [-17, -21], [-23, -21]], 9), L_);
      P(t => t.poly([[-39, -20], [-35, -27], [-31, -26], [-34, -18]], 9), R_); P(t => { t.poly([[-24, -3], [-22, -13], [-10, -20], [14, -18], [44, -13], [48, -3]], 9) }, (x, y) => md(x + y, 14) < 2 || md(x - y, 14) < 2 ? L_ : W_, L_, .1); }), 76, 131);
    const sm = p === 0; put(g, fig('nurse' + p, (b, P) => { sit(b, P, BOY, { near: [18, -20], nb: 6, far: [22, -20], head: boy({ f: p === 2 ? 0 : 3 }) }); if (p > 1) return; P(t => t.poly([[15, -27], [35, -27], [33, -16], [28, -13], [22, -13], [17, -16]], 9), D_, K, .3); P(t => t.poly([[13, -29], [37, -29], [37, -26], [13, -26]], 9), L_) }), 156, 131, p < 2);
    if (sm) for (let k = 0; k < 9; k++) { const q = (t / 2.4 + k * 6) % 54; rect(g, q > 34 ? L_ : D_, 128 + Math.sin(q / 6 + k) * 4, 96 - q, 4 - q / 20, 4 - q / 20) }
  };
  const nearBook = () => wide('near', q => { pix(q, (b, P) => { P(t => t.poly([[70, 140], [88, 124], [250, 124], [268, 140]], 9), D_, K, .1); b.line(89, 126, 249, 126, L_); b.line(120, 124, 112, 140, W_, 1.5); b.line(218, 124, 226, 140, W_, 1.5); }); });
  /* 八 歌の訳: the same song, seen from the shelf where the book lies */
  S[7] = (g, t, p, u) => {
    if (p === 0) return S[2](g, t, 1, u); if (p === 3) return S[6](g, t, 2, u);      // both have been seen before: the song, and the night without it
    g.drawImage(wide('shelf', q => { shade(q, 0, 0, VW, VH, (x, y) => .5 - Math.hypot(x - 160, (y - 70) * 1.1) / 330); rect(q, K, 0, 14, VW, 8); for (const x of [40, 276]) { rect(q, K, x, 14, 7, 90); rect(q, D_, x + 1, 14, 2, 90) } shade(q, 0, 104, VW, VH, (x, y) => .36 - Math.abs(x - 160) / 600); rect(q, L_, 0, 104, VW, 1); for (let i = -8; i < 9; i++) for (let y = 105; y < VH; y++) rect(q, K, 160 + i * (26 + (y - 104) * .9), y, 1, 1) }), 0, 0);
    if (p === 1) {      // no one there but the book
      const a = ease(u / 90), top = 124 - 98 * a; for (let y = 124; y > top; y--) { const h = 124 - y, k = h / 98, w = (h < 40 ? 74 - h * 1.05 : 32 - Math.max(0, h - 74) * 1.2) + Math.sin(h / 6 - t / 14) * 3, x = 170 + Math.sin(h / 17 + t / 26) * 5 * k; if (w > 0) { rect(g, K, x - w, y, w * 2, 1); for (let e = 1; e < 9; e++) for (const s of [-1, 1]) if (dith(Math.round(x + s * (w + e)), y) > e / 9) rect(g, K, x + s * (w + e), y, 1, 1) } } if (a > .7) for (const s of [-1, 1]) for (let i = 0; i < 13; i++) { const h = Math.round(Math.sin(i / 12 * Math.PI) * 3.4); if (t % 130 > 6) rect(g, W_, 172 + s * (7 + i), 66 - i * .4 - h / 2, 1, Math.max(1, h)) }
      for (let i = 0; i < 3; i++) { const q = .25 + ((t + i * 26) % 78) / 78 * .75; for (let k = -22; k < 23; k++) { const A = -Math.PI / 2 + k * .05; rect(g, D_, 170 + Math.cos(A) * q * 150, 104 + Math.sin(A) * q * 86, 3, 2) } } g.drawImage(nearBook(), 0, 0); return }
    put(g, fig('deafback', (b, P) => { P(t => { t.cap(-12, -4, 12, -4, 5, 5, 9) }, D_); P(t => t.poly([[-10, -34], [10, -34], [13, -6], [-13, -6]], 9), W_, L_); P(t => { t.cap(-9, -30, -17, -38, 4, 4, 9); t.cap(-17, -38, -8, -46, 3.6, 3, 9) }, W_, L_); P(t => { t.cap(9, -30, 17, -38, 4, 4, 9); t.cap(17, -38, 8, -46, 3.6, 3, 9) }, W_); P(t => t.cap(0, -46, 0, -43, 7.6, 7, 9), D_); b.line(-3, -40, -1, -51, L_); b.line(3, -40, 1, -51, L_); P(t => t.cap(0, -54, -2, -58, 2, 2.6, 9), D_); for (const x of [-8, 8]) P(t => t.disc(x, -45, 2.4, 9), W_) }), 84, 116);
    const k = Math.floor(t / 13) % 2, calm = ease((u - 30) / 110); put(g, fig('face' + k, (b, P) => {
      P(t => t.poly([[-46, 4], [-42, -28], [-22, -40], [22, -40], [42, -28], [46, 4]], 9), L_, D_, .2); P(t => t.poly([[-9, -42], [9, -42], [0, -16]], 9), W_); b.line(-11, -41, 0, -14, D_, 1); b.line(11, -41, 0, -14, D_, 1); P(t => t.cap(0, -46, 0, -40, 8, 9, 9), W_, L_, .3);
      P(t => { t.disc(-23, -66, 4, 9); t.disc(23, -66, 4, 9) }, W_); P(t => { t.cap(0, -76, 0, -62, 22, 17, 9) }, W_, L_, .12); P(t => t.poly([[-23, -66], [-25, -82], [-16, -96], [0, -100], [16, -96], [25, -82], [23, -66], [19, -78], [10, -88], [-10, -88], [-19, -78]], 9), L_, D_, .16); for (const x of [-14, -7, 0, 7, 14]) b.line(x, -90, x * .6, -98, W_); P(t => { t.cap(0, -101, 4, -107, 4, 4, 9) }, L_, D_); b.line(-5, -101, 5, -101, K, 1);
      P(t => t.poly([[-23, -86], [23, -86], [24, -79], [-24, -79]], 9), R_); P(t => { t.poly([[22, -84], [36, -90], [34, -82]], 9); t.poly([[22, -82], [35, -74], [29, -71]], 9) }, R_);
      /* brows drawn together, eyes wide open: this is work, not play */
      for (const s of [-1, 1]) { b.line(s * 5, -71, s * 15, -75, D_, 1.3); b.line(s * 6, -67, s * 14, -67, K); b.disc(s * 10, -65, 2, K); b.set(s * 10 + 1, -66, W_); b.line(s * 7, -61, s * 13, -61, L_); b.line(s * 16, -56, s * 14, -50, L_) } b.line(-1, -65, -2, -58, L_); b.line(-2, -57, 2, -57, D_);
      b.disc(0, -48, k ? 6.4 : 5, K); b.line(-3, -45, 3, -45, L_, 1); P(t => t.poly([[-9, -41], [9, -41], [7, -31], [2, -22], [0, -18], [-2, -22], [-7, -31]], 9), W_, L_, .4); for (const x of [-5, -1, 3]) b.line(x, -40, x * .4, -24, L_); for (let i = -4; i < 5; i++) if (Math.abs(i) > 1) { b.set(i * 3, -44 - Math.abs(i), L_); b.set(i * 3 + 1, -46 - Math.abs(i), L_) } for (const s of [-1, 1]) { b.line(s * 5, -56, s * 11, -48, D_); b.line(s * 17, -64, s * 20, -61, D_) } b.line(-9, -77, 9, -77, L_) }), 170, 122 + (k ? 0 : 1));
    for (const [x, y, d] of [[152, 36, 0], [188, 38, 31]]) { const q = (t + d) % 70; if (q < 50) { rect(g, K, x - 1, y + q * .5 - 1, 4, 6); rect(g, W_, x, y + q * .5, 2, 4) } }
    for (let i = 0; i < 2; i++) { const r = .3 + ((t + i * 30) % 60) / 60 * .7; for (let a = -28; a < 29; a++) { const A = Math.PI / 2 + a * .03; rect(g, r > .8 ? L_ : W_, 170 + Math.cos(A) * r * 110, 72 + Math.sin(A) * r * 54, 3, r > .8 ? 1 : 2) } }
    /* what comes out of the book, and is pushed back */
    for (let i = 0; i < 9; i++) for (let j = 0; j < 40; j++) { const h = (40 - calm * 34) * (.6 + .4 * Math.sin(i * 2.3)); if (j > h) break; rect(g, K, 92 + i * 18 + Math.sin(j / 5 + t / 15 + i) * (3 + j / 6), 128 - j, 7 - j / 7, 2) }
    g.drawImage(nearBook(), 0, 0);
  };
  /* 九 団子を三本 */
  S[8] = (g, t, p, u) => {
    if (p === 3) {      // what he left: two cards of life in his own red cloth
      g.drawImage(wide('bed', q => { shade(q, 0, 0, VW, VH, (x, y) => .34 - Math.hypot(x - 160, (y - 76) * 1.2) / 700); rect(q, K, 0, 34, VW, 1); pix(q, (b, P) => { P(t => t.poly([[26, 58], [294, 58], [318, 136], [2, 136]], 9), W_); for (let i = 0; i < 9; i++) b.line(56 + i * 26, 59, 34 + i * 31, 136, L_); P(t => t.poly([[34, 40], [286, 40], [294, 58], [26, 58]], 9), L_) }) }), 0, 0);
      const o = ease((u - 24) / 40); put(g, fig('open' + Math.round(o * 4), (b, P) => { const k = Math.round(o * 4) / 4; if (k < .2) { P(t => t.poly([[-34, -30], [-22, -42], [22, -42], [34, -30], [28, -6], [-28, -6]], 9), R_); P(t => { t.poly([[-3, -40], [-24, -62], [-26, -44]], 9); t.poly([[3, -40], [24, -62], [26, -44]], 9) }, R_); b.disc(0, -41, 4, K); b.disc(0, -41, 2.6, R_); b.line(-20, -20, -6, -34, K); b.line(18, -16, 6, -33, K) } else { const w = 26 + k * 34, h = 14 + k * 12; P(t => t.poly([[-w, -26], [-w * .4, -26 - h], [w * .3, -24 - h], [w, -28], [w * .7, -4 + k * 6], [-w * .1, -8 + k * 12], [-w * .8, -6 + k * 6]], 9), R_); b.line(-w * .7, -24, -w * .3, -12, K); b.line(w * .6, -26, w * .3, -14, K) } }), 160, 122);
      if (o > .3) for (const [i, x] of [[0, 141], [1, 172]]) { const y = 90 - Math.min(1, (o - .3) / .5) * 8 + i * 4; rect(g, K, x - 13, y - 21, 26, 42); rect(g, W_, x - 12, y - 20, 24, 40); rect(g, L_, x - 9, y - 17, 18, 2); rect(g, L_, x - 9, y + 15, 18, 2); text(g, '命', x, y - 9, K, { a: .5 }) } return }
    const gone = p === 2 && u > 90, walk = p === 2 ? lim(u / 90) : 0; g.drawImage(wide('gate', q => { shade(q, 0, 0, VW, FLOOR, (x, y) => .3 - Math.abs(x - 110) / 900); rect(q, K, 0, 14, VW, 9); rect(q, K, 64, 22, 92, FLOOR - 20); shade(q, 68, 26, 152, FLOOR, (x, y) => .52 + Math.max(0, (y - 26) / 160)); discB(q, W_, 128, 74, 9); for (let x = 68; x < 152; x++) { const h = Math.round(82 - Math.sin(x / 14) * 3); rect(q, D_, x, h, 1, 8) } shade(q, 68, 90, 152, FLOOR + 1, (x, y) => .62 - Math.abs(x - 110) / 150);
      for (let y = 90; y < FLOOR; y++) { const w = 3 + (y - 90) * .55; rect(q, W_, 110 - w, y, w * 2, 1) } rect(q, L_, 62, 22, 3, 98); rect(q, L_, 155, 22, 3, 98); shade(q, 0, FLOOR, VW, VH, (x, y) => .28 + Math.max(0, .5 - Math.abs(x - 110) / (50 + (y - 118) * 1.4))); rect(q, K, 0, FLOOR, 180, 1);
      rect(q, K, 176, 104, 144, 36); rect(q, L_, 174, 102, 146, 3); shade(q, 176, 106, VW, 140, () => .2); rect(q, K, 236, 22, 84, 80); shade(q, 240, 26, VW, 102, (x, y) => .2); rect(q, K, 246, 88, 74, 14); rect(q, W_, 248, 89, 72, 5); rect(q, L_, 248, 94, 72, 7); for (let x = 256; x < 320; x += 9) rect(q, D_, x, 94, 1, 7) }), 0, 0);
    /* he goes, getting smaller */
    if (p < 2) put(g, fig('errand' + p, (b, P) => { stand(b, P, BOY, { st: 5, near: [-6, -24], nb: 2, far: [10, -26], fb: -2, head: boy({ f: p }) }); HAT(b, P, 1, -73, .95) }), 116, 128);
    if (p === 2 && !gone) { const h = 60 - walk * 46, y = 116 - walk * 24, w = h * .34, bob = Math.floor(t / 9) % 2, x = 110; rect(g, K, x - w / 2 - 1, y - h * .8, w + 2, h * .62); rect(g, W_, x - w / 2, y - h * .8 + 1, w, h * .4); rect(g, D_, x - w / 2, y - h * .42, w, h * .22); rect(g, K, x - w * .4, y - h * .2, w * .34, h * .2 - bob * 1.5); rect(g, K, x + w * .1, y - h * .2, w * .34, h * .2 - (1 - bob) * 1.5); for (let j = 0; j < h * .2; j++) { const q = w * (.18 + j / (h * .2) * .75); rect(g, K, x - q - 1, y - h + j, q * 2 + 2, 1); rect(g, j % 3 === 2 ? L_ : W_, x - q, y - h + j, q * 2, 1) } rect(g, K, x - w, y - h * .8, w * 2, 1) }
    /* tray, three cups */
    rect(g, K, 226, 98, 38, 4); rect(g, D_, 227, 98, 36, 2); for (let i = 0; i < 3; i++) { rect(g, K, 230 + i * 11, 90, 8, 9); rect(g, W_, 231 + i * 11, 91, 6, 7); rect(g, L_, 231 + i * 11, 94, 6, 1) } steam(g, 234, 88, t, L_, 3);
    const wave = p === 2 ? gone ? 2 : Math.floor(t / 13) % 2 : 3 + p, tk = p < 2 && Math.floor(t / 10) % 2 && u < 130 ? 1 : 0; put(g, fig('bye' + wave + tk, (b, P) => { sit(b, P, OLD, { near: wave > 2 ? [22, -30] : wave === 2 ? [14, -14] : [27 + wave * 6, -62 + wave * 5], nb: wave > 1 ? 4 : 9, far: [16, -12], head: old({ m: wave === 2 ? 0 : tk ? 1 : wave === 3 ? 0 : 2, e: wave === 2 ? 2 : wave === 4 ? 1 : 0 }) }) }), 196, 108, true);
    /* the small bundle waits on the folded bed */
    put(g, fig('bundle', (b, P) => { P(t => t.poly([[-11, -8], [-7, -12], [7, -12], [11, -8], [9, -1], [-9, -1]], 9), R_); P(t => { t.poly([[-1, -11], [-9, -18], [-9, -12]], 9); t.poly([[1, -11], [9, -18], [9, -12]], 9) }, R_); b.disc(0, -12, 1.4, K); b.line(-7, -5, -2, -9, K) }), 292, 90);
    if (gone) { dark(g, ease((u - 100) / 70) * .38); if (u > 100) put(g, fig('bundle', () => {}), 292, 90) }
  };
  /* 十 大きな笠: rain, a road, and a hat that comes down to the nose; at the last line, the same road today */
  const HAT = (b, P, x, y, s) => { P(t => t.poly([[x - 21 * s, y], [x - 11 * s, y - 9 * s], [x, y - 13 * s], [x + 11 * s, y - 9 * s], [x + 21 * s, y]], 9), W_, L_, .3); for (const i of [-12, -5, 3, 10]) b.line(x + i * s, y - 1, x + i * .4 * s, y - 10 * s, L_); b.line(x - 20 * s, y, x + 20 * s, y, D_) };
  S[9] = (g, t, p, u) => {
    const now = p === 3, stay = p < 2, sc = stay ? 40 : t * .55; g.drawImage(wide('rain', q => { shade(q, 0, 0, VW, 104, (x, y) => .26 + y / 104 * .26); ridge(q, D_, 84, 7, 17, 106); shade(q, 0, 104, VW, VH, (x, y) => .5 - (y - 104) / 160); rect(q, L_, 0, 104, VW, 1) }), 0, 0);
    for (let i = 0; i < 6; i++) { const x = ((i * 74 - sc) % 444 + 444) % 444 - 62; pine(g, x, 106, i) } for (let i = 0; i < 7; i++) { const x = ((i * 61 - sc * 1.4) % 427 + 427) % 427 - 40; rect(g, K, x, 128 + i % 3 * 4, 26, 2); rect(g, L_, x + 2, 128 + i % 3 * 4, 20, 1) }
    const w = Math.floor(t / 11) % 4, bob = w % 2;
    if (stay) {
      const near = p === 1 ? 1 : ease((u - 20) / 90), X = 254 - near * 84, wk = p === 0 && near < 1 ? w : 1, on = p === 1 && u > 40;
      put(g, fig('found' + wk + on + (p === 1), (b, P) => { stand(b, P, OLD, { st: p === 1 ? 6 : [9, 3, -8, 3][wk], near: on || p === 0 ? [10, -34] : [28, -52], nb: 4, far: on || p === 0 ? [14, -34] : [32, -52], neck: 1, head: old({ m: 2 }) }); if (p === 0) HAT(b, P, 1, -88, 1.2); else if (!on) HAT(b, P, 38, -52, 1.2) }), X, 130, true);
      put(g, fig('orphan' + on, (b, P) => { if (on) { P(t => t.cap(-5, -2, -2, -2, 2, 2, 9), W_); P(t => t.cap(5, -2, 8, -2, 2, 2, 9), W_); P(t => t.poly([[-8, -18], [8, -18], [9, -4], [-9, -4]], 9), D_); P(t => t.poly([[-8, -36], [7, -36], [10, -15], [-10, -15]], 9), W_, L_); P(t => t.cap(1, -44, 2, -41, 7, 6, 9), W_, L_, .2); HAT(b, P, 1, -38, 1.34); for (const [sx, hx] of [[-7, -19], [7, 20]]) { P(t => t.cap(sx, -31, hx, -34, 3.4, 2.8, 9), W_, L_, .2); P(t => t.disc(hx, -38, 2.4, 9), W_) } }
        else { P(t => { t.cap(-7, -5, 8, -6, 5, 5, 9) }, D_, K, .2); P(t => t.poly([[-9, -26], [4, -27], [10, -12], [8, -4], [-11, -4]], 9), W_, L_); boyHead(b, P, 3, -33, { f: 3 }); P(t => { t.cap(-5, -20, 6, -13, 4, 3.4, 9); t.cap(6, -13, 11, -18, 3.2, 2.6, 9) }, W_, L_); P(t => t.disc(11, -20, 2.4, 9), W_) } }), 122, 131);
    } else if (!now) {
      const m = Math.floor(t / 12) % 3 ? 1 : 2; put(g, fig('wet' + w + m, (b, P) => { stand(b, P, OLD, { st: [9, 3, -8, 3][w], lift: w === 1 ? 3 : 0, near: [[-14, -36], [-5, -34], [14, -38], [-5, -34]][w], nb: 3, far: [[14, -38], [6, -34], [-12, -36], [6, -34]][w], neck: 1, head: old({ m, e: 1 }) }); for (const [x, y] of [[-12, -30], [10, -58], [-16, -88], [12, -84]]) b.set(x, y + w * 2, W_) }), 196, 132 - bob); song(g, 214, 58, t, 1);
      put(g, fig('small' + w, (b, P) => { const Y = { robe: W_, sh: L_, leg: D_, belt: K, h: .54 }; P(t => { t.cap([5, 2, -5, 2][w], -2, [9, 5, -2, 5][w], -2, 2, 2, 9) }, W_); P(t => t.cap([-5, -1, 5, -1][w], -2, [-2, 2, 8, 2][w], -2, 2, 2, 9), W_); P(t => t.poly([[-8, -18], [8, -18], [9, -4], [-9, -4]], 9), D_); P(t => t.poly([[-8, -36], [7, -36], [10, -15], [-10, -15]], 9), W_, L_); P(t => t.cap(1, -44, 2, -41, 7, 6, 9), W_, L_, .2); b.line(4, -37, 6, -37, K); HAT(b, P, 1, -40, 1.34); for (const [sx, hx] of [[-7, -19], [7, 20]]) { P(t => t.cap(sx, -31, hx, -36, 3.4, 2.8, 9), W_, L_, .2); P(t => t.disc(hx, -40, 2.4, 9), W_) } }), 116, 134 - bob);
    } else { const s = sprite('ronin', 'road' + Math.floor(t / 8) % 4, Math.floor(t / 9) % 4, 1, 0, 0, 0, PLAIN); g.drawImage(s.c, 160 - s.ox, 130 - s.oy) }
    for (let i = 0; i < 90; i++) { const y = (i * 53 + t * 5.5) % 150 - 6, x = ((i * 97 - t * 1.6 - y * .35) % 340 + 340) % 340; rect(g, i % 4 ? W_ : L_, x, y, 1, 4); rect(g, i % 4 ? W_ : L_, x - 1, y + 4, 1, 4) } for (let i = 0; i < 14; i++) { const q = (t + i * 7) % 18; if (q < 8) { const x = (i * 71 + Math.floor((t + i * 7) / 18) * 37) % VW, y = 112 + i * 13 % 26; rect(g, W_, x - q / 2, y, 1, 1); rect(g, W_, x + q / 2, y, 1, 1) } }
    if (p === 3 && u < 14) dark(g, 1 - u / 14);
  };
  /* 兄弟子の答え: the ninetieth, before the swords are drawn */
  const smoke = (g, t, x0, y0, H, W, eyes) => { for (let h = 0; h < H; h++) { const k = h / H, w = W * (k < .45 ? 1 - k * 1.05 : .53 - Math.max(0, k - .76) * 1.5) + Math.sin(h / 6 - t / 14) * 3, x = x0 + Math.sin(h / 17 + t / 26) * 5 * k; if (w > 0) { rect(g, K, x - w, y0 - h, w * 2, 1); for (let e = 1; e < 9; e++) for (const s of [-1, 1]) if (dith(Math.round(x + s * (w + e)), y0 - h) > e / 9) rect(g, K, x + s * (w + e), y0 - h, 1, 1) } } if (eyes && t % 130 > 6) for (const s of [-1, 1]) for (let i = 0; i < 11; i++) { const h = Math.max(1, Math.round(Math.sin(i / 10 * Math.PI) * 3)); rect(g, W_, x0 + s * (5 + i), y0 - H * .66 - i * .4 - h / 2, 1, h) } };
  const HERO = { robe: W_, sh: L_, leg: D_, belt: K, h: .92, hak: 1 }, chainL = (g, x0, y0, x1, y1, a) => { const n = Math.hypot(x1 - x0, y1 - y0) / 7; for (let i = 0; i < n * a; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); rect(g, K, x - 4, y - 3, 9, 7); rect(g, i % 2 ? W_ : L_, x - 3, y - 2, 7, 5); rect(g, K, x - 1, y - 1, 3, 3) } };
  const snowNight = (g, t) => { g.drawImage(wide('snow', q => { shade(q, 0, 0, VW, 104, (x, y) => .12 + y / 104 * .3); ridge(q, D_, 92, 7, 13, 110); shade(q, 0, 104, VW, VH, (x, y) => .95 - (y - 104) / 130); rect(q, W_, 0, 104, VW, 1) }), 0, 0) };
  const flakes = (g, t) => { for (let i = 0; i < 60; i++) { const y = (i * 41 + t * (.4 + i % 3 * .15)) % 134 + 8, x = ((i * 67 + Math.sin(t / 40 + i) * 8 - t * .2) % 330 + 330) % 330; rect(g, i % 4 ? W_ : L_, x, y, i % 5 ? 1 : 2, i % 5 ? 1 : 2) } };
  S[10] = (g, t, p, u) => {
    const k = p - 5; if (p > 2) { if (p === 3) u += 200; p = p < 5 ? p - 1 : p < 9 ? 4 : p - 4 }      // the voice speaks twice over one picture; four pairs on the paper wall
    if (p === 0 || p === 6) {
      snowNight(g, t); for (const [x, k] of [[4, 4], [268, 5]]) pine(g, x, 107, k, 1); const a = p ? ease(u / 150) : 0, B = 222; if (a) smoke(g, t, B, 136, 34 + a * 84, 40 + a * 8, false);
      put(g, bro(0), B, 132); if (a > .35) { const k = (a - .35) / .65; g.drawImage(wide('eat' + Math.floor(k * 8), q => { const m = Math.floor(k * 8) / 8, c = shadowOf(bro(0), 'bro'), z = c.getContext('2d').getImageData(0, 0, 128, 122).data; for (let y = 0; y < 122; y++) for (let x = 0; x < 128; x++) if (z[(y * 128 + x) * 4 + 3] && y > 122 * (1 - m * 1.1) - dith(x, y) * 16) rect(q, K, B - OX + x, 132 - OY + y, 1, 1) }), 0, 0); if (a > .97 && t % 130 > 6) for (const s of [-1, 1]) for (let i = 0; i < 8; i++) rect(g, W_, B + s * (2 + i), 59 - i * .4 - (i > 1 && i < 6 ? 1 : 0), 1, i > 1 && i < 6 ? 3 : 1) }
      put(g, fig('hero' + (p ? 1 : 0), (b, P) => stand(b, P, HERO, { st: 6, near: p ? [16, -38] : [-6, -30], nb: p ? 4 : 2, far: p ? [20, -40] : [10, -30], fb: p ? 4 : -2, neck: 1, head: (b, P, x, y) => { manHead(b, P, x, y, { f: p ? 3 : 2 }); HAT(b, P, x, y - 5, 1.05) }, mid: b => p && katana(b, 14, -36, 50, -56) })), 88, 132); flakes(g, t); return }
    if (p === 1) {      // the night without a song, inside the room this time
      g.drawImage(singRoom(), 0, 0); dark(g, .4); smoke(g, t, 214, 112, 12 + 82 * ease(u / 90), 46, u > 80); rect(g, K, 180, 111, 70, 5); rect(g, L_, 181, 112, 68, 2); rect(g, K, 186, 116, 5, 10); rect(g, K, 240, 116, 5, 10); tiedBook(g, 198, 100); put(g, brosit(0), 112, 138); return }
    if (p === 2) {
      g.drawImage(wide('void', q => shade(q, 0, 0, VW, VH, (x, y) => .5 - Math.hypot(x - 160, (y - 82) * 1.2) / 260)), 0, 0); smoke(g, t, 52, 140, 118, 58, true); smoke(g, t + 60, 268, 140, 118, 58, true);
      put(g, fig('watchsad', (b, P) => stand(b, P, BOY, { st: 5, near: [-5, -24], nb: 2, far: [9, -24], fb: -2, head: boy({ f: 3 }) })), 160, 132); const a = ease((u - 30) / 60); chainL(g, 60, 60, 262, 112, a); chainL(g, 262, 58, 60, 110, a); return }
    if (p === 3) {      // as he once stood between him and the master
      g.drawImage(wide('void', q => shade(q, 0, 0, VW, VH, (x, y) => .5 - Math.hypot(x - 160, (y - 82) * 1.2) / 260)), 0, 0); smoke(g, t, 62, 140, 118, 60, true); put(g, fig('watchsad', (b, P) => stand(b, P, BOY, { st: 5, near: [-5, -24], nb: 2, far: [9, -24], fb: -2, head: boy({ f: 3 }) })), 244, 131, true); put(g, bro(1), 220 - 46 * ease(u / 24), 133); return }
    if (p === 4) {      // shadows on the paper
      g.drawImage(wide('paperwall', q => { rect(q, K, 0, 0, VW, VH); for (let i = 0; i < 4; i++) { const x = i * 80; shade(q, x + 3, 22, x + 78, 118, (a, b) => 1.04 - Math.hypot(a - 160, b - 90) / 420); for (let k = 1; k < 4; k++) rect(q, L_, x + 3 + k * 19, 22, 1, 96); for (let k = 1; k < 6; k++) rect(q, L_, x + 3, 22 + k * 16, 75, 1); rect(q, D_, x + 3, 120, 75, 14) } }), 0, 0);
      /* k: 0 he raises his sword, weeping; 1 the master is faster, and stops; 2 the master throws his own sword down; 3 the pupil cannot stop */
      const cut = k === 3 ? u - 96 : -1, M = 124, B = 204, up = k === 1 ? ease((u - 14) / 16) : k > 1 ? 1 : 0;
      if (cut < 4) {
        const drop = k < 2 ? 0 : k === 2 ? ease((u - 44) / 20) : 1;
        put(g, shadowOf(up ? fig('risen' + (k > 1 && drop > 0), (b, P) => stand(b, P, OLD, { st: 10, near: k > 1 && drop > 0 ? [8, -32] : [24, -58], nb: 4, far: k > 1 && drop > 0 ? [14, -34] : [27, -58], neck: 1, head: old() })) : fig('wait', (b, P) => sit(b, P, OLD, { near: [14, -16], far: [18, -14], head: old() })), up ? 'risen' + (k > 1 && drop > 0) : 'wait'), M, 120);
        put(g, shadowOf(stopper(false), 'raise'), B - (k ? 0 : 8 * (1 - ease(u / 60)) - 8) - 8, 122);
        if (up && !drop) { const L = 34 * up; for (let i = 0; i < L; i++) rect(g, K, M + 24 + i, 62 - i * .1, 1, i < 10 ? 5 : i > L - 3 ? 1 : 3); if (k === 1 && u > 34 && u < 44) for (let i = -9; i < 10; i++) { rect(g, K, M + 58 + i, 59, 1, 1); rect(g, K, M + 58, 59 + i, 1, 1) } }
        if (drop) { const y = 62 + 52 * drop * drop, s = (1 - drop) * .7; for (let i = 0; i < 44; i++) rect(g, K, M + 18 + i, y + i * s - 10 * s, 1, i < 10 ? 4 : 2) }
        if (k !== 1) for (let i = 0; i < 3; i++) { const q = (t + i * 24) % 72; if (q < 44) { const y = 50 + q * q * .034, x = B - 25 - i * 3; rect(g, K, x, y, 2, 4); rect(g, K, x - 1, y + 2, 4, 2) } }      // tears
        if (k === 3) { for (let i = 0; i < 2; i++) for (let y = 14; y < 118; y++) { const w = (30 + Math.sin(y / 9 + t / 12) * 5) * ease(u / 60); if (w > 1) rect(g, K, i ? VW - w : 0, y, w, 1) } if (u > 30 && t % 130 > 6) for (const s of [-1, 1]) for (let i = 0; i < 8; i++) rect(g, W_, VW - 15 + s * (3 + i), 56 - i * .4, 1, i > 1 && i < 6 ? 3 : 1) }
      }
      for (const x of [0, 80, 160, 240]) rect(g, K, x - 2, 14, 5, 124); rect(g, K, 0, 118, VW, 2);
      if (cut > 0) { if (cut < 8) for (let i = 0; i < 280 * lim((cut + 2) / 4); i++) { const h = Math.max(1, Math.sin(i / 280 * Math.PI) * 6 * (1 - cut / 10)); rect(g, K, 20 + i, 30 + i * .26 - h / 2, 1, h) } dark(g, ease((cut - 2) / 16) * .88) } return }
    /* the book bursts open */
    g.drawImage(wide('burst', q => { shade(q, 0, 0, VW, VH, (x, y) => .12 + Math.max(0, .75 - Math.hypot(x - 160, (y - 104)) / 170)); ridge(q, K, 126, 4, 23, VH) }), 0, 0);
    const NM = '野河骸天狐鬼足辻猫雪入鎧僧忍琉鎖影傘蛛力海舞岩'; for (let i = 0; i < 30; i++) { const q = ((u + i * 13) % 80) / 80, a = -Math.PI * (.05 + i * 7 % 30 / 30 * .9), r = q * 200; if (u + i * 13 < 80 && u < i) continue; text(g, NM[i % NM.length], 160 + Math.cos(a) * r, 108 + Math.sin(a) * r * .66, i % 3 ? W_ : K, { a: .5 }) }
    FILM.flee(g, u, t);
    pix2book(g, u);
  };
  const pix2book = (g, u) => g.drawImage(wide('openbook', q => pix(q, (b, P) => { P(t => t.poly([[108, 118], [160, 126], [212, 118], [220, 136], [160, 142], [100, 136]], 9), D_); P(t => t.poly([[112, 112], [159, 122], [159, 136], [106, 130]], 9), W_, L_, .2); P(t => t.poly([[161, 122], [208, 112], [214, 130], [161, 136]], 9), W_) })), 0, 0);
  /* cedars, no two alike: a straight stem and a crown built of clumps of leaves. h height, lo where the crown starts (0 the ground, 1 the top), w reach at the widest,
     hang: young boughs rise, old ones droop, r0 stem at the foot, old: the top has rounded off and the crown is widest halfway, thin: the weather side, stub: dead boughs left on the pole */
  const CEDAR = [
    { h: 94, lo: .42, w: 19, hang: 5, r0: 4.4, old: 1, stub: 2, seed: 11 },         // old: bare below, heavy on top
    { h: 58, lo: .05, w: 19, hang: 2, r0: 2, seed: 23 },                            // young: a cone down to the ground
    { h: 86, lo: .28, w: 18, hang: 4, r0: 3, thin: -1, stub: 1, seed: 37 },          // wind has taken one side
    { h: 76, lo: .14, w: 12, hang: 0, r0: 2.4, seed: 41 },                          // slender
    { h: 68, lo: .3, w: 21, hang: 7, r0: 4, old: 1, thin: 1, seed: 59 },            // low and broad, boughs hanging
    { h: 95, lo: .58, w: 13, hang: 2, r0: 3, stub: 4, seed: 67 },                   // grown up among others: a tall bare pole
  ];
  const cedar = (n, snow) => { const key = 'filmcedar' + n + (snow ? 's' : ''); let c = kept.get(key); if (c) return c; const o = CEDAR[n], r = seeded(o.seed), b = new Pix(60, 100), X = 28, Y = 98, T0 = Y - o.h, clumps = [];
    b.part(t => { t.cap(X, Y, X, Y - o.h * .8, o.r0, 1, 9); t.poly([[X - o.r0 - 3, Y + 1], [X - o.r0 + .5, Y - 9], [X + o.r0 - .5, Y - 9], [X + o.r0 + 2, Y + 1]], 9) }, D_); for (let y = Y - 3; y > T0 + 30; y -= 7 + r() * 4) b.line(X + 1 - o.r0 * .4, y, X + 1 - o.r0 * .4, y - 4, K);
    for (let i = 0; i < (o.stub || 0); i++) { const y = Y - o.h * o.lo * (.55 + i * .13), s = i % 2 ? 1 : -1; b.line(X + s * o.r0 * .7, y, X + s * (o.r0 + 5), y + 2, K, 1.4); b.line(X + s * o.r0 * .7, y, X + s * (o.r0 + 4), y + 2, D_) }
    for (let y = o.h * o.lo, i = 0; y < o.h - 7; y += 4.2 + r() * 2.6, i++) { const v = (y - o.h * o.lo) / (o.h * (1 - o.lo)), full = o.old ? Math.sin(Math.PI * (.24 + v * .7)) : 1 - v * .9, s = i % 2 ? 1 : -1, w = o.w * full * (.72 + r() * .4) * (o.thin === s ? .5 : 1);
      for (const [q, k] of [[1, 1], [-.55, .9]]) for (let u = .25; u < 1.01; u += .25) { const x = X + s * q * w * u, d = (3.7 - u * 1.9) * (o.w > 15 ? 1.05 : .85) * k; clumps.push([Math.max(4, Math.min(48, x)), Y - y + (o.hang + (snow ? 2 : 0)) * u * u - (o.hang ? 0 : 4 * u), d, u]) } }
    b.part(t => { for (const [x, y, d] of clumps) t.cap(x - d * .7, y, x + d * .7, y + .6, d, d * .9, 9); if (o.old) for (const [x, y, d] of [[-7, 13, 3.4], [6, 12, 3.6], [-3, 8, 3.6], [3, 6, 3.2], [-1, 3, 2.4]]) t.disc(X + x, T0 + y, d, 9); else t.poly([[X - 5, T0 + 13], [X - 2, T0 + 4], [X, T0 - 1], [X + 2, T0 + 5], [X + 5, T0 + 13]], 9) }, D_);
    /* the shade under some of the clumps */
    clumps.forEach(([x, y, d, u], i) => { if (u < .7 && i % 3) return; for (let k = -d; k <= d; k++) { const yy = Math.round(y + d * .9 - Math.abs(k) * .35); if (r() < .86 && b.d[yy * 60 + Math.round(x + k)] === D_) b.set(x + k, yy, K) } });
    if (snow) { const A = b.d.slice(), at = (x, y) => y < 0 || y > 99 ? 0 : A[y * 60 + x], low = Y - o.h * o.lo + 6; for (let x = 1; x < 59; x++) { let last = -9; for (let y = 1; y < low; y++) if (at(x, y) === D_ && at(x, y - 1) !== D_ && y - last > 6) { last = y; const k = grain(x >> 2, y >> 3, n); if (k < .3) continue; b.d[y * 60 + x] = k > .52 ? W_ : L_; if (k > .7 && at(x, y + 1) === D_) b.d[(y + 1) * 60 + x] = L_ } } for (let i = -8; i < 9; i++) { b.set(X + i, 99, W_); if (Math.abs(i) < 6) b.set(X + i, 98, i % 3 ? W_ : L_) } }
    kept.set(key, c = b.canvas()); return c };
  const pine = (g, x, y, k, snow) => g.drawImage(cedar(k, snow), Math.round(x), y - 96);
  return { S, dark, back };
})();

/* ---------- the same place, another hour ---------- 'bamboo#mist' is the bamboo grove in the morning mist. A scene paints no sky of its own while WX is set: it is
   laid as a cut-out over the sky of that hour. Only the picture changes; the numbers of a duel know nothing of it */
const stars = (g, seed, n, y1) => { const r = seeded(seed); for (let i = 0; i < n; i++) { const x = r() * 320, y = 22 + r() * (y1 - 22), c = r(); rect(g, c > .8 ? W_ : c > .4 ? L_ : D_, x, y, 1, 1); if (c > .95) { rect(g, D_, x - 1, y, 1, 1); rect(g, D_, x + 1, y, 1, 1); rect(g, D_, x, y - 1, 1, 1); rect(g, D_, x, y + 1, 1, 1) } } };
const cloud = (g, x, y, w) => { for (let j = 0; j < 3; j++) rect(g, j === 1 ? K : D_, x + [6, 0, 14][j], y + j, w - [15, 0, 34][j], 1) };
const SKY = {
  /* as in 広重: a black cloud lies along the top and thins out downwards */
  rain(g) { shade(g, 0, 0, VW, GROUND, (x, y) => { const e = 44 + 9 * Math.sin(x / 31) + 5 * Math.sin(x / 12 + 2); return y < e ? .02 + .1 * Math.max(0, Math.sin(x / 17 + y / 6)) * (y / e) : Math.min(.3, .05 + (y - e) / 210) }) },
  mist(g, n) { if (n === 'bamboo') { rect(g, D_, 0, 0, VW, GROUND); discB(g, L_, 232, 50, 15); return } shade(g, 0, 0, VW, GROUND, (x, y) => .1 + .26 * Math.min(1, y / 110)); for (let j = -14; j <= 14; j++) for (let i = -14; i <= 14; i++) if (i * i + j * j < 200 && dith(232 + i, 46 + j) < .8 - Math.max(0, j) / 26) rect(g, L_, 232 + i, 46 + j, 1, 1) },      // the sun is a pale disc in it
  night(g, n) { shade(g, 0, 0, VW, GROUND, (x, y) => .01 + Math.pow(y / GROUND, 2.4) * .2); stars(g, 61, 90, 118); const X = n === 'river' ? 238 : n === 'bamboo' ? 249 : n === 'snow' || n === 'torii' ? 254 : 92, Y = 40; shade(g, X - 34, Y - 18, X + 34, Y + 34, (x, y) => .02 + Math.max(0, .24 - Math.hypot(x - X, y - Y) / 130)); discB(g, W_, X, Y, 12); for (const [x, y, r] of [[-4, -3, 2], [4, 4, 3], [2, -6, 1]]) discB(g, L_, X + x, Y + y, r) },
  snow(g) { shade(g, 0, 0, VW, GROUND, (x, y) => .13 + .2 * (y / GROUND) + .04 * Math.sin(x / 40 + y / 14)) },
  storm(g) { shade(g, 0, 0, VW, GROUND, (x, y) => .2 + .14 * Math.sin(x / 44 + y / 17) * Math.sin(y / 23) + .1 * y / GROUND) },
  dawn(g) { shade(g, 0, 0, VW, GROUND, (x, y) => .08 + Math.pow(y / 120, 1.6) * .42 + Math.max(0, .18 - Math.hypot(x - 226, y - 62) / 300)); discB(g, R_, 226, 58, 17); cloud(g, 186, 60, 58); cloud(g, 60, 42, 70); cloud(g, 214, 44, 46) },
  /* 狐の嫁入り: it rains while the sun is out */
  sun(g) { SKY.dawn(g) },
  lamp(g) { shade(g, 0, 0, VW, GROUND, (x, y) => .01 + Math.pow(y / GROUND, 2) * .16); stars(g, 62, 110, 92) },
};
/* 竹林 in the mist: every stalk stands on the ground, each row of them paler than the one before it. The mist lies between the rows: it veils what is behind it and the stalk comes out again below */
const mistGrove = g => {
  const r = seeded(77), leaf = (c, x, y, a, l) => { const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; BG.poly(g, c, [[x, y], [(x + X) / 2 + 1.6, (y + Y) / 2 - .8], [X, Y], [(x + X) / 2 - 1.6, (y + Y) / 2 + .8]]) },
    spray = (c, x, y, d, l) => { BG.line(g, c, x, y, x + d * l, y + 4); for (const [u, a] of [[.35, 1.9], [.6, 1.1], [.8, 1.7], [1, .7], [1, 1.3]]) leaf(c, x + d * l * u, y + 4 * u, d > 0 ? a : Math.PI - a, 9) },
    lean = (x, tl, y) => Math.round(x + tl * (1 - y / GROUND) ** 1.6),
    veil = (y0, h, k, p) => { for (let y = y0 - h; y < y0 + h; y++) if (y < GROUND - 4) for (let x = 0; x < VW; x++) { const c = y0 + 5 * Math.sin(x / 41 + p) + 2 * Math.sin(x / 15 + p * 2), v = k * Math.max(0, 1 - Math.abs(y - c) / h * 1.25); if (v > dith(x, y)) rect(g, k > .8 && v - .5 > dith(x + 2, y + 1) ? L_ : D_, x, y, 1, 1) } };
  shade(g, 0, 0, VW, GROUND, (x, y) => .3 + .26 * Math.max(0, (y - 40) / 110) + .05 * Math.sin(x / 50 + y / 19)); discB(g, L_, 232, 50, 15);
  /* the far row: thin, half lost */
  for (let i = 0; i < 22; i++) { const x = 6 + i * 14.6 + r() * 8, tl = (r() - .5) * 12, o = r() * 17; for (let y = 0; y < GROUND - 4; y++) { const X = lean(x, tl, y); if ((X + y) % 2) rect(g, K, X, y, 1, 1); else rect(g, D_, X, y, 1, 1); rect(g, D_, X + 1, y, 1, 1); if (Math.floor(y + o) % 17 === 0) rect(g, K, X, y, 2, 1) } }
  veil(112, 26, .95, 1);
  /* the middle row */
  for (const [i, x] of [58, 82, 108, 131, 170, 196, 214, 262].entries()) { const tl = (r() - .5) * 14, o = r() * 22; for (let y = 0; y < GROUND - 4; y++) { const X = lean(x, tl, y), v = Math.floor(y + o) % 22; rect(g, K, X, y, 4, 1); if (v > 1) rect(g, D_, X + 1, y, 1, 1); if (v === 0) { rect(g, K, X - 1, y, 6, 1); rect(g, D_, X, y + 1, 4, 1) } } if (i % 3 !== 1) spray(K, lean(x, tl, 40 + i * 5) + (i % 2 ? 0 : 3), 34 + i * 4, i % 2 ? -1 : 1, 12) }
  veil(122, 18, .72, 3.6);
  /* the near row, at the sides, clear of the mist */
  for (const [x, w, tl] of [[10, 9, 5], [36, 7, -3], [282, 7, 4], [303, 9, -4]]) { const o = r() * 30; for (let y = 0; y < GROUND - 4; y++) { const X = lean(x, tl, y), v = Math.floor(y + o) % 30; rect(g, K, X, y, w, 1); if (v > 2) { rect(g, L_, X + 2, y, 1, 1); if ((y + X) % 2) rect(g, D_, X + 3, y, 2, 1); else rect(g, D_, X + 3, y, 1, 1) } if (v === 0) { rect(g, K, X - 1, y, w + 2, 1); rect(g, L_, X, y + 1, w, 1) } } }
  for (const [x, y, d] of [[21, 44, 1], [44, 66, 1], [36, 30, -1], [283, 40, -1], [303, 62, -1], [291, 30, 1]]) spray(K, x, y, d, 13);
  for (const [x, h] of [[27, 13], [52, 8], [276, 11], [297, 7]]) { BG.poly(g, K, [[x - h * .32 - 1, 147], [x, 145 - h], [x + h * .32 + 1, 147]]); BG.poly(g, D_, [[x - h * .22, 147], [x, 148 - h], [x + h * .22, 147]]); for (let j = 4; j < h; j += 3) BG.line(g, L_, x - j * .2, 147 - h + j, x + j * .16, 146 - h + j) }
  floor(g, .08, .3); SOIL.bamboo(g);
};
/* the deciding round is darker. A grove is all upright lines, and a net of dots would break them: every colour goes one step down instead */
const gloom = n => bgs[n + '^'] || (bgs[n + '^'] = (() => { const c = mk(VW, VH), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(scene(n), 0, 0); relit(g, (c, x, y) => c === W_ ? L_ : c === L_ ? D_ : c === D_ && (x + y) % 2 && y < GROUND ? K : 0, GROUND + 1); return c })());
const relit = (g, map, y1 = VH) => { const d = g.getImageData(0, 0, VW, y1), a = d.data, h = PAL.map(p => p ? [1, 3, 5].map(i => parseInt(p.slice(i, i + 2), 16)) : [0, 0, 0]); for (let i = 0; i < a.length; i += 4) if (a[i + 3]) { const c = h.findIndex((q, k) => k && q[0] === a[i] && q[1] === a[i + 1] && q[2] === a[i + 2]), m = c > 0 && map(c, i / 4 % VW, Math.floor(i / 4 / VW)); if (m) { a[i] = h[m][0]; a[i + 1] = h[m][1]; a[i + 2] = h[m][2] } } g.putImageData(d, 0, 0) };
/* what the hour does to the things that stand there */
const HOUR = {
  snow(g, n) {      // it lies on whatever is open to the sky
    const a = g.getImageData(0, 0, VW, GROUND - 4).data, on = (x, y) => y < GROUND - 4 && a[(y * VW + x) * 4 + 3] > 0;
    for (let x = 0; x < VW; x++) for (let y = 24; y < 140; y++) if (on(x, y) && !on(x, y - 1) && !on(x, y - 2) && on(x, y + 1) && on(x, y + 2) && on(x, y + 3)) { const h = 1 + ((x >> 2) * 7 % 5 < 3 ? 1 : 0); rect(g, W_, x, y - 1, 1, h + 1); if (x % 3) rect(g, L_, x, y + h, 1, 1) }
    snowy(g);
  },
  night(g, n) { if (n === 'bamboo') relit(g, (c, x, y) => c === W_ ? L_ : c === L_ && (x + y) % 2 ? D_ : 0, 146) },
  mist(g, n) { if (n === 'bamboo') return;      // far things pale and lose their edges, near ones stay dark: no line is drawn round the mist itself
    relit(g, (c, x, y) => { const f = Math.max(0, .62 * Math.exp(-Math.pow((y - 116) / 26, 2)) + .1 * Math.sin(x / 37 + y / 9)); return c === R_ ? 0 : f > dith(x, y) ? c === K ? D_ : c === W_ ? L_ : c === D_ && f - .42 > dith(x + 2, y + 1) ? L_ : D_ : 0 }, 146) },
  rain(g) { const r = seeded(33); for (let i = 0; i < 16; i++) { const x = r() * 300, y = 154 + r() * 23, w = 8 + r() * 24; rect(g, K, x, y, w, 1); rect(g, L_, x + 3, y + 1, w - 6, 1); rect(g, D_, x + 1, y + 2, w - 4, 1) } },      // puddles
};
HOUR.sun = HOUR.rain;
const snowy = g => { shade(g, 0, GROUND - 4, VW, VH, (x, y) => .92 - (y - GROUND + 4) / 34 * .28 - (Math.sin(x / 21 + y) > .94 && y > 154 ? .2 : 0)); rect(g, W_, 0, GROUND - 5, VW, 2) };
function hourScene(n, w) {
  const c = mk(VW, VH), g = c.getContext('2d'), l = mk(VW, VH), q = l.getContext('2d', { willReadFrequently: true });
  WX = w; try { SCENES[n](q) } finally { WX = '' }
  if (n === 'dojo') {      // evening: the paper is dark, two lamps are lit
    relit(q, (c, x, y) => { const k = Math.min(Math.hypot(x - 74, y - 92), Math.hypot(x - 246, y - 92)); return k < 40 + dith(x, y) * 26 ? 0 : c === W_ ? D_ : c === L_ ? (x + y) % 2 ? D_ : K : c === D_ ? (x + y) % 3 ? K : 0 : 0 }, 112);
    relit(q, (c, x, y) => y < 112 ? 0 : c === W_ || c === L_ ? Math.min(Math.abs(x - 74), Math.abs(x - 246)) < 46 - (y - 112) * .4 + dith(x, y) * 30 ? 0 : D_ : 0);
    for (const x of [74, 246]) { rect(q, K, x - 8, 80, 17, 27); rect(q, W_, x - 6, 82, 13, 20); rect(q, L_, x - 6, 82, 3, 20); rect(q, R_, x - 1, 92, 3, 6); rect(q, K, x - 1, 82, 1, 20); rect(q, K, x - 6, 91, 13, 1); rect(q, K, x - 9, 105, 19, 3); rect(q, D_, x - 8, 105, 17, 1) }
    g.drawImage(l, 0, 0); return c;
  }
  SKY[w](g, n); if (HOUR[w]) HOUR[w](q, n); g.drawImage(l, 0, 0);
  if (n === 'river' && w !== 'lamp') { const X = w === 'night' ? 238 : w === 'mist' ? 232 : 0; if (X) for (let y = 107; y < 146; y += 4) rect(g, w === 'mist' ? L_ : W_, X - 5 + (y * 7) % 9 - 4, y, 5 + (y * 13) % 8, 1) }
  return c;
}
/* what moves. Nothing here is as bright and as long as a blade */
const FOG = []; const fogBand = i => FOG[i] || (FOG[i] = (() => { const c = mk(VW, 44), g = c.getContext('2d'), k = i ? 3 : 2; for (let y = 0; y < 44; y++) for (let x = 0; x < VW; x++) { const v = Math.sin(y / 44 * Math.PI) * (.26 + .24 * Math.sin(x / VW * 6.2832 * k + i * 2 + Math.sin(y / 9)) + .12 * Math.sin(x / VW * 6.2832 * 7 + y / 6)); if (v > dith(x, y)) rect(g, v - .34 > dith(x + 1, y + 2) ? L_ : D_, x, y, 1, 1) } return c })());
const hourLife = (g, n, w, t, front) => {
  const r = seeded(front ? 271 : 137), few = OPT.calm ? .5 : 1;
  if (w === 'rain' || w === 'sun') {      // two rains, one falling straight and one aslant, as they are cut on two blocks
    const N = (front ? 14 : 84) * (w === 'sun' ? .6 : 1) * few; for (let i = 0; i < N; i++) { const a = r(), b = r(), k = i % 3 ? .22 : .05, l = front ? 13 : 7 + (i % 4) * 2, v = front ? 7 : 5, y = (b * 200 + t * v) % 200 - 12, x = ((a * 360 - (b * 200 + t * v) % 200 * k) % 340 + 340) % 340 - 6; for (let j = 0; j < l; j++) if (y + j < 150 + b * 24) rect(g, front || i % 3 ? L_ : D_, x - j * k, y + j, 1, 1) }
    if (!front) for (let i = 0; i < 18; i++) { const u = (t + i * 7) % 18, s = seeded(500 + i * 31 + Math.floor((t + i * 7) / 18) * 17), x = s() * 320, y = 152 + s() * 25; if (u < 4) rect(g, L_, x, y - 2, 1, 2); else if (u < 10) { rect(g, L_, x - 2 - (u >> 2), y, 2, 1); rect(g, L_, x + 1 + (u >> 2), y, 2, 1) } }
  }
  if (w === 'snow') for (let i = 0; i < 34; i++) { const a = r(), b = r(), c = r(); if (front && i % 3) continue; const x = a * 340 + Math.sin(t / 40 + i) * 8 - t * .12; rect(g, W_, ((x % 340) + 340) % 340 - 10, (b * 184 + t * (.3 + c * .4)) % 184, front ? 2 : 1, front ? 2 : 1) }
  if (w === 'storm') for (let i = 0; i < (front ? 26 : 170) * few; i++) { const a = r(), b = r(), c = r(), v = 1.6 + c * 1.6, y = (b * 184 + t * v * .6) % 184, x = ((a * 340 - t * v * 1.7) % 340 + 340) % 340 - 10; const k = front ? 2 : c > .55 ? 4 : 2; for (let j = 0; j < k; j++) rect(g, front || c > .7 ? W_ : L_, x + j * 2, y - (j >> 1), 2, front ? 2 : 1) }
  if (w === 'mist' && !front) for (const i of n === 'bamboo' ? [0] : [0, 1]) { const x = Math.floor(t * (i ? .14 : .23)) % VW; for (const o of [0, VW]) g.drawImage(fogBand(i), i ? x - o : o - x, i ? 74 : 104) }
  if (w === 'night' && !front && (n === 'bamboo' || n === 'waste')) for (let i = 0; i < 9; i++) { const x = 20 + r() * 280 + Math.sin(t / 50 + i * 2) * 14, y = 84 + r() * 52 + Math.sin(t / 37 + i) * 7; if ((t + i * 41) % 130 < 74) { rect(g, L_, x, y, 2, 2); if ((t + i * 41) % 130 % 37 < 20) rect(g, W_, x, y, 1, 1) } }      // fireflies
  if (w === 'lamp' && !front) for (let i = 0; i < 9; i++) {      // paper lamps set afloat, each with its light on the water
    const z = (i * 5 % 9) / 8, y = Math.round(111 + z * 27 + Math.sin(t / 30 + i) * .8), x = Math.round((i * 79 + t * (.07 + z * .07)) % 350 - 15), s = z > .66 ? 4 : z > .3 ? 3 : 2, h = s * 2 + 1; rect(g, K, x - s - 1, y - h - 1, s * 2 + 3, h + 3); rect(g, W_, x - s, y - h, s * 2 + 1, h); rect(g, R_, x - (s > 2 ? 1 : 0), y - (s > 3 ? 5 : 3), s > 2 ? 3 : 1, s > 3 ? 4 : 2); rect(g, D_, x - s - 1, y, s * 2 + 3, 1); if (s > 2) { rect(g, L_, x - s, y - h, 1, h); rect(g, K, x - s, y - h, s * 2 + 1, 1) }
    for (let j = 2; j < 4 + s * 2; j += 2) rect(g, j % 4 ? R_ : L_, x - s + Math.round(Math.sin(t / 14 + j + i)), y + j, Math.max(1, s * 2 - j / 2), 1) }
};
/* which hour each battle of the hundred is fought at. The chiefs, the red moon (51-60) and the fire (91-100) keep their own */
const HOURS = { 5: 'night', 13: 'rain', 28: 'snow', 34: 'night', 76: 'rain', 7: 'mist', 18: 'rain', 24: 'lamp', 25: 'mist', 27: 'rain', 38: 'lamp', 48: 'mist', 64: 'rain', 74: 'snow', 8: 'mist', 16: 'rain', 29: 'snow', 9: 'mist', 12: 'rain', 17: 'night', 21: 'rain', 35: 'mist', 39: 'night', 46: 'mist', 78: 'night', 86: 'rain',
  11: 'night', 19: 'mist', 44: 'sun', 66: 'night', 73: 'mist', 32: 'night', 41: 'snow', 79: 'rain', 84: 'mist', 23: 'rain', 37: 'snow', 62: 'rain', 65: 'mist', 71: 'snow', 72: 'night', 81: 'mist', 87: 'rain', 89: 'snow', 31: 'mist', 69: 'rain', 82: 'snow', 85: 'mist', 45: 'storm', 47: 'dawn', 83: 'night', 88: 'storm', 68: 'night' };
const placeAt = n => { const p = SCENE_OF[FOES[foeAt(n).type].id]; return HOURS[n] ? p + '#' + HOURS[n] : p };
