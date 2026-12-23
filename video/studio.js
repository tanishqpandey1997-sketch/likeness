/* The 3D studio: solid shapes that can change outline, soft light, depth of field and motion blur. */
import * as THREE from 'three';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
export { THREE };
export const cl = v => Math.max(0, Math.min(1, v)), P = (t, a, b) => cl((t - a) / (b - a)), L = (a, b, k) => a + (b - a) * k;
export const out = k => 1 - (1 - k) ** 4, io = k => k < .5 ? 8 * k ** 4 : 1 - (-2 * k + 2) ** 4 / 2, soft = k => k * k * (3 - 2 * k), back = k => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2;
// a push that overshoots a little, then settles: for solid things landing
export const spring = k => k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.exp(-6.5 * k) * Math.cos(9.5 * k) * (1 - k);
const memo = new Map(); export const col = h => { if (h.isColor) return h; if (!memo.has(h)) memo.set(h, new THREE.Color(h)); return memo.get(h); };
export const mix = (a, b, k) => col(a).clone().lerpColors(col(a), col(b), k);

/* ---------- outlines: always 96 points, so any one can turn into any other ---------- */
const N = 24;
export function rr(x, y, w, h, r, least = 1.2) { r = Math.max(least, Math.min(r, w / 2 - .01, h / 2 - .01)); const o = []; [[x + r, y + r, Math.PI], [x + w - r, y + r, 1.5 * Math.PI], [x + w - r, y + h - r, 0], [x + r, y + h - r, .5 * Math.PI]].forEach(([cx, cy, a]) => { for (let i = 0; i < N; i++) { const t = a + i / (N - 1) * Math.PI / 2; o.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]); } }); o.box = [x, y, w, h, r]; return o; }
const bez = (a, b, c, d, t) => { const u = 1 - t; return [0, 1].map(i => u ** 3 * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t ** 3 * d[i]); };
export function bust() { const o = [], B = 279; for (let i = 0; i < N; i++) o.push(bez([14, 267], [14, 222], [72, 208], [119, 208], i / (N - 1))); for (let i = 0; i < N; i++) o.push(bez([121, 208], [168, 208], [226, 222], [226, 267], i / (N - 1))); for (const [cx, a] of [[214, 0], [26, .5 * Math.PI]]) for (let i = 0; i < N; i++) { const t = a + i / (N - 1) * Math.PI / 2; o.push([cx + Math.cos(t) * 12, B - 12 + Math.sin(t) * 12]); } return o; }
export function fringe(r) {   // the front of the hair: follows the head on top, a side parting below
  const h = rr(60, 50, 120, 156, Math.max(3, r * 1.03)), o = [], left = h.slice(0, N), right = h.slice(N, 2 * N), cut = (p, y) => [p[0], Math.min(p[1], y)];
  for (const p of left) o.push(cut(p, 82)); for (const p of right) o.push(cut(p, 118));
  for (let i = 0; i < N; i++) o.push(i < 4 ? [180 - i * 3.6, 120.500] : bez([168.500, 119], [164, 90], [140, 85], [112, 83.500], (i - 4) / (N - 5))); for (let i = 0; i < N; i++) o.push([L(110, 62, i / (N - 1)), L(83.400, 83, i / (N - 1))]); return o;
}
export const blend = (a, b, k) => { const o = a.map((p, i) => [L(p[0], b[i][0], k), L(p[1], b[i][1], k)]); if (a.box && b.box) o.box = a.box.map((v, i) => L(v, b.box[i], k)); return o; };

/* ---------- a solid made from an outline, with rounded front edges ---------- */
const STEPS = 6, M = 4 * N, RINGS = STEPS + 2;
export class Solid extends THREE.Mesh {
  constructor(color, o = {}) {
    const g = new THREE.BufferGeometry(), n = M * (RINGS + 2); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const idx = []; for (let r = 0; r < RINGS - 1; r++) for (let i = 0; i < M; i++) { const a = r * M + i, b = r * M + (i + 1) % M; idx.push(a, a + M, b, b, a + M, b + M); }
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(idx.length + M * 6 + 12), 1)); g.index.array.set(idx); super(g, new THREE.MeshPhysicalMaterial({ color, roughness: .5, clearcoat: .35, clearcoatRoughness: .35, envMapIntensity: 1, ...o }));
    this.side = idx.length; this.castShadow = this.receiveShadow = true; this.frustumCulled = false; this.key = ''; this.flip = false;
  }
  // pts in design space (y down). The mesh sits at the outline's centre, so it can tumble about itself.
  shape(pts, z0, depth, bevel, centre) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const cx = centre ? centre[0] : (x0 + x1) / 2, cy = centre ? centre[1] : (y0 + y1) / 2;
    this.position.set(cx, -cy, z0 + depth / 2); const key = pts.map(p => (p[0] - cx).toFixed(2) + ',' + (p[1] - cy).toFixed(2)).join() + depth.toFixed(2) + bevel.toFixed(2); if (key === this.key) return this; this.key = key;
    const v = pts.map(([x, y]) => [x - cx, cy - y]), pos = this.geometry.attributes.position, nor = this.geometry.attributes.normal, nn = []; bevel = Math.min(bevel, depth * .95, (x1 - x0) / 2.1, (y1 - y0) / 2.1);
    let area = 0; for (let i = 0; i < M; i++) { const a = v[i], b = v[(i + 1) % M]; area += a[0] * b[1] - b[0] * a[1]; } const sg = area > 0 ? 1 : -1;
    for (let i = 0; i < M; i++) { let a, b, j = i; do { j = (j + M - 1) % M; a = [v[i][0] - v[j][0], v[i][1] - v[j][1]]; } while (Math.hypot(...a) < 1e-4 && j !== i); j = i; do { j = (j + 1) % M; b = [v[j][0] - v[i][0], v[j][1] - v[i][1]]; } while (Math.hypot(...b) < 1e-4 && j !== i); const la = Math.hypot(...a) || 1, lb = Math.hypot(...b) || 1, x = sg * (a[1] / la + b[1] / lb), y = -sg * (a[0] / la + b[0] / lb), l = Math.hypot(x, y) || 1; nn.push([x / l, y / l]); }
    const put = (k, x, y, z, a, b, c) => { pos.setXYZ(k, x, y, z); nor.setXYZ(k, a, b, c); }, H = depth / 2; let last;
    for (let r = 0; r < RINGS; r++) { const f = r < 1 ? 0 : (r - 1) / STEPS * Math.PI / 2, ins = bevel * (1 - Math.cos(f)), z = r < 1 ? -H : H - bevel + bevel * Math.sin(f); if (r === RINGS - 1) last = []; const bx = pts.box, inn = bx && ins > 0 ? rr(bx[0] + ins, bx[1] + ins, bx[2] - 2 * ins, bx[3] - 2 * ins, bx[4] - ins, .02) : null; for (let i = 0; i < M; i++) { const x = inn ? inn[i][0] - cx : v[i][0] - nn[i][0] * ins, y = inn ? cy - inn[i][1] : v[i][1] - nn[i][1] * ins; put(r * M + i, x, y, z, nn[i][0] * Math.cos(f), nn[i][1] * Math.cos(f), Math.sin(f)); if (last) last.push(new THREE.Vector2(x, y)); } }
    for (let i = 0; i < M; i++) { put(RINGS * M + i, last[i].x, last[i].y, H, 0, 0, 1); put((RINGS + 1) * M + i, v[i][0], v[i][1], -H, 0, 0, -1); }
    const ix = this.geometry.index.array; let q = this.side; if ((sg > 0) !== this.flip) { this.flip = sg > 0; for (let i = 0; i < this.side; i += 3) { const s = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = s; } }
    last = v.map(p => new THREE.Vector2(...p)); for (const t of THREE.ShapeUtils.triangulateShape(last, [])) { const [a, b, c] = t, cr = (last[b].x - last[a].x) * (last[c].y - last[a].y) - (last[b].y - last[a].y) * (last[c].x - last[a].x), o = cr > 0 ? [a, b, c] : [a, c, b]; if (q + 6 > ix.length) break; ix[q++] = RINGS * M + o[0]; ix[q++] = RINGS * M + o[1]; ix[q++] = RINGS * M + o[2]; ix[q++] = (RINGS + 1) * M + o[0]; ix[q++] = (RINGS + 1) * M + o[2]; ix[q++] = (RINGS + 1) * M + o[1]; }
    this.geometry.setDrawRange(0, q); this.geometry.index.needsUpdate = pos.needsUpdate = nor.needsUpdate = true; return this;
  }
  paint(c) { this.material.color.copy(col(c)); return this; }
}
/* ---------- a flat picture (for words) ---------- */
export function picture(w, h, draw, scale = 3) { const c = document.createElement('canvas'); c.width = w * scale; c.height = h * scale; const x = c.getContext('2d'); x.scale(scale, scale); draw(x); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.renderOrder = 5; return m; }

/* ---------- camera, light and the final picture ---------- */
export class Studio {
  constructor(W, H, Z) {
    this.W = W; this.H = H; const R = this.r = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }); R.setPixelRatio(1); R.setSize(W * Z, H * Z, false); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.NoToneMapping;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(24, W / H, 200, 8000); this.D = H / 2 / Math.tan(12 * Math.PI / 180);   // 1 unit is 1 pixel at z = 0
    const pm = new THREE.PMREMGenerator(R); this.scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; this.scene.environmentIntensity = .4;
    const s = this.sun = new THREE.DirectionalLight('#fff6ec', 1.55); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); Object.assign(s.shadow.camera, { left: -1300, right: 1300, top: 900, bottom: -900, near: 100, far: 4000 }); s.shadow.bias = -.0006; s.shadow.normalBias = 1.5; s.shadow.radius = 9; this.scene.add(s, s.target);
    const f = new THREE.DirectionalLight('#dfe9ff', .35); f.position.set(-900, -200, 900); this.scene.add(f);
    const w = this.wall = new THREE.Mesh(new THREE.PlaneGeometry(9000, 6000), new THREE.ShadowMaterial({ color: '#1c3f78', opacity: .2 })); w.position.z = -230; w.receiveShadow = true; this.scene.add(w);
    this.bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: 'varying vec2 v;uniform vec3 a,b;void main(){float g=1.-length((v-vec2(.5,.56))*vec2(1.1,1.));gl_FragColor=vec4(mix(b,a,smoothstep(0.,1.,v.y))+max(0.,g)*.05,1.);}' })); this.bg.frustumCulled = false; this.bg.renderOrder = -10; this.scene.add(this.bg);
    const rt = (o = {}) => new THREE.WebGLRenderTarget(W * Z, H * Z, { type: THREE.HalfFloatType, ...o }); this.one = rt({ samples: 4 }); this.sum = rt({ type: THREE.FloatType, depthBuffer: false });
    const quad = (fs, o) => new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null }, k: { value: 1 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;uniform sampler2D t;uniform float k;' + fs, ...o }));
    this.add = quad('void main(){gl_FragColor=vec4(min(texture2D(t,v).rgb,vec3(1.6))*k,1.);}', { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
    this.fin = quad('float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){vec3 c=texture2D(t,v).rgb;c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(vec3(.0031308),c));gl_FragColor=vec4(c+(h(gl_FragCoord.xy)-.5)/255.,1.);}'); this.flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.add.frustumCulled = this.fin.frustumCulled = false;
  }
  /* Average several takes per frame, each with the light, the lens and the clock moved a hair. */
  shoot(t, pose, { n = 8, shutter = .5 / 60 } = {}) {
    const R = this.r; R.setRenderTarget(this.sum); R.setClearColor(0, 1); R.clear();
    for (let i = 0; i < n; i++) {
      const u = (i + .5) / n, a = i * 2.39996, q = Math.sqrt(u), v = pose(Math.max(0, t + (u - .5) * shutter)) || {};
      this.sun.position.set(-620 + Math.cos(a) * q * 190, 980 + Math.sin(a) * q * 190, 1500); const [cx, cy] = v.cam || [0, 0], ap = (v.lens ?? 9), fz = v.focus ?? 40;
      this.cam.position.set(cx + Math.cos(a * 1.7) * q * ap, cy + Math.sin(a * 1.7) * q * ap, this.D); this.cam.lookAt(cx * fz / this.D, cy * fz / this.D, fz); this.cam.setViewOffset(this.W, this.H, (i * .618) % 1 - .5, (i * .382) % 1 - .5, this.W, this.H);
      R.setRenderTarget(this.one); R.render(this.scene, this.cam); this.add.material.uniforms.t.value = this.one.texture; this.add.material.uniforms.k.value = 1 / n; R.autoClear = false; R.setRenderTarget(this.sum); R.render(this.add, this.flat); R.autoClear = true;
    }
    this.fin.material.uniforms.t.value = this.sum.texture; R.setRenderTarget(null); R.render(this.fin, this.flat); return R.domElement;
  }
}
