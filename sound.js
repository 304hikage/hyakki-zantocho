'use strict';
/* Chip sound: pulse, triangle and noise channels only, all made in code. */
const SND = (() => {
  let ac, mus, sfx, pulse, nbuf, abuf, bed = null, want = '', drip = 0, timer, song = null, hot = false, pos = 0, next = 0, on = { m: true, s: true };
  /* Phones only allow sound at the end of a touch (or a click or key), and a context can also get stuck after a call,
     a lock screen or a change of headphones. So every such moment comes through here: build, wake, or rebuild. */
  let tries = 0, stuck = 0, seenT = -1, said = ['', -1];      // said: the last effect and when; the same one twice at one moment would only be twice as loud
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
    mus = ac.createGain(); sfx = ac.createGain(); mus.gain.value = on.m ? .75 : 0; sfx.gain.value = on.s ? .9 : 0; 
    /* when a blade rings over a drum the sum can pass the top and crackle: everything under .8 goes through untouched, only the peaks above it are rounded */
    const half = ac.createGain(), top = ac.createWaveShaper(), cv = new Float32Array(4001); half.gain.value = .5; for (let i = 0; i < 4001; i++) { const x = i / 1000 - 2, a = Math.abs(x); cv[i] = a < .8 ? x : Math.sign(x) * (.8 + .19 * Math.tanh((a - .8) / .19)) } top.curve = cv; mus.connect(half); sfx.connect(half); half.connect(top); top.connect(ac.destination);
    const n = 24, re = new Float32Array(n), im = new Float32Array(n); for (let i = 1; i < n; i++) { re[i] = Math.sin(Math.PI * i * .5) / (i * Math.PI) * 2; im[i] = (1 - Math.cos(Math.PI * i * .5)) / (i * Math.PI) * 2 } pulse = ac.createPeriodicWave(re, im);
    nbuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nbuf.getChannelData(0); let v = 0; for (let i = 0; i < d.length; i++) { if (i % 3 === 0) v = Math.random() * 2 - 1; d[i] = v }
    { const n = ac.sampleRate * 3, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; abuf = b } bed = null; drip = {};
    timer = setInterval(pump, 40);
  }
  function tone(out, t, f, dur, vol, type, to) {
    const o = ac.createOscillator(), g = ac.createGain(); if (type === 'pulse') o.setPeriodicWave(pulse); else o.type = type;
    o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.setValueAtTime(vol * .7, t + dur * .3); g.gain.linearRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .02);
  }
  function noise(out, t, dur, vol, f, to, q = .8) {
    const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nbuf; s.loop = true; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * .5, dur + .02);
  }
  /* a phone's speaker drops everything low: a short knock higher up carries the weight there */
  const knock = (t, v = .2) => tone(sfx, t, 600, .07, v, 'square', 200);
  /* 音を打つ: other voices for one's own 弾. Each climbs with the exchange like the usual one, and none sits on the 3140 of the glint */
  const RING = { 1: (t, n) => { const f = 1320 * 1.07 ** n; tone(sfx, t, f, .75, .25, 'triangle', f * .998); tone(sfx, t, f * 2.01, .5, .1, 'triangle'); tone(sfx, t, f * 1.5, .34, .06, 'pulse'); noise(sfx, t, .04, .35, 7500, 5000) },
    2: (t, n) => { const f = 480 * 1.07 ** n; tone(sfx, t, f, .6, .16, 'square', f * .97); tone(sfx, t, f * 1.48, .45, .14, 'pulse', f * 1.45); tone(sfx, t, f * 2.76, .16, .1, 'square'); knock(t, .14); noise(sfx, t, .14, .7, 3200, 700) },
    3: (t, n) => { const f = 2000 * 1.04 ** n; [[0, 1, .26], [.055, 1.26, .22], [.11, 1, .18], [.165, 1.26, .13]].forEach(([d, r, v]) => { tone(sfx, t + d, f * r, .26, v, 'triangle'); tone(sfx, t + d, f * r * 2.41, .08, v * .3, 'square'); noise(sfx, t + d, .025, v * 1.6, 8000, 6000, 2) }) } };
  const FX = {
    move: t => tone(sfx, t, 660, .05, .12, 'square'), ok: t => { tone(sfx, t, 660, .06, .14, 'square'); tone(sfx, t + .06, 990, .12, .14, 'square') }, no: t => tone(sfx, t, 220, .14, .14, 'square', 150),
    step: t => noise(sfx, t, .06, .6, 500, 200), bell: t => { tone(sfx, t, 2350, .16, .055, 'triangle'); tone(sfx, t + .07, 2790, .2, .04, 'triangle') }, swing: t => noise(sfx, t, .16, .5, 1200, 5200, 1.4), raise: t => tone(sfx, t, 240, .07, .06, 'square', 420), raiseFoe: t => tone(sfx, t, 520, .09, .13, 'square', 880),
    feint: t => tone(sfx, t, 520, .07, .1, 'square', 300), miss: t => noise(sfx, t, .12, .25, 2600, 900, 2),
    deflect: (t, n, k) => { if (RING[k]) return RING[k](t, Math.min(n || 1, 8)); const f = 1500 * Math.pow(1.09, Math.min(n || 1, 8)); tone(sfx, t, f, .42, .2, 'square', f * .985); tone(sfx, t, f * 1.503, .3, .14, 'pulse'); tone(sfx, t, f * 2.76, .12, .1, 'square'); noise(sfx, t, .1, .7, 6000, 3000) },
    jam: t => { tone(sfx, t, 470, .035, .16, 'square', 330); noise(sfx, t, .03, .45, 1700, 900, 2); tone(sfx, t + .06, 350, .05, .13, 'square', 230); noise(sfx, t + .06, .04, .35, 1100, 600, 2) },      // a loose rattle, short and dull
    block: t => { noise(sfx, t, .12, .6, 900, 300); tone(sfx, t, 330, .1, .2, 'square', 180) }, smash: t => { noise(sfx, t, .3, .9, 700, 120); tone(sfx, t, 160, .3, .35, 'square', 50) },
    clash: t => { tone(sfx, t, 1100, .35, .18, 'square', 1060); tone(sfx, t, 1370, .3, .14, 'pulse'); noise(sfx, t, .2, .7, 4000, 1500) }, bash: t => { knock(t); noise(sfx, t, .16, .8, 420, 120); tone(sfx, t, 130, .16, .35, 'triangle', 60) },
    pori: t => { noise(sfx, t, .03, .8, 3200, 1400, 2); noise(sfx, t + .045, .05, .7, 2300, 900, 2); tone(sfx, t, 420, .04, .14, 'square', 160) },
    /* 師匠の思い出: snow at the door, rain, the voice inside the book, and the master's own */
    wind: t => { noise(sfx, t, 1.6, .3, 380, 900, 1.2); noise(sfx, t + 1.1, 1.4, .22, 800, 320, 1.2) }, rain: t => noise(sfx, t, .95, .1, 5200, 4600, .5),
    hum: t => { for (const [f, d] of [[92.5, 0], [98, .3], [87.3, .7]]) { tone(sfx, t + d, f, 1.5, .13, 'triangle', f * .97); tone(sfx, t + d, f * 4.02, 1.1, .022, 'square', f * 3.9) } },
    uta: (t, n, k) => { const f = 146.8 * 2 ** ((n + [.35, -.5, .15, .6, -.3][k % 5]) / 12); tone(sfx, t, f * .94, .09, .1, 'pulse', f); tone(sfx, t + .08, f, .3, .13, 'pulse', f * (k % 3 ? 1.015 : .95)); tone(sfx, t + .08, f * 2, .26, .035, 'square', f * 2.02) },
    rip: t => { noise(sfx, t, .07, .6, 6000, 3200, .8); noise(sfx, t + .07, .16, .55, 4600, 1500, .8) },
    kill: t => { noise(sfx, t, .3, 1, 7000, 600, 1); tone(sfx, t, 1800, .1, .2, 'square', 200) }, blood: t => { noise(sfx, t, .8, .5, 2400, 500, .6); tone(sfx, t, 90, .5, .3, 'triangle', 40) }, fall: t => { knock(t); noise(sfx, t, .2, .7, 240, 80); tone(sfx, t, 80, .2, .4, 'triangle', 40) },
    /* 敵の所作 */
    laugh: t => { for (const [d, f] of [[0, 190], [.09, 170], [.18, 150], [.27, 128]]) { tone(sfx, t + d, f, .07, .3, 'pulse', f * .8); noise(sfx, t + d, .05, .3, 900, 500) } }, kero: t => { for (const d of [0, .07, .16]) tone(sfx, t + d, 520, .05, .11, 'square', 700) },
    roar: t => { tone(sfx, t, 210, .8, .2, 'sawtooth', 62); tone(sfx, t + .03, 158, .75, .16, 'square', 55); noise(sfx, t, .8, .6, 900, 220) },
    juzu: t => { for (let i = 0; i < 7; i++) { tone(sfx, t + i * .03, 1500 + i % 3 * 300, .03, .06, 'triangle'); noise(sfx, t + i * .03, .02, .4, 4200, 2600, 2) } }, wave: t => { noise(sfx, t, .8, .5, 300, 1500, .6); noise(sfx, t + .5, .7, .35, 2400, 600, .6) },
    /* 決着の見せ場 */
    thunder: t => { noise(sfx, t, .09, .8, 5200, 1400, .7); noise(sfx, t + .07, .95, .55, 900, 130, .7); tone(sfx, t + .05, 120, .6, .2, 'triangle', 42) }, gong: t => { for (const [f, v, n] of [[196, .22, 1.3], [293, .13, 1], [471, .08, .7], [742, .04, .4]]) tone(sfx, t, f, n, v, 'triangle', f * .985); knock(t) },
    noto: t => { noise(sfx, t, .03, .3, 3800, 2200, 2); tone(sfx, t + .015, 2480, .12, .07, 'triangle', 2440) },
    tsuke: t => { for (const d of [0, .055]) { noise(sfx, t + d, .03, .8, 3600, 1500, 1.5); tone(sfx, t + d, 1150, .04, .2, 'square', 760) } }, puff: t => { knock(t); noise(sfx, t, .45, .6, 900, 220, .7) }, paper: t => { noise(sfx, t, .05, .2, 5600, 4200); noise(sfx, t + .08, .09, .14, 4800, 3000) },
    stamp: t => { knock(t); noise(sfx, t, .1, .9, 300, 100); tone(sfx, t, 120, .14, .4, 'triangle', 50) }, taiko: t => { knock(t); tone(sfx, t, 150, .3, .6, 'triangle', 48); noise(sfx, t, .06, .4, 500, 200) },
    start: t => { tone(sfx, t, 98, .5, .5, 'triangle', 46); noise(sfx, t, .3, .5, 3000, 800); tone(sfx, t, 880, .4, .1, 'pulse', 870) },
    win: t => [[0, 0], [.12, 5], [.24, 7], [.36, 12], [.6, 8], [.72, 12]].forEach(([d, n]) => tone(sfx, t + d, 440 * 2 ** (n / 12), .22, .16, 'pulse')), lose: t => [[0, 8], [.2, 7], [.4, 5], [.6, 1], [.8, 0]].forEach(([d, n]) => tone(sfx, t + d, 220 * 2 ** (n / 12), .3, .18, 'pulse')),
    howl: t => { tone(sfx, t, 290, .2, .07, 'triangle', 560); tone(sfx, t + .18, 560, .34, .09, 'triangle', 590); tone(sfx, t + .5, 585, .3, .06, 'triangle', 380) },
    glint: t => { tone(sfx, t, 3140, .1, .12, 'square', 3100) }, glintR: t => { tone(sfx, t, 1560, .14, .12, 'square', 1480); tone(sfx, t, 1650, .14, .12, 'square', 1570) },      // rough and lower: this one cannot be guarded
    throw: t => { noise(sfx, t, .12, .5, 5200, 1800, 2); tone(sfx, t, 1500, .12, .1, 'square', 700) },
    bone: t => { for (let i = 0; i < 6; i++) { tone(sfx, t + i * .022, 520 + i * 95, .035, .07, 'triangle'); noise(sfx, t + i * .022, .014, .3, 2600, 1500) } noise(sfx, t + .13, .08, .4, 1500, 400) },
    whip: t => { noise(sfx, t, .09, .3, 900, 5200); for (let i = 0; i < 4; i++) tone(sfx, t + i * .016, 1500 + i * 520, .05, .03, 'square'); noise(sfx, t + .075, .035, .75, 9000, 3000) },
    chain: t => { for (let i = 0; i < 6; i++) { tone(sfx, t + i * .035, 2100 + (i % 3) * 420, .16, .04, 'square'); noise(sfx, t + i * .035, .03, .25, 6000, 4000) } },
    cut: t => { noise(sfx, t, .13, .9, 900, 7500, 1.6); noise(sfx, t + .09, .3, 1, 8000, 700, 1); tone(sfx, t + .1, 2350, .7, .13, 'square', 2290); tone(sfx, t + .1, 3530, .5, .08, 'pulse'); tone(sfx, t + .1, 110, .3, .4, 'triangle', 40) },
    coin: t => { tone(sfx, t, 988, .07, .16, 'square'); tone(sfx, t + .07, 1319, .3, .16, 'square') },
    dice: t => { for (const d of [0, .07, .12, .2, .26, .35, .47]) { tone(sfx, t + d, 2300 + (d * 1e4 % 7) * 190, .035, .1 * (1 - d), 'square', 1700); noise(sfx, t + d, .02, .4 * (1 - d), 5200, 3000, 2) } },
    logo: t => { tone(sfx, t, 73, 1.6, .5, 'triangle', 36); [[0, 587], [.14, 622], [.28, 880], [.42, 1175]].forEach(([d, f]) => { tone(sfx, t + d, f, .9, .13, 'pulse'); tone(sfx, t + d + .12, f, .7, .05, 'pulse') }); noise(sfx, t, .5, .25, 5000, 900) },
    door: t => { noise(sfx, t, .35, .7, 200, 500) },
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
    /* under the opening film: a bell, a low string, and few notes */
    tale: { bpm: 76, root: 293.7, lead: S('. . . . 12 . 13 . 12 . . . . . 8 . 7 . . . . . . . 5 . 7 . 1 . . . 0 . . . . . . . . . 7 . 8 . 7 . 5 . 1 . . . . . 0 . . . . . . .'), bass: S('-24 . . . . . . . . . . . -23 . . . -24 . . . . . . . -28 . . . . . . .'), drum: 'b...............' },
    dawn: { bpm: 72, root: 293.7, lead: S('0 . 5 . 7 . 12 . . . 8 . 7 . . . 5 . 7 . 12 . 17 . . . 13 . 12 . . . 17 . 13 . 12 . 8 . 7 . . . 5 . 1 . 0 . . . . . . . . . . . . . . .'), bass: S('-24 . . . . . . . -19 . . . . . . . -16 . . . . . . . -17 . . . . . . .'), drum: '................' },
  };
  /* 賭場: clappers, a walking bass, and a tune that keeps looking over its shoulder */
  SONGS.toba = { bpm: 126, root: 261.6, v: 'square', vol: .065, short: 1, lead: S('0 . . 1 0 . 7 . . 8 7 . 5 . . . 0 . . 1 0 . 5 . 7 . 5 1 0 . . . 12 . . 13 12 . 8 . . 7 8 . 7 . . . 5 . 7 . 8 7 5 . 1 . 5 1 0 . . .'), bass: S('-12 . -5 . -12 . -5 -4 -12 . -5 . -11 . -7 .'), drum: '#.t.m.t.#.t.mmt.' };
  /* 六文屋: a fat drum, a wooden fish, and a tune that never hurries */
  SONGS.mise = { bpm: 112, root: 293.7, v: 'square', vol: .07, short: 1, lead: S('0 . 5 . 7 . . 5 8 . 7 . 5 . . . 7 . 12 . 8 . . 7 5 . 1 . 0 . . . 0 . 5 . 7 . . 8 12 . 13 . 12 . . . 8 . 7 5 1 . . 5 0 . . . . . . .'), bass: S('-12 . . -5 . . -12 . -7 . . -5 . . -11 .'), drum: '#..m..m.#.m..mm.' };
  /* 町: dusk, lamps, sandals. The one place where the tune is in the bright scale (0 2 5 7 9) of a festival far off */
  SONGS.machi = { bpm: 104, root: 293.7, v: 'square', vol: .065, short: 1, lead: S('0 . 2 . 5 . 7 . 9 . 7 . 5 . . . 7 . 9 . 12 . 9 . 7 . 5 . 2 . . . 0 . 2 . 5 . 7 5 9 . 12 . 14 . 12 . 9 . 7 . 5 7 . 5 2 . 0 . . . . .'), bass: S('-12 . . . -5 . . . -7 . . . -5 . -3 .'), drum: '#...o.m.#..mo...' };
  /* 鍛冶屋: two hammers on one anvil. At the shooting ground (hot) the same tune with the bellows going */
  SONGS.kaji = { bpm: 96, root: 220, v: 'square', vol: .085, lead: S('0 . . . 0 1 0 . 5 . . . . . 1 . 0 . . . 0 1 5 . 7 . . . . . . . 8 . . . 7 . 5 . 7 . . . 5 . 1 . 0 . 1 . 5 . 1 . 0 . . . . . . .'), bass: S('-12 . -12 . . . -12 . -11 . -12 . . . -7 .'), drum: '#.k.#.kk#.k.#kk.', hot: { bpm: 148, bass: S('-12 . -12 -12 . -12 -12 . -11 . -11 -11 . -12 -7 .'), drum: '#ok.#o.k#ok.#okk' } };
  /* 茶屋: a kettle on low heat. Long soft notes, the bright scale again */
  SONGS.chaya = { bpm: 82, root: 349.2, v: 'triangle', vol: .16, lead: S('7 . . 9 12 . . . 9 . 7 . 5 . . . 2 . . 5 7 . . . . . . . . . . . 5 . . 7 9 . . . 12 . 14 . 12 . . . 9 . 7 . 5 . 2 . 0 . . . . . . .'), alt: S('. . . . . . 0 . . . . . . . 5 . . . . . . . 2 . . . . . . . 7 .'), bass: S('-12 . . . . . . . -7 . . . . . . . -10 . . . . . . . -5 . . . . . . .'), drum: 'm.......o.....m.' };
  /* 師匠の思い出: his song as it should have gone, slow and far away */
  SONGS.omoi = { bpm: 66, root: 293.7, v: 'triangle', vol: .15, lead: SONGS.title.lead, bass: S('-12 . . . . . . . -5 . . . . . . . -7 . . . . . . . -11 . . . -12 . . .'), drum: '................' };
  /* 仕立屋: a loom in three, and a thread that runs after itself */
  SONGS.shitate = { bpm: 122, root: 392, vol: .08, lag: 3, lead: S('0 5 7 12 7 5 1 5 8 13 8 5 0 5 7 12 . 13 12 . 8 7 . . 5 7 8 12 8 7 5 7 8 . 7 5 1 5 7 8 7 5 1 . 0 . . .'), bass: S('-24 . . -12 . . -23 . . -11 . . -24 . . -12 . . -19 . . -17 . .'), drum: 'm..t.om..t..' };
  /* one theme for each chief, every one faster than the road's own battle tune (132). v: voice of the lead, vol: how loud it is, alt: a second line, lag: the lead comes back that many steps later,
     hot: what changes once the chief fights in earnest (always faster as well).
     Drums: # taiko, o noise, x bones, m wooden fish of a temple, b bronze bell, k iron, t clappers */
  Object.assign(SONGS, {
    /* 岩鉄: a gate that does not move. Iron steps, and they come at a run */
    gantetsu: { bpm: 154, root: 220, v: 'square', vol: .085, lead: S('0 . . 0 . . 1 . 0 . . . . . . . 0 . . 0 . . 5 . 1 . 0 . . . . . 7 . . 7 . . 8 . 7 . 5 . 1 . . . 0 . . 1 . . 5 . 1 . . . 0 . . .'),
      bass: S('-24 -24 . -24 -24 . -23 . -24 -24 . -24 -19 . -23 .'), drum: '#.o#.ok.#.o#k.o.', hot: { bpm: 174, drum: '#oo#ook##oo#k#ok' } },
    /* 玄斎: two moons. The same tune falls twice, the second a little later */
    gensai: { bpm: 164, root: 293.7, lag: 3, lead: S('12 . . . 8 . 7 . . . . . 5 . 7 . 8 . . . 7 . 5 . 1 . . . . . . . 12 . . . 13 . 12 . . . . . 8 . 7 . 5 . 7 . 5 . 1 . 0 . . . . . . .'),
      bass: S('-24 . -12 . -24 . -12 . -19 . -7 . -19 . -7 . -16 . -4 . -16 . -4 . -23 . -11 . -24 . -12 .'), drum: '#.o.o.o.#.#.o.oo', hot: { bpm: 184, drum: '#oo#o.o##o#.o#oo' } },
    /* 白蔵: bones that still march. Short dry notes and rattling joints */
    hakuzo: { bpm: 160, root: 246.9, short: 1, lead: S('0 . 0 . 7 . . . 6 . 5 . 1 . . . 0 . 0 . 7 . 8 . 12 . . . . . . . 12 . 12 . 8 . . . 7 . 6 . 5 . . . 1 . 5 . 1 . 0 . . . . . . . . .'),
      bass: S('-24 . -24 -24 . -24 -24 . -23 . -23 -23 . -23 -19 .'), drum: '#.x.x.xx#.x.xxx.', hot: { bpm: 180, drum: '#xx.#xxx#.xx#xxx' } },
    /* 小夜: a fox dances in six, high and light, never quite where it should be */
    sayo: { bpm: 186, root: 349.2, v: 'square', vol: .07, lead: S('12 . 13 12 . 8 . . 7 8 . . 12 . 13 12 . 8 7 . 5 . . . 5 . 7 8 . 7 . . 5 1 . . 0 . 1 5 . 1 0 . . . . .'),
      bass: S('-24 . . -12 . . -23 . . -11 . . -24 . . -12 . . -19 . . -17 . .'), drum: '#..o.oo..o.t', hot: { bpm: 208, drum: '#.oo.o#.oo.t' } },
    /* お澄: a blizzard, with one cold bell in it */
    osumi: { bpm: 158, root: 293.7, v: 'pulse', vol: .1, lead: S('12 . 8 . 7 . 8 . 12 . 13 . 12 . . . 8 . 7 . 5 . 7 . 8 . 7 . . . . . 12 . 8 . 7 . 8 . 12 . 13 . 17 . . . 13 . 12 . 8 . 7 . 5 . 1 . 0 . . .'),
      alt: S('. . . . . . . . . . . . 0 . . . . . . . . . . . . . -5 . . . . .'), bass: S('-24 . -12 -24 . -12 -24 . -24 . -12 -24 . -12 -23 . -28 . -16 -28 . -16 -28 . -29 . -17 -29 . -17 -23 .'), drum: 'b..o#.o.#..o#.oo#..o#.o.#..o#o#o', hot: { bpm: 178, drum: 'b.o##.o##.o##.o##.o##.o##.o##o#k' } },
    /* 朱羅: six arms, six hammers */
    shura: { bpm: 188, root: 233.1, lead: S('0 0 1 0 . . 5 . 0 0 1 0 . . 7 . 0 0 1 0 8 . 7 . 5 . 1 . 0 . . . 12 12 13 12 . . 8 . 12 12 13 12 . . 7 . 8 7 5 7 8 . 12 . 13 . 12 . . . . .'),
      bass: S('-24 -24 -24 -12 -24 -24 -24 -12 -23 -23 -23 -11 -24 -24 -19 -17'), drum: '#o#o#ok.#o#o#okk', hot: { bpm: 208, drum: '#k#o#k#o#k#o#k#k' } },
    /* 円海: a sutra. One note, a wooden fish, a bell */
    enkai: { bpm: 156, root: 146.8, v: 'square', vol: .1, short: 1, lead: S('12 12 12 . 12 12 12 . 12 12 13 . 12 . . . 12 12 12 . 12 12 12 . 12 12 8 . 7 . . . 12 12 12 . 13 13 13 . 15 . 13 . 12 . . . 12 12 12 . 8 8 8 . 7 . 8 . 12 . . .'),
      bass: S('-12 . -12 . . -12 . . -12 . -12 . . -12 -11 . -12 . -12 . . -12 . . -16 . -16 . -17 . -11 .'), drum: '#.m.m.m.#.m.m.mmb.m.m.m.#.m.#.mm', hot: { bpm: 176, drum: '#.m.#.m.#.m.#.mmb.m.#.m.#.m.#.##' } },
    /* 宗十: a stage. Clappers, sudden stops, then another face with another tune */
    soju: { bpm: 164, root: 261.6, lead: S('12 . . 10 7 . . . 5 . 7 . 10 . . . 12 . . 10 7 . 5 . 3 . . . . . . . 0 . 3 . 5 . 7 . . . 10 . 7 . . . 5 . 3 . 0 . . . . . . . . . . .'),
      bass: S('-24 . -24 . -24 . -17 . -19 . -19 . -19 . -17 .'), drum: '#...o...#..o..o.#...o...t.t.tttt', hot: { bpm: 184, v: 'square', vol: .08, lead: S('0 . 1 0 . . 6 . 5 . . . 1 . . . 0 . 1 0 . . 8 . 7 . . . . . . . 12 . 13 12 . . 8 . 7 . 6 . 5 . . . 1 . 5 . 1 . 0 . . . . . . . . .'), bass: S('-24 . -24 -12 . -24 . -23 -24 . -24 -12 . -19 . -18'), drum: '#.tk#.o.#.tk#ttt' } },
    /* 影: the hero's own battle tune, an octave down and answered by itself; in earnest, the tune of the title, which both learned from the same master */
    kage: { bpm: 156, root: 146.8, v: 'square', vol: .1, lag: 6, lead: S('12 . . 13 12 . . . . . . . 8 . 7 . 24 . . 20 19 . . . 17 . 19 . 20 . . . 19 17 13 . 12 . . . . . . . . . 12 13 17 . 13 . 12 . . . . . . . . . . .'),
      bass: S('-12 . -12 . . -12 . -11 -12 . -12 . . -7 . -11'), drum: '#..o#.o.#..o..oo', hot: { bpm: 172, root: 293.7, v: 'pulse', vol: .11, lag: 4, lead: null, bass: S('-24 . -24 . . -24 . -23 -24 . -24 . -17 . -16 .'), drum: '#..o#.o.#..o#ooo' } },
    /* 黒鋼: the night itself, on the biggest drums there are */
    kurogane: { bpm: 166, root: 196, v: 'square', vol: .09, lead: S('0 . . . . . 1 . 0 . . . 6 . . . 5 . . . . . 1 . 0 . . . . . . . 12 . . . . . 13 . 12 . . . 8 . 7 . 6 . . . 5 . 1 . 0 . . . . . . .'),
      alt: S('. . . . . . . . . . . . . . 7 6 . . . . . . . . . . . . 1 . 0 .'), bass: S('-24 -24 . -24 -24 -24 . -24 -24 -24 . -24 -23 -23 -18 -18'), drum: '#.o##.o.#.o##.k#', hot: { bpm: 192, drum: '##o##ok###o##k#k' } },
  });
  SONGS.kage.hot.lead = SONGS.title.lead;
  /* the road, one tune for each volume ('fight' is the first). Always slower than the chief waiting at its end */
  Object.assign(SONGS, {
    /* 水音: water running over itself */
    road2: { bpm: 140, root: 293.7, lag: 2, lead: S('0 5 7 12 . 7 5 . 1 5 8 13 . 8 5 . 0 5 7 12 . 13 12 . 8 . 7 . 5 . . . 12 . 13 12 8 . 7 . 5 7 8 . 7 . 5 . 1 . 5 . 7 8 7 5 1 . 0 . . . . .'),
      bass: S('-24 . . -12 . . -24 . -23 . . -11 . . -19 .'), drum: '#..o..o.#..o.oo.' },
    /* 古戦場: a march of torn flags */
    road3: { bpm: 142, root: 246.9, v: 'square', vol: .085, lead: S('0 . . 0 3 . 5 . 7 . . . 5 . 3 . 0 . . 0 3 . 5 . 3 . . . . . . . 7 . . 7 10 . 12 . 10 . . . 7 . 5 . 3 . 5 . 7 . 3 . 0 . . . . . . .'),
      bass: S('-24 . -24 -24 -24 . -17 . -21 . -21 -21 -19 . -17 .'), drum: '#.oo#.o.#.oo#ooo' },
    /* 竹の闇: hollow knocks, and a tune that hides between them */
    road4: { bpm: 146, root: 329.6, lead: S('. . 12 . . 8 . . 7 . . 5 . . . . . . 7 . . 8 . . 12 . . 13 . 12 . . . . 17 . . 13 . . 12 . . 8 . 7 . . 5 . . 7 . . 5 . 1 . 0 . . . . .'),
      bass: S('-24 . . -24 . . -23 . -24 . . -24 . -19 . .'), drum: '#.m.m.#.m.m.#.mm' },
    /* 鳥居道: snow, and a bell at every gate */
    road5: { bpm: 142, root: 349.2, lead: S('12 . . 8 . . 7 . 8 . . . . . . . 12 . . 13 . . 17 . 13 . 12 . . . . . 8 . . 7 . . 5 . 7 . 8 . 12 . 8 . 7 . . 5 . . 1 . 0 . . . . . . .'),
      bass: S('-24 . . -24 . . -12 . -28 . . -28 . . -16 . -29 . . -29 . . -17 . -23 . . -23 . . -11 .'), drum: 'b..o#..o#..o#.oo#..o#..o#..o#.oo' },
    /* 血の月: the devil's interval, and both blades quicker */
    road6: { bpm: 152, root: 261.6, lead: S('0 . 1 0 . . 6 . 5 . 1 . 0 . . . 0 . 1 0 . . 8 . 7 . 6 . 5 . . . 12 . 13 12 . . 8 . 7 . 8 . 6 . 5 . 1 . 5 . 6 . 5 1 0 . . . . . . .'),
      bass: S('-24 -24 . -24 -24 . -18 . -23 -23 . -23 -24 . -18 -19'), drum: '#.o.#.ok#.o.#ook' },
    /* 面の下: one voice asks, another answers from under the mask */
    road7: { bpm: 144, root: 277.2, lag: 4, lead: S('7 . . . 8 7 . . 5 . . . . . . . 1 . . . 5 1 . . 0 . . . . . . . 12 . . . 13 12 . . 8 . 7 . . . . . 5 . 7 . 5 . 1 . 0 . . . . . . .'),
      bass: S('-24 . -24 . . -24 . -23 -19 . -19 . . -23 . -24'), drum: '#..t#.o.#..t#.tt' },
    /* 変わり身: running feet on a roof */
    road8: { bpm: 154, root: 293.7, short: 1, lead: S('0 0 . 3 . 5 . 3 0 . . . 10 . 12 . 0 0 . 3 . 5 . 7 10 . 7 . . . . . 12 12 . 10 . 7 . 5 7 . 10 . 12 . . . 15 . 12 . 10 . 7 . 5 . 3 . 0 . . .'),
      bass: S('-24 . -12 -24 . -12 -24 . -21 . -9 -21 -19 . -17 .'), drum: '#.xo#x.o#.xo#xoo' },
    /* 冥府口: something heavy keeps pace below */
    road9: { bpm: 148, root: 196, v: 'square', vol: .095, lead: S('0 . . 1 . . 0 . 6 . . 5 . . . . 0 . . 1 . . 5 . 1 . . 0 . . . . 12 . . 13 . . 12 . 8 . . 6 . . . . 5 . 6 . 5 . 1 . 0 . . . . . . .'),
      bass: S('-24 . -24 -24 . -24 -24 . -18 . -18 -19 . -23 -23 .'), drum: '#..##..k#..##.ok' },
    /* 夜明け前: the tune of the title, no longer waiting */
    road10: { bpm: 158, root: 293.7, lead: S('0 1 5 . 7 . 8 . 12 . . . 13 . 12 . 8 . 7 . 5 . 7 . 8 . . . 7 . . . 12 . 13 . 17 . . . 19 . 17 . 13 . 12 . 8 7 5 . 1 . 5 . 0 . . . . . . .'),
      bass: S('-24 -24 -12 -24 -24 -24 -12 -24 -28 -28 -16 -28 -23 -23 -19 -17'), drum: '#.oo#.o.#.oo#oko' },
  });
  /* drums other than taiko and noise. All sit high enough for a phone's speaker */
  const HIT = {
    x: t => { tone(mus, t, 1450, .035, .1, 'square', 1200); noise(mus, t, .03, .3, 3200, 2200, 4) }, m: t => tone(mus, t, 620, .09, .22, 'triangle', 480), k: t => { tone(mus, t, 1130, .22, .05, 'square', 1115); tone(mus, t, 1690, .15, .035, 'square'); noise(mus, t, .05, .2, 4200, 2500) },
    b: t => { tone(mus, t, 233, 2.6, .16, 'triangle', 230); tone(mus, t, 551, 1.9, .07, 'triangle', 548); tone(mus, t, 940, .9, .035, 'triangle') }, t: t => { tone(mus, t, 1900, .05, .1, 'square', 1700); noise(mus, t, .04, .35, 2600, 1800, 3) },
  };
  const tune = () => hot && SONGS[song].hot ? { ...SONGS[song], ...SONGS[song].hot } : SONGS[song];
  /* 景色の音: it belongs to the place, so it goes with the sound effects and stays when the music falls silent. Each layer: filter, pitch, q, loudness, and how far and how slowly it swells.
     Rain is hiss with drops in it, a blizzard a narrow band that wanders up and down, a stream a low bed under many small bubbles.
     A fire is a low flutter, a breath of hiss, and sticks that snap; an autumn night is crickets and nothing else. They stay well above the 3140 of the glint, and far below it in loudness */
  const AIR = {
    rain: [['highpass', 1800, .3, .019, .15, .13], ['bandpass', 900, .4, .018, .2, .09]], sun: [['highpass', 2200, .3, .012, .2, .13], ['bandpass', 1000, .4, .01, .2, .09]],
    storm: [['bandpass', 520, 5, .3, .5, .11, 240], ['bandpass', 1150, 7, .14, .6, .17, 420], ['lowpass', 260, .4, .08, .3, .07]], snow: [['bandpass', 430, 4, .15, .6, .08, 150]],
    river: [['lowpass', 420, .5, .055, .15, .1], ['bandpass', 1300, .6, .018, .25, .21]],
    fire: [['bandpass', 170, .8, .1, .5, .7, 60], ['bandpass', 620, .7, .025, .5, .43, 160], ['highpass', 5200, .3, .004, .4, .19]], night: [],
  };
  const DROP = { rain: [.09, t => tone(sfx, t, 1500 + Math.random() * 1700, .03, .006 + Math.random() * .012, 'triangle', 900)], sun: [.16, t => tone(sfx, t, 1700 + Math.random() * 1700, .03, .005 + Math.random() * .01, 'triangle', 1000)],
    river: [.075, t => { const f = 380 + Math.random() * 700; tone(sfx, t, f, .05 + Math.random() * .05, .008 + Math.random() * .02, 'sine', f * (1.25 + Math.random() * .5)) }],
    fire: [.2, t => { const n = Math.random() < .12 ? 3 + Math.floor(Math.random() * 4) : 1, v = .03 + Math.random() ** 3 * .1; for (let i = 0; i < n; i++) noise(sfx, t + i * (.02 + Math.random() * .04), .012 + Math.random() * .02, v, 900 + Math.random() * 2600, 700, 2) }],      // sticks snap now one by one, now several in a row
    night: [1.5, t => { const v = .007 + Math.random() * .008; if (Math.random() < .6) { const n = 3 + Math.floor(Math.random() * 3); for (let k = 0; k < 10; k++) tone(sfx, t + k * .032, 4350, .028, v * Math.min(1, .4 + k * .1), 'sine', 4200); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) tone(sfx, t + .4 + i * .15 + k * .032, 4350, .028, v * (.9 - i * .1), 'sine', 4200) }      // a field cricket: one long chirp, then short ones
      else for (let j = 0; j < 2; j++) for (let k = 0; k < 16; k++) tone(sfx, t + j * .62 + k * .03, 4500, .028, v * .8 * Math.sin((k + 1) / 17 * Math.PI), 'sine') }] };      // リーン、リーン
  function weather() {
    const t = ac.currentTime; if ((bed ? bed.key : '') !== want) {
      if (bed) { const o = bed; o.out.gain.cancelScheduledValues(t); o.out.gain.setTargetAtTime(0, t, .2); o.on.forEach(n => n.stop(t + 1.2)); bed = null }
      if (want) { const out = ac.createGain(), on = []; out.gain.setValueAtTime(0, t); out.gain.setTargetAtTime(1, t, .5); out.connect(sfx); drip = {};
        for (const k of want.split('+')) for (const [type, f, q, v, sw, hz, wide] of AIR[k]) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), l = ac.createOscillator(), a = ac.createGain(); s.buffer = abuf; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = v; l.frequency.value = hz; a.gain.value = v * sw; l.connect(a); a.connect(g.gain); if (wide) { const m = ac.createOscillator(), w = ac.createGain(); m.frequency.value = hz * 1.7; w.gain.value = wide; m.connect(w); w.connect(b.frequency); m.start(t); on.push(m) } s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * 2); l.start(t); on.push(s, l) }
        bed = { key: want, out, on } } }
    if (bed) { const D = bed.key.split('+').filter(k => DROP[k]); for (const k of D) { const [gap, f] = DROP[k]; if (!(drip[k] >= t - .3)) drip[k] = t + .1; while (drip[k] < t + .1) { f(drip[k] + .005); drip[k] += gap * (.3 + Math.random() * 1.4) } } }
  }
  function pump() {
    if (ac.state === 'running' && !document.hidden) { stuck = ac.currentTime === seenT ? stuck + 1 : 0; seenT = ac.currentTime }
    if (ac.state !== 'running') return; weather(); if (!song) return; const s = tune(), st = 30 / s.bpm; if (next < ac.currentTime - .3) next = ac.currentTime + .05;
    while (next < ac.currentTime + .15) {
      const l = s.lead[pos % s.lead.length], b = s.bass[pos % s.bass.length], d = s.drum[pos % s.drum.length], f = n => s.root * 2 ** (n / 12);
      if (l !== null) { let h = 1; while (h < 6 && s.lead[(pos + h) % s.lead.length] === null) h++; const v = s.v || 'pulse', g = s.vol || .11, n = s.short ? st * .7 : st * h * .95; tone(mus, next, f(l), n, g, v); if (!s.short) tone(mus, next + st * .5, f(l), st * h * .6, g * .27, v); if (s.lag) tone(mus, next + st * s.lag, f(l), n * .9, g * .5, v); if (hot && !s.lag) tone(mus, next, f(l + 12), n * .7, g * .3, 'pulse') }
      const a = s.alt && s.alt[pos % s.alt.length]; if (a !== null && a !== undefined) tone(mus, next, f(a), st * 3, .07, 'pulse');
      if (b !== null) { tone(mus, next, f(b), st * 1.3, .3, 'triangle'); tone(mus, next, f(b + 24), st, .05, 'pulse') }
      if (d === '#') { tone(mus, next, 130, .16, .45, 'triangle', 45); noise(mus, next, .05, .2, 400, 150) } else if (d === 'o') noise(mus, next, .05, .14, 1800, 900); else if (HIT[d]) HIT[d](next);
      next += st; pos++;
    }
  }
  return { init, air(k) { want = k || '' }, sleep() { if (ac && ac.state === 'running') ac.suspend().catch(() => {}) }, wake() { if (ac) ac.resume().catch(() => {}) }, get ready() { return !!ac && ac.state === 'running' && ac.currentTime > 0 && stuck < 25 }, play(n, a, b) { if (!ac || ac.state !== 'running' || !FX[n]) return; const t = ac.currentTime; if (said[0] === n && t - said[1] < .005 && t >= said[1]) return; said = [n, t]; FX[n](t + .005, a, b) },
    /* three rings, rising, as in an exchange */
    ring(k) { if (ac && ac.state === 'running') for (let i = 0; i < 3; i++) FX.deflect(ac.currentTime + .24 + i * .42, i + 1, k) }, music(n) { if (n === song && !hot) return; song = n; hot = false; pos = 0; if (ac) next = ac.currentTime + .08 },
    /* 本気: the same theme, faster and harder, from its first bar */
    fury() { if (!song || hot) return; hot = true; pos = 0; if (ac) next = Math.max(next, ac.currentTime + .08) },
    /* the tune now playing and how far along it is, for drawing it */
    roll() { if (!song) return null; const s = tune(); return { lead: s.lead, at: ac && ac.state === 'running' ? ((pos - Math.max(0, next - ac.currentTime) / (30 / s.bpm)) % s.lead.length + s.lead.length) % s.lead.length : -1 } },
    set(m, s) { on = { m, s }; if (ac) { mus.gain.value = m ? .75 : 0; sfx.gain.value = s ? .9 : 0 } } };
})();
