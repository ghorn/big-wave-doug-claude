// WebGL2 renderer. One strip per wave, drawn from a static grid; the vertex shader evaluates the wave.
import { WaveField, G } from './field.js';
import { COLS, WIDTH, ROWS, LM } from './layout.js';
import * as S from './shaders.js';
import { mul, invert, perspective, lookAt } from './math.js';
const BASE = 22, REAR = 21, FRONT = 13;
export const QUALITY = {
  high: { rows: 420, near: 1, spray: 15000, dpr: 2 }, medium: { rows: 300, near: 1, spray: 8000, dpr: 1.5 }, low: { rows: 200, near: 2, spray: 3500, dpr: 1 },
};
export class WaveEngine {
  constructor(canvas, atlas, opts = {}) {
    const gl = this.gl = canvas.getContext('webgl2', { antialias: opts.antialias ?? true, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!opts.capture });
    if (!gl) throw new Error('WebGL2 is not available in this browser.');
    this.canvas = canvas; this.atlas = atlas; this.field = new WaveField(atlas, opts.break || 'pipeline', opts.settings);
    this.hdr = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')); this.timer = gl.getExtension('EXT_disjoint_timer_query_webgl2'); this.queries = []; this.gpuMs = null;
    this.debug = 0; this.exposure = 0.92; this.fog = 0; this.stats = {}; this.focusZ = 0; this.sprayOn = true; this.wakeOn = false;
    this.programs = {
      water: this.program(S.WATER_VS, S.WATER_FS, ['aG']), sky: this.program(S.SKY_VS, S.SKY_FS, ['aP']), env: this.program(S.SKY_VS, S.ENV_FS, ['aP']),
      detail: this.program(S.SKY_VS, S.DETAIL_FS, ['aP']), foam: this.program(S.SKY_VS, S.FOAM_FS, ['aP']), spray: this.program(S.SPRAY_VS, S.SPRAY_FS, ['aQ']), wake: this.program(S.SKY_VS, S.WAKE_FS, ['aP']),
    };
    this.tri = this.vao([[0, new Float32Array([-1, -1, 3, -1, -1, 3]), 2]]);
    this.quad = this.vao([[0, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), 2]]);
    this.tex = { a0: this.atlasTex(0), a1: this.atlasTex(4) };
    this.tex.detail = this.bakeTex(512, 512, this.programs.detail); this.tex.foam = this.bakeTex(1024, 1024, this.programs.foam);
    this.wake = [0, 1].map(() => this.target(256, 256, true)); this.wakeHit = [0, 0, 1, 0]; this.wakeOrigin = [0, 0]; this.wakeSize = 60;
    this.setQuality(opts.quality || 'high'); this.setBreak(this.field.key, opts.settings);
  }
  program(vs, fs, attrs, tf) {
    const gl = this.gl, p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error('shader: ' + gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
    attrs.forEach((a, i) => gl.bindAttribLocation(p, i, a)); if (tf) gl.transformFeedbackVaryings(p, tf, gl.SEPARATE_ATTRIBS);
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link: ' + gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i), k = a.name.replace('[0]', ''); u[k] = gl.getUniformLocation(p, a.name); } return { p, u };
  }
  vao(bufs, index) { const gl = this.gl, v = gl.createVertexArray(), made = this.made = [], buf = () => { const o = gl.createBuffer(); made.push(o); return o; }; gl.bindVertexArray(v); for (const [loc, data, n] of bufs) { gl.bindBuffer(gl.ARRAY_BUFFER, buf()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 0, 0); } if (index) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buf()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW); } gl.bindVertexArray(null); return v; }
  atlasTex(ch) {
    const gl = this.gl, n = this.atlas.sections.length, d = new Float32Array(WIDTH * ROWS * n * 4); for (let i = 0; i < WIDTH * ROWS * n; i++) for (let c = 0; c < 4; c++) d[i * 4 + c] = this.atlas.data[i * 8 + ch + c];
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA32F, WIDTH, ROWS, n); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, 0, WIDTH, ROWS, n, gl.RGBA, gl.FLOAT, d);
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, p, gl.NEAREST); this.atlasBytes = (this.atlasBytes || 0) + d.byteLength; return t;
  }
  target(w, h, float, mips) {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); const levels = mips ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1; gl.texStorage2D(gl.TEXTURE_2D, levels, float && this.hdr ? gl.RGBA16F : gl.RGBA8, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return { t, f, w, h };
  }
  bakeTex(w, h, prog) { const gl = this.gl, r = this.target(w, h, false, true); this.pass(prog, r); gl.bindTexture(gl.TEXTURE_2D, r.t); gl.generateMipmap(gl.TEXTURE_2D); const a = gl.getExtension('EXT_texture_filter_anisotropic'); if (a) gl.texParameterf(gl.TEXTURE_2D, a.TEXTURE_MAX_ANISOTROPY_EXT, 8); return r.t; }
  pass(prog, r) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, r ? r.f : null); if (r) gl.viewport(0, 0, r.w, r.h); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.useProgram(prog.p); gl.bindVertexArray(this.tri); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
  setQuality(q) {
    const gl = this.gl, c = this.q = typeof q === 'string' ? { name: q, ...QUALITY[q] } : q; if (this.meshes) this.meshes.forEach(m => { gl.deleteVertexArray(m.vao); m.bufs.forEach(o => gl.deleteBuffer(o)); });
    const mesh = (rows, step) => { const cols = []; for (let i = -REAR; i < 0; i++) cols.push(i); for (let i = 0; i < COLS; i++) if (i % step === 0 || i === COLS - 1) cols.push(i); for (let i = 1; i <= FRONT; i++) cols.push(COLS - 1 + i);
      const n = cols.length, v = new Float32Array(n * rows * 2), ix = new Uint32Array((n - 1) * (rows - 1) * 6); let k = 0; for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) { v[(r * n + i) * 2] = cols[i]; v[(r * n + i) * 2 + 1] = r / (rows - 1) * 2 - 1; }
      for (let r = 0; r < rows - 1; r++) for (let i = 0; i < n - 1; i++) { const a = r * n + i; ix.set([a, a + 1, a + n, a + 1, a + n + 1, a + n], k); k += 6; } return { vao: this.vao([[0, v, 2]], ix), bufs: this.made, n: ix.length, tris: ix.length / 3, verts: n * rows }; };
    this.meshes = [mesh(c.rows, c.near), mesh(c.rows >> 1, 2), mesh(Math.max(60, c.rows >> 2), 5)];
  }
  setBreak(key, settings) { this.field.set(key, settings); this.envDirty = true; }
  setSky(o) { this.skyOver = { ...(this.skyOver || {}), ...o }; this.envDirty = true; }
  lighting() {
    const s = { ...this.field.def.sky, ...(this.skyOver || {}) }, el = s.sunEl * Math.PI / 180, az = s.sunAz * Math.PI / 180, low = Math.exp(-s.sunEl / 9), warm = [1, 1 - 0.32 * low, 1 - 0.62 * low];
    this.L = { sun: [Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)], sunCol: s.sun.map((v, i) => v * warm[i] * (1.75 - 0.55 * low) * (1 - 0.35 * Math.max(0, s.haze - 0.5))), zen: s.zenith, hor: s.horizon.map((v, i) => v * (1 - low * [0, 0.10, 0.28][i])), p: [s.haze, s.cloud, { tahiti: 1, oahu: 2, pillar: 3, farol: 4 }[s.land] || 0] };
  }
  sky(u, t) { const gl = this.gl, L = this.L; gl.uniform3fv(u.uSun, L.sun); gl.uniform3fv(u.uSunCol, L.sunCol); gl.uniform3fv(u.uZen, L.zen); gl.uniform3fv(u.uHor, L.hor); if (u.uSkyP) gl.uniform4f(u.uSkyP, ...L.p, t); }
  waveUniforms(u, w, t) { const gl = this.gl, F = this.field, a = new Float32Array(12), b = new Float32Array(12); [F.wave(w.i - 1), w, F.wave(w.i + 1)].forEach((q, k) => { a.set([t - q.T, q.L, q.tu, q.zp], k * 4); b.set([q.m, q.seed, q.td, q.i], k * 4); }); gl.uniform4fv(u.uW, a); gl.uniform4fv(u.uV, b); }
  breakUniforms(u, t) { const gl = this.gl, F = this.field, b = F.def, k = 1 / Math.sqrt(b.scale / 10); gl.uniform4f(u.uB0, b.dir, b.back, b.peakWidth, F.tan); gl.uniform4f(u.uB1, b.reach, b.channel, b.wrap, F.C); gl.uniform4f(u.uB2, b.wedge || 0, b.wedgeWidth || 1, F.ia, F.ib); if (u.uB3) gl.uniform4f(u.uB3, b.chop * (0.4 + F.s.wind / 12), k, Math.sqrt(k), t); }
  bind(prog, units) { const gl = this.gl; units.forEach(([name, t, array], i) => { if (!prog.u[name]) return; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(array ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D, t); gl.uniform1i(prog.u[name], i); }); }
  // Local interaction layer: ripples and foam that live on the water itself (label coordinates).
  disturb(label, z, radius = 1.2, strength = 0.5) { this.wakeOn = true; const s = this.wakeSize; if (Math.abs(label - this.wakeOrigin[0] - s / 2) > s * 0.42 || Math.abs(z - this.wakeOrigin[1] - s / 2) > s * 0.42) { this.wakeMove = [label - s / 2, z - s / 2]; } this.wakeHit = [label, z, radius, strength]; }
  stepWake() {
    if (!this.wakeOn) return; const gl = this.gl, P = this.programs.wake, s = this.wakeSize; let dx = 0, dz = 0; if (this.wakeMove) { dx = (this.wakeMove[0] - this.wakeOrigin[0]) / s; dz = (this.wakeMove[1] - this.wakeOrigin[1]) / s; this.wakeOrigin = this.wakeMove; this.wakeMove = null; }
    gl.useProgram(P.p); this.bind(P, [['uPrev', this.wake[0].t]]); const h = this.wakeHit; gl.uniform4f(P.u.uHit, (h[0] - this.wakeOrigin[0]) / s, (h[1] - this.wakeOrigin[1]) / s, h[2] / s, h[3]); gl.uniform4f(P.u.uShift, dx, dz, 0, 0); this.pass(P, this.wake[1]); this.wake.reverse(); this.wakeHit = [h[0], h[1], h[2], 0];
  }
  resize(w, h, dpr = Math.min(window.devicePixelRatio || 1, this.q.dpr)) { const W = Math.max(1, Math.round(w * dpr)), H = Math.max(1, Math.round(h * dpr)); if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; } }
  render(t, cam) {
    const gl = this.gl, F = this.field, b = F.def, t0 = performance.now(); let q = null;
    if (this.timer && this.queries.length < 6) { q = gl.createQuery(); gl.beginQuery(this.timer.TIME_ELAPSED_EXT, q); }
    if (this.envDirty) { this.lighting(); if (!this.env) this.env = this.target(1024, 512, true, true); const P = this.programs.env; gl.useProgram(P.p); this.sky(P.u, 0); this.pass(P, this.env); gl.bindTexture(gl.TEXTURE_2D, this.env.t); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); this.envDirty = false; }
    this.stepWake();
    const W = this.canvas.width, H = this.canvas.height; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
    const proj = perspective(cam.fov * Math.PI / 180, W / H, cam.near || 0.12, 12000), view = lookAt(cam.eye, cam.target, cam.roll || 0), vp = mul(proj, view), inv = invert(mul(proj, lookAt([0, 0, 0], [cam.target[0] - cam.eye[0], cam.target[1] - cam.eye[1], cam.target[2] - cam.eye[2]], cam.roll || 0))); this.vp = vp; this.cam = cam;
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
    // water strips
    const P = this.programs.water, u = P.u; gl.useProgram(P.p); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND);
    this.bind(P, [['uA0', this.tex.a0, 1], ['uA1', this.tex.a1, 1], ['uDet', this.tex.detail], ['uFoam', this.tex.foam], ['uEnv', this.env.t], ['uWake', this.wake[0].t]]);
    gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3fv(u.uEye, cam.eye); this.breakUniforms(u, t); this.sky(u, t); gl.uniform1f(u.uExp, this.exposure);
    const w = b.water; gl.uniform3fv(u.uDeep, w.deep); gl.uniform3fv(u.uScat, w.scatter); gl.uniform3fv(u.uAbs, w.absorb); gl.uniform3fv(u.uBot, w.bottom); gl.uniform4f(u.uM, w.clarity, b.bed, F.L, F.s.wind); gl.uniform4f(u.uT, t, this.L.p[0], this.debug, b.lagoon); gl.uniform4f(u.uWk, this.wakeOrigin[0], this.wakeOrigin[1], 1 / this.wakeSize, this.wakeOn ? 1 : 0);
    const inner = Math.max(b.reach * 1.25, 10 * F.L), zc = Math.max(-b.reach, Math.min(b.reach, this.focusZ)); gl.uniform4f(u.uGrid, zc, inner, 6500, b.foamLife);
    const waves = F.active(t, F.before, 6).sort((a, c) => a.i - c.i); let tris = 0; const spray = [];
    waves.forEach((wv, k) => {
      this.waveUniforms(u, wv, t); gl.uniform2f(u.uOuter, k === waves.length - 1 ? 1 : 0, k === 0 ? 1 : 0); const j = F.clock(wv, wv.zp, t), j2 = F.clock(wv, b.dir * b.reach * 0.8, t); const hot = j.te > -3 && j2.te < 5, m = this.meshes[hot ? 0 : j.te > -9 ? 1 : 2]; if (j.te > -0.6 && j2.te < 12) spray.push(wv);
      gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); tris += m.tris;
    });
    // sky behind everything
    const K = this.programs.sky; gl.useProgram(K.p); this.sky(K.u, t); gl.uniform1f(K.u.uExp, this.exposure); gl.uniformMatrix4fv(K.u.uInv, false, inv); gl.bindVertexArray(this.tri); gl.drawArrays(gl.TRIANGLES, 0, 3);
    let parts = 0;
    if (this.sprayOn && !this.debug) { const R = this.programs.spray, r = R.u; gl.useProgram(R.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); this.bind(R, [['uA0', this.tex.a0, 1], ['uA1', this.tex.a1, 1], ['uFoam', this.tex.foam]]); this.breakUniforms(r, t); gl.uniform3fv(r.uSunCol, this.L.sunCol); gl.uniform3fv(r.uZen, this.L.zen); gl.uniform3fv(r.uHor, this.L.hor); gl.uniform1f(r.uExp, this.exposure); gl.uniformMatrix4fv(r.uVP, false, vp); gl.uniform3f(r.uRight, view[0], view[4], view[8]); gl.uniform3f(r.uUp, view[1], view[5], view[9]); gl.uniform3fv(r.uEye, cam.eye);
      const z0 = -b.reach * 1.05, z1 = b.reach * 1.05; gl.uniform4f(r.uP, z0, z1, F.s.wind, this.q.spray); gl.bindVertexArray(this.quad); for (const wv of spray) { this.waveUniforms(r, wv, t); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.q.spray); parts += this.q.spray; } gl.depthMask(true); gl.disable(gl.BLEND); }
    if (q) { gl.endQuery(this.timer.TIME_ELAPSED_EXT); this.queries.push(q); }
    while (this.queries.length && gl.getQueryParameter(this.queries[0], gl.QUERY_RESULT_AVAILABLE)) { const d = this.queries.shift(); if (!gl.getParameter(this.timer.GPU_DISJOINT_EXT)) { this.gpuMs = gl.getQueryParameter(d, gl.QUERY_RESULT) / 1e6; this.onGpu && this.onGpu(this.gpuMs); } gl.deleteQuery(d); }
    this.stats = { tris, particles: parts, cpuMs: performance.now() - t0, gpuMs: this.gpuMs, waves: waves.length, width: W, height: H };
  }
}
