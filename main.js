'use strict';
/* Screens, input and saving. A screen is {tick, draw, key, duel}; go() swaps them with a black-bar wipe. */
const $ = id => document.getElementById(id);
const cv = $('c'), g = cv.getContext('2d'), stage = $('stage'), pad = $('pad'), pz = $('pz');
g.imageSmoothingEnabled = false;

/* ---------- saved data ---------- */
const SAVE = { n: 1, best: 0, cleared: false, taught: 0, music: true, sfx: true, crt: true, calm: false, flip: false, skin: 0, mon: -1, own: [[0]], eq: [0], met: [], beat: null, log: {}, day: null, days: 0, dp: 0, shop: null, tale: 0, pal: 0, staff: {}, held: [], toba: null, tea: null, forge: null, range: null, blade: null, ring: null, way: null, sewn: null, omoi: [], hab: null, name: null, rank: null };
try { Object.assign(SAVE, JSON.parse(localStorage.getItem('hyakki1') || '{}')) } catch (e) {}
const OPT = SAVE;
/* the hero's name: up to five letters from this board and nothing else, so that a name sent by another machine can be trusted as well. null: never asked, '': 浪人 */
const NAMEKEYS = [['あいうえお', 'かきくけこ', 'さしすせそ', 'たちつてと', 'なにぬねの', 'はひふへほ', 'まみむめも', 'や　ゆ　よ', 'らりるれろ', 'わをんー　'], ['アイウエオ', 'カキクケコ', 'サシスセソ', 'タチツテト', 'ナニヌネノ', 'ハヒフヘホ', 'マミムメモ', 'ヤ　ユ　ヨ', 'ラリルレロ', 'ワヲンー　'], ['一二三四五', '六七八九十', '太郎次之介', '助丸平吉兵', '月風火水山', '川空雨天光', '花竹松小大', '白黒赤青金', '千万左右近', '人子心正名']];
const MARKED = ['かが', 'きぎ', 'くぐ', 'けげ', 'こご', 'さざ', 'しじ', 'すず', 'せぜ', 'そぞ', 'ただ', 'ちぢ', 'つっづ', 'てで', 'とど', 'はばぱ', 'ひびぴ', 'ふぶぷ', 'へべぺ', 'ほぼぽ', 'あぁ', 'いぃ', 'うぅ', 'えぇ', 'おぉ', 'やゃ', 'ゆゅ', 'よょ'].flatMap(s => [s, [...s].map(c => String.fromCharCode(c.charCodeAt(0) + 96)).join('')]).concat('ウゥヴ').filter(s => s !== 'ウゥ');
const NAMESET = new Set(NAMEKEYS.flat().concat(MARKED).join('').replace(/　/g, '')), cleanName = s => typeof s === 'string' ? [...s].filter(c => NAMESET.has(c)).slice(0, 5).join('') : '';
if (SAVE.name !== null) SAVE.name = cleanName(SAVE.name);
const ME = () => SAVE.name || '浪人';
const save = () => { try { localStorage.setItem('hyakki1', JSON.stringify(SAVE)) } catch (e) {} };
/* money arrived in a later version: pay for battles already won */
if (!Number.isFinite(SAVE.mon) || SAVE.mon < 0) { SAVE.mon = 0; for (let i = 1; i < Math.min(SAVE.n, 101); i++) SAVE.mon += payStory(i, false); SAVE.mon += payStreak(SAVE.best) }
/* the first wardrobe had three places, and its headgear and footwear changed the fight: keep the pieces, give the money back */
if (SAVE.own.length === 3) {
  const [s, h, f] = SAVE.own, e = SAVE.eq; for (const i of h) SAVE.mon += [0, 150, 250, 300][i] || 0; for (const i of f) SAVE.mon += [0, 120, 150, 250][i] || 0;
  SAVE.own = [s, h, [0], [0], [0], f]; SAVE.eq = [e[0], e[1], 0, 0, 0, e[2]]; save();
}
/* four masks used to be worn as headgear. They move to the new place, and whoever had one also gets the bare head it used to show */
{ const o = SAVE.own, was = Array.isArray(o[1]) ? o[1].filter(n => WASHEAD[n]) : [], move = q => Array.isArray(q) && q[0] === 1 && WASHEAD[q[1]] ? [10, WASHEAD[q[1]], ...q.slice(2)] : q;
  if (was.length) { o[10] = [...new Set([...(Array.isArray(o[10]) ? o[10] : [0]), ...was.map(n => WASHEAD[n])])]; o[1] = [...o[1].filter(n => !WASHEAD[n]), 5]; if (WASHEAD[SAVE.eq[1]]) { SAVE.eq[10] = WASHEAD[SAVE.eq[1]]; SAVE.eq[1] = 5 } }
  if (Array.isArray(SAVE.held)) SAVE.held = SAVE.held.map(move); if (SAVE.shop && Array.isArray(SAVE.shop.list)) SAVE.shop.list = SAVE.shop.list.map(move) }
SAVE.own = GEAR.map((s, i) => [...new Set([0, ...(Array.isArray(SAVE.own[i]) ? SAVE.own[i].filter(n => s.items[n]) : [])])]);
GEAR[4].items.forEach((it, i) => { if (!it.cost && !it.days && !it.tale && !SAVE.own[4].includes(i)) SAVE.own[4].push(i) });
if (!SAVE.staff || typeof SAVE.staff !== 'object') SAVE.staff = {}; if (!Array.isArray(SAVE.held)) SAVE.held = []; SAVE.held = SAVE.held.filter(q => Array.isArray(q) && GEAR[q[0]] && GEAR[q[0]].items[q[1]]).slice(-2).map(q => [q[0], q[1], q[2] > 0 ? Math.min(3, q[2]) : 3]);      // the move of the masks once lost how much had been won off the price: give the most
 SAVE.pal = Math.max(0, SAVE.pal | 0); SAVE.tale = Math.max(0, Math.min(99, SAVE.tale | 0)); SAVE.dp = Math.max(0, Math.min(1099, SAVE.dp | 0)); SAVE.eq = okGear(SAVE.eq); MYGEAR = SAVE.eq;
{ const h = SAVE.hab, b = blank(); SAVE.hab = {}; for (const k in b) SAVE.hab[k] = h && Number.isFinite(h[k]) ? Math.max(0, Math.min(1, h[k])) : b[k] }
SAVE.omoi = Array.isArray(SAVE.omoi) ? [...new Set(SAVE.omoi.filter(v => Number.isInteger(v) && v >= 0 && v < 11))] : [];
if (!Array.isArray(SAVE.met) || !SAVE.met.length) { SAVE.met = []; for (let i = 1; i < Math.min(SAVE.n, 101); i++) meet(foeAt(i).type) }
/* who has been cut down opens that weapon in 装備. Older saves: count the battles won in the order they had then */
if (!Array.isArray(SAVE.beat)) { SAVE.beat = []; const F1 = [[0, 0, 6, 1, 2, 3, 4, 0, 6], [7, 1, 8, 2, 6, 3, 7, 4, 8], [9, 0, 10, 7, 3, 8, 9, 2, 10]], A1 = [0, 6, 1, 8, 2, 7, 3, 9, 4, 10], won = SAVE.cleared ? 100 : Math.min(100, SAVE.n - 1); for (let n = 1; n <= won; n++) { const k = (n - 1) % 10, v = Math.floor((n - 1) / 10); beat(k === 9 ? (v % 2 && n < 100 ? 11 : 5) : F1[v] ? F1[v][k] : A1[(k + v * 3) % 10]) } save() }
/* chiefs cut down before they had shapes of their own */
for (let v = 0; v < 10; v++) if (v !== 8 && (SAVE.cleared || SAVE.n > v * 10 + 10)) { meet(BOSS[v]); if (!SAVE.beat.includes(BOSS[v])) SAVE.beat.push(BOSS[v]) }
function beat(t) { if (SAVE.beat.includes(t)) return null; SAVE.beat.push(t); save(); return GEAR.flatMap(s => s.items).filter(q => q.foe === t).map(q => q.name).join('と') || null }
/* what 敵を知る remembers of each opponent: times cut, won without a scratch, won with a deflect */
function tally(type, d) { const l = SAVE.log[type] || (SAVE.log[type] = [0, 0, 0]); l[0]++; if (!d.hurt) l[1] = 1; if (d.rip) l[2] = 1; save(); const it = beat(type), kin = FOES[type].boss ? beat(FOES[type].base) : null; return [it, kin].filter(Boolean).join('と') || null }
const WHY = { def: '弾くのが　早すぎた。', wind: '振り上げた所を　斬られた。', rec: '空振りの隙を　斬られた。', stag: '弾かれた隙を　斬られた。', brk: '守りを　崩された。', bind: '動きを　封じられた。', dash: '踏み込んだ所を　斬られた。', hop: '退く所を　斬られた。', feint: '寸止めの隙を　斬られた。' };
const HOWS = { fool: '寸止めに　釣られた。', two: '続く刃に　斬られた。', short: '弾いたが　刀が届かなかった。', let: '守りを解いた所を　斬られた。', haste: '弾くのが　わずかに早い。' };
const whyOf = e => !e ? '日が　暮れた。' : HOWS[e.how] ? HOWS[e.how] : e.air ? 'クナイに　倒れた。' : WHY[e.why] || (e.mv > 0 ? '詰める所を　斬られた。' : e.mv < 0 ? '退いたが　届かれた。' : '弾きも守りも　遅れた。');
/* the tenth name struck from the book brings the first なりきり: 鬼. Whoever bought it already gets the price */
function gift() { SAVE.gift = 1; if (SAVE.own[6].includes(4)) { SAVE.mon += GEAR[6].items[4].cost; save(); return '褒美の　二百文を授かった' } SAVE.own[6].push(4); save(); return '鬼の着ぐるみを　授かった' }
if (!SAVE.gift && (SAVE.n > 10 || SAVE.cleared)) gift();
const locked = (slot, n) => { if (GEAR[slot].items[n].days || GEAR[slot].items[n].tale || GEAR[slot].items[n].wins || GEAR[slot].items[n].run || GEAR[slot].items[n].made || GEAR[slot].items[n].shot) return !SAVE.own[slot].includes(n); const it = GEAR[slot].items[n]; return it.foe !== undefined && !SAVE.beat.includes(it.foe) && !SAVE.own[slot].includes(n) };
function meet(t) { if (!FOES[t].shop && !SAVE.met.includes(t)) { SAVE.met.push(t); save() } }
if (!localStorageHas() && matchMedia('(prefers-reduced-motion: reduce)').matches) OPT.calm = true;
function localStorageHas() { try { return !!localStorage.getItem('hyakki1') } catch (e) { return false } }
const applyOpt = () => { SND.set(OPT.music, OPT.sfx); stage.classList.toggle('crt', OPT.crt); pad.classList.toggle('flip', OPT.flip) };

/* ---------- words ---------- */
/* the story: a monk sealed a hundred dead villains in the book. It stays shut only while its owner, whose name is written in it, is alive.
   The owner, the ronin's master, was cut down by his first pupil, whom the worst of the hundred had whispered to from inside */
const PROLOGUE = [['江戸の初め、一人の僧が、', '死んだ後も人を襲う悪人を', '封じる帖を作った。'], ['代々の持ち主が封じた悪人は、', 'やがて百人になった。', '帖は、持ち主が死ぬと開く。'], ['帖の名は、斬刀帖。', '持ち主が年を取るたびに、', '弟子が名を書き、守ってきた。'], ['ある夜、持ち主が斬られた。', '浪人を育てた師匠だった。', '帖は開き、中は白紙になった。'], ['百人の悪人はよみがえり、', '罪にふさわしい姿になって', '町へ逃げ出した。'], ['師匠が残したのは、二本の刀と、', '赤い布に包んだ二枚の命の札。', '札は、斬られた時の身代わりになる。'], ['師匠を斬った者を探しながら、', '百人をもう一度、帖に封じる。', '浪人の旅が始まった。']];
/* the captions of the opening film, one pair for each picture */
const TALE = [['死んだ後も人を襲う悪人を封じる帖。', '代々の持ち主が、百人を封じてきた。'], ['この斬刀帖は、持ち主が死ぬと開く。', 'だから代々、命をかけて守られてきた。'], ['ある夜、持ち主が何者かに斬られた。', '浪人を育てた、剣の師匠だった。'], ['帖は開き、封じられていた百人の悪人が', 'よみがえり、町へ逃げ出した。'], ['師匠が浪人に残したのは、二本の刀と', '赤い布、そして二枚の命の札だった。'], ['師匠を斬ったのは誰か。百人を斬り、', '帖に封じ直す、浪人の旅が始まる。']];
/* 指南書: everything a player may wonder about, kept out of the fights and the story. The master wrote it.
   [title, four lines, picture]. {cut} and the like become the key or button of the machine in hand */
const GUIDE = [
  ['四つの手', ['一太刀　浴びれば　倒れる。', '相手の次の手を　読め。']],
  ['動きと操作', ['{fwd}詰める　{back}退く。', '同じ向きを　二度押すと　素早く動く。', '{cut}斬る　{parry}弾く　{guard}守る。', '守りは　押している間　続く。'], 'move'],
  ['刀の光', ['振り下ろす直前に　刀が光る。', '白い光は　弾くか　守れ。', '赤い光は　守りを砕く。弾くか　退け。', '光る前に弾くと　隙をさらす。'], 'light'],
  ['間合い', ['相手の武器が　届かぬ所で待て。', '空振りは　大きな隙になる。', '弾いた後と　守った後が　斬り時。', '守る相手には　体ごと　ぶつかれ。'], 'gap'],
  ['寸止め', ['{cut}の後　すぐ{guard}で　刀を止める。', 'つられて弾いた相手に　隙ができる。', '見せたら　すぐに斬れ。', '相手も　同じ手を使ってくる。'], 'feint'],
  ['命の札', ['札は　二枚。命も　二つ。', '斬られるたびに　一枚破れる。', '先に　相手の札を二枚とも破れば勝ち。', '残り一枚どうしは　最後の一太刀。'], 'life'],
  ['日没', ['四十五秒たつと　日が沈む。', '守りは使えず　足場も狭くなる。', 'さらに十五秒で　引き分け。', '二度引き分けると　その勝負は終わる。'], 'dusk'],
  ['親玉', ['十番ごとに　名のある親玉が待つ。', '一度斬られると　本気を出す。', '技も　速さも　変わる。', '負けても　その番から　挑み直せる。'], 'chief'],
  ['勝負のいろいろ', ['勝ち抜き戦　百人の名を封じる旅。', '百人斬り　札は二枚。何人まで斬れるか。', '今日の三番　借りた武器で　日に三番。', '自由稽古　好きな相手と　何度でも。'], 'modes'],
  ['昇段試合', ['ほかの人や　道場の門弟と　戦う。', '先に二本取れば　勝ち。', '勝って点をためると　段位が上がる。', '合言葉を伝えれば　友とも戦える。'], 'net'],
  ['武器と衣装', ['強さが変わるのは　武器だけ。', '武器には　長所と短所がある。', '服を　買えるのは　六文屋だけ。', '持っている品に　装備で　着替える。'], 'wear'],
  ['六文屋', ['町の辻に　荷をひろげる　行商。', '並ぶのは　五つ。三十分で　替わる。', '六兵衛は　話し好き。贈り物も　ある。', '文が　足りねば　勝負で　値引き交渉。'], 'mise'],
  ['チンチロ', ['賽三つを三度まで。二つ揃えば残りが目。', '強い目が勝ち　同じなら親　一二三は負け', '四五六二倍　ゾロ目三倍　ピンゾロ五倍', '続けて勝つと　目吉が　何か　くれる。'], 'dice'],
  ['丁半', ['伏せた　賽二つの　合計を　当てる。', '二で　割り切れれば丁　余れば　半。', '当たれば　賭けた分だけ　ふえる。', '目吉の　顔から　目を　離さぬこと。'], 'chohan'],
  ['おいちょかぶ', ['札二枚を足した　一の位で　勝負。', '九が　一番強い。十は　零と数える。', '一度だけ　もう一枚　引ける。', '同じなら親の勝ち　九で勝てば　二倍。'], 'kabu'],
  ['文のかせぎ方', ['文は　町で使う　お金。', '勝てば多く　無傷で上乗せ　負けても少し', '今日の三番は　毎日　かわる。', '賭場で　ふやす。団子も　ばかにできぬ。'], 'coin'],
  ['斬刀帖', ['封じた名が　赤く記される。', '敵を知る　癖と　倒し方　動きと　所作。', '曲を聴く　聴いた曲を　もう一度。', '帖のいわれ　物語を　読み返す。'], 'book'],
  ['困ったとき', ['音が出ない時は　画面を一度押す。', '音や点滅　ボタンの左右は　設定で。', '勝てない時は　自由稽古と　敵を知る。', '進み具合は　この端末に残る。'], 'help'],
];
const AGAIN = [['百人の悪人を封じ、', '浪人は斬刀帖の持ち主になった。'], ['だがある夜、黒鋼が', '帖を中から破った。'], ['悪人たちが、また町へ逃げ出した。', '浪人は、もう一度刀を取る。']];
/* title, two lines, then where the search for the master's killer stands */
const VOLUMES = [
  ['荒野', '日の沈む野に、', '最初の刃が待っていた。', ['相手は、すでに死んだ者。', '斬るのは、帖に封じるためだ。']], ['水音', '川のほとりで、', '姿の見えない足音が増えていく。', ['師匠を斬ったのは誰か。', '悪人たちは、何かを知っている。']], ['古戦場', '骨はまだ、', '負けたことを知らない。', ['強い師匠が、一太刀で斬られた。', '命の札は、なぜ使わなかったのか。']], ['竹の闇', '風が鳴る。', '斬られた竹が、後から落ちる。', ['師匠を斬って、泣いた男がいる。', 'それは、どんな男なのか。']], ['鳥居道', 'くぐるたびに、', '来た道が消えていた。', ['浪人と同じ構えの男。', '思い当たるのは、兄弟子ひとり。']],
  ['血の月', '帖が重くなった。', '斬った悪人の重さだった。', ['兄弟子は、師匠が死ぬ前に', '突然、家を出ていた。']], ['面の下', '斬った顔が、', '夢の中で名を呼ぶ。', ['兄弟子は、もう人ではないのか。', '答えは、まだ分からない。']], ['変わり身', '同じ顔が、', '同じ手では来ない。', ['帖の中から、人をあやつる。', 'そんな者が、いるのだろうか。']], ['冥府口', '影がひとつ多い。', 'それは、自分の影ではない。', ['この先に、兄弟子がいる。', '聞きたいことが、ひとつある。']], ['夜明け前', '残る悪人は、あと十人。', '鬼の城が燃えている。', ['兄弟子に、師匠を斬らせた声。', '黒鋼だけは、逃がさない。']]];
/* whoever has a name reads it here: it is the last one written in the book */
const ending = () => SAVE.name ? ENDING.map(p => p.map(s => s === '自分の名を書いた。' ? '「' + SAVE.name + '」と書いた。' : s.replace('浪人', SAVE.name))) : ENDING;
const VPLACE = ['waste', 'river', 'grave', 'bamboo', 'torii', 'grave', 'town', 'camp', 'snow', 'castle'];
/* what each tenth opponent leaves behind when they fall */
const LAST = [[['「お前の師匠を斬ったのは、', '俺ではない……。」']], [['「帖の中から、見ていたよ。', 'お前の師匠は、一太刀で斬られた。」']], [['「お前の師匠を斬った男は、', '泣いておったぞ。」']], [['「師匠を斬ったのは、', 'お前と同じ構えの男さ。」']],
  [['「やっと、眠れます。', '私は、誰も殺しておりません。」'], ['この女に、罪はなかった。', '刀を持つ手が、震えていた。']], [['「兄弟子を探しておるのか。', 'もう、人ではないかもな。」']], [['「帖の中から、人の心を', 'あやつる者がおるのだ。」']], [['「師匠を斬った男を', 'あやつったのは、黒鋼さまよ。」']],
  [['とりついた影がはがれ、', '兄弟子の顔が残った。'], ['「やっと、あの声が消えた。', 'すまなかった。」'], ['「師匠は、二枚の命の札を', 'どちらもお前に', '預けていたんだ。」'], ['「強くなったな。', '黒鋼を封じてくれ。」'], ['影は、斬刀帖に封じられた。', '兄弟子は、人として死んだ。']], [['「持ち主のいない帖は、また開く。', '百年でも、待っていてやる。」']]];
/* what the dead did while they lived */
const CRIME = { nobushi: '旅人を　斬り捨てた', kappa: '人を　水に沈めた', gasha: '仲間を　見捨てた', tengu: '子どもを　さらった', kitsune: '人をだまし　奪った', oni: '村を　焼き払った', ashigaru: '味方の米を盗んだ', tsuji: '夜道で人を斬った', neko: '主の命を　奪った', yuki: '旅人を凍えさせた', nyudo: '宿の客を　脅した', musha: '主君を　裏切った', sohei: '弔いの金を奪った', shinobi: '井戸に毒を入れた', okappiki: '無実の者を捕えた', ryukyu: '金で人を　襲った', kusari: '人を縛り　売った', kage: '姿を盗んで生きた', rokuro: '人の秘密を　売った', karakasa: '雨宿りの客を襲った', tsuchi: '借金で人を縛った', rikishi: '賭けで人を　潰した', umibozu: '船を沈めて奪った', maihime: '毒の酒を　注いだ', gantetsu: '門を閉ざし殺した', gensai: '主君と弟を斬った', hakuzo: '味方ごと　焼いた', sayo: '旅人を谷へ誘った', osumi: '主の一家を殺めた', shura: '生き血を　売った', enkai: '寺の宝を　奪った', soju: '人になりすました', kurogane: '数えきれぬ', ittan: '夜道で首を絞めた', jizo: '供え物を　盗んだ', gama: '人を　丸のみにした', karakuri: '客を刻んで見せた', ungai: '人の顔を　奪った' };
const ENDING = [['斬った百人が、すべて', '斬刀帖に戻った。'], ['浪人は、お澄の名だけを消した。', '罪のない人だったから。'], ['だが、持ち主がいなければ、', '帖はまた開いてしまう。'], ['浪人は筆を取り、', '帖の最後の紙に', '自分の名を書いた。'], ['これからは浪人が、', '斬刀帖の持ち主だ。', '師匠がそうだったように。'], ['東の空が、', '少しずつ明るくなっていく。'], ['師匠の赤い布が、', '朝の風になびいた。'], ['浪人は、刀を鞘に納めた。', '斬刀帖は、静かに閉じた。']];
const TRAIT = { ofumi: '一打目を弾いても　二打目が来る', tsukumo: '寸止めで誘い　弾きの隙を斬る', senryo: '固く守り　開いた時に　かみつく', nobushi: 'まっすぐ斬ってくる。基本の相手', kappa: 'すばやく寄り　守りを崩しにくる', gasha: '刀が長く　斬る間をずらしてくる', tengu: '遠くから　跳んで斬りかかる', kitsune: '寸止めで誘う。早まって弾くな', oni: '金棒は　防げない。よく見て弾け', ashigaru: '槍は　体が触れるほど寄れば届かない', tsuji: '構えが短い。先に手を出すな', neko: '跳び回り　短い爪刀で襲う', yuki: 'すべるように退き　拍子を外す', nyudo: '弾いても　すぐ立て直す', musha: '二刀使い。二の太刀まで　気を抜くな', sohei: '薙刀が広い。退いても届く', shinobi: 'クナイを投げる。守りながら寄れ', okappiki: '十手が刀をからめ取る。崩せ', ryukyu: '弾きが得意。寸止めで誘え', kusari: '守ると鎖で引かれる。弾け', kage: '見覚えのある　構えをしている', rokuro: '首が伸びて　遠くから斬ってくる', karakasa: '一本足で　軽々と跳んで斬る', tsuchi: '二の太刀まで　すばやく続く', rikishi: '守れば　体ごとぶつかってくる', umibozu: '錨は　防げない。遅いが重い', maihime: '扇で弾き　舞うように斬り返す', gantetsu: '門の閂は　防げない。よく見て弾け', gensai: '二つの月が　続けて落ちてくる', hakuzo: '骨の腕が　遠くまで伸びてくる', sayo: '離れれば狐火　寄れば惑わす', osumi: 'おのれからは　ほとんど斬らない', shura: '四本の腕で　続けて砕きにくる', enkai: '経を身にまとい　広く薙ぎ払う', soju: '一本取ると　面も武器も変わる', kurogane: '帖の主。守りごと　喰い破る', ittan: '宙を漂い　ふわりと寄って斬る', jizo: '石のように　守りが固い。崩せ', gama: '守ると　舌で引かれる。弾け', karakuri: '拍子が　読めない。光を待て', ungai: '弾いて返す。寸止めで　誘え' };
/* 図鑑: 間合い, 足の速さ, 振りの速さ (1..5), how it fights, how to beat it */
const NOTE = {
  senryo: [2, 2, 2, '守りが固く　体当たりで　崩してくる。', '守るな。振りの後の　長い隙を斬れ。'], tsukumo: [3, 3, 3, '寸止めで　弾くのを　誘ってくる。', '光るまで　待って弾け。'], ofumi: [4, 4, 3, '天秤棒の　両端で　二度打ってくる。', '二打とも　弾いて斬れ。'],
  nobushi: [3, 3, 3, '真正面から　斬ってくる。', '光ったら弾いて　斬り返せ。'], kappa: [2, 4, 3, '近い間合いで　体ごと崩しに来る。', '守らず　寄る所を斬れ。'],
  gasha: [4, 2, 2, '長い刀を　ためてから振る。', '光るまで　弾くのを待て。'], tengu: [3, 4, 3, '遠い間合いから　跳んで斬る。', '跳んだら　着地に合わせて弾け。'],
  kitsune: [3, 4, 3, '寸止めで　弾きを誘う。', '光を見てから　弾け。'], oni: [4, 3, 2, '守りを砕き　続けて振り下ろす。', '守るな。一撃ずつ弾け。'],
  ashigaru: [5, 2, 2, '槍で　遠い間合いから突く。', '体が触れるほど　寄って斬れ。'], tsuji: [3, 3, 5, '待ち構え　一瞬で斬る。', '空振りさせて　隙を斬れ。'],
  neko: [1, 5, 4, '近い間合いへ　跳び込む。', '離れて　跳び込みを弾け。'], yuki: [3, 3, 3, '退いて　拍子を外す。', '壁ぎわまで　追い詰めろ。'],
  nyudo: [4, 1, 1, '弾かれても　すぐ立て直す。', '弾いたら　迷わず斬れ。'], musha: [3, 3, 3, '二本の刀で　続けて斬る。', '二本とも　弾いて斬れ。'],
  sohei: [4, 2, 2, '薙刀で　広く薙ぎ払う。', '退くな。光ったら弾け。'], shinobi: [1, 5, 4, '遠くから　クナイを投げる。', '投げた後に　間合いを詰めろ。'],
  okappiki: [2, 4, 3, '守って刀をからめ　斬り返す。', '守っていたら　体で崩せ。'], ryukyu: [2, 4, 3, '弾いて　すばやく突き返す。', '寸止めで　弾きを誘え。'],
  kusari: [5, 3, 1, '鎖で　守る相手を引き寄せる。', '弾けば　逆に引き寄せられる。'], kage: [3, 4, 3, 'おのれと　同じ武器を使う。', 'いつもの自分を　裏切れ。'],
  rokuro: [5, 2, 2, '首を伸ばし　遠くから斬る。', '弾いてから　懐へ踏み込め。'], karakasa: [3, 5, 3, '一本足で跳び　間合いを乱す。', '跳んだら　光を待って弾け。'], tsuchi: [3, 4, 3, '二本の刀で　続けて斬る。', '二の太刀まで　弾き切れ。'],
  rikishi: [2, 3, 3, '重い体で　守りを崩しに来る。', '守らず　寄る所を斬れ。'], umibozu: [4, 1, 1, '錨で　守りごと打ち砕く。', '守るな。遅い一撃を弾け。'], maihime: [2, 4, 3, '扇で弾き　すぐに返してくる。', '寸止めで　弾きを誘え。'],
  gantetsu: [4, 3, 2, '門の閂で　守りを砕く。', '守るな。一撃ずつ弾け。'], gensai: [3, 3, 3, '二刀で続けて斬り　本気で跳ぶ。', '二本とも　弾いて斬れ。'], hakuzo: [5, 2, 2, '折りたたんだ腕を　長く伸ばす。', '伸びた腕を弾き　懐へ入れ。'],
  sayo: [3, 4, 3, '離れると　狐火を放つ。', '狐火は弾き　寄って斬れ。'], osumi: [3, 2, 3, '待ち受けて　弾き返す。', '寸止めで　弾きを誘え。'], shura: [4, 3, 2, '六本の腕で　砕き続ける。', '守るな。最後まで弾け。'],
  enkai: [5, 2, 2, '広く薙ぎ　本気で守りも砕く。', '退くな。光ったら弾け。'], soju: [3, 3, 3, '二刀から　鎖鎌に持ち替える。', '二本目からは　守るな。'], kurogane: [5, 3, 2, '守りを砕き　本気で跳び込む。', '光を待ち　一撃ずつ弾け。'], ittan: [3, 4, 3, '宙を漂い　拍子を外して斬る。', '布に惑うな。光ったら弾け。'],
  jizo: [4, 1, 2, '石の体で　守りを固める。', '体で崩せ。起きるのは遅い。'], gama: [5, 2, 1, '刀を握った舌で　引き寄せる。', '守るな。舌を弾いて　寄れ。'],
  karakuri: [3, 3, 3, '止まっては動き　拍子を外す。', '動きを見ず　光を見て弾け。'], ungai: [3, 4, 3, '弾いて　そのまま返してくる。', '寸止めで　弾きを誘え。'] };
/* the people of 六文屋 are no villains: they stand after the hundred, with their work in place of a crime, and are known once fought */
const WORK = { senryo: '六文屋の　金庫番', tsukumo: '六文屋の　番頭', ofumi: '六兵衛の　娘' }, knows = t => FOES[t].shop ? FOES[t].id in SAVE.staff : SAVE.met.includes(t);
/* every tenth opponent has a name of their own */
const CHIEF = ['門守りの岩鉄', '二つ月の玄斎', '骨大将の白蔵', '惑い火の小夜', '細雪のお澄', '血吸いの朱羅', '経読みの円海', '面隠しの宗十', '名無しの影', '夜喰いの黒鋼'];
/* what to do about the way you just lost. Anything not listed is answered with the opponent's own weak point */
/* songs to listen to: [song, foe (null: none, -1: after the hundredth), title, a word about it, volume that has to be reached] */
const TUNES = [
  ['title', null, '斬刀帖', '題名の曲。師匠に習った　節回し。'],
  ['boss', null, '八人目', '百人斬りの曲。息をつく間もない。'],
  ['fight', null, '辻の風', '一の巻の道中。刀の音が響く。'],
  ['gantetsu', 24, '閂', '門が動く。鉄の足音が　迫る。'],
  ['road2', null, '川音', '流れの下から　足音がする。', 1],
  ['gensai', 25, '二つ月', '同じ節が　遅れて追ってくる。'],
  ['road3', null, '破れ旗', '負けを知らぬ者の　行進。', 2],
  ['hakuzo', 26, '骨の行軍', '骨になっても　足並みはそろう。'],
  ['road4', null, '竹の闇', 'うつろな竹が　暗がりで鳴る。', 3],
  ['sayo', 27, '狐の足', '六つ数えて　踊りだす。'],
  ['road5', null, '雪の鳥居', 'くぐるたび　鐘がひとつ。', 4],
  ['osumi', 28, '吹雪', '冷たい鐘と　吹きつける雪。'],
  ['road6', null, '血の月', '月が赤い夜は　足が急ぐ。', 5],
  ['shura', 29, '六つ腕', '六本の腕で　打ち鳴らす。'],
  ['road7', null, '面の下', '問う声に　別の声が答える。', 6],
  ['enkai', 30, '木魚', '経を読む声は　途切れない。'],
  ['road8', null, '早変わり', '屋根の上を　足音が走る。', 7],
  ['soju', 31, '面替え', '拍子木が鳴れば　顔が変わる。'],
  ['road9', null, '冥府口', '重い何かが　後をついてくる。', 8],
  ['kage', 17, '同門', 'どこかで　聞いた節がする。'],
  ['road10', null, '夜明け前', '題名の節が　走りだす。', 9],
  ['kurogane', 32, '夜喰い', '夜そのものが　駆けてくる。'],
  ['dawn', -1, '夜明け', '百の名が　帖に戻った朝。'],
  ['machi', null, '夕町', '町の曲。灯がともり　下駄が鳴る。'],
  ['mise', null, '六文の客', '六文屋の曲。狸は　急がない。'],
  ['toba', null, '丁か半か', '賭場の曲。だれもが　振り返る。'],
  ['kaji', null, '相槌', '鍛冶屋の曲。二つの槌が　鳴る。'],
  ['chaya', null, '湯の音', '茶屋の曲。釜の火は　とろ火で。'],
  ['shitate', null, '八つの手', '仕立屋の曲。機の音が　三つずつ。']];
const ADVICE = { def: '光る前に弾くな。光を見てからだ。', haste: '光って　ひと呼吸おいて弾け。', fool: '振り上げに釣られるな。光を待て。', two: '一撃で終わらぬ。続けて弾け。', short: '弾いたら　一歩寄って斬れ。', let: '刀が振り切られるまで　守れ。', wind: '先に振るな。隙を待って斬れ。', rec: '届く所まで　寄ってから振れ。', stag: '弾き返されたら　また弾け。', brk: '守り続けず　弾きも使え。', bind: '守り続けず　弾きも使え。', dash: '踏み込みは　隙を見てからだ。', step: '光が見えたら　足を止めて弾け。', back: '歩いて退くな。二度押しで跳べ。', hop: '跳び退く先まで　届く。弾け。', feint: '寸止めは　離れて見せよ。', air: '投げる構えを見たら　守れ。', late: '光が見えたら　迷わず弾け。' };
/* what each tenth opponent says before the fight */
const BOAST = [['その帖の匂い　覚えておるぞ。', '守れるものなら　守ってみよ。'], ['二刀の前に　立つか。', '一枚目で死ねるなら　幸せよ。'], ['帖の中でも　戦っていた。', 'いくさは　まだ終わらぬ。'], ['この光は　まことか　嘘か。', '見抜けたら　通してあげる。'], ['急がなくて　よいのです。', 'わたしは　逃げませぬゆえ。'], ['帖が　重くなったろう。', 'おれの罪も　背負ってみろ。'], ['斬った数だけ　経を読もう。', 'おぬしの分も　用意がある。'], ['この面の下が　見たいか。', '見た者は　みな斬った。'], ['お前の手は　すべて知っている。', '同じ師匠に　学んだ手だ。'], ['よくぞ　九十九を集めた。', 'その帖ごと　喰ろうてやる。']];
const MARK = ['野', '河', '骸', '天', '狐', '鬼', '足', '辻', '猫', '雪', '入', '鎧', '僧', '忍', '岡', '琉', '鎖', '影', '首', '傘', '蛛', '力', '海', '舞', '岩', '玄', '蔵', '夜', '澄', '朱', '円', '面', '鋼', '布', '地', '蝦', '絡', '鏡'];


/* ---------- input ---------- */
let TOUCH = matchMedia('(pointer: coarse)').matches, held = 0;
const KEYBITS = { ArrowLeft: 1, KeyA: 1, ArrowRight: 2, KeyD: 2, KeyZ: 4, KeyJ: 4, KeyC: 8, KeyL: 8, ArrowDown: 8, KeyS: 8, KeyX: 16, KeyK: 16 };
const KEYNAV = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Enter: 'ok', Space: 'ok', KeyZ: 'ok', KeyJ: 'ok', Escape: 'back', Backspace: 'back', KeyX: 'back', KeyP: 'pause' };
/* tapped: presses shorter than one frame still count once */
let tapped = 0, kb = 0, tb = 0, gb = 0, gprev = 0;
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const b = KEYBITS[e.code], n = KEYNAV[e.code]; if (e.target === pz && n === 'ok') return;
  if (b || n || /^(Digit|Numpad)\d$/.test(e.code)) e.preventDefault(); else return;
  if (TOUCH && !e.repeat) { TOUCH = false; layout() }
  if (b) { kb |= b; if (!e.repeat) tapped |= b } if (e.repeat && n !== 'up' && n !== 'down') return;
  const d = e.code.match(/(\d)$/); press(d ? d[1] : n);
});
addEventListener('keyup', e => { kb &= ~(KEYBITS[e.code] || 0) });
addEventListener('blur', () => { kb = tb = 0; if (cur && cur.duel && !cur.duel.rb && !cur.menu) pause() });
document.addEventListener('visibilitychange', () => { document.hidden ? SND.sleep() : SND.wake(); if (document.hidden && cur && cur.duel && !cur.duel.rb && !cur.menu) pause() });
const fingers = new Map(), bitOf = el => { const k = el && el.closest && el.closest('.b'); return k ? { left: 1, right: 2, cut: 4, guard: 8, parry: 16 }[k.dataset.b] || 0 : 0 };
function touchBits() { tb = 0; for (const b of fingers.values()) tb |= b; pad.querySelectorAll('.b').forEach(el => el.classList.toggle('dn', !!(tb & bitOf(el)))) }
pad.addEventListener('pointerdown', e => { e.preventDefault(); try { e.target.releasePointerCapture(e.pointerId) } catch (x) {} const b = bitOf(e.target); tapped |= b; fingers.set(e.pointerId, b); touchBits() });
addEventListener('pointermove', e => { if (!fingers.has(e.pointerId)) return; const b = bitOf(document.elementFromPoint(e.clientX, e.clientY)), was = fingers.get(e.pointerId); if ((was & 3 || was === 0) && b & 3 && b !== was) { fingers.set(e.pointerId, b); touchBits() } });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (fingers.delete(e.pointerId)) touchBits() });
let hits = [];
/* rep: keeps firing while the finger stays down */
let holding = null, finger = false;      // finger: the last press on the screen was a touch, not a mouse
const hit = (x, y, w, h, fn, rep) => hits.push({ x, y, w, h, fn, rep });
for (const t of ['pointerup', 'pointercancel', 'blur']) addEventListener(t, () => { holding = null });
cv.addEventListener('pointerdown', e => {
  finger = e.pointerType === 'touch'; e.preventDefault(); cv.focus({ preventScroll: true }); if (e.pointerType === 'touch' && !TOUCH) { TOUCH = true; layout() }
  if (nextScr) return;      // the screen is changing: a second quick tap must not press the same button again
  const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * VW, y = (e.clientY - r.top) / r.height * VH;
  for (let i = hits.length - 1; i >= 0; i--) { const h = hits[i]; if (x >= h.x && x < h.x + h.w && y >= h.y && y < h.y + h.h) { if (h.rep) holding = { fn: h.fn, t: 0 }; h.fn(); return } }
  if (!(cur.duel && !cur.menu)) press('tap');
});
for (const t of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(t, () => SND.init(), { capture: true, passive: true });
addEventListener('contextmenu', e => e.preventDefault());
pz.addEventListener('click', () => { pause(); cv.focus({ preventScroll: true }) });
function pads() {
  gb = 0; let nav = 0; const ps = navigator.getGamepads ? navigator.getGamepads() : [];
  for (const p of ps) if (p && p.connected) { const b = i => p.buttons[i] && p.buttons[i].pressed, x = p.axes[0] || 0, y = p.axes[1] || 0; if (b(14) || x < -.5) gb |= 1; if (b(15) || x > .5) gb |= 2; if (b(0) || b(2)) gb |= 4; if (b(4) || b(5) || b(3)) gb |= 8; if (b(1)) gb |= 16; if (b(12) || y < -.5) nav |= 32; if (b(13) || y > .5) nav |= 64; if (b(9)) nav |= 128; break }
  const all = gb | nav, dn = all & ~gprev; gprev = all; if (dn) { SND.init(); [[32, 'up'], [64, 'down'], [1, 'left'], [2, 'right'], [4, 'ok'], [16, 'back'], [128, 'pause']].forEach(([b, k]) => dn & b && press(k)) }
}
const keyName = k => TOUCH ? { cut: '斬', parry: '弾', guard: '守', fwd: '▶', back: '◀' }[k] : { cut: 'Z', parry: 'X', guard: 'C', fwd: '→', back: '←' }[k];

/* ---------- screen handling ---------- */
let cur = null, nextScr = null, wipe = 0, T = 0;
function go(s) { nextScr = s; wipe = 1 }
function swap() { holding = null; cur = nextScr; nextScr = null; T = 0; hits = []; if (cur.enter) cur.enter(); SND.air(airOf(cur.duel)); layout() }
/* what is to be heard at a place besides the fight itself */
const airOf = d => { if (!d || !d.place) return ''; const [n, w] = d.place.split('#'); return [w === 'rain' || w === 'sun' || w === 'storm' || w === 'snow' ? w : n === 'snow' ? 'snow' : '', n === 'river' ? 'river' : '', n === 'castle' && (!w || w === 'night') ? 'fire' : '', (w === 'night' || w === 'lamp' || !w && d.view === 'moon') && !/^(snow|castle|dojo)$/.test(n) ? 'night' : ''].filter(Boolean).join('+') };
function press(k) {
  if (!cur || !k || nextScr) return;
  if (cur.duel && !cur.menu) { if (k === 'pause' || k === 'back' && !(kb & 16) && !(gb & 16)) pause(); return }
  if (cur.menu) { if (k !== 'tap') cur.menu.key(k); return }
  cur.key && cur.key(k);
}
class Menu {
  constructor(items, o = {}) { Object.assign(this, { items, sel: 0, armed: -1, x: 176, y: 40, dy: 21, w: 136 }, o) }
  pick(i) { const it = this.items[i]; this.sel = i; if (!it.go || this.wait && T < this.wait) return; SND.play('ok'); it.go() }
  /* on a phone a tap on any other item only points at it; a tap on the red one decides. An on/off switch needs one */
  tap(i) {
    if (!finger || this.items[i].one || this.sel === i) { this.armed = -1; this.pick(i); return }
    this.armed = this.sel = i; SND.play('move');
  }
  key(k) {
    if (this.wait && T < this.wait) return; this.armed = -1; const n = this.items.length; if (k === 'up' || k === 'down') { this.sel = (this.sel + (k === 'up' ? n - 1 : 1)) % n; SND.play('move'); const t = this.items[this.sel].t; $('say').textContent = typeof t === 'function' ? t() : t }
    else if (k === 'ok') this.pick(this.sel); else if ((k === 'left' || k === 'right') && this.items[this.sel].adj) { this.items[this.sel].adj(k === 'left' ? -1 : 1); SND.play('move') } else if ((k === 'back' || k === 'pause') && this.back) { SND.play('no'); this.back() }
  }
  draw(g) { rect(g, R_, this.x - 6, this.y + this.sel * this.dy - (this.dy < 17 ? 0 : 1), this.w, Math.min(20, this.dy < 17 ? Math.max(16, this.dy) : this.dy + 1)); this.items.forEach((it, i) => { const y = this.y + i * this.dy, on = i === this.sel, s = typeof it.t === 'function' ? it.t() : it.t; text(g, s, this.x, y, on ? W_ : L_); hit(this.x - 6, y - 2, this.w, this.dy, () => this.tap(i)); if (on && TOUCH && !it.one && T % 40 < 26 && !(it.adj && s.includes('▶'))) text(g, '▶', this.x + this.w - 15, y, W_);
    /* a phone has no left and right keys: the two arrows are buttons. Everything left of ◀ and right of ▶ counts too */
    const l = it.adj ? s.indexOf('◀') : -1, r = s.indexOf('▶'); if (l < 0 || r < 0) return;
    const at = n => this.x + textMask(s.slice(0, n) || ' ', W_, JP, 16).width, x0 = this.x - 6, x1 = x0 + this.w, turn = d => () => { this.sel = i; this.armed = -1; it.adj(d); SND.play('move') };
    hit(x0, y - 2, at(l) + 18 - x0, this.dy, turn(-1), 1); hit(at(r) - 10, y - 2, x1 - at(r) + 10, this.dy, turn(1), 1) }) }
}
const frame = (g, x, y, w, h) => { rect(g, K, x, y, w, h); rect(g, W_, x + 2, y + 2, w - 4, 1); rect(g, W_, x + 2, y + h - 3, w - 4, 1); rect(g, W_, x + 2, y + 2, 1, h - 4); rect(g, W_, x + w - 3, y + 2, 1, h - 4) };
const menuScreen = (title, items, back, extra, o = {}) => { const m = new Menu(items, { back, ...o }); return { menu: m, draw(g) { rect(g, K, 0, 0, VW, VH); extra && extra(g, m); if (title) { text(g, title, 12, 6, W_); rect(g, R_, 0, 26, VW, 2) } m.draw(g); if (back) backMark(g, back) } } };
function backMark(g, fn) { text(g, 'もどる', 312, 6, L_, { a: 1 }); hit(256, 0, 64, 26, () => { SND.play('no'); fn() }) }

/* ---------- power on, maker's logo ---------- */
/* browsers stay silent until the first press, so the cartridge waits for its power switch */
const Boot = { on: 0, enter() { SND.music(null); this.on = 0 }, tick() { if (this.on && (SND.ready && T - this.on > 6 || T - this.on > 110)) { if (!nextScr) go(Logo) } }, key() { if (!this.on) this.on = T || 1 }, draw(g) {
  rect(g, K, 0, 0, VW, VH); rect(g, L_, 146, 62, 28, 28); rect(g, K, 148, 64, 24, 24); discB(g, R_, 160, 76, T % 60 < 40 ? 7 : 5); text(g, 'POWER ON', 160, 104, W_, { a: .5, f: EN }); if (T % 60 < 40) text(g, TOUCH ? '画面を押してください' : '何かキーを押してください', 160, 122, L_, { a: .5 }) } };
/* HIKAGE: a red sun crosses over the letters and their shadow swings round beneath them */
const Logo = { enter() { SND.music(null) }, tick() { if (T === 24) SND.play('logo'); if (T > 190 && !nextScr) go(Movie) }, key() { if (T > 24) go(Movie) }, draw(g) {
  rect(g, K, 0, 0, VW, VH); if (T < 16) return; const u = Math.min(1, (T - 16) / 74), e = 1 - (1 - u) * (1 - u), sx = 40 + e * 172, sy = 62 - Math.sin(e * Math.PI * .8) * 34, z = 4, w = 48 * z, x0 = 160 - w / 2, base = 100;
  const m = textMask('HIKAGE', W_, EN, 8), q = Logo.px || (Logo.px = m.getContext('2d').getImageData(0, 0, m.width, m.height)); if (!document.fonts || document.fonts.check('8px "Press Start 2P"')) {} else Logo.px = null;
  discB(g, R_, Math.round(sx), Math.round(sy), 13);
  const slant = (160 - sx) / 60; g.fillStyle = PAL[L_];
  for (let y = 0; y < 8 * z; y++) for (let x = 0; x < w; x++) { const py = 7 - Math.floor(y / z), px = Math.floor(x / z); if (q.data[(py * q.width + px) * 4 + 3] && (1 - y / 40) * u > dith(x, y)) g.fillRect(Math.round(x0 + x + slant * y), base + 2 + y, 1, 1) }
  g.save(); g.beginPath(); g.rect(0, 0, sx + 60 + (u === 1 ? 200 : 0), VH); g.clip(); text(g, 'HIKAGE', 160, base - 8 * z, W_, { a: .5, z, f: EN }); g.restore();
  if (T > 104) text(g, 'PRESENTS', 160, 150, L_, { a: .5, f: EN });
} };

/* ---------- title ---------- */
/* the ronin before the setting sun: there his red scarf is drawn longer and shaded, or it would melt into the red behind it */
const sunlit = (pose, t, mode = 0) => { AGAINST = 1; try { return sprite('ronin', pose, Math.floor(t / 9) % 4, 1, 0, 0, mode) } finally { AGAINST = 0 } };
function titleArt(g, t, big, dx = 0) {
  rect(g, K, 0, 0, VW, VH); const at = dx ? 'side' : 'c'; if (!titleArt[at]) { const c = mk(VW, VH), q = c.getContext('2d'); shade(q, 0, 60, VW, VH, (x, y) => (y - 60) / 120 * .36); discB(q, R_, 160, 104, 54, j => j > 14 && (j - 14) % 8 < Math.min(4, (j - 8) / 8)); if (!dx) { shade(q, 0, 48, VW, VH, (x, y) => (y - 60) / 120 * .36); discB(q, R_, 160, 140, 56, j => j > -26 && (j + 26) % 8 < Math.min(4, (j + 32) / 8)) }      // low and wide, half behind the hill: its top stays clear of the letters over it
     ridge(q, D_, 146, 5, 23, VH); polyB(q, K, [[0, 164], [70, 152], [128, 141], [192, 141], [250, 153], [320, 163], [320, 180], [0, 180]]);
    for (const [x, y, w] of [[100, 92, 62], [168, 78, 66], [28, 70, 40], [250, 100, 48]]) for (let j = 0; j < 3; j++) rect(q, j === 1 ? K : D_, x + [6, 0, 14][j], y + j, w - [15, 0, 34][j], 1);      // thin cloud across the sun
    const H = x => x < 70 ? 164 - x * .171 : x < 128 ? 152 - (x - 70) * .19 : x < 192 ? 141 : x < 250 ? 141 + (x - 192) * .207 : 153 + (x - 250) * .143, r = seeded(31); for (let i = 0; i < 90; i++) { const x = r() * 318, h = 2 + r() * 5, l = r() * 3; if (x > 134 && x < 184) continue; for (let v = 0; v < h; v++) rect(q, K, x + l * (v / h) ** 2, H(x) - v, 1, 1); if (i % 6 === 0) { rect(q, K, x + l, H(x) - h - 4, 1, 5); rect(q, L_, x + l + 1, H(x) - h - 5, 1, 3) } }      // pampas grass on the hill, none where he stands
    titleArt[at] = c }
  g.drawImage(titleArt[at], dx, 0); for (let i = 0; i < 16; i++) { const x = (i * 53 - t * (.3 + i % 3 * .15) + 9600) % 340 - 10, y = (i * 37 + t * .22) % 178; rect(g, i % 4 ? D_ : R_, x, y, 2, 1) }
  if (big) { const s = sunlit('win0', t); for (const [x, y] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const k = sunlit('win0', t, 1); g.drawImage(k.c, 160 - k.ox + x, 142 - k.oy + y) } g.drawImage(s.c, 160 - s.ox, 142 - s.oy) }
}
/* ---------- the opening film ---------- */
/* six silent pictures between the maker's logo and the title. Every still part is painted once, before the first frame.
   The last picture is the title screen itself, so the film ends inside it without a cut */
const Movie = (() => {
  const LEN = [350, 300, 370, 290, 300, 390], AT = LEN.map((_, i) => LEN.slice(0, i).reduce((a, b) => a + b, 0)), END = AT[5] + LEN[5], KEPT = {};
  const kept = (n, fn) => { if (!KEPT[n]) { const c = mk(VW, VH); fn(c.getContext('2d')); KEPT[n] = c } return KEPT[n] };
  const poly = (g, c, ...p) => polyB(g, c, p), lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  /* darkness in eight steps, laid over the picture as dots */
  const veil = (g, a) => { const n = Math.round(lim(a) * 8); if (n) g.drawImage(kept('v' + n, q => { for (let y = 0; y < VH; y++) for (let x = 0; x < VW; x++) if (dith(x, y) < n / 8) rect(q, K, x, y, 1, 1) }), 0, 0) };
  const glow = (cx, cy, r, a, base = 0) => (x, y) => base + a * Math.max(0, 1 - Math.hypot(x - cx, (y - cy) * 1.15) / r);
  const flame = (g, x, y, t, red) => { const h = 6 + [0, 1, 2, 1][Math.floor(t / 6) % 4]; rect(g, red ? R_ : W_, x - 1, y - h, 3, h); rect(g, red ? R_ : W_, x - 2, y - 4, 5, 3); rect(g, red ? W_ : L_, x, y - h - 2, 1, 2) };
  /* an open book seen from the front, s = half its width */
  const book = (g, x, y, s, blank) => g.drawImage(kept('book' + s + !!blank, q => paper(q, 160, 126, s, blank)), x - 160, y - 126);
  const paper = (g, x, y, s, blank) => {
    const h = Math.round(s * .5); poly(g, K, [x - s - 3, y - h - 1], [x, y - h + 5], [x + s + 3, y - h - 1], [x + s + 3, y + 5], [x, y + 11], [x - s - 3, y + 5]); poly(g, R_, [x - s - 2, y - h + 2], [x + s + 2, y - h + 2], [x + s + 2, y + 4], [x, y + 9], [x - s - 2, y + 4]);
    poly(g, W_, [x - s, y - h], [x - 1, y - h + 5], [x - 1, y + 7], [x - s, y + 2]); poly(g, W_, [x + s, y - h], [x + 1, y - h + 5], [x + 1, y + 7], [x + s, y + 2]); rect(g, L_, x - 1, y - h + 5, 2, 12);
    if (!blank) for (let i = 5; i < s - 2; i += 5) for (const d of [-1, 1]) { const k = Math.round((s - i) / s * 5); for (let j = 2; j < h - 1; j++) if ((j * 7 + i * 3) % 5) rect(g, K, x + d * i, y - h + k + j, 2, 1) }
  };
  const NAMES = '野河骸天狐鬼足辻猫雪入鎧僧忍岡琉鎖影傘蛛力海舞岩';
  /* a paper charm and a sword, larger than they ever are in a fight */
  const charm = (g, x, y) => { rect(g, K, x - 13, y - 21, 26, 42); rect(g, W_, x - 12, y - 20, 24, 40); rect(g, R_, x - 9, y - 17, 18, 3); rect(g, R_, x - 9, y + 14, 18, 3); text(g, '命', x, y - 9, K, { a: .5 }) };
  const blade = (g, x0, y0, x1, y1) => {
    const n = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / n, uy = (y1 - y0) / n, q = new Pix(VW, VH), at = k => [x0 + ux * k, y0 + uy * k - Math.sin(k / n * Math.PI) * 5];
    for (const [r, c] of [[3.4, K], [1.6, L_]]) for (let k = 0; k < n; k++) { const [x, y] = at(k); q.disc(x, y, k > n - 8 ? r * .7 : r, c) } for (let k = 46; k < n - 3; k++) { const [x, y] = at(k); q.set(x, y - 1, W_); q.set(x, y, W_) }
    for (let k = 0; k < 40; k++) { const [x, y] = at(k); q.disc(x, y, 2.8, k % 8 < 4 ? D_ : W_) } { const [x, y] = at(43); q.line(x - uy * 7, y + ux * 7, x + uy * 7, y - ux * 7, K, 2.4); q.line(x - uy * 6, y + ux * 6, x + uy * 6, y - ux * 6, R_, 1.2) } g.drawImage(q.canvas(), 0, 0);
  };
  const bg = [
    () => kept('temple', q => {      // a round window, the moon behind it
      shade(q, 0, 0, VW, VH, glow(160, 126, 150, .34, .02)); discB(q, K, 160, 66, 50); discB(q, L_, 160, 66, 47); discB(q, W_, 178, 52, 17); for (const x of [128, 160, 192]) rect(q, K, x - 1, 16, 2, 100); for (const y of [44, 72]) rect(q, K, 112, y, 96, 2);
      rect(q, K, 0, 112, VW, 68); shade(q, 0, 114, VW, VH, glow(160, 118, 120, .5, .04)); for (let i = -9; i < 10; i++) for (let y = 114; y < VH; y++) rect(q, K, 160 + i * (22 + (y - 114) * .6), y, 1, 1); rect(q, L_, 0, 113, VW, 1) }),
    () => kept('altar', q => {      // the closed book, tied, over a shelf of candles
      shade(q, 0, 0, VW, VH, glow(160, 62, 120, .3, .01)); poly(q, K, [120, 24], [200, 24], [200, 98], [120, 98]); rect(q, D_, 122, 26, 76, 70); rect(q, K, 126, 26, 1, 70); for (const y of [34, 50, 66, 82]) rect(q, L_, 122, y, 4, 1); rect(q, K, 150, 30, 24, 62); rect(q, W_, 151, 31, 22, 60);
      ['斬', '刀', '帖'].forEach((c, i) => text(q, c, 162, 33 + i * 19, K, { a: .5 })); for (const d of [0, 1]) for (let i = 0; i < 74; i++) if (i % 4 < 3) rect(q, R_, d ? 197 - i : 121 + i, 25 + i * .96, 3, 2);
      rect(q, L_, 0, 126, VW, 1); shade(q, 0, 127, VW, VH, () => .16) }),
    () => kept('house', q => {      // paper doors, lit from within
      rect(q, K, 0, 0, VW, VH); for (let i = 0; i < 4; i++) { const x = 32 + i * 64; shade(q, x + 3, 30, x + 61, 104, (a, b) => 1.02 - Math.hypot(a - 160, b - 84) / 330); for (let k = 1; k < 4; k++) rect(q, D_, x + 3 + k * 14.5, 30, 1, 74); for (let k = 1; k < 5; k++) rect(q, D_, x + 3, 30 + k * 15, 58, 1); rect(q, D_, x + 3, 106, 58, 18) }
      rect(q, D_, 0, 22, VW, 3); rect(q, D_, 0, 128, VW, 1); shade(q, 0, 129, VW, VH, () => .2) }),
    () => kept('scatter', q => { shade(q, 0, 0, VW, VH, (x, y) => .02 + y / VH * .3); discB(q, R_, 160, 78, 56); ridge(q, K, 132, 5, 23, VH) }),
    () => kept('relics', q => { shade(q, 0, 0, VW, VH, glow(160, 84, 170, .4, .02)); for (let i = -9; i < 10; i++) for (let y = 14; y < VH; y++) rect(q, K, 160 + i * (22 + (y - 14) * .3), y, 1, 1);
      q.save(); poly(q, K, [62, 96], [92, 66], [142, 78], [196, 62], [252, 82], [262, 104], [214, 120], [150, 112], [96, 122]); poly(q, R_, [65, 96], [93, 69], [142, 81], [196, 65], [249, 84], [258, 103], [213, 117], [150, 109], [97, 119]); for (const [a, b, c, d] of [[96, 74, 116, 112], [150, 84, 160, 106], [204, 70, 196, 112], [232, 84, 226, 108]]) { const n = 40; for (let i = 0; i < n; i++) rect(q, K, a + (c - a) * i / n, b + (d - b) * i / n, i % 9 < 7 ? 1 : 2, 1) } q.restore();
      blade(q, 60, 112, 246, 54); blade(q, 258, 112, 74, 54) }),
  ];
  /* the monk at prayer, seen against his window */
  const monk = n => kept('monk' + n, q => { const b = new Pix(VW, VH); b.disc(160, 75, 7.5, K); b.cap(160, 82, 160, 90, 4, 9, K); b.poly([[150, 86], [170, 86], [180, 108], [188, 117], [132, 117], [140, 108]], K); b.line(158, 80, 162, 80, K, 1); const c = b.canvas(); q.drawImage(c, 0, 0);
    rect(q, W_, 152, 74, 1, 5); rect(q, W_, 141, 104, 1, 6); rect(q, W_, 146, 93, 1, 7); q.globalCompositeOperation = 'destination-out'; for (let y = 60; y < 120; y++) for (let x = 120; x < 200; x++) if (dith(x, y) < n / 8) q.fillRect(x, y, 1, 1) });
  const master = (g, pose, x, y) => { const s = sprite('ronin', pose, 0, 1, 0, 0, 1, [0, 5, 0, 0, 9, 0, 0]); g.drawImage(s.c, x - s.ox, y - s.oy) };
  /* who leaps out, in which stance (the one whose shadow tells who it is), the place in the air where each is seen, and when. Four are in the air at a time, one to a corner */
  const FLED = [['tengu', 'idle0', 96, 80], ['oni', 'idle0', 250, 125], ['karakasa', 'act0', 206, 86], ['kitsune', 'act0', 58, 124], ['kappa', 'idle0', 104, 80], ['rokuro', 'act0', 254, 124], ['neko', 'idle0', 220, 78], ['gasha', 'act0', 58, 124], ['yuki', 'idle0', 100, 80], ['shinobi', 'act0', 254, 124]].map((a, i) => [...a, i * 16]), AIR = 64;
  /* a shadow with a thin light edge, and only the palest marks of the face and dress left inside it */
  const shadowed = (id, pose, wv, dir) => { const key = 'fled' + id + pose + wv + dir; if (KEPT[key]) return KEPT[key]; const s = sprite(id, pose, wv, dir, 0, 0), w = s.c.width, h = s.c.height, c = mk(w + 2, h + 2), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(s.c, 1, 1);
    const im = g.getImageData(0, 0, w + 2, h + 2), a = im.data, src = a.slice(), rgb = k => [1, 3, 5].map(i => parseInt(PAL[k].slice(i, i + 2), 16)), pale = rgb(W_), set = (i, k) => { const q = rgb(k); a[i] = q[0]; a[i + 1] = q[1]; a[i + 2] = q[2]; a[i + 3] = 255 }, W = (w + 2) * 4;
    for (let i = 0; i < a.length; i += 4) if (src[i + 3]) set(i, src[i] === pale[0] && src[i + 1] === pale[1] ? D_ : K); else if (src[i - 1] || src[i + 7] || src[i - W + 3] || src[i + W + 3]) set(i, L_);
    g.putImageData(im, 0, 0); return KEPT[key] = { c, ox: s.ox + 1, oy: s.oy + 1 } };
  /* up out of the pages, over to its place, a moment there, and away past the edge of the picture */
  const way = (px, py, u) => { const s = Math.sign(px - 160), k = [[0, 160, 176], [.24, 160 + s * 12, 106], [.44, px, py], [.74, px + s * 8, py], [1, 160 + s * 230, py < 100 ? py - 30 : py - 6]]; let i = 0; while (i < 3 && u > k[i + 1][0]) i++; const [a, b] = [k[i], k[i + 1]], n = b[0] - a[0], v = (u - a[0]) / n, tan = (j, d) => { const p = k[Math.max(0, j - 1)], q = k[Math.min(4, j + 1)]; return (q[d] - p[d]) / (q[0] - p[0]) * n };
    return [1, 2].map(d => (2 * v ** 3 - 3 * v * v + 1) * a[d] + (v ** 3 - 2 * v * v + v) * tan(i, d) + (3 * v * v - 2 * v ** 3) * b[d] + (v ** 3 - v * v) * tan(i + 1, d)) };
  /* the same flight out of the other book, in 兄弟子の答え */
  FILM.flee = (g, u, t, j = 0) => { for (const [id, pose, px, py, at] of FLED) { const v = (u - at) / AIR; if (v <= 0 || v >= 1) continue; const [x, y] = way(px, py, v), s = shadowed(id, pose, Math.floor(t / 7) % 4, px > 160 ? 1 : -1); g.save(); if (v < .24) { g.beginPath(); g.rect(0, 0, VW, 112); g.rect(128 + j, 112, 64, 14); g.clip() } g.drawImage(s.c, Math.round(x) - s.ox, Math.round(y) - s.oy); g.restore() } };
  const hill = x => x < 0 ? 164 - x * .17 : x < 70 ? 164 - x * 12 / 70 : x < 128 ? 152 - (x - 70) * 11 / 58 : 141;
  const shots = [
    (g, t) => {
      g.drawImage(bg[0](), 0, 0); const gone = lim((t - 262) / 48); if (gone < 1) g.drawImage(monk(Math.floor(gone * 8)), 0, 0); book(g, 160, 128, 26, t < 60);
      for (let i = 0; i < 24; i++) { const u = lim((t - 26 - i * 8) / 74); if (u <= 0 || u >= 1) continue; const a = i * 2.4 + u * 3.4, r = (1 - u) * (1 - u) * 190; text(g, NAMES[i], 160 + Math.cos(a) * r, 112 + Math.sin(a) * r * .5 - (1 - u) * 26, i % 3 ? W_ : R_, { a: .5, e: K }) }
      if (t > 284) flame(g, 160, 108, t, 1);
    },
    (g, t) => { g.drawImage(bg[1](), 0, 0); const now = Math.min(6, Math.floor((t - 14) / 32)); for (let i = 0; i < 7; i++) { const x = 40 + i * 40, h = i < now ? 5 : 15 - Math.floor(lim((t - 14 - i * 32) / 32) * (i < 6 ? 9 : 2)); rect(g, K, x - 4, 126 - h - 1, 9, h + 1); rect(g, i > now ? D_ : L_, x - 3, 126 - h, 7, h); if (i === now) flame(g, x, 125 - h, t, i === 6); else if (i === now - 1) for (let k = 0; k < 4; k++) rect(g, D_, x + Math.sin((t + k * 9) / 7) * 2, 118 - h - k * 4 - t % 32 / 4, 1, 3) } },
    (g, t) => {
      const cut = t - 116; g.drawImage(bg[2](), 0, 0); if (cut < 26) master(g, 'kneel0', 160, 105); else master(g, 'down0', 160, 105); for (const x of [96, 160, 224]) rect(g, K, x - 3, 28, 6, 96);
      if (cut > 6) { veil(g, lim((cut - 6) / 44) * .75); const r = seeded(31), n = Math.min(70, (cut - 6) * 7); for (let i = 0; i < n; i++) { const a = r() * 2.6 - 2.2, d = r() * r() * 82, s = 1 + r() * 4; rect(g, R_, 170 + Math.cos(a) * d, 84 + Math.sin(a) * d * .8, s, s) } for (let i = 0; i < 6; i++) { const x = 164 + i * 9, l = Math.min(26 + i * 7 % 17, Math.max(0, (cut - 20 - i * 6) * .4)); rect(g, R_, x, 74, 1, l) } }
      if (cut >= 0 && cut < 9) { if (!OPT.calm && cut < 3) rect(g, W_, 0, 0, VW, VH); const c = !OPT.calm && cut < 3 ? K : W_; for (let i = 0; i < 260 * lim((cut + 2) / 4); i++) { const h = Math.max(1, Math.sin(i / 260 * Math.PI) * 5 * (1 - cut / 12)); rect(g, c, 30 + i, 40 + i * .24 - h / 2, 1, h) } }
    },
    (g, t) => {
      const o = t - 44, j = OPT.calm ? 0 : o < 0 ? (t % 4 < 2 ? 1 : -1) * (t > 14 ? 1 : 0) : o < 26 ? (o % 4 < 2 ? 2 : -2) : 0; if (o < 0) { rect(g, K, 0, 0, VW, VH); rect(g, K, 118 + j, 86, 84, 34); rect(g, D_, 124 + j, 100, 72, 12); const lit = lim((t - 22) / 22); for (let k = 0; k < 9; k++) { const l = lit * (14 + k * 13 % 22); rect(g, R_, 128 + k * 8 + j, 99 - l, 1, l) } rect(g, L_, 124 + j, 109, 72, 2); rect(g, W_, 146 + j, 102, 28, 5); if (t < 26) rect(g, R_, 158 + j, 99, 4, 14); else { rect(g, R_, 152 + j - (t - 26), 104 + (t - 26) * .5, 5, 2); rect(g, R_, 164 + j + (t - 26), 102 + (t - 26) * .6, 5, 2) } return }
      g.drawImage(bg[3](), j, 0); for (let i = 0; i < 24; i++) { const u = lim((o - i * 5) / 60); if (u <= 0 || u >= 1) continue; const a = -Math.PI * (.08 + i * 7 % 24 / 24 * .84), r = u * 210; text(g, NAMES[i], 160 + Math.cos(a) * r, 112 + Math.sin(a) * r * .7, i % 3 ? W_ : K, { a: .5 }) }
      FILM.flee(g, o - 18, t, j);
      book(g, 160 + j, 126, 34, o > 130);
    },
    (g, t) => { g.drawImage(bg[4](), 0, 0); for (const [i, x] of [[0, 146], [1, 176]]) { const u = lim((t - 70 - i * 34) / 16); if (u > 0) charm(g, x, 86 + i * 5 - (1 - u) * (1 - u) * 90) } const s = (t - 176) / 34; if (s > 0 && s < 1) for (let k = -3; k < 4; k++) { const x = 100 + s * 140, y = 100 - s * 44; rect(g, W_, x + k, y, 1, 1); rect(g, W_, x, y + k, 1, 1) } },
    (g, t) => {      // the hill of the title. He walks up to his place, and stays
      titleArt(g, t, 0); const x = Math.min(160, -26 + t * .62), go = x < 160, s = sunlit(go ? 'road' + Math.floor(t / 8) % 4 : 'win0', t); g.drawImage(s.c, Math.round(x) - s.ox, Math.round(hill(x)) + 1 - s.oy);
    },
  ];
  /* what is heard, and when: [picture, frame, sound] */
  const CUES = [[0, 268, 'blood'], [0, 284, 'taiko'], ...[0, 1, 2, 3, 4, 5, 6].map(i => [1, 14 + i * 32, i < 6 ? 'step' : 'taiko']), [2, 116, 'cut'], [2, 124, 'blood'], [2, 142, 'fall'], [3, 6, 'door'], [3, 26, 'chain'], [3, 44, 'smash'], [3, 50, 'taiko'], [3, 80, 'taiko'], [3, 110, 'taiko'], [4, 80, 'stamp'], [4, 114, 'stamp'], [4, 176, 'glint']];
  const shotAt = () => { let i = 5; while (T < AT[i]) i--; return i };
  return {
    text: TALE, END, AT,
    enter() { SND.music('tale') },
    tick() {
      const i = shotAt(), t = T - AT[i]; for (const [a, b, s] of CUES) if (a === i && b === t) SND.play(s);
      if (i === 2 && t === 116) SND.music(null); if (i === 4 && t === 20) SND.music('tale'); if (i === 5 && t === 0) SND.music('title');
      if (T >= END && !nextScr) { Title.t0 = T - AT[5]; cur = Title; T = 0; hits = []; Title.enter(); layout() }
    },
    key() { if (T > 20) { Title.t0 = 0; go(Title) } },
    draw(g) {
      const i = shotAt(), t = T - AT[i], end = LEN[i]; shots[i](g, t); if (i < 5) veil(g, Math.max(1 - t / 14, (t - end + 14) / 14)); else veil(g, 1 - t / 14);
      const b = i < 5 ? 1 : 1 - lim((t - 250) / 40); if (b > 0) { rect(g, K, 0, 0, VW, 14 * b); rect(g, K, 0, VH - 40 * b, VW, 40 * b + 1) }
      const from = i === 2 ? 156 : i === 3 ? 70 : 16; if (t > from && t < (i < 5 ? end - 8 : 240)) { let n = Math.floor((t - from) / 3); TALE[i].forEach((s, k) => { text(g, s.slice(0, Math.max(0, n)), 160 - s.length * 8, 143 + k * 18, W_); n -= s.length }) }
      if (T > 20 && T < 200) text(g, 'SKIP', 314, 3, D_, { a: 1, f: EN });
    },
  };
})();

const TITLE = [['百', 36, 12, [0.93, 1]], ['鬼', 85, 17, [0.957, 0.839]], ['斬', 140, 16, [0.835, 0.882]], ['刀', 190, 10, [0.957, 1.015]], ['帖', 238, 14, [0.943, 0.908]]];      // five letters of one size: the ink of each fills a square of 46 by 47, all on one line
const READING = [['ひ', 65, 66, [.74, .8]], ['ゃ', 82, 70, [.92, .8]], ['っ', 98, 70, [.89, .8]], ['き', 113, 67, [.8, .71]], ['ざ', 145, 68, [.74, .65]], ['ん', 161, 66, [.8, .8]], ['と', 176, 66, [.83, .77]], ['う', 193, 67, [.86, .71]], ['ち', 210, 67, [.77, .71]], ['ょ', 225, 70, [.89, .71]], ['う', 241, 67, [.86, .71]]];      // each letter fills the very box the printed one did
const Title = {
  t0: 0,      // how long the hill has been on screen already, when the film leads here
  enter() { SND.music('title') }, tick() { if (T === 31) SND.play('cut') },
  draw(g) {
    titleArt(g, T + this.t0, 1); const w = Math.min(1, T / 26), cut = Math.max(0, Math.min(1, (T - 34) / 6));
    g.save(); g.beginPath(); g.rect(160 - 146 * w, 0, 292 * w, 80); g.clip(); brush(g, TITLE); g.restore();
    if (cut > 0) for (let i = 0; i < 268 * cut; i++) { const h = Math.max(1, Math.sin(i / 268 * Math.PI) * 4); rect(g, R_, 26 + i, 52 - i * .1 - h / 2, 1, h) }
    if (T > 40) brush(g, READING);
    if (T > 50 && T % 60 < 40) text(g, TOUCH ? 'TAP TO START' : 'PUSH ENTER KEY', 160, 160, W_, { a: .5, f: EN, e: K });
    if (SAVE.best && T > 40) text(g, 'HI ' + String(SAVE.best).padStart(3, '0'), 314, 4, W_, { a: 1, f: EN });
  },
  key(k) { if ((k === 'ok' || k === 'tap') && T > 36) { this.t0 = 0; SND.play('start'); go(SAVE.taught ? Home() : FirstTime()) } },
};
const FirstTime = () => { const seen = f => () => { SAVE.taught = 1; save(); f() }, m = new Menu([{ t: '手ほどきを受ける', go: seen(() => { lesson.home = 1; lesson(0) }) }, { t: 'すぐに斬り合う', go: seen(story) }, { t: '指南書を読む', go: () => go(Guide(FirstTime)) }], { x: 100, y: 58, dy: 26, w: 132, back: () => go(Title) }); return { menu: m, enter() { SND.music('title') }, draw(g) { titleArt(g, T, 0); frame(g, 82, 44, 156, 90); m.draw(g); if (!TOUCH) text(g, keyed('{fwd}詰める　{cut}斬る　{parry}弾く　{guard}守る'), 160, 158, W_, { a: .5, e: K }) } } };
/* who beats whom, on one picture */
function triangle(g, y0) {
  const r = [['斬', '詰める相手に勝つ', 1], ['詰', '守る相手を崩す', 0], ['弾', '斬る相手の刀をはね上げる', 0], ['守', '斬られても耐える', 0]];
  r.forEach(([k, s, red], i) => { const y = y0 + i * 20; rect(g, red ? R_ : D_, 12, y - 1, 20, 18); text(g, k, 14, y - 1, W_); text(g, s, 40, y - 1, W_); if (!TOUCH) text(g, k === '詰' ? '→' : keyName({ 斬: 'cut', 弾: 'parry', 守: 'guard' }[k]), 312, y - 1, L_, { a: 1 }) });
}
/* ---------- 指南書 ---------- */
const keyed = s => s.replace(/\{(\w+)\}/g, (_, k) => TOUCH && 'cut parry guard'.includes(k) ? '「' + keyName(k) + '」' : keyName(k) + (TOUCH ? '' : ' '));
/* the small pictures: figures on the ground line, plus whatever the page is about */
const SHOWN = {
  move: g => { const x = 90 + Math.sin(T / 40) * 40; man(g, 'ronin', 'walk' + Math.floor(T / 7) % 4, x, 1); man(g, 'nobushi', 'idle' + Math.floor(T / 26) % 2, 236, -1) },
  light: g => { const red = T % 240 >= 120, u = T % 120, id = red ? 'oni' : 'nobushi', p = u < 30 || red && u < 86 ? 'idle0' : u < 86 ? 'katsu0' : 'act0'; man(g, 'ronin', u > 84 ? 'def1' : 'guard0', 110, 1); const f = man(g, id, p, 190, -1, red && !SAVE.met.includes(5)); if (u > 52 && u < 86) { const [x, y] = [190 + f.tip[0], 92 + f.tip[1]], r = 9 - Math.abs(u - 60) / 4; for (let k = -Math.round(r); k <= r; k++) { rect(g, red ? R_ : W_, x + k, y, 1, 1); rect(g, red ? R_ : W_, x, y + k, 1, 1) } text(g, red ? '赤' : '白', 284, 48, red ? R_ : W_, { a: .5 }) } },
  gap: g => { const u = T % 150; man(g, 'nobushi', u > 60 && u < 84 ? 'act0' : u > 30 && u < 61 ? 'katsu0' : u > 83 && u < 110 ? 'rec1' : 'idle0', 206, -1); man(g, 'ronin', u > 96 && u < 124 ? 'act0' : 'idle0', u > 90 && u < 130 ? 150 : 118, 1) },
  feint: g => { const u = T % 130; man(g, 'ronin', u < 30 ? 'katsu0' : u < 58 ? 'guard0' : u < 78 ? 'katsu0' : u < 100 ? 'act0' : 'idle0', 126, 1); man(g, 'nobushi', u < 36 ? 'idle0' : u < 78 ? 'def1' : u < 108 ? 'hit0' : 'idle0', 184, -1) },
  life: g => { const u = T % 160, D = Duel.prototype; g.save(); g.translate(0, 0); for (const [x, t] of [[-24, -1], [24, u < 50 ? -1 : u - 50]]) { g.save(); g.translate(160 + x, 30); g.scale(2, 2); D.fuda(g, 0, t); g.restore() } g.restore(); man(g, 'ronin', 'idle0', 66, 1); man(g, 'nobushi', u < 50 ? 'idle0' : u < 90 ? 'hit0' : 'idle0', 254, -1) },
  dusk: g => { const u = Math.min(1, T % 260 / 200); discB(g, R_, 160, Math.round(46 + u * 40), 20); rect(g, K, 0, 92, VW, 8); const w = u > .8 ? (u - .8) * 260 : 0; rect(g, K, 0, 24, w, 68); rect(g, K, VW - w, 24, w, 68); man(g, 'ronin', 'guard0', 118, 1); man(g, 'nobushi', 'guard0', 202, -1) },
  chief: g => { const h = T % 200 > 110; if (h) discB(g, R_, 214, 60, 24); man(g, 'ronin', 'guard0', 96, 1); man(g, 'gantetsu', h ? 'act0' : 'dash0', h ? 206 : 226, -1, SAVE.met.includes(FOES.findIndex(f => f.id === 'gantetsu')) ? 0 : 1) },
  modes: g => ['nobushi', 'ashigaru', 'kappa', 'neko', 'kitsune'].forEach((id, i) => man(g, id, 'walk' + Math.floor(T / 8 + i) % 4, 340 - (T * .5 + i * 70) % 380, -1, !SAVE.met.includes(FOES.findIndex(f => f.id === id)))),
  net: g => { man(g, 'ronin', 'guard0', 118, 1); const s = sprite('ronin', 'guard0', 0, -1, 0, 1, 0, PLAIN); g.drawImage(s.c, 202 - s.ox, 92 - s.oy); if (T % 40 < 26) text(g, '対', 160, 44, R_, { a: .5 }) },
  wear: g => [[0, 0, 0, 0, 0, 0, 0], [3, 4, 1, 0, 2, 0, 0], [5, 1, 5, 1, 1, 0, 0], [11, 2, 2, 2, 0, 0, 0]].forEach((q, i) => { const s = sprite('ronin', ['guard0', 'idle0', 'act1', 'guard0'][i], Math.floor(T / 9) % 4, 1, 0, 0, 0, q); g.drawImage(s.c, 52 + i * 74 - s.ox, 92 - s.oy) }),
  mise: g => { g.save(); g.beginPath(); g.rect(100, 24, 118, 68); g.clip(); stall(g, 100, 18, T, T % 160 < 80); g.restore() },
  chohan: g => { const u = T % 150, q = [[3, 5], [2, 5], [6, 6], [1, 4]][Math.floor(T / 150) % 4], up = u < 50 ? 0 : Math.min(1, (u - 50) / 16); if (up) q.forEach((n, i) => die(g, 144 + i * 30, 66, n)); cup(g, 159 + (u < 30 ? Math.sin(u) * 5 : 0) + up * 74, 74 - Math.sin(up * Math.PI / 2) * 6); if (u > 70) text(g, (q[0] + q[1]) % 2 ? '半' : '丁', 70, 40, (q[0] + q[1]) % 2 ? W_ : R_, { a: .5, z: 2 }) },
  kabu: g => { const q = [[4, 5], [10, 8], [7, 6], [3, 10, 6]][Math.floor(T / 130) % 4], u = T % 130; q.forEach((n, i) => u > i * 14 && card(g, 84 + i * 36, 26, n)); if (u > 50) text(g, kabuName(kabu(q)), 232, 40, kabu(q) === 9 ? R_ : W_, { a: .5, z: 2 }) },
  dice: g => { const L = [[4, 5, 6], [2, 2, 2], [1, 1, 1], [3, 3, 5], [1, 2, 3]], u = T % 110, q = L[Math.floor(T / 110) % 5]; q.forEach((n, i) => die(g, 96 + i * 30, 60 - (u < 24 ? Math.abs(Math.sin(u / 8 + i)) * 12 * (1 - u / 24) : 0), u < 24 ? 1 + (Math.floor(u / 3) + i * 2) % 6 : n)); if (u > 30) text(g, castOf(q).name, 236, 52, castOf(q).r === 100 ? R_ : W_, { a: .5 }) },
  coin: g => { for (let i = 0; i < 9; i++) coins(g, 72 + i * 22, 60 - Math.abs(Math.sin(T / 16 - i * .5)) * 16) },
  book: g => cells(g, 0, 10, Math.floor(T / 24) % 12, 10, 44, 30, 24),
  help: g => { man(g, 'ronin', 'kneel0', 160, 1); if (T % 60 < 40) text(g, '？', 196, 40, R_) },
};
function man(g, id, pose, x, dir, dark) { const s = sprite(id, pose, Math.floor(T / 9) % 4, dir, 0, 0, dark ? 1 : 0, id === 'ronin' ? [0, ...SAVE.eq.slice(1)] : undefined); g.drawImage(s.c, Math.round(x) - s.ox, 92 - s.oy); return s }
const Guide = (back = Home, sel = 0) => {
  const quit = () => go(back()), n = GUIDE.length, half = Math.ceil(n / 2), m = new Menu(GUIDE.map((q, i) => ({ t: q[0], go: () => go(Chapter(i, back)) })), { back: quit, sel }), key = m.key;
  m.key = k => { if (k === 'left' || k === 'right') { m.armed = -1; m.sel = m.sel < half ? Math.min(n - 1, m.sel + half) : m.sel - half; SND.play('move') } else key.call(m, k) };
  m.draw = g => m.items.forEach((it, i) => { const x = i < half ? 8 : 164, y = Math.round(30 + i % half * 16.5), on = i === m.sel; if (on) rect(g, R_, x - 2, y, i < half ? 153 : 156, 16); text(g, kan(i + 1), x + (i < 10 ? 16 : 0), y, on ? W_ : R_); text(g, it.t, x + 38, y, on ? W_ : L_); hit(x - 4, y, 154, 16.5, () => m.tap(i)) });
  return { menu: m, draw(g) { rect(g, K, 0, 0, VW, VH); text(g, '指南書', 12, 6, W_); rect(g, R_, 0, 26, VW, 2); m.draw(g); backMark(g, quit) } };
};
function Chapter(i, back, out) {
  const n = GUIDE.length, turn = d => { i = (i + d + n) % n; T = 0; SND.play('move') }, quit = () => { SND.play('no'); out ? out() : go(Guide(back, i)) };
  return { key(k) { if (k === 'left' || k === 'up') turn(-1); else if (k === 'right' || k === 'down' || k === 'ok') turn(1); else if (k === 'back' || k === 'pause') quit() }, draw(g) {
    const [name, say, pic] = GUIDE[i]; rect(g, K, 0, 0, VW, VH); text(g, kan(i + 1) + '　' + name, 12, 4, W_); rect(g, R_, 0, 22, VW, 2); backMark(g, quit);      // two lines higher than elsewhere: a man with his sword up stands clear of it
    if (pic) { g.save(); g.beginPath(); g.rect(0, 24, VW, 68); g.clip(); shade2(g); SHOWN[pic](g); g.restore(); rect(g, W_, 0, 92, VW, 1); say.forEach((s, k) => text(g, keyed(s), 10, 95 + k * 16, W_)) }
    else { triangle(g, 33); say.forEach((s, k) => text(g, s, 12, 118 + k * 18, L_)) }
    rect(g, D_, 0, 161, VW, 1); text(g, '◀ 前へ', 10, 163, R_); text(g, (i + 1) + '/' + n, 160, 163, L_, { a: .5 }); text(g, '次へ ▶', 310, 163, R_, { a: 1 }); hit(0, 28, 160, 152, () => turn(-1)); hit(160, 28, 160, 152, () => turn(1));
  } };
}
/* the dusk behind the little pictures */
function shade2(g) { if (!shade2.c) { shade2.c = mk(VW, 68); shade(shade2.c.getContext('2d'), 0, 0, VW, 68, (x, y) => .02 + y / 68 * .22) } g.drawImage(shade2.c, 0, 24) }
const Home = () => {
  const items = [{ t: '勝ち抜き戦', go: story }, { t: '百人斬り', go: () => go(StreakMenu()) }, { t: '今日の三番', go: () => go(Daily()) }, { t: '昇段試合', go: () => go(NetMenu()) }, { t: '自由稽古', go: () => go(FreeSetup()) }, { t: '指南書', go: () => go(Guide()) }, { t: '町へ行く', go: () => go(Town()) }, { t: '装備', go: () => go(Outfit()) }, { t: '斬刀帖', go: () => go(Book()) }, { t: '設定', go: () => go(Settings()) }];
  const about = ['百人の敵を　三本勝負で。', '札二枚で　何人斬れるか。', '日替わりの勝負　' + today().done.filter(Boolean).length + '/3', '勝って　段位を　上げる。', '好きな相手と　何度でも。', '師匠の残した　遊び方の書。', '店を　めぐって　ひと休み。', '武器と衣装に　着替える。', '斬った名を　見る。', '名前や　音や画面を　変える。'];
  const m = new Menu(items, { back: () => go(Title), sel: Home.at || 0 }), key = m.key;
  /* the ronin on the left as he is dressed now, two columns of buttons on the right: the same on a phone and on a computer */
  m.key = k => { if (k === 'left' || k === 'right') { m.armed = -1; m.sel = (m.sel + 5) % 10; SND.play('move') } else key.call(m, k) };
  m.draw = g => { Home.at = m.sel; items.forEach((it, i) => { const x = i < 5 ? 117 : 219, y = 4 + i % 5 * 31, on = i === m.sel; rect(g, on ? W_ : D_, x, y, 98, 28); rect(g, on ? R_ : K, x + 1, y + 1, 96, 26); text(g, it.t, x + 49, y + 6, on ? W_ : L_, { a: .5 }); hit(x - 2, y - 2, 102, 31, () => m.tap(i)) }) };
  return { menu: m, enter() { SND.music('title') }, draw(g) {
    titleArt(g, T, 0, -102); rect(g, K, 113, 0, 207, 162); rect(g, W_, 113, 0, 1, 162); hero(g, 56, 156, SAVE.eq); m.draw(g);
    rect(g, K, 0, 162, VW, 18); rect(g, W_, 0, 161, VW, 1); text(g, about[m.sel], 8, 163, W_); if (m.sel === 1 && SAVE.best) text(g, '最高　' + SAVE.best + '人', 312, 163, R_, { a: 1 }); else text(g, SAVE.mon + '文', 312, 163, R_, { a: 1 });
  } };
};
/* the ronin twice as large, in whichever stance keeps his weapon inside 112 by 150; a weapon too long for that is laid aside for the sword */
const STANCE = ['guard0', 'idle0', 'win1', 'win0', 'idle1'], stance = {};
function hero(g, x, y, eq, tall = 75) {
  const k = eq.join() + tall + SEW(eq); let q = stance[k]; if (!q) { for (const G of [eq, [0, ...eq.slice(1)], [0, ...eq.slice(1, 6).map(() => 0), eq[6], 0, 0, 0]]) { for (const p of GEAR[0].items[G[0]].kind === 'nito' ? ['idle0', ...STANCE] : STANCE) { const b = [0, 1, 2, 3].map(w => boxOf(sprite('ronin', p, w, 1, 0, 0, 0, G))), l = Math.min(...b.map(v => v[0])), r = Math.max(...b.map(v => v[1])); if (r - l <= 55 && Math.min(...b.map(v => v[2])) >= -tall) { q = [p, G, l + r]; break } } if (q) break } stance[k] = q = q || ['guard0', eq, 0] }
  const s = sprite('ronin', q[0], Math.floor(T / 9) % 4, 1, 0, 0, 0, q[1]); g.drawImage(s.c, x - q[2] - s.ox * 2, y - s.oy * 2, s.c.width * 2, s.c.height * 2);
}
const Settings = () => {
  const tog = (k, name, a = '入', b = '切') => { const f = d => { OPT[k] = !OPT[k]; save(); applyOpt(); layout() }; return { t: () => name + '　' + (OPT[k] ? a : b), go: f, adj: f, one: 1 } };
  return menuScreen('設定', [{ t: () => '主人公の名　' + ME(), go: () => go(Naming(() => go(Settings()))) }, tog('music', '音楽'), tog('sfx', '効果音'), tog('crt', '画面の横縞'), tog('calm', '点滅と揺れ', '控えめ', 'ふつう'), tog('flip', '操作ボタン', '左右逆', 'ふつう'), { t: '手ほどきを　もう一度', go: () => go(Practice()) }], () => go(Home()), g => { if (TOUCH) text(g, '一度押すと　変わります', 60, 6, L_); text(g, TOUCH ? '◀◀　▶▶　二度押しで　素早く動く' : '←→二度で素早く　Z斬 X弾 C守', 12, 158, L_) }, { x: 40, y: 31, w: 230, dy: 18 });
};
const Book = () => { const done = SAVE.cleared ? 100 : SAVE.n - 1; let p = done > 50 && done < 100 ? 50 : 0; const flip = () => { p = 50 - p; SND.play('move') }, open = (t, n) => { SND.play('ok'); go(Foe(t, n)) }, lore = () => { SND.play('ok'); go(Tale(done)) }, songs = () => { SND.play('ok'); go(Tunes()) }, foes = () => open(SAVE.met[0] || 0); let at = 0; const lit = i => TOUCH || at === i ? R_ : D_; return {
  draw(g) {
    rect(g, K, 0, 0, VW, VH); text(g, '斬刀帖', 8, 6, W_); text(g, done + '人', 66, 6, L_); rect(g, lit(0), 118, 3, 124, 21); text(g, '敵を知る　' + SAVE.met.length + '/' + FOES.filter(f => !f.shop).length, 180, 5, W_, { a: .5 }); hit(112, 0, 136, 28, foes); rect(g, R_, 0, 26, VW, 2); cells(g, p, 50, done, 10, 33, 30, 24); backMark(g, () => go(Home()));
    text(g, '◀', 6, 158, W_); text(g, p ? '五十一〜百' : '一〜五十', 70, 158, W_, { a: .5 }); text(g, '▶', 134, 158, W_, { a: 1 }); hit(0, 154, 140, 26, flip); rect(g, lit(1), 144, 157, 76, 20); text(g, '曲を聴く', 182, 158, W_, { a: .5 }); hit(141, 154, 82, 26, songs); rect(g, lit(2), 226, 157, 88, 20); text(g, '帖のいわれ', 270, 158, W_, { a: .5 }); hit(223, 154, 97, 26, lore);
    for (let i = p; i < Math.min(done, p + 50); i++) hit(10 + (i % 10) * 30, 33 + Math.floor((i - p) / 10) * 24, 30, 24, () => open(foeAt(i + 1).type, i + 1));
  }, key(k) { if (k === 'right' || k === 'left') flip(); else if (k === 'down' || k === 'up') { at = (at + (k === 'up' ? 2 : 1)) % 3; SND.play('move') } else if (k === 'ok') [foes, songs, lore][at](); else if (k === 'back') { SND.play('no'); go(Home()) } } } };
/* a foe going through the motions inside a frame 118 wide and 96 high: whatever would stick out is left aside, and the feet shift so the rest fits */
function posed(id, met, G) {
  const all = ['idle0', 'walk1', 'idle1', 'wind1', 'wind2', 'act1', 'rec1', 'guard0'], key = id + (G ? G.join() + SEW(G) : ''), b = p => boxOf(sprite(id, p, 0, 1, 0, 0, 0, G));
  let q = posed.kept[key]; if (!q) { let l = 0, r = 0; const ps = []; for (const p of ['idle0', 'guard0', ...all]) { const [a, c, t] = b(p), L = Math.min(l, a), R = Math.max(r, c); if (t >= -95 && R - L <= 113) { l = L; r = R; if (!ps.includes(p)) ps.push(p) } } const run = all.filter(p => ps.includes(p)); q = posed.kept[key] = { ps: run.length ? run : ['idle0'], at: Math.round(59 - (l + r) / 2) } }
  const s = sprite(id, met ? q.ps[Math.floor(T / 34) % q.ps.length] : q.ps[0], Math.floor(T / 9) % 4, 1, 0, 0, met ? 0 : 1, G); s.at = q.at; return s;
}
posed.kept = {};
/* one page per opponent; those not met yet stay a shadow */
const PAGE = [0, 6, 1, 2, 3, 4, 7, 14, 8, 12, 13, 9, 16, 10, 15, 19, 34, 21, 35, 18, 36, 23, 37, 20, 22, 5, 33, 11, ...BOSS, ...[...STAFF].reverse()], VILLAINS = PAGE.length - STAFF.length;
/* n: opened from a red mark, so the page shows the very one who was cut there */
function Foe(t, n) {
  if (!ANEW[n]) n = 0; let i = Math.max(0, PAGE.indexOf(t)); const turn = d => { n = 0; i = (i + d + PAGE.length) % PAGE.length; SND.play('move') }, quit = () => { SND.play('no'); go(Book()) }, see = () => { SND.play('ok'); go(Moves(PAGE[i])) };
  return { key(k) { if (k === 'left' || k === 'up') turn(-1); else if (k === 'ok' && knows(PAGE[i])) see(); else if (k === 'right' || k === 'down' || k === 'ok') turn(1); else if (k === 'back') quit() }, draw(g) {
    const F = FOES[PAGE[i]], met = knows(PAGE[i]), shop = i >= VILLAINS, N = NOTE[F.id], s = posed(n ? lookOf(n) : F.id, met);
    rect(g, K, 0, 0, VW, VH); g.save(); g.beginPath(); g.rect(0, 28, 118, 100); g.clip(); g.drawImage(scene(SCENE_OF[F.id]), -100, -28); if (met) { rect(g, K, 9, 30, 100, 20); rect(g, R_, 10, 31, 98, 18); text(g, '動きを見る', 59, 32, W_, { a: .5 }) } g.drawImage(s.c, s.at - s.ox, 124 - s.oy); g.restore();      // the sign hangs behind the foe, so that no spear is hidden by it
    if (met) hit(0, 28, 117, 100, see); rect(g, W_, 118, 28, 1, 100); rect(g, W_, 0, 128, VW, 1);
    text(g, shop ? '六文屋' + (i - VILLAINS + 1) + '/' + STAFF.length : '敵' + (i + 1) + '/' + VILLAINS + '　記録', 12, 6, W_); rect(g, R_, 0, 26, VW, 2); backMark(g, quit);
    text(g, met ? n ? ANEW[n][0] : F.name : '？？？', 219, 32, W_, { a: .5 }); if (met && shop) text(g, '勝ち　' + (SAVE.staff[F.id] || 0), 110, 6, W_); else if (met) { const l = SAVE.log[PAGE[i]] || [0, 0, 0]; text(g, '斬' + l[0], 146, 6, W_); [['無', l[1]], ['弾', l[2]]].forEach(([s, on], k) => { rect(g, on ? R_ : D_, 196 + k * 22, 5, 20, 18); text(g, s, 198 + k * 22, 5, on ? W_ : K) }) }
    text(g, '◀', 124, 32, R_); text(g, '▶', 314, 32, R_, { a: 1 }); hit(118, 28, 80, 30, () => turn(-1)); hit(240, 28, 80, 30, () => turn(1));
    text(g, shop ? '役' : '罪', 128, 107, met ? R_ : D_); text(g, met ? shop ? WORK[F.id] : sinOf(PAGE[i], n) : '？？？', 152, 107, met ? W_ : D_);
    ['間合い', '足', '振り'].forEach((n, k) => { const y = 52 + k * 18; text(g, n, 128, y, L_); for (let j = 0; j < 5; j++) { rect(g, W_, 186 + j * 24, y + 3, 20, 11); rect(g, met && j < N[k] ? R_ : K, 187 + j * 24, y + 4, 18, 9) } });
    if (met) { text(g, N[3], 10, 134, W_); text(g, '策', 10, 156, R_); text(g, N[4], 34, 156, W_) } else { text(g, 'まだ　出会っていない。', 10, 134, L_); if (shop) text(g, '六文屋の　値引き交渉で　会える。', 10, 156, L_) }
  } };
}
/* 動きを見る: a foe that has been met goes through everything it can do, alone, as in a real duel; the last page is its 所作.
   Heard once, then it repeats without a sound */
function Moves(type) {
  const F = FOES[type], { L, R, A, G, D } = SIM, hot = F.rage && (F.shop ? SAVE.staff[F.id] > 0 : SAVE.beat.includes(type)), tap = (b, ...at) => v => at.some(t => v >= t && v < t + 3) ? b : 0, cut = F.P.thr ? [tap(A, 8, 92), 190] : [tap(A, 8), 118];
  const list = [['構え', () => 0, 110], ['足運び', v => v < 6 ? 0 : v < 46 ? L : v < 54 ? 0 : v < 94 ? R : 0, 104], ['斬る', ...cut], ...(F.ai.pf > 0 || F.ai.feint ? [['寸止め', v => v >= 8 && v < 11 ? A : v >= 19 && v < 23 ? G : 0, 80]] : []), ['弾く', tap(D, 8), 76], ['守る', v => v >= 6 && v < 60 ? G : 0, 80], ...(hot ? [['本気で斬る', ...cut, 1]] : []), ['所作', null, (FOEWAY_OF[F.id][1] || MANNER_LEN[FOEWAY[F.id].way]) + 34]];
  let m = 0, d, v = 0, loud = true; const hush = (f, on) => { const p = SND.play; if (!on) SND.play = () => {}; try { f() } finally { SND.play = p } };
  const set = () => { const q = list[m], pb = foeP(type, .35), o = q[3] ? rageOf(type, .35, { pb }).rage : null; v = 0; d = new Duel({ looks: ['ronin', o && o.look || F.id], names: ['', ''], place: SCENE_OF[F.id], pa: {}, pb: o ? o.pb : pb, gear: foeGear(type), endless: true, timed: false, intro: 1, plain: true, view: 1, brain: S => { if (!q[1]) return 0; if (v === 7 && F.ai.combo && /斬/.test(q[0])) S.f[1].cb = 1; return q[1](v) } }); d.hud = () => {};
    hush(() => { for (let i = 0; i < 3; i++) d.tick(0) }); const S = d.S; if (q[1]) { S.f[0].x = 20; S.f[1].x = 214; d.drawFighter = function (g, i, k) { if (i) Duel.prototype.drawFighter.call(this, g, i, k) } } else { S.f[1].x = 184; S.f[0].x = 138; S.phase = 'end'; S.lose = 0; S.pt = 88; S.w[1] = 1; S.endT = 9999; d.stage = 9 } d.words = []; v = 0 };
  const turn = n => { m = (m + n + list.length) % list.length; loud = true; SND.play('move'); set() }, again = () => { loud = true; set() }, quit = () => { SND.play('no'); go(Foe(type)) }; set();
  return { tick() { hush(() => d.tick(0), loud); v++; const f = d.S.f[1]; if (list[m][1] && f.kv && f.kx < 70) f.kv = 0; if (v >= list[m][2] || list[m][1] && d.S.phase === 'end') { loud = false; set() } }, key(k) { if (k === 'left' || k === 'up') turn(-1); else if (k === 'right' || k === 'down') turn(1); else if (k === 'ok') again(); else if (k === 'back') quit() }, draw(g) {
    d.draw(g); rect(g, K, 0, 0, VW, 26); rect(g, R_, 0, 26, VW, 2); text(g, F.name + 'の動き　' + (m + 1) + '/' + list.length, 12, 6, W_); backMark(g, quit); rect(g, K, 0, 155, VW, 25); rect(g, W_, 0, 155, VW, 1);
    text(g, list[m][1] ? list[m][0] : '所作　' + FOEWAY_OF[F.id][0], 160, 159, W_, { a: .5 }); text(g, '◀', 12, 159, R_); text(g, '▶', 308, 159, R_, { a: 1 }); hit(0, 30, 106, 150, () => turn(-1)); hit(214, 30, 106, 150, () => turn(1)); hit(106, 30, 108, 150, again);
  } };
}
/* 曲を聴く: the road's songs open as each volume is reached, the chiefs' once each is cut down, the song of the dawn after the hundredth */
function Tunes() {
  const free = q => q[1] === null ? !q[4] || SAVE.cleared || SAVE.n > q[4] * 10 : (q[1] < 0 ? SAVE.cleared : SAVE.beat.includes(q[1])); let i = 0, hot = false; TUNES.forEach((q, k) => { if (q[1] > 0 && free(q)) i = k });
  const play = () => { const q = TUNES[i]; SND.music(free(q) ? q[0] : null); if (hot && free(q)) SND.fury() }, turn = d => { i = (i + d + TUNES.length) % TUNES.length; hot = false; play() }, heat = h => { const q = TUNES[i]; if (!(q[1] > 0 && free(q)) || h === hot) return; hot = h; play() }, quit = () => { SND.play('no'); SND.music('title'); go(Book()) };
  return { enter: play, key(k) { if (k === 'left') turn(-1); else if (k === 'right') turn(1); else if (k === 'ok' || k === 'up' || k === 'down') heat(!hot); else if (k === 'back') quit() }, draw(g) {
    const q = TUNES[i], ok = free(q), F = q[1] > 0 ? FOES[q[1]] : null, ps = q[1] < 0 ? ['win1'] : q[0] === 'title' ? ['idle0', 'idle1'] : ['idle0', 'walk1', 'idle1', 'wind1', 'wind2', 'act1', 'rec1', 'guard0'];
    rect(g, K, 0, 0, VW, VH); g.save(); g.beginPath(); g.rect(0, 28, 118, 100); g.clip(); g.drawImage(scene(F ? SCENE_OF[F.id] : VPLACE[q[4] || 0]), -100, -28); if (q[4] === 5 && ok) { discB(g, K, 84, 56, 22); discB(g, R_, 84, 56, 20) }
    const s = F ? posed(hot && F.rage.look || F.id, ok) : sprite('ronin', ok ? ps[Math.floor(T / 34) % ps.length] : 'idle0', Math.floor(T / 9) % 4, 1, 0, 0, ok ? 0 : 1); g.drawImage(s.c, (F ? s.at : 44) - s.ox, 124 - s.oy); g.restore(); rect(g, W_, 118, 28, 1, 100); rect(g, W_, 0, 128, VW, 1);
    text(g, '曲を聴く　' + (i + 1) + '/' + TUNES.length, 12, 6, W_); rect(g, R_, 0, 26, VW, 2); backMark(g, quit);
    text(g, ok ? q[2] : '？？？', 219, 32, W_, { a: .5 }); text(g, '◀', 124, 32, R_); text(g, '▶', 314, 32, R_, { a: 1 }); hit(118, 28, 80, 30, () => turn(-1)); hit(240, 28, 80, 30, () => turn(1));
    /* the tune itself, one mark a note, with the place being played in red */
    const r = ok && SND.roll(); if (r) { const v = r.lead.filter(n => n !== null), lo = Math.min(...v), hi = Math.max(...v), w = 192 / r.lead.length; r.lead.forEach((n, k) => { if (n === null) return; let h = 1; while (h < 6 && k + h < r.lead.length && r.lead[k + h] === null) h++; const on = r.at >= k && r.at < k + h; rect(g, on ? R_ : L_, 123 + Math.round(k * w), 92 - Math.round((n - lo) / (hi - lo) * 34), Math.max(2, Math.round(h * w) - 1), on ? 4 : 2) }); if (r.at >= 0) rect(g, R_, 123 + Math.round(r.at * w), 98, 2, 3) }
    if (ok && F) [['ふつう', false], ['本気', true]].forEach(([n, h], k) => { const x = 124 + k * 97; rect(g, hot === h ? R_ : D_, x, 104, 93, 20); text(g, n, x + 46, 105, W_, { a: .5 }); hit(x, 100, 95, 27, () => heat(h)) });
    text(g, ok ? q[3] : q[1] === null ? kan(q[4] + 1) + 'の巻まで　進むと　聴ける。' : q[1] < 0 ? '百番まで　勝ち抜くと　聴ける。' : '倒すと　聴けるようになる。', 10, 134, ok ? W_ : L_);
    if (!OPT.music) text(g, '設定で　音楽が　切れています。', 10, 156, R_); else text(g, ok ? F ? F.name + 'の曲' : q[4] ? kan(q[4] + 1) + 'の巻' : '' : '', 10, 156, L_); if (!TOUCH && OPT.music) text(g, '←→選ぶ' + (ok && F ? '　決定で切替' : ''), 312, 156, L_, { a: 1 });
  } };
}
/* one cell per opponent, stamped red once cut down */
function cells(g, from, n, done, x0, y0, w, h) { for (let i = 0; i < n; i++) { const x = x0 + (i % 10) * w, y = y0 + Math.floor(i / 10) * h, k = from + i + 1, on = k <= done; rect(g, on ? R_ : n > 10 ? D_ : W_, x, y, w - 2, h - 2); if (!on) rect(g, K, x + 1, y + 1, w - 4, h - 4); if (on || n <= 10) text(g, MARK[foeAt(k).type], x + w / 2 - 9, y + h / 2 - 11, on ? W_ : L_) } }

/* ---------- 六文屋: five goods at a time, bought by talking ---------- */
const SHELF = 5, TURN = 30 * 60000;
const goods = () => GEAR.flatMap((s, i) => s.items.map((it, n) => [i, n])).filter(([i, n]) => { const it = GEAR[i].items[n]; return it.cost > 0 && !it.days && !SAVE.own[i].includes(n) && !locked(i, n) });
/* what is on the mat now. It changes every half hour; whatever a beaten foe left behind is there at once, and stays until bought or crowded out */
function stock() {
  const k = Math.floor(Date.now() / TURN), old = SAVE.shop, ok = old && Array.isArray(old.list) && old.list.every(q => Array.isArray(q) && GEAR[q[0]] && GEAR[q[0]].items[q[1]]), same = (a, b) => a[0] === b[0] && a[1] === b[1], from = t => goods().filter(([i, n]) => GEAR[i].items[n].foe === t);
  if (!ok || old.k !== k) {
    const all = goods(), list = [], add = q => { if (q && list.length < SHELF && !list.some(p => same(p, q))) list.push(q) }, mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a };
    /* 六文屋 is the only place that sells clothes, so nothing may stay away for days: what has been off the mat longest comes first */
    const was = ok ? old.list : [], past = ok && Array.isArray(old.past) ? old.past.filter(c => Number.isInteger(c)) : [], code = q => q[0] * 100 + q[1], fresh = mix(all.filter(q => !was.some(p => same(p, q)))).sort((a, b) => past.indexOf(code(a)) - past.indexOf(code(b))), last = [...SAVE.beat].reverse().flatMap(from)[0];
    SAVE.held = SAVE.held.filter(([i, n]) => !SAVE.own[i].includes(n)); SAVE.held.forEach(([i, n]) => add([i, n])); add(last); if (!last || last[0]) add(fresh.find(q => q[0] === 0)); fresh.forEach(q => { if (q[0] && list.filter(p => p[0] === q[0]).length < 2) add(q) }); fresh.forEach(add); mix(all).forEach(add);
    SAVE.shop = { k, list: list.sort((a, b) => a[0] - b[0] || a[1] - b[1]), nb: SAVE.beat.length, seen: 0, met: ok ? old.met : 0, past: [...past.filter(c => !list.some(q => code(q) === c)), ...list.map(code)].slice(-200) }; save(); return { t: list.length };
  }
  if (old.nb < SAVE.beat.length) {
    const add = SAVE.beat.slice(old.nb).flatMap(from).filter(q => !old.list.some(p => same(p, q))).slice(-3); old.nb = SAVE.beat.length;
    if (add.length) { const own = q => SAVE.own[q[0]].includes(q[1]), won = q => SAVE.held.some(h => same(h, q)), rest = [...old.list].sort((a, b) => own(a) - own(b) || won(b) - won(a)); old.list = [...add, ...rest.slice(0, SHELF - add.length)]; old.seen = 0 } save();
  }
  return { t: old.list.filter(([i, n]) => !SAVE.own[i].includes(n)).length };
}
/* 六兵衛, the peddler. His talks come in this order, one after another: himself, what happened lately, and advice from the road.
   Every page is two lines. Three talks each time the goods change. Now and then one puts him in a giving mood, and every price drops until they change again;
   he never says so beforehand */
const YARN = [
  [['わしの　名前か？', '六兵衛や。六文屋の　六兵衛。'], ['覚えやすいやろ。', '忘れたら　提灯　見てな。']],
  [['この前　光る刀に　突っ込む', '若いのが　おってなあ。'], ['白う　光ったら　弾くか　守る。', 'それだけで　長生きするで。']],
  [['昨日な　石に　化けて　寝とったら', 'お地蔵さんと　間違われてん。'], ['おにぎり　供えてもろたわ。', 'うまかった。']],
  [['この　赤い前掛け　ええやろ。', 'おかんの　手縫いや。'], ['もっと　仲良うなったら', 'あんたにも　一枚　やるわ。']],
  [['赤い光は　あかん。守っても', '刀ごと　持っていかれる。'], ['弾くか　さっと　退くか。', 'わしなら　荷物　置いて逃げる。']],
  [['歳か？　三百から　先は', '数えるの　やめてん。'], ['化け狸では　まだ　若手やで。', '……ほんまやって。']],
  [['うちの　娘がな　最近', '口　きいてくれへんねん。'], ['腹鼓が　恥ずかしい　言うて。', 'ええ　音やのになあ。']],
  [['勝てへん　相手が　おるんやろ。', '顔に　書いたあるわ。'], ['稽古やったら　何べん　負けても', 'タダや。使わな　損やで。']],
  [['生まれは　河内の　竹やぶや。', 'きょうだい　九匹の　六番目。'], ['せやから　六兵衛。', 'そのまんまやろ。']],
  [['人のええ　河童に　キュウリ', '売ったら　代金も　キュウリや。'], ['ほんで　また　売りに行って……', 'いつ　もうかるんやろ。']],
  [['相手が　弾きたがりなら', '斬る　ふりだけ　してみ。'], ['つられて　弾いた所を　ばっさり。', '商売と　いっしょやな。']],
  [['六文いうたら　三途の川の', '渡し賃やろ。'], ['うちで　使うてもうたら　渡れん。', 'つまり　死なれへん。ええ店や。']],
  [['傘屋の　おやじに　雨傘', 'すすめたら　怒られてなあ。'], ['傘屋に　傘を　売る気か　言うて。', 'そら　そうやわな。']],
  [['金が　ない？　ほな　今日の三番。', '武器は　向こうが　貸してくれる。'], ['一番　勝つごとに　四十文。', 'そんで　うちへ　来たら　完璧や。']],
  [['頭の　葉っぱか？', 'これで　化けるんや。'], ['取れたら　ただの　狸に　戻る。', '……今も　狸や　いうねん。']],
  [['蕎麦屋で　葉っぱの　お金', '出したら　ばれてなあ。'], ['三日　皿洗い　させられたわ。', '皿は　割らんかったで。']],
  [['親玉は　一ぺん　斬られてからが', '本番や。急に　怖なるで。'], ['一本　取っても　喜ぶ前に', '一歩　下がっとき。']],
  [['嫁はんか？　おるで。', '今は　家で　怒っとる。'], ['土産に　櫛　買うたらな', '毛並みの　嫌味や　言われてん。']],
  [['あんたの　お師匠さんな', '草鞋を　買いに　来はったで。'], ['足音の　せえへん　人やった。', '弟子の分も　言うてなあ。']],
  [['槍は　遠くが　怖い。', 'せやけど　懐は　がら空きや。'], ['荷物の　多い　わしと　いっしょ。', '近寄られたら　何も　でけへん。']],
  [['雪だるまに　炬燵を', '売りに　行ってん。'], ['えらい　怒られたわ。', 'でも　ちょっと　入っとった。']],
  [['夢か？　いつか　店を　構えて', '屋根の　下で　寝ることや。'], ['まあ　夜道も　悪ないけどな。', 'あんたみたいなんに　会える。']],
  [['負けても　ちょっとは　文が出る。', 'せやから　負けも　仕入れや。'], ['次に　勝ったら　元が取れる。', '商売人は　そう　考えるんや。']],
  [['昔な　夜道で　悪いのに　襲われて', '荷物　置いて　震えとった。'], ['助けてくれたんは　赤い布を', '巻いた　お侍さんやった。'], ['その布　今は　あんたが　持っとる。', 'せやから　他人の気が　せえへん。']],
];
/* what a good listener is given: the number of talks, the place, the piece, and his words */
/* his two hands, キューちゃん (九十九) and センちゃん (千両): one of these after every third talk of his own */
const PALS = [
  [['うちの　番頭　九十九　いうねん。', 'わしは　キューちゃん　呼んどる。'], ['本人は　いやがっとるけどな。', '返事は　してくれるで。']],
  [['焼けた　蔵の　跡で　千両箱を', '拾うてん。大金持ちや　思うたら'], ['おはようさん　言うて　しゃべった。', 'それが　センちゃんや。']],
  [['狐七化け　狸八化け　貂九化け。', 'キューちゃんは　貂やねん。'], ['わしより　一つ　多い　言うて', '酒が　入ると　自慢しよる。']],
  [['センちゃんに　中身　なんぼや', '聞いたら　ふた　閉めよってな。'], ['三日も　開けてくれへん。', 'わしの　弁当　入っとったのに。']],
  [['キューちゃんは　ふりが　うまい。', 'つられて　弾いたら　ぱちんや。'], ['値切りの　時も　いっしょでな。', '黙って　待つのが　いちばんや。']],
  [['荷が　重い　夜は　キューちゃんが', '後ろから　押してくれるんや。'], ['センちゃんは　自分で　歩く。', '屋根は　ないけど　ええ店やろ。']],
];
const KEEPSAKE = [[8, 4, 14, ['ほんま　よう　聞いてくれるなあ。', '約束の　前掛けや。持ってって。']], [24, 1, 19, ['わしの　話は　これで　ぜんぶや。', 'この葉っぱ　あんたが　持っとき。']]];
const TALKS = 3, MOOD = .2;      // talks for each load of goods; the chance that one of them brings a discount
/* how much further he goes when it does: usually one tenth, seldom three. Never more than three tenths in all */
const mood = () => { if (Math.random() >= MOOD) return 0; const r = Math.random(); return r < .65 ? 1 : r < .92 ? 2 : 3 };
const CUT = [['なんや　気分　ようなってきたわ。', '荷物　ぜんぶ　一割引で　ええで！'], ['あかん　今日は　気前が　ええ。', 'ぜんぶ　二割引や。持ってけ！'], ['ええい　三割引や！', 'これ以上は　嫁はんに　怒られる。']];
const ENDTALK = [['……で　なんの　話やったっけ。', 'まあ　ええか。見てって。'], ['ああ　よう　しゃべった。', 'のど　かわいたわ。'], ['長話　してもうたな。', '堪忍やで。'], ['ほな　商売　商売。', '何か　ええのん　あった？']];
/* egging the customer on: for anything, for a weapon, for clothes, for a なりきり */
const TEASE = [
  [['お客さん　ええ目　しとるわ。', 'どないします？'], ['おっ　それに　目ぇ付けたか。', 'あんた　ただ者や　ないな。'], ['それ　残り　一つやで。', 'まあ　いつも　一つやけどな。'], ['迷うてる　顔やなあ。', '迷うた時は　買い、やで。'], ['明日　来ても　もう　ないで。', '知らんけど。'], ['財布の紐が　ゆるむ　音したで。', 'わし　耳は　ええねん。'], ['ほんまは　売りたないねん。', 'あんたやから　出しとるんやで。']],
  [['うわあ　構えが　さまに　なっとる。', '敵さん　逃げてまうで。'], ['それ　持って　歩いてみ。', '鬼でも　道　あけるわ。'], ['こいつも　あんたに　持たれたい', '言うとるわ。聞こえへん？']],
  [['うわっ　よう　似合うわ！', '目が　にやけとるで。'], ['それ　着て　町　歩いたら', 'みんな　振り向くで。'], ['斬る前に　見とれて　もらえるわ。', '一枚　いっとこ。']],
  [['ほんまに　それ　着るん？', '……わし　そういう人　好きやで。'], ['わしの　化けるのより　うまいわ。', '商売　かわってくれへん？'], ['それ着て　親玉に　会うてみ。', '向こうが　二度見　するで。']]];
const SHRUG = [['ええよ　ええよ。', '見るだけなら　タダやで。'], ['ほな　置いとくわ。', '売れても　泣かんといてな。'], ['そうかあ。', '……ほんまに　ええの？']];
const pickOne = (a, k) => a[(k % a.length + a.length) % a.length];
/* a rumour: what he would bring if somebody were cut down, somebody already met or soon to be */
let rumN = 0;
function gossip() {
  const near = new Set(SAVE.met); for (let i = SAVE.n; i < SAVE.n + 5 && i <= 100; i++) near.add(foeAt(i).type);
  const list = GEAR.flatMap((s, i) => s.items.map((it, n) => [it, locked(i, n)])).filter(([it, l]) => l && it.foe !== undefined && near.has(it.foe)).map(([it]) => [FOES[it.foe].name + 'を　斬ってくれたら', it.name + 'を　仕入れとくで。']);
  if (!SAVE.own[4].includes(10)) list.push(['今日の三番を　七日　やってみ。', '売ってへん　首巻が　もらえるで。']);
  list.push(['今夜の　話は　ここまでや。', '荷が　替わったら　また　話そ。']); return pickOne(list, rumN++);
}
/* a price: his whim and what was won in a fight both come off it */
const cutOf = q => (SAVE.shop && SAVE.shop.off | 0) + (SAVE.held.find(h => h[0] === q[0] && h[1] === q[1]) || [0, 0, 0])[2];
const priceOf = q => Math.ceil(GEAR[q[0]].items[q[1]].cost * (10 - Math.min(9, cutOf(q) + tea().shop * 2)) / 10);
/* 値引き交渉: whoever works for him comes out to fight for the price. One try for each load of goods; the better the cut, the rarer and the stronger the opponent.
   job, his words when he fetches them, theirs before the fight, theirs when beaten (the more often, the further), theirs when they win */
const CREW = {
  senryo: ['金庫番', ['金庫番の　センちゃん　呼んだで。', '勝ったら　一割引や。'], ['「ビタ一文　まけまへん。', '峰打ちで　いきまひょ。」'], [['「あいたた　ふたが……。', '一割だけ　でっせ。」'], ['「小判が　こぼれてもうた。', 'ほな　一割。」']], ['「蓄えが　足りまへんな。', '出直しなはれ。」']],
  tsukumo: ['番頭', ['番頭の　キューちゃんが　相手や。', '勝ったら　二割引。手ごわいで。'], ['「その値では　算盤が　合いません。', '峰打ちで　お相手しましょう。」'], [['「計算違い……でした。', '二割　お引きします。」'], ['「あなたの太刀筋　帳面に', '付けておきます。二割引で。」']], ['「勘定は　ぴたりと　合いました。', 'またの　お越しを。」']],
  ofumi: ['娘', ['うわ……　娘の　お文が　来よった。', '勝ったら　三割引。めっちゃ強いで。'], ['「お父ちゃんは　甘いねん。', '峰打ちで　勝負や！」'], [['「うちが　負けるなんて……。', '三割引や。持ってき。」'], ['「また　負けたわ。', '……お父ちゃん　元気やった？」'], ['「お父ちゃんの　腹鼓な', 'ほんまは　嫌いや　ないねん。」'], ['「昨日な　お父ちゃんと', 'ひさしぶりに　ご飯　食べてん。」']], ['「うちに　勝つんは　百年　早いわ。', 'ちゃんと　お金　ためておいで。」']],
};
const crewOf = () => { let x = Math.random() * STAFF.reduce((a, i) => a + FOES[i].odds, 0); for (const i of STAFF) if ((x -= FOES[i].odds) < 0) return i; return STAFF[0] };
/* beaten often enough, they hand over their own look. what: is anything owed? the answer is given at once */
const LOOK = { senryo: [31, 'センちゃんから　預かっとるで。', ['「ええ　勝負でしたわ。', 'この　箱　着てみまへんか。」']], tsukumo: [32, 'キューちゃんから　預かっとるで。', ['「負けが　こんでまいりました。', '服で　ご勘弁を。」']], ofumi: [33, 'うちの娘から　預かっとるで。', ['「うちに　勝ったんやろ。', 'ほな　これ　着てええよ。」']] };
/* he takes whoever wears one for the real person: always at first sight, now and then after that */
const TWIN = {
  31: [['センちゃん　店番　しといて……', 'なんや　あんたかいな！'], ['センちゃん　いつ　足　伸びたん。', '……人が　入っとるやないか！'], ['うちの　銭箱が　二つある！', 'もうかった　思うたのに。']],
  32: [['キューちゃん　算盤　まだか……', 'えっ　お客さんやったんか！'], ['キューちゃん　帳場　どないした。', '……あんたか。ややこしいわ。'], ['その　眼鏡で　見んといて。', 'さぼっとるの　ばれた思うたわ。']],
  33: [['お文！　口　きいてくれるんか！', '……なんや　あんたか。'], ['お文　ちょっと　背え　伸びたか？', '……しっぽ　作りもんやないか。'], ['お文　この前は　お父ちゃんが', '悪かった……て　あんたかい！']],
};
let twin = 0, twinN = Math.floor(Math.random() * 3);
const owed = id => { const [n] = LOOK[id]; if ((SAVE.staff[id] || 0) < GEAR[6].items[n].wins || SAVE.own[6].includes(n)) return null; SAVE.own[6].push(n); save(); return GEAR[6].items[n].name };
function haggle(q, back) {
  const type = SAVE.shop.crew, F = FOES[type], C = CREW[F.id], wins = SAVE.staff[F.id] || 0; SAVE.shop.tried = 1; SAVE.staff[F.id] = wins; save(); let res = null;      // the try is spent when the fight begins
  const art = pose => g => { discB(g, R_, 160, 196, 74); const s = sprite(F.id, pose, Math.floor(T / 9) % 4, -1, 0); g.drawImage(s.c, 160 - s.ox, standY(s) - s.oy) };
  const settle = S => { if (res) return; const won = S.w[0] > S.w[1], fell = D.why;
    if (won) { SAVE.staff[F.id] = wins + 1; SAVE.held = [...SAVE.held.filter(h => h[0] !== q[0] || h[1] !== q[1]), [q[0], q[1], F.shop]].slice(-2) } save(); const got = won && owed(F.id);
    res = () => { const s = pages([won ? C[3][Math.min(wins, C[3].length - 1)] : C[4], ...(got ? [LOOK[F.id][2], [got + 'を　もらった！', '装備の所で　身につけられる。']] : []), ...(won ? [] : [[reasonOf(F.id, fell), '策　' + tipOf(F.id, fell)]])], () => go(Shop(back, { q, won })), art(won ? 'kneel0' : 'win1')), e = s.enter; s.enter = () => { SND.music(null); SND.play(won ? 'win' : 'lose'); e && e() }; return s } };
  let D = null; const bout = () => { const d = D = new Duel(rageOf(type, F.lv, { looks: ['ronin', F.id], names: [ME(), F.name], place: SCENE_OF[F.id], pa: gearP(SAVE.eq, 24), pb: foeParams(type, F.lv), skip: true, soft: 1, brain: makeAI(type, F.lv), onSet: settle, onOver: S => { settle(S); go(res()) } })), s = duelScreen(d, F.rage ? 'sayo' : 'fight'); s.leave = () => go(res ? res() : Shop(back, { q, won: false })); go(s) };
  SND.music(null); go(pages([['六文屋の　' + C[0], F.name], C[2]], bout, art('guard0')));
}
function Shop(back = () => go(Town(0)), from = null) {
  let say = ['', ''], c = 0, m = null, look = null, t0 = 0, keep = 0, telling = false, foe = null, n0 = Math.floor(Math.random() * 60);
  const speak = (...l) => { say = l; c = 0; t0 = performance.now(); $('say').textContent = l.join('') }, full = () => say[0].length + say[1].length, gone = q => SAVE.own[q[0]].includes(q[1]), quit = () => back();
  /* a fast second tap must not fall through to the next question */
  const guard = items => items.map(it => ({ ...it, go: () => { if (performance.now() - t0 > 250) it.go() } }));
  const shelf = () => {
    look = null; foe = null; telling = false; const L = SAVE.shop.list, left = L.filter(q => !gone(q)).length;
    m = new Menu([...guard(L.map(q => ({ t: () => GEAR[q[0]].items[q[1]].name, q, go: () => gone(q) ? speak('それ　もう　あんたのやで。', '気に入ってくれて　うれしいわ。') : ask(q) }))), ...guard([{ t: '話を聞く', go: chat }])], { x: 126, y: 29, dy: 16, w: 194, back: quit, sel: Math.min(keep, L.length) }); return left;
  };
  /* a talk: any key or tap turns the page, もどる breaks it off */
  const chat = () => {
    if ((SAVE.shop.told | 0) >= TALKS) return speak(...gossip());
    const pal = SAVE.pal < PALS.length && SAVE.tale >= 3 * (SAVE.pal + 1), all = [...YARN, ...PALS], k = SAVE.tale < YARN.length ? SAVE.tale : Math.floor(Math.random() * all.length), src = pal ? PALS[SAVE.pal] : all[k], pages = [...src], list = m; let p = 0, done = false; keep = m.sel; telling = true; speak(...pages[0]);
    const finish = () => {
      done = true; stock(); const S = SAVE.shop, was = S.off | 0, off = S.off = Math.min(3, was + mood()); S.told = (S.told | 0) + 1; if (pal) SAVE.pal++; else SAVE.tale = Math.min(YARN.length, Math.max(SAVE.tale, k + 1));
      for (const [need, slot, n, words] of KEEPSAKE) if (SAVE.tale >= need && !SAVE.own[slot].includes(n)) { SAVE.own[slot].push(n); pages.push(words, [GEAR[slot].items[n].name + 'を　もらった！', '装備の所で　身につけられる。']) }
      pages.push(off > was ? CUT[off - 1] : pickOne(ENDTALK, n0++)); if (off > was || pages.length > src.length + 1) SND.play('coin'); save();
    };
    const next = () => { if (c < full() * 2) { c = full() * 2; return } if (performance.now() - t0 < 200) return; if (p === src.length - 1 && !done) finish(); p++; if (p < pages.length) speak(...pages[p]); if (done && p >= pages.length - 1) { keep = SAVE.shop.list.length; shelf() } else SND.play('move') };
    m = { sel: list.sel, key(q) { if (q === 'back' && !done) { shelf(); speak('なんや　もう　行くんか。', 'つづきは　また今度な。') } else if (q === 'ok' || q === 'right' || q === 'down' || q === 'back') next() }, draw(g) { list.draw(g); hit(0, 27, VW, VH - 27, next) } };
  };
  const ask = q => { look = q; keep = m.sel; const it = GEAR[q[0]].items[q[1]], r = n0++; speak(...(r % 2 ? pickOne(TEASE[q[0] === 0 ? 1 : q[0] === 6 ? 3 : 2], r >> 1) : pickOne(TEASE[0], r >> 1))); const deal = SAVE.mon < priceOf(q) && !SAVE.shop.tried && !SAVE.held.some(h => h[0] === q[0] && h[1] === q[1]), at = place(q); foe = null;
    m = new Menu(guard([{ t: '買う', go: () => buy(q) }, ...(deal ? [{ t: '値引き交渉', go: () => dare(q) }] : []), { t: 'やめる', go: no }]), { ...at, ...(deal ? { y: q[0] ? 70 : 78, dy: q[0] ? 18 : 16 } : {}), back: no }) };
  /* he fetches somebody; their face, the stake, and a last chance to walk away */
  const dare = q => { const S = SAVE.shop; if (!STAFF.includes(S.crew)) { S.crew = crewOf(); save() } foe = FOES[S.crew]; SND.play('taiko'); speak(...CREW[foe.id][1]); t0 += 350; m = new Menu(guard([{ t: '勝負する', go: () => haggle(q, back) }, { t: 'やめる', go: () => { foe = null; no() } }]), { x: 218, y: 76, dy: 24, w: 98, back: () => { foe = null; no() } }) };
  const place = q => q[0] ? { x: 218, y: 76, dy: 24, w: 98 } : { x: 218, y: 83, dy: 21, w: 98 };
  const no = () => { shelf(); speak(...pickOne(SHRUG, n0++)) };
  const buy = q => {
    const cost = priceOf(q); if (gone(q)) return no(); if (SAVE.mon < cost) { SND.play('no'); speak('あと　' + (cost - SAVE.mon) + '文　足らんなあ。', !SAVE.shop.tried && m.items.length > 2 ? 'どないしても　欲しいん？' : cutOf(q) && SAVE.held.length ? '取っとくさかい　また　おいで。' : '一番　勝って　戻っといで。'); return }
    SAVE.mon -= cost; SAVE.own[q[0]].push(q[1]); SAVE.held = SAVE.held.filter(h => h[0] !== q[0] || h[1] !== q[1]); tea().shop = 0; save(); SND.play('coin'); speak('まいど　おおきに！', q[0] ? 'せっかくや　着ていくか？' : 'せっかくや　持っていくか？');
    const done = on => () => { if (on) { putOn(q[0], q[1]); SND.play('ok') } shelf(); speak(...(on ? [q[0] ? 'よっ　日本一！　みんな　惚れるで。' : 'おお　怖っ。こっち　向けんといて。', 'ほか　なんか　見てく？'] : ['ほな　包んどくわ。', '着替えは　装備の所でな。'])) }; m = new Menu(guard([{ t: q[0] ? '着ていく' : '持っていく', go: done(true) }, { t: 'しまう', go: done(false) }]), { ...place(q), back: done(false) });
  };
  const hello = () => { const S = SAVE.shop, first = !S.met, fresh = !S.seen, left = shelf(), h = new Date().getHours(); S.met = S.seen = 1; save();
    if (first) speak('おっ　生きた客や！　珍しいなあ。', '六文屋や。ゆっくり　見てって。'); else if (!left) speak(goods().length ? '今日の荷は　売り切れや！' : 'もう　売るもん　あらへん！', goods().length ? 'おおきに。また　仕入れとくわ。' : 'あんた　百鬼の　親玉か。'); else if (!SAVE.tale) speak('いらっしゃい！', '話し相手が　ほしかってん。'); else if (fresh) speak('おっ　ええとこ　来たなあ！', '荷　入れ替えた　とこやで。'); else speak(SAVE.tale >= 8 ? 'おっ　来た来た！　待っとったで。' : h > 4 && h < 11 ? 'おはようさん。朝は　眠いなあ。' : h > 21 || h < 5 ? '夜ふかしやなあ。わしもやけど。' : 'まいど！　また　来てくれたん。', pickOne(['今日は　何　見てく？', 'ゆっくり　してってな。', '見るだけでも　ええで。'], n0++)) };
  return { get menu() { return m }, enter() {
    SND.music('mise'); stock(); keep = 0; hello(); if (!from) { for (const id in LOOK) { const got = owed(id); if (got) { speak(LOOK[id][1], got + 'や。'); SND.play('coin'); return } } const w = SAVE.eq[6], as = twin; twin = TWIN[w] ? w : 0; if (twin && (twin !== as || Math.random() < .35)) speak(...TWIN[w][twinN++ % 3]); return } const { q, won } = from, i = SAVE.shop.list.findIndex(p => p[0] === q[0] && p[1] === q[1]); from = null;
    if (won && i >= 0) { m.sel = i; ask(q); speak('ほんまに　勝ちよった！', SAVE.mon < priceOf(q) ? '足りるまで　取っといたるわ。' : '約束の　値引きや。どないする？') } else speak('惜しかったなあ。まあ　座り。', '荷が　替わったら　また　挑んでや。') }, tick() { if (c < full() * 2) { c++; if (c % 7 === 0) SND.play('step') } if (!look && !telling && T % 60 === 0 && !nextScr) { const S = SAVE.shop; stock(); if (SAVE.shop !== S) { shelf(); SAVE.shop.seen = 1; save(); speak('ほい　新しい荷　来たで！', '見てって　見てって。') } } }, draw(g) {
    rect(g, K, 0, 0, VW, VH); text(g, '六文屋', 12, 6, W_); coins(g, 74, 14); text(g, SAVE.mon + '文', 83, 6, W_); const min = Math.max(1, Math.ceil((TURN - Date.now() % TURN) / 60000)); text(g, '品替え' + min + '分', 236, 6, L_, { a: 1 }); rect(g, R_, 0, 26, VW, 2); backMark(g, telling ? () => m.key('back') : quit);
    const talking = c < full() * 2, off = SAVE.shop.off | 0; stall(g, 0, 28, T, talking); rect(g, W_, 118, 28, 1, 98); if (!m) return;
    if (foe) {
      g.save(); g.beginPath(); g.rect(119, 28, 98, 98); g.clip(); discB(g, R_, 168, 92, 32); const s = sprite(foe.id, 'guard0', Math.floor(T / 9) % 4, -1, 0); g.drawImage(s.c, 172 - s.ox, 121 - s.oy); g.restore(); text(g, foe.name, 316, 31, W_, { a: 1, e: K }); const cost = Math.ceil(GEAR[look[0]].items[look[1]].cost * (10 - Math.min(9, cutOf(look) + foe.shop + tea().shop * 2)) / 10), can = SAVE.mon >= cost; text(g, kan(foe.shop) + '割引で' + (String(cost).length < 4 ? ' ' : '') + cost, 316, 50, R_, { a: 1, e: K }); if (!can && performance.now() - t0 > 3200 && !foe.told) { foe = { ...foe, told: 1 }; speak('勝って　値が下がっても', 'あと　' + (cost - SAVE.mon) + '文　足らんで。') }
    } else if (look) {
      /* clothes are shown whole; a weapon closer up, with what it gives and takes written above */
      const [i, n] = look, arm = i === 0, it = GEAR[i].items[n], eq = SAVE.eq.map((v, s) => s === i ? n : s === 6 && isCloth(i) ? 0 : v), own = gone(look); g.save(); g.beginPath(); g.rect(119, 28, 98, 98); g.clip(); discB(g, D_, 160, arm ? 112 : 90, 32); const s = sprite('ronin', 'guard0', Math.floor(T / 9) % 4, 1, 0, 0, 0, eq); g.drawImage(s.c, 156 - s.ox, (arm ? 148 : 124) - s.oy); g.restore();
      if (arm) { rect(g, K, 119, 28, 201, 50); text(g, it.name, 123, 29, W_); text(g, '長所　' + it.up, 123, 45, W_); text(g, '短所　' + it.down, 123, 61, L_) } else text(g, it.name, 316, 31, W_, { a: 1, e: K });
      const y = arm ? 29 : 50, now = priceOf(look) + '文'; text(g, own ? '買った品' : now, 316, y, own ? L_ : R_, { a: 1, e: K });
      if (!own && cutOf(look) && (!arm || it.name.length < 6)) { const was = it.cost + '文', x = 316 - textMask(now, R_, JP, 16).width - 6, w = textMask(was, D_, JP, 16).width; text(g, was, x, y, L_, { a: 1 }); rect(g, R_, x - w, y + 8, w, 1) }
    }
    m.draw(g); if (!look) { SAVE.shop.list.forEach((q, i) => { const it = GEAR[q[0]].items[q[1]], own = gone(q), y = 29 + i * 16; if (own) { rect(g, m.sel === i ? R_ : K, 124, y, 146, 16); text(g, it.name, 126, y, m.sel === i ? L_ : D_) } text(g, own ? '売切' : priceOf(q) + '文', TOUCH && m.sel === i ? 298 : 314, y, own ? m.sel === i ? L_ : D_ : m.sel === i ? W_ : SAVE.held.some(h => h[0] === q[0] && h[1] === q[1]) ? R_ : SAVE.mon >= priceOf(q) ? W_ : L_, { a: 1 }) }); const i = SAVE.shop.list.length; if (off) text(g, ['', '一割引中', '二割引中', '三割引中'][off], TOUCH && m.sel === i ? 298 : 314, 29 + i * 16, m.sel === i ? W_ : R_, { a: 1 }) }
    rect(g, K, 0, 126, VW, 54); rect(g, W_, 0, 126, VW, 1); frame(g, 2, 129, 316, 49); let left = Math.floor(c / 2); say.forEach((l, i) => { text(g, l.slice(0, Math.max(0, left)), 14, 134 + i * 19, W_); left -= l.length }); if (telling && !talking && T % 40 < 26) text(g, '▼', 310, 157, R_, { a: 1 });
  } };
}

/* ---------- 町: every place where money changes hands ---------- */
/* one long road. The view follows the ronin; the names below are always all there, so any door is one press away */
const DOORS = [['六文屋', 174, '六兵衛の　行商。品を　買う。', () => Shop()], ['賭場', 206, '賽と　札で　文を　ふやす。', () => Toba()], ['鍛冶屋', 392, '矢弾き。武器の　飾りと　音。', () => Smithy()], ['茶屋', 548, '団子と　町の人の話。所作も。', () => teaDoor()], ['仕立屋', 675, '服の　仕立てと　作り変え。', () => Tailor()]];
function Town(sel = Town.at || 0) {
  const spot = i => DOORS[i][1], view = v => Math.max(0, Math.min(420, v - 160)); let x = spot(sel), dir = 1, cam = view(x); const quit = () => go(Home()), m = new Menu(DOORS.map(d => ({ t: d[0], go: () => go(d[3]()) })), { sel, back: quit }), key = m.key;
  m.key = k => key.call(m, k === 'left' ? 'up' : k === 'right' ? 'down' : k);
  m.draw = g => { rect(g, K, 0, 140, VW, 21); m.items.forEach((it, i) => { const on = i === m.sel; if (on) rect(g, R_, i * 64, 140, 64, 21); else if (i) rect(g, D_, i * 64, 143, 1, 15); text(g, it.t, i * 64 + 32, 142, on ? W_ : L_, { a: .5 }); hit(i * 64, 137, 64, 43, () => m.tap(i)) }) };
  return { menu: m, enter() { SND.music('machi') }, tick() { Town.at = m.sel; const d = spot(m.sel) - x; if (d) { dir = Math.sign(d); x += dir * Math.min(2 + Math.abs(d) / 26, Math.abs(d)); if (T % 12 === 0) SND.play('step') } else dir = m.sel ? 1 : -1; cam += (view(x) - cam) * .2 }, draw(g) {
    rect(g, K, 0, 0, VW, VH); const v = Math.round(cam); street(g, T, m.sel, v); const s = sprite('ronin', x === spot(m.sel) ? 'win1' : 'road' + Math.floor(T / 5) % 4, Math.floor(T / 9) % 4, dir, 0); g.save(); g.beginPath(); g.rect(0, 27, VW, 112); g.clip(); g.drawImage(s.c, Math.round(x) - v - s.ox, 137 - s.oy); g.restore();
    text(g, '町', 12, 6, W_); rect(g, R_, 0, 26, VW, 2); backMark(g, quit); rect(g, W_, 0, 139, VW, 1); m.draw(g); hit(0, 27, VW, 110, () => m.pick(m.sel)); rect(g, W_, 0, 161, VW, 1); text(g, DOORS[m.sel][2], 8, 163, W_); text(g, SAVE.mon + '文', 312, 163, R_, { a: 1 });
  } };
}
/* ---------- the three houses further on share one counter: the keeper on the left, a short list, and what is being said ---------- */
/* the tune each house plays; the street has its own, and 六文屋 and 賭場 name theirs where they open */
const HOUSE = { 鍛冶屋: 'kaji', 茶屋: 'chaya', 仕立屋: 'shitate' };
function counter(name, at, art, hello, list, o = {}) {
  let say = ['', ''], c = 0, n = Math.floor(Math.random() * 60), over = null; let quit = o.quit || (() => go(Town(at))); const full = () => say[0].length + say[1].length, talking = () => c < full() * 2;
  const s = { n: () => n++, speak(l) { say = l; c = 0; $('say').textContent = l.join('') }, show(f) { over = f }, list(l, sel, q) { m.items = l; m.sel = sel; m.armed = -1; quit = m.back = q; layout() }, enter() { SND.music(HOUSE[name]); s.speak(hello(n++)); if (o.start) o.start(s) }, get menu() { return over ? null : m }, key(k) { if (over && over.key) over.key(k) },
    tick() { if (c < full() * 2) { c++; if (c % 7 === 0) SND.play('step') } if (over) over.tick() }, draw(g) {
      rect(g, K, 0, 0, VW, VH); text(g, name, 12, 6, W_); coins(g, 74, 14); text(g, SAVE.mon + '文', 83, 6, W_); rect(g, R_, 0, 26, VW, 2); backMark(g, over ? () => over.key(over.back ? 'back' : 'ok') : quit);
      art(g, 0, 28, T, talking(), o.back && o.back(say, c)); rect(g, W_, 118, 28, 1, 98); if (over) over.draw(g); else { m.draw(g); if (o.extra) o.extra(g, m) }
      rect(g, K, 0, 126, VW, 54); rect(g, W_, 0, 126, VW, 1); frame(g, 2, 129, 316, 49); let left = Math.floor(c / 2); say.forEach((l, i) => { text(g, l.slice(0, Math.max(0, left)), 14, 134 + i * 19, W_); left -= l.length });
    } };
  const m = new Menu(list(s), { x: 130, y: o.y || 38, dy: o.dy || 24, w: 184, back: quit }); return s;
}
/* choosing by looking: the ronin at twice his size, rows of ◀ ▶, a price and a button. rows: [name, () => list, get, set] */
function fitting(title, back, rows, eq, price, buy, note) {
  const turn = (r, d) => { const n = r[1]().length; if (n) r[3]((r[2]() + d + n) % n) }, len = r => Math.max(...r[1]().map(v => v.length), 1), quit = () => back(), P = () => price();
  const items = rows.map(r => ({ t: () => r[0] + '◀' + wide(r[1]()[r[2]()] || '', len(r)) + '▶', adj: d => turn(r, d) })), m = new Menu([...items, { t: () => P()[1], go: () => buy(P()[0]) }], { x: 126, y: 33, dy: 21, w: 190, back: quit });
  return { menu: m, enter() { SND.music(HOUSE[title]) }, draw(g) {
    rect(g, K, 0, 0, VW, VH); g.save(); g.beginPath(); g.rect(0, 28, 118, 152); g.clip(); discB(g, D_, 58, 98, 50); rect(g, D_, 0, 172, 118, 1); const e = eq(); const cu = SEW(e)[1]; if (cu === 11 || e[3] === 21) BLOOD = Math.floor(T / 70) % 3; if ((cu === 7 || cu === 10 || e[3] === 17) && T % 150 > 84) { const s = sprite('ronin', cu !== 10 || T % 150 < 106 ? 'act1' : 'rec0', Math.floor(T / 9) % 4, 1, 0, 0, 0, [0, ...e.slice(1)]), b = boxOf(s); g.drawImage(s.c, Math.round(59 - (b[0] + b[1]) / 2) - s.ox, 171 - s.oy) } else hero(g, 58, 171, e, 71); BLOOD = 0; g.restore(); rect(g, W_, 118, 28, 1, 152);      // 裏勝り and 桜吹雪 show themselves only in the swing, 返り血染め round by round
    text(g, title, 12, 6, W_); coins(g, 128, 14); text(g, SAVE.mon + '文', 138, 6, W_); rect(g, R_, 0, 26, VW, 2); backMark(g, quit); m.draw(g); const p = P()[0]; rect(g, D_, 124, 140, 190, 1); note(p).forEach((l, i) => text(g, l, 126, 144 + i * 17, i ? L_ : W_));
  } };
}
/* ---------- 鍛冶屋 ---------- */
const ANVIL = {
  hello: [['一徹じゃ。刀を　見せい。', '……泣いとるぞ　その刃。'], ['また　来たか。', '火は　いつでも　起きとる。'], ['目吉は　達者か。', '二人で　四つ目の　仲よ。'], ['一本足だと　笑うな。', '鉄を打つにゃ　一本で足りる。'], ['切れ味は　変えん。', '変えるのは　面構えよ。']],
  talk: [['お前の師匠の刀も　わしが打った。', '……もう　昔の　話じゃ。'], ['百鬼を　斬った刃はな', '夜中に　小さく　鳴る。'], ['紅い刃は　よく売れる。', '返り血が　目立たんと。'], ['炎の刃文は　気まぐれ。', '三本に　一本しか　出ん。'], ['岩鉄の　肌は　かたかろう。', 'あれで　槌が　二本折れた。'], ['黒鋼の　鎧の　中はな', 'わしが　打った時は　居たんじゃ。'], ['六兵衛は　値切りすぎる。', '狸め　鉄を　葉で買う気か。'], ['弾かれるのを　怖がるな。', '鉄は　打たれて　強くなる。']],
  done: [['ほれ　打ち上がった。', '名は　わしが　つけた。'], ['よい音が　した。', '大事に　使え。']],
};
const isSword = eq => { const k = GEAR[0].items[eq[0]].kind; return !k || k === 'nito' };
function forge() { if (!Array.isArray(SAVE.forge) || SAVE.forge.length !== 4) SAVE.forge = [[0], [0], [0], [0]]; return SAVE.forge = SAVE.forge.map(l => [...new Set([0, ...(Array.isArray(l) ? l.filter(i => i > 0 && i < 4) : [])])]) }
const Smithy = res => counter('鍛冶屋', 2, FORGEROOM, n => res ? res.say : pickOne(ANVIL.hello, n), s => [{ t: '矢弾き', go: () => go(TryOut()) }, { t: '武器を　こしらえる', go: () => go(Craft()) }, { t: '一徹と　話す', go: () => s.speak(pickOne(ANVIL.talk, s.n())) }, { t: '町へ　もどる', go: () => go(Town(2)) }], { y: 38, dy: 20, start(s) {
  let q = res; res = null; if (!q || q.n === undefined) { const gifts = q ? [] : arrowGifts(); if (!gifts.length) return; s.speak(gifts.some(i => CHARMS[i][4]) ? gifts.length > 1 ? ['ためて　おった　形見じゃ。', '全部　飾りに　して　おいたぞ。'] : [FOES[foeAt(CHARMS[gifts[gifts.length - 1]][4] * 10).type].name + 'を　斬ったそうじゃな。', '形見で　飾りを　作ったぞ。'] : ['前に　弾いた　矢でな、', 'こんな物を　作ったぞ。']); q = { gifts } }
  const G9 = [...(q.first ? [0] : []), ...(q.gifts || [])], big = {}, pic = k => { const v = Math.floor(T / 9) % 4, id = k * 4 + v; if (!big[id]) { const b = new Pix(26, 24, 13, 2); trinketBig(b, k, 0, 0, [0, 1, 0, -1][v], v, 0); big[id] = b.canvas() } return big[id] }, many = q.n === undefined && G9.length > 3; let u = 0, at = 0; const card = { key() { if (u > 14) { if (!many && at < G9.length - 1) { if (!at++ && q.first) s.speak(['弾いた矢で　飾りも　作った。', '武器に　付けて　みい。']); u = 17; SND.play('ok') } else s.show(null) } }, tick() { if (++u === 16 && q.pay) SND.play('coin') }, draw(g) {
    if (q.n !== undefined) {
    text(g, q.n + '本', 176, 40, W_, { a: .5, z: 2 }); if (q.top && q.n) text(g, '新記録', 176, 76, R_, { a: .5 }); else text(g, '最高　' + q.best + '本', 176, 76, L_, { a: .5 }); if (u > 16) text(g, q.pay ? q.pay + '文' : '文なし', 176, 98, q.pay ? W_ : L_, { a: .5 }) } const mid = q.n === undefined ? 219 : 270;
    if (many) { const c = Math.min(6, Math.ceil(G9.length / 2)); G9.forEach((k, i) => g.drawImage(pic(k), Math.round(219 - c * 16 + i % c * 32 + 3), 38 + Math.floor(i / c) * 36)); hit(119, 27, VW - 119, VH - 27, () => card.key()); return }
    if (at < G9.length - 1) text(g, '▶', 316, 60, W_, { a: 1 });
    if (G9[at]) { const k = G9[at]; discB(g, D_, mid, 66, 30); g.drawImage(pic(k), mid - 26, 42, 52, 48); text(g, CHARMS[k][0], mid, 100, R_, { a: .5 }) }
    else if (q.first) { const p = sprite('ronin', 'idle0', Math.floor(T / 9) % 4, 1, 0, 0, 0, [0, SAVE.eq[1], 15, SAVE.eq[3], SAVE.eq[4], SAVE.eq[5], 0, 0, 0, SAVE.eq[9], SAVE.eq[10]]); g.save(); g.beginPath(); g.rect(222, 28, 98, 80); g.clip(); discB(g, D_, 272, 72, 28); g.drawImage(p.c, 268 - p.ox, 104 - p.oy); g.restore(); text(g, '矢絣の衣', 270, 108, R_, { a: .5 }) } hit(119, 27, VW - 119, VH - 27, () => card.key());
  } }; s.show(card) } });
/* ---------- 武器をこしらえる ----------
   What hangs from each weapon is remembered weapon by weapon: SAVE.charm = { own: [bought once, good for all], on: { weapon: trinket } } */
{ const o = SAVE.charm, had = o && typeof o === 'object', tuft = SAVE.eq[7] >> 6 & 3, own = [...new Set([0, ...forge()[3], ...(had && Array.isArray(o.own) ? o.own.filter(i => i > 0 && i < CHARMS.length && i % 1 === 0) : [])])], on = {};
  const h = SAVE.hue && typeof SAVE.hue === 'object' ? SAVE.hue : null, steel = SAVE.eq[7] & 3, hue = {}; GEAR[0].items.forEach((it, w) => { const v = h ? h[w] : isSword([w]) && steel; if (v > 0 && forge()[0].includes(v)) hue[w] = v }); SAVE.hue = hue;
  GEAR[0].items.forEach((it, w) => { const v = had && o.on ? o.on[w] : isSword([w]) && tuft; if (v > 0 && own.includes(v)) on[w] = v }); SAVE.charm = { own, on }; SAVE.eq[7] &= 60 }
/* 見立て: SAVE.shape = { own: [weapon * 10 + which], on: { weapon: which } } */
{ const o = SAVE.shape && typeof SAVE.shape === 'object' ? SAVE.shape : {}, own = [], on = {}; for (const w in MITATE) MITATE[w].forEach((q, i) => { const c = w * 10 + i + 1; if (Array.isArray(o.own) && o.own.includes(c)) { own.push(c); if (o.on && o.on[w] === i + 1) on[w] = i + 1 } }); SAVE.shape = { own, on } }
SHAPE = G => !G ? 0 : G.other ? G.shape | 0 : SAVE.shape.on[G[0]] | 0;
const armName = G => { const it = GEAR[0].items[G[0]], q = MITATE[G[0]] && MITATE[G[0]][SHAPE(G) - 1]; return q ? it.name.replace('河童の', '') + '「' + q[0] + '」' : it.name };
HUE = G => !G ? 0 : G.other ? G[7] & 3 : SAVE.hue[G[0]] | 0;
CHARM = G => !G ? 0 : G.other ? G.charm | 0 : SAVE.charm.on[G[0]] | 0;
const Craft = () => counter('鍛冶屋', 2, FORGEROOM, n => [['どこを　こしらえる。', '強さは　変わらんぞ。'], ['武器は　友じゃ。', 'たまには　着飾らせて　やれ。']][n % 2], () => [{ t: '飾りを　付ける', go: () => go(Hang()) }, { t: '色を　変える', go: () => go(Hang(1)) }, { t: '形を　見立てる', go: () => go(Hang(2)) }, { t: '弾く音を　変える', go: () => go(Chime()) }, { t: '刀の　刃文と鍔', go: () => go(Forging()) }, { t: 'もどる', go: () => go(Smithy()) }], { y: 29, dy: 16, quit: () => go(Smithy()) });
/* any weapon in hand, any trinket (mode 1 any colour, mode 2 another shape): tried on before it is paid for */
function Hang(mode = 0) {
  const C = [SAVE.charm, { own: forge()[0], on: SAVE.hue }, SAVE.shape][mode], dye = mode === 1, cast = mode === 2, has = i => SAVE.own[0].includes(i), arms = GEAR[0].items.map((it, i) => i).filter(i => cast ? MITATE[i] : has(i)), longest = Math.max(...arms.map(i => GEAR[0].items[i].name.length)), big = {};
  const start = cast && !MITATE[SAVE.eq[0]] ? arms.findIndex(has) : arms.indexOf(SAVE.eq[0]); let w = Math.max(0, start), k = C.on[arms[w]] | 0, said = null;
  const ware = () => cast ? [['元の形', 0, ['生まれたままの　形。', 'これも　悪くない。']], ...MITATE[arms[w]]] : dye ? HUES : CHARMS, long = cast ? 5 : dye ? 3 : 4, code = () => cast ? arms[w] * 10 + k : k, owns = () => !k || C.own.includes(code()), on = () => C.on[arms[w]] | 0, quit = () => { SND.play('no'); go(Craft()) };
  const turn = (r, d) => { const n = ware().length; if (r) k = (k + d + n) % n; else { w = (w + d + arms.length) % arms.length; k = on(); if (cast && !k) k = 1 } said = null; if (!mode && k === 3 && r) SND.play('bell') }; if (cast && !k) k = 1;
  const put = () => { const q = ware()[k], c = owns() ? 0 : q[1]; if (k === on()) return SND.play('no'); if (!mode && !owns() && (q[3] || q[4])) { SND.play('no'); said = ['売り物では　ない。', q[4] ? '親玉を　斬って　こい。' : '矢弾きで　腕を　見せい。']; return } if (!has(arms[w])) { SND.play('no'); said = ['まず　元の　武器じゃ。', '六文屋に　あるぞ。']; return } if (SAVE.mon < c) { SND.play('no'); said = ['あと　' + (c - SAVE.mon) + '文　足りん。', '斬って　かせいで　こい。']; return }
    SAVE.mon -= c; if (c) C.own.push(code()); if (k) C.on[arms[w]] = k; else delete C.on[arms[w]]; save(); SND.play(c ? 'coin' : 'ok'); if (mode) SND.play('clash'); else if (k === 3) SND.play('bell');
    said = cast ? c ? ['……出来て　しもうた。', '斬れ味は　元の　ままよ。'] : ['打ち直したぞ。', ''] : c ? [dye ? 'よい色に　上がった。' : '付けて　やったぞ。', 'ほかの武器にも　使える。'] : [dye ? '塗り替えたぞ。' : k ? '付け替えたぞ。' : '外して　おいた。', ''] };
  const chief = q => { const f = foeAt(q[4] * 10).type; return SAVE.met.includes(f) ? FOES[f].name + 'を　斬れば　もらえる' : 'まだ　見ぬ　親玉の物' }, words = () => { const q = ware()[k]; return !mode && q[4] && !owns() && !SAVE.met.includes(foeAt(q[4] * 10).type) ? ['斬った者だけが　持てる。', '楽しみに　しておれ。'] : q[2] };
  const say = () => { const q = ware()[k]; return cast ? k === on() ? '今の形' : !has(arms[w]) ? '武器を　持っていない' : owns() ? 'この形に　する' : q[1] + '文で　作る' : dye ? k === on() ? '今の色' : owns() ? 'この色に　する' : q[1] + '文で　色を替える' : k === on() ? k ? '付けて　ある' : '飾りは　ない' : !k ? '外す' : owns() ? '付ける' : q[4] ? chief(q) : q[3] ? '矢弾き　' + kan(q[3]) + '本でもらえる' : q[1] + '文で　付ける' };
  const m = new Menu([{ t: () => '武器◀' + wide(GEAR[0].items[arms[w]].name, longest) + '▶', adj: d => turn(0, d) }, { t: () => ['飾り◀', '色　◀', '形　◀'][mode] + wide(ware()[k][0], long) + '▶', adj: d => turn(1, d) }, { t: say, go: put }], { x: 126, y: 33, dy: 21, w: 190, back: quit, sel: 1 });
  return { menu: m, enter() { SND.music('kaji') }, draw(g) {
    rect(g, K, 0, 0, VW, VH); g.save(); g.beginPath(); g.rect(0, 28, 118, 152); g.clip(); discB(g, D_, 58, 104, 46); rect(g, D_, 0, 164, 118, 1);
    const keep = [CHARM, HUE, SHAPE], f = G => k; if (cast) SHAPE = f; else if (dye) HUE = f; else CHARM = f; const s = posed('ronin', true, [arms[w], ...SAVE.eq.slice(1)]); [CHARM, HUE, SHAPE] = keep; g.drawImage(s.c, s.at - 1 - s.ox, 162 - s.oy); g.restore(); rect(g, W_, 118, 28, 1, 152);
    text(g, ['飾りを付ける', '色を変える', '形を見立てる'][mode], 12, 6, W_); coins(g, 128, 14); text(g, SAVE.mon + '文', 138, 6, W_); rect(g, R_, 0, 26, VW, 2); backMark(g, quit); m.draw(g);
    if (cast) text(g, '効きめは　元と　同じ。', 126, 112, L_);
    else if (dye) HUES.forEach((q, i) => { const x = 150 + i * 36; if (i === k) rect(g, R_, x - 2, 102, 32, 28); rect(g, K, x, 104, 28, 24); rect(g, i ? [0, R_, D_, L_][i] : { 3: R_, 12: R_, 17: D_ }[arms[w]] || W_, x + 2, 106, 24, 20); if (!C.own.includes(i)) coins(g, x + 14, 116); hit(x - 4, 98, 36, 36, () => { k = i; said = null; SND.play('move') }) });
    else if (k) { const v = Math.floor(T / 9) % 4, id = k * 4 + v; if (!big[id]) { const b = new Pix(26, 24, 13, 2); trinketBig(b, k, 0, 0, [0, 1, 0, -1][v], v, 1); big[id] = b.canvas() } g.drawImage(big[id], 191, 96, 52, 48) } rect(g, D_, 124, 142, 190, 1); (said || words()).forEach((l, i) => text(g, l, 126, 145 + i * 17, i ? L_ : W_));
  } };
}
/* ---------- 音を打つ ----------
   The voice of one's own 弾: heard only here, the other side's deflects keep the usual one. [name, price, 一徹's word on it] */
const TONES = [['並の音', 0, ['素の　音じゃ。', '飽きの　こん　音よ。']], ['澄んだ音', 60, ['薄く　焼いて　よう　冷ます。', '長う　響くぞ。']], ['重い音', 60, ['芯に　重い鉄を　打ち込む。', '腹に　来る　音じゃ。']], ['鈴の音', 90, ['鍔に　鈴を　仕込む。', '……わしは　好かん。売れるがな。']]];
function ring() { const o = SAVE.ring && typeof SAVE.ring === 'object' ? SAVE.ring : {}, own = [...new Set([0, ...(Array.isArray(o.own) ? o.own.filter(i => i > 0 && i < TONES.length && i % 1 === 0) : [])])]; return SAVE.ring = { own, on: own.includes(o.on) ? o.on : 0 } }
const Chime = () => counter('鍛冶屋', 2, FORGEROOM, () => ['弾いた時の　音を　変える。', '買う前に　聴いて　いけ。'], s => {
  const home = () => go(Craft()), hear = k => { if (OPT.sfx) SND.ring(k); else s.speak(['効果音が　切って　あるぞ。', '設定で　入れて　から　聴け。']) };
  const all = () => [...TONES.map((q, k) => ({ t: () => q[0] + '　' + (ring().on === k ? '今の音' : ring().own.includes(k) ? 'あり' : q[1] + '文'), go: () => { s.speak(q[2]); hear(k); s.list(one(k), 0, () => back(k)) } })), { t: 'もどる', go: home }], back = k => s.list(all(), k, home);
  const one = k => { const q = TONES[k]; return [{ t: 'もう一度　聴く', go: () => hear(k) }, { t: () => ring().on === k ? '今の音' : ring().own.includes(k) ? 'この音に　する' : q[1] + '文で　打つ', go: () => {
    const r = ring(); if (r.on === k) return s.speak(['もう　その音じゃ。', '']); const own = r.own.includes(k); if (!own && SAVE.mon < q[1]) { SND.play('no'); return s.speak(['あと　' + (q[1] - SAVE.mon) + '文　足りん。', '斬って　かせいで　こい。']) }
    if (!own) { SAVE.mon -= q[1]; r.own.push(k); SND.play('coin') } r.on = k; save(); s.speak(own ? ['付け替えたぞ。', '次に　弾く時を　楽しみに　せい。'] : ['打ち上がった。よい音じゃ。', 'いつでも　元に　戻せるぞ。']); back(k) } }, { t: 'ほかの音', go: () => back(k) }] };
  return all() }, { y: 34, dy: 18, quit: () => go(Craft()) });
/* ---------- 矢弾き ----------
   一徹's doll shoots, the ronin turns the arrows aside. The ronin moves by the very rules of a duel (SIM), always with the plain sword's timing; only 弾 and 退く reach him, and he walks back to his mark by himself.
   An arrow meets him the way a thrown クナイ does in sim.js fly(). Two hits end it. RANGE: [arrows stopped, 文] */
const RANGE = [[10, 20], [20, 50], [30, 100]], RANGE_FEE = 10, RANGE_DAY = 3, MARK_X = 92, DOLL_X = 254;
const CALL = { 1: '', 6: '速さを　まぜるぞ。', 11: '光らぬ弓は　射るふりじゃ。', 16: '二本　続けて　行くぞ。', 21: '赤い矢は　弾けん。退け！', 31: 'ここからは　加減せんぞ。' };
function range() { const o = SAVE.range && typeof SAVE.range === 'object' ? SAVE.range : {}, d = dayNo(), n = (v, m) => Math.max(0, Math.min(m, v | 0)); return SAVE.range = { best: n(o.best, 9999), clear: o.clear ? 1 : 0, d, paid: o.d === d ? n(o.paid, RANGE_DAY) : 0 } }
/* what the nth arrow is like: draw = frames the bow is held, rest = frames before the next one, v = speed, and one habit at most. The first arrow of every new habit shows it plainly */
function shotOf(n, r = Math.random) {
  const hard = n > 30 ? Math.min(12, (n - 30) / 3) : 0, a = { draw: 36 - hard, rest: 38 - hard, v: 3.8, red: 0, fake: 0, twin: 0 }; if (n < 6) return a; a.v = [3, 4, 5.2][Math.floor(r() * 3)] + hard * .05; const x = r();
  if (n === 11) a.fake = 1; else if (n === 16) a.twin = 1; else if (n === 21) a.red = 1; else if (n > 21) { if (x < .3) a.red = 1; else if (x < .5) a.fake = 1; else if (x < .75) a.twin = 1 } else if (n > 16) { if (x < .4) a.twin = 1; else if (x < .6) a.fake = 1 } else if (n > 11 && x < .4) a.fake = 1;
  if (a.red) { a.draw = 44 - hard; a.rest = 62 - hard } return a;
}
class Range extends Duel {
  constructor(rec, end) {
    super({ looks: ['ronin', 'ronin'], names: ['', ''], pa: { dw: 12, bk: 26 }, pb: {}, timed: false, endless: true, intro: 1, gear: [SAVE.eq, null], plain: 1 });
    this.only = 1; this.rec = rec; this.end = end; this.n = 0; this.shot = 0; this.hits = 0; this.air = []; this.stuck = []; this.st = 'rest'; this.c = 96; this.a = null; this.still = 0; this.out = 0; this.call(keyName('parry') + 'で　矢を弾け。二本受けたら　仕舞い。', 110);
  }
  call(s, n = 84) { this.bar = { s, t: n } }
  /* the smallest thing that can be asked of a doll: rest, draw, perhaps a sham, loose, perhaps a second at once */
  aim() {
    if (this.st === 'rest') { if (--this.c > 0) return; const n = this.shot + 1; if (CALL[n] && this.called !== n) { this.called = n; this.call(CALL[n]); this.c = 96; return } this.a = shotOf(n); this.st = 'draw'; this.sham = this.a.fake; this.c = this.u = Math.round(this.a.draw); SND.play('raiseFoe'); return }
    if (this.st === 'draw') {
      if (!this.sham && this.c === 14) SND.play(this.a.red ? 'glintR' : 'glint'); if (--this.c > 0) return;
      if (this.sham) { this.sham = 0; this.st = 'sham'; this.c = 12; SND.play('feint'); return } this.loose(); return }
    if (this.st === 'sham') { if (--this.c > 0) return; this.st = 'draw'; this.c = this.u = 20; return }
    if (this.st === 'loosed' && --this.c <= 0) { if (this.a.twin) { this.a.twin = 0; this.st = 'draw'; this.c = this.u = 15; SND.play('glint') } else { this.st = 'rest'; this.c = Math.round(this.a.rest) } }
  }
  loose() {
    const a = this.a, p = yumi(2, a.red, 0).tip, x = DOLL_X + p[0], y = GROUND + p[1], me = this.S.f[0].x; this.shot++; this.st = 'loosed'; this.c = 8; SND.play('throw');
    if (a.red) { const n = 54; this.air.push({ red: 1, x, y, to: me, vx: (me - x) / n, vy: (GROUND - y - .055 * n * n) / n, g: .11 }) } else this.air.push({ x, y, vx: -a.v, vy: (110 - y) / Math.max(1, (x - me) / a.v), g: 0 });
  }
  hurtBy(q) {
    const f = this.S.f[0]; this.hits++; f.st = 'brk'; f.fr = 0; f.sid++; f.bx = 0; this.air = []; this.shake = 8; SND.play('blood'); for (let i = 0; i < 26; i++) this.bits.push({ x: f.x, y: 112, vx: -Math.random() * 2.4, vy: -Math.random() * 2.6, g: .13, n: 60, c: R_, s: 1 + i % 2 });
    if (this.hits > 1) { this.out = 1; this.call('そこまで！', 200) } else { this.st = 'rest'; this.c = 74; this.say('あと一本', 160, 50, W_, 50) }
  }
  saved() { this.n++; if (!this.rec && this.n >= 30) { this.out = 1; this.air = []; this.call('三十本！　見事じゃ。', 200); SND.play('start') } }
  tick(bits) {
    const S = this.S, f = S.f[0], stop = S.fz > 0; if (this.out) { bits = 0; if (++this.out > 80 && !this.done) this.finish() }
    let b = bits & 17; const busy = this.air.some(q => q.red) || this.a && this.a.red && this.st !== 'rest'; this.still = b || busy || f.st !== 'idle' ? 0 : this.still + 1; if (f.x < MARK_X - 1 && (this.still > 12 || this.home) && !b && !busy && f.st === 'idle') { this.home = 1; b = 2 } else this.home = 0;
    super.tick(b); if (this.bar && --this.bar.t <= 0) this.bar = null; if (stop || this.out || S.phase !== 'fight') return; if (f.st !== 'brk') this.aim();
    for (const q of this.air) {
      q.x += q.vx; q.y += q.vy; q.vy += q.g;
      if (q.red) { if (q.y < GROUND - 14) continue; q.off = 1; if (Math.abs(f.x - q.to) < 18) { this.hurtBy(q); break } this.stuck.push([q.x, GROUND + 2, q.vx, q.vy]); this.stuck = this.stuck.slice(-7); this.dust(q.x, 5, -1); SND.play('step'); this.saved(); if (this.out) break; continue }
      if (q.x > f.x + 10) continue; q.off = 1;
      if (f.st === 'def' && f.fr < f.win) { f.tried = 0; f.st = 'parry'; f.fr = 0; f.sid++; S.fz = 3; this.fx({ k: 'flick', x: q.x, i: 0 }); this.fly = { x: q.x, y: q.y, vx: 1.6 + Math.random(), vy: -3.4, t: 0 }; this.saved(); if (this.out) break } else { this.hurtBy(q); break }
    }
    this.air = this.air.filter(q => !q.off); if (this.fly) { const w = this.fly; w.x += w.vx; w.y += w.vy; w.vy += .16; w.t++; if (w.y > GROUND) this.fly = null }
  }
  watch() {}
  fx(e) { if (e.k !== 'start') super.fx(e) }
  finish() { if (this.done) return; this.done = true; this.end(this.n, this.rec) }
  draw(g) {
    const S = this.S, f = S.f[0], t = this.t, jx = this.shake && !OPT.calm ? this.shake * 7 % 5 - 2 : 0; g.save(); g.translate(jx, 0); yard(g); this.stuck.forEach(([x, y, vx, vy]) => arrow(g, x, y, vx, vy, 1, 18));
    const red = this.a && this.a.red && this.st !== 'rest' ? 1 : 0, k = this.st === 'draw' ? this.u - this.c > this.u * .45 || this.u < 24 ? 2 : 1 : this.st === 'loosed' ? 3 : this.st === 'sham' ? 1 : 0, d = yumi(k, red, Math.floor(t / 10) % 4), dy = this.st === 'loosed' ? 1 : 0;
    for (const q of this.air) if (q.red && Math.floor(t / 4) % 2) { rect(g, R_, q.to - 16, GROUND + 2, 32, 2); rect(g, R_, q.to - 10, GROUND + 5, 20, 1) }
    g.drawImage(d.c, DOLL_X - d.ox + dy, GROUND - d.oy); this.gleam = []; if (this.out && this.hits > 1 && this.out > 14) { const s = sprite('ronin', 'kneel0', Math.floor(t / 9) % 4, 1, 0, 0, 0, SAVE.eq); g.drawImage(s.c, Math.round(f.x) - s.ox, GROUND - s.oy) } else this.drawFighter(g, 0);
    for (const q of this.air) arrow(g, q.x, q.y, q.vx, q.vy, q.red); if (this.fly) { const w = this.fly, a = w.t * .5; arrow(g, w.x, w.y, Math.cos(a), Math.sin(a), 0, 16) }
    if (this.star) { const s = this.star, r = s.r * (1 - s.t / 11); for (let i = -r; i <= r; i++) { const w = Math.max(1, (1 - Math.abs(i) / r) * 4); rect(g, W_, s.x + i, s.y - w / 2, 1, w); rect(g, W_, s.x - w / 2, s.y + i, w, 1) } }
    for (const b of this.bits) rect(g, b.c, b.x, b.y, b.s, b.s);
    if (this.st === 'draw' && !this.sham && this.c < 15 && this.c > 5) { const r = [3, 5, 7, 8, 8, 7, 5, 4, 3][14 - this.c] || 2, x = DOLL_X + d.tip[0], y = GROUND + d.tip[1], c = red ? R_ : W_; rect(g, K, x - r - 2, y - 2, r * 2 + 5, 5); rect(g, K, x - 2, y - r - 2, 5, r * 2 + 5); rect(g, c, x - r, y, r * 2 + 1, 1); rect(g, c, x, y - r, 1, r * 2 + 1); rect(g, W_, x - 1, y - 1, 3, 3) }
    if (red && t % 6 < 4) text(g, '!', DOLL_X + 3, GROUND - 104, R_, { a: .5, e: K, f: EN, z: 2 }); g.restore();
    for (const w of this.words) fude(g, w.s, w.x, w.y - Math.min(6, w.t) * .8, w.c, { z: w.z });
    rect(g, K, 0, 0, VW, 21); rect(g, W_, 0, 21, VW, 1); for (let i = 0; i < 2; i++) this.fuda(g, 14 + i * 14, i < 2 - this.hits ? -1 : 99); text(g, this.n + '本', 160, 2, W_, { a: .5 }); const next = RANGE.find(q => this.n < q[0]); text(g, this.rec ? '最高　' + Math.max(this.n, range().best) + '本' : next ? '次　' + next[0] + '本' : '', 314, 2, L_, { a: 1 });
    if (this.bar) { rect(g, K, 0, 158, VW, 22); rect(g, W_, 0, 158, VW, 1); text(g, this.bar.s, 160, 160, W_, { a: .5 }) }
  }
}
/* the fee is taken as it starts; what was reached is settled the moment it ends */
/* 折れ矢 and 矢羽根: whatever the best run has earned and he has not handed over yet */
/* and one keepsake of every chief who is already in the book */
const arrowGifts = () => { const b = range().best, cut = SAVE.cleared ? 100 : SAVE.n - 1, got = CHARMS.map((q, i) => i).filter(i => (CHARMS[i][3] && b >= CHARMS[i][3] || CHARMS[i][4] && cut >= CHARMS[i][4] * 10) && !SAVE.charm.own.includes(i)); if (got.length) { SAVE.charm.own.push(...got); save() } return got };
function tryOut(rec) {
  if (SAVE.mon < RANGE_FEE) { SND.play('no'); return go(Smithy({ say: ['あと　' + (RANGE_FEE - SAVE.mon) + '文　足りん。', '矢も　ただでは　ないぞ。'] })) } SAVE.mon -= RANGE_FEE; range(); save(); SND.play('coin');
  const d = new Range(rec, n => {
    const o = range(), got = RANGE.filter(q => n >= q[0]).pop(), full = o.paid >= RANGE_DAY, pay = got && !full ? got[1] : 0, first = n >= 30 && !o.clear, top = n > o.best; if (pay) { o.paid++; SAVE.mon += pay } if (top) o.best = n; if (first) { o.clear = 1; if (!SAVE.own[2].includes(15)) SAVE.own[2].push(15) } const gifts = arrowGifts(); save();
    const say = first ? ['三十本か。……見事じゃ。', 'この衣を　持って行け。'] : gifts.length ? [gifts.includes(8) ? '二十本か。やるのう。' : '十本か。筋が　よい。', '弾いた矢で　飾りを　作った。'] : got && full ? ['よい腕じゃ。じゃが　今日はもう', '払う文が　ないわい。'] : n >= 30 ? ['矢が　先に　尽きるわ。', '人形に　詫びて　やれ。'] : n >= 20 ? ['ほう。刃が　よう見えとる。', '赤い矢は　慌てず　退け。'] : n >= 10 ? ['筋は　悪くない。', '光るまで　待てるように　なれ。'] : ['矢は　音より　光で　読め。', 'ほれ　薬草じゃ。塗っておけ。'];
    go(Smithy({ say, n, pay, first, gifts, top, best: o.best }));
  }), s = duelScreen(d, 'kaji'), on = s.enter; s.enter = () => { on.call(s); SND.fury() }; s.leave = () => d.finish(); go(s);
}
/* 矢弾き at a glance, small, in the free strip of its menu: 一徹's doll shoots, the ronin turns the arrow aside. F: the ground, k: 1, or .55 when a third line of the menu leaves less room */
const rangeBits = new Map();
function rangeArt(g, F, k, t) {
  const bit = (key, ox, oy, w, h, f) => { key += k; let c = rangeBits.get(key); if (!c) { const b = new Pix(w, h, ox, oy); f(b, (fn, c, z, a) => b.part(fn, c, z || 0, a || .34)); rangeBits.set(key, c = b.canvas()) } return c }, m = (...p) => p.map(([x, y]) => [x * k, y * k]), big = k === 1;
  const back = bit('yard', 0, 0, VW, VH, b => { const top = F - 39 * k; for (let y = Math.round(top); y < F; y++) for (let x = 137; x < 316; x++) { const v = Math.min(1, (x - 137) / 16, (316 - x) / 12) * (.2 + .34 * (x - 104) / 212); if ((x - 104) % 18 && v > dith(x, y)) b.set(x, y, D_) } b.line(140, top + 5 * k, 312, top + 5 * k, K); for (let x = 104; x < 316; x++) b.set(x, F, L_); for (const [x, y, n] of [[122, 3, 5], [176, 2, 4], [214, 3, 7], [262, 2, 5], [304, 3, 4]]) b.line(x, F + 1, x + n, F + 1, D_) });
  g.drawImage(back, 0, 0);
  const RX = 151, DX = 288, u = t % 190, AIM = 58, HIT = 92, st = u < 14 ? 0 : u < 34 ? 1 : u < AIM ? 2 : u < 150 ? 3 : 0, met = u >= HIT - 2 && u < HIT + 26 ? 1 : 0;
  /* a straw bundle behind him, two arrows already stopped */
  g.drawImage(bit('straw', 14, 44, 28, 48, (b, P) => { P(t => t.poly(m([-7, -27], [7, -27], [8, 0], [-8, 0]), 9), L_, D_); for (const y of [-6, -14, -22]) b.line(-8 * k, y * k, 8 * k, y * k, y === -14 ? R_ : W_) }), 125 - 14, F - 44);
  const stuck = (x, l) => { for (let i = 0; i < l; i++) rect(g, i > l - 4 ? i % 2 ? R_ : W_ : W_, x + i * .5, F - 1 - i, 1, 1) }; stuck(190, 12 * k + 3); stuck(203, 10 * k + 2);
  g.drawImage(bit('man' + met, 34, 50, 68, 56, (b, P) => {
    P(t => t.poly(m([-4, -27], [-10, -26], [-17, -28], [-22, -24], [-16, -23], [-10, -22], [-3, -23]), 9), R_);
    P(t => { t.cap(-7 * k, -1.4, -4 * k, -1.4, 1.5 * k, 1.5 * k, 9); t.cap(7 * k, -1.4, 10 * k, -1.4, 1.5 * k, 1.5 * k, 9) }, W_);
    P(t => t.poly(m([-5, -17], [5, -17], [12, -3], [4, -3], [1, -9], [-2, -3], [-10, -3]), 9), D_); if (big) { b.line(-3, -14, -6, -4, K); b.line(4, -14, 8, -4, K) }
    P(t => t.poly(m([-5, -27], [4, -27], [6, -16], [-5, -16]), 9), W_, L_); b.line(-5 * k, -16 * k, 5 * k, -16 * k, R_);
    P(t => t.cap(1 * k, -31 * k, 2 * k, -30 * k, 4 * k, 4 * k, 9), W_, L_); b.line(2 * k, -31 * k, 5 * k, -31 * k, K); P(t => t.poly(m([1, -41], [11, -33], [-10, -33]), 9), W_, L_, .4);
    b.part(t => t.cap(-3 * k, -26 * k, 4 * k, -26 * k, 1.7 * k, 1.7 * k, 9), R_);
    const h = met ? [10, -25] : [10, -18], e = met ? [27, -39] : [22, -36]; P(t => t.cap(1 * k, -24 * k, h[0] * k, h[1] * k, 2.4 * k, 1.8 * k, 9), W_, L_); b.part(t => t.line(h[0] * k, h[1] * k, e[0] * k, e[1] * k, 9, big ? .8 : .5), W_); b.line((h[0] - 2) * k, (h[1] - 2) * k, (h[0] + 3) * k, (h[1] + 1) * k, R_) }), RX - 34, F - 50);
  g.drawImage(bit('doll' + st, 38, 50, 64, 56, (b, P) => {
    const pull = [2, 6, 11, 0][st], H = [-15, -22], S = [H[0] + 5 + pull, -22];
    P(t => t.poly(m([-11, -12], [12, -12], [13, -3], [-12, -3]), 9), D_, K, .1); b.line(-10 * k, -10 * k, 11 * k, -10 * k, R_); for (const x of [-7, 8]) { P(t => t.disc(x * k, -3 * k, 3.2 * k, 9), L_); b.set(x * k, -3 * k, K) }
    P(t => t.poly(m([-5, -27], [6, -27], [9, -13], [-7, -13]), 9), big ? CHECK(R_, W_) : R_);
    P(t => t.cap(1 * k, -33 * k, 1 * k, -32 * k, 5.2 * k, 5 * k, 9), W_); P(t => { t.poly(m([-4, -37], [0, -40], [5, -39], [7, -33], [5, -29], [3, -35]), 9); t.cap(3 * k, -40 * k, 4 * k, -43 * k, 1.5 * k, 1.2 * k, 9) }, D_); b.set(-3 * k, -32 * k, K); if (big) { b.set(-3, -33, K); b.set(0, -32, K); b.set(0, -33, K); b.set(-2, -29, R_) }
    P(t => t.cap(4 * k, -25 * k, S[0] * k, S[1] * k, 2 * k, 1.6 * k, 9), R_);
    const at = v => [(H[0] - 1 + v * v * (4 + pull * .4)) * k, (H[1] + v * 15) * k]; for (const [c, w] of [[K, 1.5], [L_, .5]]) for (let i = -8; i < 8; i++) b.line(...at(i / 8), ...at((i + 1) / 8), c, w); const nock = st === 3 ? [at(1)[0], S[1] * k] : m(S)[0]; for (const i of [-1, 1]) b.line(...at(i), ...nock, W_);
    P(t => t.cap(-1 * k, -24 * k, H[0] * k, H[1] * k, 2 * k, 1.5 * k, 9), R_); b.part(t => t.disc(H[0] * k, H[1] * k, 1.4 * k, 9), W_);
    if (st < 3) { const x0 = S[0] * k, y = Math.round(S[1] * k); b.line(x0 - 20 * k, y - 1, x0, y - 1, K); b.line(x0 - 20 * k, y + 1, x0, y + 1, K); b.line(x0 - 20 * k, y, x0, y, W_); b.set(x0, y, R_); b.set(x0 - 2, y, R_) } }), DX - 38, F - 50);
  /* the arrow: away from the bow, met by the blade, up and over, and down among the others */
  const Y = F - 22 * k, n = Math.round(18 * k), dart = (x, y, a, b) => { for (let i = -1; i <= n + 1; i++) rect(g, K, Math.round(x - a * i) - 1, Math.round(y - b * i) - 1, 3, 3); for (let i = 0; i <= n; i++) rect(g, i > n - 5 && i % 2 ? R_ : W_, Math.round(x - a * i), Math.round(y - b * i), 1, 1); rect(g, W_, Math.round(x - a) - (big ? 1 : 0), Math.round(y - b) - (big ? 1 : 0), big ? 3 : 2, big ? 3 : 2) };
  const X0 = DX - 34 * k, X1 = RX + 20 * k + 1; if (u >= AIM && u < HIT) { const v = (u - AIM) / (HIT - AIM), x = X0 + (X1 - X0) * v; dart(x, Y - 6 * k * v, -1, 0); for (const [d, l] of [[-3, 10], [3, 7]]) if (v > .15) rect(g, L_, x + n + 6, Y - 6 * k * v + d * k, l * k * 1.6, 1) }
  if (u >= HIT && u < HIT + 34) { const v = (u - HIT) / 34, x = X1 + (190 - X1) * v, y = Y - 6 * k - Math.sin(v * Math.PI) * 9 * k + 22 * k * v * v, a = -Math.PI + v * (Math.PI * 1.5 + 1.1); dart(x, Math.min(F - 2, y), Math.cos(a), Math.sin(a)) }
  if (u >= HIT && u < HIT + 9) { const r = (9 - (u - HIT)) * k, x = X1 + 1, y = Y - 6 * k; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .2, l = i % 2 ? r * .7 : r; for (let j = 2; j < l + 2; j++) rect(g, i % 2 ? R_ : W_, x + Math.cos(a) * j, y + Math.sin(a) * j, 1, 1) } }
}
/* what is left after 百人斬り: a still field under the sun, one sword standing in it for every foe that was cut down */
function swordField(g, n, down) {
  const c = swordField[n] || (swordField[n] = (() => { const b = new Pix(VW, VH), r = seeded(41), near = [212, 101, 226, 28, 240, 112, 254, 14, 268, 38, 282, 6, 296, 219, 310, 233, 20, 247, 261, 275, 289, 303];
    for (let x = 0; x < VW; x++) { const e = Math.abs(x - 160), h = 5 + 3 * Math.sin(x / 23 + 1) + 2 * Math.sin(x / 9); for (let y = Math.round(84 - Math.max(1, h)); y < 85; y++) b.set(x, y, D_) } 
    const sword = (x, y, h, c, lean, fine) => { x = Math.round(x); h = Math.round(h); const n = Math.round(h * .62), at = j => x + Math.round(lean * j / h);      // point down in the earth: blade, guard, wrapped hilt
      if (!fine) { for (let j = 0; j < h; j++) b.set(at(j), y - j, c === K ? K : j < n ? c : D_); for (const i of [-1, 1]) b.set(at(n) + i, y - n, c); return }
      for (let j = 0; j < h + 1; j++) for (const i of [-1, 2]) b.set(at(j) + i, y - j, K); for (let j = 0; j < h; j++) { b.set(at(j), y - j, j < n ? W_ : j % 3 ? L_ : D_); b.set(at(j) + 1, y - j, j < n ? L_ : j % 3 ? D_ : L_) } for (let i = -2; i < 4; i++) { b.set(at(n) + i, y - n, R_); b.set(at(n) + i, y - n - 1, K); b.set(at(n) + i, y - n + 1, i === 0 ? W_ : i === 1 ? L_ : K) } b.set(at(h), y - h, K); b.set(at(h) + 1, y - h, K) };
    const side = i => { const v = r() * 108; return i % 2 ? 6 + v : 206 + v }; let i; for (i = Math.min(n, 130) - 1; i >= 58; i--) sword(side(i), 80, 7 + r() * 2, K, r() * 2 - 1); for (i = Math.min(n, 58) - 1; i >= near.length; i--) sword(side(i), 83, 11 + r() * 3, L_, r() * 3 - 1.5);
    for (i = Math.min(n, near.length) - 1; i >= 0; i--) sword(near[i], 86, 23 + r() * 5, W_, r() * 5 - 2.5, 1);
    for (let x = 0; x < VW; x++) { b.set(x, 85, L_); for (let y = 86; y < 89; y++) b.set(x, y, K); if (r() < .3) b.line(x, 85, x + r() * 2, 83 - r() * 2, D_) } return b.canvas() })());
  g.drawImage(c, 0, 0);
  for (const G of [SAVE.eq, [0, ...SAVE.eq.slice(1)], PLAIN]) { const s = sprite('ronin', down ? 'kneel0' : 'win0', Math.floor(T / 9) % 4, 1, 0, 0, 0, G), q = boxOf(s); if ((q[1] - q[0] > 84 || q[2] < -66) && G !== PLAIN) continue; g.save(); g.beginPath(); g.rect(0, 0, VW, 87); g.clip(); g.drawImage(s.c, Math.max(4 - q[0], Math.min(118 - q[1], 72)) - s.ox, 86 - s.oy); g.restore(); break }
}
const TryOut = () => { const o = range(), s = menuScreen('矢弾き', [{ t: '始める　十文', go: () => tryOut(0) }, ...(o.clear ? [{ t: '記録に挑む　十文', go: () => tryOut(1) }] : []), { t: 'もどる', go: () => go(Smithy()) }], () => go(Smithy()), g => {
  rangeArt(g, 129, o.clear ? .55 : 1, T); coins(g, 128, 14); text(g, SAVE.mon + '文', 138, 6, W_); RANGE.forEach(([n, p], i) => { const y = 36 + i * 22, on = o.best >= n; rect(g, on ? R_ : D_, 12, y, 60, 19); text(g, kan(n) + '本', 42, y + 1, W_, { a: .5 }); text(g, p + '文', 134, y + 1, on ? W_ : L_, { a: 1 }) });
  text(g, '最高　' + o.best + '本', 12, 108, W_); text(g, o.paid < RANGE_DAY ? '今日　文が出るのは　あと' + kan(RANGE_DAY - o.paid) + '回' : '今日の文は　もう　出ない', 12, 132, o.paid < RANGE_DAY ? L_ : R_); text(g, o.clear ? '記録に挑むと　矢は　止まらない。' : (o.best < 10 ? '十本　防ぐと　折れ矢の　飾り。' : o.best < 20 ? '二十本　防ぐと　矢羽根の　飾り。' : '三十本　防ぐと　一徹が　衣をくれる。'), 12, 154, L_) }, { x: 164, y: 38, w: 150, dy: 24 }); s.enter = () => SND.music('kaji'); return s };
function Forging() {
  const own = forge(), at = [0, SAVE.eq[7] >> 2 & 3, SAVE.eq[7] >> 4 & 3], code = () => at[1] << 2 | at[2] << 4, full = () => { const q = SAVE.eq; return code() | HUE(isSword(q) ? q : [0]) }; let said = isSword(SAVE.eq) ? ['切れ味は　変わらぬ。', '見た目だけを　打ち直す。'] : ['槍や扇には　つけられぬ。', '刀と　二刀流で　映える。'];
  const price = () => { const c = at.reduce((a, v, i) => a + (own[i].includes(v) ? 0 : FORGE[i][2][v]), 0), same = code() === SAVE.eq[7]; return [c, same ? '今の　姿' : c ? c + '文で　打つ' : '付け替える'] };
  return fitting('鍛冶屋', () => go(Craft()), [1, 2].map(i => [FORGE[i][0].padEnd(2, '　'), () => FORGE[i][1], () => at[i], v => { at[i] = v; said = null }]), () => { const q = [...SAVE.eq]; if (!isSword(q)) q[0] = 0; q[7] = code(); return q }, price, c => {
    if (code() === SAVE.eq[7]) { SND.play('no'); return } if (SAVE.mon < c) { SND.play('no'); said = ['あと　' + (c - SAVE.mon) + '文　足りん。', '斬って　かせいで　こい。']; return }
    SAVE.mon -= c; at.forEach((v, i) => { if (!own[i].includes(v)) own[i].push(v) }); SAVE.eq[7] = code(); save(); SND.play('clash'); if (c) SND.play('coin'); said = pickOne(ANVIL.done, T); }, c => said || [full() ? '銘　' + nameOf(full()) : '銘は　ない。', c && SAVE.mon < c ? 'あと　' + (c - SAVE.mon) + '文' : c ? '買った物は　戻せる。' : '']);
}
/* ---------- 仕立屋 ---------- */
const THREAD = {
  hello: [['ようこそ。絹と　申します。', '糸なら　いくらでも　出ますの。'], ['いらっしゃいませ。', 'その服　もっと　化けますわ。'], ['寸法は　もう　測りました。', '巣に　かかった時に。'], ['針が　八本　あれば', '服も　八倍　早いのです。']],
  talk: [['六兵衛さんの　前掛けは', 'お母さまの　手縫い　ですって。'], ['隣町の　蜘蛛とは　親類です。', 'あの子は　編み物が　下手で。'], ['赤い首巻　よい品ですね。', '……結び目が　ほどけない。'], ['着ぐるみは　夏が　地獄です。', '冬に　お召しなさいな。'], ['お文ちゃんの　着物も', 'わたくしが　直して　おります。'], ['雪で　織った　衣は　溶けました。', '生地代が　もらえません。'], ['百鬼を　斬れば　斬るほど', '縫える服が　増えますの。'], ['市松は　強そうに　見えます。', '見えるだけ　ですけれど。']],
};
/* ---------- 服を作り変える ----------
   SAVE.sewn = { own: [what has been paid for once: d colour, a robe cut, b hakama cut, m crest, each with its number], on: { 'c5' (robe 5) or 'h3' (hakama 3): [colour, cut, crest] } } */
const SEWS = k => [['d', DYES], ['ab'[k], CUTS[k]], ['m', CRESTS]];
/* 月の衣 and its like used to be cuts put on any robe. Whoever paid for one gets it as a robe; the robe it was put on goes back to its own shape, and what was being worn stays on */
{ const o = SAVE.sewn, on = o && o.on, cutOf = q => typeof q === 'string' && q[0] === 'a' && +q.slice(1) >= PLAINCUTS && CUTS[0][+q.slice(1)] ? +q.slice(1) : 0;
  if (o && Array.isArray(o.own) && o.own.some(cutOf)) {
    for (const c of new Set(o.own.map(cutOf))) if (c && !SAVE.own[2].includes(SEWN0 + c - PLAINCUTS)) SAVE.own[2].push(SEWN0 + c - PLAINCUTS);
    if (on && typeof on === 'object') { const worn = SAVE.eq[2]; for (const id of Object.keys(on).filter(k => k[0] === 'c').sort((a, b) => (a === 'c' + worn) - (b === 'c' + worn))) { const v = on[id], n = +id.slice(1); if (!Array.isArray(v) || !(v[1] >= PLAINCUTS) || !CUTS[0][v[1]] || !o.own.includes('a' + v[1])) continue;
      const c = v[1], to = SEWN0 + c - PLAINCUTS, was = DYED.indexOf(BASECLOTH[0][n] || DYE[SAVE.eq[8] >> 3 & 3]); let d = v[0] || ([7, 9, 10, 14, 15].includes(c) ? Math.max(0, was) : 0); if (DYED[d] === BASECLOTH[0][to]) d = 0; if (d && !o.own.includes('d' + d)) o.own.push('d' + d);
      on['c' + to] = [d, 0, v[2] | 0]; if (v[0] || v[2]) on[id] = [v[0] | 0, 0, v[2] | 0]; else delete on[id]; if (n === worn) SAVE.eq[2] = to } }
    o.own = o.own.filter(q => !cutOf(q)); } }
{ const o = SAVE.sewn && typeof SAVE.sewn === 'object' ? SAVE.sewn : {}, own = [...new Set(Array.isArray(o.own) ? o.own : [])].filter(q => typeof q === 'string' && [...SEWS(0), SEWS(1)[1]].some(([c, L]) => c === q[0] && +q.slice(1) > 0 && L[+q.slice(1)])), on = {};
  [0, 1].forEach(k => SAVE.own[2 + k].forEach(n => { const v = o.on && o.on['ch'[k] + n]; if (Array.isArray(v)) { const w = SEWS(k).map(([c], j) => own.includes(c + v[j]) ? v[j] | 0 : 0); if (w.some(x => x)) on['ch'[k] + n] = w } })); SAVE.sewn = { own, on } }
let fittingOn = null;      // [robe or hakama, its number, what is being tried on]; 1 while clothes are shown as they were first sewn
const trying = (s, f) => { const draw = s.draw; s.draw = g => { fittingOn = f(); try { draw(g) } finally { fittingOn = null } }; return s };
const sewOf = (k, n) => fittingOn && fittingOn[0] === k && fittingOn[1] === n ? fittingOn[2] : SAVE.sewn.on['ch'[k] + n] || [0, 0, 0];
SEW = G => { if (!G || G[6]) return UNSEWN; if (G.other) return G.sew || UNSEWN; const cut = (GEAR[2].items[G[2]] || {}).cut | 0; if (fittingOn === 1) return [0, cut, 0, 0, 0, 0, grown(cut), parade()]; const [d, c, m] = sewOf(0, G[2]); return [d, cut || c, m, ...sewOf(1, G[3]), grown(cut || c), G[3] === 22 ? parade() : 0] };
/* two cuts grow with the road: 名入りの衣 gains half a line for every five cut down, 月の衣 a step for every volume */
const parade = () => Math.floor((SAVE.cleared ? 100 : Math.max(0, SAVE.n - 1)) / 10);      // 百目の袴: one more eye opens with every volume
const grown = c => { const done = SAVE.cleared ? 100 : Math.max(0, SAVE.n - 1); return c === 12 ? Math.ceil(done / 5) : c === 13 ? Math.floor(done / 10) : 0 };
/* what the other side of 通信対戦 says it wears: only numbers that exist */
const okSew = v => [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const n = Array.isArray(v) && Number.isInteger(v[i]) ? v[i] : 0; if (i > 5) return Math.max(0, Math.min(20, n)); return SEWS(i > 2 ? 1 : 0)[i % 3][1][n] ? n : 0 });
function Remake() {
  const all = [0, 1].flatMap(k => [...SAVE.own[2 + k]].sort((a, b) => a - b).map(n => [k, n])); let at = Math.max(0, all.findIndex(q => !q[0] && q[1] === SAVE.eq[2])), P, said = null, last = 0, t0 = 0;
  const kind = () => all[at][0], num = () => all[at][1], now = () => SAVE.sewn.on['ch'[kind()] + num()] || [0, 0, 0], load = () => { P = [...now()] }, eq = () => { const q = [...SAVE.eq]; q[6] = 0; q[2 + kind()] = num(); return q };
  const fixed = () => GEAR[2 + kind()].items[num()].fee, forms = () => fixed() ? [['—', 0, 'この服だけの　形です。']] : kind() ? CUTS[1] : CUTS[0].slice(0, PLAINCUTS);      // a robe of its own shape keeps it
  const dyes = () => DYES.map((q, i) => i).filter(i => !i || DYED[i] !== groundOf(kind(), eq())), code = j => SEWS(kind())[j][0] + P[j], due = () => [0, 1, 2].reduce((a, j) => a + (P[j] && !SAVE.sewn.own.includes(code(j)) ? SEWS(kind())[j][1][P[j]][1] : 0), 0), same = () => P.every((v, j) => v === now()[j]);
  load(); const set = j => v => { P[j] = j ? v : dyes()[v]; last = j; said = null };
  const s = fitting('仕立屋', () => go(Tailor()), [['服　', () => all.map(([k, n]) => GEAR[2 + k].items[n].name), () => at, v => { at = v; load(); said = null; last = 0 }], ['色　', () => dyes().map(i => DYES[i][0]), () => dyes().indexOf(P[0]), set(0)], ['形　', () => forms().map(q => q[0]), () => P[1], set(1)], ['紋　', () => CRESTS.map(q => q[0]), () => P[2], set(2)]], eq,
    () => { const c = due(); return same() ? [0, P.some(v => v) ? '元の姿に　もどす' : '元のまま'] : [c, c ? c + '文で　作り変える' : P.some(v => v) ? '作り変える' : '元に　もどす'] }, c => {
      if (same()) { if (!P.some(v => v) || performance.now() - t0 < 700) return SND.play('no'); P = [0, 0, 0]; delete SAVE.sewn.on['ch'[kind()] + num()]; save(); SND.play('ok'); said = ['元の　姿に　しました。', 'また変えても　ただです。']; return }      // one press undoes everything; a hasty second tap after paying does not
      t0 = performance.now(); if (SAVE.mon < c) { SND.play('no'); said = ['あと　' + (c - SAVE.mon) + '文　ですわ。', 'お待ち　しております。']; return }
      SAVE.mon -= c; P.forEach((v, j) => { if (v && !SAVE.sewn.own.includes(code(j))) SAVE.sewn.own.push(code(j)) }); const id = 'ch'[kind()] + num(); if (P.some(v => v)) SAVE.sewn.on[id] = [...P]; else delete SAVE.sewn.on[id]; save(); SND.play(c ? 'coin' : 'ok'); said = c ? ['仕立て　上がりました。', 'ほかの服にも　使えます。'] : P.some(v => v) ? ['縫い直しましたわ。', ''] : ['元の　姿に　しました。', ''] },
    c => said || [last === 1 ? forms()[P[1]][2] : last === 2 && P[2] ? kind() ? 'ひざに　紋が　入ります。' : '衣に　紋が　入ります。' : P[0] ? '地の色を　染め替えます。' : 'お手持ちの　服ですね。', SAVE.mon < c ? 'あと　' + (c - SAVE.mon) + '文' : '強さは　同じですわ。']);
  return trying(s, () => [kind(), num(), P]);
}
/* ---------- 所作を習う ----------
   How the ronin ends a won round: [name, price (0 = from the start), the foe whose defeat teaches it, two lines] */
const WAYS = [['納刀', 0, '', ['刀を納めるだけ。', '一番、難しい所作です。']], ['笠を直す', 80, '', ['笠のつばに手をそえ、', '顔を見せません。']], ['背を向けて去る', 120, '', ['振り返らないこと。', '背中で語ります。']], ['ひと舞い', 0, 'maihime', ['舞姫の足さばきで、', '花が散るまで舞います。']], ['四股', 0, 'rikishi', ['力士のように、', '足で地面を鳴らします。']],
  ['血振り', 60, '', ['刀に付いた血を、', 'ひと振りで払います。']], ['刀を担ぐ', 100, '', ['肩に刀をのせて、', 'とんとんと鳴らします。']], ['紙でぬぐう', 160, '', ['刀を紙でふいて、', 'その紙を投げます。']], ['見得を切る', 240, '', ['役者のように構え、', '相手をにらみます。']], ['煙に消える', 0, 'shinobi', ['煙の玉を使って、', '姿を消します。']],
  ['刀を回す', 80, '', ['手の中で、刀を', 'くるくると回します。']], ['刀を掲げる', 100, '', ['刀を空へ上げます。', '刃先が光ります。']], ['刀を突き立てる', 120, '', ['刀を地面に立てて、', '両手をのせます。']], ['握り飯を食う', 160, '', ['その場に座って、', '三口で食べます。']], ['狐火をともす', 0, 'kitsune', ['五つの狐火が、', '体のまわりを回ります。']],
  ['刀を放る', 300, '', ['空へ放った刀が、', '回って鞘に落ちます。']], ['笠を投げる', 200, '', ['笠を高く投げます。', '笠がなければ銭です。']], ['手を合わせる', 80, '', ['倒した相手に、', '静かに祈ります。']], ['首巻を巻き直す', 120, '', ['首巻をほどいて、', '風になびかせます。']], ['竹筒の水を飲む', 140, '', ['ひと口飲んで、残りで', '刀を洗います。']], ['大の字に寝る', 200, '', ['ばたりと倒れます。', '負けてはいません。']],
  ['唐傘をさす', 0, 'karakasa', ['傘を開くと、', '雨が降り始めます。']], ['首を伸ばす', 0, 'rokuro', ['首が長く伸びて、', '辺りを見回します。']], ['影が遅れる', 0, 'kage', ['影が立ち上がり、', '遅れて刀を納めます。']], ['骨の手に乗る', 0, 'hakuzo', ['大きな骨の手が、', '体を持ち上げます。']],
  ['影が化ける', 220, '', ['影が狼に化けます。', '振り向くと、元通り。']]];
/* the list at the teahouse, five to a page. What belongs to a foe (q[2]) is for that foe alone for now: add q => q[2] here and drop the test in manners() to teach it again */
const WAYPAGES = [q => !q[2]].flatMap(f => { const l = WAYS.map((q, i) => i).filter(i => f(WAYS[i])); return Array.from({ length: Math.ceil(l.length / 5) }, (_, k) => l.slice(k * 5, k * 5 + 5)) });
function manners() {
  const o = SAVE.way && typeof SAVE.way === 'object' ? SAVE.way : {}, has = Array.isArray(o.own) ? o.own : [], own = WAYS.map((q, i) => i).filter(i => !i || !WAYS[i][2] && has.includes(i) || i === 25 && SAVE.own[2].includes(WOLFROBE)); return SAVE.way = { own, on: own.includes(o.on) ? o.on : 0 };
}
const gained = it => it + 'を　六文屋が仕入れた';
const Lessons = () => {
  let u = 0, was = -1, said = null, sure = -1; const quit = () => go(Teahouse()), has = i => manners().own.includes(i);
  const pick = i => { const q = WAYS[i], old = has(i), w = manners(); if (old) { said = w.on === i ? ['いつもの　所作ですね。', ''] : ['身に　つきました。', '次の　勝ちで　どうぞ。']; w.on = i; save(); return }
    if (q[2]) { SND.play('no'); return } if (SAVE.mon < q[1]) { SND.play('no'); said = ['あと　' + (q[1] - SAVE.mon) + '文　です。', 'お待ち　しております。']; return }
    if (sure !== i) { sure = i; said = [q[1] + '文　いただきます。', 'もう一度　押すと習う。']; return } SAVE.mon -= q[1]; w.own.push(i); w.on = i; save(); SND.play('coin'); said = ['お上手　です。', '次の　勝ちで　どうぞ。'] };
  /* five to a page, the last row turns it */
  let page = WAYPAGES.findIndex(p => p.includes(manners().on)), last = manners().on; const list = () => [...WAYPAGES[page].map(i => ({ t: WAYS[i][0], go: () => pick(i) })), { t: () => 'ほかの所作　' + (page + 1) + '／' + WAYPAGES.length, one: 1, go: () => { page = (page + 1) % WAYPAGES.length; m.items = list(); last = WAYPAGES[page][0]; m.sel = m.items.length - 1 } }];
  const m = new Menu([], { x: 126, y: 31, dy: 18, w: 190, back: quit }); m.items = list(); m.sel = WAYPAGES[page].indexOf(last); const at = () => m.sel < WAYPAGES[page].length ? last = WAYPAGES[page][m.sel] : last;
  if (MYGEAR[6] && SUITWAY[MYGEAR[6]]) { was = at(); said = ['着ぐるみを着ると、', '専用の所作になります。'] }
  return { menu: m, enter() { SND.music('chaya') }, tick() { const i = at(); if (i !== was) { was = i; u = 0; said = null; sure = -1 } else u++; for (const [a, s] of MANNER_SE[i] || []) if (u % 150 === 20 + a && (s !== 'noto' || hasSaya('ronin', MYGEAR))) SND.play(s) }, draw(g) {
    const i = at(), v = u % 150 - 20, [pn, back, far, up = 0] = v < 0 ? ['act1', 0, 0] : MANNER[i](v), all = MYGEAR, eq = MYGEAR = all.map((n, k) => k === 6 ? 0 : n), x = (i === 25 ? 66 : 48) + (v < 0 ? -10 : 0) - Math.min(far, 200); ONESHADE = i === 25; const p = pn && sprite('ronin', pn, Math.floor(T / 9) % 4, back ? -1 : 1, 0, 0, 0, eq); ONESHADE = false;
    rect(g, K, 0, 0, VW, VH); g.save(); g.beginPath(); g.rect(0, 28, 118, 152); g.clip(); discB(g, D_, 60, 96, 42); rect(g, D_, 0, 151, 118, 1); const y = 150 + (i === 4 && v >= 38 && v < 42 ? 1 : 0); if (v >= 0) aura(g, i, Math.round(x), 150, v, 1); if (p) g.drawImage(p.c, Math.round(x) - p.ox, y - up - p.oy); if (v >= 0) flourish(g, i, Math.round(x), 150, v, 1, p && p.tip); if (i === 4 && v >= 38 && v < 56) for (let k = 0; k < 8; k++) rect(g, k % 2 ? L_ : W_, x + 16 + (k - 3) * (v - 36) * .5, 149 - Math.abs(Math.sin((v - 38) / 18 * 3.14)) * (3 + k % 3 * 3), 2, 2); g.restore(); MYGEAR = all; rect(g, W_, 118, 28, 1, 152);
    text(g, WAYS[WAYPAGES[page][0]][2] ? '敵の所作' : '所作', 12, 6, W_); coins(g, 128, 14); text(g, SAVE.mon + '文', 138, 6, W_); rect(g, R_, 0, 26, VW, 2); backMark(g, quit); m.draw(g);
    WAYPAGES[page].forEach((k, j) => { const q = WAYS[k], s = manners().on === k ? '今' : has(k) ? '' : q[2] ? '？' : q[1] + '文'; if (s) text(g, s, 298, 31 + j * 18, j === m.sel ? W_ : L_, { a: 1 }) });
    rect(g, D_, 124, 140, 190, 1); const q = WAYS[i], l = said || (!has(i) && q[2] ? [FOES.find(f => f.id === q[2]).name + 'を　倒すと', '習えます。'] : q[3]); l.forEach((s, k) => text(g, s, 126, 144 + k * 17, k ? L_ : W_));
  } };
};
const Tailor = () => counter('仕立屋', 4, SEWROOM, n => pickOne(THREAD.hello, n), s => [{ t: '新しい服を　仕立てる', go: () => go(Sewing()) }, { t: '色や形を　変える', go: () => go(Remake()) }, { t: '見本帳を　見る', go: () => go(Swatch()) }, { t: 'お絹と　話す', go: () => s.speak(pickOne(THREAD.talk, s.n())) }, { t: '町へ　もどる', go: () => go(Town(4)) }], { y: 33, dy: 18 });
/* 仕立てる makes a garment that did not exist: a robe or hakama of one's own pattern, or one of the robes and hakama no other shop has. Changing what one owns is Remake */
function Sewing() {
  const parts = i => { const n = SAVE.eq[8 + i], own = SAVE.own[2 + i].includes([14, 9][i]); return own ? [n & 7, n >> 3 & 3, n >> 5 & 3] : [1, 1, i ? 0 : 2] }, P = [parts(0), parts(1)], ONES = Array.from({ length: 9 }, (_, i) => [[2, SEWN0 + (i === 2 ? 9 : i)], [3, LEGS0 + i]]).flat();      // each robe, then the hakama made to go with it
  let k = 0, said = ['柄と色を　選んでね。', '強さは　同じですわ。'];
  const one = () => k > 1 ? GEAR[ONES[k - 2][0]].items[ONES[k - 2][1]] : 0, slot = () => k > 1 ? ONES[k - 2][0] : 2 + k, code = i => { const [w, a, b] = P[i]; return w | a << 3 | (w ? b : 0) << 5 }, spot = () => k > 1 ? ONES[k - 2][1] : [14, 9][k], own = () => SAVE.own[slot()].includes(spot()), same = () => own() && (!!one() || SAVE.eq[8 + k] === code(k)), worn = () => SAVE.eq[slot()] === spot() && !SAVE.eq[6];
  const set = j => v => { const q = P[k], old = q[j]; q[j] = v; said = null; if (j && q[0] && q[1] === q[2]) { const d = (v - old + 4) % 4 === 1 ? 1 : 3; q[j] = (v + d) % 4 } if (!j && q[1] === q[2]) q[2] = (q[2] + 1) % 4 }, Q = () => P[k] || P[0];
  const s = fitting('仕立屋', () => go(Tailor()), [['品　　', () => ['柄の衣', '柄の袴', ...ONES.map(([s, n]) => GEAR[s].items[n].name)], () => k, v => { k = v; said = null; rows() }], ['柄　　', () => CLOTH[0], () => Q()[0], set(0)], ['地の色', () => CLOTH[1], () => Q()[1], set(1)], ['柄の色', () => Q()[0] ? CLOTH[1] : ['—'], () => Q()[0] ? Q()[2] : 0, set(2)]], () => { const q = [...SAVE.eq]; q[6] = 0; q[slot()] = spot(); if (!one()) q[8 + k] = code(k); return q },
    () => { const c = one() ? one().fee : SEWING; return same() ? [0, worn() ? '着ている' : '身につける'] : [c, c + '文で　仕立てる'] }, c => {
      if (!c && worn()) { SND.play('no'); return } if (SAVE.mon < c) { SND.play('no'); said = ['あと　' + (c - SAVE.mon) + '文　ですわ。', 'お待ち　しております。']; return }
      SAVE.mon -= c; if (!own()) SAVE.own[slot()].push(spot()); if (!one()) { SAVE.eq[8 + k] = code(k); if (c) delete SAVE.sewn.on['ch'[k] + spot()] } putOn(slot(), spot()); SND.play(c ? 'coin' : 'ok'); said = c ? ['仕立て　上がりました。', '装備でも　着られます。'] : ['よく　お似合いです。', ''] },
    c => said || (one() ? [one().say[0], SAVE.mon < c ? 'あと　' + (c - SAVE.mon) + '文' : one().say[1]] : c ? [own() ? '前の一着は　ほどきます。' : '世に　一着だけです。', SAVE.mon < c ? 'あと　' + (c - SAVE.mon) + '文' : ''] : ['今の　一着です。', '']));
  const all = s.menu.items, rows = () => { s.menu.items = one() ? [all[0], all[4]] : all };      // the nine have nothing to choose
  return trying(s, () => one() || same() ? null : [k, spot(), [0, 0, 0]]);
}
/* 見本帳: every piece of clothing there is. Only for looking: clothes are sold at 六文屋 and nowhere else. What is not yet to be had is a shadow, with the way to get it */
const forSale = (i, n) => goods().some(q => q[0] === i && q[1] === n), shadow = (i, n) => !SAVE.own[i].includes(n) && !forSale(i, n);
function wayTo(i, n) {
  const it = GEAR[i].items[n], KN = k => k > 20 ? '二十' + (k % 10 ? KNUM[k % 10] : '') : KNUM[k];
  if (it.foe !== undefined) return SAVE.met.includes(it.foe) ? [FOES[it.foe].name + 'を　斬れば', '六文屋に　入荷します。'] : ['まだ　見ぬ　相手を', '斬れば　入荷します。'];
  if (it.made) return ['この店で　仕立てると', '着られます。']; if (it.shot) return ['鍛冶屋の　矢弾きで', '矢を　三十本　防ぐ。'];
  if (it.days) return ['今日の三番を　すべて', KN(it.days) + '日　勝てば　届く。']; if (it.tale) return ['六兵衛さんの　話を', '聞くこと　' + KN(it.tale) + '回。']; if (it.run) return ['賭場で　続けて', KN(it.run) + '回　勝てば　もらえる。'];
  const who = Object.keys(LOOK).find(k => LOOK[k][0] === n); return [(who ? FOES.find(f => f.id === who).name : '六文屋の者') + 'に　交渉で', KN(it.wins) + '回　勝てば　もらえる。'];
}
function Swatch() {
  stock();
  return trying(closet({ title: '見本帳', from: 1, fresh: 1, count: () => '', list: i => Object.keys(GEAR[i].items).map(Number).filter(n => !GEAR[i].items[n].past || SAVE.own[i].includes(n)), shade: shadow, mark: (i, n) => SAVE.own[i].includes(n) ? W_ : forSale(i, n) ? L_ : D_,
    name: (i, n) => shadow(i, n) && GEAR[i].items[n].foe !== undefined && !SAVE.met.includes(GEAR[i].items[n].foe) ? '？？？' : GEAR[i].items[n].name, lines: (i, n) => shadow(i, n) ? wayTo(i, n) : SAVE.own[i].includes(n) ? GEAR[i].items[n].say : [GEAR[i].items[n].say[0], SAVE.shop.list.some(q => q[0] === i && q[1] === n) ? '今　六文屋に　あります。' : '六文屋に　並ぶのを待つ。'], back: () => go(Tailor()),
    button(i, n) { return [shadow(i, n) ? 'まだ　手に入らない' : !SAVE.own[i].includes(n) ? '六文屋の品　' + GEAR[i].items[n].cost + '文' : SAVE.eq[i] === n && !(isCloth(i) && SAVE.eq[6]) ? '装備中' : '持っている', 0] }, ok() { SND.play('no') } }), () => 1);
}
/* ---------- 茶屋 ----------
   Every dumpling does a small kindness that the game never explains: coin = the next three wins pay half as much again; shop = the next purchase at 六文屋 is two tenths cheaper;
   luck = one lost throw at the 賭場 is thrown over again; any = one of the three. One plate, then a fight has to come before the next. Nothing here touches a duel */
const DANGO = [['みたらし団子', 20, 'coin', 'tare'], ['草団子', 30, 'shop', 'kusa'], ['三色団子', 40, 'luck', 'mikado'], ['きなこ団子', 25, 'any', 'kinako']];
const STEAM = {
  hello: [['いらっしゃいませ。福と申します。', '「はよ　座れ。団子が　泣くわ。」'], ['お疲れで　ございましょう。', '「血の　においが　するで。」'], ['今日も　よい月で　ございます。', '「月より　団子や。」'], ['どうぞ　ごゆっくり。', '「うしろの　口が　本物や。」']],
  eat: [['お茶も　どうぞ。', '「かまんで　のみこめ！」'], ['お口に　合いますか。', '「合わんなら　うちが　食う。」'], ['ゆっくり　召し上がれ。', '「ひと口　おくれ。」']],
  end: [['足取りが　軽う　なりましたね。', '「ええこと　あるかもな。」'], ['お顔の色が　よくなりました。', '「福は　食うた者に　来る。」'], ['またの　お越しを。', '「残り福は　うちの　もんや。」']],
  full: ['もう　お腹が　いっぱいでしょう。', '「ひと勝負して　へらして来い。」'], poor: ['お代が　足りないようで……。', '「ただ食いは　うちが　食うぞ。」'],
};
function tea() { const o = SAVE.tea && typeof SAVE.tea === 'object' ? SAVE.tea : {}, n = (v, m) => Math.max(0, Math.min(m, v | 0)); return SAVE.tea = { full: n(o.full, 1), coin: n(o.coin, 3), shop: n(o.shop, 1), luck: n(o.luck, 1) } }
/* what a win pays today */
const sweet = pay => { const t = tea(); if (!t.coin) return pay; t.coin--; return Math.ceil(pay * 1.5) };
const Teahouse = (res = null) => {
  const eat = (s, d) => {
    const t = tea(); if (t.full) { SND.play('no'); return s.speak(STEAM.full) } if (SAVE.mon < d[1]) { SND.play('no'); return s.speak(STEAM.poor) }
    const k = d[2] === 'any' ? ['coin', 'shop', 'luck'][Math.floor(Math.random() * 3)] : d[2]; SAVE.mon -= d[1]; t[k] = k === 'coin' ? 3 : 1; t.full = 1; save(); SND.play('coin'); s.speak(pickOne(STEAM.eat, s.n())); let u = 0;
    const end = () => { s.show(null); s.speak(pickOne(STEAM.end, s.n())) };
    s.show({ key(q) { if (u > 16) end() }, tick() { u++; if (bites(d[3], u) !== bites(d[3], u - 1)) SND.play('move'); if (u > 190) end() }, draw(g) { snack(g, d[3], u); hit(119, 27, VW - 119, VH - 27, () => this.key('ok')) } });
  };
  let menu = 0, job = null; const lands = () => errand().got, sweets = d => ['s' + d][0];
  /* the sweets of the lands: one plate at a time, the picture as large as when it is eaten */
  const tray = s => { let k = 0; const L = lands(), turn = d => { k = (k + d + L.length) % L.length; SND.play('move'); s.speak(SWEET[L[k]][2]) }, bar = { back: 1, tick() { }, key(q) { if (q === 'left' || q === 'up') turn(-1); else if (q === 'right' || q === 'down') turn(1); else if (q === 'back' || q === 'pause') { SND.play('no'); s.show(null) } else if (q === 'ok') { const v = L[k]; s.show(null); eat(s, [SWEET[v][0], SWEET[v][1], 'any', sweets(v)]) } },
    draw(g) { const v = L[k]; g.drawImage(platter(sweets(v), 0), 119, 28); rect(g, K, 119, 28, 201, 24); text(g, '◀', 124, 32, L.length > 1 ? R_ : D_); text(g, SWEET[v][0], 142, 32, W_); text(g, SWEET[v][1] + '文', 292, 32, SAVE.mon >= SWEET[v][1] ? W_ : D_, { a: 1 }); text(g, '▶', 316, 32, L.length > 1 ? R_ : D_, { a: 1 }); hit(119, 52, 201, 74, () => bar.key('ok')); hit(119, 28, 90, 26, () => turn(-1)); hit(210, 28, 110, 26, () => turn(1)) } }; s.show(bar); s.speak(SWEET[L[0]][2]) };
  const plates = s => { menu = 1; s.list([...DANGO.map(d => ({ t: d[0], go: () => eat(s, d) })), ...(lands().length ? [{ t: '土地の　菓子', go: () => tray(s) }] : [])], 0, () => main(s)) };
  /* お福's errand: someone met in that land has run off with the recipe */
  const ask = s => { job = errand(true); if (job.v < 0) return s.speak(lands().length > 9 ? ['巻物は　すべて　揃いました。', '「うちの　腹は　まだや！」'] : pickOne(ERRAND.none, s.n())); menu = 2; s.speak([VOLUMES[job.v][0] + 'の　菓子の巻物を', FOES[job.type].name + 'に　盗られました。']); s.list([{ t: '引き受ける', go: () => { SND.play('taiko'); go(errandDuel(job)) } }, { t: 'やめておく', go: () => { main(s); s.speak(ERRAND.wait) } }], 0, () => { main(s); s.speak(ERRAND.wait) }) };
  const main = s => { menu = 0; s.list([{ t: '団子を　食べる', go: () => plates(s) }, { t: '町の人の　話', go: () => go(Folk()) }, { t: 'お福の　依頼', go: () => ask(s) }, { t: '所作を　習う', go: () => go(Lessons()) }, { t: '町へ　もどる', go: () => go(Town(3)) }], 0, () => go(Town(3))) };
  return counter('茶屋', 3, TEAROOM, n => pickOne(STEAM.hello, n), () => [], { y: 33, dy: 18, start(s) { main(s); if (!res) return; const { v, won, more } = res; res = null; if (!won) return s.speak(pickOne(ERRAND.lost, s.n())); s.speak(pickOne(ERRAND.won, s.n())); let u = 0; const end = () => { s.show(null); if (more) s.speak([more, '「おまけつき　やな。」']) }; s.show({ key() { if (u > 16) end() }, tick() { if (++u === 20) SND.play('win') }, draw(g) { rect(g, K, 119, 28, 201, 98); const w = Math.min(1, u / 18); g.save(); g.beginPath(); g.rect(219 - 101 * w, 28, 202 * w, 98); g.clip(); g.drawImage(scroll(v), 119, 28); g.restore(); if (u > 18) { rect(g, R_, 119, 108, 201, 18); text(g, SWEET[v][0] + 'が　増えた', 219, 108, W_, { a: .5 }) } hit(119, 27, 201, VH - 27, () => end()) } }) },
    back: (say, c) => c / 2 > say[0].length, extra: (g, m) => { m.w = menu === 2 ? 96 : menu ? 196 : 184; if (menu === 2) { const s = posed(FOES[job.type].id, true); g.save(); g.beginPath(); g.rect(222, 28, 98, 98); g.clip(); discB(g, D_, 270, 78, 36); g.drawImage(s.c, 211 + s.at - s.ox, 124 - s.oy); g.restore(); text(g, FOES[job.type].name, 126, 84, R_); text(g, SWEET[job.v][0], 126, 104, L_); return }
      if (!menu) { const at = m.sel === 1; if (SAVE.folk < 2 * turnOf() && turnOf() < 10) { rect(g, at ? W_ : R_, 250, 51, 20, 17); text(g, '新', 252, 51, at ? R_ : W_) } return } DANGO.forEach((d, i) => { g.drawImage(morsel(d[3]), 227, 31 + i * 18); text(g, d[1] + '文', TOUCH && m.sel === i ? 301 : 314, 33 + i * 18, m.sel === i ? W_ : SAVE.mon >= d[1] ? L_ : D_, { a: 1 }) }) } });
};
/* ---------- お福の依頼 ----------
   One errand for each land the road has reached: a foe already met there, drawn by lot, has the scroll. Cut them down and the sweet of that land joins the menu for good.
   SAVE.ask = { got: [lands won], v, type: the errand now open (kept until it is done) } */
const SWEET = [['芋ようかん', 25, ['荒野で　掘った　芋です。', '「皮まで　うまいで。」']], ['水まんじゅう', 25, ['川の水で　冷やしました。', '「つるんと　いけ。」']], ['兜もなか', 30, ['古戦場の　名物です。', '「頭から　かじれ。」']], ['笹もち', 25, ['竹の闇で　採れた　笹です。', '「笹は　食うなよ。」']], ['きつね煎餅', 20, ['鳥居道の　焼きたてです。', '「耳が　一番　うまい。」']], ['月の落雁', 35, ['血の月の　夜に　固めます。', '「うさぎは　うちの　や。」']], ['お面焼き', 30, ['どの顔に　なさいますか。', '「鬼が　甘いで。」']], ['きんつば', 30, ['刀の　つばの　形です。', '「折れへん　つばや。」']], ['かき氷', 35, ['冥府口の　雪だそうです。', '「頭が　きーんと　する。」']], ['金平糖', 40, ['夜明け前の　星の　形。', '「ひと粒　落としたで。」']]];
const ERRAND = { wait: ['お気が　向きましたら　ぜひ。', '「腹が　減ってからや　遅いで。」'], none: [['次の土地へ　着いたら', 'また　お願い　しますね。'], ['巻物の　うわさは　まだ。', '「はよ　先へ　行け。」']], won: [['巻物が　戻りました。', '「はよ　作れ！　はよ！」'], ['ありがとう　ございます。', '「味見は　うちが　する。」']], lost: [['おけがは　ありませんか。', '「逃げられたんか！」'], ['ご無理は　なさらず。', '「菓子が　泣いとるで。」']] };
function errand(open) {
  const o = SAVE.ask && typeof SAVE.ask === 'object' ? SAVE.ask : {}, got = [...new Set(Array.isArray(o.got) ? o.got.filter(v => Number.isInteger(v) && v >= 0 && v < 10) : [])].sort((a, b) => a - b), far = Math.min(9, turnOf()), crowd = v => [...new Set(LINE[v])].filter(t => SAVE.met.includes(t));
  let v = Number.isInteger(o.v) && o.v >= 0 && o.v <= far && !got.includes(o.v) && crowd(o.v).includes(o.type) ? o.v : -1, type = v < 0 ? -1 : o.type;
  if (open && v < 0) for (let i = 0; i <= far; i++) if (!got.includes(i) && crowd(i).length) { v = i; const L = crowd(i); type = L[Math.floor(Math.random() * L.length)]; break }
  SAVE.ask = { got, v, type }; if (open) save(); return SAVE.ask;
}
function errandDuel({ v, type }) {
  const F = FOES[type], lv = Math.min(1, v * .095 + .06); let res = null;
  const settle = S => { if (res) return; const won = S.w[0] > S.w[1]; let more = null; tea().full = 0; if (won) { SAVE.ask.got.push(v); SAVE.ask.v = SAVE.ask.type = -1; const it = tally(type, d); more = it && it + 'が　入荷。' } save(); res = () => Teahouse({ v, won, more }) };
  const d = new Duel(rageOf(type, lv, { looks: ['ronin', F.id], ranks: [0, v], names: [ME(), F.name], place: SCENE_OF[F.id], pa: gearP(SAVE.eq, 24), pb: foeP(type, lv), gear: foeGear(type), skip: true, brain: makeAI(type, lv), onSet: settle, onOver: S => { settle(S); go(res()) } }));
  const s = duelScreen(d, v ? 'road' + (v + 1) : 'fight'); s.retry = () => errandDuel({ v, type }); s.leave = () => go(res ? res() : Teahouse()); return s;
}
/* ---------- 町の人の話 ----------
   One person for each chief. While that chief is still about, they tell what was done to them; once he has been cut down they come back to say thanks.
   SAVE.folk = the last thing heard: 2v = the story of person v, 2v + 1 = their thanks */
const FOLK = [
  ['炭焼き', '弥平', [['あの門が　閉まった夜', '村の者は　外に　おった。'], ['岩鉄は　開けなんだ。', '戸を叩く音が　耳に残る。']], ['門が　開いた　そうじゃな。', 'みなの墓へ　帰れるわい。']],
  ['元家来', '左門', [['月の夜に　殿が　斬られた。', '斬ったのは　玄斎だ。'], ['弟君は　兄を　信じて', '刀も　抜かなんだ。']], ['久しぶりに　月を　見た。', 'きれいな　ものだな。']],
  ['元足軽', '又八', [['火を　放ったのは　味方だ。', '大将の　白蔵だよ。'], ['おれだけ　川へ　落ちて', '助かっちまった。']], ['仲間の名を　石に　彫った。', 'やっと　手が　動いたよ。']],
  ['嫁', 'おみつ', [['谷に　灯りが　見えても', '行っては　なりません。'], ['うちの人は　小夜の灯りを', '私だと　思ったのです。']], ['谷は　もう　暗いままです。', 'あの人に　花を　投げました。']],
  ['女中', 'お鈴', [['お澄さんは　わたしに', '字を　教えてくれた人です。'], ['あんなこと　するはずない。', 'だれも　聞いてくれないの。']], ['やっぱり　違ったんですね。', 'お墓に　名前を　書きます。']],
  ['町医者', '道庵', [['血の　足りぬ　亡骸が', 'また　運ばれて　来ました。'], ['朱羅が　売り物に　する。', '私は　いつも　間に合わぬ。']], ['今夜は　だれも　来ません。', '医者が　暇なのは　よい事。']],
  ['小坊主', '一念', [['円海は　和尚さまを　だまし', '寺の宝を　取りました。'], ['のこったのは　鐘だけ。', 'ぼくが　毎日　ついてます。']], ['きのうの　鐘　聞こえた？', 'いちばん　よく　鳴ったんだ。']],
  ['女将', 'お駒', [['旅から　戻った　主人がね', 'まばたきを　しないんだよ。'], ['気づいた時には　蔵は空。', '宗十の　化けた姿だった。']], ['面は　割れたかい。', '店は　あたしが　継ぐよ。']],
  ['漁師', '浜吉', [['夕暮れに　おれの影が', 'おれを　置いて　行った。'], ['影は　おれの　声を　使い', 'おふくろを　だましたんだ。']], ['足元を　見てくれ。', 'ほら　ちゃんと　居るだろ。']],
  ['語り部', 'おとめ', [['亡くした者の　名を　書く。', '黒鋼の分は　終わらんよ。'], ['孫の名まで　来た所で', '筆が　折れて　しもうた。']], ['もう　書き足さんで　よい。', '夜が　明けたよ　お侍。']],
];
/* whose turn it is on the bench; ten = every chief is gone */
const turnOf = () => SAVE.cleared ? 10 : Math.max(0, Math.min(10, Math.floor((SAVE.n - 1) / 10)));
if (!Number.isInteger(SAVE.folk)) SAVE.folk = -1; SAVE.folk = Math.max(-1, Math.min(19, SAVE.folk));
/* someone may be waiting to say thanks before anything else */
const teaDoor = () => turnOf() && SAVE.folk < 2 * turnOf() - 1 ? Folk(turnOf() - 1, true) : Teahouse();
function Folk(at, thanks) {
  const top = Math.min(9, turnOf()); let i = at === undefined ? top : at, p = 0, c = 0, say; const quit = () => go(Teahouse()), done = () => i < turnOf(), pages = () => { const q = FOLK[i]; return thanks ? [q[3]] : done() ? [...q[2], q[3]] : q[2] }, glad = () => done() && p === pages().length - 1, full = () => say[0].length + say[1].length;
  const speak = () => { say = pages()[p]; c = 0; $('say').textContent = say.join(''); const k = glad() ? 2 * i + 1 : 2 * i; if (k > SAVE.folk) { SAVE.folk = k; save() } }, turn = d => { if (thanks || !top) return; i = (i + d + top + 1) % (top + 1); p = 0; SND.play('move'); speak() };
  const next = () => { if (c < full() * 2) { c = full() * 2; return } if (p < pages().length - 1) { p++; SND.play('move'); speak() } else { SND.play('ok'); quit() } };
  return { enter() { SND.music('chaya'); speak() }, key(k) { if (k === 'ok') next(); else if (k === 'left' || k === 'up') turn(-1); else if (k === 'right' || k === 'down') turn(1); else if (k === 'back' || k === 'pause') { SND.play('no'); quit() } },
    tick() { if (c < full() * 2) { c++; if (c % 7 === 0) SND.play('step') } }, draw(g) {
      const q = FOLK[i], type = BOSS[i], s = posed(FOES[type].id, false); rect(g, K, 0, 0, VW, VH); text(g, '町の人の話', 12, 6, W_); rect(g, R_, 0, 26, VW, 2); backMark(g, quit); FOLKROOM(g, 0, 28, T, c < full() * 2, i, glad()); rect(g, W_, 118, 28, 1, 98);
      g.save(); g.beginPath(); g.rect(119, 28, 201, 98); g.clip(); shade(g, 194, 28, 320, 126, (x, y) => .5 - Math.hypot(x - 262, y - 84) / 130); discB(g, done() ? D_ : R_, 262, 78, 38); g.drawImage(s.c, 203 + s.at - s.ox, 124 - s.oy); g.restore(); if (done()) { rect(g, W_, 243, 57, 38, 38); rect(g, R_, 245, 59, 34, 34); text(g, '封', 246, 60, W_, { z: 2 }) }
      text(g, q[0], 126, 33, L_); text(g, q[1], 126, 50, W_); text(g, kan(i + 1) + 'の巻', 126, 73, L_); text(g, FOES[type].name, 126, 90, R_); if (!thanks && top) { text(g, '◀', 126, 108, W_); text(g, i + 1 + '/' + (top + 1), 163, 108, L_, { a: .5 }); text(g, '▶', 200, 108, W_, { a: 1 }); hit(119, 100, 44, 26, () => turn(-1)); hit(163, 100, 60, 26, () => turn(1)) }
      rect(g, K, 0, 126, VW, 54); rect(g, W_, 0, 126, VW, 1); frame(g, 2, 129, 316, 49); let left = Math.floor(c / 2); say.forEach((l, k) => { text(g, l.slice(0, Math.max(0, left)), 14, 134 + k * 19, W_); left -= l.length }); if (c >= full() * 2 && T % 40 < 26) text(g, '▶', 308, 153, R_, { a: 1 });
      hit(0, 127, VW, 53, next); hit(0, 28, 118, 98, next); hit(224, 28, 96, 98, next) } };
}
/* the plate, seen close: every dumpling goes in two bites, from the tip of the skewer */
const bites = (kind, u) => { const n = kind === 'tare' ? 8 : kind[0] === 's' ? 4 : 6; return Math.max(0, Math.min(n, Math.floor((u - 44) / (112 / n)) + 1)) };
function snack(g, kind, u) {
  g.save(); g.beginPath(); g.rect(119, 28, 201, 98); g.clip(); g.drawImage(platter(kind, bites(kind, u)), 119, 28);
  if (!OPT.calm) for (let i = 0; i < 3; i++) { const a = (u * .4 + i * 13) % 39; rect(g, a > 26 ? L_ : W_, 294 + i * 5 + Math.round(Math.sin(a / 6 + i) * 2), 76 - a, 1, 3) } g.restore();
}
/* ---------- 賭場: three dice and a bowl, against 目吉 ----------
   Both throw up to three times and keep the first hand that counts; the stronger hand wins, a tie is the house's. The stake is all that can be lost.
   Over all throws the player wins 44.5% and gains 4.5% of the stake on average: less a minute than fighting brings. Winning several in a row earns something of 目吉's own: PRIZE [wins, place, piece, his words] */
const STAKES = [10, 30, 100];
function castOf(d) {
  const [a, b, c] = [...d].sort((p, q) => p - q); if (a === c) return a === 1 ? { r: 100, x: 5, name: 'ピンゾロ' } : { r: 90 + a, x: 3, name: kan(a) + 'のゾロ目' };
  if (a === 4 && b === 5 && c === 6) return { r: 80, x: 2, name: '四五六' }; if (a === 1 && b === 2 && c === 3) return { r: -1, x: 1, name: '一二三' }; if (a === b || b === c) { const n = a === b ? c : a; return { r: n, x: 1, name: kan(n) + 'の目' } } return { r: 0, x: 1, name: '目なし' };
}
const PRIZE = [[3, 1, 20, ['三連勝たあ　おそれいった。', 'おいらの　鉢巻を　やらあ。']], [4, 2, 13, ['四連勝だと！　てえしたもんだ。', '賽の目の　衣も　持ってけ。']], [5, 6, 34, ['五連勝……！　目が　回らあ。', 'おいらの　一張羅を　くれてやる。']]];
const DEN = {
  first: ['おっ　見ねえ　笠だな。', '三つ目の　目吉ってんだ。'],
  hello: [['よう　来たな。', '今夜は　目が　出そうかい。'], ['三つ目だから　目が出る？', 'よく　言われらあ。'], ['六兵衛の　旦那は　上客だ。', '目なしの　名人でな。'], ['一つ目の　兄貴と　組んでた。', '二人で　四つ目よ。'], ['斬った張ったの　張った方だ。', 'まあ　座りねえ。'], ['いかさまは　しねえよ。', '三つも　目が　見張ってらあ。']],
  mine: [['さあ　お前さんの　番だ。', '賽を　振りな。'], ['これより　強けりゃ　勝ちだ。', '振ってみな。']],
  again: [['目が　出ねえな。', 'もう一度　振りな。'], ['そいつは　数に　入らねえ。', 'ほれ　もう一度。']],
  win: [['ちっ　お前さんの　勝ちだ。', '持ってけ。'], ['やるじゃねえか。', '目が　冴えてるねえ。'], ['負けた　負けた。', 'もう一番　どうだ。']],
  big: [['うおっ　そいつは　でけえ！', '目玉が　飛び出らあ！'], ['おいおい　勘弁してくれ。', '三つとも　涙目だぜ。']],
  lose: [['わりいな　親の　勝ちだ。', '次が　あらあな。'], ['惜しい　惜しい。', '熱く　なるんじゃねえぞ。'], ['目は　気まぐれよ。', '無理は　するなよ。']],
  cho: [['張った　張った！', '丁か　半か。'], ['壺は　伏せた。', 'さあ　どっちだ。'], ['二つに　一つだ。', '腹を　くくりな。']], read: [['おい　お前さん……', 'おいらの　目を　見てたな？'], ['ちえっ　また　この目だ。', '隠し事が　できやしねえ。']],
  deal: [['札を　配るぜ。', '一枚は　見せといてやらあ。'], ['九が　カブ。十は　零だ。', '忘れるなよ。']], ask: [['もう一枚　引くかい。', 'それとも　止めるか。'], ['欲を　かくなよ。', '引くか　止めるか。']], nine: ['カブで　勝つたあ　粋だねえ。', '二倍　持ってけ。'], pig: ['ブタじゃあ　話に　ならねえ。', '十は　零なんだよ。'], flee: ['賭けたら　逃げは　なしだ。', 'どっちか　選びな。'], what: [['何で　遊ぶ？', '賽でも　札でも　あるぜ。'], ['今夜は　どれに　する。', '好きなのを　選びな。']],
  same: ['同じ強さは　親の　勝ち。', 'それが　賭場の　決まりだ。'], bad: ['一二三か。そいつは　だめだ。', '一番　弱い目よ。'], cut: ['おっと　連勝は　ここまでだ。', 'また　いちから　数えな。'], twin: ['おや　おいらが　もう一人？', '目が　六つに　なっちまった。'], poor: ['銭が　足りねえよ。', '勝負で　かせいで　きな。'],
};
/* 丁半: two dice under the cup, even or odd, for as much again. The two lower eyes of 目吉 wander as they please; the third cannot help it, and now and then glances at the side that will win.
   The more is at stake the better he holds it: PEEK [how often, for how long]. Nobody is told; he only grumbles when he has been read */
const PEEK = [[.4, 32], [.25, 24], [.1, 17]];
/* おいちょかぶ: the last figure of the sum, nine is best, ties are the house's, a nine pays double. 目吉 draws a third card at three or less. Played well this wins 45.7% and gains about 5% of the stake */
const kabu = l => l.reduce((a, b) => a + b, 0) % 10, kabuName = n => n === 9 ? 'カブ' : n ? kan(n) : 'ブタ';
const TRICKS = [['チンチロ', 'toba'], ['丁半', 'chohan'], ['おいちょかぶ', 'kabu']];
/* what the house remembers: wins in a row, the best of them, and whether the two have met */
function tab() { const o = SAVE.toba && typeof SAVE.toba === 'object' ? SAVE.toba : {}; return SAVE.toba = { run: Math.max(0, o.run | 0), best: Math.max(0, o.best | 0), met: o.met ? 1 : 0, game: [0, 1, 2].includes(o.game) ? o.game : 0 } }
function Toba(at) {
  const ROLL = 40, HOLD = 16; let say = ['', ''], c = 0, m = null, B = null, mon = SAVE.mon, run = tab().run, keep = 1, n = Math.floor(Math.random() * 60), game = at === undefined ? tab().game : at;
  const speak = l => { say = l; c = 0; $('say').textContent = l.join('') }, full = () => say[0].length + say[1].length, quit = () => go(Town(1)), throwDice = () => [0, 0, 0].map(() => 1 + Math.floor(Math.random() * 6));
  const cast = () => { const l = []; do l.push(throwDice()); while (l.length < 3 && castOf(l[l.length - 1]).r === 0); return l };
  /* first the game, then the stake. After a round the same stakes come back at once */
  const games = () => { B = null; mon = SAVE.mon; run = tab().run; m = new Menu(TRICKS.map((q, i) => ({ t: q[0], go: () => { game = tab().game = i; save(); table() } })), { x: 130, y: 41, dy: 27, w: 115, back: quit, sel: game }); m.games = true };
  const table = () => { B = null; mon = SAVE.mon; run = tab().run; m = new Menu([...STAKES.map((s, i) => ({ t: kan(s) + '文　賭ける', go: () => { keep = i; [bet, shake, deal][game](s) } })), { t: '決まりを見る', go: () => { const g = game; go(Chapter(GUIDE.findIndex(q => q[0] === TRICKS[g][0]), Home, () => go(Toba(g)))) } }], { x: 130, y: 36, dy: 22, w: 184, back: () => { games(); speak(pickOne(DEN.what, n++)) }, sel: keep }) };
  const settle = (won, gifts) => { const P = tab(); P.best = Math.max(P.best, P.run); if (won) for (const [k, slot, i, words] of PRIZE) if (P.run >= k && !SAVE.own[slot].includes(i)) { SAVE.own[slot].push(i); gifts.push(words, [GEAR[slot].items[i].name + 'を　もらった！', '装備の所で　身につけられる。']); break } save() };
  /* the whole round is settled and saved the moment the money is down; the dice only show it. Leaving or reloading changes nothing */
  const bet = s => {
    const P = tab(); if (SAVE.mon < s) { SND.play('no'); return speak(DEN.poor) }
    let his = cast(), yours = cast(); const best = l => castOf(l[l.length - 1]), lucky = tea(); if (lucky.luck && best(yours).r <= best(his).r) { lucky.luck = 0; his = cast(); yours = cast() } const a = best(his), b = best(yours), won = b.r > a.r, pay = won ? s * b.x : -s, gifts = [], broke = won ? 0 : P.run;
    SAVE.mon += pay; P.run = won ? P.run + 1 : 0; settle(won, gifts); B = { gifts, broke, s, side: 0, k: 0, t: 0, casts: [his, yours], a, b, won, pay, wait: false, over: false }; m = null; SND.play('dice'); speak([kan(s) + '文だな。いくぜ。', '親から　振るぞ。']);
  };
  /* in the other two the player still has to choose, so the stake is handed over first and comes back with the winnings: walking out is losing it */
  const down = s => { const P = tab(); if (SAVE.mon < s) { SND.play('no'); speak(DEN.poor); return null } const broke = P.run; SAVE.mon -= s; P.run = 0; save(); mon = SAVE.mon; m = null; return { s, broke, gifts: [], t: 0, pick: 0, over: false, wait: false } };
  const finish = (won, x = 1) => { const P = tab(); B.won = won; B.pay = won ? B.s * x : -B.s; if (won) { SAVE.mon += B.s * (x + 1); P.run = B.broke + 1; B.broke = 0 } settle(won, B.gifts) };
  const over = l => { B.over = true; B.t = 0; mon = SAVE.mon; run = SAVE.toba.run; n++; SND.play(B.won ? 'cut' : 'no'); if (B.won) SND.play('coin'); speak(l) };
  const shake = s => { if (!(B = down(s))) return; const [often, long] = PEEK[STAKES.indexOf(s)]; Object.assign(B, { game: 1, st: 'shake', dice: throwDice().slice(0, 2), peek: Math.random() < often ? 34 + Math.floor(Math.random() * 70) : 0, long, idle: [0, 0, 0, 0, 0, 0].map(() => Math.floor(Math.random() * 3) - 1) }); SND.play('dice'); speak([kan(s) + '文だな。いくぜ。', '入ります。']) };
  const odd = () => (B.dice[0] + B.dice[1]) % 2;
  const call = i => { B.pick = i; const lucky = tea(); if (odd() !== i && lucky.luck && !B.peek) { lucky.luck = 0; B.dice = throwDice().slice(0, 2) } B.seen = B.peek && B.t > B.peek; finish(odd() === i); B.st = 'open'; B.t = 0; B.wait = false; SND.play('ok'); speak([(i ? '半' : '丁') + 'だな。', '勝負！']) };
  const look = () => { if (!B || B.game !== 1 || B.st !== 'ask') return null; const t = B.t; return [B.idle[Math.floor(t / 34) % 6], B.peek && t >= B.peek && t < B.peek + B.long ? odd() ? 1 : -1 : 0] };
  const deal = s => { if (!(B = down(s))) return; const d = []; for (let i = 0; i < 40; i++) d.push(1 + i % 10); for (let i = 39; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]] } Object.assign(B, { game: 2, st: 'deal', deck: d, his: [d.pop(), d.pop()], mine: [d.pop(), d.pop()] }); SND.play('move'); speak(pickOne(DEN.deal, n++)) };
  const draw = i => { const L = B.deck; if (!i) B.mine.push(L.pop()); const his = () => { const h = [B.his[0], B.his[1]]; if (kabu(h) <= 3) h.push(L.pop()); return h }, y = kabu(B.mine), lucky = tea(); let h = his(); if (y <= kabu(h) && lucky.luck) { lucky.luck = 0; B.his[1] = L.pop(); h = his() } B.his = h; B.drew = !i; finish(y > kabu(h), y === 9 ? 2 : 1); B.st = i ? 'open' : 'draw'; B.t = 0; B.wait = false; SND.play(i ? 'ok' : 'move') };
  const choose = i => B.game === 1 ? call(i) : draw(i);
  const step2 = () => { const t = B.t; if (B.game === 1) { if (B.st === 'shake' && t >= ROLL) { B.st = 'ask'; B.t = 0; B.wait = true; SND.play('step'); speak(pickOne(DEN.cho, n++)) } else if (B.st === 'open' && t >= 34) over(B.won ? B.seen ? pickOne(DEN.read, n) : pickOne(DEN.win, n) : B.broke > 1 ? DEN.cut : pickOne(DEN.lose, n)) }
    else if (B.st === 'deal') { if (t === 10 || t === 20 || t === 30) SND.play('move'); if (t >= 44) { B.st = 'ask'; B.t = 0; B.wait = true; speak(pickOne(DEN.ask, n++)) } } else if (B.st === 'draw' && t >= 34) { B.st = 'open'; B.t = 0 } else if (B.st === 'open') { if (t === 14 || t === 40 && B.his[2]) SND.play('move'); if (t >= (B.his[2] ? 66 : 40)) { const y = kabu(B.mine), h = kabu(B.his); over(B.won ? y === 9 ? DEN.nine : pickOne(DEN.win, n) : B.broke > 1 ? DEN.cut : y === 0 ? DEN.pig : y === h ? DEN.same : pickOne(DEN.lose, n)) } } };
  const end = () => { B.over = true; B.t = 0; B.side = 1; B.k = B.casts[1].length - 1; mon = SAVE.mon; run = SAVE.toba.run; const { a, b, won } = B; n++; SND.play(won ? 'cut' : 'no'); if (won) SND.play('coin'); speak(won ? pickOne(b.x > 1 ? DEN.big : DEN.win, n) : B.broke > 1 ? DEN.cut : b.r === a.r ? DEN.same : b.r < 0 ? DEN.bad : pickOne(DEN.lose, n)) };
  const next = () => { const L = B.casts[B.side]; B.t = 0; if (B.k + 1 < L.length) { B.k++; if (B.side) { B.wait = true; speak(pickOne(DEN.again, n++)) } else SND.play('dice') } else if (!B.side) { B.side = 1; B.k = 0; B.wait = true; speak(pickOne(DEN.mine, n++)) } else end() };
  const act = k => { if (!B) return; if (B.over) { if (B.t > 24) { if (B.gifts.length) { if (B.told === undefined) SND.play('win'); else SND.play('coin'); B.told = 1; B.t = 0; speak(B.gifts.shift()) } else { SND.play('ok'); table() } } return }
    if (B.game) { if (k === 'back' || k === 'pause') { if (B.st === 'ask') { SND.play('no'); speak(DEN.flee) } } else if (B.st === 'ask') { if (k === 'left' || k === 'right') { const i = k === 'right' ? 1 : 0; if (i !== B.pick) { B.pick = i; SND.play('move') } } else if (k === 'ok' && B.t > 10) choose(B.pick) } return }
    if (k === 'back') return end(); if (B.wait) { B.wait = false; B.t = 0; SND.play('dice') } else if (B.t > 8 && B.t < ROLL) B.t = ROLL };
  /* the two answers under the table: one touch on a phone */
  const answers = (g, l) => l.forEach((w, i) => { const x = 122 + i * 99, on = B.pick === i; rect(g, on ? R_ : L_, x, 103, 97, 21); rect(g, on ? R_ : K, x + 1, 104, 95, 19); text(g, w, x + 48, 105, W_, { a: .5 }); hit(x - 2, 96, 100, 31, () => { if (B && B.st === 'ask' && B.t > 10) choose(i) }) });
  const bar = (g, i, w, s, hot) => { const x = 122 + i * 99; rect(g, hot ? R_ : K, x, 30, 97, 18); text(g, w, x + 3, 30, hot ? W_ : R_); text(g, s, x + 58, 30, W_, { a: .5 }) };
  const chohan = g => { const { st, t, dice } = B, u = B.over ? 1 : st === 'open' ? Math.min(1, Math.max(0, t - 10) / 12) : 0, o = odd(); shade(g, 119, 50, 320, 101, (x, y) => .34 - Math.hypot((x - 219) / 2.2, y - 82) / 90);
    if (u) dice.forEach((f, i) => die(g, 204 + i * 30, 82, f)); const w = st === 'shake' ? 1 - Math.max(0, t - 30) / 10 : 0; cup(g, 219 + Math.sin(t * .9) * 16 * w + u * 70, 91 - Math.abs(Math.sin(t * .9)) * 8 * w - Math.sin(u * 1.57) * 6);
    if (B.over || st === 'open' && t > 24) { text(g, o ? '半' : '丁', 146, 58, B.won ? R_ : W_, { a: .5, z: 2 }); rect(g, B.won ? R_ : D_, 170, 30, 98, 18); text(g, (dice[0] + dice[1] === 2 ? 'ピンゾロ' : kan(Math.max(...dice)) + kan(Math.min(...dice))) + 'の' + (o ? '半' : '丁'), 219, 30, W_, { a: .5 }) } else text(g, kan(B.s) + '文', 219, 30, L_, { a: .5 });
    if (st === 'ask') answers(g, ['丁', '半']); else if (st === 'open' || B.over) text(g, (B.pick ? '半' : '丁') + 'に　賭けた', 219, 105, L_, { a: .5 }) };
  const cards = g => { const { st, t, his, mine } = B, shown = B.over || st === 'open' && t > 14, third = B.over || st === 'open' && t > 40, put = (side, i, n, u, flip = 1) => { if (u <= 0) return; const k = Math.min(1, u), x = 123 + side * 99 + i * 32, y = 52 - (1 - k) * 30; if (flip >= 1) card(g, x, y, n); else { const h = Math.abs(1 - flip * 2), c = mk(30, 46), q = c.getContext('2d'); card(q, 0, 0, flip < .5 ? 0 : n); g.drawImage(c, x + 15 - 15 * h, y, Math.max(1, 30 * h), 46) } };
    g.save(); g.beginPath(); g.rect(119, 49, 201, 77); g.clip(); const d = st === 'deal'; put(1, 0, mine[0], d ? t / 8 : 1); put(0, 0, his[0], d ? (t - 10) / 8 : 1); put(1, 1, mine[1], d ? (t - 20) / 8 : 1); put(0, 1, shown ? his[1] : 0, d ? (t - 30) / 8 : 1, st === 'open' && t < 14 ? 1 : st === 'open' && t < 26 ? .5 + (t - 14) / 24 : 1); if (B.drew) put(1, 2, mine[2], st === 'draw' ? t / 8 : 1); if (his[2] && third) put(0, 2, his[2], st === 'open' ? (t - 40) / 8 : 1); g.restore();
    const mineNow = st === 'deal' ? t > 28 : st !== 'draw' || t > 8, hisNow = B.over || shown && (!his[2] || t > 48), my = st === 'draw' && t <= 8 ? kabu(mine.slice(0, 2)) : kabu(mine); bar(g, 0, '親', hisNow ? kabuName(kabu(his)) : '？', B.over && !B.won); bar(g, 1, '子', mineNow || st === 'draw' ? kabuName(my) : '－', B.over && B.won); if (st === 'ask') answers(g, ['引く', '止める']) };
  const s = { get menu() { return m }, enter() { SND.music('toba'); const P = tab(), first = !P.met; P.met = 1; save(); if (at === undefined) games(); else table(); speak(first ? DEN.first : at !== undefined ? pickOne(DEN.what, n) : SAVE.eq[6] === 34 ? DEN.twin : pickOne(DEN.hello, n)) },
    key: act, tick() { if (c < full() * 2) { c++; if (c % 7 === 0) SND.play('step') } if (B && B.game) { B.t++; if (!B.over) step2() } else if (B && !B.wait) { B.t++; if (!B.over && B.t >= ROLL + HOLD) next() } }, draw(g) {
      rect(g, K, 0, 0, VW, VH); text(g, '賭場', 12, 6, W_); coins(g, 58, 14); text(g, mon + '文', 67, 6, W_); text(g, '連勝', 134, 6, run ? W_ : L_); if (run > 5) text(g, String(run), 174, 6, R_); else for (let i = 0; i < 5; i++) { discB(g, i < run ? R_ : L_, 178 + i * 13, 14, 4); if (i >= run) discB(g, K, 178 + i * 13, 14, 3) } rect(g, R_, 0, 26, VW, 2); backMark(g, B ? () => act('back') : () => m.back());
      const talking = c < full() * 2; den(g, 0, 28, T, talking, B && (B.game === 1 ? B.st === 'shake' : !B.game && !B.side && !B.over && B.t < 22), look()); rect(g, W_, 118, 28, 1, 98);
      if (B && B.game) { hit(0, 27, VW, VH - 27, () => { if (B && B.over) act('ok') }); (B.game === 1 ? chohan : cards)(g); if (B.over && B.won && B.t < 14) slash(g) }
      else if (B) {
        const L = B.casts[B.side], d = L[B.k], roll = !B.over && !B.wait && B.t < ROLL, seen = i => B.over || i < B.side || i === B.side && B.k === B.casts[i].length - 1 && !B.wait && !roll, u = B.t / ROLL;
        bowl(g, 219, 86); if (!(B.wait && B.k === 0)) { const q = B.wait ? L[B.k - 1] : d; [[-30, 3], [1, -7], [30, 5]].map(([x, y], i) => roll ? [x * u + Math.cos(u * 9 + i * 2.1) * 34 * (1 - u), y * u + Math.sin(u * 9 + i * 2.1) * 13 * (1 - u) - Math.abs(Math.sin(u * 10 + i)) * 22 * (1 - u) ** 2, 1 + (Math.floor(B.t / 4) * 5 + i * 2) % 6] : [x, y, q[i]]).sort((p, q) => p[1] - q[1]).forEach(([x, y, f]) => die(g, 219 + x, 85 + y, f)) }
        [['親', B.a, 0], ['子', B.b, 1]].forEach(([w, r, i]) => { const x = 122 + i * 99, now = B.side === i && !B.over, best = B.over && B.won === !!i; rect(g, best ? R_ : now ? D_ : K, x, 30, 97, 18); text(g, w, x + 3, 30, best ? W_ : R_); text(g, seen(i) ? r.name : now && !B.wait && !roll ? '目なし' : now ? ['一', '二', '三'][B.k] + '投目' : '－', x + 58, 30, W_, { a: .5 }) });
        if (B.wait && T % 50 < 36) { const y = B.k ? 104 : 76; rect(g, K, 177, y - 1, 84, 22); rect(g, R_, 178, y, 82, 20); text(g, B.k ? 'もう一度' : '賽を振る', 219, y + 1, W_, { a: .5 }) }
        if (B.over && B.won && B.t < 14) slash(g);
        hit(0, 27, VW, VH - 27, () => act('ok'));
      } else if (m) { m.draw(g); if (m.games) { const k = m.sel; shade(g, 222, 28, 320, 126, (x, y) => .4 - Math.hypot(x - 272, y - 78) / 130); if (!k) [[272, 58, 1], [257, 86, 4], [287, 86, 6]].forEach(q => die(g, ...q)); else if (k === 1) { die(g, 254, 92, 3); die(g, 296, 98, 2); cup(g, 274, 94) } else { card(g, 240, 60, 4); card(g, 273, 50, 5) } } else STAKES.forEach((v, i) => { if (mon < v) { const on = m.sel === i; rect(g, on ? R_ : K, 130, 36 + i * 22, 100, 17); text(g, kan(v) + '文　賭ける', 130, 36 + i * 22, on ? L_ : D_) } }) }
      rect(g, K, 0, 126, VW, 54); rect(g, W_, 0, 126, VW, 1); frame(g, 2, 129, 316, 49); let left = Math.floor(c / 2); say.forEach((l, i) => { text(g, l.slice(0, Math.max(0, left)), 14, 134 + i * 19, W_); left -= l.length });
      if (B && B.over) { if (B.t > 8) text(g, (B.pay > 0 ? '＋' : '－') + Math.abs(B.pay) + '文', 308, 134, B.won ? R_ : L_, { a: 1 }); if (B.t > 24 && T % 40 < 26) text(g, '▼', 308, 157, R_, { a: 1 }) }
    } };
  function slash(g) { const w = Math.min(1, B.t / 5) * 190; for (let i = 0; i < w; i++) { const h = Math.sin(i / 190 * Math.PI) * 5 * (1 - B.t / 16); rect(g, R_, 124 + i, 112 - i * .24 - h / 2, 1, Math.max(1, h)) } }
  return s;
}

/* ---------- 装備: up/down picks the place, left/right the piece among those owned, 決定 puts it on ---------- */
/* a costume covers everything, so picking clothes takes it off */
function putOn(slot, n) { SAVE.eq[slot] = n; if (isCloth(slot)) SAVE.eq[6] = 0; save() }
const fits = q => { const k = q.join() + SEW(q); if (k in fits.kept) return fits.kept[k]; const b = [0, 1, 2, 3].map(w => boxOf(sprite('ronin', 'guard0', w, 1, 0, 0, 0, q))), l = Math.min(...b.map(x => x[0])), r = Math.max(...b.map(x => x[1])), t = Math.min(...b.map(x => x[2])); return fits.kept[k] = r - l <= 58 && t >= -66 ? [l, r] : null }; fits.kept = {};
const coins = (g, x, y) => { discB(g, W_, x, y, 5); rect(g, K, x - 1, y - 1, 3, 3) };
/* one place at a time, ◀ ▶ through its pieces, the ronin wearing them on the left. o: title, from (first place), list, lines, button, ok, back; shade, mark, name, fresh as needed */
function closet(o) {
  let at = [...SAVE.eq], slot = o.from || 0; const tabs = SLOTS.filter(i => i >= slot), step = 199.5 / tabs.length, f0 = slot, near = isCloth;
  const pick = i => { slot = i; if (o.fresh) at = [...SAVE.eq]; SND.play('move') }, go1 = n => { at[slot] = n; SND.play('move') }, turn = d => { const L = o.list(slot); go1(L[(Math.max(0, L.indexOf(at[slot])) + d + L.length) % L.length]) };
  const seen = () => near(slot) ? at.map((v, i) => i === 6 ? 0 : v) : at, ok = () => o.ok(slot, at[slot], at, seen()), quit = () => { SND.play('no'); o.back() };
  return { enter() { if (f0) SND.music('shitate') }, key(k) { if (k === 'up' || k === 'down') pick(tabs[(tabs.indexOf(slot) + (k === 'up' ? tabs.length - 1 : 1)) % tabs.length]); else if (k === 'left' || k === 'right') turn(k === 'left' ? -1 : 1); else if (k === 'ok') ok(); else if (k === 'back') quit() }, draw(g) {
    const n = at[slot], dark = o.shade && o.shade(slot, n) ? 1 : 0; rect(g, K, 0, 0, VW, VH); rect(g, D_, 0, 164, 116, 1); g.save(); g.beginPath(); g.rect(0, 28, 118, 152); g.clip(); if (dark) rect(g, D_, 0, 28, 116, 137); discB(g, dark ? L_ : D_, 58, 98, 46);
    /* a weapon is shown whole and in motion; clothes closer up, with the plain sword, so nothing leaves the frame */
    const eq = seen(), box = slot > 0 && fits([0, ...eq.slice(1)]);
    if (box) { const s = sprite('ronin', 'guard0', Math.floor(T / 9) % 4, 1, 0, 0, dark, [0, ...eq.slice(1)]), [l, r] = box; g.drawImage(s.c, 58 - l - r - s.ox * 2, 162 - s.oy * 2, s.c.width * 2, s.c.height * 2) } else { const s = posed('ronin', !dark, slot ? [0, ...eq.slice(1)] : eq); g.drawImage(s.c, s.at - 1 - s.ox, 162 - s.oy) } g.restore(); rect(g, K, 118, 28, 202, 152);
    text(g, o.title, 12, 6, W_); text(g, o.count(), 52, 6, f0 ? R_ : L_); coins(g, 128, 14); text(g, SAVE.mon + '文', 138, 6, W_); rect(g, R_, 0, 26, VW, 2); backMark(g, quit);
    tabs.forEach((i, j) => { const G = GEAR[i], x = Math.round(118 + j * step), on = i === slot; rect(g, on ? R_ : D_, x, 34, Math.floor(step) - 2, 22); text(g, G.slot, x + (step - 18) / 2, 36, on ? W_ : L_); hit(x - 1, 28, step, 30, () => pick(i)) });
    const L = o.list(slot), it = GEAR[slot].items[n]; if (L.length > 1) { text(g, '◀', 122, 66, W_); text(g, '▶', 312, 66, W_, { a: 1 }) } text(g, o.name ? o.name(slot, n, at) : it.name, 217, 66, W_, { a: .5 }); hit(116, 58, 74, 40, () => turn(-1)); hit(244, 58, 76, 40, () => turn(1));
    const w = Math.min(12, Math.floor(180 / L.length)); if (L.length > 1) L.forEach((q, i) => rect(g, q === n ? R_ : o.mark ? o.mark(slot, q) : W_, 217 - L.length * w / 2 + i * w, q === n ? 89 : 90, w - (w < 6 ? 2 : 3), q === n ? 6 : 4)); else text(g, 'ほかの品は　まだ　ない', 217, 83, L_, { a: .5 });
    const [a, b] = o.lines(slot, n); text(g, a, 122, 102, W_); text(g, b, 122, 121, L_);
    const [say, on] = o.button(slot, n); rect(g, on ? W_ : L_, 118, 146, 198, 26); rect(g, on ? R_ : K, 119, 147, 196, 24); text(g, say, 217, 150, on ? W_ : L_, { a: .5 }); hit(118, 146, 198, 28, ok);
  } };
}
const Outfit = (back = () => go(Home())) => closet({ title: '装備', back, list: i => [...SAVE.own[i]].sort((a, b) => a - b), count: () => SAVE.own.reduce((a, o) => a + o.length, 0) + '/' + GEAR.reduce((a, s, i) => a + Object.keys(s.items).filter(n => !s.items[n].past || SAVE.own[i].includes(+n)).length, 0),
  name: (i, n, at) => { const it = GEAR[i].items[n]; return i === 0 && SHAPE([n]) ? armName([n]) : i === 0 && (at[7] || HUE([n])) && !it.kind ? it.name + '「' + nameOf(at[7] & 60 | HUE([n])) + '」' : it.name }, lines: (i, n) => { const it = GEAR[i].items[n]; return it.up ? ['長所　' + it.up, '短所　' + it.down] : it.say },
  button: (i, n) => SAVE.eq[i] === n && !(isCloth(i) && SAVE.eq[6]) ? ['装備中', 0] : [i ? '身につける' : '手に持つ', 1], ok(i, n, at) { putOn(i, n); if (isCloth(i)) at[6] = 0; SND.play('ok') } });

/* ---------- story ---------- */
/* pages of text, typed out a character at a time */
function pages(list, then, art, up = 0) {
  let p = 0, c = 0; const len = () => list[p].join('').length;
  return { tick() { if (c < len() * 3) { c++; if (c % 6 === 0) SND.play('move') } }, draw(g) { rect(g, K, 0, 0, VW, VH); art && art(g, p); let n = Math.floor(c / 3); list[p].forEach((s, i) => { text(g, s.slice(0, Math.max(0, n)), 160 - s.length * 8, 66 - up + i * 26 - list[p].length * 6, W_, { e: K }); n -= s.length }); if (c >= len() * 3 && T % 40 < 26) text(g, '▼', 308, 160, R_, { a: 1, e: K }) },
    key(k) { if (k === 'back' || k === 'pause') { then(); return } if (c < len() * 3) c = 999; else if (++p >= list.length) { p--; then() } else { c = 0; SND.play('ok') } } };
}
const standY = (s, lines = 2, up = 0) => { const [, , t, b] = boxOf(s), low = Math.min(176, 178 - b); return Math.max(low, 72 - up + lines * 14 - t) };
let pickN = 0;
const wide = (s, n) => s.padEnd(n, '　');      // keeps ▶ in one place while the name changes
const Resume = () => { const max = SAVE.cleared ? 100 : Math.max(1, SAVE.n - 1), over = SAVE.n > 100, items = []; pickN = pickN ? Math.min(pickN, max) : max;
  if (!over) items.push({ t: 'つづきから　' + SAVE.n + '人目', go: () => battle(SAVE.n) });
  const turn = d => { pickN = (pickN - 1 + d + max) % max + 1 };
  items.push({ t: () => '再戦　◀ ' + String(pickN).padStart(3) + '番 ' + wide(FOES[foeAt(pickN).type].name, 5) + ' ▶', adj: turn, go: () => go(Versus(pickN, true)) });
  items.push(over || SAVE.n < 2 ? { t: over ? '二周目を　始める' : 'はじめから', go: newStory } : { t: 'はじめから', go: () => go(menuScreen('はじめから', [{ t: 'やめておく', go: () => go(Resume()) }, { t: '記録を消して始める', go: newStory }], () => go(Resume()), g => { text(g, SAVE.cleared ? '今の進み　' + (SAVE.n - 1) + '人が　消えます。' : '斬った名が　すべて消えます。', 40, 44, W_); if (SAVE.cleared) text(g, '百人の印は　残ります。', 40, 64, L_) }, { x: 40, y: 88, w: 180, dy: 26 })) });
  return menuScreen('勝ち抜き戦', items, () => go(Home()), g => { const v = Math.floor((pickN - 1) / 10) * 10; cells(g, v, 10, max, 10, 134, 30, 30); const k = pickN - 1 - v; for (const [x, y, w, h] of [[0, 0, 30, 2], [0, 28, 30, 2], [0, 0, 2, 30], [28, 0, 2, 30]]) rect(g, W_, 10 + k * 30 + x, 134 + y, w, h);
    for (let i = 0; i < 10 && v + i < max; i++) hit(10 + i * 30, 130, 30, 40, () => { pickN = v + i + 1; SND.play('move') }); if (SAVE.cleared) text(g, '百人の印は　消えません。', 40, 114, L_) }, { x: 34, y: 36, w: 272, dy: 27 }) };
/* the naming board. onto: where to go once it is settled, back: where もどる leads */
function Naming(onto, back = onto) {
  let s = [...(SAVE.name || '')], pg = 0, c = 9, r = 5; const at = (x, y) => NAMEKEYS[pg][x][y], full = () => s.length >= 5;
  const add = k => { if (k === '　' || full()) { SND.play('no'); return } s.push(k); SND.play('move'); if (full()) { c = 9; r = 5 } }, del = () => { SND.play('no'); s.pop() };
  const mark = () => { const l = s[s.length - 1], q = MARKED.find(m => m.includes(l)); if (!l || !q) { SND.play('no'); return } s[s.length - 1] = q[(q.indexOf(l) + 1) % q.length]; SND.play('move') };
  const done = () => { SAVE.name = s.join(''); save(); SND.play('ok'); onto() }, low = [() => { pg = (pg + 1) % 3; SND.play('move') }, mark, del, done], quit = () => { SND.play('no'); back() };
  return { key(k) {
    if (k === 'back') { s.length ? del() : quit(); return } if (k === 'ok') { r > 4 ? low[Math.min(3, Math.floor(c / 2.5))]() : add(at(c, r)); return }
    const v = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[k]; if (!v) return; SND.play('move');
    if (r > 4 && v[0]) { c = [1, 4, 6, 9][(Math.min(3, Math.floor(c / 2.5)) + v[0] + 4) % 4]; return } do { c = (c + v[0] + 10) % 10; r = (r + v[1] + 6) % 6 } while (r < 5 && at(c, r) === '　');
  }, draw(g) {
    if (r < 5 && at(c, r) === '　') r = 0; rect(g, K, 0, 0, VW, VH); text(g, '主人公の名', 12, 4, W_); rect(g, R_, 0, 22, VW, 2); backMark(g, quit);
    for (let i = 0; i < 5; i++) { const x = 12 + i * 18; if (s[i]) text(g, s[i], x, 28, W_); else if (!s.length && i < 2) text(g, '浪人'[i], x, 28, D_); rect(g, i === s.length && T % 40 < 26 ? R_ : L_, x, 46, 16, 1) } text(g, '通信の相手にも　見えます', 312, 28, L_, { a: 1 });
    NAMEKEYS[pg].forEach((q, x) => [...q].forEach((k, y) => { if (k === '　') return; const X = 5 + x * 31, Y = 52 + y * 19, on = x === c && y === r; if (on) rect(g, R_, X, Y - 1, 30, 19); text(g, k, X + 15, Y, W_, { a: .5 }); hit(X, Y - 1, 31, 19, () => { if (!full()) { c = x; r = y } add(k) }) }));
    [['カナ', '漢字', 'かな'][pg], '゛゜小', '消す', '決める'].forEach((t, i) => { const X = 5 + i * 78, on = r > 4 && Math.min(3, Math.floor(c / 2.5)) === i; rect(g, on || i === 3 ? R_ : D_, X, 151, 76, 25); rect(g, on ? R_ : K, X + 1, 152, 74, 23); text(g, t, X + 38, 155, W_, { a: .5 }); hit(X, 149, 78, 31, low[i]) });
  } };
}
const story = () => SAVE.n > 1 || SAVE.cleared ? go(Resume()) : newStory();
/* pictures behind the opening: the fallen master, the hundred scattering, the ronin */
function openArt(g, p) {
  discB(g, R_, 160, 200, 74); const put = (id, pose, x, mode, G, alt = 0) => { const s = sprite(id, pose, Math.floor(T / 9) % 4, x > 160 ? -1 : 1, 0, alt, mode, G); g.drawImage(s.c, x - s.ox, 176 - s.oy) };
  if (p === 3) put('ronin', 'down0', 150, 0, [0, 5, 0, 0, 9, 0, 0]); else if (p === 4) for (const [id, x] of [['tengu', 118], ['oni', 158], ['kitsune', 204]]) put(id, 'idle0', x, 1); else if (p > 4) put('ronin', 'idle0', 150, 0);
}
/* 帖のいわれ: the story told so far, and the films already seen */
function Tale(done) {
  const ROW = [-1, 0, 1, 2, 3, 4, 5, 6, 7, 10, 8, 9], N = ROW.length, has = v => done >= (v === 10 ? 90 : (v + 1) * 10) || SAVE.omoi.includes(v), back = () => go(Book()); let i = Tale.at || 0; const turn = d => { i = Tale.at = (i + d + N) % N; SND.play('move') }, open = () => { if (!i) { SND.play('ok'); go(Lore(done)) } else if (has(ROW[i])) { SND.play('ok'); go(Omoi(ROW[i], () => { SND.music('title'); go(Tale(done)) })) } else SND.play('no') }, quit = () => { SND.play('no'); back() };
  return { key(k) { if (k === 'left' || k === 'up') turn(-1); else if (k === 'right' || k === 'down') turn(1); else if (k === 'ok') open(); else if (k === 'back') quit() }, draw(g) {
    rect(g, K, 0, 0, VW, VH); const v = ROW[i], ok = !i || has(v), w = 176, h = 77; if (!Tale.c) Tale.c = mk(VW, VH); const q = Tale.c.getContext('2d'); if (!i) titleArt(q, T, 1); else if (ok) FILM.S[v](q, T, v === 10 ? 4 : 1, T % 240);
    rect(g, W_, 71, 33, w + 2, 100); if (ok) g.drawImage(Tale.c, 72, i ? 14 : 62, w, 98, 72, 34, w, 98); else { rect(g, K, 72, 34, w, 98); text(g, '？', 160, 67, D_, { a: .5, z: 2 }) }
    text(g, '帖のいわれ　' + (i + 1) + '/' + N, 12, 6, W_); rect(g, R_, 0, 26, VW, 2); backMark(g, quit); text(g, '◀', 26, 74, R_); text(g, '▶', 294, 74, R_, { a: 1 }); hit(0, 30, 70, 106, () => turn(-1)); hit(250, 30, 70, 106, () => turn(1)); hit(72, 34, w, 142, open);
    text(g, !i ? done < 10 ? '斬刀帖の　はじまり' : 'はじまりと　親玉の言葉' : ok ? (v < 10 ? '師匠の思い出　' : '') + OMOI[v][0] : '？？？', 160, 137, W_, { a: .5 }); text(g, ok ? TOUCH ? '押すと　見られる。' : '決定で　見る。' : v === 10 ? '九十人目に　会うと　見られる。' : fullName((v + 1) * 10) + 'を　倒すと　見られる。', 160, 157, L_, { a: .5 });
  } };
}
/* 帖のいわれ: the opening again, and whatever the fallen have told so far */
const Lore = done => { const list = PROLOGUE.slice(), n0 = list.length; for (let k = 0; k < Math.floor(done / 10); k++) LAST[k].forEach((q, i) => list.push(i ? q : [CHIEF[k], ...q])); return pages(list, () => go(Tale(done)), (g, p) => p < n0 ? openArt(g, p) : discB(g, R_, 160, 214, 74)) };
/* the last words of a tenth opponent */
function farewell(n, then) {
  const f = foeAt(n), id = FOES[f.type].id;
  go(pages(LAST[n / 10 - 1], then, (g, p) => { discB(g, R_, 160, 196, 74); const him = n === 90, s = him ? sprite('ronin', 'kneel0', 0, -1, 0, 1, 0, PLAIN) : sprite(id, 'kneel0', 0, -1, f.rank, 0); if (n === 50 && p || n === 90 && p > 3) return; g.drawImage(s.c, 160 - s.ox, standY(s, LAST[n / 10 - 1][p].length) - s.oy) }));
}
/* 師匠の思い出: [title, pairs of lines]. One after each chief, the first time only; 帖のいわれ keeps them */
const OMOI = [
  ['棒のない戸', [['師匠と、兄弟子と、おれ。', '三人で暮らしたころの話だ。'], ['冬でも、師匠は戸を閉めなかった。', '二人で、寒い寒いとふるえた。'], ['「閉めたら、だれも入れんだろう。」', '困った人を、いつでも入れる家だった。'], ['師匠が斬られた、あの夜も、', '戸は開いたままだった。']]],
  ['柿の皮一枚', [['師匠に初めて習った稽古。', '柿の皮だけを斬って、刀を止める。'], ['おれは、何度やってもまっ二つ。', '斬った柿は、師匠が食べた。'], ['兄弟子は、ぴたりと止めた。', '師匠は、うれしそうに笑った。'], ['「斬るのは、だれでもできる。', '止められる者が、強いのだ。」']]],
  ['下手な歌', [['師匠は、毎晩歌を歌った。', '斬刀帖をしまった、棚の前で。'], ['ひどく下手だった。', '兄弟子は、笑いすぎて泣いた。'], ['「師匠、もうやめてください。」', '「そのうちな。」'], ['なぜ、毎晩歌うのか。', '聞いても、教えてくれなかった。']]],
  ['前の背中', [['「お前と同じ構えの男」。', 'おれの構えは、兄弟子のまねだ。'], ['毎日、その背中を見て覚えた。', '悪い癖まで、同じになった。'], ['師匠は笑った。「お前たちは、', 'どちらが影か分からんな。」']]],
  ['手をつく', [['ある日、家の銭がなくなった。', '「盗んだのは、お前か。」'], ['「こいつは、盗みません。」', '兄弟子だけが、かばってくれた。'], ['銭は、師匠の袖の中にあった。', '師匠の思いちがいだった。'], ['「疑って、すまなかった。」', '師匠は、土に手をついた。'], ['お澄にも、罪はなかった。', 'もう、あやまる事もできない。']]],
  ['三つ目のおわん', [['三人で食べる朝ごはん。', 'おわんは、いつも三つ。'], ['ある朝、兄弟子がいなくなった。', 'それでも師匠は、三つよそった。'], ['「そのうち、帰る。」', '冷めないように、布をかけた。'], ['夜になっても、帰らなかった。', '冷めた汁は、師匠が飲んだ。']]],
  ['歌のない夜', [['兄弟子がいなくなる、少し前。', '師匠が熱を出して、寝こんだ。'], ['師匠の歌が聞こえない夜。', '斬刀帖の番は、兄弟子が代わった。'], ['夜ふけに、だれかと話す声がした。', '部屋には、兄弟子しかいない。'], ['朝、兄弟子は別人のようだった。', '何日かして、家を出ていった。']]],
  ['歌の訳', [['師匠が、毎晩歌っていた訳。', 'それが、やっと分かった。'], ['帖の中から、黒鋼の声がする。', '聞いた者の心を、あやつる声だ。'], ['師匠は、歌でその声を消していた。', '弟子に聞かせないためだった。'], ['では、歌のなかったあの夜は。', '兄弟子は、何を聞いたのか。']]],
  ['団子を三本', [['師匠が斬られた日の夕方。', '「団子を三本、買ってこい。」'], ['なぜ三本かと聞くと、笑った。', '「今夜、あいつが帰ってくる。」'], ['師匠は、斬られると知っていた。', 'おれを逃がし、一人で待った。'], ['二枚の命の札は、赤い布に包み、', 'おれの寝床に残してあった。']]],
  ['大きな笠', [['親も家もない、子どもだった。', '雨の日に、師匠が見つけてくれた。'], ['師匠は、自分の笠をかぶせてくれた。', '大きくて、前が見えなかった。'], ['「そのうち、ちょうどよくなる。」', '師匠は、ぬれながら歌っていた。'], ['あの笠を、今もかぶっている。', 'もう、前がよく見える。']]],
  /* not a memory: what the elder pupil says before the ninetieth duel */
  ['兄弟子の答え', [['「師匠を斬ったのは、お前か。」', '「ああ。俺だ。」'], ['あの夜、斬刀帖の中から', '黒鋼が話しかけてきた。'], ['「師匠が死んだら、次は', '弟弟子が帖に命を取られる。」'], ['「だが、今　師匠を斬れば', '帖は消え、弟弟子は助かる。」'], ['お前を死なせたくなくて、', '俺は師匠に刀を向けた。'], ['親のように育ててくれた人だ。', '斬りたくなくて、涙が出た。'], ['師匠の刀の方が速かった。', 'だが、俺の首の前で止まった。'], ['「弟子は斬れん。」', '師匠は、自分の刀を捨てた。'], ['黒鋼が「斬れ」と言った。', '俺は、刀を止められなかった。'], ['黒鋼の話は、全部うそだった。', '帖が開き、悪人が町へ逃げた。'], ['「俺の体は、もう影に取られた。', '頼む。俺を斬ってくれ。」']]],
];
/* what is heard: [film, pair (-1: any), first frame, every so many frames (0: once), sound, number] */
const OMOI_FX = [[0, -1, 20, 210, 'wind'], [0, 2, 40, 0, 'step'], [0, 2, 62, 0, 'step'], [0, 3, 70, 60, 'step'], [1, 1, 28, 80, 'swing'], [1, 1, 30, 80, 'pori'], [1, 2, 44, 0, 'swing'], [1, 2, 50, 0, 'glint'], [3, -1, 52, 84, 'swing'], [4, 1, 10, 0, 'step'], [4, 2, 50, 0, 'coin'], [4, 3, 24, 0, 'fall'], [4, 3, 70, 0, 'stamp'], [4, 4, 0, 0, 'wind'], [5, 1, 80, 0, 'step'], [5, 2, 54, 0, 'step'], [5, 3, 90, 0, 'step'], [6, 0, 40, 160, 'bell'], [6, 1, 74, 0, 'door'], [6, 2, 40, 130, 'hum'], [6, 3, 20, 0, 'door'], [7, 1, 4, 130, 'hum'], [7, 3, 40, 130, 'hum'], [8, 2, 10, 50, 'step'], [8, 3, 40, 0, 'move'], [9, -1, 0, 46, 'rain'], [9, 3, 14, 0, 'taiko'], [10, 0, 10, 0, 'wind'], [10, 1, 20, 130, 'hum'], [10, 2, 10, 130, 'hum'], [10, 2, 40, 0, 'chain'], [10, 3, 10, 130, 'hum'], [10, 4, 14, 0, 'step'], [10, 6, 26, 0, 'swing'], [10, 6, 34, 0, 'glint'], [10, 7, 62, 0, 'chain'], [10, 8, 10, 0, 'hum'], [10, 8, 96, 0, 'cut'], [10, 8, 122, 0, 'fall'], [10, 9, 10, 0, 'smash'], [10, 9, 16, 34, 'taiko'], [10, 10, 10, 90, 'hum']];
/* his song: the tune of the title, never quite on the note */
const UTA = [12, 8, 7, 5, 7, 8, 7, 5, 1, 0, 0, 1, 5, 7, 8, 12, 13, 12, 8, 7, 5, 1, 0];
function Omoi(v, next) {
  const [title, list] = OMOI[v]; let p = 0, u = 0, t = 0, left = false, out = 0; const len = () => list[p].join('').length * 3 + 24, hold = () => len() + (v === 10 ? 100 : list.length > 3 ? 120 : 150) + (v === 9 && p === 3 ? 60 : 0), leave = () => { if (!left) { left = true; next() } }, turn = () => { if (p < list.length - 1) { p++; u = 0 } else if (!out) out = 1 };
  return { enter() { SND.music(v === 6 || v === 7 || v === 10 ? null : 'omoi'); if (!SAVE.omoi.includes(v)) { SAVE.omoi.push(v); save() } }, tick() {
    if (++t < 14 && t % 2 && list[t >> 1]) FILM.S[v]((Omoi.c = Omoi.c || mk(VW, VH)).getContext('2d'), 60, t >> 1, 60);      // painted while the screen is still black
    if (out) { if (++out > 34) leave(); return }
    for (const [a, b, at, each, s] of OMOI_FX) if (a === v && (b < 0 ? t : b === p ? u : -1) >= at && (((b < 0 ? t : u) - at) % (each || 1e9)) === 0) SND.play(s);
    if ((v === 2 && p < 3 || v === 7 && p % 2 === 0 || v === 9 && p === 2) && t % 26 === 14) SND.play('uta', UTA[Math.floor(t / 26) % UTA.length], Math.floor(t / 26));
    if (++u > hold()) turn();
  }, key(k) { if (k === 'back' || k === 'pause') { SND.play('no'); leave() } else if (t > 14 && !out) { SND.play('move'); if (u < len()) u = len(); else turn() } }, draw(g) {
    FILM.S[v](g, t, p, u); FILM.dark(g, Math.max(1 - t / 20, out / 30)); rect(g, K, 0, 0, VW, 14); rect(g, K, 0, VH - 40, VW, 40); if (t < 130 && !out) text(g, (v < 10 ? '師匠の思い出　' : '') + title, 160, 0, L_, { a: .5 });
    let n = Math.floor((u - 24) / 3); if (!out) list[p].forEach((s, k) => { text(g, s.slice(0, Math.max(0, n)), 160 - s.length * 8, 143 + k * 18, W_); n -= s.length }); text(g, 'SKIP', 314, 3, D_, { a: 1, f: EN }); hit(248, 0, 72, 34, () => { SND.play('no'); leave() });
  } };
}
/* two volumes have a sight of their own, for the eye only: the red moon, and the castle on fire */
const viewOf = n => n > 50 && n <= 60 ? { view: 'moon' } : n > 90 ? { view: 'fire', place: 'castle' } : { place: placeAt(n) };
/* a volume opens on its own land, seen in the dark */
const land = v => (g, p) => { g.drawImage(scene(VPLACE[v]), 0, 0); if (v === 5) { discB(g, K, 84, 44, 33); discB(g, R_, 84, 44, 31) } for (let y = 0; y < VH; y += 2) for (let x = y % 4 / 2; x < VW; x += 2) rect(g, K, x, y, 1, 1); rect(g, K, 0, 44, VW, 64); rect(g, D_, 0, 44, VW, 1); rect(g, D_, 0, 107, VW, 1) };
function newStory() { if (SAVE.name === null) { go(Naming(newStory, () => go(Home()))); return } SAVE.n = 1; if (!SAVE.cleared) { SAVE.omoi = []; SAVE.hab = blank() } save(); SND.music(null); if (SAVE.cleared) go(pages(AGAIN, () => battle(1), g => openArt(g, 5))); else battle(1) }      // the film before the title has told the rest
function battle(n) {
  const v = Math.floor((n - 1) / 10), V = VOLUMES[v];
  if ((n - 1) % 10 === 0 && battle.v !== n) { battle.v = n; SND.music(null); go(pages([[kan(v + 1) + 'の巻', V[0]], [V[1], V[2]], V[3]], () => battle(n), land(v))); return }
  if (n === 90 && !SAVE.omoi.includes(10)) { go(Omoi(10, () => battle(n))); return }
  if (n % 10 === 0 && battle.b !== n) { battle.b = n; const f = foeAt(n), id = FOES[f.type].id; SND.music(null); go(pages([[FOES[f.type].kin || FOES[family(f.type)].name, fullName(n)], BOAST[v]], () => battle(n), (g, p) => { discB(g, R_, 160, 196, 74); const s = sprite(id, p ? 'guard0' : 'idle0', Math.floor(T / 9) % 4, -1, f.rank), y = standY(s, 2, 34) - s.oy; if (BODY_OF[id].rim) { const k = sprite(id, p ? 'guard0' : 'idle0', Math.floor(T / 9) % 4, -1, 0, 0, 3); for (const [ax, ay] of [[-1, 0], [1, 0], [0, -1]]) g.drawImage(k.c, 160 - k.ox + ax, y + s.oy - k.oy + ay) } g.drawImage(s.c, 160 - s.ox, y) }, 34)); return }
  battle.v = battle.b = 0; go(Versus(n));
}
/* what he did: every villain met again has a crime of his own (ANEW in costume.js) */
const sinOf = (t, n) => FOES[t].id === 'osumi' && SAVE.beat.includes(t) ? '濡れ衣であった' : n && ANEW[n] ? ANEW[n][1] : CRIME[FOES[t].id];
const fullName = (n, f = foeAt(n)) => n % 10 === 0 ? CHIEF[n / 10 - 1] : ANEW[n] ? ANEW[n][0] : RANK[f.rank] + FOES[f.type].name;
function Versus(n, re) {
  const f = foeAt(n), F = FOES[f.type]; meet(f.type); const next = () => storyDuel(n, re); let left = false; const leave = () => { if (!left) { left = true; next() } };
  return { enter() { SND.music(null); SND.play('taiko') }, tick() { if (T === 40) SND.play('taiko'); if (T > 210) leave() }, key: k => k === 'back' ? go(Home()) : T > 14 && leave(), draw(g) {
    rect(g, K, 0, 0, VW, VH); polyB(g, R_, [[196, 26], [320, 26], [320, 126], [124, 126]]); const u = Math.min(1, T / 14), a = sprite('ronin', 'guard0', Math.floor(T / 9) % 4, 1, 0), b = sprite(lookOf(n), 'guard0', Math.floor(T / 9) % 4, -1, f.rank);
    const fy = 150 + ({ rokuro: 34, karakasa: 30, umibozu: 24, gantetsu: 26, soju: 14, gensai: 22, hakuzo: 38, shura: 22, enkai: 34, kurogane: 34, ittan: 42 }[F.id] || 0);      // the tall ones stand lower, so their heads stay in the picture
    g.save(); g.beginPath(); g.rect(0, 26, VW, 100); g.clip(); g.drawImage(a.c, 70 - (1 - u) * 160 - a.ox * 2, 140 - a.oy * 2, a.c.width * 2, a.c.height * 2);
    if (['oni', 'musha', 'neko', 'shinobi', 'kage', 'rokuro', 'karakasa', 'tsuchi', 'maihime', 'gensai', 'sayo', 'shura', 'enkai', 'soju', 'kurogane'].includes(F.id)) { const w = sprite(lookOf(n), 'guard0', Math.floor(T / 9) % 4, -1, 0, 0, 1); for (const [x, y] of [[-3, 0], [3, 0], [0, -3]]) g.drawImage(w.c, 250 + (1 - u) * 160 - b.ox * 2 + x, fy - b.oy * 2 + y, b.c.width * 2, b.c.height * 2) }
    g.drawImage(b.c, 250 + (1 - u) * 160 - b.ox * 2, fy - b.oy * 2, b.c.width * 2, b.c.height * 2); g.restore();
    rect(g, W_, 0, 25, VW, 1); rect(g, W_, 0, 126, VW, 1); text(g, '第' + kan(n) + '番', 8, 4, W_); text(g, kan(Math.floor((n - 1) / 10) + 1) + 'の巻　' + VOLUMES[Math.floor((n - 1) / 10)][0], 312, 4, L_, { a: 1 });
    const nm = fullName(n); text(g, nm, 160, 126, W_, { a: .5, z: nm.length > 9 ? 1 : 2 });
    const sin = sinOf(f.type, n); text(g, '罪', 160 - sin.length * 8 - 12, 161, R_); text(g, sin, 160 - sin.length * 8 + 12, 161, L_);
  } };
}
function duelScreen(d, music) { return { duel: d, menu: null, enter() { SND.music(music); arrows(d) }, hold: 0, tick() { if (this.menu && !d.rb) return; if (this.hold > 0) { this.hold--; return } d.tick(this.menu ? 0 : held); if (this.also) this.also() }, draw(g) { d.draw(g); if (this.hold > 0 && !this.menu) fude(g, kan(Math.ceil(this.hold / 24)), 160, 50, W_, { z: 3 }); if (this.menu && this.menu.page) this.menu.page(g); else if (this.menu) { frame(g, 84, this.menu.y - 11, 152, 22 + this.menu.items.length * this.menu.dy); this.menu.draw(g) } } } }
function pause() {
  const s = cur; if (!s || !s.duel || s.menu || nextScr || s.duel.done) return; SND.play('move'); if (s.pause) { s.menu = s.pause(); layout(); return }
  const items = [{ t: s.duel.rb ? '戦いにもどる' : 'つづける', go: () => { s.menu = null; if (!s.duel.rb && s.duel.S.phase === 'fight') s.hold = 72; layout() } }]; if (s.retry) items.push({ t: 'やり直す', go: s.retry }); if (s.next) items.push({ t: '次の手ほどきへ', go: s.next }); items.push({ t: s.duel.rb ? '対戦をやめる' : 'やめる', go: s.leave || (() => go(Home())) }); if (s.quit) items[items.length - 1].t = s.quit;
  s.menu = new Menu(items, { x: 104, y: TOUCH ? 58 : 46, w: 124, dy: 24, back: items[0].go }); layout();
}
/* 影 carries the player's own weapon */
const foeGear = (t, eq = SAVE.eq) => FOES[t].id === 'kage' ? [eq.slice(), eq.slice()] : null;
function foeP(t, lv, eq = SAVE.eq) { const p = foeParams(t, lv); if (FOES[t].id !== 'kage') return p; const { W = 0, rec, ...q } = GEAR[0].items[eq[0]].p; return fair({ ...p, ...q, W: p.W + W, rec: p.rec + (rec ? rec - 25 : 0) }) }
/* 本気: how a chief fights after losing a round */
const rageOf = (t, lv, o, past = null) => { const r = FOES[t].rage; if (!r) return o; const { dW = 0, dR = 0, ...P } = r.P; o.rage = { look: r.look, say: r.say, pb: fair({ ...o.pb, ...P, W: o.pb.W + dW, rec: o.pb.rec + dR }), brain: makeAI(t, lv, Math.random, r.ai, past) }; return o };
/* the first volumes forgive a little: 弾 stays open longer */
const kind = (p, n) => ({ ...p, dw: (p.dw || 10) + (n <= 10 ? 4 : n <= 20 ? 2 : 0) });
/* the temper of the volume and the habit of this one villain */
const moodOf = n => { const m = moodAt(n), q = ANEW[n] && ANEW[n][4]; if (!q) return m; const o = { ...m }; for (const k in q) o[k] = (o[k] || 0) + q[k]; return o };
/* re: chosen from 再戦, so it never moves the story on */
function storyDuel(n, re) {
  const f = foeAt(n), F = FOES[f.type], again = re || n < SAVE.n, see = watcher(), past = recall(SAVE.hab, n); let res = null;      // each opponent sees how the player fights, and the next one has heard of it
  const eyes = o => { for (const q of [o, o.rage]) if (q) { const ai = q.brain; q.brain = (S, i) => { see(S); return ai(S, i) } } return o };
  const settle = S => {      // kept the moment the last cut lands; the screens come later
    if (res) return; const won = S.w[0] > S.w[1], half = again ? 2 : 1; SAVE.hab = learn(SAVE.hab, see.n, won);
    if (won) { if (!again) { SAVE.n = n + 1; if (n === 100) { SAVE.cleared = true; pickN = 0 } } tea().full = 0; const pay = sweet(Math.ceil(payStory(n, S.w[1] === 0) / half)); SAVE.mon += pay; const it = tally(f.type, d), got = n === 10 && !SAVE.gift ? gift() : it && gained(it, f.type); save(); res = () => Stamp(n, pay, got, again) }
    else { tea().full = 0; const pay = Math.ceil(payLose(S.w[0]) / half); SAVE.mon += pay; save(); const why = S.w[1] > S.w[0] && d.why; res = () => Lost(n, why, pay, re) } };
  const d = new Duel(eyes(rageOf(f.type, f.lv, { looks: ['ronin', lookOf(n)], ranks: [0, f.rank], names: [ME(), fullName(n).length > 6 ? F.name : fullName(n)], place: SCENE_OF[F.id], ...viewOf(n), pa: kind(gearP(SAVE.eq, 24), n), pb: foeP(f.type, f.lv), gear: foeGear(f.type), skip: true, brain: makeAI(f.type, f.lv, Math.random, moodOf(n), past),
    onSet: settle, onOver: S => { settle(S); go(res()) } }, past)));
  const s = duelScreen(d, n % 10 === 0 ? F.id : n > 10 ? 'road' + Math.ceil(n / 10) : 'fight'); s.retry = () => storyDuel(n, re); s.leave = () => go(res ? res() : Home()); go(s);
}
function Stamp(n, pay = 0, got = null, again = false) {
  const v = Math.floor((n - 1) / 10) * 10; let left = false; const keep = !again && n % 10 === 0;      // a chief: 一徹 has a keepsake waiting
  const film = f => { const v = n / 10 - 1; SAVE.omoi.includes(v) ? f() : go(Omoi(v, f)) }, next = () => { if (left) return; left = true; if (again && n < 100) go(Resume()); else if (n >= 100) farewell(n, () => film(() => { SND.music('dawn'); go(pages(ending(), () => go(Credits), (g, p) => discB(g, R_, 160, 230 - p * 9, 74))) })); else if (n % 10 === 0) farewell(n, () => film(() => battle(n + 1))); else battle(n + 1) };
  return { enter() { SND.music(null) }, tick() { if (T === 34) SND.play('stamp'); if (T === 44) SND.play('win'); if (T === 100 && pay) SND.play('coin'); if (T > (keep && got ? 440 : got || keep ? 330 : 230)) next() }, key(k) { if (k === 'back') { SND.play('no'); go(Home()) } else if (T > 40) next() }, draw(g) {
    rect(g, K, 0, 0, VW, VH); fude(g, '斬刀帖', 160, 10, W_, { z: 2 }); cells(g, v, 10, T < 34 ? n - 1 : n, 10, 62, 30, 30); const x = 10 + (n - 1 - v) * 30 + 14, z = T < 34 ? 6 - T / 34 * 5 : 1; if (T < 34) fude(g, '斬', x, 76 - 9 * z, R_, { z: Math.max(1, Math.round(z)) }); else if (T < 40) for (let i = 0; i < 12; i++) rect(g, R_, x + Math.cos(i / 1.9) * (T - 26) * 3, 76 + Math.sin(i / 1.9) * (T - 26) * 3, 2, 2);
    if (T > 44) { text(g, fullName(n) + '　を封じた', 160, 104, W_, { a: .5 }); text(g, n < 100 ? '残り　' + (100 - n) + '人' : '百の名が　戻った', 160, 121, R_, { a: .5 }); const news = keep && (!got || T > 230) ? '一徹が　形見の飾りを　作っている' : got; if (news && T > 100) { rect(g, R_, 0, 42, VW, 18); text(g, news, 160, 42, W_, { a: .5 }) } if (T > 70) text(g, '＋' + pay + '文', 160, 139, W_, { a: .5 }); if (T % 40 < 26) text(g, '▼', 160, 160, W_, { a: .5 }) }
    if (TOUCH) backMark(g, () => go(Home()));
  } };
}
/* 策: first an answer to the way you fell, then the opponent's weak point, in turns; never two that contradict each other */
/* how you fell is certain for these: say that and nothing else. For the rest the two take turns */
const SURE = ['stag', 'feint', 'fool', 'two', 'short', 'let', 'haste', 'def', 'step', 'back', 'hop', 'dash', 'air'], CLASH = { late: ['gasha', 'kitsune', 'nyudo', 'jizo'], wind: ['kappa', 'ashigaru', 'rikishi'] };
function tipOf(id, e) {
  const own = NOTE[id][4], k = !e ? '' : ADVICE[e.how] ? e.how : ADVICE[e.why] ? e.why : e.why === 'guard' || e.why === 'gstun' ? 'late' : '', F = FOES.find(q => q.id === id), a = !k || k === 'brk' && F.P.heavy ? '' : ADVICE[k], kin = F.boss ? FOES[F.base].id : id;
  return !a || /back|hop/.test(k) && /退くな/.test(own) ? own : SURE.includes(k) || (CLASH[k] || []).includes(kin) || T % 320 < 160 ? a : own;
}
function drawTip(g, tip, y) { text(g, '策', 160 - tip.length * 8 - 12, y, R_); text(g, tip, 160 - tip.length * 8 + 12, y, W_) }
const reasonOf = (id, e) => BODY_OF[id].blunt ? whyOf(e).replace('斬られた', '打たれた').replace('続く刃に', '続く一撃に') : id === 'sayo' && e && e.air ? '狐火に　倒れた。' : whyOf(e);
const Lost = (n, e, pay = 0, re) => { const id = FOES[foeAt(n).type].id, why = reasonOf(id, e); const s = menuScreen(null, [{ t: 'もう一度　挑む', go: () => storyDuel(n, re) }, { t: '帖を閉じる', go: () => go(Home()) }], () => go(Home()), g => { const q = sprite('ronin', 'down0', 0, 1, 0); rect(g, D_, 0, 80, VW, 1); g.save(); g.beginPath(); g.rect(0, 0, VW, 83); g.clip(); g.drawImage(q.c, 160 - q.ox, 78 - q.oy); g.restore(); rect(g, R_, 150, 78, 52, 3); fude(g, '無念', 160, 14, R_, { z: 2 }); text(g, fullName(n) + '　に敗れた', 160, 84, L_, { a: .5 }); text(g, why, 160, 102, W_, { a: .5 }); drawTip(g, tipOf(id, e), 120); if (pay) text(g, '＋' + pay + '文', 8, 6, L_) }, { x: 102, y: 140, w: 128, dy: 19, wait: 40 }); s.enter = () => { SND.music(null); SND.play('lose') }; return s };
const Credits = { enter() { SND.music('dawn') }, draw(g) { rect(g, W_, 0, 0, VW, VH); discB(g, R_, 160, 96, 46); polyB(g, K, [[0, 150], [160, 138], [320, 150], [320, 180], [0, 180]]); const s = sprite('ronin', 'win1', Math.floor(T / 9) % 4, 1, 0); g.drawImage(s.c, 160 - s.ox, 140 - s.oy); text(g, '百鬼斬刀帖', 160, 8, K, { a: .5, z: 2 }); if (T > 90) text(g, '完', 160, 158, W_, { a: .5 }) }, key() { if (T > 60) go(Title) } };

/* ---------- 百人斬り: one cut each, two paper charms for the whole road ---------- */
const COMMON = FOES.map((f, i) => i).filter(i => !FOES[i].boss && !FOES[i].shop);
function streak(k, prev = -1, left = 2, same = 0) {
  if (prev < 0) { streak.run = [0, ME()]; streak.got = []; streak.b0 = SAVE.best; const t = tea(); if (streak.sweet = t.coin > 0) { t.coin--; save() } }
  const roll = () => COMMON[Math.floor(Math.random() * COMMON.length)]; let type = same ? prev : roll(); while (!same && (type === prev || (type === 5 || type === 11 || type === 16 || type === 20 || type === 22 || type === 35) && k < 5)) type = roll(); meet(type);
  const lv = Math.min(1, .05 + k / 45), F = FOES[type], rank = Math.min(9, Math.floor(k / 5));
  const d = new Duel({ looks: ['ronin', F.id], ranks: [0, rank], names: [ME(), F.name], place: SCENE_OF[F.id], pa: gearP(SAVE.eq, 24), pb: foeP(type, lv), gear: foeGear(type), skip: true, intro: prev < 0 ? undefined : 50, brain: makeAI(type, lv), need: 1, end: 132, plain: true, cards: left, label: () => (d.S.w[0] + k) + '人斬り', tally: true, onSet: S => { if (!S.w[0]) return; { const pay = payStreak(k + 1) - payStreak(k); SAVE.mon += streak.sweet ? Math.ceil(pay * 1.5) : pay } tea().full = 0; if (k + 1 > SAVE.best) SAVE.best = k + 1; ranked(k + 1); const it = tally(type, d); if (it) streak.got.push(it); save() },      // every single one is kept at once
    onOver: S => { if (S.w[0]) streak(k + 1, type, left); else if (!S.w[1]) streak(k, type, left, 1); else if (left > 1) streak(k, type, left - 1, 1); else go(StreakEnd(k, k > streak.b0, { id: F.id, e: S.lose === 0 ? d.why : null })) } });
  const s = duelScreen(d, k % 10 > 7 ? 'boss' : 'fight'); s.retry = () => streak(0); s.leave = () => { const c = k + d.S.w[0]; go(c ? StreakEnd(c, c > streak.b0) : StreakMenu()) }; go(s);
}
/* the ten best. The player's own runs stay on this machine; the others are swordsmen of the game, there to be overtaken */
const RIVALS = [[100, '師匠'], [72, '左近'], [50, '又兵衛'], [35, '小太郎'], [25, '千代'], [18, '弥助'], [12, '権六'], [8, 'お春'], [5, '新吉'], [3, '三太']];
SAVE.rank = Array.isArray(SAVE.rank) ? SAVE.rank.filter(q => Array.isArray(q) && Number.isInteger(q[0]) && q[0] > 0).map(q => [q[0], cleanName(q[1]) || '浪人']).slice(0, 10) : SAVE.best > 0 ? [[SAVE.best, ME()]] : [];
const ranked = k => { const r = streak.run; r[0] = k; SAVE.rank = [...SAVE.rank.filter(q => q !== r), r].sort((a, b) => b[0] - a[0]).slice(0, 10) };
const board = () => [...SAVE.rank.map(q => ({ k: q[0], name: q[1], me: q })), ...RIVALS.map(([k, name]) => ({ k, name }))].sort((a, b) => b.k - a.k || !!b.me - !!a.me).slice(0, 10);      // level with a rival: the player stands above
const place = (r = streak.run) => { const i = board().findIndex(q => q.me && q.me === r); return i < 0 ? 99 : i }, placeName = i => '第' + kan(i + 1) + '位';
const Ranks = () => { const back = () => { SND.play('no'); go(StreakMenu()) }; return { key(k) { if (k !== 'tap') back() }, draw(g) {
  rect(g, K, 0, 0, VW, VH); text(g, '百人斬り　順位表', 12, 6, W_); rect(g, R_, 0, 26, VW, 2); backMark(g, () => go(StreakMenu())); rect(g, D_, 160, 34, 1, 114);
  board().forEach((q, i) => { const x = i < 5 ? 10 : 170, y = 34 + i % 5 * 23, now = q.me && q.me === streak.run; if (now && T % 40 < 26) rect(g, R_, x - 6, y - 1, 154, 19); const c = q.me ? now && T % 40 < 26 ? W_ : R_ : i ? L_ : W_; text(g, kan(i + 1), x - 4, y, c); text(g, q.name, x + 18, y, c); text(g, q.k + '人', x + 146, y, c, { a: 1 }) });
  const b = SAVE.rank[0]; rect(g, D_, 0, 152, VW, 1); text(g, b ? 'あなたの最高　' + b[0] + '人' + (place(b) < 10 ? '　' + placeName(place(b)) : '') : 'あなたの記録は　まだ　ありません。', 160, 158, b ? W_ : L_, { a: .5 }) } } };
const STREAKHOW = ['一太刀で　勝負が決まる。', '勝つと　すぐに　次の敵が来る。', '進むほど　敵は　手ごわくなる。', '命の札は　終わりまで　二枚だけ。', '一枚破られても　同じ敵に挑み直せる。', '二枚とも　破られたら　終わり。', '斬った数だけ　文が　もらえる。', '赤い名が　あなたの記録。'];
const Rules = (title, lines, red, to) => { const back = () => { SND.play('no'); go(to()) }; return { key(k) { if (k !== 'tap') back() }, draw(g) { rect(g, K, 0, 0, VW, VH); text(g, title, 12, 6, W_); rect(g, R_, 0, 26, VW, 2); backMark(g, () => go(to())); lines.forEach((s, i) => text(g, s, 12, 33 + i * 18, i === red ? R_ : W_)) } } };
const StreakHow = () => Rules('百人斬りとは', STREAKHOW, 3, StreakMenu);
const StreakMenu = () => { const s = menuScreen('百人斬り', [{ t: '百人斬りを始める', go: () => streak(0) }, { t: '順位表を見る', go: () => { streak.run = null; go(Ranks()) } }, { t: '百人斬りとは', go: () => go(StreakHow()) }], () => go(Home()), (g, m) => {
  discB(g, R_, 250, 84, 34); const q = sprite('ronin', 'idle' + Math.floor(T / 26) % 2, Math.floor(T / 9) % 4, 1, 0, 0, 0, SAVE.eq); g.drawImage(q.c, 250 - q.ox, 124 - q.oy); rect(g, L_, 200, 125, 104, 1); text(g, SAVE.best ? '最高　' + SAVE.best + '人' : '記録なし', 252, 130, W_, { a: .5 });
  text(g, ['札二枚で　何人　斬れるか。', '強い者　上から　十人。', '決まりを　読む。'][m.sel], 12, 158, L_) }, { x: 24, y: 48, w: 156, dy: 29 }); s.enter = () => SND.music('title'); return s };
const StreakEnd = (k, rec, fell) => { const got = streak.got || [], s = menuScreen(null, [{ t: 'もう一度', go: () => streak(0) }, { t: '順位表', go: () => go(Ranks()) }], () => go(StreakMenu()), g => { swordField(g, k, !!fell); discB(g, R_, 160, got.length ? 54 : 50, got.length ? 33 : 38); if (got.length) { const nm = got.join('と'), w = nm.length > 6 ? got.length > 1 ? got.length + 'つの品' : '新しい品' : nm; text(g, w + 'を　六文屋が仕入れた', w.length > 3 ? 131 : 160, 2, W_, { a: .5, e: K }) } text(g, String(k), 160, 18, W_, { a: .5, z: 3, e: K }); text(g, '人斬り', 160, 64, W_, { a: .5, e: K }); if (fell) { text(g, reasonOf(fell.id, fell.e), 160, 106, W_, { a: .5 }); if (fell.e) drawTip(g, tipOf(fell.id, fell.e), 123) } text(g, (rec ? '新記録' : '最高　' + SAVE.best + '人') + '　＋' + payStreak(k) + '文' + (k && place() < 10 ? '　' + placeName(place()) : ''), 160, 88, rec ? R_ : L_, { a: .5 }) }, { x: 124, y: 142, w: 84, dy: 19, wait: 40 }); s.enter = () => { SND.music(null); SND.play(rec ? 'win' : 'lose') }; return s };

/* ---------- 今日の三番: the same three fights for everyone on the same day, with borrowed weapons ---------- */
const dayNo = () => { const n = new Date(); return n.getFullYear() * 10000 + (n.getMonth() + 1) * 100 + n.getDate() };
function today() {
  const d = dayNo(); if (!SAVE.day || SAVE.day.d !== d) SAVE.day = { d, done: [0, 0, 0] };
  let h = d; const r = k => { h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) % k }, used = [], arms = [], W = GEAR[0].items.length;
  const pool = FOES.map((f, i) => i).filter(i => i !== 17 && !FOES[i].boss && !FOES[i].shop), list = [0, 1, 2].map(i => { let p = r(pool.length); while (used.includes(p)) p = (p + 1) % pool.length; used.push(p); const foe = pool[p]; let w = r(W); while (arms.includes(w)) w = (w + 1) % W; arms.push(w); return { foe, w, rule: i, lv: .12 + i * .16 } }); return { list, done: SAVE.day.done };
}
const RULE = ['勝てばよい', '一度も　斬られずに勝つ', '弾いて　斬って勝つ'];
const Daily = () => { const D = today(), s = menuScreen('今日の三番', D.list.map((q, i) => ({ t: () => GEAR[0].items[q.w].name + 'で　' + FOES[q.foe].name, go: () => dailyDuel(i) })), () => go(Home()), g => { D.list.forEach((q, i) => { const y = 38 + i * 40; rect(g, D.done[i] ? R_ : D_, 12, y, 26, 34); text(g, D.done[i] ? '済' : kan(i + 1), 17, y + 9, W_); text(g, RULE[q.rule], 52, y + 18, L_) }); text(g, '武器は借り物。一番ごとに四十文', 12, 160, L_); text(g, '七日で褒美　' + Math.min(7, SAVE.days) + '/7', 176, 6, SAVE.days >= 7 ? R_ : L_, { a: .5 }) }, { x: 52, y: 36, w: 200, dy: 40 }); s.enter = () => SND.music('title'); return s };
function dailyDuel(i) {
  const D = today(), q = D.list[i], F = FOES[q.foe], eq = [q.w, ...SAVE.eq.slice(1)]; meet(q.foe);
  const d = new Duel({ looks: ['ronin', F.id], ranks: [0, i * 2], names: [ME(), F.name], place: SCENE_OF[F.id], gear: [eq, null], pa: kind(gearP(eq, 24), 10), pb: foeParams(q.foe, q.lv), skip: true, brain: makeAI(q.foe, q.lv), onSet: S => settle(S), onOver: S => { settle(S); go(res) } });
  let res = null; const settle = S => { if (res) return;
    const won = S.w[0] > S.w[1], ok = won && (q.rule === 0 || q.rule === 1 && !d.hurt || q.rule === 2 && d.rip > 0); let pay = 0, gift = false; const got = won ? tally(q.foe, d) : null;
    if (ok && !SAVE.day.done[i]) { SAVE.day.done[i] = 1; tea().full = 0; pay = sweet(40); SAVE.mon += pay; if (SAVE.day.done.every(Boolean)) { SAVE.days++; if (SAVE.days === 7) { SAVE.own[4].push(10); gift = true } } save() }
    const s = menuScreen(null, [{ t: ok ? '次をえらぶ' : 'もう一度', go: () => ok ? go(Daily()) : dailyDuel(i) }, { t: 'やめる', go: () => go(Home()) }], () => go(Daily()), g => { fude(g, ok ? '達成' : won ? '惜しい' : '無念', 160, 18, ok ? R_ : W_, { z: 3 }); text(g, ok ? pay ? '＋四十文' : '今日の分は　達成ずみ' : won ? RULE[q.rule] + '　とはいかず' : reasonOf(F.id, d.why), 160, 76, W_, { a: .5 }); if (gift) text(g, '七夜の首巻を　授かった', 160, 98, R_, { a: .5 }); else if (got) text(g, got + 'を　六文屋が仕入れた', 160, 98, R_, { a: .5 }); else if (!won) drawTip(g, tipOf(F.id, d.why), 98) }, { x: 110, y: 126, w: 104, dy: 24, wait: 40 });
    s.enter = () => { SND.music(null); SND.play(ok ? 'win' : 'lose') }; res = s };
  const s = duelScreen(d, 'fight'); s.retry = () => dailyDuel(i); s.leave = () => go(res || Daily()); go(s);
}

/* ---------- practice ---------- */
const near = (S, i) => Math.abs(S.f[0].x - S.f[1].x) < 48;
const slasher = (gap = 46) => { let c = 0; return (S, i) => { const f = S.f[i]; if (S.phase !== 'fight' || f.st !== 'idle') { c = 0; return 0 } if (!near(S)) return f.dir > 0 ? 2 : 1; return ++c > gap && c < gap + 3 ? 4 : 0 } };
/* in practice only: say so when a swing fell short */
const missNote = d => { let sid = 0, was = '', early = 0; return () => { const f = d.S.f[0], o = d.S.f[1]; if (was === 'def' && f.st === 'dead') d.say(early > 1 ? '早い　光ってから' : '早い　ひと呼吸おけ', f.x, 74, W_, 70); was = f.st; if (f.sid === sid) return; sid = f.sid; if (f.st === 'def') early = o.st === 'wind' && o.w - o.fr <= Math.min(o.P.gl, o.w - 2) ? 1 : 2; if (f.st === 'rec' && !f.hit && d.S.phase === 'fight') d.say(Math.abs(d.S.f[1].x - f.x) > f.P.reach ? '遠い' : '外れ', f.x, 74, W_, 50) } };
/* a partner who knocks every cut away and answers at once: the only way out is to 弾 again */
const answerer = () => { let sid = -1, t = 0; return (S, i) => { const f = S.f[i], o = S.f[1 - i]; if (S.phase !== 'fight') { t = 0; return 0 } if (o.st === 'wind' && o.sid !== sid && o.w - o.fr <= 4) { sid = o.sid; return 16 } if (f.st === 'parry') { t = 4; return 0 } if (t > 0 && f.st === 'idle') { t--; return t === 2 ? 4 : 0 } return 0 } };
const LESSONS = [
  { name: '素早く動く', say: ['前へ二度押すと　踏み込む。', '後ろへ二度で　飛び退く。'], tip: n => n > 2 ? keyName('fwd') + keyName('fwd') + ' 二度押しで　踏み込む' : keyName('back') + keyName('back') + ' 二度押しで　飛び退く', need: 4, brain: () => () => 0, ok: (e, m, n) => e.k === (n > 2 ? 'dash' : 'hop') },
  { name: '詰めて斬る', say: ['斬れる所まで　間合いを詰めて', '一太刀で　仕留めろ。'], tip: () => keyName('fwd') + 'で近づき　' + keyName('cut') + 'で斬る', need: 2, brain: () => () => 0, ok: (e, m) => e.k === 'kill' && e.i === 0 },
  { name: '守って斬る', say: ['守れば　斬られない。', '受けた後の隙を　すぐに斬れ。'], tip: () => keyName('guard') + 'で受けて　すぐ' + keyName('cut'), need: 2, brain: () => slasher(), ok: (e, m) => e.k === 'kill' && e.i === 0 && m.t - m.block < 100 },
  { name: '弾く', say: ['刀の光を　見てから弾け。', '赤い光は　守れない。弾け。'], tip: n => (n > 2 ? '光を見てから　' : TOUCH ? '赤い光は守れない　' : '赤い光は守れない　弾け　') + keyName('parry'), need: 4, red: 2, brain: () => slasher(), ok: e => e.k === 'deflect' && e.i === 0 },
  { name: '弾いて斬る', say: ['弾いた直後の一撃は　速い。', '一歩寄って　すぐに斬れ。'], tip: () => keyName('parry') + 'で弾いて　すぐ' + keyName('cut'), need: 2, brain: () => slasher(), ok: (e, m) => e.k === 'kill' && e.i === 0 && m.t - m.deflect < 90 },
  { name: '弾き返す', say: ['斬っても　弾かれる事がある。', '相手の返しを　もう一度弾け。'], tip: () => '近づいて' + keyName('cut') + '　弾かれたら　すぐ' + keyName('parry'), need: 3, brain: () => answerer(), ok: e => e.k === 'deflect' && e.i === 0 && e.n > 1 },
  { name: '崩す', say: ['守ってばかりの相手には', '体ごと　ぶつかれ。'], tip: () => keyName('fwd') + '押し続けて　ぶつかり　' + keyName('cut'), need: 2, brain: () => S => S.phase === 'fight' ? 8 : 0, ok: (e, m) => e.k === 'kill' && e.i === 0 && m.t - m.bash < 90 },
  { name: '寸止め', say: ['振り上げてすぐ守ると　寸止め。', '早まった弾きを　斬れ。'], tip: () => keyName('cut') + '→すぐ' + keyName('guard') + '→もう一度' + keyName('cut'), need: 2, brain: () => (S, i) => { const o = S.f[1 - i], f = S.f[i]; return S.phase === 'fight' && f.st === 'idle' && o.st === 'wind' && o.w > 18 && o.fr >= 9 && o.fr < 12 ? 16 : 0 }, ok: (e, m) => e.k === 'kill' && e.i === 0 && m.t - m.feint < 90 },
];
const Practice = () => menuScreen('手ほどき', LESSONS.map((l, i) => ({ t: kan(i + 1) + '　' + l.name, go: () => { lesson.home = 0; lesson(i) } })), () => go(Settings()), g => { text(g, '読み合い', 216, 34, R_); ['斬は詰に勝つ', '詰は守に勝つ', '弾は斬に勝つ', '寸止めは', '弾に勝つ'].forEach((s, i) => text(g, s, 216, 56 + i * 20 + (i > 2 ? 6 : 0), W_)) }, { x: 20, y: 31, w: 170, dy: 18 });
function lesson(i) {
  const L = LESSONS[i], m = { t: 0, block: -999, deflect: -999, bash: -999, feint: -999 }; let left = L.need, end = 0;
  go(pages([['其の' + kan(i + 1), L.name], L.say], () => {
    const d = new Duel({ looks: ['ronin', 'nobushi'], names: [ME(), '稽古相手'], place: 'dojo', gear: [[0, ...SAVE.eq.slice(1)], null], pa: { dw: 14 }, pb: { W: 40, rec: 38, gl: 22 }, brain: L.brain(), endless: true, timed: false, end: 108, drill: 1, label: () => 'あと' + kan(Math.max(0, left)), tip: () => end ? '会得した' : L.tip(left), onEvent: e => seen(e) });
    let sid = 0; const seen = e => { if (e.k === 'deflect') m.deflect = m.t; if (e.k === 'bash') m.bash = m.t; if (e.k === 'block' && e.i === 0) m.block = m.t; if (i === 2 && left > 0 && e.k === 'deflect' && e.i === 0) d.say('それは弾き。守って受けよ', 160, 74, W_, 80); if (left > 0 && L.ok(e, m, left)) { if (--left === 0) end = 1; else if (left === L.red) { d.S.pb = { ...d.S.pb, heavy: 1, sm: 0 }; d.S.f[1].P = { ...d.S.f[1].P, heavy: 1, sm: 0 } } else if (e.k === 'dash' || e.k === 'hop') SND.play('coin') } };
    const missed = missNote(d), s = duelScreen(d, null); s.also = () => { m.t++; const f = d.S.f[0]; if (f.st === 'feint') m.feint = m.t; if (f.sid !== sid) { sid = f.sid; if (f.st === 'dash' || f.st === 'hop') seen({ k: f.st }) } missed(); if (end && ++end === 96) { SND.play('win') } if (end === 170) { if (i + 1 < LESSONS.length) lesson(i + 1); else go(menuScreen('皆伝', [{ t: '勝ち抜き戦へ', go: story }, { t: '目次へ', go: () => go(Home()) }], () => go(Home()), g => text(g, '八つの手ほどきを　終えた。', 40, 54, W_), { x: 40, y: 96, w: 170, dy: 26 })) } };
    s.leave = () => go(lesson.home ? Home() : Practice()); s.retry = () => lesson(i); if (i + 1 < LESSONS.length) s.next = () => lesson(i + 1); go(s);
  }));
}
/* 自由稽古: any foe already met in its own right, for as long as one likes. Everything about it can be changed from the pause screen.
   w: the weapon in hand (only here; what is worn elsewhere stays), form: 1 = 本気, way: what the partner does, slow: half the pace */
const free = { type: 0, lv: 0, w: 0, form: 0, way: 0, slow: 0 };
const FREEWAYS = [['ふつう', '相手は　本番と　同じに　戦う。'], ['動かない', '相手は　立っているだけ。'], ['守るだけ', '相手は　守りを　固めるだけ。'], ['斬るだけ', '同じ間で　斬ってくる。弾く稽古に。'], ['弾き返す', '斬ると　必ず　弾き返してくる。']];
const freeMind = [null, () => () => 0, () => S => S.phase === 'fight' ? 8 : 0, () => slasher(), () => answerer()];
const freeRow = (name, n, now, turn, more) => ({ t: () => name + '　◀ ' + wide(now(), n) + ' ▶', adj: turn, go: () => turn(1), more });
const freeWho = d => { const n = FOES.length; do free.type = (free.type + d + n) % n; while (FOES[free.type].boss && !SAVE.beat.includes(free.type) || FOES[free.type].shop && !(FOES[free.type].id in SAVE.staff)); free.form = 0 };
const freeLv = d => { free.lv = (free.lv + d + 4) % 4 };
const freeRows = n => [freeRow('相手', n, () => FOES[free.type].name, freeWho, () => TRAIT[FOES[free.type].id]), freeRow('強さ', n, () => ['弱い', 'ふつう', '強い', '極み'][free.lv], freeLv, () => '強いほど　読みが　するどい。')];
const freeFoe = g => { const F = FOES[free.type], r = F.rage, q = sprite(free.form && r && r.look || F.id, 'guard0', Math.floor(T / 9) % 4, -1, 0); g.drawImage(q.c, 268 - q.ox, 150 - q.oy) };
function freeDuel(w) {
  const lv = [0, .35, .7, 1][free.lv], F = FOES[free.type], eq = SAVE.eq.slice(); eq[0] = free.w; meet(free.type);
  const o = rageOf(free.type, lv, { looks: ['ronin', F.id], ranks: [0, [0, 3, 6, 9][free.lv]], names: [ME(), F.name], place: SCENE_OF[F.id], pa: gearP(eq, 24), pb: foeP(free.type, lv, eq), gear: foeGear(free.type, eq) || [eq, null], skip: true, brain: makeAI(free.type, lv), soft: F.shop, endless: true, timed: false, end: 120, label: () => d.S.w[0] + ' - ' + d.S.w[1] });
  const r = o.rage, hot = r && free.form; delete o.rage; if (hot) { o.pb = r.pb; o.brain = r.brain; if (r.look) o.looks[1] = r.look } if (free.way) o.brain = freeMind[free.way]();
  const d = new Duel(o); if (w) d.S.w = w.slice(); const s = duelScreen(d, F.rage ? F.shop ? 'sayo' : F.id : 'fight'), enter = s.enter, tick = s.tick; let kept = 0;
  s.enter = () => { enter.call(s); if (hot) SND.fury() }; s.also = missNote(d);
  s.tick = () => { if (free.slow && !s.menu) { if (T % 2) { kept |= held; return } held |= kept; kept = 0 } tick.call(s) };      // half the pace: a tap that falls between two frames is not lost
  s.pause = () => {
    const was = () => [free.type, free.lv, free.w, free.form, free.way].join(), old = was(), foe = free.type, on = () => { if (was() !== old) return go(freeDuel(free.type === foe ? d.S.w : 0)); s.menu = null; if (d.S.phase === 'fight') s.hold = 72; layout() };
    const arm = q => { const own = GEAR[0].items.map((_, i) => i).filter(i => i === SAVE.eq[0] || SAVE.own[0].includes(i)); free.w = own[(own.indexOf(free.w) + q + own.length) % own.length] }, it = () => GEAR[0].items[free.w];
    const rows = freeRows(7), form = freeRow('姿　', 7, () => free.form ? '本気の姿' : 'はじめの姿', () => { if (FOES[free.type].rage) free.form ^= 1; else SND.play('no') }, () => '一本取られた後の　姿と　強さ。'), name = form.t;
    form.t = () => FOES[free.type].rage ? name() : '姿　　変わらない　相手'; form.off = () => !FOES[free.type].rage;
    const m = new Menu([{ t: 'つづける', go: on, more: () => was() === old ? '稽古の　続きに　もどる。' : '変えた内容で　始め直す。' }, freeRow('武器', 7, () => it().name, arm, () => it().up + '。' + it().down), rows[0], form, rows[1],
      freeRow('動き', 7, () => FREEWAYS[free.way][0], q => { free.way = (free.way + q + FREEWAYS.length) % FREEWAYS.length }, () => FREEWAYS[free.way][1]), freeRow('速さ', 7, () => free.slow ? 'ゆっくり' : 'ふつう', () => { free.slow ^= 1 }, () => '光を　見る目を　慣らすなら　ゆっくり。'),
      { t: 'はじめから', go: () => go(freeDuel(0)), more: () => '勝ち負けの数を　〇に　もどす。' }, { t: 'やめる', go: () => go(FreeSetup()), more: () => '相手を選ぶ画面へ　もどる。' }], { x: 14, y: 8, w: 214, dy: 16.4, back: on });
    m.page = g => { rect(g, K, 0, 0, VW, VH); freeFoe(g); m.draw(g); rect(g, R_, 0, 158, VW, 1); text(g, m.items[m.sel].more(), 12, 161, L_) };
    return m;
  };
  return s;
}
const FreeSetup = () => { Object.assign(free, { w: SAVE.eq[0], form: 0, way: 0, slow: 0 });
  return menuScreen('自由稽古', [...freeRows(5), { t: 'はじめる', go: () => go(freeDuel(0)) }], () => go(Home()), g => { freeFoe(g); text(g, '武器や　相手の姿は', 24, 118, L_); text(g, '一時停止の画面で　変わる。', 24, 135, L_); text(g, TRAIT[FOES[free.type].id], 12, 160, W_) }, { x: 24, y: 36, w: 190, dy: 25 }) };

/* ---------- online ---------- */
/* 段位: a hundred points a step. Beating someone higher is worth more; 入門 and 初段 never fall */
const DAN = ['入門', '初段', '二段', '三段', '四段', '五段', '六段', '七段', '八段', '九段', '十段'], danOf = p => Math.max(0, Math.min(10, Math.floor(p / 100) || 0));
const lim = (v, a, b) => Math.max(a, Math.min(b, v));
function rankUp(won, foe, cpu) { const me = danOf(SAVE.dp), d = !won ? 0 : won > 0 ? cpu ? lim(20 + 5 * (foe - me), 10, 30) : lim(30 + 10 * (foe - me), 10, 60) : me < 2 ? 0 : -lim(20 + 10 * (me - foe), 5, 40); const p = lim(SAVE.dp + d, me ? 100 : 0, 1099), got = p - SAVE.dp; SAVE.dp = p; save(); return got }
/* 門弟: the pupils of the 道場 (CPU), who stand in when nobody else is waiting. A blade is never faster for a higher 段: what grows is how well they read
   and how seldom they are late. Measured over 260 bouts each, a practised player wins 91% at 入門 and 57% at 十段, a beginner 72% and 14% */
const PUPILS = ['平助', '源太', '甚八', '佐吉', '伊織', '宗次', '勘助', '喜市', '辰五郎', '清四郎', '文吉', '六蔵'], SECT = '門弟';
const pupilAt = k => ({ lv: k < 6 ? k * .12 : .6 + (k - 5) * .15, miss: Math.max(0, .6 - .1 * k), slow: Math.max(0, Math.round(16 - 2 * k)) });
const sleepy = (b, m) => { if (!m) return b; let was = 0, drop = 0; return (S, i) => { const v = b(S, i) | 0, n = v & (SIM.D | SIM.A); if (n && !was) drop = Math.random() < (n & SIM.D ? m : m * .5) ? n : 0; was = n; return drop ? v & ~drop : v } };
const any = a => a[Math.floor(Math.random() * a.length)];
const points = (g, got, y) => { const up = danOf(SAVE.dp) > danOf(SAVE.dp - got); text(g, DAN[danOf(SAVE.dp)] + (up ? 'に　上がった！　' : '　') + SAVE.dp + '点' + (got ? '（' + (got > 0 ? '＋' : '－') + Math.abs(got) + '）' : ''), 160, y, up ? R_ : L_, { a: .5 }) };
function pupil() {
  netOff(); const foe = lim(danOf(SAVE.dp) + any([-1, 0, 0, 1]), 0, 10), q = pupilAt(foe), W = GEAR[0].items, w = Math.floor(Math.random() * W.length), t = W[w].foe, type = t !== undefined && !FOES[t].boss ? t : 0;
  let name = any(PUPILS); while (name === pupil.last) name = any(PUPILS); pupil.last = name;
  const eq = [w, any([1, 4, 5, 9]), any([0, 1, 3, 4, 5]), any([0, 1, 3, 4]), any([2, 8, 9]), any([0, 2, 5, 7]), 0, 0, 0, 0, 0]; eq.other = 1; eq.sew = UNSEWN; eq.shape = 0; eq.charm = 0;
  const pa = gearP(SAVE.eq, 26), pb = gearP(eq, 26 + q.slow); pb.rec = (pb.rec || 25) + Math.round(q.slow * .6);
  let res = null; const settle = S => { if (res) return res; const won = S.w[0] - S.w[1], pay = won > 0 ? 20 : 5; SAVE.mon += pay; return res = [won, pay, rankUp(won, foe, 1)] };
  const d = new Duel({ looks: ['ronin', 'ronin'], alt: [false, looksOf(SAVE.eq) + SEW(SAVE.eq) === looksOf(eq) + SEW(eq)], names: [ME(), SECT + '　' + name], dans: [DAN[danOf(SAVE.dp)], DAN[foe]], place: any(['waste', 'bamboo', 'torii', 'grave', 'river', 'castle']), gear: [SAVE.eq.slice(), eq], pa, pb: fair(pb), intro: 264, vs: 1, brain: sleepy(makeAI(type, q.lv), q.miss), onSet: settle, onOver: S => go(After(S, settle(S))) });
  const s = duelScreen(d, 'fight'); s.quit = 'やめる（負け）'; s.leave = () => { if (!res) { res = 1; rankUp(-1, foe, 1) } go(NetMenu()) }; go(s);
  function After(S, [won, pay, got]) {
    const s = menuScreen(null, [{ t: '次の試合', go: seek }, { t: 'ふり返り', go: () => go(Review(s, S, 0)) }, { t: 'やめる', go: () => go(NetMenu()) }], () => go(NetMenu()), g => {
      fude(g, won > 0 ? '勝ち' : won ? '負け' : '引き分け', 160, 4, won > 0 ? R_ : L_, { z: 3 }); text(g, S.w[0] + ' - ' + S.w[1] + '　＋' + pay + '文', 160, 54, W_, { a: .5 }); points(g, got, 72) }, { x: 86, y: 94, w: 160, dy: 22 });
    let first = true; s.enter = () => { if (first) { first = false; SND.music(null); SND.play(won > 0 ? 'win' : 'lose') } }; return s;
  }
}
const HOW = { def: '弾き損じ', wind: '振り上げ', rec: '空振り', stag: '弾かれた隙', brk: '崩れた隙', bind: '縛られた隙', dash: '踏み込み', hop: '飛び退き', feint: '寸止め', act: '振り終わり' };
const LEARN = { def: '弾きは　光を見てから。', wind: '遠くで振るな。先に斬られる。', rec: '届く間合いで　振れ。', stag: '寸止めで　弾きを誘え。', brk: '守り続けず　弾きも混ぜよ。', bind: '守り続けず　弾きも混ぜよ。', dash: '踏み込みを　待たれている。', hop: '退くより　弾け。', feint: '寸止めを　読まれている。', walk: '歩いて寄る所を　狙われた。', idle: '迷ったら　弾け。', air: '離れたら　弾く用意を。' };
const howOf = e => e.air ? 'air' : HOW[e.why] ? e.why : e.mv ? 'walk' : 'idle';
const NET = { id: 'p' + Math.random().toString(36).slice(2, 10), link: null, lobby: null };
function netOff() { for (const k of ['link', 'lobby']) if (NET[k]) { NET[k].close(); NET[k] = null } }
addEventListener('pagehide', netOff);
const DANHOW = ['先に　二本取れば　勝ち。', '十秒　ほかの人を　さがす。', '段位の近い　門弟が　出てくる。', '勝てば　点が増え　負ければ減る。', '百点ごとに　段位が　一つ上がる。', '人に勝つと　点が　多くもらえる。', '合言葉の勝負では　点は動かない。'];
const NetMenu = () => { const s = menuScreen('昇段試合', [{ t: '試合を始める', go: seek }, { t: '合言葉を作る', go: () => join(String(Math.floor(1000 + Math.random() * 9000)), 'make') }, { t: '合言葉で入る', go: () => go(Keypad()) }, { t: '装備を変える', go: () => go(Outfit(() => go(NetMenu()))) }, { t: '昇段試合とは', go: () => go(Rules('昇段試合とは', DANHOW, 4, NetMenu)) }], () => go(Home()), (g, m) => {
  const q = sprite('ronin', 'idle' + Math.floor(T / 26) % 2, Math.floor(T / 9) % 4, -1, 0, 0, 0, SAVE.eq); g.drawImage(q.c, 254 - q.ox, 124 - q.oy); rect(g, L_, 206, 125, 96, 1); text(g, DAN[danOf(SAVE.dp)] + '　' + SAVE.dp + '点', 254, 130, W_, { a: .5 });
  text(g, ['勝って　段位を　上げる。', '四桁の合言葉を　友に伝える。', '友の合言葉を　入れる。', '武器と衣装を　整える。', '決まりを　読む。'][m.sel], 12, 158, L_) }, { x: 24, y: 36, w: 150, dy: 23 }); s.enter = () => { netOff(); SND.music('title') }; return s };
function Keypad() {
  let c = ''; const add = d => { if (c.length < 4) { c += d; SND.play('move'); if (c.length === 4) join(c, 'join') } }, del = () => { SND.play('no'); c.length ? c = c.slice(0, -1) : go(NetMenu()) };
  return { key(k) { if (/^\d$/.test(k)) add(k); else if (k === 'back') del() }, draw(g) { rect(g, K, 0, 0, VW, VH); text(g, '相手の合言葉を入れる', 12, 6, W_); rect(g, R_, 0, 26, VW, 2); text(g, (c + '____').slice(0, 4), 82, 78, W_, { a: .5, f: EN, z: 4 }); backMark(g, () => go(NetMenu()));
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '消', '0'].forEach((k, i) => { const x = 178 + (i % 3) * 46, y = 34 + Math.floor(i / 3) * 36; rect(g, W_, x, y, 42, 32); rect(g, K, x + 1, y + 1, 40, 30); text(g, k, x + 21, y + 6, W_, { a: .5 }); hit(x, y, 44, 34, () => k === '消' ? del() : add(k)) }) } };
}
function waitScreen(lines, tick) { const s = { tick, key(k) { if (k === 'back') go(NetMenu()) }, draw(g) { rect(g, K, 0, 0, VW, VH); text(g, '昇段試合', 12, 6, W_); rect(g, R_, 0, 26, VW, 2); lines().forEach(([t, y, c, o]) => text(g, t, 160, y, c, { a: .5, ...o })); for (let i = 0; i < 5; i++) rect(g, Math.floor(T / 12) % 5 === i ? R_ : D_, 136 + i * 10, 152, 6, 6); backMark(g, () => go(NetMenu())) } }; return s }
function seek() {
  netOff(); let picked = 0, c = 0; const again = 1200 + Math.floor(Math.random() * 600); const L = NET.lobby = new Link('lobby', NET.id, m => { if (picked || NET.lobby !== L) return; if (m.k === 'seek' && NET.id < m.id) { picked = 1; const code = 'r' + Math.random().toString(36).slice(2, 9); L.send({ k: 'pick', to: m.id, code }); join(code, 'any') } else if (m.k === 'pick' && typeof m.code === 'string' && /^r\w{3,12}$/.test(m.code)) { picked = 1; join(m.code, 'any') } });
  go(waitScreen(() => [['相手を　さがしています', 64, W_], ['いなければ　門弟が　相手をします。', 92, L_], ['あと　' + Math.max(1, Math.ceil((600 - c) / 60)), 118, W_]], () => { if (picked) return; if (c++ % 60 === 1) L.send({ k: 'seek' }); if (c >= 600 || c > 300 && !L.up) pupil() }));
}
/* how every round was decided, and one thing to try next time */
function Review(after, S, side) {
  const lost1 = {}; for (const e of S.log) if (e.i === 1 - side) { const k = howOf(e); lost1[k] = (lost1[k] || 0) + 1 } const worst = Object.keys(lost1).sort((a, b) => lost1[b] - lost1[a])[0];
  return { tick: () => after.tick && after.tick(), key(k) { if (k !== 'tap') go(after) }, draw(g) {
    rect(g, K, 0, 0, VW, VH); text(g, 'ふり返り', 12, 6, W_); rect(g, R_, 0, 26, VW, 2); backMark(g, () => go(after));
    S.log.slice(0, 6).forEach((e, i) => { const y = 36 + i * 24, win = e.i === side, k = howOf(e), n = HOW[k] || (k === 'walk' ? '歩み寄り' : '構え'); text(g, kan(i + 1), 12, y, L_); text(g, e.i < 0 ? '分' : win ? '勝' : '負', 34, y, win ? R_ : W_);
      text(g, e.i < 0 ? '日が暮れた' : k === 'air' ? (win ? 'クナイを　当てた' : 'クナイを　受けた') : (win ? '相手の' : '') + n + 'を　斬' + (win ? 'った' : 'られた'), 66, y, W_) });
    text(g, '弾き　あなた' + S.n[2 + side] + '/' + S.n[side] + '　相手' + S.n[3 - side] + '/' + S.n[1 - side], 12, 138, W_); text(g, '策', 12, 158, R_); text(g, worst ? LEARN[worst] : '札は　破られなかった。', 36, 158, W_) } };
}
function join(code, how) {      // how 'any': met in the lobby, so the 段位 is at stake. Friends who share a 合言葉 fight for nothing
  const stake = how === 'any';
  if (NET.lobby) { const l = NET.lobby; NET.lobby = null; setTimeout(() => l.close(), 1500) } if (NET.link) NET.link.close();
  const N = { peer: null, eq: PLAIN, dp: 0, m: -1, rb: null, last: 0, clock: 0, again: -1, mine: -1, gone: false, heard: false, scr: null };
  const L = NET.link = new Link(code, NET.id, m => {
    if (NET.link !== L || N.gone) return; if (!N.peer && m.k === 'hi') { N.peer = m.id } if (m.id !== N.peer) return; N.last = N.clock;
    if (m.k === 'hi') { if (N.m < 0) { N.eq = okGear(m.eq); N.eq.other = 1; N.eq.sew = N.eq[6] ? UNSEWN : okSew(m.sw); N.eq.shape = (MITATE[N.eq[0]] || [])[(m.sh | 0) - 1] ? m.sh | 0 : 0; N.eq.charm = Math.max(0, Math.min(CHARMS.length - 1, m.ch | 0)); N.dp = m.dp | 0; N.nm = cleanName(m.nm) } if (m.ok === NET.id && N.m < 0) begin(0) } else if (m.k === 'i') { if (N.m < 0) begin(0); if (m.m === N.m) { N.heard = true; N.rb.receive(m) } } else if (m.k === 'again') { if ((m.m | 0) > N.again) { N.again = m.m | 0; N.dp = m.dp | 0 } } else if (m.k === 'bye') lost();
  });
  const sayAgain = () => L.send({ k: 'again', m: N.mine, dp: SAVE.dp });
  const again = 900 + Math.floor(Math.random() * 300);
  const beat = () => { N.clock++; if (!N.peer && N.clock % again === 0) L.redial(); if (N.clock % 30 === 1 && !N.heard) { if (N.m <= 0) L.send({ k: 'hi', eq: SAVE.eq.map((v, i) => i === 7 ? v & 60 | HUE(SAVE.eq) : v), ch: CHARM(SAVE.eq), sw: SEW(SAVE.eq), sh: SHAPE(SAVE.eq), dp: SAVE.dp, nm: SAVE.name || '', ok: N.peer }); else sayAgain() } if (N.m >= 0 && N.clock - N.last > 540) lost() };
  const lost = () => { if (N.gone) return; N.gone = true; go(menuScreen('昇段試合', [{ t: 'もどる', go: () => go(NetMenu()) }], () => go(NetMenu()), g => { text(g, '相手との通信が　切れました。', 160, 62, W_, { a: .5 }) }, { x: 134, y: 104, w: 68 })) };
  function begin(m) {
    N.m = m; const side = NET.id < N.peer ? 0 : 1, eq = side ? [N.eq, SAVE.eq] : [SAVE.eq, N.eq], [pa, pb] = eq.map(e => gearP(e, 26));
    const foe = danOf(N.dp), tags = [SAVE.name || 'あなた', N.nm || '相手'], dans = [DAN[danOf(SAVE.dp)], DAN[foe]];
    N.heard = false;
    N.rb = new Rollback(side, SIM.create(pa, pb, { intro: 264, end: 196 }), q => L.send({ ...q, m })); if (m === 0) L.goDirect(N.peer, side === 0);
    const d = new Duel({ looks: ['ronin', 'ronin'], alt: [false, looksOf(eq[0]) + SEW(eq[0]) === looksOf(eq[1]) + SEW(eq[1])], names: side ? tags.reverse() : tags, dans: side ? dans.reverse() : dans, place: ['waste', 'bamboo', 'torii', 'grave', 'river', 'castle'][(m + (parseInt(code, 36) || 0)) % 6], gear: eq, pa, pb, me: side, onOver: S => { const won = S.w[side] - S.w[1 - side]; const pay = won > 0 ? 30 : 10; SAVE.mon += pay; go(After(won, S, side, pay, stake ? rankUp(won, foe) : 0)) } }); d.rb = N.rb; d.S = N.rb.S;
    const s = duelScreen(d, 'fight'); s.also = beat; if (stake) s.quit = 'やめる（負け）'; s.leave = () => { if (stake && d.S.phase !== 'over') rankUp(-1, foe); go(NetMenu()) }; d.tip = () => N.clock - N.last > 60 ? '相手の返事を　待っています' : null; go(s);
  }
  function After(won, S, side, pay, got) {
    const ready = () => N.mine > N.m;
    const s = menuScreen(null, [{ t: () => ready() ? '相手を待っています' : 'もう一戦', go: () => { if (!ready()) { N.mine = N.m + 1; sayAgain() } } }, { t: 'ふり返り', go: () => go(Review(s, S, side)) }, { t: 'やめる', go: () => go(NetMenu()) }], () => go(NetMenu()), g => {
      fude(g, won > 0 ? '勝ち' : won ? '負け' : '引き分け', 160, 4, won > 0 ? R_ : L_, { z: 3 }); text(g, S.w[side] + ' - ' + S.w[1 - side] + '　＋' + pay + '文', 160, 54, W_, { a: .5 });
      if (stake) points(g, got, 72); else text(g, '友との勝負では　点は動かない。', 160, 72, L_, { a: .5 }); if (N.again > N.m && T % 60 < 45) text(g, '相手が　もう一戦を望んでいます', 160, 162, R_, { a: .5 }) }, { x: 86, y: 94, w: 160, dy: 22 });
    let first = true; s.enter = () => { if (first) { first = false; SND.music(null); SND.play(won > 0 ? 'win' : 'lose') } };
    s.tick = () => { N.clock++; N.rb.flush(); if (N.clock % 20 === 0) sayAgain(); if (ready() && N.again > N.m) begin(N.m + 1); else if (N.clock - N.last > 540) lost() }; return s;
  }
  const big = how === 'make';
  go(waitScreen(() => big ? [['この合言葉を　相手に伝えてください', 38, L_], [code, 66, W_, { f: EN, z: 5 }], [L.up ? (N.peer ? '相手が見つかりました' : '相手を待っています') : N.clock > 420 ? 'つながりません。通信を確かめて' : '中継所に　つないでいます', 122, W_]] : [['相手と　つないでいます', 64, W_], [how === 'join' ? '合言葉　' + code : '', 92, L_], [N.clock > 600 && !N.peer ? '見つかりません。合言葉を確かめて' : '', 118, R_]], () => { beat(); if (stake && N.clock > 480 && !N.peer) pupil() }));
}

/* ---------- layout and main loop ---------- */
function arrows(d) { const f = d.me === 0; const [a, b] = pad.querySelectorAll('.l .b'); a.lastElementChild.textContent = f ? '退く' : '詰める'; b.lastElementChild.textContent = f ? '詰める' : '退く' }
const room0 = () => [Math.min(innerWidth, document.documentElement.clientWidth || innerWidth), innerHeight, devicePixelRatio || 1]; let laid = '';
function layout() {
  const now = room0(), [w, h, dpr] = now; if (w < 1 || h < 1) return; laid = now.join(); const tall = h > w * 1.05, play = TOUCH && cur && cur.duel && !cur.menu, room = tall && TOUCH ? h * .62 : h;
  let s = Math.min(w / VW, room / VH) * dpr; const f = Math.floor(s); s = (f >= 3 || s - f < .2) && f >= 1 && s - f < f * .12 ? f : s; s /= dpr;
  cv.style.width = VW * s + 'px'; cv.style.height = VH * s + 'px'; stage.style.setProperty('--px', s + 'px'); stage.style.top = tall && TOUCH ? Math.max(VH * s / 2 + 8, h * .3) + 'px' : '50%';
  pad.classList.toggle('on', !!play); pz.classList.toggle('on', !!play); const bs = tall ? Math.min(74, (w - 60) / 5.4) : Math.min(74, h * .19); pad.style.setProperty('--bs', bs + 'px'); pad.style.setProperty('--big', bs * 1.2 + 'px'); pad.style.setProperty('--lift', bs * .5 + 'px'); pad.style.paddingBottom = tall ? h * .1 + 'px' : '';
  const box = cv.getBoundingClientRect(); pz.style.top = box.top + 25 * s + 'px'; pz.style.right = Math.max(6, w - box.right + 4) + 'px';
  for (const k of ['guard', 'cut', 'fwd', 'right']) for (const el of pad.querySelectorAll('[data-b=' + k + ']')) el.style.visibility = cur && cur.duel && cur.duel.only ? 'hidden' : '';
  if (!play) { fingers.clear(); touchBits() }
}
addEventListener('resize', layout);
/* an iPhone can name the wrong size for a moment while the screen is locked, turned or brought back, and say nothing when it is right again:
   so measure on the way back, a few times more, and look now and then during play as well */
const refit = () => { if (room0().join() !== laid) layout(); if (scrollX || scrollY) scrollTo(0, 0) };
const back = () => { if (document.hidden) return; layout(); refit(); for (const ms of [120, 400, 1000, 2000]) setTimeout(refit, ms) };
for (const k of ['pageshow', 'focus', 'orientationchange']) addEventListener(k, back); document.addEventListener('visibilitychange', back); setInterval(refit, 500);
function tick() {
  T++; pads(); held = kb | tb | gb | tapped; tapped = 0;
  if (nextScr) { if (++wipe > 10) { swap(); wipe = -10 } return } if (wipe < 0) wipe++;
  if (holding && ++holding.t > 24 && holding.t % 5 === 0) holding.fn();
  if (cur.tick) cur.tick();
}
function paint() {
  hits = []; g.setTransform(1, 0, 0, 1, 0, 0); cur.draw(g);
  if (OPT.music && !SND.ready && cur !== Boot && cur !== Logo && cur !== Movie && !cur.duel && T > 40) { rect(g, K, 0, 0, VW, 20); rect(g, R_, 0, 20, VW, 1); text(g, '画面を一度押すと　音が出ます', 160, 1, W_, { a: .5 }) }
  if (wipe) { const u = Math.abs(wipe) / 10; g.fillStyle = PAL[K]; for (let i = 0; i < 20; i++) g.fillRect(i * 16, 0, Math.ceil(16 * u), VH) }
}
let lastT = 0, acc = 0;
function loop(now) { requestAnimationFrame(loop); acc += Math.min(200, now - lastT); lastT = now; let n = 0; while (acc >= 16.6 && n < 8) { tick(); acc -= 16.667; n++ } if (n >= 8) acc = 0; if (n) paint() }
pad.querySelectorAll('.l .b').forEach((el, i) => { el.dataset.b = i ? 'right' : 'left' });
/* the big letters on the touch buttons, by the same brush as the words of a duel */
document.head.append(Object.assign(document.createElement('style'), { textContent: '.b canvas{width:1.2em;height:1.2em;display:block;pointer-events:none;image-rendering:auto}.b.dn canvas{filter:invert(1)}' }));
for (const e of document.querySelectorAll('#pad .r .b')) { const n = e.firstChild, ch = n && n.nodeType === 3 && n.data.trim(); if (!ch || !kaku(ch)) continue; const c = mk(108, 108), [, full, o] = fudeOf(FUDE['*' + ch] ? '*' + ch : ch, W_, 2), q = c.getContext('2d'); q.drawImage(full, 6 - o, 6 - o); q.globalCompositeOperation = 'source-in'; q.fillStyle = PAL[W_]; q.fillRect(0, 0, 108, 108); n.replaceWith(c) }
if (document.fonts) { document.fonts.addEventListener('loadingdone', clearText); const all = JSON.stringify(['御用南無阿弥陀仏えいおうハこれまで人斬り゛゜', RIVALS, STREAKHOW, String(StreakMenu), String(Ranks), '第位', PUPILS, DANHOW, String(pupil), String(points), String(NetMenu), String(seek), String(join), NAMEKEYS, MARKED, String(Naming), FOEWAY_OF, String(Moves), OMOI, String(Tale), String(Tailor), String(Remake), DYES, CUTS, CRESTS.map(q => q[0]), TWIN, LOOK, PALS, CREW, String(haggle), YARN, KEEPSAKE, CUT, ENDTALK, TEASE, SHRUG, String(Shop), String(gossip), String(Toba), String(Town), String(castOf), DEN, PRIZE, ANVIL, THREAD, DEN, TRICKS, String(kabuName), String(Toba), STEAM, DANGO, SWEET, ERRAND, WORK, NOTE, String(Foe), FOLK, String(Folk), FORGE, CLOTH, String(Sewing), String(wayTo), String(Swatch), String(closet), String(nameOf), String(DOORS), String(Smithy), String(Chime), String(Tailor), String(WAYS), String(gained), String(Lessons), JSON.stringify(TONES), CHARMS, HUES, MITATE, String(Craft), String(Hang), CALL, String(Range), String(tryOut), String(Stamp), String(TryOut), String(Forging), String(Tailor), String(Teahouse), GEAR, NOTE, MARK, PROLOGUE, TALE, GUIDE, VOLUMES, ENDING, TRAIT, FOES, RANK, LESSONS, FREEWAYS, String(freeRows), String(freeDuel), String(FreeSetup), String(Practice), String(lesson), String(Settings), String(Home), BOAST, WHY, HOWS, CHIEF, TUNES, ADVICE, AGAIN, LAST, CRIME, Object.values(ANEW).map(q => [q[0], q[1]]), DAN, HOW, LEARN]) + KNUM + '＝指南書前次へ対刀とりえ素早く斬合「」濡衣であった狐火に倒罪帖のいわれ封戻百鬼斬刀帖ひゃっきざんとうちょう勝負弾相打崩砕構本人（）？＋－…。、　０１２３４５６７８９'; document.fonts.load('16px DotGothic16', all).catch(() => {}); document.fonts.load('8px "Press Start 2P"', 'HIKAGE').catch(() => {}) }
applyOpt(); cur = Boot; layout(); Boot.enter(); requestAnimationFrame(t => { lastT = t; loop(t) }); cv.focus({ preventScroll: true });
