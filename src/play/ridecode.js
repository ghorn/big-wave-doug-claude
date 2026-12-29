// A whole ride in few bytes: what was chosen, where, the start, and every input of every step, from Game.record(), to the last bit. For the box in the film, and as a code to paste. No page in here: tests/play/film.test.mjs; tools/ride.mjs reads both and rides it again.
//   const bytes = await pack(record, about);  const { record, about } = await unpack(bytes);     about: anything else that JSON can hold: the release, the settings, his note, where he was at some steps
//   const code = toCode(bytes);  const bytes = fromCode(text);     text: the code with anything before and after it, line breaks in it too. Both ways back throw when something is missing
const zip = async (b, S) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new S('deflate-raw'))).arrayBuffer());
const crc = b => { let c = -1; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xedb88320 : 0); } return (c ^ -1) >>> 0; }, BAD = 'This ride code is not whole. Copy it again, from WAVE1: to the last colon.';
const bytesOf = s => { const t = atob(s), b = new Uint8Array(t.length); for (let i = 0; i < b.length; i++) b[i] = t.charCodeAt(i); return b; }, textOf = b => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
// A thumb moves smoothly: what is left of each number, taken as a whole number, after the two steps before it is nearly nothing. Field by field, then the high bytes together and the low ones, that packs to a fortieth.
const thin = (b, F) => { const I = new Int32Array(b.buffer, b.byteOffset, b.length >> 2), n = I.length / F, o = new Uint8Array(I.length * 4), N = I.length; let k = 0; for (let j = 0; j < F; j++) { let p = 0, q = 0; for (let i = 0; i < n; i++) { const x = I[i * F + j], d = x - 2 * p + q | 0; q = p; p = x; o[k] = d; o[k + N] = d >> 8; o[k + 2 * N] = d >> 16; o[k + 3 * N] = d >> 24; k++; } } return o; };
const thick = (o, F) => { const N = o.length >> 2, n = N / F, I = new Int32Array(N); let k = 0; for (let j = 0; j < F; j++) { let p = 0, q = 0; for (let i = 0; i < n; i++, k++) { const d = o[k] | o[k + N] << 8 | o[k + 2 * N] << 16 | o[k + 3 * N] << 24, x = d + 2 * p - q | 0; q = p; p = x; I[i * F + j] = x; } } return new Uint8Array(I.buffer); };

export async function pack(record, about = {}) {
  const { log, ...rest } = record, head = new TextEncoder().encode(JSON.stringify({ record: rest, about })), body = thin(bytesOf(log), record.fields.length), all = new Uint8Array(4 + head.length + body.length); new DataView(all.buffer).setUint32(0, head.length); all.set(head, 4); all.set(body, 4 + head.length);
  const can = typeof CompressionStream === 'function', z = can ? await zip(all, CompressionStream) : all, out = new Uint8Array(z.length + 5); out[0] = can ? 1 : 0; out.set(z, 1); new DataView(out.buffer).setUint32(z.length + 1, crc(out.subarray(0, z.length + 1))); return out;
}
export async function unpack(b) {
  const n = b.length - 4; if (n < 6 || new DataView(b.buffer, b.byteOffset, b.length).getUint32(n) !== crc(b.subarray(0, n))) throw new Error(BAD); const body = b.subarray(1, n), all = b[0] ? await zip(body, DecompressionStream) : body.slice(), head = new DataView(all.buffer, all.byteOffset).getUint32(0), { record, about } = JSON.parse(new TextDecoder().decode(all.subarray(4, 4 + head)));
  return { record: { ...record, log: textOf(thick(all.subarray(4 + head), record.fields.length)) }, about };
}
export const toCode = b => `WAVE1:${textOf(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}:`;
export function fromCode(text) { const m = /WAVE1:([A-Za-z0-9_\s-]+):/.exec(text); if (!m) throw new Error(BAD); try { return bytesOf(m[1].replace(/\s/g, '').replace(/-/g, '+').replace(/_/g, '/')); } catch { throw new Error(BAD); } }
