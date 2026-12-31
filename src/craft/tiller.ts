// The tiller of a sailing boat once the thumb is gone: it stays at the angle it had, or, if the player wants that, whoever sails holds the course with it. The choice, the arrow keys, and the sign on the pad that shows where it stands.
//   steers(end, keys, boat, dt)   the arrow keys move the tiller for as long as they are held, both together bring it to the middle; a thumb is left as it is
import type { Craft } from './run.js';
type End = { on: boolean; x: number; y: number };
export const KEY = { fast: 1.5 }; // of full rudder per second that a held key moves the tiller, once its thumb on the pad is at the rim: it starts gently, and with Shift it is half [chosen]
export function steers(end: End, keys: Set<string>, asks: number, dt: number): End { const L = keys.has('ArrowLeft'), R = keys.has('ArrowRight'); if (!L && !R) return { ...end, on: false, x: 0 }; const x = L && R ? asks - Math.sign(asks) * Math.min(Math.abs(asks), KEY.fast * dt) : Math.max(-1, Math.min(1, asks + end.x * KEY.fast * dt)); return { ...end, on: true, x }; }
const KEPT = 'craft.tiller', WORDS = ['Stays put', 'Holds course'];
// A button for the pause page. course: 0 it stays, 1 the course is held
export function createTillerChoice(box: HTMLElement) {
  const b = box.appendChild(document.createElement('button')), n = b.appendChild(document.createElement('span')), w = b.appendChild(document.createElement('b')), o = { course: 0 }; b.className = 'btn'; b.type = 'button'; b.id = 'tiller'; n.textContent = 'Tiller'; try { o.course = localStorage.getItem(KEPT) === 'course' ? 1 : 0; } catch { /* private browsing */ }
  const says = () => { w.textContent = WORDS[o.course]; b.setAttribute('aria-label', `Tiller when the thumb lets go: ${w.textContent}. Tap to change`); }; says(); b.onclick = () => { o.course = 1 - o.course; says(); try { localStorage.setItem(KEPT, o.course ? 'course' : 'stays'); } catch { /* private browsing */ } }; return o;
}
// The stern seen from above, bow up, in the middle of the pad: a varnished tiller and the rudder blade about their pin, at the true angle; the dotted line is the middle. The blade points to the side she turns to
export function createTillerMark(root: HTMLElement) {
  const NS = 'http://www.w3.org/2000/svg', e = root.appendChild(document.createElementNS(NS, 'svg')), turns = document.createElementNS(NS, 'g'), add = (tag: string, at: Record<string, string | number>, to: Element = e) => { const q = to.appendChild(document.createElementNS(NS, tag)); for (const k in at) q.setAttribute(k, `${at[k]}`); return q; }, DARK = 'rgba(0,18,28,.75)';
  e.setAttribute('aria-hidden', 'true'); e.style.cssText = 'position:absolute;left:0;top:0;width:1px;height:1px;overflow:visible;pointer-events:none;fill:none';
  add('path', { d: 'M0 -58V58', stroke: 'rgba(255,255,255,.5)', 'stroke-width': 1.5, 'stroke-dasharray': '2 5' }); const STERN = 'M-31 -56C-34 -34 -31 -14 -26 -3Q0 3 26 -3C31 -14 34 -34 31 -56'; add('path', { d: STERN, fill: 'rgba(233,238,240,.12)', stroke: DARK, 'stroke-width': 5 }); add('path', { d: STERN, stroke: '#e9eef0', 'stroke-width': 2.5 }); e.appendChild(turns); // the after end of the hull
  add('path', { d: 'M-3.2 2C-5 14 -4.2 34 0 54C4.2 34 5 14 3.2 2Z', fill: '#d5dbdd', stroke: DARK, 'stroke-width': 1.5 }, turns); add('path', { d: 'M-3 0L-2.2 -44Q0 -52 2.2 -44L3 0Z', fill: '#b9702f', stroke: DARK, 'stroke-width': 1.5 }, turns); add('path', { d: 'M-.6 -4L-.4 -42', stroke: '#e6a866', 'stroke-width': 1 }, turns); add('path', { d: 'M-2.6 -36H2.6M-2.5 -39.5H2.5', stroke: '#ffc72c', 'stroke-width': 2.4 }, turns); add('circle', { r: 3.6, fill: '#2b343a', stroke: '#d5dbdd', 'stroke-width': 1.2 }, turns);
  let was = '';
  return { draw(p: { x: number; y: number; r: number } | null, angle: number, see: boolean, held: boolean) { const deg = (-angle * 180 / Math.PI).toFixed(1), k = see && p ? `${p.x} ${p.y} ${p.r} ${deg} ${held}` : ''; if (k === was) return; was = k; e.style.display = k ? '' : 'none'; if (!k) return; e.style.transform = `translate(${p!.x}px, ${p!.y}px) scale(${(p!.r / 118).toFixed(3)})`; e.style.opacity = held ? '1' : '.55'; turns.setAttribute('transform', `rotate(${deg})`); } };
}
export type Helmed = Craft & { asks: number; rudder: number; lets: boolean };
