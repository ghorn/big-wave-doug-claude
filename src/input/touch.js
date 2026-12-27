// Fingers, keys and sticks to two thumbs: { on, x, y } each, x right, y up, -1..1. Nothing here is smoothed while a finger is down.
import { clamp } from './intent.js';
export const TRAVEL = 72, DEAD = 0.04, LIFT = 0.15, PALM = 160, EDGE = 6, REACH = 30; // px of drag for full (12 mm on an iPhone), dead zone, seconds to neutral, px across that is no thumb, px kept clear of the screen's edge, least travel beside an edge
export const curve = d => { const a = Math.abs(d); if (!(a > DEAD)) return 0; const u = Math.min(1, (a - DEAD) / (1 - DEAD)); return Math.sign(d) * (0.35 * u + 0.65 * u * u * u); };
export const uncurve = p => { const a = Math.min(1, Math.abs(p)); if (!a) return 0; let u = a; for (let i = 0; i < 30; i++) u -= (0.35 * u + 0.65 * u ** 3 - a) / (0.35 + 1.95 * u * u); return Math.sign(p) * (DEAD + u * (1 - DEAD)); }; // the drag that gives p

// One thumb with a floating origin. All times in milliseconds.
class Thumb {
  constructor() { this.id = null; this.on = false; this.x = this.y = 0; this.left = [0, 0]; this.leftAt = -1e9; this.raw = [0, 0]; this.o = [0, 0]; this.p = [0, 0]; this.room = [TRAVEL, TRAVEL, TRAVEL, TRAVEL]; }
  down(id, x, y, t, room) { this.now(t); this.left = [this.x, this.y]; this.leftAt = t; this.id = id; this.on = true; this.o = [x, y]; this.p = [x, y]; this.raw = [0, 0]; this.room = room; this.at = t; this.moved = 0; this.now(t); }
  move(x, y) {
    this.p = [x, y]; const [l, r, u, d] = this.room; let dx = x - this.o[0], dy = y - this.o[1]; this.moved = Math.max(this.moved, Math.abs(dx), Math.abs(dy));
    if (dx > r) this.o[0] = x - r; else if (dx < -l) this.o[0] = x + l; if (dy > d) this.o[1] = y - d; else if (dy < -u) this.o[1] = y + u; // past the rim the origin follows
    dx = x - this.o[0]; dy = y - this.o[1]; this.raw = [curve(dx / (dx > 0 ? r : l)), curve(-dy / (dy > 0 ? d : u))];
  }
  up(t) { this.now(t); this.left = [this.x, this.y]; this.leftAt = t; this.id = null; this.on = false; this.raw = [0, 0]; }
  now(t) { const f = clamp(1 - (t - this.leftAt) / (LIFT * 1000), 0, 1); this.x = clamp(this.raw[0] + this.left[0] * f); this.y = clamp(this.raw[1] + this.left[1] * f); } // what was held when it lifted fades out, also under a new touch
}

export class Thumbs {
  // size() -> { w, h, left, right, top, bottom } the screen and its safe areas; one: a single thumb anywhere is the body thumb
  constructor(size) { this.size = size; this.a = [new Thumb(), new Thumb()]; this.queue = []; this.down = new Set(); this.travel = TRAVEL; this.one = false; this.held = false; this.lastTap = -1e9; this.t = 0; this.keys = new Set(); this.button = false; this.key = [[0, 0], [0, 0]]; this.pad = [[0, 0], [0, 0]]; this.out = [{ on: false, x: 0, y: 0 }, { on: false, x: 0, y: 0 }]; this.log = { touches: 0, cancelled: 0, palms: 0, extra: 0, samples: 0 }; }
  // type: down, move, up, cancel. Samples wait here until the ride's clock reaches them, so two samples in one frame reach two different steps.
  push(type, id, x, y, t, width = 0) {
    if (type !== 'down' && !this.down.has(id)) return false; // a mouse that only passes by, or a finger that was let go of
    if (width > PALM && type === 'down') { this.log.palms++; return false; } // a finger once taken is never lost for lying flat
    if (!Number.isFinite(x + y) || !Number.isFinite(t)) { if (type === 'down' || type === 'move') return false; x = y = 0; t = this.t; }
    if (type === 'down') this.down.add(id); else if (type !== 'move') this.down.delete(id); this.queue.push({ type, id, x, y, t }); return true;
  }
  apply({ type, id, x, y, t }) {
    this.log.samples++; const A = this.a;
    if (type === 'down') {
      if (A.some(a => a.id === id)) return; const { w, h, left = 0, right = 0, top = 0, bottom = 0 } = this.size(), free = i => A[i].id === null, want = this.one ? 0 : x < w / 2 ? 0 : 1, i = this.one ? (free(0) ? 0 : -1) : free(want) ? want : free(1 - want) ? 1 - want : -1;
      if (i < 0) { this.log.extra++; return; } this.log.touches++; const R = this.travel, near = d => clamp(d - EDGE, REACH, R); // beside an edge the same full range fits in less travel
      A[i].tap = t - this.lastTap < 320; this.lastTap = -1e9; A[i].down(id, x, y, t, [near(x - left), near(w - right - x), near(y - top), near(h - bottom - y)]); return;
    }
    const a = A.find(q => q.id === id); if (!a) { if (type === 'move' && this.one && A[0].id === null) { this.lastTap = -1e9; this.apply({ type: 'down', id, x, y, t }); } return; } // with one thumb the finger that is still there takes over
    if (type === 'move') { a.now(t); a.move(x, y); return; }
    if (type === 'cancel') this.log.cancelled++; else if (t - a.at < 180 && a.moved < 10) this.lastTap = t; // a tap, then a touch that stays: the action, for as long as it stays
    a.tap = false; a.up(t);
  }
  // Every finger is gone: another app, a call, a turned screen.
  drop(t = this.t) { for (const q of this.queue) if (q.t <= t) this.apply(q); this.queue.length = 0; this.down.clear(); for (const a of this.a) if (a.id !== null) { a.tap = false; a.up(t); this.log.cancelled++; } this.keys.clear(); }
  // The two ends of the screen, left first, as they are at time t (ms).
  read(t, dt = 0) {
    this.t = Math.max(this.t, t); while (this.queue.length && this.queue[0].t <= t) this.apply(this.queue.shift());
    for (let i = 0; i < 2; i++) { const a = this.a[i], o = this.out[i], k = this.key[i], K = this.keys, P = this.pad[i]; a.now(t);
      const on = i || this.one ? KEYS[1] : [], more = i ? [] : KEYS[0], hit = n => (K.has(on[n]) || K.has(more[n])) ? 1 : 0, to = [hit(1) - hit(0), hit(2) - hit(3)];
      for (let j = 0; j < 2; j++) { const step = dt * (to[j] ? 5 : 9); k[j] += clamp(to[j] - k[j], -step, step); } // a key has no travel, so it is given some
      if (this.one && i) { o.on = false; o.x = o.y = 0; k[0] = k[1] = 0; continue; }
      o.x = clamp(a.x + k[0] + P[0]); o.y = clamp(a.y + k[1] + P[1]); o.on = a.on || !!(to[0] || to[1] || P[0] || P[1]); }
    this.held = this.a.some(a => a.on && a.tap) || this.keys.has('Space') || this.button; return this.out;
  }
  // Standard gamepad: left stick and right stick are the two thumbs.
  sticks(list) { const g = [...(list || [])].find(p => p && p.axes?.length >= 2); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const v = g?.axes[(this.one ? 0 : i * 2) + j] ?? 0, a = Math.abs(v); this.pad[i][j] = a > 0.1 ? Math.sign(v) * (a - 0.1) / 0.9 * (j ? -1 : 1) : 0; } this.button = !!g?.buttons?.[0]?.pressed; return !!g; }
}
export const KEYS = [['KeyA', 'KeyD', 'KeyW', 'KeyS'], ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']]; // left, right, up, down for each thumb

// Listens on one element. Returns a function that stops listening.
export function listen(el, thumbs, { win = el.ownerDocument.defaultView, onDown = () => {}, onDrop = () => {} } = {}) {
  const now = () => win.performance.now(), stamp = e => { const t = e.timeStamp; return t > 0 && t <= now() + 1 ? t : now(); }, offs = [], on = (t, k, f, o) => { t.addEventListener(k, f, o); offs.push(() => t.removeEventListener(k, f, o)); };
  const put = (type, e) => { const r = el.getBoundingClientRect(); return thumbs.push(type, e.pointerId, e.clientX - r.left, e.clientY - r.top, stamp(e), e.pointerType === 'mouse' ? 0 : Math.max(e.width || 0, e.height || 0)); };
  const other = e => e.target !== el && !!e.target?.closest?.('button, a, input, select, textarea, label, summary, [data-no-ride]'); // a button inside the element keeps its touches
  on(el, 'pointerdown', e => { if (other(e)) return; if (e.pointerType === 'mouse' && e.button) return; e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch { /* a finger that is already gone */ } if (put('down', e)) onDown(e); });
  on(el, 'pointermove', e => { const many = e.getCoalescedEvents?.() ?? []; if (many.length) for (const c of many) put('move', { pointerId: e.pointerId, clientX: c.clientX, clientY: c.clientY, timeStamp: c.timeStamp, pointerType: e.pointerType, width: c.width, height: c.height }); else put('move', e); });
  on(el, 'pointerup', e => put('up', e)); on(el, 'pointercancel', e => put('cancel', e)); on(el, 'lostpointercapture', e => put('up', e)); // after a normal release this finds nobody to lift
  const stop = e => { if (e.cancelable && !other(e)) e.preventDefault(); }; for (const k of ['touchstart', 'touchmove', 'touchend']) on(el, k, stop, { passive: false }); for (const k of ['gesturestart', 'contextmenu', 'dblclick']) on(el, k, stop);
  const drop = () => { thumbs.drop(now()); onDrop(); }; on(win, 'blur', drop); on(win, 'pagehide', drop); on(win.document, 'visibilitychange', () => { if (win.document.hidden) drop(); });
  // A turned screen: the numbers from before mean other places now. A small change of height (a browser bar) is not a turn.
  let wide = win.innerWidth > win.innerHeight; on(win, 'resize', () => { const n = win.innerWidth > win.innerHeight; if (n !== wide) { wide = n; drop(); } });
  const mine = [...KEYS.flat(), 'Space'], typing = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) || (e.code === 'Space' && /^(BUTTON|A|SUMMARY)$/.test(e.target?.tagName)); on(win, 'keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey || typing(e) || !mine.includes(e.code)) return; e.preventDefault(); if (!e.repeat) { thumbs.keys.add(e.code); onDown(e); } }); on(win, 'keyup', e => thumbs.keys.delete(e.code));
  return () => offs.forEach(f => f());
}
