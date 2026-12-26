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

const SCENES = {
  waste(g) {
    shade(g, 0, 0, VW, GROUND, (x, y) => .02 + Math.pow(y / GROUND, 2.2) * .62);
    discB(g, R_, 160, 96, 48, j => j > 8 && (j - 8) % 9 < Math.min(5, (j - 4) / 8));
    ridge(g, D_, 126, 7, 11); ridge(g, K, 137, 5, 29); floor(g);
  },
  river(g) {
    shade(g, 0, 0, VW, 104, (x, y) => .03 + y / 104 * .22 + Math.max(0, .3 - Math.hypot(x - 238, y - 44) / 190));
    discB(g, W_, 238, 44, 19); discB(g, L_, 232, 40, 3); discB(g, L_, 244, 50, 4);
    ridge(g, K, 96, 6, 7, 108);
    shade(g, 0, 104, VW, GROUND, (x, y) => .1 + (y - 104) / 46 * .16);
    for (let y = 106; y < 146; y += 3) { const w = 6 + ((y * 13) % 17); rect(g, W_, 238 - w / 2 + ((y * 7) % 9) - 4, y, w, 1) }
    for (let x = 0; x < 150; x++) {                          // arched bridge
      const h = 112 - Math.round(20 * Math.sin((x + 12) / 170 * Math.PI)); rect(g, K, x, h, 1, 7); rect(g, L_, x, h, 1, 1); rect(g, R_, x, h - 11, 1, 2);
      if (x % 18 === 4) { rect(g, R_, x, h - 14, 2, 14); rect(g, K, x + 2, h - 14, 1, 14) } if (x % 40 === 20) rect(g, K, x, h, 4, 34);
    }
    const r = seeded(5); for (let i = 0; i < 15; i++) { const x = 252 + i * 5, l = 40 + r() * 62; for (let y = 0; y < l; y++) rect(g, y % 5 < 2 ? D_ : K, x + Math.sin(y / 17 + i) * 3, y, y % 5 < 2 ? 3 : 1, 1) }
    floor(g, .1, .36);
  },
  grave(g) {
    shade(g, 0, 0, VW, GROUND, (x, y) => .03 + Math.pow(y / GROUND, 1.6) * .42);
    discB(g, W_, 84, 40, 17); discB(g, K, 92, 35, 15);
    ridge(g, D_, 122, 5, 41); ridge(g, K, 134, 4, 63);
    const r = seeded(17);
    for (let i = 0; i < 11; i++) {
      const x = 8 + i * 29 + r() * 12, h = 14 + r() * 20, y = 146 - h;
      if (i % 3 === 1) { rect(g, K, x - 1, y - 18, 3, h + 18); rect(g, D_, x, y - 18, 1, h + 18); for (let k = 0; k < 24; k++) rect(g, i === 4 ? R_ : L_, x + 2, y - 16 + k, 13 - (k > 15 ? (k * 7) % 9 : 0) + Math.sin(k / 4) * 2, 1); rect(g, K, x + 5, y - 10, 5, 5) }
      else if (i % 3 === 0) { rect(g, K, x - 6, y - 1, 14, h + 2); rect(g, D_, x - 5, y, 12, h); rect(g, L_, x - 5, y, 12, 2); rect(g, K, x, y + 5, 2, h - 8) }
      else { rect(g, L_, x, y + 6, 1, h - 6); rect(g, W_, x + 1, y + 6, 1, h - 6); rect(g, L_, x - 3, y + 6, 8, 1); rect(g, D_, x, y, 2, 6) }
    }
    floor(g, .08, .34);
  },
  bamboo(g) {
    shade(g, 0, 0, VW, GROUND, (x, y) => .1 + .3 * Math.exp(-Math.pow((x - 160) / 90, 2)) + (y / GROUND) * .16);
    const r = seeded(77);
    for (const [n, c, e, w] of [[22, D_, K, 3], [13, L_, D_, 5], [6, K, D_, 8]]) for (let i = 0; i < n; i++) {
      const x = r() * 330 - 8, tl = (r() - .5) * 14; if (w === 8 && x > 60 && x < 252) continue;
      for (let y = 0; y < GROUND - 2; y++) { const X = x + tl * (1 - y / GROUND), k = (y + i * 11) % (18 + w) === 0; rect(g, k ? K : c, X, y, w, 1); if (!k) rect(g, e, X, y, w > 4 ? 2 : 1, 1) }
    }
    floor(g, .08, .3);
  },
  torii(g) {
    shade(g, 0, 0, VW, GROUND, (x, y) => .04 + Math.pow(y / GROUND, 1.5) * .34);
    ridge(g, K, 112, 9, 13);
    for (const [s, y] of [[.3, 132], [.46, 137], [.7, 142], [1.08, 147]]) {
      const X = v => 160 + v * s * 100, w = Math.max(2, Math.round(9 * s)), top = y - 104 * s, hd = Math.max(2, Math.round(9 * s));
      for (const sd of [-.62, .62]) { rect(g, K, X(sd) - w / 2 - 1, top, w + 2, y - top); rect(g, R_, X(sd) - w / 2, top, w, y - top); rect(g, K, X(sd) - w / 2, y - 7 * s, w, 7 * s) }
      rect(g, K, X(-.95) - 1, top - hd - 2, X(.95) - X(-.95) + 2, hd + 4); rect(g, R_, X(-.92), top - hd + 1, X(.92) - X(-.92), hd - 1); rect(g, W_, X(-.95), top - hd - 1, X(.95) - X(-.95), Math.max(1, 2 * s)); rect(g, R_, X(-.76), top + 14 * s, X(.76) - X(-.76), Math.max(2, 6 * s));
    }
    for (const x of [18, 292]) { rect(g, K, x - 7, 104, 16, 44); rect(g, L_, x - 6, 105, 14, 4); rect(g, D_, x - 4, 109, 10, 10); rect(g, R_, x - 1, 111, 4, 6); rect(g, L_, x - 6, 119, 14, 3); rect(g, D_, x - 2, 122, 6, 22); rect(g, L_, x - 6, 143, 14, 4) }
    shade(g, 0, GROUND - 4, VW, VH, (x, y) => .92 - (y - GROUND + 4) / 34 * .3); rect(g, W_, 0, GROUND - 5, VW, 2);
  },
  castle(g) {
    shade(g, 0, 0, VW, GROUND, (x, y) => .02 + (y / GROUND) * .16);
    for (let x = 0; x < VW; x++) { const h = 40 + 26 * Math.abs(Math.sin(x / 23)) + 18 * Math.abs(Math.sin(x / 9 + 1)) + 22 * Math.exp(-Math.pow((x - 160) / 70, 2)); for (let y = 0; y < h; y++) if ((1 - y / h) * 1.25 > dith(x, 147 - y)) rect(g, R_, x, 147 - y, 1, 1) }
    const T = (y, w, h, roof) => {
      rect(g, K, 160 - w / 2, y, w, h); polyB(g, K, [[160 - w / 2 - roof, y + 5], [160 - w / 2 + 6, y - 7], [160 + w / 2 - 6, y - 7], [160 + w / 2 + roof, y + 5]]);
      rect(g, D_, 160 - w / 2 - roof + 1, y + 5, w + roof * 2 - 2, 1); for (let x = 160 - w / 2 + 6; x < 160 + w / 2 - 6; x += 11) rect(g, R_, x, y + 11, 3, 4);
    };
    T(34, 44, 24, 9); T(56, 68, 26, 10); T(80, 96, 28, 12); T(106, 130, 30, 14); polyB(g, K, [[84, 134], [236, 134], [254, 148], [66, 148]]);
    floor(g, .06, .26);
  },
  town(g) {
    shade(g, 0, 0, VW, GROUND, (x, y) => .03 + Math.pow(y / GROUND, 2) * .3); discB(g, W_, 160, 38, 15);
    for (const [x, w, h] of [[-20, 96, 62], [80, 58, 44], [182, 60, 48], [246, 100, 66]]) {
      const y = 146 - h; rect(g, K, x, y, w, h); polyB(g, D_, [[x - 8, y + 4], [x + 8, y - 12], [x + w - 8, y - 12], [x + w + 8, y + 4]]); rect(g, L_, x - 8, y + 4, w + 16, 1); for (let i = x - 4; i < x + w + 4; i += 6) rect(g, K, i, y - 8, 1, 11);
      for (let i = x + 8; i < x + w - 12; i += 20) { rect(g, L_, i, y + 14, 14, 16); for (let j = 1; j < 4; j++) rect(g, K, i + j * 3.5, y + 14, 1, 16); rect(g, K, i, y + 22, 14, 1) }
    }
    for (const x of [76, 240]) { rect(g, K, x, 92, 1, 8); rect(g, K, x - 5, 99, 11, 15); rect(g, R_, x - 4, 100, 9, 13); rect(g, W_, x - 1, 104, 3, 5) }
    floor(g, .08, .3);
  },
  camp(g) {
    shade(g, 0, 0, VW, GROUND, (x, y) => .04 + Math.pow(y / GROUND, 1.8) * .4); ridge(g, D_, 92, 12, 51); ridge(g, K, 106, 6, 8);
    for (let x = 0; x < VW; x++) { const y = 104 + Math.sin(x / 13) * 2; rect(g, x % 64 < 1 ? K : D_, x, y, 1, 42); if (x % 64 > 42 && x % 64 < 53) rect(g, R_, x, y + 2, 1, 40); rect(g, K, x, y, 1, 1); if (x % 64) rect(g, L_, x, y + 1, 1, 1) }      // kept dark: blades and their flash have to stand out against it
    for (let x = 8; x < VW; x += 64) { rect(g, K, x, 60, 3, 88); const c = (x / 64 | 0) % 2 ? R_ : W_; for (let k = 0; k < 34; k++) rect(g, c, x + 3, 62 + k, 13 + Math.sin(k / 5 + x) * 2, 1); discB(g, c === R_ ? W_ : R_, x + 10, 78, 4) }
    floor(g, .1, .36);
  },
  snow(g) {
    shade(g, 0, 0, VW, GROUND, (x, y) => .06 + y / GROUND * .34); for (let x = 0; x < VW; x++) { const y = Math.round(98 - 20 * Math.sin(x / 47 + 1) - 9 * Math.abs(Math.sin(x / 17)) - 2 * Math.sin(x / 5)); rect(g, D_, x, y, 1, 146 - y); rect(g, W_, x, y, 1, 5 + (Math.floor(x / 3) * 5) % 7) }
    const r = seeded(21); for (let i = 0; i < 12; i++) { const x = r() * 320, h = 30 + r() * 34; if (x > 110 && x < 210) continue; rect(g, K, x, 146 - h, 2, h); for (let k = 0; k < 4; k++) { const w = 6 + k * 4, y = 146 - h + k * h * .2; polyB(g, K, [[x, y], [x + w, y + 9], [x - w, y + 9]]); rect(g, W_, x - w / 2, y + 5, w, 1) } }
    shade(g, 0, GROUND - 4, VW, VH, (x, y) => .94 - (y - GROUND + 4) / 34 * .26); rect(g, W_, 0, GROUND - 5, VW, 2);
  },
  dojo(g) {
    rect(g, L_, 0, 0, VW, 112);
    for (let x = 0; x < VW; x += 40) { rect(g, W_, x + 3, 30, 34, 60); for (let i = 1; i < 4; i++) rect(g, L_, x + 3 + i * 8.5, 30, 1, 60); for (let i = 1; i < 5; i++) rect(g, L_, x + 3, 30 + i * 12, 34, 1); rect(g, K, x, 0, 3, 112) }
    rect(g, K, 0, 24, VW, 4); rect(g, D_, 0, 90, VW, 22); rect(g, K, 0, 90, VW, 2);
    rect(g, K, 138, 28, 44, 66); rect(g, D_, 141, 30, 38, 60); rect(g, R_, 141, 30, 38, 3); rect(g, R_, 141, 87, 38, 3);
    shade(g, 0, 112, VW, VH, (x, y) => .52 - (y - 112) / 68 * .3);
    for (let i = -12; i < 13; i++) for (let y = 112; y < VH; y++) rect(g, K, 160 + i * (14 + (y - 112) * .5), y, 1, 1);
    rect(g, K, 0, 112, VW, 2);
  },
};
const SCENE_OF = { nobushi: 'waste', kappa: 'river', gasha: 'grave', tengu: 'bamboo', kitsune: 'torii', oni: 'castle', ashigaru: 'camp', tsuji: 'town', neko: 'town', yuki: 'snow', nyudo: 'grave', musha: 'camp', sohei: 'torii', shinobi: 'castle', okappiki: 'town', ryukyu: 'river', kusari: 'waste', kage: 'grave', rokuro: 'town', karakasa: 'bamboo', tsuchi: 'bamboo', rikishi: 'town', umibozu: 'river', maihime: 'snow', ittan: 'grave', jizo: 'snow', gama: 'river', karakuri: 'dojo', ungai: 'torii', gantetsu: 'castle', gensai: 'river', hakuzo: 'grave', sayo: 'bamboo', osumi: 'snow', shura: 'castle', enkai: 'torii', soju: 'town', kurogane: 'castle', ofumi: 'town', tsukumo: 'town', senryo: 'town', ronin: 'waste' };
const bgs = {};
function scene(n, moon) {
  const k = n + (moon ? '*' : ''); if (bgs[k]) return bgs[k]; const c = mk(VW, VH), g = c.getContext('2d'), over = moon && { grave: [84, 44], river: [237, 48], town: [158, 46] }[n];      // those three have a white moon to cover
  shade.moon = moon && !over ? n === 'torii' ? [288, 58] : [236, 58] : null; SCENES[n](g); if (over) redMoon(g, ...over); return bgs[k] = c;
}

/* moving bits: grass, water, crows, spirit fires, leaves, snow, embers */
function sceneLife(g, n, t, front) {
  const r = seeded(99);
  const bird = (x, y, f, w) => { rect(g, K, x, y, w, 2); rect(g, K, x - w + 1, y - (f ? 2 : -1), w, 1); rect(g, K, x + w - 1, y - (f ? 2 : -1), w, 1) };
  if (n === 'waste') {
    if (front) for (let i = 0; i < 46; i++) { const x = i * 7.2 + r() * 5, h = 10 + r() * 15, sw = Math.sin(t / 34 + x / 40) * 4 + 3; for (let y = 0; y < h; y++) rect(g, K, x + sw * (y / h) * (y / h), 182 - y, 1, 1); for (let k = 0; k < 6; k++) rect(g, k % 3 ? L_ : W_, x + sw + k * .7, 178 - h + k, 2, 1) }
    else for (let i = 0; i < 3; i++) bird((i * 130 + t * .12) % 360 - 20, 40 + i * 13, Math.floor(t / 14 + i) % 2, 3);
  }
  if (n === 'river' && !front) for (let i = 0; i < 26; i++) { const y = 108 + r() * 36, x = (r() * 340 + t * (.1 + r() * .2)) % 340 - 10; rect(g, i % 4 ? L_ : W_, x, y, 4 + r() * 9, 1) }
  if (n === 'grave') for (let i = 0; i < 3; i++) {
    if (!front) bird(330 - (i * 120 + t * .3) % 370, 52 + i * 11 + Math.sin(t / 30 + i) * 3, Math.floor(t / 9 + i) % 2, 5);
    else { const x = 40 + i * 118 + Math.sin(t / 60 + i * 2) * 12, y = 92 + Math.sin(t / 38 + i) * 8, f = Math.floor(t / 8 + i) % 3; if (f < 2) { rect(g, R_, x, y, 3, 4); rect(g, R_, x + 1, y - 2 - f, 1, 2); rect(g, W_, x + 1, y + 1, 1, 2) } }
  }
  if (n === 'bamboo' && front) for (let i = 0; i < 12; i++) { const y = (r() * 190 + t * (.35 + r() * .3)) % 190, x = r() * 320 + Math.sin(t / 24 + i) * 9, c = i % 3 ? L_ : W_; rect(g, c, x, y, 3, 1); rect(g, c, x + 1, y + 1, 1, 1) }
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
  if (!gambler.bg) { const c = gambler.bg = mk(118, 98), q = c.getContext('2d'); shade(q, 0, 0, 118, 98, (i, j) => Math.max(.04, .5 - Math.hypot(i - 16, (j - 24) * 1.1) / 120)); q.fillStyle = PAL[K]; for (const a of [32, 64, 96]) q.fillRect(a, 0, 1, 76); q.fillRect(0, 76, 118, 1); rect(q, L_, 0, 77, 118, 1) }
  g.drawImage(gambler.bg, x, y); const s = OPT.calm ? 0 : Math.round(Math.sin(t / 60)); rect(g, L_, x + 14, y, 1, 8); rect(g, K, x + 4 + s, y + 7, 21, 30); rect(g, R_, x + 5 + s, y + 8, 19, 3); rect(g, W_, x + 5 + s, y + 11, 19, 22); rect(g, R_, x + 5 + s, y + 33, 19, 3); text(g, '賽', x + 7 + s, y + 14, K);
  g.drawImage(mekichi(talk && t % 12 < 6 ? 1 : 0, !look && t % 170 < 7 ? 1 : 0, up ? 1 : 0, look ? look[0] : 0, look ? look[1] : 0), x, y);
}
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
    const house = (x, y, w, h, r) => { rect(q, K, x, y, w, h); for (let k = 0; k < r; k++) rect(q, k % 3 === 2 ? K : D_, x - 7 + k * .8, y - k, w + 14 - k * 1.6, 1); rect(q, L_, x - 7, y, w + 14, 1) };
    house(-10, 62, 52, 50, 12); house(50, 70, 44, 42, 10); house(112, 66, 48, 46, 11); for (const [x, y] of [[4, 74], [22, 74], [60, 82], [122, 78], [140, 78]]) { rect(q, L_, x, y, 13, 12); rect(q, K, x + 6, y, 1, 12); rect(q, K, x, y + 6, 13, 1) }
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
  const house = (x, y, w, h, r) => { rect(q, K, x, y, w, h); for (let k = 0; k < r; k++) rect(q, k % 3 === 2 ? K : D_, x - 7 + k * .8, y - k, w + 14 - k * 1.6, 1); rect(q, L_, x - 7, y, w + 14, 1) };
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
  g.drawImage(room('forge', q => { shade(q, 0, 0, 118, 98, (i, j) => .75 - Math.hypot(i - 104, j - 70) / 92); rect(q, K, 82, 30, 36, 50); const f = new Pix(118, 98); f.poly([[84, 78], [86, 54], [93, 62], [98, 38], [105, 58], [111, 46], [117, 60], [117, 78]], R_); f.poly([[94, 78], [97, 62], [102, 68], [106, 60], [111, 78]], W_); q.drawImage(f.canvas(), 0, 0); rect(q, L_, 0, 90, 118, 1) }), x, y);
  const u = t % 90; g.drawImage(ittetsu(talk && t % 12 < 6 ? 1 : 0, t % 210 < 7 ? 1 : 0, !talk && u < 12 ? 1 : 0), x, y);
};
const TEAWALL = () => room('tea', q => { shade(q, 0, 0, 118, 98, (i, j) => .06 + Math.max(0, .5 - Math.hypot(i - 100, j - 18) / 90)); discB(q, W_, 104, 16, 9); rect(q, K, 0, 0, 118, 5); for (let i = 0; i < 6; i++) { rect(q, K, i * 20, 0, 20, 14); rect(q, i % 2 ? W_ : R_, i * 20 + 1, 0, 18, 12) } });
const TEAROOM = (g, x, y, t, talk, back) => {
  g.drawImage(TEAWALL(), x, y); g.drawImage(ofuku(talk && t % 12 < 6 ? back ? 2 : 1 : 0, t % 180 < 7 ? 1 : 0, Math.floor(t / 16) % 4), x, y);
};
const FOLKROOM = (g, x, y, t, talk, v, glad) => { g.drawImage(TEAWALL(), x, y); g.drawImage(folk(v, talk && t % 12 < 6 ? 1 : 0, t % 190 < 7 ? 1 : 0, glad ? 1 : 0), x, y) };
const SEWROOM = (g, x, y, t, talk) => {
  g.drawImage(room('sew', q => { shade(q, 0, 0, 118, 98, (i, j) => .05 + Math.max(0, .42 - Math.hypot(i - 59, j - 30) / 100)); const w = new Pix(118, 98); for (let a = 0; a < 10; a++) w.line(59, 30, 59 + Math.cos(a * .628) * 90, 30 + Math.sin(a * .628) * 90, D_); for (const d of [24, 38, 52, 68]) for (let a = 0; a < 10; a++) w.line(59 + Math.cos(a * .628) * d, 30 + Math.sin(a * .628) * d, 59 + Math.cos(a * .628 + .628) * d, 30 + Math.sin(a * .628 + .628) * d, D_);
    [[1, SCALE(R_, W_)], [101, CHECK(W_, D_)]].forEach(([x, p]) => w.part(t => t.poly([[x, -1], [x + 15, -1], [x + 15, 30], [x, 30]], 9), p)); q.drawImage(w.canvas(), 0, 0) }), x, y);
  g.drawImage(okinu(talk && t % 12 < 6 ? 1 : 0, t % 200 < 7 ? 1 : 0, Math.floor(t / 14) % 4), x, y);
};
/* the corner of a dark road where he has set his lantern down */
function stall(g, x, y, t, talk) {
  if (!peddler.bg) { const c = peddler.bg = mk(118, 98), q = c.getContext('2d'); shade(q, 0, 0, 118, 98, (i, j) => { const d = Math.hypot(i - 100, (j - 26) * 1.1); return Math.max(j > 86 ? .2 : .03, .52 - d / 110) + (j > 86 ? .1 : 0) }); rect(q, L_, 0, 87, 118, 1); q.fillStyle = PAL[K]; for (const [a, w] of [[4, 3], [14, 2], [112, 4]]) q.fillRect(a, 0, w, 87) }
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
