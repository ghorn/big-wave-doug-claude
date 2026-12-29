// WebGL2 renderer. One strip per wave, drawn from a static grid; the vertex shader evaluates the wave.
import { NONE } from './stand.js'; import { kelpUniform } from './kelp.js'; import { CROWD_VS, CROWD_FS, drawCrowd } from './crowd.js'; import { skyAt, lightOf, airLight } from './hour.js'; import { SkyMap } from './skymap.js';
import { lively } from './billows.js'; import { WaveField, CH } from './field.js';
import { COLS, WIDTH, ROWS, rowOf } from './layout.js';
import * as S from './shaders.js'; import { FLAT } from './slab.js';
import { mul, invert, perspective, lookAt } from './math.js'; import { phases, pulse, ripples, TILE } from './rough.js'; import { armUniforms } from './arm.js'; import { SeaFloor } from './floor.js'; import { floorTextures, bindFloor, levelFloor } from './floor.glsl.js'; import * as D from './ground.js'; import * as U from './under.js'; import { Draw } from './draw.js'; import { CoastView } from './coast.glsl.js'; import { lineupUniforms, lineupWave } from './lineup.js'; import { spanOf } from './edge.js';
import { slides, seat, seek, spillUniforms } from './relief.js'; import { OpenSea } from './sea.js'; import { OPEN } from './places.js'; import { OpenView, HIGH, farOf } from './open.js'; import { SeaSkin, gustOf } from './skin.js'; import { shoreCaps } from './caps.js'; import { finish } from './steps.js'; import { bakeSteps } from './boot.js'; // open water, gusts and whitecaps: docs/SEA.md
import { drawMist, MIST_VS, MIST_FS } from './spit.glsl.js'; import { drawVeil, veilOf, VEIL_VS, VEIL_FS } from './veil.glsl.js'; import { fillDrift, drawDrift } from './spindrift.js'; import { drawPlume } from './plume.js';
const AGO = 0.035, WAVES = 20, GROUPS = 25, BAND = 6, REAR = 21, FRONT = 13; export const CUTS = [-REAR, 0, 30, 70, 90, 150, 180, COLS - 1 + FRONT], RIM = CUTS.indexOf(70); // RIM: the part with the torn lip (src/fringe.js), LM.tip - 5 to + 5. CUTS: columns at which a block is cut into parts, culled one by one: from the rear skirt to the front one
export const QUALITY = {
  high: { rows: 426, near: 1, spray: 15000, dpr: 2, pixels: 3.6e6, lean: 0, aniso: 8 }, medium: { rows: 301, near: 2, spray: 8000, dpr: 1.5, pixels: 1.6e6, lean: 1, aniso: 4 }, low: { rows: 201, near: 2, spray: 3500, dpr: 1, pixels: 1e6, lean: 2, aniso: 4 },
};
const CELLS = 32, SPRAY = [[0.12, 0.1, 0], [0.3, 0.5, 1], [0.22, 0.9, 2], [0.2, 0.2, 3]]; // cells along a wave; kinds of spray: share of the particles, number in SPRAY_VS, which span of time (sprayJobs). The last is the mist of the veil, for breaks that have one (src/spindrift.js)
const LATER = { crowd: [CROWD_VS, CROWD_FS], mist: [MIST_VS, MIST_FS] }; // the splash and the spit: the first picture does without them
// Which sides of the view (six bits) a box lies beyond with all of its corners. 0: some of it may be seen.
let nearest = 0; // of the last box asked for: how near its corners come
const beyond = (vp, x0, x1, y0, y1, z0, z1) => { let out = 63; nearest = 1e9; for (let c = 0; c < 8 && out; c++) { const x = c & 1 ? x1 : x0, y = c & 2 ? y1 : y0, z = c & 4 ? z1 : z0, X = vp[0] * x + vp[4] * y + vp[8] * z + vp[12], Y = vp[1] * x + vp[5] * y + vp[9] * z + vp[13], Z = vp[2] * x + vp[6] * y + vp[10] * z + vp[14], W = vp[3] * x + vp[7] * y + vp[11] * z + vp[15]; nearest = Math.min(nearest, W); out &= +(X < -W) | +(X > W) << 1 | +(Y < -W) << 2 | +(Y > W) << 3 | +(Z < -W) << 4 | +(Z > W) << 5; } return out; };
const DIVE = { brief: true }, edges = new WeakMap(); // edges: see sprayRuns()
export class WaveEngine {
  // Without the atlas (null) this starts all that does not need it, so that programs compile while it loads. begin(atlas) does the rest.
  constructor(canvas, atlas, opts = {}) {
    const gl = this.gl = canvas.getContext('webgl2', { antialias: opts.antialias ?? true, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!opts.capture });
    if (!gl) throw new Error('WebGL2 is not available in this browser.');
    this.canvas = canvas; this.samples = gl.getParameter(gl.SAMPLES); this.opts = opts; this.due = []; this.parallel = gl.getExtension('KHR_parallel_shader_compile'); gl.getExtension('EXT_texture_filter_anisotropic'); // asked for here, as the first call waits for all that was sent before
    this.hdr = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')); this.timer = gl.getExtension('EXT_disjoint_timer_query_webgl2'); this.queries = []; this.gpuMs = null;
    this.paint = 0; this.extras = []; this.exposure = 0.92; this.fog = 0; this.stats = {}; this.focusZ = 0; this.sprayOn = true; this.wakeOn = false; this.cuts = new Set(opts.cuts); this.variants = {}; this.q = QUALITY[opts.quality || 'high'] || opts.quality; // cuts: what the graphics options leave out, src/graphics.js
    this.programs = {
      water: this.water(this.bodyFs), rim: this.water(S.SEA_FS), sky: this.program(S.SKY_VS, S.SKY_FS, ['aP']), env: this.program(S.SKY_VS, S.ENV_FS, ['aP']), clouds: this.program(S.SKY_VS, S.CLOUDS_FS, ['aP']),
      detail: this.program(S.SKY_VS, S.DETAIL_FS, ['aP']), foam: this.program(S.SKY_VS, S.FOAM_FS, ['aP']), billow: this.program(S.SKY_VS, S.BILLOW_FS, ['aP']), ripple: this.program(S.SKY_VS, S.RIPPLE_FS, ['aP']), spray: this.program(this.rows ? S.SPRAY_GRAINS : S.SPRAY_VS, S.SPRAY_FS, ['aQ']), veil: this.program(VEIL_VS, VEIL_FS, ['aQ']), wake: this.program(S.SKY_VS, S.WAKE_FS, ['aP']),
    }; this.skin; if (this.rows) this.grains = this.newGrains(); // their programs too
    this.tri = this.vao([[0, new Float32Array([-1, -1, 3, -1, -1, 3]), 2]]);
    this.quad = this.vao([[0, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), 2]]);
    this.tex = { a0: this.atlasTex() };
    this.wake = [0, 1].map(() => this.target(256, 256, true)); this.wakeHit = [0, 0, 1, 0]; this.wakeOrigin = [0, 0]; this.wakeSize = 60;
    this.setQuality(opts.quality || 'high'); if (atlas) this.begin(atlas);
  }
  bake() { finish(bakeSteps(this)); } // the textures that repeat, unless warm() in src/boot.js has made them
  extra(k) { return this.program(...LATER[k], ['aQ']); }
  begin(atlas) {
    if (!this.warmed) for (const k in LATER) this.programs[k] ||= this.extra(k); // after warm() they follow when the picture moves, and are not drawn before
    this.bake(); const { opts } = this; for (const P of Object.values(this.programs)) P.u; // any that failed says so here
    this.atlas = atlas; this.field = this.waves = new WaveField(atlas, OPEN[opts.break] ? 'pipeline' : opts.break || 'pipeline', OPEN[opts.break] ? {} : opts.settings); this.setBreak(OPEN[opts.break] ? opts.break : this.field.key, opts.settings); if (opts.floor) this.setFloor(opts.floor);
  }
  // ---- debug hook (src/draw.js, docs/DEBUG.md) ----
  // engine.debug.arrows(), lines() and points() draw forces and velocities in the scene. Made on first use. Everything in extras gets frame(engine, t, cam, vp) after the scene is drawn; quiet turns all of it off (the benchmark).
  get debug() { if (!this.marks) this.extras.push(this.marks = new Draw(this)); return this.marks; }
  // The seafloor, from loadFloor(). It may come after the first frames; until then floor is null and the bottom is drawn level. The same while a place's own map (src/ownfloor.js) is on its way.
  setFloor(data) { this.floorData = data; this.useFloor(); }
  useFloor() { if (this.field.open) { this.floor = null; this.ground ||= { c: 1, s: 0, ax: 0 }; return; } const F = this.field, D = this.floorData; this.floor = F.floor = D?.breaks[F.key] ? new SeaFloor(D, F.key) : null; this.ground = this.floor || levelFloor(F.key, F.def.bed); this.deepX = this.floor ? this.floor.deepTo(2.75 / (F.def.water.absorb[1] + F.def.water.murk) + 4) : -1e6; /* up to here the water is too deep and too dark to show the bottom: at 2.75 / K down no light comes back (WATER_FS), and 4 m for the troughs */ this.gl.activeTexture(this.gl.TEXTURE0 + 7); this.floorTex = floorTextures(this.gl, this.ground, this.floorTex); this.makeLand(); }
  // The hills behind the break, from loadCoast(key); one call per break. Until they come the land ends at the seafloor map's edge.
  addCoast(data) { (this.coast ||= new CoastView(this)).add(data); if (data.key === this.field.key) this.makeCoast(); }
  makeCoast() { if (this.coast) { const was = this.field.coast; this.field.coast = this.coast.set(this.floor, this.land?.edge, this.q.name); if (was || this.field.coast) this.envDirty = true; } }
  landPrograms() { this.programs.land ||= this.program(D.LAND_VS, D.LAND_FS, ['aP', 'aS']); this.programs.prop ||= this.program(D.PROP_VS, D.PROP_FS, ['aP', 'aN', 'aC']); }
  makeLand() { // src/ready.js makes the slow parts of this beforehand
    const gl = this.gl, F = this.floor; for (const m of [this.land, this.props]) if (m) { gl.deleteVertexArray(m.vao); m.bufs.forEach(o => gl.deleteBuffer(o)); } this.land = this.props = null; if (!F) return this.makeCoast();
    this.landPrograms(); const m = (this.floorData.near ||= {})[F.key] ||= D.landMesh(F); this.land = { ...m, vao: this.vao([[0, m.v, 3], [1, m.s, 4]], m.index), bufs: this.made }; const p = D.propMesh(F); if (p) { const k = [0, 1, 2].map(c => Float32Array.from({ length: p.length / 3 }, (_, i) => p[(i / 3 | 0) * 9 + c * 3 + i % 3])); this.props = { n: p.length / 9, vao: this.vao(k.map((d, i) => [i, d, 3])), bufs: this.made }; } this.makeCoast();
  }
  // Dry and barely covered ground. Returns the triangles drawn; none are while no part of it is in view.
  drawLand(t, cam, vp) {
    if (!this.land) return 0; const gl = this.gl, G = D.GROUNDS[this.floor.key], runs = []; for (const b of this.land.blocks) if (D.boxSeen(vp, b)) { const r = runs.at(-1); if (r && r.start + r.n === b.start) r.n += b.n; else runs.push({ start: b.start, n: b.n }); } if (!runs.length) return 0;
    const use = P => { const u = P.u; gl.useProgram(P.p); this.bind(P, [['uEnv', this.env.t], ['uFoam', this.tex.foam]]); this.sky(u, t, true); this.skyMap.cast(u); gl.uniform1f(u.uExp, this.exposure); gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3fv(u.uEye, cam.eye); gl.uniform4f(u.uGr, this.field.L, this.L.p[0], G.wet, t); return u; };
    const u = use(this.programs.land); bindFloor(gl, u, this.ground, this.floorTex, 8); gl.uniform1f(u.uDrop, this.ground.tide - this.land.tide); gl.uniform2fv(u.uGreen, G.green); gl.uniform4fv(u.uBeds, G.beds || [0, 0, 0, 0]); if (this.coast) this.coast.paint(u, 11); else { gl.uniform1f(u.uMax, 0); gl.activeTexture(gl.TEXTURE0 + 11); gl.bindTexture(gl.TEXTURE_2D, this.tex.foam); gl.uniform1i(u.uColour, 11); } /* unused until the coast is in, but it may not stay on a unit that another one reads */ gl.bindVertexArray(this.land.vao); let n = 0; for (const r of runs) { gl.drawElements(gl.TRIANGLES, r.n, gl.UNSIGNED_INT, r.start * 4); n += r.n / 3; }
    if (this.props) { use(this.programs.prop); gl.bindVertexArray(this.props.vao); gl.drawArrays(gl.TRIANGLES, 0, this.props.n); n += this.props.n / 3; } return n;
  }
  // A shader without what the options leave out. Those once made are kept, so going back costs nothing.
  variant(name, vs, fs, attrs) { const no = [...this.cuts].map(k => 'NO_' + k.toUpperCase()).filter(k => fs.includes(`#ifdef ${k}\n`)).sort(), key = [name, ...no].join(); return this.variants[key] ||= this.program(vs, fs.replace('\n', '\n' + no.map(k => `#define ${k}\n`).join('')), attrs); }
  // Two switches choose a way to draw, not a look, so that a device can be asked which is faster: without 'rows' every corner of the water works out its row by itself; without 'rim' all of it is drawn by the program of the torn rims.
  get tabled() { if (this.rows === undefined) this.rowTex(); return !!this.rows && !this.cuts.has('rows'); } get bodyFs() { return this.cuts.has('rim') ? S.SEA_FS : S.SEA_BODY_FS; }
  water(fs) { const T = this.tabled, n = this.q?.lean | 0; return this.variant((fs === S.SEA_FS ? 'rim' : 'water') + (T ? '' : ' alone') + (n ? ' lean ' + n : ''), T ? S.SEA_ROWS : S.SEA_VS, S.lean(fs, n), ['aG']); } // built apart for every grade, see `lean` in src/shaders.js
  cut(names) { this.cuts = new Set(names); this.programs.water = this.water(this.bodyFs); this.programs.rim = this.water(S.SEA_FS); }
  // Starts a program and returns at once. Reading u, its uniforms, waits until it is linked and throws what went wrong: start all first, read late.
  program(vs, fs, attrs, tf) {
    const gl = this.gl, p = gl.createProgram(), parts = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([t, s]) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); return o; });
    attrs.forEach((a, i) => gl.bindAttribLocation(p, i, a)); if (tf) gl.transformFeedbackVaryings(p, tf, gl.SEPARATE_ATTRIBS);
    gl.linkProgram(p); let known; const read = () => { if (gl.isContextLost()) return {}; // on the way to another page: nothing is drawn any more
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { for (const o of parts) if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error('shader: ' + gl.getShaderInfoLog(o)); throw new Error('link: ' + gl.getProgramInfoLog(p)); }
      const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i), k = a.name.replace('[0]', ''); u[k] = gl.getUniformLocation(p, a.name); } return u; };
    return { p, get read() { return !!known; }, get u() { return known ||= read(); } };
  }
  vao(bufs, index) { const gl = this.gl, v = gl.createVertexArray(), made = this.made = [], buf = () => { const o = gl.createBuffer(); made.push(o); return o; }; gl.bindVertexArray(v); for (const [loc, data, n] of bufs) { gl.bindBuffer(gl.ARRAY_BUFFER, buf()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 0, 0); } if (index) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buf()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW); } gl.bindVertexArray(null); return v; }
  // The two sections of the break in use, side by side in each texel and as the 16-bit integers they are stored in. The shader blends them, slice by slice. See SURFACE in src/shaders.js for the layers.
  atlasTex() {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA16UI, WIDTH, ROWS, 4);
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, p, gl.NEAREST); this.atlasBytes = WIDTH * ROWS * 4 * 8; return t;
  }
  sections() {
    const F = this.field; if (F.open) return; const id = F.ia + ',' + F.ib; if (id === this.sectionsOf && F.atlas === this.sectionsIn) return; this.sectionsOf = id; this.sectionsIn = F.atlas; const gl = this.gl, D = F.atlas.data, { lo, hi } = F.atlas.info, N = WIDTH * ROWS, S = F.atlas.stride, d = new Uint16Array(N * 4); gl.activeTexture(gl.TEXTURE0 + 7); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.tex.a0);
    [[0, 1], [4, 5], [6, 7], [2, 3]].forEach((pair, layer) => { [F.ia, F.ib].forEach((s, h) => pair.forEach((c, k) => { const q = 65535 / (hi[c] - lo[c]), l = lo[c], o = h * 2 + k; for (let i = 0, a = s * S + c; i < N; i++, a += 8) d[i * 4 + o] = (D[a] - l) * q + 0.5; })); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, layer, WIDTH, ROWS, 1, gl.RGBA_INTEGER, gl.UNSIGNED_SHORT, d); });
  }
  // The table of the rows, see ROW in src/shaders.js: one column per row of the mesh, ROW_TEXELS lines per wave. Null where 32-bit floats cannot be drawn into.
  rowTex() {
    const gl = this.gl; this.rows = null; if (!gl.getExtension('EXT_color_buffer_float')) return null; const w = Math.max(...Object.values(QUALITY).map(q => q.rows)), h = WAVES * S.ROW_TEXELS, t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, w, h); for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; gl.bindFramebuffer(gl.FRAMEBUFFER, null); if (!ok) { gl.deleteTexture(t); gl.deleteFramebuffer(f); return null; }
    return this.rows = { t, f, w, h, P: this.program(S.SKY_VS, S.ROW_FS, ['aP']) };
  }
  // Fills it for the rows that are in view. Before anything is drawn to the screen, or a phone would have to put the half-finished picture aside.
  fillRows(list, t, zc, inner) {
    const gl = this.gl, R = this.rows, u = R.P.u, N = S.ROW_TEXELS; gl.useProgram(R.P.p); this.bind(R.P, [['uA0', this.tex.a0, 1]]); this.breakUniforms(u, t); gl.bindFramebuffer(gl.FRAMEBUFFER, R.f); gl.viewport(0, 0, R.w, R.h); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.enable(gl.SCISSOR_TEST); gl.bindVertexArray(this.tri);
    list.forEach(({ wv, m, runs }, i) => { if (!runs.length) return; this.waveUniforms(u, wv, t); gl.uniform4f(u.uGrid, zc, inner, m.step, 0); gl.uniform1i(u.uRow, i * N); for (const [a, b] of runs.rows) { gl.scissor(a, i * N, b - a + 1, N); gl.drawArrays(gl.TRIANGLES, 0, 3); } }); gl.disable(gl.SCISSOR_TEST);
  }
  // The table of the spray, see GRAIN_FS: a line per cell along each wave, the kinds side by side. Made for as many waves as throw spray at once.
  newGrains() { return { P: this.program(S.SKY_VS, S.GRAIN_FS, ['aP']), f: this.gl.createFramebuffer(), t: [], waves: 0 }; }
  grainTex(waves) {
    const gl = this.gl, G = this.grains; if (G.waves >= waves) return G; G.waves = Math.max(4, waves); G.w = 3 + SPRAY.reduce((q, [share]) => q + Math.round(QUALITY.high.spray * share / CELLS), 0); G.h = G.waves * CELLS; gl.bindFramebuffer(gl.FRAMEBUFFER, G.f); for (const t of G.t) gl.deleteTexture(t);
    G.t = [gl.RGBA32F, gl.RGBA16F, gl.RGBA16F].map((form, i) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, form, G.w, G.h); for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0); return t; }); gl.drawBuffers([0, 1, 2].map(i => gl.COLOR_ATTACHMENT0 + i)); return G;
  }
  // What spray there is: for each wave and kind the runs of cells in use, the place of its ids and its corner of the table.
  sprayJobs(spray, t) {
    const jobs = [], hazy = this.rows && this.field.def.veil && !this.cuts.has('mist') && veilOf(this.field) > 0; spray.forEach((wv, k) => { let first = 0; for (const [share, sel, ...span] of SPRAY) { const per = Math.round(this.q.spray * share / CELLS), [from, to] = [[-0.35, 1.05 * wv.td + 2.68], [wv.td - 0.04, wv.td + 3.68], [wv.td + 1, wv.td + 8.89], [-1.7, wv.td + 3.8]][span[0]], runs = wv.limit < 2 && sel > 0.3 || span[0] === 3 && !hazy ? [] : this.sprayRuns(wv, t, from, to, CELLS); if (runs.length) jobs.push({ wv, sel, per, first, runs, x: Math.round(first / CELLS), y: k * CELLS }); first += CELLS * per; } }); return jobs;
  }
  // Uniforms that decide where the particles are; the same for the table and for drawing without it.
  sprayUniforms(u, t, view, cam) { const gl = this.gl; this.breakUniforms(u, t); gl.uniform3fv(u.uSun, this.L.sun); gl.uniform3f(u.uRight, view[0], view[4], view[8]); gl.uniform3f(u.uUp, view[1], view[5], view[9]); gl.uniform3fv(u.uEye, cam.eye); }
  sprayWave(u, wv, t) { const gl = this.gl, A = this.field.air; this.waveUniforms(u, wv, t); gl.uniform4f(u.uP, wv.zp - 1.05 * wv.reach, wv.zp + 1.05 * wv.reach, A.plume, this.q.spray); gl.uniform2f(u.uAir, A.off * 0.514, A.cross * 0.514); }
  fillGrains(jobs, waves, t, view, cam) {
    const gl = this.gl, G = this.grainTex(waves), u = G.P.u; let at = null; gl.bindFramebuffer(gl.FRAMEBUFFER, G.f); gl.useProgram(G.P.p); this.bind(G.P, [['uA0', this.tex.a0, 1]]); this.sprayUniforms(u, t, view, cam); gl.viewport(0, 0, G.w, G.h); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.enable(gl.SCISSOR_TEST); gl.bindVertexArray(this.tri);
    for (const J of jobs) { if (J.wv !== at) this.sprayWave(u, at = J.wv, t); gl.uniform4f(u.uK, J.first, 0, J.per, J.sel); gl.uniform2i(u.uAt, J.x, J.y); for (const [c, n] of J.runs) { gl.scissor(J.x, J.y + c, J.per, n); gl.drawArrays(gl.TRIANGLES, 0, 3); } } gl.disable(gl.SCISSOR_TEST);
  }
  target(w, h, float, mips) {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); const levels = mips ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1; gl.texStorage2D(gl.TEXTURE_2D, levels, float && this.hdr ? gl.RGBA16F : gl.RGBA8, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return { t, f, w, h };
  }
  bakeTex(w, h, prog) { const r = this.target(w, h, false, true); this.pass(prog, r); return this.mips(r); }
  mips(r) { const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, r.t); gl.generateMipmap(gl.TEXTURE_2D); const a = gl.getExtension('EXT_texture_filter_anisotropic'); if (a) gl.texParameterf(gl.TEXTURE_2D, a.TEXTURE_MAX_ANISOTROPY_EXT, 8); return r.t; }
  pass(prog, r) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, r ? r.f : null); if (r) gl.viewport(0, 0, r.w, r.h); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.useProgram(prog.p); gl.bindVertexArray(this.tri); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
  // The water's programs for this grade and these cuts. Those not made before are built here, and the frame waits for them.
  gradeWater() { const n = this.q.lean | 0; if (this.leanNow === n && this.cutsNow === this.cuts) return; const P = this.programs; P.water = this.water(this.bodyFs); P.rim = this.water(S.SEA_FS); this.leanNow = n; this.cutsNow = this.cuts; }
  // How many places along a slanting view a tile is read at: the dearest part of the water, as each read costs that many times more. The relief tile never has more than 4. On medium the three tiles that only lean the light on the water (ripples, relief, finest ripples and Mavericks' streaks) take 2: next to no difference to see, also at a flat angle (docs/COST.md).
  gradeTiles() { const key = this.q.aniso + ',' + this.q.lean; if (key === this.anisoNow) return; const gl = this.gl, a = gl.getExtension('EXT_texture_filter_anisotropic'), n = this.q.aniso || 8, few = this.q.lean === 1 ? 2 : n; if (!a || !this.tex?.relief) return; this.anisoNow = key; gl.activeTexture(gl.TEXTURE0); for (const [t, k] of [['detail', few], ['foam', n], ['billow', n], ['ripple', few], ['relief', Math.min(4, few)]]) { gl.bindTexture(gl.TEXTURE_2D, this.tex[t]); gl.texParameterf(gl.TEXTURE_2D, a.TEXTURE_MAX_ANISOTROPY_EXT, k); } }
  setQuality(q) {
    const c = this.q = typeof q === 'string' ? { name: q, ...QUALITY[q] } : q; this.gradeWater(); const keep = this.meshCache ||= {}, fine = this.fineNow = c.near > 1 && this.waves?.def.fine || 0, key = c.rows + ',' + c.near + ',' + fine; if (this.land) this.makeCoast(); if (keep[key]) { this.meshes = keep[key]; return; } // built once, about 5 MB for all three: a switch must not stall the game
    const mesh = (rows, step) => { const cols = []; // the skirts, flat water between two waves, are thinned like the rest: place and label run evenly over them, so nothing shifts
      for (let i = -REAR; i < 0; i += step) cols.push(i); for (let i = 0; i < COLS; i++) if (i % step === 0 || i === COLS - 1 || fine && rows === c.rows && i > fine[0] && i < fine[1]) cols.push(i); for (let i = 1; i <= FRONT; i++) if ((FRONT - i) % step === 0) cols.push(COLS - 1 + i);
      const n = cols.length, v = new Float32Array(n * rows * 2), ix = new Uint32Array((n - 1) * (rows - 1) * 6); let k = 0; for (let r = 0, q = 0; r < rows; r++) { const at = r / (rows - 1) * 2 - 1; for (let i = 0; i < n; i++) { v[q++] = cols[i]; v[q++] = at; } }
      // Triangles are grouped by alongshore block, in it by part of the section (one contiguous index range each, so they can be culled, and a stretch of blocks in full view is one call) and by narrow column bands inside that, so transformed vertices are reused. In the full mesh the torn rims stand apart, after all else: they have a program of their own.
      const groups = Array.from({ length: GROUPS }, (_, g) => { const r0 = g * (rows - 1) / GROUPS, r1 = (g + 1) * (rows - 1) / GROUPS; return { k0: r0 / (rows - 1) * 2 - 1, k1: r1 / (rows - 1) * 2 - 1, r0, r1, parts: [] }; });
      const part = (g, p) => { const c0 = cols.indexOf(CUTS[p]), c1 = cols.indexOf(CUTS[p + 1]), start = k; for (let c = c0; c < c1; c += BAND) { const e = Math.min(c1, c + BAND); for (let r = g.r0; r < g.r1; r++) for (let a = r * n + c, z = r * n + e; a < z; a++) { ix[k] = a; ix[k + 1] = ix[k + 3] = a + 1; ix[k + 2] = ix[k + 5] = a + n; ix[k + 4] = a + n + 1; k += 6; } } g.parts[p] = { start, n: k - start }; }, apart = rows === c.rows; for (const g of groups) for (let p = 0; p < CUTS.length - 1; p++) if (p !== RIM || !apart) part(g, p); if (apart) for (const g of groups) part(g, RIM);
      return { vao: this.vao([[0, v, 2]], ix), bufs: this.made, step: 2 / (rows - 1), n: ix.length, tris: ix.length / 3, verts: n * rows, groups }; };
    const part = q => Math.max(3, Math.round((c.rows - 1) * q / GROUPS)) * GROUPS + 1; // whole rows in every block, so blocks begin and end at the same places in every mesh (see crests())
    this.meshes = keep[key] = [mesh(c.rows, c.near), mesh(part(1 / 2), 2), mesh(part(1 / 4), 5)];
  }
  // Where a wave's crest runs, at the ends and middles of the mesh blocks. Kept for the frame: each wave needs its own and both neighbours'.
  // For visible() alone. Kept for AGO seconds, three frames or so: visible() leaves room for how far crests and water get in that time.
  crests(i, t, zc, inner) {
    const K = this.crestCache ||= { rows: new Map(), spare: [] }, n = 2 * GROUPS + 1; if (!(Math.abs(t - K.t) <= AGO) || K.zc !== zc || K.inner !== inner || K.field !== this.field || K.set !== this.field.s) { K.t = t; K.zc = zc; K.inner = inner; K.field = this.field; K.set = this.field.s; for (const a of K.rows.values()) K.spare.push(a); K.rows.clear(); K.z ||= new Float64Array(n); for (let q = 0; q < n; q++) { K.z[q] = S.rowZ(q / GROUPS - 1, zc, inner); } }
    let a = K.rows.get(i); if (!a) { K.rows.set(i, a = K.spare.pop() || new Float64Array(3 * n)); const w = this.field.wave(i), o = this.crestTmp ||= {}; for (let q = 0; q < n; q++) { a[q] = this.field.crestAt(w, K.z[q], t, o); a[n + q] = o.te; a[2 * n + q] = o.away; } } return a; // and there: clock, and how far the water away from the crest is from its place
  }
  // How far each part of the section (CUTS) reaches from the crest, in L, in every slice: least and most of both sections in use, with a margin for blends beyond them.
  spans() {
    const F = this.field, id = F.ia + ',' + F.ib; if (this.spansOf === id) return this.spanData; this.spansOf = id; const D = F.atlas.data, S = F.atlas.stride, N = CUTS.length - 1, o = this.spanData = new Float32Array(ROWS * N * 2);
    for (let r = 0, k = 0; r < ROWS; r++) for (let p = 0; p < N; p++, k += 2) { let lo = 1e9, hi = -1e9; for (let c = Math.max(0, CUTS[p]), e = Math.min(COLS - 1, CUTS[p + 1]); c <= e; c++) { const i = (r * WIDTH + c) * CH, a = D[F.ia * S + i], b = D[F.ib * S + i], m = 0.2 * Math.abs(a - b); lo = Math.min(lo, a - m, b - m); hi = Math.max(hi, a + m, b + m); } o[k] = lo; o[k + 1] = hi; } o.lo = Math.min(...o); o.hi = Math.max(...o); return o;
  }
  // Runs of indices for the parts of the alongshore blocks whose bounding box can touch the view, and the rows they need (runs.rows).
  visible(wv, m, t, vp, zc, inner, last, first) {
    const F = this.field, L = wv.L, N = CUTS.length - 1, n = 2 * GROUPS + 1, up = 1.25 * L + F.R.top + (F.billows ? F.billows.size * L : 0), dn = -0.35 * L - F.R.top, runs = [], C = this.crests(wv.i, t, zc, inner), A = this.crests(wv.i - 1, t, zc, inner), B = this.crests(wv.i + 1, t, zc, inner), Z = this.crestCache.z, X = this.spans(), G = m.groups, seen = new Uint8Array(GROUPS);
    const late = 0.4 + AGO / wv.tu, slack = 0.35 * L + F.R.top + (F.billows ? F.billows.size * L : 0) + 4 * F.C * AGO, B9 = this.blocks ||= Array.from({ length: GROUPS }, () => ({ lo: new Float64Array(N), hi: new Float64Array(N) }));
    for (let i = 0; i < GROUPS; i++) { const b = B9[i], q0 = 2 * i, c0 = C[q0], c1 = C[q0 + 1], c2 = C[q0 + 2]; let r = 1e9, f = -1e9, t0 = 1e9, t1 = -1e9, a0 = 0, a1 = 0, r1 = -1e9, f0 = 1e9; // what all parts of a block share
      for (let q = q0; q < q0 + 3; q++) { const b = 0.5 * (C[q] + B[q]), a = 0.5 * (C[q] + A[q]); r = Math.min(r, b); r1 = Math.max(r1, b); f = Math.max(f, a); f0 = Math.min(f0, a); t0 = Math.min(t0, C[n + q]); t1 = Math.max(t1, C[n + q]); a0 = Math.min(a0, C[2 * n + q]); a1 = Math.max(a1, C[2 * n + q]); }
      b.torn = t1 > -0.3 - late && t0 < wv.td + 0.3 + late; b.r = r; b.r1 = r1; b.f = f; b.f0 = f0; b.a0 = a0; b.a1 = a1; b.pad = slack + Math.abs(c0 + c2 - 2 * c1); b.c = Math.min(c0, c1, c2); b.d = Math.max(c0, c1, c2); // First the whole block, as far as any moment of the section could reach: most of the wave is beside the picture, and then its parts need no look.
      { const sea = last ? Math.min(r, b.c) - S.SEA : r, x0 = Math.min(b.c + L * X.lo + a0, f0, sea) - b.pad, x1 = Math.max(b.d + L * X.hi + a1 + b.pad, r1 + b.pad, (first ? f + 9000 : f) + 1.5 * L + F.C * AGO); if (b.out = !this.boxes && !!beyond(vp, x0, x1, dn, up, Z[q0], Z[q0 + 2])) continue; }
      const { lo, hi } = b; lo.fill(1e9); hi.fill(-1e9);
      for (let k = Math.max(0, Math.floor(rowOf(t0 - late, wv.td))), e = Math.min(ROWS - 1, Math.ceil(rowOf(t1 + late, wv.td))); k <= e; k++) for (let p = 0, o = k * N * 2; p < N; p++, o += 2) { if (X[o] < lo[p]) lo[p] = X[o]; if (X[o + 1] > hi[p]) hi[p] = X[o + 1]; } }
    const open = [null, null]; // the runs that may still grow: of rims, and of the rest
    for (let i = 0; i < GROUPS; i++) {
      for (let p = 0; p < N; p++) { if (B9[i].out) continue; const g = G[i].parts[p], z0 = Z[2 * i], z1 = Z[2 * i + 2], b = B9[i], { r, r1, f, f0, pad } = b, lo = b.lo[p], hi = b.hi[p];
        let x0 = b.c + L * lo + b.a0 - pad, x1 = b.d + L * hi + b.a1 + pad; if (p < 2) { x0 = Math.max(x0, r - pad); x1 = Math.max(x1, r1 + pad); } if (p > N - 3) { x0 = Math.min(x0, f0 - pad); x1 = Math.min(x1, f + pad); } // no strip leaves its share of the water
        if (!p) x0 = (last ? Math.min(r, b.c) - S.SEA : r) - pad; if (p === N - 1) x1 = (first ? f + 9000 : f) + 1.5 * L + F.C * AGO;
        const out = beyond(vp, x0, x1, dn, up, z0, z1), near = nearest;
        if (this.boxes) this.boxes.push([x0, dn, z0, x1, up, z1, !out]); // debug hook: src/debug.js shows them
        if (out) continue; seen[i] = 1; const rim = p === RIM && b.torn, run = open.find(r => r && r.rim === rim && r.start + r.n === g.start); if (run) { run.n += g.n; run.near = Math.min(run.near, near); } else runs.push(open[+(p === RIM)] = { start: g.start, n: g.n, rim, near }); } } runs.sort((a, b) => a.near - b.near);
    runs.rows = []; for (let i = 0; i < GROUPS; i++) if (seen[i]) { if (seen[i - 1]) runs.rows.at(-1)[1] = G[i].r1; else runs.rows.push([G[i].r0, G[i].r1]); } return runs;
  }
  // Alongshore cells where one kind of spray can be in the air. Times are in units of the wave's own clock, matching SPRAY_VS.
  sprayRuns(wv, t, from, to, cells) {
    const F = this.field, runs = []; let run = null, had = edges.get(wv), K = had?.[cells]; if (!K || K.F !== F || K.C !== F.C) { // the places stand still: how far out the wave breaks there (xr) and how far past the end of the reef it is (open) stay
      K = { F, C: F.C, xr: new Float64Array(2 * cells + 1), open: new Float64Array(2 * cells + 1) }; for (let q = 0; q <= 2 * cells; q++) { const k = F.place(wv, wv.zp + wv.reach * 1.05 * (2 * (q / 2) / cells - 1)); K.xr[q] = k.xr; K.open[q] = k.open; } if (had) had[cells] = K; else edges.set(wv, { [cells]: K }); }
    const { xr, open } = K, C = F.C, tau = q => (t - wv.T - xr[q] / C) / wv.tu; let a = tau(0);
    for (let c = 0; c < cells; c++) { const q = 2 * c, m = tau(q + 1), d = tau(q + 2), lo = Math.min(a, m, d) - 0.3, hi = Math.max(a, m, d) + 0.3, op = Math.min(open[q], open[q + 1], open[q + 2]); a = d; if (hi < from || lo > to || op > 0.44) run = null; else if (run) run[1]++; else runs.push(run = [c, 1]); }
    return runs;
  }
  // A key of src/places.js shows open water: field is then an OpenSea, which answers contact(), contactMany(), water() and the rest as a WaveField does.
  setBreak(key, settings) { if (OPEN[key]) { this.openField ||= new OpenSea(key, settings); this.field = this.openField.set(key, settings); if (key !== this.envKey) { this.envKey = key; this.envDirty = true; this.useFloor(); } return; } this.field = this.waves; this.field.set(key, settings); if (this.q.near > 1 && this.fineNow !== (this.field.def.fine || 0)) this.setQuality(this.q); // a break with columns of its own in the near mesh: `fine` in breaks.js
    if (key !== this.envKey) { this.envKey = key; this.envDirty = true; this.useFloor(); } }
  setSky(o) { this.skyOver = { ...(this.skyOver || {}), ...o }; this.envDirty = true; }
  lighting() {
    this.exposure = 0.92 * lightOf(this.hour); // a camera opens up for a low sun
    const s = { ...this.field.def.sky, ...(this.hour && skyAt(this.field.key, this.field.def.sky, this.hour)), ...(this.skyOver || {}) }, el = s.sunEl * Math.PI / 180, az = s.sunAz * Math.PI / 180, low = Math.exp(-s.sunEl / 9), warm = [1, 1 - 0.32 * low, 1 - 0.62 * low];
    this.L = { sun: [Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)], sunCol: s.sun.map((v, i) => v * warm[i] * (1.75 - 0.55 * low) * (1 - 0.35 * Math.max(0, s.haze - 0.5))), zen: s.zenith, hor: s.horizon.map((v, i) => v * (1 - low * [0, 0.10, 0.28][i])), dim: s.dim, p: [s.haze, s.cloud, { tahiti: 1, oahu: 2, pillar: 3, farol: 4 }[s.land] || 0] };
    this.L.air = airLight(this.L); // the light of the sky for spray and mist
    // The outside of a landed curtain faces the shore and a little up. Half of what falls on it goes on into the tube, white water being what it is, less what 0.3 wave lengths of water take from each colour: more than the sheet's own thickness, as it is crossed aslant and again by what the foam throws back (by eye).
    { const L = this.L, F = this.field, on = Math.max(0, 0.82 * L.sun[0] + 0.57 * L.sun[1]), shut = L.shut = L.hor.map((v, i) => 0.42 * (0.55 * v + 0.45 * L.zen[i])), out = L.out = shut.map((v, i) => v + 0.44 * L.sunCol[i] * on); L.pass = F.def.water.absorb.map(a => Math.exp(-a * 0.3 * F.def.scale)); L.thru = out.map((v, i) => v * L.pass[i]); }
    this.lit = this.L;
  }
  // L is the light of the place, which only changes with it. lit is that light as it is now where he is, behind whatever cloud is before the sun: for the spray, the splash and the people about. He and his board are dimmed in src/play/sea.js. Sea and land have their own shade, place by place.
  underClouds() { const L = this.L, k = this.skyMap.lit, d = this.dimmed?.of === L ? this.dimmed : this.dimmed = { ...L, of: L, sunCol: [0, 0, 0], out: [0, 0, 0], thru: [0, 0, 0] }; for (let i = 0; i < 3; i++) { d.sunCol[i] = L.sunCol[i] * k; d.out[i] = L.shut[i] + (L.out[i] - L.shut[i]) * k; d.thru[i] = d.out[i] * L.pass[i]; } this.lit = d; }
  // How much of the sun's light the clouds let through to the place x, z, in the moment last drawn: 1 in the open, 0.35 under a thick one, 1 everywhere under a closed sky. For the shaders: sunAt() in src/clouds.glsl.js.
  sunAt(x, z) { return this.skyMap ? this.skyMap.sunAt(x, z) : 1; }
  farSea(u, cam) { this.gl.uniform1f(u.uFarSun, 1 - this.skyMap.dark * this.skyMap.mean); const w = this.field.def.water; this.gl.uniform3fv(u.uDeep, w.deep); this.gl.uniform3fv(u.uScat, w.scatter); this.gl.uniform1f(u.uFar, cam.eye[1]); }
  // seen: for what shows the sky itself, in the picture and mirrored (sky, clouds, uEnv). A break's sky.dim makes that darker than the light it sheds, as in an exposure for the shade, where the white water is the brightest thing.
  // src/stand.js. dx, dz: from where the shader counts, on open water
  standing(u, dx = 0, dz = 0) { if (!u.uStand) return; const A = this.stands || NONE, B = this.standAt ||= new Float32Array(A.length); for (let i = 0; i < A.length; i += 4) { B.set(A.subarray(i, i + 3), i); B[i + 3] = A[i + 3] + A[i] * dx + A[i + 2] * dz; } this.gl.uniform4fv(u.uStand, B); }
  sky(u, t, seen) { const gl = this.gl, L = this.L, d = seen && L.dim, k = v => d ? v.map((x, i) => x * d[i]) : v; gl.uniform3fv(u.uSun, L.sun); gl.uniform3fv(u.uSunCol, k(L.sunCol)); gl.uniform3fv(u.uZen, k(L.zen)); gl.uniform3fv(u.uHor, k(L.hor)); if (u.uHorS) { const s = v => L.dim ? v.map((x, i) => x * L.dim[i]) : v; gl.uniform3fv(u.uSunColS, s(L.sunCol)); gl.uniform3fv(u.uZenS, s(L.zen)); gl.uniform3fv(u.uHorS, s(L.hor)); } if (u.uSkyP) gl.uniform4f(u.uSkyP, ...L.p, t); }
  waveUniforms(u, w, t) { const gl = this.gl, F = this.field, [a, b, c, d] = this.waveData ||= Array.from({ length: 4 }, () => new Float32Array(12)); for (let k = 0, i = 0; k < 3; k++, i += 4) { const q = k === 1 ? w : F.wave(w.i + k - 1); a[i] = t - q.T; a[i + 1] = q.L; a[i + 2] = q.tu; a[i + 3] = q.zp; b[i] = q.m; b[i + 1] = q.seed; b[i + 2] = q.td; b[i + 3] = q.i; c[i] = q.tan; c[i + 1] = q.dx; c[i + 2] = q.limit; c[i + 3] = q.fast; d[i] = q.dir; d[i + 1] = q.reach; d[i + 2] = q.after; d[i + 3] = q.wedge; } gl.uniform4fv(u.uW, a); gl.uniform4fv(u.uV, b); lineupWave(gl, u, [F.wave(w.i - 1), w, F.wave(w.i + 1)]); if (u.uSh) { const H = w.shelf; gl.uniform4fv(u.uSh, H ? [H.A, H.z0, H.l0, H.half, H.m, H.tread, H.riser, 0] : new Float32Array(8)); } gl.uniform4fv(u.uKind, c); gl.uniform4fv(u.uRide, d); const { lo, hi } = F.atlas.info, Q = new Float32Array(16); for (let i = 0; i < 4; i++) { Q[i] = lo[i]; Q[4 + i] = (hi[i] - lo[i]) / 65535; Q[8 + i] = lo[4 + i]; Q[12 + i] = (hi[4 + i] - lo[4 + i]) / 65535; } gl.uniform4fv(u.uQ, Q); spillUniforms(gl, u, F, w, t, this.focusZ); }
  breakUniforms(u, t) { this.sections(); const gl = this.gl, F = this.field, b = F.def; gl.uniform4f(u.uB0, b.lead ? b.lead[0] : 0, b.back, b.peakWidth, b.lead ? b.dir / b.lead[1] ** 2 : 0); if (u.uVeil) gl.uniform1f(u.uVeil, (b.veil || 0) * veilOf(F)); gl.uniform4f(u.uB1, F.air.on, b.channel, b.wrap, F.C); const S = F.surge; gl.uniform4f(u.uB4, S.hold, S.rate, S.on ? S.last : b.lies ? -1 : 0, S.edge); if (S.on) gl.uniform3f(u.uB6, S.e0, S.ea, S.eb); gl.uniform4f(u.uB5, ...(b.beach || [0, 0, 0]), (b.onward || 0) / b.scale); gl.uniform3f(u.uJt, ...(b.jetty || [0, 0, 0])); gl.uniform3fv(u.uLe, b.ledge || FLAT); if (u.uSl) { const s = b.slab; gl.uniform4f(u.uSl, s ? s.foam : 0, s ? s.torn : 0, s ? s.streaks : 0, s ? s.dark : 0); } gl.uniform4f(u.uB2, b.wedge || 0, (b.wedgeWidth || 1) * (b.feathers ? -1 : 1), b.spill || 0, b.trail || 0); lineupUniforms(gl, u, F.lineup); if (u.uBw) gl.uniform3f(u.uBw, F.billows ? F.billows.size : 0, F.billows ? F.billows.cell : 1, F.billows ? F.billows.roll || 0 : 0); if (u.uBx) { const q = lively(F.billows); gl.uniform3f(u.uBx, q[0], q[1], q[2]); gl.uniform2f(u.uBy, q[3], q[4]); } if (u.uRx) this.bumpUniforms(u, t); }
  // Phases are worked out here, in double precision, so the bumps stay smooth however long the page has been open.
  bumpUniforms(u, t) {
    const gl = this.gl, R = this.field.R, P = phases(R, t), q = this.bumpData ||= Array.from({ length: 4 }, () => new Float32Array(8)), B = new Float32Array(8); R.w.forEach((m, i) => { q[0][i] = m.kx; q[1][i] = m.kz; q[2][i] = m.a; q[3][i] = P[i]; }); R.boils.forEach((b, i) => B.set([b[0], b[1], b[2], pulse(b, t)], i * 4));
    [u.uRx, u.uRz, u.uRa, u.uRp].forEach((l, i) => gl.uniform4fv(l, q[i])); gl.uniform4f(u.uRg, R.S, R.X, R.face, R.ripple); gl.uniform1f(u.uRb, R.limit); gl.uniform4fv(u.uBo, B); armUniforms(gl, u, R.arms, t); kelpUniform(gl, u, this.field.key); this.reliefUniforms(u, t); if (u.uRr) gl.uniform4f(u.uRr, R.cos / TILE.size, R.sin / TILE.size, TILE.drift * t / TILE.size % 256, 2 * ripples().top * TILE.size);
  }
  reliefUniforms(u, t) { if (!u.uRl) return; const gl = this.gl, Q = slides(this.field.R.relief, t), [A, B] = Q.L, U = 11; gl.uniform4fv(u.uRl, [A.a, A.b, A.c, A.d, B.a, B.b, B.c, B.d]); gl.uniform4f(u.uRs, Q.slide[0], Q.slide[1], Q.H, seat().mean); gl.uniform4f(u.uRph, ...Q.p); if (u.uRc) gl.uniform4f(u.uRc, A.topL, A.topZ, B.topL, B.topZ); if (u.uRq) gl.uniform3f(u.uRq, Q.calm, 1 / Q.fine, Math.log2(Q.fine)); if (u.uRel) { gl.activeTexture(gl.TEXTURE0 + U); gl.bindTexture(gl.TEXTURE_2D, this.tex.relief); gl.uniform1i(u.uRel, U); } } // needs the program in use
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
  // The water over the eye. It jumps where the edge of a fold of the wave passes overhead, but light comes from all sides: so it goes over in a third of a second, except at a cut.
  dive(t, cam) { const w = this.field.water(...cam.eye, t, DIVE), E = this.dived ||= { t: NaN, y: 0, eye: [0, 0, 0] }, dt = t - E.t, y = Math.max(0, w.depth || 0); this.under = !w.air && !cam.dry; E.y = this.under && dt >= 0 && dt < 0.25 && Math.hypot(...cam.eye.map((v, i) => v - E.eye[i])) < 2 ? E.y + (y - E.y) * (1 - Math.exp(-dt * 7)) : y; E.t = this.under ? t : NaN; E.eye = [...cam.eye]; return E.y; }
  underPrograms() {
    if (this.programs.ceil) return; const G = this.programs; G.ceil = this.program(S.WATER_VS, U.CEIL_FS, ['aG']); G.murk = this.program(S.SKY_VS, U.MURK_FS, ['aP']); G.bed = this.program(U.BED_VS, U.BED_FS, ['aG']); G.bubble = this.program(U.BUBBLE_VS, U.BUBBLE_FS, ['aQ']);
    const m = U.patchMesh(); this.patch = { n: m.n, vao: this.vao([[0, m.v, 3]], m.index) };
  }
  // A camera opens up in the dark: 60% of the loss that down() in src/under.js works out is made good, so it still gets darker when a wave goes over.
  sea(P, t, cam, vp, deep) { const gl = this.gl, u = P.u, w = this.field.def.water; gl.useProgram(P.p); this.sky(u, t); gl.uniform3fv(u.uSunCol, this.lit.sunCol); gl.uniform1f(u.uExp, this.exposure * Math.exp(0.6 * (w.absorb[1] + w.murk) * 7.2 * (1 - Math.exp(-Math.max(0, deep) / 6)))); gl.uniform3fv(u.uEye, cam.eye); gl.uniform3fv(u.uDeep, w.deep); gl.uniform3fv(u.uScat, w.scatter); gl.uniform3fv(u.uAbs, w.absorb); gl.uniform4f(u.uSea, w.murk, deep, t, this.field.L); if (vp) gl.uniformMatrix4fv(u.uVP, false, vp); return u; }
  flatWater() { const T = this.tabled; return this.programs[T ? 'flat' : 'flatAlone'] ||= this.program(T ? S.WATER_ROWS : S.WATER_VS, S.FLAT_FS, ['aG']); }
  get skin() { return this.seaSkin ||= new SeaSkin(this); } // what the wind does to the surface: src/skin.js
  renderOpen(t, cam, t0, q) {
    { const i = this.due.findIndex(f => f.open); if (i >= 0) this.due.splice(i, 1)[0](t, cam); } // as in render(), without the land's
    const gl = this.gl, W = this.canvas.width, H = this.canvas.height, proj = perspective(cam.fov * Math.PI / 180, W / H, cam.near || 0.12, 1.43 * farOf(cam.eye[1])), at = o => mul(proj, lookAt(cam.eye.map((v, i) => v - o[i]), cam.target.map((v, i) => v - o[i]), cam.roll || 0)), vp = this.vp = at([0, 0, 0]), d = cam.target.map((v, i) => v - cam.eye[i]), inv = invert(mul(proj, lookAt([0, 0, 0], d, cam.roll || 0))); this.cam = cam; this.shownT = t; this.under = false; this.drawn = [];
    const only = this.only || {}, sky = () => { const K = this.programs.sky; gl.useProgram(K.p); this.bind(K, [['uEnv', this.env.t], ['uClouds', this.skyMap.now.t], ['uCloudsOld', (this.skyMap.next || this.skyMap.now).t]]); this.skyMap.use(K.u); this.sky(K.u, t, true); this.farSea(K.u, cam); gl.uniform1f(K.u.uExp, this.exposure); gl.uniformMatrix4fv(K.u.uInv, false, inv); gl.bindVertexArray(this.tri); gl.drawArrays(gl.TRIANGLES, 0, 3); }, first = !only.noSky && !only.noWater && cam.eye[1] > HIGH, tris = only.noWater ? (gl.bindFramebuffer(gl.FRAMEBUFFER, null), gl.viewport(0, 0, W, H), gl.clear(gl.DEPTH_BUFFER_BIT), 0) : (this.openView ||= new OpenView(this)).frame(t, cam, at, first && sky); this.lap('submit');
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
  // The sky, and the land that stands against it, for the water to reflect
  *envSteps(r, land) { const gl = this.gl, P = this.programs.env; gl.useProgram(P.p); this.sky(P.u, 0, true); this.pass(P, r); if (land) { yield; this.coast.reflect(r, land); } gl.bindTexture(gl.TEXTURE_2D, r.t); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
  render(t, cam) {
    const only = this.only || {}; this.lap(); this.stands = null; for (const x of this.extras) x.hides?.(this);
    const gl = this.gl, F = this.field, b = F.def, t0 = performance.now(); let q = null; this.gradeWater(); this.gradeTiles();
    this.sections(); // before the first draw: phone GPUs dislike a texture changing between draws of one frame
    const back = Math.min(F.before, WAVES - 3), waves = F.open ? [] : F.active(t, back, Math.max(2, Math.min(6, WAVES - back))).sort((a, c) => a.i - c.i); this.lap('sections');
    if (this.timer && this.queries.length < 6) { q = gl.createQuery(); gl.beginQuery(this.timer.TIME_ELAPSED_EXT, q); }
    const newSky = this.envDirty;
    if (this.envDirty) { this.lighting(); const r = this.coast?.takeEnv(); if (r) { gl.deleteTexture(this.env.t); gl.deleteFramebuffer(this.env.f); this.env = r; } else finish(this.envSteps(this.env ||= this.target(512, 256, true, true), this.coast)); this.envDirty = false; }
    this.skyMap ||= new SkyMap(this); if (newSky) { const lit = JSON.stringify(this.L); if (lit !== this.skyMap.of) { this.skyMap.of = lit; this.skyMap.dirty = true; } } /* new land is no new light */ this.skyMap.step(t, cam.eye, cam.target[0], this.focusZ); this.underClouds();
    this.stepWake(); if (F.open) return this.renderOpen(t, cam, t0, q);
    const W = this.canvas.width, H = this.canvas.height; if (!only.flat && !only.noWater) this.skin.draw(t, cam, W / H, gustOf(F), F.caps ||= shoreCaps(F)); // gusts and whitecaps
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
    const proj = perspective(cam.fov * Math.PI / 180, W / H, cam.near || 0.12, Math.max(6e4, 5e4 + Math.hypot(...cam.eye))), view = lookAt(cam.eye, cam.target, cam.roll || 0), vp = mul(proj, view), inv = invert(mul(proj, lookAt([0, 0, 0], [cam.target[0] - cam.eye[0], cam.target[1] - cam.eye[1], cam.target[2] - cam.eye[2]], cam.roll || 0))); this.vp = vp; this.cam = cam; this.shownT = t;
    const deep = this.dive(t, cam);
    /* a small wave on a long reef: its rows stay close enough together for its lumps */ const inner = Math.max(Math.min(b.reach * 1.25, 36 * F.L), 10 * F.L), dz = inner * S.GRID[0] * this.meshes[0].step, zc = Math.round(Math.max(-F.span, Math.min(F.span, this.focusZ)) / dz) * dz; // whole rows, so the mesh does not swim through the foam as the view moves
    const spray = []; this.drawn = []; this.lap();
    if (!only.noWater) seek(F, waves, t, this.focusZ); // spills: a few steps ahead
    if (!only.noWater) waves.forEach((wv, k) => {
      const span = spanOf(F, wv), since = (t - wv.T - span.first) / wv.tu, done = (t - wv.T - span.last) / wv.tu; const hot = since > -3 && done < wv.td + 8.5, // full detail until the billows have flattened (old in WATER_VS)
        m = this.meshes[hot ? 0 : since > -9 && done < 26 ? 1 : 2]; if (since > (b.veil ? -1.8 : -0.6) && done < 12) spray.push(wv);
      const runs = this.visible(wv, m, t, this.cullVp || vp, zc, inner, k === waves.length - 1, k === 0); this.drawn.push({ wv, m, runs, grid: [zc, inner, m.step, b.foamLife], outer: [k === waves.length - 1 ? 1 : 0, k === 0 ? 1 : 0] }); /* debug hook: all that a second pass over the same mesh needs */ this.lap('visibility');
    });
    const jobs = this.sprayOn && !only.noSpray && !this.paint && !this.under ? this.sprayJobs(spray, t) : [];
    const rows = this.tabled && !this.under && !only.noWater, grains = this.rows && jobs.length; if (rows) this.fillRows(this.drawn, t, zc, inner); if (grains) this.fillGrains(jobs, spray.length, t, view, cam); const drift = grains && (this.drift || !this.warmed) && fillDrift(this, jobs, t, vp, view, W, H); if (rows || grains) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); this.lap('submit'); }
    const solid = () => { gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); }; let tris = 0; solid(); gl.clear(gl.DEPTH_BUFFER_BIT); if (!this.under && this.due.length) { this.due.shift()(t, cam); solid(); } // one first use a frame: src/ready.js
    if (this.under) { this.underPrograms(); const P = this.programs.bed, u = this.sea(P, t, cam, vp, deep), [x, z] = U.patchAt(cam.eye); this.bind(P, [['uDet', this.tex.detail], ['uFoam', this.tex.foam]]); bindFloor(gl, u, this.ground, this.floorTex, 8); gl.uniform2f(u.uPatch, x, z); gl.bindVertexArray(this.patch.vao); gl.drawElements(gl.TRIANGLES, this.patch.n, gl.UNSIGNED_SHORT, 0); tris += this.patch.n / 3; }
    // Land and water hide each other. From the beach the land comes first; from over the sea the water does, for most of the ground lies under it or behind a wave, and one pixel of ground costs as many reads as one of water.
    const land = () => { if (!this.under && !only.noLand && !only.noWater) tris += this.drawLand(t, cam, vp) + (!this.cuts.has('hills') && this.coast?.draw(t, cam, vp) || 0); }, afloat = !!this.ground && this.ground.height(cam.eye[0], cam.eye[2]) < 0; if (!afloat) land();
    // water strips
    const P = only.flat ? this.flatWater() : this.under ? this.programs.ceil : this.programs.water, plain = this.under || only.flat || !b.fringe, w = b.water, use = P => { const u = P.u; gl.useProgram(P.p); if (this.under && !only.flat) this.sea(P, t, cam, vp, deep);
    this.bind(P, [['uA0', this.tex.a0, 1], ['uDet', this.tex.detail], ['uFoam', this.tex.foam], ['uBil', this.tex.billow], ['uEnv', this.env.t], ['uWake', this.wake[0].t], ['uRip', this.tex.ripple]]);
    if (u.uRows) { gl.activeTexture(gl.TEXTURE0 + 17); gl.bindTexture(gl.TEXTURE_2D, this.rows.t); gl.uniform1i(u.uRows, 17); }
    gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3fv(u.uEye, cam.eye); this.breakUniforms(u, t); this.sky(u, t); this.standing(u); this.skyMap.cast(u); if (this.under) gl.uniform3fv(u.uSunCol, this.lit.sunCol); /* the clouds' shade, as sea() has it for the water behind and the bottom: sky() put the full sun back, and a straight line showed where they meet */ else gl.uniform1f(u.uExp, this.exposure);
    gl.uniform3fv(u.uDeep, w.deep); gl.uniform3fv(u.uScat, w.scatter); gl.uniform3fv(u.uAbs, w.absorb); gl.uniform4f(u.uM, w.murk, b.swash, F.L, F.s.wind); gl.uniform4f(u.uT, t, this.L.p[0], this.paint, b.plume && !b.slab ? 1 : 0); if (u.uDisc) { const q = Math.min(1, Math.max(0, (this.L.p[1] - 0.5) / 0.22)); gl.uniform1f(u.uDisc, (1 - 0.97 * q * q * (3 - 2 * q)) * Math.exp(-7 * this.skyMap.veil)); /* as the disc is drawn in SKY_FS */ } if (u.uCurtain) gl.uniform1f(u.uCurtain, b.curtain || 0); if (!only.flat && !this.under) { bindFloor(gl, u, this.ground, this.floorTex, 8); gl.uniform1f(u.uDeepX, this.deepX); this.skin.bind(u, 12); gl.uniform4f(u.uSk, F.air.kn * 0.514444, ...F.caps.thin.rule); } if (u.uThru) { gl.uniform3fv(u.uOut, this.lit.out); gl.uniform4f(u.uThru, ...this.lit.thru, b.glass || 0); } if (u.uFr) { /* torn lip */ const r = this.under || !b.fringe ? [0, 1, 0] : b.fringe; gl.uniform4f(u.uFr, ...r, this.samples > 1 ? 1 : 0); } gl.uniform4f(u.uWk, this.wakeOrigin[0], this.wakeOrigin[1], 1 / this.wakeSize, this.wakeOn ? 1 : 0); return u; };
    // The torn rims come last, with a program of their own: one that can throw pixels away makes the chips of phones work out every sheet of water behind the one that is seen. Only the blocks whose lip is in the air have a rim, each by its own clock (visible() above): one time limit for the whole wave left the last sections with a clean hem, like cloth.
    const rims = [], strip = (u, { wv, runs, m, grid, outer }, k, take) => { if (!runs.some(take)) return; if (u.uRow) gl.uniform1i(u.uRow, k * S.ROW_TEXELS); this.waveUniforms(u, wv, t); gl.uniform4f(u.uGrid, ...grid); gl.uniform2f(u.uOuter, ...outer); gl.bindVertexArray(m.vao); for (const r of runs) if (take(r)) { gl.drawElements(gl.TRIANGLES, r.n, gl.UNSIGNED_INT, r.start * 4); tris += r.n / 3; } this.lap('submit'); };
    const whole = !plain && this.cuts.has('rim'); if (whole && this.samples > 1) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    if (!only.noWater) { const u = use(P); this.drawn.forEach((d, k) => { const torn = !plain && !whole && d.runs.some(r => r.rim); if (torn) rims.push([d, k]); strip(u, d, k, torn ? r => !r.rim : () => true); }); }
    if (rims.length) { const u = use(this.programs.rim); if (this.samples > 1) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); for (const [d, k] of rims) strip(u, d, k, r => r.rim); }
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); if (afloat) land(); // sky behind everything
    const K = this.programs.sky; if (this.under) { const M = this.programs.murk, u = this.sea(M, t, cam, null, deep); this.bind(M, [['uFoam', this.tex.foam]]); gl.uniformMatrix4fv(u.uInv, false, inv); gl.bindVertexArray(this.tri); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    else if (!only.noSky) { gl.useProgram(K.p); this.bind(K, [['uEnv', this.env.t], ['uClouds', this.skyMap.now.t], ['uCloudsOld', (this.skyMap.next || this.skyMap.now).t]]); this.skyMap.use(K.u); this.sky(K.u, t, true); this.farSea(K.u, cam); gl.uniform1f(K.u.uExp, this.exposure); gl.uniformMatrix4fv(K.u.uInv, false, inv); gl.bindVertexArray(this.tri); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    let parts = 0; this.lap('submit');
    if (this.under && this.sprayOn && !only.noSpray) { const R = this.programs.bubble, r = this.sea(R, t, cam, vp, deep), z0 = Math.max(-b.reach, cam.eye[2] - 36), z1 = Math.min(b.reach, cam.eye[2] + 36); this.breakUniforms(r, t); this.bind(R, [['uA0', this.tex.a0, 1], ['uFoam', this.tex.foam]]); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.uniformMatrix4fv(r.uInv, false, inv); gl.uniform2f(r.uView, W, H); gl.uniform3f(r.uRight, view[0], view[4], view[8]); gl.uniform3f(r.uUp, view[1], view[5], view[9]); gl.uniform4f(r.uP, z0, z1, -this.ground.height(cam.eye[0], cam.eye[2]), 0); gl.bindVertexArray(this.quad);
      if (z1 > z0) for (const wv of spray) { this.waveUniforms(r, wv, t); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, U.BUBBLE_COUNT); parts += U.BUBBLE_COUNT; } gl.depthMask(true); gl.disable(gl.BLEND); }
    else if (this.sprayOn && !only.noSpray && !this.paint) { const R = this.programs.spray, r = R.u; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); if (!this.cuts.has('mist')) tris += drawPlume(this, waves, t, vp, cam); /* the bank of spray over Nazare's crest */ if (drift) drawDrift(this, drift, vp); gl.useProgram(R.p); this.bind(R, [['uA0', this.tex.a0, 1], ['uFoam', this.tex.foam]]); gl.uniform3fv(r.uSunCol, this.lit.sunCol); gl.uniform3fv(r.uZen, this.L.air.zen); gl.uniform3fv(r.uHor, this.L.air.hor); gl.uniform1f(r.uExp, this.exposure); gl.uniformMatrix4fv(r.uVP, false, vp);
      const table = !!r.uG0; let at = null; if (table && jobs.length) { this.bind(R, [['uFoam', this.tex.foam], ...this.grains.t.map((x, i) => ['uG' + i, x])]); gl.uniform3f(r.uRight, view[0], view[4], view[8]); gl.uniform3f(r.uUp, view[1], view[5], view[9]); } else if (jobs.length) this.sprayUniforms(r, t, view, cam);
      gl.bindVertexArray(this.quad); for (const J of jobs) { if (J.sel === 0.2) continue; if (!table && J.wv !== at) this.sprayWave(r, at = J.wv, t); for (const [c, n] of J.runs) { if (table) { gl.uniform1f(r.uL, J.wv.L); gl.uniform4i(r.uAt, J.x, J.y, c, J.per); } else gl.uniform4f(r.uK, J.first + c * J.per, c, J.per, J.sel); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n * J.per); parts += n * J.per; } }
      if (!this.cuts.has('mist')) tris += drawVeil(this, spray, t, vp, cam); if (!this.cuts.has('burst') && this.programs.crowd) parts += drawCrowd(this, spray, t, vp, view, cam); if (!this.cuts.has('spit') && this.programs.mist) parts += drawMist(this, t, vp, view, cam); /* the veil and the spit: docs/SPIT.md */ gl.depthMask(true); gl.disable(gl.BLEND); }
    this.finish(t, cam, vp, q, { tris, particles: parts, mist: this.mistCover || 0, t0, waves: waves.length });
  }
}
