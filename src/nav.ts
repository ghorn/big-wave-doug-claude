// The way between the two pages, the wave lab (index.html) and the game (play.html), and what both need to live as one installed app. No imports.
//
// The bare address and the home-screen icon open the game: index.html passes on to play.html unless it is asked for the lab (#lab, or ?break= and the like).
// From the game to the lab is a step forward, so that Back leads to the main menu. The button there goes the same step back, and adds none; from a link straight into the lab it takes the lab's place.
export const go = (to: string) => { if (to === 'lab') location.assign('./#lab'); else if (history.length > 1 && /\/play\.html$/.test(document.referrer.split(/[?#]/)[0]) && document.referrer.startsWith(location.origin)) history.back(); else location.replace('play.html'); };
// The same, but without a network only if the other page is kept on the device: otherwise he would stand on the browser's own error page, and an app on the home screen has no way back from there.
// wait: the one of loading.js; it says so, and tries again as soon as the line is back. may(): is he still where he asked for it?
export async function cross(to: string, wait: typeof import('./loading.js').wait, may: () => boolean = () => true) {
  if (!navigator.onLine) { const what = to === 'play' ? 'the game' : 'the Wave Lab', w = wait(`Opening ${what}`); try { await w.trying('it', what, async ({ signal }) => { const r = await fetch(to === 'play' ? 'play.html' : 'index.html', { signal }); if (!r.ok) throw new Error('HTTP ' + r.status); }, { text: `Opening ${what}` }); } catch { return; } finally { w.finish(); } if (!may()) return; }
  go(to);
}

// In the lab: the way to the game's main menu, a plain link until this runs
export const toGame = (link: HTMLElement, wait: typeof import('./loading.js').wait) => { link.onclick = e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); cross('play', wait); }; };

// Save when the page is left, and give its graphics memory back: the browser may keep a page it has left, and two of these are too much for a phone. Coming back to such a page starts it afresh.
export function parting(save: () => void, gl: () => WebGL2RenderingContext | null | undefined) {
  addEventListener('pagehide', () => { save(); addEventListener('webglcontextlost', e => e.stopImmediatePropagation(), true); /* given, not taken: the page's own handler is not to count it */ gl()?.getExtension('WEBGL_lose_context')?.loseContext(); });
  addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
}

// The offline copy. A new version waits until `button` is tapped, or the next launch. ?sw=1 turns it on without https, for tests.
// onTap: called when it is tapped; the page opens again a moment later. The button says which release runs and which one is ready.
// The name of the waiting one stands in its own kept copy of the page (sw.js): the network would give the page of the version in charge.
const NAMED = /RELEASE = 'release ([\w.]+)/, ready = async () => { const now = NAMED.exec(`RELEASE = '${window.RELEASE || ''}`)?.[1]; let next = ''; try { for (const k of await caches.keys()) if (k.startsWith('wave-lab-')) { const r = await (await caches.open(k)).match('play.html'), m = r && NAMED.exec(await r.text()); if (m && m[1] !== now) next = m[1]; } } catch { /* no store */ } return { now, next }; };
export function fresh(button: HTMLElement, save: () => void, onTap = () => {}) {
  const q = new URLSearchParams(location.search); if (!('serviceWorker' in navigator) || location.protocol !== 'https:' && !q.has('sw') || q.has('hold')) return;
  let had = !!navigator.serviceWorker.controller, gone = false, tapped = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if ((had || tapped) && !gone) { gone = true; save(); location.reload(); } had = true; }); // had: a version is in charge, so the next change is an update
  const loaded = new Promise<void>(ok => { const box = document.getElementById('loading'), t0 = Date.now(), t = setInterval(() => { if (!box || box.hidden || Date.now() - t0 > 120000) { clearInterval(t); ok(); } }, 500); }); // to look for a new version is to fetch all of it: not while this one loads
  loaded.then(() => navigator.serviceWorker.register('sw.js')).then(r => {
    const offer = async () => { const { now, next } = await ready(); if (next) button.textContent = now ? `New release ready: ${now}\u00a0\u2192\u00a0${next}` : `New release ready: ${next}`; button.hidden = false; button.onclick = () => { tapped = true; onTap(); if (r.waiting) r.waiting.postMessage('update'); else location.reload(); }; }; if (r.waiting && had) offer();
    const watch = (w: ServiceWorker | null) => w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(); }); watch(r.installing); r.addEventListener('updatefound', () => watch(r.installing)); if (had) r.update().catch(() => {}); // asked for at once: a browser may take its time
    document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); });
  }).catch(e => console.warn('offline copy unavailable', e));
}
