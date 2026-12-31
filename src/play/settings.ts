// "Settings": how the game behaves. Every choice of the game that is not about the ride itself stands here, once. A tab is one page; nothing on it leads to another.
//   const settings = createSettings(root, { build: { instruments: { build(host), done() } } })     pages others fill: built when their tab is seen, taken down when it is left
//   settings.open(tab)   settings.close()     the class of the page (body.options) is looked after by main.js
import { createTabs, closeFolds } from './sheets.js';
const TABS = { controls: ['pads', 'Controls'], instruments: ['dial', 'Instruments'], picture: ['screen', 'Picture & sound'], about: ['info', 'About'] };
export function createSettings(root: HTMLElement, { build = {}, only = Object.keys(TABS) as Tab[] }: { build?: Partial<Record<Tab, Pick<Page, 'build' | 'done'>>>; only?: Tab[] /* a page that has not all of them */ } = {}) {
  let on = '' as Tab, up = false; const host = (k: Tab) => root.querySelector<HTMLElement>(`[data-host="${k}"]`)!, leave = () => { if (build[on]) { build[on]!.done?.(); host(on).replaceChildren(); } on = '' as Tab; }, fill = (k: Tab) => { leave(); on = k; if (build[on]) build[on]!.build(host(on)); };
  const tabs = createTabs(root, Object.fromEntries(only.map(k => [k, TABS[k]])) as Record<Tab, string[]>, { onTab: k => { if (up) fill(k); } }); tabs.go(only[0]);
  return { get tab() { return up ? tabs.on : ''; }, open(k = tabs.on) { up = true; if (k === tabs.on) fill(k); else tabs.go(k); }, close() { if (!up) return; closeFolds(root); leave(); up = false; } };
}
type Page = import('./sheets.js').Page;
type Tab = keyof typeof TABS;
