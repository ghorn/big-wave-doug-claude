// Gzip opened in plain JavaScript, for iOS before 16.4, which has no DecompressionStream. Fetched only there (gunzip() in src/atlas.js). RFC 1951 and 1952.
const LEN = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], FAR = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
const ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15], extraLen = (s: number) => s < 8 || s === 28 ? 0 : (s >> 2) - 1, extraFar = (s: number) => s < 4 ? 0 : (s >> 1) - 1;
// Every 15-bit window of the stream, lowest bit first, to its symbol * 16 + the length of its code
function table(sizes: number[]) {
  const t = new Uint16Array(32768); let code = 0;
  for (let n = 1; n < 16; n++, code <<= 1) for (let s = 0; s < sizes.length; s++) if (sizes[s] === n) { let r = 0; for (let i = 0; i < n; i++) r |= (code >> i & 1) << (n - 1 - i); for (; r < 32768; r += 1 << n) t[r] = s << 4 | n; code++; }
  return t;
}
export function inflateGzip(buffer: ArrayBuffer) {
  const b = new Uint8Array(buffer), end = b.length - 8, out = new Uint8Array(new DataView(b.buffer, b.byteOffset).getUint32(end + 4, true)), broken = () => { throw new Error('damaged download'); }; let p = 10, at = 0, hold = 0, have = 0, last = 0, fixed: Uint16Array[] | undefined;
  if (b[3] & 4) p += 2 + b[p] + 256 * b[p + 1]; for (const f of [8, 16]) if (b[3] & f) while (b[p++]); if (b[3] & 2) p += 2; // extra field, name, comment, checksum of the header
  const need = (n: number) => { while (have < n) { if (p > end + 3) broken(); hold |= b[p++] << have; have += 8; } }, bits = (n: number) => { need(n); const v = hold & (1 << n) - 1; hold >>>= n; have -= n; return v; };
  const symbol = (t: Uint16Array) => { need(15); const v = t[hold & 32767], n = v & 15; if (!n) broken(); hold >>>= n; have -= n; return v >> 4; };
  while (!last) {
    last = bits(1); const kind = bits(2); if (kind === 3) broken();
    if (!kind) { p -= have >> 3; hold = have = 0; const n = b[p] + 256 * b[p + 1]; p += 4; if (p + n > end || at + n > out.length) broken(); out.set(b.subarray(p, p + n), at); p += n; at += n; continue; }
    let codes: Uint16Array, ways: Uint16Array;
    if (kind === 1) [codes, ways] = fixed ||= [table(Array.from({ length: 288 }, (_, i) => i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8)), table(new Array(30).fill(5))];
    else { const nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4, c = new Array<number>(19).fill(0), z: number[] = []; for (let i = 0; i < nc; i++) c[ORDER[i]] = bits(3); const t = table(c);
      while (z.length < nl + nd) { const s = symbol(t); if (s < 16) z.push(s); else { const v = s === 16 ? z[z.length - 1] : 0; for (let n = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); n--;) z.push(v); } } codes = table(z.slice(0, nl)); ways = table(z.slice(nl, nl + nd)); }
    for (let s; (s = symbol(codes)) !== 256;) { if (s < 256) { out[at++] = s; continue; } s -= 257; const n = LEN[s] + bits(extraLen(s)), w = symbol(ways), from = at - FAR[w] - bits(extraFar(w)); if (!(from >= 0) || at + n > out.length) broken(); for (let i = 0; i < n; i++) out[at + i] = out[from + i]; at += n; }
  }
  if (at !== out.length) broken(); return out.buffer;
}
