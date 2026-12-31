// Camera positions as pure functions of (field, time), so a paused or seeked frame is reproducible.
// Lengths scale with the wave: one unit is field.L metres.
import { LM, COLS } from './layout.js';
import { smooth } from './field.js'; import { seaCamera } from './seacam.js'; import { edgeOf, viewAt, swing } from './edge.js';
const mix = (a: number, b: number, f: number) => a + (b - a) * f;
import type { Camera } from './draw.js';
import type { Joint, Wave, WaveField } from './field.js';
import type { OpenSea } from './sea.js';
// How the viewer has turned the view
export interface Orbit { yaw: number; pitch: number; zoom: number }
// A camera at work. near: nearest thing drawn; focus: z of the pocket; wave: the one watched; still: it stands in one place; dry: it stays out of the water by itself
export interface Shot extends Camera { near?: number; focus: number; wave: Wave; still?: boolean; dry?: boolean }
type Frame = Camera & Partial<Shot>;
interface Focus { w: Wave; next: Wave; f: number; cut?: boolean }
interface Style { at: number; eye: number[]; target: number[]; fov: number; from?: number[]; boat?: number[]; tall?: number }
// How far a view may be pulled back, as a multiple of its usual distance. Views that only turn the head change their angle instead, and gain nothing beyond 4.
export const pullBack = (name: string) => ['barrel', 'under', 'look', 'rider', 'side', 'helm'].includes(name) ? 4 : name === 'channel' ? 240 : 120; // channel is a long lens and needs more to show as much
export const REACH = 16000; // metres, the furthest an eye goes from what it looks at; twice that for channel
// Nearest thing drawn. Moved out with the eye, or far water, land and bottom would be too close in depth to tell apart and would flicker; never more than a part of the height above the water or the hill below, so nothing below is cut away.
export const nearest = (r: number, height: number) => Math.max(0.12, Math.min(0.02 * r, 0.3 * height));
// Pulled back, a low view also climbs: this share of the extra distance, or the first hill or grove would stand before the wave. Added to the angle, so it starts from nothing at the usual distance and a drag still works.
export const climb = (name: string, zoom: number) => zoom > 1 && ['follow', 'channel', 'shore'].includes(name) ? RISE * (1 - 1 / zoom) : 0;
const RISE = 0.3; // radians; enough for the hills behind all four breaks, see tests/zoom.test.mjs
export const CAMERAS: Record<string, { name: string; hint: string }> = {
  follow: { name: 'Follow', hint: 'Just ahead of the pocket' },
  channel: { name: 'Channel', hint: 'From the shoulder, looking into the barrel' },
  barrel: { name: 'Inside', hint: 'Travelling under the lip' },
  shore: { name: 'Beach', hint: 'Long lens from the beach' },
  lineup: { name: 'Outside', hint: 'Behind the wave, looking in' },
  coast: { name: 'Coast', hint: 'From out at sea, the wave and the land behind it' },
  drone: { name: 'Drone', hint: 'High and wide' },
  under: { name: 'Under', hint: 'Under water near the take-off, wave passing over' },
};

// Which wave a viewer is watching at time t, plus a blend into the one after it.
// The view stays through the whole ride and a few seconds of whitewater, then moves to the next wave still to break.
// A wave that shuts down early is watched for as long as a usual one, so short closeouts bring no quick cuts.
// Pass the index being watched to stay on it; without one the answer depends on t alone.
const LINGER = 5, PAN = 2.4, TURN = 5.6, early = (field: WaveField, i: number) => { const w = field.wave(i); return w.T - 0.3 * w.tu; };
// On a swell with long lulls (field.lulls) a wave not worth riding is left in time for one that is, or the view would miss every other good wave. Elsewhere it is watched like any other.
// A wave that runs into a beach is left soon after: there is only foam on sand to see. When its crest gets to thin water at the end of its reef line, seconds; never on the other breaks.
const aground = (field: WaveField, w: Wave) => { if (!field.def.beach) return Infinity; const d = 0.86 * w.reach, z = w.zp + w.dir * d; return w.T + (field.shoreX(z) - 22 - w.dx + field.bend(z) - 0.63 * w.L) / field.C; };
// The turn to a wave that runs the other way takes SWING seconds, or it would whip round. If that wave breaks so soon that the view would have to leave this one while it still breaks, and then show empty water, there is no turn: the view stays to the end and cuts to the other wave, as a film would.
const SWING = 4.8, SPARE = 0.5;
export function cuts(field: WaveField, i: number) { const w = field.wave(i), n = field.wave(i + 1), end = w.T + field.breakSeconds(w); return w.dir !== n.dir && early(field, i + 1) + 0.9 - SWING < end - SPARE && n.T + field.breakSeconds(n) - end > 3; }
export function watchUntil(field: WaveField, i: number) { const w = field.wave(i), ride = w.T + field.breakSeconds(w); if (cuts(field, i)) return Math.max(ride, Math.min(w.T + field.rideTime, early(field, i + 1))); let end = Math.max(ride, aground(field, w)) + 5.5; if (field.lulls && !field.worth(w)) for (let n = i + 1; n < i + 4; n++) if (field.worth(field.wave(n))) { end = Math.min(end, early(field, n)); break; } return Math.min(end, Math.max(ride, Math.min(Math.max(ride, w.T + field.rideTime) + LINGER, early(field, i + 1) + (w.dir === field.wave(i + 1).dir ? 0 : 0.9)))); } // the long turn to a wave that runs the other way may end as its lip starts to throw
export function waveAfter(field: WaveField, i: number) { if (cuts(field, i)) return i + 1; const stop = watchUntil(field, i); let n = i + 1; while (early(field, n) < stop - 1) n++; return n; }
export function focusWave(field: WaveField | OpenSea, t: number, hint?: number): Focus {
  if (field.open) { const w = field.wave(0) as unknown as Wave; return { w, next: w, f: 0 }; } // open water: src/seacam.js
  let i = hint; const p = field.s.period;
  if (i === undefined || t < field.wave(i).T - 2 * p || t > watchUntil(field, i) + 3 * p) i = 12 * Math.floor((Math.floor(t / p) - field.before - 14) / 12); // from a fixed wave well before this one, so that the same waves are skipped whenever one asks
  while (watchUntil(field, i) <= t) i = waveAfter(field, i);
  const stop = watchUntil(field, i), w = field.wave(i), next = field.wave(waveAfter(field, i)); if (cuts(field, i)) return { w, next, f: 0, cut: true }; return { w, next, f: smooth(stop - (w.dir === next.dir ? PAN + Math.min(TURN - PAN, Math.abs(w.zp - next.zp) / 80) : Math.max(SWING, Math.min(TURN, stop - w.T - field.breakSeconds(w)))), stop, t) }; // slower when the next wave peaks far away or runs the other way
}

// Where the crest is, over a stretch of 1.4 wave lengths of it: sections that fall early bend it by metres (src/lineup.js), and a camera that runs past them should not copy that.
export const ridge = (field: WaveField, w: Wave, z: number, t: number) => { let x = 0; for (let i = -2; i <= 2; i++) x += [6, 4, 1][Math.abs(i)] / 16 * field.crestX(w, z + i * 0.35 * w.L, t); return x; };
// How tall it is thereabouts, the tall places counting most. Its lumps are a wave length or two apart along the crest, and a view that crosses it at 150 m a second and rises over each of them would nod.
const LUMPS = [252, 210, 120, 45, 10, 1], tallness = (field: WaveField, w: Wave, z: number, t: number) => { const j = {} as Joint; let h = 0; for (let i = -5; i <= 5; i++) { field.crestX(w, z + i * 0.6 * w.L, t, j); h += LUMPS[Math.abs(i)] / 1024 * j.amp ** 4; } return h ** 0.25; };
// Frame of reference at the pocket: where the lip is part-way through its throw.
function pocket(field: WaveField, w: Wave, t: number, tau: number) {
  const z = glide(field, w, t, tau), x = ridge(field, w, z, t);
  return { x, z, L: Math.sqrt(w.L * field.L), s: w.dir }; // half way to a fixed distance, or a small wave would fill the frame like a big one
}
// Keeps pace with the peel, then eases to a stop at the end of the reef instead of halting dead. It never chases a part that falls all at once: it follows a reef line no straighter than
// 0.65 of the break's usual one, stops where the wave starts to shut down, and near the peak if the whole wall goes together or the wave only caps.
function glide(field: WaveField, w: Wave, t: number, tau: number) {
  const least = 0.65 * field.tan, tan = Math.max(w.tan, least), m = w.limit < 2 || w.tan < least && w.after <= 1 ? w.reach * 0.35 : Math.min(w.reach * 0.9, w.after < 1 ? w.fast : Infinity), k = w.reach * 0.07;
  const v: Wave = { ...w, tan, after: Math.max(w.tan * w.after, least) / tan }, lead = 0.6 * (field.ride(v, m) - field.ride(w, m)); // slower than the break, so it sets off early
  // The wave opens at its peak at boundless speed (see clock()), and a view that did so would jerk. So time eases in around that moment: the view sets off a little sooner, and half a second later it is where it should be.
  const open = w.T + tau * w.tu, ease = 0.25 * w.tu, e0 = (t + lead - open) / ease, when = open + ease * (e0 > 30 ? e0 : Math.log1p(Math.exp(e0)));
  const far = Math.abs(field.peelZ(v, when, tau, { min: 0, max: 9 * m }) - w.zp), e = (far - m) / k, d = Math.max(0, far - k * (e > 30 ? e : Math.log1p(Math.exp(e))) + swing(field, w, t, tau)); return w.zp + w.dir * d * (1 - Math.exp(-((d / w.L / 2) ** 2))); // and goes along with the edge's surges and stalls, smoothed. The edge leaves the peak at any speed it likes, and late where it stalls there; a camera has to get going, so the slow start comes last
}
// Middle of the pocket under the falling lip, a little behind its landing: half way along the throw, half way between roof and face.
// With no pocket to sit in, before the lip throws and once the foam has filled it, it waits on the water just in front.
// On a wave that can be ridden it takes the line of a rider who knows what is coming (src/edge.js): he races ahead of a section and waits where the edge stalls. Reads the section itself, without the ragged lip edge, which would shake the view several times a second.
const OPEN = 0.3, CLEAR = .5;
function tube(field: WaveField, w: Wave, t: number) {
  const tau = w.td * 0.86, z = edgeOf(field, w).made ? w.zp + w.dir * viewAt(field, w, t) : glide(field, w, t, tau), j = field.joints(w, z, t), L = w.L, P = (c: number) => ({ x: j.crest + L * field.fetch(c, j.row, j, 0), y: L * j.amp * field.fetch(c, j.row, j, 1) }), back = P(LM.cave).x, throwL = Math.max(0, P(LM.tip).x - back) / L, mid = back + 0.5 * throwL * L;
  const cross = (x: number, from: number, to: number) => { let a = P(from); for (let c = from + 1; c <= to; c++) { const b = P(c); if ((a.x <= x) !== (b.x <= x)) return mix(a.y, b.y, (x - a.x) / (b.x - a.x)); a = b; } return a.y; };
  const gap = (cross(mid, LM.tip, LM.cave) - cross(mid, LM.cave, COLS - 1)) / L, k = smooth(0.06, 0.2, gap) * smooth(0.05, 0.2, throwL), x = mid + (1 - k) * 0.25 * L, face = cross(x, LM.cave, COLS - 1), past = x - back - throwL * L, roof = Math.max(0, (past < 0 ? cross(x, LM.tip, LM.cave) : P(LM.tip).y) - face), y = face + Math.min(L * mix(0.13, gap / 2, k), roof * 0.4 + 2 * Math.max(0, past)); // under a low lip no higher than 0.4 of the way, or the eye is in it; past its tip that limit rises, and does not vanish at once
  const lift = k < OPEN ? Math.max(0, field.layers(x, z, t)[0].y + 0.1 * L - y) * (1 - smooth(0, OPEN, k)) : 0; // out of the foam where there is no pocket; little by little as one opens or shuts, or the eye would jump
  return { x, y: y + lift, z, L, s: w.dir };
}
// The tube opens, pinches and shifts within metres (src/lineup.js): the eye takes the mean of where it would be over 1 s around now, so a pinch moves it without a jolt.
// Twice as many looks as the shape of the mean needs: at 0.16 s apart each one met the next finger of the lip in the same place, and the view shook with them.
const NEAR = [0.204, 0.1876, 0.146, 0.0963, 0.0537, 0.0253, 0.0101].map((g, i, a) => g / a.reduce((s, q, k) => s + (k ? 2 : 1) * q, 0));
const riding = (field: WaveField, w: Wave, t: number) => { const o = tube(field, w, t); let x = 0, y = 0, z = 0; for (let i = -6; i <= 6; i++) { const p = i ? tube(field, w, t + i * 0.08) : o, g = NEAR[Math.abs(i)]; x += g * p.x; y += g * p.y; z += g * p.z; } o.x = x; o.y = y; o.z = z; return o; };
// Views as offsets from the pocket: [shoreward, up, down the line], in wave lengths L. at = moment of the throw the camera keeps level with, as a share of the fall.
const BASE: Record<string, Style> = {
  follow: { at: 0.5, eye: [1.45, 0.34, 2.15], target: [0.12, 0.27, -0.25], fov: 43 }, channel: { at: 0.55, eye: [1.25, 0.30, 6.5], target: [0.12, 0.26, 0], fov: 15 },
  shore: { at: 0.4, eye: [11, 0.75, 3.6], target: [0, 0.22, 0.5], fov: 21 }, lineup: { at: 0.4, eye: [-3.6, 1.25, 3.4], target: [0.6, 0.1, -0.2], fov: 42 }, drone: { at: 0.4, eye: [5.6, 5.2, 5.2], target: [-0.2, 0, -0.4], fov: 44 }, coast: { at: 0.6, eye: [-8, 2.3, 4], target: [1.5, 1.6, -0.6], fov: 40 },
};
// Tall waves are shot from low on the water so they stand over the horizon. The land behind is real (src/coast.js), so these views also decide what is seen of it.
const OWN: Record<string, Record<string, Partial<Style>>> = {
  teahupoo: { follow: { target: [0.32, 0.20, -0.30] }, channel: { boat: [185, 2.6, 222], tall: 1.55, target: [0.35, 0.16, 0] } }, // the lip lands further out and lower. A boat waits in the pass and turns with the wave, so the opening is first seen from the side and at the end from in front
  pipeline: { shore: { eye: [12.8, 0.33, 3.4], target: [0, 0.24, 0.5], fov: 14 } }, // eye level where the sand begins
  mavericks: {
    follow: { eye: [1.65, 0.16, 2.05], target: [0.22, 0.31, -0.2], fov: 41 }, channel: { eye: [1.9, 0.17, 6.5], target: [0.12, 0.28, 0], fov: 14.5 },
    shore: { eye: [9.5, 0.30, 4.4], target: [0, 0.28, 0.2], fov: 18 },
    lineup: { eye: [-3.0, 1.3, 1.7], target: [0.7, 0.15, -0.3], fov: 42 }, // over the back of the wave to the rocks and the bluff behind them
    coast: { target: [1.5, 1.6, -3.3] }, // the bluff and its white domes in the picture, also on a phone held upright
  },
  jaws: {
    follow: { eye: [1.65, 0.16, 2.05], target: [0.22, 0.31, -0.2], fov: 41 }, channel: { eye: [1.9, 0.17, 6.5], target: [0.12, 0.28, 0], fov: 14.5 }, // as at Mavericks
    shore: { from: [749, 51, 212.8], target: [0, 0.15, 0.6], fov: 12 }, // from the rim of the cliff, at eye level, where people stand and watch
    lineup: { eye: [-3.0, 1.3, 1.7], target: [0.7, 0.15, -0.3], fov: 42 },
  },
  waimea: {
    follow: { eye: [1.65, 0.16, 2.05], target: [0.22, 0.31, -0.2], fov: 41 }, channel: { eye: [1.9, 0.17, 6.5], target: [0.12, 0.28, 0], fov: 14.5 }, // as at Mavericks, whose wave it has
    shore: { from: [537, 22.4, 505], target: [0, 0.15, 0.6], fov: 12 }, // from the road round the south side of the bay, at eye level
    lineup: { eye: [-3.0, 1.3, 1.7], target: [0.7, 0.15, -0.3], fov: 42 },
  },
  sunset: {
    follow: { eye: [1.65, 0.16, 2.05], target: [0.22, 0.31, -0.2], fov: 41 }, channel: { eye: [1.9, 0.17, 6.5], target: [0.12, 0.28, 0], fov: 16 },
    shore: { from: [735, 7, 330], target: [0, 0.15, 0.6], fov: 9 }, // from the top of the beach, at eye level
    lineup: { eye: [-3.0, 1.3, 1.7], target: [0.7, 0.15, -0.3], fov: 42 },
  },
  wedge: {
    follow: { eye: [1.65, 0.16, 2.05], target: [0.22, 0.31, -0.2], fov: 41 }, channel: { eye: [1.9, 0.17, 6.5], target: [0.12, 0.28, 0], fov: 16 },
    shore: { from: [100, 5.6, -78], target: [-1, 0.1, 3.4], fov: 40 }, // from the top of the beach, at eye level
    lineup: { eye: [-3.0, 1.3, 1.7], target: [0.7, 0.15, -0.3], fov: 42 },
  },
  nazare: {
    follow: { eye: [1.25, 0.08, 1.3], target: [0.22, 0.25, -0.16], fov: 46 }, channel: { eye: [1.8, 0.12, 5.1], target: [0.16, 0.20, 0], fov: 15 },
    shore: { from: [1500, 112, 534], target: [0, -0.2, 0], fov: 8.5 },        // long lens from high on the town's cliff: the fort and its lighthouse in front, the wave behind them
    lineup: { eye: [-2.2, 1.06, 1.7], target: [0.4, 0.2, -0.08], fov: 42 }, // back of the peak, headland and lighthouse beyond
    coast: { target: [1.5, 1.5, 1.3] },
    drone: { eye: [3.45, 1.8, -4.2], target: [0.1, 0.22, 1.6], fov: 42 },    // from the cliff top by the lighthouse, wave running away north
  },
};
// Waits on the shoulder just past the take-off, at the depth where the wave goes over it, and looks back at the peak and up at the surface.
function below(f: WaveField, w: Wave): Frame { const s = w.dir, L = w.L, z = w.zp + s * 1.5 * L, o = f.clock(w, z, w.T), c = f.crestX(w, z, w.T + (0.5 * w.td - o.tau) * w.tu); return { eye: [c + 0.8 * L, 0, z], target: [c + 0.35 * L, 0.36 * L, z - s * L], fov: 70, near: 0.05 }; }
// Height of an eye under water: 40% of the way up from the bottom, or higher where the water is murky, but at least 0.6 m clear of it and of the surface, or half way where the water is thinner than that.
const level = (bed: number, top: number, clear: number) => { const gap = Math.min(0.6, (top - bed) / 2); return Math.min(top - gap, Math.max(-clear, bed + Math.max(gap, -0.4 * bed))); };
// Seafloor under a camera, or the level stand-in until the maps have loaded.
const ground = (f: WaveField, x: number, z: number) => !f.floor ? -f.def.bed : f.coast && !f.floor.inside(x, z) ? f.coast.height(x, z) : f.floor.height(x, z); // past the map's edge, the hills of src/coast.js
function view(f: WaveField, name: string, w: Wave, t: number): Frame {
  if (name === 'under') return below(f, w);
  if (name === 'barrel') { const p = riding(f, w, t), { L, s } = p; return { eye: [p.x, p.y, p.z], target: [p.x + 0.32 * L, p.y + 0.02 * L, p.z + s * 2 * L], fov: 82, near: 0.05, dry: true }; }
  const v = { ...(BASE[name] || BASE.follow), ...OWN[f.key]?.[name] }, p = pocket(f, w, t, w.td * v.at), { L, s } = p, at = ([x, y, z]: number[]) => [p.x + x * L, y * L, p.z + s * z * L], eye = v.from || at(v.eye);
  if (v.boat) { // it lies at x or further in, clear of the wave where it is itself, and of the shoulder in between: that bends ahead late in a ride, on small waves most, and would hide the tube
    const [x, y, z] = v.boat, zb = f.def.dir * z, target = at(v.target), wide = 0.3 * w.L; let sum = 1 + Math.exp(Math.min(500, (f.crestX(w, zb, t) + 1.9 * w.L - x) / wide));
    for (const q of [0.3, 0.45, 0.6, 0.75, 0.9]) sum += Math.exp(Math.min(500, (p.x + (ridge(f, w, mix(p.z, zb, q), t) + CLEAR * w.L - p.x) / q - x) / wide)); // the line from the pocket to the eye passes CLEAR in front of the crest
    const eye = [x + wide * Math.log(sum), y, zb]; return { eye, target, fov: Math.max(6, Math.min(30, 114.6 * Math.atan(v.tall! * L / 2 / Math.hypot(eye[0] - target[0], zb - target[2])))), still: true }; } // the lens keeps the wave the same height in the picture
  let fov = v.fov; if (name === 'shore' && f.def.beach && !v.from) { const far = eye[0] - p.x, over = (eye[0] - f.shoreX(eye[2])) / 4, x = eye[0] - 4 * (over > 30 ? over : Math.log1p(Math.exp(over))); eye[0] = x; fov = Math.min(30, 114.6 * Math.atan(Math.tan(fov / 114.6) * Math.hypot(far, v.eye[2] * L) / Math.hypot(x - p.x, v.eye[2] * L))); } // stands where the sand begins, not behind the top of the beach; the lens keeps the wave the same size
  if (!v.from && v.eye[0] > 0) { const d = (ridge(f, w, eye[2], t) + (name === 'channel' ? 2.6 : 1.6) * w.L - eye[0]) / (0.2 * w.L); eye[0] += 0.2 * w.L * (d > 30 ? d : Math.log1p(Math.exp(d))); } // a small or slow wave runs ahead on the shoulder: stay in front of it
  return { eye, target: at(v.target), fov, still: !!v.from }; // from: a fixed place on land, in metres
}
// Where the water gets thinner than SHOAL, as x for every 4 m along the reef, looked for every 2 m, the finest grid of the maps, so that no single boulder is stepped over: the most seaward such place within 8 m, then smoothed. A camera low on the water stays outside this line. Worked out once per break from the map.
const SHOAL = 0.56, EDGE = 600, STEP = 4, shoals = new WeakMap<object, { key: string; x: number[] }>();
function shoalAt(field: WaveField, z: number) {
  const f = field.floor; if (!f) return Infinity; let S = shoals.get(f); if (!S || S.key !== f.key) { const n = 2 * EDGE / STEP + 1, a = Array.from({ length: n }, (_, k) => { let x = -60; for (const z = k * STEP - EDGE; x < 500; x += 2) if (f.height(x, z) > -SHOAL || f.height(x, z + STEP / 2) > -SHOAL) break; return x; }), low = a.map((_, k) => Math.min(...a.slice(Math.max(0, k - 2), k + 3))); S = { key: f.key, x: low.map((_, k) => { let s = 0, q = 0; for (let i = -2; i <= 2; i++) { const g = 3 - Math.abs(i); s += g * low[Math.max(0, Math.min(n - 1, k + i))]; q += g; } return s / q; }) }; shoals.set(f, S); }
  const u = Math.max(0, Math.min(S.x.length - 1.001, (z + EDGE) / STEP)), i = Math.floor(u); return mix(S.x[i], S.x[i + 1], u - i);
}
// Steps back from thin water, and up by 3 m at most, so that the foam runs through under the eye and on to the beach.
function afloat(field: WaveField, name: string, cam: Frame) {
  if (name !== 'follow' && name !== 'channel' || cam.still) return cam; const [x, y, z] = cam.eye, e = (x - shoalAt(field, z)) / 1.5, back = 1.5 * (e > 30 ? e : Math.log1p(Math.exp(e))); return back > 1e-3 ? { ...cam, eye: [x - back, y + 3 * (1 - Math.exp(-back / 6)), z] } : cam;
}
// The view of wave w, a share f of the way to that of the next.
function route(field: WaveField, name: string, w: Wave, next: Wave, f: number, t: number) {
  const a = view(field, name, w, t);
  let cam = a;
  const inside = name === 'barrel' || name === 'under'; if (f > 0 && name !== 'barrel') {
    const b = view(field, name, next, t), up = a.still || inside ? 0 : (1 - (1 - Math.min(1, f / 0.12)) ** 2) * (1 - smooth(0.3, 1, f)) * Math.max(0, 1.15 * w.L - Math.min(a.eye[1], b.eye[1])) * mix(0.35, 1, smooth(0.5, 3, aground(field, w) - w.T - field.breakSeconds(w))); // a low camera climbs over the wave it is leaving, and looks up less than it climbs, so it does not nod. It climbs less over one that has run aground and is only foam by then
    const target = a.target.map((q, i) => mix(q, b.target[i], f) + (i === 1 ? 0.6 * up : 0)), arm = (v: Frame) => [Math.atan2(v.eye[2] - v.target[2], v.eye[0] - v.target[0]), Math.hypot(v.eye[0] - v.target[0], v.eye[2] - v.target[2])], [p, P] = arm(a), [q, Q] = arm(b), yaw = p + f * Math.atan2(Math.sin(q - p), Math.cos(q - p)), r = mix(P, Q, f); // swings round the wave when the next one runs the other way
    cam = a.still || inside ? { ...a, eye: a.eye.map((q, i) => mix(q, b.eye[i], f)), target: a.target.map((q, i) => mix(q, b.target[i], f)) } : { eye: [target[0] + r * Math.cos(yaw), mix(a.eye[1], b.eye[1], f) + up, target[2] + r * Math.sin(yaw)], target, fov: a.fov };
  }
  return afloat(field, name, cam);
}
// When the lip first starts to fall near the peak: a section there may go before w.T.
const drops = new WeakMap<Wave, number>(); function dropOf(field: WaveField, w: Wave) { let a = drops.get(w); if (a === undefined) { a = Infinity; for (let i = -4; i <= 4; i++) a = Math.min(a, w.T - field.clock(w, w.zp + i * 0.375 * w.L, w.T).tau * w.tu); drops.set(w, a); } return a; }
export function cameraAt(field: WaveField | OpenSea, name: string, t: number, orbit: Orbit = { yaw: 0, pitch: 0, zoom: 1 }, hint?: number): Shot {
  if (field.open) return seaCamera(field, name, t, orbit) as unknown as Shot;
  const { w, next, f, cut } = focusWave(field, t, hint), inside = name === 'barrel' || name === 'under'; let cam = route(field, name, w, next, f, t); const route0 = cam.eye;
  if (orbit.yaw || orbit.pitch || orbit.zoom !== 1) {
    const d = cam.eye.map((q, i) => q - cam.target[i]), r = Math.hypot(...d), yaw = Math.atan2(d[2], d[0]) + orbit.yaw, pitch = Math.max(-0.35, Math.min(1.5, Math.asin(d[1] / r) + climb(name, orbit.zoom) + orbit.pitch)), R = inside ? r : Math.min(r * orbit.zoom, Math.max(r, name === 'channel' ? 2 * REACH : REACH));
    const o = [Math.cos(pitch) * Math.cos(yaw) * R, Math.sin(pitch) * R, Math.cos(pitch) * Math.sin(yaw) * R];
    if (inside) cam = { ...cam, target: cam.eye.map((q, i) => q - o[i]), fov: Math.max(30, Math.min(105, cam.fov * orbit.zoom)) };
    else cam = { ...cam, eye: cam.target.map((q, i) => q + o[i]) };
  }
  // On the way to another wave the eye may cross crests at 5 m a frame. It climbs over them ahead of time: each crest counts as a hill as wide as the way eye and crest close in a fifth of a second.
  if (!inside && f > 0) { const [x, y, z] = cam.eye, q = focusWave(field, t - 0.02, w.i), from = route(field, name, w, next, q.w.i === w.i ? q.f : 0, t - 0.02).eye, v = Math.hypot(route0[0] - from[0], route0[2] - from[2]) / 0.02, wide = 0.6 * field.L + 0.2 * v * (1 + field.C / (v + field.C));
    const { w: near } = field.strip(x, z, t); let h = 0; for (let i = near.i - 1; i <= near.i + 1; i++) { const n = field.wave(i), j = {} as Joint, c = field.crestX(n, z, t, j), d = (x - c) / wide; let top = 0; if (Math.abs(d) < 6) { for (let q = 30; q < 130; q += 9) top = Math.max(top, field.fetch(q, j.row, n, 1)); top *= tallness(field, n, z, t); } h += (n.L * (top + 0.2 * j.life) / (1 + d * d) ** 2) ** 4; }
    const e = (h ** 0.25 - y) / (0.03 * wide), up = 0.03 * wide * (e > 30 ? e : Math.log1p(Math.exp(e))) * smooth(0, 0.12, f) * (1 - smooth(0.96, 1, f)); cam = { ...cam, eye: [x, y + up, z], target: [cam.target[0], cam.target[1] + 0.6 * up, cam.target[2]] }; }
  // Never put the camera under open water.
  if (!inside) { const lift = field.layers(cam.eye[0], cam.eye[2], t)[0].y + 0.09 * mix(w.L, next.L, f) - cam.eye[1], [x, y, z] = cam.eye, [X, Y, Z] = cam.target; if (lift > 0) cam = { ...cam, eye: [x, y + lift, z], target: [X, Y + 0.6 * lift, Z] }; }
  if (name === 'under') { const [x, , z] = cam.eye, bed = ground(field, x, z), L = field.layers(x, z, t), y = level(bed, L[L.length - 1].y, 1.4 / (field.def.water.absorb[1] + field.def.water.murk)), up = y - cam.eye[1]; cam = { ...cam, eye: [x, y, z], target: [cam.target[0], cam.target[1] + up, cam.target[2]] }; }
  else { const y = ground(field, cam.eye[0], cam.eye[2]) + 1.7; if (cam.eye[1] < y) cam = { ...cam, eye: [cam.eye[0], y, cam.eye[2]] }; } // nor inside the ground
  if (!inside && orbit.zoom > 1) cam.near = nearest(Math.hypot(...cam.eye.map((q, i) => q - cam.target[i])), cam.eye[1] - Math.max(1.5 * w.L, ground(field, cam.eye[0], cam.eye[2])));
  // Where the renderer packs its rows. On the way to the next wave it runs a little ahead of the view, so that it is there before that wave's first lip falls, and it never jumps.
  const at = glide(field, w, t, w.td * 0.5), fall = next === w || cut ? Infinity : dropOf(field, next), lead = Math.max(smooth(0, 0.75, f), smooth(fall - 1.8, fall - 0.2, t)); cam.focus = name === 'under' ? cam.eye[2] : lead > 0 ? mix(at, glide(field, next, t, next.td * 0.5), lead) : at; cam.wave = w; return cam as Shot;
}
