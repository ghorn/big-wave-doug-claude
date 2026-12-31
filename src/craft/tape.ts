// The last two minutes of an outing, kept to be seen again. It is the recording of the ride (src/play/replay.js) with its cameras, and this only says what of a craft goes into it: all the numbers of its pose, whatever craft it is, those of info that its look and its sound ask for, and whether it was over.
//   const tape = createTape(run.pose, run.craft.info); each picture: tape.push(t, run.pose, run.craft.info, over)     the first two only tell what there is to keep
//   tape.at(t) => { pose, info, over }, the same objects each time; pose as the craft gave it.   tape.start, tape.end, tape.length, tape.clear()
//   tape.camera(k, wave, aspect) => { eye, target, fov }, one of SEEN, at the time last asked for with at()
import { createReplay } from '../play/replay.js';
import type { Extra, Under } from '../play/replay.js';
import type { Pose, CraftInfo } from './run.js';
type Bag = { [k: string]: unknown };
type Taken = Parameters<ReturnType<typeof createReplay>['push']>[1];
export const SEEN: Record<string, string> = { heli: 'Helicopter', channel: 'Boat', water: 'In the water' }; // those cameras of the ride that need no breaking wave and no board to stand on
const HAS = ['board.p', 'board.q', 'rider.com', 'rider.lean', 'rider.crouch', 'rider.twist', 'rider.arms', 'rider.feet.0', 'rider.feet.1'], COUNTS = ['hits']; // HAS: what the ride keeps by itself; COUNTS: of info, what is counted and has nothing between two numbers
// Every number and every list of numbers in it, as [path, how many]
export function numbers(o: Bag, at: string, L: Extra[] = []): Extra[] { for (const k in o) { const v = o[k], path = at + k; if (HAS.includes(path)) continue; if (typeof v === 'number') L.push([path, 1]); else if ((Array.isArray(v) || ArrayBuffer.isView(v)) && typeof (v as number[])[0] === 'number') L.push(k === 'q' ? [path, 4, 'q'] : [path, (v as number[]).length]); else if (v && typeof v === 'object') numbers(v as Bag, path + '.', L); } return L; }
// The cameras of the ride look at a person. A boat has a mast: here the lens opens, and an eye that is too near goes back, until bow, stern and the head of the mast are in the picture, above the bar of the replay. long, tall: m, the hull and the head of the mast over it; top(x, z): the water
const clearOf = (aspect: number) => aspect > 1 ? { up: 0.34, half: 0.6 } : { up: 0.2, half: 0.7 } /* the part of the picture over the bar: its middle and its half, in half heights. On a phone on its side the bar is a larger part of it */, WIDEST = Math.tan(31 * Math.PI / 180);
export function whole(cam: { eye: number[]; target: number[]; fov: number }, p: number[], q: number[], long: number, tall: number, aspect: number, top: (x: number, z: number) => number) {
  const CLEAR = clearOf(aspect);
  const turn = (v: number[]) => { const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [p[0] + v[0] + w * a + y * c - z * b, p[1] + v[1] + w * b + z * a - x * c, p[2] + v[2] + w * c + x * b - y * a]; }, P = [turn([0.55 * long, 0.3, 0]), turn([-0.55 * long, 0.3, 0]), turn([0, tall, 0]), turn([0, -0.2, 0])], mid = [0, 1, 2].map(i => (Math.min(...P.map(a => a[i])) + Math.max(...P.map(a => a[i]))) / 2), eye = [...cam.eye];
  const span = (i: number) => Math.max(...P.map(a => a[i])) - Math.min(...P.map(a => a[i])), flat = Math.hypot(span(0), span(2)), least = Math.max(0.55 * span(1) / CLEAR.half, 0.62 * flat / aspect) / WIDEST + 0.5 * flat /* what lies towards the eye is that much nearer */, off = Math.hypot(eye[0] - mid[0], eye[2] - mid[2]) || 1; if (off < least) { const k = least / off; eye[0] = mid[0] + k * (eye[0] - mid[0]); eye[2] = mid[2] + k * (eye[2] - mid[2]); eye[1] = Math.max(eye[1], top(eye[0], eye[2]) + 0.6); }
  const d = Math.hypot(...mid.map((v, i) => v - eye[i])); let f = mid.map((v, i) => (v - eye[i]) / d), need = 0; for (let n = 0; n < 2; n++) { // the second time for what turning the eye has changed
    const l = Math.hypot(f[0], f[2]) || 1, r = [-f[2] / l, 0, f[0] / l], u = [-r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1]], X: number[] = [], Y: number[] = []; for (const a of P) { const e = a.map((v, i) => v - eye[i]), z = Math.max(1, e[0] * f[0] + e[1] * f[1] + e[2] * f[2]); X.push((e[0] * r[0] + e[2] * r[2]) / z); Y.push((e[0] * u[0] + e[1] * u[1] + e[2] * u[2]) / z); }
    const [x0, x1, y0, y1] = [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)]; need = Math.max(0.55 * (y1 - y0) / CLEAR.half, 0.62 * (x1 - x0) / aspect /* an eased sail stands out beside her */, 0.06); const x = (x0 + x1) / 2, y = (y0 + y1) / 2 - CLEAR.up * need, g = f.map((v, i) => v + x * r[i] + y * u[i]), m = Math.hypot(...g); f = g.map(v => v / m);
  }
  return { eye, target: f.map((v, i) => eye[i] + d * v), fov: 2 * Math.atan(need) * 180 / Math.PI };
}
// The views of the page itself, on a phone on its side: a little wider and lower, or the hull is behind the bar
export function above(cam: { eye: number[]; target: number[]; fov: number }, aspect: number) { if (aspect <= 1.3) return cam; const h = 1.2 * Math.tan(cam.fov * Math.PI / 360), d = Math.hypot(...cam.target.map((v, i) => v - cam.eye[i])); return { eye: cam.eye, target: [cam.target[0], cam.target[1] - 0.25 * h * d, cam.target[2]], fov: 2 * Math.atan(h) * 180 / Math.PI }; }
export function createTape(first: Pose, info: CraftInfo, seconds = 120) {
  const own = !!first.board, wrap = { board: null as unknown, rider: null as unknown, mode: '', wing: null, hug: null, cord: undefined as unknown, info: null as unknown, over: 0 }, fill = (pose: Pose, I: CraftInfo, over: boolean) => { const p = pose as Pose & { hug?: null; cord?: unknown }; wrap.board = p.board || p; wrap.rider = p.rider; wrap.mode = p.mode; wrap.hug = p.hug || null; wrap.cord = p.cord; wrap.info = I; wrap.over = over ? 1 : 0; return wrap as unknown as NonNullable<Taken>; };
  const { rider: _, ...hull } = first as unknown as Bag, extra: Extra[] = [...numbers((own ? first.board : hull) as Bag, 'board.'), ...numbers(first.rider as Bag, 'rider.'), ...numbers(info as Bag, 'info.').filter(e => e[0].split('.').length < 3), ['over', 1]];
  const R = createReplay(seconds, { extra, learns: true }), shown = { pose: null as unknown as Pose, info: {} as CraftInfo, over: false };
  return { get start() { return R.start; }, get end() { return R.end; }, get length() { return R.length; }, bytes: R.bytes, clear() { R.clear(); },
    push: (t: number, pose: Pose, I: CraftInfo, over: boolean) => R.push(t, fill(pose, I, over)),
    at(t: number) { const f = R.frame(t) as unknown as { board: Pose; rider: Pose['rider']; mode: string; info: CraftInfo; over: number } | null; if (!f) return null; if (own) shown.pose = f as unknown as Pose; else { shown.pose = f.board; f.board.rider = f.rider; f.board.mode = f.mode; } shown.info = f.info; for (const k of COUNTS) if (k in f.info) f.info[k] = Math.floor(f.info[k]! + 1e-3); shown.over = f.over >= 0.5; return shown; },
    camera(k: string, wave: Under, aspect: number) { const p = shown.pose; return R.camera(k, { board: p.board || p, rider: p.rider, mode: p.mode, wing: null } as unknown as Parameters<typeof R.camera>[1], wave, aspect); } };
}
export type Tape = ReturnType<typeof createTape>;
