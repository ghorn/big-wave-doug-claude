// What he does when he leaves the board: on purpose, one of a few moves, chosen from where he faces, where he is going, the wave and the depth; out of control, none, and he is a rag doll. docs/BAIL.md says why, with sources.
//   const s = lookRound(state, sea, t); const { move, why } = choose(s); const b = createBail({ state, sea, t }); every step: b.step(t, dt, board); drawing: b.at(t)
// The moves only shape his body (rag.js) and give one push with the legs. All the rest is physics. Nothing here draws or writes to the ocean.
import { Rag, shape, rot, axesQ, sub, add3, scale, dot, cross, unit, N, HIPR, HIPL, NECK, HEAD, SHR, HANDR, HANDL, ANKR, ANKL, KNEER, ELBR, WAIST, BODY } from './rag.js';
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, len = a => Math.hypot(a[0], a[1], a[2]), UP = [0, 1, 0], flat = (v, d) => { const l = Math.hypot(v[0], v[2]); return l > 1e-3 ? [v[0] / l, 0, v[2] / l] : d; };
// Beyond these he has no choice any more. Our own judgement: a trained surfer still sorts himself out below them.
export const LOST = { tilt: 0.9, spin: 4, air: 0.35, tip: 0.3 }; // his lean away from balance (rad), how fast he turns over (rad/s), seconds without the board under his feet, up axis of the board against the sky (1 flat, 0 on edge)
// And what the choice goes by. shallow: metres of water that a dive needs (pool rules ask 1.5 m and more for a flat racing dive; a surfer comes from higher up and does not see the ground). fast: m/s over the water. lip: s. beside: m to the wall. drop: metres he falls.
export const CHOICE = { shallow: 2.5, fast: 8, slow: 4, lip: 1.5, beside: 2.5, drop: 1.8, clean: 11, side: 70 * Math.PI / 180, back: 125 * Math.PI / 180 };
// clean: m/s up to which he still dives when he faces the way he goes. side, back: from what angle between his chest and his way he goes over a shoulder, and from what angle he goes backwards. Our own judgement too.
// Feet press on the deck and hold by rubbing; they cannot pull on it. What the push gives him, m/s2: want (m/s) over PUSH.time and his weight. v: his way seen from the board, Y: up from the deck, r: board over rider in mass.
// Straight down the water holds the board, along the deck next to nothing does: there a hard push only shoots the light board away from under him.
const pressed = (want, v, Y, r) => { const a = add3(scale(want, 1 / PUSH.time), [0, 9.81, 0]), n = Math.max(0, dot(a, Y)), high = Math.max(dot(want, Y), 0.6 * Math.min(len(want), PUSH.most)) /* the board gives no hold sideways, so he jumps up from it */, up = Math.max(n, 9.81 + high / PUSH.time * 0.8) * (n > 0) * clamp((high - dot(v, Y)) / (0.2 * high), 0, 1), t = sub(a, scale(Y, dot(a, Y))), l = len(t) || 1, d = scale(t, 1 / l), quick = Math.min(len(want), PUSH.most), left = Math.max(0, quick - dot(v, d)), f = Math.min(l, PUSH.grip * up, r * left / 0.03); return add3(scale(Y, up), scale(d, f)); };
export const PUSH = { grip: 0.9 /* wax and bare feet */, most: 2.8, time: 0.2, arm: 0.35 }; // what his legs give (m/s) and in what time; how far from his middle the push can pass, which is all the spin he can make (m)

// The choice. way: the angle from where his chest looks to where he will go (rad, + to his right). s: { kind, mode, tilt, spin, air, tip, speed, depth, wall, lip, drop }. wall: metres to the face beside him, lip: seconds until it is over him, both Infinity when there is none.
export function choose(s) {
  const C = CHOICE, say = (move, why) => ({ move, why }), fast = `${Math.round(s.speed)} m/s`;
  if (s.kind !== 'bodysurf' && (s.tilt > LOST.tilt || s.spin > LOST.spin || s.air > LOST.air || s.tip < LOST.tip)) return say('rag', 'Already out of control');
  if (s.kind === 'bodysurf') return s.depth < 1 ? say('flat', 'Stayed flat, it is shallow') : say('tuck', 'Tucked a shoulder, out the back');
  if (s.kind === 'bodyboard') return say('slide', 'Slid off the back, leash in hand');
  if (s.kind === 'wing') return say('away', 'Let the wing go, jumped clear');
  if (s.kind === 'surffoil') return say('away', 'Jumped clear of the foil');
  if (s.mode === 'tow' && !(s.lip < C.lip)) return say('sit', 'Let go and sat down');
  if (s.mode === 'prone') return s.lip < C.lip && s.depth > C.shallow ? say('dive', 'Dived under the lip') : say('slide', 'Slid off the back');
  if (s.depth < C.shallow) return s.drop > C.drop ? say('feet', 'Feet first, shallow reef') : say('flat', 'Fell flat, shallow reef');
  const a = Math.abs(s.way || 0), side = a > C.side, back = a > C.back, near = s.wall < C.beside;
  if (s.lip < C.lip && (near || s.speed < C.fast)) return back ? say('ball', 'Tucked up under the lip') : side ? say('shoulder', 'Over the shoulder, under the lip') : say('dive', 'Dived under the lip');
  if (s.speed < C.slow && !near) return back ? say('back', 'Fell off backwards') : side ? say('hip', 'Dropped off on the hip') : s.wall < 9 ? say('dive', 'Dived out over the back') : say('feet', 'Hopped off, feet first'); // slow, his way hardly counts: he goes for the wave behind the board, or where he looks
  if (back) return s.speed > C.fast ? say('ball', `Going backwards, tucked up, ${fast}`) : say('seat', 'Going backwards, sat down');
  if (side) return s.speed > C.fast ? say('hip', `Going sideways, fell on the hip, ${fast}`) : say('shoulder', near ? 'Over the shoulder into the face' : 'Going sideways, over the shoulder');
  return s.speed > C.clean ? say('ball', `Tucked up, ${fast}`) : say('dive', near ? 'Dived into the face' : 'Dived ahead');
}

// ---- what he can see ----
// sea: { sheets(x, y, z, t), water(x, y, z, t, o), bed(x, z) }. From a wave field, or from any other ocean of the ride.
export const seaOf = (ocean, field) => ({ sheets: field?.layers ? (x, y, z, t) => field.layers(x, z, t) : (x, y, z, t) => { const s = ocean.surface(x, y, z, t, null, { brief: true }); return [{ y: y - (s.d / Math.max(0.05, s.ny)), nx: s.nx, ny: s.ny, nz: s.nz, u: s.u, v: s.v, w: s.w }]; }, water: (x, y, z, t, o) => ocean.water(x, y, z, t, o), bed: (x, z) => ocean.bed(x, z) });
const nearest = (S, p) => { let b = S[0], e = Infinity; for (const h of S) { const d = Math.abs((p[1] - h.y) * h.ny); if (d < e) { e = d; b = h; } } return b; };
// The state of ride and rider in plain numbers. was: what measure() said one step before, when he was still on it.
export const knows = R => !!(R.lat && R.long && R.bad && R.gear); // a ride of another build falls in its own way
export function measure(R, o = {}) { if (!knows(R)) return o; o.tilt = Math.max(Math.abs(R.lat[0]), Math.abs(R.long[4])); o.air = R.bad.air; o.mode = R.mode === 'stand' && R.tow ? 'tow' : R.mode; o.leash = R.leash; o.legs = R.legLen; return o; }
export function stateOf(R, pose, { stance = 1, was = measure(R), size = 1, gentle = false } = {}) {
  const M = R.R, turn = a => [0, 1, 2].map(i => M[3 * i] * a[0] + M[3 * i + 1] * a[1] + M[3 * i + 2] * a[2]), W = turn(R.W), com = [...pose.rider.com], v = [...R.Vr], feet = pose.rider.feet.map(f => [...f]), X = turn([1, 0, 0]), Y = turn([0, 1, 0]), Z = turn([0, 0, 1]), stands = was.mode === 'stand' || was.mode === 'tow' || was.mode === 'popup';
  // He turns over his feet as fast as his middle leaves them, and with the board about his own length.
  let w = [...W]; if (stands) { const deck = pose.board.deck, foot = [0, 1, 2].map(i => deck[i] + X[i] * dot(sub(com, deck), X)), e = sub(com, foot), l = Math.max(0.5, len(e)), r = sub(foot, R.X), vf = add3(R.V, cross(W, r)), k = scale(e, 1 / len(e)); w = add3(scale(cross(e, sub(v, vf)), 1 / (l * l)), scale(k, dot(W, k))); }
  const lies = R.gear.lies; return { kind: !lies ? R.kind : lies.body ? 'bodysurf' : 'bodyboard', mode: was.mode, stance, size, gentle, com, v, w, feet, X, Y, Z, deck: [...pose.board.deck], tilt: was.tilt, air: was.air, tip: M[4], leash: was.leash, spin: len(w), board: R.mb, mass: R.r.mass * (size < 0.95 && R.r.mass > 50 ? size ** 2.6 : 1), vest: R.vest ? 200 : gentle ? 60 : 0 /* N; the small one always wears hers */, wing: pose.wing ? { p: [...pose.wing.p], q: [...pose.wing.q] } : null };
}
export function lookRound(state, sea, t) {
  const { com: c, v } = state, S = sea.sheets(...c, t), h = nearest(S, [c[0], c[1] - 0.6, c[2]]), up = Math.hypot(h.nx, h.nz) > 0.12 ? unit([-h.nx, 0, -h.nz]) : null; let wall = Infinity, tall = 0, lip = Infinity;
  if (up) for (const d of [0.5, 1, 1.5, 2, 3, 5, 8]) { const y = Math.max(...sea.sheets(c[0] + up[0] * d, c[1], c[2] + up[2] * d, t).map(s => s.y)) - c[1]; tall = Math.max(tall, y); if (y > 0.2 && wall === Infinity) wall = d; }
  for (const q of [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5]) { const S = sea.sheets(c[0] + v[0] * q, c[1], c[2] + v[2] * q, t + q); if (S.length > 1 && Math.max(...S.map(s => s.y)) > S[S.length - 1].y + 1.2) { lip = q; break; } } // a sheet over a sheet: the lip, where he will be if he stays on
  const land = [c[0] + v[0] * 0.5, c[2] + v[2] * 0.5], low = nearest(sea.sheets(land[0], c[1], land[1], t + 0.5), [land[0], c[1] - 0.8, land[1]]), depth = Math.min(low.y - sea.bed(...land), h.y - sea.bed(c[0], c[2]));
  // Where his chest looks when he leaves (he may be turning), where he moves over the water, and where he will go: that way, and toward a wall close by. Slow, he goes where he looks.
  const speed = Math.hypot(v[0] - h.u, v[1] - h.v, v[2] - h.w), rel = [v[0] - h.u, 0, v[2] - h.w], P = standing(state), z = [0, 1, 2].map(k => P[3 * SHR + k] - P[3 * SHR + 3 + k] + P[3 * HIPR + k] - P[3 * HIPL + k]), f = flat(cross(UP, z), flat(state.X, [1, 0, 0])), a = clamp(state.w[1] * 0.3, -1.2, 1.2), front = [f[0] * Math.cos(a) + f[2] * Math.sin(a), 0, f[2] * Math.cos(a) - f[0] * Math.sin(a)];
  const slow = len(rel) < 2, run = slow ? front : flat(rel, front), go = up && (wall < CHOICE.beside || lip < CHOICE.lip || speed < CHOICE.slow && wall < 9) ? flat(add3(scale(run, slow ? 0.2 : Math.min(1, speed / 9)), scale(up, 1.3)), run) : run, way = Math.atan2(dot(cross(front, UP), go), dot(front, go));
  return { ...state, speed, front, run, go, way, depth, wall, lip, drop: Math.max(0, c[1] - 0.8 - low.y) + Math.max(0, h.v - v[1]) ** 2 / 19.62, tall, uphill: up, face: h };
}

// ---- how he looks at the start: his true pose on the board ----
export function standing(s) {
  const { com, feet, X, Y, Z, mode, stance, size } = s, P = new Float64Array(3 * N), put = (i, p) => { P[3 * i] = p[0]; P[3 * i + 1] = p[1]; P[3 * i + 2] = p[2]; }, at = (o, a, b, c, x, y, z) => [0, 1, 2].map(i => o[i] + (a[i] * x + b[i] * y + c[i] * z) * size);
  const lie = (a, b, c, S) => { const g = [0, 0, 0], r = new Rag({ size: 1 }); for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) g[k] += r.m[i] / r.mass * S[3 * i + k]; for (let i = 0; i < N; i++) put(i, at(com, a, b, c, S[3 * i] - g[0], S[3 * i + 1] - g[1], S[3 * i + 2] - g[2])); return P; };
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
  S = { line: LINE, ball: BALL, guard: GUARD, star: shape({ arm: 1.25, out: 1.0, elbow: 0.25, wide: 0.5, hip: 0.25, knee: 0.3, nod: 0.45 }), feet: shape({ hip: 0.45, knee: 0.8, arm: 2.5, elbow: 1.9, across: 0.35, out: 0.55, wide: 0.1, nod: 0.3 }), sit: shape({ fold: 0.15, nod: 0.35, hip: 1.35, knee: 1.0, arm: 0.9, elbow: 0.5, out: 0.5, wide: 0.2 }), wide: shape({ hip: 0.35, knee: 0.4, arm: 1.6, out: 0.9, elbow: 0.4, wide: 0.35, nod: 0.35 }), long: shape({ arm: 2.6, elbow: 0.35, out: 0.15, wide: 0.1, fold: -0.1 }), shoulder: shape({ arm: [3.0, 0.15], out: [0.02, 0.15], elbow: 0.1, wide: 0.03, nod: 0.45, fold: 0.15 }), left: shape({ arm: [0.15, 3.0], out: [0.15, 0.02], elbow: 0.1, wide: 0.03, nod: 0.45, fold: 0.15 }), side: shape({ fold: 0.2, nod: 0.35, hip: 0.6, knee: 0.8, arm: 2.3, elbow: 1.7, across: 0.35, out: 0.4, wide: 0.06 }), seat: shape({ fold: 0.5, nod: 0.55, hip: 1.6, knee: 1.3, arm: 1.2, elbow: 0.9, across: 0.3, out: 0.2, wide: 0.1 }), limp: shape({ fold: 0.3, nod: 0.35, hip: 0.5, knee: 0.7, arm: 0.6, out: 0.5, elbow: 0.7, wide: 0.25 }), tread: shape({ fold: 0.15, hip: 0.45, knee: 0.8, arm: 0.6, out: 0.5, elbow: 0.7, wide: 0.2 }) };
// air: his shape on the way, wet: once he is in, for so many seconds, then: after that, until he comes up. push: along his feet's own axes: to the side he goes, up (m/s). swim: newtons he pulls with, wet. up: seconds after the water has him when he makes for the surface.
export const MOVES = {
  dive: { air: 'line', wet: 'line', keep: 1.5, then: 'guard', push: [2.4, 1.2], swim: 160, up: 1.9 }, ball: { air: 'ball', wet: 'ball', keep: 1.0, then: 'guard', push: [2.1, 1.6], swim: 0, up: 2.2 }, flat: { air: 'star', wet: 'star', keep: 0.35, then: 'guard', push: [1.6, 1.0], swim: 0, up: 1.3 }, feet: { air: 'feet', wet: 'guard', keep: 1, then: 'guard', push: [1.2, 0.8], swim: 0, up: 1.4 },
  back: { air: 'wide', wet: 'wide', keep: 0.4, then: 'guard', push: [1.5, 0.5], swim: 0, up: 1.0 }, away: { air: 'wide', wet: 'star', keep: 0.5, then: 'guard', push: [2.6, 1.0], swim: 0, up: 1.1 }, sit: { air: 'sit', wet: 'sit', keep: 0.8, then: 'tread', push: [0, 0], swim: 0, up: 0.6 }, slide: { air: 'long', wet: 'long', keep: 0.3, then: 'tread', push: [1.2, 0], swim: 0, up: 0.5 },
  shoulder: { air: 'shoulder', wet: 'shoulder', keep: 1.0, then: 'guard', push: [1.8, 1.6], swim: 80, up: 1.6 }, hip: { air: 'side', wet: 'side', keep: 0.6, then: 'guard', push: [0.8, 1.5], swim: 0, up: 1.4 }, seat: { air: 'seat', wet: 'seat', keep: 0.7, then: 'guard', push: [1.0, 1.4], swim: 0, up: 1.3 },
  tuck: { air: 'shoulder', wet: 'shoulder', keep: 1.1, then: 'guard', push: [0.8, 0], swim: 200, up: 1.5 }, rag: { air: 'limp', wet: 'limp', keep: 1.8, then: 'guard', push: null, swim: 0, up: 2.6 } };
const WEAK = 0.07, COVER = 0.2, TIRED = 0.25; // how strongly a rag doll holds itself together, when he bails out of control: hands to the head, no more; and what comes back to him afterwards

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
    case 'away': { const t = [Y[0], 0, Y[2]], l = Math.hypot(t[0], t[2]), F = flat(s.Z, side), go = l > 0.12 ? unit(t) : scale(F, s.stance < 0 ? 1 : -1); return { go: unit(add3(go, scale(on, -0.35))), head: lean(go, 0.25), front: lean(on, 0.9) }; } // the foil hangs under the board: he goes where the deck looks; level, off his heels, behind the wing's arc
    case 'sit': return { go: scale(on, -1), head: lean(scale(on, -1), 1.15), front: on };
    case 'slide': return { go: scale(on, -1), head: lean(on, 0.35), front: lean(on, -1.2) };
    case 'tuck': { const go = into || run; return { go, head: unit(add3(add3(scale(run, 0.45), go), [0, -0.35, 0])), front: [0, -1, 0] }; }
  }
}
const angle = (q, head, front) => { // the turn from how he is to how he should be, as one vector (rad, world)
  const Z = unit(cross(front, head)), g = axesQ(head, Z, [0, 0, 0, 1]), i = [-q[0], -q[1], -q[2], q[3]], w = g[3] * i[3] - g[0] * i[0] - g[1] * i[1] - g[2] * i[2], s = w < 0 ? -1 : 1, x = [g[3] * i[0] + g[0] * i[3] + g[1] * i[2] - g[2] * i[1], g[3] * i[1] - g[0] * i[2] + g[1] * i[3] + g[2] * i[0], g[3] * i[2] + g[0] * i[1] - g[1] * i[0] + g[2] * i[3]], l = len(x); return l < 1e-6 ? [0, 0, 0] : scale(x, s * 2 * Math.atan2(l, Math.abs(w)) / l); };

// down: where the wind blows to (unit, level), for the hand wing: thrown that way it is out of his reach and he out of its.
const CORD = 2.2; // metres of cord on the hand wing
export function createBail({ state, sea, t, willed = true, move = null, down = null }) {
  const s = lookRound(state, sea, t), pick = move ? { move, why: `Asked for: ${move}` } : willed ? choose(s) : { move: 'rag', why: '' }, M = MOVES[pick.move], soft = s.gentle ? 0.6 : 1, r = new Rag({ mass: s.mass, size: s.size, vest: s.vest, ...sea }), cover = willed && pick.move === 'rag' /* he meant to leave, but is out of control */, aim = pick.move === 'rag' ? null : aims(s, pick.move), g = axesQ(UP, s.Z, [0, 0, 0, 1]);
  const middle = [...s.com]; for (let n = 0; n < 4; n++) { r.x.set(standing({ ...s, com: middle })); for (let k = 0; k < 12; k++) { for (const b of r.bones) r.rod(b[0], b[1], b[2], b[2]); for (const b of r.limits) r.rod(b[0], b[1], b[2], b[3]); } r.gather(); for (let k = 0; k < 3; k++) middle[k] += s.com[k] - r.com[k]; } /* his feet stay on the deck and his middle is where it was */ r.set(r.x.slice(), s.v, s.w); r.frame(g); r.q = g; // his bones are given their length before he moves
  let land = null, felt = null; const light = (s.board || 1e3) / r.mass, film = [], b = { move: pick.move, why: pick.why, saw: s, body: r, phase: aim && M.push[0] + M.push[1] > 0 ? 'push' : 'air', hit: -1, hitSpeed: 0, deep: -1, most: 0, bed: false, com: r.com, v: r.vel, u: 0, taken: false, done: false, gave: [0, 0, 0], back: [0, 0, 0] /* what the board got from him in this step, N s: his push and his bumps, the other way round */, from: t,
    // board: { p, deck, q, v, w }: where it is now, or nothing. It goes its own way; here it only keeps his feet while he pushes, stays out of him, and pulls on the leash.
    step(t, dt, board = null) {
      if (b.done) return b; b.u += dt; const wet = b.hit >= 0; if (wet) b.hit += dt; let shape = cover ? 'guard' : M.air, strong = cover ? COVER : pick.move === 'rag' ? WEAK : 1; r.push = r.twist = r.kick = null;
      if (b.phase === 'push') { // both feet on the deck: it carries him, and he pushes off
        const T = PUSH.time, p = M.push, want = add3(scale(aim.go, p[0] * soft), [0, p[1] * soft, 0]), k = Math.min(1, PUSH.most / (len(want) || 1)), v = board ? sub(r.vel, board.v) : [0, 0, 0]; felt = felt ? felt.map((a, i) => a + (v[i] - a) * Math.min(1, dt / 0.03)) : v; r.push = pressed(scale(want, k), felt, board ? rot(board.q, UP) : s.Y, light); { const g = add3(b.gave, scale(sub(r.push, [0, 9.81, 0]), dt)), n = len(g); if (n > PUSH.most) r.push = add3(r.push, scale(g, (PUSH.most / n - 1) / dt)); } b.gave = add3(b.gave, scale(sub(r.push, [0, 9.81, 0]), dt));
        land ??= landing(s, want, sea, t); const left = Math.max(0.12, Math.min(land - b.u, into(s, r))), a = angle(r.q, aim.head, aim.front), w = r.spin(), need = sub(scale(a, 1 / left), w), most = r.mass * PUSH.arm * s.size * len(r.push), I = r.I, L = [I[0] * need[0] + I[3] * need[1] + I[4] * need[2], I[3] * need[0] + I[1] * need[1] + I[5] * need[2], I[4] * need[0] + I[5] * need[1] + I[2] * need[2]], m = scale(L, 1 / 0.08), f = Math.min(1, most / (len(m) || 1)); r.twist = r.free(...scale(m, f), [0, 0, 0]);
        if (b.u >= T || !board) { b.phase = 'air'; r.struck = false; } /* feet that were wet on the deck are no landing yet */ if (b.u < T * 0.8 && M.air !== 'line') shape = 'tread'; }
      else if (wet) { const k = b.hit, after = k > M.keep; shape = after || cover ? M.then : M.wet; if (pick.move === 'rag') strong = after ? TIRED : cover ? COVER : WEAK; else if (after) strong = 0.5; if (k > M.up) { shape = 'tread'; strong = 0.5; }
        const e = r.depth(HEAD); if (aim && k < M.keep && M.swim) { r.kick = scale(axis(r), M.swim * soft); steer(r, aim.head, aim.front, 70); } // hands and feet guide him like fins; it takes both to be in the water
        else if (k > M.up) { if (e > -0.12) r.kick = [0, Math.min(260, 120 + 60 * Math.max(0, e)) * (s.mass / 80), 0]; steer(r, UP, flat(rot(r.q, [1, 0, 0]), [1, 0, 0]), 80); } }
      if (board) { const q = board.q, X = rot(q, [1, 0, 0]), B = r.board ||= {}; B.p = board.p; B.v = [...board.v]; B.mass = s.board; B.X = X; B.Y = rot(q, UP); B.Z = rot(q, [0, 0, 1]); B.back = b.back; b.back.fill(0); if (r.push) for (let k = 0; k < 3; k++) b.back[k] -= r.mass * r.push[k] * dt; B.half = (board.long || 1.8) / 2; B.wide = (board.wide || 0.5) / 2; B.thick = 0.07; B.feet = b.phase === 'push'; if (s.leash) { const c = r.cord ||= { i: s.kind === 'bodyboard' ? HANDR : s.stance < 0 ? ANKL : ANKR, long: 2.5 }; c.p = add3(board.p, scale(X, 0.1 - B.half)); c.v = board.v; } else r.cord = null; } else r.board = r.cord = null;
      r.hold(S[shape === 'shoulder' && s.way < 0 && pick.move === 'shoulder' ? 'left' : shape], strong); r.step(t, dt);
      const chest = -r.near(r.at[0], ...[0, 1, 2].map(k => (r.x[3 * NECK + k] + r.x[3 * WAIST + k]) / 2)).d; b.deep = chest; b.most = Math.max(b.most, chest); b.bed = r.touch; if (b.phase !== 'push' && !wet && r.struck) { b.hit = 0; b.hitSpeed = r.hitSpeed; } if (b.hit >= 0) { const head = r.depth(HEAD); b.phase = b.hit < 0.15 ? 'in' : head > 0.05 ? 'under' : b.phase === 'in' && b.hit < 0.4 ? 'in' : 'up'; b.out = b.phase === 'up' && b.hit > M.up ? (b.out || 0) + dt : 0; if (b.out > (rot(r.q, UP)[1] > 0.7 ? 0.35 : 1.5) || b.hit > 14 || b.u > 20) b.done = true; }
      keep(t); return b;
    },
    // Him at any moment of it, for the drawing and for the replay: { mode, hips, q, limbs, mood, wind }.
    at(t) { const n = film.length; let i = n - 1; while (i > 0 && film[i].t > t) i--; const a = film[i], c = film[Math.min(i + 1, n - 1)], f = c.t > a.t ? clamp((t - a.t) / (c.t - a.t), 0, 1) : 0, x = new Float64Array(3 * N); for (let k = 0; k < 3 * N; k++) x[k] = a.x[k] + (c.x[k] - a.x[k]) * f; const m = f < 0.5 ? a : c, o = r.pose.call({ x, size: s.size }, s.stance); return { mode: 'fallen', ...o, mood: s.gentle ? 'joy' : m.hit < 0 ? pick.move === 'rag' ? 'panic' : 'effort' : HURT, wind: m.hit < 0 ? scale(m.v, -1) : [0, 0, 0], hit: m.hit, v: m.v }; },
    // Where the hand wing is, seen from his middle: let go it flies downwind to the end of its cord.
    sail(t) { const w = s.wing; if (!w || !down) return null; const k = CORD * (1 - Math.exp(-1.6 * Math.max(0, t - b.from))), a = sub(w.p, s.com), f = Math.exp(-3 * Math.max(0, t - b.from)); return [a[0] * f + down[0] * k, a[1] * f + 0.3 * (1 - f), a[2] * f + down[2] * k]; },
    get end() { return film[film.length - 1].t; }, get hips() { return [0, 1, 2].map(k => (r.x[3 * HIPR + k] + r.x[3 * HIPL + k]) / 2); } };
  if (b.phase === 'push') { const w = add3(scale(aim.go, M.push[0] * soft), [0, M.push[1] * soft, 0]), p = pressed(scale(w, Math.min(1, PUSH.most / len(w))), [0, 0, 0], s.Y, light); b.back = scale(p, -r.mass / 120); } // the board bears him from the first moment on
  const keep = t => { film.push({ t, x: Float32Array.from(r.x), hit: b.hit, v: [...r.vel] }); if (film.length > 3 && film[film.length - 2].t - film[film.length - 3].t < 1 / 70) film.splice(film.length - 2, 1); }; keep(t); return b; // 60 a second
}
const HURT = { jaw: -0.06, in: -1.2, out: -0.6, smile: -0.2, lid: 0.97, arms: 0, chin: 0 }; // mouth shut, eyes shut: the water is at his face
const axis = r => unit(sub([0, 1, 2].map(k => r.x[3 * NECK + k]), [0, 1, 2].map(k => (r.x[3 * HIPR + k] + r.x[3 * HIPL + k]) / 2)));
// Seconds from the start of the push until the water has him, if he flies free: so far he may turn over. On a steep face he falls long.
const landing = (s, push, sea, t) => { const T = PUSH.time, c = s.com, v = s.v; for (let q = 0.1; q < 2.5; q += 0.1) { const f = Math.max(0, q - T), k = q < T ? q * q / (2 * T) : q - T / 2, x = c[0] + v[0] * q + push[0] * k, z = c[2] + v[2] * q + push[2] * k, y = c[1] + v[1] * q + push[1] * k - 4.905 * f * f; if (y - 0.3 < nearest(sea.sheets(x, y, z, t + q), [x, y - 0.3, z]).y) return q; } return 2.5; };
// Seconds until the wall beside him, as he goes toward it.
const into = (s, r) => { if (!s.uphill || !(s.wall < 9)) return Infinity; const f = s.face, v = dot(sub(r.vel, [f.u, f.v, f.w]), s.uphill) + 1.2; return v > 0.3 ? s.wall / v : Infinity; };
// A weak turning moment from hands and feet in the water, at most so many newton metres.
const steer = (r, head, front, most) => { const a = angle(r.q, head, front), w = r.spin(), m = sub(scale(a, 90), scale(w, 30)), l = len(m), f = Math.min(1, most * r.size ** 3 / (l || 1)) * clamp(r.under / 0.2, 0, 1); r.twist = r.free(...scale(m, f), [0, 0, 0]); };
