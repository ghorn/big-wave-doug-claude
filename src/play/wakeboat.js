// The boat that makes the wave behind it, in the game: drawing it with its rope, and the views from it and past it. The wave is in src/wake.js, the boat's mesh in boat.js, how he keeps his place in pocket.js. docs/WAKE.md.
//   const boat = createWakeboat(engine); engine.extras.push(boat); await boat.ready(); each picture: boat.hold(game, gear); boat.view(name, t, dt, pose, aspect) -> cam, or null where there is no boat
import { createBoat, place, spotOn, BOAT } from './boat.js'; import { createRope } from './ski.js'; import { createAir } from './sea.js'; import { CONTACT } from '../field.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const REEL = 1.6; // s in which the crew has the rope back in the boat [chosen]
// Where the eye is and where it looks. From: 'boat' in the boat's frame, 'man' from him, along the boat's way. m ahead, up, to the surf side. fov: rad-free degrees, upright. lag: s
const VIEWS = {
  front: { from: 'boat', eye: [0.75, 2.05, -0.35], see: [0, 0.15, 0], fov: 50, lag: 0.12 }, // from the stern, looking back at him
  shoulder: { from: 'man', eye: [-3.6, 1.5, 1.9], see: [3.6, -0.3, -0.9], fov: 58, lag: 0.22 },
  wide: { from: 'man', eye: [0.6, 0.9, 7.6], see: [1.3, -0.15, 0], fov: 52, lag: 0.3 },
  close: { from: 'man', eye: [3.0, 0.45, 1.9], see: [0, 0.05, 0], fov: 46, lag: 0.15 },
};
// Whoever looks from the stern never sees the boat. So on the rope that view begins beside him, with stern, tower, rope and wave in it, stays for a moment and swings round over the side of the boat. s after the ride began: from, to; upright the picture is narrow, so it stands further off
const FIRST = { eye: [-1.6, 1.5, 7.4], tall: [-4.6, 2.2, 8.6], see: [3.3, 0.35, -1.0], fov: 54, from: 2, to: 4 };
export function createWakeboat(engine) {
  let craft = null, rope = null, air = null, job = null, tied = false, dropped = -9, name = '', from = null, began = null; const line = { a: [0, 0, 0], b: [0, 0, 0] }, end = [0, 0, 0], cam = { eye: [0, 0, 0], target: [0, 0, 0], fov: 50, roll: 0, near: 0.12, dry: true }, off = [0, 0, 0], see = [0, 0, 0], pt = new Float64Array(3), out = new Float64Array(CONTACT.stride);
  const wake = () => engine.field?.table ? engine.field : null, now = t => place(wake().boat(t), wake().U, wake().side, t);
  const me = {
    get on() { return !!wake(); },
    ready() { return job ||= (async () => { craft = await createBoat(engine.gl); rope = createRope(engine.gl); air = createAir(engine); })(); },
    // game: does he hang on the rope now? gear.grip: his hands
    hold(game, gear, t) { if (!wake()) return; began = game.plan?.t ?? null; const was = tied; tied = game.mode === 'tow' && game.state !== 'home'; if (tied) for (let i = 0; i < 3; i++) end[i] = (gear.grip[0][i] + gear.grip[1][i]) / 2; else if (was) dropped = t; if (t < dropped) dropped = -9; },
    frame(e, t, c, vp) {
      if (!craft || !wake()) return; const v = air.view(t, c, vp), P = now(t); craft.draw(v, P); const k = tied ? 0 : (t - dropped) / REEL; if (k < 0 || k >= 1) return; const a = spotOn(P, BOAT.tow); for (let i = 0; i < 3; i++) { line.a[i] = a[i]; line.b[i] = end[i] + (a[i] - end[i]) * k * k; } if (k > 0) { const y = wake().height?.(line.b[0], line.b[2], t); if (Number.isFinite(y)) line.b[1] = Math.max(line.b[1], y + 0.05); end[0] += 0; } rope.draw(v, line);
    },
    view(which, t, dt, pose, aspect) {
      const F = wake(); if (!F) return null; const V = VIEWS[which] || VIEWS.front, P = now(t), b = F.boat(t), { c, s } = F.run, q = F.side, m = pose.rider.com, tall = aspect < 1, turn = (p, o) => { o[0] = c * p[0] - s * q * p[2]; o[1] = p[1]; o[2] = s * p[0] + c * q * p[2]; return o; };
      const at = V.from === 'boat' ? spotOn(P, V.eye) : turn(V.eye, [0, 0, 0]).map((v, i) => v + m[i]), to = turn(V.see, [0, 0, 0]).map((v, i) => v + m[i]);
      let fov = V.fov; if (V === VIEWS.front && began !== null) { const u = clamp((t - began - FIRST.from) / (FIRST.to - FIRST.from), 0, 1), w = 1 - u * u * (3 - 2 * u); if (w > 0) { const e = turn(tall ? FIRST.tall : FIRST.eye, [0, 0, 0]), l = turn(FIRST.see, [0, 0, 0]); for (let i = 0; i < 3; i++) { at[i] += (e[i] + m[i] - at[i]) * w; to[i] += (l[i] + m[i] - to[i]) * w; } fov += (FIRST.fov - fov) * w; } }
      // held in the boat's frame, so that nothing lags behind at full speed; what is eased is only how he moves in it
      const cut = name !== which || !(dt > 0) && !from || from === null, f = cut ? 1 : 1 - Math.exp(-dt / V.lag); for (let i = 0; i < 3; i++) { const o = i === 0 ? b.x : i === 2 ? b.z : 0; off[i] += (at[i] - o - off[i]) * f; see[i] += (to[i] - o - see[i]) * f; cam.eye[i] = off[i] + o; cam.target[i] = see[i] + o; } name = which; from = true;
      pt[0] = cam.eye[0]; pt[1] = 1e3; pt[2] = cam.eye[2]; F.contactMany(pt, t, out, 1); cam.eye[1] = Math.max(cam.eye[1], out[0] + 0.35); cam.fov = tall ? Math.min(78, fov * 1.28) : fov; return cam;
    },
    cut() { from = null; name = ''; }, dispose() { craft?.dispose(); rope?.dispose(); air?.dispose?.(); craft = rope = air = job = null; }
  }; return me;
}
// The rope he starts on: tied to the tower, which runs on with the boat. As long as from there to his hands now, so that it neither jerks nor hangs. [the length follows from where he starts: 8 m]
export function hitch(ride, field, t) { const b = field.boat(t), a = spotOn(place(b, field.U, field.side, t), BOAT.tow), r = ride.Xr, { c, s } = field.run; ride.tow = { at: a, v: [c * b.v, 0, s * b.v], rope: Math.hypot(a[0] - r[0], a[1] - r[1], a[2] - r[2]), pull: 0 }; }
