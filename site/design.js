/* Turns a taste into exact values and a DESIGN.md (the open format from Google Labs that coding agents read).
   Other tools copy one site into that file. This one takes what the sites you love have in common. */
(() => {
  const L = globalThis.Likeness, { rgba, oklch, hueOf, contrast } = L.colour, HEX = /^#[0-9a-f]{6}$/i;
  const median = a => { const s = a.filter(v => typeof v === 'number' && isFinite(v)).sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null; };
  const count = a => { const o = new Map(); for (const v of a) if (v) o.set(v, (o.get(v) || 0) + 1); return [...o].sort((x, y) => y[1] - x[1]); };
  // Font names come from web pages, so only plain names get through.
  const font = f => { const n = String(f || '').replace(/[^\p{L}\p{N} .-]/gu, '').trim().slice(0, 40); return /^(-apple-system|blinkmacsystemfont|ui-|system-ui)/i.test(n) ? 'system-ui' : n; };
  const site = u => { try { const x = new URL(u); return x.protocol === 'sample:' ? 'a sample' : x.host.replace(/^www\./, '') || 'a file'; } catch { return 'a file'; } };
  const lab = c => { const o = oklch(rgba(c)), h = o.h * Math.PI / 180; return [o.L, o.C * Math.cos(h), o.C * Math.sin(h)]; };
  // The real colour closest to all the others. An average would be a colour nobody chose.
  const middle = (list, of) => list.map(s => [s, list.reduce((d, o) => d + Math.hypot(...lab(of(s)).map((v, i) => v - lab(of(o))[i])), 0)]).sort((a, b) => a[1] - b[1])[0]?.[0];
  const GENERIC = { serif: 'Georgia, serif', sans: 'system-ui, sans-serif', mono: 'ui-monospace, monospace' };

  function tokens(sites, taste) {
    const love = sites.filter(s => s.kind === 'love'), on = taste.habits.filter(h => !h.off), habit = id => on.find(h => h.id === id && !h.avoid), no = new Set(on.filter(h => h.id === 'hue').map(h => h.bin));
    const grounds = count(love.map(s => L.binOf('ground', s.m))), g = grounds[0]?.[0] || 'light', pal = love.filter(s => s.m.pal && HEX.test(s.m.pal.bg) && HEX.test(s.m.pal.ink));
    const base = middle(pal.filter(s => L.binOf('ground', s.m) === g && contrast(rgba(s.m.pal.ink), rgba(s.m.pal.bg)) >= 4.5), s => s.m.pal.bg);
    const bright = pal.filter(s => HEX.test(s.m.pal.accent) && hueOf(rgba(s.m.pal.accent)) && !no.has(hueOf(rgba(s.m.pal.accent)))), hues = count(bright.map(s => hueOf(rgba(s.m.pal.accent)))), pick = middle(hues[0]?.[1] >= 2 ? bright.filter(s => hueOf(rgba(s.m.pal.accent)) === hues[0][0]) : bright, s => s.m.pal.accent);
    const accent = pick?.m.pal.accent || null, face = (key, fall) => { const f = count(love.map(s => font(s.m[key]))); return { name: f[0]?.[1] >= 2 ? f[0][0] : fall, shared: f[0]?.[1] >= 2 ? f[0][1] : 0, seen: f.map(x => x[0]) }; };
    const kind = count(love.map(s => s.m.headType))[0]?.[0] || 'sans', val = (id, key = id) => habit(id)?.value ?? median(love.map(s => s.m[key]));
    return { love: love.length, habit, on, bg: base?.m.pal.bg || (g === 'dark' ? '#101114' : '#ffffff'), ink: base?.m.pal.ink || (g === 'dark' ? '#f5f5f5' : '#161616'), base: base && site(base.url), ground: habit('ground'), exact: !!base,
      accent, onAccent: accent && (contrast([255, 255, 255, 1], rgba(accent)) >= contrast([17, 17, 17, 1], rgba(accent)) ? '#ffffff' : '#111111'), accentFrom: pick && site(pick.url), accentHue: accent && hueOf(rgba(accent)), accentN: hues[0]?.[1] || 0,
      head: { ...face('headFont', GENERIC[kind]), size: val('headSize'), weight: val('headWeight'), lead: median(love.map(s => s.m.headLead)), track: median(love.map(s => s.m.headTrack)) }, body: { ...face('bodyFont', GENERIC.sans), size: median(love.map(s => s.m.bodySize)), lead: median(love.map(s => s.m.bodyLead)) },
      card: val('corners'), button: val('button', 'buttonPx'), pill: habit('button')?.bin === 'pill' };
  }

  function md(sites, taste, name = 'My design taste') {
    const t = tokens(sites, taste), q = JSON.stringify, n2 = v => Math.round(v * 100) / 100, px = v => Math.round(v) + 'px', y = [], put = (d, k, v) => y.push('  '.repeat(d) + k + ':' + (v === undefined ? '' : ' ' + v));
    const said = id => { const h = t.habit(id); return h ? `${h.title} (${h.love.n} of ${h.love.of} sites I love).` : null; }, unsure = what => `The sites I love don't agree on ${what}, so treat this as a starting point.`;
    put(0, 'version', 'alpha'); put(0, 'name', q(name)); put(0, 'description', q(`Measured by Likeness from ${t.love} sites I love, not copied from one of them.`));
    put(0, 'colors'); put(1, 'primary', q(t.ink)); put(1, 'neutral', q(t.bg)); if (t.accent) { put(1, 'tertiary', q(t.accent)); put(1, 'on-tertiary', q(t.onAccent)); }
    const type = (id, f, extra) => { put(1, id); put(2, 'fontFamily', q(f.name)); if (f.size) put(2, 'fontSize', px(f.size)); if (f.weight) put(2, 'fontWeight', Math.round(f.weight)); if (f.lead) put(2, 'lineHeight', n2(f.lead)); if (extra) put(2, 'letterSpacing', extra); };
    put(0, 'typography'); type('headline-lg', t.head, t.head.track && Math.abs(t.head.track) >= .005 ? Math.round(t.head.track * 1000) / 1000 + 'em' : null); type('body-md', t.body);
    if (t.card !== null || t.button !== null) { put(0, 'rounded'); if (t.card !== null) put(1, 'card', px(t.card)); if (t.button !== null) put(1, 'button', t.pill ? '999px' : px(t.button)); }
    put(0, 'components'); put(1, 'page'); put(2, 'backgroundColor', '"{colors.neutral}"'); put(2, 'textColor', '"{colors.primary}"'); put(2, 'typography', '"{typography.body-md}"');
    put(1, 'button-primary'); put(2, 'backgroundColor', t.accent ? '"{colors.tertiary}"' : '"{colors.primary}"'); put(2, 'textColor', t.accent ? '"{colors.on-tertiary}"' : '"{colors.neutral}"'); if (t.button !== null) put(2, 'rounded', '"{rounded.button}"');
    if (t.card !== null) { put(1, 'card'); put(2, 'rounded', '"{rounded.card}"'); }
    y.push('omitted:', '  - section: spacing', '    reason: "Likeness measures how full a page is, not a spacing scale. See Layout."', '  - section: motion', '    reason: "Not measured."');
    const S = [], sec = (h, ...l) => { l = l.filter(Boolean); if (l.length) S.push(`## ${h}\n\n${l.join('\n')}`); }, fonts = f => f.seen.length ? `Fonts on sites I love: ${f.seen.slice(0, 5).join(', ')}.` : null;
    sec('Overview', `This is one person's taste, measured from ${t.love} sites they love. ${t.on.some(h => !h.avoid) ? 'It comes down to ' + t.on.filter(h => !h.avoid).slice(0, 5).map(h => h.say).join(', ') + '.' : ''}`);
    sec('Colors', said('ground') || unsure('the background'), said('colour'), t.exact ? `- **Neutral (${t.bg})** and **Primary (${t.ink}):** the background and text pair from ${t.base}, the closest to the middle of them all.` : `- **Neutral (${t.bg})** and **Primary (${t.ink}):** plain stand-ins. These sites were saved without exact colours.`, t.accent ? `- **Tertiary (${t.accent}):** the accent from ${t.accentFrom}. ${t.accentN >= 2 ? `${t.accentN} sites I love use ${t.accentHue}.` : 'No two of them share an accent, so ask me before leaning on it.'}` : null);
    sec('Typography', said('headType') || unsure('a kind of typeface'), said('headSize'), said('headWeight'), said('align'), t.head.shared ? `${t.head.name} is on ${t.head.shared} of them.` : 'No headline font is shared, so this is a plain fallback. Pick one of the same kind.', fonts(t.head), said('caps'));
    sec('Layout', said('space') || 'No clear pattern in how full the page is.');
    sec('Elevation & Depth', said('shadows'), said('gradients'));
    sec('Shapes', said('corners') || (t.card !== null ? unsure('box corners') : null), said('button') || (t.button !== null ? unsure('button shape') : null));
    const avoid = t.on.filter(h => h.avoid);
    sec("Do's and Don'ts", ...t.on.filter(h => !h.avoid).map(h => `- Do: ${h.say}.`), ...avoid.map(h => `- ${h.id !== 'hue' && L.T[h.id].say[h.bin].startsWith('no ') ? `Do: ${h.say}. The opposite` : `Don't: ${h.id === 'hue' ? h.bin : L.T[h.id].say[h.bin]}. It`} was on ${h.hate.n} of ${h.hate.of} sites I turned down.`), '- Do keep text at 4.5:1 contrast or better, even where it clashes with a habit above.');
    return `---\n${y.join('\n')}\n---\n\n# ${name}\n\n${S.join('\n\n')}\n`;
  }
  globalThis.LikenessDesign = { tokens, md };
})();
