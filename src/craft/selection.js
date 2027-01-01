import { sizeKey } from './efoil-size.js';
// The next outing is a draft. Neither the running craft nor the saved game is its model.
import { GEAR } from '../ride/gear.js';
import { BOATS, runsIn, wayTo } from '../play/boats.js';
import { FIRST, places, outlook, settings } from '../play/places.js';
import { RACK } from '../play/rack.js';
import { BOARDS_OF, FACE, suggest, takes } from '../ride/quiver.js';
import { LIST, LISTED, paddleStart } from '../play/paddles.js';
import { INTO, towed } from '../play/spots.js';
import { selectedSide, wayOptions } from '../play/directions.js';
import { RIDERS, offered } from '../play/riders.js';
import { VEHICLES, CRAFTS, BERTHS, TOO_FAST, NO_WAVE, NOT_YET } from '../play/words.js';
import { kindAt, water } from '../play/shows.js';
import { kept, keep } from '../play/kept.js';
import { WEATHER } from '../play/sky.js';
import { HOURS } from '../hour.js';
import { KEPT as WIND, blowsAs } from './blows.js';

const read = k => { try { return localStorage.getItem(k); } catch { return null; } };
export function selection(now) {
  const saved = kept(), sky = now.sky || saved.weather, spots = places(), riders = offered(GEAR.surf);
  const crafts = { ...saved.crafts };
  const starts = { ...saved.starts };
  const sides = { ...saved.sides };
  const breakSides = { ...saved.breakSides };
  const draft = {
    board: '', start: '',
    boat: now.boat, rider: now.rider, place: now.place, size: now.size, wind: now.wind,
    kind: (typeof saved.kind === 'string' && Object.hasOwn(VEHICLES, saved.kind) ? saved.kind : 'surf'),
    efoil: sizeKey(now.efoil ?? saved.efoil), crew: (now.crew ?? saved.crew) === 1 ? 1 : 2, cape: saved.cape === true,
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
    if (p.key !== at.key) { draft.board = ''; draft.start = ''; }
    if (!own()) crafts[water(at)] = draft.kind;
    draft.kind = kindAt(p, { at, kind: draft.kind, crafts, kinds: boards(p) });
    if (p.key !== at.key) {
      draft.place = p;
      if (draft.review === 'sky' && !p.made && !p.wake) draft.review = '';
      draft.size = p.key === now.place.key ? now.size : NaN;
      draft.wind = p.key === now.place.key ? now.wind : NaN;
    }
  }
  const rider = k => { if (riders.includes(k)) { draft.rider = k; draft.board = ''; move(draft.place); } };
  const craft = k => {
    if (!options().includes(k)) return;
    if (k !== selected()) { draft.board = ''; draft.start = ''; }
    draft.boat = BOATS[k] ? k : '';
    if (!draft.boat) {
      draft.kind = own() ? 'surf' : k;
      if (draft.place.open && !own()) crafts[draft.place.key] = draft.kind;
      move(draft.place);
    }
  };
  const spot = k => { const p = spots.find(s => s.key === k); if (p && canVisit(p)) move(p); };
  move(now.place);
  // The very same board catalogue, measured paddle starts and real break
  // directions as Play. Only Ride commits this outing to the next page.
  function equipment() {
    const { place: p, size, wind, kind, board } = draft;
    const surf = kind === 'surf', ownBoard = own();
    const s = settings(p, size, wind, kind, 'prone'), o = outlook(p, s);
    const suited = start => suggest({ kind, place: p.key, height: o.big * (FACE[p.key] || .4), start, aid: 'expert', wind: o.wind });
    const paddle = suited('prone'), giant = towed(p.use, s.size ?? 1);
    const wish = draft.start || (surf && !p.open ? starts[p.key] : '') || '';
    const row = surf && !ownBoard && p.use in LIST ? paddleStart(p.use, board || paddle, s.size ?? 1, wish) : null;
    const locked = surf && !ownBoard && !p.open && (giant || LISTED.includes(p.use) && !row);
    const reason = !locked ? '' : giant ? TOO_FAST : p.use in LIST ? NO_WAVE : NOT_YET;
    const choices = ownBoard ? ['prone'] : p.open && surf ? ['tow'] : kind === 'wing' && INTO.at.includes(p.key) ? [...VEHICLES[kind].starts, 'wave'] : VEHICLES[kind].starts;
    const start = locked ? 'tow' : row || (choices.includes(wish) ? wish : choices[0]);
    const list = ownBoard ? [] : (surf ? RACK : BOARDS_OF(kind).map(b => b.key)).filter(k => takes(kind, k, start) && (k !== 'wake' || !!p.wake));
    const suits = suited(start), on = list.includes(board) ? board : '';
    const ways = p.wake ? BERTHS.map(w => ({ ...w, key: w.of, note: '' })) : kind === 'wing' ? [] : wayOptions(p.use);
    const side = p.wake ? sides[p.key] || 1 : selectedSide(p.use, breakSides[p.key]);
    return { start, choices, reason, paddle, list, suits, on, ways, side, ownBoard };
  }
  const chooseStart = key => {
    const e = equipment();
    if (!e.choices.includes(key) || key === 'prone' && e.reason) return;
    draft.start = key;
    if (draft.kind === 'surf') starts[draft.place.key] = key;
    if (!takes(draft.kind, draft.board, key)) draft.board = '';
  };
  const chooseSide = to => {
    if (equipment().ways.some(w => w.to === to)) (draft.place.wake ? sides : breakSides)[draft.place.key] = to;
  };
  function ride() {
    const { boat, kind, rider, place: p, size, wind, crew, cape, weather, hour, review } = draft;
    const place = p.key;
    keep({ boat, kind, rider, place, size, wind, crew, starts, sides, breakSides, efoil: draft.efoil, crafts, cape, weather });
    for (const [k, v] of changes) try { localStorage.setItem(k, v); } catch { /* private browsing */ }
    if (hour !== (now.hour || read('hour.v1') || 'day')) try { localStorage.setItem('hour.v1', hour); } catch { /* private browsing */ }
    if (boat) {
      const runs = runsIn(boat, p.use, pads.get);
      const path = wayTo(boat, { place, rider, stance: now.stance, size, wind, crew, efoil: draft.efoil, runs });
      const windFrom = BOATS[boat].wind && !p.open && !runs ? '&blows=' + blowsAs('', pads.get(WIND)) : '';
      return path + windFrom + '&sky=' + weather;
    }
    // Explicit kind clears a previously saved boat even if storage is blocked.
    const q = new URLSearchParams({ kind, rider, place, sky: weather });
    const kit = equipment();
    if (kit.on) q.set('board', kit.on);
    if (kit.choices.length > 1 && !kit.ownBoard) q.set('start', kit.start);
    if (kit.ways.length) q.set('side', String(kit.side));
    if (review === 'sky' && (p.made || p.wake)) { q.set('page', 'setup'); q.set('tab', review); }
    else q.set('fromCraft', 'ride');
    if (Number.isFinite(size)) q.set('size', String(size));
    if (Number.isFinite(wind)) q.set('wind', String(wind));
    return 'play.html?' + q;
  }
  return { draft, riders, spots, options, selected, name, canVisit, rider, craft, spot, pads, equipment, chooseStart, chooseSide, ride };
}
