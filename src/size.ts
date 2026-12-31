// How large the page is, asked in one place. An iPhone that brings an app back can lay the page out with the size from before, short by the status bar, or turned, put it right some hundred ms later and send no 'resize'. So the size is asked again whenever the page may have come back, and a few times after that; if it is another one than all have been told, they get the 'resize' the browser kept to itself. Nobody else has to know.
//   const S = watchSize(more)     once, before anybody else listens to 'resize'. more(S): sets what follows from the size, before the others hear of it
//   S.w, S.h: the box that position: fixed; inset: 0 fills, in CSS pixels, which is what everything on the page is laid out in; S.ask()
export const AGAIN = [60, 150, 300, 500, 750, 1000, 1500, 2500]; // ms after it came back
export interface Size { w: number; h: number; ask(): void }
export function watchSize(more: (S: Size) => void = () => {}, win = window) {
  const doc = win.document, box = doc.createElement('div'); box.style.cssText = 'position:fixed;inset:0;visibility:hidden;pointer-events:none;z-index:-1;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'; box.setAttribute('aria-hidden', 'true'); doc.body.append(box);
  const S = { w: 0, h: 0, ask }, typing = () => /^(TEXTAREA|SELECT)$/.test(doc.activeElement?.tagName as string) || doc.activeElement?.matches?.('input:not([type=range], [type=checkbox], [type=radio], [type=button])'); let told = '', timers: number[] = [];
  const look = () => { const r = box.getBoundingClientRect(), s = win.getComputedStyle(box); S.w = r.width; S.h = r.height; const now = [S.w, S.h, win.innerWidth, win.innerHeight, win.devicePixelRatio, s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft].join(); if (now === told) return false; told = now; more(S); return true; };
  // Nothing here scrolls as a whole: what a keyboard or a pull has left behind goes back to 0. Not while he types or has zoomed in.
  const home = () => { if (typing() || win.visualViewport?.scale! > 1.01) return; const D = doc.documentElement, B = doc.body; if (win.scrollX || win.scrollY) win.scrollTo(0, 0); for (const e of [D, B]) { if (e.scrollTop) e.scrollTop = 0; if (e.scrollLeft) e.scrollLeft = 0; } };
  function ask() { if (doc.hidden) return; home(); if (look()) win.dispatchEvent(new Event('resize')); }
  const back = () => { for (const t of timers) win.clearTimeout(t); ask(); timers = AGAIN.map(ms => win.setTimeout(ask, ms)); };
  win.addEventListener('resize', e => { look(); if (e.isTrusted) back(); }, true); for (const k of ['orientationchange', 'pageshow', 'focus']) win.addEventListener(k, back); doc.addEventListener('visibilitychange', () => { if (!doc.hidden) back(); });
  win.visualViewport?.addEventListener('resize', back); win.visualViewport?.addEventListener('scroll', ask); win.addEventListener('scroll', ask); if (win.ResizeObserver) new win.ResizeObserver(ask).observe(box); // its first word comes at once
  look(); return S;
}
