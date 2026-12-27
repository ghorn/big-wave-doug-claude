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
  drone: { name: 'Drone', hint: 'High and wide' },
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
function tube(field, w, t) { // centre of the cavity a little behind the falling lip
  const tau = w.td * 0.86, z = glide(field, w, t, tau), j = field.joints(w, z, t), pts = [];
  for (let c = LM.tip; c <= LM.toe - 10; c += 4) { const p = field.point(w, j, c, z, t, {}); pts.push([p.x, p.y]); }
  const x = pts.reduce((a, p) => a + p[0], 0) / pts.length, lo = Math.min(...pts.map(p => p[1])), hi = Math.max(...pts.map(p => p[1]));
  return { x, y: mix(lo, hi, 0.46), z, L: w.L, s: field.def.dir };
}
const VIEWS = {
  follow(f, w, t) { const p = pocket(f, w, t, w.td * 0.5), { L, s } = p; return { eye: [p.x + 1.45 * L, 0.34 * L, p.z + s * 2.15 * L], target: [p.x + 0.12 * L, 0.27 * L, p.z - s * 0.25 * L], fov: 43 }; },
  channel(f, w, t) { const p = pocket(f, w, t, w.td * 0.55), { L, s } = p; return { eye: [p.x + 1.25 * L, 0.30 * L, p.z + s * 6.5 * L], target: [p.x + 0.12 * L, 0.26 * L, p.z], fov: 15 }; },
  barrel(f, w, t) { const p = tube(f, w, t), { L, s } = p; return { eye: [p.x, p.y, p.z], target: [p.x + 0.32 * L, p.y + 0.02 * L, p.z + s * 2 * L], fov: 82, near: 0.05 }; },
  shore(f, w, t) { const p = pocket(f, w, t, w.td * 0.4), { L, s } = p; return { eye: [p.x + 11 * L, 0.75 * L, p.z + s * 3.6 * L], target: [p.x, 0.22 * L, p.z + s * 0.5 * L], fov: 21 }; },
  lineup(f, w, t) { const p = pocket(f, w, t, w.td * 0.4), { L, s } = p; return { eye: [p.x - 3.6 * L, 1.25 * L, p.z + s * 3.4 * L], target: [p.x + 0.6 * L, 0.1 * L, p.z - s * 0.2 * L], fov: 42 }; },
  drone(f, w, t) { const p = pocket(f, w, t, w.td * 0.4), { L, s } = p; return { eye: [p.x + 5.6 * L, 5.2 * L, p.z + s * 5.2 * L], target: [p.x - 0.2 * L, 0, p.z - s * 0.4 * L], fov: 44 }; },
};
export function cameraAt(field, name, t, orbit = { yaw: 0, pitch: 0, zoom: 1 }, hint) {
  const { w, next, f } = focusWave(field, t, hint), v = VIEWS[name] || VIEWS.follow, a = v(field, w, t);
  let cam = a;
  if (f > 0 && name !== 'barrel') { const b = v(field, next, t); cam = { eye: a.eye.map((q, i) => mix(q, b.eye[i], f)), target: a.target.map((q, i) => mix(q, b.target[i], f)), fov: a.fov }; }
  if (orbit.yaw || orbit.pitch || orbit.zoom !== 1) {
    const d = cam.eye.map((q, i) => q - cam.target[i]), r = Math.hypot(...d), yaw = Math.atan2(d[2], d[0]) + orbit.yaw, pitch = Math.max(-0.35, Math.min(1.5, Math.asin(d[1] / r) + orbit.pitch)), R = name === 'barrel' ? r : r * orbit.zoom;
    const o = [Math.cos(pitch) * Math.cos(yaw) * R, Math.sin(pitch) * R, Math.cos(pitch) * Math.sin(yaw) * R];
    if (name === 'barrel') cam = { ...cam, target: cam.eye.map((q, i) => q - o[i]), fov: Math.max(30, Math.min(105, cam.fov * orbit.zoom)) };
    else cam = { ...cam, eye: cam.target.map((q, i) => q + o[i]) };
  }
  // Never put the camera under open water.
  if (name !== 'barrel') { const top = field.layers(cam.eye[0], cam.eye[2], t)[0].y; if (cam.eye[1] < top + 0.09 * field.L) cam = { ...cam, eye: [cam.eye[0], top + 0.09 * field.L, cam.eye[2]] }; }
  cam.focus = field.peelZ(w, t, w.td * 0.5, { min: -field.def.reach, max: field.def.reach }); cam.wave = w; return cam;
}
