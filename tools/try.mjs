// node tools/try.mjs '{"slope":0.2,"reef":0.26,"H":0.44,"ns":120}' name outdir : one tank with any settings, surface shapes as JSON. JS=1 as in solve.mjs
import { solveTank } from './bem.mjs';
import { writeFileSync } from 'fs';
const c = JSON.parse(process.argv[2]), name = process.argv[3]; const t0 = performance.now();
const r = solveTank(c, m => console.log(name, m)); const f = r.frames, a = f[0], b = f[f.length - 1];
console.log(name, r.reason, 'frames', f.length, 'tv', r.tVertical?.toFixed(2), 'tEnd', b.t.toFixed(2), 'E drift', ((b.ke + b.pe) / (a.ke + a.pe) - 1).toFixed(4), 'mass drift', (b.m - a.m).toFixed(4), 'wall s', ((performance.now() - t0) / 1000).toFixed(1), 'cpu', process.cpuUsage().user / 1e6);
writeFileSync(process.argv[4] + '/' + name + '.json', JSON.stringify({ reason: r.reason, tv: r.tVertical, bed: r.bed, frames: f.map(q => ({ t: q.t, x: [...q.x], y: [...q.y] })) }));
