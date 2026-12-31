// Where the time of the water goes: play.html?bench=water, or Settings, Speed tests, Water. One moment of a ride is drawn again and again, whole and with one part of the water's shader left out. What is left out is gone when the shader is built, so the chip has nothing of it to do.
// The pictures are wrong meanwhile, and are not meant to be seen. The shader itself knows nothing of this file: the parts are taken out of its text here. tests/play/waterbench.test.mjs tells when a change over there has made one of the cuts miss.
import * as S from '../shaders.js'; import { settle, settledFor } from '../settled.js'; import { bench, moment, places, ready, mean, r2 } from './measure.js';
import type { Ask, Played } from './measure.js';
import type { Prog } from '../draw.js';
import type { WaveEngine } from '../engine.js';
import type { Place } from './places.js';
type Spot = Place & { fresh?: boolean };
const MAIN = 'void main(){';
// Lines before main(): from there on the name stands for something cheap. The functions above keep their own.
const say = (lines: string[]) => (fs: string) => { const i = fs.lastIndexOf(MAIN); return fs.slice(0, i) + '\n' + lines.join('\n') + '\n' + fs.slice(i); };
// Lines before everything, for the whole shader.
const first = (lines: string[]) => (fs: string) => fs.replace('\n', '\n' + lines.join('\n') + '\n'), no = (...k: string[]) => first(k.map(k => `#define NO_${k}`));
const both = (...f: Text[]) => (fs: string) => f.reduce((s, f) => f(s), fs), NONE = 'vec4(.5)';
const inputs = (fs: string) => [...fs.slice(0, fs.lastIndexOf(MAIN)).matchAll(/^in (?:highp )?(float|vec[234]) (\w+);/gm), ...fs.slice(0, fs.lastIndexOf(MAIN)).matchAll(/;in (?:highp )?(float|vec[234]) (\w+)(?=;)/g)].map(m => [m[2], m[1]] as [name: string, type: string]);
// One colour, but every number that the corners work out is still asked for, or the shape would become cheaper too.
const plain = (fs: string) => { const i = fs.lastIndexOf(MAIN), all = [...new Map(inputs(fs))].map(([k, t]) => t === 'float' ? k : `dot(${k},${t}(1))`); return fs.slice(0, i) + `void main(){float a=${all.join('+')};o=vec4(vec3(.05,.12,.16)+clamp(a,0.,1.)*.001,1);}`; };
// What is the same in every pixel of this break is written into the shader as a number: what only other waves need then falls away. The game does that itself for what no setting changes (src/settled.js); 'others' does it for the rest, size and light, and 'any' takes back what the game does.
export const FIXED = { uCurtain: 1, uSl: 4, uB2: 4, uFr: 4, uThru: 4, uM: 4 }, PARTLY: Record<string, number[]> = { uT: [2, 3] };
export const settled = (values: Values) => (fs: string) => settle(fs, Object.fromEntries(Object.entries(values as Record<string, number[]>).map(([k, v]) => [k, PARTLY[k] ? v.map((x, j) => PARTLY[k].includes(j) ? x : null) : v])));
// [key, name, what is done to the text of the shader, or { tiles } or { only }]
export const PARTS: Part[] = [
  ['control', 'Nothing changed', fs => fs],
  ['relief', 'Lumps (relief)', no('RELIEF')],
  ['ripple', 'Ripples a board feels', say(['#define ripAt(s,p,a,b,k,m) m', '#define hexAll(s,p,a,b,m) m'])],
  ['fine', 'Finer ripples, for the light', no('RIPPLES')],
  ['foam', 'Foam: lace, streaks, bubbles', both(no('FOAM'), say(['#define hex(s,p,a,b,m) m', '#define faceFoam(a,b,c,d,e,f,g) .3']))],
  ['repeat', 'Hexagons against repetition', no('HEX')],
  ['sky', 'Mirrored sky', say(['#define envUp(d,l) vec3(.35,.45,.55)'])],
  ['bed', 'Sea bed', both(no('BED'), say(['#define floorPast(m) 0.', '#define floorBroad(m) vec4(-9)']))],
  ['wind', 'Gusts and whitecaps', say(['#define windOn(p) vec4(1,0,0,0)'])],
  ['blocks', 'Lumps of the broken water', say(['#define lumps(p,x,y,s,k,g) (g=vec3(0),.52)'])],
  ['small', 'Haze, kelp, his shadow', say(['#define haze(c,v,d,y) c', '#define kelp(p) 0.', '#define sunny(p) 1.'])],
  ['reads', 'All reads of tiles', first(['#define textureGrad(s,p,a,b) ' + NONE, '#define textureLod(s,p,l) ' + NONE, '#define texture(s,p) ' + NONE])],
  ['slant', 'Reads along a slant', { slant: 1 }],
  ['tiny', 'The size of the tiles', { tiles: true }],
  ['others', 'What only other sizes and light need', null],
  ['any', 'Water for all places, as before', null],
  ['half', 'Whole precision (half instead)', fs => fs.replace('precision highp float;', 'precision mediump float;').replace(/uniform (?=vec|float|mat)/g, 'uniform highp ') /* these the corners share */],
  ['rim', 'Torn rim of the lip', { rim: true }],
  ['colour', 'All of its colour', plain],
  ['water', 'All of the water', { only: { noWater: true } }],
  // Does the chip spare water that is covered? The same plain area, over the lower COVER of the picture, before the water and after it: if 'before' saves much and 'after' little, only the order of drawing spares it; if both save alike, the chip looks for itself; if neither does, covered water is paid for.
  ['before', 'Covered before it is drawn', { cover: 'water' }],
  ['after', 'Covered after it is drawn', { cover: 'sky' }],
];
export const COVER = 0.7; // of the picture's height, from below, up to about the horizon: the dear water is the far one, the lower 40 % save a seventh of it, 70 % two thirds
const AREA = [`#version 300 es
void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1);gl_Position=vec4(p.x*2.-1.,p.y*${(2 * COVER).toFixed(2)}-1.,-1,1);}`, `#version 300 es
precision highp float;out vec4 o;void main(){o=vec4(.1,.2,.25,1);}`];
// Draws it right before the program is used that comes next, once a picture. The engine knows nothing of it.
const covering = (gl: WebGL2RenderingContext, area: Prog, vao: WebGLVertexArrayObject, next: () => WebGLProgram) => { const own: { gl: Partial<WebGL2RenderingContext>; use: WebGL2RenderingContext['useProgram'] } = { gl, use: gl.useProgram }; let done = false; gl.useProgram = (p: WebGLProgram | null) => { if (p === next() && !done && !gl.getParameter(gl.FRAMEBUFFER_BINDING)) { done = true; own.use.call(gl, area.p); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindVertexArray(null); } own.use.call(gl, p); }; return { again(): void { done = false; }, end(): void { delete own.gl.useProgram; } }; };
const TILES = ['detail', 'foam', 'billow', 'ripple', 'relief'];
export async function water(play: Played, { signal, seconds = 26, at: where, onUpdate = () => {} }: Ask = {}) {
  const found = await ready(play.engine, places().filter(p => where ? where.includes(p.key) : p.key === 'mavericks' || p.key === play.pick.place && !p.open), signal, onUpdate), B = await bench(play, signal) as Awaited<ReturnType<typeof bench>> & { e: Timed }, { e, gl, tick } = B, own = found.find(p => p.key === (where?.[0] || play.pick.place)), list = [own, found.find(p => p !== own)].filter(Boolean) as Spot[], out: Taken[] = []; // his own wave, and Mavericks, the dearest
  if (!list.length) { B.close(); throw new Error('No wave could be fetched. Is there a network?'); }
  const P = e.programs, tiny: { t?: WebGLTexture } = {}, tiles: Record<string, WebGLTexture> = {}, made: Record<string, Prog> = {}, vao = gl.createVertexArray(), aniso = gl.getExtension('EXT_texture_filter_anisotropic'), par = gl.getExtension('KHR_parallel_shader_compile'); let kept: { water: Prog; rim: Prog } | null = null, laid: ReturnType<typeof covering> | null = null;
  const slants = (n: number) => { if (!aniso) return; for (const k of TILES) if (e.tex[k]) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, e.tex[k]!); gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, n); } };
  const back = () => { laid?.end(); laid = null; if (kept) { P.water = kept.water; P.rim = kept.rim; } Object.assign(e.tex, tiles); e.only = null; };
  try {
    B.hz = await B.refresh();
    for (const [i, p] of list.entries()) {
      const tell = (phase: string, part: number, left = NaN) => onUpdate({ phase: `${p.name}: ${phase}`, progress: Math.min(1, (i + part) / list.length), left });
      B.use({}); B.seat(p, B.view(p)); await B.settle(p); e.only = null; let at = moment(B, p, 40); e.render!(...at); B.finish(); kept = { water: P.water, rim: P.rim }; const lean = e.q.lean | 0, vs = e.tabled ? S.SEA_ROWS : S.SEA_VS, own = (f: string) => e.settles(p.use) ? settledFor(f, p.use) : f, all = S.lean(e.bodyFs, lean), text = own(all), rimText = own(S.lean(S.SEA_FS, lean));
      // The numbers of this break, as the program has them
      const values: Values = {}, u = kept.water.u; for (const k of [...Object.keys(FIXED), ...Object.keys(PARTLY)]) if (u[k]) { const v = gl.getUniform(kept.water.p, u[k]); values[k] = typeof v === 'number' ? v : [...v]; }
      const cuts: Cut[] = PARTS.map(([key, name, how]) => ({ key, name, how: key === 'others' ? settled(values) : key === 'any' ? () => all : how!, t: [], d: [] })); let n = 0; const jobs = cuts.filter((c): c is Cut & { how: Text } => typeof c.how === 'function' && c.key !== 'control');
      for (const c of jobs) { const key = c.key + p.key; /* each place has a text of its own */ tell(`building the shaders, ${n} of ${jobs.length}`, 0.3 * n / jobs.length); n++; const w = c.program = made[key] ||= e.program(vs, c.how(text), ['aG']); await tick(); for (let k = 0; par && k < 600 && !gl.getProgramParameter(w.p, par.COMPLETION_STATUS_KHR); k++) await tick(); try { w.u; } catch (x: any) { c.bad = String(x.message).slice(0, 200); } }
      const flat = made['rim' + p.key] ||= e.program(vs, plain(rimText), ['aG']); flat.u;
      if (!tiny.t) { const t = tiny.t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([128, 128, 128, 128])); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); } for (const k of TILES) tiles[k] = e.tex[k];
      const wear = (c: Cut | null) => { back(); if (!c) return; const h = c.how; if (c.program) P.water = c.program; if (c.key === 'colour') P.rim = flat; else if (h.rim) P.rim = flat; else if (h.tiles) for (const k of TILES) e.tex[k] = tiny.t!; else if (h.only) e.only = h.only; else if (h.slant) slants(1); else if (h.cover) { const next = h.cover; laid = covering(gl, made.area ||= e.program(AREA[0], AREA[1], []), vao, () => P[next].p); } };
      const time = async (c: Cut | null) => { await tick(); wear(c); const draw = () => { laid?.again(); e.render!(...at); B.finish(); }; try { draw(); const s = performance.now(); draw(); draw(); draw(); return (performance.now() - s) / 3; } finally { back(); if (c?.how?.slant) { e.anisoNow = ''; e.gradeTiles(); } } };
      await time(null); const good = cuts.filter(c => !c.bad), full = [], from = performance.now(); let rounds = 0;
      // Three with something left out between two whole ones, against the mean of these two; every second round the other way about, so that heat falls on all alike.
      for (; rounds < 2 || rounds < 8 && performance.now() - from < seconds * 1000 * rounds / (rounds + 1); rounds++) {
        if (rounds) at = moment(B, p, 40); const order = rounds % 2 ? [...good].reverse() : good; let a = await time(null); full.push(a);
        for (let k = 0; k < order.length; k += 3) { const some = order.slice(k, k + 3), t: number[] = []; for (const c of some) t.push(await time(c)); const b = await time(null); full.push(b); some.forEach((c, j) => { const f = ((k: number) => a + (b - a) * k)((j + 1) / (some.length + 1)); c.t.push(t[j]); c.d.push(f - t[j]); }); a = b; const spent = (performance.now() - from) / 1000; tell(`round ${rounds + 1}, ${some[0].name.toLowerCase()}`, 0.3 + 0.7 * Math.min(1, spent / seconds), Math.max(1, Math.ceil(seconds - spent + (list.length - 1 - i) * (seconds + 8)))); }
      }
      out.push({ key: p.key, view: B.view(p), w: e.canvas.width, h: e.canvas.height, lean, rounds, total: r2(mean(full)), rows: cuts.map(c => { if (c.bad) return { key: c.key, name: c.name, bad: c.bad }; const m = mean(c.d), sd = Math.sqrt(mean(c.d.map(x => (x - m) ** 2)) * c.d.length / Math.max(1, c.d.length - 1)); return { key: c.key, name: c.name, saves: r2(m), sure: r2(2 * sd / Math.sqrt(c.d.length)), left: r2(mean(c.t)) }; }) });
    }
    return await B.about({ test: 'doug-water-1', places: out });
  } finally { back(); e.anisoNow = ''; e.gradeTiles(); for (const w of Object.values(made)) gl.deleteProgram(w.p); if (tiny.t) gl.deleteTexture(tiny.t); gl.deleteVertexArray(vao); B.close(); }
}
type Text = (fs: string) => string;
// What is done for one part: to the text of the shader, or else one of these. null: made from the numbers of the break
interface Way { cover?: 'water' | 'sky'; slant?: number; tiles?: boolean; rim?: boolean; only?: { noWater: boolean } }
type Fs = Text & { [K in keyof Way]?: undefined };
type Part = [key: string, name: string, how: Fs | Way | null];
type Values = Record<string, number | number[]>;
interface Cut { key: string; name: string; how: Fs | Way; t: number[]; d: number[]; program?: Prog; bad?: string }
type Timed = Played['engine'] & Pick<WaveEngine, 'tabled' | 'settles' | 'bodyFs' | 'anisoNow' | 'gradeTiles'>;
type Row = { key: string; name: string; bad: string; saves?: undefined; sure?: undefined; left?: undefined } | { key: string; name: string; bad?: undefined; saves: number; sure: number; left: number };
export interface Taken { key: string; view: string; w: number; h: number; lean: number; rounds: number; total: number; rows: Row[] }
