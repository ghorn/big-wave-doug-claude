// A whole ride in few bytes: what was chosen, where, the start, and every input of every step, from Game.record(), to the last bit. For the box in the film, and as a code to paste. No page in here: tests/play/film.test.mjs; tools/ride.mjs reads both and rides it again.
//   const bytes = await pack(record, about);  const { record, about } = await unpack(bytes);     about: anything else that JSON can hold: the release, the settings, his note, where he was at some steps
//   const code = toCode(bytes);  const bytes = fromCode(text);     text: the code with anything before and after it, line breaks in it too. Both ways back throw when something is missing
const zip = async (b, S) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new S('deflate-raw'))).arrayBuffer());
const crc = b => { let c = -1; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xedb88320 : 0); } return (c ^ -1) >>> 0; }, BAD = 'This ride code is not whole. Copy it again, from WAVE1: to the last colon.';
const bytesOf = s => { const t = atob(s), b = new Uint8Array(t.length); for (let i = 0; i < b.length; i++) b[i] = t.charCodeAt(i); return b; }, textOf = b => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
// The game gives the ride no finer numbers than 1/4096 (FINE in game.js), so they go as whole ones: what each has changed since the step before, the sign in the lowest bit. Field by field, then the high bytes together and the low ones. NONE: not a number
const FINE = 4096, NONE = 0x3fffffff; export const whole = log => Int32Array.from(new Float32Array(bytesOf(log).buffer), x => x !== x ? NONE : Math.round(x * FINE)), floats = I => textOf(new Uint8Array(Float32Array.from(I, x => x === NONE ? NaN : x / FINE).buffer));
const fold = (I, F) => { const N = I.length, n = N / F, o = new Uint8Array(4 * N); let k = 0; for (let j = 0; j < F; j++) { let p = 0; for (let i = 0; i < n; i++, k++) { const x = I[i * F + j], d = x - p | 0, u = d << 1 ^ d >> 31; p = x; o[k] = u; o[k + N] = u >> 8; o[k + 2 * N] = u >> 16; o[k + 3 * N] = u >> 24; } } return o; };
const unfold = (o, F) => { const N = o.length >> 2, n = N / F, I = new Int32Array(N); let k = 0; for (let j = 0; j < F; j++) { let p = 0; for (let i = 0; i < n; i++, k++) { const u = o[k] | o[k + N] << 8 | o[k + 2 * N] << 16 | o[k + 3 * N] << 24; I[i * F + j] = p = p + (u >>> 1 ^ -(u & 1)) | 0; } } return I; };

export async function pack(record, about = {}) {
  const { log, ...rest } = record, head = new TextEncoder().encode(JSON.stringify({ record: rest, about })), body = fold(whole(log), record.fields.length), all = new Uint8Array(4 + head.length + body.length); new DataView(all.buffer).setUint32(0, head.length); all.set(head, 4); all.set(body, 4 + head.length);
  const can = typeof CompressionStream === 'function', z = can ? await zip(all, CompressionStream) : all, out = new Uint8Array(z.length + 5); out[0] = can ? 1 : 0; out.set(z, 1); new DataView(out.buffer).setUint32(z.length + 1, crc(out.subarray(0, z.length + 1))); return out;
}
export async function unpack(b) {
  const n = b.length - 4; if (n < 6 || new DataView(b.buffer, b.byteOffset, b.length).getUint32(n) !== crc(b.subarray(0, n))) throw new Error(BAD); const body = b.subarray(1, n), all = b[0] ? await zip(body, DecompressionStream) : body.slice(), head = new DataView(all.buffer, all.byteOffset).getUint32(0), { record, about } = JSON.parse(new TextDecoder().decode(all.subarray(4, 4 + head)));
  return { record: { ...record, log: floats(unfold(all.subarray(4 + head), record.fields.length)) }, about };
}
// Give short clipboard messages a chance to become a paste attachment in chat
// composers with a 10,000-character threshold. Keep the invisible padding
// inside the message and outside the WAVE1 payload, so ordinary trim is safe.
// The receiving app decides how to display the paste.
const CHAT_MIN = 10001;
export const forChat = (code, { call = '', place = '', rider = '', craft = '', gear = '', says = '', reason = '', cause = '', note = '', device = '', release = '' } = {}) => {
  // The planned face is in the log. Only the judged result can say it was ridden.
  // Surf supplies a heading, craft supplies an empty first line.
  const details = [place, rider, craft, gear].filter(Boolean).join(', ');
  // The replay retains the solver's raw reason. Tell the same story as the
  // result card when a forward fall or a launch was a pearl.
  const ending = !reason || reason === 'going' ? 'In progress.' :
    call || (cause === 'pearl' ? 'Pearled.' : cause === 'nose' ? 'Fell forward.' : `It ended (${reason}).`);
  const summary = [`A ride from the wave game${details ? ': ' + details : ''}. ${ending}`, ...says.split('\n').slice(1).filter(l => l && !/^https?:/.test(l)), device && `On: ${device}${release ? `; ${release}` : ''}`, note && `Note: ${note}`, 'The whole ride, to be ridden again:'].filter(Boolean).join('\n');
  const blank = code.length >= CHAT_MIN ? 0 : Math.max(0, CHAT_MIN - code.length - 1 - Array.from(summary.normalize('NFC')).length);
  // Leave the cursor ready for a comment. Neither the blank line nor the
  // comment is part of the WAVE1 envelope that fromCode reads.
  return summary + ' '.repeat(blank) + '\n' + code + '\n\n';
};
export const toCode = b => `WAVE1:${textOf(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}:`;
export function fromCode(text) { const m = [...text.matchAll(/WAVE1:([A-Za-z0-9_\s-]+):/g)].pop(); /* the last: a note before it may speak of one too */ if (!m) throw new Error(BAD); try { return bytesOf(m[1].replace(/\s/g, '').replace(/-/g, '+').replace(/_/g, '/')); } catch { throw new Error(BAD); } }
