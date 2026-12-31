// The debug views on open water (src/debug.js has those of a breaking wave). Everything shown is what OpenSea and wind() answer, or what the GPU drew: nothing is worked out a second way. docs/DEBUG.md.
import { CONTACT, FLOW } from './field.js'; import { windOf } from './windviz.js'; import { gaze } from './seacam.js'; import { SeaSkin } from './skin.js'; import { VIEW_GLSL } from './gust.js'; import { SKY_VS } from './shaders.js'; import { OPEN_VS } from './open.glsl.js'; import { nearer, ease } from './draw.js';
import { edges, probeAt, INK, BEYOND, RAMP, WIRE_FS } from './debug.js'; // these two files know each other: nothing here may use debug.js before it is called
import type { Shot } from './cameras.js';
import type { Batch, Draw, Prog } from './draw.js';
import type { DebugGpu, GustMap, Probe, SeaLook, Vec, View, Views } from './debug.js';
import type { Water } from './field.js';
import type { OpenSea } from './sea.js';
// An answer at one place of a slice, a metres downwind of its middle
interface Spot { a: number; x: number; y: number; z: number; u: number; v: number; w: number }
export const SEA_VIEWS: View[] = ['surface', 'slice', 'air', 'gusts', 'wires', 'probe'];
const STEPS = [0.05, 0.1, 0.2, 0.5, 1, 2, 3, 5, 10, 20, 30, 50, 100, 200], up = (v: number) => STEPS.find(q => q >= v * 0.999) || 200, down = (v: number) => STEPS.findLast(q => q <= v * 1.001) || 0.05;

// ---- a slice along the wind ----
// Through (x, z), half metres to either side, down to deep and up to high. a: metres downwind of (x, z). Each answer is as given by at(), water() and wind(). Used by the Section tab too.
export function seaSlice(F: OpenSea, x: number, z: number, t: number, { half, deep, high = 0, nx = 25, step = 2 * half / (nx - 1) }: { half: number; deep: number; high?: number; nx?: number; step?: number }) {
  const c = Math.cos(F.head), s = Math.sin(F.head), wind = windOf(F), o = {} as Water, line: { a: number; y: number }[] = [], water: Spot[] = [], air: Spot[] = [], N = 160;
  for (let i = 0; i <= N; i++) { const a = half * (2 * i / N - 1), q = F.at(x + a * c, z + a * s, t); line.push({ a, y: q.y }); }
  for (let i = 0; i < nx; i++) {
    const a = (i - (nx - 1) / 2) * step, X = x + a * c, Z = z + a * s, q = F.at(X, Z, t), floor = F.bottom(), top = q.y; water.push({ a, x: X, y: top, z: Z, u: q.u, v: q.v, w: q.w });
    for (let y = Math.ceil(F.top / step) * step; y >= -deep; y -= step) { if (y < floor || top - y < 0.3 * step) continue; F.water(X, y, Z, t, o); if (!o.air) water.push({ a, x: X, y, z: Z, u: o.u, v: o.v, w: o.w }); }
    if (high) for (let k = i & 1 ? 0.75 : 1.5, y; (y = (Math.floor(top / step) + k) * step) <= high; k += 1.5) if (y - top > 0.2 * step) { const v = wind(X, y, Z, t); air.push({ a, x: X, y, z: Z, u: v[0], v: v[1], w: v[2] }); }
  }
  return { line, water, air };
}
// Tops of the colour scales, m/s, from the size of the sea and of the gusts, so that colours can be compared from moment to moment. Anything past them is marked and counted, never cut.
export function seaScales(F: OpenSea) { let e = 0; for (const i of F.used) e += (F.w[i * 7 + 3] * F.w[i * 7 + 4]) ** 2 / 2; return { water: up(3 * Math.sqrt(e) + Math.hypot(...F.current) + 0.03 * F.s.ms), gust: up(2.5 * F.gust.sigma || 0.5) }; }
// How much stronger than its mean the wind blows: along its own heading, at that height
export const gustIn = (F: OpenSea, v: ArrayLike<number>, y: number) => v[0] * Math.cos(F.head) + v[2] * Math.sin(F.head) - windOf(F).mean(Math.max(0, y));
export const gustColour = (g: number, top: number) => Math.abs(g) > top ? BEYOND[+(g > 0)] : RAMP.error[Math.round(32 + 32 * g / top)];

// ---- in the scene. V: the Views of src/debug.js ----
export function seaFrame(V: Views, e: DebugGpu, t: number, cam: Shot, vp: Float32Array) {
  const F = e.field as unknown as OpenSea, D = e.debug, on = V.on, o = V.o; if (F.s !== V.s) V.stamp++; V.s = F.s; if (V.pin && V.pin.of !== F.key) V.pin = V.pin.of ? null : { ...V.pin, of: F.key }; if (V.first) { const p = V.first; V.first = null; V.tap(t, ...p); }
  if (on.wires) meshLines(V, e, cam);
  const g = gaze(cam), want = up(g.d / 15), cell = V.net = V.net && want < 2.1 * V.net && want > 0.45 * V.net ? V.net : want, c = Math.cos(F.head), s = Math.sin(F.head), fa = (g.x * c + g.z * s) / cell, fb = (g.z * c - g.x * s) / cell, ia = Math.round(fa), ib = Math.round(fb), key = ['sea', t, V.stamp, cell, ia, ib].join();
  if (key !== V.key) { // while time stands still nothing is worked out again
    V.key = key; V.V = [0, 0, 0]; const T = seaScales(F), k = { F, D, t, c, s, cell, ia, ib, fa, fb, V: V.V, max: T.water, gust: T.gust, at: (a, b) => [a * c - b * s, a * s + b * c] } as SeaLook, long = o.long ?? 1; V.max = T.water; V.gustTop = T.gust; V.ref = null;
    V.sea = k; k.sw = long * down(1.5 * cell / T.water); k.sa = long * down(2 * cell / Math.max(1, F.s.ms + T.gust));
    if (on.surface) surface(V, k); if (on.slice) slice(V, k); if (on.air) air(V, k); if (on.probe) probe(V, k);
  }
  if (V.gl.cut && on.slice) V.cut(e, cam, vp); if (on.gusts) gustMap(V, e, t, cam);
}
const batch = (V: Views, k: SeaLook, name: string, o?: Parameters<Draw['batch']>[1]) => V.begin({ ...k, D: k.D, s: k.sw }, name, { width: 0.05 * k.cell, through: 0.4, max: 4, ...o });
function surface(V: Views, k: SeaLook) {
  const { F, t } = k, b = batch(V, k, 'v:surface'), nx = 25, nz = 21, n = nx * nz, P = new Float64Array(n * 3), C = new Float64Array(n * CONTACT.stride), E = new Float64Array(n * FLOW.stride); k.over = k.top = 0;
  for (let j = 0, i = 0; j < nz; j++) for (let q = 0; q < nx; q++, i++) { const [x, z] = k.at((k.ia + q - 12) * k.cell, (k.ib + j - 10) * k.cell); P[i * 3] = x; P[i * 3 + 1] = 1e3; P[i * 3 + 2] = z; }
  F.contactMany(P, t, C, n, 0, E); for (let i = 0; i < n; i++) { const o = i * CONTACT.stride; V.put(b, 'water', k, P[i * 3], C[o + CONTACT.y], P[i * 3 + 2], C[o + CONTACT.u], C[o + CONTACT.v], E[i * FLOW.stride + FLOW.w], ease((12.5 - Math.abs(k.ia + i % nx - 12 - k.fa)) / 2.5) * ease((10.5 - Math.abs(k.ib + (i / nx | 0) - 10 - k.fb)) / 2.5)); }
  V.notes.surface = { n: b.n, over: k.over, top: k.top };
}
function blow(k: SeaLook, b: Batch, x: number, y: number, z: number, u: number, v: number, w: number) { const g = gustIn(k.F, [u, v, w], y); b.arrow(x, y, z, u, v, w, gustColour(g, k.gust)); if (Math.abs(g) > k.gust) k.past++; k.lo = Math.min(k.lo, g); k.hi = Math.max(k.hi, g); }
function air(V: Views, k: SeaLook) { // a level sheet of wind. A point under water at this moment is a grey dot, and counted
  const { F, t } = k, b = batch(V, k, 'v:air', { scale: k.sa, max: 3.6 }), y = V.o.height, wind = windOf(F), v = new Float64Array(3), o = {} as Water; let wet = 0; k.past = 0; k.lo = 99; k.hi = -99;
  for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) { const [x, z] = k.at((k.ia + 1.5 * i) * k.cell, (k.ib + 1.5 * j) * k.cell); if (y < F.top) { F.water(x, y, z, t, o); if (!o.air) { wet++; b.dot(x, y, z, [0.6, 0.63, 0.66, 0.9]); continue; } } wind(x, y, z, t, v); blow(k, b, x, y, z, ...v as unknown as Vec); }
  V.notes.air = { n: b.n - wet, over: k.past, wet, lo: k.lo, hi: k.hi };
}
function slice(V: Views, k: SeaLook) {
  const { F, t, cell } = k, [x, z] = k.at(k.ia * cell, k.ib * cell), step = cell * 0.75, half = 15 * step, deep = Math.min(8 * step, F.def.bed), S = seaSlice(F, x, z, t, { half, deep, high: V.o.sliceAir ? 5 * step : 0, nx: 31, step }), W = batch(V, k, 'v:slice', { through: 0.85 }), line = k.D.batch('v:cut', { width: 0.06 * cell, through: 0.8, max: 2.2, casing: 0.4 }).reset(), tri: number[] = [], at = (a: number) => [x + a * k.c, z + a * k.s]; k.over = k.top = 0;
  for (let i = 1; i < S.line.length; i++) { const p = S.line[i - 1], q = S.line[i], [a, b] = at(p.a), [c, d] = at(q.a); line.line(a, p.y, b, c, q.y, d, INK); tri.push(a, -deep, b, c, -deep, d, c, q.y, d, a, -deep, b, c, q.y, d, a, p.y, b); } V.fill = new Float32Array(tri); V.fresh = true; V.gl.cut ||= { bufs: [] };
  for (const q of S.water) V.put(W, 'water', k, q.x, q.y, q.z, q.u, q.v, q.w); V.notes.slice = { n: W.n, over: k.over, top: k.top, deep };
  if (!V.o.sliceAir) { k.D.clear('v:sliceAir'); delete V.notes.sliceAir; return; } const A = batch(V, k, 'v:sliceAir', { scale: k.sa, through: 0.6 }); k.past = 0; k.lo = 99; k.hi = -99; for (const q of S.air) blow(k, A, q.x, q.y, q.z, q.u, q.v, q.w); V.notes.sliceAir = { n: A.n, over: k.past };
}
function probe(V: Views, k: SeaLook) {
  const w = 0.08 * k.cell, b = k.D.batch('v:probe', { top: 1, through: 0.7, width: w, max: 5, min: 2.2, scale: k.sw }).reset(), a = k.D.batch('v:probeAir', { top: 1, through: 0.7, width: w, max: 5, min: 2.2, scale: k.sa }).reset(); if (!V.pin) { V.notes.probe = null; return; }
  const e = V.engine, F = k.F, q: Probe = V.notes.probe = probeAt(e, V.pin.x, V.pin.z, k.t), { x, y, z } = q; k.over = k.top = k.past = 0; k.lo = k.hi = 0; q.gust = { ...F.gust.at(x, z, k.t) }; q.local = F.local(x, z, k.t); q.bed = F.bottom(); q.depth = y - q.bed;
  b.dot(x, y, z, INK, 0.2 * k.cell); V.put(b, 'water', k, x, y, z, ...q.v as Vec); b.line(x, y, z, x, y + 2, z, [0.75, 0.79, 0.8, 0.8], 0.4 * w); blow(k, a, x, y + 2, z, ...q.air as unknown as Vec); const s = 0.8 * k.cell / k.sw; b.arrow(x, y, z, q.n[0] * s, q.n[1] * s, q.n[2] * s, INK); q.fast = [k.over, k.past]; // straight out of the surface: no speed, so drawn 0.8 of a square long
}

// ---- the mesh: the same vertex shader, corners and uniforms as the frame just drawn ----
function copyUniforms(gl: WebGL2RenderingContext, from: Prog, to: Prog) { // whatever the water's program was given, by name
  for (let i = 0, n = gl.getProgramParameter(to.p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(to.p, i)!, k = a.name.replace('[0]', ''); if (!from.u[k]) continue;
    for (let j = 0; j < a.size; j++) { const name = a.size > 1 ? `${k}[${j}]` : k, v = gl.getUniform(from.p, gl.getUniformLocation(from.p, name)!), l = gl.getUniformLocation(to.p, name); if (a.type === gl.FLOAT_MAT4) gl.uniformMatrix4fv(l, false, v); else if (a.type === gl.FLOAT) gl.uniform1f(l, v); else if (v?.length) gl[`uniform${v.length}fv` as 'uniform4fv'](l, v); else gl.uniform1i(l, v); } }
}
function meshLines(V: Views, e: DebugGpu, cam: Shot) {
  const gl = e.gl, W = e.openView, G = V.gl; if (!W?.m) return; const m = W.m;
  if (G.seaOf !== m) { V.free(G.sea); G.seaOf = m; const ix = new Uint32Array(m.n); gl.bindVertexArray(m.vao); gl.getBufferSubData(gl.ELEMENT_ARRAY_BUFFER, 0, ix); gl.bindVertexArray(null); G.sea = V.lines(edges(ix), m.bufs[0], 2); }
  const P = G.seaP ||= e.program(OPEN_VS, WIRE_FS, ['aG']), u = P.u; gl.useProgram(P.p); copyUniforms(gl, W.water, P); const eye = gl.getUniform(W.water.p, W.water.u.uEye); gl.uniformMatrix4fv(u.uVP, false, nearer(gl.getUniform(W.water.p, W.water.u.uVP), eye, 0.997));
  gl.uniform4f(u.uInk, ...RAMP.water[32].slice(0, 3) as Vec, 0.45); gl.uniform1f(u.uFar, 30 + 6 * Math.max(0, cam.eye[1])); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.bindVertexArray(G.sea!.vao); gl.drawElements(gl.LINES, G.sea!.n, gl.UNSIGNED_INT, 0); gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null); V.notes.wires = { tris: [m.n / 3], na: m.na, nr: m.nr };
}

// ---- gusts and whitecaps from above ----
// The two maps the water itself is shaded with (src/skin.js), drawn once more for an eye straight above the viewer, laid out flat and read back. As in the water, gusts finer than 3% of their distance are smoothed away. Upwind is at the top: what is higher up arrives later.
const TOP = 192, TOP_FS = `#version 300 es
precision highp float;in vec2 vP;out vec4 o;uniform highp sampler2D uGust,uCaps;uniform vec4 uPc,uAx;uniform vec2 uPe,uTo;${VIEW_GLSL} // uAx: ways right and up on the map, metres to its edge | uTo: the wind, top of the scale
void main(){vec2 p=uPv.xy+uAx.xy*vP.x+uAx.zw*vP.y,q=polar(p);float g=(textureLod(uGust,clamp(q,.002,.998),0.).x-uPe.y)/uPe.x*uTo.x;vec4 k=uPc.z>.5&&length(p-uPv.xy)<uPc.y?textureLod(uCaps,vec2(q.x,q.y*uPc.x/uPv.z),0.):vec4(0);o=vec4(.5+.5*clamp(g/uTo.y,-1.,1.),k.gr,1);}`;
function gustMap(V: Views, e: DebugGpu, t: number, cam: Shot) {
  const now = performance.now(), G = V.gl, R = V.o.reach ?? 300, key = [t, V.stamp, R, cam.eye[0].toFixed(1), cam.eye[2].toFixed(1)].join(); if (key === G.topKey || now - (G.topAt || -1e9) < 110) return; G.topKey = key; G.topAt = now; // eight times a second
  const gl = e.gl, F = e.field as unknown as OpenSea, S = G.skin ||= new SeaSkin(e), T = G.top ||= e.target(TOP, TOP, false), P = G.topP ||= e.program(SKY_VS, TOP_FS, ['aP']), u = P.u, [x, , z] = cam.eye, c = Math.cos(F.head), s = Math.sin(F.head), top = V.gustTop;
  S.draw(t, { eye: [x, 0.25 * R, z], target: [x + 0.01, 0, z], fov: 60 }, 1, F.gust, F.caps); gl.useProgram(P.p); S.bind(u, 12); gl.uniform4f(u.uAx, s * R, -c * R, -c * R, -s * R); gl.uniform2f(u.uTo, F.gust.U || 0, top); e.pass(P, T);
  const px = G.topPx ||= new Uint8Array(TOP * TOP * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, T.f); gl.readPixels(0, 0, TOP, TOP, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, e.canvas.width, e.canvas.height); gl.enable(gl.DEPTH_TEST);
  const f = [cam.target[0] - x, cam.target[2] - z], l = Math.hypot(...f) || 1; V.notes.gusts = { px, size: TOP, reach: R, caps: S.on ? S.reach : 0, top, look: [(f[0] * s - f[1] * c) / l, -(f[0] * c + f[1] * s) / l], x, z, id: (G.topId = (G.topId || 0) + 1) };
}
export function dropSea(V: Views, k: View) { const G = V.gl, gl = V.engine.gl; if (k === 'wires') { V.free(G.sea); G.sea = G.seaOf = null; } if (k === 'gusts') { for (const T of [G.top, G.skin?.gustT, G.skin?.capsT]) if (T) { gl.deleteTexture(T.t); gl.deleteFramebuffer(T.f); } for (const P of [G.topP, G.skin?.gustP, G.skin?.capsP]) if (P) gl.deleteProgram(P.p); G.top = G.skin = G.topP = G.topKey = null; } }
// Paints that map on a 2D canvas, with the viewer in the middle, the way it looks, and the pin.
export function paintGusts(canvas: HTMLCanvasElement, N: GustMap, pin: { x: number; z: number } | null | false | undefined, head: number) {
  if (canvas.width !== N.size) canvas.width = canvas.height = N.size; const g = canvas.getContext('2d')!, I = g.createImageData(N.size, N.size), d = I.data, n = N.size; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, j = ((n - 1 - y) * n + x) * 4, a = N.px[j] / 255 * 2 - 1, w = Math.min(1, (N.px[j + 1] + N.px[j + 2]) / 255), c = Math.abs(a) >= 1 ? BEYOND[+(a > 0)] : RAMP.error[Math.round(32 + 32 * a)]; for (let q = 0; q < 3; q++) d[i + q] = 255 * (c[q] * 0.8 * (1 - w) + w); d[i + 3] = 255; }
  g.putImageData(I, 0, 0); const m = n / 2, k = m / N.reach, A = Math.atan2(-N.look[1], N.look[0]); g.lineWidth = 2; g.strokeStyle = g.fillStyle = '#ffd479'; g.beginPath(); for (const q of [-0.4, 0.4]) { g.moveTo(m, m); g.lineTo(m + 26 * Math.cos(A + q), m + 26 * Math.sin(A + q)); } g.stroke(); g.beginPath(); g.arc(m, m, 4, 0, 7); g.fill();
  if (N.caps && N.caps < N.reach) { g.strokeStyle = 'rgba(255,255,255,.45)'; g.setLineDash([4, 5]); g.beginPath(); g.arc(m, m, N.caps * k, 0, 7); g.stroke(); g.setLineDash([]); }
  if (pin) { const X = pin.x - N.x, Z = pin.z - N.z, c = Math.cos(head), s = Math.sin(head); g.strokeStyle = '#fff'; g.beginPath(); g.arc(m + (X * s - Z * c) * k, m + (X * c + Z * s) * k, 5, 0, 7); g.stroke(); }
}
