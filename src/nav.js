// The way between the two pages, the wave lab (index.html) and the game (play.html), and what both need to live as one installed app. No imports.
//
// The home-screen icon opens the start card in index.html: no parameters, no #lab. Its two buttons are plain links, so they work before anything has loaded.
// Going across replaces the history entry: Back from either page is always the start card, never a page further in and never out of the app.
export const go = to => location.replace(to === 'play' ? 'play.html' : './#lab');

// In the lab: the button to the game. Where the game is not there, neither is the way to it: the start card goes at once and the lab opens as it would alone, the button goes when it is tapped. No network is no reason to think so.
export function toGame(button) {
  const there = () => fetch('play.html').then(r => r.status !== 404 || !(button.hidden = true), () => true);
  button.onclick = async () => { if (await there()) go('play'); };
  if (document.body.classList.contains('start')) there().then(ok => { if (!ok) go('lab'); });
}

// Save when the page is left, and give its graphics memory back: the browser may keep a page it has left, and two of these are too much for a phone. Coming back to such a page starts it afresh.
export function parting(save, gl) {
  addEventListener('pagehide', () => { save(); addEventListener('webglcontextlost', e => e.stopImmediatePropagation(), true); /* given, not taken: the page's own handler is not to count it */ gl()?.getExtension('WEBGL_lose_context')?.loseContext(); });
  addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
}

// The offline copy. A new version waits until `button` is tapped, or the next launch. ?sw=1 turns it on without https, for tests.
// onTap: called when it is tapped; the page opens again a moment later.
export function fresh(button, save, onTap = () => {}) {
  const q = new URLSearchParams(location.search); if (!('serviceWorker' in navigator) || location.protocol !== 'https:' && !q.has('sw') || q.has('hold')) return;
  let had = !!navigator.serviceWorker.controller, gone = false, tapped = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if ((had || tapped) && !gone) { gone = true; save(); location.reload(); } had = true; }); // had: a version is in charge, so the next change is an update
  navigator.serviceWorker.register('sw.js').then(r => {
    const offer = () => { button.hidden = false; button.onclick = () => { tapped = true; onTap(); if (r.waiting) r.waiting.postMessage('update'); else location.reload(); }; }; if (r.waiting && had) offer();
    const watch = w => w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(); }); watch(r.installing); r.addEventListener('updatefound', () => watch(r.installing)); if (had) r.update().catch(() => {}); // asked for at once: a browser may take its time
    document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); });
  }).catch(e => console.warn('offline copy unavailable', e));
}
