// The cameras of the replay that make a film of it: from the air, from the cliff, from a swimmer in the water, from inside the barrel, from the nose of the board, and a director who cuts between them on what happens.
// Each is a function of the time of the ride alone, never of the picture before: so it is as calm at a quarter of the speed, and when he slides back and forth.
//   const C = createCinema(R);  C.look(name, t, pose, wave, aspect) => { eye, target, fov };  C.clear() whenever the recording changed
//   R: { start, end, fell, calm(t, wide), lip(t), nose(t), standing(t), both(eye, c, most, far, L, aspect, wing, p), berth() }     wave: waveOf() of replay.js, with top(x, z, t) and free(x, y, z, t, room)
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, f) => a + (b - a) * f, DEG = 180 / Math.PI, STEP = 0.1, PASS = 5.5; // s between two places looked for; s one swimmer has him
export const CINEMA = ['director', 'heli', 'cliff', 'water', 'barrel', 'nose'], NEAR = ['water', 'barrel', 'nose'], CUT = [2.4, 5]; // no shot shorter or longer than that, but for the last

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
  const LOOK = {
    // Round him in the air, slowly, on the side of the shore, where the face is
    heli(t, pose, w, aspect, shot) { const L = w.size, c = R.calm(t, 0.9), q = 0.62 + 0.55 * Math.sin((t - R.end) * 0.13 + (shot ? shot.a : 0)), r = Math.max(2.7 * L + 14, 28), eye = [c[0] + r * Math.sin(q), c[1] + Math.max(0.75 * L + 5, 9), c[2] + w.dir * r * Math.cos(q)]; eye[1] = Math.max(eye[1], soft('heli' + (shot ? shot.a : ''), t, 0.8, u => { const p = R.calm(u, 0.9); return [w.top(p[0] + r * Math.sin(q), p[2] + w.dir * r * Math.cos(q), u)]; })[0] + 4); return { eye, ...R.both(eye, c, Math.tan(27 / DEG), Math.hypot(...eye.map((v, i) => v - c[i])), L, aspect, !!pose.wing, pose.rider.com) }; },
    // From the land, high and far, where the whole wave lies before one. It stays where it is
    cliff(t, pose, w, aspect, shot) { const L = w.size, e = R.calm(shot ? shot.b : R.berth(), 0), c = R.calm(t, 0.5), eye = [e[0] + Math.max(9 * L, 100), Math.max(2.6 * L, 24), e[2] + w.dir * Math.max(4 * L, 45)]; eye[1] = Math.max(eye[1], w.clear(eye[0], eye[2]) + 3); const far = Math.hypot(...eye.map((v, i) => v - c[i])); return { eye, ...R.both(eye, c, (0.95 * L + 3) / far, far, L, aspect, !!pose.wing, pose.rider.com) }; },
    // A swimmer with a wide lens lies in his way, eyes just over the water; he comes, goes by at arm's length and is gone
    water(t, pose, w, aspect, shot) { const L = w.size, k = Math.floor((R.end - t) / PASS), by = Math.max(R.start + 0.5, shot ? shot.b - 1 : R.end - k * PASS - 1), [x, z] = soft('spot' + by.toFixed(2), by, 0, () => berthOf(by, 4.6 + 0.2 * L, w.dir)), eye = [x, 0, z]; eye[1] = Math.max(soft('water' + by.toFixed(2), t, 0.5, u => [w.top(x, z, u)])[0] + 0.5, w.top(x, z, t) + 0.22); const c = R.calm(t, 0.16), d = Math.hypot(...eye.map((v, i) => v - c[i])), half = clamp((2 + 0.14 * L) / Math.hypot(d, 3), 0.16, 0.8); return at(eye, [c[0], c[1] + 0.12 * half * d, c[2]], half, aspect); },
    // In the hollow behind him, looking out past him: as deep in as there is air and a free line to him
    barrel(t, pose, w, aspect) {
      const o = soft('barrel', t, 0.6, u => { const c = R.calm(u, 0.12), l = R.lip(u), back = l ? w.dir * (c[2] - l.z) : 0, deep = clamp(back + 1.5, 2.6, 9), good = (s, x, y) => { const X = c[0] + x, Y = c[1] + y, Z = c[2] - w.dir * s; if (!w.free(X, Y, Z, u, 0.4)) return false; for (let i = 1; i < 6; i++) if (!w.free(mix(X, c[0], i / 6), mix(Y, c[1] + 0.3, i / 6), mix(Z, c[2], i / 6), u, 0.05)) return false; return true; }; for (let s = deep; s > 1.5; s -= 0.7) for (const [x, y] of [[0.5, 0.2], [1.4, 0], [0, 0.7], [2.4, 0], [1, 1.2], [-0.8, 1.2]]) if (good(s, x, y)) return [s, x, y]; return [2.6, 0.6, 1.9]; });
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
