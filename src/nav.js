// The way between the two pages, the wave lab (index.html) and the game (play.html), and what both need to live as one installed app. No imports.
//
// The bare address and the home-screen icon open the game: index.html passes on to play.html unless it is asked for the lab (#lab, or ?break= and the like).
// From the game to the lab is a step forward, so that Back leads to the main menu. The button there goes the same step back, and adds none; from a link straight into the lab it takes the lab's place.
export const go = to => { if (to === 'lab') location.assign('./#lab'); else if (history.length > 1 && /\/play\.html$/.test(document.referrer.split(/[?#]/)[0]) && document.referrer.startsWith(location.origin)) history.back(); else location.replace('play.html'); };
// The same, but without a network only if the other page is kept on the device: otherwise he would stand on the browser's own error page, and an app on the home screen has no way back from there.
// wait: the one of loading.js; it says so, and tries again as soon as the line is back. may(): is he still where he asked for it?
export async function cross(to, wait, may = () => true) {
  if (!navigator.onLine) { const what = to === 'play' ? 'the game' : 'the Wave Lab', w = wait(`Opening ${what}`); try { await w.trying('it', what, async ({ signal }) => { const r = await fetch(to === 'play' ? 'play.html' : 'index.html', { signal }); if (!r.ok) throw new Error('HTTP ' + r.status); }, { text: `Opening ${what}` }); } catch { return; } finally { w.finish(); } if (!may()) return; }
  go(to);
}

// In the lab: the way to the game's main menu, a plain link until this runs
export const toGame = (link, wait) => { link.onclick = e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); cross('play', wait); }; };

// Save when the page is left, and give its graphics memory back: the browser may keep a page it has left, and two of these are too much for a phone. Coming back to such a page starts it afresh.
export function parting(save, gl) {
  addEventListener('pagehide', () => { save(); addEventListener('webglcontextlost', e => e.stopImmediatePropagation(), true); /* given, not taken: the page's own handler is not to count it */ gl()?.getExtension('WEBGL_lose_context')?.loseContext(); });
  addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
}

// An installed Play or Lab page starts discovery in its inline loader.
// First visits defer installing the offline copy until the game is ready.
export function fresh(button, save, onTap = () => {}) {
  const q = new URLSearchParams(location.search), sw = navigator.serviceWorker;
  if (!sw || location.protocol !== 'https:' && !q.has('sw') || q.has('hold')) return;
  const net = window.stuck;
  if (net) net.save = save;
  else {
    // Craft has no inline loader. A first claim needs no reload.
    let controlled = !!sw.controller, changing = false;
    const renew = () => {
      if (changing) return;
      changing = true;
      try { save(); } finally { location.reload(); }
    };
    sw.addEventListener('controllerchange', () => { if (controlled) renew(); controlled = true; });
    sw.addEventListener('message', e => { if (e.data === 'renew?') { e.ports[0]?.postMessage('yes'); renew(); } });
  }
  const afterLoad = () => new Promise(ok => {
    const box = document.getElementById('loading'), start = Date.now();
    if (!box || box.hidden) return ok();
    const t = setInterval(() => {
      if (box.hidden || Date.now() - start > 120000) { clearInterval(t); ok(); }
    }, 500);
  });
  const connect = async () => {
    const existing = net?.check ? await net.check : sw.controller ? await sw.getRegistration() : null;
    if (existing && !net?.check) {
      if (existing.waiting) existing.waiting.postMessage('update');
      else if (!existing.installing) existing.update().catch(() => {});
    }
    if (!existing) await afterLoad();
    const reg = existing || await sw.register('sw.js');
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && !reg.installing) reg.update().catch(() => {});
    });
  };
  void connect().catch(e => console.warn('offline copy unavailable', e));
}
