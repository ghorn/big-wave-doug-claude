// The touch controls for any page: one element in, one intent out. The pads have fixed places, input.places; createPads() in pads.js draws them, with input.pads for the words.
//   const input = createInput(host, { scheme: 'one', swap: false, assist: 'expert' });
//   input.set('wing', 'stand');                                        // which board, and what he is doing
//   each step: input.update(dt, { heading, speed, stance, tack, mode, wave, down, water }); ride.step(t, dt, input.intent);
// mode: the pose's own word for what he is doing. wave: { dir, speed, open } on a breaking wave, else null; see fit.js.
// down (wings only): the heading the wind blows to, radians. water: speed through the water, m/s. Both may be missing.
// tack (wings only): +1 with the wind from the right, -1 from the left; tackOf(pose, heading) reads it off the pose. real: false for the stand-in's scales.
// heading (radians, as in the pose) is needed by "look", which holds a compass direction. host may contain buttons: touches on them are left alone, as is anything marked data-no-ride.
import { WISH, Press } from './deed.js'; import { Thumbs, listen, TRAVEL } from './touch.js'; import { Controls } from './controls.js'; import { boatLaw } from './asks.js'; import { SCHEMES, schemesFor } from './schemes.js'; import { PRESETS, DIALS } from './assist.js'; export { presetsFor } from './assist.js'; import { lines, padsFor } from './lessons.js'; import { neutral, clamp } from './intent.js'; export { tackOf } from './fit.js';
export const KINDS = ['surf', 'surffoil', 'wing', 'lie'], PHASES = ['prone', 'kneel', 'stand', 'tow', 'swim', 'fallen', 'sit'];
// lines: the three teaching lines for the first board of each scheme. linesFor() words them for a board, swapped hands and the two thumb directions (rise: thumb up flies higher, gas: thumb up is power).
export const linesFor = (id, kind = SCHEMES[id].kinds[0], o = {}) => lines(id, kind, o);
export const schemes = Object.keys(SCHEMES).map(id => ({ id, name: SCHEMES[id].name, idea: SCHEMES[id].idea, kinds: [...SCHEMES[id].kinds], thumbs: SCHEMES[id].thumbs, lines: linesFor(id) }));
export const presets = Object.keys(PRESETS).map(id => ({ id, ...PRESETS[id] }));
const AGAIN = 1500; // ms within which a small child taps Bail the second time
const LIMP = { swim: true, fallen: true };

export function createInput(host, { scheme = 'one', swap = false, assist = 'expert', kind = 'surf', phase = 'stand', stance = 1, rise = false, gas = true, moves = false, real = true, travel = TRAVEL, onDown, onDrop, active } = {}) {
  const doc = host.ownerDocument, win = doc.defaultView, probe = doc.createElement('div'); probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'; doc.body.appendChild(probe);
  // The host's own box, and how far the notch and the home bar reach into it
  // Asked of the page once and kept until it is another one: asked in a frame in which words have changed, it makes the page lay everything out at once. size.js sends 'resize' for every change, also for those of the notch.
  let kept = null; win.addEventListener('resize', () => { kept = null; }, true); if (win.ResizeObserver) new win.ResizeObserver(() => { kept = null; }).observe(host);
  const size = () => { if (kept) return kept; const o = ask(); if (o.w && o.h) kept = o; return o; }, ask = () => { const r = host.getBoundingClientRect(), s = win.getComputedStyle(probe), v = k => parseFloat(s[k]) || 0; return { w: r.width, h: r.height, left: Math.max(0, v('paddingLeft') - r.left), top: Math.max(0, v('paddingTop') - r.top), right: Math.max(0, v('paddingRight') - (win.innerWidth - r.right)), bottom: Math.max(0, v('paddingBottom') - (win.innerHeight - r.bottom)) }; };
  const thumbs = new Thumbs(size), style = { touchAction: 'none', userSelect: 'none', webkitUserSelect: 'none', webkitTouchCallout: 'none' }, was = {}; for (const k in style) { was[k] = host.style[k]; host.style[k] = style[k]; }
  const his = [{ on: false, x: 0, y: 0 }, { on: false, x: 0, y: 0 }], NONE = [false, false]; let known = '', which = NONE; const steers = () => { const k = controls.scheme + input.kind + controls.swap + controls.moves; if (k !== known) { known = k; which = padsFor(controls.scheme, input.kind, { swap: controls.swap, rise: controls.rise, gas: controls.gas, moves: controls.moves, mode: 'stand' }).map(p => p?.left === 'Left' && p.right === 'Right'); } return which; };
  const deed = new Press(); let button = false; const hit = k => win.performance.now() - thumbs.hits.get(k) < 1000 * WISH; /* pressed since the last step, however short: at 30 pictures a second a quick tap is down and up between two. Kept until one step has seen it, and no longer than a wish */ let wish = SCHEMES[scheme] ? scheme : 'one'; const fits = k => SCHEMES[wish].kinds.includes(k) ? wish : schemesFor(k)[0];
  const controls = new Controls({ scheme: fits(kind), assist: 'expert', swap, stance, rise, gas, moves, real }), c = { kind, heading: 0, speed: 0, stance, tack: 1 }; let limp = !!LIMP[phase];
  let asked = -1e9, waits = 0, wasB = false, meantB = false; const keyB = on => { if (on && !wasB) meantB = input.sure(); wasB = on; return on && meantB; };
  const pump = { separate: false, on: false, weight: 0, y: 0, mean: 0, delta: 0, crouch: 0.4, blend: 1 };
  const shoulder = { follow: false, on: false, x: 0, rate: 0, capped: 0, filtered: 0, steady: 0, lead: 0, raw: 0, bound: 0, blend: 1 };
  const input = {
    get pump() { return c.pump; },
    get shoulder() { return c.shoulder; },
    intent: controls.intent, parts: [controls, deed], /* all that they remember from step to step, for game.keep(); the thumbs themselves are where they are */ thumbs, controls, size, kind, phase, mode: 'stand', /* what he is doing, for the words on the pads: the page sets it */ get scheme() { return controls.scheme; }, get swapped() { return controls.swap; }, get pull() { return controls.pull; }, /* { i: which pad, y: how hard, on the glass } while a pull goes on though the thumb is at the side, or null */ get pads() { const p = padsFor(controls.scheme, input.kind, { swap: controls.swap, rise: controls.rise, gas: controls.gas, moves: controls.moves, mode: input.mode, tack: c.tack });
      if (thumbs.separate) {
        const i = thumbs.primary;
        p[i] = { ...p[0], name: 'Weight' };
        p[1 - i] = { name: 'Pump', up: 'Stretch', down: 'Fold', left: '', right: '' };
      }
      return p;
    }, get places() { return thumbs.places(); },
    /* Thumb left is his left, or, with picture(true), left in the picture, while the page shows him from ahead: then the pads that steer (Left and Right on them) turn the thumb round, at its next touch. ends stay as they are on the glass; the intent is always his */ loose: true, /* a tap beside the pads lets go of the rope; not where the hand turns the camera */ mirrored: false, picture(on) { input.mirrored = !!on; return input; }, get flip() { const P = steers(); return thumbs.flip[P[0] || !P[1] ? thumbs.primary : 1]; },
    // One line on the keys, or '' where nobody uses any
    get keysLine() { const P = thumbs.separate ? input.pads : padsFor(controls.scheme, input.kind, controls), own = P[0] && P[1] && P[0].name !== P[1].name, hand = i => own ? `the ${P[i].name.toLowerCase()}` : i ? 'the right' : 'the left thumb'; return thumbs.by !== 'keys' ? '' : thumbs.one ? 'Keys: Space is the big button, B bails, Shift half as far' : `Keys: WASD is ${hand(0)}, arrows ${hand(1)}, Shift half as far, Space is the big button, B bails`; }, get lines() { const a = linesFor(controls.scheme, input.kind, controls); if (thumbs.separate) a.push('Stroke the Pump pad up to stretch or down to fold'); return a; },
    // Another board or another phase of the ride. A scheme that does not fit the board gives way to the board's first one, and comes back with a board it fits.
    set(k = input.kind, p = input.phase) { if (!KINDS.includes(k)) throw new RangeError('unknown board ' + k); input.kind = c.kind = k; input.phase = p; controls.use({ scheme: fits(k) }); const single = SCHEMES[controls.scheme].thumbs === 1;
      thumbs.layout(single, controls.swap, thumbs.separate && single && k === 'surf' && !LIMP[p]);
      thumbs.soft = k === 'surf' && single; return input; },
    use(id) { if (!SCHEMES[id]) throw new RangeError('unknown scheme ' + id); wish = id; return input.set(); },
    swap(on = !controls.swap) { controls.swap = !!on; thumbs.layout(SCHEMES[controls.scheme].thumbs === 1, controls.swap, thumbs.separate); return input; },
    // The name of a preset, or your own dials { G, B, H, S }, each 0..1 with 1 the most help
    assist(a) { if (typeof a === 'string') controls.use({ assist: 'expert' }); else controls.custom(Object.fromEntries(DIALS.map(k => [k, clamp(a[k] ?? controls.assist.to[k], 0, 1)]))); return input; },
    setup({ travel: t = thumbs.travel, rise: r = controls.rise, gas: g = controls.gas, moves: v = controls.moves, stance: s = c.stance, tack: a = c.tack } = {}) { thumbs.travel = t; controls.rise = r; controls.gas = g; controls.moves = v; c.stance = controls.stance = s; c.tack = a; return input; },
    can(c) { deed.can = c; return input; }, get tooEarly() { return deed.no; } /* he pressed while can.early */, asks: 'turn', /* what a thumb to the side asks of a surfboard: 'turn', how hard his path bends, or 'edge', the edge he holds */ carve: null, /* what comes of it: ride.info.carve, { ask, got, full, hold }, right +, for the ring to show; the page sets it */ // can: what he can do now, from can() in deed.js
    // twice: a small child who taps everything must mean it: the first tap only asks, a second within AGAIN ms does it. onSure(true or false): the page says so on the button
    twice: false, onSure: null, sure() { if (!input.twice) return true; const at = win.performance.now(), yes = at - asked < AGAIN; clearTimeout(waits); asked = yes ? -1e9 : at; input.onSure?.(!yes); if (!yes) waits = setTimeout(() => { asked = -1e9; input.onSure?.(false); }, AGAIN); return yes; },
    bail(on) { if (on && !input.sure()) return input; if (on === null && asked > 0) { clearTimeout(waits); asked = -1e9; input.onSure?.(false); } thumbs.bail = !!on; if (on) deed.wish = WISH; else if (on === null) deed.wish = 0; return input; }, // the button Bail: remembered from the touch on, however short it was; null: forgotten
    press(on) { button = !!on; if (on) thumbs.hits.set('press', win.performance.now()); return input; }, // a button of your own for intent.action, beside the double tap and hold, Space and the pad's first button
    her: { tap: 0, hold: 0 }, // buttons of her own (src/play/hers.js): what was pressed since the last step, however short it was, and what is held
    pumps: 0, beat: 0, // the wing pulls and he still floats: s of it, and from 5 s on it is time to pump, in light wind (see lessons.js); how much the strokes he makes now count, 0..1
    // One step. at: the time on the page's clock (ms) that this step stands for; give it when several steps share a frame, so that each gets its own touch samples.
    update(dt, info = {}, at = win.performance.now()) { c.heading = info.heading ?? c.heading; c.speed = info.speed ?? c.speed; c.stance = info.stance ?? c.stance; c.tack = info.tack ?? c.tack; c.down = info.down; c.water = info.water; c.carries = info.carries; c.mode = info.mode; c.flagged = info.flagged; c.wave = info.wave ?? null; c.behind = !!info.behind; c.steers = !!info.steers; c.asks = input.asks; c.waits = !!input.waits; c.riderCircle = input.riderCircle; c.pressFirst = input.pressFirst; c.smoothAim = input.smoothAim; c.oneResponse = input.oneResponse;
      // Only a free-standing, one-thumb Bite request on a breaking wave.
      // The page passes undefined for strapped gear and ineligible setups.
      const free = input.evenReturn !== undefined && controls.real && controls.scheme === 'one' &&
        input.kind === 'surf' && c.mode === 'stand' && c.asks === 'bite' && c.wave && !c.steers;
      // Automatic shoulders and a separate leg stroke are independent of the steering law.
      const standing = controls.real && controls.scheme === 'one' && input.kind === 'surf' &&
        c.mode === 'stand' && c.wave && !c.behind && !c.steers && !LIMP[input.phase];
      c.shoulder = undefined; c.pump = undefined;
      if (standing && input.followShoulders !== undefined) {
        shoulder.follow = input.followShoulders; c.shoulder = shoulder;
      }
      if (standing && input.separatePump !== undefined) {
        pump.separate = input.separatePump; c.pump = pump;
      }
      const separate = !!c.pump?.separate;
      if (separate !== thumbs.separate) thumbs.layout(SCHEMES[controls.scheme].thumbs === 1, controls.swap, separate);
      const primary = thumbs.primary, turns = input.mirrored ? steers() : NONE;
      thumbs.flips[primary] = turns[0]; thumbs.flips[1 - primary] = turns[1];
      thumbs.setReturn(free ? input.evenReturn ? 'even' : 'usual' : null);
      input.ends = thumbs.read(at, dt); for (let i = 0; i < 2; i++) { const e = input.ends[i], h = his[primary ? 1 - i : i]; h.on = e.on; h.x = e.x * thumbs.flip[i]; h.y = e.y; } const P = deed.step(dt, thumbs.pressed || button || hit('press') || hit('Space') || hit('Enter') || thumbs.aside && input.loose && deed.can.deed === 'letGo' /* on the rope: a tap anywhere that is no button and no pad */, thumbs.tapped, thumbs.dropped, thumbs.bail || keyB(thumbs.keys.has('KeyB') || hit('KeyB'))), held = P.action; thumbs.hits.clear(); thumbs.dropped = false; const now = !!LIMP[input.phase]; if (limp && !now) controls.wake(); limp = now; controls.step(dt, his, c, held); if (now) { const o = input.intent; neutral(o); o.action = held ? 1 : 0; } input.intent.hers = now ? 0 : input.her.tap | input.her.hold; input.her.tap = 0; input.beat = controls.grip.beat || 0; input.pumps = input.kind === 'wing' && c.mode === 'stand' && !c.flagged && !c.wave && Number.isFinite(c.water) && c.water < (input.pumps ? 5 : 4) ? controls.asked.sheet > 0.4 || input.beat > 0.2 ? input.pumps + dt : input.pumps : 0; input.intent.deed = P.deed; input.intent.asks = c.behind && !c.wave ? boatLaw(input.asks) : input.asks; return input.intent; },
    sticks() { return thumbs.sticks(win.navigator.getGamepads?.()); }, reset(resumePump = false) {
      thumbs.stopLift(); c.shoulder = undefined; c.pump = undefined;
      // In slow motion there may be several pictures before another input tick.
      // Preserve the requested layout now, or the clock can jump under a tap.
      const split = resumePump && controls.scheme === 'one' && input.kind === 'surf';
      if (thumbs.separate !== split) thumbs.layout(true, controls.swap, split);
      controls.reset(); thumbs.hits.clear(); deed.late = 0; input.pumps = input.beat = 0; return input; },
    back(phase) {
      // A replayed approach supplies its own phase. A fall on the last pass
      // must not start a fresh wake-up blend on the first live command.
      if (phase !== undefined) limp = !!LIMP[phase];
      thumbs.stopLift(); c.shoulder = undefined; c.pump = undefined; deed.clear(); thumbs.hits.clear(); deed.late = 0; return input; }, /* an earlier moment of the ride is back, and with it what the controls remembered then; only the finger that pressed then is not there now */ drop() { button = false; thumbs.drop(win.performance.now()); return input; },
    dispose() { stop(); thumbs.drop(win.performance.now()); probe.remove(); for (const k in was) host.style[k] = was[k]; }
  };
  const stop = listen(host, thumbs, { win, onDown, onDrop, active }); if (win.matchMedia?.('(any-pointer: coarse)').matches === false) thumbs.by = 'keys'; /* no touch screen: the keys are named from the start */ if (assist && typeof assist === 'object') { input.assist(assist); controls.assist.finish(); } thumbs.travel = travel; input.ends = thumbs.out; return input.set(kind, phase);
}
