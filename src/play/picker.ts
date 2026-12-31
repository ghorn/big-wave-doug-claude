// The button View in the ride: viewlist.js, with the views of the craft he rides; while the list is open he rides on very slowly (slowmenu.js). And the fingers of the free view, as long as there is one: one beside the pads turns it, two bring it nearer or further; a mouse drags with either button, its wheel zooms.
//   createPicker(root, { camera, stage, said, button, tell, called, places, onPad, keys, choose, may })     camera: { name, views: { turn, zoom } }, that of the game or of craft.html (craft/view.js). called(name): what a view is called. onPad: createLists().onPad.     said: tells a screen reader the name of the new view. keys(): the views offered now, in order. choose(name): take this camera. may(): may it be opened now? places(): the pads, { x, y, r } each.
import { createViewList } from './viewlist.js';
import type { Places } from './slowmenu.js';
const START = 10; // how far a finger goes before it turns the view, px
export function createPicker(root: HTMLElement, { camera, stage, said, button, tell = s => s, called, places = () => ({}), onPad, keys, choose, may }: Asked) {
  const name = (k: string) => tell(called(k)), list = createViewList(root, { id: 'views', button, keys, name, now: () => camera.name, choose: k => { choose(k); said.textContent = name(k); }, may, stays: true, pad: onPad });
  // ---- the free view ----
  const F = new Map<number, Finger>(), pad = (x: number, y: number) => Object.values(places() || {}).some(p => p?.r && Math.hypot(x - p.x, y - p.y) < p.r * 1.25), spread = () => { const [a, b] = [...F.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
  stage.addEventListener('pointerdown', (e: PointerEvent & { target: Element }) => { if (camera.name !== 'free' || e.target !== stage && e.target.closest?.('button') || F.size > 1) return; const r = stage.getBoundingClientRect(); if (pad(e.clientX - r.left, e.clientY - r.top)) return; F.set(e.pointerId, { x: e.clientX, y: e.clientY, on: false }); });
  addEventListener('pointermove', e => { const p = F.get(e.pointerId); if (!p) return; if (camera.name !== 'free') return F.clear(); const dx = e.clientX - p.x, dy = e.clientY - p.y; if (!p.on && F.size < 2) { if (Math.hypot(dx, dy) < START) return; p.on = true; p.x = e.clientX; p.y = e.clientY; return; } const was = F.size > 1 && spread(), k = Math.PI / Math.min(innerWidth, innerHeight) / F.size; p.x = e.clientX; p.y = e.clientY; if (was) camera.views.zoom(was / spread()); camera.views.turn(dx * k, dy * k); });
  for (const k of ['pointerup', 'pointercancel'] as ('pointerup' | 'pointercancel')[]) addEventListener(k, e => F.delete(e.pointerId)); stage.addEventListener('wheel', e => { if (camera.name !== 'free') return; e.preventDefault(); camera.views.zoom(Math.exp(e.deltaY * 0.0012)); }, { passive: false });
  return { list, step: list.step, close: list.close, shut: list.close, get open() { return !!list.mode; } };
}
type Ticked = HTMLButtonElement & { setAttribute(name: string, value: unknown): void };
interface Views { turn(x: number, y: number): void; zoom(by: number): void }
interface Asked { camera: { name: string; views: Views }; stage: Stage; said: { textContent: string | null }; button: HTMLElement; tell?: (text: string) => string; called(name: string): string; places?: () => Places; onPad(x: number, y: number): boolean; choose(name: string): void; may(): boolean; keys(): string[]; }
type Stage = HTMLElement & { addEventListener(type: 'pointerdown', f: (e: PointerEvent & { target: Element }) => void): void };
interface Finger { x: number; y: number; on: boolean }
