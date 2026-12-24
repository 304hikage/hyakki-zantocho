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
function mekichi(mouth, blink, up) {
  const key = mouth + '' + blink + up; let c = gambler.f.get(key); if (c) return c;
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
  b.disc(60, 22, 5.4, K); b.disc(60, 22, 4.4, W_); if (blink) { b.disc(60, 22, 4.4, W_); b.line(56, 22, 64, 22, K) } else { b.disc(60, 22, 2.6, R_); b.set(60, 22, K); b.set(61, 22, K); b.set(60, 23, K); b.set(61, 23, K) }
  for (const x of [51, 69]) { b.line(x - 5, 28 + (x < 60 ? 0 : 1), x + 4, 29 - (x < 60 ? -1 : 1), K, 1); if (blink) b.line(x - 4, 34, x + 4, 34, K); else { b.disc(x, 34, 3.4, K); b.disc(x, 34, 2.4, W_); b.set(x, 34, K); b.set(x + 1, 34, K); b.set(x, 35, K); b.set(x + 1, 35, K) } }
  b.line(60, 36, 62, 40, L_); b.line(59, 41, 63, 41, D_);
  if (mouth) { b.poly([[53, 44], [68, 43], [65, 49], [56, 49]], K); b.line(55, 45, 66, 44, W_) } else { b.line(53, 45, 66, 45, K); b.line(66, 45, 69, 43, K); b.line(66, 46, 77, 50, D_); b.line(77, 50, 79, 49, R_) }
  c = b.canvas(); gambler.f.set(key, c); return c;
}
/* the back room: a paper lantern, a wooden wall, a mat */
function den(g, x, y, t, talk, up) {
  if (!gambler.bg) { const c = gambler.bg = mk(118, 98), q = c.getContext('2d'); shade(q, 0, 0, 118, 98, (i, j) => Math.max(.04, .5 - Math.hypot(i - 16, (j - 24) * 1.1) / 120)); q.fillStyle = PAL[K]; for (const a of [32, 64, 96]) q.fillRect(a, 0, 1, 76); q.fillRect(0, 76, 118, 1); rect(q, L_, 0, 77, 118, 1) }
  g.drawImage(gambler.bg, x, y); const s = OPT.calm ? 0 : Math.round(Math.sin(t / 60)); rect(g, L_, x + 14, y, 1, 8); rect(g, K, x + 4 + s, y + 7, 21, 30); rect(g, R_, x + 5 + s, y + 8, 19, 3); rect(g, W_, x + 5 + s, y + 11, 19, 22); rect(g, R_, x + 5 + s, y + 33, 19, 3); text(g, '賽', x + 7 + s, y + 14, K);
  g.drawImage(mekichi(talk && t % 12 < 6 ? 1 : 0, t % 170 < 7 ? 1 : 0, up ? 1 : 0), x, y);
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
function street(g, t, at) {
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
  g.drawImage(street.c, 0, 27);
  /* the two lanterns; the one ahead of you burns */
  const s = OPT.calm ? 0 : Math.round(Math.sin(t / 50)); [[122, 56, '六'], [205, 62, '賽']].forEach(([x, y, c], i) => { const on = at === i; if (!i) { rect(g, K, x + 9, y - 9, 2, 92); rect(g, K, x + 2, y - 9, 16, 2) } rect(g, K, x + s, y, 19, 27); rect(g, on ? R_ : D_, x + 1 + s, y + 1, 17, 3); rect(g, on ? W_ : L_, x + 1 + s, y + 4, 17, 19); rect(g, on ? R_ : D_, x + 1 + s, y + 23, 17, 3); text(g, c, x + 2 + s, y + 5, on ? R_ : K) });
}
/* the corner of a dark road where he has set his lantern down */
function stall(g, x, y, t, talk) {
  if (!peddler.bg) { const c = peddler.bg = mk(118, 98), q = c.getContext('2d'); shade(q, 0, 0, 118, 98, (i, j) => { const d = Math.hypot(i - 100, (j - 26) * 1.1); return Math.max(j > 86 ? .2 : .03, .52 - d / 110) + (j > 86 ? .1 : 0) }); rect(q, L_, 0, 87, 118, 1); q.fillStyle = PAL[K]; for (const [a, w] of [[4, 3], [14, 2], [112, 4]]) q.fillRect(a, 0, w, 87) }
  g.drawImage(peddler.bg, x, y);
  const s = OPT.calm ? 0 : Math.round(Math.sin(t / 50)); rect(g, L_, x + 100, y, 1, 12); rect(g, K, x + 90 + s, y + 11, 21, 29); rect(g, R_, x + 91 + s, y + 12, 19, 3); rect(g, W_, x + 91 + s, y + 15, 19, 21); rect(g, R_, x + 91 + s, y + 36, 19, 3); text(g, '六', x + 93 + s, y + 17, R_);
  g.drawImage(tanuki(talk && t % 12 < 6 ? 1 : 0, t % 190 < 7 ? 1 : 0, Math.floor(t / 14) % 4), x, y);
}
