// The keyboard on the sheets. Who works by keys is put into a sheet when it opens, and back on the button he came from when it closes: a button that goes away with its sheet would leave him at the top of the page.
// Only for keys: after a finger or the mouse nothing is focused, so that the next Space goes to the ride (main.js takes the focus away there).
//   sheets: [[is it up?, its element, the button to stand on when nothing is remembered, may be left out]], the topmost first. One without an element covers those below and has nothing to stand on. Nothing up: a ride, which needs no focus.
export function keepFocus(body: HTMLElement, sheets: Sheet[], doc: Document = document): void {
  let keys = false, top: Sheet | null = null, last: HTMLElement | null = null; const at = new Map<Sheet | null, HTMLElement>(), seen = (e: HTMLElement & { disabled?: boolean } | undefined): e is HTMLElement => !!e && e.isConnected && !e.disabled && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden', FIRST = 'button:not([disabled]),input,select,summary,a[href]';
  const look = () => {
    const now = sheets.find(([up]) => up()) || null; if (now === top) return; const above = top && now && sheets.indexOf(now) < sheets.indexOf(top); if (above && last) at.set(top, last); /* he comes back to it */ else at.delete(top); if (!top || !now) at.clear(); const back = at.get(now); top = now; last = null; if (!keys || !now?.[1]) return;
    const e = [back, now[2], ...now[1].querySelectorAll<HTMLElement>(FIRST)].find(seen); if (e) { e.focus(); last = e; } };
  addEventListener('pointerdown', () => { keys = false; }, true); addEventListener('keydown', e => { keys = true; const a = doc.activeElement; if (top && a && top[1]?.contains(a)) last = a as HTMLElement; if (e.key === 'Tab' && !top) look(); }, true);
  doc.addEventListener('focusin', e => { if (top && top[1]?.contains(e.target as Node)) last = e.target as HTMLElement; });
  new MutationObserver(look).observe(body, { attributes: true, attributeFilter: ['class', 'data-state', 'data-page'] }); look();
}
export type Sheet = [up: () => boolean, box?: HTMLElement, first?: HTMLElement];
