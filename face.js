/* Turns design readings into a portrait. Each part of the face stands for one thing the engine reads,
   so two pages with the same taste get the same face. Shared by the extension and the landing page. */
(() => {
  const NS = 'http://www.w3.org/2000/svg', L = globalThis.Likeness; let uid = 0;
  const HUE = { red: '#d5483f', orange: '#ec7a3c', yellow: '#e5b435', green: '#2aa866', teal: '#1f8587', blue: '#0069e0', purple: '#8a4fe0', pink: '#ea5c9d' };
  const BASE = { ground: 'light', colour: 'touch', headSize: 'big', headWeight: 'medium', headType: 'sans', align: 'centre', corners: 'soft', button: 'soft', shadows: 'flat', gradients: 'no', space: 'even', caps: 'no', hue: 'blue' };
  // What each part means, and where its number goes.
  const PART = {
    corners: ['Head shape', 'Corners', 180, 72], button: ['Mouth', 'Buttons', 154, 179], headWeight: ['Eyebrows', 'Headline weight', 76, 98], headSize: ['Eyes', 'Headline size', 168, 128],
    headType: ['Nose', 'Headline typeface', 120, 152], align: ['Hair', 'Alignment', 194, 104], gradients: ['Hair colour', 'Gradients', 120, 40], shadows: ['Shaded side', 'Shadows', 176, 164],
    ground: ['Backdrop', 'Background', 26, 26], colour: ['Clothes', 'Amount of colour', 192, 250], hue: ['Clothes colour', 'Which colours', 60, 254], space: ['Distance', 'Empty space', 26, 240], caps: ['Buttons on the shirt', 'Uppercase labels', 120, 250]
  };
  const n = (tag, cls, a = {}) => { const e = document.createElementNS(NS, tag); if (cls) e.setAttribute('class', cls); for (const k in a) e.setAttribute(k, a[k]); return e; };
  const geo = (e, a) => { for (const k in a) { e.setAttribute(k, a[k]); e.style.setProperty(k, a[k] + 'px'); } };

  function create(bins, o = {}) {
    const id = 'face' + (++uid), svg = n('svg', 'face', { viewBox: '0 0 240 280', role: 'img', 'aria-label': o.label || 'Portrait', preserveAspectRatio: 'xMidYMax meet' });
    const defs = n('defs'), clip = n('clipPath', '', { id }), clipHead = n('rect'), grad = n('linearGradient', '', { id: id + 'g', x1: 0, y1: 0, x2: 1, y2: 1 });
    grad.append(n('stop', '', { offset: 0, 'stop-color': '#0099ff' }), n('stop', '', { offset: .55, 'stop-color': '#b58aff' }), n('stop', '', { offset: 1, 'stop-color': '#ffb48f' })); clip.append(clipHead); defs.append(clip, grad);
    const P = { tile: n('rect', 'tile', { width: 240, height: 280 }), man: n('g', 'man'), body: n('path', 'body', { d: 'M14 282C14 222 72 208 120 208S226 222 226 282Z' }), neck: n('rect', 'neck', { x: 97, y: 178, width: 46, height: 48, rx: 0 }), neckS: n('rect', 'shade', { x: 97, y: 196, width: 46, height: 16 }),
      back: n('rect', 'hair'), head: n('rect', 'head'), side: n('rect', 'shade', { x: 120, y: 40, width: 80, height: 170, 'clip-path': `url(#${id})` }), cap: n('path', 'hair', { 'clip-path': `url(#${id})` }),
      browL: n('rect', 'ink'), browR: n('rect', 'ink'), eyes: n('g', 'eyes'), eL: n('circle', 'white'), eR: n('circle', 'white'), pL: n('circle', 'ink'), pR: n('circle', 'ink'),
      sans: n('path', 'nose', { d: 'M124 122L112 158H126' }), serif: n('path', 'nose', { d: 'M120 122V158M108 158H132M114 122H126' }), mono: n('path', 'nose', { d: 'M113 138H127V158H113Z' }), mouth: n('rect', 'mouth'), caps: n('path', 'caps', { d: 'M108 246H116M124 246H132M108 256H116M124 256H132' }), pins: n('g', 'pins') };
    P.eyes.append(P.eL, P.eR, P.pL, P.pR);
    P.man.append(P.back, P.neck, P.body, P.neckS, P.caps, P.head, P.side, P.cap, P.eyes, P.browL, P.browR, P.sans, P.serif, P.mono, P.mouth);
    svg.append(defs, P.tile, P.man, P.pins);
    svg.set = (b, pins = [], known = 3) => {
      b = { ...BASE, ...b }; const dark = b.ground === 'dark', acc = HUE[b.hue] || HUE.blue, none = b.colour === 'none', lots = b.colour === 'lots', S = svg.style;
      svg.classList.toggle('sketch', known < 3); svg.dataset.known = known;
      S.setProperty('--tile', dark ? '#181d27' : b.ground === 'mid' ? '#9ccbf5' : '#cce7ff'); S.setProperty('--skin', '#ffe6d9'); S.setProperty('--hair', b.gradients === 'yes' ? `url(#${id}g)` : dark ? '#e4ccff' : '#181d27');
      S.setProperty('--body', lots ? acc : none ? '#93979f' : '#fff'); S.setProperty('--lip', none ? '#3b3d41' : acc); S.setProperty('--sh', b.shadows === 'raised' ? .16 : 0);
      S.setProperty('--zoom', { airy: .84, even: 1, dense: 1.16 }[b.space]);
      const r = { sharp: 0, soft: 26, round: 58 }[b.corners], h = { x: 62, y: 52, width: 116, height: 150, rx: r }; geo(P.head, h); geo(clipHead, { x: h.x - 1, y: h.y - 1, width: h.width + 2, height: h.height + 2, rx: r ? r + 1 : 0 });
      const c = b.align === 'centre';
      // Centred: a level fringe and hair on both sides. Left-aligned: a side parting that falls one way.
      geo(P.back, c ? { x: 48, y: 34, width: 144, height: 128, rx: Math.max(4, r * 1.15) } : { x: 76, y: 34, width: 120, height: 168, rx: Math.max(4, r * 1.05) });
      P.cap.setAttribute('d', c ? 'M50 40H190V88H120H50Z' : 'M50 40H190V120H168C164 84 128 84 62 82V40Z');
      const w = { light: 3, medium: 7, bold: 14 }[b.headWeight]; geo(P.browL, { x: 78, y: 108 - w, width: 32, height: w, rx: 0 }); geo(P.browR, { x: 130, y: 108 - w, width: 32, height: w, rx: 0 });
      const e = { small: 5, big: 9, huge: 14 }[b.headSize], g = c ? 0 : -e * .35; geo(P.eL, { cx: 94, cy: 128, r: e }); geo(P.eR, { cx: 146, cy: 128, r: e }); geo(P.pL, { cx: 94 + g, cy: 128, r: e * .58 }); geo(P.pR, { cx: 146 + g, cy: 128, r: e * .58 });
      for (const t of ['sans', 'serif', 'mono']) P[t].style.opacity = t === b.headType ? 1 : 0;
      geo(P.mouth, { x: 97, y: 170, width: 46, height: 18, rx: { square: 0, soft: 5, pill: 9 }[b.button] }); P.caps.style.opacity = b.caps === 'yes' ? 1 : 0;
      P.pins.replaceChildren(...pins.filter(p => PART[p.id]).map(p => { const [, , x, y] = PART[p.id], k = n('g', 'pin', { transform: `translate(${x} ${y})`, 'data-no': p.no }), t = n('text', '', { 'text-anchor': 'middle', y: 6 }); t.textContent = p.no; k.append(n('circle', '', { r: 15 }), t); return k; }));
    };
    svg.set(bins, o.pins, o.known); return svg;
  }

  // Your face: whatever most of your loved sites do.
  function ofTaste(sites, taste) {
    const love = sites.filter(s => s.kind === 'love').map(s => s.m), out = {}, top = a => { const c = {}; a.forEach(x => c[x] = (c[x] || 0) + 1); return Object.entries(c).sort((x, y) => y[1] - x[1])[0]?.[0]; };
    for (const id in L.T) { const t = top(love.map(m => L.binOf(id, m)).filter(Boolean)); if (t) out[id] = t; }
    const no = new Set((taste?.habits || []).filter(h => h.avoid && h.id === 'hue').map(h => h.bin)), hue = top(love.flatMap(m => m.hues).filter(x => !no.has(x))); if (hue) out.hue = hue;
    for (const h of taste?.habits || []) if (h.id !== 'hue') { if (!h.avoid) out[h.id] = h.bin; else if (h.target) out[h.id] = h.target.bin; }
    return out;
  }
  // The page's face: yours, changed only where the page breaks one of your habits. No misses means the same face.
  function ofPage(you, rows) {
    const b = { ...you };
    for (const r of rows) if (!r.ok) { if (r.id === 'hue') { b.hue = r.bin; b.colour = 'lots'; } else b[r.id] = r.got; }
    return b;
  }
  const pins = rows => rows.filter(r => !r.ok).map(r => ({ id: r.id, no: r.no }));
  function verdict(rows) {
    const bad = rows.filter(r => !r.ok).length, s = (rows.length - bad) / Math.max(1, rows.length);
    return !bad ? rows.length < 3 ? 'Nothing looks wrong' : 'This looks like you' : s >= .7 ? 'Mostly you' : s >= .4 ? 'Partly you' : "This doesn't look like you";
  }
  globalThis.LikenessFace = { create, ofTaste, ofPage, pins, verdict, PART, HUE };
})();
