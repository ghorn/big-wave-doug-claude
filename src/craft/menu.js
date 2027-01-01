// Both buttons open one native modal. The browser makes the pause sheet / ring
// inert, keeps focus in the picker and gives it back when this dialog closes.
import { groupSpots } from '../play/difficulty.js';
import { HOURS } from '../hour.js';
import { drawPads, BOATS } from '../play/boats.js';
import { earlyCard, earlySpot } from '../play/early.js';
import { dress } from '../play/icons.js';
import { airOf, outlook, RANGE, settings } from '../play/places.js';
import { RIDERS } from '../play/riders.js';
import { createSetup, picture } from '../play/setup.js';
import { WEATHER } from '../play/sky.js';
import { VEHICLES, CRAFTS } from '../play/words.js';
import { selection } from './selection.js';

export function createCraftMenu(root, current) {
  const el = id => root.querySelector('#' + id);
  const box = root.querySelector('.in');
  let pad = el('padPicture');
  let pick, built = false;
  const setup = createSetup(root, { onPictures() {
    const { boat, place } = pick.draft;
    if (boat) void drawPads(pad, el('padSides'), el('awayBox'), boat, s => s, place.open ? '' : place.use, pick.pads);
  } });
  delete document.body.dataset.step;
  dress(root);
  function card(group, key, name, pic, choose, early = false, about = '') {
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.k = key;
    if (pic) b.innerHTML = pic;
    const title = document.createElement('b'); title.textContent = name; b.append(title);
    if (about) { const text = document.createElement('small'); text.textContent = about; b.append(text); }
    b.onclick = () => { choose(key); show(); };
    el(group).append(b);
    if (early) earlyCard(b, name);
  }
  let layoutSpots;
  function build() {
    for (const p of pick.spots) card('places', p.key, p.name, picture('place-' + p.key), k => pick.spot(k), earlySpot(p), p.where);
    layoutSpots = groupSpots(el('places'));
    for (const k of pick.riders) card('riders', k, RIDERS[k].name, picture('rider-' + k), k => pick.rider(k));
    for (const [k, v] of Object.entries({ ...VEHICLES, ...CRAFTS })) if (k in VEHICLES || pick.riders.some(r => RIDERS[r].craft === k)) card('kinds', k, v.name, picture('gear-' + k), k => pick.craft(k), k === 'surffoil' || k === 'wing');
    for (const [k, v] of Object.entries(BOATS)) card('kinds', k, v.name, picture('craft-' + k), k => pick.craft(k), true);
    for (const [k, label] of [['1', 'One'], ['2', 'Two']]) card('crew', k, label, '', v => { pick.draft.crew = +v; });
    for (const [k, label] of HOURS) card('lights', k, label, picture('sky-' + k), v => { pick.draft.hour = v; });
    for (const [k, [label]] of Object.entries(WEATHER)) card('weathers', k, label, k === 'as' ? picture('place-' + pick.draft.place.key) : picture('sky-' + k), v => { pick.draft.weather = v; });
    built = true;
  }
  function mark(id, value, allow = _ => true) {
    for (const b of el(id).querySelectorAll('button')) {
      const k = b.dataset.k;
      b.setAttribute('aria-pressed', String(k === value));
      b.hidden = !allow(k);
      if (b.parentElement.classList.contains('early-card')) b.parentElement.hidden = b.hidden;
    }
  }
  function slider(id, limits, value, unit) {
    const range = el(id);
    [range.min, range.max, range.step] = limits.map(String);
    range.value = String(value);
    const say = () => { el(id + 'Out').textContent = range.value + unit; };
    range.oninput = () => { pick.draft[id] = +range.value; say(); };
    say();
  }
  function show() {
    const d = pick.draft, p = d.place, person = RIDERS[d.rider], boat = BOATS[d.boat], allowed = pick.options();
    el('leaves').textContent = [person.name, pick.name(), p.name].join(' · ');
    mark('riders', d.rider); mark('kinds', pick.selected(), k => allowed.includes(k));
    mark('places', p.key, k => pick.canVisit(pick.spots.find(s => s.key === k)));
    layoutSpots();
    mark('crew', String(d.crew)); mark('lights', d.hour); mark('weathers', d.weather);
    el('weathers').querySelector('img').dataset.pic = picture('place-' + p.key);
    el('capeBox').hidden = d.rider !== 'ella';
    el('cape').setAttribute('aria-pressed', String(d.cape));
    el('crewBox').hidden = !boat?.crew; el('padBox').hidden = !boat;
    el('boardBox').hidden = !!boat;
    if (!boat) { el('awayBox').hidden = true; delete pad.dataset.of; }
    el('review').setAttribute('aria-pressed', String(d.review === 'set'));
    el('waveReview').setAttribute('aria-pressed', String(d.review === 'sky'));
    el('waveBox').hidden = !p.made && !p.wake;
    el('seaConditions').hidden = !!p.made;
    el('sizeRow').hidden = !!p.calm || !!p.wake;
    el('sizeName').textContent = p.sea ? 'Swell' : 'Wave size';
    const wind = Number.isFinite(d.wind) || p.open ? d.wind : boat?.wind ?? NaN;
    const s = settings(p, d.size, wind, boat ? 'wing' : d.kind);
    slider('size', p.sea ? RANGE.swell : RANGE.size, p.sea ? s.swellH : s.size ?? 1, p.sea ? ' m' : '×');
    slider('wind', airOf(p), outlook(p, s).wind, ' knots');
    setup.say({ rider: person.name, gear: pick.name(), place: p.name });
    setup.made(!!p.made); setup.wear(d.rider); setup.cloak(d.cape); setup.pictures(true);
  }
  el('resetSea').onclick = () => { pick.draft.wind = pick.draft.size = NaN; show(); };
  el('review').onclick = () => { pick.draft.review = pick.draft.review === 'set' ? '' : 'set'; show(); };
  el('waveReview').onclick = () => { pick.draft.review = pick.draft.review === 'sky' ? '' : 'sky'; show(); };
  el('cape').onclick = () => { pick.draft.cape = !pick.draft.cape; show(); };
  const back = () => { document.body.classList.remove('picking'); delete document.body.dataset.step; root.close(); };
  el('toTitle').onclick = back;
  root.oncancel = e => { e.preventDefault(); back(); };
  root.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); back(); } };
  el('go').onclick = () => location.assign(pick.ride());
  return () => {
    if (root.open) return;
    pick = selection(current());
    if (!built) build();
    // A slow import for a previous draft may still resolve. Give it only detached nodes.
    for (const node of [pad, el('padSides'), el('awayBox')]) node.replaceWith(node.cloneNode(false));
    pad = el('padPicture'); delete pad.dataset.of;
    setup.go('gear'); document.body.dataset.step = setup.step; box.scrollTop = 0;
    document.body.classList.add('picking');
    show(); root.showModal();
    el('kinds').querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' });
  };
}
