import type { Prog, Target } from './draw.js';
// Long work cut into short steps, so that no frame has to wait for it. A builder is a generator that yields often, every few ms of work or less; its caller decides whether and when to stop.
export const finish = <T>(steps: Generator<unknown, T>) => { for (;;) { const r = steps.next(); if (r.done) return r.value; } }; // all of it now
export const pace = async <T>(steps: Generator<unknown, T>, rest: () => Promise<unknown> | null | void) => { for (;;) { const r = steps.next(); if (r.done) return r.value; const w = rest(); if (w) await w; } }; // rest() may give a promise to wait for
const nap = () => new Promise(r => setTimeout(r));
// Lets frames through after every 6 ms of work, or a tenth of a frame where frames are slow anyway: each stop can cost a whole one.
let ms = 6; // learned from every stop, for all
export const rests = (stop: () => Promise<unknown> = nap) => { let since = performance.now(); return () => { const at = performance.now(); return at - since < ms ? null : stop().then(() => { since = performance.now(); ms = Math.min(40, Math.max(6, (since - at) / 10)); }); }; };
// How many pieces the next frame may take, from how long the last one took (ms): one more while that is hardly longer than the shortest lately, half as many once it is much longer.
export const shares = (most = 3) => { let n = 1, base = Infinity; return (ms: number) => { base = Math.min(ms, base * 1.05); n = ms > 1.5 * base ? Math.max(1, n >> 1) : ms < 1.3 * base ? Math.min(most, n + 1) : n; return n; }; };
// Until a frame has been drawn, or 100 ms where none are.
export const nextFrame = () => new Promise<void>(ok => { const late = setTimeout(ok, 100); requestAnimationFrame(() => { clearTimeout(late); setTimeout(ok); }); });
// Until the graphics chip has done all it was sent, with the page free meanwhile
export const soon = () => new Promise(r => setTimeout(r, 1));
export async function drained(gl: WebGL2RenderingContext, wait: () => Promise<unknown> = soon) { const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), t = performance.now(); gl.flush(); if (!s) return; while (gl.getSyncParameter(s, gl.SYNC_STATUS) !== gl.SIGNALED && !gl.isContextLost() && performance.now() - t < 1e4) await wait(); gl.deleteSync(s); }
// Waits for programs without stopping the page. A browser that cannot tell when they are done has done them before what is sent now.
export const linked = async (e: { gl: WebGL2RenderingContext; parallel?: { COMPLETION_STATUS_KHR: number } | null }, list: Prog[], wait: () => Promise<unknown> = nextFrame, each: () => void = () => {}) => { // each(): one more is there
  const { gl } = e, k = e.parallel?.COMPLETION_STATUS_KHR, t = performance.now(), left = list.filter(P => !P.read); for (const P of list) if (P.read) each(); if (left.length && !k) await drained(gl, wait); for (const P of left) { while (k && !P.gone && performance.now() - t < 1e4 && !gl.isContextLost() && !gl.getProgramParameter(P.p, k)) await wait(); P.u; each(); } };
const BANDS = 4; // a costly picture is drawn in this many strips, so that a frame can come between them
export function* inBands(e: { gl: WebGL2RenderingContext }, r: Target, draw: () => void) { const { gl } = e, y = (i: number) => i === BANDS ? r.h : 2 * Math.floor(r.h * i / BANDS / 2); for (let i = 0; i < BANDS; i++) { if (i) yield; gl.enable(gl.SCISSOR_TEST); gl.scissor(0, y(i), r.w, y(i + 1) - y(i)); draw(); gl.disable(gl.SCISSOR_TEST); } }
