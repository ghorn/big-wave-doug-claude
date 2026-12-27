// Camera positions as pure functions of (field, time), so a paused or seeked frame is reproducible.
// Lengths scale with the wave: one unit is field.L metres.
import { LM, COLS, META } from './layout.js';
import { rowOf2, smooth } from './field.js'; import { seaCamera } from './seacam.js';
const mix = (a, b, f) => a + (b - a) * f;
// How far a view may be pulled back, as a multiple of its usual distance. Views that only turn the head change their angle instead, and gain nothing beyond 4.
export const pullBack = name => ['barrel', 'under', 'look', 'rider', 'side', 'helm'].includes(name) ? 4 : name === 'channel' ? 240 : 120; // channel is a long lens and needs more to show as much
export const REACH = 16000; // metres, the furthest an eye goes from what it looks at; twice that for channel
// Nearest thing drawn. Moved out with the eye, or far water, land and bottom would be too close in depth to tell apart and would flicker; never more than a part of the height above the water or the hill below, so nothing below is cut away.
export const nearest = (r, height) => Math.max(0.12, Math.min(0.02 * r, 0.3 * height));
export const CAMERAS = {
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
const LINGER = 5, PAN = 2.4, TURN = 5.6, early = (field, i) => { const w = field.wave(i); return w.T - 0.3 * w.tu; };
export function watchUntil(field, i) { const w = field.wave(i), ride = w.T + field.breakSeconds(w); return Math.max(ride, Math.min(Math.max(ride, w.T + field.rideTime) + LINGER, early(field, i + 1) + (w.dir === field.wave(i + 1).dir ? 0 : 0.9))); } // the long turn to a wave that runs the other way may end as its lip starts to throw
export function waveAfter(field, i) { const stop = watchUntil(field, i); let n = i + 1; while (early(field, n) < stop - 1) n++; return n; }
export function focusWave(field, t, hint) {
  if (field.open) { const w = field.wave(0); return { w, next: w, f: 0 }; } // open water: src/seacam.js
  let i = hint; const p = field.s.period;
  if (i === undefined || t < field.wave(i).T - 2 * p || t > watchUntil(field, i) + 3 * p) i = 12 * Math.floor((Math.floor(t / p) - field.before - 14) / 12); // from a fixed wave well before this one, so that the same waves are skipped whenever one asks
  while (watchUntil(field, i) <= t) i = waveAfter(field, i);
  const stop = watchUntil(field, i), w = field.wave(i), next = field.wave(waveAfter(field, i)); return { w, next, f: smooth(stop - (w.dir === next.dir ? PAN + Math.min(TURN - PAN, Math.abs(w.zp - next.zp) / 80) : Math.max(4.8, Math.min(TURN, stop - w.T - field.breakSeconds(w)))), stop, t) }; // slower when the next wave peaks far away or runs the other way
}

// Frame of reference at the pocket: where the lip is part-way through its throw.
function pocket(field, w, t, tau) {
  const z = glide(field, w, t, tau), x = field.crestX(w, z, t);
  return { x, z, L: Math.sqrt(w.L * field.L), s: w.dir }; // half way to a fixed distance, or a small wave would fill the frame like a big one
}
// Keeps pace with the peel, then eases to a stop at the end of the reef instead of halting dead. It never chases a part that falls all at once: it follows a reef line no straighter than
// 0.65 of the break's usual one, stops where the wave starts to shut down, and near the peak if the whole wall goes together or the wave only caps.
function glide(field, w, t, tau) {
  const least = 0.65 * field.tan, tan = Math.max(w.tan, least), m = w.limit < 2 || w.tan < least && w.after <= 1 ? w.reach * 0.35 : Math.min(w.reach * 0.9, w.after < 1 ? w.fast : Infinity), k = w.reach * 0.07;
  const v = { ...w, tan, after: Math.max(w.tan * w.after, least) / tan }, lead = 0.6 * (field.ride(v, m) - field.ride(w, m)); // slower than the break, so it sets off early
  const d = Math.abs(field.peelZ(v, t + lead, tau, { min: 0, max: 9 * m }) - w.zp), e = (d - m) / k; return w.zp + w.dir * Math.max(0, d - k * (e > 30 ? e : Math.log1p(Math.exp(e))));
}
// Middle of the pocket under the falling lip, a little behind its landing: half way along the throw, half way between roof and face.
// With no pocket to sit in, before the lip throws and once the foam has filled it, it waits on the water just in front.
// Reads the section itself, without the ragged lip edge, which would shake the view several times a second.
function tube(field, w, t) {
  const tau = w.td * 0.86, z = glide(field, w, t, tau), j = field.joints(w, z, t), L = w.L, P = c => ({ x: j.crest + L * field.fetch(c, j.row, w, 0), y: L * j.amp * field.fetch(c, j.row, w, 1) }), back = P(LM.cave).x, throwL = Math.max(0, P(LM.tip).x - back) / L, mid = back + 0.5 * throwL * L;
  const cross = (x, from, to) => { let a = P(from); for (let c = from + 1; c <= to; c++) { const b = P(c); if ((a.x <= x) !== (b.x <= x)) return mix(a.y, b.y, (x - a.x) / (b.x - a.x)); a = b; } return a.y; };
  const gap = (cross(mid, LM.tip, LM.cave) - cross(mid, LM.cave, COLS - 1)) / L, k = smooth(0.08, 0.14, gap) * smooth(0.08, 0.14, throwL), x = mid + (1 - k) * 0.25 * L, y = cross(x, LM.cave, COLS - 1) + L * mix(0.13, gap / 2, k);
  return { x, y: k > 0 ? y : Math.max(y, field.layers(x, z, t)[0].y + 0.1 * L), z, L, s: w.dir };
}
// Views as offsets from the pocket: [shoreward, up, down the line], in wave lengths L. at = moment of the throw the camera keeps level with, as a share of the fall.
const BASE = {
  follow: { at: 0.5, eye: [1.45, 0.34, 2.15], target: [0.12, 0.27, -0.25], fov: 43 }, channel: { at: 0.55, eye: [1.25, 0.30, 6.5], target: [0.12, 0.26, 0], fov: 15 },
  shore: { at: 0.4, eye: [11, 0.75, 3.6], target: [0, 0.22, 0.5], fov: 21 }, lineup: { at: 0.4, eye: [-3.6, 1.25, 3.4], target: [0.6, 0.1, -0.2], fov: 42 }, drone: { at: 0.4, eye: [5.6, 5.2, 5.2], target: [-0.2, 0, -0.4], fov: 44 }, coast: { at: 0.6, eye: [-8, 2.3, 4], target: [1.5, 1.6, -0.6], fov: 40 },
};
// Tall waves are shot from low on the water so they stand over the horizon. The land behind is real (src/coast.js), so these views also decide what is seen of it.
const OWN = {
  teahupoo: { follow: { target: [0.32, 0.20, -0.30] }, channel: { target: [0.28, 0.20, 0] } }, // the lip lands further out and lower
  pipeline: { shore: { eye: [9, 0.33, 3.4], target: [0, 0.24, 0.5], fov: 19 } }, // eye level on the sand
  mavericks: {
    follow: { eye: [1.65, 0.16, 2.05], target: [0.22, 0.31, -0.2], fov: 41 }, channel: { eye: [1.9, 0.17, 6.5], target: [0.12, 0.28, 0], fov: 14.5 },
    shore: { eye: [9.5, 0.30, 4.4], target: [0, 0.28, 0.2], fov: 18 },
    lineup: { eye: [-3.0, 1.3, 1.7], target: [0.7, 0.15, -0.3], fov: 42 }, // over the back of the wave to the rocks and the bluff behind them
    coast: { target: [1.5, 1.6, -3.3] }, // the bluff and its white domes in the picture, also on a phone held upright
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
function below(f, w) { const s = w.dir, L = w.L, z = w.zp + s * 1.5 * L, o = f.clock(w, z, w.T), c = f.crestX(w, z, w.T + (0.5 * w.td - o.tau) * w.tu); return { eye: [c + 0.8 * L, 0, z], target: [c + 0.35 * L, 0.36 * L, z - s * L], fov: 70, near: 0.05 }; }
// Height of an eye under water: 40% of the way up from the bottom, or higher where the water is murky, but at least 0.6 m clear of it and of the surface, or half way where the water is thinner than that.
const level = (bed, top, clear) => { const gap = Math.min(0.6, (top - bed) / 2); return Math.min(top - gap, Math.max(-clear, bed + Math.max(gap, -0.4 * bed))); };
// Seafloor under a camera, or the level stand-in until the maps have loaded.
const ground = (f, x, z) => !f.floor ? -f.def.bed : f.coast && !f.floor.inside(x, z) ? f.coast.height(x, z) : f.floor.height(x, z); // past the map's edge, the hills of src/coast.js
function view(f, name, w, t) {
  if (name === 'under') return below(f, w);
  if (name === 'barrel') { const p = tube(f, w, t), { L, s } = p; return { eye: [p.x, p.y, p.z], target: [p.x + 0.32 * L, p.y + 0.02 * L, p.z + s * 2 * L], fov: 82, near: 0.05, dry: true }; }
  const v = { ...(BASE[name] || BASE.follow), ...OWN[f.key]?.[name] }, p = pocket(f, w, t, w.td * v.at), { L, s } = p, at = ([x, y, z]) => [p.x + x * L, y * L, p.z + s * z * L], eye = v.from || at(v.eye);
  if (!v.from && v.eye[0] > 0) { const d = (f.crestX(w, eye[2], t) + (name === 'channel' ? 2.6 : 1.6) * w.L - eye[0]) / (0.2 * w.L); eye[0] += 0.2 * w.L * (d > 30 ? d : Math.log1p(Math.exp(d))); } // a small or slow wave runs ahead on the shoulder: stay in front of it
  return { eye, target: at(v.target), fov: v.fov, still: !!v.from }; // from: a fixed place on land, in metres
}
export function cameraAt(field, name, t, orbit = { yaw: 0, pitch: 0, zoom: 1 }, hint) {
  if (field.open) return seaCamera(field, name, t, orbit);
  const { w, next, f } = focusWave(field, t, hint), a = view(field, name, w, t);
  let cam = a;
  const inside = name === 'barrel' || name === 'under'; if (f > 0 && name !== 'barrel') {
    const b = view(field, name, next, t), up = a.still || inside ? 0 : (1 - (1 - Math.min(1, f / 0.12)) ** 2) * (1 - smooth(0.3, 1, f)) * Math.max(0, 1.15 * w.L - Math.min(a.eye[1], b.eye[1])); // a low camera climbs over the wave it is leaving, and looks up less than it climbs, so it does not nod
    const target = a.target.map((q, i) => mix(q, b.target[i], f) + (i === 1 ? 0.6 * up : 0)), arm = v => [Math.atan2(v.eye[2] - v.target[2], v.eye[0] - v.target[0]), Math.hypot(v.eye[0] - v.target[0], v.eye[2] - v.target[2])], [p, P] = arm(a), [q, Q] = arm(b), yaw = p + f * Math.atan2(Math.sin(q - p), Math.cos(q - p)), r = mix(P, Q, f); // swings round the wave when the next one runs the other way
    cam = a.still || inside ? { ...a, eye: a.eye.map((q, i) => mix(q, b.eye[i], f)), target: a.target.map((q, i) => mix(q, b.target[i], f)) } : { eye: [target[0] + r * Math.cos(yaw), mix(a.eye[1], b.eye[1], f) + up, target[2] + r * Math.sin(yaw)], target, fov: a.fov };
  }
  if (orbit.yaw || orbit.pitch || orbit.zoom !== 1) {
    const d = cam.eye.map((q, i) => q - cam.target[i]), r = Math.hypot(...d), yaw = Math.atan2(d[2], d[0]) + orbit.yaw, pitch = Math.max(-0.35, Math.min(1.5, Math.asin(d[1] / r) + orbit.pitch)), R = inside ? r : Math.min(r * orbit.zoom, Math.max(r, name === 'channel' ? 2 * REACH : REACH));
    const o = [Math.cos(pitch) * Math.cos(yaw) * R, Math.sin(pitch) * R, Math.cos(pitch) * Math.sin(yaw) * R];
    if (inside) cam = { ...cam, target: cam.eye.map((q, i) => q - o[i]), fov: Math.max(30, Math.min(105, cam.fov * orbit.zoom)) };
    else cam = { ...cam, eye: cam.target.map((q, i) => q + o[i]) };
  }
  // Never put the camera under open water.
  if (!inside) { const lift = field.layers(cam.eye[0], cam.eye[2], t)[0].y + 0.09 * mix(w.L, next.L, f) - cam.eye[1], [x, y, z] = cam.eye, [X, Y, Z] = cam.target; if (lift > 0) cam = { ...cam, eye: [x, y + lift, z], target: [X, Y + 0.6 * lift, Z] }; }
  if (name === 'under') { const [x, , z] = cam.eye, bed = ground(field, x, z), L = field.layers(x, z, t), y = level(bed, L[L.length - 1].y, 1.4 / (field.def.water.absorb[1] + field.def.water.murk)), up = y - cam.eye[1]; cam = { ...cam, eye: [x, y, z], target: [cam.target[0], cam.target[1] + up, cam.target[2]] }; }
  else { const y = ground(field, cam.eye[0], cam.eye[2]) + 1.7; if (cam.eye[1] < y) cam = { ...cam, eye: [cam.eye[0], y, cam.eye[2]] }; } // nor inside the ground
  if (!inside && orbit.zoom > 1) cam.near = nearest(Math.hypot(...cam.eye.map((q, i) => q - cam.target[i])), cam.eye[1] - Math.max(1.5 * w.L, ground(field, cam.eye[0], cam.eye[2])));
  cam.focus = name === 'under' ? cam.eye[2] : glide(field, w, t, w.td * 0.5); cam.wave = w; return cam;
}
