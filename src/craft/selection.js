// The next outing is a draft. Neither the running craft nor the saved game is its model.
import { GEAR } from '../ride/gear.js';
import { BOATS, runsIn, wayTo } from '../play/boats.js';
import { FIRST, places } from '../play/places.js';
import { RIDERS, offered } from '../play/riders.js';
import { VEHICLES, CRAFTS } from '../play/words.js';
import { kindAt, water } from '../play/shows.js';
import { kept, keep } from '../play/kept.js';
import { WEATHER } from '../play/sky.js';
import { HOURS } from '../hour.js';
import { KEPT as WIND, blowsAs } from './blows.js';

const read = k => { try { return localStorage.getItem(k); } catch { return null; } };
export function selection(now) {
  const saved = kept(), sky = now.sky || saved.weather, spots = places(), riders = offered(GEAR.surf);
  const crafts = { ...saved.crafts };
  const draft = {
    boat: now.boat, rider: now.rider, place: now.place, size: now.size, wind: now.wind,
    kind: (typeof saved.kind === 'string' && Object.hasOwn(VEHICLES, saved.kind) ? saved.kind : 'surf'),
    crew: (now.crew ?? saved.crew) === 1 ? 1 : 2, cape: saved.cape === true,
    weather: typeof sky === 'string' && Object.hasOwn(WEATHER, sky) ? sky : 'as',
    hour: HOURS.find(([k]) => k === (now.hour || read('hour.v1')))?.[0] || 'day', review: ''
  };
  // The same controls as Play, with pending edits held here until Ride. In particular
  // a change of wind or of steering hands must not affect Resume or Start again.
  const changes = new Map();
  const pads = { get(k) {
      if (changes.has(k)) return changes.get(k);
      if (k === WIND && now.blows) return now.blows;
      if (k === 'craft.start' && now.runs) return 'wave';
      return read(k);
    },
    put: (k, v) => { changes.set(k, v); } };
  const own = () => RIDERS[draft.rider].craft;
  const boards = p => {
    if (own() || p.wake) return ['surf'];
    const list = RIDERS[draft.rider].kinds || Object.keys(VEHICLES).filter(k => !VEHICLES[k].only);
    return list.filter(k => VEHICLES[k] && (!p.made || k === 'surf' || k === 'surffoil'));
  };
  const boats = p => !p.wake && !p.made && !RIDERS[draft.rider].gentle;
  const canVisit = p => !own() || !!draft.boat && boats(p) || !p.open && !(p.made && own() === 'lounger');
  const options = () => [...(own() ? [own()] : boards(draft.place)), ...boats(draft.place) ? Object.keys(BOATS) : []];
  const selected = () => draft.boat || own() || draft.kind;
  const name = () => (BOATS[selected()] || CRAFTS[selected()] || VEHICLES[selected()]).name;
  function move(p) {
    if (!boats(p)) draft.boat = '';
    if (!canVisit(p)) p = spots.find(s => s.key === FIRST(spots));
    const at = draft.place;
    if (!own()) crafts[water(at)] = draft.kind;
    draft.kind = kindAt(p, { at, kind: draft.kind, crafts, kinds: boards(p) });
    if (p.key !== at.key) {
      draft.place = p;
      if (draft.review === 'sky' && !p.made && !p.wake) draft.review = '';
      draft.size = p.key === now.place.key ? now.size : NaN;
      draft.wind = p.key === now.place.key ? now.wind : NaN;
    }
  }
  const rider = k => { if (riders.includes(k)) { draft.rider = k; move(draft.place); } };
  const craft = k => {
    if (!options().includes(k)) return;
    draft.boat = BOATS[k] ? k : '';
    if (!draft.boat) {
      draft.kind = own() ? 'surf' : k;
      if (draft.place.open && !own()) crafts[draft.place.key] = draft.kind;
      move(draft.place);
    }
  };
  const spot = k => { const p = spots.find(s => s.key === k); if (p && canVisit(p)) move(p); };
  move(now.place);
  function ride() {
    const { boat, kind, rider, place: p, size, wind, crew, cape, weather, hour, review } = draft;
    const place = p.key;
    keep({ boat, kind, rider, place, size, wind, crew, crafts, cape, weather });
    for (const [k, v] of changes) try { localStorage.setItem(k, v); } catch { /* private browsing */ }
    if (hour !== (now.hour || read('hour.v1') || 'day')) try { localStorage.setItem('hour.v1', hour); } catch { /* private browsing */ }
    if (boat) {
      const runs = runsIn(boat, p.use, pads.get);
      const path = wayTo(boat, { place, rider, stance: now.stance, size, wind, crew, runs });
      const windFrom = BOATS[boat].wind && !p.open && !runs ? '&blows=' + blowsAs('', pads.get(WIND)) : '';
      return path + windFrom + '&sky=' + weather;
    }
    // Explicit kind clears a previously saved boat even if storage is blocked.
    const q = new URLSearchParams({ kind, rider, place, sky: weather });
    if (review) { q.set('page', 'setup'); q.set('tab', review); }
    else q.set('fromCraft', 'ride');
    if (Number.isFinite(size)) q.set('size', String(size));
    if (Number.isFinite(wind)) q.set('wind', String(wind));
    return 'play.html?' + q;
  }
  return { draft, riders, spots, options, selected, name, canVisit, rider, craft, spot, pads, ride };
}
