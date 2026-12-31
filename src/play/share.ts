// A ride to send to a friend: some lines of text and a picture. Nothing leaves the phone unless the player taps Share and then picks someone in the phone's own sheet.
//   at the end of a ride: await share.picture(canvas, draw);   in the tap itself, with nothing awaited before it: share.send(resultText(result, meta)).then(how => ...)
import { drained, nextFrame } from '../steps.js';
export function resultText({ lines = [], small = '' }: { lines?: string[]; small?: string } = {}, { what = '', place = '', url = '' } = {}) { const top = [what, place].filter(Boolean).join(', '); return [top, ...lines, small, url].filter(Boolean).join('\n'); }
export type Share = ReturnType<typeof createShare>;
type Win = Pick<Window & typeof globalThis, 'navigator' | 'document' | 'File' | 'URL' | 'setTimeout'>;
type GL = WebGL2RenderingContext;

// Where such a picture is put on its way: some MB on the graphics chip, and a few rows of it here. Made once, behind the loading screen, and kept for every ride, as making it in play costs a frame. Another only when the picture has another size or the chip has lost it.
const ROWS = 24, kept = { gl: null as GL | null, b: null as WebGLBuffer | null, w: 0, h: 0, part: null as Uint8ClampedArray<ArrayBuffer> | null };
function room(gl: GL, w: number, h: number) {
  if (kept.gl === gl && kept.w === w && kept.h === h && gl.isBuffer(kept.b)) return kept; if (kept.gl) kept.gl.deleteBuffer(kept.b); kept.gl = gl; kept.w = w; kept.h = h; kept.b = gl.createBuffer(); kept.part = new Uint8ClampedArray(w * Math.max(1, Math.ceil(h / ROWS)) * 4);
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, kept.b); gl.bufferData(gl.PIXEL_PACK_BUFFER, w * h * 4, gl.STREAM_READ); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); return kept;
}
function copy(gl: GL, w: number, h: number) { const was = gl.getParameter(gl.FRAMEBUFFER_BINDING), { b } = room(gl, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, b); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.bindFramebuffer(gl.FRAMEBUFFER, was); }

// What went wrong before is not ours. Not "until there is no more": a browser that has lost its graphics may answer with an error for ever
export const forgets = (gl: Pick<GL, 'getError'>) => { for (let i = 0; i < 32 && gl.getError(); i++); };
// The picture on the screen, without the page waiting for the graphics chip: copied there at once, fetched when it is done, turned the right way up (its rows come from below) a few at a time. Null where that does not work, or when live() says that nobody wants it any more: the next one goes to the same place.
async function fetched(gl: GL, w: number, h: number, doc: Document, live: () => boolean) {
  forgets(gl); copy(gl, w, h); if (gl.getError()) { kept.w = 0; return null; } await drained(gl); if (gl.isContextLost() || !live()) return null; const { b, part: all } = kept, c = doc.createElement('canvas'), x = c.getContext('2d')!, rows = Math.max(1, Math.ceil(h / ROWS)); c.width = w; c.height = h;
  for (let y = 0; y < h; y += rows) { const n = Math.min(rows, h - y), part = all!.subarray(0, w * n * 4), im = x.createImageData(w, n); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, b); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, y * w * 4, part); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); for (let i = 0; i < n; i++) im.data.set(part.subarray(i * w * 4, (i + 1) * w * 4), (n - 1 - i) * w * 4); x.putImageData(im, 0, h - y - n); await nextFrame(); if (!live()) return null; }
  return c;
}

export function createShare({ win = globalThis, most = 1600 }: { win?: Win; most?: number } = {}) {
  const nav = win.navigator ?? {}, doc = win.document; let file: File | null = null, turn = 0;
  const paste = async (text: string) => { try { await nav.clipboard.writeText(text); return 'copied'; } catch { return 'failed'; } };
  const share = {
    get can() { return typeof nav.share === 'function'; }, get ready() { return !!file; }, forget() { file = null; turn++; },
    // Behind the loading screen: the room for the picture, and one copy into it, so that the first fall asks for nothing new.
    prepare(canvas: HTMLCanvasElement, gl: GL) { try { copy(gl, canvas.width, canvas.height); forgets(gl); } catch { /* then without */ } },
    // draw() must draw the scene once more: a WebGL canvas is empty again after the frame, so it is copied in the same breath. With gl the page does not wait for that. False when there is no picture; then only text is sent.
    async picture(canvas: HTMLCanvasElement, draw?: () => void, gl: WebGL2RenderingContext | null = null) {
      const mine = ++turn; file = null; try { draw?.(); if (gl) { const got = await fetched(gl, canvas.width, canvas.height, doc, () => mine === turn); if (!got || mine !== turn) return false; canvas = got; } const k = Math.min(1, most / Math.max(canvas.width, canvas.height)), c = doc.createElement('canvas'); c.width = Math.max(1, Math.round(canvas.width * k)); c.height = Math.max(1, Math.round(canvas.height * k)); c.getContext('2d')!.drawImage(canvas, 0, 0, c.width, c.height);
        const blob = await new Promise<Blob | null>(ok => c.toBlob(ok, 'image/jpeg', 0.9)); if (!blob || mine !== turn) return false; file = new win.File([blob], 'ride.jpg', { type: 'image/jpeg' }); return true; } catch { return false; }
    },
    // 'shared', 'cancelled', 'copied' (no share sheet here: the text is on the clipboard) or 'failed'. Call it straight from a tap: phones refuse it otherwise.
    send(text: string) {
      if (!share.can) return paste(text); const data: ShareData = { text }; try { if (file && nav.canShare?.({ files: [file], text })) data.files = [file]; } catch { /* text only */ }
      let going: Promise<void>; try { going = Promise.resolve(nav.share(data)); } catch (e) { going = Promise.reject(e); } return going.then(() => 'shared', e => e?.name === 'AbortError' ? 'cancelled' : paste(text));
    },
    // A film is ready some time after the tap that asked for it, so it is sent with a tap of its own. Alone, without words: with both some phones refuse.
    canFile(f: File) { try { return share.can && !!nav.canShare?.({ files: [f] }); } catch { return false; } },
    sendFile(f: File) { let going: Promise<unknown>; try { going = Promise.resolve(nav.share({ files: [f] })); } catch (e) { going = Promise.reject(e); } return going.then(() => 'shared', e => e?.name === 'AbortError' ? 'cancelled' : e?.name === 'NotAllowedError' ? 'again' : 'refused'); },
    saveFile(f: File) { const url = win.URL.createObjectURL(f), a = doc.createElement('a'); a.href = url; a.download = f.name; doc.body.append(a); a.click(); a.remove(); win.setTimeout(() => win.URL.revokeObjectURL(url), 60000); return true; },
    save() { if (!file) return false; const url = win.URL.createObjectURL(file), a = doc.createElement('a'); a.href = url; a.download = file.name; doc.body.append(a); a.click(); a.remove(); win.setTimeout(() => win.URL.revokeObjectURL(url), 10000); return true; } // for computers, where there is no sheet
  };
  return share;
}
