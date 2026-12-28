// The page of the pause sheet that changes the controls in the middle of a ride: it acts at once, and the ride goes on where it was. It knows nothing of the game or of the sheet:
//   const panel = createPanel(input, { get: () => ({ scheme, assist, swap, rise, gas }), set: change => ..., kind: () => 'surf', locked: id => false, tell: text => text });
//   pause.panel(slot, panel)   or   panel.build(element), later panel.done()
// set() gets only what was changed, e.g. { scheme: 'one' }, to be kept by the page; the input itself is changed here.
import { SCHEMES, schemesFor } from './schemes.js'; import { PRESETS, presetsFor } from './assist.js'; import { lines } from './lessons.js'; import { flies } from './schemes.js';
export function createPanel(input, { get, set, kind = () => input.kind, locked = () => false, tell = t => t, simple = false }) { // simple: only the first way to steer of each board
  let root = null; const now = () => { const g = get(), k = kind(), list = simple ? schemesFor(k).slice(0, 1) : schemesFor(k); return { ...g, k, list, scheme: list.includes(g.scheme) ? g.scheme : list[0] }; };
  const change = o => { if (o.scheme) input.use(o.scheme); if (o.assist) input.assist(o.assist); if ('swap' in o) input.swap(o.swap); if ('rise' in o || 'gas' in o) input.setup(o); set(o); draw(); };
  const draw = () => {
    if (!root) return; const doc = root.ownerDocument, G = now(), S = SCHEMES[G.scheme], at = doc.activeElement?.dataset?.set, el = (tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
    const button = (key, text, on, act, small, off) => { const b = el('button', 'btn', text); b.type = 'button'; b.dataset.set = key; b.setAttribute('aria-pressed', !!on); b.disabled = !!off; if (small) b.append(el('small', '', tell(small))); b.onclick = act; return b; };
    const group = (name, items) => { const box = el('div', 'panel-row'); box.setAttribute('role', 'group'); box.setAttribute('aria-label', name); box.append(...items); return [el('h3', '', name), box]; };
    const ways = n => G.list.filter(id => SCHEMES[id].thumbs === n), one = ways(1), two = ways(2), parts = [], at1 = S.thumbs === 1;
    if (one.length && two.length) parts.push(...group('Thumbs', [button('one', 'One thumb', at1, () => at1 || change({ scheme: one[0] })), button('two', 'Two thumbs', !at1, () => at1 && change({ scheme: two.includes(panel.two[G.k]) ? panel.two[G.k] : two[0] }))]));
    const same = ways(S.thumbs); if (!at1) panel.two[G.k] = G.scheme; if (same.length > 1) parts.push(...group('Way to steer', same.map(id => button('way-' + id, SCHEMES[id].name, id === G.scheme, () => change({ scheme: id }), SCHEMES[id].idea))));
    const teach = el('ul'); for (const t of lines(G.scheme, G.k, G)) teach.append(el('li', '', tell(t))); parts.push(teach);
    const more = [button('swap', at1 ? 'Pad on the left' : 'Swap thumbs', G.swap, () => change({ swap: !G.swap }))]; if (flies(G.k)) more.push(button('rise', G.rise ? 'Thumb up: climb' : 'Thumb down: climb, like a plane', G.rise, () => change({ rise: !G.rise }))); if (G.k === 'wing') more.push(button('gas', `Thumb up: ${G.gas ? 'more' : 'less'} pull`, G.gas, () => change({ gas: !G.gas }))); parts.push(...group('Pads', more));
    parts.push(...group('Help with balance', presetsFor(G.k === 'lie' ? 'surf' : G.k).map(a => button('help-' + a.id, a.name, a.id === G.assist, () => change({ assist: a.id }), '', locked(a.id)))), el('p', '', tell(G.k === 'lie' && G.assist === 'learn' ? 'He balances by himself' : PRESETS[G.assist]?.line || '')));
    root.replaceChildren(...parts); if (at) root.querySelector(`[data-set="${at}"]`)?.focus({ preventScroll: true });
  };
  const panel = { label: 'Controls', two: {}, get value() { const G = now(); return SCHEMES[G.scheme].name; }, build(element) { root = element; draw(); }, done() { root?.replaceChildren(); root = null; } }; return panel;
}
