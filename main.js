// ===== ここを かえると あそびかたが かわる =====
const GOAL = [6, 8, 10];      // なん人 届けたら 勝ちか（1回目、2回目、3回目から）
const OMOI = 12;              // この 重さを こえると 重すぎて 落ちる
const SPEED = .45;            // エレベーターが 動く 時間（秒）。1階 はなれるごとに 少し のびる
const YABAI = .3;             // やばい 空間に 着く かくりつ（0〜1）
const TATAKU = 8;             // やばい 空間から 出るのに 何回 たたくか
const KYAKUMAX = 3;           // いちどに 乗る お客さん
const PINCHI = 10;            // なん周目に 大ピンチが 来るか（階を 動いた 数）
const TAMAKAZU = 10, MISU = 3;   // 大ピンチで 飛んでくる 数、なん回 当たったら 失敗か
const TAMASA = 3.2;           // 飛んでくるのに かかる 時間（秒）。大きいほど かんたん
const NOKORU = 3;             // アフロや パンツが のこる 回数（階を 動いた 数）

const $ = id => document.getElementById(id), stage = $('stage'), cv = $('cv'), ctx = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
G = ctx;

// ================= 記録（この ブラウザの 中だけ） =================
const KEY = 'iori-nandemo-elevator'; let save = { seen: {}, yaba: {}, round: 0, done: 0, cnt: 0, pin: 0 };
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.seen && s.yaba) save = { ...save, ...s }; } catch (e) {}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
const goal = () => GOAL[Math.min(save.round, GOAL.length - 1)];

// ================= 音 =================
let ac, out, noise, mute = false;
function audioOn() { try { if (ac) { if (ac.state !== 'running') ac.resume(); return; } ac = new (window.AudioContext || window.webkitAudioContext)(); try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {} out = ac.createGain(); out.gain.value = .55; out.connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } catch (e) { ac = null; } }
function tone(type, f0, f1, len, vol, wait = 0) { if (!ac || mute) return; const t = ac.currentTime + wait, o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(v); v.connect(out); o.start(t); o.stop(t + len); }
function hiss(type, f0, f1, len, vol, wait = 0) { if (!ac || mute) return; const t = ac.currentTime + wait, s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = noise; s.loop = true; f.type = type; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f); f.connect(v); v.connect(out); s.start(t, Math.random() * .4); s.stop(t + len); }
const SND = {
  key: () => tone('triangle', 700, 900, .07, .3), door: () => hiss('bandpass', 500, 1500, .28, .4), pinpon: () => { tone('sine', 1047, 1047, .35, .4); tone('sine', 784, 784, .5, .4, .17); },
  up: () => { tone('triangle', 130, 330, .6, .35); hiss('lowpass', 300, 600, .6, .3); }, down: () => { tone('triangle', 330, 110, .6, .35); hiss('lowpass', 600, 250, .6, .3); },
  nose: () => tone('sine', 380, 760, .12, .35), orosu: () => tone('sine', 700, 350, .12, .35), jump: () => tone('square', 260, 560, .13, .12), ok: () => [784, 988, 1175, 1568].forEach((f, i) => tone('triangle', f, f, .22, .35, i * .07)), no: () => { tone('triangle', 300, 260, .1, .3); tone('triangle', 240, 200, .14, .3, .11); },
  buu: () => tone('sawtooth', 130, 120, .5, .3), yaba: () => { for (let i = 0; i < 7; i++) tone('square', 300 + i * 110, 900 - i * 90, .13, .13, i * .12); tone('sawtooth', 1400, 90, 1, .15); }, jan: () => [330, 415, 494, 659].forEach(f => tone('sawtooth', f, f * .97, .6, .1)),
  pon: () => tone('sine', 250 + rnd(200), 700, .16, .45), onara: () => { tone('sawtooth', 130 + rnd(50), 60, .3, .35); hiss('lowpass', 400, 150, .25, .4); }, hakushon: () => { hiss('bandpass', 2500, 700, .35, .9); tone('sawtooth', 500, 150, .25, .2); }, afro: () => { tone('square', 110, 110, .1, .2); tone('square', pick([330, 392, 440]), 440, .12, .14, .09); },
  clock: () => { for (let i = 0; i < 9; i++) tone('square', i % 2 ? 900 : 1300, 800, .04, .14, i * .13); tone('sine', 900, 90, 1.3, .3); }, alarm: () => { for (let i = 0; i < 4; i++) { tone('sawtooth', 500, 900, .16, .16, i * .3); tone('sawtooth', 900, 500, .14, .16, i * .3 + .16); } },
  kakin: () => { tone('square', 1900, 2600, .07, .14); tone('triangle', 1200, 500, .18, .4); }, peta: () => { hiss('lowpass', 1200, 200, .16, 1); tone('sine', 300, 90, .2, .5); }, hako: () => { tone('triangle', 300, 500, .09, .4); hiss('bandpass', 900, 1400, .08, .4); },
  becha: () => { hiss('lowpass', 1800, 150, .2, 1); tone('sawtooth', 200 + rnd(90), 50, .2, .25); }, bechaa: () => { hiss('lowpass', 2200, 90, .9, 1.4); tone('sawtooth', 220, 35, .9, .45); }, fuku: () => hiss('bandpass', 900, 3200, .16, .6),
  eat: () => [0, .09, .18].forEach(w => hiss('lowpass', 1600, 500, .07, .8, w)), win: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => { tone('triangle', f, f, .4, .35, i * .1); tone('sine', f * 1.5, f * 1.5, .3, .12, i * .1); }),
};
const voice = k => { const [t, a, b, len, n] = (MONO[k] || {}).v || ['sine', 500, 700, .09, 2]; for (let i = 0; i < n; i++) tone(t, a, b, len, t === 'sine' || t === 'triangle' ? .35 : .13, i * len * 1.15); };

// ================= いまの ようす =================
// st: title / open / close / move / in（ドアが 開く） / yaba / win
let st = 'title', t = 0, stT = 0, door = 0, floor = 1, target = 1, from = 1, trip = 0, sinceY = 0, moveLen = .5;
let car = [], here = [], kai = {}, bits = [], yb = -1, want = false, heavy = false, hits = 0, kick = 0, shake = 0, hover = null, turn = 0, era = null, pin = null, gb = null, spl = [], skin = '', spec = 0, ban = null, board = 0, pend = null;
let W = 900, H = 700, S = 1, DW = 780, DH = 390, SY = 470, dpr = 1;
const fl = f => typeof f === 'number' ? f || 10 : 10, up = () => fl(target) >= fl(from), odd = () => pend !== null || era || pin;
const info = o => MONO[o.k] || KYAKU[o.k], guests = () => car.filter(o => o.want), omosa = () => car.reduce((s, o) => s + info(o).w, 0);
const mk = (k, x, y) => ({ k, x, y, x0: x, y0: y, tx: x, ty: y, m: 1, hop: 0, g: 1, fx: '', fxN: 0, say: '', sayT: 0, ph: rnd(9), front: false, pop: 1 });
const say = (o, s, n = 1.3) => { o.say = s; o.sayT = n; };
const moveTo = (o, x, y) => { if (Math.hypot(x - o.tx, y - o.ty) < 2) return; o.x0 = o.x; o.y0 = o.y; o.tx = x; o.ty = y; o.m = 0; };
const puff = (x, y, n, cs, sp = 1) => { for (let i = 0; i < n; i++) bits.push({ x, y, vx: rnd(-260, 260) * sp, vy: rnd(-420, -60) * sp, t: rnd(.6, 1.3), c: pick(cs), r: rnd(5, 11), a: rnd(6) }); };
const KAMI = ['#ffe14d', '#ff6b8f', '#4de1ff', '#7be07b', '#fff'];
const go = s => { st = s; stT = 0; };

// エレベーターの 中の 場所ぎめ。お客さんは 手前、荷物は うしろ
function seat() { const g = guests(), c = car.filter(o => !o.want), w = Math.min(W - 130, 1060); g.forEach((o, i) => moveTo(o, (i - (KYAKUMAX - 1) / 2) * Math.min(310, w / 3), 132)); c.forEach((o, i) => { const x = c.length < 5 ? [-.15, .15, -.45, .45][i] * w : -w / 2 + 30 + (w - 60) * i / (c.length - 1), m = W / 2 - info(o).b * .55 - 8; moveTo(o, lim(x, -m, m), 66 + i % 2 * 12); }); $('w').style.width = Math.min(100, omosa() / OMOI * 100) + '%'; $('omosa').classList.toggle('over', omosa() > OMOI); }
const spot = () => { const a = [0, 1, 2, 3, 4, 5, 6].map(i => [-DW * .41 + DW * .82 * i / 6, -14 - i % 2 * 30]); const f = a.filter(p => !here.some(o => Math.abs(o.tx - p[0]) < 20)); return pick(f.length ? f : a); };

// 重すぎた ぶんと、ふえすぎた ぶんは 飛んでいく
function shed() { let n = 0; for (;;) { const c = car.filter(o => !o.want); if (!c.length || (omosa() <= OMOI && c.length <= 9)) break; const o = c[0]; car = car.filter(q => q !== o); puff(o.x, o.y - 40, 14, KAMI, 1.2); n++; } if (n) { seat(); SND.orosu(); const o = car[0]; if (o) say(o, '荷物が飛んでった〜！', 2); } }
function arrive(n) {     // n階に 着いた
  shed(); floor = n; here = kai[n] = kai[n] || []; here = kai[n] = here.filter(o => !o.bye).slice(-5);
  for (const k of KAI[n].mono) if (!here.some(o => o.k === k) && here.length < 7) { const [x, y] = spot(); here.push(mk(k, x, y)); }
  here.forEach(o => { o.front = false; }); if (!save.seen[n]) { save.seen[n] = 1; keep(); } labels(); SND.pinpon(); SND.door(); go('in'); pend = null; pin = null; board = .55; skin = KAI[n].skin || ''; era = null;
  if (KAI[n].skin) { save.yaba[n] = 1; keep(); labels(); SND.jan(); ban = { s: KAI[n].n, u: 'タイムスリップした！', t: 2 }; }
}
function reached() {     // ドアが 開いた。行きたい 所なら 降りる
  let n = 0; for (const o of guests()) if (o.want.f === floor) {
    const b = o.want.m && car.find(c => c.k === o.want.m); if (o.want.m && !b) { say(o, MONO[o.want.m].n + 'がいない！', 2); SND.no(); continue; }
    o.want = null; o.bye = 1; exit(o); say(o, pick(['ありがとう！', 'やったー！', '着いた〜！', '最高！']), 2.2); if (b) { exit(b); say(b, MONO[b.k].say, 2); } puff(o.x, 20, 26, KAMI); n++; save.done++;
  } else if (trip) say(o, pick(['ここじゃない！', 'ちがうよ〜', 'え、どこ！？']), 1.2);
  if (n) { SND.ok(); keep(); labels(); seat(); } for (const o of car) if (!o.want && rnd() < .5) say(o, KAI[floor].say);
  if (save.done >= goal()) { setTimeout(winNow, 900); board = 99; }
}
function exit(o) { car = car.filter(c => c !== o); here.push(o); const [x, y] = spot(); moveTo(o, x, y); o.hop = 0; }
function guest() {       // 新しい お客さん
  const busy = [...car, ...here].map(o => o.k), k = pick(Object.keys(KYAKU).filter(k => !busy.includes(k))); if (!k) return; const o = mk(k, rnd() < .5 ? -DW / 2 - 40 : DW / 2 + 40, -12);
  const used = guests().map(g => g.want.f); let fs = KAISU.filter(f => f !== floor && !used.includes(f)); const un = fs.filter(f => !save.seen[f]); if (un.length && rnd() < .5) fs = un; const f = pick(fs);
  o.want = { f }; if (save.done >= 3 && rnd() < .4) { const ks = KAISU.filter(n => n !== f && save.seen[n]).flatMap(n => KAI[n].mono); if (ks.length) o.want.m = pick(ks); }
  o.text = o.want.m ? `${MONO[o.want.m].n}と${KAI[f].n}へ！` : KAI[f].wish; o.front = true; car.push(o); voice(k); seat();
}
function load(o) { if (st !== 'open' || o.bye) return; here = kai[floor] = here.filter(h => h !== o); car.push(o); o.front = true; seat(); SND.nose(); voice(o.k); say(o, MONO[o.k].say); if (omosa() > OMOI) { heavy = true; shake = .4; SND.buu(); } }
function unload(o) { if (o.want) { say(o, o.text); return; } if (st !== 'open') { o.hop = 1; voice(o.k); say(o, MONO[o.k].say); return; } exit(o); seat(); SND.orosu(); say(o, KAI[floor].say); if (omosa() <= OMOI) heavy = false; }
function press(n) {
  if (st === 'yaba') return hit(); if (st === 'pinch') return uchi(n); if (st === 'gift') return tap(); if (st === 'title' || st === 'win' || st === 'exit' || board === 99) return; SND.key();
  if (st === 'open' || st === 'in') { if (n === floor) { jump(); return; } target = n; from = floor; go('close'); SND.door(); } else if (target !== n) { target = n; if (st === 'move') moveLen = Math.max(moveLen, stT + .35); } labels();
}
function bad() { if (st === 'yaba') return hit(); if (st === 'gift') return tap(); if (!'open in close'.includes(st) || board === 99) return; want = true; SND.key(); if (st === 'open' || st === 'in') { do target = Math.random() * 10 | 0; while (target === floor); from = floor; go('close'); SND.door(); labels(); } }
function jump() { SND.jump(); for (const o of car) o.hop = 1; }
function depart() {      // ドアが しまって 動きだす
  here = []; trip++; sinceY++; for (const o of car) if (o.fxN && !--o.fxN) o.fx = '';
  save.cnt++; if (save.cnt >= PINCHI) { save.cnt = 0; pin = { k: save.pin++ ? Math.random() * PINCH.length | 0 : 0, list: [], n: 0, miss: 0, next: 1.5 }; keep(); want = heavy = false; pend = null; moveLen = 1.3; SND.alarm(); go('move'); labels(); for (const o of car) say(o, pick(['なになに！？', 'ゆれる〜！', 'やばい！']), 1.2); return; } keep(); labels();
  const y = want || heavy || (trip > 2 && (sinceY > 5 || (sinceY > 1 && rnd() < YABAI))); if (heavy && !want) { SND.buu(); for (const o of car) say(o, pick(['重い〜！', '落ちる〜！']), 1); } want = heavy = false;
  if (y && spec++ % 2) { const nw = JIDAI.filter(j => !save.yaba[j] && j !== floor); era = pick(nw.length ? nw : JIDAI.filter(j => j !== floor)); sinceY = 0; moveLen = 1.5; SND.clock(); } else if (y) { const all = YABA.map((_, i) => i).filter(i => i !== yb), nw = all.filter(i => !save.yaba[i]); pend = pick(nw.length ? nw : all); sinceY = 0; moveLen = 1.15; SND.yaba(); } else { pend = null; moveLen = SPEED + Math.abs(fl(target) - fl(from)) * .06; up() ? SND.up() : SND.down(); }
  go('move');
  // 中で 食べちゃう（1回に 1つ）
  const need = guests().map(g => g.want.m); for (const e of car) { const q = MONO[e.k]?.eat; if (!q) continue; const f = car.find(c => c !== e && !need.includes(c.k) && (q === 3 ? c.k === 'ochi' || c.k === 'unchi' : q === 2 ? c.k === 'unchi' || c.k === 'kami' : MONO[c.k]?.food === 1)); if (f) { puff(f.x, f.y - 30, 12, ['#ffe14d', '#ff9a5a', '#fff'], .6); car = car.filter(c => c !== f); e.g = Math.min(1.8, e.g * 1.2); e.hop = 1; say(e, 'うまい！大きくなった！', 1.8); SND.eat(); seat(); break; } }
}
function enterY() { shed(); yb = pend; hits = 0; kick = 0; save.yaba[yb] = 1; keep(); labels(); go('yaba'); SND.jan(); SND.door(); for (const o of car) { o.hop = 1; say(o, pick(['やばい！！', 'どこここ！？', 'ギャー！', 'えぇ〜！？']), 1.6); } }
function hit() { if (st !== 'yaba' || stT < .3 || hits >= TATAKU) return; hits++; kick = 1; SND[YABA[yb].snd](); for (const o of car) { o.hop = 1; o.fx = YABA[yb].fx; o.fxN = NOKORU + 1; } shake = .15; if (hits >= TATAKU) { SND.door(); hits = 99; stT = 1; } }
// ---- 10周目の 大ピンチ ----
function enterP() { go('pinch'); const P = PINCH[pin.k]; ban = { s: P.n, u: P.sub, t: 1.9 }; SND.jan(); SND.door(); for (const o of car) { o.hop = 1; say(o, pick(['ひえ〜！', '来るぞ！', '守って〜！']), 1.5); } }
const posT = b => { const k = b.p, e = k * k * .6 + k * .4; return [b.sx + (b.tx - b.sx) * e, -DH * .62 + (DH * .62 + 40) * e - Math.sin(k * Math.PI) * 50, .55 + e * .75]; };
function pinchStep(d) {
  const P = pin; if (P.end) { P.end -= d; if (P.end <= 0) { gb = { bad: P.miss >= MISU, taps: 0, open: 0, t: 0 }; go('gift'); aim(); SND.pinpon(); } return; }
  P.next -= d; if (P.next <= 0 && P.n < TAMAKAZU) { const used = P.list.map(b => b.num), num = pick(KAISU.filter(n => !used.includes(n))), a = P.n++ / TAMAKAZU; P.list.push({ num, p: 0, d: TAMASA * (1 - a * .25), sx: rnd(-.32, .32) * DW, tx: rnd(-.42, .42) * DW, f: pick(PINCH[P.k].tama), q: rnd(6) }); P.next = 1.05 - a * .3; aim(); }
  for (const b of P.list) { if (b.out) { b.out -= d; b.x += b.vx * d; b.y += b.vy * d; b.vy += 900 * d; continue; } b.p += d / b.d; if (b.p >= 1) { b.gone = 1; P.miss++; shake = .35; SND.peta(); puff(b.tx, 30, 16, ['#fff', '#ffe14d', '#ff6b8f'], .7); for (const o of car) { o.hop = 1; say(o, pick(['ペタッ！？', 'ギャー！', 'くっついた！']), 1); } } }
  const n = P.list.length; P.list = P.list.filter(b => !b.gone && !(b.out <= 0)); if (P.list.length !== n) aim(); if (P.miss >= MISU) { P.end = .8; P.list = []; aim(); SND.buu(); ban = { s: 'やられた〜！', u: '', t: 1 }; } else if (P.n >= TAMAKAZU && !P.list.some(b => !b.out)) { P.end = .8; SND.ok(); puff(0, -60, 50, KAMI, 1.5); ban = { s: '乗り越えた！', u: '', t: 1 }; }
}
function aim() { for (const b of $('keys').children) b.classList.toggle('aim', !!pin && st === 'pinch' && pin.list.some(q => !q.out && q.num === +b.dataset.n)); }
function kaesu(b) { const [x, y] = posT(b); b.x = x; b.y = y; b.z = posT(b)[2]; b.out = .7; b.vx = rnd(-500, 500); b.vy = -700; SND.kakin(); puff(x, y, 9, ['#fff', '#ffe14d'], .6); aim(); }
function uchi(n) { if (!pin || pin.end) return; const b = pin.list.filter(b => !b.out && b.num === n).sort((a, b) => b.p - a.p)[0]; b ? kaesu(b) : SND.key(); }
// ---- ギフトボックス。うんちの ときは べちゃっ ----
function tap() {
  if (stT < .35) return; const g = gb; if (!g.open) { g.taps++; g.kick = 1; SND.hako(); if (g.taps >= 3) { g.open = 1; g.t = 0; shake = .3; if (g.bad) { SND.onara(); spl = []; const n = 22; for (let i = 0; i < n; i++) { const a = i * .618 % 1, b = i * .755 % 1; spl.push({ x: W * (.06 + a * .88), y: H * (.08 + b * .84), r: rnd(55, 115), w: .15 + i * .085, a: 0, q: rnd(6), v: Array.from({ length: 13 }, () => Math.random()), slide: 0, vs: rnd(4, 18) }); } spl.push({ x: W / 2, y: H * .47, r: Math.min(300, W * .3), w: .5 + n * .085, a: 0, q: 0, v: Array.from({ length: 13 }, () => Math.random()), slide: 0, vs: 10, big: 1 }); for (const o of car) { o.fx = 'unko'; o.fxN = NOKORU + 1; o.hop = 1; } } else { const nw = GIFT.filter(k => !car.some(c => c.k === k)); g.k = pick(nw.length ? nw : GIFT); SND.win(); voice(g.k); puff(0, -120, 90, KAMI, 2); } } return; }
  if (!g.bad) { if (g.t > .7) endGift(); return; } if (g.t > 2.6) { spl.sort((a, b) => a.r - b.r).splice(-4); SND.fuku(); if (!spl.length) endGift(); }
}
function endGift() { if (st !== 'gift') return; if (gb.k) { const o = mk(gb.k, 0, -60); o.front = true; car.push(o); seat(); say(o, MONO[gb.k].say, 2); } else for (const o of car) say(o, pick(['くさ〜〜！', 'べちゃべちゃ〜！', 'うんちまみれ！']), 1.8); spl = []; go('exit'); SND.door(); }
function giftStep(d) { const g = gb; g.t += d; g.kick = Math.max(0, (g.kick || 0) - d * 4); if (!g.open) return; if (!g.bad) { if (g.t > 2.4) endGift(); return; } for (const s of spl) { if (s.w > 0) { s.w -= d; if (s.w <= 0) { shake = s.big ? .7 : .12; s.big ? SND.bechaa() : SND.becha(); for (const o of car) if (rnd() < .4) o.hop = 1; } } else { s.a += d; s.slide += s.vs * d; } } if (g.t > 7.5) endGift(); }

function winNow() { go('win'); SND.win(); $('win').hidden = false; $('winT').textContent = `${goal()}人届けた！`; puff(0, -100, 90, KAMI, 2); }
function next() { if (st !== 'win' || stT < .7) return; save.round++; save.done = 0; keep(); $('win').hidden = true; board = .3; go('open'); labels(); }
function start() { audioOn(); stage.dataset.scene = 'play'; size(); car = []; if (save.done >= goal()) save.done = 0; door = 0; trip = 0; arrive(1); document.activeElement?.blur(); }

// ================= ボタンと キー =================
$('keys').innerHTML = [7, 8, 9, 4, 5, 6, 1, 2, 3, 0].map(n => `<button type="button" data-n="${n}"><b>${n}</b><span></span></button>`).join('');
function labels() { for (const b of $('keys').children) { const n = +b.dataset.n; b.lastChild.textContent = save.seen[n] ? KAI[n].b || KAI[n].n : '？？？'; b.classList.toggle('new', !save.seen[n]); b.classList.toggle('on', !pin && n === (st === 'close' || st === 'move' ? target : floor)); } $('left').textContent = `あと${Math.max(0, goal() - save.done)}人`; $('yaba').textContent = `やばい ${Object.keys(save.yaba).length}/${YABA.length + JIDAI.length}`; $('pin').textContent = pin ? '大ピンチ！！' : `ピンチまで${PINCHI - save.cnt}`; $('pin').classList.toggle('hot', !!pin || save.cnt >= PINCHI - 2); $('panel').dataset.skin = skin; }
$('keys').onclick = e => { const b = e.target.closest('button'); if (b) { audioOn(); press(+b.dataset.n); b.blur(); } };
$('osuna').onclick = e => { audioOn(); bad(); e.currentTarget.blur(); }; $('go').onclick = start; $('again').onclick = next;
$('mute').onclick = e => { mute = !mute; e.currentTarget.setAttribute('aria-pressed', mute); e.currentTarget.setAttribute('aria-label', mute ? '音を出す' : '音を消す'); e.currentTarget.blur(); };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return; const c = e.code, d = /^(Digit|Numpad)(\d)$/.exec(c); if (c === 'Tab') return; if (/^Arrow|Space|Enter/.test(c) || d) e.preventDefault(); audioOn();
  if (st === 'title') { if (c === 'Space' || c === 'Enter' || d) start(); return; } if (st === 'win') { if (c === 'Space' || c === 'Enter') next(); return; }
  if (c === 'KeyM') return $('mute').click(); if (st === 'yaba') return hit(); if (st === 'gift') return tap(); if (d) return press(+d[2]); if (c === 'KeyX') return bad(); if (c === 'Space') return jump(); if (st === 'pinch') return;
  if (c === 'ArrowUp') { const o = here.find(o => !o.bye); if (o) load(o); } if (c === 'ArrowDown') { const o = car.filter(o => !o.want).pop(); if (o && st === 'open') unload(o); }
});
const sizeOf = o => o.g * (o.front ? 1.1 : .95) * (o.fx === 'mini' ? .5 : 1);
function find(e) { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / S - W / 2, y = (e.clientY - r.top) / S - SY; const inn = a => a.slice().sort((p, q) => q.y - p.y).find(o => { const s = sizeOf(o), I = info(o); return Math.abs(x - o.x) < I.b * s / 2 + 8 && y < o.y + 10 && y > o.y - I.h * s - 10; }); return inn(car) || (st === 'open' && Math.abs(x) < DW / 2 ? inn(here.filter(o => !o.bye)) : null) || null; }
cv.addEventListener('pointermove', e => { hover = st === 'open' && e.pointerType === 'mouse' ? find(e) : null; cv.style.cursor = hover || 'yaba pinch gift'.includes(st) ? 'pointer' : ''; });
cv.addEventListener('pointerleave', () => hover = null);
cv.addEventListener('pointerdown', e => { if (st === 'title') return; audioOn(); if (st === 'yaba') return hit(); if (st === 'gift') return tap();
  if (st === 'pinch') { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / S - W / 2, y = (e.clientY - r.top) / S - SY, b = pin.list.filter(b => !b.out).map(b => [b, Math.hypot(posT(b)[0] - x, posT(b)[1] - y)]).sort((a, b) => a[1] - b[1])[0]; if (b && b[1] < 80 && !pin.end) kaesu(b[0]); return; }
  const o = find(e); hover = null; if (o) car.includes(o) ? unload(o) : load(o); });

// ================= 絵 =================
function size() { const r = $('view').getBoundingClientRect(); if (!r.width) return; dpr = Math.min(2, devicePixelRatio || 1); cv.width = r.width * dpr; cv.height = r.height * dpr; S = Math.min(r.width / 900, r.height / 700); W = r.width / S; H = r.height / S; DW = Math.min(W - 110, 1040); DH = Math.min(H - 310, 560); SY = 84 + DH + (H - 310 - DH) * .45; if (st !== 'title') seat(); }
new ResizeObserver(size).observe($('view'));
const HAT = {     // 体に のこる もの。あたまの 上に かく
  unko: () => { G.translate(0, 14); G.scale(.66, .66); unchi('#a8683a', 0); },
  afro: () => { loop(9, i => { const a = Math.PI + i / 8 * Math.PI; O(Math.cos(a) * 30, 2 + Math.sin(a) * 30, 15, 15, '#3a2430', 3, 0); }); O(0, -4, 31, 28, '#3a2430', 0, 0); }, pan: () => { G.scale(.95, -.95); PAN('#ff5d6c'); }, purin: () => { G.translate(0, 8); G.scale(.6, .6); PUR(0); }, hana: () => { K('M-26 0q26 -18 52 0q4 26 -6 40q-8 -8 -8 -20q-6 30 -14 32q-8 -10 -8 -28q-10 14 -16 4z', '#9be05a', 3.5, 5); } };
function thing(o) {
  const I = info(o), s = sizeOf(o), swim = !o.front && KAI[floor].swim; let y = o.y, sx = 1, sy = 1, rot = 0;
  if (o.m < 1) { y -= Math.sin(o.m * Math.PI) * 90; rot = Math.sin(o.m * TAU) * .14; } if (o.hop > 0) y -= Math.sin(o.hop * Math.PI) * 60;
  const b = Math.sin(t * 5 + o.ph); sy += b * .025; sx -= b * .025; if (swim) { y -= 12 + Math.sin(t * 2 + o.ph) * 10; rot += Math.sin(t * 1.4 + o.ph) * .08; }
  if (st === 'move' && o.front) { const q = Math.sin(t * 34 + o.ph) * .035, u = up(); sy += q + (u ? -.1 : .1); if (odd()) { rot += Math.sin(t * 20 + o.ph) * .25; y -= 30 + Math.sin(t * 13 + o.ph) * 24; } }
  if (o.fx === 'purin') { sx += Math.sin(t * 15 + o.ph) * .07; sy -= Math.sin(t * 15 + o.ph) * .07; }
  if (!(swim || y < o.y - 4) || o.front) O(o.x, o.y + 1, I.b * s * .45, 8, '#2b162033', 0, 0);
  G.save(); G.translate(o.x, y); G.rotate(rot); if (hover === o) G.scale(1.08, 1.08); G.scale(sx * s, sy * s); if (o.fx === 'flip') { G.translate(0, -I.h); G.scale(1, -1); }
  draw(o.k, (t * 1.3 + o.ph) % 3 < .14 || o.sayT > 0 && (t * 7 | 0) % 2 ? 1 : 0);
  if (HAT[o.fx]) { G.translate(0, -I.h + 8); HAT[o.fx](); } G.restore();
  if (o.fx === 'onara' && rnd() < .012) { SND.onara(); for (let i = 0; i < 6; i++) bits.push({ x: o.x - 30, y: y - 20, vx: rnd(-120, -20), vy: rnd(-70, 10), t: .8, c: '#e3d64a', r: rnd(10, 18), gas: 1 }); o.hop = 1; }
  o.top = y - I.h * s;
}
function balloon(s, x, y, c = '#fff', z = 20, up = 0) { G.font = `${z}px ${FONT}`; const w = G.measureText(s).width + 26, h = z + 20; x = lim(x, -W / 2 + w / 2 + 8, W / 2 - w / 2 - 8); if (up) K(`M${x - 11} ${y + 3}l11 -14l11 14z`, c, 3.5, 0); else K(`M${x - 9} ${y + h - 3}l9 13l9 -13z`, c, 3.5, 0); B(x - w / 2, y, w, h, 14, c, 3.5, 0); G.fillStyle = c; if (up) G.fillRect(x - 8, y + 1, 16, 7); else G.fillRect(x - 7, y + h - 7, 14, 6); T0(s, x, y + h / 2 + 1, z, INK); }
function doorP(side) {   // ドア 1まい。まるい 窓から 外の 光が 見える
  const w = DW / 2, x = side < 0 ? -w - door * w : door * w; G.save(); G.translate(x, -DH); if (DOOR[skin]) { G.save(); G.beginPath(); G.rect(0, 0, w + .5, DH); G.clip(); DOOR[skin](w, DH); G.restore(); L(`M${side < 0 ? w - 2 : 2} 0V${DH}`, 5); G.restore(); return; } G.fillStyle = grad(0, DH, '#f4ead2', '#cdb991'); G.fillRect(0, 0, w + .5, DH);
  const cx = side < 0 ? w : 0; G.save(); G.beginPath(); G.rect(0, 0, w, DH); G.clip(); for (let i = -6; i <= 6; i++) L(`M${cx} ${DH}L${cx + i * 90} -20`, 5, '#b99a5c66'); G.restore(); L(`M${side < 0 ? w - 2 : 2} 0V${DH}`, 5); L(`M14 14h${w - 28}v${DH - 28}h${-(w - 28)}z`, 4, '#b08a3c');
  const wx = side < 0 ? w - 110 : 110, wy = DH * .4; O(wx, wy, 58, 58, '#e6b64c', 5, 0); const p = new Path2D(); p.arc(wx, wy, 44, 0, TAU); G.fillStyle = '#241a30'; G.fill(p); G.save(); G.clip(p);
  if (st === 'move') { const u = up() ? 1 : -1, v = odd() ? 1500 : 800; for (let i = 0; i < 3; i++) { G.fillStyle = odd() ? pick(KAMI) : '#ffe9a0'; G.fillRect(wx - 50, wy - 70 + ((i * 55 + u * t * v) % 165 + 165) % 165 - 10, 100, 16); } } else { G.fillStyle = st === 'title' ? '#ffe9a0' : '#57456b'; G.fillRect(wx - 50, wy - 50, 100, 100); } G.restore(); G.strokeStyle = INK; G.lineWidth = 4; G.stroke(p); L(`M${wx - 24} ${wy - 14}q8 -16 24 -18`, 6, '#ffffffaa'); G.restore();
}
function big(s, x, y, z, c = '#ffe14d') { G.save(); G.translate(x, y); G.font = `${z}px ${FONT}`; G.textAlign = 'center'; G.textBaseline = 'middle'; G.lineJoin = 'round'; const q = Math.min(1, (W - 40) / (G.measureText(s).width + z * .3)); G.scale(q, q); G.strokeStyle = INK; G.lineWidth = z * .28; G.strokeText(s, 0, 0); G.fillStyle = c; G.fillText(s, 0, 0); G.restore(); }
function giftDraw() {
  const g = gb, cy = H * .62; G.fillStyle = g.bad ? '#3a2a10bb' : '#1a1040bb'; G.fillRect(0, 0, W, H); if (!g.bad && g.open) for (let i = 0; i < 14; i++) { G.save(); G.translate(W / 2, cy - 130); G.rotate(i / 14 * TAU + t * .5); K('M0 0L1400 -110V110z', i % 2 ? '#ffe14d66' : '#ff8fb566', 0, 0); G.restore(); }
  G.save(); G.translate(W / 2, cy); const k = g.kick, z = Math.min(1.9, W / 480) * Math.min(1, stT * 5); G.rotate(g.open ? 0 : Math.sin(t * 22) * (.02 + g.taps * .03)); G.scale(z * (1 + k * .15), z * (1 - k * .15)); if (g.bad) for (let i = 0; i < 4; i++) L(`M${-75 + i * 50} ${-190 + Math.sin(t * 4 + i) * 8}q14 -14 0 -28t0 -28`, 8, '#d8c23a'); hako(g.bad, g.open); G.restore();
  if (!g.open) { big(g.bad ? 'うんちギフトボックス' : 'ギフトボックス', W / 2, H * .13, 76); big('連打で開ける！', W / 2, H * .87, 46, '#fff'); return; }
  if (!g.bad) { const q = Math.min(1, g.t * 3), I = MONO[g.k]; G.save(); G.translate(W / 2, cy - 150 * q); G.scale(q * 2.3, q * 2.3); G.rotate(Math.sin(t * 5) * .06); draw(g.k, (t * 4 | 0) % 2); G.restore(); big(I.n + 'だ！', W / 2, H * .87, 72); return; }
  const fly = spl.filter(s => s.w > 0 && s.w < .28); for (const s of spl) if (s.w <= 0) splat(s);
  for (const s of fly) { const q = 1 - s.w / .28, x = W / 2 + (s.x - W / 2) * q, y = cy - 160 + (s.y - cy + 160) * q - Math.sin(q * 3.14) * 120; G.save(); G.translate(x, y); G.rotate(q * 9); G.scale(.5 + q * s.r / 45, .5 + q * s.r / 45); G.translate(0, 45); draw('unchi', 1); G.restore(); }
  const l = spl.filter(s => s.w <= 0 && s.a < .4 && !s.big).pop(); if (l) big('べちゃっ！', l.x, l.y - l.r * .9, 50); const b = spl.find(s => s.big && s.w <= 0); if (b) big('べちゃ〜〜っ！！', W / 2, H * .14, 92 + Math.max(0, 1 - b.a * 3) * 50); if (g.t > 2.6) big('連打でふく！', W / 2, H * .9, 46, '#fff');
}
function frame() {
  const a = W / 2 + 4; G.setTransform(dpr * S, 0, 0, dpr * S, 0, 0); G.clearRect(0, 0, W, H); G.save(); const bad = st === 'move' && odd(), Z = SKIN[skin], q = calm ? 0 : (shake > 0 ? 9 : st === 'move' ? (bad ? 8 : 2.5) : 0); G.translate(W / 2 + rnd(-q, q), SY + rnd(-q, q)); if (turn) { const m = H / 2 - SY; G.translate(0, m); G.rotate(turn * Math.PI); G.translate(0, -m); }
  // ドアの むこう
  G.save(); G.beginPath(); G.rect(-DW / 2, -DH, DW, DH); G.clip(); G.fillStyle = '#1a1020'; G.fillRect(-DW / 2, -DH, DW, DH);
  const zz = Math.max(DW / 1050, DH / 560), R = pin && 'pinch gift exit'.includes(st) ? PINCH[pin.k] : KAI[st === 'title' ? 3 : floor]; G.save(); G.scale(zz, zz);
  if (st === 'yaba') YABA[yb].draw(t, Math.min(hits, TATAKU), kick); else if (door > 0) { G.drawImage(bgOf(R === KAI[3] ? 3 : pin && R === PINCH[pin.k] ? 'p' + pin.k : floor), -530, -570, 1060, 580); R.live(t); } G.restore(); if (st !== 'yaba' && st !== 'title' && !pin && door > 0) { here.filter(o => !o.front).sort((p, q) => p.y - q.y).forEach(thing); }
  doorP(-1); doorP(1); G.restore();
  // かべ と わく
  const wall = new Path2D(); wall.rect(-a, -SY - 4, a * 2, SY + 4); wall.rect(-DW / 2, -DH, DW, DH); G.fillStyle = bad ? (t * 12 | 0) % 2 ? '#7a2ac0' : '#d0307a' : Z.a; G.fill(wall, 'evenodd'); for (let x = -Math.ceil(a / 60) * 60; x < a; x += 60) if (Math.abs(x) > DW / 2 + 12) L(`M${x} ${-SY}V0`, 3, Z.b); G.fillStyle = Z.b; G.fillRect(-a, -SY, a * 2, 14);
  L(`M${-DW / 2} 0V${-DH}H${DW / 2}V0`, 26); L(`M${-DW / 2} 0V${-DH}H${DW / 2}V0`, 18, Z.c); L(`M${-DW / 2 - 4} 0V${-DH - 4}H${DW / 2}`, 4, Z.d);
  // 床の じゅうたん
  G.fillStyle = grad(0, H - SY, Z.e, Z.f); G.fillRect(-a, 0, a * 2, H - SY + 6); for (let i = -7; i <= 7; i++) L(`M${i * 90} 6L${i * 150} ${H - SY + 10}`, 4, Z.l); B(-DW / 2 - 14, -4, DW + 28, 12, 4, Z.c, 3, 0);
  // いまの 階
  if (st !== 'title') { const n = st === 'move' ? (bad ? Math.random() * 10 | 0 : Math.round(fl(from) + (fl(target) - fl(from)) * Math.min(1, stT / moveLen)) % 10) : st === 'yaba' ? 'やばい' : pin ? PINCH[pin.k].go : KAI[floor].go || floor; G.save(); G.translate(DW / 2 - 130, -DH - 42); B(-62, -26, 124, 50, 25, '#241018', 4, 0); T0(st === 'move' ? n + (up() ? ' ↑' : ' ↓') : typeof n === 'string' ? n : n + '階', 0, 1, typeof n === 'string' ? 24 : 32, '#ffb13d'); G.restore(); }
  car.slice().sort((p, q) => p.y - q.y).forEach(thing); here.filter(o => o.front).forEach(thing);
  for (const b of bits) { G.globalAlpha = lim(b.t * 2); if (b.gas) O(b.x, b.y, b.r, b.r * .9, b.c, 0, 0); else { G.save(); G.translate(b.x, b.y); G.rotate(b.a); G.fillStyle = b.c; G.fillRect(-b.r / 2, -b.r / 3, b.r, b.r * .66); G.restore(); } G.globalAlpha = 1; }
  if (!'yaba pinch gift'.includes(st)) for (const o of guests()) balloon(o.text, o.tx, 152, '#fff6df', 20, 1);
  for (const o of [...here, ...car]) if (o.sayT > 0 && (o.front || door > .5)) balloon(o.say, o.x, Math.max(-SY + 60, o.top - 50));
  if (hover && hover.sayT <= 0 && !hover.want) balloon(info(hover).n, hover.x, Math.max(-SY + 60, hover.top - 50), '#ffe14d', 22);
  // タイムスリップの 時計
  if (st === 'move' && era) { const q = Math.min(1, stT / moveLen / .75), y0 = new Date().getFullYear(); G.save(); G.translate(0, -DH / 2); G.scale(1 + Math.sin(t * 20) * .03, 1); O(0, 0, 130, 130, '#fff6df', 9, 12); for (let i = 0; i < 12; i++) { const r = i / 12 * TAU; L(`M${Math.cos(r) * 104} ${Math.sin(r) * 104}L${Math.cos(r) * 118} ${Math.sin(r) * 118}`, 7); } for (const [v, l, w, c] of [[-26, 92, 9, INK], [-9, 62, 13, '#e0262f']]) L(`M0 0L${Math.cos(stT * v) * l} ${Math.sin(stT * v) * l}`, w, c); O(0, 0, 12, 12, '#e6b64c', 4, 0); G.restore(); big(era === 'edo' ? Math.round(y0 - q * (y0 - 1700)) + '年' : q >= 1 ? (KAI[era].ago === 1e8 ? '1億年前' : '1万年前') : Math.round(KAI[era].ago ** q) + '年前', 0, -DH / 2 + 165, 54); }
  if (pin && st === 'pinch') for (const b of pin.list) { const [x, y, z] = b.out ? [b.x, b.y, b.z] : posT(b); G.save(); G.translate(x, y); G.scale(z * 1.25, z * 1.25); G.save(); G.rotate(b.out ? t * 18 : b.f === YA ? 1.1 : Math.sin(t * 6 + b.q) * .5); b.f(); G.restore(); if (!b.out) { O(0, -46, 25, 25, '#ffe14d', 4, 0); T0(b.num, 0, -44, 34, INK); } G.restore(); }
  G.restore();
  if (st === 'pinch' && pin) { G.save(); G.translate(W / 2, H - 62); B(-250, -30, 500, 60, 30, '#fff6df', 5, 0); T0('同じ数字を押してはね返せ！', -38, 2, 23, INK); for (let i = 0; i < MISU; i++) { const on = i < MISU - pin.miss; K(`M${158 + i * 32} 12q-16 -12 -13 -22q6 -8 13 0q7 -8 13 0q3 10 -13 22z`, on ? '#ff4d5e' : '#b9ab90', 3, 0); } G.restore(); }
  if (st === 'gift') giftDraw();
  if (ban && ban.t > 0) { const z = lim(ban.t * 4) * lim((ban.u ? 2 : 1) * 1.2 - ban.t + .7), y = SY - DH * .6; G.save(); G.translate(W / 2, y); G.scale(z, z); big(ban.s, 0, 0, 84); if (ban.u) big(ban.u, 0, 70, 34, '#fff'); G.restore(); }
  if (st === 'yaba') { const Y = YABA[yb], z = 62 + kick * 10, k = Math.min(hits, TATAKU) / TATAKU, by = SY - DH + 70; G.save(); G.translate(W / 2, by); G.rotate(Math.sin(t * 7) * .03); G.font = `${z}px ${FONT}`; G.textAlign = 'center'; G.textBaseline = 'middle'; G.lineJoin = 'round'; G.strokeStyle = INK; G.lineWidth = 16; G.strokeText(Y.n, 0, 0); G.fillStyle = '#ffe14d'; G.fillText(Y.n, 0, 0); G.restore(); G.save(); G.translate(W / 2, H - 62); B(-250, -30, 500, 60, 30, '#fff6df', 5, 0); G.save(); const p = new Path2D(); p.roundRect(-246, -26, 492, 52, 26); G.clip(p); G.fillStyle = '#7be07b'; G.fillRect(-246, -26, 492 * k, 52); G.restore(); T0('スペース連打で脱出！', 0, 2, 28, INK); G.restore(); }
}

// ================= 時間を すすめる =================
function step(d) {
  t += d; stT += d; kick = Math.max(0, kick - d * 3); shake = Math.max(0, shake - d); const to = (v, g, s) => v < g ? Math.min(g, v + d * s) : Math.max(g, v - d * s);
  if (ban) { ban.t -= d; if (ban.t <= 0) ban = null; } turn = to(turn, st === 'yaba' && YABA[yb].fx === 'flip' && hits < 99 ? 1 : 0, 3);
  for (const o of [...car, ...here]) { if (o.m < 1) { o.m = Math.min(1, o.m + d * 2.9); o.x = o.x0 + (o.tx - o.x0) * o.m; o.y = o.y0 + (o.ty - o.y0) * o.m; if (here.includes(o) && o.m > .45) o.front = false; } if (o.hop > 0) o.hop = Math.max(0, o.hop - d * 3); if (o.sayT > 0) o.sayT -= d; if (o.bye && o.m >= 1 && o.hop <= 0 && stT < 4) o.hop = 1; }
  for (const b of bits) { b.x += b.vx * d; b.y += b.vy * d; if (!b.gas) b.vy += 620 * d; b.a += d * 6; b.t -= d; } bits = bits.filter(b => b.t > 0);
  if (st === 'title') door = .2 + Math.sin(t * 1.5) * .06;
  else if (st === 'close') { door = to(door, 0, 5); if (door === 0) depart(); }
  else if (st === 'move') { if (stT > moveLen / 2) { const k = pin ? PINCH[pin.k].skin : era ? KAI[era].skin : pend !== null ? skin : ''; if (k !== skin) { skin = k; labels(); } } if (stT >= moveLen) pend !== null ? enterY() : pin ? enterP() : arrive(era || target); }
  else if (st === 'pinch') { door = to(door, 1, 5); pinchStep(d); }
  else if (st === 'gift') giftStep(d);
  else if (st === 'exit') { door = to(door, 0, 4); if (door === 0) { arrive(target); labels(); } }
  else if (st === 'yaba') { door = to(door, hits >= 99 ? 0 : 1, 5); if (hits >= 99 && door === 0) { arrive(target); labels(); } }
  else if (st === 'in') { door = to(door, 1, 4); if (door === 1) { go('open'); reached(); } }
  else if (st === 'open' && board > 0) { board -= d; if (board <= 0) { const g = guests().length; if (!g) guest(); else if (g < KYAKUMAX && rnd() < .65) guest(); } }
}
let lastT = 0; function run(n) { const d = Math.min(.05, (n - lastT) / 1000 || 0); lastT = n; step(d); frame(); requestAnimationFrame(run); }
// さいしょの 画面に ならべる
['same', 'oowa', 'tyra', 'shovel', 'unchi'].forEach((k, i) => { const o = mk(k, -380 + i * 190, 92 + i % 2 * 26); o.front = true; car.push(o); });
labels(); size(); requestAnimationFrame(run); try { document.fonts.load('20px "Mochiy Pop One"', '本花薬パンお茶そば湯すし').then(() => { for (const k in bgs) delete bgs[k]; }); } catch (e) {}   // 字が とどいたら 看板を かきなおす
