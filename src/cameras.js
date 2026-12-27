// Camera positions as pure functions of (field, time), so a paused or seeked frame is reproducible.
// Lengths scale with the wave: one unit is field.L metres.
import { LM, COLS, META } from './layout.js';
import { rowOf2, smooth } from './field.js';
const mix = (a, b, f) => a + (b - a) * f;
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
// Pass the index being watched to stay on it; without one the answer depends on t alone.
const LINGER = 5, PAN = 2.4, early = (field, i) => { const w = field.wave(i); return w.T - 0.3 * w.tu; };
export function watchUntil(field, i) { const w = field.wave(i), ride = w.T + field.breakSeconds(w); return Math.max(ride, Math.min(ride + LINGER, early(field, i + 1))); }
export function waveAfter(field, i) { const stop = watchUntil(field, i); let n = i + 1; while (early(field, n) < stop - 1) n++; return n; }
export function focusWave(field, t, hint) {
  let i = hint; const p = field.s.period;
  if (i === undefined || t < field.wave(i).T - 2 * p || t > watchUntil(field, i) + 3 * p) { i = Math.floor(t / p) - field.before - 2; while (watchUntil(field, i) < t && i < t / p + 3) i++; }
  while (watchUntil(field, i) <= t) i = waveAfter(field, i);
  const stop = watchUntil(field, i); return { w: field.wave(i), next: field.wave(waveAfter(field, i)), f: smooth(stop - PAN, stop, t) };
}

// Frame of reference at the pocket: where the lip is part-way through its throw.
function pocket(field, w, t, tau) {
  const b = field.def, z = glide(field, w, t, tau), x = field.crestX(w, z, t);
  return { x, z, L: w.L, s: b.dir };
}
// Keeps pace with the peel, then eases to a stop at the end of the reef instead of halting dead.
function glide(field, w, t, tau) { const b = field.def, m = b.reach * 0.9, k = b.reach * 0.07, d = Math.abs(field.peelZ(w, t, tau, { min: 0, max: 9 * m }) - w.zp), e = (d - m) / k; return w.zp + b.dir * Math.max(0, d - k * (e > 30 ? e : Math.log1p(Math.exp(e)))); }
// Middle of the pocket under the falling lip, a little behind its landing: half way along the throw, half way between roof and face.
// With no pocket to sit in, before the lip throws and once the foam has filled it, it waits on the water just in front.
// Reads the section itself, without the ragged lip edge, which would shake the view several times a second.
function tube(field, w, t) {
  const tau = w.td * 0.86, z = glide(field, w, t, tau), j = field.joints(w, z, t), L = w.L, P = c => ({ x: j.crest + L * field.fetch(c, j.row, w, 0), y: L * j.amp * field.fetch(c, j.row, w, 1) }), back = P(LM.cave).x, throwL = Math.max(0, P(LM.tip).x - back) / L, mid = back + 0.5 * throwL * L;
  const cross = (x, from, to) => { let a = P(from); for (let c = from + 1; c <= to; c++) { const b = P(c); if ((a.x <= x) !== (b.x <= x)) return mix(a.y, b.y, (x - a.x) / (b.x - a.x)); a = b; } return a.y; };
  const gap = (cross(mid, LM.tip, LM.cave) - cross(mid, LM.cave, COLS - 1)) / L, k = smooth(0.03, 0.12, gap) * smooth(0.02, 0.12, throwL), x = mid + (1 - k) * 0.25 * L, y = cross(x, LM.cave, COLS - 1) + L * mix(0.13, gap / 2, k);
  return { x, y: k > 0 ? y : Math.max(y, field.layers(x, z, t)[0].y + 0.1 * L), z, L, s: field.def.dir };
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
    follow: { eye: [1.45, 0.14, 1.65], target: [0.28, 0.38, -0.2], fov: 46 }, channel: { eye: [2.3, 0.18, 6.5], target: [0.2, 0.30, 0], fov: 16 },
    shore: { from: [1500, 112, 534], target: [0, -0.25, 0], fov: 8.5 },        // long lens from high on the town's cliff: the fort and its lighthouse in front, the wave behind them
    lineup: { eye: [-2.8, 1.35, 2.2], target: [0.5, 0.25, -0.1], fov: 42 }, // back of the peak, headland and lighthouse beyond
    coast: { target: [1.5, 1.5, 1.3] },
    drone: { eye: [4.4, 2.3, -5.4], target: [0.1, 0.3, 2.0], fov: 42 },    // from the cliff top by the lighthouse, wave running away north
  },
};
// Waits on the shoulder just past the take-off, at the depth where the wave goes over it, and looks back at the peak and up at the surface.
function below(f, w) { const s = f.def.dir, L = w.L, z = w.zp + s * 1.5 * L, o = f.clock(w, z, w.T), c = f.crestX(w, z, w.T + (0.5 * w.td - o.tau) * w.tu); return { eye: [c + 0.8 * L, 0, z], target: [c + 0.35 * L, 0.36 * L, z - s * L], fov: 70, near: 0.05 }; }
// Height of an eye under water: 40% of the way up from the bottom, or higher where the water is murky, but at least 0.6 m clear of it and of the surface, or half way where the water is thinner than that.
const level = (bed, top, clear) => { const gap = Math.min(0.6, (top - bed) / 2); return Math.min(top - gap, Math.max(-clear, bed + Math.max(gap, -0.4 * bed))); };
// Seafloor under a camera, or the level stand-in until the maps have loaded.
const ground = (f, x, z) => !f.floor ? -f.def.bed : f.coast && !f.floor.inside(x, z) ? f.coast.height(x, z) : f.floor.height(x, z); // past the map's edge, the hills of src/coast.js
function view(f, name, w, t) {
  if (name === 'under') return below(f, w);
  if (name === 'barrel') { const p = tube(f, w, t), { L, s } = p; return { eye: [p.x, p.y, p.z], target: [p.x + 0.32 * L, p.y + 0.02 * L, p.z + s * 2 * L], fov: 82, near: 0.05 }; }
  const v = { ...(BASE[name] || BASE.follow), ...OWN[f.key]?.[name] }, p = pocket(f, w, t, w.td * v.at), { L, s } = p, at = ([x, y, z]) => [p.x + x * L, y * L, p.z + s * z * L]; return { eye: v.from || at(v.eye), target: at(v.target), fov: v.fov }; // from: a fixed place on land, in metres
}
export function cameraAt(field, name, t, orbit = { yaw: 0, pitch: 0, zoom: 1 }, hint) {
  const { w, next, f } = focusWave(field, t, hint), a = view(field, name, w, t);
  let cam = a;
  const inside = name === 'barrel' || name === 'under'; if (f > 0 && name !== 'barrel') {
    const b = view(field, name, next, t), up = inside ? 0 : 4 * f * (1 - f) * Math.max(0, 1.15 * field.L - Math.min(a.eye[1], b.eye[1])); // a low camera climbs over the wave it is leaving
    cam = { eye: a.eye.map((q, i) => mix(q, b.eye[i], f) + (i === 1 ? up : 0)), target: a.target.map((q, i) => mix(q, b.target[i], f)), fov: a.fov };
  }
  if (orbit.yaw || orbit.pitch || orbit.zoom !== 1) {
    const d = cam.eye.map((q, i) => q - cam.target[i]), r = Math.hypot(...d), yaw = Math.atan2(d[2], d[0]) + orbit.yaw, pitch = Math.max(-0.35, Math.min(1.5, Math.asin(d[1] / r) + orbit.pitch)), R = inside ? r : r * orbit.zoom;
    const o = [Math.cos(pitch) * Math.cos(yaw) * R, Math.sin(pitch) * R, Math.cos(pitch) * Math.sin(yaw) * R];
    if (inside) cam = { ...cam, target: cam.eye.map((q, i) => q - o[i]), fov: Math.max(30, Math.min(105, cam.fov * orbit.zoom)) };
    else cam = { ...cam, eye: cam.target.map((q, i) => q + o[i]) };
  }
  // Never put the camera under open water.
  if (!inside) { const top = field.layers(cam.eye[0], cam.eye[2], t)[0].y; if (cam.eye[1] < top + 0.09 * field.L) cam = { ...cam, eye: [cam.eye[0], top + 0.09 * field.L, cam.eye[2]] }; }
  if (name === 'under') { const [x, , z] = cam.eye, bed = ground(field, x, z), L = field.layers(x, z, t), y = level(bed, L[L.length - 1].y, 1.4 / (field.def.water.absorb[1] + field.def.water.murk)), up = y - cam.eye[1]; cam = { ...cam, eye: [x, y, z], target: [cam.target[0], cam.target[1] + up, cam.target[2]] }; }
  else { const y = ground(field, cam.eye[0], cam.eye[2]) + 1.7; if (cam.eye[1] < y) cam = { ...cam, eye: [cam.eye[0], y, cam.eye[2]] }; } // nor inside the ground
  cam.focus = name === 'under' ? cam.eye[2] : field.peelZ(w, t, w.td * 0.5, { min: -field.def.reach, max: field.def.reach }); cam.wave = w; return cam;
}
