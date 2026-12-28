// How still is the breaking part? node tools/outline.mjs [BREAK] [KIND] [--src DIR]   (DIR: another copy of the repo, to compare with)
// Every 0.25 s it takes the outline of the interesting part in the frame that travels with the breaking edge, as curves over the distance along the wave:
//   tip: height of the lip's edge   reach: how far it is thrown   tube: width and height of the opening   white: height of the broken water.
// Then it asks what a person tracing the outline would ask: with the tracing slid along the wave to where it fits best, how much of it is wrong after 0.5, 1, 2 and 5 s?
// Change = rms difference over the drawn stretch, as a share of the size of each curve (its largest height or width), averaged over the curves. hold: seconds until a tracing is 10% wrong, the mean over all tracings; longest: the most that any tracing on any of the waves lasted.
// Only the middle of the ride counts, from when the edge is 15% along the reef until 85%, so the start and the end of a wave cannot help.
// Edge: speed of the main edge along the wave (where the lip starts to fall, counted from the peak), as shares of the time. made: a rider with the limits in RIDER got to the end.
import { pathToFileURL } from 'url'; import { resolve } from 'path';
export const DT = 0.25, LAGS = [0.5, 1, 2, 5];
export async function load(dir) { const u = f => pathToFileURL(resolve(dir, f)).href, h = await import(u('tests/helpers.mjs')), L = await import(u('src/layout.js')), K = await import(u('src/kinds.js')); let line = null; try { line = await import(u('src/edge.js')); } catch { /* an older copy */ } return { ...h, LM: L.LM, KINDS: K.KINDS, line }; }
// The curves at time t. z0: place of the edge; s runs from -back to ahead metres along the peel.
export function curves(A, f, w, t, z0, back, ahead, step) {
  const { LM } = A, n = Math.round((back + ahead) / step) + 1, o = { tip: new Float64Array(n), reach: new Float64Array(n), wide: new Float64Array(n), high: new Float64Array(n), white: new Float64Array(n) }, j = {};
  for (let i = 0; i < n; i++) {
    const z = z0 + w.dir * (i * step - back); f.crestX(w, z, t, j); const m = j.m === undefined ? w : j, L = w.L, at = c => [L * f.fetch(c, j.row, m, 0), L * j.amp * f.fetch(c, j.row, m, 1)], landed = j.te > w.td;
    let top = -1e9; for (let c = 30; c <= 100; c += 2) top = Math.max(top, at(c)[1]); const tip = at(LM.tip), cave = at(LM.cave); o.tip[i] = landed ? Math.min(0, tip[1]) : tip[1]; o.reach[i] = Math.max(0, tip[0]);
    let gap = 0; const x = 0.5 * (tip[0] + cave[0]), cut = (a, b) => { let p = at(a); for (let c = a + 1; c <= b; c++) { const q = at(c); if ((p[0] <= x) !== (q[0] <= x)) return p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0]); p = q; } return null; };
    if (j.te > 0 && j.te < w.td + 3) { const a = cut(LM.tip, LM.cave), b = cut(LM.cave, 199); if (a !== null && b !== null) gap = Math.max(0, a - b); } o.high[i] = gap; o.wide[i] = gap > 0.02 * L ? Math.max(0, tip[0] - cave[0]) : 0; o.white[i] = landed ? Math.max(0, top) : 0;
  }
  return o;
}
// Smallest change between two sets of curves over slides of up to `most` steps; sizes: what 100% is for each curve.
export function change(a, b, sizes, most) {
  let best = 1e9; const K = Object.keys(a), n = a[K[0]].length;
  for (let q = -most; q <= most; q++) { let sum = 0; for (const k of K) { let e = 0, m = 0; for (let i = Math.max(0, -q); i < Math.min(n, n - q); i++) { e += (a[k][i] - b[k][i + q]) ** 2; m++; } sum += Math.sqrt(e / m) / sizes[k]; } best = Math.min(best, sum / K.length); }
  return best;
}
// Distance from the peak to the nearest place, down the line, that has not reached clock tau: the main edge. A section that starts ahead counts once the edge has joined it.
export function mainEdge(f, w, t, tau, step = 0.5) { const o = {}, y = d => f.clock(w, w.zp + w.dir * d, t, o).tau - tau; let d = 0; if (y(0) < 0) return 0; while (d < w.reach && y(d + step) >= 0) d += step; return d; }
export function measure(A, f, w) {
  const step = 1, back = 2.6 * w.L, ahead = 1.8 * w.L, L = w.L, edges = [], stop = f.ride(w, w.reach) + 4 * w.tu; for (let t = 0; t < stop; t += DT / 5) edges.push(mainEdge(f, w, w.T + t, 0));
  const mid = d => edges[Math.min(edges.length - 1, Math.round(d / (DT / 5)))], end = w.after < 1 ? Math.min(w.fast, w.reach) : w.reach, on = [], speeds = [];
  for (let i = 5; i < edges.length; i++) if (edges[i - 5] > 0.1 * end && edges[i] < 0.9 * end) speeds.push((edges[i] - edges[i - 5]) / DT);
  for (let t = 0; t < stop; t += DT) if (mid(t) > 0.15 * end && mid(t) < 0.85 * end) on.push(curves(A, f, w, w.T + t, w.zp + w.dir * mid(t), back, ahead, step));
  if (on.length < 3) return null; const sizes = {}; for (const k of Object.keys(on[0])) sizes[k] = Math.max(0.05 * L, ...on.map(c => Math.max(...c[k]) - Math.min(0, ...c[k]))); const most = Math.round(0.8 * L), out = {};
  for (const lag of LAGS) { const g = Math.round(lag / DT); let s = 0, n = 0; for (let i = 0; i + g < on.length; i++) { s += change(on[i], on[i + g], sizes, most); n++; } out[lag] = n ? s / n : NaN; }
  let hold = 0, longest = 0; for (let i = 0; i < on.length; i++) { let g = 1; while (i + g < on.length && change(on[i], on[i + g], sizes, most) < 0.1) g++; hold += g * DT; longest = Math.max(longest, g * DT); } out.hold = hold / on.length; out.longest = longest; out.seconds = on.length * DT;
  speeds.sort((a, b) => a - b); const p = q => speeds[Math.min(speeds.length - 1, Math.floor(q * speeds.length))]; out.edge = speeds.length ? [0.1, 0.5, 0.9, 1].map(p) : null; out.made = A.line?.rideable ? A.line.rideable(f, w).made : null; return out;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const a = process.argv.slice(2), i = a.indexOf('--src'), dir = i < 0 ? resolve(new URL('..', import.meta.url).pathname) : a.splice(i, 2)[1], A = await load(dir), pc = v => v === undefined || Number.isNaN(v) ? '   - ' : (100 * v).toFixed(1).padStart(5);
  console.log('change of the outline, % of its size, after'.padEnd(36), LAGS.map(l => (l + ' s').padStart(5)).join(' '), '  hold s longest   edge m/s 10% 50% 90% top   made');
  for (const k of A.KEYS) if (!a[0] || a[0] === k) for (const q of A.KINDS[k].kinds) if (!a[1] || a[1] === q.key) {
    const f = A.field(k, { kind: q.key }), R = [2, 3, 4, 5, 6, 7, 8, 9].map(i => measure(A, f, f.wave(i))).filter(Boolean), mean = g => { const v = R.map(g).filter(x => x !== null && !Number.isNaN(x)); return v.length ? v.reduce((x, y) => x + y) / v.length : NaN; };
    if (R.length) console.log(`${k} ${q.key}`.padEnd(36).slice(0, 36).padEnd(43), LAGS.map(l => pc(mean(r => r[l]))).join(' '), mean(r => r.hold).toFixed(1).padStart(8), Math.max(...R.map(r => r.longest)).toFixed(2).padStart(7), '  ', [0, 1, 2, 3].map(n => mean(r => r.edge ? r.edge[n] : null).toFixed(0).padStart(4)).join(''), '  ', R[0].made === null ? '-' : `${R.filter(r => r.made).length} of ${R.length}`);
  }
}
