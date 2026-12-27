// WebGL2 renderer. One strip per wave, drawn from a static grid; the vertex shader evaluates the wave.
import { WaveField, G } from './field.js';
import { COLS, WIDTH, ROWS, LM } from './layout.js';
import * as S from './shaders.js'; import { FLAT } from './slab.js';
import { mul, invert, perspective, lookAt } from './math.js'; import { phases, pulse, ripples, RIPPLES, TILE } from './rough.js'; import { SeaFloor } from './floor.js'; import { floorTextures, bindFloor, levelFloor } from './floor.glsl.js'; import * as D from './ground.js'; import * as U from './under.js'; import { Draw } from './draw.js'; import { CoastView } from './coast.glsl.js'; import { lineupUniforms, lineupWave } from './lineup.js'; import { spanOf } from './edge.js';
import { slides, seat, seatLevels, seek, spillUniforms } from './relief.js'; import { OpenSea } from './sea.js'; import { OPEN } from './places.js'; import { OpenView, HIGH, farOf } from './open.js'; import { SeaSkin, gustOf } from './skin.js'; import { shoreCaps } from './caps.js'; // open water, gusts and whitecaps: docs/SEA.md
import { drawMist, MIST_VS, MIST_FS } from './spit.glsl.js'; import { drawVeil, VEIL_VS, VEIL_FS } from './veil.glsl.js'; import { drawPlume } from './plume.js';
const WAVES = 20, GROUPS = 25, BAND = 6, BASE = 22, REAR = 21, FRONT = 13;
export const QUALITY = {
  high: { rows: 426, near: 1, spray: 15000, dpr: 2, pixels: 3.6e6 }, medium: { rows: 301, near: 2, spray: 8000, dpr: 1.5, pixels: 1.6e6 }, low: { rows: 201, near: 2, spray: 3500, dpr: 1, pixels: 1e6 },
};
export class WaveEngine {
  constructor(canvas, atlas, opts = {}) {
    const gl = this.gl = canvas.getContext('webgl2', { antialias: opts.antialias ?? true, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!opts.capture });
    if (!gl) throw new Error('WebGL2 is not available in this browser.');
    this.canvas = canvas; this.samples = gl.getParameter(gl.SAMPLES); this.atlas = atlas; this.field = this.waves = new WaveField(atlas, OPEN[opts.break] ? 'pipeline' : opts.break || 'pipeline', OPEN[opts.break] ? {} : opts.settings);
    this.hdr = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')); this.timer = gl.getExtension('EXT_disjoint_timer_query_webgl2'); this.queries = []; this.gpuMs = null;
    this.paint = 0; this.extras = []; this.exposure = 0.92; this.fog = 0; this.stats = {}; this.focusZ = 0; this.sprayOn = true; this.wakeOn = false;
    this.programs = {
      water: this.program(S.WATER_VS, S.WATER_FS, ['aG']), sky: this.program(S.SKY_VS, S.SKY_FS, ['aP']), env: this.program(S.SKY_VS, S.ENV_FS, ['aP']),
      detail: this.program(S.SKY_VS, S.DETAIL_FS, ['aP']), foam: this.program(S.SKY_VS, S.FOAM_FS, ['aP']), billow: this.program(S.SKY_VS, S.BILLOW_FS, ['aP']), ripple: this.program(S.SKY_VS, S.RIPPLE_FS, ['aP']), spray: this.program(S.SPRAY_VS, S.SPRAY_FS, ['aQ']), mist: this.program(MIST_VS, MIST_FS, ['aQ']), veil: this.program(VEIL_VS, VEIL_FS, ['aQ']), wake: this.program(S.SKY_VS, S.WAKE_FS, ['aP']),
    };
    this.tri = this.vao([[0, new Float32Array([-1, -1, 3, -1, -1, 3]), 2]]);
    this.quad = this.vao([[0, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), 2]]);
    this.tex = { a0: this.atlasTex() };
    this.tex.detail = this.bakeTex(512, 512, this.programs.detail); this.tex.foam = this.bakeTex(1024, 1024, this.programs.foam); this.tex.billow = this.bakeTex(512, 512, this.programs.billow);
    { const P = this.programs.ripple; gl.useProgram(P.p); gl.uniform4fv(P.u.uM, RIPPLES.flat()); gl.uniform1f(P.u.uTop, ripples().top); this.tex.ripple = this.bakeTex(512, 512, P); }
    { const t = this.tex.relief = gl.createTexture(), L = seatLevels(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, L.length, gl.RGBA16F, L[0][0], L[0][0]); L.forEach(([n, d], i) => gl.texSubImage2D(gl.TEXTURE_2D, i, 0, 0, n, n, gl.RGBA, gl.FLOAT, d)); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); const a = gl.getExtension('EXT_texture_filter_anisotropic'); if (a) gl.texParameterf(gl.TEXTURE_2D, a.TEXTURE_MAX_ANISOTROPY_EXT, 4); } // src/relief.js
    this.wake = [0, 1].map(() => this.target(256, 256, true)); this.wakeHit = [0, 0, 1, 0]; this.wakeOrigin = [0, 0]; this.wakeSize = 60;
    this.setQuality(opts.quality || 'high'); this.setBreak(OPEN[opts.break] ? opts.break : this.field.key, opts.settings); if (opts.floor) this.setFloor(opts.floor);
  }
  // ---- debug hook (src/draw.js, docs/DEBUG.md) ----
  // engine.debug.arrows(), lines() and points() draw forces and velocities in the scene. Made on first use. Everything in extras gets frame(engine, t, cam, vp) after the scene is drawn; quiet turns all of it off (the benchmark).
  get debug() { if (!this.marks) this.extras.push(this.marks = new Draw(this)); return this.marks; }
  // The seafloor, from loadFloor(). It may come after the first frames; until then floor is null and the bottom is drawn level.
  setFloor(data) { this.floorData = data; this.useFloor(); }
  useFloor() { if (this.field.open) { this.floor = null; this.ground ||= { c: 1, s: 0, ax: 0 }; return; } const F = this.field, D = this.floorData; this.floor = F.floor = D ? new SeaFloor(D, F.key) : null; this.ground = this.floor || levelFloor(F.key, F.def.bed); this.gl.activeTexture(this.gl.TEXTURE0 + 7); this.floorTex = floorTextures(this.gl, this.ground, this.floorTex); this.makeLand(); }
  // The hills behind the break, from loadCoast(key); one call per break. Until they come the land ends at the seafloor map's edge.
  addCoast(data) { (this.coast ||= new CoastView(this)).add(data); if (data.key === this.field.key) this.makeCoast(); }
  makeCoast() { if (this.coast) { this.field.coast = this.coast.set(this.floor, this.land?.edge, this.q.name); this.envDirty = true; } }
  makeLand() {
    const gl = this.gl, F = this.floor; for (const m of [this.land, this.props]) if (m) { gl.deleteVertexArray(m.vao); m.bufs.forEach(o => gl.deleteBuffer(o)); } this.land = this.props = null; if (!F) return this.makeCoast();
    this.programs.land ||= this.program(D.LAND_VS, D.LAND_FS, ['aP', 'aS']); this.programs.prop ||= this.program(D.PROP_VS, D.PROP_FS, ['aP', 'aN', 'aC']);
    const m = D.landMesh(F); this.land = { ...m, vao: this.vao([[0, m.v, 3], [1, m.s, 4]], m.index), bufs: this.made }; const p = D.propMesh(F); if (p) { const k = [0, 1, 2].map(c => Float32Array.from({ length: p.length / 3 }, (_, i) => p[(i / 3 | 0) * 9 + c * 3 + i % 3])); this.props = { n: p.length / 9, vao: this.vao(k.map((d, i) => [i, d, 3])), bufs: this.made }; } this.makeCoast();
  }
  // Dry and barely covered ground, before the water so that what it hides is not shaded. Returns the triangles drawn; none are while no part of it is in view.
  drawLand(t, cam, vp) {
    if (!this.land) return 0; const gl = this.gl, G = D.GROUNDS[this.floor.key], runs = []; for (const b of this.land.blocks) if (D.boxSeen(vp, b)) { const r = runs.at(-1); if (r && r.start + r.n === b.start) r.n += b.n; else runs.push({ start: b.start, n: b.n }); } if (!runs.length) return 0;
    const use = P => { const u = P.u; gl.useProgram(P.p); this.bind(P, [['uEnv', this.env.t], ['uFoam', this.tex.foam]]); this.sky(u, t); gl.uniform1f(u.uExp, this.exposure); gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3fv(u.uEye, cam.eye); gl.uniform4f(u.uGr, this.field.L, this.L.p[0], G.wet, t); return u; };
    const u = use(this.programs.land); bindFloor(gl, u, this.ground, this.floorTex, 8); gl.uniform1f(u.uDrop, this.ground.tide - this.land.tide); gl.uniform2fv(u.uGreen, G.green); if (this.coast) this.coast.paint(u, 11); else { gl.uniform1f(u.uMax, 0); gl.activeTexture(gl.TEXTURE0 + 11); gl.bindTexture(gl.TEXTURE_2D, this.tex.foam); gl.uniform1i(u.uColour, 11); } /* unused until the coast is in, but it may not stay on a unit that another one reads */ gl.bindVertexArray(this.land.vao); let n = 0; for (const r of runs) { gl.drawElements(gl.TRIANGLES, r.n, gl.UNSIGNED_INT, r.start * 4); n += r.n / 3; }
    if (this.props) { use(this.programs.prop); gl.bindVertexArray(this.props.vao); gl.drawArrays(gl.TRIANGLES, 0, this.props.n); n += this.props.n / 3; } return n;
  }
  program(vs, fs, attrs, tf) {
    const gl = this.gl, p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error('shader: ' + gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
    attrs.forEach((a, i) => gl.bindAttribLocation(p, i, a)); if (tf) gl.transformFeedbackVaryings(p, tf, gl.SEPARATE_ATTRIBS);
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link: ' + gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i), k = a.name.replace('[0]', ''); u[k] = gl.getUniformLocation(p, a.name); } return { p, u };
  }
  vao(bufs, index) { const gl = this.gl, v = gl.createVertexArray(), made = this.made = [], buf = () => { const o = gl.createBuffer(); made.push(o); return o; }; gl.bindVertexArray(v); for (const [loc, data, n] of bufs) { gl.bindBuffer(gl.ARRAY_BUFFER, buf()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 0, 0); } if (index) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buf()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW); } gl.bindVertexArray(null); return v; }
  // The two sections of the break in use, side by side in each texel and as the 16-bit integers they are stored in. The shader blends them, slice by slice. See SURFACE in src/shaders.js for the layers.
  atlasTex() {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA16UI, WIDTH, ROWS, 4);
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, p, gl.NEAREST); this.atlasBytes = WIDTH * ROWS * 4 * 8; return t;
  }
  sections() {
    const F = this.field; if (F.open) return; const id = F.ia + ',' + F.ib; if (id === this.sectionsOf) return; this.sectionsOf = id; const gl = this.gl, D = this.atlas.data, { lo, hi } = this.atlas.info, N = WIDTH * ROWS, S = this.atlas.stride, d = new Uint16Array(N * 4); gl.activeTexture(gl.TEXTURE0 + 7); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.tex.a0);
    [[0, 1], [4, 5], [6, 7], [2, 3]].forEach((pair, layer) => { [F.ia, F.ib].forEach((s, h) => pair.forEach((c, k) => { const q = 65535 / (hi[c] - lo[c]), l = lo[c], o = h * 2 + k; for (let i = 0, a = s * S + c; i < N; i++, a += 8) d[i * 4 + o] = (D[a] - l) * q + 0.5; })); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, layer, WIDTH, ROWS, 1, gl.RGBA_INTEGER, gl.UNSIGNED_SHORT, d); });
  }
  target(w, h, float, mips) {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); const levels = mips ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1; gl.texStorage2D(gl.TEXTURE_2D, levels, float && this.hdr ? gl.RGBA16F : gl.RGBA8, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return { t, f, w, h };
  }
  bakeTex(w, h, prog) { const gl = this.gl, r = this.target(w, h, false, true); this.pass(prog, r); gl.bindTexture(gl.TEXTURE_2D, r.t); gl.generateMipmap(gl.TEXTURE_2D); const a = gl.getExtension('EXT_texture_filter_anisotropic'); if (a) gl.texParameterf(gl.TEXTURE_2D, a.TEXTURE_MAX_ANISOTROPY_EXT, 8); return r.t; }
  pass(prog, r) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, r ? r.f : null); if (r) gl.viewport(0, 0, r.w, r.h); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.useProgram(prog.p); gl.bindVertexArray(this.tri); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
  setQuality(q) {
    const gl = this.gl, c = this.q = typeof q === 'string' ? { name: q, ...QUALITY[q] } : q; const keep = this.meshCache ||= {}, key = c.rows + ',' + c.near; if (this.land) this.makeCoast(); if (keep[key]) { this.meshes = keep[key]; return; } // built once, about 5 MB for all three: a switch must not stall the game
    const mesh = (rows, step) => { const cols = []; for (let i = -REAR; i < 0; i++) cols.push(i); for (let i = 0; i < COLS; i++) if (i % step === 0 || i === COLS - 1) cols.push(i); for (let i = 1; i <= FRONT; i++) cols.push(COLS - 1 + i);
      const n = cols.length, v = new Float32Array(n * rows * 2), ix = new Uint32Array((n - 1) * (rows - 1) * 6); let k = 0; for (let r = 0, q = 0; r < rows; r++) { const at = r / (rows - 1) * 2 - 1; for (let i = 0; i < n; i++) { v[q++] = cols[i]; v[q++] = at; } }
      // Triangles are grouped by alongshore block (one contiguous index range each, so blocks can be culled) and by narrow column bands inside it, so transformed vertices are reused.
      const groups = []; for (let g = 0; g < GROUPS; g++) { const r0 = g * (rows - 1) / GROUPS, r1 = (g + 1) * (rows - 1) / GROUPS, start = k; for (let c = 0; c < n - 1; c += BAND) { const e = Math.min(n - 1, c + BAND); for (let r = r0; r < r1; r++) for (let a = r * n + c, z = r * n + e; a < z; a++) { ix[k] = a; ix[k + 1] = ix[k + 3] = a + 1; ix[k + 2] = ix[k + 5] = a + n; ix[k + 4] = a + n + 1; k += 6; } } groups.push({ k0: r0 / (rows - 1) * 2 - 1, k1: r1 / (rows - 1) * 2 - 1, start, n: k - start, r0, r1 }); }
      return { vao: this.vao([[0, v, 2]], ix), bufs: this.made, step: 2 / (rows - 1), n: ix.length, tris: ix.length / 3, verts: n * rows, groups }; };
    const part = q => Math.max(3, Math.round((c.rows - 1) * q / GROUPS)) * GROUPS + 1; // whole rows in every block, so blocks begin and end at the same places in every mesh (see crests())
    this.meshes = keep[key] = [mesh(c.rows, c.near), mesh(part(1 / 2), 2), mesh(part(1 / 4), 5)];
  }
  // Where a wave's crest runs, at the ends and middles of the mesh blocks. Kept for the frame: each wave needs its own and both neighbours'.
  crests(i, t, zc, inner) {
    const K = this.crestCache ||= { rows: new Map(), spare: [] }, n = 2 * GROUPS + 1; if (K.t !== t || K.zc !== zc || K.inner !== inner || K.field !== this.field || K.set !== this.field.s) { K.t = t; K.zc = zc; K.inner = inner; K.field = this.field; K.set = this.field.s; for (const a of K.rows.values()) K.spare.push(a); K.rows.clear(); K.z ||= new Float64Array(n); for (let q = 0; q < n; q++) { K.z[q] = S.rowZ(q / GROUPS - 1, zc, inner); } }
    let a = K.rows.get(i); if (!a) { K.rows.set(i, a = K.spare.pop() || new Float64Array(n)); const w = this.field.wave(i); for (let q = 0; q < n; q++) a[q] = this.field.crestX(w, K.z[q], t, this.crestTmp ||= {}); } return a;
  }
  // Contiguous runs of alongshore blocks whose bounding box can touch the view.
  visible(wv, m, t, vp, zc, inner, last, first) {
    const F = this.field, L = wv.L, up = 1.25 * L + F.R.top + (F.billows ? F.billows.size * L : 0), dn = -0.35 * L - F.R.top, runs = [], pad = 1.5 * L, C = this.crests(wv.i, t, zc, inner), A = this.crests(wv.i - 1, t, zc, inner), B = this.crests(wv.i + 1, t, zc, inner), Z = this.crestCache.z; let run = null;
    for (let i = 0; i < m.groups.length; i++) { const g = m.groups[i], z0 = Z[2 * i], z1 = Z[2 * i + 2]; let x0 = Infinity, x1 = -Infinity, out = 63; for (let q = 2 * i; q < 2 * i + 3; q++) { const c = C[q], r = 0.5 * (c + B[q]), f = 0.5 * (c + A[q]); x0 = Math.min(x0, last ? Math.min(r, c) - S.SEA : r); x1 = Math.max(x1, first ? f + 9000 : f); } x0 -= pad; x1 += pad;
      for (let c = 0; c < 8 && out; c++) { const x = c & 1 ? x1 : x0, y = c & 2 ? up : dn, z = c & 4 ? z1 : z0, X = vp[0] * x + vp[4] * y + vp[8] * z + vp[12], Y = vp[1] * x + vp[5] * y + vp[9] * z + vp[13], Z = vp[2] * x + vp[6] * y + vp[10] * z + vp[14], W = vp[3] * x + vp[7] * y + vp[11] * z + vp[15]; out &= (X < -W) | (X > W) << 1 | (Y < -W) << 2 | (Y > W) << 3 | (Z < -W) << 4 | (Z > W) << 5; }
      if (this.boxes) this.boxes.push([x0, dn, z0, x1, up, z1, !out]); // debug hook: src/debug.js shows them
      if (out) run = null; else if (run) { run.n += g.n; run.r1 = g.r1; } else runs.push(run = { start: g.start, n: g.n, r0: g.r0, r1: g.r1 }); }
    return runs;
  }
  // Alongshore cells where one kind of spray can be in the air. Times are in units of the wave's own clock, matching SPRAY_VS.
  sprayRuns(wv, t, from, to, cells) {
    const F = this.field, runs = [], o = {}; let run = null; const tau = c => { F.clock(wv, wv.zp + wv.reach * 1.05 * (2 * c / cells - 1), t, o); return [o.tau, o.open]; }; let a = tau(0);
    for (let c = 0; c < cells; c++) { const m = tau(c + 0.5), d = tau(c + 1), lo = Math.min(a[0], m[0], d[0]) - 0.3, hi = Math.max(a[0], m[0], d[0]) + 0.3, op = Math.min(a[1], m[1], d[1]); a = d; if (hi < from || lo > to || op > 0.44) run = null; else if (run) run[1]++; else runs.push(run = [c, 1]); }
    return runs;
  }
  // A key of src/places.js shows open water: field is then an OpenSea, which answers contact(), contactMany(), water() and the rest as a WaveField does.
  setBreak(key, settings) { if (OPEN[key]) { this.openField ||= new OpenSea(key, settings); this.field = this.openField.set(key, settings); if (key !== this.envKey) { this.envKey = key; this.envDirty = true; this.useFloor(); } return; } this.field = this.waves; this.field.set(key, settings); if (key !== this.envKey) { this.envKey = key; this.envDirty = true; this.useFloor(); } }
  setSky(o) { this.skyOver = { ...(this.skyOver || {}), ...o }; this.envDirty = true; }
  lighting() {
    const s = { ...this.field.def.sky, ...(this.skyOver || {}) }, el = s.sunEl * Math.PI / 180, az = s.sunAz * Math.PI / 180, low = Math.exp(-s.sunEl / 9), warm = [1, 1 - 0.32 * low, 1 - 0.62 * low];
    this.L = { sun: [Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)], sunCol: s.sun.map((v, i) => v * warm[i] * (1.75 - 0.55 * low) * (1 - 0.35 * Math.max(0, s.haze - 0.5))), zen: s.zenith, hor: s.horizon.map((v, i) => v * (1 - low * [0, 0.10, 0.28][i])), p: [s.haze, s.cloud, { tahiti: 1, oahu: 2, pillar: 3, farol: 4 }[s.land] || 0] };
    // The outside of a landed curtain faces the shore and a little up. Half of what falls on it goes on into the tube, white water being what it is, less what 0.3 wave lengths of water take from each colour: more than the sheet's own thickness, as it is crossed aslant and again by what the foam throws back (by eye).
    { const L = this.L, F = this.field, on = Math.max(0, 0.82 * L.sun[0] + 0.57 * L.sun[1]), out = L.hor.map((v, i) => 0.42 * (0.55 * v + 0.45 * L.zen[i]) + 0.44 * L.sunCol[i] * on); L.out = out; L.thru = out.map((v, i) => v * Math.exp(-F.def.water.absorb[i] * 0.3 * F.def.scale)); }
  }
  farSea(u, cam, haze, power) { const w = this.field.def.water; this.gl.uniform3fv(u.uDeep, w.deep); this.gl.uniform3fv(u.uScat, w.scatter); this.gl.uniform3f(u.uFar, cam.eye[1], haze, power); } // the same numbers as the fog in WATER_FS and open.glsl.js
  sky(u, t) { const gl = this.gl, L = this.L; gl.uniform3fv(u.uSun, L.sun); gl.uniform3fv(u.uSunCol, L.sunCol); gl.uniform3fv(u.uZen, L.zen); gl.uniform3fv(u.uHor, L.hor); if (u.uSkyP) gl.uniform4f(u.uSkyP, ...L.p, t); }
  waveUniforms(u, w, t) { const gl = this.gl, F = this.field, [a, b, c, d] = this.waveData ||= Array.from({ length: 4 }, () => new Float32Array(12)); for (let k = 0, i = 0; k < 3; k++, i += 4) { const q = k === 1 ? w : F.wave(w.i + k - 1); a[i] = t - q.T; a[i + 1] = q.L; a[i + 2] = q.tu; a[i + 3] = q.zp; b[i] = q.m; b[i + 1] = q.seed; b[i + 2] = q.td; b[i + 3] = q.i; c[i] = q.tan; c[i + 1] = q.dx; c[i + 2] = q.limit; c[i + 3] = q.fast; d[i] = q.dir; d[i + 1] = q.reach; d[i + 2] = q.after; d[i + 3] = q.wedge; } gl.uniform4fv(u.uW, a); gl.uniform4fv(u.uV, b); lineupWave(gl, u, [F.wave(w.i - 1), w, F.wave(w.i + 1)]); if (u.uSh) { const H = w.shelf; gl.uniform4fv(u.uSh, H ? [H.A, H.z0, H.l0, H.half, H.m, H.tread, H.riser, 0] : new Float32Array(8)); } gl.uniform4fv(u.uKind, c); gl.uniform4fv(u.uRide, d); const { lo, hi } = this.atlas.info, Q = new Float32Array(16); for (let i = 0; i < 4; i++) { Q[i] = lo[i]; Q[4 + i] = (hi[i] - lo[i]) / 65535; Q[8 + i] = lo[4 + i]; Q[12 + i] = (hi[4 + i] - lo[4 + i]) / 65535; } gl.uniform4fv(u.uQ, Q); spillUniforms(gl, u, F, w, t, this.focusZ); }
  breakUniforms(u, t) { this.sections(); const gl = this.gl, F = this.field, b = F.def, k = 1 / Math.sqrt(b.scale / 10); gl.uniform4f(u.uB0, b.lead ? b.lead[0] : 0, b.back, b.peakWidth, b.lead ? b.dir / b.lead[1] ** 2 : 0); if (u.uBurst) gl.uniform1f(u.uBurst, b.burst || 0); gl.uniform4f(u.uB1, F.air.on, b.channel, b.wrap, F.C); const S = F.surge; gl.uniform4f(u.uB4, S.hold, S.rate, S.on ? S.last : 0, S.edge); if (S.on) gl.uniform3f(u.uB6, S.e0, S.ea, S.eb); gl.uniform3f(u.uB5, ...(b.beach || [0, 0, 0])); gl.uniform3fv(u.uLe, b.ledge || FLAT); if (u.uSl) { const s = b.slab; gl.uniform4f(u.uSl, s ? s.foam : 0, s ? s.torn : 0, s ? s.streaks : 0, s ? s.dark : 0); } gl.uniform4f(u.uB2, b.wedge || 0, b.wedgeWidth || 1, 0, 0); lineupUniforms(gl, u, F.lineup); if (u.uBw) gl.uniform3f(u.uBw, F.billows ? F.billows.size : 0, F.billows ? F.billows.cell : 1, F.billows ? F.billows.roll || 0 : 0); if (u.uRx) this.bumpUniforms(u, t); }
  // Phases are worked out here, in double precision, so the bumps stay smooth however long the page has been open.
  bumpUniforms(u, t) {
    const gl = this.gl, R = this.field.R, P = phases(R, t), q = this.bumpData ||= Array.from({ length: 4 }, () => new Float32Array(8)), B = new Float32Array(8); R.w.forEach((m, i) => { q[0][i] = m.kx; q[1][i] = m.kz; q[2][i] = m.a; q[3][i] = P[i]; }); R.boils.forEach((b, i) => B.set([b[0], b[1], b[2], pulse(b, t)], i * 4));
    [u.uRx, u.uRz, u.uRa, u.uRp].forEach((l, i) => gl.uniform4fv(l, q[i])); gl.uniform4f(u.uRg, R.S, R.X, R.face, R.ripple); gl.uniform1f(u.uRb, R.limit); gl.uniform4fv(u.uBo, B); this.reliefUniforms(u, t); if (u.uRr) gl.uniform4f(u.uRr, R.cos / TILE.size, R.sin / TILE.size, TILE.drift * t / TILE.size % 256, 2 * ripples().top * TILE.size);
  }
  reliefUniforms(u, t) { if (!u.uRl) return; const gl = this.gl, Q = slides(this.field.R.relief, t), [A, B] = Q.L, U = 11; gl.uniform4fv(u.uRl, [A.a, A.b, A.c, A.d, B.a, B.b, B.c, B.d]); gl.uniform4f(u.uRs, Q.slide[0], Q.slide[1], Q.H, seat().mean); gl.uniform4f(u.uRph, ...Q.p); if (u.uRc) gl.uniform4f(u.uRc, A.topL, A.topZ, B.topL, B.topZ); if (u.uRel) { gl.activeTexture(gl.TEXTURE0 + U); gl.bindTexture(gl.TEXTURE_2D, this.tex.relief); gl.uniform1i(u.uRel, U); } } // needs the program in use
  bind(prog, units) { const gl = this.gl; units.forEach(([name, t, array], i) => { if (!prog.u[name]) return; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(array ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D, t); gl.uniform1i(prog.u[name], i); }); }
  // Local interaction layer: ripples and foam that live on the water itself (label coordinates).
  disturb(label, z, radius = 1.2, strength = 0.5) { this.wakeOn = true; const s = this.wakeSize; if (Math.abs(label - this.wakeOrigin[0] - s / 2) > s * 0.42 || Math.abs(z - this.wakeOrigin[1] - s / 2) > s * 0.42) { this.wakeMove = [label - s / 2, z - s / 2]; } this.wakeHit = [label, z, radius, strength]; }
  stepWake() {
    if (!this.wakeOn) return; const gl = this.gl, P = this.programs.wake, s = this.wakeSize; let dx = 0, dz = 0; if (this.wakeMove) { dx = (this.wakeMove[0] - this.wakeOrigin[0]) / s; dz = (this.wakeMove[1] - this.wakeOrigin[1]) / s; this.wakeOrigin = this.wakeMove; this.wakeMove = null; }
    gl.useProgram(P.p); this.bind(P, [['uPrev', this.wake[0].t]]); const h = this.wakeHit; gl.uniform4f(P.u.uHit, (h[0] - this.wakeOrigin[0]) / s, (h[1] - this.wakeOrigin[1]) / s, h[2] / s, h[3]); gl.uniform4f(P.u.uShift, dx, dz, 0, 0); this.pass(P, this.wake[1]); this.wake.reverse(); this.wakeHit = [h[0], h[1], h[2], 0];
  }
  resize(w, h, dpr = this.maxDpr(w, h)) { const W = Math.max(1, Math.round(w * dpr)), H = Math.max(1, Math.round(h * dpr)); if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; } }
  maxDpr(w, h) { return Math.min(window.devicePixelRatio || 1, this.q.dpr, Math.sqrt(this.q.pixels / Math.max(1, w * h))); } // a big desktop window must not mean five million pixels
  // Profiling: this.prof collects main-thread time per stage; this.only draws part of the frame. See src/profile.js.
  lap(k) { const p = this.prof; if (!p) return; const n = performance.now(); if (k) p[k] = (p[k] || 0) + n - p.at; p.at = n; }
  // Whether the eye is in the water, and how deep. A game that follows a fallen surfer down gets the same view. cam.dry: never, for a camera that a collapsing lip passes over for a few frames.
  dive(t, cam) { const w = this.field.water(...cam.eye, t); this.under = !w.air && !cam.dry; return w.depth; }
  underPrograms() {
    if (this.programs.ceil) return; const G = this.programs; G.ceil = this.program(S.WATER_VS, U.CEIL_FS, ['aG']); G.murk = this.program(S.SKY_VS, U.MURK_FS, ['aP']); G.bed = this.program(U.BED_VS, U.BED_FS, ['aG']); G.bubble = this.program(U.BUBBLE_VS, U.BUBBLE_FS, ['aQ']);
    const m = U.patchMesh(); this.patch = { n: m.n, vao: this.vao([[0, m.v, 3]], m.index) };
  }
  // A camera opens up in the dark: 60% of the loss that down() in src/under.js works out is made good, so it still gets darker when a wave goes over.
  sea(P, t, cam, vp, deep) { const gl = this.gl, u = P.u, w = this.field.def.water; gl.useProgram(P.p); this.sky(u, t); gl.uniform1f(u.uExp, this.exposure * Math.exp(0.6 * (w.absorb[1] + w.murk) * 7.2 * (1 - Math.exp(-Math.max(0, deep) / 6)))); gl.uniform3fv(u.uEye, cam.eye); gl.uniform3fv(u.uDeep, w.deep); gl.uniform3fv(u.uScat, w.scatter); gl.uniform3fv(u.uAbs, w.absorb); gl.uniform4f(u.uSea, w.murk, deep, t, this.field.L); if (vp) gl.uniformMatrix4fv(u.uVP, false, vp); return u; }
  flatWater() { return this.programs.flat ||= this.program(S.WATER_VS, S.FLAT_FS, ['aG']); }
  get skin() { return this.seaSkin ||= new SeaSkin(this); } // what the wind does to the surface: src/skin.js
  renderOpen(t, cam, t0, q) {
    const gl = this.gl, W = this.canvas.width, H = this.canvas.height, proj = perspective(cam.fov * Math.PI / 180, W / H, cam.near || 0.12, 1.43 * farOf(cam.eye[1])), at = o => mul(proj, lookAt(cam.eye.map((v, i) => v - o[i]), cam.target.map((v, i) => v - o[i]), cam.roll || 0)), vp = this.vp = at([0, 0, 0]), d = cam.target.map((v, i) => v - cam.eye[i]), inv = invert(mul(proj, lookAt([0, 0, 0], d, cam.roll || 0))); this.cam = cam; this.shownT = t; this.under = false; this.drawn = [];
    const only = this.only || {}, sky = () => { const K = this.programs.sky; gl.useProgram(K.p); this.bind(K, [['uEnv', this.env.t]]); this.sky(K.u, t); this.farSea(K.u, cam, 16000 + (5200 - 16000) * this.L.p[0], 1.3); gl.uniform1f(K.u.uExp, this.exposure); gl.uniformMatrix4fv(K.u.uInv, false, inv); gl.bindVertexArray(this.tri); gl.drawArrays(gl.TRIANGLES, 0, 3); }, first = !only.noSky && !only.noWater && cam.eye[1] > HIGH, tris = only.noWater ? (gl.bindFramebuffer(gl.FRAMEBUFFER, null), gl.viewport(0, 0, W, H), gl.clear(gl.DEPTH_BUFFER_BIT), 0) : (this.openView ||= new OpenView(this)).frame(t, cam, at, first && sky); this.lap('submit');
    if (!only.noSky && !first) sky();
    this.finish(t, cam, vp, q, { tris, particles: 0, t0, waves: this.field.used.length });
  }
  // The end of every frame: debug views, GPU timer, counts
  finish(t, cam, vp, q, { tris, particles, t0, waves, mist = 0 }) {
    const gl = this.gl; if (this.extras.length && !this.quiet) { for (const x of this.extras) x.frame(this, t, cam, vp); this.lap('debug'); } // debug hook
    if (q) { gl.endQuery(this.timer.TIME_ELAPSED_EXT); this.queries.push(q); }
    while (this.queries.length && gl.getQueryParameter(this.queries[0], gl.QUERY_RESULT_AVAILABLE)) { const d = this.queries.shift(); if (!gl.getParameter(this.timer.GPU_DISJOINT_EXT)) { this.gpuMs = gl.getQueryParameter(d, gl.QUERY_RESULT) / 1e6; this.onGpu && this.onGpu(this.gpuMs); } gl.deleteQuery(d); }
    this.stats = { tris, particles, mist, cpuMs: performance.now() - t0, gpuMs: this.gpuMs, waves, width: this.canvas.width, height: this.canvas.height };
  }
  render(t, cam) {
    const only = this.only || {}; this.lap();
    const gl = this.gl, F = this.field, b = F.def, t0 = performance.now(); let q = null;
    this.sections(); // before the first draw: phone GPUs dislike a texture changing between draws of one frame
    const back = Math.min(F.before, WAVES - 3), waves = F.open ? [] : F.active(t, back, Math.max(2, Math.min(6, WAVES - back))).sort((a, c) => a.i - c.i); this.lap('sections');
    if (this.timer && this.queries.length < 6) { q = gl.createQuery(); gl.beginQuery(this.timer.TIME_ELAPSED_EXT, q); }
    if (this.envDirty) { this.lighting(); if (!this.env) this.env = this.target(512, 256, true, true); const P = this.programs.env; gl.useProgram(P.p); this.sky(P.u, 0); this.pass(P, this.env); this.coast?.reflect(this.env); gl.bindTexture(gl.TEXTURE_2D, this.env.t); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); this.envDirty = false; }
    this.stepWake(); if (F.open) return this.renderOpen(t, cam, t0, q);
    const W = this.canvas.width, H = this.canvas.height; if (!only.flat && !only.noWater) this.skin.draw(t, cam, W / H, gustOf(F), F.caps ||= shoreCaps(F)); // gusts and whitecaps
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
    const proj = perspective(cam.fov * Math.PI / 180, W / H, cam.near || 0.12, Math.max(6e4, 5e4 + Math.hypot(...cam.eye))), view = lookAt(cam.eye, cam.target, cam.roll || 0), vp = mul(proj, view), inv = invert(mul(proj, lookAt([0, 0, 0], [cam.target[0] - cam.eye[0], cam.target[1] - cam.eye[1], cam.target[2] - cam.eye[2]], cam.roll || 0))); this.vp = vp; this.cam = cam; this.shownT = t;
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
    const deep = this.dive(t, cam); let tris = 0; gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND);
    if (this.under) { this.underPrograms(); const P = this.programs.bed, u = this.sea(P, t, cam, vp, deep), [x, z] = U.patchAt(cam.eye); this.bind(P, [['uDet', this.tex.detail], ['uFoam', this.tex.foam]]); bindFloor(gl, u, this.ground, this.floorTex, 8); gl.uniform2f(u.uPatch, x, z); gl.bindVertexArray(this.patch.vao); gl.drawElements(gl.TRIANGLES, this.patch.n, gl.UNSIGNED_SHORT, 0); tris += this.patch.n / 3; }
    else if (!only.noLand && !only.noWater) tris += this.drawLand(t, cam, vp) + (this.coast?.draw(t, cam, vp) || 0);
    // water strips
    const P = only.flat ? this.flatWater() : this.under ? this.programs.ceil : this.programs.water, u = P.u; gl.useProgram(P.p); if (this.under && !only.flat) this.sea(P, t, cam, vp, deep); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND);
    this.bind(P, [['uA0', this.tex.a0, 1], ['uDet', this.tex.detail], ['uFoam', this.tex.foam], ['uBil', this.tex.billow], ['uEnv', this.env.t], ['uWake', this.wake[0].t], ['uRip', this.tex.ripple]]);
    gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3fv(u.uEye, cam.eye); this.breakUniforms(u, t); this.sky(u, t); if (!this.under) gl.uniform1f(u.uExp, this.exposure);
    const w = b.water; gl.uniform3fv(u.uDeep, w.deep); gl.uniform3fv(u.uScat, w.scatter); gl.uniform3fv(u.uAbs, w.absorb); gl.uniform4f(u.uM, w.murk, b.swash, F.L, F.s.wind); gl.uniform4f(u.uT, t, this.L.p[0], this.paint, b.plume ? 1 : 0); if (u.uCurtain) gl.uniform1f(u.uCurtain, b.curtain || 0); if (!only.flat && !this.under) { bindFloor(gl, u, this.ground, this.floorTex, 8); this.skin.bind(u, 12); gl.uniform4f(u.uSk, F.air.kn * 0.514444, ...F.caps.thin.rule); } if (u.uThru) { gl.uniform3fv(u.uOut, this.L.out); gl.uniform4f(u.uThru, ...this.L.thru, b.glass || 0); } if (u.uFr) { /* torn lip */ const r = this.under || !b.fringe ? [0, 1, 0] : b.fringe; gl.uniform4f(u.uFr, ...r, this.samples > 1 ? 1 : 0); if (this.samples > 1 && r[0]) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); } gl.uniform4f(u.uWk, this.wakeOrigin[0], this.wakeOrigin[1], 1 / this.wakeSize, this.wakeOn ? 1 : 0);
    const inner = Math.max(b.reach * 1.25, 10 * F.L), dz = inner * S.GRID[0] * this.meshes[0].step, zc = Math.round(Math.max(-F.span, Math.min(F.span, this.focusZ)) / dz) * dz; // whole rows, so the mesh does not swim through the foam as the view moves
    const spray = []; this.drawn = []; this.lap('submit');
    if (!only.noWater) seek(F, waves, t, this.focusZ); // spills: a few steps ahead
    if (!only.noWater) waves.forEach((wv, k) => {
      const span = spanOf(F, wv), since = (t - wv.T - span.first) / wv.tu, done = (t - wv.T - span.last) / wv.tu; const hot = since > -3 && done < wv.td + 8.5, // full detail until the billows have flattened (old in WATER_VS)
        m = this.meshes[hot ? 0 : since > -9 && done < 26 ? 1 : 2]; if (since > -0.6 && done < 12) spray.push(wv);
      const runs = this.visible(wv, m, t, this.cullVp || vp, zc, inner, k === waves.length - 1, k === 0); this.drawn.push({ wv, m, runs, grid: [zc, inner, m.step, b.foamLife], outer: [k === waves.length - 1 ? 1 : 0, k === 0 ? 1 : 0] }); /* debug hook: all that a second pass over the same mesh needs */ this.lap('visibility'); if (!runs.length) return;
      this.waveUniforms(u, wv, t); gl.uniform4f(u.uGrid, zc, inner, m.step, b.foamLife); gl.uniform2f(u.uOuter, k === waves.length - 1 ? 1 : 0, k === 0 ? 1 : 0); gl.bindVertexArray(m.vao); for (const r of runs) { gl.drawElements(gl.TRIANGLES, r.n, gl.UNSIGNED_INT, r.start * 4); tris += r.n / 3; } this.lap('submit');
    });
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); // sky behind everything
    const K = this.programs.sky; if (this.under) { const M = this.programs.murk, u = this.sea(M, t, cam, null, deep); this.bind(M, [['uFoam', this.tex.foam]]); gl.uniformMatrix4fv(u.uInv, false, inv); gl.bindVertexArray(this.tri); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    else if (!only.noSky) { gl.useProgram(K.p); this.bind(K, [['uEnv', this.env.t]]); this.sky(K.u, t); this.farSea(K.u, cam, this.field.L * (260 + (105 - 260) * this.L.p[0]), 1.35); gl.uniform1f(K.u.uExp, this.exposure); gl.uniformMatrix4fv(K.u.uInv, false, inv); gl.bindVertexArray(this.tri); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    let parts = 0; this.lap('submit');
    if (this.under && this.sprayOn && !only.noSpray) { const R = this.programs.bubble, r = this.sea(R, t, cam, vp, deep), z0 = Math.max(-b.reach, cam.eye[2] - 36), z1 = Math.min(b.reach, cam.eye[2] + 36); this.breakUniforms(r, t); this.bind(R, [['uA0', this.tex.a0, 1], ['uFoam', this.tex.foam]]); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.uniformMatrix4fv(r.uInv, false, inv); gl.uniform2f(r.uView, W, H); gl.uniform3f(r.uRight, view[0], view[4], view[8]); gl.uniform3f(r.uUp, view[1], view[5], view[9]); gl.uniform4f(r.uP, z0, z1, -this.ground.height(cam.eye[0], cam.eye[2]), 0); gl.bindVertexArray(this.quad);
      if (z1 > z0) for (const wv of spray) { this.waveUniforms(r, wv, t); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, U.BUBBLE_COUNT); parts += U.BUBBLE_COUNT; } gl.depthMask(true); gl.disable(gl.BLEND); }
    else if (this.sprayOn && !only.noSpray && !this.paint) { const R = this.programs.spray, r = R.u; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); tris += drawPlume(this, waves, t, vp, cam); /* the bank of spray over Nazare's crest */ gl.useProgram(R.p); this.bind(R, [['uA0', this.tex.a0, 1], ['uFoam', this.tex.foam]]); this.breakUniforms(r, t); gl.uniform3fv(r.uSunCol, this.L.sunCol); gl.uniform3fv(r.uZen, this.L.zen); gl.uniform3fv(r.uHor, this.L.hor); gl.uniform1f(r.uExp, this.exposure); gl.uniformMatrix4fv(r.uVP, false, vp); gl.uniform3f(r.uRight, view[0], view[4], view[8]); gl.uniform3f(r.uUp, view[1], view[5], view[9]); gl.uniform3fv(r.uEye, cam.eye);
      gl.bindVertexArray(this.quad); for (const wv of spray) { let bound = false, first = 0; const cells = 32, td = wv.td;
        for (const [share, sel, from, to] of [[0.12, 0.1, -0.35, 1.05 * td + 2.68], [0.64, 0.5, td - 0.04, td + 3.68], [0.22, 0.9, td + 1, td + 8.89]]) { const per = Math.round(this.q.spray * share / cells);
          for (const [c, n] of wv.limit < 2 && sel > 0.3 ? [] : this.sprayRuns(wv, t, from, to, cells)) { if (!bound) { this.waveUniforms(r, wv, t); gl.uniform4f(r.uP, wv.zp - 1.05 * wv.reach, wv.zp + 1.05 * wv.reach, F.air.plume, this.q.spray); gl.uniform2f(r.uAir, F.air.off * 0.514, F.air.cross * 0.514); bound = true; } gl.uniform4f(r.uK, first + c * per, c, per, sel); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n * per); parts += n * per; } first += cells * per; } } tris += drawVeil(this, spray, t, vp, cam); parts += drawMist(this, t, vp, view, cam); /* the veil and the spit: docs/SPIT.md */ gl.depthMask(true); gl.disable(gl.BLEND); }
    this.finish(t, cam, vp, q, { tris, particles: parts, mist: this.mistCover || 0, t0, waves: waves.length });
  }
}
