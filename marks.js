/* Draws numbered marks on the page being checked. Lives in a shadow root so site styles can't touch it. */
(() => {
  if (globalThis.LikenessMarks) return;
  let host, layer, groups = [], undo = [], raf = 0, cursor = {}, flat = [], at = -1, say = null;
  const CSS = `
    :host{all:initial}
    .box{position:absolute;box-sizing:border-box;border:2px solid #0069e0;border-radius:4px;box-shadow:0 0 0 1px #fff;pointer-events:none}
    .box.on{background:rgba(0,105,224,.14);border-width:3px}
    .tag{position:absolute;left:-2px;top:-2px;max-width:260px;display:flex;align-items:center;gap:8px;pointer-events:auto;cursor:default;
      background:#0069e0;color:#fff;font:600 13px/1.5 'Geist',ui-sans-serif,system-ui,-apple-system,sans-serif;padding:3px 8px;border-radius:4px 0 8px 0;white-space:nowrap}
    .bar{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);display:flex;align-items:center;gap:4px;max-width:calc(100vw - 32px);padding:6px;border-radius:99px;background:#0a0d12;color:#fff;font:500 14px/20px 'Geist',ui-sans-serif,system-ui,-apple-system,sans-serif;box-shadow:rgba(4,69,144,.3) 0 14px 28px}
    .bar p{margin:0;padding:0 8px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .bar button{all:unset;flex:none;box-sizing:border-box;min-width:40px;height:40px;padding:0 12px;border-radius:99px;text-align:center;cursor:pointer;font-weight:600}
    .bar button:hover{background:#3b3d41}.bar button:focus-visible{outline:2px solid #cce7ff;outline-offset:-2px}
    .tag span{display:none}
    .tag:hover span,.box.on .tag span{display:inline}
    .tag:hover{z-index:2}`;
  function place() {
    raf = 0; if (!host) return;
    const sx = scrollX, sy = scrollY, o = host.getBoundingClientRect();
    for (const g of groups) for (const b of g.boxes) {
      const r = b.el.getBoundingClientRect();
      b.node.style.display = r.width && r.height ? '' : 'none';
      b.node.style.cssText += `;left:${r.left - o.left}px;top:${r.top - o.top}px;width:${r.width}px;height:${r.height}px`;
    }
  }
  const queue = () => { raf = raf || requestAnimationFrame(place); };
  function restore() { for (const [el, prop, v, pr] of undo.reverse()) v ? el.style.setProperty(prop, v, pr) : el.style.removeProperty(prop); undo = []; }
  function clear() {
    restore(); removeEventListener('scroll', queue, true); removeEventListener('resize', queue);
    removeEventListener('keydown', esc, true); host?.remove(); host = null; groups = []; cursor = {}; flat = []; at = -1; say = null;
  }
  const esc = e => { if (e.key === 'Escape') clear(); };
  function step(d) { at = (at + d + flat.length) % flat.length; go(flat[at]); }
  // A small bar on the page itself, because the popup closes as soon as you click the page.
  function bar() {
    const b = document.createElement('div'), btn = (t, l, f) => { const x = document.createElement('button'); x.type = 'button'; x.textContent = t; x.setAttribute('aria-label', l); x.onclick = f; return x; };
    b.className = 'bar'; b.setAttribute('role', 'toolbar'); b.setAttribute('aria-label', 'Likeness marks'); say = document.createElement('p'); say.setAttribute('role', 'status'); say.textContent = flat.length + (flat.length === 1 ? ' mark' : ' marks') + ' on this page';
    b.append(btn('\u2190', 'Previous mark', () => step(at < 0 ? 0 : -1)), say, btn('\u2192', 'Next mark', () => step(1)), btn('Clear', 'Clear all marks', clear)); layer.append(b); addEventListener('keydown', esc, true);
  }
  function show(list, opts = {}) {
    clear(); groups = list.map(g => ({ ...g, boxes: [] }));
    if (!list.some(g => g.els.length)) return {};
    host = document.createElement('div'); host.id = 'likeness-marks';
    host.style.cssText = 'all:initial;position:absolute;left:0;top:0;width:0;height:0;z-index:2147483647';
    layer = host.attachShadow({ mode: 'open' });
    const st = document.createElement('style'); st.textContent = CSS; layer.append(st);
    const used = new Map();
    // Mark the outer box only; anything nested inside it has the same problem.
    const outer = els => {
      const kept = [], area = r => r.width * r.height;
      for (const e of [...els].sort((a, b) => area(b.getBoundingClientRect()) - area(a.getBoundingClientRect()))) {
        const r = e.getBoundingClientRect(); if (!area(r)) continue;
        const covered = kept.some(k => { const w = Math.min(r.right, k.r.right) - Math.max(r.left, k.r.left), h = Math.min(r.bottom, k.r.bottom) - Math.max(r.top, k.r.top); return w > 0 && h > 0 && w * h > area(r) * 0.6; });
        if (!covered) kept.push({ e, r });
      }
      return kept.sort((a, b) => a.r.top - b.r.top || a.r.left - b.r.left).slice(0, 30).map(k => k.e);
    };
    for (const g of groups) for (const el of outer(g.els)) {
      const node = document.createElement('div'), tag = document.createElement('div'), txt = document.createElement('span');
      node.className = 'box'; tag.className = 'tag'; tag.append(String(g.no)); txt.textContent = g.fix; tag.append(txt); node.append(tag);
      const k = used.get(el) || 0; used.set(el, k + 1); if (k) tag.style.left = k * 26 - 2 + 'px';
      layer.append(node); g.boxes.push({ el, node });
    }
    document.documentElement.append(host);
    addEventListener('scroll', queue, { capture: true, passive: true }); addEventListener('resize', queue);
    flat = groups.flatMap(g => g.boxes.map(b => ({ g, b }))).sort((x, y) => x.b.el.getBoundingClientRect().top - y.b.el.getBoundingClientRect().top);
    if (opts.bar) bar();
    place();
    return Object.fromEntries(groups.map(g => [g.no, g.boxes.length]));
  }
  function go(x) {
    for (const y of flat) y.b.node.classList.remove('on');
    x.b.node.classList.add('on'); x.b.el.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    at = flat.indexOf(x); if (say) say.textContent = `${at + 1} of ${flat.length}: ${x.g.fix}`;
  }
  function focus(no) {
    const mine = flat.filter(x => x.g.no === no); if (!mine.length) return false;
    const i = cursor[no] = ((cursor[no] ?? -1) + 1) % mine.length; go(mine[i]); return true;
  }
  function preview(on) {
    restore();
    if (on) for (const g of groups) if (g.css) for (const el of g.els) for (const [k, v] of Object.entries(g.css)) {
      const p = k.replace(/[A-Z]/g, c => '-' + c.toLowerCase());
      for (const t of p === 'font-weight' || p === 'text-align' || p === 'text-transform' ? [el, ...el.querySelectorAll('*')] : [el]) {
        undo.push([t, p, t.style.getPropertyValue(p), t.style.getPropertyPriority(p)]); t.style.setProperty(p, v, 'important');
      }
    }
    queue(); setTimeout(queue, 400);
  }
  globalThis.LikenessMarks = { show, clear, focus, preview };
})();
