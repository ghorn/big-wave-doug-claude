// Gets the land ready while the wave runs: programs, meshes and pictures in short steps, then the first use of each program, where many drivers do half their work. No frame has to wait for more than one of them.
// setFloor() and addCoast() use what is ready and make what is not, so leaving this out, or changing the break halfway, changes only the waiting.
//   early(engine); await ready(engine, floor); engine.setFloor(floor);    await ready(engine, floor, coast); engine.addCoast(coast);
// The first uses wait for frames seen from above the water of a break. While none are drawn at all, they are left out.
import { FLOORS, floorSteps } from './floor.js'; import { landMeshSteps } from './ground.js'; import { CoastView } from './coast.glsl.js'; import { readyUnder } from './boot.js'; import { pace, rests, shares, nextFrame, linked } from './steps.js';
import { doing } from './doing.js';
import type { BootGpu } from './boot.js';
import type { CoastData } from './coast.js';
import type { Camera, Target } from './draw.js';
import type { FloorData, SeaFloor } from './floor.js';
import type { landMesh } from './ground.js';
type Laid = { vao: WebGLVertexArrayObject };
export interface ReadyGpu extends BootGpu {
  field: { key: string }; coast?: CoastView; land?: object | null; props?: object | null; floor?: SeaFloor | null;
  landPrograms(): void; lighting(): void; drawLand(t: number, cam: Camera, vp: Float32Array): void; envSteps(to: Target, land?: object): Generator<unknown, void>;
}
const NOWHERE = new Float32Array(16); // a view that puts every point in one place: all is set up as for a real draw, and no pixel is touched
// Work for the graphics chip waits its turn, whoever asks: one piece a frame, and up to three where frames have time for it.
let last: Promise<unknown> = Promise.resolve(), left = 0; const share = shares(), turn = () => last = last.then(async () => { if (--left < 0) { const t = performance.now(); await nextFrame(); left = share(performance.now() - t) - 1; } }), frames = async (steps: Generator) => { do await turn(); while (!steps.next().done); }, inFrame = (e: ReadyGpu, f: (t: number, cam: Camera) => unknown) => { // the engine does one of these a frame; without one in 20 turns of the page (wave.hold) it is left out
  let over = false; const done = new Promise<void>((ok, no) => { const job = (t: number, cam: Camera) => { over = true; try { ok(f(t, cam) as void); } catch (x) { no(x); } }; e.due.push(job);
    (async () => { for (let was = e.stats, still = 0; !over;) { await nextFrame(); if (e.stats !== was) { was = e.stats; still = 0; } else if (++still > 20) { e.due.splice(e.due.indexOf(job), 1); over = true; ok(); } } })(); }); return done; };
// Starts the programs of the land, long before they are needed.
const startLand = async (e: ReadyGpu) => { if (!e.coast) { await turn(); e.landPrograms(); e.coast ||= new CoastView(e); await new Promise(r => setTimeout(r, 60)); } }; // most are done by then, so that reading them does not wait
// Pictures that need nothing but their program are drawn while the files load and unpack.
const drawing = new WeakMap<object, Promise<void>>(), prints = async (e: ReadyGpu) => { await startLand(e); await linked(e, Object.values(e.coast!.prints)); await frames(e.coast!.printSteps()); };
// Call it once the first picture is up, before the files of the land are there. A failure is met by ready().
export const early = (e: ReadyGpu) => { if (!drawing.has(e)) { const drawn = prints(e); drawn.catch(() => {}); drawing.set(e, drawn); } return drawing.get(e); };
// The ground near the break, kept with the maps it comes from
const nearSteps = function* (floor: FloorData & { near?: Record<string, ReturnType<typeof landMesh>> }, F: SeaFloor) { return (floor.near ||= {})[F.key] ||= yield* landMeshSteps(F); };
export async function ready(e: ReadyGpu, floor: FloorData, coast?: CoastData | null, rest = rests()) {
  const key = coast?.key || e.field.key; if (!FLOORS[key]) return; const drawn = early(e), said = (what: string) => { let n = 0; doing(() => `${what} · piece ${n}`); return () => { n++; return rest(); }; }; // for the quiet line of the loading screen
  const F = await pace(floorSteps(floor, key), said('the sea bed')), near = await pace(nearSteps(floor, F), said('the ground near the break')); await startLand(e); const { gl, coast: V } = e;
  if (!coast) { // one flat triangle in place of the ground, then one in place of what stands on it
    const { land, prop } = e.programs; await linked(e, [land!, prop!]); const flat = [{ start: 0, n: 3, x0: 0, x1: 0, y0: 0, y1: 0, z0: 0, z1: 0 }], none = (n: number) => new Float32Array(3 * n), made: [Laid, WebGLBuffer[]][] = [];
    const L = { blocks: flat, tide: 0, vao: e.vao([[0, none(3), 3], [1, none(4), 4]], new Uint32Array(3)) }; made.push([L, e.made]); const P = { n: 3, vao: e.vao([0, 1, 2].map(i => [i, none(3), 3])) }; made.push([P, e.made]);
    await Promise.all([null, P].map(props => inFrame(e, (t, cam) => { const was: [ReadyGpu['land'], ReadyGpu['props'], ReadyGpu['floor']] = [e.land, e.props, e.floor]; [e.land, e.props, e.floor] = [L, props, F]; try { e.drawLand(t, cam, NOWHERE); } finally { [e.land, e.props, e.floor] = was; } })));
    for (const [m, bufs] of made) { gl.deleteVertexArray(m.vao); bufs.forEach(b => gl.deleteBuffer(b)); } return;
  }
  doing('programs: the land'); await linked(e, V!.programs); const o = await pace(V!.build(coast, F, near.edge, e.q.name), said('the land: hills')); if (!e.L) e.lighting(); await drawn;
  doing('the land: light'); await frames(V!.lightSteps(o)); const L = JSON.stringify(e.L); o.env = e.target(512, 256, true, true); doing('the land: reflection'); await frames(e.envSteps(o.env, o)); o.envFor = L; await Promise.all([0, 1, 2].map(i => inFrame(e, (t, cam) => V!.first(i, t, cam, NOWHERE, o)))); V!.keep(o);
}
// What a first look at another break, or under water, would otherwise stop for
export async function readyOthers(e: ReadyGpu, floor: FloorData, keys: string[], rest = rests()) { for (const k of keys) if (floor.breaks[k]) /* those with a map of their own come when somebody goes there */ await pace(nearSteps(floor, await pace(floorSteps(floor, k), rest)), rest); readyUnder(e); }
