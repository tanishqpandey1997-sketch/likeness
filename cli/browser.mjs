// Opens a page in a hidden Chrome and runs the extension's own engine in it. No packages needed: Node 22 can talk to Chrome directly.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { setTimeout as wait } from 'node:timers/promises';

const PLACES = {
  darwin: ['Google Chrome', 'Chromium', 'Microsoft Edge', 'Brave Browser'].flatMap(n => [`/Applications/${n}.app/Contents/MacOS/${n}`, join(homedir(), `Applications/${n}.app/Contents/MacOS/${n}`)]),
  win32: [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean).flatMap(d => [join(d, 'Google/Chrome/Application/chrome.exe'), join(d, 'Microsoft/Edge/Application/msedge.exe')]),
  linux: ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge'].map(n => '/usr/bin/' + n).concat('/snap/bin/chromium')
};
export function findChrome() {
  const p = process.env.CHROME || (PLACES[process.platform] || []).find(existsSync);
  if (!p || !existsSync(p)) throw new Error('I need Chrome, Edge, Brave or Chromium. If it is somewhere unusual, set CHROME=/path/to/it.');
  return p;
}
export function toUrl(s) {
  if (/^(https?|file):\/\//i.test(s)) return new URL(s).href;
  if (existsSync(s)) return pathToFileURL(resolve(s)).href;
  if (/^[a-z][a-z0-9+.-]*:(?!\d)/i.test(s)) throw new Error(`I can only open websites and files, not "${s}".`);
  if (/^(localhost|127\.0\.0\.1|\[::1\])(:|\/|$)/.test(s)) return new URL('http://' + s).href;
  if (/^[^\s/]+\.[a-z]{2,}(:\d+)?(\/|$)/i.test(s) && !/\.html?$/i.test(s)) return new URL('https://' + s).href;
  throw new Error(`I couldn't find "${s}". Give me a web address or a file.`);
}

export async function openPage(address, { width = 1440, height = 900 } = {}) {
  const url = toUrl(address), dir = mkdtempSync(join(tmpdir(), 'likeness-')), chrome = spawn(findChrome(), ['--headless=new', '--hide-scrollbars', '--mute-audio', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--remote-debugging-port=0', '--user-data-dir=' + dir, `--window-size=${width},${height}`, 'about:blank'], { stdio: 'ignore' });
  let ws, failed; chrome.on('error', e => failed = e);
  const close = async () => {
    try { ws?.close(); } catch {}
    const gone = new Promise(r => chrome.exitCode !== null || failed ? r() : chrome.once('exit', r)); chrome.kill(); await Promise.race([gone, wait(3000)]);
    try { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch {}
  };
  try {
    let port; for (let i = 0; i < 150 && !port; i++) { if (failed) throw failed; await wait(100); try { port = readFileSync(join(dir, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch {} }
    if (!port) throw new Error("Chrome didn't start.");
    let tab; for (let i = 0; i < 50 && !tab; i++) { tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page'); if (!tab) await wait(100); }
    ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(new Error("I couldn't talk to Chrome.")); });
    let id = 0, loaded = false, status = 0; const waiting = new Map();
    ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { const w = waiting.get(m.id); waiting.delete(m.id); m.error ? w.no(new Error(m.error.message)) : w.ok(m.result); } else if (m.method === 'Page.loadEventFired') loaded = true; else if (m.method === 'Network.responseReceived' && m.params.type === 'Document' && !status) status = m.params.response.status; };
    ws.onclose = () => { for (const w of waiting.values()) w.no(new Error('Chrome closed too early.')); waiting.clear(); };
    const send = (method, params = {}) => new Promise((ok, no) => { waiting.set(++id, { ok, no }); ws.send(JSON.stringify({ id, method, params })); });
    const run = async expression => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
    await send('Page.enable'); await send('Network.enable'); await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    loaded = false; const nav = await send('Page.navigate', { url }); if (nav.errorText) throw new Error(`I couldn't open ${url} (${nav.errorText}).`);
    for (let i = 0; i < 200 && !loaded; i++) await wait(100);
    if (status >= 400) throw new Error(`${url} answered with an error (${status}).`);
    await run('Promise.race([document.fonts.ready.then(() => 1), new Promise(r => setTimeout(r, 4000))])'); await wait(1200); // let entrance animations finish
    return { url, run, close, size: async (width, height) => { await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false }); await wait(300); }, shot: async () => Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64') };
  } catch (e) { await close(); throw e; }
}
