// A small MCP server over stdin and stdout, so Claude, Codex and other AI tools can call Likeness themselves.
import { createInterface } from 'node:readline';
import { check, design, fix, load, summary, teach } from './core.mjs';

const page = { type: 'string', description: 'A web address, a localhost address or a path to an HTML file.' };
const TOOLS = [
  { name: 'get_taste', description: "Read the person's design taste as a DESIGN.md: exact colours, type and shapes, plus the habits measured from sites they love. Call this before designing or restyling a page for them.", inputSchema: { type: 'object', properties: {} }, annotations: { readOnlyHint: true } },
  { name: 'check_page', description: "Open a page and compare it with the person's design taste. Returns what matches, what doesn't, the fix for each, and which elements to change. Call it after building or changing a page. It finds habits; it can't say whether a design is good or whether they will like it.", inputSchema: { type: 'object', properties: { page }, required: ['page'] }, annotations: { readOnlyHint: true, openWorldHint: true } },
  { name: 'fix_page', description: "Write CSS that makes a page match the person's taste. Each fix is applied in a hidden browser and measured again, and dropped if it hurts contrast, overflows or breaks another habit. Returns the CSS, the match before and after, and what still needs a decision. It doesn't change any files: move the CSS into the source yourself.", inputSchema: { type: 'object', properties: { page }, required: ['page'] }, annotations: { readOnlyHint: true, openWorldHint: true } },
  { name: 'teach_taste', description: 'Save a page as one the person loves or turns down. Only call this when they told you so about that exact page. Never guess for them.', inputSchema: { type: 'object', properties: { page, verdict: { type: 'string', enum: ['love', 'not_me'] } }, required: ['page', 'verdict'] }, annotations: { openWorldHint: true } }
];
const call = {
  get_taste: async () => { const s = summary(); return s.ready ? design(load()) : `Not ready. ${s.loved} of 3 loved sites saved. Ask the person for sites they love, then save each with teach_taste.`; },
  check_page: a => check(String(a.page)),
  fix_page: a => fix(String(a.page)),
  teach_taste: a => { if (!['love', 'not_me'].includes(a.verdict)) throw new Error('verdict must be love or not_me.'); return teach(String(a.page), a.verdict === 'love' ? 'love' : 'hate'); }
};
export function serve(version, input = process.stdin, output = process.stdout) {
  const send = m => output.write(JSON.stringify({ jsonrpc: '2.0', ...m }) + '\n'); let queue = Promise.resolve();
  const handle = async ({ id, method, params = {} }) => {
    if (id === undefined) return;
    if (method === 'initialize') return send({ id, result: { protocolVersion: params.protocolVersion || '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'likeness', version } } });
    if (method === 'ping') return send({ id, result: {} });
    if (method === 'tools/list') return send({ id, result: { tools: TOOLS } });
    if (method !== 'tools/call') return send({ id, error: { code: -32601, message: 'Unknown method: ' + method } });
    if (!Object.hasOwn(call, params.name)) return send({ id, error: { code: -32602, message: 'Unknown tool: ' + params.name } });
    // one at a time: each call may open Chrome or save the taste file
    await (queue = queue.then(async () => { try { const r = await call[params.name](params.arguments || {}); send({ id, result: { content: [{ type: 'text', text: typeof r === 'string' ? r : JSON.stringify(r, null, 1) }] } }); } catch (e) { send({ id, result: { isError: true, content: [{ type: 'text', text: e.message }] } }); } }));
  };
  createInterface({ input }).on('line', l => { if (!l.trim()) return; let m; try { m = JSON.parse(l); } catch { return send({ id: null, error: { code: -32700, message: 'Not valid JSON.' } }); } handle(m); });
}
