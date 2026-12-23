'use strict';
/* Chip sound: pulse, triangle and noise channels only, all made in code. */
const SND = (() => {
  let ac, mus, sfx, duck, quiet = false, pulse, nbuf, timer, song = null, pos = 0, next = 0, on = { m: true, s: true };
  /* Phones only allow sound at the end of a touch (or a click or key), and a context can also get stuck after a call,
     a lock screen or a change of headphones. So every such moment comes through here: build, wake, or rebuild. */
  let tries = 0, stuck = 0, seenT = -1;
  function init() {
    if (ac && ac.state === 'running' && stuck < 25) { tries = 0; return }
    if (ac && stuck < 25 && tries++ < 3) { ac.resume().catch(() => {}); return }
    build();
  }
  function build() {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    if (ac) { clearInterval(timer); try { ac.close().catch(() => {}) } catch (e) {} } tries = stuck = 0; seenT = -1; next = 0;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback' } catch (e) {}     // iPhone: do not follow the silent switch
    try { ac = new AC() } catch (e) { ac = null; return }
    { const b = ac.createBufferSource(); b.buffer = ac.createBuffer(1, 1, 22050); b.connect(ac.destination); b.start(0) } ac.resume().catch(() => {});
    mus = ac.createGain(); sfx = ac.createGain(); mus.gain.value = on.m ? .75 : 0; sfx.gain.value = on.s ? .9 : 0; duck = ac.createGain(); duck.gain.value = quiet ? 0 : 1; mus.connect(duck); duck.connect(ac.destination); sfx.connect(ac.destination);
    const n = 24, re = new Float32Array(n), im = new Float32Array(n); for (let i = 1; i < n; i++) { re[i] = Math.sin(Math.PI * i * .5) / (i * Math.PI) * 2; im[i] = (1 - Math.cos(Math.PI * i * .5)) / (i * Math.PI) * 2 } pulse = ac.createPeriodicWave(re, im);
    nbuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nbuf.getChannelData(0); let v = 0; for (let i = 0; i < d.length; i++) { if (i % 3 === 0) v = Math.random() * 2 - 1; d[i] = v }
    timer = setInterval(pump, 40);
  }
  function tone(out, t, f, dur, vol, type, to) {
    const o = ac.createOscillator(), g = ac.createGain(); if (type === 'pulse') o.setPeriodicWave(pulse); else o.type = type;
    o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.setValueAtTime(vol * .7, t + dur * .3); g.gain.linearRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .02);
  }
  function noise(out, t, dur, vol, f, to, q = .8) {
    const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nbuf; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * .5, dur + .02);
  }
  /* a phone's speaker drops everything low: a short knock higher up carries the weight there */
  const knock = (t, v = .2) => tone(sfx, t, 600, .07, v, 'square', 200);
  /* the music steps aside for a cut and picks up the same phrase at the next drum */
  function level(v, d) { const p = duck.gain, t = ac.currentTime; p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(v, t + d) }
  const FX = {
    move: t => tone(sfx, t, 660, .05, .12, 'square'), ok: t => { tone(sfx, t, 660, .06, .14, 'square'); tone(sfx, t + .06, 990, .12, .14, 'square') }, no: t => tone(sfx, t, 220, .14, .14, 'square', 150),
    step: t => noise(sfx, t, .06, .22, 500, 200), swing: t => noise(sfx, t, .16, .5, 1200, 5200, 1.4), raise: t => tone(sfx, t, 240, .07, .06, 'square', 420), raiseFoe: t => tone(sfx, t, 520, .09, .13, 'square', 880),
    feint: t => tone(sfx, t, 520, .07, .1, 'square', 300), miss: t => noise(sfx, t, .12, .25, 2600, 900, 2),
    deflect: (t, n) => { const f = 1500 * Math.pow(1.09, Math.min(n || 1, 8)); tone(sfx, t, f, .42, .2, 'square', f * .985); tone(sfx, t, f * 1.503, .3, .14, 'pulse'); tone(sfx, t, f * 2.76, .12, .1, 'square'); noise(sfx, t, .1, .7, 6000, 3000) },
    block: t => { noise(sfx, t, .12, .6, 900, 300); tone(sfx, t, 330, .1, .2, 'square', 180) }, smash: t => { noise(sfx, t, .3, .9, 700, 120); tone(sfx, t, 160, .3, .35, 'square', 50) },
    clash: t => { tone(sfx, t, 1100, .35, .18, 'square', 1060); tone(sfx, t, 1370, .3, .14, 'pulse'); noise(sfx, t, .2, .7, 4000, 1500) }, bash: t => { knock(t); noise(sfx, t, .16, .8, 420, 120); tone(sfx, t, 130, .16, .35, 'triangle', 60) },
    kill: t => { noise(sfx, t, .3, 1, 7000, 600, 1); tone(sfx, t, 1800, .1, .2, 'square', 200) }, blood: t => { noise(sfx, t, .8, .5, 2400, 500, .6); tone(sfx, t, 90, .5, .3, 'triangle', 40) }, fall: t => { knock(t); noise(sfx, t, .2, .7, 240, 80); tone(sfx, t, 80, .2, .4, 'triangle', 40) },
    stamp: t => { knock(t); noise(sfx, t, .1, .9, 300, 100); tone(sfx, t, 120, .14, .4, 'triangle', 50) }, taiko: t => { knock(t); tone(sfx, t, 150, .3, .6, 'triangle', 48); noise(sfx, t, .06, .4, 500, 200) },
    start: t => { tone(sfx, t, 98, .5, .5, 'triangle', 46); noise(sfx, t, .3, .5, 3000, 800); tone(sfx, t, 880, .4, .1, 'pulse', 870) },
    win: t => [[0, 0], [.12, 5], [.24, 7], [.36, 12], [.6, 8], [.72, 12]].forEach(([d, n]) => tone(sfx, t + d, 440 * 2 ** (n / 12), .22, .16, 'pulse')), lose: t => [[0, 8], [.2, 7], [.4, 5], [.6, 1], [.8, 0]].forEach(([d, n]) => tone(sfx, t + d, 220 * 2 ** (n / 12), .3, .18, 'pulse')),
    glint: t => { tone(sfx, t, 3140, .1, .12, 'square', 3100) }, glintR: t => { tone(sfx, t, 1560, .14, .12, 'square', 1480); tone(sfx, t, 1650, .14, .12, 'square', 1570) },      // rough and lower: this one cannot be guarded
    throw: t => { noise(sfx, t, .12, .5, 5200, 1800, 2); tone(sfx, t, 1500, .12, .1, 'square', 700) },
    chain: t => { for (let i = 0; i < 6; i++) { tone(sfx, t + i * .035, 2100 + (i % 3) * 420, .16, .04, 'square'); noise(sfx, t + i * .035, .03, .25, 6000, 4000) } },
    cut: t => { noise(sfx, t, .13, .9, 900, 7500, 1.6); noise(sfx, t + .09, .3, 1, 8000, 700, 1); tone(sfx, t + .1, 2350, .7, .13, 'square', 2290); tone(sfx, t + .1, 3530, .5, .08, 'pulse'); tone(sfx, t + .1, 110, .3, .4, 'triangle', 40) },
    coin: t => { tone(sfx, t, 988, .07, .16, 'square'); tone(sfx, t + .07, 1319, .3, .16, 'square') },
    logo: t => { tone(sfx, t, 73, 1.6, .5, 'triangle', 36); [[0, 587], [.14, 622], [.28, 880], [.42, 1175]].forEach(([d, f]) => { tone(sfx, t + d, f, .9, .13, 'pulse'); tone(sfx, t + d + .12, f, .7, .05, 'pulse') }); noise(sfx, t, .5, .25, 5000, 900) },
    door: t => { noise(sfx, t, .35, .3, 200, 500) },
  };
  /* songs: semitones over the root in the miyako-bushi scale (0 1 5 7 8 12). '.' = rest. Eighth-note steps. */
  const S = (s) => s.trim().split(/\s+/).map(x => x === '.' ? null : +x);
  const SONGS = {
    title: { bpm: 84, root: 293.7, lead: S('12 . . 8 7 . . . 5 . 7 . 8 . 7 . 5 . 1 . 0 . . . . . . . . . . . 0 1 5 . 7 . 8 . 12 . 13 . 12 . . . 8 . 7 5 1 . 0 . . . . . . . . .'),
      bass: S('-24 . . . . . -12 . -24 . . . . . . . -19 . . . . . . . -24 . . . -23 . . . -24 . . . . . -12 . -16 . . . . . . . -19 . . . -23 . . . -24 . . . . . . .'), drum: '#.......o.......#.......o...o.o.' },
    fight: { bpm: 132, root: 293.7, lead: S('. . . . . . . . . . . . . . . . 0 . . 1 0 . . . . . . . . . . . 12 . . 8 7 . . . 5 . 7 . 8 . . . 7 5 1 . 0 . . . . . . . . . . .'),
      bass: S('-24 . -24 . . -24 . -23 -24 . -24 . . -19 . -23 -24 . -24 . . -24 . -23 -24 . -17 . -16 . -17 -23'), drum: '#..o#...o..o#.o.#..o#...o..o#ooo' },
    boss: { bpm: 156, root: 261.6, lead: S('0 . 1 . 0 . . 8 7 . . . 5 . 1 . 0 . 1 . 5 . 7 . 8 . 12 . 13 . 12 . 12 . 13 12 8 . 7 . 8 . 7 5 1 . . . 0 1 5 7 8 7 5 1 0 . . . 0 . . .'),
      bass: S('-24 -24 -12 -24 -23 -23 -11 -23 -24 -24 -12 -24 -19 -17 -16 -23'), drum: '#.oo#.o.#.oo#o#o' },
    dawn: { bpm: 72, root: 293.7, lead: S('0 . 5 . 7 . 12 . . . 8 . 7 . . . 5 . 7 . 12 . 17 . . . 13 . 12 . . . 17 . 13 . 12 . 8 . 7 . . . 5 . 1 . 0 . . . . . . . . . . . . . . .'), bass: S('-24 . . . . . . . -19 . . . . . . . -16 . . . . . . . -17 . . . . . . .'), drum: '................' },
  };
  function pump() {
    if (ac.state === 'running' && !document.hidden) { stuck = ac.currentTime === seenT ? stuck + 1 : 0; seenT = ac.currentTime }
    if (!song || quiet || ac.state !== 'running') return; const s = SONGS[song], st = 30 / s.bpm; if (next < ac.currentTime - .3) next = ac.currentTime + .05;
    while (next < ac.currentTime + .15) {
      const l = s.lead[pos % s.lead.length], b = s.bass[pos % s.bass.length], d = s.drum[pos % s.drum.length], f = n => s.root * 2 ** (n / 12);
      if (l !== null) { let h = 1; while (h < 6 && s.lead[(pos + h) % s.lead.length] === null) h++; tone(mus, next, f(l), st * h * .95, .11, 'pulse'); tone(mus, next + st * .5, f(l), st * h * .6, .03, 'pulse') }
      if (b !== null) { tone(mus, next, f(b), st * 1.3, .3, 'triangle'); tone(mus, next, f(b + 24), st, .05, 'pulse') }
      if (d === '#') { tone(mus, next, 130, .16, .45, 'triangle', 45); noise(mus, next, .05, .2, 400, 150) } else if (d === 'o') noise(mus, next, .05, .14, 1800, 900);
      next += st; pos++;
    }
  }
  return { init, sleep() { if (ac && ac.state === 'running') ac.suspend().catch(() => {}) }, wake() { if (ac) ac.resume().catch(() => {}) }, get ready() { return !!ac && ac.state === 'running' && ac.currentTime > 0 && stuck < 25 }, play(n, a) { if (ac && ac.state === 'running' && FX[n]) FX[n](ac.currentTime + .005, a) }, hush() { if (quiet) return; quiet = true; if (ac) level(0, .03) }, back() { if (!quiet) return; quiet = false; if (ac) { next = ac.currentTime + .05; level(1, .3) } },
    music(n) { if (n === song) return; if (quiet) { quiet = false; if (ac) level(1, .05) } song = n; pos = 0; if (ac) next = ac.currentTime + .08 },
    set(m, s) { on = { m, s }; if (ac) { mus.gain.value = m ? .75 : 0; sfx.gain.value = s ? .9 : 0 } } };
})();
