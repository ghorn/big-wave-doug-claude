// A ride to send to a friend: some lines of text and a picture. Nothing leaves the phone unless the player taps Share and then picks someone in the phone's own sheet.
//   at the end of a ride: await share.picture(canvas, draw);   in the tap itself, with nothing awaited before it: share.send(resultText(result, meta)).then(how => ...)
export function resultText({ lines = [], small = '' } = {}, { what = '', place = '', url = '' } = {}) { const top = [what, place].filter(Boolean).join(', '); return [top, ...lines, small, url].filter(Boolean).join('\n'); }

export function createShare({ win = globalThis, most = 1600 } = {}) {
  const nav = win.navigator ?? {}, doc = win.document; let file = null, turn = 0;
  const copy = async text => { try { await nav.clipboard.writeText(text); return 'copied'; } catch { return 'failed'; } };
  const share = {
    get can() { return typeof nav.share === 'function'; }, get ready() { return !!file; }, forget() { file = null; turn++; },
    // draw() must draw the scene once more: a WebGL canvas is empty again after the frame, so it is copied in the same breath. False when there is no picture; then only text is sent.
    async picture(canvas, draw) {
      const mine = ++turn; file = null; try { draw?.(); const k = Math.min(1, most / Math.max(canvas.width, canvas.height)), c = doc.createElement('canvas'); c.width = Math.max(1, Math.round(canvas.width * k)); c.height = Math.max(1, Math.round(canvas.height * k)); c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height);
        const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.9)); if (!blob || mine !== turn) return false; file = new win.File([blob], 'ride.jpg', { type: 'image/jpeg' }); return true; } catch { return false; }
    },
    // 'shared', 'cancelled', 'copied' (no share sheet here: the text is on the clipboard) or 'failed'. Call it straight from a tap: phones refuse it otherwise.
    send(text) {
      if (!share.can) return copy(text); const data = { text }; try { if (file && nav.canShare?.({ files: [file], text })) data.files = [file]; } catch { /* text only */ }
      let going; try { going = Promise.resolve(nav.share(data)); } catch (e) { going = Promise.reject(e); } return going.then(() => 'shared', e => e?.name === 'AbortError' ? 'cancelled' : copy(text));
    },
    save() { if (!file) return false; const url = win.URL.createObjectURL(file), a = doc.createElement('a'); a.href = url; a.download = file.name; doc.body.append(a); a.click(); a.remove(); win.setTimeout(() => win.URL.revokeObjectURL(url), 10000); return true; } // for computers, where there is no sheet
  };
  return share;
}
