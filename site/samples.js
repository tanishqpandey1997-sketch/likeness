/* Nine small designs to pick from when you have no websites in mind yet. */
(() => {
  const SANS = 'ui-sans-serif,system-ui,sans-serif', SERIF = 'Charter,Georgia,serif', MONO = 'ui-monospace,Menlo,monospace';
  const C = globalThis.Likeness.colour;
  const six = c => c.length === 4 ? '#' + [...c.slice(1)].map(x => x + x).join('') : c;
  // look: what is drawn. m: the same readings the extension takes from a real page.
  const D = [
    { t: 'Slow\nobjects', b: '#fff', i: '#1b1b1b', a: '#1b1b1b', ai: '#fff', c: '#e9e9e7', f: SERIF, w: 400, z: 17, rb: 0, rc: 0, m: { ground: .97, colour: 0, headSize: 64, headWeight: 400, headType: 'serif', align: 0, corners: 0, button: 0, buttonPx: 0, shadows: 0, hues: [] } },
    { t: 'Ship\nfaster', b: '#0f1115', i: '#fff', a: '#4c8dff', ai: '#0f1115', c: '#20242c', f: SANS, w: 540, z: 25, rb: 99, rc: 5, m: { ground: .2, colour: .03, headSize: 96, headWeight: 540, headType: 'sans', align: 0, corners: 10, button: 1, buttonPx: 24, shadows: 0, hues: ['blue'] } },
    { t: 'Hello\nsunshine', b: '#ffc2dc', i: '#8b1048', a: '#ff4f9a', ai: '#3d0720', c: '#fff', f: SANS, w: 800, z: 17, rb: 99, rc: 14, sh: 1, al: 1, m: { ground: .87, colour: .6, headSize: 64, headWeight: 800, headType: 'sans', align: 1, corners: 28, button: 1, buttonPx: 24, shadows: 1, hues: ['pink'] } },
    { t: '> run\n  build', b: '#101410', i: '#7dff9b', a: '#7dff9b', ai: '#101410', c: '#1e261f', f: MONO, w: 540, z: 11, rb: 0, rc: 0, m: { ground: .19, colour: .05, headSize: 36, headWeight: 540, headType: 'mono', align: 0, corners: 0, button: 0, buttonPx: 0, shadows: 0, hues: ['green'] } },
    { t: 'Open\nspace', b: '#f4f4f2', i: '#111', a: '#111', ai: '#fff', c: '#d9d9d6', f: SANS, w: 300, z: 26, rb: 0, rc: 0, m: { ground: .96, colour: 0, headSize: 104, headWeight: 300, headType: 'sans', align: 0, corners: 0, button: 0, buttonPx: 0, shadows: 0, hues: [] } },
    { t: 'Grow your\nbusiness', b: '#fff', i: '#1e1b3a', a: '#7c4dff', ai: '#fff', c: '#fff', f: SANS, w: 800, z: 15, rb: 4, rc: 5, sh: 1, al: 1, m: { ground: .98, colour: .03, headSize: 60, headWeight: 800, headType: 'sans', align: 1, corners: 12, button: .5, buttonPx: 12, shadows: 1, hues: ['purple'] } },
    { t: 'The heat\nissue', b: '#ff7a2f', i: '#24110a', a: '#24110a', ai: '#fff', c: '#ffa26e', f: SERIF, w: 700, z: 20, rb: 0, rc: 0, m: { ground: .8, colour: .8, headSize: 100, headWeight: 700, headType: 'serif', align: 0, corners: 0, button: 0, buttonPx: 0, shadows: 0, hues: ['orange'] } },
    { t: 'Breathe\nout', b: '#e9f1fb', i: '#17345c', a: '#2a62b8', ai: '#fff', c: '#fff', f: SANS, w: 400, z: 18, rb: 99, rc: 14, al: 1, m: { ground: .95, colour: .05, headSize: 64, headWeight: 400, headType: 'sans', align: 1, corners: 28, button: 1, buttonPx: 24, shadows: 0, hues: ['blue'] } },
    { t: 'Numbers,\nplainly', b: '#fff', i: '#222', a: '#1f7a3b', ai: '#fff', c: '#eef3ee', f: SANS, w: 700, z: 12, rb: 2, rc: 3, m: { ground: .97, colour: .03, headSize: 38, headWeight: 700, headType: 'sans', align: 0, corners: 6, button: .3, buttonPx: 8, shadows: 0, hues: ['green'] } }
  ].map(d => ({ ...d, m: { gradients: 0, space: null, caps: null, pal: { bg: six(d.b), ink: six(d.i), accent: [six(d.a), six(d.b)].find(c => C.hueOf(C.rgba(c))) || null }, ...d.m } }));
  D.forEach((d, i) => { d.name = d.t.replace(/^> /, '').replace(/\s+/g, ' '); d.url = 'sample:' + i; });
  function draw(d) {
    const pic = document.createElement('div'), h = document.createElement('b'), u = document.createElement('u'), s = document.createElement('s');
    pic.className = 'mini-site'; h.dataset.t = d.t; u.dataset.t = 'Start'; // drawn by CSS: it's a picture of text, not text
    pic.append(h, u, s); pic.setAttribute('role', 'img'); pic.setAttribute('aria-label', 'Sample design: ' + d.name);
    const v = { b: d.b, i: d.i, a: d.a, ai: d.ai, c: d.c, f: d.f, w: d.w, z: d.z + 'cqw', rb: d.rb + 'cqw', rc: d.rc + 'cqw', sh: d.sh ? '0 2cqw 6cqw rgba(30,20,60,.2)' : 'none', al: d.al ? 'center' : 'left', it: d.al ? 'center' : 'flex-start' };
    for (const k in v) pic.style.setProperty('--' + k, v[k]); return pic;
  }
  globalThis.LikenessSamples = { list: D, draw };
})();
