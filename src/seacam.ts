// Cameras for open water, pure functions of (sea, time) like those in src/cameras.js. Directions are taken from the wind: up is where it comes from, across is its right.
const mix = (a: number, b: number, f: number) => a + (b - a) * f;
import type { Camera } from './draw.js';
import type { OpenSea } from './sea.js';
export const SEACAMS: Record<string, { name: string; hint: string }> = {
  rider: { name: 'Rider', hint: 'Sitting on a board, looking upwind for the next gust' },
  ride: { name: 'Downwind', hint: 'Riding the bumps on a foil, wind behind' },
  side: { name: 'Side', hint: 'Low, looking across the wind' },
  drone: { name: 'Drone', hint: 'High, looking upwind' },
  high: { name: 'Gust map', hint: 'From a small plane: gusts as dark patches' },
  helm: { name: 'Deck', hint: 'From the deck of a ship, 12 m up' }, // the height most pictures of known wind speeds were taken from
};
const smoothHeight = (F: OpenSea, x: number, z: number, t: number) => { let y = 0; for (const s of [-0.5, 0, 0.5]) y += F.at(x, z, t + s, undefined, false).long / 3; return y; }; // eases the bobbing
// at: metres [upwind, up, across] of the eye and of the place it looks at. bob: how much of the waves' rise and fall it follows
const VIEW: Record<string, { eye: number[]; look: number[]; fov: number; bob: number }> = {
  rider: { eye: [0, 1.25, 0], look: [60, -1.2, 9], fov: 58, bob: 1 }, side: { eye: [6, 1.9, -9], look: [-4, 0.3, 24], fov: 52, bob: 0.8 }, helm: { eye: [0, 12, 0], look: [90, -4, 24], fov: 48, bob: 0.15 },
  drone: { eye: [-50, 34, -18], look: [60, 0, 12], fov: 52, bob: 0 }, high: { eye: [-150, 70, -40], look: [450, 0, 60], fov: 50, bob: 0 },
};
// How fast the downwind rider goes: with the waves about the peak of the wind sea, but never slower than a foil flies.
export const rideSpeed = (F: OpenSea) => Math.max(5.5, Math.min(11, F.sea.m0 ? 0.9 * 9.81 / F.sea.wp : 5.5));
export const place = (F: OpenSea, name: string, t: number) => { if (name !== 'ride') return [0, 0]; const d = rideSpeed(F) * t, a = F.head + 0.12; return [d * Math.cos(a), d * Math.sin(a)]; };
export function seaCamera(F: OpenSea, name: string, t: number, orbit = { yaw: 0, pitch: 0, zoom: 1 }) {
  if (!SEACAMS[name]) name = 'rider'; const c = Math.cos(F.head), s = Math.sin(F.head), [px, pz] = place(F, name, t), at = ([u, y, a]: number[]) => [px - u * c - a * s, y, pz - u * s + a * c]; let eye: number[], target: number[], fov, bob;
  if (name === 'ride') { eye = at([7, 2.6, -1.6]); target = at([-20, -0.6, 1]); fov = 58; bob = 0.7; } else { const v = VIEW[name]; eye = at(v.eye); target = at(v.look); fov = v.fov; bob = v.bob; }
  if (bob) { const y = bob * smoothHeight(F, eye[0], eye[2], t); eye[1] += y; target[1] += y; }
  if (orbit.yaw || orbit.pitch || orbit.zoom !== 1) {
    const turn = bob > 0.5 && name !== 'ride', d = eye.map((q, i) => q - target[i]), r = Math.hypot(...d), yaw = Math.atan2(d[2], d[0]) + orbit.yaw, pitch = Math.max(turn ? -0.5 : 0.01, Math.min(1.5, Math.asin(d[1] / r) + orbit.pitch)), R = turn ? r : Math.min(r * orbit.zoom, 16000), o = [Math.cos(pitch) * Math.cos(yaw) * R, Math.sin(pitch) * R, Math.cos(pitch) * Math.sin(yaw) * R];
    if (turn) { target = eye.map((q, i) => q - o[i]); fov = Math.max(12, Math.min(95, fov * orbit.zoom)); } else eye = target.map((q, i) => q + o[i]); // someone on the water turns the head; others fly round what they look at
  }
  const low = Math.max(F.at(eye[0], eye[2], t).y, F.at(eye[0] - 0.4 * c, eye[2] - 0.4 * s, t).y) + 0.45 - eye[1]; if (low > 0) { eye = [eye[0], eye[1] + low, eye[2]]; target = [target[0], target[1] + 0.8 * low, target[2]]; }
  const k = Math.min(1, 25 / Math.hypot(target[0] - eye[0], target[2] - eye[2])), x = mix(eye[0], target[0], k), z = mix(eye[2], target[2], k); return { eye, target, fov, near: orbit.zoom > 1 ? Math.max(0.12, Math.min(0.02 * Math.hypot(...eye.map((q, i) => q - target[i])), 0.3 * (eye[1] - 5))) : undefined, focus: z, wave: { ...F.wave(0), x } }; // where the visible wind gathers
}
// The place on still water a camera looks at, for views that want to be where the eye is: x, z and how far off, m. Never nearer than 8 m, nor further than one can make anything out from that height.
export function gaze(cam: Camera) { const e = cam.eye, f = cam.target.map((v: number, i: number) => v - e[i]), l = Math.hypot(f[0], f[2]) || 1e-6, d = Math.min(Math.max(8, f[1] < -1e-6 ? e[1] / -f[1] * l : Infinity), Math.max(30, 6 * e[1])); return { x: e[0] + f[0] / l * d, z: e[2] + f[2] / l * d, d }; }
