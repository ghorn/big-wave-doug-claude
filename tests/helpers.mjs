import { readFileSync } from 'fs'; import { gunzipSync } from 'zlib'; import { decodeAtlas } from '../src/atlas.js'; import { WaveField } from '../src/field.js'; import { KINDS } from '../src/kinds.js'; import { decodeFloor, addFloor, OWN } from '../src/floor.js';
const u = f => new URL('../data/' + f, import.meta.url); export const raw = f => { const b = gunzipSync(readFileSync(u(f))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
// As the app has it: shared is the atlas everybody loads, with the breaks that have files of their own under own.
const info = JSON.parse(readFileSync(u('sections.json'))); export const shared = decodeAtlas(info, raw('sections.bin.gz'), raw('flow.bin.gz')); shared.own = Object.fromEntries(Object.entries(info.own).map(([k, q]) => [k, decodeAtlas(q, raw(`sections-${k}.bin.gz`), raw(`flow-${k}.bin.gz`))]));
// All sections in one atlas, for the tests that go through them.
export const atlas = (() => { const all = [shared, ...Object.values(shared.own)], sections = all.flatMap(a => a.sections), data = new Float32Array(shared.stride * sections.length); let o = 0; for (const a of all) { data.set(a.data, o); o += a.data.length; } return { info: { ...info, own: undefined, sections }, data, stride: shared.stride, index: Object.fromEntries(sections.map((s, i) => [s.key, i])), sections, flow: all.flatMap(a => a.flow) }; })();
export const floors = decodeFloor(JSON.parse(readFileSync(u('floor.json'))), raw('floor.bin.gz')); for (const k of OWN) addFloor(floors, JSON.parse(readFileSync(u(`floor-${k}.json`))), raw(`floor-${k}.bin.gz`));
export const field = (k, s) => new WaveField(atlas, k, s);
// A swell of nothing but the break's main kind, for tests of that kind: with another seed any one wave can be a closeout, a cap or a wave that runs the other way.
export const plain = (k, s) => field(k, { ...s, kind: KINDS[k].kinds[0].key });
export const KEYS = ['teahupoo', 'pipeline', 'mavericks', 'nazare', 'steamer', 'jaws', 'waimea'];
// Where the tube is after it has shut: its columns [first, last] are then a seam inside the water, which nothing can touch and whose end is a fold. P: points of one slice, all columns. null while it is open.
export function seam(f, w, P, amp = 1) { // amp: height of this slice against the solved one, which stretches the opening too
  const a = 78, b = atlas.sections[f.ia].contact; let s = 0; for (let c = a, p = b; c <= b; p = c++) s += 0.5 * (P[p].x * P[c].y - P[c].x * P[p].y); return P[a].row > 99 && Math.abs(s) < 2e-3 * w.L ** 2 * amp ? [a + 1, b - 1] : null; }
