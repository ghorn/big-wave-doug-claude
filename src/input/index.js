// The touch controls for any page: one element in, one intent out. The pads have fixed places, input.places; createPads() in pads.js draws them, with input.pads for the words.
//   const input = createInput(host, { scheme: 'one', swap: false, assist: 'learn' });
//   input.set('wing', 'stand');                                        // which board, and what he is doing
//   each step: input.update(dt, { heading, speed, stance, tack, mode, wave, down, water }); ride.step(t, dt, input.intent);
// mode: the pose's own word for what he is doing. wave: { dir, speed, open } on a breaking wave, else null; see fit.js.
// down (wings only): the heading the wind blows to, radians. water: speed through the water, m/s. Both may be missing.
// tack (wings only): +1 with the wind from the right, -1 from the left; tackOf(pose, heading) reads it off the pose. real: false for the stand-in's scales.
// heading (radians, as in the pose) is needed by "look", which holds a compass direction. host may contain buttons: touches on them are left alone, as is anything marked data-no-ride.
import { Press } from './deed.js'; import { Thumbs, listen, TRAVEL } from './touch.js'; import { Controls } from './controls.js'; import { SCHEMES, schemesFor } from './schemes.js'; import { PRESETS, DIALS } from './assist.js'; export { presetsFor } from './assist.js'; import { lines, padsFor } from './lessons.js'; import { neutral, clamp } from './intent.js'; export { tackOf } from './fit.js';
export const KINDS = ['surf', 'surffoil', 'wing', 'lie'], PHASES = ['prone', 'kneel', 'stand', 'tow', 'swim', 'fallen'];
// lines: the three teaching lines for the first board of each scheme. linesFor() words them for a board, swapped hands and the two thumb directions (rise: thumb up flies higher, gas: thumb up is power).
export const linesFor = (id, kind = SCHEMES[id].kinds[0], o = {}) => lines(id, kind, o);
export const schemes = Object.keys(SCHEMES).map(id => ({ id, name: SCHEMES[id].name, idea: SCHEMES[id].idea, kinds: [...SCHEMES[id].kinds], thumbs: SCHEMES[id].thumbs, lines: linesFor(id) }));
export const presets = Object.keys(PRESETS).map(id => ({ id, ...PRESETS[id] }));
const LIMP = { swim: true, fallen: true };

export function createInput(host, { scheme = 'one', swap = false, assist = 'learn', kind = 'surf', phase = 'stand', stance = 1, rise = false, gas = true, real = true, travel = TRAVEL, onDown, onDrop, active } = {}) {
  const doc = host.ownerDocument, win = doc.defaultView, probe = doc.createElement('div'); probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'; doc.body.appendChild(probe);
  // The host's own box, and how far the notch and the home bar reach into it
  // To ask the page costs a layout, in the frame of the fall two or three ms: so it is asked again only when something changed, and now and then in any case.
  let known = null, asked = 0; const forget = () => { known = null; }, size = () => { const now = win.performance.now(); if (!known || now - asked > 5000) { known = measured(); asked = now; } return { ...known }; }; for (const n of ['resize', 'orientationchange']) win.addEventListener(n, forget); const seen = win.ResizeObserver && new win.ResizeObserver(forget); seen?.observe(host); seen?.observe(probe, { box: 'border-box' });
  const measured = () => { const r = host.getBoundingClientRect(), s = win.getComputedStyle(probe), v = k => parseFloat(s[k]) || 0; return { w: r.width, h: r.height, left: Math.max(0, v('paddingLeft') - r.left), top: Math.max(0, v('paddingTop') - r.top), right: Math.max(0, v('paddingRight') - (win.innerWidth - r.right)), bottom: Math.max(0, v('paddingBottom') - (win.innerHeight - r.bottom)) }; };
  const thumbs = new Thumbs(size), style = { touchAction: 'none', userSelect: 'none', webkitUserSelect: 'none', webkitTouchCallout: 'none' }, was = {}; for (const k in style) { was[k] = host.style[k]; host.style[k] = style[k]; }
  const deed = new Press(); let button = false, wish = SCHEMES[scheme] ? scheme : 'one'; const fits = k => SCHEMES[wish].kinds.includes(k) ? wish : schemesFor(k)[0], preset = a => PRESETS[a] ? a : 'learn';
  const controls = new Controls({ scheme: fits(kind), assist: preset(assist), swap, stance, rise, gas, real }), c = { kind, heading: 0, speed: 0, stance, tack: 1 }; let limp = !!LIMP[phase];
  const input = {
    intent: controls.intent, thumbs, controls, size, kind, phase, mode: 'stand', /* what he is doing, for the words on the pads: the page sets it */ get scheme() { return controls.scheme; }, get swapped() { return controls.swap; }, get pads() { return padsFor(controls.scheme, input.kind, { swap: controls.swap, rise: controls.rise, gas: controls.gas, mode: input.mode, tack: c.tack }); }, get places() { return thumbs.places(); },
    // One line on the keys, or '' where nobody uses any
    get keysLine() { const P = padsFor(controls.scheme, input.kind, controls), own = P[0] && P[1] && P[0].name !== P[1].name, hand = i => own ? `the ${P[i].name.toLowerCase()}` : i ? 'the right' : 'the left thumb'; return thumbs.by !== 'keys' ? '' : thumbs.one ? 'Keys: WASD or arrows move the thumb, Shift half as far, Space is the big button' : `Keys: WASD is ${hand(0)}, arrows ${hand(1)}, Shift half as far, Space is the big button`; }, get lines() { return linesFor(controls.scheme, input.kind, controls); },
    // Another board or another phase of the ride. A scheme that does not fit the board gives way to the board's first one, and comes back with a board it fits.
    set(k = input.kind, p = input.phase) { if (!KINDS.includes(k)) throw new RangeError('unknown board ' + k); input.kind = c.kind = k; input.phase = p; controls.use({ scheme: fits(k) }); thumbs.one = SCHEMES[controls.scheme].thumbs === 1; thumbs.west = controls.swap; return input; },
    use(id) { if (!SCHEMES[id]) throw new RangeError('unknown scheme ' + id); wish = id; return input.set(); },
    swap(on = !controls.swap) { controls.swap = thumbs.west = !!on; return input; },
    // The name of a preset, or your own dials { G, B, H, S }, each 0..1 with 1 the most help
    assist(a) { if (typeof a === 'string') controls.use({ assist: preset(a) }); else controls.custom(Object.fromEntries(DIALS.map(k => [k, clamp(a[k] ?? controls.assist.to[k], 0, 1)]))); return input; },
    setup({ travel: t = thumbs.travel, rise: r = controls.rise, gas: g = controls.gas, stance: s = c.stance } = {}) { thumbs.travel = t; controls.rise = r; controls.gas = g; c.stance = controls.stance = s; return input; },
    can(c) { deed.can = c; return input; }, ring: 0, // what he can do now, from can() in deed.js; and how far a held button is on the way to a bail, 0..1
    bail(on) { thumbs.bail = !!on; return input; }, // a small button of its own for it, where the big one does its deed at the touch
    press(on) { button = !!on; return input; }, // a button of your own for intent.action, beside the double tap and hold, Space and the pad's first button
    pumps: 0, beat: 0, // the wing pulls and he still floats: s of it, and from 5 s on it is time to pump, in light wind (see lessons.js); how much the strokes he makes now count, 0..1
    // One step. at: the time on the page's clock (ms) that this step stands for; give it when several steps share a frame, so that each gets its own touch samples.
    update(dt, info = {}, at = win.performance.now()) { c.heading = info.heading ?? c.heading; c.speed = info.speed ?? c.speed; c.stance = info.stance ?? c.stance; c.tack = info.tack ?? c.tack; c.down = info.down; c.water = info.water; c.mode = info.mode; c.flagged = info.flagged; c.wave = info.wave ?? null; input.ends = thumbs.read(at, dt); const P = deed.step(dt, thumbs.pressed || button, thumbs.tapped, thumbs.dropped, thumbs.bail || thumbs.keys.has('KeyB')), held = P.action; thumbs.dropped = false; const now = !!LIMP[input.phase]; if (limp && !now) controls.wake(); limp = now; controls.step(dt, input.ends, c, held); if (now) { const o = input.intent; neutral(o); o.action = held ? 1 : 0; } input.beat = controls.grip.beat || 0; input.pumps = input.kind === 'wing' && c.mode === 'stand' && !c.flagged && !c.wave && Number.isFinite(c.water) && c.water < (input.pumps ? 5 : 4) ? controls.asked.sheet > 0.4 || input.beat > 0.2 ? input.pumps + dt : input.pumps : 0; input.intent.deed = P.deed; input.ring = P.ring; return input.intent; },
    sticks() { return thumbs.sticks(win.navigator.getGamepads?.()); }, reset() { controls.reset(); deed.late = 0; input.pumps = input.beat = 0; return input; }, drop() { button = false; thumbs.drop(win.performance.now()); return input; },
    dispose() { stop(); thumbs.drop(win.performance.now()); seen?.disconnect(); for (const n of ['resize', 'orientationchange']) win.removeEventListener(n, forget); probe.remove(); for (const k in was) host.style[k] = was[k]; }
  };
  const stop = listen(host, thumbs, { win, onDown, onDrop, active }); if (win.matchMedia?.('(any-pointer: coarse)').matches === false) thumbs.by = 'keys'; /* no touch screen: the keys are named from the start */ if (assist && typeof assist === 'object') { input.assist(assist); controls.assist.finish(); } thumbs.travel = travel; input.ends = thumbs.out; return input.set(kind, phase);
}
