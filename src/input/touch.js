// Fingers, keys and sticks to two thumbs: { on, x, y } each, x right, y up, -1..1. Nothing here is smoothed while a finger is down.
import { clamp } from './intent.js';
export const TRAVEL = 144, DEAD = 0.04, LIFT = 0.15, PALM = 160, REACH = 44, RIM = 10, GAP = 12, STROKE = 0.17, HALF = 0.5, FAR = 0.7, LAST = 0.25; // px from the middle of a pad for full (24 mm on an iPhone; it was 96, 16 mm, and before that 72, and the player wanted it wider each time; Settings, Controls has a slider for it), dead zone, seconds to ease in and out, px across that is no thumb, px beside a pad that still count, px kept free at the screen's edge and between two pads, seconds a key's thumb takes from the middle to the outline, how far it goes with Shift; how far a key goes at that pace where the thumb asks for a turn, about half of all he can ask, and the seconds for the rest
// Active travel after the dead zone. Do not apply the dead zone twice.
const encoded = u => 0.35 * u + 0.65 * u * u * u;
export const curve = d => { const a = Math.abs(d); if (!(a > DEAD)) return 0; const u = Math.min(1, (a - DEAD) / (1 - DEAD)); return Math.sign(d) * encoded(u); };
export const uncurve = p => { const a = Math.min(1, Math.abs(p)); if (!a) return 0; let u = a; for (let i = 0; i < 30; i++) u -= (0.35 * u + 0.65 * u ** 3 - a) / (0.35 + 1.95 * u * u); return Math.sign(p) * (DEAD + u * (1 - DEAD)); }; // the drag that gives p
export const plain = p => { const a = Math.abs(p); return a ? Math.sign(p) * Math.max(0, (Math.abs(uncurve(p)) - DEAD) / (1 - DEAD)) : 0; }; // the same thumb without the curve: half way out is half
export const bend = p => { const u = plain(p); return 0.6 * u + 0.4 * u * u * u; }; // the same thumb where it asks for a turn on a surfboard: half way out is a third, not a quarter. More near the middle turned him sooner, by about 0.3 s for the first 10 degrees, and still more threw many more off (docs/CONTROLS.md)

// A tablet is held at its sides, about a third up, not at its lower corners: there the pads lie for thumbs that come in from the edge, larger, 25 mm in and 40 to 60 mm up. Half a tablet, beside another app, counts as a phone.
export const TABLET = 600, big = (w, h) => Math.min(w, h) >= TABLET, IN = 118; // px

// Where the pads are: { x, y, r } each, left first, null for one that is not there. Fixed: they depend on the screen and on how many thumbs there are, on nothing else. r is both the reach of the thumb and half the outline's width.
export function places({ w, h, left = 0, right = 0, top = 0, bottom = 0 }, one = false, travel = TRAVEL, west = false) { const slab = big(w, h); if (slab) travel *= 1.15; // west: a single pad lies at the left, for the left thumb
  const wide = w - left - right, high = h - top - bottom, tall = h > w, r = Math.max(24, Math.min(travel, one ? wide / 2 - RIM : slab || tall ? (wide - 2 * RIM - GAP) / 4 : wide * 0.14 * travel / TRAVEL /* two of them on a phone on its side: a good third of the width stays free between them */, (high - 2 * RIM) / 2)), low = r + RIM, y = h - bottom - (slab ? Math.min(330, Math.max(230, high * 0.3)) : tall ? Math.max(low, Math.min(150, high * 0.25 - 60)) : one ? low : Math.max(low, Math.min(110, high * 0.28))), in_ = slab ? Math.max(low, IN) : tall ? Math.max(low, wide * 0.25) : one ? Math.max(low, 112 - (west ? left : right)) : Math.max(low, Math.min(130, wide * 0.17)); // a phone on its side with one pad: right in the corner, 112 px (18 mm) from the edge of the glass where the thumb bends, so that it lies over as little of the wave as can be
  const side = tall && !slab ? Math.max(low, wide * 0.32) : in_; return one ? [{ x: west ? left + side : w - right - side, y, r }, null] : [{ x: left + in_, y, r }, { x: w - right - in_, y, r }];
}
export const ENDS_OF_BAR = 20, barOf = (p, { w, h, top = 0 }) => { const slab = big(w, h), foot = p.y + p.r, tall = Math.min(Math.max(2 * p.r, 200), slab ? 300 : 240, foot - top - 40); return { x: p.x, y: foot - tall / 2, w: slab ? 50 : 40, h: tall }; };
export const lever = (y, b) => clamp((b.y + b.h / 2 - ENDS_OF_BAR - y) / (b.h - 2 * ENDS_OF_BAR), 0, 1); // 0..1 for a thumb at this height: straight, so what is seen is what is asked

// How far out on one axis, -1..1, for a thumb at p (1: the outline): its place and nothing else, so the same place always asks for the same, however and how fast the thumb came there. Until release 45 a thumb that had slid out beyond the outline eased from where it turned back, and then the same place on the pad asked for less than when it was pressed there
export const reach = (m, p) => { m.p = p; return m.v = clamp(p); };
// One thumb on a pad that stays where it is: its value is the thumb's place against the middle of the pad. All times in milliseconds.
class Thumb {
  lift;
  forgetLift() {
    // If the input scheme changes midway, continue from the last actual
    // value over the remaining time. Keep fore/aft and its clock intact.
    if (this.lift?.even && this.lift.part > 0) this.left[0] = this.x / this.lift.part;
    this.lift = undefined;
  }
  constructor() { this.id = null; this.on = false; this.x = this.y = 0; this.left = [0, 0]; this.leftAt = -1e9; this.raw = [0, 0]; this.o = [0, 0]; this.r = TRAVEL; this.p = [0, 0]; this.m = [{ p: 0, v: 0 }, { p: 0, v: 0 }]; }
  down(id, x, y, t, place, bar = null) { this.now(t); this.lift = undefined; this.bar = bar; this.left = [this.x, this.y]; this.leftAt = t; this.id = id; this.on = true; this.o = [place.x, place.y]; this.r = place.r; this.at = t; this.from = [x, y]; this.moved = 0; for (const m of this.m) m.p = m.v = 0; this.move(x, y); this.now(t); }
  move(x, y) { this.p = [x, y]; this.moved = Math.max(this.moved, Math.abs(x - this.from[0]), Math.abs(y - this.from[1])); this.raw = this.bar ? [0, reach(this.m[1], lever(y, this.bar))] : [curve(reach(this.m[0], (x - this.o[0]) / this.r)), curve(reach(this.m[1], -(y - this.o[1]) / this.r))]; }
  up(t, mode = null) {
    this.now(t);
    this.lift = mode && this.x ? {start:plain(this.x), even:mode==='even', part:1} : undefined;
    this.left = [this.x, this.y]; this.leftAt = t; this.id = null; this.on = false; this.raw = [0, 0]; }
  now(t) { const f = clamp(1 - (t - this.leftAt) / (LIFT * 1000), 0, 1); this.x = clamp(this.raw[0] + (this.left[0] - this.raw[0]) * f);
    if (this.lift) {
      if (f <= 0) this.lift = undefined;
      else {
        this.lift.part = f;
        // The ordinary release eases the curved input. Ease the requested
        // edge instead, then pass through the same Bite input mapping.
        if (this.lift.even && f < 1) this.x = encoded(this.lift.start * f);
      }
    }
    this.y = clamp(this.raw[1] + (this.left[1] - this.raw[1]) * f); } // from what it was when the thumb landed or left to where the thumb is now, so nothing jumps. A thumb that has been there longer is followed at once
}

export class Thumbs {
  returnMode = null;
  separate = false;
  get primary() { return this.separate && !this.west ? 1 : 0; }
  // Screen order stays left then right. A captured steering finger keeps
  // its original centre, radius and release even if the layout changes.
  layout(single, west, separate = false) {
    const was = this.primary, changed = this.separate !== separate;
    // Two ordinary pads and two trial pads share the same screen slots.
    const dual = !this.one && !single;
    if (dual && changed) this.stopLift();
    this.one = single && !separate; this.west = west; this.separate = separate;
    if (!dual && was !== this.primary) {
      this.a.reverse(); this.flip.reverse(); this.key.reverse();
    }
    if (!dual && changed) {
      this.spare = null;
      const j = 1 - this.primary, id = this.a[j].id;
      if (id !== null) {
        this.down.delete(id);
        this.queue = this.queue.filter(q => q.id !== id);
      }
      this.a[j] = new Thumb(); this.key[j].fill(0);
      // sticks() previously duplicated a single stick in both slots.
      this.pad[j].fill(0);
    }
  }
  stopLift() {
    this.a[this.primary].forgetLift();
    // An up may have been queued while paused or on a different pass.
    // The stock queue still owns the fingers and tap gestures.
    for (const q of this.queue) if (q.type==='up') q.skipLift = true;
  }
  setReturn(mode) {
    if (mode === this.returnMode) return;
    this.stopLift();
    this.returnMode = mode;
  }
  canLift() {
    const i = this.primary, [x,y] = this.pad[i];
    return (this.one || this.separate) && !this.bars[i] && !x && !y && !this.key[i][0] && !this.key[i][1]
      && (this.separate ? !KEYS[i].some(k => this.keys.has(k)) : !this.keys.size);
  }
  // size() -> { w, h, left, right, top, bottom } the screen and its safe areas; one: there is a single pad
  constructor(size) { this.size = size; this.a = [new Thumb(), new Thumb()]; this.queue = []; this.down = new Set(); this.bars = [false, false]; /* which of the two is a strip for power (throttle.js) */ this.travel = TRAVEL; this.flips = [false, false]; this.flip = [1, 1]; /* flips: the way of the picture is wanted on this pad, where the eye looks back at him; flip: what it is now, -1 turned round. It turns only between two touches, never under a thumb or a held key */ this.one = false; this.west = false; this.soft = false; /* a key held for a turn comes to the whole of it more slowly */ this.held = false; this.bail = false; this.lastTap = -1e9; this.t = 0; this.keys = new Set(); this.hits = new Map(); /* keys and buttons pressed since the last step, and when, ms */ this.by = ''; /* what he plays with: 'keys' or 'touch' */ this.button = false; this.key = [[0, 0], [0, 0]]; this.pad = [[0, 0], [0, 0]]; this.out = [{ on: false, x: 0, y: 0 }, { on: false, x: 0, y: 0 }]; this.struck = false; this.aside = false; this.spare = null; /* a second finger on the only pad, before the first has left */ this.log = { touches: 0, beside: 0, cancelled: 0, palms: 0, extra: 0, samples: 0 }; }
  turn(i) { const f = this.flips[i] ? -1 : 1; if (this.flip[i] === f) return; this.flip[i] = f; const lift = this.a[i].lift; if (lift) lift.start *= -1; this.a[i].left[0] *= -1; this.a[i].x *= -1; this.key[i][0] *= -1; } // what is left of the last touch goes on the way it went for him
  get half() { return this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'); }
  places() { return places(this.size(), this.one, this.travel, this.west); }
  bar(i, p = this.places()[i]) { return this.bars[i] && p ? barOf(p, this.size()) : null; }
  // type: down, move, up, cancel. Samples wait here until the ride's clock reaches them, so two samples in one frame reach two different steps.
  push(type, id, x, y, t, width = 0, skipLift = false) {
    if (type !== 'down' && !this.down.has(id)) return false; // a mouse that only passes by, or a finger that was let go of
    if (width > PALM && type === 'down') { this.log.palms++; return false; } // a finger once taken is never lost for lying flat
    if (!Number.isFinite(x + y) || !Number.isFinite(t)) { if (type === 'down' || type === 'move') return false; x = y = 0; t = this.t; skipLift = true; }
    if (type === 'down') this.down.add(id); else if (type !== 'move') this.down.delete(id); this.queue.push({ type, id, x, y, t, skipLift }); return true;
  }
  apply({ type, id, x, y, t, skipLift }) {
    this.log.samples++; const A = this.a;
    if (type === 'down') {
      if (A.some(a => a.id === id)) return; const L = this.places(), bars = L.map((p, k) => this.bar(k, p)), near = L.map((p, k) => p ? Math.max(Math.abs(x - p.x) - p.r, bars[k] ? Math.abs(y - bars[k].y) - bars[k].h / 2 : Math.abs(y - p.y) - p.r) : Infinity), i = near[0] <= near[1] ? 0 : 1; // the nearer pad, as its outline is a square
      if (near[i] > REACH) { this.log.beside++; this.struck = true; return; } if (A[i].id !== null) { this.log.extra++; this.struck = true; if (this.one) this.spare = { id, x, y }; return; } this.log.touches++;
      this.turn(i); if (!this.separate || i === this.primary) { A[i].tap = t - this.lastTap < 320; this.lastTap = -1e9; } A[i].down(id, x, y, t, L[i], bars[i]); return;
    }
    const a = A.find(q => q.id === id), S = this.spare; if (S?.id === id) { if (type === 'move') { S.x = x; S.y = y; } else this.spare = null; } if (!a) { if (type === 'move' && this.one && A[0].id === null) { this.lastTap = -1e9; this.apply({ type: 'down', id, x, y, t }); } return; } // with one thumb the finger that is still there takes over, once it is on the pad
    if (type === 'move') { a.now(t); a.move(x, y); return; }
    if (type === 'cancel') this.log.cancelled++; else if ((!this.separate || a === A[this.primary]) && t - a.at < 180 && a.moved < 10) this.lastTap = t; // a tap, then a touch that stays: the action, for as long as it stays
    const real = type === 'up' && !skipLift && !S && a === A[this.primary] && this.returnMode && this.canLift();
    a.tap = false; a.up(t, real ? this.returnMode : null); if (S && S.id !== id && type === 'up') { this.spare = null; this.lastTap = -1e9; this.apply({ type: 'down', id: S.id, x: S.x, y: S.y, t }); } // it takes over at once, also when it lies still
  }
  // Every finger is gone: another app, a call, a turned screen.
  drop(t = this.t) { this.stopLift(); for (const q of this.queue) if (q.t <= t) this.apply(q); this.queue.length = 0; this.down.clear(); for (const a of this.a) if (a.id !== null) { a.tap = false; a.up(t); this.log.cancelled++; } this.keys.clear(); this.hits.clear(); this.spare = null; this.struck = this.aside = false; this.dropped = true; this.bail = false; }
  // The two ends of the screen, left first, as they are at time t (ms).
  read(t, dt = 0) {
    if (this.a[this.primary].lift && !this.canLift()) this.stopLift();
    this.t = Math.max(this.t, t); while (this.queue.length && this.queue[0].t <= t) this.apply(this.queue.shift());
    for (let i = 0; i < 2; i++) { const a = this.a[i], o = this.out[i], k = this.key[i], K = this.keys, P = this.pad[i]; a.now(t);
      const on = i || this.one ? KEYS[1] : [], more = i ? [] : KEYS[0], hit = n => (K.has(on[n]) || K.has(more[n])) ? 1 : 0, bar = this.bars[i], to = bar ? [0, hit(2)] : [hit(1) - hit(0), hit(2) - hit(3)];
      // Keys move a thumb of their own over the pad, at the pace of a real one, inside the circle; its place goes through the same curve as a finger's. So a short tap gives less than a long one.
      if (this.separate && i !== this.primary) to[0] = 0; if (a.on) to[0] = to[1] = 0; const far = Math.hypot(...to), full = (this.half ? HALF : 1) / Math.max(1, far), dx = to[0] * full - k[0], dy = to[1] * full - k[1], d = Math.hypot(dx, dy), go = d ? Math.min(1, dt / STROKE / d) : 0, x0 = k[0]; k[0] += dx * go; if (this.soft && to[0] && k[0] * to[0] > FAR && k[0] * to[0] > x0 * to[0]) k[0] = to[0] * Math.min(Math.abs(to[0] * full), Math.max(FAR, x0 * to[0]) + dt * (1 - FAR) / LAST); k[1] += dy * go;
      if (this.one && i) { o.on = false; o.x = o.y = 0; k[0] = k[1] = 0; continue; }
      o.x = clamp(a.x + curve(k[0]) + P[0]); o.y = clamp(a.y + (bar ? k[1] : curve(k[1])) + P[1]); if (this.separate && i !== this.primary) o.x = 0; if (bar) { o.x = 0; o.y = Math.max(0, o.y); } o.on = a.on || !!(to[0] || to[1] || P[0] || P[1]); if (!o.on && this.flips[i] !== this.flip[i] < 0) { this.turn(i); o.x *= -1; } }
    this.aside = this.struck; this.struck = false; /* a finger came down beside the pads, or a second one on a pad, since the last step: on the rope that lets go */ this.tapped = this.a.some(a => a.on && a.tap); this.pressed = this.keys.has('Space') || this.keys.has('Enter') || this.button; this.held = this.tapped || this.pressed; return this.out;
  }
  // Standard gamepad: left stick and right stick are the two thumbs.
  sticks(list) { const g = [...(list || [])].find(p => p && p.axes?.length >= 2); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const v = g?.axes[(this.one ? 0 : i * 2) + j] ?? 0, a = Math.abs(v); this.pad[i][j] = a > 0.1 ? Math.sign(v) * (a - 0.1) / 0.9 * (j ? -1 : 1) : 0; } this.button = !!g?.buttons?.[0]?.pressed; return !!g; }
}
export const KEYS = [['KeyA', 'KeyD', 'KeyW', 'KeyS'], ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']]; // left, right, up, down for each thumb

// Listens on one element. Returns a function that stops listening.
export function listen(el, thumbs, { win = el.ownerDocument.defaultView, onDown = () => {}, onDrop = () => {}, active = () => true } = {}) { // active: whether keys are for the thumbs now; else they are left to the page
  const now = () => win.performance.now(), stamp = e => { const t = e.timeStamp; return t > 0 && t <= now() + 1 ? t : now(); }, offs = [], on = (t, k, f, o) => { t.addEventListener(k, f, o); offs.push(() => t.removeEventListener(k, f, o)); };
  const put = (type, e, lost = false) => { const r = el.getBoundingClientRect(); return thumbs.push(type, e.pointerId, e.clientX - r.left, e.clientY - r.top, stamp(e), e.pointerType === 'mouse' ? 0 : Math.max(e.width || 0, e.height || 0), lost); };
  const other = e => e.target !== el && !!e.target?.closest?.('button, a, input, select, textarea, label, summary, [data-no-ride]'); // a button inside the element keeps its touches
  on(el, 'pointerdown', e => { if (other(e)) return; if (e.pointerType === 'mouse' && e.button) return; e.preventDefault(); if (e.pointerType !== 'mouse') thumbs.by = 'touch'; try { el.setPointerCapture(e.pointerId); } catch { /* a finger that is already gone */ } if (put('down', e)) onDown(e); });
  on(el, 'pointermove', e => { const many = e.getCoalescedEvents?.() ?? []; if (many.length) for (const c of many) put('move', { pointerId: e.pointerId, clientX: c.clientX, clientY: c.clientY, timeStamp: c.timeStamp, pointerType: e.pointerType, width: c.width, height: c.height }); else put('move', e); });
  on(el, 'pointerup', e => put('up', e)); on(el, 'pointercancel', e => put('cancel', e)); on(el, 'lostpointercapture', e => put('up', e, true)); // after a normal release this finds nobody to lift
  const stop = e => { if (e.cancelable && !other(e)) e.preventDefault(); }; for (const k of ['touchstart', 'touchmove', 'touchend']) on(el, k, stop, { passive: false }); for (const k of ['gesturestart', 'contextmenu', 'dblclick']) on(el, k, stop);
  const drop = () => { thumbs.drop(now()); onDrop(); }; on(win, 'blur', drop); on(win, 'pagehide', drop); on(win.document, 'visibilitychange', () => { if (win.document.hidden) drop(); });
  // A turned screen: the numbers from before mean other places now. A small change of height (a browser bar) is not a turn.
  let wide = win.innerWidth > win.innerHeight; on(win, 'resize', () => { const n = win.innerWidth > win.innerHeight; if (n !== wide) { wide = n; drop(); } });
  const mine = [...KEYS.flat(), 'Space', 'Enter', 'KeyB', 'ShiftLeft', 'ShiftRight'], typing = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) || ((e.code === 'Space' || e.code === 'Enter') && /^(BUTTON|A|SUMMARY)$/.test(e.target?.tagName)); on(win, 'keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey || typing(e) || !mine.includes(e.code) || !active()) return; e.preventDefault(); if (!e.repeat) { thumbs.keys.add(e.code); thumbs.hits.set(e.code, win.performance.now()); if (!e.code.startsWith('Shift')) { thumbs.by = 'keys'; onDown(e); } } });
  on(win, 'keyup', e => { if (e.code.startsWith('Meta')) thumbs.keys.clear(); /* a Mac tells nothing of keys let go beside it */ else thumbs.keys.delete(e.code); });
  return () => offs.forEach(f => f());
}
