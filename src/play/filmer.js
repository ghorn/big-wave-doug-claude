// Makes a film of a ride after it: every picture is drawn again, off the clock, and coded on this device. Nothing is recorded while he rides and nothing leaves the device here.
//   const film = await makeFilm({ w, h, frames, draw, card, log, live, onStep });     draw(i) => the canvas that shows picture i, drawn in the same breath; card: a canvas for the first second; log: the bytes of ridecode.js, or null
//     => { blob, name, exact }, or null when live() turned false. exact: coded picture by picture; else recorded as it played, for browsers without VideoEncoder, and that takes as long as the ride
//     hold: s of the card, cardFor(note); onStep(n, of, lead): lead, how many pictures the card has
//     sound(lead, secs): gives the packets of heard.js, or null; plain: record it, code nothing; careful: the last one took the whole page with it, so begin small. { sound, size } say what it became. What fails throws { plain }, a sentence for the player; draw may throw { last: true } when no other way can help
//     bare: without the first page and the log, so that it can begin before the note is written: then it gives { exact, size, secs, sound, dress }, and  dress({ card, hold, log, live }) => { blob, name, secs }  puts them before it, as often as the note changes. Only where a coder is at hand (coderFor); sound is asked for LEAD pictures of quiet then
//     last: without a coder the film cannot be put together afterwards. So in place of card, hold and log: last() => { card, hold, log }, asked for once the ride is through, and the page with the note stands at the end
//   sizeFor(w, h) => [w, h] of the film for a screen of that shape;   paintCard(canvas, info, back)     the first picture: who, where, how it went, readable as a still
import { Mp4, withLog } from './mp4.js';
export const FPS = 30, CARD = 1.2, SHORT = 960, LONG = 1600; // pictures a second; s of the first card without a note; pixels of the short side, and at most of the long one
const even = x => 2 * Math.round(x / 2), breath = () => new Promise(ok => { const late = setTimeout(ok, 60); requestAnimationFrame(() => { clearTimeout(late); setTimeout(ok); }); }); // a page in the background gets no frames
export const sizeFor = (w, h) => { const k = Math.min(SHORT / Math.min(w, h), LONG / Math.max(w, h)); return [even(w * k), even(h * k)]; };

// Bits a second for the picture: 0.17 for each pixel, and less only for a film so long that its file would pass what the messengers take (64 MB is the smallest limit a large one names). A coder does not keep to it exactly, so some room is left; PAGE: s, the longest first page
const FILE = 58e6, PAGE = 7, SOUND = 128e3; export const rateFor = (w, h, secs = 0) => Math.round(Math.min(w * h * FPS * 0.17, FILE * 8 / (secs + PAGE) - SOUND));

// The best H.264 this device says it can write at that size, or null. secs: how long the film is
export async function coderFor(w, h, Encoder = globalThis.VideoEncoder, secs = 0) {
  if (typeof Encoder !== 'function' || typeof globalThis.VideoFrame !== 'function') return null; const blocks = Math.ceil(w / 16) * Math.ceil(h / 16), level = blocks <= 3600 ? '1f' : blocks <= 8192 ? '28' : '33';
  for (const kind of ['6400', '4d00', '42e0']) { const c = { codec: `avc1.${kind}${level}`, width: w, height: h, bitrate: rateFor(w, h, secs), framerate: FPS, latencyMode: 'quality', avc: { format: 'avc' } }; try { if ((await Encoder.isConfigSupported(c)).supported) return c; } catch { /* the next */ } }
  return null;
}
export const cardFor = note => Math.min(7, CARD + (note ? 0.8 + String(note).length / 17 : 0)); // s: long enough to read the note, some 17 letters a second
export const LEAD = 48, leadFor = hold => LEAD + 16 * Math.max(0, Math.ceil((hold * FPS - LEAD) / 16)); // pictures of a first page that is put before a film: 16 pictures are 25 packets of sound to the sample
// The quiet before the sound made longer to that: the packets 10 to 34 are nothing but quiet, and are said again
export const longer = (A, lead) => A && Object.assign([...A.slice(0, 35), ...Array.from({ length: (lead - LEAD) / 16 }, () => A.slice(10, 35)).flat(), ...A.slice(35)], { late: A.late });
export const canRecord = () => typeof globalThis.MediaRecorder === 'function' && typeof globalThis.HTMLCanvasElement?.prototype.captureStream === 'function';

// Whether the last film took the whole page with it, for want of memory: a mark set at its beginning is still there when the page starts anew. Then films are small, until WEEK after the first that went well, or until a new release. Who reloads or closes the page meanwhile leaves no mark: pagehide calls end()
const MARK = 'wave-lab:film', WEEK = 7 * 864e5;
export function createCare({ release = () => '', storage = () => localStorage, now = Date.now } = {}) {
  const get = () => { try { return JSON.parse(storage().getItem(MARK)) || null; } catch { return null; } }, put = m => { try { m ? storage().setItem(MARK, JSON.stringify(m)) : storage().removeItem(MARK); } catch { /* not remembered */ } }; let left = get(), busy = false;
  const holds = () => !!left && left.release === release() && !(left.well && Math.abs(now() - left.well) > WEEK);
  return { get small() { return holds(); }, begin() { if (!holds()) left = null; busy = true; put({ release: release() }); }, end(well = false) { if (!busy) return; busy = false; if (left && well) left.well ||= now(); put(left); } };
}
// Says in plain words what went wrong, for the player; e.message is for us.
const plainly = (plain, message = plain) => Object.assign(new Error(message), { plain }), smaller = ([w, h], short) => { const k = Math.min(1, short / Math.min(w, h)); return [even(w * k), even(h * k)]; };
const TRY = [6, 36]; // the pictures of the ride by which it is judged whether a large film would take longer than it plays
const STUCK = 12000; // ms of a page in sight in which the coder gives nothing back: it hangs
// What a promise gives, or null as soon as nobody wants it any more: a mix of a minute cannot be stopped, but the game need not wait for it
const wanted = (p, live) => { let id; return Promise.race([p, new Promise(ok => { id = setInterval(() => { if (!live()) ok(null); }, 30); })]).finally(() => clearInterval(id)); };
export async function makeFilm({ w, h, frames, draw, card = null, log = null, live = () => true, onStep = () => {}, onSay = () => {}, plain = false, sound = null, careful = false, hold = CARD, bare = false, last = null, ready = null }) {
  const lead = card ? Math.round(hold * FPS) : 0, all = lead + frames, big = [w, h], large = Math.min(w, h) > 860, mid = smaller(big, 540), least = smaller(big, 480), ways = []; let why = null, packets = null;
  if (!plain) for (const size of careful ? [mid, least] : [big, ...(large ? [smaller(big, 720)] : []), mid, least]) { const coder = await coderFor(...size, undefined, frames / FPS); if (coder && ways.length < 2 && !ways.some(q => q.size[0] === size[0])) ways.push({ coder, size }); } if (canRecord() && !bare) ways.push({ coder: null, size: careful ? least : mid }); if (!live()) return null; if (!ways.length) throw plainly('This browser cannot make a video.');
  if (sound && ways[0].coder) { onSay('Mixing the sound'); try { packets = await wanted(sound((bare ? LEAD : lead) / FPS, frames / FPS), live); } catch (e) { console.warn('a film without sound', e); } if (!live()) return null; }
  const close = last && (async g => { onSay('Putting your note in'); const p = await last(), n = Math.round((p.hold || CARD) * FPS); return { n, log: p.log || null, paint: () => g.drawImage(p.card, 0, 0, g.canvas.width, g.canvas.height) }; });
  // The best way first. One that breaks in the middle, for want of memory or because the page was away, is followed by one that asks less of the device
  for (const { coder, size } of ways) { if (coder && why?.hung) continue; const quick = !!coder && large && size === big && ways[1]?.coder; const [W, H] = size, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { alpha: false }), paint = i => { if (i < lead) g.drawImage(card, 0, 0, W, H); else draw(i - lead, g, W, H); }; paint.ready = ready && (i => i < lead || i >= all ? null : ready(i - lead)); /* what a picture needs that takes its time: asked for one picture ahead */
    try { if (why) onSay(why.slow ? 'Drawing it a little smaller, that is quicker' : 'That did not work. Trying a simpler way'); if (!g) throw new Error('no canvas'); const f = await (coder ? coded({ coder, c, w: W, h: H, all, paint, log, live, onStep, packets, lead, quick, bare, close }) : played({ c, all, lead, paint, log, live, onStep, close })); return f && { ...f, sound: !!(coder && packets), size, exact: !!coder }; } catch (e) { if (!live()) return null; why = e; if (e.last) throw e; if (e.slow) console.info(e.message); else console.warn('a film did not come about', coder?.codec || 'recorder', size.join('x'), e); } finally { c.width = c.height = 0; } }
  throw plainly('This device could not finish the video.', why?.message);
}
// One run of the coder: picture(i, key) codes what stands on the canvas, end() waits for the last of it. Both give false when nobody wants it any more
function coding({ coder, c, live, into }) {
  const O = { avcC: null }; let bad = null; const E = new VideoEncoder({ error: e => { bad = e; }, output: (chunk, meta) => { try { const d = meta?.decoderConfig?.description; if (d) O.avcC = d.buffer ? new Uint8Array(d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength)) : new Uint8Array(d.slice(0)); const b = new Uint8Array(chunk.byteLength); chunk.copyTo(b); into.add(b, { at: Math.round(chunk.timestamp * FPS / 1e6), key: chunk.type === 'key' }); } catch (e) { bad = e; } } });
  // Waits until it is done, as long as something comes: a coder that hangs says nothing
  const until = async done => { let n = into.length, idle = 0, last = performance.now(); while (!done()) { await breath(); const now = performance.now(); if (!live()) return false; if (bad) throw bad; if (into.length > n) { n = into.length; idle = 0; } else if (!document.hidden) idle += Math.min(200, now - last); last = now; if (idle > STUCK) throw Object.assign(new Error('the coder hangs'), { hung: true }); } return true; };
  let since = performance.now(); O.close = () => { if (E.state !== 'closed') E.close(); };
  O.picture = i => { const f = new VideoFrame(c, { timestamp: Math.round(i * 1e6 / FPS), duration: Math.round(1e6 / FPS) }); try { E.encode(f, { keyFrame: i % (2 * FPS) === 0 }); } finally { f.close(); } };
  O.rest = async () => { if (performance.now() - since > 14 || E.encodeQueueSize > 3) { await breath(); if (!live()) return false; if (bad) throw bad; if (!await until(() => E.encodeQueueSize <= 3)) return false; since = performance.now(); } return true; }; // no more than a few pictures wait at a time: each is some MB
  O.end = async () => { let done = false; E.flush().then(() => { done = true; }, e => { bad ||= e; }); if (!await until(() => done)) return false; if (!O.avcC) throw new Error('The film has no description'); return true; };
  try { E.configure(coder); } catch (e) { O.close(); throw e; } return O;
}
async function coded({ coder, c, w, h, all, paint, log, live, onStep, packets, lead, quick = false, bare = false, close = null }) {
  const out = new Mp4({ w, h, fps: FPS }), E = coding({ coder, c, live, into: out }); let from = 0, away = false; const hides = () => { away ||= document.hidden; };
  try {
    if (quick) document.addEventListener('visibilitychange', hides);
    for (let i = 0; i < all; i++) {
      if (paint.ready) { await paint.ready(i); if (!live()) return null; } paint(i); E.picture(i); paint.ready?.(i + 1); onStep(i + 1, all, lead);
      if (quick && i === lead + TRY[0]) from = performance.now(); else if (quick && i === lead + TRY[1] && !away && all > lead + 2 * TRY[1]) { const each = (performance.now() - from) / (TRY[1] - TRY[0]); if (each > 1000 / FPS) throw Object.assign(new Error(`${Math.round(each)} ms for a picture of ${w}x${h}: smaller`), { slow: true }); }
      if (!await E.rest()) return null;
    }
    if (close) { const p = await close(c.getContext('2d')); if (!live()) return null; log = p.log; for (const end = all + p.n; all < end; all++) { p.paint(); E.picture(all); if (!await E.rest()) return null; } }
    if (!await E.end()) return null; if (bare) return { secs: all / FPS, bytes: out.bytes, dress: o => dressed({ ...o, coder, w, h, out, avcC: E.avcC, packets }) }; out.sound(packets); return { blob: out.finish(E.avcC, log), name: 'ride.mp4', secs: all / FPS };
  } finally { document.removeEventListener('visibilitychange', hides); E.close(); }
}
// The first page before a film that is coded already. A coder run of its own with the same settings; should it describe itself otherwise, a player could not read both, and the film has to be made anew: { anew: true }
async function dressed({ card, hold = CARD, log = null, live = () => true, coder, w, h, out, avcC, packets }) {
  const lead = leadFor(hold), first = new Mp4({ w, h, fps: FPS }), c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d', { alpha: false }).drawImage(card, 0, 0, w, h); const E = coding({ coder, c, live, into: first });
  try { for (let i = 0; i < lead; i++) { E.picture(i); if (!await E.rest()) return null; } if (!await E.end()) return null; if (E.avcC.length !== avcC.length || E.avcC.some((x, i) => x !== avcC[i])) throw Object.assign(new Error('the first page is coded otherwise'), { anew: true }); const m = out.after(first); m.sound(longer(packets, lead)); return { blob: m.finish(avcC, log), name: 'ride.mp4', secs: m.length / FPS }; } finally { E.close(); c.width = c.height = 0; }
}
async function played({ c, all, lead, paint, log, live, onStep, close = null }) {
  const type = ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t)), parts = []; if (paint.ready) await paint.ready(0); paint(0); const stream = c.captureStream(FPS), R = new MediaRecorder(stream, { ...(type && { mimeType: type }), videoBitsPerSecond: rateFor(c.width, c.height, all / FPS) }), over = new Promise((ok, no) => { R.onstop = ok; R.onerror = e => no(e.error || new Error('The film was not recorded')); }); over.catch(() => {}); R.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
  try { R.start(1000); const t0 = performance.now(); let late = 0, end = null; for (let i = 0; i < all; i++) { if (end) end.paint(); else { if (paint.ready) await paint.ready(i); paint(i); onStep(i + 1, all, lead); } if (!live()) return null; if (close && !end && i === all - 1) { end = await close(c.getContext('2d')); if (!live()) return null; all += end.n; log = end.log; } const due = t0 + late + (i + 1) * 1000 / FPS, left = due - performance.now(); if (left < -200) late -= left; await new Promise(ok => setTimeout(ok, Math.max(0, left))); } R.stop(); await over; } finally { if (R.state !== 'inactive') R.stop(); for (const t of stream.getTracks()) t.stop(); }
  if (!parts.length) throw new Error('The film is empty'); const mp4 = /mp4/.test(R.mimeType || type || ''), blob = new Blob(parts, { type: mp4 ? 'video/mp4' : 'video/webm' }); return { blob: mp4 && log ? withLog(blob, log) : blob, name: mp4 ? 'ride.mp4' : 'ride.webm', secs: all / FPS };
}

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif', wrap = (g, text, wide) => { const L = []; for (const line of String(text).split('\n')) { let s = ''; for (const w of line.split(/\s+/)) { const n = s ? s + ' ' + w : w; if (s && g.measureText(n).width > wide) { L.push(s); s = w; } else s = n; } L.push(s); } return L; };
// info: { title, sub, note, lines: [what happened], facts: [[name, value]], foot }. back: a picture of the ride, or nothing. As large as it all fits.
export function paintCard(c, { title = '', sub = '', note = '', lines = [], facts = [], foot = '' }, back = null) {
  const g = c.getContext('2d'), W = c.width, H = c.height, m = Math.round(Math.min(W, H) * 0.06), wide = W - 2 * m, two = W > H; g.fillStyle = '#07202b'; g.fillRect(0, 0, W, H); if (back) { g.globalAlpha = 0.28; g.drawImage(back, 0, 0, W, H); g.globalAlpha = 1; } g.textBaseline = 'alphabetic'; /* 'top' is not the same height in every browser */
  const first = Math.round(Math.min(W, H) * 0.09), set = (k, draw, from = first) => { let y = from; const put = (text, size, weight, colour, x = m, w = wide, gap = 1.25) => { g.font = `${weight} ${Math.round(size * k)}px ${FONT}`; for (const l of wrap(g, text, w)) { if (draw) { g.fillStyle = colour; g.fillText(l, x, y + size * k * 0.88); } y += size * k * gap; } };
    put(title, 46, 750, '#f4ecdc'); if (sub) put(sub, 27, 550, '#ffd479'); y += 16 * k; if (note) { const top = y; y += 14 * k; put(note, 30, 650, '#ffffff', m + 18 * k, wide - 22 * k); y += 8 * k; if (draw) { g.fillStyle = '#ffd479'; g.fillRect(m, top, 5 * k, y - top); } y += 16 * k; }
    for (const l of lines) put(l, 28, 500, '#f4f7f6'); y += 14 * k; const top = y, cols = two ? 2 : 1, colW = (wide - (cols - 1) * m) / cols, name = Math.min(colW * 0.36, 190 * k), rows = Math.ceil(facts.length / cols); let low = y;
    facts.forEach(([a, b], i) => { if (i % rows === 0) y = top; const x = m + Math.floor(i / rows) * (colW + m), at = y; put(a, 22, 500, '#a9c3cc', x, name); const e = y; y = at; put(b, 22, 600, '#f4f7f6', x + name, colW - name); y = Math.max(e, y) + 3 * k; low = Math.max(low, y); }); y = low + 10 * k; put(foot, 18, 500, '#a9c3cc'); return y; };
  let k = Math.min(W, H) / 720 * 1.15; while (k > 0.3 && set(k, false) > H - m) k *= 0.94; set(k, true, first + Math.max(0, H - m - set(k, false)) * 0.4); return c; // room that is left stands above it too: players lay their own bar over the upper edge
}
export function stamp(g, w, h, text) { const s = Math.round(Math.min(w, h) * 0.032); g.font = `650 ${s}px ${FONT}`; g.textBaseline = 'alphabetic'; g.lineWidth = s * 0.22; g.lineJoin = 'round'; g.strokeStyle = 'rgb(3 17 25 / .65)'; g.fillStyle = '#fff'; g.strokeText(text, s, h - s); g.fillText(text, s, h - s); } // the second of the ride, low in the corner: "look at 7.4 s"
