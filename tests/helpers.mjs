import { readFileSync } from 'fs'; import { gunzipSync } from 'zlib'; import { decodeAtlas } from '../src/atlas.js'; import { WaveField } from '../src/field.js';
const u = f => new URL('../data/' + f, import.meta.url), raw = f => { const b = gunzipSync(readFileSync(u(f))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
export const atlas = decodeAtlas(JSON.parse(readFileSync(u('sections.json'))), raw('sections.bin.gz'), raw('flow.bin.gz'));
export const field = (k, s) => new WaveField(atlas, k, s);
export const KEYS = ['teahupoo', 'pipeline', 'mavericks', 'nazare'];
// Where the tube is after it has shut: its columns [first, last] are then a seam inside the water, which nothing can touch and whose end is a fold. P: points of one slice, all columns. null while it is open.
export function seam(f, w, P) { const a = 78, b = atlas.sections[f.ia].contact; let s = 0; for (let c = a, p = b; c <= b; p = c++) s += 0.5 * (P[p].x * P[c].y - P[c].x * P[p].y); return P[a].row > 99 && Math.abs(s) < 2e-3 * w.L ** 2 ? [a + 1, b - 1] : null; }
