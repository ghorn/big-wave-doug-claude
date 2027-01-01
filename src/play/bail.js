// Standing on a surfboard he pushes from the deck and shapes his entry (leaves). In a fall he can still reach and cover (wishes). For other craft and starts he chooses a move. See docs/BAIL.md.
//   const s = lookRound(state, sea, t); const { move, why } = choose(s); const b = createBail({ state, sea, t }); every step: b.step(t, dt, board); drawing: b.at(t)
// The moves only shape his body (rag.js) and give one push with the legs. All the rest is physics. Nothing here draws or writes to the ocean.
import { Rag, shape, rot, axesQ, sub, add3, scale, dot, cross, unit, N, HIPR, HIPL, NECK, HEAD, SHR, HANDR, HANDL, ANKR, ANKL, KNEER, ELBR, WAIST, BODY } from './rag.js'; import { UPWARD } from './parts.js';
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, len = a => Math.hypot(a[0], a[1], a[2]), UP = [0, 1, 0], flat = (v, d) => { const l = Math.hypot(v[0], v[2]); return l > 1e-3 ? [v[0] / l, 0, v[2] / l] : d; };
// Beyond these he has no choice any more. Our own judgement: a trained surfer still sorts himself out below them.
export const LOST = { tilt: 0.9, spin: 4, air: 0.35, tip: 0.3 }; // his lean away from balance (rad), how fast he turns over (rad/s), seconds without the board under his feet, up axis of the board against the sky (1 flat, 0 on edge)
// And what the choice goes by. shallow: metres of water that a dive needs (pool rules ask 1.5 m and more for a flat racing dive; a surfer comes from higher up and does not see the ground). fast: m/s over the water. lip: s. beside: m to the wall. drop: metres he falls.
export const CHOICE = { shallow: 2.5, fast: 8, slow: 4, lip: 1.5, beside: 2.5, drop: 1.8, clean: 11, turn: 0.35, side: 70 * Math.PI / 180, back: 125 * Math.PI / 180 };
// turn: s he needs to turn over for a dive. clean: m/s up to which he still dives when he faces the way he goes. side, back: from what angle between his chest and his way he goes over a shoulder, and from what angle he goes backwards. Our own judgement too.
// Feet press on the deck and hold by rubbing; they cannot pull on it. What the push gives him, m/s2: want (m/s) over PUSH.time and his weight. v: his way seen from the board, Y: up from the deck, r: board over rider in mass.
// Straight down the water holds the board, along the deck next to nothing does: there a hard push only shoots the light board away from under him.
const pressed = (want, v, Y, r, weight = 9.81) => { const a = add3(scale(want, 1 / PUSH.time), [0, 9.81, 0]), n = Math.max(0, dot(a, Y)), high = Math.max(dot(want, Y), 0.6 * Math.min(len(want), PUSH.most)) /* the board gives no hold sideways, so he jumps up from it */, up = Math.max(n, weight + high / PUSH.time * 0.8) * +(n > 0) * clamp((high - dot(v, Y)) / (0.2 * high), 0, 1), t = sub(a, scale(Y, dot(a, Y))), l = len(t) || 1, d = scale(t, 1 / l), quick = Math.min(len(want), PUSH.most), left = Math.max(0, quick - dot(v, d)), f = Math.min(l, PUSH.grip * up, r * left / 0.03); return add3(scale(Y, up), scale(d, f)); };
export const PUSH = { grip: 0.9 /* wax and bare feet */, most: 2.8, time: 0.2, arm: 0.35 }; // what his legs give (m/s) and in what time; how far from his middle the push can pass, which is all the spin he can make (m)

// The choice. way: the angle from where his chest looks to where he will go (rad, + to his right); slip: the same to where he moves now. For one who lies, the way his head points stands for his chest. s: { kind, mode, tilt, spin, air, tip, speed, depth, wall, lip, drop }. wall: metres to the face beside him, lip: seconds until it is over him, both Infinity when there is none.
export function choose(s) {
  const C = CHOICE, say = (move, why) => ({ move, why }), fast = `${Math.round(s.speed * 3.6)} km/h`;
  if (s.kind !== 'bodysurf' && (s.tilt > LOST.tilt || s.spin > LOST.spin || s.air > LOST.air || s.tip < LOST.tip)) return say('rag', 'Already out of control');
  if (s.kind === 'bodysurf') return s.depth < 1 ? say('flat', 'Stayed flat, it is shallow') : say('tuck', 'Tucked a shoulder, out the back');
  const skid = Math.abs(s.slip || 0), across = skid > C.side && skid < C.back; // the board goes sideways under him
  if (s.rests) return say('tip', 'Tipped off the lounger');
  if (s.kind === 'bodyboard' && s.gentle) return say('ball', 'Cannonball');
  if (s.kind === 'bodyboard') return across ? say('roll', 'Rolled off the side, leash in hand') : say('slide', 'Slid off the back, leash in hand');
  if (s.kind === 'wing') return say('away', 'Let the wing go, jumped clear');
  if (s.kind === 'surffoil') return say('away', 'Jumped clear of the foil');
  if (s.mode === 'tow' && !(s.lip < C.lip)) return across ? say('hip', 'Let go, fell on the hip') : say('sit', 'Let go and sat down');
  if (s.mode === 'prone') return s.lip < C.lip && s.depth > C.shallow ? say('dive', 'Dived under the lip') : across ? say('roll', 'Rolled off the side') : say('slide', 'Slid off the back');
  if (s.depth < C.shallow) return s.drop > C.drop ? say('feet', 'Feet first, shallow reef') : say('flat', 'Fell flat, shallow reef');
  const a = Math.abs(s.way || 0), side = a > C.side, back = a > C.back, near = s.wall < C.beside;
  if (s.time < C.turn) return say('ball', 'No time to dive, tucked up');
  if (s.lip < C.lip && (near || s.speed < C.fast)) return back ? say('ball', 'Tucked up under the lip') : side ? say('shoulder', 'Over the shoulder, under the lip') : say('dive', 'Dived under the lip');
  if (s.speed < C.slow && !near) return back ? say('back', 'Fell off backwards') : side ? say('hip', 'Dropped off on the hip') : s.wall < 9 ? say('dive', 'Dived out over the back') : say('feet', 'Hopped off, feet first'); // slow, his way hardly counts: he goes for the wave behind the board, or where he looks
  if (back) return s.speed > C.fast ? say('ball', `Going backwards, tucked up, ${fast}`) : say('seat', 'Going backwards, sat down');
  if (side) return s.speed > C.fast ? say('hip', `Going sideways, fell on the hip, ${fast}`) : say('shoulder', near ? 'Over the shoulder into the face' : 'Going sideways, over the shoulder');
  return s.speed > C.clean ? say('ball', `Tucked up, ${fast}`) : say('dive', near ? 'Dived into the face' : 'Dived ahead');
}

// ---- what he can see ----
// sea: { sheets(x, y, z, t), water(x, y, z, t, o), bed(x, z) }. From a wave field, or from any other ocean of the ride.
export const seaOf = (ocean, field) => ({ sheets: field?.layers ? (x, y, z, t) => field.layers(x, z, t) : (x, y, z, t) => { const s = ocean.surface(x, y, z, t, null, { brief: true }); return [{ y: y - (s.d / Math.max(0.05, s.ny)), nx: s.nx, ny: s.ny, nz: s.nz, u: s.u, v: s.v, w: s.w }]; }, water: (x, y, z, t, o) => ocean.water(x, y, z, t, o), bed: (x, z) => ocean.bed(x, z), torn: ocean.torn || null });
const nearest = (S, p) => { let b = S[0], e = Infinity; for (const h of S) { const d = Math.abs((p[1] - h.y) * h.ny); if (d < e) { e = d; b = h; } } return b; };
// The state of ride and rider in plain numbers. was: what measure() said one step before, when he was still on it.
export const knows = R => !!(R.lat && R.long && R.bad && R.gear); // a ride of another build falls in its own way
export function measure(R, o = {}) { if (!knows(R)) return o; o.tilt = Math.max(Math.abs(R.lat[0]), Math.abs(R.long[4])); o.air = R.bad.air; o.mode = R.mode === 'stand' && R.tow ? 'tow' : R.mode; o.leash = R.leash; o.legs = R.legLen; R.soles?.(o.feet ||= [[0, 0, 0], [0, 0, 0]]); return o; }
export function stateOf(R, pose, { stance = 1, was = measure(R), size = 1, gentle = false, rests = '' } = {}) {
  const M = R.R, turn = a => [0, 1, 2].map(i => M[3 * i] * a[0] + M[3 * i + 1] * a[1] + M[3 * i + 2] * a[2]), W = turn(R.W), com = [...pose.rider.com], v = [...R.Vr], stood = was.mode === 'stand' || was.mode === 'tow' || was.mode === 'popup', feet = pose.rider.feet.map((f, i) => stood && was.feet ? add3(turn(was.feet[i]), [...R.X]) : [...f]) /* he stands where he stood: the ride has let go of him already, and has his feet under him to swim */, X = turn([1, 0, 0]), Y = turn([0, 1, 0]), Z = turn([0, 0, 1]), stands = stood || was.mode === 'kneel' /* on his knees he turns with the board as well */;
  // He turns over his feet as fast as his middle leaves them, and with the board about his own length.
  let w = [...W]; if (stands) { const deck = pose.board.deck, foot = [0, 1, 2].map(i => deck[i] + X[i] * dot(sub(com, deck), X)), e = sub(com, foot), l = Math.max(0.5, len(e)), r = sub(foot, R.X), vf = add3(R.V, cross(W, r)), k = scale(e, 1 / len(e)); w = add3(scale(cross(e, sub(v, vf)), 1 / (l * l)), scale(k, dot(W, k))); }
  const lies = R.gear.lies; return { kind: !lies ? R.kind : lies.body ? 'bodysurf' : 'bodyboard', mode: was.mode, stance, size, gentle, rests: !!rests && !!lies && !lies.body, com, v, w, feet, X, Y, Z, deck: [...pose.board.deck], long: R.gear.board.length, wide: R.gear.board.beam, tilt: was.tilt, air: was.air, tip: M[4], leash: was.leash, cord: R.cord, spin: len(w), board: R.mb - R.r.feet /* he takes his feet with him: the board alone, as the ride moves it from now on */, mass: R.r.mass * (size < 0.95 && R.r.mass > 50 ? size ** 2.6 : 1), vest: R.vest ? 200 : gentle ? 60 : 0 /* N; the small one always wears hers */, wing: pose.wing ? { p: [...pose.wing.p], q: [...pose.wing.q] } : null };
}
export function lookRound(state, sea, t) {
  const { com: c, v } = state, S = sea.sheets(...c, t), h = nearest(S, [c[0], c[1] - 0.6, c[2]]), up = Math.hypot(h.nx, h.nz) > 0.12 ? unit([-h.nx, 0, -h.nz]) : null; let wall = Infinity, tall = 0, lip = Infinity;
  if (up) for (const d of [0.5, 1, 1.5, 2, 3, 5, 8]) { const y = Math.max(...sea.sheets(c[0] + up[0] * d, c[1], c[2] + up[2] * d, t).map(s => s.y)) - c[1]; tall = Math.max(tall, y); if (y > 0.2 && wall === Infinity) wall = d; }
  for (const q of [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5]) { const S = sea.sheets(c[0] + v[0] * q, c[1], c[2] + v[2] * q, t + q); if (S.length > 1 && Math.max(...S.map(s => s.y)) > S[S.length - 1].y + 1.2) { lip = q; break; } } // a sheet over a sheet: the lip, where he will be if he stays on
  const land = [c[0] + v[0] * 0.5, c[2] + v[2] * 0.5], low = nearest(sea.sheets(land[0], c[1], land[1], t + 0.5), [land[0], c[1] - 0.8, land[1]]), ahead = low.y - sea.bed(...land), here = h.y - sea.bed(c[0], c[2]), depth = Math.min(ahead, here);
  const surface = ahead < here ? [land[0], low.y, land[1]] : [c[0], h.y, c[2]];
  // Where his chest looks when he leaves (he may be turning), where he moves over the water, and where he will go: that way, and toward a wall close by. Slow, he goes where he looks.
  const speed = Math.hypot(v[0] - h.u, v[1] - h.v, v[2] - h.w), rel = [v[0] - h.u, 0, v[2] - h.w], P = standing(state), z = [0, 1, 2].map(k => P[3 * SHR + k] - P[3 * SHR + 3 + k] + P[3 * HIPR + k] - P[3 * HIPL + k]), f = flat(cross(UP, z), flat(state.X, [1, 0, 0])), a = clamp(state.w[1] * 0.3, -1.2, 1.2), front = [f[0] * Math.cos(a) + f[2] * Math.sin(a), 0, f[2] * Math.cos(a) - f[0] * Math.sin(a)];
  const slow = len(rel) < 2, run = slow ? front : flat(rel, front), go = up && (wall < CHOICE.beside || lip < CHOICE.lip || speed < CHOICE.slow && wall < 9) ? flat(add3(scale(run, slow ? 0.2 : Math.min(1, speed / 9)), scale(up, 1.3)), run) : run, turned = d => Math.atan2(dot(cross(front, UP), d), dot(front, d)), way = turned(go), slip = turned(run);
  let time = Infinity; const o = {}; for (let q = 0.05; q < 0.5 && time === Infinity; q += 0.05) { const x = c[0] + v[0] * q, z = c[2] + v[2] * q, y = c[1] + v[1] * q + 1.2 * Math.max(0, q - 0.1) - 4.905 * Math.max(0, q - PUSH.time) ** 2; for (const up of [0, 0.7]) if (sea.water(x, y + up, z, t + q, o).wet) time = q; } // s until water has his middle or his head, from below, from the wall or from the lip
  return { ...state, time, speed, front, run, go, way, slip, depth, surface, wall, lip, drop: Math.max(0, c[1] - 0.8 - low.y) + Math.max(0, h.v - v[1]) ** 2 / 19.62, tall, uphill: up, face: h };
}

// ---- how he looks at the start: his true pose on the board ----
export function standing(s) {
  const { com, feet, X, Y, Z, mode, stance, size } = s, P = new Float64Array(3 * N), put = (i, p) => { P[3 * i] = p[0]; P[3 * i + 1] = p[1]; P[3 * i + 2] = p[2]; }, at = (o, a, b, c, x, y, z) => [0, 1, 2].map(i => o[i] + (a[i] * x + b[i] * y + c[i] * z) * size);
  const lie = (a, b, c, S) => { const g = [0, 0, 0], r = new Rag({ size: 1 }); for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) g[k] += r.m[i] / r.mass * S[3 * i + k]; for (let i = 0; i < N; i++) put(i, at(com, a, b, c, S[3 * i] - g[0], S[3 * i + 1] - g[1], S[3 * i + 2] - g[2])); return P; };
  if (s.rests) { const a = 0.8; return lie(add3(scale(X, Math.cos(a)), scale(Y, Math.sin(a))), sub(scale(Y, Math.cos(a)), scale(X, Math.sin(a))), Z, shape({ fold: 0.2, hip: [1.2, 0.6], knee: [1.5, 0.1], arm: [0.3, 1.1], elbow: [0.4, 0.9], out: [0.35, 0.3], wide: 0.06 })); } // lying back on a lounger, feet to the nose
  if (mode === 'prone' || s.kind === 'bodysurf' || s.kind === 'bodyboard') return lie(scale(Y, -1), X, Z, shape(s.kind === 'bodysurf' ? { arm: [2.9, 0.1], out: 0.05, elbow: 0.1, fold: -0.15 } : { arm: 1.9, elbow: 1.1, out: 0.2, fold: -0.25, nod: -0.4, wide: 0.12 }));
  if (mode === 'kneel' || mode === 'mount' || mode === 'swim') return lie(X, Y, Z, shape({ hip: 0.5, knee: 1.9, arm: 0.8, elbow: 0.6, fold: 0.3 }));
  const F = scale(Z, stance < 0 ? -1 : 1), mid = scale(add3(feet[0], feet[1]), 0.5), e = sub(com, mid), l = len(e) || 1, u = scale(e, 1 / l), low = clamp(1 - l / 1.0, 0, 0.5), face = (a, up) => { const f = add3(scale(F, Math.cos(a)), scale(X, Math.sin(a))); return unit(sub(f, scale(up, dot(f, up)))); }, fp = face(0.5, u), fold = 0.15 + 1.1 * low, hips = add3(com, add3(scale(u, -0.10 * size), scale(fp, -(0.02 + 0.25 * low) * size))), zp = cross(fp, u); // the way he faces x up = his right
  put(HIPR, at(hips, fp, u, zp, 0, 0, BODY.hip)); put(HIPL, at(hips, fp, u, zp, 0, 0, -BODY.hip)); const f = face(0.85, u), top = unit(add3(scale(u, Math.cos(fold)), scale(f, Math.sin(fold)))), fc = unit(sub(f, scale(top, dot(f, top)))), z = cross(fc, top), w = at(hips, fp, u, zp, 0, BODY.waist, 0); put(WAIST, w); put(NECK, at(w, fc, top, z, 0, BODY.neck, 0)); put(HEAD, at(w, fc, top, z, 0.02, BODY.neck + BODY.head, 0));
  for (const i of [0, 1]) { const g = i ? -1 : 1, front = (stance < 0) === (i === 0) ? 0 : 1, a = add3(feet[front], scale(Y, 0.09 * size)), h = [P[3 * i], P[3 * i + 1], P[3 * i + 2]], d = sub(a, h), D = Math.min(len(d), 0.84 * size), c = clamp((BODY.thigh ** 2 * size * size + D * D - BODY.shin ** 2 * size * size) / (2 * BODY.thigh * size * D), -1, 1), dir = unit(d), k = unit(sub(fp, scale(dir, dot(fp, dir)))); put(ANKR + i, a); put(KNEER + i, add3(h, add3(scale(dir, BODY.thigh * size * c), scale(k, BODY.thigh * size * Math.sqrt(1 - c * c)))));
    const sh = at(w, fc, top, z, 0, BODY.chest, g * BODY.shoulder); put(SHR + i, sh); const el = at(sh, fc, top, z, 0.13, -0.18, g * 0.21); put(ELBR + i, el); put(HANDR + i, at(el, fc, top, z, 0.24, 0.12, g * 0.18)); }
  return P;
}

// ---- the shapes he makes ----
const LINE = shape({ arm: 3.05, out: 0.02, elbow: 0.04, across: 0.25, wide: 0.01, nod: 0.15 }), BALL = shape({ fold: 0.65, nod: 0.55, hip: 2.1, knee: 2.35, wide: 0.03, arm: 1.15, elbow: 0.55, across: 0.45, out: 0.1 }), GUARD = shape({ fold: 0.35, nod: 0.35, hip: 1.0, knee: 1.5, arm: 2.5, elbow: 1.9, across: 0.35, out: 0.55, wide: 0.08 }), // guard: both arms round the head, knees up a little
  CURL = shape({ fold: 0.6, nod: 0.5, hip: 1.9, knee: 2.2, arm: 2.45, elbow: 2.1, across: 0.45, out: 0.35, wide: 0.05 }), // tossed about: knees to the chest, arms round the head
  S = { stretch: shape({ fold: 0.1, nod: 0.05, hip: 0.1, knee: 0.1, wide: 0.06, arm: 2.5, out: 0.25, elbow: 0.4 }), line: LINE, curl: CURL, leap: shape({ arm: 3.05, out: 0.02, elbow: 0.04, across: 0.25, wide: 0.04, nod: 0.05, hip: 0.1, knee: 0.9 }), ball: BALL, guard: GUARD, star: shape({ arm: 1.25, out: 1.0, elbow: 0.25, wide: 0.5, hip: 0.25, knee: 0.3, nod: 0.45 }), feet: shape({ hip: 0.45, knee: 0.8, arm: 2.5, elbow: 1.9, across: 0.35, out: 0.55, wide: 0.1, nod: 0.3 }), sit: shape({ fold: 0.15, nod: 0.35, hip: 1.35, knee: 1.0, arm: 0.9, elbow: 0.5, out: 0.5, wide: 0.2 }), wide: shape({ hip: 0.35, knee: 0.4, arm: 1.6, out: 0.9, elbow: 0.4, wide: 0.35, nod: 0.35 }), long: shape({ arm: 2.6, elbow: 0.35, out: 0.15, wide: 0.1, fold: -0.1 }), shoulder: shape({ arm: [3.0, 0.15], out: [0.02, 0.15], elbow: 0.1, wide: 0.03, nod: 0.45, fold: 0.15 }), left: shape({ arm: [0.15, 3.0], out: [0.15, 0.02], elbow: 0.1, wide: 0.03, nod: 0.45, fold: 0.15 }), side: shape({ fold: 0.2, nod: 0.35, hip: 0.6, knee: 0.8, arm: 2.3, elbow: 1.7, across: 0.35, out: 0.4, wide: 0.06 }), seat: shape({ fold: 0.5, nod: 0.55, hip: 1.6, knee: 1.3, arm: 1.2, elbow: 0.9, across: 0.3, out: 0.2, wide: 0.1 }), limp: shape({ fold: 0.3, nod: 0.35, hip: 0.5, knee: 0.7, arm: 0.6, out: 0.5, elbow: 0.7, wide: 0.25 }), tread: shape({ fold: 0.15, hip: 0.45, knee: 0.8, arm: 0.6, out: 0.5, elbow: 0.7, wide: 0.2 }) };
// How he swims for the surface, one stroke in STROKE s: the arms reach up over his head, sweep out and down to his sides and come up again close to him; his legs gather while he reaches and kick straight as he pulls. In between, step by step. Drawn from how divers come up; the times are our own judgement.
const STROKE = 1.5, SWIM = (() => { const at = [[0, [2.9, 0.12, 0.25, 0.5, 1.1]], [0.15, [2.7, 0.3, 0.1, 0.8, 1.6]], [0.4, [1.5, 1.15, 0.2, 0.35, 0.5]], [0.6, [0.35, 0.35, 0.15, 0.05, 0.05]], [0.8, [1.1, 0.15, 1.8, 0.2, 0.4]], [1, [2.9, 0.12, 0.25, 0.5, 1.1]]], n = 30; return Array.from({ length: n }, (_, i) => { const p = i / n, k = at.findIndex(a => a[0] > p), [a, A] = at[k - 1], [c, C] = at[k], f = (p - a) / (c - a), v = A.map((x, j) => x + (C[j] - x) * f * f * (3 - 2 * f)); return shape({ arm: v[0], out: v[1], elbow: v[2], hip: v[3], knee: v[4], wide: 0.12, fold: 0.05 }); }); })();
// air: his shape on the way, wet: once he is in, for so many seconds, then: after that, until he comes up. push: along his feet's own axes: to the side he goes, up (m/s). swim: newtons he pulls with, wet. up: seconds after the water has him when he makes for the surface.
export const MOVES = {
  dive: { head: true, air: 'line', wet: 'line', keep: 1.5, then: 'guard', push: [2.4, 1.2], leap: 0.16, swim: 160, up: 1.9 }, ball: { open: true, air: 'ball', wet: 'ball', keep: 1.0, then: 'guard', push: [2.1, 1.6], swim: 0, up: 2.2 }, flat: { air: 'star', wet: 'star', keep: 0.35, then: 'guard', push: [1.6, 1.0], swim: 0, up: 1.3 }, feet: { air: 'feet', wet: 'guard', keep: 1, then: 'guard', push: [1.2, 0.8], swim: 0, up: 1.4 },
  back: { air: 'wide', wet: 'wide', keep: 0.4, then: 'guard', push: [1.5, 0.5], swim: 0, up: 1.0 }, away: { air: 'wide', wet: 'star', keep: 0.5, then: 'guard', push: [2.6, 1.0], swim: 0, up: 1.1 }, sit: { air: 'sit', wet: 'sit', keep: 0.8, then: 'tread', push: [1.7, 0.9], swim: 0, up: 0.6 }, roll: { air: 'long', wet: 'long', keep: 0.3, then: 'tread', push: [1.2, 0.3], swim: 0, up: 0.6 }, slide: { air: 'long', wet: 'long', keep: 0.3, then: 'tread', push: [1.2, 0], swim: 0, up: 0.5 },
  shoulder: { head: true, air: 'shoulder', wet: 'shoulder', keep: 1.0, then: 'guard', push: [1.8, 1.6], swim: 80, up: 1.6 }, hip: { open: true, air: 'side', wet: 'side', keep: 0.6, then: 'guard', push: [0.8, 1.5], swim: 0, up: 1.4 }, seat: { open: true, air: 'seat', wet: 'seat', keep: 0.7, then: 'guard', push: [1.0, 1.4], swim: 0, up: 1.3 },
  tip: { air: 'wide', wet: 'long', keep: 0.4, then: 'tread', push: [1.5, 0.5], swim: 0, up: 0.7 },
  tuck: { head: true, air: 'shoulder', wet: 'shoulder', keep: 1.1, then: 'guard', push: [0.8, 0], swim: 200, up: 1.5 }, rag: { air: 'limp', wet: 'limp', keep: 1.8, then: 'guard', push: null, swim: 0, up: 2.6 } };
const FAST = 6; // rad/s
// Before he pushes he bends, the longer the straighter he stands: time s at the most, legs: m from hip to ankle between which, bears: how much of his weight the deck carries meanwhile, he sinks. Then his legs stretch and his arms swing up
const apart = r => Math.asin(clamp((Math.hypot(r.x[3 * ANKR] - r.x[3 * ANKL], r.x[3 * ANKR + 1] - r.x[3 * ANKL + 1], r.x[3 * ANKR + 2] - r.x[3 * ANKL + 2]) / 2 - BODY.hip * r.size) / (0.85 * r.size), 0.05, 0.6)); // his feet stand where they stand: he pushes with his legs apart
const KNEE = 0.1; // rad at full voluntary extension, as in pushes()
const pushes = r => shape({ fold: 0.1, nod: 0.05, hip: 0.1, knee: KNEE, wide: apart(r), arm: 2.5, out: 0.25, elbow: 0.4 });
const bends = r => { const B = r.board, hip = B?.deck ? [0, 1, 2].reduce((a, k) => a + ((r.x[3 * HIPR + k] + r.x[3 * HIPL + k]) / 2 - B.deck[k]) * B.Y[k], 0) - 0.09 * r.size : legs(r), a = Math.acos(clamp(hip / (0.85 * r.size), 0.4, 0.99)); return shape({ fold: 0.25 + 0.4 * a, nod: -0.2, hip: a * 1.05, knee: 2 * a, wide: apart(r), arm: -0.7, out: 0.3, elbow: 0.25 }); }; // his feet stay down: his knees give as he sinks
export const BEND = { one: 0.75 /* how hard one leg pushes, of what both do [A] */, time: 0.06 /* s: longer, and the board is gone before he has pushed */, legs: [0.55, 0.82], bears: 0.4, water: 7 /* kg of water the hull has to push aside with it when he pushes it sideways: 1000 pi / 2 times its draught, 0.05 m, squared, times 1.8 m */, straight: Math.sqrt(BODY.thigh ** 2 + BODY.shin ** 2 + 2 * BODY.thigh * BODY.shin * Math.cos(KNEE)) /* m between hip and ankle at that angle */ }; const dist = (r, i, j) => len([0, 1, 2].map(k => r.x[3 * i + k] - r.x[3 * j + k])), legs = r => (dist(r, HIPR, ANKR) + dist(r, HIPL, ANKL)) / 2;
const ROUGH = 1.5, LATEST = 9; // rms m/s of the water about him: above it he does not fight his way up but waits, curled up, until it lets go, as big wave surfers are taught; and the longest he waits, s. Our own judgement
const QUIET = { spin: 2.5, foam: 0.25, secs: 0.35 }; // thrown off, he is limp for as long as the water turns him over (rad/s) or is white about him; once it has let him be for so many seconds he makes for the surface, and M.up is the latest. Our own judgement
const ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }; export const TOSSED = 1.3; const LETS = 1, MOST = 45, BLIND = [1, 1.5]; // m/s of turbulence from which on white water has a swimmer and no longer he himself, and below which it lets go of him; s after which he is handed over whatever the water does; between these he loses his sense of up, and gets it back. Our own judgement
// Those are for the big places. Turbulence at its peak goes with sqrt(g depth) (LOUD in src/ride/ocean.js), and in 5 m of water no roller reaches 1.3: there it carried him as fast, but upright, as the swimmer. So TOSSED and LETS are taken less in water that is less than WHOLE m deep, the wave counted in, and never more. Our own judgement
const WHOLE = 12; export const lesser = h => Math.min(1, Math.sqrt(Math.max(1, h || 0) / WHOLE));
const WEAK = 0.07, COVER = 0.2, TIRED = 0.25; // how strongly a rag doll holds itself together, when he bails out of control: hands to the head, no more; and what comes back to him afterwards

// A fall nobody asked for. What he wants to do with his body, all at once, each wish as strong as its reason: at first his arms reach out to the side he tips to; the sooner the water has him, the more he covers his head, and in between, by depth and speed, he makes himself small to get in or lies flat and wide where it is shallow. No moves: the angles of his joints are the mean of the wishes. docs/BAIL-PLAN.md
// sees: s by which he is late; knew: how much of it he felt coming, for he was leaning over for a while; soon: s before the water that count as soon; turns: rad/s at which he can do half of it; most, wet: how much of his strength a man has who is thrown about in the air, and in the water; small: m/s over the water, deep: m under him, between which he goes from the one to the other. Our own judgement; for people who are pushed while they stand, a first reach of the arms comes after 0.14 s (search result only)
export const FALLS = { sees: 0.15, knew: [0.3, 0.9], soon: 0.3, turns: 5, most: 0.5, wet: 0.35, small: [4, 12], deep: [1.5, 4] };
const REACH = { arm: 1.3, out: 0.55, elbow: 0.35, across: 0, fold: 0.2, nod: 0.05, hip: 0.5, knee: 0.8, wide: 0.2 }, COVERS = { arm: 2.5, out: 0.55, elbow: 1.9, across: 0.35, fold: 0.35, nod: 0.35, hip: 1.0, knee: 1.5, wide: 0.08 }, SMALL = { arm: 1.9, out: 0.3, elbow: 1.7, across: 0.45, fold: 0.6, nod: 0.55, hip: 2.0, knee: 2.3, wide: 0.03 }, WIDE = { arm: 1.25, out: 1.0, elbow: 0.25, across: 0, fold: 0, nod: 0.45, hip: 0.25, knee: 0.3, wide: 0.5 };
// s until the water has his trunk, if he flies on as he does, and his way through the water
function until(r, s) { const f = s.face, v = sub(r.vel, [f.u, f.v, f.w]), under = i => r.at[0].on && r.at[1].on ? r.depth(i) : (f.y - r.x[3 * i + 1]) * f.ny /* before his body has asked for the water itself: what he saw */, h = -Math.max(under(HIPR), under(HIPL), under(NECK), under(HEAD)), sinks = -dot(v, [f.nx, f.ny, f.nz]), left = h <= 0 ? 0 : 2 * h / (sinks + Math.sqrt(sinks * sinks + 19.62 * h)) /* s until the water has his trunk, if he flies on */; return { left, v }; }
export function wishes(r, s, dt, was) {
  const F = FALLS, knows = was ? was.knows + (1 - was.knows) * (1 - Math.exp(-dt / F.sees)) : 0.7 * ss(F.knew[0], F.knew[1], s.tilt), can = 1 / (1 + (len(r.spin()) / F.turns) ** 2), { left, v } = until(r, s);
  const soon = Math.exp(-left / F.soon), deep = ss(F.deep[0], F.deep[1], s.depth), quick = ss(F.small[0], F.small[1], len(v)), reach = 1 - soon, small = soon * deep * quick, flat = soon * (1 - deep), cover = soon - small - flat, side = dot(rot(r.q, UP), rot(r.q, [0, 0, 1]).map((x, i) => i === 1 ? 0 : x)) /* + he tips to his right */, mean = k => reach * REACH[k] + cover * COVERS[k] + small * SMALL[k] + flat * WIDE[k], out = mean('out'), more = 0.7 * reach * side;
  return { knows, can, soon, reach, cover, small, flat, shape: shape({ arm: mean('arm'), out: [out + Math.max(0, more), out + Math.max(0, -more)], elbow: mean('elbow'), across: mean('across'), fold: mean('fold'), nod: mean('nod'), hip: mean('hip'), knee: mean('knee'), wide: mean('wide') }) };
}

// The button, standing on a board: where he wants to go off and how he wants to lie when the water has him, from the wave, the board, the depth and his speed. Each reason has a weight that grows from nothing, and what comes out is their mean. No table of moves
// wall: m to the face at which it still draws him with 1/e; tall: m it has to stand over him; back: m/s between which he throws himself against his way, so that the board runs on; deep: m of water for a dive, quick: m/s from which he does not, faces: how far he looks the way he goes for it (cosine); else he curls up; flat: m of water; sorts: rad/s and rad of lean from which he no longer has himself in hand: then his feet go first. Our own judgement; what surfers do and what they disagree about: docs/BAIL-PLAN.md
export const LEAVES = { wall: 4, tall: [0, 3], off: 1 /* off the back as far as he is in doubt, that is where the wave and his look both count: they may pull against each other, and then this is what is left, so he does not flip from side to side */, side: 0.16 /* how undecided between the two sides, squared */, aside: 1.1 /* how much to a side of the board: less, and at a walking pace he trips over it */, back: [3, 10], hop: [1.2, 2.5] /* m/s aside and up for one who curls up at speed: the board runs from under him by itself, and the water beside it takes his shins */, time: [0.35, 0.6] /* s in the air for a dive: with less he does not get his head down, and curls up instead */, deep: [2.8, 4.8], quick: [10, 15], faces: [-0.7, 0.7], flat: [1.8, 3.5], trips: [8, 13] /* m/s: the faster, the less with straight legs, the water would trip him over them; he tucks up instead */, sorts: [3, 0.8], ready: 0.12 /* s before the water by which he wants to be ready */, turns: 9 /* rad/s at which a man who means it still does half of it */, push: [[2.0, 1.9], [2.0, 1.9], [2.0, 1.6]] /* m/s aside and up: dive, curled up, else */ };
const LONG = { arm: 3.05, out: 0.02, elbow: 0.04, across: 0.25, fold: 0, nod: 0.15, hip: 0, knee: 0, wide: 0.01 }, NARROW = { arm: 2.4, out: 0.3, elbow: 1.95, across: 0.4, fold: 0.05, nod: 0.3, hip: 0.12, knee: 0.15, wide: 0.01 };
export function leaves(s) {
  const L = LEAVES, wall = s.wall < 99 ? s.wall : 99, sea = s.uphill ? Math.exp(-wall / L.wall) * ss(L.tall[0], L.tall[1], s.tall) : 0, up = s.uphill || [0, 0, 0], quick = ss(L.back[0], L.back[1], s.speed), Z = flat(s.Z, [0, 0, 1]);
  const a = add3(add3(scale(up, 2.5 * sea), scale(s.run, -L.off * 4 * sea * (1 - sea) - 0.6 * quick)), scale(s.front, 0.4 * (1 - sea))), z = dot(a, Z), go = unit(add3(a, scale(Z, L.aside * (z / Math.sqrt(z * z + L.side))))) /* and to a side of the board in any case, the nearer one */;
  const n = s.face, k = n.ny > 0.2 ? 1 / n.ny : 5, P = L.push[0], nears = ((s.v[0] - n.u + P[0] * go[0]) * n.nx + (s.v[2] - n.w + P[0] * go[2]) * n.nz) * k + s.v[1] - n.v + P[1] /* how fast he rises from the face under him, with his push: up a steep one hardly, or it comes to meet him */, flies = (nears + Math.sqrt(nears * nears + 19.62 * 0.9 * s.size)) / 9.81 /* s he reckons to be in the air */;
  const fine = Math.exp(-((s.spin / L.sorts[0]) ** 2) - (s.tilt / L.sorts[1]) ** 2) /* how much he still has himself in hand */, wide = 1 - ss(L.flat[0], L.flat[1], s.depth), can = (1 - wide) * fine, D = can * ss(L.deep[0], L.deep[1], s.depth) * ss(L.time[0], L.time[1], flies) * (1 - ss(L.quick[0], L.quick[1], s.speed)) * ss(L.faces[0], L.faces[1], dot(s.front, go)), rest = 1 - wide - can /* what he no longer has in hand */, trips = ss(L.trips[0], L.trips[1], s.speed), small = can - D + rest * trips, feet = rest * (1 - trips);
  const lies = unit(add3(add3(scale(s.front, sea - 1), scale(up, 2 * sea)), [0, 0.3 + 0.3 * sea, 0])) /* flat: on level water backwards, the shortest way down; on a face with his head to the wave, never down it */;
  const head = unit(add3(add3(scale(add3(scale(go, 2), [0, -0.5, 0]), D / 2), scale(lies, wide)), add3(scale(unit(add3(scale(s.run, -1), [0, 1.3, 0])), small), scale(unit(add3(scale(s.run, -0.25), [0, 1, 0])), feet)))), front = unit(add3([0, -D - wide * clamp(2 * dot(s.front, lies), -1, 1) /* on his back, or on his belly if he falls the way he looks */, 0], scale(s.front, small + feet + 0.05 + 0.3 * wide)));
  const mean = (k, a) => a * REACH[k] + (1 - a) * (D * LONG[k] + wide * WIDE[k] + small * SMALL[k] + feet * NARROW[k]) /* a: how much he still balances with open arms and soft legs; close to the water he takes the shape he goes in with */, most = Math.max(D, wide, small, feet), move = most === D ? 'dive' : most === wide ? 'flat' : most === small ? 'ball' : 'feet', off = dot(go, up) * sea > 0.35;
  const reach = left => 0.8 * (1 - D - 0.7 * small) /* who curls up does it at once */ * (1 - Math.exp(-Math.max(0, left - L.ready) / FALLS.soon));
  return { sea, flies, dive: D, flat: wide, small, feet, aim: { go, head, front }, push: [0, 1].map(k => D * L.push[0][k] + small * (L.push[1][k] + (L.hop[k] - L.push[1][k]) * ss(L.quick[0], L.quick[1], s.speed)) + (wide + feet) * L.push[2][k]), reach, shape: left => { const a = reach(left); return shape(Object.fromEntries(Object.keys(REACH).map(k => [k, mean(k, a)]))); }, move, why: { dive: s.lip < CHOICE.lip && sea > 0.3 ? 'Dived through the wall, under the lip' : off ? 'Dived into the face' : 'Dived off the side', flat: 'Fell flat, it is shallow', ball: rest > can ? 'No time to sort himself out, tucked up' : off ? 'Cannonball off the back' : 'Cannonball off the side', feet: 'No time to sort himself out, feet first' }[move] };
}

// Where his chest looks when he falls over like a tree toward go: only what looked away from there turns up.
const tipped = (front, go) => { const c = dot(front, go); return unit(add3(sub(front, scale(go, c)), [0, -c, 0])); };
// Which way he goes off, and how he should lie when the water has him: head (toward), front (the way his chest looks).
function aims(s, move) {
  const { X, Y, front, run, go: way } = s, on = flat(X, [1, 0, 0]), into = s.uphill, side = scale(flat(s.Z, [0, 0, 1]), s.stance < 0 ? 1 : -1) /* off his heels */, down = into ? scale(into, -1) : side, lean = (dir, a) => unit(add3(scale(dir, Math.cos(a)), scale(UP, Math.sin(a))));
  switch (move) {
    case 'dive': return { go: way, head: unit(add3(scale(way, 2), [0, s.wall < 9 ? -0.42 : -1.4, 0])), front: [0, -1, 0] }; // between the way he moves over the water and straight through the wall, a little down
    case 'shoulder': return { go: way, head: lean(way, -0.45), front }; // he tips sideways over the leading shoulder and need not turn round
    case 'hip': return { go: way, head: lean(scale(way, -1), 0.45), front }; // hip first, then the shoulder; his feet go ahead, so nothing trips him
    case 'seat': return { go: way, head: lean(scale(way, -1), 1.15), front }; // seat first, bent forward, chin in: the water rolls him onto his back
    case 'ball': return { go: down, head: lean(scale(run, -1), 0.95), front }; // feet and seat go first. Down the face, because the empty board slows down and climbs (measured, docs/BAIL.md)
    case 'flat': return { go: unit(add3(into || side, scale(front, -0.5))), head: lean(scale(front, -1), 0.10), front: UP }; // on his back, the shortest way down from how he stands
    case 'feet': return { go: into ? unit(add3(into, scale(front, -0.5))) : way, head: lean(scale(run, -1), 1.25), front };
    case 'back': return { go: unit(add3(scale(front, -0.3), into || side)), head: lean(scale(front, -1), 0.45), front };
    case 'away': { const t = [Y[0], 0, Y[2]], l = Math.hypot(t[0], t[2]), F = flat(s.Z, side); let go = l > 0.12 ? unit(t) : scale(F, s.stance < 0 ? 1 : -1); if (l <= 0.12 && dot(go, run) > 0.5) go = scale(go, -1); /* never ahead of a foil that slides after him */ go = unit(add3(go, scale(run, -0.35))); const h = scale(go, dot(front, go) > 0 ? -1 : 1); return { go, head: lean(h, 0.25), front: tipped(front, h) }; } // the foil hangs under the board: he goes where the deck looks; level, off his heels, behind the wing's arc, and with no more turn than it takes: on his back, or on his side if he goes sideways; feet first if he goes where he looks
    case 'sit': return { go: unit(add3(side, scale(run, -0.4))), head: lean(scale(run, -1), 1.15), front }; // seat first, whichever way he looks, and beside the board: it goes as fast as he does and would be under him again
    case 'roll': return { go: scale(run, -1), head: lean(on, 0.1), front: lean(run, -0.2) }; // over the side the board comes from, so that it does not run over him
    case 'tip': { const z = flat(s.Z, side), d = into && dot(z, into) > 0 ? scale(z, -1) : z; return { go: d, head: lean(scale(on, -1), 0.15), front: lean(d, -0.35) }; } // over the arm rest on the low side, face to the water
    case 'slide': return { go: scale(on, -1), head: lean(on, 0.35), front: lean(on, -1.2) };
    case 'tuck': { const go = into || run; return { go, head: unit(add3(add3(scale(run, 0.45), go), [0, -0.35, 0])), front: [0, -1, 0] }; }
  }
}
const angle = (q, head, front) => { // the turn from how he is to how he should be, as one vector (rad, world)
  const Z = unit(cross(front, head)), g = axesQ(head, Z, [0, 0, 0, 1]), i = [-q[0], -q[1], -q[2], q[3]], w = g[3] * i[3] - g[0] * i[0] - g[1] * i[1] - g[2] * i[2], s = w < 0 ? -1 : 1, x = [g[3] * i[0] + g[0] * i[3] + g[1] * i[2] - g[2] * i[1], g[3] * i[1] - g[0] * i[2] + g[1] * i[3] + g[2] * i[0], g[3] * i[2] + g[0] * i[1] - g[1] * i[0] + g[2] * i[3]], l = len(x); return l < 1e-6 ? [0, 0, 0] : scale(x, s * 2 * Math.atan2(l, Math.abs(w)) / l); };

function spinTo(r, aim, left, most) {
  const a = angle(r.q, aim.head, aim.front), w = r.spin(), need = sub(scale(a, 1 / left), w), I = r.I, L = [I[0] * need[0] + I[3] * need[1] + I[4] * need[2], I[3] * need[0] + I[1] * need[1] + I[5] * need[2], I[4] * need[0] + I[5] * need[1] + I[2] * need[2]], m = scale(L, 1 / 0.08), f = Math.min(1, most / (len(m) || 1)); r.twist = r.free(...scale(m, f), [0, 0, 0]);
}

// Keep the grip cone when he runs out of leg speed. Scale down the
// compressive force, never add an upward reaction to cancel free fall.
function limited(gave, force, h) {
  const from = sub(gave, [0, 9.81 * h, 0]), step = scale(force, h);
  if (len(add3(from, step)) <= PUSH.most) return force;
  const a = dot(step, step), b = dot(from, step), c = dot(from, from) - PUSH.most ** 2;
  return a && c <= 0 ? scale(force, clamp((Math.sqrt(b * b - a * c) - b) / a, 0, 1)) : [0, 0, 0];
}

// cos(arctan(mu)). A static deck steeper than this cannot bear his
// weight by friction alone. [A] As it rolls under him he skips more of
// the dip and aims across and out of that deck instead of into a rail.
// This limits the requested direction. pressed() still limits the force.
const UPRIGHT = 1 / Math.sqrt(1 + PUSH.grip ** 2);
function driveFrom(Y, target, leave, effort, balance) {
  if (balance === 1) return target;
  const go = leave.aim.go, across = sub(go, scale(Y, dot(go, Y)));
  const tangent = scale(across, 1 / Math.max(1e-8, len(across)));
  const step = add3(scale(Y, leave.push[1] * effort), scale(tangent, leave.push[0] * effort));
  return add3(scale(target, balance), scale(step, 1 - balance));
}

function deckAt(B, path, ago, dt) {
  const end = path.end, f = ago / dt;
  const at = (p, q) => q ? p.map((v, i) => v + (q[i] - v) * f) : add3(p, scale(path.v, ago));
  B.p = at(path.p, end?.p);
  B.deck = at(path.deck || path.p, end?.deck);
  if (end) {
    const sign = path.q.reduce((sum, x, i) => sum + x * end.q[i], 0) < 0 ? -1 : 1;
    const v = path.q.map((x, i) => x + f * (sign * end.q[i] - x)), l = Math.hypot(...v);
    const q = v.map(x => x / l);
    B.X = rot(q, [1, 0, 0]); B.Y = rot(q, UP); B.Z = rot(q, [0, 0, 1]);
  }
}

// down: where the wind blows to (unit, level), for the hand wing: thrown that way it is out of his reach and he out of its.
const SAME_TIME = 1e-9; // identical tick from repeated addition or multiplication
const CORD = 2.2, SINK = 2.6; // metres of cord on the hand wing; m/s at which so light and wide a thing comes down
const joint = (r, j) => [r.x[3*j], r.x[3*j+1], r.x[3*j+2]];
// Heading for a head- or feet-first entry is measured normal to the local
// face. Speed along the face need not be small, especially on a steep wave.
const intoFace = (r, s) => {
  const f = r.at[0].on ? r.near(r.at[0], ...r.com).h : s.face;
  return [-f.nx, -f.ny, -f.nz];
};
export function requestAirBail(b) {
  const q = b.flight;
  if (!q || q.landed || q.move || b.hit >= 0 || b.bed || b.taken || b.done) return false;
  const r = b.body, s = b.saw;
  const facing = dot(axis(r), intoFace(r, s));
  q.move = s.depth >= CHOICE.shallow && facing > 0.55 && len(r.spin()) < FAST ? 'dive'
    : facing < -0.78 && len(r.spin()) < FAST ? 'feet' : 'ball';
  b.move = q.move;
  b.why = q.move === 'ball' ? 'Tucks up in the air' : q.move === 'feet' ? 'Lines up feet first' : 'Reaches for a dive';
  return true;
}

// Compare the actual joints to the posture the muscles tried to reach.
// fit() already found the free rotation during the last muscle solve. Do
// not apply a torque or turn him toward the water for a better score.
function entryError(r) {
  const g = r.goal, R = r.R;
  if (!g) return Infinity;
  let sum = 0;
  for (let j = 0; j < 3*N; j += 3) for (let i = 0; i < 3; i++) {
    const wanted = R[3*i]*g[j] + R[3*i+1]*g[j+1] + R[3*i+2]*g[j+2];
    sum += (r.x[j+i] - r.com[i] - wanted) ** 2;
  }
  return Math.sqrt(sum / N) / r.size;
}
function enterWater(b) {
  const q = b.flight, r = b.body;
  // A skim of the lip can wet an extremity without stopping the flight.
  // Body contact is the start of actual loading on the pelvis or chest.
  if (!r.torsoWet && !b.bed && !b.taken && !b.done && b.u < MOST) return false;
  q.landed = true;
  if (q.move && !b.bed && !b.taken && !b.done) {
    const into = intoFace(r, b.saw), a = axis(r);
    const hands = [HANDL, HANDR].every(j => dot(sub(joint(r, j), joint(r, HEAD)), a) > 0);
    const oriented = q.move === 'ball' || (q.move === 'dive' ? hands && dot(a, into) > 0.45 : dot(a, into) < -0.45);
    q.error = entryError(r);
    // Caption tolerances only. A button press alone cannot make the entry.
    q.made = q.effort >= 0.5 && q.error <= 0.20 && oriented;
  }
  return true;
}

export function createBail({ state, sea, t, willed = true, move = null, down = null }) {
  const s = lookRound(state, sea, t), own = willed && !move && s.kind === 'surf' && (s.mode === 'stand' || s.mode === 'popup' || s.mode === 'tow' && s.lip < CHOICE.lip) ? leaves(s) : null, pick = move ? { move, why: `Asked for: ${move}` } : own ? { move: own.move, why: own.why } : willed ? choose(s) : { move: 'rag', why: '' }, M = own ? { ...MOVES[pick.move], head: true, leap: undefined, push: own.push, swim: 160 * own.dive } : MOVES[pick.move], soft = s.gentle ? 0.6 : 1, r = new Rag({ mass: s.mass, size: s.size, vest: s.vest, ...sea }), cover = willed && pick.move === 'rag' /* he meant to leave, but is out of control */, aim = own ? own.aim : pick.move === 'rag' ? null : aims(s, pick.move), g = axesQ(UP, s.Z, [0, 0, 0, 1]);
  r.o1.mild = !!s.gentle; const middle = [...s.com]; for (let n = 0; n < 4; n++) { r.x.set(standing({ ...s, com: middle })); for (let k = 0; k < 12; k++) { for (const b of r.bones) r.rod(b[0], b[1], b[2], b[2]); for (const b of r.limits) r.rod(b[0], b[1], b[2], b[3]); } r.gather(); for (let k = 0; k < 3; k++) middle[k] += s.com[k] - r.com[k]; } /* his feet stay on the deck and his middle is where it was */ r.set(r.x.slice(), s.v, s.w); r.frame(g); r.q = g; // his bones are given their length before he moves
  const bend = own ? BEND.time * ss(BEND.legs[0], BEND.legs[1], legs(r) / s.size) : 0; let land = null, felt = null, clear = !aim && willed, calm = 0, curled = false, held = 0, wish = null; const falls = !willed && pick.move === 'rag'; const light = (s.board ? s.board + (own ? BEND.water : 0) : 1e3) / r.mass, film = [], b = { impulse: [0, 0, 0], loaded: 0, leave: own, move: pick.move, why: pick.why, saw: s, body: r, phase: aim && M.push[0] + M.push[1] > 0 ? 'push' : 'air', hit: -1, hitSpeed: 0, deep: -1, most: 0, bed: false, com: r.com, v: r.vel, u: 0, times: 0 /* how often he was taken again */, swum: [], taken: false, done: false, gave: [0, 0, 0], back: [0, 0, 0] /* what the board got from him in this step, N s: his push and his bumps, the other way round */, from: t,
    // board: { p, deck, q, v, w }: where it is now, or nothing. It goes its own way; here it only keeps his feet while he pushes, stays out of him, and pulls on the leash.
    step(t, dt, board = null) {
      if (b.done) return b; b.u += dt; const wet = b.hit >= 0; if (wet) b.hit += dt; let shape = cover ? 'guard' : M.air, can = own ? 1 / (1 + (len(r.spin()) / LEAVES.turns) ** 2) : 1, strong = cover ? COVER : pick.move === 'rag' ? WEAK : WEAK + (1 - WEAK) * can; r.push = r.twist = r.kick = null;
      b.back.fill(0); b.impulse.fill(0); b.loaded = 0;
      if (!own && b.phase === 'push') { // existing moves for other craft and starts
        const T = PUSH.time, p = M.push, want = add3(scale(aim.go, p[0] * soft), [0, p[1] * soft, 0]), k = Math.min(1, PUSH.most / (len(want) || 1)), v = board ? sub(r.vel, board.v) : [0, 0, 0]; felt = felt ? felt.map((a, i) => a + (v[i] - a) * Math.min(1, dt / 0.03)) : v; r.push = pressed(scale(want, k), felt, board ? rot(board.q, UP) : s.Y, light); { const g = add3(b.gave, scale(sub(r.push, [0, 9.81, 0]), dt)), n = len(g); if (n > PUSH.most) r.push = add3(r.push, scale(g, (PUSH.most / n - 1) / dt)); } b.gave = add3(b.gave, scale(sub(r.push, [0, 9.81, 0]), dt));
        land ??= landing(s, want, sea, t); const left = Math.max(0.12, Math.min(land - b.u, into(s, r))); spinTo(r, aim, left, r.mass * PUSH.arm * s.size * len(r.push));
        if (b.u >= T || !board) { b.phase = 'air'; r.struck = false; } /* feet that were wet on the deck are no landing yet */ if (b.u < T * 0.8 && M.air !== 'line') shape = 'tread'; }
      else if (wet) { const k = b.hit, after = k > M.keep; shape = after || cover ? M.then : M.wet; if (pick.move === 'rag') strong = after ? TIRED : cover ? COVER : WEAK; else if (after) strong = 0.5; /* Water that grows wild takes the stroke out of him, however often: he curls up, his arms round his head, until it lets go of him. The first time he may wake late, after that he waits LATEST at most */ if (!s.gentle && k > 0.5) { curled = r.at[0].rough > (curled ? TOSSED : ROUGH) || r.roofed(); held = curled ? held + dt : 0; if (curled && b.wakes && held < LATEST) { b.wakes = false; b.beat = undefined; calm = 0; b.curls = true; } } if (curled && !b.wakes && k > M.keep && pick.move !== 'rag') shape = 'curl'; if (b.curls && !b.wakes) { shape = 'curl'; if (!curled || held > LATEST) { b.wakes = true; b.curls = false; } } if (!b.wakes && !b.curls && k > 0.5) { const thrown = !s.gentle && (r.at[0].rough > ROUGH || r.roofed()); calm = !thrown && len(r.spin()) < QUIET.spin && !r.rough() && !(r.foam > QUIET.foam) ? calm + dt : 0; b.wakes = k > (b.times ? 0.5 : M.up) && (!thrown || k > LATEST) || pick.move === 'rag' && calm > QUIET.secs; } if (b.wakes) { shape = 'swim'; strong = 0.5; b.beat = ((b.beat ?? -dt / STROKE) + dt / STROKE) % 1; }
        const e = r.depth(HEAD); if (aim && k < M.keep && M.swim) { r.kick = scale(axis(r), M.swim * soft); steer(r, aim.head, aim.front, 70); } // hands and feet guide him like fins; it takes both to be in the water
        else if (b.wakes) { const own = 1 - ss(BLIND[0], BLIND[1], r.at[0].rough), A = axis(r), to = own >= 1 ? UP : unit(add3(scale(UP, own), scale(A, 1.001 - own))) /* in wild water nobody knows where up is: he strokes the way he lies */; if (e > -0.12) r.kick = scale(to, UPWARD.stroke * Math.min(1, s.mass / 80) * (1 - (r.foam || 0)) * (1 - Math.cos(2 * Math.PI * (b.beat + 0.12)))) /* with the pull; over a whole stroke 1 */; /* as strong as in the ride once he swims there, src/ride/rider.js */ if (own > 0) steer(r, UP, flat(rot(r.q, [1, 0, 0]), [1, 0, 0]), 80 * own); } }
      if (b.phase === 'air' && !wet && M.leap && b.u < PUSH.time + M.leap && land - b.u > 0.3) shape = 'leap'; // his feet come up behind him as they leave the deck, then he stretches
      if (b.phase === 'air' && !wet && aim && M.open && len(r.spin()) > FAST) shape = 'wide'; // turning too fast he opens up, which slows it
      if (board) { const q = board.q, X = rot(q, [1, 0, 0]), B = r.board ||= {}; B.p = board.p; B.v = [...board.v]; B.mass = s.board; B.X = X; B.Y = rot(q, UP); B.Z = rot(q, [0, 0, 1]); B.back = b.back; if (r.push) for (let k = 0; k < 3; k++) b.back[k] -= r.mass * r.push[k] * dt; B.half = (board.long || 1.8) / 2; B.wide = (board.wide || 0.5) / 2; B.thick = 0.07; B.feet = b.phase === 'push'; B.grips = B.feet && !!own; if (s.leash) { const c = r.cord ||= { i: s.kind === 'bodyboard' ? HANDR : s.stance < 0 ? ANKL : ANKR, long: s.kind === 'bodyboard' ? 2.5 : s.cord.long }; c.p = add3(board.deck || board.p, scale(X, s.cord.x)); c.v = board.v; } else r.cord = null; } else r.board = r.cord = null;
      let effort;
      const active = !b.wakes && !b.curls && !(wet && b.hit > M.keep);
      if (b.flight?.move && !wet) {
        const q = b.flight, dive = q.move === 'dive', tuck = q.move === 'ball';
        q.effort += (1 - q.effort) * (1 - Math.exp(-dt / FALLS.sees));
        const hold = q.effort / (1 + (len(r.spin()) / LEAVES.turns) ** 2);
        r.hold(S[MOVES[q.move].air], WEAK + (1 - WEAK) * hold);
        const inward = intoFace(r, s);
        effort = { go: inward, reach: dive ? 1 : 0, cover: tuck ? 1 : 0, can: hold,
          entry: { move: q.move, effort: q.effort, errorM: entryError(r) * r.size,
            alignment: dot(axis(r), inward) * (dive ? 1 : -1) },
          depth: s.depth, surface: s.surface };
      } else if (falls && active) {
        b.wish = wish = wishes(r, s, dt, wish);
        r.hold(wish.shape, WEAK + ((wet ? FALLS.wet : FALLS.most) - WEAK) * wish.knows * wish.can);
        effort = { reach: wish.reach, cover: wish.cover, can: wish.knows * wish.can, depth: s.depth, surface: s.surface };
      } else if (own && active) {
        effort = { go: own.aim.go, reach: 0, cover: own.small + own.feet, can, depth: s.depth, surface: s.surface };
        if (b.phase === 'push' && !board) release();
        if (b.phase !== 'push') {
          const left = until(r, s).left;
          effort.reach = own.reach(left);
          effort.cover *= 1 - effort.reach;
          r.hold(own.shape(left), strong);
        }
      } else r.hold(shape === 'swim' ? SWIM[b.beat * SWIM.length | 0] : S[shape === 'shoulder' && s.way < 0 && pick.move === 'shoulder' ? 'left' : shape], strong);
      if (own && b.phase === 'push') {
        const want = add3(scale(own.aim.go, own.push[0] * can * soft), [0, own.push[1] * can * soft, 0]);
        const target = scale(want, Math.min(1, PUSH.most / (len(want) || 1)));
        const B = r.board, path = board;
        const balance = ss(0, UPRIGHT, s.Y[1]); // fraction of the normal bend at handover
        // The game has already advanced the hull. Follow that particular
        // chord in position and orientation, starting at the previous pose.
        const leaveDeck = ago => {
          release();
          const left = until(r, s).left;
          effort.reach = own.reach(left);
          effort.cover *= 1 - effort.reach;
          keep(t + ago, effort);
          r.hold(own.shape(left), strong);
        };
        const press = (ago, h) => {
          if (b.phase !== 'push') return;
          deckAt(B, path, ago, dt);
          const feet = r.support(), load = b.u - dt + ago < bend * balance;
          const capacity = feet.map((foot, i) => !foot.on ? 0 :
            (1 - ss(0.04, 0.06, foot.gap / r.size)) * (load ? 1 : 1 - ss(0.84, BEND.straight, dist(r, HIPR + i, ANKR + i) / r.size)));
          const sum = capacity[0] + capacity[1];
          if (!sum) return leaveDeck(ago);
          if (!h) return; // departure check at the final pose, no second impulse
          const centre = add3(scale(feet[0].p, capacity[0] / sum), scale(feet[1].p, capacity[1] / sum));
          // path.v belongs to the hull COM. B.p is the bottom midpoint.
          // even() balanced the previous sole correction after its gather.
          r.gather();
          const org = path.org || [0, 0, 0];
          const arm = add3(sub(centre, B.p), add3(add3(scale(B.X, org[0]), scale(B.Y, org[1])), scale(B.Z, org[2])));
          const relative = sub(r.vel, add3(path.v, cross(path.w || [0, 0, 0], arm)));
          const drive = driveFrom(B.Y, target, own, can * soft, balance);
          // Along the deck he feels slip. Out of it he budgets the speed
          // his legs gave him after gravity. A sinking hull can open a gap
          // but adds nothing to that budget. Both soles still gate every
          // substep. Filter in the moving deck axes before reconstructing.
          const gain = dot(b.gave, B.Y);
          const sense = [dot(relative, B.X), gain, dot(relative, B.Z)];
          felt = felt ? felt.map((v, i) => v + (sense[i] - v) * Math.min(1, h / 0.03)) : sense;
          const feedback = add3(add3(scale(B.X, felt[0]), scale(B.Y, felt[1])), scale(B.Z, felt[2]));
          const available = BEND.one * Math.max(...capacity) + (1 - BEND.one) * Math.min(...capacity);
          const weight = 9.81 * Math.max(0, B.Y[1]);
          const a = load ? scale(B.Y, weight * BEND.bears) : pressed(drive, feedback, B.Y, light, weight);
          const force = limited(b.gave, scale(a, available), h);
          const pressure = dot(force, B.Y) * r.mass;
          if (!(pressure > 0)) return leaveDeck(ago);
          r.push = force; r.twist = null;
          feet.forEach((foot, j) => foot.load = pressure * capacity[j] / sum);
          if (!load) spinTo(r, own.aim, Math.max(0.12, Math.min(until(r, s).left, into(s, r))), r.mass * PUSH.arm * s.size * len(force));
          r.hold(load ? bends(r) : pushes(r), strong);
          b.gave = add3(b.gave, scale(sub(force, [0, 9.81, 0]), h));
          b.loaded += h;
          for (let i = 0; i < 3; i++) { const J = force[i] * r.mass * h; b.impulse[i] += J; b.back[i] -= J; }
          const leg = { normal: B.Y, request: target, drive, relative, gain, feedback, balance, bending: load };
          keep(t + ago, { ...effort, support: available, leg, feet: feet.map(({ p, on, load, gap }) => ({ p: on ? p : add3(p, scale(B.Y, gap)), on, load })), force: scale(force, r.mass) });
        };
        r.step(t, dt, press);
        press(dt, 0);
      } else {
        if (effort) keep(t, effort);
        r.step(t, dt);
      }
      const chest = -r.near(r.at[0], ...[0, 1, 2].map(k => (r.x[3 * NECK + k] + r.x[3 * WAIST + k]) / 2)).d; b.deep = chest; b.most = Math.max(b.most, chest); b.bed = r.touch; if (b.phase !== 'push' && !wet) { const foot = Math.max(r.depth(ANKR), r.depth(ANKL)), in1 = Math.max(r.depth(HIPR), r.depth(HIPL), r.depth(NECK), M.head ? Math.max(r.depth(HANDR), r.depth(HANDL), r.depth(HEAD)) : -1) > 0; clear ||= foot < -0.1 * s.size /* the sole too */; if (!in1 && (M.head || !clear)) r.struck = false; if (b.flight && !b.flight.landed ? enterWater(b) : r.struck || in1) { b.hit = 0; b.hitSpeed = r.hitSpeed; }
      else if (b.flight) r.struck = false; } /* when the water has him. Feet still wet from a low deck are no landing, and going in head first feet that skim the water are none either */ if (b.hit >= 0) { const head = r.depth(HEAD); b.phase = b.hit < 0.15 ? 'in' : head > 0.05 ? 'under' : b.phase === 'in' && b.hit < 0.4 ? 'in' : 'up'; b.out = !b.wakes || r.roofed() ? 0 : b.phase === 'up' ? (b.out || 0) + dt : Math.max(0, (b.out || 0) - dt / 3); /* a wave that washes over his face does not send him back to the start */ if (b.out > (rot(r.q, UP)[1] > 0.7 ? 0.35 : 0.7) && !(r.at[0].rough > LETS * (s.gentle ? 1 : lesser(r.com[1] + b.deep - r.bed(r.com[0], r.com[2])))) && !r.hurled() /* in the lip nobody floats */ && r.under > -0.4 /* nor in the air above the water */ || b.hit > MOST || b.u > MOST + 6 && !b.times) b.done = true; }
      if (r.cord) { const i = 3 * r.cord.i, T = b.tie ||= { p: [0, 0, 0], v: [0, 0, 0] }; for (let k = 0; k < 3; k++) { T.p[k] = r.x[i + k]; T.v[k] = r.v[i + k]; } } else b.tie = null;
      // t is the start of this step. A marked pose belongs to its endpoint.
      // During the push the next force is unknown until the next substep.
      keep(own || falls ? t + dt : t, own && b.phase === 'push' ? undefined : effort);
      if (effort && r.strikes) film.at(-1).strikes = r.strikes;
      return b;
    },
    // White water takes him while the ride has him swimming: he is this body again, upright as he was drawn, where he is and as he moves. As often as waves come.
    again(t, com, v) { const front = flat(rot(r.q, [1, 0, 0]), [1, 0, 0]), g = axesQ(UP, unit(cross(front, UP)), [0, 0, 0, 1]), P = SWIM[0], x = new Float64Array(3 * N), c = [0, 0, 0]; for (let i = 0; i < N; i++) { const p = rot(g, [P[3 * i] * r.size, P[3 * i + 1] * r.size, P[3 * i + 2] * r.size]); for (let k = 0; k < 3; k++) { x[3 * i + k] = p[k]; c[k] += p[k] * r.m[i] / r.mass; } } for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) x[3 * i + k] += com[k] - c[k];
      b.swum.push([film[film.length - 1].t, t]); r.set(x, v); r.frame(g); r.q = g; b.times++; b.done = b.wakes = false; b.beat = undefined; b.hit = Math.max(M.keep || 0, 0.5) + 0.01; b.phase = 'up'; b.out = calm = 0; keep(t); return b; },
    // Did the ride have him at t, swimming, and not this body?
    swims(t) { return b.done && t > film[film.length - 1].t || b.swum.some(([a, c]) => t > a && t < c); },
    marks(t) {
      if (t < b.from - SAME_TIME || t > b.end + SAME_TIME || !Number.isFinite(t)) return null;
      t = clamp(t, b.from, b.end);
      if (b.swims(t)) return null;
      const { a, c, x, f } = sample(t);
      if (!a.effort) return null;
      const point = i => [x[3 * i], x[3 * i + 1], x[3 * i + 2]];
      const strikes = a.strikes?.flatMap((impulse, i) => [{ p: point(i), impulse }]);
      return { ...a.effort, strikes, t, com: a.c.map((v, i) => v + f * (c.c[i] - v)), head: point(HEAD), hands: [point(HANDR), point(HANDL)], across: sub(point(SHR), point(SHR + 1)), hips: scale(add3(point(HIPR), point(HIPL)), 0.5) };
    },
    // Him at any moment of it, for the drawing and for the replay: { mode, hips, q, limbs, mood, wind }.
    // Trying begins at the tap. Nearest-frame sampling would anticipate it
    // by half a step when a film stops just before that input.
    at(t) { const { a, c, x, f } = sample(t), m = f < 0.5 ? a : c, o = r.pose.call({ x, size: s.size }, s.stance); return { mode: 'fallen', ...o, mood: s.gentle ? 'joy' : m.hit < 0 ? pick.move === 'rag' && !a.trying ? 'panic' : 'effort' : HURT, wind: m.hit < 0 ? scale(m.v, -1) : [0, 0, 0], hit: m.hit, v: m.v }; },
    // The hand wing he let go: it blows downwind to the end of its cord, its nose to the wind, sinks as a light sheet does and then lies on the water. { p: x and z from his middle, y in the world, q }.
    sail(t) { const w = s.wing; if (!w || !down) return null; const u = Math.max(0, t - b.from), k = CORD * (1 - Math.exp(-1.6 * u)), f = Math.exp(-3 * u), n = film.length; let i = n - 1; while (i > 0 && film[i].t > t) i--; const c = film[i].c, a = sub(w.p, s.com), x = a[0] * f + down[0] * k, z = a[2] * f + down[2] * k, y = w.p[1] - SINK * (u - (1 - f) / 3), h = nearest(sea.sheets(c[0] + x, y, c[2] + z, t), [c[0] + x, y, c[2] + z]), low = h.y + 0.25, lies = clamp(1 - (y - low) / 0.8, 0, 1), Y = unit(add3(scale([h.nx, h.ny, h.nz], lies), scale(unit([down[0] * -0.35, 1, down[2] * -0.35]), 1 - lies))), q = axesQ(Y, cross(scale(down, -1), Y), [0, 0, 0, 1]), d = q[0] * w.q[0] + q[1] * w.q[1] + q[2] * w.q[2] + q[3] * w.q[3], g = Math.exp(-3.5 * u) * (d < 0 ? -1 : 1), m = q.map((v, j) => v * (1 - Math.abs(g)) + w.q[j] * g), l = Math.hypot(...m) || 1; return { p: [x, Math.max(y, low), z], q: m.map(v => v / l) }; },
    get end() { return film[film.length - 1].t; }, get hips() { return [0, 1, 2].map(k => (r.x[3 * HIPR + k] + r.x[3 * HIPL + k]) / 2); } };
  if (!own && b.phase === 'push') { const w = add3(scale(aim.go, M.push[0] * soft), [0, M.push[1] * soft, 0]), p = pressed(scale(w, Math.min(1, PUSH.most / len(w))), [0, 0, 0], s.Y, light); b.back = scale(p, -r.mass / 120); } // the board bears him from the first moment on
  // An ankle that was already clear cannot establish a fictitious deck
  // height. Check the handover pose even before the first moving sample.
  if (own) {
    r.board = { p: s.deck, deck: s.deck, X: s.X, Y: s.Y, Z: s.Z, half: (s.long || 1.8) / 2, wide: (s.wide || 0.5) / 2, thick: 0.07 };
    r.support();
    if (!r.stands) release();
  }
  // The first standing reaction is zero until we know the actual hull and
  // step length. Game.feel hands each measured impulse to the board once.
  function release() {
    b.phase = 'air'; r.struck = false; r.push = r.twist = null;
    if (r.board) r.board.feet = r.board.grips = false;
    if (r.soles) for (const f of r.soles) { f.load = 0; f.on = false; }
  }
  function sample(t) {
    let lo = 0, hi = film.length;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (film[mid].t > t + SAME_TIME) hi = mid;
      else lo = mid;
    }
    const a = film[lo], c = film[hi] || a, x = new Float64Array(3 * N);
    const f = c.t > a.t ? clamp((t - a.t) / (c.t - a.t), 0, 1) : 0;
    for (let k = 0; k < 3 * N; k++) x[k] = a.x[k] + (c.x[k] - a.x[k]) * f;
    return { a, c, x, f };
  }
  function keep(t, effort) {
    const prev = film.at(-1);
    // The completed impulse belongs to this endpoint. The next step may
    // replace its effort at the same time, but cannot erase that impulse.
    const last = prev && Math.abs(prev.t - t) < SAME_TIME ? film.pop() : undefined;
    film.push({ t, trying: !!b.flight?.move, strikes: last?.strikes, x: Float32Array.from(r.x), hit: b.hit, v: [...r.vel], c: [...r.com], effort });
    const i = film.length - 2;
    if (i > 1 && !film[i].strikes && !film[i].effort && !film[i - 1].effort && film[i].t - film[i - 1].t < 1 / 70) film.splice(i, 1);
  }
  keep(t); return b;
}
const HURT = { jaw: -0.06, in: -1.2, out: -0.6, smile: -0.2, lid: 0.97, arms: 0, chin: 0 }; // mouth shut, eyes shut: the water is at his face
const axis = r => unit(sub([0, 1, 2].map(k => r.x[3 * NECK + k]), [0, 1, 2].map(k => (r.x[3 * HIPR + k] + r.x[3 * HIPL + k]) / 2)));
// Seconds from the start of the push until the water has him, if he flies free: so far he may turn over. On a steep face he falls long.
const landing = (s, push, sea, t) => { const T = PUSH.time, c = s.com, v = s.v; for (let q = 0.1; q < 2.5; q += 0.1) { const f = Math.max(0, q - T), k = q < T ? q * q / (2 * T) : q - T / 2, x = c[0] + v[0] * q + push[0] * k, z = c[2] + v[2] * q + push[2] * k, y = c[1] + v[1] * q + push[1] * k - 4.905 * f * f; if (y - 0.3 < nearest(sea.sheets(x, y, z, t + q), [x, y - 0.3, z]).y) return q; } return 2.5; };
// Seconds until the wall beside him, as he goes toward it.
const into = (s, r) => { if (!s.uphill || !(s.wall < 9)) return Infinity; const f = s.face, v = dot(sub(r.vel, [f.u, f.v, f.w]), s.uphill) + 1.2; return v > 0.3 ? s.wall / v : Infinity; };
// A weak turning moment from hands and feet in the water, at most so many newton metres.
const steer = (r, head, front, most) => { const a = angle(r.q, head, front), w = r.spin(), m = sub(scale(a, 90), scale(w, 30)), l = len(m), f = Math.min(1, most * r.size ** 3 / (l || 1)) * clamp(r.under / 0.2, 0, 1); r.twist = r.free(...scale(m, f), [0, 0, 0]); };
