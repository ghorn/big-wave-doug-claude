// The bar of a replay: back, hold, the time to drag, the view, how fast. The same for a surfer (after.js) and for a boat (src/craft/page.js). It knows neither the ride nor the sea: it is told the time and says what is asked for. Its look is in replaybar.css.
//   const bar = createReplayBar({ root, cameras, keys, on, last, keep, pace, onView, onSeek, onBack })      bar.el is to be put into a box of the class after; it is seen while the data-state of that box is replay
//     cameras: { key: name }; keys(): those there are now; on(): is a replay on?; last: one more button at the end; keep(): what the list of the views should not cover, as in viewlist.js; pace(): the speed it begins with
//     onView(k): seen from there; also called by open(). onSeek(t): the player drags it there. onBack(): it is over
//   bar.open(k, text) begins, text stands over it;  each picture: bar.seen(t, a, b), its time, start and end;  bar.held: it stands still, a thumb is on the bar or he stopped it;  bar.pace: one of PACES;  bar.seek(t): somebody else drags through time (atwork.js);  bar.drop(): no thumb is on it any more;  bar.close(): the list of the views rolls up
import { icon } from './icons.js'; import { createViewList, picture } from './viewlist.js';
import type { Keep } from './viewlist.js';
export const PACES = [1, 0.75, 0.5, 0.25, 0.1];
export interface BarAsks { root: HTMLElement; cameras: Record<string, string>; keys?: () => string[]; on: () => boolean; last?: HTMLElement; keep?: () => Keep[]; pace?: () => number; onView(k: string): void; onSeek?: (t: number) => void; onBack(): void }
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, o: Partial<HTMLElementTagNameMap[K]> = {}, ...kids: (Node | string)[]): HTMLElementTagNameMap[K] => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };
const button = (name: string, text: string, fn: (() => void) | null, cls = name) => el('button', { type: 'button', className: cls, onclick: fn }, text);

export function createReplayBar({ root, cameras, keys = () => Object.keys(cameras), on, last, keep, pace, onView, onSeek, onBack }: BarAsks) {
  let camera = Object.keys(cameras)[0], held = false, drag = false, speed = 1;
  const stop = button('stop', '', () => onBack()), pick = button('pick', '', null, 'cam'), hold = button('hold', '', () => still(!held)), slide = el('input', { type: 'range', step: '0.02' }), clock = el('output'), says = el('p', { className: 'says', hidden: true });
  const paces = PACES.map(p => { const b = button('pace', p + '\u00d7', () => setPace(p)); b.dataset.pace = String(p); b.setAttribute('aria-label', p + ' times the speed'); return b; });
  slide.setAttribute('aria-label', 'Time in the replay'); hold.append(el('i')); hold.insertAdjacentHTML('beforeend', icon('same')); stop.innerHTML = icon('back'); stop.setAttribute('aria-label', 'Back'); /* as on every other page */
  const bar = el('div', { className: 'bar' }, says, stop, el('div', { className: 'time' }, hold, slide, clock), pick, el('div', { className: 'views paces' }, ...paces), ...last ? [last] : []); bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Replay');
  // The cameras: the same list as in the ride
  const views = createViewList(root, { button: pick, keys, name: k => cameras[k], now: () => camera, choose: k => view(k), may: on, bar, keep: () => { const r = bar.getBoundingClientRect(); return [{ cost: 60, box: [r.left, r.top, r.right, r.bottom] }, ...(keep?.() || [])]; } });
  const view = (k: string) => { camera = k; pick.innerHTML = picture(k); pick.append(el('span', {}, cameras[k] || k)); pick.setAttribute('aria-label', 'View: ' + (cameras[k] || k)); onView(k); }, setPace = (p: number) => { speed = p; for (const b of paces) b.setAttribute('aria-pressed', String(+b.dataset.pace! === p)); };
  const ends = () => +slide.value >= +slide.max - 0.05, still = (to: boolean) => { if (held && !to && ends()) onSeek?.(+slide.min); held = to; hold.setAttribute('aria-label', to ? 'Go on' : 'Hold'); hold.classList.toggle('on', to); };
  const drop = () => { if (!drag) return; drag = false; if (ends()) still(true); }; // let go at the very end it stays there, or it would be over at once
  slide.addEventListener('pointerdown', () => { drag = true; }); for (const n of ['pointerup', 'pointercancel', 'touchend', 'touchcancel', 'change', 'blur']) slide.addEventListener(n, drop);
  slide.addEventListener('input', () => { if (!on()) return; if (!drag) still(true); /* by key, step by step */ onSeek?.(+slide.value); });
  return {
    el: bar, get camera() { return camera; }, get held() { return held || drag; }, get pace() { return speed; }, close: () => views.close(), drop() { drag = false; },
    open(k = camera, text = '') { says.textContent = text; says.hidden = !text; still(false); setPace(pace?.() || 1); stop.focus({ preventScroll: true }); view(k); },
    seek(t: number) { if (!on()) return; still(true); onSeek?.(t); },
    seen(t: number, a: number, b: number) {
      if (t >= b && !held && !drag) still(true); const end = held && t >= b - 0.05; if (end !== hold.classList.contains('atend')) { hold.classList.toggle('atend', end); hold.setAttribute('aria-label', end ? 'From the start' : held ? 'Go on' : 'Hold'); }
      if (slide.min !== String(a)) slide.min = String(a); if (slide.max !== String(b)) slide.max = String(b); const s = Math.min(t, b); if (!drag && Math.abs(+slide.value - s) > 0.015) slide.value = String(s);
      const text = (s - a).toFixed(1) + ' s'; if (clock.value !== text) { clock.value = text; slide.setAttribute('aria-valuetext', text + ' of ' + (b - a).toFixed(1)); }
    },
  };
}
