// The page of the other craft: craft.html?craft=efoil&place=open. The same water, light, riders and pads as the game, with a loop of its own, so that nothing of the surfing waits for it or can be broken by it. The outing itself is run.js; what is drawn comes from the craft's own look.
// Address: craft, crew (1: alone, where there are two), place (a break, open or flat), rider, stance (1 or -1), size, wind, start (s), and the graphics settings of the game
import { start as first, screen } from '../loading.js'; import { atlasFor } from '../atlas.js'; import { loadFloor, OWN, ownFloor } from '../floor.js'; import { loadCoast } from '../coast.js'; import { WaveEngine } from '../engine.js'; import { CONTACT, FLOW } from '../field.js'; import { createGraphics } from '../graphics.js'; import { windFor } from '../wind.js'; import { watchSize } from '../size.js'; import { BREAKS } from '../breaks.js'; import { OPEN } from '../places.js';
import { places, settings } from '../play/places.js'; import { RIDERS, FIRST_RIDER } from '../play/riders.js'; import { createFigure } from '../play/doug.js'; import { Effects } from '../play/effects.js'; import { createSound, prepareBeside } from '../play/sound.js'; import { axes } from '../play/limbs.js';
import { createPads } from '../input/pads.js'; import { Thumbs, TRAVEL, listen, big, KEYS } from '../input/touch.js'; import { Press, NAMES } from '../input/deed.js'; import { RunIn, TIP, runsAt } from './runin.js'; import { CRAFTS, FALLS, wordOf, clockText } from './crafts.js'; import { createThrottle } from '../input/throttle.js'; import { Breeze } from '../play/breeze.js'; import { watchTaken, oftenLost } from '../play/taken.js'; import { createWindMark } from '../play/windmark.js'; import { createInstruments } from '../play/instruments.js'; import { pull, standing, createCleatMark } from './cleat.js'; import { steers, createTillerMark, tillerLine } from './tiller.js'; import { REASONS } from '../ride/index.js'; import { speakOf, tell } from '../play/words.js'; import { Run, AFTER, padsAs, squared, thumbsAs } from './run.js'; import { createView, VIEWS } from './view.js'; import { VIEWS as SURFED } from '../play/camera.js'; import { createSurfEye } from '../play/surfeye.js'; import { padsOf } from '../play/title.js'; import { createLists, press as tap } from '../play/slowmenu.js'; import { createSlowmo, SLOWER } from '../play/slowmo.js'; import { createPicker } from '../play/picker.js'; import { kept, keep } from '../play/kept.js'; import { dress } from '../play/icons.js'; import { createPauseSheet } from '../play/pausesheet.js'; import { whoButton, sayWho, showFaces } from '../play/sheets.js'; import { createHelpMarks } from './helpmarks.js'; import { createCraftSettings } from './settings.js'; import { BLOWS, KEPT as BLEW, blowsAs, blowsLine } from './blows.js';
import { EFoilRemote } from './remote.js';
import { createCraftMenu } from './menu.js';
import { createHour } from '../hour.js';
import { WEATHER } from '../play/sky.js';
import { createFound } from './found.js'; import { Dolphins, createVisits, podOf } from '../life/dolphins.js'; import { puffed } from '../play/gearsound.js'; import { createTape, SEEN, whole, above } from './tape.js';  import { waveOf } from '../play/replay.js'; import { createAfter } from '../play/after.js'; import { createSeen } from './seen.js'; import { fingersOf } from '../play/thumbs.js'; import { lengthText } from '../play/meters.js'; import { FIELDS } from './run.js'; 
const $ = id => document.getElementById(id), q = new URLSearchParams(location.search), num = (k, d) => q.has(k) && Number.isFinite(+q.get(k)) ? +q.get(k) : d, pickOf = (list, k, or) => Object.hasOwn(list, k ?? '') ? k : or, C = $('gl'), stage = $('stage'), body = document.body;
let halt = () => {}, card = null; let often = false; const gone = watchTaken(C, { stop: () => halt(), lost: () => often = oftenLost('craft.lost'), spent: () => often, fail: e => { const w = first.open ? first : screen('It stopped'); w.again = () => location.reload(); w.failed(`${e.message} Close other apps, then try again.`); }, gl: () => card });
async function start() {
  first.code(); prepareBeside(); /* the noises: made at the first touch they held up the picture for near two seconds */ await first.begin('wave', 'Fetching the water');
  const key = pickOf(CRAFTS, q.get('craft'), 'efoil'), what = CRAFTS[key], list = places().filter(p => !p.made) /* in the canal the water is too thin for a craft, and none is offered there */, place = list.find(p => p.key === q.get('place') || p.use === q.get('place')) || list.find(p => p.key === 'open') || list[0], rider = pickOf(RIDERS, q.get('rider'), FIRST_RIDER), who = rider === 'eleanor' ? FIRST_RIDER : rider /* five years old: she stays with her bodyboard */, stance = num('stance', 1) < 0 ? -1 : 1, crew = what.crew ? num('crew', what.crew) : undefined;
  const graphics = createGraphics({ canvas: C, usual: matchMedia('(pointer: coarse)').matches ? 'medium' : 'high' }), [atlas, Craft, look] = await Promise.all([atlasFor(place.use, OWN.includes(place.use), {}), what.make(), what.look()]); speakOf(RIDERS[who].is); await first.begin('build', 'Drawing the water');
  const saved = (() => { try { return localStorage.getItem(BLEW); } catch { return null; /* private browsing */ } })(), breaks = !place.sea && !place.wake && !place.calm, blew = what.wind !== undefined && breaks ? blowsAs(q.get('blows'), saved) : null /* the boats at a break: where their wind comes from */, usual = place.sea || place.wake || place.calm ? NaN : what.wind ?? NaN, windy = Number.isFinite(usual) && !Number.isFinite(num('wind', NaN)) ? ` Wind ${usual} knots${blew && blew !== 'land' ? ` ${BLOWS[blew].name.toLowerCase()}` : ''}, set for sailing.` : ''; // a day with wind, where nobody asked for another: it is said on the page
  const engine = new WaveEngine(C, atlas, { break: place.use, settings: { ...settings(place, num('size', NaN), num('wind', usual), 'wing', ''), ...(blew && { windDir: BLOWS[blew].dir }) }, ...graphics.start() }); graphics.attach(engine); card = engine.gl; const F = engine.field; if (!F.open) { await first.begin('land', 'Fetching the coast'); const floor = await loadFloor(); if (OWN.includes(F.key)) await ownFloor(floor, F.key); engine.setFloor(floor); const coast = await loadCoast(F.key).catch(() => null); if (coast) engine.addCoast(coast); }
  const sky = q.get('sky') || String(kept().weather || 'as');
  if (Object.hasOwn(WEATHER, sky)) engine.setSky(WEATHER[sky][1]);
  const hour = createHour(engine);
  await first.begin('rider', 'The rider gets dressed'); const man = await createFigure(engine.gl, { rider: who, stance }), wind = windFor(F), air = (x, y, z, t, o) => wind(x, y, z, t, o), run = new Run({ craft: Craft, field: F, air, stance, crew }), scene = await look(engine, man, run.craft), effects = new Effects(), seen_ = createSeen(body, '#gl, #loading, #paused, #home, .send, script'), sound = seen_.ears.over(createSound()) /* what is needed for the film of it: seen.js */, eye = what.surfs && !F.open ? createSurfEye(F, (kept().views)?.surf) : null /* what surfs has the surfer's views, and the one he chose there */, view = eye || createView(F), marks = createHelpMarks(engine, stage);
  // ---------- the thumbs: two pads at fixed places, or WASD and the arrows, which move thumbs of their own on them
  const probe = document.body.appendChild(document.createElement('div')); probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'; let edges = null; const S = watchSize(() => { edges = null; }), edge = () => { if (!edges) { const s = getComputedStyle(probe), n = k => parseFloat(s['padding' + k]) || 0; edges = { left: n('Left'), right: n('Right'), top: n('Top'), bottom: n('Bottom') }; } return edges; };
  const bounds = () => ({ w: S.w, h: S.h, ...edge() });
  const remote = key === 'efoil' ? new EFoilRemote(bounds) : null, thumbs = remote || new Thumbs(bounds), press = new Press(); let ends = null, tapped = false, deed = null;
  const wide = Number(kept().pad); if (wide >= 0.5 && wide <= 1.4) thumbs.travel = TRAVEL * wide; // the size of the thumb circles, chosen in the settings of the ride
  // Which thumb steers and which has the gas, where the craft leaves it open: lines of the Pause sheet, kept for the next outing
  const SIDES = 'craft.thumbs.' + key, sides = { x: false, y: false }, SQUARE = 'craft.square.' + key, both = () => padsAs(Craft.PADS, sides.x, sides.y, Craft.CHOICE); let square = false, begins = !!Craft.CHOICE?.starts; try { const a = localStorage.getItem(SIDES), b = localStorage.getItem(SQUARE), k = JSON.parse(a || '{}'); if (a || b) begins = false; /* he has chosen before: it stays as he had it */ if (Craft.CHOICE) { sides.x = k.x === true; sides.y = k.y === true; square = b === '1'; } } catch { /* private browsing */ } if (begins) { const s = Craft.CHOICE.starts; sides.x = s.x; sides.y = s.y; square = s.square; }
  const hasBars = () => { thumbs.bars = input.pads.map(p => !!p.bar); }, input = { thumbs, get places() { return thumbs.places(); }, size: thumbs.size, pads: both(), ends: null, carve: null, intent: null }, pads = createPads(stage, input); hasBars(); const throttle = Craft.PADS.some(p => p.bar) ? createThrottle(stage) : null; if (!matchMedia('(pointer: coarse)').matches) thumbs.by = 'keys';
  // An unexpected capture loss is a cancellation. After a normal up the pointer is already gone.
  if (remote) stage.addEventListener('lostpointercapture', e => remote.push('cancel', e.pointerId, 0, 0, performance.now()));
  listen(stage, thumbs, {
    onDown: e => { sound.unlock(); if (e.type === 'keydown') remote?.keyDown((e).code); },
    onDrop: () => { if (remote) tapped = false; },
    active: () => state === 'ride' && !remote?.cut
  });
  const sheetMark = run.craft.sheets ? createCleatMark(stage) : null; const helm = sheetMark ? { mark: createTillerMark(stage), does: { course: 0 }, of: run.craft } : null, marksSheet = on => { sheetMark?.draw(thumbs.places()[0], standing(run.craft.sheets), on); helm?.mark.draw(thumbs.places()[1], helm.of.rudder, on, helm.of.lets); }; // the sheet of a sailing boat stays where the thumb leaves it
  // Grip and percentage show the accepted request, fill shows motor input. The gauge reads actual kW.
  const power = on => {
    if (!throttle) return;
    const i = thumbs.bars.indexOf(true), bar = on && i >= 0 ? thumbs.bar(i) : null;
    if (!bar) return throttle.draw(null);
    const a = thumbs.a[i], W = input.pads[i], I = run.craft.info, keys = thumbs.by === 'keys';
    const asks = remote ? I.request || 0 : a.on ? a.m[1].v : Math.max(0, input.ends?.[i].y || 0);
    const words = remote ? { name: W.name + ' ' + Math.round(asks * 100) + '%', down: W.down + (keys ? i ? ' ↓' : ' S' : '') } : W;
    throttle.draw({ bar, asks, gives: I[W.bar] || 0, on: a.on || !!input.ends?.[i].on, words, west: !i, big: big(S.w, S.h), key: keys ? i ? '↑' : 'W' : '', hit: thumbs.keys.has(KEYS[i][2]) });
  };
  const act = $('act');
  // The shoulder of the balance pad. Put the button on the same
  // side when hands are swapped. Keep both active circles disjoint.
  let lastAction = '';
  function positionAction(stand) {
    if (key !== 'efoil') return;
    const i = thumbs.bars[0] ? 1 : 0;
    const p = stand && input.places[i];
    const size = big(S.w, S.h) ? 82 : 64;
    const stamp = p ? [p.x, p.y, p.r, size, i, S.w, S.h].join('/') : '';
    if (lastAction === stamp) return;
    lastAction = stamp;
    act.classList.toggle('balance-side', !!p);
    if (!p) return;
    const reach = p.r + size / 2 + 7;
    // On a tablet the outer edge is much easier to reach. On a
    // landscape phone that space belongs to the camera buttons.
    const outer = (i ? S.w - p.x - edge().right : p.x - edge().left) - size / 2 - 10;
    const dx = big(S.w, S.h) && outer > size
      ? -Math.min(reach * .56, outer)
      : Math.min(reach * Math.SQRT1_2, Math.abs(p.x - S.w / 2));
    act.style.setProperty('--access-x', Math.round(p.x + (i ? -dx : dx)) + 'px');
    act.style.setProperty('--access-y', Math.round(Math.max(edge().top + size / 2, p.y - Math.sqrt(reach ** 2 - dx ** 2))) + 'px');
    act.style.setProperty('--access-size', size + 'px');
  }
  act.onpointerdown = e => {
    e.preventDefault();
    if (remote && (state !== 'ride' || e.button !== 0)) return;
    tapped = true;
    if (remote && run.craft.deed === 'stand') remote.rise(e.pointerId);
    sound.unlock();
  };
  act.onpointerup = act.onpointerleave = () => { tapped = false; };
  act.onpointercancel = e => { tapped = false; remote?.cancelRise(e.pointerId); };
  if (remote) act.onkeydown = e => {
    // When Tab has focused the button, the stage leaves these keys to it.
    if (state !== 'ride' || e.altKey || e.ctrlKey || e.metaKey || (e.code !== 'Space' && e.code !== 'Enter')) return;
    e.preventDefault();
    if (!e.repeat) remote.keyDown(e.code);
  };
  // Square pads, for a craft whose pads carry two things that have nothing to do with each other (the ski: gas and lean): how high the thumb is is the one alone, how far to the side the other alone, and both can be full, in a corner. The keys' thumb stays in the circle
  const choosy = !!Craft.CHOICE && !Craft.CHOICE.whole, squares = () => { body.classList.toggle('squarepads', square); }; squares();
  const checkCut = () => { if (remote && (run.over || run.craft.info.cut)) remote.disarm(); };
  const read = (dt, ms) => {
    checkCut();
    ends = thumbs.read(ms, dt);
    if (sheetMark) ends[0].y = pull(ends[0]);
    if (helm && !helm.does.course && !thumbs.a[1].on && !thumbs.pad[1].some(Boolean)) ends = [ends[0], steers(ends[1], thumbs.keys, helm.of.asks, dt)];
    input.ends = ends;
    if (Craft.CHOICE?.whole) { if (sides.x) ends = [ends[1], ends[0]]; }
    else if (Craft.CHOICE) ends = thumbsAs((ends).map((e, i) => square && thumbs.a[i].on ? e : squared(e)), sides.x, sides.y);
    const c = press.can, m = run.b.mode;
    c.knows = true; c.deed = run.craft.deed ?? null; c.bail = m === 'stand' || m === 'prone' || m === 'kneel' || !!run.craft.bails;
    deed = press.step(dt, thumbs.pressed || tapped, false, thumbs.dropped, thumbs.keys.has('KeyB')).deed;
    if (remote) {
      deed = remote.next(c.deed, deed);
      if (deed) seen = -Infinity; // refresh the label after this frame, even if it has several more ticks
    }
    thumbs.dropped = false;
    return { ends, deed, help: remote ? 0 : 1, course: helm?.does.course };
  };
  // ---------- what is told to the things that are drawn
  let tape = null, reel = null, sender = null; const test = {} /* for tests: a small film */, wide_ = () => { const s = reel?.film?.size; return s ? s[0] / s[1] : S.w / S.h; }; // what is kept of this outing, and what is seen of it now
  let touched = 99 /* s into the outing: the first thumb; the words go soon after it */, state = 'ride', last = 0, seen = 0, t0 = num('start', F.open ? 30 : 0); const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], v = [0, 0, 0], was = [0, 0, 0], wv = [0, 0, 0], W = {}, pt = new Float64Array(3), one = new Float64Array(CONTACT.stride), many = new Float64Array(CONTACT.stride * 64), flow = new Float64Array(FLOW.stride * 64);
  const E = { p: null, nose: X, right: Z, up: Y, v, water: W, load: 1, lean: 0, height: 0, speed: 0, riding: false, wind: wv, long: scene.long, foil: scene.foil, mast: scene.mast, mass: 0 }, opt = { dt: 0, t: 0, tow: null, wind: wv, head: [0, 0, 0], effort: 0, mood: 'calm', wet: 0.4, why: '', ask: 0, sea: (x, y, z, near) => { pt[0] = x; pt[1] = y + 0.3; pt[2] = z; F.contactMany(pt, now, one, 1); return Math.abs(one[0] - near) < 4 ? one[0] : near + 0.2; }, waters: (P, n, O) => { F.contactMany(P, now, many, n, 0.5, flow); for (let i = 0; i < n; i++) { O[3 * i] = many[i * CONTACT.stride]; O[3 * i + 1] = many[i * CONTACT.stride + CONTACT.u]; O[3 * i + 2] = flow[i * FLOW.stride + FLOW.w]; } } }, heard = { speed: 0, wind: 0, height: 0, kind: scene.kind, place: place.key, wave: { height: 0, dist: 400, breaking: 0, side: 0 }, inTube: 0, under: 0, spray: 0, pace: 1 }; let now = 0, padsAt = -1e9, clear = null; // clear: what the pads leave free of the picture
  // The instruments, the map and the wind of the ride, what is on being one choice for both pages. A boat that sails has the wing's: streaks in the air, the arrow by the speed, the dial with both winds
  const sails = what.wind !== undefined, breeze = new Breeze(), blows = createWindMark($('breeze')), ins = createInstruments($('hud'), { engine, wind, tell, times: () => graphics.times }), told_ = { info: {}, vel: v, board: v, gap: 0, ny: 1, rise: 0, white: 0, tube: 0, tall: 0, wind: wv, up: false, shown: false, real: 0 }, info = {}; let spent = 0 /* s of the player in this picture */; $('breeze').hidden = !sails; if (sails) breeze.prepare(engine);
  const measures = (dt, t, D, I) => { Object.assign(info, I); info.heading = Math.atan2(X[2], X[0]); info.waterSpeed = Math.hypot(v[0] - W.u, v[2] - W.w); if (!Array.isArray(I.apparent)) info.apparent = undefined; /* a boat tells only how strong it is: the dial finds the way itself */ info.mode = run.b.mode;
    const o = told_; o.info = info; o.speed = Number(I.speed) || 0; o.board = D; o.gap = W.d || 0; o.ny = W.ny; o.rise = v[1]; o.white = W.rough || 0; o.up = !run.over; o.shown = state === 'ride'; o.says = wordOf(run.b.mode, run.craft.advice, I); o.real = dt > 0 ? spent : 0; ins.frame(dt, t, o); };
  // Dolphins, on some days (dolphins.js): each time the page is opened is a visit. They come to the bow of a boat, and stay a few metres beside a small board
  const pods = new Dolphins(), today = createVisits({ always: q.get('dolphins') === '1' }).at(place.key), small = (scene.long || 0) < 2.5; pods.of = () => podOf(today, outings); pods.keep = () => run.pose && { p: E.p || run.craft.at }; pods.boat = () => E.p && E.riding ? { p: E.p, v, ...small ? { gap: 5 } : { bow: scene.long / 2 } } : null;
  engine.extras.push(pods, scene, effects, breeze); const own = (scene).gear, found = own ? null : createFound(engine, man, scene, kept().under); if (own) own.look = kept().under; else engine.extras.push(found); // last, over everything; the e-foil's gear has the sign already addEventListener('resize', () => { engine.resize(S.w, S.h, graphics.dpr); });
  engine.resize(S.w, S.h, graphics.dpr);
  function draws(dt) { // everything that follows from the pose of this moment
    const kept_ = reel && tape.at(reel.t), pose = kept_ ? kept_.pose : run.pose, D = pose.board?.p || pose.p, t = now = kept_ ? reel.t : run.shown ?? run.t, I = kept_ ? kept_.info : run.craft.info, over = kept_ ? kept_.over : !!run.over; axes(pose.board?.q || pose.q, X, Y, Z); if (dt > 0) for (let i = 0; i < 3; i++) { const n = (D[i] - was[i]) / dt; v[i] = Math.abs(n) < 60 ? n : 0; } for (let i = 0; i < 3; i++) was[i] = D[i]; run.craft.ocean?.surface?.(D[0], D[1], D[2], t, null, W); const s = F.contact(D[0], D[1] + 0.5, D[2], t).surface; W.u ??= 0; W.v ??= 0; W.w ??= 0; W.nx = s.nx; W.ny = s.ny; W.nz = s.nz; wind(D[0], D[1] + 1.5, D[2], t, wv);
    if (sails) breeze.follow(!engine.cuts?.has('breeze'), wv, D, D[1] - (W.d || 0), t); if (!reel) measures(dt, t, D, I);
    E.p = D; E.com = pose.rider?.com; E.height = Math.max(0, D[1] - s.y); E.speed = Math.hypot(v[0], v[2]); E.riding = !over; E.wet = scene.wet; E.lean = pose.rider?.lean || 0; opt.dt = dt; opt.t = t; opt.why = over && run.over || ''; opt.effort = 0.3 + 0.4 * (I.trigger || 0); opt.mood = over ? 'panic' : E.speed > 8 ? 'joy' : 'calm'; opt.ask = !reel && ends?.[1].x || 0; for (let i = 0; i < 3; i++) opt.head[i] = D[i] + X[i] * 12 + (i === 1 ? 1 : 0);
    scene.update(pose, opt, I); if (found) { found.hull.p = D; found.hull.q = pose.board?.q || pose.q; } scene.throws?.(dt, effects, W); if (dt > 0) effects.update(dt, t, E); engine.focusZ = D[2]; if (eye && performance.now() - padsAt > 400) { padsAt = performance.now(); clear = state === 'ride' ? padsOf([...document.querySelectorAll('.pad')].map(e => e.getBoundingClientRect()), innerWidth, innerHeight) : null; } let cam = reel?.film?.saw ? seen_.eyes.at(t) : reel && (reel.film || Object.hasOwn(SEEN, reel.name)) ? from(reel.name, t, D, pose.board?.q || pose.q) : eye ? eye.step(dt, t, { p: D, q: pose.board?.q || pose.q, nose: X, v, com: pose.rider.com, over, aspect: wide_(), pads: clear }) : (view).step(dt, t, { p: over && pose.rider?.com || D, nose: X, v, far: run.craft.far || 6.5, long: scene.long, wide: S.w / S.h }); if (reel && !reel.film && !Object.hasOwn(SEEN, reel.name)) cam = above(cam, S.w / S.h); shot = cam; const helps = reel?.film?.saw ? seen_.helps(t) : over || reel || state === 'over' ? [] : [...run.craft.helps?.() || [], ...atwork ? run.craft.forces?.() || [] : []].map(h => ({ ...h, word: tell(h.word) })); marks.show(helps, D, X, Y, Z); if (reel?.film) { const A = reel.film.saw && seen_.aids.at(t); if (A && !A.over && A.on) ins.again(t, D, A); else ins.hide(); } engine.render(t, cam); if (reel?.film) return; marks.names(); /* in a film they are on the page that is laid over it */
    const near = F.open ? 0 : 1; heard.speed = E.speed; heard.wind = Math.hypot(...wv); heard.height = E.height; heard.wave.height = near * F.def.scale * F.s.size; heard.wave.dist = 60; heard.wave.breaking = near * 0.8; if (dt > 0) { const m = over ? null : scene.hum?.(I); if (m) sound.motor(m, m.who || 'tow'); sound.update(dt, heard); if (!reel && pods.count) for (const b of pods.breaths(cam)) { const k = puffed(b.d); if (k) sound.event('puff', k, b.side); } }
    if (!reel && dt > 0) { const T = tape ??= createTape(run.pose, run.craft.info); T.push(t, run.pose, run.craft.info, over); seen_.picture(t, heard.pace, T.end === t, () => ({ cam, helps, heard, fingers: { P: fingersOf(thumbs.a, input.ends), word: pressed() }, aid: { on: over ? 0 : ins.arrows, over, vel: v } })); }
  }
  // ---------- seen again: the last two minutes, with the bar of the ride (replaybar.js) and, besides the views of this page, those of its cameras that need no breaking wave (tape.js)
  let shot = null; const from = (k, t, D, q) => { const top = (x, z, t) => F.contact(x, 1e3, z, t).surface.y, w = F.open || !F.wave ? { dir: 1, L: 8, top, clear: (x, z) => top(x, z, t) + 1.5 } : waveOf(F, t, { board: { p: D, q: D } }); const c = tape.camera(k, w, wide_()); return scene.tall ? whole(c, D, q, scene.long, scene.tall, wide_(), (x, z) => top(x, z, t)) : c; };
  let upTo = 0; const DEED = FIELDS.indexOf('deed'), pressed = () => { let w = 0; if (upTo > run.count) upTo = 0; for (; upTo < run.count; upTo++) w = run.log[upTo * FIELDS.length + DEED] || w; return w; }; // a press lasts one step, and a picture stands for several
  const came = new Map(), fresh = (mode, s) => { if (!came.has(mode)) came.set(mode, s); const from = came.get(mode); return s < (from > 0.5 ? from + 6 : Math.min(12, touched + 3)); }; // came: s into the outing, when he was first so. He stands up long after the first words went
  const tip = $('hint'), hint = text => { if (tip.textContent !== text && text) tip.textContent = text; tip.classList.toggle('on', !!text); }; tap($('speed'), () => { if (state === 'ride') ins.cycle(); }); let told = '', lastPower;
  const panel = () => {
    const I = run.craft.info;
    lastPower = I.request;
    $('kmh').textContent = ins.speed(I.speed); $('unit').textContent = ins.unit; if (sails) blows(wv, view.cam); const row = what.gauges.map(([k, unit, f]) => { const n = k === 'knots' && ins.unit === 'knots' ? NaN /* that is the speed above */ : I[k]; return Number.isFinite(n) ? `<span>${`${f(n)} ${unit}`.replace(/ /g, '\u00a0')}</span>` : ''; }).filter(Boolean).join('   '); if (told !== row) $('gauges').innerHTML = told = row;
    const d = run.over || remote && state !== 'ride' ? null : run.craft.deed;
    positionAction(d === 'stand');
    const label = run.craft.names?.[d] || NAMES[d] || '';
    act.hidden = !label;
    if (act.textContent !== label) act.textContent = label;
    const says_ = state === 'ride' && !run.over && run.craft.advice; hint(says_ && what.tips[says_] ? tell(what.tips[says_]) : state === 'ride' && !run.over && fresh(run.b.mode, run.t - run.start.t) ? tell(run.start.runs && run.b.mode === 'sail' ? TIP : (first_ && begins ? first_ : outings === 2 && breaks && !F.open && what.tips.waves && run.b.mode === 'prone' ? what.tips.waves : what.tips[run.b.mode] || '') + (run.b.mode === 'sail' ? windy : '')) : ''); };
  // The Pause sheet of the ride with the lines of this page: begin again, what the hands do, the forces where they act, one aboard or two, and the two ways out
  const KEPT = 'craft.atwork', get = k => { try { return localStorage.getItem(k); } catch { return null; /* private browsing */ } }, set = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private browsing */ } }; let atwork = get(KEPT) === '1';
  const axes_ = !Craft.CHOICE ? [] : Craft.CHOICE.whole ? ['y'] : ['x', 'y'], left = k => (k === 'x' || !!Craft.CHOICE.whole) !== sides[k]; // which thumb steers and which has the gas, where the craft leaves it open; kept for the next outing
  const keeps = () => { set(SIDES, JSON.stringify(sides)); if (choosy) set(SQUARE, square ? '1' : '0'); begins = false; }; // both, so that one choice does not undo the other
  const FIRST = 'craft.first.' + key; let first_ = begins && Craft.CHOICE.first && get(FIRST) !== '1' ? Craft.CHOICE.first : ''; if (first_) set(FIRST, '1');
  const blow = blew && blowsLine({ now: blew, put: k => set(BLEW, k) }), anew = () => { if (!blow || blow.chosen() === blew) return begin(); const u = new URL(location.href); u.searchParams.delete('blows'); u.searchParams.delete('in'); location.replace(u); /* another wind makes another sea: the page is fetched again */ };
  // Run in on a wave (runin.js): it needs the wind from the sea, so it brings it along. R and Again then begin on a wave too, Start again outside as ever
  const surfs = !!blow && !F.open && runsAt(key, place.use), runIn = () => { runs = true; if (blew === 'sea' && blow.chosen() === 'sea') return begin(); set(BLEW, 'sea'); const u = new URL(location.href); u.searchParams.set('blows', 'sea'); u.searchParams.set('in', '1'); location.replace(u); };
  const choose = createCraftMenu($('home'), () => ({
    boat: key, rider: who, place, stance, crew, sky, hour: hour.now, size: num('size', NaN), wind: num('wind', NaN), blows: blow ? blow.chosen() : undefined, runs
  }));
  const lines = [{ id: 'fresh', text: 'Start again', pic: 'again', short: 'Again', does: () => { runs = false; anew(); } }, ...surfs ? [{ id: 'runin', text: 'Run in on a wave', pic: 'wave', short: 'Wave', does: () => runIn() }] : [], ...blow ? [blow.line] : [], { id: 'atwork', text: 'Controls at work', pic: 'gauge', short: 'Forces', may: () => !!run.craft.forces, on: () => atwork, does: () => { atwork = !atwork; set(KEPT, atwork ? '1' : '0'); shows(); draws(0); } },
    ...axes_.map(k => ({ id: 'side-' + k, text: Craft.CHOICE[k], pic: 'pads', now: () => left(k) ? 'Left thumb' : 'Right thumb', tells: () => `${Craft.CHOICE[k]}: ${left(k) ? 'left' : 'right'} thumb. Tap to change`, does: () => { sides[k] = !sides[k]; if (Craft.CHOICE.whole) sides.x = sides.y; input.pads = both(); hasBars(); keeps(); pads.lay(); sheet.fresh(); } })),
    ...choosy ? [{ id: 'square', text: 'Pads', pic: 'pads', now: () => square ? 'Square' : 'Round', tells: () => `Thumb pads: ${square ? 'square, height and side do not mix' : 'round'}. Tap to change`, does: () => { square = !square; keeps(); squares(); sheet.fresh(); } }] : [],
    ...helm ? [tillerLine(helm.does)] : [],

    { id: 'film', text: 'Replay', pic: 'film', may: () => !!tape && tape.end - tape.start >= 1.5, does: () => watch() }, { id: 'share', text: 'Share', pic: 'share', may: () => !!sender && !!tape && tape.end - tape.start >= 1.5, does: () => sender.open() }, null, { id: 'optPause', text: 'Settings', pic: 'options', does: () => setup.open() }, Object.assign(whoButton(choose), { id: 'toHome' }), null, { id: 'quit', text: 'Quit', pic: 'quit', red: true, does: () => location.assign('play.html') }];
  const setup = createCraftSettings({ graphics, ins, sound, onChange: () => draws(0), onClose: () => { stand(); panel(); } });
  const sheet = createPauseSheet($('paused'), lines, { onResume: () => pause() }), shows = () => { body.classList.toggle('forces', atwork && !!run.craft.forces); }, stand = () => sheet.show(input.places, (p => !!p && p.x < innerWidth / 2)(input.places[1] || input.places[0])); shows(); addEventListener('resize', () => { if (state === 'paused') requestAnimationFrame(() => { draws(0); stand(); }); /* the picture is made anew at its new size, and nothing else draws it while he rests */ });
  // The round buttons, their lists and slow motion: the very ones of the ride. The speed of time is one choice for both pages, the view one of this page
  const VIEWED = 'craft.view', goes = () => state === 'ride', chose = kept(), slowly = p => SLOWER.includes(p), time = { pace: slowly(chose.pace) ? chose.pace : 1 }, places_ = () => state === 'ride' ? input.places : null, lists = createLists({ stage, places: places_, bar: i => thumbs.bar(i) }); try { if (!eye) view.use(localStorage.getItem(VIEWED) || ''); } catch { /* private browsing */ }
  dress($('tools')); const slowmo = lists.add(createSlowmo($('slower'), { body, set: () => time.pace, put: p => { time.pace = p; keep({ pace: p }); }, last: slowly(chose.slowly) ? chose.slowly : undefined, onLast: p => keep({ slowly: p }), may: goes, pad: lists.onPad })), picker = lists.add(createPicker(body, { camera: view, stage, said: $('viewName'), button: $('view'), tell, called: k => eye ? SURFED[k] : VIEWS[k].name, places: places_, onPad: lists.onPad, keys: () => eye ? eye.keys : Object.keys(VIEWS), choose: k => { view.use(k); if (eye) keep({ views: { ...kept().views, surf: k } }); else try { localStorage.setItem(VIEWED, k); } catch { /* private browsing */ } }, may: goes }));
  let back = 'ride'; const pause = () => { if (state === 'paused') to(back); else if (goes()) { back = state; to('paused'); sender?.snap(() => draws(0)); } }; tap($('pause'), pause);
  addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || sender?.shown || body.classList.contains('picking')) return; if (body.classList.contains('options')) { if (k === 'escape') setup.close(); } else if (reel && k !== 'r') { if (k === 'escape') leave(); } else if (k === 'escape' && lists.open) lists.shut(); else if (k === 'escape' || k === 'p') pause(); else if (k === 'r' && state !== 'over') anew(); else if (k === 't') slowmo.tap(); else if (k === 'c') picker.step(e.shiftKey ? -1 : 1); }); // as in the ride; V is the list's own
  const to = s => {
    if (remote && (s === 'paused' || state === 'paused')) {
      remote.pause(state === 'ride' ? performance.now() : undefined);
      tapped = false;
      act.hidden = true;
      seen = -Infinity;
    }
    state = body.dataset.state = s; if (!goes()) lists.shut(); const rests = s === 'paused' || s === 'over'; if (rests) hint(''); body.classList.toggle('paused', s === 'paused'); if (s === 'paused') stand(); };
  let runs = surfs && blew === 'sea' && q.get('in') === '1', riding = null, fell = 0; /* s of the player since he fell: the page that comes then does not wait ten times as long because time runs slowly */ let outings = 0; /* begun since the page was loaded */ const begin = () => { outings++; if (reel) leave(); after.hide(); tape?.clear(); sender?.forget(); effects.reset(); scene.fresh(); found?.fresh(); view.cut(); press.clear();
    if (remote) { remote.begin(); tapped = false; press.wish = 0; press.asked = false; upTo = 0; }
    run.begin(runs && (riding ??= new RunIn(F)).next(t0) || run.spot(t0)); ins.start({ open: F.open, dir: F.def.dir || 1, start: run.start }, key, { winds: sails, foil: !!what.foils, sits: sails }); touched = 99; fell = 0; came.clear(); seen_.begin(run.start.t); to('ride'); slowmo.fresh(); lists.flow.jump(slowmo.pace);
    if (remote) { panel(); power(true); }
  };
  // The ring of the ride (after.js), with what this craft tells of itself: how it ended, what to do otherwise, how fast, how far, how long, and one number of its own (crafts.js)
  // The old e-foil lesson prescribed partial power from the last command alone.
  let said = [], sums = ''; const over = () => { first_ = ''; const I = run, fast = `${ins.speed(ins.track.top || I.top) /* as its map says */} ${ins.unit}`, far = lengthText(I.metres, ins.on.len), secs = Math.max(0, I.t - I.wait - I.start.t), own = what.own && what.own[2](I.most[what.own[0]] || 0); said = [FALLS[I.over] || I.craft.reasons?.[I.over] || REASONS[I.over] || 'The ride is over.', remote ? '' : I.craft.lesson || ''].filter(Boolean).map(l => tell(l)); sums = `${far}, top speed ${fast}`;
    const few = [{ value: fast, name: 'top speed', best: false }, { value: far, name: 'covered', best: false }, { value: clockText(secs), name: 'on the water', best: false }, ...own && parseFloat(own) > 0 ? [{ value: own, name: what.own[1], best: false }] : []]; to('over'); ins.hide(); after.show({ lines: said, head: said.length, few }, { again: 'Again', open: F.open, map: host => ins.card(host, now), seen: 0 /* he has seen the fall by now */ }); sender?.snap(() => draws(0)); };
  // Seen again, from the ring or from the Pause sheet, which come back when it is over. It begins so many s before he fell, or before now; the bar goes back to the first that is kept
  let home = 'over', own_ = ''; const theirs = eye ? Object.fromEntries(eye.keys.map(k => [k, SURFED[k]])) : Object.fromEntries(Object.entries(VIEWS).map(([k, v]) => [k, v.name])), views_ = { ...SEEN, ...theirs };
  const cuts = () => { if (reel && reel.t < tape.start + 0.02) v.fill(0); /* he set off from rest, and the dolphins beside him go by his speed */ effects.reset(); scene.fresh(); found?.fresh(); view.cut(); if (reel && Object.hasOwn(theirs, reel.name)) view.use(reel.name); /* after the cut, which forgets what he asked for */ }, start = name => { home = state; own_ = view.name; ins.hide(); reel = { t: Math.max(tape.start, (run.over ? run.t - run.wait : tape.end) - (home === 'over' ? 12 : 8)), name }; seen_.ears.telling = true; /* what is told again is not written down */ to('again'); };
  const after = createAfter(body, { replay: { get length() { return tape && tape.end - tape.start >= 1.5 ? tape.length : 0; }, wave: !F.open }, cameras: views_, keys: () => Object.keys(views_), pace: () => time.pace, thumb: () => { const p = input.places[1] || input.places[0]; return p && { x: p.x, y: p.y, d: 2 * p.r }; }, onAgain: () => anew(), onMenu: choose, onHome: () => location.assign('play.html'), onSeek: t => { if (reel) reel.to = t; },
    onReplay: k => { if (reel) reel.name = k; else start(k); cuts(); draws(0); }, onStop: () => { if (!reel) return; reel = null; seen_.ears.telling = false; view.use(own_); cuts(); to(home); draws(0); }, share: { can: true, forget() {}, picture() {}, send: () => sending().then(() => { sender.open(); return 'shared'; }, () => 'failed') } });
  sayWho({ face: who, rider: RIDERS[who].name, place: place.name }); // on the Pause sheet and in the ring: both are there now
  const watch = () => { if (!tape?.length || reel) return; if (state === 'over') after.reel(true); else after.film(); }, leave = () => after.reel(false);
  const rolls = real => { const r = reel, b = tape.end; let dt = after.held ? 0 : real * after.pace; if (r.to !== undefined) { r.t = r.to; r.to = undefined; dt = 0; cuts(); } r.t = Math.min(b, r.t + dt); heard.pace = after.pace; after.seen(r.t, tape.start, b); pads.draw(false); power(false); marksSheet(false); draws(dt); };
  addEventListener('keydown', e => { if (remote && state === 'over' && e.repeat && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); return; }
    if (!body.classList.contains('picking') && state === 'over' && after.state === 'card' && (e.code === 'Space' || e.code === 'Enter') && e.target === body) { e.preventDefault(); anew(); } });
  const page = (window).craft = { run, engine, pods, scene, effects, view, thumbs, watch, over, roll: rolls, film: (k, t) => { after.film(k); if (reel) reel.to = t; rolls(0); } /* for tests */, after, views_: Object.keys(views_), get shot() { return shot; }, get reel() { return reel; }, get tape() { return tape; }, graphics, ins, breeze, seen: seen_, get sender() { return sender; }, test, lists, slowmo, picker, sheet, input, begin, picture: draws, panel, hold: q.has('hold'), get state() { return state; } }; // hold: the clock is somebody else's, for pictures and tests: craft.run.tick() and craft.picture()
  // ---------- Share: the sheet and the film of the ride. The stage of the film is this page itself, each picture drawn from the tape
  const stage_ = ({ view: k, size, t }) => {
    const was = reel, held = page.hold, own = view.name, R = { t, name: k, film: { size, saw: k === 'ride' } }, anew = () => { R.t = t; cuts(); }; page.hold = true; reel = R; body.classList.add('film'); anew();
    return { get t() { return R.t; }, begin(size) { R.film.size = size; anew(); }, step(dt) { engine.resize(...R.film.size, 1); R.t = Math.min(tape.end, R.t + dt); draws(dt); }, end() { reel = was; body.classList.remove('film'); view.use(own); cuts(); page.hold = held || gone.taken; engine.resize(S.w, S.h, graphics.dpr); ins.hide(); if (!gone.taken) draws(0); } }; };
  const sides_ = () => [Craft.CHOICE && (sides.x || sides.y) && 'thumbs swapped', square && 'square pads'].filter(Boolean).join(', '), wave_ = F.open ? null : +(F.def.scale * F.s.size).toFixed(2);
  let coming = null; const sending = () => coming ??= import('./send.js').then(m => { sender = m.createSending({ body, canvas: C, engine, run, seen: seen_, key, place: { key: place.use, set: F.s }, crew, stance, createSound, tape: () => tape, stage: stage_, test, words: () => run.over ? [...said, sums] : [`${lengthText(run.metres, ins.on.len)} so far, top speed ${ins.speed(ins.track.top || run.top)} ${ins.unit}`],
    told: () => ({ place: place.name, wave: wave_, waveSays: wave_ ? lengthText(wave_, ins.on.len) : '', rider: RIDERS[who].hidden ? 'a rider of their own' : RIDERS[who].name, craft: what.name, view: view.name, pace: time.pace, quality: graphics.name, sides: sides_() }) }); }).catch(e => { coming = null; /* asked for again, it is tried again */ throw e; });
  halt = () => { page.hold = true; sound.dispose(); }; document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'ride') pause(); }); // he went to another app
  begin(); run.advance(1 / 60, read, performance.now()); draws(1 / 60); for (const by = performance.now() + 8000; pods.coming && performance.now() < by;) await new Promise(r => setTimeout(r, 16)); /* on their day the dolphins are made behind the bar, not during the ride */ first.ready(); showFaces(); panel(); pads.draw(true); power(true); marksSheet(true); page.ready = true; setTimeout(() => sending().catch(e => console.warn('nothing to share with', e)), 1500); // once he is on his way: no wait for it, and the button is there when it is
  const frame = ms => {
    requestAnimationFrame(frame); if (page.hold || sender?.shown || gone.taken || document.hidden || !graphics.due(ms)) return; const real = spent = Math.min(0.1, (ms - (last || ms)) / 1000); graphics.tick(ms - last); last = ms; if (reel) { rolls(real); return; } if (thumbs.sticks(navigator.getGamepads?.())) thumbs.by ||= 'touch'; if (state === 'paused') return; lists.watch(state === 'ride' ? input.ends : null, real); const dt = real * lists.go(slowmo.pace, real); heard.pace = lists.flow.pace; // only the clock of the page: the steps of the outing are as long as ever
    if (state === 'ride' || run.wait < AFTER) { run.advance(dt, read, ms); checkCut(); if (ends?.some(e => e.on)) touched = Math.min(touched, run.t - run.start.t); draws(dt); if (run.over && (run.wait > 1.6 || (fell += real) > 4) && state !== 'over') over(); } (runs ? riding : run.craft.takesOff)?.think(state === 'over' ? 6 : 1); /* the kayak's next wave, looked for a little at a time */
    if (ms - seen > 100 || remote && (remote.cut && !act.hidden || run.craft.info.request !== lastPower)) {
      seen = ms; panel();
    }
    pads.draw(state === 'ride' && !run.over); power(state === 'ride' && !run.over); marksSheet(state === 'ride' && !run.over);
  };
  requestAnimationFrame(frame);
}
start().catch(e => { if (gone.taken) return gone.reopen(); console.error(e); first.again = () => location.reload(); first.failed('This craft could not be loaded. Check the connection and try again.'); });
