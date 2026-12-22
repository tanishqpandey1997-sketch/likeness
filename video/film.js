/* Likeness product film. Everything is drawn from t, so any frame can be rendered on its own. */
const W = 1920, H = 1080, q = new URLSearchParams(location.search), Z = +(q.get('scale') || 1);
const cv = document.getElementById('c'); cv.width = W * Z; cv.height = H * Z; const c = cv.getContext('2d');

/* ---------- every beat, in seconds ---------- */
const T = {
  pageIn: [0, 1.3], fold: [3, 4.7], sketch: [6.5, 7.4],
  cards: [7.2, 8.65, 10.1], heart: .62, fly: [.98, 1.5],
  colour: [11.45, 12.15], centre: [11.45, 12.6], labels: 12.5,
  pair: [14.6, 15.6], pins: 15.9, pinGap: .22,
  open: [17.9, 19], land: 18.75, fix: [19.75, 20.65, 21.55, 22.45], fixDur: .65,
  close: [23.45, 24.45], merge: [24.5, 25.4], logo: [26.7, 27.7], word: 27.5, end: 31
};
const LINES = [[.5, 3.05, 'This page looks fine.'], [4.1, 6.5, 'But does it look like you?'], [7, 11.4, 'Show it what you love.'], [12, 14.6, 'This is your taste.'], [15.3, 17.9, 'See what doesn\'t match.'], [18.8, 23.4, 'Fix it, one by one.'], [25, 26.7, 'Now it looks like you.']];

/* ---------- small helpers ---------- */
const cl = v => Math.max(0, Math.min(1, v)), P = (t, a, b) => cl((t - a) / (b - a)), L = (a, b, k) => a + (b - a) * k;
const out = k => 1 - Math.pow(1 - k, 4), io = k => k < .5 ? 8 * k ** 4 : 1 - Math.pow(-2 * k + 2, 4) / 2, soft = k => k * k * (3 - 2 * k), back = k => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, k) => { const x = Array.isArray(a) ? a : hex(a), y = Array.isArray(b) ? b : hex(b); return x.map((v, i) => L(v, y[i], k)); }, rgb = a => Array.isArray(a) ? `rgb(${a.map(Math.round)})` : a;
const INK = '#181d27', TILE = '#cce7ff', SKIN = '#ffe6d9', PUR = '#8a4fe0', ORA = '#ec7a3c', BTNO = '#b8480a', SK = '#e6f4ff', BLUE = '#0069e0';
const rr = (x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2))); };
const alpha = (a, f) => { if (a <= .002) return; c.save(); c.globalAlpha *= a; f(); c.restore(); };
const shadow = (a, y = 26, b = 60) => { c.shadowColor = `rgba(4,69,144,${a})`; c.shadowOffsetY = y * Z; c.shadowBlur = b * Z; }, noShadow = () => { c.shadowColor = 'transparent'; };
const SANS = 'Geist, sans-serif', SERIF = 'Charter, Georgia, serif';

/* ---------- background: one gradient whose colour drifts between shots ---------- */
const G = { v: ['#f6eeff', '#e0c8ff'], a: ['#ebf8ff', '#bfe6ff'], p: ['#fff4ee', '#ffcfb5'], s: ['#f3f9ff', '#dbeeff'] };
const GK = [[0, 'v'], [6.5, 'v'], [7.6, 'a'], [11.4, 'a'], [12.6, 'p'], [14.6, 'p'], [15.8, 's'], [23.4, 's'], [25.3, 'p'], [26.7, 'p'], [27.8, 's'], [99, 's']];
function ground(t) {
  let i = 0; while (GK[i + 1][0] < t) i++; const k = soft(P(t, GK[i][0], GK[i + 1][0])), a = G[GK[i][1]], b = G[GK[i + 1][1]], g = c.createLinearGradient(0, 0, 0, H), lift = a === b ? 0 : Math.sin(Math.PI * k) * .75, col = j => rgb(mix(mix(a[j], b[j], k), '#fdfcff', lift)); // passes through near-white, so blue to peach never turns grey
 
  g.addColorStop(0, col(0)); g.addColorStop(1, col(1)); c.fillStyle = g; c.fillRect(0, 0, W, H);
}

/* ---------- headlines: each word comes up from blurred to sharp ---------- */
function words(str, t, t0, t1, { y = 196, size = 92, col = '#0a0d12', w = 500, x = W / 2 } = {}) {
  c.save(); c.font = `${w} ${size}px ${SANS}`; c.letterSpacing = -size * .038 + 'px'; c.fillStyle = col; const ws = str.split(' '), sp = c.measureText(' ').width, m = ws.map(s => c.measureText(s).width); let px = x - (m.reduce((a, b) => a + b, 0) + sp * (ws.length - 1)) / 2;
  ws.forEach((s, i) => { const a = out(P(t, t0 + i * .075, t0 + i * .075 + .75)), b = soft(P(t, t1 - .38 + i * .03, t1 + i * .03)), o = a * (1 - b); if (o > .003) { c.save(); c.globalAlpha *= o; const bl = (1 - a) * 14 + b * 12; if (bl > .15) c.filter = `blur(${bl * Z}px)`; c.fillText(s, px, y + (1 - a) * 34 - b * 22); c.restore(); } px += m[i] + sp; }); c.restore();
}

/* ---------- the face, with numbers instead of steps so every part can move ---------- */
const FX = { r: 58, m: 9, sans: 1, serif: 0, acc: PUR, body: PUR, sk: 0, eyes: 1, mouth: 1, hair: 1, shut: 0, look: -3, tile: 1, all: 1 };
const nose = { sans: new Path2D('M124 122L112 158H126'), serif: new Path2D('M120 122V158M108 158H132M114 122H126') };
const CAP = new Path2D('M50 40H190V120H168C164 84 128 84 62 82V40Z'), BODY = new Path2D('M14 282C14 222 72 208 120 208S226 222 226 282Z');
function face(cx, cy, s, o = {}, tr = 24) {
  o = { ...FX, ...o }; const k = o.sk, dash = () => { if (k > .01) alpha(k, () => { c.setLineDash([6, 7]); c.lineWidth = 2.6; c.strokeStyle = BLUE; c.stroke(); }); };
  c.save(); c.translate(cx, cy); c.scale(s, s); c.translate(-120, -140);
  if (o.tile) { c.save(); shadow(.13 * o.tile * (1 - k * .5)); c.fillStyle = rgb(mix(TILE, SK, k)); rr(0, 0, 240, 280, tr); c.fill(); c.restore(); }
  rr(0, 0, 240, 280, tr); c.clip();
  alpha(o.hair, () => { c.fillStyle = INK; rr(76, 34, 120, 168, Math.max(4, o.r * 1.05)); c.fill(); });
  c.fillStyle = rgb(mix(SKIN, SK, k)); c.fillRect(97, 178, 46, 48);
  c.fillStyle = rgb(mix(o.body, SK, k)); c.fill(BODY); if (k > .01) { c.save(); alpha(k, () => { c.setLineDash([6, 7]); c.lineWidth = 2.6; c.strokeStyle = BLUE; c.stroke(BODY); }); c.restore(); }
  alpha(.08 * (1 - k), () => { c.fillStyle = INK; c.fillRect(97, 196, 46, 16); });
  c.fillStyle = rgb(mix(SKIN, SK, k)); rr(62, 52, 116, 150, o.r); c.fill(); dash();
  if (o.hair > 0) { c.save(); rr(61, 51, 118, 152, o.r ? o.r + 1 : 0); c.clip(); c.translate(0, (1 - o.hair) * -60); c.fillStyle = INK; c.fill(CAP); c.restore(); }
  alpha(o.eyes, () => { const v = Math.max(.06, 1 - o.shut); for (const x of [94, 146]) { c.save(); c.translate(x, 128); c.scale(o.eyes, v * o.eyes); c.beginPath(); c.arc(0, 0, 9, 0, 7); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.5; c.stroke(); c.beginPath(); c.arc(o.look, 0, 5.2, 0, 7); c.fillStyle = INK; c.fill(); c.restore(); } c.fillStyle = INK; const w = 32 * o.eyes; c.fillRect(94 - w / 2, 101, w, 7); c.fillRect(146 - w / 2, 101, w, 7); });
  c.lineWidth = 3; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = INK; for (const n of ['sans', 'serif']) if (o[n] > .01) { c.save(); c.setLineDash([o[n] * 80, 200]); c.globalAlpha *= cl(o[n] * 3); c.stroke(nose[n]); c.restore(); }
  alpha(o.mouth, () => { const w = 46 * L(.3, 1, o.mouth); c.fillStyle = rgb(o.acc); rr(120 - w / 2, 170, w, 18, o.m); c.fill(); });
  c.restore();
}
const YOU = { r: 0, m: 0, sans: 0, serif: 1, acc: ORA, body: ORA };
const blink = t => { let v = 0; for (const b of [5.45, 13.4, 16.95, 25.75, 26.05]) v = Math.max(v, 1 - Math.abs(t - b) / .09); return cl(v); };
const spot = (cx, cy, s, x, y) => [cx + (x - 120) * s, cy + (y - 140) * s];

/* ---------- the example page, drawn in its own 1080 by 640 space ---------- */
const PW = 1080, PH = 640, POT = [new Path2D('M28 40h64c0 26-14 38-32 38S28 66 28 40Z'), new Path2D('M52 12h16v18c14 6 20 18 20 28 0 14-12 20-28 20S32 72 32 58c0-10 6-22 20-28Z'), new Path2D('M38 26h40v8h8a12 12 0 0 1 0 28h-9c-3 10-9 16-19 16-14 0-20-14-20-52Zm40 16v12h6a6 6 0 0 0 0-12Z')];
const CARD = i => ({ x: 56 + i * 330, y: 392, w: 308, h: 200 }), BTN = { x: 56, y: 294, w: 246, h: 62 };
function pageBits(o) {   // o: serif 0..1, r cards, b button radius, hue 0..1, bare 0..1 hides the words
  const a = 1 - (o.bare || 0), acc = mix(PUR, BTNO, o.hue), ct = mix('#f1e8ff', '#ffe6d8', o.hue);
  alpha(a, () => { c.fillStyle = '#0a0d12'; c.font = `600 23px ${SANS}`; c.fillText('Kiln & Co', 56, 66); c.font = `400 20px ${SANS}`; c.fillText('Shop', 898, 66); c.fillText('Visit', 978, 66); });
  const line = (f, k, ls, w) => { if (k * a > .003) { c.save(); c.globalAlpha *= k * a; if (k < .995) c.filter = `blur(${(1 - k) * 10 * Z}px)`; c.font = `${w} 80px ${f}`; c.letterSpacing = ls; c.fillStyle = '#0a0d12'; c.fillText('Slow objects', 54, 174); c.fillText('for quiet rooms', 54, 256); c.restore(); } };
  line(SANS, cl(1 - o.serif * 2), '-2.800px', 500); line(SERIF, cl(o.serif * 2 - 1), '-1.600px', 400);
  if (o.solid !== 0) { c.fillStyle = rgb(acc); rr(BTN.x, BTN.y, BTN.w, BTN.h, o.b); c.fill(); }
  alpha(a, () => { c.fillStyle = '#fff'; c.font = `600 21px ${SANS}`; c.textAlign = 'center'; c.fillText('See the collection', BTN.x + BTN.w / 2, BTN.y + 38.500); c.textAlign = 'left'; });
  for (let i = 0; i < 3; i++) { const k = CARD(i); if (o.solid !== 0) { c.fillStyle = rgb(ct); rr(k.x, k.y, k.w, k.h, o.r); c.fill(); } alpha(a, () => { c.save(); c.translate(k.x + k.w / 2 - 102, k.y + 22); c.scale(1.7, 1.7); c.fillStyle = rgb(acc); c.fill(POT[i]); c.restore(); }); }
}
const BAD = { serif: 0, r: 44, b: 31, hue: 0 };

/* ---------- small sites you love ---------- */
const SITES = [{ t: ['Clay', 'and fire'], b: '#fff', i: '#24110a', a: BTNO, k: '#ffe0cf' }, { t: ['The heat', 'issue'], b: '#ff7a2f', i: '#24110a', a: '#24110a', k: '#ffa26e' }, { t: ['Sunday', 'paper'], b: '#fff3ea', i: '#24110a', a: BTNO, k: '#f7d3bd' }];
function site(d, cx, cy, s, a = 1, r = 0) {
  if (a <= 0 || s <= 0) return; c.save(); c.globalAlpha *= a; c.translate(cx, cy); c.rotate(r); c.scale(s, s); c.translate(-300, -225); c.save(); shadow(.16); c.fillStyle = d.b; rr(0, 0, 600, 450, 22); c.fill(); c.restore(); c.clip(); c.fillStyle = d.i; c.font = `500 104px ${SERIF}`; c.letterSpacing = '-2px'; c.fillText(d.t[0], 44, 134); c.fillText(d.t[1], 44, 236); c.fillStyle = d.a; c.fillRect(46, 268, 134, 48); c.fillStyle = d.k; c.fillRect(46, 350, 244, 120); c.fillRect(310, 350, 244, 120); c.restore();
}
const HEART = new Path2D('M10 16.500S3 12.400 3 7.600A3.600 3.600 0 0 1 10 6a3.600 3.600 0 0 1 7 1.600c0 4.800-7 8.900-7 8.900Z');
function heart(x, y, k) { if (k <= 0) return; c.save(); c.translate(x, y); c.scale(k, k); c.fillStyle = BLUE; c.strokeStyle = '#fff'; c.lineWidth = 7; c.beginPath(); c.arc(0, 0, 52, 0, 7); c.fill(); c.stroke(); c.scale(3, 3); c.translate(-10, -10.800); c.fillStyle = '#fff'; c.fill(HEART); c.restore(); }
function pin(n, x, y, k, a = 1) { if (k <= 0 || a <= 0) return; c.save(); c.globalAlpha *= a; c.translate(x, y); c.scale(k, k); c.beginPath(); c.arc(0, 0, 27, 0, 7); c.fillStyle = BLUE; c.fill(); c.lineWidth = 5; c.strokeStyle = '#fff'; c.stroke(); c.fillStyle = '#fff'; c.font = `600 29px ${SANS}`; c.textAlign = 'center'; c.fillText(n, 0, 10.500); c.restore(); }
function tag(s, x, y, a, size = 34, al = 'center', col = '#0a0d12', w = 500) { alpha(a, () => { c.font = `${w} ${size}px ${SANS}`; c.letterSpacing = -size * .02 + 'px'; c.textAlign = al; c.fillStyle = col; c.fillText(s, x, y); }); }

/* ---------- shots ---------- */
const CY = 636, BIG = 2.12;                                     // where a single face sits
const PX = (W - PW) / 2, PY = 318;
function drift(t, a, b, amt, f) { const k = 1 + amt * P(t, a, b); c.save(); c.translate(W / 2, 620); c.scale(k, k); c.translate(-W / 2, -620); f(); c.restore(); }

// 1 to 2: the page folds into a face. Every block of the page becomes one part of it.
function fold(t) {
  const [a, b] = T.fold, d = b - a, e = (s, l = .62) => io(P(t, a + d * s, a + d * Math.min(1, s + l)));
  const F = (x, y, w, h) => [...spot(W / 2, CY, BIG, x, y), w * BIG, h * BIG], pg = (x, y, w, h) => [PX + x, PY + y, w, h], M = (p, f, k, lift = 0) => p.map((v, i) => L(v, f[i], k) - (i === 1 ? Math.sin(k * Math.PI) * lift : 0));
  const kt = e(.16, .6), tile = M([PX, PY, PW, PH], F(0, 0, 240, 280), kt), bare = soft(P(t, a, a + .3));
  c.save(); shadow(.13); c.fillStyle = rgb(mix('#ffffff', TILE, e(.2, .5))); rr(...tile, L(28, 24 * BIG, kt)); c.fill(); c.restore();
  if (bare < 1) { c.save(); c.translate(PX, PY); pageBits({ ...BAD, bare, solid: 0 }); c.restore(); }
  c.save(); if (kt > .6) { rr(...tile, L(28, 24 * BIG, kt)); c.clip(); }
  const ct = '#f1e8ff', card = i => { const k = CARD(i); return pg(k.x, k.y, k.w, k.h); };
  let k = e(.12); { const x = M(card(2), F(76, 34, 120, 168), k, 60); c.fillStyle = rgb(mix(ct, INK, soft(cl(k * 1.4)))); rr(...x, L(44, 58 * 1.05 * BIG, k)); c.fill(); }
  { const nk = e(.45, .4), x = F(97, 178, 46, 48); c.fillStyle = SKIN; c.fillRect(x[0], x[1] + (1 - nk) * 60, x[2] * nk, x[3] * nk); }
  k = e(.04); { const [x, y, w, h] = card(0), A = [[x, y + 44], [x, y + 20], [x + 20, y], [x + 44, y], [x + w - 44, y], [x + w - 20, y], [x + w, y + 20], [x + w, y + 44], [x + w, y + h], [x, y + h]], B = [[14, 282], [14, 222], [72, 208], [120, 208], [120, 208], [168, 208], [226, 222], [226, 282], [226, 282], [14, 282]].map(p => spot(W / 2, CY, BIG, ...p)), p = A.map((v, i) => [L(v[0], B[i][0], k), L(v[1], B[i][1], k) + Math.sin(k * Math.PI) * 30]);
    c.fillStyle = rgb(mix(ct, PUR, soft(k))); c.beginPath(); c.moveTo(...p[0]); c.bezierCurveTo(...p[1], ...p[2], ...p[3]); c.lineTo(...p[4]); c.bezierCurveTo(...p[5], ...p[6], ...p[7]); c.lineTo(...p[8]); c.lineTo(...p[9]); c.closePath(); c.fill(); }
  { const s = e(.6, .35), x = F(97, 196, 46, 16); alpha(.08 * s, () => { c.fillStyle = INK; c.fillRect(...x); }); }
  c.restore(); c.save();
  k = e(.18); const hd = M(card(1), F(62, 52, 116, 150), k, 40), hr = L(44, 58 * BIG, k); c.fillStyle = rgb(mix(ct, SKIN, soft(k))); rr(...hd, hr); c.fill();
  { const h = e(.55, .42); if (h > 0) { c.save(); rr(...hd, hr); c.clip(); const [x, y] = spot(W / 2, CY, BIG, 0, 0); c.translate(x, y - (1 - h) * 140); c.scale(BIG, BIG); c.fillStyle = INK; c.fill(CAP); c.restore(); } }
  // nav links become eyes
  [[898, 48, 48, 20, 94], [978, 48, 42, 20, 146]].forEach(([x, y, w, h, ex], i) => { const k = e(.22 + i * .05), v = M(pg(x, y, w, h), F(ex - 9, 119, 18, 18), k, 0); alpha(bare, () => { c.fillStyle = rgb(mix(INK, '#ffffff', soft(P(k, .6, 1)))); rr(...v, 40); c.fill(); if (k > .5) alpha(P(k, .5, .9), () => { c.lineWidth = 2.5 * BIG; c.strokeStyle = INK; c.stroke(); const s = P(k, .75, 1); c.fillStyle = INK; c.beginPath(); c.arc(v[0] + v[2] / 2 - 3 * BIG * s, v[1] + v[3] / 2, 5.2 * BIG * s, 0, 7); c.fill(); }); }); });
  // headline lines become eyebrows
  [[56, 114, 440, 62, 78], [56, 196, 560, 62, 130]].forEach(([x, y, w, h, bx], i) => { const v = M(pg(x, y, w, h), F(bx, 101, 32, 7), e(.1 + i * .06)); alpha(bare, () => { c.fillStyle = INK; rr(...v, L(14, 0, e(.1 + i * .06))); c.fill(); }); });
  { const n = e(.78, .22); if (n > 0) { const [x, y] = spot(W / 2, CY, BIG, 0, 0); c.save(); c.translate(x, y); c.scale(BIG, BIG); c.lineWidth = 3; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = INK; c.setLineDash([n * 80, 200]); c.globalAlpha *= cl(n * 4); c.stroke(nose.sans); c.restore(); } }
  k = e(.26); { const v = M(pg(BTN.x, BTN.y, BTN.w, BTN.h), F(97, 170, 46, 18), k, 0); c.fillStyle = PUR; rr(...v, L(31, 9 * BIG, k)); c.fill(); }
  c.restore();
}

function render(t) {
  c.setTransform(Z, 0, 0, Z, 0, 0); c.globalAlpha = 1; c.filter = 'none'; ground(t); const shut = blink(t);

  if (t < T.fold[0]) drift(t, 0, T.fold[0], 0, () => { const k = out(P(t, ...T.pageIn)), s = L(.9, 1, out(P(t, 0, T.fold[0]))); c.save(); c.translate(W / 2, PY + PH / 2 + (1 - k) * 560); c.scale(s, s); c.translate(-PW / 2, -PH / 2); c.save(); shadow(.13); c.fillStyle = '#fff'; rr(0, 0, PW, PH, 28); c.fill(); c.restore(); pageBits(BAD); c.restore(); });
  else if (t < T.fold[1]) fold(t);
  else if (t < T.pair[0]) {
    const sk0 = soft(P(t, ...T.sketch)), mv = io(P(t, ...T.sketch)), col = soft(P(t, ...T.colour)), ce = io(P(t, ...T.centre)), land = i => T.cards[i] + T.fly[1], g = i => io(P(t, land(i) - .1, land(i) + .5));
    const x = L(L(W / 2, 1330, mv), W / 2, ce), push = 1 + .035 * soft(P(t, T.fold[1], T.sketch[0])) * (1 - mv) + .03 * P(t, T.centre[1], T.pair[0]), s = BIG * push, learnt = t > T.sketch[1];
    const you = learnt, gone = 1 - soft(P(t, T.sketch[0], T.sketch[0] + .5));
    // cards sit behind the face so they look absorbed by it
    const order = [2, 1, 0]; const bump = 1 + .035 * [0, 1, 2].reduce((v, i) => v + Math.sin(Math.PI * P(t, land(i) - .08, land(i) + .42)), 0);
    face(x, CY, s * bump, { shut, sk: sk0 * (1 - col), r: L(58, 0, g(0)), eyes: you ? Math.max(g(0), 0) : gone, sans: you ? 0 : gone, serif: you ? g(1) : 0, mouth: you ? g(1) : gone, m: you ? 0 : 9, acc: you ? ORA : PUR, body: you ? ORA : PUR, hair: you ? col : gone, look: t > T.sketch[1] && t < T.colour[0] ? L(-3, -4, g(0)) : -3 });
    for (const i of order) { const a = T.cards[i], u = t - a; if (u < 0 || u > T.fly[1]) continue; const inn = out(P(u, 0, .75)), f = io(P(u, ...T.fly)), tx = x, ty = CY + (i ? 40 : -10);
      const cx = L(L(-420, 610, inn), tx, f), cy = L(CY, ty, f) - Math.sin(f * Math.PI) * 90, sc = L(1.12 + .03 * u, .1, f); site(SITES[i], cx, cy, sc, 1 - soft(P(f, .82, 1)), L(-.05, 0, inn) * 1.2 + f * .12);
      heart(cx + 300 * sc, cy + 208 * sc, back(P(u, T.heart, T.heart + .32)) * Math.min(1, sc * 1.1)); }
    // what the face says about you
    [['Serif headlines', 'Your nose', -1, 520], ['Sharp corners', 'Your head', 1, 520], ['Square buttons', 'Your mouth', -1, 740], ['Orange', 'Your shirt', 1, 740]].forEach(([h, sub, side, y], i) => { const a = out(P(t, T.labels + i * .13, T.labels + i * .13 + .7)) * (1 - soft(P(t, T.pair[0] - .4, T.pair[0] - .05))), xx = W / 2 + side * (330 + (1 - a) * -36), al = side < 0 ? 'right' : 'left'; tag(h, xx, y, a, 42, al); tag(sub, xx, y + 42, a, 28, al, '#5f4b40', 400); });
  } else if (t < T.close[1] + .05 || t < T.logo[0]) {
    const inn = io(P(t, ...T.pair)), op = io(P(t, ...T.open)), cs = io(P(t, ...T.close)), mg = io(P(t, ...T.merge)), S2 = 1.86, fx = T.fix.map(a => io(P(t, a, a + T.fixDur)));
    const sBase = L(BIG * 1.03, S2, inn), hold = 1 + .02 * P(t, T.pair[1], T.open[0]) * (1 - op);
    let yx = L(W / 2, 664, inn), px = L(W + 420, 1256, inn), ys = sBase * hold, ps = S2 * hold;
    yx = L(yx, -420, op); px = L(px, 1540, op); ps = L(ps, 1.72, op);
    yx = L(yx, 664, cs); px = L(px, 1256, cs); ps = L(ps, S2, cs); ys = L(ys, S2, cs);
    yx = L(yx, W / 2, mg); px = L(px, W / 2, mg); const ms = L(1, BIG / S2, mg) * (1 + .025 * P(t, T.merge[1], T.logo[0])); ys *= ms; ps *= ms;
    // the page opens out of its own face, then folds back into it
    const o = op * (1 - cs), pw = 1130, ph = pw * PH / PW, R = [150, 312, pw, ph];
    if (o > .001) { const f = [px - 120 * ps, CY - 140 * ps, 240 * ps, 280 * ps], r = R.map((v, i) => L(f[i], v, o)), z = r[2] / PW; c.save(); shadow(.13 * cl(o * 3)); c.fillStyle = rgb(mix(TILE, '#ffffff', cl(o * 1.6))); rr(...r, L(24 * ps, 28, o)); c.fill(); c.restore();
      alpha(soft(P(o, .72, 1)), () => { c.save(); rr(...r, 28); c.clip(); c.translate(r[0], r[1]); c.scale(z, z); pageBits({ serif: fx[0], r: L(44, 0, fx[1]), b: L(31, 0, fx[2]), hue: fx[3] }); c.restore(); }); }
    if (mg < 1) face(yx, CY, ys, { ...YOU, shut });
    face(px, CY, ps, { shut, sans: cl(1 - fx[0] * 2), serif: cl(fx[0] * 2 - 1), r: L(58, 0, fx[1]), m: L(9, 0, fx[2]), acc: mix(PUR, ORA, fx[3]), body: mix(PUR, ORA, fx[3]), look: L(-3, -4, o) });
    const la = soft(P(t, T.pair[1] - .4, T.pair[1])) * (1 - soft(P(t, T.open[0], T.open[0] + .3))); tag('You', yx, 960, la, 36); tag('This page', px, 960, la, 36);
    // numbers: on the face first, then they fly to the exact spot on the page
    const z = pw / PW, on = (x, y) => [R[0] + x * z, R[1] + y * z], FP = [[120, 150], [180, 72], [154, 179], [60, 254]], PP = [on(640, 222), on(364, 392), on(330, 325), on(1024, 392)];
    if (t < T.close[0]) for (let i = 0; i < 4; i++) { const k = back(P(t, T.pins + i * T.pinGap, T.pins + i * T.pinGap + .35)), m = io(P(t, T.land - .5 + i * .1, T.land + .35 + i * .1)), a = spot(px, CY, ps, ...FP[i]), b = PP[i], pop = 1 + .28 * Math.sin(Math.PI * P(t, T.fix[i] - .3, T.fix[i] + .1)), off = P(t, T.fix[i] + .3, T.fix[i] + .65);
      if (t > T.pins + i * T.pinGap) pin(i + 1, L(a[0], b[0], m), L(a[1], b[1], m) - Math.sin(m * Math.PI) * 130, k * L(1, 1.1, m) * pop * (1 - io(off))); }
    // one soft ring as the two become one
    const w = P(t, T.merge[1] - .12, T.merge[1] + 1); if (w > 0 && w < 1) alpha((1 - w) * .5, () => { const g = 1 + out(w) * .32, ww = 240 * BIG * g, hh = 280 * BIG * g; c.lineWidth = 5; c.strokeStyle = '#fff'; rr(W / 2 - ww / 2, CY - hh / 2, ww, hh, 24 * BIG * g); c.stroke(); });
  } else {
    // the face becomes the logo
    const k = io(P(t, ...T.logo)), wd = io(P(t, T.word - .1, T.word + .8)), s0 = BIG * 1.025, w = L(240 * s0, 176, k), h = L(280 * s0, 176, k), y = L(CY, 470, k); c.font = `600 168px ${SANS}`; c.letterSpacing = '-7.400px'; const tw = c.measureText('Likeness').width, full = 176 + 44 + tw, x = L(W / 2, W / 2 - full / 2 + 88, wd);
    c.save(); shadow(.13 * (1 - k)); c.fillStyle = rgb(mix(TILE, BLUE, soft(k))); rr(x - w / 2, y - h / 2, w, h, L(24 * s0, 44, k)); c.fill(); c.restore(); c.save(); rr(x - w / 2, y - h / 2, w, h, L(24 * s0, 44, k)); c.clip();
    // same head, from portrait to icon: outline, fringe, eyes and mouth all travel
    const zi = 176 / 128, I = (a, b) => [x + (a - 64) * zi, y + (b - 64) * zi], zf = L(s0, s0 * .52, k), Q = (a, b) => [x + (a - 120) * zf, y + (b - 140) * zf], M = (f, i, e = k) => { const A = Q(f[0], f[1]), B = I(i[0], i[1]); return [L(A[0], B[0], e), L(A[1], B[1], e), L(f[2] * zf, i[2] * zi, e), L(f[3] * zf, i[3] * zi, e)]; };
    alpha(1 - P(k, .1, .5), () => { const n = M([97, 178, 46, 48], [52, 84, 24, 10]); c.fillStyle = SKIN; c.fillRect(...n); });
    { c.save(); const [bx, by] = Q(120, 208); c.translate(bx, by + k * 260); c.scale(zf, zf); c.translate(-120, -208); c.fillStyle = ORA; c.fill(BODY); c.restore(); }
    { const b = M([76, 34, 120, 168], [26, 20, 76, 70]), r = L(4 * zf, 38 * zi, k), r2 = L(4 * zf, 6 * zi, k); c.fillStyle = INK; c.beginPath(); c.roundRect(...b, [r, r, r2, r2]); c.fill(); }
    { const b = M([62, 52, 116, 150], [36, 60, 56, 50]), r = L(0, 28 * zi, k); c.fillStyle = SKIN; c.beginPath(); c.roundRect(...b, [0, 0, r, r]); c.fill(); const g = 1 - P(k, .15, .75); if (g > 0) { c.save(); c.clip(); const [a, d] = Q(0, 0); c.translate(a, d - (1 - g) * 90); c.scale(zf, zf); c.fillStyle = INK; c.fill(CAP); c.restore(); } }
    [[94, 52], [146, 76]].forEach(([a, b]) => { const v = M([a - 9, 119, 18, 18], [b - 6, 67, 12, 12]), kk = soft(P(k, .3, .9)); c.save(); c.beginPath(); c.arc(v[0] + v[2] / 2, v[1] + v[3] / 2, v[2] / 2, 0, 7); c.fillStyle = rgb(mix('#ffffff', INK, kk)); c.fill(); alpha(1 - kk, () => { c.lineWidth = 2.5 * zf; c.strokeStyle = INK; c.stroke(); c.beginPath(); c.arc(v[0] + v[2] / 2 - 3 * zf, v[1] + v[3] / 2, 5.2 * zf, 0, 7); c.fillStyle = INK; c.fill(); }); c.restore(); });
    alpha(1 - P(k, 0, .35), () => { c.save(); const [a, b] = Q(0, 0); c.translate(a, b); c.scale(zf, zf); c.fillStyle = INK; c.fillRect(78, 101, 32, 7); c.fillRect(130, 101, 32, 7); c.lineWidth = 3; c.lineCap = 'round'; c.strokeStyle = INK; c.stroke(nose.serif); c.restore(); });
    { const m = M([97, 170, 46, 18], [51, 88, 26, 9]); c.fillStyle = rgb(mix(ORA, BLUE, soft(k))); rr(...m, L(0, 4.5 * zi, k)); c.fill(); } c.restore();
    const wa = out(P(t, T.word + .15, T.word + 1)); if (wa > 0) { c.save(); c.globalAlpha = wa; if (wa < .99) c.filter = `blur(${(1 - wa) * 16 * Z}px)`; c.font = `600 168px ${SANS}`; c.letterSpacing = '-7.400px'; c.fillStyle = '#0a0d12'; c.fillText('Likeness', x + 88 + 44 - (1 - wa) * 40, 470 + 60); c.restore(); }
    words('Free for Chrome', t, T.word + .75, 99, { y: 690, size: 54, w: 400, col: '#535862' }); words('likeness-extension.vercel.app', t, T.word + 1.25, 99, { y: 792, size: 46, col: BLUE });
  }
  for (const [a, b, s] of LINES) if (t > a && t < b + .3) words(s, t, a, b);
}
window.EVENTS = [{ name: 'page.in', t: .1 }, { name: 'fold', t: T.fold[0] }, { name: 'face', t: T.fold[1] }, ...T.cards.flatMap((a, i) => [{ name: 'card' + i, t: a }, { name: 'heart' + i, t: a + T.heart + .15 }, { name: 'land' + i, t: a + T.fly[1] }]), { name: 'taste', t: T.centre[1] }, { name: 'pair', t: T.pair[0] }, ...[0, 1, 2, 3].flatMap(i => [{ name: 'pin' + i, t: T.pins + i * T.pinGap + .1 }, { name: 'fix' + i, t: T.fix[i] + .1 }]), { name: 'open', t: T.open[0] }, { name: 'merge', t: T.merge[1] }, { name: 'logo', t: T.logo[1] }];
window.TOTAL = T.end; window.renderAt = render;
window.ready = Promise.all(['400', '500', '600'].map(w => document.fonts.load(w + ' 40px Geist'))).then(() => { if (q.has('t')) render(+q.get('t')); else { const s = performance.now(); (function f(n) { render(Math.max(0, (n - s) / 1000) % T.end); requestAnimationFrame(f); })(s); } return true; });
