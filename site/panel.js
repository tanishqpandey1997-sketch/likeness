/* The two portraits and the list of differences, used by the popup and the landing page. */
(() => {
  const F = globalThis.LikenessFace, L = globalThis.Likeness;
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(k => k != null)); return n; };
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's'), upper = s => s[0].toUpperCase() + s.slice(1);
  function duo(nameB = 'This page') {
    const a = F.create({}, { label: 'Your portrait, drawn from your taste', known: 0 }), b = F.create({}, { label: 'This page\'s portrait', known: 0 });
    const cb = el('figcaption', { textContent: nameB }), fb = el('figure', {}, el('div', { className: 'pic' }, b), cb), fa = el('figure', {}, el('div', { className: 'pic' }, a), el('figcaption', { textContent: 'You' })), node = el('div', { className: 'duo' }, fa, fb);
    return { node, name: t => { cb.textContent = t; cb.title = t; }, set: (you, known, rows, most = 99) => { a.set(you, [], known); rows ? b.set(F.ofPage(you, rows), F.pins(rows).filter(p => p.no <= most)) : b.set({}, [], 0); fb.classList.toggle('same', !!rows && rows.length > 2 && rows.every(r => r.ok)); },
      point: no => { for (const p of b.querySelectorAll('.pin')) p.classList.toggle('on', p.dataset.no === String(no)); } };
  }
  const evidence = (r, sites = 'sites ') => r.avoid ? `Seen on ${r.hate.n} of ${r.hate.of} ${sites}you turned down, and ${r.love.n ? `only ${r.love.n} of ${r.love.of}` : 'none'} you love.` : `You chose ${r.say} on ${r.love.n} of ${r.love.of} ${sites}you love.`;
  const titleOf = r => r.id === 'hue' ? upper(r.bin) : L.T[r.id].title[r.got];
  function issues(rows, { onpick, point, sites } = {}) {
    return el('ol', { className: 'issues' }, ...rows.filter(r => !r.ok).map(r => {
      const kids = [el('span', { className: 'n', textContent: r.no }), el('span', {}, el('b', { textContent: titleOf(r) }), el('span', { textContent: r.fix }), el('small', { textContent: evidence(r, sites) })), r.places && onpick ? el('span', { className: 'see', textContent: r.places > 1 ? `Show ${r.places}` : 'Show' }) : null];
      const n = r.places && onpick ? el('button', { type: 'button', className: 'issue', onclick: () => onpick(r.no) }, ...kids) : el('div', { className: 'issue' }, ...kids);
      if (point) for (const [on, off] of [['pointerenter', 'pointerleave'], ['focus', 'blur']]) { n.addEventListener(on, () => point(r.no)); n.addEventListener(off, () => point(0)); }
      return el('li', {}, n);
    }));
  }
  globalThis.LikenessPanel = { el, plural, upper, duo, evidence, issues, titleOf };
})();
