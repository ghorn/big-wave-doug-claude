// Draws every wave after its landing anew (tools/after.mjs) from the files in data/, without the tank: that part of a section is drawn, not solved, and the tank's runs are not kept in the repository.
//   node tools/redraw.mjs            all breaks
//   node tools/redraw.mjs rincon     one that has files of its own
//   node tools/redraw.mjs --check    writes nothing, says how far what it draws is from what is in data/
// All up to the landing, rows 0 to ROW_T, stays as it is, to the bit. What follows is drawn from those rounded rows, so with nothing changed it comes out within a rounding or two of what the bake made, not to the bit.
import { readFileSync, writeFileSync } from 'fs'; import { gunzipSync, gzipSync } from 'zlib'; import { createHash } from 'crypto'; import { fileURLToPath } from 'url'; import { Worker, isMainThread, workerData, parentPort } from 'worker_threads';
import { COLS, META, WIDTH, ROWS, ROW_T } from '../src/layout.js'; import { decodeFlow, encodeFlow, NBED } from '../src/flow.js'; import { finish, profileOf } from './after.mjs';
const root = new URL('..', import.meta.url), CH = 8, N = WIDTH * ROWS * CH, STEP = [1, 8, 8, 8, 4, 16, 16, 16]; // STEP: as in tools/bake.mjs
// One section: a gives row r, column c, channel k of the first half. Gives the whole of it.
export function redraw(info, first, profile = profileOf(info.key)) {
  const out = Float32Array.from(first), put = (r, c, k, v) => { if (r > ROW_T) out[(r * WIDTH + c) * CH + k] = v; }, get = (r, c, k) => out[(r * WIDTH + c) * CH + k];
  for (let i = (ROW_T + 1) * WIDTH * CH; i < N; i++) out[i] = 0;
  const { flow, ic, Tt } = finish({ get, put, td: info.td, bed: { xs: info.bed[0], xe: info.bed[1], reef: info.reef, deep: info.deep }, xV: 0, profile }); return { out, flow, ic, Tt };
}
export function readSections(info, name) {
  const q = gunzipSync(readFileSync(new URL(`data/sections${name}.bin.gz`, root))), u = new Uint16Array(q.buffer, q.byteOffset, q.length / 2), n = info.sections.length, ints = new Int32Array(N * n), data = new Float32Array(N * n);
  for (let s = 0; s < n; s++) for (let c = 0; c < CH; c++) for (let x = 0; x < WIDTH; x++) { let v = 0; for (let r = 0; r < ROWS; r++) { v = v + u[s * N + (c * WIDTH + x) * ROWS + r] & 65535; const i = s * N + (r * WIDTH + x) * CH + c; ints[i] = v; data[i] = info.lo[c] + v * (info.hi[c] - info.lo[c]) / 65535; } }
  return { ints, data, flow: decodeFlow(info, gunzipSync(readFileSync(new URL(`data/flow${name}.bin.gz`, root)))) };
}
if (!isMainThread && workerData?.redraw) { const { info, first } = workerData.redraw; parentPort.postMessage(redraw(info, first)); }
else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const want = process.argv.slice(2).filter(a => !a.startsWith('--'))[0], check = process.argv.includes('--check'), file = new URL('data/sections.json', root), all = JSON.parse(readFileSync(file)), jobs = [['', all], ...Object.entries(all.own).map(([k, v]) => ['-' + k, v])].filter(([k]) => !want || k === '-' + want); if (!jobs.length) throw new Error('no files of its own: ' + want);
  for (const [name, info] of jobs) { const old = readSections(info, name), list = await Promise.all(info.sections.map((s, i) => new Promise((ok, no) => new Worker(fileURLToPath(import.meta.url), { workerData: { redraw: { info: s, first: old.data.slice(i * N, i * N + N) } } }).on('message', ok).on('error', no))));
    const step = c => name ? STEP[c] : 1, ints = Int32Array.from(old.ints), off = Array(CH).fill(0), sum = Array(CH).fill(0); let far = 0, cut = 0;
    list.forEach((b, s) => { for (let r = ROW_T + 1; r < ROWS; r++) for (let x = 0; x < WIDTH; x++) for (let c = 0; c < CH; c++) { const i = (r * WIDTH + x) * CH + c, a = b.out[i]; if (!isFinite(a)) throw new Error('non-finite'); const span = info.hi[c] - info.lo[c], v = step(c) * Math.round((a - info.lo[c]) / span * Math.floor(65535 / step(c))), w = Math.min(65535, Math.max(0, v)); if (c < 2) far = Math.max(far, Math.abs(v - w) * span / 65535); else cut = Math.max(cut, Math.abs(v - w) * span / 65535); ints[s * N + i] = w; if (x < COLS) { const d = a - old.data[s * N + i]; off[c] = Math.max(off[c], Math.abs(d)); sum[c] += d * d; } } });
    console.log(name || 'the four', 'largest change after the landing: X Y u v', off.slice(0, 4).map(v => v.toFixed(4)).join(' '), 'label', off[4].toFixed(3), 'light', off.slice(5).map(v => v.toFixed(3)).join(' '), '| rms', sum.slice(0, 4).map(v => Math.sqrt(v / (list.length * (ROWS - 1 - ROW_T) * COLS)).toFixed(4)).join(' '), cut > 1e-3 ? '| speeds and light cut off at the ends of the range, by ' + cut.toFixed(3) : '');
    if (far > 0.01) throw new Error(name + ': out of the range that the file can hold, by ' + far); // the first half shares its scale, and would have to be rounded again
    if (check) continue;
    list.forEach((b, s) => { const f = old.flow[s]; b.flow.bu = Float32Array.from(b.flow.bu, (v, i) => i < (ROW_T + 1) * NBED ? f.bu[i] : v); info.sections[s] = { ...info.sections[s], tTube: b.Tt, contact: b.ic }; });
    const q = new Uint16Array(ints.length); for (let s = 0; s < list.length; s++) for (let c = 0; c < CH; c++) for (let x = 0; x < WIDTH; x++) { let p = 0; for (let r = 0; r < ROWS; r++) { const v = ints[s * N + (r * WIDTH + x) * CH + c]; q[s * N + (c * WIDTH + x) * ROWS + r] = v - p & 65535; p = v; } }
    const write = (f, b) => { const z = gzipSync(b, { level: 9 }); writeFileSync(new URL('data/' + f, root), z); return z; }, a = write(`sections${name}.bin.gz`, Buffer.from(q.buffer)), b = write(`flow${name}.bin.gz`, encodeFlow(list.map(b => b.flow))); info.id = createHash('sha256').update(a).update(b).digest('hex').slice(0, 12); console.log(' ', ((a.length + b.length) / 1e6).toFixed(2), 'MB');
  }
  if (!check) writeFileSync(file, JSON.stringify(all, null, 1));
}
