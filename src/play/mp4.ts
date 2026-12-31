// A small MP4 file of one H.264 track, with or without sound beside it, and a box of our own in it that holds the ride log. No page in here: tests/play/film.test.mjs.
//   const m = new Mp4({ w, h, fps });  m.add(bytes, { at, key })     each coded picture in the order the coder gives them; at: which picture of the film it is, from 0
//   m.sound(packets)                    AAC-LC, 48 kHz, two channels, 1024 samples each, from heard.js; before finish(). packets.late: samples of quiet the coder put before the first of ours
//   m.after(first) => Mp4               the same film with the pictures of another one before it, both by the same coder settings: for a first page that is written last. The coded pictures are shared, not copied
//   m.finish(avcC, log) => Blob         avcC: the coder's own description; log: bytes for our box, or null
//   withLog(blob, log) => Blob          the same box behind an MP4 somebody else has written;   logIn(bytes) => the bytes of our box, or null
const OURS = [0x57, 0x41, 0x56, 0x45, 0x2d, 0x52, 0x49, 0x44, 0x45, 0x2d, 0x4c, 0x4f, 0x47, 0x2d, 0x30, 0x31]; // WAVE-RIDE-LOG-01: how our box is known among others of its kind
const u16 = (n: number) => [n >>> 8 & 255, n & 255], u32 = (n: number) => [n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255], zeros = (n: number): number[] => new Array(n).fill(0), ascii = (s: string) => [...s].map(c => c.charCodeAt(0));
const box = (type: string, ...parts: Bytes[]) => { let n = 8; for (const p of parts) n += p.length; const b = new Uint8Array(n); b.set(u32(n)); b.set(ascii(type), 4); let o = 8; for (const p of parts) { b.set(p, o); o += p.length; } return b; }, full = (type: string, version: number, flags: number, ...parts: Bytes[]) => box(type, [version, 0, 0, flags], ...parts), list = (L: number[]) => { const b = new Uint8Array(4 * L.length), v = new DataView(b.buffer); L.forEach((x, i) => v.setUint32(4 * i, x)); return b; };
const MATRIX = [1, 0, 0, 0, 1, 0, 0, 0, 0x4000].flatMap((x, i) => u32(i === 8 ? 0x40000000 : x * 0x10000)), TICK = 1000, KEEP = 2e6; // ticks for one picture; bytes held here before they go into a Blob, which the browser may put on the disk

export class Mp4 {
  constructor({ w, h, fps = 30 }: { w: number; h: number; fps?: number }) { this.w = w; this.h = h; this.fps = fps; this.sizes = []; this.at = []; this.keys = []; this.parts = []; this.held = []; this.weight = 0; this.bytes = 0; this.aac = null; }
  sound(packets?: Sound | null) { this.aac = packets?.length ? packets : null; this.late = Math.max(0, Math.round(packets?.late || 0)); }
  get length() { return this.sizes.length; }
  add(b: Uint8Array<ArrayBuffer>, { at, key }: { at: number; key: boolean }) { this.sizes.push(b.length); this.at.push(at); if (key) this.keys.push(this.sizes.length); this.held.push(b); this.weight += b.length; this.bytes += b.length; if (this.weight > KEEP) this.flush(); }
  after(F: Mp4) { const m = new Mp4(this), n = F.length; F.flush(); this.flush(); m.sizes = [...F.sizes, ...this.sizes]; m.at = [...F.at, ...this.at.map(a => a + n)]; m.keys = [...F.keys, ...this.keys.map(k => k + n)]; m.parts = [...F.parts, ...this.parts]; m.bytes = F.bytes + this.bytes; return m; }
  flush() { if (this.held.length) this.parts.push(new Blob(this.held)); this.held = []; this.weight = 0; }
  // The sound lies before the pictures: about 1 MB a minute. Its description is made here and not taken from the coder: Safari's was wrong for a time (WebKit bug 302253).
  ear(base: number, scale: number) {
    const A = this.aac!, n = A.length, size = A.map(p => p.length), most = Math.max(...size), rate = Math.round(size.reduce((a, b) => a + b, 0) * 8 * 48000 / (n * 1024)), long = Math.min(this.sizes.length * TICK, Math.round((n * 1024 - this.late) * scale / 48000)), tag = (t: number, ...b: number[][]) => { const c = b.flat(); return [t, c.length, ...c]; };
    const esds = full('esds', 0, 0, tag(3, u16(2), [0], tag(4, [0x40, 0x15, 0], u16(most), u32(rate), u32(rate), tag(5, [0x11, 0x90])), tag(6, [2]))), mp4a = box('mp4a', zeros(6), u16(1), zeros(8), u16(2), u16(16), zeros(4), u32(48000 * 65536), esds);
    const stbl = box('stbl', full('stsd', 0, 0, u32(1), mp4a), full('stts', 0, 0, list([1, n, 1024])), full('stsc', 0, 0, list([1, 1, n, 1])), full('stsz', 0, 0, list([0, n, ...size])), full('stco', 0, 0, list([1, base]))), minf = box('minf', full('smhd', 0, 0, zeros(4)), box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1))), stbl);
    const mdia = box('mdia', full('mdhd', 0, 0, zeros(8), u32(48000), u32(n * 1024), u16(0x55c4), u16(0)), full('hdlr', 0, 0, zeros(4), ascii('soun'), zeros(12), ascii('Ride\0')), minf); return box('trak', full('tkhd', 0, 3, zeros(8), u32(2), zeros(4), u32(long), zeros(8), zeros(4), u16(0x100), u16(0), MATRIX, zeros(8)), box('edts', full('elst', 0, 0, list([1, long, this.late, 0x10000]))), mdia); // the edit skips what a coder puts before the first sound: without it all would be heard late
  }
  moov(avcC: Uint8Array, base: number) { // base: where the first of it lies in the file: the sound if there is one, then the first picture
    const { w, h, fps, sizes, at } = this, N = sizes.length, scale = fps * TICK, long = N * TICK, shift = Math.max(0, ...at.map((a, i) => i - a)), moved = at.some((a, i) => a !== i), offs: number[] = [], first = base; let o = base + (this.aac ? this.aac.reduce((a, p) => a + p.length, 0) : 0); for (let i = 0; i < N; i++) { if (i % fps === 0) offs.push(o); o += sizes[i]; }
    const rest = N % fps, chunks = offs.length, stsc = rest && chunks > 1 ? [2, 1, fps, 1, chunks, rest, 1] : [1, 1, rest || fps, 1];
    const avc1 = box('avc1', zeros(6), u16(1), zeros(16), u16(w), u16(h), u32(0x480000), u32(0x480000), zeros(4), u16(1), zeros(32), u16(24), u16(0xffff), box('avcC', avcC));
    const stbl = box('stbl', full('stsd', 0, 0, u32(1), avc1), full('stts', 0, 0, list([1, N, TICK])), moved ? full('ctts', 0, 0, list([N, ...at.flatMap((a, i) => [1, (a - i + shift) * TICK])])) : [], full('stss', 0, 0, list([this.keys.length, ...this.keys])), full('stsc', 0, 0, list(stsc)), full('stsz', 0, 0, list([0, N, ...sizes])), full('stco', 0, 0, list([chunks, ...offs])));
    const minf = box('minf', full('vmhd', 0, 1, zeros(8)), box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1))), stbl), mdia = box('mdia', full('mdhd', 0, 0, zeros(8), u32(scale), u32(long), u16(0x55c4), u16(0)), full('hdlr', 0, 0, zeros(4), ascii('vide'), zeros(12), ascii('Ride\0')), minf);
    const edit = moved ? box('edts', full('elst', 0, 0, list([1, long, shift * TICK, 0x10000]))) : [], trak = box('trak', full('tkhd', 0, 3, zeros(8), u32(1), zeros(4), u32(long), zeros(8), zeros(8), MATRIX, u32(w * 65536), u32(h * 65536)), edit, mdia);
    return box('moov', full('mvhd', 0, 0, zeros(8), u32(scale), u32(long), u32(0x10000), u16(0x100), zeros(10), MATRIX, zeros(24), u32(this.aac ? 3 : 2)), trak, this.aac ? this.ear(first, scale) : []);
  }
  finish(avcC: Uint8Array, log: Uint8Array | null = null) {
    if (!this.length) throw new Error('no picture was coded'); this.flush(); const head = box('ftyp', ascii('isom'), u32(0x200), ascii('isomiso2avc1mp41')), n = this.moov(avcC, 0).length, base = head.length + n + 8;
    return new Blob([head, this.moov(avcC, base), u32Bytes(this.bytes + (this.aac || []).reduce((a, p) => a + p.length, 0) + 8), new Uint8Array(ascii('mdat')), ...(this.aac || []), ...this.parts, ...(log ? [ourBox(log)] : [])], { type: 'video/mp4' }); // the table before the pictures: it plays while it is still being sent
  }
}
const u32Bytes = (n: number) => new Uint8Array(u32(n)), ourBox = (log: Uint8Array) => box('uuid', OURS, log);
export const withLog = (blob: Blob, log: Uint8Array) => new Blob([blob, ourBox(log)], { type: blob.type });
export function logIn(b: Uint8Array) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength); let o = 0;
  while (o + 8 <= b.length) { let n = v.getUint32(o), head = 8; if (n === 1 && o + 16 <= b.length) { n = v.getUint32(o + 8) * 2 ** 32 + v.getUint32(o + 12); head = 16; } else if (n === 0) n = b.length - o; if (n < head || o + n > b.length) return null; if (v.getUint32(o + 4) === 0x75756964 && n >= head + 16 && OURS.every((x, i) => b[o + head + i] === x)) return b.subarray(o + head + 16, o + n); o += n; }
  return null;
}
type Bytes = Uint8Array | number[];
type Packet = import('./heard.js').Packet;
// The packets of heard.js; late: samples of quiet the coder put before the first of ours
export type Sound = Packet[] & { late?: number };
// sizes: bytes of each picture; at: which picture of the film it is; keys: numbers of the whole ones, from 1; parts: done, held: not yet in a Blob, weight: bytes of those; aac: the sound, or null
export interface Mp4 extends Record<'w' | 'h' | 'fps' | 'weight' | 'bytes', number>, Record<'sizes' | 'at' | 'keys', number[]> { late: number; parts: Blob[]; held: Uint8Array<ArrayBuffer>[]; aac: Packet[] | null }
