/* A small moderated usability test. You sit next to one person, read each task aloud, and press what happened.
   Results stay in this browser. Nothing is sent anywhere, and no names are asked for. */
{
  const app = document.querySelector('#app'), KEY = 'likeness-usability';
  const el = (t, p = {}, ...k) => { const n = Object.assign(document.createElement(t), p); n.append(...k.filter(x => x != null)); return n; };
  const TASKS = {
    site: { name: 'The website', hint: 'Open the landing page on their screen.', list: [
      ['Say what it is', 'Look at the top of this page. Without scrolling, tell me what this product does.', ['Do they mention taste, or matching a page to them?', 'Do they think it changes your face or makes avatars?'], 60],
      ['Fix the example', 'The example page at the top doesn\'t match the taste next to it. Make them match.', ['Do they use Fix everything, or change options one by one?', 'Do they notice the two portraits becoming the same?'], 90],
      ['Read the face', 'What does the mouth of the portrait stand for?', ['Do they find the section about parts?', 'Do they answer buttons?'], 60],
      ['Get a portrait', 'Draw a portrait of your own taste.', ['Do they understand Love it and Not me?', 'Do they know when they have picked enough?'], 120],
      ['Check the page', 'Find out whether this website matches your taste, and what is different.', ['Do they press Check this page?', 'Can they explain one difference in their own words?'], 90]
    ] },
    ext: { name: 'The extension', hint: 'Install it first, with nothing saved. Open any website.', list: [
      ['Start from nothing', 'Open Likeness and get your first portrait.', ['Do they find the samples, or visit real sites?', 'Do they know how many are left?'], 180],
      ['Teach it a no', 'Tell Likeness you don\'t like the page you\'re on.', ['Do they find Not me at the bottom?', 'Do they notice it was saved?'], 45],
      ['Check a page', 'Open another website. Find out if it looks like you.', ['Do they read the portraits or the list first?', 'Do they understand the verdict?'], 90],
      ['Find the spot', 'Show me where on the page the first problem is.', ['Do they press the row, or look for marks themselves?', 'Do they use the arrows on the page?'], 60],
      ['Correct it', 'Likeness got one of your habits wrong. Make it stop using that one.', ['Do they open My taste?', 'Do they trust that the switch worked?'], 60]
    ] }
  };
  const SUS = ['I think I would like to use this often.', 'I found it more complicated than it needed to be.', 'I thought it was easy to use.', 'I think I would need help from a technical person to use it.', 'I found the different parts worked well together.', 'I thought there was too much inconsistency in it.', 'I imagine most people would learn to use it very quickly.', 'I found it awkward to use.', 'I felt confident using it.', 'I needed to learn a lot before I could get going.'];
  let all = []; try { all = JSON.parse(localStorage.getItem(KEY)) || []; } catch {}
  const store = () => localStorage.setItem(KEY, JSON.stringify(all));
  let run = null, tick = 0;
  const page = (...k) => { clearInterval(tick); app.replaceChildren(...k); app.focus({ preventScroll: true }); scrollTo(0, 0); };
  const btn = (text, onclick, soft) => el('button', { type: 'button', className: 'btn' + (soft ? ' soft' : ''), textContent: text, onclick });
  const mmss = s => `${Math.floor(s / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`;
  const median = a => { a = [...a].sort((x, y) => x - y); const m = a.length >> 1; return a.length ? a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2 : null; }, mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  const susOf = a => a.reduce((s, v, i) => s + (i % 2 ? 5 - v : v - 1), 0) * 2.5;
  function scale(name, n, ends, onpick) { const s = el('div', { className: 'scale' }, ...Array.from({ length: n }, (_, i) => el('label', {}, el('input', { type: 'radio', name, value: i + 1, ariaLabel: `${i + 1} of ${n}` + (i ? i === n - 1 ? ', ' + ends[1] : '' : ', ' + ends[0]), onchange: () => onpick(i + 1) }), el('span', { textContent: i + 1 })))); s.style.setProperty('--n', n); return [s, el('div', { className: 'ends' }, el('span', { textContent: ends[0] }), el('span', { textContent: ends[1] }))]; }

  function home() {
    let kind = 'site'; const pic = el('div', { className: 'pic' }, LikenessFace.create({ corners: 'round', button: 'pill', hue: 'pink', colour: 'lots', align: 'left', gradients: 'yes', headSize: 'huge' }));
    page(el('div', { className: 'narrow' }, pic, el('h1', { textContent: 'Watch one person use it' }), el('p', { className: 'lead', textContent: 'Five tasks and ten quick questions, about 15 minutes. Test with 5 people and the biggest problems usually show up.' }),
      el('fieldset', {}, el('legend', { textContent: 'What are you testing?' }), el('div', { className: 'opts' }, ...Object.entries(TASKS).map(([k, t]) => el('label', {}, el('input', { type: 'radio', name: 'kind', value: k, checked: k === kind, onchange: () => kind = k }), el('span', {}, el('b', { textContent: t.name }), el('span', { textContent: t.hint })))))),
      el('div', { className: 'say' }, el('small', { textContent: 'Read this to them first' }), el('p', { textContent: '"We\'re testing the design, not you. Please think out loud. If you get stuck, that\'s useful for us. You can stop whenever you like. I\'ll write down notes, but not your name."' })),
      el('div', { className: 'bar' }, btn('They agreed, start', () => { run = { id: Math.max(0, ...all.map(r => r.id)) + 1, kind, at: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }), tasks: [], sus: [] }; task(0); }), ...(all.length ? [btn(`See results (${all.length})`, results, true)] : []))));
  }
  function task(i) {
    const [name, text, watch] = TASKS[run.kind].list[i]; let t0 = 0, secs = 0; const clock = el('p', { className: 'clock', textContent: '0:00' }), acts = el('div', { className: 'bar' });
    const end = how => { secs = (Date.now() - t0) / 1000; after(i, how, secs); };
    acts.append(btn('Start the timer', () => { t0 = Date.now(); tick = setInterval(() => clock.textContent = mmss((Date.now() - t0) / 1000), 250); acts.replaceChildren(btn('Did it alone', () => end('alone')), btn('Needed a hint', () => end('hint'), true), btn('Gave up', () => end('failed'), true)); acts.firstChild.focus(); }));
    page(el('div', { className: 'narrow' }, el('p', { className: 'dim', textContent: `Person ${run.id}, task ${i + 1} of 5` }), el('h1', { textContent: name }), el('div', { className: 'say' }, el('small', { textContent: 'Read this aloud, then stay quiet' }), el('p', { textContent: `"${text}"` })), el('h2', { textContent: 'Watch for' }), el('ul', { className: 'watch' }, ...watch.map(w => el('li', { textContent: w }))), clock, acts));
  }
  function after(i, how, secs) {
    let ease = 0; const note = el('textarea', { id: 'note', placeholder: 'What they said, or where they got stuck' }), next = btn(i < 4 ? 'Next task' : 'Final questions', () => { run.tasks.push({ how, secs: Math.round(secs), ease, note: note.value.trim() }); i < 4 ? task(i + 1) : sus(); }); next.disabled = true;
    page(el('div', { className: 'narrow' }, el('h1', { textContent: 'How easy was that?' }), el('p', { className: 'lead', textContent: 'Ask them, and press the number they say.' }), el('fieldset', {}, el('legend', { textContent: 'Ease' }), ...scale('ease', 7, ['Very hard', 'Very easy'], v => { ease = v; next.disabled = false; })), el('fieldset', {}, el('label', { htmlFor: 'note', textContent: 'Your note', style: 'display:block;font-weight:600;margin-bottom:12px' }), note), el('div', { className: 'bar' }, next)));
  }
  function sus() {
    const a = Array(10).fill(0), done = btn('Finish', () => { run.sus = a; all.push(run); store(); run = null; results(); }); done.disabled = true;
    page(el('div', { className: 'narrow' }, el('h1', { textContent: 'Last ten questions' }), el('p', { className: 'lead', textContent: 'Hand them the screen. First answer that comes to mind.' }), ...SUS.map((q, i) => el('fieldset', {}, el('legend', { textContent: q }), ...scale('s' + i, 5, ['Disagree', 'Agree'], v => { a[i] = v; done.disabled = a.includes(0); }))), el('div', { className: 'bar' }, done)));
  }
  function report(kind) {
    const R = all.filter(r => r.kind === kind), T = TASKS[kind].list.map(([name, , , goal], i) => { const t = R.map(r => r.tasks[i]), ok = t.filter(x => x.how === 'alone'); const o = { name, alone: ok.length, of: t.length, time: median(ok.map(x => x.secs)), goal, ease: mean(t.map(x => x.ease)) }; o.problem = o.alone / o.of < .8 || o.ease < 5 || (o.time !== null && o.time > goal); return o; });
    return { R, T, alone: T.reduce((s, t) => s + t.alone, 0) / T.reduce((s, t) => s + t.of, 0), sus: mean(R.map(r => susOf(r.sus))), ease: mean(T.map(t => t.ease)), notes: R.flatMap(r => r.tasks.map((t, i) => ({ who: r.id, task: TASKS[kind].list[i][0], ...t }))).filter(n => n.note) };
  }
  function results(kind) {
    const have = Object.keys(TASKS).filter(k => all.some(r => r.kind === k)); if (!have.length) return page(el('div', { className: 'narrow' }, el('h1', { textContent: 'No results yet' }), el('p', { className: 'lead', textContent: 'Run the test with one person and the numbers will show up here.' }), el('div', { className: 'bar' }, btn('Start a test', home))));
    kind = have.includes(kind) ? kind : have.at(-1); const r = report(kind), bad = r.T.filter(t => t.problem), n = r.R.length, pct = x => Math.round(x * 100) + '%';
    const md = () => [`# Likeness usability test: ${TASKS[kind].name}`, `${n} ${n === 1 ? 'person' : 'people'}. ${pct(r.alone)} of tasks done alone. Ease ${r.ease.toFixed(1)} of 7. SUS ${Math.round(r.sus)} of 100 (68 is average).`, '', '| Task | Done alone | Typical time | Ease |', '|---|---|---|---|', ...r.T.map(t => `| ${t.name} | ${t.alone} of ${t.of} | ${t.time === null ? 'none' : mmss(t.time)} | ${t.ease.toFixed(1)} |`), '', `Fix first: ${bad.map(t => t.name).join(', ') || 'nothing stood out'}`, '', ...r.notes.map(x => `- Person ${x.who}, ${x.task}: ${x.note}`)].join('\n');
    const copy = btn('Copy the report', async () => { await navigator.clipboard.writeText(md()); copy.textContent = 'Copied'; setTimeout(() => copy.textContent = 'Copy the report', 1800); }, true);
    const td = (t, b) => el('td', { textContent: t, className: b ? 'bad' : '' });
    page(el('h1', { textContent: bad.length ? `Fix "${bad.sort((a, b) => a.alone / a.of - b.alone / b.of || a.ease - b.ease)[0].name}" first` : 'Nothing stood out' }), el('p', { className: 'lead', textContent: `${TASKS[kind].name}, tested with ${n} ${n === 1 ? 'person' : 'people'}.` + (n < 5 ? ` Test ${5 - n} more before trusting these numbers.` : '') }),
      el('div', { className: 'nums' }, ...[[pct(r.alone), 'of tasks done alone'], [Math.round(r.sus), 'SUS score, 68 is average'], [r.ease.toFixed(1), 'ease, out of 7'], [bad.length, bad.length === 1 ? 'task needs work' : 'tasks need work']].map(([b, s]) => el('div', {}, el('b', { textContent: b }), el('span', { textContent: s })))),
      el('h2', { textContent: 'Task by task' }), el('div', { className: 'tw', tabIndex: 0, role: 'region', ariaLabel: 'Results by task' }, el('table', {}, el('thead', {}, el('tr', {}, ...['Task', 'Done alone', 'Typical time', 'Ease'].map(h => el('th', { textContent: h, scope: 'col' })))), el('tbody', {}, ...TASKS[kind].list.map(([name]) => { const t = r.T.find(x => x.name === name); return el('tr', {}, el('th', { scope: 'row', textContent: name }), td(`${t.alone} of ${t.of}`, t.alone / t.of < .8), td(t.time === null ? 'none' : `${mmss(t.time)}, goal ${mmss(t.goal)}`, t.time !== null && t.time > t.goal), td(t.ease.toFixed(1), t.ease < 5)); })))),
      el('p', { className: 'dim', style: 'margin-top:12px', textContent: 'Red means fewer than 4 in 5 did it alone, it took longer than the goal, or ease was under 5. The goals are our own guesses.' }),
      ...(r.notes.length ? [el('h2', { textContent: 'What you noticed' }), el('ul', { className: 'notes' }, ...r.notes.map(x => el('li', {}, el('b', { textContent: `Person ${x.who}, ${x.task}: ` }), x.note)))] : []),
      el('div', { className: 'bar' }, btn('Test another person', home), copy, ...have.filter(k => k !== kind).map(k => btn('See ' + TASKS[k].name.toLowerCase(), () => results(k), true))),
      el('h2', { textContent: 'People' }), el('ul', { className: 'notes' }, ...r.R.map(p => el('li', {}, el('button', { type: 'button', textContent: 'Delete', ariaLabel: `Delete person ${p.id}`, onclick: () => { if (confirm(`Delete person ${p.id}? This can't be undone.`)) { all = all.filter(x => x !== p); store(); results(kind); } } }), `Person ${p.id}, ${p.at}, SUS ${Math.round(susOf(p.sus))}`))));
  }
  document.querySelector('#toResults').onclick = () => { if (!run || confirm('Leave this test? This person\'s answers will be lost.')) { run = null; results(); } };
  addEventListener('beforeunload', e => { if (run) e.preventDefault(); });
  home();
}
