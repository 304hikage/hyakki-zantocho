'use strict';
/* 百鬼斬刀帖 — the duel itself. No drawing, no sound, no randomness in here, so two machines given the same
   buttons always reach the same result (online play depends on that).

   The four-way read:   斬 beats 詰   詰 beats 守 (body-check)   弾 beats 斬   守 is safe from 斬
   and 寸止め (press 守 while the sword is still raised) makes the other side swing 弾 at nothing. */
const SIM = (() => {
const L = 1, R = 2, A = 4, G = 8, D = 16;            // left, right, 斬 attack, 守 guard, 弾 deflect
const LEFT = 20, RIGHT = 300, BODY = 24;             // arena edges, closest two bodies can stand
const INTRO = 84, NEXT = 60, END = 170, TIME = 45 * 60, DUSK = 15 * 60;      // NEXT: opening of later rounds; DUSK: how long 日没 lasts
const BASE = { W: 24, act: 4, rec: 25, reach: 46, lunge: 3, wf: 1.25, wb: 1, dv: 3.1, df: 8, heavy: 0, leap: 0, combo: 0,
  dw: 10, dt: 38, ft: 5, gs: 14, bk: 54, rip: .62, sk: 48, near: 0, hv: 3.6,
  twin: 0, pull: 0, sweep: 0, thr: 0, hook: 0, grow: 0, way: 0, gl: 18, sm: 0 };   // what a weapon can do (see ARM); way = how it is swung, for the drawing only
const KSPD = 4.8, KWAIT = 160;                       // クナイ: speed in the air, frames until the next throw   // deflect window / whole deflect / feint / guard shock / broken / riposte speed;

const fighter = (x, dir, P) => ({ x, dir, P: { ...BASE, ...P }, st: 'idle', fr: 0, sid: 1, prev: 0, ba: 0, bd: 0, dc: 0, q: 0,
  w: 0, win: 0, hit: 0, lp: 0, cb: 0, tried: 0, ext: 0, mv: 0, ts: 0, tt: 0, dd: 0, db: 0,
  tw: 0, kv: 0, kx: 0, kc: 0, kn: 0, tx: 0, bx: 0 });       // bx: extra time a smashed guard stays open; tw: this swing is a throw; kv/kx: the クナイ in the air; kc: wait; kn: throws so far; tx: where the chain drags to
const create = (pa, pb, o = {}) => ({ t: 0, phase: 'intro', pt: 0, tm: 0, fz: 0, ch: 0, round: 1, w: [0, 0], lose: -1, dr: 0, sq: 0, skip: !!o.skip, need: o.need || 2,
  endless: !!o.endless, endT: o.end || END, timed: o.timed !== false, in1: o.intro || INTRO, n: [0, 0, 0, 0, 0, 0], log: [], pa, pb, ev: [], f: [fighter(92, 1, pa), fighter(228, -1, pb)] });
/* n: deflects tried, deflects made, blocks (per side); log: how each round ended. n and log are replaced, never changed in place, so clone() may share them */
const count = (S, k) => { S.n = S.n.map((v, i) => i === k ? v + 1 : v) };
const clone = S => ({ ...S, w: [...S.w], ev: [], f: [{ ...S.f[0] }, { ...S.f[1] }] });
const go = (f, st) => { f.st = st; f.fr = 0; f.sid++ };
const free = st => st === 'idle' || st === 'guard';

function startWind(S, f, o) {
  go(f, 'wind'); f.ba = 0; f.hit = 0; f.lp = 0;
  f.w = f.q > 0 ? Math.max(11, Math.round(f.P.W * f.P.rip) - S.ch) : f.P.W + f.ext;
  f.q = 0; f.dc = Math.max(f.dc, 10);
  f.tw = f.P.thr && !f.kc && !f.kv && Math.abs(o.x - f.x) > 56 ? 1 : 0;
  if (f.P.leap && Math.abs(o.x - f.x) > f.P.reach + 14) f.lp = 1;
}
const slash = (S, f, o) => { startWind(S, f, o); if (f.P.twin) f.cb = 1 };      // 二刀流: the second sword always follows
function startDef(S, f) { go(f, 'def'); f.bd = 0; f.win = f.tried ? Math.max(5, f.P.dw - S.ch) : f.P.dw }

function act(S, f, o, inp) {
  const press = inp & ~f.prev; f.prev = inp;
  f.ba = press & A ? 7 : f.ba > 0 ? f.ba - 1 : 0;
  f.bd = press & D ? 7 : f.bd > 0 ? f.bd - 1 : 0;
  if (f.dc > 0) f.dc--;
  if (f.kc > 0) f.kc--;
  if (f.q > 0) f.q--;
  f.fr++; f.mv = 0;
  const fwd = f.dir > 0 ? R : L, back = f.dir > 0 ? L : R;
  // the same direction pressed twice within a quarter second: a quick step that way (remembered for 6 frames)
  if (f.tt > 0) f.tt--; if (f.db > 0) f.db--;
  const side = press & fwd ? 1 : press & back ? -1 : 0;
  if (side) { if (side === f.ts && f.tt > 0) { f.dd = side; f.db = 6; f.ts = 0 } else { f.ts = side; f.tt = 16 } }
  switch (f.st) {
    case 'idle': case 'guard':
      f.tried = 0;
      if (f.bd) startDef(S, f);
      else if (f.ba) slash(S, f, o);
      else if (inp & G) { if (f.st !== 'guard') go(f, 'guard') }
      else {
        if (f.st === 'guard') go(f, 'idle');
        if (f.db && !f.dc) { go(f, f.dd > 0 ? 'dash' : 'hop'); f.db = 0; f.dc = 24 }
        else if (inp & fwd && !(inp & back)) { f.x += f.P.wf * f.dir; f.mv = 1 }
        else if (inp & back && !(inp & fwd)) { f.x -= f.P.wb * f.dir; f.mv = -1 }
      }
      break;
    case 'dash':
      f.x += f.P.dv * f.dir; f.mv = 1;
      if (f.fr >= 4 && f.ba) slash(S, f, o); else if (f.fr >= f.P.df) go(f, 'idle');
      break;
    case 'hop': f.x -= f.P.hv * f.dir; f.mv = -1; if (f.fr >= 9) go(f, 'idle'); break;
    case 'wind': {
      if (press & G && f.fr < f.w - 4) { go(f, 'feint'); f.lp = f.tw = 0; f.cb = 0; break }
      const left = f.w - f.fr;
      if (f.lp && left < 14) f.x += Math.max(0, Math.min(7, (Math.abs(o.x - f.x) - 36) / (left + 3))) * f.dir;
      if (f.fr >= f.w) { go(f, 'act'); if (f.tw) { f.hit = 1; f.kv = f.dir; f.kx = f.x + 18 * f.dir; f.kc = KWAIT; f.kn++; S.ev.push({ k: 'throw', i: S.f[0] === f ? 0 : 1 }) } }
      break }
    case 'act':
      if (!f.tw) f.x += f.P.lunge * f.dir;
      if (f.fr >= f.P.act) { if (f.cb > 0) { f.cb--; f.q = 9; startWind(S, f, o) } else go(f, 'rec') }
      break;
    case 'rec': if (f.fr >= f.P.rec) go(f, 'idle'); break;
    case 'feint': if (f.fr >= f.P.ft) { f.q = 24; go(f, 'idle') } break;
    case 'def': if (f.fr >= f.P.dt) { f.tried = 0; go(f, 'idle') } break;
    case 'parry': if (f.ba) f.ba = 7;      // 斬 pressed right after a deflect is kept until the sword is free
      if (f.fr >= 6) { f.q = 45; go(f, 'idle') } break;
    case 'bash': if (f.fr >= 12) go(f, 'idle'); break;
    case 'bind':      // caught by 十手, or dragged in by the chain of 鎖鎌
      if (f.tx && f.fr <= 9) f.x += (f.tx - f.x) * .4;
      if (f.fr >= 10 && f.bd) { f.tx = 0; startDef(S, f) }      // too late to guard, but 弾 still works
      else if (f.fr >= (f.tx ? 28 : 20)) { f.tx = 0; go(f, inp & G ? 'guard' : 'idle') } break;
    case 'reel': if (f.fr >= 8) { f.q = 16; go(f, 'idle') } break;
    case 'gstun': if (f.fr >= f.P.gs) go(f, inp & G ? 'guard' : 'idle'); break;
    case 'clash': f.x -= (f.fr < 9 ? 1.8 : 0) * f.dir; if (f.fr >= 20) go(f, 'idle'); break;
    case 'stag':      // sword knocked away: the only thing left is to deflect the answer, once
      if (f.tx) { if (f.fr <= 9) f.x += (f.tx - f.x) * .4; else f.tx = 0 }      // a deflected chain drags its owner in
      if (f.fr >= 8 && f.bd && !f.tried) { f.tried = 1; startDef(S, f) }
      else if (f.fr >= f.P.sk) { S.ch = 0; go(f, 'idle') }
      break;
    case 'brk': f.x -= (f.fr < 8 ? 1.2 : 0) * f.dir; if (f.fr >= f.P.bk + f.bx) { f.bx = 0; go(f, 'idle') } break;
  }
}
function strike(S, i) {
  const f = S.f[i], o = S.f[1 - i];
  const far = f.P.reach * (f.P.grow ? Math.min(1, f.fr / f.P.grow) : 1) + (f.P.sweep && o.st === 'hop' ? 26 : 0);      // a chain takes time to fly out; 薙刀 catches a step back
  if (f.st !== 'act' || f.hit || Math.abs(f.x - o.x) > far || Math.abs(f.x - o.x) < f.P.near) return;   // near: a spear is useless up close
  f.hit = 1;
  if (o.st === 'act' && !o.hit) { o.hit = 1; f.cb = o.cb = 0; go(f, 'clash'); go(o, 'clash'); S.ch = 0; S.fz = 6; S.ev.push({ k: 'clash' }); return }
  if (o.st === 'def' && o.fr < o.win) {
    if (f.P.twin && f.cb) { f.cb = 0; f.q = 9; startWind(S, f, o); o.tried = 0; go(o, 'parry'); S.ch++; S.fz = 7; S.ev.push({ k: 'deflect', i: 1 - i, n: S.ch }); return }
    f.cb = 0; f.tried = 0; go(f, 'stag'); if (f.P.pull) f.tx = o.x + 38 * o.dir; else f.x -= 5 * f.dir; o.tried = 0; go(o, 'parry'); S.ch++; S.fz = 7; S.ev.push({ k: 'deflect', i: 1 - i, n: S.ch }); return }
  if (o.st === 'guard' || o.st === 'gstun') {
    S.ch = 0; S.fz = 4;
    if (f.P.pull) { go(f, 'reel'); go(o, 'bind'); o.tx = Math.max(LEFT, Math.min(RIGHT, f.x + 34 * f.dir)); S.ev.push({ k: 'pull', i }) }
    else if (o.P.hook && !f.P.heavy) { f.cb = 0; go(f, 'bind'); f.tx = o.x + 32 * o.dir; go(o, 'parry'); S.ev.push({ k: 'hook', i: 1 - i }) }
    else if (f.P.heavy) { go(o, 'brk'); o.bx = f.P.sm; S.ev.push({ k: 'smash', i }) }
    else { go(o, 'gstun'); o.x -= 7 * o.dir; f.x -= 4 * f.dir; S.ev.push({ k: 'block', i: 1 - i }) }
    return }
  const why = o.st, mv = o.mv; go(o, 'dead'); S.phase = 'end'; S.pt = 0; S.lose = 1 - i; S.w[i]++; S.ch = 0; S.ev.push({ k: 'kill', i, why, mv });
}
/* クナイ in the air: knocked away by 弾, stopped by 守, cut down by a swing, otherwise it ends the round */
function fly(S, i) {
  const f = S.f[i], o = S.f[1 - i]; if (!f.kv) return;
  f.kx += KSPD * f.kv;
  if (f.kx < LEFT - 14 || f.kx > RIGHT + 14) { f.kv = 0; return }
  if (o.kv && (f.kx - o.kx) * f.kv >= 0) { f.kv = o.kv = 0; S.ev.push({ k: 'flick', x: f.kx }); return }
  if ((o.x - f.kx) * f.kv > 10) return;
  f.kv = 0; S.fz = 3;
  if (o.st === 'def' && o.fr < o.win) { o.tried = 0; go(o, 'parry'); S.ev.push({ k: 'flick', x: f.kx, i: 1 - i }) }
  else if (o.st === 'act' && !o.tw) S.ev.push({ k: 'flick', x: f.kx, i: 1 - i });
  else if (o.st === 'guard' || o.st === 'gstun') { go(o, 'gstun'); S.ev.push({ k: 'block', i: 1 - i }) }
  else { S.fz = 0; const why = o.st; go(o, 'dead'); S.phase = 'end'; S.pt = 0; S.lose = 1 - i; S.w[i]++; S.ch = 0; S.ev.push({ k: 'kill', i, why, air: 1 }) }
}
function resetRound(S) {
  const [a, b] = S.f; S.f = [fighter(92, 1, S.pa), fighter(228, -1, S.pb)]; S.f[0].prev = a.prev; S.f[1].prev = b.prev;
  S.phase = 'intro'; S.pt = 0; S.tm = 0; S.fz = 0; S.ch = 0; S.lose = -1; S.sq = 0;
}
/* what the review after a match is made of */
function note(S) {
  for (const e of S.ev) { if (e.k === 'deflect') count(S, 2 + e.i); else if (e.k === 'block') count(S, 4 + e.i); else if (e.k === 'kill' || e.k === 'draw') S.log = [...S.log, { i: e.k === 'draw' ? -1 : e.i, why: e.why, mv: e.mv | 0, air: e.air | 0 }] }
}
function step(S, i0, i1) { run(S, i0, i1); if (S.ev.length) note(S); return S }
function run(S, i0, i1) {
  S.ev = []; S.t++; S.pt++;
  const [a, b] = S.f;
  if (S.phase === 'over') return S;
  if (S.phase === 'intro') { a.prev = i0; b.prev = i1; if (S.pt >= (S.round === 1 ? S.in1 : NEXT)) { S.phase = 'fight'; S.pt = 0; S.ev.push({ k: 'start' }) } return S }
  if (S.phase === 'end') {
    if (S.skip && S.pt >= 84 && i0 & ~a.prev & A) S.pt = S.endT;      // 斬 moves on once the fall has been seen
    a.prev = i0; b.prev = i1; a.fr++; b.fr++;
    if (S.pt >= S.endT) { if (!S.endless && (Math.max(...S.w) >= S.need || S.dr > 1)) { S.phase = 'over'; S.pt = 0 } else { S.round++; resetRound(S) } }
    return S }
  /* 日没: the light goes, the ground closes in and nobody can guard any more; a second round without a cut ends the match */
  const late = S.timed && S.tm >= TIME; if (late) { i0 &= ~G; i1 &= ~G; S.sq = Math.max(S.sq, Math.min(100, (S.tm - TIME) / 5)) }
  if (S.fz > 0) {         // hit-stop: remember presses made during it
    S.fz--;
    for (const [f, inp] of [[a, i0], [b, i1]]) { const p = inp & ~f.prev; f.prev = inp; if (p & A) f.ba = 7; if (p & D) f.bd = 7 }
    return S }
  act(S, a, b, i0); act(S, b, a, i1);
  if (a.st === 'def' && !a.fr) count(S, 0); if (b.st === 'def' && !b.fr) count(S, 1);
  // bodies: nobody passes through anybody, nobody leaves the ground
  const clamp = f => { f.x = Math.max(LEFT + S.sq, Math.min(RIGHT - S.sq, f.x)) };
  clamp(a); clamp(b);
  let gap = b.x - a.x;
  for (const [f, o] of [[a, b], [b, a]])
    if (f.mv > 0 && free(f.st) | f.st === 'dash' && o.st === 'guard' && gap <= BODY + 2) { go(f, 'bash'); go(o, 'brk'); S.fz = 5; S.ev.push({ k: 'bash', i: f === a ? 0 : 1 }) }
  if (gap < BODY) { const p = (BODY - gap) / 2; a.x -= p; b.x += p; clamp(a); clamp(b); gap = b.x - a.x; if (gap < BODY) { if (a.x <= LEFT + S.sq) b.x = a.x + BODY; else a.x = b.x - BODY } }
  // both swords land on the same frame -> 相打ち (clash); decided inside strike()
  const both = a.st === 'act' && b.st === 'act' && !a.hit && !b.hit;
  strike(S, 0); if (!both || S.f[1].st === 'act') if (S.phase === 'fight') strike(S, 1);
  if (S.phase === 'fight') fly(S, 0); if (S.phase === 'fight') fly(S, 1);
  if (S.phase === 'fight' && S.timed && ++S.tm === TIME) S.ev.push({ k: 'dusk' });
  if (S.phase === 'fight' && S.timed && S.tm >= TIME + DUSK) { S.dr++; S.phase = 'end'; S.pt = 0; S.lose = -1; S.ev.push({ k: 'draw' }) }
  return S;
}
return { L, R, A, G, D, BASE, NEXT, DUSK, KSPD, KWAIT, INTRO, END, TIME, create, clone, step };
})();

/* ---------- weapons other than swords: shared by the player's list and the opponents. W is added to the wind-up ---------- */
const ARM = {
  yari:   { W: 2, reach: 66, near: 33, lunge: 1, rec: 29, way: 1 },                      // 槍: a level thrust, nothing up close
  nito:   { W: -1, twin: 1, reach: 41, rec: 31 },                                        // 二刀流: two cuts, the second comes even after a deflect
  kusari: { W: 15, pull: 1, reach: 62, grow: 6, act: 8, lunge: 0, rec: 58, sk: 58, way: 3 },   // 鎖鎌: thrown, drags a guarding opponent in
  nagi:   { W: 9, sweep: 1, reach: 54, act: 6, rec: 36, way: 2 },                        // 薙刀: a wide sweep that catches a step back
  kunai:  { W: -3, thr: 1, reach: 36, rec: 26 },                                         // クナイ: thrown from afar, a quick cut up close
  jitte:  { hook: 1, reach: 42, rec: 24 },                                               // 十手: a guard that catches the blade
  sai:    { dw: 14, rip: .45, reach: 40, way: 1 },                                       // サイ: long deflect, very fast answer
  gunbai: { gs: 4, dv: 4.2, reach: 42, rec: 27 },                                        // 鉄軍配: a blocked blow hardly slows it, and it charges
  fan:    { W: -1, dw: 12, wf: 1.6, wb: 1.6, dv: 3.8, reach: 39, rec: 26 },              // 舞扇: light feet
  kasa:   { leap: 1, reach: 43, rec: 30 },                                               // 仕込み傘: jumps in from afar
  jabara: { W: 8, reach: 62, grow: 4, act: 7, lunge: 0, rec: 40, sk: 52, way: 4 },               // 蛇腹剣: the blade comes apart and flies out like a whip
  kyuri:  { reach: 43, rec: 17, sk: 58 },                                                // 河童のキュウリ: light, so a miss costs little; a deflect sends it flying
  ikari:  { W: 12, heavy: 1, reach: 56, rec: 40 },                                       // 大錨: breaks a guard from far away, slowest of all
};
const arm = (k, o = {}) => { const { W, rec, ...p } = ARM[k]; return { ...p, ...o } };
/* ---------- enemies ---------- */
const FOES = [
  { id: 'nobushi', name: '野武士', kana: 'のぶし',        P: {},                                             ai: {} },
  { id: 'kappa',   name: '河童',   kana: 'かっぱ',        P: { reach: 41, wf: 1.7, wb: 1.6, dv: 3.8 },       ai: { hop: .5, bash: .55, pf: .1 } },
  { id: 'gasha',   name: '骸骨武者', kana: 'がいこつむしゃ', P: { reach: 56, wf: 1, wb: .8 },                   ai: { delay: 24, pg: .12 } },
  { id: 'tengu',   name: '天狗',   kana: 'てんぐ',        P: { leap: 1, wf: 1.5, wb: 1.7, reach: 46 },       ai: { leap: .5, hop: .2 } },
  { id: 'kitsune', name: '妖狐',   kana: 'ようこ',        P: { wf: 1.4, wb: 1.3, dv: 4.4, df: 9 },           ai: { pf: .35, jumpy: -.2 } },
  { id: 'oni',     name: '鬼',     kana: 'おに',          P: { heavy: 1, reach: 58, wf: 1.05, lunge: 3.6 },  ai: { combo: 1, pg: -.1, ag: .1 } },
  { id: 'ashigaru', name: '足軽', kana: 'あしがる', dW: 3, dR: 5, P: arm('yari', { reach: 68, wf: .95, wb: 1.25 }), ai: { ag: .1, pg: -.05 } },
  { id: 'tsuji',   name: '辻斬り', kana: 'つじぎり', dW: -5, dR: 10, P: { reach: 49, wf: 1.1, dv: 3.8 },            ai: { ag: -.12, hop: .3, pf: .05 } },
  { id: 'neko',    name: '猫又',   kana: 'ねこまた', dW: -2, P: { reach: 38, wf: 1.9, wb: 1.9, leap: 1, dv: 4 },    ai: { leap: .35, hop: .6, pg: -.1 } },
  { id: 'yuki',    name: '雪女',   kana: 'ゆきおんな', P: { reach: 51, wf: 1.1, wb: 2 },                            ai: { hop: .5, pf: .2, delay: 16 } },
  { id: 'nyudo',   name: '一つ目入道', kana: 'ひとつめにゅうどう', dW: 6, dR: 2, P: { reach: 57, wf: .9, sk: 32 }, ai: { ag: .1, delay: 10 } },
  { id: 'musha',   name: '鎧武者', kana: 'よろいむしゃ', dR: 6, P: arm('nito', { reach: 47, gs: 6, wf: 1.05, dw: 11 }), ai: { pg: .22, bash: .3, ag: .05 } },
  { id: 'sohei',   name: '僧兵',   kana: 'そうへい', dW: 5, dR: 6, P: arm('nagi', { reach: 59, wf: 1 }),              ai: { ag: .08 } },
  { id: 'shinobi', name: '忍',   kana: 'しのび', dW: -3, P: arm('kunai', { wf: 1.7, wb: 1.8, dv: 4 }),            ai: { hop: .7, pg: -.08 } },
  { id: 'okappiki', name: '岡っ引き', kana: 'おかっぴき', P: arm('jitte', { wf: 1.35 }),                             ai: { pg: .12, bash: .4 } },
  { id: 'ryukyu',  name: '琉球の武人', kana: 'りゅうきゅうのぶじん', P: arm('sai', { wf: 1.45, dv: 3.6 }),            ai: { pd: .12, ag: -.05 } },
  { id: 'kusari',  name: '鎖鎌の野伏', kana: 'くさりがまののぶせり', dW: 9, dR: 20, P: arm('kusari', { wf: 1.05 }),    ai: { ag: .05, hop: .3 } },
  { id: 'kage',    name: '影',     kana: 'かげ', P: { wf: 1.4, wb: 1.2, dv: 3.6, dw: 13, sk: 40 }, dR: -6,                                ai: { pf: .1, hop: .2, pd: .2, pg: .08, ag: -.2 } },
  { id: 'rokuro',  name: 'ろくろ首', kana: 'ろくろくび', dW: 4, dR: 9, P: { reach: 66, grow: 5, act: 7, lunge: 1, way: 1, wf: .95, wb: 1.3 }, ai: { ag: .05, pg: -.06, hop: .2 } },
  { id: 'karakasa', name: '唐傘',  kana: 'からかさ', dR: 3, P: { leap: 1, reach: 44, wf: 1.6, wb: 1.9, dv: 4 },      ai: { leap: .3, hop: .6, pf: .15, pg: -.1 } },
  { id: 'tsuchi',  name: '土蜘蛛', kana: 'つちぐも', dW: 1, P: arm('nito', { reach: 46, wf: 1.5, dv: 3.8 }),          ai: { pf: .15, ag: .06 } },
  { id: 'rikishi', name: '力士',   kana: 'りきし', dR: 4, P: { reach: 42, wf: 1.15, dv: 4.2, gs: 5, sk: 40 },         ai: { bash: .9, pg: .1, ag: .04 } },
  { id: 'umibozu', name: '海坊主', kana: 'うみぼうず', dW: 7, dR: 6, P: { heavy: 1, reach: 60, wf: .8, wb: .7, sk: 40 }, ai: { delay: 12, pg: -.08, ag: .1 } },
  { id: 'maihime', name: '舞姫',   kana: 'まいひめ', P: arm('sai', { reach: 42, wf: 1.5, wb: 1.7, dv: 4, way: 0 }),    ai: { pd: .12, hop: .5, pf: .12, ag: -.04 } },
  /* the chiefs of the ten volumes (影, number 90, stands above). base: whose family they belong to; rage: what changes once a round has been taken from them */
  { id: 'gantetsu', boss: 1, base: 5, kin: '岩の化身', name: '岩鉄', P: { heavy: 1, reach: 58, wf: 1, lunge: 3.6 }, dW: 3, ai: { combo: 1, pg: -.1, ag: .08 }, rage: { look: 'gantetsu2', P: { sm: 8, wf: 1.25 }, ai: { ag: .06 }, say: 'ここは　通さぬ' } },
  { id: 'gensai',  boss: 1, base: 11, kin: '月憑き', name: '玄斎', dR: 6, P: arm('nito', { reach: 47, gs: 6, wf: 1.05, dw: 11 }), ai: { pg: .2, bash: .3, ag: .05 }, rage: { look: 'gensai2', P: { leap: 1, wf: 1.25 }, ai: { leap: .5, ag: .04 }, say: '月が　落ちる' } },
  { id: 'hakuzo',  boss: 1, base: 2, kin: 'がしゃどくろ', name: '白蔵', dW: 4, dR: 8, P: arm('jabara', { reach: 62, wf: 1, wb: .9 }), ai: { delay: 14, pg: .06, ag: -.08 }, rage: { look: 'hakuzo2', P: { pull: 1, wf: 1.2 }, ai: { ag: .06 }, say: 'いくさは　続く' } },
  { id: 'sayo',    boss: 1, base: 4, name: '小夜', P: { thr: 1, wf: 1.4, wb: 1.5, dv: 4.4, df: 9 }, ai: { pf: .3, jumpy: -.2, hop: .3 }, rage: { look: 'sayo2', P: { dv: 5, wb: 1.8 }, ai: { hop: .3, pf: .08 }, say: 'どれが　まこと？' } },
  { id: 'osumi',   boss: 1, base: 9, name: 'お澄', P: { reach: 49, dw: 14, rip: .5, wf: .95, wb: 1.3 }, ai: { ag: -.3, pd: .1, pg: .06 }, rage: { look: 'osumi2', P: { dW: -2 }, ai: { ag: .3, pd: -.08 }, say: 'もう　よいのです' } },
  { id: 'shura',   boss: 1, base: 5, kin: '阿修羅', name: '朱羅', dW: 3, P: { heavy: 1, reach: 56, wf: 1.15, lunge: 3.6 }, ai: { combo: 1, pg: -.12, ag: .1 }, rage: { look: 'shura2', P: { dW: -2, wf: 1.4 }, ai: { ag: .14 }, say: '血が　たぎる' } },
  { id: 'enkai',   boss: 1, base: 12, kin: '大入道', name: '円海', dW: 5, dR: 6, P: arm('nagi', { reach: 60, wf: 1 }), ai: { ag: .08 }, rage: { look: 'enkai2', P: { heavy: 1, reach: 58 }, ai: { ag: .04 }, say: '経は　終いだ' } },
  { id: 'soju',    boss: 1, base: 11, kin: '面霊気', name: '宗十', dR: 6, P: arm('nito', { reach: 47, gs: 6, wf: 1.2, dw: 11 }), ai: { pg: .12, pf: .1, ag: .05 }, rage: { look: 'soju2', P: { ...arm('kusari', { reach: 60 }), twin: 0, dW: 9, dR: 12 }, ai: { hop: .3 }, say: '面の下は　空だ' } },
  { id: 'kurogane', boss: 1, base: 5, kin: '首なし鎧', name: '黒鋼', dW: 3, P: { heavy: 1, reach: 60, wf: 1.1, lunge: 3.6, gs: 8 }, ai: { combo: 1, pg: -.08, ag: -.08 }, rage: { look: 'kurogane2', P: { leap: 1, wf: 1.3, dW: -1 }, ai: { leap: .4, ag: .08 }, say: '夜ごと　喰らう' } },
  /* added after the chiefs, so that every number already saved stays right */
  { id: 'ittan',   name: '一反木綿', kana: 'いったんもめん', dW: 2, dR: 2, P: { leap: 1, reach: 50, wf: 1.45, wb: 1.8, dv: 3.6 }, ai: { leap: .3, hop: .5, delay: 18, pg: -.06 } },
  /* 34 to 37: the new faces of volumes five to eight. 地蔵 stands firm but is slow to get up (bk), 蝦蟇 drags a guard in, the doll breaks the beat, the mirror gives back what it gets */
  { id: 'jizo',    name: '笠地蔵', kana: 'かさじぞう', dW: 5, dR: 4, P: { reach: 53, wf: .8, wb: .5, dv: 2.6, gs: 5, bk: 72 }, ai: { pg: .2, ag: -.06, hop: -.1, pd: -.06 } },
  { id: 'gama',    name: '大蝦蟇', kana: 'おおがま', dW: 6, dR: 11, P: { pull: 1, reach: 60, grow: 5, act: 7, lunge: 0, sk: 54, way: 1, wf: .85, wb: .9, dv: 4.6, hv: 4.6 }, ai: { ag: .06, hop: .4, pg: -.08 } },
  { id: 'karakuri', name: 'からくり人形', kana: 'からくりにんぎょう', dW: -1, dR: 4, P: { reach: 48, wf: 1.2, wb: 1.2 }, ai: { delay: 40, pf: .12, ag: .06, pd: .05, pg: .05 } },
  { id: 'ungai',   name: '雲外鏡', kana: 'うんがいきょう', dR: 3, P: { reach: 47, wf: 1.3, wb: 1.5, dw: 13, rip: .5 }, ai: { pd: .2, pf: .08, ag: -.16, hop: .15 } },
  /* 38 to 40: the people of 六文屋, met only over a price. They are in no volume, no book and no lottery (shop: how many tenths a win takes off) */
  { id: 'ofumi',   name: 'お文',   kana: 'おふみ', shop: 3, lv: .9, odds: 15, dW: -1, dR: 2, P: { twin: 1, reach: 53, wf: 1.5, wb: 1.6, dv: 4.2, dw: 12, sk: 40 }, ai: { pd: .14, pf: .12, ag: .04, hop: .3, bash: .5 }, rage: { P: { leap: 1, wf: 1.7, dW: -1 }, ai: { pd: .16, pf: .16, ag: .1, hop: .3, leap: .4, bash: .5 }, say: 'もう　怒ったで！' } },
  { id: 'tsukumo', name: '九十九', kana: 'つくも', shop: 2, lv: .78, odds: 30, dR: 2, P: { reach: 50, wf: 1.3, wb: 1.6, dv: 3.8, dw: 12, rip: .5 }, ai: { pf: .35, pd: .1, ag: -.04, jumpy: -.2, hop: .2 } },
  { id: 'senryo',  name: '千両',   kana: 'せんりょう', shop: 1, lv: .45, odds: 55, dW: 2, dR: 5, P: { reach: 45, lunge: 4, wf: 1.1, wb: .9, dv: 4.4, gs: 5, bk: 66, way: 1 }, ai: { pg: .3, bash: .7, ag: -.04, pd: -.1 } },
];
const STAFF = [38, 39, 40];
Object.assign(FOES[17], { rage: { look: 'kage2', P: { wf: 1.6, dv: 4.2, rip: .5 }, ai: { ag: .1, pf: .1 }, say: '影が　はがれる' } });
/* family: 鬼 and 鎧武者 share rules with the chiefs that descend from them */
const family = t => FOES[t].base === undefined ? t : FOES[t].base;
const RANK = ['はぐれ', '手練の', '荒ぶる', '闇夜の', '首狩り', '血染めの', '狂える', '名高き', '冥府の', '百鬼の'];
/* who stands at battle n (1..100): nine foes and a chief to a volume. Every volume brings at least one face nobody has met */
const BOSS = [24, 25, 26, 27, 28, 29, 30, 31, 17, 32];
const LINE = [
  [0, 1, 6, 3, 0, 4, 1, 6, 3], [4, 19, 0, 1, 14, 6, 3, 22, 4], [19, 2, 14, 22, 15, 0, 1, 16, 6], [2, 13, 15, 16, 20, 19, 14, 22, 3], [13, 12, 34, 4, 9, 20, 34, 15, 16],
  [12, 21, 9, 35, 5, 20, 14, 35, 22], [21, 18, 36, 1, 7, 12, 5, 36, 2], [18, 8, 37, 15, 23, 16, 37, 3, 5], [8, 10, 23, 13, 33, 20, 18, 34, 7], [35, 11, 12, 9, 33, 37, 14, 23, 21]];
/* each volume starts a little easier than the last one ended, and climbs to its chief */
function foeAt(n) {
  const k = (n - 1) % 10, v = Math.floor((n - 1) / 10), type = k === 9 ? BOSS[v] : LINE[v][k];
  return { type, rank: Math.min(9, v), lv: Math.min(1, v * .095 + k * .0155 + (k === 9 && family(type) !== 5 && family(type) !== 11 ? .1 : 0)) };
}
/* the temper of a volume, added to what each foe does anyway: straight / late / firm / jumping in / waiting / pressing / 寸止め / never still / patient / everything */
const TEMPER = [{ pf: -.1 }, { delay: 14 }, { pg: .08, pd: .06 }, { hop: .2, pf: .08, ag: .04 }, { ag: -.1, pd: .08 }, { ag: .14, pg: -.05 }, { pf: .16 }, { hop: .35, ag: .06 }, { ag: -.12, pd: .1 }, { pf: .06, pd: .04 }];
const moodAt = n => n % 10 ? TEMPER[Math.floor((n - 1) / 10)] : null;
const mix = (a, b, t) => a + (b - a) * t;
/* The later volumes are not faster: the blade always flashes about a third of a second before it lands (gl), so that seeing it and answering stays
   possible to the very end. What grows is how they fight (makeAI). fair() keeps that promise for quick second cuts and for a chief in earnest */
const FLASH = 22;
const fair = p => { const W = Math.max(p.thr ? 27 : 29, p.W); return { ...p, W, gl: FLASH, rip: Math.max(p.rip || .62, 24 / W) } };
function foeParams(type, lv) { const F = FOES[type]; return fair({ ...F.P, W: Math.round(mix(42, 34, Math.pow(lv, .8))) + (F.id === 'oni' ? 3 : F.dW || 0), rec: Math.round(mix(34, 25, lv)) + (F.dR || 0) }) }

const free0 = st => st === 'idle' || st === 'guard';
/* past: what the opponents before this one have learnt about the player (see recall), or null */
function makeAI(type, lv, rnd = Math.random, mood = null, past = null) {
  if (family(type) === 5) lv *= .82;
  const s = { ...FOES[type].ai }, { L, R, A, G, D } = SIM;
  if (mood) for (const k in mood) s[k] = (s[k] || 0) + mood[k];
  const LURE = .28, c = { r: mix(21, 10, lv), pd: mix(.2, .66, lv) + (s.pd || 0), pg: mix(.16, .12, lv) + (s.pg || 0), pb: .14, jumpy: Math.max(.06, mix(.6, .14, lv) + (s.jumpy || 0)),
    pc: mix(.25, .78, lv), ag: mix(.2, .62, lv) + (s.ag || 0), pf: mix(0, .22, lv) + (s.pf || 0) * mix(.35, 1, lv), pun: mix(.35, .95, lv), err: mix(7, 1.6, lv) };
  const chief = !!FOES[type].rage; let hab = 0, mono = 0, mono1 = -1, run = 0, wSid = -1, q = [], seen = -1, at = -1, atSid = -1, kSeen = -1, kAct = 0, guard = 0, back = 0, aSid = -1, pr = 0, idleT = 0, wt = 0, still = 0, mSid = -1;
  /* 突進: someone who dashes in and cuts without looking. From the middle volumes on a dash is met standing still, sword ready; more so each time it is repeated.
     A foe who is set for the cut swings at nothing when it is stopped short (寸止め), but seldom twice */
  let dSid = -1, since = 99, brace = 0, rush = 0, set = 0, fooled = 0, flee = 0, hSid = -1; const wary = Math.max(0, Math.min(.85, (lv - .12) * 1.5)), P = past || { e: 0, d: 0, g: 0, r: 0, h: 0, w: 0 }, heed = () => Math.max(wary, .85 * P.r) * Math.min(1, .6 + Math.max(rush, 2 * P.r) * .2), walks = () => Math.max(hab, 3 * P.w); let bait = -1;
  const tap = b => q.push([b, 2], [0, 2]);
  const quick = (b, n = 2) => q.push([b, 2], [0, 2], [b, n]);
  /* wt: how often this opponent has knocked my sword away; still: how long they have just been standing there.
     Someone who only waits for the flash gets more 寸止め, held until they have already answered the flash */
  const lure = () => Math.min(LURE + .3 * P.d, wt * .14 + (still > 80 ? .1 : 0) + .5 * P.d) * Math.min(1, .25 + lv * 3);
  let sly = 0, trap = 0;
  const slash = (f, feint) => {
    sly = !feint && !f.P.pull && rnd() < lure() ? 5 + Math.floor(rnd() * 3 * (1 - .7 * P.d)) : 0;
    if (s.delay) f.ext = Math.floor(rnd() * rnd() * s.delay * mix(.5, 1, lv));
    if (s.combo) f.cb = !feint && !sly && rnd() < mix(.15, .75, lv) ? (lv > .6 && rnd() < .5 ? 2 : 1) : 0;
    q = []; tap(A);
    if (feint) { q.push([0, Math.max(3, Math.floor((f.P.W + f.ext - f.P.gl - 5) * mix(.5, 1, rnd())))], [G, 3]);      // 寸止め stops before the flash: whoever waits for the light is never fooled by it
      if (rnd() < .7) { q.push([0, 4]); tap(A) } }
  };
  /* against someone who hides behind 守: raise the sword, stop it when the guard is up, and run into them */
  const ram = f => { sly = 0; f.ext = 0; q = []; tap(A); q.push([0, Math.max(3, f.P.W - 14)], [G, 3], [0, f.P.ft - 2]); quick(F0(f), 14) }, F0 = f => f.dir > 0 ? R : L;
  return (S, i) => {
    const f = S.f[i], o = S.f[1 - i], d = Math.abs(f.x - o.x), F = f.dir > 0 ? R : L, B = f.dir > 0 ? L : R;
    if (S.phase !== 'fight') { q = []; at = atSid = kSeen = seen = wSid = aSid = mSid = mono1 = dSid = hSid = -1; brace = 0; since = 99;      // the counts start again with every round: forget them, or the same opening twice is not seen at all
      guard = back = 0; run = 0; idleT = 20 + rnd() * 40 * (1 - lv); return 0 }
    if (S.fz) return 0;
    if (past && f.st === 'feint' && f.sid !== bait && (o.st === 'def' || f.fr >= f.P.ft - 1)) { bait = f.sid; if (o.st !== 'def') { past.e *= .6; past.d *= .6 } }      // they did not bite: what was heard about them is no longer true
    if (f.st === 'stag' && f.sid !== mSid) { mSid = f.sid; wt = Math.min(3, wt + 1) } if (o.st === 'idle' && o.mv <= 0) still++; else if (o.st === 'wind' || o.st === 'dash') { if (o.fr === 1 && f.st !== 'stag' && f.st !== 'def' && f.st !== 'rec') wt *= .6; still = 0 }
    if (sly && f.st === 'wind' && !f.tw && f.w - f.fr <= sly) { sly = 0; trap = 26; q = []; return G }
    if (trap > 0 && f.st !== 'feint' && f.st !== 'wind') { trap--; if (o.st === 'def' && f.st === 'idle' && d <= f.P.reach + f.P.lunge * 3) { trap = 0; aSid = o.sid; if (rnd() < mix(.7, 1, lv)) { slash(f, 0); sly = 0 } } }
    const me = f.P, late = o.P.grow ? Math.min(o.P.grow, d / o.P.reach * o.P.grow) : 0;
    // habits: does this opponent keep walking straight in and cutting?
    const out = o.P.reach - me.reach > 3;
    if (o.st === 'wind') { if (o.sid !== wSid) { wSid = o.sid; hab = run > 12 ? Math.min(5, hab + 1) : hab * .7 } run = 0 } else if (o.mv > 0) run++; else if (o.st === 'def' || o.st === 'guard' || o.st === 'hop') { run = 0; if (o.fr === 1) hab *= .8 }
    // or do they only ever cut, never deflecting, guarding or stopping short? Each cut in a row is read a little better
    if (o.st === 'def' || o.st === 'guard' || o.st === 'feint') mono = 0; else if (o.st === 'wind' && o.sid !== mono1) { mono1 = o.sid; if (o.w >= o.P.W - 2) mono++ }
    const read = Math.min(chief ? 1 : .45, Math.max(0, mono - (chief ? 1 : 2)) * (chief ? .5 : .09)) * Math.min(1, .15 + lv * 1.6);
    if (o.st === 'dash') { since = 0; if (o.sid !== dSid) { dSid = o.sid; if (d < 150 && f.st === 'idle' && rnd() < heed()) { brace = 36; q = [] } } } else since++;
    if (o.st === 'def' || o.st === 'guard' || o.st === 'feint') { if (o.fr === 1) rush *= .5 }
    const charged = since < 26;
    // or do they step back from every raised sword and cut the miss? Stop the sword short and let them come
    if (o.st === 'hop' && o.sid !== hSid) { hSid = o.sid; if (f.st === 'wind' && !f.tw) { flee = Math.min(4, Math.max(flee, P.h) + 1); if (f.fr < f.w - 5 && rnd() < Math.max(chief ? Math.min(.9, .3 + lv) : wary, .85 * P.h) * Math.min(1, flee * .5)) { q = [[0, f.P.ft + 1]]; quick(F, d < me.reach + 24 ? 4 : 10); q.push([0, 3]); tap(A); sly = 0; brace = 0; return G } } } else if ((o.st === 'def' || o.st === 'guard') && o.fr === 1) flee *= .6;
    // a クナイ on its way
    if (o.kv && o.kn !== kSeen) { kSeen = o.kn; const x = rnd(); kAct = x < c.pd ? D : x < mix(.82, .97, lv) ? G : 0; if (kAct) q = [] }
    if (o.kv && kAct && free0(f.st)) { const eta = (Math.abs(f.x - o.kx) - 10) / SIM.KSPD; if (kAct === G ? eta < 10 : eta < 6) { if (kAct === G) guard = 14; const b = kAct; kAct = 0; q = []; return b } }
    if (o.kv && kAct && f.st === 'idle' && at < 0 && !guard) return 0;      // stand and watch it come
    // the other side raised the sword: notice it after a reaction delay, answer once
    if (o.st === 'wind' && o.sid !== seen && o.fr >= Math.min(c.r, o.w - 7)) {
      seen = o.sid; brace = brace ? Math.max(0, o.w - o.fr) + 4 : 0; const wise = charged ? heed() : 0; set = wise > 0; if (charged) rush = Math.min(3, rush + 1);
      if (!o.tw && (d <= o.P.reach + o.P.lunge * 4 + 10 || o.lp)) {
        const n = (rnd() + rnd() - 1) * c.err * (1 - read), on = o.w - 1 - mix(rnd() * 7, 3 + rnd() * 3, wise) + n * (1 - wise * .5) + late;
        if (f.st === 'stag' || f.st === 'bind') { if (rnd() < Math.min(.95, c.pc + wt * .08 + read * .5) * Math.pow(.93, S.ch)) { at = on; atSid = o.sid } }
        // both swords are up and the other one falls first: hold back and meet it instead
        else if (f.st === 'wind' && f.fr < f.w - 5 && o.w - o.fr <= f.w - f.fr) { if (rnd() < lv * .5 + read + wise * .45) { q = []; at = Math.max(on, o.fr + 6); atSid = o.sid; return G } }
        else {
          const x = rnd() - Math.min(.35, walks() * .1 + (out ? .1 : 0)) * lv - read - wise * .3;      // the same walk-in over and over is read more and more
          if (x < c.pd) { at = rnd() < c.jumpy * (1 - read * 1.8) * (1 - wise * .5) ? o.fr + 1 : on; atSid = o.sid; q = [] }
          else if (x < c.pd + c.pg + (me.hook ? .16 : 0)) { guard = o.w - o.fr + 12; q = [] }
          else if (x < c.pd + c.pg + c.pb) { back = 24; q = [] }
          else if (rnd() < .35 * (1 - wise)) slash(f, 0);
        }
      }
    }
    if (at >= 0) { if (o.sid !== atSid) { at = -1; if (set && o.st === 'feint' && rnd() < .4 * Math.pow(.3, fooled)) { fooled++; return D } } else if (o.fr >= at) { at = -1; return D } }
    if (S.tm >= SIM.TIME) guard = 0;
    if (guard > 0) { guard--; return G }
    if (back > 0) { back--; return back > 21 || back < 20 ? B : 0 }
    if (brace > 0) { brace--; if (f.st === 'idle' && (free0(o.st) || o.st === 'dash' || o.st === 'wind')) return 0 }
    if (f.P.near && f.st === 'idle' && d < f.P.near + 5 && !q.length && rnd() < .2) { q.push([B, 12]) }
    // openings: after a deflect, a missed deflect, a missed swing, a broken guard
    const open = o.st === 'stag' || o.st === 'brk' || o.st === 'bind' || o.st === 'rec' && o.fr < 12 || o.st === 'def' && o.fr > o.win + c.r * .5;
    if (open && o.sid !== aSid && f.st === 'idle') {
      aSid = o.sid; pr = o.st === 'rec' ? c.pun * .6 : c.pun;
      if (d <= f.P.reach + f.P.lunge * 3 && rnd() < pr) slash(f, o.st === 'stag' && rnd() < c.pf * .5);
      else if (d < f.P.reach + 34 && rnd() < pr) { q = []; quick(F); q.push([0, 4]); tap(A) }
    }
    // somebody walking straight in: cut so that the blade lands as they arrive
    if (!out && walks() >= 1 && f.st === 'idle' && o.mv > 0 && (o.st === 'idle' || o.st === 'dash') && d > me.reach * .8 && d < me.reach + me.lunge * 3 + o.P.wf * me.W * .75 && rnd() < .06 * walks() * lv) { slash(f, 0); return 0 }
    if (q.length) { const e = q[0]; if (--e[1] <= 0) q.shift(); return e[0] }
    if (!(f.st === 'idle')) return 0;
    if (idleT > 0) { idleT--; return 0 }
    const range = f.P.reach + f.P.lunge * 3, x = rnd();
    if (o.st === 'guard' && me.pull && d < me.reach && x < .5) { slash(f, 0); return 0 }
    if (o.st === 'guard' && d < 62 && x < .1 + (s.bash || .3) + lure() * .6 + .4 * P.g) { q.push([0, 2]); quick(F, d < 40 ? 6 : 14); return 0 }
    if (d > range + 6) {
      if (me.thr && !f.kc && d > 66 && x < .35) { slash(f, rnd() < c.pf * .4); return 0 }
      if (s.leap && d > 66 && d < 128 && x < s.leap * c.ag * .5) { slash(f, 0); return 0 }
      if (out && rnd() < .5 * lv) q.push([0, 10]); else if (x < .4) quick(F, 4 + Math.floor(rnd() * 10)); else if (x < .75) q.push([F, 8 + Math.floor(rnd() * 14)]); else if (x < .85) q.push([B, 10]);
      else q.push([0, Math.floor(mix(34, 10, lv) * rnd()) + 4]);
    } else if (x < c.ag * (out ? 1 - .7 * lv : 1)) if (P.g && d < 60 && rnd() < .65 * P.g) ram(f); else slash(f, rnd() < c.pf + .35 * P.e);
    else if (x < c.ag + .12 + (s.hop || 0) * .4) { if (rnd() < .5) quick(B, 6); else q.push([B, 14 + Math.floor(rnd() * 14)]); q.push([0, 6]) }
    else if (x < c.ag + .2 + (s.hop || 0) * .4) q.push([G, 14 + Math.floor(rnd() * 20)]);
    else q.push([0, Math.floor(mix(40, 12, lv) * rnd()) + 5]);
    return 0;
  };
}
/* ---------- what the opponents remember of the player from one duel to the next ----------
   e: 弾 before the flash   d: 弾 on the flash   g: 守   h: a step back   (each: share of the cuts that were answered)
   r: a cut straight out of a dash   w: a cut after walking in   (share of the player's own cuts)
   Only what was done in earlier duels is used, never the buttons of this moment. */
const HABIT = ['e', 'd', 'g', 'h', 'r', 'w'];
function watcher() {
  const n = { e: 0, d: 0, g: 0, h: 0, r: 0, w: 0, cut: 0 }; let ws = -1, os = -1, open = 0, since = 99, run = 0;
  const see = S => {
    if (S.phase !== 'fight') { ws = os = -1; open = 0; since = 99; run = 0; return } if (S.fz) return; const o = S.f[0], f = S.f[1];
    if (f.st === 'wind' && f.sid !== ws) { ws = f.sid; open = f.tw || Math.abs(f.x - o.x) > f.P.reach + f.P.lunge * 4 + 30 ? 0 : 1 }
    if (open) { const left = f.st === 'wind' ? f.w - f.fr : 0, k = o.st === 'def' ? left > f.P.gl - 5 ? 'e' : 'd' : o.st === 'hop' ? 'h' : o.st === 'guard' && left < 6 || o.st === 'gstun' ? 'g' : ''; if (k) { n[k]++; open = 0 } else if (f.st !== 'wind' && f.st !== 'act') open = 0 }
    since = o.st === 'dash' ? 0 : since + 1;
    if (o.st === 'wind') { if (o.sid !== os) { os = o.sid; if (o.w >= o.P.W - 2 && (free0(f.st) || f.st === 'wind')) { n.cut++; if (since < 26) n.r++; else if (run > 12) n.w++ } } run = 0 } else if (o.mv > 0) run++; else if (o.st !== 'idle') run = 0;
  };
  see.n = n; return see;
}
/* m: { e..w: 0..1, t: how sure they are }. A win makes the next ones surer, a loss makes them doubt */
const blank = () => ({ e: 0, d: 0, g: 0, h: 0, r: 0, w: 0, t: .5 });
function learn(m, n, won) { const q = { ...m }; for (const k of HABIT) { const all = k === 'r' || k === 'w' ? n.cut : n.e + n.d + n.g + n.h, a = Math.min(.5, all * .08); if (all) q[k] = m[k] * (1 - a) + n[k] / all * a } q.t = Math.max(.35, Math.min(1, m.t + (won ? .15 : -.15))); return q }
/* nothing in the first volume, a little in the second, all of it in the tenth */
function recall(m, n) { const v = Math.floor((n - 1) / 10); if (v < 1) return null; const k = Math.min(1, .2 + .8 * (v - 1) / 8 + (n % 10 ? 0 : .15)) * m.t, p = {}; for (const h of HABIT) p[h] = k * Math.max(0, Math.min(1, (m[h] - (h === 'e' ? .1 : .3)) / (h === 'e' ? .4 : .5))); return p }
if (typeof module !== 'undefined') module.exports = { STAFF, ARM, SIM, FOES, BOSS, family, RANK, foeAt, foeParams, fair, moodAt, makeAI, HABIT, watcher, blank, learn, recall };
