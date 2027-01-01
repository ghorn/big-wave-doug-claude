// Which law of steering he rides by, chosen in the middle of a ride: a button with its name beside the clock (slowmo.js). A tap opens the list of all of them, each with what the thumb means; a tap chooses one and closes the list. The button again cycles through the offered laws. Touching the water or steering confirms. While it is open the ride goes on very slowly (slowmenu.js). Names and lines: src/ride/laws.js.
//   const laws = createLaws(button, { body, now: () => id, put(id), may(), extras });     extras: switches available with each law.     laws.open; laws.shut(); laws.show(): after it was changed elsewhere, or the board
import { LAWS } from '../ride/laws.js'; import { lawOf } from '../input/asks.js'; import { beside, press } from './slowmenu.js';

const responses = [
  ['stock', 'Stock', 'Stock response', 'Quicker near centre, slower past it.'],
  ['smooth', 'Smooth', 'Smooth centre', 'Ease into the slower response.'],
  ['steady', 'Steady', 'Steady response', 'Keep the quick response all the way.']
];
export function responseRow(option, confirm) {
  const box = document.createElement('div'), label = document.createElement('b'),
    choices = document.createElement('div'), hint = document.createElement('small');
  box.className='bite-response'; box.hidden=true;
  box.setAttribute('role','group'); box.setAttribute('aria-label','Bite response');
  label.textContent='Bite response';
  const buttons=responses.map(([id,title,name,note])=>{
    const b=document.createElement('button');
    b.type='button';b.textContent=title;b.dataset.response=id;
    b.setAttribute('aria-label',name);
    press(b,()=>{
      if (box.hidden || !option.visible() || option.disabled()) return;
      option.choose(id);
      confirm?.();
    });
    choices.append(b);
    return {b,id,note};
  });
  box.append(label,choices,hint);
  return {box,show:(available=true)=>{
    box.hidden=!available || !option.visible();
    if (box.hidden) return;
    const active=option.response();
    for(const {id,b,note} of buttons){
      b.disabled=option.disabled();
      b.setAttribute('aria-pressed',String(id===active));
      if(id===active && hint.textContent!==note)hint.textContent=note;
    }
  }};
}
export function createLaws(button, { body, now, put, riderCircle = () => false, may = () => true, offers = () => true, extras = [], pad }) {
  let open = false; const list = document.createElement('div'), items = LAWS.map(l => { const b = document.createElement('button'), n = document.createElement('b'), s = document.createElement('small'); b.type = 'button'; b.dataset.law = l.id; n.textContent = l.name; s.textContent = l.says; b.append(n, s); press(b, () => { if (!open) return; if (now() !== l.id) put(l.id); show(); shut(); }); return b; }); list.className = 'viewlist lawlist'; list.hidden = true; list.dataset.noRide = ''; list.setAttribute('role', 'group'); list.setAttribute('aria-label', 'Steering'); list.append(...items);
  // Switches have their own state, outside the cycle of steering schemes.
  const toggles = extras.map(extra => {
    if ('response' in extra) {
      const row = responseRow(extra, () => { show(); shut(); });
      list.append(row.box);
      return () => row.show();
    }
    const b = document.createElement('button'), title = document.createElement('b');
    const line = document.createElement('small');
    b.type = 'button';
    b.className = 'also';
    b.setAttribute('aria-label', extra.name);
    line.textContent = extra.says;
    b.append(title, line);
    press(b, () => {
      if (!open || extra.disabled?.()) return;
      extra.turn();
      show();
      shut();
    });
    list.append(b);
    return () => {
      const on = extra.on();
      b.hidden = extra.visible?.() === false;
      b.disabled = !!extra.disabled?.();
      b.setAttribute('aria-pressed', String(on));
      title.textContent = extra.name + ' · ' + (extra.state?.(on) ?? (on ? 'on' : 'off'));
    };
  });
  body.append(list); button.setAttribute('aria-haspopup', 'true');
  const show = () => { const l = lawOf(now()); button.hidden = !l; if (!l) { shut(); return; } const trial = riderCircle(), name = trial && l.id === 'curve' ? 'Curve B' : l.name;
    const says = 'Rider speed. Slower means a tighter circle. Light load limits lean.';
    if (button.textContent !== name) button.textContent = name;
    button.setAttribute('aria-label', `Steering: ${name}. ${trial && l.id==='curve' ? says : l.says}. Tap to choose`);
    const item = items.find(b=>b.dataset.law==='curve');
    if (item.firstElementChild.textContent !== (trial ? 'Curve B' : 'Curve')) {
      item.firstElementChild.textContent = trial ? 'Curve B' : 'Curve';
      item.lastElementChild.textContent = trial ? says : lawOf('curve').says;
    }
    for (const b of items) { b.setAttribute('aria-pressed', b.dataset.law === l.id); b.hidden = !offers(b.dataset.law); }
    for (const update of toggles) update();
  }, shut = () => { if (!open && list.hidden) return; open = false; list.classList.remove('on'); list.hidden = true; button.setAttribute('aria-expanded', false); };
  // Beside the button, or, where too little room is there, over or under it; never in a notch. Not by a transform: the unrolling has one of its own, and it flew in from the corner
  const put_ = () => {
    const B = button.getBoundingClientRect(), c = getComputedStyle(list);
    const side = v => Math.max(8,parseFloat(v) || 0);
    const t = side(c.scrollMarginTop), bottom = innerHeight - side(c.scrollMarginBottom);
    const l = side(c.scrollMarginLeft), r = innerWidth - side(c.scrollMarginRight);
    const west = B.left + B.right > innerWidth;
    const room = west ? B.left - 10 - l : r - B.right - 10, by = room >= 230;
    // Keep the cycle button out of the scrolling list, including on a short
    // phone with the control beside the clock and all trial switches enabled.
    const above = B.top - 10 - t, below = bottom - B.bottom - 10;
    list.style.maxWidth = Math.floor(by ? room : r - l) + 'px';
    list.style.maxHeight = Math.floor(by ? bottom-t : Math.max(above,below)) + 'px';
    const w = list.offsetWidth, h = list.offsetHeight;
    const x = !by ? (innerWidth - w) / 2 : west ? B.left - w - 10 : B.right + 10;
    const y = by ? B.top + (B.height - h)/2 : above >= h ? B.top - h - 10 : B.bottom + 10;
    list.style.left = Math.round(Math.max(l,Math.min(r-w,x)))+'px';
    list.style.top = Math.round(Math.max(t,Math.min(bottom-h,y)))+'px';
    list.classList.add('on');
  };
  const reveal = () => items.find(b => b.dataset.law === now())?.scrollIntoView({block:'nearest', inline:'nearest'});
  const unroll = () => { if (!may()) return; shut(); show(); open = true; list.hidden = false; button.setAttribute('aria-expanded', true); put_(); reveal(); };
  press(button, () => {
    if (!open) return unroll();
    if (!may()) return;
    const available = LAWS.filter(l => offers(l.id));
    if (!available.length) return;
    const law = available[(available.findIndex(l => l.id === now()) + 1) % available.length];
    if (law.id !== now()) put(law.id);
    show();
    put_(); reveal();
  }); beside({ open: () => open, mine: e => list.contains(e) || button.contains(e), pad, close: shut });
  show(); return { get open() { return open; }, shut, show };
}
