// The last seconds of a ride, kept as drawn poses, and the cameras to see them again; those that make a film of it are in cinema.js. The sea needs no recording: it is a function of time, so draw it at the replay's time.
//   give camera() the screen's width / height as a fourth value: upright, the lens is then as much wider as in src/app.js, or the breaking lip is off the screen
//   while riding, each frame: replay.push(t, pose, { c, z });   afterwards, for t from replay.start to replay.end: pose = replay.frame(t), cam = replay.camera('channel', pose, waveOf(field, t, pose)) => { eye, target, fov }
import { createCinema, CINEMA, placeOf } from './cinema.js';
const RATE = 30, MODES = ['stand', 'prone', 'kneel', 'tow', 'swim', 'fallen', 'sit'], HUGS = [null, 'turtle', 'duck', 'up'], clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, f) => a + (b - a) * f;
// [path, how many numbers, q for a rotation]
const CORE = [['board.p', 3], ['board.q', 4, 'q'], ['rider.com', 3], ['rider.lean', 1], ['rider.crouch', 1], ['rider.twist', 1], ['rider.feet.0', 3], ['rider.feet.1', 3], ['wing.p', 3], ['wing.q', 4, 'q'], ['wing.sheet', 1], ['rider.arms', 4] /* last: the places of the others are read by number */];
export const REPLAY_CAMERAS = { director: 'Film', heli: 'Helicopter', channel: 'Boat', cliff: 'Cliff', water: 'In the water', barrel: 'Inside the barrel', nose: 'Nose of the board' }; // camera() also knows drone and close

// The wave under a pose at time t: which way it breaks, its size, and the lowest place for an eye there. Works with WaveField.
export function waveOf(field, t, pose) { const p = pose.board.p, { w } = field.owner(p[0], p[2], t); const at = {}; return { dir: w.dir, L: w.L, top: (x, z, t) => field.layers(x, z, t)[0].y, /* air, and so much room above and below */ free: (x, y, z, t, room = 0.3) => field.water(x, y, z, t, at).air && field.water(x, y - room, z, t, at).air && field.water(x, y + room, z, t, at).air, clear: (x, z) => Math.max(field.layers(x, z, t)[0].y + 0.09 * w.L, field.bottom(x, z) + 1.7) }; }

// { c, z }: where the wave breaks then, x and z, or null: Boat and Drone keep it in the picture with him.
// extra: more of the pose to keep, as [path, how many numbers], for example [['rider.head', 3]]. learns: whatever pose.mode says is kept, also what no surfer does (a boat: src/craft/tape.js); without it an unknown one counts as standing
export function createReplay(seconds = 12, { extra = [], learns = false } = {}) {
  const does = [...MODES], modeOf = m => { let i = does.indexOf(m); if (i < 0 && learns && m) i = does.push(m) - 1; return Math.max(0, i); };
  const F = [...CORE, ...extra].map(([path, n, q]) => ({ keys: path.split('.'), n, q })); let size = 0; for (const f of F) { f.at = size; size += f.n; }
  // Optional target from the drag model, stored relative to the rider.
  // Keep the stroke channels (including signed reach) in their original slots.
  const touch = size;
  if (!learns) size += 4;
  const room = Math.ceil(clamp(seconds, 1, 120) * RATE) + 2, D = new Float32Array(room * size), T = new Float64Array(room), M = new Uint8Array(room), W = new Uint8Array(room), B = new Float32Array(2 * room); let head = 0, n = 0, now = 0, view = null, any = null, /* a wing somewhere in it; null: not looked yet */ about = NaN, cord; /* the leash of this ride: its length, as drawn */ const out = { board: { p: [0, 0, 0], q: [0, 0, 0, 1] }, rider: { feet: [[0, 0, 0], [0, 0, 0]], arms: [0, 0, 0] }, wing: null, mode: 'stand' }, wing = {};
  const slot = i => (head - n + i + 2 * room) % room, get = (o, keys) => { for (const k of keys) { if (o === null || o === undefined) return o; o = o[k]; } return o; };
  const put = (o, keys, v) => { for (let i = 0; i < keys.length - 1; i++) o = o[keys[i]] ??= {}; o[keys[keys.length - 1]] = v; };
  const find = t => { let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (T[slot(m)] <= t) a = m; else b = m; } return a; };
  // Where he was, averaged over some time either way, so that the view does not shake with him
  const calm = (t, wide) => { const s = [0, 0, 0]; let sum = 0; for (let k = -4; k <= 4; k++) { const u = clamp(t + k / 4 * wide, replay.start, replay.end), i = find(u), a = slot(i), b = slot(Math.min(i + 1, n - 1)), f = T[b] > T[a] ? clamp((u - T[a]) / (T[b] - T[a]), 0, 1) : 0, w = 5 - Math.abs(k); for (let j = 0; j < 3; j++) s[j] += w * mix(D[a * size + 7 + j], D[b * size + 7 + j], f); sum += w; } return s.map(v => v / sum); };
  // When he fell: from then on, to the end, he is in the water. NaN when he did not.
  const fell = () => { let i = n; while (i > 0 && (M[slot(i - 1)] === MODES.indexOf('swim') || M[slot(i - 1)] === MODES.indexOf('fallen'))) i--; return i < n ? T[slot(i)] : NaN; };
  // As near as he and the breaking part both have room in the picture, and never wider than most, the lens without this: on a phone he would be a dot. What breaks moves by leaps, so it is the mean of 1.2 s either way.
  const both = (eye, c, most, far, L, aspect, wing, p) => { // p: he himself, who may be ahead of c, his smoothed place
    if (!(aspect > 0)) aspect = 1.25; const f = [0, 1, 2].map(i => (c[i] - eye[i]) / far), l = Math.hypot(f[0], f[2]) || 1, r = [-f[2] / l, 0, f[0] / l], u = [-r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1]], least = Math.min(most, Math.max(0.35 * L + 1.4, (wing ? 3 : 2) / aspect) / far), low = aspect < 1.25 ? 0.45 : 0.05; /* so far below the middle he may be: the bar lies there, on a phone on its side over a third of the height */ let sum = 0, lens = 0, ax = 0, ay = 0;
    for (let i = 0; i < n; i++) { const s = slot(i), k = 1.2 - Math.abs(T[s] - now); if (k <= 0) continue; let need = least; sum += k; if (B[2 * s] === B[2 * s]) { const d = [c[0] + B[2 * s] - D[s * size + 7] - eye[0], c[1] - eye[1], c[2] + B[2 * s + 1] - D[s * size + 9] - eye[2]], z = d[0] * f[0] + d[1] * f[1] + d[2] * f[2]; if (z > 0.2 * far) { const x = (d[0] * r[0] + d[2] * r[2]) / z, y = (d[0] * u[0] + d[1] * u[1] + d[2] * u[2]) / z, wide = Math.abs(x) / aspect; need = clamp(Math.max(0.7 * wide, y > 0 ? y / (0.9 + low) : -0.7 * y) + 0.3 * L / far, least, most); ax += k * x * Math.min(0.5, 0.6 * need / (wide || 1)); ay += k * clamp(0.5 * y, -0.6 * need, low * need); } } lens += k * Math.log(need); }
    if (!sum) return { target: c, fov: 2 * Math.atan(most) * 180 / Math.PI }; const e = [0, 1, 2].map(i => p[i] - eye[i]), z = Math.max(0.2 * far, e[0] * f[0] + e[1] * f[1] + e[2] * f[2]), x = (e[0] * r[0] + e[2] * r[2]) / z, y = (e[0] * u[0] + e[1] * u[1] + e[2] * u[2]) / z, wide = Math.min(1, aspect), held = Math.min(most, Math.max(Math.hypot(x / wide, y) / 0.55, Math.hypot((x - ax / sum) / wide, y - ay / sum) / 0.9)); /* where he darts off the lens opens, so that he stays in the picture */ return { target: c.map((v, i) => v + (r[i] * ax + u[i] * ay) / sum * far), fov: 2 * Math.atan(Math.max(held, Math.exp(lens / sum))) * 180 / Math.PI };
  };
  // Where the boat lies is seen from where he will be: at the end, or, for a long ride, at the end of a part of it, no more than PART later; then it lies elsewhere. A moment he asked for is never cut in two.
  const berth = () => { const down = fell(), e = down === down ? Math.min(replay.end, down + 2) : replay.end, PART = winged() ? 6 : 12; /* with a wing he hides behind it as he turns: sooner another place */ if (now <= about + 4 && now >= about - PART && about + 4 < e) return about + 4; return e - PART * Math.floor(Math.max(0, e - now) / PART); };
  // What the film looks at
  const near = t => { const i = find(t); return slot(t - T[slot(i)] < T[slot(Math.min(i + 1, n - 1))] - t ? i : Math.min(i + 1, n - 1)); }, wingAt = t => { const s = near(t); if (!(W[s] & 1)) return null; const o = s * size; return { p: [D[o + 19], D[o + 20], D[o + 21]], q: [D[o + 22], D[o + 23], D[o + 24], D[o + 25]], m: [D[o + 7], D[o + 8], D[o + 9]] }; }, /* places in CORE */ winged = () => { if (any === null) { any = false; for (let i = 0; i < n && !any; i++) any = !!(W[slot(i)] & 1); } return any; }, told = { get winged() { return winged(); }, get start() { return replay.start; }, get end() { return replay.end; }, get fell() { return fell(); }, get lips() { for (let i = 0; i < n; i++) if (B[2 * slot(i)] === B[2 * slot(i)]) return true; return false; }, calm: (t, wide) => calm(clamp(t, replay.start, replay.end), wide), both, berth,
    lip: t => { const s = near(t); return B[2 * s] === B[2 * s] ? { c: B[2 * s], z: B[2 * s + 1] } : null; }, standing: t => M[near(t)] === 0, nose: t => { const o = near(t) * size + 3, x = D[o], y = D[o + 1], z = D[o + 2], w = D[o + 3]; return [1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y)]; }, wing: wingAt }, cine = createCinema(told);
  const replay = {
    // The moment that is looked for, on the clock of the sea; NaN for none
    set about(t) { about = t; view = null; cine.clear(); },
    get wave() { return told.lips; } /* did a wave break anywhere in it */, get start() { return n ? T[slot(0)] : 0; }, get end() { return n ? T[slot(n - 1)] : 0; }, get length() { return n; }, bytes: D.byteLength + T.byteLength + M.byteLength + W.byteLength + B.byteLength,
    // All of it as plain numbers, to be sent from one thread to another; load() only into one made with the same length and the same extra.
    save() { return { seconds, D: D.slice(), T: T.slice(), M: M.slice(), W: W.slice(), B: B.slice(), head, n, cord }; }, load(o) { if (o.D.length !== D.length) throw new Error('a recording of another shape'); replay.clear(); D.set(o.D); T.set(o.T); M.set(o.M); W.set(o.W); B.set(o.B); head = o.head; n = o.n; cord = o.cord; return replay; },
    clear() { n = head = 0; view = any = null; cine.clear(); about = NaN; cord = undefined; return replay; },
    // Keep 30 pictures a second plus the first frame of a new posture.
    // In a pop-up the standing feet can land between two regular samples.
    // A clock that runs backwards or jumps by over a second starts a new take.
    push(t, pose, lip = null) {
      if (!Number.isFinite(t) || !pose?.board) return false;
      const mode = modeOf(pose.mode);
      if (n) {
        const d = t - replay.end;
        if (d < 0 || d > 1) replay.clear();
        else if (!d || (d < 1 / RATE - 0.004 && mode === M[slot(n - 1)])) return false;
      }
      if (!learns) {
        const k = head * size + touch, r = pose.rider, p = mode === 0 && r?.touch;
        D[k] = +!!p;
        if (p) for (let j = 0; j < 3; j++) D[k + 1 + j] = p[j] - r.com[j];
      }
      const o = head * size; for (const f of F) { const v = get(pose, f.keys); for (let j = 0; j < f.n; j++) { const x = f.n === 1 ? v : v?.[j]; D[o + f.at + j] = Number.isFinite(x) ? x : f.q && j === 3 ? 1 : 0; } } B[2 * head] = lip ? lip.c : NaN; B[2 * head + 1] = lip ? lip.z : NaN; T[head] = t; M[head] = mode; W[head] = (pose.wing ? 1 : 0) + (pose.cord === null ? 2 : 0) + 4 * Math.max(0, HUGS.indexOf(pose.hug || null)); if (pose.cord) cord = { long: pose.cord.long }; head = (head + 1) % room; n = Math.min(n + 1, room); view = any = null; cine.clear(); return true;
    },
    // The pose at time t, the same object each time. Null when nothing was kept.
    frame(t) {
      if (!n) return null; now = t = clamp(Number.isFinite(t) ? t : replay.end, replay.start, replay.end); const i = find(t), a = slot(i), b = slot(Math.min(i + 1, n - 1)), A = a * size, B = b * size, gap = Math.hypot(D[A] - D[B], D[A + 1] - D[B + 1], D[A + 2] - D[B + 2]), whole = T[b] > T[a] ? clamp((t - T[a]) / (T[b] - T[a]), 0, 1) : 0, f = gap > 90 * (T[b] - T[a]) + 0.5 ? Math.floor(whole) : whole; // put somewhere else: no gliding there
      // Between two kept poses along a curve through their neighbours, not along a line: seen at a quarter of the speed he would change his way with a jerk 30 times a second of the ride.
      const E = slot(Math.max(0, i - 1)), G = slot(Math.min(n - 1, i + 2)), h = T[b] - T[a], soft = f === whole && h > 0 && T[b] - T[E] < 0.2 && T[G] - T[a] < 0.2 && M[E] === M[a] && M[a] === M[b] && M[b] === M[G] && W[E] === W[G] && W[a] === W[b] && W[a] === W[E] && ![[E, a], [b, G]].some(([p, q]) => Math.hypot(D[p * size] - D[q * size], D[p * size + 1] - D[q * size + 1], D[p * size + 2] - D[q * size + 2]) > 90 * Math.abs(T[q] - T[p]) + 0.5), f2 = f * f, f3 = f2 * f, h1 = 2 * f3 - 3 * f2 + 1, h2 = f3 - 2 * f2 + f, h3 = 3 * f2 - 2 * f3, h4 = f3 - f2, ka = soft ? h / (T[b] - T[E]) : 0, kb = soft ? h / (T[G] - T[a]) : 0;
      const at4 = (j, s = 1, s0 = 1, s3 = 1) => { const p = D[A + j], q = s * D[B + j]; return soft ? h1 * p + h2 * ka * (q - s0 * D[E * size + j]) + h3 * q + h4 * kb * (s3 * D[G * size + j] - p) : mix(p, q, f); }, side = (o, j) => { let d = 0; for (let l = 0; l < 4; l++) d += D[A + j + l] * D[o * size + j + l]; return d < 0 ? -1 : 1; };
      // Change posture at the recorded instant. The stroke phase remains
      // continuous, but do not fade a loaded pull into a different posture.
      const transition = M[a] !== M[b] && f < 1;
      const near = transition || f < 0.5 ? a : b; out.wing = wing; for (const { keys, n: m, at, q } of F) { if (m === 1) { put(out, keys, at4(at)); continue; } let v = get(out, keys); if (!v) put(out, keys, v = new Array(m).fill(0)); const s = q ? side(b, at) : 1, s0 = q ? side(E, at) : 1, s3 = q ? side(G, at) : 1; let l = 0; for (let j = 0; j < m; j++) { v[j] = transition && keys[1] === 'arms' && j > 0 ? D[A + at + j] : at4(at + j, s, s0, s3); l += v[j] * v[j]; } if (q) { l = Math.sqrt(l) || 1; for (let j = 0; j < 4; j++) v[j] /= l; } }
      if (!learns) {
        // Never interpolate through an absent target or across a posture change.
        const k = (f < 1 ? A : B) + touch;
        out.rider.touch = D[k] ? out.rider.com.map((x, j) => x + (D[A + touch] && D[B + touch]
          ? mix(D[A + touch + j + 1], D[B + touch + j + 1], f) : D[k + j + 1])) : null;
      }
      if (!(W[near] & 1)) out.wing = null; out.cord = W[near] & 2 ? null : cord; /* null: no leash, or none any more */ out.mode = does[M[near]]; out.hug = HUGS[W[near] >> 2]; /* the board in his hands under a wave */ return out;
    },
    // close: from the same boat through a longer lens, for what he does on the board. As he falls it opens to the lens of the boat: the white water takes him, and so near there is nothing else to see.
    // channel: a boat that stays where it is, past the place where the ride ended, with a long lens. drone: flies along, in front of the face and above it.
    camera(name, pose, wave = {}, aspect = 1.25, shot = null) {
      if (CINEMA.includes(name) && n) return cine.look(name, now, pose, wave, aspect, s => replay.camera('channel', pose, wave, aspect, s));
      const dir = wave.dir || 1, L = clamp(wave.L || 8, 3, 40), c = n ? calm(now, name === 'drone' ? 0.8 : 0.35) : [...pose.rider.com]; let eye;
      if (name !== 'drone') { const at = shot ? shot.b : n ? berth() : 0; const from = shot ? shot.a : at - 6; if (!view || view.dir !== dir || view.L !== L || view.from !== from || Math.abs(view.at - at) > 1e-3) { const e = n ? calm(at, 0) : c, off = [Math.max(1.6 * L, 12), Math.max(0.22 * L, 2.5), dir * Math.max(3 * L, 25)]; view = { dir, L, from, at, fell: n ? fell() : NaN, eye: winged() ? placeOf(told, [e[0], 0, e[2]], off, dir, !told.lips, from, at) : [e[0] + off[0], off[1], e[2] + off[2]] }; } eye = [...view.eye]; } else eye = [c[0] + Math.max(2 * L, 14), c[1] + Math.max(1.5 * L, 10), c[2] + dir * Math.max(0.9 * L, 7)];
      const least = wave.clear?.(eye[0], eye[2]); if (Number.isFinite(least)) eye[1] = Math.max(eye[1], least); const far = Math.hypot(eye[0] - c[0], eye[1] - c[1], eye[2] - c[2]);
      const fov = name !== 'drone' ? clamp(2 * Math.atan((0.55 * L + 1.5) / far) * 180 / Math.PI, 6, 60) : 44;
      const lens = aspect >= 1.25 || !(aspect > 0) ? fov : Math.max(fov, Math.min(78, 2 * Math.atan(Math.tan(fov * Math.PI / 360) * 1.25 / aspect) * 180 / Math.PI)); if (name !== 'close') return { eye, ...both(eye, c, Math.tan(lens * Math.PI / 360), far, L, aspect, !!pose.wing, pose.rider.com) };
      const near = ((aspect < 1 ? 3 : 2) + 0.05 * L) / far, open = clamp((now - view.fell) / 0.8, 0, 1) || 0, wide = Math.max(near, Math.tan(lens * Math.PI / 360)); return { eye, target: c, fov: 2 * Math.atan(near * (wide / near) ** (open * open * (3 - 2 * open))) * 180 / Math.PI };
    }
  };
  return replay;
}
