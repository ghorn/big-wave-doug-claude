// Cost of asking the wave where the water is, against the brute-force query it replaced: node tests/query-bench.mjs [repeats]
// Short blocks, taken in turn, so a busy machine slows every column alike. The minimum is the least disturbed block; the median includes whatever else was running.
import { loadavg, cpus } from 'os'; import { field, KEYS } from './helpers.mjs'; import { reference } from './reference-field.mjs'; import { queries } from './query-cases.mjs'; import { CONTACT } from '../src/field.js';
const REPEATS = +process.argv[2] || 60, N = 200, load = () => loadavg().map(v => v.toFixed(1)).join(' '), before = load(), cell = d => { d.sort((a, b) => a - b); return `${d[0].toFixed(2).padStart(6)} /${d[d.length >> 1].toFixed(2).padStart(6)}`; }; let sink = 0;
console.log(`µs per query, min / median of ${REPEATS} blocks of ${N}\n${''.padEnd(18)}${['brute force', 'contact()', 'contactMany()', 'rows of ten'].map(s => s.padStart(15)).join('  ')}   speed-up at the median`);
for (const k of KEYS) for (const mix of ['mixed', 'tube']) {
  const f = field(k), g = reference(k), all = queries(f, 40000, 77).filter(q => mix === 'mixed' ? q[4] !== 'edge' : q[4] === 'tube'), blocks = Array.from({ length: 20 }, (_, i) => all.slice(i * N, i * N + N)), d = [[], [], [], []], out = new Float64Array(N * CONTACT.stride);
  // A batch has one time, so its points are spread around one wave: at random z, and in rows across the wave as a hull or a ripple patch would ask.
  const many = row => blocks.map(B => { const t = B[0][3], p = new Float64Array(N * 3); B.forEach((q, i) => { const w = f.wave(Math.floor(t / f.s.period) - i % 3), z = B[row ? i - i % 10 : i][2]; p[i * 3] = f.crestX(w, z, t) + (q[1] / f.L + 0.2) * 3 * f.L; p[i * 3 + 1] = q[1]; p[i * 3 + 2] = z; }); return [p, t]; }), M = [many(false), many(true)];
  const run = [i => { for (const [x, y, z, t] of blocks[i]) sink += g.contact(x, y, z, t).surface.y; }, i => { for (const [x, y, z, t] of blocks[i]) sink += f.contact(x, y, z, t).surface.y; }, ...M.map(m => i => { sink += f.contactMany(m[i][0], m[i][1], out)[0]; })];
  for (let n = -20; n < REPEATS; n++) run.forEach((go, c) => { const a = performance.now(); go((n + 20) % 20); if (n >= 0) d[c].push((performance.now() - a) * 1000 / N); });
  const text = d.map(cell); console.log(`${k.padEnd(11)}${mix.padEnd(7)}${text.map(s => s.padStart(15)).join('  ')}   ${(d[0][REPEATS >> 1] / d[1][REPEATS >> 1]).toFixed(1)}x`);
}
console.log(`Node ${process.version}, ${cpus().length} cores, load average ${before} before and ${load()} after${loadavg()[0] > 1.5 ? ': CONTENDED, treat the times as upper bounds' : ''}${Number.isFinite(sink) ? '' : ' (bad result)'}`);
