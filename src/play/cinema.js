// The cameras of the replay that make a film of it: from the air, from the cliff, from a swimmer in the water, from inside the barrel, from the nose of the board, and a director who cuts between them on what happens.
// Each is a function of the time of the ride alone, never of the picture before: so it is as calm at a quarter of the speed, and when he slides back and forth.
//   const C = createCinema(R);  C.look(name, t, pose, wave, aspect) => { eye, target, fov };  C.clear() whenever the recording changed
// With a wing each of them looks for a place from which it does not hide him, over the whole of its shot.
//   R: { start, end, fell, wing(t) => { p, q, m: he himself } or null, winged: whether there is a wing anywhere in it, calm(t, wide), lip(t), nose(t), standing(t), both(eye, c, most, far, L, aspect, wing, p), berth() }     wave: waveOf() of replay.js, with top(x, z, t) and free(x, y, z, t, room)
import { hides } from './views-foil.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, f) => a + (b - a) * f, DEG = 180 / Math.PI, STEP = 0.1, PASS = 5.5; // s between two places looked for; s one swimmer has him
export const CINEMA = ['director', 'heli', 'cliff', 'water', 'barrel', 'nose'], NEAR = ['water', 'barrel', 'nose'], CUT = [2.4, 5]; // no shot shorter or longer than that, but for the last

// How much of him the wing hides from eye(t) between a and b, 0 to 1
export function hidden(R, eye, a, b, step = 0.2) { let s = 0, n = 0; for (let t = Math.max(a, R.start); t <= Math.min(b, R.end) + 1e-6; t += step) { n++; const g = R.wing?.(t); if (!g) continue; const e = eye(t), m = g.m; for (const u of [0.5, 0, -0.6]) s += hides(g, e[0], e[1], e[2], m[0], m[1] + u, m[2], 0.4) / 3; } return n ? s / n : 0; }
// Where one stands who stays where he is: his place turned about the place he looks at, no farther than it helps. On a wave only where the face is seen: off + x, z are towards the shore and along the wave, the way it breaks.
export function placeOf(R, about, off, dir, open, a, b) {
  const r = Math.hypot(off[0], off[2]), q0 = Math.atan2(dir * off[2], off[0]), at = q => [about[0] + r * Math.cos(q), about[1] + off[1], about[2] + dir * r * Math.sin(q)]; let best = q0, least = Infinity;
  for (let k = 0; k < 24; k++) { const q = q0 + (k & 1 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 12; if (!open && (q < -0.6 || q > 1.57)) continue; const e = at(q), c = hidden(R, () => e, a, b) + 0.03 * Math.abs(q - q0); if (c < least - 1e-9) { least = c; best = q; } if (k === 0 && c < 0.03) break; }
  return at(best);
}

// What happens in the ride: from when he stands, his turns, when the lip is over or beside him, when he falls
export function events(R) {
  const turns = [], tubes = [], way = t => { const a = R.calm(t - 0.2, 0.1), b = R.calm(t + 0.2, 0.1); return Math.atan2(b[2] - a[2], b[0] - a[0]); }; let up = NaN, last = null, tube = null; const off = R.fell === R.fell ? R.fell : R.end;
  for (let t = R.start + 0.3; t < off - 0.2; t += 0.1) { if (!R.standing(t)) { last = null; continue; } if (up !== up) up = t; const q = way(t); if (last !== null) { const v = Math.abs(Math.atan2(Math.sin(q - last), Math.cos(q - last))) / 0.1, p = turns.at(-1); if (v > 0.8) { if (p && t - p.t < 1.2) { if (v > p.v) { p.t = t; p.v = v; } } else turns.push({ t, v }); } } last = q; const l = R.lip(t), z = l && Math.abs(R.calm(t, 0.1)[2] - l.z), x = l && Math.abs(R.calm(t, 0.1)[0] - l.c); if (l && z < 2.5 && x < 6) { if (tube && t - tube.b < 0.8) tube.b = t; else tubes.push(tube = { a: t, b: t }); } }
  return { up, turns, tubes: tubes.filter(p => p.b - p.a > 0.6), fell: R.fell };
}
// The film of it: [{ a, b, name }]. Always another camera than the last one; no cut in the middle of a turn.
export function plan(R, open = false) {
  const E = events(R), L = [], used = {}, far = ['heli', 'cliff', 'channel'], near = ['water', 'nose'], rare = K => K.filter(k => k !== L.at(-1)?.name).sort((a, b) => (used[a] || 0) - (used[b] || 0))[0]; let t = R.start;
  while (t < R.end - 0.05) {
    const left = R.end - t, tube = !open && E.tubes.find(p => p.b > t + 0.8 && p.a < t + 1.2), turn = E.turns.find(p => p.t > t + 0.7 && p.t < t + 3), soon = E.fell === E.fell && E.fell - t < 3.2; let name, b = t + 4.2;
    if (soon) { name = rare(L.at(-1)?.name === 'heli' ? ['channel'] : ['heli', 'channel']); b = E.fell - t < -1 ? t + 4.5 : Math.max(t + 4, E.fell + 2.6); }
    else if (tube && L.at(-1)?.name !== 'barrel') { name = 'barrel'; b = clamp(tube.b + 0.5, t + CUT[0], t + CUT[1]); }
    else if (!L.length || E.up === E.up && t < E.up + 0.5) { name = rare(['heli', 'cliff']); b = t + 4.6; }
    else if (turn) { name = rare(near); b = turn.t + 1.3; } else name = rare(L.at(-1) && near.includes(L.at(-1).name) ? far : [...near, ...far]);
    b = clamp(b, t + CUT[0], t + CUT[1] + 1); for (const p of E.turns) if (Math.abs(p.t - b) < 0.5) b = p.t + 0.7; if (!soon && E.fell === E.fell && E.fell > t + CUT[0] && E.fell - 1.6 < b && E.fell > b - 0.4) b = Math.max(t + CUT[0], E.fell - 1.6); if (left < b - t + 2) b = R.end;
    L.push({ a: t, b, name }); used[name] = (used[name] || 0) + 1; t = b;
  }
  return L;
}

export function createCinema(R) {
  let film = null, kept = new Map();
  // A place that has to be looked for: found every tenth of a second, and from these the mean over some time either way
  const soft = (key, t, wide, find) => { let M = kept.get(key); if (!M) kept.set(key, M = new Map()); const a = Math.ceil((t - wide) / STEP), b = Math.floor((t + wide) / STEP); let sum = 0, s = null; for (let k = a; k <= b; k++) { let v = M.get(k); if (!v) M.set(k, v = find(clamp(k * STEP, R.start, R.end))); const w = 0.5 + 0.5 * Math.cos(Math.PI * (k * STEP - t) / (wide + 1e-6)); s ||= v.map(() => 0); for (let i = 0; i < v.length; i++) s[i] += w * v[i]; sum += w; } return sum > 1e-6 ? s.map(v => v / sum) : find(t); };
  const at = (eye, target, half, aspect) => { const h = half * (aspect < 1 ? Math.min(1.7, 0.62 / aspect) : 1), d = Math.hypot(...eye.map((v, i) => v - target[i])); return { eye, target: [target[0], target[1] - 0.3 * h * d, target[2]], fov: 2 * DEG * Math.atan(h) }; }; // half: of the height, across; upright as much more as the lens can give. He stands over the middle: the bar lies below
  // Beside his way, on the side of the shore, never nearer to it than room: also where he turns towards it
  const berthOf = (by, room, dir) => { const e = R.calm(by, 0.2), a = R.calm(by - 0.5, 0.2), b = R.calm(by + 0.5, 0.2), l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, vx = (b[0] - a[0]) / l, vz = (b[2] - a[2]) / l || dir, s = Math.sign(vz) || dir, way = []; for (let u = by - 2.5; u <= by + 2.5; u += 0.1) way.push(R.calm(u, 0.1)); for (let d = room; ; d += 0.5) { const x = e[0] + s * vz * d, z = e[2] - s * vx * d; if (d > 4 * room || way.every(p => Math.hypot(p[0] - x, p[2] - z) >= room * 0.94)) return [x, z]; } };
  // What a place depends on belongs into its key, all of it: the film is the same whatever was looked at before
  const sort = w => `${w.dir} ${w.size.toFixed(3)}`, from = (by, shot) => `${by.toFixed(3)} ${shot ? shot.a.toFixed(3) : ''}`;
  const hold = (key, find) => { let v = kept.get(key); if (!v) kept.set(key, v = find()); return v; };
  // The swimmer where a wing goes by: on either side of the way and some way before or after, wherever he sees most of him
  const spotOf = (by, room, w, a) => { let best = null, least = Infinity; for (const d of [0, -1, 1, -2, 2]) for (const s of [1, -1]) { const u = clamp(by + d, R.start, R.end), [x0, z0] = berthOf(u, room, w.dir), c = R.calm(u, 0.2), p = s > 0 ? [x0, z0] : [2 * c[0] - x0, 2 * c[2] - z0]; let near = Infinity; for (let t = a; t < by + 1; t += 0.1) { const m = R.calm(t, 0.1); near = Math.min(near, Math.hypot(m[0] - p[0], m[2] - p[1])); } const e = [p[0], w.top(...p, by) + 0.5, p[1]], behind = (() => { let n = 0, k = 0; for (let t = a; t <= by + 1; t += 0.4) { const m = R.calm(t, 0), top = w.top(e[0], e[2], t) + 0.5; k++; for (let i = 1; i < 6; i++) if (w.top(mix(e[0], m[0], i / 6), mix(e[2], m[2], i / 6), t) > mix(top, m[1], i / 6)) { n++; break; } } return n / k; })(), cost = hidden(R, () => e, a, by + 1) + behind + 0.03 * Math.abs(d) + (s < 0 ? R.lips ? 0.35 : 0.02 : 0) + (near < 0.9 * room ? 1 : 0); if (cost < least) { least = cost; best = p; } } return best; };
  // The way of the helicopter round him, for the whole ride: the cheapest one that turns no faster than 15 degrees a second. q: from the way he goes along the wave towards the shore
  const own = (t, shot) => 0.62 + 0.55 * Math.sin((t - R.end) * 0.13 + (shot ? shot.a : 0)), round = (r, up, dir) => {
    const key = `round ${r.toFixed(3)} ${up.toFixed(3)} ${dir}`; let M = kept.get(key); if (M) return M; const N = R.lips ? 9 : 49, D0 = Math.PI / 12, q = i => R.lips ? -0.35 + i * D0 : (i - 24) * D0 + 0.62, n = Math.max(2, Math.ceil(R.end - R.start) + 1), prev = []; let cost = new Array(N).fill(0);
    for (let k = 0; k < n; k++) { const t = R.start + k, next = [], F = [], seen = []; for (let i = 0; i < N; i++) { let b = i, c = cost[i]; if (k) for (const j of [i - 1, i + 1]) if (cost[j] + 0.12 < c) { c = cost[j] + 0.12; b = j; } F.push(b); next.push(c + (seen[i % 24] ??= hidden(R, u => { const p = R.wing(u).m; return [p[0] + r * Math.sin(q(i)), p[1] + up, p[2] + dir * r * Math.cos(q(i))]; }, t - 0.25, t + 0.25, 0.5)) + 0.015 * Math.abs(q(i) - 0.62)); } cost = next; prev.push(F); }
    M = []; let i = cost.indexOf(Math.min(...cost)); for (let k = n - 1; k >= 0; k--) { M[k] = q(i); i = prev[k][i]; } kept.set(key, M); return M; };
  const roundAt = (M, t) => { let s = 0, sum = 0; const x = t - R.start; for (let k = Math.floor(x) - 2; k <= x + 3; k++) { const w = Math.max(0, 1 + Math.cos(Math.PI * Math.min(1, Math.abs(k - x) / 2))); s += w * M[clamp(k, 0, M.length - 1)]; sum += w; } return s / sum; };
  const LOOK = {
    // Round him in the air, slowly, on the side of the shore, where the face is
    heli(t, pose, w, aspect, shot) { const L = w.size, c = R.calm(t, 0.9), r = Math.max(2.7 * L + 14, 28), up = Math.max(0.75 * L + 5, 9), way = R.winged ? round(r, up, w.dir) : null, turn = u => way ? roundAt(way, u) : own(u, shot), q = turn(t), eye = [c[0] + r * Math.sin(q), c[1] + up, c[2] + w.dir * r * Math.cos(q)]; eye[1] = Math.max(eye[1], soft(`heli ${sort(w)} ${from(0, shot)}`, t, 0.8, u => { const p = R.calm(u, 0.9), q = turn(u); return [w.top(p[0] + r * Math.sin(q), p[2] + w.dir * r * Math.cos(q), u)]; })[0] + 4); return { eye, ...R.both(eye, c, Math.tan(27 / DEG), Math.hypot(...eye.map((v, i) => v - c[i])), L, aspect, !!pose.wing, pose.rider.com) }; },
    // From the land, high and far, where the whole wave lies before one. It stays where it is
    cliff(t, pose, w, aspect, shot) { const L = w.size, by = shot ? shot.b : R.berth(), c = R.calm(t, 0.5), eye = [...hold(`cliff ${sort(w)} ${from(by, shot)}`, () => { const e = R.calm(by, 0), off = [Math.max(9 * L, 100), Math.max(2.6 * L, 24), w.dir * Math.max(4 * L, 45)]; return placeOf(R, [e[0], 0, e[2]], off, w.dir, !R.lips, shot ? shot.a : by - 6, by); })]; eye[1] = Math.max(eye[1], w.clear(eye[0], eye[2]) + 3); const far = Math.hypot(...eye.map((v, i) => v - c[i])); return { eye, ...R.both(eye, c, (0.95 * L + 3) / far, far, L, aspect, !!pose.wing, pose.rider.com) }; },
    // A swimmer with a wide lens lies in his way, eyes just over the water; he comes, goes by at arm's length and is gone
    water(t, pose, w, aspect, shot) { const L = w.size, k = Math.floor((R.end - t) / PASS), by = Math.max(R.start + 0.5, shot ? shot.b - 1 : R.end - k * PASS - 1), [x, z] = hold(`spot ${sort(w)} ${from(by, shot)}`, () => R.winged ? spotOf(by, 4.6 + 0.2 * L, w, shot ? shot.a : by + 1 - PASS) : berthOf(by, 4.6 + 0.2 * L, w.dir)), eye = [x, 0, z]; eye[1] = Math.max(soft(`water ${sort(w)} ${from(by, shot)}`, t, 0.5, u => [w.top(x, z, u)])[0] + 0.5, w.top(x, z, t) + 0.22); const c = R.calm(t, 0.16), d = Math.hypot(...eye.map((v, i) => v - c[i])), half = clamp((2 + 0.14 * L) / Math.hypot(d, 3), 0.16, 0.8); return at(eye, [c[0], c[1] + 0.12 * half * d, c[2]], half, aspect); },
    // In the hollow behind him, looking out past him: as deep in as there is air and a free line to him
    barrel(t, pose, w, aspect) {
      const o = soft(`barrel ${sort(w)}`, t, 0.6, u => { const c = R.calm(u, 0.12), l = R.lip(u), back = l ? w.dir * (c[2] - l.z) : 0, deep = clamp(back + 1.5, 2.6, 9), good = (s, x, y) => { const X = c[0] + x, Y = c[1] + y, Z = c[2] - w.dir * s; if (!w.free(X, Y, Z, u, 0.4)) return false; for (let i = 1; i < 6; i++) if (!w.free(mix(X, c[0], i / 6), mix(Y, c[1] + 0.3, i / 6), mix(Z, c[2], i / 6), u, 0.05)) return false; return true; }; for (let s = deep; s > 1.5; s -= 0.7) for (const [x, y] of [[0.5, 0.2], [1.4, 0], [0, 0.7], [2.4, 0], [1, 1.2], [-0.8, 1.2]]) if (good(s, x, y)) return [s, x, y]; return [2.6, 0.6, 1.9]; });
      const c = R.calm(t, 0.12), eye = [c[0] + o[1], c[1] + o[2], c[2] - w.dir * o[0]]; for (let i = 0; i < 10 && !w.free(...eye, t, 0.25); i++) { eye[1] += 0.12; eye[2] += w.dir * 0.12; } if (!w.free(...eye, t, 0.2)) eye[1] = w.top(eye[0], eye[2], t) + 0.6; const d = Math.hypot(...eye.map((v, i) => v - c[i])), half = clamp(2.3 / d, 0.42, 0.8); return at(eye, [c[0] + 0.12 * d, c[1] + 0.1 * d, c[2]], half, aspect); },
    // On a rod before the nose of the board, looking back at him and at what comes behind him; the horizon stays level
    nose(t, pose, w, aspect) { const p = pose.board.p, f = soft('nose', t, 0.4, u => R.nose(R.fell === R.fell ? Math.min(u, R.fell - 0.15) : u)), l = Math.hypot(f[0], f[2]) || 1, m = R.calm(t, 0.1), g = pose.wing, ox = g ? m[0] - g.p[0] : 0, oz = g ? m[2] - g.p[2] : 0, o = Math.hypot(ox, oz) || 1; let vx = f[0] / l, vz = f[2] / l; if (g) { /* with a wing before him: ahead and to the side the wing is not on */ vx = 0.75 * vx + 1.05 * ox / o; vz = 0.75 * vz + 1.05 * oz / o; const k = 1.45 / Math.max(0.12, Math.hypot(vx, vz)); vx *= k; vz *= k; } const eye = [p[0] + vx * 1.75, p[1] + (g ? 1 : 0.62) + 1.75 * clamp(f[1], -0.5, 0.9), p[2] + vz * 1.75]; for (let i = 0; i < 12 && !w.free(...eye, t, 0.16); i++) eye[1] += 0.1; const d = Math.hypot(...eye.map((v, i) => v - m[i])); return at(eye, [m[0], m[1] + 0.12, m[2]], clamp(1.55 / d, 0.6, 0.9), aspect); }
  };
  const C = {
    clear() { film = null; if (kept.size) kept = new Map(); }, get film() { return film; },
    look(name, t, pose, wave, aspect, boat) { const w = { ...wave, size: clamp(wave.L || 8, 3, 40), dir: wave.dir || 1 }; w.top ||= () => 0; w.free ||= () => true; w.clear ||= () => 0; const lost = k => NEAR.includes(k) && t > R.fell + 0.4, last = { a: 0, b: R.end }; /* he is off: whoever was close to him has nothing but water before the lens, so it cuts to the boat */ if (name !== 'director') return lost(name) ? boat(last) : LOOK[name](t, pose, w, aspect);
      film ||= plan(R, !R.lips); const s = film.find(p => t < p.b) || film.at(-1); return LOOK[s.name] && !lost(s.name) ? LOOK[s.name](t, pose, w, aspect, s) : boat(s); }
  };
  return C;
}
