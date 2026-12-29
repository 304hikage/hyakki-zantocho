'use strict';
/* Shows one duel: fighters, sparks, the killing cut, and the numbers on top. The rules themselves live in sim.js. */
const KNUM = '〇一二三四五六七八九';
const kan = n => n >= 100 ? '百' : n >= 10 ? (n >= 20 ? KNUM[Math.floor(n / 10)] : '') + '十' + (n % 10 ? KNUM[n % 10] : '') : KNUM[n];

/* 決着の見せ場: the cut that decides a match is shown once more as a picture, in the second the screen used to stay black.
   Nothing to choose and nothing to press; the five take turns, and the sixth is kept for chiefs. t: 0..58, the blood comes at 31 */
let finNext = Math.floor(Math.random() * 5);
const finEase = (t, n) => { const u = Math.max(0, Math.min(1, t / n)); return 1 - (1 - u) ** 3 };
const FINALE = [
  /* 墨絵: one stroke of a wide brush across white paper, and a red seal */
  { se: 'paper', draw(d, g, t, l, dir) {
    rect(g, W_, -4, -4, VW + 8, VH + 8); const n = finEase(t + 2, 16) * 300;
    for (let i = 0; i < n; i++) { const u = i / 300, x = dir > 0 ? 10 + i : 310 - i, y = 48 + u * 74 + Math.sin(u * 5) * 5, w = 15 + Math.sin(u * 3.1) * 9 - (u > .9 ? (u - .9) * 130 : 0) - Math.max(0, 9 - i) ** 2 * .16; for (let j = 0; j < w * 2; j += 2) if (u < .5 || ((j * 7 + 3) % 13) / 13 > (u - .5) * 1.5) rect(g, L_, x, y - w + j, 1, 2) }
    for (let i = 0; i < 16; i++) if (n > i * 18) discB(g, L_, Math.round(dir > 0 ? 24 + i * 18 : 296 - i * 18), Math.round(48 + i * 4.4 + (i % 2 ? 34 : -30) + i * 7 % 11), i * 5 % 3);
    for (let x = 0; x < VW; x++) rect(g, K, x, GROUND + 1 + (x * 13 % 7 < 2 ? 1 : 0), 1, 1 + (Math.sin(x / 23) > .1 ? 2 : x * 7 % 5 < 3 ? 1 : 0));
    d.both(g, 1); d.gore(g); if (t >= 31) { const x = dir > 0 ? 24 : 278; rect(g, R_, x, 118, 19, 20); fude(g, '斬', x + 2, 120, W_, { a: 0 }) } } },
  /* 影絵: two shadows on a paper screen, and what flies against it */
  { se: 'tsuke', draw(d, g, t, l, dir) {
    rect(g, W_, -4, -4, VW + 8, VH + 8); for (let y = 20; y < GROUND; y += 2) for (let x = y / 2 % 2 * 2; x < VW; x += 4) { const q = Math.hypot((x - 160) / 1.7, y - 96); if (q > 74) rect(g, L_, x, y, q > 88 ? 3 : 2, q > 88 ? 2 : 1) }
    d.both(g, 1);
    if (t >= 31) for (let i = 0; i < 40; i++) { const u = finEase(t - 31 - i % 4, 7), a = -2.9 + i * .618 % 1 * 2.9, r = (6 + i * i * 7 % 61) * u; if (!u) continue; const x = l.x + dir * (4 + Math.abs(Math.cos(a)) * r), y = 104 + Math.sin(a) * r * .8, k = 1 + i * 5 % 4; discB(g, R_, Math.round(x), Math.round(y), k); if (i % 5 === 0) rect(g, R_, x, y, 2, Math.max(0, t - 36) * (.5 + i % 3 * .3)) }
    for (let x = 0; x <= VW; x += 40) rect(g, K, x - (x % 160 ? 1 : 3), 20, x % 160 ? 2 : 6, 132); for (let y = 46; y < GROUND; y += 26) rect(g, K, 0, y, VW, 2); rect(g, K, 0, 0, VW, 26); rect(g, K, 0, GROUND, VW, 34); rect(g, D_, 0, GROUND + 5, VW, 2) } },
  /* 稲妻: rain, and one bolt behind them; it strikes again with the blood */
  { se: 'thunder', draw(d, g, t, l, dir) {
    const lit = !OPT.calm && (t < 5 || t >= 31 && t < 36), old = t < 31 ? t : t - 31, c = lit ? W_ : K; rect(g, c, -4, -4, VW + 8, VH + 8);
    if (old < 24) { let x = l.x - dir * (t < 31 ? 66 : -26), y = 18; const bx = x; for (let i = 0; y < GROUND; i++) { const s = (i * 7 + (t < 31 ? 0 : 3)) % 5 - 2, w = lit ? 5 : old < 13 ? 3 : 1; for (let j = 0; j < 12 && y < GROUND; j++) { rect(g, lit ? R_ : old < 13 ? W_ : L_, x - w / 2, y, w, 1); x += s * .75; y++ } if (i % 3 === 1) { let q = x; for (let j = 0; j < 20 && y + j < GROUND; j++) { q += (i % 2 ? 1 : -1) * 1.1; rect(g, lit ? K : L_, q, y + j, 1, 1) } } x += (bx - x) * .2 } }
    for (let i = 0; i < 70; i++) { const y = (i * 47 + t * 11) % 190 - 10, x = (i * 71 - t * 2 + 640) % 330; rect(g, lit ? L_ : D_, x, y, 1, 9) }
    rect(g, lit ? K : L_, -4, GROUND + 1, VW + 8, 1); d.both(g, lit ? 1 : 0); d.gore(g) } },
  /* 遠景: seen from far away, two small figures on a hill, grass, and the birds going up */
  { se: 'wind', draw(d, g, t, l, dir) {
    rect(g, L_, -4, -4, VW + 8, VH + 8); discB(g, W_, 160, 98, 58); for (const [x, y, w] of [[18, 48, 92], [196, 62, 110], [60, 82, 70], [232, 92, 84]]) { rect(g, W_, x + t * .12, y, w, 2); rect(g, W_, x + 14 + t * .12, y + 3, w * .5, 1) }
    const c = d.small || (d.small = document.createElement('canvas')); c.width = VW; c.height = VH; const q = c.getContext('2d'); d.both(q, 1); d.gore(q); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 20, VW, 160, 160 - Math.round((d.S.f[0].x + d.S.f[1].x) / 4), 62, 160, 80);
    const hill = x => 126 + (x - 160) ** 2 / 900; for (let x = -4; x < VW + 4; x++) { rect(g, D_, x, hill(x), 1, 60); rect(g, K, x, hill(x), 1, 5 + x * 7 % 4) }
    if (t >= 31) for (let i = 0; i < 11; i++) { const u = t - 31 - i % 3, x = 160 + (i - 5) * (12 + u * 1.7), y = 112 - i * 5 % 17 - u * (1.5 + i % 4 * .35), f = (u + i * 2) % 8 < 4 ? -2 : 1; if (u < 0) continue; rect(g, K, x - 3, y + f, 3, 1); rect(g, K, x, y, 2, 2); rect(g, K, x + 2, y + f, 3, 1) }
    for (let i = 0; i < 64; i++) { const x = i * 5.1, h = 20 + i * 13 % 26 - Math.abs(x - 160) * -.09, b = OPT.calm ? 5 : 5 + Math.sin(t / 7 + i * .4) * 4, y0 = 182; for (let j = 0; j < h; j++) rect(g, K, x + b * (j / h) ** 2, y0 - j, 1, 1); for (let j = 0; j < 9; j++) rect(g, i % 3 ? L_ : W_, x + b + j * .5, y0 - h - 3 + j, 3 - j % 2, 1) } } },
  /* 断ち割り: the picture itself is cut in two and slips along the cut */
  { se: 'clash', draw(d, g, t, l, dir) {
    const c = d.small || (d.small = document.createElement('canvas')); c.width = VW; c.height = VH; const q = c.getContext('2d'); q.drawImage(scene(d.place, d.view === 'moon' && d.place !== 'waste'), 0, 0); d.both(q, 0); d.gore(q);
    const s = finEase(t - 5, 13) * 28, m = .5 * dir, y = x => Math.round(Math.max(0, Math.min(VH, 104 + (x - l.x) * m))), dx = Math.round(s * dir), dy = Math.round(s * .5 - Math.min(5, s * .4)); rect(g, K, -4, -4, VW + 8, VH + 8); g.imageSmoothingEnabled = false;
    for (let x = 0; x < VW; x++) { const h = y(x); if (h < VH) g.drawImage(c, x, h, 1, VH - h, x, h, 1, VH - h) } for (let x = 0; x < VW; x++) { const h = y(x) - 1, X = x + dx; if (h > 0 && X >= 0 && X < VW) { g.drawImage(c, x, 0, 1, h, X, dy, 1, h) } }
    const w = t < 5 ? 3 : 2; for (let x = 0; x < VW; x++) { const h = 104 + (x - l.x) * m; rect(g, t < 5 ? W_ : R_, x, h - w, 1, w) } } },
  /* 月断ち, for chiefs: a red moon is cut together with them */
  { se: 'gong', draw(d, g, t, l, dir) {
    rect(g, K, -4, -4, VW + 8, VH + 8); for (let i = 0; i < 30; i++) rect(g, i % 4 ? D_ : L_, i * 97 % 320, 22 + i * 41 % 90, 1, 1);
    const cx = Math.max(66, Math.min(254, Math.round((d.S.f[0].x + d.S.f[1].x) / 2))), cy = 86, R = 62, s = finEase(t - 8, 22) * 13, m = .5 * dir, sx = Math.round(s * dir), sy = Math.round(s * .5); g.fillStyle = PAL[R_]; const on = d.moonOn = (x, y) => (x - cx) ** 2 + (y - cy) ** 2 < R * R;
    for (let x = -R; x <= R; x++) { const h = Math.sqrt(R * R - x * x), k = x * m, a = Math.min(h, k - 1), b = Math.max(-h, k + 1); if (a > -h) rect(g, R_, cx + x + sx, cy - h + sy - Math.min(4, s), 1, a + h); if (b < h) rect(g, R_, cx + x - sx, cy + b - sy + Math.min(4, s), 1, h - b) }
    for (const [x, y, w] of [[-86, 24, 70], [22, 38, 84], [-40, 50, 60]]) { rect(g, K, cx + x + t * .2, cy + y, w, 3); rect(g, K, cx + x + 12 + t * .2, cy + y - 2, w * .5, 2) }
    if (t < 12) for (let i = 0; i <= 240; i++) { const h = Math.sin(i / 240 * Math.PI) * 5 * (1 - t / 13); rect(g, W_, cx - 120 + i, cy + (i - 120) * m - h / 2, 1, Math.max(1, h)) }
    rect(g, K, -4, GROUND + 1, VW + 8, 40); rect(g, L_, -4, GROUND + 1, VW + 8, 1); d.both(g, 4);
    for (const b of d.bits) rect(g, b.c === R_ && on(b.x, b.y) ? W_ : b.c, b.x, b.y, b.rest ? b.s + 1 : b.s, b.rest ? 1 : b.s) } },
];

class Duel {
  /* o: looks [idA,idB], ranks, names, place, need, pa/pb params, brain(S,i)->bits, endless, net, onEvent, onOver, label, tip */
  constructor(o) {
    Object.assign(this, { place: 'waste', ranks: [0, 0], alt: [false, false], me: 0 }, o);
    this.S = SIM.create(o.pa || {}, o.pb || {}, { need: o.need, endless: o.endless, end: o.end, timed: o.timed, intro: o.intro, skip: o.skip });
    this.t = 0; this.bits = []; this.arcs = []; this.words = []; this.shake = 0; this.stage = 0; this.round = 0; this.done = false; this.seen = [-1, -1]; this.trail = []; this.hurt = 0; this.dfT = -999; this.rip = 0; this.why = null; this.gls = [-1, -1]; this.raged = 0; this.jamT = -99; this.jamS = -1; this.jamG = 0;
  }
  get net() { return this.rb }
  /* the killing cut only plays once nobody's late button can undo it */
  get certain() { return !this.rb || this.S.phase !== 'end' || this.S.t - this.S.pt <= this.rb.sure }
  /* what each side holds: decides the trail of a swing and where the blade glints */
  kind(i) { const id = this.looks[i], G = this.gear && this.gear[i] || (id === 'ronin' ? MYGEAR : null); return G ? GEAR[0].items[G[0]].kind : BODY_OF[id].wp }
  tick(bits) {
    this.t++;
    if (this.rb) { const ev = this.rb.tick(bits); this.S = this.rb.S; if (ev) for (const e of ev) this.fx(e) }
    else { SIM.step(this.S, bits, this.brain ? this.brain(this.S, 1) : 0); for (const e of this.S.ev) this.fx(e) }
    const S = this.S;
    /* a chief who has lost a round fights the next ones in earnest */
    if (this.rage && !this.raged && S.phase === 'end' && S.lose === 1 && (this.endless || S.w[0] < S.need)) { this.raged = 1; S.pb = this.rage.pb }
    if (this.raged === 1 && S.round !== this.round) { const r = this.rage; this.raged = 2; if (r.brain) this.brain = r.brain; if (r.look) this.looks = [this.looks[0], r.look]; this.say(r.say, 160, 158, W_, 70, 1, 1); SND.play('smash'); SND.fury(); this.shake = 6 }
    if (S.round !== this.round) { this.round = S.round; this.stage = 0; this.bits = this.bits.filter(b => !b.stay); SND.play('taiko'); if (this.last && !this.rage) SND.music(null) }
    if (S.phase === 'intro' && Math.floor(this.introT(S)) === 42) SND.play('taiko');
    if (S.phase === 'fight' && !this.rb) this.watch(S);
    /* the sword is knocked away and 守 is pressed: the hands pull, the sword does not come back. A picture and a sound only; the rules know nothing of it */
    { const f = S.f[this.me], G = bits & 8; if (S.phase === 'fight' && f.st === 'stag' && f.fr > 2 && G && (!this.jamG || this.jamS !== f.sid) && this.t - this.jamT > 9) { this.jamT = this.t; this.jamS = f.sid; SND.play('jam') } this.jamG = G }
    S.f.forEach((f, i) => {           // little sounds and dust that follow from what each fighter is doing
      if (f.st === 'wind' && this.gls[i] !== f.sid && f.w - f.fr <= Math.min(f.P.gl, f.w - 2)) { this.gls[i] = f.sid; if (i !== this.me) SND.play(f.P.heavy ? 'glintR' : 'glint') }
      const id = f.sid + f.st; if (this.seen[i] === id) return; this.seen[i] = id;
      if (i === this.me && this.looks[i] === 'ronin' && /^(act|dash|hop)$/.test(f.st) && CHARM(this.gear && this.gear[i] || MYGEAR) === 3) SND.play('bell');
      if (f.st === 'wind') SND.play(i === this.me ? 'raise' : 'raiseFoe'); else if (f.st === 'act') { if (f.tw) SND.play('throw'); else if (BODY_OF[this.looks[i]].toad) { SND.play('swing'); this.arcs.push({ i, t: 0 }) } else if (f.P.way === 4) { SND.play(BODY_OF[this.looks[i]].giant ? 'bone' : 'whip'); this.arcs.push({ i, t: 0 }) } else if (f.P.pull || f.P.way === 3) SND.play('chain'); else { SND.play('swing'); this.arcs.push({ i, t: 0 }) } } else if (f.st === 'def') SND.play('miss');
      else if (f.st === 'feint') { SND.play('feint'); this.say('寸止め', f.x, Math.max(26, Math.min(50, GROUND - 20 + boxOf(sprite(this.looks[i], 'guard0', 0, f.dir, this.ranks[i], this.alt[i], 0, this.gear && this.gear[i]))[2])), W_, 26) } else if (f.st === 'dash') { SND.play('step'); this.dust(f.x - f.dir * 12, 6, -f.dir) } else if (f.st === 'hop') { SND.play('step'); this.dust(f.x + f.dir * 10, 6, f.dir) }
    });
    if (!this.rb && !this.set && !this.endless && S.phase === 'end' && Math.max(...S.w) >= S.need) { this.set = true; this.onSet && this.onSet(S) }      // decided: keep the result now, whatever happens to the page next
    /* the winner's 所作 is always seen to its end before the next round or the next foe. (Online the length is fixed: both machines must agree) */
    if (!this.rb && !this.drill && this.view !== 1 && S.phase === 'end' && this.lenR !== S.round) { this.lenR = S.round; this.len0 = this.len0 || S.endT; const w = 1 - S.lose, fw = S.lose >= 0 && this.foeWay(w); S.skip = false; S.endT = S.lose < 0 ? this.len0 : Math.max(this.tally ? 132 : 150, 108 + (fw ? fw.len || FOEWAY_OF[stem(this.looks[w])][1] || MANNER_LEN[fw.way] : MANNER_LEN[w === this.me && this.looks[w] === 'ronin' ? manners().on : 0])) }
    if (this.tally && S.phase === 'end') S.skip = S.pt >= 102;      // 百人斬り: 斬 moves on to the next foe, but only once the 所作 has begun, so that hammering the button does not lose it
    if (S.phase === 'end' && S.lose >= 0 && this.certain) this.killing(S);
    for (const b of this.bits) { if (b.rest) continue; b.x += b.vx; b.y += b.vy; b.vy += b.g; b.n--; if (b.stay && b.y >= b.stay) { b.rest = 1; b.y = b.stay } }
    this.bits = this.bits.filter(b => b.rest || b.n > 0); if (this.bits.length > 420) this.bits.splice(0, this.bits.length - 420);
    for (const w of this.words) w.t++; this.words = this.words.filter(w => w.t < w.n); for (const a of this.arcs) a.t++; this.arcs = this.arcs.filter(a => a.t < 9);
    if (this.star && ++this.star.t > 10) this.star = null;
    if (this.shake > 0) this.shake--;
    if (S.phase === 'over' && !this.done && (!this.rb || S.t - S.pt <= this.rb.sure)) { this.done = true; this.onOver && this.onOver(S) }
  }
  /* the few facts 策 needs, noted frame by frame: when the foe last feinted, when a guard was let go, whether 弾 came before the light */
  watch(S) {
    const [a, b] = S.f, w = this.w || (this.w = {}), t = this.t; if (w.round !== S.round) Object.assign(w, { round: S.round, feint: -999, fresh: false, guard: -999, saved: -999, reply: 0, def: -1, early: 0, rec: -1, miss: 0, hop: 0, hopS: -1, n: S.n });
    if (b.st === 'feint') w.feint = t; if (a.st === 'guard' || a.st === 'gstun') w.guard = t;
    if (a.st === 'def' && w.def !== a.sid) { w.def = a.sid; w.fresh = b.st === 'wind' && t - w.feint > 1; w.early = b.st !== 'wind' || b.w - b.fr > Math.min(b.P.gl, b.w - 2) ? 2 : 1 }
    if (a.st === 'rec' && w.rec !== a.sid) { w.rec = a.sid; if (!a.tw) w.miss++ } if (a.st === 'hop' && w.hopS !== a.sid) { w.hopS = a.sid; w.hop++ }      // for 一徹: swings that met nothing, steps back
    for (const e of S.ev) if (e.k === 'block' && e.i === 1) w.miss--; for (const e of S.ev) if ((e.k === 'deflect' || e.k === 'block') && e.i === 0) { w.saved = t; w.reply = e.k === 'deflect' ? 1 : 0 }
  }
  howLost(e) {
    const w = this.w || {}, t = this.t, S = this.S, b = S.f[1], near = (v, n) => t - v < n; if (e.air) return 'air';
    if (near(w.saved, 46) && !near(w.feint, 40) && /^(def|idle|guard|gstun|parry|hop|dash)$/.test(e.why)) return 'two';
    if (near(w.feint, 80) && /^(def|idle|parry|gstun)$/.test(e.why) && !(e.why === 'def' && w.fresh)) return 'fool';      // answering the swing after a feint too soon is a fault of its own
    if (e.why === 'def') return w.early > 1 ? 'def' : 'haste';
    if (e.why === 'rec') return near(w.saved, 100) && w.reply ? 'short' : 'rec';
    if (e.why === 'idle' && near(w.guard, 24)) return 'let';
    if (e.why === 'idle') return e.mv > 0 ? 'step' : e.mv < 0 ? 'back' : 'late';
    return e.why;
  }
  /* one all: the last cut is fought in silence */
  get last() { return !this.endless && !this.plain && this.S.need > 1 && Math.min(...this.S.w) === this.S.need - 1 }
  /* time inside the usual 84-frame opening; negative while the extra first-round card is up */
  introT(S) { return S.round === 1 ? S.pt - (S.in1 - SIM.INTRO) : S.pt / SIM.NEXT * SIM.INTRO }
  say(s, x, y, c = W_, n = 40, z = 1, bar = 0) { const knock = s => s === '弾' || s.endsWith('合'); this.words = this.words.filter(w => !(s === '寸止め' && knock(w.s) || knock(s) && w.s === '寸止め')); this.words.push({ s, x, y, c, n, z, bar, t: 0 }) }
  spray(x, y, n, c, sp, up = 0, g = .08, o = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = Math.random() * sp; this.bits.push({ x, y, vx: Math.cos(a) * v + (o.vx || 0), vy: Math.sin(a) * v - up, g, n: 14 + Math.random() * 22, c: Array.isArray(c) ? c[i % c.length] : c, s: Math.random() < .4 ? 2 : 1, ...o.set }) } }
  dust(x, n, d) { for (let i = 0; i < n; i++) this.bits.push({ x, y: GROUND + 1, vx: d * Math.random() * 1.3, vy: -Math.random() * .8, g: .03, n: 10 + Math.random() * 10, c: i % 2 ? L_ : W_, s: 2 }) }
  fx(e) {
    const S = this.S, [a, b] = S.f, mid = (a.x + b.x) / 2;
    this.onEvent && this.onEvent(e, S);
    if (e.k === 'start') { SND.play('start'); this.say('勝負', 160, 58, W_, 34, 2) }
    if (e.k === 'dusk') { SND.play('taiko'); this.say('日没', 160, 58, R_, 80, 1) }
    if (e.k === 'deflect' && e.i === this.me) this.dfT = this.t;
    if (/^(deflect|block|clash)$/.test(e.k) && (this.kind(0) === 'kyuri' || this.kind(1) === 'kyuri')) { SND.play('pori'); this.spray(mid, 106, 8, [L_, W_, D_], 2.2, 1.2, .14) }
    if (e.k === 'kill') { this.fine = e.i === this.me && this.t - this.dfT < 110; if (e.i === this.me) { if (this.t - this.dfT < 110) this.rip++ } else { this.hurt++; this.why = { ...e, how: this.rb ? '' : this.howLost(e) } } }
    if (e.k === 'deflect') {
      SND.play('deflect', e.n, e.i === this.me ? ring().on : 0); this.star = { x: mid, y: 106, t: 0, r: 14 + Math.min(e.n, 6) * 4 }; this.spray(mid, 106, 12 + e.n * 4, [W_, W_, R_, L_], 3.4, .6, .1); this.shake = 4 + Math.min(e.n, 5);
      this.say(e.n > 1 ? kan(e.n) + '合' : '弾', mid, this.tip && TOUCH ? 46 : 28, W_, 20, 2);
    }
    if (e.k === 'clash') { SND.play('clash'); this.star = { x: mid, y: 108, t: 0, r: 26 }; this.spray(mid, 108, 26, [W_, L_, R_], 3.8, .6); this.shake = 8; this.say('相打ち', 160, 66, W_, 36, 2) }
    if (e.k === 'block') { SND.play('block'); this.star = { x: mid, y: 112, t: 0, r: 9 }; this.spray(mid, 112, 7, [L_, W_], 2, .3); this.shake = 2 }
    if (e.k === 'flick') { SND.play('deflect', 1, e.i === this.me ? ring().on : 0); this.star = { x: e.x, y: 110, t: 0, r: 11 }; this.spray(e.x, 110, 8, [W_, L_], 2.6, .8); this.shake = 2 }
    if (e.k === 'hook') { SND.play('clash'); this.star = { x: mid, y: 110, t: 0, r: 16 }; this.spray(mid, 110, 12, [W_, R_], 2.6, .4); this.shake = 5; this.say('からめた', S.f[e.i].x, 78, W_, 40) }
    if (e.k === 'pull') { SND.play(BODY_OF[this.looks[e.i]].toad ? 'swing' : BODY_OF[this.looks[e.i]].giant ? 'bone' : S.f[e.i].P.way === 4 ? 'whip' : 'chain'); SND.play('bash'); this.spray(S.f[1 - e.i].x, 112, 12, [W_, L_], 2.4, .3); this.dust(S.f[1 - e.i].x, 8, S.f[1 - e.i].dir); this.shake = 6; this.say('引き寄せ', S.f[1 - e.i].x, 78, W_, 40) }
    if (e.k === 'bash') { const f = S.f[1 - e.i]; SND.play('bash'); this.spray(mid, 118, 12, [W_, L_], 2.4, .4); this.dust(f.x, 8, -f.dir); this.shake = 6; this.say('崩し', f.x, 50, W_, 40) }
    if (e.k === 'smash') { const f = S.f[1 - e.i]; SND.play('smash'); this.star = { x: mid, y: 108, t: 0, r: 22 }; this.spray(mid, 108, 22, [R_, W_], 3.4, .5); this.shake = 10; this.say('砕けた', f.x, 78, W_, 44) }
    if (e.k === 'draw') { SND.play('no'); this.say('引き分け', 160, 58, W_, 90, 2) }
  }
  /* what the blade took with it: ends of hair or of a straw hat, threads of the cloth. They come down slowly, as light things do, and stay where they land. t: since the cut */
  snips(g, t) {
    const i = this.S.lose, f = this.S.f[i], id = this.looks[i], B = BODY_OF[id], k = B.k || 1, G = id === 'ronin' ? this.gear && this.gear[i] || MYGEAR : null, cos = G && COSTUME[G[6]]; if (this.soft || B.blunt && !B.apron && !B.brush || B.stone || B.dome || B.toad || B.mirror || B.coffer || B.rock || B.giant || B.hollow || B.husk) return;
    const pale = c => typeof c !== 'number' ? L_ : c === R_ || c === K ? D_ : c, cloth = pale(cos ? cos.top[0] : G ? robeOf(G)[0] : B.top[0]), hat = G && !cos && HATTED(G), bald = cos || stem(id) === 'nyudo' || B.umb || B.cloth || B.ribs || B.sutra, bare = !cos && !G && B.skin === B.top[0] && !B.cloth || B.shell || B.fat;
    const list = []; if (!bald) list.push([-7, -47, 0, L_, 4], [-5, -51, 4, hat ? W_ : D_, 5], [-9, -44, 10, hat ? L_ : D_, 4]); if (!bare) list.push([-6, -36, 2, cloth, 0], [-7, -27, 8, cloth === W_ ? L_ : W_, 0]);
    for (const [x0, y0, d, c, n] of list) { const u = t - d; if (u < 0) continue; const far = -y0 * k - 1, y = Math.min(far, u * u * .02 < 8 ? u * u * .02 : 8 + (u - 20) * .8), air = Math.min(u, 20 + (far - 8) / .8), x = f.x + f.dir * (x0 * k - air * .13 + Math.sin(air * .13 + d) * 3 * Math.min(1, air / 12)), Y = GROUND + y0 * k + y, down = y >= far, a = down ? 0 : Math.sin(air * .13 + d * 2) * 1.1;
      if (n) for (let j = 0; j < n; j++) rect(g, c, Math.round(x + Math.cos(a) * j), Math.round(Y + Math.sin(a) * j), 1, 1); else { rect(g, c, Math.round(x), Math.round(Y), 3, 1); if (!down) rect(g, c, Math.round(x) + (a > 0 ? 1 : 0), Math.round(Y) + 1, 2, 1) } }
  }
  /* both fighters in one tone; 4 = as they are, with a pale edge */
  both(g, mode) { const first = BODY_OF[this.looks[1 - this.S.lose]].coffer ? 1 - this.S.lose : this.S.lose === 0 ? 0 : 1; this.gleam = []; for (const i of [first, 1 - first]) if (mode === 4) { for (const [x, y] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { g.save(); g.translate(x, y); this.drawFighter(g, i, 3); g.restore() } this.drawFighter(g, i, 0) } else this.drawFighter(g, i, mode) }
  gore(g) { for (const b of this.bits) rect(g, b.c, b.x, b.y, b.rest ? b.s + 1 : b.s, b.rest ? 1 : b.s) }
  /* only the cut that wins the whole match for whoever is playing here: always over a chief, otherwise only when no life was lost and the cut answered a 弾 */
  finale(S) { if (this.soft || this.plain || this.endless || S.lose === this.me || S.w[this.me] < S.need) return null; if (this.rage) return 5; if (!this.fine || S.w[1 - this.me]) return null; finNext = (finNext + 1) % 5; return finNext }
  killing(S) {
    const f = S.f[S.lose], once = (n, at, fn) => { if (this.stage === n && S.pt >= at) { this.stage = n + 1; fn() } };
    once(0, 0, () => { this.fade = 0; SND.play('kill'); this.words = []; this.arcs = []; this.star = null; this.fin = this.finale(S); this.finS = 0 });
    if (this.fin != null && !this.finS && S.pt >= 15) { this.finS = 1; SND.play(FINALE[this.fin].se) }
    if (this.soft) once(1, 46, () => { SND.play('bash'); this.shake = 5; this.dust(f.x, 10, -f.dir) });
    const w = 1 - S.lose, fw = this.foeWay(w), way = fw ? fw.se || MANNER_SE[fw.way] : MANNER_SE[w === this.me && this.looks[w] === 'ronin' ? manners().on : 0]; if (way) { const [r, n] = this.heard || [-1, 0], k = r === S.round ? n : 0, e = way[k]; if (e && S.pt >= 96 + e[0]) { this.heard = [S.round, k + 1]; if (e[1] !== 'noto' || hasSaya(this.looks[w], this.gear && this.gear[w] || (this.looks[w] === 'ronin' ? MYGEAR : null))) SND.play(e[1]); if (e[2]) this.shake = e[2]; if (!fw && e[1] === 'stamp' || fw && fw.way === 4 && e[1] === 'stamp' || e[1] === 'tsuke' && !k) { this.shake = 4; this.dust(S.f[w].x + 18 * S.f[w].dir, 12, S.f[w].dir); this.dust(S.f[w].x - 8, 6, -S.f[w].dir) } } }      // the sounds of 所作
    once(1, 46, () => { SND.play('blood'); this.shake = 5; for (let i = 0; i < 90; i++) this.bits.push({ x: f.x - f.dir * 2, y: 112 + Math.random() * 6, vx: -f.dir * (Math.random() * 2.6) + (Math.random() - .5) * .8, vy: -Math.random() * 3.6, g: .13, n: 200, c: R_, s: Math.random() < .5 ? 2 : 1, stay: GROUND + 1 + Math.random() * 6 }) });
    if (!this.soft && S.pt > 46 && S.pt < 72 && this.t % 2) this.bits.push({ x: f.x - f.dir * 2, y: 116, vx: -f.dir * Math.random() * 1.6, vy: -1.4 - Math.random(), g: .13, n: 200, c: R_, s: 2, stay: GROUND + 2 + Math.random() * 5 });
    once(2, 74, () => { SND.play('fall'); this.dust(f.x + 16, 7, 1); this.dust(f.x - 16, 7, -1); this.onCut && this.onCut(S) });
    if (!this.plain && !this.endless || this.cards && S.lose === this.me) once(3, 84, () => SND.play('rip'));
    /* a spirit goes up in dust. 百人斬り moves on at 102, so there it starts as soon as it has fallen and is gone in time */
    if (!this.soft && !['ronin', 'nobushi', 'ashigaru', 'tsuji', 'musha', 'sohei', 'shinobi', 'okappiki', 'ryukyu', 'kusari', 'rikishi', 'maihime', 'gensai', 'gensai2', 'enkai', 'enkai2', 'ittan'].includes(this.looks[S.lose]) && S.pt > (this.tally ? 77 : 100)) { this.fade = Math.min(1, this.tally ? (S.pt - 77) / 24 : (S.pt - 100) / 36); if (S.pt < (this.tally ? 100 : 130)) for (let i = 0; i < 3; i++) this.bits.push({ x: f.x + (Math.random() - .3) * 44 * f.dir, y: 142 + Math.random() * 8, vx: (Math.random() - .5) * .5, vy: -.5 - Math.random() * .9, g: 0, n: 26, c: [K, D_, W_][i], s: 2 }) } else this.fade = 0;
  }
  /* a foe that has cut the player down ends it in its own way */
  /* whoever wears a whole costume wins as its model does (SUITWAY), on either side of an online match too */
  suitWay(i) { return this.S.lose === 1 - i && !this.drill && this.looks[i] === 'ronin' && SUITWAY[(this.gear && this.gear[i] || i === this.me && MYGEAR || PLAIN)[6]] || 0 }
  foeWay(i) { const S = this.S, id = this.looks[i], w = this.suitWay(i); return w || i !== this.me && S.lose === this.me && !this.drill && id !== 'ronin' && FOEWAY[stem(id)] || 0 }
  drawFighter(g, i, mode = 0) {
    const S = this.S, f = S.f[i], id = this.looks[i], sure = this.certain, pt = sure ? S.pt : 0; let pn, dy = 0, dir = f.dir, dx = 0;
    if (S.phase === 'over') pn = S.lose === i ? 'down0' : 'win1';
    else if (S.phase === 'end') pn = S.lose === i ? poseOf({ st: 'dead' }, 0, pt) : S.lose < 0 ? 'idle0' : pt < 96 ? 'act1' : pt < 116 ? 'win0' : pt < 126 ? 'noto0' : 'win1';
    else pn = poseOf(f, this.t, 0);
    if (i === this.me && f.st === 'stag' && this.jamS === f.sid && S.phase === 'fight') { const j = this.t - this.jamT; if (j < 4 || j < 13 && j % 4 < 2) pn = 'stag2' }
    /* one's own way of ending it (所作): only a picture, the body in the fight stays where it is */
    const won = id === 'ronin' && !this.drill && !this.suitWay(i) && i === this.me && S.lose === 1 - i && (S.phase === 'over' || pt >= 96) && manners().on, u = S.phase === 'over' ? S.endT - 96 + S.pt : pt - 96;
    if (won) { const m = MANNER[won](u), room = Math.max(0, (dir > 0 ? f.x : VW - f.x) - 26); pn = m[0]; dy = -(m[3] || 0); if (m[1]) dir = -dir; dx = Math.min(m[2], room) * dir; if (m[2] > room) pn = 'win1'; if (!pn) { if (!mode) flourish(g, won, Math.round(f.x), GROUND, u, dir, 0); return } }
    const fw = !mode && !won && (S.phase === 'over' || S.phase === 'end' && pt >= 96) && this.foeWay(i), fallen = () => ({ fx: Math.round(S.f[1 - i].x), dd: S.f[1 - i].dir, dn: boxOf(sprite(this.looks[1 - i], 'down0', 0, S.f[1 - i].dir, 0, 0, 0, this.gear && this.gear[1 - i])) }), fo = fw && { ...fallen(), id, up: 0, x0: Math.round(f.x), as: (p, dr) => sprite(this.looks[1 - i], p, Math.floor(this.t / 9) % 4, dr, 0, this.alt[1 - i], 0, this.gear && this.gear[1 - i]) };
    if (fw) { const m = (fw.way ? MANNER[fw.way] : fw.at)(u), room = Math.max(0, (dir > 0 ? VW - f.x : f.x) - 26), back = Math.max(0, (dir > 0 ? f.x : VW - f.x) - 26); pn = m[0]; fo.up = m[3] || 0; dy = -fo.up; if (m[1]) dir = -dir; dx = (fw.free ? m[2] || 0 : Math.max(-back, Math.min(m[2] || 0, room))) * dir; if (!pn) { flourish(g, fw.way, Math.round(f.x), GROUND, u, dir, 0); return } }
    if (f.lp && S.phase === 'fight' && (f.st === 'wind' && f.w - f.fr < 14)) dy = -Math.sin((14 - f.w + f.fr) / 15 * Math.PI) * 26;
    if (f.st === 'hop' && S.phase === 'fight') dy = -Math.sin(f.fr / 9 * Math.PI) * 5;
    if (stem(id) === 'kitsune' && f.st === 'dash' && this.t % 2) return;
    const x = Math.round(f.x + dx), y = GROUND + Math.round(dy), wv = pn !== 'down0' ? Math.floor(this.t / 9) % 4 : S.phase === 'end' && pt < 90 ? pt < 78 ? 1 : pt < 83 ? 2 : 3 : 0;      // whoever lies there is still; only what they dropped (朱羅's sun and moon) rolls on for a moment
    if (mode === 0 && S.lose === i && this.fade && S.phase === 'over') return;      // gone is gone: it does not lie there again once the match is decided
    if (mode === 0 && S.phase === 'end' && S.lose === i && this.fade) { if (this.fade >= 1) return; g.save(); g.beginPath(); for (let k = 0; k < 60; k++) if (((k * 37) % 60) / 60 > this.fade) g.rect(x - 80 + (k % 60) * 3, 60, 3, 100); g.clip() }
    if (BODY_OF[id].hover && !mode && !/^(down|kneel)/.test(pn)) for (const [w, d] of [[17, 0], [12, 1], [12, -1]]) rect(g, d ? D_ : K, x - w, GROUND + 1 + d, w * 2, 1);      // its shadow shows where it really stands
    const eat = !mode && S.lose === i && (S.phase === 'over' || S.phase === 'end' && pt >= 96) && this.foeWay(1 - i);      // some of them do something to whoever lies there
    if (eat && eat.under) { eat.under(g, Math.round(S.f[1 - i].x), GROUND, u, S.f[1 - i].dir, { fx: x, dn: boxOf(sprite(id, 'down0', 0, dir, 0, 0, 0, this.gear && this.gear[i])) }); const n = eat.sink(u); if (n) { g.save(); g.beginPath(); g.rect(0, 0, VW, GROUND + 6); g.clip(); const s = sprite(id, pn, wv, dir, this.ranks[i], this.alt[i], 0, this.gear && this.gear[i]); if (n < 34) g.drawImage(s.c, x - s.ox, y - s.oy + n); g.restore(); return } }
    BLOOD = Math.min(2, S.w[i]); ONESHADE = won === 25; SLIT = !mode && S.lose === i && !this.soft && !BODY_OF[this.looks[1 - i]].blunt ? S.phase === 'over' ? 3 : S.phase === 'end' && pt >= 15 ? pt < 22 ? 1 : pt < 36 ? 2 : 3 : 0 : 0; const s = sprite(id, pn, wv, dir, this.ranks[i], this.alt[i], mode, this.gear && this.gear[i]); BLOOD = 0; SLIT = 0; ONESHADE = false;
    if (!mode && this.ranks[i] >= 6 && S.phase !== 'end' && Math.floor(this.t / 4) % 2) { const r = sprite(id, pn, wv, f.dir, 0, 0, 2, this.gear && this.gear[i]); for (const [ax, ay] of [[-2, 0], [2, 0], [0, -2]]) g.drawImage(r.c, x - r.ox + ax, y - r.oy + ay) }
    if ((BODY_OF[id].rim || id === 'ronin' && (COSTUME[(this.gear && this.gear[i] || MYGEAR)[6]] || {}).rim) && !mode && (S.phase !== 'end' || pt < 96)) { const r = sprite(id, pn, wv, f.dir, 0, 0, 3, this.gear && this.gear[i]); for (const [ax, ay] of [[-1, 0], [1, 0], [0, -1]]) g.drawImage(r.c, x - r.ox + ax, y - r.oy + ay) }      // a pale rim, or nobody could see it at night
    if (fw) {
      if (id.startsWith('soju')) { fo.hx = 5; fo.hy = 64 } if (fw.way) aura(g, fw.way, x, GROUND, u, dir, id); else if (fw.back) fw.back(g, x, GROUND, u, dir, fo);
      if (fw.body) fw.body(g, x, GROUND, u, dir, fo, s); else g.drawImage(s.c, x - s.ox, y - s.oy);
      if (fw.way) flourish(g, fw.way, x, GROUND, u, dir, s.tip); else if (fw.front) fw.front(g, x, GROUND, u, dir, fo); return }
    if (won && !mode) aura(g, won, x, GROUND, u, f.dir); g.drawImage(s.c, x - s.ox, y - s.oy); if (won && !mode) flourish(g, won, x, GROUND, u, dir, s.tip);
    if (mode === 0 && S.phase === 'end' && S.lose === i && this.fade) g.restore();
    /* the blade flashes shortly before it falls (P.gl frames, shorter in later battles): seeing it is the cue to deflect. Red = cannot be guarded. */
    if (!mode && f.st === 'wind') {
      const left = f.w - f.fr, gl = Math.min(f.P.gl, f.w - 2), k = BODY_OF[id].k || 1;
      if (left <= gl && left > gl - 9) { const r = [3, 5, 7, 8, 7, 5, 4, 3][gl - left] || 1; this.gleam.push([x + s.tip[0], y + s.tip[1], r, f.P.heavy ? R_ : W_]) }
      if (f.P.heavy && this.t % 6 < 4) text(g, '!', x + 1, y - 100 * k, R_, { a: .5, e: K, f: EN, z: 2 });
    }
  }
  arc(g, a) {
    const F = this.S.f[a.i];
    if (F.P.way === 1 || BODY_OF[this.looks[a.i]].giant) {        // a thrust leaves straight lines
      const n = F.P.reach + 8, y = GROUND - 33, u0 = a.t / 9; for (let k = 0; k <= n; k++) { const u = k / n; if (u < u0) continue; const w = Math.max(1, 5 * u * (1 - a.t / 10)); rect(g, k % 9 < 7 ? W_ : L_, F.x + F.dir * k, y - w / 2, 1, w) } for (const [o, s] of [[-7, .5], [6, .4]]) for (let k = n * Math.max(s, u0); k < n * .9; k++) rect(g, L_, F.x + F.dir * k, y + o, 1, 1); return }
    if (F.P.way === 4) {        // 蛇腹剣: the path of the point, over the top, and the crack at the end of it
      const x = F.P.reach + 4, u1 = Math.min(1, (a.t + 1) / 4), u0 = Math.max(0, (a.t - 3) / 6); for (let k = 0; k <= 80; k++) { const u = k / 80; if (u < u0 || u > u1) continue; const v = 1 - u, px = v * v * -8 + 2 * u * v * x * .8 + u * u * x, py = v * v * 92 + 2 * u * v * 104 + u * u * 32; rect(g, u > .6 ? W_ : L_, F.x + F.dir * px, GROUND - py, 1.6, 1 + u * 2 * (1 - a.t / 10)) }
      if (a.t > 2 && a.t < 8) for (let k = 0; k < 6; k++) { const an = k * Math.PI / 3 + .3, n = a.t * 1.6; for (let m = n; m < n + 4; m++) rect(g, W_, F.x + F.dir * (x + Math.cos(an) * m), GROUND - 33 - Math.sin(an) * m, 1, 1) } return }
    if (F.P.way === 2 || F.P.twin && !F.cb) {      // a wide level sweep
      const r = (F.P.reach + 6), cy = GROUND - 34; for (let k = 0; k <= 70; k++) { const u = k / 70; if (u < (a.t - 2) / 7) continue; const an = (165 - u * 180) * Math.PI / 180, w = Math.sin(u * Math.PI * .9) * 9 * (1 - a.t / 11); for (let d = 0; d < w; d++) rect(g, d < w * .7 ? W_ : L_, F.x + F.dir * Math.cos(an) * (r - d), cy - Math.sin(an) * (r - d) * .34, 1.6, 1.6) } return }
    const f = this.S.f[a.i], big = BODY_OF[this.looks[a.i]].k || 1, r1 = (this.S.f[a.i].P.reach || 46) * .92, c = f.P.heavy ? R_ : W_;
    const u0 = Math.max(0, (a.t - 3) / 6), cx = f.x + f.dir * 6, cy = GROUND - 34 * big;
    for (let k = 0; k <= 60; k++) { const u = k / 60; if (u < u0) continue; const an = (118 - u * 150) * Math.PI / 180, w = Math.sin(u * Math.PI * .92) * 8 * (1 - a.t / 11) * big; for (let d = 0; d < w; d++) rect(g, d < w * .7 ? c : L_, cx + f.dir * Math.cos(an) * (r1 - d), cy - Math.sin(an) * (r1 - d), 1.6, 1.6) }
  }
  draw(g) {
    const S = this.S, kill = S.phase === 'end' && S.lose >= 0, pt = this.certain ? S.pt : 0, still = kill && pt < 74;
    const jx = this.shake && !OPT.calm ? this.shake * 7 % 5 - 2 : 0, jy = this.shake && !OPT.calm ? this.shake * 5 % 3 - 1 : 0; g.save(); g.translate(jx, jy);
    if (kill && pt < 15) {              // the cut: everything drops to two tones, one red line
      const w = S.f[1 - S.lose], l = S.f[S.lose], inv = !OPT.calm; rect(g, inv ? W_ : K, -4, -4, VW + 8, VH + 8); rect(g, inv ? K : W_, -4, GROUND + 1, VW + 8, 1);
      this.drawFighter(g, 0, inv ? 1 : 3); this.drawFighter(g, 1, inv ? 1 : 3);
      const n = Math.min(1, (pt + 2) / 5), x0 = l.x + w.dir * -70, y0 = 72, x1 = l.x + w.dir * 78, y1 = 152; for (let i = 0; i <= 120 * n; i++) { const u = i / 120, th = Math.sin(u * Math.PI) * 5 * (1 - pt / 22); rect(g, R_, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - th / 2, 2, Math.max(1, th)) }
      g.restore(); return;
    }
    if (still && this.fin != null) { const l = S.f[S.lose]; FINALE[this.fin].draw(this, g, pt - 15, l, S.f[1 - S.lose].dir); g.restore(); rect(g, K, 0, 0, VW, 20); return }
    if (still) { rect(g, K, -4, -4, VW + 8, VH + 8); rect(g, D_, 0, GROUND + 1, VW, 1) }
    const dim = !still && this.last && this.view !== 'moon' && this.place.startsWith('bamboo');
    if (!still) { g.drawImage(dim ? gloom(this.place) : scene(this.place, this.view === 'moon' && this.place !== 'waste'), 0, 0); sceneLife(g, this.place, this.t, 0) }
    if (!still && this.view === 'moon') { for (let y = 22; y < 110; y += 3) for (let x = y % 2 * 2; x < VW; x += 6) rect(g, R_, x, y, 1, 1); }
    if (!still && this.last && !dim) for (let y = 22; y < GROUND; y += 2) for (let x = (y / 2) % 2 * 2; x < VW; x += 4) rect(g, K, x, y, 2, 1);
    if (!still && this.view === 'fire') this.flames(g, Math.max(5, S.sq));
    else if (!still && S.sq > 0) for (const s of [0, 1]) { const w = S.sq + 6; rect(g, K, s ? VW - w : 0, 22, w, VH); for (let y = 22; y < VH; y += 3) rect(g, y % 2 ? R_ : K, s ? VW - w - 2 : w, y, 2, 2) }
    for (const b of this.bits) if (b.rest) rect(g, b.c, b.x, b.y, b.s + 1, 1);
    const chest = kill && BODY_OF[this.looks[1 - S.lose]].coffer, first = chest ? 1 - S.lose : S.lose === 0 || S.f[1].st === 'act' ? 0 : 1;      // 千両 throws its whole box at the man it bites: he is drawn in front, or nothing would be seen of him
    /* the word stands in the middle, behind the two: nothing the winner does is hidden by it */
    if (kill && this.view !== 1 && pt >= 84 && pt < 166) { if (this.wy === undefined || this.wr !== S.round) { this.wr = S.round; const w = 1 - S.lose, top = Math.min(...['act1', 'win0', 'win1'].map(p => boxOf(sprite(this.looks[w], p, 0, S.f[w].dir, this.ranks[w], this.alt[w], 0, this.gear && this.gear[w]))[2])); this.wy = this.tip && TOUCH ? 46 : Math.max(23, Math.min(46, GROUND + top - 47)) }      // above the head of whoever still stands
      const y = this.wy; rect(g, K, 0, y + 1, VW, 46); for (let j = 0; j < 6; j++) for (let x = (j * 3) % 4; x < VW; x += 1 + (j >> 1)) { rect(g, K, x, y - j, 1, 1); rect(g, K, x, y + 47 + j, 1, 1) }      // a black band behind the two, whatever the place
      if (S.lose !== this.me) brush(g, [['斬', 137, y - 1, .94]]) }
    this.gleam = []; this.drawFighter(g, first); this.drawFighter(g, 1 - first); if (S.lose >= 0 && (kill && pt >= 15 || S.phase === 'over') && !(this.fade > .6)) this.snips(g, S.phase === 'over' ? 999 : pt - 15);
    if (kill && this.view !== 1 && pt >= 84 && pt < 166 && S.lose === this.me) brush(g, [['無', 111, this.wy + 1, .94], ['念', 162, this.wy + 1, .94]]);      // in front: nothing a foe does may hide it
    for (const a of this.arcs) if (!still) this.arc(g, a);
    if (S.phase === 'fight') for (const [i, f] of S.f.entries()) if (f.kv) { const x = Math.round(f.kx), y = 110, v = f.kv; if (BODY_OF[this.looks[i]].fire) { const w = Math.floor(this.t / 3) % 3; for (let j = 3; j > 0; j--) discB(g, j % 2 ? R_ : D_, x - v * j * 7, y - j % 2 * 3 + w, 4 - j); discB(g, R_, x, y, 6); discB(g, W_, x + v, y + 1, 3); rect(g, R_, x - 2, y - 9 - w, 2, 4); continue } const G9 = this.gear && this.gear[i] || (this.looks[i] === 'ronin' ? MYGEAR : null), pen = G9 && G9[0] === 9 && SHAPE(G9) === 1; rect(g, K, x - 9, y - 2, 18, 5); rect(g, pen ? R_ : L_, x - v * 6 - 2, y, 5, 1); rect(g, W_, x - 2, y - 1, 5, 3); rect(g, W_, x + (v > 0 ? 3 : -7), y, 5, 1); rect(g, R_, x - v * 8 - 1, y - 1, 2, 3); for (let i = 1; i < 4; i++) rect(g, L_, x - v * (12 + i * 5), y, 3, 1) }
    if (this.star) { const s = this.star, r = s.r * (1 - s.t / 11); { for (let i = -r; i <= r; i++) { const w = Math.max(1, (1 - Math.abs(i) / r) * 4); rect(g, W_, s.x + i, s.y - w / 2, 1, w); rect(g, W_, s.x - w / 2, s.y + i, w, 1) } for (let i = 0; i < 20; i++) rect(g, R_, s.x + Math.cos(i / 3.18) * (s.r - r + 6), s.y + Math.sin(i / 3.18) * (s.r - r + 6), 2, 2) } }
    for (const b of this.bits) if (!b.rest) rect(g, b.c, b.x, b.y, b.s, b.s);
    if (!still) sceneLife(g, this.place, this.t, 1);
    g.restore();
    for (const w of this.words) { const y = w.y - Math.min(6, w.t) * .8; if (w.bar) rect(g, K, 0, y - 2, VW, 21); const hw = Math.max(24, w.s.length * 8) * w.z; fude(g, w.s, Math.max(hw, Math.min(320 - hw, w.x)), y, w.c, { z: w.z }) }
    if (still) { rect(g, K, 0, 0, VW, 20); return }
    for (const [a, b, r, c] of this.gleam) { const x = a + jx, y = b + jy; if (this.place === 'torii' || this.place.endsWith('#snow')) discB(g, K, x, y, r + 1); rect(g, K, x - r - 2, y - 2, r * 2 + 5, 5); rect(g, K, x - 2, y - r - 2, 5, r * 2 + 5); rect(g, c, x - r, y, r * 2 + 1, 1); rect(g, c, x, y - r, 1, r * 2 + 1); rect(g, W_, x - 1, y - 1, 3, 3) }      // in front of everyone and every word, with a black edge: the cue must never be lost
    this.hud(g, S);
    if (S.phase === 'intro' && this.introT(S) < 0) this.card(g); else if (S.phase === 'intro') { if (this.introT(S) < 40 && this.last) rect(g, K, 0, 52, VW, 36); if (this.introT(S) < 40) fude(g, this.endless || this.plain ? 'いざ' : this.last ? '最後の一太刀' : kan(S.round) + '本目', 160, 54, this.last ? R_ : W_, { z: 2 }); else fude(g, '構え', 160, 54, W_, { z: 2 }) }
  }
  /* the burning castle: columns of fire at the very edge, where nobody can stand; they only come nearer at 日没 */
  flames(g, sq) {
    const t = Math.floor(this.t / (OPT.calm ? 12 : 5));
    if (sq > 5) for (const s of [0, 1]) rect(g, K, s ? VW - sq - 12 : 0, 22, sq + 12, VH);      // smoke behind it, so the edge is plain to see
    for (const s of [0, 1]) for (let k = 0; k < sq + 8; k += 3) { const h = 44 + (sq - k) * .5 + (((k * 7 + t * 5 + s * 11) % 13) - 6) * 2, x = s ? VW - k - 3 : k; if (h <= 0) continue; const y = GROUND + 6 - h;  rect(g, R_, x, y, 3, h); rect(g, W_, x, GROUND + 6 - h * .4, 2, h * .4); if ((k + t) % 4 === 0) rect(g, R_, x, y - 8 - (t * 3 + k) % 14, 1, 2) }
  }
  /* before an online match: what each side is carrying */
  card(g) {
    for (const i of [0, 1]) { const x = i ? 164 : 4, it = GEAR[0].items[this.gear[i][0]], c = i === this.me ? R_ : W_; rect(g, K, x, 26, 152, 81); rect(g, c, x, 26, 152, 1); rect(g, c, x, 106, 152, 1); text(g, this.names[i] + '　' + (this.dans ? this.dans[i] : ''), x + 76, 86, c, { a: .5 }); text(g, it.name.replace(SHAPE(this.gear[i]) ? '河童の' : '', '') + (SHAPE(this.gear[i]) ? '＝' + MITATE[this.gear[i][0]][SHAPE(this.gear[i]) - 1][0] : ''), x + 76, 29, W_, { a: .5 }); text(g, it.up, x + 76, 48, W_, { a: .5 }); text(g, it.down, x + 76, 67, L_, { a: .5 }) }
  }
  /* 命の札: a paper charm for each life. t < 0 whole; afterwards it tears in two and only the stub stays */
  fuda(g, x, t) {
    if (t < 0) { rect(g, W_, x - 5, 3, 10, 15); rect(g, R_, x - 3, 5, 6, 2); rect(g, K, x - 1, 8, 2, 8); rect(g, K, x - 3, 10, 6, 1); rect(g, K, x - 3, 13, 6, 1); return }
    for (let i = 0; i < 10; i++) { const h = 3 + (i * 7 + 3) % 4; rect(g, D_, x - 5 + i, 18 - h, 1, h) }
    if (t < 34) for (let i = 0; i < 10; i++) { const h = 3 + (i * 7 + 3) % 4, l = i < 5 ? -1 : 1, d = OPT.calm ? 0 : t; rect(g, i > 1 && i < 8 && t % 8 < 4 ? R_ : W_, x - 5 + i + l * d * .35, 3 - Math.min(2, d * .3) + d * d * .035, 1, 15 - h) }
  }
  hud(g, S) {
    const nm = this.names || ['', ''];
    rect(g, K, 0, 0, VW, 21); rect(g, W_, 0, 21, VW, 1);
    text(g, nm[0], 5, 1, (this.rb || this.vs) && !this.me ? R_ : W_); text(g, nm[1], 315, 1, this.rb && this.me ? R_ : W_, { a: 1 });      // online the red one is you
    if (this.cards) { const cut = S.phase === 'end' && S.lose === this.me, gone = 2 - this.cards; for (let i = 0; i < 2; i++) this.fuda(g, 108 - i * 14, 1 - i < gone ? 99 : cut && 1 - i === gone && this.certain ? S.pt - 84 : -1) }      // 百人斬り: two for the whole road
    if (this.label) text(g, this.label(), 160, 1, W_, { a: .5 });
    else if (S.timed) text(g, String(Math.max(0, Math.ceil((SIM.TIME - S.tm) / 60))).padStart(2, '0'), 160, 7, S.tm > SIM.TIME - 600 ? R_ : W_, { a: .5, f: EN });
    if (!this.endless && !this.plain) for (let s = 0; s < 2; s++) { const now = S.phase === 'end' && S.lose === s, pt = now ? this.certain ? S.pt : 0 : 999, gone = S.w[1 - s]; for (let i = 0; i < S.need; i++) { const k = S.need - i; this.fuda(g, s ? 184 + i * 14 : 136 - i * 14, k < gone ? 99 : k === gone ? pt - 84 : -1) } }
    S.f.forEach((f, i) => { if (!f.P.thr || S.phase !== 'fight') return; const w = 24, x = i ? 291 : 5, u = 1 - f.kc / SIM.KWAIT; rect(g, K, x - 1, 24, w + 2, 6); rect(g, D_, x, 25, w, 4); rect(g, u >= 1 ? W_ : L_, x, 25, w * u, 4) });      // how soon the next クナイ can fly
    if (this.tip) { const m = this.tip(); if (m) { const y = TOUCH ? 22 : 158; rect(g, K, 0, y, VW, 22); rect(g, W_, 0, TOUCH ? 43 : y, VW, 1); text(g, m, 160, y + 1, W_, { a: .5 }) } }
  }
}
