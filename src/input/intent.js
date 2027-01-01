// The one thing a control scheme may write and a vehicle may read. Every number is finite and inside its range, whatever a finger does.
import { WAYS } from './asks.js';
export const clamp = (x, a = -1, b = 1) => !(x === x) ? (a > 0 ? a : b < 0 ? b : 0) : x < a ? a : x > b ? b : x;
export const mix = (a, b, f) => a + (b - a) * f;
export const wrap = a => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
export const RANGE = { roll: [-1, 1], fore: [-1, 1], crouch: [0, 1], twist: [-1, 1], hip: [-1, 1], sheet: [0, 1], wingYaw: [-1, 1], wingTilt: [-1, 1], hand: [0, 1], over: [0, 1] }, KEYS = Object.keys(RANGE);
export const neutral = (o = {}) => { o.roll = o.fore = o.twist = o.hip = o.wingYaw = o.wingTilt = o.hand = o.over = 0; o.hers = 0; o.crouch = 0.35; o.sheet = 0.15; o.look = o.line = null; o.asks = 'turn'; o.waits = false; o.riderCircle = false; o.pressFirst = false; o.smoothAim = false; o.oneResponse = false; o.action = 0; o.assist ??= { G: 1, B: 1, H: 1, S: 0.6 }; return o; };
export function bound(o) {
  for (const k of KEYS) o[k] = clamp(o[k], RANGE[k][0], RANGE[k][1]);
  o.look = o.look === null || !Number.isFinite(o.look) ? null : wrap(o.look); o.line = Number.isFinite(o.line) ? clamp(o.line) : null; /* surfboards on a wave: where along it he wants to go, 0 the line he has; while it is a number the ride does not read roll */ o.asks = WAYS.includes(o.asks) ? o.asks : 'turn'; o.waits = !!o.waits; /* what line means to a surfboard: how hard his path bends, how far he leans, or how much edge he holds against the water */ o.action = o.action ? 1 : 0; // held: stand up, let go of the rope, take or drop the wing. Never pumping
  const a = o.assist; a.G = clamp(a.G, 0, 1); a.B = clamp(a.B, 0, 1); a.H = clamp(a.H, 0, 1); a.S = clamp(a.S, 0, 1); return o;
}
