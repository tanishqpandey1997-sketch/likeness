#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const HELP = `Likeness ${version}: does this page look like you?

  likeness love <page>      Learn from a page you love. Do this 3 times.
  likeness no <page>        Learn from a page that isn't you. 2 is a good start.
  likeness check <page>     Compare a page with your taste.
      --shot marks.png      Also save a picture with the problems marked.
      --prompt              Print only the fixes, ready to paste into an AI.
      --strict              Exit with code 1 if anything doesn't match.
  likeness fix <page>       Write the CSS that makes a page look like you, and prove it.
      --css                 Print only the CSS: likeness fix <page> --css > fix.css
      --shot after.png      Also save a picture of the fixed page.
  likeness design           Print your taste as a DESIGN.md: likeness design > DESIGN.md
  likeness taste            Show what I know about you.
  likeness brief            Print your taste as instructions for any AI.
  likeness forget <page>    Remove a page from your taste.
  likeness import <file>    Use the taste you saved from the extension.
  likeness export <file>    Save your taste to a file.
  likeness mcp              Run as a tool for Claude, Codex and other AI apps.

A page can be a website, localhost:3000 or an HTML file.
  --json                    Print data instead of words.
  --taste <file>            Use another taste file (default ~/.likeness/taste.json).`;
const tty = process.stdout.isTTY && !process.env.NO_COLOR, b = s => tty ? `\x1b[1m${s}\x1b[0m` : s, dim = s => tty ? `\x1b[2m${s}\x1b[0m` : s, blue = s => tty ? `\x1b[34m${s}\x1b[0m` : s;

try {
  const { values: o, positionals: [cmd, arg, extra] } = parseArgs({ allowPositionals: true, options: { json: { type: 'boolean' }, prompt: { type: 'boolean' }, css: { type: 'boolean' }, strict: { type: 'boolean' }, shot: { type: 'string' }, taste: { type: 'string' }, help: { type: 'boolean', short: 'h' }, version: { type: 'boolean', short: 'v' } } });
  if (o.version) { console.log(version); process.exit(); }
  if (!cmd || o.help || cmd === 'help') { console.log(HELP); process.exit(); }
  if (o.taste) process.env.LIKENESS_TASTE = o.taste;
  const C = await import('./core.mjs'), want = what => { if (!arg) throw new Error(`Tell me which ${what}: likeness ${cmd} <${what}>`); if (extra) throw new Error('One at a time, please.'); return arg; }, print = (data, words) => console.log(o.json ? JSON.stringify(data, null, 2) : words());
  const progress = s => s.stillNeeded ? `${s.stillNeeded} more you love and I'll know your taste.` : !s.ready ? 'The sites you love are quite different. A few more will help.' : `I know ${s.habits.length} of your habits. Try: likeness check <page>`;
  if (cmd === 'love' || cmd === 'no') { const s = await C.teach(want('page'), cmd === 'love' ? 'love' : 'hate'); print(s, () => `${b(cmd === 'love' ? 'Saved as loved' : 'Saved as not you')}  ${s.url}\n${progress(s)}`); }
  else if (cmd === 'forget') { const s = C.forget(want('page')); print(s, () => `Removed ${s.url}\n${progress(s)}`); }
  else if (cmd === 'taste') { const s = C.summary(); print(s, () => s.habits.length ? [b('Your taste'), ...s.habits.map(h => `  ${h.habit.padEnd(34)} ${dim(h.off ? 'switched off' : h.seen)}`), '', dim(`${s.loved} loved, ${s.turnedDown} turned down`)].join('\n') : progress(s)); }
  else if (cmd === 'brief') process.stdout.write(C.brief());
  else if (cmd === 'design') process.stdout.write(C.design());
  else if (cmd === 'fix') {
    const r = await C.fix(want('page'), { shot: o.shot });
    if (o.css && !o.json) { process.stdout.write(r.css); if (!r.css) { console.error("There's nothing I can fix safely."); process.exitCode = 1; } }
    else print(r, () => [b(r.verdict), dim(`${r.before} of ${r.wasTotal} habits matched before, ${r.after} of ${r.total} after`), ...(r.kept.length ? ['', b('Fixed and measured again'), ...r.kept.map(k => `  ${k.fix}${k.rest ? dim(` ${k.of - k.rest} of ${k.of} spots done.`) : ''}`)] : []), ...(r.left.length ? ['', b('Left for you'), ...r.left.flatMap(k => [`  ${k.fix}`, dim(`    ${k.why}`)])] : []), ...(r.wideOnly ? ['', 'On phones it would not fit, so the CSS only applies from 768px up.'] : []), ...(r.css ? ['', dim(`Get the CSS: likeness fix ${arg} --css > fix.css`)] : []), ...(o.shot && r.css ? [`Picture saved to ${o.shot}`] : [])].join('\n'));
  }
  else if (cmd === 'check') {
    const r = await C.check(want('page'), { shot: o.shot });
    if (o.prompt && !o.json) process.stdout.write(r.fixes.length ? C.fixPrompt(r) : 'Nothing to fix.\n');
    else print(r, () => [b(r.verdict), dim(`${r.matched} of ${r.total} habits match`), ...r.fixes.flatMap(f => ['', `${blue(f.no)}  ${b(f.found)}`, `   ${f.fix}`, dim(`   ${f.why}`), ...(f.places || []).slice(0, 3).map(p => dim(`   at ${p.selector}${p.text ? `  "${p.text}"` : ''}`)), ...(f.count > 3 ? [dim(`   and ${f.count - 3} more`)] : [])]), ...(r.matches.length ? ['', `Already you: ${r.matches.join(', ')}`] : []), ...(o.shot ? ['', `Picture saved to ${o.shot}`] : [])].join('\n'));
    if (o.strict && r.fixes.length) process.exitCode = 1;
  }
  else if (cmd === 'import') { const d = C.parse(readFileSync(want('file'), 'utf8')), old = C.load(); d.sites = [...d.sites, ...old.sites.filter(s => !d.sites.some(x => x.url === s.url))]; C.save(d); const s = C.summary(d); print(s, () => `Your taste now has ${d.sites.length} pages.\n${progress(s)}`); }
  else if (cmd === 'export') { writeFileSync(want('file'), JSON.stringify(C.load(), null, 1)); print({ file: arg }, () => `Saved to ${arg}`); }
  else if (cmd === 'mcp') (await import('./mcp.mjs')).serve(version);
  else throw new Error(`I don't know "${cmd}". Run likeness help.`);
} catch (e) { console.error(e.message); process.exitCode = 2; }
