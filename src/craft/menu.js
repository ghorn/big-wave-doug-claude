import { createSizes, sizeName as electricName } from './efoil-size.js';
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
import { createRack, nameOf, sizeOf } from '../play/rack.js';
import { createFoilRack, wordsOf } from '../play/foilrack.js';
import { VEHICLES, CRAFTS, STARTS, FROM } from '../play/words.js';
import { selection } from './selection.js';

export function createCraftMenu(root, current) {
  const el = id => root.querySelector('#' + id);
  const box = root.querySelector('.in');
  let pad = el('padPicture');
  let pick, built = false;
  const setup = createSetup(root, { onPictures() {
    const { boat, place } = pick.draft;
    if (!boat && !el('sizes').hidden && pick.draft.kind === 'surf') {
      void rack.paint(pick.draft.rider);
      rack.see();
    }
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
    range.onchange = show;
    say();
  }
  const surfRow = el('sizes').children[1], foilRow = el('sizes').children[2];
  const rack = createRack(surfRow, k => { pick.draft.board = k; show(); });
  const foils = createFoilRack(foilRow, (_, k) => { pick.draft.board = k; show(); });
  function showBoard() {
    const d = pick.draft, p = d.place, kit = pick.equipment();
    const { list, suits, on, start, paddle, ownBoard, choices, reason, ways, side } = kit;
    el('sizes').hidden = list.length < 2;
    surfRow.hidden = d.kind !== 'surf'; foilRow.hidden = !surfRow.hidden;
    if (list.length) {
      if (d.kind === 'surf') rack.show({ list, suits, on, entry: p.made || p.open ? '' : start, paddle, boat: !!p.wake });
      else foils.show({ kind: d.kind, list, suits, on, calm: !!p.calm });
    }
    el('own').textContent = ownBoard ? RIDERS[d.rider].name + ' ' + CRAFTS[ownBoard].own : '';
    el('go').dataset.start = p.open || p.calm || p.wake || d.kind === 'wing' || ownBoard ? '' : STARTS[start].name;
    el('startBox').hidden = choices.length < 2;
    const group = el('starts'), stamp = [p.key, choices, reason].join('|');
    if (group.dataset.of !== stamp) {
      group.dataset.of = stamp;
      group.replaceChildren();
      if (choices.length > 1) for (const k of choices) {
        const about = k === 'prone' ? reason || FROM[p.use] || '' : STARTS[k].about;
        card('starts', k, STARTS[k].name, picture('start-' + k), pickStart, false, about);
        (group.lastElementChild).disabled = k === 'prone' && !!reason;
      }
    }
    mark('starts', start);
    el('side').hidden = !ways.length;
    const label = p.wake ? 'Side of the boat' : 'Which way';
    el('side').firstElementChild.textContent = label;
    const buttons = el('directions');
    buttons.setAttribute('aria-label', label);
    if (buttons.dataset.of !== ways.map(w => w.key).join(',')) {
      buttons.dataset.of = ways.map(w => w.key).join(',');
      buttons.replaceChildren();
      for (const w of ways) card('directions', w.key, w.name, '', () => pick.chooseSide(w.to), false, w.note);
    }
    mark('directions', ways.find(w => w.to === side)?.key || '');
    const k = on || suits;
    return !list.length ? '' : d.kind === 'surf' ? nameOf(k) + ' ' + sizeOf(k) : wordsOf(d.kind, k).join(' ');
  }
  function pickStart(key) { pick.chooseStart(key); }
  const showElectric = createSizes(el('crewBox'), k => { pick.draft.efoil = k; show(); });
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
    showElectric(d.boat === 'efoil', d.efoil);
    el('crewBox').hidden = !boat?.crew; el('padBox').hidden = !boat;
    if (boat) {
      for (const id of ['sizes', 'startBox', 'side']) el(id).hidden = true;
      el('own').textContent = ''; el('go').dataset.start = '';
    }
    const board = boat ? '' : showBoard();
    if (!boat) { el('awayBox').hidden = true; delete pad.dataset.of; }
    el('waveReview').setAttribute('aria-pressed', String(d.review === 'sky'));
    el('waveBox').hidden = !p.made && !p.wake;
    el('seaConditions').hidden = !!p.made;
    el('sizeRow').hidden = !!p.calm || !!p.wake;
    el('sizeName').textContent = p.sea ? 'Swell' : 'Wave size';
    const wind = Number.isFinite(d.wind) || p.open ? d.wind : boat?.wind ?? NaN;
    const s = settings(p, d.size, wind, boat ? 'wing' : d.kind);
    slider('size', p.sea ? RANGE.swell : RANGE.size, p.sea ? s.swellH : s.size ?? 1, p.sea ? ' m' : '×');
    slider('wind', airOf(p), outlook(p, s).wind, ' knots');
    setup.say({ rider: person.name, gear: pick.name(), set: d.boat === 'efoil' ? electricName(d.efoil) : board, place: p.name });
    setup.made(!!p.made); setup.wear(d.rider); setup.cloak(d.cape); setup.pictures(true);
  }
  el('resetSea').onclick = () => { pick.draft.wind = pick.draft.size = NaN; show(); };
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
