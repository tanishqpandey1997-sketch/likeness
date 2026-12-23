/* Likeness engine. Runs in the page (measure, find) and in the popup (learn, compare).
   Everything is measured from computed styles. Nothing leaves the browser. */
(() => {
  /* ---------- colour ---------- */
  let ctx; const colourCache = new Map();
  function rgba(str) {
    if (!str || str === 'transparent') return [0, 0, 0, 0];
    if (colourCache.has(str)) return colourCache.get(str);
    let out;
    if (/^#[0-9a-f]{6}$/i.test(str)) return [1, 3, 5].map(i => parseInt(str.slice(i, i + 2), 16)).concat(1);
    const m = str.match(/^rgba?\(([^)]+)\)$/);
    if (m) {
      const p = m[1].split(/[\s,/]+/).filter(Boolean).map(parseFloat);
      out = [p[0], p[1], p[2], p[3] === undefined ? 1 : p[3]];
    } else {
      // Let the browser resolve oklch(), lab(), color() and friends.
      ctx = ctx || new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true });
      ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = '#000'; ctx.fillStyle = str; ctx.fillRect(0, 0, 1, 1);
      const d = ctx.getImageData(0, 0, 1, 1).data; out = [d[0], d[1], d[2], d[3] / 255];
    }
    colourCache.set(str, out);
    return out;
  }
  function oklch([r, g, b]) {
    const f = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    const R = f(r), G = f(g), B = f(b);
    const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
    const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
    const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
    const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
    const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
    const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    return { L, C: Math.hypot(a, bb), h: (Math.atan2(bb, a) * 180 / Math.PI + 360) % 360 };
  }
  const HUES = [['red', 42], ['orange', 75], ['yellow', 115], ['green', 162], ['teal', 215], ['blue', 278], ['purple', 322], ['pink', 370]];
  function hueOf(c) {
    if (c[3] < 0.2) return null;
    const o = oklch(c);
    if (o.C < 0.07) return null;
    const h = o.h < 10 ? o.h + 360 : o.h;
    return HUES.find(x => h <= x[1])[0];
  }
  const COLOUR_RE = /(?:rgba?|hsla?|oklch|oklab|lab|lch|color)\([^()]*\)|#[0-9a-f]{3,8}/gi;

  const over = (c, b) => c[3] >= 1 ? c : [0, 1, 2].map(i => c[i] * c[3] + b[i] * (1 - c[3])).concat(1);
  const hex = c => '#' + c.slice(0, 3).map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  const lum = c => [.2126, .7152, .0722].reduce((s, k, i) => { const v = c[i] / 255; return s + k * (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); }, 0);
  const contrast = (a, b) => { const x = lum(over(a, b)), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };

  /* ---------- helpers ---------- */
  const px = v => parseFloat(v) || 0;
  const median = a => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const add = (o, k, n) => { o[k] = (o[k] || 0) + n; };
  const top = o => Object.entries(o).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  const MONO = /mono|courier|consol|menlo|code\b/i;
  const SERIF = /(^|[^-])\bserif|georgia|times|garamond|playfair|merriweather|lora\b|tiempos|canela|caslon|baskerville|didot|bodoni|freight ?text|fraunces|cormorant|editorial|instrument serif|newsreader|charter|recoleta|signifier|reckless/i;
  const SANSY = /sans|grotesk|grotesque|gothic|inter\b|helvetica|arial|system-ui/i;
  function familyKind(stack) {
    const first = stack.split(',')[0].replace(/["']/g, '').trim();
    if (MONO.test(first)) return 'mono';
    if (SANSY.test(first)) return 'sans';
    if (SERIF.test(first)) return 'serif';
    const last = stack.split(',').pop().trim();
    return last === 'serif' ? 'serif' : last === 'monospace' ? 'mono' : 'sans';
  }
  const familyName = stack => stack.split(',')[0].replace(/["']/g, '').trim().replace(/^__(.+?)_[0-9a-f]{6}$/i, '$1').replace(/_/g, ' ');

  function* walk(root) {
    for (const el of root.children) {
      if (/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|LINK|META|HEAD|IFRAME)$/i.test(el.tagName) || el.id === 'likeness-marks' || el.getAttribute('data-likeness') === 'skip') continue;
      yield el;
      if (el instanceof SVGElement) continue;
      if (el.shadowRoot) yield* walk(el.shadowRoot);
      yield* walk(el);
    }
  }
  function hasShadow(str) {
    if (!str || str === 'none') return false;
    return str.split(/,(?![^(]*\))/).some(layer => {
      if (/inset/.test(layer)) return false;
      const n = [...layer.matchAll(/(-?[\d.]+)px/g)].map(x => +x[1]);
      const c = layer.replace(/-?[\d.]+px/g, '').trim();
      return n[2] >= 4 && rgba(c)[3] > 0.03;
    });
  }
  function radiusOf(cs, w, h) {
    const v = cs.borderTopLeftRadius.split(' ')[0];
    return Math.min(v.endsWith('%') ? w * parseFloat(v) / 100 : px(v), w / 2, h / 2);
  }

  /* ---------- measure ---------- */
  // Returns { m, els }: m is plain data that can be saved, els are the live elements behind it.
  function measure() {
    const vw = document.documentElement.clientWidth;
    const docH = Math.max(document.documentElement.scrollHeight, innerHeight);
    const parentOf = el => el.parentElement || el.getRootNode().host || null;
    const opaque = new Map();      // element -> nearest opaque background owner
    const net = new Map();         // owner -> visible background area
    const texts = [], cards = [], buttons = [], gradients = [], hueEls = {};
    const hueArea = {}, hueText = {};
    let chars = 0, capsBits = 0, smallBits = 0, seen = 0;

    const rootBg = [document.body, document.documentElement].map(e => rgba(getComputedStyle(e).backgroundColor)).find(c => c[3] > 0.5) || [255, 255, 255, 1];
    const ROOT = { bg: rootBg, el: document.body };
    net.set(ROOT, vw * docH);
    opaque.set(document.body, ROOT); opaque.set(document.documentElement, ROOT);
    const seenCards = new Set(), skip = new Set();
    const note = (hue, el, where) => { (hueEls[hue] = hueEls[hue] || []).push({ el, where }); };

    for (const el of walk(document.body)) {
      if (++seen > 9000) break;
      const owner = opaque.get(parentOf(el)) || ROOT;
      opaque.set(el, owner);
      if (el instanceof SVGElement) continue;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      // Cookie banners belong to the law, not to the design.
      if (skip.has(parentOf(el)) || (cs.position === 'fixed' && !el.querySelector('h1') && /cookie|consent/i.test(el.textContent.slice(0, 2000)))) { skip.add(el); continue; }
      const r = el.getBoundingClientRect(), w = r.width, h = r.height;
      if (w < 2 || h < 2 || r.right < 0 || r.left > vw * 1.5) continue;

      const bg = rgba(cs.backgroundColor);
      const paints = bg[3] > 0.05 && (bg[3] < 1 || String(bg) !== String(owner.bg));
      if (bg[3] > 0.5) {
        const area = Math.max(0, Math.min(r.right, vw) - Math.max(r.left, 0)) * Math.min(h, docH);
        const me = { bg, el };
        net.set(me, area); net.set(owner, net.get(owner) - area); opaque.set(el, me);
      }

      if (cs.backgroundImage.includes('gradient(') && w * h > 2500) {
        const stops = (cs.backgroundImage.match(COLOUR_RE) || []).map(rgba).filter(c => c[3] > 0.2 && oklch(c).C > 0.09);
        if (stops.length) {
          gradients.push(el);
          // A rainbow reads as a rainbow, not as each colour inside it.
          const inside = new Set(stops.map(hueOf).filter(Boolean));
          if (inside.size <= 2) for (const hue of inside) note(hue, el, 'gradient');
        }
      }

      const bw = ['Top', 'Left', 'Bottom', 'Right'].filter(s => px(cs['border' + s + 'Width']) >= 1 && cs['border' + s + 'Style'] !== 'none' && rgba(cs['border' + s + 'Color'])[3] > 0.05).length;
      const shadow = hasShadow(cs.boxShadow);
      const isButton = el.matches('button,[role=button],a,input[type=submit],input[type=button]');
      if (isButton) {
        if ((paints || bw >= 3) && h >= 26 && h <= 90 && w >= 40 && w <= 460 && w >= h * 1.3) {
          buttons.push({ el, r: radiusOf(cs, w, h), h, shadow });
          const hue = hueOf(bg); if (hue) { add(hueArea, hue, 0); note(hue, el, 'button'); }
        }
      }
      if ((!isButton || h > 120) && w >= 140 && h >= 80 && w < vw * 0.95) {
        let box = null, rad = 0;
        if (/^(IMG|VIDEO|PICTURE|CANVAS)$/.test(el.tagName)) {
          box = el; rad = radiusOf(cs, w, h);
          for (let p = parentOf(el), i = 0; p && i < 3; p = parentOf(p), i++) {
            const pc = getComputedStyle(p), pr = p.getBoundingClientRect();
            if (pc.overflow !== 'visible' && radiusOf(pc, pr.width, pr.height) > 0) { box = p; rad = radiusOf(pc, pr.width, pr.height); break; }
          }
        } else if (paints || bw >= 3 || shadow) { box = el; rad = radiusOf(cs, w, h); }
        const b = box && box.getBoundingClientRect();
        const circle = b && rad >= Math.min(b.width, b.height) / 2 - 1;
        if (box && !circle && b.width < vw * 0.95 && !seenCards.has(box)) {
          seenCards.add(box); cards.push({ el: box, r: rad, shadow: shadow || hasShadow(getComputedStyle(box).boxShadow) });
        }
      }

      let own = '';
      for (const n of el.childNodes) if (n.nodeType === 3) own += n.data;
      own = own.replace(/\s+/g, ' ').trim();
      if (own) {
        const size = px(cs.fontSize), n = own.length;
        chars += n;
        const on = opaque.get(el);
        texts.push({ el, n, size, weight: px(cs.fontWeight), family: cs.fontFamily, align: cs.textAlign, col: rgba(cs.color), bg: on.bg, on: on.el, lead: px(cs.lineHeight) / size || null, track: px(cs.letterSpacing) / size });
        const hue = hueOf(rgba(cs.color));
        if (hue) { add(hueText, hue, n); note(hue, el, 'text'); }
        if (size <= 16 && n >= 3) {
          smallBits++;
          if (cs.textTransform === 'uppercase' || (/[A-Z]{4,}/.test(own) && own === own.toUpperCase())) capsBits++;
        }
      }
    }

    // Colour of the ground, by visible area.
    const total = vw * docH; let light = 0, seenArea = 0;
    for (const [o, a] of net) {
      const area = Math.max(0, a); if (!area) continue;
      light += oklch(o.bg).L * area; seenArea += area;
      const hue = hueOf(o.bg);
      if (hue) { add(hueArea, hue, area); if (area > 3000) note(hue, o.el, 'background'); }
    }
    const colouredArea = Object.values(hueArea).reduce((a, b) => a + b, 0) / total;
    const colouredText = Object.values(hueText).reduce((a, b) => a + b, 0) / Math.max(1, chars);
    const colouredButtons = buttons.filter(b => hueOf(rgba(getComputedStyle(b.el).backgroundColor))).length;

    // Headlines. Letters are pooled by style, so headlines split into spans still count.
    const pool = {};
    for (const t of texts) if (t.size >= 22) add(pool, t.size, t.n);
    // A real h1 wins over oversized decoration such as a footer wordmark.
    const h1 = {}; for (const t of texts) if (t.size >= 28 && t.el.closest('h1')) add(h1, t.size, t.n);
    const biggest = o => Math.max(0, ...Object.entries(o).filter(([, n]) => n >= 6).map(([s]) => +s));
    const headSize = biggest(h1) || biggest(pool) || null;
    const heads = headSize ? texts.filter(t => t.size >= Math.max(24, headSize * 0.7)) : [];
    const by = {}, kinds = {}, weights = {}; let centred = 0, headChars = 0;
    for (const t of heads) { add(by, familyName(t.family), t.n); add(kinds, familyKind(t.family), t.n); add(weights, t.weight, t.n); headChars += t.n; if (t.align === 'center') centred += t.n; }
    const bodies = {}, bodySizes = {}; for (const t of texts) if (t.size < 22) { add(bodies, familyName(t.family), t.n); if (t.size >= 13) add(bodySizes, t.size, t.n); }

    // The exact colours behind the look: the ground, the text on it, and the strongest button or text colour.
    const ground = [...net].sort((a, b) => b[1] - a[1])[0][0].bg, inks = {}, accents = {};
    for (const t of texts) { const c = hex(over(t.col, t.bg)); if (String(t.bg) === String(ground)) add(inks, c, t.n); if (hueOf(t.col)) add(accents, c, Math.min(t.n, 40) / 40); }
    for (const b of buttons) { const c = rgba(getComputedStyle(b.el).backgroundColor); if (hueOf(c)) add(accents, hex(c), 10); }
    const lead = heads.find(t => t.size === headSize), read = texts.filter(t => t.size === +top(bodySizes) && t.lead).sort((a, b) => b.n - a.n)[0];

    const hues = [...new Set([...Object.keys(hueArea), ...Object.keys(hueText), ...Object.keys(hueEls)])].filter(k =>
      (hueArea[k] || 0) / total > 0.004 || (hueText[k] || 0) / Math.max(1, chars) > 0.015 || (hueEls[k] || []).some(x => x.where === 'button' || x.where === 'gradient'));

    const share = (list, f) => list.length ? list.filter(f).length / list.length : null;
    return {
      m: {
        ground: light / Math.max(1, seenArea),
        colour: Math.max(colouredArea, colouredText * 0.5, colouredButtons || gradients.length ? 0.011 : 0),
        headSize, headWeight: heads.length ? +top(weights) : null, headType: heads.length ? top(kinds) : null,
        headFont: heads.length ? top(by) : null, bodyFont: top(bodies),
        align: headChars ? centred / headChars : null,
        corners: cards.length >= 2 ? median(cards.map(c => c.r)) : null,
        buttonPx: buttons.length ? median(buttons.map(b => b.r)) : null,
        button: buttons.length ? median(buttons.map(b => b.r / (b.h / 2))) : null,
        shadows: cards.length >= 2 ? share(cards, c => c.shadow) : null,
        gradients: gradients.length,
        space: chars > 200 ? chars / (total / 1e5) : null,
        caps: smallBits >= 8 ? capsBits / smallBits : null,
        hues,
        pal: { bg: hex(ground), ink: top(inks), accent: top(accents) },
        headLead: lead?.lead ?? null, headTrack: lead?.track ?? null, bodySize: +top(bodySizes) || null, bodyLead: read?.lead ?? null,
        thin: texts.length < 14 && cards.length < 2
      },
      els: { cards, buttons, heads, gradients, hueEls, texts }
    };
  }

  /* ---------- traits: each one sorts a number into a plain-language habit ---------- */
  const T = {
    ground: { bin: v => v < 0.4 ? 'dark' : v > 0.78 ? 'light' : 'mid', say: { dark: 'dark backgrounds', light: 'light backgrounds', mid: 'mid-tone backgrounds' }, title: { dark: 'Dark background', light: 'Light background', mid: 'Mid-tone background' } },
    colour: { bin: v => v < 0.01 ? 'none' : v < 0.15 ? 'touch' : 'lots', say: { none: 'almost no colour', touch: 'just a touch of colour', lots: 'a lot of colour' }, title: { none: 'Almost no colour', touch: 'Only a touch of colour', lots: 'A lot of colour' } },
    headSize: { bin: v => v < 44 ? 'small' : v < 76 ? 'big' : 'huge', say: { small: 'quiet, small headlines', big: 'big headlines', huge: 'huge headlines' }, title: { small: 'Small headlines', big: 'Big headlines', huge: 'Huge headlines' } },
    headWeight: { bin: v => v <= 450 ? 'light' : v <= 600 ? 'medium' : 'bold', say: { light: 'light headline weight', medium: 'medium headline weight', bold: 'bold headlines' }, title: { light: 'Thin headlines', medium: 'Medium-weight headlines', bold: 'Bold headlines' } },
    headType: { bin: v => v, say: { sans: 'sans headlines', serif: 'serif headlines', mono: 'monospace headlines' }, title: { sans: 'Sans headlines', serif: 'Serif headlines', mono: 'Monospace headlines' } },
    align: { bin: v => v >= 0.5 ? 'centre' : 'left', say: { centre: 'centred headlines', left: 'left-aligned headlines' }, title: { centre: 'Centred headlines', left: 'Left-aligned headlines' } },
    corners: { bin: v => v < 5 ? 'sharp' : v <= 18 ? 'soft' : 'round', say: { sharp: 'sharp corners', soft: 'gently rounded corners', round: 'very round corners' }, title: { sharp: 'Sharp corners', soft: 'Gently rounded corners', round: 'Very round corners' } },
    button: { bin: v => v < 0.25 ? 'square' : v < 0.85 ? 'soft' : 'pill', say: { square: 'square buttons', soft: 'rounded buttons', pill: 'pill buttons' }, title: { square: 'Square buttons', soft: 'Rounded buttons', pill: 'Pill buttons' } },
    shadows: { bin: v => v < 0.15 ? 'flat' : 'raised', say: { flat: 'flat boxes with no shadow', raised: 'boxes with soft shadows' }, title: { flat: 'Flat boxes', raised: 'Shadows on boxes' } },
    gradients: { bin: v => v ? 'yes' : 'no', say: { yes: 'colourful gradients', no: 'no colourful gradients' }, title: { yes: 'Colourful gradients', no: 'No gradients' } },
    space: { bin: v => v < 45 ? 'airy' : v < 130 ? 'even' : 'dense', say: { airy: 'lots of empty space', even: 'an even amount of text', dense: 'dense, text-heavy pages' }, title: { airy: 'Lots of empty space', even: 'Even spacing', dense: 'Dense page' } },
    caps: { bin: v => v < 0.12 ? 'no' : 'yes', say: { yes: 'small uppercase labels', no: 'no uppercase labels' }, title: { yes: 'Uppercase labels', no: 'No uppercase labels' } }
  };
  const binOf = (id, m) => m[id] === null || m[id] === undefined ? null : T[id].bin(m[id]);

  /* ---------- learn ---------- */
  const NEED = 3;
  function learn(sites, off = []) {
    const love = sites.filter(s => s.kind === 'love').map(s => s.m), hate = sites.filter(s => s.kind === 'hate').map(s => s.m);
    const habits = [], blurred = [];
    const share = (list, id, bin) => { const k = list.map(m => binOf(id, m)).filter(Boolean); return { n: k.filter(b => b === bin).length, of: k.length }; };
    if (love.length >= NEED) for (const id in T) {
      const known = love.map(m => binOf(id, m)).filter(Boolean);
      if (known.length < NEED) continue;
      const c = {}; known.forEach(b => add(c, b, 1));
      const bin = top(c), L = share(love, id, bin), H = share(hate, id, bin);
      const rate = L.n / L.of;
      const h = { key: id + ':' + bin, id, bin, love: L, hate: H, say: T[id].say[bin], title: T[id].title[bin] };
      if (rate >= 0.7) {
        // If the sites you hate do it just as much, it says nothing about you.
        if (H.of >= 2 && H.n / H.of >= rate - 0.15) blurred.push(h);
        else {
          h.weight = rate - (H.of ? H.n / H.of : 0.5) + 0.5;
          const vals = love.filter(m => binOf(id, m) === bin).map(m => id === 'button' ? m.buttonPx : m[id]).filter(v => typeof v === 'number');
          h.value = median(vals);
          habits.push(h);
        }
      }
    }
    // Things you avoid: on at least half of the sites you hate, and on almost none you love.
    // From 4 loved sites on, one exception is allowed, so a single green banner can't make green "yours".
    const avoid = [], favourite = HUES.map(([hue]) => [hue, love.filter(m => m.hues.includes(hue)).length]).sort((a, b) => b[1] - a[1])[0];
    if (love.length >= NEED && hate.length >= 2) {
      const shunned = (L, H) => H.n >= 2 && H.n / H.of >= 0.5 && L.of >= NEED && L.n / L.of <= 0.25;
      for (const id in T) {
        if (habits.some(h => h.id === id)) continue;
        const bins = {}; love.map(m => binOf(id, m)).filter(Boolean).forEach(b => add(bins, b, 1));
        const goal = top(bins);
        for (const bin of Object.keys(T[id].say)) {
          const L = share(love, id, bin), H = share(hate, id, bin);
          if (bin === goal || !shunned(L, H)) continue;
          const vals = love.filter(m => binOf(id, m) === goal).map(m => id === 'button' ? m.buttonPx : m[id]).filter(v => typeof v === 'number');
          avoid.push({ key: 'no-' + id + ':' + bin, id, bin, avoid: true, target: { bin: goal, value: median(vals) }, love: L, hate: H, say: T[id].say[bin].startsWith('no ') ? T[id].say[goal] : 'no ' + T[id].say[bin], title: 'Avoids ' + T[id].say[bin], weight: H.n / H.of - L.n / L.of + 0.5 });
        }
      }
      for (const [hue] of HUES) {
        const L = { n: love.filter(m => m.hues.includes(hue)).length, of: love.length }, H = { n: hate.filter(m => m.hues.includes(hue)).length, of: hate.length };
        if (shunned(L, H)) avoid.push({ key: 'hue:' + hue, id: 'hue', bin: hue, avoid: true, love: L, hate: H, say: 'no ' + hue, title: 'Avoids ' + hue, instead: favourite[1] >= 2 && favourite[0] !== hue ? favourite[0] : null, weight: H.n / H.of - L.n / L.of + 0.5 });
      }
    }
    const all = [...habits, ...avoid].map(h => ({ ...h, off: off.includes(h.key) })).sort((a, b) => b.weight - a.weight);
    return { habits: all, blurred, loves: love.length, hates: hate.length, ready: love.length >= NEED && all.some(h => !h.off) };
  }

  /* ---------- compare ---------- */
  function compare(m, taste) {
    const rows = [];
    for (const h of taste.habits) {
      if (h.off) continue;
      if (h.id === 'hue') { rows.push({ ...h, ok: !m.hues.includes(h.bin), got: h.bin }); continue; }
      const got = binOf(h.id, m);
      if (got) rows.push({ ...h, ok: (got === h.bin) !== !!h.avoid, got });
    }
    return rows;
  }
  const FIX = {
    corners: h => ({ css: { borderRadius: Math.round(h.value) + 'px' }, text: `Set box corners to ${Math.round(h.value)}px.` }),
    button: h => h.bin === 'pill' ? { css: { borderRadius: '999px' }, text: 'Make buttons full pills (999px).' } : { css: { borderRadius: Math.round(h.value) + 'px' }, text: `Set button corners to ${Math.round(h.value)}px.` },
    shadows: h => h.bin === 'flat' ? { css: { boxShadow: 'none' }, text: 'Remove the shadows.' } : { text: 'Lift boxes with one soft shadow.' },
    headWeight: h => ({ css: { fontWeight: String(h.value) }, text: `Set headline weight to ${h.value}.` }),
    headSize: h => ({ text: `Your headlines usually sit near ${Math.round(h.value)}px.` }),
    align: h => ({ css: { textAlign: h.bin === 'centre' ? 'center' : 'left' }, text: h.bin === 'centre' ? 'Centre the headlines.' : 'Align headlines left.' }),
    headType: h => ({ text: `Try a ${h.bin === 'mono' ? 'monospace' : h.bin} typeface for headlines.` }),
    gradients: h => h.bin === 'no' ? { css: { backgroundImage: 'none' }, text: 'Replace gradients with one flat colour.' } : { text: 'You often enjoy a colourful gradient. Try one.' },
    ground: h => ({ text: `Try a ${h.bin === 'mid' ? 'mid-tone' : h.bin} background.` }),
    colour: h => ({ text: { none: 'Take the colour out and let black, white and grey do the work.', touch: 'Keep colour to one or two small spots.', lots: 'Let colour fill whole sections.' }[h.bin] }),
    space: h => ({ text: { airy: 'Cut text and give sections more room.', even: 'Balance text and empty space.', dense: 'Bring content closer together.' }[h.bin] }),
    caps: h => h.bin === 'no' ? { css: { textTransform: 'none' }, text: 'Write small labels in normal case.' } : { text: 'Try small uppercase labels.' },
    hue: h => ({ text: h.instead ? `Swap the ${h.bin}. You often go for ${h.instead}.` : `Swap the ${h.bin} for a colour you use.` })
  };
  const fixFor = h => FIX[h.id](h.target ? { ...h, ...h.target } : h);
  // Elements on the page responsible for a mismatch.
  function culprits(row, els) {
    const id = row.id; let list = [];
    const off = bin => row.avoid ? bin === row.bin : bin !== row.bin;
    if (id === 'corners') list = els.cards.filter(c => off(T.corners.bin(c.r)));
    else if (id === 'button') list = els.buttons.filter(b => off(T.button.bin(b.r / (b.h / 2))));
    else if (id === 'shadows') list = off('raised') ? els.cards.filter(c => c.shadow) : [];
    else if (id === 'headWeight') list = els.heads.filter(t => off(T.headWeight.bin(t.weight)));
    else if (id === 'headType') list = els.heads.filter(t => off(familyKind(t.family)));
    else if (id === 'headSize') { const max = Math.max(...els.heads.map(t => t.size)); list = els.heads.filter(t => t.size === max); }
    else if (id === 'align') list = els.heads.filter(t => off(t.align === 'center' ? 'centre' : 'left'));
    else if (id === 'gradients') list = off('yes') ? els.gradients.map(el => ({ el })) : [];
    else if (id === 'caps') list = off('yes') ? els.texts.filter(t => t.size <= 16 && getComputedStyle(t.el).textTransform === 'uppercase') : [];
    else if (id === 'hue') list = [...(els.hueEls[row.bin] || [])].sort((a, b) => 'bgt'.indexOf(a.where[0]) - 'bgt'.indexOf(b.where[0]));
    // Letters and words of one split headline should count as one place.
    const out = new Set();
    for (const { el } of list) {
      const block = /^(headWeight|headType|headSize|align)$/.test(id) ? el.closest('h1,h2,h3,h4,h5,h6,p') || el : el;
      out.add(block);
    }
    return [...out].filter(e => e !== document.body && e !== document.documentElement);
  }

  globalThis.Likeness = { measure, learn, compare, culprits, fixFor, T, binOf, NEED, colour: { rgba, oklch, hueOf, hex, contrast, COLOUR_RE } };
})();
