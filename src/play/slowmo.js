// Slow motion, in the middle of a ride: to save him when it gets wild. The button in the column of View and Pause. A tap opens the speeds and time runs at a tenth at once (slowmenu.js), as with the views; a tap on a speed previews it while the list stays open. The clock again cycles through the list. Tap the selected speed or the water to confirm. What he chose stays, ride after ride: it is the same value as "Speed of the game" in the settings. T on the keyboard goes to the speed chosen last and back, without the list.
// Only the clock of the page runs slower: the steps of the ride are the same, so nothing in the water or in him changes, there is only more time for the thumb.
//   const slowmo = createSlowmo(button, { body, set: () => pick.pace, put(p), last, onLast(p), may() });     slowmo.pace: the speed chosen; slowmo.open; put: keeps what was chosen; slowmo.fresh(): a new ride, the list shuts; slowmo.show(): after the setting has changed
import { beside, press } from './slowmenu.js'; import { dock, column } from './viewlist.js';
export const SLOWER = [0.1, 0.25, 0.5, 0.75];
export const next = (now, last) => now < 1 ? 1 : SLOWER.includes(last) ? last : 0.25;
const FACE = { 0.75: '\u00be', 0.5: '\u00bd', 0.25: '\u00bc', 0.1: '.1' };
export function createSlowmo(button, { body, set, put, last = 0.25, onLast = () => {}, may = () => true, pad }) {
  const speeds = [...SLOWER, 1];
  let open = false; const list = document.createElement('div'), pace = () => set(), items = speeds.map(p => { const b = document.createElement('button'); b.type = 'button'; b.textContent = p + '\u00d7'; b.dataset.pace = p; press(b, () => { if (!open) return; if (pace() === p) shut(); else choose(p); }); return b; }); list.className = 'viewlist slowlist'; list.hidden = true; list.dataset.noRide = ''; list.setAttribute('role', 'group'); list.setAttribute('aria-label', 'Speed of time'); list.append(...items); body.append(list);
  // Keep the original touch target until touchend. Replacing the SVG in
  // pointerup detaches the target and a synthesized click closes the menu.
  let shown = NaN;
  const show = () => { const p = pace(); if (p === shown) return; shown = p; button.classList.toggle('lit', p < 1); button.innerHTML = p < 1 ? `<b>${FACE[p] || p}<i>\u00d7</i></b>` : '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4.200a8 8 0 1 0 0 16a8 8 0 0 0 0-16zM12 8v4.500l3 1.800M9.500 1.800h5"/></svg>'; button.setAttribute('aria-pressed', p < 1); button.setAttribute('aria-label', p < 1 ? `Slow motion, ${p} times the speed. Tap to choose` : 'Slow motion. Tap to choose'); for (const b of items) b.setAttribute('aria-pressed', +b.dataset.pace === p); };
  const choose = p => { put(p); if (p < 1) onLast(last = p); show(); }, shut = () => { open = false; button.setAttribute('aria-expanded', false); list.classList.remove('on'); list.hidden = true; };
  const unroll = () => { if (!may()) return; choose(speeds[0]); open = true; list.hidden = false; button.setAttribute('aria-expanded', true); const p = dock({ W: innerWidth, H: innerHeight, b: column(button), w: Math.ceil(list.offsetWidth), h: Math.ceil(list.offsetHeight) }); list.style.left = p.x + 'px'; list.style.top = p.y + 'px'; list.classList.add('on'); };
  const tap = () => { if (!may()) return; shut(); choose(next(pace(), last)); }; press(button, () => {
    if (!open) return unroll();
    if (may()) choose(speeds[(speeds.indexOf(pace()) + 1) % speeds.length]);
  }); button.setAttribute('aria-haspopup', 'true'); for (const e of [button, list]) e.addEventListener('contextmenu', e => e.preventDefault()); beside({ open: () => open, mine: e => list.contains(e) || button.contains(e), pad, close: shut });
  show(); return { previewsSpeed: true, get pace() { return pace(); }, get open() { return open; }, tap, choose, shut, show, fresh() { shut(); show(); } };
}
