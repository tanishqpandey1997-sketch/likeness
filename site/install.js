/* three ways to install: the tabs, the copy buttons, and links that open the right tab */
{ const box = document.getElementById('ways'), tabs = [...box.querySelectorAll('[role=tab]')], say = document.getElementById('copied');
  const open = (t, focus) => { for (const x of tabs) { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; document.getElementById(x.getAttribute('aria-controls')).hidden = !on; } if (focus) t.focus(); };
  tabs.forEach((t, i) => { t.onclick = () => open(t); t.onkeydown = e => { const k = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key]; if (k === undefined) return; e.preventDefault(); open(tabs[(k + tabs.length) % tabs.length], true); }; });
  document.querySelectorAll('[data-way]').forEach(a => a.addEventListener('click', () => open(document.getElementById(a.dataset.way))));
  document.querySelectorAll('.cmd').forEach(c => { const b = c.querySelector('button'), code = c.querySelector('code'); b.onclick = async () => { let ok = true; try { await navigator.clipboard.writeText(code.textContent); } catch { ok = false; getSelection().selectAllChildren(code); } b.textContent = ok ? 'Copied' : 'Selected'; say.textContent = ok ? 'Command copied' : 'Command selected, press copy'; setTimeout(() => { b.textContent = 'Copy'; say.textContent = ''; }, 1800); }; });
  open(tabs[0]); }
