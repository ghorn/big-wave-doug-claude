// The boat that makes the wave behind it, in the game: drawing it with its rope, and the views from it and past it. The wave is in src/wake.js, the boat's mesh in boat.js, how he keeps his place in pocket.js. docs/WAKE.md.
//   const boat = createWakeboat(engine); engine.extras.push(boat); await boat.ready(); each picture: boat.hold(game, gear); boat.view(name, t, dt, pose, aspect) -> cam, or null where there is no boat
import { createBoat, place, spotOn, crewAt, crewRoom, BOAT } from './boat.js'; import { createRope } from './ski.js'; import { createAir } from './sea.js'; import { HullWater } from './hullwater.js'; import { STEP } from './game.js'; import { CONTACT } from '../field.js'; import { Shots } from './shots.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const REEL = 1.6; // s in which the crew has the rope back in the boat [chosen]
// Where the eye is and where it looks. From: 'boat' in the boat's frame, 'man' from him, along the boat's way. m ahead, up, to the surf side. fov: rad-free degrees, upright. lag: s
const VIEWS = {
  front: { from: 'boat', eye: [2.1, 2.75, 0.1], see: [0, 0.1, 0], wide: [0.5, -0.3, -0.25], fov: 50, lag: 0.12 }, // from the tower, looking back at him over the stern: it stays in the picture, or he is a man on a wave in the open sea
  shoulder: { from: 'man', eye: [-3.6, 1.5, 1.9], see: [3.6, -0.3, -0.9], fov: 58, lag: 0.22 },
  wide: { from: 'man', eye: [0.6, 0.9, 7.6], see: [1.3, -0.15, 0], fov: 52, lag: 0.3, tall: { eye: [-5.4, 2.1, 7.6], see: [2.6, 0, 0] } }, // upright from behind him: beside him the boat was cut in two
  close: { from: 'man', eye: [3.0, 0.45, 1.9], see: [0, 0.05, 0], fov: 46, lag: 0.15, tall: { eye: [4.3, 0.6, 2.7], see: [0, 0.05, 0] } },
};
// Upright: where he stands in the picture, across (-1 to 1) and his feet, clear of the buttons: on the left lies "Let go", below the stick
const STAND = { front: 0, shoulder: 0.02, wide: -0.3, close: 0 }, FEET = { front: -0.2, shoulder: -0.27, wide: -0.17, close: -0.24 };
// Whoever looks from the stern never sees the boat. So on the rope that view begins beside him, with stern, tower, rope and wave in it, stays for a moment and swings round over the side of the boat. s after the ride began: from, to; upright the picture is narrow, so it stands further off
// When he climbs up to the stern it would hide him from there: the eye goes up and back over the platform. m behind the transom: from, to; its place then
const STILL = { at: [-3.8, 2.1], part: 0.7, from: 1.2, to: 3.5 }; // his place, m ahead of the transom and to the surf side; how far that place is looked at and not he; m he is off it: from where on he is followed
const NEAR = { from: 2.7, to: 1, eye: [0.1, 3.3, -0.2] };
const FIRST = { eye: [-1.6, 1.5, 7.4], tall: [-4.6, 2.2, 8.6], see: [3.3, 0.35, -1.0], fov: 54, from: 2, to: 4 };
export function createWakeboat(engine) {
  const thrown = new HullWater(), crew = crewRoom(), did = { freed: NaN, fell: NaN }; let him = null, shown = null, craft = null, rope = null, air = null, job = null, tied = false, dropped = -9, name = '', from = null, began = null; const line = { a: [0, 0, 0], b: [0, 0, 0] }, end = [0, 0, 0], cam = { eye: [0, 0, 0], target: [0, 0, 0], fov: 50, roll: 0, near: 0.12, dry: true }, off = [0, 0, 0], see = [0, 0, 0], by = [0, 0], part = [0, 0, 0], pt = new Float64Array(3), out = new Float64Array(CONTACT.stride);
  const wake = () => engine.field?.table ? engine.field : null, now = t => place(wake().boat(t), wake().U, wake().side, t);
  const me = {
    get on() { return !!wake(); },
    ready() { return job ||= (async () => { craft = await createBoat(engine.gl); rope = createRope(engine.gl); air = createAir(engine); })(); },
    // game: does he hang on the rope now? gear.grip: his hands. pose: as he is drawn, now or in a replay
    hold(game, gear, t, pose) { if (!wake()) return; wake().lies = now(t); /* so that the water is left out just where the hull is: src/wakeview.js */ him = pose?.rider.com || null; did.freed = game.begun ? game.since : NaN; did.fell = game.state === 'over' && game.body ? game.plan.t + game.stop * STEP : NaN; began = game.plan?.t ?? null; const was = tied; tied = game.mode === 'tow' && game.state !== 'home'; if (tied) for (let i = 0; i < 3; i++) end[i] = (gear.grip[0][i] + gear.grip[1][i]) / 2; else if (was) dropped = t; if (t < dropped) dropped = -9; },
    // on the title page no game runs, yet he hangs on the rope there: read when it is drawn, or his hands were those of the picture before
    tie(gear) { shown = gear; },
    frame(e, t, c, vp) {
      if (!craft || !wake()) return; if (shown) { tied = true; for (let i = 0; i < 3; i++) end[i] = (shown.grip[0][i] + shown.grip[1][i]) / 2; shown = null; } const v = air.view(t, c, vp), P = now(t); craft.draw(v, P, crewAt(P, him, t, did, crew)); thrown.draw(e, t, c, vp, wake(), P); const k = tied ? 0 : (t - dropped) / REEL; if (k < 0 || k >= 1) return; const a = spotOn(P, BOAT.tow); for (let i = 0; i < 3; i++) { line.a[i] = a[i]; line.b[i] = end[i] + (a[i] - end[i]) * k * k; } if (k > 0) { const y = wake().at(line.b[0], line.b[2], t).y; if (Number.isFinite(y)) line.b[1] = Math.max(line.b[1], y + 0.05); end[0] += 0; } rope.draw(v, line);
    },
    view(which, t, dt, pose, aspect) {
      const F = wake(); if (!F) return null; const V = VIEWS[which] || VIEWS.front, P = now(t), b = F.boat(t), { c, s } = F.run, q = F.side, m = pose.rider.com, tall = aspect < 1, W = tall && V.tall || V, turn = (p, o) => { o[0] = c * p[0] - s * q * p[2]; o[1] = p[1]; o[2] = s * p[0] + c * q * p[2]; return o; };
      const at = V.from === 'boat' ? spotOn(P, V.eye) : turn(W.eye, [0, 0, 0]).map((v, i) => v + m[i]), to = turn(!tall && V.wide || W.see, [0, 0, 0]).map((v, i) => v + m[i]);
      if (V === VIEWS.front) { const u = clamp((NEAR.from + F.inBoat(m[0], m[2], t, by)[0]) / (NEAR.from - NEAR.to), 0, 1), w = u * u * (3 - 2 * u); if (w > 0) { const e = spotOn(P, NEAR.eye); for (let i = 0; i < 3; i++) at[i] += (e[i] - at[i]) * w; } }
      if (V === VIEWS.front) { // it looks more at the wave than at him, so that the wave stands still in the picture and he moves on it; once he is far from his place it follows him
        F.inBoat(m[0], m[2], t, by); const x = STILL.at[0] - by[0], k = STILL.at[1] - by[1], u = clamp((Math.hypot(x, k) - STILL.from) / (STILL.to - STILL.from), 0, 1), g = STILL.part * (1 - u * u * (3 - 2 * u)), o = turn([x * g, 0, k * g], [0, 0, 0]); for (let i = 0; i < 3; i++) { to[i] += o[i]; part[i] = o[i]; } } else part.fill(0);
      let fov = V.fov, early = 0; if (V === VIEWS.front && began !== null) { const u = clamp((t - began - FIRST.from) / (FIRST.to - FIRST.from), 0, 1), w = 1 - u * u * (3 - 2 * u); early = w; if (w > 0) { // round him and ahead of him, at the length of the two ends: straight from one to the other it came so near to him that upright he was out of the picture
        const e = tall ? FIRST.tall : FIRST.eye, l = FIRST.see, x = at[0] - m[0], z = at[2] - m[2], a = c * x + s * z, k = q * (c * z - s * x), r0 = Math.hypot(a, k), r1 = Math.hypot(e[0], e[2]), g0 = Math.atan2(k, a), g = g0 + (Math.atan2(e[2], e[0]) - g0) * w, r = r0 + (r1 - r0) * w - 1.3 * Math.sin(Math.PI * Math.sqrt(w)) /* inside the boards on the tower */, o = turn([r * Math.cos(g), at[1] - m[1] + (e[1] - at[1] + m[1]) * w, r * Math.sin(g)], [0, 0, 0]), v = turn(l, [0, 0, 0]), n = w * w * w; for (let i = 0; i < 3; i++) { at[i] = m[i] + o[i]; to[i] += (v[i] + m[i] - to[i]) * n; } fov += (FIRST.fov - fov) * w; } }
      // held in the boat's frame, so that nothing lags behind at full speed; what is eased is only how he moves in it
      const cut = name !== which || !(dt > 0) && !from || from === null, f = cut ? 1 : 1 - Math.exp(-dt / V.lag); for (let i = 0; i < 3; i++) { const o = i === 0 ? b.x : i === 2 ? b.z : 0; off[i] += (at[i] - o - off[i]) * f; see[i] += (to[i] - o - see[i]) * f; cam.eye[i] = off[i] + o; cam.target[i] = see[i] + o; } name = which; from = true;
      pt[0] = cam.eye[0]; pt[1] = 1e3; pt[2] = cam.eye[2]; F.contactMany(pt, t, out, 1); cam.eye[1] = Math.max(cam.eye[1], out[0] + 0.35); cam.fov = tall ? Math.min(78, fov * 1.28) : fov;
      if (tall) { // what stands at its place in the picture is his place on the wave, for the greater part, and he moves about it
        const e = cam.eye, T = cam.target, n = 1 - early, x = m[0] + part[0] * n, z = m[2] + part[2] * n, k = Math.tan(cam.fov * Math.PI / 360), dx = x - e[0], dz = z - e[2], d = Math.hypot(dx, dz) || 1, yaw = Math.atan2(dz, dx) - Math.atan(q /* on the other side of the boat it is the other way round */ * ((STAND[which] ?? 0) - 0.3 * early) * k * aspect), f = Math.max(1, Math.hypot(T[0] - e[0], T[2] - e[2])); T[0] = e[0] + Math.cos(yaw) * f; T[2] = e[2] + Math.sin(yaw) * f; T[1] = e[1] + f * ((m[1] - 0.95 - e[1]) / d - (FEET[which] ?? -0.2) * k); }
      Shots.prototype.hold(cam, m, aspect, 0.74, 0.92); return cam; // he is whole in the picture, on the way round too
    },
    cut() { from = null; name = ''; }, dispose() { thrown.dispose(engine.gl); craft?.dispose(); rope?.dispose(); air?.dispose?.(); craft = rope = air = job = null; }
  }; return me;
}
// The rope he starts on: tied to the tower, which runs on with the boat. As long as from there to his hands now, so that it neither jerks nor hangs. [the length follows from where he starts: 8 m]
export function hitch(ride, field, t) { const b = field.boat(t), a = spotOn(place(b, field.U, field.side, t), BOAT.tow), r = ride.Xr, { c, s } = field.run; ride.tow = { at: a, v: [c * b.v, 0, s * b.v], rope: Math.hypot(a[0] - r[0], a[1] - r[1], a[2] - r[2]), pull: 0 }; }
