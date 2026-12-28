// Fetches files and tells how much of them is here. No imports but the sizes of the files (src/sizes.js, written by tools/pages.mjs).
import { BYTES } from './sizes.js';
// One file, with what has come of it told as it comes: tick(bytes so far, bytes of the whole). signal: to give up. The size is known beforehand; what the server says can be the size it was packed to for the way.
export async function pull(url, { tick, signal } = {}) {
  const name = new URL(url).pathname.split('/').pop(), all = BYTES['data/' + name] || 0; tick?.(0, all); const r = await fetch(url, { signal }); if (!r.ok) throw new Error(`${name}: HTTP ${r.status}`); if (!tick || !r.body?.getReader) return r.arrayBuffer();
  const parts = [], from = r.body.getReader(); let n = 0; for (;;) { const { done, value } = await from.read(); if (done) break; parts.push(value); n += value.length; tick(n, all); }
  const out = new Uint8Array(n); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out.buffer;
}
// Several files as one: tick for each of them, told together. names: files of data/, whose sizes are known before the first byte.
export const together = (names, tick) => { const got = {}, all = names.reduce((n, f) => n + (BYTES['data/' + f] || 0), 0); return name => n => { got[name] = n; tick(Object.values(got).reduce((a, b) => a + b, 0), all); }; };
// Two fetches, one after the other, told as one: gives the { tick, signal } of each. rest: the files of the second, none if there is no second.
export const inTurn = ({ tick, signal } = {}, rest = []) => { const more = rest.reduce((n, f) => n + (BYTES['data/' + f] || 0), 0); let first = 0; return [{ signal, tick: tick && ((n, all) => tick(n, (first = all) + more)) }, { signal, tick: tick && (n => tick(first + n, first + more)) }]; };
