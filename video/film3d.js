/* Likeness film in 3D. The whole scene is posed from t, so any frame can be rendered on its own. */
import { THREE, Studio, Solid, picture, rr, bust, fringe, blend, cl, P, L, out, io, soft, spring, mix } from './studio.js';
import { UPM, LETTERS } from './wordmark.js';
const W = 1920, H = 1080, q = new URLSearchParams(location.search), Z = +(q.get('scale') || 1), TAKES = +(q.get('takes') || 8);
const cv = document.getElementById('c'); cv.width = W * Z; cv.height = H * Z; const c = cv.getContext('2d');

/* ---------- every beat, in seconds. The music runs at 100 beats a minute, so everything lands on a multiple of 0.3 ---------- */
const T = { page: [0, 1.5], fold: [3, 4.95], sketch: [6.6, 7.5], cards: [7.2, 8.7, 10.2], heart: .6, fly: [.98, 1.5], fill: 11.7, centre: [11.7, 12.9], labels: 12.9, pair: [15, 16.2], pins: 16.5, gap: .3, open: [18.6, 19.8], land: 19.5, press: 20.4, fix: [20.85, 21.3, 21.75, 22.2], fixDur: .6, scan: [22.95, 24.15], match: 24.3, close: [25.2, 26.25], merge: [26.1, 27], doc: [28.8, 29.85], rows: 29.7, logo: [33.6, 34.55], word: 34.5, end: 38.4 };
const LINES = [[.6, 3.05, 'This page looks fine.'], [4.5, 6.7, 'But does it look like you?'], [7.2, 11.6, 'Show it what you love.'], [12.3, 15.1, 'This is your taste.'], [15.9, 18.6, 'See what doesn\'t match.'], [19.5, 22.6, 'Fix it in one press.'], [22.95, 25.15, 'Then it checks itself.'], [26.7, 28.8, 'Now it looks like you.'], [29.7, 33.4, 'Give your taste to your AI.']];
const INK = '#141821', TILE = '#b5dbff', SKIN = '#ffd9c6', PUR = '#7d3fdd', ORA = '#f0702a', BLUE = '#0069e0', WHITE = '#ffffff', PALE = '#e6d8ff', PEACH = '#ffd9c4', BTNO = '#c2470a';
const SANS = 'Geist, sans-serif', SERIF = 'Charter, Georgia, serif', CY = 640, BIG = 2.12, PW = 1080, PH = 640;
let st, scene;
const G = (...k) => { const g = new THREE.Group(); g.add(...k); return g; };
const key = (t, ks) => { let i = 0; while (i < ks.length - 2 && ks[i + 1][0] < t) i++; return L(ks[i][1], ks[i + 1][1], soft(P(t, ks[i][0], ks[i + 1][0]))); };
const blob = (r, color, o) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 28), new THREE.MeshPhysicalMaterial({ color, roughness: .3, clearcoat: .6, ...o })); m.castShadow = m.receiveShadow = true; return m; };
const stick = (a, b, r, color) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), m = new THREE.Mesh(new THREE.CapsuleGeometry(r, d, 8, 16), new THREE.MeshPhysicalMaterial({ color, roughness: .45 })); m.position.set((a[0] + b[0]) / 2, -(a[1] + b[1]) / 2, 0); m.rotation.z = Math.atan2(-(b[1] - a[1]), b[0] - a[0]) - Math.PI / 2; m.castShadow = true; return m; };
const centred = (ch, x, y) => { const g = G(...ch); for (const k of ch) { k.position.x -= x; k.position.y += y; } g.position.set(x, -y, 0); return g; };
const size = (m, k) => { m.visible = k > .004; m.scale.setScalar(Math.max(.004, k)); };

/* ---------- a face ---------- */
const HB = r => L(5, 22, r / 58); // sharp taste is cut like wood, round taste is puffed up like a balloon
const FZ = { tile: [-26, 26, 6], hair: [0, 27], neck: [0, 22, 3], body: [0, 40, 11], head: [6, 46], fringe: [18, 42, 5], brow: [48, 11, 3], mouth: [46, 16] };
class Face {
  constructor() {
    const S = (n, co, o) => (this[n] = new Solid(co, o));
    S('tile', TILE, { roughness: .6 }); S('hair', INK); S('neck', SKIN); S('body', PUR); S('head', SKIN, { roughness: .6, clearcoat: .15 }); S('fringe', INK); S('mouth', PUR, { roughness: .28, clearcoat: .8 }); S('b0', INK); S('b1', INK);
    this.eyes = [94, 146].map(x => {
      const ring = new Solid(INK); ring.shape(rr(-11.5, -11.5, 23, 23, 12), -1, 5, 2);
      const w = blob(9.6, '#ffffff', { roughness: .15 }); w.scale.z = .6; w.position.z = 2;
      const p = blob(5.6, INK, { roughness: .1, clearcoat: 1 }); p.scale.z = .55; p.position.z = 6;
      const g = G(ring, w, p); g.p = p; g.w = w; g.position.set(x, -128, 51); return g;
    });
    this.sans = centred([stick([124, 122], [112, 157], 2.1, INK), stick([112, 157], [126, 157], 2.1, INK)], 119, 140);
    this.serif = centred([stick([120, 122], [120, 157], 2.1, INK), stick([108, 157], [132, 157], 2.1, INK), stick([114, 122], [126, 122], 2.1, INK)], 120, 140);
    this.sans.position.z = this.serif.position.z = 53;
    const bead = this.beads = new THREE.InstancedMesh(new THREE.SphereGeometry(2.5, 16, 12), new THREE.MeshPhysicalMaterial({ color: BLUE, roughness: .3, clearcoat: .5 }), 104); bead.castShadow = true; bead.frustumCulled = false;
    const inner = this.inner = G(this.tile, this.hair, this.neck, this.body, this.head, this.fringe, this.mouth, this.b0, this.b1, ...this.eyes, this.sans, this.serif, bead);
    inner.position.set(-120, 140, 0); this.g = G(inner); scene.add(this.g); this.bodyPts = bust();
  }
  set(o) {
    o = { x: 0, y: 540 - CY, z: 0, s: BIG, yaw: 0, pitch: 0, r: 58, m: 9, acc: PUR, sans: 1, serif: 0, skull: 1, hair: 1, body: 1, eyes: 1, mouth: 1, brow: 1, bead: 0, beadOut: 0, shut: 0, look: 0, wake: 1, hop: [0, 0, 0, 0], ...o };
    const g = this.g, [hn, hh, hm, hb] = o.hop; g.visible = true; g.position.set(o.x, o.y, o.z); g.rotation.set(o.pitch, o.yaw, 0); g.scale.setScalar(o.s);
    this.tile.shape(rr(0, 0, 240, 280, 24), ...FZ.tile);
    this.hair.shape(rr(76, 34, 120, 168, Math.max(4, o.r * 1.05)), ...FZ.hair, HB(o.r) * .6); size(this.hair, o.hair);
    this.neck.shape(rr(97, 178, 46, 48, 3), ...FZ.neck); size(this.neck, o.skull);
    this.body.shape(this.bodyPts, FZ.body[0], FZ.body[1] + hb * 20, FZ.body[2]).paint(o.acc); size(this.body, o.body);
    this.head.shape(rr(62, 52, 116, 150, o.r), ...FZ.head, HB(o.r)); size(this.head, o.skull * (1 + hh * .07));
    this.fringe.shape(fringe(o.r), 18, 42, L(2.4, 5, o.r / 58)); size(this.fringe, o.hair * (1 + hh * .07));
    this.mouth.shape(rr(97, 170, 46, 18, o.m), FZ.mouth[0] + hm * 16, FZ.mouth[1], L(3, 8, o.m / 9)).paint(o.acc); size(this.mouth, o.mouth * (1 + hm * .3));
    [this.b0, this.b1].forEach((b, i) => { b.shape(rr(78 + i * 52, 101, 32, 7, 1.5), ...FZ.brow); size(b, o.brow); });
    this.eyes.forEach(e => { e.visible = o.eyes > .004; e.scale.set(o.eyes || .01, (o.eyes || .01) * Math.max(.09, 1 - o.shut), o.eyes || .01); e.p.position.x = o.look; e.w.scale.set(o.wake, o.wake, .6 * o.wake); e.p.scale.set(o.wake, o.wake, .55 * o.wake); });
    size(this.sans, o.sans * (1 + hn * .3)); size(this.serif, o.serif * (1 + hn * .3));
    this.beads.visible = o.bead > .001 && o.beadOut < .999;
    if (this.beads.visible) {
      const M = new THREE.Matrix4(), walk = (pts, n, from, open) => {
        const seg = [0], p = open ? pts : [...pts, pts[0]]; for (let i = 1; i < p.length; i++) seg.push(seg[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
        const all = seg.at(-1); let j = 1;
        for (let i = 0; i < n; i++) { const d = i / (open ? n - 1 : n) * all; while (j < seg.length - 1 && seg[j] < d) j++; const f = (d - seg[j - 1]) / (seg[j] - seg[j - 1] || 1), u = i / n, k = Math.max(1e-4, spring(P(o.bead, u * .6, u * .6 + .4)) * (1 - soft(P(o.beadOut, u * .5, u * .5 + .5)))); M.makeScale(k, k, k); M.setPosition(L(p[j - 1][0], p[j][0], f), -L(p[j - 1][1], p[j][1], f), 4 + (1 - k) * 14); this.beads.setMatrixAt(from + i, M); }
      };
      walk(rr(62, 52, 116, 150, o.r), 56, 0); walk(this.bodyPts.slice(0, 48), 48, 56, true); this.beads.instanceMatrix.needsUpdate = true;
    }
  }
  at(x, y, z) { this.g.updateMatrixWorld(true); return this.inner.localToWorld(new THREE.Vector3(x, -y, z)); }
}

/* ---------- the example page ---------- */
const CARD = i => [56 + i * 330, 392, 308, 200], BTN = [56, 294, 246, 62];
function pots() {
  const lathe = pts => { const m = new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(p => new THREE.Vector2(...p))).getPoints(60), 72), new THREE.MeshPhysicalMaterial({ color: PUR, roughness: .22, clearcoat: .9, clearcoatRoughness: .15, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; return m; };
  const bowl = lathe([[0, -34], [26, -33], [48, -14], [57, 22], [54, 22], [44, -10], [22, -26], [0, -27]]), vase = lathe([[0, -52], [28, -50], [43, -22], [30, 8], [14, 26], [15, 50], [11, 50], [10, 26], [0, 20]]), cup = lathe([[0, -42], [26, -41], [36, -24], [38, 36], [34, 36], [31, -22], [0, -32]]);
  const ear = new THREE.Mesh(new THREE.TorusGeometry(19, 6, 20, 48), cup.material); ear.position.set(40, 2, 0); ear.castShadow = true; cup.add(ear);
  return [bowl, vase, cup].map(m => { const tilt = G(m); tilt.rotation.x = .24; const g = G(tilt); g.spin = m; return g; });
}
class Page {
  constructor() {
    this.slab = new Solid(WHITE, { roughness: .7 }); this.btn = new Solid(PUR, { roughness: .3, clearcoat: .8 }); this.cards = [0, 1, 2].map(() => new Solid(PALE)); this.pots = pots();
    this.nav = picture(1080, 100, x => { x.fillStyle = '#0a0d12'; x.font = `600 23px ${SANS}`; x.fillText('Kiln & Co', 56, 66); x.font = `400 20px ${SANS}`; x.fillText('Shop', 898, 66); x.fillText('Visit', 978, 66); }); this.nav.position.set(540, -50, 1.5);
    const head = (f, w, ls) => { const m = picture(760, 190, x => { x.fillStyle = '#0a0d12'; x.font = `${w} 80px ${f}`; x.letterSpacing = ls; x.fillText('Slow objects', 54, 74); x.fillText('for quiet rooms', 54, 156); }); m.position.set(380, -195, 2); return m; };
    this.h0 = head(SANS, 500, '-2.8px'); this.h1 = head(SERIF, 400, '-1.6px');
    this.label = picture(246, 62, x => { x.fillStyle = '#fff'; x.font = `600 21px ${SANS}`; x.textAlign = 'center'; x.fillText('See the collection', 123, 38.5); });
    this.inner = G(this.slab, this.btn, ...this.cards, ...this.pots, this.nav, this.h0, this.h1, this.label); this.inner.position.set(-PW / 2, PH / 2, 0); this.g = G(this.inner); scene.add(this.g);
  }
  // rect: where the slab is, in page units. up: how far each block has risen out of it
  set(o) {
    o = { x: 0, y: 540 - CY, z: 0, s: 1, yaw: 0, pitch: 0, rect: [0, 0, PW, PH, 28], tint: 1, up: () => 1, txt: 1, pot: 1, serif: 0, r: 44, b: 31, hue: 0, hop: [0, 0, 0, 0], ...o };
    const g = this.g, [hn, hh, hm, hb] = o.hop; g.visible = true; g.position.set(o.x, o.y, o.z); g.rotation.set(o.pitch, o.yaw, 0); g.scale.setScalar(o.s);
    this.slab.shape(rr(...o.rect), -24, 24, 6).paint(mix(TILE, WHITE, o.tint)); const acc = mix(PUR, BTNO, o.hue), k0 = cl(o.up(0)) * o.txt, k1 = o.up(1);
    this.nav.visible = k0 > .01; this.nav.material.opacity = k0;
    for (const [m, on, a] of [[this.h0, o.serif < .5, o.serif], [this.h1, o.serif >= .5, o.serif - 1]]) { m.visible = on && k0 > .01; m.material.opacity = k0; m.position.z = 2 + Math.sin(o.serif * Math.PI) * 100 + hn * 12; m.rotation.x = a * Math.PI; }
    this.btn.shape(rr(...BTN, o.b), 0, 18 + hm * 24, L(3, 9, o.b / 31)).paint(acc); size(this.btn, k1); this.label.visible = k1 > .5; this.label.material.opacity = P(k1, .5, 1) * o.txt; this.label.position.set(BTN[0] + 123, -(BTN[1] + 31), 19.5 + hm * 24);
    this.cards.forEach((m, i) => {
      const k = o.up(2 + i), C = CARD(i), pt = this.pots[i]; m.shape(rr(...C, o.r), 0, 13 + hh * 26, L(3, 7, o.r / 44)).paint(mix(PALE, PEACH, o.hue)); size(m, k);
      pt.position.set(C[0] + 154, -(C[1] + 102), 70 + hh * 26 + hb * 34); size(pt, k * 1.35 * o.pot); pt.scale.z *= .68; pt.spin.rotation.y = o.hue * Math.PI * 2 + (i === 2 ? -.4 : 0); pt.spin.material.color.copy(acc);
    });
  }
  at(x, y, z) { this.g.updateMatrixWorld(true); return this.inner.localToWorld(new THREE.Vector3(x, -y, z)); }
}

/* ---------- the page folding into a face: every block flies out, turns over and lands as one part ---------- */
class Fold {
  constructor() {
    const S = this.S = {}; for (const [n, co] of [['tile', WHITE], ['hair', PALE], ['neck', SKIN], ['body', PALE], ['head', PALE], ['fringe', INK], ['mouth', PUR], ['b0', INK], ['b1', INK]]) S[n] = new Solid(co, n === 'mouth' ? { roughness: .28, clearcoat: .8 } : {});
    this.dots = [0, 1].map(() => new Solid(INK)); this.g = G(...Object.values(S), ...this.dots); scene.add(this.g);
  }
  set(t, yaw, pitch) {
    const [a, b] = T.fold, d = b - a, e = (s, l = .56) => io(P(t, a + d * s, a + d * Math.min(1, s + l))), S = this.S, g = this.g; g.visible = true; g.position.set(0, 540 - CY, 0); g.rotation.set(pitch, yaw, 0);
    const pg = (x, y, w, h, r) => rr(x - PW / 2, y - PH / 2, w, h, r), fc = pts => { const o = pts.map(([x, y]) => [(x - 120) * BIG, (y - 140) * BIG]), b = pts.box; if (b) o.box = [(b[0] - 120) * BIG, (b[1] - 140) * BIG, ...b.slice(2).map(v => v * BIG)]; return o; }, ff = (...r) => fc(rr(...r));
    const fly = (m, A, B, k, [za, da, ba], [zb, db, bb], lift, turn = [0, 0], c0, c1) => { m.shape(blend(A, B, k), L(za, zb * BIG, k), L(da, db * BIG, k), L(ba, bb * BIG, k)); m.position.z += Math.sin(k * Math.PI) * lift; m.rotation.set(turn[0] * k * Math.PI * 2, turn[1] * k * Math.PI * 2, 0); if (c0) m.paint(mix(c0, c1, soft(cl(k * 1.25)))); m.scale.setScalar(1); };
    fly(S.tile, pg(0, 0, PW, PH, 28), ff(0, 0, 240, 280, 24), e(.14, .6), [-24, 24, 6], FZ.tile, -30, [0, 0], WHITE, TILE);
    fly(S.hair, pg(...CARD(2), 44), ff(76, 34, 120, 168, 58 * 1.05), e(.1), [0, 13, 7], [...FZ.hair, HB(58) * .6], 260, [0, 1], PALE, INK);
    fly(S.body, pg(...CARD(0), 44), fc(bust()), e(.02), [0, 13, 7], FZ.body, 330, [-1, 0], PALE, PUR);
    fly(S.head, pg(...CARD(1), 44), ff(62, 52, 116, 150, 58), e(.2), [0, 13, 7], [...FZ.head, HB(58)], 380, [0, -1], PALE, SKIN);
    fly(S.mouth, pg(...BTN, 31), ff(97, 170, 46, 18, 9), e(.34), [0, 18, 9], [...FZ.mouth, 8], 420, [1, 0]);
    const born = soft(P(t, a - .05, a + .22));
    [[56, 114, 440, 62], [56, 196, 560, 62]].forEach((r, i) => { const m = S['b' + i]; fly(m, pg(...r, 12), ff(78 + i * 52, 101, 32, 7, 1.5), e(.28 + i * .05), [0, 14 * born + .5, 5], FZ.brow, 400 + i * 40, [i ? -1 : 1, 0]); m.scale.set(L(.94, 1, born), Math.max(.01, born), 1); m.visible = born > .01; });
    [[898, 48, 48, 20, 94], [978, 48, 42, 20, 146]].forEach(([x, y, w, h, ex], i) => { const m = this.dots[i]; fly(m, pg(x, y, w, h, 10), ff(ex - 11.5, 116.5, 23, 23, 11.5), e(.38 + i * .05), [0, 10 * born + .5, 4], [50, 5, 2], 440, [0, i ? 1 : -1]); m.scale.setScalar(Math.max(.01, born)); m.visible = born > .01; });
    S.neck.shape(ff(97, 178, 46, 48, 3), 0, 22 * BIG, 6); size(S.neck, spring(P(t, a + d * .62, b)));
    const h = io(P(t, a + d * .68, a + d * .95)); S.fringe.shape(fc(fringe(58)), 18 * BIG, 42 * BIG, 5 * BIG); size(S.fringe, h > 0 ? L(.6, 1, h) : 0); S.fringe.position.y += (1 - h) * 660; S.fringe.position.z += (1 - h) * 120; S.fringe.rotation.x = (1 - h) * -1.3;
  }
}

/* ---------- small sites you love, and their hearts ---------- */
const SITES = [{ t: ['Clay', 'and fire'], b: '#ffffff', a: BTNO, k: '#ffd4bd' }, { t: ['The heat', 'issue'], b: '#ff7429', a: '#24110a', k: '#ffa56f' }, { t: ['Sunday', 'paper'], b: '#ffeadb', a: BTNO, k: '#f5c4a6' }];
function makeSite(d) {
  const slab = new Solid(d.b, { roughness: .65 }); slab.shape(rr(-300, -225, 600, 450, 22), -22, 22, 6);
  const word = picture(600, 270, x => { x.fillStyle = '#24110a'; x.font = `500 104px ${SERIF}`; x.letterSpacing = '-2px'; x.fillText(d.t[0], 44, 134); x.fillText(d.t[1], 44, 236); }); word.position.set(0, 90, 1.5);
  const S = (r, co, z) => { const m = new Solid(co); m.shape(rr(...r, 3), 0, z, 3); return m; }, hs = new THREE.Shape();
  hs.moveTo(0, -46); hs.bezierCurveTo(-14, -34, -54, -8, -54, 20); hs.bezierCurveTo(-54, 42, -38, 54, -24, 54); hs.bezierCurveTo(-12, 54, -4, 47, 0, 38); hs.bezierCurveTo(4, 47, 12, 54, 24, 54); hs.bezierCurveTo(38, 54, 54, 42, 54, 20); hs.bezierCurveTo(54, -8, 14, -34, 0, -46);
  const hg = new THREE.ExtrudeGeometry(hs, { depth: 14, bevelEnabled: true, bevelThickness: 17, bevelSize: 13, bevelOffset: -4, bevelSegments: 12, curveSegments: 32 }); hg.translate(0, 0, -7);
  const heart = new THREE.Mesh(hg, new THREE.MeshPhysicalMaterial({ color: BLUE, roughness: .42, clearcoat: .45, clearcoatRoughness: .4 })); heart.castShadow = true; heart.position.set(292, -196, 46);
  const g = G(slab, word, S([-254, 42, 134, 50], d.a, 16), S([-254, 118, 244, 84], d.k, 12), S([10, 118, 244, 84], d.k, 12), heart); g.heart = heart; scene.add(g); return g;
}
// One pill that turns over for each step: the button, then the work, then the answer.
const PILL = ['Fix this page', 'Fixing', 'Checking again', '4 of 4 match'], TURNS = [T.press + .1, T.scan[0] - .1, T.match - .1];
function makePill() {
  const body = new Solid(BLUE, { roughness: .3, clearcoat: .8 }), w = PILL.map(s => { const m = picture(340, 88, x => { x.fillStyle = '#fff'; x.font = `600 34px ${SANS}`; x.letterSpacing = '-.6px'; x.textAlign = 'center'; x.fillText(s, 170, 56); }); m.position.z = 15; return m; });
  body.shape(rr(-170, -44, 340, 88, 44), -14, 28, 10); const g = G(body, ...w); g.words = w; g.body = body; scene.add(g); return g;
}
// The taste as a file. Each habit is a real little object on the sheet.
function makeDoc() {
  const slab = new Solid(WHITE, { roughness: .7 }); slab.shape(rr(-270, -315, 540, 630, 28), -13, 26, 7);
  const text = (s, f, sz, co, wd = 420, h = 70) => { const m = picture(wd, h, x => { x.fillStyle = co; x.font = f; x.letterSpacing = -sz * .025 + 'px'; x.fillText(s, 0, h * .72); }); m.x0 = wd / 2; return m; }, S = (r, co, z = 24) => { const m = new Solid(co, { roughness: .35, clearcoat: .7 }); m.shape(rr(...r), 13, z, 4); return m; };
  const head = text('DESIGN.md', `600 50px ${SANS}`, 50, '#0a0d12'); head.position.set(-220 + head.x0, 243, 14.5);
  const line = new Solid('#dfe4ec'); line.shape(rr(-220, -195, 440, 4, 2), 12, 4, 1);
  const aa = text('Aa', `400 76px ${SERIF}`, 76, '#0a0d12', 130, 96); aa.position.set(0, 0, 14.5);
  const things = [aa, S([-52, -38, 104, 76, 2], PEACH), S([-65, -29, 130, 58, 2], BTNO), blob(34, ORA, { roughness: .25, clearcoat: .9 })]; things[3].position.z = 30;
  const rows = ['Headlines', 'Corners', 'Buttons', 'Colour'].map((s, i) => { const l = text(s, `500 36px ${SANS}`, 36, '#3b4252', 220); l.position.set(-220 + l.x0, 0, 14.5); const holder = G(things[i]); holder.position.set(i ? 155 : 172, 0, 0); const r = G(l, holder); r.position.y = 122 - i * 112; r.label = l; r.thing = holder; r.pic = i ? null : aa; return r; });
  const bar = new Solid(BLUE, { roughness: .25, clearcoat: .8 }); bar.shape(rr(-6, -PH / 2 - 26, 12, PH + 52, 6), 168, 14, 5);
  const g = G(slab, head, line, ...rows); g.rows = rows; g.head = head; g.bar = bar; scene.add(g); return g;
}
function makePin(n) {
  const rim = new Solid(WHITE), core = new Solid(BLUE, { roughness: .25, clearcoat: .9 }), num = picture(60, 60, x => { x.fillStyle = '#fff'; x.font = `600 31px ${SANS}`; x.textAlign = 'center'; x.fillText(n, 30, 41); }, 5);
  rim.shape(rr(-29, -29, 58, 58, 29), -7, 9, 4); core.shape(rr(-24, -24, 48, 48, 24), -2, 11, 4); num.position.z = 10; const g = G(rim, core, num); scene.add(g); return g;
}
function makeLogo() {
  const S = (pts, co, z, d, b, o) => { const m = new Solid(co, o); m.shape(pts, z, d, b); return m; }, two = (x, y, w, h, top, bot) => [...rr(x, y, w, h, top).slice(0, 48), ...rr(x, y, w, h, bot).slice(48)];
  const eyes = [52, 76].map(x => { const e = blob(6, INK, { roughness: .12, clearcoat: 1 }); e.scale.z = .5; e.position.set(x, -73, 25); return e; });
  const inner = G(S(rr(0, 0, 128, 128, 32), BLUE, -16, 16, 5, { roughness: .55, clearcoat: .2, envMapIntensity: .5 }), S(two(26, 20, 76, 70, 37.9, 6), INK, 0, 15, 5), S(two(36, 60, 56, 50, 1.5, 27.9), SKIN, 4, 21, 5), ...eyes, S(rr(51, 88, 26, 9, 4.4), BLUE, 23, 6, 2.5)); inner.position.set(-64, 64, 0); const g = G(inner); scene.add(g);
  const mat = new THREE.MeshPhysicalMaterial({ color: '#0b0e14', roughness: .55, clearcoat: .15, clearcoatRoughness: .4, envMapIntensity: .35 }), K = 172 / UPM; let width = 0;
  const letters = LETTERS.map(l => {
    const sp = new THREE.ShapePath(); for (const [k, a] of l.d) { const f = a.flat(); if (k === 'moveTo') sp.moveTo(...f); else if (k === 'lineTo') sp.lineTo(...f); else if (k === 'curveTo') sp.bezierCurveTo(...f); else if (k === 'qCurveTo') { let i = 0; for (; i < a.length - 2; i++) sp.quadraticCurveTo(...a[i], (a[i][0] + a[i + 1][0]) / 2, (a[i][1] + a[i + 1][1]) / 2); sp.quadraticCurveTo(...a[i], ...a[i + 1]); } }
    const geo = new THREE.ExtrudeGeometry(sp.toShapes(), { depth: 120, bevelEnabled: true, bevelThickness: 16, bevelSize: 9, bevelOffset: -7, bevelSegments: 5, curveSegments: 20 }); geo.scale(K, K, K); const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; m.x0 = l.x * K; width = Math.max(width, (l.x + l.w) * K); scene.add(m); return m;
  });
  return { g, eyes, letters, width };
}

/* ---------- words on top ---------- */
function words(str, t, t0, t1, { y = 190, size: s = 92, co = '#0a0d12', w = 500 } = {}) {
  c.save(); c.font = `${w} ${s}px ${SANS}`; c.letterSpacing = -s * .038 + 'px'; c.fillStyle = co; const ws = str.split(' '), sp = c.measureText(' ').width, m = ws.map(x => c.measureText(x).width); let px = W / 2 - (m.reduce((a, b) => a + b, 0) + sp * (ws.length - 1)) / 2;
  ws.forEach((x, i) => { const a = out(P(t, t0 + i * .075, t0 + i * .075 + .75)), b = soft(P(t, t1 - .38 + i * .03, t1 + i * .03)), o = a * (1 - b); if (o > .003) { c.save(); c.globalAlpha = o; const bl = (1 - a) * 14 + b * 12; if (bl > .02) c.filter = `blur(${bl * Z}px)`; c.fillText(x, px, y + (1 - a) * 34 - b * 22); c.restore(); } px += m[i] + sp; }); c.restore();
}
const tag = (s, x, y, a, sz, al, co = '#0a0d12', w = 500) => { if (a < .004) return; c.save(); c.globalAlpha = a; c.font = `${w} ${sz}px ${SANS}`; c.letterSpacing = -sz * .02 + 'px'; c.textAlign = al; c.fillStyle = co; c.fillText(s, x, y); c.restore(); };

const BG = { v: ['#f3e9ff', '#d3b4ff'], a: ['#e6f6ff', '#9ed8ff'], p: ['#fff0e7', '#ffbf9c'], s: ['#eff7ff', '#c4e1ff'] };
const BK = [[0, 'v'], [6.6, 'v'], [7.7, 'a'], [11.7, 'a'], [12.9, 'p'], [15, 'p'], [16.2, 's'], [25.2, 's'], [27, 'p'], [28.8, 'p'], [29.9, 'v'], [33.6, 'v'], [34.7, 's'], [99, 's']];
function ground(t) { let i = 0; while (BK[i + 1][0] < t) i++; const k = soft(P(t, BK[i][0], BK[i + 1][0])), a = BG[BK[i][1]], b = BG[BK[i + 1][1]], lift = a === b ? 0 : Math.sin(Math.PI * k) * .7; ['a', 'b'].forEach((u, j) => st.bg.material.uniforms[u].value.copy(mix(mix(a[j], b[j], k), '#fdfcff', lift))); }

/* ---------- where everything is at time t ---------- */
let A, B, page, fold, sites, pins, logo, pill, doc;
const blink = t => { let v = 0; for (const b of [5.7, 6.05, 14.1, 17.95, 27.75, 36.7]) v = Math.max(v, 1 - Math.abs(t - b) / .09); return cl(v); };
function pose(t) {
  for (const o of [A.g, B.g, page.g, fold.g, logo.g, pill, doc, doc.bar, ...sites, ...pins, ...logo.letters]) o.visible = false;
  ground(t); st.wall.material.opacity = .2; const shut = blink(t), bob = Math.sin(t * 1.15); let cam = [Math.sin(t * .21 + .4) * 70, 40 + Math.cos(t * .17) * 26];
  if (t < T.fold[1]) {
    const yaw = key(t, [[0, -.62], [3, -.2], [4.95, .3]]), pitch = key(t, [[0, .5], [2.4, .12], [4.95, .02]]), k = out(P(t, ...T.page));
    if (t < T.fold[0]) page.set({ y: 540 - CY - (1 - k) * 760, z: (1 - k) * -300, s: L(.93, 1, soft(P(t, 0, 3))), yaw, pitch, up: i => spring(P(t, .5 + i * .1, 1.4 + i * .1)), txt: 1 - soft(P(t, T.fold[0] - .28, T.fold[0])), pot: 1 - io(P(t, T.fold[0] - .42, T.fold[0])) }); else fold.set(t, yaw, pitch);
  } else if (t < T.pair[0]) {
    const mv = io(P(t, ...T.sketch)), ce = io(P(t, ...T.centre)), land = i => T.cards[i] + T.fly[1], g = (i, d = 0, l = .7) => spring(P(t, land(i) - .06 + d, land(i) + l + d)), un = (d = 0) => 1 - io(P(t, T.sketch[0] + d, T.sketch[0] + d + .4)), learnt = t > T.sketch[1] - .05, f = (d, l = .8) => spring(P(t, T.fill + d, T.fill + d + l));
    const hit = [0, 1, 2].reduce((v, i) => { const u = P(t, land(i) - .07, land(i) + .5); return v + Math.sin(Math.PI * u) * Math.exp(-3 * u); }, 0) * 1.7, yaw = key(t, [[4.95, .3], [6.6, .14], [7.5, -.42], [11.7, -.3], [12.9, .1], [15, .3]]);
    A.set({ x: L(mv * 390, 0, ce), z: -hit * 60, s: BIG * L(L(1, .98, mv), 1.03, ce), yaw: yaw + hit * .16, pitch: bob * .02 + .02, shut, look: learnt && t < T.fill ? -2.6 : key(t, [[4.95, 0], [5.4, -2.4], [6, 2.4], [6.5, 0], [12.9, 0], [13.5, 2], [14.4, 0]]),
      r: learnt ? L(58, 0, soft(P(t, land(0) - .05, land(0) + .45))) : 58, m: learnt ? 0 : 9, acc: learnt ? ORA : PUR, wake: learnt ? 1 : Math.max(.01, spring(P(t, T.fold[1], T.fold[1] + .5))), sans: learnt ? 0 : un(.05) * spring(P(t, T.fold[1] + .1, T.fold[1] + .7)), serif: learnt ? g(1, .1) : 0, eyes: learnt ? g(0) : un(.02), brow: learnt ? g(0, .1) : un(0), mouth: learnt ? g(1) : un(.08), skull: learnt ? f(.12) : un(.2), hair: learnt ? f(.3) : un(.12), body: learnt ? f(0) : un(.26), bead: P(t, T.sketch[0] + .35, T.sketch[1] + .35), beadOut: P(t, T.fill, T.fill + .4) });
    sites.forEach((s, i) => {
      const u = t - T.cards[i]; if (u < 0 || u > T.fly[1]) return; s.visible = true; const inn = out(P(u, 0, .85)), k = io(P(u, ...T.fly)), to = A.at(120, [128, 178, 150][i], 40);
      s.position.set(L(L(-1500, -400, inn), to.x, k), L(540 - CY + (1 - inn) * 120, to.y, k) + Math.sin(k * Math.PI) * 170, L(20 + (1 - inn) * 500, to.z, k) + Math.sin(k * Math.PI) * 330);
      s.rotation.set(L((1 - inn) * -.5, .3, k), L(L(-1.5, .34 - u * .06, inn), .1 - Math.PI * 2, k), L((1 - inn) * .35, -.2, k)); s.scale.setScalar(L(1.1, .06, k)); const h = P(u, T.heart, T.heart + .55); size(s.heart, spring(h) * 1.25); s.heart.rotation.set(0, (1 - out(h)) * -4.2, -.12);
    });
  } else if (t < T.doc[0]) {
    const inn = io(P(t, ...T.pair)), op = io(P(t, ...T.open)), cs = io(P(t, ...T.close)), mg = io(P(t, ...T.merge)), S2 = 1.86, fx = T.fix.map(a => soft(P(t, a, a + T.fixDur * .75))), hop = T.fix.map(f => Math.sin(Math.PI * P(t, f - .1, f + .6))), o = op * (1 - cs);
    let yx = L(L(L(0, -298, inn), -1500, op), -298, cs) * (1 - mg), px = L(L(1500, 298, inn), 604, o) * (1 - mg); const big = L(1, BIG / S2, mg), sl = P(t, 26.9, 27.5), slam = Math.sin(Math.PI * sl) * Math.exp(-2.5 * sl), ys = L(L(BIG * 1.03, S2, inn), S2, op) * big, ps = L(S2, 1.7, o) * big, after = mg * key(t, [[26.9, 0], [28.8, .16]]);
    const yA = .3 * (1 - mg) + after, yB = L(L(-1.9, -.3, inn), -.36, o) * (1 - mg) + after;
    if (mg < .995) A.set({ x: yx, z: -90 * mg * (1 - mg) - 40 * mg, s: ys, pitch: .02 + bob * .02, yaw: yA, shut, r: 0, m: 0, acc: ORA, sans: 0, serif: 1, look: key(t, [[15, 0], [16.4, 0], [17, 2.6], [18.4, 2.6], [18.6, 0]]) });
    B.set({ x: px, z: slam * 150, s: ps, yaw: yB, pitch: .02 - bob * .02, shut, r: L(58, 0, fx[1]), m: L(9, 0, fx[2]), acc: mix(PUR, ORA, fx[3]), sans: 1 - soft(P(fx[0], 0, .5)), serif: spring(P(t, T.fix[0] + .2, T.fix[0] + .85)), look: L(0, -2.6, o), hop });
    if (o > .002) { // the page opens out from behind its own face, and folds back in the same way
      const pop = i => t < T.close[0] ? spring(P(t, T.open[0] + .62 + i * .09, T.open[0] + 1.4 + i * .09)) : 1 - io(P(t, T.close[0] - .12 + i * .04, T.close[0] + .22 + i * .04)), z = 1.05, x0 = -305, hw = 120 * ps / z, hh = 140 * ps / z, cx = (px - x0) / z + PW / 2;
      page.set({ x: x0, z: L(-90, -10, o), s: z, yaw: .2 * o + Math.sin((t - 19.8) * .4) * .03 * o, pitch: .03, rect: [L(cx - hw, 0, o), L(PH / 2 - hh, 0, o), L(hw * 2, PW, o), L(hh * 2, PH, o), 28], tint: cl(o * 1.5), up: pop, serif: fx[0], r: L(44, 0, fx[1]), b: L(31, 0, fx[2]), hue: fx[3], hop });
    }
    const pu = P(t, 19.65, 20.35), pd = io(P(t, T.close[0] - .1, T.close[0] + .4)); if (pu > 0 && pd < .999) {
      const nT = TURNS.filter(a => t >= a + .2).length, spin = TURNS.reduce((v, a) => v + io(P(t, a, a + .5)), 0), tap = Math.sin(Math.PI * P(t, T.press - .16, T.press + .16)), glad = Math.sin(Math.PI * P(t, T.match, T.match + .5));
      pill.visible = true; pill.position.set(604, -428 - (1 - out(pu)) * 260 - pd * 260, 70 - tap * 60 + glad * 90); pill.rotation.set(spin * -Math.PI * 2 + .04, -.12, 0); pill.scale.setScalar((1 - tap * .07 + glad * .08) * (1 - pd * .3)); pill.body.paint(mix(BLUE, '#0a7a52', soft(P(t, T.match, T.match + .3)))); pill.words.forEach((m, i) => { m.visible = i === nT; });
    }
    const sc = P(t, ...T.scan); if (sc > 0 && sc < 1) { const b = doc.bar; if (b.parent !== page.inner) page.inner.add(b); b.visible = true; b.position.x = L(-20, PW + 20, soft(sc)); b.position.y = -PH / 2; b.scale.y = Math.max(.01, Math.min(1, sc * 9, (1 - sc) * 9)); }
    const FP = [[120, 146, 64], [184, 66, 62], [156, 180, 72], [54, 250, 50]], PP = [[652, 216, 34], [364, 392, 34], [324, 325, 40], [1024, 392, 34]];
    if (t < T.close[0]) for (let i = 0; i < 4; i++) {
      const t0 = T.pins + i * T.gap - .1, ap = P(t, t0, t0 + .5), m = io(P(t, T.land - .55 + i * .12, T.land + .4 + i * .12)), off = io(P(t, T.fix[i] + .2, T.fix[i] + .6)), n = pins[i]; if (ap <= 0 || off >= .999) continue; const a = B.at(...FP[i]), b = o > .002 ? page.at(...PP[i]) : a;
      n.visible = true; n.position.lerpVectors(a, b, m); n.position.z += Math.sin(m * Math.PI) * 320 + (1 - out(ap)) * 420 + off * 200; n.position.y += Math.sin(m * Math.PI) * 120; n.rotation.set(0, L(yB, .2, m) + (1 - out(ap)) * -5 + m * Math.PI * 2 + off * 5, 0); n.scale.setScalar(Math.max(.004, spring(ap) * (1 - off) * L(1, 1.12, m) * (1 + .3 * Math.sin(Math.PI * P(t, T.fix[i] - .3, T.fix[i] + .05)))));
    }
  } else if (t < T.logo[0]) { // half a turn: the face goes edge-on, and the file comes round
    const k = io(P(t, ...T.doc)), turn = k * Math.PI, y = 540 - CY;
    if (turn < Math.PI / 2) A.set({ y, z: Math.sin(turn) * 160, yaw: .16 + turn * (1 - .32 / Math.PI), pitch: .02 - bob * .02 * (1 - k), r: 0, m: 0, acc: ORA, sans: 0, serif: 1 });
    else setDoc(t, 0, y, Math.sin(turn) * 160, 1, turn - Math.PI + key(t, [[29.4, 0], [33.6, .2]]));
  } else { // and once more: the file turns into the logo
    const k = io(P(t, ...T.logo)), turn = k * Math.PI, y = L(540 - CY, 82, k), wd = io(P(t, T.word - .05, T.word + .85)), full = 176 + 42 + logo.width, x = L(0, -full / 2 + 88, wd);
    if (turn < Math.PI / 2) setDoc(t, 0, y, Math.sin(turn) * 120, L(1, .5, k), .2 + turn * (1 - .4 / Math.PI));
    else { const g = logo.g; g.visible = true; g.position.set(x, y, Math.sin(turn) * 120); g.rotation.set(0, turn - Math.PI + Math.sin(P(t, 34.55, 36) * Math.PI) * .22, 0); g.scale.setScalar(L(280 * BIG * .75 / 128, 176 / 128, P(k, .5, 1))); for (const e of logo.eyes) e.scale.y = Math.max(.1, 1 - shut); }
    logo.letters.forEach((m, i) => { const u = P(t, T.word + .12 + i * .065, T.word + .92 + i * .065); if (u <= 0) return; const s = spring(u); m.visible = true; const e = out(u), tx = x + 88 + 42 + m.x0; m.position.set(L(x - 40, tx, e), 22, L(-90, 0, e)); m.rotation.y = (1 - e) * -1.3; m.scale.setScalar(Math.max(.01, Math.min(1, u * 5))); });
    const q0 = soft(P(t, 34.4, 35.8)); cam = [L(cam[0], -430 + (t - 34.4) * 95, q0), L(cam[1], 190, q0)]; st.wall.material.opacity = L(.2, .11, q0);
  }
  return { cam };
}
function setDoc(t, x, y, z, s, yaw) {
  doc.visible = true; doc.position.set(x, y, z); doc.rotation.set(.02, yaw, 0); doc.scale.setScalar(s);
  doc.rows.forEach((r, i) => { const a = T.rows + i * .3, k = spring(P(t, a, a + .8)), o = out(P(t, a - .1, a + .5)); r.label.material.opacity = o; r.label.position.x = -220 + r.label.x0 - (1 - o) * 24; size(r.thing, k); r.thing.rotation.y = r.pic ? 0 : (1 - out(P(t, a, a + .9))) * -3.6; if (r.pic) r.pic.material.opacity = o; });
}
function render(t) {
  const im = st.shoot(t, pose, { n: TAKES }); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.filter = 'none'; c.drawImage(im, 0, 0, cv.width, cv.height); c.setTransform(Z, 0, 0, Z, 0, 0);
  for (const [a, b, s] of LINES) if (t > a && t < b + .3) words(s, t, a, b);
  [['Serif headlines', 'Your nose', -1, 530], ['Sharp corners', 'Your head', 1, 530], ['Square buttons', 'Your mouth', -1, 750], ['Orange', 'Your shirt', 1, 750]].forEach(([h, sub, side, y], i) => { const t0 = T.labels + i * .3 - .1, a = out(P(t, t0, t0 + .7)) * (1 - soft(P(t, T.pair[0] - .35, T.pair[0]))), x = W / 2 + side * (372 - (1 - a) * 40), al = side < 0 ? 'right' : 'left'; tag(h, x, y, a, 44, al); tag(sub, x, y + 44, a, 29, al, '#6a3f28', 400); });
  const la = soft(P(t, T.pair[1] - .35, T.pair[1] + .05)) * (1 - soft(P(t, T.open[0], T.open[0] + .25))); tag('You', W / 2 - 298, 976, la, 36, 'center'); tag('This page', W / 2 + 298, 976, la, 36, 'center');
  ['Claude', 'ChatGPT', 'Codex', 'Cursor'].forEach((h, i) => { const t0 = T.rows + 1.1 + i * .15, a = out(P(t, t0, t0 + .7)) * (1 - soft(P(t, T.logo[0] - .3, T.logo[0]))), side = i % 2 ? 1 : -1; tag(h, W / 2 + side * (392 - (1 - a) * 50), i < 2 ? 560 : 760, a, 48, side < 0 ? 'right' : 'left'); });
  words('Free for Chrome, your terminal and your AI', t, 35.4, 99, { y: 700, size: 50, w: 400, co: '#3b4252' }); words('likeness-extension.vercel.app', t, 35.85, 99, { y: 800, size: 46, co: '#0058bd' });
}
window.EVENTS = Object.entries({ page: .15, fold: T.fold[0], face: 4.8, sketch: T.sketch[0], fill: T.fill, taste: T.centre[1], pair: T.pair[0], open: T.open[0], land: T.land, press: T.press, scan: T.scan[0], match: T.match, doc: T.doc[0], rows: T.rows, close: T.close[0], merge: T.merge[1], logo: T.logo[0], logoLand: T.logo[1], word: T.word, end: T.end }).map(([name, t]) => ({ name, t })).concat(T.cards.flatMap((a, i) => [{ name: 'card' + i, t: a }, { name: 'heart' + i, t: a + T.heart + .06 }, { name: 'hit' + i, t: a + T.fly[1] }]), [0, 1, 2, 3].flatMap(i => [{ name: 'pin' + i, t: T.pins + i * T.gap }, { name: 'label' + i, t: T.labels + i * .3 }, { name: 'fix' + i, t: T.fix[i] }]));
window.TOTAL = T.end; window.renderAt = render;
window.ready = Promise.all(['400', '500', '600'].map(w => document.fonts.load(w + ' 40px Geist'))).then(() => {
  st = new Studio(W, H, Z); scene = st.scene; A = new Face(); B = new Face(); page = new Page(); fold = new Fold(); sites = SITES.map(makeSite); pins = [1, 2, 3, 4].map(makePin); logo = makeLogo(); pill = makePill(); doc = makeDoc();
  if (q.has('t')) render(+q.get('t')); else { const s = performance.now(); (function f(n) { render(Math.max(0, (n - s) / 1000) % T.end); requestAnimationFrame(f); })(s); } return true;
});
