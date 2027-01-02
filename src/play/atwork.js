// The controls at work, on the page of the game: keeps the log going (scope.js), draws it over the running game, on a replay and into the shared film (scopeview.js), and the arrows in the scene (scopescene.js). Off, there is no canvas, no log and nothing in the ride.
//   const work = createAtWork({ body, game, make, engine, height, set, save, seek, card })     card(id): he tapped a block of the diagram, show what is told of it. make(): another game like this one, to ride a log again. height(x, z, t): the water. set: what was chosen before, '' for off. save(set). seek(t): he drags to that moment, in the pause too
//   work.show('ride'), work.show('')      on, off;  work.on
//   work.frame(t, pose, { still, own, live, room })        once a picture, before the scene is drawn. still: it is paused or a replay, so he can drag through time; own: a film is made, nothing on the page
//   work.names(r)       after the scene is drawn: the names of its marks. r: the clock of the player, none while the ride stands still; clock(t), given at the start, is the same clock for a moment of the ride that is kept
//   work.as, work.again(g, w, h, t, as)       as text, what it was last drawn with while he rode, '' without the view; and the same drawing from that, at the same places: w, h px of the page as it was, g scaled to it
//   work.free                                 the empty rectangle about him, [left, top, right, bottom] from 0 to 1 of the page, null without the view
//   await work.whole(any)                     rides again what was not written down, before a film
//   work.film(g, w, h, t, { foot, pads, west, at })     foot: px that the line of settings takes; pads: how many thumbs are drawn above it, west: one is on the left; any: the set to show when none was on; at: { x, y, w, h }: only there, else the whole picture. Into the film: the set that was on at that moment of the ride, or the one that is on now
//   work.told                                 for the ride's log: [t, set, ...], when which set was on
import { Scope } from './scope.js'; import { drawScope, drawNames, spots, arrange, VIEWS, SCENE } from './scopeview.js'; import { createLegend, keyMode, partsOf } from './legend.js'; import { createPlace } from './place.js'; import { showScope, hideScope } from './scopescene.js';
const known = s => VIEWS.some(([k]) => k === s) ? s : !s || s === '0' || s === 'off' ? '' : 'ride' /* a name that is not known, as in an old link */, SLICE = 5, AHEAD = 2; // ms of a picture that go into riding a log again; s after now that a replay shows
const NONE = () => ({ at: {}, boxes: [], col: null, page: 0, pages: 1, more: null, free: { x: 0, y: 0, w: 0, h: 0 }, first: { at: {}, out: [], free: { x: 0, y: 0, w: 0, h: 0 } } });
export function createAtWork({ body, game, make, engine, height, held, set: was = '', off: gone = [], keep = () => {}, pad, card = null, save = () => {}, seek = () => {}, clock = t => t }) {
  let S = null, C = null, bar = null, more = null, place = null, plan = null, page_ = 0, job = null, idle = null, set = '', open = null, boxes = [], at = null, shown = null, said = [], reel = null, as = '', free = null, names = null, kept = null, tags = null, hid = [], seen = 0; const here = spots(), filmed = spots(); let own_ = 0, was_ = { at: new Map(), rows: new Map() }, last = [NaN, NaN], time = 0, stood = [], step = 0, then = { at: new Map(), rows: new Map() };
  const off = new Set(gone), offAt = t => { let o = off; for (const [at, q] of hid) if (at <= t + 1e-6) o = q; return o; }; // what is taken out of the scene (legend.js), and when in this ride: a film shows what he saw
  const px = () => Math.min(innerWidth, innerHeight) / 390, size = () => Math.max(0.95, Math.min(1.2, px())), note = t => { if (said.at(-1) !== set) { while (said.length && said[said.length - 2] >= t) said.length -= 2; said.push(t, set); } };
  // Inspect a frozen 3D comparison without a toolbar or the large
  // pause sheet across the rider. This choice lasts for this pause only.
  let clearButton = null, clearScene = false;
  let picker = null;
  const views = (open = false) => {
    if (!picker) return;
    const name = VIEWS.find(([id]) => id === set)?.[1] || 'Views';
    picker.textContent = open ? 'Views' : name;
    picker.setAttribute('aria-label', open ? 'Close views' : 'Change view, ' + name);
    picker.setAttribute('aria-expanded', String(open));
  };
  const unclutter = clear => {
    if (clearScene === clear) return;
    if (clear) { views(); tags?.shut(); }
    clearScene = clear;
    body.classList.toggle('clearScene', clear);
    if (clearButton) clearButton.textContent = clear ? 'Show menus' : 'Hide menus';
  };
  const page = () => {
    C = Object.assign(document.createElement('canvas'), { id: 'atwork' }); C.setAttribute('role', 'img'); C.setAttribute('aria-label', 'The controls at work: what is asked and what comes of it'); bar = Object.assign(document.createElement('div'), { id: 'atworkbar', className: 'seg' }); bar.dataset.noRide = ''; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'What is shown of the controls');
    picker = Object.assign(document.createElement('button'), { id:'chooseScope', type:'button' });
    picker.onclick = () => views(picker?.getAttribute('aria-expanded') !== 'true');
    bar.append(picker);
    for (const [k, name] of [['', 'Off'], ...VIEWS, ['csv', 'Copy']] /* in the order of the settings */) { const b = Object.assign(document.createElement('button'), { type: 'button', textContent: name }); b.dataset.k = k; if (k === 'csv') b.title = b.ariaLabel = 'Copy the numbers of this ride as a table'; b.onclick = async () => { if (k !== 'csv') { views(); return W.show(k); } const text = S.csv(); try { await navigator.clipboard.writeText(text); b.textContent = 'Copied'; } catch { b.textContent = 'Not allowed'; } setTimeout(() => { b.textContent = name; }, 1500); }; bar.append(b); }
    clearButton = Object.assign(document.createElement('button'), {
      id:'clearScene', type:'button', textContent:'Hide menus',
      onclick:()=>unclutter(!clearScene)
    });
    bar.append(clearButton);
    document.getElementById('hud').before(C); more = Object.assign(document.createElement('button'), { type: 'button', id: 'atworkmore', hidden: true, ariaLabel: 'More plots', onclick: () => { page_ = (plan?.page ?? 0) + 1; open = null; } }); more.dataset.noRide = ''; body.append(bar, more); place = createPlace({ body, held }); tags ||= createLegend({ body, pad, off, parts: () => S ? partsOf(S, seen, set) : [], put: () => { if (S && !game.replay && game.state === 'ride') hid.push([S.time(S.n), new Set(off)]); keep([...off]); } });
    const hit = e => [...boxes.marks || [], ...boxes].find(b => e.clientX >= b.x && e.clientX <= b.x + b.w && e.clientY >= b.y && e.clientY <= b.y + b.h), to = e => { const b = at.b; if (!b || b.a === undefined || !b.W) return; const f = (e.clientX - b.X) / b.W; seek(Math.max(S.time(S.from), Math.min(S.time(S.n), b.a + (b.b - b.a) * Math.max(0, Math.min(1, f))))); };
    C.onpointerdown = e => { const b = hit(e); if (!b) return; at = { b, x: e.clientX, far: false }; C.setPointerCapture(e.pointerId); }; C.onpointermove = e => { if (!at) return; if (Math.abs(e.clientX - at.x) > 6) at.far = true; if (at.far) to(e); }; C.onpointerup = C.onpointercancel = e => { if (at && !at.far && e.type === 'pointerup') if (at.b.card && card) card(at.b.card); else open = open === at.b.id ? null : at.b.id; at = null; };
  };
  let generation=-1;
  const start = () => {
    if (S && generation!==S.generation) {
      generation=S.generation;
      job=null;
      idle=null;
    }
    if (!S || job || S.whole(game) || !game.plan || idle === game.plan || game.replay) return; job = S.fill(game, make); idle = game.plan; }, go = ms => { if (!job) return true; const end = performance.now() + ms; let r; try { do r = job.next(); while (!r.done && performance.now() < end); } catch (e) { console.warn('the ride could not be run again for the view of the controls', e); r = { done: true }; } if (r.done) job = null; return r.done; };
  // Does this place of the scene lie under a pad? By the camera of the picture before
  const under = own => { const m = engine.vp, w = innerWidth, h = innerHeight, pads = (m && (own ? kept : plan?.room.fixed) || []).filter(f => f.pad); return pads.length ? (x, y, z) => { const q = m[3] * x + m[7] * y + m[11] * z + m[15], a = w * (0.5 + 0.5 * (m[0] * x + m[4] * y + m[8] * z + m[12]) / q), b = h * (0.5 - 0.5 * (m[1] * x + m[5] * y + m[9] * z + m[13]) / q); return q > 0 && pads.some(p => a > p.x - 4 && a < p.x + p.w + 4 && b > p.y - 4 && b < p.y + p.h + 4); } : undefined; };
  // Once he has fallen there is nothing new to write down: a replay and a film go on, the plots stand still at the fall, so that one can read why
  const stays = t => { const n = S.n, end = S.time(n); return t > end && n > S.from && S.v(n, 'fell') > 0 ? end : t; };
  // The names settle by the clock of the player (r, or clock(t) from the ride that is kept), on the page as in the film: so they stand at the same places in both, and in slow motion they do not crawl. Only while the ride stands still, and the view may turn, it is the clock on the wall. A film that begins anew, as a new ride, knows nothing of where they stood before
  const ticks = r => { const real = performance.now() / 1000, a = r !== undefined && last[0] === last[0] ? r - last[0] : real - last[1]; last = [r ?? NaN, real]; return own_ += a >= 0 && a < 0.4 ? a : 1 /* a jump */; }, 
    // Where the names stood is written down whenever one goes elsewhere, for the film of what he saw: stood, by the time of the sea. then: all of them as of the last moment that was asked for
    write = () => { const put = (row, key, is) => { if (stood.length > 60000) { stood.splice(0, 20000); step = 0; } stood.push([time, row, key, is]); }; for (const [k, q] of here.at) { const o = was_.at.get(k); if (!o || o.at !== q.at || o.to !== q.to || o.dx !== q.dx || o.n !== q.n || o.push !== q.push || o.fits !== q.fits) { const { at, to, dx, n, push, fits } = q, is = { at, to, dx, n, push, fits }; was_.at.set(k, is); put(false, k, is); } } for (const [k, o] of was_.at) if (o && !here.at.has(k)) { was_.at.set(k, null); put(false, k, null); } for (const [k, r] of here.rows) if (r.join() !== was_.rows.get(k)?.join()) { was_.rows.set(k, r); put(true, k, r); } },
    stoodAt = t => { if (step && stood[step - 1]?.[0] > t + 1e-6 || step > stood.length) { step = 0; then = { at: new Map(), rows: new Map() }; } for (; step < stood.length && stood[step][0] <= t + 1e-6; step++) { const [, row, k, is] = stood[step]; if (row) then.rows.set(k, is); else then.at.set(k, is); } return then; },
    onFilm = t => { if (clock(t) < filmed.now) Object.assign(filmed, spots()); return filmed; };
  const W = {
    get on() { return set; }, get log() { return S; }, get boxes() { return boxes; }, get plan() { return plan; }, get told() { return said.length ? said.map(v => typeof v === 'number' ? +v.toFixed(2) : v) : undefined; },
    show(k) { k = known(k); if (k === set) return; unclutter(false); tags?.shut(); set = k; open = null; page_ = 0; if (k) { if (!S) S = new Scope(); game.watch = S; idle = null; if (!C) page();
      views();
      for (const b of bar.children) if (b !== clearButton && b !== picker) b.setAttribute('aria-pressed', b.dataset.k === k); } else { game.watch = null; job = null; boxes = []; C?.remove(); bar?.remove(); picker = null; clearButton = null; more?.remove(); tags?.gone(true); /* it is kept: a touch on the page is listened for once */ place?.clear(); C = bar = more = place = plan = free = null; as = ''; if (shown) hideScope(engine.debug); shown = names = null; } body.classList.toggle('atwork', !!k); save(k); },
    begin() { unclutter(false); said = []; hid = [[-1e9, new Set(off)]]; idle = null; Object.assign(here, spots()); stood = []; step = 0; was_ = { at: new Map(), rows: new Map() }; then = { at: new Map(), rows: new Map() }; }, get open() { return !!tags?.open; }, get legend() { return tags?.bounds || null; }, shut() { tags?.shut(); },
    frame(t, pose, { still = false, own = false, live = false, side = -1, over = null } = {}) { // over: null while he rides; after that, is there a page with room for the plots: they stand at the fall and say why
      if (!still && picker?.getAttribute('aria-expanded')==='true') views();
      if (clearButton) {
        const canClear = still && set === SCENE && !own && game.paused && game.state === 'ride' && !body.classList.contains('film');
        if (!canClear) unclutter(false);
        if (clearButton.hidden === canClear) clearButton.hidden = !canClear;
      }
      if (!own) time = t; if (live && (set || said.length)) note(t); const which = own ? W.setAt(t) : set; if (!which || !S) { if (shown) { hideScope(engine.debug); shown = names = null; } if (C) { C.hidden = bar.hidden = more.hidden = true; tags.gone(true); place.clear(); plan = free = null; } if (!own && !still) as = ''; return; } if (still && !own) { start(); go(SLICE); } if (over !== null && !still && !own && (!over || stays(t) === t)) { /* or the wave was over and he never fell: nothing to tell */ if (C) { C.hidden = bar.hidden = more.hidden = true; tags.gone(true); } if (shown) hideScope(engine.debug); shown = names = null; boxes = []; return; } const end = over === true && !still, now = still || end ? stays(t) : t; shown = true; names = showScope(engine.debug, S, t, pose, (x, z) => height(x, z, t), which, under(own), own ? offAt(t) : off); seen = S.at(now); if (own || !C) return; if (seen >= 0) tags.mode(keyMode(S, seen));
      const w = innerWidth, h = innerHeight, r = Math.min(2, devicePixelRatio || 1), W2 = Math.round(w * r), H2 = Math.round(h * r); if (C.width !== W2 || C.height !== H2) { C.width = W2; C.height = H2; } C.hidden = false; tags.gone(false); bar.hidden = !still; C.style.pointerEvents = still ? 'auto' : 'none'; const room = place.read([set, still, side, end, clearScene].join(), live, end), law = S.v(S.at(now), 'law.id') || 0, key = [set, still, side, end, S.kind, page_, law].join(); if (plan?.room !== room || plan.key !== key) { const said = plan; const bare = set === SCENE; /* nothing but the scene: no plot is given a place, and none is drawn */ plan = Object.assign(bare ? NONE() : arrange({ w, h, k: size(), set, kind: S.kind, law, still, fixed: room.fixed, others: room.others, edge: room.edge, side, page: page_, over: end, was: said?.set === set && said.still === still && said.end === end ? said : null }), { room, key, set, still, end }); const F = plan.free; const sky = Object.values(plan.at).filter(b => b.y + b.h < 0.27 * h); if (sky.length) body.style.setProperty('--under', `${Math.max(...sky.map(b => b.y + b.h)) + 6}px`); else body.style.removeProperty('--under'); free = F?.w ? [F.x / w, F.y / h, (F.x + F.w) / w, (F.y + F.h) / h] : null; place.put(plan.at, plan.first?.out); { const s = document.getElementById('speed')?.getBoundingClientRect(), b = tags.button.offsetWidth || 44, e = room.edge, at_ = !still && s?.width ? s.left < 0.3 * w ? [s.right + 8, s.top + (s.height - b) / 2] /* beside his speed */ : [w - e.r - b, s.top + (s.height - b) / 2] /* or in the corner that is free then */ : [w - e.r - 8 - b, bar.getBoundingClientRect().bottom + 8] /* standing still: under the row of what is shown */; const c = end && !still ? plan.col : null, busy = [...room.fixed, ...Object.values(plan.at)], spot = c && ([[c.x - 8 - b, c.y], [c.x + c.w + 8, c.y], [c.x + c.w - b, c.y + c.h + 8], [c.x + c.w - b, c.y - 8 - b]]).find(([x, y]) => x >= e.l && y >= e.t && x + b <= w - e.r && y + b <= h - e.b && !busy.some(f => x < f.x + f.w + 2 && x + b > f.x - 2 && y < f.y + f.h + 2 && y + b > f.y - 2)); /* after the ride his speed is gone and what the ride was worth stands in that corner: so it goes with the plots, at whichever side of them is free */ if (spot) tags.stand(...spot); else tags.stand(still ? at_[0] : place.beside(at_[0], at_[1], b), at_[1]); /* past the picture of the foil, which stands beside his speed too */ } const b = plan.more; more.hidden = !b; if (b) { const low = still ? { x: b.x + b.w - 74, y: b.y + b.h - 26, w: 74, h: 30 } : b; for (const [q, v] of [['left', low.x], ['top', low.y], ['width', low.w], ['height', low.h]]) more.style[q] = `${v}px`; } } /* only when something has changed: never in each picture */
      if (!still && !end && !plan.told) { plan.told = true; const { boxes, col, page, pages } = plan; as = JSON.stringify({ set, k: size(), plan: { boxes, col, page, pages }, keep: room.fixed }); } // when the plan is new
      const g = C.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h); boxes = set === SCENE ? [] : drawScope(g, w, h, now, S, { set, k: size(), plan, ahead: still ? AHEAD : 0, view: at?.far && at.b.a !== undefined ? [at.b.a, at.b.b] : null, open: still ? open : null, still });
    },
    names(r_) { if (!names || !C || C.hidden) return; const r = C.width / innerWidth, g = C.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); drawNames(g, innerWidth, innerHeight, size(), names, engine.vp, plan?.col, [
      ...(plan?.room.fixed || []), ...(plan?.room.words || []),
      ...(tags?.bounds ? [{ ...tags.bounds, said: true }] : [])
    ], { kept: here, now: ticks(r_) }); if (r_ !== undefined) write(); }, // after the scene is drawn: the camera is known only then
    setAt(t) { let k = ''; for (let i = 0; i < said.length && said[i] <= t + 1e-6; i += 2) k = said[i + 1]; return k || set; },
    async whole(any) { if (!any && !set && !said.some(v => v && typeof v === 'string')) return; S ||= new Scope(); start(); while (!go(12)) await new Promise(r => setTimeout(r)); },
    get as() { return as; }, get free() { return free; },
    again(g, w, h, t, as) { if (!as || !S) return []; const A = JSON.parse(as); kept = A.keep; const B = A.set === SCENE ? [] : drawScope(g, w, h, t, S, A); if (names) drawNames(g, w, h, A.k, names, engine.vp, A.plan.col, A.keep, { kept: onFilm(t), now: clock(t), given: stoodAt(t) }); return B; }, // the names of the marks too: the scene of this moment has just been drawn
    film(g, w, h, t, { foot = 0, pads = 0, west = false, at = null, any = '' } = {}) {
      kept = null; const k = W.setAt(t) || any; if (!k || !S) return []; const now = t; t = stays(t); if (at) { ({ w, h } = at); g.save(); g.translate(at.x, at.y); } const m = Math.min(w, h), e = 0.02 * m, i = S.at(t), pad = left => pads === 2 || pads === 1 && west === left, high = 0.262 * m; /* the pads, thumbs.js */ if (i < 0) { if (at) g.restore(); return []; }
      const law = S.v(i, 'law.id') || 0, key = [k, w, h, foot, pads, west, S.kind, law].join(); if (reel?.key !== key) reel = { key, plan: k === SCENE ? NONE() : arrange({ w, h, set: k, kind: S.kind, law, film: true, side: west ? 1 : -1, edge: { t: 0.03 * m, l: e, r: e, b: foot + e }, fixed: [true, false].filter(pad).map(left => ({ x: left ? 0 : w - 0.36 * m, y: h - foot - high, w: 0.36 * m, h: high })) }) }; const B = k === SCENE ? [] : drawScope(g, w, h, t, S, { set: k, plan: reel.plan }); /* the same place in every picture of the film */ if (names) drawNames(g, w, h, m / 390, names, engine.vp, reel.plan.col, [], { kept: onFilm(now), now: clock(now) }); if (at) { g.restore(); for (const b of B) { b.x += at.x; b.y += at.y; } } return B;
    }
  };
  if (known(was)) W.show(was); return W;
}
