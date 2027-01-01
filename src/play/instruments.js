// Instruments of a ride: numbers, foil gauge, dial, map, forces and arrows. Each is switched on by itself and remembered; at first there are only the foil gauge, on a foil, and the map on the card after the ride.
//   const ins = createInstruments($('hud'), { engine, wind, tell, times });     once; times(): ms between the last frames drawn, newest last, or nothing; tell: puts his words in the right person, src/play/words.js; wind: the function of src/wind.js the ride uses
//   ins.start(plan, kind, lives)   when he is put on the spot. lives: { winds: he lives by the wind, foil: he may fly }, where the kind of ride does not say it: another craft
//   what else stands with the speed, #gauges for one, goes into the same stack
//   ins.frame(dt, t, s)            every drawn frame of a ride. s: { info, vel, board, gap, ny, rise, white, tube, tall, wind, up, shown }, see below. dt 0 while the game stands still
//   ins.card(host, t)              after the ride: puts the still map into host, or hides it when there is nothing to show
//   ins.build(host)                fills host with the switches; ins.done() when that sheet closes
//   ins.row(host)                  fills host with a picture for each of them, All and None; ins.cycle(): bare, numbers, his own choice if he made one, everything
//   ins.speed(v), ins.unit         for the speed that is always there
// Text is written about eight times a second and only when it differs; a canvas is drawn only while it can be seen. The look is in instruments.css.
import { SPEEDS, KNOT, speedText, lengthText, offOf, turnOf, doing, Word, gaugeOf, follow } from './meters.js'; import { Track } from './track.js';
const KEY = 'wave-lab:instruments', FIRST = { numbers: false, foil: true, dial: false, map: false, forces: false, rate: false, card: true, water: false, wind: false, drift: false, his: false, speed: 'kmh', len: 'm', north: false, back: 55, own: '' }, TICK = 0.12, SVG = 'http://www.w3.org/2000/svg';
const el = (tag, cls = '', ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; }, svg = (html, box, cls) => { const e = document.createElementNS(SVG, 'svg'); e.setAttribute('viewBox', box); e.setAttribute('class', cls); e.setAttribute('aria-hidden', 'true'); e.innerHTML = html; return e; }, clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const say = (e, s) => { if (e.last !== s) e.textContent = e.last = s; }, hide = (e, v) => { if (e.hidden !== v) e.hidden = v; }, move = (e, s) => { if (e.last !== s) e.setAttribute('transform', e.last = s); }, load = () => { try { const o = JSON.parse(localStorage.getItem(KEY)) || {}; return Object.fromEntries(Object.entries(FIRST).map(([k, v]) => [k, typeof o[k] === typeof v && (k !== 'speed' || SPEEDS[o[k]]) ? o[k] : v])); } catch { return { ...FIRST }; } };
const line = name => { const v = el('b'), e = el('p', 'ins-line', name, v); e.value = v; return e; };
// Wind at the dial in knots, angles FROM the bow in degrees (+ starboard).
// Approximate centres and half-widths of the useful upwind VMG plateau at
// 6.5, 10.75 and 15 kn locally. Flat-water samples, see tests/craft/upwind.test.mjs.
// A small change in felt angle takes the cat through a larger change of heading.
const UPWIND = {
  sail:   [29, 2.5, 29, 3.5, 32.5, 5],
  skiff:  [26.5, 2, 26.5, 4.5, 31, 2],
  cat:    [21.5, 1.5, 22, 2, 25.5, 2.5],
  foiler: [36, 2, 32, 2.5, 33, 2]
};
const apparentWind = s => s.info.apparent || [s.wind[0] - s.vel[0], 0, s.wind[2] - s.vel[2]];
export function upwind(kind, s, felt = apparentWind(s)) {
  const { info, wind, vel } = s, h = info.heading;
  if (!Object.hasOwn(UPWIND, kind) || !s.up || info.mode !== 'sail' || h === undefined) return null;
  const x = Math.cos(h), z = Math.sin(h), from = w => Math.atan2(z * w[0] - x * w[2], -x * w[0] - z * w[2]) * 180 / Math.PI;
  const speed = Math.hypot(wind[0], wind[2]), truth = from(wind), side = Math.sign(truth), angle = from(felt), course = Math.abs(truth);
  // Apparent wind can be well forward on a fast reach. Check both heading
  // and motion over ground before offering a target. The slow foiler at
  // 41° true can see the same 30° apparent as a good run at 48°. Speeds in m/s.
  const forward = x * vel[0] + z * vel[2], across = x * vel[2] - z * vel[0];
  if (!(speed >= 2 && Math.hypot(felt[0], felt[2]) >= 1 && side * angle > 0 && side * angle < 90 &&
    course >= (kind === 'foiler' ? 45 : 30) && course <= (kind === 'foiler' ? 67 : 62) &&
    forward > 0.7 && Math.abs(across) < 0.36 * forward && -(vel[0] * wind[0] + vel[2] * wind[2]) > 0.25 * speed)) return null;
  const knots = speed * KNOT, row = UPWIND[kind], k = knots < 10.75 ? 0 : 2, u = clamp((knots - (k ? 10.75 : 6.5)) / 4.25, 0, 1);
  const mix = i => row[i] + u * (row[i + 2] - row[i]);
  let target = mix(k);
  if (kind === 'foiler') {
    // Once flying, a faster boat sees the wind further ahead.
    const flying = clamp(((info.height || 0) - 0.05) / 0.3, 0, 1);
    target += flying * (clamp(19 + knots, 29, target) - target);
  }
  // Steer toward the pole to centre it on either tack. The pennant trails to lee.
  const half = mix(k + 1), error = angle - side * target;
  // The central 15 units of the arc are the band, leaving room for a
  // 10-unit pennant at either end of the 60-unit viewBox.
  const offset = clamp(7.5 * error / half, -18.5, 18.5);
  return { side, angle, truth, target, half, error, offset, inside: Math.abs(error) <= half };
}

// One picture for each instrument: [what it switches, its name, the drawing in a box of 24]
const PICS = [['numbers', 'Numbers', '<path d="M4 8l3-2v12M12 8q0-2 3-2t3 2.500q0 2-6 9.500h7"/>'], ['foil', 'Foil height', '<path d="M5 5h14M12 5v11M6 17q6-2 12 0M2 11q2-1.500 4 0t4 0M14 11q2-1.500 4 0t4 0"/>'], ['dial', 'Heading', '<circle cx="12" cy="12" r="9"/><path d="M12 6l3.500 10-3.500-2-3.500 2z"/>'], ['map', 'Map', '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>'], ['arrows', 'Arrows', '<path d="M3 17L10 10M10 10H6M10 10v4M12 20l9-9M21 11h-5M21 11v5M12 9l5-5M17 4h-3.500M17 4v3.500"/>'], ['forces', 'Lift and drag', '<path d="M5 3v16h16M8 15q2-9 6-8t5-3"/>'], ['rate', 'Frame rate', '<path d="M4 20v-6M8 20V9M12 20v-8M16 20V5M20 20v-9"/>']], SHOWN = ['numbers', 'foil', 'dial', 'map', 'forces', 'rate', 'water'], ARROWS = ['water', 'wind', 'drift'], BARE = ['foil'], SOME = ['numbers', 'foil'];
export const FORCES = { hull: ['Board', '#ffffff'], foil: ['Foil', '#4fd8c4'], wing: ['Wing', '#c3b6ff'] };
// Room for a hint: each box it would lie on goes down below it, the ones under that box in their turn, and only a box that would then lie on something for the thumbs, or leave the picture, goes away. All as { l, t, r, b } in px, boxes from the top down. Gives for each box how far down, or null. side: [across, down], a place beside it that is tried first; if that is free the box's x says how far across
export function roomFor(boxes, hints, fixed, gap, height) {
  const put = [...hints], hits = (a, b, y, m) => a.l < b.r && b.l < a.r && a.t + y < b.b + m && b.t < a.b + y + m;
  return boxes.map(a => { if (a.side && put.some(q => hits(a, q, 0, q.own ? gap - 1 : 0))) { const [x, y] = a.side, q = { l: a.l + x, r: a.r + x, t: a.t + y, b: a.b + y, own: true }; if (q.b <= height && ![...put, ...fixed].some(o => hits(q, o, 0, 0))) { put.push(q); a.x = x; return y; } } let y = 0; for (let n = 0, q; n < 12 && (q = put.find(q => hits(a, q, y, q.own ? gap - 1 : 0))); n++) y = q.b + gap - a.t; if (y && (a.b + y > height || fixed.some(q => hits(a, q, y, 0)))) return null; put.push({ l: a.l, r: a.r, t: a.t + y, b: a.b + y, own: !!y }); return y; });
}
// The other way round, on a phone held upright, where a hint is as wide as the picture and would push every box down: the boxes stay and the hint goes below those it would lie on. All as { l, t, r, b } in px. Gives its top, or null where that is lower than most: then the boxes make room after all
export function below(boxes, hint, gap, most) {
  const h = hint.b - hint.t; let t = hint.t; for (let n = 0, q; n < 12 && (q = boxes.find(q => q.l < hint.r && hint.l < q.r && q.t < t + h && t < q.b + gap - 0.5)); n++) t = q.b + gap; return t + h > most ? null : t;
}
export function createInstruments(hud, { engine, wind, tell = s => s, times = () => null }) {
  const on = load(), all = [...SHOWN, 'wind', 'drift'], now = () => all.filter(k => on[k]).join(), sorted = l => all.filter(k => l.includes(k)).join(), wear = l => { for (const k of all) on[k] = l.includes(k); }, save = () => { try { localStorage.setItem(KEY, JSON.stringify(on)); } catch { /* private browsing */ } }, track = new Track(), word = new Word(); let mean = {}; /* forces and power without their shaking */ let kind = 'surf', lives = { winds: false, foil: false }, plan = null, tick = 0, turn = 9, map = null, flows = null, asked = {}, last = null;
  // ---- what stands on the screen ----
  const what = el('p', 'ins-word'), through = line('Through water'), wave = line('Wave here'), power = line('Wing pulls'), angle = line('To the wind'), numbers = el('div', 'ins-box ins-numbers', what, through, wave, power, angle);
  const foil = svg('<path class="sea" d="M0 26q7-5 15 0t15 0 15 0 15 0V64H0Z"/><g class="it"><path class="mast" d="M29 0h3v32h-3z"/><path class="wings" d="M12 31q18-5 37 0l-1 3q-17-3-35 0z"/><rect class="deck" x="8" y="-4" width="45" height="6" rx="3"/></g>', '0 0 60 64', 'ins-pic'), fly = foil.querySelector('.it'), foilText = el('b'), foilBox = el('div', 'ins-box ins-gauge', foil, foilText);
  const dial = svg(`<g class="bearings">
    <circle class="ring" cx="30" cy="32" r="27"/><path class="board" d="M30 17q7 9 5.500 24h-11Q23 26 30 17z"/>
    <g class="from"><path d="M30 7l5.500 9h-3.500v7h-4v-7h-3.500z"/></g><g class="true"><path d="M30 6v17M25.500 12L30 6l4.500 6"/></g>
  </g><g class="upwind">
    <path d="M5 24.024A48 48 0 0 1 55 24.024"/>
    <path class="band" d="M22.5 17.59A48 48 0 0 1 37.5 17.59"/>
    <path d="M30 18v4"/>
    <g class="flag"><path d="M0 0v-15"/><path class="pennant" d="M0-15l10 4.5L0-6Z"/></g>
  </g>`, '0 0 60 64', 'ins-pic'), from = dial.querySelector('.from'), real = dial.querySelector('.true'), dialText = el('b'), dialNote = el('span'), dialBox = el('div', 'ins-box ins-gauge', dial, dialText, dialNote);
  const flag = dial.querySelector('.flag');
  let windLabel = '';
  const vane = (s, a, apparentKnots, trueKnots) => {
    const guide = upwind(kind, s, a);
    dial.classList.toggle('guiding', !!guide);
    let label = `Apparent wind ${apparentKnots} knots. True wind ${trueKnots} knots.`;
    if (guide) {
      const { side, angle, truth, target, half, error, offset, inside } = guide;
      const y = 65 - Math.sqrt(48 * 48 - offset * offset);
      move(flag, `translate(${(30 + offset).toFixed(1)} ${y.toFixed(1)}) scale(${-side} 1)`);
      flag.classList.toggle('inside', inside);
      const action = inside ? 'In range' : error > 0 ? 'Steer right' : 'Steer left';
      label += ` Wind from ${side > 0 ? 'starboard' : 'port'}. True ${Math.round(Math.abs(truth))} degrees. Apparent ${Math.round(Math.abs(angle))} degrees. Upwind target ${Math.round(target)} degrees apparent, within ${Math.round(half * 2) / 2} degrees. ${action}.`;
    }
    if (windLabel !== label) dialBox.setAttribute('aria-label', windLabel = label);
  };
  const mapBox = el('button', 'ins-box ins-map'); mapBox.type = 'button'; mapBox.setAttribute('aria-label', 'Map of the ride. Tap to make it larger'); const plot = document.createElement('canvas'), forces = el('div', 'ins-box ins-forces', plot), bars = document.createElement('canvas'), rateText = el('b'), rate = el('div', 'ins-box ins-rate', bars, rateText), scale = el('div', 'ins-box ins-scale');
  angle.classList.add('ins-angle'); const left = el('div', 'ins ins-left', numbers, el('div', 'ins-pair', foilBox, dialBox), scale), right = el('div', 'ins ins-right', mapBox, forces, rate); const west = el('div'); west.id = 'west'; west.append(...hud.querySelectorAll(':scope > #speed, :scope > #lip, :scope > #tries, :scope > #gauges'), left); hud.prepend(west); hud.append(right); /* the stack in the left corner */ for (const e of [numbers, foilBox, scale]) e.setAttribute('aria-hidden', 'true');
  // ---- room for a hint ----
  const moved = [numbers, foilBox, dialBox, scale, mapBox, forces, rate], hintsOf = () => [document.getElementById('hint'), document.querySelector('.hint-first')].filter(e => e?.classList.contains('on') && e.offsetWidth).slice(0, 1); /* only one shows, hints.css */
  // Where a box stands without the way it has been moved, also while it still moves. A hint slides in from up to 6 px higher
  const rest = e => { let l = 0, t = 0; for (let q = e; q; q = q.offsetParent) { l += q.offsetLeft; t += q.offsetTop; } return { l, t, r: l + e.offsetWidth, b: t + e.offsetHeight }; }, seen = e => { const q = e.getBoundingClientRect(); return { l: q.left, t: q.top, r: q.right, b: q.bottom }; }; let roomKey = ''; const school = () => document.body.classList.contains('learning'); /* the box of a lesson has its own place, and is up without on */ const lip = west.querySelector('#lip');
  { const grown = new ResizeObserver(() => { roomKey = '?'; }); for (const e of moved) grown.observe(e); } // a box that comes or grows while a hint is up: the places are found again
  // On a tablet lying down the gauges stand beside the speed. Straight down from there they would lie on him: they go under the speed instead
  const aside = e => { if (e !== foilBox && e !== dialBox || innerWidth < 600 || innerHeight < 600 || innerHeight > innerWidth) return null; const p = rest(e.parentElement), first = ([...west.children]).filter(q => q !== left && q.offsetWidth).map(q => rest(q)); return first.length ? [Math.min(...first.map(q => q.l)) - p.l, Math.max(...first.map(q => q.b)) + 12 - p.t] : null; };
  const makeRoom = () => { const H = document.body.classList.contains('atwork') ? [] /* place.js keeps the place of a hint free */ : hintsOf(), key = H.length ? [school(), innerWidth, innerHeight, now(), kind, what.last, lip?.textContent /* it makes the stack wider */, mapBox.classList.contains('big'), forces.hidden, ...H.map(e => e.className + e.textContent)].join() : school() ? 'school' : ''; if (key === roomKey) return; roomKey = key; for (const e of [document.getElementById('hint'), document.querySelector('.hint-first')]) if (e?.style.top) { if (H.includes(e) || school()) e.style.top = ''; else setTimeout(() => { if (!e.classList.contains('on')) e.style.top = ''; }, 300); } /* one that has just gone fades where it was */
    if (H.length && !school() && innerWidth < 600 && innerHeight > innerWidth && moved.some(e => e.offsetWidth)) { const taken = moved.filter(e => e.offsetWidth).map(rest), tops = []; for (const e of [...H].reverse()) { const q = seen(e), t = rest(e).t, y = below(taken, { l: q.l, r: q.r, t, b: t + e.offsetHeight }, 8, 0.48 * innerHeight); if (y === null) break; tops.push([e, y]); taken.push({ l: q.l, r: q.r, t: y, b: y + e.offsetHeight }); } if (tops.length === H.length) { for (const [e, y] of tops) e.style.top = `${Math.round(y)}px`; for (const e of moved) { e.style.translate = ''; e.classList.remove('away'); } return; } }
    const B = H.length ? moved.filter(e => e.offsetWidth).map(e => ({ e, x: 0, ...rest(e), side: aside(e) })).sort((a, b) => a.t - b.t) : [], Y = B.length ? roomFor(B, H.map(e => { const q = seen(e); return { ...q, b: q.b + 6 }; }), [...document.querySelectorAll('.pad, .act, #tools .btn')].map(seen).filter(q => q.r > q.l), 8, innerHeight) : [], to = new Map(B.map((b, i) => [b.e, Y[i]]));
    for (const e of moved) { const y = to.get(e) ?? 0, x = B.find(b => b.e === e)?.x || 0; e.style.translate = x || y ? `${x ? `${Math.round(x)}px` : 0} ${Math.round(y)}px` : ''; e.classList.toggle('away', to.get(e) === null); } };
  // How large the two canvases are: told when it changes, never asked in a frame, where it would make the page lay itself out
  const wide = new Map([[plot, [0, 0]], [bars, [0, 0]]]), eye = new ResizeObserver(l => { for (const { target: c } of l) wide.set(c, [c.clientWidth, c.clientHeight]); tick = 0; }); eye.observe(plot); eye.observe(bars);
  // ---- parts that are fetched when they are first wanted ----
  const fetchMap = () => asked.map ||= import('./ridemap.js').then(m => { map = new m.RideMap(mapBox, engine, track, on); map.still = m.stillMap; if (plan) map.start(plan); }, e => { asked.map = null; console.warn('no map', e); }), fetchFlows = () => asked.flows ||= Promise.all([import('./flows.js'), import('../debug.js')]).then(([m, d]) => { flows = new m.Flows(engine); flows.stops = d.STOPS; }, e => { asked.flows = null; console.warn('no arrows', e); });
  const sailing = () => lives.winds && !!lives.sits && Object.hasOwn(UPWIND, kind);
  const fits = { foil: () => lives.foil, drift: () => !!engine.field.open && Math.hypot(...engine.field.current || [0, 0]) > 0.02 }, arrows = () => on.water || on.wind || on.drift && fits.drift();
  const apply = () => { numbers.hidden = !on.numbers; power.hidden = angle.hidden = !lives.winds; foilBox.hidden = !(on.foil && fits.foil()); dialBox.hidden = !on.dial; dialBox.classList.toggle('winds', lives.winds); mapBox.hidden = !on.map; rate.hidden = !(on.rate && times()); forces.hidden = !(on.forces && last?.info.forces); if (on.map || on.card) fetchMap(); if (!on.map) map?.grow(false); if (arrows()) fetchFlows(); else flows?.clear(); hud.style.setProperty('--ins-back', on.back / 100); tick = 0; scale.key = ''; scaleText(); };
  // ---- the graph of lift and drag, each as a share of his weight ----
  const TRAIL = 26, trails = Object.fromEntries(Object.keys(FORCES).map(k => [k, []])), DRAG = 0.6, LOW = -0.3, HIGH = 2.1;
  const drawForces = info => {
    const [w, h] = wide.get(plot), d = Math.min(devicePixelRatio || 1, 2), W = info.weight || 880; for (const k in FORCES) { const f = mean[k], T = trails[k]; if (!f) { T.length = 0; continue; } T.push(clamp(f.drag / W, -0.05, DRAG), clamp(f.lift / W, LOW, HIGH)); if (T.length > TRAIL * 2) T.splice(0, 2); } if (!w) return;
    if (plot.width !== Math.round(w * d) || plot.height !== Math.round(h * d)) { plot.width = Math.round(w * d); plot.height = Math.round(h * d); } const g = plot.getContext('2d'), X = v => 8 + (v + 0.05) / (DRAG + 0.05) * (w - 16), Y = v => h - 6 - (v - LOW) / (HIGH - LOW) * (h - 12); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); g.lineWidth = 1; g.strokeStyle = 'rgb(255 255 255 / .55)'; g.beginPath(); g.moveTo(X(0), 4); g.lineTo(X(0), h - 4); g.moveTo(4, Y(0)); g.lineTo(w - 4, Y(0)); g.stroke(); g.setLineDash([3, 3]); g.beginPath(); g.moveTo(X(0), Y(1)); g.lineTo(w - (Y(1) < 6 + 14 * Object.keys(FORCES).filter(k => mean[k]).length ? 44 : 4), Y(1)); /* not through the names */ g.stroke(); g.setLineDash([]);
    g.font = '13px system-ui, -apple-system, "Segoe UI", sans-serif'; g.fillStyle = '#fff'; g.textAlign = 'right'; const low = h < 60; if (w > 100) { if (low) g.font = '10px system-ui, -apple-system, "Segoe UI", sans-serif'; g.fillText('drag', w - 5, low ? h - 1 : Y(0) - 4); } g.font = `${low ? 11 : 13}px system-ui, -apple-system, "Segoe UI", sans-serif`; g.textAlign = 'left'; g.fillText('lift', X(0) + 5, 14); g.lineCap = g.lineJoin = 'round'; let row = 0;
    for (const [k, [name, colour]] of Object.entries(FORCES)) { const T = trails[k], n = T.length; if (!n) continue; g.strokeStyle = g.fillStyle = colour; g.lineWidth = 2; for (let i = 2; i < n; i += 2) { g.globalAlpha = 0.75 * i / n; g.beginPath(); g.moveTo(X(T[i - 2]), Y(T[i - 1])); g.lineTo(X(T[i]), Y(T[i + 1])); g.stroke(); } g.globalAlpha = 1; const x = X(T[n - 2]), y = Y(T[n - 1]); g.beginPath(); g.arc(x, y, 3.5, 0, 6.2832); g.fill(); g.textAlign = 'right'; g.fillText(name, w - 5, (low ? 11 : 14) * ++row); /* the names stand still in the corner, each in the colour of its point: beside the points they lay on each other */ }
  };
  // ---- how evenly the pictures come: one bar a frame, 60 of them, and the mean of the last 60 ----
  const BARS = [['#ffffff', -Infinity, 20], ['#ffd479', 20, 34], ['#ff8f6b', 34, Infinity]]; // colour, ms from and to
  const drawRate = () => { const T = times(); if (!T?.length) return; const [w, h] = wide.get(bars), d = Math.min(devicePixelRatio || 1, 2), n = Math.min(60, T.length), g = bars.getContext('2d'); if (!w) return; if (bars.width !== Math.round(w * d) || bars.height !== Math.round(h * d)) { bars.width = Math.round(w * d); bars.height = Math.round(h * d); } g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); let sum = 0; for (const [colour, from, to] of BARS) { let any = false; for (let i = 0; i < n; i++) { const ms = T[T.length - n + i], y = Math.min(1, ms / 50) * h; if (!(ms > from && ms <= to)) continue; if (!any) { any = true; g.beginPath(); } sum += ms; g.rect((60 - n + i) * w / 60, h - y, w / 60 - 0.4, y); } if (any) { g.fillStyle = colour; g.fill(); } } say(rateText, `${Math.round(1000 * n / sum)} fps`); };
  // ---- the scale of the arrows ----
  const scaleText = () => { const show = arrows() && flows, parts = show ? [['water', 'Water', flows.top.water, flows.stops.water], ['wind', on.his ? 'Felt wind' : 'True wind', flows.top.wind, flows.stops.air], ['drift', 'Current', 0]].filter(p => on[p[0]] && (p[2] || p[0] === 'drift' && fits.drift())) : []; if (parts.length && flows.white) parts.push(['white']); /* from the first white arrow of the ride on */ const key = parts.map(p => p[0] + p[2]).join() + on.speed + on.his; if (scale.key === key) return; scale.key = key; scale.hidden = !parts.length;
    scale.replaceChildren(...parts.map(([k, name, top, stops]) => { if (k === 'white') { const bar = el('i'); bar.style.background = '#fff'; return el('p', '', el('span', '', 'Faster'), bar); } const bar = el('i'); bar.style.background = stops ? `linear-gradient(90deg, ${stops.join()})` : '#33d9b8'; return el('p', '', el('span', '', name), bar, el('b', '', k === 'drift' ? speedText(Math.hypot(...engine.field.current), on.speed) : speedText(top, on.speed))); })); };
  const graph = (dt, info) => { if (!on.forces || !info.forces) return; hide(forces, false); if (dt > 0) drawForces(info); };
  const ins = {
    track, on, get unit() { return SPEEDS[on.speed][0]; }, speed: v => speedText(v, on.speed), get word() { return word.now; },
    start(P, k, does = { winds: k === 'wing', foil: k !== 'surf' }) { plan = P; kind = k; lives = does;
      dial.classList.remove('guiding');
      dialBox.setAttribute('aria-hidden', String(!sailing()));
      if (sailing()) dialBox.setAttribute('role', 'img');
      else dialBox.removeAttribute('role');
      dialBox.removeAttribute('aria-label'); windLabel = '';
      last = null; mean = {}; track.clear(); word.clear(); for (const n in trails) trails[n].length = 0; map?.start(P); apply(); },
    // info: ride.info. vel: of the board, m/s. board: [x, y, z]. gap: metres of air under the board. ny: upright part of the water's normal. rise: his speed upward. white: turbulence of the water there. tube 0..1. tall: height of the wave beside him. wind: true wind at his chest. up: he stands. real: seconds for who reads it, more than dt in slow motion. shown: the ride is on the screen, not the menu or the card
    frame(dt, t, s) {
      const first = !last; last = s; const { info, vel, board } = s; if (first) apply(); if (dt > 0) { for (const k in FORCES) { const f = info.forces?.[k], m = mean[k]; mean[k] = f ? { lift: follow(m?.lift, f.lift, dt), drag: follow(m?.drag, f.drag, dt) } : null; } mean.power = follow(mean.power, info.power || 0, dt, 0.4); } if (dt > 0 && s.shown) track.push(t, board[0], board[2], s.speed ?? Math.hypot(vel[0], vel[2]), s.up); flows?.frame(t, on, board, vel, s.tall, wind, s.shown); if (!s.shown) return; makeRoom(); if (map && on.map) map.frame(t, board[0], board[2], info.heading || 0, lives.winds ? s.wind : null);
      const w = word.take(s.says || doing({ mode: info.mode, tow: info.doing === 'under tow', foil: lives.foil, tube: s.tube, gap: s.gap, height: info.height, breach: breach(info), ny: s.ny, rise: s.rise, white: s.white, sea: !!plan?.open }), s.real ?? dt); const F = engine.field;
      // The words in one picture, the graph in the next, the frame rate in the one after, so that no picture pays for all of them. Whoever was not reached before the next round comes with it.
      if ((tick -= s.real ?? dt) > 0 && dt > 0) { turn++; if (turn === 1) graph(dt, info); else if (turn === 2 && !rate.hidden) drawRate(); return; } tick = TICK; const still = !(dt > 0); if (still || !turn) graph(dt, info); if ((still || turn < 2) && !rate.hidden) drawRate(); turn = 0;
      if (on.numbers) { say(what, tell(w.charAt(0).toUpperCase() + w.slice(1))); say(through.value, speedText(info.waterSpeed, on.speed)); hide(wave, !(s.tall > 0.05)); say(wave.value, lengthText(s.tall, on.len)); if (lives.winds) { const W = Math.round((mean.power || 0) / 10) * 10 || 0, thin = innerWidth < 780 && innerHeight <= 560, name = W < 0 ? thin ? 'Brakes' : 'Wing brakes' : thin ? 'Pulls' : 'Wing pulls'; if (power.firstChild.data !== name) power.firstChild.data = name; say(power.value, `${Math.abs(W)} W`); } hide(power, !lives.winds || info.power === undefined); if (lives.winds) say(angle.value, `${offOf(info.heading || 0, Math.atan2(s.wind[2], s.wind[0]))}\u00b0`); }
      if (!foilBox.hidden) { const G = gaugeOf(info, on.len); move(fly, `translate(0 ${(26 - 30 * G.share).toFixed(1)})`); foilBox.classList.toggle('near', G.near && !!s.up && !(lives.sits && !(info.height > 0.02))); say(foilText, G.text); }
      if (!dialBox.hidden) {
        const a = apparentWind(s), wing = lives.winds, to = wing ? Math.atan2(a[2], a[0]) : plan?.open ? F.head || 0 : 0, h = info.heading || 0;
        move(from, `rotate(${turnOf(h, to)} 30 32) translate(0 34)`);
        if (from.wing !== wing) { from.wing = wing; from.setAttribute('class', wing ? 'from air' : 'from'); real.style.display = wing ? '' : 'none'; }
        if (wing) {
          // Both arrows point the way the air goes. The guide reads where it comes from.
          move(real, `rotate(${turnOf(h, Math.atan2(s.wind[2], s.wind[0]))} 30 32) translate(0 34)`);
          const apparentKnots = Math.round(Math.hypot(a[0], a[2]) * KNOT), trueKnots = Math.round(Math.hypot(s.wind[0], s.wind[2]) * KNOT);
          say(dialText, `felt ${apparentKnots}`); say(dialNote, `true ${trueKnots}`);
          if (sailing()) vane(s, a, apparentKnots, trueKnots);
        } else { say(dialText, `${180 - offOf(h, to)}\u00b0`); say(dialNote, 'to wave'); }
      }
      if (arrows()) scaleText();
    },
    card(host, t) { host.hidden = true; host.replaceChildren(); if (!on.card || !map) return false; host.hidden = false; const p = map.still(host, engine, track, t, on); host.hidden = !p; return !!p; },
    ready: () => Promise.all([fetchMap(), fetchFlows()]), all(yes) { if (yes) { all.kept ||= all.filter(k => on[k]); wear(all); } else if (all.kept) { wear(all.kept); all.kept = null; } apply(); }, // for the rehearsal behind the loading screen: every one of them once, and then his own again. Nothing is saved
    // for the measurement (measure.js): these and no others, his own choice is not saved over. can: those that show anything on this ride
    only(list) { wear(list); apply(); }, get can() { return all.filter(k => k === 'foil' ? fits.foil() : k === 'drift' ? fits.drift() : k === 'forces' ? !!last?.info.forces : k === 'rate' ? !!times() : true); },
    hide() { flows?.clear(); map?.grow(false); },
    // For the film that shows what he saw: which arrows stood there, as bits, and the same ones again. a: { on, vel, tall }
    get arrows() { return arrows() && flows ? 1 + 2 * +!!on.water + 4 * +!!on.wind + 8 * +!!on.drift + 16 * +!!on.his : 0; }, again(t, p, a) { flows?.frame(t, { water: a.on & 2, wind: a.on & 4, drift: a.on & 8, his: a.on & 16 }, p, a.vel, a.tall, wind, true); },
    // ---- quick ways: a tap on the speed, and the pictures in the pause sheet ----
    cycle() { const set = now(), known = [BARE, SOME, SHOWN].map(sorted); if (!known.includes(set) && set) on.own = set; const list = [known[0], known[1], ...(on.own ? [on.own] : []), known[2]], next = list[(list.indexOf(set) + 1) % list.length]; wear(next.split(',')); apply(); save(); return next; },
    row(host) {
      const note = el('span', 'ins-note'); note.setAttribute('role', 'status'); const has = k => k === 'arrows' ? ARROWS.some(a => on[a]) : on[k], can = { foil: fits.foil, forces: () => !!last?.info.forces, rate: () => !!times() }, flip = k => { if (k !== 'arrows') on[k] = !on[k]; else if (has(k)) for (const a of ARROWS) on[a] = false; else on.water = true; }, show = () => { for (const b of host.querySelectorAll('[data-i]')) b.setAttribute('aria-pressed', !!has(b.dataset.i)); }, done = text => { apply(); save(); show(); note.textContent = text; };
      const button = (name, inside, fn) => { const b = el('button', '', inside); b.type = 'button'; b.setAttribute('aria-label', name); b.title = name; b.onclick = fn; return b; }, pics = PICS.filter(([k]) => !can[k] || can[k]()).map(([k, name, d]) => { const word = k === 'dial' && lives.winds ? 'Wind dial' : name, b = button(word, svg(d, '0 0 24 24', ''), () => { flip(k); done(`${word} ${has(k) ? 'on' : 'off'}`); }); b.dataset.i = k; return b; });
      host.replaceChildren(el('div', 'ins-head', el('p', '', el('b', '', 'Instruments'), note), button('All instruments', 'All', () => { wear(SHOWN); done('All on'); }), button('No instruments', 'None', () => { wear([]); done('All off'); })), el('div', 'ins-pics', ...pics)); show();
    },
    // ---- the switches ----
    // extra: one more row for "On the water", of whoever draws there too
    build(host, extra = '') {
      const button = (text, get, fn) => { const b = el('button', '', text); b.type = 'button'; b.get = get; b.onclick = () => { const was = b.getBoundingClientRect().top, page = host.closest('.in'); fn(); show(); if (page) page.scrollTop += b.getBoundingClientRect().top - was; /* a row that comes or goes above does not move this one from under the finger */ apply(); save(); }; return b; }, flip = (k, text, note = '') => { const b = button(text, () => on[k], () => { on[k] = !on[k]; }); if (note) { const s = el('span', '', text); s.append(el('small', '', tell(note))); b.replaceChildren(s); } return b; }, one = (k, v, text) => button(text, () => on[k] === v, () => { on[k] = v; }), group = (name, cls, ...b) => { const e = el('div', cls, ...b); e.setAttribute('role', 'group'); e.setAttribute('aria-label', name); return e; };
      const show = () => { for (const b of host.querySelectorAll('button')) if (b.get) b.setAttribute('aria-pressed', !!b.get()); for (const [row, of] of needs) row.hidden = !of.some(k => on[k] && (!fits[k] || fits[k]())); }, needs = [], only = (row, ...of) => { needs.push([row, of]); return row; }, back = el('input'), much = el('output', '', `${on.back} %`), ask = (cls, text, note, ...seg) => { const s = el('span', '', text); if (note) s.append(el('small', '', note)); return el('div', 'ask' + cls, s, group(text, 'seg', ...seg)); }; back.type = 'range'; back.min = 0; back.max = 100; back.step = 5; back.value = on.back; back.oninput = () => { on.back = +back.value; much.textContent = `${on.back} %`; hud.style.setProperty('--ins-back', on.back / 100); save(); };
      const set = (...b) => el('div', 'ins-set', ...b); /* what belongs together, under its heading */ const drift = flip('drift', 'Current', ''); drift.hidden = !fits.drift(); const fo = flip('foil', 'Foil height', ''); fo.hidden = !fits.foil(); const lift = flip('forces', 'Lift and drag', 'As a graph'); lift.hidden = !last?.info.forces; const fps = flip('rate', 'Frame rate', ''); fps.hidden = !times();
      host.replaceChildren(el('h3', '', 'Numbers and graphs'), set(group('Numbers', 'ins-chips', flip('numbers', 'Numbers', lives.winds ? 'Speed through the water, the wave, power, angle to the wind' : tell('Speed through the water, and the wave where he is')), fo, lives.winds ? flip('dial', 'Wind dial', sailing() ? 'Upwind, steer toward the flagpole to centre it. The thick arc marks the target for felt wind.' : 'Where the wind comes from, seen from the board') : flip('dial', 'Heading', ''), lift, fps), only(el('label', 'row', el('span', '', 'Dark behind the numbers'), much, back), 'numbers', 'foil', 'dial', 'map', 'forces', 'rate')),
        el('h3', '', 'Map'), set(group('Map', 'ins-chips', flip('map', 'During the ride', ''), flip('card', 'After the ride', '')), only(ask(' pair', 'Top of the map', '', one('north', false, 'Shore'), one('north', true, 'North')), 'map', 'card')),
        el('h3', '', 'On the water'), set(extra, group('Arrows', 'ins-chips', flip('water', 'Arrows for the water', ''), flip('wind', 'Arrows for the wind', ''), drift), only(ask('', 'Arrows show the motion', '', one('his', false, 'Seen from land'), one('his', true, tell('As he feels it'))), 'water', 'wind', 'drift')),
        el('h3', '', 'Units'), set(ask('', 'Speed', '', one('speed', 'kmh', 'km/h'), one('speed', 'mph', 'mph'), one('speed', 'kn', 'knots')), ask(' pair', 'Height and length', '', one('len', 'm', 'Metres'), one('len', 'ft', 'Feet')))); show();
    }
  };
  const breach = info => info.breach || (info.foilDepth || 0) + (info.height || 0); // hull height at which the foil comes out of the water
  apply(); return ins;
}
