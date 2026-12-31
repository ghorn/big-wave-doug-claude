export function watchTaken(canvas, { stop, lost, fail, gl = () => null, leaving = () => false, spent = () => false }, load = () => location.reload()) {
  let taken = false; canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (leaving()) return; taken = true; stop(); if (lost()) fail(new Error('This device took the graphics memory away.')); else if (!document.hidden) load(); }); // hidden: it loads when he comes back
  // Also when the browser gave them back by then, as nothing in them is ours any more
  const reopen = () => { if (!document.hidden && !leaving() && (taken || gl()?.isContextLost()) && !spent()) load(); }; document.addEventListener('visibilitychange', reopen); addEventListener('pageshow', reopen); addEventListener('focus', reopen);
  return { get taken() { return taken; }, reopen };
}
// Without a book of its starts: the losses of this tab in the last two minutes. True from the third one on
export function oftenLost(key, now = Date.now(), within = 120000, most = 3) { try { const l = (JSON.parse(sessionStorage.getItem(key) || '[]')).filter(t => now - t < within && t <= now); l.push(now); sessionStorage.setItem(key, JSON.stringify(l)); return l.length >= most; } catch { return true; /* nothing can be counted: rather a word than a page that loads for ever */ } }
