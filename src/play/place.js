// Reads from the page what stands on it, and puts the instruments where fit.js says while the controls at work are shown. The buttons, the pads and the speed stay where thumb and eye know them
const FREE = ['.ins-numbers', '.ins-gauge:nth-child(1)', '.ins-gauge:nth-child(2)', '.ins-scale', '.ins-map', '.ins-forces', '.ins-rate'], OWN = '#atworkmore, .ins-map, .keylist button' /* the plots stay while that list is open */, LINE = [[240, 64], [170, 66]]; // LINE: half the width and the height of the place kept for a hint, on a tablet and on a phone, px
export function createPlace({ body, held = () => false }) {
  let last = null, moved = new Set(), off = new Set(); const rect = e => { const q = e.getBoundingClientRect(); return { x: q.left, y: q.top, w: q.width, h: q.height }; }, seen = e => e.offsetWidth > 3 && e.offsetHeight > 3 && (e.checkVisibility?.({ opacityProperty: !e.closest('#paused') /* those fade in, and their place is taken from the first moment */, visibilityProperty: true }) ?? true), px = v => Math.round(v * 2) / 2;
  // { fixed, others, edge }: at most four times a second, for the page has to be laid out for it; the same object again while nothing has changed, or while a thumb is down
  // A steering, clock or camera list can close just before a finger goes
  // back on the pad. Its buttons no longer occupy the camera's free half.
  // Keep the ordinary hold optimisation, but invalidate that one layout.
  let popup = null;
  const read = (key, live, over = false) => {
    const now = performance.now(), full = key + [innerWidth, innerHeight]; if (last?.key === full && (!popup || (popup.isConnected && !popup.hidden)) && (now - last.at < 250 || held())) return last;
    popup = document.querySelector('.viewlist:not(.keylist):not([hidden])');
    if (last?.on !== innerWidth + ',' + innerHeight) put(null); /* turned: their own widths again */ const w = innerWidth, h = innerHeight, slab = Math.min(w, h) >= 600, S = getComputedStyle(body), inset = k => parseFloat(S.getPropertyValue(k)) || 0, fixed = [], others = [], tall = h > w && w < 600; // a phone held upright: the hint goes below the plots (atwork.css)
    for (const e of document.querySelectorAll('button, .btn, .pad, #speed, #tries, #atworkbar, #lip, .bar, input[type=range]')) { if (e.matches(OWN) || tall && e.closest('#hint, .hint-first') || e.parentElement?.closest('button, #atworkbar') || !seen(e)) continue; const r = rect(e); if (r.x > w || r.y > h || r.x + r.w < 0 || r.y + r.h < 0) continue; if (e.classList.contains('pad')) { r.y -= 22; r.h += 22; /* its name stands above it */ r.pad = true; } fixed.push(r); }
    { const e = document.querySelector('.act.says'); if (e && e.textContent && seen(e)) { const q = document.createRange(); q.selectNodeContents(e); const r = q.getBoundingClientRect(); fixed.push({ x: r.left, y: r.top, w: r.width, h: r.height, soft: true, said: true }); } } // "Tap anywhere to let go": the words, not the button they stand in for
    if (over) for (const e of document.querySelectorAll('.after .words > *, .verdict.on .word, .verdict.on p')) { const r = rect(e); if (r.w > 3 && r.h > 3) fixed.push(r); } // the word of the fall, which is a drawing and has no offsetWidth, and what is said of it
    if (live && !tall) { const [half, high] = LINE[+!slab], top = document.getElementById('speed')?.getBoundingClientRect().top ?? 8, wide = w > h; fixed.push({ x: Math.max(8, w / 2 - half), y: wide && !slab ? top - 6 : top + 70, w: Math.min(w - 16, 2 * half), h: high, soft: true }); } /* the place of the hint: or all would jump with each word */
    for (const s of FREE) { const e = document.querySelector(s); if (!e || e.hidden || e.classList.contains('big') /* the map made large lies over all, until it is tapped again */ || !e.offsetWidth || !e.offsetHeight || !e.classList.contains('away') && !e.classList.contains('unseen') && !seen(e)) continue; others.push({ id: s, sizes: [[px(e.offsetWidth), px(e.offsetHeight)]], at: s === '.ins-map' || s === '.ins-forces' || s === '.ins-rate' ? ['tr', 'tl', 'br', 'bl'] : ['tl', 'tr', 'bl', 'br'] }); }
    // A coaching hint is transient. Keep arrow labels clear of its actual
    // position without moving instruments or replanning the plots. Reuse the
    // same layout read as for the buttons, never measure at frame rate.
    const words = [...document.querySelectorAll('#hint.on, .hint-first.on')]
      .filter(e => e.offsetWidth && e.offsetHeight && getComputedStyle(e).visibility !== 'hidden')
      .map(e => ({...rect(e), said: true}));
    const edge = { t: Math.max(8, inset('--sat')), r: Math.max(8, inset('--sar')), b: Math.max(8, inset('--sab')), l: Math.max(8, inset('--sal')) }, told = JSON.stringify([fixed.map(r => [r.x, r.y, r.w, r.h].map(Math.round)), others.map(o => [o.id, o.sizes])]); if (last?.key === full && last.told === told) { last.at = now; last.words = words; return last; } return last = { key: full, on: innerWidth + ',' + innerHeight, at: now, told, fixed, words, others, edge };
  };
  const put = (at, out = []) => {
    const E = FREE.map(s => [s, at?.[s], at?.[s] || moved.has(s) || off.has(s) || out.includes(s) ? document.querySelector(s) : null]).filter(q => q[2]), W = E.map(([s, p, e]) => p && !moved.has(s) && s !== '.ins-map' ? e.offsetWidth : 0); // all are asked before the first is taken out: the others would change with it
    off = new Set(out); E.forEach(([s, p, e], i) => { e.classList.toggle('unseen', out.includes(s)); /* a mark of its own: instruments.js gives and takes 'away' for its hints, and what had no room here came back with it */ if (p) { if (W[i]) e.style.width = `${W[i]}px`; if (!moved.has(s)) { e.style.position = 'fixed'; e.style.right = e.style.bottom = 'auto'; moved.add(s); } const l = `${px(p.x)}px`, t = `${px(p.y)}px`; if (e.style.left !== l) e.style.left = l; if (e.style.top !== t) e.style.top = t; } else { for (const k of ['position', 'left', 'top', 'width', 'right', 'bottom']) e.style[k] = ''; moved.delete(s); } });
  };
  // The nearest x from this one on, away from the edge of the page, where a button of size b stands on none of the instruments
  const beside = (x, y, b) => { const E = FREE.map(s => document.querySelector(s)).filter(e => e && !e.hidden && e.offsetWidth && !e.classList.contains('unseen') && seen(e)).map(e => rect(e)), left = x < innerWidth / 2; for (let n = 0; n < E.length; n++) for (const r of E) if (x < r.x + r.w && x + b > r.x && y < r.y + r.h && y + b > r.y) x = left ? r.x + r.w + 8 : r.x - b - 8; return x; };
  return { read, put, beside, clear: () => { put(null); last = null; } };
}
