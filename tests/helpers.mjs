import { readFileSync } from 'fs'; import { gunzipSync } from 'zlib'; import { decodeAtlas } from '../src/atlas.js'; import { WaveField } from '../src/field.js';
const u = f => new URL('../data/' + f, import.meta.url), b = gunzipSync(readFileSync(u('sections.bin.gz')));
export const atlas = decodeAtlas(JSON.parse(readFileSync(u('sections.json'))), b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
export const field = (k, s) => new WaveField(atlas, k, s);
export const KEYS = ['teahupoo', 'pipeline', 'mavericks', 'nazare'];
