// node tools/solve.mjs [--only key,key] [--jobs 3] [--ns 184] [--out build]    JS=1 forces the JavaScript inner loop
import { Worker, isMainThread, workerData, parentPort } from 'worker_threads';
import { fileURLToPath } from 'url'; import { writeFileSync, mkdirSync } from 'fs';
import { solveTank, pickKernel } from './bem.mjs'; import { SECTIONS, SOLVE } from './sections.mjs';
if (!isMainThread) {
  const { cfg, out } = workerData, t0 = performance.now(), kernel = pickKernel({ note() {} }), r = solveTank({ ...SOLVE, ...cfg }, undefined, kernel), n = r.ns, F = r.frames;
  const buf = new Float32Array(F.length * n * 5); F.forEach((f, i) => ['x', 'y', 'u', 'v', 'l'].forEach((c, j) => buf.set(f[c], (i * 5 + j) * n)));
  const moved = f => { let m = 0; for (let i = 1; i < n; i++) m += 0.5 * (Math.abs(f.y[i]) + Math.abs(f.y[i - 1])) * (f.x[i] - f.x[i - 1]); return m; }; // water above and below still level
  const E = f => f.ke + f.pe, a = F[0], b = F[F.length - 1];
  const meta = { key: cfg.key, cfg: { ...SOLVE, ...cfg }, reason: r.reason, ns: n, frames: F.length, tVertical: r.tVertical, tEnd: b.t, bed: r.bed, t: F.map(f => f.t), energy: F.map(E), energyDrift: E(b) / E(a) - 1, massDrift: b.m - a.m, mass0: moved(a), solver: kernel.label, wallSeconds: (performance.now() - t0) / 1000 };
  writeFileSync(`${out}/${cfg.key}.bin`, Buffer.from(buf.buffer)); writeFileSync(`${out}/${cfg.key}.json`, JSON.stringify(meta));
  parentPort.postMessage(meta);
} else {
  const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
  const only = arg('only'), out = arg('out', fileURLToPath(new URL('../build', import.meta.url))), ns = +arg('ns', SOLVE.ns); mkdirSync(out, { recursive: true });
  pickKernel(); // prints the note once if this will be the slow one
  const q = SECTIONS.filter(s => !only || only.split(',').includes(s.key)).map(s => ({ ...s, ns, nb: Math.round(SOLVE.nb * ns / SOLVE.ns) }));
  const next = () => { const cfg = q.shift(); if (!cfg) return; const w = new Worker(fileURLToPath(import.meta.url), { workerData: { cfg, out } });
    w.on('message', m => console.log(m.key.padEnd(12), m.reason.padEnd(11), 'frames', m.frames, 'vertical', m.tVertical?.toFixed(3), 'end', m.tEnd.toFixed(3), 'energy drift', (m.energyDrift * 100).toFixed(2) + '%', 'mass drift', (m.massDrift / m.mass0 * 100).toFixed(2) + '%', m.wallSeconds.toFixed(0) + 's', m.solver));
    w.on('error', e => console.error(cfg.key, e)); w.on('exit', next); };
  for (let i = 0; i < +arg('jobs', 3); i++) next();
}
