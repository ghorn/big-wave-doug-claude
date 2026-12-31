// Gets the engine ready while the data loads: the textures that repeat, and the first use of each program, where many drivers do half their work. The page stays free all the while.
//   const engine = new WaveEngine(canvas, null, opts), [atlas] = await Promise.all([loadAtlas(), warm(engine)]); engine.begin(atlas);
// Leaving warm() out gives the same pictures, with all of it in the first frame.
import { RIPPLES, ripples } from './rough.js'; import { seatLevels } from './relief.js'; import { inBands, linked, soon, rests, nextFrame, drained } from './steps.js'; import { OPEN } from './places.js'; import { BREAKS } from './breaks.js'; import { OpenView } from './open.js'; import { hazeProgram } from './horizon.js'; import { plumeProgram } from './plume.js'; import { SEA_FS } from './shaders.js'; import { mistVao } from './spit.glsl.js'; import { makeDrift } from './spindrift.js';
import { doing } from './doing.js';
import type { Camera, Gpu, Prog, Target } from './draw.js';
import type { SeaSkin } from './skin.js';
import type { Drift } from './spindrift.js';
type Drawing = (gl: WebGL2RenderingContext) => void;
interface State { target?: Target | null; blend?: '' | 'over' | 'max' | 'thin'; depth?: boolean; torn?: boolean }
type First = [program: Prog, draw: Drawing, state?: State];
interface Did { did: string; more?: boolean }
type Drawn = { vao: WebGLVertexArrayObject };
// A piece of work the engine does in a frame of its own. open: over open water too
export type Job = { do(t?: number, cam?: Camera): unknown }['do'] & { open?: boolean };
// The engine while it gets ready
export interface BootGpu extends Gpu {
  opts: { break?: string }; samples: number; tabled: boolean; rows?: (Target & { P: Prog }) | null; meshes: Drawn[]; patch: Drawn; skin: SeaSkin; grains?: { P: Prog } | null; openView?: OpenView; stats: object; turn?: Promise<unknown>; turns?: { all: number; done: number }; due: Job[]; warmed?: boolean; bootLog?: [what: string, at: number][]; drift?: Drift;
  grainTex(waves: number): Target; extra(name: string): Prog; underPrograms(): void; readonly bodyFs: string; wanted?: string; wetAt: string; settles(key: string): boolean; whiteBlock?(key: string): (() => void) | null; water(fs: string, key?: string): Prog;
}
// Noise, foam, billows, ripples (src/shaders.js) and the relief of small waves (src/relief.js). Each step says what it did.
export function* bakeSteps(e: BootGpu): Generator<Did, void> {
  const { gl, tex } = e;
  for (const [k, n] of [['detail', 512], ['foam', 1024], ['billow', 512], ['ripple', 512]] as [string, number][]) if (!tex[k]) {
    const P = e.programs[k]; const r = e.target(n, n, false, true);
    for (const _ of inBands(e, r, () => { if (k === 'ripple') { gl.useProgram(P.p); gl.uniform4fv(P.u.uM, RIPPLES.flat()); gl.uniform1f(P.u.uTop, ripples().top); } e.pass(P, r); })) yield { did: 'picture: ' + k, more: true };
    tex[k] = e.mips(r); yield { did: 'picture: ' + k };
  }
  if (!tex.relief) { const t = gl.createTexture(), L = seatLevels(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, L.length, gl.RGBA16F, L[0][0], L[0][0]); L.forEach(([n, d], i) => gl.texSubImage2D(gl.TEXTURE_2D, i, 0, 0, n, n, gl.RGBA, gl.FLOAT, d)); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); const a = gl.getExtension('EXT_texture_filter_anisotropic'); if (a) gl.texParameterf(gl.TEXTURE_2D, a.TEXTURE_MAX_ANISOTROPY_EXT, 4); tex.relief = t; yield { did: 'picture: relief' }; }
}
const unmade = ({ tex }: BootGpu) => ['detail', 'foam', 'billow', 'ripple', 'relief'].filter(k => !tex[k]).length;
// One triangle with program P in the state it is really used in, cut to a single pixel that the first frame draws over. A driver compiles for the state: kind of target, blending, layout of the corners.
export function use(e: BootGpu, P: Prog, draw: Drawing, { target = null, blend = '', depth = !blend && !target, torn = false }: State = {}) { // torn: by share of samples, as the torn lip is drawn
  const { gl } = e, on: [kind: number, place: WebGLUniformLocation][] = [], was = gl.isEnabled(gl.DEPTH_TEST); P.u; gl.useProgram(P.p); // every sampler gets a unit and a texture of its own kind; which one does not matter
  for (let i = 0, n = gl.getProgramParameter(P.p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(P.p, i)!, k = a.type === gl.SAMPLER_2D ? gl.TEXTURE_2D : a.type === gl.UNSIGNED_INT_SAMPLER_2D_ARRAY ? gl.TEXTURE_2D_ARRAY : 0, l = P.u[a.name.replace('[0]', '')]; if (k) { gl.activeTexture(gl.TEXTURE0 + on.length); gl.bindTexture(k, k === gl.TEXTURE_2D ? e.tex.detail : e.tex.a0); gl.uniform1i(l, on.length); on.push([k, l]); } }
  gl.bindFramebuffer(gl.FRAMEBUFFER, target && target.f); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, 1, 1); gl.disable(gl.CULL_FACE); gl[depth || blend === 'over' ? 'enable' : 'disable'](gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(depth);
  if (blend) { gl.enable(gl.BLEND); if (blend === 'max') gl.blendEquation(gl.MAX); gl.blendFunc(blend === 'thin' ? gl.SRC_ALPHA : gl.ONE, blend === 'max' ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA); } else gl.disable(gl.BLEND);
  if (torn) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); draw(gl); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl[was ? 'enable' : 'disable'](gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindVertexArray(null); on.forEach(([k, l], i) => { gl.uniform1i(l, 0); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(k, null); }); gl.activeTexture(gl.TEXTURE0);
}
// The programs of the first picture: a list of [name, its first use]
function usesOf(e: BootGpu) {
  const G = e.programs, { gl } = e, open = !!OPEN[e.opts.break!], small = (f: boolean) => e.target(4, 4, f), drop = (r: Target) => { gl.deleteFramebuffer(r.f); gl.deleteTexture(r.t); }, mesh = (m: Drawn): Drawing => g => { g.bindVertexArray(m.vao); g.drawElements(g.TRIANGLES, 3, g.UNSIGNED_INT, 0); }, tri: Drawing = g => { g.bindVertexArray(e.tri); g.drawArrays(g.TRIANGLES, 0, 3); }, quads = (v: WebGLVertexArrayObject): Drawing => g => { g.bindVertexArray(v); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, 1); }, list: [name: string, use: () => void][] = [], add = (n: string, f: () => void) => list.push([n, f]);
  if (!open) {
    const torn = e.samples > 1, rim = !!BREAKS[e.opts.break || 'pipeline']?.fringe, whole = rim && e.cuts.has('rim'); // whole: all of it is drawn by the program of the torn lip, see bodyFs in src/engine.js
    if (e.tabled) add('rows', () => use(e, e.rows!.P, tri, { target: e.rows })); // the table the water reads
    add('water', () => { use(e, G.water, mesh(e.meshes[0]), { torn: torn && whole }); G.water.used = true; }); // the torn lip, a job as long, comes when the picture moves
  }
  else add('open sea', () => { const V = e.openView!; use(e, V.water, mesh(V.mesh(e.q.name)!)); });
  add('clouds', () => { const r = small(false); use(e, G.clouds, tri, { target: r }); drop(r); });
  add('sky', () => use(e, G.sky, tri, { depth: true }));
  add('reflection', () => { const r = small(true); use(e, G.env, tri, { target: r }); drop(r); });
  add('gusts', () => use(e, e.skin.gustP, tri, { target: e.skin.gustT }));
  add('whitecaps', () => { const r = small(false); use(e, e.skin.capsP, quads(e.quad), { target: r, blend: 'max', depth: false }); drop(r); });
  if (!open) add('haze', () => use(e, G.haze, tri, { blend: 'over', depth: false }));
  return list;
}
// Programs that are wanted soon but not for the first picture: the splash and the spit, those of a fall, of what is under water, of the people about. They wait until the picture moves. Then one group after the other compiles beside the page, and each program is used once, one a frame.
//   inTurn(engine, () => later(engine, [[program, draw, state as for use()], () => { something else to make in a frame of its own }, ...]))    the programs are started in there, not before
const STILL = 20;
const moving = async (e: BootGpu) => { for (let was = e.stats, n = 0, still = 0; n < 5 && still < STILL;) { await nextFrame(); if (e.gl.isContextLost()) return new Promise<void>(() => {}); if (e.stats !== was) { was = e.stats; n++; still = 0; } else if (n) still++; } }; // five frames drawn, or no more after the first: a page that is held (wave.hold) gets ready as well
let at = ''; // what is in turn now
export const inTurn = (e: BootGpu, f: () => unknown, name?: string, what?: string) => { const n = e.turns ||= { all: 0, done: 0 }; n.all++; /* how many are asked for and over */ return e.turn = (e.turn || moving(e)).then(() => { doing(at = what || (name ? 'program: ' + name : '')); return f(); }).catch((x: unknown) => { if (name) console.warn(name, x); }).finally(() => { n.done++; }); }; // without a name: what went wrong is said where the program is needed. what: only for the loading screen
export const anywhere = (f: () => void) => Object.assign(f, { open: true }); // a job in engine.due that can be done over open water too
// Done when all of it has been
export async function later(e: BootGpu, list: (First | (() => void))[]) { await linked(e, list.filter(Array.isArray as unknown as (j: First | (() => void)) => j is First).map(([P]) => P)); await drained(e.gl, nextFrame); /* what is asked of the browser next waits for all that was sent before, the programs of others too: the bar stood still for 1.5 to 1.9 s */ let left = list.length, bad: unknown = null; const jobs: Job[] = list.map((j, i) => anywhere(() => { left--; if (at) doing(`${at} · ${i + 1} of ${list.length}`); try { if (!Array.isArray(j)) j(); else if (e.gl.isProgram(j[0].p)) use(e, ...j); } catch (x) { bad = x; } })); e.due.push(...jobs);
  for (let was = e.stats, still = 0; left > 0 && !e.gl.isContextLost();) { await nextFrame(); if (e.stats !== was) { was = e.stats; still = 0; } else if (++still > STILL) { still = 0; const i = e.due.findIndex((f: Job) => jobs.includes(f)); if (i < 0) break; e.due.splice(i, 1)[0](); } } if (bad) throw bad; } // where no frames are drawn, without one
const quad = (v: () => WebGLVertexArrayObject) => (g: WebGL2RenderingContext) => { g.bindVertexArray(v()); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, 1); };
// The torn lip first: the next wave to throw one needs it. Then the spray and what the wind takes off the crest, each only sooner where the first picture has it already. Then the splash and the spit, drawn from then on
const extras = (e: BootGpu) => {
  const G = e.programs, key = e.opts.break || 'pipeline', over: State = { blend: 'over', depth: false }, mesh = (g: WebGL2RenderingContext) => { g.bindVertexArray(e.meshes[0].vao); g.drawElements(g.TRIANGLES, 3, g.UNSIGNED_INT, 0); };
  const drift = () => { if (e.rows && !e.cuts.has('mist')) inTurn(e, async () => { const D = makeDrift(e), r = e.target(4, 4, false); await later(e, [[D.P, quad(() => e.quad), { ...over, target: r }], [D.Q, quad(() => e.quad), over]]); e.gl.deleteFramebuffer(r.f); e.gl.deleteTexture(r.t); e.drift ||= D; }, 'mist of the crest'); }; // the mist of a break with a veil: at once where the page opens at one, last of all elsewhere, for one can go there from any break
  if (!OPEN[key]) { if (BREAKS[key]?.fringe && !e.cuts.has('rim')) { const P = G.rim; inTurn(e, () => later(e, torn(e, P)).then(() => { P.used = true; }), 'rim'); }
    inTurn(e, () => later(e, [...(e.grains ? [[e.grains.P, g => { g.bindVertexArray(e.tri); g.drawArrays(g.TRIANGLES, 0, 3); }, { target: e.grainTex(4) }]] as First[] : []), [G.spray, quad(() => e.quad), over], ...['veil', 'plume', 'bank'].filter(k => G[k]).map(k => [G[k], mesh, over] as First)]), 'spray'); // the sheets' own meshes have the same layout
    if (BREAKS[key]?.veil) drift(); }
  for (const [k, v, ...as] of [['crowd', () => e.quad, {}, over], ['mist', () => mistVao(e), over]] as [string, () => WebGLVertexArrayObject, ...(State | undefined)[]][]) inTurn(e, async () => { const P = e.extra(k); await later(e, as.map(o => [P, quad(v), o] as First)); e.programs[k] = P; }, k); // the splash: its solid middles, then its soft rims
  if (OPEN[key] || !BREAKS[key]?.veil) drift();
};
// The view from under water, for the first dive
export const readyUnder = (e: BootGpu) => inTurn(e, () => {
  if (e.programs.ceil) return; e.underPrograms(); const G = e.programs, of = (v: () => WebGLVertexArrayObject, n: number, type: 'UNSIGNED_INT' | 'UNSIGNED_SHORT' = 'UNSIGNED_INT') => (g: WebGL2RenderingContext) => { g.bindVertexArray(v()); g.drawElements(g.TRIANGLES, n, g[type], 0); };
  return later(e, [[G.ceil, of(() => e.meshes[0].vao, 3)], [G.ceil, of(() => e.meshes[0].vao, 3), { blend: 'thin', depth: true }] /* the surface half gone in foam: render() in src/engine.js */, [G.bed, of(() => e.patch.vao, 3, 'UNSIGNED_SHORT')], [G.murk, g => { g.bindVertexArray(e.tri); g.drawArrays(g.TRIANGLES, 0, 3); }], [G.bubble, quad(() => e.quad), { blend: 'over', depth: false }]]);
}, undefined, 'programs: under water');
// The canvas stays hidden meanwhile: to show it, a browser first waits for all that was sent to the chip, and the page with it, for seconds where compiling is slow.
// tick(n, all) is told how far it is: programs compiled, pictures drawn and first uses, each counted when the chip has done it.
// engine.bootLog, if there is one, gets [what, when it was done] of each job (src/startup.js).
export async function warm(e: BootGpu, tick?: (n: number, all: number) => unknown) {
  const { gl, programs: G } = e, { style } = e.canvas, was = style.visibility, sent: [Did, WebGLSync][] = [], count = () => tick?.(++n, all), rest = rests(soon), done = (f: WebGLSync) => gl.getSyncParameter(f, gl.SYNC_STATUS) === gl.SIGNALED, look = () => { while (sent.length && done(sent[0][1])) { const [r, f] = sent.shift()!; gl.deleteSync(f); e.bootLog?.push([r.did, performance.now()]); if (!r.more) count(); } }, mark = (r: Did) => { sent.push([r, gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)!]); gl.flush(); }, chip = () => sent[0]?.[0].did || ''; /* what it is at, not what it was sent last */ style.visibility = 'hidden'; e.warmed = true; let n = 0, all = 0;
  try {
    if (OPEN[e.opts.break!]) e.openView ||= new OpenView(e as unknown as ConstructorParameters<typeof OpenView>[0]); else hazeProgram(e); { const b = BREAKS[e.opts.break!]?.plume; if (b) plumeProgram(e, b); }
    const list = [...Object.values(G), e.skin.gustP, e.skin.capsP, ...(e.tabled ? [e.rows!.P] : []), ...(e.grains ? [e.grains.P] : [])], names = [...Object.keys(G), 'gusts', 'whitecaps', ...(e.tabled ? ['rows'] : []), 'grains'], waits = () => { const i = Math.min(n, list.length - 1); doing(`program: ${names[i]} · ${i + 1} of ${list.length}`); }, uses = usesOf(e); all = list.length + unmade(e) + uses.length; tick?.(0, all);
    mark({ did: 'compiling', more: true }); waits(); await linked(e, list, soon, () => { count(); waits(); }); look(); // all first: to read about a program is to wait for what was sent before
    // The pictures first: a browser goes on compiling beside them, and the water's first use, the longest job by far, then has less to wait for.
    for (const steps of [bakeSteps(e), (function* () { for (const [name, f] of uses) { f(); yield { did: 'first use: ' + name }; } })()]) for (let r: IteratorResult<Did, void>; !gl.isContextLost() && !(r = steps.next()).done; look()) { mark(r.value as Did); doing(chip); await rest(); }
    for (const t = performance.now(); sent.length && !gl.isContextLost() && performance.now() - t < 1e4; look()) await soon();
  } finally { style.visibility = was; doing(''); } extras(e);
}
// The torn lip is drawn in two ways, one after the other: by share of samples, then the inside of the wave without (render() in src/engine.js). A driver compiles for each. Only the first was used beforehand, and at Pipeline and Waimea a phone stood still for 0.2 to 0.36 s when the lip first tore.
const torn = (e: BootGpu, P: Prog): First[] => { const mesh = (g: WebGL2RenderingContext) => { g.bindVertexArray(e.meshes[0].vao); g.drawElements(g.TRIANGLES, 3, g.UNSIGNED_INT, 0); }; return [...(e.samples > 1 ? [[P, mesh, { torn: true }]] as First[] : []), [P, mesh]]; };
// After a change of the graphics, once the picture stands: its lip may not be torn at that moment, and the program would be made in the middle of a ride.
export const readyRim = (e: BootGpu) => { const P = e.programs.rim, B = BREAKS[e.wetAt]; if (!B?.fringe || P.used || e.cuts.has('rim')) return; for (const j of torn(e, P)) use(e, ...j); P.used = true; };
// The water of a break that somebody is going to, src/settled.js: built and used once, before it is on show. Null when it is there already or the place needs none. Call it when the place is asked for: the programs start at once, and its files can come meanwhile.
// say(n, all): so many steps are over
export function readyWater(e: BootGpu, key: string, say: (n: number, all: number) => void = () => {}) {
  if (!BREAKS[key] || !e.settles(key)) return null; e.wanted = key; const W = [e.water(e.bodyFs, key), e.water(SEA_FS, key)]; const white = e.whiteBlock?.(key); if (W.every(P => P.used) && !white) return null;
  return (async () => { let n = 0; const one = () => say(++n, white ? 5 : 4), whole = e.cuts.has('rim'), mesh = (g: WebGL2RenderingContext) => { g.bindVertexArray(e.meshes[0].vao); g.drawElements(g.TRIANGLES, 3, g.UNSIGNED_INT, 0); }; await null; await linked(e, W, nextFrame, one);
    if (white) { await later(e, [white]); await drained(e.gl, nextFrame); one(); } // the lumps of its white water, in one piece: here, not in the first picture there
    for (const [i, P] of W.entries()) { if (P.used) { one(); continue; } await later(e, i > 0 || whole ? torn(e, P) : [[P, mesh]]); await drained(e.gl, nextFrame); P.used = true; one(); } })().catch(x => console.warn('water', x)); // what went wrong is said where it is drawn
}
