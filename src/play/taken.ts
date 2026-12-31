// A phone may take the graphics memory away from a page, in the background above all: then the page is loaded again, at once or when he comes back to it. For play.html (main.js) and craft.html (craft/page.js).
//   const gone = watchTaken(canvas, { stop, lost, fail, gl, leaving, spent })
//   stop(): everything stands still, nothing is drawn any more. lost(): counts it, and says whether it has been too often to load once more; then fail(). gl(): the context, once there is one. leaving(): the page goes away anyhow. spent(): never load again by itself
//   gone.taken: it is lost; gone.reopen(): loads again, if it is lost and he is here
interface Asked { stop(): void; lost(): boolean; fail(e: Error): void; gl?(): WebGL2RenderingContext | null | undefined; leaving?(): boolean; spent?(): boolean }
export function watchTaken(canvas: HTMLElement, { stop, lost, fail, gl = () => null, leaving = () => false, spent = () => false }: Asked, load = () => location.reload()) {
  let taken = false; canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (leaving()) return; taken = true; stop(); if (lost()) fail(new Error('This device took the graphics memory away.')); else if (!document.hidden) load(); }); // hidden: it loads when he comes back
  // Also when the browser gave them back by then, as nothing in them is ours any more
  const reopen = () => { if (!document.hidden && !leaving() && (taken || gl()?.isContextLost()) && !spent()) load(); }; document.addEventListener('visibilitychange', reopen); addEventListener('pageshow', reopen); addEventListener('focus', reopen);
  return { get taken() { return taken; }, reopen };
}
// Without a book of its starts: the losses of this tab in the last two minutes. True from the third one on
export function oftenLost(key: string, now = Date.now(), within = 120000, most = 3) { try { const l = (JSON.parse(sessionStorage.getItem(key) || '[]') as number[]).filter(t => now - t < within && t <= now); l.push(now); sessionStorage.setItem(key, JSON.stringify(l)); return l.length >= most; } catch { return true; /* nothing can be counted: rather a word than a page that loads for ever */ } }
