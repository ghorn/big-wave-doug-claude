// Which law of steering he rides by, chosen in the middle of a ride: a button with its name beside the clock (slowmo.js). A tap opens the list of all of them, each with what the thumb means; a tap chooses one and closes the list. The button again cycles through the offered laws. Touching the water or steering confirms. While it is open the ride goes on very slowly (slowmenu.js). Names and lines: src/ride/laws.js.
//   const laws = createLaws(button, { body, now: () => id, put(id), may(), extra });     extra: a choice that goes with every law, the last line of the list.     laws.open; laws.shut(); laws.show(): after it was changed elsewhere, or the board
import { LAWS } from '../ride/laws.js'; import { lawOf } from '../input/asks.js'; import { beside, press } from './slowmenu.js';
export function createLaws(button, { body, now, put, riderCircle = () => false, may = () => true, offers = () => true, extra, pad }) {
  let open = false; const list = document.createElement('div'), items = LAWS.map(l => { const b = document.createElement('button'), n = document.createElement('b'), s = document.createElement('small'); b.type = 'button'; b.dataset.law = l.id; n.textContent = l.name; s.textContent = l.says; b.append(n, s); press(b, () => { if (!open) return; if (now() !== l.id) put(l.id); show(); shut(); }); return b; }); list.className = 'viewlist lawlist'; list.hidden = true; list.dataset.noRide = ''; list.setAttribute('role', 'group'); list.setAttribute('aria-label', 'Steering'); list.append(...items); const also = extra && document.createElement('button'), state = document.createElement('b'); if (extra && also) { const s = document.createElement('small'); also.type = 'button'; also.className = 'also'; /* not one more law: a switch of its own under a line */ s.textContent = extra.says; also.append(state, s); press(also, () => { if (!open) return; extra.turn(); show(); shut(); }); list.append(also); } body.append(list); button.setAttribute('aria-haspopup', 'true');
  const show = () => { const l = lawOf(now()); button.hidden = !l; if (!l) { shut(); return; } const trial = riderCircle(), name = trial && l.id === 'curve' ? 'Curve B' : l.name;
    const says = 'Rider speed. Slower means a tighter circle. Light load limits lean.';
    if (button.textContent !== name) button.textContent = name;
    button.setAttribute('aria-label', `Steering: ${name}. ${trial && l.id==='curve' ? says : l.says}. Tap to choose`);
    const item = items.find(b=>b.dataset.law==='curve');
    if (item.firstElementChild.textContent !== (trial ? 'Curve B' : 'Curve')) {
      item.firstElementChild.textContent = trial ? 'Curve B' : 'Curve';
      item.lastElementChild.textContent = trial ? says : lawOf('curve').says;
    }
    for (const b of items) { b.setAttribute('aria-pressed', b.dataset.law === l.id); b.hidden = !offers(b.dataset.law); } if (extra && also) { also.setAttribute('aria-pressed', extra.on()); state.textContent = `${extra.name}: ${extra.on() ? 'on' : 'off'}`; } }, shut = () => { if (!open && list.hidden) return; open = false; list.classList.remove('on'); list.hidden = true; button.setAttribute('aria-expanded', false); };
  // Beside the button, or, where too little room is there, over or under it; never in a notch. Not by a transform: the unrolling has one of its own, and it flew in from the corner
  const put_ = () => { const B = button.getBoundingClientRect(), c = getComputedStyle(list), W = innerWidth, H = innerHeight, side = v => Math.max(8, parseFloat(v) || 0), t = side(c.scrollMarginTop), l = side(c.scrollMarginLeft), r = W - side(c.scrollMarginRight), west = B.left + B.width / 2 > W / 2, room = west ? B.left - 10 - l : r - B.right - 10, by = room >= 230; list.style.maxWidth = Math.floor(by ? room : r - l) + 'px'; const w = list.offsetWidth, h = list.offsetHeight, x = !by ? (W - w) / 2 : west ? B.left - w - 10 : B.right + 10, y = by ? B.top + B.height / 2 - h / 2 : B.top - h - 10 >= t ? B.top - h - 10 : B.bottom + 10; list.style.left = Math.round(Math.max(l, Math.min(r - w, x))) + 'px'; list.style.top = Math.round(Math.max(t, Math.min(H - h - 8, y))) + 'px'; list.classList.add('on'); };
  const unroll = () => { if (!may()) return; shut(); show(); open = true; list.hidden = false; button.setAttribute('aria-expanded', true); put_(); };
  press(button, () => {
    if (!open) return unroll();
    if (!may()) return;
    const available = LAWS.filter(l => offers(l.id));
    if (!available.length) return;
    const law = available[(available.findIndex(l => l.id === now()) + 1) % available.length];
    if (law.id !== now()) put(law.id);
    show();
    items.find(b => b.dataset.law === law.id)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }); beside({ open: () => open, mine: e => list.contains(e) || button.contains(e), pad, close: shut });
  show(); return { get open() { return open; }, shut, show };
}
