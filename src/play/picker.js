// The button View in the ride: viewlist.js, with the views of the craft he rides; while the list is open he rides on very slowly (slowmenu.js). And the fingers of the free view, as long as there is one: one beside the pads turns it, two bring it nearer or further; a mouse drags with either button, its wheel zooms.
//   createPicker(root, { camera, stage, said, button, tell, places, keys, choose, may, keep })     said: tells a screen reader the name of the new view. keys(): the views offered now, in order. choose(name): take this camera. may(): may it be opened now? places(): the pads, { x, y, r } each. keep(): what the list should not cover
import * as cameras from './camera.js'; import { createViewList } from './viewlist.js';
import { REACH } from '../input/touch.js';
const START = 10; // how far a finger goes before it turns the view, px
// What is offered: camera.js says it for a craft and a water; one that does not offers all it has.
export const offers = o => cameras.viewsFor?.(o) || Object.keys(cameras.VIEWS);
export function createPicker(root, { camera, stage, said, button, tell = s => s, places = () => ({}), drawn, keys = () => offers({}), choose, may, keep }) {
  const on = (x, y, more) => { const S = stage.getBoundingClientRect(); return Object.values(places() || {}).some(p => p?.r && Math.hypot(x - S.left - p.x, y - S.top - p.y) < p.r + more); }; // on a pad, or so near that it takes the thumb (touch.js)
  const name = k => tell(cameras.VIEWS[k] || k), list = createViewList(root, { id: 'views', button, keys, name, now: () => camera.name, choose: k => { choose(k); said.textContent = name(k); }, may, keep, drawn, stays: true, pad: (x, y) => on(x, y, REACH), bar: button.parentNode });
  // ---- the free view ----
  const F = new Map(), pad = (x, y) => Object.values(places() || {}).some(p => p?.r && Math.hypot(x - p.x, y - p.y) < p.r * 1.25), spread = () => { const [a, b] = [...F.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
  stage.addEventListener('pointerdown', e => { if (camera.name !== 'free' || e.target !== stage && e.target.closest?.('button') || F.size > 1) return; const r = stage.getBoundingClientRect(); if (pad(e.clientX - r.left, e.clientY - r.top)) return; F.set(e.pointerId, { x: e.clientX, y: e.clientY, on: false }); });
  addEventListener('pointermove', e => { const p = F.get(e.pointerId); if (!p) return; if (camera.name !== 'free') return F.clear(); const dx = e.clientX - p.x, dy = e.clientY - p.y; if (!p.on && F.size < 2) { if (Math.hypot(dx, dy) < START) return; p.on = true; p.x = e.clientX; p.y = e.clientY; return; } const was = F.size > 1 && spread(), k = Math.PI / Math.min(innerWidth, innerHeight) / F.size; p.x = e.clientX; p.y = e.clientY; if (was) camera.views.zoom(was / spread()); camera.views.turn(dx * k, dy * k); });
  for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => F.delete(e.pointerId)); stage.addEventListener('wheel', e => { if (camera.name !== 'free') return; e.preventDefault(); camera.views.zoom(Math.exp(e.deltaY * 0.0012)); }, { passive: false });
  return { list, step: list.step, close: list.close, get open() { return !!list.mode; } };
}
