// Makes a film of a ride after it: every picture is drawn again, off the clock, and coded on this device. Nothing is recorded while he rides and nothing leaves the device here.
//   const film = await makeFilm({ w, h, frames, draw, card, log, live, onStep });     draw(i) => the canvas that shows picture i, drawn in the same breath; card: a canvas for the first second; log: the bytes of ridecode.js, or null
//     => { blob, name, exact }, or null when live() turned false. exact: coded picture by picture; else recorded as it played, for browsers without VideoEncoder, and that takes as long as the ride
//   sizeFor(w, h) => [w, h] of the film for a screen of that shape;   paintCard(canvas, info, back)     the first picture: who, where, how it went, readable as a still
import { Mp4, withLog } from './mp4.js';
export const FPS = 30, CARD = 1.2, SHORT = 720, LONG = 1600; // pictures a second; s of the first card; pixels of the short side, and at most of the long one
const even = x => 2 * Math.round(x / 2), breath = () => new Promise(ok => { const late = setTimeout(ok, 60); requestAnimationFrame(() => { clearTimeout(late); setTimeout(ok); }); }); // a page in the background gets no frames
export const sizeFor = (w, h) => { const k = Math.min(SHORT / Math.min(w, h), LONG / Math.max(w, h)); return [even(w * k), even(h * k)]; };

// The best H.264 this device says it can write at that size, or null.
export async function coderFor(w, h, Encoder = globalThis.VideoEncoder) {
  if (typeof Encoder !== 'function' || typeof globalThis.VideoFrame !== 'function') return null; const blocks = Math.ceil(w / 16) * Math.ceil(h / 16), level = blocks <= 3600 ? '1f' : blocks <= 8192 ? '28' : '33';
  for (const kind of ['6400', '4d00', '42e0']) { const c = { codec: `avc1.${kind}${level}`, width: w, height: h, bitrate: Math.round(w * h * FPS * 0.17), framerate: FPS, latencyMode: 'quality', avc: { format: 'avc' } }; try { if ((await Encoder.isConfigSupported(c)).supported) return c; } catch { /* the next */ } }
  return null;
}
export const canRecord = () => typeof globalThis.MediaRecorder === 'function' && typeof globalThis.HTMLCanvasElement?.prototype.captureStream === 'function';

export async function makeFilm({ w, h, frames, draw, card = null, log = null, live = () => true, onStep = () => {}, plain = false }) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { alpha: false }), lead = card ? Math.round(CARD * FPS) : 0, all = lead + frames, coder = plain ? null : await coderFor(w, h); if (!live()) return null;
  const paint = i => { if (i < lead) g.drawImage(card, 0, 0, w, h); else draw(i - lead, g); };
  try { return coder ? await coded({ coder, c, w, h, all, paint, log, live, onStep }) : canRecord() ? await played({ c, all, paint, log, live, onStep }) : (() => { throw new Error('This browser cannot write a film'); })(); } finally { c.width = c.height = 0; }
}
async function coded({ coder, c, w, h, all, paint, log, live, onStep }) {
  const out = new Mp4({ w, h, fps: FPS }); let avcC = null, bad = null; const E = new VideoEncoder({ error: e => { bad = e; }, output: (chunk, meta) => { try { const d = meta?.decoderConfig?.description; if (d) avcC = d.buffer ? new Uint8Array(d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength)) : new Uint8Array(d.slice(0)); const b = new Uint8Array(chunk.byteLength); chunk.copyTo(b); out.add(b, { at: Math.round(chunk.timestamp * FPS / 1e6), key: chunk.type === 'key' }); } catch (e) { bad = e; } } });
  try {
    E.configure(coder); let since = performance.now();
    for (let i = 0; i < all; i++) {
      paint(i); const f = new VideoFrame(c, { timestamp: Math.round(i * 1e6 / FPS), duration: Math.round(1e6 / FPS) }); try { E.encode(f, { keyFrame: i % (2 * FPS) === 0 }); } finally { f.close(); } onStep(i + 1, all);
      if (performance.now() - since > 14 || E.encodeQueueSize > 3) do { await breath(); since = performance.now(); if (!live()) return null; if (bad) throw bad; } while (E.encodeQueueSize > 3); // no more than a few pictures wait at a time: each is some MB
    }
    await E.flush(); if (bad) throw bad; if (!live()) return null; if (!avcC) throw new Error('The film has no description'); return { blob: out.finish(avcC, log), name: 'ride.mp4', exact: true, secs: all / FPS };
  } finally { if (E.state !== 'closed') E.close(); }
}
async function played({ c, all, paint, log, live, onStep }) {
  const type = ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t)), parts = []; paint(0); const stream = c.captureStream(FPS), R = new MediaRecorder(stream, { ...(type && { mimeType: type }), videoBitsPerSecond: Math.round(c.width * c.height * FPS * 0.17) }), over = new Promise((ok, no) => { R.onstop = ok; R.onerror = e => no(e.error || new Error('The film was not recorded')); }); over.catch(() => {}); R.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
  try { R.start(1000); const t0 = performance.now(); let late = 0; for (let i = 0; i < all; i++) { paint(i); onStep(i + 1, all); if (!live()) return null; const due = t0 + late + (i + 1) * 1000 / FPS, left = due - performance.now(); if (left < -200) late -= left; await new Promise(ok => setTimeout(ok, Math.max(0, left))); } R.stop(); await over; } finally { if (R.state !== 'inactive') R.stop(); for (const t of stream.getTracks()) t.stop(); }
  if (!parts.length) throw new Error('The film is empty'); const mp4 = /mp4/.test(R.mimeType || type || ''), blob = new Blob(parts, { type: mp4 ? 'video/mp4' : 'video/webm' }); return { blob: mp4 && log ? withLog(blob, log) : blob, name: mp4 ? 'ride.mp4' : 'ride.webm', exact: false, secs: all / FPS };
}

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif', wrap = (g, text, wide) => { const L = []; for (const line of String(text).split('\n')) { let s = ''; for (const w of line.split(/\s+/)) { const n = s ? s + ' ' + w : w; if (s && g.measureText(n).width > wide) { L.push(s); s = w; } else s = n; } L.push(s); } return L; };
// info: { title, sub, note, lines: [what happened], facts: [[name, value]], foot }. back: a picture of the ride, or nothing. As large as it all fits.
export function paintCard(c, { title = '', sub = '', note = '', lines = [], facts = [], foot = '' }, back = null) {
  const g = c.getContext('2d'), W = c.width, H = c.height, m = Math.round(Math.min(W, H) * 0.06), wide = W - 2 * m, two = W > H; g.fillStyle = '#07202b'; g.fillRect(0, 0, W, H); if (back) { g.globalAlpha = 0.28; g.drawImage(back, 0, 0, W, H); g.globalAlpha = 1; } g.textBaseline = 'top';
  const set = (k, draw) => { let y = m; const put = (text, size, weight, colour, x = m, w = wide, gap = 1.25) => { g.font = `${weight} ${Math.round(size * k)}px ${FONT}`; for (const l of wrap(g, text, w)) { if (draw) { g.fillStyle = colour; g.fillText(l, x, y); } y += size * k * gap; } };
    put(title, 46, 750, '#f4ecdc'); if (sub) put(sub, 27, 550, '#ffd479'); y += 16 * k; if (note) { const top = y; y += 14 * k; put(note, 30, 650, '#ffffff', m + 18 * k, wide - 22 * k); y += 8 * k; if (draw) { g.fillStyle = '#ffd479'; g.fillRect(m, top, 5 * k, y - top); } y += 16 * k; }
    for (const l of lines) put(l, 28, 500, '#f4f7f6'); y += 14 * k; const top = y, cols = two ? 2 : 1, colW = (wide - (cols - 1) * m) / cols, name = Math.min(colW * 0.36, 190 * k), rows = Math.ceil(facts.length / cols); let low = y;
    facts.forEach(([a, b], i) => { if (i % rows === 0) y = top; const x = m + Math.floor(i / rows) * (colW + m), at = y; put(a, 22, 500, '#a9c3cc', x, name); const e = y; y = at; put(b, 22, 600, '#f4f7f6', x + name, colW - name); y = Math.max(e, y) + 3 * k; low = Math.max(low, y); }); y = low + 10 * k; put(foot, 18, 500, '#a9c3cc'); return y; };
  let k = Math.min(W, H) / 720 * 1.15; while (k > 0.3 && set(k, false) > H - m) k *= 0.94; set(k, true); return c;
}
export function stamp(g, w, h, text) { const s = Math.round(Math.min(w, h) * 0.032); g.font = `650 ${s}px ${FONT}`; g.textBaseline = 'alphabetic'; g.lineWidth = s * 0.22; g.lineJoin = 'round'; g.strokeStyle = 'rgb(3 17 25 / .65)'; g.fillStyle = '#fff'; g.strokeText(text, s, h - s); g.fillText(text, s, h - s); } // the second of the ride, low in the corner: "look at 7.4 s"
